/**
 * 特效引擎（alloyimage.js）单元测试
 * 覆盖：14 个预设可执行、基础滤镜行为、卷积结果正确性、画布与临时实例释放、show 不重复插入 DOM。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = fs.readFileSync(path.join(root, "shearphoto_common/js/alloyimage.js"), "utf8");
const PRESETS = ["美肤", "素描", "自然增强", "紫调", "柔焦", "复古", "黑白", "仿lomo", "亮白增强", "灰白", "灰色", "暖秋", "木雕", "粗糙"];

function createEnv() {
	const stats = { canvases: 0, appended: [] };
	let body;
	class FakeCanvas {
		constructor() {
			stats.canvases++;
			this.tagName = "canvas";
			this.width = 0;
			this.height = 0;
			this.style = {};
			this._ctx = null;
		}
		getContext() {
			return this._ctx || (this._ctx = {
				fillStyle: "#fff",
				fillRect() {},
				clearRect() {},
				drawImage() {},
				putImageData() {},
				getImageData(x, y, w, h) {
					return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
				}
			});
		}
		toDataURL() {
			return "data:image/png;base64,AAAA";
		}
	}
	body = {
		appendChild(el) {
			el.parentNode = body;
			stats.appended.push(el);
		}
	};
	const documentStub = {
		createElement(tag) {
			return tag === "canvas" ? new FakeCanvas() : { tagName: tag, style: {}, appendChild() {} };
		},
		body,
		getElementById() {
			return null;
		},
		querySelector() {
			return {
				appendChild(el) {
					el.parentNode = this;
					stats.appended.push(el);
				}
			};
		}
	};
	const ShearPhoto = function () {};
	const sandbox = {
		ShearPhoto,
		document: documentStub,
		console,
		getComputedStyle() {
			return { getPropertyValue() { return ""; } };
		}
	};
	sandbox.window = sandbox;
	vm.createContext(sandbox);
	vm.runInContext(code, sandbox);
	return { ShearPhoto, stats };
}

function sampleData(width, height) {
	const data = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < data.length; i += 4) {
		const p = i / 4;
		data[i] = (p * 37) % 256;
		data[i + 1] = (p * 67 + 40) % 256;
		data[i + 2] = (p * 97 + 80) % 256;
		data[i + 3] = 255;
	}
	return data;
}

function makeImage(ShearPhoto, width, height, data) {
	const img = new ShearPhoto.psLib(width, height);
	if (data) img.imgData.data.set(data);
	return img;
}

/*按原始 Matrix 语义写的参考实现：越界像素按 0 参与卷积，仅写入小于阈值的结果*/
function referenceApply(input, width, height, kernel, threshold) {
	const f = new Uint8ClampedArray(input);
	const h = kernel.length;
	const half = (Math.sqrt(h) - 1) / 2;
	const out = [];
	for (let k = 0; k < f.length; k += 4) {
		const m = k / 4;
		const n = (m / width) | 0;
		const o = m % width;
		if (n !== 0 && o !== 0) {
			let idx = 0;
			let rr = 0;
			let gg = 0;
			let bb = 0;
			for (let q = -half; q <= half; q++) {
				for (let s = -half; s <= half; s++, idx++) {
					const r = n + q;
					const c = o + s;
					const inside = r >= 0 && r < height && c >= 0 && c < width;
					const t = inside ? 4 * (r * width + c) : -1;
					rr += (inside ? f[t] : 0) * kernel[idx];
					gg += (inside ? f[t + 1] : 0) * kernel[idx];
					bb += (inside ? f[t + 2] : 0) * kernel[idx];
				}
			}
			out[k] = rr;
			out[k + 1] = gg;
			out[k + 2] = bb;
		}
	}
	for (let k = 0; k < f.length; k++) {
		if (out[k] && out[k] < threshold) f[k] = out[k];
	}
	return f;
}

