/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件随适配层静态导入，会被打进引用方入口 chunk（与 Vue 相同）；不再具备 SSR 延迟加载保护。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import { defineComponent, h, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef } from "vue";
import "../../../shearphoto_common/core/shearphoto.js";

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

/*确保特效能力就绪：支持 Worker 时核心直接完成，主线程无需下载特效模块；
  只有浏览器不支持 Worker 或 Worker 失败时才按需加载主线程像素引擎兜底*/
export const loadEffects = Core.loadEffects;

/*设备判断与 window.shearphoto 静态接口一致；未就绪时触发按需加载并返回 false / null*/
export const loadUA = Core.loadUA;
export const deviceInfo = Core.deviceInfo;
export const isTouch = Core.isTouch;
export const isMobile = Core.isMobile;
export const isIPad = Core.isIPad;

/*语言包注册：核心已随模块加载，直接写入即可*/
export function addLang(code, dict) {
	Core.addLang(code, dict);
	return dict;
}

/*语言包预加载与已注册语言查询：与核心静态接口一致，支持内置语言代码、已注册语言代码及外挂语言包地址*/
export const loadLang = Core.loadLang;
export const langs = Core.langs;

/*统一转发实例方法：未就绪时返回 fallback，避免每个方法重复判空。
  fallback 传函数时按需调用，可用于「未就绪就 reject」这类需要每次求值的兜底*/
function forward(instance, method, fallback) {
	return function() {
		const current = instance.value;
		if (current) return current[method].apply(current, arguments);
		return typeof fallback === "function" ? fallback() : fallback;
	};
}

function rejectNotReady() {
	return Promise.reject(new Error("shearphoto 实例未就绪"));
}

export const shearphoto = defineComponent({
	name: "shearphoto",
	props: {
		options: {
			type: Object,
			default: function() {
				return {};
			}
		}
	},
	emits: ["complete", "ready", "error"],
	setup: function(props, context) {
		const mount = ref(null);
		const instance = shallowRef(null);
		const emit = context.emit;

		onMounted(function() {
			let photo = null;
			try {
				photo = new Core();
				/*先挂到暴露实例上：核心 init 内的 ready 回调能立即通过组件 ref 调用方法；失败时再清掉*/
				instance.value = photo;
				/*模板 ref 在 mounted 前必定已指向根节点，直接作为核心挂载容器*/
				photo.init(Object.assign({}, props.options, { container: mount.value }));
				/*ready 回调内可能销毁实例：销毁后不再注册事件或抛 ready*/
				if (photo._destroyed) {
					instance.value = null;
					return;
				}
				/*保留核心自带的完成界面，同时向 Vue 抛出 complete 事件*/
				photo.on("complete", function(serverdata) {
					emit("complete", serverdata);
				});
				emit("ready", photo);
			} catch (error) {
				instance.value = null;
				if (photo) photo.destroy();
				emit("error", error);
			}
		});

		/*被 keep-alive 停用不会触发卸载：主动关掉仍在运行的摄像头，避免弹窗和媒体流挂到再次激活*/
		onDeactivated(function() {
			const photo = instance.value;
			if (photo) photo.closeCamera();
		});

		onBeforeUnmount(function() {
			const photo = instance.value;
			if (!photo) return;
			instance.value = null;
			photo.destroy();
		});

		context.expose({
			get instance() {
				return instance.value;
			},
			save: forward(instance, "SendServer"),
			rotate: forward(instance, "Rotate"),
			again: forward(instance, "again"),
			setProportional: forward(instance, "SetProportional", false),
			setScope: forward(instance, "setScope", false),
			preview: forward(instance, "preview", false),
			setLang: forward(instance, "setLang", rejectNotReady),
			load: forward(instance, "run", false),
			loadFile: forward(instance, "loadFile", false),
			importAlbum: forward(instance, "ImportAlbum", false),
			zoom: forward(instance, "Zoom", false),
			applyEffect: forward(instance, "ApplyEffect", false),
			showTip: forward(instance, "showTip", false),
			hideTip: forward(instance, "hideTip", false)
		});

		return function() {
			return h("div", { ref: mount, class: "shearphoto-vue-mount" });
		};
	}
});

export default {
	install: function(app) {
		app.component("shearphoto", shearphoto);
	}
};
