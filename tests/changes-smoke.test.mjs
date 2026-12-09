/*
 * 本轮重构与性能优化的冒烟测试：逐项锁住改动后的行为，
 * 包括共享 helper、表驱动手柄、写入跳过、残留帧取消、算术中心、
 * 视口/特效显隐复用、边框缓存、双指坐标复用、预览节点缓存、
 * 移动端 CSS 兼容项和摄像头安全上下文提示。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCore } from "./helpers/load-core.mjs";
import { createWorld, HANDLES } from "./helpers/crop-world.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coreSource = fs.readFileSync(path.join(root, "shearphoto_common/js/ShearPhoto.js"), "utf8");
const cssSource = fs.readFileSync(path.join(root, "shearphoto_common/css/ShearPhoto.css"), "utf8");

/* 从源码里按大括号配对截取一段代码，忽略字符串和注释里的括号 */
function extractBlock(source, head) {
	const start = source.indexOf(head);
	if (start < 0) throw new Error("未找到代码片段：" + head);
	const open = source.indexOf("{", start);
	let depth = 0, quote = null, line = false, block = false;
	for (let i = open; i < source.length; i++) {
		const c = source[i], n = source[i + 1];
		if (line) { if (c === "\n") line = false; continue; }
		if (block) { if (c === "*" && n === "/") { block = false; i++; } continue; }
		if (quote) { if (c === "\\") { i++; continue; } if (c === quote) quote = null; continue; }
		if (c === "/" && n === "/") { line = true; i++; continue; }
		if (c === "/" && n === "*") { block = true; i++; continue; }
		if (c === '"' || c === "'") { quote = c; continue; }
		if (c === "{") depth++;
		else if (c === "}") {
			depth--;
			if (depth === 0) return source.slice(open, i + 1);
		}
	}
	throw new Error("代码片段括号不配对：" + head);
}

/* 截取模块级函数并在给定全局下求值，用于测试模块私有 helper */
function evalFunction(head, globals) {
	const body = extractBlock(coreSource, head);
	const names = Object.keys(globals || {});
	const fn = new Function(...names, "return (" + head.slice(0, head.lastIndexOf("{")).trim() + body + ");");
	return fn(...names.map((name) => globals[name]));
}

/* 截取模块级变量声明（对象字面量）并求值 */
function evalVar(head, name, globals) {
	const body = extractBlock(coreSource, head);
	const names = Object.keys(globals || {});
	const fn = new Function(...names, head.slice(0, head.lastIndexOf("{")).trim() + body + "; return " + name + ";");
	return fn(...names.map((key) => globals[key]));
}

function extractCssBlock(selector) {
	return extractBlock(cssSource, selector);
}

function touchEvent(x, y) {
	return {
		cancelable: true,
		preventDefault() {},
		stopPropagation() {},
		touches: [{ clientX: x, clientY: y }],
		changedTouches: [{ clientX: x, clientY: y }]
	};
}

