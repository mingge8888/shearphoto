import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();

function firstTouch(event, key) {
	const point = event.touches && event.touches.length ? event.touches[0] :
		(event.changedTouches && event.changedTouches.length ? event.changedTouches[0] : null);
	return point ? point[key] : 0;
}

const MODES = [
	{
		name: "PC 鼠标",
		touch: false,
		move(handler, x, y) {
			handler({ button: 0, clientX: x, clientY: y, preventDefault() {} });
		}
	},
	{
		name: "移动端触摸",
		touch: true,
		move(handler, x, y) {
			handler({
				touches: [{ clientX: x, clientY: y }],
				cancelable: true,
				preventDefault() {}
			});
		}
	}
];

/*按一次拉伸的起始状态创建假实例，直接驱动真实的 DomMove + amend*/
function createDrag(config, core) {
	const ShearCore = core || ShearPhoto;
	const shifts = { left: [], top: [] };
	const st = {
		formLeft: config.left,
		formTop: config.top,
		formAllW: config.w,
		formAllH: config.h,
		formW: config.w,
		formH: config.h,
		Mdouble: 0,
		Min: 10,
		relatW: config.relatW,
		relatH: config.relatH,
		relatL: 0,
		relatT: 0,
		saveL: 0,
		saveT: 0,
		pinchActive: false,
		DomUpEve: false,
		eveMold: config.touch ?
			["touchstart", "touchmove", "touchend", firstTouch] :
			["mousedown", "mousemove", "mouseup", function(event, key) {
				return event[key];
			}],
		arg: {
			form: { style: {} },
			proportional: [config.proportional === false ? 0 : 1, ""]
		},
		HTML5: {
			setL(node, value) {
				shifts.left.push(parseFloat(value));
			},
			setT(node, value) {
				shifts.top.push(parseFloat(value));
			}
		},
		MovePhoto() {},
		selectionempty() {},
		addEvent() {},
		delEvent() {},
		DomUp() {
			return function() {};
		},
		drawfun: config.drawfun || function(form, iW, iH) {
			return config.resize(iW, iH);
		}
	};
	const disX = config.startX - config.pnw * st.formAllW;
	const disY = config.startY - config.pnh * st.formAllH;
	/*复用真实原型上的 amend / DomMove，假实例只覆盖拖拽需要的外部依赖*/
	Object.setPrototypeOf(st, ShearCore.prototype);
	const handler = ShearCore.prototype.DomMove(
		st, {}, disX, disY, config.pnw, config.pnh, {},
		config.maxW || 9999, config.maxH || 9999, config.ll, config.tt
	);
	return { st, handler, shifts };
}

function centerX(st) {
	return st.formLeft + st.formAllW / 2;
}

function centerY(st) {
	return st.formTop + st.formAllH / 2;
}

function dragConfig(extra) {
	return Object.assign({
		left: 100, top: 80, w: 200, h: 200,
		relatW: 1600, relatH: 1200,
		startX: 400, startY: 300,
		pnw: 1, pnh: -1, ll: "ML", tt: "TT",
		resize(iW, iH) {
			return [iH, iH];
		}
	}, extra);
}

const CORNERS = [
	{ name: "左上角", ll: "LL", tt: "TT", pnw: -1, pnh: -1, fixedRight: true, fixedBottom: true },
	{ name: "右上角", ll: "NO", tt: "TT", pnw: 1, pnh: -1, fixedLeft: true, fixedBottom: true },
	{ name: "左下角", ll: "LL", tt: "NO", pnw: -1, pnh: 1, fixedRight: true, fixedTop: true },
	{ name: "右下角", ll: "NO", tt: "NO", pnw: 1, pnh: 1, fixedLeft: true, fixedTop: true }
];

