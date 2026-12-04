import { defineComponent, ref, shallowRef, onMounted, onBeforeUnmount, h } from "vue";
var style = "";
function loadCore() {
  return import("./chunks/ShearPhoto-8028b28b.js");
}
function loadEffects() {
  var Core = window.ShearPhoto;
  if (Core && Core.psLib)
    return Promise.resolve(Core);
  return import("./chunks/alloyimage-9f14a743.js").then(function() {
    var CoreNow = window.ShearPhoto;
    if (!CoreNow || !CoreNow.psLib) {
      throw new Error("ShearPhoto \u6548\u679C\u5F15\u64CE\u52A0\u8F7D\u5931\u8D25");
    }
    return CoreNow;
  });
}
var ShearPhoto = defineComponent({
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
    var mount = ref(null), instance = shallowRef(null), disposed = false, emit = context.emit;
    onMounted(function() {
      loadCore().then(function() {
        if (disposed || !mount.value)
          return;
        var Core = window.ShearPhoto;
        if (!Core)
          throw new Error("ShearPhoto: \u6838\u5FC3\u6587\u4EF6\u52A0\u8F7D\u5931\u8D25");
        Core.loadEffects = loadEffects;
        var options = {}, key;
        for (key in props.options) {
          if (Object.prototype.hasOwnProperty.call(props.options, key)) {
            options[key] = props.options[key];
          }
        }
        options.container = mount.value;
        var photo = new Core();
        photo.init(options);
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
        }
        instance.value = null;
      }
    });
    context.expose({
      get instance() {
        return instance.value;
      },
      save: function(postData) {
        instance.value && instance.value.SendPHP(postData);
      },
      rotate: function(direction) {
        instance.value && instance.value.Rotate(direction);
      },
      again: function() {
        instance.value && instance.value.again();
      },
      setProportional: function(value) {
        instance.value && instance.value.SetProportional(value);
      }
    });
    return function() {
      return h("div", { ref: mount, class: "sp-vue-mount" });
    };
  }
});
var index = {
  install: function(app) {
    app.component("ShearPhoto", ShearPhoto);
  }
};
export { ShearPhoto, index as default, loadEffects };
//# sourceMappingURL=shearphoto-vue.js.map
