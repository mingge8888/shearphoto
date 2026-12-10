/*
 * ShearPhoto 特效 Worker
 * 把 alloyimage 的像素处理移出主线程，避免切换特效时界面阻塞。
 */
self.ShearPhoto = self.ShearPhoto || function() {};

/* alloyimage.js 依赖 document / getComputedStyle，这里提供最小 shim */
self.document = {
	createElement: function(tag) {
		if (tag === "canvas") return new OffscreenCanvas(1, 1);
		return {};
	},
	body: { appendChild: function() {} },
	head: { appendChild: function() {} },
	querySelector: function() {
		return { appendChild: function() {} };
	},
	getElementById: function() {
		return null;
	}
};
self.getComputedStyle = function() {
	return {
		getPropertyValue: function() {
			return "";
		}
	};
};

/*沿用主线程给的版本查询串，保证 Worker 内部依赖也不会命中旧缓存*/
var WORKER_QUERY = (self.location && self.location.search) || "";

importScripts("./alloyimage.js" + WORKER_QUERY);
/*GIF 解码 / 编码也放进 Worker，主线程不再同步跑 LZW 与调色板量化*/
importScripts("./modern-gif.min.js" + WORKER_QUERY);
/*截断修复等与页面共用的逻辑只有一份实现*/
importScripts("./effects-shared.js" + WORKER_QUERY);

/*--------------------------GIF 管线：解码缓存 + 批量帧特效 + 编码--------------------------*/
var gifCache = { sourceId: null, meta: null, frames: null };
/*编码结果缓存：key = 源ID|特效|缩放边|调色板|预览边，换源时整体清空；超过上限按写入顺序淘汰*/
var gifResultCache = {};
var gifResultKeys = [];
var GIF_RESULT_CACHE_MAX = 4;
/*最近一次编码对应的处理后帧，供同 key 的缓存命中直接带回*/
var gifLastFrames = null;
var gifScratch = null;

function gifCacheSet(key, buf) {
	if (!Object.prototype.hasOwnProperty.call(gifResultCache, key)) gifResultKeys.push(key);
	gifResultCache[key] = buf;
	while (gifResultKeys.length > GIF_RESULT_CACHE_MAX) {
		var old = gifResultKeys.shift();
		delete gifResultCache[old];
		if (gifLastFrames && gifLastFrames.key === old) gifLastFrames = null;
	}
}

/*把大致颜色数换算成每通道级数（GIF 最多 255 色，级数上限 6 → 216 色）*/
function gifLevelsFromColors(colors) {
	var levels = Math.round(Math.cbrt(Math.max(8, Math.min(255, colors || 216))));
	return Math.max(2, Math.min(6, levels));
}

function gifValidate(meta, limits) {
	var count = meta && meta.frames ? meta.frames.length : 0,
		pixels = count * (meta && meta.width || 0) * (meta && meta.height || 0),
		err;
	if (limits && limits.maxFrames && count > limits.maxFrames) {
		err = new Error("GIF 帧数过多（" + count + " 帧），最多支持 " + limits.maxFrames + " 帧");
		err.limit = true;
		throw err;
	}
	if (limits && limits.maxPixels && pixels > limits.maxPixels) {
		err = new Error("GIF 帧数或尺寸过大，无法处理");
		err.limit = true;
		throw err;
	}
}

/*GIF 末尾被截断时保留前面完整帧并补结束符；实现统一放在 effects-shared.js*/
function gifSalvage(buffer) {
	return self.ShearPhotoShared.salvageGifBuffer(buffer);
}

