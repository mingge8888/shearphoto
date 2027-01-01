/*
 * shearphoto npm 包共享核心运行时
 * Vue 与 React 入口都通过这里加载核心并注册同一套插件加载器，避免两份入口各维护一份插件地址映射
 */
import "../../../shearphoto_common/core/shearphoto.js";

/*静态导入后核心已经挂载到 window，直接复用同一实例*/
export const Core = window.shearphoto;

/*核心静态接口直通：npm 的 Vue / React 入口共用这一份绑定和 addLang 包装*/
export const loadEffects = Core.loadEffects;
export const loadUA = Core.loadUA;
export const deviceInfo = Core.deviceInfo;
export const isTouch = Core.isTouch;
export const isMobile = Core.isMobile;
export const isIPad = Core.isIPad;
export function addLang(code, dict) {
	Core.addLang(code, dict);
	return dict;
}
export const loadLang = Core.loadLang;
export const langs = Core.langs;

/*运行时依赖与 Worker 都以真实文件发布：源码相对路径供 dev 读取仓库插件目录，
  包构建时由 vite.config.js 统一改写为 dist 内相对路径；打包器消费包产物时再把这些真实文件按 hash 输出。
  no-inline 防止小文件（尤其 Worker）被内联成 data URL，无论消费者 assetsInlineLimit 如何都保持真实文件地址；
  effects / gif / heic 同时供主线程兜底和 Worker 内按需 importScripts，两边统一使用同一份地址*/
const pluginUrls = {
	effects: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-effects.js?no-inline", import.meta.url).href,
	gif: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js?no-inline", import.meta.url).href,
	heic: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic.js?no-inline", import.meta.url).href,
	effectWorker: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-worker.js?no-inline", import.meta.url).href
};

/*经典脚本直接复用核心 loadScript：统一超时、去重、失败清理和同 id 重载逻辑*/
function loadClassicPlugin(name) {
	const id = "shearphoto-plugin-" + name;
	return Core.loadScript(pluginUrls[name], { key: id, id: id });
}

/*两个框架入口共用的插件加载器：核心加载后立即注册，GIF / 特效 / HEIC 固定资源走 loadScript，语言包与 UA 插件走动态 import，
  Worker 与 Worker 内依赖都只给地址；支持 Worker 时核心不会调用 script 加载主线程插件，不支持时也不会创建 Worker*/
Core.setPluginLoader({
	script: function (name) {
		switch (name) {
			case "effects":
			case "gif":
			case "heic":
				return loadClassicPlugin(name);
			case "ua":
				return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-ua.js");
			default:
				return Promise.reject(new Error("未知插件：" + name));
		}
	},
	lang: function (code) {
		return import(`../../../shearphoto_common/core/shearphoto-plugin/lang/${code}.mjs`);
	},
	resource: function (name) {
		return Object.prototype.hasOwnProperty.call(pluginUrls, name) ? pluginUrls[name] : "";
	},
	worker: function () {
		return pluginUrls.effectWorker;
	}
});
