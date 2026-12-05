/*!
 * ShearPhoto 3.0
 * 开发：明哥（大头仔），2026 年
 * 联系方式：QQ 399195513
 * 许可证：MIT
 * 二次开发请保留本版权注释。
 */

/*--------------------------拉伸，截图.HTML5的压缩，剪图的处理核心部份-----------------------------------------------------------------------------*/
/*使用 IIFE 隔离插件内部变量，避免向用户页面泄漏全局变量*/
(function(window) {
"use strict";
var shearPhotoUID = 0;
/*移动端左侧特效栏预留宽度，需与 ShearPhoto.css 中 .sp-effects 的 104px 保持一致*/
var MOBILE_EFFECTS_WIDTH = 104;

function shearClone(source) {
	var target = {},
		key;
	for (key in source) {
		if (Object.prototype.hasOwnProperty.call(source, key)) {
			target[key] = source[key];
		}
	}
	return target;
}

/*补全相对路径；绝对地址、根路径、data/blob 原样返回*/
function resolveUrl(base, url) {
	url = String(url || "");
	if (/^(https?:)?\/\//i.test(url) || url.charAt(0) === "/" || /^(data|blob):/i.test(url)) {
		return url;
	}
	return base + url;
}

/*取挂载容器可用宽度；容器未渲染时回退到视口宽度*/
function getContainerWidth(container) {
	var el = container,
		width = 0;
	if (typeof el === "string") {
		el = document.getElementById(el);
	} else if (el && el.jquery) {
		el = el[0];
	}
	if (el && el.clientWidth) {
		width = el.clientWidth;
		var cs = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
		if (cs) {
			width -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
		}
	}
	if (!width) {
		width = (document.documentElement.clientWidth || window.innerWidth || 0) - 32;
	}
	return Math.max(0, width);
}

/*className 判读与增删，统一维护移动端/完成态的状态类名*/
function hasClass(el, name) {
	return !!el && typeof el.className === "string" && (" " + el.className + " ").indexOf(" " + name + " ") > -1;
}

function addClass(el, name) {
	if (el && typeof el.className === "string" && !hasClass(el, name)) {
		el.className = el.className ? el.className + " " + name : name;
	}
}

function removeClass(el, name) {
	if (hasClass(el, name)) {
		el.className = (" " + el.className + " ").replace(" " + name + " ", " ").replace(/^\s+|\s+$/g, "");
	}
}

/*是否处于移动端布局：按视口和挂载容器中较小的宽度判断，等于断点也算移动端*/
function isMobileLayout(arg, containerWidth) {
	var breakpoint = arg.mobileBreakpoint > 0 ? arg.mobileBreakpoint : 760,
		viewport = document.documentElement.clientWidth || window.innerWidth || 0,
		width;
	if (arg.mobile === false) return false;
	width = containerWidth > 0 && viewport > 0 ? Math.min(containerWidth, viewport) : (containerWidth || viewport);
	return width > 0 && width <= breakpoint;
}

/*特效栏当前是否真正显示；未显示时不占用移动端宽度，避免右侧留白*/
function effectsVisible(arg) {
	var effects = arg.Effects;
	if (arg.HTML5Effects === false || !effects || !effects.ownerDocument) return false;
	return window.getComputedStyle(effects, null).display !== "none";
}

/*仅在值变化时写 CSS 变量，避免 resize 期间反复触发样式计算*/
function setMobileVar(widget, name, value) {
	if (value === null) {
		if (widget.style.getPropertyValue(name)) widget.style.removeProperty(name);
	} else if (widget.style.getPropertyValue(name) !== value) {
		widget.style.setProperty(name, value);
	}
}

/*移动端工具条宽度：跟随特效栏 + 编辑区的实际宽度，避免宽屏时旋转按钮飞出编辑区*/
function syncMobileRowWidth(arg, widget) {
	var width;
	if (!arg || !widget) return;
	if (!arg.mobileUI) {
		setMobileVar(widget, "--sp-mobile-row-width", null);
		return;
	}
	width = (effectsVisible(arg) ? MOBILE_EFFECTS_WIDTH : 0) + (parseFloat(arg.scopeWidth) || 0);
	if (width > 0) setMobileVar(widget, "--sp-mobile-row-width", Math.round(width) + "px");
}

/*移动端选图区尺寸：宽度受 mobileScopeWidth、高度受 mobileEffectsHeight 限制*/
function syncMobileSelectSize(arg, widget) {
	if (!arg || !widget) return;
	var width = parseFloat(arg.mobileScopeWidth) || 0,
		height = parseFloat(arg.mobileEffectsHeight) || 0;
	if (!arg.mobileUI) {
		setMobileVar(widget, "--sp-mobile-select-width", null);
		setMobileVar(widget, "--sp-mobile-select-height", null);
		return;
	}
	setMobileVar(widget, "--sp-mobile-select-width", width > 0 ? Math.round(width) + "px" : null);
	setMobileVar(widget, "--sp-mobile-select-height", height > 0 ? Math.round(height) + "px" : null);
}

/*桌面端插件自身占用的宽度：特效栏 + 即时预览 + 间距*/
function pluginChromeWidth(arg) {
	var chrome = 0,
		preview = arg.preview,
		i;
	if (arg.HTML5Effects !== false) chrome += 125;
	if (Object.prototype.toString.call(preview) === "[object Array]") {
		chrome += 8;
		for (i = 0; i < preview.length; i++) {
			chrome += (parseFloat(preview[i]) || 0) + 20;
		}
	} else if (arg.HTML5Effects !== false) {
		/*没有即时预览时，特效栏和截图区之间仍有 10px 间距和 2px 边框*/
		chrome += 8;
	}
	return chrome + 4;
}

/*支持 scopeWidth / scopeHeight 传百分比；scopeHeight 的百分比以 scopeWidth 为参照*/
function resolveScopeSize(arg, containerWidth) {
	var width = NaN,
		height = NaN,
		shrink = 0,
		limit,
		cachedWidth = containerWidth || 0;
	containerWidth = cachedWidth;
	if (typeof arg.scopeWidth === "string" && arg.scopeWidth.indexOf("%") > -1) {
		containerWidth = cachedWidth || getContainerWidth(arg.container);
		width = containerWidth * (parseFloat(arg.scopeWidth) || 0) / 100;
	} else if (arg.scopeWidth !== undefined && arg.scopeWidth !== null && arg.scopeWidth !== "") {
		width = parseFloat(arg.scopeWidth);
	}
	if (!isNaN(width) && width > 0) {
		/*桌面端不超过可用编辑宽度，避免特效栏和预览把截图区挤到下一行*/
		if (!containerWidth) containerWidth = getContainerWidth(arg.container);
		if (!isMobileLayout(arg, containerWidth)) {
			limit = containerWidth - pluginChromeWidth(arg);
			if (limit > 0 && limit < width) {
				shrink = limit / width;
				width = limit;
			}
		}
		arg.scopeWidth = Math.max(140, Math.round(width));
	}
	if (typeof arg.scopeHeight === "string" && arg.scopeHeight.indexOf("%") > -1) {
		height = arg.scopeWidth * (parseFloat(arg.scopeHeight) || 0) / 100;
	} else if (arg.scopeHeight !== undefined && arg.scopeHeight !== null && arg.scopeHeight !== "") {
		height = parseFloat(arg.scopeHeight);
	}
	if (!isNaN(height) && height > 0) {
		/*没有显式指定高度时，宽度被容器压缩后按原比例同步高度，避免默认正方形被拉长*/
		if (!arg._spHeightExplicit && shrink > 0) height *= shrink;
		arg.scopeHeight = Math.round(height);
	}
}

/*小屏自适应：按挂载容器宽度收缩编辑区，保持宽高比例*/
function fitViewport(arg, containerWidth) {
	var maxWidth, ratio, i;
	containerWidth = containerWidth || getContainerWidth(arg.container);
	if (!isMobileLayout(arg, containerWidth)) return false;
	/*移动端截图效果面板固定在左侧，预留一列宽度，避免挤压溢出*/
	maxWidth = Math.max(1, containerWidth - (effectsVisible(arg) ? MOBILE_EFFECTS_WIDTH : 0));
	if (arg.mobileScopeWidth > 0 && maxWidth > arg.mobileScopeWidth) {
		maxWidth = arg.mobileScopeWidth;
	}
	maxWidth = Math.round(maxWidth);
	/*移动端始终按可用宽度铺满，避免右侧留白*/
	if (maxWidth !== arg.scopeWidth) {
		ratio = arg.scopeHeight / arg.scopeWidth;
		arg.scopeWidth = maxWidth;
		arg.scopeHeight = Math.max(1, Math.round(maxWidth * ratio));
	}
	if (Object.prototype.toString.call(arg.preview) === "[object Array]") {
		arg.preview = arg.preview.slice(0);
		for (i = 0; i < arg.preview.length; i++) {
			if (arg.preview[i] > arg.scopeWidth - 20) {
				arg.preview[i] = arg.scopeWidth - 20;
			}
		}
	}
	return true;
}

window.ShearPhoto = function() {
	this.transform = this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = false;
	this.pinchActive = false;
	this.pinchState = false;
	this.DivDownEVe = {};
	this._events = {};
	this.uid = ++shearPhotoUID;
	/*随机后缀，避免与用户页面已有 id 冲突*/
	this.idPrefix = "shearphoto" + this.uid + "_" + Math.random().toString(36).slice(2, 7) + "_";
	this.transformFun();
	this.selectionempty = function() {
		window.getSelection().removeAllRanges();
	};
	this.MyAjax = new window.ShearPhoto.MyAjax();
	/*每个实例独占 HTML5 / preview，避免多实例共享状态*/
	this.HTML5 = shearClone(window.ShearPhoto.prototype.HTML5);
	this.HTML5.canvas = false;
	this.HTML5.Images = false;
	this.HTML5.ImagesType = "image/jpeg";
	this.HTML5.HTML5MAX = false;
	this.HTML5.lock = false;
	this.HTML5.PhotoHTML5True = false;
	this.HTML5.BOLBID = false;
	this.HTML5.Aclick = false;
	this.HTML5.artwork = false;
	this.HTML5.effectCache = {};
	/*特效任务版本号：换图、重选、销毁时递增，丢弃旧图片的迟到结果*/
	this.HTML5.effectToken = 0;
	this.preview = shearClone(window.ShearPhoto.prototype.preview);
	this.preview.isW = [];
	this.preview.isH = [];
	this.preview.dom = false;
	this.preview.domWidth = 0;
	this.preview.domimg = false;
	this.preview.WH = [];
	this.preview.parentNodes = false;
	this.preview.arg = false;
	this.preview.EffTrue = false;
};

/*插件默认参数：container、relativeUrl、uploadUrl 必填，其余按需覆盖*/
window.ShearPhoto.defaults = {
	/*必填：静态资源（images、js）目录，不自动推断*/
	relativeUrl: "",
	traverse: true,
	translate3d: false,
	/*移动端自适应：默认开启，按容器宽度收缩编辑区*/
	mobile: true,
	mobileBreakpoint: 760,
	/*移动端编辑区最大宽度，默认 500；0 表示不额外限制*/
	mobileScopeWidth: 500,
	/*移动端截图效果栏最大高度，默认 500；0 表示与编辑区等高*/
	mobileEffectsHeight: 500,
	/*移动端是否显示即时预览，默认隐藏*/
	mobilePreview: false,
	HTML5MAX: 800,
	HTML5Quality: 1,
	HTML5FilesSize: 50,
	HTML5Effects: true,
	/*是否显示“选择照片”入口，默认开启*/
	selectImage: true,
	/*是否显示“拍摄照片”入口，默认开启；页面内摄像头需要 HTTPS 或 localhost*/
	camera: true,
	HTML5ZIP: [800, 1],
	preview: [150],
	scopeWidth: 500,
	scopeHeight: 500,
	/*[宽高比, 截框初始宽, 截框初始高]；比例不为 0 时高度按宽度自动换算，第三项高度无效*/
	proportional: [1, 130, 130],
	Min: 50,
	Max: 500,
	backgroundColor: "#000",
	backgroundOpacity: 0.6,
	Border: 0,
	BorderStyle: "solid",
	BorderColor: "#09F",
	/*相册数据；默认空值 false，需要时传入 [{src, url}]*/
	album: false,
	/*后端截图提交地址；必填，不做自动拼接，未配置时保存会提示*/
	uploadUrl: "",
	/*额外提交参数；默认空值 false，需要时再设置对象*/
	extraParams: false,
	/*提交后端前的钩子：可修改提交参数，返回 false 取消本次提交*/
	beforeSubmit: false,
	/*截图完成回调：等价于 photo.complete = fn，也可以直接在 init 里传*/
	complete: false
};

window.ShearPhoto.prototype = {
	transformFun: function() {
		var Imgstyle = document.body.style,
			arr = new Array("MsTransform", "MozTransform", "WebkitTransform", "msTransform", "OTransform", "transform");
		for (var i = 0; i < arr.length; i++) {
			if (arr[i] in Imgstyle) {
				this.transform = arr[i];
				break;
			}
		}
	},
	HTML5: {
		Reg: new RegExp("translate3d\\((.*?)\\)", "i"),
		HTML5LT: function(Transform) {
			if (Transform) {
				this.getLT = function(dom) {
					var domstyleTransform = this.Reg.exec(dom.style[Transform]);
					if (domstyleTransform) {
						return domstyleTransform[1].split(",", 2);
					} else {
						return [0, 0];
					}
				};
				this.setLT = function(dom, L, T) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						txt = "translate3d(" + L + "," + T + ",0)",
						str = domstyleTransform.replace(this.Reg, function(a) {
							RegTrue = false;
							return txt;
						});
					domstyle[Transform] = RegTrue ? domstyleTransform + " " + txt : str;
				};
				this.setL = function(dom, L) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						str = domstyleTransform.replace(this.Reg, function(a, b) {
							RegTrue = false;
							var T = b.split(",", 2)[1];
							return "translate3d(" + L + "," + T + ",0)";
						});
					domstyle[Transform] = RegTrue ? domstyleTransform + " " + "translate3d(" + L + ",0,0)" : str;
				};
				this.setT = function(dom, T) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						str = domstyleTransform.replace(this.Reg, function(a, b) {
							RegTrue = false;
							var L = b.split(",", 2)[0];
							return "translate3d(" + L + "," + T + ",0)";
						});
					domstyle[Transform] = RegTrue ? domstyleTransform + " " + "translate3d(0," + T + ",0)" : str;
				};
			} else {
				this.getLT = function(dom) {
					var domstyle = dom.style;
					return [domstyle.left || 0, domstyle.top || 0];
				};
				this.setLT = function(dom, L, T) {
					var domstyle = dom.style;
					domstyle.left = L, domstyle.top = T;
				};
				this.setL = function(dom, L) {
					dom.style.left = L;
				};
				this.setT = function(dom, T) {
					dom.style.top = T;
				};
			}
		},
		URL: window.URL || window.webkitURL || window.mozURL || window.msURL || false,
		canvas: false,
		Images: false,
		ImagesType: "image/jpeg",
		HTML5MAX: false,
		HandleRotation: function(this_, MyR, SendArry, newcanvas, ctx, p, W, H) {
			var ImgH = this_.ImgOHeight,
				ImgW = this_.ImgOWidth,
				ImgRW, ImgRH, ImgslateX, ImgslateY, MyRR, imgData, arrIMGWH = [Math.ceil(ImgW * p), Math.ceil(ImgH * p)];
			switch (MyR) {
				case 90:
					ImgRW = arrIMGWH[1];
					ImgRH = arrIMGWH[0];
					ImgslateX = 0;
					ImgslateY = ImgRH;
					break;

				case 180:
					ImgRW = arrIMGWH[0];
					ImgRH = arrIMGWH[1];
					ImgslateX = ImgRW;
					ImgslateY = ImgRH;
					break;

				case 270:
					ImgRW = arrIMGWH[1];
					ImgRH = arrIMGWH[0];
					ImgslateX = ImgRW;
					ImgslateY = 0;
					break;
			}
			newcanvas.width = ImgRW;
			newcanvas.height = ImgRH;
			ctx.translate(ImgslateX, ImgslateY);
			ctx.rotate((360 - MyR) * Math.PI / 180);
			ctx.drawImage(this_.arg.ImgMain, 0, 0, ImgW, ImgH, 0, 0, arrIMGWH[0], arrIMGWH[1]);
			imgData = ctx.getImageData(0, 0, ImgRW, ImgRH);
			ctx.clearRect(0, 0, arrIMGWH[0], arrIMGWH[1]);
			ctx.fillStyle = "#FFFFFF";
			ctx.fillRect(0, 0, arrIMGWH[0], arrIMGWH[1]);
			newcanvas.width = SendArry.IW = W;
			newcanvas.height = SendArry.IH = H;
			ctx.putImageData(imgData, -SendArry.X * p, -SendArry.Y * p);
			imgData = null;
		},
		zipImg: function(DataUrl, maxs, type, functions) {
			var Image64 = new Image(),
				this_ = this;
			Image64.onload = function() {
				var newcanvas = document.createElement("canvas"),
					ctx, width = this.width, height = this.height,
					quality = maxs ? maxs[1] : .85,
					done = function(value) {
						typeof functions === "function" && functions(value);
						/*释放画布位图，避免大图压缩后长时间占用内存*/
						newcanvas.width = newcanvas.height = 0;
						Image64 = null;
					},
					fromDataUrl = function() {
						var DATA64 = newcanvas.toDataURL(type, quality);
						if (this_.URL) {
							this_.BOLBID && this_.URL.revokeObjectURL(this_.BOLBID);
							this_.BOLBID = this_.URL.createObjectURL(this_.FormBlob(DATA64));
							done(this_.BOLBID);
						} else {
							done(DATA64);
						}
						DATA64 = null;
					};
				if (maxs) {
					var P = width / height;
					if (width > maxs[0]) {
						width = maxs[0];
						height = Math.round(maxs[0] / P);
					}
					if (height > maxs[0]) {
						height = maxs[0];
						width = Math.round(maxs[0] * P);
						if (width > maxs[0]) {
							width = maxs[0];
							height = Math.round(maxs[0] / P);
						}
					}
				}
				newcanvas.width = width;
				newcanvas.height = height;
				ctx = newcanvas.getContext("2d");
				ctx.fillStyle = "#FFFFFF";
				ctx.fillRect(0, 0, width, height);
				ctx.drawImage(Image64, 0, 0, this.width, this.height, 0, 0, width, height);
				/*优先用 toBlob，避免 toDataURL 生成大段 base64 字符串；不支持时回退*/
				if (this_.URL && newcanvas.toBlob) {
					newcanvas.toBlob(function(blob) {
						if (!blob) return fromDataUrl();
						this_.BOLBID && this_.URL.revokeObjectURL(this_.BOLBID);
						this_.BOLBID = this_.URL.createObjectURL(blob);
						done(this_.BOLBID);
					}, type, quality);
				} else {
					fromDataUrl();
				}
			};
			Image64.src = DataUrl;
			DataUrl = null;
		},
		CtxDrawImage: function(ctx, SendArry, newcanvas, this_) {
			var MyR = SendArry.R,
				arg = this_.arg;
			if (this.HTML5MAX) {
				var W = SendArry.IW,
					WW = W,
					H = SendArry.IH,
					p = W / H;
				W > this.HTML5MAX ? (W = this.HTML5MAX, H = Math.round(W / p), H > this.HTML5MAX && (H = this.HTML5MAX,
					W = Math.round(H * p))) : H > this.HTML5MAX && (H = this.HTML5MAX, W = Math.round(H * p),
					W > this.HTML5MAX && (W = this.HTML5MAX, H = Math.round(W / p)));
				p = W / WW;
				if (MyR === 0) {
					var twx = this_.ImgOWidth - SendArry.X,
						twy = this_.ImgOHeight - SendArry.Y,
						IMGWx = twx * p,
						IMGHy = twy * p;
					newcanvas.width = SendArry.IW = W;
					newcanvas.height = SendArry.IH = H;
					ctx.fillStyle = "#FFFFFF";
					ctx.fillRect(0, 0, IMGWx, IMGHy);
					ctx.drawImage(arg.ImgMain, SendArry.X, SendArry.Y, twx, twy, 0, 0, IMGWx, IMGHy);
				} else {
					this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, p, W, H);
				}
			} else {
				if (MyR === 0) {
					newcanvas.width = SendArry.IW;
					newcanvas.height = SendArry.IH;
					ctx.fillStyle = "#FFFFFF";
					ctx.fillRect(0, 0, SendArry.IW, SendArry.IH);
					ctx.drawImage(arg.ImgMain, -SendArry.X, -SendArry.Y);
				} else {
					this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, 1, SendArry.IW, SendArry.IH);
				}
			}
		},
		lock: false,
		PhotoHTML5True: false,
		SetSrc: function(newsrc, ImgMain, ImgDom, domimg) {
			ImgMain.src = ImgDom.src = newsrc;
			for (var i = 0; i < domimg[1]; i++) {
				domimg[0][i].src = newsrc;
			}
			newsrc = null;
		},
		BOLBID: false,
		Aclick: false,
		artwork: false,
		EffectsReturn: function() {
			this.Aclick && (this.Aclick.className = "");
			this.Aclick = this.artwork;
			this.artwork && (this.artwork.className = "Aclick");
		},
		Effects: function(StrEvent, HTML5) {
			var ImgMain = this.arg.ImgMain,
				ImgDom = this.arg.ImgDom,
				preview = this.preview,
				this_ = this;
			return function() {
				if (HTML5.lock) return;
				if (HTML5.Aclick === this) {
					this_.pointhandle(1500, 1, "已经是" + StrEvent + "效果", 2, "#307ff6", "#fff");
					return;
				}
				var effectNode = this,
					cache = HTML5.effectCache || (HTML5.effectCache = {}),
					cached = cache[StrEvent],
					effectToken = HTML5.effectToken,
					relativeUrl = this_.arg && this_.arg.relativeUrl,
					previousAclick = HTML5.Aclick;
				HTML5.lock = true;
				HTML5.Aclick && (HTML5.Aclick.className = "");
				HTML5.Aclick = effectNode;
				effectNode.className = "Aclick";

				/*特效失败时恢复上一个高亮项，保证同一个效果可以再次点击重试*/
				function restoreActive() {
					if (HTML5.Aclick !== effectNode) return;
					effectNode.className = "";
					HTML5.Aclick = previousAclick || HTML5.artwork || false;
					HTML5.Aclick && (HTML5.Aclick.className = "Aclick");
				}

				function apply(result) {
					/*旧图片 / 已销毁 / 已重新选择的迟到结果直接丢弃，不做任何界面写入*/
					if (this_._destroyed || effectToken !== HTML5.effectToken) return;
					var domimg = preview.domimg,
						url = result,
						isBlob = result && typeof result !== "string";
					if (HTML5.URL) {
						HTML5.BOLBID && HTML5.URL.revokeObjectURL(HTML5.BOLBID);
						HTML5.BOLBID = HTML5.URL.createObjectURL(isBlob ? result : HTML5.FormBlob(result));
						url = HTML5.BOLBID;
					} else if (isBlob) {
						restoreActive();
						HTML5.lock = false;
						this_.pointhandle(3000, 1, "当前浏览器不支持该特效", 2, "#f00", "#fff");
						return;
					}
					HTML5.SetSrc(url, ImgMain, ImgDom, domimg);
					this_.runImgUrl = [url, true, true];
					this_.pointhandle(1500, 1, StrEvent + "效果已应用", 1, "#307ff6", "#fff");
					HTML5.PhotoHTML5True = true;
					HTML5.lock = false;
				}

				if (cached) {
					apply(cached);
					return;
				}

				var sourceImage = HTML5.Images;
				this_.pointhandle(0, 1, "正在应用" + StrEvent + "效果…", 2, "#fbeb61", "#3a414c", function() {
					/*提示动画播放期间用户可能已经换图、重新选择或销毁实例，此时不再启动特效任务*/
					if (this_._destroyed || effectToken !== HTML5.effectToken) return;
					/*优先把像素处理放到 Worker，失败时回退主线程；用 then 链代替 async/await，保证旧手机也能解析*/
					var worker = window.ShearPhoto.effectWorker,
						workerTask = false,
						task = null,
						fail = function(error) {
							if (this_._destroyed || effectToken !== HTML5.effectToken) return;
							restoreActive();
							HTML5.lock = false;
							this_.pointhandle(3000, 1, error && error.code === "EFFECT_TIMEOUT" ? "特效处理超时，请重试" : "特效加载失败", 2, "#f00", "#fff");
						},
						fallback = function() {
							var loader, ready,
								main = function() {
									if (this_._destroyed || HTML5.Images !== sourceImage || effectToken !== HTML5.effectToken) return;
									var AP = window.ShearPhoto.psLib(sourceImage),
										DATA64 = StrEvent === "原图" ? AP.save(false, HTML5.ImagesType) : AP.ps(StrEvent).save(false, HTML5.ImagesType);
									cache[StrEvent] = DATA64;
									apply(DATA64);
									DATA64 = null;
								};
							/*极旧内核没有 Promise 时直接在主线程同步处理*/
							if (typeof Promise !== "function") {
								main();
								return null;
							}
							loader = window.ShearPhoto.loadEffects;
							ready = loader ? loader(relativeUrl) : null;
							return Promise.resolve(ready).then(function() {
								return new Promise(function(resolve) {
									setTimeout(resolve, 16);
								});
							}).then(main);
						};
					if (worker && worker.supported()) {
						try {
							workerTask = worker.apply(sourceImage, StrEvent, HTML5.ImagesType, 0.9, relativeUrl);
						} catch (error) {
							workerTask = false;
						}
					}
					if (workerTask) {
						workerTask.then(function(blob) {
							if (this_._destroyed || HTML5.Images !== sourceImage || effectToken !== HTML5.effectToken) return;
							cache[StrEvent] = blob;
							apply(blob);
						}, function(error) {
							/*Worker 超时说明计算量已超出预期，回退主线程只会卡住界面，直接提示重试*/
							if (error && error.code === "EFFECT_TIMEOUT") {
								fail(error);
								return;
							}
							fallback();
						}).then(null, fail);
					} else {
						try {
							task = fallback();
							if (task && typeof task.then === "function") task.then(null, fail);
						} catch (error) {
							fail();
						}
					}
				});
			};
		},
		BlobRegExp: new RegExp("^data:.*base64,"),
		FormBlob: function(dataURI) {
			var byteString, splits = false,
				splits1 = dataURI.replace(this.BlobRegExp, function() {
					splits = true;
					return "";
				});
			if (splits) byteString = atob(splits1);
			else byteString = unescape(splits1);
			var byteStringlength = byteString.length,
				ia = new Uint8Array(byteStringlength);
			for (var i = 0; i < byteStringlength; i++) {
				ia[i] = byteString.charCodeAt(i);
			}
			return new Blob([ia], {
				type: this.ImagesType
			});
		},
		IfHTML5: function(transform, H5True, HTML5MAX) {
			try {
				new Blob(["1"], {
					type: "text/plain"
				});
			} catch (e) {
				H5True = false;
			}
			transform && H5True && (this.canvas = true, this.HTML5MAX = HTML5MAX);
		},
		/*按当前截图参数生成裁剪图 Blob，供 beforeSubmit 读取或替换*/
		CanvasBlob: function(SendArry, this_) {
			var newcanvas = document.createElement("canvas"),
				ctx, blob;
			ctx = newcanvas.getContext("2d");
			this.CtxDrawImage(ctx, SendArry, newcanvas, this_);
			blob = this.FormBlob(newcanvas.toDataURL(this.ImagesType, this_.arg.HTML5Quality));
			ctx.clearRect(0, 0, SendArry.IW, SendArry.IH);
			newcanvas.width = newcanvas.height = 0;
			return blob;
		},
		CanvasImg: function(SendArry, postArgs, this_, blob) {
			var builtin = {
					ShearPhotoIW: 1,
					ShearPhotoIH: 1,
					ShearPhotoFW: 1,
					ShearPhotoFH: 1,
					ShearPhotoP: 1,
					UpFile: 1
				},
				isObject = Object.prototype.toString.call(postArgs) === "[object Object]",
				key;
			/*没有传入 Blob 时（例如钩子里改了输出尺寸），按最新参数重新绘制*/
			blob || (blob = this.CanvasBlob(SendArry, this_));
			var readerForm = new FormData();
			readerForm.append("ShearPhotoIW", SendArry.IW);
			readerForm.append("ShearPhotoIH", SendArry.IH);
			readerForm.append("ShearPhotoFW", SendArry.FW);
			readerForm.append("ShearPhotoFH", SendArry.FH);
			readerForm.append("ShearPhotoP", SendArry.P);
			if (isObject) {
				for (key in postArgs) {
					if (Object.prototype.hasOwnProperty.call(postArgs, key) && !builtin[key]) {
						readerForm.append(key, postArgs[key]);
					}
				}
			}
			readerForm.append("UpFile", blob);
			return readerForm;
		}
	},
	_ieexchange_: function() {
		var this_ = this;

		function e(a, b) {
			var exchange = new Array(this_[a], this_[b]);
			this_[a] = exchange[1];
			this_[b] = exchange[0];
		}
		e("ImgWidth", "ImgHeight");
	},
	SetRote: {
		ROReg: new RegExp("rotate\\((.*?)\\)", "i"),
		SLReg: new RegExp("translate\\((.*?)\\)", "i"),
		run: function(DOM, Transform, RO, SL) {
			var domstyle = DOM.style,
				RegTrue = true,
				domstyleTransform = domstyle[Transform],
				ROstr = domstyleTransform.replace(this.ROReg, function() {
					RegTrue = false;
					return RO;
				}),
				txt = RegTrue ? domstyleTransform + " " + RO : ROstr,
				RegTrue = true,
				SLstr = txt.replace(this.SLReg, function() {
					RegTrue = false;
					return SL;
				}),
				txt = RegTrue ? txt + " " + SL : SLstr;
			return txt;
		},
		runSL: function(DOM, Transform, SL) {
			var domstyle = DOM.style,
				RegTrue = true,
				domstyleTransform = domstyle[Transform],
				SLstr = domstyleTransform.replace(this.SLReg, function() {
					RegTrue = false;
					return SL;
				});
			return RegTrue ? domstyleTransform + " " + SL : SLstr;
		}
	},
	_exchange_: function() {
		var this_ = this;
		this._ieexchange_();
		var IfRotate = this.rotate;
		if (IfRotate === 90 || IfRotate === 270) {
			var consts = {
				90: -1,
				270: 1
			}[IfRotate];
			this.ImgRotateFun = function(W, H) {
				var ImgRotateLT = consts * Math.round((H - W) * .5) + "px",
					arg = this.arg,
					str = "translate(" + ImgRotateLT + "," + ImgRotateLT + ")";
				arg.ImgMain.style[this_.transform] = this_.SetRote.runSL(arg.ImgMain, this_.transform, str);
				arg.ImgDom.style[this_.transform] = this_.SetRote.runSL(arg.ImgDom, this_.transform, str);
				return [H, W];
			};
			return function(ImgMain, ImgDom, rotate) {
				var slate = consts * Math.round((this_.ImgWidth - this_.ImgHeight) * .5),
					str = "translate(" + slate + "px," + slate + "px)";
				ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, str);
				ImgDom.style[this_.transform] = this_.SetRote.run(ImgDom, this_.transform, rotate, str);
				return slate;
			};
			this.preview.WH = [this_.ImgHeight, this_.ImgWidth];
		} else {
			this.preview.WH = [this_.ImgWidth, this_.ImgHeight];
			this.ImgRotateFun = function(W, H) {
				return [W, H];
			};
			return function(ImgMain, ImgDom, rotate) {
				ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, "translate(0,0)");
				ImgDom.style[this_.transform] = this_.SetRote.run(ImgDom, this_.transform, rotate, "translate(0,0)");
				return 0;
			};
		}
	},
	preview: {
		isW: new Array(),
		isH: new Array(),
		run: function(arg, thisMain) {
			var _this = this;
			if (Object.prototype.toString.call(arg.preview) === "[object Array]") {
				var leng = arg.preview.length,
					EmptyFun = function() {},
					srcDefault = arg.relativeUrl + "images/default.gif";
				if (leng > 0) {
					var previewDom = document.createElement("div");
					previewDom.className = "sp-preview";
					previewDom.style.display = "none";
					previewDom.style.marginLeft = "8px";
					arg.scope.parentNode.insertBefore(previewDom, arg.scope.nextSibling);
					var HTML = "",
						proportionFun = EmptyFun,
						p = false;
					arg.proportional[0] ? p = arg.proportional[0] : proportionFun = function(d, w, i, pro) {
						d[1][i].style.height = Math.round(w[i] / pro[0] * pro[1]) + "px";
					};
					var margin_right = 10,
						borderW = 5,
						MBall = margin_right + borderW * 2;
					for (var i = 0; i < leng; i++) {
						this.domWidth += arg.preview[i] + MBall;
						HTML += '<a href="javascript:;" style="width:' + arg.preview[i] + "px;height:" + (p ? Math.round(arg.preview[i] / p) + "px;" : "auto;") + "margin-right:" + margin_right + "px;background-color: #F5F5F5;border: " + borderW + "px solid #F5F5F5;" + '"><img src="' + srcDefault + '"/></a>';
					}
					this.dom = previewDom;
					this.dom.innerHTML = HTML;
					this.dom.parentNode.style.width = arg.scopeWidth + 2 + "px";
					var domimg = [this.dom.getElementsByTagName("img"), this.dom.getElementsByTagName("a")],
						imgUrlFun = function(d, u) {
							d.src = u;
						},
						imgWHFun = function(d, WH, pro, i) {
							var W = Math.round(WH[0] * pro),
								H = Math.round(WH[1] * pro),
								True = false;
							_this.isW[i] === W || (d.style.width = W + "px", _this.isW[i] = W, True = true);
							_this.isH[i] === H || (d.style.height = H + "px", _this.isH[i] = H, True = true);
							if (True && thisMain.rotate > 10 && thisMain.rotate !== 180) {
								var mylt = (_this.isW[i] - _this.isH[i]) / (thisMain.rotate === 270 ? -2 : 2) + "px";
								d.style[thisMain.transform] = thisMain.SetRote.runSL(d, thisMain.transform, "translate(" + mylt + "," + mylt + ")");
							}
						},
						RFun = function(d, styleR, R, pro) {
							if (thisMain.transform) {
								var SL = R[1] * pro + "px";
								d.style[styleR] = thisMain.SetRote.run(d, styleR, R[0], "translate(" + SL + "," + SL + ")");
							} else {
								d.style[styleR] = R;
							}
						},
						funone, funtwo, funthree, domimgA = domimg[0],
						pro, leftBorder, topBorder, domimgi;
					this.domimg = [domimg[0], leng], this.close_ = function() {
						for (var i = 0; i < leng; i++) {
							domimgi = domimgA[i];
							domimgi.src = srcDefault;
							domimgi.style.cssText = "";
						}
						this.dom.style.display = "none";
						arg.Effects && (arg.Effects.style.display = "none");
						arg._spInstance && arg._spInstance.syncEffectsLayout();
						this.dom.parentNode.style.width = arg.scopeWidth + 2 + "px";
						this.dom.parentNode.parentNode.style.width = arg.scopeWidth + 2 + "px";
					};
					this.SetPreview = function(p) {
						if (p) {
							for (var i = 0; i < leng; i++) domimg[1][i].style.height = Math.round(arg.preview[i] / p) + "px";
							proportionFun = EmptyFun;
						} else proportionFun = function(d, w, i, pro) {
							d[1][i].style.height = Math.round(w[i] / pro[0] * pro[1]) + "px";
						};
					};
					this.handle = function(argarr, True, TrueHTML5, args) {
						True && this.open_(args || arg, TrueHTML5);
						var left = argarr.left,
							top = argarr.top,
							formAllW = argarr.formAllW,
							imgUrl = argarr.imgUrl,
							TF = argarr.TF,
							styleR = argarr.styleR,
							R = argarr.R,
							formAllH = argarr.formAllH,
							HTML3D = argarr.HTML3D;
						typeof imgUrl === "boolean" ? funone = EmptyFun : funone = imgUrlFun;
						TF ? funtwo = imgWHFun : funtwo = EmptyFun;
						typeof R === "boolean" ? funthree = EmptyFun : funthree = RFun;
						typeof left === "boolean" ? left = EmptyFun : (leftBorder = left + arg.Border, topBorder = top + arg.Border,
							left = function(pro) {
								HTML3D.setLT(domimgi, Math.round(leftBorder * pro) + "px", Math.round(topBorder * pro) + "px");
							});
						for (var i = 0; i < leng; i++) {
							domimgi = domimgA[i];
							pro = arg.preview[i] / formAllW;
							left(pro);
							proportionFun(domimg, arg.preview, i, [formAllW, formAllH]);
							funone(domimgi, imgUrl);
							funtwo(domimgi, this.WH, pro, i);
							funthree(domimgi, styleR, R, pro);
						}
					};
				}
			}
		},
		dom: false,
		domWidth: 0,
		domimg: false,
		WH: new Array(2),
		parentNodes: false,
		SetPreview: function() {},
		EffTrue: false,
		handle: function(argarr, True, arg) {
			True && this.open_(arg);
		},
		close_: function() {
			if (this.arg && this.arg.Effects) this.arg.Effects.style.display = "none";
			if (this.arg && this.arg._spInstance) this.arg._spInstance.syncEffectsLayout();
			if (this.dom && this.arg) {
				this.dom.parentNode.style.width = this.arg.scopeWidth + 2 + "px";
				this.dom.parentNode.parentNode.style.width = this.arg.scopeWidth + 2 + "px";
			} else if (this.parentNodes && this.arg) {
				this.parentNodes.style.width = this.arg.scopeWidth + 2 + "px";
			}
			if (this.arg && this.arg.Shearbar) {
				this.arg.Shearbar.style.width = this.arg.scopeWidth + 2 + "px";
			}
		},
		open_: function(arg) {
			var efffwidth = 0,
				primary, root, parentWidth;
			this.arg = arg;
			if (this.EffTrue) {
				arg.Effects.style.display = "block";
				arg.Effects.scrollTop = 0;
				arg.Effects.style.height = arg.scopeHeight + "px";
				efffwidth = arg.Effects.offsetWidth;
			} else {
				arg.Effects && (arg.Effects.parentNode.removeChild(arg.Effects), arg.Effects = false);
			}
			if (this.dom) {
				this.dom.style.display = "block";
				primary = this.dom.parentNode;
				root = primary.parentNode;
				parentWidth = arg.scopeWidth + this.domWidth + 10;
				primary.style.width = parentWidth + "px";
				root.style.width = parentWidth + efffwidth + 2 + "px";
				this.parentNodes = root;
			} else if (arg.Effects) {
				arg.Effects.parentNode.style.width = arg.scopeWidth + this.domWidth + efffwidth + 2 + "px";
			}
			/*工具条从插件左边缘延伸到截图区右边缘*/
			if (arg.Shearbar) {
				arg.Shearbar.style.width = (efffwidth + arg.scopeWidth + 2) + "px";
			}
			/*特效栏显示后，移动端重新按实际占用宽度排版*/
			arg._spInstance && arg._spInstance.syncEffectsLayout();
		}
	},
	Rotate: function(arg) {
		var rotate;
		this.saveL = this.formLeft + this.relatL;
		this.saveT = this.formTop + this.relatT;
		if (this.transform) {
			arg === "left" ? this.rotate -= 90 : this.rotate += 90;
			this.rotate = {
				"-90": 270,
				0: 0,
				"-270": 90,
				360: 0,
				180: 180,
				90: 90,
				270: 270,
				"-360": 0,
				"-180": 180
			}[this.rotate] || 0;
			rotate = "rotate(" + this.rotate + "deg)";
			var fun = this._exchange_();
			this.setinitial(this.arg, true);
			var SL = fun(this.arg.ImgMain, this.arg.ImgDom, rotate);
			this.preview.handle({
				left: this.ImgDomL,
				top: this.ImgDomT,
				formAllW: this.formAllW,
				formAllH: this.formAllH,
				imgUrl: false,
				styleR: this.transform,
				R: [rotate, SL],
				HTML3D: this.HTML5
			});
		}
	},
	pointhandle: function(residencetime, speed, txt, Position, backgroundColor, color, functions) {
		var point = this.arg.scope.children[0];
		point.className === "point" && this.arg.scope.removeChild(point);
		if (residencetime === -1) return;
		point = document.createElement("div");
		point.className = "point";
		this.arg.scope.insertBefore(point, this.arg.scope.childNodes[0]);
		var this_ = this,
			num = -35,
			HTML53D = this.HTML5;

		function show(begin, end, speed, cmd) {
			begin += cmd;
			if (begin > end && 0 < cmd) {
				HTML53D.setT(point, end + "px");
				if (residencetime) {
					setTimeout(function() {
						show(end, num, speed, -1);
					}, residencetime);
				} else {
					typeof functions === "function" && functions();
				}
				return;
			} else {
				if (end > begin && 0 > cmd) {
					try {
						this_.arg.scope.removeChild(point);
					} catch (e) {}
					return;
				}
			}
			HTML53D.setT(point, begin + "px");
			setTimeout(function() {
				show(begin, end, speed, cmd);
			}, speed);
		}
		point.style.color = color;
		point.style.backgroundColor = backgroundColor;
		point.innerHTML = "<i></i>" + txt;
		var pointI = point.getElementsByTagName("i")[0];
		switch (Position) {
			case 0:
				pointI.style.backgroundPosition = "-16px 0";
				break;

			case 1:
				pointI.style.backgroundPosition = "0 0";
				break;

			case 2:
				pointI.style.backgroundPosition = "-31px 0";
				break;
		}
		show(num, 0, speed, 1);
	},
	setinitial: function(arg, TF) {
		var cl = 0,
			ct = 0,
			TrueTraverse = !arg.traverse,
			HTML53D = this.HTML5,
			RL, BL, RT, BT;
		if (this.BoxW > this.ImgWidth) {
			this.relatW = this.ImgWidth;
			arg.relat.style.width = this.ImgWidth + "px";
			var BiW = Math.round((this.BoxW - this.ImgWidth) * .5);
			RL = (this.relatL = BiW) + "px";
			BL = -BiW + "px";
		} else {
			arg.relat.style.width = this.BoxW + "px";
			this.relatW = this.BoxW;
			RL = BL = this.relatL = 0;
			TrueTraverse && (cl = (this.BoxW - this.ImgWidth) * .5);
		}
		if (this.BoxH > this.ImgHeight) {
			this.relatH = this.ImgHeight;
			arg.relat.style.height = this.ImgHeight + "px";
			var BiH = Math.round((this.BoxH - this.ImgHeight) * .5);
			this.relatT = BiH;
			RT = BiH + "px";
			BT = -BiH + "px";
		} else {
			this.relatH = this.BoxH;
			arg.relat.style.height = this.BoxH + "px";
			RT = BT = this.relatT = 0;
			TrueTraverse && (ct = (this.BoxH - this.ImgHeight) * .5);
		}
		HTML53D.setLT(arg.relat, RL, RT);
		HTML53D.setLT(arg.black, BL, BT);
		this.AmendOffset();
		this.MovePhoto(TF, cl, ct, TrueTraverse);
	},
	MovePhoto: function(TF, cl, ct, True) {
		var arg = this.arg,
			ImgDom = arg.ImgDom,
			ImgMain = arg.ImgMain,
			also, scale, ImgMainL, ImgMainT, ImgDomL, ImgDomT, previewArg, HTML3D = this.HTML5;
		if (arg.traverse && this.BoxW < this.ImgWidth) {
			var MinusImgWBoxW = this.ImgWidth - this.BoxW;
			also = this.BoxW - this.formAllW;
			scale = also && MinusImgWBoxW / also;
			var L = Math.round(-this.formLeft * scale);
			ImgMainL = L;
			ImgDomL = L - this.formLeft - this.Border;
		} else {
			ImgMainL = cl = arg.traverse ? 0 : True ? cl : this.ImgMainL;
			ImgDomL = cl - this.formLeft - this.Border;
		}
		if (arg.traverse && this.BoxH < this.ImgHeight) {
			var MinusImgHBoxH = this.ImgHeight - this.BoxH;
			also = this.BoxH - this.formAllH;
			scale = also && MinusImgHBoxH / also;
			var T = Math.round(-this.formTop * scale);
			ImgMainT = T;
			ImgDomT = T - this.formTop - this.Border;
		} else {
			ImgMainT = ct = arg.traverse ? 0 : True ? ct : this.ImgMainT;
			ImgDomT = ct - this.formTop - this.Border;
		}
		this.ImgMainT = ImgMainT, this.ImgMainL = ImgMainL;
		this.ImgDomL = ImgDomL, this.ImgDomT = ImgDomT;
		HTML3D.setLT(ImgMain, ImgMainL + "px", ImgMainT + "px");
		HTML3D.setLT(ImgDom, ImgDomL + "px", ImgDomT + "px");
		/*移动端默认不显示预览，隐藏状态下不做无效的 DOM 更新*/
		if ((this.arg.mobileUI && !this.arg.mobilePreview) || (this.preview.dom && this.preview.dom.style.display === "none")) return;
		/*复用参数对象，减少拖动时每帧创建对象产生的垃圾回收压力*/
		previewArg = this._previewArg || (this._previewArg = {});
		previewArg.left = ImgDomL;
		previewArg.top = ImgDomT;
		previewArg.formAllW = this.formAllW;
		previewArg.formAllH = this.formAllH;
		previewArg.imgUrl = false;
		previewArg.TF = TF;
		previewArg.styleR = false;
		previewArg.R = false;
		previewArg.HTML3D = HTML3D;
		this.preview.handle(previewArg);
	},
	AmendOffset: function() {
		var HTML53D = this.HTML5,
			LT3D;
		if (this.saveL) {
			this.formLeft = this.saveL - this.relatL;
			this.formTop = this.saveT - this.relatT;
		} else {
			LT3D = HTML53D.getLT(this.formParent);
			typeof this.formLeft === "boolean" && (this.formLeft = parseFloat(LT3D[0]));
			typeof this.formTop === "boolean" && (this.formTop = parseFloat(LT3D[1]));
			this.formLeft -= this.relatL;
			this.formTop -= this.relatT;
		}
		this.formLeft < 0 && (this.formLeft = 0, this.saveL = this.relatL);
		this.formTop < 0 && (this.formTop = 0, this.saveT = this.relatT);
		var formWL = this.formLeft + this.formAllW,
			formHT = this.formTop + this.formAllH;
		if (formWL > this.relatW) {
			var FrL = formWL - this.relatW;
			if (FrL > this.formLeft) {
				this.formW = this.formW - (FrL - this.formLeft);
				this.formLeft = 0;
				this.saveL = this.relatL;
				this.formAllW = this.formW + this.Mdouble;
			} else {
				this.formLeft -= FrL;
				this.saveL = this.formLeft + this.relatL;
			}
		}
		if (formHT > this.relatH) {
			var FrT = formHT - this.relatH;
			if (FrT > this.formTop) {
				this.formH = this.formH - (FrT - this.formTop);
				this.formTop = 0;
				this.saveT = this.relatT;
				this.formAllH = this.formH + this.Mdouble;
			} else {
				this.formTop -= FrT;
				this.saveT = this.formTop + this.relatT;
			}
		}
		HTML53D.setLT(this.formParent, this.formLeft + "px", this.formTop + "px");
		if (this.arg.proportional[0]) {
			var H = Math.round(this.formAllW / this.arg.proportional[0]);
			if (H > this.formAllH) {
				this.formAllW = Math.round(this.formAllH * this.arg.proportional[0]);
				this.formW = this.formAllW - this.Mdouble;
			} else {
				this.formAllH = H;
				this.formH = H - this.Mdouble;
			}
		}
		this.arg.form.style.width = this.formW + "px", this.arg.form.style.height = this.formH + "px";

	},
	MaxMinLimit: function(this_) {
		this_.ImgWidth = this_.ImgOWidth = this.width;
		this_.ImgHeight = this_.ImgOHeight = this.height;
		if (typeof this_.arg.Max === "number") {
			this_.ImgWidth > this_.arg.Max && (this_.ImgWidth = this_.arg.Max, this_.ImgHeight = Math.round(this_.ImgWidth / this_.ImgScales));
			this_.ImgHeight > this_.arg.Max && (this_.ImgHeight = this_.arg.Max, this_.ImgWidth = Math.round(this_.ImgHeight * this_.ImgScales));
		}
		var MH, MW;
		if (this_.arg.proportional[0]) {
			MH = this_.Min;
			MW = Math.round(MH * this_.arg.proportional[0]);
			if (MW < this_.Min) {
				MW = this_.Min;
				MH = Math.round(MW / this_.arg.proportional[0]);
			}
		} else {
			MW = MH = this_.Min;
		}
		this_.ImgWidth < MW && (this_.ImgWidth = MW, this_.ImgHeight = Math.round(this_.ImgWidth / this_.ImgScales));
		this_.ImgHeight < MH && (this_.ImgHeight = MH, this_.ImgWidth = Math.round(this_.ImgHeight * this_.ImgScales));
		this_.artworkW = this_.ImgWidth, this_.artworkH = this_.ImgHeight;
	},
	SetProportional: function(pro) {
		if (pro != this.arg.proportional[0]) {
			this.arg.proportional[0] = pro;
			if (!this.runImgUrl) {
				return;
			}
			var Type = this.HTML5.ImagesType,
				this_ = this,
				runImgUrl = this.runImgUrl;
			this.preview.close_();
			this.pointhandle(0, 1, "正在更换截框比例......", 2, "#fbeb61", "#3a414c", function() {
				this_.again();
				this_.run.apply(this_, runImgUrl);
				this_.HTML5.ImagesType = Type;
				this_.preview.SetPreview(pro);
			});
		}
	},
	run: function(ImgUrl, Trues, SetPro) {
		this.runImgUrl = [ImgUrl, Trues, true];
		var this_ = this,
			arg = this.arg,
			relatImgUrl = Trues ? ImgUrl : resolveUrl(arg.relativeUrl, ImgUrl),
			image = new Image();
		SetPro || (this.HTML5.EffectsReturn(), this.HTML5.Images = image, this.HTML5.effectCache = {}, this.HTML5.effectToken++);
		this.defaultShear();
		this.arg = arg;
		Trues || (this.ImgUrl = ImgUrl);
		image.onload = function() {
			if (!(this.width = Math.round(this.width)) > 0 || !(this.height = Math.round(this.height)) > 0) {
				this_.pointhandle(3e3, 10, "请选择正确图片", 0, "#f82373", "#fff");
				return;
			}
			arg.ImgMain.src = arg.ImgDom.src = relatImgUrl;
			arg.black.style.zIndex = 99;
			this_.ImgScales = this.width / this.height;
			this_.Min = arg.Min;
			this_.MaxMinLimit.call(this, this_);
			arg.ImgMain.style.width = arg.ImgDom.style.width = this_.artworkW + "px", arg.ImgMain.style.height = arg.ImgDom.style.height = this_.artworkH + "px";
			this_.BoxW = arg.scope.offsetWidth - 2;
			this_.BoxH = arg.scope.offsetHeight - 2;
			this_.Border = arg.Border;
			this_.Mdouble = arg.Border * 2;
			var W, H;
			if (arg.proportional[0]) {
				W = arg.proportional[1] - this_.Mdouble;
				H = arg.proportional[1] / arg.proportional[0] - this_.Mdouble;
			} else {
				W = arg.proportional[1] - this_.Mdouble;
				H = arg.proportional[2] - this_.Mdouble;
			}
			this_.formW = W = Math.round(W);
			this_.formH = H = Math.round(H);
			this_.formAllW = W + this_.Mdouble;
			this_.formAllH = H + this_.Mdouble;
			this_.preview.WH = [this_.artworkW, this_.artworkH];
			this_.formParent = arg.form.offsetParent;
			this_.et();
			this_.setinitial(arg);
			this_.preview.handle({
				left: false,
				top: false,
				formAllW: this_.formAllW,
				formAllH: this_.formAllH,
				TF: true,
				imgUrl: relatImgUrl,
				styleR: false,
				R: false,
				HTML3D: this_.HTML5
			}, true, arg);
			var str = this_.MoveDiv = new window.ShearPhoto.MoveDiv();
			str.reckon(arg.relat, false);
			str.selectionempty = this_.selectionempty;
			str.HTML5 = this_.HTML5;
			str.run({
				to: new Array(arg.form),
				form: this_.formParent,
				MoveWidth: this_.relatW,
				MoveHeight: this_.relatH,
				shifting: new Array(),
				center: 1,
				centerFront: function() {
					return [this_.relatW, this_.relatH];
				},
				DivDownFun: function(t) {
					t.arg.MoveWidth = this_.relatW;
					t.arg.MoveHeight = this_.relatH;
					t.DivW = this_.formW + this_.Mdouble;
					t.DivH = this_.formH + this_.Mdouble;
				},
				centerfun: function(l, t, tt) {
					this_.formLeft = l;
					this_.formTop = t;
					this_.MovePhoto(false, 0, 0);
					tt.arg.MoveWidth = this_.relatW;
					tt.arg.MoveHeight = this_.relatH;
					tt.DivW = this_.formW + this_.Mdouble;
					tt.DivH = this_.formH + this_.Mdouble;
				},
				zIndex: 100,
				MoveFun: function(iL, iT, MoveScale) {
					this_.formLeft = iL;
					this_.formTop = iT;
					this_.MovePhoto(true, 0, 0);
				}
			});
			this_.MoveDivEve = function() {
				str.delDownEve();
			};
			/*交给 CSS 决定布局：桌面 flex、移动端 grid*/
			arg.Shearbar.style.display = "";
			arg.SelectBox.style.visibility = "hidden";
			this_.zoom();
			this_.pointhandle(2e3, 10, "可以拖动或拉伸蓝边框进行截图", 1, "#fbeb61", "#3a414c");
			relatImgUrl = null;
			ImgUrl = null;
		};
		image.onerror = function() {
			this_.pointhandle(0, 10, "无法读取图片。图片类型或路径不正确 或 relativeUrl参数是否存在问题", 0, "#f82373", "#fff");
		};
		this.pointhandle(0, 1, "图片已加载，正在创建截图环境，请稍等........", 2, "#fbeb61", "#3a414c", function() {
			image.src = relatImgUrl;
		});
	},
	on: function(name, fun) {
		if (typeof fun === "function") {
			(this._events[name] || (this._events[name] = [])).push(fun);
		}
		return this;
	},
	emit: function(name, data) {
		var list = this._events[name],
			i;
		if (Object.prototype.toString.call(list) === "[object Array]") {
			for (i = 0; i < list.length; i++) {
				list[i].call(this, data);
			}
		}
		return this;
	},
	getImageType: function(url) {
		var type = {
			".jpg": "image/jpeg",
			".jpeg": "image/jpeg",
			".gif": "image/jpeg",
			".png": "image/png"
		}[String(url).match(/\.[^.]+$/)];
		return type || "image/jpeg";
	},
	closeCamera: function() {
		if (this.camera) {
			this.camera.close();
			this.camera = null;
		}
		if (this.dom && this.dom.CamFlash) this.dom.CamFlash.innerHTML = "";
		if (this.dom && this.dom.CamBox) this.dom.CamBox.style.display = "none";
	},
	buildDOM: function(arg) {
		var p = this.idPrefix,
			rel = arg.relativeUrl || "",
			container = arg.container,
			html, wrap, q, dom, i, album = arg.album,
			effectsOn = arg.HTML5Effects !== false,
			effectList = [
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
			],
			effectsHTML = "",
			albumHTML = "",
			item, albumSrc, albumUrl;
		if (typeof container === "string") container = document.getElementById(container) || document.querySelector(container);
		else if (container && container.jquery) container = container[0];
		if (!container) throw new Error("ShearPhoto: 请为 init 提供有效的 container");
		arg.container = container;
		for (i = 0; i < effectList.length; i++) {
			effectsHTML += '<a href="javascript:;" StrEvent="' + effectList[i][0] + '"' + (i === 0 ? ' class="Aclick"' : "") + '>' + effectList[i][1] + "</a>";
		}
		if (Object.prototype.toString.call(album) === "[object Array]") {
			for (i = 0; i < album.length; i++) {
				item = album[i];
				albumSrc = typeof item === "string" ? item : item.src;
				albumUrl = typeof item === "string" ? item : item.url;
				albumHTML += '<li><img data-src="' + albumSrc + '" serveUrl="' + albumUrl + '" alt="" /></li>';
			}
		}
		html =
			'<div class="sp-loading" id="' + p + 'loading">程序加载中......</div>' +
			'<div class="sp-root" id="' + p + 'root">' +
			'<div class="Effects sp-effects" id="' + p + 'Effects" autocomplete="off">' +
			'<strong class="EffectsStrong sp-effects-strong">截图效果</strong>' + effectsHTML +
			'</div>' +
			'<div class="primary sp-primary">' +
			'<div class="sp-scope" id="' + p + 'main">' +
			'<div class="point"></div>' +
			'<div class="sp-selectbox" id="' + p + 'SelectBox">' +
			'<form id="' + p + 'ShearPhotoForm" enctype="multipart/form-data" method="post">' +
			'<input name="shearphoto" type="hidden" value="我要传参数" autocomplete="off">' +
			'<a href="javascript:;" class="sp-selectimage" id="' + p + 'selectImage">' +
			'<input type="file" name="UpFile" autocomplete="off" />' +
			'</a>' +
			'</form>' +
			'<a href="javascript:;" class="sp-photoloading" id="' + p + 'PhotoLoading"></a>' +
			'<a href="javascript:;" class="sp-camerasimage" id="' + p + 'camerasImage"></a>' +
			'</div>' +
			'<div class="sp-relat" id="' + p + 'relat">' +
			'<div class="sp-black" id="' + p + 'black"></div>' +
			'<div class="sp-movebox" id="' + p + 'movebox">' +
			'<div class="sp-smallbox" id="' + p + 'smallbox">' +
			'<img src="' + rel + 'images/default.gif" class="MoveImg sp-moveimg" />' +
			'</div>' +
			'<i class="sp-border sp-border-top" id="' + p + 'borderTop"></i>' +
			'<i class="sp-border sp-border-left" id="' + p + 'borderLeft"></i>' +
			'<i class="sp-border sp-border-right" id="' + p + 'borderRight"></i>' +
			'<i class="sp-border sp-border-bottom" id="' + p + 'borderBottom"></i>' +
			'<i class="sp-handle sp-h-br" id="' + p + 'BottomRight"></i>' +
			'<i class="sp-handle sp-h-tr" id="' + p + 'TopRight"></i>' +
			'<i class="sp-handle sp-h-bl" id="' + p + 'Bottomleft"></i>' +
			'<i class="sp-handle sp-h-tl" id="' + p + 'Topleft"></i>' +
			'<i class="sp-handle sp-h-tm" id="' + p + 'Topmiddle"></i>' +
			'<i class="sp-handle sp-h-lm" id="' + p + 'leftmiddle"></i>' +
			'<i class="sp-handle sp-h-rm" id="' + p + 'Rightmiddle"></i>' +
			'<i class="sp-handle sp-h-bm" id="' + p + 'Bottommiddle"></i>' +
			'</div>' +
			'<img src="' + rel + 'images/default.gif" class="BigImg sp-bigimg" />' +
			'</div>' +
			'</div>' +
			'<div style="clear: both"></div>' +
			'<div class="sp-shearbar" id="' + p + 'Shearbar">' +
			'<a class="sp-leftrotate" id="' + p + 'LeftRotate" href="javascript:;"><em></em> 向左旋转</a>' +
			'<em class="hint L sp-hint-l"></em>' +
			'<div class="ZoomDist sp-zoomdist" id="' + p + 'ZoomDist">' +
			'<div class="sp-zoomcentre" id="' + p + 'Zoomcentre"></div>' +
			'<div class="sp-zoombar" id="' + p + 'ZoomBar"></div>' +
			'<span class="progress sp-progress"></span>' +
			'</div>' +
			'<em class="hint R sp-hint-r"></em>' +
			'<a class="sp-rightrotate" id="' + p + 'RightRotate" href="javascript:;">向右旋转<em></em></a>' +
			'<p class="Psava sp-psava">' +
			'<a class="sp-againimg" id="' + p + 'againIMG" href="javascript:;">重新选择</a>' +
			'<a class="sp-saveshear" id="' + p + 'saveShear" href="javascript:;">保存截图</a>' +
			'</p>' +
			'</div>' +
			'</div>' +
			'<div style="clear: both"></div>' +
			'</div>' +
			'<div class="sp-photoalbum" id="' + p + 'photoalbum">' +
			'<h1>点击图片即可载入截图</h1>' +
			'<i class="sp-close" id="' + p + 'close"></i>' +
			'<ul>' + albumHTML + '</ul>' +
			'</div>' +
			'<div class="sp-cambox" id="' + p + 'CamBox">' +
			'<div class="sp-cam-head">' +
			'<strong class="sp-cam-title">拍照</strong>' +
			'<a href="javascript:;" class="sp-camclose" id="' + p + 'camClose" title="关闭">×</a>' +
			'</div>' +
			'<div class="sp-cam-stage">' +
			'<div class="sp-camflash" id="' + p + 'CamFlash"></div>' +
			'</div>' +
			'<div class="sp-cambar">' +
			'<a href="javascript:;" class="sp-setcam" id="' + p + 'setCam">切换摄像头</a>' +
			'<a href="javascript:;" class="sp-camok" id="' + p + 'CamOk" title="拍照"><span class="sp-camok-inner"></span></a>' +
			'<span class="sp-cam-spacer"></span>' +
			'</div>' +
			'</div>';
		wrap = document.createElement("div");
		wrap.className = "sp-widget";
		wrap.innerHTML = html;
		container.appendChild(wrap);
		q = function(name) {
			return document.getElementById(p + name);
		};
		dom = this.dom = {
			root: q("root"),
			loading: q("loading"),
			Effects: q("Effects"),
			SelectBox: q("SelectBox"),
			form: q("ShearPhotoForm"),
			selectImage: q("selectImage"),
			photoalbum: q("photoalbum"),
			PhotoLoading: q("PhotoLoading"),
			camerasImage: q("camerasImage"),
			scope: q("main"),
			black: q("black"),
			relat: q("relat"),
			movebox: q("movebox"),
			smallbox: q("smallbox"),
			Shearbar: q("Shearbar"),
			LeftRotate: q("LeftRotate"),
			RightRotate: q("RightRotate"),
			ZoomDist: q("ZoomDist"),
			ZoomBar: q("ZoomBar"),
			againIMG: q("againIMG"),
			saveShear: q("saveShear"),
			CamBox: q("CamBox"),
			CamFlash: q("CamFlash"),
			CamOk: q("CamOk"),
			setCam: q("setCam"),
			camClose: q("camClose"),
			close: q("close"),
			to: {
				BottomRight: q("BottomRight"),
				TopRight: q("TopRight"),
				Bottomleft: q("Bottomleft"),
				Topleft: q("Topleft"),
				Topmiddle: q("Topmiddle"),
				leftmiddle: q("leftmiddle"),
				Rightmiddle: q("Rightmiddle"),
				Bottommiddle: q("Bottommiddle")
			},
			DynamicBorder: [q("borderTop"), q("borderLeft"), q("borderRight"), q("borderBottom")]
		};
		dom.ImgDom = dom.smallbox.getElementsByTagName("img")[0];
		dom.ImgMain = dom.relat.getElementsByTagName("img")[1];
		arg.scope = dom.scope;
		arg.black = dom.black;
		arg.relat = dom.relat;
		arg.form = dom.smallbox;
		arg.ImgDom = dom.ImgDom;
		arg.ImgMain = dom.ImgMain;
		arg.ZoomDist = dom.ZoomDist;
		arg.ZoomBar = dom.ZoomBar;
		arg.to = dom.to;
		arg.DynamicBorder = dom.DynamicBorder;
		arg.SelectBox = dom.SelectBox;
		arg.Shearbar = dom.Shearbar;
		arg.Effects = effectsOn ? dom.Effects : false;
	},
	bindUI: function() {
		var this_ = this,
			arg = this.arg,
			dom = this.dom,
			up, albumLis, i, entries, tops;
		arg.UpFun || (arg.UpFun = function() {
			this_.MoveDiv && this_.MoveDiv.DivWHFun();
		});
		this.addEvent(dom.saveShear, "click", function() {
			this_.SendPHP(arg.extraParams);
		});
		this.addEvent(dom.LeftRotate, "click", function() {
			this_.Rotate("left");
		});
		this.addEvent(dom.RightRotate, "click", function() {
			this_.Rotate("right");
		});
		this.addEvent(dom.againIMG, "click", function() {
			this_.preview.close_();
			this_.again();
			this_.HTML5.EffectsReturn();
			this_.HTML5.BOLBID && this_.HTML5.URL.revokeObjectURL(this_.HTML5.BOLBID);
			this_.pointhandle(3e3, 10, "已取消！重新选择", 2, "#fbeb61", "#3a414c");
		});
		up = this.up = new window.ShearPhoto.frameUpImg({
			FORM: dom.form,
			UpType: arg.UpType || ["jpg", "jpeg", "png", "gif"],
			HTML5: this.HTML5,
			HTML5FilesSize: arg.HTML5FilesSize || 50,
			HTML5ZIP: arg.HTML5ZIP,
			erro: function(msg) {
				this_.pointhandle(3e3, 10, msg, 0, "#f82373", "#fff");
			},
			fileClick: function() {
				this_.pointhandle(-1);
			},
			preced: function(fun) {
				dom.photoalbum.style.display = "none";
				this_.closeCamera();
				this_.pointhandle(0, 10, "正在为你加载图片，请你稍等哦......", 2, "#307ff6", "#fff", fun);
			}
		});
		up.run(function(data, True) {
			True || (data = window.ShearPhoto.JsonString.StringToJson(data));
			if (data === false) {
				this_.SendUserMsg("错误：请保证后端环境运行正常", 5e3, 0, "#f4102b", "#fff", true, true);
				return;
			}
			if (data["erro"]) {
				this_.SendUserMsg("错误：" + data["erro"], 5e3, 0, "#f4102b", "#fff", true, true);
				return;
			}
			this_.run(data["success"], true);
		});
		/*非安全环境（如局域网 HTTP 的 iPhone）没有 getUserMedia，
		触摸设备用带 capture 的文件输入直接盖在拍照按钮上，真实点击唤起系统相机；
		桌面端浏览器在 HTTP 下无法调用摄像头，不再弹出文件选择，改为提示改用 localhost 或 HTTPS*/
		var noCamera = window.isSecureContext === false || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia,
			isTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints || 0) > 0;
		if (arg.camera === false) {
			/*主动关闭拍摄照片功能*/
			dom.camerasImage.style.display = "none";
		} else if (noCamera && isTouch) {
			var camInput = document.createElement("input");
			camInput.type = "file";
			camInput.accept = "image/*";
			camInput.setAttribute("capture", "environment");
			camInput.setAttribute("name", "CamFile");
			camInput.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:3;";
			camInput.onclick = function(e) {
				e.stopPropagation && e.stopPropagation();
			};
			camInput.onchange = function() {
				if (camInput.files && camInput.files.length) {
					up.Upsubmit(camInput);
				}
				camInput.value = "";
			};
			dom.camerasImage.appendChild(camInput);
			this.camInput = camInput;
		} else if (noCamera) {
			/*桌面端 HTTP 等环境无法调用摄像头，直接隐藏拍照入口*/
			dom.camerasImage.style.display = "none";
		}
		if (arg.selectImage === false) {
			/*主动关闭选择照片功能*/
			dom.selectImage.style.display = "none";
		}
		albumLis = dom.photoalbum.getElementsByTagName("li");
		for (i = 0; i < albumLis.length; i++) {
			albumLis[i].onclick = function() {
				var serveUrl = this.getElementsByTagName("img")[0].getAttribute("serveUrl");
				this_.HTML5.ImagesType = this_.getImageType(serveUrl);
				this_.run(serveUrl);
				dom.photoalbum.style.display = "none";
			};
		}
		/*相册默认不加载图片，打开相册时再赋值，避免首屏预加载整组大图*/
		var loadAlbum = function() {
			var imgs = dom.photoalbum.getElementsByTagName("img"),
				j, src;
			for (j = 0; j < imgs.length; j++) {
				if (imgs[j].getAttribute("src")) continue;
				src = imgs[j].getAttribute("data-src");
				if (src) imgs[j].src = src;
			}
		};
		/*按剩余入口数量重新排布：3 个保持原间距，2 个居中，1 个居中；移动端由 CSS 弹性布局控制*/
		if (!albumLis.length) dom.PhotoLoading.style.display = "none";
		entries = [];
		if (dom.selectImage.style.display !== "none") entries.push(dom.selectImage);
		if (albumLis.length) entries.push(dom.PhotoLoading);
		if (dom.camerasImage.style.display !== "none") entries.push(dom.camerasImage);
		/*记录实际入口数量，移动端半透明面板据此调整高度*/
		addClass(dom.SelectBox, "sp-select-count-" + entries.length);
		if (!arg.mobileUI) {
			tops = entries.length === 3 ? ["25%", "52%", "79%"] : entries.length === 2 ? ["37%", "63%"] : ["50%"];
			for (i = 0; i < entries.length; i++) {
				entries[i].style.top = tops[i];
			}
		}
		if (!entries.length) dom.SelectBox.style.display = "none";
		dom.PhotoLoading.onclick = function() {
			loadAlbum();
			dom.photoalbum.style.display = "block";
		};
		dom.close.onclick = function() {
			dom.photoalbum.style.display = "none";
		};
		dom.camerasImage.onclick = function() {
			if (noCamera) {
				/*移动端由上面的相机输入框接管；桌面端 HTTP 无法调用摄像头，给出明确提示*/
				if (this_.camInput) {
					this_.camInput.click();
				} else {
					this_.SendUserMsg("当前使用 HTTP 访问，浏览器禁止调用摄像头，请改用 http://localhost 或 HTTPS 地址打开", 6e3, 0, "#f4102b", "#fff", true, true);
				}
				return;
			}
			dom.CamBox.style.display = "block";
			this_.camera = new window.ShearPhoto.Camera(dom.CamFlash, {
				width: 1920,
				height: 1440,
				facingMode: "user",
				snapMax: 0,
				quality: 0.95
			});
			this_.camera.open(function(err) {
				if (err) {
					this_.closeCamera();
					this_.SendUserMsg("无法打开摄像头：" + (err.message || err), 5e3, 0, "#f4102b", "#fff", true, true);
				}
			});
		};
		dom.CamOk.onclick = function() {
			var shot;
			if (!this_.camera) return;
			shot = this_.camera.snap();
			this_.closeCamera();
			if (!shot) {
				this_.SendUserMsg("拍照失败，请重试", 3e3, 0, "#f4102b", "#fff", false);
				return;
			}
			this_.HTML5.ImagesType = "image/jpeg";
			this_.run(shot.dataURL, true);
		};
		dom.setCam.onclick = function() {
			if (!this_.camera) return;
			this_.camera.switchCamera(function(err) {
				if (err) {
					this_.SendUserMsg("切换摄像头失败：" + (err.message || err), 3e3, 0, "#f4102b", "#fff", false);
				}
			});
		};
		dom.camClose.onclick = function() {
			this_.closeCamera();
		};
	},
	init: function(arg) {
		var relativeUrl,
			mobileUI,
			containerWidth,
			selectBoxRoot,
			defaults = window.ShearPhoto.defaults,
			key;
		if (typeof arg !== "object" || arg === null) throw new Error("ShearPhoto: init 参数无效");
		/*记录用户是否显式指定高度，默认高度在窄桌面下需要跟随宽度等比缩放*/
		if (arg._spHeightExplicit === undefined) {
			arg._spHeightExplicit = !(arg.scopeHeight === undefined || arg.scopeHeight === null || arg.scopeHeight === "");
		}
		for (key in defaults) {
			if (Object.prototype.hasOwnProperty.call(defaults, key) && arg[key] === undefined) {
				arg[key] = defaults[key];
			}
		}
		if (Object.prototype.toString.call(arg.proportional) === "[object Array]") {
			arg.proportional = arg.proportional.slice(0);
		}
		/*记录原始尺寸，窗口变化时据此重新计算，避免百分比被反复解析成像素*/
		if (arg._spBaseWidth === undefined) {
			arg._spBaseWidth = arg.scopeWidth;
			arg._spBaseHeight = arg.scopeHeight;
			arg._spBasePreview = Object.prototype.toString.call(arg.preview) === "[object Array]" ? arg.preview.slice(0) : arg.preview;
		}
		/*容器宽度只读一次，避免重复触发样式计算*/
		containerWidth = getContainerWidth(arg.container);
		/*先解析百分比尺寸，再按容器做移动端收缩*/
		resolveScopeSize(arg, containerWidth);
		mobileUI = fitViewport(arg, containerWidth);
		arg.mobileUI = mobileUI;
		relativeUrl = typeof arg.relativeUrl === "string" ? arg.relativeUrl.replace(/^\s+|\s+$/g, "") : "";
		/*relativeUrl 必填，避免自动推断导致资源路径在不同部署环境出错*/
		if (!relativeUrl) throw new Error("ShearPhoto: relativeUrl 为必填项，请传入静态资源目录，例如 \"shearphoto_common/\"");
		arg.relativeUrl = relativeUrl.charAt(relativeUrl.length - 1) === "/" ? relativeUrl : relativeUrl + "/";
		arg.uploadUrl = typeof arg.uploadUrl === "string" ? arg.uploadUrl.replace(/^\s+|\s+$/g, "") : "";
		/*强制使用 HTML5，本地压缩、本地截图后直接提交*/
		this.HTML5.IfHTML5(this.transform, true, arg.HTML5MAX);
		if (!this.HTML5.canvas) throw new Error("ShearPhoto: 当前浏览器不支持 HTML5 上传，请升级浏览器");
		if (arg.container) this.buildDOM(arg);
		/*工具条升到根节点，横向拉满整个插件宽度（含左侧特效栏）*/
		if (arg.Shearbar && arg.Shearbar.parentNode && arg.Shearbar.parentNode.parentNode) {
			arg.Shearbar.parentNode.parentNode.appendChild(arg.Shearbar);
		}
		/*移动端选图界面升到根节点，未选图时可占满整行宽度*/
		selectBoxRoot = mobileUI && arg.SelectBox && arg.SelectBox.parentNode && arg.SelectBox.parentNode.parentNode && arg.SelectBox.parentNode.parentNode.parentNode;
		if (selectBoxRoot) selectBoxRoot.appendChild(arg.SelectBox);
		/*移动端布局由类名驱动，让 mobileBreakpoint / mobile 参数真正控制排版*/
		if (mobileUI && this.dom && this.dom.root) {
			var widget = this.dom.root.parentNode;
			addClass(widget, "sp-widget");
			addClass(widget, "sp-mobile");
			if (effectsVisible(arg)) addClass(widget, "sp-mobile-effects");
			if (arg.mobilePreview) addClass(widget, "sp-mobile-preview");
			if (widget && arg.mobileEffectsHeight > 0) {
				widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
			}
			syncMobileRowWidth(arg, widget);
			syncMobileSelectSize(arg, widget);
		}
		if (!arg.scope) throw new Error("ShearPhoto: 缺少 container 或 scope 对象");
		this.arg = arg;
		/*供预览/特效面板切换显示状态时回调，重新计算移动端宽度*/
		arg._spInstance = this;
		/*支持在 init 里直接传 complete 回调；也保留 photo.complete = fn 的写法*/
		if (typeof arg.complete === "function") this.complete = arg.complete;
		arg.Shearbar.style.display = "none";
		arg.scope.style.width = arg.black.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		arg.scope.style.height = arg.black.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		var scopeparentNode = arg.scope.parentNode;
		scopeparentNode.style.width = scopeparentNode.parentNode.style.width = arg.scopeWidth + 2 + "px";
		var opacityFun = function(t, n) {
			t.style.opacity = n;
		};
		this.HTML5.HTML5LT(arg.translate3d && this.transform);
		if (arg.Border > 0) {
			arg.DynamicBorder[0].style.display = arg.DynamicBorder[1].style.display = arg.DynamicBorder[2].style.display = arg.DynamicBorder[3].style.display = "none";
			arg.DynamicBorder[0].style.background = arg.DynamicBorder[1].style.background = arg.DynamicBorder[2].style.background = arg.DynamicBorder[3].style.background = "#FFF";
			for (var a in arg.to) {
				arg.to[a].style.border = "1px solid" + " " + arg.BorderColor;
				arg.to[a].style.background = arg.BorderColor;
				opacityFun(arg.to[a], 1);
			}
			arg.form.style.border = arg.Border + "px" + "  " + arg.BorderStyle + "  " + arg.BorderColor;
		}
		arg.black.style.background = arg.backgroundColor;
		opacityFun(arg.black, arg.backgroundOpacity);
		this.preview.run(arg, this);
		this.preview.arg = arg;
		/*工具条拉满整个插件宽度，旋转按钮分列滑条左右*/
		arg.Shearbar.style.width = "100%";
		arg.Shearbar.style.marginLeft = "0";
		arg.Shearbar.style.marginRight = "0";
		arg.scope.ondragstart = function() {
			return false;
		};

		if (this.preview.EffTrue = arg.HTML5Effects !== false && this.HTML5.canvas && arg.Effects) {
			var EffectsA = arg.Effects.getElementsByTagName("a"),
				EffectsAi, EffectsAiclick = this.HTML5.Effects;
			this.HTML5.artwork = this.HTML5.Aclick = EffectsA[0];
			for (var i = 0; i < EffectsA.length; i++) {
				EffectsAi = EffectsA[i];
				EffectsAi.onclick = EffectsAiclick.call(this, EffectsAi.getAttribute("StrEvent"), this.HTML5);
			}
		}
		if (this.dom) {
			this.bindUI();
			this.bindPinch();
			if (this.dom.loading && this.dom.loading.parentNode) this.dom.loading.parentNode.removeChild(this.dom.loading);
			this.dom.root.style.visibility = "visible";
		}
		this.bindResponsive();
		this.pointhandle(3e3, 10, "请选择本地照片、相册、拍照，进行截取头像", 2, "#307ff6", "#fff");
	},
	/*监听窗口变化，动态切换移动端布局 / 调整编辑区尺寸*/
	bindResponsive: function() {
		var this_ = this,
			later;
		if (this._responsiveBound) return;
		this._responsiveBound = true;
		later = function() {
			if (this_._responsiveTimer) clearTimeout(this_._responsiveTimer);
			this_._responsiveTimer = setTimeout(function() {
				this_._responsiveTimer = null;
				this_.ResponsiveLayout();
			}, 160);
		};
		this.addEvent(window, "resize", later);
		this.addEvent(window, "orientationchange", later);
		/*保存同一个引用，destroy 时才能正确解绑*/
		this._responsiveHandler = later;
		if (typeof window.ResizeObserver === "function" && this.arg && this.arg.container) {
			this._resizeObserver = new window.ResizeObserver(later);
			this._resizeObserver.observe(this.arg.container);
		}
	},
	/*按当前容器和视口重新计算布局*/
	ResponsiveLayout: function() {
		var arg = this.arg,
			next,
			containerWidth;
		if (!arg || !arg.scope || arg._spBaseWidth === undefined) return;
		next = {
			scopeWidth: arg._spBaseWidth,
			scopeHeight: arg._spBaseHeight,
			preview: Object.prototype.toString.call(arg._spBasePreview) === "[object Array]" ? arg._spBasePreview.slice(0) : arg._spBasePreview,
			container: arg.container,
			mobile: arg.mobile,
			mobileBreakpoint: arg.mobileBreakpoint,
			mobileScopeWidth: arg.mobileScopeWidth,
			_spHeightExplicit: arg._spHeightExplicit,
			HTML5Effects: arg.HTML5Effects,
			Effects: arg.Effects
		};
		/*容器宽度只读一次，resolve 和 fit 共用，减少 resize 时的强制布局*/
		containerWidth = getContainerWidth(arg.container);
		resolveScopeSize(next, containerWidth);
		next.mobileUI = fitViewport(next, containerWidth);
		if (next.scopeWidth === arg.scopeWidth && next.scopeHeight === arg.scopeHeight && next.mobileUI === arg.mobileUI) {
			/*尺寸没变但特效栏可能刚显示/隐藏，工具条宽度仍需同步*/
			syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
			syncMobileSelectSize(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
			/*完成界面显示时同步一次归属，避免跨断点后留在错误的父节点*/
			if (this._completed) this.layoutComplete();
			return;
		}
		arg.scopeWidth = next.scopeWidth;
		arg.scopeHeight = next.scopeHeight;
		arg.preview = next.preview;
		if (next.mobileUI !== arg.mobileUI) {
			arg.mobileUI = next.mobileUI;
			this.applyMobile(next.mobileUI);
		}
		syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
		this.resizeLayout();
	},
	/*切换移动端 / 桌面端标记，并调整选图层的归属*/
	applyMobile: function(mobile) {
		var arg = this.arg,
			widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		if (!widget) return;
		/*完成界面跨断点切换时，同步隐藏 / 显示编辑区*/
		if (this._completed) {
			mobile ? addClass(widget, "sp-completed") : removeClass(widget, "sp-completed");
		}
		if (mobile) {
			addClass(widget, "sp-mobile");
			effectsVisible(arg) ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
			arg.mobilePreview ? addClass(widget, "sp-mobile-preview") : removeClass(widget, "sp-mobile-preview");
			if (arg.mobileEffectsHeight > 0) {
				widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
			}
			syncMobileRowWidth(arg, widget);
			syncMobileSelectSize(arg, widget);
			if (arg.SelectBox && arg.SelectBox.parentNode !== this.dom.root) {
				this.dom.root.appendChild(arg.SelectBox);
			}
		} else {
			removeClass(widget, "sp-mobile");
			removeClass(widget, "sp-mobile-effects");
			removeClass(widget, "sp-mobile-preview");
			widget.style.removeProperty("--sp-mobile-row-width");
			syncMobileSelectSize(arg, widget);
			if (arg.SelectBox && arg.SelectBox.parentNode !== arg.scope) {
				arg.scope.insertBefore(arg.SelectBox, arg.relat);
			}
		}
	},
	/*特效栏显示/隐藏后，同步移动端预留宽度并重新排版*/
	syncEffectsLayout: function() {
		var arg = this.arg,
			widget = this.dom && this.dom.root ? this.dom.root.parentNode : false,
			this_ = this;
		if (!arg || !widget || !arg.mobileUI) return;
		effectsVisible(arg) ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
		/*放到当前调用栈之后执行，避免预览/特效打开过程中重复排版*/
		if (this._syncTimer) clearTimeout(this._syncTimer);
		this._syncTimer = setTimeout(function() {
			this_._syncTimer = null;
			this_.ResponsiveLayout();
		}, 0);
	},
	/*只调整尺寸和位置，不重建 DOM，图片、旋转和特效都保留*/
	resizeLayout: function() {
		var arg = this.arg,
			scope = arg.scope,
			primary, root, scale, previewShown;
		scope.style.width = arg.black.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		scope.style.height = arg.black.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		if (arg.Effects) arg.Effects.style.height = arg.scopeHeight + "px";
		this.syncPreviewSize(arg);
		/*没载入图片或已点“重新选择”时，预览处于隐藏状态，resize 不能把它重新显示出来*/
		previewShown = this.preview.dom && this.preview.dom.style.display !== "none";
		if (previewShown && typeof this.preview.open_ === "function") {
			this.preview.open_(arg);
		} else {
			primary = scope.parentNode;
			root = primary.parentNode;
			var effw = arg.Effects && arg.Effects.style.display !== "none" ? arg.Effects.offsetWidth : 0;
			primary.style.width = arg.scopeWidth + 2 + "px";
			/*有特效栏时把特效栏宽度也算进去，避免截图区被挤到下一行*/
			root.style.width = arg.scopeWidth + (effw ? effw + 12 : 2) + "px";
			if (arg.Shearbar) arg.Shearbar.style.width = (effw + arg.scopeWidth + 2) + "px";
		}
		if (!this.ImgWidth) return;
		/*按新的编辑区尺寸重新摆放图片和截框*/
		this.BoxW = scope.offsetWidth - 2;
		this.BoxH = scope.offsetHeight - 2;
		this.saveL = this.saveT = false;
		this.formLeft = this.formTop = false;
		this.setinitial(arg, true);
		if (this.MoveDiv) {
			this.MoveDiv.reckon(arg.relat, false);
			this.MoveDiv.arg.MoveWidth = this.relatW;
			this.MoveDiv.arg.MoveHeight = this.relatH;
			this.MoveDiv.DivW = this.formW + this.Mdouble;
			this.MoveDiv.DivH = this.formH + this.Mdouble;
			/*尺寸变化后重新居中截框，避免载图时移动端特效栏展开、截图区收缩后截框停在旧坐标*/
			this.MoveDiv.SetCenter(this.MoveDiv.arg);
		}
		/*缩放条宽度变了，重建拖动映射，并把滑块放回当前缩放位置*/
		scale = this.rotate && this.rotate % 180 ? this.ImgHeight / this.artworkH : this.ImgWidth / this.artworkW;
		if (typeof this.zoomEve === "function") this.zoomEve();
		this.zoom();
		this.restoreZoom(scale);
		this.layoutComplete();
	},
	/*视口切换后重新挂载截图完成层，避免移动端被截图区裁剪或留白*/
	layoutComplete: function() {
		var arg = this.arg,
			scope, root, complete, target;
		if (!arg) return;
		scope = arg.scope;
		root = scope.parentNode && scope.parentNode.parentNode;
		if (!root) return;
		complete = scope.querySelector(".sp-complete") || root.querySelector(".sp-complete");
		if (!complete) return;
		target = arg.mobileUI ? root : scope;
		if (complete.parentNode !== target) {
			if (arg.mobileUI) root.appendChild(complete);
			else scope.insertBefore(complete, scope.childNodes[0]);
		}
		complete.style.height = arg.scopeHeight + "px";
		complete.style.minHeight = arg.scopeHeight + "px";
	},
	/*按当前预览宽度重设预览框，窗口收缩时预览不会超出可用宽度*/
	syncPreviewSize: function(arg) {
		var preview = this.preview,
			widths = arg.preview,
			proportional = arg.proportional[0],
			nodes, width, i;
		if (!preview.dom || Object.prototype.toString.call(widths) !== "[object Array]") return;
		nodes = preview.dom.getElementsByTagName("a");
		if (!nodes.length) return;
		preview.domWidth = 0;
		for (i = 0; i < nodes.length && i < widths.length; i++) {
			width = widths[i];
			nodes[i].style.width = width + "px";
			nodes[i].style.height = proportional > 0 ? Math.round(width / proportional) + "px" : "auto";
			preview.domWidth += width + 20;
		}
	},
	/*根据当前缩放比例还原缩放条滑块位置*/
	restoreZoom: function(scale) {
		var arg = this.arg,
			track = arg.ZoomDist,
			bar = arg.ZoomBar,
			maxL, bisect, L, top;
		if (!track || !bar || !track.clientWidth) return;
		/*优先使用拖动时的实际可移动距离，避免轨道边框造成几个像素的偏差*/
		maxL = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, track.clientWidth - bar.offsetWidth);
		bisect = this._zoomBisect > 0 ? this._zoomBisect : maxL / 2;
		if (!(scale > 0)) scale = 1;
		/*与 zoomMoveFun 的比例映射保持一致：0.1~1 对应左半段，1~3 对应右半段*/
		L = scale <= 1 ? (scale * 100 - 10) * bisect / 90 : (scale + 1) * bisect / 2;
		L = Math.max(0, Math.min(maxL, L));
		top = Math.max(0, Math.round((track.clientHeight - bar.offsetHeight) / 2));
		this.HTML5.setLT(bar, L + "px", top + "px");
	},
	zoom: function() {
		var this_ = this,
			zoom = new window.ShearPhoto.MoveDiv(),
			zoomMoveFun;
		zoom.reckon(this_.arg.ZoomDist, false);
		zoom.selectionempty = this_.selectionempty;
		zoom.HTML5 = this.HTML5;
		var Draggable = this_.arg.ZoomBar,
			MH, MW, thePro;

		function SetMHW(PRO) {
			if (PRO) {
				MH = this_.Min;
				MW = Math.round(MH * PRO);
				if (MW < this_.Min) {
					MW = this_.Min;
					MH = Math.round(MW / PRO);
				}
			} else {
				MW = MH = this_.Min;
			}
		}
		SetMHW(this_.arg.proportional[0]);
		zoomMoveFun = function(L) {
			var schedule;
			if (L < bisect) schedule = Math.round(Zoomout * L + 10) / 100;
			else schedule = Math.round(L * magnify - 100) / 100;
			var W = Math.round(this_.artworkW * schedule),
				H = Math.round(this_.artworkH * schedule);
			W < MW && (W = MW, H = Math.round(W / this_.ImgScales));
			H < MH && (H = MH, W = Math.round(H * this_.ImgScales));
			var IMGWH = this_.ImgRotateFun(W, H);
			this_.ImgWidth = IMGWH[0];
			this_.ImgHeight = IMGWH[1];
			this_.arg.ImgMain.style.width = this_.arg.ImgDom.style.width = W + "px";
			this_.arg.ImgMain.style.height = this_.arg.ImgDom.style.height = H + "px";
			this_.preview.WH = [W, H];
			this_.setinitial(this_.arg, true);
		};
		zoom.run({
			to: [Draggable],
			form: Draggable,
			MoveWidth: zoom.ReckonWH.W,
			MoveHeight: zoom.ReckonWH.H,
			shifting: new Array(),
			center: 1,
			zIndex: 100,
			DivDownFun: function() {
				this_.saveL = this_.formLeft + this_.relatL;
				this_.saveT = this_.formTop + this_.relatT;
			},
			cursor: "pointer",
			MoveFun: zoomMoveFun
		});
		this_.zoomEve = function() {
			zoom.delDownEve();
		};
		var zoomMAx = zoom.ReckonWH.W - zoom.DivW,
			bisect = zoomMAx * .5,
			magnify = 200 / bisect,
			Zoomout = 90 / bisect;
		/*记录本次布局的可移动距离，resize 还原滑块时与拖动映射保持一致*/
		this._zoomMaxL = zoomMAx;
		this._zoomBisect = bisect;
		/*进度条支持点击 / 触摸跳转，不再只能拖动滑块*/
		var zoomTrackJump = function(event) {
			event = event || window.event;
			var target = event.target || event.srcElement,
				point = event.touches && event.touches[0] ? event.touches[0] : event,
				rect, L, maxL;
			if (target === Draggable) return;
			event.preventDefault && event.preventDefault();
			rect = this_.arg.ZoomDist.getBoundingClientRect();
			maxL = zoom.ReckonWH.W - zoom.DivW;
			L = point.clientX - rect.left - zoom.DivW / 2;
			L = L < 0 ? 0 : (L > maxL ? maxL : L);
			/*走统一的位置写入，兼容 translate3d 与 left 两种模式，避免直接改 left 造成偏移叠加*/
			zoom.HTML5.setLT(Draggable, L + "px", "0px");
			zoomMoveFun(L, 0, [maxL, 0]);
		};
		this_.arg.ZoomDist.onmousedown = zoomTrackJump;
		this_.arg.ZoomDist.ontouchstart = zoomTrackJump;
	},
	PointerShape: function(Shape) {
		this.arg.scope.style.cursor = this.arg.form.style.cursor = Shape;
	},
	DelPointerShape: function() {
		this.arg.scope.style.cursor = "";
		this.arg.form.style.cursor = "move";
	},
	ShearPhotoDown: function(obj, fun) {
		this.addEvent(obj, "mousedown", fun);
		this.addEvent(obj, "touchstart", fun);
	},
	delShearPhotoDown: function(obj, fun) {
		this.delEvent(obj, "mousedown", fun);
		this.delEvent(obj, "touchstart", fun);
	},
	et: function() {
		for (var a in this.arg.to) {
			if (!Object.prototype.hasOwnProperty.call(this.arg.to, a)) continue;
			if (typeof this.DivDownEVe[a] !== "function") {
				this.DivDownEVe[a] = this.DivDown(a);
			} else {
				this.delShearPhotoDown(this.arg.to[a], this.DivDownEVe[a]);
			}
			this.ShearPhotoDown(this.arg.to[a], this.DivDownEVe[a]);
		}
	},
	/*触摸屏双指缩放截框：以截框中心为基准缩放，靠近图片边缘时自动向图片内部扩展*/
	cancelPinch: function() {
		var state = this.pinchState;
		if (state) {
			state.active = false;
			if (state.raf && window.cancelAnimationFrame) {
				window.cancelAnimationFrame(state.raf);
			}
			state.raf = 0;
			state.last = null;
		}
		this.pinchActive = false;
		if (this.MoveDiv) {
			this.MoveDiv.pinchActive = false;
		}
	},
	bindPinch: function() {
		var this_ = this,
			scope = this.arg.scope,
			state = this.pinchState = {
				active: false,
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
		if (!scope || !scope.addEventListener) return;
		function distance(touches) {
			var dx = touches[0].clientX - touches[1].clientX,
				dy = touches[0].clientY - touches[1].clientY;
			return Math.sqrt(dx * dx + dy * dy) || 1;
		}
		function start(e) {
			if (!this_.formAllW || !e.touches || e.touches.length !== 2) return;
			e.cancelable && e.preventDefault();
			e.stopPropagation && e.stopPropagation();
			/*取消上一轮尚未执行的帧，避免旧坐标覆盖本轮手势*/
			if (state.raf && window.cancelAnimationFrame) {
				window.cancelAnimationFrame(state.raf);
			}
			state.raf = 0;
			state.last = null;
			this_.pinchActive = true;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = true;
			state.active = true;
			state.dist = distance(e.touches);
			state.w = this_.formAllW;
			state.h = this_.formAllH;
			state.cx = this_.formLeft + state.w / 2;
			state.cy = this_.formTop + state.h / 2;
			state.min = Math.max(this_.Min / state.w, this_.Min / state.h);
			/*最大不超过整张图片；靠近边缘时由 L/T 约束自动向图片内部扩展*/
			state.max = Math.min(this_.relatW / state.w, this_.relatH / state.h);
			if (!(state.max > state.min)) state.max = state.min;
		}
		function apply(touches) {
			if (this_._destroyed) return;
			var scale = distance(touches) / state.dist,
				iW, iH, L, T;
			scale < state.min && (scale = state.min);
			scale > state.max && (scale = state.max);
			iW = Math.round(state.w * scale);
			iH = Math.round(state.h * scale);
			if (this_.arg.proportional[0]) iH = Math.round(iW / this_.arg.proportional[0]);
			iW < this_.Min && (iW = this_.Min);
			iH < this_.Min && (iH = this_.Min);
			/*截框最大不超过图片本身，超出时向图片内部收缩*/
			if (iW > this_.relatW) {
				iW = this_.relatW;
				if (this_.arg.proportional[0]) iH = Math.round(iW / this_.arg.proportional[0]);
			}
			if (iH > this_.relatH) {
				iH = this_.relatH;
				if (this_.arg.proportional[0]) iW = Math.round(iH * this_.arg.proportional[0]);
			}
			L = Math.round(state.cx - iW / 2);
			T = Math.round(state.cy - iH / 2);
			L < 0 && (L = 0);
			T < 0 && (T = 0);
			L > this_.relatW - iW && (L = this_.relatW - iW);
			T > this_.relatH - iH && (T = this_.relatH - iH);
			this_.formAllW = iW;
			this_.formAllH = iH;
			this_.formW = iW - this_.Mdouble;
			this_.formH = iH - this_.Mdouble;
			this_.formLeft = L;
			this_.formTop = T;
			/*尺寸加在小图上，位置移动外层的截框容器，和拉伸手柄的布局方式保持一致*/
			this_.HTML5.setLT(this_.formParent, L + "px", T + "px");
			this_.arg.form.style.width = this_.formW + "px";
			this_.arg.form.style.height = this_.formH + "px";
			/*缩放截框时临时冻结大图，避免 traverse 跟随计算导致图片抖动*/
			var traverse = this_.arg.traverse;
			this_.arg.traverse = false;
			this_.MovePhoto(true, 0, 0);
			this_.arg.traverse = traverse;
		}
		function move(e) {
			if (!state.active || !e.touches || e.touches.length !== 2) return;
			e.cancelable && e.preventDefault();
			/*只记录最新坐标，每帧最多更新一次 DOM，降低高刷屏上的重排次数*/
			state.last = [
				{ clientX: e.touches[0].clientX, clientY: e.touches[0].clientY },
				{ clientX: e.touches[1].clientX, clientY: e.touches[1].clientY }
			];
			if (state.raf) return;
			if (typeof window.requestAnimationFrame !== "function") {
				apply(state.last);
				state.last = null;
				return;
			}
			state.raf = window.requestAnimationFrame(function() {
				state.raf = 0;
				var touches = state.last;
				state.last = null;
				if (state.active && touches) apply(touches);
			});
		}
		function end(e) {
			/*手指离开前把最后一帧坐标补上，避免松手时停在上一帧*/
			if (state.raf && window.cancelAnimationFrame) {
				window.cancelAnimationFrame(state.raf);
			}
			state.raf = 0;
			if (state.last && state.active) {
				apply(state.last);
				state.last = null;
			}
			if (!state.active) return;
			if (e.touches && e.touches.length > 1) return;
			state.active = false;
			this_.pinchActive = false;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = false;
			if (this_.DomMoveEve) this_.DomUp(this_)();
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) this_.MoveDiv.DomUp(this_.MoveDiv)();
			typeof this_.arg.UpFun === "function" && this_.arg.UpFun();
		}
		scope.addEventListener("touchstart", start, true);
		/*必须用 passive:false，否则 iOS 会忽略 preventDefault 导致页面跟着缩放*/
		scope.addEventListener("touchmove", move, { passive: false });
		scope.addEventListener("touchend", end, false);
		scope.addEventListener("touchcancel", end, false);
		scope.addEventListener("gesturestart", function(e) {
			if (this_.formAllW && e.cancelable) e.preventDefault();
		}, false);
		scope.addEventListener("gesturechange", function(e) {
			if (this_.formAllW && e.cancelable) e.preventDefault();
		}, false);
	},
	addEvent: function(obj, evetype, fun) {
		/*触摸事件必须显式 passive:false，否则 iOS 按被动监听处理，拖动时页面会跟着滚动*/
		if (evetype === "touchmove" || evetype === "touchstart") {
			try {
				obj.addEventListener(evetype, fun, { passive: false });
				return;
			} catch (e) {}
		}
		obj.addEventListener(evetype, fun, false);
	},
	delEvent: function(obj, evetype, fun) {
		obj.removeEventListener(evetype, fun, false);
	},
	DomUp: function(dom) {
		var this_ = this;
		return function() {
			typeof this_.arg.UpFun === "function" && this_.arg.UpFun();
			this_.DelPointerShape();
			typeof this_.DomMoveEve === "function" && this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
			if (typeof this_.DomUpEve === "function") {
				this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
				this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
				this_.delEvent(window, "blur", this_.DomUpEve);
			}
			return false;
		};
	},
	setWHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iW > MaxW && (iW = MaxW);
		iH > MaxH && (iH = MaxH);
		iW < this.Min && (iW = this.Min);
		iH < this.Min && (iH = this.Min);
		return [iW, iH];
	},
	setWfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iW > MaxW && (iW = MaxW);
		iW < this.Min && (iW = this.Min);
		return [iW, this.formAllH];
	},
	setHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iH > MaxH && (iH = MaxH);
		iH < this.Min && (iH = this.Min);
		return [this.formAllW, iH];
	},
	CycleCalculation: function(iW, iH, proportional, MaxW, MaxH) {
		if (!proportional) {
			iW > MaxW && (iW = MaxW);
			iH > MaxH && (iH = MaxH);
			iW < this.Min && (iW = this.Min);
			iH < this.Min && (iH = this.Min);
			return [iW, iH];
		}
		/*循环修正，避免原递归一直使用初始参数导致栈溢出*/
		for (var guard = 0; guard < 20; guard++) {
			if (iH > MaxH) {
				iH = MaxH;
				iW = Math.round(iH * proportional);
			} else if (iW > MaxW) {
				iW = MaxW;
				iH = Math.round(iW / proportional);
			} else if (iH < this.Min) {
				iH = this.Min;
				iW = Math.round(iH * proportional);
			} else if (iW < this.Min) {
				iW = this.Min;
				iH = Math.round(iW / proportional);
			} else {
				return [iW, iH];
			}
		}
		/*比例和最小/最大尺寸互相冲突时，最后再做一次独立边界限制*/
		iW > MaxW && (iW = MaxW);
		iH > MaxH && (iH = MaxH);
		iW < this.Min && (iW = this.Min);
		iH < this.Min && (iH = this.Min);
		return [iW, iH];
	},
	setHtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iW = Math.round(iH * proportional);
		return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
	},
	setWtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iH = Math.round(iW / proportional);
		return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
	},
	amend: function(iW, iH, formParent, strLL, strTT) {
		var L = iW - this.formAllW,
			T = iH - this.formAllH,
			Left, Top, ImgLeft, ImgTop, this_ = this,
			HTML5 = this.HTML5,
			fun = {
				LL: function() {
					Left = Math.round(this_.formLeft - L);
					this_.formLeft = Left;
					HTML5.setL(formParent, Left + "px");
				},
				TT: function() {
					Top = Math.round(this_.formTop - T);
					this_.formTop = Top;
					HTML5.setT(formParent, Top + "px");
				},
				ML: function() {
					L *= .5;
					Left = this_.formLeft - L;
					this_.formLeft = Left;
					HTML5.setL(formParent, Left + "px");
				},
				MT: function() {
					T *= .5;
					Top = this_.formTop - T;
					this_.formTop = Top;
					HTML5.setT(formParent, Top + "px");
				},
				NO: function() {}
			};
		fun[strLL](), fun[strTT]();
	},
	DomMove: function(this_, dom, disX, disY, PNW, PNH, formParent, MaxW, MaxH, strLL, strTT) {
		var eveclientX, eveclientY, drawWH, iW, iH, argform, iHH, iWW, ImgMain = this_.arg.ImgMain,
			ImgDom = this_.arg.ImgDom,
			/*触摸移动限制到约 60fps，避免高刷屏每个 touchmove 都重排重绘*/
			lastMove = 0,
			now;
		if (typeof this_.DomUpEve === "function") {
			this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, "blur", this_.DomUpEve);
		}
		this_.DomUpEve = this_.DomUp(dom);
		this_.addEvent(document, this_.eveMold[2], this_.DomUpEve);
		this_.addEvent(window, this_.eveMold[2], this_.DomUpEve);
		this_.addEvent(window, "blur", this_.DomUpEve);
		return function(eve) {
			if (this_.pinchActive) return false;
			if (eve.button > 1) {
				this_.DomUp(this)();
				return false;
			}
			eveclientX = this_.eveMold[3](eve, "clientX"), eveclientY = this_.eveMold[3](eve, "clientY");
			if (eve.touches) {
				eve.cancelable && eve.preventDefault && eve.preventDefault();
				now = Date.now();
				if (now - lastMove < 15) return false;
				lastMove = now;
			} else {
				this_.selectionempty();
			}
			argform = this_.arg.form;
			iW = PNW * (eveclientX - disX);
			iH = PNH * (eveclientY - disY);
			drawWH = this_.drawfun(argform, iW, iH, this_.arg.proportional[0], MaxW, MaxH);
			iW = drawWH[0];
			iH = drawWH[1];
			this_.amend(iW, iH, formParent, strLL, strTT);
			this_.formAllW = iW;
			this_.formAllH = iH;
			iW = this_.formW = iW - this_.Mdouble;
			iH = this_.formH = iH - this_.Mdouble;
			argform.style.width = iW + "px", argform.style.height = iH + "px";

			this_.MovePhoto(true, 0, 0);
			return false;
		};
	},
	defaultShear: function() {
		this.cancelPinch();
		this.arg.Shearbar.style.display = "none";
		typeof this.MoveDivEve === "function" && this.MoveDivEve();
		typeof this.zoomEve === "function" && this.zoomEve();
		this.arg.ImgMain.style.cssText = this.arg.ImgDom.style.cssText = "";
		this.arg = this.ImgUrl = this.formW = this.formH = this.formAllW = this.formAllH = this.drawfun = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.Border = this.Mdouble = this.ImgScales = this.Min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = this.HTML5.PhotoHTML5True = false;
		this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0;
		this.preview.isW = [];
		this.preview.isH = [];
		this.ImgRotateFun = function(W, H) {
			return [W, H];
		};
	},
	SendUserMsg: function(msg, n, p, b, c, i, k, f) {
		this.arg.black.style.zIndex = i ? 199 : 99;
		this.pointhandle(n, 5, msg, p, b, c, f);
		k ? this.arg.Shearbar.style.display = "none" : this.arg.Shearbar.style.display = "";
	},
	again: function() {
		this.cancelPinch();
		this.arg.SelectBox.style.visibility = "visible";
		this.arg.Shearbar.style.display = "none";
		this.runImgUrl = false;
		this.HTML5.effectCache = {};
		/*让仍在处理中的旧特效结果失效，避免回到选图状态后又被写回图片*/
		this.HTML5.effectToken++;
		this.HTML5.lock = false;
		/*回到选图状态，清掉图片尺寸，resize 时不会再按旧图片重新排版*/
		this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = false;
		this.arg.ImgDom.src = this.arg.ImgMain.src = this.arg.relativeUrl + "images/default.gif";
	},
	/*销毁实例：供 Vue 等组件卸载时调用*/
	destroy: function() {
		if (this._destroyed) return;
		this._destroyed = true;
		var root = this.dom && this.dom.root,
			wrap;
		this.cancelPinch();
		if (this.preview && typeof this.preview.close_ === "function") {
			this.preview.close_();
		}
		if (typeof this.closeCamera === "function") {
			this.closeCamera();
		}
		/*让未完成的特效任务失效，防止结果写回已销毁的实例*/
		if (this.HTML5) {
			this.HTML5.effectToken++;
			this.HTML5.lock = false;
			this.HTML5.effectCache = {};
			this.HTML5.Aclick = false;
		}
		/*释放窗口监听与 ResizeObserver，避免组件卸载后实例被持续引用*/
		if (this._resizeObserver) {
			this._resizeObserver.disconnect();
			this._resizeObserver = false;
		}
		if (this._responsiveHandler) {
			this.delEvent(window, "resize", this._responsiveHandler);
			this.delEvent(window, "orientationchange", this._responsiveHandler);
			this._responsiveHandler = false;
		}
		this._responsiveBound = false;
		if (this._responsiveTimer) {
			clearTimeout(this._responsiveTimer);
			this._responsiveTimer = null;
		}
		if (this._syncTimer) {
			clearTimeout(this._syncTimer);
			this._syncTimer = null;
		}
		if (typeof this.MoveDivEve === "function") this.MoveDivEve();
		if (typeof this.zoomEve === "function") this.zoomEve();
		if (this.eveMold && typeof this.DomUpEve === "function") {
			this.delEvent(document, this.eveMold[2], this.DomUpEve);
			this.delEvent(window, this.eveMold[2], this.DomUpEve);
			this.delEvent(window, "blur", this.DomUpEve);
		}
		if (this.HTML5 && this.HTML5.BOLBID && this.HTML5.URL) {
			this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
			this.HTML5.BOLBID = false;
		}
		if (root) {
			wrap = root.parentNode;
			if (wrap && wrap.parentNode && hasClass(wrap, "sp-widget")) {
				wrap.parentNode.removeChild(wrap);
			}
		}
		if (this.preview) {
			this.preview.dom = false;
			this.preview.domimg = false;
			this.preview.parentNodes = false;
		}
		this._completed = false;
		this._events = {};
		this.dom = false;
		this.arg = false;
	},
	renderComplete: function(serverdata) {
		var scope = this.arg.scope,
			point = scope.childNodes[0],
			complete = document.createElement("div"),
			length = serverdata.length,
			creatImg, completeA, mobileRoot, widget, this_ = this,
			i;
		point && point.className === "point" && scope.removeChild(point);
		complete.className = "sp-complete";
		complete.style.height = this.arg.scopeHeight + "px";
		complete.style.minHeight = this.arg.scopeHeight + "px";
		this._completed = true;
		if (this.arg.mobileUI) {
			/*移动端完成界面挂到根节点，占满整行；插件高度随内容自适应*/
			mobileRoot = scope.parentNode.parentNode;
			widget = mobileRoot && mobileRoot.parentNode;
			mobileRoot.appendChild(complete);
			addClass(widget, "sp-completed");
		} else {
			scope.insertBefore(complete, scope.childNodes[0]);
		}
		for (i = 0; i < length; i++) {
			creatImg = document.createElement("img");
			complete.appendChild(creatImg);
			creatImg.src = resolveUrl(this.arg.relativeUrl, serverdata[i]["ImgUrl"]);
		}
		this.HTML5.EffectsReturn();
		this.HTML5.BOLBID && this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
		creatImg = document.createElement("DIV");
		creatImg.className = "sp-complete-txt";
		creatImg.innerHTML = '<strong><i></i>恭喜你！截图成功</strong><p>以上是你图片的' + length + '种尺寸</p><a href="javascript:;" class="sp-complete-a">完成</a>';
		complete.appendChild(creatImg);
		completeA = complete.getElementsByTagName("a")[0];
		this.preview.close_();
		completeA.onclick = function() {
			completeA.onclick = null;
			this_._completed = false;
			complete.parentNode.removeChild(complete);
			if (this_.dom && this_.dom.root) {
				removeClass(this_.dom.root.parentNode, "sp-completed");
			}
			this_.again();
			this_.pointhandle(3e3, 10, "截图完成！已返回！", 2, "#fbeb61", "#3a414c");
		};
	},
	CoordinateData: function() {
		var SendPHPSmaller = function(W, H, P) {
				if (W < 1) {
					W = 1;
					H = Math.round(1 / P);
				}
				if (H < 1) {
					H = 1;
					W = Math.round(P);
				}
				return [W, H];
			},
			SendArry = {},
			R = {
				1: 270,
				2: 180,
				3: 90,
				"90": 270,
				"180": 180,
				"270": 90
			}[this.rotate] || (R = this.rotate),
			XYWHP = this.ImgOWidth / (R % 180 === 0 ? this.ImgWidth : this.ImgHeight),
			imgRect, formRect, scaleX, scaleY, P, Smaller;
		SendArry.R = R;
		SendArry.X = Math.round((Math.abs(this.ImgDomL) - this.Border) * XYWHP);
		SendArry.Y = Math.round((Math.abs(this.ImgDomT) - this.Border) * XYWHP);
		/*未旋转时按实际渲染尺寸换算，避免外部 CSS 缩放图片导致输出宽高偏差*/
		if (R === 0 && this.arg.ImgMain && this.arg.form && this.arg.ImgMain.getBoundingClientRect && this.arg.form.getBoundingClientRect) {
			imgRect = this.arg.ImgMain.getBoundingClientRect();
			formRect = this.arg.form.getBoundingClientRect();
			if (imgRect.width > 0 && imgRect.height > 0 && formRect.width > 0 && formRect.height > 0) {
				scaleX = this.ImgOWidth / imgRect.width;
				scaleY = this.ImgOHeight / imgRect.height;
				SendArry.X = Math.round((formRect.left - imgRect.left) * scaleX);
				SendArry.Y = Math.round((formRect.top - imgRect.top) * scaleY);
				SendArry.IW = Math.round(formRect.width * scaleX);
				SendArry.IH = Math.round(formRect.height * scaleY);
			}
		}
		SendArry.P = this.arg.proportional[0];
		P = this.formAllW / this.formAllH;
		Smaller = SendPHPSmaller(SendArry.IW || Math.round(this.formAllW * XYWHP), SendArry.IH || Math.round(this.formAllH * XYWHP), P);
		SendArry.IW = Smaller[0];
		SendArry.IH = Smaller[1];
		Smaller = SendPHPSmaller(this.formAllW, this.formAllH, P);
		SendArry.FW = Smaller[0];
		SendArry.FH = Smaller[1];
		return SendArry;
	},
	/*组装最终提交内容：extraParams + 与后端同名的图片字段，钩子里看到的就是这份数据*/
	ExtendSubmitData: function(postArgs, SendArry, photoBlob) {
		var data = {},
			key;
		if (Object.prototype.toString.call(postArgs) === "[object Object]") {
			for (key in postArgs) {
				if (Object.prototype.hasOwnProperty.call(postArgs, key)) {
					data[key] = postArgs[key];
				}
			}
		}
		data.ShearPhotoIW = SendArry.IW;
		data.ShearPhotoIH = SendArry.IH;
		data.ShearPhotoFW = SendArry.FW;
		data.ShearPhotoFH = SendArry.FH;
		data.ShearPhotoP = SendArry.P;
		/*裁剪后的图片 Blob，对应后端 UpFile，可直接替换*/
		data.UpFile = photoBlob;
		return data;
	},
	/*把 beforeSubmit 修改后的图片字段写回截图参数，让修改真正生效*/
	ApplySubmitData: function(submitData, SendArry) {
		var fields = {
				ShearPhotoIW: "IW",
				ShearPhotoIH: "IH",
				ShearPhotoFW: "FW",
				ShearPhotoFH: "FH",
				ShearPhotoP: "P"
			},
			key, value;
		if (Object.prototype.toString.call(submitData) !== "[object Object]") return;
		for (key in fields) {
			if (Object.prototype.hasOwnProperty.call(fields, key) && submitData[key] !== undefined) {
				value = parseFloat(submitData[key]);
				if (!isNaN(value)) SendArry[fields[key]] = value;
			}
		}
		/*尺寸必须是正整数*/
		SendArry.IW = Math.max(1, Math.round(SendArry.IW));
		SendArry.IH = Math.max(1, Math.round(SendArry.IH));
		SendArry.FW = Math.max(1, Math.round(SendArry.FW));
		SendArry.FH = Math.max(1, Math.round(SendArry.FH));
	},
	SendPHP: function(postArgs) {
		/*uploadUrl 必填，未配置时直接提示，避免提交到空地址*/
		if (!this.arg.uploadUrl) {
			this.SendUserMsg("请先在 init 的 uploadUrl 中配置截图接口地址", 3e3, 1, "#fbeb61", "#3a414c", false);
			return;
		}
		if (this.HTML5.lock) {
			this.SendUserMsg("特效处理中，请稍等...", 1500, 1, "#fbeb61", "#3a414c", false);
			return;
		}
		var this_ = this,
			SendArry, HTML5 = this.HTML5,
			ResultData, submitData;
		this.SendUserMsg("正在为你处理截图，稍等...", 0, 2, "#fbeb61", "#3a414c", true, true, function() {
			try {
				HTML5.BOLBID && HTML5.URL.revokeObjectURL(HTML5.BOLBID);
				SendArry = this_.CoordinateData();
				/*先按当前参数生成裁剪图 Blob，供钩子读取或替换*/
				var photoBlob = HTML5.CanvasBlob(SendArry, this_);
				/*交给钩子的就是最终提交内容，字段与后端接收的一致*/
				submitData = this_.ExtendSubmitData(postArgs, SendArry, photoBlob);
				if (typeof this_.arg.beforeSubmit === "function") {
					var hookResult = this_.arg.beforeSubmit(submitData, this_);
					if (hookResult === false) {
						this_.SendUserMsg("已取消提交", 1500, 1, "#fbeb61", "#3a414c", false);
						return;
					}
					if (hookResult && typeof hookResult === "object") {
						submitData = hookResult;
					}
				}
				/*把修改后的图片字段写回截图参数，让修改真正生效*/
				this_.ApplySubmitData(submitData, SendArry);
				/*钩子替换了 Blob 就上传新图片，否则按修改后的参数重新绘制*/
				var finalBlob = null;
				if (submitData.UpFile && submitData.UpFile !== photoBlob && Object.prototype.toString.call(submitData.UpFile) === "[object Blob]") {
					finalBlob = submitData.UpFile;
				}
				ResultData = HTML5.CanvasImg(SendArry, submitData, this_, finalBlob);
			} catch (e) {
				this_.SendUserMsg("错误：切割图片时严重报错,请更换浏览器试试，或者换张图片", 5e3, 0, "#f4102b", "#fff", false);
				return;
			}
			this_.MyAjax.carry({
				url: this_.arg.uploadUrl,
				data: ResultData,
				type: "POST",
				timeout: 9e4,
				async: true,
				lock: true,
				complete: false,
				success: function(serverdata) {
					serverdata = window.ShearPhoto.JsonString.StringToJson(serverdata);
					if (serverdata === false) {
						this_.SendUserMsg("错误：请保证后端环境运行正常", 5e3, 0, "#f4102b", "#fff", false);
						return;
					}
					if (serverdata["erro"]) {
						this_.SendUserMsg("错误：" + serverdata["erro"], 5e3, 0, "#f4102b", "#fff", false);
						return;
					}
					this_.runImgUrl = false;
					if (typeof this_.complete === "function") {
						this_.complete(serverdata);
					} else {
						this_.renderComplete(serverdata);
					}
					this_.emit("complete", serverdata);
					delete this_.HTML5.Images;
				},
				error: function(ErroMsg) {
					this_.SendUserMsg("错误：连接后端失败，可能原因，超时！或者后端环境无法运行", 5e3, 0, "#f4102b", "#fff", false);
				},
				cache: false
			});
		});
	},
	DivDown: function(a) {
		var this_ = this,
			PNW = 1,
			PNH = 1,
			strLL = "NO",
			strTT = "NO",
			MaxW, MaxH, W, H, formParentoffsetLeft, formParent, formParentoffsetTop;
		return function(event) {
			var eventbutton = event.button,
				typebutton = typeof eventbutton,
				clientX, clientY;
			event.preventDefault && event.preventDefault();
			if (typebutton !== "number") {
				this_.eveMold = ["touchstart", "touchmove", "touchend", function(events, clientXY) {
					return events.touches[0][clientXY];
				}];
				clientX = event.touches[0].clientX;
				clientY = event.touches[0].clientY;
			} else {
				this_.eveMold = ["mousedown", "mousemove", "mouseup", function(events, clientXY) {
					return events[clientXY];
				}];
				clientX = event.clientX;
				clientY = event.clientY;
			}
			if (eventbutton < 2 || typebutton !== "number") {
				W = this_.formAllW, H = this_.formAllH, formParent = this_.formParent, formParentoffsetLeft = this_.formLeft,
					formParentoffsetTop = this_.formTop;
				switch (a) {
					case "BottomRight":
						MaxW = this_.relatW - formParentoffsetLeft, MaxH = this_.relatH - formParentoffsetTop;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setWHfalse;
						this_.PointerShape("nw-resize");
						break;

					case "TopRight":
						PNH = -1;
						strTT = "TT";
						MaxW = this_.relatW - formParentoffsetLeft, MaxH = formParentoffsetTop + this_.formAllH;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setWHfalse;
						this_.PointerShape("ne-resize");
						break;

					case "Bottomleft":
						PNW = -1;
						strLL = "LL";
						MaxW = formParentoffsetLeft + this_.formAllW;
						MaxH = this_.relatH - formParentoffsetTop;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setWHfalse;
						this_.PointerShape("ne-resize");
						break;

					case "Topleft":
						PNH = PNW = -1;
						strLL = "LL";
						strTT = "TT";
						MaxW = formParentoffsetLeft + this_.formAllW;
						MaxH = formParentoffsetTop + this_.formAllH;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setWHfalse;
						this_.PointerShape("nw-resize");
						break;

					case "Topmiddle":
						strLL = "ML";
						var MaxWA = formParentoffsetLeft,
							MaxWB = this_.relatW - MaxWA - this_.formAllW;
						MaxW = Math.min(MaxWA, MaxWB) * 2 + this_.formAllW;
						strTT = "TT";
						MaxH = formParentoffsetTop + this_.formAllH;
						PNH = -1;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setHfalse;
						this_.PointerShape("n-resize");
						break;

					case "leftmiddle":
						PNH = PNW = -1;
						MaxW = formParentoffsetLeft + this_.formAllW;
						var MaxHA = formParentoffsetTop,
							MaxHB = this_.relatH - MaxHA - this_.formAllH;
						MaxH = Math.min(MaxHA, MaxHB) * 2 + this_.formAllH;
						strTT = "MT";
						strLL = "LL";
						this_.arg.proportional[0] ? this_.drawfun = this_.setWtrue : this_.drawfun = this_.setWfalse;
						this_.PointerShape("e-resize");
						break;

					case "Rightmiddle":
						MaxW = this_.relatW - formParentoffsetLeft;
						var MaxHA = formParentoffsetTop,
							MaxHB = this_.relatH - MaxHA - this_.formAllH;
						MaxH = Math.min(MaxHA, MaxHB) * 2 + this_.formAllH;
						strTT = "MT";
						this_.arg.proportional[0] ? this_.drawfun = this_.setWtrue : this_.drawfun = this_.setWfalse;
						this_.PointerShape("e-resize");
						break;

					case "Bottommiddle":
						var MaxWA = formParentoffsetLeft,
							MaxWB = this_.relatW - MaxWA - this_.formAllW;
						MaxW = Math.min(MaxWA, MaxWB) * 2 + this_.formAllW;
						MaxH = this_.relatH - formParentoffsetTop;
						this_.arg.proportional[0] ? this_.drawfun = this_.setHtrue : this_.drawfun = this_.setHfalse;
						strLL = "ML";
						this_.PointerShape("n-resize");
						break;

					default:
						break;
				}
				var disX = clientX - PNW * W,
					disY = clientY - PNH * H;

				typeof this_.DomMoveEve === "function" && this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
				this_.DomMoveEve = this_.DomMove(this_, this, disX, disY, PNW, PNH, formParent, MaxW, MaxH, strLL, strTT);
				this_.addEvent(document, this_.eveMold[1], this_.DomMoveEve);
			} else {
				this_.DomUp(this)();
			}
			return false;
		};
	}
};

