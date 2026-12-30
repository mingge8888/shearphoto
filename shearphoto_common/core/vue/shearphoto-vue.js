/*
 * shearphoto Vue 3 插件适配层（浏览器 ESM 版）
 * 原生页面继续使用 <script src="shearphoto.js">，Vue 项目使用：
 *   import shearphotoplugin from './shearphoto_common/core/vue/shearphoto-vue.js'
 *   app.use(shearphotoplugin)
 *   <shearphoto :options="{ ... }" @complete="onComplete" />
 */
import * as Vue from "vue";
import Core from "../shearphoto.esm.js";
import { createShearphotoAdapter } from "./shearphoto-vue-adapter.js";

/*ESM 核心不挂全局：适配层补挂 window.shearphoto，供运行时模块与插件共享*/
window.shearphoto = Core;

const adapter = createShearphotoAdapter(Core, Vue);

/*公开导出统一由公共工厂返回，入口只负责浏览器 ESM 核心挂载*/
export const { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs, shearphoto } = adapter;
export default adapter.plugin;
