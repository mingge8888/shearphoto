/**
 * 移动端触摸兼容性单元测试
 *
 * 用 vm 加载真实的 ShearPhoto 核心，伪造 iOS / 安卓常见的触摸事件，
 * 覆盖：触摸识别、多指手势、touchcancel、passive 监听、页面手势锁、
 * 结束回调次数，以及八个手柄拉伸与双指缩放的几何回归。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const corePath = fileURLToPath(new URL("../shearphoto_common/js/ShearPhoto.js", import.meta.url));
const source = fs.readFileSync(corePath, "utf8");

let fakeNow = 0;
function FakeDate() {
	return new Date();
}
FakeDate.now = function () {
	fakeNow += 20;
	return fakeNow;
};

/*记录 addEventListener 的元素，便于断言监听器有没有重复或残留*/
function createEmitter() {
	const map = new Map();
	return {
		_map: map,
		addEventListener(type, fn, options) {
			const list = map.get(type) || [];
			const capture = options === true || !!(options && options.capture);
			if (!list.some((item) => item.fn === fn && item.capture === capture)) {
				list.push({ fn: fn, capture: capture, passive: !!(options && options.passive) });
			}
			map.set(type, list);
		},
		removeEventListener(type, fn) {
			const list = map.get(type) || [];
			map.set(type, list.filter((item) => item.fn !== fn));
		},
		count(type) {
			return (map.get(type) || []).length;
		},
		dispatch(type, event) {
			const list = (map.get(type) || []).slice();
			for (const item of list) item.fn(event);
		},
		clear() {
			map.clear();
		}
	};
}

function createClassList() {
	const set = new Set();
	return {
		add(name) { set.add(name); },
		remove(name) { set.delete(name); },
		contains(name) { return set.has(name); }
	};
}

const sandbox = {};
sandbox.window = sandbox;
sandbox.document = Object.assign(createEmitter(), {
	readyState: "complete",
	documentElement: {
		clientWidth: 375,
		clientHeight: 667,
		scrollWidth: 375,
		scrollHeight: 667,
		classList: createClassList()
	},
	body: { style: {} },
	head: { appendChild() {} },
	getElementById() { return null; },
	querySelector() { return null; },
	createElement() { return { style: {}, appendChild() {} }; }
});
const winEmitter = createEmitter();
sandbox.addEventListener = winEmitter.addEventListener.bind(winEmitter);
sandbox.removeEventListener = winEmitter.removeEventListener.bind(winEmitter);
sandbox.navigator = { userAgent: "node", maxTouchPoints: 1 };
sandbox.console = console;
sandbox.Date = FakeDate;
sandbox.JSON = JSON;
sandbox.Math = Math;
sandbox.setTimeout = setTimeout;
sandbox.clearTimeout = clearTimeout;
sandbox.requestAnimationFrame = function (fn) {
	fn();
	return 1;
};
sandbox.cancelAnimationFrame = function () {};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

const ShearPhoto = sandbox.ShearPhoto;
const HANDLES = ["Topleft", "Topmiddle", "TopRight", "leftmiddle", "Rightmiddle", "Bottomleft", "Bottommiddle", "BottomRight"];

