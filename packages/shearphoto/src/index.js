/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件随适配层静态导入，会被打进引用方入口 chunk（与 Vue 相同）；不再具备 SSR 延迟加载保护。
 * 公共组件逻辑放在 shearphoto_common/core/vue/shearphoto-vue-adapter.js，构建时一起打进 dist。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import * as Vue from "vue";
import "../../../shearphoto_common/core/shearphoto.js";
import { createShearphotoAdapter } from "../../../shearphoto_common/core/vue/shearphoto-vue-adapter.js";

/*静态导入后核心已经挂载到 window，直接复用同一实例*/
const Core = window.shearphoto;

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

/*装上插件加载器：GIF / 特效 / HEIC 固定资源走核心 loadScript，语言包与 UA 插件走动态 import，
  Worker 与 Worker 内依赖都只给地址；支持 Worker 时核心不会调用 script 加载主线程插件，不支持时也不会创建 Worker*/
Core.setPluginLoader({
	script: function(name) {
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
	lang: function(code) {
		return import(`../../../shearphoto_common/core/shearphoto-plugin/lang/${code}.mjs`);
	},
	resource: function(name) {
		return Object.prototype.hasOwnProperty.call(pluginUrls, name) ? pluginUrls[name] : "";
	},
	worker: function() {
		return pluginUrls.effectWorker;
	}
});

const adapter = createShearphotoAdapter(Core, Vue);

/*公开导出统一由公共工厂返回，入口只负责 npm 包核心导入与插件加载器配置*/
export const { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs, shearphoto } = adapter;
export default adapter.plugin;