for (const mode of MODES) {
	test(mode.name + "：上下中点拉伸，横向中心不漂移", function() {
		const rig = createDrag(dragConfig({ touch: mode.touch }));
		const startCenter = centerX(rig.st);
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 400, 300 - step);
			assert.ok(Math.abs(centerX(rig.st) - startCenter) <= 0.5, "第" + step + "帧横向中心漂移");
		}
	});

	test(mode.name + "：上下中点拉伸，底边固定", function() {
		const rig = createDrag(dragConfig({ touch: mode.touch }));
		const bottom = rig.st.formTop + rig.st.formAllH;
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 400, 300 - step);
			assert.ok(Math.abs(rig.st.formTop + rig.st.formAllH - bottom) <= 0.5, "第" + step + "帧底边漂移");
		}
	});

	test(mode.name + "：下中点拉伸，中心不动且顶边固定", function() {
		const rig = createDrag(dragConfig({
			touch: mode.touch,
			pnw: 1, pnh: 1, ll: "ML", tt: "NO"
		}));
		const startCenter = centerX(rig.st);
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 400, 300 + step);
			assert.ok(Math.abs(centerX(rig.st) - startCenter) <= 0.5, "第" + step + "帧横向中心漂移");
			assert.equal(rig.st.formTop, 80, "第" + step + "帧顶边被移动");
		}
	});

	test(mode.name + "：左右中点拉伸，纵向中心不漂移", function() {
		const rig = createDrag(dragConfig({
			touch: mode.touch,
			startX: 300, startY: 400,
			pnw: -1, pnh: -1, ll: "LL", tt: "MT",
			resize(iW, iH) {
				return [iW, iW];
			}
		}));
		const startCenter = centerY(rig.st);
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 300 - step, 400);
			assert.ok(Math.abs(centerY(rig.st) - startCenter) <= 0.5, "第" + step + "帧纵向中心漂移");
		}
	});

	test(mode.name + "：右中点拉伸，中心不动且左边固定", function() {
		const rig = createDrag(dragConfig({
			touch: mode.touch,
			ll: "NO", tt: "MT",
			resize(iW, iH) {
				return [iW, iW];
			}
		}));
		const startCenter = centerY(rig.st);
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 400 + step, 300);
			assert.ok(Math.abs(centerY(rig.st) - startCenter) <= 0.5, "第" + step + "帧纵向中心漂移");
			assert.equal(rig.st.formLeft, 100, "第" + step + "帧左边被移动");
		}
	});

	test(mode.name + "：非比例模式上下中点只改高度", function() {
		const rig = createDrag(dragConfig({
			touch: mode.touch,
			proportional: false,
			resize(iW, iH) {
				return [200, iH];
			}
		}));
		for (let step = 1; step <= 60; step++) {
			mode.move(rig.handler, 400, 300 - step);
			assert.equal(rig.st.formAllW, 200, "第" + step + "帧宽度变化");
			assert.equal(rig.st.formLeft, 100, "第" + step + "帧左边移动");
		}
	});

	for (const corner of CORNERS) {
		test(mode.name + "：" + corner.name + "拉伸，对边固定", function() {
			const rig = createDrag(dragConfig({
				touch: mode.touch,
				startX: 300, startY: 300,
				ll: corner.ll, tt: corner.tt,
				pnw: corner.pnw, pnh: corner.pnh,
				resize(iW, iH) {
					return [iW, iH];
				}
			}));
			const left = rig.st.formLeft, top = rig.st.formTop;
			const right = left + rig.st.formAllW, bottom = top + rig.st.formAllH;
			for (let step = 1; step <= 40; step++) {
				mode.move(rig.handler, 300 + corner.pnw * step, 300 + corner.pnh * step);
				if (corner.fixedLeft) assert.equal(rig.st.formLeft, left, "第" + step + "帧左边移动");
				if (corner.fixedTop) assert.equal(rig.st.formTop, top, "第" + step + "帧顶边移动");
				if (corner.fixedRight) assert.ok(Math.abs(rig.st.formLeft + rig.st.formAllW - right) <= 0.5, "第" + step + "帧右边漂移");
				if (corner.fixedBottom) assert.ok(Math.abs(rig.st.formTop + rig.st.formAllH - bottom) <= 0.5, "第" + step + "帧底边漂移");
			}
		});
	}

	test(mode.name + "：1:1 连续微移时中心不抖动", function() {
		const rig = createDrag(dragConfig({
			touch: mode.touch,
			drawfun: ShearPhoto.prototype.setHtrue
		}));
		const startCenter = centerX(rig.st);
		for (let step = 1; step <= 120; step++) {
			mode.move(rig.handler, 400, 300 - step * 0.3);
			assert.ok(Math.abs(centerX(rig.st) - startCenter) < 1e-6, "第" + step + "帧中心抖动");
		}
	});

	test(mode.name + "：视口尺寸变化后拉伸，中心仍保持", function() {
		const big = createDrag(dragConfig({ touch: mode.touch }));
		for (let step = 1; step <= 30; step++) mode.move(big.handler, 400, 300 - step);

		const small = createDrag(dragConfig({
			touch: mode.touch,
			left: 60, top: 40, w: 120, h: 120,
			relatW: 640, relatH: 480,
			startX: 200, startY: 160
		}));
		const startCenter = centerX(small.st);
		for (let step = 1; step <= 40; step++) {
			mode.move(small.handler, 200, 160 - step);
			assert.ok(Math.abs(centerX(small.st) - startCenter) <= 0.5, "小视口第" + step + "帧漂移");
		}
	});
}

