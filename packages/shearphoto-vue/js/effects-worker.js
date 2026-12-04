/*
 * ShearPhoto 特效 Worker
 * 把 alloyimage 的像素处理移出主线程，避免切换特效时界面阻塞。
 */
self.HTMLImageElement = self.HTMLImageElement || function() {};
self.HTMLImageElement.prototype = self.HTMLImageElement.prototype || {};
self.ShearPhoto = self.ShearPhoto || function() {};

/* alloyimage.js 依赖 document / getComputedStyle，这里提供最小 shim */
self.document = {
	createElement: function(tag) {
		if (tag === "canvas") return new OffscreenCanvas(1, 1);
		return {};
	},
	body: { appendChild: function() {} },
	head: { appendChild: function() {} },
	querySelector: function() {
		return { appendChild: function() {} };
	},
	getElementById: function() {
		return null;
	}
};
self.getComputedStyle = function() {
	return {
		getPropertyValue: function() {
			return "";
		}
	};
};

importScripts("./alloyimage.js");

function processEffect(data) {
	var AP = self.ShearPhoto.psLib(data.bitmap),
		result = data.name === "原图" ? AP : AP.ps(data.name),
		imgData = result.imgData,
		canvas = new OffscreenCanvas(imgData.width, imgData.height),
		ctx = canvas.getContext("2d");
	ctx.putImageData(imgData, 0, 0);
	return canvas.convertToBlob({
		type: data.type || "image/jpeg",
		quality: typeof data.quality === "number" ? data.quality : 0.9
	}).then(function(blob) {
		return {
			id: data.id,
			blob: blob,
			width: imgData.width,
			height: imgData.height
		};
	});
}

self.onmessage = function(event) {
	var data = event.data;
	try {
		processEffect(data).then(function(result) {
			self.postMessage(result);
		}, function(error) {
			self.postMessage({
				id: data.id,
				error: error && error.message ? error.message : String(error)
			});
		});
	} catch (error) {
		self.postMessage({
			id: data.id,
			error: error && error.message ? error.message : String(error)
		});
	}
};
