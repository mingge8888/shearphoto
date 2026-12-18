/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件在组件挂载后才动态加载，避免 SSR 环境访问 window 报错。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
/*核心与样式只有一份源码：shearphoto_common，包内不再保留副本*/
import "../../../shearphoto_common/static/css/shearphoto.css";

/*核心只加载一次：多个组件挂载复用同一个 Promise；失败后清缓存允许下次重试*/
var coreLoading = null;
function loadCore() {
	if (!coreLoading) {
		coreLoading = import("../../../shearphoto_common/core/shearphoto.js").then(function() {
			var Core = window.shearphoto;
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

/*运行时模块交给打包器按需 split：
  gif 这里只放编解码库（主线程 GIF 编排已内置核心），支持 Worker 时由 Worker 源码内联提供，
  只有 Worker 不可用或执行失败需要主线程兜底解码/编码时才会动态加载；
  effects 同理只在主线程兜底特效时加载 psLib*/
var pluginModules = {
	"gif": function() { return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js"); },
	"effects": function() { return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-effects.js"); }
};

/*Worker 脚本以真实文件发布（dist/chunks/shearphoto-plugin/），运行时直接用文件 URL 创建 Worker，
  不创建 Blob；源码路径供 dev 直接读取插件目录，包构建时由 vite.config.js 改写成 dist 内相对路径*/
var WORKER_URLS = {
	gifEffects: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-gif-effects-worker.js", import.meta.url).href,
	heic: new URL(/* @vite-ignore */ "../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic-worker.js", import.meta.url).href
};

/*与核心 effectWorker.supported() 保持一致：只有确实会走 Worker 才返回 Worker 地址，
  主线程兜底时不加载任何 Worker 文件*/
function workerSupported() {
	return !!(typeof Worker !== "undefined" && typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function");
}

function effectWorkerUrl() {
	return workerSupported() ? WORKER_URLS.gifEffects : "";
}

/*HEIC Worker 地址：文件存在但只有首次导入 HEIC 时核心才会创建 Worker*/
function heicWorkerUrl() {
	return WORKER_URLS.heic;
}

/*核心加载后立刻装上：特效 / GIF / HEIC / 语言包都走动态 import，不再拼 URL*/
function installPluginLoader(Core) {
	if (!Core || typeof Core.setPluginLoader !== "function") return;
	Core.setPluginLoader({
		script: function(name) {
			if (name === "heic") return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic.js");
			var load = pluginModules[name];
			return load ? load() : Promise.reject(new Error("未知插件：" + name));
		},
		lang: function(code) {
			return import(`../../../shearphoto_common/core/shearphoto-plugin/lang/${code}.mjs`);
		},
		/*交给核心的 Worker 脚本地址：拿不到可用地址时核心退回主线程，不影响功能*/
		worker: effectWorkerUrl,
		/*HEIC 专用 Worker：核心首次导入 HEIC 时才创建 Worker*/
		heicWorker: heicWorkerUrl
	});
}

/*确保特效能力就绪：支持 Worker 时核心直接完成，主线程无需下载 effects 脚本；
  只有浏览器不支持 Worker 或 Worker 失败时才按需加载 psLib 兜底*/
export function loadEffects() {
	var Core = typeof window !== "undefined" ? window.shearphoto : null;
	if (!Core || typeof Core.loadEffects !== "function") {
		return Promise.reject(new Error("shearphoto: 核心文件未就绪"));
	}
	return Core.loadEffects();
}

/*语言包注册：组件挂载前就可以调用；核心还没加载时先排队，核心就绪后、init 之前统一写入*/
var pendingLanguages = [];

export function addLang(code, dict) {
	var Core = typeof window !== "undefined" ? window.shearphoto : null;
	if (Core && typeof Core.addLang === "function") Core.addLang(code, dict);
	else pendingLanguages.push([code, dict]);
	return dict;
}

function applyLanguages(Core) {
	if (!Core || typeof Core.addLang !== "function") return;
	for (var i = 0; i < pendingLanguages.length; i++) {
		Core.addLang(pendingLanguages[i][0], pendingLanguages[i][1]);
	}
	pendingLanguages = [];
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
				var options = Object.assign({}, props.options, { container: mount.value });
				var photo = new Core();
				photo.init(options);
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
			if (instance.value) {
				try {
					instance.value.destroy();
				} catch (error) {
					/*销毁失败不阻断组件卸载*/
				}
				instance.value = null;
			}
		});

		context.expose({
			get instance() {
				return instance.value;
			},
			save: function(postData, uploadUrl) {
				instance.value && instance.value.SendServer(postData, uploadUrl);
			},
			rotate: function(direction) {
				instance.value && instance.value.Rotate(direction);
			},
			again: function() {
				instance.value && instance.value.again();
			},
			setProportional: function(value) {
				instance.value && instance.value.SetProportional(value);
			},
			setLang: function(code) {
				if (!instance.value) return Promise.reject(new Error("shearphoto 实例未就绪"));
				return instance.value.setLang(code);
			},
			load: function(url, callback) {
				return instance.value ? instance.value.run(url, callback) : false;
			},
			loadFile: function(file, callback) {
				return instance.value ? instance.value.loadFile(file, callback) : false;
			},
			importAlbum: function(album, options) {
				return instance.value ? instance.value.ImportAlbum(album, options) : false;
			},
			zoom: function(factor) {
				return instance.value ? instance.value.Zoom(factor) : false;
			},
			applyEffect: function(name) {
				return instance.value ? instance.value.ApplyEffect(name) : false;
			},
			showTip: function(text, options) {
				return instance.value ? instance.value.showTip(text, options) : false;
			},
			hideTip: function() {
				return instance.value ? instance.value.hideTip() : false;
			}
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