/*解码整只 GIF 为 raw 帧并按 sourceId 缓存：切换特效时复用，不重复解码*/
function gifDecode(sourceId, buffer, limits) {
	if (gifCache.sourceId === sourceId && gifCache.frames) {
		return { meta: gifCache.meta, frames: gifCache.frames };
	}
	var lib = self.modernGif,
		bytes = new Uint8Array(buffer),
		meta,
		frames,
		i,
		f;
	try {
		meta = lib.decode(bytes);
		gifValidate(meta, limits);
		frames = lib.decodeFrames(bytes, { gif: meta });
		if (!frames || !frames.length) throw new Error("GIF 帧读取失败");
	} catch (firstError) {
		/*截断 GIF：补结束符后重解，避免回退主线程同步解码造成卡屏*/
		var salvaged = gifSalvage(buffer);
		if (!salvaged) throw firstError;
		bytes = new Uint8Array(salvaged);
		meta = lib.decode(bytes);
		gifValidate(meta, limits);
		frames = lib.decodeFrames(bytes, { gif: meta });
		if (!frames || !frames.length) throw firstError;
	}
	for (i = 0; i < frames.length; i++) {
		f = frames[i];
		frames[i] = {
			data: f.data,
			width: f.width,
			height: f.height,
			delay: typeof f.delay === "number" && isFinite(f.delay) ? f.delay : 50
		};
	}
	/*换源时清掉上一个 GIF 的编码结果缓存，避免占住内存*/
	gifResultCache = {};
	gifResultKeys = [];
	gifLastFrames = null;
	gifCache.sourceId = sourceId;
	gifCache.meta = meta;
	gifCache.frames = frames;
	return { meta: meta, frames: frames };
}

function gifCanvasFromRaw(raw) {
	if (!gifScratch) gifScratch = new OffscreenCanvas(1, 1);
	if (gifScratch.width !== raw.width || gifScratch.height !== raw.height) {
		gifScratch.width = raw.width;
		gifScratch.height = raw.height;
	}
	var ctx = gifScratch.getContext("2d", { willReadFrequently: true });
	ctx.putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
	return gifScratch;
}

/*单帧特效：像素全程留在 Worker，不回主线程。
  用 skipInit 建实例后直接替换 imgData，省掉 putImageData + drawImage + getImageData 三次整帧拷贝；
  源像素必须先复制一份，避免特效原地修改污染解码缓存*/
function gifFrameEffect(raw, name) {
	var AP = self.ShearPhoto.psLib(raw.width, raw.height, null, true),
		result;
	AP.imgData = new ImageData(new Uint8ClampedArray(raw.data), raw.width, raw.height);
	result = name === "原图" ? AP : AP.ps(name);
	return {
		data: result.imgData.data,
		width: raw.width,
		height: raw.height,
		delay: raw.delay
	};
}

function gifFrameScale(raw, outW, outH) {
	var src = gifCanvasFromRaw(raw),
		dst = new OffscreenCanvas(outW, outH),
		ctx = dst.getContext("2d");
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(src, 0, 0, raw.width, raw.height, 0, 0, outW, outH);
	var d = ctx.getImageData(0, 0, outW, outH).data;
	return { data: new Uint8ClampedArray(d), width: outW, height: outH, delay: raw.delay };
}

function gifEncode(meta, frames, w, h, maxColors) {
	return self.modernGif.encode({
		width: w,
		height: h,
		frames: frames.map(function(f) {
			return { data: f.data, width: w, height: h, delay: f.delay };
		}),
		looped: meta.looped !== false,
		loopCount: meta.loopCount || 0,
		maxColors: Math.min(255, Math.max(2, Math.round(maxColors) || 255))
	});
}

/*保存路径：把主线程裁好的 raw 帧送进 Worker 编码，主线程不再跑量化与 LZW*/
function handleGifEncode(data) {
	var frames = data.frames.map(function(f) {
		return { data: new Uint8ClampedArray(f.buffer), width: data.width, height: data.height, delay: f.delay };
	});
	return gifEncode({ looped: data.looped, loopCount: data.loopCount }, frames, data.width, data.height, data.maxColors).then(function(buf) {
		return { id: data.id, gif: buf };
	});
}

