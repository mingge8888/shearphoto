/*
 * shearphoto 轻量 Worker 脚本：特效 / GIF / HEIC 共用同一份 Worker 文件，避免维护两套环境引导与加载入口。
 *   - 静态图特效：接收主线程转移来的位图，返回 raw 像素或编码后的 Blob；
 *   - GIF 解码/编码/保存：原始帧按 sourceId 缓存，编码结果按参数缓存，逐帧特效在当前 Worker 内串行完成；
 *   - HEIC 解码：主线程仍按单次任务创建并终止 Worker（解码引擎底层内存不能安全跨次复用），只是复用本文件的引导与 HEIC 消息入口。
 * 特效引擎、GIF 编解码模块、HEIC 解码模块均在对应任务到来时才 importScripts，不用到的能力绝不下载。
 */
/*Worker 环境入口：shim 与类型工具先就绪，effects / gif / heic 插件按需加载，避免只做一种任务也下载其他依赖*/
if (typeof self.window === "undefined" && typeof importScripts === "function") {
const DEFAULT_IMAGE_QUALITY = 0.9;
const DEFAULT_TO_BLOB_QUALITY = 0.92;
const MIME_PNG = "image/png";
const MIME_JPEG = "image/jpeg";
/* upstream 解码器会读取 window / document；Worker 内把 self 暴露为 window，仅提供最小只读/画布 shim */
self.window = self;
/* Worker 没有 document / getComputedStyle，特效引擎只走像素计算，按需提供最小 shim */
self.shearphoto = self.shearphoto || function() {};
/*插件共用最小类型工具：Worker 不加载核心，只补齐 effects / gif / heic 与 Worker 实际用到的方法*/
const pluginNamespace = self.shearphotos || (self.shearphotos = {});
const pluginUtils = pluginNamespace.utils || (pluginNamespace.utils = {
	isFunction: function(value) {
		return typeof value === "function" && typeof value.nodeType !== "number";
	},
	isNumber: function(value) {
		return typeof value === "number";
	},
	isString: function(value) {
		return typeof value === "string";
	},
	isBoolean: function(value) {
		return typeof value === "boolean";
	},
	isUndefined: function(value) {
		return typeof value === "undefined";
	},
	isObject: function(value) {
		return value !== null && typeof value === "object";
	},
	publish: function(name, value) {
		pluginNamespace[name] = value;
		return value;
	}
});
const isFunction = pluginUtils.isFunction;
const isString = pluginUtils.isString;
/*Worker 独立作用域无法引用主线程 helper，保留同名定时器收口供本文件统一复用*/
function setTimer(timer, callback, delay) {
	clearTimer(timer);
	return setTimeout(callback, delay);
}
function clearTimer(timer) {
	if (!timer) return 0;
	clearTimeout(timer);
	return 0;
}
/*原生固定文件回退时沿用 Worker 地址上的版本查询串，与主线程加载同一文件时共用缓存*/
const pluginQuery = self.location.search;

/*能力在 Worker 启动时确定：HEIC 需要 OffscreenCanvas + ImageData，特效/GIF 只需要 OffscreenCanvas。
  画布包装统一提供宽度/高度、getContext、convertToBlob 与 HEIC 插件使用的 toBlob*/
const OffscreenCanvasCtor = isFunction(self.OffscreenCanvas) ? self.OffscreenCanvas : null;
const ImageDataCtor = OffscreenCanvasCtor && isFunction(self.ImageData) ? self.ImageData : null;
const hasOffscreenCanvas = !!OffscreenCanvasCtor;
const hasWorkerCanvas = !!ImageDataCtor;
/*多个画布共用原型方法，避免每次创建都生成一组闭包*/
class WorkerCanvas {
	constructor() {
		this._canvas = new OffscreenCanvasCtor(1, 1);
	}
	get width() {
		return this._canvas.width;
	}
	set width(value) {
		this._canvas.width = value;
	}
	get height() {
		return this._canvas.height;
	}
	set height(value) {
		this._canvas.height = value;
	}
	getContext(type, options) {
		return this._canvas.getContext(type, options);
	}
	convertToBlob(options) {
		return this._canvas.convertToBlob(options);
	}
	toBlob(callback, type, quality) {
		this._canvas.convertToBlob({
			type: type || MIME_PNG,
			quality: quality === undefined ? DEFAULT_TO_BLOB_QUALITY : quality
		}).then(callback, function() {
			callback(null);
		});
	}
}
function createWorkerCanvas() {
	return hasOffscreenCanvas ? new WorkerCanvas() : null;
}
self.document = {
	title: "",
	createElement: function(tag) {
		if (tag !== "canvas") return {};
		return createWorkerCanvas();
	}
};
/*特效引擎读取空样式只为拿到空字符串，复用同一个只读对象即可，避免每次特效都新建闭包*/
const emptyComputedStyle = {
	getPropertyValue: function() {
		return "";
	}
};
self.getComputedStyle = function() {
	return emptyComputedStyle;
};

/*带语言 key 的错误：Worker 不关心当前界面语言，主线程按实例语言重译提示；cause 保留原始加载错误便于排查*/
function pluginError(message, langKey, langArgs, cause) {
	const error = new Error(message);
	if (langKey) error.langKey = langKey;
	if (langArgs) error.langArgs = langArgs;
	if (cause) error.cause = cause;
	return error;
}
function errorMessage(error, fallback) {
	if (!error) return fallback;
	return error.message ? String(error.message) : String(error);
}

/*特效引擎按需加载：只有真正处理特效像素的静态图/GIF 特效才下载 effects.js，
  GIF 解码、原图保存、位图编码等纯编解码任务不会请求；加载一次后缓存函数引用，逐帧处理不再反复查命名空间*/
let psLibCache = null;
/*打包器产物地址由主线程按需下发：文件带 hash 时也能准确加载同份依赖；原生用法未下发时回退同目录固定文件名*/
let workerResources = null;
function workerResourceUrl(name, fallback) {
	const url = workerResources && workerResources[name];
	return isString(url) && url ? url : fallback;
}
/*特效与 GIF 模块共用按需加载与错误包装；HEIC 使用独立的一次性 Worker 加载协议*/
function importPluginScript(name, file, loadMessage, loadLangKey) {
	try {
		importScripts(workerResourceUrl(name, file + pluginQuery));
	} catch (error) {
		throw pluginError(loadMessage, loadLangKey, null, error);
	}
}
function getPsLib() {
	if (psLibCache) return psLibCache;
	let lib = self.shearphoto.psLib;
	if (!isFunction(lib)) {
		importPluginScript("effects", "shearphoto-effects.js", "shearphoto-effects.js 加载失败", "error.effect.load");
		lib = self.shearphoto.psLib;
	}
	if (!isFunction(lib)) throw pluginError("shearphoto-effects.js 未加载", "error.effect.noPsLib");
	psLibCache = lib;
	return lib;
}

/*GIF 编解码模块与主线程共用同一份 shearphoto-gif.js：首次 GIF 任务才按需加载，
  静态图特效不会下载；加载后缓存函数引用，后续 GIF 任务零请求复用*/
let gifLibCache = null;
const GIF_CODEC_METHODS = [
	"encode", "decode", "decodeFrames", "salvageGifBuffer",
	"validateGifLimits", "normalizeGifColors", "buildGifEncodeOptions", "decodeGifSafe"
];
function gifCodecReady(codec) {
	if (!codec) return false;
	for (let i = 0; i < GIF_CODEC_METHODS.length; i++) {
		if (!isFunction(codec[GIF_CODEC_METHODS[i]])) return false;
	}
	return true;
}
function getGifLib() {
	if (gifLibCache) return gifLibCache;
	let codec = self.shearphotos.gifCodec;
	if (!gifCodecReady(codec)) {
		importPluginScript("gif", "shearphoto-gif.js", "GIF 编解码库加载失败", "error.gif.libLoad");
		codec = self.shearphotos.gifCodec;
	}
	if (!gifCodecReady(codec)) throw pluginError("GIF 编解码库未就绪", "error.gif.libLoad");
	gifLibCache = codec;
	return codec;
}

/*--------------------------GIF 管线：解码缓存 + 批量帧特效 + 编码--------------------------*/
/*解码缓存：同一 GIF 只解码一次，切换特效时复用 raw 帧*/
const gifCache = { sourceId: null, meta: null, frames: null };
/*编码结果缓存：key = 源ID|特效|缩放边|实际色数|预览边|降色级数；换源时整体清空，超限淘汰最旧一项。
  用 Map 保留写入顺序，查询/删除都是 O(1)；上限与主线程特效缓存一致，只留最近三个*/
const gifResultCache = new Map();
const GIF_RESULT_CACHE_MAX = 3;
/*GIF 缓存空闲回收：主线程 Worker 可能因连续静态特效保持存活，GIF 帧/编码/画布不能一直常驻*/
const GIF_CACHE_IDLE_MS = 3e4;
const GIF_MAX_COLORS = 255;
const GIF_PREVIEW_LEVEL_MIN = 2;
const GIF_PREVIEW_LEVEL_MAX = 6;
const GIF_PREVIEW_MIN_COLORS = 8;
/*最近一次预览对应的全分辨率处理后帧：同 key 缓存命中直接带回，保存时同特效直接复用不再重算*/
let gifLastFrames = null;
let gifIdleTimer = 0,
	gifActiveTasks = 0,
	gifCacheEpoch = 0;

/*超限错误带 limit 标记与语言 key：主线程据此终止并显示对应语言提示*/
function gifLimitError(message, langKey, langArgs) {
	const error = pluginError(message, langKey, langArgs);
	error.limit = true;
	return error;
}

/*按上限类型构造统一的 limit 错误；不是上限类型返回 null*/
function gifLimitErrorFor(kind, meta, limits) {
	if (kind === "frames") {
		const count = meta.frames.length;
		return gifLimitError("GIF 帧数过多（" + count + " 帧），最多支持 " + limits.maxFrames + " 帧",
			"error.gif.tooManyFrames", { frames: count, max: limits.maxFrames });
	}
	if (kind === "pixels") return gifLimitError("GIF 帧数或尺寸过大，无法处理", "error.gif.tooLarge");
	return null;
}

/*上限校验：口径由编解码模块提供（与主线程同一份），复用调用方已取到的 lib 引用*/
function gifValidate(lib, meta, limits) {
	const error = gifLimitErrorFor(lib.validateGifLimits(meta, limits), meta, limits);
	if (error) throw error;
}

/*解码错误协议：共享解码把上限/读帧错误交回 Worker 统一做成带 languageKey 的 pluginError*/
function gifDecodeError(limits) {
	return function(kind, meta) {
		return gifLimitErrorFor(kind, meta, limits) ||
			pluginError("GIF 帧读取失败", "error.gif.frameRead");
	};
}

/*解码整只 GIF 为 raw 帧并按 sourceId 缓存：切换特效时复用，不重复解码*/
function gifDecode(sourceId, buffer, limits) {
	if (gifCache.sourceId === sourceId && gifCache.frames) {
		/*同一份解码缓存可能先后服务保存/预览两套上限，命中时仍按当前 limits 复验*/
		gifValidate(getGifLib(), gifCache.meta, limits);
		return { meta: gifCache.meta, frames: gifCache.frames };
	}
	/*缓存未命中：先丢旧编码结果与旧解码帧引用；递增代次让仍在编码的旧任务无法回填缓存；
	  换源时连离屏画布一起释放，避免解码新帧时叠着旧大图*/
	invalidateGifCache(gifCache.sourceId !== sourceId);
	if (!buffer) {
		/*主线程已确认过同源缓存才会省略缓冲；缓存被空闲清理或换源后回传 miss 让主线程带字节重试*/
		const error = pluginError("GIF 解码缓存未命中");
		error.cacheMiss = true;
		throw error;
	}
	const lib = getGifLib();
	/*共享解码在字节层完成上限校验、读帧与截断补救重解*/
	const decoded = lib.decodeGifSafe(new Uint8Array(buffer), limits, gifDecodeError(limits));
	const meta = decoded.meta,
		frames = decoded.frames;
	/*换源时上方的缓存清理已提前完成，这里只登记新解码结果；decodeFrames 已统一给出 data/width/height/delay*/
	gifCache.sourceId = sourceId;
	gifCache.meta = meta;
	gifCache.frames = frames;
	return { meta: meta, frames: frames };
}

/*离屏画布上下文统一开启高频读写与高质量插值，缩放/读回/位图编码共用同一配置*/
function gifContext(canvas) {
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	return ctx;
}
/*离屏画布缓存：raw→画布与逐帧缩放共用同一套「尺寸变化重建上下文」规则*/
const gifScratch = { canvas: null, ctx: null };
const gifScale = { canvas: null, ctx: null };
function gifCanvasCache(cache, width, height) {
	if (!cache.canvas) {
		cache.canvas = new OffscreenCanvasCtor(width, height);
	} else if (cache.canvas.width !== width || cache.canvas.height !== height) {
		cache.canvas.width = width;
		cache.canvas.height = height;
		cache.ctx = null;
	}
	if (!cache.ctx) cache.ctx = gifContext(cache.canvas);
	return cache;
}

/*离屏画布归零释放底层像素缓冲，下次使用时按新尺寸自然重建*/
function releaseCanvas(canvas) {
	if (canvas) {
		canvas.width = 0;
		canvas.height = 0;
	}
}
function resetGifCanvas(cache) {
	releaseCanvas(cache.canvas);
	cache.canvas = null;
	cache.ctx = null;
}
/*GIF 管线共用的两块离屏画布统一归零释放：换源/清理与保存结束走同一入口*/
function resetGifCanvases() {
	resetGifCanvas(gifScratch);
	resetGifCanvas(gifScale);
}
/*特效结果用过的画布与像素引用统一收口释放，raw 与 Blob 两条返回路径共用*/
function releaseEffectResult(result) {
	if (!result) return;
	releaseCanvas(result.canvas);
	result.canvas = null;
	result.context = null;
	result.imgData = null;
}

/*统一清空 GIF 解码/编码缓存与画布：换源、主线程通知释放源、GIF 空闲回收共用同一入口*/
function invalidateGifCache(resetCanvases) {
	gifCacheEpoch++;
	gifCache.sourceId = null;
	gifCache.meta = null;
	gifCache.frames = null;
	gifResultCache.clear();
	gifLastFrames = null;
	if (resetCanvases) resetGifCanvases();
}
function clearGifCaches() {
	cancelGifIdle();
	invalidateGifCache(true);
}

function hasGifCache() {
	return !!(gifCache.frames || gifLastFrames || gifResultCache.size);
}

/*预览帧复用：仅同源、同特效且未缩放的最近结果可直接用于保存*/
function gifPreviewFrames(sourceId, effectName) {
	const last = gifLastFrames;
	if (last && last.edge === 0 && last.sourceId === sourceId && last.name === effectName) return last.frames;
	return null;
}

/*写入编码缓存并按上限淘汰最旧项；被淘汰项若正是最近预览帧，同步清掉避免悬空引用*/
function rememberGifResult(cacheKey, entry, lastFrames) {
	gifResultCache.set(cacheKey, entry);
	while (gifResultCache.size > GIF_RESULT_CACHE_MAX) {
		const old = gifResultCache.keys().next().value;
		gifResultCache.delete(old);
		if (gifLastFrames && gifLastFrames.key === old) gifLastFrames = null;
	}
	if (lastFrames) gifLastFrames = lastFrames;
}

function cancelGifIdle() {
	gifIdleTimer = clearTimer(gifIdleTimer);
}

function onGifIdleTimeout() {
	gifIdleTimer = 0;
	clearGifCaches();
	/*Worker 自行空闲清理后主动通知主线程推进缓存代次，避免下一轮先吃一次 cacheMiss 再回传源缓冲*/
	self.postMessage({ type: "gifCacheCleared" });
}
function scheduleGifIdle() {
	gifIdleTimer = setTimer(gifIdleTimer, onGifIdleTimeout, GIF_CACHE_IDLE_MS);
}

/*GIF 任务计数：任务进行中不启动空闲回收，全部结束后按缓存是否仍有内容决定是否计时*/
function beginGifTask() {
	cancelGifIdle();
	gifActiveTasks = gifActiveTasks + 1;
}

function endGifTask() {
	gifActiveTasks = Math.max(0, gifActiveTasks - 1);
	if (gifActiveTasks > 0) return;
	if (!hasGifCache()) {
		cancelGifIdle();
		return;
	}
	scheduleGifIdle();
}

/*复用同一张离屏画布与上下文做 raw→画布转换，避免每帧重复创建/获取*/
function gifCanvasFromRaw(raw) {
	const width = raw.width,
		height = raw.height;
	gifCanvasCache(gifScratch, width, height).ctx.putImageData(new ImageDataCtor(raw.data, width, height), 0, 0);
	return gifScratch.canvas;
}

/*单帧特效：像素全程留在 Worker，不回主线程；复制源像素，避免原地修改污染解码缓存*/
function gifFrameEffect(raw, name) {
	const width = raw.width,
		height = raw.height;
	let AP;
	let data;
	try {
		AP = getPsLib()(width, height, null, true);
		AP.imgData = new ImageDataCtor(new Uint8ClampedArray(raw.data), width, height);
		data = AP.ps(name).imgData.data;
	} finally {
		releaseEffectResult(AP);
	}
	return gifFrame(data, width, height, raw.delay);
}

/*单帧缩放：复用离屏画布与上下文，高质量插值输出新 raw 帧*/
function gifFrameScale(raw, outW, outH) {
	const src = gifCanvasFromRaw(raw),
		ctx = gifCanvasCache(gifScale, outW, outH).ctx;
	ctx.clearRect(0, 0, outW, outH);
	ctx.drawImage(src, 0, 0, raw.width, raw.height, 0, 0, outW, outH);
	return gifFrame(ctx.getImageData(0, 0, outW, outH).data, outW, outH, raw.delay);
}

/*按最大边等比缩放尺寸；不超限时返回原尺寸*/
function gifFitEdge(w, h, edge) {
	if (!(edge > 0) || (w <= edge && h <= edge)) return [w, h];
	const ratio = w / h;
	let outW = edge,
		outH = Math.max(1, Math.round(outW / ratio));
	if (outH > edge) {
		outH = edge;
		outW = Math.max(1, Math.round(outH * ratio));
	}
	return [outW, outH];
}
/*按最大边缩放整组帧；尺寸未变返回 null，供导入缩放与预览缩放共用*/
function gifScaleFrames(frames, w, h, edge) {
	const target = gifFitEdge(w, h, edge);
	if (target[0] === w && target[1] === h) return null;
	const out = new Array(frames.length);
	for (let i = 0; i < frames.length; i++) out[i] = gifFrameScale(frames[i], target[0], target[1]);
	return { frames: out, width: target[0], height: target[1] };
}

/*预览降色级数：按预览色数换算每通道 2~6 级（最多 216 色），0 表示不降色*/
function gifPreviewQuantLevels(previewColors) {
	if (!(previewColors > 0)) return 0;
	return Math.max(GIF_PREVIEW_LEVEL_MIN, Math.min(GIF_PREVIEW_LEVEL_MAX,
		Math.round(Math.cbrt(Math.max(GIF_PREVIEW_MIN_COLORS, Math.min(GIF_MAX_COLORS, previewColors))))));
}
/*统一编码参数：调用方已按目标宽高构造帧，直接交给编码器，不再逐帧复制包装对象*/
function gifEncode(meta, frames, w, h, maxColors) {
	const lib = getGifLib();
	return lib.encode(lib.buildGifEncodeOptions(meta, frames, w, h, maxColors));
}
/*帧对象统一构造：data / width / height / delay 字段只维护这一处*/
function gifFrame(data, width, height, delay) {
	return { data: data, width: width, height: height, delay: delay };
}
function closeBitmap(bitmap) {
	if (bitmap && isFunction(bitmap.close)) bitmap.close();
}
/*位图帧无论成功失败都关闭并断开引用，避免异常时占住原生像素内存*/
function closeFrameBitmap(frame) {
	closeBitmap(frame && frame.bitmap);
	if (frame) frame.bitmap = null;
}

/*保存路径：主线程只把基准帧位图转移过来，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
function handleGifEncodeBitmaps(data) {
	const w = data.width,
		h = data.height,
		bw = data.baseWidth,
		bh = data.baseHeight,
		sourceFrames = data.frames,
		id = data.id;
	let canvas = null;
	try {
		canvas = new OffscreenCanvasCtor(w, h);
		const ctx = gifContext(canvas);
		const frames = new Array(sourceFrames.length);
		for (let i = 0; i < sourceFrames.length; i++) {
			const f = sourceFrames[i];
			let d;
			try {
				ctx.clearRect(0, 0, w, h);
				ctx.drawImage(f.bitmap, 0, 0, bw, bh, 0, 0, w, h);
				d = ctx.getImageData(0, 0, w, h).data;
			} finally {
				closeFrameBitmap(f);
			}
			frames[i] = gifFrame(d, w, h, f.delay);
		}
		/*帧像素已读回，立即释放画布垫片，异步编码期间不再占着一份全尺寸位图缓冲*/
		releaseCanvas(canvas);
		canvas = null;
		return gifEncode({ looped: data.looped, loopCount: data.loopCount }, frames, w, h, data.maxColors).then(function(buf) {
			return { id: id, gif: buf };
		});
	} catch (error) {
		/*建画布或中途某帧异常时，把还没处理到的位图与画布一并释放*/
		for (let i = 0; i < sourceFrames.length; i++) closeFrameBitmap(sourceFrames[i]);
		releaseCanvas(canvas);
		throw error;
	}
}