/*截框移动：直接驱动 MoveDiv.DomMove*/
function createMove(config) {
	const positions = [];
	const div = new ShearPhoto.MoveDiv();
	div.DivW = config.w;
	div.DivH = config.h;
	div.pinchActive = false;
	div.DomUpEve = false;
	div.eveMold = config.touch ?
		["touchstart", "touchmove", "touchend", firstTouch] :
		["mousedown", "mousemove", "mouseup", function(event, key) {
			return event[key];
		}];
	div.arg = {
		form: { style: {} },
		shifting: [0, 0],
		MoveWidth: config.areaW,
		MoveHeight: config.areaH,
		MoveFun: null
	};
	div.addEvent = function() {};
	div.delEvent = function() {};
	div.DomUp = function() {
		return function() {};
	};
	div.selectionempty = function() {};
	div.HTML5 = {
		setLT(node, l, t) {
			positions.push([parseFloat(l), parseFloat(t)]);
		}
	};
	const disX = config.startX - config.left;
	const disY = config.startY - config.top;
	const handler = div.DomMove(div, {}, disX, disY, config.left, config.top);
	return { div, handler, positions };
}

for (const mode of MODES) {
	test(mode.name + "：拖动截框跟随指针", function() {
		const rig = createMove({
			touch: mode.touch,
			left: 100, top: 100, w: 200, h: 200,
			areaW: 1000, areaH: 800,
			startX: 300, startY: 300
		});
		mode.move(rig.handler, 350, 360);
		assert.deepEqual(rig.positions[rig.positions.length - 1], [150, 160]);
	});

	test(mode.name + "：拖动截框不能超出图片范围", function() {
		const rig = createMove({
			touch: mode.touch,
			left: 100, top: 100, w: 200, h: 200,
			areaW: 1000, areaH: 800,
			startX: 300, startY: 300
		});
		mode.move(rig.handler, -200, -200);
		assert.deepEqual(rig.positions[rig.positions.length - 1], [0, 0]);
		mode.move(rig.handler, 5000, 5000);
		assert.deepEqual(rig.positions[rig.positions.length - 1], [800, 600]);
	});
}

/*触摸移动按帧合并：共享拖动处理器的性能路径*/
test("移动端触摸：同一帧多次移动只应用最后一帧", function() {
	const core = loadCore({ raf: true });
	const rig = createDrag(dragConfig({ touch: true }), core);
	const frames = core.__frames;

	MODES[1].move(rig.handler, 400, 299);
	MODES[1].move(rig.handler, 400, 298);
	MODES[1].move(rig.handler, 400, 250);

	assert.equal(rig.st.formAllW, 200, "未到帧时不应提前应用");
	assert.equal(frames.queue.length, 1, "同一帧应只排一次");
	assert.equal(rig.shifts.left.length, 0, "未到帧时不应写样式");

	frames.queue.shift().fn();
	assert.equal(rig.st.formAllW, 250, "应应用最后一次触摸坐标");
	assert.equal(rig.shifts.left.length, 1, "一帧只写一次位置");
	assert.equal(rig.shifts.left[0], 75);
});

test("移动端触摸：flush 立即补上最后一帧", function() {
	const core = loadCore({ raf: true });
	const rig = createDrag(dragConfig({ touch: true }), core);

	MODES[1].move(rig.handler, 400, 240);
	rig.handler.flush();
	assert.equal(rig.st.formAllW, 260);
	assert.equal(core.__frames.queue.length, 0);
});

test("移动端触摸：cancel 丢弃未执行帧", function() {
	const core = loadCore({ raf: true });
	const rig = createDrag(dragConfig({ touch: true }), core);

	MODES[1].move(rig.handler, 400, 200);
	rig.handler.cancel();
	assert.equal(core.__frames.queue.length, 0);
	assert.equal(rig.st.formAllW, 200);
});

test("PC 鼠标：即使有 rAF 也即时应用，不按帧合并", function() {
	const core = loadCore({ raf: true });
	const rig = createDrag(dragConfig({ touch: false }), core);

	MODES[0].move(rig.handler, 400, 299);
	assert.equal(rig.st.formAllW, 201);
	assert.equal(core.__frames.queue.length, 0);
});

/*双指缩放：通过 bindPinch 注册的真实触摸监听驱动*/
function createPinch(config) {
	const listeners = {};
	const positions = [];
	const st = {
		formAllW: config.w,
		formAllH: config.h,
		formLeft: config.left,
		formTop: config.top,
		formW: config.w,
		formH: config.h,
		Mdouble: 0,
		Min: 10,
		relatW: config.relatW || 1000,
		relatH: config.relatH || 800,
		relatL: 0,
		relatT: 0,
		saveL: 0,
		saveT: 0,
		pinchActive: false,
		pinchState: null,
		DomMoveEve: false,
		MoveDiv: null,
		_destroyed: false,
		_cropRestore: true,
		arg: {
			scope: {
				addEventListener(type, fn) {
					listeners[type] = fn;
				}
			},
			form: { style: {} },
			proportional: [config.ratio || 0, ""],
			traverse: false,
			UpFun: null
		},
		HTML5: {
			setLT(node, l, t) {
				positions.push([parseFloat(l), parseFloat(t)]);
			}
		},
		MovePhoto() {},
		DomUp() {
			return function() {};
		}
	};
	Object.setPrototypeOf(st, ShearPhoto.prototype);
	ShearPhoto.prototype.bindPinch.call(st);
	return { st, listeners, positions };
}

