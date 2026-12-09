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
		imgData = result.imgData,
		width = imgData.width,
		height = imgData.height;
	/*GIF 逐帧处理走 raw 模式，直接返回 RGBA，避免每帧再编码 PNG 和解码*/
	if (data.raw) {
		return Promise.resolve({
			id: data.id,
			width: width,
			height: height,
			buffer: imgData.data.buffer
		});
	}
	/*复用实例自带的离屏画布编码，不再额外分配一张全尺寸 OffscreenCanvas，峰值内存约减半*/
	var canvas = result.canvas,
		ctx = result.context;
	/*只有"原图"画布才已是源像素；其余特效无论返回 this 还是克隆，画布都是旧的，必须回写*/
	if (data.name !== "原图") ctx.putImageData(imgData, 0, 0);
	/*像素已进画布，提前释放整图 ImageData，异步编码期间不再多占一份 RGBA*/
	result.imgData = null;
	imgData = null;
	return canvas.convertToBlob({
		type: data.type || "image/jpeg",
		quality: typeof data.quality === "number" ? data.quality : 0.9
	}).then(function(blob) {
		return {
			id: data.id,
			blob: blob,
			width: width,
			height: height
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