/*逐帧串行处理：全程留在当前 Worker，避免再建子 Worker 重复加载 Worker 与 effects 依赖*/
function gifEffectSerial(frames, name) {
	const out = new Array(frames.length);
	for (let i = 0; i < frames.length; i++) out[i] = gifFrameEffect(frames[i], name);
	return out;
}

/*预览用的快速降色：按 previewMaxColors 换算每通道 2~6 级（最多 216 色）。
  用 256 项 LUT 代替逐字节 Math.round，并复制新数组再改色：不缩放时 encodeFrames 与
  保存复用帧是同一引用，原地改写会把保存用的全分辨率帧一起降色。
  只用于预览，保存仍走 255 色全质量。*/
let gifQuantLut = null,
	gifQuantLevels = 0;
function gifQuantizeFast(frames, levels) {
	if (gifQuantLevels !== levels) {
		const step = GIF_MAX_COLORS / (levels - 1),
			size = GIF_MAX_COLORS + 1;
		gifQuantLut = new Uint8ClampedArray(size);
		for (let i = 0; i < size; i++) gifQuantLut[i] = Math.round(Math.round(i / step) * step);
		gifQuantLevels = levels;
	}
	const lut = gifQuantLut,
		out = new Array(frames.length);
	for (let i = 0; i < frames.length; i++) {
		const f = frames[i],
			d = new Uint8ClampedArray(f.data);
		for (let k = 0; k < d.length; k += 4) {
			d[k] = lut[d[k]];
			d[k + 1] = lut[d[k + 1]];
			d[k + 2] = lut[d[k + 2]];
		}
		out[i] = gifFrame(d, f.width, f.height, f.delay);
	}
	return out;
}