window.ShearPhoto.MINGGE = function(a) {
	if (typeof a !== "function") return;
	if (document.readyState !== "loading") {
		a();
		return;
	}
	var c = function() {
		document.removeEventListener("DOMContentLoaded", c, false);
		a();
	};
	document.addEventListener("DOMContentLoaded", c, false);
};
/*--------------------------拉伸，截图.HTML5的压缩，剪图的处理核心部份结束-----------------------------------------------------------------------------*/


/*--------------------------拖拽移动处理开始-----------------------------------------------------------------------------*/

window.ShearPhoto.MoveDiv = function() {
	this.arg = new Array(), this.ReckonWH = this.DivW = this.DivH = this.selectionempty = this.DivDownEVe = this.DomMoveEve = this.DomUpEve = this.eveMold = false;
};

window.ShearPhoto.MoveDiv.prototype = {
	ZeroSetting: function() {
		var getLT = this.HTML5.getLT(this.arg.form),
			left = parseFloat(getLT[0]),
			top = parseFloat(getLT[1]),
			size = this._size_(window, true),
			leftfun = function() {},
			topfun = function() {},
			tf = false;
		if (!isNaN(left)) {
			tf = true;
			this.HTML5.setL(this.arg.form, 0);
			leftfun = function(a, b) {
				a < 0 && (a = 0);
				this_.HTML5.setL(b, left - a + "px");
			};
		}
		if (!isNaN(top)) {
			tf = true;
			this.HTML5.setT(this.arg.form, 0);
			topfun = function(a, b) {
				a < 0 && (a = 0);
				this_.HTML5.setT(b, top - a + "px");
			};
		}
		if (tf === true) {
			var size2 = this._size_(window, true);
			leftfun(size.W - size2.W, this.arg.form);
			topfun(size.H - size2.H, this.arg.form);
		}
	},
	reckon: function(obj, se) {
		this._size_(obj);
		var this_ = this;
		if (se === true) {
			var addfun = function() {
				this_.ZeroSetting();
				this_._size_(obj);
				this_.arg.MoveWidth = this_.ReckonWH.W;
				this_.arg.MoveHeight = this_.ReckonWH.H;
				this_.SetCenter(this_.arg);
			};
			this.addEvent(window, "resize", addfun);
		}
	},
	_size_: function(obj, t) {
		var w, h, ReckonWH;
		if (obj === window) {
			var DE = document.documentElement;
			w = DE.clientWidth;
			h = DE.clientHeight;
			ReckonWH = {
				W: Math.max(DE.scrollWidth, w),
				H: Math.max(DE.scrollHeight, h),
				CW: w,
				CH: h
			};
		} else {
			w = obj.offsetWidth;
			h = obj.offsetHeight;
			ReckonWH = {
				W: w,
				H: h,
				CW: w,
				CH: h
			};
		}
		if (t === true) return ReckonWH;
		this.ReckonWH = ReckonWH;
	},
	DomUp: function(dom) {
		var this_ = this;
		return function() {
			typeof this_.DomMoveEve === "function" && this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
			if (typeof this_.DomUpEve === "function") {
				this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
				this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
				this_.delEvent(window, "blur", this_.DomUpEve);
			}
			return false;
		};
	},
	DivWHFun: function() {
		this.DivW = this.arg.form.offsetWidth;
		this.DivH = this.arg.form.offsetHeight;
	},
	DomMove: function(this_, dom, disX, disY, formLeft, formTop) {
		var argform = this_.arg.form,
			DivW = this_.DivW,
			DivH = this_.DivH,
			MoveScale, MoveFun = function() {},
			shifting = this_.arg.shifting = Object.prototype.toString.call(this_.arg.shifting) === "[object Array]" && this_.arg.shifting.length > 1 ? this_.arg.shifting : new Array(0, 0),
			argMoveWidth = this_.arg.MoveWidth - shifting[0],
			argMoveHeight = this_.arg.MoveHeight - shifting[1];
		if (typeof this_.DomUpEve === "function") {
			this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, "blur", this_.DomUpEve);
		}
		this_.DomUpEve = this_.DomUp(dom);
		this_.addEvent(document, this_.eveMold[2], this_.DomUpEve);
		this_.addEvent(window, this_.eveMold[2], this_.DomUpEve);
		this_.addEvent(window, "blur", this_.DomUpEve);
		var maxL = argMoveWidth - DivW,
			maxT = argMoveHeight - DivH,
			iL, iT, eveclientX, eveclientY,
			lastMove = 0,
			now;
		typeof this_.arg.MoveFun === "function" && (MoveFun = this_.arg.MoveFun);
		MoveScale = [maxL, maxT];
		return function(eve) {
			if (this_.pinchActive) return false;
			if (eve.button > 1) {
				this_.DomUp(this)();
				return false;
			}
			eveclientX = this_.eveMold[3](eve, "clientX"), eveclientY = this_.eveMold[3](eve, "clientY");
			if (eve.touches) {
				eve.cancelable && eve.preventDefault && eve.preventDefault();
				now = Date.now();
				if (now - lastMove < 15) return false;
				lastMove = now;
			} else {
				this_.selectionempty();
			}
			iL = eveclientX - disX;
			iT = eveclientY - disY;
			iL = iL < -shifting[0] ? -shifting[0] : iL;
			iL = iL > maxL ? maxL : iL;
			iT = iT < -shifting[1] ? -shifting[1] : iT;
			iT = iT > maxT ? maxT : iT;
			this_.HTML5.setLT(argform, iL + "px", iT + "px");
			MoveFun(iL, iT, MoveScale);
			return false;
		};
	},
	DivDown: function() {
		var this_ = this;
		return function(event) {
			var eventbutton = event.button,
				typebutton = typeof eventbutton,
				clientX, clientY;
			event.preventDefault && event.preventDefault();
			if (typebutton !== "number") {
				this_.eveMold = ["touchstart", "touchmove", "touchend", function(events, clientXY) {
					return events.touches[0][clientXY];
				}];
				clientX = event.touches[0].clientX;
				clientY = event.touches[0].clientY;
			} else {
				this_.eveMold = ["mousedown", "mousemove", "mouseup", function(events, clientXY) {
					return events[clientXY];
				}];
				clientX = event.clientX;
				clientY = event.clientY;
			}
			if (eventbutton < 2 || typebutton !== "number") {
				var getLT = this_.HTML5.getLT(this_.arg.form),
					formLeft = parseFloat(getLT[0]),
					formTop = parseFloat(getLT[1]),
					disX = clientX - formLeft,
					disY = clientY - formTop;

				typeof this_.arg.DivDownFun === "function" && this_.arg.DivDownFun(this_);
				typeof this_.DomMoveEve === "function" && this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
				this_.DomMoveEve = this_.DomMove(this_, this, disX, disY, formLeft, formTop);
				this_.addEvent(document, this_.eveMold[1], this_.DomMoveEve);
			} else {
				this_.DomUp(this)();
			}
			return false;
		};
	},
	ShearPhotoDown: function(obj, fun) {
		this.addEvent(obj, "mousedown", fun);
		this.addEvent(obj, "touchstart", fun);
	},
	delShearPhotoDown: function(obj, fun) {
		this.delEvent(obj, "mousedown", fun);
		this.delEvent(obj, "touchstart", fun);
	},
	et: function() {
		var cursor = this.arg.cursor || "move";
		for (var i = 0; i < this.arg.to.length; i++) {
			if (typeof this.DivDownEVe !== "function") {
				this.DivDownEVe = this.DivDown();
			} else {
				this.delShearPhotoDown(this.arg.to[i], this.DivDownEVe);
			}
			this.ShearPhotoDown(this.arg.to[i], this.DivDownEVe);
			this.arg.to[i].style["cursor"] = cursor;
		}
	},
	delDownEve: function() {
		for (var i = 0; i < this.arg.to.length; i++) {
			if (typeof this.DivDownEVe === "function") {
				this.delShearPhotoDown(this.arg.to[i], this.DivDownEVe);
			}
		}
	},
	setdiv: function(argform, CW, CH, arg) {
		if (typeof arg.centerFront === "function") {
			var CWCH = arg.centerFront();
			CW = CWCH[0];
			CH = CWCH[1];
		}
		var DivT = Math.round((CH - this.DivH) * .5);
		DivT = DivT < 0 ? 0 : DivT;
		var DivL = Math.round((CW - this.DivW) * .5);
		DivL = DivL < 0 ? 0 : DivL;
		this.HTML5.setLT(argform, DivL + "px", DivT + "px");
		typeof arg.centerfun === "function" && arg.centerfun(DivL, DivT, this);
	},
	addEvent: function(obj, evetype, fun) {
		/*触摸事件必须显式 passive:false，否则 iOS 按被动监听处理，拖动时页面会跟着滚动*/
		if (evetype === "touchmove" || evetype === "touchstart") {
			try {
				obj.addEventListener(evetype, fun, { passive: false });
				return;
			} catch (e) {}
		}
		obj.addEventListener(evetype, fun, false);
	},
	delEvent: function(obj, evetype, fun) {
		obj.removeEventListener(evetype, fun, false);
	},
	SetCenter: function(arg) {
		if (arg.center) {
			if (arg.center === 1) {
				var CW = this.ReckonWH.CW,
					CH = this.ReckonWH.CH;
			} else {
				var ReckonWH = this._size_(arg.center, true);
				var CW = ReckonWH.CW,
					CH = ReckonWH.CH;
			}
			this.setdiv(arg.form, CW, CH, arg);
		}
	},
	run: function(arg) {
		this.arg = arg;
		this.DivW = arg.form.offsetWidth;
		this.DivH = arg.form.offsetHeight;
		this.SetCenter(arg);
		typeof arg.zIndex === "number" && (arg.form.style.zIndex = arg.zIndex);
		this.et();
	}
};

