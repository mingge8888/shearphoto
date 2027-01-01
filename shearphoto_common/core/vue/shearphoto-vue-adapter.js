/*
 * shearphoto Vue 3 适配层公共实现
 * 只接收入口传入的核心构造函数与 Vue API，不直接导入核心、插件或 vue：
 * 浏览器 ESM 适配层与 npm 包适配层共用组件、挂载/卸载生命周期和 expose 方法表
 */
import { buildExpose, mountCore, unmountCore } from "../shearphoto-adapter.js";

/*创建 Vue 组件与安装插件：Core 与 Vue API 由入口按运行环境传入，公共层不关心核心来源*/
export function createShearphotoAdapter(Core, Vue) {
	const { defineComponent, h, onBeforeUnmount, onDeactivated, onMounted, shallowRef } = Vue;
	const shearphoto = defineComponent({
		name: "shearphoto",
		props: {
			options: {
				type: Object,
				default: () => ({})
			}
		},
		emits: ["complete", "ready", "error"],
		setup: function (props, context) {
			const mount = shallowRef(null);
			const instance = shallowRef(null);
			const emit = context.emit;

			onMounted(function () {
				mountCore(Core, instance, props.options, mount.value, emit);
			});

			/*被 keep-alive 停用不会触发卸载：主动关掉仍在运行的摄像头，避免弹窗和媒体流挂到再次激活*/
			onDeactivated(function () {
				const photo = instance.value;
				if (photo) photo.closeCamera();
			});

			onBeforeUnmount(function () {
				unmountCore(instance);
			});

			context.expose(buildExpose(instance));

			return function () {
				return h("div", { ref: mount, class: "shearphoto-vue-mount" });
			};
		}
	});

	return {
		shearphoto: shearphoto,
		plugin: {
			install: function (app) {
				app.component("shearphoto", shearphoto);
			}
		}
	};
}