/*保存路径：主线程只把基准帧位图转移过来，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
function handleGifEncodeBitmaps(data) {
	var w = data.width,
		h = data.height,
		bw = data.baseWidth,
		bh = data.baseHeight,
		frames = data.frames.map(function(f) {
			var dst = new OffscreenCanvas(w, h),
				ctx = dst.getContext("2d"),
				d;
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			ctx.drawImage(f.bitmap, 0, 0, bw, bh, 0, 0, w, h);
			d = ctx.getImageData(0, 0, w, h).data;
			if (f.bitmap && typeof f.bitmap.close === "function") f.bitmap.close();
			return { data: new Uint8ClampedArray(d), width: w, height: h, delay: f.delay };
		});
	return gifEncode({ looped: data.looped, loopCount: data.loopCount }, frames, w, h, data.maxColors).then(function(buf) {
		return { id: data.id, gif: buf };
	});
}

/*--------------------------并行帧特效：子 Worker 池--------------------------*/
var gifPool = { list: null, seq: 0, idleTimer: 0 };
var GIF_POOL_IDLE_MS = 30000;

/*空闲一段时间后释放子 Worker 与大对象缓存，避免页面常驻多线程和几十 MB 像素*/
function gifPoolScheduleIdle() {
	if (!gifPool.list) return;
	if (gifPool.idleTimer) clearTimeout(gifPool.idleTimer);
	gifPool.idleTimer = setTimeout(function() {
		gifPool.idleTimer = 0;
		if (gifPool.list) {
			gifPool.list.forEach(function(worker) {
				try { worker.terminate(); } catch (e) {}
			});
		}
		gifPool.list = null;
		/*解码缓存与编码结果一起放掉；下次使用会重新解码，换取常驻内存下降*/
		gifCache.sourceId = null;
		gifCache.meta = null;
		gifCache.frames = null;
		gifResultCache = {};
		gifResultKeys = [];
		gifLastFrames = null;
	}, GIF_POOL_IDLE_MS);
}

/*懒创建子 Worker（复用同一个 worker 脚本）；不支持嵌套 Worker 时返回空数组，调用方退回串行*/
function gifPoolWorkers() {
	if (gifPool.idleTimer) {
		clearTimeout(gifPool.idleTimer);
		gifPool.idleTimer = 0;
	}
	if (gifPool.list) return gifPool.list;
	var list = [],
		hc = (self.navigator && self.navigator.hardwareConcurrency) || 4,
		n = Math.max(1, Math.min(3, hc - 1)),
		i;
	try {
		if (typeof Worker !== "function" || !self.location || !self.location.href) throw new Error("no nested worker");
		for (i = 0; i < n; i++) list.push(new Worker(self.location.href));
	} catch (error) {
		list = [];
	}
	gifPool.list = list;
	return list;
}

/*子 Worker 收到的分片任务：逐帧应用特效后原样回传 raw 帧*/
function handleGifEffectChunk(data) {
	var frames, transfer;
	try {
		frames = data.frames.map(function(f) {
			return gifFrameEffect({ data: new Uint8ClampedArray(f.buffer), width: f.width, height: f.height, delay: f.delay }, data.name);
		});
		transfer = frames.map(function(f) { return f.data.buffer; });
		self.postMessage({
			id: data.id,
			frames: frames.map(function(f) {
				return { buffer: f.data.buffer, width: f.width, height: f.height, delay: f.delay };
			})
		}, transfer);
	} catch (error) {
		self.postMessage({ id: data.id, error: error && error.message ? error.message : String(error) });
	}
}

/*把帧分片并行处理；分片必须复制像素后再转移，避免把解码缓存的 buffer 转移走*/
function gifEffectParallel(frames, name) {
	var workers = gifPoolWorkers(),
		per, jobs, idx, i;
	if (!workers.length || frames.length < 4) {
		return Promise.resolve(frames.map(function(f) { return gifFrameEffect(f, name); }));
	}
	per = Math.ceil(frames.length / workers.length);
	jobs = [];
	idx = 0;
	for (i = 0; i < workers.length && idx < frames.length; i++) {
		(function(worker, slice) {
			var payload = slice.map(function(f) {
				return { buffer: new Uint8ClampedArray(f.data).buffer, width: f.width, height: f.height, delay: f.delay };
			});
			jobs.push(new Promise(function(resolve, reject) {
				var id = "chunk" + (++gifPool.seq);
				function onMessage(event) {
					var d = event.data;
					if (!d || d.id !== id) return;
					worker.removeEventListener("message", onMessage);
					if (d.error) {
						reject(new Error(d.error));
						return;
					}
					resolve(d.frames.map(function(r) {
						return { data: new Uint8ClampedArray(r.buffer), width: r.width, height: r.height, delay: r.delay };
					}));
				}
				worker.addEventListener("message", onMessage);
				worker.postMessage({ type: "gifEffectChunk", id: id, name: name, frames: payload },
					payload.map(function(p) { return p.buffer; }));
			}));
		})(workers[i], frames.slice(idx, idx + per));
		idx += per;
	}
	return Promise.all(jobs).then(function(parts) {
		var out = [];
		parts.forEach(function(part) {
			part.forEach(function(f) { out.push(f); });
		});
		gifPoolScheduleIdle();
		/*分片失败或数量对不上时退回串行，保证结果完整*/
		if (out.length !== frames.length) return frames.map(function(f) { return gifFrameEffect(f, name); });
		return out;
	}, function() {
		gifPoolScheduleIdle();
		return frames.map(function(f) { return gifFrameEffect(f, name); });
	});
}

