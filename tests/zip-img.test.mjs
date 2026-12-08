import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();
const HTML5 = ShearPhoto.prototype.HTML5;
const win = ShearPhoto.__window;

function tick(ms) {
	return new Promise(function(resolve) {
		setTimeout(resolve, ms || 20);
	});
}

test("HTML5ZIP：PNG 尺寸达标时即使 quality<1 也不重编码", function() {
	let result = null;
	HTML5.zipImg("data:image/png;base64,AAAA", [4000, 0.5], "image/png", function(url, original) {
		result = { url: url, original: original };
	});

	assert.ok(result, "应同步返回结果");
	assert.equal(result.original, false, "PNG 无损，不需要保留第二份原图");
	assert.equal(result.url, "data:image/png;base64,AAAA");
});

test("HTML5ZIP：JPG 尺寸达标但 quality<1 仍需重新编码", function() {
	let result = null;
	HTML5.zipImg("data:image/jpeg;base64,AAAA", [4000, 0.5], "image/jpeg", function(url, original) {
		result = { url: url, original: original };
	});

	assert.ok(result);
	assert.ok(result.original, "JPG 质量参数有效，应保留原图基准");
	assert.equal(result.original.width, 2000);
	assert.equal(result.original.height, 1500);
});

test("URL 图片：fetch 后按 HTML5ZIP 生成预览并保留原图基准", async function() {
	win.fetch = function() {
		return Promise.resolve({
			ok: true,
			blob() {
				return Promise.resolve(new Blob(["jpg"], { type: "image/jpeg" }));
			}
		});
	};
	win.FileReader = class {
		readAsDataURL() {
			this.result = "data:image/jpeg;base64,AAAA";
			if (this.onload) this.onload();
		}
	};
	ShearPhoto.__sandbox.FileReader = win.FileReader;

	const instance = Object.create(ShearPhoto.prototype);
	const calls = {};
	instance.arg = { HTML5ZIP: [100, 1] };
	instance.HTML5 = {
		URL: win.URL,
		originalSource: false,
		originalWidth: 0,
		originalHeight: 0,
		originalPending: false,
		zipImg(dataUrl, maxs, type, success) {
			calls.type = type;
			calls.dataUrl = dataUrl;
			success("blob:preview", {
				width: 2000,
				height: 1500,
				source: dataUrl
			});
		}
	};

	let preview = null;
	let failed = false;
	instance.zipRemoteImage("https://example.com/a.jpg", "image/jpeg", function(url) {
		preview = url;
	}, function() {
		failed = true;
	});
	await tick();

	assert.equal(failed, false);
	assert.equal(preview, "blob:preview");
	assert.equal(calls.type, "image/jpeg");
	assert.equal(instance.HTML5.originalWidth, 2000);
	assert.equal(instance.HTML5.originalHeight, 1500);
});

test("URL 图片：下载失败时回退直连", async function() {
	win.fetch = function() {
		return Promise.reject(new Error("cors"));
	};
	const instance = Object.create(ShearPhoto.prototype);
	instance.arg = { HTML5ZIP: [100, 1] };
	instance.HTML5 = { URL: win.URL, zipImg() {} };

	let preview = null;
	let failed = false;
	instance.zipRemoteImage("https://example.com/a.jpg", "image/jpeg", function(url) {
		preview = url;
	}, function() {
		failed = true;
	});
	await tick();

	assert.equal(failed, true);
	assert.equal(preview, null);
});

test("桌面拍照：按 HTML5ZIP 生成预览并保留原拍照图", function() {
	const instance = Object.create(ShearPhoto.prototype);
	const calls = {};
	instance.arg = { HTML5ZIP: [100, 0.5] };
	instance._destroyed = false;
	instance.HTML5 = {
		URL: win.URL,
		ImagesType: "",
		originalSource: false,
		originalWidth: 0,
		originalHeight: 0,
		originalPending: false,
		zipImg(dataUrl, maxs, type, success) {
			calls.type = type;
			calls.maxs = maxs;
			success("data:image/jpeg;base64,SMALL", {
				width: 1280,
				height: 720,
				source: dataUrl
			});
		}
	};
	instance.run = function(url) {
		this._runUrl = url;
	};
	instance.loadCapturedImage("data:image/jpeg;base64,BIG");

	assert.equal(instance.HTML5.ImagesType, "image/jpeg");
	assert.equal(calls.type, "image/jpeg");
	assert.equal(calls.maxs[0], 100);
	assert.equal(instance.HTML5.originalWidth, 1280);
	assert.equal(instance.HTML5.originalHeight, 720);
	assert.equal(instance._runUrl, "data:image/jpeg;base64,SMALL");
});

