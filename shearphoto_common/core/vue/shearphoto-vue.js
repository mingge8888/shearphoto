/*
 * shearphoto Vue 3 插件适配层
 * 原生页面继续使用 <script src="shearphoto.js">，Vue 项目使用：
 *   import shearphotoplugin from './shearphoto_common/core/vue/shearphoto-vue.js'
 *   app.use(shearphotoplugin)
 *   <shearphoto :options="{ ... }" @complete="onComplete" />
 */
import { defineComponent, h, onBeforeUnmount, onDeactivated, onMounted, ref, shallowRef } from "vue";
import Core from "../shearphoto.esm.js";

/*ESM 核心不挂全局：适配层补挂 window.shearphoto，供运行时模块与插件共享*/
window.shearphoto = Core;

/*确保特效能力就绪：与 npm 包适配层保持一致*/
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

export const shearphoto = defineComponent({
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
			if (!mount.value) return;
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
		return function () {
			return h("div", { ref: mount, class: "shearphoto-vue-mount" });
		};
	}
});

export default {
	install: function (app) {
		app.component("shearphoto", shearphoto);
	}
};
