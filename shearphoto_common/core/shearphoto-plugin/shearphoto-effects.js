/*
 * shearphoto 特效像素引擎（主线程与特效 Worker 共用）
 * 主线程仅在 Worker 不可用或失败时按需加载；Worker 处理特效像素时也加载本文件。
 * 只包含内置特效像素引擎，不包含 Worker 调度、脚本加载等逻辑。
 */
(function(global) {
	"use strict";

	var pluginUtils = global.shearphotos && global.shearphotos.utils;
	if (!pluginUtils) throw new Error("shearphoto-effects.js 缺少 shearphotos.utils");
	var isFunction = pluginUtils.isFunction;
	var isNumber = pluginUtils.isNumber;
	var shearphoto = global.shearphoto;
	if (!shearphoto) throw new Error("shearphoto-effects.js 缺少 shearphoto 核心");

	/*-------------------------- 像素缓冲与基础滤镜 --------------------------*/
	function createBuffer(width, height, context) {
		if (isFunction(global.ImageData)) return new global.ImageData(width, height);
		return context.createImageData(width, height);
	}

	function copyBuffer(imageData, context) {
		var copy = createBuffer(imageData.width, imageData.height, context);
		copy.data.set(imageData.data);
		return copy;
	}

	function applyGray(imageData) {
		var data = imageData.data,
			i, value;
		for (i = 0; i < data.length; i += 4) {
			value = (data[i] + data[i + 1] + data[i + 2]) / 3 | 0;
			data[i] = value;
			data[i + 1] = value;
			data[i + 2] = value;
		}
	}

	function applyInvert(imageData) {
		var data = imageData.data,
			i;
		for (i = 0; i < data.length; i += 4) {
			data[i] = 255 - data[i];
			data[i + 1] = 255 - data[i + 1];
			data[i + 2] = 255 - data[i + 2];
		}
	}

	function applyBrightness(imageData, brightness, contrast) {
		var data = imageData.data,
			amount = brightness / 50,
			factor = Math.tan((45 + 44 * (contrast / 50)) * Math.PI / 180),
			sub = 127.5 * (1 - amount),
			add = 127.5 * (1 + amount),
			i;
		for (i = 0; i < data.length; i += 4) {
			data[i] = (data[i] - sub) * factor + add;
			data[i + 1] = (data[i + 1] - sub) * factor + add;
			data[i + 2] = (data[i + 2] - sub) * factor + add;
		}
	}

	var GAUSS_CACHE_LIMIT = 24,
		gaussWeightsCache = new Map(),
		gaussAxisCache = new Map();

	function getGaussWeights(radius) {
		var weights = gaussWeightsCache.get(radius),
			sigma, scale, expScale, sum, x, weight;
		if (weights) return weights;
		sigma = radius / 3;
		scale = 1 / (Math.sqrt(2 * Math.PI) * sigma);
		expScale = -1 / (2 * sigma * sigma);
		weights = new Float64Array(radius * 2 + 1);
		sum = 0;
		for (x = -radius; x <= radius; x++) {
			weight = scale * Math.exp(expScale * x * x);
			weights[x + radius] = weight;
			sum += weight;
		}
		for (x = 0; x < weights.length; x++) weights[x] /= sum;
		if (gaussWeightsCache.size >= GAUSS_CACHE_LIMIT) gaussWeightsCache.delete(gaussWeightsCache.keys().next().value);
		gaussWeightsCache.set(radius, weights);
		return weights;
	}

	function getGaussAxis(length, radius, weights) {
		var key = radius + ":" + length,
			axis = gaussAxisCache.get(key),
			starts, ends, totals, i, start, end, total, tap;
		if (axis) return axis;
		starts = new Int32Array(length);
		ends = new Int32Array(length);
		totals = new Float64Array(length);
		for (i = 0; i < length; i++) {
			start = i - radius < 0 ? -i : -radius;
			end = i + radius >= length ? length - 1 - i : radius;
			total = 0;
			for (tap = start; tap <= end; tap++) total += weights[tap + radius];
			starts[i] = start;
			ends[i] = end;
			totals[i] = total;
		}
		axis = { starts: starts, ends: ends, totals: totals };
		if (gaussAxisCache.size >= GAUSS_CACHE_LIMIT) gaussAxisCache.delete(gaussAxisCache.keys().next().value);
		gaussAxisCache.set(key, axis);
		return axis;
	}

	function applyGaussBlur(imageData, blur) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			radius = Math.floor(blur);
		if (!(radius > 0) || !(width > 0) || !(height > 0)) return;
		var weights = getGaussWeights(radius),
			hAxis = getGaussAxis(width, radius, weights),
			vAxis = getGaussAxis(height, radius, weights),
			hStarts = hAxis.starts,
			hEnds = hAxis.ends,
			hTotals = hAxis.totals,
			vStarts = vAxis.starts,
			vEnds = vAxis.ends,
			vTotals = vAxis.totals,
			rowStep = 4 * width,
			rSums = new Float64Array(width),
			gSums = new Float64Array(width),
			bSums = new Float64Array(width),
			x, y, tap, start, end, index, weight, r, g, b, total, rowStart, rowBase;
		/*水平方向按行处理：保留原位读写顺序与边缘权重归一化方式*/
		for (y = 0; y < height; y++) {
			rowStart = rowStep * y;
			for (x = 0; x < width; x++) {
				start = hStarts[x];
				end = hEnds[x];
				r = 0;
				g = 0;
				b = 0;
				index = rowStart + 4 * (x + start);
				for (tap = start; tap <= end; tap++, index += 4) {
					weight = weights[tap + radius];
					r += data[index] * weight;
					g += data[index + 1] * weight;
					b += data[index + 2] * weight;
				}
				index = rowStart + 4 * x;
				total = hTotals[x];
				data[index] = r / total;
				data[index + 1] = g / total;
				data[index + 2] = b / total;
			}
		}

		/*垂直方向各列互不影响：同一行各列先按 tap 升序分别累加到整行缓冲，再整行回写；
		  累加顺序与原逐像素一致，且读源行改为连续内存访问，保持原位计算结果不变*/
		for (y = 0; y < height; y++) {
			start = vStarts[y];
			end = vEnds[y];
			total = vTotals[y];
			index = 4 * (y + start) * width;
			weight = weights[start + radius];
			for (x = 0; x < width; x++, index += 4) {
				rSums[x] = data[index] * weight;
				gSums[x] = data[index + 1] * weight;
				bSums[x] = data[index + 2] * weight;
			}
			for (tap = start + 1; tap <= end; tap++) {
				weight = weights[tap + radius];
				index = 4 * (y + tap) * width;
				for (x = 0; x < width; x++, index += 4) {
					rSums[x] += data[index] * weight;
					gSums[x] += data[index + 1] * weight;
					bSums[x] += data[index + 2] * weight;
				}
			}
			rowBase = rowStep * y;
			for (x = 0, index = rowBase; x < width; x++, index += 4) {
				data[index] = rSums[x] / total;
				data[index + 1] = gSums[x] / total;
				data[index + 2] = bSums[x] / total;
			}
		}
	}

	function lagrange(xs, ys, x) {
		var count = xs.length,
			sum = 0,
			i, j, den, num;
		for (i = 0; i < count; i++) {
			den = 1;
			num = 1;
			for (j = 0; j < count; j++) {
				if (j !== i) {
					den *= xs[i] - xs[j];
					num *= x - xs[j];
				}
			}
			sum += ys[i] * (num / den);
		}
		return sum;
	}

	function createCurveLut(xs, ys) {
		var lut = new Uint8ClampedArray(256),
			i;
		for (i = 0; i < 256; i++) lut[i] = lagrange(xs, ys, i);
		return lut;
	}

	function applyCurve(imageData, lut) {
		var data = imageData.data,
			i;
		for (i = 0; i < data.length; i += 4) {
			data[i] = lut[data[i]];
			data[i + 1] = lut[data[i + 1]];
			data[i + 2] = lut[data[i + 2]];
		}
	}

	function applyDarkCorner(imageData, amount, strength) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			centerX = 2 * width / 3,
			centerY = height / 2,
			maxDist = Math.sqrt(centerX * centerX + centerY * centerY),
			inner = maxDist * (1 - amount / 10),
			dxSquared = new Float64Array(width),
			x, y, dx, dy, dy2, index, q, u, bez;
		for (x = 0; x < width; x++) {
			dx = x - centerX;
			dxSquared[x] = dx * dx;
		}
		for (y = 0; y < height; y++) {
			dy = y - centerY;
			dy2 = dy * dy;
			index = 4 * y * width;
			for (x = 0; x < width; x++, index += 4) {
				q = (Math.sqrt(dxSquared[x] + dy2) - inner) / (maxDist - inner);
				if (q < 0) q = 0;
				u = 1 - q;
				bez = 0.06 * q * (u * u) + 3 * 0.3 * q * q * u + q * q * q;
				data[index] -= bez * data[index] * strength / 255;
				data[index + 1] -= bez * data[index + 1] * strength / 255;
				data[index + 2] -= bez * data[index + 2] * strength / 255;
			}
		}
	}

	var TWO_PI = 2 * Math.PI,
		TWO_THIRDS_PI = TWO_PI / 3,
		THIRD_PI = Math.PI / 3;

	function applyHsi(imageData, degrees, saturation, intensity) {
		var h = degrees / 180 * Math.PI,
			s = saturation / 100,
			dI = 2.55 * intensity,
			data = imageData.data,
			branch = 0,
			k, f1, f2, i, I, R, G, B;
		h = h < 0 ? h % TWO_PI + TWO_PI : h % TWO_PI;
		if (s > 1) s = 1;
		if (s < 0) s = 0;
		if (h <= TWO_THIRDS_PI) {
			branch = 0;
		} else if (h <= TWO_THIRDS_PI * 2) {
			branch = 1;
			h -= TWO_THIRDS_PI;
		} else {
			branch = 2;
			h -= TWO_THIRDS_PI * 2;
		}
		k = s * Math.cos(h) / Math.cos(THIRD_PI - h);
		f1 = 1 - s;
		f2 = 1 + k;
		for (i = 0; i < data.length; i += 4) {
			I = (data[i] + data[i + 1] + data[i + 2]) / 3 + dI;
			if (branch === 0) {
				B = I * f1;
				R = I * f2;
				G = 3 * I - (R + B);
			} else if (branch === 1) {
				R = I * f1;
				G = I * f2;
				B = 3 * I - (G + R);
			} else {
				G = I * f1;
				B = I * f2;
				R = 3 * I - (G + B);
			}
			data[i] = R;
			data[i + 1] = G;
			data[i + 2] = B;
		}
	}

	function applyMosaic(imageData, radius) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			size = 2 * radius + 1,
			area = size * size,
			cols = Math.floor(width / size),
			rows = Math.floor(height / size),
			gx, gy, x, y, base, index, rowBase, r, g, b;
		for (gy = 0; gy < rows; gy++) {
			for (gx = 0; gx < cols; gx++) {
				base = 4 * (gy * size * width + gx * size);
				r = 0;
				g = 0;
				b = 0;
				for (y = 0, rowBase = base; y < size; y++, rowBase += 4 * width) {
					for (x = 0, index = rowBase; x < size; x++, index += 4) {
						r += data[index];
						g += data[index + 1];
						b += data[index + 2];
					}
				}
				r /= area;
				g /= area;
				b /= area;
				for (y = 0, rowBase = base; y < size; y++, rowBase += 4 * width) {
					for (x = 0, index = rowBase; x < size; x++, index += 4) {
						data[index] = r;
						data[index + 1] = g;
						data[index + 2] = b;
					}
				}
			}
		}
	}

	function applyBorderline(imageData) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			src = data.slice(),
			rowStep = 4 * width,
			max = 250,
			row, col, index, hasRight, hasDown, left, up,
			rr, gg, bb;
		for (row = 1; row < height; row++) {
			hasDown = row + 1 < height;
			for (col = 1; col < width; col++) {
				index = 4 * (row * width + col);
				hasRight = col + 1 < width;
				left = index - 4;
				up = index - rowStep;
				rr = src[left] + src[up] + (hasRight ? src[index + 4] : 0) + (hasDown ? src[index + rowStep] : 0) - 4 * src[index];
				gg = src[left + 1] + src[up + 1] + (hasRight ? src[index + 5] : 0) + (hasDown ? src[index + rowStep + 1] : 0) - 4 * src[index + 1];
				bb = src[left + 2] + src[up + 2] + (hasRight ? src[index + 6] : 0) + (hasDown ? src[index + rowStep + 2] : 0) - 4 * src[index + 2];
				if (rr && rr < max) data[index] = rr;
				if (gg && gg < max) data[index + 1] = gg;
				if (bb && bb < max) data[index + 2] = bb;
			}
		}
	}

	function applyEmbossment(imageData) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			src = data.slice(),
			rowStep = 4 * width,
			length = data.length,
			row, col, index, from, to;
		for (row = 1; row < height; row++) {
			for (col = 1; col < width; col++) {
				index = 4 * (row * width + col);
				from = index - rowStep - 4;
				to = index + rowStep + 4;
				if (to >= length) continue;
				data[index] = src[from] - src[to] + 127.5;
				data[index + 1] = src[from + 1] - src[to + 1] + 127.5;
				data[index + 2] = src[from + 2] - src[to + 2] + 127.5;
			}
		}
	}

	function applySharp(imageData, amount) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			rowStep = 4 * width,
			row, col, index, diag, up, left;
		for (row = 1; row < height; row++) {
			for (col = 1; col < width; col++) {
				index = 4 * (row * width + col);
				diag = index - rowStep - 4;
				up = index - rowStep;
				left = index - 4;
				data[index] += (data[index] - (data[up] + data[left] + data[diag]) / 3) * amount;
				data[index + 1] += (data[index + 1] - (data[up + 1] + data[left + 1] + data[diag + 1]) / 3) * amount;
				data[index + 2] += (data[index + 2] - (data[up + 2] + data[left + 2] + data[diag + 2]) / 3) * amount;
			}
		}
	}

	function applyDotted(imageData) {
		var data = imageData.data,
			width = imageData.width,
			height = imageData.height,
			cols = Math.floor(width / 3),
			rows = Math.floor(height / 3),
			row, col, index;
		for (row = 0; row < rows; row++) {
			for (col = 0; col < cols; col++) {
				index = 4 * (row * 3 * width + col * 3);
				data[index] = 225;
				data[index + 1] = 225;
				data[index + 2] = 225;
				data[index + 3] = 225;
			}
		}
	}

	var NOISE_AMOUNT = 100;
	function applyNoise(data) {
		var i, amount = NOISE_AMOUNT, k;
		for (i = 0; i < data.length; i += 4) {
			k = (2 * Math.random() * amount | 0) - amount;
			data[i] += k;
			k = (2 * Math.random() * amount | 0) - amount;
			data[i + 1] += k;
			k = (2 * Math.random() * amount | 0) - amount;
			data[i + 2] += k;
		}
	}

	/*-------------------------- 混合模式 --------------------------*/
	function blendColorDodge(x, y) {
		return x + x * y / (255 - y);
	}

	function blendDarken(x, y) {
		return x < y ? x : y;
	}

	function blendMultiply(x, y) {
		return x * y / 255 | 0;
	}

	function blendScreen(x, y) {
		return 255 - (255 - x) * (255 - y) / 255 | 0;
	}

	function blendOverlay(x, y) {
		return 127.5 >= x ? x * y / 127.5 : 255 - (255 - x) * (255 - y) / 127.5;
	}

	function blendSoftLight(x, y) {
		return 127.5 > y ? ((2 * y - 255) * (255 - x) / 65025 + 1) * x : (2 * y - 255) * (Math.sqrt(x / 255) - x / 255) + x;
	}

	function blendLinearLight(x, y) {
		var value = x + 2 * y - 255;
		return value > 255 ? 255 : value;
	}

	/*保持原引擎语义：最后一个像素不参与混合；blendBlue=false 时只混合 R/G 通道；
	   混合只改 RGB，不覆盖目标 alpha，透明图特效后仍保持原透明度*/
	function blendImages(dst, src, blend, blendBlue = true) {
		var limit = src.length - 4,
			i;
		for (i = 0; i < limit; i += 4) {
			if (src[i + 3] === 0) continue;
			dst[i] = blend(dst[i], src[i]);
			dst[i + 1] = blend(dst[i + 1], src[i + 1]);
			if (blendBlue) dst[i + 2] = blend(dst[i + 2], src[i + 2]);
		}
	}

	/*-------------------------- 曲线查找表（只计算一次） --------------------------*/
	var LUT_SOFT_ENHANCE = createCurveLut([0, 190, 255], [0, 229, 255]);
	var LUT_STRONG_ENHANCE = createCurveLut([0, 50, 255], [0, 234, 255]);
	var LUT_STRONG_GRAY = createCurveLut([0, 61, 69, 212, 255], [0, 111, 176, 237, 255]);
	var LUT_LIGHT_GRAY = createCurveLut([0, 60, 142, 194, 255], [0, 194, 240, 247, 255]);

	/*-------------------------- 14 个内置特效 --------------------------*/
	function effectSmooth(image) {
		var base = image.imgData,
			blurred = copyBuffer(base, image.context);
		applyGaussBlur(blurred, 10);
		blendImages(base.data, blurred.data, blendScreen);
		applyBrightness(base, -10, 5);
		return image;
	}

	function effectSketch(image) {
		var base = image.imgData,
			other;
		applyGray(base);
		other = copyBuffer(base, image.context);
		applyInvert(other);
		applyGaussBlur(other, 8);
		blendImages(base.data, other.data, blendColorDodge);
		applySharp(base, 1);
		return image;
	}

	function effectSoftEnhancement(image) {
		applyCurve(image.imgData, LUT_SOFT_ENHANCE);
		return image;
	}

	function effectPurpleStyle(image) {
		var base = image.imgData,
			blurred = copyBuffer(base, image.context);
		applyGaussBlur(blurred, 3);
		blendImages(base.data, blurred.data, blendMultiply, false);
		return image;
	}

	function effectSoften(image) {
		var base = image.imgData,
			blurred = copyBuffer(base, image.context);
		applyGaussBlur(blurred, 6);
		blendImages(base.data, blurred.data, blendDarken);
		return image;
	}

	function effectVintage(image) {
		var base = image.imgData,
			texture = createBuffer(base.width, base.height, image.context),
			textureData = texture.data,
			i;
		applyGray(base);
		textureData.fill(128);
		for (i = 3; i < textureData.length; i += 4) textureData[i] = 255;
		applyNoise(textureData);
		applyGaussBlur(texture, 4);
		applyHsi(texture, 32, 19, 0);
		blendImages(base.data, textureData, blendOverlay);
		return image;
	}

	function effectGray(image) {
		applyGray(image.imgData);
		return image;
	}

	function effectLomo(image) {
		var base = image.imgData,
			data = base.data,
			work = copyBuffer(base, image.context),
			workData = work.data,
			limit = data.length - 4,
			opacity = 0.2,
			inverse = 1 - opacity,
			i;
		/*三层混合合并为单趟：每步仍先写回 Uint8ClampedArray 再读下一层，量化结果与原多趟一致*/
		for (i = 0; i < limit; i += 4) {
			if (data[i + 3] === 0) continue;
			workData[i + 3] = data[i + 3];
			workData[i] = blendScreen(workData[i], data[i]);
			workData[i] = blendSoftLight(workData[i], data[i]);
			workData[i + 1] = blendScreen(workData[i + 1], data[i + 1]);
			workData[i + 1] = blendSoftLight(workData[i + 1], data[i + 1]);
			workData[i + 2] = blendScreen(workData[i + 2], data[i + 2]);
			workData[i + 2] = blendSoftLight(workData[i + 2], data[i + 2]);
			workData[i + 2] = inverse * workData[i + 2] + opacity * (255 - data[i + 2]);
		}
		applyDarkCorner(work, 6, 200);
		image.imgData = work;
		return image;
	}

	function effectStrongEnhancement(image) {
		var base = image.imgData,
			adjusted = copyBuffer(base, image.context);
		applyCurve(adjusted, LUT_STRONG_ENHANCE);
		blendImages(base.data, adjusted.data, blendSoftLight);
		return image;
	}

	function effectStrongGray(image) {
		var base = image.imgData;
		applyGray(base);
		applyCurve(base, LUT_STRONG_GRAY);
		return image;
	}

	function effectLightGray(image) {
		var base = image.imgData;
		applyGray(base);
		applyCurve(base, LUT_LIGHT_GRAY);
		return image;
	}

	function effectWarmAutumn(image) {
		var base = image.imgData,
			texture = copyBuffer(base, image.context);
		applyHsi(texture, 36, 47, 8);
		applyDarkCorner(texture, 6, 150);
		blendImages(base.data, texture.data, blendOverlay);
		return image;
	}

	function effectCarveStyle(image) {
		var base = image.imgData,
			texture = copyBuffer(base, image.context);
		applyMosaic(texture, 3);
		applyBorderline(texture);
		applyEmbossment(texture);
		blendImages(base.data, texture.data, blendLinearLight);
		return image;
	}

	function effectRough(image) {
		var base = image.imgData,
			texture = createBuffer(base.width, base.height, image.context),
			textureData = texture.data,
			i;
		for (i = 3; i < textureData.length; i += 4) textureData[i] = 255;
		applyDotted(texture);
		applyInvert(texture);
		applyEmbossment(texture);
		blendImages(base.data, textureData, blendOverlay);
		return image;
	}

	var EFFECTS = Object.assign(Object.create(null), {
		"美肤": effectSmooth,
		"素描": effectSketch,
		"自然增强": effectSoftEnhancement,
		"紫调": effectPurpleStyle,
		"柔焦": effectSoften,
		"复古": effectVintage,
		"黑白": effectGray,
		"仿lomo": effectLomo,
		"亮白增强": effectStrongEnhancement,
		"灰白": effectStrongGray,
		"灰色": effectLightGray,
		"暖秋": effectWarmAutumn,
		"木雕": effectCarveStyle,
		"粗糙": effectRough
	});

	/*-------------------------- 画布实例与对外入口 --------------------------*/
	/*skipInit：像素由调用方整块接管（GIF 逐帧只算像素），跳过画布分配、填色与整图回读*/
	function PsLib(source, height, background = "#fff", skipInit) {
		if (!(this instanceof PsLib)) return new PsLib(source, height, background, skipInit);
		this.canvas = null;
		this.context = null;
		this.imgData = null;
		if (isNumber(source)) {
			if (skipInit) return;
			var canvas = document.createElement("canvas"),
				context;
			canvas.width = source;
			canvas.height = height;
			context = canvas.getContext("2d", { willReadFrequently: true });
			context.fillStyle = background;
			context.fillRect(0, 0, source, height);
			this.canvas = canvas;
			this.context = context;
			this.imgData = context.getImageData(0, 0, source, height);
			return;
		}
		var width = parseInt(source.width, 10),
			elementHeight = parseInt(source.height, 10),
			elementCanvas = document.createElement("canvas"),
			elementContext,
			computed,
			styleWidth,
			styleHeight;
		elementCanvas.width = width;
		elementCanvas.height = elementHeight;
		elementContext = elementCanvas.getContext("2d", { willReadFrequently: true });
		computed = getComputedStyle(source);
		styleWidth = parseInt(computed.getPropertyValue("width"), 10);
		styleHeight = parseInt(computed.getPropertyValue("height"), 10);
		if (!(styleWidth > 0) || !(styleHeight > 0)) elementContext.drawImage(source, 0, 0);
		else elementContext.drawImage(source, 0, 0, styleWidth, styleHeight);
		this.canvas = elementCanvas;
		this.context = elementContext;
		this.imgData = elementContext.getImageData(0, 0, width, elementHeight);
	}

	PsLib.prototype.ps = function(name) {
		var effect = EFFECTS[name];
		if (!effect) throw new Error("未知特效：" + name);
		effect(this);
		return this;
	};

	shearphoto.psLib = PsLib;
	/*主线程登记到页面共享命名空间：脚本被按 URL 去重时，第二个核心可零请求补挂*/
	if (global.window) pluginUtils.publish("psLib", PsLib);
})(self);