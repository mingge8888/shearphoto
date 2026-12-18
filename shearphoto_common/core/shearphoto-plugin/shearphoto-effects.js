/* 顶部 Worker 环境预置：shim document / getComputedStyle，特效引擎与 Worker 调度共用本文件 */
if (typeof window === "undefined") {
/*
 * ShearPhoto 特效 Worker
 * 把 alloyimage 的像素处理移出主线程，避免切换特效时界面阻塞。
 */
self.shearphoto = self.shearphoto || function() {};

/* shearphoto-effects.js 依赖 document / getComputedStyle，这里提供最小 shim */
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
}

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
					if (skipInit && typeof ImageData === "function") {
						this.imgData = new ImageData(e.width, e.height);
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
					return a && (a.onload = function() {}, a.src = this.save()), this;
				},
				add: function() {
					var a, c, d, e, f, g = [];
					for (d = 0; d < arguments.length; d++)
						if (d) switch (typeof arguments[d]) {
							case "string":
								/\d+%/.test(arguments[d]) ? c = arguments[d].replace("%", "") : /[RGB]+/.test(arguments[d]) ? f = arguments[d] : a = arguments[d];
								break;

							case "number":
								g.push(arguments[d]);
								break;

							case "boolean":
								e = arguments[d];
						}
					return d = g[0] || 0, g = g[1] || 0, this.imgData = b.add(this.imgData, arguments[0].imgData, a || "正常", c / 100 || 1, d, g, e || !1, f || "RGB"),
						this;
				},
				addLayer: function(a, b, c, d) {
					return this.layers.push([a, b, c, d]), this;
				},
				clone: function() {
					var b = new shearphoto[a](this.canvas.width, this.canvas.height, null, true);
					/*直接复制像素缓冲，避免 putImageData + getImageData 的两次整图拷贝*/
					b.imgData.data.set(this.imgData.data);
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
					if (!this.layers.length) return c ? (this.context.putImageData(this.imgData, 0, 0),
						this.canvas.toDataURL(c, .9)) : (this.context.putImageData(this.imgData, 0, 0), this.canvas.toDataURL());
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
							inv, k0, k1, k2, mask, o, n, m, lim;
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
							for (o = 0; o < total; o += 4) {
								m = o / 4;
								n = ((m / dw | 0) - f) * sw + (m % dw - e);
								n *= 4;
								m = m % dw - e;
								if (n >= 0 && len - 4 > n && sw > m && m >= 0) {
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
						var c, d, e, f, g, h, i, j, k;
						for (c = parseInt(b[0]) || 3, d = a.data, e = a.width, f = a.height, g = 0; e > g; g++)
							for (h = 0; f > h; h++)
								for (i = ((2 * Math.random() * c) | 0) - c,
									j = ((2 * Math.random() * c) | 0) - c, k = h * e + g, i = (h + i) * e + g + j,
									j = 0; 3 > j; j++) d[4 * k + j] = d[4 * i + j];
						return a;
					}
				};
			});
		}("psLib"),
		function(a) {
			shearphoto[a].module("curve", function(a) {
				return {
					process: function(b, c) {
						var fn = a.lib.dorsyMath.lagrange(c[0], c[1]),
							lut = new Float64Array(256),
							e = b.data, n, v;
						/*插值只依赖 0~255 的输入：先建查找表，避免逐像素重复做 O(控制点²) 的拉格朗日求值*/
						for (v = 0; v < 256; v++) lut[v] = fn(v);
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
							l, m, n, q, u, bez, dx, dy;
						d = k * (1 - d / 10);
						for (l = 0; l < g; l++)
							for (m = 0; m < h; m++) {
								/*距离与贝塞尔权重每像素只算一次，三通道共用；不再逐通道创建复数对象*/
								dx = l - i; dy = m - j;
								q = (Math.sqrt(dx * dx + dy * dy) - d) / (k - d);
								0 > q && (q = 0);
								u = 1 - q;
								bez = .06 * q * (u * u) + 3 * .3 * q * q * u + q * q * q;
								n = 4 * (m * g + l);
								f[n] -= bez * f[n] * e / 255;
								f[n + 1] -= bez * f[n + 1] * e / 255;
								f[n + 2] -= bez * f[n + 2] * e / 255;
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
					lagrange: function(a, b) {
						var c = a.length;
						return function(d) {
							var e, f, g, h, i;
							for (e = 0, f = 0; c > f; f++) {
								for (g = 1, h = 1, i = 0; c > i; i++) i != f && (g *= a[f] - a[i], h *= d - a[i]);
								e += b[f] * (h / g);
							}
							return e;
						};
					},
					/*逐像素直接累加卷积，不再为每个像素创建 Matrix 和三维临时数组，显著降低大图 GC 压力*/
					applyMatrix: function(c, d, e) {
						var f = c.data,
							g = c.width,
							l = c.height,
							half = (Math.sqrt(d.length) - 1) / 2 | 0,
							/*用一份等尺寸快照代替稀疏 out 数组：大图下稀疏数组会膨胀成字典模式占用数倍内存*/
							src = f.slice(),
							k, m, n, o, q, r, s, t, w, rr, gg, bb;
						e = e || 0;
						for (k = 0; k < f.length; k += 4) {
							m = k / 4; n = m / g | 0; o = m % g;
							if (0 == n || 0 == o) continue;
							rr = gg = bb = 0; w = 0;
							for (q = -half; q <= half; q++) {
								/*越界像素按 0 参与卷积，与原来 Matrix 填充 0 的行为一致*/
								r = n + q;
								if (r < 0 || r >= l) {
									w += 2 * half + 1;
									continue;
								}
								for (s = -half; s <= half; s++, w++)
									if (t = o + s, t >= 0 && t < g) {
										t = 4 * (r * g + t);
										rr += src[t] * d[w], gg += src[t + 1] * d[w], bb += src[t + 2] * d[w];
									}
							}
							/*读快照写原图，等价于原先“先算 out 再统一回写”，且无需第二遍全量遍历*/
							if (rr && rr < e) f[k] = rr;
							if (gg && gg < e) f[k + 1] = gg;
							if (bb && bb < e) f[k + 2] = bb;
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
					xyToIFun: function(a) {
						return function(b, c, d) {
							return 4 * (c * a + b) + (d || 0);
						};
					},
					xyCal: function(a, b, c, d, e) {
						var f, g, h;
						for (f = this.xyToIFun(a.width), g = 0; 3 > g; g++) h = f(b, c, g), a[h] = d(a[h]);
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
							e, f, g, h, i, j, v;
						for (e = 0, f = b.length; e < f; e += 4) {
							g = e / 4; h = g / c | 0; i = g % c;
							if (0 == h || 0 == i) continue;
							g = 4 * ((h - 1) * c + (i - 1)); j = 4 * (h + 1) * c + 4 * (i + 1);
							v = src[g] - src[j] + 127.5; if (v) b[e] = v;
							v = src[g + 1] - src[j + 1] + 127.5; if (v) b[e + 1] = v;
							v = src[g + 2] - src[j + 2] + 127.5; if (v) b[e + 2] = v;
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
							gx, gy, m, n, o, r, gg, bb;
						for (gx = 0; gx < cols; gx++)
							for (gy = 0; gy < rows; gy++) {
								/*块均值用标量累加，去掉每块两个临时数组*/
								r = gg = bb = 0;
								for (m = 0; m < size; m++)
									for (n = 0; n < size; n++) {
										o = 4 * ((gy * size + m) * e + gx * size + n);
										r += d[o]; gg += d[o + 1]; bb += d[o + 2];
									}
								r /= area; gg /= area; bb /= area;
								for (m = 0; m < size; m++)
									for (n = 0; n < size; n++) {
										o = 4 * ((gy * size + m) * e + gx * size + n);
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
							f, g, h, i, j, up, left, diag;
						for (f = 0, g = d.length; f < g; f += 4) {
							h = f / 4; i = h / e | 0; j = h % e;
							if (0 == i || 0 == j) continue;
							diag = 4 * ((i - 1) * e + (j - 1));
							up = 4 * ((i - 1) * e + j);
							left = 4 * (h - 1);
							/*保持原位读写（读已处理邻居），与原有锐化结果一致*/
							d[f] += (d[f] - (d[up] + d[left] + d[diag]) / 3) * c;
							d[f + 1] += (d[f + 1] - (d[up + 1] + d[left + 1] + d[diag + 1]) / 3) * c;
							d[f + 2] += (d[f + 2] - (d[up + 2] + d[left + 2] + d[diag + 2]) / 3) * c;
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
/*页面级登记：引擎挂在核心构造器上；第二个核心或模块被浏览器按 URL 去重时，
  核心可以从这里零请求补挂，不会出现“脚本执行过但当前核心没有 psLib”*/
if (typeof window !== "undefined" && window.shearphoto && window.shearphoto.psLib) {
	const namespace = window.shearphotos || (window.shearphotos = {});
	namespace.psLib = window.shearphoto.psLib;
}
})();

/*--------------------------特效引擎（页面侧编排）开始-------------------------------------------------------------------------------
 * 核心只调用这里的接口：Worker 优先、主线程 psLib 兜底、结果统一转画布。
 * 所有与 psLib / 特效 Worker 打交道的编排都集中在本文件，shearphoto.js 保持接口调用。
 * 本段在 Worker 里同样会被引入，所以加载期不碰 document，页面登记只在 window 下执行。
 */
(function(global) {
	"use strict";
	let HOST = null;

	/*核心注入的原语：引擎不读核心作用域*/
	function host() {
		if (!HOST) throw new Error("特效引擎缺少宿主注入");
		return HOST;
	}

	/*主线程像素引擎：优先当前核心，其次页面级登记（第二个核心按 URL 去重时的补挂）*/
	function psLib() {
		const core = global.shearphoto;
		if (core && typeof core.psLib === "function") return core.psLib;
		const namespace = global.shearphotos;
		return namespace && typeof namespace.psLib === "function" ? namespace.psLib : null;
	}

	function worker() {
		/*优先用核心注入的访问器：核心换 Worker 实现或做能力探测时，引擎跟着走*/
		if (HOST && typeof HOST.worker === "function") return HOST.worker();
		const core = global.shearphoto;
		return core && core.effectWorker ? core.effectWorker : null;
	}

	function isOriginal(name) {
		return name === host().originalName;
	}

	function engineMissing() {
		return new Error(host().t("error.effect.engineLoad"));
	}

	/*把特效结果画到新 canvas，输入可以是 raw RGBA、Blob 或 DataURL*/
	function toCanvas(result, width, height, success, fail) {
		const t = host().t;
		let canvas, ctx, imageData, blob, url, image;
		if (!result) {
			fail(new Error(t("error.gif.effectFrame")));
			return;
		}
		if (result.data) {
			canvas = host().createCanvas(width, height);
			ctx = canvas.getContext("2d");
			imageData = ctx.createImageData(width, height);
			imageData.data.set(result.data);
			ctx.putImageData(imageData, 0, 0);
			success(canvas);
			return;
		}
		blob = typeof result === "string" ? result : (result.blob || result);
		if (!blob) {
			fail(new Error(t("error.effect.failed")));
			return;
		}
		if (typeof blob === "string") {
			url = blob;
		} else {
			if (!global.URL || typeof global.URL.createObjectURL !== "function") {
				fail(new Error(t("error.effect.unsupported")));
				return;
			}
			url = global.URL.createObjectURL(blob);
		}
		image = new global.Image();
		image.onload = function() {
			canvas = host().createCanvas(width, height);
			canvas.getContext("2d").drawImage(image, 0, 0, width, height);
			if (typeof blob !== "string") global.URL.revokeObjectURL(url);
			image = null;
			success(canvas);
		};
		image.onerror = function() {
			if (typeof blob !== "string") global.URL.revokeObjectURL(url);
			image = null;
			fail(new Error(t("error.effect.read")));
		};
		image.src = url;
	}

	/*主线程兜底：psLib 直接处理画布，返回 DataURL*/
	function applyMain(source, name, type) {
		return new Promise(function(resolve, reject) {
			const lib = psLib();
			if (typeof lib !== "function") {
				reject(engineMissing());
				return;
			}
			let AP, result, data;
			try {
				source.style.width = source.width + "px";
				source.style.height = source.height + "px";
				AP = lib(source);
				result = isOriginal(name) ? AP : AP.ps(name);
				data = result.save(false, type);
				host().releaseCanvas(result.canvas);
				resolve(data);
			} catch (error) {
				reject(error);
			}
		});
	}

	/*主线程兜底：psLib 直接处理，结果交给 done（done 内部统一转 canvas）*/
	function renderMain(source, name, type, done, failOnce) {
		const lib = psLib();
		if (typeof lib !== "function") {
			failOnce(engineMissing());
			return;
		}
		let AP, result, data;
		try {
			source.style.width = source.width + "px";
			source.style.height = source.height + "px";
			AP = lib(source);
			result = isOriginal(name) ? AP : AP.ps(name);
			data = result.save(false, type);
			host().releaseCanvas(result.canvas);
		} catch (error) {
			failOnce(error);
			return;
		}
		done(data);
	}

	/*把特效应用到图片/画布，返回 Blob 或 DataURL：Worker 优先，失败回退主线程*/
	function apply(source, name, type, quality) {
		const manager = worker();
		let task = null;
		if (manager && typeof manager.supported === "function" && manager.supported()) {
			try {
				task = manager.apply(source, name, type, quality);
			} catch (error) {
				task = null;
			}
		}
		if (!task || typeof task.then !== "function") return applyMain(source, name, type);
		return task.then(function(result) {
			return result;
		}, function(error) {
			/*Worker 超时说明计算量已超出预期，回退主线程只会卡住界面，直接抛给调用方*/
			if (error && error.code === "EFFECT_TIMEOUT") throw error;
			return applyMain(source, name, type);
		});
	}

	/*把特效应用到一张画布并返回处理后的画布：Worker raw 优先，主线程兜底*/
	function renderCanvas(source, name, type, quality, success, fail) {
		let finished = false;

		function done(result) {
			if (finished) return;
			finished = true;
			toCanvas(result, source.width, source.height, success, function(error) {
				fail(error || new Error(host().t("error.effect.failed")));
			});
		}

		function failOnce(error) {
			if (finished) return;
			finished = true;
			fail(error || new Error(host().t("error.effect.failed")));
		}

		const manager = worker();
		let task = null;
		if (manager && typeof manager.supported === "function" && manager.supported()) {
			try {
				task = manager.apply(source, name, type, quality, true);
			} catch (error) {
				task = null;
			}
		}
		if (task && typeof task.then === "function") {
			task.then(done, function(error) {
				if (error && error.code === "EFFECT_TIMEOUT") {
					failOnce(error);
					return;
				}
				renderMain(source, name, type, done, failOnce);
			}).then(null, failOnce);
		} else {
			renderMain(source, name, type, done, failOnce);
		}
	}

	/*把特效应用到整张图片：先画到画布，再走统一特效流程*/
	function renderOnImage(image, width, height, name, type, quality, success, fail) {
		const canvas = host().createCanvas(width, height);
		try {
			canvas.getContext("2d").drawImage(image, 0, 0);
		} catch (error) {
			host().releaseCanvas(canvas);
			fail(error);
			return;
		}
		renderCanvas(canvas, name, type, quality, function(effectCanvas) {
			host().releaseCanvas(canvas);
			success(effectCanvas);
		}, function(error) {
			host().releaseCanvas(canvas);
			fail(error);
		});
	}

	function attach(injected) {
		HOST = injected;
	}

	function available() {
		return typeof psLib() === "function";
	}

	/*交接：登记到 shearphoto 命名空间，由核心加载脚本后取回。
	  这里不用事件：loadEffects 命中“脚本已被另一个核心按 URL 去重加载”时不会再执行本文件，
	  事件无法补发；命名空间登记能保证第二个核心零请求取回同一个引擎。*/
	if (typeof window !== "undefined") {
		const namespace = window.shearphotos || (window.shearphotos = {});
		namespace.effectsEngine = {
			attach: attach,
			available: available,
			apply: apply,
			renderCanvas: renderCanvas,
			renderOnImage: renderOnImage,
			toCanvas: toCanvas
		};
	}
})(typeof self !== "undefined" ? self : this);
/*--------------------------特效引擎（页面侧编排）结束-------------------------------------------------------------------------------*/


/*--------------------------Worker 调度（仅 Worker 环境执行）--------------------------*/
if (typeof window === "undefined" && typeof importScripts === "function") {
const WORKER_QUERY = (self.location && self.location.search) || "";

/*GIF 库通过事件交接，不占用任何全局变量；importScripts 同步执行，监听器必须先注册*/
let gifLib = null;
if (typeof self !== "undefined" && typeof self.addEventListener === "function") {
	self.addEventListener("shearphoto:gif", function(event) {
		const detail = event && event.detail;
		if (detail && typeof detail.encode === "function") gifLib = detail;
	});
}

/*GIF 解码 / 编码按需加载：普通图片特效只下载特效引擎，不碰 GIF 库*/
let gifReady = false;
function ensureGif() {
	if (gifReady) return;
	/*npm 包把 GIF 库与特效引擎打进同一个 Worker 脚本，启动阶段已注册，不再重复 importScripts*/
	if (!gifLib) importScripts("./shearphoto-gif.js" + WORKER_QUERY);
	if (!gifLib) throw new Error("GIF 库未就绪");
	gifReady = true;
}

/*特效引擎按需加载：只用 GIF 解码 / 保存时不下载，第一次处理特效才在 Worker 里引入*/
let effectsReady = false;
function ensureEffects() {
	/*引擎与本文件同源：执行到这里时 psLib 已注册，不再 importScripts 自身*/
	effectsReady = true;
}

/*--------------------------GIF 管线：解码缓存 + 批量帧特效 + 编码--------------------------*/
const gifCache = { sourceId: null, meta: null, frames: null };
/*编码结果缓存：key = 源ID|特效|缩放边|调色板|预览边，换源时整体清空；超过上限按写入顺序淘汰*/
let gifResultCache = {};
let gifResultKeys = [];
const GIF_RESULT_CACHE_MAX = 4;
/*最近一次编码对应的处理后帧，供同 key 的缓存命中直接带回*/
let gifLastFrames = null;
let gifScratch = null;

function gifCacheSet(key, buf) {
	if (!Object.prototype.hasOwnProperty.call(gifResultCache, key)) gifResultKeys.push(key);
	gifResultCache[key] = buf;
	while (gifResultKeys.length > GIF_RESULT_CACHE_MAX) {
		const old = gifResultKeys.shift();
		delete gifResultCache[old];
		if (gifLastFrames && gifLastFrames.key === old) gifLastFrames = null;
	}
}

/*把大致颜色数换算成每通道级数（GIF 最多 255 色，级数上限 6 → 216 色）*/
function gifLevelsFromColors(colors) {
	const levels = Math.round(Math.cbrt(Math.max(8, Math.min(255, colors || 216))));
	return Math.max(2, Math.min(6, levels));
}

function gifValidate(meta, limits) {
	/*上限口径由 GIF 库内置的共享逻辑给出（与主线程同一份）*/
	const code = gifLib && typeof gifLib.validateGifLimits === "function" ? gifLib.validateGifLimits(meta, limits) : "";
	let err;
	if (code === "frames") {
		const count = meta && meta.frames ? meta.frames.length : 0;
		err = new Error("GIF 帧数过多（" + count + " 帧），最多支持 " + limits.maxFrames + " 帧");
	} else if (code === "pixels") {
		err = new Error("GIF 帧数或尺寸过大，无法处理");
	} else {
		return;
	}
	err.limit = true;
	throw err;
}

/*GIF 末尾被截断时保留前面完整帧并补结束符；实现随 GIF 库一起提供*/
function gifSalvage(buffer) {
	return gifLib && typeof gifLib.salvageGifBuffer === "function" ? gifLib.salvageGifBuffer(buffer) : false;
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
		const salvaged = gifSalvage(buffer);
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
	const ctx = gifScratch.getContext("2d", { willReadFrequently: true });
	ctx.putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
	return gifScratch;
}

/*单帧特效：像素全程留在 Worker，不回主线程。
  用 skipInit 建实例后直接替换 imgData，省掉 putImageData + drawImage + getImageData 三次整帧拷贝；
  源像素必须先复制一份，避免特效原地修改污染解码缓存*/
function gifFrameEffect(raw, name) {
	ensureEffects();
	const AP = self.shearphoto.psLib(raw.width, raw.height, null, true);
	let result;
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
	const src = gifCanvasFromRaw(raw),
		dst = new OffscreenCanvas(outW, outH),
		ctx = dst.getContext("2d");
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(src, 0, 0, raw.width, raw.height, 0, 0, outW, outH);
	const d = ctx.getImageData(0, 0, outW, outH).data;
	return { data: new Uint8ClampedArray(d), width: outW, height: outH, delay: raw.delay };
}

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

/*保存路径：把主线程裁好的 raw 帧送进 Worker 编码，主线程不再跑量化与 LZW*/
function handleGifEncode(data) {
	const frames = data.frames.map(function(f) {
		return { data: new Uint8ClampedArray(f.buffer), width: data.width, height: data.height, delay: f.delay };
	});
	return gifEncode({ looped: data.looped, loopCount: data.loopCount }, frames, data.width, data.height, data.maxColors).then(function(buf) {
		return { id: data.id, gif: buf };
	});
}

/*保存路径：主线程只把基准帧位图转移过来，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
function handleGifEncodeBitmaps(data) {
	const w = data.width,
		h = data.height,
		bw = data.baseWidth,
		bh = data.baseHeight,
		frames = data.frames.map(function(f) {
			const dst = new OffscreenCanvas(w, h),
				ctx = dst.getContext("2d");
			let d;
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
const gifPool = { list: null, seq: 0, idleTimer: 0 };
const GIF_POOL_IDLE_MS = 30000;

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
	let list = [];
	const hc = (self.navigator && self.navigator.hardwareConcurrency) || 4,
		n = Math.max(1, Math.min(3, hc - 1));
	let i;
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
	let frames, transfer;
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
	const workers = gifPoolWorkers();
	let per, jobs, idx, i;
	if (!workers.length || frames.length < 4) {
		return Promise.resolve(frames.map(function(f) { return gifFrameEffect(f, name); }));
	}
	per = Math.ceil(frames.length / workers.length);
	jobs = [];
	idx = 0;
	for (i = 0; i < workers.length && idx < frames.length; i++) {
		(function(worker, slice) {
			const payload = slice.map(function(f) {
				return { buffer: new Uint8ClampedArray(f.data).buffer, width: f.width, height: f.height, delay: f.delay };
			});
			jobs.push(new Promise(function(resolve, reject) {
				const id = "chunk" + (++gifPool.seq);
				function onMessage(event) {
					const d = event.data;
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
		const out = [];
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
		out = [];
	let i;
	let work, size, enc, j, f, src, dst, ctx, d, p, drawW, drawH, pivotX, pivotY;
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
	const dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames,
		edge = data.scaleMaxEdge || 0;
	let w = meta.width,
		h = meta.height,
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
	const previewEdge = data.previewMaxEdge || 0,
		previewColors = data.previewMaxColors || 0,
		cacheKey = data.sourceId + "|" + (data.name || "") + "|" + edge + "|" + (data.maxColors || 255) + "|" + previewEdge + "|" + previewColors;
	if (gifResultCache[cacheKey]) {
		const hit = {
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
	const effectReady = data.name ? gifEffectParallel(work, data.name) : Promise.resolve(work);
	return effectReady.then(function(processed) {
		work = processed;
		/*预览只需小图：按 previewMaxEdge 缩放后再编码，LZW 成本随像素量线性下降；
		  全分辨率帧仍通过 wantFrames 返回给主线程，保存时直接复用不重算特效*/
		let encodeFrames = work,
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
		const quantLevels = previewColors > 0 ? gifLevelsFromColors(previewColors) : 0;
		if (quantLevels > 0) encodeFrames = gifQuantizeFast(encodeFrames, quantLevels);
		return gifEncode(meta, encodeFrames, encodeW, encodeH, quantLevels > 0 ? Math.pow(quantLevels, 3) : data.maxColors).then(function(buf) {
			let out;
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
	let AP;
	try {
		ensureEffects();
		AP = self.shearphoto.psLib(data.bitmap);
	} finally {
		/*位图已经绘制到离屏 canvas，及时释放，避免连续切换特效时堆积内存*/
		if (data.bitmap && typeof data.bitmap.close === "function") data.bitmap.close();
	}
	const result = data.name === "原图" ? AP : AP.ps(data.name),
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
	const data = event.data,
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
		/*GIF 相关消息才引入 GIF 库与共享工具；静态图特效只加载特效引擎*/
		if (isGif || data.type === "gifSave") ensureGif();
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

}