function handlePoint(handle, snap) {
	const { left, top, w, h } = snap;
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

/* 原始 switch 的行为基线：方向、锚点、指针样式、比例/自由模式尺寸函数 */
const HANDLE_BASELINE = {
	BottomRight: { pnw: 1, pnh: 1, ll: "NO", tt: "NO", cursor: "nw-resize", prop: "setHtrue", free: "setWHfalse", dw: -1, dh: -1, anchorX: "left", anchorY: "top" },
	TopRight: { pnw: 1, pnh: -1, ll: "NO", tt: "TT", cursor: "ne-resize", prop: "setHtrue", free: "setWHfalse", dw: -1, dh: 1, anchorX: "left", anchorY: "bottom" },
	Bottomleft: { pnw: -1, pnh: 1, ll: "LL", tt: "NO", cursor: "ne-resize", prop: "setHtrue", free: "setWHfalse", dw: 1, dh: -1, anchorX: "right", anchorY: "top" },
	Topleft: { pnw: -1, pnh: -1, ll: "LL", tt: "TT", cursor: "nw-resize", prop: "setHtrue", free: "setWHfalse", dw: 1, dh: 1, anchorX: "right", anchorY: "bottom" },
	Topmiddle: { pnw: 1, pnh: -1, ll: "ML", tt: "TT", cursor: "n-resize", prop: "setHtrue", free: "setHfalse", dw: 0, dh: 1, anchorX: "center", anchorY: "bottom" },
	leftmiddle: { pnw: -1, pnh: -1, ll: "LL", tt: "MT", cursor: "e-resize", prop: "setWtrue", free: "setWfalse", dw: 1, dh: 0, anchorX: "right", anchorY: "center" },
	Rightmiddle: { pnw: 1, pnh: 1, ll: "NO", tt: "MT", cursor: "e-resize", prop: "setWtrue", free: "setWfalse", dw: -1, dh: 0, anchorX: "left", anchorY: "center" },
	Bottommiddle: { pnw: 1, pnh: 1, ll: "ML", tt: "NO", cursor: "n-resize", prop: "setHtrue", free: "setHfalse", dw: 0, dh: -1, anchorX: "center", anchorY: "top" }
};

/* 确定性随机数，保证失败可复现 */
function makeRandom(seed) {
	let state = seed >>> 0;
	return function () {
		state = (state * 1664525 + 1013904223) >>> 0;
		return state / 4294967296;
	};
}

test("拉伸手柄表驱动配置与原 switch 基线一致", () => {
	const table = evalVar("var RESIZE_HANDLES = {", "RESIZE_HANDLES");
	assert.deepEqual(Object.keys(table).sort(), HANDLES.slice().sort());
	for (const handle of HANDLES) {
		const cfg = table[handle], base = HANDLE_BASELINE[handle];
		assert.equal(cfg.pnw, base.pnw, handle + " 水平方向");
		assert.equal(cfg.pnh, base.pnh, handle + " 垂直方向");
		assert.equal(cfg.ll, base.ll, handle + " 水平锚点");
		assert.equal(cfg.tt, base.tt, handle + " 垂直锚点");
		assert.equal(cfg.cursor, base.cursor, handle + " 指针样式");
		assert.equal(cfg.axis, base.prop === "setWtrue" ? "W" : "H", handle + " 比例主驱动边");
		assert.equal(cfg.free, base.free === "setWHfalse" ? "WH" : base.free === "setWfalse" ? "W" : "H", handle + " 自由模式尺寸函数");
	}
});

test("resizeMaxSpace 六种可用空间算法与原公式一致", () => {
	const resizeMaxSpace = evalFunction("function resizeMaxSpace(mode, left, top, w, h, relatW, relatH) {");
	const left = 120, top = 80, w = 130, h = 100, relatW = 600, relatH = 400;
	assert.equal(resizeMaxSpace("right", left, top, w, h, relatW, relatH), relatW - left);
	assert.equal(resizeMaxSpace("left", left, top, w, h, relatW, relatH), left + w);
	assert.equal(resizeMaxSpace("centerW", left, top, w, h, relatW, relatH), Math.min(left, relatW - left - w) * 2 + w);
	assert.equal(resizeMaxSpace("bottom", left, top, w, h, relatW, relatH), relatH - top);
	assert.equal(resizeMaxSpace("top", left, top, w, h, relatW, relatH), top + h);
	assert.equal(resizeMaxSpace("centerH", left, top, w, h, relatW, relatH), Math.min(top, relatH - top - h) * 2 + h);
	assert.equal(resizeMaxSpace("unknown", left, top, w, h, relatW, relatH), undefined);
});

test("clampRange / clampSize 夹紧语义与原实现等价", () => {
	const clampRange = evalFunction("function clampRange(value, min, max) {");
	const clampSize = evalFunction("function clampSize(value, min, max) {");
	assert.equal(clampRange(5, 0, 10), 5);
	assert.equal(clampRange(-5, 0, 10), 0);
	assert.equal(clampRange(15, 0, 10), 10);
	assert.equal(clampRange(15, 0, 5), 5, "上限优先");
	assert.equal(clampSize(200, 50, 150), 150);
	assert.equal(clampSize(20, 50, 150), 50);
	assert.equal(clampSize(20, 50, 30), 30, "最小值不能突破可用空间");
	assert.equal(clampSize(80, 50, 150), 80);
});

test("八点拉伸：方向、锚点、指针与尺寸函数全部按表驱动生效", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 0, cropW: 130, cropH: 130, min: 50 });
	const inst = world.inst;
	inst.PointerShape = function (shape) { inst._shape = shape; };
	for (const handle of HANDLES) {
		const base = HANDLE_BASELINE[handle];
		const before = world.snap();
		const beforeCenter = world.center();
		world.resize(handle, -20, -20, "mouse");
		const after = world.snap();
		const afterCenter = world.center();
		assert.equal(Math.round(after.w - before.w), base.dw * 20, handle + " 宽度变化");
		assert.equal(Math.round(after.h - before.h), base.dh * 20, handle + " 高度变化");
		assert.equal(inst._shape, base.cursor, handle + " 指针样式");
		assert.equal(inst.drawfun, inst[base.free], handle + " 自由模式尺寸函数");
		if (base.anchorX === "left") assert.equal(after.left, before.left, handle + " 左边固定");
		if (base.anchorX === "right") assert.equal(after.left + after.w, before.left + before.w, handle + " 右边固定");
		if (base.anchorX === "center") assert.equal(afterCenter.x, beforeCenter.x, handle + " 水平中心不动");
		if (base.anchorY === "top") assert.equal(after.top, before.top, handle + " 顶边固定");
		if (base.anchorY === "bottom") assert.equal(after.top + after.h, before.top + before.h, handle + " 底边固定");
		if (base.anchorY === "center") assert.equal(afterCenter.y, beforeCenter.y, handle + " 垂直中心不动");
	}
});