function pinchTouches(x1, x2, y) {
	return [{ clientX: x1, clientY: y }, { clientX: x2, clientY: y }];
}

function touchEvent(touches) {
	return { touches, cancelable: true, preventDefault() {}, stopPropagation() {} };
}

test("双指缩放：放大后中心不动、比例不乱", function() {
	const rig = createPinch({ left: 200, top: 300, w: 200, h: 200, ratio: 0, relatW: 1000, relatH: 800 });
	const startCenterX = centerX(rig.st);
	const startCenterY = centerY(rig.st);

	rig.listeners.touchstart(touchEvent(pinchTouches(400, 500, 400)));
	assert.equal(rig.st.pinchActive, true);
	rig.listeners.touchmove(touchEvent(pinchTouches(350, 550, 400)));

	assert.equal(rig.st.formAllW, 400);
	assert.equal(rig.st.formAllH, 400);
	assert.ok(Math.abs(centerX(rig.st) - startCenterX) <= 0.5, "双指放大后横向中心漂移");
	assert.ok(Math.abs(centerY(rig.st) - startCenterY) <= 0.5, "双指放大后纵向中心漂移");

	rig.listeners.touchend(touchEvent([]));
	assert.equal(rig.st.pinchActive, false);
});

test("双指缩放：受最小尺寸限制", function() {
	const rig = createPinch({ left: 200, top: 300, w: 200, h: 200, ratio: 0 });
	rig.listeners.touchstart(touchEvent(pinchTouches(400, 500, 400)));
	rig.listeners.touchmove(touchEvent(pinchTouches(499, 501, 400)));
	assert.equal(rig.st.formAllW, 10);
	assert.equal(rig.st.formAllH, 10);
});

test("双指缩放：受图片边界限制", function() {
	const rig = createPinch({ left: 200, top: 300, w: 200, h: 200, ratio: 0, relatW: 1000, relatH: 800 });
	rig.listeners.touchstart(touchEvent(pinchTouches(400, 500, 400)));
	rig.listeners.touchmove(touchEvent(pinchTouches(-500, 1500, 400)));
	assert.equal(rig.st.formAllW, 800);
	assert.equal(rig.st.formAllH, 800);
	assert.ok(rig.st.formLeft >= 0 && rig.st.formTop >= 0, "截框被拉出图片");
});

test("双指缩放：比例模式下宽高保持一致", function() {
	const rig = createPinch({ left: 200, top: 300, w: 200, h: 200, ratio: 0.75 });
	rig.listeners.touchstart(touchEvent(pinchTouches(400, 500, 400)));
	rig.listeners.touchmove(touchEvent(pinchTouches(375, 525, 400)));
	assert.ok(Math.abs(rig.st.formAllW / rig.st.formAllH - 0.75) < 0.01, "比例被拉坏");
});

test("双指缩放时单指拉伸不生效", function() {
	const rig = createDrag(dragConfig({ touch: true }));
	rig.st.pinchActive = true;
	const width = rig.st.formAllW;
	const left = rig.st.formLeft;
	MODES[1].move(rig.handler, 400, 200);
	assert.equal(rig.st.formAllW, width);
	assert.equal(rig.st.formLeft, left);
	assert.equal(rig.shifts.left.length, 0);
});

test("双指缩放结束后，新的单指拉伸以当前截框为锚点", function() {
	const pinch = createPinch({ left: 200, top: 300, w: 200, h: 200, ratio: 0, relatW: 1000, relatH: 800 });
	pinch.listeners.touchstart(touchEvent(pinchTouches(400, 500, 400)));
	pinch.listeners.touchmove(touchEvent(pinchTouches(350, 550, 400)));
	pinch.listeners.touchend(touchEvent([]));

	const rig = createDrag(dragConfig({
		touch: true,
		left: pinch.st.formLeft,
		top: pinch.st.formTop,
		w: pinch.st.formAllW,
		h: pinch.st.formAllH,
		relatW: 1000,
		relatH: 800,
		startX: 400,
		startY: 300
	}));
	const startCenter = centerX(rig.st);
	for (let step = 1; step <= 40; step++) {
		MODES[1].move(rig.handler, 400, 300 - step);
		assert.ok(Math.abs(centerX(rig.st) - startCenter) <= 0.5, "第" + step + "帧横向中心漂移");
	}
});
