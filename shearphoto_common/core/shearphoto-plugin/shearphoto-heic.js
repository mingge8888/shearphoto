/*
 * shearphoto HEIC 主线程引擎：仅在 Worker 不可用或失败兜底时加载；
 * 解码库由 shearphoto-heic-worker.js 提供。
 */
/*--------------------------HEIC 引擎（页面侧编排）开始-------------------------------------------------------------------------------
 * 核心只调用这里的接口：把 HEIC / HEIF 解成 PNG，并统一结果与错误口径。
 * 解码器本体由 shearphoto-heic-worker.js 里的 heic2any 提供；本段只做调用、结果归一和错误兜底。
 * 页面登记只在 window 下执行，加载期不碰 document。
 */
(function(global) {
	"use strict";
	let HOST = null;

	/*核心注入的原语：引擎不读核心作用域*/
	function host() {
		if (!HOST) throw new Error("HEIC 引擎缺少宿主注入");
		return HOST;
	}

	function decoder() {
		const namespace = global.shearphotos || global.shearphoto;
		return namespace && typeof namespace.heic2any === "function" ? namespace.heic2any : null;
	}

	/*HEIC / HEIF → PNG Blob：多图 HEIC 取第一张，空结果按转换失败处理*/
	function decode(blob) {
		return new Promise(function(resolve, reject) {
			const t = host().t;
			const heic2any = decoder();
			if (typeof heic2any !== "function") {
				reject(new Error(t("error.heic.decoderBroken")));
				return;
			}
			let task;
			try {
				task = heic2any({
					blob: blob,
					toType: "image/png",
					quality: 1
				});
			} catch (error) {
				reject(error);
				return;
			}
			if (!task || typeof task.then !== "function") {
				reject(new Error(t("error.heic.decoderBroken")));
				return;
			}
			task.then(function(result) {
				/*多帧 HEIC 会返回数组，编辑器只需要首帧*/
				if (Array.isArray(result)) result = result[0];
				if (!result) {
					reject(new Error(t("error.heic.convert")));
					return;
				}
				resolve(result);
			}, function(error) {
				reject(error || new Error(t("error.heic.convert")));
			});
		});
	}

	function attach(injected) {
		HOST = injected;
	}

	function available() {
		return typeof decoder() === "function";
	}

	/*交接：登记到 shearphoto 命名空间，由核心加载解码器后取回。
	  这里不用事件：解码器已被另一个核心加载时本文件不会再执行，事件无法补发；
	  命名空间登记能保证第二个核心零请求取回同一个引擎。*/
	if (typeof window !== "undefined" && typeof importScripts !== "function") {
		const namespace = window.shearphotos || (window.shearphotos = {});
		namespace.heicEngine = {
			attach: attach,
			available: available,
			decode: decode
		};
	}
})(typeof self !== "undefined" ? self : this);
/*--------------------------HEIC 引擎（页面侧编排）结束-------------------------------------------------------------------------------*/