test("14 个预设都能执行且不改变尺寸", () => {
	const { ShearPhoto } = createEnv();
	const data = sampleData(8, 8);
	for (const name of PRESETS) {
		const img = makeImage(ShearPhoto, 8, 8, data);
		assert.doesNotThrow(function () {
			img.ps(name);
		}, name + " 执行失败");
		assert.equal(img.imgData.data.length, 8 * 8 * 4, name + " 数据长度被改变");
		assert.equal(img.imgData.width, 8, name + " 宽度被改变");
		assert.equal(img.imgData.height, 8, name + " 高度被改变");
	}
});

test("灰度处理输出 R=G=B", () => {
	const { ShearPhoto } = createEnv();
	const img = makeImage(ShearPhoto, 2, 2, new Uint8ClampedArray([
		255, 0, 0, 255,
		0, 255, 0, 255,
		0, 0, 255, 255,
		10, 20, 30, 255
	]));
	img.act("灰度处理");
	const d = img.imgData.data;
	for (let i = 0; i < d.length; i += 4) {
		assert.equal(d[i], d[i + 1], "第 " + i / 4 + " 个像素 R/G 不一致");
		assert.equal(d[i], d[i + 2], "第 " + i / 4 + " 个像素 R/B 不一致");
	}
});

test("反色处理结果等于 255 减原值", () => {
	const { ShearPhoto } = createEnv();
	const data = sampleData(3, 3);
	const img = makeImage(ShearPhoto, 3, 3, data);
	img.act("反色");
	const d = img.imgData.data;
	for (let i = 0; i < d.length; i++) {
		if ((i + 1) % 4 === 0) continue;
		assert.equal(d[i], 255 - data[i]);
	}
});

test("卷积结果与 Matrix 参考实现的逐像素一致", () => {
	const { ShearPhoto } = createEnv();
	const math = ShearPhoto.psLib.dorsyMath();
	const width = 7;
	const height = 6;
	const data = sampleData(width, height);
	const cases = [
		{ kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0], threshold: 250 },
		{ kernel: [0, -1, 0, -1, 5, -1, 0, -1, 0], threshold: 300 },
		{ kernel: [1, 2, 1, 0, 0, 0, -1, -2, -1], threshold: 100 },
		{ kernel: [-2, -4, -4, -4, -2, -4, 0, 8, 0, -4, -4, 8, 24, 8, -4, -4, 0, 8, 0, -4, -2, -4, -4, -4, -2], threshold: 250 }
	];
	for (const item of cases) {
		const img = makeImage(ShearPhoto, width, height, data);
		math.applyMatrix(img.imgData, item.kernel.slice(), item.threshold);
		const expected = referenceApply(data, width, height, item.kernel, item.threshold);
		assert.deepEqual(Array.from(img.imgData.data), Array.from(expected), "卷积核长度 " + item.kernel.length + " 结果不一致");
	}
});

test("构造实例只创建一个画布", () => {
	const { ShearPhoto, stats } = createEnv();
	const before = stats.canvases;
	new ShearPhoto.psLib(4, 4);
	assert.equal(stats.canvases - before, 1, "不应创建闲置画布");
});

test("save 后释放合成用的临时实例", () => {
	const { ShearPhoto } = createEnv();
	const img = makeImage(ShearPhoto, 4, 4, sampleData(4, 4));
	img.view("反色");
	const url = img.save(false, "image/png");
	assert.equal(url, "data:image/png;base64,AAAA");
	assert.equal(img.tempPsLib, null, "tempPsLib 应被释放");
});

test("show 重复调用只插入一个画布并释放临时实例", () => {
	const { ShearPhoto, stats } = createEnv();
	const img = makeImage(ShearPhoto, 2, 2, sampleData(2, 2));
	img.show();
	img.show();
	assert.equal(stats.appended.length, 1, "重复 show 不应追加多个画布");
	assert.equal(img.tempPsLib, null, "show 后不应保留临时实例");
});