/*保存：Worker 内直接裁剪 + 逐档缩放 + 编码，主线程不再建 canvas / getImageData / createImageBitmap。
  档位宽高由主线程用既有尺寸算法算好后下发，Worker 不再复制一份尺寸逻辑（避免两处实现漂移）。*/
function handleGifSave(data) {
	const dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames,
		/*裁剪矩形已由主线程换算到原 GIF 像素空间*/
		cropX = Math.max(0, Math.round(data.crop.X || 0)),
		cropY = Math.max(0, Math.round(data.crop.Y || 0)),
		cropW = Math.max(1, Math.round(data.crop.IW || 1)),
		cropH = Math.max(1, Math.round(data.crop.IH || 1)),
		rotation = (Math.round(data.rotation || 0) % 360 + 360) % 360,
		srcW = meta.width,
		srcH = meta.height,
		effectName = data.name || "",
		id = data.id;
	/*保存前先按当前特效名处理整帧（与主线程路径一致：先整帧加特效，再裁剪缩放）；
	  同一源图同一特效刚预览过时直接复用全分辨率结果，既省一轮逐帧特效，也保证保存与预览一致*/
	let work = frames;
	if (effectName) {
		const reusable = gifPreviewFrames(data.sourceId, effectName);
		work = reusable || gifEffectSerial(frames, effectName);
	}
	const encodes = [],
		rotateRad = rotation === 0 ? 0 : (360 - rotation) * Math.PI / 180;
	let pivotX = 0,
		pivotY = 0;
	if (rotation !== 0) {
		/*与主线程 HandleRotation 保持同一套画布变换：按输出宽高分别缩放，旋转中心取原图尺寸*/
		if (rotation === 90) {
			pivotY = srcW;
		} else if (rotation === 180) {
			pivotX = srcW;
			pivotY = srcH;
		} else {
			pivotX = srcH;
		}
	}
	try {
		for (let i = 0; i < data.tiers.length; i++) {
			const tierW = data.tiers[i].width,
				tierH = data.tiers[i].height,
				/*无旋转且输出与裁剪等尺寸时可直接复制像素，不经过离屏画布往返*/
				flat = rotation === 0 && tierW === cropW && tierH === cropH,
				enc = new Array(work.length);
			let ctx = null;
			for (let j = 0; j < work.length; j++) {
				const f = work[j],
					fw = f.width,
					fh = f.height;
				if (flat && cropX + cropW <= fw && cropY + cropH <= fh) {
					/*整帧原尺寸直接复用像素引用，不复制、不建画布*/
					if (cropX === 0 && cropY === 0 && cropW === fw && cropH === fh) {
						enc[j] = f;
						continue;
					}
					const rowBytes = cropW * 4,
						out = new Uint8ClampedArray(rowBytes * cropH),
						stride = fw * 4,
						start = cropY * stride + cropX * 4;
					if (cropW === fw && cropX === 0) {
						out.set(f.data.subarray(start, start + rowBytes * cropH));
					} else {
						for (let row = 0; row < cropH; row++) {
							const from = start + row * stride;
							out.set(f.data.subarray(from, from + rowBytes), row * rowBytes);
						}
					}
					enc[j] = gifFrame(out, tierW, tierH, f.delay);
					continue;
				}
				if (!ctx) {
					ctx = gifCanvasCache(gifScale, tierW, tierH).ctx;
					/*无旋转路径只缩放不旋转，每档进上下文时复位一次，避免逐帧重复设置*/
					if (rotation === 0) ctx.setTransform(1, 0, 0, 1, 0, 0);
				}
				const src = gifCanvasFromRaw(f);
				if (rotation === 0) {
					ctx.clearRect(0, 0, tierW, tierH);
					ctx.drawImage(src, cropX, cropY, cropW, cropH, 0, 0, tierW, tierH);
				} else {
					ctx.setTransform(1, 0, 0, 1, 0, 0);
					ctx.clearRect(0, 0, tierW, tierH);
					ctx.setTransform(tierW / cropW, 0, 0, tierH / cropH, 0, 0);
					ctx.translate(-cropX, -cropY);
					ctx.translate(pivotX, pivotY);
					ctx.rotate(rotateRad);
					ctx.drawImage(src, 0, 0, srcW, srcH, 0, 0, srcW, srcH);
				}
				enc[j] = gifFrame(ctx.getImageData(0, 0, tierW, tierH).data, tierW, tierH, f.delay);
			}
			encodes.push(gifEncode(meta, enc, tierW, tierH, data.maxColors).then(function(buf) {
				return { gif: buf, width: tierW, height: tierH };
			}));
		}
	} catch (error) {
		/*逐帧读取/编码同步抛错时立即归零源帧与缩放画布，不等空闲回收*/
		resetGifCanvases();
		throw error;
	}
	/*所有档位像素已读回，立即释放源帧与缩放画布再等待异步编码完成*/
	resetGifCanvases();
	return Promise.all(encodes).then(function(outputs) {
		return { id: id, outputs: outputs };
	});
}