test("八点拉伸：中间锚点保持中心不动", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 0, cropW: 130, cropH: 130, min: 50 });
	const first = world.center();
	world.resize("Topmiddle", 0, -20, "mouse");
	const second = world.center();
	assert.equal(second.x, first.x, "Topmiddle 水平中心不变");
	world.resize("leftmiddle", -20, 0, "mouse");
	assert.equal(world.center().y, second.y, "leftmiddle 垂直中心不变");
});

test("比例模式按主驱动边选择 setHtrue / setWtrue", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 2, cropW: 130, min: 50 });
	const inst = world.inst;
	for (const handle of HANDLES) {
		world.resize(handle, -10, -10, "mouse");
		assert.equal(inst.drawfun, inst[HANDLE_BASELINE[handle].prop], handle + " 比例尺寸函数");
	}
});

test("setWHfalse / setWfalse / setHfalse 尺寸夹紧与最小值不越界", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 0, cropW: 130, cropH: 130, min: 50 });
	const inst = world.inst;
	/*核心在 vm 上下文里创建数组，先转成当前 realm 的数组再比较*/
	assert.deepEqual(Array.from(inst.setWHfalse(null, 300, 400, 0, 200, 150)), [200, 150]);
	assert.deepEqual(Array.from(inst.setWHfalse(null, 10, 20, 0, 200, 150)), [50, 50]);
	assert.deepEqual(Array.from(inst.setWHfalse(null, 10, 20, 0, 30, 150)), [30, 50], "最小值受可用空间限制");
	assert.deepEqual(Array.from(inst.setWfalse(null, 10, 999, 0, 200, 150)), [50, inst.formAllH]);
	assert.deepEqual(Array.from(inst.setHfalse(null, 999, 10, 0, 200, 150)), [inst.formAllW, 50]);
});

