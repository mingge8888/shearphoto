/**
 * 截框拖拽 / 八向拉伸 / 双指缩放单元测试
 *
 * 用 vm 加载真实的 ShearPhoto 核心，只伪造 DOM 事件与坐标，
 * 直接驱动 DivDown / DomMove / MoveDiv / bindPinch 的真实逻辑。
 * 重点保证：无论怎么拖动、拉伸、缩放，截框都不能越出图片，
 * 不能小于最小尺寸，等比模式下宽高比不能漂移。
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

function createCoreSandbox() {
	const sandbox = {};
	sandbox.window = sandbox;
	sandbox.document = {
		readyState: "complete",
		documentElement: { clientWidth: 375, clientHeight: 667, scrollWidth: 375, scrollHeight: 667 },
		body: { style: {} },
		head: { appendChild() {} },
		addEventListener() {},
		removeEventListener() {},
		getElementById() { return null; },
		querySelector() { return null; },
		createElement() { return { style: {}, appendChild() {} }; }
	};
	sandbox.navigator = { userAgent: "node", maxTouchPoints: 1 };
	sandbox.console = console;
	sandbox.Date = FakeDate;
	sandbox.JSON = JSON;
	sandbox.Math = Math;
	sandbox.setTimeout = setTimeout;
	sandbox.clearTimeout = clearTimeout;
	sandbox.requestAnimationFrame = function (fn) { fn(); return 1; };
	sandbox.cancelAnimationFrame = function () {};
	vm.createContext(sandbox);
	vm.runInContext(source, sandbox);
	return sandbox;
}

const sandbox = createCoreSandbox();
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

/** 创建一个只有几何状态的截框世界，坐标读写走假 HTML5 */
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
			const list = this._listeners[type] || [];
			for (const fn of list) fn(event);
		}
	};
	/* 模拟清晰的黑底大图：图片尺寸是可视区的 2 倍，缩放时不会立刻小于可视区 */
	const imgW = relatW * 2;
	const imgH = relatH * 2;
	const imgMain = { style: { width: imgW + "px", height: imgH + "px", transform: "" } };
	const imgDom = { style: { width: imgW + "px", height: imgH + "px", transform: "" } };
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
			scope
		},
		addEvent() {},
		delEvent() {},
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

	const resizeMoveDiv = new ShearPhoto.MoveDiv();
	resizeMoveDiv.HTML5 = html5;
	resizeMoveDiv.selectionempty = function () {};
	resizeMoveDiv.addEvent = function () {};
	resizeMoveDiv.delEvent = function () {};
	resizeMoveDiv.reckon({ offsetWidth: relatW, offsetHeight: relatH }, false);
	resizeMoveDiv.arg = {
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
		centerFront() {
			return [inst.relatW, inst.relatH];
		},
		centerfun(l, t, tt) {
			inst.formLeft = l;
			inst.formTop = t;
			inst.saveL = l + inst.relatL;
			inst.saveT = t + inst.relatT;
			const pos = ensurePos(formParent);
			pos.left = l;
			pos.top = t;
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
			const pos = ensurePos(formParent);
			pos.left = l;
			pos.top = t;
		}
	};
	resizeMoveDiv.DivW = inst.formW + inst.Mdouble;
	resizeMoveDiv.DivH = inst.formH + inst.Mdouble;
	inst.MoveDiv = resizeMoveDiv;

	function sync() {
		const pos = ensurePos(formParent);
		pos.left = inst.formLeft;
		pos.top = inst.formTop;
		argForm.style.width = inst.formW + "px";
		argForm.style.height = inst.formH + "px";
	}
	sync();

	function touchAt(x, y) {
		return {
			cancelable: true,
			preventDefault() {},
			stopPropagation() {},
			touches: [{ clientX: x, clientY: y }]
		};
	}

	/** 模拟手指按在截框中心后拖到目标点 */
	function drag(toX, toY) {
		sync();
		const fromX = inst.formLeft + inst.formAllW / 2;
		const fromY = inst.formTop + inst.formAllH / 2;
		const moveDiv = new ShearPhoto.MoveDiv();
		moveDiv.HTML5 = html5;
		moveDiv.selectionempty = function () {};
		moveDiv.addEvent = function () {};
		moveDiv.delEvent = function () {};
		moveDiv.arg = {
			to: [argForm],
			form: { offsetWidth: relatW, offsetHeight: relatH },
			MoveWidth: relatW,
			MoveHeight: relatH,
			shifting: [],
			center: false,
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
		moveDiv.DivDownEVe(touchAt(fromX, fromY));
		moveDiv.DomMoveEve(touchAt(toX, toY));
		moveDiv.DomUp(moveDiv)();
	}

	/** 从截框中心按下某个手柄，拖到目标点 */
	function resize(handle, toX, toY) {
		sync();
		inst.drawfun = ratio > 0 ? inst.setHtrue : inst.setWHfalse;
		const fromX = inst.formLeft + inst.formAllW / 2;
		const fromY = inst.formTop + inst.formAllH / 2;
		const down = inst.DivDown(handle);
		down(touchAt(fromX, fromY));
		assert.equal(typeof inst.DomMoveEve, "function", "手柄未安装拉伸事件：" + handle);
		inst.DomMoveEve(touchAt(toX, toY));
		inst.DomUp(inst)();
	}

	let pinchBound = false;
	/** 双指缩放：factor < 1 缩小，> 1 放大 */
	function pinch(factor) {
		if (!pinchBound) {
			inst.bindPinch();
			pinchBound = true;
		}
		const cx = inst.formLeft + inst.formAllW / 2;
		const cy = inst.formTop + inst.formAllH / 2;
		const dist = 80;
		const start = {
			cancelable: true,
			preventDefault() {},
			stopPropagation() {},
			touches: [
				{ clientX: cx - dist / 2, clientY: cy },
				{ clientX: cx + dist / 2, clientY: cy }
			]
		};
		scope.dispatch("touchstart", start);
		const half = (dist * factor) / 2;
		scope.dispatch("touchmove", {
			cancelable: true,
			preventDefault() {},
			stopPropagation() {},
			touches: [
				{ clientX: cx - half, clientY: cy },
				{ clientX: cx + half, clientY: cy }
			]
		});
		scope.dispatch("touchend", { touches: [], preventDefault() {} });
	}

	/** 工具栏放大/缩小：factor 为相对倍数 */
	function zoom(factor) {
		sync();
		return inst.Zoom(factor);
	}

	function snapshot() {
		return [inst.formLeft, inst.formTop, inst.formAllW, inst.formAllH];
	}

	function absSnapshot() {
		return [inst.formLeft + inst.relatL, inst.formTop + inst.relatT, inst.formAllW, inst.formAllH];
	}

	/** 左右旋转 90 度 */
	function rotate(direction) {
		sync();
		inst.Rotate(direction);
		sync();
	}

	/** 改变视窗/编辑区大小，走真实的 resizeLayout 重排逻辑 */
	function resizeViewport(w, h) {
		scope.offsetWidth = w + 2;
		scope.offsetHeight = h + 2;
		inst.arg.scopeWidth = w;
		inst.arg.scopeHeight = h;
		inst.resizeLayout();
		sync();
	}

	return { inst, drag, resize, pinch, zoom, rotate, resizeViewport, snapshot, absSnapshot };
}