function seededRandom(seed) {
	return function () {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function touchAt(x, y, extra) {
	const event = {
		cancelable: true,
		prevented: false,
		preventDefault() { this.prevented = true; },
		stopPropagation() {},
		touches: [{ clientX: x, clientY: y }]
	};
	if (extra) Object.assign(event, extra);
	return event;
}

function twoTouchAt(x1, y1, x2, y2, extra) {
	const event = {
		cancelable: true,
		prevented: false,
		preventDefault() { this.prevented = true; },
		stopPropagation() {},
		touches: [
			{ clientX: x1, clientY: y1 },
			{ clientX: x2, clientY: y2 }
		]
	};
	if (extra) Object.assign(event, extra);
	return event;
}

function createWorld(options) {
	const relatW = options.relatW;
	const relatH = options.relatH;
	const cropW = options.cropW;
	const cropH = options.cropH;
	const min = options.min === undefined ? 50 : options.min;
	const ratio = options.ratio || 0;
	const border = 2;
	const left = options.left === undefined ? Math.round((relatW - (cropW + border)) / 2) : options.left;
	const top = options.top === undefined ? Math.round((relatH - (cropH + border)) / 2) : options.top;

	const argForm = { style: { width: cropW + "px", height: cropH + "px" } };
	const formParent = { style: {} };
	const positions = new Map();
	function ensurePos(el) {
		if (!positions.has(el)) positions.set(el, { left: 0, top: 0 });
		return positions.get(el);
	}
	ensurePos(formParent).left = left;
	ensurePos(formParent).top = top;

	const html5 = {
		lock: false,
		getLT(el) {
			const pos = ensurePos(el);
			return [pos.left + "px", pos.top + "px"];
		},
		setLT(el, l, t) {
			const pos = ensurePos(el);
			pos.left = parseFloat(l);
			pos.top = parseFloat(t);
		},
		setL(el, l) { ensurePos(el).left = parseFloat(l); },
		setT(el, t) { ensurePos(el).top = parseFloat(t); }
	};

	const scope = {
		_listeners: {},
		offsetWidth: relatW + 2,
		offsetHeight: relatH + 2,
		style: {},
		parentNode: { style: {}, parentNode: { style: {} } },
		addEventListener(type, fn) {
			(this._listeners[type] || (this._listeners[type] = [])).push(fn);
		},
		dispatch(type, event) {
			for (const fn of this._listeners[type] || []) fn(event);
		}
	};

	const imgW = relatW * 2;
	const imgH = relatH * 2;
	const imgMain = { style: { width: imgW + "px", height: imgH + "px", transform: "" } };
	const imgDom = { style: { width: imgW + "px", height: imgH + "px", transform: "" } };
	let upCalls = 0;

	const inst = Object.create(ShearPhoto.prototype);
	Object.assign(inst, {
		eveMold: false,
		DomMoveEve: false,
		DomUpEve: false,
		pinchActive: false,
		pinchState: false,
		formLeft: left,
		formTop: top,
		formW: cropW,
		formH: cropH,
		formAllW: cropW + border,
		formAllH: cropH + border,
		Mdouble: border,
		Min: min,
		relatW,
		relatH,
		relatL: 0,
		relatT: 0,
		saveL: false,
		saveT: false,
		BoxW: relatW,
		BoxH: relatH,
		artworkW: imgW,
		artworkH: imgH,
		ImgWidth: imgW,
		ImgHeight: imgH,
		ImgScales: imgW / imgH,
		rotate: 0,
		formParent,
		HTML5: html5,
		arg: {
			proportional: ratio > 0 ? [ratio, cropW + border, cropH + border] : [0, cropW + border, cropH + border],
			form: argForm,
			ImgMain: imgMain,
			ImgDom: imgDom,
			relat: { style: {} },
			black: { style: {} },
			SelectBox: { style: {} },
			Effects: { style: { display: "none" }, offsetWidth: 0 },
			Shearbar: { style: {} },
			scopeWidth: relatW,
			scopeHeight: relatH,
			ZoomDist: { clientWidth: 100, clientHeight: 20 },
			ZoomBar: { offsetWidth: 20, offsetHeight: 10 },
			translate3d: false,
			traverse: false,
			scope,
			UpFun() { upCalls++; }
		},
		addEvent: ShearPhoto.prototype.addEvent,
		delEvent: ShearPhoto.prototype.delEvent,
		selectionempty() {},
		PointerShape() {},
		DelPointerShape() {},
		MovePhoto() {},
		canEdit() { return true; },
		transform: "transform",
		ImgRotateFun(W, H) { return [W, H]; },
		preview: { WH: [], dom: false, handle() {}, close_() {} }
	});
	inst.drawfun = ratio > 0 ? inst.setHtrue : inst.setWHfalse;
	inst.layoutComplete = function () {};
	inst.zoom = function () {
		this._zoomMaxL = 80;
		this._zoomBisect = 40;
	};

	/*构造模拟拖动实例*/
	function createMoveDiv() {
		const moveDiv = new ShearPhoto.MoveDiv();
		moveDiv.HTML5 = html5;
		moveDiv.selectionempty = function () {};
		moveDiv.arg = {
			to: [argForm],
			form: formParent,
			MoveWidth: relatW,
			MoveHeight: relatH,
			shifting: [],
			center: 1,
			cursor: "pointer",
			DivDownFun(t) {
				t.arg.MoveWidth = inst.relatW;
				t.arg.MoveHeight = inst.relatH;
				t.DivW = inst.formW + inst.Mdouble;
				t.DivH = inst.formH + inst.Mdouble;
			},
			MoveFun(l, t) {
				inst.formLeft = l;
				inst.formTop = t;
				inst.saveL = l + inst.relatL;
				inst.saveT = t + inst.relatT;
				const pos = ensurePos(formParent);
				pos.left = l;
				pos.top = t;
			}
		};
		moveDiv.DivW = inst.formW + inst.Mdouble;
		moveDiv.DivH = inst.formH + inst.Mdouble;
		moveDiv.DivDownEVe = moveDiv.DivDown();
		return moveDiv;
	}
	const resizeMoveDiv = createMoveDiv();
	inst.MoveDiv = resizeMoveDiv;

	function sync() {
		const pos = ensurePos(formParent);
		pos.left = inst.formLeft;
		pos.top = inst.formTop;
		argForm.style.width = inst.formW + "px";
		argForm.style.height = inst.formH + "px";
	}
	sync();

	function drag(toX, toY, extra) {
		sync();
		const fromX = inst.formLeft + inst.formAllW / 2;
		const fromY = inst.formTop + inst.formAllH / 2;
		const moveDiv = createMoveDiv();
		moveDiv.DivDownEVe(touchAt(fromX, fromY, extra));
		moveDiv.DomMoveEve(touchAt(toX, toY, extra));
		moveDiv.DomUp(moveDiv)();
	}

	function resize(handle, toX, toY, extra) {
		sync();
		inst.drawfun = ratio > 0 ? inst.setHtrue : inst.setWHfalse;
		const fromX = inst.formLeft + inst.formAllW / 2;
		const fromY = inst.formTop + inst.formAllH / 2;
		const down = inst.DivDown(handle);
		down(touchAt(fromX, fromY, extra));
		assert.equal(typeof inst.DomMoveEve, "function", "手柄未安装拉伸事件：" + handle);
		inst.DomMoveEve(touchAt(toX, toY, extra));
		inst.DomUp(inst)();
	}

	let pinchBound = false;
	function bindPinch() {
		if (!pinchBound) {
			inst.bindPinch();
			pinchBound = true;
		}
	}

	function pinchEvents(factor) {
		const cx = inst.formLeft + inst.formAllW / 2;
		const cy = inst.formTop + inst.formAllH / 2;
		const dist = 80;
		const start = twoTouchAt(cx - dist / 2, cy, cx + dist / 2, cy);
		const half = (dist * factor) / 2;
		const move = twoTouchAt(cx - half, cy, cx + half, cy);
		const end = { touches: [], prevented: false, preventDefault() { this.prevented = true; } };
		return { start, move, end };
	}

	function pinch(factor) {
		bindPinch();
		const events = pinchEvents(factor);
		scope.dispatch("touchstart", events.start);
		scope.dispatch("touchmove", events.move);
		scope.dispatch("touchend", events.end);
	}

	function snapshot() {
		return [inst.formLeft, inst.formTop, inst.formAllW, inst.formAllH];
	}

	function getUpCalls() {
		return upCalls;
	}

	return {
		inst,
		scope,
		formParent,
		argForm,
		createMoveDiv,
		drag,
		resize,
		pinch,
		bindPinch,
		pinchEvents,
		snapshot,
		getUpCalls
	};
}

function assertInside(inst, label) {
	const eps = 1e-6;
	const w = inst.formAllW;
	const h = inst.formAllH;
	assert.ok(Number.isFinite(inst.formLeft) && Number.isFinite(inst.formTop) && Number.isFinite(w) && Number.isFinite(h), "出现 NaN/Infinity：" + label);
	assert.ok(inst.formLeft >= -eps, "左边越出图片：" + label);
	assert.ok(inst.formTop >= -eps, "上边越出图片：" + label);
	assert.ok(inst.formLeft + w <= inst.relatW + eps, "右边越出图片：" + label);
	assert.ok(inst.formTop + h <= inst.relatH + eps, "下边越出图片：" + label);
	assert.ok(w >= Math.min(inst.Min, inst.relatW) - 1, "截框宽度小于最小尺寸：" + label);
	assert.ok(h >= Math.min(inst.Min, inst.relatH) - 1, "截框高度小于最小尺寸：" + label);
}

test("触摸事件监听显式使用 passive:false", function () {
	const events = [];
	const fake = {
		addEventListener(type, fn, options) {
			events.push({ type: type, options: options });
		}
	};
	ShearPhoto.prototype.addEvent.call({}, fake, "touchstart", function () {});
	ShearPhoto.prototype.addEvent.call({}, fake, "touchmove", function () {});
	ShearPhoto.prototype.addEvent.call({}, fake, "mousedown", function () {});
	assert.equal(events[0].options && events[0].options.passive, false, "touchstart 必须 passive:false");
	assert.equal(events[1].options && events[1].options.passive, false, "touchmove 必须 passive:false");
	assert.equal(events[2].options, false, "鼠标事件保持默认监听");
});

test("手柄 touchstart 带 button=0 时仍按触摸处理", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	const before = world.snapshot();
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50, { button: 0 }));
	assert.equal(world.inst.eveMold[0], "touchstart", "带 button 的触摸不能被当成鼠标");
	assert.equal(typeof world.inst.DomMoveEve, "function");
	world.inst.DomMoveEve(touchAt(world.inst.formLeft + 120, world.inst.formTop + 120, { button: 0 }));
	const after = world.snapshot();
	assert.ok(after[2] > before[2] - 1e-6, "触摸拉伸应正常改变截框尺寸");
	assertInside(world.inst, "button=0 触摸拉伸");
	world.inst.DomUp(world.inst)();
});

