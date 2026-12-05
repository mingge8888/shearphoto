// src/core/alloyimage.js
(function() {
	try {
		(function(e) {
			var t = {
				lib: [],
				init: function() {
					this.require("config");
				},
				module: function(e, t) {
					this.lib[e] = t.call(null, this);
				},
				require: function(e) {
					var t = this, n = document.createElement("script");
					document.body.appendChild(n), n.src = "./js/module/" + e + ".js", n.onload = n.onerror = function(e) {
						t.handlerror(e);
					};
				},
				handlerror: function() {},
				destroySelf: function(t) {
					throw delete ShearPhoto[e], Error(t);
				},
				reflect: function(e, t, n) {
					return e = this.lib.config.getModuleName(e), this.lib[e].process(t, n);
				},
				reflectEasy: function(e) {
					return e = this.lib.config.getEasyFun(e), this.lib.easy.getFun(e);
				},
				add: function(e, t, n, r, i, a, o, s) {
					return this.lib.addLayer.add(e, t, n, r, i, a, o, s);
				},
				applyMatrix: function() {}
			};
			ShearPhoto[e] = function(t, n, r) {
				if (!(this instanceof ShearPhoto[e])) return new ShearPhoto[e](t, n, r);
				this.startTime = +/* @__PURE__ */ new Date();
				var i = document.createElement("canvas"), a = i.getContext("2d", { willReadFrequently: !0 }), o, s;
				isNaN(t) ? (i.width = parseInt(t.width), i.height = parseInt(t.height), n = getComputedStyle(t), o = parseInt(n.getPropertyValue("width")), s = parseInt(n.getPropertyValue("height")), isNaN(o) ? a.drawImage(t, 0, 0) : a.drawImage(t, 0, 0, o, s)) : (i.width = t, i.height = n, a.fillStyle = r || "#fff", a.fillRect(0, 0, t, n)), this.canvas = i, this.context = a, this.imgData = a.getImageData(0, 0, i.width, i.height), this.name = e + "_" + Math.random(), this.canvas.id = this.name, this.layers = [], t = document.createElement("canvas"), t.width = i.width, t.height = i.height;
			}, ShearPhoto[e].module = function(e, n) {
				t.module(e, n);
			}, ShearPhoto[e].dorsyMath = function() {
				return t.lib.dorsyMath;
			}, ShearPhoto[e].prototype = {
				act: function(e) {
					var n = [], n = Array.prototype.slice.call(arguments, 1);
					return t.reflect(e, this.imgData, n), this;
				},
				view: function(e, t, n, r, i) {
					var a = this.clone();
					return a.type = 1, this.addLayer(a, "正常", 0, 0), a.act(e, t, n, r, i), this;
				},
				excute: function() {
					var e = this.layers, t = e.length;
					e[t - 1] && e[t - 1][0].type == 1 && (this.imgData = e[t - 1][0].imgData, delete e[t - 1]);
				},
				cancel: function() {
					var e = this.layers, t = e.length;
					e[t - 1] && e[t - 1][0].type == 1 && delete e[t - 1];
				},
				show: function(t, n) {
					var r, i, a, o, s = new ShearPhoto[e](this.canvas.width, this.canvas.height);
					for (s.add(this, "正常", 0, 0, n), this.tempPsLib = s, r = 0; r < this.layers.length; r++) i = this.layers[r], a = i[0].layers, o = i[0], a[a.length - 1] && a[a.length - 1][0].type == 1 && (o = a[a.length - 1][0]), s.add(o, i[1], i[2], i[3], n);
					return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(s.imgData, 0, 0), t ? document.querySelector(t).appendChild(this.canvas) : document.body.appendChild(this.canvas), this;
				},
				replace: function(e) {
					return e && (e.onload = function() {}, e.src = this.save()), this;
				},
				add: function() {
					var e, n, r, i, a, o = [];
					for (r = 0; r < arguments.length; r++) if (r) switch (typeof arguments[r]) {
						case "string":
							/\d+%/.test(arguments[r]) ? n = arguments[r].replace("%", "") : /[RGB]+/.test(arguments[r]) ? a = arguments[r] : e = arguments[r];
							break;
						case "number":
							o.push(arguments[r]);
							break;
						case "boolean": i = arguments[r];
					}
					return r = o[0] || 0, o = o[1] || 0, this.imgData = t.add(this.imgData, arguments[0].imgData, e || "正常", n / 100 || 1, r, o, i || !1, a || "RGB"), this;
				},
				addLayer: function(e, t, n, r) {
					return this.layers.push([
						e,
						t,
						n,
						r
					]), this;
				},
				clone: function() {
					var t = new ShearPhoto[e](this.canvas.width, this.canvas.height);
					return t.imgData.data.set(this.imgData.data), t;
				},
				swap: function(e, t) {
					var n = this.layers[e];
					return this.layers[e] = this.layers[t], this.layers[t] = n, this;
				},
				deleteLayers: function(e) {
					e = (e || []).slice(0).sort(function(e, t) {
						return e - t;
					});
					for (var t = e.length - 1; t >= 0; t--) this.layers.splice(e[t], 1);
				},
				save: function(t, n) {
					var r, i, a, o, s;
					if (!this.layers.length) return n ? (this.context.putImageData(this.imgData, 0, 0), this.canvas.toDataURL(n, .9)) : (this.context.putImageData(this.imgData, 0, 0), this.canvas.toDataURL());
					for (r = new ShearPhoto[e](this.canvas.width, this.canvas.height), r.add(this, "正常", 0, 0, t), this.tempPsLib = r, i = 0; i < this.layers.length; i++) a = this.layers[i], o = a[0].layers, s = a[0], o[o.length - 1] && o[o.length - 1][0].type == 1 && (s = o[o.length - 1][0]), r.add(s, a[1], a[2], a[3], t);
					return this.context.clearRect(0, 0, this.canvas.width, this.canvas.height), this.context.putImageData(r.imgData, 0, 0), n ? this.canvas.toDataURL(n, .9) : this.canvas.toDataURL();
				},
				drawRect: function() {
					var e, t, n, r, i, a;
					for ((e = document.getElementById("imgRect")) || (e = document.createElement("canvas"), e.id = "imgRect", document.body.appendChild(e), e.width = parseInt(this.canvas.width), e.height = parseInt(this.canvas.height)), t = e.getContext("2d"), t.clearRect(0, 0, e.width, e.height), n = [], r = this.tempPsLib.imgData.data, i = 0, a = r.length; a > i; i++) n[r[i]] ? n[r[i]]++ : n[r[i]] = 1;
					for (t.beginPath(), t.moveTo(0, e.height), i = r = 0; 255 > i; i++) n[i] > r && (r = n[i]);
					for (i = 0; 255 > i; i++) a = n[i] || 0, a = e.height - a / r * .8 * e.height, t.lineTo(i / 256 * e.width, a, 1, 1);
					t.lineTo(e.width + 10, e.height), t.fill();
				},
				ps: function(e) {
					return t.reflectEasy(e).call(this);
				},
				logTime: function(e) {
					console.log(e + ": " + (+/* @__PURE__ */ new Date() - this.startTime) / 1e3 + "s");
				},
				ctx: function(e) {
					var t = this.context;
					return t.putImageData(this.imgData, 0, 0), e.call(t), this.imgData = t.getImageData(0, 0, this.canvas.width, this.canvas.height), this;
				}
			};
		})("psLib"), function(e) {
			ShearPhoto[e].module("ImageEnhance", function() {
				return { process: function(e) {
					for (var t = e.data, n = 0, r = t.length; r > n; n += 4);
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("addLayer", function() {
				return { add: function(e, t, n, r, i, a, o, s) {
					var c, l, u, d, f, p, m, h;
					for (o = e.data, c = t.data, i ||= 0, a ||= 0, r ||= 1, s ||= "RGB", /[RGB]+/.test(s) || (s = "RGB"), u = s.replace("R", "0").replace("G", "1").replace("B", "2"), s = e.width, d = c.length, t = t.width, u = [
						-1 < u.indexOf("0"),
						-1 < u.indexOf("1"),
						-1 < u.indexOf("2")
					], m = 0, h = o.length; h > m; m += 4) if (f = m / 4, p = f / s | 0, f %= s, p -= a, f -= i, p = p * t + f, p *= 4, p >= 0 && d - 4 > p && t > f && f >= 0) for (f = 0; 3 > f && c[p + 3] != 0; f++) switch (o[m + 3] = c[p + 3], n) {
						case "颜色减淡":
							u[f] && (l = o[m + f] + o[m + f] * c[p + f] / (255 - c[p + f]), o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "变暗":
							u[f] && (l = o[m + f] < c[p + f] ? o[m + f] : c[p + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "变亮":
							u[f] && (l = o[m + f] > c[p + f] ? o[m + f] : c[p + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "正片叠底":
							u[f] && (l = o[m + f] * c[p + f] / 255 | 0, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "滤色":
							u[f] && (l = 255 - (255 - o[m + f]) * (255 - c[p + f]) / 255 | 0, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "叠加":
							u[f] && (l = 127.5 >= o[m + f] ? o[m + f] * c[p + f] / 127.5 : 255 - (255 - o[m + f]) * (255 - c[p + f]) / 127.5, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "强光":
							u[f] && (l = 127.5 >= c[p + f] ? o[m + f] * c[p + f] / 127.5 : o[m + f] + (255 - o[m + f]) * (c[p + f] - 127.5) / 127.5, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "差值":
							u[f] && (l = o[m + f] > c[p + f] ? o[m + f] - c[p + f] : c[p + f] - o[m + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "排除":
							u[f] && (l = o[m + f] + c[p + f] - o[m + f] * c[p + f] / 127.5, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "点光":
							u[f] && (l = o[m + f] < 2 * c[p + f] - 255 ? 2 * c[p + f] - 255 : o[m + f] < 2 * c[p + f] ? o[m + f] : 2 * c[p + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "颜色加深":
							u[f] && (l = 255 - 255 * (255 - o[m + f]) / c[p + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "线性加深":
							u[f] && (l = o[m + f] + c[p + f], l = l > 255 ? l - 255 : 0, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "线性减淡":
							u[f] && (l = o[m + f] + c[p + f], l = l > 255 ? 255 : l, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "柔光":
							u[f] && (l = 127.5 > c[p + f] ? ((2 * c[p + f] - 255) * (255 - o[m + f]) / 65025 + 1) * o[m + f] : (2 * c[p + f] - 255) * (Math.sqrt(o[m + f] / 255) - o[m + f] / 255) + o[m + f], o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "亮光":
							u[f] && (l = 127.5 > c[p + f] ? 255 * (1 - (255 - o[m + f]) / (2 * c[p + f])) : o[m + f] / (2 * (1 - c[p + f] / 255)), o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "线性光":
							u[f] && (l = o[m + f] + 2 * c[p + f] - 255, l = l > 255 ? 255 : l, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						case "实色混合":
							u[f] && (l = c[p + f] < 255 - o[m + f] ? 0 : 255, o[m + f] = (1 - r) * o[m + f] + r * l);
							break;
						default: u[f] && (l = c[p + f], o[m + f] = (1 - r) * o[m + f] + r * l);
					}
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("brightness", function() {
				return { process: function(e, t) {
					for (var n = e.data, r = t[0] / 50, i = Math.tan((45 + 44 * ((t[1] || 0) / 50)) * Math.PI / 180), a = 0, o = n.length, s; o > a; a += 4) for (s = 0; 3 > s; s++) n[a + s] = (n[a + s] - 127.5 * (1 - r)) * i + 127.5 * (1 + r);
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("applyMatrix", function(e) {
				return { process: function(t) {
					for (var n = t.data, r = t.width, i = new e.lib.dorsyMath.Matrix([
						-2,
						-4,
						-4,
						-4,
						-2,
						-4,
						0,
						8,
						0,
						-4,
						-4,
						8,
						24,
						8,
						-4,
						-4,
						0,
						8,
						0,
						-4,
						-2,
						-4,
						-4,
						-4,
						-2
					], 25, 1), a = [], o = 0, s = n.length, c, l, u, d, f, p, m, h; s > o; o += 4) if (c = o / 4, l = parseInt(c / r), u = c % r, l != 0 && u != 0) {
						for (d = [
							[],
							[],
							[]
						], f = -2; 3 > f; f++) for (p = l + f, m = -2; 3 > m; m++) for (h = 4 * (p * r + (u + m)), c = 0; 3 > c; c++) d[c].push(n[h + c]);
						for (l = new e.lib.dorsyMath.Matrix(d, 3, 25).mutiply(i), c = 0; 3 > c; c++) a[o + c] = l.data[c];
						a[o + 4] = n[o + 4];
					}
					for (o = 0, s = n.length; s > o; o++) n[o] = a[o] || n[o];
					return t;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("config", function() {
				var e = {
					灰度处理: "toGray",
					反色: "toReverse",
					灰度阈值: "toThresh",
					高斯模糊: "gaussBlur",
					亮度: "brightness",
					浮雕效果: "embossment",
					查找边缘: "borderline",
					"色相/饱和度调节": "setHSI",
					马赛克: "mosaic",
					油画: "oilPainting",
					腐蚀: "corrode",
					锐化: "sharp",
					添加杂色: "noise",
					曲线: "curve",
					暗角: "darkCorner",
					喷点: "dotted"
				}, t = {
					美肤: "softenFace",
					素描: "sketch",
					自然增强: "softEnhancement",
					紫调: "purpleStyle",
					柔焦: "soften",
					复古: "vintage",
					黑白: "gray",
					仿lomo: "lomo",
					亮白增强: "strongEnhancement",
					灰白: "strongGray",
					灰色: "lightGray",
					暖秋: "warmAutumn",
					木雕: "carveStyle",
					粗糙: "rough"
				};
				return {
					getModuleName: function(t) {
						return e[t] || t;
					},
					getEasyFun: function(e) {
						return t[e] || e;
					}
				};
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("corrode", function() {
				return { process: function(e, t) {
					for (var n = parseInt(t[0]) || 3, r = e.data, i = e.width, a = e.height, o = 0, s, c, l, u; i > o; o++) for (s = 0; a > s; s++) for (c = (2 * Math.random() * n | 0) - n, l = (2 * Math.random() * n | 0) - n, u = s * i + o, c = (s + c) * i + o + l, l = 0; 3 > l; l++) r[4 * u + l] = r[4 * c + l];
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("curve", function(e) {
				return { process: function(t, n) {
					for (var r = e.lib.dorsyMath.lagrange(n[0], n[1]), i = t.data, a = t.width, o = t.height, s = 0, c, l, u; a > s; s++) for (c = 0; o > c; c++) for (l = c * a + s, u = 0; 3 > u; u++) i[4 * l + u] = r(i[4 * l + u]);
					return t;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("darkCorner", function(e) {
				return { process: function(t, n) {
					var r = parseInt(n[0]) || 3, i = n[1] || 30, a = t.data, o = t.width, s = t.height, c = 2 * o / 3, l = s / 2, u = e.lib.dorsyMath.distance([c, l]), d, f, p, m, h, g;
					for (r = u * (1 - r / 10), d = 0; o > d; d++) for (f = 0; s > f; f++) for (p = f * o + d, m = 0; 3 > m; m++) h = a[4 * p + m], g = (e.lib.dorsyMath.distance([d, f], [c, l]) - r) / (u - r), 0 > g && (g = 0), h = (0 * (1 - g) ** 3 + .06 * g * (1 - g) ** 2 + 3 * .3 * g * g * (1 - g) + g ** 3) * h * i / 255, a[4 * p + m] -= h;
					return t;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("dorsyMath", function(e) {
				var t = {
					FFT1: function(e) {
						function n() {
							var o, s, c, l, u, d, f, p, m, h, g;
							for (i++, o = r / 2 ** i, s = r / o, c = 0; o > c; c++) for (l = c * s, u = (c + 1) * s - 1, d = i, f = 2 ** (d - 1), p = 0; u - f >= l; l++) m = l + f, h = p * r / 2 ** d, g = h + r / 4, e[l] instanceof t.C || (e[l] = new t.C(e[l])), e[m] instanceof t.C || (e[m] = new t.C(e[m])), h = e[l].plus(e[m].mutiply(a[h])), g = e[l].plus(e[m].mutiply(a[g])), e[l] = h, e[m] = g, p++;
							o > 1 && n();
						}
						for (var r = e.length, i = 0, a = [], o = 0; r > o; o++) a[o] = this.exp(-2 * Math.PI * o / r);
						return n(), e;
					},
					DFT: function() {},
					Matrix: function(e, t, n) {
						var r, i, a = [];
						if (t) {
							if (isNaN(t) ? (r = /(\d+)\*/.exec(t)[1], t = /\*(\d+)/.exec(t)[1]) : (r = t, t = n), e[0] && e[0][0]) for (n = 0; r > n; n++) for (a[n] = [], i = 0; t > i; i++) a[n][i] = e[n][i] || 0;
							else for (n = 0; r > n; n++) for (a[n] = [], i = 0; t > i; i++) a[n][i] = e[n * t + i] || 0;
							this.m = r, this.n = t;
						} else this.m = e.length, this.n = e[0].length;
						this.data = a;
					},
					C: function(e, t) {
						this.r = e || 0, this.i = t || 0;
					},
					exp: function(e, n) {
						e ||= 0, n ||= 1;
						var r = new t.C();
						return r.r = n * Math.cos(e), r.i = n * Math.sin(e), r;
					},
					lagrange: function(e, t) {
						var n = e.length;
						return function(r) {
							for (var i = 0, a = 0, o, s, c; n > a; a++) {
								for (o = 1, s = 1, c = 0; n > c; c++) c != a && (o *= e[a] - e[c], s *= r - e[c]);
								i += t[a] * (s / o);
							}
							return i;
						};
					},
					applyMatrix: function(n, r, i) {
						var a, o, s, c, l, u, d, f, p, m, h, g, _, v, y;
						for (i ||= 0, a = n.data, o = n.width, s = r.length, r = new t.Matrix(r, s, 1), c = [], l = -(Math.sqrt(s) - 1) / 2, u = 0, d = a.length; d > u; u += 4) if (f = u / 4, p = f / o | 0, m = f % o, p != 0 && m != 0) {
							for (h = [
								[],
								[],
								[]
							], g = l; -l >= g; g++) for (_ = p + g, v = l; -l >= v; v++) for (y = 4 * (_ * o + (m + v)), f = 0; 3 > f; f++) h[f].push(a[y + f]);
							for (p = new e.lib.dorsyMath.Matrix(h, 3, s).mutiply(r), f = 0; 3 > f; f++) c[u + f] = p.data[f];
							c[u + 4] = a[u + 4];
						}
						for (u = 0, d = a.length; d > u; u++) c[u] && (a[u] = c[u] < i ? c[u] : a[u]);
						return n;
					},
					RGBToHSI: function(e, t, n) {
						var r = (e - t + e - n) / 2 / Math.sqrt((e - t) * (e - t) + (e - n) * (t - n)) || 0, r = Math.acos(r), r = n > t ? 2 * Math.PI - r : r, i = 1 - 3 * Math.min(e, t, n) / (e + t + n);
						return r > 2 * Math.PI && (r = 2 * Math.PI), 0 > r && (r = 0), {
							H: r,
							S: i,
							I: (e + t + n) / 3
						};
					},
					HSIToRGB: function(e, t, n) {
						if (0 > e ? (e %= 2 * Math.PI, e += 2 * Math.PI) : e %= 2 * Math.PI, e <= 2 * Math.PI / 3) var r = n * (1 - t), i = n * (1 + t * Math.cos(e) / Math.cos(Math.PI / 3 - e)), a = 3 * n - (i + r);
						else e <= 4 * Math.PI / 3 ? (e -= 2 * Math.PI / 3, i = n * (1 - t), a = n * (1 + t * Math.cos(e) / Math.cos(Math.PI / 3 - e)), r = 3 * n - (a + i)) : (e -= 4 * Math.PI / 3, a = n * (1 - t), r = n * (1 + t * Math.cos(e) / Math.cos(Math.PI / 3 - e)), i = 3 * n - (a + r));
						return {
							R: i,
							G: a,
							B: r
						};
					},
					applyInHSI: function(e, t) {
						for (var n = e.data, r = 0, i = n.length, a; i > r; r += 4) a = this.RGBToHSI(n[r], n[r + 1], n[r + 2]), t(a), 1 < a.S && (a.S = 1), 0 > a.S && (a.S = 0), a = this.HSIToRGB(a.H, a.S, a.I), n[r] = a.R, n[r + 1] = a.G, n[r + 2] = a.B;
					},
					applyInCoordinate: function() {},
					distance: function(e, n) {
						return n ||= [0, 0], e = new t.C(e[0], e[1]), n = new t.C(n[0], n[1]), e.minus(n).distance();
					},
					xyToIFun: function(e) {
						return function(t, n, r) {
							return 4 * (n * e + t) + (r || 0);
						};
					},
					xyCal: function(e, t, n, r, i) {
						for (var a = this.xyToIFun(e.width), o = 0, s; 3 > o; o++) s = a(t, n, o), e[s] = r(e[s]);
						i && (e[s + 1] = i(e[s + 1]));
					}
				};
				return t.Matrix.prototype = {
					plus: function(e) {
						var n, r, i;
						if (this.m != e.m || this.n != e.n) throw Error("矩阵加法行列不匹配");
						for (n = new t.Matrix([], this.m, this.n), r = 0; r < this.m; r++) for (i = 0; i < this.n; i++) n.data[r][i] = this.data[r][i] + e.data[r][i];
						return n;
					},
					minus: function(e) {
						var n, r, i;
						if (this.m != e.m || this.n != e.n) throw Error("矩阵减法法行列不匹配");
						for (n = new t.Matrix([], this.m, this.n), r = 0; r < this.m; r++) for (i = 0; i < this.n; i++) n.data[r][i] = this.data[r][i] - e.data[r][i];
						return n;
					},
					mutiply: function(e) {
						var n, r, i, a, o;
						if (this.n != e.m) throw Error("矩阵乘法行列不匹配");
						for (n = new t.Matrix([], this.m, e.n), r = 0; r < this.m; r++) for (i = 0; i < e.n; i++) {
							for (a = 0, o = 0; o < this.n; o++) a += this.data[r][o] * e.data[o][i];
							n.data[r][i] = a;
						}
						return n;
					}
				}, t.C.prototype = {
					plus: function(e) {
						var n = new t.C();
						return n.r = this.r + e.r, n.i = this.i + e.i, n;
					},
					minus: function(e) {
						var n = new t.C();
						return n.r = this.r - e.r, n.i = this.i - e.i, n;
					},
					mutiply: function(e) {
						var n = new t.C();
						return n.r = this.r * e.r - this.i * e.i, n.i = this.r * e.i + this.i * e.r, n;
					},
					divide: function(e) {
						var n = new t.C(), r = e.mutiply(e.conjugated());
						return e = this.mutiply(e.conjugated()), n.r = e.r / r.r, n.i = e.i / r.r, n;
					},
					conjugated: function() {
						return new t.C(this.r, -this.i);
					},
					distance: function() {
						return Math.sqrt(this.r * this.r + this.i * this.i);
					}
				}, t;
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("dotted", function(e) {
				return { process: function(t, n) {
					var r = parseInt(n[0]) || 1, i = parseInt(n[1]) || 1, a = t.data, o = t.width, s = t.height, c = 2 * r + 1, l = [], u = i * i, d, f, p, m, h, g;
					for (i = -r; r > i; i++) for (d = -r; r > d; d++) i * i + d * d > u && l.push([i, d]);
					for (r = e.lib.dorsyMath.xyToIFun(o), i = 0, o = parseInt(o / c); o > i; i++) for (d = 0, u = parseInt(s / c); u > d; d++) for (f = parseInt((i + .5) * c), p = parseInt((d + .5) * c), m = 0; m < l.length; m++) h = f + l[m][0], g = p + l[m][1], a[r(h, g, 3)] = 225, a[r(h, g, 2)] = 225, a[r(h, g, 0)] = 225, a[r(h, g, 1)] = 225;
					return t;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("easy", function() {
				return { getFun: function(t) {
					return {
						softenFace: function() {
							return this.clone().add(this.act("高斯模糊", 10), "滤色").act("亮度", -10, 5);
						},
						sketch: function() {
							var e = this.act("灰度处理").clone();
							return this.add(e.act("反色").act("高斯模糊", 8), "颜色减淡").act("锐化", 1);
						},
						softEnhancement: function() {
							return this.act("曲线", [
								0,
								190,
								255
							], [
								0,
								229,
								255
							]);
						},
						purpleStyle: function() {
							var e = this.clone();
							return this.add(e.act("高斯模糊", 3), "正片叠底", "RG");
						},
						soften: function() {
							var e = this.clone();
							return this.add(e.act("高斯模糊", 6), "变暗");
						},
						vintage: function() {
							return this.act("灰度处理").add(ShearPhoto[e](this.canvas.width, this.canvas.height, "#808080").act("添加杂色").act("高斯模糊", 4).act("色相/饱和度调节", 32, 19, 0, !0), "叠加");
						},
						gray: function() {
							return this.act("灰度处理");
						},
						lomo: function() {
							return this.clone().add(this.clone(), "滤色").add(this.clone(), "柔光").add(this.clone().act("反色"), "正常", "20%", "B").act("暗角", 6, 200);
						},
						strongEnhancement: function() {
							return this.clone().add(this.clone().act("曲线", [
								0,
								50,
								255
							], [
								0,
								234,
								255
							]), "柔光");
						},
						strongGray: function() {
							return this.act("灰度处理").act("曲线", [
								0,
								61,
								69,
								212,
								255
							], [
								0,
								111,
								176,
								237,
								255
							]);
						},
						lightGray: function() {
							return this.act("灰度处理").act("曲线", [
								0,
								60,
								142,
								194,
								255
							], [
								0,
								194,
								240,
								247,
								255
							]);
						},
						warmAutumn: function() {
							var e = this.clone().act("色相/饱和度调节", 36, 47, 8, !0).act("暗角", 6, 150);
							return this.add(e, "叠加");
						},
						carveStyle: function() {
							var e = this.clone().act("马赛克").act("查找边缘").act("浮雕效果");
							return this.add(e, "线性光");
						},
						rough: function() {
							return this.add(ShearPhoto[e](this.canvas.width, this.canvas.height, "#000").act("喷点").act("反色").act("浮雕效果"), "叠加");
						}
					}[t];
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("embossment", function() {
				return { process: function(e) {
					for (var t = e.data, n = e.width, r = [], i = 0, a = t.length, o, s, c, l; a > i; i += 4) if (o = i / 4, s = o / n | 0, c = o % n, o = 4 * ((s - 1) * n + (c - 1)), l = 4 * (s + 1) * n + 4 * (c + 1), s != 0 && c != 0) {
						for (s = 0; 3 > s; s++) r[i + s] = t[o + s] - t[l + s] + 127.5;
						r[i + 4] = t[i + 4];
					}
					for (i = 0, a = t.length; a > i; i++) t[i] = r[i] || t[i];
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("gaussBlur", function() {
				return { process: function(e, t, n) {
					var r, i, a, o, s, c, l = e.data, u = e.width, d = e.height, f = [], p = 0;
					for (t = Math.floor(t) || 3, n ||= t / 3, r = 1 / (Math.sqrt(2 * Math.PI) * n), o = -1 / (2 * n * n), s = 0, n = -t; t >= n; n++, s++) a = r * Math.exp(o * n * n), f[s] = a, p += a;
					for (s = 0, n = f.length; n > s; s++) f[s] /= p;
					for (r = 0; d > r; r++) for (n = 0; u > n; n++) {
						for (p = i = a = o = 0, c = -t; t >= c; c++) s = n + c, s >= 0 && u > s && (s = 4 * (r * u + s), i += l[s] * f[c + t], a += l[s + 1] * f[c + t], o += l[s + 2] * f[c + t], p += f[c + t]);
						s = 4 * (r * u + n), l[s] = i / p, l[s + 1] = a / p, l[s + 2] = o / p;
					}
					for (n = 0; u > n; n++) for (r = 0; d > r; r++) {
						for (p = i = a = o = 0, c = -t; t >= c; c++) s = r + c, s >= 0 && d > s && (s = 4 * (s * u + n), i += l[s] * f[c + t], a += l[s + 1] * f[c + t], o += l[s + 2] * f[c + t], p += f[c + t]);
						s = 4 * (r * u + n), l[s] = i / p, l[s + 1] = a / p, l[s + 2] = o / p;
					}
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("borderline", function(e) {
				return { process: function(t) {
					return e.lib.dorsyMath.applyMatrix(t, [
						0,
						1,
						0,
						1,
						-4,
						1,
						0,
						1,
						0
					], 250);
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("mosaic", function() {
				return { process: function(e, t) {
					var n = parseInt(t[0]) || 3, r = e.data, i = e.width, a = e.height, o, s, c, l, u, d, f, p, m;
					for (n = 2 * n + 1, o = 0, s = parseInt(i / n); s > o; o++) for (c = 0, l = parseInt(a / n); l > c; c++) {
						for (u = [], d = [
							0,
							0,
							0
						], f = 0; n > f; f++) for (p = 0; n > p; p++) m = (c * n + f) * i + o * n + p, d[0] += r[4 * m], d[1] += r[4 * m + 1], d[2] += r[4 * m + 2];
						for (u[0] = d[0] / (n * n), u[1] = d[1] / (n * n), u[2] = d[2] / (n * n), f = 0; n > f; f++) for (p = 0; n > p; p++) m = (c * n + f) * i + o * n + p, r[4 * m] = u[0], r[4 * m + 1] = u[1], r[4 * m + 2] = u[2];
					}
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("noise", function() {
				return { process: function(e, t) {
					for (var n = parseInt(t[0]) || 100, r = e.data, i = e.width, a = e.height, o = 0, s, c, l, u; i > o; o++) for (s = 0; a > s; s++) for (c = s * i + o, l = 0; 3 > l; l++) u = parseInt(2 * Math.random() * n) - n, r[4 * c + l] += u;
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("oilPainting", function() {
				return { process: function(e, t) {
					for (var n = parseInt(t[0]) || 16, r = e.data, i = e.width, a = e.height, o = 0, s, c, l, u; i > o; o++) for (s = 0; a > s; s++) {
						for (c = s * i + o, l = 0, u = 0; 3 > u; u++) l += r[4 * c + u];
						for (l /= 3, l = parseInt(l / n) * n, u = 0; 3 > u; u++) r[4 * c + u] = l;
					}
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("setHSI", function(e) {
				return { process: function(t, n) {
					return n[0] = n[0] / 180 * Math.PI, n[1] = n[1] / 100 || 0, n[2] = 255 * (n[2] / 100) || 0, n[3] = n[3] || !1, e.lib.dorsyMath.applyInHSI(t, function(e) {
						n[3] ? (e.H = n[0], e.S = n[1]) : (e.H += n[0], e.S += n[1]), e.I += n[2];
					}), t;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("sharp", function() {
				return { process: function(e, t) {
					for (var n = t[0] || .6, r = e.data, i = e.width, a = 0, o = r.length, s, c, l, u; o > a; a += 4) if (s = a / 4, c = s / i | 0, l = s % i, c != 0 && l != 0) for (u = 4 * ((c - 1) * i + (l - 1)), c = 4 * ((c - 1) * i + l), s = 4 * (s - 1), l = 0; 3 > l; l++) r[a + l] += (r[a + l] - (r[c + l] + r[s + l] + r[u + l]) / 3) * n;
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("toGray", function() {
				return { process: function(e) {
					for (var t = e.data, n = 0, r = t.length, i; r > n; n += 4) i = (t[n] + t[n + 1] + t[n + 2]) / 3 | 0, t[n + 2] = t[n + 1] = t[n] = i;
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("toReverse", function() {
				return { process: function(e) {
					for (var t = e.data, n = 0, r = t.length; r > n; n += 4) t[n] = 255 - t[n], t[n + 1] = 255 - t[n + 1], t[n + 2] = 255 - t[n + 2];
					return e;
				} };
			});
		}("psLib"), function(e) {
			ShearPhoto[e].module("toThresh", function(e) {
				return { process: function(t, n) {
					var r, i, a;
					for (t = e.lib.toGray.process(t), r = t.data, n = n[0] || 128, i = 0, a = r.length; a > i; i++) (i + 1) % 4 && (r[i] = r[i] > n ? 255 : 0);
					return t;
				} };
			});
		}("psLib");
	} catch {}
})();

//# sourceMappingURL=alloyimage-g5niIzKe.js.map