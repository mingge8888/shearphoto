/*
 * 截框交互测试世界：在 Node 里加载真实 ShearPhoto 核心，用最小 DOM 桩驱动
 * 拖动、八点拉伸、双指缩放、底部工具栏缩放、旋转和视口宽度变化。
 */
export const HANDLES = ["Topleft", "Topmiddle", "TopRight", "leftmiddle", "Rightmiddle", "Bottomleft", "Bottommiddle", "BottomRight"];

const zoomArgs = new WeakMap();
const patchedCores = new WeakSet();

/* 记录底部工具栏缩放条 MoveFun 闭包，测试才能调用真实的 zoomMoveFun */
function patchMoveDiv(SP) {
	if (patchedCores.has(SP)) return;
	patchedCores.add(SP);
	const proto = SP.MoveDiv.prototype;
	const origin = proto.run;
	proto.run = function (arg) {
		const result = origin.call(this, arg);
		if (arg && arg.to && arg.to[0] && arg.to[0].__spZoomBar) zoomArgs.set(arg.to[0], arg);
		return result;
	};
}

function element(extra) {
	const el = Object.assign({
		style: {},
		addEventListener() {},
		removeEventListener() {},
		getBoundingClientRect() {
			return { left: 0, top: 0, width: this.offsetWidth || 0, height: this.offsetHeight || 0 };
		}
	}, extra || {});
	return el;
}

function clamp(value, min, max) {
	if (!(value > min)) value = min;
	if (value > max) value = max;
	return value;
}