test("MoveDiv 拖动带 button=0 时仍按触摸处理", function () {
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70 });
	const moveDiv = world.createMoveDiv();
	const fromX = world.inst.formLeft + world.inst.formAllW / 2;
	const fromY = world.inst.formTop + world.inst.formAllH / 2;
	moveDiv.DivDownEVe(touchAt(fromX, fromY, { button: 0 }));
	assert.equal(moveDiv.eveMold[0], "touchstart", "拖动不能被误判为鼠标");
	moveDiv.DomMoveEve(touchAt(fromX + 40, fromY + 30, { button: 0 }));
	assert.ok(Number.isFinite(world.inst.formLeft) && Number.isFinite(world.inst.formTop), "拖动不能出现 NaN");
	assert.ok(world.inst.formLeft !== fromX - world.inst.formAllW / 2 || world.inst.formTop !== fromY - world.inst.formAllH / 2, "拖动应改变位置");
	assertInside(world.inst, "button=0 触摸拖动");
	moveDiv.DomUp(moveDiv)();
});

test("双指 touchstart 不会误开手柄拉伸或拖动", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	const down = world.inst.DivDown("BottomRight");
	down(twoTouchAt(100, 100, 160, 160));
	assert.equal(world.inst.DomMoveEve, false, "双指不应开启手柄拉伸");

	const moveDiv = world.createMoveDiv();
	moveDiv.DivDownEVe(twoTouchAt(100, 100, 160, 160));
	assert.equal(moveDiv.DomMoveEve, false, "双指不应开启拖动");
});