test("CycleCalculation 与原循环实现逐例等价", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	/* 原实现的参考版本：自由模式独立夹紧 + 比例模式 20 次循环 + 末尾独立边界 */
	function reference(iW, iH, proportional, MaxW, MaxH, Min) {
		MaxW = Math.floor(MaxW);
		MaxH = Math.floor(MaxH);
		let minW = Min < MaxW ? Min : MaxW,
			minH = Min < MaxH ? Min : MaxH,
			guard;
		if (!proportional) {
			iW > MaxW && (iW = MaxW);
			iH > MaxH && (iH = MaxH);
			iW < minW && (iW = minW);
			iH < minH && (iH = minH);
			return [iW, iH];
		}
		minH = Math.min(minH, Math.max(1, Math.floor(MaxW / proportional)));
		minW = Math.min(minW, Math.max(1, Math.floor(MaxH * proportional)));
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
		iW > MaxW && (iW = MaxW);
		iH > MaxH && (iH = MaxH);
		iW < minW && (iW = minW);
		iH < minH && (iH = minH);
		return [iW, iH];
	}
	const random = makeRandom(20261209);
	for (let i = 0; i < 600; i++) {
		const proportional = i % 3 === 0 ? 0 : [0.3, 0.75, 1, 1.3333, 2, 3][i % 6];
		const MaxW = 30 + random() * 870 + (i % 2 ? 0.5 : 0),
			MaxH = 30 + random() * 870 + (i % 5 ? 0.5 : 0),
			iW = -50 + random() * 1250 + (i % 4 ? 0.5 : 0),
			iH = -50 + random() * 1250 + (i % 7 ? 0.5 : 0);
		const actual = Array.from(inst.CycleCalculation.call(inst, iW, iH, proportional, MaxW, MaxH));
		const expected = reference(iW, iH, proportional, MaxW, MaxH, inst.Min);
		assert.deepEqual(actual, expected, `第 ${i} 例：prop=${proportional} Max=${MaxW},${MaxH} in=${iW},${iH}`);
	}
});

test("amend 锚点计算：LL/TT 取整、ML/MT 保留半像素、NO 不动", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 0, cropW: 130, cropH: 130, min: 50 });
	const inst = world.inst;
	inst.formLeft = 50;
	inst.formTop = 60;
	inst.amend(100, 80, inst.formParent, "LL", "NO", 50, 60, 130, 130);
	assert.equal(inst.formLeft, 80, "LL 对边锚定并取整");
	assert.equal(inst.formTop, 60, "NO 不改顶边");
	inst.amend(101, 81, inst.formParent, "ML", "MT", 50, 60, 130, 130);
	assert.equal(inst.formLeft, 64.5, "ML 保留半像素");
	assert.equal(inst.formTop, 84.5, "MT 保留半像素");
	inst.amend(90, 90, inst.formParent, "NO", "NO", 50, 60, 130, 130);
	assert.equal(inst.formLeft, 64.5);
	assert.equal(inst.formTop, 84.5);
});

test("HTML5 位置写入：值没变时跳过 CSSOM 写入", () => {
	const SP = loadCore();
	const transformApi = { Reg: SP.prototype.HTML5.Reg };
	SP.prototype.HTML5.HTML5LT.call(transformApi, "transform");
	let writes = 0, transform = "";
	const dom = { style: {} };
	Object.defineProperty(dom.style, "transform", {
		configurable: true,
		get() { return transform; },
		set(value) { writes++; transform = value; }
	});
	transformApi.setLT(dom, "10px", "20px");
	const afterFirst = writes;
	assert.equal(afterFirst, 1);
	transformApi.setLT(dom, "10px", "20px");
	transformApi.setLT(dom, "10px", "20px");
	transformApi.setLT(dom, "10px", "20px");
	assert.equal(writes, afterFirst, "相同位置不再写");
	const beforeSetL = writes;
	transformApi.setL(dom, "10px");
	assert.equal(writes, beforeSetL, "setL 结果与当前值相同则跳过");
	transformApi.setL(dom, "11px");
	assert.equal(writes, beforeSetL + 1, "值变化必须写入");
	assert.deepEqual(Array.from(transformApi.getLT(dom)), ["11px", "20px"]);

	const plainApi = {};
	SP.prototype.HTML5.HTML5LT.call(plainApi, false);
	let leftWrites = 0, topWrites = 0;
	const plain = { style: { left: "", top: "" } };
	Object.defineProperty(plain.style, "left", {
		configurable: true,
		get() { return this._left || ""; },
		set(value) { leftWrites++; this._left = value; }
	});
	Object.defineProperty(plain.style, "top", {
		configurable: true,
		get() { return this._top || ""; },
		set(value) { topWrites++; this._top = value; }
	});
	plainApi.setLT(plain, "1px", "2px");
	assert.equal(leftWrites, 1);
	assert.equal(topWrites, 1);
	plainApi.setLT(plain, "1px", "2px");
	assert.equal(leftWrites, 1, "相同位置不重复写");
	assert.equal(topWrites, 1);
	plainApi.setT(plain, "3px");
	assert.equal(topWrites, 2);
	assert.equal(leftWrites, 1);
});

