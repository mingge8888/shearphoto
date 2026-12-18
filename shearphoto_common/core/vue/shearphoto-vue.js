/*
 * shearphoto Vue 3 插件适配层
 * 原生页面继续使用 <script src="shearphoto.js">，Vue 项目使用：
 *   import shearphotoplugin from './shearphoto_common/core/vue/shearphoto-vue.js'
 *   app.use(shearphotoplugin)
 *   <shearphoto :options="{ ... }" @complete="onComplete" />
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import Core from "../shearphoto.esm.js";

/*ESM 核心不挂全局：适配层补挂 window.shearphoto，供运行时模块与插件共享*/
window.shearphoto = Core;

export var shearphoto = defineComponent({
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
		var mount = ref(null),
			instance = shallowRef(null),
			emit = context.emit;
		onMounted(function () {
			if (!mount.value) return;
			if (!Core) {
				emit("error", new Error("shearphoto: 核心文件未加载"));
				return;
			}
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
			/*保留插件内置结果界面，同时向 Vue 抛出 complete 事件*/
			photo.on("complete", function (serverdata) {
				emit("complete", serverdata);
			});
			instance.value = photo;
			emit("ready", photo);
		});
		onBeforeUnmount(function () {
			if (instance.value) {
				try {
					instance.value.destroy();
				} catch (e) {}
				instance.value = null;
			}
		});
		context.expose({
			get instance() {
				return instance.value;
			},
			save: function (postData, uploadUrl) {
				instance.value && instance.value.SendServer(postData, uploadUrl);
			},
			rotate: function (direction) {
				instance.value && instance.value.Rotate(direction);
			},
			again: function () {
				instance.value && instance.value.again();
			},
			setProportional: function (value) {
				instance.value && instance.value.SetProportional(value);
			},
			load: function (url, callback) {
				return instance.value ? instance.value.run(url, callback) : false;
			},
			loadFile: function (file, callback) {
				return instance.value ? instance.value.loadFile(file, callback) : false;
			},
			importAlbum: function (album, options) {
				return instance.value ? instance.value.ImportAlbum(album, options) : false;
			},
			setLang: function (code) {
				if (!instance.value) return Promise.reject(new Error("shearphoto 实例未就绪"));
				return instance.value.setLang(code);
			},
			zoom: function (factor) {
				return instance.value ? instance.value.Zoom(factor) : false;
			},
			applyEffect: function (name) {
				return instance.value ? instance.value.ApplyEffect(name) : false;
			},
			showTip: function (text, options) {
				return instance.value ? instance.value.showTip(text, options) : false;
			},
			hideTip: function () {
				return instance.value ? instance.value.hideTip() : false;
			}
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
