import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();
const win = ShearPhoto.__window;

function createInstance(afterLoad) {
	const instance = Object.create(ShearPhoto.prototype);
	instance.arg = { afterLoad: afterLoad };
	instance.HTML5 = {
		URL: win.URL,
		originalSource: "blob:old-original",
		originalObjectUrl: true,
		originalWidth: 4000,
		originalHeight: 3000,
		originalPending: false,
		BOLBID: "blob:old-preview"
	};
	return instance;
}

test("afterLoad 返回 Blob：释放旧图的原图基准", function() {
	const blob = new Blob(["new"], { type: "image/jpeg" });
	const instance = createInstance(function() {
		return blob;
	});
	const src = instance.applyAfterLoad({ src: "blob:old-preview" }, "blob:old-preview", false);

	assert.ok(/^blob:/.test(src), "应返回替换后的地址");
	assert.equal(instance.HTML5.originalSource, false, "旧原图必须释放");
	assert.equal(instance.HTML5.originalWidth, 0);
	assert.equal(instance.HTML5.originalHeight, 0);
});

test("afterLoad 返回地址：释放旧图的原图基准", function() {
	const instance = createInstance(function() {
		return "https://example.com/new.jpg";
	});
	const src = instance.applyAfterLoad({ src: "https://example.com/old.jpg" }, "https://example.com/old.jpg", false);

	assert.equal(src, "https://example.com/new.jpg");
	assert.equal(instance.HTML5.originalSource, false, "旧原图必须释放");
});

test("afterLoad 不替换时保留当前原图基准", function() {
	const instance = createInstance(function() {
		return false;
	});
	assert.equal(instance.applyAfterLoad({ src: "blob:preview" }, "blob:preview", false), false);
	assert.equal(instance.HTML5.originalSource, "blob:old-original");
});