test("桌面拍照：HTML5ZIP=false 时直接使用拍照结果", function() {
	const instance = Object.create(ShearPhoto.prototype);
	let zipCalled = false;
	instance.arg = { HTML5ZIP: false };
	instance._destroyed = false;
	instance.HTML5 = {
		URL: win.URL,
		ImagesType: "",
		zipImg() {
			zipCalled = true;
		}
	};
	instance.run = function(url) {
		this._runUrl = url;
	};
	instance.loadCapturedImage("data:image/jpeg;base64,BIG");

	assert.equal(zipCalled, false);
	assert.equal(instance._runUrl, "data:image/jpeg;base64,BIG");
});

/*可控 FileReader：手动决定读取成功/失败，用于并发和错误分支*/
function installReader() {
	const pending = [];
	class ControlledReader {
		readAsDataURL() {
			pending.push(this);
		}
		resolve(value) {
			this.result = value;
			this.onload();
		}
		reject() {
			this.onerror();
		}
	}
	win.FileReader = ControlledReader;
	ShearPhoto.__sandbox.FileReader = ControlledReader;
	return pending;
}

function createLoadInstance(zipImg) {
	const calls = { runs: [], errors: [] };
	const instance = Object.create(ShearPhoto.prototype);
	instance.arg = { relativeUrl: "", HTML5ZIP: [100, 1], HTML5FilesSize: 50, imageTypes: null };
	instance._destroyed = false;
	instance._loadToken = 0;
	instance.HTML5 = {
		URL: win.URL,
		ImagesType: "",
		originalSource: false,
		originalObjectUrl: false,
		originalWidth: 0,
		originalHeight: 0,
		originalPending: false,
		zipImg: zipImg || function(dataUrl, maxs, type, success) {
			success("data:image/jpeg;base64,PREVIEW", {
				width: 2000,
				height: 1500,
				source: dataUrl
			});
		}
	};
	instance.SendUserMsg = function() {};
	instance.emitError = function(scope, code) {
		calls.errors.push(code);
	};
	instance.run = function(url, callback) {
		calls.runs.push(url);
		if (typeof callback === "function") callback(true);
	};
	return { instance, calls };
}

function makeJpegFile(name) {
	return { type: "image/jpeg", size: 2048, name: name || "demo.jpg" };
}

test("本地文件：读取后按 HTML5ZIP 生成预览，并记录原图基准", function() {
	const pending = installReader();
	const rig = createLoadInstance();
	rig.instance.loadFile(makeJpegFile());
	assert.equal(pending.length, 1, "应先读取文件");

	pending[0].resolve("data:image/jpeg;base64,AAAA");

	assert.deepEqual(rig.calls.runs, ["data:image/jpeg;base64,PREVIEW"]);
	assert.equal(rig.instance.HTML5.ImagesType, "image/jpeg");
	assert.ok(/^blob:/.test(rig.instance.HTML5.originalSource), "应保留原文件作为基准");
	assert.equal(rig.instance.HTML5.originalWidth, 2000);
	assert.equal(rig.instance.HTML5.originalPending, true, "载入预览期间不应被 run 释放");
});

test("本地文件：读取失败提示 READ_ERROR 并回调 false", function() {
	const pending = installReader();
	const rig = createLoadInstance();
	let callbackValue = null;
	rig.instance.loadFile(makeJpegFile(), function(value) {
		callbackValue = value;
	});

	pending[0].reject();

	assert.deepEqual(rig.calls.errors, ["READ_ERROR"]);
	assert.deepEqual(rig.calls.runs, []);
	assert.equal(callbackValue, false);
});

test("本地文件：HTML5ZIP 解码失败提示 DECODE_ERROR 并回调 false", function() {
	const pending = installReader();
	const rig = createLoadInstance(function(dataUrl, maxs, type, success, fail) {
		fail();
	});
	let callbackValue = null;
	rig.instance.loadFile(makeJpegFile(), function(value) {
		callbackValue = value;
	});

	pending[0].resolve("data:image/jpeg;base64,AAAA");

	assert.deepEqual(rig.calls.errors, ["DECODE_ERROR"]);
	assert.deepEqual(rig.calls.runs, []);
	assert.equal(callbackValue, false);
});

test("本地文件：连续选择时旧文件结果被令牌丢弃", function() {
	const pending = installReader();
	const rig = createLoadInstance(function(dataUrl, maxs, type, success) {
		const width = dataUrl.indexOf("NEW") === -1 ? 111 : 222;
		success("preview:" + width, {
			width: width,
			height: 100,
			source: dataUrl
		});
	});

	rig.instance.loadFile(makeJpegFile("old.jpg"));
	rig.instance.loadFile(makeJpegFile("new.jpg"));
	assert.equal(pending.length, 2);

	pending[1].resolve("data:image/jpeg;base64,NEW");
	pending[0].resolve("data:image/jpeg;base64,OLD");

	assert.deepEqual(rig.calls.runs, ["preview:222"], "只应载入新文件");
	assert.equal(rig.instance.HTML5.originalWidth, 222, "旧结果不能覆盖新原图基准");
});