function assertInside(inst, label) {
	const eps = 1e-6;
	const w = inst.formAllW;
	const h = inst.formAllH;
	const ratio = inst.arg.proportional[0];
	let feasibleW = Math.min(inst.Min, inst.relatW);
	let feasibleH = Math.min(inst.Min, inst.relatH);
	if (ratio > 0) {
		/* 等比模式下，另一条边会限制最小可达尺寸 */
		const ratioMaxH = Math.min(inst.relatH, Math.floor(inst.relatW / ratio));
		const ratioMaxW = Math.floor(ratioMaxH * ratio);
		feasibleH = Math.min(feasibleH, ratioMaxH);
		feasibleW = Math.min(feasibleW, ratioMaxW);
	}
	const detail = label + " -> " + JSON.stringify({
		left: inst.formLeft,
		top: inst.formTop,
		w: w,
		h: h,
		relatW: inst.relatW,
		relatH: inst.relatH,
		min: inst.Min
	});

	assert.ok(Number.isFinite(inst.formLeft) && Number.isFinite(inst.formTop) && Number.isFinite(w) && Number.isFinite(h), "出现 NaN/Infinity：" + detail);
	assert.ok(inst.formLeft >= -eps, "左边越出图片：" + detail);
	assert.ok(inst.formTop >= -eps, "上边越出图片：" + detail);
	assert.ok(inst.formLeft + w <= inst.relatW + eps, "右边越出图片：" + detail);
	assert.ok(inst.formTop + h <= inst.relatH + eps, "下边越出图片：" + detail);
	assert.ok(w <= inst.relatW + eps && h <= inst.relatH + eps, "截框尺寸超过图片：" + detail);
	assert.ok(w >= feasibleW - 1, "截框宽度小于最小尺寸：" + detail);
	assert.ok(h >= feasibleH - 1, "截框高度小于最小尺寸：" + detail);
	assert.ok(w - inst.Mdouble >= 1 && h - inst.Mdouble >= 1, "截框内尺寸非正：" + detail);
	if (ratio > 0) {
		assert.ok(Math.abs(w / h - ratio) <= 0.02, "等比模式宽高比漂移：" + detail + " ratio=" + ratio);
	}
}