test("touches 为空的 touchmove 会退回 changedTouches，不抛异常", function () {
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70 });
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 45, world.inst.formTop + 35));
	const moveEvent = {
		cancelable: true,
		preventDefault() {},
		touches: [],
		changedTouches: [{ clientX: world.inst.formLeft + 120, clientY: world.inst.formTop + 100 }]
	};
	assert.doesNotThrow(function () {
		world.inst.DomMoveEve(moveEvent);
	}, "个别安卓 WebView 的 touchmove 可能没有 touches");
	assertInside(world.inst, "changedTouches 兜底");
	world.inst.DomUp(world.inst)();
});

test("触摸移动会阻止默认行为，鼠标移动不会", function () {
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70 });
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 45, world.inst.formTop + 35));
	const touchMove = touchAt(world.inst.formLeft + 100, world.inst.formTop + 90);
	world.inst.DomMoveEve(touchMove);
	assert.equal(touchMove.prevented, true, "触摸拖动必须 preventDefault");
	world.inst.DomUp(world.inst)();

	const mouseDown = { button: 0, clientX: world.inst.formLeft + 45, clientY: world.inst.formTop + 35, preventDefault() {} };
	world.inst.DivDown("BottomRight")(mouseDown);
	const mouseMove = { button: 0, clientX: world.inst.formLeft + 100, clientY: world.inst.formTop + 90, preventDefault() { throw new Error("鼠标不应调用 preventDefault"); } };
	world.inst.DomMoveEve(mouseMove);
	world.inst.DomUp(world.inst)();
});

test("新的触摸拖动会清理上一轮残留的 touchcancel 监听", function () {
	sandbox.document.clear();
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50));
	assert.equal(sandbox.document.count("touchcancel"), 1, "第一次拖动应绑定一个 touchcancel");
	/*模拟上一轮 touchend 丢失，直接在未结束时开始下一轮拖动*/
	down(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50));
	assert.equal(sandbox.document.count("touchcancel"), 1, "旧 touchcancel 必须先移除，不能累积");
	world.inst.DomUp(world.inst)();
	assert.equal(sandbox.document.count("touchcancel"), 0, "拖动结束应移除 touchcancel");
	/*上面模拟了未结束就开始下一轮，补一次结束把内部手势锁计数清干净*/
	world.inst.DomUp(world.inst)();
	assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), false, "手势锁应完全解除");
});

