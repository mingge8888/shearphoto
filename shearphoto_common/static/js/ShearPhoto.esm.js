/*
 * ShearPhoto 3.0 正式版 - ESM 入口
 *
 * 原生页面继续使用：
 *   <script src="shearphoto_common/static/js/ShearPhoto.js"></script>
 *
 * 模块化项目使用：
 *   import ShearPhoto from "./shearphoto_common/static/js/ShearPhoto.esm.js";
 *
 * 注意：两种入口不要在同一个页面同时加载，避免核心重复执行。
 */
import "./ShearPhoto.js";

var Core = typeof window !== "undefined" ? window.ShearPhoto : null;
if (!Core) {
	throw new Error("ShearPhoto 核心加载失败，请确认 ShearPhoto.js 路径正确");
}

export { Core as ShearPhoto };
export var Camera = Core.Camera;
export var MoveDiv = Core.MoveDiv;
export var MyAjax = Core.MyAjax;
export var JsonString = Core.JsonString;
export var effectWorker = Core.effectWorker;
export var loadEffects = Core.loadEffects;
export default Core;