test("八向拉伸手柄向任意方向猛拉都不会越出图片", function () {
	const configs = [
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 0 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 1 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 97, ratio: 4 / 3 },
		{ relatW: 300, relatH: 180, cropW: 98, cropH: 48, ratio: 2 }
	];
	for (const cfg of configs) {
		for (const handle of HANDLES) {
			for (const target of [[-400, -400], [900, -400], [-400, 900], [900, 900], [0, 0], [300, 300]]) {
				const world = createWorld(cfg);
				world.resize(handle, target[0], target[1]);
				assertInside(world.inst, handle + " " + JSON.stringify(target));
			}
		}
	}
});

test("拖动到图片外会被夹回图片范围", function () {
	const world = createWorld({ relatW: 300, relatH: 220, cropW: 90, cropH: 70, ratio: 0 });
	for (const target of [[-999, -999], [999, 999], [-999, 999], [999, -999], [0, 0]]) {
		world.drag(target[0], target[1]);
		assertInside(world.inst, "拖动 " + JSON.stringify(target));
	}
});

test("贴近边缘时反向收缩不会把最小尺寸顶出图片", function () {
	for (const handle of ["BottomRight", "Rightmiddle", "Bottommiddle", "Topleft", "leftmiddle", "Topmiddle"]) {
		const world = createWorld({ relatW: 200, relatH: 200, cropW: 50, cropH: 50, min: 50, ratio: 0, left: 150, top: 150 });
		world.resize(handle, 0, 0);
		assertInside(world.inst, handle + " 贴边收缩");
	}
});

test("等比模式下反复拉伸不会让宽高比漂移", function () {
	for (const ratio of [1, 4 / 3, 2, 3]) {
		const cropW = 130;
		const cropH = Math.round((cropW + 2) / ratio) - 2;
		const world = createWorld({ relatW: 300, relatH: 300, cropW, cropH, ratio });
		const random = seededRandom(ratio * 1000);
		for (let i = 0; i < 300; i++) {
			const handle = HANDLES[Math.floor(random() * HANDLES.length)];
			world.resize(handle, Math.round(random() * 500 - 100), Math.round(random() * 500 - 100));
			assertInside(world.inst, "等比 " + ratio + " 第 " + i + " 次 " + handle);
		}
	}
});

