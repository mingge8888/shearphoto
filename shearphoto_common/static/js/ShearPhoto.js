/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 */

/* 拉伸、截图、HTML5 压缩、剪图处理核心 */
/* 使用 IIFE 隔离插件内部变量，避免向用户页面泄漏全局变量 */
(function(window) {
"use strict";
var shearPhotoUID = 0;
/*Worker 脚本版本号：Worker 脚本缓存非常顽固，改动 worker 内部逻辑后必须 bump，否则浏览器会继续跑旧代码。
  改动 effects-worker.js / alloyimage.js / modern-gif.min.js 时同步修改这个值。*/
var WORKER_VERSION = "3.0.3-gifpipe7";
/*移动端左侧特效栏预留宽度，需与 ShearPhoto.css 中 .sp-effects 的 104px 保持一致*/
var MOBILE_EFFECTS_WIDTH = 104;
/*内置选图入口支持的图片扩展名与文件选择器过滤*/
var DEFAULT_UP_TYPES = ["jpg", "jpeg", "jpe", "jfif", "png", "gif", "webp", "avif", "avifs", "jxl", "apng", "bmp", "heic", "heif", "hif", "heics", "heifs"];
var IMAGE_ACCEPT = "image/*,.heic,.heif,.hif,.avif,.jxl,.apng,.bmp";
/*常用正则提升为模块级常量，避免每次调用重复创建（行为与原字面量完全一致）*/
var RE_TRIM = /^\s+|\s+$/g;
var RE_EXT = /\.([a-z0-9]+)$/;
var RE_URL_SUFFIX = /[?#]/;
var RE_HEIC_EXT = /\.(heic|heif)$/i;
var RE_GIF_EXT = /\.gif$/i;
var RE_HTML_ESCAPE = /[&<>"']/g;
var RE_PERCENT = /%\s*$/;
/*1×1 透明 GIF（内联 data URI）：主图与预览格的占位图；不用空 src（会请求当前页、可能显示裂图），也不用额外部署一张图*/
var BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
/*默认截框比例：1:1，宽度/高度均为截图区宽度的 35%（百分比随截图区响应式变化）*/
var DEFAULT_PROPORTIONAL = [1, "35%", "35%"];
/*内置特效列表：[StrEvent, 显示文案]；关闭特效面板后外部接口仍可用这份列表解析名称*/
var EFFECT_LIST = [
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
];

/*触摸手势期间禁用页面下拉刷新，避免 iOS/微信把拖动识别成刷新手势后取消触摸*/
var gestureLockCount = 0;
function lockPageGesture() {
	gestureLockCount++;
	var root = document.documentElement;
	if (gestureLockCount === 1 && root) {
		if (root.classList) root.classList.add("sp-touch-gesture");
		else root.className += (root.className ? " " : "") + "sp-touch-gesture";
	}
}
function unlockPageGesture() {
	if (gestureLockCount < 1) return;
	gestureLockCount--;
	var root = document.documentElement;
	if (gestureLockCount === 0 && root) {
		if (root.classList) root.classList.remove("sp-touch-gesture");
		else root.className = String(root.className || "").replace(/(^|\s)sp-touch-gesture(?=\s|$)/g, "").replace(RE_TRIM, "");
	}
}

/*判断是否为触摸事件：部分安卓 WebView 的 touchstart 也会带 button=0，不能只看 button*/
function isTouchEvent(event) {
	return !!(event && event.touches && typeof event.touches.length === "number");
}

/*安全读取第一个触点：touches 为空时退回 changedTouches，避免个别安卓 WebView 抛异常*/
function firstTouchPoint(event, clientXY) {
	var touch = event && event.touches && event.touches[0];
	if (!touch && event && event.changedTouches) touch = event.changedTouches[0];
	if (!touch) return event && typeof event[clientXY] === "number" ? event[clientXY] : 0;
	return touch[clientXY];
}

/*拖动/拉伸统一事件模型：触摸走 touch，鼠标走 mouse，避免两套逻辑行为不一致*/
var DRAG_TOUCH_EVENTS = ["touchstart", "touchmove", "touchend"],
	DRAG_MOUSE_EVENTS = ["mousedown", "mousemove", "mouseup"];

function dragMousePoint(event, clientXY) {
	return event[clientXY];
}

function dragTouchPoint(event, clientXY) {
	return firstTouchPoint(event, clientXY);
}

function dragEventMold(event) {
	if (isTouchEvent(event)) {
		return { touch: true, names: DRAG_TOUCH_EVENTS, point: dragTouchPoint };
	}
	return { touch: false, names: DRAG_MOUSE_EVENTS, point: dragMousePoint };
}

/*
 * 拖动处理器：触摸移动按帧合并，鼠标即时生效；
 * 拉伸手柄和移动截框共用同一套右键、双指屏蔽和结束逻辑。
 */
function createDragMove(this_, apply) {
	var pendingEve = null,
		rafId = 0;
	function flush() {
		if (rafId && window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
		rafId = 0;
		var eve = pendingEve;
		pendingEve = null;
		if (eve) apply(eve);
	}
	var handler = function(eve) {
		if (this_.pinchActive) return false;
		if (eve.button > 1) {
			this_.DomUp(this_)();
			return false;
		}
		if (eve.touches) {
			/*没有有效触点的事件直接忽略，避免拿到 0 坐标导致截框闪跳*/
			if (!eve.touches.length && !(eve.changedTouches && eve.changedTouches.length)) return false;
			eve.cancelable && eve.preventDefault && eve.preventDefault();
			pendingEve = eve;
			if (rafId) return false;
			if (typeof window.requestAnimationFrame === "function") {
				rafId = window.requestAnimationFrame(function() {
					rafId = 0;
					var latest = pendingEve;
					pendingEve = null;
					if (latest) apply(latest);
				});
			} else {
				flush();
			}
			return false;
		}
		if (typeof this_.selectionempty === "function") this_.selectionempty();
		apply(eve);
		return false;
	};
	handler.flush = flush;
	handler.cancel = function() {
		if (rafId && window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
		rafId = 0;
		pendingEve = null;
	};
	return handler;
}

/*绑定拖动结束事件：document / window 双绑，触摸同时锁页面手势*/
function bindDragEnd(this_, dom) {
	if (typeof this_.DomUpEve === "function") {
		this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
		this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
		this_.delEvent(window, "blur", this_.DomUpEve);
		/*上一轮触摸可能遗留 touchcancel，避免多次触发结束回调*/
		this_.delEvent(document, "touchcancel", this_.DomUpEve);
	}
	this_.DomUpEve = this_.DomUp(dom);
	this_.addEvent(document, this_.eveMold[2], this_.DomUpEve);
	this_.addEvent(window, this_.eveMold[2], this_.DomUpEve);
	this_.addEvent(window, "blur", this_.DomUpEve);
	if (this_.eveMold[0] === "touchstart") {
		lockPageGesture();
		this_.addEvent(document, "touchcancel", this_.DomUpEve);
	}
}

/*解绑拖动事件并解除触摸手势锁，结束后不再响应残留事件*/
function unbindDrag(this_) {
	if (this_.eveMold) {
		if (typeof this_.DomMoveEve === "function") {
			/*取消合并到下一帧的残留移动，避免解绑后旧坐标仍写回 DOM*/
			typeof this_.DomMoveEve.cancel === "function" && this_.DomMoveEve.cancel();
			this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
		}
		if (typeof this_.DomUpEve === "function") {
			this_.delEvent(document, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, this_.eveMold[2], this_.DomUpEve);
			this_.delEvent(window, "blur", this_.DomUpEve);
			this_.delEvent(document, "touchcancel", this_.DomUpEve);
		}
	}
	this_.DomMoveEve = false;
	this_.DomUpEve = false;
	if (this_.eveMold && this_.eveMold[0] === "touchstart") unlockPageGesture();
}

/*统一事件绑定：触摸事件必须显式 passive:false，否则 iOS 按被动监听处理，拖动时页面会跟着滚动*/
function addEventSafe(obj, evetype, fun) {
	if (!obj || typeof obj.addEventListener !== "function") return;
	if (evetype === "touchmove" || evetype === "touchstart") {
		try {
			obj.addEventListener(evetype, fun, { passive: false });
			return;
		} catch (e) {}
	}
	obj.addEventListener(evetype, fun, false);
}

function delEventSafe(obj, evetype, fun) {
	if (!obj || typeof obj.removeEventListener !== "function") return;
	obj.removeEventListener(evetype, fun, false);
}

/*按下事件统一双绑鼠标/触摸，两套拖拽原型共用*/
function bindDownEvents(obj, fun) {
	addEventSafe(obj, "mousedown", fun);
	addEventSafe(obj, "touchstart", fun);
}

function unbindDownEvents(obj, fun) {
	delEventSafe(obj, "mousedown", fun);
	delEventSafe(obj, "touchstart", fun);
}

/*拖拽按下公共前导：阻止默认行为、过滤双指/空触点、记录事件模式与起点坐标。
  返回 null 表示本次按下应忽略；active=false 表示非左键需走结束流程*/
function dragGestureStart(this_, event) {
	var mold = dragEventMold(event);
	event.preventDefault && event.preventDefault();
	if (mold.touch) {
		/*双指手势交给 bindPinch，异常空触点直接忽略*/
		if (!event.touches.length) return null;
		if (event.touches.length > 1) return null;
	}
	this_.eveMold = [mold.names[0], mold.names[1], mold.names[2], mold.point];
	return {
		clientX: mold.point(event, "clientX"),
		clientY: mold.point(event, "clientY"),
		active: event.button < 2 || mold.touch
	};
}

/*拖拽结束回调工厂：先补最后一帧，再执行可选清理，最后解绑；document/window 双绑只生效一次*/
function createDomUp(this_, afterFlush) {
	var done = false;
	return function() {
		if (done) return false;
		done = true;
		/*先把合并到下一帧、还没执行的最后一次移动补上，避免松手停在上一帧*/
		if (typeof this_.DomMoveEve === "function" && typeof this_.DomMoveEve.flush === "function") this_.DomMoveEve.flush();
		if (afterFlush) afterFlush();
		unbindDrag(this_);
		return false;
	};
}

/*区间夹紧统一入口：上限优先，与各处原有夹紧身序一致*/
function clampRange(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

/*尺寸夹紧：最小值不能突破当前方向可用空间，否则截框会被顶出图片*/
function clampSize(value, min, max) {
	var floor = min < max ? min : max;
	return value > max ? max : value < floor ? floor : value;
}

/*拉伸时把截框位置夹回图片范围，值没变时不写 DOM*/
function clampFormPosition(instance, w, h) {
	var left = clampRange(instance.formLeft, 0, instance.relatW - w),
		top = clampRange(instance.formTop, 0, instance.relatH - h);
	if (left !== instance.formLeft) {
		instance.formLeft = left;
		instance.HTML5.setL(instance.formParent, left + "px");
	}
	if (top !== instance.formTop) {
		instance.formTop = top;
		instance.HTML5.setT(instance.formParent, top + "px");
	}
}

/*八向拉伸手柄配置：新增方向只需加一行。
  pnw/pnh 坐标方向；ll/tt 锚点模式（NO 固定、LL/TT 对边锚定、ML/MT 中心锚定）；
  maxW/maxH 可用空间算法；axis 比例模式主驱动边；free 自由模式尺寸函数；cursor 指针样式*/
var RESIZE_HANDLES = {
	BottomRight: { pnw: 1, pnh: 1, ll: "NO", tt: "NO", maxW: "right", maxH: "bottom", axis: "H", free: "WH", cursor: "nw-resize" },
	TopRight: { pnw: 1, pnh: -1, ll: "NO", tt: "TT", maxW: "right", maxH: "top", axis: "H", free: "WH", cursor: "ne-resize" },
	Bottomleft: { pnw: -1, pnh: 1, ll: "LL", tt: "NO", maxW: "left", maxH: "bottom", axis: "H", free: "WH", cursor: "ne-resize" },
	Topleft: { pnw: -1, pnh: -1, ll: "LL", tt: "TT", maxW: "left", maxH: "top", axis: "H", free: "WH", cursor: "nw-resize" },
	Topmiddle: { pnw: 1, pnh: -1, ll: "ML", tt: "TT", maxW: "centerW", maxH: "top", axis: "H", free: "H", cursor: "n-resize" },
	leftmiddle: { pnw: -1, pnh: -1, ll: "LL", tt: "MT", maxW: "left", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Rightmiddle: { pnw: 1, pnh: 1, ll: "NO", tt: "MT", maxW: "right", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Bottommiddle: { pnw: 1, pnh: 1, ll: "ML", tt: "NO", maxW: "centerW", maxH: "bottom", axis: "H", free: "H", cursor: "n-resize" }
};

/*按锚点模式计算该方向可用空间：边距 / 对边距离 / 中心对称扩展*/
function resizeMaxSpace(mode, left, top, w, h, relatW, relatH) {
	switch (mode) {
		case "right": return relatW - left;
		case "left": return left + w;
		case "centerW": return Math.min(left, relatW - left - w) * 2 + w;
		case "bottom": return relatH - top;
		case "top": return top + h;
		case "centerH": return Math.min(top, relatH - top - h) * 2 + h;
	}
}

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

/*数值解析：Symbol 等无法隐式转成字符串的输入统一回退 NaN，避免 parseFloat 抛异常*/
function safeParseFloat(value) {
	if (typeof value === "symbol") return NaN;
	return parseFloat(String(value));
}

/*补全相对路径；绝对地址、根路径、data/blob 原样返回*/
function resolveUrl(base, url) {
	url = String(url || "");
	if (/^(https?:)?\/\//i.test(url) || url.charAt(0) === "/" || /^(data|blob):/i.test(url)) {
		return url;
	}
	return base + url;
}

/*相册项地址：字符串直接用，对象取 src / url；只去首尾空白，不拼接 relativeUrl*/
function albumAddress(item, key) {
	var value = typeof item === "string" ? item : item && item[key];
	return typeof value === "string" ? value.replace(RE_TRIM, "") : "";
}

/*转义写入 HTML 属性的配置值，避免相册地址里的引号破坏结构或注入标签*/
function escapeAttribute(value) {
	return String(value === null || value === undefined ? "" : value).replace(RE_HTML_ESCAPE, function(ch) {
		return {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;"
		}[ch];
	});
}

/*错误明细里的地址：data URL 可能非常长，只保留前缀，避免错误对象占用大量内存*/
function errorUrlText(url) {
	var text = String(url || "");
	return /^data:/i.test(text) && text.length > 96 ? text.slice(0, 96) + "..." : text;
}

/*HEIC / HEIF 判断：优先看 MIME，部分浏览器会给空类型或 application/octet-stream，需要同时看扩展名*/
function isHeicType(type) {
	return /^image\/hei[cf](-sequence)?$/i.test(String(type || ""));
}

function isHeicName(name) {
	return /\.(heic|heif|hif|heics|heifs)$/i.test(String(name || ""));
}

/*根据扩展名推断 MIME；部分浏览器对 AVIF / JXL 等格式会返回空类型或 octet-stream*/
function getImageTypeByName(name) {
	var match = String(name || "").toLowerCase().match(RE_EXT),
		ext = match ? match[1] : "",
		map = {
			jpg: "image/jpeg",
			jpeg: "image/jpeg",
			jpe: "image/jpeg",
			jfif: "image/jpeg",
			png: "image/png",
			gif: "image/gif",
			webp: "image/webp",
			avif: "image/avif",
			avifs: "image/avif",
			jxl: "image/jxl",
			apng: "image/apng",
			bmp: "image/bmp",
			heic: "image/heic",
			heif: "image/heif",
			hif: "image/heic",
			heics: "image/heic",
			heifs: "image/heic"
		};
	return map[ext] || "";
}

function getImageExtension(name) {
	var match = String(name || "").split(RE_URL_SUFFIX)[0].toLowerCase().match(RE_EXT);
	return match ? match[1] : "";
}

function getExtensionByType(type) {
	return {
		"image/jpeg": "jpeg",
		"image/jpg": "jpeg",
		"image/png": "png",
		"image/gif": "gif",
		"image/webp": "webp",
		"image/avif": "avif",
		"image/avif-sequence": "avif",
		"image/jxl": "jxl",
		"image/x-jxl": "jxl",
		"image/apng": "apng",
		"image/bmp": "bmp",
		"image/x-ms-bmp": "bmp",
		"image/heic": "heic",
		"image/heif": "heif",
		"image/heic-sequence": "heic",
		"image/heif-sequence": "heif"
	}[String(type || "").toLowerCase()] || "";
}

/*把 imageTypes 配置统一成小写扩展名数组；false / 空值 / * 表示全部支持*/
function normalizeImageTypes(value) {
	var list,
		result = [],
		unique = [],
		seen = {},
		i,
		item;
	if (value === false || value === null || value === undefined || value === "") return false;
	if (typeof value === "string") list = value.split(",");
	else if (Object.prototype.toString.call(value) === "[object Array]") list = value;
	else return false;
	for (i = 0; i < list.length; i++) {
		item = String(list[i] === null || list[i] === undefined ? "" : list[i]).toLowerCase().replace(RE_TRIM, "").replace(/^\./, "");
		if (!item) continue;
		if (item === "*" || item === "image/*") return false;
		if (item.indexOf("image/") === 0) item = getExtensionByType(item) || item;
		if (item === "jpg" || item === "jpeg" || item === "jpe" || item === "jfif") {
			result.push("jpg", "jpeg", "jpe", "jfif");
		} else if (item === "heic" || item === "heif" || item === "hif" || item === "heics" || item === "heifs") {
			result.push("heic", "heif", "hif", "heics", "heifs");
		} else if (item === "avif" || item === "avifs") {
			result.push("avif", "avifs");
		} else {
			result.push(item);
		}
	}
	for (i = 0; i < result.length; i++) {
		if (!seen[result[i]]) {
			seen[result[i]] = true;
			unique.push(result[i]);
		}
	}
	return unique.length ? unique : false;
}

/*从允许列表中移除排除类型，返回新数组；空数组表示所有类型都被排除*/
function subtractImageTypes(allowed, exclude) {
	var result = [],
		i;
	for (i = 0; i < allowed.length; i++) {
		if (exclude.indexOf(allowed[i]) === -1) result.push(allowed[i]);
	}
	return result;
}

/*输出尺寸上限数组：每项表示一张图的宽和高上限，0 表示该张不限制；数组长度就是输出数量。
  init 已校验 outputSizes 非空，这里只做数值归一化，不再准备默认值*/
function normalizeOutputSizes(value) {
	var list, result = [], i, item;
	if (typeof value === "number") {
		return isFinite(value) && value > 0 ? [Math.round(value)] : [0];
	}
	list = typeof value === "string" ? value.split(",") : value;
	for (i = 0; i < list.length; i++) {
		item = safeParseFloat(list[i]);
		if (!isFinite(item) || item < 0) item = 0;
		result.push(item > 0 ? Math.round(item) : 0);
	}
	return result;
}

/*规划每张输出尺寸：上限能装下上一张时直接复用，减少画布绘制和编码次数*/
/*按 outputSizes 顺序计算每档目标尺寸；每档独立计算，不受顺序影响*/
function planOutputSizes(baseW, baseH, limits, proportion) {
	var plan = [],
		i,
		limit,
		size;
	baseW = Math.max(1, Math.round(safeParseFloat(baseW) || 1));
	baseH = Math.max(1, Math.round(safeParseFloat(baseH) || 1));
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		size = getOutputSize(baseW, baseH, limit, proportion);
		plan.push({
			width: size.width,
			height: size.height,
			limit: limit
		});
	}
	return plan;
}

/*按上限算单档输出宽高：只缩不放，并按比例对齐；和 CtxDrawImage 内部计算保持一致*/
function getOutputSize(baseW, baseH, limit, proportion) {
	var scale = limit > 0 ? Math.min(1, limit / baseW, limit / baseH) : 1,
		width = Math.max(1, Math.round(baseW * scale)),
		height = Math.max(1, Math.round(baseH * scale)),
		aligned = alignOutputSize(width, height, limit, proportion);
	return {
		width: aligned[0],
		height: aligned[1]
	};
}

/*释放画布位图，避免大图长期占用内存*/
function releaseCanvas(canvas) {
	if (canvas) canvas.width = canvas.height = 0;
}

/*取最大实际输出上限；0 表示不限制，按原生尺寸处理*/
function maxOutputLimit(limits) {
	var i, limit, max = 0;
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		if (limit <= 0) return 0;
		if (limit > max) max = limit;
	}
	return max;
}

/*取基准档上限：native = 原生尺寸；其余值统一按最大实际输出档*/
function getBaseLimit(arg, limits) {
	return arg && arg.baseTier === "native" ? 0 : maxOutputLimit(limits);
}

/*输出尺寸的复用键*/
function outputKey(width, height) {
	return width + "x" + height;
}

/*保存地址解析：外部调用可传 uploadUrl 临时覆盖 init 配置；localSave 模式不需要地址*/
function resolveSaveUrl(arg, uploadUrl) {
	var url = typeof uploadUrl === "string" ? uploadUrl.replace(RE_TRIM, "") : "";
	return url || arg.uploadUrl;
}

/*按 outputSizes 顺序执行：目标尺寸相同才复用，和顺序无关*/
function runOutputLimits(limits, baseW, baseH, proportion, produce, done) {
	var plan = planOutputSizes(baseW, baseH, limits, proportion),
		outputs = [],
		generated = {},
		index = 0;

	function step() {
		var target, key, cached;
		/*复用步骤用循环推进，避免档位很多时递归加深调用栈*/
		while (index < limits.length) {
			target = plan[index];
			key = outputKey(target.width, target.height);
			cached = generated[key];
			if (cached) {
				outputs.push({
					blob: cached.blob,
					width: cached.width,
					height: cached.height,
					reused: true
				});
				index++;
				continue;
			}
			produce(target, function(output) {
				/*按实际输出尺寸登记，只有后续目标尺寸完全一致时才复用*/
				generated[outputKey(output.width, output.height)] = output;
				outputs.push(output);
				index++;
				step();
			});
			return;
		}
		done(outputs);
	}

	step();
}

/*支持透明通道的图片格式：这些输出不能铺白底，否则 alpha 会被抹掉*/
var ALPHA_IMAGE_TYPES = {
	"image/png": true,
	"image/apng": true,
	"image/webp": true,
	"image/gif": true,
	"image/avif": true,
	"image/avif-sequence": true,
	"image/jxl": true,
	"image/x-jxl": true,
	"image/heic": true,
	"image/heif": true,
	"image/heic-sequence": true,
	"image/heif-sequence": true,
	/*32 位 BMP 可带 alpha；浏览器不支持编码时会回退成 PNG*/
	"image/bmp": true,
	"image/x-ms-bmp": true
};

/*输出格式是否支持透明通道：支持 alpha 的格式保留透明，其余（如 JPEG）必须铺白压平*/
function outputKeepsAlpha(type) {
	type = String(type || "").toLowerCase().split(";")[0].replace(RE_TRIM, "");
	return ALPHA_IMAGE_TYPES[type] === true;
}

/*不支持 alpha 的输出统一用白底压平；底色和绘制方式只在这里维护*/
var OPAQUE_FILL = "#FFFFFF";

function fillOpaqueBackground(ctx, width, height, keepAlpha) {
	if (keepAlpha) return;
	ctx.fillStyle = OPAQUE_FILL;
	ctx.fillRect(0, 0, width, height);
}

/*当前实例的输出是否需要保留透明，调用方不再直接依赖 ImagesType 字段*/
function outputAlphaEnabled(html5) {
	return !!(html5 && outputKeepsAlpha(html5.ImagesType));
}

/*saveImgType 归一化：全局只认 "jpg"/"png"/"auto"（"jpeg" 等同 jpg），对象按源格式映射；
  非法值返回 false，由 init 回退 defaults.saveImgType，不再在这里重复写默认值*/
function normalizeSaveImgType(value) {
	var map = {},
		key, target, has = false;
	if (typeof value === "string") return normalizeSaveImgTarget(value) || false;
	if (Object.prototype.toString.call(value) !== "[object Object]") return false;
	for (key in value) {
		if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
		target = normalizeSaveImgTarget(value[key]);
		if (!target) continue;
		map[saveImgSourceKey(key)] = target;
		has = true;
	}
	return has ? map : false;
}

/*saveImgType 的目标值：只认 jpg / png / auto，"jpeg" 等同 jpg*/
function normalizeSaveImgTarget(value) {
	var text = typeof value === "string" ? value.toLowerCase().replace(RE_TRIM, "") : "";
	if (text === "jpeg") text = "jpg";
	return text === "jpg" || text === "png" || text === "auto" ? text : false;
}

/*saveImgType 的源格式键：mime 或扩展名统一成小写扩展名，jpeg / jpe 归一成 jpg*/
function saveImgSourceKey(source) {
	var ext = /^image\//i.test(String(source || "")) ? getExtensionByType(source) :
		String(source || "").toLowerCase().replace(RE_TRIM, "").replace(/^\./, "");
	return ext === "jpeg" || ext === "jpe" ? "jpg" : ext;
}

/*按 saveImgType 计算强制输出格式：返回 "jpg" / "png"，false 表示跟随源格式；
  对象里的 "*" 匹配未列出的源格式，精确键与显式 "auto" 优先*/
function resolveForcedSaveType(arg, sourceType) {
	var rule = arg && arg.saveImgType,
		key, target;
	if (!rule || rule === "auto") return false;
	if (typeof rule === "string") return rule === "jpg" || rule === "png" ? rule : false;
	key = saveImgSourceKey(sourceType);
	target = key && Object.prototype.hasOwnProperty.call(rule, key) ? rule[key] : rule["*"];
	return target === "jpg" || target === "png" ? target : false;
}

/*强制格式对应的输出 MIME；未强制时原样返回兜底 MIME*/
function saveImgMime(forced, fallback) {
	return forced === "png" ? "image/png" : forced === "jpg" ? "image/jpeg" : fallback;
}

/*切断当前 GIF 动画源：释放动画/特效引用；freeze 为 true 时标记加载后冻结第一帧*/
function detachGifAnimation(instance, freeze) {
	if (!instance) return;
	releaseGifEffect(instance);
	instance._gifSource = false;
	instance._gifUrl = false;
	instance._gifRemoteUrl = false;
	instance._gifFrames = null;
	if (freeze) instance._freezeGifFirstFrame = true;
}

/*GIF 被强制为静态格式时冻结第一帧：用已解码画面生成静态图，
  编辑器不再播放动画，保存也不会取到随机帧；画布被跨域污染时回退原地址*/
function freezeGifFirstFrame(image, fallbackUrl) {
	var canvas, ctx, url = "";
	try {
		canvas = document.createElement("canvas");
		canvas.width = Math.max(1, image.naturalWidth || image.width || 1);
		canvas.height = Math.max(1, image.naturalHeight || image.height || 1);
		ctx = canvas.getContext("2d");
		ctx.drawImage(image, 0, 0);
		url = canvas.toDataURL("image/png");
		canvas.width = canvas.height = 0;
	} catch (error) {
		url = "";
	}
	return url || fallbackUrl;
}

/*从源图/源帧裁出基准档画布；limit = 0 表示原生尺寸*/
function cropBaseCanvas(html5, instance, send, source, sourceW, sourceH, keepAlpha, limit) {
	var canvas = document.createElement("canvas"),
		ctx = canvas.getContext("2d");
	html5.CtxDrawImage(ctx, shearClone(send), canvas, instance, source, !!keepAlpha, limit || 0, sourceW, sourceH);
	return canvas;
}

/*把画布编码成 Blob；优先 toBlob，失败回退 toDataURL*/
function encodeCanvasBlob(html5, instance, canvas, success, fail) {
	var width = canvas.width,
		height = canvas.height,
		type = html5.ImagesType,
		quality = instance.arg.HTML5Quality;

	function fallback() {
		try {
			success(html5.FormBlob(canvas.toDataURL(type, quality)), width, height);
		} catch (error) {
			fail(error);
		}
	}
	if (canvas.toBlob) {
		try {
			canvas.toBlob(function(blob) {
				if (blob) {
					success(blob, width, height);
				} else {
					fallback();
				}
			}, type, quality);
		} catch (error) {
			fail(error);
		}
	} else {
		fallback();
	}
}

/*按配置比例对齐输出宽高：只做 1px 级修正，确保 1:1 不会输出 100x99*/
function alignOutputSize(width, height, limit, proportion) {
	var ratio = safeParseFloat(proportion),
		w = Math.max(1, Math.round(safeParseFloat(width) || 1)),
		h = Math.max(1, Math.round(safeParseFloat(height) || 1)),
		atLimitW,
		atLimitH;
	if (!(ratio > 0) || !isFinite(ratio)) return [w, h];
	limit = safeParseFloat(limit) || 0;
	atLimitW = limit > 0 && Math.abs(w - limit) < 0.5;
	atLimitH = limit > 0 && Math.abs(h - limit) < 0.5;
	if (atLimitW) {
		h = Math.max(1, Math.round(w / ratio));
		if (limit > 0 && h > limit) {
			h = limit;
			w = Math.max(1, Math.round(h * ratio));
		}
	} else if (atLimitH) {
		w = Math.max(1, Math.round(h * ratio));
		if (limit > 0 && w > limit) {
			w = limit;
			h = Math.max(1, Math.round(w / ratio));
		}
	} else if (limit > 0) {
		/*没到上限时用较短边推导长边，避免额外放大*/
		if (ratio >= 1) {
			w = Math.max(1, Math.round(h * ratio));
			if (w > limit) {
				w = limit;
				h = Math.max(1, Math.round(w / ratio));
			}
		} else {
			h = Math.max(1, Math.round(w / ratio));
			if (h > limit) {
				h = limit;
				w = Math.max(1, Math.round(h * ratio));
			}
		}
	} else if (ratio === 1) {
		/*不限宽高时 1:1 取较小边，避免为了对齐而放大*/
		w = h = Math.min(w, h);
	} else if (ratio > 1) {
		w = Math.max(1, Math.round(h * ratio));
	} else {
		h = Math.max(1, Math.round(w / ratio));
	}
	return [w, h];
}

/*记录 HTML5ZIP 压缩前的原图：优先用 Blob URL，首次解码比 base64 DataURL 快且更省内存*/
function setOriginalSource(html5, blob, width, height, fallbackSource) {
	if (!html5 || !blob) return;
	releaseOriginalSource(html5);
	var source = false,
		objectUrl = false;
	if (typeof blob === "string") {
		source = blob;
	} else if (html5.URL && typeof html5.URL.createObjectURL === "function") {
		try {
			source = html5.URL.createObjectURL(blob);
			objectUrl = true;
		} catch (error) {
			source = false;
		}
	}
	if (!source && typeof fallbackSource === "string") source = fallbackSource;
	html5.originalSource = source || false;
	html5.originalObjectUrl = objectUrl;
	html5.originalWidth = Math.max(0, Math.round(safeParseFloat(width) || 0));
	html5.originalHeight = Math.max(0, Math.round(safeParseFloat(height) || 0));
}

/*截图完成或换图后释放原图引用和 Blob 地址，避免大图长期占用内存*/
function releaseOriginalSource(html5) {
	if (!html5) return;
	if (html5.originalObjectUrl && html5.originalSource && html5.URL && typeof html5.URL.revokeObjectURL === "function") {
		try {
			html5.URL.revokeObjectURL(html5.originalSource);
		} catch (error) {}
	}
	html5.originalSource = false;
	html5.originalObjectUrl = false;
	html5.originalWidth = 0;
	html5.originalHeight = 0;
	html5.originalPending = false;
}

/*
 * 统一的图片导入流程：来源(Blob/File 或 data URL) → DataURL → HTML5ZIP → 记录原图基准。
 * 本地文件、远端 URL、HEIC 解码出的 PNG、桌面拍照共用，避免各入口重复维护读取和基准写入逻辑。
 * options:
 *   html5        剪切实例的 HTML5 对象
 *   source       待读取的 Blob/File 或字符串地址
 *   zip          HTML5ZIP 参数
 *   type         zipImg 使用的源 MIME
 *   originalBlob 需要保留的原图对象；省略时使用压缩结果自带的 original.source
 *   pending      压缩出原图后标记为“正在载入的预览”，避免 run 立刻释放
 *   guard        返回 false 时中止（用于并发加载令牌校验）
 *   success      function(previewUrl, original)
 *   fail         function(reason)，reason 为 "read"（读取失败）或 "zip"（解码/压缩失败）
 */
function zipSourcePreview(options) {
	var html5 = options.html5,
		source = options.source,
		guard = options.guard,
		reader;
	function blocked() {
		return typeof guard === "function" && !guard();
	}
	function fail(reason) {
		if (blocked()) return;
		if (typeof options.fail === "function") options.fail(reason);
	}
	function handle(dataUrl) {
		if (blocked()) return;
		html5.zipImg(dataUrl, options.zip, options.type, function(previewUrl, original) {
			if (blocked()) return;
			if (original) {
				if (options.originalBlob === null) {
					/*显式不要原图基准（GIF 强制静态等）：清掉旧引用，保存统一使用静态预览，避免误用动图取到随机帧*/
					releaseOriginalSource(html5);
					html5.originalPending = false;
				} else {
					setOriginalSource(html5, options.originalBlob === undefined ? original.source : options.originalBlob,
						original.width, original.height, original.source);
					if (options.pending) html5.originalPending = true;
				}
			} else {
				releaseOriginalSource(html5);
			}
			if (typeof options.success === "function") options.success(previewUrl, original);
		}, function() {
			fail("zip");
		});
	}
	if (!html5 || typeof html5.zipImg !== "function") {
		fail("zip");
		return;
	}
	if (typeof source === "string") {
		handle(source);
		return;
	}
	if (!window.FileReader) {
		fail("read");
		return;
	}
	reader = new window.FileReader();
	reader.onload = function() {
		var dataUrl = reader.result;
		reader = null;
		handle(dataUrl);
	};
	reader.onerror = function() {
		reader = null;
		fail("read");
	};
	reader.readAsDataURL(source);
}

/*载入压缩参数：[最大边, 质量]；false 表示不缩放；非法值回退 defaults.HTML5ZIP，不再重复写默认值*/
function normalizeHTML5ZIP(value) {
	var maxEdge, quality,
		fallback = window.ShearPhoto.defaults.HTML5ZIP;
	if (value === false) return false;
	if (Object.prototype.toString.call(value) === "[object Array]" && value.length) {
		maxEdge = safeParseFloat(value[0]);
		if (isFinite(maxEdge) && maxEdge > 0) {
			quality = value.length > 1 ? safeParseFloat(value[1]) : fallback[1];
			if (!isFinite(quality)) quality = fallback[1];
			quality = Math.min(1, Math.max(0, quality));
			return [Math.round(maxEdge), quality];
		}
	}
	return fallback.slice(0);
}

/*输出质量：限制在 0~1；非法值回退 defaults.HTML5Quality*/
function normalizeQuality(value) {
	var quality = safeParseFloat(value);
	if (!isFinite(quality)) return window.ShearPhoto.defaults.HTML5Quality;
	return Math.min(1, Math.max(0, quality));
}

/*正数配置：大小、数量等；非法值回退 defaults 中同名参数*/
function normalizePositiveNumber(value, name) {
	var number = safeParseFloat(value);
	if (isFinite(number) && number > 0) return number;
	return window.ShearPhoto.defaults[name];
}

/*Max 配置：正数表示工作图最长边上限；"auto" 表示跟随截图区宽高；非法值回退 defaults.Max*/
function normalizeMaxValue(value) {
	if (typeof value === "string" && value.toLowerCase().replace(/\s+/g, "") === "auto") return "auto";
	var number = safeParseFloat(value);
	return isFinite(number) && number > 0 ? Math.round(number) : window.ShearPhoto.defaults.Max;
}

/*是否 Max="auto"（带空值保护）*/
function isAutoMax(arg) {
	return !!(arg && arg.Max === "auto");
}

/*是否 90 / 270 这类需要交换宽高的奇数倍旋转*/
function isQuarterTurn(rotate) {
	return !!(rotate && rotate % 180);
}

/*更新预览基准尺寸：复用同一个数组，避免 resize / 缩放时反复分配*/
function setPreviewWH(instance, width, height) {
	var preview = instance && instance.preview,
		wh;
	if (!preview) return;
	wh = preview.WH;
	if (Object.prototype.toString.call(wh) !== "[object Array]") {
		preview.WH = [width, height];
		return;
	}
	if (wh[0] === width && wh[1] === height) return;
	wh[0] = width;
	wh[1] = height;
}

/*解析工作图最大宽高：auto 取截图区可用尺寸，旋转 90 / 270 时交换宽高限制*/
function resolveMaxSize(instance) {
	var arg = instance && instance.arg,
		boxW = instance && instance.BoxW,
		boxH = instance && instance.BoxH,
		rotate = isQuarterTurn(instance && instance.rotate),
		max;
	if (isAutoMax(arg)) {
		if (!(boxW > 0) && arg.scope) boxW = arg.scope.offsetWidth - 2;
		if (!(boxH > 0) && arg.scope) boxH = arg.scope.offsetHeight - 2;
		if (!(boxW > 0) || !(boxH > 0)) return null;
		boxW = Math.round(boxW);
		boxH = Math.round(boxH);
		return rotate ? [boxH, boxW] : [boxW, boxH];
	}
	max = safeParseFloat(arg.Max);
	return [Math.round(max), Math.round(max)];
}

/*按最大宽高与 Min 计算工作图显示尺寸：保持宽高比；fill=true 时允许放大以贴合截图区*/
function computeWorkingSize(width, height, maxW, maxH, min, ratio, fill) {
	var scale = Math.min(fill ? Infinity : 1, maxW / width, maxH / height),
		w = Math.max(1, Math.round(width * scale)),
		h = Math.max(1, Math.round(height * scale)),
		minW, minH;
	if (ratio) {
		minH = min;
		minW = Math.round(minH * ratio);
		if (minW < min) {
			minW = min;
			minH = Math.round(minW / ratio);
		}
	} else {
		minW = minH = min;
	}
	if (w < minW) {
		w = minW;
		h = Math.max(1, Math.round(w * height / width));
	}
	if (h < minH) {
		h = minH;
		w = Math.max(1, Math.round(h * width / height));
	}
	/*auto 的硬约束：Min 兜底后也不能超出截图区*/
	if (fill) {
		scale = Math.min(1, maxW / w, maxH / h);
		w = Math.max(1, Math.round(w * scale));
		h = Math.max(1, Math.round(h * scale));
	}
	return [w, h];
}

/*把 Max 计算结果写回工作图；preserveScale=true 时保留当前缩放比例*/
function applyMaxWorkingSize(instance, naturalW, naturalH, preserveScale) {
	var arg = instance.arg,
		max = resolveMaxSize(instance),
		oldW = instance.ImgWidth,
		oldH = instance.ImgHeight,
		size, scale = 1, rotate, dw, dh, w, h;
	if (!max) max = [naturalW, naturalH];
	if (preserveScale) scale = currentZoomScale(instance);
	size = computeWorkingSize(naturalW, naturalH, max[0], max[1], instance.Min, arg.proportional[0], isAutoMax(arg));
	instance.artworkW = size[0];
	instance.artworkH = size[1];
	/*dw / dh 是未旋转的显示尺寸；旋转 90 / 270 时逻辑宽高需要交换*/
	rotate = isQuarterTurn(instance.rotate);
	dw = Math.max(1, Math.round(size[0] * scale));
	dh = Math.max(1, Math.round(size[1] * scale));
	w = rotate ? dh : dw;
	h = rotate ? dw : dh;
	/*工作图尺寸变化后同步预览基准：preview.WH 始终是未旋转的显示尺寸，
	  否则视口/截图区变化后预览仍按旧尺寸映射，会显示错误区域*/
	setPreviewWH(instance, dw, dh);
	/*载入新图时必须写入样式；resize 时尺寸没变则跳过 DOM 写入*/
	if (preserveScale && w === oldW && h === oldH) return false;
	/*旋转 90 / 270 时，旋转补偿位移跟工作图尺寸绑定；重算尺寸后必须按新尺寸更新，
	  否则从小视口切回 PC 时大图会偏离截图区正中*/
	if (rotate && typeof instance.ImgRotateFun === "function") {
		size = instance.ImgRotateFun(dw, dh);
		w = size[0];
		h = size[1];
	}
	instance.ImgWidth = w;
	instance.ImgHeight = h;
	setImageSize(arg, dw, dh);
	return true;
}

/*统一写入主图尺寸；值没变时跳过写入*/
function setImageSize(arg, width, height) {
	var mainStyle = arg && (arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style)),
		w = width + "px",
		h = height + "px";
	if (!mainStyle) return;
	if (mainStyle.width !== w) mainStyle.width = w;
	if (mainStyle.height !== h) mainStyle.height = h;
}

/*统一写入截框尺寸，复用缓存的 style 引用；值没变时跳过写入。
  截框尺寸变化后同步阴影扩散，拖动时不会走到这里*/
function setFormSize(instance, width, height) {
	var arg = instance && instance.arg,
		style = arg && (arg.FormStyle || (arg.form && arg.form.style)),
		w = width + "px",
		h = height + "px";
	if (!style) return;
	if (style.width !== w) style.width = w;
	if (style.height !== h) style.height = h;
	syncCropMaskGeometry(instance);
}

/*统一写入截框位置并同步 saveL/saveT（left/top 为相对图片容器坐标），供缩放、比例切换等复用*/
function setFormPosition(instance, left, top) {
	var arg = instance && instance.arg;
	if (!instance) return;
	instance.formLeft = left;
	instance.formTop = top;
	instance.saveL = left + (instance.relatL || 0);
	instance.saveT = top + (instance.relatT || 0);
	if (instance.HTML5 && typeof instance.HTML5.setLT === "function") {
		instance.HTML5.setLT(instance.formParent || (arg && arg.form), left + "px", top + "px");
	}
}

/*当前缩放比例：显示宽度 / 基准宽度；style.width 始终是未旋转尺寸，旋转时同样适用*/
function currentZoomScale(instance) {
	var arg = instance && instance.arg,
		style = arg && (arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style)),
		width = style ? safeParseFloat(style.width) : 0,
		scale;
	if (!(width > 0) || !(instance.artworkW > 0)) return 1;
	scale = width / instance.artworkW;
	return scale > 0 && isFinite(scale) ? scale : 1;
}

/*即时预览宽度数组：只保留正数，避免 NaNpx 破坏布局*/
function normalizePreview(value) {
	var list = [],
		number,
		i;
	if (Object.prototype.toString.call(value) !== "[object Array]") return value;
	for (i = 0; i < value.length; i++) {
		number = safeParseFloat(value[i]);
		if (isFinite(number) && number > 0) list.push(Math.round(number));
	}
	return list;
}

/*非负数值配置：0 合法；非法值回退 defaults 中同名参数*/
function normalizeNonNegativeNumber(value, name) {
	var number = safeParseFloat(value);
	if (isFinite(number) && number >= 0) return number;
	return window.ShearPhoto.defaults[name];
}

/*透明度：限制在 0~1；非法值回退 defaults 中同名参数*/
function normalizeOpacity(value, name) {
	var number = safeParseFloat(value);
	if (!isFinite(number)) return window.ShearPhoto.defaults[name];
	return Math.min(1, Math.max(0, number));
}

/*截框比例：[比例, 初始宽, 初始高]；比例 0 表示自由比例。
  宽/高支持百分比字符串（"37%"），表示截图区宽度的 37%；数字仍按绝对像素处理。
  缺省项和非法项都沿用 DEFAULT_PROPORTIONAL，不再重复写默认值*/
function normalizeProportional(value) {
	var result = DEFAULT_PROPORTIONAL.slice(0),
		i,
		number;
	if (typeof value === "number" && isFinite(value) && value >= 0) {
		result[0] = value;
		return result;
	}
	if (Object.prototype.toString.call(value) !== "[object Array]") return result;
	for (i = 0; i < 3; i++) {
		if (value[i] === undefined || value[i] === null || value[i] === "") continue;
		if (i === 0) {
			number = safeParseFloat(value[i]);
			if (isFinite(number) && number >= 0) result[0] = number;
			continue;
		}
		if (isPercentSize(value[i])) {
			/*百分比只保留语义，具体像素等布局阶段按截图区宽度换算*/
			number = safeParseFloat(value[i]);
			if (isFinite(number) && number > 0) result[i] = number + "%";
		} else {
			number = safeParseFloat(value[i]);
			if (isFinite(number) && number > 0) result[i] = number;
		}
	}
	return result;
}

/*宽/高配置项是否为百分比字符串：只认末尾的 %，避免 "37%foo" 被误判*/
function isPercentSize(value) {
	return typeof value === "string" && RE_PERCENT.test(value);
}

/*单个宽/高配置项换算成像素：百分比以截图区宽度为基准，数字保持原值*/
function resolveProportionalSide(value, scopeWidth, fallback) {
	var number = safeParseFloat(value);
	if (!isFinite(number) || number <= 0) return fallback;
	if (!isPercentSize(value)) return number;
	return scopeWidth > 0 ? number / 100 * scopeWidth : fallback;
}

/*把 [比例, 宽, 高] 解析成当前截图区下的像素尺寸；比例 > 0 时高度由宽度推导，第三项无效*/
function resolveCropPreset(arg, scopeWidth) {
	var proportional = arg.proportional,
		ratio = safeParseFloat(proportional[0]) || 0,
		width = resolveProportionalSide(proportional[1], scopeWidth, 130),
		height;
	if (ratio > 0) height = width / ratio;
	else height = resolveProportionalSide(proportional[2], scopeWidth, 130);
	return [width, height];
}

/*当前比例配置是否包含百分比尺寸；自由比例时第三项才参与判断*/
function proportionalUsesPercent(proportional) {
	var ratio;
	if (!proportional) return false;
	ratio = safeParseFloat(proportional[0]) || 0;
	/*比例 > 0 时高度由宽度推导，第三项无效，只看宽度*/
	if (ratio > 0) return isPercentSize(proportional[1]);
	return isPercentSize(proportional[1]) || isPercentSize(proportional[2]);
}

/*仅百分比配置参与响应式重算；纯数字配置返回 null，保持固定像素的原有行为*/
function resolveResponsiveCropSize(arg, boxW, boxH, imgW, imgH, min) {
	var proportional = arg && arg.proportional,
		preset;
	if (!proportionalUsesPercent(proportional)) return null;
	preset = resolveCropPreset(arg, boxW);
	return clampCropSize(preset[0], preset[1], boxW, boxH, imgW, imgH, safeParseFloat(proportional[0]) || 0, min);
}

/*开启高质量平滑缩放，降低缩放后的模糊和锯齿*/
function useHighQualitySmoothing(ctx) {
	if (!ctx) return;
	if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = true;
	if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
}

function imageTypesText(types) {
	var result = [],
		seen = {},
		jpeg = false,
		heic = false,
		avif = false,
		i,
		item;
	if (!types || !types.length) return "无";
	for (i = 0; i < types.length; i++) {
		item = types[i];
		if (item === "jpg" || item === "jpeg" || item === "jpe" || item === "jfif") {
			if (!jpeg) result.push("JPG");
			jpeg = true;
		} else if (item === "heic" || item === "heif" || item === "hif" || item === "heics" || item === "heifs") {
			if (!heic) result.push("HEIC");
			heic = true;
		} else if (item === "avif" || item === "avifs") {
			if (!avif) result.push("AVIF");
			avif = true;
		} else if (!seen[item]) {
			seen[item] = true;
			result.push(item.toUpperCase());
		}
	}
	return result.join("、");
}

function getImageAccept(types) {
	var list = [],
		i;
	if (!types) return IMAGE_ACCEPT;
	/*空数组表示所有类型都被排除，用不存在的扩展名避免文件选择器展示可选的图片*/
	if (!types.length) return ".none";
	for (i = 0; i < types.length; i++) list.push("." + types[i]);
	return list.join(",");
}

function isHeicUrl(url) {
	return RE_HEIC_EXT.test(String(url || "").split(RE_URL_SUFFIX)[0]);
}

var heicDecoderLoading = false,
	heicDecoderBatch = 0,
	heicDecoderWaiters = [];

/*按需加载 HEIC 解码器：只有第一次导入 HEIC 时才下载，普通图片不受影响*/
function loadHeicDecoder(base, success, fail) {
	var script,
		batch;
	if (typeof window.heic2any === "function") {
		success();
		return;
	}
	heicDecoderWaiters.push([success, fail]);
	if (heicDecoderLoading) return;
	heicDecoderLoading = true;
	batch = ++heicDecoderBatch;

	function finish(ok, node) {
		var waiters,
			item,
			i;
		if (batch !== heicDecoderBatch) return;
		heicDecoderLoading = false;
		if (!ok && node && node.parentNode) node.parentNode.removeChild(node);
		waiters = heicDecoderWaiters;
		heicDecoderWaiters = [];
		for (i = 0; i < waiters.length; i++) {
			item = waiters[i];
			if (ok && typeof window.heic2any === "function") {
				item[0]();
			} else {
				item[1](new Error("HEIC 解码器加载失败"));
			}
		}
	}

	script = document.getElementById("shearphoto-heic-decoder");
	if (script && script.parentNode) script.parentNode.removeChild(script);
	script = document.createElement("script");
	script.id = "shearphoto-heic-decoder";
	script.type = "text/javascript";
	script.onload = function() {
		finish(true, script);
	};
	script.onerror = function() {
		finish(false, script);
	};
	script.src = resolveUrl(base, "js/heic2any.min.js");
	(document.head || document.body).appendChild(script);
	setTimeout(function() {
		if (batch === heicDecoderBatch && heicDecoderLoading) finish(false, script);
	}, 20000);
}

/*把 HEIC / HEIF 转成 PNG Blob，避免先转 JPEG 再截图造成二次有损压缩*/
function convertHeic(blob, base, success, fail) {
	loadHeicDecoder(base, function() {
		var task;
		try {
			task = window.heic2any({
				blob: blob,
				toType: "image/png",
				quality: 1
			});
		} catch (error) {
			fail(error);
			return;
		}
		if (!task || typeof task.then !== "function") {
			fail(new Error("HEIC 解码器返回异常"));
			return;
		}
		task.then(function(result) {
			if (Object.prototype.toString.call(result) === "[object Array]") result = result[0];
			if (!result) {
				fail(new Error("HEIC 图片转换失败"));
				return;
			}
			success(result);
		}, function(error) {
			fail(error || new Error("HEIC 图片转换失败"));
		});
	}, fail);
}

function isGifType(type) {
	return String(type || "").toLowerCase() === "image/gif";
}

function isGifUrl(url) {
	return RE_GIF_EXT.test(String(url || "").split(RE_URL_SUFFIX)[0]);
}

var gifLibLoading = false,
	gifLibBatch = 0,
	gifLibWaiters = [];

/*按需加载 GIF 动画编解码库；同一时机确保共享工具（截断修复）就绪，两侧只有一份实现*/
function loadGifLibrary(base, success, fail) {
	var script,
		batch;
	if (window.modernGif && typeof window.modernGif.encode === "function") {
		success();
		return;
	}
	gifLibWaiters.push([success, fail]);
	if (gifLibLoading) return;
	gifLibLoading = true;
	batch = ++gifLibBatch;

	function finish(ok, node) {
		var waiters,
			item,
			i;
		if (batch !== gifLibBatch) return;
		gifLibLoading = false;
		if (!ok && node && node.parentNode) node.parentNode.removeChild(node);
		waiters = gifLibWaiters;
		gifLibWaiters = [];
		for (i = 0; i < waiters.length; i++) {
			item = waiters[i];
			if (ok && window.modernGif && typeof window.modernGif.encode === "function") {
				item[0]();
			} else {
				item[1](new Error("GIF 编解码库加载失败"));
			}
		}
	}

	function loadGifLib() {
		script = document.getElementById("shearphoto-gif-lib");
		if (script && script.parentNode) script.parentNode.removeChild(script);
		script = document.createElement("script");
		script.id = "shearphoto-gif-lib";
		script.type = "text/javascript";
		script.onload = function() {
			finish(true, script);
		};
		script.onerror = function() {
			finish(false, script);
		};
		script.src = resolveUrl(base, "js/modern-gif.min.js") + "?v=" + WORKER_VERSION;
		(document.head || document.body).appendChild(script);
		setTimeout(function() {
			if (batch === gifLibBatch && gifLibLoading) finish(false, script);
		}, 20000);
	}

	/*共享工具必须先于 modern-gif 就绪，解码路径才用得到统一的截断修复*/
	if (window.ShearPhotoShared) {
		loadGifLib();
		return;
	}
	script = document.getElementById("shearphoto-shared");
	if (script && script.parentNode) script.parentNode.removeChild(script);
	script = document.createElement("script");
	script.id = "shearphoto-shared";
	script.type = "text/javascript";
	script.onload = function() {
		loadGifLib();
	};
	script.onerror = function() {
		finish(false, script);
	};
	script.src = resolveUrl(base, "js/effects-shared.js") + "?v=" + WORKER_VERSION;
	script.onerror = function() {
		/*共享工具缺失不阻断 GIF 功能：完整 GIF 不需要截断修复，只有残缺文件会失败*/
		loadGifLib();
	};
	(document.head || document.body).appendChild(script);
}

function readBlobBuffer(blob, success, fail) {
	var reader;
	if (!window.FileReader) {
		fail(new Error("当前浏览器不支持读取文件"));
		return;
	}
	reader = new FileReader();
	reader.onload = function() {
		success(reader.result);
		reader = null;
	};
	reader.onerror = function() {
		fail(new Error("文件读取失败"));
		reader = null;
	};
	reader.readAsArrayBuffer(blob);
}

/*GIF 特效最多允许的帧像素总量，避免一次处理过多帧导致内存和耗时失控*/
var GIF_EFFECT_MAX_PIXELS = 30000000;
var GIF_EFFECT_MAX_FRAMES = 300;
/*GIF 保存允许的帧数和总像素，超过时直接给出明确错误，避免解码全部帧导致内存失控*/
var GIF_SAVE_MAX_PIXELS = 40000000;
var GIF_SAVE_MAX_FRAMES = 500;

function releaseGifFrameList(frames) {
	if (!frames) return;
	for (var i = 0; i < frames.length; i++) {
		if (frames[i] && frames[i].canvas) {
			frames[i].canvas.width = frames[i].canvas.height = 0;
		}
	}
}

/*GIF 末尾被截断时，尽量保留前面完整帧，补上结束符后再交给解码器；
  实现只在 effects-shared.js 里维护一份，页面与 Worker 共用*/
function salvageGifBuffer(buffer) {
	var shared = window.ShearPhotoShared;
	return shared && typeof shared.salvageGifBuffer === "function" ? shared.salvageGifBuffer(buffer) : false;
}

/*GIF 源唯一 ID：Worker 侧据此缓存解码结果，切换特效不重复解码*/
var gifSourceSeq = 0;
function gifSourceId(instance) {
	var key = instance._gifSource || instance._gifRemoteUrl || null;
	if (instance._gifSourceKey !== key) {
		instance._gifSourceKey = key;
		instance._gifSourceId = ++gifSourceSeq;
	}
	return instance._gifSourceId;
}

/*读取 GIF 原始字节（Blob 或远程），异步，不在主线程解码*/
function readGifBuffer(instance, success, fail) {
	if (instance._gifSource) {
		readBlobBuffer(instance._gifSource, success, fail);
		return;
	}
	if (instance._gifRemoteUrl) {
		if (typeof window.fetch !== "function") {
			fail(new Error("当前浏览器不支持读取 GIF"));
			return;
		}
		window.fetch(instance._gifRemoteUrl).then(function(response) {
			if (!response || !response.ok) throw new Error("GIF 下载失败");
			return response.arrayBuffer();
		}).then(success, fail);
		return;
	}
	fail(new Error("GIF 源文件不存在"));
}

/*Worker 返回的 raw 帧转成 canvas，供保存裁剪复用*/
function gifRawToCanvas(raw) {
	var canvas = document.createElement("canvas");
	canvas.width = raw.width;
	canvas.height = raw.height;
	canvas.getContext("2d").putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
	return canvas;
}

function gifFramesFromRaw(rawFrames) {
	var frames = [],
		i;
	for (i = 0; i < rawFrames.length; i++) {
		frames.push({ canvas: gifRawToCanvas(rawFrames[i]), delay: rawFrames[i].delay });
	}
	return frames;
}

/*读取 GIF 并解码成逐帧 canvas，供保存和特效预览共用；优先 Worker 解码*/
function readGifFrameList(instance, success, fail, limits) {
	var worker = window.ShearPhoto.effectWorker;
	if (worker && worker.supported()) {
		readGifBuffer(instance, function(buffer) {
			worker.gifDecode({
				relativeUrl: instance.arg.relativeUrl,
				sourceId: gifSourceId(instance),
				buffer: buffer,
				limits: limits
			}).then(function(res) {
				/*记录原始尺寸：保存时换算裁剪坐标与档位尺寸都要用，避免再问一次 Worker*/
				instance._gifMeta = res.meta || { width: res.width, height: res.height };
				success({ meta: res.meta, frames: gifFramesFromRaw(res.frames) });
			}, function(error) {
				if (error && error.limit) {
					fail(error);
					return;
				}
				readGifFrameListMain(instance, success, fail, limits);
			});
		}, fail);
		return;
	}
	readGifFrameListMain(instance, success, fail, limits);
}

function readGifFrameListMain(instance, success, fail, limits) {
	loadGifLibrary(instance.arg.relativeUrl, function() {
		var lib = window.modernGif;

		function validateMeta(meta) {
			var count = meta && meta.frames ? meta.frames.length : 0,
				pixels = count * (meta && meta.width || 0) * (meta && meta.height || 0);
			if (limits && limits.maxFrames && count > limits.maxFrames) {
				throw new Error("GIF 帧数过多（" + count + " 帧），最多支持 " + limits.maxFrames + " 帧");
			}
			if (limits && limits.maxPixels && pixels > limits.maxPixels) {
				throw new Error("GIF 帧数或尺寸过大，无法处理");
			}
		}

		function decode(buffer) {
			var meta,
				frames,
				frameList = [],
				i,
				frame,
				canvas,
				ctx,
				imageData;
			try {
				try {
					meta = lib.decode(buffer);
					validateMeta(meta);
					frames = lib.decodeFrames(buffer, {
						gif: meta
					});
					if (!frames || !frames.length) throw new Error("GIF 帧读取失败");
				} catch (firstError) {
					var salvaged = salvageGifBuffer(buffer);
					if (!salvaged) throw firstError;
					buffer = salvaged;
					meta = lib.decode(buffer);
					validateMeta(meta);
					frames = lib.decodeFrames(buffer, {
						gif: meta
					});
					if (!frames || !frames.length) throw new Error("GIF 帧读取失败");
					if (window.console && window.console.warn) {
						window.console.warn("ShearPhoto: GIF 文件不完整，已保留 " + frames.length + " 帧继续处理");
					}
				}
				for (i = 0; i < frames.length; i++) {
					frame = frames[i];
					canvas = document.createElement("canvas");
					canvas.width = frame.width;
					canvas.height = frame.height;
					ctx = canvas.getContext("2d");
					imageData = ctx.createImageData(frame.width, frame.height);
					imageData.data.set(frame.data);
					ctx.putImageData(imageData, 0, 0);
					frameList.push({
						canvas: canvas,
						delay: typeof frame.delay === "number" && isFinite(frame.delay) ? frame.delay : 50
					});
					frames[i] = null;
				}
				buffer = null;
				frame = null;
				imageData = null;
				/*主线程解码路径同样记录原始尺寸，供保存尺寸计算使用*/
				instance._gifMeta = meta;
				success({
					meta: meta,
					frames: frameList
				});
			} catch (error) {
				releaseGifFrameList(frameList);
				fail(/^GIF (帧数|尺寸)/.test(error && error.message || "") ? error : new Error("GIF 文件不完整或已损坏，无法读取"));
			}
		}

		if (instance._gifSource) {
			readBlobBuffer(instance._gifSource, decode, fail);
		} else if (instance._gifRemoteUrl) {
			if (typeof window.fetch !== "function") {
				fail(new Error("当前浏览器不支持读取 GIF"));
				return;
			}
			window.fetch(instance._gifRemoteUrl).then(function(response) {
				if (!response || !response.ok) throw new Error("GIF 下载失败");
				return response.arrayBuffer();
			}).then(decode, fail);
		} else {
			fail(new Error("GIF 源文件不存在"));
		}
	}, fail);
}

/*把特效结果画到新 canvas，输入可以是 raw RGBA 或 Blob*/
function gifEffectCanvas(result, width, height, success, fail) {
	var canvas, ctx, imageData, blob, url, image;
	if (!result) {
		fail(new Error("GIF 帧特效处理失败"));
		return;
	}
	if (result.data) {
		canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		ctx = canvas.getContext("2d");
		imageData = ctx.createImageData(width, height);
		imageData.data.set(result.data);
		ctx.putImageData(imageData, 0, 0);
		success(canvas);
		return;
	}
	/*支持 raw 像素、Blob 和 DataURL 字符串三种输入*/
	blob = typeof result === "string" ? result : (result.blob || result);
	if (!blob) {
		fail(new Error("特效处理失败"));
		return;
	}
	if (typeof blob === "string") {
		url = blob;
	} else {
		if (!window.URL || typeof window.URL.createObjectURL !== "function") {
			fail(new Error("当前浏览器不支持特效"));
			return;
		}
		url = window.URL.createObjectURL(blob);
	}
	image = new Image();
	image.onload = function() {
		canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		canvas.getContext("2d").drawImage(image, 0, 0, width, height);
		if (typeof blob !== "string" && window.URL && window.URL.revokeObjectURL) window.URL.revokeObjectURL(url);
		image = null;
		success(canvas);
	};
	image.onerror = function() {
		if (typeof blob !== "string" && window.URL && window.URL.revokeObjectURL) window.URL.revokeObjectURL(url);
		image = null;
		fail(new Error("特效结果读取失败"));
	};
	image.src = url;
}

/*把特效应用到一张画布并返回处理后的画布；Worker raw 优先，主线程兜底*/
function renderEffectCanvas(source, name, type, quality, relativeUrl, success, fail) {
	var finished = false;

	function done(result) {
		if (finished) return;
		finished = true;
		gifEffectCanvas(result, source.width, source.height, success, function(error) {
			fail(error || new Error("特效处理失败"));
		});
	}

	function failOnce(error) {
		if (finished) return;
		finished = true;
		fail(error || new Error("特效处理失败"));
	}

	/*主线程兜底：和 GIF 逐帧处理共用同一套 psLib 调用方式*/
	function runMain() {
		var psLib = window.ShearPhoto && window.ShearPhoto.psLib,
			AP, result, data;
		if (typeof psLib !== "function") {
			failOnce(new Error("特效引擎加载失败"));
			return;
		}
		try {
			source.style.width = source.width + "px";
			source.style.height = source.height + "px";
			AP = psLib(source);
			result = name === "原图" ? AP : AP.ps(name);
			data = result.save(false, type);
			releaseCanvas(result.canvas);
			done(data);
		} catch (error) {
			failOnce(error);
		}
	}

	function fallback() {
		var loader = window.ShearPhoto && window.ShearPhoto.loadEffects,
			ready = loader ? loader(relativeUrl) : null;
		if (typeof Promise !== "function" || !ready || typeof ready.then !== "function") {
			runMain();
			return;
		}
		ready.then(function() {
			return new Promise(function(resolve) {
				setTimeout(resolve, 0);
			});
		}).then(runMain, failOnce);
	}

	var worker = window.ShearPhoto && window.ShearPhoto.effectWorker,
		task = null;
	if (typeof Promise === "function" && worker && worker.supported()) {
		try {
			task = worker.apply(source, name, type, quality, relativeUrl, true);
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
			fallback();
		}).then(null, failOnce);
	} else {
		fallback();
	}
}

/*把特效应用到整张图片：先画到画布，再走统一特效流程*/
function renderEffectOnImage(image, width, height, name, type, quality, relativeUrl, success, fail) {
	var canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	try {
		canvas.getContext("2d").drawImage(image, 0, 0);
	} catch (error) {
		releaseCanvas(canvas);
		fail(error);
		return;
	}
	renderEffectCanvas(canvas, name, type, quality, relativeUrl, function(effectCanvas) {
		releaseCanvas(canvas);
		success(effectCanvas);
	}, function(error) {
		releaseCanvas(canvas);
		fail(error);
	});
}

/*逐帧应用特效；每帧都在裁剪后的原生画布上处理*/
function applyGifFramesEffect(instance, frames, name, tokenCheck, success, fail) {
	var index = 0,
		finished = false;

	function stop() {
		finished = true;
		releaseGifFrameList(frames);
	}

	function next() {
		if (finished) return;
		if (tokenCheck && !tokenCheck()) {
			stop();
			return;
		}
		if (index >= frames.length) {
			finished = true;
			success(frames);
			return;
		}
		var item = frames[index];
		renderEffectCanvas(item.canvas, name, "image/png", 1, instance.arg.relativeUrl, function(canvas) {
			if (finished) {
				canvas.width = canvas.height = 0;
				return;
			}
			if (tokenCheck && !tokenCheck()) {
				canvas.width = canvas.height = 0;
				stop();
				return;
			}
			if (item.canvas) item.canvas.width = item.canvas.height = 0;
			item.canvas = canvas;
			index++;
			next();
		}, function(error) {
			stop();
			fail(error);
		});
	}

	next();
}

/*把处理后的帧重新编码成 GIF，保留帧延迟和循环；maxColors 控制调色板大小*/
function encodeGifFrameList(instance, meta, frames, width, height, success, fail, maxColors) {
	loadGifLibrary(instance.arg.relativeUrl, function() {
		var lib = window.modernGif,
			out = [],
			colors = maxColors > 0 ? Math.round(maxColors) : 255,
			i,
			item,
			ctx;
		try {
			for (i = 0; i < frames.length; i++) {
				item = frames[i];
				ctx = item.canvas.getContext("2d");
				out.push({
					data: ctx.getImageData(0, 0, width, height).data,
					delay: item.delay
				});
			}
			lib.encode({
				width: width,
				height: height,
				frames: out,
				looped: meta.looped !== false,
				loopCount: meta.loopCount || 0,
				/*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
				maxColors: Math.min(255, Math.max(2, colors))
			}).then(function(arrayBuffer) {
				out = null;
				success(arrayBuffer);
			}, function(error) {
				out = null;
				fail(error);
			});
		} catch (error) {
			out = null;
			fail(error);
		}
	}, fail);
}

/*
 * GIF 导入压缩：按 HTML5ZIP 的最大边逐帧缩放后重新编码，
 * 保留帧数、帧间隔和循环；已满足限制或处理失败时回退原图。
 */
function compressGifSource(instance, zip, done) {
	var maxEdge = zip && isFinite(zip[0]) ? Math.round(zip[0]) : 0,
		maxColors = zip && zip[1] < 1 ? 255 * zip[1] : 255,
		finished = false,
		sourceUrl = instance._gifUrl || instance._gifRemoteUrl,
		probe;
	if (!(maxEdge > 0) || !sourceUrl || typeof Image !== "function") {
		done(false);
		return;
	}
	function finish(blob) {
		if (finished) return;
		finished = true;
		done(blob || false);
	}
	/*导入压缩：解码 + 逐帧缩放 + 编码全部在 Worker 内完成，主线程只收最终 GIF*/
	function encodeFrames() {
		var worker = window.ShearPhoto.effectWorker;
		if (worker && worker.supported()) {
			readGifBuffer(instance, function(buffer) {
				worker.gif({
					relativeUrl: instance.arg.relativeUrl,
					sourceId: gifSourceId(instance),
					buffer: buffer,
					name: "",
					maxColors: maxColors,
					scaleMaxEdge: maxEdge,
					wantFrames: false,
					limits: { maxFrames: GIF_SAVE_MAX_FRAMES, maxPixels: GIF_SAVE_MAX_PIXELS }
				}).then(function(res) {
					if (res.skipped) {
						finish(false);
						return;
					}
					finish(new Blob([res.gif], { type: "image/gif" }));
				}, function(error) {
					if (error && error.limit) {
						finish(false);
						return;
					}
					encodeFramesMain();
				});
			}, function() {
				finish(false);
			});
			return;
		}
		encodeFramesMain();
	}
	function encodeFramesMain() {
		readGifFrameList(instance, function(data) {
			var meta = data.meta || {},
				frames = data.frames || [],
				sourceW = meta.width || (frames[0] && frames[0].canvas.width) || 0,
				sourceH = meta.height || (frames[0] && frames[0].canvas.height) || 0,
				scaled = [],
				outW,
				outH,
				ratio,
				i,
				frame,
				canvas,
				ctx;
			if (!sourceW || !sourceH || !frames.length) {
				releaseGifFrameList(frames);
				finish(false);
				return;
			}
			/*原图已经不超过限制：保留原文件，避免无意义的重编码和画质损失*/
			if (sourceW <= maxEdge && sourceH <= maxEdge) {
				releaseGifFrameList(frames);
				finish(false);
				return;
			}
			ratio = sourceW / sourceH;
			outW = maxEdge;
			outH = Math.max(1, Math.round(outW / ratio));
			if (outH > maxEdge) {
				outH = maxEdge;
				outW = Math.max(1, Math.round(outH * ratio));
			}
			for (i = 0; i < frames.length; i++) {
				frame = frames[i];
				canvas = document.createElement("canvas");
				canvas.width = outW;
				canvas.height = outH;
				ctx = canvas.getContext("2d");
				useHighQualitySmoothing(ctx);
				ctx.drawImage(frame.canvas, 0, 0, frame.canvas.width, frame.canvas.height, 0, 0, outW, outH);
				scaled.push({
					canvas: canvas,
					delay: frame.delay
				});
			}
			releaseGifFrameList(frames);
			encodeGifFrameList(instance, meta, scaled, outW, outH, function(buffer) {
				releaseGifFrameList(scaled);
				finish(new Blob([buffer], {
					type: "image/gif"
				}));
			}, function() {
				releaseGifFrameList(scaled);
				finish(false);
			}, maxColors);
		}, function() {
			finish(false);
		}, {
			maxFrames: GIF_SAVE_MAX_FRAMES,
			maxPixels: GIF_SAVE_MAX_PIXELS
		});
	}
	/*先用图片尺寸做快速判断：已经在限制内的 GIF 不加载编解码库、不解码全部帧*/
	probe = new Image();
	probe.onload = function() {
		var width = probe.width,
			height = probe.height;
		probe = null;
		if (!(width > 0 && height > 0) || (width <= maxEdge && height <= maxEdge)) {
			finish(false);
			return;
		}
		encodeFrames();
	};
	probe.onerror = function() {
		probe = null;
		finish(false);
	};
	probe.src = sourceUrl;
}

/*生成带特效的 GIF 预览；处理后的帧缓存起来，切回同一特效时直接复用*/
/*GIF 特效预览：整只 GIF 一次送进 Worker（解码缓存 + 批量帧特效 + 编码），主线程只组装结果*/
function createGifEffectPreview(instance, name, token, success, fail) {
	var worker = window.ShearPhoto.effectWorker;
	if (worker && worker.supported()) {
		readGifBuffer(instance, function(buffer) {
			worker.gif({
				relativeUrl: instance.arg.relativeUrl,
				sourceId: gifSourceId(instance),
				buffer: buffer,
				name: name,
				maxColors: 255,
				/*预览清晰度/色数：默认 0 表示不降采样、不降色，保证编辑画面质量；
				  需要更快切换可配 gifPreviewMaxEdge（如 240）与 gifPreviewColors（如 216）*/
				previewMaxEdge: instance.arg.gifPreviewMaxEdge > 0 ? Math.round(instance.arg.gifPreviewMaxEdge) : 0,
				previewMaxColors: instance.arg.gifPreviewColors > 0 ? Math.round(instance.arg.gifPreviewColors) : 0,
				/*预览只编码缩小版：LZW 成本随像素量线性下降；全分辨率帧仍带回给保存复用*/
				wantFrames: true,
				limits: { maxFrames: GIF_EFFECT_MAX_FRAMES, maxPixels: GIF_EFFECT_MAX_PIXELS }
			}).then(function(res) {
				if (token !== instance._gifEffectToken) return;
				/*缓存命中但没带回帧时给空数组：保存时按无缓存处理，重新解码并应用特效*/
				var frames = res.frames && res.frames.length ? gifFramesFromRaw(res.frames) : [],
					blob = new Blob([res.gif], { type: "image/gif" });
				success({
					url: window.URL.createObjectURL(blob),
					frames: frames,
					meta: res.meta
				});
			}, function(error) {
				if (token !== instance._gifEffectToken) return;
				if (error && error.limit) {
					fail(error);
					return;
				}
				createGifEffectPreviewMain(instance, name, token, success, fail);
			});
		}, fail);
		return;
	}
	createGifEffectPreviewMain(instance, name, token, success, fail);
}

function createGifEffectPreviewMain(instance, name, token, success, fail) {
	readGifFrameList(instance, function(data) {
		var meta = data.meta,
			frames = data.frames,
			width = meta.width || (frames[0] && frames[0].canvas.width) || 0,
			height = meta.height || (frames[0] && frames[0].canvas.height) || 0,
			pixels = frames.length * width * height;
		if (!width || !height) {
			releaseGifFrameList(frames);
			fail(new Error("GIF 尺寸无效"));
			return;
		}
		if (frames.length > GIF_EFFECT_MAX_FRAMES) {
			releaseGifFrameList(frames);
			fail(new Error("GIF 帧数过多，暂不支持特效"));
			return;
		}
		if (pixels > GIF_EFFECT_MAX_PIXELS) {
			releaseGifFrameList(frames);
			fail(new Error("GIF 帧数或尺寸过大，暂不支持特效"));
			return;
		}
		if (token !== instance._gifEffectToken) {
			releaseGifFrameList(frames);
			return;
		}
		applyGifFramesEffect(instance, frames, name, function() {
			return token === instance._gifEffectToken && !instance._destroyed;
		}, function(processed) {
			if (token !== instance._gifEffectToken) {
				releaseGifFrameList(processed);
				return;
			}
			encodeGifFrameList(instance, meta, processed, width, height, function(buffer) {
				if (token !== instance._gifEffectToken) {
					releaseGifFrameList(processed);
					return;
				}
				var blob = new Blob([buffer], {
					type: "image/gif"
				});
				success({
					url: window.URL.createObjectURL(blob),
					frames: processed,
					meta: meta
				});
			}, function(error) {
				releaseGifFrameList(processed);
				fail(error);
			});
		}, fail);
	}, fail, {
		maxFrames: GIF_EFFECT_MAX_FRAMES,
		maxPixels: GIF_EFFECT_MAX_PIXELS
	});
}

/*释放 GIF 特效预览的 URL 和缓存帧*/
function releaseGifEffect(instance) {
	if (!instance) return;
	instance._gifEffectToken = (instance._gifEffectToken || 0) + 1;
	if (instance._gifEffectUrl && window.URL && window.URL.revokeObjectURL) {
		window.URL.revokeObjectURL(instance._gifEffectUrl);
	}
	releaseGifFrameList(instance._gifEffectFrames);
	instance._gifEffectUrl = false;
	instance._gifEffectFrames = null;
	instance._gifEffectMeta = null;
	instance._gifEffectName = false;
}

function ensureGifUrl(instance) {
	if (instance._gifUrl) return instance._gifUrl;
	if (instance._gifSource && window.URL && typeof window.URL.createObjectURL === "function") {
		instance._gifUrl = window.URL.createObjectURL(instance._gifSource);
	} else if (instance._gifRemoteUrl) {
		instance._gifUrl = instance._gifRemoteUrl;
	}
	return instance._gifUrl || false;
}

function localResultExt(type) {
	type = String(type || "").toLowerCase();
	if (type === "image/png") return "png";
	if (type === "image/webp") return "webp";
	if (type === "image/gif") return "gif";
	return "jpg";
}

/*释放本地保存生成的 Blob 地址*/
function releaseLocalResults(instance) {
	var urls = instance && instance._localResultUrls;
	if (!urls) return;
	for (var i = 0; i < urls.length; i++) {
		if (window.URL && window.URL.revokeObjectURL) {
			window.URL.revokeObjectURL(urls[i]);
		}
	}
	instance._localResultUrls = [];
}

/*脱离后端保存：把裁剪结果转成模拟服务端返回的数组*/
function createLocalSaveResults(instance, blobs, outputs, success, fail) {
	var results = [],
		urls = [],
		pending = blobs.length,
		failed = false,
		timestamp = Date.now();

	if (!blobs.length || !window.URL || typeof window.URL.createObjectURL !== "function") {
		fail(new Error("当前浏览器不支持本地保存"));
		return;
	}

	function cleanup() {
		for (var i = 0; i < urls.length; i++) {
			window.URL.revokeObjectURL(urls[i]);
		}
		urls = [];
		results = [];
	}

	function error(message) {
		if (failed) return;
		failed = true;
		cleanup();
		fail(new Error(message || "本地保存失败"));
	}

	function assign(index, blob, width, height) {
		if (failed) return;
		var url = window.URL.createObjectURL(blob);
		urls.push(url);
		results[index] = {
			ImgUrl: url,
			ImgName: "shearphoto_local_" + timestamp + "_" + (index + 1) + "." + localResultExt(blob.type),
			ImgWidth: width,
			ImgHeight: height
		};
		pending--;
		if (pending === 0) {
			success({
				results: results,
				urls: urls
			});
		}
	}

	for (var i = 0; i < blobs.length; i++) {
		(function(index, blob) {
			var output = outputs[index],
				image,
				url;
			if (output && output.blob === blob && output.width > 0 && output.height > 0) {
				assign(index, blob, output.width, output.height);
				return;
			}
			url = window.URL.createObjectURL(blob);
			image = new Image();
			image.onload = function() {
				var width = image.naturalWidth || image.width,
					height = image.naturalHeight || image.height;
				window.URL.revokeObjectURL(url);
				image = null;
				if (failed) return;
				if (!width || !height) {
					error("本地截图尺寸读取失败");
					return;
				}
				assign(index, blob, width, height);
			};
			image.onerror = function() {
				window.URL.revokeObjectURL(url);
				image = null;
				error("本地截图读取失败");
			};
			image.src = url;
		})(i, blobs[i]);
	}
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
			width -= (safeParseFloat(cs.paddingLeft) || 0) + (safeParseFloat(cs.paddingRight) || 0);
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
		el.className = (" " + el.className + " ").replace(" " + name + " ", " ").replace(RE_TRIM, "");
	}
}

/*安全移除节点：节点或父节点不存在时直接跳过，避免删节点后继续报错*/
function removeNode(node) {
	if (node && node.parentNode) node.parentNode.removeChild(node);
}

/*顶部提示沿用插件原有的三种视觉样式；type 只决定图标和默认配色*/
var TIP_STYLES = {
	error: { position: 0, background: "#f4102b", color: "#fff" },
	wait: { position: 1, background: "#fbeb61", color: "#fff" },
	success: { position: 3, background: "#16a34a", color: "#fff" },
	info: { position: 2, background: "#2299C7", color: "#fff" }
};

/*常用提示色统一取自 TIP_STYLES，避免多处重复颜色字面量*/
var TIP_COLORS = {
	error: TIP_STYLES.error.background,
	wait: TIP_STYLES.wait.background,
	success: TIP_STYLES.success.background,
	info: TIP_STYLES.info.background
};

/*复用固定的样式对象，避免高频 showTip 时重复分配*/
function getTipStyle(type) {
	return TIP_STYLES[type] || TIP_STYLES.info;
}

/*保存失败统一出口：顶部错误提示 + onError 上报，避免每个失败分支重复两条语句*/
function notifySaveError(instance, code, message, detail, tipText) {
	instance.SendUserMsg(tipText || "截图保存失败", 5e3, 0, TIP_COLORS.error, "#fff", false);
	instance.emitError("save", code, message, detail);
}

/*保存成功后释放非 GIF 的本地预览地址；GIF 原图预览仍需保留供继续编辑*/
function releaseSaveSource(instance) {
	if (instance.HTML5.BOLBID && !(instance._gifSource || instance._gifRemoteUrl)) {
		instance.HTML5.URL.revokeObjectURL(instance.HTML5.BOLBID);
		instance.HTML5.BOLBID = false;
	}
}

/*缩放条放大镜图标：plus=true 加号放大，false 减号缩小*/
function zoomButtonIcon(plus) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<circle cx="10.5" cy="10.5" r="6"></circle>' +
		'<path d="M14.9 14.9L20 20"></path>' +
		'<path d="M8 10.5h5"></path>' +
		(plus ? '<path d="M10.5 8v5"></path>' : "") +
		'</svg>';
}

/*旋转按钮图标：left=true 向左旋转（逆时针），false 向右旋转（顺时针）；内联 SVG，颜色由 currentColor 决定*/
function rotateButtonIcon(left) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		(left
			? '<path d="M1 4v6h6"></path><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>'
			: '<path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>') +
		'</svg>';
}

/*提示节点可能在编辑区、根节点的裁剪层，也可能直接挂在插件根节点*/
function tipNodeInDom(instance, node) {
	var arg = instance && instance.arg,
		widget = instance && instance.dom && instance.dom.root && instance.dom.root.parentNode,
		clip = instance && instance._pointClip;
	if (!arg || !node || !node.parentNode) return false;
	return node.parentNode === arg.scope || node.parentNode === widget || (!!clip && node.parentNode === clip);
}

/*提示图标：内联 SVG，颜色由 currentColor 决定，线条粗细和圆角统一由 CSS 控制*/
var TIP_ICONS = {
	info: '<svg viewBox="0 0 24 24"><path d="M9 18h6"></path><path d="M10 21h4"></path><path d="M8.4 14.2a5.6 5.6 0 1 1 7.2 0c-1 .8-1.5 1.7-1.7 2.8h-3.8c-.2-1.1-.7-2-1.7-2.8z"></path></svg>',
	success: '<svg viewBox="0 0 24 24"><path d="M6.2 12.4l3.9 3.9 7.7-7.8"></path></svg>',
	wait: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"></circle><path d="M12 7.4V12l3.2 2"></path></svg>',
	error: '<svg viewBox="0 0 24 24"><path d="M7.4 7.4l9.2 9.2M16.6 7.4l-9.2 9.2"></path></svg>'
};

function setPointStyle(point, position, backgroundColor, color) {
	if (!point) return;
	point.style.color = color;
	/*背景色单独交给伪元素渲染，透明度统一由 CSS 控制*/
	point.style.backgroundColor = "transparent";
	point.style.setProperty("--sp-tip-bg", backgroundColor);
	/*错误提示用 alert/assertive，其余提示用 status/polite*/
	point.setAttribute("role", position === 0 ? "alert" : "status");
	point.setAttribute("aria-live", position === 0 ? "assertive" : "polite");
	var icon = point._spTipIcon || (point._spTipIcon = point.getElementsByTagName("i")[0]);
	if (!icon) return;
	var iconType = position === 0 ? "error" : position === 1 ? "wait" : position === 3 ? "success" : "info";
	icon.setAttribute("data-tip-icon", iconType);
	icon.setAttribute("aria-hidden", "true");
	if (icon._tipType !== iconType) {
		icon._tipType = iconType;
		icon.innerHTML = TIP_ICONS[iconType];
	}
}

/*是否处于移动端布局：按视口和挂载容器中较小的宽度判断，等于断点也算移动端*/
function isMobileLayout(arg, containerWidth, viewportSize) {
	var breakpoint = arg.mobileBreakpoint,
		viewport = viewportSize ? viewportSize[0] : (document.documentElement.clientWidth || window.innerWidth || 0),
		viewportHeight = viewportSize ? viewportSize[1] : (document.documentElement.clientHeight || window.innerHeight || 0),
		width;
	if (arg.mobile === false) return false;
	width = containerWidth > 0 && viewport > 0 ? Math.min(containerWidth, viewport) : (containerWidth || viewport);
	if (!(width > 0)) return false;
	if (width <= breakpoint) return true;
	/*手机/平板横屏时宽度会超过断点，但桌面布局的高度会超出视口；矮视口按移动端处理*/
	return viewportHeight > 0 && viewportHeight <= 520 && width <= 1024;
}

/*忙碌锁：保存截图和特效处理共用；任一任务进行中同时锁住工具栏和特效栏，全部结束后恢复*/
function syncBusyLocks(instance) {
	if (!instance) return;
	var locked = !!(instance._saving || instance._effectBusy),
		arg = instance.arg,
		dom = instance.dom,
		shearbar = arg && arg.Shearbar || dom && dom.Shearbar,
		effects = arg && arg.Effects;
	if (instance._busyLocked === locked) return;
	instance._busyLocked = locked;
	if (typeof instance.setToolbarDisabled === "function") instance.setToolbarDisabled(locked);
	if (shearbar) {
		if (locked) addClass(shearbar, "sp-toolbar-locked");
		else removeClass(shearbar, "sp-toolbar-locked");
	}
	if (effects) {
		if (locked) addClass(effects, "sp-effects-busy");
		else removeClass(effects, "sp-effects-busy");
	}
}

/*导入的 base64 DataURL 统一转成 Blob URL，避免大段 base64 常驻内存和 DOM*/
function dataUrlToObjectUrl(instance, source) {
	var HTML5 = instance && instance.HTML5,
		URLFun = HTML5 && HTML5.URL,
		blob, url;
	if (!URLFun || typeof URLFun.createObjectURL !== "function" || typeof HTML5.FormBlob !== "function") return false;
	try {
		blob = HTML5.FormBlob(source);
		url = blob ? URLFun.createObjectURL(blob) : false;
	} catch (error) {
		return false;
	}
	return url || false;
}

/*释放 base64 导入时创建的 Blob URL*/
function releaseImportBlob(instance) {
	var URLFun = instance && instance.HTML5 && instance.HTML5.URL;
	if (!(instance && instance._importBlobUrl)) return;
	if (URLFun && typeof URLFun.revokeObjectURL === "function") URLFun.revokeObjectURL(instance._importBlobUrl);
	instance._importBlobUrl = false;
}

/*单图遮罩几何：阴影直接画在截框内容区（sp-smallbox）上，位置随截框自动走；
  整句 box-shadow 由脚本写入，不依赖 CSS 变量，兼容老内核*/
function syncCropMaskGeometry(instance) {
	var arg = instance && instance.arg,
		form = arg && arg.form,
		style = form && form.style,
		dashRect = arg && arg.DashRect,
		dashRound = resolveRoundCrop(arg) ? 1 : 0,
		scopeW, scopeH, holeW, holeH, dashW, dashH, spread, color, shadow;
	if (!style || !arg || !arg.relat || !hasClass(arg.relat, "sp-crop-active")) return;
	scopeW = safeParseFloat(arg.scopeWidth) || 0;
	scopeH = safeParseFloat(arg.scopeHeight) || 0;
	/*阴影从截框边框盒向外扩散，窗口尺寸含 Border*/
	holeW = Math.max(1, safeParseFloat(instance.formAllW) || 1);
	holeH = Math.max(1, safeParseFloat(instance.formAllH) || 1);
	/*虚线矩形按截框实际尺寸同步：宽高各收 1px，1px 描边正好压在白边框上*/
	if (dashRect) {
		dashW = Math.max(1, holeW - 1);
		dashH = Math.max(1, holeH - 1);
		if (dashRect._spW !== dashW || dashRect._spH !== dashH || dashRect._spRound !== dashRound) {
			dashRect.setAttribute("width", dashW);
			dashRect.setAttribute("height", dashH);
			/*圆形截框：rect 圆角取宽高一半，路径变成正圆/椭圆，与白边框同形*/
			if (dashRound) {
				dashRect.setAttribute("rx", dashW / 2);
				dashRect.setAttribute("ry", dashH / 2);
			} else if (dashRect._spRound) {
				dashRect.removeAttribute("rx");
				dashRect.removeAttribute("ry");
			}
			dashRect._spW = dashW;
			dashRect._spH = dashH;
			dashRect._spRound = dashRound;
		}
	}
	/*矩形阴影按边中点计算扩散即可盖满截图区；
	  圆形阴影的边缘是圆/椭圆，四角比边中点远，按截框在截图区内任意位置都能盖住四角取最小扩散，
	  避免设圆后截图区角落露亮，同时不做无谓放大*/
	if (dashRound) {
		spread = Math.ceil(Math.sqrt(Math.pow(scopeW - holeW / 2, 2) + Math.pow(scopeH - holeH / 2, 2)) - Math.min(holeW, holeH) / 2) + 4;
	} else {
		spread = Math.max(scopeW - holeW, scopeH - holeH, 0) + 4;
	}
	spread = Math.max(spread, 0);
	color = arg._spMaskColor || (arg._spMaskColor = resolveMaskColor(arg));
	if (form._spMaskSpread !== spread || form._spMaskColor !== color) {
		shadow = "0 0 0 " + spread + "px " + color;
		style.webkitBoxShadow = shadow;
		style.boxShadow = shadow;
		form._spMaskSpread = spread;
		form._spMaskColor = color;
	}
}

/*把配置的背景色+透明度合成为阴影颜色；支持 #hex、rgb()/rgba()，
  其它写法（命名色等）用 canvas 归一化一次，不依赖页面节点*/
function resolveMaskColor(arg) {
	var opacity = arg.backgroundOpacity,
		color = arg.backgroundColor.replace(RE_TRIM, ""),
		canvas, context, m, parts, r, g, b, a;
	function rgba(red, green, blue, alpha) {
		return "rgba(" + red + "," + green + "," + blue + "," + Math.round(alpha * 1000) / 1000 + ")";
	}
	function fromHex(text) {
		var match = /^#([0-9a-f]{6})$/i.exec(text || ""),
			short;
		if (match) {
			return rgba(parseInt(match[1].slice(0, 2), 16), parseInt(match[1].slice(2, 4), 16), parseInt(match[1].slice(4, 6), 16), opacity);
		}
		match = /^#([0-9a-f]{3})$/i.exec(text || "");
		if (!match) return false;
		short = match[1];
		return rgba(parseInt(short[0] + short[0], 16), parseInt(short[1] + short[1], 16), parseInt(short[2] + short[2], 16), opacity);
	}
	function fromRgb(text) {
		var match = /^rgba?\(([^)]+)\)$/i.exec(text || ""),
			values;
		if (!match) return false;
		values = match[1].split(",");
		r = safeParseFloat(values[0]);
		g = safeParseFloat(values[1]);
		b = safeParseFloat(values[2]);
		a = values.length > 3 ? safeParseFloat(values[3]) : 1;
		if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return false;
		return rgba(r, g, b, (isFinite(a) ? a : 1) * opacity);
	}
	if ((m = fromHex(color))) return m;
	if ((m = fromRgb(color))) return m;
	/*命名色等写法：canvas 会归一化成 #rrggbb / rgba()，不向页面插入节点*/
	if (document.createElement) {
		canvas = document.createElement("canvas");
		if (canvas && canvas.getContext) {
			context = canvas.getContext("2d");
			if (context) {
				context.fillStyle = "#000";
				context.fillStyle = color;
				color = context.fillStyle;
				if ((m = fromHex(color))) return m;
				if ((m = fromRgb(color))) return m;
			}
		}
	}
	return "rgba(0,0,0," + opacity + ")";
}

/*单图遮罩开关：编辑时隐藏黑遮罩，把阴影直接加在截框内容区上；
  延后到首帧后再启用，避免部分浏览器不补画大阴影*/
function setCropMaskActive(instance, active) {
	var arg = instance && instance.arg,
		relat = arg && arg.relat,
		form = arg && arg.form;
	if (!relat) return;
	instance._cropMaskToken = (instance._cropMaskToken || 0) + 1;
	if (active) {
		var token = instance._cropMaskToken;
		var create = function() {
			if (token !== instance._cropMaskToken || instance._destroyed) return;
			instance._maskTimer = null;
			/*类名和阴影同帧写入：中间不产生没有遮罩的亮帧*/
			addClass(relat, "sp-crop-active");
			syncCropMaskGeometry(instance);
		};
		/*一次性延后到下一帧：等编辑器完成首帧绘制后再启用阴影，
		  否则部分浏览器不会补画大阴影。不是轮询定时器*/
		if (instance._maskTimer) clearTimeout(instance._maskTimer);
		instance._maskTimer = setTimeout(create, 50);
	} else {
		if (instance._maskTimer) {
			clearTimeout(instance._maskTimer);
			instance._maskTimer = null;
		}
		removeClass(relat, "sp-crop-active");
		/*清掉内联阴影和缓存，选图界面/换图都不会残留*/
		if (form && form.style) {
			form.style.webkitBoxShadow = form.style.boxShadow = "";
			form._spMaskSpread = form._spMaskColor = null;
		}
	}
}

/*相册布局：移动端宽度对齐截图区，不跟随外层容器拉满；
  高度固定为两排照片（标题 + 两行格子 + 间距 + 内边距），多出的图片内部滚动。
  桌面端保持 CSS 居中，这里只清空内联尺寸*/
function syncAlbumLayout(instance) {
	var arg = instance && instance.arg,
		dom = instance && instance.dom,
		album = dom && dom.photoalbum,
		list = dom && dom.albumList,
		title = dom && dom.albumTitle,
		scope = arg && arg.scope,
		widget = dom && dom.root && dom.root.parentNode,
		li = list && list.getElementsByTagName("li")[0],
		listStyle, scopeRect, widgetRect, width, gap, maxH;
	if (!album) return;
	album.style.width = "";
	album.style.left = "";
	album.style.right = "";
	album.style.maxHeight = "";
	if (list) list.style.maxHeight = "";
	if (!arg || album.style.display === "none") return;
	/*移动端：相册宽度对齐截图区*/
	if (arg.mobileUI && scope && widget) {
		scopeRect = scope.getBoundingClientRect();
		widgetRect = widget.getBoundingClientRect();
		if (scopeRect.width > 0 && widgetRect.width > 0) {
			width = Math.min(scopeRect.width, widgetRect.width);
			album.style.width = Math.round(width) + "px";
			album.style.left = Math.round(scopeRect.left - widgetRect.left) + "px";
			album.style.right = "auto";
		}
	}
	/*高度：只露出两排照片，剩余内容滚动*/
	if (!li || !(li.offsetHeight > 0)) return;
	listStyle = window.getComputedStyle(list);
	gap = safeParseFloat(listStyle.rowGap) || safeParseFloat(listStyle.gap) || 0;
	maxH = Math.ceil(li.offsetHeight * 2 + gap +
		(safeParseFloat(listStyle.paddingTop) || 0) +
		(safeParseFloat(listStyle.paddingBottom) || 0));
	list.style.maxHeight = maxH + "px";
	/*相册总高：标题 + 两排列表 + 上下边框*/
	album.style.maxHeight = Math.ceil((title ? title.offsetHeight : 46) + maxH + 2) + "px";
}

/*特效处理锁：处理期间特效栏和工具栏共用忙碌锁，处理完成/失败/重置后统一释放*/
function setEffectBusy(instance, busy) {
	var HTML5 = instance && instance.HTML5;
	if (HTML5) HTML5.lock = !!busy;
	if (instance) {
		instance._effectBusy = !!busy;
		syncBusyLocks(instance);
	}
}

/*特效栏当前是否真正显示；未显示时不占用移动端宽度，避免右侧留白。
  同一次布局 pass 内可由调用方传入已算好的结果，避免重复 getComputedStyle 强制样式计算*/
function effectsVisible(arg, visible) {
	if (visible !== undefined) return visible;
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
function syncMobileRowWidth(arg, widget, visible) {
	var width;
	if (!arg || !widget) return;
	if (!arg.mobileUI) {
		setMobileVar(widget, "--sp-mobile-row-width", null);
		return;
	}
	width = (effectsVisible(arg, visible) ? MOBILE_EFFECTS_WIDTH : 0) + (safeParseFloat(arg.scopeWidth) || 0);
	if (width > 0) setMobileVar(widget, "--sp-mobile-row-width", Math.round(width) + "px");
}

/*移动端选图区尺寸：宽度受 mobileScopeWidth、高度受 mobileEffectsHeight 限制*/
function syncMobileSelectSize(arg, widget) {
	if (!arg || !widget) return;
	var width = safeParseFloat(arg.mobileScopeWidth) || 0,
		height = safeParseFloat(arg.mobileEffectsHeight) || 0;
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
			chrome += (safeParseFloat(preview[i]) || 0) + 20;
		}
	} else if (arg.HTML5Effects !== false) {
		/*没有即时预览时，特效栏和截图区之间仍有 10px 间距和 2px 边框*/
		chrome += 8;
	}
	return chrome + 4;
}

/*支持 scopeWidth / scopeHeight 传百分比；scopeHeight 的百分比以 scopeWidth 为参照。
  chromeWidth 为特效栏 + 即时预览占位宽度：初始选图界面传 0，载图进入编辑界面后传实际占位*/
function resolveScopeSize(arg, containerWidth, viewportSize, chromeWidth) {
	var width = NaN,
		height = NaN,
		shrink = 0,
		limit,
		cachedWidth = containerWidth || 0;
	containerWidth = cachedWidth;
	if (typeof arg.scopeWidth === "string" && arg.scopeWidth.indexOf("%") > -1) {
		containerWidth = cachedWidth || getContainerWidth(arg.container);
		width = containerWidth * (safeParseFloat(arg.scopeWidth) || 0) / 100;
	} else if (arg.scopeWidth !== undefined && arg.scopeWidth !== null && arg.scopeWidth !== "") {
		width = safeParseFloat(arg.scopeWidth);
	}
	/*畸形或非正数尺寸回落到 defaults 里的默认值，避免 NaNpx 进入布局*/
	if (!isFinite(width) || width <= 0) width = window.ShearPhoto.defaults.scopeWidth;
	/*桌面端不超过可用编辑宽度，避免特效栏和预览把截图区挤到下一行*/
	if (!containerWidth) containerWidth = getContainerWidth(arg.container);
	if (!isMobileLayout(arg, containerWidth, viewportSize)) {
		limit = containerWidth - (chromeWidth === undefined ? pluginChromeWidth(arg) : chromeWidth);
		if (limit > 0 && limit < width) {
			shrink = limit / width;
			width = limit;
		}
	}
	arg.scopeWidth = Math.max(140, Math.round(width));
	if (typeof arg.scopeHeight === "string" && arg.scopeHeight.indexOf("%") > -1) {
		height = arg.scopeWidth * (safeParseFloat(arg.scopeHeight) || 0) / 100;
	} else if (arg.scopeHeight !== undefined && arg.scopeHeight !== null && arg.scopeHeight !== "") {
		height = safeParseFloat(arg.scopeHeight);
	}
	if (!isFinite(height) || height <= 0) height = window.ShearPhoto.defaults.scopeHeight;
	/*没有显式指定高度时，宽度被容器压缩后按原比例同步高度，避免默认正方形被拉长*/
	if (!arg._spHeightExplicit && shrink > 0) height *= shrink;
	arg.scopeHeight = Math.round(height);
}

/*小屏自适应：按挂载容器宽度收缩编辑区，保持宽高比例*/
function fitViewport(arg, containerWidth, visible, viewportSize) {
	var maxWidth, maxHeight, viewportHeight, viewportMaxHeight, ratio, i;
	containerWidth = containerWidth || getContainerWidth(arg.container);
	/*容器尚未布局（例如外层 flex 宽度为 0）时用视口宽度兜底，避免极窄视口被误判成桌面端*/
	if (!containerWidth) containerWidth = viewportSize ? viewportSize[0] : (document.documentElement.clientWidth || window.innerWidth || 0);
	/*容器隐藏或尚未布局时宽度为 0，不要按 1px 收缩；等容器显示后由 ResizeObserver 重新排版*/
	if (!containerWidth) return false;
	if (!isMobileLayout(arg, containerWidth, viewportSize)) return false;
	/*移动端截图效果面板固定在左侧，预留一列宽度，避免挤压溢出*/
	maxWidth = Math.max(1, containerWidth - (effectsVisible(arg, visible) ? MOBILE_EFFECTS_WIDTH : 0));
	if (arg.mobileScopeWidth > 0 && maxWidth > arg.mobileScopeWidth) {
		maxWidth = arg.mobileScopeWidth;
	}
	maxWidth = Math.round(maxWidth);
	/*移动端编辑区高度上限：和视口可用高度取更严格的一个，避免把工具栏顶出屏幕*/
	maxHeight = arg.mobileScopeHeight > 0 ? arg.mobileScopeHeight : 0;
	viewportHeight = viewportSize ? viewportSize[1] : (document.documentElement.clientHeight || window.innerHeight || 0);
	if (viewportHeight > 0) {
		viewportMaxHeight = Math.max(140, viewportHeight - 190);
		maxHeight = maxHeight > 0 ? Math.min(maxHeight, viewportMaxHeight) : viewportMaxHeight;
	}
	/*移动端始终按可用宽度铺满，避免右侧留白*/
	if (maxWidth !== arg.scopeWidth) {
		ratio = arg.scopeHeight / arg.scopeWidth;
		arg.scopeWidth = maxWidth;
		arg.scopeHeight = Math.max(1, Math.round(maxWidth * ratio));
	}
	if (maxHeight > 0 && arg.scopeHeight > maxHeight) {
		arg.scopeHeight = Math.round(maxHeight);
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

/*移动端参数为 "auto"（兼容旧写法 null 与未设置）时跟随全局配置*/
function followsGlobal(value) {
	return value === "auto" || value === null || typeof value === "undefined";
}

/*入口按钮配置：兼容 true/false、纯文案字符串和 { show, text }，统一返回 { show, text }。
  文案与显隐放在同一个参数里，不另外新增一堆文字参数*/
function normalizeEntryConfig(value, defaultText) {
	var config = { show: true, text: defaultText };
	if (typeof value === "string") {
		config.text = value;
	} else if (value && typeof value === "object") {
		config.show = value.show !== false;
		if (typeof value.text === "string") config.text = value.text;
	} else {
		config.show = value !== false;
	}
	return config;
}

/*相册配置：数组直接作为图片列表；也支持 { list, text, title, show }
  把弹窗标题、按钮文案、显隐和相册数据都放在 album 一个参数里*/
function normalizeAlbumConfig(value, defaultText, defaultTitle) {
	var config = { show: true, text: defaultText, title: defaultTitle, list: [] };
	if (Array.isArray(value)) {
		config.list = value;
	} else if (value && typeof value === "object") {
		config.show = value.show !== false;
		if (typeof value.text === "string") config.text = value.text;
		if (typeof value.title === "string") config.title = value.title;
		if (Array.isArray(value.list)) config.list = value.list;
	}
	return config;
}

/*相册列表转 li 结构；同时把点击时要用的原始配置按顺序收进 albumItems*/
function buildAlbumMarkup(album, albumItems) {
	var html = "",
		i, item, src, url;
	for (i = 0; i < album.length; i++) {
		item = album[i];
		if (!item) continue;
		/*src / url 原样使用：只去首尾空白，不拼接 relativeUrl*/
		src = albumAddress(item, "src");
		url = albumAddress(item, "url") || src;
		if (!src) continue;
		html += '<li><img data-src="' + escapeAttribute(src) + '" serveUrl="' + escapeAttribute(url) + '" loading="lazy" decoding="async" alt="" /></li>';
		/*记下原始配置：url 是函数 / thenable 时，点击再按需解析出真图地址*/
		albumItems.push(item);
	}
	return html;
}

/*相册项点击：字符串直接载入；url 是函数 / thenable 时按需解析后再载入*/
function bindAlbumItem(this_, li, item) {
	var target = item && item.url;
	li.onclick = function() {
		var serveUrl, pending;
		this_.dom.photoalbum.style.display = "none";
		/*url 是函数 / thenable：用到哪张才去取哪张的地址，解析完成再载入*/
		if (typeof target === "function" || (target && typeof target.then === "function")) {
			if (li._spAlbumBusy) return;
			li._spAlbumBusy = true;
			var fail = function() {
				li._spAlbumBusy = false;
				this_.SendUserMsg("相册图片载入失败", 2000, 0, TIP_COLORS.error, "#fff", false);
				this_.emitError("load", "ALBUM_LOAD_FAILED", "相册图片载入失败", "");
			};
			var ok = function(url) {
				if (typeof url !== "string" || url === "") {
					fail();
					return;
				}
				li._spAlbumBusy = false;
				this_.run(url);
			};
			this_.SendUserMsg("正在载入相册图片，请稍等……", 2000, 1, TIP_COLORS.wait, "#fff", false);
			try {
				pending = typeof target === "function" ? target() : target;
			} catch (error) {
				fail();
				return;
			}
			if (pending && typeof pending.then === "function") pending.then(ok, fail);
			else ok(pending);
			return;
		}
		serveUrl = li.getElementsByTagName("img")[0].getAttribute("serveUrl");
		this_.HTML5.ImagesType = this_.getImageType(serveUrl);
		/*base64 相册图由 run 统一转 Blob*/
		this_.run(serveUrl);
	};
}

/*把相册项按顺序绑到对应的 li；初始化与运行时导入共用*/
function bindAlbumItems(this_) {
	var lis = this_.dom.albumList.getElementsByTagName("li"),
		items = this_.arg.album,
		i;
	for (i = 0; i < lis.length; i++) bindAlbumItem(this_, lis[i], items[i]);
}

/*相册缩略图懒加载：打开相册或运行时导入后，把 data-src 赋给 src*/
function loadAlbumThumbs(instance) {
	var imgs = instance.dom.photoalbum.getElementsByTagName("img"),
		i, src;
	for (i = 0; i < imgs.length; i++) {
		if (imgs[i].getAttribute("src")) continue;
		src = imgs[i].getAttribute("data-src");
		if (src) imgs[i].src = src;
	}
}

/*相册打开中：补缩略图并重算布局与滚动条；关闭状态直接跳过*/
function refreshAlbumView(instance) {
	if (instance.dom.photoalbum.style.display === "none") return;
	loadAlbumThumbs(instance);
	syncAlbumLayout(instance);
	instance._updateAlbumScroll();
}

/*相册为空或显式关闭时隐藏入口，并按剩余入口重算面板高度*/
function syncAlbumEntry(instance) {
	var arg = instance.arg,
		selectBox = instance.dom.SelectBox,
		entries = selectBox.querySelectorAll(".sp-selectimage,.sp-photoloading,.sp-camerasimage"),
		count = 0, i, k;
	instance.dom.PhotoLoading.style.display = arg.album.length && arg.albumShow ? "" : "none";
	for (i = 0; i < entries.length; i++) {
		if (entries[i].style.display !== "none") count++;
	}
	for (k = 0; k <= entries.length; k++) removeClass(selectBox, "sp-select-count-" + k);
	addClass(selectBox, "sp-select-count-" + count);
	selectBox.style.display = count ? "" : "none";
}

/*当前断点是否允许拉伸截框：移动端优先 mobileAllowResize，"auto" 时跟随 allowResize*/
function resolveAllowResize(arg) {
	if (arg && arg.mobileUI && !followsGlobal(arg.mobileAllowResize)) {
		return arg.mobileAllowResize !== false;
	}
	return !arg || arg.allowResize !== false;
}

/*按当前断点同步 sp-no-resize 类，控制 8 个拉伸手柄显隐*/
function syncResizeHandleState(instance) {
	var arg = instance && instance.arg,
		form = arg && arg.form,
		box = form && form.parentNode;
	if (!box || typeof box.className !== "string") return;
	if (resolveAllowResize(arg)) removeClass(box, "sp-no-resize");
	else addClass(box, "sp-no-resize");
}

/*当前断点截框是否圆形：移动端优先 mobileRoundCrop，"auto" 时跟随 roundCrop*/
function resolveRoundCrop(arg) {
	if (arg && arg.mobileUI && !followsGlobal(arg.mobileRoundCrop)) {
		return arg.mobileRoundCrop !== false;
	}
	return !!(arg && arg.roundCrop);
}

/*当前断点预览是否圆形：移动端优先 mobilePreviewRound，"auto" 时跟随 previewRound*/
function resolvePreviewRound(arg) {
	if (arg && arg.mobileUI && !followsGlobal(arg.mobilePreviewRound)) {
		return arg.mobilePreviewRound !== false;
	}
	return !!(arg && arg.previewRound);
}

/*按当前断点同步预览容器的圆形类名，跨断点时预览形状跟着切换*/
function syncPreviewRoundState(instance) {
	var arg = instance && instance.arg,
		dom = instance && instance.preview && instance.preview.dom;
	if (!arg || !dom || typeof dom.className !== "string") return;
	dom.className = "sp-preview" + (resolvePreviewRound(arg) ? " sp-preview-round" : "");
}

/*按当前断点同步 sp-crop-round 类：截框变圆/椭圆，四角手柄隐藏，svg 形状跟着重算*/
function syncRoundCropState(instance) {
	var arg = instance && instance.arg,
		form = arg && arg.form,
		box = form && form.parentNode;
	if (!box || typeof box.className !== "string") return;
	if (resolveRoundCrop(arg)) addClass(box, "sp-crop-round");
	else removeClass(box, "sp-crop-round");
	syncCropMaskGeometry(instance);
}

/*把截框尺寸限制在图片和编辑区内，并尽量保持当前比例*/
function clampCropSize(w, h, boxW, boxH, imgW, imgH, ratio, min) {
	var maxW, maxH;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	maxW = Math.min(boxW, imgW);
	maxH = Math.min(boxH, imgH);
	if (!(maxW > 0) || !(maxH > 0)) return false;
	w = Math.max(1, safeParseFloat(w) || 1);
	h = Math.max(1, safeParseFloat(h) || 1);
	ratio = safeParseFloat(ratio) || 0;
	if (w > maxW) {
		w = maxW;
		h = ratio > 0 ? w / ratio : Math.min(h, maxH);
	}
	if (h > maxH) {
		h = maxH;
		w = ratio > 0 ? h * ratio : Math.min(w, maxW);
	}
	if (min > 0 && (w < min || h < min)) {
		if (w < min) {
			w = Math.min(min, maxW);
			h = ratio > 0 ? w / ratio : Math.max(h, Math.min(min, maxH));
		}
		if (h < min) {
			h = Math.min(min, maxH);
			w = ratio > 0 ? h * ratio : Math.max(w, Math.min(min, maxW));
		}
	}
	w = Math.max(1, Math.round(w));
	h = Math.max(1, Math.round(h));
	/*四舍五入后再次限制，避免超出图片或编辑区*/
	if (w > maxW) {
		w = Math.max(1, Math.floor(maxW));
		h = ratio > 0 ? Math.max(1, Math.round(w / ratio)) : Math.min(h, Math.floor(maxH));
	}
	if (h > maxH) {
		h = Math.max(1, Math.floor(maxH));
		w = ratio > 0 ? Math.max(1, Math.round(h * ratio)) : Math.min(w, Math.floor(maxW));
	}
	return [w, h];
}

/*极小视口下截框可能被压到 0，恢复到较大视口时按初始比例还原*/
function getCropRestoreSize(arg, currentW, currentH, boxW, boxH, imgW, imgH, min) {
	var ratio, preset;
	if (currentW >= min && currentH >= min) return false;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	/*图片或编辑区本身就小于最小截框时没有可恢复空间*/
	if (Math.min(boxW, imgW) < min || Math.min(boxH, imgH) < min) return false;
	ratio = arg && arg.proportional ? safeParseFloat(arg.proportional[0]) || 0 : 0;
	/*百分比预设按当前截图区宽度重新换算，恢复后不会回到旧视口的固定像素*/
	preset = resolveCropPreset(arg, boxW);
	return clampCropSize(preset[0], preset[1], boxW, boxH, imgW, imgH, ratio, min);
}

window.ShearPhoto = function() {
	this.transform = this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = false;
	this.pinchActive = false;
	this.pinchState = false;
	this.DivDownEVe = {};
	this._events = {};
	this._pointToken = 0;
	this._saving = false;
	this._saveToken = 0;
	this._effectBusy = false;
	this._busyLocked = false;
	this._loadToken = 0;
	this._lastError = false;
	this.uid = ++shearPhotoUID;
	/*随机后缀，避免与用户页面已有 id 冲突*/
	this.idPrefix = "shearphoto" + this.uid + "_" + Math.random().toString(36).slice(2, 7) + "_";
	this.transformFun();
	/*Selection 对象每个 window 唯一，构造时缓存；没有选区时不做清除操作，避免每帧 mousemove 空跑 API*/
	var selection = window.getSelection ? window.getSelection() : null;
	this.selectionempty = function() {
		if (selection && selection.rangeCount) selection.removeAllRanges();
	};
	this.MyAjax = new window.ShearPhoto.MyAjax();
	/*每个实例独占 HTML5 / preview，避免多实例共享状态*/
	this.HTML5 = shearClone(window.ShearPhoto.prototype.HTML5);
	this.HTML5.canvas = false;
	this.HTML5.Images = false;
	this.HTML5.ImagesType = "image/jpeg";
	this.HTML5.lock = false;
	this.HTML5.BOLBID = false;
	/*HTML5ZIP 压缩前的原图，截图生成 outputSizes 时使用，保存成功后释放*/
	this.HTML5.originalSource = false;
	this.HTML5.originalObjectUrl = false;
	this.HTML5.originalWidth = 0;
	this.HTML5.originalHeight = 0;
	/*刚从 zipImg 拿到压缩结果、等待 run 载入的标记，避免 run 把它当成换图清掉*/
	this.HTML5.originalPending = false;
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

/*插件默认参数：只放可选参数；container、relativeUrl 必填，不在这里兜底；uploadUrl 保存时必填*/
window.ShearPhoto.defaults = {
	/*是否允许拖动 8 个手柄拉伸截框；false 时隐藏手柄，只保留整体拖动*/
	allowResize: true,
	/*移动端是否允许拉伸截框；默认 false 禁止拉伸，显式 true 开启，"auto" 跟随全局 allowResize*/
	mobileAllowResize: false,
	/*移动端是否启用双指缩放截框；默认开启*/
	mobilePinch: true,
	/*截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，比例非 1:1 时为椭圆*/
	roundCrop: false,
	/*移动端截框是否圆形；默认 "auto" 跟随 roundCrop，显式 true/false 时移动端优先*/
	mobileRoundCrop: "auto",
	/*导入图片成功后是否显示“可以拖动或拉伸蓝边框进行截图”提示*/
	loadTip: true,
	traverse: true,
	translate3d: false,
	/*移动端自适应：默认开启，按容器宽度收缩编辑区*/
	mobile: true,
	mobileBreakpoint: 760,
	/*移动端编辑区最大宽度，默认 0（不额外限制）；大于 0 时作为宽度上限*/
	mobileScopeWidth: 0,
	/*移动端编辑区最大高度，默认 0（只受视口高度限制）；大于 0 时取更严格的一个*/
	mobileScopeHeight: 0,
	/*移动端截图效果栏最大高度，默认 500；0 表示与编辑区等高*/
	mobileEffectsHeight: 500,
	/*移动端是否显示即时预览，默认隐藏*/
	mobilePreview: false,
	HTML5Quality: 1,
	HTML5FilesSize: 50,
	/*保存输出格式："auto" 跟随源格式；"jpg"/"png" 全部强制；也支持 {gif:"jpg", "*":"png"} 按源格式映射，"*" 表示其它未列出的格式*/
	saveImgType: "auto",
	/*允许导入的图片扩展名数组，如 ["jpg","png","heic"]；默认包含全部已支持类型，false 表示不做扩展名限制*/
	imageTypes: DEFAULT_UP_TYPES.slice(),
	/*排除的图片类型，从 imageTypes 中移除；如 ["gif"] 表示即使支持 GIF 也不允许导入*/
	excludeImageTypes: false,
	HTML5Effects: true,
	/*是否显示“选择照片”入口，默认开启*/
	selectImage: true,
	/*是否显示“拍摄照片”入口，默认开启；页面内摄像头需要 HTTPS 或 localhost*/
	camera: true,
	/*初始化时移除底部工具栏的“重新选择”“保存截图”节点，由外部界面接管操作*/
	hideSaveAndAgain: false,
	/*初始化时移除底部工具栏的左右旋转和缩放条节点，适合只保留外部缩放/旋转控制*/
	hideRotateAndZoom: false,
	/*载入前压缩大图：[最大边, 质量]；默认 [1200, 1]*/
	HTML5ZIP: [1200, 1],
	/*最大档基准：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸*/
	baseTier: "output",
	preview: [150],
	/*预览是否圆形显示；比例 1:1 时为正圆，其它比例显示为椭圆*/
	previewRound: false,
	/*移动端预览是否圆形；默认 "auto" 跟随 previewRound，显式 true/false 时移动端优先*/
	mobilePreviewRound: "auto",
	scopeWidth: 500,
	scopeHeight: 500,
	/*[宽高比, 截框初始宽, 截框初始高]；比例不为 0 时高度按宽度自动换算，第三项高度无效*/
	proportional: DEFAULT_PROPORTIONAL.slice(0),
	Min: 50,
	/*工作图最大尺寸：数字为最长边上限；"auto" 跟随截图区宽高*/
	Max: "auto",
	backgroundColor: "#000",
	backgroundOpacity: 0.7,
	Border: 0,
	BorderStyle: "solid",
	BorderColor: "#09F",
	/*相册数据；默认空值 false，需要时传入 [{src, url}] 或 { list, text, title, show }*/
	album: false,
	/*脱离后端：true 时截图只生成本地 Blob 地址，不发送 uploadUrl*/
	localSave: false,
	/*后端截图提交地址；localSave 为 false 时必填，不做自动拼接*/
	uploadUrl: "",
	/*额外提交参数；默认空值 false，需要时再设置对象*/
	extraParams: false,
	/*提交后端前的钩子：可修改提交参数，返回 false 取消本次提交*/
	beforeSubmit: false,
	/*载入图片后的钩子：返回新地址/Blob/File/Image 可替换图片，返回原图或空则继续*/
	afterLoad: false,
	/*载入或保存失败时的钩子：收到 { type, code, message, detail }*/
	onError: false,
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
				/*值没变时跳过 CSSOM 写入：拖动/拉伸每帧都会调用，避免无效样式失效*/
				this.setLT = function(dom, L, T) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						txt = "translate3d(" + L + "," + T + ",0)",
						str = domstyleTransform.replace(this.Reg, function(a) {
							RegTrue = false;
							return txt;
						}),
						next = RegTrue ? domstyleTransform + " " + txt : str;
					if (domstyleTransform !== next) domstyle[Transform] = next;
				};
				this.setL = function(dom, L) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						str = domstyleTransform.replace(this.Reg, function(a, b) {
							RegTrue = false;
							var T = b.split(",", 2)[1];
							return "translate3d(" + L + "," + T + ",0)";
						}),
						next = RegTrue ? domstyleTransform + " " + "translate3d(" + L + ",0,0)" : str;
					if (domstyleTransform !== next) domstyle[Transform] = next;
				};
				this.setT = function(dom, T) {
					var domstyle = dom.style,
						RegTrue = true,
						domstyleTransform = domstyle[Transform],
						str = domstyleTransform.replace(this.Reg, function(a, b) {
							RegTrue = false;
							var L = b.split(",", 2)[0];
							return "translate3d(" + L + "," + T + ",0)";
						}),
						next = RegTrue ? domstyleTransform + " " + "translate3d(0," + T + ",0)" : str;
					if (domstyleTransform !== next) domstyle[Transform] = next;
				};
			} else {
				this.getLT = function(dom) {
					var domstyle = dom.style;
					return [domstyle.left || 0, domstyle.top || 0];
				};
				this.setLT = function(dom, L, T) {
					var domstyle = dom.style;
					if (domstyle.left !== L) domstyle.left = L;
					if (domstyle.top !== T) domstyle.top = T;
				};
				this.setL = function(dom, L) {
					if (dom.style.left !== L) dom.style.left = L;
				};
				this.setT = function(dom, T) {
					if (dom.style.top !== T) dom.style.top = T;
				};
			}
		},
		URL: window.URL || window.webkitURL || window.mozURL || window.msURL || false,
		canvas: false,
		Images: false,
		ImagesType: "image/jpeg",
		/*旋转后直接按最终画布绘制裁剪区，避免先创建整图旋转画布再 getImageData/putImageData 的双份内存和拷贝*/
		HandleRotation: function(this_, MyR, SendArry, newcanvas, ctx, p, W, H, source, keepAlpha, baseW, baseH) {
			var ImgH = baseH || this_.ImgOHeight,
				ImgW = baseW || this_.ImgOWidth,
				drawW = Math.ceil(ImgW * p),
				drawH = Math.ceil(ImgH * p),
				imgRW, imgRH, pivotX, pivotY;
			switch (MyR) {
				case 90:
					imgRW = drawH;
					imgRH = drawW;
					pivotX = 0;
					pivotY = imgRH;
					break;

				case 180:
					imgRW = drawW;
					imgRH = drawH;
					pivotX = imgRW;
					pivotY = imgRH;
					break;

				case 270:
					imgRW = drawH;
					imgRH = drawW;
					pivotX = imgRW;
					pivotY = 0;
					break;

				default:
					return;
			}
			newcanvas.width = SendArry.IW = W;
			newcanvas.height = SendArry.IH = H;
			useHighQualitySmoothing(ctx);
			fillOpaqueBackground(ctx, W, H, keepAlpha);
			ctx.save();
			/*把旋转后的整图坐标映射到最终画布：裁剪原点先移到 (0,0)，再按原逻辑旋转绘制，画布自动裁掉不可见部分*/
			ctx.translate(-SendArry.X * p, -SendArry.Y * p);
			ctx.translate(pivotX, pivotY);
			ctx.rotate((360 - MyR) * Math.PI / 180);
			ctx.drawImage(source || this_.arg.ImgMain, 0, 0, ImgW, ImgH, 0, 0, drawW, drawH);
			ctx.restore();
		},
		zipImg: function(DataUrl, maxs, type, functions, error) {
			var Image64 = new Image(),
				originalDataUrl = DataUrl,
				this_ = this;
			Image64.onload = function() {
				var newcanvas = document.createElement("canvas"),
					ctx, width = this.width, height = this.height,
					quality = maxs ? maxs[1] : .85,
					sameType = !!originalDataUrl && originalDataUrl.indexOf("data:" + type + ";") === 0,
					noResize = !maxs || (width <= maxs[0] && height <= maxs[0]),
					originalInfo = false,
					done = function(value, original) {
						typeof functions === "function" && functions(value, original);
						/*释放画布位图，避免大图压缩后长时间占用内存*/
						newcanvas.width = newcanvas.height = 0;
						Image64 = null;
					},
					fromDataUrl = function() {
						var DATA64 = newcanvas.toDataURL(type, quality);
						if (this_.URL) {
							this_.BOLBID && this_.URL.revokeObjectURL(this_.BOLBID);
							this_.BOLBID = this_.URL.createObjectURL(this_.FormBlob(DATA64));
							done(this_.BOLBID, originalInfo);
						} else {
							done(DATA64, originalInfo);
						}
						DATA64 = null;
					};
				/*不缩放且保持原格式时直接使用原图；PNG 无损，quality 不影响结果*/
				if (sameType && (maxs === false || (noResize && (quality === 1 || type === "image/png")))) {
					newcanvas.width = newcanvas.height = 0;
					Image64 = null;
					/*预览图就是原图，不需要额外保留副本*/
					typeof functions === "function" && functions(originalDataUrl, false);
					originalDataUrl = null;
					return;
				}
				/*压缩前记录原图信息，由调用方在确认使用本次结果后再保存，避免并发选择的旧结果覆盖新图*/
				originalInfo = {
					source: originalDataUrl,
					width: width,
					height: height
				};
				originalDataUrl = null;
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
				/*极端宽高比缩放后可能取整成 0，画布最小保留 1px*/
				width = Math.max(1, width);
				height = Math.max(1, height);
				newcanvas.width = width;
				newcanvas.height = height;
				ctx = newcanvas.getContext("2d");
				/*PNG / WebP 缩放后仍要保留透明；JPEG 不支持 alpha，需先铺白*/
				fillOpaqueBackground(ctx, width, height, outputKeepsAlpha(type));
				ctx.drawImage(Image64, 0, 0, this.width, this.height, 0, 0, width, height);
				/*优先用 toBlob，避免 toDataURL 生成大段 base64 字符串；不支持时回退*/
				if (this_.URL && newcanvas.toBlob) {
					newcanvas.toBlob(function(blob) {
						if (!blob) return fromDataUrl();
						this_.BOLBID && this_.URL.revokeObjectURL(this_.BOLBID);
						this_.BOLBID = this_.URL.createObjectURL(blob);
						done(this_.BOLBID, originalInfo);
					}, type, quality);
				} else {
					fromDataUrl();
				}
			};
			Image64.onerror = function() {
				/*浏览器无法解码该格式（例如旧版本不支持 AVIF / JXL），交给调用方提示*/
				Image64 = null;
				DataUrl = null;
				originalDataUrl = null;
				typeof error === "function" && error();
			};
			Image64.src = DataUrl;
			DataUrl = null;
		},
		CtxDrawImage: function(ctx, SendArry, newcanvas, this_, source, keepAlpha, outputMax, baseW, baseH) {
			var MyR = SendArry.R,
				arg = this_.arg,
				sourceNode = source || arg.ImgMain,
				/*原图输出时传入原图宽高；未传时沿用预览图尺寸*/
				sourceW = safeParseFloat(baseW) || this_.ImgOWidth,
				sourceH = safeParseFloat(baseH) || this_.ImgOHeight,
				limitW = 0,
				limitH = 0,
				limit = safeParseFloat(outputMax) || 0,
				W,
				WW,
				H,
				cropW,
				cropH,
				aligned,
				scale,
				p;
			/*单张输出的宽高上限；0 表示不限制*/
			if (limit > 0) {
				limitW = limit;
				limitH = limit;
			}
			if (limitW || limitH) {
				W = SendArry.IW;
				WW = W;
				H = SendArry.IH;
				scale = Math.min(1, limitW ? limitW / W : 1, limitH ? limitH / H : 1);
				if (scale < 1) {
					W = Math.max(1, Math.min(limitW || W, Math.round(W * scale)));
					H = Math.max(1, Math.min(limitH || H, Math.round(H * scale)));
				}
				/*按 proportional 对齐输出宽高，避免 1:1 输出 100x99*/
				aligned = alignOutputSize(W, H, limit, SendArry.P);
				W = aligned[0];
				H = aligned[1];
				p = W / WW;
				if (MyR === 0) {
					cropW = SendArry.IW;
					cropH = SendArry.IH;
					newcanvas.width = SendArry.IW = W;
					newcanvas.height = SendArry.IH = H;
					useHighQualitySmoothing(ctx);
					fillOpaqueBackground(ctx, W, H, keepAlpha);
					/*只绘制裁剪区，避免把裁剪框右侧/下方的整块图也交给画布裁剪*/
					ctx.drawImage(sourceNode, SendArry.X, SendArry.Y, cropW, cropH, 0, 0, W, H);
				} else {
					this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, p, W, H, sourceNode, keepAlpha, sourceW, sourceH);
				}
			} else {
				aligned = alignOutputSize(SendArry.IW, SendArry.IH, 0, SendArry.P);
				W = aligned[0];
				H = aligned[1];
				if (MyR === 0) {
					cropW = SendArry.IW;
					cropH = SendArry.IH;
					newcanvas.width = SendArry.IW = W;
					newcanvas.height = SendArry.IH = H;
					useHighQualitySmoothing(ctx);
					fillOpaqueBackground(ctx, W, H, keepAlpha);
					ctx.drawImage(sourceNode, SendArry.X, SendArry.Y, cropW, cropH, 0, 0, W, H);
				} else {
					this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, 1, W, H, sourceNode, keepAlpha, sourceW, sourceH);
				}
			}
		},
		lock: false,
		SetSrc: function(newsrc, ImgMain, domimg) {
			ImgMain.src = newsrc;
			for (var i = 0; i < domimg[1]; i++) {
				domimg[0][i].src = newsrc;
			}
			newsrc = null;
		},
		BOLBID: false,
		/*HTML5ZIP 压缩前的原图信息，仅用于截图输出基准*/
		originalSource: false,
		originalObjectUrl: false,
		originalWidth: 0,
		originalHeight: 0,
		originalPending: false,
		Aclick: false,
		artwork: false,
		/*当前特效名；不依赖 DOM，关闭特效面板后外部接口也能驱动保存时重新应用*/
		_effectName: "",
		EffectsReturn: function() {
			this.Aclick && (this.Aclick.className = "");
			this.Aclick = this.artwork;
			this._effectName = "";
			this.artwork && (this.artwork.className = "Aclick");
		},
		/*把特效应用到指定图片/画布；优先 Worker，失败回退主线程*/
		runImageEffect: function(name, source, type, quality, relativeUrl, success, fail) {
			var finished = false,
				worker = window.ShearPhoto.effectWorker,
				task = null;

			function ok(result) {
				if (finished) return;
				finished = true;
				success(result);
			}

			function bad(error) {
				if (finished) return;
				finished = true;
				fail(error || new Error("特效处理失败"));
			}

			function main() {
				try {
					var psLib = window.ShearPhoto.psLib,
						AP, result;
					if (typeof psLib !== "function") throw new Error("特效引擎加载失败");
					AP = psLib(source);
					result = name === "原图" ? AP : AP.ps(name);
					ok(result.save(false, type));
				} catch (error) {
					bad(error);
				}
			}

			function fallback() {
				var loader = window.ShearPhoto.loadEffects,
					ready = loader ? loader(relativeUrl) : null;
				if (typeof Promise !== "function" || !ready || typeof ready.then !== "function") {
					setTimeout(main, 0);
					return;
				}
				ready.then(function() {
					return new Promise(function(resolve) {
						setTimeout(resolve, 0);
					});
				}).then(main, bad);
			}

			if (typeof Promise === "function" && worker && worker.supported()) {
				try {
					task = worker.apply(source, name, type, quality, relativeUrl);
				} catch (error) {
					task = null;
				}
			}
			if (task && typeof task.then === "function") {
				task.then(function(blob) {
					ok(blob);
				}, function(error) {
					if (error && error.code === "EFFECT_TIMEOUT") {
						bad(error);
						return;
					}
					fallback();
				}).then(null, bad);
			} else {
				fallback();
			}
		},
		Effects: function(StrEvent, HTML5) {
			var ImgMain = this.arg.ImgMain,
				preview = this.preview,
				this_ = this;
			return function() {
				if (HTML5.lock) return;
				if (this_._saving) {
					this_.pointhandle(1500, 1, "正在保存，请稍等...", 1, TIP_COLORS.wait, "#fff");
					return;
				}
				if (HTML5.Aclick === this) {
					this_.pointhandle(1500, 1, "已经是" + StrEvent + "效果", 3, TIP_COLORS.success, "#fff");
					return;
				}
				var effectNode = this,
					cache = HTML5.effectCache || (HTML5.effectCache = {}),
					cached = cache[StrEvent],
					effectToken = HTML5.effectToken,
					relativeUrl = this_.arg && this_.arg.relativeUrl,
					previousAclick = HTML5.Aclick,
					previousEffectName = HTML5._effectName || "";
				setEffectBusy(this_, true);
				HTML5.Aclick && (HTML5.Aclick.className = "");
				HTML5.Aclick = effectNode;
				effectNode.className = "Aclick";
				/*记录当前特效名，保存时据此在原图裁剪结果上重新应用*/
				HTML5._effectName = StrEvent === "原图" ? "" : StrEvent;

				/*特效失败时恢复上一个高亮项，保证同一个效果可以再次点击重试*/
				function restoreActive() {
					if (HTML5.Aclick !== effectNode) return;
					effectNode.className = "";
					HTML5.Aclick = previousAclick || HTML5.artwork || false;
					HTML5._effectName = previousEffectName;
					HTML5.Aclick && (HTML5.Aclick.className = "Aclick");
				}

				/*GIF 特效：逐帧处理后重新编码预览动图，原图仍保留给保存*/
				if (this_._gifSource || this_._gifRemoteUrl) {
					if (StrEvent === "原图") {
						releaseGifEffect(this_);
						var originalUrl = ensureGifUrl(this_);
						if (!originalUrl) {
							restoreActive();
							setEffectBusy(this_, false);
							this_.pointhandle(3000, 1, "GIF 原图已释放，请重新选择", 0, TIP_COLORS.error, "#fff");
							return;
						}
						HTML5.SetSrc(originalUrl, ImgMain, preview.domimg);
						HTML5.BOLBID = originalUrl;
						this_.runImgUrl = [originalUrl, null, true];
						setEffectBusy(this_, false);
						this_.pointhandle(1500, 1, "已恢复原图", 3, TIP_COLORS.success, "#fff");
						return;
					}
					if (this_._gifEffectName === StrEvent && this_._gifEffectUrl) {
						HTML5.SetSrc(this_._gifEffectUrl, ImgMain, preview.domimg);
						this_.runImgUrl = [this_._gifEffectUrl, null, true];
						setEffectBusy(this_, false);
						this_.pointhandle(1500, 1, StrEvent + "效果已应用", 3, TIP_COLORS.success, "#fff");
						return;
					}
					var gifToken = this_._gifEffectToken = (this_._gifEffectToken || 0) + 1;
					this_.pointhandle(0, 1, "正在应用" + StrEvent + "效果…", 1, TIP_COLORS.wait, "#fff");
					createGifEffectPreview(this_, StrEvent, gifToken, function(result) {
						if (this_._destroyed || gifToken !== this_._gifEffectToken) {
							releaseGifFrameList(result.frames);
							if (result.url) window.URL.revokeObjectURL(result.url);
							return;
						}
						if (this_._gifEffectUrl) window.URL.revokeObjectURL(this_._gifEffectUrl);
						releaseGifFrameList(this_._gifEffectFrames);
						this_._gifEffectUrl = result.url;
						this_._gifEffectFrames = result.frames;
						this_._gifEffectMeta = result.meta;
						this_._gifEffectName = StrEvent;
						HTML5.SetSrc(result.url, ImgMain, preview.domimg);
						this_.runImgUrl = [result.url, null, true];
						setEffectBusy(this_, false);
						this_.pointhandle(1500, 1, StrEvent + "效果已应用", 3, TIP_COLORS.success, "#fff");
					}, function(error) {
						if (this_._destroyed || gifToken !== this_._gifEffectToken) return;
						restoreActive();
						setEffectBusy(this_, false);
						this_.pointhandle(3000, 1, error && error.message ? error.message : "GIF 特效处理失败", 0, TIP_COLORS.error, "#fff");
					});
					return;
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
						setEffectBusy(this_, false);
						this_.pointhandle(3000, 1, "当前浏览器不支持该特效", 0, TIP_COLORS.error, "#fff");
						return;
					}
					HTML5.SetSrc(url, ImgMain, domimg);
					this_.runImgUrl = [url, null, true];
					this_.pointhandle(1500, 1, StrEvent + "效果已应用", 3, TIP_COLORS.success, "#fff");
					setEffectBusy(this_, false);
				}

				if (cached) {
					apply(cached);
					return;
				}

				var sourceImage = HTML5.Images;
				this_.pointhandle(0, 1, "正在应用" + StrEvent + "效果…", 1, TIP_COLORS.wait, "#fff", function() {
					/*提示动画播放期间用户可能已经换图、重新选择或销毁实例，此时不再启动特效任务*/
					if (this_._destroyed || effectToken !== HTML5.effectToken) return;
					/*优先把像素处理放到 Worker，失败时回退主线程；用 then 链代替 async/await，保证旧手机也能解析*/
					var worker = window.ShearPhoto.effectWorker,
						workerTask = false,
						task = null,
						fail = function(error) {
							if (this_._destroyed || effectToken !== HTML5.effectToken) return;
							restoreActive();
							setEffectBusy(this_, false);
							this_.pointhandle(3000, 1, error && error.code === "EFFECT_TIMEOUT" ? "特效处理超时，请重试" : "特效加载失败", 0, TIP_COLORS.error, "#fff");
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
		IfHTML5: function(transform, H5True) {
			try {
				new Blob(["1"], {
					type: "text/plain"
				});
			} catch (e) {
				H5True = false;
			}
			transform && H5True && (this.canvas = true);
		},
		/*把当前 GIF 逐帧处理并重新编码；有特效时先整帧应用，再裁原生最大档并逐档缩放*/
		buildGif: function(SendArry, instance, limits, success, fail) {
			var this_ = this,
				sizes = limits && limits.length ? limits : [0],
				worker = window.ShearPhoto.effectWorker,
				rotation = ((Math.round(safeParseFloat(SendArry.R) || 0) % 360) + 360) % 360,
				meta = instance._gifMeta,
				previewW = instance.ImgOWidth || 0,
				coordScale, cropX, cropY, cropW, cropH, baseSize, tiers, i;

			/*主线程兜底：buildGifMain 是原型方法，必须通过 this_ 调用，不能当独立函数用*/
			function fallback() {
				this_.buildGifMain(this_, SendArry, instance, sizes, success, fail);
			}

			/*首选：Worker 内完成裁剪 + 分档缩放 + 编码，主线程零像素操作（不建 canvas、不 getImageData）。
			  档位尺寸在主线程用既有算法算好后下发，Worker 不再复制一份尺寸逻辑。*/
			if (!worker || !worker.supported()) {
				fallback();
				return;
			}

			function saveWithWorker() {
				if (!meta || !(meta.width > 0)) {
					fallback();
					return;
				}
				/*HTML5ZIP 压缩过预览图时，把裁剪框换算回原 GIF 像素空间*/
				coordScale = previewW > 0 ? meta.width / previewW : 1;
				cropX = Math.max(0, Math.round(SendArry.X * coordScale));
				cropY = Math.max(0, Math.round(SendArry.Y * coordScale));
				cropW = Math.max(1, Math.round(SendArry.IW * coordScale));
				cropH = Math.max(1, Math.round(SendArry.IH * coordScale));
				baseSize = getOutputSize(cropW, cropH, getBaseLimit(instance.arg, sizes), SendArry.P);
				tiers = [];
				for (i = 0; i < sizes.length; i++) {
					tiers.push(getOutputSize(baseSize.width, baseSize.height, sizes[i], SendArry.P));
				}
				readGifBuffer(instance, function(buffer) {
					worker.gifSave({
						relativeUrl: instance.arg.relativeUrl,
						sourceId: gifSourceId(instance),
						buffer: buffer,
						crop: { X: cropX, Y: cropY, IW: cropW, IH: cropH },
						rotation: rotation,
						tiers: tiers,
						name: instance._gifEffectName || "",
						maxColors: 255,
						limits: { maxFrames: GIF_SAVE_MAX_FRAMES, maxPixels: GIF_SAVE_MAX_PIXELS }
					}).then(function(res) {
						var outputs;
						/*成功回调内部抛错时也回退，避免 Promise 悬挂导致界面一直停在"正在保存"*/
						try {
							outputs = (res.outputs || []).map(function(item) {
								return {
									blob: new Blob([item.gif], { type: "image/gif" }),
									width: item.width,
									height: item.height,
									reused: false
								};
							});
							if (!outputs.length) throw new Error("GIF 输出为空");
						} catch (error) {
							fallback();
							return;
						}
						success(outputs);
					}, fallback);
				}, fallback);
			}

			/*只导入、没开过特效时还没有 meta：先用 Worker 解码一次拿尺寸（解码结果会被后续保存复用），
			  避免因为缺 meta 退回主线程同步解码造成保存卡顿*/
			if (meta && meta.width > 0) {
				saveWithWorker();
				return;
			}
			readGifBuffer(instance, function(buffer) {
				worker.gifDecode({
					relativeUrl: instance.arg.relativeUrl,
					sourceId: gifSourceId(instance),
					buffer: buffer,
					limits: { maxFrames: GIF_SAVE_MAX_FRAMES, maxPixels: GIF_SAVE_MAX_PIXELS }
				}).then(function(res) {
					meta = instance._gifMeta = res.meta || { width: res.width, height: res.height };
					saveWithWorker();
				}, fallback);
			}, fallback);
		},
		/*主线程兜底实现：保留原有逐帧裁剪/缩放路径*/
		buildGifMain: function(this_, SendArry, instance, sizes, success, fail) {
			function start(data) {
				var meta = data.meta || {},
					sourceFrames = data.frames,
					/*复用预览缓存时，缓存帧属于实例，不能在这里释放*/
					ownsSource = data.ownsFrames !== false,
					/*true 表示 sourceFrames 已经是整帧特效结果，不需要再应用*/
					effectBaked = !!data.effectBaked,
					effectName = instance._gifEffectName || "",
					/*基准档：output = 最大实际输出档（默认）；native = 原生尺寸*/
					baseLimit = getBaseLimit(instance.arg, sizes),
					baseFrames = [],
					/*原始 GIF 帧尺寸：HTML5ZIP 压缩后预览更小，裁剪坐标要映射回原图*/
					sourceW = meta.width || (sourceFrames[0] && sourceFrames[0].canvas.width) || 0,
					sourceH = meta.height || (sourceFrames[0] && sourceFrames[0].canvas.height) || 0,
					previewW = instance.ImgOWidth || 0,
					coordScale = sourceW > 0 && previewW > 0 ? sourceW / previewW : 1,
					cropW = SendArry.IW,
					cropH = SendArry.IH,
					cropSend = shearClone(SendArry),
					baseWidth = 0,
					baseHeight = 0,
					targetCanvas = null,
					targetCtx = null;

				/*预览图被 HTML5ZIP 压缩时，把裁剪框坐标换算到原 GIF 像素空间*/
				if (coordScale !== 1) {
					cropW = Math.max(1, Math.round(SendArry.IW * coordScale));
					cropH = Math.max(1, Math.round(SendArry.IH * coordScale));
					cropSend.X = Math.round(SendArry.X * coordScale);
					cropSend.Y = Math.round(SendArry.Y * coordScale);
					cropSend.IW = cropW;
					cropSend.IH = cropH;
				}

				function cleanup() {
					releaseGifFrameList(baseFrames);
					baseFrames = [];
					if (ownsSource) releaseGifFrameList(sourceFrames);
					sourceFrames = [];
					releaseCanvas(targetCanvas);
					targetCanvas = targetCtx = null;
				}

				/*把一帧裁到基准档，结果放到 baseFrames，不修改原始帧*/
				function cropFrame(sourceCanvas, delay) {
					var baseCanvas;
					cropSend.IW = cropW;
					cropSend.IH = cropH;
					try {
						baseCanvas = cropBaseCanvas(this_, instance, cropSend, sourceCanvas, sourceW, sourceH, true, baseLimit);
					} catch (error) {
						cleanup();
						fail(error);
						return false;
					}
					if (!baseWidth) {
						baseWidth = baseCanvas.width;
						baseHeight = baseCanvas.height;
						if (!(baseWidth > 0 && baseHeight > 0)) {
							releaseCanvas(baseCanvas);
							cleanup();
							fail(new Error("GIF 输出尺寸无效"));
							return false;
						}
					}
					baseFrames.push({
						canvas: baseCanvas,
						delay: delay
					});
					return true;
				}

				/*逐帧准备基准档：有特效且未缓存时，先对整帧应用特效，再裁基准档*/
				function prepareFrame(frameIndex) {
					while (frameIndex < sourceFrames.length) {
						var item = sourceFrames[frameIndex];
						if (!effectName || effectBaked) {
							if (!cropFrame(item.canvas, item.delay)) return;
							frameIndex++;
							continue;
						}
						renderEffectCanvas(item.canvas, effectName, "image/png", 1, instance.arg.relativeUrl, function(effectFrame) {
							if (!cropFrame(effectFrame, item.delay)) {
								releaseCanvas(effectFrame);
								return;
							}
							releaseCanvas(effectFrame);
							prepareFrame(frameIndex + 1);
						}, function(error) {
							cleanup();
							fail(error);
						});
						return;
					}
					encodeTiers();
				}

				/*逐档从基准档缩放并编码；复用逻辑由 runOutputLimits 处理*/
				function encodeTiers() {
					runOutputLimits(sizes, baseWidth, baseHeight, SendArry.P, function(target, done) {
						var limit = target.limit,
							width = target.width,
							height = target.height;

						function buildOut() {
							var out = [],
								frameIndex = 0,
								item, send;
							while (frameIndex < baseFrames.length) {
								item = baseFrames[frameIndex];
								/*目标与基准档一致时直接取像素，省掉一次整帧拷贝*/
								if (width === baseWidth && height === baseHeight) {
									out.push({
										data: item.canvas.getContext("2d").getImageData(0, 0, width, height).data,
										delay: item.delay
									});
									frameIndex++;
									continue;
								}
								if (!targetCanvas) {
									targetCanvas = document.createElement("canvas");
									targetCtx = targetCanvas.getContext("2d");
								}
								send = { X: 0, Y: 0, IW: baseWidth, IH: baseHeight, R: 0, P: SendArry.P };
								this_.CtxDrawImage(targetCtx, send, targetCanvas, instance, item.canvas, true, limit, baseWidth, baseHeight);
								out.push({
									data: targetCtx.getImageData(0, 0, width, height).data,
									delay: item.delay
								});
								frameIndex++;
							}
							return out;
						}

						function releaseTarget() {
							releaseCanvas(targetCanvas);
							targetCanvas = targetCtx = null;
						}

						function failEncode(error) {
							releaseTarget();
							cleanup();
							fail(error);
						}

						function finishEncode(buffer) {
							releaseTarget();
							done({
								blob: new Blob([buffer], { type: "image/gif" }),
								width: width,
								height: height,
								reused: false
							});
						}

						/*主线程兜底：必须先加载 modern-gif，解码改走 Worker 后主线程不再自动加载*/
						function encodeOnMain(out) {
							loadGifLibrary(instance.arg.relativeUrl, function() {
								try {
									window.modernGif.encode({
										width: width,
										height: height,
										frames: out,
										looped: meta.looped !== false,
										loopCount: meta.loopCount || 0,
										/*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
										maxColors: 255
									}).then(finishEncode, failEncode);
								} catch (error) {
									failEncode(error);
								}
							}, failEncode);
						}

						function encodeWithWorker() {
							var out = buildOut(),
								buffers = out.map(function(f) { return f.data.buffer; });
							window.ShearPhoto.effectWorker.gifEncode({
								relativeUrl: instance.arg.relativeUrl,
								width: width,
								height: height,
								looped: meta.looped !== false,
								loopCount: meta.loopCount || 0,
								maxColors: 255,
								frames: out.map(function(f) { return { buffer: f.data.buffer, delay: f.delay }; })
							}, buffers).then(function(res) {
								finishEncode(res.gif);
							}, function(error) {
								if (error && (error.limit || error.code === "EFFECT_TIMEOUT")) {
									failEncode(error);
									return;
								}
								/*Worker 编码失败：buffer 已转移，重新读回像素再走主线程兜底*/
								try {
									encodeOnMain(buildOut());
								} catch (mainError) {
									failEncode(mainError);
								}
							});
						}

						/*首选：基准帧位图转移给 Worker，主线程不做任何 getImageData 读回*/
						function encodeWithBitmaps() {
							if (typeof createImageBitmap !== "function") {
								encodeWithWorker();
								return;
							}
							Promise.all(baseFrames.map(function(f) {
								return createImageBitmap(f.canvas);
							})).then(function(bitmaps) {
								return window.ShearPhoto.effectWorker.gifEncodeBitmaps({
									relativeUrl: instance.arg.relativeUrl,
									width: width,
									height: height,
									baseWidth: baseWidth,
									baseHeight: baseHeight,
									looped: meta.looped !== false,
									loopCount: meta.loopCount || 0,
									maxColors: 255,
									frames: bitmaps.map(function(b, i) {
										return { bitmap: b, delay: baseFrames[i].delay };
									})
								}, bitmaps);
							}).then(function(res) {
								finishEncode(res.gif);
							}, function(error) {
								if (error && (error.limit || error.code === "EFFECT_TIMEOUT")) {
									failEncode(error);
									return;
								}
								/*位图已转移，重新读回像素走主线程兜底*/
								try {
									encodeOnMain(buildOut());
								} catch (mainError) {
									failEncode(mainError);
								}
							});
						}

						try {
							var gifWorker = window.ShearPhoto.effectWorker;
							if (gifWorker && gifWorker.supported()) {
								encodeWithBitmaps();
								return;
							}
							encodeOnMain(buildOut());
						} catch (error) {
							failEncode(error);
						}
					}, function(results) {
						cleanup();
						success(results);
					});
				}

				prepareFrame(0);
			}

			/*特效预览已缓存整帧特效结果时直接复用，避免保存时重复计算*/
			if (instance._gifEffectName && instance._gifEffectFrames && instance._gifEffectFrames.length) {
				start({
					meta: instance._gifEffectMeta,
					frames: instance._gifEffectFrames,
					ownsFrames: false,
					effectBaked: true
				});
				return;
			}
			/*始终重新读取原 GIF 帧：有特效时先把整帧加上特效，再裁原生最大档*/
			readGifFrameList(instance, start, fail, {
				maxFrames: GIF_SAVE_MAX_FRAMES,
				maxPixels: GIF_SAVE_MAX_PIXELS
			});
		},
		/*按当前截图参数生成单张裁剪图 Blob，供 beforeSubmit 或兜底使用*/
		CanvasBlob: function(SendArry, this_, outputMax) {
			var newcanvas = document.createElement("canvas"),
				ctx, blob;
			ctx = newcanvas.getContext("2d");
			this.CtxDrawImage(ctx, SendArry, newcanvas, this_, null, outputAlphaEnabled(this), outputMax);
			blob = this.FormBlob(newcanvas.toDataURL(this.ImagesType, this_.arg.HTML5Quality));
			ctx.clearRect(0, 0, newcanvas.width, newcanvas.height);
			newcanvas.width = newcanvas.height = 0;
			return blob;
		},
		/*按 outputSizes 顺序生成静态图；后续上限能装下前一张时直接复用，不重复绘制和编码*/
		buildStatic: function(SendArry, this_, limits, success, fail) {
			var html5 = this,
				/*双图模式先把特效作用在整张原图上，再裁基准档；单图模式直接使用预览图*/
				hasOriginal = !!(html5.originalSource && html5.originalWidth > 0 && html5.originalHeight > 0),
				effectName = hasOriginal ? (html5._effectName || "") : "",
				/*PNG / WebP 输出保留透明，JPEG 才铺白底*/
				keepAlpha = outputAlphaEnabled(html5),
				/*基准档：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸*/
				baseLimit = getBaseLimit(this_.arg, limits);

			/*从指定源逐档生成输出 Blob；makeSend 提供该档裁剪参数，复用逻辑由 runOutputLimits 处理*/
			function buildOutputBlobs(source, baseW, baseH, makeSend, ownsSource, sourceW, sourceH) {
				/*sourceW / sourceH 用于旋转换算；未传时按 base 尺寸处理*/
				var drawSourceW = typeof sourceW === "number" ? sourceW : baseW,
					drawSourceH = typeof sourceH === "number" ? sourceH : baseH,
					/*同一时间只有一张图在编码，画布可以反复复用，减少创建和回收*/
					canvas = null,
					ctx = null;

				function release() {
					if (canvas) {
						releaseCanvas(canvas);
						canvas = ctx = null;
					}
					if (ownsSource && source) {
						releaseCanvas(source);
						source = null;
					}
				}

				runOutputLimits(limits, baseW, baseH, SendArry.P, function(target, done) {
					var limit = target.limit;
					if (!canvas) {
						canvas = document.createElement("canvas");
						ctx = canvas.getContext("2d");
					}
					try {
						html5.CtxDrawImage(ctx, makeSend(limit), canvas, this_, source, keepAlpha, limit, drawSourceW, drawSourceH);
					} catch (error) {
						release();
						fail(error);
						return;
					}
					encodeCanvasBlob(html5, this_, canvas, function(blob, width, height) {
						done({
							blob: blob,
							width: width,
							height: height,
							reused: false
						});
					}, function(error) {
						release();
						fail(error);
					});
				}, function(outputs) {
					release();
					success(outputs);
				});
			}

			/*从任意源裁出基准档，再逐档缩放；source 为 null 时使用当前预览图*/
			function buildFromSource(source, sourceW, sourceH, send, ownsSource, baseLimit) {
				var baseCanvas,
					baseW,
					baseH;

				function releaseSource() {
					if (ownsSource && source) {
						releaseCanvas(source);
						source = null;
					}
				}

				try {
					/*baseLimit = 0：按裁剪区原生像素输出；否则按最大输出上限缩放*/
					baseCanvas = cropBaseCanvas(html5, this_, send, source, sourceW, sourceH, keepAlpha, baseLimit);
				} catch (error) {
					releaseSource();
					fail(error);
					return;
				}
				baseW = baseCanvas.width;
				baseH = baseCanvas.height;
				if (!(baseW > 0 && baseH > 0)) {
					releaseCanvas(baseCanvas);
					releaseSource();
					fail(new Error("图片生成失败"));
					return;
				}
				/*基准档已经处理过旋转，后续只按上限缩放；每档都给一份新参数*/
				buildOutputBlobs(baseCanvas, baseW, baseH, function() {
					return {
						X: 0,
						Y: 0,
						IW: baseW,
						IH: baseH,
						R: 0,
						P: SendArry.P
					};
				}, true);
				releaseSource();
			}

			if (!hasOriginal) {
				/*单图模式：预览图就是原图（可能已带特效），直接取原生最大档再缩放*/
				buildFromSource(null, 0, 0, SendArry, false, baseLimit);
				return;
			}
			/*把裁剪坐标从压缩预览图映射到原图像素空间*/
			var image = new Image();
			image.onload = function() {
				var width = image.naturalWidth || image.width,
					height = image.naturalHeight || image.height,
					scale, drawSend;
				if (!(width > 0 && height > 0)) {
					buildFromSource(null, 0, 0, SendArry, false, baseLimit);
					return;
				}
				/*压缩只等比缩小，按预览图宽度换算一个统一比例即可，避免旋转时横纵轴错位*/
				scale = width / (this_.ImgOWidth || SendArry.IW);
				drawSend = shearClone(SendArry);
				drawSend.X = Math.round(SendArry.X * scale);
				drawSend.Y = Math.round(SendArry.Y * scale);
				drawSend.IW = Math.max(1, Math.round(SendArry.IW * scale));
				drawSend.IH = Math.max(1, Math.round(SendArry.IH * scale));
				/*有特效时先把特效应用到整张原图，再裁基准档*/
				if (effectName) {
					renderEffectOnImage(image, width, height, effectName, html5.ImagesType, this_.arg.HTML5Quality, this_.arg.relativeUrl, function(effectCanvas) {
						buildFromSource(effectCanvas, width, height, drawSend, true, baseLimit);
					}, fail);
					return;
				}
				buildFromSource(image, width, height, drawSend, false, baseLimit);
			};
			image.onerror = function() {
				/*原图解码失败时回退预览图；预览图可能已经带效果，不能再次应用特效*/
				buildFromSource(null, 0, 0, SendArry, false, baseLimit);
			};
			image.src = html5.originalSource;
		},
		CanvasImg: function(SendArry, postArgs, this_, blobs) {
			/*旧截图字段即使出现在参数里也过滤掉，不再提交给后端*/
			var builtin = {
					ShearPhotoIW: 1,
					ShearPhotoIH: 1,
					ShearPhotoFW: 1,
					ShearPhotoFH: 1,
					ShearPhotoP: 1,
					upImg: 1
				},
				isObject = Object.prototype.toString.call(postArgs) === "[object Object]",
				list = Object.prototype.toString.call(blobs) === "[object Array]" ? blobs : (blobs ? [blobs] : []),
				key,
				i,
				ext;
			if (!list.length) {
				list = [this.CanvasBlob(SendArry, this_, 0)];
			}
			var readerForm = new FormData();
			if (isObject) {
				for (key in postArgs) {
					if (Object.prototype.hasOwnProperty.call(postArgs, key) && !builtin[key]) {
						readerForm.append(key, postArgs[key]);
					}
				}
			}
			/*单张沿用 upImg；多张使用 upImg[]，顺序与 outputSizes 一致*/
			key = list.length > 1 ? "upImg[]" : "upImg";
			for (i = 0; i < list.length; i++) {
				ext = getExtensionByType(list[i] && list[i].type) || "jpg";
				readerForm.append(key, list[i], "shearphoto_" + (i + 1) + "." + ext);
			}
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
				return [H, W];
			};
			return function(ImgMain, rotate) {
				var slate = consts * Math.round((this_.ImgWidth - this_.ImgHeight) * .5),
					str = "translate(" + slate + "px," + slate + "px)";
				ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, str);
				return slate;
			};
			setPreviewWH(this_, this_.ImgHeight, this_.ImgWidth);
		} else {
			setPreviewWH(this_, this_.ImgWidth, this_.ImgHeight);
			this.ImgRotateFun = function(W, H) {
				return [W, H];
			};
			return function(ImgMain, rotate) {
				ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, "translate(0,0)");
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
					srcDefault = BLANK_IMAGE;
				if (leng > 0) {
					var previewDom = document.createElement("div");
					previewDom.className = "sp-preview" + (resolvePreviewRound(arg) ? " sp-preview-round" : "");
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
						/*预览格子只在初始化时创建，缓存节点数组供 resize 复用，避免每次重建 live 集合*/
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
					this.tileNodes = Array.prototype.slice.call(domimg[1]);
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
	/*是否处于可编辑状态：已载入图片、未完成截图、无特效处理*/
	canEdit: function(context) {
		var message;
		if (!this.arg) return false;
		if (this._saving) {
			message = "正在保存，请稍等...";
			this.SendUserMsg(message, 1500, 1, TIP_COLORS.wait, "#fff", false);
			context === "save" && this.emitError("save", "SAVE_BUSY", message);
			return false;
		}
		if (!this.artworkW || !this.artworkH) {
			/*初始界面：外部调用放大、旋转、特效、保存时直接返回，不弹提示*/
			message = "请先导入图片";
			context === "save" && this.emitError("save", "SAVE_NO_IMAGE", message);
			return false;
		}
		if (this._completed) {
			message = "请先完成当前截图，或点重新选择";
			this.SendUserMsg(message, 2000, 1, TIP_COLORS.wait, "#fff", false);
			context === "save" && this.emitError("save", "SAVE_COMPLETED", message);
			return false;
		}
		if (this.HTML5.lock) {
			message = "特效处理中，请稍等...";
			this.SendUserMsg(message, 1500, 1, TIP_COLORS.wait, "#fff", false);
			context === "save" && this.emitError("save", "SAVE_LOCKED", message);
			return false;
		}
		return true;
	},
	Rotate: function(arg) {
		if (arg !== "left" && arg !== "right") return;
		if (!this.canEdit()) return;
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
			var SL = fun(this.arg.ImgMain, rotate);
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
	/*提示裁剪层按当前截图区位置和尺寸重新对齐，避免布局切换后提示走位*/
	positionPoint: function(clip) {
		var arg = this.arg,
			widget = this.dom && this.dom.root && this.dom.root.parentNode;
		if (!arg || !arg.scope || !widget) return;
		clip = clip || this._pointClip;
		if (!clip || clip.parentNode !== widget) return;
		/*边框宽度只随 class/布局切换变化，缓存四元组，避免逐帧对齐时重复 getComputedStyle*/
		var borders = this._scopeBorders,
			scopeStyle;
		if (!borders) {
			scopeStyle = window.getComputedStyle ? window.getComputedStyle(arg.scope) : null;
			borders = this._scopeBorders = [
				scopeStyle ? safeParseFloat(scopeStyle.borderLeftWidth) || 0 : 0,
				scopeStyle ? safeParseFloat(scopeStyle.borderTopWidth) || 0 : 0,
				scopeStyle ? safeParseFloat(scopeStyle.borderRightWidth) || 0 : 0,
				scopeStyle ? safeParseFloat(scopeStyle.borderBottomWidth) || 0 : 0
			];
		}
		var scopeRect = arg.scope.getBoundingClientRect(),
			widgetRect = widget.getBoundingClientRect(),
			borderLeft = borders[0],
			borderTop = borders[1],
			borderRight = borders[2],
			borderBottom = borders[3],
			left = scopeRect.left - widgetRect.left + borderLeft,
			top = scopeRect.top - widgetRect.top + borderTop,
			width = Math.max(0, scopeRect.width - borderLeft - borderRight),
			height = Math.max(0, scopeRect.height - borderTop - borderBottom);
		if (clip.style.left !== left + "px") clip.style.left = left + "px";
		if (clip.style.top !== top + "px") clip.style.top = top + "px";
		if (clip.style.width !== width + "px") clip.style.width = width + "px";
		if (clip.style.height !== height + "px") clip.style.height = height + "px";
	},
	/*视口连续变化时逐帧对齐提示，避免等待响应式布局防抖的 160ms 内提示停在旧位置*/
	schedulePointAlign: function() {
		var this_ = this,
			align;
		if (!this._pointClip || this._pointAlignRaf) return;
		align = function() {
			this_._pointAlignRaf = 0;
			this_.positionPoint();
		};
		if (typeof window.requestAnimationFrame === "function") {
			this._pointAlignRaf = window.requestAnimationFrame(align);
		} else {
			align();
		}
	},
	/*拖动视口期间逐帧重排，避免防抖窗口内插件保持旧尺寸而溢出用户容器*/
	scheduleResponsiveLayout: function(containerWidth) {
		var this_ = this,
			run;
		/*同一帧内多次 resize / ResizeObserver 只保留最新宽度，避免重复读取布局*/
		this._responsivePendingWidth = containerWidth;
		if (this._responsiveRaf) return;
		run = function() {
			this_._responsiveRaf = 0;
			var width = this_._responsivePendingWidth;
			this_._responsivePendingWidth = null;
			this_.ResponsiveLayout(width);
		};
		if (typeof window.requestAnimationFrame === "function") {
			this._responsiveRaf = window.requestAnimationFrame(run);
		} else {
			run();
		}
	},
	pointhandle: function(residencetime, speed, txt, Position, backgroundColor, color, functions) {
		if (!this.arg || this._destroyed) return;
		var token = this._pointToken = (this._pointToken || 0) + 1,
			pointTimers = this._pointTimers || (this._pointTimers = {}),
			entryTimer,
			holdTimer;
		var widget = this.dom && this.dom.root && this.dom.root.parentNode;
		var pointClip = this._pointClip;
		var point = this._pointNode;
		if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
		else if (widget && typeof widget.querySelector === "function") {
			pointClip = widget.querySelector(".sp-point-clip");
			if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
		}
		if (point && point.parentNode) point.parentNode.removeChild(point);
		else if (widget && typeof widget.querySelector === "function") {
			point = widget.querySelector(".point");
			if (point && point.className === "point" && point.parentNode) point.parentNode.removeChild(point);
		} else if (this.arg.scope && this.arg.scope.children) {
			point = this.arg.scope.children[0];
			if (point && point.className === "point" && point.parentNode) point.parentNode.removeChild(point);
		}
		this._pointClip = false;
		this._pointNode = false;
		this._pointTextNode = false;
		this._pointHide = false;
		this._pointSwitch = false;
		if (residencetime === -1) return;
		point = document.createElement("div");
		point.className = "point";
		point.setAttribute("aria-atomic", "true");
		if (widget) {
			/*挂在截图区上方的裁剪层里：既能盖住选图层，又严格限制在截图区范围内动画*/
			pointClip = document.createElement("div");
			pointClip.className = "sp-point-clip";
			widget.appendChild(pointClip);
			pointClip.appendChild(point);
			this._pointClip = pointClip;
			this.positionPoint(pointClip);
		} else {
			this.arg.scope.insertBefore(point, this.arg.scope.childNodes[0]);
		}
		var this_ = this,
			num = -35,
			/*沿用 speed 参数换算过渡时长，保留内部调用的快慢差异，同时用 CSS 缓动让动画更顺滑*/
			pointInDuration = Math.max(450, Math.min(900, (safeParseFloat(speed) || 1) * 55)),
			pointOutDuration = Math.max(300, Math.min(650, Math.round(pointInDuration * .72))),
			pointInEase = "cubic-bezier(.22,1,.36,1)",
			pointOutEase = "cubic-bezier(.55,0,.85,.36)",
			entered = false;

		function removePoint(runToken) {
			if (this_._destroyed || !this_.arg || runToken !== this_._pointToken) return;
			if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
			else if (point.parentNode) point.parentNode.removeChild(point);
			if (this_._pointNode === point) {
				this_._pointNode = false;
				this_._pointTextNode = false;
				this_._pointHide = false;
				this_._pointSwitch = false;
				this_._pointClip = false;
			}
		}

		/*当前纵向位移：入场过程中收起时，从当前视觉位置继续上滑*/
		function currentOffset() {
			var transform = "",
				match,
				values,
				value;
			if (window.getComputedStyle) {
				try {
					transform = window.getComputedStyle(point).transform || "";
				} catch (e) {}
			}
			transform = transform || point.style.transform || "";
			match = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
			if (match) {
				values = match[1].split(",");
				value = safeParseFloat(values.length > 6 ? values[13] : values[5]);
			} else {
				match = transform.match(/translate3d\([^,]+,\s*(-?[\d.]+)px/);
				value = match ? safeParseFloat(match[1]) : NaN;
			}
			return isFinite(value) ? value : 0;
		}

		/*动画统一交给 CSS transform 过渡，由合成器执行，避免逐像素定时器造成抖动*/
		point.style.transform = "translate3d(0," + num + "px,0)";

		/*供 showTip / hideTip 使用：从当前位置平滑上滑收起提示*/
		this._pointHide = function() {
			var hideToken = this_._pointToken = (this_._pointToken || 0) + 1,
				current = currentOffset(),
				finished = false;
			/*已经滑出截图区，直接移除，避免空白等待*/
			if (current <= num + .5) {
				removePoint(hideToken);
				return;
			}
			function finish(event) {
				if (event && (event.target !== point || event.propertyName !== "transform")) return;
				if (finished) return;
				finished = true;
				if (point.removeEventListener) point.removeEventListener("transitionend", finish);
				removePoint(hideToken);
			}
			point.style.transition = "transform " + pointOutDuration + "ms " + pointOutEase;
			point.style.transform = "translate3d(0," + num + "px,0)";
			if (point.addEventListener) point.addEventListener("transitionend", finish);
			setTimeout(finish, pointOutDuration + 80);
		};
		/*提示已显示时再次呼出：交替播放两个等价 keyframes，避免强制重排*/
		this._pointSwitch = function() {
			if (this_._destroyed || !point.parentNode || !entered) return;
			this_.switchPoint(point);
		};
		point.innerHTML = "<i></i>";
		var pointText = document.createElement("span");
		pointText.className = "sp-point-text";
		pointText.textContent = txt === null || txt === undefined ? "" : String(txt);
		point.appendChild(pointText);
		this._pointNode = point;
		this._pointTextNode = pointText;
		setPointStyle(point, Position, backgroundColor, color);

		/*强制一次样式计算，确保 -35px 被浏览器记录为过渡起点*/
		if (point.offsetHeight) {}
		point.style.transition = "transform " + pointInDuration + "ms " + pointInEase;
		point.style.transform = "translate3d(0,0,0)";
		/*入场完成后再开始计时驻留，避免提示还没滑入就消费停留时间*/
		entryTimer = setTimeout(function() {
			delete pointTimers[entryTimer];
			entered = true;
			if (this_._destroyed || !this_.arg) return;
			if (token !== this_._pointToken) {
				/*提示被新的提示替换或收起，只影响外观；未执行的业务回调仍要补跑一次*/
				if (typeof functions === "function") functions();
				return;
			}
			if (residencetime) {
				holdTimer = setTimeout(function() {
					delete pointTimers[holdTimer];
					if (this_._destroyed || !this_.arg || token !== this_._pointToken) return;
					if (typeof this_._pointHide === "function") this_._pointHide();
				}, residencetime);
				pointTimers[holdTimer] = holdTimer;
			} else if (typeof functions === "function") {
				functions();
			}
		}, pointInDuration + 20);
		pointTimers[entryTimer] = entryTimer;
	},
	setinitial: function(arg, TF) {
		var cl = 0,
			ct = 0,
			TrueTraverse = !arg.traverse,
			HTML53D = this.HTML5,
			relatStyle = arg.RelatStyle || arg.relat.style,
			/*已有截框位置时，先记录它当前的屏幕中心；重排后放回同一位置，避免缩放时向左/右漂移。
			  中心用定位链算术得出（relat 偏移 + 截框偏移 + 外框半宽），
			  避免缩放每帧 getBoundingClientRect 强制同步重排；截图区隐藏时不取值*/
			prevCenter = (this.saveL && this.formAllW > 0 && this.formAllH > 0 && !this._completed) ?
				[this.relatL + this.formLeft + this.formAllW * .5, this.relatT + this.formTop + this.formAllH * .5] : null,
			RL, RT;
		if (this.BoxW > this.ImgWidth) {
			this.relatW = this.ImgWidth;
			var BiW = Math.round((this.BoxW - this.ImgWidth) * .5);
			RL = (this.relatL = BiW) + "px";
		} else {
			this.relatW = this.BoxW;
			RL = this.relatL = 0;
			TrueTraverse && (cl = (this.BoxW - this.ImgWidth) * .5);
		}
		if (this.BoxH > this.ImgHeight) {
			this.relatH = this.ImgHeight;
			var BiH = Math.round((this.BoxH - this.ImgHeight) * .5);
			this.relatT = BiH;
			RT = BiH + "px";
		} else {
			this.relatH = this.BoxH;
			RT = this.relatT = 0;
			TrueTraverse && (ct = (this.BoxH - this.ImgHeight) * .5);
		}
		/*值没变时跳过写入：缩放夹住后尺寸不再变化，避免每帧无效样式失效*/
		var rw = this.relatW + "px",
			rh = this.relatH + "px";
		if (relatStyle.width !== rw) relatStyle.width = rw;
		if (relatStyle.height !== rh) relatStyle.height = rh;
		HTML53D.setLT(arg.relat, RL, RT);
		this.AmendOffset(prevCenter);
		this.MovePhoto(TF, cl, ct, TrueTraverse);
	},
	MovePhoto: function(TF, cl, ct, True) {
		var arg = this.arg,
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
	AmendOffset: function(prevCenter) {
		var HTML53D = this.HTML5,
			LT3D;
		if (this.saveL) {
			this.formLeft = this.saveL - this.relatL;
			this.formTop = this.saveT - this.relatT;
		} else {
			LT3D = HTML53D.getLT(this.formParent);
			typeof this.formLeft === "boolean" && (this.formLeft = safeParseFloat(LT3D[0]));
			typeof this.formTop === "boolean" && (this.formTop = safeParseFloat(LT3D[1]));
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
			var ratio = this.arg.proportional[0],
				/*旋转/缩放改变可视区后，按比例取能完整放进图片的最大整数尺寸*/
				maxH = Math.min(Math.floor(this.relatH), Math.floor(this.relatW / ratio)),
				maxW = Math.floor(maxH * ratio),
				W = Math.min(Math.round(this.formAllW), maxW),
				H = Math.min(maxH, Math.round(W / ratio));
			W = Math.round(H * ratio);
			if (W > maxW) {
				W = maxW;
				H = Math.floor(W / ratio);
				W = Math.round(H * ratio);
			}
			H = Math.max(1, H);
			W = Math.max(1, W);
			/*空间足够时恢复到最小尺寸，避免视口变大后截框仍然偏小*/
			if (H < this.Min && maxH >= this.Min) {
				H = this.Min;
				W = Math.round(H * ratio);
				if (W > maxW) {
					W = maxW;
					H = Math.floor(W / ratio);
					W = Math.round(H * ratio);
				}
			}
			if (W < this.Min && maxW >= this.Min) {
				W = this.Min;
				H = Math.round(W / ratio);
			}
			/*连最小尺寸都放不下时直接用满可用空间，避免截框停在半大不小的状态*/
			if (H < this.Min && maxH < this.Min) {
				H = maxH;
				W = maxW;
			}
			this.formAllW = W;
			this.formAllH = H;
			this.formW = W - this.Mdouble;
			this.formH = H - this.Mdouble;
			/*尺寸恢复后重新夹紧位置，避免右下角被顶出图片*/
			setFormPosition(this,
				clampRange(this.formLeft, 0, this.relatW - W),
				clampRange(this.formTop, 0, this.relatH - H));
		}
		/*按进入前记录的真实中心重新定位截框：缩放使图片变化时截框保持原位，缩小时仍居中。
		  这里不取整，保留亚像素，避免宽高为奇数时反复四舍五入累积成可见偏移*/
		if (prevCenter && isFinite(prevCenter[0]) && isFinite(prevCenter[1])) {
			setFormPosition(this,
				clampRange(prevCenter[0] - this.relatL - this.formAllW * .5, 0, this.relatW - this.formAllW),
				clampRange(prevCenter[1] - this.relatT - this.formAllH * .5, 0, this.relatH - this.formAllH));
		}
		setFormSize(this, this.formW, this.formH);
		/*布局修正结束后记录最终位置，后续缩放图片时不会恢复到旧坐标*/
		this.saveL = this.formLeft + this.relatL;
		this.saveT = this.formTop + this.relatT;

	},
	MaxMinLimit: function(this_) {
		var width = Math.max(1, Math.round(safeParseFloat(this.width) || 0)),
			height = Math.max(1, Math.round(safeParseFloat(this.height) || 0));
		this_.ImgOWidth = width;
		this_.ImgOHeight = height;
		/*auto 且截图区尚未布局时，先按原图尺寸工作，布局完成后由 refreshMaxLimit 修正*/
		applyMaxWorkingSize(this_, width, height, false);
	},
	/*Max="auto" 时截图区尺寸 / 旋转变化后重新计算工作图尺寸，并保留当前缩放比例；返回是否已重算*/
	refreshMaxLimit: function() {
		if (!this.arg || this.arg.Max !== "auto" || !(this.ImgOWidth > 0) || !(this.ImgOHeight > 0)) return false;
		if (!(this.BoxW > 0) || !(this.BoxH > 0)) return false;
		applyMaxWorkingSize(this, this.ImgOWidth, this.ImgOHeight, true);
		return true;
	},
	/*图片已载入时原地切换截框比例：只调整截框尺寸和位置，不重新载入图片*/
	applyProportionalInPlace: function(pro) {
		var arg = this.arg,
			ratio = pro,
			percent = proportionalUsesPercent(arg && arg.proportional),
			preset, size, minSide, w, h, cx, cy, left, top, oldTraverse;
		if (!arg || !arg.form || !this.formParent || !(this.relatW > 0) || !(this.relatH > 0)) return false;
		/*自由比例且未配置百分比尺寸：只更新配置，保持当前截框不动，同时让预览恢复自由比例计算*/
		if (!(ratio > 0) && !percent) {
			if (this.preview && typeof this.preview.SetPreview === "function") this.preview.SetPreview(0);
			oldTraverse = arg.traverse;
			arg.traverse = false;
			this.MovePhoto(true, 0, 0);
			arg.traverse = oldTraverse;
			return true;
		}
		if (percent) {
			/*百分比宽高按当前截图区宽度重算，比例 > 0 时第三项不参与*/
			preset = resolveCropPreset(arg, this.BoxW || this.relatW);
			size = clampCropSize(preset[0], preset[1], this.relatW, this.relatH, this.ImgWidth, this.ImgHeight, ratio, this.Min);
			if (!size) return false;
			w = size[0];
			h = size[1];
		} else {
			w = this.formAllW > 0 ? this.formAllW : (safeParseFloat(arg.proportional[1]) || 130);
			h = Math.round(w / ratio);
			if (h > this.relatH) {
				h = this.relatH;
				w = Math.round(h * ratio);
			}
			if (w > this.relatW) {
				w = this.relatW;
				h = Math.round(w / ratio);
			}
			minSide = Math.max(1, Math.round(this.Min), Math.round(this.Mdouble || 0) + 1);
			if (w < minSide) {
				w = minSide;
				h = Math.round(w / ratio);
			}
			if (h < minSide) {
				h = minSide;
				w = Math.round(h * ratio);
			}
			if (w > this.relatW) {
				w = this.relatW;
				h = Math.round(w / ratio);
			}
			if (h > this.relatH) {
				h = this.relatH;
				w = Math.round(h * ratio);
			}
			w = Math.max(1, Math.round(w));
			h = Math.max(1, Math.round(h));
		}
		cx = (this.formLeft || 0) + (this.formAllW || 0) / 2;
		cy = (this.formTop || 0) + (this.formAllH || 0) / 2;
		left = Math.round(cx - w / 2);
		top = Math.round(cy - h / 2);
		left = Math.max(0, Math.min(left, this.relatW - w));
		top = Math.max(0, Math.min(top, this.relatH - h));
		this.formAllW = w;
		this.formAllH = h;
		this.formW = Math.max(1, w - (this.Mdouble || 0));
		this.formH = Math.max(1, h - (this.Mdouble || 0));
		setFormPosition(this, left, top);
		setFormSize(this, this.formW, this.formH);
		if (this.preview && typeof this.preview.SetPreview === "function") this.preview.SetPreview(ratio);
		oldTraverse = arg.traverse;
		arg.traverse = false;
		this.MovePhoto(true, 0, 0);
		arg.traverse = oldTraverse;
		if (this.MoveDiv && typeof this.MoveDiv.DivWHFun === "function") this.MoveDiv.DivWHFun();
		return true;
	},
	SetProportional: function(pro) {
		if (!this.arg || this._destroyed) return;
		this._cropRestore = false;
		pro = safeParseFloat(pro);
		if (!isFinite(pro) || pro < 0) return;
		if (pro == this.arg.proportional[0]) return;
		this.arg.proportional[0] = pro;
		if (!this.runImgUrl) return;
		/*图片已载入时原地调整截框，避免来回切换比例时反复重载图片、页面猛抖*/
		if (this.applyProportionalInPlace(pro)) return;
		var Type = this.HTML5.ImagesType,
			this_ = this,
			runImgUrl = this.runImgUrl;
		this.preview.close_();
		this.pointhandle(0, 1, "正在更换截框比例......", 1, TIP_COLORS.wait, "#fff", function() {
			this_.reset();
			this_.run.apply(this_, runImgUrl);
			this_.HTML5.ImagesType = Type;
			this_.preview.SetPreview(pro);
		});
	},
	/*放大/缩小已载入的图片：factor 是相对倍数，1.2 放大 20%，0.8 缩小 20%*/
	/*调用截图特效：name 支持“美肤”或“美肤效果”；关闭特效面板后也能直接调用*/
	ApplyEffect: function(name) {
		if (!this.canEdit()) return false;
		var target = String(name == null ? "" : name).replace(RE_TRIM, ""),
			resolved = "",
			effects = this.arg.Effects,
			links, link, eventName, label, item, i;
		if (!target) {
			this.SendUserMsg("请指定要调用的特效名称", 2000, 0, TIP_COLORS.error, "#fff", false);
			return false;
		}
		/*先用内置列表解析，不依赖特效 DOM*/
		for (i = 0; i < EFFECT_LIST.length; i++) {
			item = EFFECT_LIST[i];
			eventName = item[0];
			label = item[1];
			if (eventName === target || label === target || eventName.toLowerCase() === target.toLowerCase() || label.toLowerCase() === target.toLowerCase()) {
				resolved = eventName;
				break;
			}
		}
		if (effects && typeof effects.getElementsByTagName === "function") {
			links = effects.getElementsByTagName("a");
			for (i = 0; i < links.length; i++) {
				link = links[i];
				eventName = link.getAttribute("StrEvent") || "";
				label = String(link.textContent || "").replace(RE_TRIM, "");
				if (resolved ? eventName === resolved : (eventName === target || label === target || eventName.toLowerCase() === target.toLowerCase() || label.toLowerCase() === target.toLowerCase())) {
					if (typeof link.click === "function") {
						link.click();
					} else if (typeof link.onclick === "function") {
						link.onclick.call(link);
					}
					return true;
				}
			}
		}
		if (resolved) return this.applyEffectExternal(resolved);
		this.SendUserMsg("未找到特效：" + target, 2000, 0, TIP_COLORS.error, "#fff", false);
		return false;
	},
	/*关闭特效面板时的外部特效入口：预览照常更新，保存时按原图裁剪后重新应用*/
	applyEffectExternal: function(name) {
		if (!this.arg || this._destroyed) return false;
		if (this._gifSource || this._gifRemoteUrl) return this.applyGifEffectExternal(name);
		var this_ = this,
			HTML5 = this.HTML5,
			arg = this.arg,
			preview = this.preview,
			source = HTML5.Images,
			previousName = HTML5._effectName || "",
			cache, cached, effectToken;
		if (HTML5.lock) {
			this.pointhandle(1500, 1, "特效处理中，请稍等...", 1, TIP_COLORS.wait, "#fff");
			return false;
		}
		if (!source) {
			this.pointhandle(2000, 0, "图片尚未载入", 0, TIP_COLORS.error, "#fff");
			return false;
		}
		cache = HTML5.effectCache || (HTML5.effectCache = {});
		cached = cache[name];
		effectToken = HTML5.effectToken;
		setEffectBusy(this_, true);
		HTML5._effectName = name === "原图" ? "" : name;

		function restore() {
			HTML5._effectName = previousName;
			setEffectBusy(this_, false);
		}

		function apply(result) {
			if (this_._destroyed || effectToken !== HTML5.effectToken) return;
			var url = result,
				isBlob = result && typeof result !== "string";
			if (HTML5.URL) {
				HTML5.BOLBID && HTML5.URL.revokeObjectURL(HTML5.BOLBID);
				HTML5.BOLBID = HTML5.URL.createObjectURL(isBlob ? result : HTML5.FormBlob(result));
				url = HTML5.BOLBID;
			} else if (isBlob) {
				restore();
				this_.pointhandle(3000, 0, "当前浏览器不支持该特效", 0, TIP_COLORS.error, "#fff");
				return;
			}
			HTML5.SetSrc(url, arg.ImgMain, preview.domimg);
			this_.runImgUrl = [url, null, true];
			this_.pointhandle(1500, 1, name === "原图" ? "已恢复原图" : name + "效果已应用", 3, TIP_COLORS.success, "#fff");
			setEffectBusy(this_, false);
		}

		if (cached) {
			apply(cached);
			return true;
		}
		this.pointhandle(0, 1, "正在应用" + name + "效果…", 1, TIP_COLORS.wait, "#fff");
		HTML5.runImageEffect(name, source, HTML5.ImagesType, arg.HTML5Quality, arg.relativeUrl, function(result) {
			cache[name] = result;
			apply(result);
		}, function(error) {
			restore();
			this_.pointhandle(3000, 0, error && error.code === "EFFECT_TIMEOUT" ? "特效处理超时，请重试" : "特效加载失败", 0, TIP_COLORS.error, "#fff");
		});
		return true;
	},
	applyGifEffectExternal: function(name) {
		var this_ = this,
			HTML5 = this.HTML5,
			arg = this.arg,
			preview = this.preview,
			previousName = HTML5._effectName || "",
			originalUrl, gifToken;
		if (HTML5.lock) {
			this.pointhandle(1500, 1, "特效处理中，请稍等...", 1, TIP_COLORS.wait, "#fff");
			return false;
		}
		if (name === "原图") {
			releaseGifEffect(this);
			originalUrl = ensureGifUrl(this);
			if (!originalUrl) {
				this.pointhandle(3000, 0, "GIF 原图已释放，请重新选择", 0, TIP_COLORS.error, "#fff");
				return false;
			}
			HTML5.SetSrc(originalUrl, arg.ImgMain, preview.domimg);
			HTML5.BOLBID = originalUrl;
			this.runImgUrl = [originalUrl, null, true];
			HTML5._effectName = "";
			this.pointhandle(1500, 1, "已恢复原图", 3, TIP_COLORS.success, "#fff");
			return true;
		}
		if (this._gifEffectName === name && this._gifEffectUrl) {
			HTML5.SetSrc(this._gifEffectUrl, arg.ImgMain, preview.domimg);
			this.runImgUrl = [this._gifEffectUrl, null, true];
			HTML5._effectName = name;
			this.pointhandle(1500, 1, name + "效果已应用", 3, TIP_COLORS.success, "#fff");
			return true;
		}
		gifToken = this._gifEffectToken = (this._gifEffectToken || 0) + 1;
		setEffectBusy(this, true);
		HTML5._effectName = name;
		this.pointhandle(0, 1, "正在应用" + name + "效果…", 1, TIP_COLORS.wait, "#fff");
		createGifEffectPreview(this, name, gifToken, function(result) {
			if (this_._destroyed || gifToken !== this_._gifEffectToken) {
				releaseGifFrameList(result.frames);
				if (result.url) window.URL.revokeObjectURL(result.url);
				return;
			}
			if (this_._gifEffectUrl) window.URL.revokeObjectURL(this_._gifEffectUrl);
			releaseGifFrameList(this_._gifEffectFrames);
			this_._gifEffectUrl = result.url;
			this_._gifEffectFrames = result.frames;
			this_._gifEffectMeta = result.meta;
			this_._gifEffectName = name;
			HTML5.SetSrc(result.url, arg.ImgMain, preview.domimg);
			this_.runImgUrl = [result.url, null, true];
			HTML5._effectName = name;
			setEffectBusy(this_, false);
			this_.pointhandle(1500, 1, name + "效果已应用", 3, TIP_COLORS.success, "#fff");
		}, function(error) {
			if (this_._destroyed || gifToken !== this_._gifEffectToken) return;
			HTML5._effectName = previousName;
			setEffectBusy(this_, false);
			this_.pointhandle(3000, 0, error && error.message ? error.message : "GIF 特效处理失败", 0, TIP_COLORS.error, "#fff");
		});
		return true;
	},
	Zoom: function(factor) {
		factor = safeParseFloat(factor);
		if (!this.canEdit()) return false;
		if (!this.ImgScales || !(factor > 0) || !isFinite(factor)) {
			return false;
		}
		var arg = this.arg,
			mainStyle = arg.ImgMainStyle || arg.ImgMain.style,
			W = safeParseFloat(mainStyle.width) || this.artworkW,
			MW, MH, IMGWH, scale;
		W *= factor;
		/*高度由宽度按原图比例推导，避免连续缩放时宽高分别取整造成图片比例漂移*/
		var H = Math.round(W / this.ImgScales);
		/*不能小于 Min 对应尺寸，也不能超过原图 3 倍，与缩放条保持一致*/
		if (arg.proportional[0]) {
			MH = this.Min;
			MW = Math.round(MH * arg.proportional[0]);
			if (MW < this.Min) {
				MW = this.Min;
				MH = Math.round(MW / arg.proportional[0]);
			}
		} else {
			MW = MH = this.Min;
		}
		if (W < MW) {
			W = MW;
			H = Math.round(W / this.ImgScales);
		}
		if (H < MH) {
			H = MH;
			W = Math.round(H * this.ImgScales);
		}
		if (W > this.artworkW * 3) {
			W = this.artworkW * 3;
			H = Math.round(W / this.ImgScales);
		}
		if (H > this.artworkH * 3) {
			H = this.artworkH * 3;
			W = Math.round(H * this.ImgScales);
		}
		W = Math.round(W);
		H = Math.round(H);
		IMGWH = this.ImgRotateFun(W, H);
		this.ImgWidth = IMGWH[0];
		this.ImgHeight = IMGWH[1];
		setImageSize(arg, W, H);
		setPreviewWH(this, W, H);
		this.setinitial(arg, true);
		scale = W / this.artworkW;
		this.restoreZoom(scale);
		return true;
	},
	/*载入图片后的钩子：返回新图片地址/Blob/File/Image 时替换，返回原图或空则继续*/
	applyAfterLoad: function(image, url, skip) {
		if (skip || !this.arg || typeof this.arg.afterLoad !== "function") return false;
		var result, src, type, URL;
		try {
			result = this.arg.afterLoad.call(this, image, this);
			if (!result) return false;
			type = Object.prototype.toString.call(result);
			if (typeof result === "string") {
				src = result;
			} else if (type === "[object Blob]" || type === "[object File]") {
				URL = this.HTML5.URL || window.URL;
				if (!URL || !URL.createObjectURL) return false;
				if (this.HTML5.BOLBID) {
					URL.revokeObjectURL(this.HTML5.BOLBID);
					this.HTML5.BOLBID = false;
				}
				src = this.HTML5.BOLBID = URL.createObjectURL(result);
				/*替换源本身是 GIF 时保留动画源，保存继续逐帧裁剪；被强制静态格式时切断动画并冻结第一帧*/
				if (isGifType(result.type)) {
					var hookForced = resolveForcedSaveType(this.arg, "image/gif");
					if (hookForced) {
						detachGifAnimation(this, true);
						this.HTML5.ImagesType = saveImgMime(hookForced, "image/gif");
					} else {
						releaseGifEffect(this);
						this._gifSource = result;
						this._gifUrl = src;
						this._gifRemoteUrl = false;
						this._gifFrames = null;
						this.HTML5.ImagesType = "image/gif";
					}
				}
			} else if (result.src && typeof result.src === "string") {
				src = result.src;
			}
			if (!src || src === image.src || src === url) return false;
			/*替换成新图后释放旧图的原图基准，避免保存时按旧原图裁剪*/
			releaseOriginalSource(this.HTML5);
			return src;
		} catch (error) {
			window.console && window.console.error && window.console.error("ShearPhoto afterLoad 钩子执行失败：", error);
			return false;
		}
	},
	/*按地址导入图片：地址原样交给浏览器加载，不再拼接 relativeUrl；done 收到加载完成的 Image 或 false*/
	run: function(ImgUrl, done, SetPro, skipAfterLoad) {
		if (!this.arg || this._destroyed) return false;
		releaseLocalResults(this);
		if (typeof ImgUrl !== "string" || ImgUrl === "") {
			this.SendUserMsg("请提供有效的图片地址", 2000, 0, TIP_COLORS.error, "#fff", false);
			this.emitError("load", "INVALID_URL", "请提供有效的图片地址", ImgUrl);
			if (typeof done === "function") done(false);
			return false;
		}
		if (this.arg.imageTypes && !/^(data|blob):/i.test(ImgUrl)) {
			var urlExt = getImageExtension(ImgUrl);
			if (urlExt && this.arg.imageTypes.indexOf(urlExt) === -1) {
				var allowMessage = "当前仅允许导入：" + imageTypesText(this.arg.imageTypes);
				this.SendUserMsg(allowMessage, 2000, 0, TIP_COLORS.error, "#fff", false);
				this.emitError("load", "TYPE_NOT_ALLOWED", allowMessage, {
					url: ImgUrl,
					allowed: this.arg.imageTypes
				});
				if (typeof done === "function") done(false);
				return false;
			}
		}
		/*导入的 base64 DataURL 统一转成 Blob URL：相册和外部 run 都走这里*/
		var dataType = /^data:(image\/[^;,]+)/i.exec(ImgUrl),
			dataBlobUrl;
		if (dataType) {
			this.HTML5.ImagesType = dataType[1];
			dataBlobUrl = dataUrlToObjectUrl(this, ImgUrl);
			if (dataBlobUrl) {
				ImgUrl = dataBlobUrl;
				releaseImportBlob(this);
				this._importBlobUrl = dataBlobUrl;
			}
		}
		/*导入新图前取消旧保存请求、关掉旧的截图完成界面，并让旧加载失效*/
		this.cancelSave();
		this.clearComplete();
		this._cropRestore = false;
		/*换图后清空上一张图的截框记录位置，避免新图沿用旧中心*/
		this.saveL = this.saveT = false;
		this._loadToken = (this._loadToken || 0) + 1;
		var loadToken = this._loadToken;
		this.runImgUrl = [ImgUrl, null, true];
		var this_ = this,
			arg = this.arg,
			relatImgUrl = ImgUrl,
			image = new Image(),
			/*data URI 没有扩展名，GIF 要按 MIME 识别，否则动图会被当成静态图*/
			sourceIsGif = isGifUrl(relatImgUrl) || !!(dataType && isGifType(dataType[1])),
			/*saveImgType：按源格式决定强制输出格式；GIF 强制静态时不走 gif 模块*/
			runSourceType = sourceIsGif ? "image/gif" :
				(dataType ? dataType[1] :
					(/^(blob|data):/i.test(relatImgUrl) ? this.HTML5.ImagesType : this.getImageType(relatImgUrl))),
			forcedSaveType = resolveForcedSaveType(arg, runSourceType);
		this.HTML5.ImagesType = saveImgMime(forcedSaveType, this.HTML5.ImagesType);
		if (forcedSaveType && runSourceType === "image/gif") {
			/*强制静态：切断 gif 模块资源，加载完成后冻结第一帧作为静态源*/
			detachGifAnimation(this, true);
		} else {
			/*只有再次载入同一个 GIF 对象地址时才保留动画源，换图后立即释放引用*/
			if (this._gifUrl && relatImgUrl !== this._gifUrl) {
				releaseGifEffect(this);
				this._gifSource = false;
				this._gifUrl = false;
				this._gifFrames = null;
			}
			if (sourceIsGif && relatImgUrl !== this._gifUrl) {
				releaseGifEffect(this);
				this._gifSource = false;
				this._gifUrl = false;
				this._gifRemoteUrl = relatImgUrl;
				this._gifFrames = null;
			} else if (!sourceIsGif) {
				this._gifRemoteUrl = false;
			}
		}
		/*切到普通图片时释放上一张外部文件的 Blob 地址，避免残留*/
		if (this.HTML5.BOLBID && this.HTML5.BOLBID !== relatImgUrl) {
			this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
			this.HTML5.BOLBID = false;
		}
		/*换图时释放上一张原图；刚刚由 zipImg 压缩出来、正在载入的预览除外*/
		if (this.HTML5.originalPending) {
			this.HTML5.originalPending = false;
		} else if (!(this.HTML5.BOLBID && relatImgUrl === this.HTML5.BOLBID)) {
			releaseOriginalSource(this.HTML5);
		}
		SetPro || (this.HTML5.EffectsReturn(), this.HTML5.Images = image, this.HTML5.effectCache = {}, this.HTML5.effectToken++);
		this.defaultShear();
		this.arg = arg;
		if (isHeicUrl(relatImgUrl)) {
			this.loadHeicUrl(relatImgUrl, loadToken, SetPro, skipAfterLoad, done);
			return true;
		}
		image.onload = function() {
			if (loadToken !== this_._loadToken) {
				image.onload = image.onerror = null;
				image = null;
				return;
			}
			/*换用其它来源的图片后，上一张 base64 导入 Blob 不再需要*/
			if (this_._importBlobUrl && relatImgUrl !== this_._importBlobUrl) releaseImportBlob(this_);
			if (!(this.width = Math.round(this.width)) > 0 || !(this.height = Math.round(this.height)) > 0) {
				this_.pointhandle(3e3, 10, "请选择正确图片", 0, TIP_COLORS.error, "#fff");
				if (typeof done === "function") done(false);
				return;
			}
			/*载入图片后的钩子：可在这里处理图片，返回新的图片地址/Blob/File/Image 替换*/
			var hookSrc = this_.applyAfterLoad(image, relatImgUrl, SetPro || skipAfterLoad);
			/*钩子里可能调用 run / again / destroy，令牌变化或已销毁时立即停止旧加载*/
			if (this_._destroyed || loadToken !== this_._loadToken) {
				image.onload = image.onerror = null;
				image = null;
				return;
			}
			if (hookSrc) {
				image.onload = image.onerror = null;
				image = null;
				this_.run(hookSrc, done, false, true);
				return;
			}
			/*GIF 被强制静态时用第一帧替换源，编辑器与保存都用这张静态图*/
			if (this_._freezeGifFirstFrame) {
				this_._freezeGifFirstFrame = false;
				relatImgUrl = freezeGifFirstFrame(image, relatImgUrl);
			}
			arg.ImgMain.src = relatImgUrl;
			this_.ImgScales = this.width / this.height;
			this_.Min = arg.Min;
			this_.BoxW = arg.scope.offsetWidth - 2;
			this_.BoxH = arg.scope.offsetHeight - 2;
			this_.MaxMinLimit.call(this, this_);
			this_.Border = arg.Border;
			this_.Mdouble = arg.Border * 2;
			/*百分比宽高按当前截图区宽度换算并夹紧；纯数字配置走原固定像素逻辑*/
			var preset = resolveResponsiveCropSize(arg, this_.BoxW, this_.BoxH, this_.ImgWidth, this_.ImgHeight, this_.Min) ||
				resolveCropPreset(arg, this_.BoxW),
				W, H;
			W = preset[0] - this_.Mdouble;
			H = preset[1] - this_.Mdouble;
			this_.formW = W = Math.round(W);
			this_.formH = H = Math.round(H);
			this_.formAllW = W + this_.Mdouble;
			this_.formAllH = H + this_.Mdouble;
			setPreviewWH(this_, this_.artworkW, this_.artworkH);
			this_.formParent = arg.form.offsetParent;
			this_.et();
			this_.setinitial(arg);
			/*进入编辑状态才切换成单图遮罩，选图界面继续沿用原黑遮罩外观*/
			setCropMaskActive(this_, true);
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
					/*同步记录当前位置，缩放图片时才能原样保持，而不是跳回上一次的位置*/
					this_.saveL = iL + this_.relatL;
					this_.saveT = iT + this_.relatT;
					this_.MovePhoto(true, 0, 0);
				}
			});
			this_.MoveDivEve = function() {
				str.delDownEve();
			};
			/*交给 CSS 决定布局：桌面 flex、移动端 grid*/
			arg.Shearbar.style.display = "";
			arg.SelectBox.style.visibility = "hidden";
			/*进入编辑界面后截取区恢复方角，圆角只用于初始选图界面*/
			removeClass(arg.scope, "sp-select-mode");
			this_.zoom();
			/*载图进入编辑界面：按特效栏/预览占位重新收缩一次，初始界面不预留这些宽度*/
			this_.ResponsiveLayout(getContainerWidth(arg.container));
			if (arg.loadTip) {
				this_.pointhandle(2e3, 10, "可以拖动或拉伸蓝边框进行截图", 3, TIP_COLORS.success, "#fff");
			} else {
				/*不显示导入成功提示时，顺手收起“正在创建截图环境”的加载提示*/
				this_.pointhandle(-1, 0, "");
			}
			if (typeof done === "function") done(image);
			relatImgUrl = null;
			ImgUrl = null;
		};
		image.onerror = function() {
			var message = "无法读取图片";
			if (loadToken !== this_._loadToken) {
				image.onload = image.onerror = null;
				image = null;
				return;
			}
			/*加载失败时清掉上一轮可能遗留的 GIF 静态冻结标记*/
			this_._freezeGifFirstFrame = false;
			/*新压缩图没载入成功时丢弃它携带的原图，避免保存旧图时误用新图作为基准*/
			if (relatImgUrl === this_.HTML5.BOLBID) releaseOriginalSource(this_.HTML5);
			this_.pointhandle(0, 10, message, 0, TIP_COLORS.error, "#fff");
			this_.emitError("load", "LOAD_ERROR", "无法读取图片。请检查图片路径或 relativeUrl；AVIF / JXL 等新格式需要浏览器本身支持解码", {
				url: errorUrlText(relatImgUrl)
			});
			if (typeof done === "function") done(false);
		};
		this.pointhandle(0, 1, "图片已加载，正在创建截图环境，请稍等........", 1, TIP_COLORS.wait, "#fff");
		/*立即开始解码图片，不再等待提示动画的定时器，避免后台标签页被节流*/
		if (loadToken !== this_._loadToken) return;
		/*远端 GIF 同样按 HTML5ZIP 压缩，失败时回退原始地址*/
		if (this._gifRemoteUrl) {
			compressGifSource(this, this.arg.HTML5ZIP, function(blob) {
				var URLFun, url;
				if (loadToken !== this_._loadToken || this_._destroyed) return;
				if (blob) {
					URLFun = this_.HTML5.URL || window.URL;
					if (URLFun && typeof URLFun.createObjectURL === "function") {
						url = URLFun.createObjectURL(blob);
						/*压缩图只用于编辑预览；_gifRemoteUrl 保留原地址，保存时仍读取原 GIF*/
						this_._gifUrl = url;
						this_.HTML5.BOLBID = url;
						relatImgUrl = url;
					}
				}
				image.src = relatImgUrl;
			});
			return true;
		}
		/*普通 URL 图片也按 HTML5ZIP 压缩；blob/data 预览、GIF、HEIC 不走这里*/
		if (this.arg.HTML5ZIP && !isGifUrl(relatImgUrl) && !isHeicUrl(relatImgUrl) &&
			!/^(blob|data):/i.test(String(relatImgUrl)) && typeof window.fetch === "function") {
			var urlType = this.getImageType(relatImgUrl);
			if (urlType !== "image/png" && urlType !== "image/webp") urlType = "image/jpeg";
			/*saveImgType 强制时，压缩预览也直接用目标格式，保证所见即所得*/
			urlType = saveImgMime(forcedSaveType, urlType);
			this.zipRemoteImage(relatImgUrl, urlType, function(previewUrl, compressed) {
				if (loadToken !== this_._loadToken || this_._destroyed) return;
				this_.HTML5.ImagesType = urlType;
				/*只有真正压缩/重编码时才使用 Blob 预览；未压缩保留原始地址显示*/
				if (!compressed) previewUrl = relatImgUrl;
				relatImgUrl = previewUrl;
				this_.runImgUrl = [previewUrl, null, true];
				image.src = previewUrl;
			}, function() {
				if (loadToken !== this_._loadToken || this_._destroyed) return;
				image.src = relatImgUrl;
			});
			return true;
		}
		image.src = relatImgUrl;
		return true;
	},
	/*桌面拍照结果按 HTML5ZIP 处理后再进入裁剪流程；原拍照图保留给保存*/
	loadCapturedImage: function(dataUrl) {
		var this_ = this,
			zip = this.arg.HTML5ZIP;
		this.HTML5.ImagesType = saveImgMime(resolveForcedSaveType(this.arg, "image/jpeg"), "image/jpeg");
		if (!zip) {
			this.run(dataUrl);
			return;
		}
		zipSourcePreview({
			html5: this.HTML5,
			source: dataUrl,
			zip: zip,
			type: this.HTML5.ImagesType,
			pending: true,
			guard: function() {
				return !this_._destroyed;
			},
			success: function(preview) {
				this_.run(preview);
			},
			fail: function() {
				this_.run(dataUrl);
			}
		});
	},
	/*普通 URL 图片按 HTML5ZIP：下载 → Blob → DataURL → zipImg；失败交给调用方回退直连*/
	zipRemoteImage: function(url, type, success, fail) {
		var this_ = this;
		if (typeof window.fetch !== "function" || !window.FileReader) {
			fail();
			return;
		}
		window.fetch(url).then(function(response) {
			if (!response || !response.ok) throw new Error("HTTP " + (response ? response.status : ""));
			return response.blob();
		}).then(function(blob) {
			zipSourcePreview({
				html5: this_.HTML5,
				source: blob,
				zip: this_.arg.HTML5ZIP,
				type: type,
				originalBlob: blob,
				success: success,
				fail: fail
			});
		}).then(null, function() {
			fail();
		});
	},
	/*把 HEIC 解码出的 PNG 当成普通图片：按 HTML5ZIP 生成预览，并保留无损 PNG 基准*/
	loadConvertedPng: function(instance, pngBlob, success, fail) {
		var html5 = instance.HTML5,
			heicForced = resolveForcedSaveType(instance.arg, "image/heic");
		/*PNG 只作为加载/裁剪基准，截图输出默认用 JPEG；saveImgType 强制时按强制格式*/
		html5.ImagesType = saveImgMime(heicForced, "image/jpeg");
		if (!window.FileReader) {
			fail(new Error("当前浏览器不支持读取 HEIC 图片"));
			return;
		}
		zipSourcePreview({
			html5: html5,
			source: pngBlob,
			zip: instance.arg.HTML5ZIP,
			type: saveImgMime(heicForced, "image/png"),
			originalBlob: pngBlob,
			success: success,
			fail: function(reason) {
				fail(new Error(reason === "read" ? "HEIC 图片读取失败" : "HEIC 图片转换失败"));
			}
		});
	},
	/*按地址导入 HEIC / HEIF：先下载并转成 PNG，再按普通图片走 HTML5ZIP 和裁剪流程*/
	loadHeicUrl: function(url, loadToken, SetPro, skipAfterLoad, done) {
		var this_ = this,
			base = this.arg.relativeUrl;
		if (typeof window.fetch !== "function") {
			this.SendUserMsg("当前浏览器不支持读取 HEIC 图片", 5e3, 0, TIP_COLORS.error, "#fff", false);
			this.emitError("load", "HEIC_UNSUPPORTED", "当前浏览器不支持读取 HEIC 图片", {
				url: url
			});
			if (typeof done === "function") done(false);
			return;
		}
		this.SendUserMsg("正在转换 HEIC 图片，请稍等...", 0, 1, TIP_COLORS.wait, "#fff", true, true);
		window.fetch(url).then(function(response) {
			if (!response || !response.ok) throw new Error("HTTP " + (response ? response.status : ""));
			return response.blob();
		}).then(function(blob) {
			if (this_._destroyed || loadToken !== this_._loadToken) return;
			convertHeic(blob, base, function(convertedBlob) {
				if (this_._destroyed || loadToken !== this_._loadToken) return;
				this_.loadConvertedPng(this_, convertedBlob, function(DataUrl) {
					if (this_._destroyed || loadToken !== this_._loadToken) return;
					this_.run(DataUrl, done, SetPro, skipAfterLoad);
				}, function() {
					if (this_._destroyed || loadToken !== this_._loadToken) return;
					this_.HTML5.Images = false;
					this_.SendUserMsg("HEIC 图片转换失败，请改用 JPG / PNG 图片", 5e3, 0, TIP_COLORS.error, "#fff", false);
					this_.emitError("load", "HEIC_DECODE_ERROR", "HEIC 图片转换失败，请改用 JPG / PNG 图片");
					if (typeof done === "function") done(false);
				});
			}, function(error) {
				if (this_._destroyed || loadToken !== this_._loadToken) return;
				this_.HTML5.Images = false;
				this_.SendUserMsg("HEIC 图片转换失败，请改用 JPG / PNG 图片", 5e3, 0, TIP_COLORS.error, "#fff", false);
				this_.emitError("load", "HEIC_DECODE_ERROR", "HEIC 图片转换失败，请改用 JPG / PNG 图片", error);
				if (typeof done === "function") done(false);
			});
		}).then(null, function(error) {
			if (this_._destroyed || loadToken !== this_._loadToken) return;
			this_.HTML5.Images = false;
			this_.SendUserMsg("HEIC 图片读取失败，请检查图片地址或跨域设置", 5e3, 0, TIP_COLORS.error, "#fff", false);
			this_.emitError("load", "HEIC_LOAD_ERROR", "HEIC 图片读取失败，请检查图片地址或跨域设置", error);
			if (typeof done === "function") done(false);
		});
	},
	/*从外部 input 的 File 对象导入图片：自动校验类型/大小，按 HTML5ZIP 压缩后载入；callback 收到加载完成的图片对象或 false*/
	loadFile: function(file, callback) {
		var this_ = this,
			loadToken,
			fileType = file && file.type ? String(file.type).toLowerCase().split(";")[0].replace(RE_TRIM, "") : "",
			heic,
			type,
			forcedSaveType,
			allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/jxl", "image/apng", "image/bmp"],
			maxSize;
		if (!this.arg || this._destroyed) {
			if (typeof callback === "function") callback(false);
			return false;
		}
		releaseLocalResults(this);
		loadToken = this._loadToken = (this._loadToken || 0) + 1;
		maxSize = this.arg.HTML5FilesSize * 1024 * 1024;

		function fail(message, code, detail) {
			this_.SendUserMsg(message, 5e3, 0, TIP_COLORS.error, "#fff", false);
			this_.emitError("load", code || "LOAD_ERROR", message, detail);
			if (typeof callback === "function") callback(false);
			return false;
		}

		function readSource(source, originalBlob) {
			zipSourcePreview({
				html5: this_.HTML5,
				source: source,
				zip: this_.arg.HTML5ZIP,
				type: type,
				originalBlob: originalBlob,
				pending: true,
				guard: function() {
					/*并发选择时旧读取结果直接丢弃*/
					return loadToken === this_._loadToken;
				},
				success: function(DataUrl) {
					this_.run(DataUrl, callback);
				},
				fail: function(reason) {
					if (reason === "read") {
						fail("图片读取失败，请重试", "READ_ERROR");
					} else {
						fail("图片解码失败，可能格式不受支持或文件已损坏，请改用 JPG / PNG", "DECODE_ERROR");
					}
				}
			});
		}

		fileType === "image/jpg" && (fileType = "image/jpeg");
		fileType === "image/x-jxl" && (fileType = "image/jxl");
		fileType === "image/x-ms-bmp" && (fileType = "image/bmp");
		fileType === "image/avif-sequence" && (fileType = "image/avif");
		if (!fileType || fileType === "application/octet-stream") {
			fileType = getImageTypeByName(file && file.name) || fileType;
		}
		heic = isHeicType(fileType) || isHeicName(file && file.name);
		/*saveImgType：按源格式决定最终输出格式；GIF 强制静态时跳过 gif 模块，按普通图片重编码第一帧*/
		forcedSaveType = resolveForcedSaveType(this.arg, heic ? "image/heic" : fileType);
		/*HEIC 解码后就是 PNG，直接按 PNG 走正常图片流程；AVIF、JXL、APNG、BMP 用 JPEG 输出*/
		type = saveImgMime(forcedSaveType, heic || fileType === "image/png" || fileType === "image/webp" ? "image/png" : "image/jpeg");
		if (!file || typeof file.size !== "number" || !isFinite(file.size)) {
			return fail("请选择一个图片文件", "INVALID_FILE", file || null);
		}
		/*先按真实 MIME 排除明确的非图片类型（text/plain 等），避免被误报成“白名单不允许”；
		  通用二进制 MIME 交给扩展名白名单和浏览器解码，兼容 imageTypes 自定义格式*/
		var mimeIsImage = /^image\//i.test(fileType),
			mimeGeneric = !fileType || fileType === "application/octet-stream";
		if (!heic && fileType && (
			(!mimeIsImage && !mimeGeneric) ||
			(!this.arg.imageTypes && allowedTypes.indexOf(fileType) === -1)
		)) {
			return fail("请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片", "UNSUPPORTED_TYPE", {
				fileName: file.name || "",
				fileType: fileType,
				size: file.size
			});
		}
		var fileExt = getImageExtension(file && file.name) || getExtensionByType(fileType);
		if (this.arg.imageTypes && (!fileExt || this.arg.imageTypes.indexOf(fileExt) === -1)) {
			return fail("当前仅允许导入：" + imageTypesText(this.arg.imageTypes), "TYPE_NOT_ALLOWED", {
				fileName: file.name || "",
				fileType: fileType,
				allowed: this.arg.imageTypes
			});
		}
		if (file.size <= 0) {
			return fail("不能选择空字节文件", "EMPTY_FILE");
		}
		if (file.size > maxSize) {
			return fail("图片不能大于" + Math.round(maxSize / 1024 / 1024) + "M", "FILE_TOO_LARGE", {
				size: file.size,
				maxSize: maxSize
			});
		}
		if (!window.FileReader) {
			return fail("当前浏览器不支持读取本地图片", "READER_UNSUPPORTED");
		}
		/*GIF 保留动画，同时按 HTML5ZIP 压缩尺寸；处理失败时回退原文件；强制静态格式时走普通图片流程*/
		if (fileType === "image/gif" && !forcedSaveType) {
			var URLFun = this.HTML5.URL || window.URL,
				objectUrl,
				thisGif = this;
			if (!URLFun || typeof URLFun.createObjectURL !== "function") {
				return fail("当前浏览器不支持 GIF 动画", "GIF_UNSUPPORTED");
			}
			releaseGifEffect(this);
			if (this._gifUrl && URLFun.revokeObjectURL) {
				URLFun.revokeObjectURL(this._gifUrl);
				this._gifUrl = false;
			}
			objectUrl = URLFun.createObjectURL(file);
			this.HTML5.ImagesType = "image/gif";
			this._gifSource = file;
			this._gifUrl = objectUrl;
			this._gifRemoteUrl = false;
			this._gifFrames = null;
			this.HTML5.BOLBID = objectUrl;
			compressGifSource(this, this.arg.HTML5ZIP, function(blob) {
				if (loadToken !== thisGif._loadToken || thisGif._destroyed) return;
				if (blob) {
					if (thisGif._gifUrl && URLFun.revokeObjectURL) URLFun.revokeObjectURL(thisGif._gifUrl);
					objectUrl = URLFun.createObjectURL(blob);
					/*压缩图只用于编辑预览；_gifSource 仍保留原文件，保存以原图为来源*/
					thisGif._gifUrl = objectUrl;
					thisGif.HTML5.BOLBID = objectUrl;
				}
				thisGif.run(objectUrl, callback);
			});
			return true;
		}
		/*强制静态的 GIF 切断动画源，保存不再走回 gif 模块*/
		if (fileType === "image/gif" && forcedSaveType) detachGifAnimation(this, false);
		/*HEIC 的 PNG 只作为加载/裁剪基准，截图输出默认 JPEG；saveImgType 强制时按强制格式*/
		this.HTML5.ImagesType = saveImgMime(forcedSaveType, heic ? "image/jpeg" : type);
		if (heic) {
			this.SendUserMsg("正在转换 HEIC 图片，请稍等...", 0, 1, TIP_COLORS.wait, "#fff", true, true);
			convertHeic(file, this.arg.relativeUrl, function(convertedBlob) {
				if (loadToken !== this_._loadToken || this_._destroyed) return;
				readSource(convertedBlob, convertedBlob);
			}, function(error) {
				if (loadToken !== this_._loadToken || this_._destroyed) return;
				fail("HEIC 图片转换失败，请改用 JPG / PNG 图片", "HEIC_DECODE_ERROR", error);
			});
			return true;
		}
		/*强制静态的 GIF 不保留原始动图作为保存基准，保存统一使用重编码后的首帧静态图*/
		readSource(file, fileType === "image/gif" && forcedSaveType ? null : file);
		return true;
	},
	on: function(name, fun) {
		if (typeof fun === "function") {
			var key = "ev:" + String(name);
			(this._events[key] || (this._events[key] = [])).push(fun);
		}
		return this;
	},
	emit: function(name, data) {
		var list = this._events["ev:" + String(name)],
			i;
		if (Object.prototype.toString.call(list) === "[object Array]") {
			/*复制一份再遍历：监听器内部新增/移除监听不会影响本次触发*/
			list = list.slice();
			for (i = 0; i < list.length; i++) {
				try {
					list[i].call(this, data);
				} catch (error) {
					/*单个监听器异常不影响其他监听器和插件后续流程*/
					window.console && window.console.error && window.console.error("ShearPhoto 事件回调执行失败：", error);
				}
			}
		}
		return this;
	},
	getImageType: function(url) {
		var ext = getImageExtension(url);
		return ext ? (getImageTypeByName("x." + ext) || "image/jpeg") : "image/jpeg";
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
			container = arg.container,
			html, wrap, q, dom, i,
			effectsOn = arg.HTML5Effects !== false,
			imageAccept = getImageAccept(arg.imageTypes),
			effectList = EFFECT_LIST,
			effectsHTML = "",
			albumHTML, albumItems = [];
		if (typeof container === "string") container = document.getElementById(container) || document.querySelector(container);
		else if (container && container.jquery) container = container[0];
		if (!container || typeof container.appendChild !== "function") throw new Error("ShearPhoto: 请为 init 提供有效的 container");
		arg.container = container;
		for (i = 0; i < effectList.length; i++) {
			effectsHTML += '<a href="javascript:;" StrEvent="' + effectList[i][0] + '"' + (i === 0 ? ' class="Aclick"' : "") + '>' + effectList[i][1] + "</a>";
		}
		albumHTML = buildAlbumMarkup(arg.album, albumItems);
		/*以实际渲染的有效项为准，点击与追加导入都直接读 arg.album*/
		arg.album = albumItems;
		html =
			'<div class="sp-loading" id="' + p + 'loading">程序加载中......</div>' +
			'<div class="sp-root" id="' + p + 'root">' +
			'<div class="Effects sp-effects" id="' + p + 'Effects" autocomplete="off">' +
			'<strong class="EffectsStrong sp-effects-strong">截图效果</strong>' + effectsHTML +
			'</div>' +
			'<div class="primary sp-primary">' +
			'<div class="sp-scope sp-select-mode" id="' + p + 'main">' +
			'<div class="point"></div>' +
			'<div class="sp-selectbox" id="' + p + 'SelectBox">' +
			'<form id="' + p + 'ShearPhotoForm" enctype="multipart/form-data" method="post">' +
			'<input name="shearphoto" type="hidden" value="我要传参数" autocomplete="off">' +
			'<a href="javascript:;" class="sp-selectimage" id="' + p + 'selectImage">' +
			'<input type="file" name="upImg" accept="' + imageAccept + '" autocomplete="off" />' +
			'<svg class="sp-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
			/*图片右上角带加号，表达“添加 / 选择图片”*/
			'<path d="M16 5h6"></path>' +
			'<path d="M19 2v6"></path>' +
			'<path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"></path>' +
			'<path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>' +
			'<circle cx="9" cy="9" r="2"></circle>' +
			'</svg>' +
			'<span class="sp-entry-text">' + escapeAttribute(arg.selectImageText) + '</span>' +
			'</a>' +
			'</form>' +
			'<a href="javascript:;" class="sp-photoloading" id="' + p + 'PhotoLoading">' +
			'<svg class="sp-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
			'<rect x="6" y="2" width="16" height="16" rx="3"></rect>' +
			'<path d="M18 22H4a2 2 0 0 1-2-2V6"></path>' +
			'<circle cx="12" cy="8" r="2"></circle>' +
			'<path d="M22 13l-1.3-1.3a2 2 0 0 0-2.83 0L12.6 17"></path>' +
			'</svg>' +
			'<span class="sp-entry-text">' + escapeAttribute(arg.albumText) + '</span>' +
			'</a>' +
			'<a href="javascript:;" class="sp-camerasimage" id="' + p + 'camerasImage">' +
			'<svg class="sp-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
			'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>' +
			'<circle cx="12" cy="13" r="3.4"></circle>' +
			'</svg>' +
			'<span class="sp-entry-text">' + escapeAttribute(arg.cameraText) + '</span>' +
			'</a>' +
			'</div>' +
			'<div class="sp-relat" id="' + p + 'relat">' +
			'<div class="sp-movebox' + (resolveAllowResize(arg) === false ? ' sp-no-resize' : '') + '" id="' + p + 'movebox">' +
			'<div class="sp-smallbox" id="' + p + 'smallbox">' +
			'<svg class="sp-dash" id="' + p + 'dashSvg" aria-hidden="true"><rect id="' + p + 'dashRect" x="0.5" y="0.5"></rect></svg>' +
			'</div>' +
			'<i class="sp-handle sp-h-br" id="' + p + 'BottomRight"></i>' +
			'<i class="sp-handle sp-h-tr" id="' + p + 'TopRight"></i>' +
			'<i class="sp-handle sp-h-bl" id="' + p + 'Bottomleft"></i>' +
			'<i class="sp-handle sp-h-tl" id="' + p + 'Topleft"></i>' +
			'<i class="sp-handle sp-h-tm" id="' + p + 'Topmiddle"></i>' +
			'<i class="sp-handle sp-h-lm" id="' + p + 'leftmiddle"></i>' +
			'<i class="sp-handle sp-h-rm" id="' + p + 'Rightmiddle"></i>' +
			'<i class="sp-handle sp-h-bm" id="' + p + 'Bottommiddle"></i>' +
			'</div>' +
			'<img src="' + BLANK_IMAGE + '" class="BigImg sp-bigimg" />' +
			'</div>' +
			'</div>' +
			'<div style="clear: both"></div>' +
			'<div class="sp-shearbar" id="' + p + 'Shearbar">' +
			'<a class="sp-leftrotate" id="' + p + 'LeftRotate" href="javascript:;">' + rotateButtonIcon(true) + ' 向左旋转</a>' +
			/*缩放条两侧的放大镜：左减号缩小，右加号放大*/
			'<div class="sp-zoomgroup" id="' + p + 'ZoomGroup">' +
			'<a class="sp-zoombtn sp-zoomout" id="' + p + 'ZoomOut" href="javascript:;" title="缩小" aria-label="缩小">' +
			zoomButtonIcon(false) +
			'</a>' +
			'<div class="ZoomDist sp-zoomdist" id="' + p + 'ZoomDist">' +
			'<div class="sp-zoomcentre" id="' + p + 'Zoomcentre"></div>' +
			'<div class="sp-zoombar" id="' + p + 'ZoomBar"></div>' +
			'<span class="progress sp-progress"></span>' +
			'</div>' +
			'<a class="sp-zoombtn sp-zoomin" id="' + p + 'ZoomIn" href="javascript:;" title="放大" aria-label="放大">' +
			zoomButtonIcon(true) +
			'</a>' +
			'</div>' +
			'<a class="sp-rightrotate" id="' + p + 'RightRotate" href="javascript:;">向右旋转' + rotateButtonIcon(false) + '</a>' +
			'<p class="Psava sp-psava">' +
			'<a class="sp-againimg" id="' + p + 'againIMG" href="javascript:;">重新选择</a>' +
			'<a class="sp-saveshear" id="' + p + 'saveShear" href="javascript:;">保存截图</a>' +
			'</p>' +
			'</div>' +
			'</div>' +
			'<div style="clear: both"></div>' +
			'</div>' +
			'<div class="sp-photoalbum" id="' + p + 'photoalbum">' +
			'<h1>' + escapeAttribute(arg.albumTitle) + '</h1>' +
			'<i class="sp-close" id="' + p + 'close"></i>' +
			'<ul>' + albumHTML + '</ul>' +
			'<span class="sp-album-scroll" id="' + p + 'albumScroll"><i></i></span>' +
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
			albumScroll: q("albumScroll"),
			PhotoLoading: q("PhotoLoading"),
			camerasImage: q("camerasImage"),
			scope: q("main"),
			relat: q("relat"),
			smallbox: q("smallbox"),
			Shearbar: q("Shearbar"),
			LeftRotate: q("LeftRotate"),
			RightRotate: q("RightRotate"),
			ZoomGroup: q("ZoomGroup"),
			ZoomOut: q("ZoomOut"),
			ZoomIn: q("ZoomIn"),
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
			dashSvg: q("dashSvg"),
			dashRect: q("dashRect")
		};
		dom.ImgMain = dom.relat.getElementsByTagName("img")[0];
		/*相册列表/标题节点只查一次，布局和滚动条共用*/
		dom.albumList = dom.photoalbum.getElementsByTagName("ul")[0];
		dom.albumTitle = dom.photoalbum.getElementsByTagName("h1")[0];
		dom.albumEntryText = dom.PhotoLoading.getElementsByTagName("span")[0];
		arg.scope = dom.scope;
		arg.relat = dom.relat;
		arg.form = dom.smallbox;
		arg.ImgMain = dom.ImgMain;
		/*常用节点的 style 引用只取一次，拖动/缩放时直接复用*/
		arg.ImgMainStyle = dom.ImgMain.style;
		arg.FormStyle = dom.smallbox.style;
		arg.RelatStyle = dom.relat.style;
		arg.ZoomDist = dom.ZoomDist;
		arg.ZoomBar = dom.ZoomBar;
		arg.to = dom.to;
		arg.DashSvg = dom.dashSvg;
		arg.DashRect = dom.dashRect;
		arg.SelectBox = dom.SelectBox;
		arg.Shearbar = dom.Shearbar;
		arg.Effects = effectsOn ? dom.Effects : false;
		/*关闭特效时直接移除特效栏，避免页面上留下空白列和可点击节点*/
		if (!effectsOn && dom.Effects && dom.Effects.parentNode) {
			dom.Effects.parentNode.removeChild(dom.Effects);
		}
	},
	bindUI: function() {
		var this_ = this,
			arg = this.arg,
			dom = this.dom,
			up, upfileInput;
		/*按参数先移除不需要的节点，后续绑定遇到空节点由 addEventSafe 统一跳过*/
		if (arg.hideSaveAndAgain && dom.saveShear && dom.saveShear.parentNode) {
			/*按钮外层容器只包含这两个按钮，整块移除避免留下空白占位*/
			removeNode(dom.saveShear.parentNode);
			dom.againIMG = dom.saveShear = null;
		}
		if (arg.hideRotateAndZoom) {
			removeNode(dom.LeftRotate);
			removeNode(dom.RightRotate);
			/*整组移除，放大镜按钮不能单独留在工具栏里*/
			removeNode(dom.ZoomGroup || dom.ZoomDist);
			dom.LeftRotate = dom.RightRotate = dom.ZoomGroup = dom.ZoomOut = dom.ZoomIn = dom.ZoomDist = dom.ZoomBar = null;
			arg.ZoomDist = arg.ZoomBar = false;
		}
		this._bindUIStep = "start";
		arg.UpFun || (arg.UpFun = function() {
			this_.MoveDiv && this_.MoveDiv.DivWHFun();
		});
		this.addEvent(dom.saveShear, "click", function() {
			this_.SendServer(arg.extraParams);
		});
		this.addEvent(dom.LeftRotate, "click", function() {
			this_.Rotate("left");
		});
		this.addEvent(dom.RightRotate, "click", function() {
			this_.Rotate("right");
		});
		this.addEvent(dom.ZoomOut, "click", function() {
			this_.Zoom(1 / 1.2);
		});
		this.addEvent(dom.ZoomIn, "click", function() {
			this_.Zoom(1.2);
		});
		this.addEvent(dom.againIMG, "click", function() {
			this_.again();
			this_.pointhandle(3e3, 10, "已取消！重新选择", 2, TIP_COLORS.info, "#fff");
		});
		this._bindUIStep = "frameUpImg";
		/*不依赖 HTMLFormElement 的命名属性：部分 Safari 版本对表单内嵌 <a> 的文件控件
		  存在解析/命名访问差异，直接从选图节点取 input，避免 init 在这里中断*/
		upfileInput = dom.selectImage && dom.selectImage.getElementsByTagName
			? dom.selectImage.getElementsByTagName("input")[0]
			: null;
		up = this.up = new window.ShearPhoto.frameUpImg({
			FORM: dom.form,
			upfile: upfileInput,
			UpType: arg.imageTypes === false ? DEFAULT_UP_TYPES : arg.imageTypes,
			accept: getImageAccept(arg.imageTypes),
			HTML5: this.HTML5,
			HTML5FilesSize: arg.HTML5FilesSize,
			HTML5ZIP: arg.HTML5ZIP,
			instance: this_,
			erro: function(msg) {
				this_.pointhandle(3e3, 10, msg, 0, TIP_COLORS.error, "#fff");
			},
			fileClick: function() {
				this_.pointhandle(-1);
			},
			preced: function(fun) {
				dom.photoalbum.style.display = "none";
				this_.closeCamera();
				this_.pointhandle(0, 10, "正在为你加载图片，请你稍等哦......", 1, TIP_COLORS.wait, "#fff", fun);
			}
		});
		this._bindUIStep = "up.run";
		up.run(function(data, True) {
			True || (data = window.ShearPhoto.JsonString.StringToJson(data));
			if (data === false) {
				this_.SendUserMsg("错误：请保证后端环境运行正常", 5e3, 0, TIP_COLORS.error, "#fff", true, true);
				return;
			}
			if (data["erro"]) {
				this_.SendUserMsg("错误：" + data["erro"], 5e3, 0, TIP_COLORS.error, "#fff", true, true);
				return;
			}
			this_.run(data["success"]);
		});
		/*非安全环境（如局域网 HTTP 的 iPhone）没有 getUserMedia，
		触摸设备用带 capture 的文件输入直接盖在拍照按钮上，真实点击唤起系统相机；
		桌面端浏览器在 HTTP 下无法调用摄像头，不再弹出文件选择，改为提示改用 localhost 或 HTTPS*/
		this._bindUIStep = "camera";
		var noCamera = window.isSecureContext === false || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia,
			isTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints || 0) > 0;
		if (arg.camera === false) {
			/*主动关闭拍摄照片功能*/
			dom.camerasImage.style.display = "none";
		} else if (noCamera && isTouch) {
			var camInput = document.createElement("input");
			camInput.type = "file";
			/*可选类型与内置选图保持一致，同样跟随 imageTypes*/
			/*imageAccept 是 buildDOM 的局部变量，这里必须重新计算，否则 HTTP + 触摸设备
			  （真实 iPhone 局域网访问）会在此处抛 ReferenceError，init 永远停在加载层*/
			camInput.accept = getImageAccept(arg.imageTypes);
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
		this._bindUIStep = "album";
		var albumList = dom.albumList,
			albumScroll = dom.albumScroll,
			albumThumb = albumScroll && albumScroll.getElementsByTagName("i")[0];
		/*移动端系统滚动条默认隐藏，用自定义轨道/滑块保证相册始终能看出可滚动*/
		this._updateAlbumScroll = function() {
			if (!albumList || !albumScroll || !albumThumb) return;
			var scrollable = albumList.scrollHeight - albumList.clientHeight,
				trackH, thumbH, maxTop;
			if (scrollable <= 1) {
				albumScroll.style.display = "none";
				return;
			}
			albumScroll.style.display = "block";
			trackH = albumScroll.clientHeight;
			if (!(trackH > 0)) return;
			thumbH = Math.max(24, Math.round(trackH * albumList.clientHeight / albumList.scrollHeight));
			albumThumb.style.height = thumbH + "px";
			maxTop = Math.max(0, trackH - thumbH);
			albumThumb.style.top = Math.round(albumList.scrollTop / scrollable * maxTop) + "px";
		};
		if (albumList) this.addEvent(albumList, "scroll", this._updateAlbumScroll);
		bindAlbumItems(this_);
		this._bindUIStep = "entries";
		/*相册列表为空时隐藏相册入口，剩余入口由 CSS 弹性布局自动居中*/
		syncAlbumEntry(this_);
		this._bindUIStep = "handlers";
		dom.PhotoLoading.onclick = function() {
			dom.photoalbum.style.display = "block";
			refreshAlbumView(this_);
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
					this_.SendUserMsg("当前使用 HTTP 访问，浏览器禁止调用摄像头，请改用 http://localhost 或 HTTPS 地址打开", 6e3, 0, TIP_COLORS.error, "#fff", true, true);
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
					this_.SendUserMsg("无法打开摄像头：" + (err.message || err), 5e3, 0, TIP_COLORS.error, "#fff", true, true);
				}
			});
		};
		dom.CamOk.onclick = function() {
			var shot;
			if (!this_.camera) return;
			shot = this_.camera.snap();
			this_.closeCamera();
			if (!shot) {
				this_.SendUserMsg("拍照失败，请重试", 3e3, 0, TIP_COLORS.error, "#fff", false);
				return;
			}
			this_.HTML5.ImagesType = "image/jpeg";
			this_.loadCapturedImage(shot.dataURL);
		};
		dom.setCam.onclick = function() {
			if (!this_.camera) return;
			this_.camera.switchCamera(function(err) {
				if (err) {
					this_.SendUserMsg("切换摄像头失败：" + (err.message || err), 3e3, 0, TIP_COLORS.error, "#fff", false);
				}
			});
		};
		dom.camClose.onclick = function() {
			this_.closeCamera();
		};
		this._bindUIStep = "done";
	},
	init: function(arg) {
		var relativeUrl,
			mobileUI,
			containerWidth,
			selectBoxRoot,
			rawImageTypes,
			entryConfig,
			defaults = window.ShearPhoto.defaults,
			key;
		if (typeof arg !== "object" || arg === null) throw new Error("ShearPhoto: init 参数无效");
		if (this.arg) throw new Error("ShearPhoto: 实例已初始化，如需重新初始化请先调用 destroy()");
		if (this._destroyed) throw new Error("ShearPhoto: 实例已销毁，请重新 new ShearPhoto");
		/*记录用户是否显式指定高度，默认高度在窄桌面下需要跟随宽度等比缩放*/
		if (arg._spHeightExplicit === undefined) {
			arg._spHeightExplicit = !(arg.scopeHeight === undefined || arg.scopeHeight === null || arg.scopeHeight === "");
		}
		for (key in defaults) {
			if (Object.prototype.hasOwnProperty.call(defaults, key) && arg[key] === undefined) {
				arg[key] = defaults[key];
			}
		}
		/*统一 imageTypes / excludeImageTypes 配置，最终白名单 = 支持类型 - 排除类型*/
		/*空数组是一次显式配置，表示所有类型都被排除；normalizeImageTypes 会把它归一成 false（全部允许），
		  这里必须保留空数组语义，否则 imageTypes: [] 会反向放开所有类型*/
		rawImageTypes = arg.imageTypes;
		arg.imageTypes = normalizeImageTypes(arg.imageTypes);
		if (Object.prototype.toString.call(rawImageTypes) === "[object Array]" && rawImageTypes.length === 0) {
			arg.imageTypes = [];
		}
		arg.excludeImageTypes = normalizeImageTypes(arg.excludeImageTypes);
		if (arg.excludeImageTypes) {
			arg.imageTypes = subtractImageTypes(arg.imageTypes === false ? DEFAULT_UP_TYPES : arg.imageTypes, arg.excludeImageTypes);
		}
		/*outputSizes 必填：数组长度决定上传数量，缺失或为空时直接报错，避免悄悄使用默认值*/
		if (arg.outputSizes === undefined || arg.outputSizes === null || arg.outputSizes === false ||
			(typeof arg.outputSizes === "number" && (!isFinite(arg.outputSizes) || arg.outputSizes < 0)) ||
			(typeof arg.outputSizes === "string" && arg.outputSizes.replace(RE_TRIM, "") === "") ||
			(Object.prototype.toString.call(arg.outputSizes) === "[object Array]" && arg.outputSizes.length === 0) ||
			(typeof arg.outputSizes !== "number" && typeof arg.outputSizes !== "string" && Object.prototype.toString.call(arg.outputSizes) !== "[object Array]")) {
			throw new Error("ShearPhoto: init 必须配置 outputSizes（输出尺寸上限数组，例如 [250, 100, 50]）");
		}
		arg.outputSizes = normalizeOutputSizes(arg.outputSizes);
		arg.HTML5ZIP = normalizeHTML5ZIP(arg.HTML5ZIP);
		/*最大档基准：只接受 output / native，其它值回退 defaults.baseTier*/
		if (arg.baseTier !== "output" && arg.baseTier !== "native") arg.baseTier = defaults.baseTier;
		arg.HTML5Quality = normalizeQuality(arg.HTML5Quality);
		arg.HTML5FilesSize = normalizePositiveNumber(arg.HTML5FilesSize, "HTML5FilesSize");
		arg.proportional = normalizeProportional(arg.proportional);
		arg.preview = normalizePreview(arg.preview);
		arg.Min = normalizePositiveNumber(arg.Min, "Min");
		arg.Max = normalizeMaxValue(arg.Max);
		if (typeof arg.Max === "number" && arg.Max < arg.Min) arg.Max = arg.Min;
		arg.mobileBreakpoint = normalizePositiveNumber(arg.mobileBreakpoint, "mobileBreakpoint");
		arg.mobileScopeWidth = normalizeNonNegativeNumber(arg.mobileScopeWidth, "mobileScopeWidth");
		arg.mobileScopeHeight = normalizeNonNegativeNumber(arg.mobileScopeHeight, "mobileScopeHeight");
		arg.mobileEffectsHeight = normalizeNonNegativeNumber(arg.mobileEffectsHeight, "mobileEffectsHeight");
		arg.Border = normalizeNonNegativeNumber(arg.Border, "Border");
		arg.backgroundOpacity = normalizeOpacity(arg.backgroundOpacity, "backgroundOpacity");
		if (typeof arg.backgroundColor !== "string") arg.backgroundColor = defaults.backgroundColor;
		if (typeof arg.BorderStyle !== "string") arg.BorderStyle = defaults.BorderStyle;
		if (typeof arg.BorderColor !== "string") arg.BorderColor = defaults.BorderColor;
		/*记录原始尺寸，窗口变化时据此重新计算，避免百分比被反复解析成像素*/
		if (arg._spBaseWidth === undefined) {
			arg._spBaseWidth = arg.scopeWidth;
			arg._spBaseHeight = arg.scopeHeight;
			arg._spBasePreview = Object.prototype.toString.call(arg.preview) === "[object Array]" ? arg.preview.slice(0) : arg.preview;
		}
		/*容器宽度只读一次，避免重复触发样式计算*/
		containerWidth = getContainerWidth(arg.container);
		/*特效栏显隐一次 pass 只算一次，向下复用*/
		var effectsShown = effectsVisible(arg),
			/*视口尺寸一次 pass 只读一次，resolve/fit/isMobile 共用*/
			viewportSize = [
				document.documentElement.clientWidth || window.innerWidth || 0,
				document.documentElement.clientHeight || window.innerHeight || 0
			];
		/*初始选图界面还没有特效栏和预览，不预留这两块宽度*/
		resolveScopeSize(arg, containerWidth, viewportSize, 0);
		mobileUI = fitViewport(arg, containerWidth, effectsShown, viewportSize);
		arg.mobileUI = mobileUI;
		/*relativeUrl 必填：不从 defaults 取空值兜底，缺失或为空直接报错*/
		if (typeof arg.relativeUrl !== "string") {
			throw new Error("ShearPhoto: relativeUrl 为必填项，请传入静态资源目录，例如 \"shearphoto_common/static/\"");
		}
		relativeUrl = arg.relativeUrl.replace(RE_TRIM, "");
		/*relativeUrl 必填，避免自动推断导致资源路径在不同部署环境出错*/
		if (!relativeUrl) throw new Error("ShearPhoto: relativeUrl 为必填项，请传入静态资源目录，例如 \"shearphoto_common/static/\"");
		arg.relativeUrl = relativeUrl.charAt(relativeUrl.length - 1) === "/" ? relativeUrl : relativeUrl + "/";
		if (typeof arg.uploadUrl !== "string") arg.uploadUrl = defaults.uploadUrl;
		arg.uploadUrl = arg.uploadUrl.replace(RE_TRIM, "");
		arg.localSave = !!arg.localSave;
		arg.saveImgType = normalizeSaveImgType(arg.saveImgType) || defaults.saveImgType;
		/*三个入口的文案与显隐：文案就写在原来的显隐参数里，保持参数数量不变*/
		entryConfig = normalizeEntryConfig(arg.selectImage, "选择图片");
		arg.selectImage = entryConfig.show;
		arg.selectImageText = entryConfig.text;
		entryConfig = normalizeEntryConfig(arg.camera, "拍摄照片");
		arg.camera = entryConfig.show;
		arg.cameraText = entryConfig.text;
		entryConfig = normalizeAlbumConfig(arg.album, "相册选取", "点击图片即可载入截图");
		arg.album = entryConfig.list;
		arg.albumShow = entryConfig.show;
		arg.albumText = entryConfig.text;
		/*弹窗标题并入 album 配置，不再单独占用顶层参数*/
		arg.albumTitle = entryConfig.title;
		arg.hideSaveAndAgain = !!arg.hideSaveAndAgain;
		arg.hideRotateAndZoom = !!arg.hideRotateAndZoom;
		arg.allowResize = arg.allowResize !== false;
		arg.mobileAllowResize = followsGlobal(arg.mobileAllowResize) ? "auto" : arg.mobileAllowResize !== false;
		arg.mobilePinch = arg.mobilePinch !== false;
		arg.loadTip = arg.loadTip !== false;
		arg.roundCrop = !!arg.roundCrop;
		if (arg.mobileRoundCrop !== true && arg.mobileRoundCrop !== false && arg.mobileRoundCrop !== "auto") {
			arg.mobileRoundCrop = defaults.mobileRoundCrop;
		}
		if (arg.mobilePreviewRound !== true && arg.mobilePreviewRound !== false && arg.mobilePreviewRound !== "auto") {
			arg.mobilePreviewRound = defaults.mobilePreviewRound;
		}
		/*强制使用 HTML5，本地压缩、本地截图后直接提交*/
		this.HTML5.IfHTML5(this.transform, true);
		if (!this.HTML5.canvas) throw new Error("ShearPhoto: 当前浏览器不支持 HTML5 上传，请升级浏览器");
		/*container 必填，由 buildDOM 统一校验并挂载；缺失时直接报错*/
		this.buildDOM(arg);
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
			if (effectsShown) addClass(widget, "sp-mobile-effects");
			if (arg.mobilePreview) addClass(widget, "sp-mobile-preview");
			if (widget && arg.mobileEffectsHeight > 0) {
				widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
			}
			syncMobileRowWidth(arg, widget, effectsShown);
			syncMobileSelectSize(arg, widget);
		}
		if (!arg.scope) throw new Error("ShearPhoto: 缺少 container 或 scope 对象");
		this.arg = arg;
		/*按参数与当前断点确定截框形状（圆形/矩形）*/
		syncRoundCropState(this);
		/*供预览/特效面板切换显示状态时回调，重新计算移动端宽度*/
		arg._spInstance = this;
		/*支持在 init 里直接传 complete 回调；也保留 photo.complete = fn 的写法*/
		if (typeof arg.complete === "function") this.complete = arg.complete;
		arg.Shearbar.style.display = "none";
		arg.scope.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		arg.scope.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		var scopeparentNode = arg.scope.parentNode;
		scopeparentNode.style.width = scopeparentNode.parentNode.style.width = arg.scopeWidth + 2 + "px";
		var opacityFun = function(t, n) {
			t.style.opacity = n;
		};
		this.HTML5.HTML5LT(arg.translate3d && this.transform);
		if (arg.Border > 0) {
			/*自定义边框模式下隐藏 svg 虚线，尺寸恢复 content-box 保持原有 formAllW 算法*/
			arg.DashSvg.style.display = "none";
			arg.form.style.webkitBoxSizing = arg.form.style.boxSizing = "content-box";
			for (var a in arg.to) {
				arg.to[a].style.border = "1px solid" + " " + arg.BorderColor;
				arg.to[a].style.background = arg.BorderColor;
				opacityFun(arg.to[a], 1);
			}
			arg.form.style.border = arg.Border + "px" + "  " + arg.BorderStyle + "  " + arg.BorderColor;
		}
		/*阴影颜色只解析一次，编辑态直接复用*/
		arg._spMaskColor = resolveMaskColor(arg);
		this.preview.run(arg, this);
		this.preview.arg = arg;
		/*工具条拉满整个插件宽度，旋转按钮分列滑条左右*/
		arg.Shearbar.style.width = "100%";
		arg.Shearbar.style.marginLeft = "0";
		arg.Shearbar.style.marginRight = "0";
		arg.scope.ondragstart = function() {
			return false;
		};
		/*安卓长按图片会弹出“保存图片”菜单并打断拖动，这里统一屏蔽截图区右键/长按菜单*/
		arg.scope.oncontextmenu = function() {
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
			this._bindUIStep = "bindPinch";
			this.bindPinch();
			this._bindUIStep = "removeLoading";
			if (this.dom.loading && this.dom.loading.parentNode) this.dom.loading.parentNode.removeChild(this.dom.loading);
			this.dom.root.style.visibility = "visible";
			this._bindUIStep = "done";
		}
		this.bindResponsive();
		this.pointhandle(3e3, 10, "请选择本地照片、相册、拍照，进行截取头像", 2, TIP_COLORS.info, "#fff");
	},
	/*监听窗口变化，动态切换移动端布局 / 调整编辑区尺寸*/
	bindResponsive: function() {
		var this_ = this,
			later;
		if (this._responsiveBound) return;
		this._responsiveBound = true;
		later = function() {
			var arg = this_.arg,
				width, viewportWidth, viewportHeight;
			if (!arg || !arg.container) return;
			width = getContainerWidth(arg.container);
			viewportWidth = document.documentElement.clientWidth || window.innerWidth || 0;
			viewportHeight = document.documentElement.clientHeight || window.innerHeight || 0;
			/*resize 事件和 ResizeObserver 会重复通知同一尺寸，只处理真正变化的宽度/视口*/
			if (width === this_._responsiveLastWidth &&
				viewportWidth === this_._responsiveLastViewportWidth &&
				viewportHeight === this_._responsiveLastViewportHeight) {
				return;
			}
			this_._responsiveLastWidth = width;
			this_._responsiveLastViewportWidth = viewportWidth;
			this_._responsiveLastViewportHeight = viewportHeight;
			this_.schedulePointAlign();
			this_.scheduleResponsiveLayout(width);
			if (this_._responsiveTimer) clearTimeout(this_._responsiveTimer);
			this_._responsiveTimer = setTimeout(function() {
				this_._responsiveTimer = null;
				this_.ResponsiveLayout(width);
			}, 160);
		};
		this.addEvent(window, "resize", later);
		this.addEvent(window, "orientationchange", later);
		/*保存同一个引用，destroy 时才能正确解绑*/
		this._responsiveHandler = later;
		/*记录初始尺寸，跳过 ResizeObserver 对初始布局的重复通知*/
		if (this.arg && this.arg.container) {
			this._responsiveLastWidth = getContainerWidth(this.arg.container);
			this._responsiveLastViewportWidth = document.documentElement.clientWidth || window.innerWidth || 0;
			this._responsiveLastViewportHeight = document.documentElement.clientHeight || window.innerHeight || 0;
		}
		if (typeof window.ResizeObserver === "function" && this.arg && this.arg.container) {
			this._resizeObserver = new window.ResizeObserver(later);
			this._resizeObserver.observe(this.arg.container);
		}
	},
	/*按当前容器和视口重新计算布局；containerWidth 由调用方传入时复用，避免重复读取布局*/
	ResponsiveLayout: function(containerWidth) {
		var arg = this.arg,
			next;
		if (!arg || !arg.scope || arg._spBaseWidth === undefined) return;
		next = {
			scopeWidth: arg._spBaseWidth,
			scopeHeight: arg._spBaseHeight,
			preview: Object.prototype.toString.call(arg._spBasePreview) === "[object Array]" ? arg._spBasePreview.slice(0) : arg._spBasePreview,
			container: arg.container,
			mobile: arg.mobile,
			mobileBreakpoint: arg.mobileBreakpoint,
			mobileScopeWidth: arg.mobileScopeWidth,
			mobileScopeHeight: arg.mobileScopeHeight,
			_spHeightExplicit: arg._spHeightExplicit,
			HTML5Effects: arg.HTML5Effects,
			Effects: arg.Effects
		};
		/*容器宽度只读一次，resolve 和 fit 共用，减少 resize 时的强制布局*/
		containerWidth = typeof containerWidth === "number" ? containerWidth : getContainerWidth(arg.container);
		/*特效栏显隐一次 pass 只算一次，向下复用*/
		var effectsShown = effectsVisible(arg),
			/*视口尺寸一次 pass 只读一次，resolve/fit/isMobile 共用*/
			viewportSize = [
				document.documentElement.clientWidth || window.innerWidth || 0,
				document.documentElement.clientHeight || window.innerHeight || 0
			];
		/*载图后才为特效栏和即时预览预留宽度；重新选择回到初始界面时恢复全宽*/
		resolveScopeSize(next, containerWidth, viewportSize, this.ImgWidth ? pluginChromeWidth(next) : 0);
		next.mobileUI = fitViewport(next, containerWidth, effectsShown, viewportSize);
		if (next.scopeWidth === arg.scopeWidth && next.scopeHeight === arg.scopeHeight && next.mobileUI === arg.mobileUI) {
			/*尺寸没变但特效栏可能刚显示/隐藏，工具条宽度仍需同步*/
			syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false, effectsShown);
			syncMobileSelectSize(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false);
			/*截图区尺寸没变，但工具栏可能随视口变宽/变窄，滑块要重新对齐*/
			this.refreshZoomBar();
			/*完成界面显示时同步一次归属，避免跨断点后留在错误的父节点*/
			if (this._completed) this.layoutComplete();
			this.positionPoint();
			syncAlbumLayout(this);
			this._updateAlbumScroll && this._updateAlbumScroll();
			return;
		}
		arg.scopeWidth = next.scopeWidth;
		arg.scopeHeight = next.scopeHeight;
		arg.preview = next.preview;
		if (next.mobileUI !== arg.mobileUI) {
			arg.mobileUI = next.mobileUI;
			this.applyMobile(next.mobileUI);
		}
		syncMobileRowWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false, effectsShown);
		this.resizeLayout();
		this.positionPoint();
		syncAlbumLayout(this);
		this._updateAlbumScroll && this._updateAlbumScroll();
	},
	/*切换移动端 / 桌面端标记，并调整选图层的归属*/
	applyMobile: function(mobile) {
		var arg = this.arg,
			widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		if (!widget) return;
		/*class 切换可能改变截图区边框/盒模型，失效边框缓存*/
		this._scopeBorders = null;
		/*完成界面跨断点切换时，同步隐藏 / 显示编辑区*/
		if (this._completed) {
			mobile ? addClass(widget, "sp-completed") : removeClass(widget, "sp-completed");
		}
		if (mobile) {
			var visible = effectsVisible(arg);
			addClass(widget, "sp-mobile");
			visible ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
			arg.mobilePreview ? addClass(widget, "sp-mobile-preview") : removeClass(widget, "sp-mobile-preview");
			if (arg.mobileEffectsHeight > 0) {
				widget.style.setProperty("--sp-mobile-effects-height", arg.mobileEffectsHeight + "px");
			}
			syncMobileRowWidth(arg, widget, visible);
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
		/*跨断点后按移动端优先级重新切换拉伸手柄显隐和截框形状*/
		syncResizeHandleState(this);
		syncRoundCropState(this);
		syncPreviewRoundState(this);
	},
	/*特效栏显示/隐藏后，同步移动端预留宽度并重新排版*/
	syncEffectsLayout: function() {
		var arg = this.arg,
			widget = this.dom && this.dom.root ? this.dom.root.parentNode : false,
			visible, hasEffects,
			this_ = this;
		if (!arg || !widget || !arg.mobileUI) return;
		visible = effectsVisible(arg);
		hasEffects = hasClass(widget, "sp-mobile-effects");
		/*特效栏显隐状态没有变化时不需要再重排，避免 resize 期间产生成倍的空重排*/
		if (visible === hasEffects) return;
		visible ? addClass(widget, "sp-mobile-effects") : removeClass(widget, "sp-mobile-effects");
		/*放到当前调用栈之后执行，避免预览/特效打开过程中重复排版*/
		if (this._syncTimer) clearTimeout(this._syncTimer);
		this._syncTimer = setTimeout(function() {
			this_._syncTimer = null;
			this_.ResponsiveLayout();
		}, 0);
	},
	/*只调整尺寸和位置，不重建 DOM，图片、旋转和特效都保留*/
	resizeLayout: function() {
		/*尺寸变化 pass 失效边框缓存，下一次对齐重读一次*/
		this._scopeBorders = null;
		var arg = this.arg,
			scope = arg.scope,
			oldScopeW = scope.offsetWidth,
			oldScopeH = scope.offsetHeight,
			oldFrameW = this.formAllW,
			oldFrameH = this.formAllH,
			primary, root, scale, previewShown;
		scope.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		scope.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		if (arg.Effects) arg.Effects.style.height = arg.scopeHeight + "px";
		this.syncPreviewSize(arg);
		/*没载入图片、已点“重新选择”，或移动端未开启预览时，预览处于隐藏状态，resize 不能把它重新显示出来*/
		previewShown = this.preview.dom && this.preview.dom.style.display !== "none" &&
			!(arg.mobileUI && !arg.mobilePreview);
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
		/*Max="auto" 时工作图上限跟随截图区尺寸，先重算再还原截框*/
		this.refreshMaxLimit();
		this.saveL = this.saveT = false;
		this.formLeft = this.formTop = false;
		var newScopeW = this.BoxW + 2,
			newScopeH = this.BoxH + 2,
			shrink = newScopeW < oldScopeW - 1 || newScopeH < oldScopeH - 1,
			grow = newScopeW > oldScopeW + 1 || newScopeH > oldScopeH + 1,
			presetSize,
			maxW, maxH, restoreSize = null, restoreMin;
		/*百分比宽高按截图区实际宽度重算：不能只看 offsetWidth 前后变化，
		  移动端 CSS 可能先把实际宽度收窄，再由脚本写入同值，严格比较会漏掉百分比；
		  纯数字配置返回 null，保持原有固定像素逻辑*/
		presetSize = resolveResponsiveCropSize(arg, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, this.Min);
		if (presetSize) {
			restoreSize = presetSize;
			this._cropRestore = false;
		} else {
			/*缩小时记住当前截框尺寸，恢复大视口时还原，避免被临时压小后回不来*/
			if (shrink && oldFrameW > this.Mdouble && oldFrameH > this.Mdouble) {
				this._cropRestore = [oldFrameW, oldFrameH];
			}
			if (grow && this._cropRestore) {
				maxW = Math.min(this.BoxW, this.ImgWidth);
				maxH = Math.min(this.BoxH, this.ImgHeight);
				if (maxW >= this._cropRestore[0] && maxH >= this._cropRestore[1]) {
					restoreSize = [this._cropRestore[0], this._cropRestore[1]];
					this._cropRestore = false;
				}
			}
			if (!restoreSize) {
				/*没有可还原的旧尺寸时，只处理被压到 Min 以下的极端情况；
				  编辑区本身小于 Min 时按可用空间降级，避免截框直接变成 0*/
				restoreMin = Math.min(this.Min, Math.max(1, Math.min(this.BoxW, this.BoxH) - 2));
				restoreSize = getCropRestoreSize(arg, this.formAllW, this.formAllH, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, restoreMin);
			}
		}
		if (restoreSize) {
			this.formAllW = restoreSize[0];
			this.formAllH = restoreSize[1];
			this.formW = restoreSize[0] - this.Mdouble;
			this.formH = restoreSize[1] - this.Mdouble;
		}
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
		scale = currentZoomScale(this);
		if (typeof this.zoomEve === "function") this.zoomEve();
		this.zoom();
		this.restoreZoom(scale);
		this.layoutComplete();
	},
	/*视口变化但截图区尺寸没变时，工具栏宽度也可能变化；重新对齐缩放滑块，避免蓝点偏移*/
	refreshZoomBar: function() {
		var arg = this.arg,
			track = arg && arg.ZoomDist,
			bar = arg && arg.ZoomBar,
			maxL, scale;
		if (!this.ImgWidth || !track || !bar || !track.offsetWidth || !bar.offsetWidth) return;
		maxL = Math.max(0, track.offsetWidth - bar.offsetWidth);
		/*宽度没变时保留当前位置，避免每次 resize 都把滑块重置*/
		if (Math.abs(maxL - (this._zoomMaxL || 0)) <= 1) return;
		scale = currentZoomScale(this);
		if (!(scale > 0) || !isFinite(scale)) scale = 1;
		if (typeof this.zoomEve === "function") this.zoomEve();
		this.zoom();
		this.restoreZoom(scale);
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
		/*值没变时跳过写入，避免每次布局通知都触发样式失效*/
		var height = arg.scopeHeight + "px";
		if (complete.style.height !== height) complete.style.height = height;
		if (complete.style.minHeight !== height) complete.style.minHeight = height;
	},
	/*按当前预览宽度重设预览框，窗口收缩时预览不会超出可用宽度*/
	syncPreviewSize: function(arg) {
		var preview = this.preview,
			widths = arg.preview,
			proportional = arg.proportional[0],
			nodes, width, i;
		if (!preview.dom || Object.prototype.toString.call(widths) !== "[object Array]") return;
		nodes = preview.tileNodes || preview.dom.getElementsByTagName("a");
		if (!nodes.length) return;
		preview.domWidth = 0;
		for (i = 0; i < nodes.length && i < widths.length; i++) {
			width = widths[i];
			var w = width + "px",
				h = proportional > 0 ? Math.round(width / proportional) + "px" : "auto";
			if (nodes[i].style.width !== w) nodes[i].style.width = w;
			if (nodes[i].style.height !== h) nodes[i].style.height = h;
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
		maxL = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, track.clientWidth - (this._zoomBarWidth || bar.offsetWidth));
		bisect = this._zoomBisect > 0 ? this._zoomBisect : maxL / 2;
		if (!(scale > 0)) scale = 1;
		/*与 zoomMoveFun 的比例映射保持一致：0.1~1 对应左半段，1~3 对应右半段*/
		L = scale <= 1 ? (scale * 100 - 10) * bisect / 90 : (scale + 1) * bisect / 2;
		L = clampRange(L, 0, maxL);
		top = typeof this._zoomBarTop === "number" ? this._zoomBarTop : Math.max(0, Math.round((track.clientHeight - bar.offsetHeight) / 2));
		this.HTML5.setLT(bar, L + "px", top + "px");
	},
	zoom: function() {
		var this_ = this,
			zoom, zoomMoveFun;
		if (!this_.arg || !this_.arg.ZoomDist || !this_.arg.ZoomBar) return;
		zoom = new window.ShearPhoto.MoveDiv();
		zoom.reckon(this_.arg.ZoomDist, false);
		zoom.selectionempty = this_.selectionempty;
		zoom.HTML5 = this.HTML5;
		var Draggable = this_.arg.ZoomBar,
			track = this_.arg.ZoomDist,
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
			setImageSize(this_.arg, W, H);
			setPreviewWH(this_, W, H);
			this_.setinitial(this_.arg, true);
			/*移动端轨道加高到 40px 后，拖动仍只允许横向；纵向强制居中，
			  否则手指上下滑动会把蓝色滑块拖离轨道*/
			zoom.HTML5.setLT(Draggable, L + "px", zoomBarTop() + "px");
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
		/*缓存滑块尺寸和纵向位置，拖动过程中不再反复读取布局*/
		var barWidth = Draggable.offsetWidth,
			barTop = Math.max(0, Math.round((track.clientHeight - Draggable.offsetHeight) / 2));
		this._zoomBarWidth = barWidth;
		this._zoomBarTop = barTop;
		/*进度条支持点击 / 拖动跳转；触摸事件使用 passive:false，并由 track 接管整段拖动*/
		var trackDrag = null,
			trackLast = 0,
			/*缓存轨道位置：拖动过程中页面不会移动，避免每个 touchmove 都强制重排*/
			trackRect = null;

		/*滑块纵向位置：移动端轨道加高后仍保持居中，使用本次布局的缓存值*/
		function zoomBarTop() {
			return barTop;
		}
		function zoomPoint(event) {
			if (event && event.touches) return event.touches.length ? event.touches[0] : null;
			return event || null;
		}
		function applyTrackPoint(point) {
			var rect = trackRect || track.getBoundingClientRect(),
				maxL = Math.max(0, zoom.ReckonWH.W - barWidth),
				L = point.clientX - rect.left - barWidth / 2,
				top = zoomBarTop();
			L = L < 0 ? 0 : (L > maxL ? maxL : L);
			/*走统一的位置写入，兼容 translate3d 与 left 两种模式，避免直接改 left 造成偏移叠加*/
			zoom.HTML5.setLT(Draggable, L + "px", top + "px");
			zoomMoveFun(L);
		}
		function stopTrackDrag() {
			if (!trackDrag) return;
			var i;
			for (i = 0; i < trackDrag.moves.length; i++) this_.delEvent(document, trackDrag.moves[i], trackMove);
			for (i = 0; i < trackDrag.ends.length; i++) {
				this_.delEvent(document, trackDrag.ends[i], endTrackDrag);
				this_.delEvent(window, trackDrag.ends[i], endTrackDrag);
			}
			this_.delEvent(window, "blur", stopTrackDrag);
			trackRect = null;
			trackDrag = null;
		}
		function endTrackDrag(event) {
			if (trackDrag && event) {
				var point = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0] : event;
				if (point && typeof point.clientX === "number") applyTrackPoint(point);
			}
			stopTrackDrag();
		}
		function trackMove(event) {
			if (!trackDrag || this_.pinchActive || this_._saving) return;
			var point = zoomPoint(event), now;
			if (!point) return;
			event.cancelable && event.preventDefault && event.preventDefault();
			now = Date.now();
			if (now - trackLast < 15) return;
			trackLast = now;
			applyTrackPoint(point);
		}
		function trackStart(event) {
			var target = event.target || event.srcElement,
				point = zoomPoint(event), i;
			if (!point || target === Draggable || this_.pinchActive || this_._saving) return;
			/*正在拖动截框或手柄时，第二根手指不要再来抢滑块*/
			if (this_.DomMoveEve || (this_.MoveDiv && this_.MoveDiv.DomMoveEve)) return;
			if (event.touches && event.touches.length > 1) return;
			event.cancelable && event.preventDefault && event.preventDefault();
			stopTrackDrag();
			trackRect = track.getBoundingClientRect();
			applyTrackPoint(point);
			trackLast = Date.now();
			trackDrag = event.touches
				? { moves: ["touchmove"], ends: ["touchend", "touchcancel"] }
				: { moves: ["mousemove"], ends: ["mouseup"] };
			this_.addEvent(document, trackDrag.moves[0], trackMove);
			for (i = 0; i < trackDrag.ends.length; i++) this_.addEvent(document, trackDrag.ends[i], endTrackDrag);
			this_.addEvent(window, "blur", stopTrackDrag);
		}
		function unbindTrack() {
			stopTrackDrag();
			this_.delEvent(track, "mousedown", trackStart);
			this_.delEvent(track, "touchstart", trackStart);
		}
		if (typeof this_.zoomTrackCleanup === "function") this_.zoomTrackCleanup();
		this_.addEvent(track, "mousedown", trackStart);
		this_.addEvent(track, "touchstart", trackStart);
		this_.zoomTrackCleanup = unbindTrack;
		this_.zoomEve = function() {
			zoom.delDownEve();
			unbindTrack();
		};
	},
	PointerShape: function(Shape) {
		this.arg.scope.style.cursor = this.arg.form.style.cursor = Shape;
	},
	DelPointerShape: function() {
		this.arg.scope.style.cursor = "";
		this.arg.form.style.cursor = "move";
	},
	/*提示内容切换：交替两个等价 keyframes 重新触发动画，避免读取布局强制重排*/
	switchPoint: function(point) {
		if (!point) return;
		var next = point._tipSwitch === "sp-point-switch-a" ? "sp-point-switch-b" : "sp-point-switch-a";
		point._tipSwitch = next;
		removeClass(point, "sp-point-switch-a");
		removeClass(point, "sp-point-switch-b");
		addClass(point, next);
	},
	ShearPhotoDown: function(obj, fun) {
		bindDownEvents(obj, fun);
	},
	delShearPhotoDown: function(obj, fun) {
		unbindDownEvents(obj, fun);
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
		var state = this.pinchState,
			wasActive = !!(state && state.active);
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
		/*手势被外部中断（旋转、重置、销毁）时也要解除页面手势锁，避免页面永久不能滚动*/
		if (wasActive) unlockPageGesture();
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
				last: null,
				p0: { clientX: 0, clientY: 0 },
				p1: { clientX: 0, clientY: 0 }
			};
		/*坐标对象与数组全程复用，避免高刷屏每个 touchmove 分配小对象*/
		state.lastArr = [state.p0, state.p1];
		if (!scope || !scope.addEventListener) return;
		function distance(touches) {
			var dx = touches[0].clientX - touches[1].clientX,
				dy = touches[0].clientY - touches[1].clientY;
			return Math.sqrt(dx * dx + dy * dy) || 1;
		}
		function start(e) {
			/*移动端关闭双指缩放后，不启动捏合手势，也不抢占页面触摸*/
			if (this_.arg.mobilePinch === false && this_.arg.mobileUI) return;
			if (!this_.formAllW || !e.touches || e.touches.length !== 2) return;
			e.cancelable && e.preventDefault();
			e.stopPropagation && e.stopPropagation();
			/*双指开始前先结算上一路拖动还没执行的最后一帧，避免尺寸回跳*/
			if (this_.DomMoveEve && typeof this_.DomMoveEve.flush === "function") this_.DomMoveEve.flush();
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve && typeof this_.MoveDiv.DomMoveEve.flush === "function") this_.MoveDiv.DomMoveEve.flush();
			/*取消上一轮尚未执行的帧，避免旧坐标覆盖本轮手势*/
			if (state.raf && window.cancelAnimationFrame) {
				window.cancelAnimationFrame(state.raf);
			}
			state.raf = 0;
			state.last = null;
			this_.pinchActive = true;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = true;
			state.active = true;
			lockPageGesture();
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
			var ratio = this_.arg.proportional[0],
				maxW = this_.relatW,
				maxH = this_.relatH,
				minW = this_.Min < maxW ? this_.Min : maxW,
				minH = this_.Min < maxH ? this_.Min : maxH,
				loH, hiH,
				scale = distance(touches) / state.dist,
				iW, iH, L, T;
			scale < state.min && (scale = state.min);
			scale > state.max && (scale = state.max);
			iW = Math.round(state.w * scale);
			iH = Math.round(state.h * scale);
			if (ratio) {
				/*按比例计算可用的整数高度区间，避免最小/最大尺寸把宽高比拉坏*/
				loH = Math.max(minH, Math.ceil(minW / ratio));
				hiH = Math.min(maxH, Math.floor(maxW / ratio));
				if (loH > hiH) {
					hiH = Math.min(maxH, Math.floor(maxW / ratio));
					loH = Math.min(hiH, minH);
				}
				iH = Math.min(Math.max(Math.round(iH), loH), hiH);
				iW = Math.round(iH * ratio);
				if (iW > maxW) {
					iH = Math.max(1, Math.floor(maxW / ratio));
					iW = Math.round(iH * ratio);
				} else if (iW < minW) {
					iW = minW;
					iH = Math.max(1, Math.floor(iW / ratio));
					iW = Math.round(iH * ratio);
				}
			} else {
				iW = Math.min(Math.max(iW, minW), maxW);
				iH = Math.min(Math.max(iH, minH), maxH);
			}
			/*兜底：四舍五入后仍不能超出图片*/
			iW > maxW && (iW = maxW);
			iH > maxH && (iH = maxH);
			/*位置保留亚像素：尺寸取整后中心可能落在 .5px，四舍五入会让连续双指缩放每次偏移 0.5px*/
			L = state.cx - iW / 2;
			T = state.cy - iH / 2;
			L = clampRange(L, 0, maxW - iW);
			T = clampRange(T, 0, maxH - iH);
			this_._cropRestore = false;
			this_.formAllW = iW;
			this_.formAllH = iH;
			this_.formW = iW - this_.Mdouble;
			this_.formH = iH - this_.Mdouble;
			this_.formLeft = L;
			this_.formTop = T;
			this_.saveL = L + this_.relatL;
			this_.saveT = T + this_.relatT;
			/*尺寸加在小图上，位置移动外层的截框容器，和拉伸手柄的布局方式保持一致*/
			this_.HTML5.setLT(this_.formParent, L + "px", T + "px");
			setFormSize(this_, this_.formW, this_.formH);
			/*缩放截框时临时冻结大图，避免 traverse 跟随计算导致图片抖动*/
			var traverse = this_.arg.traverse;
			this_.arg.traverse = false;
			this_.MovePhoto(true, 0, 0);
			this_.arg.traverse = traverse;
		}
		function move(e) {
			if (!state.active || !e.touches || e.touches.length !== 2) {
				/*单指拖动/拉伸时，部分 WebView 会把 document 级 touchmove 当 passive，
				  这里在 scope 上再兜底阻止一次页面滚动*/
				if (e.touches && e.touches.length === 1 && e.cancelable &&
					(this_.DomMoveEve || (this_.MoveDiv && this_.MoveDiv.DomMoveEve))) {
					e.preventDefault();
				}
				return;
			}
			e.cancelable && e.preventDefault();
			/*只记录最新坐标，每帧最多更新一次 DOM，降低高刷屏上的重排次数*/
			state.p0.clientX = e.touches[0].clientX;
			state.p0.clientY = e.touches[0].clientY;
			state.p1.clientX = e.touches[1].clientX;
			state.p1.clientY = e.touches[1].clientY;
			state.last = state.lastArr;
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
			unlockPageGesture();
			/*DomUp 内部已经触发过 UpFun，这里只补没有拖动时的结束回调，避免重复触发*/
			var hadDrag = !!this_.DomMoveEve;
			if (this_.DomMoveEve) this_.DomUp(this_)();
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) this_.MoveDiv.DomUp(this_.MoveDiv)();
			if (!hadDrag && typeof this_.arg.UpFun === "function") this_.arg.UpFun();
		}
		/*触摸开始必须捕获且非被动，双指才能抢在页面缩放前拦截*/
		scope.addEventListener("touchstart", start, { capture: true, passive: false });
		/*必须用 passive:false，否则 iOS 会忽略 preventDefault 导致页面跟着缩放*/
		scope.addEventListener("touchmove", move, { passive: false });
		scope.addEventListener("touchend", end, false);
		scope.addEventListener("touchcancel", end, false);
		/*未载图时也要拦截，否则双指捏合会把整个页面缩放、布局错乱*/
		scope.addEventListener("gesturestart", function(e) {
			if (e.cancelable) e.preventDefault();
		}, { passive: false });
		scope.addEventListener("gesturechange", function(e) {
			if (e.cancelable) e.preventDefault();
		}, { passive: false });
	},
	addEvent: function(obj, evetype, fun) {
		addEventSafe(obj, evetype, fun);
	},
	delEvent: function(obj, evetype, fun) {
		delEventSafe(obj, evetype, fun);
	},
	DomUp: function(dom) {
		var this_ = this;
		return createDomUp(this_, function() {
			typeof this_.arg.UpFun === "function" && this_.arg.UpFun();
			this_.DelPointerShape();
		});
	},
	setWHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		return [clampSize(iW, this.Min, MaxW), clampSize(iH, this.Min, MaxH)];
	},
	setWfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		return [clampSize(iW, this.Min, MaxW), this.formAllH];
	},
	setHfalse: function(argform, iW, iH, proportional, MaxW, MaxH) {
		return [this.formAllW, clampSize(iH, this.Min, MaxH)];
	},
	CycleCalculation: function(iW, iH, proportional, MaxW, MaxH) {
		/*最大边界取整，避免半像素位置把截框尺寸带成小数*/
		MaxW = Math.floor(MaxW);
		MaxH = Math.floor(MaxH);
		var minW = this.Min < MaxW ? this.Min : MaxW,
			minH = this.Min < MaxH ? this.Min : MaxH,
			guard;
		if (!proportional) return this.setWHfalse(null, iW, iH, 0, MaxW, MaxH);
		/*最小尺寸也要受另一条边的可用空间限制，否则比例与边界会来回拉扯*/
		minH = Math.min(minH, Math.max(1, Math.floor(MaxW / proportional)));
		minW = Math.min(minW, Math.max(1, Math.floor(MaxH * proportional)));
		/*循环修正，避免原递归一直使用初始参数导致栈溢出*/
		for (guard = 0; guard < 20; guard++) {
			if (iH > MaxH) {
				iH = MaxH;
				iW = Math.round(iH * proportional);
				if (iW > MaxW) {
					iH = Math.max(1, Math.floor(MaxW / proportional));
					iW = Math.round(iH * proportional);
				}
			} else if (iW > MaxW) {
				iW = MaxW;
				/*用 floor 保证回算后的宽度不会又超过 MaxW，同时保持整数比例*/
				iH = Math.max(1, Math.floor(iW / proportional));
				iW = Math.round(iH * proportional);
			} else if (iH < minH) {
				iH = minH;
				iW = Math.round(iH * proportional);
			} else if (iW < minW) {
				iW = minW;
				iH = Math.round(iW / proportional);
			} else {
				return [iW, iH];
			}
		}
		/*比例和最小/最大尺寸互相冲突时，最后再做一次独立边界限制*/
		return [clampSize(iW, minW, MaxW), clampSize(iH, minH, MaxH)];
	},
	setHtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
		/*先取整，再用另一条边回算，避免 99×50 这类像素取整造成的比例漂移*/
		iH = Math.round(iH);
		iW = Math.round(iH * proportional);
		iH = Math.round(iW / proportional);
		return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
	},
	setWtrue: function(argform, iW, iH, proportional, MaxW, MaxH) {
		iW = Math.round(iW);
		iH = Math.round(iW / proportional);
		iW = Math.round(iH * proportional);
		return this.CycleCalculation(iW, iH, proportional, MaxW, MaxH);
	},
	/*位置按本次拉伸开始时的锚点计算，避免逐帧取整累积导致中间点漂移*/
	amend: function(iW, iH, formParent, strLL, strTT, startLeft, startTop, startW, startH) {
		var Left, Top, HTML5 = this.HTML5;
		if (strLL === "LL") Left = Math.round(startLeft + startW - iW);
		/*中间点保持中心不动，位置允许半像素，避免取整让中心来回跳*/
		else if (strLL === "ML") Left = startLeft + (startW - iW) / 2;
		if (strTT === "TT") Top = Math.round(startTop + startH - iH);
		else if (strTT === "MT") Top = startTop + (startH - iH) / 2;
		if (Left !== undefined) {
			this.formLeft = Left;
			HTML5.setL(formParent, Left + "px");
		}
		if (Top !== undefined) {
			this.formTop = Top;
			HTML5.setT(formParent, Top + "px");
		}
	},
	DomMove: function(this_, dom, disX, disY, PNW, PNH, formParent, MaxW, MaxH, strLL, strTT) {
		var eveclientX, eveclientY, drawWH, iW, iH, argform,
			/*拉伸开始时的位置和尺寸作为锚点，整段拉伸都按它计算，避免逐帧取整累积*/
			startLeft = this_.formLeft,
			startTop = this_.formTop,
			startW = this_.formAllW,
			startH = this_.formAllH;
		bindDragEnd(this_, dom);
		function apply(eve) {
			if (this_.pinchActive) return false;
			eveclientX = this_.eveMold[3](eve, "clientX"), eveclientY = this_.eveMold[3](eve, "clientY");
			argform = this_.arg.form;
			iW = PNW * (eveclientX - disX);
			iH = PNH * (eveclientY - disY);
			drawWH = this_.drawfun(argform, iW, iH, this_.arg.proportional[0], MaxW, MaxH);
			iW = drawWH[0];
			iH = drawWH[1];
			/*兜底：比例循环或半像素修正后，截框尺寸仍不能超过图片*/
			iW > this_.relatW && (iW = this_.relatW);
			iH > this_.relatH && (iH = this_.relatH);
			this_.amend(iW, iH, formParent, strLL, strTT, startLeft, startTop, startW, startH);
			/*拉伸过程中位置可能被顶出图片，最后统一夹回图片范围*/
			clampFormPosition(this_, iW, iH);
			/*位置已被拉伸修改，同步记录，避免下次缩放跳回旧位置*/
			this_.saveL = this_.formLeft + this_.relatL;
			this_.saveT = this_.formTop + this_.relatT;
			this_._cropRestore = false;
			this_.formAllW = iW;
			this_.formAllH = iH;
			iW = this_.formW = iW - this_.Mdouble;
			iH = this_.formH = iH - this_.Mdouble;
			setFormSize(this_, iW, iH);

			this_.MovePhoto(true, 0, 0);
			return false;
		}
		return createDragMove(this_, apply);
	},
	defaultShear: function() {
		this.cancelPinch();
		/*换图/重载前恢复原黑遮罩和复制图，避免选图界面沿用编辑态样式*/
		setCropMaskActive(this, false);
		/*换图/重载前清掉上一轮特效忙状态，避免特效栏一直处于不可点击*/
		setEffectBusy(this, false);
		this.arg.Shearbar.style.display = "none";
		typeof this.MoveDivEve === "function" && this.MoveDivEve();
		typeof this.zoomEve === "function" && this.zoomEve();
		this.arg.ImgMain.style.cssText = "";
		this.arg = this.formW = this.formH = this.formAllW = this.formAllH = this.drawfun = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.Border = this.Mdouble = this.ImgScales = this.Min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = false;
		this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0;
		this.preview.isW = [];
		this.preview.isH = [];
		this.ImgRotateFun = function(W, H) {
			return [W, H];
		};
	},
	/*统一上报载入 / 保存错误；钩子异常不会影响插件自身流程*/
	emitError: function(type, code, message, detail) {
		var info = {
			type: type,
			code: code,
			message: message,
			detail: detail === undefined ? null : detail
		};
		this._lastError = info;
		if (this.arg && typeof this.arg.onError === "function") {
			try {
				this.arg.onError.call(this, info, this);
			} catch (error) {
				window.console && window.console.error && window.console.error("ShearPhoto onError 钩子执行失败：", error);
			}
		}
		return info;
	},
	SendUserMsg: function(msg, n, p, b, c, i, k, f) {
		if (!this.arg) return;
		this.pointhandle(n, 5, msg, p, b, c, f);
		/*未导入图片时不要显示底部工具条，避免在选图界面露出空白工具条*/
		if (k) {
			this.arg.Shearbar.style.display = "none";
		} else if (this.artworkW && this.artworkH) {
			this.arg.Shearbar.style.display = "";
		}
	},
	/*取消正在进行的保存请求，导入新图/重选/销毁时调用*/
	cancelSave: function() {
		this._saveToken = (this._saveToken || 0) + 1;
		this.endSaving();
		if (this.MyAjax && typeof this.MyAjax.abort === "function") {
			this.MyAjax.abort();
		}
	},
	/*保存开始：保留工具栏和画面，只拦截交互，避免 pointer-events 变化导致 hover 样式闪烁*/
	beginSaving: function() {
		this._saving = true;
		var widget = this.dom && this.dom.root && this.dom.root.parentNode,
			active = document.activeElement;
		if (widget) {
			addClass(widget, "sp-saving");
			/*把焦点移出插件，避免键盘 Enter 继续触发已禁用的按钮*/
			if (active && widget.contains && widget.contains(active) && typeof active.blur === "function") active.blur();
			if (!this._savingBlock) {
				this._savingBlock = function(event) {
					event.cancelable && event.preventDefault && event.preventDefault();
					event.stopPropagation && event.stopPropagation();
					event.stopImmediatePropagation && event.stopImmediatePropagation();
					return false;
				};
			}
			if (typeof widget.addEventListener === "function") {
				widget.addEventListener("mousedown", this._savingBlock, true);
				widget.addEventListener("click", this._savingBlock, true);
				widget.addEventListener("keydown", this._savingBlock, true);
				widget.addEventListener("pointerdown", this._savingBlock, true);
				widget.addEventListener("wheel", this._savingBlock, true);
				widget.addEventListener("contextmenu", this._savingBlock, true);
				try {
					widget.addEventListener("touchstart", this._savingBlock, { capture: true, passive: false });
					widget.addEventListener("touchmove", this._savingBlock, { capture: true, passive: false });
				} catch (e) {
					widget.addEventListener("touchstart", this._savingBlock, true);
					widget.addEventListener("touchmove", this._savingBlock, true);
				}
			}
		}
		syncBusyLocks(this);
	},
	/*保存结束：恢复交互；工具栏是否隐藏由成功分支单独处理*/
	endSaving: function() {
		this._saving = false;
		var widget = this.dom && this.dom.root && this.dom.root.parentNode;
		if (widget) {
			removeClass(widget, "sp-saving");
			if (typeof widget.removeEventListener === "function" && this._savingBlock) {
				widget.removeEventListener("mousedown", this._savingBlock, true);
				widget.removeEventListener("click", this._savingBlock, true);
				widget.removeEventListener("keydown", this._savingBlock, true);
				widget.removeEventListener("pointerdown", this._savingBlock, true);
				widget.removeEventListener("wheel", this._savingBlock, true);
				widget.removeEventListener("contextmenu", this._savingBlock, true);
				widget.removeEventListener("touchstart", this._savingBlock, true);
				widget.removeEventListener("touchmove", this._savingBlock, true);
			}
		}
		syncBusyLocks(this);
	},
	/*保存中禁用缩放条和四个按钮；结束后恢复原有 tabindex*/
	setToolbarDisabled: function(disabled) {
		var dom = this.dom,
			arg = this.arg;
		if (!dom) return;
		var nodes = [arg && arg.ZoomDist || dom.ZoomDist, arg && arg.ZoomBar || dom.ZoomBar, dom.ZoomOut, dom.ZoomIn, dom.LeftRotate, dom.RightRotate, dom.againIMG, dom.saveShear],
			i, node, oldTab;
		for (i = 0; i < nodes.length; i++) {
			node = nodes[i];
			if (!node || typeof node.setAttribute !== "function") continue;
			if (disabled) {
				if (node.getAttribute("aria-disabled") === "true") continue;
				oldTab = node.getAttribute("tabindex");
				node.setAttribute("data-sp-tab", oldTab === null ? "" : oldTab);
				node.setAttribute("tabindex", "-1");
				node.setAttribute("aria-disabled", "true");
			} else if (node.getAttribute("aria-disabled") === "true") {
				node.removeAttribute("aria-disabled");
				oldTab = node.getAttribute("data-sp-tab");
				if (oldTab === null || oldTab === "") node.removeAttribute("tabindex");
				else node.setAttribute("tabindex", oldTab);
				node.removeAttribute("data-sp-tab");
			}
		}
	},
	/*导入相册：运行时覆盖或追加相册数据，供外部接口调用
	  album 支持 [{src, url}]、字符串数组，或 { list, text, title, show }；
	  options.mode：replace（默认，覆盖导入）| append（全新导入，追加到现有相册）
	  options.text / title / show：本次导入的按钮文案、弹窗标题、入口显隐，优先于 album 对象里的配置
	  返回是否导入成功*/
	ImportAlbum: function(album, options) {
		var arg = this.arg,
			dom = this.dom,
			append = !!options && options.mode === "append",
			config, list, items = [];
		if (!dom || !dom.albumList || this._destroyed) return false;
		/*文案、标题、显隐的默认值就是当前值，导入数据时不会覆盖现有配置*/
		config = normalizeAlbumConfig(album, arg.albumText, arg.albumTitle);
		/*options 里的文案 / 标题 / 显隐优先，方便直接 ImportAlbum(list, { text, title, show }) 调用*/
		if (options) {
			if (typeof options.text === "string") config.text = options.text;
			if (typeof options.title === "string") config.title = options.title;
			if (options.show !== undefined) config.show = options.show !== false;
		}
		list = append ? arg.album.concat(config.list) : config.list;
		dom.albumList.innerHTML = buildAlbumMarkup(list, items);
		/*过滤无效项后以实际渲染的列表为准，追加导入直接基于它*/
		arg.album = items;
		arg.albumShow = config.show;
		arg.albumText = config.text;
		arg.albumTitle = config.title;
		bindAlbumItems(this);
		/*文案没变时不写 DOM，避免每次导入都触发无谓的文本重排*/
		if (dom.albumTitle.textContent !== arg.albumTitle) dom.albumTitle.textContent = arg.albumTitle;
		if (dom.albumEntryText.textContent !== arg.albumText) dom.albumEntryText.textContent = arg.albumText;
		/*覆盖导入回到列表顶部；追加导入保留当前滚动位置*/
		if (!append) dom.albumList.scrollTop = 0;
		if (!items.length) dom.photoalbum.style.display = "none";
		else refreshAlbumView(this);
		syncAlbumEntry(this);
		return true;
	},
	/*移除截图完成界面，避免导入新图或重新选择时被旧遮罩挡住*/
	clearComplete: function() {
		removeNode(this._completeNode);
		this._completeNode = false;
		this._completed = false;
		if (this.dom && this.dom.root) {
			removeClass(this.dom.root.parentNode, "sp-completed");
		}
	},
	again: function() {
		if (!this.arg || this._destroyed) return;
		/*已在初始界面时只做清理，不再重复弹出选图提示*/
		var initialNoImage = !this.artworkW || !this.artworkH;
		this.cancelSave();
		this.clearComplete();
		/*与插件内置“重新选择”保持一致：关闭预览、重置特效栏、释放旧图片地址*/
		if (this.preview && typeof this.preview.close_ === "function") {
			this.preview.close_();
		}
		this.HTML5.EffectsReturn();
		if (this.HTML5.BOLBID) {
			this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
			this.HTML5.BOLBID = false;
		}
		/*重新选择时释放保留的原图和 GIF 特效缓存*/
		releaseOriginalSource(this.HTML5);
		releaseGifEffect(this);
		releaseLocalResults(this);
		this._gifSource = false;
		this._gifUrl = false;
		this._gifRemoteUrl = false;
		this._gifFrames = null;
		this.reset();
		/*回到初始选图界面：恢复全宽，不再为特效栏/预览预留空间*/
		this.ResponsiveLayout(getContainerWidth(this.arg.container));
		/*释放旧图引用，避免大图常驻内存*/
		this.HTML5.Images = false;
		/*外部直接调用 again() 时同步回到选图提示；初始界面调用不再提示*/
		if (!initialNoImage && this.arg.scope && this.arg.scope.children) {
			this.pointhandle(3e3, 10, "请选择本地照片、相册、拍照，进行截取头像", 2, TIP_COLORS.info, "#fff");
		}
	},
	/*呼起插件原有的顶部提示（初始化提示所在位置），不修改用户容器*/
	showTip: function(text, options) {
		var arg = this.arg, duration, this_ = this, type, preset,
			background, color, visible, customBackground, customColor;
		if (!arg || !arg.scope || this._destroyed) return false;
		text = text === null || text === undefined ? "" : String(text);
		if (!text.replace(RE_TRIM, "")) return false;
		if (typeof options === "number") options = { duration: options };
		options = options && typeof options === "object" ? options : {};
		duration = safeParseFloat(options.duration);
		if (!isFinite(duration) || duration < 0) duration = 0;
		type = typeof options.type === "string" ? options.type.toLowerCase().replace(RE_TRIM, "") : "";
		if (type === "warn" || type === "warning") type = "wait";
		visible = !!(this._tipNode && this._tipTextNode && tipNodeInDom(this, this._tipNode));

		/*传了 type 就切换样式；只改文字或只改颜色时沿用当前样式*/
		if (type) {
			preset = getTipStyle(type);
		} else if (visible && this._tipStyle) {
			preset = this._tipStyle;
		} else {
			preset = getTipStyle("info");
		}
		customBackground = typeof options.background === "string" ? options.background.replace(RE_TRIM, "") : "";
		customColor = typeof options.color === "string" ? options.color.replace(RE_TRIM, "") : "";
		background = customBackground || preset.background;
		color = customColor || preset.color;
		var previousStyle = this._tipStyle,
			styleChanged = !previousStyle || previousStyle.position !== preset.position ||
				previousStyle.background !== background || previousStyle.color !== color;
		this._tipStyle = { position: preset.position, background: background, color: color };

		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}

		/*提示还在显示时只更新变化的内容，并用轻量切换动画衔接，避免文字直接跳变*/
		if (visible) {
			var contentChanged = this._tipTextNode.textContent !== text || styleChanged;
			if (this._tipTextNode.textContent !== text) this._tipTextNode.textContent = text;
			if (styleChanged) setPointStyle(this._tipNode, preset.position, background, color);
			if (contentChanged && typeof this._pointSwitch === "function") this._pointSwitch();
		} else {
			/*直接复用原有提示渲染，不额外改变遮罩层级或工具条显示状态*/
			this.pointhandle(0, 5, text, preset.position, background, color);
			this._tipNode = this._pointNode;
			this._tipTextNode = this._pointTextNode;
		}

		if (duration > 0) {
			this._tipTimer = setTimeout(function() {
				this_._tipTimer = null;
				if (this_._destroyed || !this_.arg) return;
				if (this_._tipNode && tipNodeInDom(this_, this_._tipNode)) {
					this_.hideTip();
				}
			}, duration);
		}
		return tipNodeInDom(this, this._tipNode);
	},
	/*关闭由 showTip 呼起的顶部提示，沿用插件原来的上滑收起动画*/
	hideTip: function() {
		var arg = this.arg, point, hide;
		if (!arg || !arg.scope || this._destroyed) return false;
		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}
		if (!this._tipNode || !tipNodeInDom(this, this._tipNode)) {
			this._tipNode = false;
			this._tipTextNode = false;
			this._tipStyle = false;
			return false;
		}
		point = this._tipNode;
		hide = this._pointNode === point ? this._pointHide : false;
		this._tipNode = false;
		this._tipTextNode = false;
		this._tipStyle = false;
		if (this._pointNode === point) {
			this._pointNode = false;
			this._pointTextNode = false;
			this._pointHide = false;
		}
		if (typeof hide === "function") {
			hide();
		} else {
			this._pointToken = (this._pointToken || 0) + 1;
			if (point.parentNode) point.parentNode.removeChild(point);
		}
		return true;
	},
	/*只重置编辑器本身；外部重新选择请调用 again()*/
	reset: function() {
		if (!this.arg || this._destroyed) return;
		/*回到选图界面：恢复原黑遮罩和复制图，移除单图遮罩状态*/
		setCropMaskActive(this, false);
		releaseImportBlob(this);
		this.cancelPinch();
		this._cropRestore = false;
		this._loadToken = (this._loadToken || 0) + 1;
		this.arg.SelectBox.style.visibility = "visible";
		addClass(this.arg.scope, "sp-select-mode");
		this.arg.Shearbar.style.display = "none";
		this.runImgUrl = false;
		this.HTML5.effectCache = {};
		/*让仍在处理中的旧特效结果失效，避免回到选图状态后又被写回图片*/
		this.HTML5.effectToken++;
		setEffectBusy(this, false);
		/*回到选图状态，清掉图片尺寸，resize 时不会再按旧图片重新排版*/
		this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = false;
		this.arg.ImgMain.src = BLANK_IMAGE;
	},
	/*销毁实例：供 Vue 等组件卸载时调用*/
	destroy: function() {
		if (this._destroyed) return;
		this._destroyed = true;
		/*停止尚未结束的提示动画，避免销毁后定时器继续访问已释放的 DOM*/
		this._pointToken = (this._pointToken || 0) + 1;
		/*彻底移除遗留提示和裁剪层，不让旧提示留在页面上*/
		if (this._pointClip) removeNode(this._pointClip);
		else removeNode(this._pointNode);
		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}
		this._tipTimer = null;
		this._tipStyle = false;
		this._tipNode = false;
		this._tipTextNode = false;
		this._pointNode = false;
		this._pointTextNode = false;
		this._pointHide = false;
		this._pointSwitch = false;
		this._pointClip = false;
		/*清理提示入场/驻留定时器，避免销毁后定时器继续持有已移除的节点*/
		if (this._pointTimers) {
			for (var pointTimerKey in this._pointTimers) {
				if (Object.prototype.hasOwnProperty.call(this._pointTimers, pointTimerKey)) {
					clearTimeout(this._pointTimers[pointTimerKey]);
				}
			}
			this._pointTimers = {};
		}
		this.cancelSave();
		this._loadToken = (this._loadToken || 0) + 1;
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
			setEffectBusy(this, false);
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
		if (this._pointAlignRaf) {
			if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(this._pointAlignRaf);
			this._pointAlignRaf = 0;
		}
		if (this._responsiveRaf) {
			if (typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(this._responsiveRaf);
			this._responsiveRaf = 0;
		}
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
		/*组件在拖动/拖动途中被卸载时，移除文档级监听并取消待执行帧，避免销毁后仍在改 DOM*/
		if (this.eveMold) {
			if (typeof this.DomMoveEve === "function") {
				typeof this.DomMoveEve.cancel === "function" && this.DomMoveEve.cancel();
				this.delEvent(document, this.eveMold[1], this.DomMoveEve);
				this.DomMoveEve = false;
			}
			if (typeof this.DomUpEve === "function") {
				this.delEvent(document, this.eveMold[2], this.DomUpEve);
				this.delEvent(window, this.eveMold[2], this.DomUpEve);
				this.delEvent(window, "blur", this.DomUpEve);
				this.delEvent(document, "touchcancel", this.DomUpEve);
				this.DomUpEve = false;
			}
			if (this.eveMold[0] === "touchstart") unlockPageGesture();
		}
		if (this.MoveDiv) {
			var moveDiv = this.MoveDiv;
			if (moveDiv.eveMold && typeof moveDiv.DomMoveEve === "function") {
				typeof moveDiv.DomMoveEve.cancel === "function" && moveDiv.DomMoveEve.cancel();
				moveDiv.delEvent(document, moveDiv.eveMold[1], moveDiv.DomMoveEve);
				moveDiv.DomMoveEve = false;
			}
			if (moveDiv.eveMold && typeof moveDiv.DomUpEve === "function") {
				moveDiv.delEvent(document, moveDiv.eveMold[2], moveDiv.DomUpEve);
				moveDiv.delEvent(window, moveDiv.eveMold[2], moveDiv.DomUpEve);
				moveDiv.delEvent(window, "blur", moveDiv.DomUpEve);
				moveDiv.delEvent(document, "touchcancel", moveDiv.DomUpEve);
				moveDiv.DomUpEve = false;
			}
			if (moveDiv.eveMold && moveDiv.eveMold[0] === "touchstart") unlockPageGesture();
		}
		if (this.HTML5 && this.HTML5.BOLBID && this.HTML5.URL) {
			this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
			this.HTML5.BOLBID = false;
		}
		releaseOriginalSource(this.HTML5);
		releaseImportBlob(this);
		releaseGifEffect(this);
		releaseLocalResults(this);
		this._gifSource = false;
		this._gifUrl = false;
		this._gifRemoteUrl = false;
		this._gifFrames = null;
		if (root) {
			wrap = root.parentNode;
			if (wrap && wrap.parentNode && hasClass(wrap, "sp-widget")) {
				wrap.parentNode.removeChild(wrap);
			}
		}
		if (this.preview) {
			this.preview.dom = false;
			this.preview.domimg = false;
			this.preview.tileNodes = false;
			this.preview.parentNodes = false;
			this.preview.arg = false;
			this.preview.WH = [];
			this.preview.isW = [];
			this.preview.isH = [];
			this.preview.domWidth = 0;
			this.preview.EffTrue = false;
		}
		/*释放大图、选择器、拖拽组件和业务回调对 DOM 的引用*/
		if (this.HTML5) this.HTML5.Images = false;
		this.runImgUrl = false;
		this.up = false;
		this.MoveDiv = false;
		this.camInput = false;
		this.complete = false;
		this._lastError = false;
		this._completed = false;
		this._completeNode = false;
		this._events = {};
		this.dom = false;
		this.arg = false;
	},
	renderComplete: function(serverdata) {
		if (!this.arg || this._destroyed) return;
		if (Object.prototype.toString.call(serverdata) !== "[object Array]") return;
		var scope = this.arg.scope,
			point = this._pointNode || scope.childNodes[0],
			pointClip = this._pointClip,
			complete = document.createElement("div"),
			length = 0,
			list = [],
			item,
			creatImg, completeA, mobileRoot, widget, this_ = this,
			i;
		for (i = 0; i < serverdata.length; i++) {
			item = serverdata[i];
			if (item && typeof item === "object") list.push(item);
		}
		length = list.length;
		if (point && point.className === "point" && (point.parentNode || pointClip)) {
			if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
			else if (point.parentNode) point.parentNode.removeChild(point);
			this._pointClip = false;
			if (this._pointNode === point) {
				this._pointNode = false;
				this._pointTextNode = false;
				this._pointHide = false;
			}
			if (this._tipNode === point) {
				this._tipNode = false;
				this._tipTextNode = false;
				this._tipStyle = false;
				if (this._tipTimer) {
					clearTimeout(this._tipTimer);
					this._tipTimer = null;
				}
			}
		}
		this.clearComplete();
		complete.className = "sp-complete" + (resolvePreviewRound(this.arg) ? " sp-complete-round" : "");
		this._completeNode = complete;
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
			creatImg.src = resolveUrl(this.arg.relativeUrl, list[i]["ImgUrl"] || "");
		}
		this.HTML5.EffectsReturn();
		this.HTML5.BOLBID && this.HTML5.URL.revokeObjectURL(this.HTML5.BOLBID);
		/*截图完成，释放 HTML5ZIP 前保留的原图*/
		releaseOriginalSource(this.HTML5);
		creatImg = document.createElement("DIV");
		creatImg.className = "sp-complete-txt";
		creatImg.innerHTML = '<strong><i aria-hidden="true">' + TIP_ICONS.success + '</i>恭喜你！截图成功</strong><p>以上是你图片的' + length + '种尺寸</p><a href="javascript:;" class="sp-complete-a">完成</a>';
		complete.appendChild(creatImg);
		completeA = complete.getElementsByTagName("a")[0];
		this.preview.close_();
		completeA.onclick = function() {
			completeA.onclick = null;
			this_._completed = false;
			complete.parentNode.removeChild(complete);
			this_._completeNode = false;
			if (this_.dom && this_.dom.root) {
				removeClass(this_.dom.root.parentNode, "sp-completed");
			}
			this_.again();
			this_.pointhandle(3e3, 10, "截图完成！已返回！", 3, TIP_COLORS.success, "#fff");
		};
	},
	CoordinateData: function() {
		var calcSmallerSize = function(W, H, P) {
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
		Smaller = calcSmallerSize(SendArry.IW || Math.round(this.formAllW * XYWHP), SendArry.IH || Math.round(this.formAllH * XYWHP), P);
		SendArry.IW = Smaller[0];
		SendArry.IH = Smaller[1];
		Smaller = calcSmallerSize(this.formAllW, this.formAllH, P);
		SendArry.FW = Smaller[0];
		SendArry.FH = Smaller[1];
		return SendArry;
	},
	/*组装最终提交内容：extraParams + upImg，钩子里看到的就是这份数据*/
	ExtendSubmitData: function(postArgs, outputs) {
		var data = {},
			key,
			list = [],
			blobs = [],
			i;
		if (Object.prototype.toString.call(postArgs) === "[object Object]") {
			for (key in postArgs) {
				if (Object.prototype.hasOwnProperty.call(postArgs, key)) {
					data[key] = postArgs[key];
				}
			}
		}
		if (Object.prototype.toString.call(outputs) === "[object Array]") {
			list = outputs;
		} else if (outputs && outputs.blob) {
			list = [outputs];
		}
		for (i = 0; i < list.length; i++) {
			if (list[i] && list[i].blob) blobs.push(list[i].blob);
		}
		/*单张保持 upImg Blob；多张为 upImg 数组，顺序与 outputSizes 一致*/
		data.upImg = blobs.length === 1 ? blobs[0] : blobs;
		return data;
	},
	/*保存截图并提交到后端；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址*/
	SendServer: function(postArgs, uploadUrl) {
		if (!this.canEdit("save")) return;
		/*uploadUrl 必填；开启 localSave 后不走后端，不需要 uploadUrl*/
		var saveUrl = resolveSaveUrl(this.arg, uploadUrl);
		if (!this.arg.localSave && !saveUrl) {
			this.SendUserMsg("请先在 init 的 uploadUrl 中配置截图接口地址，或调用时传入", 3e3, 0, TIP_COLORS.error, "#fff", false);
			this.emitError("save", "SAVE_NO_UPLOAD_URL", "请先在 init 的 uploadUrl 中配置截图接口地址，或调用时传入");
			return;
		}
		this._saveToken = (this._saveToken || 0) + 1;
		var saveToken = this._saveToken;
		var this_ = this,
			SendArry, HTML5 = this.HTML5,
			ResultData, submitData;
		this.beginSaving();
		/*保存中工具栏保持可见，只禁用全部交互；成功后由 finishSuccess 隐藏*/
		this.SendUserMsg("正在为你处理截图，稍等...", 0, 1, TIP_COLORS.wait, "#fff", false, false);
		var startSave = function() {
			if (saveToken !== this_._saveToken) return;
			/*等待提示期间用户可能已经点了特效，避免带着锁继续裁剪*/
			if (this_.HTML5.lock) {
				this_.endSaving();
				this_.SendUserMsg("特效处理中，请稍等...", 1500, 1, TIP_COLORS.wait, "#fff", false);
				this_.emitError("save", "SAVE_LOCKED", "特效处理中，请稍等...");
				return;
			}
			try {
				SendArry = this_.CoordinateData();
			} catch (e) {
				this_.endSaving();
				notifySaveError(this_, "SAVE_PROCESS_ERROR", "切割图片时严重报错，请更换浏览器试试，或者换张图片", e, "错误：切割图片时严重报错,请更换浏览器试试，或者换张图片");
				return;
			}

			var saveStage = "render",
				submitted = false,
				settled = false;

			/*后端或本地保存成功后统一走这里，保证 complete / 事件 / 内置界面行为一致*/
			function finishSuccess(serverdata) {
				if (saveToken !== this_._saveToken) return;
				/*保存成功：恢复交互并隐藏工具栏；失败时工具栏保持可见*/
				this_.endSaving();
				if (this_.arg && this_.arg.Shearbar) this_.arg.Shearbar.style.display = "none";
				/*成功时先收起“正在处理”提示；自定义 complete 不调用 renderComplete 时也能清理*/
				this_.pointhandle(-1, 0, "");
				/*记录旧图片和地址引用：complete 钩子或事件里可能已经导入新图，不能误删或覆盖*/
				var completedImages = this_.HTML5.Images,
					completedRunImgUrl = this_.runImgUrl;
				/*自定义 complete 默认只做通知，内置完成界面照常显示；钩子返回 false 可跳过*/
				var showComplete = true;
				if (typeof this_.complete === "function") {
					try {
						showComplete = this_.complete(serverdata) !== false;
					} catch (completeError) {
						window.console && window.console.error && window.console.error("ShearPhoto complete 钩子执行失败：", completeError);
					}
				}
				/*钩子里已经自己调用 renderComplete 时不重复创建*/
				if (showComplete && !this_._completed) {
					this_.renderComplete(serverdata);
				} else if (!this_._completed && this_.artworkW && this_.artworkH && this_.arg && this_.arg.Shearbar) {
					/*跳过内置完成界面时恢复底部工具栏，编辑器可以继续操作*/
					this_.arg.Shearbar.style.display = "";
				}
				this_.emit("complete", serverdata);
				/*只有内置完成界面接管时才释放原图、清空地址；自定义 complete 返回 false 不显示界面时，
				  编辑器仍可继续使用，必须保留原图供后续保存继续按原图输出*/
				if (this_._completed) {
					releaseOriginalSource(this_.HTML5);
					if (this_.HTML5.Images === completedImages) delete this_.HTML5.Images;
					if (this_.runImgUrl === completedRunImgUrl) this_.runImgUrl = false;
				}
			}

			function submit(outputs) {
				if (saveToken !== this_._saveToken) return;
				/*防止 GIF 编码或底层传输重复回调导致钩子、请求重复执行*/
				if (submitted) return;
				outputs = outputs || [];
				submitted = true;
				try {
					/*交给钩子的就是最终提交内容，字段与后端接收的一致*/
					submitData = this_.ExtendSubmitData(postArgs, outputs);
					if (typeof this_.arg.beforeSubmit === "function") {
						saveStage = "hook";
						var hookResult = this_.arg.beforeSubmit(submitData, this_);
						if (hookResult === false) {
							this_.endSaving();
							this_.SendUserMsg("已取消提交", 1500, 2, TIP_COLORS.info, "#fff", false);
							return;
						}
						/*只有普通对象才替换提交内容；Promise、数组等返回值不参与替换，避免误用时提交空数据*/
						if (Object.prototype.toString.call(hookResult) === "[object Object]") {
							submitData = hookResult;
						}
					}
					saveStage = "render";
					/*钩子/外部操作可能已经重选或导入新图，旧保存直接作废*/
					if (saveToken !== this_._saveToken) return;
					/*钩子可以替换 upImg：单张 Blob/File，或多张数组；未替换时使用本次生成结果*/
					var upImg = submitData.upImg,
						upImgType = Object.prototype.toString.call(upImg),
						finalBlobs = [],
						blobIndex,
						blobType;
					if (upImgType === "[object Array]") {
						for (blobIndex = 0; blobIndex < upImg.length; blobIndex++) {
							blobType = Object.prototype.toString.call(upImg[blobIndex]);
							if (blobType === "[object Blob]" || blobType === "[object File]") {
								finalBlobs.push(upImg[blobIndex]);
							}
						}
					} else if (upImg && (upImgType === "[object Blob]" || upImgType === "[object File]")) {
						finalBlobs.push(upImg);
					}
					if (!finalBlobs.length) {
						for (blobIndex = 0; blobIndex < outputs.length; blobIndex++) {
							if (outputs[blobIndex] && outputs[blobIndex].blob) {
								finalBlobs.push(outputs[blobIndex].blob);
							}
						}
					}
					if (this_.arg.localSave) {
						if (!finalBlobs.length) throw new Error("没有可保存的截图");
					} else {
						ResultData = HTML5.CanvasImg(SendArry, submitData, this_, finalBlobs);
					}
				} catch (e) {
					this_.endSaving();
					notifySaveError(this_, saveStage === "hook" ? "SAVE_HOOK_ERROR" : "SAVE_PROCESS_ERROR", "切割图片时严重报错，请更换浏览器试试，或者换张图片", e, "错误：切割图片时严重报错,请更换浏览器试试，或者换张图片");
					return;
				}
				if (saveToken !== this_._saveToken) return;
				if (this_.arg.localSave) {
					createLocalSaveResults(this_, finalBlobs, outputs, function(local) {
						if (saveToken !== this_._saveToken || settled) {
							for (var localIndex = 0; localIndex < local.urls.length; localIndex++) {
								window.URL.revokeObjectURL(local.urls[localIndex]);
							}
							return;
						}
						settled = true;
						this_.endSaving();
						releaseSaveSource(this_);
						releaseLocalResults(this_);
						this_._localResultUrls = local.urls;
						finishSuccess(local.results);
					}, function(error) {
						if (saveToken !== this_._saveToken) return;
						if (settled) return;
						settled = true;
						this_.endSaving();
						notifySaveError(this_, "SAVE_LOCAL_ERROR", "本地保存失败", error, "错误：" + (error && error.message ? error.message : "本地保存失败"));
					});
					return;
				}
				var carryState = true;
				try {
					carryState = this_.MyAjax.carry({
						url: saveUrl,
						data: ResultData,
						type: "POST",
						timeout: 9e4,
						async: true,
						lock: true,
						complete: false,
						success: function(serverdata) {
							if (saveToken !== this_._saveToken) return;
							/*同一次保存只结算一次，避免底层重复回调导致 complete 重复执行*/
							if (settled) return;
							settled = true;
							this_.endSaving();
							releaseSaveSource(this_);
							serverdata = window.ShearPhoto.JsonString.StringToJson(serverdata);
							if (serverdata === false) {
								notifySaveError(this_, "SAVE_BAD_RESPONSE", "后端返回内容无法解析", null);
								return;
							}
							if (serverdata && serverdata["erro"]) {
								notifySaveError(this_, "SAVE_BACKEND_ERROR", serverdata["erro"], serverdata);
								return;
							}
							if (Object.prototype.toString.call(serverdata) !== "[object Array]") {
								notifySaveError(this_, "SAVE_BAD_RESPONSE", "后端返回内容不是 JSON 数组", serverdata);
								return;
							}
							var responseValid = true,
								responseIndex,
								responseItem;
							for (responseIndex = 0; responseIndex < serverdata.length; responseIndex++) {
								responseItem = serverdata[responseIndex];
								if (!responseItem || typeof responseItem !== "object") {
									responseValid = false;
									break;
								}
							}
							if (!responseValid) {
								notifySaveError(this_, "SAVE_BAD_RESPONSE", "后端返回的数组项不是对象", serverdata);
								return;
							}
							finishSuccess(serverdata);
						},
						error: function(ErroMsg, ResponseText) {
							if (saveToken !== this_._saveToken) return;
							/*同一次保存只结算一次，避免 success 之后又收到 error 等重复上报*/
							if (settled) return;
							settled = true;
							this_.endSaving();
							/*0/504/505 为完全没收到响应；非 2xx 但响应体为空（如静态服务器对 POST 返回 405）同样视为服务端没返回数据；
							  只有后端真正返回了内容（错误页、报错 JSON 等）才用统一保存失败文案*/
							var noResponse = ErroMsg === 0 || ErroMsg === 504 || ErroMsg === 505 ||
								!String(ResponseText == null ? "" : ResponseText).replace(RE_TRIM, "");
							notifySaveError(this_, "SAVE_NETWORK_ERROR", "连接后端失败，可能超时或后端环境无法运行", ErroMsg, noResponse ? "无法连接服务器" : "截图保存失败");
						},
						cache: false
					});
				} catch (sendError) {
					this_.endSaving();
					notifySaveError(this_, "SAVE_SEND_ERROR", "保存请求发送失败", sendError);
					return;
				}
				if (carryState === false && saveToken === this_._saveToken) {
					this_.endSaving();
					notifySaveError(this_, "SAVE_SEND_ERROR", "保存请求发送失败", null);
				}
			}

			if (this_._gifSource || this_._gifRemoteUrl) {
				this_.SendUserMsg("正在生成 GIF 动画，请稍等...", 0, 1, TIP_COLORS.wait, "#fff", false, false);
				HTML5.buildGif(SendArry, this_, this_.arg.outputSizes, function(outputs) {
					if (saveToken !== this_._saveToken) return;
					submit(outputs);
				}, function(error) {
					if (saveToken !== this_._saveToken) return;
					this_.endSaving();
					var gifErrorText = error && error.message && /^GIF (帧数|尺寸)/.test(error.message) ? error.message : "GIF 动画生成失败，请重试";
					notifySaveError(this_, "GIF_ENCODE_ERROR", gifErrorText, error, "错误：" + gifErrorText);
				});
				return;
			}
			HTML5.buildStatic(SendArry, this_, this_.arg.outputSizes, function(outputs) {
				if (saveToken !== this_._saveToken) return;
				submit(outputs);
			}, function(error) {
				if (saveToken !== this_._saveToken) return;
				this_.endSaving();
				notifySaveError(this_, "SAVE_PROCESS_ERROR", "切割图片时严重报错，请更换浏览器试试，或者换张图片", error, "错误：切割图片时严重报错,请更换浏览器试试，或者换张图片");
			});
		};
		/*保存流程不依赖提示动画回调：提示被其他消息替换时也必须继续执行*/
		if (typeof window.requestAnimationFrame === "function") {
			window.requestAnimationFrame(function() {
				window.requestAnimationFrame(startSave);
			});
		} else {
			startSave();
		}
	},
	/*旧方法名兼容，已弃用：请改用 SendServer(postData, uploadUrl)*/
	SendPHP: function(postArgs, uploadUrl) {
		return this.SendServer(postArgs, uploadUrl);
	},
	DivDown: function(a) {
		var this_ = this,
			cfg = RESIZE_HANDLES[a];
		return function(event) {
			var gesture = dragGestureStart(this_, event),
				PNW = 1, PNH = 1, strLL = "NO", strTT = "NO", MaxW, MaxH, W, H, formParent, left, top, disX, disY;
			if (!gesture) return false;
			if (gesture.active) {
				W = this_.formAllW, H = this_.formAllH, formParent = this_.formParent, left = this_.formLeft, top = this_.formTop;
				if (cfg) {
					PNW = cfg.pnw, PNH = cfg.pnh, strLL = cfg.ll, strTT = cfg.tt;
					MaxW = resizeMaxSpace(cfg.maxW, left, top, W, H, this_.relatW, this_.relatH);
					MaxH = resizeMaxSpace(cfg.maxH, left, top, W, H, this_.relatW, this_.relatH);
					this_.drawfun = this_.arg.proportional[0] ?
						(cfg.axis === "W" ? this_.setWtrue : this_.setHtrue) :
						(cfg.free === "H" ? this_.setHfalse : cfg.free === "W" ? this_.setWfalse : this_.setWHfalse);
					this_.PointerShape(cfg.cursor);
				}
				disX = gesture.clientX - PNW * W;
				disY = gesture.clientY - PNH * H;

				if (typeof this_.DomMoveEve === "function") {
					/*上一轮手势若未正常结束，先取消残留帧再解绑，避免旧坐标写回*/
					typeof this_.DomMoveEve.cancel === "function" && this_.DomMoveEve.cancel();
					this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
				}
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
	reckon: function(obj) {
		this._size_(obj);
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
		return createDomUp(this);
	},
	DivWHFun: function() {
		this.DivW = this.arg.form.offsetWidth;
		this.DivH = this.arg.form.offsetHeight;
	},
	DomMove: function(this_, dom, disX, disY) {
		var argform = this_.arg.form,
			DivW = this_.DivW,
			DivH = this_.DivH,
			MoveScale, MoveFun = function() {},
			shifting = this_.arg.shifting = Object.prototype.toString.call(this_.arg.shifting) === "[object Array]" && this_.arg.shifting.length > 1 ? this_.arg.shifting : new Array(0, 0),
			argMoveWidth = this_.arg.MoveWidth - shifting[0],
			argMoveHeight = this_.arg.MoveHeight - shifting[1];
		bindDragEnd(this_, dom);
		var maxL = argMoveWidth - DivW,
			maxT = argMoveHeight - DivH,
			iL, iT, eveclientX, eveclientY;
		/*截框比可移动区域还大时，不允许出现负坐标，避免整框被拖出图片*/
		maxL < 0 && (maxL = 0);
		maxT < 0 && (maxT = 0);
		typeof this_.arg.MoveFun === "function" && (MoveFun = this_.arg.MoveFun);
		MoveScale = [maxL, maxT];
		function apply(eve) {
			if (this_.pinchActive) return false;
			eveclientX = this_.eveMold[3](eve, "clientX"), eveclientY = this_.eveMold[3](eve, "clientY");
			iL = clampRange(eveclientX - disX, -shifting[0], maxL);
			iT = clampRange(eveclientY - disY, -shifting[1], maxT);
			this_.HTML5.setLT(argform, iL + "px", iT + "px");
			MoveFun(iL, iT, MoveScale);
			return false;
		}
		return createDragMove(this_, apply);
	},
	DivDown: function() {
		var this_ = this;
		return function(event) {
			var gesture = dragGestureStart(this_, event);
			if (!gesture) return false;
			if (gesture.active) {
				var getLT = this_.HTML5.getLT(this_.arg.form),
					formLeft = safeParseFloat(getLT[0]),
					formTop = safeParseFloat(getLT[1]),
					disX = gesture.clientX - formLeft,
					disY = gesture.clientY - formTop;

				typeof this_.arg.DivDownFun === "function" && this_.arg.DivDownFun(this_);
				if (typeof this_.DomMoveEve === "function") {
					/*上一轮手势若未正常结束，先取消残留帧再解绑，避免旧坐标写回*/
					typeof this_.DomMoveEve.cancel === "function" && this_.DomMoveEve.cancel();
					this_.delEvent(document, this_.eveMold[1], this_.DomMoveEve);
				}
				this_.DomMoveEve = this_.DomMove(this_, this, disX, disY);
				this_.addEvent(document, this_.eveMold[1], this_.DomMoveEve);
			} else {
				this_.DomUp(this)();
			}
			return false;
		};
	},
	ShearPhotoDown: function(obj, fun) {
		bindDownEvents(obj, fun);
	},
	delShearPhotoDown: function(obj, fun) {
		unbindDownEvents(obj, fun);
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
		addEventSafe(obj, evetype, fun);
	},
	delEvent: function(obj, evetype, fun) {
		delEventSafe(obj, evetype, fun);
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
			window.console && window.console.error && window.console.error("ShearPhoto JsonToString:", e);
			return "";
		}
	},
	StringToJson: function(arrtxt) {
		if (typeof arrtxt !== "string") return false;
		try {
			/*只接受标准 JSON；禁止用 new Function 执行后端返回内容，避免不可信数据被当成脚本执行*/
			if (!window.JSON || typeof window.JSON.parse !== "function") return false;
			var array = window.JSON.parse(arrtxt);
			var type = this._type_(array);
			if (type !== "[object Object]" && type !== "[object Array]") return false;
			return array;
		} catch (e) {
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

/*中止当前请求：解绑事件、清理定时器并断开连接；主动取消不触发任何回调*/
window.ShearPhoto.MyAjax.prototype.abort = function() {
	var xmlhttp = this.xmlhttp,
		timer = this.timeout;
	this.stop = true;
	this.transit = true;
	this.xmlhttp = false;
	this.timeout = false;
	if (timer) clearTimeout(timer);
	if (!xmlhttp) return;
	xmlhttp.onreadystatechange = null;
	if (xmlhttp.upload) xmlhttp.upload.onprogress = null;
	try {
		xmlhttp.abort();
	} catch (error) {}
};

/*统一的 AJAX 入口：兼容字符串 / FormData、GET / POST、同步 / 异步、超时与上传进度。
  arg: { url, data, type, async, timeout, cache, lock, progress, complete, success, error }
  返回 false 表示锁未释放或环境不支持；请求已发起返回 true。
  success 只接收 2xx 响应并去掉首尾空白；error 接收状态码与原始响应文本：
  0 = 完全没收到响应（连不上/断网），504 = 超时，505 = 请求创建/发送失败*/
window.ShearPhoto.MyAjax.prototype.carry = function(arg) {
	if (!arg || !arg.url || typeof XMLHttpRequest === "undefined") return false;
	if (arg.lock && !this.transit) return false;
	var self = this,
		isFormData = Object.prototype.toString.call(arg.data) === "[object FormData]",
		method = String(arg.type || "GET").toUpperCase(),
		async = arg.async !== false,
		data = isFormData ? arg.data : (typeof arg.data === "string" ? arg.data.replace(RE_TRIM, "") : ""),
		url = arg.url,
		xmlhttp = new XMLHttpRequest(),
		timer = false,
		finished = false;

	/*统一结算：只执行一次，避免 readystatechange / 超时 / abort 重复回调*/
	function finish(code, text) {
		if (finished) return;
		finished = true;
		if (timer) {
			clearTimeout(timer);
			timer = false;
		}
		xmlhttp.onreadystatechange = null;
		if (xmlhttp.upload) xmlhttp.upload.onprogress = null;
		/*已被更晚的请求顶替：旧响应直接丢弃，不动当前请求状态*/
		if (self.xmlhttp !== xmlhttp) return;
		self.xmlhttp = false;
		self.timeout = false;
		self.transit = true;
		if (self.stop) return;
		if (code >= 200 && code < 300) {
			self.erromsg = false;
			self.serverdata = String(text == null ? "" : text).replace(RE_TRIM, "");
			if (typeof arg.success === "function") arg.success(self.serverdata);
			return;
		}
		self.erromsg = code;
		/*错误回调带上原始响应文本：保存等场景据此区分「服务端没返回任何数据」和「后端明确报错」*/
		if (typeof arg.error === "function") arg.error(code, String(text == null ? "" : text));
	}

	if (isFormData) method = "POST";
	if (method === "GET") {
		if (data) url += (url.indexOf("?") < 0 ? "?" : "&") + data;
		data = null;
	}
	self.transit = false;
	self.stop = false;
	self.erromsg = false;
	self.serverdata = false;
	self.xmlhttp = xmlhttp;
	xmlhttp.onreadystatechange = function() {
		if (finished) return;
		if (xmlhttp.readyState === 4) {
			finish(xmlhttp.status || 0, xmlhttp.responseText);
		} else if (xmlhttp.readyState === 0) {
			/*部分老内核连不上时只回到 0，不会进入 4*/
			finish(0, "");
		}
	};
	if (arg.progress && xmlhttp.upload) xmlhttp.upload.onprogress = arg.progress;
	try {
		xmlhttp.open(method, url, async);
		if (method !== "GET" && !isFormData) {
			xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		}
		if (method === "GET" && arg.cache !== true) {
			xmlhttp.setRequestHeader("If-Modified-Since", "0");
		}
		if (async && arg.timeout > 0) {
			timer = self.timeout = setTimeout(function() {
				if (finished) return;
				finish(504, "");
				try {
					xmlhttp.abort();
				} catch (error) {}
			}, arg.timeout);
		}
		typeof arg.complete === "function" && arg.complete();
		xmlhttp.send(method === "GET" ? null : data || null);
	} catch (error) {
		finish(505, "");
		return true;
	}
	/*同步请求：send 返回即结算；部分浏览器也会同步触发 readystatechange，finish 保证只执行一次*/
	if (!async) finish(xmlhttp.status || 0, xmlhttp.responseText);
	return true;
};

/*--------------------------与服务器交互数据JS部份结束-------------------------------------------------------------------------------*/





/*--------------------------选择上传截图的JS部份开始-------------------------------------------------------------------------------*/
window.ShearPhoto.frameUpImg = function(options) {
	var inputs, i;
	this.FORM = options.FORM || null;
	this.upfile = options.upfile || (this.FORM && this.FORM.upImg) || null;
	if (!this.upfile && this.FORM && this.FORM.getElementsByTagName) {
		inputs = this.FORM.getElementsByTagName("input");
		for (i = 0; i < inputs.length; i++) {
			if (inputs[i].name === "upImg") {
				this.upfile = inputs[i];
				break;
			}
		}
	}
	this.options = options;
	this.upfileclick = false;
	typeof options.erro !== "function" && (options.erro = function() {});
	this.parentNodes = this.upfile && this.upfile.parentNode;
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
		if (!this.upfile || !this.parentNodes) return;
		var change = this.upfile.onchange;
		this.upfile.onchange = this.upfile.onclick = null;
		this.parentNodes.removeChild(this.upfile);
		var inputfile = document.createElement("input");
		inputfile.setAttribute("type", "file");
		inputfile.setAttribute("name", "upImg");
		inputfile.setAttribute("accept", this.options.accept || IMAGE_ACCEPT);
		this.parentNodes.appendChild(inputfile);
		this.upfile = inputfile;
		this.upfile.onchange = change;
		this.upfile.onclick = this.upfileclick;
	},
	Upsubmit: function(upfile) {
		try {
			var filestype = upfile.value.split(".");
			filestype = Object.prototype.toString.call(filestype) === "[object Array]" ? filestype[filestype.length - 1] : "";
			filestype = filestype.toLowerCase();
			if (this.inArray(filestype, this.options.UpType) == -1) {
				this.DelCreateUpfile();
				this.options.erro("当前仅允许导入：" + imageTypesText(this.options.UpType));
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
			files.type && (type = files.type === "image/gif" ? "image/jpeg" : files.type,
				this.options.HTML5.ImagesType = saveImgMime(
					this.options.instance && this.options.instance.arg ? resolveForcedSaveType(this.options.instance.arg, files.type) : false,
					type));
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
			/*HEIC 和 AVIF / JXL 等新格式统一交给实例 loadFile，处理转换、格式校验和错误提示*/
			if (["jpg", "jpeg", "png", "webp"].indexOf(filestype) === -1) {
				var instance = this.options.instance,
					self = this;
				if (!instance || typeof instance.loadFile !== "function") {
					this.DelCreateUpfile();
					this.options.erro("当前实例不支持该图片格式，请改用 JPG / PNG");
					return;
				}
				typeof this.options.preced === "function" ? this.options.preced(function() {
					self.DelCreateUpfile();
					instance.loadFile(files);
				}) : (this.DelCreateUpfile(), instance.loadFile(files));
				return;
			}
			var this_ = this;
			typeof this.options.preced === "function" && this.options.preced(function() {
				zipSourcePreview({
					html5: this_.options.HTML5,
					source: files,
					zip: this_.options.HTML5ZIP,
					type: type,
					originalBlob: files,
					pending: true,
					success: function(DataUrl) {
						this_.DelCreateUpfile();
						typeof this_.fun === "function" && this_.fun({
							success: DataUrl
						}, true);
					},
					fail: function() {
						/*伪图片/损坏文件解码失败：关闭加载提示并恢复选图，避免界面一直卡在“正在加载”*/
						this_.DelCreateUpfile();
						this_.options.erro("无法读取图片");
					}
				});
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
		if (!this.upfile) return;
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
/*停止媒体流的所有轨道；close 之后迟到的流也必须释放，避免摄像头一直占用*/
function stopMediaStream(stream) {
	var tracks = stream && (typeof stream.getTracks === "function" ? stream.getTracks() : (typeof stream.getVideoTracks === "function" ? stream.getVideoTracks() : [])),
		i;
	if (!tracks) return;
	for (i = 0; i < tracks.length; i++) {
		if (tracks[i] && typeof tracks[i].stop === "function") tracks[i].stop();
	}
}

window.ShearPhoto.Camera = function(container, options) {
	this.container = container;
	this.options = options || {};
	this.stream = null;
	this.video = null;
	this.facingMode = this.options.facingMode || "user";
	this._streamToken = 0;
};

window.ShearPhoto.Camera.prototype = {
	open: function(callback) {
		var this_ = this,
			video,
			token;
		callback = typeof callback === "function" ? callback : function() {};
		/*getUserMedia 要求安全上下文：http 局域网 IP 下真机不可用，明确提示便于自查*/
		if (window.isSecureContext === false) {
			callback(new Error("H5 拍照需要安全上下文：请改用 HTTPS 或 localhost 访问"));
			return;
		}
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			callback(new Error("当前浏览器不支持 H5 拍照，请升级浏览器"));
			return;
		}
		if (!this.container) {
			callback(new Error("拍照容器不存在"));
			return;
		}
		this.close();
		token = this._streamToken = (this._streamToken || 0) + 1;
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
			/*close / switchCamera / destroy 之后迟到的流必须立即停止*/
			if (token !== this_._streamToken || !this_.video || this_.video !== video || !video.parentNode) {
				stopMediaStream(stream);
				return;
			}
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
			if (token !== this_._streamToken) return;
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
		this._streamToken = (this._streamToken || 0) + 1;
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
		script.src = relativeUrl + "js/alloyimage.js?v=" + WORKER_VERSION;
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
	idleTimer: false,
	/*Worker 空闲多久后自动释放（毫秒），避免长页面一直占住线程和引擎内存；0 表示常驻*/
	idleMs: 3e4,
	supported: function() {
		return !!(typeof Worker !== "undefined" && typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined" && typeof URL !== "undefined" && URL.createObjectURL);
	},
	/*没有排队任务时启动空闲计时；新任务进来会先清掉计时器*/
	maybeIdle: function() {
		var self_ = this,
			key;
		if (!this.idleMs || !this.worker) return;
		for (key in this.pending) {
			if (Object.prototype.hasOwnProperty.call(this.pending, key)) return;
		}
		if (this.idleTimer) clearTimeout(this.idleTimer);
		this.idleTimer = setTimeout(function() {
			self_.idleTimer = false;
			self_.release();
		}, this.idleMs);
	},
	/*终止 Worker 并让未完成任务失败，避免销毁后 Promise 一直悬挂*/
	release: function() {
		var worker = this.worker,
			key,
			error;
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = false;
		}
		if (!worker) return;
		this.worker = false;
		try {
			worker.terminate();
		} catch (e) {}
		error = new Error("特效 Worker 已释放");
		for (key in this.pending) {
			if (Object.prototype.hasOwnProperty.call(this.pending, key)) {
				this.pending[key].reject(error);
			}
		}
		this.pending = {};
	},
	get: function(relativeUrl) {
		if (!relativeUrl) return false;
		if (this.worker) return this.worker;
		if (!this.supported()) return false;
		try {
			var worker = new Worker(relativeUrl + "js/effects-worker.js?v=" + WORKER_VERSION),
				self_ = this;
			worker.onmessage = function(event) {
				var data = event.data,
					task = self_.pending[data.id];
				if (!task) return;
				delete self_.pending[data.id];
				if (data.error) {
					var err = new Error(data.error);
					err.limit = !!data.limit;
					task.reject(err);
				} else if (task.raw) {
					/*GIF 管线返回结构化结果（meta / 帧 / 编码缓冲），不做 blob 包装*/
					task.resolve(data);
				} else {
					task.resolve(data.buffer ? { width: data.width, height: data.height, data: new Uint8ClampedArray(data.buffer) } : data.blob);
				}
				self_.maybeIdle();
			};
			worker.onerror = function(event) {
				var id;
				if (self_.idleTimer) {
					clearTimeout(self_.idleTimer);
					self_.idleTimer = false;
				}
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
	apply: function(image, name, type, quality, relativeUrl, raw) {
		var worker = this.get(relativeUrl);
		if (!worker) return Promise.reject(new Error("Worker 不可用"));
		var self_ = this,
			id = ++this.uid;
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = false;
		}
		return createImageBitmap(image).then(function(bitmap) {
			return new Promise(function(resolve, reject) {
				if (self_.worker !== worker) {
					/*Worker 在解码期间被释放时同步释放位图，避免占住解码内存*/
					if (bitmap && typeof bitmap.close === "function") bitmap.close();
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
						self_.maybeIdle();
					},
					reject: function(error) {
						clearTimeout(timer);
						reject(error);
						self_.maybeIdle();
					}
				};
				try {
					worker.postMessage({
						id: id,
						name: name,
						type: type,
						quality: quality,
						raw: !!raw,
						bitmap: bitmap
					}, [bitmap]);
				} catch (error) {
					delete self_.pending[id];
					clearTimeout(timer);
					if (bitmap && typeof bitmap.close === "function") bitmap.close();
					reject(error);
					self_.maybeIdle();
				}
			});
		});
	},
	/*通用 Worker 请求：返回结构化结果（GIF 管线用），超时比单帧特效更宽*/
	request: function(payload, transfer, timeoutMs) {
		var worker = this.get(payload.relativeUrl);
		if (!worker) return Promise.reject(new Error("Worker 不可用"));
		var self_ = this,
			id = ++this.uid;
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = false;
		}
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
			}, timeoutMs || 60000);
			self_.pending[id] = {
				raw: true,
				resolve: function(data) {
					clearTimeout(timer);
					resolve(data);
					self_.maybeIdle();
				},
				reject: function(error) {
					clearTimeout(timer);
					reject(error);
					self_.maybeIdle();
				}
			};
			try {
				payload.id = id;
				worker.postMessage(payload, transfer || []);
			} catch (error) {
				delete self_.pending[id];
				clearTimeout(timer);
				reject(error);
				self_.maybeIdle();
			}
		});
	},
	/*GIF 解码（Worker 内缓存，切换特效不重复解码）*/
	gifDecode: function(opts) {
		return this.request({
			type: "gifDecode",
			relativeUrl: opts.relativeUrl,
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			limits: opts.limits
		}, [opts.buffer]);
	},
	/*GIF 管线：解码(缓存) + 可选缩放 + 批量帧特效 + 编码，一次往返*/
	gif: function(opts) {
		return this.request({
			type: "gif",
			relativeUrl: opts.relativeUrl,
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			name: opts.name || "",
			maxColors: opts.maxColors,
			scaleMaxEdge: opts.scaleMaxEdge || 0,
			wantFrames: !!opts.wantFrames,
			previewMaxColors: opts.previewMaxColors || 0,
			limits: opts.limits
		}, [opts.buffer]);
	},
	/*保存路径：主线程裁好的 raw 帧交给 Worker 编码，避免主线程跑量化与 LZW*/
	gifEncode: function(opts, transfer) {
		return this.request({
			type: "gifEncode",
			relativeUrl: opts.relativeUrl,
			width: opts.width,
			height: opts.height,
			looped: opts.looped,
			loopCount: opts.loopCount,
			maxColors: opts.maxColors,
			frames: opts.frames
		}, transfer);
	},
	/*保存整只 GIF：Worker 内裁剪 + 分档缩放 + 编码，主线程零像素操作*/
	gifSave: function(opts) {
		return this.request({
			type: "gifSave",
			relativeUrl: opts.relativeUrl,
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			crop: opts.crop,
			rotation: opts.rotation || 0,
			tiers: opts.tiers,
			name: opts.name || "",
			maxColors: opts.maxColors,
			limits: opts.limits
		}, [opts.buffer]);
	},
	/*保存路径：基准帧位图转移给 Worker，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
	gifEncodeBitmaps: function(opts, transfer) {
		return this.request({
			type: "gifEncodeBitmaps",
			relativeUrl: opts.relativeUrl,
			width: opts.width,
			height: opts.height,
			baseWidth: opts.baseWidth,
			baseHeight: opts.baseHeight,
			looped: opts.looped,
			loopCount: opts.loopCount,
			maxColors: opts.maxColors,
			frames: opts.frames
		}, transfer);
	}
};

})(window);