test("touchcancel 能结束拖动并解除页面手势锁", function () {
	sandbox.document.clear();
	sandbox.document.documentElement.classList.remove("sp-touch-gesture");
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70 });
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 45, world.inst.formTop + 35));
	assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), true, "拖动开始应锁住页面手势");
	sandbox.document.dispatch("touchcancel", { touches: [], preventDefault() {} });
	assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), false, "touchcancel 后必须解锁页面");
	assert.equal(sandbox.document.count("touchmove"), 0, "touchcancel 后必须移除拖动监听");
});

test("双指缩放结束时 UpFun 只触发一次", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 1 });
	const down = world.inst.DivDown("BottomRight");
	down(touchAt(world.inst.formLeft + 65, world.inst.formTop + 65));
	assert.equal(typeof world.inst.DomMoveEve, "function", "先开启一路手柄拉伸");
	world.pinch(2);
	assert.equal(world.getUpCalls(), 1, "双指结束不能重复触发 UpFun");
	assert.equal(world.inst.pinchActive, false);
});

test("cancelPinch 会解除页面手势锁", function () {
	sandbox.document.documentElement.classList.remove("sp-touch-gesture");
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 130, cropH: 130 });
	world.bindPinch();
	const events = world.pinchEvents(1.5);
	world.scope.dispatch("touchstart", events.start);
	assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), true, "双指开始应锁住页面手势");
	assert.equal(world.inst.pinchActive, true);
	world.inst.cancelPinch();
	assert.equal(world.inst.pinchActive, false);
	assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), false, "cancelPinch 后必须解除手势锁");
});

test("双指缩放会阻止页面默认缩放行为", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 130, cropH: 130 });
	world.bindPinch();
	const events = world.pinchEvents(1.5);
	world.scope.dispatch("touchstart", events.start);
	world.scope.dispatch("touchmove", events.move);
	assert.equal(events.start.prevented, true, "双指开始必须 preventDefault");
	assert.equal(events.move.prevented, true, "双指移动必须 preventDefault");
	world.scope.dispatch("touchend", events.end);
});

test("空触点 touchstart 不会开启拉伸或拖动", function () {
	const emptyStart = { cancelable: true, touches: [], preventDefault() {} };
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	world.inst.DivDown("BottomRight")(emptyStart);
	assert.equal(world.inst.DomMoveEve, false, "空触点不应开启手柄拉伸");
	const moveDiv = world.createMoveDiv();
	moveDiv.DivDownEVe(emptyStart);
	assert.equal(moveDiv.DomMoveEve, false, "空触点不应开启拖动");
});

test("结束回调被 document / window 重复触发时只执行一次", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	world.inst.DivDown("BottomRight")(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50));
	const up = world.inst.DomUpEve;
	assert.equal(typeof up, "function");
	up();
	up();
	assert.equal(world.getUpCalls(), 1, "重复的 touchend / mouseup 不能重复触发 UpFun");
	assert.equal(world.inst.DomMoveEve, false, "结束后必须清空拖动引用");
});

test("取消待执行帧后不会再修改截框", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	const originalRaf = sandbox.requestAnimationFrame;
	const originalCancel = sandbox.cancelAnimationFrame;
	const queue = [];
	sandbox.requestAnimationFrame = function (fn) {
		queue.push(fn);
		return queue.length;
	};
	sandbox.cancelAnimationFrame = function () {};
	try {
		const down = world.inst.DivDown("BottomRight");
		down(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50));
		const before = world.snapshot();
		const move = touchAt(world.inst.formLeft + 120, world.inst.formTop + 110);
		world.inst.DomMoveEve(move);
		assert.equal(queue.length, 1);
		world.inst.DomMoveEve.cancel();
		queue[0]();
		assert.deepEqual(world.snapshot(), before, "取消后不能再应用旧坐标");
		world.inst.DomUp(world.inst)();
	} finally {
		sandbox.requestAnimationFrame = originalRaf;
		sandbox.cancelAnimationFrame = originalCancel;
	}
});

