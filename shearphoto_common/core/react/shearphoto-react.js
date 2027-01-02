/*
 * shearphoto React 适配层（浏览器 ESM 版）
 * 原生页面通过 importmap 提供 react，然后使用：
 *   import Shearphoto from './shearphoto_common/core/react/shearphoto-react.js'
 *   <Shearphoto options={{ ... }} onComplete={onComplete} />
 */
import * as React from "react";
import Core, { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "../shearphoto.esm.js";
import { createShearphotoReactAdapter } from "./shearphoto-react-adapter.js";

/*ESM 核心不挂全局：适配层补挂 window.shearphoto，供运行时模块与插件共享*/
window.shearphoto = Core;

const adapter = createShearphotoReactAdapter(Core, React);

/*公开导出：静态接口直接复用 ESM 核心，组件由公共工厂创建*/
export { loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs };
export const { Shearphoto } = adapter;
export default adapter.Shearphoto;
