/**
 * 布局回归单元测试
 * 重点覆盖：
 * 1. Vue 挂载层必须有稳定宽度，避免 flex/grid 父级按插件内容收缩，导致“重新选择”后误切移动端；
 * 2. 核心容器宽度与移动端断点判断保持原有语义，不被挂载层修复误伤。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const corePath = fileURLToPath(new URL("../shearphoto_common/js/ShearPhoto.js", import.meta.url));
const rootCssPath = fileURLToPath(new URL("../shearphoto_common/css/ShearPhoto.css", import.meta.url));
const packageCssPath = fileURLToPath(new URL("../packages/shearphoto-vue/src/style.css", import.meta.url));
const vueEntryPath = fileURLToPath(new URL("../packages/shearphoto-vue/src/index.js", import.meta.url));

const source = fs.readFileSync(corePath, "utf8");
const rootCss = fs.readFileSync(rootCssPath, "utf8");
const packageCss = fs.readFileSync(packageCssPath, "utf8");
const vueEntry = fs.readFileSync(vueEntryPath, "utf8");

function extractFunction(name) {
	const match = source.match(new RegExp("function " + name + "\\([^)]*\\) \\{[\\s\\S]*?\\n\\}"));
	if (!match) throw new Error("未找到函数：" + name);
	return match[0];
}

const functions = extractFunction("getContainerWidth") + "\n" +
	extractFunction("isMobileLayout") + "\n" +
	extractFunction("clampCropSize") + "\n" +
	extractFunction("getCropRestoreSize");

function createEnv(options = {}) {
	const viewportWidth = options.viewportWidth || 1440;
	const viewportHeight = options.viewportHeight || 900;
	const styles = new Map();
	const sandbox = {
		window: {
			innerWidth: viewportWidth,
			innerHeight: viewportHeight,
			getComputedStyle: function (el) {
				return styles.get(el) || { display: "block", paddingLeft: "0px", paddingRight: "0px" };
			}
		},
		document: {
			documentElement: { clientWidth: viewportWidth, clientHeight: viewportHeight },
			getElementById: function () {
				return null;
			}
		},
		safeParseFloat: function (value) {
			return parseFloat(String(value));
		},
		Math: Math
	};
	vm.createContext(sandbox);
	vm.runInContext(
		functions + "\nthis.getContainerWidth = getContainerWidth; this.isMobileLayout = isMobileLayout;" +
		"this.clampCropSize = clampCropSize; this.getCropRestoreSize = getCropRestoreSize;",
		sandbox
	);
	return { sandbox, styles };
}

function makeElement(styles, props, style) {
	const el = {
		clientWidth: props.clientWidth,
		scrollWidth: props.scrollWidth === undefined ? props.clientWidth : props.scrollWidth,
		parentElement: props.parent || null,
		style: {}
	};
	styles.set(el, Object.assign({ display: "block", paddingLeft: "0px", paddingRight: "0px" }, style || {}));
	return el;
}

function cssRule(css, selector) {
	const match = css.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}"));
	return match ? match[1] : "";
}

test("容器宽度使用自身宽度，不会被 flex 父级放大", function () {
	const env = createEnv();
	const parent = makeElement(env.styles, { clientWidth: 1400 }, { display: "flex" });
	const child = makeElement(env.styles, { clientWidth: 502, parent: parent });
	assert.equal(env.sandbox.getContainerWidth(child), 502);
});

test("容器内容溢出时仍使用容器自身宽度", function () {
	const env = createEnv();
	const parent = makeElement(env.styles, { clientWidth: 1400 }, { display: "flex" });
	const child = makeElement(env.styles, { clientWidth: 300, scrollWidth: 500, parent: parent });
	assert.equal(env.sandbox.getContainerWidth(child), 300);
});

test("容器 padding 会从宽度中扣除", function () {
	const env = createEnv();
	const child = makeElement(env.styles, { clientWidth: 520 }, { paddingLeft: "10px", paddingRight: "10px" });
	assert.equal(env.sandbox.getContainerWidth(child), 500);
});

test("容器未渲染时回退到视口宽度减 32", function () {
	const env = createEnv({ viewportWidth: 1200 });
	const child = makeElement(env.styles, { clientWidth: 0 });
	assert.equal(env.sandbox.getContainerWidth(child), 1168);
});

test("桌面视口下窄容器仍然进入移动端", function () {
	const env = createEnv({ viewportWidth: 1440, viewportHeight: 900 });
	assert.equal(env.sandbox.isMobileLayout({ mobile: true, mobileBreakpoint: 760 }, 500), true);
	assert.equal(env.sandbox.isMobileLayout({ mobile: true, mobileBreakpoint: 760 }, 900), false);
});

test("mobile:false 时强制使用桌面布局", function () {
	const env = createEnv({ viewportWidth: 390, viewportHeight: 844 });
	assert.equal(env.sandbox.isMobileLayout({ mobile: false, mobileBreakpoint: 760 }, 360), false);
});

test("矮视口仍按移动端处理", function () {
	const env = createEnv({ viewportWidth: 900, viewportHeight: 500 });
	assert.equal(env.sandbox.isMobileLayout({ mobile: true, mobileBreakpoint: 760 }, 900), true);
});

test("截框尺寸恢复时保持比例并限制在图片内", function () {
	const env = createEnv();
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(130, 130, 500, 500, 400, 300, 1, 50)), [130, 130]);
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(130, 173, 500, 500, 400, 300, 0.75, 50)), [130, 173]);
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(130, 100, 500, 500, 400, 300, 0, 50)), [130, 100]);
});

test("截框尺寸不能超过当前编辑区", function () {
	const env = createEnv();
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(130, 130, 68, 68, 400, 300, 1, 50)), [68, 68]);
});

test("截框尺寸恢复时不会低于最小尺寸", function () {
	const env = createEnv();
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(30, 30, 500, 500, 400, 300, 1, 50)), [50, 50]);
});

test("编辑区小于最小尺寸时按可用空间降级", function () {
	const env = createEnv();
	assert.deepEqual(Array.from(env.sandbox.clampCropSize(130, 130, 29, 29, 400, 300, 1, 27)), [29, 29]);
});

test("极小视口恢复后按初始比例还原截框", function () {
	const env = createEnv();
	const arg = { proportional: [1, 130, 130] };
	assert.deepEqual(Array.from(env.sandbox.getCropRestoreSize(arg, 0, 0, 500, 500, 400, 300, 50)), [130, 130]);
	assert.equal(env.sandbox.getCropRestoreSize(arg, 66, 66, 500, 500, 100, 66, 50), false);
	assert.equal(env.sandbox.getCropRestoreSize(arg, 0, 0, 500, 500, 30, 30, 50), false);
});

test("Vue 挂载层在主项目 CSS 中占满父容器并居中", function () {
	const rule = cssRule(rootCss, ".sp-vue-mount");
	assert.match(rule, /width\s*:\s*100%/);
	assert.match(rule, /display\s*:\s*flex/);
	assert.match(rule, /justify-content\s*:\s*center/);
});

test("Vue 挂载层规则已同步到 npm 包样式", function () {
	const rule = cssRule(packageCss, ".sp-vue-mount");
	assert.match(rule, /width\s*:\s*100%/);
	assert.match(rule, /display\s*:\s*flex/);
	assert.match(rule, /justify-content\s*:\s*center/);
});

test("Vue 组件使用 sp-vue-mount 作为挂载类名", function () {
	assert.match(vueEntry, /class:\s*"sp-vue-mount"/);
});
