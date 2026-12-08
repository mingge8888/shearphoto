import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();
const win = ShearPhoto.__window;

function setupHeic() {
	win.heic2any = function() {
		return Promise.resolve(new Blob(["png"], { type: "image/png" }));
	};
	win.FileReader = class {
		readAsDataURL() {
			this.result = "data:image/png;base64,AAAA";
			if (this.onload) this.onload();
		}
	};
	ShearPhoto.__sandbox.FileReader = win.FileReader;
}

function createInstance(zip, keepOriginal) {
	const calls = { zipType: null, zipSource: null, runUrl: null };
	const instance = Object.create(ShearPhoto.prototype);
	instance.arg = {
		relativeUrl: "",
		HTML5ZIP: zip,
		HTML5FilesSize: 50,
		imageTypes: null
	};
	instance._destroyed = false;
	instance._loadToken = 0;
	instance.HTML5 = {
		URL: win.URL,
		ImagesType: "",
		BOLBID: false,
		originalSource: false,
		originalWidth: 0,
		originalHeight: 0,
		originalPending: false,
		zipImg(dataUrl, maxs, type, success) {
			calls.zipType = type;
			calls.zipSource = dataUrl;
			success("blob:preview", keepOriginal ? {
				width: 2000,
				height: 1500,
				source: dataUrl
			} : false);
		}
	};
	instance.SendUserMsg = function() {};
	instance.emitError = function() {};
	instance.run = function(url) {
		calls.runUrl = url;
	};
	return { instance, calls };
}

function makeHeicFile() {
	return { type: "image/heic", size: 2048, name: "demo.heic" };
}

function tick(ms) {
	return new Promise(function(resolve) {
		setTimeout(resolve, ms || 20);
	});
}

test("本地 HEIC：解码成 PNG 后按普通 PNG 走 HTML5ZIP", async function() {
	setupHeic();
	const rig = createInstance([1200, 1]);
	rig.instance.loadFile(makeHeicFile());
	await tick();

	assert.equal(rig.instance.HTML5.ImagesType, "image/jpeg", "截图输出应为 JPEG");
	assert.equal(rig.calls.zipType, "image/png", "HTML5ZIP 应按 PNG 处理");
	assert.equal(rig.calls.runUrl, "blob:preview");
});

test("本地 HEIC：压缩时保留无损 PNG 原图基准", async function() {
	setupHeic();
	const rig = createInstance([100, 1], true);
	rig.instance.loadFile(makeHeicFile());
	await tick();

	assert.ok(/^blob:fake/.test(rig.instance.HTML5.originalSource), "应保留 PNG 原图地址");
	assert.equal(rig.instance.HTML5.originalWidth, 2000);
	assert.equal(rig.instance.HTML5.originalHeight, 1500);
});

test("URL HEIC：转换后同样走 PNG + HTML5ZIP", async function() {
	setupHeic();
	win.fetch = function() {
		return Promise.resolve({
			ok: true,
			blob() {
				return Promise.resolve(new Blob(["heic"], { type: "image/heic" }));
			}
		});
	};
	const rig = createInstance([1200, 1]);
	rig.instance.loadHeicUrl("https://example.com/demo.heic", 0, false, false);
	await tick(30);

	assert.equal(rig.instance.HTML5.ImagesType, "image/jpeg");
	assert.equal(rig.calls.zipType, "image/png");
	assert.equal(rig.calls.runUrl, "blob:preview");
});