test("setFormSize 跳过不变写入并容忍缺失节点", () => {
	const setFormSize = evalFunction("function setFormSize(instance, width, height) {");
	let wWrites = 0, hWrites = 0, w = "", h = "";
	const style = {};
	Object.defineProperty(style, "width", { configurable: true, get() { return w; }, set(v) { wWrites++; w = v; } });
	Object.defineProperty(style, "height", { configurable: true, get() { return h; }, set(v) { hWrites++; h = v; } });
	const instance = { arg: { FormStyle: style } };
	setFormSize(instance, 120, 80);
	assert.equal(wWrites, 1);
	assert.equal(hWrites, 1);
	setFormSize(instance, 120, 80);
	assert.equal(wWrites, 1);
	assert.equal(hWrites, 1);
	setFormSize(instance, 121, 80);
	assert.equal(wWrites, 2);
	assert.equal(hWrites, 1);
	assert.doesNotThrow(() => setFormSize(null, 10, 10));
	assert.doesNotThrow(() => setFormSize({ arg: {} }, 10, 10));
});

test("AmendOffset 重复调用：尺寸没变不再写截框样式", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	let wWrites = 0, hWrites = 0, w = inst.arg.FormStyle.width, h = inst.arg.FormStyle.height;
	Object.defineProperty(inst.arg.FormStyle, "width", { configurable: true, get() { return w; }, set(v) { wWrites++; w = v; } });
	Object.defineProperty(inst.arg.FormStyle, "height", { configurable: true, get() { return h; }, set(v) { hWrites++; h = v; } });
	inst.formAllW = 111;
	inst.formAllH = 111;
	inst.formW = 111;
	inst.formH = 111;
	inst.AmendOffset(null);
	assert.equal(wWrites, 1, "尺寸变化时写入一次");
	assert.equal(hWrites, 1);
	inst.AmendOffset(null);
	assert.equal(wWrites, 1, "相同尺寸不再写");
	assert.equal(hWrites, 1);
});

test("拉伸夹到最小值后继续拖动：尺寸不变不再写样式", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	let wWrites = 0, hWrites = 0, w = inst.arg.FormStyle.width, h = inst.arg.FormStyle.height;
	Object.defineProperty(inst.arg.FormStyle, "width", { configurable: true, get() { return w; }, set(v) { wWrites++; w = v; } });
	Object.defineProperty(inst.arg.FormStyle, "height", { configurable: true, get() { return h; }, set(v) { hWrites++; h = v; } });
	const session = world.beginResize("BottomRight", "touch");
	session.move(-100, -100);
	const afterClamp = world.snap();
	assert.equal(afterClamp.w, inst.Min, "夹到最小尺寸");
	const writesAtClamp = wWrites + hWrites;
	session.move(-200, -200);
	assert.equal(wWrites + hWrites, writesAtClamp, "仍在最小尺寸时不再写");
	session.end();
});