/*预览 / 导入压缩通用入口：按 sourceId 缓存解码，按参数缓存编码结果*/
function handleGif(data) {
	const dec = gifDecode(data.sourceId, data.buffer, data.limits),
		meta = dec.meta,
		frames = dec.frames;
	let w = meta.width,
		h = meta.height;
	if (data.type === "gifDecode") {
		const decoded = { id: data.id, meta: meta, width: w, height: h };
		/*保存前只问尺寸时跳过整帧回传，避免无谓的结构化克隆*/
		if (!data.metaOnly) decoded.frames = frames;
		return Promise.resolve(decoded);
	}
	const edge = data.scaleMaxEdge || 0;
	/*导入压缩：原图已不超限时直接跳过，保留原文件避免无意义重编码*/
	if (edge > 0 && w <= edge && h <= edge) {
		return Promise.resolve({ id: data.id, skipped: true });
	}
	const effectName = data.name || "",
		previewEdge = data.previewMaxEdge || 0,
		/*预览降色级数/实际编码色数先归一化，既用于缓存 key 也用于编码，避免等价参数重复计算*/
		quantLevels = gifPreviewQuantLevels(data.previewMaxColors || 0),
		effectiveColors = quantLevels > 0 ? quantLevels * quantLevels * quantLevels : getGifLib().normalizeGifColors(data.maxColors),
		/*结果缓存：同一 GIF + 同一特效/缩放/实际色数/预览缩放/降色级数再次请求直接命中*/
		cacheKey = data.sourceId + "|" + effectName + "|" + edge + "|" + effectiveColors + "|" + previewEdge + "|" + quantLevels,
		id = data.id,
		sourceId = data.sourceId,
		wantFrames = !!data.wantFrames;
	const cached = gifResultCache.get(cacheKey);
	if (cached) {
		const hit = {
			id: id,
			cached: true,
			gif: cached.gif.slice(0),
			meta: meta,
			/*缓存命中同样返回实际编码尺寸，不能把源图尺寸当成缩放/预览后的尺寸*/
			width: cached.width,
			height: cached.height
		};
		/*上一次编码的帧就是这个特效且主线程需要时才带回，避免无谓克隆*/
		if (wantFrames && gifLastFrames && gifLastFrames.key === cacheKey) hit.frames = gifLastFrames.frames;
		return Promise.resolve(hit);
	}
	try {
		let work = frames;
		if (edge > 0) {
			const scaled = gifScaleFrames(frames, w, h, edge);
			if (scaled) {
				work = scaled.frames;
				w = scaled.width;
				h = scaled.height;
			}
		}
		/*逐帧特效互相独立，按帧序串行应用*/
		if (effectName) work = gifEffectSerial(work, effectName);
		/*预览只需小图：按 previewMaxEdge 缩放后再编码，LZW 成本随像素量线性下降；
		  全分辨率帧仍通过 wantFrames 返回给主线程，保存时直接复用不重算特效*/
		let encodeFrames = work,
			encodeW = w,
			encodeH = h;
		if (previewEdge > 0) {
			const scaled = gifScaleFrames(work, w, h, previewEdge);
			if (scaled) {
				encodeFrames = scaled.frames;
				encodeW = scaled.width;
				encodeH = scaled.height;
			}
		}
		/*预览可选的降采样/降色：默认不降（previewEdge=0 且 previewColors=0），保证编辑画面清晰度*/
		if (quantLevels > 0) encodeFrames = gifQuantizeFast(encodeFrames, quantLevels);
		const epoch = gifCacheEpoch;
		return gifEncode(meta, encodeFrames, encodeW, encodeH, effectiveColors).then(function(buf) {
			/*编码期间缓存已被清理或换源：结果照常回传，但不得回填旧缓存污染新源数据*/
			if (epoch === gifCacheEpoch) {
				/*只保留主线程明确需要的处理后帧；导入压缩等不带回帧的任务不再额外占住一份全帧像素*/
				rememberGifResult(cacheKey, { gif: buf, width: encodeW, height: encodeH },
					wantFrames ? { key: cacheKey, sourceId: sourceId, name: effectName, edge: edge, frames: work } : null);
			}
			/*缓存保留原件，发送用副本，避免 transfer 把缓存清空*/
			const out = { id: id, gif: buf.slice(0), meta: meta, width: encodeW, height: encodeH };
			if (wantFrames) out.frames = work;
			return out;
		}, function(error) {
			resetGifCanvases();
			throw error;
		});
	} catch (error) {
		/*缩放/特效/同步编码失败时立即释放共享画布，不等 30 秒空闲清理*/
		resetGifCanvases();
		throw error;
	}
}

