/*
 * ShearPhoto 特效 Worker
 * 把 alloyimage 的像素处理移出主线程，避免切换特效时界面阻塞。
 */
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
	var AP;
	try {
		AP = self.ShearPhoto.psLib(data.bitmap);
	} finally {
		/*位图已经绘制到离屏 canvas，及时释放，避免连续切换特效时堆积内存*/
		if (data.bitmap && typeof data.bitmap.close === "function") data.bitmap.close();
	}
	var result = data.name === "原图" ? AP : AP.ps(data.name),
		imgData = result.imgData;
	/*GIF 逐帧处理走 raw 模式，直接返回 RGBA，避免每帧再编码 PNG 和解码*/
	if (data.raw) {
		return Promise.resolve({
			id: data.id,
			width: imgData.width,
			height: imgData.height,
			buffer: imgData.data.buffer
		});
	}
	var canvas = new OffscreenCanvas(imgData.width, imgData.height),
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
			if (result && result.buffer) { self.postMessage(result, [result.buffer]); } else { self.postMessage(result); }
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
