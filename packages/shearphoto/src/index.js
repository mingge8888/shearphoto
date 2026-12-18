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
		coreLoading = import("../../../shearphoto_common/core/shearphoto.js").then(function(mod) {
			installPluginLoader(window.shearphoto);
			return mod;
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

/*HEIC 解码源码约 1.3MB，不预热：首次导入 HEIC 时才按需加载；
  Worker 只加载虚拟模块生成的 heic-worker chunk（解码库 + Worker 消息入口）；
  主线程兜底只导入自包含的 shearphoto-heic.js，两边互不加载对方脚本*/
var heicSource = "";
var heicSourceTask = null;
var heicWorkerUrl = "";
function loadHeicSource() {
	if (heicSource) return Promise.resolve(heicSource);
	if (heicSourceTask) return heicSourceTask;
	heicSourceTask = import("virtual:shearphoto-heic-worker").then(function(mod) {
		heicSource = mod.default || "";
		heicSourceTask = null;
		return heicSource;
	}, function(error) {
		heicSourceTask = null;
		throw error;
	});
	return heicSourceTask;
}

function heicWorkerUrlReady() {
	if (heicWorkerUrl) return Promise.resolve(heicWorkerUrl);
	if (typeof Blob === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return Promise.resolve("");
	return loadHeicSource().then(function(source) {
		if (!source) return "";
		heicWorkerUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
		return heicWorkerUrl;
	}, function() {
		return "";
	});
}

/*主线程兜底：只导入自包含的 shearphoto-heic.js（解码库 + 页面引擎），不碰 Worker 源码*/
function loadHeicScript() {
	return import("../../../shearphoto_common/core/shearphoto-plugin/shearphoto-heic.js");
}

/*Worker 源码单独成 chunk（虚拟模块经 Vite 直接生成进 dist），不占首屏：
  组件挂载后预热，核心取地址时通常已就绪；还没就绪则返回 Promise，核心等待源码就绪后再创建 Worker*/
var workerSource = "";
var workerUrl = "";
var workerTask = null;

/*与核心 effectWorker.supported() 保持一致：只有确实会走 Worker 才预热 Worker 源码，
  主线程兜底时绝不加载 Worker 脚本*/
function workerSupported() {
	return !!(typeof Worker !== "undefined" && typeof createImageBitmap === "function" && typeof OffscreenCanvas !== "undefined" && typeof Blob !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function");
}

function warmWorkerSource() {
	if (workerSource) return Promise.resolve(workerSource);
	if (workerTask) return workerTask;
	workerTask = import("virtual:shearphoto-gif-effects-worker").then(function(mod) {
		workerSource = mod.default;
		return workerSource;
	}, function(error) {
		/*加载失败清掉任务，后续仍可按需重试*/
		workerTask = null;
		throw error;
	});
	return workerTask;
}

function effectWorkerUrl() {
	if (workerUrl) return workerUrl;
	if (!workerSupported()) return "";
	if (!workerSource) {
		/*源码未就绪时返回 Promise，核心 acquire() 会等待，不会误回退主线程*/
		return warmWorkerSource().then(function() {
			return effectWorkerUrl();
		});
	}
	if (typeof Blob === "undefined" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return "";
	/*Blob URL 长期复用：核心空闲释放的是 Worker 实例，不是这个地址*/
	workerUrl = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
	return workerUrl;
}

/*核心加载后立刻装上：特效 / GIF / HEIC / 语言包都走动态 import，不再拼 URL*/
function installPluginLoader(Core) {
	if (!Core || typeof Core.setPluginLoader !== "function") return;
	/*仅 Worker 可用时预热 Worker 源码；主线程路径不下载任何 Worker 文件*/
	if (workerSupported()) warmWorkerSource();
	Core.setPluginLoader({
		script: function(name) {
			if (name === "heic") return loadHeicScript();
			var load = pluginModules[name];
			return load ? load() : Promise.reject(new Error("未知插件：" + name));
		},
		lang: function(code) {
			return import(`../../../shearphoto_common/core/shearphoto-plugin/lang/${code}.mjs`);
		},
		/*交给核心的 Worker 脚本地址：拿不到可用地址时核心退回主线程，不影响功能*/
		worker: effectWorkerUrl,
		/*HEIC 专用 Worker：首次导入 HEIC 时才懒加载源码并生成 Blob 地址*/
		heicWorker: heicWorkerUrlReady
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
			loadCore().then(function() {
				if (disposed || !mount.value) return;
				var Core = window.shearphoto;
				if (!Core) throw new Error("shearphoto: 核心文件加载失败");
				/*先把静态导入的语言包写入核心，init 的 lang 参数才能直接生效*/
				applyLanguages(Core);
				var options = {},
					key;
				for (key in props.options) {
					if (Object.prototype.hasOwnProperty.call(props.options, key)) {
						options[key] = props.options[key];
					}
				}
				options.container = mount.value;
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
