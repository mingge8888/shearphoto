/*
 * shearphoto Vue 3 插件适配层（浏览器 ESM 版）
 * 原生页面继续使用 <script src="shearphoto.js">，Vue 项目使用：
 *   import shearphotoplugin from './shearphoto_common/core/vue/shearphoto-vue.js'
 *   app.use(shearphotoplugin)
 *   <shearphoto :options="{ ... }" @complete="onComplete" />
 */
import * as Vue from "vue";
import Core, { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "../shearphoto.esm.js";
import { createShearphotoAdapter } from "./shearphoto-vue-adapter.js";

/*ESM 核心不挂全局：适配层补挂 window.shearphoto，供运行时模块与插件共享*/
window.shearphoto = Core;

const adapter = createShearphotoAdapter(Core, Vue);

/*公开导出：静态接口直接复用 ESM 核心，组件与插件由公共工厂创建*/
export { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs };
export const { shearphoto } = adapter;
export default adapter.plugin;