/*--------------------------拖拽移动处理结束--------------------------------------------------------------------------------------*/

/*--------------------------与服务器交互数据JS部份开始-------------------------------------------------------------------------------*/

window.ShearPhoto.JsonString = {
	_json_: null,
	JsonToString: function(arr) {
		try {
			/*现代浏览器优先使用原生 JSON，避免手动拼接和转义错误*/
			if (window.JSON && window.JSON.stringify) {
				return window.JSON.stringify(arr);
			}
			this._json_ = new Array();
			this._read_(arr, true);
			var JsonJoin = this._json_.join("");
			JsonJoin = JsonJoin.replace(/,([\}\]])/g, function(a, b) {
				return b;
			});
			this._json_ = null;
			return JsonJoin;
		} catch (e) {
			alert("发生错误，错误代码--" + e);
			return "";
		}
	},
	StringToJson: function(arrtxt) {
		if (typeof arrtxt !== "string") {
			alert("请传入JSON字串符,看清楚demo.html是怎么操作的");
			return;
		}
		try {
			var array;
			/*优先走原生 JSON.parse，失败时回退到旧解析方式，保持兼容*/
			if (window.JSON && window.JSON.parse) {
				try {
					array = window.JSON.parse(arrtxt);
				} catch (jsonError) {
					array = new Function("return " + "(" + arrtxt + ")")();
				}
			} else {
				array = new Function("return " + "(" + arrtxt + ")")();
			}
			var type = this._type_(array);
			if (type !== "[object Object]" && type !== "[object Array]") {
				alert("严重报错：后端没返回到JSON，而是一串无效字符串。\n\n你是在调试吗？\n\n那么按确定，查看那串无效字符串吧");
				alert(arrtxt);
				return false;
			}
			return array;
		} catch (e) {
			alert("严重报错：后端没返回到JSON，而是一串无效字符串。\n\n你是在调试吗？\n\n那么按确定，查看那串无效字符串吧");
			alert(arrtxt);
			return false;
		}
	},
	_type_: function(arr) {
		if (typeof arr.nodeType === "number") return "[object document]";
		var Types = Object.prototype.toString.call(arr);
		return Types;
	},
	_addjson_: function(types, txt, txt2, TrueFalse) {
		var run = {
			"[object Object]": txt,
			"[object Array]": txt2
		};
		this._json_.push(run[types]);
	},
	_addstring_: function(parameter) {
		var of = typeof parameter;
		if (of === "string") return '"' + parameter + '"';
		else if (of === "number") return parameter;
		var types = this._type_(parameter);
		if (types === "[object Object]" || types === "[object Array]") {
			return false;
		} else return '""';
	},
	_read_: function(arr, TrueFalse) {
		var types = this._type_(arr);
		if (TrueFalse && types !== "[object Object]" && types !== "[object Array]") {
			alert("你传入不是数组或JSON,看清楚demo.html是怎么操作的");
			this._json_ = null;
			return false;
		}
		this._addjson_(types, "{", "[", TrueFalse);
		for (var a in arr) {
			if (typeof arr.constructor.prototype[a] === "undefined") {
				var ArrA = this._addstring_(arr[a]);
				if (typeof ArrA !== "boolean") {
					this._addjson_(types, '"' + a + '":' + ArrA + ",", ArrA + ",");
				} else {
					this._addjson_(types, '"' + a + '":', "");
					this._read_(arr[a], false);
				}
			}
		}
		TrueFalse = TrueFalse ? "" : ",";
		this._addjson_(types, "}" + TrueFalse, "]" + TrueFalse);

	}
};

