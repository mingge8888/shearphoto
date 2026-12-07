/**
 * outputSizes 单元测试
 * 覆盖上限归一化、等比缩放，以及“上一张能装下就直接复用”的规划逻辑。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const corePath = fileURLToPath(new URL("../shearphoto_common/js/ShearPhoto.js", import.meta.url));
const source = fs.readFileSync(corePath, "utf8");

function extractFunction(name) {
	const match = source.match(new RegExp("function " + name + "\\([^)]*\\) \\{[\\s\\S]*?\\n\\}"));
	if (!match) throw new Error("未找到函数：" + name);
	return match[0];
}

const sandbox = {
	safeParseFloat: function (value) {
		return parseFloat(String(value));
	},
	Math: Math
};
vm.createContext(sandbox);
vm.runInContext(
	extractFunction("normalizeOutputSizes") + "\n" + extractFunction("planOutputSizes") +
	"\n" + extractFunction("alignOutputSize") +
	"\nthis.normalizeOutputSizes = normalizeOutputSizes; this.planOutputSizes = planOutputSizes; this.alignOutputSize = alignOutputSize;",
	sandbox
);

const normalize = sandbox.normalizeOutputSizes;
const plan = sandbox.planOutputSizes;
const align = sandbox.alignOutputSize;

test("默认和非法配置回落到 250/100/50", function () {
	assert.deepEqual(Array.from(normalize(undefined)), [250, 100, 50]);
	assert.deepEqual(Array.from(normalize(null)), [250, 100, 50]);
	assert.deepEqual(Array.from(normalize({})), [250, 100, 50]);
});

test("支持的配置写法", function () {
	assert.deepEqual(Array.from(normalize(600)), [600]);
	assert.deepEqual(Array.from(normalize("250,100,50")), [250, 100, 50]);
	assert.deepEqual(Array.from(normalize([250, 100, 50])), [250, 100, 50]);
	assert.deepEqual(Array.from(normalize([250, 0, 50, 10])), [250, 0, 50]);
	assert.deepEqual(Array.from(normalize([false, "abc", -1])), [0, 0, 0]);
});

test("90 的图生成 250/100/50：第二张复用第一张", function () {
	const result = plan(90, 90, [250, 100, 50]).map((item) => [item.width, item.height, item.reuse]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[90, 90, false], [90, 90, true], [50, 50, false]]);
});

test("130 的图生成 250/100/50：三张都重新绘制", function () {
	const result = plan(130, 130, [250, 100, 50]).map((item) => [item.width, item.height, item.reuse]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[130, 130, false], [100, 100, false], [50, 50, false]]);
});

test("[250, 100] 只生成两张，数组长度就是上传数量", function () {
	const result = plan(130, 130, [250, 100]).map((item) => [item.width, item.height, item.reuse]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[130, 130, false], [100, 100, false]]);
});

test("30 的图生成 250/100/50：三张全部复用第一张", function () {
	const result = plan(30, 30, [250, 100, 50]).map((item) => [item.width, item.height, item.reuse]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[30, 30, false], [30, 30, true], [30, 30, true]]);
});

test("非正方形按比例等比缩放到宽高上限内", function () {
	const result = plan(400, 300, [250, 100, 50]).map((item) => [item.width, item.height]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[250, 188], [100, 75], [50, 38]]);
});

test("0 表示不限制，后续全部复用第一张", function () {
	const result = plan(400, 300, [0, 0]).map((item) => [item.width, item.height, item.reuse]);
	assert.deepEqual(JSON.parse(JSON.stringify(result)), [[400, 300, false], [400, 300, true]]);
});

test("按 proportional 对齐输出宽高，1:1 不产生 100x99", function () {
	assert.deepEqual(Array.from(align(100, 99, 100, 1)), [100, 100]);
	assert.deepEqual(Array.from(align(50, 49, 50, 1)), [50, 50]);
	assert.deepEqual(Array.from(align(130, 129, 250, 1)), [129, 129]);
	assert.deepEqual(Array.from(align(130, 129, 0, 1)), [129, 129]);
	assert.deepEqual(Array.from(align(518, 690, 2000, 0.75)), [518, 691]);
	assert.deepEqual(Array.from(align(75, 100, 100, 0.75)), [75, 100]);
	assert.deepEqual(Array.from(align(100, 74, 100, 4 / 3)), [100, 75]);
	/*3:10 这类宽高无法整除的比例，前端对齐到上限后输出 30x100*/
	assert.deepEqual(Array.from(align(30, 99, 100, 0.3)), [30, 100]);
	assert.deepEqual(Array.from(align(30, 100, 0, 0.3)), [30, 100]);
	/*自由比例不做对齐*/
	assert.deepEqual(Array.from(align(100, 99, 100, 0)), [100, 99]);
});
