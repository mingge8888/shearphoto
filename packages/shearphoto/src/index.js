/*
 * ShearPhoto Vue 3 插件适配层（npm 包源码）
 * 核心文件在组件挂载后才动态加载，避免 SSR 环境访问 window 报错。
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import "./style.css";

function loadCore() {
	return import("./core/ShearPhoto.js");
}

/*效果引擎按需加载：npm 包内置 alloyimage.js，不依赖页面额外引入*/
export function loadEffects() {
	var Core = window.ShearPhoto;
	if (Core && Core.psLib) return Promise.resolve(Core);
	return import("./core/alloyimage.js").then(function() {
		var CoreNow = window.ShearPhoto;
		if (!CoreNow || !CoreNow.psLib) {
			throw new Error("ShearPhoto 效果引擎加载失败");
		}
		return CoreNow;
	});
}

export var ShearPhoto = defineComponent({
	name: "ShearPhoto",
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
				var Core = window.ShearPhoto;
				if (!Core) throw new Error("ShearPhoto: 核心文件加载失败");
				/*用包内效果引擎替换核心默认的 script 加载方式*/
				Core.loadEffects = loadEffects;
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
			return h("div", { ref: mount, class: "sp-vue-mount" });
		};
	}
});

export default {
	install: function(app) {
		app.component("ShearPhoto", ShearPhoto);
	}
};