/*静态图特效：位图进特效引擎，按需返回 raw 像素或编码后的 Blob*/
function processEffect(data) {
	const id = data.id;
	let AP;
	try {
		AP = getPsLib()(data.bitmap);
	} finally {
		/*位图已经绘制到离屏 canvas，及时释放，避免连续切换特效时堆积内存*/
		closeBitmap(data.bitmap);
	}
	let result = AP;
	try {
		result = AP.ps(data.name);
		const width = result.imgData.width,
			height = result.imgData.height;
		let imgData = result.imgData;
		/*GIF 逐帧处理走 raw 模式，直接返回 RGBA，避免每帧再编码 PNG 和解码*/
		if (data.raw) {
			const buffer = imgData.data.buffer;
			/*像素已从画布读出，提前清空并释放整张画布，避免返回前还占着另一份全尺寸像素*/
			imgData = null;
			releaseEffectResult(result);
			return Promise.resolve({
				id: id,
				width: width,
				height: height,
				buffer: buffer
			});
		}
		/*复用实例自带的离屏画布编码，不再额外分配一张全尺寸 OffscreenCanvas，峰值内存约减半*/
		const canvas = result.canvas,
			ctx = result.context;
		/*特效返回的画布可能尚未回写结果像素，统一回写后再编码*/
		ctx.putImageData(imgData, 0, 0);
		/*输出格式不保留 alpha 时，先把透明区域垫到底色上再编码，避免 JPEG 把透明压成黑色*/
		if (data.background) {
			ctx.save();
			ctx.globalCompositeOperation = "destination-over";
			ctx.fillStyle = data.background;
			ctx.fillRect(0, 0, width, height);
			ctx.restore();
		}
		/*像素已进画布，提前释放整图 ImageData，异步编码期间不再多占一份 RGBA*/
		result.imgData = null;
		imgData = null;
		return canvas.convertToBlob({
			type: data.type || MIME_JPEG,
			quality: Number.isFinite(data.quality) ? data.quality : DEFAULT_IMAGE_QUALITY
		}).then(function(blob) {
			/*编码完成即释放画布底层像素；闭包不把整条消息（位图/背景等）留到异步编码结束*/
			releaseEffectResult(result);
			return {
				id: id,
				blob: blob,
				width: width,
				height: height
			};
		}, function(error) {
			releaseEffectResult(result);
			throw error;
		});
	} catch (error) {
		/*特效执行或同步画布操作抛错时立即归零画布与像素引用，避免异常任务残留大图*/
		releaseEffectResult(result);
		throw error;
	}
}

