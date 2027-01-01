/*
 * shearphoto React 适配层（npm 包源码）
 * 核心文件随适配层静态导入，会被打进引用方入口 chunk；与 Vue 入口共用核心和插件加载器。
 * 组件用法：import Shearphoto from "shearphoto/react"；ref 暴露与 Vue 组件一致的方法。
 * 样式：默认由核心运行时自动注入内置样式；需要外链样式时 import "shearphoto/shearphoto.css" 并设 injectCss: false。
 */
import * as React from "react";
import { Core } from "./core-runtime.js";
import { createShearphotoReactAdapter } from "../../../shearphoto_common/core/react/shearphoto-react-adapter.js";

const adapter = createShearphotoReactAdapter(Core, React);

/*公开导出：静态接口直接复用核心运行时，组件相关由公共工厂返回*/
export { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "./core-runtime.js";
export const { Shearphoto } = adapter;
export default adapter.Shearphoto;