window.ShearPhoto.MyAjax = function() {
	this.serverdata = this.erromsg = this.timeout = this.stop = this.xmlhttp = false;
	this.transit = true;
};

window.ShearPhoto.MyAjax.prototype.handle = function(xmlhttp, arg) {
	if (4 == xmlhttp.readyState) {
		if (this.stop === true) return;
		this.transit = true;
		if (arg.timeout && arg.async) {
			clearTimeout(this.timeout);
			this.timeout = false;
		}
		if (200 == xmlhttp.status) {
			var responseText = this.serverdata = xmlhttp.responseText.replace(/(^\s*)|(\s*$)/g, "");
			typeof arg.success === "function" && arg.success(responseText);
		} else {
			this.erromsg = xmlhttp.status;
			typeof arg.error === "function" && arg.error(xmlhttp.status);
		}
	} else {
		if (0 == xmlhttp.readyState) {
			if (this.stop === true) return;
			if (arg.timeout && arg.async) {
				clearTimeout(this.timeout);
				this.timeout = false;
			}
			this.erromsg = xmlhttp.readyState;
			this.transit = true;
			typeof arg.error === "function" && arg.error(xmlhttp.readyState);
		}
	}
};

window.ShearPhoto.MyAjax.prototype.out = function(arg) {
	this.transit = true;
	this.erromsg = 504;
	this.stop = true;
	typeof arg.error === "function" && arg.error(504);
};

