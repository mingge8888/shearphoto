// src/core/ShearPhoto.js
(function(e) {
	var t = 0;
	function n(e) {
		var t = {}, n;
		for (n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[n] = e[n]);
		return t;
	}
	function r(e, t) {
		return t = String(t || ""), /^(https?:)?\/\//i.test(t) || t.charAt(0) === "/" || /^(data|blob):/i.test(t) ? t : e + t;
	}
	function i(t) {
		var n = t, r = 0;
		if (typeof n == "string" ? n = document.getElementById(n) : n && n.jquery && (n = n[0]), n && n.clientWidth) {
			r = n.clientWidth;
			var i = e.getComputedStyle ? e.getComputedStyle(n, null) : null;
			i && (r -= (parseFloat(i.paddingLeft) || 0) + (parseFloat(i.paddingRight) || 0));
		}
		return r ||= (document.documentElement.clientWidth || e.innerWidth || 0) - 32, Math.max(0, r);
	}
	function a(e, t) {
		return !!e && typeof e.className == "string" && (" " + e.className + " ").indexOf(" " + t + " ") > -1;
	}
	function o(e, t) {
		e && typeof e.className == "string" && !a(e, t) && (e.className = e.className ? e.className + " " + t : t);
	}
	function s(e, t) {
		a(e, t) && (e.className = (" " + e.className + " ").replace(" " + t + " ", " ").replace(/^\s+|\s+$/g, ""));
	}
	function c(t, n) {
		var r = t.mobileBreakpoint > 0 ? t.mobileBreakpoint : 760, i = document.documentElement.clientWidth || e.innerWidth || 0, a;
		return t.mobile !== !1 && (a = n > 0 && i > 0 ? Math.min(n, i) : n || i, a > 0 && a <= r);
	}
	function l(t) {
		var n = t.Effects;
		return t.HTML5Effects === !1 || !n || !n.ownerDocument ? !1 : e.getComputedStyle(n, null).display !== "none";
	}
	function u(e, t, n) {
		n === null ? e.style.getPropertyValue(t) && e.style.removeProperty(t) : e.style.getPropertyValue(t) !== n && e.style.setProperty(t, n);
	}
	function d(e, t) {
		var n;
		e && t && (e.mobileUI ? (n = (l(e) ? 104 : 0) + (parseFloat(e.scopeWidth) || 0), n > 0 && u(t, "--sp-mobile-row-width", Math.round(n) + "px")) : u(t, "--sp-mobile-row-width", null));
	}
	function f(e, t) {
		if (e && t) {
			var n = parseFloat(e.mobileScopeWidth) || 0, r = parseFloat(e.mobileEffectsHeight) || 0;
			e.mobileUI ? (u(t, "--sp-mobile-select-width", n > 0 ? Math.round(n) + "px" : null), u(t, "--sp-mobile-select-height", r > 0 ? Math.round(r) + "px" : null)) : (u(t, "--sp-mobile-select-width", null), u(t, "--sp-mobile-select-height", null));
		}
	}
	function p(e) {
		var t = 0, n = e.preview, r;
		if (e.HTML5Effects !== !1 && (t += 125), Object.prototype.toString.call(n) === "[object Array]") for (t += 8, r = 0; r < n.length; r++) t += (parseFloat(n[r]) || 0) + 20;
		else e.HTML5Effects !== !1 && (t += 8);
		return t + 4;
	}
	function m(e, t) {
		var n = NaN, r = NaN, a = 0, o, s = t || 0;
		t = s, typeof e.scopeWidth == "string" && e.scopeWidth.indexOf("%") > -1 ? (t = s || i(e.container), n = t * (parseFloat(e.scopeWidth) || 0) / 100) : e.scopeWidth !== void 0 && e.scopeWidth !== null && e.scopeWidth !== "" && (n = parseFloat(e.scopeWidth)), !isNaN(n) && n > 0 && (t ||= i(e.container), c(e, t) || (o = t - p(e), o > 0 && o < n && (a = o / n, n = o)), e.scopeWidth = Math.max(140, Math.round(n))), typeof e.scopeHeight == "string" && e.scopeHeight.indexOf("%") > -1 ? r = e.scopeWidth * (parseFloat(e.scopeHeight) || 0) / 100 : e.scopeHeight !== void 0 && e.scopeHeight !== null && e.scopeHeight !== "" && (r = parseFloat(e.scopeHeight)), !isNaN(r) && r > 0 && (!e._spHeightExplicit && a > 0 && (r *= a), e.scopeHeight = Math.round(r));
	}
	function h(e, t) {
		var n, r, a;
		if (t ||= i(e.container), !c(e, t)) return !1;
		if (n = Math.max(1, t - (l(e) ? 104 : 0)), e.mobileScopeWidth > 0 && n > e.mobileScopeWidth && (n = e.mobileScopeWidth), n = Math.round(n), n !== e.scopeWidth && (r = e.scopeHeight / e.scopeWidth, e.scopeWidth = n, e.scopeHeight = Math.max(1, Math.round(n * r))), Object.prototype.toString.call(e.preview) === "[object Array]") for (e.preview = e.preview.slice(0), a = 0; a < e.preview.length; a++) e.preview[a] > e.scopeWidth - 20 && (e.preview[a] = e.scopeWidth - 20);
		return !0;
	}
	e.ShearPhoto = function() {
		this.transform = this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = !1, this.pinchActive = !1, this.pinchState = !1, this.DivDownEVe = {}, this._events = {}, this.uid = ++t, this.idPrefix = "shearphoto" + this.uid + "_" + Math.random().toString(36).slice(2, 7) + "_", this.transformFun(), this.selectionempty = function() {
			e.getSelection().removeAllRanges();
		}, this.MyAjax = new e.ShearPhoto.MyAjax(), this.HTML5 = n(e.ShearPhoto.prototype.HTML5), this.HTML5.canvas = !1, this.HTML5.Images = !1, this.HTML5.ImagesType = "image/jpeg", this.HTML5.HTML5MAX = !1, this.HTML5.lock = !1, this.HTML5.PhotoHTML5True = !1, this.HTML5.BOLBID = !1, this.HTML5.Aclick = !1, this.HTML5.artwork = !1, this.HTML5.effectCache = {}, this.HTML5.effectToken = 0, this.preview = n(e.ShearPhoto.prototype.preview), this.preview.isW = [], this.preview.isH = [], this.preview.dom = !1, this.preview.domWidth = 0, this.preview.domimg = !1, this.preview.WH = [], this.preview.parentNodes = !1, this.preview.arg = !1, this.preview.EffTrue = !1;
	}, e.ShearPhoto.defaults = {
		relativeUrl: "",
		traverse: !0,
		translate3d: !1,
		mobile: !0,
		mobileBreakpoint: 760,
		mobileScopeWidth: 500,
		mobileEffectsHeight: 500,
		mobilePreview: !1,
		HTML5MAX: 800,
		HTML5Quality: 1,
		HTML5FilesSize: 50,
		HTML5Effects: !0,
		selectImage: !0,
		camera: !0,
		HTML5ZIP: [800, 1],
		preview: [150],
		scopeWidth: 500,
		scopeHeight: 500,
		proportional: [
			1,
			130,
			130
		],
		Min: 50,
		Max: 500,
		backgroundColor: "#000",
		backgroundOpacity: .6,
		Border: 0,
		BorderStyle: "solid",
		BorderColor: "#09F",
		album: !1,
		uploadUrl: "",
		extraParams: !1,
		beforeSubmit: !1,
		complete: !1
	}, e.ShearPhoto.prototype = {
		transformFun: function() {
			for (var e = document.body.style, t = [
				"MsTransform",
				"MozTransform",
				"WebkitTransform",
				"msTransform",
				"OTransform",
				"transform"
			], n = 0; n < t.length; n++) if (t[n] in e) {
				this.transform = t[n];
				break;
			}
		},
		HTML5: {
			Reg: /* @__PURE__ */ RegExp("translate3d\\((.*?)\\)", "i"),
			HTML5LT: function(e) {
				e ? (this.getLT = function(t) {
					var n = this.Reg.exec(t.style[e]);
					return n ? n[1].split(",", 2) : [0, 0];
				}, this.setLT = function(t, n, r) {
					var i = t.style, a = !0, o = i[e], s = "translate3d(" + n + "," + r + ",0)", c = o.replace(this.Reg, function(e) {
						return a = !1, s;
					});
					i[e] = a ? o + " " + s : c;
				}, this.setL = function(t, n) {
					var r = t.style, i = !0, a = r[e], o = a.replace(this.Reg, function(e, t) {
						i = !1;
						var r = t.split(",", 2)[1];
						return "translate3d(" + n + "," + r + ",0)";
					});
					r[e] = i ? a + " translate3d(" + n + ",0,0)" : o;
				}, this.setT = function(t, n) {
					var r = t.style, i = !0, a = r[e], o = a.replace(this.Reg, function(e, t) {
						return i = !1, "translate3d(" + t.split(",", 2)[0] + "," + n + ",0)";
					});
					r[e] = i ? a + " translate3d(0," + n + ",0)" : o;
				}) : (this.getLT = function(e) {
					var t = e.style;
					return [t.left || 0, t.top || 0];
				}, this.setLT = function(e, t, n) {
					var r = e.style;
					r.left = t, r.top = n;
				}, this.setL = function(e, t) {
					e.style.left = t;
				}, this.setT = function(e, t) {
					e.style.top = t;
				});
			},
			URL: e.URL || e.webkitURL || e.mozURL || e.msURL || !1,
			canvas: !1,
			Images: !1,
			ImagesType: "image/jpeg",
			HTML5MAX: !1,
			HandleRotation: function(e, t, n, r, i, a, o, s) {
				var c = e.ImgOHeight, l = e.ImgOWidth, u, d, f, p, m, h = [Math.ceil(l * a), Math.ceil(c * a)];
				switch (t) {
					case 90:
						u = h[1], d = h[0], f = 0, p = d;
						break;
					case 180:
						u = h[0], d = h[1], f = u, p = d;
						break;
					case 270: u = h[1], d = h[0], f = u, p = 0;
				}
				r.width = u, r.height = d, i.translate(f, p), i.rotate((360 - t) * Math.PI / 180), i.drawImage(e.arg.ImgMain, 0, 0, l, c, 0, 0, h[0], h[1]), m = i.getImageData(0, 0, u, d), i.clearRect(0, 0, h[0], h[1]), i.fillStyle = "#FFFFFF", i.fillRect(0, 0, h[0], h[1]), r.width = n.IW = o, r.height = n.IH = s, i.putImageData(m, -n.X * a, -n.Y * a), m = null;
			},
			zipImg: function(e, t, n, r) {
				var i = new Image(), a = this;
				i.onload = function() {
					var e = document.createElement("canvas"), o, s = this.width, c = this.height, l = t ? t[1] : .85, u = function(t) {
						typeof r == "function" && r(t), e.width = e.height = 0, i = null;
					}, d = function() {
						var t = e.toDataURL(n, l);
						a.URL ? (a.BOLBID && a.URL.revokeObjectURL(a.BOLBID), a.BOLBID = a.URL.createObjectURL(a.FormBlob(t)), u(a.BOLBID)) : u(t), t = null;
					};
					if (t) {
						var f = s / c;
						s > t[0] && (s = t[0], c = Math.round(t[0] / f)), c > t[0] && (c = t[0], s = Math.round(t[0] * f), s > t[0] && (s = t[0], c = Math.round(t[0] / f)));
					}
					e.width = s, e.height = c, o = e.getContext("2d"), o.fillStyle = "#FFFFFF", o.fillRect(0, 0, s, c), o.drawImage(i, 0, 0, this.width, this.height, 0, 0, s, c), a.URL && e.toBlob ? e.toBlob(function(e) {
						if (!e) return d();
						a.BOLBID && a.URL.revokeObjectURL(a.BOLBID), a.BOLBID = a.URL.createObjectURL(e), u(a.BOLBID);
					}, n, l) : d();
				}, i.src = e, e = null;
			},
			CtxDrawImage: function(e, t, n, r) {
				var i = t.R, a = r.arg;
				if (this.HTML5MAX) {
					var o = t.IW, s = o, c = t.IH, l = o / c;
					if (o > this.HTML5MAX ? (o = this.HTML5MAX, c = Math.round(o / l), c > this.HTML5MAX && (c = this.HTML5MAX, o = Math.round(c * l))) : c > this.HTML5MAX && (c = this.HTML5MAX, o = Math.round(c * l), o > this.HTML5MAX && (o = this.HTML5MAX, c = Math.round(o / l))), l = o / s, i === 0) {
						var u = r.ImgOWidth - t.X, d = r.ImgOHeight - t.Y, f = u * l, p = d * l;
						n.width = t.IW = o, n.height = t.IH = c, e.fillStyle = "#FFFFFF", e.fillRect(0, 0, f, p), e.drawImage(a.ImgMain, t.X, t.Y, u, d, 0, 0, f, p);
					} else this.HandleRotation(r, i, t, n, e, l, o, c);
				} else i === 0 ? (n.width = t.IW, n.height = t.IH, e.fillStyle = "#FFFFFF", e.fillRect(0, 0, t.IW, t.IH), e.drawImage(a.ImgMain, -t.X, -t.Y)) : this.HandleRotation(r, i, t, n, e, 1, t.IW, t.IH);
			},
			lock: !1,
			PhotoHTML5True: !1,
			SetSrc: function(e, t, n, r) {
				t.src = n.src = e;
				for (var i = 0; i < r[1]; i++) r[0][i].src = e;
				e = null;
			},
			BOLBID: !1,
			Aclick: !1,
			artwork: !1,
			EffectsReturn: function() {
				this.Aclick && (this.Aclick.className = ""), this.Aclick = this.artwork, this.artwork && (this.artwork.className = "Aclick");
			},
			Effects: function(t, n) {
				var r = this.arg.ImgMain, i = this.arg.ImgDom, a = this.preview, o = this;
				return function() {
					if (n.lock) return;
					if (n.Aclick === this) {
						o.pointhandle(1500, 1, "已经是" + t + "效果", 2, "#307ff6", "#fff");
						return;
					}
					var s = this, c = n.effectCache ||= {}, l = c[t], u = n.effectToken, d = o.arg && o.arg.relativeUrl, f = n.Aclick;
					n.lock = !0, n.Aclick && (n.Aclick.className = ""), n.Aclick = s, s.className = "Aclick";
					function p() {
						n.Aclick === s && (s.className = "", n.Aclick = f || n.artwork || !1, n.Aclick && (n.Aclick.className = "Aclick"));
					}
					function m(e) {
						if (!(o._destroyed || u !== n.effectToken)) {
							var s = a.domimg, c = e, l = e && typeof e != "string";
							if (n.URL) n.BOLBID && n.URL.revokeObjectURL(n.BOLBID), n.BOLBID = n.URL.createObjectURL(l ? e : n.FormBlob(e)), c = n.BOLBID;
							else if (l) {
								p(), n.lock = !1, o.pointhandle(3e3, 1, "当前浏览器不支持该特效", 2, "#f00", "#fff");
								return;
							}
							n.SetSrc(c, r, i, s), o.runImgUrl = [
								c,
								!0,
								!0
							], o.pointhandle(1500, 1, t + "效果已应用", 1, "#307ff6", "#fff"), n.PhotoHTML5True = !0, n.lock = !1;
						}
					}
					if (l) m(l);
					else {
						var h = n.Images;
						o.pointhandle(0, 1, "正在应用" + t + "效果…", 2, "#fbeb61", "#3a414c", function() {
							if (!(o._destroyed || u !== n.effectToken)) {
								var r = e.ShearPhoto.effectWorker, i = !1, a = null, s = function(e) {
									o._destroyed || u !== n.effectToken || (p(), n.lock = !1, o.pointhandle(3e3, 1, e && e.code === "EFFECT_TIMEOUT" ? "特效处理超时，请重试" : "特效加载失败", 2, "#f00", "#fff"));
								}, l = function() {
									var r, i, a = function() {
										if (!(o._destroyed || n.Images !== h || u !== n.effectToken)) {
											var r = e.ShearPhoto.psLib(h), i = t === "原图" ? r.save(!1, n.ImagesType) : r.ps(t).save(!1, n.ImagesType);
											c[t] = i, m(i), i = null;
										}
									};
									return typeof Promise == "function" ? (r = e.ShearPhoto.loadEffects, i = r ? r(d) : null, Promise.resolve(i).then(function() {
										return new Promise(function(e) {
											setTimeout(e, 16);
										});
									}).then(a)) : (a(), null);
								};
								if (r && r.supported()) try {
									i = r.apply(h, t, n.ImagesType, .9, d);
								} catch {
									i = !1;
								}
								if (i) i.then(function(e) {
									o._destroyed || n.Images !== h || u !== n.effectToken || (c[t] = e, m(e));
								}, function(e) {
									e && e.code === "EFFECT_TIMEOUT" ? s(e) : l();
								}).then(null, s);
								else try {
									a = l(), a && typeof a.then == "function" && a.then(null, s);
								} catch {
									s();
								}
							}
						});
					}
				};
			},
			BlobRegExp: /* @__PURE__ */ RegExp("^data:.*base64,"),
			FormBlob: function(e) {
				var t, n = !1, r = e.replace(this.BlobRegExp, function() {
					return n = !0, "";
				});
				t = n ? atob(r) : unescape(r);
				for (var i = t.length, a = new Uint8Array(i), o = 0; o < i; o++) a[o] = t.charCodeAt(o);
				return new Blob([a], { type: this.ImagesType });
			},
			IfHTML5: function(e, t, n) {
				try {
					new Blob(["1"], { type: "text/plain" });
				} catch {
					t = !1;
				}
				e && t && (this.canvas = !0, this.HTML5MAX = n);
			},
			CanvasBlob: function(e, t) {
				var n = document.createElement("canvas"), r = n.getContext("2d"), i;
				return this.CtxDrawImage(r, e, n, t), i = this.FormBlob(n.toDataURL(this.ImagesType, t.arg.HTML5Quality)), r.clearRect(0, 0, e.IW, e.IH), n.width = n.height = 0, i;
			},
			CanvasImg: function(e, t, n, r) {
				var i = {
					ShearPhotoIW: 1,
					ShearPhotoIH: 1,
					ShearPhotoFW: 1,
					ShearPhotoFH: 1,
					ShearPhotoP: 1,
					UpFile: 1
				}, a = Object.prototype.toString.call(t) === "[object Object]", o;
				r ||= this.CanvasBlob(e, n);
				var s = new FormData();
				if (s.append("ShearPhotoIW", e.IW), s.append("ShearPhotoIH", e.IH), s.append("ShearPhotoFW", e.FW), s.append("ShearPhotoFH", e.FH), s.append("ShearPhotoP", e.P), a) for (o in t) Object.prototype.hasOwnProperty.call(t, o) && !i[o] && s.append(o, t[o]);
				return s.append("UpFile", r), s;
			}
		},
		_ieexchange_: function() {
			var e = this;
			function t(t, n) {
				var r = [e[t], e[n]];
				e[t] = r[1], e[n] = r[0];
			}
			t("ImgWidth", "ImgHeight");
		},
		SetRote: {
			ROReg: /* @__PURE__ */ RegExp("rotate\\((.*?)\\)", "i"),
			SLReg: /* @__PURE__ */ RegExp("translate\\((.*?)\\)", "i"),
			run: function(e, t, n, r) {
				var i = e.style, a = !0, o = i[t], s = o.replace(this.ROReg, function() {
					return a = !1, n;
				}), c = a ? o + " " + n : s, a = !0, l = c.replace(this.SLReg, function() {
					return a = !1, r;
				}), c = a ? c + " " + r : l;
				return c;
			},
			runSL: function(e, t, n) {
				var r = e.style, i = !0, a = r[t], o = a.replace(this.SLReg, function() {
					return i = !1, n;
				});
				return i ? a + " " + n : o;
			}
		},
		_exchange_: function() {
			var e = this;
			this._ieexchange_();
			var t = this.rotate;
			if (t === 90 || t === 270) {
				var n = {
					90: -1,
					270: 1
				}[t];
				return this.ImgRotateFun = function(t, r) {
					var i = n * Math.round((r - t) * .5) + "px", a = this.arg, o = "translate(" + i + "," + i + ")";
					return a.ImgMain.style[e.transform] = e.SetRote.runSL(a.ImgMain, e.transform, o), a.ImgDom.style[e.transform] = e.SetRote.runSL(a.ImgDom, e.transform, o), [r, t];
				}, function(t, r, i) {
					var a = n * Math.round((e.ImgWidth - e.ImgHeight) * .5), o = "translate(" + a + "px," + a + "px)";
					return t.style[e.transform] = e.SetRote.run(t, e.transform, i, o), r.style[e.transform] = e.SetRote.run(r, e.transform, i, o), a;
				};
			}
			return this.preview.WH = [e.ImgWidth, e.ImgHeight], this.ImgRotateFun = function(e, t) {
				return [e, t];
			}, function(t, n, r) {
				return t.style[e.transform] = e.SetRote.run(t, e.transform, r, "translate(0,0)"), n.style[e.transform] = e.SetRote.run(n, e.transform, r, "translate(0,0)"), 0;
			};
		},
		preview: {
			isW: [],
			isH: [],
			run: function(e, t) {
				var n = this;
				if (Object.prototype.toString.call(e.preview) === "[object Array]") {
					var r = e.preview.length, i = function() {}, a = e.relativeUrl + "images/default.gif";
					if (r > 0) {
						var o = document.createElement("div");
						o.className = "sp-preview", o.style.display = "none", o.style.marginLeft = "8px", e.scope.parentNode.insertBefore(o, e.scope.nextSibling);
						var s = "", c = i, l = !1;
						e.proportional[0] ? l = e.proportional[0] : c = function(e, t, n, r) {
							e[1][n].style.height = Math.round(t[n] / r[0] * r[1]) + "px";
						};
						for (var u = 10, d = 5, f = u + d * 2, p = 0; p < r; p++) this.domWidth += e.preview[p] + f, s += "<a href=\"javascript:;\" style=\"width:" + e.preview[p] + "px;height:" + (l ? Math.round(e.preview[p] / l) + "px;" : "auto;") + "margin-right:" + u + "px;background-color: #F5F5F5;border: " + d + "px solid #F5F5F5;\"><img src=\"" + a + "\"/></a>";
						this.dom = o, this.dom.innerHTML = s, this.dom.parentNode.style.width = e.scopeWidth + 2 + "px";
						var m = [this.dom.getElementsByTagName("img"), this.dom.getElementsByTagName("a")], h = function(e, t) {
							e.src = t;
						}, g = function(e, r, i, a) {
							var o = Math.round(r[0] * i), s = Math.round(r[1] * i), c = !1;
							if (n.isW[a] === o || (e.style.width = o + "px", n.isW[a] = o, c = !0), n.isH[a] === s || (e.style.height = s + "px", n.isH[a] = s, c = !0), c && t.rotate > 10 && t.rotate !== 180) {
								var l = (n.isW[a] - n.isH[a]) / (t.rotate === 270 ? -2 : 2) + "px";
								e.style[t.transform] = t.SetRote.runSL(e, t.transform, "translate(" + l + "," + l + ")");
							}
						}, _ = function(e, n, r, i) {
							if (t.transform) {
								var a = r[1] * i + "px";
								e.style[n] = t.SetRote.run(e, n, r[0], "translate(" + a + "," + a + ")");
							} else e.style[n] = r;
						}, v, y, b, x = m[0], S, C, w, T;
						this.domimg = [m[0], r], this.close_ = function() {
							for (var t = 0; t < r; t++) T = x[t], T.src = a, T.style.cssText = "";
							this.dom.style.display = "none", e.Effects && (e.Effects.style.display = "none"), e._spInstance && e._spInstance.syncEffectsLayout(), this.dom.parentNode.style.width = e.scopeWidth + 2 + "px", this.dom.parentNode.parentNode.style.width = e.scopeWidth + 2 + "px";
						}, this.SetPreview = function(t) {
							if (t) {
								for (var n = 0; n < r; n++) m[1][n].style.height = Math.round(e.preview[n] / t) + "px";
								c = i;
							} else c = function(e, t, n, r) {
								e[1][n].style.height = Math.round(t[n] / r[0] * r[1]) + "px";
							};
						}, this.handle = function(t, n, a, o) {
							n && this.open_(o || e, a);
							var s = t.left, l = t.top, u = t.formAllW, d = t.imgUrl, f = t.TF, p = t.styleR, E = t.R, D = t.formAllH, O = t.HTML3D;
							v = typeof d == "boolean" ? i : h, y = f ? g : i, b = typeof E == "boolean" ? i : _, typeof s == "boolean" ? s = i : (C = s + e.Border, w = l + e.Border, s = function(e) {
								O.setLT(T, Math.round(C * e) + "px", Math.round(w * e) + "px");
							});
							for (var k = 0; k < r; k++) T = x[k], S = e.preview[k] / u, s(S), c(m, e.preview, k, [u, D]), v(T, d), y(T, this.WH, S, k), b(T, p, E, S);
						};
					}
				}
			},
			dom: !1,
			domWidth: 0,
			domimg: !1,
			WH: [, ,],
			parentNodes: !1,
			SetPreview: function() {},
			EffTrue: !1,
			handle: function(e, t, n) {
				t && this.open_(n);
			},
			close_: function() {
				this.arg && this.arg.Effects && (this.arg.Effects.style.display = "none"), this.arg && this.arg._spInstance && this.arg._spInstance.syncEffectsLayout(), this.dom && this.arg ? (this.dom.parentNode.style.width = this.arg.scopeWidth + 2 + "px", this.dom.parentNode.parentNode.style.width = this.arg.scopeWidth + 2 + "px") : this.parentNodes && this.arg && (this.parentNodes.style.width = this.arg.scopeWidth + 2 + "px"), this.arg && this.arg.Shearbar && (this.arg.Shearbar.style.width = this.arg.scopeWidth + 2 + "px");
			},
			open_: function(e) {
				var t = 0, n, r, i;
				this.arg = e, this.EffTrue ? (e.Effects.style.display = "block", e.Effects.scrollTop = 0, e.Effects.style.height = e.scopeHeight + "px", t = e.Effects.offsetWidth) : e.Effects &&= (e.Effects.parentNode.removeChild(e.Effects), !1), this.dom ? (this.dom.style.display = "block", n = this.dom.parentNode, r = n.parentNode, i = e.scopeWidth + this.domWidth + 10, n.style.width = i + "px", r.style.width = i + t + 2 + "px", this.parentNodes = r) : e.Effects && (e.Effects.parentNode.style.width = e.scopeWidth + this.domWidth + t + 2 + "px"), e.Shearbar && (e.Shearbar.style.width = t + e.scopeWidth + 2 + "px"), e._spInstance && e._spInstance.syncEffectsLayout();
			}
		},
		Rotate: function(e) {
			var t;
			if (this.saveL = this.formLeft + this.relatL, this.saveT = this.formTop + this.relatT, this.transform) {
				e === "left" ? this.rotate -= 90 : this.rotate += 90, this.rotate = {
					"-90": 270,
					0: 0,
					"-270": 90,
					360: 0,
					180: 180,
					90: 90,
					270: 270,
					"-360": 0,
					"-180": 180
				}[this.rotate] || 0, t = "rotate(" + this.rotate + "deg)";
				var n = this._exchange_();
				this.setinitial(this.arg, !0);
				var r = n(this.arg.ImgMain, this.arg.ImgDom, t);
				this.preview.handle({
					left: this.ImgDomL,
					top: this.ImgDomT,
					formAllW: this.formAllW,
					formAllH: this.formAllH,
					imgUrl: !1,
					styleR: this.transform,
					R: [t, r],
					HTML3D: this.HTML5
				});
			}
		},
		pointhandle: function(e, t, n, r, i, a, o) {
			var s = this.arg.scope.children[0];
			if (s.className === "point" && this.arg.scope.removeChild(s), e === -1) return;
			s = document.createElement("div"), s.className = "point", this.arg.scope.insertBefore(s, this.arg.scope.childNodes[0]);
			var c = this, l = -35, u = this.HTML5;
			function d(t, n, r, i) {
				if (t += i, t > n && 0 < i) u.setT(s, n + "px"), e ? setTimeout(function() {
					d(n, l, r, -1);
				}, e) : typeof o == "function" && o();
				else if (n > t && 0 > i) try {
					c.arg.scope.removeChild(s);
				} catch {}
				else u.setT(s, t + "px"), setTimeout(function() {
					d(t, n, r, i);
				}, r);
			}
			s.style.color = a, s.style.backgroundColor = i, s.innerHTML = "<i></i>" + n;
			var f = s.getElementsByTagName("i")[0];
			switch (r) {
				case 0:
					f.style.backgroundPosition = "-16px 0";
					break;
				case 1:
					f.style.backgroundPosition = "0 0";
					break;
				case 2: f.style.backgroundPosition = "-31px 0";
			}
			d(l, 0, t, 1);
		},
		setinitial: function(e, t) {
			var n = 0, r = 0, i = !e.traverse, a = this.HTML5, o, s, c, l;
			if (this.BoxW > this.ImgWidth) {
				this.relatW = this.ImgWidth, e.relat.style.width = this.ImgWidth + "px";
				var u = Math.round((this.BoxW - this.ImgWidth) * .5);
				o = (this.relatL = u) + "px", s = -u + "px";
			} else e.relat.style.width = this.BoxW + "px", this.relatW = this.BoxW, o = s = this.relatL = 0, i && (n = (this.BoxW - this.ImgWidth) * .5);
			if (this.BoxH > this.ImgHeight) {
				this.relatH = this.ImgHeight, e.relat.style.height = this.ImgHeight + "px";
				var d = Math.round((this.BoxH - this.ImgHeight) * .5);
				this.relatT = d, c = d + "px", l = -d + "px";
			} else this.relatH = this.BoxH, e.relat.style.height = this.BoxH + "px", c = l = this.relatT = 0, i && (r = (this.BoxH - this.ImgHeight) * .5);
			a.setLT(e.relat, o, c), a.setLT(e.black, s, l), this.AmendOffset(), this.MovePhoto(t, n, r, i);
		},
		MovePhoto: function(e, t, n, r) {
			var i = this.arg, a = i.ImgDom, o = i.ImgMain, s, c, l, u, d, f, p, m = this.HTML5;
			if (i.traverse && this.BoxW < this.ImgWidth) {
				var h = this.ImgWidth - this.BoxW;
				s = this.BoxW - this.formAllW, c = s && h / s;
				var g = Math.round(-this.formLeft * c);
				l = g, d = g - this.formLeft - this.Border;
			} else l = t = i.traverse ? 0 : r ? t : this.ImgMainL, d = t - this.formLeft - this.Border;
			if (i.traverse && this.BoxH < this.ImgHeight) {
				var _ = this.ImgHeight - this.BoxH;
				s = this.BoxH - this.formAllH, c = s && _ / s;
				var v = Math.round(-this.formTop * c);
				u = v, f = v - this.formTop - this.Border;
			} else u = n = i.traverse ? 0 : r ? n : this.ImgMainT, f = n - this.formTop - this.Border;
			this.ImgMainT = u, this.ImgMainL = l, this.ImgDomL = d, this.ImgDomT = f, m.setLT(o, l + "px", u + "px"), m.setLT(a, d + "px", f + "px"), this.arg.mobileUI && !this.arg.mobilePreview || this.preview.dom && this.preview.dom.style.display === "none" || (p = this._previewArg ||= {}, p.left = d, p.top = f, p.formAllW = this.formAllW, p.formAllH = this.formAllH, p.imgUrl = !1, p.TF = e, p.styleR = !1, p.R = !1, p.HTML3D = m, this.preview.handle(p));
		},
		AmendOffset: function() {
			var e = this.HTML5, t;
			this.saveL ? (this.formLeft = this.saveL - this.relatL, this.formTop = this.saveT - this.relatT) : (t = e.getLT(this.formParent), typeof this.formLeft == "boolean" && (this.formLeft = parseFloat(t[0])), typeof this.formTop == "boolean" && (this.formTop = parseFloat(t[1])), this.formLeft -= this.relatL, this.formTop -= this.relatT), this.formLeft < 0 && (this.formLeft = 0, this.saveL = this.relatL), this.formTop < 0 && (this.formTop = 0, this.saveT = this.relatT);
			var n = this.formLeft + this.formAllW, r = this.formTop + this.formAllH;
			if (n > this.relatW) {
				var i = n - this.relatW;
				i > this.formLeft ? (this.formW -= i - this.formLeft, this.formLeft = 0, this.saveL = this.relatL, this.formAllW = this.formW + this.Mdouble) : (this.formLeft -= i, this.saveL = this.formLeft + this.relatL);
			}
			if (r > this.relatH) {
				var a = r - this.relatH;
				a > this.formTop ? (this.formH -= a - this.formTop, this.formTop = 0, this.saveT = this.relatT, this.formAllH = this.formH + this.Mdouble) : (this.formTop -= a, this.saveT = this.formTop + this.relatT);
			}
			if (e.setLT(this.formParent, this.formLeft + "px", this.formTop + "px"), this.arg.proportional[0]) {
				var o = Math.round(this.formAllW / this.arg.proportional[0]);
				o > this.formAllH ? (this.formAllW = Math.round(this.formAllH * this.arg.proportional[0]), this.formW = this.formAllW - this.Mdouble) : (this.formAllH = o, this.formH = o - this.Mdouble);
			}
			this.arg.form.style.width = this.formW + "px", this.arg.form.style.height = this.formH + "px";
		},
		MaxMinLimit: function(e) {
			e.ImgWidth = e.ImgOWidth = this.width, e.ImgHeight = e.ImgOHeight = this.height, typeof e.arg.Max == "number" && (e.ImgWidth > e.arg.Max && (e.ImgWidth = e.arg.Max, e.ImgHeight = Math.round(e.ImgWidth / e.ImgScales)), e.ImgHeight > e.arg.Max && (e.ImgHeight = e.arg.Max, e.ImgWidth = Math.round(e.ImgHeight * e.ImgScales)));
			var t, n;
			e.arg.proportional[0] ? (t = e.Min, n = Math.round(t * e.arg.proportional[0]), n < e.Min && (n = e.Min, t = Math.round(n / e.arg.proportional[0]))) : n = t = e.Min, e.ImgWidth < n && (e.ImgWidth = n, e.ImgHeight = Math.round(e.ImgWidth / e.ImgScales)), e.ImgHeight < t && (e.ImgHeight = t, e.ImgWidth = Math.round(e.ImgHeight * e.ImgScales)), e.artworkW = e.ImgWidth, e.artworkH = e.ImgHeight;
		},
		SetProportional: function(e) {
			if (e != this.arg.proportional[0]) {
				if (this.arg.proportional[0] = e, !this.runImgUrl) return;
				var t = this.HTML5.ImagesType, n = this, r = this.runImgUrl;
				this.preview.close_(), this.pointhandle(0, 1, "正在更换截框比例......", 2, "#fbeb61", "#3a414c", function() {
					n.again(), n.run.apply(n, r), n.HTML5.ImagesType = t, n.preview.SetPreview(e);
				});
			}
		},
		run: function(t, n, i) {
			this.runImgUrl = [
				t,
				n,
				!0
			];
			var a = this, o = this.arg, s = n ? t : r(o.relativeUrl, t), c = new Image();
			i || (this.HTML5.EffectsReturn(), this.HTML5.Images = c, this.HTML5.effectCache = {}, this.HTML5.effectToken++), this.defaultShear(), this.arg = o, n || (this.ImgUrl = t), c.onload = function() {
				if (!(this.width = Math.round(this.width)) > 0 || !(this.height = Math.round(this.height)) > 0) a.pointhandle(3e3, 10, "请选择正确图片", 0, "#f82373", "#fff");
				else {
					o.ImgMain.src = o.ImgDom.src = s, o.black.style.zIndex = 99, a.ImgScales = this.width / this.height, a.Min = o.Min, a.MaxMinLimit.call(this, a), o.ImgMain.style.width = o.ImgDom.style.width = a.artworkW + "px", o.ImgMain.style.height = o.ImgDom.style.height = a.artworkH + "px", a.BoxW = o.scope.offsetWidth - 2, a.BoxH = o.scope.offsetHeight - 2, a.Border = o.Border, a.Mdouble = o.Border * 2;
					var n, r;
					o.proportional[0] ? (n = o.proportional[1] - a.Mdouble, r = o.proportional[1] / o.proportional[0] - a.Mdouble) : (n = o.proportional[1] - a.Mdouble, r = o.proportional[2] - a.Mdouble), a.formW = n = Math.round(n), a.formH = r = Math.round(r), a.formAllW = n + a.Mdouble, a.formAllH = r + a.Mdouble, a.preview.WH = [a.artworkW, a.artworkH], a.formParent = o.form.offsetParent, a.et(), a.setinitial(o), a.preview.handle({
						left: !1,
						top: !1,
						formAllW: a.formAllW,
						formAllH: a.formAllH,
						TF: !0,
						imgUrl: s,
						styleR: !1,
						R: !1,
						HTML3D: a.HTML5
					}, !0, o);
					var i = a.MoveDiv = new e.ShearPhoto.MoveDiv();
					i.reckon(o.relat, !1), i.selectionempty = a.selectionempty, i.HTML5 = a.HTML5, i.run({
						to: Array(o.form),
						form: a.formParent,
						MoveWidth: a.relatW,
						MoveHeight: a.relatH,
						shifting: [],
						center: 1,
						centerFront: function() {
							return [a.relatW, a.relatH];
						},
						DivDownFun: function(e) {
							e.arg.MoveWidth = a.relatW, e.arg.MoveHeight = a.relatH, e.DivW = a.formW + a.Mdouble, e.DivH = a.formH + a.Mdouble;
						},
						centerfun: function(e, t, n) {
							a.formLeft = e, a.formTop = t, a.MovePhoto(!1, 0, 0), n.arg.MoveWidth = a.relatW, n.arg.MoveHeight = a.relatH, n.DivW = a.formW + a.Mdouble, n.DivH = a.formH + a.Mdouble;
						},
						zIndex: 100,
						MoveFun: function(e, t, n) {
							a.formLeft = e, a.formTop = t, a.MovePhoto(!0, 0, 0);
						}
					}), a.MoveDivEve = function() {
						i.delDownEve();
					}, o.Shearbar.style.display = "", o.SelectBox.style.visibility = "hidden", a.zoom(), a.pointhandle(2e3, 10, "可以拖动或拉伸蓝边框进行截图", 1, "#fbeb61", "#3a414c"), s = null, t = null;
				}
			}, c.onerror = function() {
				a.pointhandle(0, 10, "无法读取图片。图片类型或路径不正确 或 relativeUrl参数是否存在问题", 0, "#f82373", "#fff");
			}, this.pointhandle(0, 1, "图片已加载，正在创建截图环境，请稍等........", 2, "#fbeb61", "#3a414c", function() {
				c.src = s;
			});
		},
		on: function(e, t) {
			return typeof t == "function" && (this._events[e] || (this._events[e] = [])).push(t), this;
		},
		emit: function(e, t) {
			var n = this._events[e], r;
			if (Object.prototype.toString.call(n) === "[object Array]") for (r = 0; r < n.length; r++) n[r].call(this, t);
			return this;
		},
		getImageType: function(e) {
			return {
				".jpg": "image/jpeg",
				".jpeg": "image/jpeg",
				".gif": "image/jpeg",
				".png": "image/png"
			}[String(e).match(/\.[^.]+$/)] || "image/jpeg";
		},
		closeCamera: function() {
			this.camera &&= (this.camera.close(), null), this.dom && this.dom.CamFlash && (this.dom.CamFlash.innerHTML = ""), this.dom && this.dom.CamBox && (this.dom.CamBox.style.display = "none");
		},
		buildDOM: function(e) {
			var t = this.idPrefix, n = e.relativeUrl || "", r = e.container, i, a, o, s, c, l = e.album, u = e.HTML5Effects !== !1, d = [
				["原图", "原图"],
				["美肤", "美肤效果"],
				["素描", "素描效果"],
				["自然增强", "自然增强"],
				["紫调", "紫调效果"],
				["柔焦", "柔焦效果"],
				["复古", "复古效果"],
				["黑白", "黑白效果"],
				["仿lomo", "仿lomo"],
				["亮白增强", "亮白增强"],
				["灰白", "灰白效果"],
				["灰色", "灰色效果"],
				["暖秋", "暖秋效果"],
				["木雕", "木雕效果"],
				["粗糙", "粗糙效果"]
			], f = "", p = "", m, h, g;
			if (typeof r == "string" ? r = document.getElementById(r) || document.querySelector(r) : r && r.jquery && (r = r[0]), !r) throw Error("ShearPhoto: 请为 init 提供有效的 container");
			for (e.container = r, c = 0; c < d.length; c++) f += "<a href=\"javascript:;\" StrEvent=\"" + d[c][0] + "\"" + (c === 0 ? " class=\"Aclick\"" : "") + ">" + d[c][1] + "</a>";
			if (Object.prototype.toString.call(l) === "[object Array]") for (c = 0; c < l.length; c++) m = l[c], h = typeof m == "string" ? m : m.src, g = typeof m == "string" ? m : m.url, p += "<li><img data-src=\"" + h + "\" serveUrl=\"" + g + "\" alt=\"\" /></li>";
			i = "<div class=\"sp-loading\" id=\"" + t + "loading\">程序加载中......</div><div class=\"sp-root\" id=\"" + t + "root\"><div class=\"Effects sp-effects\" id=\"" + t + "Effects\" autocomplete=\"off\"><strong class=\"EffectsStrong sp-effects-strong\">截图效果</strong>" + f + "</div><div class=\"primary sp-primary\"><div class=\"sp-scope\" id=\"" + t + "main\"><div class=\"point\"></div><div class=\"sp-selectbox\" id=\"" + t + "SelectBox\"><form id=\"" + t + "ShearPhotoForm\" enctype=\"multipart/form-data\" method=\"post\"><input name=\"shearphoto\" type=\"hidden\" value=\"我要传参数\" autocomplete=\"off\"><a href=\"javascript:;\" class=\"sp-selectimage\" id=\"" + t + "selectImage\"><input type=\"file\" name=\"UpFile\" autocomplete=\"off\" /></a></form><a href=\"javascript:;\" class=\"sp-photoloading\" id=\"" + t + "PhotoLoading\"></a><a href=\"javascript:;\" class=\"sp-camerasimage\" id=\"" + t + "camerasImage\"></a></div><div class=\"sp-relat\" id=\"" + t + "relat\"><div class=\"sp-black\" id=\"" + t + "black\"></div><div class=\"sp-movebox\" id=\"" + t + "movebox\"><div class=\"sp-smallbox\" id=\"" + t + "smallbox\"><img src=\"" + n + "images/default.gif\" class=\"MoveImg sp-moveimg\" /></div><i class=\"sp-border sp-border-top\" id=\"" + t + "borderTop\"></i><i class=\"sp-border sp-border-left\" id=\"" + t + "borderLeft\"></i><i class=\"sp-border sp-border-right\" id=\"" + t + "borderRight\"></i><i class=\"sp-border sp-border-bottom\" id=\"" + t + "borderBottom\"></i><i class=\"sp-handle sp-h-br\" id=\"" + t + "BottomRight\"></i><i class=\"sp-handle sp-h-tr\" id=\"" + t + "TopRight\"></i><i class=\"sp-handle sp-h-bl\" id=\"" + t + "Bottomleft\"></i><i class=\"sp-handle sp-h-tl\" id=\"" + t + "Topleft\"></i><i class=\"sp-handle sp-h-tm\" id=\"" + t + "Topmiddle\"></i><i class=\"sp-handle sp-h-lm\" id=\"" + t + "leftmiddle\"></i><i class=\"sp-handle sp-h-rm\" id=\"" + t + "Rightmiddle\"></i><i class=\"sp-handle sp-h-bm\" id=\"" + t + "Bottommiddle\"></i></div><img src=\"" + n + "images/default.gif\" class=\"BigImg sp-bigimg\" /></div></div><div style=\"clear: both\"></div><div class=\"sp-shearbar\" id=\"" + t + "Shearbar\"><a class=\"sp-leftrotate\" id=\"" + t + "LeftRotate\" href=\"javascript:;\"><em></em> 向左旋转</a><em class=\"hint L sp-hint-l\"></em><div class=\"ZoomDist sp-zoomdist\" id=\"" + t + "ZoomDist\"><div class=\"sp-zoomcentre\" id=\"" + t + "Zoomcentre\"></div><div class=\"sp-zoombar\" id=\"" + t + "ZoomBar\"></div><span class=\"progress sp-progress\"></span></div><em class=\"hint R sp-hint-r\"></em><a class=\"sp-rightrotate\" id=\"" + t + "RightRotate\" href=\"javascript:;\">向右旋转<em></em></a><p class=\"Psava sp-psava\"><a class=\"sp-againimg\" id=\"" + t + "againIMG\" href=\"javascript:;\">重新选择</a><a class=\"sp-saveshear\" id=\"" + t + "saveShear\" href=\"javascript:;\">保存截图</a></p></div></div><div style=\"clear: both\"></div></div><div class=\"sp-photoalbum\" id=\"" + t + "photoalbum\"><h1>点击图片即可载入截图</h1><i class=\"sp-close\" id=\"" + t + "close\"></i><ul>" + p + "</ul></div><div class=\"sp-cambox\" id=\"" + t + "CamBox\"><div class=\"sp-cam-head\"><strong class=\"sp-cam-title\">拍照</strong><a href=\"javascript:;\" class=\"sp-camclose\" id=\"" + t + "camClose\" title=\"关闭\">×</a></div><div class=\"sp-cam-stage\"><div class=\"sp-camflash\" id=\"" + t + "CamFlash\"></div></div><div class=\"sp-cambar\"><a href=\"javascript:;\" class=\"sp-setcam\" id=\"" + t + "setCam\">切换摄像头</a><a href=\"javascript:;\" class=\"sp-camok\" id=\"" + t + "CamOk\" title=\"拍照\"><span class=\"sp-camok-inner\"></span></a><span class=\"sp-cam-spacer\"></span></div></div>", a = document.createElement("div"), a.className = "sp-widget", a.innerHTML = i, r.appendChild(a), o = function(e) {
				return document.getElementById(t + e);
			}, s = this.dom = {
				root: o("root"),
				loading: o("loading"),
				Effects: o("Effects"),
				SelectBox: o("SelectBox"),
				form: o("ShearPhotoForm"),
				selectImage: o("selectImage"),
				photoalbum: o("photoalbum"),
				PhotoLoading: o("PhotoLoading"),
				camerasImage: o("camerasImage"),
				scope: o("main"),
				black: o("black"),
				relat: o("relat"),
				movebox: o("movebox"),
				smallbox: o("smallbox"),
				Shearbar: o("Shearbar"),
				LeftRotate: o("LeftRotate"),
				RightRotate: o("RightRotate"),
				ZoomDist: o("ZoomDist"),
				ZoomBar: o("ZoomBar"),
				againIMG: o("againIMG"),
				saveShear: o("saveShear"),
				CamBox: o("CamBox"),
				CamFlash: o("CamFlash"),
				CamOk: o("CamOk"),
				setCam: o("setCam"),
				camClose: o("camClose"),
				close: o("close"),
				to: {
					BottomRight: o("BottomRight"),
					TopRight: o("TopRight"),
					Bottomleft: o("Bottomleft"),
					Topleft: o("Topleft"),
					Topmiddle: o("Topmiddle"),
					leftmiddle: o("leftmiddle"),
					Rightmiddle: o("Rightmiddle"),
					Bottommiddle: o("Bottommiddle")
				},
				DynamicBorder: [
					o("borderTop"),
					o("borderLeft"),
					o("borderRight"),
					o("borderBottom")
				]
			}, s.ImgDom = s.smallbox.getElementsByTagName("img")[0], s.ImgMain = s.relat.getElementsByTagName("img")[1], e.scope = s.scope, e.black = s.black, e.relat = s.relat, e.form = s.smallbox, e.ImgDom = s.ImgDom, e.ImgMain = s.ImgMain, e.ZoomDist = s.ZoomDist, e.ZoomBar = s.ZoomBar, e.to = s.to, e.DynamicBorder = s.DynamicBorder, e.SelectBox = s.SelectBox, e.Shearbar = s.Shearbar, e.Effects = u ? s.Effects : !1;
		},
		bindUI: function() {
			var t = this, n = this.arg, r = this.dom, i, a, s, c, l;
			n.UpFun ||= function() {
				t.MoveDiv && t.MoveDiv.DivWHFun();
			}, this.addEvent(r.saveShear, "click", function() {
				t.SendPHP(n.extraParams);
			}), this.addEvent(r.LeftRotate, "click", function() {
				t.Rotate("left");
			}), this.addEvent(r.RightRotate, "click", function() {
				t.Rotate("right");
			}), this.addEvent(r.againIMG, "click", function() {
				t.preview.close_(), t.again(), t.HTML5.EffectsReturn(), t.HTML5.BOLBID && t.HTML5.URL.revokeObjectURL(t.HTML5.BOLBID), t.pointhandle(3e3, 10, "已取消！重新选择", 2, "#fbeb61", "#3a414c");
			}), i = this.up = new e.ShearPhoto.frameUpImg({
				FORM: r.form,
				UpType: n.UpType || [
					"jpg",
					"jpeg",
					"png",
					"gif"
				],
				HTML5: this.HTML5,
				HTML5FilesSize: n.HTML5FilesSize || 50,
				HTML5ZIP: n.HTML5ZIP,
				erro: function(e) {
					t.pointhandle(3e3, 10, e, 0, "#f82373", "#fff");
				},
				fileClick: function() {
					t.pointhandle(-1);
				},
				preced: function(e) {
					r.photoalbum.style.display = "none", t.closeCamera(), t.pointhandle(0, 10, "正在为你加载图片，请你稍等哦......", 2, "#307ff6", "#fff", e);
				}
			}), i.run(function(n, r) {
				r || (n = e.ShearPhoto.JsonString.StringToJson(n)), n === !1 ? t.SendUserMsg("错误：请保证后端环境运行正常", 5e3, 0, "#f4102b", "#fff", !0, !0) : n.erro ? t.SendUserMsg("错误：" + n.erro, 5e3, 0, "#f4102b", "#fff", !0, !0) : t.run(n.success, !0);
			});
			var u = e.isSecureContext === !1 || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia, d = "ontouchstart" in e || (navigator.maxTouchPoints || 0) > 0;
			if (n.camera === !1) r.camerasImage.style.display = "none";
			else if (u && d) {
				var f = document.createElement("input");
				f.type = "file", f.accept = "image/*", f.setAttribute("capture", "environment"), f.setAttribute("name", "CamFile"), f.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:3;", f.onclick = function(e) {
					e.stopPropagation && e.stopPropagation();
				}, f.onchange = function() {
					f.files && f.files.length && i.Upsubmit(f), f.value = "";
				}, r.camerasImage.appendChild(f), this.camInput = f;
			} else u && (r.camerasImage.style.display = "none");
			for (n.selectImage === !1 && (r.selectImage.style.display = "none"), a = r.photoalbum.getElementsByTagName("li"), s = 0; s < a.length; s++) a[s].onclick = function() {
				var e = this.getElementsByTagName("img")[0].getAttribute("serveUrl");
				t.HTML5.ImagesType = t.getImageType(e), t.run(e), r.photoalbum.style.display = "none";
			};
			var p = function() {
				for (var e = r.photoalbum.getElementsByTagName("img"), t = 0, n; t < e.length; t++) e[t].getAttribute("src") || (n = e[t].getAttribute("data-src"), n && (e[t].src = n));
			};
			if (a.length || (r.PhotoLoading.style.display = "none"), c = [], r.selectImage.style.display !== "none" && c.push(r.selectImage), a.length && c.push(r.PhotoLoading), r.camerasImage.style.display !== "none" && c.push(r.camerasImage), o(r.SelectBox, "sp-select-count-" + c.length), !n.mobileUI) for (l = c.length === 3 ? [
				"25%",
				"52%",
				"79%"
			] : c.length === 2 ? ["37%", "63%"] : ["50%"], s = 0; s < c.length; s++) c[s].style.top = l[s];
			c.length || (r.SelectBox.style.display = "none"), r.PhotoLoading.onclick = function() {
				p(), r.photoalbum.style.display = "block";
			}, r.close.onclick = function() {
				r.photoalbum.style.display = "none";
			}, r.camerasImage.onclick = function() {
				u ? t.camInput ? t.camInput.click() : t.SendUserMsg("当前使用 HTTP 访问，浏览器禁止调用摄像头，请改用 http://localhost 或 HTTPS 地址打开", 6e3, 0, "#f4102b", "#fff", !0, !0) : (r.CamBox.style.display = "block", t.camera = new e.ShearPhoto.Camera(r.CamFlash, {
					width: 1920,
					height: 1440,
					facingMode: "user",
					snapMax: 0,
					quality: .95
				}), t.camera.open(function(e) {
					e && (t.closeCamera(), t.SendUserMsg("无法打开摄像头：" + (e.message || e), 5e3, 0, "#f4102b", "#fff", !0, !0));
				}));
			}, r.CamOk.onclick = function() {
				var e;
				t.camera && (e = t.camera.snap(), t.closeCamera(), e ? (t.HTML5.ImagesType = "image/jpeg", t.run(e.dataURL, !0)) : t.SendUserMsg("拍照失败，请重试", 3e3, 0, "#f4102b", "#fff", !1));
			}, r.setCam.onclick = function() {
				t.camera && t.camera.switchCamera(function(e) {
					e && t.SendUserMsg("切换摄像头失败：" + (e.message || e), 3e3, 0, "#f4102b", "#fff", !1);
				});
			}, r.camClose.onclick = function() {
				t.closeCamera();
			};
		},
		init: function(t) {
			var n, r, a, s, c = e.ShearPhoto.defaults, u;
			if (typeof t != "object" || !t) throw Error("ShearPhoto: init 参数无效");
			for (u in t._spHeightExplicit === void 0 && (t._spHeightExplicit = t.scopeHeight !== void 0 && t.scopeHeight !== null && t.scopeHeight !== ""), c) Object.prototype.hasOwnProperty.call(c, u) && t[u] === void 0 && (t[u] = c[u]);
			if (Object.prototype.toString.call(t.proportional) === "[object Array]" && (t.proportional = t.proportional.slice(0)), t._spBaseWidth === void 0 && (t._spBaseWidth = t.scopeWidth, t._spBaseHeight = t.scopeHeight, t._spBasePreview = Object.prototype.toString.call(t.preview) === "[object Array]" ? t.preview.slice(0) : t.preview), a = i(t.container), m(t, a), r = h(t, a), t.mobileUI = r, n = typeof t.relativeUrl == "string" ? t.relativeUrl.replace(/^\s+|\s+$/g, "") : "", !n) throw Error("ShearPhoto: relativeUrl 为必填项，请传入静态资源目录，例如 \"shearphoto_common/\"");
			if (t.relativeUrl = n.charAt(n.length - 1) === "/" ? n : n + "/", t.uploadUrl = typeof t.uploadUrl == "string" ? t.uploadUrl.replace(/^\s+|\s+$/g, "") : "", this.HTML5.IfHTML5(this.transform, !0, t.HTML5MAX), !this.HTML5.canvas) throw Error("ShearPhoto: 当前浏览器不支持 HTML5 上传，请升级浏览器");
			if (t.container && this.buildDOM(t), t.Shearbar && t.Shearbar.parentNode && t.Shearbar.parentNode.parentNode && t.Shearbar.parentNode.parentNode.appendChild(t.Shearbar), s = r && t.SelectBox && t.SelectBox.parentNode && t.SelectBox.parentNode.parentNode && t.SelectBox.parentNode.parentNode.parentNode, s && s.appendChild(t.SelectBox), r && this.dom && this.dom.root) {
				var p = this.dom.root.parentNode;
				o(p, "sp-widget"), o(p, "sp-mobile"), l(t) && o(p, "sp-mobile-effects"), t.mobilePreview && o(p, "sp-mobile-preview"), p && t.mobileEffectsHeight > 0 && p.style.setProperty("--sp-mobile-effects-height", t.mobileEffectsHeight + "px"), d(t, p), f(t, p);
			}
			if (!t.scope) throw Error("ShearPhoto: 缺少 container 或 scope 对象");
			this.arg = t, t._spInstance = this, typeof t.complete == "function" && (this.complete = t.complete), t.Shearbar.style.display = "none", t.scope.style.width = t.black.style.width = t.SelectBox.style.width = t.scopeWidth + "px", t.scope.style.height = t.black.style.height = t.SelectBox.style.height = t.scopeHeight + "px";
			var g = t.scope.parentNode;
			g.style.width = g.parentNode.style.width = t.scopeWidth + 2 + "px";
			var _ = function(e, t) {
				e.style.opacity = t;
			};
			if (this.HTML5.HTML5LT(t.translate3d && this.transform), t.Border > 0) {
				for (var v in t.DynamicBorder[0].style.display = t.DynamicBorder[1].style.display = t.DynamicBorder[2].style.display = t.DynamicBorder[3].style.display = "none", t.DynamicBorder[0].style.background = t.DynamicBorder[1].style.background = t.DynamicBorder[2].style.background = t.DynamicBorder[3].style.background = "#FFF", t.to) t.to[v].style.border = "1px solid " + t.BorderColor, t.to[v].style.background = t.BorderColor, _(t.to[v], 1);
				t.form.style.border = t.Border + "px  " + t.BorderStyle + "  " + t.BorderColor;
			}
			if (t.black.style.background = t.backgroundColor, _(t.black, t.backgroundOpacity), this.preview.run(t, this), this.preview.arg = t, t.Shearbar.style.width = "100%", t.Shearbar.style.marginLeft = "0", t.Shearbar.style.marginRight = "0", t.scope.ondragstart = function() {
				return !1;
			}, this.preview.EffTrue = t.HTML5Effects !== !1 && this.HTML5.canvas && t.Effects) {
				var y = t.Effects.getElementsByTagName("a"), b, x = this.HTML5.Effects;
				this.HTML5.artwork = this.HTML5.Aclick = y[0];
				for (var S = 0; S < y.length; S++) b = y[S], b.onclick = x.call(this, b.getAttribute("StrEvent"), this.HTML5);
			}
			this.dom && (this.bindUI(), this.bindPinch(), this.dom.loading && this.dom.loading.parentNode && this.dom.loading.parentNode.removeChild(this.dom.loading), this.dom.root.style.visibility = "visible"), this.bindResponsive(), this.pointhandle(3e3, 10, "请选择本地照片、相册、拍照，进行截取头像", 2, "#307ff6", "#fff");
		},
		bindResponsive: function() {
			var t = this, n;
			this._responsiveBound || (this._responsiveBound = !0, n = function() {
				t._responsiveTimer && clearTimeout(t._responsiveTimer), t._responsiveTimer = setTimeout(function() {
					t._responsiveTimer = null, t.ResponsiveLayout();
				}, 160);
			}, this.addEvent(e, "resize", n), this.addEvent(e, "orientationchange", n), this._responsiveHandler = n, typeof e.ResizeObserver == "function" && this.arg && this.arg.container && (this._resizeObserver = new e.ResizeObserver(n), this._resizeObserver.observe(this.arg.container)));
		},
		ResponsiveLayout: function() {
			var e = this.arg, t, n;
			e && e.scope && e._spBaseWidth !== void 0 && (t = {
				scopeWidth: e._spBaseWidth,
				scopeHeight: e._spBaseHeight,
				preview: Object.prototype.toString.call(e._spBasePreview) === "[object Array]" ? e._spBasePreview.slice(0) : e._spBasePreview,
				container: e.container,
				mobile: e.mobile,
				mobileBreakpoint: e.mobileBreakpoint,
				mobileScopeWidth: e.mobileScopeWidth,
				_spHeightExplicit: e._spHeightExplicit,
				HTML5Effects: e.HTML5Effects,
				Effects: e.Effects
			}, n = i(e.container), m(t, n), t.mobileUI = h(t, n), t.scopeWidth === e.scopeWidth && t.scopeHeight === e.scopeHeight && t.mobileUI === e.mobileUI ? (d(e, this.dom && this.dom.root ? this.dom.root.parentNode : !1), f(e, this.dom && this.dom.root ? this.dom.root.parentNode : !1), this._completed && this.layoutComplete()) : (e.scopeWidth = t.scopeWidth, e.scopeHeight = t.scopeHeight, e.preview = t.preview, t.mobileUI !== e.mobileUI && (e.mobileUI = t.mobileUI, this.applyMobile(t.mobileUI)), d(e, this.dom && this.dom.root ? this.dom.root.parentNode : !1), this.resizeLayout()));
		},
		applyMobile: function(e) {
			var t = this.arg, n = this.dom && this.dom.root ? this.dom.root.parentNode : !1;
			n && (this._completed && (e ? o(n, "sp-completed") : s(n, "sp-completed")), e ? (o(n, "sp-mobile"), l(t) ? o(n, "sp-mobile-effects") : s(n, "sp-mobile-effects"), t.mobilePreview ? o(n, "sp-mobile-preview") : s(n, "sp-mobile-preview"), t.mobileEffectsHeight > 0 && n.style.setProperty("--sp-mobile-effects-height", t.mobileEffectsHeight + "px"), d(t, n), f(t, n), t.SelectBox && t.SelectBox.parentNode !== this.dom.root && this.dom.root.appendChild(t.SelectBox)) : (s(n, "sp-mobile"), s(n, "sp-mobile-effects"), s(n, "sp-mobile-preview"), n.style.removeProperty("--sp-mobile-row-width"), f(t, n), t.SelectBox && t.SelectBox.parentNode !== t.scope && t.scope.insertBefore(t.SelectBox, t.relat)));
		},
		syncEffectsLayout: function() {
			var e = this.arg, t = this.dom && this.dom.root ? this.dom.root.parentNode : !1, n = this;
			e && t && e.mobileUI && (l(e) ? o(t, "sp-mobile-effects") : s(t, "sp-mobile-effects"), this._syncTimer && clearTimeout(this._syncTimer), this._syncTimer = setTimeout(function() {
				n._syncTimer = null, n.ResponsiveLayout();
			}, 0));
		},
		resizeLayout: function() {
			var e = this.arg, t = e.scope, n, r, i, a;
			if (t.style.width = e.black.style.width = e.SelectBox.style.width = e.scopeWidth + "px", t.style.height = e.black.style.height = e.SelectBox.style.height = e.scopeHeight + "px", e.Effects && (e.Effects.style.height = e.scopeHeight + "px"), this.syncPreviewSize(e), a = this.preview.dom && this.preview.dom.style.display !== "none", a && typeof this.preview.open_ == "function") this.preview.open_(e);
			else {
				n = t.parentNode, r = n.parentNode;
				var o = e.Effects && e.Effects.style.display !== "none" ? e.Effects.offsetWidth : 0;
				n.style.width = e.scopeWidth + 2 + "px", r.style.width = e.scopeWidth + (o ? o + 12 : 2) + "px", e.Shearbar && (e.Shearbar.style.width = o + e.scopeWidth + 2 + "px");
			}
			this.ImgWidth && (this.BoxW = t.offsetWidth - 2, this.BoxH = t.offsetHeight - 2, this.saveL = this.saveT = !1, this.formLeft = this.formTop = !1, this.setinitial(e, !0), this.MoveDiv && (this.MoveDiv.reckon(e.relat, !1), this.MoveDiv.arg.MoveWidth = this.relatW, this.MoveDiv.arg.MoveHeight = this.relatH, this.MoveDiv.DivW = this.formW + this.Mdouble, this.MoveDiv.DivH = this.formH + this.Mdouble, this.MoveDiv.SetCenter(this.MoveDiv.arg)), i = this.rotate && this.rotate % 180 ? this.ImgHeight / this.artworkH : this.ImgWidth / this.artworkW, typeof this.zoomEve == "function" && this.zoomEve(), this.zoom(), this.restoreZoom(i), this.layoutComplete());
		},
		layoutComplete: function() {
			var e = this.arg, t, n, r, i;
			e && (t = e.scope, n = t.parentNode && t.parentNode.parentNode, n && (r = t.querySelector(".sp-complete") || n.querySelector(".sp-complete"), r && (i = e.mobileUI ? n : t, r.parentNode !== i && (e.mobileUI ? n.appendChild(r) : t.insertBefore(r, t.childNodes[0])), r.style.height = e.scopeHeight + "px", r.style.minHeight = e.scopeHeight + "px")));
		},
		syncPreviewSize: function(e) {
			var t = this.preview, n = e.preview, r = e.proportional[0], i, a, o;
			if (t.dom && Object.prototype.toString.call(n) === "[object Array]" && (i = t.dom.getElementsByTagName("a"), i.length)) for (t.domWidth = 0, o = 0; o < i.length && o < n.length; o++) a = n[o], i[o].style.width = a + "px", i[o].style.height = r > 0 ? Math.round(a / r) + "px" : "auto", t.domWidth += a + 20;
		},
		restoreZoom: function(e) {
			var t = this.arg, n = t.ZoomDist, r = t.ZoomBar, i, a, o, s;
			n && r && n.clientWidth && (i = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, n.clientWidth - r.offsetWidth), a = this._zoomBisect > 0 ? this._zoomBisect : i / 2, e > 0 || (e = 1), o = e <= 1 ? (e * 100 - 10) * a / 90 : (e + 1) * a / 2, o = Math.max(0, Math.min(i, o)), s = Math.max(0, Math.round((n.clientHeight - r.offsetHeight) / 2)), this.HTML5.setLT(r, o + "px", s + "px"));
		},
		zoom: function() {
			var t = this, n = new e.ShearPhoto.MoveDiv(), r;
			n.reckon(t.arg.ZoomDist, !1), n.selectionempty = t.selectionempty, n.HTML5 = this.HTML5;
			var i = t.arg.ZoomBar, a, o;
			function s(e) {
				e ? (a = t.Min, o = Math.round(a * e), o < t.Min && (o = t.Min, a = Math.round(o / e))) : o = a = t.Min;
			}
			s(t.arg.proportional[0]), r = function(e) {
				var n = e < l ? Math.round(d * e + 10) / 100 : Math.round(e * u - 100) / 100, r = Math.round(t.artworkW * n), i = Math.round(t.artworkH * n);
				r < o && (r = o, i = Math.round(r / t.ImgScales)), i < a && (i = a, r = Math.round(i * t.ImgScales));
				var s = t.ImgRotateFun(r, i);
				t.ImgWidth = s[0], t.ImgHeight = s[1], t.arg.ImgMain.style.width = t.arg.ImgDom.style.width = r + "px", t.arg.ImgMain.style.height = t.arg.ImgDom.style.height = i + "px", t.preview.WH = [r, i], t.setinitial(t.arg, !0);
			}, n.run({
				to: [i],
				form: i,
				MoveWidth: n.ReckonWH.W,
				MoveHeight: n.ReckonWH.H,
				shifting: [],
				center: 1,
				zIndex: 100,
				DivDownFun: function() {
					t.saveL = t.formLeft + t.relatL, t.saveT = t.formTop + t.relatT;
				},
				cursor: "pointer",
				MoveFun: r
			}), t.zoomEve = function() {
				n.delDownEve();
			};
			var c = n.ReckonWH.W - n.DivW, l = c * .5, u = 200 / l, d = 90 / l;
			this._zoomMaxL = c, this._zoomBisect = l;
			var f = function(a) {
				a ||= e.event;
				var o = a.target || a.srcElement, s = a.touches && a.touches[0] ? a.touches[0] : a, c, l, u;
				o !== i && (a.preventDefault && a.preventDefault(), c = t.arg.ZoomDist.getBoundingClientRect(), u = n.ReckonWH.W - n.DivW, l = s.clientX - c.left - n.DivW / 2, l = l < 0 ? 0 : l > u ? u : l, n.HTML5.setLT(i, l + "px", "0px"), r(l, 0, [u, 0]));
			};
			t.arg.ZoomDist.onmousedown = f, t.arg.ZoomDist.ontouchstart = f;
		},
		PointerShape: function(e) {
			this.arg.scope.style.cursor = this.arg.form.style.cursor = e;
		},
		DelPointerShape: function() {
			this.arg.scope.style.cursor = "", this.arg.form.style.cursor = "move";
		},
		ShearPhotoDown: function(e, t) {
			this.addEvent(e, "mousedown", t), this.addEvent(e, "touchstart", t);
		},
		delShearPhotoDown: function(e, t) {
			this.delEvent(e, "mousedown", t), this.delEvent(e, "touchstart", t);
		},
		et: function() {
			for (var e in this.arg.to) Object.prototype.hasOwnProperty.call(this.arg.to, e) && (typeof this.DivDownEVe[e] == "function" ? this.delShearPhotoDown(this.arg.to[e], this.DivDownEVe[e]) : this.DivDownEVe[e] = this.DivDown(e), this.ShearPhotoDown(this.arg.to[e], this.DivDownEVe[e]));
		},
		cancelPinch: function() {
			var t = this.pinchState;
			t && (t.active = !1, t.raf && e.cancelAnimationFrame && e.cancelAnimationFrame(t.raf), t.raf = 0, t.last = null), this.pinchActive = !1, this.MoveDiv && (this.MoveDiv.pinchActive = !1);
		},
		bindPinch: function() {
			var t = this, n = this.arg.scope, r = this.pinchState = {
				active: !1,
				dist: 0,
				w: 0,
				h: 0,
				cx: 0,
				cy: 0,
				min: 0,
				max: 0,
				raf: 0,
				last: null
			};
			if (!n || !n.addEventListener) return;
			function i(e) {
				var t = e[0].clientX - e[1].clientX, n = e[0].clientY - e[1].clientY;
				return Math.sqrt(t * t + n * n) || 1;
			}
			function a(n) {
				t.formAllW && n.touches && n.touches.length === 2 && (n.cancelable && n.preventDefault(), n.stopPropagation && n.stopPropagation(), r.raf && e.cancelAnimationFrame && e.cancelAnimationFrame(r.raf), r.raf = 0, r.last = null, t.pinchActive = !0, t.MoveDiv && (t.MoveDiv.pinchActive = !0), r.active = !0, r.dist = i(n.touches), r.w = t.formAllW, r.h = t.formAllH, r.cx = t.formLeft + r.w / 2, r.cy = t.formTop + r.h / 2, r.min = Math.max(t.Min / r.w, t.Min / r.h), r.max = Math.min(t.relatW / r.w, t.relatH / r.h), r.max > r.min || (r.max = r.min));
			}
			function o(e) {
				if (!t._destroyed) {
					var n = i(e) / r.dist, a, o, s, c;
					n < r.min && (n = r.min), n > r.max && (n = r.max), a = Math.round(r.w * n), o = Math.round(r.h * n), t.arg.proportional[0] && (o = Math.round(a / t.arg.proportional[0])), a < t.Min && (a = t.Min), o < t.Min && (o = t.Min), a > t.relatW && (a = t.relatW, t.arg.proportional[0] && (o = Math.round(a / t.arg.proportional[0]))), o > t.relatH && (o = t.relatH, t.arg.proportional[0] && (a = Math.round(o * t.arg.proportional[0]))), s = Math.round(r.cx - a / 2), c = Math.round(r.cy - o / 2), s < 0 && (s = 0), c < 0 && (c = 0), s > t.relatW - a && (s = t.relatW - a), c > t.relatH - o && (c = t.relatH - o), t.formAllW = a, t.formAllH = o, t.formW = a - t.Mdouble, t.formH = o - t.Mdouble, t.formLeft = s, t.formTop = c, t.HTML5.setLT(t.formParent, s + "px", c + "px"), t.arg.form.style.width = t.formW + "px", t.arg.form.style.height = t.formH + "px";
					var l = t.arg.traverse;
					t.arg.traverse = !1, t.MovePhoto(!0, 0, 0), t.arg.traverse = l;
				}
			}
			function s(t) {
				r.active && t.touches && t.touches.length === 2 && (t.cancelable && t.preventDefault(), r.last = [{
					clientX: t.touches[0].clientX,
					clientY: t.touches[0].clientY
				}, {
					clientX: t.touches[1].clientX,
					clientY: t.touches[1].clientY
				}], r.raf || (typeof e.requestAnimationFrame == "function" ? r.raf = e.requestAnimationFrame(function() {
					r.raf = 0;
					var e = r.last;
					r.last = null, r.active && e && o(e);
				}) : (o(r.last), r.last = null)));
			}
			function c(n) {
				r.raf && e.cancelAnimationFrame && e.cancelAnimationFrame(r.raf), r.raf = 0, r.last && r.active && (o(r.last), r.last = null), r.active && (n.touches && n.touches.length > 1 || (r.active = !1, t.pinchActive = !1, t.MoveDiv && (t.MoveDiv.pinchActive = !1), t.DomMoveEve && t.DomUp(t)(), t.MoveDiv && t.MoveDiv.DomMoveEve && t.MoveDiv.DomUp(t.MoveDiv)(), typeof t.arg.UpFun == "function" && t.arg.UpFun()));
			}
			n.addEventListener("touchstart", a, !0), n.addEventListener("touchmove", s, { passive: !1 }), n.addEventListener("touchend", c, !1), n.addEventListener("touchcancel", c, !1), n.addEventListener("gesturestart", function(e) {
				t.formAllW && e.cancelable && e.preventDefault();
			}, !1), n.addEventListener("gesturechange", function(e) {
				t.formAllW && e.cancelable && e.preventDefault();
			}, !1);
		},
		addEvent: function(e, t, n) {
			if (t === "touchmove" || t === "touchstart") try {
				e.addEventListener(t, n, { passive: !1 });
				return;
			} catch {}
			e.addEventListener(t, n, !1);
		},
		delEvent: function(e, t, n) {
			e.removeEventListener(t, n, !1);
		},
		DomUp: function(t) {
			var n = this;
			return function() {
				return typeof n.arg.UpFun == "function" && n.arg.UpFun(), n.DelPointerShape(), typeof n.DomMoveEve == "function" && n.delEvent(document, n.eveMold[1], n.DomMoveEve), typeof n.DomUpEve == "function" && (n.delEvent(document, n.eveMold[2], n.DomUpEve), n.delEvent(e, n.eveMold[2], n.DomUpEve), n.delEvent(e, "blur", n.DomUpEve)), !1;
			};
		},
		setWHfalse: function(e, t, n, r, i, a) {
			return t > i && (t = i), n > a && (n = a), t < this.Min && (t = this.Min), n < this.Min && (n = this.Min), [t, n];
		},
		setWfalse: function(e, t, n, r, i, a) {
			return t > i && (t = i), t < this.Min && (t = this.Min), [t, this.formAllH];
		},
		setHfalse: function(e, t, n, r, i, a) {
			return n > a && (n = a), n < this.Min && (n = this.Min), [this.formAllW, n];
		},
		CycleCalculation: function(e, t, n, r, i) {
			if (!n) return e > r && (e = r), t > i && (t = i), e < this.Min && (e = this.Min), t < this.Min && (t = this.Min), [e, t];
			for (var a = 0; a < 20; a++) if (t > i) t = i, e = Math.round(t * n);
			else if (e > r) e = r, t = Math.round(e / n);
			else if (t < this.Min) t = this.Min, e = Math.round(t * n);
			else if (e < this.Min) e = this.Min, t = Math.round(e / n);
			else return [e, t];
			return e > r && (e = r), t > i && (t = i), e < this.Min && (e = this.Min), t < this.Min && (t = this.Min), [e, t];
		},
		setHtrue: function(e, t, n, r, i, a) {
			return t = Math.round(n * r), this.CycleCalculation(t, n, r, i, a);
		},
		setWtrue: function(e, t, n, r, i, a) {
			return n = Math.round(t / r), this.CycleCalculation(t, n, r, i, a);
		},
		amend: function(e, t, n, r, i) {
			var a = e - this.formAllW, o = t - this.formAllH, s, c, l = this, u = this.HTML5, d = {
				LL: function() {
					s = Math.round(l.formLeft - a), l.formLeft = s, u.setL(n, s + "px");
				},
				TT: function() {
					c = Math.round(l.formTop - o), l.formTop = c, u.setT(n, c + "px");
				},
				ML: function() {
					a *= .5, s = l.formLeft - a, l.formLeft = s, u.setL(n, s + "px");
				},
				MT: function() {
					o *= .5, c = l.formTop - o, l.formTop = c, u.setT(n, c + "px");
				},
				NO: function() {}
			};
			d[r](), d[i]();
		},
		DomMove: function(t, n, r, i, a, o, s, c, l, u, d) {
			var f, p, m, h, g, _;
			t.arg.ImgMain, t.arg.ImgDom;
			var v = 0, y;
			return typeof t.DomUpEve == "function" && (t.delEvent(document, t.eveMold[2], t.DomUpEve), t.delEvent(e, t.eveMold[2], t.DomUpEve), t.delEvent(e, "blur", t.DomUpEve)), t.DomUpEve = t.DomUp(n), t.addEvent(document, t.eveMold[2], t.DomUpEve), t.addEvent(e, t.eveMold[2], t.DomUpEve), t.addEvent(e, "blur", t.DomUpEve), function(e) {
				if (t.pinchActive) return !1;
				if (e.button > 1) return t.DomUp(this)(), !1;
				if (f = t.eveMold[3](e, "clientX"), p = t.eveMold[3](e, "clientY"), e.touches) {
					if (e.cancelable && e.preventDefault && e.preventDefault(), y = Date.now(), y - v < 15) return !1;
					v = y;
				} else t.selectionempty();
				return _ = t.arg.form, h = a * (f - r), g = o * (p - i), m = t.drawfun(_, h, g, t.arg.proportional[0], c, l), h = m[0], g = m[1], t.amend(h, g, s, u, d), t.formAllW = h, t.formAllH = g, h = t.formW = h - t.Mdouble, g = t.formH = g - t.Mdouble, _.style.width = h + "px", _.style.height = g + "px", t.MovePhoto(!0, 0, 0), !1;
			};
		},
		defaultShear: function() {
			this.cancelPinch(), this.arg.Shearbar.style.display = "none", typeof this.MoveDivEve == "function" && this.MoveDivEve(), typeof this.zoomEve == "function" && this.zoomEve(), this.arg.ImgMain.style.cssText = this.arg.ImgDom.style.cssText = "", this.arg = this.ImgUrl = this.formW = this.formH = this.formAllW = this.formAllH = this.drawfun = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.Border = this.Mdouble = this.ImgScales = this.Min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = this.HTML5.PhotoHTML5True = !1, this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0, this.preview.isW = [], this.preview.isH = [], this.ImgRotateFun = function(e, t) {
				return [e, t];
			};
		},
		SendUserMsg: function(e, t, n, r, i, a, o, s) {
			this.arg.black.style.zIndex = a ? 199 : 99, this.pointhandle(t, 5, e, n, r, i, s), o ? this.arg.Shearbar.style.display = "none" : this.arg.Shearbar.style.display = "";
		},
		again: function() {
			this.cancelPinch(), this.arg.SelectBox.style.visibility = "visible", this.arg.Shearbar.style.display = "none", this.runImgUrl = !1, this.HTML5.effectCache = {}, this.HTML5.effectToken++, this.HTML5.lock = !1, this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = !1, this.arg.ImgDom.src = this.arg.ImgMain.src = this.arg.relativeUrl + "images/default.gif";
		},
		destroy: function() {
			if (!this._destroyed) {
				this._destroyed = !0;
				var t = this.dom && this.dom.root, n;
				this.cancelPinch(), this.preview && typeof this.preview.close_ == "function" && this.preview.close_(), typeof this.closeCamera == "function" && this.closeCamera(), this.HTML5 && (this.HTML5.effectToken++, this.HTML5.lock = !1, this.HTML5.effectCache = {}, this.HTML5.Aclick = !1), this._resizeObserver &&= (this._resizeObserver.disconnect(), !1), this._responsiveHandler &&= (this.delEvent(e, "resize", this._responsiveHandler), this.delEvent(e, "orientationchange", this._responsiveHandler), !1), this._responsiveBound = !1, this._responsiveTimer &&= (clearTimeout(this._responsiveTimer), null), this._syncTimer &&= (clearTimeout(this._syncTimer), null), typeof this.MoveDivEve == "function" && this.MoveDivEve(), typeof this.zoomEve == "function" && this.zoomEve(), this.eveMold && typeof this.DomUpEve == "function" && (this.delEvent(document, this.eveMold[2], this.DomUpEve), this.delEvent(e, this.eveMold[2], this.DomUpEve), this.delEvent(e, "blur", this.DomUpEve)), this.HTML5 && this.HTML5.BOLBID && this.HTML5.URL && (this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID), this.HTML5.BOLBID = !1), t && (n = t.parentNode, n && n.parentNode && a(n, "sp-widget") && n.parentNode.removeChild(n)), this.preview && (this.preview.dom = !1, this.preview.domimg = !1, this.preview.parentNodes = !1), this._completed = !1, this._events = {}, this.dom = !1, this.arg = !1;
			}
		},
		renderComplete: function(e) {
			var t = this.arg.scope, n = t.childNodes[0], i = document.createElement("div"), a = e.length, c, l, u, d, f = this, p;
			for (n && n.className === "point" && t.removeChild(n), i.className = "sp-complete", i.style.height = this.arg.scopeHeight + "px", i.style.minHeight = this.arg.scopeHeight + "px", this._completed = !0, this.arg.mobileUI ? (u = t.parentNode.parentNode, d = u && u.parentNode, u.appendChild(i), o(d, "sp-completed")) : t.insertBefore(i, t.childNodes[0]), p = 0; p < a; p++) c = document.createElement("img"), i.appendChild(c), c.src = r(this.arg.relativeUrl, e[p].ImgUrl);
			this.HTML5.EffectsReturn(), this.HTML5.BOLBID && this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID), c = document.createElement("DIV"), c.className = "sp-complete-txt", c.innerHTML = "<strong><i></i>恭喜你！截图成功</strong><p>以上是你图片的" + a + "种尺寸</p><a href=\"javascript:;\" class=\"sp-complete-a\">完成</a>", i.appendChild(c), l = i.getElementsByTagName("a")[0], this.preview.close_(), l.onclick = function() {
				l.onclick = null, f._completed = !1, i.parentNode.removeChild(i), f.dom && f.dom.root && s(f.dom.root.parentNode, "sp-completed"), f.again(), f.pointhandle(3e3, 10, "截图完成！已返回！", 2, "#fbeb61", "#3a414c");
			};
		},
		CoordinateData: function() {
			var e = function(e, t, n) {
				return e < 1 && (e = 1, t = Math.round(1 / n)), t < 1 && (t = 1, e = Math.round(n)), [e, t];
			}, t = {}, n = {
				1: 270,
				2: 180,
				3: 90,
				90: 270,
				180: 180,
				270: 90
			}[this.rotate] || (n = this.rotate), r = this.ImgOWidth / (n % 180 == 0 ? this.ImgWidth : this.ImgHeight), i, a, o, s, c, l;
			return t.R = n, t.X = Math.round((Math.abs(this.ImgDomL) - this.Border) * r), t.Y = Math.round((Math.abs(this.ImgDomT) - this.Border) * r), n === 0 && this.arg.ImgMain && this.arg.form && this.arg.ImgMain.getBoundingClientRect && this.arg.form.getBoundingClientRect && (i = this.arg.ImgMain.getBoundingClientRect(), a = this.arg.form.getBoundingClientRect(), i.width > 0 && i.height > 0 && a.width > 0 && a.height > 0 && (o = this.ImgOWidth / i.width, s = this.ImgOHeight / i.height, t.X = Math.round((a.left - i.left) * o), t.Y = Math.round((a.top - i.top) * s), t.IW = Math.round(a.width * o), t.IH = Math.round(a.height * s))), t.P = this.arg.proportional[0], c = this.formAllW / this.formAllH, l = e(t.IW || Math.round(this.formAllW * r), t.IH || Math.round(this.formAllH * r), c), t.IW = l[0], t.IH = l[1], l = e(this.formAllW, this.formAllH, c), t.FW = l[0], t.FH = l[1], t;
		},
		ExtendSubmitData: function(e, t, n) {
			var r = {}, i;
			if (Object.prototype.toString.call(e) === "[object Object]") for (i in e) Object.prototype.hasOwnProperty.call(e, i) && (r[i] = e[i]);
			return r.ShearPhotoIW = t.IW, r.ShearPhotoIH = t.IH, r.ShearPhotoFW = t.FW, r.ShearPhotoFH = t.FH, r.ShearPhotoP = t.P, r.UpFile = n, r;
		},
		ApplySubmitData: function(e, t) {
			var n = {
				ShearPhotoIW: "IW",
				ShearPhotoIH: "IH",
				ShearPhotoFW: "FW",
				ShearPhotoFH: "FH",
				ShearPhotoP: "P"
			}, r, i;
			if (Object.prototype.toString.call(e) === "[object Object]") {
				for (r in n) Object.prototype.hasOwnProperty.call(n, r) && e[r] !== void 0 && (i = parseFloat(e[r]), isNaN(i) || (t[n[r]] = i));
				t.IW = Math.max(1, Math.round(t.IW)), t.IH = Math.max(1, Math.round(t.IH)), t.FW = Math.max(1, Math.round(t.FW)), t.FH = Math.max(1, Math.round(t.FH));
			}
		},
		SendPHP: function(t) {
			if (!this.arg.uploadUrl) this.SendUserMsg("请先在 init 的 uploadUrl 中配置截图接口地址", 3e3, 1, "#fbeb61", "#3a414c", !1);
			else if (this.HTML5.lock) this.SendUserMsg("特效处理中，请稍等...", 1500, 1, "#fbeb61", "#3a414c", !1);
			else {
				var n = this, r, i = this.HTML5, a, o;
				this.SendUserMsg("正在为你处理截图，稍等...", 0, 2, "#fbeb61", "#3a414c", !0, !0, function() {
					try {
						i.BOLBID && i.URL.revokeObjectURL(i.BOLBID), r = n.CoordinateData();
						var s = i.CanvasBlob(r, n);
						if (o = n.ExtendSubmitData(t, r, s), typeof n.arg.beforeSubmit == "function") {
							var c = n.arg.beforeSubmit(o, n);
							if (c === !1) {
								n.SendUserMsg("已取消提交", 1500, 1, "#fbeb61", "#3a414c", !1);
								return;
							}
							c && typeof c == "object" && (o = c);
						}
						n.ApplySubmitData(o, r);
						var l = null;
						o.UpFile && o.UpFile !== s && Object.prototype.toString.call(o.UpFile) === "[object Blob]" && (l = o.UpFile), a = i.CanvasImg(r, o, n, l);
					} catch {
						n.SendUserMsg("错误：切割图片时严重报错,请更换浏览器试试，或者换张图片", 5e3, 0, "#f4102b", "#fff", !1);
						return;
					}
					n.MyAjax.carry({
						url: n.arg.uploadUrl,
						data: a,
						type: "POST",
						timeout: 9e4,
						async: !0,
						lock: !0,
						complete: !1,
						success: function(t) {
							t = e.ShearPhoto.JsonString.StringToJson(t), t === !1 ? n.SendUserMsg("错误：请保证后端环境运行正常", 5e3, 0, "#f4102b", "#fff", !1) : t.erro ? n.SendUserMsg("错误：" + t.erro, 5e3, 0, "#f4102b", "#fff", !1) : (n.runImgUrl = !1, typeof n.complete == "function" ? n.complete(t) : n.renderComplete(t), n.emit("complete", t), delete n.HTML5.Images);
						},
						error: function(e) {
							n.SendUserMsg("错误：连接后端失败，可能原因，超时！或者后端环境无法运行", 5e3, 0, "#f4102b", "#fff", !1);
						},
						cache: !1
					});
				});
			}
		},
		DivDown: function(e) {
			var t = this, n = 1, r = 1, i = "NO", a = "NO", o, s, c, l, u, d, f;
			return function(p) {
				var m = p.button, h = typeof m, g, _;
				if (p.preventDefault && p.preventDefault(), h === "number" ? (t.eveMold = [
					"mousedown",
					"mousemove",
					"mouseup",
					function(e, t) {
						return e[t];
					}
				], g = p.clientX, _ = p.clientY) : (t.eveMold = [
					"touchstart",
					"touchmove",
					"touchend",
					function(e, t) {
						return e.touches[0][t];
					}
				], g = p.touches[0].clientX, _ = p.touches[0].clientY), m < 2 || h !== "number") {
					switch (c = t.formAllW, l = t.formAllH, d = t.formParent, u = t.formLeft, f = t.formTop, e) {
						case "BottomRight":
							o = t.relatW - u, s = t.relatH - f, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setWHfalse, t.PointerShape("nw-resize");
							break;
						case "TopRight":
							r = -1, a = "TT", o = t.relatW - u, s = f + t.formAllH, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setWHfalse, t.PointerShape("ne-resize");
							break;
						case "Bottomleft":
							n = -1, i = "LL", o = u + t.formAllW, s = t.relatH - f, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setWHfalse, t.PointerShape("ne-resize");
							break;
						case "Topleft":
							r = n = -1, i = "LL", a = "TT", o = u + t.formAllW, s = f + t.formAllH, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setWHfalse, t.PointerShape("nw-resize");
							break;
						case "Topmiddle":
							i = "ML";
							var v = u, y = t.relatW - v - t.formAllW;
							o = Math.min(v, y) * 2 + t.formAllW, a = "TT", s = f + t.formAllH, r = -1, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setHfalse, t.PointerShape("n-resize");
							break;
						case "leftmiddle":
							r = n = -1, o = u + t.formAllW;
							var b = f, x = t.relatH - b - t.formAllH;
							s = Math.min(b, x) * 2 + t.formAllH, a = "MT", i = "LL", t.drawfun = t.arg.proportional[0] ? t.setWtrue : t.setWfalse, t.PointerShape("e-resize");
							break;
						case "Rightmiddle":
							o = t.relatW - u;
							var b = f, x = t.relatH - b - t.formAllH;
							s = Math.min(b, x) * 2 + t.formAllH, a = "MT", t.drawfun = t.arg.proportional[0] ? t.setWtrue : t.setWfalse, t.PointerShape("e-resize");
							break;
						case "Bottommiddle":
							var v = u, y = t.relatW - v - t.formAllW;
							o = Math.min(v, y) * 2 + t.formAllW, s = t.relatH - f, t.drawfun = t.arg.proportional[0] ? t.setHtrue : t.setHfalse, i = "ML", t.PointerShape("n-resize");
					}
					var S = g - n * c, C = _ - r * l;
					typeof t.DomMoveEve == "function" && t.delEvent(document, t.eveMold[1], t.DomMoveEve), t.DomMoveEve = t.DomMove(t, this, S, C, n, r, d, o, s, i, a), t.addEvent(document, t.eveMold[1], t.DomMoveEve);
				} else t.DomUp(this)();
				return !1;
			};
		}
	}, e.ShearPhoto.MINGGE = function(e) {
		if (typeof e == "function") {
			if (document.readyState !== "loading") e();
			else {
				var t = function() {
					document.removeEventListener("DOMContentLoaded", t, !1), e();
				};
				document.addEventListener("DOMContentLoaded", t, !1);
			}
		}
	}, e.ShearPhoto.MoveDiv = function() {
		this.arg = [], this.ReckonWH = this.DivW = this.DivH = this.selectionempty = this.DivDownEVe = this.DomMoveEve = this.DomUpEve = this.eveMold = !1;
	}, e.ShearPhoto.MoveDiv.prototype = {
		ZeroSetting: function() {
			var t = this.HTML5.getLT(this.arg.form), n = parseFloat(t[0]), r = parseFloat(t[1]), i = this._size_(e, !0), a = function() {}, o = function() {}, s = !1;
			if (isNaN(n) || (s = !0, this.HTML5.setL(this.arg.form, 0), a = function(e, t) {
				e < 0 && (e = 0), this_.HTML5.setL(t, n - e + "px");
			}), isNaN(r) || (s = !0, this.HTML5.setT(this.arg.form, 0), o = function(e, t) {
				e < 0 && (e = 0), this_.HTML5.setT(t, r - e + "px");
			}), s === !0) {
				var c = this._size_(e, !0);
				a(i.W - c.W, this.arg.form), o(i.H - c.H, this.arg.form);
			}
		},
		reckon: function(t, n) {
			this._size_(t);
			var r = this;
			n === !0 && this.addEvent(e, "resize", function() {
				r.ZeroSetting(), r._size_(t), r.arg.MoveWidth = r.ReckonWH.W, r.arg.MoveHeight = r.ReckonWH.H, r.SetCenter(r.arg);
			});
		},
		_size_: function(t, n) {
			var r, i, a;
			if (t === e) {
				var o = document.documentElement;
				r = o.clientWidth, i = o.clientHeight, a = {
					W: Math.max(o.scrollWidth, r),
					H: Math.max(o.scrollHeight, i),
					CW: r,
					CH: i
				};
			} else r = t.offsetWidth, i = t.offsetHeight, a = {
				W: r,
				H: i,
				CW: r,
				CH: i
			};
			if (n === !0) return a;
			this.ReckonWH = a;
		},
		DomUp: function(t) {
			var n = this;
			return function() {
				return typeof n.DomMoveEve == "function" && n.delEvent(document, n.eveMold[1], n.DomMoveEve), typeof n.DomUpEve == "function" && (n.delEvent(document, n.eveMold[2], n.DomUpEve), n.delEvent(e, n.eveMold[2], n.DomUpEve), n.delEvent(e, "blur", n.DomUpEve)), !1;
			};
		},
		DivWHFun: function() {
			this.DivW = this.arg.form.offsetWidth, this.DivH = this.arg.form.offsetHeight;
		},
		DomMove: function(t, n, r, i, a, o) {
			var s = t.arg.form, c = t.DivW, l = t.DivH, u, d = function() {}, f = t.arg.shifting = Object.prototype.toString.call(t.arg.shifting) === "[object Array]" && t.arg.shifting.length > 1 ? t.arg.shifting : [0, 0], p = t.arg.MoveWidth - f[0], m = t.arg.MoveHeight - f[1];
			typeof t.DomUpEve == "function" && (t.delEvent(document, t.eveMold[2], t.DomUpEve), t.delEvent(e, t.eveMold[2], t.DomUpEve), t.delEvent(e, "blur", t.DomUpEve)), t.DomUpEve = t.DomUp(n), t.addEvent(document, t.eveMold[2], t.DomUpEve), t.addEvent(e, t.eveMold[2], t.DomUpEve), t.addEvent(e, "blur", t.DomUpEve);
			var h = p - c, g = m - l, _, v, y, b, x = 0, S;
			return typeof t.arg.MoveFun == "function" && (d = t.arg.MoveFun), u = [h, g], function(e) {
				if (t.pinchActive) return !1;
				if (e.button > 1) return t.DomUp(this)(), !1;
				if (y = t.eveMold[3](e, "clientX"), b = t.eveMold[3](e, "clientY"), e.touches) {
					if (e.cancelable && e.preventDefault && e.preventDefault(), S = Date.now(), S - x < 15) return !1;
					x = S;
				} else t.selectionempty();
				return _ = y - r, v = b - i, _ = _ < -f[0] ? -f[0] : _, _ = _ > h ? h : _, v = v < -f[1] ? -f[1] : v, v = v > g ? g : v, t.HTML5.setLT(s, _ + "px", v + "px"), d(_, v, u), !1;
			};
		},
		DivDown: function() {
			var e = this;
			return function(t) {
				var n = t.button, r = typeof n, i, a;
				if (t.preventDefault && t.preventDefault(), r === "number" ? (e.eveMold = [
					"mousedown",
					"mousemove",
					"mouseup",
					function(e, t) {
						return e[t];
					}
				], i = t.clientX, a = t.clientY) : (e.eveMold = [
					"touchstart",
					"touchmove",
					"touchend",
					function(e, t) {
						return e.touches[0][t];
					}
				], i = t.touches[0].clientX, a = t.touches[0].clientY), n < 2 || r !== "number") {
					var o = e.HTML5.getLT(e.arg.form), s = parseFloat(o[0]), c = parseFloat(o[1]), l = i - s, u = a - c;
					typeof e.arg.DivDownFun == "function" && e.arg.DivDownFun(e), typeof e.DomMoveEve == "function" && e.delEvent(document, e.eveMold[1], e.DomMoveEve), e.DomMoveEve = e.DomMove(e, this, l, u, s, c), e.addEvent(document, e.eveMold[1], e.DomMoveEve);
				} else e.DomUp(this)();
				return !1;
			};
		},
		ShearPhotoDown: function(e, t) {
			this.addEvent(e, "mousedown", t), this.addEvent(e, "touchstart", t);
		},
		delShearPhotoDown: function(e, t) {
			this.delEvent(e, "mousedown", t), this.delEvent(e, "touchstart", t);
		},
		et: function() {
			for (var e = this.arg.cursor || "move", t = 0; t < this.arg.to.length; t++) typeof this.DivDownEVe == "function" ? this.delShearPhotoDown(this.arg.to[t], this.DivDownEVe) : this.DivDownEVe = this.DivDown(), this.ShearPhotoDown(this.arg.to[t], this.DivDownEVe), this.arg.to[t].style.cursor = e;
		},
		delDownEve: function() {
			for (var e = 0; e < this.arg.to.length; e++) typeof this.DivDownEVe == "function" && this.delShearPhotoDown(this.arg.to[e], this.DivDownEVe);
		},
		setdiv: function(e, t, n, r) {
			if (typeof r.centerFront == "function") {
				var i = r.centerFront();
				t = i[0], n = i[1];
			}
			var a = Math.round((n - this.DivH) * .5);
			a = a < 0 ? 0 : a;
			var o = Math.round((t - this.DivW) * .5);
			o = o < 0 ? 0 : o, this.HTML5.setLT(e, o + "px", a + "px"), typeof r.centerfun == "function" && r.centerfun(o, a, this);
		},
		addEvent: function(e, t, n) {
			if (t === "touchmove" || t === "touchstart") try {
				e.addEventListener(t, n, { passive: !1 });
				return;
			} catch {}
			e.addEventListener(t, n, !1);
		},
		delEvent: function(e, t, n) {
			e.removeEventListener(t, n, !1);
		},
		SetCenter: function(e) {
			if (e.center) {
				if (e.center === 1) var t = this.ReckonWH.CW, n = this.ReckonWH.CH;
				else var r = this._size_(e.center, !0), t = r.CW, n = r.CH;
				this.setdiv(e.form, t, n, e);
			}
		},
		run: function(e) {
			this.arg = e, this.DivW = e.form.offsetWidth, this.DivH = e.form.offsetHeight, this.SetCenter(e), typeof e.zIndex == "number" && (e.form.style.zIndex = e.zIndex), this.et();
		}
	}, e.ShearPhoto.JsonString = {
		_json_: null,
		JsonToString: function(t) {
			try {
				if (e.JSON && e.JSON.stringify) return e.JSON.stringify(t);
				this._json_ = [], this._read_(t, !0);
				var n = this._json_.join("");
				return n = n.replace(/,([\}\]])/g, function(e, t) {
					return t;
				}), this._json_ = null, n;
			} catch (e) {
				return alert("发生错误，错误代码--" + e), "";
			}
		},
		StringToJson: function(t) {
			if (typeof t != "string") alert("请传入JSON字串符,看清楚demo.html是怎么操作的");
			else try {
				var n;
				if (e.JSON && e.JSON.parse) try {
					n = e.JSON.parse(t);
				} catch {
					n = Function("return (" + t + ")")();
				}
				else n = Function("return (" + t + ")")();
				var r = this._type_(n);
				return r !== "[object Object]" && r !== "[object Array]" ? (alert("严重报错：后端没返回到JSON，而是一串无效字符串。\n\n你是在调试吗？\n\n那么按确定，查看那串无效字符串吧"), alert(t), !1) : n;
			} catch {
				return alert("严重报错：后端没返回到JSON，而是一串无效字符串。\n\n你是在调试吗？\n\n那么按确定，查看那串无效字符串吧"), alert(t), !1;
			}
		},
		_type_: function(e) {
			return typeof e.nodeType == "number" ? "[object document]" : Object.prototype.toString.call(e);
		},
		_addjson_: function(e, t, n, r) {
			var i = {
				"[object Object]": t,
				"[object Array]": n
			};
			this._json_.push(i[e]);
		},
		_addstring_: function(e) {
			var t = typeof e;
			if (t === "string") return "\"" + e + "\"";
			if (t === "number") return e;
			var n = this._type_(e);
			return n === "[object Object]" || n === "[object Array]" ? !1 : "\"\"";
		},
		_read_: function(e, t) {
			var n = this._type_(e);
			if (t && n !== "[object Object]" && n !== "[object Array]") return alert("你传入不是数组或JSON,看清楚demo.html是怎么操作的"), this._json_ = null, !1;
			for (var r in this._addjson_(n, "{", "[", t), e) if (e.constructor.prototype[r] === void 0) {
				var i = this._addstring_(e[r]);
				typeof i == "boolean" ? (this._addjson_(n, "\"" + r + "\":", ""), this._read_(e[r], !1)) : this._addjson_(n, "\"" + r + "\":" + i + ",", i + ",");
			}
			t = t ? "" : ",", this._addjson_(n, "}" + t, "]" + t);
		}
	}, e.ShearPhoto.MyAjax = function() {
		this.serverdata = this.erromsg = this.timeout = this.stop = this.xmlhttp = !1, this.transit = !0;
	}, e.ShearPhoto.MyAjax.prototype.handle = function(e, t) {
		if (e.readyState == 4) {
			if (this.stop === !0) return;
			if (this.transit = !0, t.timeout && t.async && (clearTimeout(this.timeout), this.timeout = !1), e.status == 200) {
				var n = this.serverdata = e.responseText.replace(/(^\s*)|(\s*$)/g, "");
				typeof t.success == "function" && t.success(n);
			} else this.erromsg = e.status, typeof t.error == "function" && t.error(e.status);
		} else if (e.readyState == 0) {
			if (this.stop === !0) return;
			t.timeout && t.async && (clearTimeout(this.timeout), this.timeout = !1), this.erromsg = e.readyState, this.transit = !0, typeof t.error == "function" && t.error(e.readyState);
		}
	}, e.ShearPhoto.MyAjax.prototype.out = function(e) {
		this.transit = !0, this.erromsg = 504, this.stop = !0, typeof e.error == "function" && e.error(504);
	}, e.ShearPhoto.MyAjax.prototype.carry = function(e) {
		if (e.lock && !this.transit) return !1;
		this.transit = !1, this.stop = this.erromsg = !1;
		var t = new XMLHttpRequest();
		e.type = e.type.toUpperCase();
		var n = function() {};
		typeof e.data == "string" ? (e.data = e.data.replace(/(^\s*)|(\s*$)/g, ""), n = function() {
			t.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		}) : Object.prototype.toString.call(e.data) === "[object FormData]" ? (typeof e.progress == "function" && t.upload.addEventListener("progress", e.progress, !1), e.type = "POST") : (e.data = "", n = function() {
			t.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		});
		var r = e.data == "" ? [null, ""] : [e.data, "?" + e.data], i = this;
		typeof e.complete == "function" && e.complete(), e.timeout && e.async && (this.timeout = setTimeout(function() {
			i.out(e);
		}, e.timeout)), e.async === !0 && (t.onreadystatechange = function() {
			i.handle(t, e);
		});
		try {
			e.type === "POST" ? (t.open("POST", e.url, e.async), n()) : (t.open("GET", e.url + r[1], e.async), e.cache === !0 || t.setRequestHeader("If-Modified-Since", "0"));
		} catch {
			this.erromsg = 505, e.timeout && e.async && (clearTimeout(this.timeout), this.timeout = !1), this.transit = !0, typeof e.error == "function" && e.error(505);
			return;
		}
		t.send(r[0]), e.async === !1 && i.handle(t, e);
	}, e.ShearPhoto.frameUpImg = function(e) {
		this.FORM = e.FORM, this.upfile = this.FORM.UpFile, this.options = e, this.upfileclick = !1, typeof e.erro != "function" && (e.erro = function() {}), this.parentNodes = this.upfile.parentNode;
	}, e.ShearPhoto.frameUpImg.prototype = {
		inArray: function(e, t) {
			if (t.indexOf) return t.indexOf(e);
			for (var n = 0, r = t.length; n < r; n++) if (t[n] === e) return n;
			return -1;
		},
		DelCreateUpfile: function() {
			var e = this.upfile.onchange;
			this.upfile.onchange = this.upfile.onclick = null, this.parentNodes.removeChild(this.upfile);
			var t = document.createElement("input");
			t.setAttribute("type", "file"), t.setAttribute("name", "UpFile"), this.parentNodes.appendChild(t), this.upfile = t, this.upfile.onchange = e, this.upfile.onclick = this.upfileclick;
		},
		Upsubmit: function(t) {
			try {
				var n = t.value.split(".");
				if (n = Object.prototype.toString.call(n) === "[object Array]" ? n[n.length - 1] : "", this.inArray(n.toLowerCase(), this.options.UpType) == -1) {
					this.DelCreateUpfile(), this.options.erro("请选择正确图片类型");
					return;
				}
				var r = t.files, i;
				if (!r || !e.FileReader) {
					this.DelCreateUpfile(), this.options.erro("当前浏览器不支持 HTML5 上传，请升级浏览器");
					return;
				}
				if (r = r[0], r.type && (i = r.type === "image/gif" ? "image/jpeg" : r.type, this.options.HTML5.ImagesType = i), r.size <= 0) {
					this.DelCreateUpfile(), this.options.erro("错误：不能选择空字节文件");
					return;
				}
				if (r.size > this.options.HTML5FilesSize * 1024 * 1024) {
					this.DelCreateUpfile(), this.options.erro("错误：HTML5上传不能大于" + this.options.HTML5FilesSize + "M");
					return;
				}
				var a = this;
				typeof this.options.preced == "function" && this.options.preced(function() {
					var e = new FileReader();
					e.onload = function() {
						a.DelCreateUpfile(), a.options.HTML5.zipImg(this.result, a.options.HTML5ZIP, i, function(t) {
							typeof a.fun == "function" && a.fun({ success: t }, !0), e = null;
						});
					}, e.readAsDataURL(r);
				});
			} catch {
				this.DelCreateUpfile(), this.options.erro("你选择了非图片类型，或 图片路径有误");
				return;
			}
		},
		run: function(e) {
			var t = this;
			this.fun = e, this.upfile.onclick = this.upfileclick = function() {
				typeof t.options.fileClick == "function" && t.options.fileClick();
			}, this.upfile.onchange = function() {
				if (this.value == "") return !1;
				this.onclick = function() {
					return !1;
				}, t.Upsubmit(this);
			};
		}
	}, e.ShearPhoto.Camera = function(e, t) {
		this.container = e, this.options = t || {}, this.stream = null, this.video = null, this.facingMode = this.options.facingMode || "user";
	}, e.ShearPhoto.Camera.prototype = {
		open: function(t) {
			var n = this, r;
			t = typeof t == "function" ? t : function() {}, !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia ? t(/* @__PURE__ */ Error("当前浏览器不支持 H5 拍照，请升级浏览器")) : this.container ? (this.close(), r = document.createElement("video"), r.autoplay = !0, r.muted = !0, r.setAttribute("playsinline", ""), r.setAttribute("webkit-playsinline", ""), r.style.width = "100%", r.style.height = "100%", r.style.objectFit = "contain", r.style.background = "#000", this.container.appendChild(r), this.video = r, navigator.mediaDevices.getUserMedia({
				video: {
					width: { ideal: this.options.width || 1280 },
					height: { ideal: this.options.height || 960 },
					facingMode: this.facingMode
				},
				audio: !1
			}).then(function(i) {
				n.stream = i, "srcObject" in r ? r.srcObject = i : r.src = (e.URL || e.webkitURL).createObjectURL(i);
				var a = function() {
					r.videoWidth && r.videoHeight && n.container.parentNode && (n.container.parentNode.style.aspectRatio = r.videoWidth + " / " + r.videoHeight);
				};
				r.onloadedmetadata = a, a();
				var o = r.play();
				o && typeof o.catch == "function" && o.catch(function() {}), t(null);
			}).catch(function(e) {
				n.close(), t(e || /* @__PURE__ */ Error("摄像头打开失败"));
			})) : t(/* @__PURE__ */ Error("拍照容器不存在"));
		},
		snap: function() {
			var e = this.video, t, n, r, i, a, o, s, c;
			return e ? (t = e.videoWidth || this.options.width || 640, n = e.videoHeight || this.options.height || 480, r = this.options.snapMax || 0, i = r > 0 ? Math.min(1, r / Math.max(t, n)) : 1, a = Math.round(t * i), o = Math.round(n * i), s = document.createElement("canvas"), s.width = a, s.height = o, c = s.getContext("2d"), this.options.mirror && this.facingMode === "user" && (c.translate(a, 0), c.scale(-1, 1)), c.drawImage(e, 0, 0, a, o), {
				dataURL: s.toDataURL(this.options.type || "image/jpeg", this.options.quality || .9),
				width: a,
				height: o
			}) : !1;
		},
		switchCamera: function(e) {
			this.facingMode = this.facingMode === "user" ? "environment" : "user", this.close(), this.open(e);
		},
		close: function() {
			var e, t;
			if (this.stream) {
				for (e = this.stream.getTracks ? this.stream.getTracks() : this.stream.getVideoTracks(), t = 0; t < e.length; t++) e[t].stop();
				this.stream = null;
			}
			this.video &&= (this.video.parentNode && this.video.parentNode.removeChild(this.video), null), this.container && (this.container.innerHTML = "");
		}
	}, e.ShearPhoto.loadEffects = function(t) {
		var n = e.ShearPhoto;
		return t ? n.psLib ? Promise.resolve(n) : (n._effectsLoading ||= new Promise(function(e, r) {
			var i = document.createElement("script");
			i.async = !0, i.src = t + "js/alloyimage.js", i.onload = function() {
				n.psLib ? e(n) : r(/* @__PURE__ */ Error("alloyimage.js 加载后未找到 psLib"));
			}, i.onerror = function() {
				r(/* @__PURE__ */ Error("alloyimage.js 加载失败：" + i.src));
			}, (document.head || document.body).appendChild(i);
		}).catch(function(e) {
			throw n._effectsLoading = null, e;
		}), n._effectsLoading) : Promise.reject(/* @__PURE__ */ Error("relativeUrl 未配置，无法加载特效引擎"));
	}, e.ShearPhoto.effectWorker = {
		worker: !1,
		pending: {},
		uid: 0,
		supported: function() {
			return !!(typeof Worker < "u" && typeof createImageBitmap == "function" && typeof OffscreenCanvas < "u" && typeof URL < "u" && URL.createObjectURL);
		},
		get: function(e) {
			if (!e) return !1;
			if (this.worker) return this.worker;
			if (!this.supported()) return !1;
			try {
				var t = new Worker(e + "js/effects-worker.js"), n = this;
				return t.onmessage = function(e) {
					var t = e.data, r = n.pending[t.id];
					r && (delete n.pending[t.id], t.error ? r.reject(Error(t.error)) : r.resolve(t.blob));
				}, t.onerror = function(e) {
					for (var r in n.pending) n.pending[r].reject(Error(e.message || "特效 Worker 运行失败"));
					n.pending = {};
					try {
						t.terminate();
					} catch {}
					n.worker = !1;
				}, this.worker = t, t;
			} catch {
				return this.worker = !1, !1;
			}
		},
		apply: function(e, t, n, r, i) {
			var a = this.get(i);
			if (!a) return Promise.reject(/* @__PURE__ */ Error("Worker 不可用"));
			var o = this, s = ++this.uid;
			return createImageBitmap(e).then(function(e) {
				return new Promise(function(i, c) {
					if (o.worker !== a) c(/* @__PURE__ */ Error("Worker 已退出"));
					else {
						var l = setTimeout(function() {
							var e, t;
							if (o.pending[s]) {
								e = /* @__PURE__ */ Error("特效 Worker 超时"), e.code = "EFFECT_TIMEOUT";
								try {
									a.terminate();
								} catch {}
								for (t in o.worker === a && (o.worker = !1), o.pending) Object.prototype.hasOwnProperty.call(o.pending, t) && o.pending[t].reject(e);
								o.pending = {};
							}
						}, 15e3);
						o.pending[s] = {
							resolve: function(e) {
								clearTimeout(l), i(e);
							},
							reject: function(e) {
								clearTimeout(l), c(e);
							}
						};
						try {
							a.postMessage({
								id: s,
								name: t,
								type: n,
								quality: r,
								bitmap: e
							}, [e]);
						} catch (e) {
							delete o.pending[s], clearTimeout(l), c(e);
						}
					}
				});
			});
		}
	};
})(window);

//# sourceMappingURL=ShearPhoto-SiSlgkNt.js.map