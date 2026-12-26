/*
 * shearphoto GIF + 特效 Worker 脚本（自包含 Worker 代码，不加载任何主线程 JS）
 * 顶部提供最小 document / getComputedStyle shim；随后内联 psLib 像素引擎并执行 Worker 调度：
 *   1. GIF 解码/编码/保存：原始帧按 sourceId 缓存，编码结果按参数缓存；
 *   2. 静态图特效：接收主线程转移来的位图，返回 raw 像素或编码后的 Blob；
 *   3. GIF 逐帧特效可拆给子 Worker 并行处理，环境不支持或失败时退回串行。
 * 特效与 GIF 的 Worker 处理全部在本文件完成：GIF 编解码库由 tools/build-gif-lib.mjs
 * 注入到文件末尾的标记之间，原生部署与 npm 包都只加载这一份 Worker 脚本。
 */
/*类型判断工具：与核心同名同语义（Worker 内独立作用域）*/
const isFunction = function(value) { return typeof value === "function"; };
const isNumber = function(value) { return typeof value === "number"; };
const isString = function(value) { return typeof value === "string"; };
const isBoolean = function(value) { return typeof value === "boolean"; };
const isUndefined = function(value) { return typeof value === "undefined"; };
if (isUndefined(self.window) && isFunction(self.importScripts)) {
/* Worker 没有 document / getComputedStyle，psLib 只依赖这两个最小 shim */
self.shearphoto = self.shearphoto || function() {};

self.document = {
	createElement: function(tag) {
		if (tag === "canvas") return new OffscreenCanvas(1, 1);
		return {};
	},
	body: { appendChild: function() {} },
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

/*内联 psLib 像素引擎：源码与 shearphoto-effects.js 保持一致*/
/*特效引擎独立作用域，避免向页面泄漏变量或修改原生原型*/
(function() {
try {
	void 0,
	function(a) {
			var b = {
				lib: [],
				module: function(a, b) {
					this.lib[a] = b.call(null, this);
				},
				reflect: function(a, b, c) {
					return a = this.lib.config.getModuleName(a), this.lib[a].process(b, c);
				},
				reflectEasy: function(a) {
					return a = this.lib.config.getEasyFun(a), this.lib.easy.getFun(a);
				},
				add: function(a, b, c, d, e, f, g, h) {
					return this.lib.addLayer.add(a, b, c, d, e, f, g, h);
				}
			};
			/*skipInit：内部克隆等随后会整块覆盖像素的场景，跳过填色与整图回读，省一次全尺寸 getImageData*/
			shearphoto[a] = function(b, c, d, skipInit) {
				if (!(this instanceof shearphoto[a])) return new shearphoto[a](b, c, d, skipInit);
				this.startTime = Date.now();
				var e = document.createElement("canvas"),
					f = e.getContext("2d", { willReadFrequently: true }),
					imgWidth, imgHeight;
				if (isNaN(b)) {
					e.width = parseInt(b.width);
					e.height = parseInt(b.height);
					c = getComputedStyle(b);
					imgWidth = parseInt(c.getPropertyValue("width"));
					imgHeight = parseInt(c.getPropertyValue("height"));
					isNaN(imgWidth) ? f.drawImage(b, 0, 0) : f.drawImage(b, 0, 0, imgWidth, imgHeight);
					this.imgData = f.getImageData(0, 0, e.width, e.height);
				} else {
					e.width = b;
					e.height = c;
					if (skipInit && isFunction(self.ImageData)) {
						/*像素由调用方整块接管：这里不分配缓冲，省掉一次全尺寸清零后再被整体覆盖*/
						this.imgData = null;
					} else {
						f.fillStyle = d || "#fff";
						f.fillRect(0, 0, e.width, e.height);
						this.imgData = f.getImageData(0, 0, e.width, e.height);
					}
				}
				this.canvas = e;
				this.context = f;
				this.name = a + "_" + Math.random();
				this.canvas.id = this.name;
				this.layers = [];
			}, shearphoto[a].module = function(a, c) {
				b.module(a, c);
			}, shearphoto[a].dorsyMath = function() {
				return b.lib.dorsyMath;
			}, shearphoto[a].prototype = {
				act: function(a) {
					var c = Array.prototype.slice.call(arguments, 1);
					return b.reflect(a, this.imgData, c), this;
				},
				view: function(a, b, c, d, e) {
					var f = this.clone();
					return f.type = 1, this.addLayer(f, "正常", 0, 0), f.act(a, b, c, d, e), this;
				},
				excute: function() {
					var a = this.layers,
						b = a.length;
					a[b - 1] && 1 == a[b - 1][0].type && (this.imgData = a[b - 1][0].imgData, delete a[b - 1]);
				},
				cancel: function() {
					var a = this.layers,
						b = a.length;
					a[b - 1] && 1 == a[b - 1][0].type && delete a[b - 1];
				},
				show: function(b, c) {
					var d, e, f, g, h = new shearphoto[a](this.canvas.width, this.canvas.height);
					for (h.add(this, "正常", 0, 0, c), this.tempPsLib = h, d = 0; d < this.layers.length; d++) e = this.layers[d],
						f = e[0].layers, g = e[0], f[f.length - 1] && 1 == f[f.length - 1][0].type && (g = f[f.length - 1][0]),
						h.add(g, e[1], e[2], e[3], c);
					/*重复调用 show 时复用已插入的画布，避免每次追加一个 DOM 节点；组合用临时实例用完即释放*/
					return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(h.imgData, 0, 0),
						this.canvas.parentNode || (b ? document.querySelector(b).appendChild(this.canvas) : document.body.appendChild(this.canvas)),
						this.tempPsLib = null, this;
				},
				replace: function(a) {
					return a && (a.addEventListener("load", function() {}, { once: true }), a.src = this.save()), this;
				},
				add: function() {
					var a, c, d, e, f, g = [];
					for (d = 0; d < arguments.length; d++)
						if (d) {
							var arg = arguments[d];
							if (isString(arg)) {
								/\d+%/.test(arg) ? c = arg.replace("%", "") : /[RGB]+/.test(arg) ? f = arg : a = arg;
							} else if (isNumber(arg)) {
								g.push(arg);
							} else if (isBoolean(arg)) {
								e = arg;
							}
						}
					return d = g[0] || 0, g = g[1] || 0, this.imgData = b.add(this.imgData, arguments[0].imgData, a || "正常", c / 100 || 1, d, g, e || !1, f || "RGB"),
						this;
				},
				addLayer: function(a, b, c, d) {
					return this.layers.push([a, b, c, d]), this;
				},
				clone: function() {
					var b = new shearphoto[a](this.canvas.width, this.canvas.height, null, true);
					/*直接复制像素缓冲，避免 putImageData + getImageData 的两次整图拷贝；
					  ImageData 可用时源像素副本直接当缓冲：省掉构造阶段的整图清零与一次拷贝*/
					if (b.imgData) b.imgData.data.set(this.imgData.data);
					else b.imgData = new ImageData(this.imgData.data.slice(), this.imgData.width, this.imgData.height);
					return b;
				},
				swap: function(a, b) {
					var c = this.layers[a];
					return this.layers[a] = this.layers[b], this.layers[b] = c, this;
				},
				deleteLayers: function(a) {
					a = (a || []).slice(0).sort(function(a, b) {
						return a - b;
					});
					for (var b = a.length - 1; b >= 0; b--) this.layers.splice(a[b], 1);
				},
				save: function(b, c) {
					var d, e, f, g, h, out;
					if (!this.layers.length) {
						this.context.putImageData(this.imgData, 0, 0);
						return c ? this.canvas.toDataURL(c, .9) : this.canvas.toDataURL();
					}
					for (d = new shearphoto[a](this.canvas.width, this.canvas.height), d.add(this, "正常", 0, 0, b),
						this.tempPsLib = d, e = 0; e < this.layers.length; e++) f = this.layers[e], g = f[0].layers,
						h = f[0], g[g.length - 1] && 1 == g[g.length - 1][0].type && (h = g[g.length - 1][0]),
						d.add(h, f[1], f[2], f[3], b);
					/*取完结果后释放合成用的整图副本，避免常驻一份全尺寸画布*/
					return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(d.imgData, 0, 0),
						out = c ? this.canvas.toDataURL(c, .9) : this.canvas.toDataURL(),
						this.tempPsLib = null, out;
				},
				drawRect: function() {
					var a, b, c, d, e, f;
					for ((a = document.getElementById("imgRect")) || (a = document.createElement("canvas"),
							a.id = "imgRect", document.body.appendChild(a), a.width = parseInt(this.canvas.width),
							a.height = parseInt(this.canvas.height)), b = a.getContext("2d"), b.clearRect(0, 0, a.width, a.height),
						c = [], d = (this.tempPsLib || this).imgData.data, e = 0, f = d.length; f > e; e++) c[d[e]] ? c[d[e]]++ : c[d[e]] = 1;
					for (b.beginPath(), b.moveTo(0, a.height), e = d = 0; 255 > e; e++) c[e] > d && (d = c[e]);
					for (e = 0; 255 > e; e++) f = c[e] || 0, f = a.height - .8 * (f / d) * a.height,
						b.lineTo(e / 256 * a.width, f, 1, 1);
					b.lineTo(a.width + 10, a.height), b.fill();
				},
				ps: function(a) {
					return b.reflectEasy(a).call(this);
				},
				logTime: function(a) {
					console.log(a + ": " + (+new Date() - this.startTime) / 1e3 + "s");
				},
				ctx: function(a) {
					var b = this.context;
					return b.putImageData(this.imgData, 0, 0), a.call(b), this.imgData = b.getImageData(0, 0, this.canvas.width, this.canvas.height),
						this;
				}
			};
		}("psLib"),
		function(a) {
			shearphoto[a].module("ImageEnhance", function() {
				return {
					/*恒等变换：无需遍历像素*/
					process: function(a) {
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("addLayer", function() {
				/*混合模式在循环外解析成函数一次，避免逐像素逐通道做字符串 switch*/
				var BLENDS = {
					"正常": function(x, y) { return y; },
					"颜色减淡": function(x, y) { return x + x * y / (255 - y); },
					"变暗": function(x, y) { return x < y ? x : y; },
					"变亮": function(x, y) { return x > y ? x : y; },
					"正片叠底": function(x, y) { return x * y / 255 | 0; },
					"滤色": function(x, y) { return 255 - (255 - x) * (255 - y) / 255 | 0; },
					"叠加": function(x, y) { return 127.5 >= x ? x * y / 127.5 : 255 - (255 - x) * (255 - y) / 127.5; },
					"强光": function(x, y) { return 127.5 >= y ? x * y / 127.5 : x + (255 - x) * (y - 127.5) / 127.5; },
					"差值": function(x, y) { return x > y ? x - y : y - x; },
					"排除": function(x, y) { return x + y - x * y / 127.5; },
					"点光": function(x, y) { return x < 2 * y - 255 ? 2 * y - 255 : x < 2 * y ? x : 2 * y; },
					"颜色加深": function(x, y) { return 255 - 255 * (255 - x) / y; },
					"线性加深": function(x, y) { var j = x + y; return j > 255 ? j - 255 : 0; },
					"线性减淡": function(x, y) { var j = x + y; return j > 255 ? 255 : j; },
					"柔光": function(x, y) { return 127.5 > y ? ((2 * y - 255) * (255 - x) / 65025 + 1) * x : (2 * y - 255) * (Math.sqrt(x / 255) - x / 255) + x; },
					"亮光": function(x, y) { return 127.5 > y ? 255 * (1 - (255 - x) / (2 * y)) : x / (2 * (1 - y / 255)); },
					"线性光": function(x, y) { var j = x + 2 * y - 255; return j > 255 ? 255 : j; },
					"实色混合": function(x, y) { return y < 255 - x ? 0 : 255; }
				};
				return {
					add: function(a, b, c, d, e, f, g, h) {
						var dst = a.data, src = b.data,
							dw = a.width, sw = b.width,
							len = src.length, total = dst.length,
							blend = BLENDS[c] || BLENDS["正常"],
							inv, k0, k1, k2, mask, o, n, lim, row, col, cx, cy;
						e = e || 0; f = f || 0; d = d || 1; h = h || "RGB";
						/[RGB]+/.test(h) || (h = "RGB");
						mask = h.replace("R", "0").replace("G", "1").replace("B", "2");
						k0 = -1 < mask.indexOf("0"); k1 = -1 < mask.indexOf("1"); k2 = -1 < mask.indexOf("2");
						inv = 1 - d;
						if (e === 0 && f === 0 && sw === dw) {
							/*同尺寸无偏移：源索引即目标索引，省掉逐像素除法/取模；保留 l-4>n 的原有边界语义*/
							lim = total < len - 4 ? total : len - 4;
							for (o = 0; o < lim; o += 4) {
								if (src[o + 3] === 0) continue;
								dst[o + 3] = src[o + 3];
								if (k0) dst[o] = inv * dst[o] + d * blend(dst[o], src[o]);
								if (k1) dst[o + 1] = inv * dst[o + 1] + d * blend(dst[o + 1], src[o + 1]);
								if (k2) dst[o + 2] = inv * dst[o + 2] + d * blend(dst[o + 2], src[o + 2]);
							}
						} else {
							/*行列随像素顺序递增：逐像素不再做除法与取模*/
							for (o = 0, row = 0, col = 0; o < total; o += 4, col++) {
								if (col === dw) {
									col = 0;
									row++;
								}
								cx = col - e;
								cy = row - f;
								n = (cy * sw + cx) * 4;
								if (n >= 0 && len - 4 > n && sw > cx && cx >= 0) {
									if (src[n + 3] === 0) continue;
									dst[o + 3] = src[n + 3];
									if (k0) dst[o] = inv * dst[o] + d * blend(dst[o], src[n]);
									if (k1) dst[o + 1] = inv * dst[o + 1] + d * blend(dst[o + 1], src[n + 1]);
									if (k2) dst[o + 2] = inv * dst[o + 2] + d * blend(dst[o + 2], src[n + 2]);
								}
							}
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("brightness", function() {
				return {
					process: function(a, b) {
						var c = a.data,
							d = b[0] / 50,
							e = Math.tan((45 + 44 * ((b[1] || 0) / 50)) * Math.PI / 180),
							sub = 127.5 * (1 - d),
							add = 127.5 * (1 + d),
							f, g;
						for (f = 0, g = c.length; f < g; f += 4) {
							c[f] = (c[f] - sub) * e + add;
							c[f + 1] = (c[f + 1] - sub) * e + add;
							c[f + 2] = (c[f + 2] - sub) * e + add;
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("applyMatrix", function(a) {
				return {
					process: function(b) {
						var c, d, e, f, g, h, i, j, k, l, m, n, o, p;
						for (c = b.data, d = b.width, e = new a.lib.dorsyMath.Matrix([-2, -4, -4, -4, -2, -4, 0, 8, 0, -4, -4, 8, 24, 8, -4, -4, 0, 8, 0, -4, -2, -4, -4, -4, -2], 25, 1),
							f = [], g = 0, h = c.length; h > g; g += 4)
							if (i = g / 4, j = parseInt(i / d),
								k = i % d, 0 != j && 0 != k) {
								for (l = [
										[],
										[],
										[]
									], m = -2; 3 > m; m++)
									for (n = j + m, o = -2; 3 > o; o++)
										for (p = 4 * (n * d + (k + o)),
											i = 0; 3 > i; i++) l[i].push(c[p + i]);
								for (j = new a.lib.dorsyMath.Matrix(l, 3, 25).mutiply(e), i = 0; 3 > i; i++) f[g + i] = j.data[i];
								f[g + 4] = c[g + 4];
							}
						for (g = 0, h = c.length; h > g; g++) c[g] = f[g] || c[g];
						return b;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("config", function() {
				var a = {
						"灰度处理": "toGray",
						"反色": "toReverse",
						"灰度阈值": "toThresh",
						"高斯模糊": "gaussBlur",
						"亮度": "brightness",
						"浮雕效果": "embossment",
						"查找边缘": "borderline",
						"色相/饱和度调节": "setHSI",
						"马赛克": "mosaic",
						"油画": "oilPainting",
						"腐蚀": "corrode",
						"锐化": "sharp",
						"添加杂色": "noise",
						"曲线": "curve",
						"暗角": "darkCorner",
						"喷点": "dotted"
					},
					b = {
						"美肤": "softenFace",
						"素描": "sketch",
						"自然增强": "softEnhancement",
						"紫调": "purpleStyle",
						"柔焦": "soften",
						"复古": "vintage",
						"黑白": "gray",
						"仿lomo": "lomo",
						"亮白增强": "strongEnhancement",
						"灰白": "strongGray",
						"灰色": "lightGray",
						"暖秋": "warmAutumn",
						"木雕": "carveStyle",
						"粗糙": "rough"
					};
				return {
					getModuleName: function(b) {
						return a[b] || b;
					},
					getEasyFun: function(a) {
						return b[a] || a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("corrode", function() {
				return {
					process: function(a, b) {
						var c, d, e, f, g, h, i, j, k, kb, ib, he;
						for (c = parseInt(b[0]) || 3, d = a.data, e = a.width, f = a.height, g = 0; e > g; g++)
							for (h = 0, he = 0; f > h; h++, he += e)
								for (i = ((2 * Math.random() * c) | 0) - c,
									j = ((2 * Math.random() * c) | 0) - c, k = he + g, i = (h + i) * e + g + j,
									kb = 4 * k, ib = 4 * i, j = 0; 3 > j; j++) d[kb + j] = d[ib + j];
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("curve", function(a) {
				return {
					process: function(b, c) {
						var math = a.lib.dorsyMath,
							lut = new Float64Array(256),
							e = b.data, n, v;
						/*插值只依赖 0~255 的输入：先建查找表，避免逐像素重复做 O(控制点²) 的拉格朗日求值*/
						for (v = 0; v < 256; v++) lut[v] = math.lagrange(c[0], c[1], v);
						for (n = 0; n < e.length; n += 4) {
							e[n] = lut[e[n]];
							e[n + 1] = lut[e[n + 1]];
							e[n + 2] = lut[e[n + 2]];
						}
						return b;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("darkCorner", function(a) {
				return {
					process: function(b, c) {
						var d = parseInt(c[0]) || 3,
							e = c[1] || 30,
							f = b.data, g = b.width, h = b.height,
							i = 2 * g / 3, j = h / 2,
							k = Math.sqrt(i * i + j * j),
							l, m, n, q, u, bez, dx, dy, dx2;
						d = k * (1 - d / 10);
						for (l = 0; l < g; l++) {
							/*列偏移与列起点在内层循环里不变：预先折出，逐像素只剩加减*/
							dx = l - i;
							dx2 = dx * dx;
							n = 4 * l;
							for (m = 0; m < h; m++, n += 4 * g) {
								/*距离与贝塞尔权重每像素只算一次，三通道共用；不再逐通道创建复数对象*/
								dy = m - j;
								q = (Math.sqrt(dx2 + dy * dy) - d) / (k - d);
								0 > q && (q = 0);
								u = 1 - q;
								bez = .06 * q * (u * u) + 3 * .3 * q * q * u + q * q * q;
								f[n] -= bez * f[n] * e / 255;
								f[n + 1] -= bez * f[n + 1] * e / 255;
								f[n + 2] -= bez * f[n + 2] * e / 255;
							}
						}
						return b;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("dorsyMath", function(a) {
				var b = {
					FFT1: function(a) {
						function c() {
							var g, h, i, j, k, l, m, n, o, p, q;
							for (e++, g = d / Math.pow(2, e), h = d / g, i = 0; g > i; i++)
								for (j = i * h,
									k = (i + 1) * h - 1, l = e, m = Math.pow(2, l - 1), n = 0; k - m >= j; j++) o = j + m,
									p = n * d / Math.pow(2, l), q = p + d / 4, a[j] instanceof b.C || (a[j] = new b.C(a[j])),
									a[o] instanceof b.C || (a[o] = new b.C(a[o])), p = a[j].plus(a[o].mutiply(f[p])),
									q = a[j].plus(a[o].mutiply(f[q])), a[j] = p, a[o] = q, n++;
							g > 1 && c();
						}
						for (var d = a.length, e = 0, f = [], g = 0; d > g; g++) f[g] = this.exp(-2 * Math.PI * g / d);
						return c(), a;
					},
					DFT: function() {},
					Matrix: function(a, b, c) {
						var d, e, f = [];
						if (b) {
							if (isNaN(b) ? (d = /(\d+)\*/.exec(b)[1], b = /\*(\d+)/.exec(b)[1]) : (d = b, b = c),
								a[0] && a[0][0])
								for (c = 0; d > c; c++)
									for (f[c] = [], e = 0; b > e; e++) f[c][e] = a[c][e] || 0;
							else
								for (c = 0; d > c; c++)
									for (f[c] = [],
										e = 0; b > e; e++) f[c][e] = a[c * b + e] || 0;
							this.m = d, this.n = b;
						} else this.m = a.length, this.n = a[0].length;
						this.data = f;
					},
					C: function(a, b) {
						this.r = a || 0, this.i = b || 0;
					},
					exp: function(a, c) {
						a = a || 0, c = c || 1;
						var d = new b.C();
						return d.r = c * Math.cos(a), d.i = c * Math.sin(a), d;
					},
					lagrange: function(a, b, d) {
						var c = a.length, e, f, g, h, i;
						for (e = 0, f = 0; c > f; f++) {
							for (g = 1, h = 1, i = 0; c > i; i++) i != f && (g *= a[f] - a[i], h *= d - a[i]);
							e += b[f] * (h / g);
						}
						return e;
					},
					/*逐像素直接累加卷积，不再为每个像素创建 Matrix 和三维临时数组，显著降低大图 GC 压力*/
					applyMatrix: function(c, d, e) {
						var f = c.data,
							g = c.width,
							l = c.height,
							half = (Math.sqrt(d.length) - 1) / 2 | 0,
							/*用一份等尺寸快照代替稀疏 out 数组：大图下稀疏数组会膨胀成字典模式占用数倍内存*/
							src = f.slice(),
							k, n, o, q, r, s, t, w, rr, gg, bb, base, off, col2;
						e = e || 0;
						/*行列随像素顺序递增：逐像素不再做除法与取模*/
						n = 0;
						o = 0;
						for (k = 0; k < f.length; k += 4) {
							if (o === g) {
								o = 0;
								n++;
							}
							/*首行首列没有上下左右邻居，原样跳过*/
							if (n !== 0 && o !== 0) {
								rr = gg = bb = 0; w = 0;
								for (q = -half; q <= half; q++) {
									/*越界像素按 0 参与卷积，与原来 Matrix 填充 0 的行为一致*/
									r = n + q;
									if (r < 0 || r >= l) {
										w += 2 * half + 1;
										continue;
									}
									/*本行起始字节固定：列偏移按 4 字节递增，省掉逐次乘法*/
									base = 4 * (r * g + o);
									for (s = -half, off = -4 * half; s <= half; s++, w++, off += 4) {
										col2 = o + s;
										if (col2 >= 0 && col2 < g) {
											t = base + off;
											rr += src[t] * d[w], gg += src[t + 1] * d[w], bb += src[t + 2] * d[w];
										}
									}
								}
								/*读快照写原图，等价于原先“先算 out 再统一回写”，且无需第二遍全量遍历*/
								if (rr && rr < e) f[k] = rr;
								if (gg && gg < e) f[k + 1] = gg;
								if (bb && bb < e) f[k + 2] = bb;
							}
							o++;
						}
						return c;
					},
					/*out 可选：传入复用对象可避免逐像素新建结果对象（applyInHSI 热路径）*/
					RGBToHSI: function(a, b, c, out) {
						var d = (a - b + a - c) / 2 / Math.sqrt((a - b) * (a - b) + (a - c) * (b - c)) || 0,
							d = Math.acos(d),
							d = c > b ? 2 * Math.PI - d : d,
							e = 1 - 3 * Math.min(a, b, c) / (a + b + c);
						d > 2 * Math.PI && (d = 2 * Math.PI); 0 > d && (d = 0);
						out = out || {};
						out.H = d; out.S = e; out.I = (a + b + c) / 3;
						return out;
					},
					HSIToRGB: function(a, b, c, out) {
						var d, e, f;
						if (0 > a ? (a %= 2 * Math.PI, a += 2 * Math.PI) : a %= 2 * Math.PI, a <= 2 * Math.PI / 3) d = c * (1 - b),
							e = c * (1 + b * Math.cos(a) / Math.cos(Math.PI / 3 - a)),
							f = 3 * c - (e + d);
						else a <= 4 * Math.PI / 3 ? (a -= 2 * Math.PI / 3,
							e = c * (1 - b), f = c * (1 + b * Math.cos(a) / Math.cos(Math.PI / 3 - a)), d = 3 * c - (f + e)) : (a -= 4 * Math.PI / 3,
							f = c * (1 - b), d = c * (1 + b * Math.cos(a) / Math.cos(Math.PI / 3 - a)), e = 3 * c - (f + d));
						out = out || {};
						out.R = e; out.G = f; out.B = d;
						return out;
					},
					applyInHSI: function(a, b) {
						var c = a.data, d, hsi = {}, rgb = {}, f;
						/*复用两个结果对象，消除逐像素两次对象分配的 GC 压力*/
						for (d = 0; d < c.length; d += 4) {
							f = this.RGBToHSI(c[d], c[d + 1], c[d + 2], hsi);
							b(f);
							1 < f.S && (f.S = 1); 0 > f.S && (f.S = 0);
							f = this.HSIToRGB(f.H, f.S, f.I, rgb);
							c[d] = f.R; c[d + 1] = f.G; c[d + 2] = f.B;
						}
					},
					/*设定固定色相/饱和度（暖秋、复古走这条）：H、S 是常量，输出只与像素亮度和线性相关，
					  因此把三次三角函数预先算成系数，逐像素只剩加减乘，去掉 acos 与两次 cos。
					  数学上与 RGBToHSI→回调→HSIToRGB 完全等价（同样的运算顺序），像素输出保持一致。*/
					applySetHSI: function(a, H, S, dI) {
						var d = a.data,
							TWO = 2 * Math.PI,
							K2 = TWO / 3,
							THIRD = Math.PI / 3,
							h, k, branch, i, R, G, B, I, f1, f2;
						h = 0 > H ? (H % TWO + TWO) : H % TWO;
						1 < S && (S = 1);
						0 > S && (S = 0);
						if (h <= K2) {
							branch = 0;
						} else if (h <= K2 * 2) {
							branch = 1;
							h -= K2;
						} else {
							branch = 2;
							h -= K2 * 2;
						}
						/*与 HSIToRGB 内部一致的求值顺序，保证末位一致*/
						k = S * Math.cos(h) / Math.cos(THIRD - h);
						f1 = 1 - S;
						f2 = 1 + k;
						for (i = 0; i < d.length; i += 4) {
							I = (d[i] + d[i + 1] + d[i + 2]) / 3 + dI;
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
							d[i] = R; d[i + 1] = G; d[i + 2] = B;
						}
					},
					applyInCoordinate: function() {},
					distance: function(a, c) {
						c = c || [0, 0];
						var dx = a[0] - c[0], dy = a[1] - c[1];
						return Math.sqrt(dx * dx + dy * dy);
					},
					xyToIFun: function(a, b, c, d) {
						return 4 * (c * a + b) + (d || 0);
					},
					xyCal: function(a, b, c, d, e) {
						var f = a.width, g, h;
						for (g = 0; 3 > g; g++) h = this.xyToIFun(f, b, c, g), a[h] = d(a[h]);
						e && (a[h + 1] = e(a[h + 1]));
					}
				};
				return b.Matrix.prototype = {
					plus: function(a) {
						var c, d, e;
						if (this.m != a.m || this.n != a.n) throw Error("矩阵加法行列不匹配");
						for (c = new b.Matrix([], this.m, this.n), d = 0; d < this.m; d++)
							for (e = 0; e < this.n; e++) c.data[d][e] = this.data[d][e] + a.data[d][e];
						return c;
					},
					minus: function(a) {
						var c, d, e;
						if (this.m != a.m || this.n != a.n) throw Error("矩阵减法法行列不匹配");
						for (c = new b.Matrix([], this.m, this.n), d = 0; d < this.m; d++)
							for (e = 0; e < this.n; e++) c.data[d][e] = this.data[d][e] - a.data[d][e];
						return c;
					},
					mutiply: function(a) {
						var c, d, e, f, g;
						if (this.n != a.m) throw Error("矩阵乘法行列不匹配");
						for (c = new b.Matrix([], this.m, a.n), d = 0; d < this.m; d++)
							for (e = 0; e < a.n; e++) {
								for (f = 0, g = 0; g < this.n; g++) f += this.data[d][g] * a.data[g][e];
								c.data[d][e] = f;
							}
						return c;
					}
				}, b.C.prototype = {
					plus: function(a) {
						var c = new b.C();
						return c.r = this.r + a.r, c.i = this.i + a.i, c;
					},
					minus: function(a) {
						var c = new b.C();
						return c.r = this.r - a.r, c.i = this.i - a.i, c;
					},
					mutiply: function(a) {
						var c = new b.C();
						return c.r = this.r * a.r - this.i * a.i, c.i = this.r * a.i + this.i * a.r, c;
					},
					divide: function(a) {
						var c = new b.C(),
							d = a.mutiply(a.conjugated());
						return a = this.mutiply(a.conjugated()), c.r = a.r / d.r, c.i = a.i / d.r, c;
					},
					conjugated: function() {
						return new b.C(this.r, -this.i);
					},
					distance: function() {
						return Math.sqrt(this.r * this.r + this.i * this.i);
					}
				}, b;
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("dotted", function(a) {
				return {
					process: function(b, c) {
						var d = parseInt(c[0]) || 1,
							e = parseInt(c[1]) || 1,
							f = b.data, g = b.width, h = b.height,
							i = 2 * d + 1,
							/*偏移表拍平成一维，内联索引计算，去掉每点 4 次闭包调用*/
							j = [], k = e * e, ex, ey, bx, by, cx, cy, m, n, o, idx;
						for (ex = -d; ex < d; ex++)
							for (ey = -d; ey < d; ey++)
								ex * ex + ey * ey > k && j.push(ex, ey);
						cx = parseInt(g / i); cy = parseInt(h / i);
						for (bx = 0; bx < cx; bx++)
							for (by = 0; by < cy; by++) {
								m = parseInt((bx + .5) * i); n = parseInt((by + .5) * i);
								for (o = 0; o < j.length; o += 2) {
									idx = 4 * ((n + j[o + 1]) * g + (m + j[o]));
									f[idx + 3] = 225; f[idx + 2] = 225; f[idx] = 225; f[idx + 1] = 225;
								}
							}
						return b;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("easy", function() {
				/*特效函数表只构建一次，避免每次 ps() 重建 14 个闭包*/
				var fns = {
							softenFace: function() {
								return this.clone().add(this.act("高斯模糊", 10), "滤色").act("亮度", -10, 5);
							},
							sketch: function() {
								var a = this.act("灰度处理").clone();
								return this.add(a.act("反色").act("高斯模糊", 8), "颜色减淡").act("锐化", 1);
							},
							softEnhancement: function() {
								return this.act("曲线", [0, 190, 255], [0, 229, 255]);
							},
							purpleStyle: function() {
								var a = this.clone();
								return this.add(a.act("高斯模糊", 3), "正片叠底", "RG");
							},
							soften: function() {
								var a = this.clone();
								return this.add(a.act("高斯模糊", 6), "变暗");
							},
							vintage: function() {
								return this.act("灰度处理").add(shearphoto[a](this.canvas.width, this.canvas.height, "#808080").act("添加杂色").act("高斯模糊", 4).act("色相/饱和度调节", 32, 19, 0, !0), "叠加");
							},
							gray: function() {
								return this.act("灰度处理");
							},
							lomo: function() {
								return this.clone().add(this.clone(), "滤色").add(this.clone(), "柔光").add(this.clone().act("反色"), "正常", "20%", "B").act("暗角", 6, 200);
							},
							strongEnhancement: function() {
								return this.clone().add(this.clone().act("曲线", [0, 50, 255], [0, 234, 255]), "柔光");
							},
							strongGray: function() {
								return this.act("灰度处理").act("曲线", [0, 61, 69, 212, 255], [0, 111, 176, 237, 255]);
							},
							lightGray: function() {
								return this.act("灰度处理").act("曲线", [0, 60, 142, 194, 255], [0, 194, 240, 247, 255]);
							},
							warmAutumn: function() {
								var a = this.clone().act("色相/饱和度调节", 36, 47, 8, !0).act("暗角", 6, 150);
								return this.add(a, "叠加");
							},
							carveStyle: function() {
								var a = this.clone().act("马赛克").act("查找边缘").act("浮雕效果");
								return this.add(a, "线性光");
							},
							rough: function() {
								return this.add(shearphoto[a](this.canvas.width, this.canvas.height, "#000").act("喷点").act("反色").act("浮雕效果"), "叠加");
							}
				};
				return {
					getFun: function(b) {
						return fns[b];
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("embossment", function() {
				return {
					process: function(a) {
						var b = a.data, c = a.width,
							/*等尺寸快照代替稀疏 d 数组，避免大图下字典模式内存膨胀*/
							src = b.slice(),
							/*对角邻域偏移只跟字节位置和行宽有关：预先折成常量，逐像素不再做除法与取模*/
							rowStep = 4 * c,
							e, f, g, j, v, col = 0;
						for (e = 0, f = b.length; e < f; e += 4) {
							if (col === c) col = 0;
							/*首行首列没有上/左邻居，原样跳过*/
							if (e >= rowStep && col !== 0) {
								g = e - rowStep - 4;
								j = e + rowStep + 4;
								v = src[g] - src[j] + 127.5; if (v) b[e] = v;
								v = src[g + 1] - src[j + 1] + 127.5; if (v) b[e + 1] = v;
								v = src[g + 2] - src[j + 2] + 127.5; if (v) b[e + 2] = v;
							}
							col++;
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("gaussBlur", function() {
				return {
					process: function(a, b, c) {
						var d, e, f, g, h, i, j = a.data,
							k = a.width,
							l = a.height,
							m = [],
							n = 0;
						for (b = Math.floor(b) || 3, c = c || b / 3, d = 1 / (Math.sqrt(2 * Math.PI) * c),
							g = -1 / (2 * c * c), h = 0, c = -b; b >= c; c++, h++) f = d * Math.exp(g * c * c),
							m[h] = f, n += f;
						for (h = 0, c = m.length; c > h; h++) m[h] /= n;
						for (d = 0; l > d; d++)
							for (c = 0; k > c; c++) {
								for (n = e = f = g = 0, i = -b; b >= i; i++) h = c + i, h >= 0 && k > h && (h = 4 * (d * k + h),
									e += j[h] * m[i + b], f += j[h + 1] * m[i + b], g += j[h + 2] * m[i + b], n += m[i + b]);
								h = 4 * (d * k + c), j[h] = e / n, j[h + 1] = f / n, j[h + 2] = g / n;
							}
						for (c = 0; k > c; c++)
							for (d = 0; l > d; d++) {
								for (n = e = f = g = 0, i = -b; b >= i; i++) h = d + i, h >= 0 && l > h && (h = 4 * (h * k + c),
									e += j[h] * m[i + b], f += j[h + 1] * m[i + b], g += j[h + 2] * m[i + b], n += m[i + b]);
								h = 4 * (d * k + c), j[h] = e / n, j[h + 1] = f / n, j[h + 2] = g / n;
							}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("borderline", function(a) {
				return {
					process: function(b) {
						return a.lib.dorsyMath.applyMatrix(b, [0, 1, 0, 1, -4, 1, 0, 1, 0], 250);
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("mosaic", function() {
				return {
					process: function(a, b) {
						var c = parseInt(b[0]) || 3,
							d = a.data, e = a.width, f = a.height,
							size = 2 * c + 1, area = size * size,
							cols = parseInt(e / size), rows = parseInt(f / size),
							gx, gy, m, n, o, r, gg, bb, base, rowBase;
						for (gx = 0; gx < cols; gx++)
							for (gy = 0; gy < rows; gy++) {
								/*块内索引只跟块原点和行列偏移有关：按行折成常量，逐像素只做加法*/
								base = 4 * (gy * size * e + gx * size);
								/*块均值用标量累加，去掉每块两个临时数组*/
								r = gg = bb = 0;
								for (m = 0, rowBase = base; m < size; m++, rowBase += 4 * e)
									for (n = 0, o = rowBase; n < size; n++, o += 4) {
										r += d[o]; gg += d[o + 1]; bb += d[o + 2];
									}
								r /= area; gg /= area; bb /= area;
								for (m = 0, rowBase = base; m < size; m++, rowBase += 4 * e)
									for (n = 0, o = rowBase; n < size; n++, o += 4) {
										d[o] = r; d[o + 1] = gg; d[o + 2] = bb;
									}
							}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("noise", function() {
				return {
					process: function(a, b) {
						var c = parseInt(b[0]) || 100,
							d = a.data, n, k;
						/*各像素独立：线性遍历缓存友好；|0 代替 parseInt 避免数字转字符串*/
						for (n = 0; n < d.length; n += 4) {
							k = (2 * Math.random() * c | 0) - c; d[n] += k;
							k = (2 * Math.random() * c | 0) - c; d[n + 1] += k;
							k = (2 * Math.random() * c | 0) - c; d[n + 2] += k;
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("oilPainting", function() {
				return {
					process: function(a, b) {
						var c = parseInt(b[0]) || 16,
							d = a.data, n, j;
						for (n = 0; n < d.length; n += 4) {
							j = (d[n] + d[n + 1] + d[n + 2]) / 3;
							j = (j / c | 0) * c;
							d[n] = j; d[n + 1] = j; d[n + 2] = j;
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("setHSI", function(a) {
				return {
					process: function(b, c) {
						c[0] = c[0] / 180 * Math.PI;
						c[1] = c[1] / 100 || 0;
						c[2] = 255 * (c[2] / 100) || 0;
						c[3] = c[3] || !1;
						/*固定色相/饱和度：走常量系数快路径，省掉逐像素 acos 与两次 cos*/
						if (c[3]) {
							a.lib.dorsyMath.applySetHSI(b, c[0], c[1], c[2]);
						} else {
							a.lib.dorsyMath.applyInHSI(b, function(a) {
								a.H += c[0]; a.S += c[1]; a.I += c[2];
							});
						}
						return b;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("sharp", function() {
				return {
					process: function(a, b) {
						var c = b[0] || .6, d = a.data, e = a.width,
							/*邻域偏移只跟字节位置和行宽有关：预先折成常量，逐像素不再做除法与取模*/
							rowStep = 4 * e,
							f, g, up, left, diag, col = 0;
						for (f = 0, g = d.length; f < g; f += 4) {
							if (col === e) col = 0;
							/*首行首列没有上/左邻居，原样跳过*/
							if (f >= rowStep && col !== 0) {
								diag = f - rowStep - 4;
								up = f - rowStep;
								left = f - 4;
								/*保持原位读写（读已处理邻居），与原有锐化结果一致*/
								d[f] += (d[f] - (d[up] + d[left] + d[diag]) / 3) * c;
								d[f + 1] += (d[f + 1] - (d[up + 1] + d[left + 1] + d[diag + 1]) / 3) * c;
								d[f + 2] += (d[f + 2] - (d[up + 2] + d[left + 2] + d[diag + 2]) / 3) * c;
							}
							col++;
						}
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("toGray", function() {
				return {
					process: function(a) {
						var b, c, d, e;
						for (b = a.data, c = 0, d = b.length; d > c; c += 4) e = (b[c] + b[c + 1] + b[c + 2]) / 3 | 0,
							b[c + 2] = b[c + 1] = b[c] = e;
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("toReverse", function() {
				return {
					process: function(a) {
						for (var b = a.data, c = 0, d = b.length; d > c; c += 4) b[c] = 255 - b[c], b[c + 1] = 255 - b[c + 1],
							b[c + 2] = 255 - b[c + 2];
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("toThresh", function(a) {
				return {
					process: function(b, c) {
						var d, e, t;
						b = a.lib.toGray.process(b);
						d = b.data; t = c[0] || 128;
						/*按像素步进，跳过 alpha，去掉逐字节取模*/
						for (e = 0; e < d.length; e += 4) {
							d[e] = d[e] > t ? 255 : 0;
							d[e + 1] = d[e + 1] > t ? 255 : 0;
							d[e + 2] = d[e + 2] > t ? 255 : 0;
						}
						return b;
					}
				};
			});
		}("psLib");
} catch (e) {}
})();

/*psLib 与 GIF 管线同处 Worker 作用域，启动时缓存函数引用，逐帧处理不再反复查命名空间*/
const psLib = self.shearphoto.psLib;

/*GIF 库通过事件交接，不占用全局变量；编解码库内联在文件末尾，监听器必须先注册，
  未登记时 GIF 消息直接报错，由调用方回退主线程*/
let gifLib = null;
self.addEventListener("shearphoto:gif", function(event) {
	const detail = event && event.detail;
	if (detail && isFunction(detail.encode)) gifLib = detail;
});

/*原图特效名：主线程固定下发中文键，Worker 只认这一个常量，避免多处散落字面量*/
const EFFECT_ORIGINAL = "原图";

/*--------------------------GIF 管线：解码缓存 + 批量帧特效 + 编码--------------------------*/
/*解码缓存：同一 GIF 只解码一次，切换特效时复用 raw 帧*/
const gifCache = { sourceId: null, meta: null, frames: null };
/*编码结果缓存：key = 源ID|特效|缩放边|调色板|预览边；换源时整体清空，超限淘汰最旧一项。
  用 Map 保留写入顺序，查询/删除都是 O(1)*/
const gifResultCache = new Map();
const GIF_RESULT_CACHE_MAX = 4;
/*最近一次编码对应的处理后帧，供同 key 缓存命中直接带回*/
let gifLastFrames = null;

function gifResultCacheClear() {
	gifResultCache.clear();
	gifLastFrames = null;
}

function gifCacheSet(key, buf) {
	gifResultCache.set(key, buf);
	while (gifResultCache.size > GIF_RESULT_CACHE_MAX) {
		const old = gifResultCache.keys().next().value;
		gifResultCache.delete(old);
		if (gifLastFrames && gifLastFrames.key === old) gifLastFrames = null;
	}
}

/*把大致颜色数换算成每通道级数（GIF 最多 255 色，级数上限 6 → 216 色）*/
function gifLevelsFromColors(colors) {
	const levels = Math.round(Math.cbrt(Math.max(8, Math.min(255, colors || 216))));
	return Math.max(2, Math.min(6, levels));
}

/*超限错误带 limit 标记：主线程据此直接终止，不再回退主线程重算*/
function gifLimitError(message) {
	const error = new Error(message);
	error.limit = true;
	return error;
}

/*上限校验：口径由编解码库提供（与主线程同一份）*/
function gifValidate(meta, limits) {
	const code = gifLib.validateGifLimits(meta, limits);
	if (code === "frames") {
		const count = meta && meta.frames ? meta.frames.length : 0;
		throw gifLimitError("GIF 帧数过多（" + count + " 帧），最多支持 " + limits.maxFrames + " 帧");
	}
	if (code === "pixels") throw gifLimitError("GIF 帧数或尺寸过大，无法处理");
}

/*解码整只 GIF 为 raw 帧并按 sourceId 缓存：切换特效时复用，不重复解码*/
function gifDecode(sourceId, buffer, limits) {
	if (gifCache.sourceId === sourceId && gifCache.frames) {
		return { meta: gifCache.meta, frames: gifCache.frames };
	}
	const lib = gifLib;
	let bytes = new Uint8Array(buffer);
	let meta, frames, i, f;
	try {
		meta = lib.decode(bytes);
		gifValidate(meta, limits);
		frames = lib.decodeFrames(bytes, { gif: meta });
		if (!frames || !frames.length) throw new Error("GIF 帧读取失败");
	} catch (firstError) {
		/*截断 GIF：补结束符后重解，避免回退主线程同步解码造成卡屏*/
		const salvaged = lib.salvageGifBuffer(buffer);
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
			delay: isNumber(f.delay) && isFinite(f.delay) ? f.delay : 50
		};
	}
	/*换源时清掉上一个 GIF 的编码结果缓存，避免占住内存*/
	gifResultCacheClear();
	gifCache.sourceId = sourceId;
	gifCache.meta = meta;
	gifCache.frames = frames;
	return { meta: meta, frames: frames };
}

/*离屏画布缓存：raw→画布与逐帧缩放共用同一套「尺寸变化重建上下文」规则*/
const gifScratch = { canvas: null, ctx: null };
const gifScale = { canvas: null, ctx: null };
function gifCanvasCache(cache, width, height) {
	if (!cache.canvas) {
		cache.canvas = new OffscreenCanvas(width, height);
	} else if (cache.canvas.width !== width || cache.canvas.height !== height) {
		cache.canvas.width = width;
		cache.canvas.height = height;
		cache.ctx = null;
	}
	if (!cache.ctx) cache.ctx = cache.canvas.getContext("2d", { willReadFrequently: true });
	return cache;
}

/*复用同一张离屏画布与上下文做 raw→画布转换，避免每帧重复创建/获取*/
function gifCanvasFromRaw(raw) {
	const width = raw.width,
		height = raw.height;
	gifCanvasCache(gifScratch, width, height).ctx.putImageData(new ImageData(raw.data, width, height), 0, 0);
	return gifScratch.canvas;
}

/*单帧特效：像素全程留在 Worker，不回主线程。
  owned=true 表示源像素归当前调用独占（子 Worker 分片），直接复用不复制；
  其余场景先复制源像素，避免原地修改污染解码缓存*/
function gifFrameEffect(raw, name, owned) {
	if (name === EFFECT_ORIGINAL) {
		return {
			data: owned ? raw.data : new Uint8ClampedArray(raw.data),
			width: raw.width,
			height: raw.height,
			delay: raw.delay
		};
	}
	const AP = psLib(raw.width, raw.height, null, true);
	AP.imgData = new ImageData(owned ? raw.data : new Uint8ClampedArray(raw.data), raw.width, raw.height);
	const result = AP.ps(name);
	return { data: result.imgData.data, width: raw.width, height: raw.height, delay: raw.delay };
}

/*单帧缩放：复用离屏画布与上下文，高质量插值输出新 raw 帧*/
function gifFrameScale(raw, outW, outH) {
	const src = gifCanvasFromRaw(raw),
		ctx = gifCanvasCache(gifScale, outW, outH).ctx;
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.clearRect(0, 0, outW, outH);
	ctx.drawImage(src, 0, 0, raw.width, raw.height, 0, 0, outW, outH);
	return { data: ctx.getImageData(0, 0, outW, outH).data, width: outW, height: outH, delay: raw.delay };
}

/*按最大边等比缩放尺寸；不超限时返回原尺寸*/
function gifFitEdge(w, h, edge) {
	if (!(edge > 0) || (w <= edge && h <= edge)) return [w, h];
	const ratio = w / h;
	let outW = edge,
		outH = Math.max(1, Math.round(outW / ratio));
	if (outH > edge) {
		outH = edge;
		outW = Math.max(1, Math.round(outH * ratio));
	}
	return [outW, outH];
}

/*统一编码参数：帧尺寸与画布宽高对齐，保留循环与调色板配置*/
function gifEncode(meta, frames, w, h, maxColors) {
	return gifLib.encode({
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

/*保存路径：主线程只把基准帧位图转移过来，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
function handleGifEncodeBitmaps(data) {
	const w = data.width,
		h = data.height,
		bw = data.baseWidth,
		bh = data.baseHeight;
	const canvas = new OffscreenCanvas(w, h),
		ctx = canvas.getContext("2d", { willReadFrequently: true });
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	const frames = data.frames.map(function(f) {
		let d;
		try {
			ctx.clearRect(0, 0, w, h);
			ctx.drawImage(f.bitmap, 0, 0, bw, bh, 0, 0, w, h);
			d = ctx.getImageData(0, 0, w, h).data;
		} finally {
			/*位图无论成功失败都释放，避免异常时占住像素内存*/
			if (f.bitmap && isFunction(f.bitmap.close)) f.bitmap.close();
		}
		return { data: d, width: w, height: h, delay: f.delay };
	});
	return gifEncode({ looped: data.looped, loopCount: data.loopCount }, frames, w, h, data.maxColors).then(function(buf) {
		return { id: data.id, gif: buf };
	});
}

/*--------------------------并行帧特效：子 Worker 池--------------------------*/
const gifPool = { list: null, seq: 0, idleTimer: 0 };
const GIF_POOL_IDLE_MS = 30000;

/*批量终止子 Worker：terminate 对已结束的 Worker 同样幂等*/
function gifTerminateWorkers(list) {
	if (!list) return;
	for (let i = 0; i < list.length; i++) list[i].terminate();
}

/*空闲一段时间后释放子 Worker 与大对象缓存，避免页面常驻多线程和几十 MB 像素*/
function gifPoolScheduleIdle() {
	if (!gifPool.list) return;
	if (gifPool.idleTimer) clearTimeout(gifPool.idleTimer);
	gifPool.idleTimer = setTimeout(function() {
		gifPool.idleTimer = 0;
		gifTerminateWorkers(gifPool.list);
		gifPool.list = null;
		/*解码缓存、编码结果与临时画布一起放掉；下次使用重新创建，换取常驻内存下降*/
		gifCache.sourceId = null;
		gifCache.meta = null;
		gifCache.frames = null;
		gifResultCacheClear();
		gifScratch.canvas = null;
		gifScratch.ctx = null;
		gifScale.canvas = null;
		gifScale.ctx = null;
	}, GIF_POOL_IDLE_MS);
}

/*懒创建子 Worker（复用同一个 worker 脚本）；不支持嵌套 Worker 时返回空数组，调用方退回串行*/
function gifPoolWorkers() {
	if (gifPool.idleTimer) {
		clearTimeout(gifPool.idleTimer);
		gifPool.idleTimer = 0;
	}
	if (gifPool.list) return gifPool.list;
	const href = self.location && self.location.href;
	if (!isFunction(self.Worker) || !href) {
		gifPool.list = [];
		return gifPool.list;
	}
	const cores = (self.navigator && self.navigator.hardwareConcurrency) || 4,
		count = Math.max(1, Math.min(3, cores - 1));
	const list = [];
	try {
		for (let i = 0; i < count; i++) list.push(new Worker(href));
	} catch (error) {
		/*创建到一半失败时销毁已建 Worker，避免残留线程*/
		gifTerminateWorkers(list);
		list.length = 0;
	}
	gifPool.list = list;
	return list;
}

/*子 Worker 收到的分片任务：逐帧应用特效后原样回传 raw 帧（源 buffer 归本 Worker 独占，不再复制）*/
function handleGifEffectChunk(data) {
	try {
		const buffers = [];
		const frames = data.frames.map(function(f) {
			const out = gifFrameEffect({ data: new Uint8ClampedArray(f.buffer), width: f.width, height: f.height, delay: f.delay }, data.name, true);
			buffers.push(out.data.buffer);
			return { buffer: out.data.buffer, width: out.width, height: out.height, delay: out.delay };
		});
		self.postMessage({ id: data.id, frames: frames }, buffers);
	} catch (error) {
		self.postMessage({ id: data.id, error: error && error.message ? error.message : String(error) });
	}
}

/*串行处理：无子 Worker 或并行失败时使用*/
function gifEffectSerial(frames, name) {
	return frames.map(function(f) { return gifFrameEffect(f, name); });
}

/*单个分片的 Worker 请求：像素复制后转移，避免把解码缓存的 buffer 转移走*/
function gifChunkTask(worker, slice, name) {
	const payload = slice.map(function(f) {
		return { buffer: new Uint8ClampedArray(f.data).buffer, width: f.width, height: f.height, delay: f.delay };
	});
	return new Promise(function(resolve, reject) {
		const id = "chunk" + (++gifPool.seq);
		function finish() {
			worker.removeEventListener("message", onMessage);
			worker.removeEventListener("error", onError);
		}
		function onMessage(event) {
			const d = event.data;
			if (!d || d.id !== id) return;
			finish();
			if (d.error) {
				reject(new Error(d.error));
				return;
			}
			resolve(d.frames.map(function(r) {
				return { data: new Uint8ClampedArray(r.buffer), width: r.width, height: r.height, delay: r.delay };
			}));
		}
		function onError(event) {
			finish();
			reject(new Error(event && event.message ? event.message : "GIF 分片处理失败"));
		}
		worker.addEventListener("message", onMessage);
		worker.addEventListener("error", onError);
		try {
			worker.postMessage({ type: "gifEffectChunk", id: id, name: name, frames: payload },
				payload.map(function(p) { return p.buffer; }));
		} catch (error) {
			finish();
			reject(error);
		}
	});
}

/*把帧分片并行处理；分片必须复制像素后再转移，避免把解码缓存的 buffer 转移走*/
function gifEffectParallel(frames, name) {
	/*帧数太少直接串行：避免为几帧创建子 Worker 又来不及调度空闲回收*/
	if (frames.length < 4) return Promise.resolve(gifEffectSerial(frames, name));
	const workers = gifPoolWorkers();
	if (!workers.length) return Promise.resolve(gifEffectSerial(frames, name));
	const per = Math.ceil(frames.length / workers.length);
	const jobs = [];
	let idx = 0;
	for (let i = 0; i < workers.length && idx < frames.length; i++) {
		jobs.push(gifChunkTask(workers[i], frames.slice(idx, idx + per), name));
		idx += per;
	}
	return Promise.all(jobs).then(function(parts) {
		gifPoolScheduleIdle();
		const out = [];
		for (let i = 0; i < parts.length; i++) {
			const part = parts[i];
			for (let j = 0; j < part.length; j++) out.push(part[j]);
		}
		/*分片失败或数量对不上时退回串行，保证结果完整*/
		if (out.length !== frames.length) return gifEffectSerial(frames, name);
		return out;
	}, function() {
		gifPoolScheduleIdle();
		return gifEffectSerial(frames, name);
	});
}

/*预览用的快速降色：每通道 6 级（216 色）。
  用 256 项 LUT 代替逐字节 Math.round，并复制新数组再改色：不缩放时 encodeFrames 与
  保存复用帧是同一引用，原地改写会把保存用的全分辨率帧一起降色。
  只用于预览，保存仍走 255 色全质量。*/
let gifQuantLut = null,
	gifQuantLevels = 0;
function gifQuantizeFast(frames, levels) {
	let step, lut, i, k, f, d, v;
	const out = [];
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
	const dec = gifDecode(data.sourceId, data.buffer, data.limits),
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
		effectName = data.name && data.name !== EFFECT_ORIGINAL ? data.name : "";
	/*保存前先按当前特效名处理整帧（与主线程路径一致：先整帧加特效，再裁剪缩放），多帧优先并行*/
	return Promise.resolve(effectName ? gifEffectParallel(frames, effectName) : frames).then(function(work) {
		const encodes = [];
		const rotateRad = (360 - rotation) * Math.PI / 180;
		for (let i = 0; i < data.tiers.length; i++) {
			const tierW = data.tiers[i].width,
				tierH = data.tiers[i].height;
			/*每档复用一张离屏画布与上下文，避免逐帧重复创建；每帧先清空并复位变换*/
			const canvas = new OffscreenCanvas(tierW, tierH),
				ctx = canvas.getContext("2d", { willReadFrequently: true });
			ctx.imageSmoothingEnabled = true;
			ctx.imageSmoothingQuality = "high";
			const scaleX = tierW / cropW,
				scaleY = tierH / cropH;
			let pivotX = 0,
				pivotY = 0;
			if (rotation !== 0) {
				/*与主线程 HandleRotation 保持同一套画布变换：按输出宽高分别缩放，旋转中心取原图尺寸*/
				if (rotation === 90) {
					pivotY = srcW;
				} else if (rotation === 180) {
					pivotX = srcW;
					pivotY = srcH;
				} else {
					pivotX = srcH;
				}
			}
			const enc = [];
			for (let j = 0; j < work.length; j++) {
				const f = work[j],
					src = gifCanvasFromRaw(f);
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				ctx.clearRect(0, 0, tierW, tierH);
				if (rotation === 0) {
					ctx.drawImage(src, cropX, cropY, cropW, cropH, 0, 0, tierW, tierH);
				} else {
					ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
					ctx.translate(-cropX, -cropY);
					ctx.translate(pivotX, pivotY);
					ctx.rotate(rotateRad);
					ctx.drawImage(src, 0, 0, srcW, srcH, 0, 0, srcW, srcH);
				}
				enc.push({ data: ctx.getImageData(0, 0, tierW, tierH).data, width: tierW, height: tierH, delay: f.delay });
			}
			encodes.push(gifEncode(meta, enc, tierW, tierH, data.maxColors || 255).then(function(buf) {
				return { gif: buf, width: tierW, height: tierH };
			}));
		}
		return Promise.all(encodes).then(function(outputs) {
			return { id: data.id, outputs: outputs };
		});
	});
}

/*预览 / 导入压缩通用入口：按 sourceId 缓存解码，按参数缓存编码结果*/
function handleGif(data) {
	const dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames;
	let w = meta.width,
		h = meta.height;
	if (data.type === "gifDecode") {
		const decoded = { id: data.id, meta: meta, width: w, height: h };
		/*保存前只问尺寸时跳过整帧回传，避免无谓的结构化克隆*/
		if (!data.metaOnly) decoded.frames = frames;
		return Promise.resolve(decoded);
	}
	const edge = data.scaleMaxEdge || 0;
	/*导入压缩：原图已不超限时直接跳过，保留原文件避免无意义重编码*/
	if (edge > 0 && w <= edge && h <= edge) {
		return Promise.resolve({ id: data.id, skipped: true });
	}
	const effectName = data.name && data.name !== EFFECT_ORIGINAL ? data.name : "";
	/*结果缓存：同一 GIF + 同一特效/缩放/调色板/预览参数再次请求直接命中，切回旧特效零计算*/
	const previewEdge = data.previewMaxEdge || 0,
		previewColors = data.previewMaxColors || 0,
		cacheKey = data.sourceId + "|" + effectName + "|" + edge + "|" + (data.maxColors || 255) + "|" + previewEdge + "|" + previewColors;
	const cached = gifResultCache.get(cacheKey);
	if (cached) {
		const hit = {
			id: data.id,
			cached: true,
			gif: cached.slice(0),
			meta: meta,
			width: w,
			height: h
		};
		/*上一次编码的帧就是这个特效时一并带回，主线程无需重算就能组装保存用帧*/
		if (gifLastFrames && gifLastFrames.key === cacheKey) hit.frames = gifLastFrames.frames;
		return Promise.resolve(hit);
	}
	let work = frames;
	if (edge > 0) {
		const target = gifFitEdge(w, h, edge);
		if (target[0] !== w || target[1] !== h) {
			work = frames.map(function(f) { return gifFrameScale(f, target[0], target[1]); });
			w = target[0];
			h = target[1];
		}
	}
	/*逐帧特效互相独立：优先分片给多个 Worker 并行处理，帧序按分片顺序合并*/
	const effectReady = effectName ? gifEffectParallel(work, effectName) : Promise.resolve(work);
	return effectReady.then(function(processed) {
		work = processed;
		/*预览只需小图：按 previewMaxEdge 缩放后再编码，LZW 成本随像素量线性下降；
		  全分辨率帧仍通过 wantFrames 返回给主线程，保存时直接复用不重算特效*/
		let encodeFrames = work,
			encodeW = w,
			encodeH = h;
		if (previewEdge > 0) {
			const target = gifFitEdge(w, h, previewEdge);
			if (target[0] !== w || target[1] !== h) {
				encodeFrames = work.map(function(f) { return gifFrameScale(f, target[0], target[1]); });
				encodeW = target[0];
				encodeH = target[1];
			}
		}
		/*预览可选的降采样/降色：默认不降（previewEdge=0 且 previewColors=0），保证编辑画面清晰度*/
		const quantLevels = previewColors > 0 ? gifLevelsFromColors(previewColors) : 0;
		if (quantLevels > 0) encodeFrames = gifQuantizeFast(encodeFrames, quantLevels);
		return gifEncode(meta, encodeFrames, encodeW, encodeH, quantLevels > 0 ? Math.pow(quantLevels, 3) : data.maxColors).then(function(buf) {
			gifCacheSet(cacheKey, buf);
			gifLastFrames = { key: cacheKey, frames: work };
			/*缓存保留原件，发送用副本，避免 transfer 把缓存清空*/
			const out = { id: data.id, gif: buf.slice(0), meta: meta, width: encodeW, height: encodeH };
			if (data.wantFrames) out.frames = work;
			return out;
		});
	});
}

/*静态图特效：位图进 psLib，按需返回 raw 像素或编码后的 Blob*/
function processEffect(data) {
	let AP;
	try {
		AP = psLib(data.bitmap);
	} finally {
		/*位图已经绘制到离屏 canvas，及时释放，避免连续切换特效时堆积内存*/
		if (data.bitmap && isFunction(data.bitmap.close)) data.bitmap.close();
	}
	const result = data.name === EFFECT_ORIGINAL ? AP : AP.ps(data.name),
		width = result.imgData.width,
		height = result.imgData.height;
	let imgData = result.imgData;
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
	const canvas = result.canvas,
		ctx = result.context;
	/*只有原图画布才已是源像素；其余特效无论返回 this 还是克隆，画布都是旧的，必须回写*/
	if (data.name !== EFFECT_ORIGINAL) ctx.putImageData(imgData, 0, 0);
	/*输出格式不保留 alpha 时，先把透明区域垫到底色上再编码，避免 JPEG 把透明压成黑色*/
	if (data.background) {
		ctx.save();
		ctx.globalCompositeOperation = "destination-over";
		ctx.fillStyle = data.background;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
	/*像素已进画布，提前释放整图 ImageData，异步编码期间不再多占一份 RGBA*/
	result.imgData = null;
	imgData = null;
	return canvas.convertToBlob({
		type: data.type || "image/jpeg",
		quality: isNumber(data.quality) ? data.quality : 0.9
	}).then(function(blob) {
		return {
			id: data.id,
			blob: blob,
			width: width,
			height: height
		};
	});
}

/*消息类型 → 处理函数映射：新增 GIF 任务只需加一项，避免消息入口堆叠分支*/
const GIF_HANDLERS = {
	gifDecode: handleGif,
	gif: handleGif,
	gifSave: handleGifSave,
	gifEncodeBitmaps: handleGifEncodeBitmaps
};
/*消息入口：子 Worker 分片任务直接回传，其余任务走 Promise 结果通道*/
self.addEventListener("message", function(event) {
	const data = event.data;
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
	/*结果回包：编码缓冲转移所有权；帧像素不转移，保留 Worker 侧解码缓存供下次切换复用*/
	function deliver(result) {
		let transfer = [];
		if (result && result.outputs) {
			transfer = result.outputs.map(function(item) { return item.gif; });
		} else if (result && result.gif) {
			transfer = [result.gif];
		} else if (result && result.buffer) {
			transfer = [result.buffer];
		}
		self.postMessage(result, transfer);
	}
	try {
		const handler = GIF_HANDLERS[data.type];
		/*GIF 相关消息才校验编解码库；静态图特效直接走特效引擎*/
		if (handler && !gifLib) throw new Error("GIF 库未就绪");
		(handler ? handler(data) : processEffect(data)).then(deliver, fail);
	} catch (error) {
		fail(error);
	}
});
/*__shearphoto_gif_lib_start__*/
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // tools/vendor/modern-gif/utils.ts
  var SIGNATURE = "GIF";
  var VERSIONS = ["87a", "89a"];
  var IMAGE_DESCRIPTOR = 44;
  var EXTENSION = 33;
  var EXTENSION_APPLICATION = 255;
  var EXTENSION_APPLICATION_BLOCK_SIZE = 11;
  var EXTENSION_COMMENT = 254;
  var EXTENSION_GRAPHIC_CONTROL = 249;
  var EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE = 4;
  var EXTENSION_PLAIN_TEXT = 1;
  var EXTENSION_PLAIN_TEXT_BLOCK_SIZE = 1;
  var TRAILER = 59;
  function flattenColorTable(table) {
    const flat = [];
    for (let i = 0; i < table.length; i++) {
      const row = table[i];
      for (let j = 0; j < row.length; j++) flat.push(row[j]);
    }
    return flat;
  }
  function mergeBuffers(buffers) {
    const container = new Uint8Array(
      buffers.reduce((total, array) => total + array.byteLength, 0)
    );
    buffers.reduce((offset, array) => {
      container.set(array, offset);
      return offset + array.byteLength;
    }, 0);
    return container;
  }
  function resovleSource(source, output, options) {
    let buffer;
    if (ArrayBuffer.isView(source)) {
      buffer = source.buffer;
    } else if (source instanceof ArrayBuffer) {
      buffer = source;
    } else {
      const canvas = document.createElement("canvas");
      const { width, height } = options || {};
      const context2d = canvas.getContext("2d");
      if (!context2d) {
        throw new Error("Failed to create canvas context2d");
      }
      canvas.width = width != null ? width : "width" in source ? typeof source.width === "number" ? source.width : source.width.baseVal.value : 0;
      canvas.height = height != null ? height : "height" in source ? typeof source.height === "number" ? source.height : source.height.baseVal.value : 0;
      context2d.drawImage(source, 0, 0, canvas.width, canvas.height);
      buffer = context2d.getImageData(0, 0, canvas.width, canvas.height).data.buffer;
    }
    switch (output) {
      case "uint8Array":
        return new Uint8Array(buffer);
      case "uint8ClampedArray":
        return new Uint8ClampedArray(buffer);
      case "dataView":
        return new DataView(buffer);
      default:
        throw new Error("Unsupported output format");
    }
  }
  function createImage(url) {
    const img = new Image();
    img.decoding = "sync";
    img.loading = "eager";
    img.crossOrigin = "anonymous";
    img.src = url;
    return img;
  }
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = createImage(url);
      const cleanup = () => {
        img.removeEventListener("load", onLoad);
        img.removeEventListener("error", onError);
      };
      const onLoad = () => {
        cleanup();
        resolve(img);
      };
      const onError = (event) => {
        cleanup();
        reject(event);
      };
      img.addEventListener("load", onLoad);
      img.addEventListener("error", onError);
    });
  }

  // tools/vendor/modern-gif/Reader.ts
  var Reader = class {
    constructor(source) {
      __publicField(this, "_view");
      __publicField(this, "offset", 0);
      this._view = resovleSource(source, "dataView");
    }
    readByte() {
      return this._view.getUint8(this.offset++);
    }
    readBytes(length) {
      return Array.from({ length }).map(() => this.readByte());
    }
    readString(length) {
      return String.fromCharCode(...this.readBytes(length));
    }
    readUnsigned() {
      return [this._view.getUint16(this.offset, true), this.offset += 2][0];
    }
    readBits() {
      return this._view.getUint8(this.offset++).toString(2).padStart(8, "0").split("").map(Number);
    }
    readColorTable(length) {
      return Array.from({ length }, () => Array.from(this.readBytes(3)));
    }
    readSubBlock() {
      const block = [];
      while (true) {
        const val = this.readByte();
        if (val === 0 && this._view.getUint8(this.offset) !== 0)
          break;
        block.push(val);
      }
      return block;
    }
  };

  // tools/vendor/modern-gif/decode.ts
  function decode(source) {
    const gif = {};
    const reader = new Reader(source);
    const createFrame = () => ({ index: 0, delay: 100, disposal: 0 });
    const signature = reader.readString(3);
    const version = reader.readString(3);
    if (signature !== SIGNATURE || !VERSIONS.includes(version)) {
      throw new Error("This is not a 87a/89a GIF data.");
    }
    gif.version = version;
    gif.width = reader.readUnsigned();
    gif.height = reader.readUnsigned();
    const bits = reader.readBits();
    gif.globalColorTable = Boolean(bits[0]);
    gif.colorResoluTion = Number.parseInt(bits.slice(1, 4).join(""), 2) + 1;
    gif.colorTableSorted = Boolean(bits[4]);
    const colorTableSize = Number.parseInt(bits.slice(5, 8).join(""), 2);
    gif.colorTableSize = 2 ** (colorTableSize + 1);
    gif.backgroundColorIndex = reader.readByte();
    gif.pixelAspectRatio = reader.readByte();
    if (gif.globalColorTable) {
      if (gif.colorTableSize) {
        gif.colorTable = reader.readColorTable(gif.colorTableSize);
      } else {
        reader.readSubBlock();
      }
    }
    gif.frames = [];
    let frame = createFrame();
    const flags = [];
    const extensionFlags = [];
    while (true) {
      const flag = reader.readByte();
      flags.push(flag);
      if (flag === IMAGE_DESCRIPTOR) {
        frame.left = reader.readUnsigned();
        frame.top = reader.readUnsigned();
        frame.width = reader.readUnsigned();
        frame.height = reader.readUnsigned();
        const bits2 = reader.readBits();
        frame.localColorTable = Boolean(bits2[0]);
        frame.interlaced = Boolean(bits2[1]);
        frame.colorTableSorted = Boolean(bits2[2]);
        frame.reserved = Number.parseInt(bits2.slice(3, 5).join(""), 2);
        const colorTableSize2 = Number.parseInt(bits2.slice(5, 8).join(""), 2);
        frame.colorTableSize = 2 ** (colorTableSize2 + 1);
        if (frame.localColorTable) {
          frame.colorTable = reader.readColorTable(frame.colorTableSize);
        }
        frame.lzwMinCodeSize = reader.readByte();
        frame.dataPositions = [];
        while (true) {
          const length = reader.readByte();
          if (length === 0)
            break;
          const offset = reader.offset;
          frame.dataPositions.push([offset, length]);
          reader.offset = offset + length;
        }
        gif.frames.push(frame);
        frame = createFrame();
        frame.index = gif.frames.length;
        continue;
      }
      if (flag === EXTENSION) {
        const extensionFlag = reader.readByte();
        extensionFlags.push(extensionFlag);
        if (extensionFlag === EXTENSION_APPLICATION) {
          if (reader.readByte() !== EXTENSION_APPLICATION_BLOCK_SIZE)
            continue;
          const application = {
            identifier: reader.readString(8),
            code: reader.readString(3),
            data: []
          };
          if (`${application.identifier}${application.code}` === "NETSCAPE2.0") {
            if (reader.readByte() === 3) {
              gif.looped = Boolean(reader.readByte());
              gif.loopCount = reader.readUnsigned();
            }
          }
          application.data = reader.readSubBlock();
          frame.application = application;
          continue;
        }
        if (extensionFlag === EXTENSION_COMMENT) {
          frame.comment = reader.readSubBlock().map((val) => String.fromCharCode(val)).join("");
          continue;
        }
        if (extensionFlag === EXTENSION_GRAPHIC_CONTROL) {
          if (reader.readByte() !== EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE)
            continue;
          const bits2 = reader.readBits();
          const graphicControl = {
            // ↓ <Packed Fields>
            reserved: Number.parseInt(bits2.slice(0, 3).join(""), 2),
            disposal: Number.parseInt(bits2.slice(3, 6).join(""), 2),
            userInput: Boolean(bits2[6]),
            transparent: Boolean(bits2[7]),
            // ↑ <Packed Fields>
            delayTime: reader.readUnsigned(),
            transparentIndex: reader.readByte()
          };
          reader.readSubBlock();
          frame.graphicControl = graphicControl;
          frame.disposal = graphicControl.disposal;
          frame.delay = (graphicControl.delayTime || 10) * 10;
          continue;
        }
        if (extensionFlag === EXTENSION_PLAIN_TEXT) {
          if (reader.readByte() !== EXTENSION_PLAIN_TEXT_BLOCK_SIZE)
            continue;
          frame.plainText = {
            left: reader.readUnsigned(),
            top: reader.readUnsigned(),
            width: reader.readUnsigned(),
            height: reader.readUnsigned(),
            cellWidth: reader.readByte(),
            cellHeight: reader.readByte(),
            colorIndex: reader.readByte(),
            backgroundColorIndex: reader.readByte(),
            data: reader.readSubBlock()
          };
          continue;
        }
        console.warn(
          `Unknown extension block: 0x${extensionFlag.toString(16)}`,
          flags.slice(0, flags.length - 1).map((val) => `0x${val.toString(16)}`),
          extensionFlags.slice(0, extensionFlags.length - 1).map((val) => `0x${val.toString(16)}`)
        );
        continue;
      }
      if (flag === TRAILER)
        break;
      console.warn(
        `Unknown block: 0x${flag.toString(16)}`,
        flags.slice(0, flags.length - 1).map((val) => `0x${val.toString(16)}`),
        extensionFlags.slice(0, extensionFlags.length - 1).map((val) => `0x${val.toString(16)}`)
      );
    }
    return gif;
  }

  // tools/vendor/modern-gif/deinterlace.ts
  function deinterlace(pixels, width) {
    const newPixels = new Uint8Array(pixels.length);
    const rows = pixels.length / width;
    const offsets = [0, 4, 2, 1];
    const steps = [8, 8, 4, 2];
    let fromRow = 0;
    for (let pass = 0; pass < 4; pass++) {
      for (let toRow = offsets[pass]; toRow < rows; toRow += steps[pass]) {
        newPixels.set(
          pixels.subarray(fromRow * width, (fromRow + 1) * width),
          toRow * width
        );
        fromRow++;
      }
    }
    return newPixels;
  }

  // tools/vendor/modern-gif/lzw-decode.ts
  function lzwDecode(minCodeSize, data, pixelCount) {
    const MAX_STACK_SIZE = 4096;
    const nullCode = -1;
    const npix = pixelCount;
    let available, codeMask, codeSize, inCode, oldCode, code, i;
    const dstPixels = new Uint8Array(pixelCount);
    const prefix = new Uint16Array(MAX_STACK_SIZE);
    const suffix = new Uint8Array(MAX_STACK_SIZE);
    const pixelStack = new Uint8Array(MAX_STACK_SIZE + 1);
    const dataSize = minCodeSize;
    const clear = 1 << dataSize;
    const endOfInformation = clear + 1;
    available = clear + 2;
    oldCode = nullCode;
    codeSize = dataSize + 1;
    codeMask = (1 << codeSize) - 1;
    for (code = 0; code < clear; code++) {
      prefix[code] = 0;
      suffix[code] = code;
    }
    let datum, bits, first, top, pi, bi;
    datum = bits = first = top = pi = bi = 0;
    for (i = 0; i < npix; ) {
      if (top === 0) {
        if (bits < codeSize) {
          datum += data[bi] << bits;
          bits += 8;
          bi++;
          continue;
        }
        code = datum & codeMask;
        datum >>= codeSize;
        bits -= codeSize;
        if (code > available || code === endOfInformation) {
          break;
        }
        if (code === clear) {
          codeSize = dataSize + 1;
          codeMask = (1 << codeSize) - 1;
          available = clear + 2;
          oldCode = nullCode;
          continue;
        }
        if (oldCode === nullCode) {
          pixelStack[top++] = suffix[code];
          oldCode = code;
          first = code;
          continue;
        }
        inCode = code;
        if (code === available) {
          pixelStack[top++] = first;
          code = oldCode;
        }
        while (code > clear) {
          pixelStack[top++] = suffix[code];
          code = prefix[code];
        }
        first = suffix[code] & 255;
        pixelStack[top++] = first;
        if (available < MAX_STACK_SIZE) {
          prefix[available] = oldCode;
          suffix[available] = first;
          available++;
          if ((available & codeMask) === 0 && available < MAX_STACK_SIZE) {
            codeSize++;
            codeMask += available;
          }
        }
        oldCode = inCode;
      }
      top--;
      dstPixels[pi++] = pixelStack[top];
      i++;
    }
    return dstPixels;
  }

  // tools/vendor/modern-gif/decode-frames.ts
  function decodeFrames(source, options) {
    const array = resovleSource(source, "uint8Array");
    const {
      gif = decode(source),
      range
    } = options != null ? options : {};
    const {
      width: globalWidth,
      height: globalHeight,
      colorTable: globalColorTable,
      frames: globalFrames
    } = gif;
    const frames = range ? globalFrames.slice(range[0], range[1] + 1) : globalFrames;
    const hasDisposal3 = frames.some((frame) => frame.disposal === 3);
    let pixels = new Uint8ClampedArray(globalWidth * globalHeight * 4);
    let previousFrame;
    let previousPixels = pixels.slice();
    return frames.map((frame) => {
      var _a;
      const {
        left,
        top,
        width,
        height,
        interlaced,
        localColorTable,
        colorTable,
        lzwMinCodeSize,
        dataPositions,
        graphicControl,
        delay,
        disposal
      } = frame;
      const previousDisposal = previousFrame == null ? void 0 : previousFrame.disposal;
      const bottom = top + height;
      const {
        transparent,
        transparentIndex: localTransparentIndex
      } = graphicControl != null ? graphicControl : {};
      const palette = localColorTable ? colorTable : globalColorTable;
      const transparentIndex = transparent ? localTransparentIndex : -1;
      const compressedData = mergeBuffers(
        dataPositions.map(
          ([begin, length]) => array.subarray(begin, begin + length)
        )
      );
      let colorIndexes = lzwDecode(lzwMinCodeSize, compressedData, width * height);
      if (interlaced) {
        colorIndexes = deinterlace(colorIndexes, width);
      }
      if (previousDisposal === 3) {
        pixels = previousPixels.slice();
      } else if (previousDisposal === 2) {
        const { left: left2, top: top2, width: width2, height: height2 } = previousFrame;
        const bottom2 = top2 + height2;
        for (let y = top2; y < bottom2; y++) {
          const globalOffset = y * globalWidth + left2;
          for (let x = 0; x < width2; x++) {
            const index = (globalOffset + x) * 4;
            pixels[index] = pixels[index + 1] = pixels[index + 2] = pixels[index + 3] = 0;
          }
        }
      }
      for (let y = top; y < bottom; y++) {
        const globalOffset = y * globalWidth + left;
        const localOffset = (y - top) * width;
        for (let x = 0; x < width; x++) {
          const colorIndex = colorIndexes[localOffset + x];
          const index = (globalOffset + x) * 4;
          if (colorIndex !== transparentIndex) {
            const [r, g, b] = (_a = palette == null ? void 0 : palette[colorIndex]) != null ? _a : [0, 0, 0];
            pixels[index] = r;
            pixels[index + 1] = g;
            pixels[index + 2] = b;
            pixels[index + 3] = 255;
          }
        }
      }
      if (hasDisposal3 && disposal !== 1 && disposal !== 3) {
        previousPixels = pixels.slice();
      }
      previousFrame = frame;
      return {
        width: globalWidth,
        height: globalHeight,
        delay,
        data: pixels.slice()
      };
    });
  }

  // tools/vendor/modern-palette/utils.ts
  var IN_BROWSER = typeof window !== "undefined";
  var K = (1 << 16) - 1;
  var K2 = K * K;
  var P = (1 << 9) - 1;
  var gammaToLinear = [
    0,
    20,
    40,
    60,
    80,
    99,
    119,
    139,
    159,
    179,
    199,
    219,
    241,
    264,
    288,
    313,
    340,
    367,
    396,
    427,
    458,
    491,
    526,
    562,
    599,
    637,
    677,
    718,
    761,
    805,
    851,
    898,
    947,
    997,
    1048,
    1101,
    1156,
    1212,
    1270,
    1330,
    1391,
    1453,
    1517,
    1583,
    1651,
    1720,
    1790,
    1863,
    1937,
    2013,
    2090,
    2170,
    2250,
    2333,
    2418,
    2504,
    2592,
    2681,
    2773,
    2866,
    2961,
    3058,
    3157,
    3258,
    3360,
    3464,
    3570,
    3678,
    3788,
    3900,
    4014,
    4129,
    4247,
    4366,
    4488,
    4611,
    4736,
    4864,
    4993,
    5124,
    5257,
    5392,
    5530,
    5669,
    5810,
    5953,
    6099,
    6246,
    6395,
    6547,
    6700,
    6856,
    7014,
    7174,
    7335,
    7500,
    7666,
    7834,
    8004,
    8177,
    8352,
    8528,
    8708,
    8889,
    9072,
    9258,
    9445,
    9635,
    9828,
    10022,
    10219,
    10417,
    10619,
    10822,
    11028,
    11235,
    11446,
    11658,
    11873,
    12090,
    12309,
    12530,
    12754,
    12980,
    13209,
    13440,
    13673,
    13909,
    14146,
    14387,
    14629,
    14874,
    15122,
    15371,
    15623,
    15878,
    16135,
    16394,
    16656,
    16920,
    17187,
    17456,
    17727,
    18001,
    18277,
    18556,
    18837,
    19121,
    19407,
    19696,
    19987,
    20281,
    20577,
    20876,
    21177,
    21481,
    21787,
    22096,
    22407,
    22721,
    23038,
    23357,
    23678,
    24002,
    24329,
    24658,
    24990,
    25325,
    25662,
    26001,
    26344,
    26688,
    27036,
    27386,
    27739,
    28094,
    28452,
    28813,
    29176,
    29542,
    29911,
    30282,
    30656,
    31033,
    31412,
    31794,
    32179,
    32567,
    32957,
    33350,
    33745,
    34143,
    34544,
    34948,
    35355,
    35764,
    36176,
    36591,
    37008,
    37429,
    37852,
    38278,
    38706,
    39138,
    39572,
    40009,
    40449,
    40891,
    41337,
    41785,
    42236,
    42690,
    43147,
    43606,
    44069,
    44534,
    45002,
    45473,
    45947,
    46423,
    46903,
    47385,
    47871,
    48359,
    48850,
    49344,
    49841,
    50341,
    50844,
    51349,
    51858,
    52369,
    52884,
    53401,
    53921,
    54445,
    54971,
    55500,
    56032,
    56567,
    57105,
    57646,
    58190,
    58737,
    59287,
    59840,
    60396,
    60955,
    61517,
    62082,
    62650,
    63221,
    63795,
    64372,
    64952,
    65535
  ];
  var linear2srgb = [
    0,
    6,
    13,
    18,
    22,
    25,
    28,
    31,
    34,
    36,
    38,
    40,
    42,
    44,
    46,
    48,
    50,
    51,
    53,
    54,
    56,
    57,
    59,
    60,
    61,
    62,
    64,
    65,
    66,
    67,
    69,
    70,
    71,
    72,
    73,
    74,
    75,
    76,
    77,
    78,
    79,
    80,
    81,
    82,
    83,
    84,
    85,
    86,
    86,
    87,
    88,
    89,
    90,
    91,
    91,
    92,
    93,
    94,
    95,
    95,
    96,
    97,
    98,
    98,
    99,
    100,
    101,
    101,
    102,
    103,
    103,
    104,
    105,
    106,
    106,
    107,
    108,
    108,
    109,
    110,
    110,
    111,
    111,
    112,
    113,
    113,
    114,
    115,
    115,
    116,
    116,
    117,
    118,
    118,
    119,
    119,
    120,
    121,
    121,
    122,
    122,
    123,
    123,
    124,
    125,
    125,
    126,
    126,
    127,
    127,
    128,
    128,
    129,
    129,
    130,
    130,
    131,
    132,
    132,
    133,
    133,
    134,
    134,
    135,
    135,
    136,
    136,
    137,
    137,
    138,
    138,
    139,
    139,
    140,
    140,
    140,
    141,
    141,
    142,
    142,
    143,
    143,
    144,
    144,
    145,
    145,
    146,
    146,
    147,
    147,
    147,
    148,
    148,
    149,
    149,
    150,
    150,
    151,
    151,
    151,
    152,
    152,
    153,
    153,
    154,
    154,
    154,
    155,
    155,
    156,
    156,
    156,
    157,
    157,
    158,
    158,
    159,
    159,
    159,
    160,
    160,
    161,
    161,
    161,
    162,
    162,
    163,
    163,
    163,
    164,
    164,
    165,
    165,
    165,
    166,
    166,
    166,
    167,
    167,
    168,
    168,
    168,
    169,
    169,
    169,
    170,
    170,
    171,
    171,
    171,
    172,
    172,
    172,
    173,
    173,
    174,
    174,
    174,
    175,
    175,
    175,
    176,
    176,
    176,
    177,
    177,
    177,
    178,
    178,
    179,
    179,
    179,
    180,
    180,
    180,
    181,
    181,
    181,
    182,
    182,
    182,
    183,
    183,
    183,
    184,
    184,
    184,
    185,
    185,
    185,
    186,
    186,
    186,
    187,
    187,
    187,
    188,
    188,
    188,
    189,
    189,
    189,
    190,
    190,
    190,
    191,
    191,
    191,
    192,
    192,
    192,
    193,
    193,
    193,
    193,
    194,
    194,
    194,
    195,
    195,
    195,
    196,
    196,
    196,
    197,
    197,
    197,
    198,
    198,
    198,
    198,
    199,
    199,
    199,
    200,
    200,
    200,
    201,
    201,
    201,
    201,
    202,
    202,
    202,
    203,
    203,
    203,
    204,
    204,
    204,
    204,
    205,
    205,
    205,
    206,
    206,
    206,
    206,
    207,
    207,
    207,
    208,
    208,
    208,
    208,
    209,
    209,
    209,
    210,
    210,
    210,
    210,
    211,
    211,
    211,
    212,
    212,
    212,
    212,
    213,
    213,
    213,
    214,
    214,
    214,
    214,
    215,
    215,
    215,
    215,
    216,
    216,
    216,
    217,
    217,
    217,
    217,
    218,
    218,
    218,
    218,
    219,
    219,
    219,
    220,
    220,
    220,
    220,
    221,
    221,
    221,
    221,
    222,
    222,
    222,
    222,
    223,
    223,
    223,
    224,
    224,
    224,
    224,
    225,
    225,
    225,
    225,
    226,
    226,
    226,
    226,
    227,
    227,
    227,
    227,
    228,
    228,
    228,
    228,
    229,
    229,
    229,
    229,
    230,
    230,
    230,
    230,
    231,
    231,
    231,
    231,
    232,
    232,
    232,
    232,
    233,
    233,
    233,
    233,
    234,
    234,
    234,
    234,
    235,
    235,
    235,
    235,
    236,
    236,
    236,
    236,
    237,
    237,
    237,
    237,
    238,
    238,
    238,
    238,
    239,
    239,
    239,
    239,
    239,
    240,
    240,
    240,
    240,
    241,
    241,
    241,
    241,
    242,
    242,
    242,
    242,
    243,
    243,
    243,
    243,
    243,
    244,
    244,
    244,
    244,
    245,
    245,
    245,
    245,
    246,
    246,
    246,
    246,
    246,
    247,
    247,
    247,
    247,
    248,
    248,
    248,
    248,
    249,
    249,
    249,
    249,
    249,
    250,
    250,
    250,
    250,
    251,
    251,
    251,
    251,
    251,
    252,
    252,
    252,
    252,
    253,
    253,
    253,
    253,
    253,
    254,
    254,
    254,
    254,
    255,
    255,
    255
  ];
  function cbrt01Int(x) {
    let u;
    if (x <= 0) return 0;
    if (x >= K) return K;
    u = x * (x * (x + -144107) / K + 132114) / K + 14379;
    for (let i = 0; i < 2; i++) {
      const u3 = u * u * u;
      const den = x + (2 * u3 + K2 / 2) / K2;
      u = (u * (2 * x + (u3 + K2 / 2) / K2) + den / 2) / den;
    }
    return u;
  }
  function divRound64(a, b) {
    return (a ^ b) < 0 ? (a - b / 2) / b : (a + b / 2) / b;
  }
  function rgbaToRgb(r, g, b, a, premultipliedAlpha = true, tint = [255, 255, 255]) {
    if (!premultipliedAlpha) {
      a /= 255;
      const _a = 1 - a;
      r = r * a + _a * tint[0] & 255;
      g = g * a + _a * tint[1] & 255;
      b = b * a + _a * tint[2] & 255;
    }
    return { r, g, b };
  }
  function rgbToRgbInt(r, g, b) {
    return r << 16 | g << 8 | b;
  }
  function rgbToOklab(r, g, b) {
    r = gammaToLinear[r];
    g = gammaToLinear[g];
    b = gammaToLinear[b];
    const l = (27015 * r + 35149 * g + 3372 * b + K / 2) / K;
    const m = (13887 * r + 44610 * g + 7038 * b + K / 2) / K;
    const s = (5787 * r + 18462 * g + 41286 * b + K / 2) / K;
    const l_ = cbrt01Int(l);
    const m_ = cbrt01Int(m);
    const s_ = cbrt01Int(s);
    return {
      l: divRound64(13792 * l_ + 52010 * m_ - 267 * s_, K),
      a: divRound64(129628 * l_ - 159158 * m_ + 29530 * s_, K),
      b: divRound64(1698 * l_ + 51299 * m_ - 52997 * s_, K)
    };
  }
  function linearToGamma(x) {
    if (x <= 0) {
      return 0;
    } else if (x >= K) {
      return 255;
    } else {
      const xP = x * P;
      const i = ~~(xP / K);
      const m = xP % K;
      const y0 = linear2srgb[i];
      const y1 = linear2srgb[i + 1];
      return (m * (y1 - y0) + K / 2) / K + y0;
    }
  }
  function oklabToRgb(oklab) {
    const l_ = oklab.l + divRound64(25974 * oklab.a, K) + divRound64(14143 * oklab.b, K);
    const m_ = oklab.l + divRound64(-6918 * oklab.a, K) + divRound64(-4185 * oklab.b, K);
    const s_ = oklab.l + divRound64(-5864 * oklab.a, K) + divRound64(-84638 * oklab.b, K);
    const l = l_ ** 3 / K2;
    const m = m_ ** 3 / K2;
    const s = s_ ** 3 / K2;
    const r = ~~linearToGamma((267169 * l + -216771 * m + 15137 * s + K / 2) / K);
    const g = ~~linearToGamma((-83127 * l + 171030 * m + -22368 * s + K / 2) / K);
    const b = ~~linearToGamma((-275 * l + -46099 * m + 111909 * s + K / 2) / K);
    return { r, g, b };
  }
  function loadImage2(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "sync";
      img.loading = "eager";
      img.crossOrigin = "anonymous";
      const cleanup = () => {
        img.removeEventListener("load", onLoad);
        img.removeEventListener("error", onError);
      };
      const onLoad = () => {
        cleanup();
        resolve(img);
      };
      const onError = () => {
        cleanup();
        resolve(img);
      };
      img.addEventListener("load", onLoad);
      img.addEventListener("error", onError);
      img.src = url;
    });
  }

  // tools/vendor/modern-palette/transformers/ImageToPixels.ts
  var _ImageToPixels = class _ImageToPixels {
    constructor() {
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: async (source) => {
          var _a, _b, _c, _d;
          let pixels;
          switch (typeof source) {
            case "string": {
              const img = await loadImage2(source);
              const ctx = _ImageToPixels.ctx2d;
              const canvas = ctx.canvas;
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              canvas.width = img.width;
              canvas.height = img.height;
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              break;
            }
            default:
              if (ArrayBuffer.isView(source)) {
                pixels = new Uint8ClampedArray(source.buffer);
              } else if (source instanceof ArrayBuffer) {
                pixels = new Uint8ClampedArray(source);
              } else if (Array.isArray(source)) {
                if (Array.isArray(source[0])) {
                  const array = [];
                  for (let len = source.length, i = 0; i < len; i++) {
                    array.push(
                      (_a = source[i][0]) != null ? _a : 0,
                      (_b = source[i][1]) != null ? _b : 0,
                      (_c = source[i][2]) != null ? _c : 0,
                      (_d = source[i][3]) != null ? _d : 255
                    );
                  }
                  pixels = new Uint8ClampedArray(array);
                } else {
                  pixels = new Uint8ClampedArray(source);
                }
              } else {
                const ctx = _ImageToPixels.ctx2d;
                const canvas = ctx.canvas;
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                canvas.width = typeof source.width === "number" ? source.width : source.width.baseVal.value;
                canvas.height = typeof source.height === "number" ? source.height : source.height.baseVal.value;
                ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
                pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
              }
              break;
          }
          this._rsControler.enqueue(pixels);
        },
        close: () => {
          this._rsControler.close();
        }
      }));
    }
    static get ctx2d() {
      if (!this._ctx2d) {
        if (!IN_BROWSER) {
          throw new Error("Failed to get ImageToPixels.ctx2d, not in browser.");
        }
        const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          throw new Error("Failed to get ImageToPixels.ctx2d, getContext('2d') return null.");
        }
        this._ctx2d = ctx;
      }
      return this._ctx2d;
    }
  };
  __publicField(_ImageToPixels, "_ctx2d");
  var ImageToPixels = _ImageToPixels;

  // tools/vendor/modern-palette/transformers/MedianCut.ts
  var SORTER_CACHE = /* @__PURE__ */ new Map();
  var MedianCut = class _MedianCut {
    constructor(maxColors) {
      __publicField(this, "maxColors", maxColors);
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (colors) => {
          this._rsControler.enqueue(
            this._boxesToQuantizedColors(
              this._colorsToBoxes(colors)
            )
          );
        },
        close: () => {
          this._rsControler.close();
        }
      }));
    }
    static createSorter(sort) {
      let sorter = SORTER_CACHE.get(sort);
      if (!sorter) {
        const k0 = sort[0];
        const k1 = sort[1];
        const k2 = sort[2];
        sorter = (a, b) => {
          return a.lab[k0] - b.lab[k0] || a.lab[k1] - b.lab[k1] || a.lab[k2] - b.lab[k2];
        };
        SORTER_CACHE.set(sort, sorter);
      }
      return sorter;
    }
    _colorsToBoxes(colors) {
      let box = {
        start: 0,
        end: colors.length - 1,
        sorted: null,
        count: 0,
        score: 0,
        weight: 0,
        sort: "lab",
        avg: { l: 0, a: 0, b: 0 }
      };
      const boxes = [box];
      let boxesLength = 1;
      const sort3id = (x, y, z) => {
        if (x >= y) {
          if (y >= z) return "lab";
          if (x >= z) return "lba";
          return "bla";
        }
        if (x >= z) return "alb";
        if (y >= z) return "abl";
        return "bal";
      };
      const update = (box2) => {
        const { start, end } = box2;
        box2.count = end - start + 1;
        box2.weight = 0;
        const lab = { l: 0, a: 0, b: 0 };
        for (let i = start; i <= end; i++) {
          const color = colors[i];
          lab.l += color.lab.l * color.count;
          lab.a += color.lab.a * color.count;
          lab.b += color.lab.b * color.count;
          box2.weight += color.count;
        }
        box2.avg.l = lab.l / box2.weight;
        box2.avg.a = lab.a / box2.weight;
        box2.avg.b = lab.b / box2.weight;
        const dist = { l: 0, a: 0, b: 0 };
        for (let i = start; i <= end; i++) {
          const color = colors[i];
          const dl = color.lab.l - box2.avg.l;
          const da = color.lab.a - box2.avg.a;
          const db = color.lab.b - box2.avg.b;
          dist.l += dl * dl * color.count;
          dist.a += da * da * color.count;
          dist.b += db * db * color.count;
        }
        box2.sort = sort3id(dist.l, dist.a, dist.b);
        box2.score = Math.max(dist.l, dist.a, dist.b);
      };
      const split = (box2, position) => {
        const newBox = {
          start: position + 1,
          end: box2.end,
          sorted: box2.sorted,
          count: 0,
          score: 0,
          weight: 0,
          sort: "lab",
          avg: { l: 0, a: 0, b: 0 }
        };
        update(newBox);
        box2.end -= newBox.count;
        update(box2);
        boxes.push(newBox);
        boxesLength++;
      };
      const next = () => {
        let bestIndex = -1;
        let maxScore = -1;
        if (boxesLength === this.maxColors) return -1;
        for (let i = 0; i < boxesLength; i++) {
          const box2 = boxes[i];
          if (box2.count >= 2 && box2.score > maxScore) {
            bestIndex = i;
            maxScore = box2.score;
          }
        }
        return bestIndex;
      };
      update(box);
      while (box && box.count > 1) {
        const { start, end, sort, sorted } = box;
        if (sort !== sorted) {
          const array = colors.slice(start, end + 1).sort(_MedianCut.createSorter(sort));
          for (let len = array.length, i = 0; i < len; i++) {
            colors[start + i] = array[i];
          }
          box.sorted = sort;
        }
        const totalWeight = box.weight;
        const medianWeight = totalWeight + 1 >> 1;
        let index = start;
        let weight = 0;
        for (; index < end - 1; index++) {
          weight += colors[index].count;
          if (weight > medianWeight) break;
        }
        split(box, index);
        const nextIndex = next();
        box = nextIndex >= 0 ? boxes[nextIndex] : null;
      }
      return boxes;
    }
    _boxesToQuantizedColors(boxes) {
      const totalWeight = boxes.reduce((total, val) => total + val.weight, 0);
      return boxes.map((box) => {
        const { r, g, b } = oklabToRgb(box.avg);
        return {
          rgbInt: rgbToRgbInt(r, g, b),
          rgb: { r, g, b },
          hex: `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`,
          lab: box.avg,
          count: box.weight,
          percentage: box.weight / totalWeight
        };
      }).sort((a, b) => a.rgbInt - b.rgbInt);
    }
  };

  // tools/vendor/modern-palette/transformers/PixelsToColors.ts
  var PixelsToColors = class {
    constructor(statsMode, premultipliedAlpha, tint) {
      __publicField(this, "statsMode", statsMode);
      __publicField(this, "premultipliedAlpha", premultipliedAlpha);
      __publicField(this, "tint", tint);
      __publicField(this, "_colors", []);
      __publicField(this, "_rsControler");
      __publicField(this, "_cache", /* @__PURE__ */ new Map());
      __publicField(this, "_previousPixels");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (pixels) => {
          for (let len = pixels.length, i = 0; i < len; i += 4) {
            let r = pixels[i];
            let g = pixels[i + 1];
            let b = pixels[i + 2];
            const a = pixels[i + 3];
            if (this.statsMode === "diff") {
              if (this._previousPixels && (r === this._previousPixels[i] && g === this._previousPixels[i + 1] && b === this._previousPixels[i + 2] && a === this._previousPixels[i + 3])) continue;
            }
            if (a !== 255 && !this.premultipliedAlpha) {
              const rgb = rgbaToRgb(r, g, b, a, false, this.tint);
              r = rgb.r;
              g = rgb.g;
              b = rgb.b;
            }
            const rgbInt = rgbToRgbInt(r, g, b);
            const color = {
              rgbInt,
              lab: rgbToOklab(r, g, b),
              count: 1
            };
            const key = rgbInt % 32768;
            let map = this._cache.get(key);
            if (!map) {
              this._cache.set(key, map = /* @__PURE__ */ new Map());
            }
            let index = map.get(rgbInt);
            if (index !== void 0) {
              this._colors[index].count++;
              continue;
            }
            index = this._colors.push(color) - 1;
            map.set(rgbInt, index);
          }
          if (this.statsMode === "diff") {
            this._previousPixels = pixels;
          }
        },
        close: () => {
          this._rsControler.enqueue(this._colors.slice());
          this._rsControler.close();
          this._colors.length = 0;
          this._cache.clear();
          this._previousPixels = void 0;
        }
      }));
    }
  };

  // tools/vendor/modern-palette/Finder.ts
  var Finder = class {
    constructor(colors = [], _premultipliedAlpha = false, _tint = [255, 255, 255]) {
      __publicField(this, "_premultipliedAlpha", _premultipliedAlpha);
      __publicField(this, "_tint", _tint);
      __publicField(this, "_cache", /* @__PURE__ */ new Map());
      __publicField(this, "_colorMap", []);
      colors.length && this.setup(colors);
    }
    setup(colors) {
      colors = colors.sort((a, b) => a.rgbInt - b.rgbInt);
      this._cache.clear();
      const colorMap = [];
      const cache = /* @__PURE__ */ new Map();
      for (let prev = -1, len = colors.length, i = 0; i < len; i++) {
        const { rgbInt } = colors[i];
        if (rgbInt === prev) {
          cache.set(i, true);
          continue;
        }
        prev = rgbInt;
      }
      colormapInsert({
        min: [-65535, -65535, -65535],
        max: [65535, 65535, 65535]
      });
      this._colorMap = colorMap;
      function getNextColor(minMax) {
        const minMax1 = {
          min: [65535, 65535, 65535],
          max: [-65535, -65535, -65535]
        };
        const tmp = [];
        for (let len = colors.length, i = 0; i < len; i++) {
          const { lab } = colors[i];
          if (cache.has(i) || lab.l < minMax.min[0] || lab.a < minMax.min[1] || lab.b < minMax.min[2] || lab.l > minMax.max[0] || lab.a > minMax.max[1] || lab.b > minMax.max[2]) continue;
          if (lab.l < minMax1.min[0]) minMax1.min[0] = lab.l;
          if (lab.a < minMax1.min[1]) minMax1.min[1] = lab.a;
          if (lab.b < minMax1.min[2]) minMax1.min[2] = lab.b;
          if (lab.l > minMax1.max[0]) minMax1.max[0] = lab.l;
          if (lab.a > minMax1.max[1]) minMax1.max[1] = lab.a;
          if (lab.b > minMax1.max[2]) minMax1.max[2] = lab.b;
          tmp.push({
            lab,
            index: i
          });
        }
        let longest = "l";
        let longestIndex = 0;
        if (!tmp.length) return { index: -1, longest, longestIndex };
        const wL = minMax1.max[0] - minMax1.min[0];
        const wa = minMax1.max[1] - minMax1.min[1];
        const wb = minMax1.max[2] - minMax1.min[2];
        if (wb >= wL && wb >= wa) {
          longest = "b";
          longestIndex = 2;
        }
        if (wa >= wL && wa >= wb) {
          longest = "a";
          longestIndex = 1;
        }
        if (wL >= wa && wL >= wb) {
          longest = "l";
          longestIndex = 0;
        }
        return {
          index: tmp.sort((a, b) => a.lab[longest] - b.lab[longest])[tmp.length >> 1].index,
          longest,
          longestIndex
        };
      }
      function colormapInsert(minMax) {
        const { index, longest, longestIndex } = getNextColor(minMax);
        if (index < 0) return -1;
        cache.set(index, true);
        const { lab } = colors[index];
        const node = {
          left: 0,
          right: 0,
          longest,
          lab,
          index
        };
        const newIndex = colorMap.push(node) - 1;
        const minMax1 = { max: [...minMax.max], min: [...minMax.min] };
        const minMax2 = { max: [...minMax.max], min: [...minMax.min] };
        minMax1.max[longestIndex] = lab[longest];
        minMax2.min[longestIndex] = Math.min(lab[longest] + 1, 65535);
        const left = colormapInsert(minMax1);
        let right = -1;
        if (minMax2.min[longestIndex] <= minMax2.max[longestIndex]) {
          right = colormapInsert(minMax2);
        }
        node.left = left;
        node.right = right;
        return newIndex;
      }
    }
    _colormapNearestNode(current, target, output) {
      const { left, right, longest, lab, index } = this._colorMap[current];
      const dl = target.l - lab.l;
      const da = target.a - lab.a;
      const db = target.b - lab.b;
      const dist = Math.min(
        dl * dl + da * da + db * db,
        4294967295 - 1
      );
      if (dist < output.dist) {
        output.index = index;
        output.dist = dist;
      }
      let nearer;
      let further;
      if (left !== -1 || right !== -1) {
        const dx = target[longest] - lab[longest];
        if (dx <= 0) {
          nearer = left;
          further = right;
        } else {
          nearer = right;
          further = left;
        }
        if (nearer !== -1) {
          this._colormapNearestNode(nearer, target, output);
        }
        if (further !== -1 && dx * dx < output.dist) {
          this._colormapNearestNode(further, target, output);
        }
      }
    }
    findNearestIndex(r, g, b, a = 255) {
      if (a !== 255 && !this._premultipliedAlpha) {
        const rgb = rgbaToRgb(r, g, b, a, false, this._tint);
        r = rgb.r;
        g = rgb.g;
        b = rgb.b;
      }
      const rgbInt = rgbToRgbInt(r, g, b);
      const key = rgbInt % 32768;
      let map = this._cache.get(key);
      if (!map) {
        this._cache.set(key, map = /* @__PURE__ */ new Map());
      }
      let index = map.get(rgbInt);
      if (index !== void 0) return index;
      const output = {
        dist: Number.MAX_SAFE_INTEGER,
        index: -1
      };
      this._colormapNearestNode(0, rgbToOklab(r, g, b), output);
      index = output.index;
      map.set(rgbInt, index);
      return index;
    }
  };

  // tools/vendor/modern-palette/Palette.ts
  var Palette = class {
    constructor(options = {}) {
      __publicField(this, "config");
      __publicField(this, "colors", []);
      __publicField(this, "finder");
      __publicField(this, "_stream");
      __publicField(this, "_streamControler");
      this.config = this._resolveOptions(options);
      this._stream = this._createStream();
    }
    _resolveOptions(options) {
      const {
        maxColors = 256,
        statsMode = "full",
        algorithm = "median-cut",
        premultipliedAlpha = false,
        tint = [255, 255, 255],
        samples = []
      } = options;
      return {
        maxColors,
        statsMode,
        algorithm,
        premultipliedAlpha,
        tint,
        samples
      };
    }
    _createStream() {
      let quantizer;
      switch (this.config.algorithm) {
        case "median-cut":
        default:
          quantizer = new MedianCut(this.config.maxColors);
          break;
      }
      return new ReadableStream({
        start: (controler) => {
          this._streamControler = controler;
          this.config.samples.forEach((sample) => controler.enqueue(sample));
        }
      }).pipeThrough(new ImageToPixels()).pipeThrough(new PixelsToColors(this.config.statsMode, this.config.premultipliedAlpha, this.config.tint)).pipeThrough(quantizer);
    }
    addSample(sample) {
      this._streamControler.enqueue(sample);
    }
    generate() {
      return new Promise((resolve) => {
        this._streamControler.close();
        this._stream.pipeTo(new WritableStream({
          write: (colors) => {
            this.colors = colors;
            this.finder = new Finder(colors, this.config.premultipliedAlpha, this.config.tint);
            this._stream = this._createStream();
            resolve(colors);
          }
        }));
      });
    }
    match(color) {
      var _a;
      let rgba;
      if (typeof color === "number") {
        rgba = [
          color >> 24 & 255,
          color >> 16 & 255,
          color >> 8 & 255,
          color & 255
        ];
      } else if (typeof color === "string") {
        const str = color.replace(/^#/, "");
        rgba = [
          `${str[0]}${str[1]}`,
          `${str[2]}${str[3]}`,
          `${str[4]}${str[5]}`
        ].map((val) => parseInt(val, 16));
      } else if (Array.isArray(color)) {
        rgba = color;
      } else {
        throw new TypeError("Unsupported color format");
      }
      const index = (_a = this.finder) == null ? void 0 : _a.findNearestIndex(rgba[0], rgba[1], rgba[2], rgba[3]);
      if (index === void 0 || index < 0) return void 0;
      const targetColor = this.colors[index];
      if (!targetColor) return void 0;
      return {
        color: targetColor,
        index
      };
    }
    toColors() {
      return this.colors.slice();
    }
    toHexColors() {
      return this.colors.map((color) => color.hex);
    }
    toRgbColors() {
      return this.colors.map((color) => color.rgb);
    }
    toRgbIntColors() {
      return this.colors.map((color) => color.rgbInt);
    }
    toLabColors() {
      return this.colors.map((color) => color.lab);
    }
    toUint8Array(length = this.colors.length * 4) {
      var _a, _b;
      let lastRgb;
      const array = new Uint8ClampedArray(length);
      for (let i = 0; i < length; i++) {
        const p = i * 4;
        const rgb = (_b = (_a = this.colors[i]) == null ? void 0 : _a.rgb) != null ? _b : lastRgb;
        if (rgb) {
          array[p] = rgb.r;
          array[p + 1] = rgb.g;
          array[p + 2] = rgb.b;
          array[p + 3] = 255;
          lastRgb = rgb;
        }
      }
      return array;
    }
    clear() {
      this.colors.length = 0;
      this._stream = this._createStream();
    }
  };

  // tools/vendor/modern-gif/Logger.ts
  var _Logger = class _Logger {
    constructor(isDebug = true) {
      __publicField(this, "isDebug", isDebug);
    }
    time(label) {
      if (!this.isDebug)
        return;
      console.time(`${_Logger.prefix} ${label}`);
    }
    timeEnd(label) {
      if (!this.isDebug)
        return;
      console.timeEnd(`${_Logger.prefix} ${label}`);
    }
    debug(...args) {
      if (!this.isDebug)
        return;
      console.debug(_Logger.prefix, ...args);
    }
    warn(...args) {
      if (!this.isDebug)
        return;
      console.warn(_Logger.prefix, ...args);
    }
  };
  __publicField(_Logger, "prefix", "[modern-gif]");
  var Logger = _Logger;

  // tools/vendor/modern-gif/transformers/CropIndexedFrame.ts
  var CropIndexedFrame = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_frames", []);
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          this._frames.push(frame);
        },
        close: () => {
          const transparentIndex = this._config.backgroundColorIndex;
          let lastIndexes;
          this._frames.forEach((frame, index) => {
            var _a, _b;
            const {
              width = 1,
              height = 1,
              data: indexes
            } = frame;
            const transparent = frame.transparent || ((_b = (_a = this._frames[index + 1]) == null ? void 0 : _a.transparent) != null ? _b : true);
            let left = 0;
            let top = 0;
            let right = width - 1;
            let bottom = height - 1;
            let prevIndexes;
            if (transparent) {
              while (top < bottom) {
                let isTrans = true;
                for (let x = 0; x < width; x++) {
                  if (indexes[width * top + x] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                top++;
              }
              while (bottom > top) {
                let isTrans = true;
                for (let x = 0; x < width; x++) {
                  if (indexes[width * bottom + x] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                bottom--;
              }
              while (left < right) {
                let isTrans = true;
                for (let y = top; y < bottom; y++) {
                  if (indexes[width * y + left] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                left++;
              }
              while (right > left) {
                let isTrans = true;
                for (let y = top; y < bottom; y++) {
                  if (indexes[width * y + right] !== transparentIndex) {
                    isTrans = false;
                    break;
                  }
                }
                if (!isTrans)
                  break;
                right--;
              }
            } else {
              if (lastIndexes) {
                while (top < bottom) {
                  let sameLine = true;
                  for (let x = 0; x < width; x++) {
                    const index2 = width * top + x;
                    if (indexes[index2] !== lastIndexes[index2]) {
                      sameLine = false;
                      break;
                    }
                  }
                  if (!sameLine)
                    break;
                  top++;
                }
                while (bottom > top) {
                  let sameLine = true;
                  for (let x = 0; x < width; x++) {
                    const index2 = width * bottom + x;
                    if (indexes[index2] !== lastIndexes[index2]) {
                      sameLine = false;
                      break;
                    }
                  }
                  if (!sameLine)
                    break;
                  bottom--;
                }
                if (top === bottom) {
                  left = right;
                } else {
                  while (left < right) {
                    let sameColumn = true;
                    for (let y = top; y <= bottom; y++) {
                      const index2 = y * width + left;
                      if (indexes[index2] !== lastIndexes[index2]) {
                        sameColumn = false;
                        break;
                      }
                    }
                    if (!sameColumn)
                      break;
                    left++;
                  }
                  while (right > left) {
                    let sameColumn = true;
                    for (let y = top; y <= bottom; y++) {
                      const index2 = y * width + right;
                      if (indexes[index2] !== lastIndexes[index2]) {
                        sameColumn = false;
                        break;
                      }
                    }
                    if (!sameColumn)
                      break;
                    right--;
                  }
                }
              }
              prevIndexes = lastIndexes;
              lastIndexes = indexes;
            }
            const newWidth = right + 1 - left;
            const newHeight = bottom + 1 - top;
            const croppedIndexes = new Uint8ClampedArray(newWidth * newHeight);
            for (let y = 0; y < newHeight; y++) {
              for (let x = 0; x < newWidth; x++) {
                const index2 = y * newWidth + x;
                const rawIndex = (top + y) * width + (left + x);
                if (!transparent && prevIndexes && indexes[rawIndex] === prevIndexes[rawIndex]) {
                  croppedIndexes[index2] = transparentIndex;
                  continue;
                }
                croppedIndexes[index2] = indexes[rawIndex];
              }
            }
            this._rsControler.enqueue(__spreadProps(__spreadValues({}, frame), {
              left,
              top,
              width: newWidth,
              height: newHeight,
              disposal: transparent ? 2 : 1,
              data: croppedIndexes,
              graphicControl: __spreadProps(__spreadValues({}, frame.graphicControl), {
                transparent: true,
                transparentIndex
              })
            }));
          });
          this._rsControler.close();
        }
      }));
    }
  };

  // tools/vendor/modern-gif/Writer.ts
  var Writer = class {
    constructor(_chunkByteLength = 4096) {
      __publicField(this, "_chunkByteLength", _chunkByteLength);
      __publicField(this, "_chunks");
      __publicField(this, "_chunkIndex", 0);
      __publicField(this, "_chunkOffset", 0);
      this._chunks = [this._createChunk()];
    }
    get cursor() {
      return [this._chunkIndex, this._chunkOffset];
    }
    _createChunk() {
      return new DataView(new ArrayBuffer(this._chunkByteLength));
    }
    writeByte(val, cursor) {
      if (cursor) {
        this._chunks[cursor[0]].setUint8(cursor[1], val);
      } else {
        if (this._chunkOffset >= this._chunkByteLength) {
          this._chunks[++this._chunkIndex] = this._createChunk();
          this._chunkOffset = 0;
        }
        this._chunks[this._chunkIndex].setUint8(this._chunkOffset++, val);
      }
    }
    writeBytes(value) {
      for (let i = 0; i < value.length; i++)
        this.writeByte(value[i]);
    }
    writeString(value) {
      for (let i = 0; i < value.length; i++)
        this.writeByte(value.charCodeAt(i));
    }
    writeUnsigned(value) {
      this.writeByte(value & 255);
      this.writeByte(value >> 8 & 255);
    }
    calculateDistance(cursor) {
      return this._chunkIndex * this._chunkByteLength + this._chunkOffset - (cursor[0] * this._chunkByteLength + cursor[1]);
    }
    toUint8Array() {
      this._chunks[this._chunkIndex] = new DataView(this._chunks[this._chunkIndex].buffer.slice(0, this._chunkOffset));
      const data = new Uint8Array(this._chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
      let offset = 0;
      this._chunks.forEach((chunk) => {
        data.set(new Uint8Array(chunk.buffer), offset);
        offset += chunk.byteLength;
      });
      this._chunks = [this._createChunk()];
      this._chunkIndex = 0;
      this._chunkOffset = 0;
      return data;
    }
  };

  // tools/vendor/modern-gif/transformers/EncodeGif.ts
  var EncodeGif = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_frames", []);
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          this._frames.push(frame);
        },
        close: () => {
          const header = this._encodeHeader();
          const body = mergeBuffers(this._frames);
          const output = new Uint8Array(header.length + body.byteLength + 1);
          output.set(header);
          output.set(body, header.byteLength);
          output[output.length - 1] = TRAILER;
          this._rsControler.enqueue(output);
          this._rsControler.close();
          this._frames.length = 0;
        }
      }));
    }
    _encodeHeader() {
      var _a;
      const gif = __spreadValues({
        version: "89a",
        looped: true,
        loopCount: 0,
        pixelAspectRatio: 0
      }, this._config);
      if (gif.width <= 0 || gif.width > 65535)
        throw new Error("Width invalid.");
      if (gif.height <= 0 || gif.height > 65535)
        throw new Error("Height invalid.");
      let colorTableSize = 0;
      if ((_a = gif.colorTable) == null ? void 0 : _a.length) {
        let colorTableLength = gif.colorTable.length;
        if (colorTableLength < 2 || colorTableLength > 256 || colorTableLength & colorTableLength - 1) {
          throw new Error("Invalid color table length, must be power of 2 and 2 .. 256.");
        }
        while (colorTableLength >>= 1) ++colorTableSize;
        colorTableLength = 1 << colorTableSize;
        gif.colorTableSize = --colorTableSize;
        if (gif.backgroundColorIndex >= colorTableLength) {
          throw new Error("Background index out of range.");
        }
        if (gif.backgroundColorIndex === 0) {
          throw new Error("Background index explicitly passed as 0.");
        }
      }
      const writer = new Writer();
      writer.writeString(SIGNATURE);
      writer.writeString(gif.version);
      writer.writeUnsigned(gif.width);
      writer.writeUnsigned(gif.height);
      writer.writeByte(Number.parseInt(`${gif.colorTableSize ? 1 : 0}1110${gif.colorTableSize.toString(2).padStart(3, "0")}`, 2));
      writer.writeByte(gif.backgroundColorIndex);
      writer.writeByte(gif.pixelAspectRatio);
      writer.writeBytes(gif.colorTable ? flattenColorTable(gif.colorTable) : []);
      if (gif.looped) {
        writer.writeByte(EXTENSION);
        writer.writeByte(EXTENSION_APPLICATION);
        writer.writeByte(EXTENSION_APPLICATION_BLOCK_SIZE);
        writer.writeString("NETSCAPE2.0");
        writer.writeByte(3);
        writer.writeByte(1);
        writer.writeUnsigned(gif.loopCount);
        writer.writeByte(0);
      }
      return writer.toUint8Array();
    }
  };

  // tools/vendor/modern-gif/lzw-encode.ts
  var CODE_TABLE_SIZE = 1 << 20;
  var codeTable = new Int32Array(CODE_TABLE_SIZE);
  var codeTableKeys = [];
  function resetCodeTable() {
    for (let i = 0; i < codeTableKeys.length; i++)
      codeTable[codeTableKeys[i]] = 0;
    codeTableKeys.length = 0;
  }
  function lzwEncode(minCodeSize, data, writer) {
    writer.writeByte(minCodeSize);
    let curSubblock = writer.cursor;
    writer.writeByte(0);
    const clearCode = 1 << minCodeSize;
    const codeMask = clearCode - 1;
    const eoiCode = clearCode + 1;
    let nextCode = eoiCode + 1;
    let curCodeSize = minCodeSize + 1;
    let curShift = 0;
    let cur = 0;
    function emitBytesToBuffer(bitBlockSize) {
      while (curShift >= bitBlockSize) {
        writer.writeByte(cur & 255);
        cur >>= 8;
        curShift -= 8;
        if (writer.calculateDistance(curSubblock) === 256) {
          writer.writeByte(255, curSubblock);
          curSubblock = writer.cursor;
          writer.writeByte(0);
        }
      }
    }
    function emitCode(c) {
      cur |= c << curShift;
      curShift += curCodeSize;
      emitBytesToBuffer(8);
    }
    resetCodeTable();
    let ibCode = data[0] & codeMask;
    let curKey;
    let curCode;
    let k;
    emitCode(clearCode);
    for (let len = data.length, i = 1; i < len; ++i) {
      k = data[i] & codeMask;
      curKey = ibCode << 8 | k;
      curCode = codeTable[curKey];
      if (curCode === 0) {
        cur |= ibCode << curShift;
        curShift += curCodeSize;
        emitBytesToBuffer(8);
        if (nextCode === 4096) {
          emitCode(clearCode);
          nextCode = eoiCode + 1;
          curCodeSize = minCodeSize + 1;
          resetCodeTable();
        } else {
          if (nextCode >= 1 << curCodeSize)
            ++curCodeSize;
          codeTable[curKey] = nextCode++;
          codeTableKeys.push(curKey);
        }
        ibCode = k;
      } else {
        ibCode = curCode;
      }
    }
    emitCode(ibCode);
    emitCode(eoiCode);
    emitBytesToBuffer(1);
    if (writer.calculateDistance(curSubblock) === 1) {
      writer.writeByte(0, curSubblock);
    } else {
      writer.writeByte(writer.calculateDistance(curSubblock) - 1, curSubblock);
      writer.writeByte(0);
    }
  }

  // tools/vendor/modern-gif/transformers/EncodeIndexdFrame.ts
  var EncodeIndexdFrame = class {
    constructor(_config) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          var _a, _b, _c;
          const writer = new Writer();
          const {
            left = 0,
            top = 0,
            width = 0,
            height = 0,
            delay = 100,
            colorTable
          } = frame;
          let {
            disposal = 0
          } = frame;
          const transparent = (_a = frame.graphicControl) == null ? void 0 : _a.transparent;
          let transparentIndex = (_c = (_b = frame.graphicControl) == null ? void 0 : _b.transparentIndex) != null ? _c : 255;
          if (left < 0 || left > 65535)
            throw new Error("Left invalid.");
          if (top < 0 || top > 65535)
            throw new Error("Top invalid.");
          if (width <= 0 || width > 65535)
            throw new Error("Width invalid.");
          if (height <= 0 || height > 65535)
            throw new Error("Height invalid.");
          let minCodeSize = 8;
          let colorTableLength = colorTable ? colorTable.length : 0;
          if (colorTableLength) {
            if (colorTableLength < 2 || colorTableLength > 256 || colorTableLength & colorTableLength - 1) {
              throw new Error("Invalid color table length, must be power of 2 and 2 .. 256.");
            }
            while (colorTableLength >>= 1) ++minCodeSize;
          }
          writer.writeByte(EXTENSION);
          writer.writeByte(EXTENSION_GRAPHIC_CONTROL);
          writer.writeByte(EXTENSION_GRAPHIC_CONTROL_BLOCK_SIZE);
          if (transparent) {
            if (!disposal) {
              disposal = 2;
            }
          } else {
            transparentIndex = 0;
          }
          writer.writeByte(Number.parseInt(`000${Number(disposal & 7).toString(2).padStart(3, "0")}0${transparent ? 1 : 0}`, 2));
          writer.writeUnsigned(delay / 10);
          writer.writeByte(transparentIndex);
          writer.writeByte(0);
          writer.writeByte(IMAGE_DESCRIPTOR);
          writer.writeUnsigned(left);
          writer.writeUnsigned(top);
          writer.writeUnsigned(width);
          writer.writeUnsigned(height);
          if (colorTable == null ? void 0 : colorTable.length) {
            writer.writeByte(Number.parseInt(`10000${(minCodeSize - 1).toString(2).padStart(3, "0")}`, 2));
            writer.writeBytes(flattenColorTable(colorTable));
          } else {
            writer.writeByte(0);
          }
          lzwEncode(minCodeSize, frame.data, writer);
          this._rsControler.enqueue(writer.toUint8Array());
        },
        close: () => this._rsControler.close()
      }));
    }
  };

  // tools/vendor/modern-gif/transformers/FrameToIndexedFrame.ts
  var ditherKernels = {
    "floyd-steinberg": [
      [7 / 16, 1, 0],
      [3 / 16, -1, 1],
      [5 / 16, 0, 1],
      [1 / 16, 1, 1]
    ],
    "atkinson": [
      [1 / 8, 1, 0],
      [1 / 8, 2, 0],
      [1 / 8, -1, 1],
      [1 / 8, 0, 1],
      [1 / 8, 1, 1],
      [1 / 8, 0, 2]
    ],
    "stucki": [
      [8 / 42, 1, 0],
      [4 / 42, 2, 0],
      [2 / 42, -2, 1],
      [4 / 42, -1, 1],
      [8 / 42, 0, 1],
      [4 / 42, 1, 1],
      [2 / 42, 2, 1],
      [1 / 42, -2, 2],
      [2 / 42, -1, 2],
      [4 / 42, 0, 2],
      [2 / 42, 1, 2],
      [1 / 42, 2, 2]
    ]
  };
  var FrameToIndexedFrame = class {
    constructor(_config, colors) {
      __publicField(this, "_config", _config);
      __publicField(this, "_rsControler");
      __publicField(this, "_finder");
      __publicField(this, "_colors");
      __publicField(this, "readable", new ReadableStream({
        start: (controler) => this._rsControler = controler
      }));
      __publicField(this, "writable", new WritableStream({
        write: (frame) => {
          const transparentIndex = this._config.backgroundColorIndex;
          const pixels = frame.data;
          if (frame.width && frame.height && (this._config.dither || this._config.ditherTransparency)) {
            const pos = (x, y, c) => (y * frame.width + x) * 4 + c;
            if (this._config.dither) {
              const kernel = ditherKernels[this._config.dither];
              for (let y = 0; y < frame.height; y++) {
                for (let x = 0; x < frame.width; x++) {
                  const p = pos(x, y, 0);
                  const oldRGB = {
                    r: pixels[p],
                    g: pixels[p + 1],
                    b: pixels[p + 2]
                  };
                  const newRGB = this._colors[this._finder.findNearestIndex(
                    oldRGB.r,
                    oldRGB.g,
                    oldRGB.b,
                    this._config.premultipliedAlpha ? pixels[p + 3] : 255
                  )].rgb;
                  const error = {
                    r: oldRGB.r - newRGB.r,
                    g: oldRGB.g - newRGB.g,
                    b: oldRGB.b - newRGB.b
                  };
                  pixels[p] = newRGB.r;
                  pixels[p + 1] = newRGB.g;
                  pixels[p + 2] = newRGB.b;
                  for (const [weight, xOffset, yOffset] of kernel) {
                    const xCheck = xOffset < 0 ? x + xOffset >= 0 : x + xOffset < frame.width;
                    const yCheck = yOffset < 0 ? y + yOffset >= 0 : y + yOffset < frame.height;
                    if (xCheck && yCheck) {
                      const p2 = pos(x + xOffset, y + yOffset, 0);
                      pixels[p2] += error.r * weight;
                      pixels[p2 + 1] += error.g * weight;
                      pixels[p2 + 2] += error.b * weight;
                    }
                  }
                }
              }
            }
            if (this._config.ditherTransparency) {
              const kernel = ditherKernels[this._config.ditherTransparency];
              for (let y = 0; y < frame.height; y++) {
                for (let x = 0; x < frame.width; x++) {
                  const p = pos(x, y, 3);
                  const oldAlpha = pixels[p];
                  const newAlpha = oldAlpha < 128 ? 0 : 255;
                  const error = oldAlpha - newAlpha;
                  pixels[p] = newAlpha;
                  for (const [weight, xOffset, yOffset] of kernel) {
                    const xCheck = xOffset < 0 ? x + xOffset >= 0 : x + xOffset < frame.width;
                    const yCheck = yOffset < 0 ? y + yOffset >= 0 : y + yOffset < frame.height;
                    if (xCheck && yCheck) {
                      const p2 = pos(x + xOffset, y + yOffset, 3);
                      pixels[p2] += error * weight;
                    }
                  }
                }
              }
            }
          }
          let transparent = false;
          const indexes = new Uint8Array(pixels.length >>> 2);
          for (let len = pixels.length, i = 0, j = 0; i < len; i += 4) {
            if (pixels[i + 3] === 0) {
              indexes[j++] = transparentIndex;
              transparent = true;
            } else {
              indexes[j++] = this._finder.findNearestIndex(
                pixels[i],
                pixels[i + 1],
                pixels[i + 2],
                pixels[i + 3]
              );
            }
          }
          this._rsControler.enqueue(__spreadProps(__spreadValues({}, frame), {
            data: indexes,
            transparent
          }));
        },
        close: () => {
          this._rsControler.close();
        }
      }));
      this._finder = new Finder(colors, _config.premultipliedAlpha, _config.tint);
      this._colors = colors;
    }
  };

  // tools/vendor/modern-gif/Encoder.ts
  var Encoder = class {
    constructor(options) {
      __publicField(this, "_logger");
      __publicField(this, "_palette");
      __publicField(this, "_config");
      __publicField(this, "_encodingFrames", []);
      __publicField(this, "_encodeUUID", 0);
      var _a;
      this._logger = new Logger(Boolean(options.debug));
      this._config = this._resolveOptions(options);
      this._palette = new Palette({
        maxColors: this._config.maxColors,
        premultipliedAlpha: this._config.premultipliedAlpha,
        tint: this._config.tint
      });
      (_a = this._config.frames) == null ? void 0 : _a.forEach((frame) => this.encode(frame));
    }
    _resolveOptions(options) {
      ["width", "height"].forEach((key) => {
        if (typeof options[key] !== "undefined" && Math.floor(options[key]) !== options[key]) {
          console.warn(`${key} cannot be a floating point number`);
          options[key] = Math.floor(options[key]);
        }
      });
      const {
        colorTableSize = 256,
        backgroundColorIndex = colorTableSize - 1,
        maxColors = colorTableSize - 1,
        premultipliedAlpha = false,
        tint = [255, 255, 255]
      } = options;
      return __spreadProps(__spreadValues({}, options), {
        colorTableSize,
        backgroundColorIndex,
        maxColors,
        premultipliedAlpha,
        tint
      });
    }
    async encode(frame) {
      const id = this._encodeUUID;
      this._encodeUUID++;
      const {
        width: frameWidth = this._config.width,
        height: frameHeight = this._config.height
      } = frame;
      let { data } = frame;
      try {
        this._logger.time(`palette:sample-${id}`);
        data = typeof data === "string" ? await loadImage(data) : data;
        data = resovleSource(data, "uint8ClampedArray", {
          width: frameWidth,
          height: frameHeight
        });
        this._encodingFrames.push(__spreadProps(__spreadValues({}, frame), {
          width: frameWidth,
          height: frameHeight,
          data
        }));
        this._palette.addSample(data);
      } finally {
        this._logger.timeEnd(`palette:sample-${id}`);
      }
    }
    async flush(format) {
      this._logger.time("palette:generate");
      const colors = await this._palette.generate();
      this._logger.timeEnd("palette:generate");
      const colorTable = colors.map((color) => [color.rgb.r, color.rgb.g, color.rgb.b]);
      while (colorTable.length < this._config.colorTableSize) {
        colorTable.push([0, 0, 0]);
      }
      this._logger.debug("palette:maxColors", this._config.maxColors);
      this._logger.isDebug && console.debug(
        colors.map(() => "%c ").join(""),
        ...colors.map((color) => `margin: 1px; background: ${color.hex}`)
      );
      this._logger.time("encode");
      const output = await new Promise((resolve) => {
        new ReadableStream({
          start: (controller) => {
            this._encodingFrames.forEach((frame) => {
              controller.enqueue(frame);
            });
            controller.close();
          }
        }).pipeThrough(new FrameToIndexedFrame(this._config, colors)).pipeThrough(new CropIndexedFrame(this._config)).pipeThrough(new EncodeIndexdFrame(this._config)).pipeThrough(new EncodeGif(__spreadProps(__spreadValues({}, this._config), { colorTable }))).pipeTo(new WritableStream({ write: (chunk) => resolve(chunk) }));
      });
      this._logger.timeEnd("encode");
      this._encodingFrames = [];
      this._encodeUUID = 0;
      switch (format) {
        case "blob":
          return new Blob([output.buffer], { type: "image/gif" });
        case "arrayBuffer":
        default:
          return output.buffer;
      }
    }
  };

  // tools/vendor/modern-gif/encode.ts
  function encode(options) {
    return new Encoder(options).flush(options.format);
  }

  // tools/vendor/gif-shared.ts
  function salvageGifBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    const length = bytes.length;
    let offset = 6;
    let lastComplete = 0;
    let packed;
    let block;
    let size;
    if (length < 14 || bytes[0] !== 71 || bytes[1] !== 73 || bytes[2] !== 70)
      return false;
    packed = bytes[offset + 4];
    offset += 7;
    if (packed & 128)
      offset += Math.pow(2, (packed & 7) + 1) * 3;
    if (offset >= length)
      return false;
    while (offset < length) {
      block = bytes[offset];
      if (block === 59)
        return false;
      if (block === 33) {
        offset++;
        if (offset >= length)
          break;
        offset++;
        while (true) {
          if (offset >= length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          size = bytes[offset++];
          if (size === 0)
            break;
          if (offset + size > length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          offset += size;
        }
        continue;
      }
      if (block === 44) {
        offset++;
        if (offset + 9 > length)
          break;
        packed = bytes[offset + 8];
        offset += 9;
        if (packed & 128)
          offset += Math.pow(2, (packed & 7) + 1) * 3;
        if (offset >= length)
          break;
        offset++;
        while (true) {
          if (offset >= length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          size = bytes[offset++];
          if (size === 0) {
            lastComplete = offset;
            break;
          }
          if (offset + size > length)
            return lastComplete ? finishSalvage(bytes, lastComplete) : false;
          offset += size;
        }
        continue;
      }
      break;
    }
    return lastComplete ? finishSalvage(bytes, lastComplete) : false;
  }
  function finishSalvage(bytes, lastComplete) {
    if (!lastComplete || lastComplete >= bytes.length)
      return false;
    const result = new Uint8Array(lastComplete + 1);
    result.set(bytes.subarray(0, lastComplete), 0);
    result[lastComplete] = 59;
    return result.buffer;
  }
  function validateGifLimits(meta, limits) {
    const count = meta && meta.frames ? meta.frames.length : 0;
    const pixels = count * (meta && meta.width || 0) * (meta && meta.height || 0);
    if (limits && limits.maxFrames && count > limits.maxFrames)
      return "frames";
    if (limits && limits.maxPixels && pixels > limits.maxPixels)
      return "pixels";
    return "";
  }

  // tools/vendor/gif-entry.ts
  var api = {
    decode,
    decodeFrames,
    encode,
    salvageGifBuffer,
    validateGifLimits
  };
  function deliver(payload) {
    const ctor = typeof CustomEvent !== "undefined" ? CustomEvent : null;
    const target = typeof document !== "undefined" && document && typeof document.dispatchEvent === "function" ? document : typeof self !== "undefined" && self && typeof self.dispatchEvent === "function" ? self : null;
    if (!target || typeof target.dispatchEvent !== "function")
      return;
    let event = null;
    if (ctor) {
      try {
        event = new ctor("shearphoto:gif", { detail: payload });
      } catch (error) {
        event = null;
      }
    }
    if (!event && typeof document !== "undefined" && document && typeof document.createEvent === "function") {
      event = document.createEvent("CustomEvent");
      event.initCustomEvent("shearphoto:gif", false, false, payload);
    }
    if (event)
      target.dispatchEvent(event);
  }
  deliver(api);
})();
/*__shearphoto_gif_lib_end__*/
}