test("手势重绑：上一轮未执行的帧被取消，旧坐标不会写回", () => {
	const SP = loadCore();
	const win = SP.__window;
	const queue = [];
	let seq = 0;
	win.requestAnimationFrame = function (fn) { const id = ++seq; queue.push({ id, fn }); return id; };
	win.cancelAnimationFrame = function (id) {
		const index = queue.findIndex((item) => item.id === id);
		if (index >= 0) queue.splice(index, 1);
	};
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	const before = world.snap();

	inst.DivDown("BottomRight")(touchEvent(before.left + before.w, before.top + before.h));
	inst.DomMoveEve(touchEvent(before.left + before.w + 40, before.top + before.h + 40));
	assert.equal(queue.length, 1, "触摸移动合并到下一帧");

	inst.DivDown("Topleft")(touchEvent(before.left, before.top));
	assert.equal(queue.length, 0, "重绑时取消上一轮残留帧");
	assert.equal(world.snap().w, before.w, "旧坐标未写回");

	inst.DomMoveEve(touchEvent(before.left - 10, before.top - 10));
	assert.equal(queue.length, 1, "新手势的帧正常排队");
	queue.splice(0).forEach((item) => item.fn(0));
	assert.equal(world.snap().w, before.w + 10, "新手势生效");
	assert.equal(world.snap().left, before.left - 10);
	inst.DomUp(inst)();
});

test("setinitial：中心按算术取值，不再读取任何矩形", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	let rectReads = 0;
	const wrap = function (el) {
		const origin = el.getBoundingClientRect;
		el.getBoundingClientRect = function () { rectReads++; return origin.call(el); };
	};
	wrap(world.scope);
	wrap(inst.formParent);
	const before = world.center();
	inst.setinitial(inst.arg, true);
	assert.equal(rectReads, 0, "缩放重排不读 getBoundingClientRect");
	const after = world.center();
	assert.equal(after.x, before.x, "截框中心保持不变");
	assert.equal(after.y, before.y);
});

test("setinitial：relat 尺寸没变时跳过写入", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	let writes = 0;
	const style = inst.arg.RelatStyle;
	const originW = style.width, originH = style.height;
	Object.defineProperty(style, "width", { configurable: true, get() { return this._w === undefined ? originW : this._w; }, set(v) { writes++; this._w = v; } });
	Object.defineProperty(style, "height", { configurable: true, get() { return this._h === undefined ? originH : this._h; }, set(v) { writes++; this._h = v; } });
	inst.setinitial(inst.arg, true);
	assert.equal(writes, 0, "尺寸未变不写 relat");
	inst.ImgWidth = 100;
	inst.ImgHeight = 100;
	inst.setinitial(inst.arg, true);
	assert.ok(writes > 0, "尺寸变化必须写 relat");
});

test("selectionempty：缓存 Selection 且没有选区时不清除", () => {
	const head = "this.selectionempty = function() {";
	const body = extractBlock(coreSource, head);
	const decl = /var selection = window\.getSelection[^\n]*;/.exec(coreSource);
	assert.ok(decl, "缓存声明存在");
	let getSelectionCalls = 0, clears = 0, rangeCount = 0;
	const selection = { get rangeCount() { return rangeCount; }, removeAllRanges() { clears++; } };
	const fakeWindow = { getSelection() { getSelectionCalls++; return selection; } };
	const build = new Function("window", decl[0] + "return function() " + body + ";");
	const owner = { selectionempty: build(fakeWindow) };
	owner.selectionempty();
	assert.equal(getSelectionCalls, 1, "Selection 只取一次");
	assert.equal(clears, 0, "没有选区不清除");
	rangeCount = 1;
	owner.selectionempty();
	assert.equal(clears, 1, "有选区时清除");
	owner.selectionempty();
	assert.equal(clears, 2);
	assert.equal(getSelectionCalls, 1, "后续调用复用缓存");
});

test("effectsVisible：传入结果时不再读 computed style", () => {
	let reads = 0;
	const fakeWindow = { getComputedStyle() { reads++; return { display: "none" }; } };
	const effectsVisible = evalFunction("function effectsVisible(arg, visible) {", { window: fakeWindow });
	const arg = { Effects: { ownerDocument: {} } };
	assert.equal(effectsVisible(arg), false);
	assert.equal(reads, 1);
	assert.equal(effectsVisible(arg, true), true);
	assert.equal(effectsVisible(arg, false), false);
	assert.equal(reads, 1, "传入结果后不重复读取");
});

