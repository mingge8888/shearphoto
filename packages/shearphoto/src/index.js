/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件在组件挂载后才动态加载，避免 SSR 环境访问 window 报错。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
/*核心与样式只有一份源码：shearphoto_common，包内不再保留副本*/
import "../../../shearphoto_common/static/css/shearphoto.css";

/*当前已挂载的核心：SSR 环境没有 window 时返回 null*/
function installedCore() {
	return typeof window !== "undefined" ? window.shearphoto : null;
}

/*核心只加载一次：多个组件挂载复用同一个 Promise；失败后清缓存允许下次重试*/
var coreLoading = null;
function loadCore() {
	if (!coreLoading) {
		coreLoading = import("../../../shearphoto_common/core/shearphoto.js").then(function() {
			var Core = installedCore();
			if (!Core) throw new Error("shearphoto: 核心文件加载失败");
			installPluginLoader(Core);
			return Core;
		}).catch(function(error) {
			coreLoading = null;
			throw error;
		});
	}
	return coreLoading;
}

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

/*确保特效能力就绪：支持 Worker 时核心直接完成，主线程无需下载 effects 脚本；
  只有浏览器不支持 Worker 或 Worker 失败时才按需加载 psLib 兜底*/
export function loadEffects() {
	var Core = installedCore();
	return Core ? Core.loadEffects() : Promise.reject(new Error("shearphoto: 核心文件未就绪"));
}

/*语言包注册：组件挂载前就可以调用；核心还没加载时先排队，核心就绪后、init 之前统一写入*/
var pendingLanguages = [];

export function addLang(code, dict) {
	var Core = installedCore();
	if (Core) Core.addLang(code, dict);
	else pendingLanguages.push([code, dict]);
	return dict;
}

function applyLanguages(Core) {
	if (!pendingLanguages.length) return;
	var list = pendingLanguages;
	pendingLanguages = [];
	for (var i = 0; i < list.length; i++) {
		Core.addLang(list[i][0], list[i][1]);
	}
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
			disposed = false,
			emit = context.emit;

		onMounted(function() {
			loadCore().then(function(Core) {
				if (disposed || !mount.value) return;
				/*先把静态导入的语言包写入核心，init 的 lang 参数才能直接生效*/
				applyLanguages(Core);
				var photo = new Core();
				photo.init(Object.assign({}, props.options, { container: mount.value }));
				/*保留核心自带的完成界面，同时向 Vue 抛出 complete 事件*/
				photo.on("complete", function(serverdata) {
					emit("complete", serverdata);
				});
				instance.value = photo;
				emit("ready", photo);
			}).catch(function(error) {
				emit("error", error);
			});
		});

		onBeforeUnmount(function() {
			disposed = true;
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