/*预览用的快速降色：每通道 6 级（216 色）。
  用 256 项 LUT 代替逐字节 Math.round，并原地改写（帧数组由缩放阶段新建，可安全复用）；
  编码器拿到已经 ≤216 色的数据后，中位切分量化几乎零成本，实测编码快 7 倍以上。
  只用于预览，保存仍走 255 色全质量。*/
var gifQuantLut = null,
	gifQuantLevels = 0;
function gifQuantizeFast(frames, levels) {
	var step, lut, out = [], i, k, f, d, v;
	if (gifQuantLevels !== levels || !gifQuantLut) {
		step = 255 / (levels - 1);
		lut = new Uint8ClampedArray(256);
		for (i = 0; i < 256; i++) lut[i] = Math.round(Math.round(i / step) * step);
		gifQuantLut = lut;
		gifQuantLevels = levels;
	}
	lut = gifQuantLut;
	for (i = 0; i < frames.length; i++) {
		f = frames[i];
		/*必须新建数组并返回新列表：不缩放时 encodeFrames 与 work 是同一个引用，
		  原地改写会把保存用的全分辨率帧一起降色*/
		d = new Uint8ClampedArray(f.data);
		for (k = 0; k < d.length; k += 4) {
			v = lut[d[k]]; d[k] = v;
			v = lut[d[k + 1]]; d[k + 1] = v;
			v = lut[d[k + 2]]; d[k + 2] = v;
		}
		out.push({ data: d, width: f.width, height: f.height, delay: f.delay });
	}
	return out;
}

/*保存：Worker 内直接裁剪 + 逐档缩放 + 编码，主线程不再建 canvas / getImageData / createImageBitmap。
  档位宽高由主线程用既有尺寸算法算好后下发，Worker 不再复制一份尺寸逻辑（避免两处实现漂移）。*/