/*--------------------------HEIC 解码：按需加载同一份 shearphoto-heic.js--------------------------*/
/*HEIC 解码模块首次任务才 importScripts，成功缓存函数引用；加载失败不缓存坏状态，下一条消息可重试*/
let heicConvert = null,
	heicPreloadError = null;
function loadHeicDecoder(url) {
	if (heicConvert) return heicConvert;
	importScripts(url || ("shearphoto-heic.js" + pluginQuery));
	const convert = self.shearphotos.heic2any;
	if (!isFunction(convert)) throw new Error("shearphoto-heic.js 未加载");
	heicConvert = convert;
	return heicConvert;
}
/*主线程在读取 HEIC 文件字节期间先发预热消息：Worker 提前下载并执行解码模块，与文件读取和 Worker 启动并行；
  预热失败只记录首个错误，随后解码消息直接按加载失败回包，预加载失败也不触发 Worker 全局 error 事件*/
function preloadHeicDecoder(url) {
	if (!hasWorkerCanvas) return;
	heicPreloadError = null;
	try {
		loadHeicDecoder(url);
	} catch (error) {
		heicPreloadError = error;
	}
}
function handleHeic(data) {
	const id = data.id;
	if (!hasWorkerCanvas) return Promise.reject(new Error("ERR_CANVAS HEIC worker canvas unavailable"));
	const buffer = data.buffer,
		preloadError = heicPreloadError;
	heicPreloadError = null;
	let convert;
	try {
		if (preloadError) throw preloadError;
		convert = loadHeicDecoder(data.heicUrl);
	} catch (error) {
		return Promise.reject(new Error("ERR_HEIC_LOAD:" + errorMessage(error, "unknown")));
	}
	return Promise.resolve().then(function() {
		/*直接传 ArrayBuffer，解码模块内部不再创建 HEIC 输入 Blob；同步抛错与 Promise 拒绝都落到统一失败出口*/
		return convert({ buffer: buffer, toType: MIME_PNG, quality: 1 });
	}).then(function(result) {
		if (!result) throw new Error("HEIC 转换失败");
		return { id: id, blob: result };
	});
}