window.ShearPhoto.MyAjax.prototype.carry = function(arg) {
	if (arg.lock && !this.transit) return false;
	this.transit = false;
	this.stop = this.erromsg = false;
	var xmlhttp = new XMLHttpRequest();
	arg.type = arg.type.toUpperCase();
	var ContentType = function() {};
	if (typeof arg.data === "string") {
		arg.data = arg.data.replace(/(^\s*)|(\s*$)/g, "");
		ContentType = function() {
			xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		};
	} else {
		if (Object.prototype.toString.call(arg.data) !== "[object FormData]") {
			arg.data = "";
			ContentType = function() {
				xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
			};
		} else {
			typeof arg.progress === "function" && xmlhttp.upload.addEventListener("progress", arg.progress, false);
			arg.type = "POST";
		}
	}
	var SendArg = arg.data == "" ? [null, ""] : [arg.data, "?" + arg.data];
	var self = this;
	typeof arg.complete === "function" && arg.complete();
	arg.timeout && arg.async && (this.timeout = setTimeout(function() {
		self.out(arg);
	}, arg.timeout));
	if (arg.async === true) {
		xmlhttp.onreadystatechange = function() {
			self.handle(xmlhttp, arg);
		};
	}
	try {
		switch (arg.type) {
			case "POST":
				xmlhttp.open("POST", arg.url, arg.async);
				ContentType();
				break;

			default:
				xmlhttp.open("GET", arg.url + SendArg[1], arg.async);
				arg.cache === true || xmlhttp.setRequestHeader("If-Modified-Since", "0");
				break;
		}
	} catch (e2) {
		this.erromsg = 505;
		if (arg.timeout && arg.async) {
			clearTimeout(this.timeout);
			this.timeout = false;
		}
		this.transit = true;
		typeof arg.error === "function" && arg.error(505);
		return;
	}
	xmlhttp.send(SendArg[0]);
	if (arg.async === false) {
		self.handle(xmlhttp, arg);
	}
};