export function createWorld(SP, config) {
	patchMoveDiv(SP);
	const cfg = Object.assign({
		naturalW: 1600,
		naturalH: 1200,
		relatW: 600,
		relatH: 400,
		cropW: 130,
		cropH: 130,
		left: undefined,
		top: undefined,
		min: 50,
		ratio: 1,
		max: "auto",
		border: 0
	}, config || {});
	if (cfg.ratio > 0) cfg.cropH = Math.max(1, Math.round(cfg.cropW / cfg.ratio));

	const positions = new Map();
	function pos(el) {
		if (!positions.has(el)) positions.set(el, { left: 0, top: 0 });
		return positions.get(el);
	}
	const html5 = {
		lock: false,
		getLT(el) {
			const p = pos(el);
			return [p.left + "px", p.top + "px"];
		},
		setLT(el, l, t) {
			const p = pos(el);
			p.left = parseFloat(l);
			p.top = parseFloat(t);
			if (el.style) {
				el.style.left = l;
				el.style.top = t;
			}
		},
		setL(el, l) {
			pos(el).left = parseFloat(l);
			if (el.style) el.style.left = l;
		},
		setT(el, t) {
			pos(el).top = parseFloat(t);
			if (el.style) el.style.top = t;
		}
	};

	const Mdouble = Math.max(0, cfg.border) * 2;
	const argForm = element({ style: { width: cfg.cropW + "px", height: cfg.cropH + "px" } });
	const formParent = element();
	const scope = element();
	/* 模拟真实 DOM：写 scope.style.width/height 后 offsetWidth/Height 立即变化（含 2px 边框） */
	Object.defineProperty(scope.style, "width", {
		configurable: true,
		get() { return this._width || ""; },
		set(value) {
			this._width = value;
			scope.offsetWidth = (parseFloat(value) || 0) + 2;
		}
	});
	Object.defineProperty(scope.style, "height", {
		configurable: true,
		get() { return this._height || ""; },
		set(value) {
			this._height = value;
			scope.offsetHeight = (parseFloat(value) || 0) + 2;
		}
	});
	scope.style.width = cfg.relatW + "px";
	scope.style.height = cfg.relatH + "px";
	scope.parentNode = { style: {}, parentNode: { style: {} } };
	const relat = element();
	const imgMain = element({ style: { width: "0px", height: "0px", transform: "" } });
	const imgDom = element({ style: { width: "0px", height: "0px", transform: "" } });
	const black = element({ style: {} });
	const selectBox = element({ style: {} });
	const effects = element({ style: { display: "none" }, offsetWidth: 0 });
	const shearbar = element({ style: {} });
	const zoomDist = element({ offsetWidth: 200, offsetHeight: 40, clientWidth: 200, clientHeight: 40 });
	const zoomBar = element({ offsetWidth: 20, offsetHeight: 10, clientWidth: 20, clientHeight: 10 });
	zoomBar.__spZoomBar = true;

	const inst = Object.create(SP.prototype);
	const proportional = cfg.ratio > 0 ? [cfg.ratio, cfg.cropW, cfg.cropH] : [0, cfg.cropW, cfg.cropH];
	Object.assign(inst, {
		eveMold: false,
		DomMoveEve: false,
		DomUpEve: false,
		pinchActive: false,
		pinchState: false,
		Mdouble: Mdouble,
		Min: cfg.min,
		BoxW: cfg.relatW,
		BoxH: cfg.relatH,
		Border: cfg.border || 0,
		ImgScales: cfg.naturalW / cfg.naturalH,
		ImgOWidth: cfg.naturalW,
		ImgOHeight: cfg.naturalH,
		formLeft: 0,
		formTop: 0,
		formW: cfg.cropW,
		formH: cfg.cropH,
		formAllW: cfg.cropW + Mdouble,
		formAllH: cfg.cropH + Mdouble,
		relatW: cfg.relatW,
		relatH: cfg.relatH,
		relatL: 0,
		relatT: 0,
		saveL: false,
		saveT: false,
		rotate: 0,
		transform: "transform",
		formParent: formParent,
		HTML5: html5,
		ImgRotateFun(W, H) { return [W, H]; },
		preview: { WH: [], isW: [], isH: [], dom: false, handle() {}, close_() {} },
		arg: {
			Max: cfg.max,
			proportional: proportional,
			form: argForm,
			FormStyle: argForm.style,
			ImgMain: imgMain,
			ImgMainStyle: imgMain.style,
			ImgDom: imgDom,
			ImgDomStyle: imgDom.style,
			relat: relat,
			RelatStyle: relat.style,
			black: black,
			BlackStyle: black.style,
			scope: scope,
			scopeWidth: cfg.relatW,
			scopeHeight: cfg.relatH,
			SelectBox: selectBox,
			Effects: effects,
			Shearbar: shearbar,
			ZoomDist: zoomDist,
			ZoomBar: zoomBar,
			translate3d: false,
			traverse: false,
			mobileUI: false,
			mobilePreview: true
		},
		addEvent() {},
		delEvent() {},
		selectionempty() {},
		PointerShape() {},
		DelPointerShape() {},
		layoutComplete() {},
		canEdit() { return true; }
	});
	Object.defineProperty(relat, "offsetWidth", {
		configurable: true,
		get() { return inst.relatW || inst.BoxW; }
	});
	Object.defineProperty(relat, "offsetHeight", {
		configurable: true,
		get() { return inst.relatH || inst.BoxH; }
	});
	relat.getBoundingClientRect = function () {
		return { left: inst.relatL, top: inst.relatT, width: inst.relatW, height: inst.relatH };
	};
	scope.getBoundingClientRect = function () {
		return { left: 0, top: 0, width: inst.BoxW, height: inst.BoxH };
	};
	/* cropScreenCenter 读取 movebox 的屏幕位置：相对位置 + relat 偏移 */
	formParent.getBoundingClientRect = function () {
		const p = pos(formParent);
		return { left: p.left + inst.relatL, top: p.top + inst.relatT, width: inst.formAllW, height: inst.formAllH };
	};

	inst.width = cfg.naturalW;
	inst.height = cfg.naturalH;
	inst.MaxMinLimit.call(inst, inst);

	const maxLeft = Math.max(0, Math.min(inst.BoxW, inst.ImgWidth || cfg.relatW) - inst.formAllW);
	const maxTop = Math.max(0, Math.min(inst.BoxH, inst.ImgHeight || cfg.relatH) - inst.formAllH);
	inst.formLeft = cfg.left === undefined ? Math.round(maxLeft / 2) : clamp(cfg.left, 0, maxLeft);
	inst.formTop = cfg.top === undefined ? Math.round(maxTop / 2) : clamp(cfg.top, 0, maxTop);
	pos(formParent).left = inst.formLeft;
	pos(formParent).top = inst.formTop;

	function sync() {
		const p = pos(formParent);
		p.left = inst.formLeft;
		p.top = inst.formTop;
		argForm.style.width = inst.formW + "px";
		argForm.style.height = inst.formH + "px";
	}
	sync();
	inst.setinitial(inst.arg);
	sync();

	const moveDiv = new SP.MoveDiv();
	moveDiv.HTML5 = html5;
	moveDiv.selectionempty = function () {};
	moveDiv.addEvent = function () {};
	moveDiv.delEvent = function () {};
	moveDiv.reckon({ offsetWidth: cfg.relatW, offsetHeight: cfg.relatH }, false);
	moveDiv.arg = {
		to: [argForm],
		form: formParent,
		MoveWidth: inst.relatW,
		MoveHeight: inst.relatH,
		shifting: [],
		center: 1,
		cursor: "move",
		centerFront() {
			return [inst.relatW, inst.relatH];
		},
		DivDownFun(t) {
			t.arg.MoveWidth = inst.relatW;
			t.arg.MoveHeight = inst.relatH;
			t.DivW = inst.formW + inst.Mdouble;
			t.DivH = inst.formH + inst.Mdouble;
		},
		centerfun(l, t, tt) {
			inst.formLeft = l;
			inst.formTop = t;
			inst.saveL = l + inst.relatL;
			inst.saveT = t + inst.relatT;
			const p = pos(formParent);
			p.left = l;
			p.top = t;
			tt.arg.MoveWidth = inst.relatW;
			tt.arg.MoveHeight = inst.relatH;
			tt.DivW = inst.formW + inst.Mdouble;
			tt.DivH = inst.formH + inst.Mdouble;
		},
		MoveFun(l, t) {
			inst.formLeft = l;
			inst.formTop = t;
			inst.saveL = l + inst.relatL;
			inst.saveT = t + inst.relatT;
			const p = pos(formParent);
			p.left = l;
			p.top = t;
		}
	};
	moveDiv.DivW = inst.formW + inst.Mdouble;
	moveDiv.DivH = inst.formH + inst.Mdouble;
	inst.MoveDiv = moveDiv;
	moveDiv.SetCenter(moveDiv.arg);
	sync();
	inst.zoom();
	sync();

	function eventPoint(mode, x, y) {
		if (mode === "touch") {
			return {
				cancelable: true,
				preventDefault() {},
				stopPropagation() {},
				touches: [{ clientX: x, clientY: y }],
				changedTouches: [{ clientX: x, clientY: y }]
			};
		}
		return { button: 0, clientX: x, clientY: y, preventDefault() {}, stopPropagation() {} };
	}

	function drag(sx, sy, ex, ey, mode) {
		mode = mode || "mouse";
		sync();
		if (typeof moveDiv.DivDownEVe !== "function") moveDiv.DivDownEVe = moveDiv.DivDown();
		moveDiv.DivDownEVe(eventPoint(mode, sx, sy));
		moveDiv.DomMoveEve(eventPoint(mode, ex, ey));
		moveDiv.DomUp(moveDiv)();
		sync();
	}

	function handlePoint(handle, w, h, left, top) {
		switch (handle) {
			case "Topleft": return [left, top];
			case "Topmiddle": return [left + w / 2, top];
			case "TopRight": return [left + w, top];
			case "leftmiddle": return [left, top + h / 2];
			case "Rightmiddle": return [left + w, top + h / 2];
			case "Bottomleft": return [left, top + h];
			case "Bottommiddle": return [left + w / 2, top + h];
			default: return [left + w, top + h];
		}
	}

	function resize(handle, dx, dy, mode) {
		mode = mode || "mouse";
		sync();
		const start = handlePoint(handle, inst.formAllW, inst.formAllH, inst.formLeft, inst.formTop);
		const down = inst.DivDown(handle);
		down(eventPoint(mode, start[0], start[1]));
		const mover = inst.DomMoveEve;
		if (typeof mover !== "function") throw new Error("拉伸处理器未安装：" + handle);
		mover(eventPoint(mode, start[0] + dx, start[1] + dy));
		inst.DomUp(inst)();
		sync();
	}

	/* 性能测试用：一次按下后连续 move，避免把按下/松开开销算进每次移动 */
	function beginDrag(sx, sy, mode) {
		mode = mode || "mouse";
		sync();
		if (typeof moveDiv.DivDownEVe !== "function") moveDiv.DivDownEVe = moveDiv.DivDown();
		moveDiv.DivDownEVe(eventPoint(mode, sx, sy));
		return {
			move: function (ex, ey) {
				moveDiv.DomMoveEve(eventPoint(mode, ex, ey));
			},
			end: function () {
				moveDiv.DomUp(moveDiv)();
				sync();
			}
		};
	}

	function beginResize(handle, mode) {
		mode = mode || "mouse";
		sync();
		const start = handlePoint(handle, inst.formAllW, inst.formAllH, inst.formLeft, inst.formTop);
		const down = inst.DivDown(handle);
		down(eventPoint(mode, start[0], start[1]));
		return {
			start: start,
			move: function (dx, dy) {
				inst.DomMoveEve(eventPoint(mode, start[0] + dx, start[1] + dy));
			},
			end: function () {
				inst.DomUp(inst)();
				sync();
			}
		};
	}

	let pinchBound = false;
	function pinch(factor, vertical) {
		if (!pinchBound) {
			inst.bindPinch();
			pinchBound = true;
		}
		const cx = inst.formLeft + inst.formAllW / 2,
			cy = inst.formTop + inst.formAllH / 2,
			d = 80;
		scope._listeners = scope._listeners || {};
		const startEvent = {
			cancelable: true,
			preventDefault() {},
			stopPropagation() {},
			touches: [
				{ clientX: cx - d / 2, clientY: cy - (vertical ? d / 3 : 0) },
				{ clientX: cx + d / 2, clientY: cy + (vertical ? d / 3 : 0) }
			]
		};
		dispatchScope("touchstart", startEvent);
		const half = (d * factor) / 2;
		dispatchScope("touchmove", {
			cancelable: true,
			preventDefault() {},
			stopPropagation() {},
			touches: [
				{ clientX: cx - half, clientY: cy - (vertical ? half / 1.5 : 0) },
				{ clientX: cx + half, clientY: cy + (vertical ? half / 1.5 : 0) }
			]
		});
		dispatchScope("touchend", { touches: [], changedTouches: [], preventDefault() {} });
		sync();
	}

	function dispatchScope(type, event) {
		const list = scope._listeners && scope._listeners[type] || [];
		list.forEach(function (fn) { fn(event); });
	}
	scope.addEventListener = function (type, fn) {
		(scope._listeners || (scope._listeners = {}))[type] = (scope._listeners[type] || []).concat(fn);
	};
	scope.removeEventListener = function (type, fn) {
		if (!scope._listeners || !scope._listeners[type]) return;
		scope._listeners[type] = scope._listeners[type].filter(function (item) { return item !== fn; });
	};

	function zoom(factor) {
		sync();
		const result = inst.Zoom(factor);
		sync();
		return result;
	}

	/* 底部工具栏缩放条：L 为滑块像素位置，0=最小，bisect=1 倍，maxL=最大 */
	function zoomRange() {
		return {
			bisect: inst._zoomBisect,
			maxL: inst._zoomMaxL
		};
	}

	function zoomLForScale(scale) {
		const range = zoomRange();
		const value = scale <= 1 ? (scale * 100 - 10) * range.bisect / 90 : (scale + 1) * range.bisect / 2;
		return clamp(value, 0, range.maxL);
	}

	function currentScale() {
		const width = parseFloat(inst.arg.ImgMain.style.width) || inst.artworkW;
		return width / inst.artworkW;
	}

	function slideZoomTo(L) {
		const arg = zoomArgs.get(zoomBar);
		if (!arg || typeof arg.MoveFun !== "function") throw new Error("未捕获底部缩放条处理器");
		arg.DivDownFun && arg.DivDownFun();
		arg.MoveFun(clamp(L, 0, inst._zoomMaxL));
		sync();
	}

	function slideZoom(steps, from, to) {
		const arg = zoomArgs.get(zoomBar);
		if (!arg) throw new Error("未捕获底部缩放条处理器");
		if (arg.DivDownFun) arg.DivDownFun();
		steps = Math.max(1, steps);
		for (let i = 1; i <= steps; i++) {
			arg.MoveFun(from + (to - from) * i / steps);
		}
		sync();
	}

	function rotate(direction) {
		sync();
		inst.Rotate(direction);
		sync();
	}

	function resizeViewport(w, h) {
		inst.arg.scopeWidth = w;
		inst.arg.scopeHeight = h;
		inst.resizeLayout();
		sync();
	}

	function snap() {
		return {
			left: inst.formLeft,
			top: inst.formTop,
			w: inst.formAllW,
			h: inst.formAllH,
			relatW: inst.relatW,
			relatH: inst.relatH,
			imgW: inst.ImgWidth,
			imgH: inst.ImgHeight,
			artworkW: inst.artworkW,
			artworkH: inst.artworkH
		};
	}

	function center() {
		return {
			x: inst.relatL + inst.formLeft + inst.formAllW / 2,
			y: inst.relatT + inst.formTop + inst.formAllH / 2
		};
	}

	/* 大图可视中心：CSS 尺寸 + translate3d 位置 + 旋转补偿 translate */
	function imageCenter() {
		const style = inst.arg.ImgMain.style;
		const dw = parseFloat(style.width) || 0;
		const dh = parseFloat(style.height) || 0;
		const transform = style.transform || "";
		/* translate3d 未启用时位置写在 left/top 上 */
		let left = parseFloat(style.left) || 0;
		let top = parseFloat(style.top) || 0;
		let tx = 0;
		let ty = 0;
		const positioned = /translate3d\(([^)]*)\)/i.exec(transform);
		if (positioned) {
			const parts = positioned[1].split(",");
			left = parseFloat(parts[0]) || 0;
			top = parseFloat(parts[1]) || 0;
		}
		const rotated = /translate\(([^)]*)\)/i.exec(transform);
		if (rotated) {
			const parts = rotated[1].split(",");
			tx = parseFloat(parts[0]) || 0;
			ty = parseFloat(parts[1]) || 0;
		}
		const angle = ((inst.rotate % 360) + 360) % 360;
		let offsetX = 0;
		let offsetY = 0;
		if (angle === 90) {
			offsetX = -ty;
			offsetY = tx;
		} else if (angle === 270) {
			offsetX = ty;
			offsetY = -tx;
		}
		return {
			x: inst.relatL + left + dw / 2 + offsetX,
			y: inst.relatT + top + dh / 2 + offsetY,
			dw: dw,
			dh: dh,
			transform: transform
		};
	}

	return {
		inst,
		scope,
		zoomBar,
		drag,
		resize,
		beginDrag,
		beginResize,
		pinch,
		zoom,
		rotate,
		resizeViewport,
		zoomRange,
		zoomLForScale,
		currentScale,
		slideZoom,
		slideZoomTo,
		snap,
		center,
		imageCenter,
		HANDLES
	};
}