test("isMobileLayout：传入视口尺寸时不再读 documentElement", () => {
	let reads = 0;
	const fakeDocument = { documentElement: {} };
	Object.defineProperty(fakeDocument.documentElement, "clientWidth", { get() { reads++; return 1000; } });
	Object.defineProperty(fakeDocument.documentElement, "clientHeight", { get() { reads++; return 800; } });
	const isMobileLayout = evalFunction("function isMobileLayout(arg, containerWidth, viewportSize) {", { document: fakeDocument, window: {} });
	const arg = { mobileBreakpoint: 760 };
	assert.equal(isMobileLayout(arg, 800), false);
	assert.equal(reads, 2);
	const before = reads;
	assert.equal(isMobileLayout(arg, 800, [400, 800]), true, "按传入视口判定为移动端");
	assert.equal(reads, before, "传入视口后不读布局");
	assert.equal(isMobileLayout(arg, 800, [900, 800]), false);
});

test("ResponsiveLayout：一次 pass 内视口尺寸与特效显隐各只读一次", () => {
	const SP = loadCore();
	const win = SP.__window;
	let clientWidthReads = 0, clientHeightReads = 0, styleReads = 0;
	const docEl = win.document.documentElement;
	Object.defineProperty(docEl, "clientWidth", { configurable: true, get() { clientWidthReads++; return 1000; } });
	Object.defineProperty(docEl, "clientHeight", { configurable: true, get() { clientHeightReads++; return 800; } });
	win.getComputedStyle = function () { styleReads++; return { display: "none" }; };
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	inst.arg._spBaseWidth = inst.arg.scopeWidth;
	inst.arg._spBaseHeight = inst.arg.scopeHeight;
	inst.arg._spBasePreview = inst.arg.preview;
	inst.arg.mobileUI = true;
	inst.arg.Effects.ownerDocument = {};
	const scopeWidth = inst.arg.scopeWidth, scopeHeight = inst.arg.scopeHeight;
	inst.ResponsiveLayout(scopeWidth);
	assert.equal(inst.arg.scopeWidth, scopeWidth, "尺寸未变走提前返回");
	assert.equal(inst.arg.scopeHeight, scopeHeight);
	assert.equal(clientWidthReads, 1, "视口宽度只读一次");
	assert.equal(clientHeightReads, 1, "视口高度只读一次");
	assert.equal(styleReads, 1, "特效显隐只读一次");
});

test("positionPoint：边框宽度缓存，class/尺寸切换后失效重读", () => {
	const SP = loadCore();
	const win = SP.__window;
	const reads = { scope: 0, total: 0 };
	win.getComputedStyle = function (el) {
		reads.total++;
		if (el === undefined) return { display: "none" };
		reads.scope++;
		return { borderLeftWidth: "1px", borderTopWidth: "1px", borderRightWidth: "1px", borderBottomWidth: "1px" };
	};
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	const widget = {
		className: "",
		style: { getPropertyValue() { return ""; }, setProperty() {}, removeProperty() {} },
		getBoundingClientRect() { return { left: 0, top: 0, width: 0, height: 0 }; }
	};
	inst.dom = { root: { parentNode: widget, appendChild() {} } };
	const clip = { parentNode: widget, style: {} };
	inst.positionPoint(clip);
	assert.equal(reads.scope, 1);
	assert.equal(clip.style.left, "1px");
	assert.equal(clip.style.width, (inst.BoxW - 2) + "px");
	inst.positionPoint(clip);
	assert.equal(reads.scope, 1, "缓存命中不再读");
	inst.applyMobile(true);
	assert.equal(inst._scopeBorders, null, "class 切换失效缓存");
	inst.positionPoint(clip);
	assert.equal(reads.scope, 2);
	inst.resizeLayout();
	assert.equal(inst._scopeBorders, null, "尺寸变化失效缓存");
	inst.positionPoint(clip);
	assert.equal(reads.scope, 3);
});

