/*
 * shearphoto Vue 3 插件适配层（npm 包源码）
 * 核心文件随适配层静态导入，会被打进引用方入口 chunk（与 Vue 相同）；不再具备 SSR 延迟加载保护。
 * 公共组件逻辑放在 shearphoto_common/core/vue/shearphoto-vue-adapter.js 与 shearphoto_common/core/shearphoto-adapter.js，构建时一起打进 dist。
 * 样式：核心运行时自动注入内置样式，用户只 import 组件即可；需要外链样式时再额外
 * import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import * as Vue from "vue";
import { Core } from "./core-runtime.js";
import { createShearphotoAdapter } from "../../../shearphoto_common/core/vue/shearphoto-vue-adapter.js";

const adapter = createShearphotoAdapter(Core, Vue);

/*公开导出：静态接口直接复用核心运行时，组件相关由公共工厂返回*/
export { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "./core-runtime.js";
export const { shearphoto } = adapter;
export default adapter.plugin;
