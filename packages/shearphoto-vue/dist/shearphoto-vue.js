import { defineComponent as e, h as t, onBeforeUnmount as n, onMounted as r, ref as i, shallowRef as a } from "vue";
// src/index.js
function o() {
	return import("./chunks/ShearPhoto-SiSlgkNt.js");
}
function s() {
	var e = window.ShearPhoto;
	return e && e.psLib ? Promise.resolve(e) : import("./chunks/alloyimage-g5niIzKe.js").then(function() {
		var e = window.ShearPhoto;
		if (!e || !e.psLib) throw Error("ShearPhoto 效果引擎加载失败");
		return e;
	});
}
var c = e({
	name: "ShearPhoto",
	props: { options: {
		type: Object,
		default: function() {
			return {};
		}
	} },
	emits: [
		"complete",
		"ready",
		"error"
	],
	setup: function(e, c) {
		var l = i(null), u = a(null), d = !1, f = c.emit;
		return r(function() {
			o().then(function() {
				if (!d && l.value) {
					var t = window.ShearPhoto;
					if (!t) throw Error("ShearPhoto: 核心文件加载失败");
					t.loadEffects = s;
					var n = {}, r;
					for (r in e.options) Object.prototype.hasOwnProperty.call(e.options, r) && (n[r] = e.options[r]);
					n.container = l.value;
					var i = new t();
					i.init(n), i.on("complete", function(e) {
						f("complete", e);
					}), u.value = i, f("ready", i);
				}
			}).catch(function(e) {
				f("error", e);
			});
		}), n(function() {
			if (d = !0, u.value) {
				try {
					u.value.destroy();
				} catch {}
				u.value = null;
			}
		}), c.expose({
			get instance() {
				return u.value;
			},
			save: function(e) {
				u.value && u.value.SendPHP(e);
			},
			rotate: function(e) {
				u.value && u.value.Rotate(e);
			},
			again: function() {
				u.value && u.value.again();
			},
			setProportional: function(e) {
				u.value && u.value.SetProportional(e);
			}
		}), function() {
			return t("div", {
				ref: l,
				class: "sp-vue-mount"
			});
		};
	}
}), l = { install: function(e) {
	e.component("ShearPhoto", c);
} };
export { c as ShearPhoto, l as default, s as loadEffects };

//# sourceMappingURL=shearphoto-vue.js.map