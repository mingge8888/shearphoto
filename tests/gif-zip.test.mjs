import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();

class FakeFileReader {
	readAsArrayBuffer() {
		this.result = new ArrayBuffer(16);
		if (this.onload) this.onload();
	}
}

/*GIF 编解码库替身：记录编码参数，帧数据用等长空像素代替*/
function setupGif(core, width, height, delays) {
	const win = core.__window;
	const calls = { encode: null, decodes: 0 };
	win.modernGif = {
		decode() {
			calls.decodes++;
			return {
				width: width,
				height: height,
				looped: true,
				loopCount: 0,
				frames: delays.map(function() {
					return {};
				})
			};
		},
		decodeFrames() {
			return delays.map(function(delay) {
				return {
					width: width,
					height: height,
					delay: delay,
					data: new Uint8ClampedArray(width * height * 4)
				};
			});
		},
		encode(options) {
			calls.encode = options;
			return Promise.resolve(new ArrayBuffer(8));
		}
	};
	win.FileReader = FakeFileReader;
	core.__sandbox.FileReader = FakeFileReader;
	return calls;
}

function createInstance(core, zip) {
	const instance = Object.create(core.prototype);
	instance.arg = {
		relativeUrl: "",
		HTML5ZIP: zip,
		HTML5FilesSize: 50,
		imageTypes: null
	};
	instance._destroyed = false;
	instance._loadToken = 0;
	instance.HTML5 = {
		URL: core.__window.URL,
		ImagesType: "",
		BOLBID: false
	};
	instance.SendUserMsg = function() {};
	instance.emitError = function() {};
	instance.run = function(url) {
		this._runUrl = url;
	};
	return instance;
}

function makeGifFile() {
	return { type: "image/gif", size: 2048, name: "demo.gif" };
}

function tick() {
	return new Promise(function(resolve) {
		setTimeout(resolve, 10);
	});
}

test("GIF 导入：按 HTML5ZIP 最大边缩放，保留帧数、延迟和循环", async function() {
	const calls = setupGif(ShearPhoto, 2000, 1000, [40, 60, 80]);
	const instance = createInstance(ShearPhoto, [100, 1]);
	const file = makeGifFile();
	instance.loadFile(file);
	await tick();

	assert.ok(calls.encode, "应重新编码 GIF");
	assert.equal(calls.encode.width, 100);
	assert.equal(calls.encode.height, 50);
	assert.equal(calls.encode.frames.length, 3);
	assert.equal(calls.encode.frames.map(function(frame) {
		return frame.delay;
	}).join(","), "40,60,80");
	assert.equal(calls.encode.looped, true);
	assert.equal(calls.encode.maxColors, 255);
	assert.equal(instance._gifSource, file, "原图仍保留给保存使用");
	assert.equal(instance._runUrl, instance._gifUrl, "预览使用压缩后的动画地址");
});

test("GIF 导入：竖图按长边限制，宽高比不变", async function() {
	const calls = setupGif(ShearPhoto, 1000, 3000, [50]);
	const instance = createInstance(ShearPhoto, [100, 1]);
	instance.loadFile(makeGifFile());
	await tick();

	assert.equal(calls.encode.width, 33);
	assert.equal(calls.encode.height, 100);
});

test("GIF 导入：尺寸已在限制内时不解码、不重编码", async function() {
	const core = loadCore({ imageSize: [80, 60] });
	const calls = setupGif(core, 80, 60, [50]);
	const instance = createInstance(core, [100, 1]);
	const file = makeGifFile();
	instance.loadFile(file);
	await tick();

	assert.equal(calls.decodes, 0, "不应加载编解码库解码全部帧");
	assert.equal(calls.encode, null, "不应无意义重编码");
	assert.equal(instance._gifSource, file, "仍使用原始文件");
	assert.equal(instance._runUrl, instance._gifUrl);
});

test("GIF 导入：HTML5ZIP=false 时跳过压缩", async function() {
	const calls = setupGif(ShearPhoto, 2000, 1000, [50]);
	const instance = createInstance(ShearPhoto, false);
	instance.loadFile(makeGifFile());
	await tick();

	assert.equal(calls.decodes, 0);
	assert.equal(calls.encode, null);
	assert.equal(instance._runUrl, instance._gifUrl);
});

test("GIF 保存：压缩预览的裁剪坐标映射回原图再裁基准档", async function() {
	const calls = setupGif(ShearPhoto, 200, 100, [40, 60]);
	const html5 = ShearPhoto.prototype.HTML5;
	const originalDraw = html5.CtxDrawImage;
	const draws = [];
	let result = null;
	let error = null;

	html5.CtxDrawImage = function(ctx, send, canvas, instance, source, keepAlpha, limit, baseW, baseH) {
		draws.push({
			x: send.X,
			y: send.Y,
			iw: send.IW,
			ih: send.IH,
			baseW: baseW,
			baseH: baseH
		});
		canvas.width = Math.max(1, send.IW || 1);
		canvas.height = Math.max(1, send.IH || 1);
	};

	const instance = {
		arg: {
			relativeUrl: "",
			baseTier: "native",
			proportional: [0, ""]
		},
		ImgOWidth: 100,
		ImgOHeight: 50,
		_gifSource: { size: 1024, type: "image/gif" },
		_gifEffectName: "",
		_gifEffectFrames: null
	};

	try {
		html5.buildGif({
			X: 10,
			Y: 10,
			IW: 50,
			IH: 50,
			R: 0,
			P: 0
		}, instance, [0], function(value) {
			result = value;
		}, function(value) {
			error = value;
		});
		await tick();
	} finally {
		html5.CtxDrawImage = originalDraw;
	}

	assert.equal(error, null);
	assert.ok(result && result.length === 1);
	/*预览 100x50，原图 200x100：坐标整体放大 2 倍后再裁基准档*/
	assert.equal(draws[0].x, 20);
	assert.equal(draws[0].y, 20);
	assert.equal(draws[0].iw, 100);
	assert.equal(draws[0].ih, 100);
	assert.equal(draws[0].baseW, 200);
	assert.equal(draws[0].baseH, 100);
	assert.equal(result[0].width, 100);
	assert.equal(result[0].height, 100);
	assert.equal(calls.encode.frames.length, 2);
});

test("GIF 导入：质量参数映射到调色板颜色数", async function() {
	const calls = setupGif(ShearPhoto, 2000, 1000, [50]);
	const instance = createInstance(ShearPhoto, [100, 0.5]);
	instance.loadFile(makeGifFile());
	await tick();

	assert.equal(calls.encode.maxColors, 128);
});