/*--------------------------与服务器交互数据JS部份结束-------------------------------------------------------------------------------*/





/*--------------------------选择上传截图的JS部份开始-------------------------------------------------------------------------------*/
window.ShearPhoto.frameUpImg = function(options) {
	this.FORM = options.FORM;
	this.upfile = this.FORM.UpFile;
	this.options = options;
	this.upfileclick = false;
	typeof options.erro !== "function" && (options.erro = function() {});
	this.parentNodes = this.upfile.parentNode;
};

window.ShearPhoto.frameUpImg.prototype = {
	inArray: function(elem, array) {
		if (array.indexOf) {
			return array.indexOf(elem);
		}
		for (var i = 0, length = array.length; i < length; i++) {
			if (array[i] === elem) {
				return i;
			}
		}
		return -1;
	},
	DelCreateUpfile: function() {
		var change = this.upfile.onchange;
		this.upfile.onchange = this.upfile.onclick = null;
		this.parentNodes.removeChild(this.upfile);
		var inputfile = document.createElement("input");
		inputfile.setAttribute("type", "file");
		inputfile.setAttribute("name", "UpFile");
		this.parentNodes.appendChild(inputfile);
		this.upfile = inputfile;
		this.upfile.onchange = change;
		this.upfile.onclick = this.upfileclick;
	},
	Upsubmit: function(upfile) {
		try {
			var filestype = upfile.value.split(".");
			filestype = Object.prototype.toString.call(filestype) === "[object Array]" ? filestype[filestype.length - 1] : "";
			if (this.inArray(filestype.toLowerCase(), this.options.UpType) == -1) {
				this.DelCreateUpfile();
				this.options.erro("请选择正确图片类型");
				return;
			}
			var files = upfile.files,
				type;
			if (!files || !window.FileReader) {
				this.DelCreateUpfile();
				this.options.erro("当前浏览器不支持 HTML5 上传，请升级浏览器");
				return;
			}
			files = files[0];
			files.type && (type = files.type === "image/gif" ? "image/jpeg" : files.type, this.options.HTML5.ImagesType = type);
			if (files.size <= 0) {
				this.DelCreateUpfile();
				this.options.erro("错误：不能选择空字节文件");
				return;
			}
			if (files.size > this.options.HTML5FilesSize * 1024 * 1024) {
				this.DelCreateUpfile();
				this.options.erro("错误：HTML5上传不能大于" + this.options.HTML5FilesSize + "M");
				return;
			}
			var this_ = this;
			typeof this.options.preced === "function" && this.options.preced(function() {
				var reader = new FileReader();
				reader.onload = function() {
					this_.DelCreateUpfile();
					this_.options.HTML5.zipImg(this.result, this_.options.HTML5ZIP, type, function(DataUrl) {
						typeof this_.fun === "function" && this_.fun({
							success: DataUrl
						}, true);
						reader = null;
					});
				};
				reader.readAsDataURL(files);
			});

		} catch (e) {
			this.DelCreateUpfile();
			this.options.erro("你选择了非图片类型，或 图片路径有误");
			return;
		}
	},
	run: function(fun) {
		var this_ = this;
		this.fun = fun;
		this.upfile.onclick = this.upfileclick = function() {
			typeof this_.options.fileClick === "function" && this_.options.fileClick();
		};
		this.upfile.onchange = function() {
			if (this.value == "") return false;
			this.onclick = function() {
				return false;
			};
			this_.Upsubmit(this);
		};
	}
};
/*--------------------------选择上传截图的JS部份结束-------------------------------------------------------------------------------*/