test("URL 图片：下载成功但压缩失败时走失败回调", async function() {
	win.fetch = function() {
		return Promise.resolve({
			ok: true,
			blob() {
				return Promise.resolve(new Blob(["jpg"], { type: "image/jpeg" }));
			}
		});
	};
	win.FileReader = class {
		readAsDataURL() {
			this.result = "data:image/jpeg;base64,AAAA";
			if (this.onload) this.onload();
		}
	};
	ShearPhoto.__sandbox.FileReader = win.FileReader;

	const instance = Object.create(ShearPhoto.prototype);
	instance.arg = { HTML5ZIP: [100, 1] };
	instance.HTML5 = {
		URL: win.URL,
		originalSource: false,
		zipImg(dataUrl, maxs, type, success, fail) {
			fail();
		}
	};

	let failed = false;
	let preview = null;
	instance.zipRemoteImage("https://example.com/a.jpg", "image/jpeg", function(url) {
		preview = url;
	}, function() {
		failed = true;
	});
	await tick();

	assert.equal(failed, true);
	assert.equal(preview, null);
});

/*拦截画布铺底调用，确认透明格式没有被填白*/
function captureFills() {
	const fills = [];
	const originalCreate = win.document.createElement;
	win.document.createElement = function(tag) {
		const node = originalCreate.call(win.document, tag);
		if (tag === "canvas" && node.getContext) {
			const getContext = node.getContext.bind(node);
			node.getContext = function(type) {
				const ctx = getContext(type);
				const fillRect = ctx.fillRect.bind(ctx);
				ctx.fillRect = function() {
					fills.push(ctx.fillStyle);
					return fillRect.apply(ctx, arguments);
				};
				return ctx;
			};
		}
		return node;
	};
	return {
		fills: fills,
		restore() {
			win.document.createElement = originalCreate;
		}
	};
}

test("HTML5ZIP：PNG 缩放重编码时保留透明，不铺白底", function() {
	const capture = captureFills();
	try {
		let result = null;
		HTML5.zipImg("data:image/png;base64,AAAA", [100, 1], "image/png", function(url) {
			result = url;
		});
		assert.ok(result, "应完成缩放重编码");
	} finally {
		capture.restore();
	}
	assert.deepEqual(capture.fills, [], "PNG 不能铺白底");
});

test("HTML5ZIP：JPEG 缩放重编码时仍铺白底", function() {
	const capture = captureFills();
	try {
		HTML5.zipImg("data:image/jpeg;base64,AAAA", [100, 1], "image/jpeg", function() {});
	} finally {
		capture.restore();
	}
	assert.deepEqual(capture.fills, ["#FFFFFF"], "JPEG 不支持透明，需要压平");
});

/*直接观察 buildStatic 传给 CtxDrawImage 的 keepAlpha*/
function buildStaticKeepAlpha(type) {
	const html5 = Object.create(HTML5);
	const keepAlpha = [];
	html5.ImagesType = type;
	html5.originalSource = false;
	html5._effectName = "";
	html5.CtxDrawImage = function(ctx, send, canvas, instance, source, keep) {
		keepAlpha.push(keep);
		canvas.width = send.IW;
		canvas.height = send.IH;
	};
	const instance = {
		arg: {
			ImgMain: new win.Image(100, 100),
			HTML5Quality: 1,
			proportional: [0, ""],
			baseTier: "native"
		},
		ImgOWidth: 100,
		ImgOHeight: 100,
		HTML5: html5
	};
	let outputs = null;
	let failure = null;
	html5.buildStatic({
		X: 0,
		Y: 0,
		IW: 100,
		IH: 100,
		R: 0,
		P: 0
	}, instance, [50], function(value) {
		outputs = value;
	}, function(error) {
		failure = error;
	});
	return { keepAlpha, outputs, failure };
}

test("保存：所有支持透明的格式保留 alpha，JPEG 铺白压平", function() {
	[
		"image/png",
		"image/apng",
		"image/webp",
		"image/gif",
		"image/avif",
		"image/avif-sequence",
		"image/jxl",
		"image/x-jxl",
		"image/heic",
		"image/heif",
		"image/heic-sequence",
		"image/heif-sequence",
		"image/bmp",
		"image/x-ms-bmp"
	].forEach(function(type) {
		const result = buildStaticKeepAlpha(type);
		assert.equal(result.failure, null, type + " 不应失败");
		assert.ok(result.outputs && result.outputs.length === 1, type + " 应生成输出");
		assert.deepEqual(result.keepAlpha, [true, true], type + " 应保留透明");
	});

	const jpeg = buildStaticKeepAlpha("image/jpeg");
	assert.equal(jpeg.failure, null);
	assert.deepEqual(jpeg.keepAlpha, [false, false], "JPEG 需要铺白");
});