test("拖一下再依次拉八个点，循环 300 轮都不越界", function () {
	const world = createWorld({ relatW: 320, relatH: 260, cropW: 120, cropH: 100, ratio: 0 });
	const random = seededRandom(20261207);
	for (let round = 0; round < 300; round++) {
		world.drag(Math.round(random() * 600 - 150), Math.round(random() * 600 - 150));
		assertInside(world.inst, "第 " + round + " 轮拖动");
		const order = HANDLES.slice().sort(function () { return random() - 0.5; });
		for (let i = 0; i < order.length; i++) {
			world.resize(order[i], Math.round(random() * 700 - 200), Math.round(random() * 700 - 200));
			assertInside(world.inst, "第 " + round + " 轮 " + order[i]);
		}
	}
});

test("双指缩放反复放大缩小不会越界并保持比例", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 130, cropH: 97, ratio: 4 / 3 });
	for (let i = 0; i < 200; i++) {
		world.pinch(i % 2 ? 0.3 : 4);
		assertInside(world.inst, "双指第 " + i + " 次");
	}
	for (const ratio of [1, 2, 3]) {
		const cropW = 118;
		const cropH = Math.round((cropW + 2) / ratio) - 2;
		const world2 = createWorld({ relatW: 300, relatH: 300, cropW, cropH, ratio });
		for (let i = 0; i < 100; i++) {
			world2.pinch(i % 2 ? 0.1 : 5);
			assertInside(world2.inst, "双指比例 " + ratio + " 第 " + i + " 次");
		}
	}
});

function assertSameBox(actual, expected, label) {
	for (let i = 0; i < expected.length; i++) {
		assert.ok(Math.abs(actual[i] - expected[i]) <= 1e-9, label + "：[" + actual.join(", ") + "] != [" + expected.join(", ") + "]");
	}
}

test("工具栏放大缩小不会移动或改变截框", function () {
	const world = createWorld({ relatW: 300, relatH: 300, cropW: 130, cropH: 130, ratio: 0 });
	world.drag(60, 80);
	world.resize("BottomRight", 260, 240);
	const before = world.snapshot();
	for (const factor of [1.2, 1 / 1.2, 1.4, 1 / 1.4, 1]) {
		world.zoom(factor);
		assertInside(world.inst, "工具栏缩放 " + factor);
		const after = world.snapshot();
		assertSameBox(after, before, "缩放 " + factor + " 后截框位置/尺寸发生变化");
	}
});

test("工具栏连续缩放图片宽高比不漂移", function () {
	const world = createWorld({ relatW: 300, relatH: 200, cropW: 120, cropH: 90, ratio: 0 });
	for (let i = 0; i < 500; i++) {
		world.zoom(i % 2 ? 1.05 : 1 / 1.05);
		assertInside(world.inst, "连续缩放第 " + i + " 次");
		const expectedH = Math.round(world.inst.ImgWidth / world.inst.ImgScales);
		assert.ok(Math.abs(world.inst.ImgHeight - expectedH) <= 0, "图片比例漂移：" + world.inst.ImgWidth + "x" + world.inst.ImgHeight);
	}
});

test("左右旋转后截框始终在图片内并保持比例", function () {
	const configs = [
		{ relatW: 300, relatH: 200, cropW: 130, cropH: 130, ratio: 0 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 97, ratio: 4 / 3 },
		{ relatW: 300, relatH: 180, cropW: 98, cropH: 48, ratio: 2 },
		{ relatW: 800, relatH: 600, cropW: 598, cropH: 448, ratio: 4 / 3 }
	];
	for (const cfg of configs) {
		const world = createWorld(cfg);
		for (let i = 0; i < 200; i++) {
			world.rotate(i % 2 ? "left" : "right");
			assertInside(world.inst, "旋转第 " + i + " 次");
			if (i % 10 === 0) {
				world.drag(20, 30);
				assertInside(world.inst, "旋转后拖动");
				world.resize("BottomRight", 700, 500);
				assertInside(world.inst, "旋转后拉伸");
			}
		}
	}
});