/*--------------------------H5 拍照（getUserMedia）开始-------------------------------------------------------------------------------*/
window.ShearPhoto.Camera = function(container, options) {
	this.container = container;
	this.options = options || {};
	this.stream = null;
	this.video = null;
	this.facingMode = this.options.facingMode || "user";
};

window.ShearPhoto.Camera.prototype = {
	open: function(callback) {
		var this_ = this,
			video;
		callback = typeof callback === "function" ? callback : function() {};
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			callback(new Error("当前浏览器不支持 H5 拍照，请升级浏览器"));
			return;
		}
		if (!this.container) {
			callback(new Error("拍照容器不存在"));
			return;
		}
		this.close();
		video = document.createElement("video");
		video.autoplay = true;
		video.muted = true;
		video.setAttribute("playsinline", "");
		video.setAttribute("webkit-playsinline", "");
		video.style.width = "100%";
		video.style.height = "100%";
		video.style.objectFit = "contain";
		video.style.background = "#000";
		this.container.appendChild(video);
		this.video = video;
		navigator.mediaDevices.getUserMedia({
			video: {
				width: { ideal: this.options.width || 1280 },
				height: { ideal: this.options.height || 960 },
				facingMode: this.facingMode
			},
			audio: false
		}).then(function(stream) {
			this_.stream = stream;
			if ("srcObject" in video) {
				video.srcObject = stream;
			} else {
				video.src = (window.URL || window.webkitURL).createObjectURL(stream);
			}
			var setStageRatio = function() {
				if (video.videoWidth && video.videoHeight && this_.container.parentNode) {
					this_.container.parentNode.style.aspectRatio = video.videoWidth + " / " + video.videoHeight;
				}
			};
			video.onloadedmetadata = setStageRatio;
			setStageRatio();
			var playResult = video.play();
			if (playResult && typeof playResult["catch"] === "function") {
				playResult["catch"](function() {});
			}
			callback(null);
		})["catch"](function(err) {
			this_.close();
			callback(err || new Error("摄像头打开失败"));
		});
	},
	snap: function() {
		var video = this.video,
			w, h, max, scale, cw, ch, canvas, ctx;
		if (!video) return false;
		w = video.videoWidth || this.options.width || 640;
		h = video.videoHeight || this.options.height || 480;
		max = this.options.snapMax || 0;
		scale = max > 0 ? Math.min(1, max / Math.max(w, h)) : 1;
		cw = Math.round(w * scale);
		ch = Math.round(h * scale);
		canvas = document.createElement("canvas");
		canvas.width = cw;
		canvas.height = ch;
		ctx = canvas.getContext("2d");
		if (this.options.mirror && this.facingMode === "user") {
			ctx.translate(cw, 0);
			ctx.scale(-1, 1);
		}
		ctx.drawImage(video, 0, 0, cw, ch);
		return {
			dataURL: canvas.toDataURL(this.options.type || "image/jpeg", this.options.quality || 0.9),
			width: cw,
			height: ch
		};
	},
	switchCamera: function(callback) {
		this.facingMode = this.facingMode === "user" ? "environment" : "user";
		this.close();
		this.open(callback);
	},
	close: function() {
		var tracks, i;
		if (this.stream) {
			tracks = this.stream.getTracks ? this.stream.getTracks() : this.stream.getVideoTracks();
			for (i = 0; i < tracks.length; i++) {
				tracks[i].stop();
			}
			this.stream = null;
		}
		if (this.video) {
			if (this.video.parentNode) this.video.parentNode.removeChild(this.video);
			this.video = null;
		}
		if (this.container) this.container.innerHTML = "";
	}
};
/*--------------------------H5 拍照（getUserMedia）结束-------------------------------------------------------------------------------*/