test("双指缩放：坐标对象全程复用且缩放生效", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	world.pinch(1.5);
	const state = inst.pinchState;
	const p0 = state.p0, p1 = state.p1;
	assert.equal(state.lastArr[0], p0);
	assert.equal(state.lastArr[1], p1);
	const grown = world.snap().w;
	assert.ok(grown > 130, "双指放大生效");
	world.pinch(0.5);
	assert.strictEqual(inst.pinchState.p0, p0, "p0 复用");
	assert.strictEqual(inst.pinchState.p1, p1, "p1 复用");
	assert.ok(world.snap().w < grown, "双指缩小生效");
});

test("双指手势：载图前后都拦截页面捏合", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	inst.bindPinch();
	const handlers = world.scope._listeners.gesturestart || [];
	assert.equal(handlers.length, 1);
	let prevented = 0;
	const event = { cancelable: true, preventDefault() { prevented++; } };
	inst.formAllW = 0;
	handlers[0](event);
	assert.equal(prevented, 1, "未载图也拦截");
	inst.formAllW = 130;
	handlers[0](event);
	assert.equal(prevented, 2);
	const notCancelable = { cancelable: false, preventDefault() { prevented++; } };
	handlers[0](notCancelable);
	assert.equal(prevented, 2, "不可取消的事件不调用 preventDefault");
});

test("syncPreviewSize：优先复用缓存的预览节点数组", () => {
	const SP = loadCore();
	const world = createWorld(SP, { ratio: 1, cropW: 130, min: 50 });
	const inst = world.inst;
	inst.arg.preview = [80, 60];
	inst.arg.proportional = [1, 130, 130];
	const cached = [{ style: {} }, { style: {} }];
	inst.preview.dom = {
		getElementsByTagName() { throw new Error("不应重建 live 集合"); }
	};
	inst.preview.tileNodes = cached;
	inst.syncPreviewSize(inst.arg);
	assert.equal(cached[0].style.width, "80px");
	assert.equal(cached[0].style.height, "80px");
	assert.equal(cached[1].style.width, "60px");
	assert.equal(inst.preview.domWidth, 180);
	let queried = 0;
	const live = [{ style: {} }];
	inst.preview.tileNodes = false;
	inst.preview.dom.getElementsByTagName = function () { queried++; return live; };
	inst.syncPreviewSize(inst.arg);
	assert.equal(queried, 1, "无缓存时回退查询");
	assert.equal(live[0].style.width, "80px");
});

test("摄像头：非安全上下文给出 HTTPS 提示，其余路径不变", () => {
	const SP = loadCore();
	const win = SP.__window;
	let error = null;
	SP.Camera.prototype.open.call({}, function (err) { error = err; });
	assert.ok(error && /不支持/.test(error.message), "默认路径仍报不支持");
	win.isSecureContext = false;
	SP.Camera.prototype.open.call({}, function (err) { error = err; });
	assert.ok(error && /HTTPS/.test(error.message), "非安全上下文提示 HTTPS");
});

test("移动端 CSS 兼容项与截图区触摸策略保持不变", () => {
	const widget = extractCssBlock(".sp-widget {");
	assert.match(widget, /touch-action:\s*manipulation/, "禁双击缩放");
	assert.match(widget, /-webkit-text-size-adjust:\s*100%/, "禁横屏文字放大");
	assert.match(widget, /text-size-adjust:\s*100%/);
	const scope = extractCssBlock(".sp-scope {");
	assert.match(scope, /touch-action:\s*none/, "截图区策略未被改动");
	const stage = extractCssBlock(".sp-cambox .sp-cam-stage {");
	assert.match(stage, /touch-action:\s*none/, "视频区禁页面缩放");
	const previewImg = extractCssBlock(".sp-root .sp-preview a img {");
	assert.match(previewImg, /will-change:\s*transform/, "预览图层合成");
	assert.doesNotMatch(cssSource, /touch-action:\s*pan-y/, "C1 未获批准，截图区未放开滚动");
});
