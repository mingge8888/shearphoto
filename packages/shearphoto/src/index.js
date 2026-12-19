/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件随适配层静态导入，会被打进引用方入口 chunk（与 Vue 相同）；不再具备 SSR 延迟加载保护。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
/*核心与样式只有一份源码：shearphoto_common，包内不再保留副本*/
import "../../../shearphoto_common/static/css/shearphoto.css";
import "../../../shearphoto_common/core/shearphoto.js";

/*静态导入后核心已经挂载到 window，直接复用同一实例*/
var Core = window.shearphoto;

/*Worker 脚本以真实文件发布（dist/chunks/shearphoto-plugin/），运行时直接用文件 URL 创建 Worker，
  不创建 Blob；源码路径供 dev 直接读取插件目录，包构建时由 vite.config.js 改写成 dist 内相对路径。
  核心只在支持 Worker 且真正创建 Worker 时才调用，地址解析一次后缓存复用*/
var gifWorkerUrl = "";
var heicWorkerUrl = "";

function effectWorkerUrl() {
	if (!gifWorkerUrl) {
		gifWorkerUrl = new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif-effects-worker.js", import.meta.url).href;
	}
	return gifWorkerUrl;
}

function heicWorkerUrlReady() {
	if (!heicWorkerUrl) {
		heicWorkerUrl = new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic-worker.js", import.meta.url).href;
	}
	return heicWorkerUrl;
}

/*核心加载后立刻装上：主线程兜底脚本 / 语言包走动态 import，Worker 只给地址；
  支持 Worker 时核心不会调用 script 加载主线程插件，不支持时也不会创建 Worker*/
function installPluginLoader(Core) {
	Core.setPluginLoader({
		script: function(name) {
			switch (name) {
				case "gif":
					return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js");
				case "effects":
					return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-effects.js");
				case "heic":
					return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic.js");
				default:
					return Promise.reject(new Error("未知插件：" + name));
			}
		},
		lang: function(code) {
			return import(`../../../shearphoto_common/core/shearphoto-plugin/lang/${code}.mjs`);
		},
		worker: effectWorkerUrl,
		heicWorker: heicWorkerUrlReady
	});
}

installPluginLoader(Core);

/*确保特效能力就绪：支持 Worker 时核心直接完成，主线程无需下载 effects 脚本；
  只有浏览器不支持 Worker 或 Worker 失败时才按需加载 psLib 兜底*/
export function loadEffects() {
	return Core.loadEffects();
}

/*语言包注册：核心已随模块加载，直接写入即可*/
export function addLang(code, dict) {
	Core.addLang(code, dict);
	return dict;
}

export var shearphoto = defineComponent({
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
		var mount = ref(null),
			instance = shallowRef(null),
			emit = context.emit;

		onMounted(function() {
			if (!mount.value) return;
			try {
				var photo = new Core();
				photo.init(Object.assign({}, props.options, { container: mount.value }));
				/*保留核心自带的完成界面，同时向 Vue 抛出 complete 事件*/
				photo.on("complete", function(serverdata) {
					emit("complete", serverdata);
				});
				instance.value = photo;
				emit("ready", photo);
			} catch (error) {
				emit("error", error);
			}
		});

		onBeforeUnmount(function() {
			var photo = instance.value;
			if (!photo) return;
			try {
				photo.destroy();
			} catch (error) {
				/*销毁失败不阻断组件卸载*/
			}
			instance.value = null;
		});

		/*统一转发实例方法：未就绪时返回 fallback，避免每个方法重复判空*/
		function forward(method, fallback) {
			return function() {
				var current = instance.value;
				return current ? current[method].apply(current, arguments) : fallback;
			};
		}

		context.expose({
			get instance() {
				return instance.value;
			},
			save: forward("SendServer"),
			rotate: forward("Rotate"),
			again: forward("again"),
			setProportional: forward("SetProportional"),
			setLang: function(code) {
				var current = instance.value;
				return current ? current.setLang(code) : Promise.reject(new Error("shearphoto 实例未就绪"));
			},
			load: forward("run", false),
			loadFile: forward("loadFile", false),
			importAlbum: forward("ImportAlbum", false),
			zoom: forward("Zoom", false),
			applyEffect: forward("ApplyEffect", false),
			showTip: forward("showTip", false),
			hideTip: forward("hideTip", false)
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