/*--------------------------效果引擎按需加载（ES6 Promise）-------------------------------------------------------------------------------*/
window.ShearPhoto.loadEffects = function(relativeUrl) {
	var SP = window.ShearPhoto;
	if (!relativeUrl) return Promise.reject(new Error("relativeUrl 未配置，无法加载特效引擎"));
	if (SP.psLib) return Promise.resolve(SP);
	if (SP._effectsLoading) return SP._effectsLoading;
	SP._effectsLoading = new Promise(function(resolve, reject) {
		var script = document.createElement("script");
		script.async = true;
		script.src = relativeUrl + "js/alloyimage.js";
		script.onload = function() {
			if (SP.psLib) {
				resolve(SP);
			} else {
				reject(new Error("alloyimage.js 加载后未找到 psLib"));
			}
		};
		script.onerror = function() {
			reject(new Error("alloyimage.js 加载失败：" + script.src));
		};
		(document.head || document.body).appendChild(script);
	}).catch(function(error) {
		SP._effectsLoading = null;
		throw error;
	});
	return SP._effectsLoading;
};

/*--------------------------效果 Worker：把像素计算移出主线程-------------------------------------------------------------------------------*/
window.ShearPhoto.effectWorker = {
	worker: false,
	pending: {},
	uid: 0,
	supported: function() {
		return !!(typeof Worker !== "undefined" && typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL);
	},
	get: function(relativeUrl) {
		if (!relativeUrl) return false;
		if (this.worker) return this.worker;
		if (!this.supported()) return false;
		try {
			var worker = new Worker(relativeUrl + "js/effects-worker.js"),
				self_ = this;
			worker.onmessage = function(event) {
				var data = event.data,
					task = self_.pending[data.id];
				if (!task) return;
				delete self_.pending[data.id];
				if (data.error) {
					task.reject(new Error(data.error));
				} else {
					task.resolve(data.blob);
				}
			};
			worker.onerror = function(event) {
				var id;
				for (id in self_.pending) {
					self_.pending[id].reject(new Error(event.message || "特效 Worker 运行失败"));
				}
				self_.pending = {};
				try {
					worker.terminate();
				} catch (error) {}
				self_.worker = false;
			};
			this.worker = worker;
			return worker;
		} catch (error) {
			this.worker = false;
			return false;
		}
	},
	apply: function(image, name, type, quality, relativeUrl) {
		var worker = this.get(relativeUrl);
		if (!worker) return Promise.reject(new Error("Worker 不可用"));
		var self_ = this,
			id = ++this.uid;
		return createImageBitmap(image).then(function(bitmap) {
			return new Promise(function(resolve, reject) {
				if (self_.worker !== worker) {
					reject(new Error("Worker 已退出"));
					return;
				}
				var timer = setTimeout(function() {
					var error, key;
					if (!self_.pending[id]) return;
					error = new Error("特效 Worker 超时");
					error.code = "EFFECT_TIMEOUT";
					/*终止卡住的 Worker，避免后续特效全部排队超时*/
					try {
						worker.terminate();
					} catch (e) {}
					if (self_.worker === worker) self_.worker = false;
					for (key in self_.pending) {
						if (Object.prototype.hasOwnProperty.call(self_.pending, key)) {
							self_.pending[key].reject(error);
						}
					}
					self_.pending = {};
				}, 15000);
				self_.pending[id] = {
					resolve: function(blob) {
						clearTimeout(timer);
						resolve(blob);
					},
					reject: function(error) {
						clearTimeout(timer);
						reject(error);
					}
				};
				try {
					worker.postMessage({
						id: id,
						name: name,
						type: type,
						quality: quality,
						bitmap: bitmap
					}, [bitmap]);
				} catch (error) {
					delete self_.pending[id];
					clearTimeout(timer);
					reject(error);
				}
			});
		});
	}
};

})(window);