test("触摸拉伸合并到一帧，并在松手前补上最后一帧", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 100, cropH: 100 });
	const originalRaf = sandbox.requestAnimationFrame;
	const originalCancel = sandbox.cancelAnimationFrame;
	const queue = [];
	sandbox.requestAnimationFrame = function (fn) {
		queue.push(fn);
		return queue.length;
	};
	sandbox.cancelAnimationFrame = function () {};
	try {
		sandbox.document.documentElement.classList.remove("sp-touch-gesture");
		const down = world.inst.DivDown("BottomRight");
		down(touchAt(world.inst.formLeft + 50, world.inst.formTop + 50));
		const before = world.snapshot();
		world.inst.DomMoveEve(touchAt(world.inst.formLeft + 60, world.inst.formTop + 60));
		world.inst.DomMoveEve(touchAt(world.inst.formLeft + 120, world.inst.formTop + 110));
		assert.equal(queue.length, 1, "同一帧内多次 touchmove 只能安排一次 rAF");
		assert.deepEqual(world.snapshot(), before, "rAF 执行前不应提前写样式");
		world.inst.DomUp(world.inst)();
		assert.ok(world.inst.formAllW > before[2], "松手前必须补上最后一次触摸移动");
		assertInside(world.inst, "rAF 补最后一帧");
		assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), false, "松手后手势锁必须解除");
	} finally {
		sandbox.requestAnimationFrame = originalRaf;
		sandbox.cancelAnimationFrame = originalCancel;
	}
});

test("触摸拖动合并到一帧，并在松手前补上最后一帧", function () {
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70 });
	const originalRaf = sandbox.requestAnimationFrame;
	const originalCancel = sandbox.cancelAnimationFrame;
	const queue = [];
	sandbox.requestAnimationFrame = function (fn) {
		queue.push(fn);
		return queue.length;
	};
	sandbox.cancelAnimationFrame = function () {};
	try {
		sandbox.document.documentElement.classList.remove("sp-touch-gesture");
		const moveDiv = world.createMoveDiv();
		const fromX = world.inst.formLeft + world.inst.formAllW / 2;
		const fromY = world.inst.formTop + world.inst.formAllH / 2;
		const before = world.snapshot();
		moveDiv.DivDownEVe(touchAt(fromX, fromY));
		moveDiv.DomMoveEve(touchAt(fromX + 20, fromY + 15));
		moveDiv.DomMoveEve(touchAt(fromX + 70, fromY + 50));
		assert.equal(queue.length, 1, "同一帧内多次 touchmove 只能安排一次 rAF");
		assert.deepEqual(world.snapshot(), before, "rAF 执行前不应提前写样式");
		moveDiv.DomUp(moveDiv)();
		assert.ok(world.inst.formLeft !== before[0] || world.inst.formTop !== before[1], "松手前必须补上最后一次拖动");
		assertInside(world.inst, "拖动 rAF 补最后一帧");
		assert.equal(sandbox.document.documentElement.classList.contains("sp-touch-gesture"), false, "松手后手势锁必须解除");
	} finally {
		sandbox.requestAnimationFrame = originalRaf;
		sandbox.cancelAnimationFrame = originalCancel;
	}
});

test("八个手柄触摸拉伸与双指缩放随机回归", function () {
	const configs = [
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 0 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 1 },
		{ relatW: 300, relatH: 220, cropW: 118, cropH: 88, ratio: 4 / 3 },
		{ relatW: 280, relatH: 480, cropW: 118, cropH: 88, ratio: 4 / 3 }
	];
	let total = 0;
	configs.forEach(function (cfg, index) {
		const world = createWorld(cfg);
		const random = seededRandom(20261207 + index * 97);
		for (let i = 0; i < 500; i++) {
			const handle = HANDLES[Math.floor(random() * HANDLES.length)];
			world.resize(handle, Math.round(random() * 700 - 200), Math.round(random() * 700 - 200), { button: 0 });
			assertInside(world.inst, "配置 " + index + " 第 " + i + " 次 " + handle);
			if (cfg.ratio) {
				const ratioNow = world.inst.formAllW / world.inst.formAllH;
				assert.ok(Math.abs(ratioNow - cfg.ratio) <= 0.02, "等比模式比例漂移：" + ratioNow);
			}
			total++;
			if (i % 10 === 0) {
				world.drag(Math.round(random() * 700 - 200), Math.round(random() * 700 - 200), { button: 0 });
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次拖动");
				total++;
				world.pinch(random() < 0.5 ? 0.3 : 3);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次双指");
				total++;
			}
		}
	});
	assert.ok(total >= 2000, "回归次数不足：" + total);
});