function handleGifSave(data) {
	var dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames,
		/*裁剪矩形已由主线程换算到原 GIF 像素空间*/
		cropX = Math.max(0, Math.round(data.crop.X || 0)),
		cropY = Math.max(0, Math.round(data.crop.Y || 0)),
		cropW = Math.max(1, Math.round(data.crop.IW || 1)),
		cropH = Math.max(1, Math.round(data.crop.IH || 1)),
		rotation = (Math.round(data.rotation || 0) % 360 + 360) % 360,
		srcW = meta.width,
		srcH = meta.height,
		out = [],
		i,
		work, size, enc, j, f, src, dst, ctx, d, p, drawW, drawH, pivotX, pivotY;
	/*保存前先按当前特效名处理整帧（与主线程路径一致：先整帧加特效，再裁剪缩放）*/
	work = data.name ? frames.map(function(item) { return gifFrameEffect(item, data.name); }) : frames;

	for (i = 0; i < data.tiers.length; i++) {
		size = data.tiers[i];
		enc = [];
		for (j = 0; j < work.length; j++) {
			f = work[j];
			src = gifCanvasFromRaw(f);
			dst = new OffscreenCanvas(size.width, size.height);
			ctx = dst.getContext("2d", { willReadFrequently: true });
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			if (rotation === 0) {
				ctx.drawImage(src, cropX, cropY, cropW, cropH, 0, 0, size.width, size.height);
			} else {
				/*与主线程 HandleRotation 完全一致的变换顺序：先平移到裁剪原点，再旋转绘制*/
				p = size.width / cropW;
				drawW = Math.ceil(srcW * p);
				drawH = Math.ceil(srcH * p);
				if (rotation === 90) {
					pivotX = 0;
					pivotY = drawH;
				} else if (rotation === 180) {
					pivotX = drawW;
					pivotY = drawH;
				} else {
					pivotX = drawH;
					pivotY = 0;
				}
				ctx.translate(-cropX * p, -cropY * p);
				ctx.translate(pivotX, pivotY);
				ctx.rotate((360 - rotation) * Math.PI / 180);
				ctx.drawImage(src, 0, 0, srcW, srcH, 0, 0, drawW, drawH);
			}
			d = ctx.getImageData(0, 0, size.width, size.height).data;
			enc.push({ data: new Uint8ClampedArray(d), width: size.width, height: size.height, delay: f.delay });
		}
		out.push((function(w, h, list) {
			return gifEncode(meta, list, w, h, data.maxColors || 255).then(function(buf) {
				return { gif: buf, width: w, height: h };
			});
		})(size.width, size.height, enc));
	}
	return Promise.all(out).then(function(list) {
		return {
			id: data.id,
			outputs: list.map(function(item) {
				return { gif: item.gif, width: item.width, height: item.height };
			})
		};
	});
}

function handleGif(data) {
	var dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames,
		w = meta.width,
		h = meta.height,
		edge = data.scaleMaxEdge || 0,
		work = frames,
		ratio, outW, outH;
	if (data.type === "gifDecode") {
		return Promise.resolve({ id: data.id, meta: meta, width: w, height: h, frames: frames });
	}
	/*导入压缩：原图已不超限时直接跳过，保留原文件避免无意义重编码*/
	if (edge > 0 && w <= edge && h <= edge) {
		return Promise.resolve({ id: data.id, skipped: true });
	}
	/*结果缓存：同一 GIF + 同一特效/缩放/调色板/预览参数再次请求直接命中，切回旧特效零计算*/
	var previewEdge = data.previewMaxEdge || 0,
		previewColors = data.previewMaxColors || 0,
		cacheKey = data.sourceId + "|" + (data.name || "") + "|" + edge + "|" + (data.maxColors || 255) + "|" + previewEdge + "|" + previewColors;
	if (gifResultCache[cacheKey]) {
		var hit = {
			id: data.id,
			cached: true,
			gif: gifResultCache[cacheKey].slice(0),
			meta: meta,
			width: w,
			height: h
		};
		/*上一次编码的帧就是这个特效时一并带回，主线程无需重算就能组装保存用帧*/
		if (gifLastFrames && gifLastFrames.key === cacheKey) hit.frames = gifLastFrames.frames;
		return Promise.resolve(hit);
	}
	if (edge > 0) {
		ratio = w / h;
		outW = edge;
		outH = Math.max(1, Math.round(outW / ratio));
		if (outH > edge) {
			outH = edge;
			outW = Math.max(1, Math.round(outH * ratio));
		}
		work = frames.map(function(f) { return gifFrameScale(f, outW, outH); });
		w = outW; h = outH;
	}
	/*逐帧特效互相独立：优先分片给多个 Worker 并行处理，帧序按分片顺序合并*/
	var effectReady = data.name ? gifEffectParallel(work, data.name) : Promise.resolve(work);
	return effectReady.then(function(processed) {
		work = processed;
		/*预览只需小图：按 previewMaxEdge 缩放后再编码，LZW 成本随像素量线性下降；
		  全分辨率帧仍通过 wantFrames 返回给主线程，保存时直接复用不重算特效*/
		var encodeFrames = work,
			encodeW = w,
			encodeH = h;
		if (previewEdge > 0 && (w > previewEdge || h > previewEdge)) {
			ratio = w / h;
			outW = previewEdge;
			outH = Math.max(1, Math.round(outW / ratio));
			if (outH > previewEdge) {
				outH = previewEdge;
				outW = Math.max(1, Math.round(outH / ratio));
			}
			encodeFrames = work.map(function(f) { return gifFrameScale(f, outW, outH); });
			encodeW = outW; encodeH = outH;
		}
		/*预览可选的降采样/降色：默认不降（previewEdge=0 且 previewColors=0），保证编辑画面清晰度*/
		var quantLevels = previewColors > 0 ? gifLevelsFromColors(previewColors) : 0;
		if (quantLevels > 0) encodeFrames = gifQuantizeFast(encodeFrames, quantLevels);
		return gifEncode(meta, encodeFrames, encodeW, encodeH, quantLevels > 0 ? Math.pow(quantLevels, 3) : data.maxColors).then(function(buf) {
			var out;
			gifCacheSet(cacheKey, buf);
			gifLastFrames = { key: cacheKey, frames: work };
			/*缓存保留原件，发送用副本，避免 transfer 把缓存清空*/
			out = { id: data.id, gif: buf.slice(0), meta: meta, width: encodeW, height: encodeH };
			if (data.wantFrames) out.frames = work;
			return out;
		});
	});
}