test("移动端与 PC 端连续改变视窗大小，截框始终合法", function () {
	const cases = [
		{ relatW: 320, relatH: 480, cropW: 130, cropH: 130, min: 50, ratio: 0, range: [220, 520, 260, 700] },
		{ relatW: 320, relatH: 480, cropW: 118, cropH: 88, min: 50, ratio: 4 / 3, range: [200, 520, 240, 700] },
		{ relatW: 1024, relatH: 768, cropW: 400, cropH: 400, min: 50, ratio: 0, range: [600, 1200, 400, 900] },
		{ relatW: 1024, relatH: 768, cropW: 298, cropH: 223, min: 80, ratio: 4 / 3, range: [500, 1200, 360, 900] }
	];
	cases.forEach(function (cfg, index) {
		const world = createWorld(cfg);
		const random = seededRandom(5000 + index * 37);
		const range = cfg.range;
		for (let i = 0; i < 300; i++) {
			const w = Math.round(range[0] + random() * (range[1] - range[0]));
			const h = Math.round(range[2] + random() * (range[3] - range[2]));
			world.resizeViewport(w, h);
			assertInside(world.inst, "视窗 " + index + " 第 " + i + " 次 " + w + "x" + h);
			if (i % 5 === 0) {
				world.drag(Math.round(random() * w), Math.round(random() * h));
				assertInside(world.inst, "视窗变化后拖动");
			}
		}
	});
});

test("移动端与 PC 随机混合拖动、拉伸、双指、缩放、旋转、改视窗 3000 次", function () {
	const configs = [
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, min: 50, ratio: 0 },
		{ relatW: 300, relatH: 200, cropW: 130, cropH: 130, min: 50, ratio: 0 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 130, min: 50, ratio: 1 },
		{ relatW: 300, relatH: 300, cropW: 130, cropH: 97, min: 50, ratio: 4 / 3 },
		{ relatW: 280, relatH: 480, cropW: 118, cropH: 88, min: 50, ratio: 4 / 3 },
		{ relatW: 200, relatH: 200, cropW: 50, cropH: 50, min: 50, ratio: 0 },
		{ relatW: 300, relatH: 180, cropW: 98, cropH: 48, min: 50, ratio: 2 },
		{ relatW: 300, relatH: 300, cropW: 148, cropH: 48, min: 50, ratio: 3 },
		{ relatW: 800, relatH: 600, cropW: 400, cropH: 400, min: 50, ratio: 0 },
		{ relatW: 1024, relatH: 768, cropW: 600, cropH: 300, min: 80, ratio: 2 }
	];
	configs.forEach(function (cfg, index) {
		const world = createWorld(cfg);
		const random = seededRandom(9001 + index * 131);
		for (let i = 0; i < 3000; i++) {
			const op = random();
			const x = Math.round(random() * 900 - 300);
			const y = Math.round(random() * 900 - 300);
			if (op < 0.16) {
				world.drag(x, y);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次拖动");
			} else if (op < 0.36) {
				const handle = HANDLES[Math.floor(random() * HANDLES.length)];
				world.resize(handle, x, y);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次 " + handle);
			} else if (op < 0.52) {
				world.pinch(random() < 0.5 ? 0.2 + random() * 0.6 : 1.5 + random() * 4);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次双指");
			} else if (op < 0.68) {
				let factor = random() < 0.5 ? 1.02 + random() * 0.18 : 1 / (1.02 + random() * 0.18);
				const minFactor = Math.max(world.inst.BoxW / world.inst.ImgWidth, world.inst.BoxH / world.inst.ImgHeight);
				if (factor < minFactor) factor = minFactor;
				if (world.inst.ImgWidth * factor > world.inst.artworkW * 3) factor = (world.inst.artworkW * 3) / world.inst.ImgWidth;
				world.zoom(factor);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次工具栏缩放");
			} else if (op < 0.8) {
				world.rotate(random() < 0.5 ? "left" : "right");
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次旋转");
			} else {
				const w = Math.max(120, Math.round(world.inst.BoxW * (0.55 + random() * 0.9)));
				const h = Math.max(120, Math.round(world.inst.BoxH * (0.55 + random() * 0.9)));
				world.resizeViewport(w, h);
				assertInside(world.inst, "配置 " + index + " 第 " + i + " 次视窗 " + w + "x" + h);
			}
		}
	});
});
