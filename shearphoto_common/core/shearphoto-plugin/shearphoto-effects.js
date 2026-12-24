/*
 * shearphoto 特效像素引擎（psLib，主线程专用）
 * 仅在 Worker 不可用或失败时按需加载，只包含像素引擎，不包含任何 Worker 调度逻辑。
 */
/*特效引擎独立作用域，避免向页面泄漏变量或修改原生原型*/
(function() {
/*类型判断工具：与核心同名同语义*/
function isFunction(value) {
	return typeof value === "function";
}
function isUndefined(value) {
	return typeof value === "undefined";
}
function isString(value) {
	return typeof value === "string";
}
function isNumber(value) {
	return typeof value === "number";
}
function isBoolean(value) {
	return typeof value === "boolean";
}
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
					if (skipInit && isFunction(window.ImageData)) {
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
/*页面级登记：引擎挂在核心构造器上；第二个核心或模块被浏览器按 URL 去重时，
  核心可以从这里零请求补挂，不会出现“脚本执行过但当前核心没有 psLib”*/
if (!isUndefined(window) && window.shearphoto && window.shearphoto.psLib) {
	const namespace = window.shearphotos || (window.shearphotos = {});
	namespace.psLib = window.shearphoto.psLib;
}
})();