/*消息类型 → 处理函数映射：新增 GIF 任务只需加一项，避免消息入口堆叠分支*/
const GIF_HANDLERS = Object.assign(Object.create(null), {
	gifDecode: handleGif,
	gif: handleGif,
	gifSave: handleGifSave,
	gifEncodeBitmaps: handleGifEncodeBitmaps
});
/*结果回包：编码缓冲转移所有权；帧像素不转移，保留 Worker 侧解码缓存供下次切换复用*/
function deliverResult(result) {
	let transfer = [];
	if (result.outputs) {
		transfer = result.outputs.map(function(item) { return item.gif; });
	} else if (result.gif) {
		transfer = [result.gif];
	} else if (result.buffer) {
		transfer = [result.buffer];
	}
	self.postMessage(result, transfer);
}
/*GIF 任务统一计数包装：用 Promise.resolve 兜底非 Promise 返回值，handler 抛错/返回异常也不会让任务计数泄漏*/
function runGifTask(handler, data) {
	beginGifTask();
	let task;
	try {
		task = handler(data);
	} catch (error) {
		endGifTask();
		throw error;
	}
	return Promise.resolve(task).then(function(result) {
		endGifTask();
		return result;
	}, function(error) {
		endGifTask();
		throw error;
	});
}
/*错误回包只依赖基础字段，单独收口便于同步异常与 Promise 异常共用*/
function postFailure(id, error) {
	const payload = {
		id: id,
		error: errorMessage(error, String(error)),
		limit: !!(error && error.limit)
	};
	if (error && error.cacheMiss) payload.cacheMiss = true;
	if (error && error.langKey) {
		payload.langKey = error.langKey;
		if (error.langArgs) payload.langArgs = error.langArgs;
	}
	self.postMessage(payload);
}
/*任务结算：结果回包与失败回包统一收口，并捕获 postMessage 克隆/转移失败；闭包只带 id 不捕获整条消息*/
function settleTask(id, task) {
	Promise.resolve(task).then(function(result) {
		try {
			deliverResult(result);
		} catch (error) {
			postFailure(id, error);
		}
	}, function(error) {
		postFailure(id, error);
	});
}
/*消息入口：统一走 Promise 结果通道*/
self.addEventListener("message", function(event) {
	const data = event.data;
	if (!data) return;
	/*主线程创建 Worker 后先下发已解析的依赖地址（仅登记，不下载；首次用到对应能力才 importScripts）*/
	if (data.type === "pluginResources") {
		workerResources = data.resources || null;
		return;
	}
	/*主线程释放 GIF 源或换图时通知清理 Worker 内帧/编码/画布缓存；不建 Worker、不重载插件*/
	if (data.type === "gifCacheClear") {
		clearGifCaches();
		return;
	}
	/*HEIC 一次性 Worker 的预热消息：主线程读取文件字节期间提前加载解码模块，解码消息随后复用缓存*/
	if (data.type === "heicPreload") {
		preloadHeicDecoder(data.heicUrl);
		return;
	}
	const id = data.id;
	/*HEIC 任务走显式消息类型*/
	if (data.type === "heicDecode") {
		settleTask(id, handleHeic(data));
		return;
	}
	try {
		const handler = GIF_HANDLERS[data.type];
		const task = handler ? runGifTask(handler, data) : processEffect(data);
		settleTask(id, task);
	} catch (error) {
		postFailure(id, error);
	}
});
}
