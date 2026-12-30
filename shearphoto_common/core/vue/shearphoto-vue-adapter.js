/*
 * shearphoto Vue 3 适配层公共实现
 * 只接收入口传入的核心实例与 Vue API，不直接导入核心、插件或 vue：
 * 浏览器 ESM 适配层与 npm 包适配层共用组件、生命周期和 expose 方法表
 */
/*统一转发实例方法：未就绪时返回 fallback，避免每个方法重复判空。
  fallback 传函数时按需调用，可用于「未就绪就 reject」这类需要每次求值的兜底*/
function forward(instance, method, fallback) {
	return function () {
		const current = instance.value;
		if (current) return current[method].apply(current, arguments);
		return typeof fallback === "function" ? fallback() : fallback;
	};
}

function rejectNotReady() {
	return Promise.reject(new Error("shearphoto 实例未就绪"));
}

/*组件暴露给父组件的方法表：[对外方法名, 核心方法名, 未就绪兜底]
  新增转发方法只改这张表，浏览器版和 npm 包版自动同步*/
const EXPOSE_METHODS = [
	["save", "SendServer", undefined],
	["rotate", "Rotate", undefined],
	["again", "again", undefined],
	["setProportional", "SetProportional", false],
	["setScope", "setScope", false],
	["preview", "preview", false],
	["setLang", "setLang", rejectNotReady],
	["load", "run", false],
	["loadFile", "loadFile", false],
	["importAlbum", "ImportAlbum", false],
	["zoom", "Zoom", false],
	["applyEffect", "ApplyEffect", false],
	["showTip", "showTip", false],
	["hideTip", "hideTip", false]
];

function buildExpose(instance) {
	const exposed = {
		get instance() {
			return instance.value;
		}
	};
	for (let i = 0; i < EXPOSE_METHODS.length; i++) {
		const method = EXPOSE_METHODS[i];
		exposed[method[0]] = forward(instance, method[1], method[2]);
	}
	return exposed;
}

/*创建 Vue 组件与安装插件：Core 与 Vue API 由入口按运行环境传入，公共层不关心核心来源*/
export function createShearphotoAdapter(Core, Vue) {
	const { defineComponent, h, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef } = Vue;
	const shearphoto = defineComponent({
		name: "shearphoto",
		props: {
			options: {
				type: Object,
				default: function () {
					return {};
				}
			}
		},
		emits: ["complete", "ready", "error"],
		setup: function (props, context) {
			const mount = ref(null);
			const instance = shallowRef(null);
			const emit = context.emit;

			onMounted(function () {
				let photo = null;
				try {
					photo = new Core();
					/*先挂到暴露实例上：核心 init 内的 ready 回调能立即通过组件 ref 调用方法；失败时再清掉*/
					instance.value = photo;
					photo.init(Object.assign({}, props.options, { container: mount.value }));
					/*ready 回调内可能销毁实例：销毁后不再注册事件或抛 ready*/
					if (photo._destroyed) {
						instance.value = null;
						return;
					}
					/*保留插件内置结果界面，同时向 Vue 抛出 complete 事件*/
					photo.on("complete", function (serverdata) {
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
			onDeactivated(function () {
				const photo = instance.value;
				if (photo) photo.closeCamera();
			});

			onBeforeUnmount(function () {
				const photo = instance.value;
				if (!photo) return;
				instance.value = null;
				photo.destroy();
			});

			context.expose(buildExpose(instance));

			return function () {
				return h("div", { ref: mount, class: "shearphoto-vue-mount" });
			};
		}
	});

	/*核心静态接口直通：浏览器版与 npm 包版共用同一份绑定和 addLang 包装*/
	return {
		shearphoto: shearphoto,
		plugin: {
			install: function (app) {
				app.component("shearphoto", shearphoto);
			}
		},
		loadEffects: Core.loadEffects,
		loadUA: Core.loadUA,
		deviceInfo: Core.deviceInfo,
		isTouch: Core.isTouch,
		isMobile: Core.isMobile,
		isIPad: Core.isIPad,
		addLang: function (code, dict) {
			Core.addLang(code, dict);
			return dict;
		},
		loadLang: Core.loadLang,
		langs: Core.langs
	};
}