function processEffect(data) {
	var AP;
	try {
		AP = self.ShearPhoto.psLib(data.bitmap);
	} finally {
		/*位图已经绘制到离屏 canvas，及时释放，避免连续切换特效时堆积内存*/
		if (data.bitmap && typeof data.bitmap.close === "function") data.bitmap.close();
	}
	var result = data.name === "原图" ? AP : AP.ps(data.name),
		imgData = result.imgData,
		width = imgData.width,
		height = imgData.height;
	/*GIF 逐帧处理走 raw 模式，直接返回 RGBA，避免每帧再编码 PNG 和解码*/
	if (data.raw) {
		return Promise.resolve({
			id: data.id,
			width: width,
			height: height,
			buffer: imgData.data.buffer
		});
	}
	/*复用实例自带的离屏画布编码，不再额外分配一张全尺寸 OffscreenCanvas，峰值内存约减半*/
	var canvas = result.canvas,
		ctx = result.context;
	/*只有"原图"画布才已是源像素；其余特效无论返回 this 还是克隆，画布都是旧的，必须回写*/
	if (data.name !== "原图") ctx.putImageData(imgData, 0, 0);
	/*像素已进画布，提前释放整图 ImageData，异步编码期间不再多占一份 RGBA*/
	result.imgData = null;
	imgData = null;
	return canvas.convertToBlob({
		type: data.type || "image/jpeg",
		quality: typeof data.quality === "number" ? data.quality : 0.9
	}).then(function(blob) {
		return {
			id: data.id,
			blob: blob,
			width: width,
			height: height
		};
	});
}

self.onmessage = function(event) {
	var data = event.data,
		isGif = data.type === "gif" || data.type === "gifDecode" || data.type === "gifEncode" || data.type === "gifEncodeBitmaps";
	/*子 Worker 分片任务：同步处理并自行回传，不走下面的 Promise 结果通道*/
	if (data.type === "gifEffectChunk") {
		handleGifEffectChunk(data);
		return;
	}
	function fail(error) {
		self.postMessage({
			id: data.id,
			error: error && error.message ? error.message : String(error),
			limit: !!(error && error.limit)
		});
	}
	try {
		(data.type === "gifEncodeBitmaps" ? handleGifEncodeBitmaps(data) : data.type === "gifEncode" ? handleGifEncode(data) : data.type === "gifSave" ? handleGifSave(data) : isGif ? handleGif(data) : processEffect(data)).then(function(result) {
			/*GIF 编码结果转移所有权；帧像素不转移，保留 Worker 侧解码缓存供下次切换复用*/
			if (result && result.outputs) {
				self.postMessage(result, result.outputs.map(function(item) { return item.gif; }));
			} else if (result && result.gif) { self.postMessage(result, [result.gif]); }
			else if (result && result.buffer) { self.postMessage(result, [result.buffer]); }
			else { self.postMessage(result); }
		}, fail);
	} catch (error) {
		fail(error);
	}
};
