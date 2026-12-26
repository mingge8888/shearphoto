/*!
 * ========================================================================
 *  shearphoto 3.0.19 正式版
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 shearphoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 *  运行基线 ES2017，浏览器下限见 README「浏览器兼容性」。
 * ========================================================================
 */

/* 拉伸、截图、HTML5 压缩、剪图处理核心 */
/* 使用 IIFE 隔离插件内部变量，避免向用户页面泄漏全局变量 */
(function(window) {
"use strict";
let shearphotouid = 0;
/*存活实例集合：语言切换后特效名长度会变，需要通知每个实例按新文案重算布局*/
const LIVE_INSTANCES = new Set();
/*__shearphoto_esm_base_start__*/
/*核心自身地址：pluginUrl 固定以 shearphoto.js 所在目录为参照（ESM 由 tools/build-esm.mjs 换成 import.meta.url 基准）*/
const CORE_BASE = (function() {
	if (window.document) {
		const script = window.document.currentScript;
		const src = script && isString(script.src) ? script.src.split(/[?#]/)[0] : "";
		if (src) return src.slice(0, src.lastIndexOf("/") + 1);
		if (window.document.baseURI) return window.document.baseURI;
	}
	return "";
})();
/*__shearphoto_esm_base_end__*/
/*运行时依赖版本号：用于 ?v= 查询串缓存失效，改动 shearphoto-effects*.js / shearphoto-gif.js / shearphoto-heic*.js / shearphoto-ua.js 时同步升级*/
const WORKER_VERSION = "3.0.19";
/*插件包与依赖文件名统一写死在这里：全部直接拼在 pluginUrl 参数后面，不做其他路径判断*/
const PLUGIN_FILES = {
	effects: "shearphoto-effects.js",
	gif: "shearphoto-gif.js",
	heic: "shearphoto-heic.js",
	ua: "shearphoto-ua.js",
	effectWorker: "shearphoto-gif-effects-worker.js",
	heicWorker: "shearphoto-heic-worker.js",
	langDir: "lang/"
};
/*依赖版本查询串：插件脚本、Worker 与语言包统一带版本号，升级版本只改 WORKER_VERSION*/
const PLUGIN_VERSION_QUERY = "?v=" + WORKER_VERSION;
/*编辑区最小宽度：特效栏 + 预览占位把截图区压缩到极限时保留的可操作宽度*/
const MIN_SCOPE_WIDTH = 140;
/*预览格之间的间隔：CSS 与排列计算共用同一个值*/
const PREVIEW_GAP = 10;
/*预览区与截图区的左间距：宽度计算与 DOM 内联边距共用*/
const PREVIEW_MARGIN = 8;
/*预览单格宽高上限占容器可用宽度的比例*/
const PREVIEW_MAX_RATIO = 0.3;
/*完成界面图片间距：与 CSS 的 gap 同值，用于算出图片行总宽，判断要不要横向滚动*/
const COMPLETE_GAP = 10;
/*单张图显示长边的上限：用户把 saveImgDimension 设得离谱时（如 25000）先压到这里，
  避免一张图就把界面撑破；各档之间的大小关系仍保留，用户能看出是不同尺寸*/
const COMPLETE_MAX_SIZE = 320;
/*单张图显示尺寸的下限：宽高都不小于这个值，太小的图看不见。
  下限优先于比例：极端上限（如 25000 与 50）下小档位会被抬到下限，
  这时档位之间的比例不再精确，但每张图都看得见*/
const COMPLETE_MIN_SIZE = 10;
/*完成界面图片外发光：4px 模糊 + 1px 扩散 + 1px 白边；列表按它留内边距，顶部阴影不会被裁掉*/
const COMPLETE_SHADOW = 6;
/*完成界面布局：与 CSS 的内边距、卡片位置、紧凑断点一一对应，脚本按这些值算可用区域*/
const COMPLETE_INSET = 5;
const COMPLETE_TOP = 10;
const COMPLETE_CARD_BOTTOM = 30;
/*完成卡片右侧留白：与 CSS 里 right: 30px 同值，JS 改用 left 定位后要保持这个边距*/
const COMPLETE_CARD_RIGHT = 30;
const COMPLETE_CARD_GAP = 12;
const COMPLETE_COMPACT_H = 320;
/*内置选图入口支持的图片扩展名与文件选择器过滤*/
const DEFAULT_UP_TYPES = ["jpg", "jpeg", "jpe", "jfif", "png", "gif", "webp", "avif", "avifs", "jxl", "apng", "bmp", "heic", "heif", "hif", "heics", "heifs"];
/*文件选择器过滤由 DEFAULT_UP_TYPES 统一派生，避免扩展名清单两处维护*/
const IMAGE_ACCEPT = "image/*" + DEFAULT_UP_TYPES.map(function(ext) { return ",." + ext; }).join("");
/*loadFile 校验允许的静态格式 MIME；HEIC / HEIF 由独立分支处理*/
const LOAD_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/jxl", "image/apng", "image/bmp"];
/*常用正则提升为模块级常量，避免每次调用重复创建（行为与原字面量完全一致）*/
const RE_TRIM = /^\s+|\s+$/g;
const RE_EXT = /\.([a-z0-9]+)$/;
const RE_URL_SUFFIX = /[?#]/;
const RE_HEIC_EXT = /\.(heic|heif|hif|heics|heifs)$/i;
const RE_APNG_EXT = /\.apng$/i;
const RE_GIF_EXT = /\.gif$/i;
const RE_HTML_ESCAPE = /[&<>"']/g;
const RE_PERCENT = /%\s*$/;
/*transform 合成用：旋转与平移到已有字符串里就地替换*/
const RE_TRANSFORM_ROTATE = /rotate\((.*?)\)/i;
const RE_TRANSFORM_TRANSLATE = /translate\((.*?)\)/i;
const RE_DATA_MIME = /^data:([^;,]+)/i;
/*1×1 透明 GIF（内联 data URI）：主图与预览格的占位图；不用空 src（会请求当前页、可能显示裂图），也不用额外部署一张图*/
const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
/*默认截框比例：1:1，宽度/高度均为截图区宽度的 35%（百分比随截图区响应式变化）*/
const DEFAULT_PROPORTIONAL = [1, "35%", "35%"];
/*默认编辑区宽度：内容撑开型容器遇到可收缩 flex 兄弟时的保底可用宽度*/
const DEFAULT_SCOPE_WIDTH = 500;
/*保存静态图时特效与基准档裁剪顺序的合法取值*/
const EFFECT_CROP_ORDER_CROP_FIRST = "crop-first";
const EFFECT_CROP_ORDER_EFFECT_FIRST = "effect-first";
/*特效与裁剪顺序归一化：只接受两个合法枚举，其它值回退合法 fallback，fallback 也非法时回退 crop-first*/
function normalizeEffectCropOrder(value, fallback) {
	if (value === EFFECT_CROP_ORDER_CROP_FIRST || value === EFFECT_CROP_ORDER_EFFECT_FIRST) return value;
	return fallback === EFFECT_CROP_ORDER_EFFECT_FIRST ? EFFECT_CROP_ORDER_EFFECT_FIRST : EFFECT_CROP_ORDER_CROP_FIRST;
}
/*MIME 归一：小写、去参数、去首尾空白；统一供格式识别、输出格式和透明度判断复用*/
function normalizeMimeType(value) {
	return isString(value) ? value.toLowerCase().split(";")[0].replace(RE_TRIM, "") : "";
}
/*空操作函数：可复用引用，避免拖动等高频路径每次创建占位回调*/
function noop() {}
/*正则首处匹配替换成字面量：用 exec + slice 代替每次新建 replace 回调，也不解释替换串里的 $ 符号*/
function replaceFirstMatch(text, pattern, value) {
	const match = pattern.exec(text);
	return match ? text.slice(0, match.index) + value + text.slice(match.index + match[0].length) : null;
}
/*类型判断工具：统一收口 typeof / Array.isArray 判断，业务代码只调用 isXxx 方法*/
const objectToString = Object.prototype.toString;
const hasOwn = Object.prototype.hasOwnProperty;
/*排除带 nodeType 的可调用宿主对象*/
function isFunction(value) {
	return typeof value === "function" && typeof value.nodeType !== "number";
}
function isNumber(value) {
	return typeof value === "number";
}
function isString(value) {
	return typeof value === "string";
}
function isBoolean(value) {
	return typeof value === "boolean";
}
function isUndefined(value) {
	return typeof value === "undefined";
}
function isSymbol(value) {
	return typeof value === "symbol";
}
/*直接复用原生 Array.isArray*/
const isArray = Array.isArray;
function isObject(value) {
	return value !== null && typeof value === "object";
}
/*普通对象判断：跨 realm 也成立，收敛散落在各处的 toString 长判断（数组请直接用 Array.isArray）*/
function isPlainObject(value) {
	return objectToString.call(value) === "[object Object]";
}
/*帧调度能力探测只做一次：拖拽、缩放、布局等高频路径直接复用，不在事件里反复判断和查找 window 方法*/
const requestFrame = isFunction(window.requestAnimationFrame) ? window.requestAnimationFrame.bind(window) : false;
const cancelFrame = isFunction(window.cancelAnimationFrame) ? window.cancelAnimationFrame.bind(window) : false;
/*位图解码能力同样只探测一次：特效与 GIF 引用路径复用同一绑定函数*/
const createBitmap = isFunction(window.createImageBitmap) ? window.createImageBitmap.bind(window) : false;
/*--------------------------运行样式开始-------------------------------------------------------------------------------*/
/*源文件是 shearphoto_common/static/css/shearphoto.css，改完执行 npm run css:merge；标记之间由脚本生成，勿手改*/
/*__shearphoto_css_start__*/
const CORE_CSS = "@charset \"UTF-8\";.shearphoto-vue-mount{display:flex;justify-content:center;width:100%}.shearphoto-widget{position:relative;--shearphoto-preview-border: 2px;overflow-anchor:none;touch-action:manipulation;-webkit-text-size-adjust:100%;-moz-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent;-ms-touch-action:manipulation}.shearphoto-widget *{font-family:Helvetica Neue,Helvetica,Arial,sans-serif;border-style:none;font-size:12px;list-style-type:none;margin:0;padding:0;text-decoration:none}.shearphoto-widget a:focus-visible{outline:2px solid #2F8CFF;outline-offset:2px}.shearphoto-loading{width:100px;text-align:center;line-height:130px;color:#999;margin:0 auto;background:url(data:image/gif;base64,R0lGODlhZABCAIMAAExpceDg4ICAgDMzM8zMzP///5mZmWZmZgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQFBAAAACwAAAAAZABCAAAE/7DISau9OOvNu/9gKI5kaZ5oqq5s675wLM90bd94ru987//AoHCIIiAOxJ4AgTAkd0vEYGIQEJ60A5N5GHCxMsN2zLyCWV0v0ylRI8+s6JfiZcNX4nJl+b6vAl5mE0sDgn4pWgIVakeHIAeGFHmCWmOKjh1SFAKKRmMDbpxWmByebIQFjGSRpBZSZp5TnpBMhQV5CK0bak6VUrwFBAF0TLoanmRkbAYDb0ZTxhmqybVblwUBrNETas0E3wTMZNDbF6IGvsMWuOTlFr5b2hJR7e4V8NcYwBgHfbrIHHBZq6AnWi0OAcZVmEWBQD44sTJJMTDs2wRkVwh4qfckADyOFrMiBoun8dMWO2CoBZyTiprCOwFE7ZNWC9YncAQqgTyDMQOyg7fWvBPqSKA2dsA26uMiACWWn0wEqAu6pZ4neQIbndk4zeU1cQVDjvH3RCMbQC7HzFuFwdPDQy4PZKszDxTLCnmMEVU6yGklDHcdGemjZeeEhFKmtomnC2XCtxYYHeDU5ZM9ihvkUOsXyB6HjQbAHpkqzPMulJXkmfbgafUJUK5jy55Nu7bt27hz697Nu7ftCAAh+QQFBAAAACwbAA0ALQApAAAE/xDISasFxJRyu/8XggxbKQRgmoqIsBmips7Xwd4IwdE8uPWqEooyJAFVBMFhgDBcCMcVwkMYHaDRjoD1vB2yHgPz20GQjwXCocQOxEqwFkGXLTB17A0Tl2PzDi4lIoF2CGl8Ilg9hSSHI3qPNiNzLE5ABXEDaixLImtMGhsBTAJoBYg4AWl5G1dRhahvSQJ4PzxiAwOWAGYGc3MUezlZVXyKZU1gaQM9yWAAejMstXmBMzsqkmusMNtwxxPAM8WctVt9kC4UklPNLKob55oEezITTD1unqFwqKoUaQyUOkIv1yZU2CT46RFKmKcezFLEeVRgVLsLmXLpundjwBAPIoIa0QjJkQ+/AAIiStiz7Q0rRy1+jNIVgFysRml0gLNwCt2EPA4R4YynsoO+nRRCOhzQyVCJPSAGfiimSh9OG3jo4UAqYQQVdIUIpYHHRhG1j7yK8iyB9SU3FgMEpIS7B+0HsW5FxeKX8JnCTEnx+q1QYIu3YlIHY/TWypniIHbsSogAACH5BAUEAAAALBoADQAuACkAAAT/EMhJq5Ula2Ku/6AUCIRWGAiShWxIpIOWqkVre8Os03dPobsUwUcEFFKHUuGQKto0AoTgghgMOk5PgTC9RHVZHOiLOATCVF23Yl6FC4GYxiBgIpSjVMDtC+w1TAYmGXZWYE4FUUoFOQcmSkFIiF8lL1UZBDlbMwQEhYiWVTlVnTCbCIKYBwdZR5E6lVKDNT05V2chclu0oIcSJJ1YEgadQ29LOgM2esdkf7MnybhodqnQGaO61xsfxTdA1hoDjiY5JRWZM0Ta2JcZlLwTBso9oVXWo0mhexaqN/ZCMgAJwoeChhtfrCQ5KKbbhDUutgSjV4HiDIh2ZjyblbAdghace2jZqRDPQ6pRLQacGyYglRZhAEKesLESgwmYHwTYYohm1Ct3mHh6MAbCkgGcM9gRSiHgWkZWXu5gQjKVRjkWPqtc8GMi4NJBGSds5HVAQMuU7BZhMksUAFQK5Ap2U7ttziuKaD5kSGpIa14Qp/D5/avlBbschEM0nXUhAgAh+QQFBAAAACwaAA0ALgApAAAE/xDISau1Bplyu/9SIYoBggwcqIIBQYzZma40Zg7CYJpE7VcmT+D3I9wCI8HOdCDSDprOaej8iJoe1KxqEREGnsOI2ylgPS8yxftSBtdQxJlYyLxIMoJgD57odj1OBUpaBTqFMEsDfwhVgyYCBSUyJAJIOxsFBAYCjkY3f1pxIjcjIj8nmXFLoEwiOgZcj28fJiObZK8WLpudE2JjapJ9AFRCpmrFK26KVbxfqJSmpgNpu0tE1dPTUMBddVXAXnIjk1oXMNmmnygBbudlxj44I4ysG+4CsRQBcYjbImLs0JLBw445nwDRWETPzI0DBlwwm5Ii4UCA6dYEdDUt4Z0J1HhqbHCz8BTIWxXuSKqA4ssSXx62VFjFqqaJTAb+7MsSqII5e6wOuEQgc6eUExag4LQpjhM1cgAF8ki5DtIraduI8XSB7pYtPEQB2kMTrFYmL+JMrUrqDGPWARGH1tSarAwjHH/k1a1wNewVBD338nWYVpPgmAVBRAAAIfkEBQQAAAAsGgAMAC4AKgAABP8QyEmrrSHczXtHSFF4ZFkRoDGarCW+AnisbQ28BUENASEIBhsJhRgMQMgk4iAkHZE6y0DU7ASOlwPoVfUcaZRZ17MCj02iAQcR7BJw8Cf7JUcImjk77jDVKv8geEQvKFMgAwcCahMBXIIyIodwaSk4NUuESEaQIgYCnSBRNgV+Bm0XBAZIL4F4BYCwIJ8iqV05FQYEuqcARWcUpBNvk34IolU9u6uTL6qYjkJ/dyVGRsM4BDxmEyJX0ZWTRyodnTZ6zERTQ7LMkxaqA8POU92m709MJvSRMnVLT+okEEHAotgMEcViGaOB5ducAosA6LJwkFuzEjEOGZmhwcO4M9d6CnjjkI/DQBmNaO3YBkAFswCHeEmAqfAPqCTHLiDhlXEiB3y0+IRqZ+ZYqkx/tGULYSMXFWAwhr46RwuOs44boF2IcbBAjFnt5oXEaiJbHLCTcuqcVgJOynZ+/P35JUXAmwAGIh7QJY4uB1JbcGTwmxUeHMJ/YaqlEAEAIfkEBQQAAAAsGwAMAC0AKgAABP8QyEmrpaXczfs1A6F5ZEkNCBKMZsuhyLAWx3C4uHQgVIocrNwmkzH4jrGMkBMYODuC4NLi26AM007TF8gKjZwY1rvZjamIM65gEBHfRoS7IEAShJnUm56BIeVESwUBKXModH8pAks/RAQpQAUwkjFuOzF4KCEBlzEwA4NzgykDeHGJPlEFBAKqbD+Cfqhpn28EXZkUdxuFUwROwBNSVGo5NFUkN2QAGYvGe28HkR0Zuy7AAwZ7hcMW1i5ctpC2zhOctdB7j5Da6j4iv0kTspg46yHriUATNUgtrvRQrRBGpNQ1N+s8dGvRaRwbDnHKVUDhoZMTbpfSIfoh4BvFCt9xKEQiQghWBx/K6jhpOOuNAD8SOewDcMvRrHcZWLpylyaQBHF/BnTUROTlRw8DN6gkoqggAmh1nk6pM4PSTlE+AVRVIkGOlq1GsKbzY7BCvX8a4dyUhiKkF0rZehyoemvZiXY5ub2xy2FVCr4m+pS1EAEAIfkEBQQAAAAsGgANAC4AKQAABP8QyEmrlaToy7u/BIJkWjAgxqeu4kgQ51isNBe3bTDX/HTgrcGup9JoQqgARUikEQQxwuUgbXqQrSGllbJyfoiPaOD1GMi2gUFLLATWRiNScDwJjeXCjxQv3HBdTQdwGiJ0dRlAQVZ+CAdHY5AIAVgZBi2MYFQHEwaXCEKXBzqSVT0FWIoth3xGAQJeSkWoL309AmOBH2CgXho3E6R9n4t5JjimHY5lE78ihH1GOdFuhzUFkdRxYNBGuI9xBskYUGg8A+i6uDLOdBQBOE2r3mMvMWsVAQfmPQMCrcSA6Kjgqsa6NTDQEeClKIMKXR5IneAgAAy/Cj9WrHNk5MahOFiG0KnxIYJCK3o47jS6aGHMBCQDGOK7gE4EuBPd5MwbUqtAQFUc3RAgJWKcBWvNdAJtcRLKM21svhi6eM/VH5V9YKnAKQnOD5UJa7LrU+wLtKJG9mmLEkeWhGUd+pyA2icVqBtijXLoSbfEUmjMLvgcI3bshsAEvynVi5iCAXAdRzTm8csthQgAIfkEBQQAAAAsGgANAC4AKQAABP8QyEmrlSXrM67/oBQQWjYgSBauoYEaBSGgacHeF0HvyKDiwMmJhwoEjwDXgGSSDAQCAhK0+dA604vGsFpmPQbsZwCzfSs62od5BmQMgYxMcHhtUF8CU444lDJ1RAgCUwUzZQUnPn+JggiFMwgkaYsxTwU0TBwIXEcxV0NkBYFxdiUERjd6cRmOO4t9jEFDBwRDrpIlX59qK4hmWbw0wB63nYWjQSgHbUicjIwBqWgD1bc4exkBS6c9PxTXQQJ/aXsoixVyYkADB4gBNFCh3xMaUsqZJoLoHsQ353707SNgAMo9CbYyBdligSCRgy4esQjkJ43EFYN+XKEALUAgFCR3Il68EKhMPXsbKYjcESchCxLpNOC6sslHMwCRcI2zp2Fdw3PTKpyAcUxCPka2QKwsKmRPpEmmSiyFdguPFpQ1CrjYidXqBwN6Dn6AF1BONq3VmAmptqOsPzDQ4qrbd/ODQGu96lrQV6mc3r2NsrkQ+3eCHlkWIgAAIfkEBQQAAAAsGgAMAC4AKgAABP8QyEmrveTqzflBRtGNZGGaBIIMIulqp2mo7GtT35rT2X2nqqBwcBAIfK6ZiqKktZCdAWdAeEJhUg3LdIUVepZPqOs9bFQGcqUQCBSaqip7EEwj3wj3acAS8PlCgQhgNgUCKyeHWzFAPHQIZj6GcWxOJwRujyEomC9yKIKIX3QCBY8xXC6mK1WPoTtuM0dQeEsjCKUoXSauK7MXWWoSJkEDAR16qV1Ki6gmhyt/VD4BB39BhB1ozpdVF1+BwbdU3KA132/iHXYWK8mnG6CQL7kn2AQ7VmTMBzF0GgYCEBhY4dCLXrhkhBJ0jgDCTeUKMOQ1wYCcRpQkEDDiB9uILQN/8aHh4G1CDArJYjSpMoMEtGNahKDsGCTXjoTlOmBcGOhipBE/KzzyQ5JOMwQcJNapEICViZtBVELUpy0bgBjQWFLiFuBRP2c0jLDToGjPoHK96n2Z8EnnWVApzdLg+YvEp4gyjFSBWkxYB6WQjDzym9QSL6SEsbw9kTietRERAAAh+QQFBAAAACwaAAwALgAqAAAE/xDISau1pNzNOx+IoXlkSQUIMoxm2xHp6s4TkRUEmB4FbtMkVCxFVOkOQBLoIigSksrYRgQ1GZhVUgF06xWagmynEADxvFuVWIS+PS0FAxGZxIW8MJGOOOgXQ3UwKz0gAkIDAnQTiQNVdndyCAJoPZEIlCxaKm5/KW4HgztQBQcxlp0GOoMgV3UFnbBOi1lxRYoWgGIUipg9MJ5ZATbDRF2YrQCUNI9Fk71ee8WYB2cczCnPbUUDxr6emRdxLa+bz02S4OEx2WjrPaXcPednOAPIdRNekYjR/ClUNRq1+IWAXrRYgybImXFQhJCCwwiU+pYOwC0Olvr0edSN1LcP0nkwnStISeAGEDJKHAiAp8INAX7u9Npnz8LEWJ1W3PRAUNQEIQck4gT1LVpHbzEuSuxyMAXLLwVtPoOHpoM7Hewm9vpFzwPFX+x+cauAgCG9LYOeRRPAtt84Sk+34vzzRteEPhkkqgpaz6RdOJHY9Pg75pcxwtbQdogAADs=) no-repeat}.shearphoto-preview{float:left;position:relative;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:10px}.shearphoto-preview a{border-radius:5px;box-shadow:1px 1px 3px 1px #999;overflow:hidden;position:relative;box-sizing:content-box}.shearphoto-preview.shearphoto-preview-round a{border-radius:50%}.shearphoto-preview a img{position:relative;will-change:transform}.shearphoto-shearbar .shearphoto-leftrotate svg,.shearphoto-shearbar .shearphoto-rightrotate svg{display:block;width:18px;height:18px;margin:0 4px 0 0;pointer-events:none}.shearphoto-shearbar .shearphoto-leftrotate,.shearphoto-shearbar .shearphoto-rightrotate{border:1px solid #CCC;border-radius:8px;color:#666;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;float:left;font-size:14px;height:44px;line-height:1;min-width:110px;text-align:center;padding:0 16px;box-sizing:border-box;transition:background-color .15s ease,border-color .15s ease,color .15s ease}.shearphoto-shearbar .shearphoto-leftrotate:hover,.shearphoto-shearbar .shearphoto-rightrotate:hover{border:1px solid #919191;color:#414141;background:#f2f4f7}.shearphoto-shearbar .shearphoto-rightrotate svg{margin:0 0 0 4px}.shearphoto-root{visibility:hidden;--shearphoto-checker: url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAMAAAAoLQ9TAAAABlBMVEXMzMz////TjRV2AAAACXBIWXMAAAIVAAACFQEa0KbfAAAAFUlEQVQY02NghAIGGBgggQG2HiYAAEUQAIEnpAxuAAAAAElFTkSuQmCC)}.shearphoto-selectbox{background-color:#e6e6e6;background:var(--shearphoto-checker);position:absolute;z-index:180;border-radius:8px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}.shearphoto-widget.shearphoto-effects-off .shearphoto-scope{border-radius:8px}.shearphoto-selectbox:before{content:\"\";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:8px;box-shadow:0 18px 44px #00000038;pointer-events:none}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectbox:before{width:300px;height:320px;width:min(300px,calc(100% - 32px));height:min(360px,calc(100% - 32px));border:1px solid rgba(255,255,255,.6);background:#ffffff38}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-select-count-1:before{height:140px;height:min(140px,calc(100% - 32px))}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-select-count-2:before{height:250px;height:min(250px,calc(100% - 32px))}.shearphoto-selectbox .shearphoto-selectimage input{height:74px;width:224px;opacity:0;position:absolute;cursor:pointer}.shearphoto-selectbox .shearphoto-selectimage,.shearphoto-selectbox .shearphoto-photoloading,.shearphoto-selectbox .shearphoto-camerasimage{border-radius:10px;box-shadow:2px 2px 7px 1px #3e4044;display:flex;align-items:center;justify-content:flex-start;box-sizing:border-box;padding:0 18px 0 20px;gap:10px;height:74px;outline:0 none;position:relative;width:223px;overflow:hidden;font-size:24px;font-weight:500;line-height:1;color:#e8eaee;text-shadow:1px 0 0 rgba(0,0,0,.4),-1px 0 0 rgba(0,0,0,.4),0 1px 0 rgba(0,0,0,.4),0 -1px 0 rgba(0,0,0,.4),0 2px 4px rgba(0,0,0,.5)}.shearphoto-selectbox .shearphoto-selectimage{background:#0e9bd1}.shearphoto-selectbox .shearphoto-photoloading{background:#f4ca2b}.shearphoto-selectbox .shearphoto-camerasimage{background:#b68947}.shearphoto-selectbox .shearphoto-entry-icon{width:28px;height:28px;flex:0 0 auto;pointer-events:none;color:#fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.55)) drop-shadow(0 0 1px rgba(0,0,0,.5))}.shearphoto-selectbox .shearphoto-entry-text{pointer-events:none;white-space:nowrap;font-size:inherit;min-width:0;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectimage:hover,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading:hover,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage:hover{outline:3px solid #666;outline-offset:-3px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectbox{gap:28px;gap:clamp(28px,5vmin,48px)}.shearphoto-widget .shearphoto-selectbox form{display:contents}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-selectimage,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage{flex:0 0 74px}.shearphoto-shearbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;clear:both;gap:12px 14px;padding:18px 0 10px;width:100%;box-sizing:border-box}.shearphoto-shearbar.shearphoto-shearbar-compact,.shearphoto-mobile .shearphoto-shearbar{display:grid;grid-template-columns:minmax(88px,112px) minmax(24px,1fr) minmax(88px,112px);grid-template-areas:\"left . right\" \"zoom zoom zoom\" \"save save save\";align-items:center;gap:12px 8px}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-leftrotate{grid-area:left}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-rightrotate{grid-area:right}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-zoomgroup{grid-area:zoom;width:100%;min-width:0}.shearphoto-shearbar.shearphoto-shearbar-compact .shearphoto-psava{grid-area:save}.shearphoto-shearbar .shearphoto-psava{display:flex;flex:0 0 100%;align-items:center;justify-content:center;gap:48px;box-sizing:border-box}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg,.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear{display:inline-flex;align-items:center;justify-content:center;border-radius:8px;color:#666;font-size:14px;line-height:1;text-align:center;min-width:112px;height:48px;padding:0 14px;white-space:nowrap;box-sizing:border-box;transition:background-color .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg{background:#f4f5f7;border:1px solid #d8dce2}.shearphoto-shearbar .shearphoto-psava .shearphoto-againimg:hover{background:#e9ecf1;border-color:#c7ccd5;color:#333}.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear{background-color:#0e9bd1;background:linear-gradient(180deg,#2fb6e9,#0e9bd1);border:1px solid #0d93c6;box-shadow:0 2px 6px #0e9bd147;color:#fff}.shearphoto-shearbar .shearphoto-psava .shearphoto-saveshear:hover{background-color:#119fd8;background:linear-gradient(180deg,#3fc2f2,#119fd8)}.shearphoto-shearbar .shearphoto-zoomgroup{display:flex;align-items:center;flex:1 1 auto;gap:10px;min-width:140px}.shearphoto-shearbar .shearphoto-zoombtn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;color:#7a828f;border-radius:50%;cursor:pointer;transition:color .15s ease,background-color .15s ease}.shearphoto-shearbar .shearphoto-zoombtn:hover{color:#333;background:#0000000d}.shearphoto-shearbar .shearphoto-zoombtn svg{display:block;width:22px;height:22px;pointer-events:none}.shearphoto-shearbar .shearphoto-zoomout svg{transform:scaleX(-1)}.shearphoto-shearbar .shearphoto-zoomdist{flex:1 1 auto;min-width:60px;height:20px;position:relative;cursor:pointer}.shearphoto-shearbar .shearphoto-zoomdist .shearphoto-zoombar{background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNSIgaGVpZ2h0PSIyMCIgdmlld0JveD0iMCAwIDE1IDIwIj48cGF0aCBmaWxsPSIjMGU5YmQxIiBkPSJNMSAwaDEzYTEgMSAwIDAgMSAxIDF2MTNsLTcgNkg3bC03LTZWMWExIDEgMCAwIDEgMS0xIi8+PHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMTNhOWUzIiBkPSJNLjUgMTRWMUEuNS41IDAgMCAxIDEgLjVoMTNhLjUuNSAwIDAgMSAuNS41djEzIi8+PC9zdmc+) no-repeat;opacity:.8;height:20px;left:0;position:absolute;width:15px}.shearphoto-zoomdist .shearphoto-zoomcentre{height:9px;left:50%;top:25px;position:absolute;width:10px;margin-left:-4px;background:url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSI5IiB2aWV3Qm94PSIwIDAgMTAgOSI+PHBhdGggZmlsbD0iIzk5OSIgZD0iTTUgLjUgOS45IDlILjF6Ii8+PC9zdmc+) no-repeat}.shearphoto-zoomdist .progress{border-radius:15px;background:#999;display:block;height:8px;margin-top:4px;overflow:hidden;width:100%}.shearphoto-primary{float:left}.shearphoto-scope{-webkit-user-select:none;-ms-user-select:none;user-select:none;-webkit-touch-callout:none;background-color:#e6e6e6;background:var(--shearphoto-checker);overflow:hidden;position:relative;z-index:50;float:left;border-radius:0 8px 8px 0}.shearphoto-scope .shearphoto-bigimg{float:left;position:relative;z-index:51;will-change:transform}.shearphoto-scope .shearphoto-movebox{position:absolute;z-index:100}.shearphoto-scope .shearphoto-smallbox .shearphoto-dash{display:block;margin:-1px;width:100%;width:calc(100% + 2px);height:100%;height:calc(100% + 2px);opacity:.6;pointer-events:none}.shearphoto-scope .shearphoto-smallbox .shearphoto-dash rect{fill:none;stroke:#000;stroke-width:1;stroke-dasharray:4 4;animation:shearphoto-dash-move .8s linear infinite}@keyframes shearphoto-dash-move{to{stroke-dashoffset:-8}}.shearphoto-scope .shearphoto-movebox .shearphoto-handle{background:#000;border:1px solid #FFF;bottom:-5px;cursor:nw-resize;display:block;height:8px;opacity:.5;overflow:hidden;position:absolute;right:-5px;width:8px;z-index:105}.shearphoto-scope .shearphoto-movebox .shearphoto-h-bl{bottom:-5px;cursor:ne-resize;left:-5px}.shearphoto-scope .shearphoto-movebox .shearphoto-h-bm{bottom:-5px;cursor:n-resize;left:50%;margin-left:-5px}.shearphoto-scope .shearphoto-movebox .shearphoto-h-rm{cursor:e-resize;margin-top:-5px;right:-5px;top:50%}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tr{cursor:ne-resize;right:-5px;top:-5px}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tl{cursor:nw-resize;left:-5px;top:-5px}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tm{cursor:n-resize;left:50%;margin-left:-5px;top:-5px}.shearphoto-scope .shearphoto-movebox .shearphoto-h-lm{cursor:e-resize;left:-5px;margin-top:-5px;top:50%}.shearphoto-scope .shearphoto-movebox.shearphoto-no-resize .shearphoto-handle{display:none}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-smallbox,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-handle{border-radius:50%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tl,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tr,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-bl,.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-br{right:auto;bottom:auto;margin:-5px 0 0 -5px}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tl{left:14.645%;top:14.645%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-tr{left:85.355%;top:14.645%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-bl{left:14.645%;top:85.355%}.shearphoto-scope .shearphoto-movebox.shearphoto-crop-round .shearphoto-h-br{left:85.355%;top:85.355%}.shearphoto-scope .shearphoto-movebox .shearphoto-h-tm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-bm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-lm,.shearphoto-scope .shearphoto-movebox .shearphoto-h-rm{background:#2299c7}.shearphoto-scope .shearphoto-relat{position:relative;z-index:60}.shearphoto-scope .shearphoto-smallbox{position:relative;z-index:100;box-sizing:border-box;border:1px solid rgba(255,255,255,.5)}.shearphoto-widget .shearphoto-point-clip{position:absolute;z-index:200;overflow:hidden;pointer-events:none}.shearphoto-widget .shearphoto-point-clip .point{left:0;top:0}.shearphoto-widget .point{width:100%;line-height:35px;font-size:12px;position:absolute;z-index:200;background:transparent;text-shadow:0 1px 2px rgba(0,0,0,.75),0 0 6px rgba(0,0,0,.5);will-change:transform,opacity}.shearphoto-widget .point.shearphoto-point-switch-a{animation:shearphoto-point-switch-a .24s cubic-bezier(.22,1,.36,1)}.shearphoto-widget .point.shearphoto-point-switch-b{animation:shearphoto-point-switch-b .24s cubic-bezier(.22,1,.36,1)}@keyframes shearphoto-point-switch-a{0%{opacity:0;transform:translate3d(0,-10px,0)}to{opacity:1;transform:translateZ(0)}}@keyframes shearphoto-point-switch-b{0%{opacity:0;transform:translate3d(0,-10px,0)}to{opacity:1;transform:translateZ(0)}}.shearphoto-widget .point:before{content:\"\";position:absolute;inset:0;background:var(--shearphoto-tip-bg, transparent);opacity:.4;z-index:-1;pointer-events:none}.shearphoto-widget .point i{display:flex;box-sizing:border-box;align-items:center;justify-content:center;height:12px;width:12px;float:left;margin:11px 7px 0 15px;border-radius:50%;color:#fff;box-shadow:0 0 0 1px #ffffffd9,0 1px 4px #0f172a52}.shearphoto-widget .point i[data-tip-icon=info]{background-color:#2563eb;background:linear-gradient(135deg,#60a5fa,#2563eb)}.shearphoto-widget .point i[data-tip-icon=success]{background-color:#16a34a;background:linear-gradient(135deg,#4ade80,#16a34a)}.shearphoto-widget .point i[data-tip-icon=wait]{background-color:#f59e0b;background:linear-gradient(135deg,#fde047,#f59e0b);color:#78350f}.shearphoto-widget .point i[data-tip-icon=error]{background-color:#dc2626;background:linear-gradient(135deg,#fb7185,#dc2626)}.shearphoto-widget .point i svg{display:block;width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:3.1;stroke-linecap:round;stroke-linejoin:round}.shearphoto-widget .point .shearphoto-point-text{display:block;margin-left:34px;padding-right:15px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-complete{overflow:hidden;position:absolute;width:100%;z-index:250;padding:10px 0 0 5px;box-sizing:border-box;border-radius:8px;background:url(data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAAZABkAAD/7AARRHVja3kAAQAEAAAASwAA/+4ADkFkb2JlAGTAAAAAAf/bAIQAAwICAgICAwICAwUDAwMFBQQDAwQFBgUFBQUFBggGBwcHBwYICAkKCgoJCAwMDAwMDA4ODg4OEBAQEBAQEBAQEAEDBAQGBgYMCAgMEg4MDhIUEBAQEBQREBAQEBARERAQEBAQEBEQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQ/8AAEQgAHgAeAwERAAIRAQMRAf/EAF8AAQEBAQAAAAAAAAAAAAAAAAEAAgkBAQAAAAAAAAAAAAAAAAAAAAAQAAIBAwMDBAMAAAAAAAAAAAERAgAhMUFREnEyQvBhgZGx0SIRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AOmRPORM8EkFC/x9UCQDEW6/s5oDiExJvtHXegeH891zfNkC80EZE8S7ZEdtTmgoykWI9QsqNBF5HdEI5LYoHTi9coL6WKAkPExcmiikDZjSgLnHcGdvcUFxhx5RLJJHUgetKCMTYo/KWTcFUAQQcskeWAb70Gt9l5ZS0oIc+btsRo96AIhZyHHQq2fxQf/Z) #ccc}.shearphoto-complete .shearphoto-complete-list{position:absolute;left:5px;right:5px;top:10px;display:flex;-webkit-overflow-scrolling:touch;flex-wrap:wrap;justify-content:flex-start;align-content:flex-start;align-items:flex-start;gap:10px;padding:6px;box-sizing:border-box;overflow:hidden}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar{width:8px}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-track{border-radius:4px;background:#0003}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-thumb{border-radius:4px;background:#000}.shearphoto-complete .shearphoto-complete-list::-webkit-scrollbar-thumb:hover{background:#333}@supports not selector(::-webkit-scrollbar){.shearphoto-complete .shearphoto-complete-list{scrollbar-width:thin;scrollbar-color:#000 rgba(0,0,0,.2)}}.shearphoto-complete .shearphoto-complete-txt{border-radius:14px;bottom:30px;box-shadow:0 12px 32px #00000029;position:absolute;right:30px;text-align:center;width:280px;max-width:calc(100% - 60px);padding:28px 0;box-sizing:border-box;background:#fff}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt{padding:14px 0;border-radius:12px}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt p{margin:6px 0 10px}.shearphoto-complete.shearphoto-complete-compact .shearphoto-complete-txt a{line-height:36px}.shearphoto-complete .shearphoto-complete-txt a{color:#fff;display:block;font-size:14px;line-height:42px;width:132px;margin:0 auto;border-radius:8px;background-color:#0e9bd1;background:linear-gradient(180deg,#2fb6e9,#0e9bd1);box-shadow:0 2px 6px #0e9bd147;transition:background-color .15s ease,box-shadow .15s ease}.shearphoto-complete .shearphoto-complete-txt a:hover{background-color:#119fd8;background:linear-gradient(180deg,#3fc2f2,#119fd8);box-shadow:0 4px 10px #0e9bd159}.shearphoto-complete .shearphoto-complete-txt p{color:#777;font-size:12px;margin:10px 0}.shearphoto-complete .shearphoto-complete-txt strong{font-size:14px}.shearphoto-complete img{border:1px solid #FFF;box-shadow:0 0 4px 1px #00000080;display:block;box-sizing:border-box}.shearphoto-complete.shearphoto-complete-round img{border-radius:50%}.shearphoto-complete .shearphoto-complete-txt strong i{display:inline-flex;box-sizing:border-box;align-items:center;justify-content:center;height:16px;width:16px;vertical-align:middle;margin:-3px 5px 0 0;border-radius:50%;background-color:#16a34a;background:linear-gradient(135deg,#4ade80,#16a34a);color:#fff;font-size:11px;font-style:normal;font-weight:800;line-height:1;box-shadow:0 2px 5px #16a34a59,inset 0 1px #ffffff59}.shearphoto-complete .shearphoto-complete-txt strong i svg{display:block;width:10px;height:10px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.shearphoto-photoalbum{border:1px solid rgba(255,255,255,.3);border-radius:14px;box-shadow:0 0 10px #0f172a3d,0 0 28px #0f172a4d,0 0 64px #0f172a38;display:none;width:465px;max-width:calc(100% - 20px);max-height:290px;left:50%;top:50%;position:absolute;z-index:210;transform:translate(-50%,-50%);background-color:#0c88b8;background:radial-gradient(circle at 88% -12%,#ffffff2e,#fff0 55%),radial-gradient(circle at 2% 112%,#ffffff1f,#fff0 52%),linear-gradient(135deg,#0e9bd1,#0c88b8 55%,#0a7099);color:#fff;overflow:hidden;box-sizing:border-box;overscroll-behavior:contain}.shearphoto-photoalbum h1{background-color:transparent;background-image:linear-gradient(180deg,#064a683d,#064a681f 56%,#064a6800);color:#fff;font-size:14px;font-weight:600;height:46px;line-height:46px;padding:0 52px 0 14px;border-bottom:1px solid rgba(255,255,255,.12);box-sizing:border-box}.shearphoto-photoalbum .shearphoto-close{display:flex;align-items:center;justify-content:center;position:absolute;left:auto;right:8px;top:5px;width:36px;height:36px;box-sizing:border-box;border:1px solid rgba(255,255,255,.3);border-radius:50%;background-color:#ffffff1f;box-shadow:0 2px 6px #032d422e,inset 0 1px #ffffff2e;cursor:pointer;touch-action:manipulation;transition:background-color .18s ease,border-color .18s ease,box-shadow .18s ease,transform .18s ease}.shearphoto-photoalbum .shearphoto-close:hover{background-color:#ffffff2e;border-color:#ffffff75;box-shadow:0 4px 10px #032d4238,inset 0 1px #ffffff38}.shearphoto-photoalbum .shearphoto-close:active{background-color:#ffffff3d;transform:scale(.94)}.shearphoto-photoalbum .shearphoto-close:before,.shearphoto-photoalbum .shearphoto-close:after{content:\"\";position:absolute;left:50%;top:50%;width:14px;height:2px;border-radius:1px;background:#f5f6f8;transform:translate(-50%,-50%) rotate(45deg);transition:transform .18s ease,background-color .18s ease}.shearphoto-photoalbum .shearphoto-close:after{transform:translate(-50%,-50%) rotate(-45deg)}.shearphoto-photoalbum .shearphoto-close:hover:before{background:#fff;transform:translate(-50%,-50%) rotate(135deg)}.shearphoto-photoalbum .shearphoto-close:hover:after{background:#fff;transform:translate(-50%,-50%) rotate(45deg)}.shearphoto-photoalbum ul{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:12px;max-height:244px;overflow-y:auto;box-sizing:border-box;scrollbar-width:none;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.shearphoto-photoalbum ul::-webkit-scrollbar{width:0;height:0}.shearphoto-photoalbum .shearphoto-album-scroll{position:absolute;right:4px;top:46px;bottom:8px;width:4px;display:none;z-index:2;pointer-events:none;border-radius:2px;background:#ffffff38}.shearphoto-photoalbum .shearphoto-album-scroll i{position:absolute;left:0;top:0;width:100%;height:24px;border-radius:2px;background:#ffffffb3}.shearphoto-photoalbum ul li{position:relative;display:block;cursor:pointer;height:0;padding:0 0 100%;border-radius:10px;overflow:hidden;background:#075f8559;box-shadow:0 0 0 1px #fff3 inset}.shearphoto-photoalbum ul li img{position:absolute;left:0;top:0;display:block;width:100%;height:100%;object-fit:cover}.shearphoto-photoalbum ul li:hover{box-shadow:0 0 0 2px #fff inset}.shearphoto-cambox{position:fixed;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:560px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);z-index:2147483000;display:none;background:#16181d;border-radius:18px;box-shadow:0 24px 60px #0000008c,0 0 0 1px #ffffff14 inset;overflow:hidden;-webkit-user-select:none;-ms-user-select:none;user-select:none}.shearphoto-cambox[open],.shearphoto-cambox.shearphoto-cam-fallback{display:block}.shearphoto-cambox.shearphoto-cam-fallback{box-shadow:0 24px 60px #0000008c,0 0 0 9999px #0000008c,0 0 0 1px #ffffff14 inset}.shearphoto-cambox::backdrop{background:#0000008c}.shearphoto-cambox .shearphoto-cam-head{position:relative;height:54px;display:flex;align-items:center;justify-content:center;border-bottom:1px solid rgba(255,255,255,.06)}.shearphoto-cambox .shearphoto-cam-title{font-size:15px;font-weight:600;letter-spacing:.08em;color:#f5f6f8}.shearphoto-cambox .shearphoto-camclose{position:absolute;right:12px;top:50%;transform:translateY(-50%);width:34px;height:34px;line-height:32px;text-align:center;font-size:24px;color:#aeb4c0;border-radius:50%;transition:background .15s ease,color .15s ease}.shearphoto-cambox .shearphoto-camclose:hover{background:#ffffff1a;color:#fff}.shearphoto-cambox .shearphoto-cam-stage{margin:0 16px;border-radius:12px;overflow:hidden;background:#000;aspect-ratio:4 / 3;position:relative}@media(max-height:480px){.shearphoto-cambox .shearphoto-cam-stage{aspect-ratio:auto;height:48vh;height:48dvh}}@supports not (aspect-ratio: 4 / 3){.shearphoto-cambox .shearphoto-cam-stage{position:relative;height:0;padding-top:75%}.shearphoto-cambox .shearphoto-camflash{position:absolute;left:0;top:0;width:100%;height:100%}}.shearphoto-cambox .shearphoto-camflash{width:100%;height:100%;background:#000}.shearphoto-cambox .shearphoto-cam-status{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#0000008c;color:#e9ecf2;font-size:14px;letter-spacing:.06em;z-index:2}.shearphoto-cambox .shearphoto-cam-status.shearphoto-cam-on{display:flex}.shearphoto-cambox .shearphoto-cam-spinner{width:34px;height:34px;box-sizing:border-box;border-radius:50%;border:3px solid rgba(255,255,255,.2);border-top-color:#fff;animation:shearphoto-cam-spin .8s linear infinite}@keyframes shearphoto-cam-spin{to{transform:rotate(360deg)}}.shearphoto-cambox .shearphoto-camflash video{display:block;width:100%;height:100%;object-fit:contain;background:#000}.shearphoto-cambox .shearphoto-cambar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:16px 30px 22px}.shearphoto-cambox .shearphoto-setcam{justify-self:start;min-width:96px;height:38px;line-height:38px;padding:0 18px;box-sizing:border-box;border-radius:19px;background:#ffffff14;color:#d6dae2;font-size:13px;text-align:center;transition:background .15s ease,color .15s ease}.shearphoto-cambox .shearphoto-setcam:hover{background:#ffffff29;color:#fff}.shearphoto-cambox .shearphoto-camok{justify-self:center;width:64px;height:64px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px #ffffff2e;transition:transform .15s ease,opacity .15s ease}.shearphoto-cambox .shearphoto-camok:hover{transform:scale(1.05)}.shearphoto-cambox .shearphoto-camok:active{transform:scale(.96)}.shearphoto-cambox .shearphoto-camok-inner{display:block;width:48px;height:48px;border-radius:50%;background:#eef0f4}.shearphoto-cambox .shearphoto-camok.shearphoto-cam-busy{opacity:.4;pointer-events:none;transform:none;box-shadow:0 0 0 4px #ffffff14}.shearphoto-cambox .shearphoto-cam-spacer{width:96px;height:38px}.shearphoto-effects.shearphoto-effects-busy{pointer-events:none;opacity:.6}.shearphoto-shearbar.shearphoto-toolbar-locked{pointer-events:none}.shearphoto-effects{color:#e5e9f0;overflow-x:hidden;width:var(--shearphoto-effects-width, 124px);max-width:var(--shearphoto-effects-max-width, none);display:none;float:left;border-radius:8px 0 0 8px;background-color:#39414f;background:linear-gradient(180deg,#3c4452,#333b48);scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}.shearphoto-widget.shearphoto-effects-auto .shearphoto-effects{width:auto}.shearphoto-effects .shearphoto-effects-strong{display:block;position:sticky;top:0;z-index:2;height:38px;line-height:38px;font-size:13px;font-weight:600;letter-spacing:2px;text-align:center;color:#c3cede;background:#1b202a;border-bottom:1px solid rgba(255,255,255,.1);box-shadow:0 2px 8px #0000004d;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-effects a{position:relative;display:block;height:36px;line-height:36px;padding:0 25px 0 22px;font-size:13px;color:#e9eef7;text-shadow:none;border-bottom:1px solid rgba(0,0,0,.16);transition:background-color .18s ease,color .18s ease;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.shearphoto-effects a:before{content:\"\";position:absolute;left:10px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:#8e9bb1;transition:background-color .18s ease,transform .18s ease}.shearphoto-effects a:hover{background:#ffffff1f;color:#fff}.shearphoto-effects a:hover:before{background:#7fa6ff}.shearphoto-effects .Aclick{background:#0e9bd1;color:#fff;font-weight:600;box-shadow:inset 3px 0 #7fd3ee}.shearphoto-effects a.Aclick:hover{background:#0e9bd1;color:#fff}.shearphoto-effects .Aclick:before{background:#fff;transform:scale(1.3)}.shearphoto-effects::-webkit-scrollbar{height:6px;width:6px}.shearphoto-effects::-webkit-scrollbar-thumb{background:#ffffff47;border:0;border-radius:3px;min-height:28px}.shearphoto-effects::-webkit-scrollbar-thumb:hover{background:#ffffff6b}.shearphoto-effects::-webkit-scrollbar-track-piece{background:transparent;border:0}.shearphoto-mobile{width:100%;max-width:100%;--shearphoto-preview-border: 1px}.shearphoto-mobile .shearphoto-selectbox{gap:12px;gap:clamp(8px,6%,40px);box-sizing:border-box;position:absolute;left:50%;top:0;transform:translate(-50%);width:100%!important;max-width:var(--shearphoto-mobile-select-width, 100%)}.shearphoto-mobile .shearphoto-selectbox:before{width:240px;height:284px;width:min(240px,calc(100% - 24px));height:min(284px,calc(100% - 24px));border:1px solid rgba(255,255,255,.85);background:#ffffff73}.shearphoto-mobile .shearphoto-selectbox.shearphoto-select-count-2:before{height:212px;height:min(212px,calc(100% - 24px))}.shearphoto-mobile .shearphoto-selectbox.shearphoto-select-count-1:before{height:140px;height:min(140px,calc(100% - 24px))}.shearphoto-mobile .shearphoto-selectimage,.shearphoto-mobile .shearphoto-photoloading,.shearphoto-mobile .shearphoto-camerasimage{flex:0 0 56px;width:168px;height:56px;padding:0 10px 0 12px;gap:8px;border-radius:8px;box-shadow:1px 2px 5px #3e404466}.shearphoto-mobile .shearphoto-entry-icon{width:22px;height:22px}.shearphoto-mobile .shearphoto-selectimage input{width:100%;height:100%;left:0;top:0}@media(max-width:280px){.shearphoto-mobile .shearphoto-effects{display:none!important}}.shearphoto-mobile .shearphoto-root{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:center;width:100%!important;max-width:100%}.shearphoto-mobile .shearphoto-primary{display:contents}.shearphoto-mobile .shearphoto-scope{order:1;flex:0 0 auto;float:none;max-width:100%}.shearphoto-mobile.shearphoto-mobile-effects .shearphoto-scope{max-width:calc(100% - var(--shearphoto-effects-width, 104px))}.shearphoto-mobile .shearphoto-movebox .shearphoto-handle{overflow:visible}.shearphoto-mobile .shearphoto-movebox .shearphoto-handle:after{content:\"\";position:absolute;inset:-18px}.shearphoto-mobile .shearphoto-movebox .shearphoto-h-tl,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-tr,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-bl,.shearphoto-mobile .shearphoto-movebox .shearphoto-h-br{z-index:106}.shearphoto-mobile .shearphoto-effects{order:1;flex:0 0 var(--shearphoto-effects-width, 104px);float:none;width:var(--shearphoto-effects-width, 104px);overflow-y:auto;-webkit-overflow-scrolling:touch}.shearphoto-mobile.shearphoto-effects-auto .shearphoto-effects{flex:0 0 auto;width:auto}.shearphoto-mobile.shearphoto-effects-auto .shearphoto-scope{max-width:100%}.shearphoto-mobile .shearphoto-effects .shearphoto-effects-strong{height:34px;line-height:34px;font-size:12px;letter-spacing:1px}.shearphoto-mobile .shearphoto-effects a{height:40px;line-height:40px;padding:0 25px 0 10px;font-size:12px}.shearphoto-mobile .shearphoto-effects a.Aclick{background:#0e9bd1;color:#fff;font-weight:600}.shearphoto-widget.shearphoto-effects-auto .shearphoto-effects a,.shearphoto-widget.shearphoto-effects-auto .shearphoto-effects a.Aclick{font-weight:400}.shearphoto-mobile .shearphoto-effects a:before{display:none}.shearphoto-mobile .shearphoto-effects::-webkit-scrollbar{width:4px}.shearphoto-mobile:not(.shearphoto-mobile-preview) .shearphoto-preview{display:none!important}.shearphoto-mobile .shearphoto-preview{order:1;flex:0 0 auto;max-width:100%;text-align:left;align-self:flex-start}.shearphoto-mobile .shearphoto-shearbar{order:2;flex:0 0 var(--shearphoto-mobile-row-width, 100%);width:var(--shearphoto-mobile-row-width, 100%)!important;max-width:100%;margin-right:var(--shearphoto-mobile-preview-offset, 0px)!important;padding:21px 0 0}.shearphoto-mobile .shearphoto-leftrotate,.shearphoto-mobile .shearphoto-rightrotate{display:flex;float:none;width:auto;min-width:0;padding:0 6px;font-size:13px;touch-action:manipulation}.shearphoto-mobile .shearphoto-leftrotate{grid-area:left}.shearphoto-mobile .shearphoto-rightrotate{grid-area:right}.shearphoto-mobile .shearphoto-zoomgroup{grid-area:zoom;gap:6px;width:100%;min-width:0}.shearphoto-mobile .shearphoto-zoomdist{flex:1 1 auto;min-width:0;max-width:none;height:40px;min-height:40px;margin:2px 0 0}.shearphoto-mobile .shearphoto-zoombtn{width:32px;height:32px}.shearphoto-mobile .shearphoto-zoombtn svg{width:24px;height:24px}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoombar{z-index:3;margin-top:-2px}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoombar:before{content:\"\";position:absolute;left:50%;top:50%;width:28px;height:44px;transform:translate(-50%,-50%)}.shearphoto-mobile .shearphoto-zoomdist .progress{position:absolute;left:0;right:0;top:50%;width:100%;height:8px;margin-top:-4px;z-index:1}.shearphoto-mobile .shearphoto-zoomdist .shearphoto-zoomcentre{z-index:2;top:29px}.shearphoto-mobile .shearphoto-psava{grid-area:save;gap:32px;width:100%;padding:2px 0 0}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg,.shearphoto-mobile .shearphoto-psava .shearphoto-saveshear{position:relative;flex:0 1 auto;min-width:112px;padding:0 16px;white-space:normal;touch-action:manipulation}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg:after,.shearphoto-mobile .shearphoto-psava .shearphoto-saveshear:after{content:\"\";position:absolute;inset:-8px 0}.shearphoto-mobile .shearphoto-photoalbum{left:50%;right:auto;top:50%;width:auto;max-width:100%;max-height:30vh;max-height:30dvh;transform:translate(-50%,-50%)}.shearphoto-mobile .shearphoto-photoalbum ul{grid-template-columns:repeat(4,1fr);gap:6px;padding:8px;max-height:calc(30vh - 46px);max-height:calc(30dvh - 46px)}.shearphoto-mobile .shearphoto-cambox{max-height:90vh;max-height:90dvh;overflow-y:auto}.shearphoto-mobile .shearphoto-cambox .shearphoto-cambar{padding:12px 16px 16px}.shearphoto-mobile .shearphoto-cambox .shearphoto-setcam{min-width:84px;padding:0 10px;font-size:12px}.shearphoto-mobile .shearphoto-cambox .shearphoto-cam-spacer{width:64px}@supports not (display: contents){.shearphoto-mobile .shearphoto-primary{display:flex;flex-direction:column;flex:1 1 auto;float:none;width:auto!important;order:1}.shearphoto-mobile .shearphoto-shearbar{order:2}}@supports not (gap: 1px){.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-photoloading,.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-camerasimage{margin-top:28px}.shearphoto-mobile .shearphoto-photoloading,.shearphoto-mobile .shearphoto-camerasimage{margin-top:24px}.shearphoto-shearbar .shearphoto-zoomgroup .shearphoto-zoombtn+.shearphoto-zoomdist,.shearphoto-shearbar .shearphoto-zoomgroup .shearphoto-zoomdist+.shearphoto-zoombtn{margin-left:10px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-shearbar .shearphoto-zoomgroup{margin:0 14px}.shearphoto-mobile .shearphoto-zoomgroup .shearphoto-zoombtn+.shearphoto-zoomdist,.shearphoto-mobile .shearphoto-zoomgroup .shearphoto-zoomdist+.shearphoto-zoombtn{margin-left:6px}.shearphoto-widget:not(.shearphoto-mobile) .shearphoto-shearbar .shearphoto-psava .shearphoto-againimg{margin-right:32px}.shearphoto-mobile .shearphoto-psava .shearphoto-againimg{margin-right:16px}}@supports not selector(:focus-visible){.shearphoto-widget a:focus{outline:2px solid #2F8CFF;outline-offset:2px}}@supports not (object-fit: cover){.shearphoto-photoalbum ul li img{left:50%;top:50%;width:auto;height:auto;min-width:100%;min-height:100%;transform:translate(-50%,-50%)}.shearphoto-cambox .shearphoto-camflash video{height:auto!important}}@supports not (display: grid){.shearphoto-photoalbum ul{display:flex;flex-wrap:wrap}.shearphoto-photoalbum ul li{width:calc(25% - 6px);margin:0 8px 8px 0}.shearphoto-photoalbum ul li:nth-child(4n){margin-right:0}.shearphoto-mobile .shearphoto-photoalbum ul li{width:calc(25% - 4.5px);margin-right:6px;margin-bottom:6px}.shearphoto-mobile .shearphoto-photoalbum ul li:nth-child(4n){margin-right:0}.shearphoto-cambox .shearphoto-cambar{display:flex;justify-content:space-between}.shearphoto-mobile .shearphoto-shearbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between}.shearphoto-mobile .shearphoto-leftrotate{order:1;flex:0 1 112px}.shearphoto-mobile .shearphoto-rightrotate{order:2;flex:0 1 112px}.shearphoto-mobile .shearphoto-zoomgroup{order:3;flex:0 0 100%;margin-top:12px}.shearphoto-mobile .shearphoto-psava{order:4;flex:0 0 100%;margin-top:12px}}html.shearphoto-touch-gesture,html.shearphoto-touch-gesture body{overscroll-behavior:none}.shearphoto-widget,.shearphoto-widget *{-webkit-touch-callout:none;-webkit-user-drag:none}.shearphoto-widget.shearphoto-saving .shearphoto-shearbar,.shearphoto-widget.shearphoto-saving .shearphoto-shearbar *{cursor:not-allowed}.shearphoto-widget,.shearphoto-root,.shearphoto-effects,.shearphoto-primary,.shearphoto-scope,.shearphoto-preview,.shearphoto-shearbar{transition:none!important}";
/*__shearphoto_css_end__*/
let cssInjected = false;
/*注入一次即可：多实例、多次 init 共用同一份样式*/
function injectCss() {
	if (cssInjected) return;
	if (!window.document || !isFunction(window.document.createElement)) return;
	const root = document.head || document.documentElement;
	if (!root || !isFunction(root.appendChild)) return;
	cssInjected = true;
	const style = document.createElement("style");
	style.id = "shearphoto-style";
	style.textContent = CORE_CSS;
	root.appendChild(style);
}
/*--------------------------运行样式结束-------------------------------------------------------------------------------*/
/*--------------------------界面文案（语言包）开始-------------------------------------------------------------------------------*/
/*语言字典表与内置中文包都使用无原型对象：语言代码与文案 key 都不会命中 Object.prototype 属性*/
const LANG = Object.assign(Object.create(null), {
	/*zh 是规范值：不改标点、不改省略号；其余语言按同一套 key 补进 LANG*/
	zh: Object.assign(Object.create(null), {
		"effect.original": "原图",
		"effect.smooth": "美肤",
		"effect.sketch": "素描",
		"effect.natural": "自然增强",
		"effect.purple": "紫调",
		"effect.softfocus": "柔焦",
		"effect.retro": "复古",
		"effect.bw": "黑白",
		"effect.lomo": "仿lomo",
		"effect.brighten": "亮白增强",
		"effect.fade": "灰白",
		"effect.gray": "灰色",
		"effect.autumn": "暖秋",
		"effect.woodcut": "木雕",
		"effect.grain": "粗糙",
		"ui.none": "无",
		"ui.pickImage": "选择图片",
		"ui.takePhoto": "拍摄照片",
		"ui.fromAlbum": "相册选取",
		"tip.albumLoading": "正在载入相册图片，请稍等……",
		"tip.saving": "正在保存，请稍等...",
		"tip.originalRestored": "已恢复原图",
		"tip.effectApplied": "{effect}效果已应用",
		"tip.effectBusy": "特效处理中，请稍等...",
		"tip.changingRatio": "正在更换截框比例......",
		"tip.dragHint": "可以拖动或拉伸蓝边框进行截图",
		"tip.creating": "图片已加载，正在创建截图环境，请稍等........",
		"tip.heicConverting": "正在转换 HEIC 图片，请稍等...",
		"tip.loading": "正在为你加载图片，请你稍等哦......",
		"tip.albumPick": "点击图片即可载入截图",
		"tip.chooseSource": "请选择本地照片、相册、拍照，进行截取头像",
		"tip.processing": "正在为你处理截图，稍等...",
		"tip.gifBuilding": "正在生成 GIF 动画，请稍等...",
		"tip.cancelled": "已取消！重新选择",
		"tip.complete": "截图完成！已返回！",
		"tip.submitCancelled": "已取消提交",
		"tip.workerReleased": "特效 Worker 已释放",
		"error.prefix": "错误：",
		"error.save.localFailed": "本地保存失败",
		"error.save.sendFailed": "保存请求发送失败",
		"error.save.network": "连接后端失败，可能超时或后端环境无法运行",
		"error.save.noResponse": "无法连接服务器",
		"error.save.failed": "截图保存失败",
		"error.save.badResponse": "后端返回内容无法解析",
		"error.save.notArray": "后端返回内容不是 JSON 数组",
		"error.save.badItem": "后端返回的数组项不是对象",
		"error.save.noBlob": "没有可保存的截图",
		"error.heic.decoderLoad": "HEIC 解码器加载失败",
		"error.heic.decoderBroken": "HEIC 解码器返回异常",
		"error.heic.convert": "HEIC 图片转换失败",
		"error.gif.libLoad": "GIF 编解码库加载失败",
		"error.ua.load": "UA 设备判断插件加载失败",
		"error.file.unsupported": "当前浏览器不支持读取文件",
		"error.file.read": "文件读取失败",
		"error.gif.unsupported": "当前浏览器不支持读取 GIF",
		"error.gif.download": "GIF 下载失败",
		"error.gif.missing": "GIF 源文件不存在",
		"error.gif.tooLarge": "GIF 帧数或尺寸过大，无法处理",
		"error.gif.frameRead": "GIF 帧读取失败",
		"error.gif.corrupt": "GIF 文件不完整或已损坏，无法读取",
		"error.gif.effectFrame": "GIF 帧特效处理失败",
		"error.effect.failed": "特效处理失败",
		"error.effect.unsupported": "当前浏览器不支持特效",
		"error.effect.read": "特效结果读取失败",
		"error.effect.engineLoad": "特效引擎加载失败",
		"error.gif.invalidSize": "GIF 尺寸无效",
		"error.gif.tooManyFramesForEffect": "GIF 帧数过多，暂不支持特效",
		"error.gif.tooLargeForEffect": "GIF 帧数或尺寸过大，暂不支持特效",
		"error.local.unsupported": "当前浏览器不支持本地保存",
		"error.local.sizeRead": "本地截图尺寸读取失败",
		"error.local.read": "本地截图读取失败",
		"error.album.load": "相册图片载入失败",
		"error.gif.released": "GIF 原图已释放，请重新选择",
		"error.gif.effect": "GIF 特效处理失败",
		"error.effect.unsupportedThis": "当前浏览器不支持该特效",
		"error.effect.timeout": "特效处理超时，请重试",
		"error.effect.load": "特效加载失败",
		"error.gif.invalidOutputSize": "GIF 输出尺寸无效",
		"error.image.generate": "图片生成失败",
		"error.noImage": "请先导入图片",
		"error.busyCropping": "请先完成当前截图，或点重新选择",
		"error.effect.noName": "请指定要调用的特效名称",
		"error.effect.notFound": "未找到特效：",
		"error.image.notLoaded": "图片尚未载入",
		"error.image.badUrl": "请提供有效的图片地址",
		"error.image.typeDenied": "当前仅允许导入：",
		"error.image.wrongFile": "请选择正确图片",
		"error.image.read": "无法读取图片",
		"error.image.readDetail": "无法读取图片。请检查图片路径；AVIF / JXL 等新格式需要浏览器本身支持解码",
		"error.heic.unsupported": "当前浏览器不支持读取 HEIC 图片",
		"error.heic.read": "HEIC 图片读取失败",
		"error.heic.readCors": "HEIC 图片读取失败，请检查图片地址或跨域设置",
		"error.heic.convertHint": "HEIC 图片转换失败，请改用 JPG / PNG 图片",
		"error.gif.noAnim": "当前浏览器不支持 GIF 动画",
		"error.image.readRetry": "图片读取失败，请重试",
		"error.image.decode": "图片解码失败，可能格式不受支持或文件已损坏，请改用 JPG / PNG",
		"error.file.choose": "请选择一个图片文件",
		"error.file.chooseTypes": "请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片",
		"error.file.empty": "不能选择空字节文件",
		"error.file.tooBig": "图片不能大于",
		"error.file.localUnsupported": "当前浏览器不支持读取本地图片",
		"error.init.container": "shearphoto: 请为 init 提供有效的 container",
		"error.backend.env": "错误：请保证后端环境运行正常",
		"error.cam.insecure": "当前使用 HTTP 访问，浏览器禁止调用摄像头，请改用 http://localhost 或 HTTPS 地址打开",
		"error.cam.open": "无法打开摄像头：",
		"error.cam.capture": "拍照失败，请重试",
		"error.cam.switch": "切换摄像头失败：",
		"error.init.invalid": "shearphoto: init 参数无效",
		"error.init.duplicated": "shearphoto: 实例已初始化，如需重新初始化请先调用 destroy()",
		"error.init.destroyed": "shearphoto: 实例已销毁，请重新 new shearphoto",
		"error.init.saveImgDimension": "shearphoto: init 必须配置 saveImgDimension（输出尺寸上限数组，例如 [250, 100, 50]）",
		"error.upload.unsupported": "shearphoto: 当前浏览器不支持 HTML5 上传，请升级浏览器",
		"error.init.containerScope": "shearphoto: 缺少 container 或 scope 对象",
		"error.upload.noUrl": "请先在 init 的 uploadUrl 中配置截图接口地址，或调用时传入",
		"error.crop.fatal": "切割图片时严重报错，请更换浏览器试试，或者换张图片",
		"error.gif.build": "GIF 动画生成失败，请重试",
		"error.upload.unsupported2": "当前浏览器不支持 HTML5 上传，请升级浏览器",
		"error.file.emptyWithPrefix": "错误：不能选择空字节文件",
		"error.upload.tooBig": "错误：HTML5上传不能大于",
		"error.image.formatUnsupported": "当前实例不支持该图片格式，请改用 JPG / PNG",
		"error.image.notImage": "你选择了非图片类型，或 图片路径有误",
		"error.cam.context": "H5 拍照需要安全上下文：请改用 HTTPS 或 localhost 访问",
		"error.cam.unsupported": "当前浏览器不支持 H5 拍照，请升级浏览器",
		"error.cam.noContainer": "拍照容器不存在",
		"error.cam.openFailed": "摄像头打开失败",
		"error.cam.timeout": "摄像头打开超时，请检查权限或设备后重试",
		"error.cam.cancelled": "摄像头打开已取消",
		"error.effect.noPsLib": "shearphoto-effects.js 加载后未找到 psLib",
		"error.worker.run": "特效 Worker 运行失败",
		"error.worker.unavailable": "Worker 不可用",
		"error.worker.exited": "Worker 已退出",
		"error.worker.timeout": "特效 Worker 超时",
		"ui.loading": "程序加载中......",
		"ui.effectsTitle": "剪裁特效",
		"ui.rotateLeft": "向左旋转",
		"ui.zoomOut": "缩小",
		"ui.zoomIn": "放大",
		"ui.rotateRight": "向右旋转",
		"ui.again": "重新选择",
		"ui.save": "保存截图",
		"ui.camera": "拍照",
		"ui.camStarting": "正在启动摄像头",
		"ui.close": "关闭",
		"ui.switchCamera": "切换摄像头",
		"ui.completeTitle": "恭喜你！截图成功",
		"ui.completeSizes": "以上是你图片的{count}种尺寸",
		"ui.done": "完成",
		"effect.smooth.label": "美肤效果",
		"effect.sketch.label": "素描效果",
		"effect.purple.label": "紫调效果",
		"effect.softfocus.label": "柔焦效果",
		"effect.retro.label": "复古效果",
		"effect.bw.label": "黑白效果",
		"effect.fade.label": "灰白效果",
		"effect.gray.label": "灰色效果",
		"effect.autumn.label": "暖秋效果",
		"effect.woodcut.label": "木雕效果",
		"effect.grain.label": "粗糙效果",
		"effect.applied": "已经是{effect}效果",
		"effect.applying": "正在应用{effect}效果…",
		"error.gif.tooManyFrames": "GIF 帧数过多（{frames} 帧），最多支持 {max} 帧",
		"error.crop.fatal.ascii": "错误：切割图片时严重报错,请更换浏览器试试，或者换张图片"
	})
});
/*缓存内置中文包：缺词回退与默认语言热路径直接复用*/
const ZH_LANG = LANG.zh;

/*当前语言：全局唯一，多实例以最后设置的为准*/
let currentLang = "zh";
/*当前语言包缓存：切换语言或补注册时同步更新，t() 不必每次查表*/
let currentPack = ZH_LANG;

/*占位符替换：等价于 /\{(\w+)\}/g，但避免每次取词都新建正则与替换回调*/
function formatLangText(text, args) {
	const length = text.length;
	let index = 0;
	let start = 0;
	let result = "";
	let matched = false;
	while (index < length) {
		if (text.charCodeAt(index) !== 123) {
			index++;
			continue;
		}
		let end = index + 1;
		let code = end < length ? text.charCodeAt(end) : 0;
		while (end < length && ((code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95)) {
			end++;
			code = end < length ? text.charCodeAt(end) : 0;
		}
		if (end > index + 1 && code === 125) {
			matched = true;
			result += text.slice(start, index);
			const value = args[text.slice(index + 1, end)];
			result += value == null ? text.slice(index, end + 1) : String(value);
			index = end + 1;
			start = index;
			continue;
		}
		index++;
	}
	return matched ? result + text.slice(start) : text;
}

/*按指定语言取词：未注册回退 zh、缺词返回 key 本身；lang 省略用当前语言包缓存，模板含占位符时才扫描替换*/
function translate(lang, key, args) {
	const pack = lang ? LANG[lang] || ZH_LANG : currentPack;
	let text = pack[key];
	if (text === undefined) text = ZH_LANG[key];
	if (text === undefined) return key;
	if (args && text.indexOf("{") >= 0) text = formatLangText(text, args);
	return text;
}

/*取词：args.lang 指定语言，否则用当前语言；占位符 {name} 换成 args.name，缺参保留原样*/
function t(key, args) {
	return translate(args && args.lang, key, args);
}
/*--------------------------界面文案（语言包）结束-------------------------------------------------------------------------------*/

/*内置特效源表：[中文名, 名字键, 标签键]；中文名就是 StrEvent 规范标识。
  名字键给提示用（“美肤”），标签键给特效栏用（“美肤效果”）；没有独立标签的特效两者相同。
  加特效只改这一张表，名字映射与标签映射都从它派生，避免两份清单各改一遍*/
const EFFECT_ORIGINAL = ZH_LANG["effect.original"];
const EFFECT_SOURCES = [
	[EFFECT_ORIGINAL, "effect.original", "effect.original"],
	[ZH_LANG["effect.smooth"], "effect.smooth", "effect.smooth.label"],
	[ZH_LANG["effect.sketch"], "effect.sketch", "effect.sketch.label"],
	[ZH_LANG["effect.natural"], "effect.natural", "effect.natural"],
	[ZH_LANG["effect.purple"], "effect.purple", "effect.purple.label"],
	[ZH_LANG["effect.softfocus"], "effect.softfocus", "effect.softfocus.label"],
	[ZH_LANG["effect.retro"], "effect.retro", "effect.retro.label"],
	[ZH_LANG["effect.bw"], "effect.bw", "effect.bw.label"],
	[ZH_LANG["effect.lomo"], "effect.lomo", "effect.lomo"],
	[ZH_LANG["effect.brighten"], "effect.brighten", "effect.brighten"],
	[ZH_LANG["effect.fade"], "effect.fade", "effect.fade.label"],
	[ZH_LANG["effect.gray"], "effect.gray", "effect.gray.label"],
	[ZH_LANG["effect.autumn"], "effect.autumn", "effect.autumn.label"],
	[ZH_LANG["effect.woodcut"], "effect.woodcut", "effect.woodcut.label"],
	[ZH_LANG["effect.grain"], "effect.grain", "effect.grain.label"]
];

/*派生映射：StrEvent → 名字键 / 标签键，取词与解析都走 O(1) 查表，不再线性扫描*/
const EFFECT_NAME_KEY = Object.create(null);
const EFFECT_LABEL_KEY = Object.create(null);
for (let effectIndex = 0; effectIndex < EFFECT_SOURCES.length; effectIndex++) {
	const effectEntry = EFFECT_SOURCES[effectIndex];
	EFFECT_NAME_KEY[effectEntry[0]] = effectEntry[1];
	EFFECT_LABEL_KEY[effectEntry[0]] = effectEntry[2];
}

/*特效名取词：id 是 StrEvent 或外部传入的名字，命中映射就按目标语言取名（省略用当前语言），否则原样返回*/
function effectName(id, lang) {
	const key = EFFECT_NAME_KEY[id];
	return key ? translate(lang, key) : id;
}

/*特效标签：StrEvent 永远是中文标识，显示文案按目标语言现取（省略时用当前语言）；找不到原样返回*/
function effectLabel(name, lang) {
	const key = EFFECT_LABEL_KEY[name];
	return key ? translate(lang, key) : name;
}

/*触摸手势期间禁用页面下拉刷新，避免 iOS/微信把拖动识别成刷新手势后取消触摸*/
let gestureLockCount = 0;
function lockPageGesture() {
	gestureLockCount++;
	const root = document.documentElement;
	if (gestureLockCount === 1 && root) {
		if (root.classList) root.classList.add("shearphoto-touch-gesture");
		else root.className += (root.className ? " " : "") + "shearphoto-touch-gesture";
	}
}
function unlockPageGesture() {
	if (gestureLockCount < 1) return;
	gestureLockCount--;
	const root = document.documentElement;
	if (gestureLockCount === 0 && root) {
		if (root.classList) root.classList.remove("shearphoto-touch-gesture");
		else root.className = String(root.className || "").replace(/(^|\s)shearphoto-touch-gesture(?=\s|$)/g, "").replace(RE_TRIM, "");
	}
}

/*判断是否为触摸事件：部分安卓 WebView 的 touchstart 也会带 button=0，不能只看 button*/
function isTouchEvent(event) {
	return !!(event && event.touches && isNumber(event.touches.length));
}

/*取消可取消事件的浏览器默认行为，多处事件拦截共用*/
function preventDefaultEvent(event) {
	if (event && event.cancelable && isFunction(event.preventDefault)) event.preventDefault();
}

/*安全读取第一个触点：touches 为空时退回 changedTouches，避免个别安卓 WebView 抛异常*/
function firstTouchPoint(event, clientXY) {
	if (!event) return 0;
	let touch = event.touches && event.touches[0];
	if (!touch) touch = event.changedTouches && event.changedTouches[0];
	return touch ? touch[clientXY] : isNumber(event[clientXY]) ? event[clientXY] : 0;
}

function dragMousePoint(event, clientXY) {
	return event[clientXY];
}

/*拖动/拉伸统一事件模型：触摸走 touch，鼠标走 mouse；模型对象与 eveMold 数组全局固定复用*/
const DRAG_TOUCH_MOLD = {
	touch: true,
	point: firstTouchPoint,
	events: ["touchstart", "touchmove", "touchend", firstTouchPoint]
};
const DRAG_MOUSE_MOLD = {
	touch: false,
	point: dragMousePoint,
	events: ["mousedown", "mousemove", "mouseup", dragMousePoint]
};

function dragEventMold(event) {
	return isTouchEvent(event) ? DRAG_TOUCH_MOLD : DRAG_MOUSE_MOLD;
}

/*
 * 拖动处理器：鼠标与触摸移动统一按帧合并，每帧只应用最后一次坐标；
 * 拉伸手柄和移动截框共用同一套右键、双指屏蔽和结束逻辑。
 * 每次拖动需要独立的 rafId / 最后一帧坐标，不能提升为模块级函数，按 D3 用 class 承载状态。
 */
class DragMoveHandler {
	constructor(this_, apply, state) {
		this._this = this_;
		this._apply = apply;
		this._state = state;
		/*记录绑定时使用的事件数组，清理一律用记录值，避免 eveMold 被新手势覆盖后删错监听*/
		this._events = this_.eveMold;
		this._pendingEve = null;
		this._rafId = 0;
		this._frame = this._onFrame.bind(this);
	}
	_cancelFrame() {
		if (this._rafId && cancelFrame) cancelFrame(this._rafId);
		this._rafId = 0;
	}
	_onFrame() {
		/*当前帧已触发，清掉句柄后直接复用统一的补帧逻辑*/
		this._rafId = 0;
		this.flush();
	}
	flush() {
		this._cancelFrame();
		const eve = this._pendingEve;
		this._pendingEve = null;
		if (eve) this._apply(this._state, eve);
	}
	cancel() {
		this._cancelFrame();
		this._pendingEve = null;
	}
	handleEvent(eve) {
		const this_ = this._this;
		if (this_.pinchActive) return false;
		if (eve.button > 1) {
			finishDrag(this_);
			return false;
		}
		if (isTouchEvent(eve)) {
			/*没有有效触点的事件直接忽略，避免拿到 0 坐标导致截框闪跳*/
			if (!eve.touches.length && !(eve.changedTouches && eve.changedTouches.length)) return false;
			preventDefaultEvent(eve);
		} else {
			this_.selectionempty();
		}
		/*鼠标与触摸统一合并到下一帧执行，高回报率鼠标也不会在一帧内重复写 DOM*/
		this._pendingEve = eve;
		if (this._rafId) return false;
		if (requestFrame) {
			this._rafId = requestFrame(this._frame);
		} else {
			this.flush();
		}
		return false;
	}
}

/*按拉伸手柄方向与截框比例计算本帧外框尺寸，结果写入 state 复用，避免逐帧返回新数组*/
function computeCropResizeSize(instance, state, rawW, rawH) {
	const min = instance.min;
	if (!state.ratio) {
		if (state.free === "H") {
			state.width = state.startW;
			state.height = clampSize(rawH, min, state.maxH);
		} else if (state.free === "W") {
			state.width = clampSize(rawW, min, state.maxW);
			state.height = state.startH;
		} else {
			state.width = clampSize(rawW, min, state.maxW);
			state.height = clampSize(rawH, min, state.maxH);
		}
		return;
	}
	const ratio = state.ratio;
	const maxW = Math.floor(state.maxW);
	const maxH = Math.floor(state.maxH);
	let minW = min < maxW ? min : maxW;
	let minH = min < maxH ? min : maxH;
	let iW;
	let iH;
	if (state.axis === "W") {
		iW = Math.round(rawW);
		iH = Math.round(iW / ratio);
		iW = Math.round(iH * ratio);
	} else {
		iH = Math.round(rawH);
		iW = Math.round(iH * ratio);
		iH = Math.round(iW / ratio);
	}
	/*最小尺寸也要受另一条边的可用空间限制，否则比例与边界会来回拉扯*/
	minH = Math.min(minH, Math.max(1, Math.floor(maxW / ratio)));
	minW = Math.min(minW, Math.max(1, Math.floor(maxH * ratio)));
	for (let guard = 0; guard < 20; guard++) {
		if (iH > maxH) {
			iH = maxH;
			iW = Math.round(iH * ratio);
			if (iW > maxW) {
				iH = Math.max(1, Math.floor(maxW / ratio));
				iW = Math.round(iH * ratio);
			}
		} else if (iW > maxW) {
			iW = maxW;
			/*用 floor 保证回算后的宽度不会又超过 MaxW，同时保持整数比例*/
			iH = Math.max(1, Math.floor(iW / ratio));
			iW = Math.round(iH * ratio);
		} else if (iH < minH) {
			iH = minH;
			iW = Math.round(iH * ratio);
		} else if (iW < minW) {
			iW = minW;
			iH = Math.round(iW / ratio);
		} else {
			state.width = iW;
			state.height = iH;
			return;
		}
	}
	/*比例和最小/最大尺寸互相冲突时，最后再做一次独立边界限制*/
	state.width = clampSize(iW, minW, maxW);
	state.height = clampSize(iH, minH, maxH);
}

/*按本次拉伸的锚点与图片边界计算截框位置，位置有变化时才写 DOM，双轴变化合并成一次写入*/
function applyCropResizePosition(instance, state, width, height) {
	const oldLeft = instance.formLeft;
	const oldTop = instance.formTop;
	let left = oldLeft;
	let top = oldTop;
	if (state.strLL === "LL") left = Math.round(state.startLeft + state.startW - width);
	else if (state.strLL === "ML") left = state.startLeft + (state.startW - width) / 2;
	if (state.strTT === "TT") top = Math.round(state.startTop + state.startH - height);
	else if (state.strTT === "MT") top = state.startTop + (state.startH - height) / 2;
	/*拉伸过程中位置可能被顶出图片，统一夹回图片范围*/
	left = clampRange(left, 0, instance.relatW - width);
	top = clampRange(top, 0, instance.relatH - height);
	const leftChanged = left !== oldLeft;
	const topChanged = top !== oldTop;
	if (!leftChanged && !topChanged) return;
	instance.formLeft = left;
	instance.formTop = top;
	const parent = state.formParent;
	if (leftChanged && topChanged) state.html5.setLT(parent, left + "px", top + "px");
	else if (leftChanged) state.html5.setL(parent, left + "px");
	else state.html5.setT(parent, top + "px");
}

/*拉伸拖动逐帧处理：原 DomMove 内闭包，按显式 state 传参提升为共享函数*/
function applyCropResizeDrag(state, eve) {
	const this_ = state.this_;
	if (this_.pinchActive) return false;
	const point = state.point;
	const rawW = state.pnw * (point(eve, "clientX") - state.disX);
	const rawH = state.pnh * (point(eve, "clientY") - state.disY);
	computeCropResizeSize(this_, state, rawW, rawH);
	/*兜底：比例循环或半像素修正后，截框尺寸仍不能超过图片*/
	const width = Math.min(state.width, this_.relatW);
	const height = Math.min(state.height, this_.relatH);
	applyCropResizePosition(this_, state, width, height);
	/*位置已被拉伸修改，同步记录，避免下次缩放跳回旧位置*/
	this_.saveL = this_.formLeft + this_.relatL;
	this_.saveT = this_.formTop + this_.relatT;
	this_._cropRestore = false;
	this_.formAllW = width;
	this_.formAllH = height;
	const mdouble = state.mdouble;
	this_.formW = CropBox.inner(width, mdouble);
	this_.formH = CropBox.inner(height, mdouble);
	setFormSize(this_, this_.formW, this_.formH);
	this_.MovePhoto(true, 0, 0);
	return false;
}

/*移动组件拖动逐帧处理：原 DomMove 内闭包，按显式 state 传参提升为共享函数*/
function applyMoveDivDrag(state, eve) {
	const this_ = state.this_;
	if (this_.pinchActive) return false;
	const point = state.point;
	const iL = clampRange(point(eve, "clientX") - state.disX, -state.shifting[0], state.maxL);
	const iT = clampRange(point(eve, "clientY") - state.disY, -state.shifting[1], state.maxT);
	state.html5.setLT(state.argform, iL + "px", iT + "px");
	const moveFun = state.MoveFun;
	if (state.MoveCtx) moveFun(state.MoveCtx, iL, iT, state.MoveScale);
	else moveFun(iL, iT, state.MoveScale);
	return false;
}

/*移除已绑定的拖动结束监听并释放页面手势锁；旧手势残留与正常结束共用*/
function detachDragEnd(this_, up) {
	const events = up._events;
	if (up._pageLocked) {
		up._pageLocked = false;
		unlockPageGesture();
	}
	this_.delEvent(document, events[2], up);
	this_.delEvent(window, events[2], up);
	this_.delEvent(window, "blur", up);
	if (events[0] === "touchstart") this_.delEvent(document, "touchcancel", up);
}

/*绑定拖动结束事件：document / window 双绑，触摸同时锁页面手势*/
function bindDragEnd(this_) {
	const events = this_.eveMold;
	if (this_.DomUpEve) detachDragEnd(this_, this_.DomUpEve);
	const up = this_.DomUpEve = this_.DomUp();
	up._events = events;
	this_.addEvent(document, events[2], up);
	this_.addEvent(window, events[2], up);
	this_.addEvent(window, "blur", up);
	if (events[0] === "touchstart") {
		up._pageLocked = true;
		lockPageGesture();
		this_.addEvent(document, "touchcancel", up);
	}
}

/*登记本次拖动的移动处理器并绑定 document 移动监听*/
function attachDragMove(this_, move) {
	this_.DomMoveEve = move;
	this_.addEvent(document, move._events[1], move);
}

/*取消进行中的拖动移动监听与待执行帧，供解绑、重启手势与销毁共用；
  keepListener=true 用于销毁前已统一解绑文档监听的情况，只取消帧不再重复 off*/
function cancelDragMove(this_, keepListener) {
	const move = this_.DomMoveEve;
	if (!move) return;
	/*取消合并到下一帧的残留移动，避免解绑后旧坐标仍写回 DOM*/
	move.cancel();
	if (keepListener !== true) this_.delEvent(document, move._events[1], move);
}

/*解绑拖动事件并解除触摸手势锁，结束后不再响应残留事件*/
function unbindDrag(this_) {
	const up = this_.DomUpEve;
	cancelDragMove(this_);
	if (up) detachDragEnd(this_, up);
	this_.DomMoveEve = false;
	this_.DomUpEve = false;
}

/*解绑截框/移动组件的拖拽与缩放监听，换图、重选、重置共用*/
function releaseCropDrag(this_) {
	unbindDrag(this_);
	if (this_.MoveDiv) unbindDrag(this_.MoveDiv);
	if (isFunction(this_.MoveDivEve)) {
		this_.MoveDivEve();
		this_.MoveDivEve = false;
	}
	if (isFunction(this_.zoomEve)) {
		this_.zoomEve();
		this_.zoomEve = false;
	}
}

/*事件监听器判定：支持函数与带 handleEvent 的监听对象（class 处理器实例）*/
function isEventListener(handler) {
	return isFunction(handler) || !!(handler && isFunction(handler.handleEvent));
}

/*监听选项归一成捕获标记：on/off 与登记表清理三处共用同一套判断*/
function eventCapture(options) {
	return isBoolean(options) ? options : !!(options && options.capture);
}

/*DOM 事件工具：支持单事件与事件映射，统一走 addEventListener/removeEventListener：
  on(target, "click", handler, options)
  on(target, { click: handler, change: [handler, options] }, options)
  off(target, "click", handler, options)
  off(target, { click: handler, change: [handler, options] }, options)
  records 为实例监听登记表：传入时统一记录/清理，避免 addEvent/delEvent 再重复遍历事件映射。
  触摸事件未显式传 options 时默认 passive:false，避免 iOS 拖动页面跟着滚动*/
function on(target, type, handler, options, records) {
	if (!target || !isFunction(target.addEventListener)) return false;
	if (isObject(type)) {
		const baseOptions = handler;
		const keys = Object.keys(type);
		let bound = false;
		for (let i = 0; i < keys.length; i++) {
			const event = keys[i], value = type[event];
			if (isEventListener(value)) {
				bound = on(target, event, value, baseOptions, records) || bound;
			} else if (isArray(value) && isEventListener(value[0])) {
				bound = on(target, event, value[0], value.length > 1 ? value[1] : baseOptions, records) || bound;
			}
		}
		return bound;
	}
	if (!isEventListener(handler)) return false;
	if (options !== undefined) {
		try {
			target.addEventListener(type, handler, options);
		} catch (e) {
			if (!isObject(options)) return false;
			target.addEventListener(type, handler, !!options.capture);
		}
	} else if (type === "touchstart" || type === "touchmove") {
		try {
			target.addEventListener(type, handler, { passive: false });
		} catch (e) {
			target.addEventListener(type, handler, false);
		}
	} else {
		target.addEventListener(type, handler, false);
	}
	if (records) records.push({ obj: target, type: type, fun: handler, options: options });
	return true;
}

function off(target, type, handler, options, records) {
	if (isObject(type)) {
		const baseOptions = handler;
		const keys = Object.keys(type);
		for (let i = 0; i < keys.length; i++) {
			const event = keys[i], value = type[event];
			if (isEventListener(value)) off(target, event, value, baseOptions, records);
			else if (isArray(value) && isEventListener(value[0])) off(target, event, value[0], value.length > 1 ? value[1] : baseOptions, records);
		}
		return;
	}
	if (!isEventListener(handler)) return;
	const capture = eventCapture(options);
	if (target && isFunction(target.removeEventListener)) {
		target.removeEventListener(type, handler, capture);
	}
	if (!records || !records.length) return;
	for (let i = records.length - 1; i >= 0; i--) {
		const rec = records[i];
		if (rec.obj === target && rec.type === type && rec.fun === handler && eventCapture(rec.options) === capture) {
			records.splice(i, 1);
		}
	}
}

/*一次性 load / error 双监听处理器：对象监听替代每次新建两个闭包，触发后自动解绑*/
class LoadErrorHandler {
	constructor(obj, onLoad, onError) {
		this._obj = obj;
		this._onLoad = onLoad;
		this._onError = onError;
		this._done = false;
	}
	handleEvent(event) {
		if (this._done) return;
		this._done = true;
		const obj = this._obj;
		off(obj, "load", this);
		off(obj, "error", this);
		if (event && event.type === "error") this._onError.call(obj, obj, event);
		else this._onLoad.call(obj, obj, event);
	}
}
/*一次性 load / error 双监听：任一事件触发后自动解绑两个监听，临时对象与回调不长期相互持有*/
function bindLoadError(obj, onLoad, onError) {
	if (!obj || !isFunction(obj.addEventListener)) return;
	const handler = new LoadErrorHandler(obj, onLoad, onError);
	on(obj, "load", handler);
	on(obj, "error", handler);
}

/*拖拽按下公共前导：阻止默认行为、过滤双指/空触点、记录事件模式与起点坐标。
  返回 null 表示本次按下应忽略；active=false 表示非左键需走结束流程*/
function dragGestureStart(this_, event) {
	/*保存期间不启动裁剪拖动，不拦截默认行为，页面仍可正常滚动*/
	if (this_._saving) return null;
	const mold = dragEventMold(event);
	preventDefaultEvent(event);
	/*双指手势交给 bindPinch，异常空触点直接忽略*/
	if (mold.touch && event.touches.length !== 1) return null;
	this_.eveMold = mold.events;
	return {
		clientX: mold.point(event, "clientX"),
		clientY: mold.point(event, "clientY"),
		active: mold.touch || event.button < 2
	};
}

/*拖拽结束处理器：先补最后一帧，再执行可选清理，最后解绑；document/window 双绑只生效一次。
  done 状态与实例每次拖动独立，不能提升为模块级函数，按 D3 用 class 承载；DOM 监听直接注册该对象（handleEvent）*/
function afterCropDragEnd(this_) {
	if (isFunction(this_.arg.UpFun)) this_.arg.UpFun();
	this_.DelPointerShape();
}

class DragEndHandler {
	constructor(this_, afterFlush = noop) {
		if (!isFunction(afterFlush)) throw new TypeError("afterFlush 必须是函数");
		this._this = this_;
		this._afterFlush = afterFlush;
		this._done = false;
		this._pageLocked = false;
		/*记录绑定时使用的事件数组，清理一律用记录值*/
		this._events = null;
	}
	handleEvent() {
		return this.finish();
	}
	finish() {
		if (this._done) return false;
		this._done = true;
		const this_ = this._this;
		/*先把合并到下一帧、还没执行的最后一次移动补上，避免松手停在上一帧*/
		if (this_.DomMoveEve) this_.DomMoveEve.flush();
		this._afterFlush(this_);
		unbindDrag(this_);
		return false;
	}
}

/*结束本次拖动：已登记 DomUpEve 时直接复用它，避免重复创建处理器*/
function finishDrag(this_) {
	const handler = this_.DomUpEve;
	if (handler) return handler.finish();
	if (this_.DomMoveEve) this_.DomMoveEve.flush();
	unbindDrag(this_);
	return false;
}

/*区间夹紧统一入口：上限优先，与各处原有夹紧身序一致*/
function clampRange(value, min, max) {
	return Math.min(Math.max(value, min), max);
}

/*尺寸夹紧：最小值不能突破当前方向可用空间，否则截框会被顶出图片*/
function clampSize(value, min, max) {
	const floor = min < max ? min : max;
	return value > max ? max : value < floor ? floor : value;
}

/*八向拉伸手柄配置：新增方向只需加一行。
  pnw/pnh 坐标方向；ll/tt 锚点模式（NO 固定、LL/TT 对边锚定、ML/MT 中心锚定）；
  maxW/maxH 可用空间算法；axis 比例模式主驱动边；free 自由模式可动方向；cursor 指针样式*/
const RESIZE_HANDLES = {
	BottomRight: { pnw: 1, pnh: 1, ll: "NO", tt: "NO", maxW: "right", maxH: "bottom", axis: "H", free: "WH", cursor: "nw-resize" },
	TopRight: { pnw: 1, pnh: -1, ll: "NO", tt: "TT", maxW: "right", maxH: "top", axis: "H", free: "WH", cursor: "ne-resize" },
	Bottomleft: { pnw: -1, pnh: 1, ll: "LL", tt: "NO", maxW: "left", maxH: "bottom", axis: "H", free: "WH", cursor: "ne-resize" },
	Topleft: { pnw: -1, pnh: -1, ll: "LL", tt: "TT", maxW: "left", maxH: "top", axis: "H", free: "WH", cursor: "nw-resize" },
	Topmiddle: { pnw: 1, pnh: -1, ll: "ML", tt: "TT", maxW: "centerW", maxH: "top", axis: "H", free: "H", cursor: "n-resize" },
	leftmiddle: { pnw: -1, pnh: -1, ll: "LL", tt: "MT", maxW: "left", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Rightmiddle: { pnw: 1, pnh: 1, ll: "NO", tt: "MT", maxW: "right", maxH: "centerH", axis: "W", free: "W", cursor: "e-resize" },
	Bottommiddle: { pnw: 1, pnh: 1, ll: "ML", tt: "NO", maxW: "centerW", maxH: "bottom", axis: "H", free: "H", cursor: "n-resize" }
};

/*按锚点模式计算该方向可用空间：边距 / 对边距离 / 中心对称扩展*/
function resizeMaxSpace(mode, left, top, w, h, relatW, relatH) {
	switch (mode) {
		case "right": return relatW - left;
		case "left": return left + w;
		case "centerW": return Math.min(left, relatW - left - w) * 2 + w;
		case "bottom": return relatH - top;
		case "top": return top + h;
		case "centerH": return Math.min(top, relatH - top - h) * 2 + h;
	}
}

function shearClone(source) {
	const target = {};
	let key;
	for (key in source) {
		if (Object.prototype.hasOwnProperty.call(source, key)) {
			target[key] = source[key];
		}
	}
	return target;
}

/*数值解析：Symbol 等无法隐式转成字符串的输入统一回退 NaN，避免 parseFloat 抛异常*/
function safeParseFloat(value) {
	if (isSymbol(value)) return NaN;
	return parseFloat(value);
}

/*相册项地址：字符串直接用，对象取 src / url；只去首尾空白，不拼任何前缀*/
function albumAddress(item, key) {
	const value = isString(item) ? item : item && item[key];
	return isString(value) ? value.replace(RE_TRIM, "") : "";
}

/*创建离屏 canvas 并一次设好尺寸：宽高必须在取上下文前赋值，避免画布被重置*/
function createCanvas(width, height) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	return canvas;
}

/*圆角类名：基础类 + 同名前缀的 -round 修饰类，预览格与完成页共用同一套规则*/
function withRoundClass(base, round) {
	return round ? `${base} ${base}-round` : base;
}

/*HTML 属性转义表：模块级复用，避免每次替换都新建映射对象*/
const HTML_ESCAPE_MAP = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;"
};
function escapeHtmlChar(ch) {
	return HTML_ESCAPE_MAP[ch];
}
/*转义写入 HTML 属性的配置值，避免相册地址里的引号破坏结构或注入标签*/
function escapeAttribute(value) {
	return String(value == null ? "" : value).replace(RE_HTML_ESCAPE, escapeHtmlChar);
}

/*错误明细里的地址：data URL 可能非常长，只保留前缀，避免错误对象占用大量内存*/
function errorUrlText(url) {
	const text = String(url || "");
	return /^data:/i.test(text) && text.length > 96 ? text.slice(0, 96) + "..." : text;
}

/*HEIC / HEIF 判断：优先看 MIME，部分浏览器会给空类型或 application/octet-stream，需要同时看扩展名*/
function isHeicType(type) {
	return /^image\/hei[cf](-sequence)?$/i.test(String(type || ""));
}

function isHeicName(name) {
	return /\.(heic|heif|hif|heics|heifs)$/i.test(String(name || ""));
}

/*扩展名 ↔ MIME：导入识别与保存命名共用一张表，模块级只建一次，反向表由它派生*/
const EXT_TO_MIME = Object.assign(Object.create(null), {
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	jpe: "image/jpeg",
	jfif: "image/jpeg",
	png: "image/png",
	gif: "image/gif",
	webp: "image/webp",
	avif: "image/avif",
	avifs: "image/avif",
	jxl: "image/jxl",
	apng: "image/apng",
	bmp: "image/bmp",
	heic: "image/heic",
	heif: "image/heif",
	hif: "image/heic",
	heics: "image/heic",
	heifs: "image/heic"
});

const MIME_TO_EXT = (function() {
	const map = Object.create(null);
	Object.keys(EXT_TO_MIME).forEach(function(ext) {
		const mime = EXT_TO_MIME[ext];
		if (!map[mime]) map[mime] = ext === "jpg" ? "jpeg" : ext;
	});
	/*与历史输出保持一致的别名*/
	map["image/jpg"] = "jpeg";
	map["image/avif-sequence"] = "avif";
	map["image/x-jxl"] = "jxl";
	map["image/x-ms-bmp"] = "bmp";
	map["image/heic-sequence"] = "heic";
	map["image/heif-sequence"] = "heif";
	return map;
})();

/*根据扩展名推断 MIME；部分浏览器对 AVIF / JXL 等格式会返回空类型或 octet-stream*/
function getImageTypeByName(name) {
	const match = String(name || "").toLowerCase().match(RE_EXT),
		ext = match ? match[1] : "";
	return EXT_TO_MIME[ext] || "";
}

function getImageExtension(name) {
	const match = String(name || "").split(RE_URL_SUFFIX)[0].toLowerCase().match(RE_EXT);
	return match ? match[1] : "";
}

function getExtensionByType(type) {
	return MIME_TO_EXT[String(type || "").toLowerCase()] || "";
}

/*把 imageTypes 配置统一成小写扩展名数组；false / 空值 / * 表示全部支持*/
function normalizeImageTypes(value) {
	let list;
	const result = [];
	const unique = [];
	const seen = {};
	let i;
	let item;
	if (value === false || value == null || value === "") return false;
	if (isString(value)) list = value.split(",");
	else if (isArray(value)) list = value;
	else return false;
	for (i = 0; i < list.length; i++) {
		item = normalizeMimeType(String(list[i] == null ? "" : list[i])).replace(/^\./, "");
		if (!item) continue;
		if (item === "*" || item === "image/*") return false;
		if (item.indexOf("image/") === 0) item = getExtensionByType(item) || item;
		if (item === "jpg" || item === "jpeg" || item === "jpe" || item === "jfif") {
			result.push("jpg", "jpeg", "jpe", "jfif");
		} else if (item === "heic" || item === "heif" || item === "hif" || item === "heics" || item === "heifs") {
			result.push("heic", "heif", "hif", "heics", "heifs");
		} else if (item === "avif" || item === "avifs") {
			result.push("avif", "avifs");
		} else {
			result.push(item);
		}
	}
	for (i = 0; i < result.length; i++) {
		if (!seen[result[i]]) {
			seen[result[i]] = true;
			unique.push(result[i]);
		}
	}
	return unique.length ? unique : false;
}

/*从允许列表中移除排除类型，返回新数组；空数组表示所有类型都被排除*/
function subtractImageTypes(allowed, exclude) {
	const result = [];
	let i;
	for (i = 0; i < allowed.length; i++) {
		if (!exclude.includes(allowed[i])) result.push(allowed[i]);
	}
	return result;
}

/*输出尺寸上限数组：每项表示一张图的宽和高上限，0 表示该张不限制；数组长度就是输出数量。
  init 已校验 saveImgDimension 非空，这里只做数值归一化，不再准备默认值*/
function normalizeSaveImgDimension(value) {
	let list;
	const result = [];
	let i;
	let item;
	if (isNumber(value)) {
		return isFinite(value) && value > 0 ? [Math.round(value)] : [0];
	}
	list = isString(value) ? value.split(",") : value;
	for (i = 0; i < list.length; i++) {
		item = safeParseFloat(list[i]);
		if (!isFinite(item) || item < 0) item = 0;
		result.push(item > 0 ? Math.round(item) : 0);
	}
	return result;
}

/*按 saveImgDimension 顺序计算每档目标尺寸；每档独立计算，不受顺序影响*/
function planSaveImgDimension(baseW, baseH, limits, pair) {
	const plan = [];
	let i;
	let limit;
	let size;
	baseW = Math.max(1, Math.round(safeParseFloat(baseW) || 1));
	baseH = Math.max(1, Math.round(safeParseFloat(baseH) || 1));
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		size = getOutputSize(baseW, baseH, limit, pair);
		plan.push({
			width: size.width,
			height: size.height,
			limit: limit
		});
	}
	return plan;
}

/*按上限算单档输出宽高：只缩不放，比例对推导；和 CtxDrawImage 内部计算保持一致*/
function getOutputSize(baseW, baseH, limit, pair) {
	const size = fitSizeFromBase(baseW, baseH, pair, limit);
	return {
		width: size[0],
		height: size[1]
	};
}

/*释放画布位图，避免大图长期占用内存*/
function releaseCanvas(canvas) {
	if (canvas) canvas.width = canvas.height = 0;
}

/*取最大实际输出上限；0 表示不限制，按原生尺寸处理*/
function maxOutputLimit(limits) {
	let i, limit, max = 0;
	for (i = 0; i < limits.length; i++) {
		limit = safeParseFloat(limits[i]) || 0;
		if (limit <= 0) return 0;
		if (limit > max) max = limit;
	}
	return max;
}

/*取基准档上限：native = 原生尺寸；其余值统一按最大实际输出档*/
function getBaseLimit(arg, limits) {
	return arg && arg.baseTier === "native" ? 0 : maxOutputLimit(limits);
}

/*输出尺寸的复用键*/
function outputKey(width, height) {
	return `${width}x${height}`;
}

/*保存地址解析：外部调用可传 uploadUrl 临时覆盖 init 配置；localSave 模式不需要地址*/
function resolveSaveUrl(arg, uploadUrl) {
	const url = isString(uploadUrl) ? uploadUrl.replace(RE_TRIM, "") : "";
	return url || arg.uploadUrl;
}

/*按 saveImgDimension 顺序执行：目标尺寸相同才复用，和顺序无关*/
function runOutputLimits(limits, baseW, baseH, pair, produce, done) {
	const plan = planSaveImgDimension(baseW, baseH, limits, pair);
	const outputs = [];
	const generated = Object.create(null);
	let index = 0;

	function step() {
		let target, key, cached;
		/*复用步骤用循环推进，避免档位很多时递归加深调用栈*/
		while (index < limits.length) {
			target = plan[index];
			key = outputKey(target.width, target.height);
			cached = generated[key];
			if (cached) {
				outputs.push({
					blob: cached.blob,
					width: cached.width,
					height: cached.height,
					reused: true
				});
				index++;
				continue;
			}
			produce(target, function(output) {
				/*按实际输出尺寸登记，只有后续目标尺寸完全一致时才复用*/
				generated[outputKey(output.width, output.height)] = output;
				outputs.push(output);
				index++;
				step();
			});
			return;
		}
		done(outputs);
	}

	step();
}

/*支持透明通道的图片格式：这些输出不能铺白底，否则 alpha 会被抹掉*/
const ALPHA_IMAGE_TYPES = {
	"image/png": true,
	"image/apng": true,
	"image/webp": true,
	"image/gif": true,
	"image/avif": true,
	"image/avif-sequence": true,
	"image/jxl": true,
	"image/x-jxl": true,
	"image/heic": true,
	"image/heif": true,
	"image/heic-sequence": true,
	"image/heif-sequence": true,
	/*32 位 BMP 可带 alpha；浏览器不支持编码时会回退成 PNG*/
	"image/bmp": true,
	"image/x-ms-bmp": true
};

/*输出格式是否支持透明通道：支持 alpha 的格式保留透明，其余（如 JPEG）必须铺白压平*/
function outputKeepsAlpha(type) {
	type = normalizeMimeType(type);
	return ALPHA_IMAGE_TYPES[type] === true;
}

/*不支持 alpha 的输出统一用白底压平；底色和绘制方式只在这里维护*/
const OPAQUE_FILL = "#FFFFFF";

function fillOpaqueBackground(ctx, width, height, keepAlpha) {
	if (keepAlpha) return;
	ctx.fillStyle = OPAQUE_FILL;
	ctx.fillRect(0, 0, width, height);
}

/*当前实例的输出是否需要保留透明，调用方不再直接依赖 ImagesType 字段*/
function outputAlphaEnabled(html5) {
	return !!(html5 && outputKeepsAlpha(html5.ImagesType));
}

/*保存流程复用的常量与轻量工具：旋转映射、提交字段黑名单、尺寸兜底与 Blob 判断*/
const SEND_ROTATION_MAP = Object.assign(Object.create(null), {
	1: 270,
	2: 180,
	3: 90,
	90: 270,
	180: 180,
	270: 90
});
const BUILTIN_SUBMIT_FIELDS = Object.assign(Object.create(null), {
	shearphotoiw: true,
	shearphotoih: true,
	shearphotofw: true,
	shearphotofh: true,
	shearphotop: true,
	upImg: true
});

function isBlobOrFile(value) {
	const type = objectToString.call(value);
	return type === "[object Blob]" || type === "[object File]";
}

/*saveImgType 归一化：全局只认 "jpg"/"png"/"auto"（"jpeg" 等同 jpg），对象按源格式映射；
  非法值返回 false，由 init 回退 defaults.saveImgType，不再在这里重复写默认值*/
function normalizeSaveImgType(value) {
	const map = Object.create(null);
	let key;
	let target;
	let has = false;
	if (isString(value)) return normalizeSaveImgTarget(value);
	if (!isPlainObject(value)) return false;
	for (key in value) {
		if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
		const sourceKey = saveImgSourceKey(key);
		if (!sourceKey) continue;
		target = normalizeSaveImgTarget(value[key]);
		if (!target) continue;
		map[sourceKey] = target;
		has = true;
	}
	return has ? map : false;
}

/*saveImgType 的目标值：只认 jpg / png / auto，"jpeg" 等同 jpg*/
function normalizeSaveImgTarget(value) {
	let text = isString(value) ? value.toLowerCase().replace(RE_TRIM, "") : "";
	if (text === "jpeg") text = "jpg";
	return text === "jpg" || text === "png" || text === "auto" ? text : false;
}

/*saveImgType 的源格式键：mime 或扩展名统一成小写扩展名，jpeg / jpe 归一成 jpg，heif 系列归一成 heic*/
function saveImgSourceKey(source) {
	const text = normalizeMimeType(source);
	const ext = text.indexOf("image/") === 0 ? getExtensionByType(text) : text.replace(/^\./, "");
	if (ext === "jpeg" || ext === "jpe" || ext === "jfif") return "jpg";
	if (ext === "heif" || ext === "hif" || ext === "heics" || ext === "heifs") return "heic";
	return ext;
}

/*按 saveImgType 计算强制输出格式：返回 "jpg" / "png"，false 表示跟随源格式；
  对象里的 "*" 匹配未列出的源格式，精确键与显式 "auto" 优先*/
function resolveForcedSaveType(arg, sourceType) {
	const rule = arg && arg.saveImgType;
	let key;
	let target;
	if (!rule || rule === "auto") return false;
	if (isString(rule)) return rule === "jpg" || rule === "png" ? rule : false;
	key = saveImgSourceKey(sourceType);
	target = key && Object.prototype.hasOwnProperty.call(rule, key) ? rule[key] : rule["*"];
	return target === "jpg" || target === "png" ? target : false;
}

/*强制格式对应的输出 MIME；未强制时原样返回兜底 MIME*/
function saveImgMime(forced, fallback) {
	return forced === "png" ? "image/png" : forced === "jpg" ? "image/jpeg" : fallback;
}

/*auto 模式下按源格式决定默认输出：PNG / APNG 保持 PNG 透明，WebP / GIF 保持自身，其余转 JPEG*/
function defaultSaveMime(sourceType) {
	const type = normalizeMimeType(sourceType);
	if (type === "image/png" || type === "image/apng") return "image/png";
	if (type === "image/webp" || type === "image/gif") return type;
	return "image/jpeg";
}

/*切断当前 GIF 动画源：统一走 releaseGifSource（含 blob: 地址撤销与 BOLBID 清理）；freeze 为 true 时标记加载后冻结第一帧*/
function detachGifAnimation(instance, freeze) {
	releaseGifSource(instance);
	if (freeze) instance._freezeGifFirstFrame = true;
}

/*强制静态 GIF 冻结首帧：直接 canvas.toBlob 产出静态 PNG Blob，避免 base64 常驻；
  跨域污染（toBlob 抛错/返回 null）回退原地址；无 canvas.toBlob 的老浏览器走 dataURL 兜底。*/
function freezeGifFirstFrameBlob(image, fallbackUrl) {
	return new Promise(function(resolve) {
		let canvas = null;
		try {
			canvas = createCanvas(Math.max(1, image.naturalWidth || image.width || 1), Math.max(1, image.naturalHeight || image.height || 1));
			canvas.getContext("2d").drawImage(image, 0, 0);
		} catch (error) {
			if (canvas) releaseCanvas(canvas);
			resolve({ blob: false, url: fallbackUrl });
			return;
		}
		if (isFunction(canvas.toBlob)) {
			let settled = false;
			try {
				canvas.toBlob(function(blob) {
					if (settled) return;
					settled = true;
					releaseCanvas(canvas);
					resolve(blob ? { blob: blob, url: "" } : { blob: false, url: fallbackUrl });
				}, "image/png");
				return;
			} catch (error) {}
			if (!settled) {
				settled = true;
				releaseCanvas(canvas);
				resolve({ blob: false, url: fallbackUrl });
			}
			return;
		}
		/*无 toBlob 老浏览器兜底*/
		let url = "";
		try { url = canvas.toDataURL("image/png"); } catch (error) { url = ""; }
		releaseCanvas(canvas);
		resolve({ blob: false, url: url || fallbackUrl });
	});
}

/*强制静态 GIF 冻结结果落地：直接拿静态 PNG Blob 建唯一 objectURL，并同步原图/预览字段。
  frozen = { blob: Blob|false, url: string|false }；返回最终可加载地址，
  跨域污染（blob=false 且 url=原 GIF 地址）时回退原地址。*/
function applyFrozenGifFrame(instance, image, frozen) {
	const html5 = instance && instance.HTML5;
	const URLFun = html5 && (html5.URL || window.URL);
	const inputBlob = frozen && isBlobOrFile(frozen.blob) ? frozen.blob : false;
	const inputUrl = frozen && isString(frozen.url) ? frozen.url : (isString(frozen) ? frozen : false);
	if (!html5) return inputBlob || inputUrl || false;
	let blob = inputBlob;
	/*老浏览器 dataURL 兜底（现代浏览器 frozen.blob 直接存在，不走 dataUrlToBlob）*/
	if (!blob && isString(inputUrl) && inputUrl.indexOf("data:image/") === 0) {
		try { blob = dataUrlToBlob(inputUrl, "image/png"); } catch (error) { blob = false; }
	}
	if (!blob) {
		/*跨域污染回退原 URL（或极端转换失败）：只同步预览包，不创建 blob*/
		setPreviewPackage(html5, inputUrl || false, inputUrl || false);
		return inputUrl || false;
	}
	const frozenBlobUrl = createBlobUrl(URLFun, blob);
	if (!frozenBlobUrl) {
		setPreviewPackage(html5, inputUrl || false, inputUrl || false);
		return inputUrl || false;
	}
	const oldSource = html5.originalSource;
	const originalPackage = html5.originalPackage || false;
	/*撤销旧 GIF 的临时 blob URL（dataURL GIF / 本地转码生成）；远端 http(s) 原地址不撤销*/
	if (html5.originalObjectUrl) revokeBlobUrl(URLFun, oldSource);
	/*兜底：若旧 _gifUrl 仍指向另一个 blob: 地址，也一并撤销（正常 detachGifAnimation 已清空）*/
	const oldGifUrl = instance._gifUrl;
	if (oldGifUrl !== oldSource) revokeBlobUrl(URLFun, oldGifUrl);
	/*强制静态还没进入编辑，理论上无特效地址；若残留则只清特效 Blob 引用，不误伤其他 URL*/
	if (html5.BOLBIDBlob) releaseBlobUrl(html5);
	html5.BOLBID = false;
	html5.BOLBIDBlob = false;
	html5.originalSource = frozenBlobUrl;
	html5.originalObjectUrl = true;
	html5.originalPackage = originalPackage || blob;
	html5.originalWidth = Math.max(0, Math.round(safeParseFloat(image && (image.naturalWidth || image.width)) || 0)) || html5.originalWidth;
	html5.originalHeight = Math.max(0, Math.round(safeParseFloat(image && (image.naturalHeight || image.height)) || 0)) || html5.originalHeight;
	html5.previewBlob = false;
	html5.previewObjectUrl = false;
	html5.separateOriginal = false;
	setPreviewPackage(html5, blob, frozenBlobUrl);
	/*交给 onload 在 enterEditStage 之后把 loader Image 切到这个静态 URL*/
	instance._frozenGifUrl = frozenBlobUrl;
	return frozenBlobUrl;
}

/*从源图/源帧裁出基准档画布；limit = 0 表示原生尺寸*/
function cropBaseCanvas(html5, instance, send, source, sourceW, sourceH, keepAlpha, limit) {
	const canvas = document.createElement("canvas");
	try {
		html5.CtxDrawImage(canvas.getContext("2d"), shearClone(send), canvas, instance, source, !!keepAlpha, limit || 0, sourceW, sourceH);
	} catch (error) {
		releaseCanvas(canvas);
		throw error;
	}
	return canvas;
}

/*把画布编码成 Blob；优先 toBlob，失败回退 toDataURL*/
function encodeCanvasBlob(html5, instance, canvas, success, fail) {
	const width = canvas.width,
		height = canvas.height,
		type = html5.ImagesType,
		quality = instance.arg.saveImgQuality;

	function fallback() {
		try {
			success(html5.FormBlob(canvas.toDataURL(type, quality)), width, height);
		} catch (error) {
			fail(error);
		}
	}
	if (isFunction(canvas.toBlob)) {
		try {
			canvas.toBlob(function(blob) {
				if (blob) {
					success(blob, width, height);
				} else {
					fallback();
				}
			}, type, quality);
		} catch (error) {
			fail(error);
		}
	} else {
		fallback();
	}
}

/*输出比例口径：比例对 {a, b} 的 a/b 即输出宽:高，全链路统一按比例对推导尺寸*/
const RATIO_PAIR_MAX_DENOMINATOR = 100;
const RATIO_PAIR_EPSILON = 1e-6;

/*最大公约数*/
function gcdInt(a, b) {
	a = Math.abs(Math.round(a));
	b = Math.abs(Math.round(b));
	while (b) {
		const t = a % b;
		a = b;
		b = t;
	}
	return a || 1;
}

/*比例对写入指定对象：未传入时新建，高频路径可复用对象*/
function writeRatioPair(out, a, b) {
	if (!out) return { a: a, b: b };
	out.a = a;
	out.b = b;
	return out;
}

/*配置比例转约分整数对：在分母上限内找误差不超过容差的最简分数，找不到则保留浮点比例*/
function ratioPairFromNumber(p, out) {
	for (let d = 1; d <= RATIO_PAIR_MAX_DENOMINATOR; d++) {
		const n = Math.round(p * d);
		if (n > 0 && Math.abs(p * d - n) <= RATIO_PAIR_EPSILON * d) {
			const g = gcdInt(n, d);
			return writeRatioPair(out, n / g, d / g);
		}
	}
	return writeRatioPair(out, p, 1);
}

/*规范比例对：配置了锁定比例取配置值，自由比例取截框整数外框约分；宽高无效时按 1:1*/
function resolveRatioPair(proportion, frameW, frameH, out) {
	const p = safeParseFloat(proportion);
	if (p > 0 && isFinite(p)) return ratioPairFromNumber(p, out);
	frameW = Math.round(safeParseFloat(frameW) || 0);
	frameH = Math.round(safeParseFloat(frameH) || 0);
	if (frameW > 0 && frameH > 0) {
		const g = gcdInt(frameW, frameH);
		return writeRatioPair(out, frameW / g, frameH / g);
	}
	return writeRatioPair(out, 1, 1);
}

/*从 sendArray 取比例对：优先用采样写入的 RW/RH；外部构造的 sendArray 按 P 或 IW:IH 推导*/
function ratioPairOf(send) {
	if (send.RW > 0 && send.RH > 0) return { a: send.RW, b: send.RH };
	return resolveRatioPair(send.P, send.IW, send.IH);
}

/*正数优先：非法或非正数回退到调用方给的有效值*/
function positiveNumberOr(value, fallback) {
	const number = safeParseFloat(value);
	return isFinite(number) && number > 0 ? number : fallback;
}

/*全链路唯一尺寸公式：长边只缩不放并取整一次，短边按比例对推导，方向以比例对为准*/
function fitSizeFromBase(baseW, baseH, pair, limit) {
	baseW = Math.max(1, positiveNumberOr(baseW, 1));
	baseH = Math.max(1, positiveNumberOr(baseH, 1));
	const wide = pair.a >= pair.b;
	const longPart = wide ? pair.a : pair.b;
	const shortPart = wide ? pair.b : pair.a;
	let longSide = Math.max(baseW, baseH);
	if (limit > 0 && longSide > limit) longSide = limit;
	longSide = Math.max(1, Math.round(longSide));
	const shortSide = Math.max(1, Math.round(longSide * shortPart / longPart));
	return wide ? [longSide, shortSide] : [shortSide, longSide];
}

/*是否双图模式：原图与压缩预览分离，保存时需把预览坐标映射到原图坐标*/
function hasSeparateOriginal(html5) {
	return !!(html5 && html5.separateOriginal && html5.originalSource &&
		html5.originalWidth > 0 && html5.originalHeight > 0);
}

/*读取当前截框/图片显示状态，写入预览坐标系裁剪参数；CoordinateData 与 cropChange 共用同一份几何口径*/
function readCropSend(instance, send, pairOut, cropOut) {
	const arg = instance.arg;
	const proportion = arg.proportional[0];
	const formW = instance.formAllW;
	const formH = instance.formAllH;
	const mappedRotate = SEND_ROTATION_MAP[instance.rotate];
	const rotate = mappedRotate === undefined ? instance.rotate : mappedRotate;
	const pair = resolveRatioPair(proportion, formW, formH, pairOut);
	const img = arg.ImgMain;
	const form = arg.form;
	const quarter = isQuarterTurn(rotate);
	const baseW = instance.ImgOWidth;
	const baseH = instance.ImgOHeight;
	/*显示旋转后的整图坐标系宽高：90/270 时交换；裁剪坐标统一以该视觉坐标系为准*/
	const visualW = quarter ? baseH : baseW;
	const visualH = quarter ? baseW : baseH;
	let x;
	let y;
	let size;
	let screenLeft;
	let screenTop;
	let imgRect;
	let formRect;
	if (img && form && isFunction(img.getBoundingClientRect) && isFunction(form.getBoundingClientRect)) {
		imgRect = img.getBoundingClientRect();
		formRect = form.getBoundingClientRect();
	}
	/*所有旋转角度都用真实渲染矩形换算：旋转后的图片视觉框相对容器有半像素级偏移，
	  只靠 ImgDomL 算术会在 90/270 度产生 1px 以上裁剪偏差。
	  左右/上下边分别四舍五入后再相减得到输出宽高，保证四边与截框所见一致，
	  不按比例对二次推导短边导致右边/下边少裁 1px*/
	if (imgRect && imgRect.width > 0 && imgRect.height > 0 && formRect && formRect.width > 0 && formRect.height > 0) {
		const scaleX = visualW / imgRect.width;
		const scaleY = visualH / imgRect.height;
		screenLeft = formRect.left - imgRect.left;
		screenTop = formRect.top - imgRect.top;
		const left = screenLeft * scaleX;
		const top = screenTop * scaleY;
		const right = (formRect.right - imgRect.left) * scaleX;
		const bottom = (formRect.bottom - imgRect.top) * scaleY;
		x = Math.max(0, Math.min(visualW - 1, Math.round(left)));
		y = Math.max(0, Math.min(visualH - 1, Math.round(top)));
		size = [
			Math.max(1, Math.min(visualW, Math.round(right)) - x),
			Math.max(1, Math.min(visualH, Math.round(bottom)) - y)
		];
	} else {
		/*无布局环境兜底：按实例几何字段和老口径换算*/
		const scale = baseW / (quarter ? instance.ImgHeight : instance.ImgWidth);
		const longSide = Math.max(formW, formH) * scale;
		screenLeft = instance.formLeft - instance.ImgMainL;
		screenTop = instance.formTop - instance.ImgMainT;
		x = Math.round((Math.abs(instance.ImgDomL) - instance.Border) * scale);
		y = Math.round((Math.abs(instance.ImgDomT) - instance.Border) * scale);
		size = fitSizeFromBase(longSide, longSide, pair, 0);
	}
	if (cropOut) {
		cropOut.left = screenLeft;
		cropOut.top = screenTop;
	}
	send.R = rotate;
	send.X = x;
	send.Y = y;
	send.IW = size[0];
	send.IH = size[1];
	send.P = proportion;
	send.RW = pair.a;
	send.RH = pair.b;
	return send;
}

/*裁剪参数默认形状：对象池复用与临时输出共用同一字段顺序*/
function createCropSendState() {
	return { R: 0, X: 0, Y: 0, IW: 0, IH: 0, P: 0, RW: 1, RH: 1 };
}

/*写入旋转与比例字段，X/Y/IW/IH 由调用方按各自坐标系传入*/
function writeCropGeometry(out, send, x, y, width, height) {
	out.R = send.R;
	out.X = x;
	out.Y = y;
	out.IW = width;
	out.IH = height;
	out.P = send.P;
	out.RW = send.RW;
	out.RH = send.RH;
	return out;
}

/*把预览坐标系裁剪参数映射到原图坐标系；target 传入时复用对象。
  按旋转后的视觉横纵轴分别缩放，左右/上下边独立取整并限制在原图范围内，避免压缩预览比例取整产生累计偏差*/
function mapCropSend(send, previewWidth, previewHeight, baseWidth, baseHeight, target) {
	const quarter = isQuarterTurn(send.R);
	const visualPreviewW = quarter ? previewHeight : previewWidth;
	const visualPreviewH = quarter ? previewWidth : previewHeight;
	const visualBaseW = quarter ? baseHeight : baseWidth;
	const visualBaseH = quarter ? baseWidth : baseHeight;
	if (!(visualPreviewW > 0) || !(visualPreviewH > 0) || !(visualBaseW > 0) || !(visualBaseH > 0)) {
		return writeCropGeometry(target || createCropSendState(), send, send.X, send.Y, send.IW, send.IH);
	}
	const scaleX = visualBaseW / visualPreviewW;
	const scaleY = visualBaseH / visualPreviewH;
	let left = Math.round(send.X * scaleX);
	let right = Math.round((send.X + send.IW) * scaleX);
	let top = Math.round(send.Y * scaleY);
	let bottom = Math.round((send.Y + send.IH) * scaleY);
	left = clampRange(left, 0, visualBaseW - 1);
	right = clampRange(right, left + 1, visualBaseW);
	top = clampRange(top, 0, visualBaseH - 1);
	bottom = clampRange(bottom, top + 1, visualBaseH);
	return writeCropGeometry(target || createCropSendState(), send, left, top, right - left, bottom - top);
}

/*GIF 保存映射：预览工作图坐标 → 原始 GIF 坐标，与 cropChange 共用 mapCropSend；尺寸缺失时保持原坐标兜底*/
function mapGifCropSend(send, previewWidth, previewHeight, sourceWidth, sourceHeight, target) {
	if (!(previewWidth > 0) || !(previewHeight > 0) || !(sourceWidth > 0) || !(sourceHeight > 0)) {
		return writeCropGeometry(target || createCropSendState(), send, send.X, send.Y, send.IW, send.IH);
	}
	return mapCropSend(send, previewWidth, previewHeight, sourceWidth, sourceHeight, target);
}

/*按保存画布的旋转映射反推原图坐标系下的裁剪矩形，结果直接写入 image 参数对象*/
function writeCropRect(send, baseWidth, baseHeight, image) {
	const width = send.IW;
	const height = send.IH;
	let cropWidth;
	let cropHeight;
	let left;
	let top;
	if (send.R === 90) {
		left = baseWidth - send.Y - height;
		top = send.X;
		cropWidth = height;
		cropHeight = width;
	} else if (send.R === 180) {
		left = baseWidth - send.X - width;
		top = baseHeight - send.Y - height;
		cropWidth = width;
		cropHeight = height;
	} else if (send.R === 270) {
		left = send.Y;
		top = baseHeight - send.X - width;
		cropWidth = height;
		cropHeight = width;
	} else {
		left = send.X;
		top = send.Y;
		cropWidth = width;
		cropHeight = height;
	}
	cropWidth = clampRange(cropWidth, 1, baseWidth);
	cropHeight = clampRange(cropHeight, 1, baseHeight);
	image.cropWidth = cropWidth;
	image.cropHeight = cropHeight;
	image.cropX = clampRange(left, 0, baseWidth - cropWidth);
	image.cropY = clampRange(top, 0, baseHeight - cropHeight);
}

/*释放静态图的全部原图/预览对象地址与真身引用；只处理静态图字段，GIF 的 BOLBID/_gifUrl 由 releaseGifSource 管*/
function releaseOrigin(html5) {
	if (!html5) return;
	const URLFun = html5.URL;
	/*当前显示的特效结果 URL：只有 BOLBIDBlob 存在才说明 BOLBID 归特效管线管*/
	if (html5.BOLBIDBlob) releaseBlobUrl(html5);
	/*压缩预览 Blob 的 objectURL（双图模式常驻，换图/销毁时必须撤销）*/
	if (html5.previewObjectUrl) revokeBlobUrl(URLFun, html5.previewObjectUrl);
	/*原图 objectURL*/
	if (html5.originalObjectUrl) revokeBlobUrl(URLFun, html5.originalSource);
	html5.originalSource = false;
	html5.originalObjectUrl = false;
	html5.originalPackage = false;
	html5.originalWidth = 0;
	html5.originalHeight = 0;
	html5.previewBlob = false;
	html5.previewObjectUrl = false;
	html5.separateOriginal = false;
	html5.BOLBIDBlob = false;
	html5.pendingDelivery = false;
}

/*释放主图 Blob 地址与对应 Blob 引用：撤销后立刻清空，避免同一地址被重复撤销或长期占内存*/
function releaseBlobUrl(html5) {
	if (!html5) return;
	revokeBlobUrl(html5.URL, html5.BOLBID);
	html5.BOLBID = false;
	html5.BOLBIDBlob = false;
}

/*只有 blob: 前缀才是本插件创建的临时地址；http(s)/data 等原地址不撤销*/
function isBlobUrl(value) {
	return isString(value) && value.indexOf("blob:") === 0;
}

/*统一创建 Blob 地址：能力缺失、抛错或返回空串都按失败返回空串，调用方据此走失败清理*/
function createBlobUrl(URLFun, blob) {
	if (!URLFun || !isFunction(URLFun.createObjectURL)) return "";
	try {
		const url = URLFun.createObjectURL(blob);
		return isString(url) ? url : "";
	} catch (error) {
		return "";
	}
}

/*仅撤销本插件创建的 blob: 地址；URL 能力缺失或地址无效时静默跳过*/
function revokeBlobUrl(URLFun, url) {
	if (!isBlobUrl(url) || !URLFun || !isFunction(URLFun.revokeObjectURL)) return;
	try {
		URLFun.revokeObjectURL(url);
	} catch (error) {}
}

/*释放 GIF 原图、Blob 地址与特效缓存：主线程帧缓存和 Blob 地址一并清掉，避免停留到下次换图*/
function releaseGifSource(instance) {
	GifEngine.release(instance);
	const html5 = instance.HTML5;
	const url = instance._gifUrl;
	const remote = instance._gifRemoteUrl;
	const remoteBlob = isBlobUrl(remote);
	revokeBlobUrl(html5.URL, url);
	/*dataURL GIF 转出的临时地址同样要撤销；http(s) 远端原地址不撤销*/
	if (remote !== url) revokeBlobUrl(html5.URL, remote);
	if (html5.BOLBID === url || (remoteBlob && html5.BOLBID === remote)) html5.BOLBID = false;
	instance._gifSource = false;
	instance._gifUrl = false;
	instance._gifRemoteUrl = false;
	instance._gifOriginalWidth = 0;
	instance._gifOriginalHeight = 0;
	instance._gifPreviewPackage = false;
}

/*主图换 Blob 地址：同一个 Blob 直接复用已有 BOLBID，避免同图重新建 URL/重新解码；换了 Blob 才撤销旧的*/
function setMainImageSource(html5, blob) {
	if (!html5) return false;
	if (html5.BOLBID && html5.BOLBIDBlob === blob) return html5.BOLBID;
	const url = createBlobUrl(html5.URL, blob);
	if (!url) return false;
	releaseBlobUrl(html5);
	html5.BOLBID = url;
	html5.BOLBIDBlob = blob;
	return url;
}

function isImageBitmap(value) {
	return typeof ImageBitmap !== "undefined" && value instanceof ImageBitmap;
}

/*base64 → 字节：每次调用都重新检测原生 fromBase64，不存在或解析失败时回退 atob*/
function decodeBase64Bytes(payload) {
	if (typeof Uint8Array.fromBase64 === "function") {
		let bytes;
		try {
			bytes = Uint8Array.fromBase64(payload);
		} catch (error) {
			bytes = false;
		}
		if (bytes !== false) return bytes;
	}
	const binary = atob(payload);
	const len = binary.length;
	const bytes = new Uint8Array(len);
	for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}

/*仅在 canvas.toBlob 不可用时兜底：dataURL → 1 个 Blob（无额外字符串常驻）*/
function dataUrlToBlob(dataUrl, type) {
	const text = String(dataUrl || "");
	const comma = text.indexOf(",");
	let header = "";
	let body = text;
	if (comma >= 0) {
		header = text.slice(0, comma);
		body = text.slice(comma + 1);
	}
	const mime = RE_DATA_MIME.exec(header);
	const fallbackType = type || (mime && mime[1]) || "image/jpeg";
	if (header.indexOf(";base64") < 0) {
		return new Blob([decodeURIComponent(body)], { type: fallbackType });
	}
	return new Blob([decodeBase64Bytes(body)], { type: fallbackType });
}

/*画布编码统一出口：优先 toBlob（直接产出唯一一份 Blob）；不支持才走 dataURL→Blob 兜底*/
function blobFromCanvas(canvas, type, quality) {
	return new Promise(function(resolve, reject) {
		const q = isNumber(quality) ? quality : 0.9;
		if (isFunction(canvas.toBlob)) {
			try {
				canvas.toBlob(function(blob) {
					if (blob) resolve(blob);
					else reject(new Error(t("error.effect.failed")));
				}, type, q);
				return;
			} catch (error) {}
		}
		try {
			resolve(dataUrlToBlob(canvas.toDataURL(type, q), type));
		} catch (error) {
			reject(error);
		}
	});
}

/*交付对象被废弃（令牌失效 / 守卫拦截）时，把已经创建的 objectURL 撤销，避免泄漏*/
function releaseDelivery(delivery, html5) {
	if (!delivery) return;
	const URLFun = (html5 && html5.URL) || window.URL;
	if (delivery.objectUrl) revokeBlobUrl(URLFun, delivery.url);
	if (delivery.previewBlob && delivery.previewUrl !== delivery.url) revokeBlobUrl(URLFun, delivery.previewUrl);
}

/*
 * 把一次交付（delivery）登记到 HTML5 字段：
 *   delivery = {
 *     blob: 原图 File/Blob|false,          // 唯一真身（保持原样，不转换）
 *     url: 原图可加载地址,                  // objectURL / 远端 URL / 老浏览器 dataURL
 *     objectUrl: bool,                     // url 是否需要 revoke
 *     package: 原图包（File/Blob/URL|false）,
 *     originalPackage: 展示用原图包（强制静态 GIF 保留原 File/URL 时使用，可省略）,
 *     width, height: 原图像素尺寸（未知填 0，之后 enterEditStage 补齐）,
 *     previewBlob: 压缩预览 Blob|false,     // 仅双图模式
 *     previewUrl: 预览可加载地址,            // 双图=objectURL(previewBlob)，否则=url
 *     separateOriginal: bool               // 是否双图模式
 *   }
 */
function applyOriginDelivery(html5, delivery) {
	if (!html5 || !delivery) return;
	releaseOrigin(html5);
	const previewBlob = delivery.previewBlob || false;
	const separate = !!(delivery.separateOriginal && previewBlob && delivery.blob);
	const url = delivery.previewUrl || delivery.url || false;
	html5.originalSource = delivery.url || false;
	html5.originalObjectUrl = !!delivery.objectUrl;
	html5.originalPackage = delivery.originalPackage || delivery.blob || delivery.package || previewBlob || false;
	html5.originalWidth = Math.max(0, Math.round(safeParseFloat(delivery.width) || 0));
	html5.originalHeight = Math.max(0, Math.round(safeParseFloat(delivery.height) || 0));
	html5.previewBlob = separate ? previewBlob : false;
	html5.previewObjectUrl = separate ? (delivery.previewUrl || false) : false;
	html5.separateOriginal = separate;
	html5.BOLBID = false;
	html5.BOLBIDBlob = false;
	/*预览包：双图=压缩预览 Blob；单图=原图 File/Blob（或远端 URL）；强制静态 GIF=转码预览 Blob*/
	setPreviewPackage(html5, previewBlob || delivery.blob || delivery.package || url, url);
}

/*读取 / 解码的异步实现：读取、下载、HEIC 转码、GIF 压缩均为 await；对外仍是 success / fail 回调，guard 在每个 await 之后复查*/
const openImageSource = async function(options) {
	const instance = options.instance, html5 = options.html5, arg = options.arg || {},
		source = options.source,
		zip = options.zip !== undefined ? options.zip : arg.loadImgZip,
		info = ImageSource.detect(source, options.mime),
		/*data: 形式不走 HEIC 特判（按普通图尝试解码）*/
		isHeicSource = info.isHeic && info.kind !== "data",
		/*强制输出格式由入口解析后传下来（如本地文件导入）；没传时按 HEIC 源格式自己解析一次*/
		heicForced = isHeicSource ?
			(options.forcedSaveType !== undefined ? options.forcedSaveType : resolveForcedSaveType(arg, "image/heic")) : false;
	/*内部失败原因码：不是用户可见文案，用常量避免被错误文案快照按字面量采集*/
	const REASON_FETCH = "fetch", REASON_CONVERT = "convert", REASON_GIF = "gif", REASON_ZIP = "zip";
	let settled = false;
	/*内部失败标记：只带 reason，不生成用户可见文案，避免被错误文案快照采集*/
	const reasonError = (reason) => { const error = new Error(); error.reason = reason; return error; };
	function blocked() { return isFunction(options.guard) && !options.guard(); }
	function fail(reason, detail) {
		if (blocked()) return;
		settled = true;
		if (isFunction(options.fail)) options.fail(reason, detail);
	}
	/*旧 GIF/HEIC 回调仍用 (previewUrl, false) 两参；静态图统一走 deliver(delivery)*/
	function done(previewUrl, original) {
		if (blocked()) return;
		settled = true;
		if (html5) html5.pendingDelivery = false;
		if (isFunction(options.success)) options.success(previewUrl, original);
	}
	function deliver(delivery, previewUrl) {
		if (blocked()) { releaseDelivery(delivery, html5); return; }
		settled = true;
		if (!options.direct && html5) html5.pendingDelivery = delivery;
		if (isFunction(options.success)) options.success(previewUrl || delivery.previewUrl || delivery.url, delivery);
	}
	const URLFun = (html5 && html5.URL) || window.URL;
	const canBlobUrl = !!(URLFun && isFunction(URLFun.createObjectURL));
	const readAsDataUrl = function(target) {
		return new Promise(function(resolve, reject) {
			if (!window.FileReader) { reject(reasonError("read")); return; }
			const reader = new window.FileReader();
			bindLoadError(reader, function(fileReader) {
				resolve(fileReader.result);
			}, function() {
				reject(reasonError("read"));
			});
			reader.readAsDataURL(target);
		});
	};
	const fetchBlob = function(url) {
		return window.fetch(url).then(function(response) {
			if (!response || !response.ok) throw new Error("HTTP " + (response ? response.status : ""));
			return response.blob();
		});
	};
	const decodeHeic = function(blob) {
		return new Promise(function(resolve, reject) {
			convertHeic(blob, resolve, function(error) { reject(error || reasonError(REASON_CONVERT)); });
		});
	};
	/*只解码一次探测尺寸；调用方用完必须把 img.src 置空释放解码*/
	const measure = function(url) {
		return new Promise(function(resolve, reject) {
			const img = new window.Image();
			bindLoadError(img, function() {
				const width = img.naturalWidth || img.width;
				const height = img.naturalHeight || img.height;
				if (!(width > 0 && height > 0)) { img.src = ""; reject(reasonError(REASON_ZIP)); return; }
				resolve({ img: img, width: width, height: height });
			}, function() {
				img.src = "";
				reject(reasonError(REASON_ZIP));
			});
			img.src = url;
		});
	};
	/*
	 * 静态图统一交付：原图 File/Blob 是唯一真身（零拷贝，只建 1 个 objectURL）；
	 * loadImgZip 判定命中压缩时，额外产出唯一 1 份 previewBlob 与其 objectURL。
	 */
	const deliverStatic = async function(blob, sourceMime, targetType, keepOriginal) {
		if (!isBlobOrFile(blob)) { fail(REASON_ZIP); return; }
		targetType = targetType || sourceMime || "image/jpeg";
		if (!canBlobUrl) {
			/*极老浏览器没有 Blob URL：退回 dataURL（1 份字符串，不做 Blob 副本）*/
			let dataUrl;
			try { dataUrl = await readAsDataUrl(blob); } catch (error) { fail("read"); return; }
			if (blocked()) return;
			deliver({
				blob: keepOriginal ? blob : false, url: dataUrl, objectUrl: false,
				package: keepOriginal ? blob : false, originalPackage: blob,
				width: 0, height: 0,
				previewBlob: false, previewUrl: dataUrl, separateOriginal: false
			}, dataUrl);
			return;
		}
		const originUrl = createBlobUrl(URLFun, blob);
		if (!originUrl) {
			fail("read");
			return;
		}
		const delivery = {
			blob: keepOriginal ? blob : false,
			url: originUrl,
			objectUrl: true,
			package: keepOriginal ? blob : false,
			originalPackage: blob,
			width: 0, height: 0,
			previewBlob: false,
			previewUrl: originUrl,
			separateOriginal: false
		};
		/*未开启 loadImgZip 且需要保留原图：纯直通，内存里只有这一份原图*/
		if (!zip && keepOriginal) { deliver(delivery, originUrl); return; }
		/*需要探测尺寸：loadImgZip 压缩判定 / 强制静态 GIF 转码*/
		let measured;
		try { measured = await measure(originUrl); } catch (error) {
			releaseDelivery(delivery, html5);
			fail(error && error.reason === REASON_ZIP ? REASON_ZIP : "read", error);
			return;
		}
		if (blocked()) { measured.img.src = ""; releaseDelivery(delivery, html5); return; }
		const width = measured.width, height = measured.height, probeImg = measured.img;
		delivery.width = width;
		delivery.height = height;
		const maxOut = isArray(zip) && isNumber(zip[0]) && zip[0] > 0 ? zip[0] : 0;
		/*质量口径：loadImgZip=false 时 quality 走 0.85；数组未给质量时取 defaults.loadImgZip[1]*/
		const quality = isArray(zip) ? (isNumber(zip[1]) ? zip[1] : window.shearphoto.defaults.loadImgZip[1]) : 0.85;
		/*拍照预览只用于编辑展示：配置 quality=1 重编码可能比原图更大，按调用方上限收敛预览质量*/
		const encodeQuality = isNumber(options.previewQuality) && options.previewQuality > 0 && quality > options.previewQuality ?
			options.previewQuality : quality;
		/*走到这里时 keepOriginal 为真必然已有 zip：!zip 的直通在上方已返回*/
		const sameType = saveImgSourceKey(sourceMime) === saveImgSourceKey(targetType);
		const noResize = !maxOut || (width <= maxOut && height <= maxOut);
		const passThrough = keepOriginal && sameType && noResize &&
			(quality === 1 || String(targetType).toLowerCase() === "image/png");
		if (passThrough) {
			probeImg.src = "";
			deliver(delivery, originUrl);
			return;
		}
		let drawW = width, drawH = height;
		if (maxOut && (width > maxOut || height > maxOut)) {
			const ratio = Math.min(maxOut / width, maxOut / height);
			drawW = Math.max(1, Math.round(width * ratio));
			drawH = Math.max(1, Math.round(height * ratio));
		}
		const canvas = createCanvas(drawW, drawH);
		let previewBlob;
		try {
			const ctx = canvas.getContext("2d");
			/*白底判断：按实际编码目标格式决定是否保留透明*/
			const keepAlpha = outputKeepsAlpha(targetType);
			fillOpaqueBackground(ctx, drawW, drawH, keepAlpha);
			ctx.drawImage(probeImg, 0, 0, width, height, 0, 0, drawW, drawH);
			/*drawImage 是同步拷贝，画完立刻断开探测 Image 的全尺寸解码，不等 toBlob 异步编码结束*/
			probeImg.src = "";
			previewBlob = await blobFromCanvas(canvas, targetType, encodeQuality);
		} catch (error) {
			probeImg.src = "";
			releaseCanvas(canvas);
			releaseDelivery(delivery, html5);
			fail(REASON_ZIP, error);
			return;
		}
		releaseCanvas(canvas);
		if (blocked()) { releaseDelivery(delivery, html5); return; }
		const previewUrl = createBlobUrl(URLFun, previewBlob);
		if (!previewUrl) {
			releaseDelivery(delivery, html5);
			fail(REASON_ZIP);
			return;
		}
		if (keepOriginal) {
			/*双图模式：1 份原图 File/Blob（仅指针）+ 1 份压缩预览 Blob*/
			delivery.previewBlob = previewBlob;
			delivery.previewUrl = previewUrl;
			delivery.separateOriginal = true;
			deliver(delivery, previewUrl);
			return;
		}
		/*不保留原图作为保存基准（强制静态 GIF 等）：撤销原图地址，转码后的静态预览就是唯一基准；
  原始包仍通过 delivery.originalPackage 作为原图包引用保留*/
		revokeBlobUrl(URLFun, originUrl);
		delivery.blob = false;
		delivery.package = false;
		delivery.url = previewUrl;
		delivery.objectUrl = true;
		delivery.previewBlob = previewBlob;
		delivery.previewUrl = previewUrl;
		delivery.separateOriginal = false;
		deliver(delivery, previewUrl);
	};
	/*HEIC 先转 PNG：转出的 PNG Blob 作为唯一原图真身，不保留 HEIC 原件*/
	async function convert(blob) {
		let pngBlob;
		try { pngBlob = await decodeHeic(blob); } catch (error) { fail(REASON_CONVERT, error); return; }
		if (blocked()) return;
		if (html5) html5.ImagesType = saveImgMime(heicForced, "image/jpeg");
		/*原图包 = 转出的 PNG Blob；loadImgZip 决定是否再压缩预览*/
		await deliverStatic(pngBlob, (pngBlob && pngBlob.type) || "image/png",
			saveImgMime(heicForced, "image/png"), options.originalBlob !== null);
	}
	/*GIF 动图：保留原文件，压缩结果只用于预览*/
	async function gif(file) {
		if (!instance) { fail(REASON_GIF); return; }
		let objectUrl = createBlobUrl(URLFun, file);
		if (!objectUrl) { fail(REASON_GIF); return; }
		/*GIF 原图就是源文件本身；清掉上一张静态图残留的原图、预览包与运行态引用*/
		instance.releaseMemory({ gif: true, origin: true, fields: true });
		html5.ImagesType = "image/gif";
		instance._gifSource = file; instance._gifUrl = objectUrl; instance._gifRemoteUrl = false;
		html5.BOLBID = objectUrl;
		let blob;
		try {
			blob = await new Promise(function(resolve) { compressGifSource(instance, zip, resolve); });
		} catch (error) { if (!blocked()) releaseGifSource(instance); fail(REASON_GIF, error); return; }
		if (blocked() || instance._destroyed) return;
		if (blob) {
			const nextUrl = createBlobUrl(URLFun, blob);
			if (!nextUrl) {
				releaseGifSource(instance);
				fail(REASON_GIF);
				return;
			}
			revokeBlobUrl(URLFun, instance._gifUrl);
			objectUrl = nextUrl;
			/*压缩图只用于编辑预览；_gifSource 仍保留原文件，保存以原图为来源*/
			instance._gifUrl = objectUrl; html5.BOLBID = objectUrl;
		}
		setPreviewPackage(html5, blob || file, objectUrl);
		instance._gifPreviewPackage = blob || file;
		done(objectUrl, false);
	}
	try {
		if (isHeicSource) {
			if (info.kind === "url") {
				let blob;
				try { blob = await fetchBlob(source); } catch (error) { fail(REASON_FETCH, error); return; }
				if (blocked()) return;
				await convert(blob);
			} else {
				await convert(source);
			}
			return;
		}
		if (info.kind === "url") {
			const targetType = options.type || info.mime || "image/jpeg";
			if (!zip || !isFunction(window.fetch)) {
				/*远端静态图不压缩：不下载、不复制，直接引用原地址（仅 1 份 URL 字符串）*/
				deliver({
					blob: false, url: source, objectUrl: false, package: source,
					width: 0, height: 0, previewBlob: false, previewUrl: source, separateOriginal: false
				}, source);
				return;
			}
			let blob;
			try { blob = await fetchBlob(source); } catch (error) { fail(REASON_FETCH, error); return; }
			if (blocked()) return;
			await deliverStatic(blob, blob.type || info.mime || targetType, targetType, true);
			return;
		}
		if (info.isGif && options.keepGif && info.kind === "file") { await gif(source); return; }
		if (info.kind === "data") {
			/*base64 入口：一次性转 Blob，随后字符串不再保留（不进入 originalPackage）*/
			const dataMatch = RE_DATA_MIME.exec(source);
			const sourceMime = (dataMatch && dataMatch[1]) || options.mime || options.type || "image/jpeg";
			let blob = false;
			if (html5 && isFunction(html5.FormBlob)) {
				try { blob = html5.FormBlob(source); } catch (error) { blob = false; }
			}
			if (!blob) { fail(REASON_ZIP); return; }
			if (blocked()) return;
			if (html5 && !html5.ImagesType) html5.ImagesType = sourceMime;
			await deliverStatic(blob, sourceMime, options.type || sourceMime, options.originalBlob !== null);
			return;
		}
		/*File / Blob：零读取、零 base64，直接把 File/Blob 句柄当唯一原图真身*/
		const targetType = options.type || info.mime || "image/jpeg";
		const sourceMime = (isBlobOrFile(source) && source.type) || info.mime || targetType;
		if (html5 && !html5.ImagesType) html5.ImagesType = sourceMime;
		await deliverStatic(source, sourceMime, targetType, options.originalBlob !== null);
	} catch (error) {
		/*兜底：异步链里未归类的异常也走原失败出口，不留未捕获 rejection*/
		const reason = error && error.reason ? error.reason : "read";
		if (!settled) fail(reason, error);
	}
};

/*
 * ImageSource：图片读取 / 解码统一入口。
 * 本地文件、Blob、base64、远端地址、HEIC、GIF 都先在这里归一成同一份来源描述，
 * 再走同一条「读取 → loadImgZip → 记录原图基准」管线；Stage 只接收可加载的地址。
 *
 * open(options):
 *   instance     剪切实例（GIF 动画源等实例级状态需要）
 *   html5        剪切实例的 HTML5 对象
 *   arg          实例配置（saveImgType / loadImgZip）
 *   source       File / Blob / 字符串地址
 *   mime         来源 MIME；省略时从 source 或扩展名推断
 *   type         目标输出 MIME
 *   zip          loadImgZip 参数；省略时取 arg.loadImgZip
 *   originalBlob 需要保留的原图；null 表示不保留（强制静态 GIF）；省略时保留源本身
 *   direct       true 时不写 pendingDelivery，交付对象直接交给 success 回调（远端压缩场景）
 *   keepGif      true 时 GIF 走动画管线（本地文件导入）
 *   guard        返回 false 时中止（并发加载令牌校验）
 *   success      function(previewUrl, delivery)
 *   fail         function(reason, detail)，reason 为 fetch / convert / read / zip / gif
 */
const ImageSource = {
	/*识别来源类别与格式：kind 为 file / blob / data / url*/
	detect: function(source, mime) {
		const text = isString(source) ? source : "";
		let kind = text ? "url" : "file";
		let name = "";
		let dataType = null;
		let type = normalizeMimeType(mime);
		let ext;
		if (text) {
			dataType = /^data:(image\/[^;,]+)/i.exec(text);
			if (dataType) {
				kind = "data";
				type = dataType[1].toLowerCase();
			} else if (/^blob:/i.test(text)) {
				kind = "blob";
			}
		} else if (source) {
			/*非字符串一律按 Blob/File 读取，与旧入口的 FileReader 分支保持一致*/
			name = source.name || "";
			if (!type && source.type) type = normalizeMimeType(source.type);
		}
		/*扩展名兜底：部分浏览器对 HEIC / AVIF / JXL 返回空 MIME 或 octet-stream*/
		if (!type && kind !== "data") {
			ext = getImageExtension(kind === "file" ? name : text);
			if (ext) type = getImageTypeByName(`x.${ext}`) || "";
		}
		return {
			kind: kind,
			mime: type,
			name: name,
			isGif: isGifType(type) || (kind !== "file" && isGifUrl(text)),
			isHeic: isHeicType(type) || isHeicName(name) || (kind !== "data" && isHeicUrl(text))
		};
	},
	/*File / Blob 归一：MIME 别名、扩展名兜底、HEIC 判定与输出 MIME*/
	describeFile: function(file, mime, arg) {
		let type = normalizeMimeType(mime);
		const name = file && file.name;
		const fileName = String(name || "");
		let heic;
		let forced;
		let saveType;
		type === "image/jpg" && (type = "image/jpeg");
		type === "image/x-jxl" && (type = "image/jxl");
		(type === "image/x-ms-bmp" || type === "image/x-bmp") && (type = "image/bmp");
		(type === "image/avif-sequence" || type === "image/avifs" || type === "image/x-avif") && (type = "image/avif");
		if (!type || type === "application/octet-stream") type = getImageTypeByName(name) || type;
		if (type === "image/png" && RE_APNG_EXT.test(fileName)) type = "image/apng";
		heic = isHeicType(type) || isHeicName(name);
		forced = resolveForcedSaveType(arg, heic ? "image/heic" : type);
		/*APNG 是 PNG 家族且支持透明，auto 默认输出 PNG；其余非 PNG/WebP 源格式默认 JPEG*/
		saveType = saveImgMime(forced, defaultSaveMime(type));
		return {
			mime: type,
			isHeic: heic,
			forcedSaveType: forced,
			saveType: saveType
		};
	},
	/*读取 / 解码：所有来源在这里分流，成功只回一个可加载地址；异步实现见 openImageSource*/
	open: function(options) {
		openImageSource(options).catch(function() {
			/*失败已通过回调出口上报，这里只兜住异步链*/
		});
		return true;
	}
};

/*
 * StageGeometry：编辑区几何的唯一实现。
 * 只做纯计算：宽高比、边框双倍宽、旋转后的尺寸/偏移、transform 合成。
 * 取图与 DOM 初始化仍由 run / preview 负责，这里不读写实例状态。
 * 圆形遮罩扩散仍留在 syncCropMaskGeometry 内联：该函数会被测试按片段求值，不能依赖模块级对象。
 */
const StageGeometry = {
	/*宽高比：高度无效时返回 0，调用方沿用原有守卫*/
	scale: function(width, height) {
		return height > 0 ? width / height : 0;
	},
	/*边框双倍宽：截框内容区与外框的差值*/
	borderDouble: function(border) {
		const value = safeParseFloat(border);
		return isFinite(value) && value > 0 ? value * 2 : 0;
	},
	/*旋转后的显示尺寸：90 / 270 交换宽高*/
	rotatedSize: function(width, height, rotate) {
		return isQuarterTurn(rotate) ? [height, width] : [width, height];
	},
	/*旋转补齐偏移：90 / 270 时把旋转后的图片平移回截框中心（入参是旋转前尺寸）*/
	rotateOffset: function(width, height, rotate) {
		if (!isQuarterTurn(rotate)) return 0;
		return (rotate === 90 ? -1 : 1) * Math.round((height - width) * 0.5);
	},
	/*旋转后大图回中的平移量：按实例当前宽高计算，与 rotateOffset 的入参口径不同*/
	rotateSlate: function(width, height, rotate) {
		if (!isQuarterTurn(rotate)) return 0;
		return (rotate === 90 ? -1 : 1) * Math.round((width - height) * 0.5);
	},
	/*transform 合成：已有 rotate / translate 就地替换，否则追加*/
	composeRotate: function(current, rotate, shift) {
		const rotated = replaceFirstMatch(current, RE_TRANSFORM_ROTATE, rotate),
			text = rotated === null ? `${current} ${rotate}` : rotated,
			shifted = replaceFirstMatch(text, RE_TRANSFORM_TRANSLATE, shift);
		return shifted === null ? `${text} ${shift}` : shifted;
	},
	/*只替换 translate，保留已有 rotate*/
	composeShift: function(current, shift) {
		const shifted = replaceFirstMatch(current, RE_TRANSFORM_TRANSLATE, shift);
		return shifted === null ? `${current} ${shift}` : shifted;
	}
};

/*旋转后主图 transform 合成：原 _exchange_ 返回的闭包，按判定树 B 提升为显式传参函数*/
function applyStageRotation(this_, IfRotate, ImgMain, rotate) {
	if (IfRotate === 90 || IfRotate === 270) {
		const slate = StageGeometry.rotateSlate(this_.ImgWidth, this_.ImgHeight, IfRotate),
			str = `translate(${slate}px,${slate}px)`;
		ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, str);
		return slate;
	}
	ImgMain.style[this_.transform] = this_.SetRote.run(ImgMain, this_.transform, rotate, "translate(0,0)");
	return 0;
}

/*
 * StageSource：Stage 取图分流。
 * 已归一的地址在这里决定解码方式：远端 GIF 先压缩、普通远端图按 loadImgZip 压缩、
 * 其余直接交给 Image 解码。只写 image.src 与实例的取图状态，不碰裁剪、保存与特效。
 */
const StageSource = {
	attach: function(instance, image, relatImgUrl, options) {
		const token = options.token,
			html5 = instance.HTML5,
			arg = instance.arg;
		function alive() {
			return token === instance._loadToken && !instance._destroyed;
		}
		/*地址可能在压缩后替换，同步回 run 的当前来源*/
		function assign(src) {
			relatImgUrl = src;
			options.setUrl(src);
			image.src = src;
		}
		if (instance._gifRemoteUrl) {
			compressGifSource(instance, arg.loadImgZip, function(blob) {
				if (!alive()) return;
				if (blob) {
					const URLFun = html5.URL || window.URL;
					const objectUrl = createBlobUrl(URLFun, blob);
					if (objectUrl) {
						/*同一远端 GIF 重压缩/切换：先撤销旧的压缩预览 blob URL（http(s) 远端地址不动）*/
						const oldGifUrl = instance._gifUrl;
						if (oldGifUrl !== objectUrl) revokeBlobUrl(URLFun, oldGifUrl);
						/*压缩图只用于编辑预览；_gifRemoteUrl 保留原地址，保存时仍读取原 GIF*/
						instance._gifUrl = objectUrl;
						html5.BOLBID = objectUrl;
						setPreviewPackage(html5, blob, objectUrl);
						instance._gifPreviewPackage = blob;
						assign(objectUrl);
						return;
					}
				}
				assign(relatImgUrl);
			});
			return;
		}
		/*普通 URL 图片按 loadImgZip 压缩；blob/data 预览、GIF、HEIC 直接解码*/
		if (arg.loadImgZip && !isGifUrl(relatImgUrl) && !isHeicUrl(relatImgUrl) &&
			!/^(blob|data):/i.test(String(relatImgUrl)) && isFunction(window.fetch)) {
			const sourceUrlType = defaultSaveMime(instance.getImageType(relatImgUrl));
			/*saveImgType 强制时，压缩预览也直接用目标格式，保证所见即所得*/
			const urlType = saveImgMime(options.forcedSaveType, sourceUrlType);
			instance.zipRemoteImage(relatImgUrl, urlType, function(previewUrl, delivery) {
				if (!alive()) {
					releaseDelivery(delivery, html5);
					return;
				}
				html5.ImagesType = urlType;
				/*新交付模型：把远端下载的 Blob 登记成原图真身 + 压缩预览*/
				applyOriginDelivery(html5, delivery);
				instance.runImgUrl = [previewUrl, null, true];
				assign(previewUrl);
			}, function() {
				if (!alive()) return;
				assign(relatImgUrl);
			});
			return;
		}
		image.src = relatImgUrl;
	}
};

/*
 * CropBox：截框几何的唯一实现。
 * 只做纯计算：圆形开关的断点优先级、边框内外的尺寸换算、圆形虚线框与遮罩扩散坐标。
 * 不改实例状态；DOM 写入仍由 setinitial / syncCropMaskGeometry 负责。
 */
const CropBox = {
	/*当前断点截框是否圆形：移动端优先 mobileRoundCrop，auto 跟随 roundCrop*/
	round: function(arg) {
		if (arg && arg.mobileUI && !followsGlobal(arg.mobileRoundCrop)) {
			return arg.mobileRoundCrop !== false;
		}
		return !!(arg && arg.roundCrop);
	},
	/*当前断点预览是否圆形：移动端优先 mobilePreviewRound，auto 跟随 previewRound*/
	previewRound: function(arg) {
		if (arg && arg.mobileUI && !followsGlobal(arg.mobilePreviewRound)) {
			return arg.mobilePreviewRound !== false;
		}
		return !!(arg && arg.previewRound);
	},
	/*截框内容区：外框减去边框双倍宽*/
	inner: function(size, border) {
		return size - (border || 0);
	},
	/*截框内容区下限 1px*/
	innerClamped: function(size, border) {
		return Math.max(1, size - (border || 0));
	},
	/*截框外框：内容区加边框双倍宽*/
	outer: function(size, border) {
		return size + (border || 0);
	},
	/*截框最小边长：不小于 min，也不能小于边框+1*/
	minSide: function(min, border) {
		return Math.max(1, Math.round(min), Math.round(border || 0) + 1);
	},
	/*圆形虚线框坐标：宽高各收 1px，圆角取宽高一半*/
	dash: function(holeW, holeH, round) {
		const width = Math.max(1, holeW - 1),
			height = Math.max(1, holeH - 1);
		return {
			width: width,
			height: height,
			rx: round ? width / 2 : 0,
			ry: round ? height / 2 : 0
		};
	},
	/*遮罩扩散：矩形按边中点；圆形按四角最远点，保证任意位置都不露角*/
	maskSpread: function(scopeW, scopeH, holeW, holeH, round) {
		let spread;
		if (round) {
			spread = Math.ceil(Math.sqrt(Math.pow(scopeW - holeW / 2, 2) + Math.pow(scopeH - holeH / 2, 2)) - Math.min(holeW, holeH) / 2) + 4;
		} else {
			spread = Math.max(scopeW - holeW, scopeH - holeH, 0) + 4;
		}
		return Math.max(spread, 0);
	}
};

/*
 * Uploader：上传与本地保存的唯一入口。
 * 本地保存把 Blob 转成结果地址；上传分支沿用 ExtendSubmitData / CanvasImg 的字段与顺序。
 */
const Uploader = {
	/*本地保存分支：createLocalSaveResults 回调即完成结果，不再多包一层 Promise*/
	saveLocal: function(instance, session, outputs) {
		const failLocal = function(error) {
			if (session.settled || session.token !== instance._saveToken) {
				releaseSavePayload(session);
				return;
			}
			session.settled = true;
			instance.endSaving();
			releaseSavePayload(session);
			const fallbackText = t("error.save.localFailed");
			notifySaveError(instance, "SAVE_LOCAL_ERROR", fallbackText, error, t("error.prefix") + (error && error.message ? error.message : fallbackText));
		};
		try {
			createLocalSaveResults(session.blobs, outputs, function(local) {
				/*回调回来复查：期间可能已换图或取消保存，过期结果地址立即撤销*/
				if (session.settled || session.token !== instance._saveToken) {
					revokeObjectUrls(local.urls);
					releaseSavePayload(session);
					return;
				}
				session.settled = true;
				instance.endSaving();
				releaseSavePayload(session);
				releaseLocalResults(instance);
				instance._localResultUrls = local.urls;
				finishSaveSuccess(instance, local.results);
			}, failLocal);
		} catch (error) {
			failLocal(error);
		}
	},
	/*后端上传分支：提交内容由 CanvasImg 生成，字段顺序不在本层改动*/
	send: function(instance, session) {
		let carryState;
		try {
			carryState = instance.MyAjax.carry({
				url: session.saveUrl,
				data: session.resultData,
				type: "POST",
				timeout: 9e4,
				async: true,
				lock: true,
				complete: false,
				success: function(serverdata) {
					handleUploadSuccess(instance, session, serverdata);
				},
				error: function(code, text) {
					handleUploadFailure(instance, session, code, text);
				},
				cache: false
			});
		} catch (sendError) {
			/*与原同步 catch 一致：这里不查 alive；已同步成功的回调不再上报发送失败*/
			if (!session.settled) {
				session.settled = true;
				instance.endSaving();
				releaseSavePayload(session);
				notifySaveError(instance, "SAVE_SEND_ERROR", t("error.save.sendFailed"), sendError);
			}
			return;
		}
		if (carryState === false && !session.settled && session.token === instance._saveToken) {
			session.settled = true;
			instance.endSaving();
			releaseSavePayload(session);
			notifySaveError(instance, "SAVE_SEND_ERROR", t("error.save.sendFailed"), null);
		}
	},
	/*裁剪结果转提交内容：localSave 只校验 Blob；上传分支沿用 CanvasImg 的字段顺序*/
	prepare: function(instance, sendArray, submitData, blobs, localSave) {
		if (localSave) {
			if (!blobs.length) throw new Error(t("error.save.noBlob"));
			return null;
		}
		return instance.HTML5.CanvasImg(sendArray, submitData, instance, blobs);
	}
};

/*上传成功：校验后端 JSON、业务错误与数组结构后走统一完成态*/
function handleUploadSuccess(instance, session, rawServerdata) {
	if (session.settled || session.token !== instance._saveToken) {
		releaseSavePayload(session);
		return;
	}
	session.settled = true;
	instance.endSaving();
	releaseSavePayload(session);
	const serverdata = window.shearphoto.JsonString.StringToJson(rawServerdata);
	if (serverdata === false) {
		notifySaveError(instance, "SAVE_BAD_RESPONSE", t("error.save.badResponse"), null);
		return;
	}
	if (serverdata && serverdata["erro"]) {
		notifySaveError(instance, "SAVE_BACKEND_ERROR", serverdata["erro"], serverdata);
		return;
	}
	if (!isArray(serverdata)) {
		notifySaveError(instance, "SAVE_BAD_RESPONSE", t("error.save.notArray"), serverdata);
		return;
	}
	for (let i = 0; i < serverdata.length; i++) {
		if (!isObject(serverdata[i])) {
			notifySaveError(instance, "SAVE_BAD_RESPONSE", t("error.save.badItem"), serverdata);
			return;
		}
	}
	/*上传成功显示的是后端结果地址，释放上一轮本地保存遗留的结果图地址*/
	releaseLocalResults(instance);
	finishSaveSuccess(instance, serverdata);
}

/*上传网络失败：0/504/505 或响应体为空都按“没收到响应”提示*/
function handleUploadFailure(instance, session, code, text) {
	if (session.settled || session.token !== instance._saveToken) {
		releaseSavePayload(session);
		return;
	}
	session.settled = true;
	instance.endSaving();
	releaseSavePayload(session);
	/*0/504/505 为完全没收到响应；非 2xx 但响应体为空（如静态服务器对 POST 返回 405）同样视为服务端没返回数据；
	  只有后端真正返回了内容（错误页、报错 JSON 等）才用统一保存失败文案*/
	const noResponse = code === 0 || code === 504 || code === 505 ||
		!String(text == null ? "" : text).replace(RE_TRIM, "");
	notifySaveError(instance, "SAVE_NETWORK_ERROR", t("error.save.network"), code, noResponse ? t("error.save.noResponse") : t("error.save.failed"));
}

/*载入压缩参数：[最大边, 质量]；false 表示不缩放；非法值回退 defaults.loadImgZip，不再重复写默认值*/
function normalizeLoadImgZip(value) {
	let maxEdge;
	let quality;
	const fallback = window.shearphoto.defaults.loadImgZip;
	if (value === false) return false;
	if (isArray(value) && value.length) {
		maxEdge = safeParseFloat(value[0]);
		if (isFinite(maxEdge) && maxEdge > 0) {
			quality = value.length > 1 ? safeParseFloat(value[1]) : fallback[1];
			if (!isFinite(quality)) quality = fallback[1];
			quality = Math.min(1, Math.max(0, quality));
			return [Math.round(maxEdge), quality];
		}
	}
	return fallback.slice(0);
}

/*输出质量：限制在 0~1；非法值回退 defaults.saveImgQuality*/
function normalizeQuality(value) {
	const quality = safeParseFloat(value);
	if (!isFinite(quality)) return window.shearphoto.defaults.saveImgQuality;
	return Math.min(1, Math.max(0, quality));
}

/*正数配置：大小、数量等；非法值回退 defaults 中同名参数*/
function normalizePositiveNumber(value, name) {
	const number = safeParseFloat(value);
	if (isFinite(number) && number > 0) return number;
	return window.shearphoto.defaults[name];
}

/*max 配置：正数表示工作图最长边上限；"auto" 表示跟随截图区宽高；非法值回退 defaults.max*/
function normalizeMaxValue(value) {
	if (isString(value) && value.toLowerCase().replace(/\s+/g, "") === "auto") return "auto";
	const number = safeParseFloat(value);
	return isFinite(number) && number > 0 ? Math.round(number) : window.shearphoto.defaults.max;
}

/*是否 max="auto"（带空值保护）*/
function isAutoMax(arg) {
	return !!(arg && arg.max === "auto");
}

/*是否 90 / 270 这类需要交换宽高的奇数倍旋转*/
function isQuarterTurn(rotate) {
	return !!(rotate && rotate % 180);
}

/*更新预览基准尺寸：复用同一个数组，避免 resize / 缩放时反复分配*/
function setPreviewWH(instance, width, height) {
	const preview = instance && instance.preview;
	let wh;
	if (!preview) return;
	wh = preview.WH;
	if (!isArray(wh)) {
		preview.WH = [width, height];
		return;
	}
	if (wh[0] === width && wh[1] === height) return;
	wh[0] = width;
	wh[1] = height;
}

/*解析工作图最大宽高：auto 取截图区可用尺寸，旋转 90 / 270 时交换宽高限制*/
function resolveMaxSize(instance) {
	const arg = instance && instance.arg;
	let boxW = instance && instance.BoxW;
	let boxH = instance && instance.BoxH;
	const rotate = isQuarterTurn(instance && instance.rotate);
	let max;
	if (isAutoMax(arg)) {
		if (!(boxW > 0) && arg.scope) boxW = arg.scope.offsetWidth;
		if (!(boxH > 0) && arg.scope) boxH = arg.scope.offsetHeight;
		if (!(boxW > 0) || !(boxH > 0)) return null;
		boxW = Math.round(boxW);
		boxH = Math.round(boxH);
		return rotate ? [boxH, boxW] : [boxW, boxH];
	}
	max = safeParseFloat(arg.max);
	return [Math.round(max), Math.round(max)];
}

/*按最大宽高与 min 计算工作图显示尺寸：保持宽高比；fill=true 时允许放大以贴合截图区*/
function computeWorkingSize(width, height, maxW, maxH, min, ratio, fill) {
	let scale = Math.min(fill ? Infinity : 1, maxW / width, maxH / height),
		w = Math.max(1, Math.round(width * scale)),
		h = Math.max(1, Math.round(height * scale)),
		minW, minH;
	if (ratio) {
		minH = min;
		minW = Math.round(minH * ratio);
		if (minW < min) {
			minW = min;
			minH = Math.round(minW / ratio);
		}
	} else {
		minW = minH = min;
	}
	if (w < minW) {
		w = minW;
		h = Math.max(1, Math.round(w * height / width));
	}
	if (h < minH) {
		h = minH;
		w = Math.max(1, Math.round(h * width / height));
	}
	/*auto 的硬约束：min 兜底后也不能超出截图区*/
	if (fill) {
		scale = Math.min(1, maxW / w, maxH / h);
		w = Math.max(1, Math.round(w * scale));
		h = Math.max(1, Math.round(h * scale));
	}
	return [w, h];
}

/*把 max 计算结果写回工作图；preserveScale=true 时保留当前缩放比例*/
function applyMaxWorkingSize(instance, naturalW, naturalH, preserveScale) {
	const arg = instance.arg;
	let max = resolveMaxSize(instance);
	const oldW = instance.ImgWidth;
	const oldH = instance.ImgHeight;
	let size;
	let scale = 1;
	let rotate;
	let dw;
	let dh;
	let w;
	let h;
	if (!max) max = [naturalW, naturalH];
	if (preserveScale) scale = currentZoomScale(instance);
	size = computeWorkingSize(naturalW, naturalH, max[0], max[1], instance.min, arg.proportional[0], isAutoMax(arg));
	instance.artworkW = size[0];
	instance.artworkH = size[1];
	/*dw / dh 是未旋转的显示尺寸；旋转 90 / 270 时逻辑宽高需要交换*/
	rotate = isQuarterTurn(instance.rotate);
	dw = Math.max(1, Math.round(size[0] * scale));
	dh = Math.max(1, Math.round(size[1] * scale));
	w = rotate ? dh : dw;
	h = rotate ? dw : dh;
	/*工作图尺寸变化后同步预览基准：preview.WH 始终是未旋转的显示尺寸，
	  否则视口/截图区变化后预览仍按旧尺寸映射，会显示错误区域*/
	setPreviewWH(instance, dw, dh);
	/*载入新图时必须写入样式；resize 时尺寸没变则跳过 DOM 写入*/
	if (preserveScale && w === oldW && h === oldH) return false;
	/*旋转 90 / 270 时，旋转补偿位移跟工作图尺寸绑定；重算尺寸后必须按新尺寸更新，
	  否则从小视口切回 PC 时大图会偏离截图区正中*/
	if (rotate && isFunction(instance.ImgRotateFun)) {
		size = instance.ImgRotateFun(dw, dh);
		w = size[0];
		h = size[1];
	}
	instance.ImgWidth = w;
	instance.ImgHeight = h;
	setImageSize(arg, dw, dh);
	return true;
}

/*统一写入主图尺寸；值没变时跳过写入*/
function setImageSize(arg, width, height) {
	const mainStyle = arg && (arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style)),
		w = width + "px",
		h = height + "px";
	if (!mainStyle) return;
	if (mainStyle.width !== w) mainStyle.width = w;
	if (mainStyle.height !== h) mainStyle.height = h;
}

/*统一写入截框尺寸，复用缓存的 style 引用；值没变时跳过写入。
  截框尺寸变化后同步阴影扩散，拖动时不会走到这里*/
function setFormSize(instance, width, height) {
	const arg = instance && instance.arg,
		style = arg && (arg.FormStyle || (arg.form && arg.form.style)),
		w = width + "px",
		h = height + "px";
	if (!style) return;
	if (style.width !== w) style.width = w;
	if (style.height !== h) style.height = h;
	syncCropMaskGeometry(instance);
}

/*统一写入截框位置并同步 saveL/saveT（left/top 为相对图片容器坐标），供缩放、比例切换等复用*/
function setFormPosition(instance, left, top) {
	const arg = instance && instance.arg;
	if (!instance) return;
	instance.formLeft = left;
	instance.formTop = top;
	instance.saveL = left + (instance.relatL || 0);
	instance.saveT = top + (instance.relatT || 0);
	if (isFunction(instance.HTML5.setLT)) {
		instance.HTML5.setLT(instance.formParent || (arg && arg.form), left + "px", top + "px");
	}
}

/*改截框尺寸或位置时冻结大图：traverse 开启时 MovePhoto 会跟着算位移，导致图片抖动*/
function movePhotoStill(instance) {
	const arg = instance.arg;
	const traverse = arg.traverse;
	arg.traverse = false;
	instance.MovePhoto(true, 0, 0);
	arg.traverse = traverse;
}

/*当前缩放比例：显示宽度 / 基准宽度；style.width 始终是未旋转尺寸，旋转时同样适用*/
function currentZoomScale(instance) {
	const arg = instance && instance.arg;
	const style = arg && (arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style));
	const width = style ? safeParseFloat(style.width) : 0;
	let scale;
	if (!(width > 0) || !(instance.artworkW > 0)) return 1;
	scale = width / instance.artworkW;
	return scale > 0 && isFinite(scale) ? scale : 1;
}

/*即时预览尺寸项：number / string -> [宽, 高]；[宽, 高] 缺高用宽；保留原始值，非法返回 false。
  这一步不转数字，百分比要等到布局时按挂载容器宽度解析*/
function previewSize(entry) {
	let width;
	let height;
	let number;
	if (isArray(entry)) {
		width = entry[0];
		height = entry.length > 1 ? entry[1] : width;
	} else {
		width = height = entry;
	}
	number = safeParseFloat(width);
	if (!isFinite(number) || number <= 0) return false;
	number = safeParseFloat(height);
	if (!isFinite(number) || number <= 0) return false;
	return [width, height];
}

/*当前布局使用的预览配置：PC 用全局 preview；移动端 mobilePreview 为 auto 时跟随全局，false 关闭，数组则用自己的配置*/
function previewBaseFor(arg, mobileLayout) {
	let globalBase;
	if (!arg) return false;
	globalBase = arg._spBasePreview !== undefined ? arg._spBasePreview : arg.preview;
	if (!mobileLayout) return globalBase;
	if (arg.mobilePreview === false) return false;
	if (arg.mobilePreview === "auto" || arg.mobilePreview === true) return globalBase;
	/*初始化时已归一成数组；兼容运行期直接改参数（未归一）的写法*/
	return isArray(arg.mobilePreview) ?
		arg.mobilePreview : normalizePreview(arg.mobilePreview);
}

/*当前布局是否有可用的预览配置*/
function previewEnabled(arg, mobileLayout) {
	const base = previewBaseFor(arg, mobileLayout);
	return isArray(base) && base.length > 0;
}

/*即时预览配置：统一成原始尺寸 pair 数组，非法项跳过，false 保留；非数组视为一张正方形预览*/
function normalizePreview(value) {
	const list = [];
	let pair;
	let i;
	if (value === false) return false;
	if (!isArray(value)) {
		pair = previewSize(value);
		return pair ? [pair] : [];
	}
	for (i = 0; i < value.length; i++) {
		pair = previewSize(value[i]);
		if (pair) list.push(pair);
	}
	return list;
}

/*深拷贝预览 pair：resize 时解析结果不能改到 _spBasePreview 里的基准值*/
function clonePreview(value) {
	const list = [];
	let i;
	if (!isArray(value)) return value;
	for (i = 0; i < value.length; i++) {
		list.push(isArray(value[i]) ? value[i].slice(0) : value[i]);
	}
	return list;
}

/*单个预览尺寸值转像素：百分比按挂载容器宽度换算，数字原样，四舍五入；非法值返回 0*/
function resolvePreviewPixel(value, containerWidth) {
	const text = isString(value) ? value.replace(RE_TRIM, "") : value;
	const number = safeParseFloat(text);
	if (!isFinite(number) || number <= 0) return 0;
	return RE_PERCENT.test(String(text)) ?
		Math.round(containerWidth * number / 100) : Math.round(number);
}

/*预览尺寸项里的原始值是否带百分比：数组逐项判断，字符串看是否含 %*/
function previewEntryHasPercent(entry) {
	let i;
	if (isString(entry)) return RE_PERCENT.test(entry.replace(RE_TRIM, ""));
	if (!isArray(entry)) return false;
	for (i = 0; i < entry.length; i++) {
		if (previewEntryHasPercent(entry[i])) return true;
	}
	return false;
}

/*解析成像素 pair：百分比 = 挂载容器宽度 × p / 100，宽高都以挂载容器宽度为基准；数字原样；四舍五入。
  一次遍历同时给出像素尺寸与「本项是否含百分比」，避免同一配置被反复解析*/
function resolvePreviewEntry(entry, containerWidth) {
	const pair = previewSize(entry);
	let width;
	let height;
	if (!pair) return false;
	width = resolvePreviewPixel(pair[0], containerWidth);
	height = resolvePreviewPixel(pair[1], containerWidth);
	if (!(width > 0) || !(height > 0)) return false;
	return { size: [width, height], percent: previewEntryHasPercent(entry) };
}

/*预览排列：对已解析成像素的尺寸做换列计算，纯函数，不读配置、不解析百分比。
 先在一列里从上到下放，超过可用高度时换到右侧新的一列继续。
 previewBorder 为单格白边框占用的总宽度（桌面 2px×2=4，移动端 1px×2=2）*/
function layoutPreviewSizes(sizes, limit, previewBorder = 4) {
	const gap = PREVIEW_GAP;
	let colWidth = 0;
	let colHeight = 0;
	let totalWidth = 0;
	let columns = 0;
	let maxColHeight = 0;
	let outerW;
	let outerH;
	let need;
	let i;
	for (i = 0; i < sizes.length; i++) {
		outerW = sizes[i][0] + previewBorder;
		outerH = sizes[i][1] + previewBorder;
		need = colHeight > 0 ? colHeight + gap + outerH : outerH;
		if (colHeight > 0 && limit > 0 && need > limit) {
			/*当前列放不下：结算这一列，从右侧新列重新往下放*/
			totalWidth += (columns > 0 ? gap : 0) + colWidth;
			if (colHeight > maxColHeight) maxColHeight = colHeight;
			columns++;
			colWidth = outerW;
			colHeight = outerH;
		} else {
			if (outerW > colWidth) colWidth = outerW;
			colHeight = need;
		}
	}
	if (colHeight > 0) {
		totalWidth += (columns > 0 ? gap : 0) + colWidth;
		if (colHeight > maxColHeight) maxColHeight = colHeight;
		columns++;
	}
	return {
		width: totalWidth,
		height: limit > 0 ? limit : maxColHeight,
		contentHeight: maxColHeight,
		columns: columns,
		sizes: sizes
	};
}

/*把预览配置一次解析成像素 pair 列表，并同时给出「本次是否含百分比」。
  一趟遍历出两个结果，避免响应式每轮再单独遍历一遍配置判断百分比。
  baseWidth 为挂载容器宽度（百分比基准）*/
function resolvePreviewList(preview, baseWidth) {
	const sizes = [];
	let percent = false;
	let entry;
	let i;
	if (!isArray(preview)) return { sizes: sizes, percent: false };
	for (i = 0; i < preview.length; i++) {
		entry = resolvePreviewEntry(preview[i], baseWidth);
		if (!entry) continue;
		sizes.push(entry.size);
		if (entry.percent) percent = true;
	}
	return { sizes: sizes, percent: percent };
}

/*预览像素解析缓存：键是「配置引用 + 基准宽度」，
  同一份配置在同一基准宽下只解析一次，响应式每轮不再重复解析百分比与字符串。
  缓存存解析结果，调用方要裁剪时自行拷贝，避免原地改写污染缓存*/
function previewPixelsCache(instance, preview, baseWidth) {
	const arg = instance && instance.arg;
	let cache;
	let result;
	if (!arg || !isArray(preview)) return { sizes: [], percent: false };
	cache = arg._spPreviewPixels;
	if (cache && cache.base === preview && cache.width === baseWidth) return cache.result;
	result = resolvePreviewList(preview, baseWidth);
	arg._spPreviewPixels = { base: preview, width: baseWidth, result: result };
	return result;
}

/*拷贝一份像素尺寸：裁剪按上限改写尺寸，缓存里的原值不能被改*/
function copyPreviewSizes(sizes) {
	const list = [];
	let i;
	for (i = 0; i < sizes.length; i++) list.push([sizes[i][0], sizes[i][1]]);
	return list;
}

/*预览单格白边框占用的总宽度：移动端 1px×2，桌面 2px×2*/
function previewBorderWidth(mobileLayout) {
	return mobileLayout ? 2 : 4;
}

/*按 width × numerator / denominator 等比缩小一组像素尺寸，最小 1px；返回新数组，不改输入*/
function scalePreviewSizes(sizes, numerator, denominator) {
	const list = [];
	let i;
	for (i = 0; i < sizes.length; i++) {
		list.push([
			Math.max(1, Math.floor(sizes[i][0] * numerator / denominator)),
			Math.max(1, Math.floor(sizes[i][1] * numerator / denominator))
		]);
	}
	return list;
}

/*像素尺寸按宽度预算缩小（原地改写），最多尝试 5 次；返回最终排列结果。
   预览已解析、单格已封顶时使用，调用方直接复用 sizes 作为最终预览尺寸*/
function shrinkPreviewToWidth(sizes, maxWidth, limit, previewBorder) {
	let layout = layoutPreviewSizes(sizes, limit, previewBorder);
	let scale;
	let attempt = 0;
	while (maxWidth > 0 && layout.width > maxWidth && attempt < 5) {
		scale = Math.min(0.95, maxWidth / layout.width);
		for (let i = 0; i < sizes.length; i++) {
			sizes[i][0] = Math.max(1, Math.floor(sizes[i][0] * scale));
			sizes[i][1] = Math.max(1, Math.floor(sizes[i][1] * scale));
		}
		layout = layoutPreviewSizes(sizes, limit, previewBorder);
		attempt++;
	}
	return layout;
}

/*预览排列：maxHeight 为可用高度（截图区高度），baseWidth 为百分比基准（挂载容器宽度）；
  返回整体占位宽高和解析后的像素尺寸。移动端白边框 1px，桌面 2px，占位宽度按同一值计算*/
function previewLayout(arg, baseWidth, maxHeight) {
	const limit = maxHeight > 0 ? maxHeight : (safeParseFloat(arg.scopeHeight) || 0);
	return layoutPreviewSizes(resolvePreviewList(arg.preview, baseWidth).sizes, limit, previewBorderWidth(arg && arg.mobileUI));
}

/*预览单格宽高上限：超过上限的按上限裁掉（预览上限为 (容器宽度 - 特效区宽度) × PREVIEW_MAX_RATIO）*/
function capPreviewSizes(sizes, maxSize) {
	let i;
	if (!(maxSize > 0)) return sizes;
	for (i = 0; i < sizes.length; i++) {
		if (sizes[i][0] > maxSize) sizes[i][0] = Math.max(1, Math.round(maxSize));
		if (sizes[i][1] > maxSize) sizes[i][1] = Math.max(1, Math.round(maxSize));
	}
	return sizes;
}

/*截图区优先：按设定宽高给截图区留够位置，预览只能用剩下的宽度。
   从配置尺寸开始等比缩小，取放得下的最大尺寸（优先一列上下排，超过高度上限才换到右侧新列）*/
function fitPreviewToSpace(sizes, available, limit, previewBorder) {
	let scaled;
	let layout;
	let low = 1;
	let high = 9999;
	let best = false;
	let mid;
	if (!(available > 0) || !sizes.length) return false;
	layout = layoutPreviewSizes(sizes, limit, previewBorder);
	if (layout.width <= available) return layout;
	/*缩得越小排列越窄：二分找「宽度 ≤ 可用宽度」的最大缩放比例（0.01% 精度），
	   避免按固定步长递减时跳过刚好放得下的尺寸，白白空出 1~2px*/
	while (low <= high) {
		mid = (low + high) >> 1;
		scaled = scalePreviewSizes(sizes, mid, 10000);
		layout = layoutPreviewSizes(scaled, limit, previewBorder);
		if (layout.width <= available) {
			best = layout;
			low = mid + 1;
		} else {
			high = mid - 1;
		}
	}
	return best;
}

/*设定尺寸本身占满可用宽度（例如 100% / auto）时的排版：
   预览换列取决于截图区高度，截图区高度又取决于预览宽度，从设定高度起算，迭代到尺寸稳定。
   先按设定高度初排，再按最终高度收尾；只缩不放，保证预览占位和截图区预留宽度一致*/
function fitPreviewScope(pixels, baseWidth, baseHeight, containerWidth, chromeWidth, previewBorder) {
	let layout;
	let size;
	let preview;
	let sizes;
	let next;
	if (!pixels || !pixels.length) return { preview: [], size: false, layout: false };
	const budget = Math.max(0, containerWidth - chromeWidth - MIN_SCOPE_WIDTH);
	let limit = resolveScopeSize(baseWidth, baseHeight, containerWidth, Math.max(0, containerWidth - chromeWidth)).height;
	for (let pass = 0; pass < 4; pass++) {
		sizes = clonePreview(pixels);
		layout = shrinkPreviewToWidth(sizes, budget, limit, previewBorder);
		preview = sizes;
		size = resolveScopeSize(baseWidth, baseHeight, containerWidth, Math.max(0, containerWidth - chromeWidth - layout.width));
		if (size.height === limit) break;
		limit = size.height;
	}
	/*收尾：按最终高度重新排列并按新宽度重算，沿用上一轮的尺寸继续缩，重复到尺寸稳定*/
	for (let pass = 0; pass < 6; pass++) {
		layout = shrinkPreviewToWidth(sizes, budget, size.height, previewBorder);
		preview = sizes;
		next = resolveScopeSize(baseWidth, baseHeight, containerWidth, Math.max(0, containerWidth - chromeWidth - layout.width));
		if (next.width === size.width && next.height === size.height) {
			size = next;
			break;
		}
		size = next;
	}
	return { preview: preview, size: size, layout: layout };
}

/*预览尺寸是否已是像素：每一项都必须是「宽高两个纯整数且为正数」。
  带百分号的配置必须按容器宽度换算，不能当像素直接用；
  非整数是原始配置（解析时要四舍五入），也必须走解析路径；
  项里多于两个值时解析路径会归一成宽高两项，这里不归一就不能当像素用；
  响应式末尾 arg.preview 已写成像素，走这里直接排列，省掉一轮解析*/
function isPreviewPixelList(value) {
	let i;
	let part;
	if (!isArray(value)) return false;
	for (i = 0; i < value.length; i++) {
		if (!isArray(value[i])) return false;
		if (value[i].length !== 2) return false;
		for (part = 0; part < 2; part++) {
			const item = value[i][part];
			if (!isNumber(item)) return false;
			if (Math.floor(item) !== item) return false;
			if (!(item > 0)) return false;
		}
	}
	return true;
}

/*把排列结果写到预览 DOM：宽度、高度没变时不重复写样式；返回占位宽度。
  arg.preview 在排列时已是像素尺寸，直接排；不是像素（仍是原始配置）时按配置解析，
  此处没有百分比基准宽度，百分比项解析不出尺寸*/
function applyPreviewLayout(preview, arg) {
	const pixels = arg && arg.preview;
	const layout = isPreviewPixelList(pixels) ?
		layoutPreviewSizes(pixels, safeParseFloat(arg.scopeHeight) || 0, previewBorderWidth(arg && arg.mobileUI)) :
		previewLayout(arg, 0);
	const dom = preview.dom;
	let width;
	let height;
	if (dom) {
		width = layout.width > 0 ? layout.width + "px" : "";
		height = layout.height > 0 ? layout.height + "px" : "";
		if (dom.style.width !== width) dom.style.width = width;
		if (dom.style.height !== height) dom.style.height = height;
	}
	preview.domWidth = layout.width;
	return layout;
}

/*预览 DOM 跟随当前布局配置：PC 用全局 preview，移动端按 mobilePreview 覆盖；
  配置变化时重建节点，配置没变时复用，避免切换断点后预览数量对不上*/
function syncPreviewDom(instance, arg) {
	const preview = instance.preview;
	const base = previewBaseFor(arg, !!arg.mobileUI);
	const enabled = isArray(base) && base.length > 0;
	const rotate = instance.rotate;
	let source = false;
	let image;
	let state;
	if (preview.dom && (!enabled || instance._previewBase !== base)) {
		/*重建前记住当前预览图地址，GIF / 特效后的地址也能沿用*/
		image = preview.dom.getElementsByTagName("img")[0];
		if (image && image.src && image.src !== BLANK_IMAGE) source = image.src;
		if (preview.dom.parentNode) preview.dom.parentNode.removeChild(preview.dom);
		preview.dom = false;
		preview.domimg = false;
		preview.tileNodes = null;
		resetPreviewCaches(preview);
		preview.domWidth = 0;
		/*释放旧预览节点与参数引用，共享 handle/close_ 自动退回基础分支*/
		preview._arg = false;
		preview._main = false;
		preview._clipNodes = null;
	}
	if (!enabled) {
		instance._previewBase = base;
		return;
	}
	if (preview.dom || !arg.preview.length) return;
	preview.run(arg, instance);
	instance._previewBase = base;
	/*重建时可能还没有预览参数对象（例如首次在关闭预览的布局载图），按当前几何现建一份*/
	state = previewStateFor(instance, true);
	state.imgUrl = source || instance._previewImgUrl || (instance.runImgUrl && instance.runImgUrl[0]) || false;
	/*重建后图片节点是全新的：旋转中的预览必须重写 rotate / translate，否则跨断点后预览退回未旋转画面*/
	if (rotate && instance.transform) {
		state.styleR = instance.transform;
		state.R = [`rotate(${rotate}deg)`, StageGeometry.rotateSlate(instance.ImgWidth, instance.ImgHeight, rotate)];
	} else {
		state.styleR = false;
		state.R = false;
	}
	preview.handle(state, true, arg);
}

/*预览图包：包与预览地址成对保存，只有地址仍对得上时才视为当前预览图包，换图后不会拿到旧包。
  source 保持原样（Blob / File / base64 / URL），这里只存引用，不做编码或格式转换*/
function setPreviewPackage(html5, source, url) {
	if (!html5 || !url) return;
	const pack = html5.previewPackage;
	if (pack) {
		pack.source = source || url;
		pack.url = url;
		return;
	}
	html5.previewPackage = {
		source: source || url,
		url: url
	};
}

/*确认预览地址有对应的包：没有包或地址已变化时退回地址本身，同样不做转换*/
function ensurePreviewPackage(html5, url) {
	if (!html5 || !url) return;
	if (!html5.previewPackage || html5.previewPackage.url !== url) setPreviewPackage(html5, url, url);
}

/*当前预览图包：地址对得上返回记录的 Blob / File / base64 / URL，对不上时原样返回当前预览地址*/
function currentPreviewPackage(instance, url) {
	const img = instance && instance.arg && instance.arg.ImgMain;
	const pack = instance && instance.HTML5 && instance.HTML5.previewPackage;
	if (pack) {
		if (pack.url === url) return pack.source;
		/*压缩后的预览地址可能只写在 ImgMain.src 上（如远端 GIF），同样按地址匹配*/
		if (img && pack.url === img.src) return pack.source;
	}
	return url || false;
}

/*当前原图包：优先压缩前记录的原图，其次 GIF 原文件/原地址；没有独立原图时与预览图包是同一张图*/
function currentOriginalPackage(instance, previewPackage) {
	const html5 = instance && instance.HTML5;
	if (html5 && html5.originalPackage) return html5.originalPackage;
	if (instance && instance._gifSource) return instance._gifSource;
	if (instance && instance._gifRemoteUrl) return instance._gifRemoteUrl;
	return previewPackage;
}

/*“原图”特效：直接切回真原图，不重新编码、不写特效缓存。
  只读已记录的原始引用，绝不用当前特效图再生成一份“原图副本”*/
function restoreOriginalPreview(instance) {
	const html5 = instance.HTML5;
	/*双图模式回到压缩预览（小图，不解码原图）；单图模式回到原图自身（或强制静态 GIF 的首帧 Blob 指针）*/
	const url = html5.previewObjectUrl || html5.originalSource;
	if (!url) return false;
	const source = html5.separateOriginal ? (html5.previewBlob || url) : (html5.originalPackage || url);
	/*当前预览若是特效生成的 Blob 地址，切回原图后立即释放，避免残留大图*/
	if (html5.BOLBID && html5.BOLBID !== url) releaseBlobUrl(html5);
	html5.SetSrc(url, instance.arg.ImgMain, instance.preview.domimg);
	instance.runImgUrl = [url, null, true];
	setPreviewPackage(html5, source, url);
	return true;
}

/*截图框变化钩子缓存复位：清空去重键，并释放基准图描述里持有的图包引用*/
function resetCropHookState(instance) {
	if (!instance || !instance._cropHookActive) return;
	const crop = instance._cropHookCrop;
	const image = instance._cropHookImage;
	const rect = instance._cropHookRect;
	instance._cropHookKey = false;
	if (crop) {
		crop.left = crop.top = crop.width = crop.height = 0;
	}
	if (rect) {
		rect.cropWidth = rect.cropHeight = rect.cropX = rect.cropY = 0;
	}
	if (image) {
		image.cropWidth = image.cropHeight = image.cropX = image.cropY = image.originalWidth = image.originalHeight = 0;
		image.rotate = 0;
		image.effectName = "";
		image.previewPackage = false;
		image.originalPackage = false;
	}
}

/*统一调用可吞异常的可选钩子：按原始参数个数调用，异常返回 undefined 不影响插件流程*/
function invokeHook(fn, instance, arg1, arg2) {
	try {
		return arguments.length > 3 ? fn.call(instance, arg1, arg2) : fn.call(instance, arg1);
	} catch (error) {
		return undefined;
	}
}

/*事件名到内部键缓存：钩子检查/派发高频路径不再重复拼字符串*/
const EVENT_KEYS = Object.create(null);
const EVENT_CROP_CHANGE = "ev:cropChange";
function eventKeyOf(name) {
	const text = String(name);
	return EVENT_KEYS[text] || (EVENT_KEYS[text] = "ev:" + text);
}

/*是否注册了指定事件的监听器：没有钩子时调用方直接跳过通知准备*/
function hasHookListener(instance, name) {
	const list = instance._events && instance._events[eventKeyOf(name)];
	return !!(list && list.length);
}

/*截图框变化钩子：拖动、拉伸、图片缩放、旋转、切换特效和布局变化都会汇总到这里。
  同一组截框/图片数据只触发一次，避免一次操作里多个调用点重复回调*/
function notifyCropChange(instance) {
	const arg = instance && instance.arg;
	let last;
	let crop;
	let image;
	let rect;
	let html5;
	let baseWidth;
	let baseHeight;
	let previewUrl;
	let effectName;
	let rotate;
	let hasOriginal;
	let hasGifOriginal;
	let send;
	let pair;
	let baseSend;
	let optionHook;
	let listeners;
	let previewPackage;
	let originalPackage;
	let screen;
	let cropLeft;
	let cropTop;
	let len;
	let i;
	/*调用方已确认 cropChange 已启用，这里只兜底参数在回调前失效*/
	if (!arg) return;
	/*整段布局（如 resizeLayout）会多次写截框，这里只在最终状态统一触发一次*/
	if (instance._cropQuiet) return;
	const formAllW = instance.formAllW;
	const formAllH = instance.formAllH;
	if (!(instance.ImgWidth > 0) || !(instance.ImgHeight > 0) || !(formAllW > 0) || !(formAllH > 0)) return;
	html5 = instance.HTML5;
	/*画布剪裁的基准图尺寸与保存链一致：双图模式用原图尺寸，压缩 GIF 用原图尺寸，其余用当前工作图尺寸*/
	const imgOWidth = instance.ImgOWidth;
	const imgOHeight = instance.ImgOHeight;
	const gifOWidth = instance._gifOriginalWidth;
	const gifOHeight = instance._gifOriginalHeight;
	hasOriginal = hasSeparateOriginal(html5);
	hasGifOriginal = !hasOriginal && !!(instance._gifSource || instance._gifRemoteUrl) &&
		gifOWidth > 0 && gifOHeight > 0;
	if (hasOriginal) {
		baseWidth = html5.originalWidth;
		baseHeight = html5.originalHeight;
	} else if (hasGifOriginal) {
		baseWidth = gifOWidth;
		baseHeight = gifOHeight;
	} else {
		baseWidth = imgOWidth;
		baseHeight = imgOHeight;
	}
	if (!(baseWidth > 0) || !(baseHeight > 0)) return;
	/*地址优先用 run 记录的原始字符串，避免 ImgMain.src 把相对地址解析成绝对地址*/
	const imgMain = arg.ImgMain;
	previewUrl = (instance.runImgUrl && isString(instance.runImgUrl[0]) && instance.runImgUrl[0]) ||
		(imgMain && isString(imgMain.src) && imgMain.src) || "";
	effectName = html5 && isString(html5._effectName) ? html5._effectName : "";
	rotate = instance.rotate % 360;
	if (!isFinite(rotate)) rotate = 0;
	if (rotate < 0) rotate += 360;
	/*高频钩子：复用几何对象，和 CoordinateData / buildStatic 共用同一套裁剪计算*/
	send = instance._cropHookSend || (instance._cropHookSend = createCropSendState());
	pair = instance._cropHookPair || (instance._cropHookPair = { a: 1, b: 1 });
	screen = instance._cropHookScreen || (instance._cropHookScreen = { left: 0, top: 0 });
	readCropSend(instance, send, pair, screen);
	if (hasOriginal || hasGifOriginal) {
		baseSend = instance._cropHookBaseSend || (instance._cropHookBaseSend = createCropSendState());
		mapCropSend(send, imgOWidth, imgOHeight, baseWidth, baseHeight, baseSend);
	} else {
		baseSend = send;
	}
	rect = instance._cropHookRect || (instance._cropHookRect = { cropWidth: 0, cropHeight: 0, cropX: 0, cropY: 0 });
	writeCropRect(baseSend, baseWidth, baseHeight, rect);
	/*与 image 裁剪数据共用同一份真实渲染矩形差值，避免旋转后屏幕坐标与视觉截框错位*/
	cropLeft = screen.left;
	cropTop = screen.top;
	previewPackage = currentPreviewPackage(instance, previewUrl);
	originalPackage = currentOriginalPackage(instance, previewPackage);
	/*逐项比较最终输出：几何/旋转/特效/图包任一变化才触发，复用同一数组不逐帧分配*/
	last = instance._cropHookKey;
	if (last &&
		last[0] === cropLeft && last[1] === cropTop &&
		last[2] === formAllW && last[3] === formAllH &&
		last[4] === rect.cropWidth && last[5] === rect.cropHeight &&
		last[6] === rect.cropX && last[7] === rect.cropY &&
		last[8] === baseWidth && last[9] === baseHeight &&
		last[10] === rotate && last[11] === effectName &&
		last[12] === previewPackage && last[13] === originalPackage &&
		last[14] === previewUrl) return;
	if (!last) last = instance._cropHookKey = new Array(15);
	last[0] = cropLeft;
	last[1] = cropTop;
	last[2] = formAllW;
	last[3] = formAllH;
	last[4] = rect.cropWidth;
	last[5] = rect.cropHeight;
	last[6] = rect.cropX;
	last[7] = rect.cropY;
	last[8] = baseWidth;
	last[9] = baseHeight;
	last[10] = rotate;
	last[11] = effectName;
	last[12] = previewPackage;
	last[13] = originalPackage;
	last[14] = previewUrl;
	/*高频钩子：复用同一份参数对象，原地更新字段，不逐帧新建副本*/
	crop = instance._cropHookCrop || (instance._cropHookCrop = { left: 0, top: 0, width: 0, height: 0 });
	image = instance._cropHookImage || (instance._cropHookImage = {
		cropWidth: 0, cropHeight: 0, cropX: 0, cropY: 0,
		originalWidth: 0, originalHeight: 0, effectName: "", rotate: 0,
		previewPackage: false, originalPackage: false
	});
	/*crop 相对图片实际显示区域：与 readCropSend 共用真实矩形差值，旋转后也能与截框所见对齐*/
	crop.left = cropLeft;
	crop.top = cropTop;
	crop.width = formAllW;
	crop.height = formAllH;
	image.cropWidth = rect.cropWidth;
	image.cropHeight = rect.cropHeight;
	image.cropX = rect.cropX;
	image.cropY = rect.cropY;
	image.originalWidth = baseWidth;
	image.originalHeight = baseHeight;
	image.rotate = rotate;
	image.effectName = effectName;
	/*预览图包 / 原图包：Blob 就是 Blob、base64 就是字符串、URL 就是地址，全部原样引用*/
	image.previewPackage = previewPackage;
	image.originalPackage = originalPackage;
	optionHook = arg.cropChange;
	if (isFunction(optionHook)) invokeHook(optionHook, instance, crop, image);
	/*option 回调里可能新注册监听器，分发前统一取一次*/
	listeners = instance._events && instance._events[EVENT_CROP_CHANGE];
	/*高频事件直接分发：避免 emit 的 arguments/监听数组复制分配；先取长度保持本轮快照语义；
	  单个监听器异常由 invokeHook 统一吞掉，不影响其他监听器和截框流程*/
	if (isArray(listeners)) {
		len = listeners.length;
		for (i = 0; i < len; i++) invokeHook(listeners[i], instance, crop, image);
	}
}

/*非负数值配置：0 合法；非法值回退 defaults 中同名参数*/
function normalizeNonNegativeNumber(value, name) {
	const number = safeParseFloat(value);
	if (isFinite(number) && number >= 0) return number;
	return window.shearphoto.defaults[name];
}

/*透明度：限制在 0~1；非法值回退 defaults 中同名参数*/
function normalizeOpacity(value, name) {
	const number = safeParseFloat(value);
	if (!isFinite(number)) return window.shearphoto.defaults[name];
	return Math.min(1, Math.max(0, number));
}

/*强制设备：auto 按视口宽度自动判断；mobile 强制手机端；pc 强制 PC 端；非法值回退 defaults.forceDevice*/
function normalizeForceDevice(value) {
	const mode = isString(value) ? value.replace(RE_TRIM, "").toLowerCase() : "";
	return mode === "mobile" || mode === "pc" ? mode : window.shearphoto.defaults.forceDevice;
}

/*编辑区尺寸：正数或正百分比字符串保留；四个尺寸参数都支持 "auto"（等价 100%）。
  0、负数与非法值回退 defaults；这是唯一的参数兜底点，后续布局不再重复判断有效性*/
function normalizeScopeSize(value, name, allowAuto) {
	const text = isString(value) ? value.replace(RE_TRIM, "").toLowerCase() : value;
	if (allowAuto && text === "auto") return "auto";
	const number = safeParseFloat(text);
	if (!isFinite(number) || number <= 0) return window.shearphoto.defaults[name];
	return isPercentSize(text) ? text : Math.round(number);
}

/*单个比例项写进 result：第 0 项是比例（允许 0），第 1/2 项是宽高（正数或百分比字符串）。
  返回 false 表示这一项非法，调用方保留原值；空字符串、null、undefined 都会落到这里*/
function readProportionalItem(value, index, result) {
	const number = safeParseFloat(value);
	if (!isFinite(number)) return false;
	if (index === 0) {
		if (number < 0) return false;
		result[0] = number;
		return true;
	}
	if (!(number > 0)) return false;
	/*百分比只保留语义，具体像素等布局阶段按截图区宽度换算*/
	result[index] = isPercentSize(value) ? number + "%" : number;
	return true;
}

/*截框比例：[比例, 初始宽, 初始高]；比例 0 表示自由比例。
  宽/高支持百分比字符串（"37%"），表示截图区宽度的 37%；数字仍按绝对像素处理。
  缺省项和非法项沿用 fallback：初始化传默认配置，动态修改传当前配置，避免只改比例时把宽高重置*/
function normalizeProportional(value, fallback) {
	const base = fallback || DEFAULT_PROPORTIONAL;
	const result = [base[0], base[1], base[2]];
	let i;
	if (!isArray(value)) {
		/*初始化只认纯数字比例；动态修改还兼容 "1.5" 这类字符串数字*/
		if (!fallback && !isNumber(value)) return result;
		readProportionalItem(value, 0, result);
		return result;
	}
	for (i = 0; i < 3; i++) readProportionalItem(value[i], i, result);
	return result;
}

/*宽/高配置项是否为百分比字符串：只认末尾的 %，避免 "37%foo" 被误判*/
function isPercentSize(value) {
	return isString(value) && RE_PERCENT.test(value);
}

/*单个宽/高配置项换算成像素：百分比以截图区宽度为基准，数字保持原值*/
function resolveProportionalSide(value, scopeWidth, fallback) {
	const number = safeParseFloat(value);
	if (!isFinite(number) || number <= 0) return fallback;
	if (!isPercentSize(value)) return number;
	return scopeWidth > 0 ? number / 100 * scopeWidth : fallback;
}

/*把 [比例, 宽, 高] 解析成当前截图区下的像素尺寸；比例 > 0 时高度由宽度推导，第三项无效。
  ratio 可选：调用方已解析过比例时直接传入，未传时沿用原逻辑解析*/
function resolveCropPreset(proportional, scopeWidth, ratio) {
	const resolvedRatio = ratio === undefined ? safeParseFloat(proportional[0]) || 0 : ratio;
	const width = resolveProportionalSide(proportional[1], scopeWidth, 130);
	if (resolvedRatio > 0) return [width, width / resolvedRatio];
	return [width, resolveProportionalSide(proportional[2], scopeWidth, 130)];
}

/*当前比例配置是否包含百分比尺寸；自由比例时第三项才参与判断*/
function proportionalUsesPercent(proportional, ratio) {
	if (!proportional) return false;
	const resolvedRatio = ratio === undefined ? safeParseFloat(proportional[0]) || 0 : ratio;
	/*比例 > 0 时高度由宽度推导，第三项无效，只看宽度*/
	if (resolvedRatio > 0) return isPercentSize(proportional[1]);
	return isPercentSize(proportional[1]) || isPercentSize(proportional[2]);
}

/*仅百分比配置参与响应式重算；纯数字配置返回 null，保持固定像素的原有行为*/
function resolveResponsiveCropSize(arg, boxW, boxH, imgW, imgH, min) {
	const proportional = arg && arg.proportional;
	let preset;
	let ratio;
	if (!proportional) return null;
	ratio = safeParseFloat(proportional[0]) || 0;
	if (!proportionalUsesPercent(proportional, ratio)) return null;
	preset = resolveCropPreset(proportional, boxW, ratio);
	return clampCropSize(preset[0], preset[1], boxW, boxH, imgW, imgH, ratio, min);
}

/*开启高质量平滑缩放，降低缩放后的模糊和锯齿*/
function useHighQualitySmoothing(ctx) {
	if (!ctx) return;
	if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = true;
	if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
}

function imageTypesText(types) {
	const result = [];
	const seen = {};
	let jpeg = false;
	let heic = false;
	let avif = false;
	let i;
	let item;
	if (!types || !types.length) return t("ui.none");
	for (i = 0; i < types.length; i++) {
		item = types[i];
		if (item === "jpg" || item === "jpeg" || item === "jpe" || item === "jfif") {
			if (!jpeg) result.push("JPG");
			jpeg = true;
		} else if (item === "heic" || item === "heif" || item === "hif" || item === "heics" || item === "heifs") {
			if (!heic) result.push("HEIC");
			heic = true;
		} else if (item === "avif" || item === "avifs") {
			if (!avif) result.push("AVIF");
			avif = true;
		} else if (!seen[item]) {
			seen[item] = true;
			result.push(item.toUpperCase());
		}
	}
	return result.join("、");
}

function getImageAccept(types) {
	const list = [];
	let i;
	if (!types) return IMAGE_ACCEPT;
	/*空数组表示所有类型都被排除，用不存在的扩展名避免文件选择器展示可选的图片*/
	if (!types.length) return ".none";
	for (i = 0; i < types.length; i++) list.push(`.${types[i]}`);
	return list.join(",");
}

function isHeicUrl(url) {
	return RE_HEIC_EXT.test(String(url || "").split(RE_URL_SUFFIX)[0]);
}

/*判断任务表里是否还有未完成项：特效 Worker 空闲回收使用*/
function hasPendingTask(pending) {
	for (const key in pending) {
		if (Object.prototype.hasOwnProperty.call(pending, key)) return true;
	}
	return false;
}

/*--------------------------HEIC 能力接口开始-------------------------------------------------------------------------------*/
/*支持 Worker 时：HEIC 解码在独立 Worker 内完成，主线程不下载、不执行 1.3MB 解码器；
  浏览器不支持 Worker / 缺少 OffscreenCanvas / Worker 失败时才按需加载 shearphoto-heic.js 主线程兜底。
  HEIC 解码器底层上下文无法安全跨次复用，单次任务完成/失败后立即终止 Worker，避免 WASM 内存累积。*/
let heicWorkerUrl = "";
let heicWorkerSupportedCache = null;
const HEIC_WORKER_TIMEOUT = 60000;

/*能力检测只算一次：环境不会在运行期变化*/
function heicWorkerSupported() {
	if (heicWorkerSupportedCache === null) {
		heicWorkerSupportedCache = !!(!isUndefined(window.Worker) && !isUndefined(window.OffscreenCanvas));
	}
	return heicWorkerSupportedCache;
}

function heicFallbackError(error) {
	const errorText = t("error.heic.decoderLoad");
	const err = error instanceof Error ? error : new Error(error && error.message ? error.message : errorText);
	err.heicFallback = true;
	return err;
}

function ensureHeicFallbackError(error) {
	return error && error.heicFallback !== undefined ? error : heicFallbackError(error);
}

function heicDecodeError(error) {
	const message = error && error.message ? error.message : (isString(error) ? error : t("error.heic.convert"));
	const err = new Error(message);
	err.heicFallback = false;
	return err;
}

/*Worker 脚本地址：打包器接管时由适配层返回同源文件地址；原生用法直接指向插件目录里的 xxx-worker.js，
  不再创建 Blob；并发只解析一次，同步抛错也转成 rejected Promise*/
let heicWorkerUrlTask = null;
function heicWorkerUrlReady() {
	if (heicWorkerUrl) return Promise.resolve(heicWorkerUrl);
	if (heicWorkerUrlTask) return heicWorkerUrlTask;
	const loader = window.shearphoto.pluginLoader;
	let source;
	try {
		source = loader && isFunction(loader.heicWorker) ?
			loader.heicWorker() :
			pluginUrlOf(PLUGIN_FILES.heicWorker);
	} catch (error) {
		return Promise.reject(ensureHeicFallbackError(error));
	}
	heicWorkerUrlTask = Promise.resolve(source).then(function(url) {
		heicWorkerUrlTask = null;
		if (!url) throw heicFallbackError(new Error(t("error.heic.decoderLoad")));
		heicWorkerUrl = url;
		return url;
	}, function(error) {
		heicWorkerUrlTask = null;
		throw ensureHeicFallbackError(error);
	});
	return heicWorkerUrlTask;
}

/*读取 Blob 为可转移的 ArrayBuffer：优先 Blob.arrayBuffer，旧环境退回 FileReader*/
function readHeicBuffer(blob) {
	if (blob && isFunction(blob.arrayBuffer)) return blob.arrayBuffer();
	if (isUndefined(window.FileReader)) return Promise.reject(new Error(t("error.heic.read")));
	return new Promise(function(resolve, reject) {
		const reader = new FileReader();
		bindLoadError(reader, function(fileReader) {
			resolve(fileReader.result);
		}, function() {
			reject(new Error(t("error.heic.read")));
		});
		reader.readAsArrayBuffer(blob);
	});
}

function decodeHeicWithWorker(blob) {
	if (!heicWorkerSupported()) {
		return Promise.reject(heicFallbackError(new Error(t("error.heic.unsupported"))));
	}
	return Promise.all([heicWorkerUrlReady(), readHeicBuffer(blob)]).then(function(values) {
		const url = values[0], buffer = values[1];
		return new Promise(function(resolve, reject) {
			let worker = null, timer = 0, settled = false;
			function finish(ok, value) {
				if (settled) return;
				settled = true;
				if (timer) {
					clearTimeout(timer);
					timer = 0;
				}
				if (worker) {
					off(worker, { message: onMessage, error: onError });
					try {
						worker.terminate();
					} catch (error) {}
					worker = null;
				}
				if (ok) resolve(value);
				else reject(value);
			}
			function onMessage(event) {
				const data = event.data || {};
				if (data.error) {
					/*ERR_CANVAS / ERR_DOM 属于 Worker 环境能力问题，交给主线程兜底；其余按解码失败处理*/
					finish(false, /^(ERR_CANVAS|ERR_DOM)/.test(String(data.error)) ?
						heicFallbackError(new Error(data.error)) : heicDecodeError(data.error));
				} else if (data.blob) {
					finish(true, data.blob);
				} else {
					finish(false, heicDecodeError(t("error.heic.convert")));
				}
			}
			function onError(event) {
				finish(false, heicFallbackError(new Error(event && event.message ? event.message : t("error.heic.decoderLoad"))));
			}
			try {
				worker = new Worker(url);
			} catch (error) {
				finish(false, heicFallbackError(error));
				return;
			}
			timer = setTimeout(function() {
				timer = 0;
				finish(false, heicFallbackError(new Error(t("error.heic.convert"))));
			}, HEIC_WORKER_TIMEOUT);
			on(worker, { message: onMessage, error: onError });
			try {
				worker.postMessage({ id: 1, buffer: buffer }, [buffer]);
			} catch (error) {
				finish(false, heicFallbackError(error));
			}
		});
	}, function(error) {
		throw ensureHeicFallbackError(error);
	});
}

/*主线程兜底就绪：解码库与页面引擎都已登记*/
function heicMainReady() {
	const ns = window.shearphotos;
	return !!(ns && isFunction(ns.heic2any) && ns.heicEngine);
}

/*按需加载 HEIC 主线程兜底：只加载自包含的 shearphoto-heic.js（解码库 + 主线程引擎），
  绝不加载 Worker 脚本；只有 Worker 不可用或失败时才下载*/
function loadHeicDecoder(success, fail) {
	if (heicMainReady()) {
		success();
		return;
	}
	loadPluginResource("heic", heicMainReady, {
		file: PLUGIN_FILES.heic,
		key: "heic",
		id: "shearphoto-heic-decoder",
		error: t("error.heic.decoderLoad")
	}).then(success, fail);
}

/*主线程 HEIC 引擎：解码器由 shearphoto-heic.js 的「HEIC 引擎」段登记，核心只保留加载与转发*/
let heicEngine = null;

/*HEIC 引擎登记在页面命名空间：解码器被另一个核心按 URL 去重加载时，这里零请求取回同一个引擎*/
const HEIC_HOST = {
	t: t
};

/*主线程解码器底层内存无法跨次安全复用：每次解码完成后释放引擎引用，下次按需加载干净实例*/
function resetHeicMainEngine() {
	heicEngine = null;
	const ns = window.shearphotos;
	if (ns) {
		ns.heicEngine = false;
		ns.heic2any = false;
	}
}

function convertHeicMain(blob, success, fail) {
	loadHeicDecoder(function() {
		const engine = heicEngine || (window.shearphotos && window.shearphotos.heicEngine);
		if (!engine) {
			fail(new Error(t("error.heic.convert")));
			return;
		}
		heicEngine = engine;
		engine.attach(HEIC_HOST);
		engine.decode(blob).then(function(result) {
			resetHeicMainEngine();
			success(result);
		}, function(error) {
			resetHeicMainEngine();
			fail(error || new Error(t("error.heic.convert")));
		});
	}, fail);
}

/*把 HEIC / HEIF 转成 PNG Blob：Worker 优先，失败或环境不支持时走主线程兜底*/
function convertHeic(blob, success, fail) {
	decodeHeicWithWorker(blob).then(success, function(error) {
		if (error && error.heicFallback === false) {
			fail(error);
			return;
		}
		convertHeicMain(blob, success, fail);
	});
}

function isGifType(type) {
	return String(type || "").toLowerCase() === "image/gif";
}

function isGifUrl(url) {
	return RE_GIF_EXT.test(String(url || "").split(RE_URL_SUFFIX)[0]);
}

/*--------------------------GIF 能力接口开始-------------------------------------------------------------------------------*/
/*GIF 主线程编排已内置核心：解码、逐帧特效、重编码优先走 Worker；
  shearphoto-gif.js 只含编解码库，主线程仅在兜底时按需加载；Worker 使用内联在自身脚本里的副本。*/
let gifCodec = null;

/*编解码库通过事件交接，不占用任何 window / self 全局变量；主线程与 Worker 各自监听所在全局*/
if (window.document) {
	on(window.document, "shearphoto:gif", function(event) {
		const detail = event && event.detail;
		if (!detail || !isFunction(detail.encode) || !isFunction(detail.decode)) return;
		gifCodec = detail;
	});
}

/*主线程兜底才需要编解码库：支持 Worker 时不会调用；并发请求由 loadPluginResource 合并*/
function loadGifCodec() {
	return loadPluginResource("gif", function() {
		return gifCodec;
	}, {
		file: PLUGIN_FILES.gif,
		key: "gif-lib",
		id: "shearphoto-gif-lib",
		error: t("error.gif.libLoad")
	});
}

/*特效结果缓存上限：最多留三个，超出后淘汰最久未用的*/
const EFFECT_CACHE_LIMIT = 3;

/*特效缓存读取：命中即置为最新，常用特效不会被淘汰*/
function effectCacheGet(cache, name) {
	const value = cache.get(name);
	if (value === undefined) return false;
	/*Map 按插入顺序迭代，删后重写即可移到最新*/
	cache.delete(name);
	cache.set(name, value);
	return value;
}

/*特效缓存写入：同名覆盖并置为最新，超出上限时淘汰最久未用的*/
function effectCachePut(cache, name, value) {
	cache.delete(name);
	cache.set(name, value);
	while (cache.size > EFFECT_CACHE_LIMIT) {
		cache.delete(cache.keys().next().value);
	}
}

/*特效缓存名快照：普通图与 GIF 共用同一份键集合口径*/
function effectCacheNames(cache) {
	return Array.from(cache.keys());
}

/*按名字批量删除缓存项：只删快照里记过的，保存后新加的结果保留*/
function effectCacheDrop(cache, names) {
	for (let i = 0; i < names.length; i++) {
		cache.delete(names[i]);
	}
}

const GifEngine = (function() {
	"use strict";
	/*GIF 主线程编排：状态全部存 WeakMap，不往实例挂字段；解码/编码优先走 Worker，主线程只做兜底。
	  帧像素统一以 raw RGBA 在两端流转，避免重复编解码；编解码库只在兜底路径通过 loadGifCodec 加载。*/
	const EFFECT_MAX_PIXELS = 3e7;
	const EFFECT_MAX_FRAMES = 300;
	const SAVE_MAX_PIXELS = 4e7;
	const SAVE_MAX_FRAMES = 500;
	/*帧数 / 总像素上限只维护一份：预览、压缩、保存与主线程兜底共用同一个限制对象*/
	const EFFECT_LIMITS = { maxFrames: EFFECT_MAX_FRAMES, maxPixels: EFFECT_MAX_PIXELS };
	const SAVE_LIMITS = { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS };
	const STATES = new WeakMap();
	let sourceSeq = 0;
	/*每个实例的 GIF 状态：源 ID、原始尺寸、特效缓存与令牌；WeakMap 随实例回收*/
	function stateOf(instance) {
		let state = STATES.get(instance);
		if (!state) {
			state = {
				sourceKey: null,
				sourceId: 0,
				meta: null,
				effectName: "",
				effectToken: 0,
				effectUrl: false,
				effectFrames: null,
				effectMeta: null,
				/*特效结果缓存池：按名字存编码结果，最多留三个，与普通图片同一套规则*/
				effects: new Map()
			};
			STATES.set(instance, state);
		}
		return state;
	}
	/*推进任务令牌：新预览、命中缓存和切回原图都会让旧任务立即失效*/
	function nextEffectToken(state) {
		state.effectToken = state.effectToken + 1;
		return state.effectToken;
	}
	/*释放帧画布像素，避免大图常驻内存*/
	function releaseFrames(frames) {
		if (!frames)
			return;
		for (let i = 0; i < frames.length; i++) {
			const frame = frames[i];
			if (frame && frame.canvas)
				frame.canvas.width = frame.canvas.height = 0;
		}
	}
	/*释放当前生效特效占用的地址与帧画布，保留缓存池；换特效、命中缓存、切原图共用*/
	function releaseCurrent(state) {
		revokeBlobUrl(window.URL, state.effectUrl);
		releaseFrames(state.effectFrames);
		state.effectUrl = false;
		state.effectFrames = null;
	}
	/*帧数 / 总像素上限校验：口径由编解码库提供，与 Worker 侧一致*/
	function validateMeta(codec, meta, limits) {
		const count = meta && meta.frames ? meta.frames.length : 0;
		const code = codec.validateGifLimits(meta, limits);
		if (code === "frames")
			throw new Error(t("error.gif.tooManyFrames", { frames: count, max: limits.maxFrames }));
		if (code === "pixels")
			throw new Error(t("error.gif.tooLarge"));
	}
	/*读取 Blob 为 ArrayBuffer：优先 Blob.arrayBuffer，旧环境退回 FileReader*/
	function readBlobBuffer(blob, success, fail) {
		/*现代浏览器直接用 Blob.arrayBuffer：少一次 FileReader 对象分配和事件封装*/
		if (blob && isFunction(blob.arrayBuffer)) {
			blob.arrayBuffer().then(success, function() {
				fail(new Error(t("error.file.read")));
			});
			return;
		}
		if (isUndefined(window.FileReader)) {
			fail(new Error(t("error.file.unsupported")));
			return;
		}
		const reader = new FileReader();
		bindLoadError(reader, function(fileReader) {
			success(fileReader.result);
		}, function() {
			fail(new Error(t("error.file.read")));
		});
		reader.readAsArrayBuffer(blob);
	}
	/*读取原 GIF 字节：本地文件直接读，远程地址走 fetch*/
	function readGifBuffer(instance, success, fail) {
		if (instance._gifSource) {
			readBlobBuffer(instance._gifSource, success, fail);
			return;
		}
		if (instance._gifRemoteUrl) {
			if (!isFunction(fetch)) {
				fail(new Error(t("error.gif.unsupported")));
				return;
			}
			fetch(instance._gifRemoteUrl).then(function(response) {
				if (!response || !response.ok)
					throw new Error(t("error.gif.download"));
				return response.arrayBuffer();
			}).then(success, fail);
			return;
		}
		fail(new Error(t("error.gif.missing")));
	}
	/*源唯一 ID：换源时重新编号并清掉旧尺寸，Worker 据此复用解码缓存*/
	function sourceIdOf(instance) {
		const state = stateOf(instance);
		const key = instance._gifSource || instance._gifRemoteUrl || null;
		if (state.sourceKey !== key) {
			state.sourceKey = key;
			state.sourceId = ++sourceSeq;
			state.meta = null;
		}
		return state.sourceId;
	}
	/*Worker 返回的 raw RGBA 帧转主线程 canvas*/
	function rawToCanvas(raw) {
		const canvas = createCanvas(raw.width, raw.height);
		canvas.getContext("2d").putImageData(new ImageData(raw.data, raw.width, raw.height), 0, 0);
		return canvas;
	}
	function framesFromRaw(rawFrames) {
		const frames = [];
		for (let i = 0; i < rawFrames.length; i++)
			frames.push({ canvas: rawToCanvas(rawFrames[i]), delay: rawFrames[i].delay });
		return frames;
	}
	/*读取并解码 GIF 为帧列表：优先 Worker 解码，失败或不可用时退主线程*/
	function readFrameList(instance, success, fail, limits) {
		const worker = window.shearphoto.effectWorker;
		if (worker.supported()) {
			readGifBuffer(instance, function(buffer) {
				worker.gifDecode({
					sourceId: sourceIdOf(instance),
					buffer,
					limits
				}).then(function(res) {
					const meta = res.meta || { width: res.width, height: res.height };
					stateOf(instance).meta = meta;
					success({ meta: meta, frames: framesFromRaw(res.frames) });
				}, function(error) {
					if (error && error.limit) {
						fail(error);
						return;
					}
					readFrameListMain(instance, success, fail, limits);
				});
			}, fail);
			return;
		}
		readFrameListMain(instance, success, fail, limits);
	}
	/*主线程兜底解码：按需加载编解码库，截断 GIF 先修复再重解*/
	function readFrameListMain(instance, success, fail, limits) {
		readGifBuffer(instance, function(buffer) {
			loadGifCodec().then(function(codec) {
				const frameList = [];
				try {
					let meta;
					let frames;
					let current = buffer;
					try {
						meta = codec.decode(current);
						validateMeta(codec, meta, limits);
						frames = codec.decodeFrames(current, { gif: meta });
						if (!frames || !frames.length)
							throw new Error(t("error.gif.frameRead"));
					} catch (firstError) {
						const salvaged = codec.salvageGifBuffer(current);
						if (!salvaged)
							throw firstError;
						current = salvaged;
						meta = codec.decode(current);
						validateMeta(codec, meta, limits);
						frames = codec.decodeFrames(current, { gif: meta });
						if (!frames || !frames.length)
							throw new Error(t("error.gif.frameRead"));
					}
					for (let i = 0; i < frames.length; i++) {
						const frame = frames[i];
						const canvas = createCanvas(frame.width, frame.height);
						const ctx = canvas.getContext("2d");
						const imageData = ctx.createImageData(frame.width, frame.height);
						imageData.data.set(frame.data);
						ctx.putImageData(imageData, 0, 0);
						frameList.push({
							canvas,
							delay: isNumber(frame.delay) && isFinite(frame.delay) ? frame.delay : 50
						});
						frames[i] = null;
					}
					stateOf(instance).meta = meta;
					success({ meta, frames: frameList });
				} catch (error) {
					releaseFrames(frameList);
					fail(/^GIF (帧数|尺寸)/.test(error && error.message || "") ? error : new Error(t("error.gif.corrupt")));
				}
			}, fail);
		}, fail);
	}
	/*主线程兜底逐帧特效：串行处理，令牌变化时立即停止并释放已处理帧*/
	function applyFramesEffect(frames, name, tokenCheck, success, fail) {
		let index = 0;
		let finished = false;
		function stop() {
			finished = true;
			releaseFrames(frames);
		}
		function next() {
			if (finished)
				return;
			if (!tokenCheck()) {
				stop();
				return;
			}
			if (index >= frames.length) {
				finished = true;
				success(frames);
				return;
			}
			const item = frames[index];
			renderEffectToCanvas(item.canvas, name, function(canvas) {
				if (finished) {
					canvas.width = canvas.height = 0;
					return;
				}
				if (!tokenCheck()) {
					canvas.width = canvas.height = 0;
					stop();
					return;
				}
				if (item.canvas)
					item.canvas.width = item.canvas.height = 0;
				item.canvas = canvas;
				index++;
				next();
			}, function(error) {
				stop();
				fail(error);
			});
		}
		next();
	}
	/*主线程兜底编码帧列表：按需加载编解码库*/
	function encodeFrameList(meta, frames, width, height, success, fail, maxColors) {
		let out = [];
		const colors = maxColors > 0 ? Math.round(maxColors) : 255;
		try {
			for (let i = 0; i < frames.length; i++) {
				const item = frames[i];
				const ctx = item.canvas.getContext("2d");
				out.push({
					data: ctx.getImageData(0, 0, width, height).data,
					delay: item.delay
				});
			}
		} catch (error) {
			out = null;
			fail(error);
			return;
		}
		loadGifCodec().then(function(codec) {
			return codec.encode({
				width,
				height,
				frames: out,
				looped: meta.looped !== false,
				loopCount: meta.loopCount || 0,
				/*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
				maxColors: Math.min(255, Math.max(2, colors))
			});
		}).then(function(arrayBuffer) {
			out = null;
			success(arrayBuffer);
		}, function(error) {
			out = null;
			fail(error);
		});
	}
	/*导入压缩：超限 GIF 逐帧缩放重编码；优先 Worker，失败回退主线程，false 表示保留原文件*/
	function compress(instance, maxEdge, maxColors, done) {
		let finished = false;
		function finish(blob) {
			if (finished)
				return;
			finished = true;
			done(blob || false);
		}
		function encodeFrames() {
			const worker = window.shearphoto.effectWorker;
			if (worker.supported()) {
				readGifBuffer(instance, function(buffer) {
					worker.gif({
						sourceId: sourceIdOf(instance),
						buffer,
						maxColors,
						scaleMaxEdge: maxEdge,
						limits: SAVE_LIMITS
					}).then(function(res) {
						if (res.skipped) {
							finish(false);
							return;
						}
						finish(new Blob([res.gif], { type: "image/gif" }));
					}, function(error) {
						if (error && error.limit) {
							finish(false);
							return;
						}
						encodeFramesMain();
					});
				}, function() {
					finish(false);
				});
				return;
			}
			encodeFramesMain();
		}
		function encodeFramesMain() {
			readFrameList(instance, function(data) {
				const meta = data.meta || {};
				const frames = data.frames || [];
				const sourceW = meta.width || frames[0] && frames[0].canvas.width || 0;
				const sourceH = meta.height || frames[0] && frames[0].canvas.height || 0;
				if (!sourceW || !sourceH || !frames.length) {
					releaseFrames(frames);
					finish(false);
					return;
				}
				if (sourceW <= maxEdge && sourceH <= maxEdge) {
					releaseFrames(frames);
					finish(false);
					return;
				}
				const ratio = sourceW / sourceH;
				let outW = maxEdge;
				let outH = Math.max(1, Math.round(outW / ratio));
				if (outH > maxEdge) {
					outH = maxEdge;
					outW = Math.max(1, Math.round(outH * ratio));
				}
				const scaled = [];
				for (let i = 0; i < frames.length; i++) {
					const frame = frames[i];
					const canvas = createCanvas(outW, outH);
					const ctx = canvas.getContext("2d");
					useSmoothing(ctx);
					ctx.drawImage(frame.canvas, 0, 0, frame.canvas.width, frame.canvas.height, 0, 0, outW, outH);
					scaled.push({ canvas, delay: frame.delay });
				}
				releaseFrames(frames);
				encodeFrameList(meta, scaled, outW, outH, function(buffer) {
					releaseFrames(scaled);
					finish(new Blob([buffer], { type: "image/gif" }));
				}, function() {
					releaseFrames(scaled);
					finish(false);
				}, maxColors);
			}, function() {
				finish(false);
			}, { maxFrames: SAVE_MAX_FRAMES, maxPixels: SAVE_MAX_PIXELS });
		}
		encodeFrames();
	}
	/*画布缩放统一开启高质量插值*/
	function useSmoothing(ctx) {
		if (!ctx)
			return;
		if ("imageSmoothingEnabled" in ctx)
			ctx.imageSmoothingEnabled = true;
		if ("imageSmoothingQuality" in ctx)
			ctx.imageSmoothingQuality = "high";
	}
	/*特效预览：优先 Worker，返回预览地址并缓存全分辨率处理后帧供保存复用*/
	function preview(instance, name, success, fail) {
		const state = stateOf(instance);
		const token = nextEffectToken(state);
		function alive() {
			return token === state.effectToken && !instance._destroyed;
		}
		function abort(error) {
			if (alive())
				fail(error);
		}
		const worker = window.shearphoto.effectWorker;
		if (worker.supported()) {
			readGifBuffer(instance, function(buffer) {
				worker.gif({
					sourceId: sourceIdOf(instance),
					buffer,
					name,
					maxColors: 255,
					/*预览清晰度/色数：默认 0 表示不降采样、不降色，保证编辑画面质量；
						需要更快切换可配 gifPreviewMaxEdge（如 240）与 gifPreviewColors（如 216）*/
					previewMaxEdge: instance.arg.gifPreviewMaxEdge > 0 ? Math.round(instance.arg.gifPreviewMaxEdge) : 0,
					previewMaxColors: instance.arg.gifPreviewColors > 0 ? Math.round(instance.arg.gifPreviewColors) : 0,
					/*预览只编码缩小版：LZW 成本随像素量线性下降；全分辨率帧仍带回给保存复用*/
					wantFrames: true,
					limits: EFFECT_LIMITS
				}).then(function(res) {
					if (!alive())
						return;
					const frames = res.frames && res.frames.length ? framesFromRaw(res.frames) : [];
					if (!commit(state, name, new Blob([res.gif], { type: "image/gif" }), frames, res.meta, success)) {
						fail(effectUnsupportedError(instance));
					}
				}, function(error) {
					if (!alive())
						return;
					if (error && error.limit) {
						fail(error);
						return;
					}
					previewMain(instance, name, token, success, fail);
				});
			}, abort);
			return;
		}
		previewMain(instance, name, token, success, fail);
	}
	/*写入预览缓存：结果进缓存池（最多三个），当前生效项单独登记，保存时复用帧数据*/
	function commit(state, name, blob, frames, meta, success) {
		/*先成功创建 Blob 地址再替换当前特效：创建失败时释放本次帧数据并保留原状态*/
		const url = createBlobUrl(window.URL, blob);
		if (!url) {
			releaseFrames(frames);
			return false;
		}
		releaseCurrent(state);
		effectCachePut(state.effects, name, { blob: blob, meta: meta });
		state.effectUrl = url;
		state.effectFrames = frames;
		state.effectMeta = meta;
		state.effectName = name;
		success(url, blob);
		return true;
	}
	/*主线程兜底预览：解码、逐帧特效、编码全在本地完成*/
	function previewMain(instance, name, token, success, fail) {
		const state = stateOf(instance);
		function alive() {
			return token === state.effectToken && !instance._destroyed;
		}
		function abort(error) {
			if (alive())
				fail(error);
		}
		readFrameList(instance, function(data) {
			const meta = data.meta;
			const frames = data.frames;
			const width = meta.width || frames[0] && frames[0].canvas.width || 0;
			const height = meta.height || frames[0] && frames[0].canvas.height || 0;
			const pixels = frames.length * width * height;
			if (!width || !height) {
				releaseFrames(frames);
				abort(new Error(t("error.gif.invalidSize")));
				return;
			}
			if (frames.length > EFFECT_MAX_FRAMES) {
				releaseFrames(frames);
				abort(new Error(t("error.gif.tooManyFramesForEffect")));
				return;
			}
			if (pixels > EFFECT_MAX_PIXELS) {
				releaseFrames(frames);
				abort(new Error(t("error.gif.tooLargeForEffect")));
				return;
			}
			if (!alive()) {
				releaseFrames(frames);
				return;
			}
			applyFramesEffect(frames, name, alive, function(processed) {
				if (!alive()) {
					releaseFrames(processed);
					return;
				}
				encodeFrameList(meta, processed, width, height, function(buffer) {
					if (!alive()) {
						releaseFrames(processed);
						return;
					}
					if (!commit(state, name, new Blob([buffer], { type: "image/gif" }), processed, meta, success)) {
						abort(effectUnsupportedError(instance));
					}
				}, function(error) {
					releaseFrames(processed);
					abort(error);
				});
			}, abort);
		}, abort, EFFECT_LIMITS);
	}
	/*取已缓存的特效结果：命中即复用编码结果，不再重算*/
	function applyCached(instance, name, success) {
		const state = stateOf(instance);
		const entry = effectCacheGet(state.effects, name);
		if (!entry)
			return false;
		/*先拿到可用地址再切换当前状态：不支持 Blob URL 的环境保持原特效不被破坏*/
		const url = createBlobUrl(window.URL, entry.blob);
		if (!url)
			return false;
		nextEffectToken(state);
		releaseCurrent(state);
		state.effectUrl = url;
		/*帧数据不入池：内存占用大，保存时按特效名重新应用即可*/
		state.effectMeta = entry.meta;
		state.effectName = name;
		success(url, entry.blob);
		return true;
	}
	/*切回原图：只清当前生效的特效项，缓存池与源解码缓存都保留*/
	function clearCurrentEffect(instance) {
		const state = instance ? STATES.get(instance) : null;
		if (!state)
			return;
		nextEffectToken(state);
		releaseCurrent(state);
		state.effectMeta = null;
		state.effectName = "";
	}
	/*只清特效结果池：当前生效项与源解码缓存都保留，同名特效重新点击时按名字重算*/
	function clearEffectCache(instance) {
		const state = instance ? STATES.get(instance) : null;
		if (!state)
			return;
		state.effects.clear();
	}
	/*池里现有的特效名：保存完成后按名字清掉保留的那一份*/
	function effectNames(instance) {
		const state = instance ? STATES.get(instance) : null;
		return state ? effectCacheNames(state.effects) : [];
	}
	/*按名字删除池内条目：只删快照里记过的，保存后新加的特效结果保留*/
	function dropEffectCache(instance, names) {
		const state = instance ? STATES.get(instance) : null;
		if (state) effectCacheDrop(state.effects, names);
	}
	/*彻底释放：换源或销毁时连缓存池一起清掉*/
	function release(instance) {
		if (!instance)
			return;
		const state = STATES.get(instance);
		if (!state)
			return;
		clearCurrentEffect(instance);
		state.effects.clear();
		state.meta = null;
		state.sourceKey = null;
	}
	/*取原图可加载地址：本地 Blob 按需建地址，远程直接用原 URL*/
	function originalUrl(instance) {
		if (instance._gifUrl)
			return instance._gifUrl;
		if (instance._gifSource)
			instance._gifUrl = createBlobUrl(window.URL, instance._gifSource);
		else if (instance._gifRemoteUrl)
			instance._gifUrl = instance._gifRemoteUrl;
		return instance._gifUrl || false;
	}
	/*归一化旋转角度到 0 / 90 / 180 / 270*/
	function parseRotation(value) {
		const degrees = parseFloat(String(value == null ? "" : value));
		return (Math.round(degrees || 0) % 360 + 360) % 360;
	}
	/*GIF 保存：优先 Worker 一次完成裁剪/缩放/编码；失败或无 Worker 时退主线程*/
	function save(html5, SendArry, instance, limits, success, fail) {
		const sizes = limits && limits.length ? limits : [0];
		const rotation = parseRotation(SendArry.R);
		let finished = false;
		function finish(outputs) {
			if (finished)
				return;
			finished = true;
			success(outputs);
		}
		function fallback() {
			if (finished)
				return;
			finished = true;
			saveOnMain(html5, SendArry, instance, sizes, success, fail);
		}
		const readBuffer = function() {
			return new Promise(function(resolve, reject) {
				readGifBuffer(instance, resolve, reject);
			});
		};
		(async function() {
			const worker = window.shearphoto.effectWorker;
			if (!worker.supported()) {
				fallback();
				return;
			}
			const state = stateOf(instance);
			const sourceId = sourceIdOf(instance);
			async function saveWithWorker(meta) {
				const previewW = instance.ImgOWidth || 0;
				const previewH = instance.ImgOHeight || 0;
				const pair = ratioPairOf(SendArry);
				const cropSend = mapGifCropSend(SendArry, previewW, previewH, meta.width, meta.height);
				const cropW = cropSend.IW;
				const cropH = cropSend.IH;
				const baseSize = getOutputSize(cropW, cropH, getBaseLimit(instance.arg, sizes), pair);
				const tiers = [];
				for (let i = 0; i < sizes.length; i++)
					tiers.push(getOutputSize(baseSize.width, baseSize.height, sizes[i], pair));
				const res = await worker.gifSave({
					sourceId: sourceId,
					buffer: await readBuffer(),
					crop: { X: Math.max(0, cropSend.X), Y: Math.max(0, cropSend.Y), IW: cropW, IH: cropH },
					rotation,
					tiers,
					name: state.effectName || "",
					maxColors: 255,
					limits: SAVE_LIMITS
				});
				const outputs = (res.outputs || []).map(function(item) {
					return {
						blob: new Blob([item.gif], { type: "image/gif" }),
						width: item.width,
						height: item.height,
						reused: false
					};
				});
				if (!outputs.length) {
					fallback();
					return;
				}
				finish(outputs);
			}
			try {
				let meta = state.meta;
				if (!meta || !(meta.width > 0)) {
					const decoded = await worker.gifDecode({
						sourceId: sourceId,
						buffer: await readBuffer(),
						limits: SAVE_LIMITS,
						metaOnly: true
					});
					meta = state.meta = decoded.meta || { width: decoded.width, height: decoded.height };
				}
				if (!meta || !(meta.width > 0)) {
					fallback();
					return;
				}
				await saveWithWorker(meta);
			} catch (error) {
				fallback();
			}
		})().catch(fallback);
	}
	/*主线程兜底保存：读取帧 → 逐帧特效/裁剪 → 分档缩放 → 编码输出*/
	function saveOnMain(html5, SendArry, instance, sizes, success, fail) {
		const state = stateOf(instance);
		function start(data) {
			const meta = data.meta || {};
			let sourceFrames = data.frames;
			const ownsSource = data.ownsFrames !== false;
			const effectBaked = !!data.effectBaked;
			const effectName = state.effectName || "";
			const baseLimit = getBaseLimit(instance.arg, sizes);
			let baseFrames = [];
			const sourceW = meta.width || sourceFrames[0] && sourceFrames[0].canvas.width || 0;
			const sourceH = meta.height || sourceFrames[0] && sourceFrames[0].canvas.height || 0;
			const previewW = instance.ImgOWidth || 0;
			const previewH = instance.ImgOHeight || 0;
			const pair = ratioPairOf(SendArry);
			const cropSend = mapGifCropSend(SendArry, previewW, previewH, sourceW, sourceH);
			let cropW = cropSend.IW;
			let cropH = cropSend.IH;
			let baseWidth = 0;
			let baseHeight = 0;
			let targetCanvas = null;
			let targetCtx = null;
			function cleanup() {
				releaseFrames(baseFrames);
				baseFrames = [];
				if (ownsSource)
					releaseFrames(sourceFrames);
				sourceFrames = [];
				releaseCanvas(targetCanvas);
				targetCanvas = targetCtx = null;
			}
			function cropFrame(sourceCanvas, delay) {
				cropSend.IW = cropW;
				cropSend.IH = cropH;
				let baseCanvas;
				try {
					baseCanvas = cropBaseCanvas(html5, instance, cropSend, sourceCanvas, sourceW, sourceH, true, baseLimit);
				} catch (error) {
					cleanup();
					fail(error);
					return false;
				}
				if (!baseWidth) {
					baseWidth = baseCanvas.width;
					baseHeight = baseCanvas.height;
					if (!(baseWidth > 0 && baseHeight > 0)) {
						releaseCanvas(baseCanvas);
						cleanup();
						fail(new Error(t("error.gif.invalidOutputSize")));
						return false;
					}
				}
				baseFrames.push({ canvas: baseCanvas, delay });
				return true;
			}
			const renderEffectAsync = function(canvas) {
				return new Promise(function(resolve, reject) {
					renderEffectToCanvas(canvas, effectName, resolve, reject);
				});
			};
			async function prepareFrame(frameIndex) {
				while (frameIndex < sourceFrames.length) {
					const item = sourceFrames[frameIndex];
					if (!effectName || effectBaked) {
						if (!cropFrame(item.canvas, item.delay))
							return;
						frameIndex++;
						continue;
					}
					let effectFrame;
					try {
						effectFrame = await renderEffectAsync(item.canvas);
					} catch (error) {
						cleanup();
						fail(error);
						return;
					}
					if (!cropFrame(effectFrame, item.delay)) {
						releaseCanvas(effectFrame);
						return;
					}
					releaseCanvas(effectFrame);
					frameIndex++;
				}
				encodeTiers();
			}
			function encodeTiers() {
				runOutputLimits(sizes, baseWidth, baseHeight, pair, function(target, done) {
					const width = target.width;
					const height = target.height;
					function buildOut() {
						const out = [];
						let frameIndex = 0;
						while (frameIndex < baseFrames.length) {
							const item = baseFrames[frameIndex];
							if (width === baseWidth && height === baseHeight) {
								out.push({
									data: item.canvas.getContext("2d").getImageData(0, 0, width, height).data,
									delay: item.delay
								});
								frameIndex++;
								continue;
							}
							if (!targetCanvas) {
								targetCanvas = createCanvas(baseWidth, baseHeight);
								targetCtx = targetCanvas.getContext("2d");
							}
							const send = { X: 0, Y: 0, IW: baseWidth, IH: baseHeight, R: 0, P: SendArry.P, RW: pair.a, RH: pair.b };
							html5.CtxDrawImage(targetCtx, send, targetCanvas, instance, item.canvas, true, target.limit, baseWidth, baseHeight);
							out.push({
								data: targetCtx.getImageData(0, 0, width, height).data,
								delay: item.delay
							});
							frameIndex++;
						}
						return out;
					}
					function releaseTarget() {
						releaseCanvas(targetCanvas);
						targetCanvas = targetCtx = null;
					}
					function failEncode(error) {
						releaseTarget();
						cleanup();
						fail(error);
					}
					function finishEncode(buffer) {
						releaseTarget();
						done({
							blob: new Blob([buffer], { type: "image/gif" }),
							width,
							height,
							reused: false
						});
					}
					async function encodeOnMain(out) {
						const codec = await loadGifCodec();
						return codec.encode({
							width,
							height,
							frames: out,
							looped: meta.looped !== false,
							loopCount: meta.loopCount || 0,
							/*必须留 1 个透明索引，256 会把某个颜色映射成透明像素*/
							maxColors: 255
						});
					}

					/*位图直接转移给 Worker：缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
					async function encodeWithBitmaps() {
						const bitmaps = await Promise.all(baseFrames.map(function(frame) {
							return createBitmap(frame.canvas);
						}));
						const res = await window.shearphoto.effectWorker.gifEncodeBitmaps({
							width,
							height,
							baseWidth,
							baseHeight,
							looped: meta.looped !== false,
							loopCount: meta.loopCount || 0,
							maxColors: 255,
							frames: bitmaps.map(function(bitmap, i) {
								return { bitmap, delay: baseFrames[i].delay };
							})
						}, bitmaps);
						return res.gif;
					}
					(async function() {
						try {
							let gif;
							const worker = window.shearphoto.effectWorker;
							if (worker.supported()) {
								try {
									gif = await encodeWithBitmaps();
								} catch (error) {
									if (error && (error.limit || error.code === "EFFECT_TIMEOUT"))
										throw error;
									gif = await encodeOnMain(buildOut());
								}
							} else {
								gif = await encodeOnMain(buildOut());
							}
							finishEncode(gif);
						} catch (error) {
							failEncode(error);
						}
					})();
				}, function(results) {
					cleanup();
					success(results);
				});
			}
			prepareFrame(0).catch(function(error) {
				cleanup();
				fail(error);
			});
		}
		if (state.effectName && state.effectFrames && state.effectFrames.length) {
			start({
				meta: state.effectMeta,
				frames: state.effectFrames,
				ownsFrames: false,
				effectBaked: true
			});
			return;
		}
		readFrameList(instance, start, fail, SAVE_LIMITS);
	}
	return { compress: compress, preview: preview, applyCached: applyCached, clearCurrentEffect: clearCurrentEffect, clearEffectCache: clearEffectCache, effectNames: effectNames, dropEffectCache: dropEffectCache, release: release, originalUrl: originalUrl, save: save };
})();


/*导入压缩：先用图片尺寸做快速判断，超限才交给引擎逐帧缩放重编码；已在限制内直接用原文件*/
function compressGifSource(instance, zip, done) {
	const maxEdge = zip && isFinite(zip[0]) ? Math.round(zip[0]) : 0;
	const maxColors = zip && zip[1] < 1 ? 255 * zip[1] : 255;
	const sourceUrl = instance._gifUrl || instance._gifRemoteUrl;
	let probe;
	if (!(maxEdge > 0) || !sourceUrl || !isFunction(window.Image)) {
		done(false);
		return;
	}
	probe = new Image();
	bindLoadError(probe, function(img) {
		const width = img.width,
			height = img.height;
		probe = null;
		/*探测的是压缩前的原始 GIF；记录原图尺寸，压缩预览只用于显示*/
		if (!(instance._gifOriginalWidth > 0 && instance._gifOriginalHeight > 0) &&
			width > 0 && height > 0 && (instance._gifUrl || instance._gifRemoteUrl) === sourceUrl) {
			instance._gifOriginalWidth = width;
			instance._gifOriginalHeight = height;
		}
		if (!(width > 0 && height > 0) || (width <= maxEdge && height <= maxEdge)) {
			done(false);
			return;
		}
		GifEngine.compress(instance, maxEdge, maxColors, done);
	}, function() {
		probe = null;
		done(false);
	});
	probe.src = sourceUrl;
}

/*--------------------------GIF 能力接口结束-------------------------------------------------------------------------------*/

/*--------------------------特效引擎接口开始-------------------------------------------------------------------------------*/
/*Worker 优先、主线程 psLib 兜底、结果转画布都在核心内完成：
  支持 Worker 时主线程不下载 effects 脚本；只有 Worker 不可用或失败时才按需加载 psLib。*/

/*主线程 psLib 取用：优先当前核心，其次页面登记表（脚本被另一个核心按 URL 去重时零请求补挂）*/
function mainThreadPsLib() {
	const SP = window.shearphoto;
	if (isFunction(SP.psLib)) return SP.psLib;
	const store = window.shearphotos && window.shearphotos.psLib;
	if (isFunction(store)) {
		SP.psLib = store;
		return store;
	}
	return null;
}

/*加载主线程特效兜底引擎：并发请求交给 loadPluginResource 合并*/
function loadEffectsFallback() {
	return loadPluginResource("effects", mainThreadPsLib, {
		file: PLUGIN_FILES.effects,
		key: "effects",
		error: t("error.effect.noPsLib")
	});
}

function isOriginalEffect(name) {
	return name === EFFECT_ORIGINAL;
}

/*把特效结果画到新 canvas，输入可以是 raw RGBA、Blob 或 DataURL*/
function effectResultToCanvas(result, width, height, success, fail) {
	const URLFun = window.URL;
	let canvas, ctx, imageData, data, blob, url, image;
	if (!result) {
		fail(new Error(t("error.gif.effectFrame")));
		return;
	}
	if (result.data) {
		data = result.data;
		canvas = createCanvas(width, height);
		ctx = canvas.getContext("2d");
		try {
			/*Worker 回传的 data 是 transferred buffer 上的 Uint8ClampedArray（零拷贝 view），直接包装，不再 createImageData + set 复制*/
			imageData = new ImageData(data, width, height);
		} catch (error) {
			imageData = ctx.createImageData(width, height);
			imageData.data.set(data);
		}
		ctx.putImageData(imageData, 0, 0);
		imageData = null;
		data = null;
		result.data = null;
		success(canvas);
		return;
	}
	blob = isString(result) ? result : (result.blob || result);
	if (!blob) {
		fail(new Error(t("error.effect.failed")));
		return;
	}
	if (isString(blob)) {
		url = blob;
	} else {
		if (!URLFun || !isFunction(URLFun.createObjectURL)) {
			fail(new Error(t("error.effect.unsupported")));
			return;
		}
		url = createBlobUrl(URLFun, blob);
		if (!url) {
			fail(new Error(t("error.effect.failed")));
			return;
		}
	}
	image = new Image();
	bindLoadError(image, function(img) {
		canvas = createCanvas(width, height);
		canvas.getContext("2d").drawImage(img, 0, 0, width, height);
		if (!isString(blob)) revokeBlobUrl(URLFun, url);
		image.src = "";
		image = null;
		success(canvas);
	}, function() {
		if (!isString(blob)) revokeBlobUrl(URLFun, url);
		image.src = "";
		image = null;
		fail(new Error(t("error.effect.read")));
	});
	image.src = url;
}

/*psLib 构造按 width/height 建画布，分离态 Image 没有内容属性时 width/height 为 0，先补齐尺寸*/
function prepareEffectImage(img, width, height) {
	img.setAttribute("width", String(width));
	img.setAttribute("height", String(height));
	img.style.width = width + "px";
	img.style.height = height + "px";
}

/*主线程兜底：psLib 直接处理画布。
 * 默认返回 Blob（预览特效入缓存）；wantCanvas=true 时直接把结果画布交回（调用方负责 releaseCanvas），
 * 供静态图保存、GIF 逐帧与统一特效渲染复用，省掉 canvas→Blob→Image→canvas 往返。
 * source 为 ImageBitmap 时：先落到唯一一张中转画布（psLib 构造需要带 style 的元素并同步读像素），
 * 立刻 close 位图；lib(input) 返回时 psLib 已同步 drawImage+getImageData 拷贝完像素，立即 releaseCanvas 中转画布。 */
function runEffectMain(source, name, type, quality, wantCanvas) {
	const lib = mainThreadPsLib();
	if (!isFunction(lib)) throw new Error(t("error.effect.engineLoad"));
	let input = source, tempCanvas = null, AP, result, ownsSource = isImageBitmap(source);
	try {
		if (isImageBitmap(source)) {
			if (!(source.width > 0 && source.height > 0)) throw new Error(t("error.effect.failed"));
			tempCanvas = createCanvas(source.width, source.height);
			tempCanvas.getContext("2d").drawImage(source, 0, 0);
			input = tempCanvas;
			/*位图已复制进中转画布，立刻关闭释放位图内存*/
			if (isFunction(source.close)) source.close();
			ownsSource = false;
		}
		input.style.width = input.width + "px";
		input.style.height = input.height + "px";
		AP = lib(input);
		/*psLib 构造函数内部已同步拷贝像素；中转画布已经没用了，立即释放（不等特效算完/编码完）*/
		if (tempCanvas) { releaseCanvas(tempCanvas); tempCanvas = null; }
		const isOriginal = isOriginalEffect(name);
		result = isOriginal ? AP : AP.ps(name);
		const canvas = result.canvas,
			ctx = result.context;
		if (!isOriginal) ctx.putImageData(result.imgData, 0, 0);
		result.imgData = null;
		if (AP !== result) {
			releaseCanvas(AP.canvas);
			AP.imgData = null;
		}
		if (wantCanvas) return Promise.resolve(canvas);
		if (!outputKeepsAlpha(type)) {
			/*不保留 alpha 的预览输出：只把白底垫在透明像素后面，不覆盖已有内容*/
			ctx.save();
			ctx.globalCompositeOperation = "destination-over";
			ctx.fillStyle = OPAQUE_FILL;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.restore();
		}
		return blobFromCanvas(canvas, type, quality).then(function(blob) {
			releaseCanvas(canvas);
			return blob;
		}, function(error) {
			releaseCanvas(canvas);
			throw error;
		});
	} catch (error) {
		if (tempCanvas) releaseCanvas(tempCanvas);
		/*兜底：位图还没 close（如 createCanvas 失败 / drawImage 抛错）时在这里关闭；已 close 的不会重复处理*/
		if (ownsSource && isFunction(source.close)) {
			try { source.close(); } catch (closeError) {}
		}
		throw error;
	}
}

function applyEffectMain(source, name, type, quality, wantCanvas) {
	return loadEffectsFallback().then(function() {
		return runEffectMain(source, name, type, quality, wantCanvas);
	});
}

/*向 Worker 提交特效任务；不支持或同步抛错时返回 null，由调用方回退主线程*/
function requestWorkerEffect(source, name, type, quality, raw) {
	const manager = window.shearphoto.effectWorker;
	if (!manager.supported()) return null;
	try {
		return manager.apply(source, name, type, quality, raw, !raw && !outputKeepsAlpha(type) ? OPAQUE_FILL : "");
	} catch (error) {
		return null;
	}
}

/*Worker 超时说明计算量已超出预期，继续回退主线程只会卡住界面*/
function isEffectTimeout(error) {
	return !!(error && error.code === "EFFECT_TIMEOUT");
}

/*把特效应用到图片/画布：Worker 与主线程回退都只返回一个 Blob*/
function applyImageEffect(source, name, type, quality, success, fail) {
	const fallback = function() {
		applyEffectMain(source, name, type, quality).then(success, function(error) {
			fail(error || new Error(t("error.effect.failed")));
		});
	};
	const task = requestWorkerEffect(source, name, type, quality, false);
	if (!task) {
		fallback();
		return;
	}
	task.then(success, function(error) {
		if (isEffectTimeout(error)) {
			fail(error);
			return;
		}
		fallback();
	});
}

/*
 * 把特效应用到图像/画布并返回处理后的画布：Worker raw 优先，主线程 psLib 直接返回画布，避免 Blob 编解码往返。
 * source 为 ImageBitmap 且 Worker transfer 失败时，通过 recover() 重新解码一张位图再走主线程；普通画布传 source 本身即可。
 */
function renderEffectToCanvas(source, name, success, fail, recover) {
	let sourceW = source.width, sourceH = source.height, finished = false;

	function settle(canvas) {
		if (finished) {
			releaseCanvas(canvas);
			return;
		}
		finished = true;
		success(canvas);
	}

	function failOnce(error) {
		if (finished) return;
		finished = true;
		fail(error || new Error(t("error.effect.failed")));
	}

	function runMain(src) {
		applyEffectMain(src, name, "image/png", 1, true).then(settle, failOnce);
	}

	function fallback(error) {
		/*位图已被 Worker transfer（detached）：重新取一张位图再走主线程*/
		if (isImageBitmap(source) && !(source.width > 0 && source.height > 0)) {
			if (!isFunction(recover)) { failOnce(error); return; }
			recover().then(function(next) {
				sourceW = next.width;
				sourceH = next.height;
				runMain(next);
			}, failOnce);
			return;
		}
		runMain(source);
	}

	const task = requestWorkerEffect(source, name, "image/png", 1, true);
	if (!task) {
		fallback();
		return;
	}
	task.then(function(result) {
		if (finished) return;
		effectResultToCanvas(result, sourceW, sourceH, settle, failOnce);
	}, function(error) {
		if (isEffectTimeout(error)) {
			failOnce(error);
			return;
		}
		fallback(error);
	}).then(null, failOnce);
}

/*--------------------------特效引擎接口结束-------------------------------------------------------------------------------*/

/*--------------------------特效落地与管线开始-------------------------------------------------------------------------------*/
/*面板点击、外部 API、GIF 预览三条入口共用同一套落地与提示，避免各写一遍*/

/*换预览图：GIF 已就绪的地址与普通特效结果都走这里；packageSource 为当前预览图对应的内存包*/
function showEffectUrl(instance, url, packageSource) {
	const HTML5 = instance.HTML5;
	HTML5.SetSrc(url, instance.arg.ImgMain, instance.preview.domimg);
	instance.runImgUrl = [url, null, true];
	setPreviewPackage(HTML5, packageSource || url, url);
}

/*特效回滚上下文：面板路径带高亮节点，外部 API 路径没有面板高亮，只回滚特效名*/
function effectRollbackCtx(instance, effectNode) {
	const HTML5 = instance.HTML5;
	return {
		HTML5: HTML5,
		effectNode: effectNode || false,
		previousAclick: HTML5.Aclick,
		previousEffectName: HTML5._effectName || ""
	};
}

/*切换特效高亮：旧项去掉高亮类，新项加上高亮类*/
function moveEffectHighlight(HTML5, effectNode) {
	removeClass(HTML5.Aclick, "Aclick");
	HTML5.Aclick = effectNode;
	addClass(effectNode, "Aclick");
}

/*特效失败时回滚界面状态：恢复上一个高亮项与特效名，
  保证同一个效果可以再次点击重试；外部 API 路径没有面板节点，只恢复特效名*/
function restoreEffectState(ctx) {
	const HTML5 = ctx.HTML5;
	if (ctx.effectNode) {
		/*高亮已被其它操作改走时不再回滚，避免覆盖新状态*/
		if (HTML5.Aclick !== ctx.effectNode) return;
		removeClass(ctx.effectNode, "Aclick");
		HTML5.Aclick = ctx.previousAclick || HTML5.artwork || false;
		HTML5.Aclick && addClass(HTML5.Aclick, "Aclick");
	}
	HTML5._effectName = ctx.previousEffectName;
}

/*特效失败统一出口：回滚调用方的界面状态（高亮/特效名），再按入口位置提示*/
function failEffectTip(instance, error, options) {
	if (!isObject(options)) throw new TypeError("failEffectTip options 必须是对象");
	if (instance._destroyed) return;
	restoreEffectState(options.ctx);
	setEffectBusy(instance, false);
	instance.pointhandle(3000, options.flag || 0, error && error.message ? error.message : instanceT(instance, options.fallback || "error.effect.load"), 0, TIP_COLORS.error, "#fff");
}

/*特效落地成功后的统一收尾：换图、解锁、提示与预览刷新；普通图与 GIF 共用*/
function finishEffectApplied(instance, name, flag, url, packageSource) {
	showEffectUrl(instance, url, packageSource);
	setEffectBusy(instance, false);
	instance.pointhandle(1500, flag || 0, instanceT(instance, "tip.effectApplied", { effect: instanceEffectName(instance, name) }), 3, TIP_COLORS.success, "#fff");
	instance.refreshPreview();
}

/*切回原图成功后的统一收尾*/
function finishOriginalRestored(instance, flag) {
	setEffectBusy(instance, false);
	instance.pointhandle(1500, flag || 0, instanceT(instance, "tip.originalRestored"), 3, TIP_COLORS.success, "#fff");
	instance.refreshPreview();
}

/*
 * 非 GIF 特效统一管线（面板点击 / 外部 API）：
 * “原图”直接切回真原图，不生成副本也不写缓存；其余特效缓存命中直接落地，未命中再交给引擎。
 * options: { ctx, flag, quality }
 */
function applyEffectPipeline(instance, name, options) {
	if (!isObject(options)) throw new TypeError("applyEffectPipeline options 必须是对象");
	const HTML5 = instance.HTML5;
	/*每发起一次特效/原图/缓存切换都推进任务令牌：旧任务的迟到结果与失败一律丢弃*/
	const source = HTML5.Images;
	const token = HTML5.effectToken = HTML5.effectToken + 1;

	function alive() {
		return !instance._destroyed && token === HTML5.effectToken && HTML5.Images === source;
	}

	function apply(result) {
		if (!alive()) return;
		const url = isBlobOrFile(result) ? setMainImageSource(HTML5, result) : false;
		if (!url) {
			failEffectTip(instance, effectUnsupportedError(instance), options);
			return;
		}
		/*结果按名字缓存：同名覆盖并置为最新，最多留三个*/
		effectCachePut(HTML5.effectCache, name, result);
		finishEffectApplied(instance, name, options.flag, url, result);
	}

	const fail = function(error) {
		/*换图或发起新特效后，旧任务的失败回调同样直接丢弃*/
		if (!alive()) return;
		failEffectTip(instance, error, options);
	};

	/*“原图”不走特效引擎：直接恢复载入时的原图，避免把当前特效图重新编码成副本*/
	if (isOriginalEffect(name)) {
		if (!restoreOriginalPreview(instance)) {
			failEffectTip(instance, new Error(instanceT(instance, "error.effect.failed")), options);
			return false;
		}
		finishOriginalRestored(instance, options.flag);
		return true;
	}

	/*特效结果按名字缓存：同一张图内再次点击直接复用，不再走引擎*/
	const cached = effectCacheGet(HTML5.effectCache, name);
	if (cached) {
		apply(cached);
		return;
	}
	const start = function() {
		if (!alive()) return;
		applyImageEffect(source, name, HTML5.ImagesType, options.quality, apply, fail);
	};
	instance.pointhandle(0, 1, instanceT(instance, "effect.applying", { effect: instanceEffectName(instance, name) }), 1, TIP_COLORS.wait, "#fff", start);
	markPointLang(instance, "effect.applying", name);
}

/*
 * GIF 特效统一管线（面板点击 / 外部 API）：
 * 预览、缓存与令牌都在 GIF 引擎里，这里只负责换图与提示。
 * options: { ctx, flag }
 */
function applyGifEffectPipeline(instance, name, options) {
	if (!isObject(options)) throw new TypeError("applyGifEffectPipeline options 必须是对象");
	const HTML5 = instance.HTML5;
	/*GIF 失败提示文案与普通特效不同，单独一份选项*/
	const failOptions = { ctx: options.ctx, flag: options.flag, fallback: "error.gif.effect" };

	function fail(error) {
		failEffectTip(instance, error, failOptions);
	}

	function applyUrl(url, blob) {
		if (instance._destroyed) return;
		finishEffectApplied(instance, name, options.flag, url, blob);
	}

	if (isOriginalEffect(name)) {
		/*切回原图只清当前生效项：特效缓存池保留，切回同一特效时不必重算*/
		GifEngine.clearCurrentEffect(instance);
		const originalUrl = GifEngine.originalUrl(instance);
		if (!originalUrl) {
			failEffectTip(instance, new Error(t("error.gif.released")), failOptions);
			return false;
		}
		HTML5.BOLBID = originalUrl;
		showEffectUrl(instance, originalUrl, instance._gifPreviewPackage || originalUrl);
		finishOriginalRestored(instance, options.flag);
		return true;
	}

	/*命中缓存直接换地址，不重算*/
	if (GifEngine.applyCached(instance, name, applyUrl)) return true;

	instance.pointhandle(0, 1, instanceT(instance, "effect.applying", { effect: instanceEffectName(instance, name) }), 1, TIP_COLORS.wait, "#fff");
	markPointLang(instance, "effect.applying", name);
	GifEngine.preview(instance, name, applyUrl, fail);
	return true;
}
/*--------------------------特效落地与管线结束-------------------------------------------------------------------------------*/

function localResultExt(type) {
	type = String(type || "").toLowerCase();
	if (type === "image/png") return "png";
	if (type === "image/webp") return "webp";
	if (type === "image/gif") return "gif";
	return "jpg";
}

/*统一撤销 Blob 地址列表；URL 能力缺失时直接跳过*/
function revokeObjectUrls(urls) {
	const URLFun = window.URL;
	if (!isArray(urls) || !URLFun || !isFunction(URLFun.revokeObjectURL)) return;
	for (let i = 0; i < urls.length; i++) {
		URLFun.revokeObjectURL(urls[i]);
	}
}

/*释放本地保存生成的 Blob 地址*/
function releaseLocalResults(instance) {
	const urls = instance && instance._localResultUrls;
	if (!isArray(urls)) return;
	revokeObjectUrls(urls);
	urls.length = 0;
}

/*脱离后端保存：把裁剪结果转成模拟服务端返回的数组*/
function createLocalSaveResults(blobs, outputs, success, fail) {
	const URLFun = window.URL;
	if (!blobs.length || !URLFun || !isFunction(URLFun.createObjectURL)) {
		fail(new Error(t("error.local.unsupported")));
		return;
	}
	const timestamp = Date.now();
	let results = [];
	let urls = [];
	let pending = blobs.length;
	let failed = false;

	function cleanup() {
		revokeObjectUrls(urls);
		urls = [];
		results = [];
		blobs = null;
		outputs = null;
	}

	function error(failure) {
		if (failed) return;
		failed = true;
		cleanup();
		fail(failure && failure.message ? failure : new Error(failure || t("error.save.localFailed")));
	}

	function createUrl(blob) {
		const url = createBlobUrl(URLFun, blob);
		if (!url) {
			error(new Error(t("error.save.localFailed")));
			return false;
		}
		return url;
	}

	function assign(index, blob, width, height) {
		if (failed) return;
		const url = createUrl(blob);
		if (!url) return;
		urls.push(url);
		results[index] = {
			ImgUrl: url,
			ImgName: `shearphoto_local_${timestamp}_${index + 1}.${localResultExt(blob.type)}`,
			ImgWidth: width,
			ImgHeight: height
		};
		pending--;
		if (pending === 0) {
			success({
				results: results,
				urls: urls
			});
		}
	}

	for (let i = 0; i < blobs.length; i++) {
		if (failed) return;
		const index = i;
		const blob = blobs[i];
		const output = outputs[index];
		if (output && output.blob === blob && output.width > 0 && output.height > 0) {
			assign(index, blob, output.width, output.height);
			if (failed) return;
			continue;
		}
		const url = createUrl(blob);
		if (!url) return;
		try {
			const image = new Image();
			bindLoadError(image, function(img) {
				const width = img.naturalWidth || img.width;
				const height = img.naturalHeight || img.height;
				revokeBlobUrl(URLFun, url);
				if (failed) return;
				if (!width || !height) {
					error(t("error.local.sizeRead"));
					return;
				}
				assign(index, blob, width, height);
			}, function() {
				revokeBlobUrl(URLFun, url);
				error(t("error.local.read"));
			});
			image.src = url;
		} catch (failure) {
			revokeBlobUrl(URLFun, url);
			error(failure);
			return;
		}
	}
}

/*容器参数统一解析成元素：支持 id / CSS 选择器、DOM 元素和 jQuery 对象*/
function resolveContainerElement(container) {
	let el = container;
	let selector;
	if (isString(el)) {
		selector = el;
		el = document.getElementById ? document.getElementById(selector) : null;
		if (!el && document.querySelector) {
			try {
				el = document.querySelector(selector);
			} catch (error) {
				el = null;
			}
		}
	} else if (el && el.jquery) {
		el = el[0];
	}
	return el || null;
}

/*挂载容器内容宽度：clientWidth 负责布局宽度（不含边框与滚动条），再扣掉左右 padding；
  clientWidth / offsetWidth 是整数，用 getBoundingClientRect 的小数部分补回取整误差。
  元素或祖先带 transform 时 rect 被缩放，差值会超过 1px，此时只保留整数布局宽度*/
function positiveCssNumber(value) {
	const number = safeParseFloat(value);
	return number > 0 ? number : 0;
}

function readElementContentWidth(el, cs) {
	let width;
	let padding;
	let correction;
	if (!el || el.nodeType !== 1) return 0;
	cs = cs || (window.getComputedStyle ? window.getComputedStyle(el, null) : null);
	padding = cs ? positiveCssNumber(cs.paddingLeft) + positiveCssNumber(cs.paddingRight) : 0;
	width = el.clientWidth || 0;
	if (width > 0) {
		width -= padding;
		if (isFunction(el.getBoundingClientRect)) {
			correction = el.getBoundingClientRect().width - (el.offsetWidth || 0);
			if (Math.abs(correction) <= 1) width += correction;
		}
	}
	return width > 0 ? width : 0;
}

/*布局视口宽度：documentElement.clientWidth 不含竖向滚动条，读不到时才回退 innerWidth*/
function readLayoutViewportWidth() {
	const root = document.documentElement;
	return (root && root.clientWidth) || window.innerWidth || 0;
}

/*元素横向 margin + border + padding 合计：用于把祖先可用宽度换算成目标容器内容宽度*/
function elementHorizontalInsets(el, cs) {
	if (!el || el.nodeType !== 1) return 0;
	cs = cs || (window.getComputedStyle ? window.getComputedStyle(el, null) : null);
	if (!cs) return 0;
	return positiveCssNumber(cs.marginLeft) + positiveCssNumber(cs.marginRight) +
		positiveCssNumber(cs.borderLeftWidth) + positiveCssNumber(cs.borderRightWidth) +
		positiveCssNumber(cs.paddingLeft) + positiveCssNumber(cs.paddingRight);
}

/*解析 CSS 长度（px / %）为像素值；auto、none 等返回 fallback*/
function resolveCssLength(text, base, fallback) {
	let value;
	if (!isString(text)) return fallback;
	text = text.replace(RE_TRIM, "");
	if (!text || text === "auto" || text === "content" || text === "none" || text === "normal") return fallback;
	value = safeParseFloat(text);
	if (!isFinite(value)) return fallback;
	return /%$/.test(text) ? base * value / 100 : value;
}

function isFlexRowStyle(cs) {
	const display = cs && cs.display;
	if (display !== "flex" && display !== "inline-flex") return false;
	const direction = cs.flexDirection || "row";
	return direction === "row" || direction === "row-reverse";
}

/*flex 行内兄弟项的占位宽度：一次读取样式，同时算出正常占位 preferred 与可收缩下限 min，
  不用被挤压后的实际宽度，避免组件变宽把兄弟挤窄后又反过来把容器算宽*/
function flexSiblingMetrics(el, parentContent, cs) {
	let boxSizing;
	let borderPadding;
	let basis;
	let width;
	let minText;
	let minWidth;
	let maxWidth;
	let margin;
	let preferred;
	let shrink;
	let min;
	if (!cs) cs = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
	if (!cs) {
		preferred = el.offsetWidth || 0;
		return { preferred: preferred, min: preferred };
	}
	boxSizing = cs.boxSizing || "content-box";
	borderPadding = positiveCssNumber(cs.borderLeftWidth) + positiveCssNumber(cs.borderRightWidth) +
		positiveCssNumber(cs.paddingLeft) + positiveCssNumber(cs.paddingRight);
	width = 0;
	basis = cs.flexBasis || "auto";
	if (basis !== "auto" && basis !== "content") {
		width = resolveCssLength(basis, parentContent, 0);
		if (width > 0 && boxSizing !== "border-box") width += borderPadding;
	}
	if (!(width > 0) && el.style && el.style.width) {
		width = resolveCssLength(el.style.width, parentContent, 0);
		if (width > 0 && boxSizing !== "border-box") width += borderPadding;
	}
	if (!(width > 0)) {
		width = el.offsetWidth || (isFunction(el.getBoundingClientRect) ? el.getBoundingClientRect().width : 0);
	}
	minText = cs.minWidth || "";
	minWidth = resolveCssLength(minText, parentContent, NaN);
	maxWidth = resolveCssLength(cs.maxWidth, parentContent, Infinity);
	if (minWidth > 0) {
		if (boxSizing !== "border-box") minWidth += borderPadding;
		if (width < minWidth) width = minWidth;
	}
	if (isFinite(maxWidth) && maxWidth > 0) {
		if (boxSizing !== "border-box") maxWidth += borderPadding;
		if (width > maxWidth) width = maxWidth;
	}
	margin = positiveCssNumber(cs.marginLeft) + positiveCssNumber(cs.marginRight);
	preferred = width + margin;
	shrink = safeParseFloat(cs.flexShrink);
	min = preferred;
	if (shrink > 0 && minText && minText !== "auto" && minText !== "content" && isFinite(minWidth) && minWidth >= 0) {
		min = minWidth + margin;
		if (boxSizing !== "border-box") min += borderPadding;
		if (min > preferred) min = preferred;
	}
	return { preferred: preferred, min: min };
}

/*父级同层兄弟占用的横向宽度：flex 行布局还要加上列间距；隐藏和绝对定位子项不占位
  返回 basis（按 flex-basis / 设定宽度）和 min（可收缩兄弟按 min-width 让出空间后的下限）*/
function siblingHorizontalUsage(parent, child, flexRow, parentContent) {
	let basis = 0;
	let min = 0;
	let count = 0;
	let gap = 0;
	let pcs;
	let node;
	let ncs;
	let rect;
	let preferred;
	let metrics;
	let i;
	if (!parent || !parent.children) return { basis: 0, min: 0 };
	if (flexRow) {
		pcs = window.getComputedStyle ? window.getComputedStyle(parent, null) : null;
		if (parentContent === undefined) parentContent = readElementContentWidth(parent, pcs);
		if (pcs) {
			gap = positiveCssNumber(pcs.columnGap);
			if (!(gap > 0)) gap = positiveCssNumber(pcs.gap);
		}
	}
	for (i = 0; i < parent.children.length; i++) {
		node = parent.children[i];
		if (node === child) continue;
		ncs = window.getComputedStyle ? window.getComputedStyle(node, null) : null;
		if (ncs && (ncs.display === "none" || ncs.position === "absolute" || ncs.position === "fixed")) continue;
		if (flexRow) {
			metrics = flexSiblingMetrics(node, parentContent, ncs);
			basis += metrics.preferred;
			min += metrics.min;
		} else {
			rect = isFunction(node.getBoundingClientRect) ? node.getBoundingClientRect() : null;
			preferred = rect ? rect.width : (node.offsetWidth || 0);
			if (ncs) preferred += positiveCssNumber(ncs.marginLeft) + positiveCssNumber(ncs.marginRight);
			basis += preferred;
			min += preferred;
		}
		count++;
	}
	if (gap > 0 && count > 0) {
		basis += gap * count;
		min += gap * count;
	}
	return { basis: basis, min: min };
}

/*判断元素当前布局宽度是否独立于自身内容（不会被子元素撑大或被百分比子元素反过来撑宽）；
  widgetOuter > 0 时，内容撑开型盒子宽度会等于组件外框宽度，用这个特征识别 flex:0 0 auto / inline-block 等盒子*/
function isStableWidthBox(el, widgetOuter, content, cs) {
	let parent;
	let pcs;
	let boxWidth;
	let equalsWidget;
	let display;
	let position;
	let floatVal;
	let grow;
	let basis;
	let autoBasis;
	let align;
	if (!el || el.nodeType !== 1) return false;
	if (content === undefined) content = readElementContentWidth(el);
	if (!(content > 0)) return false;
	if (el === document.body || el === document.documentElement) return true;
	if (cs === undefined) cs = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
	if (!cs) return false;
	equalsWidget = false;
	if (widgetOuter > 0) {
		boxWidth = isFunction(el.getBoundingClientRect) ? el.getBoundingClientRect().width : content;
		equalsWidget = Math.abs(boxWidth - widgetOuter) <= 2;
	}
	position = cs.position;
	if (position === "absolute" || position === "fixed") return !equalsWidget;
	floatVal = cs.cssFloat || cs.float || "none";
	if (floatVal !== "none") return !equalsWidget;
	display = cs.display || "";
	parent = el.parentElement;
	pcs = parent && window.getComputedStyle ? window.getComputedStyle(parent, null) : null;
	if (pcs) {
		if (pcs.display === "flex" || pcs.display === "inline-flex") {
			if (isFlexRowStyle(pcs)) {
				grow = safeParseFloat(cs.flexGrow) || 0;
				basis = cs.flexBasis || "auto";
				autoBasis = basis === "auto" || basis === "content";
				if (grow <= 0 && autoBasis) return !equalsWidget;
				return true;
			}
			/*flex 纵向：交叉轴默认 stretch，宽度跟随父级内容宽；不拉伸时才由内容决定*/
			align = cs.alignSelf || "auto";
			if (align === "auto" || align === "normal" || align === "stretch") return true;
			return !equalsWidget;
		}
		if (pcs.display === "grid" || pcs.display === "inline-grid") {
			align = cs.justifySelf || "auto";
			if (align === "auto" || align === "normal" || align === "stretch") return true;
			return !equalsWidget;
		}
	}
	if (/^inline/.test(display) || display === "table" || display === "inline-table" ||
		display === "table-cell" || display === "table-row") {
		return !equalsWidget;
	}
	/*普通块级盒子宽度自动铺满包含块，不随内容变化*/
	return true;
}

/*内容撑开型容器（空容器、flex:0 0 auto、inline-block 等）的可用布局宽度：
  自身宽度可能为 0 或被子组件外框撑大，不能直接拿来当百分比基准；
  沿祖先链向上找到宽度独立的包含块，扣除祖先内边距/边框/外边距、同层兄弟占位和间距，
  返回 width（基准可用宽度）与 maxWidth（可收缩兄弟让出空间后的最大可用宽度）*/
function getAutoContainerWidth(el, widgetOuter) {
	const result = { width: 0, maxWidth: 0 };
	let node;
	let parent;
	let extra;
	let pcs;
	let flexRow;
	let parentContent;
	let usage;
	let basisAvail;
	let minAvail;
	let guard = 0;
	if (!el || el.nodeType !== 1) return result;
	extra = elementHorizontalInsets(el);
	node = el;
	while (node && guard++ < 64) {
		parent = node.parentElement;
		if (!parent) break;
		if (parent === document.documentElement) {
			result.width = result.maxWidth = Math.max(0, readLayoutViewportWidth() - extra);
			return result;
		}
		parentContent = readElementContentWidth(parent);
		pcs = window.getComputedStyle ? window.getComputedStyle(parent, null) : null;
		if (isStableWidthBox(parent, widgetOuter, parentContent, pcs)) {
			if (!(parentContent > 0)) return result;
			flexRow = isFlexRowStyle(pcs);
			/*横向可滚动的 flex 行：子项可溢出父级并在容器内滚动，扣掉兄弟占位会把插件硬压窄；
			  此时按父级内容宽度作为可用上限，保持原 PC 排版宽度*/
			usage = flexRow && !(pcs && /(auto|scroll)/.test(pcs.overflowX || pcs.overflow || "")) ?
				siblingHorizontalUsage(parent, node, true, parentContent) : { basis: 0, min: 0 };
			basisAvail = parentContent - usage.basis - extra;
			minAvail = parentContent - usage.min - extra;
			result.maxWidth = minAvail > 0 ? minAvail : 0;
			/*同级 flex 兄弟可收缩时，插件太窄会让整体比例失衡：
			  在兄弟收缩到 min-width 的范围内，尽量保证插件有默认宽度 500px 的可用空间*/
			if (minAvail > basisAvail) basisAvail = Math.min(minAvail, Math.max(basisAvail, DEFAULT_SCOPE_WIDTH));
			result.width = basisAvail > 0 ? basisAvail : 0;
			return result;
		}
		flexRow = isFlexRowStyle(pcs);
		usage = siblingHorizontalUsage(parent, node, flexRow, flexRow ? parentContent : undefined);
		extra += elementHorizontalInsets(parent, pcs) + usage.basis;
		node = parent;
	}
	result.width = result.maxWidth = Math.max(0, readLayoutViewportWidth() - extra);
	return result;
}

/*max-width 为像素值时限制自动宽度上限*/
function capElementMaxWidth(el, width, cs) {
	let text;
	let value;
	let inset;
	if (!cs) cs = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
	if (!cs) return width;
	text = cs.maxWidth || "";
	if (!/px$/i.test(text)) return width;
	value = safeParseFloat(text);
	if (!(value > 0)) return width;
	if (cs.boxSizing === "border-box") {
		inset = positiveCssNumber(cs.borderLeftWidth) + positiveCssNumber(cs.borderRightWidth) +
			positiveCssNumber(cs.paddingLeft) + positiveCssNumber(cs.paddingRight);
		value -= inset;
	}
	return width > value ? Math.max(0, value) : width;
}

/*测量挂载容器可用于百分比计算的布局宽度；
  返回 width（容器内容宽）、maxWidth（可收缩兄弟让出空间上限）、auto（是否内容撑开型）
  与 direct（容器自身内容宽，与 getContainerWidth 同口径）；direct 一并返回，
  便于同一帧内复用，避免重复读 clientWidth 触发强制重排*/
function measureContainerLayoutWidth(container, widget) {
	const el = resolveContainerElement(container);
	const widgetOuter = widget ? (isFunction(widget.getBoundingClientRect) ?
		widget.getBoundingClientRect().width : (widget.offsetWidth || 0)) : 0;
	let cs;
	let direct;
	let info;
	let width;
	if (!el) return { width: 0, maxWidth: 0, auto: false, direct: 0 };
	direct = readElementContentWidth(el);
	cs = window.getComputedStyle ? window.getComputedStyle(el, null) : null;
	if (direct > 0 && isStableWidthBox(el, widgetOuter, direct, cs)) {
		return { width: direct, maxWidth: direct, auto: false, direct: direct };
	}
	info = getAutoContainerWidth(el, widgetOuter);
	if (info.width > 0) {
		width = capElementMaxWidth(el, info.width, cs);
		return {
			width: width,
			maxWidth: info.maxWidth > 0 ? capElementMaxWidth(el, info.maxWidth, cs) : width,
			auto: true,
			direct: direct
		};
	}
	if (direct > 0) return { width: direct, maxWidth: direct, auto: false, direct: direct };
	return { width: 0, maxWidth: 0, auto: true, direct: direct };
}

/*挂载容器宽度（沿用原逻辑：clientWidth 不含滚动条；空容器按视口兜底预留 32px）；
  info 已由调用方测好时直接复用 direct，避免同一帧内重复读 clientWidth 触发强制重排*/
function getContainerWidth(container, info) {
	const el = info ? null : resolveContainerElement(container);
	let width = info ? info.direct : readElementContentWidth(el);
	if (!(width > 0)) {
		/*容器隐藏或还没布局时按视口兜底：假设页面左右各 16px 页边距，共预留 32px*/
		width = readLayoutViewportWidth() - 32;
	}
	return Math.max(0, width);
}

/*稳定布局宽度：桌面按整数像素（向下取整），移动端保留小数；
  只按已测好的容器布局结果计算，测量由调用方做一次，避免同一帧内重复读布局*/
function measureLayoutWidth(info, mobileLayout) {
	if (!info || !(info.width > 0)) return 0;
	return mobileLayout ? info.width : Math.floor(info.width);
}

/*按当前模式取挂载容器宽度：宽度参数是百分比/auto 时用可用的布局宽度（不含滚动条、不被组件外框撑大）；
  固定像素宽度沿用原有读取方式，保持容器随组件外框撑开的原行为；
  info 已由调用方测好时直接复用，避免重复读 clientWidth 触发强制重排*/
function getScopeContainerWidth(arg, widget, mobileLayout, info) {
	const setting = responsiveBaseWidth(arg, mobileLayout);
	let measured = info;
	let width;
	if (isString(setting)) {
		/*容器布局只测一次：稳定布局宽度和容器自身宽度都取自同一份实测结果*/
		if (!measured) measured = measureContainerLayoutWidth(arg.container, widget);
		width = measureLayoutWidth(measured, mobileLayout);
		if (width > 0) return width;
	}
	return getContainerWidth(arg.container, measured);
}

/*预览配置里是否包含百分比项：百分比预览要用不随组件外框变化的外部可用宽度作基准，避免撑大容器后来回迭代。
  结果按配置引用缓存：配置在初始化时冻结成 _spBasePreview，同一份配置每轮只判断一次百分比*/
function previewHasPercent(value) {
	let i;
	if (isString(value)) return RE_PERCENT.test(value.replace(RE_TRIM, ""));
	if (!isArray(value)) return false;
	for (i = 0; i < value.length; i++) {
		if (previewHasPercent(value[i])) return true;
	}
	return false;
}

/*取预览配置的百分比标志：同一份配置只判断一次。
  缓存挂在实例上，键是配置引用；配置换了（换预览配置或重建预览）自然失效*/
function previewPercentFlag(instance, base) {
	const arg = instance && instance.arg;
	let cache;
	if (!arg || !isArray(base)) return false;
	cache = arg._spPreviewPercent;
	if (cache && cache.base === base) return cache.flag;
	const flag = previewHasPercent(base);
	arg._spPreviewPercent = { base: base, flag: flag };
	return flag;
}

/*className 判读与增删，统一维护移动端/完成态的状态类名*/
function hasClass(el, name) {
	return !!el && isString(el.className) && ` ${el.className} `.includes(` ${name} `);
}

function addClass(el, name) {
	if (el && isString(el.className) && !hasClass(el, name)) {
		el.className = el.className ? `${el.className} ${name}` : name;
	}
}

function removeClass(el, name) {
	if (hasClass(el, name)) {
		el.className = ` ${el.className} `.replace(` ${name} `, " ").replace(RE_TRIM, "");
	}
}

/*安全移除节点：节点或父节点不存在时直接跳过，避免删节点后继续报错*/
function removeNode(node) {
	if (node && node.parentNode) node.parentNode.removeChild(node);
}

/*顶部提示沿用插件原有的三种视觉样式；type 只决定图标和默认配色*/
const TIP_STYLES = {
	error: { position: 0, background: "#f4102b", color: "#fff" },
	wait: { position: 1, background: "#fbeb61", color: "#fff" },
	success: { position: 3, background: "#16a34a", color: "#fff" },
	info: { position: 2, background: "#2299C7", color: "#fff" }
};

/*常用提示色统一取自 TIP_STYLES，避免多处重复颜色字面量*/
const TIP_COLORS = {
	error: TIP_STYLES.error.background,
	wait: TIP_STYLES.wait.background,
	success: TIP_STYLES.success.background,
	info: TIP_STYLES.info.background
};

/*复用固定的样式对象，避免高频 showTip 时重复分配*/
function getTipStyle(type) {
	return TIP_STYLES[type] || TIP_STYLES.info;
}

/*保存结算后立即断开提交负载引用，避免 Blob / FormData 被会话闭包继续持有*/
function releaseSavePayload(session) {
	session.blobs = null;
	session.submitData = null;
	session.resultData = null;
}

/*保存失败统一出口：顶部错误提示 + fail 上报，避免每个失败分支重复两条语句*/
function notifySaveError(instance, code, message, detail, tipText) {
	instance.SendUserMsg(tipText || t("error.save.failed"), 5e3, 0, TIP_COLORS.error, "#fff", false);
	instance.emitError("save", code, message, detail);
}

/*没有进行中的 Worker 任务时立即回收特效 Worker，清掉 GIF 解码帧/编码缓存与特效引擎内存*/
function releaseEffectWorkerIfIdle() {
	window.shearphoto.effectWorker.releaseIfIdle();
}

/*释放特效结果缓存：结果能按名字重新算出来，释放后不影响保存输出*/
function releaseEffectCache(instance) {
	instance.HTML5.effectCache.clear();
	GifEngine.clearEffectCache(instance);
}

/*特效缓存快照：记下池里现有的特效名，保存完成后按名字清掉这一份*/
function snapshotEffectCache(instance) {
	return effectCacheNames(instance.HTML5.effectCache).concat(GifEngine.effectNames(instance));
}

/*按名字删除特效缓存条目：只删快照里记过的，保存后新加的特效结果保留*/
function dropEffectCache(instance, names) {
	effectCacheDrop(instance.HTML5.effectCache, names);
	GifEngine.dropEffectCache(instance, names);
}

/*保存成功收尾：complete 钩子、内置完成界面、complete 事件与资源释放都在这里*/
function finishSaveSuccess(instance, serverdata) {
	/*保存成功：隐藏工具栏；交互恢复由上传/本地保存分支在调用前统一完成*/
	instance.arg.Shearbar.style.display = "none";
	/*成功时先收起“正在处理”提示；自定义 complete 不调用 renderComplete 时也能清理*/
	instance.pointhandle(-1, 0, "");
	/*记录旧图片和地址引用：complete 钩子或事件里可能已经导入新图，不能误删或覆盖*/
	const completedImages = instance.HTML5.Images,
		completedRunImgUrl = instance.runImgUrl;
	/*自定义 complete 默认只做通知，内置完成界面照常显示；钩子返回 false 可跳过*/
	let showComplete = true;
	if (isFunction(instance.complete)) {
		showComplete = invokeHook(instance.complete, instance, serverdata) !== false;
	}
	/*钩子里已经自己调用 renderComplete 时不重复创建；钩子同步换图后不再弹出旧结果的完成界面，避免清理误伤新图*/
	const imageStateChanged = instance.HTML5.Images !== completedImages || instance.runImgUrl !== completedRunImgUrl;
	if (showComplete && !instance._completed && !imageStateChanged) {
		instance.renderComplete(serverdata);
	} else if (!instance._completed && instance.artworkW && instance.artworkH && instance.arg && instance.arg.Shearbar) {
		/*跳过内置完成界面时恢复底部工具栏，编辑器可以继续操作*/
		instance.arg.Shearbar.style.display = "";
	}
	/*上一轮保留的特效结果到这里才清：保存完成才清，保存过程中与保存失败都不动缓存*/
	if (instance._keepEffectNames.length) {
		dropEffectCache(instance, instance._keepEffectNames);
		instance._keepEffectNames = [];
	}
	/*自定义 complete 返回 false 时编辑器继续用：这一轮的特效结果保留，等下一次保存完成后再清*/
	if (!showComplete && !instance._completed) {
		instance._keepEffectNames = snapshotEffectCache(instance);
	}
	if (hasHookListener(instance, "complete")) instance.emit("complete", serverdata);
	/*只有内置完成界面接管时才清空图片引用与编辑态缓存；renderComplete 已释放原图和 BOLBID；
	  自定义 complete 返回 false 不显示界面时，编辑器仍可继续使用，必须保留原图供后续保存继续按原图输出*/
	if (instance._completed) {
		if (instance.HTML5.Images === completedImages) {
			delete instance.HTML5.Images;
			instance.releaseMemory({ editing: true });
		}
		if (instance.runImgUrl === completedRunImgUrl) instance.runImgUrl = false;
		instance.releaseMemory({ worker: true });
	}
}

/*保存流程是否已被取消：事件/钩子中重选、销毁或再次保存都会让令牌失效；
  取消时顺手释放本轮提交负载，旧请求不再持有 Blob / FormData*/
function submitAborted(instance, session) {
	if (instance.arg && !instance._destroyed && session.token === instance._saveToken) return false;
	releaseSavePayload(session);
	return true;
}

/*beforeSubmit 事件监听器或 option 返回 false 时统一取消提交*/
function cancelSubmitByHook(instance, session) {
	instance.endSaving();
	releaseSavePayload(session);
	tipWithLang(instance, "tip.submitCancelled", { duration: 1500, speed: 2, color: TIP_COLORS.info });
	return false;
}

/*整理最终提交内容：ExtendSubmitData → beforeSubmit 事件 / 钩子 → upImg 解析 → Uploader.prepare。
  返回 false 表示取消提交、令牌失效或已上报错误，调用方不要再继续上传*/
function buildSubmitPayload(instance, session, outputs) {
	let finalBlobs;
	try {
		/*交给钩子的就是最终提交内容，字段与后端接收的一致*/
		session.submitData = instance.ExtendSubmitData(session.postArgs, outputs);
		/*beforeSubmit 事件先通知：监听器可直接修改提交内容，返回 false 可取消提交*/
		if (hasHookListener(instance, "beforeSubmit")) {
			const eventResult = instance.emit("beforeSubmit", session.submitData, instance);
			if (submitAborted(instance, session)) return false;
			if (eventResult === false) {
				return cancelSubmitByHook(instance, session);
			}
		}
		const beforeSubmit = instance.arg.beforeSubmit;
		if (isFunction(beforeSubmit)) {
			session.stage = "hook";
			const hookResult = beforeSubmit.call(instance, session.submitData, instance);
			/*钩子里重选、销毁或再次保存会取消本次提交，不再按返回值继续*/
			if (submitAborted(instance, session)) return false;
			if (hookResult === false) {
				return cancelSubmitByHook(instance, session);
			}
			/*只有普通对象才替换提交内容；Promise、数组等返回值不参与替换，避免误用时提交空数据*/
			if (isPlainObject(hookResult)) session.submitData = hookResult;
		}
		/*截图已生成就触发钩子；需要提交后端时再校验上传地址，未配置则不再继续准备和发送*/
		if (!instance.arg.localSave && !session.saveUrl) {
			instance.endSaving();
			releaseSavePayload(session);
			tipWithLang(instance, "error.upload.noUrl", { duration: 3e3, lang: "instance" });
			instance.emitError("save", "SAVE_NO_UPLOAD_URL", instanceT(instance, "error.upload.noUrl"));
			return false;
		}
		session.stage = "render";
		/*钩子可以替换 upImg：单张 Blob/File，或多张数组；未替换时使用本次生成结果*/
		const upImg = session.submitData.upImg;
		finalBlobs = [];
		if (isArray(upImg)) {
			for (let blobIndex = 0; blobIndex < upImg.length; blobIndex++) {
				if (isBlobOrFile(upImg[blobIndex])) finalBlobs.push(upImg[blobIndex]);
			}
		} else if (isBlobOrFile(upImg)) {
			finalBlobs.push(upImg);
		}
		if (!finalBlobs.length) {
			for (let blobIndex = 0; blobIndex < outputs.length; blobIndex++) {
				const output = outputs[blobIndex];
				if (output && output.blob) finalBlobs.push(output.blob);
			}
		}
		session.blobs = finalBlobs;
		session.resultData = Uploader.prepare(instance, session.sendArray, session.submitData, finalBlobs, instance.arg.localSave);
	} catch (e) {
		/*钩子内先重选/销毁再抛异常时按已取消处理，不再补报保存失败*/
		if (submitAborted(instance, session)) return false;
		instance.endSaving();
		releaseSavePayload(session);
		notifySaveError(instance, session.stage === "hook" ? "SAVE_HOOK_ERROR" : "SAVE_PROCESS_ERROR", t("error.crop.fatal"), e, t("error.crop.fatal.ascii"));
		return false;
	}
	return true;
}

/*上传派发：本地保存与后端上传共用同一份 session，不再为每次保存构造回调上下文*/
function dispatchSaveUpload(instance, session, outputs) {
	if (instance.arg.localSave) {
		Uploader.saveLocal(instance, session, outputs);
		return;
	}
	Uploader.send(instance, session);
}

/*执行一次保存：采样截框坐标，生成静态/GIF 输出并提交；令牌失效时静默退出*/
function executeSave(instance, saveToken, postArgs, saveUrl) {
	const HTML5 = instance.HTML5;
	/*等待提示期间用户可能已经点了特效，避免带着锁继续裁剪*/
	if (HTML5.lock) {
		instance.endSaving();
		tipWithLang(instance, "tip.effectBusy", { duration: 1500, speed: 1, color: TIP_COLORS.wait });
		instance.emitError("save", "SAVE_LOCKED", t("tip.effectBusy"));
		return;
	}
	let sendArray;
	try {
		sendArray = instance.CoordinateData();
	} catch (error) {
		instance.endSaving();
		notifySaveError(instance, "SAVE_PROCESS_ERROR", t("error.crop.fatal"), error, t("error.crop.fatal.ascii"));
		return;
	}
	/*一次保存的共享状态：令牌、提交阶段、是否已提交 / 已结算与提交内容*/
	const session = {
		token: saveToken,
		stage: "render",
		submitted: false,
		settled: false,
		sendArray: sendArray,
		postArgs: postArgs,
		saveUrl: saveUrl,
		submitData: null,
		resultData: null,
		blobs: null
	};
	const submit = function(outputs) {
		if (saveToken !== instance._saveToken) return;
		/*防止 GIF 编码或底层传输重复回调导致钩子、请求重复执行*/
		if (session.submitted) return;
		outputs = outputs || [];
		session.submitted = true;
		if (!buildSubmitPayload(instance, session, outputs)) return;
		if (saveToken !== instance._saveToken) return;
		dispatchSaveUpload(instance, session, outputs);
	};
	if (instance._gifSource || instance._gifRemoteUrl) {
		tipWithLang(instance, "tip.gifBuilding", { duration: 0, speed: 1, color: TIP_COLORS.wait, mark: true });
		GifEngine.save(HTML5, sendArray, instance, instance.arg.saveImgDimension, function(outputs) {
			if (saveToken !== instance._saveToken) return;
			submit(outputs);
		}, function(error) {
			if (saveToken !== instance._saveToken) return;
			instance.endSaving();
			const gifErrorText = error && error.message && /^GIF (帧数|尺寸)/.test(error.message) ? error.message : t("error.gif.build");
			notifySaveError(instance, "GIF_ENCODE_ERROR", gifErrorText, error, t("error.prefix") + gifErrorText);
		});
		return;
	}
	HTML5.buildStatic(sendArray, instance, instance.arg.saveImgDimension, function(outputs) {
		if (saveToken !== instance._saveToken) return;
		submit(outputs);
	}, function(error) {
		if (saveToken !== instance._saveToken) return;
		instance.endSaving();
		notifySaveError(instance, "SAVE_PROCESS_ERROR", t("error.crop.fatal"), error, t("error.crop.fatal.ascii"));
	});
}

/*缩放条放大镜图标：plus=true 加号放大，false 减号缩小*/
function zoomButtonIcon(plus) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<circle cx="10.5" cy="10.5" r="6"></circle>' +
		'<path d="M14.9 14.9L20 20"></path>' +
		'<path d="M8 10.5h5"></path>' +
		(plus ? '<path d="M10.5 8v5"></path>' : "") +
		'</svg>';
}

/*旋转按钮图标：left=true 向左旋转（逆时针），false 向右旋转（顺时针）；内联 SVG，颜色由 currentColor 决定*/
function rotateButtonIcon(left) {
	return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		(left
			? '<path d="M1 4v6h6"></path><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>'
			: '<path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>') +
		'</svg>';
}

/*提示节点可能在编辑区、根节点的裁剪层，也可能直接挂在插件根节点*/
function tipNodeInDom(instance, node) {
	const arg = instance && instance.arg,
		widget = instance && instance.dom && instance.dom.root && instance.dom.root.parentNode,
		clip = instance && instance._pointClip;
	if (!arg || !node || !node.parentNode) return false;
	return node.parentNode === arg.scope || node.parentNode === widget || (!!clip && node.parentNode === clip);
}

/*提示图标：内联 SVG，颜色由 currentColor 决定，线条粗细和圆角统一由 CSS 控制*/
const TIP_ICONS = {
	info: '<svg viewBox="0 0 24 24"><path d="M9 18h6"></path><path d="M10 21h4"></path><path d="M8.4 14.2a5.6 5.6 0 1 1 7.2 0c-1 .8-1.5 1.7-1.7 2.8h-3.8c-.2-1.1-.7-2-1.7-2.8z"></path></svg>',
	success: '<svg viewBox="0 0 24 24"><path d="M6.2 12.4l3.9 3.9 7.7-7.8"></path></svg>',
	wait: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.4"></circle><path d="M12 7.4V12l3.2 2"></path></svg>',
	error: '<svg viewBox="0 0 24 24"><path d="M7.4 7.4l9.2 9.2M16.6 7.4l-9.2 9.2"></path></svg>'
};

function setPointStyle(point, position, backgroundColor, color) {
	if (!point) return;
	point.style.color = color;
	/*背景色单独交给伪元素渲染，透明度统一由 CSS 控制*/
	point.style.backgroundColor = "transparent";
	point.style.setProperty("--shearphoto-tip-bg", backgroundColor);
	/*错误提示用 alert/assertive，其余提示用 status/polite*/
	point.setAttribute("role", position === 0 ? "alert" : "status");
	point.setAttribute("aria-live", position === 0 ? "assertive" : "polite");
	const icon = point._spTipIcon || (point._spTipIcon = point.getElementsByTagName("i")[0]);
	if (!icon) return;
	const iconType = position === 0 ? "error" : position === 1 ? "wait" : position === 3 ? "success" : "info";
	icon.setAttribute("data-tip-icon", iconType);
	icon.setAttribute("aria-hidden", "true");
	if (icon._tipType !== iconType) {
		icon._tipType = iconType;
		icon.innerHTML = TIP_ICONS[iconType];
	}
}

/*视口尺寸：一次读取宽高，容器兜底和断点判断共用；
  取 window.innerWidth/innerHeight 与 @media 断点一致，不用会扣掉滚动条占位的 clientWidth/clientHeight，
  否则横/竖滚动条出现时会导致断点提前触发或误判*/
function readViewportSize() {
	const root = document.documentElement;
	return [
		window.innerWidth || (root && root.clientWidth) || 0,
		window.innerHeight || (root && root.clientHeight) || 0
	];
}

/*是否处于移动端布局：forceDevice 强制设备优先；auto 时按视口宽度和断点判断；
  矮视口（手机/平板横屏）只在触屏设备上按移动端处理，避免桌面布局高度超出屏幕。
  桌面浏览器把窗口压矮时仍走 PC 布局，否则移动端预览规则会把截图区挤成窄条*/
function isMobileLayout(arg, viewportSize) {
	const mode = arg.forceDevice;
	const breakpoint = arg.mobileBreakpoint;
	let viewport;
	let viewportHeight;
	if (mode === "mobile") return true;
	if (mode === "pc") return false;
	if (arg.mobile === false) return false;
	viewportSize = viewportSize || readViewportSize();
	viewport = viewportSize[0];
	viewportHeight = viewportSize[1];
	if (!(viewport > 0)) return false;
	if (viewport <= breakpoint) return true;
	return viewportHeight > 0 && viewportHeight <= 520 && viewport <= 1024 && isCoarsePointer(window);
}

/*触屏设备判定：pointer: coarse 表示主输入设备是手指（手机 / 平板）；
  桌面鼠标、触控板返回 fine，不触发矮视口兜底。
  每次布局重新判定，不缓存：平板接鼠标、开发者工具切换设备时布局要能跟着变，
  且 matchMedia 只读媒体查询结果，不触发样式或布局计算*/
function isCoarsePointer(view) {
	try {
		return !!view && isFunction(view.matchMedia) && view.matchMedia("(pointer: coarse)").matches;
	} catch (error) {
		return false;
	}
}

/*忙碌锁：保存截图和特效处理共用；任一任务进行中同时锁住工具栏和特效栏，全部结束后恢复*/
function syncBusyLocks(instance) {
	if (!instance) return;
	const locked = !!(instance._saving || instance._effectBusy),
		arg = instance.arg,
		dom = instance.dom,
		shearbar = arg && arg.Shearbar || dom && dom.Shearbar,
		effects = arg && arg.Effects;
	if (instance._busyLocked === locked) return;
	instance._busyLocked = locked;
	if (isFunction(instance.setToolbarDisabled)) instance.setToolbarDisabled(locked);
	if (shearbar) {
		if (locked) addClass(shearbar, "shearphoto-toolbar-locked");
		else removeClass(shearbar, "shearphoto-toolbar-locked");
	}
	if (effects) {
		if (locked) addClass(effects, "shearphoto-effects-busy");
		else removeClass(effects, "shearphoto-effects-busy");
	}
}

/*单图遮罩几何：阴影直接画在截框内容区（shearphoto-smallbox）上，位置随截框自动走；
  整句 box-shadow 由脚本写入，不依赖 CSS 变量，兼容老内核*/
function syncCropMaskGeometry(instance) {
	const arg = instance && instance.arg;
	const form = arg && arg.form;
	const style = form && form.style;
	const dashRect = arg && arg.DashRect;
	const dashRound = CropBox.round(arg) ? 1 : 0;
	let scopeW;
	let scopeH;
	let holeW;
	let holeH;
	let dash;
	let spread;
	let color;
	let shadow;
	if (!style || !arg || !arg.relat) return;
	/*编辑态标志由 setCropMaskActive 写入：逐帧拉伸时不再查 class（字符串拼接会分配）*/
	if (arg._spCropActive === undefined) arg._spCropActive = hasClass(arg.relat, "shearphoto-crop-active");
	if (!arg._spCropActive) return;
	/*截图区宽高是配置，拉伸时本函数逐帧执行但配置不变：按原始值比对，变了才重新解析，省掉每帧的 parseFloat(String())*/
	let scopeCache = arg._spScopeWH;
	if (!scopeCache || scopeCache.fromW !== arg.scopeWidth || scopeCache.fromH !== arg.scopeHeight) {
		scopeCache = arg._spScopeWH = {
			fromW: arg.scopeWidth,
			fromH: arg.scopeHeight,
			width: safeParseFloat(arg.scopeWidth) || 0,
			height: safeParseFloat(arg.scopeHeight) || 0
		};
	}
	scopeW = scopeCache.width;
	scopeH = scopeCache.height;
	/*阴影从截框边框盒向外扩散，窗口尺寸含 Border*/
	holeW = Math.max(1, safeParseFloat(instance.formAllW) || 1);
	holeH = Math.max(1, safeParseFloat(instance.formAllH) || 1);
	/*几何只跟截图区、截框、圆角有关：输入没变时复用上一轮结果，少一次对象分配*/
	let geom = arg._spMaskGeom;
	if (!geom || geom.scopeW !== scopeW || geom.scopeH !== scopeH ||
		geom.holeW !== holeW || geom.holeH !== holeH || geom.round !== dashRound) {
		geom = arg._spMaskGeom = {
			scopeW: scopeW,
			scopeH: scopeH,
			holeW: holeW,
			holeH: holeH,
			round: dashRound,
			dash: CropBox.dash(holeW, holeH, dashRound),
			spread: CropBox.maskSpread(scopeW, scopeH, holeW, holeH, dashRound)
		};
	}
	/*虚线矩形按截框实际尺寸同步：宽高各收 1px，1px 描边正好压在白边框上*/
	if (dashRect) {
		dash = geom.dash;
		if (dashRect._spW !== dash.width || dashRect._spH !== dash.height || dashRect._spRound !== dashRound) {
			dashRect.setAttribute("width", dash.width);
			dashRect.setAttribute("height", dash.height);
			/*圆形截框：rect 圆角取宽高一半，路径变成正圆/椭圆，与白边框同形*/
			if (dashRound) {
				dashRect.setAttribute("rx", dash.rx);
				dashRect.setAttribute("ry", dash.ry);
			} else if (dashRect._spRound) {
				dashRect.removeAttribute("rx");
				dashRect.removeAttribute("ry");
			}
			dashRect._spW = dash.width;
			dashRect._spH = dash.height;
			dashRect._spRound = dashRound;
		}
	}
	/*矩形阴影按边中点计算扩散即可盖满截图区；
	  圆形阴影的边缘是圆/椭圆，四角比边中点远，按截框在截图区内任意位置都能盖住四角取最小扩散，
	  避免设圆后截图区角落露亮，同时不做无谓放大*/
	spread = geom.spread;
	color = arg._spMaskColor || (arg._spMaskColor = resolveMaskColor(arg));
	if (form._spMaskSpread !== spread || form._spMaskColor !== color) {
		shadow = `0 0 0 ${spread}px ${color}`;
		style.webkitBoxShadow = shadow;
		style.boxShadow = shadow;
		form._spMaskSpread = spread;
		form._spMaskColor = color;
	}
}

/*把配置的背景色+透明度合成为阴影颜色；支持 #hex、rgb()/rgba()，
  其它写法（命名色等）用 canvas 归一化一次，不依赖页面节点*/
function resolveMaskColor(arg) {
	const opacity = arg.backgroundOpacity;
	let color = arg.backgroundColor.replace(RE_TRIM, "");
	let canvas;
	let context;
	let m;
	let r;
	let g;
	let b;
	let a;
	function rgba(red, green, blue, alpha) {
		return `rgba(${red},${green},${blue},${Math.round(alpha * 1000) / 1000})`;
	}
	function fromHex(text) {
		let match = /^#([0-9a-f]{6})$/i.exec(text || ""),
			short;
		if (match) {
			return rgba(parseInt(match[1].slice(0, 2), 16), parseInt(match[1].slice(2, 4), 16), parseInt(match[1].slice(4, 6), 16), opacity);
		}
		match = /^#([0-9a-f]{3})$/i.exec(text || "");
		if (!match) return false;
		short = match[1];
		return rgba(parseInt(short[0] + short[0], 16), parseInt(short[1] + short[1], 16), parseInt(short[2] + short[2], 16), opacity);
	}
	function fromRgb(text) {
		const match = /^rgba?\(([^)]+)\)$/i.exec(text || "");
		let values;
		if (!match) return false;
		values = match[1].split(",");
		r = safeParseFloat(values[0]);
		g = safeParseFloat(values[1]);
		b = safeParseFloat(values[2]);
		a = values.length > 3 ? safeParseFloat(values[3]) : 1;
		if (!isFinite(r) || !isFinite(g) || !isFinite(b)) return false;
		return rgba(r, g, b, (isFinite(a) ? a : 1) * opacity);
	}
	if ((m = fromHex(color))) return m;
	if ((m = fromRgb(color))) return m;
	/*命名色等写法：canvas 会归一化成 #rrggbb / rgba()，不向页面插入节点*/
	if (document.createElement) {
		canvas = document.createElement("canvas");
		if (canvas && canvas.getContext) {
			context = canvas.getContext("2d");
			if (context) {
				context.fillStyle = "#000";
				context.fillStyle = color;
				color = context.fillStyle;
				if ((m = fromHex(color))) return m;
				if ((m = fromRgb(color))) return m;
			}
		}
	}
	return `rgba(0,0,0,${opacity})`;
}

/*单图遮罩开关：编辑时隐藏黑遮罩，把阴影直接加在截框内容区上；
  延后到首帧后再启用，避免部分浏览器不补画大阴影*/
function setCropMaskActive(instance, active) {
	const arg = instance && instance.arg,
		relat = arg && arg.relat,
		form = arg && arg.form;
	if (!relat) return;
	instance._cropMaskToken++;
	if (active) {
		const token = instance._cropMaskToken;
		const create = function() {
			if (token !== instance._cropMaskToken || instance._destroyed) return;
			instance._maskTimer = null;
			/*类名和阴影同帧写入：中间不产生没有遮罩的亮帧*/
			addClass(relat, "shearphoto-crop-active");
			/*缓存与类名成对维护：新增/移动 class 切换点时必须同步这一行，否则遮罩会停止刷新*/
			arg._spCropActive = true;
			syncCropMaskGeometry(instance);
		};
		/*一次性延后到下一帧：等编辑器完成首帧绘制后再启用阴影，
		  否则部分浏览器不会补画大阴影。不是轮询定时器*/
		if (instance._maskTimer) clearTimeout(instance._maskTimer);
		instance._maskTimer = setTimeout(create, 50);
	} else {
		if (instance._maskTimer) {
			clearTimeout(instance._maskTimer);
			instance._maskTimer = null;
		}
		removeClass(relat, "shearphoto-crop-active");
		/*缓存与类名成对维护：新增/移动 class 切换点时必须同步这一行*/
		arg._spCropActive = false;
		/*清掉内联阴影和缓存，选图界面/换图都不会残留*/
		if (form && form.style) {
			form.style.webkitBoxShadow = form.style.boxShadow = "";
			form._spMaskSpread = form._spMaskColor = null;
		}
	}
}

/*相册布局：移动端宽度对齐截图区并由 CSS 在插件内居中显示，不跟随外层容器拉满；
  高度固定为两排照片（标题 + 两行格子 + 间距 + 内边距），多出的图片内部滚动。
  桌面端保持 CSS 居中，这里只清空内联尺寸*/
function syncAlbumLayout(instance) {
	const arg = instance && instance.arg;
	const dom = instance && instance.dom;
	const album = dom && dom.photoalbum;
	const list = dom && dom.albumList;
	const title = dom && dom.albumTitle;
	const scope = arg && arg.scope;
	const widget = dom && dom.root && dom.root.parentNode;
	const li = list && list.getElementsByTagName("li")[0];
	let listStyle;
	let scopeRect;
	let widgetRect;
	let width;
	let gap;
	let maxH;
	if (!album) return;
	album.style.width = "";
	album.style.left = "";
	album.style.right = "";
	album.style.maxHeight = "";
	if (list) list.style.maxHeight = "";
	if (!arg || album.style.display === "none") return;
	/*移动端：相册宽度对齐截图区，位置交给 CSS left/top 50% + translate(-50%,-50%) 居中*/
	if (arg.mobileUI && scope && widget) {
		scopeRect = scope.getBoundingClientRect();
		widgetRect = widget.getBoundingClientRect();
		if (scopeRect.width > 0 && widgetRect.width > 0) {
			width = Math.min(scopeRect.width, widgetRect.width);
			album.style.width = Math.round(width) + "px";
		}
	}
	/*高度：只露出两排照片，剩余内容滚动*/
	if (!li || !(li.offsetHeight > 0)) return;
	listStyle = window.getComputedStyle(list);
	gap = safeParseFloat(listStyle.rowGap) || safeParseFloat(listStyle.gap) || 0;
	maxH = Math.ceil(li.offsetHeight * 2 + gap +
		(safeParseFloat(listStyle.paddingTop) || 0) +
		(safeParseFloat(listStyle.paddingBottom) || 0));
	list.style.maxHeight = maxH + "px";
	/*相册总高：标题 + 两排列表 + 上下边框*/
	album.style.maxHeight = Math.ceil((title ? title.offsetHeight : 46) + maxH + 2) + "px";
}

/*特效处理锁：处理期间特效栏和工具栏共用忙碌锁，处理完成/失败/重置后统一释放*/
function setEffectBusy(instance, busy) {
	const HTML5 = instance && instance.HTML5;
	if (HTML5) HTML5.lock = !!busy;
	if (instance) {
		instance._effectBusy = !!busy;
		syncBusyLocks(instance);
	}
}

/*特效栏配置是否启用：PC 读 isEffects；移动端 mobileIsEffects 为 auto 时跟随 isEffects*/
function effectsEnabled(arg, mobileLayout) {
	if (!arg) return false;
	if (mobileLayout === undefined) mobileLayout = arg.mobileUI;
	if (mobileLayout && arg.mobileIsEffects !== "auto") return arg.mobileIsEffects === true;
	return arg.isEffects !== false;
}

/*特效栏显示状态：只在值变化时写 DOM，显示时回到列表顶部*/
function syncEffectsDisplay(arg, visible) {
	const effects = arg && arg.Effects;
	const display = visible ? "block" : "none";
	if (!effects || effects.style.display === display) return;
	effects.style.display = display;
	if (visible) effects.scrollTop = 0;
}

/*特效栏当前是否真正显示；未显示时不占用移动端宽度，避免右侧留白*/
function effectsVisible(arg, mobileLayout) {
	const effects = arg.Effects;
	if (!effectsEnabled(arg, mobileLayout) || !effects || !effects.ownerDocument) return false;
	return window.getComputedStyle(effects, null).display !== "none";
}

/*仅在值变化时写 CSS 变量，避免 resize 期间反复触发样式计算*/
function setMobileVar(widget, name, value) {
	if (value === null) {
		if (widget.style.getPropertyValue(name)) widget.style.removeProperty(name);
	} else if (widget.style.getPropertyValue(name) !== value) {
		widget.style.setProperty(name, value);
	}
}

/*同步移动端宽度变量：工具条 = 特效栏 + 编辑区；选图区宽度跟随 mobileScopeWidth。
   工具条只在特效区和截图区之间居中：右侧补上预览区占位（含它与截图区的间隔），
   预览区不参与居中，关闭时补 0*/
function syncMobileMetrics(arg, widget, visible) {
	let width;
	let selectWidth = 0;
	let previewWidth = 0;
	if (!arg || !widget) return;
	if (!arg.mobileUI) {
		setMobileVar(widget, "--shearphoto-mobile-row-width", null);
		setMobileVar(widget, "--shearphoto-mobile-select-width", null);
		setMobileVar(widget, "--shearphoto-mobile-preview-offset", null);
		return;
	}
	width = (visible ? arg._spEffectsWidth : 0) + (safeParseFloat(arg.scopeWidth) || 0);
	setMobileVar(widget, "--shearphoto-mobile-row-width", width > 0 ? Math.round(width) + "px" : null);
	previewWidth = safeParseFloat(arg._spPreviewAreaWidth) || 0;
	setMobileVar(widget, "--shearphoto-mobile-preview-offset", previewWidth > 0 ? Math.round(previewWidth) + "px" : null);
	/*auto 交给 CSS 的 100%；百分比按容器宽度换算，与编辑区宽度同一套规则；数字保持像素*/
	if (arg.mobileScopeWidth !== "auto") {
		selectWidth = resolveScopeValue(arg.mobileScopeWidth, getContainerWidth(widget)) || 0;
	}
	setMobileVar(widget, "--shearphoto-mobile-select-width", selectWidth > 0 ? Math.round(selectWidth) + "px" : null);
}

/*当前模式下的截图区基宽：移动端用 mobileScopeWidth，桌面用初始化时的 _spBaseWidth*/
function responsiveBaseWidth(arg, mobileLayout) {
	return mobileLayout ? arg.mobileScopeWidth : (arg._spBaseWidth !== undefined ? arg._spBaseWidth : arg.scopeWidth);
}

/*编辑态判定：已载入图片且不在完成界面；只有编辑态才按外部可用宽度排版*/
function responsiveEditing(instance) {
	return !!instance.ImgWidth && !instance._completed;
}

/*按基宽类型解析响应式容器宽度：字符串宽度取稳定布局宽度；编辑态固定宽度遇内容撑开型容器取外部最大可用宽度，
  避免读到被预览撑大的容器宽度后反复回流；同时返回一次实测布局宽度供预览百分比复用。
  info 已由调用方测好时直接复用，避免同一帧内重复读布局触发强制重排*/
function resolveResponsiveContainerWidth(arg, widget, mobileLayout, baseWidth, editing, containerWidth, info) {
	let measured = info;
	let layoutWidth = 0;
	if (!measured && (isString(baseWidth) || editing)) {
		measured = measureContainerLayoutWidth(arg.container, widget);
	}
	if (measured && measured.width > 0) layoutWidth = mobileLayout ? measured.width : Math.floor(measured.width);
	if (isString(baseWidth)) {
		containerWidth = layoutWidth > 0 ? layoutWidth : getContainerWidth(arg.container, measured);
	} else if (editing) {
		if (measured.auto && measured.maxWidth > 0) {
			containerWidth = mobileLayout ? measured.maxWidth : Math.floor(measured.maxWidth);
		} else if (!isNumber(containerWidth)) {
			containerWidth = getContainerWidth(arg.container, measured);
		}
	} else if (!isNumber(containerWidth)) {
		containerWidth = getContainerWidth(arg.container, measured);
	}
	if (!(containerWidth > 0)) containerWidth = readLayoutViewportWidth();
	return { width: containerWidth, layoutWidth: layoutWidth, info: measured };
}

/*移动端按容器宽度铺满；容器若是 flex/grid 父级里唯一的自适应子项，容器自身不会随父级变宽，
  用探测把父级可用宽度写回，保证视口缩小再放大时初始界面能恢复*/
function probeMobileHostWidth(arg, widget, containerWidth) {
	const containerEl = resolveContainerElement(arg.container);
	const host = containerEl && containerEl.parentNode;
	let hostStyle;
	let hostDisplay;
	let targetContent;
	let prevWidth;
	let prevMaxWidth;
	let probedContent;
	if (!containerEl || !host || host.nodeType !== 1 || !host.children || host.children.length !== 1) return containerWidth;
	hostStyle = window.getComputedStyle ? window.getComputedStyle(host, null) : null;
	hostDisplay = hostStyle ? hostStyle.display : "";
	if (hostDisplay !== "flex" && hostDisplay !== "inline-flex" && hostDisplay !== "grid" && hostDisplay !== "inline-grid") {
		return containerWidth;
	}
	targetContent = getContainerWidth(host) - elementHorizontalInsets(containerEl);
	if (!(targetContent > containerWidth)) return containerWidth;
	prevWidth = widget.style.width;
	prevMaxWidth = widget.style.maxWidth;
	widget.style.width = targetContent + "px";
	widget.style.maxWidth = "none";
	probedContent = getContainerWidth(containerEl);
	widget.style.width = prevWidth;
	widget.style.maxWidth = prevMaxWidth;
	return probedContent >= targetContent - 1 ? probedContent : containerWidth;
}

/*外部容器可能由组件内容撑出宽度（如 flex:0 0 auto / inline-block / fit-content）：
  从移动端切回 PC 时容器仍停在窄宽度，直接按它夹紧会把初始尺寸/编辑宽度缩住；
  按配置宽度或上次桌面外框宽度探测一次：容器能跟着撑开就采用撑开后的宽度，固定窄容器保持原宽度*/
function probeDesktopAutoWidth(instance, arg, widget, containerWidth) {
	const root = instance.dom && instance.dom.root;
	let targetOuter;
	let rootStyle;
	let widgetStyle;
	let prevRootWidth;
	let prevWidgetWidth;
	let prevWidgetMaxWidth;
	let probedWidth;
	if (!root || !widget) return containerWidth;
	targetOuter = isNumber(arg._spBaseWidth) && arg._spBaseWidth > 0 ? arg._spBaseWidth : 0;
	if (instance._spDesktopOuter > targetOuter) targetOuter = instance._spDesktopOuter;
	if (!(targetOuter > containerWidth)) return containerWidth;
	rootStyle = root.style;
	widgetStyle = widget.style;
	prevRootWidth = rootStyle.width;
	prevWidgetWidth = widgetStyle.width;
	prevWidgetMaxWidth = widgetStyle.maxWidth;
	/*移动端类名会把组件锁成 100%，探测前先临时放开，否则自适应容器撑不开*/
	rootStyle.width = targetOuter + "px";
	widgetStyle.width = targetOuter + "px";
	widgetStyle.maxWidth = "none";
	probedWidth = getContainerWidth(arg.container);
	if (probedWidth > containerWidth) containerWidth = probedWidth;
	if (probedWidth < targetOuter - 1) rootStyle.width = prevRootWidth;
	widgetStyle.width = prevWidgetWidth;
	widgetStyle.maxWidth = prevWidgetMaxWidth;
	return containerWidth;
}

/*移动端 widget 用 100% 宽度；若外部容器宽度由内容撑出，会形成百分比循环，
  这里给 widget 明确的像素宽度断开循环；切回 PC 后由 commitResponsiveLayout 恢复原样式*/
function syncMobileWidgetWidth(arg, widget, containerWidth, mobileLayout) {
	if (!widget) return;
	if (mobileLayout) {
		if (!arg._spMobileWidgetSaved) {
			arg._spMobileWidgetSaved = { width: widget.style.width, maxWidth: widget.style.maxWidth };
		}
		widget.style.width = containerWidth + "px";
		widget.style.maxWidth = "none";
	} else if (arg._spMobileWidgetSaved) {
		widget.style.width = containerWidth + "px";
		widget.style.maxWidth = "none";
	}
}

/*
 * 布局收尾：两条路径共用同一套同步动作。
 * scopeUnchanged=true 表示截图区尺寸没变（只有预览/特效栏随视口或语言变化），
 * 这时补一次工具条宽度、滑块与完成界面归属的同步。
 */
function finishResponsiveLayout(instance, effectsShown, scopeUnchanged) {
	const arg = instance.arg;
	const widget = instance.dom && instance.dom.root ? instance.dom.root.parentNode : false;
	syncEffectsHeight(arg);
	syncMobileMetrics(arg, widget, effectsShown);
	if (scopeUnchanged) {
		syncShearbarWidth(arg, effectsShown);
		instance.refreshZoomBar();
	}
	/*完成层在两条路径都要重排：尺寸变化路径里 resizeLayout 可能因未载入图片提前返回*/
	if (instance._completed) instance.layoutComplete();
	instance.positionPoint();
	syncAlbumLayout(instance);
	instance._updateAlbumScroll && instance._updateAlbumScroll();
}

/*特效栏宽度：auto 不写固定宽度，交给 CSS 由内容撑开；数字/百分比写像素变量。
  状态没变就不写 DOM：auto 分支紧接着测量宽度，避免写完再读触发强制同步布局*/
function syncEffectsWidth(arg, widget, visible) {
	if (!arg || !widget) return;
	const auto = arg.effectsWidth === "auto";
	const width = auto ? 0 : (arg._spEffectsWidth > 0 ? Math.round(arg._spEffectsWidth) : 0);
	const state = (visible ? "1" : "0") + "|" + (auto ? "auto" : width);
	if (arg._spEffectsWidthWidget === widget && arg._spEffectsWidthState === state) return;
	arg._spEffectsWidthWidget = widget;
	arg._spEffectsWidthState = state;
	/*特效栏关闭时截图区左侧没有相邻栏：加类名让四角统一圆角*/
	visible ? removeClass(widget, "shearphoto-effects-off") : addClass(widget, "shearphoto-effects-off");
	/*显隐切换会改截图区圆角，实际渲染尺寸缓存同步失效*/
	if (arg._spInstance) {
		arg._spInstance._scopeRenderedW = 0;
	}
	if (auto) {
		setMobileVar(widget, "--shearphoto-effects-width", null);
		addClass(widget, "shearphoto-effects-auto");
		return;
	}
	removeClass(widget, "shearphoto-effects-auto");
	setMobileVar(widget, "--shearphoto-effects-width", width > 0 ? width + "px" : null);
}

/*工具条列间距：从 CSS 实时读取，读不到按 0*/
function shearbarGap(bar) {
	let style;
	if (!isFunction(window.getComputedStyle)) return 0;
	style = window.getComputedStyle(bar, null);
	return style ? Math.max(0, safeParseFloat(style.columnGap) || 0) : 0;
}

/*工具条首行（左旋转 + 缩放条 + 右旋转）放不下时切换成三段式紧凑布局，避免右侧旋转按钮被单独挤到下一行；
   判据是量出来的按钮宽度，不按固定阈值猜：语言切换后按钮文字变长也能正确切换。移动端自带网格布局，不参与判定*/
function syncShearbarCompact(bar, width) {
	const widget = bar && isFunction(bar.closest) ? bar.closest(".shearphoto-widget") : null;
	let left;
	let zoom;
	let right;
	if (!bar || !isFunction(bar.querySelector)) return;
	removeClass(bar, "shearphoto-shearbar-compact");
	/*移动端工具条固定用断点网格排版，PC 紧凑类不参与，避免两套网格叠加*/
	if (widget && hasClass(widget, "shearphoto-mobile")) return;
	if (!(width > 0)) return;
	left = bar.querySelector(".shearphoto-leftrotate");
	zoom = bar.querySelector(".shearphoto-zoomgroup");
	right = bar.querySelector(".shearphoto-rightrotate");
	if (!left || !zoom || !right) return;
	/*先让浏览器按 flex 排一次：放得下时缩放条撑满剩余空间，三者相加正好等于工具条宽度；
	   放不下时右侧旋转已换行、缩放条独占一行，三者相加必然超过工具条宽度*/
	if (left.offsetWidth + zoom.offsetWidth + right.offsetWidth + shearbarGap(bar) * 2 > width) {
		addClass(bar, "shearphoto-shearbar-compact");
	}
}

/*工具条宽度 = 特效区宽 + 截图区宽；语言切换只改特效区宽度时也要同步，
   外层容器宽度一起更新，避免特效区和截图区因为总宽不够而换行到上下两行*/
function syncShearbarWidth(arg, effectsShown) {
	const bar = arg && arg.Shearbar;
	const instance = arg && arg._spInstance;
	const preview = instance && instance.preview;
	let scopeWidth;
	let previewShown;
	let primary;
	let root;
	let primaryWidth;
	let rootWidth;
	let effects;
	let width;
	let styleWidth;
	if (!bar) return;
	scopeWidth = safeParseFloat(arg.scopeWidth) || 0;
	/*特效区宽度直接复用本轮布局结果，不再读取 offsetWidth 触发强制同步布局*/
	effects = effectsShown ? arg._spEffectsWidth || 0 : 0;
	width = effects + scopeWidth;
	styleWidth = width + "px";
	if (bar.style.width !== styleWidth) bar.style.width = styleWidth;
	syncShearbarCompact(bar, width);
	/*同步截图区外层宽度：有预览时 = 截图区 + 预览区 + 间距；移动端根节点仍由 CSS 100% 接管*/
	if (!arg.scope) return;
	primary = arg.scope.parentNode;
	root = primary && primary.parentNode;
	if (!primary || !root) return;
	/*预览显示时外层宽度 = 截图区 + 预览区 + 间距*/
	previewShown = preview && preview.dom && preview.dom.style.display !== "none";
	primaryWidth = scopeWidth + (previewShown ? preview.domWidth + PREVIEW_MARGIN : 0);
	rootWidth = primaryWidth + effects;
	styleWidth = primaryWidth + "px";
	if (primary.style.width !== styleWidth) primary.style.width = styleWidth;
	styleWidth = rootWidth + "px";
	if (root.style.width !== styleWidth) root.style.width = styleWidth;
}

/*特效区高度始终等于截图区实际高度：值未变不写 DOM*/
function syncEffectsHeight(arg, scopeHeight) {
	const effects = arg && arg.Effects;
	if (!effects || !effects.style) return;
	const height = scopeHeight === undefined ? arg.scopeHeight : scopeHeight;
	const total = safeParseFloat(height);
	if (!Number.isFinite(total) || total <= 0) return;
	const value = Math.round(total) + "px";
	if (effects.style.height !== value) effects.style.height = value;
}

/*特效区最大宽度：挂载容器宽度的 20%，超出部分由 CSS 省略号截断*/
function effectsMaxWidth(containerWidth) {
	return Math.max(0, Math.round((safeParseFloat(containerWidth) || 0) * 0.2));
}

/*特效栏宽度收口：数字 / 百分比 / auto 量到的宽度都按容器宽度的 20% 截断*/
function clampEffectsWidth(width, containerWidth) {
	const max = effectsMaxWidth(containerWidth);
	width = Math.max(0, width);
	return max > 0 && width > max ? max : width;
}

/*读取 auto 模式下的实际占用宽度；offsetWidth 含边框与滚动条，避免移动端 flex 换行*/
function measureEffectsWidth(arg, effectsShown) {
	const effects = arg && arg.Effects;
	return effectsShown && effects ? effects.offsetWidth : 0;
}

/*读取元素左右外边距之和（px）：间隔由 CSS 决定，动态读取，不写死像素；读不到按 0*/
function elementGaps(element) {
	let style;
	let left;
	let right;
	if (!element || !isFunction(window.getComputedStyle)) return 0;
	style = window.getComputedStyle(element, null);
	if (!style) return 0;
	left = safeParseFloat(style.marginLeft) || 0;
	right = safeParseFloat(style.marginRight) || 0;
	return (left > 0 ? left : 0) + (right > 0 ? right : 0);
}

/*特效区、截图区、预览区之间的实际间隔：两侧栏都关闭时没有间隔可算，直接返回 0；
   返回总量和预览区自己的间隔，工具条占位直接复用，避免同一轮重复读样式*/
function pluginGaps(arg, previewDom, effectsShown, previewShown) {
	const gaps = { total: 0, preview: 0 };
	if (!effectsShown && !previewShown) return gaps;
	gaps.total += elementGaps(arg && arg.scope);
	if (effectsShown) gaps.total += elementGaps(arg.Effects);
	if (previewShown) {
		gaps.preview = elementGaps(previewDom);
		gaps.total += gaps.preview;
	}
	return gaps;
}

/*宽度/其它横向尺寸共用：数字为像素，百分比与 auto 都以挂载容器宽度为基准（auto 等价 100%）*/
function resolveScopeValue(value, containerWidth) {
	if (value === "auto") return containerWidth;
	return isString(value) ? containerWidth * safeParseFloat(value) / 100 : safeParseFloat(value);
}

/*截框高度规则（heightSetting 即 sh，widthSetting 即 sw，scopeWidth 为当前截框实际宽度）：
   1. sh 为百分比 / auto：直接取当前截框实际宽度的百分比（auto 等价 100%）；
   2. sh 与 sw 都是固定数值：按 sh / sw 的比例随当前截框宽度换算（等同把 sh 变回百分比）；
   3. sh 为固定数值、sw 为百分比 / auto：高度直接取 sh 的参数值，不做任何限制*/
function resolveScopeHeightValue(heightSetting, widthSetting, scopeWidth) {
	if (isNumber(heightSetting)) {
		if (isNumber(widthSetting)) return Math.max(1, Math.round(scopeWidth * heightSetting / widthSetting));
		return heightSetting;
	}
	if (heightSetting === "auto") return Math.max(1, Math.round(scopeWidth));
	return Math.max(1, Math.round(scopeWidth * safeParseFloat(heightSetting) / 100));
}

/*宽度收进有效范围：向下取整后不超过最大承载值；算不出正数时保底最小可操作宽度*/
function clampScopeValue(value, maxSize) {
	const size = Math.floor(Math.min(value, maxSize));
	return size > 0 ? size : MIN_SCOPE_WIDTH;
}

/*解析截框宽高：宽度参照容器宽度并收进 maxWidth，高度再按 sh / sw 规则参照最终截框宽度解析*/
function resolveScopeSize(widthSetting, heightSetting, containerWidth, maxWidth) {
	const width = clampScopeValue(resolveScopeValue(widthSetting, containerWidth), maxWidth);
	return { width: width, height: resolveScopeHeightValue(heightSetting, widthSetting, width) };
}

/*
 * 完成界面单张图的目标显示尺寸：长边对齐自己那一档的上限，短边按原图比例跟着缩。
 * 长宽比保持不变，图片不会变形；宽高都不会超过上限。
 * 这里只按上限算目标尺寸，不做缩放：超出显示尺度时由整组统一压缩，
 * 各档之间的大小关系必须整体保留（逐档单独压缩会把 2500 与 1200 都压成同一尺寸，比例感就没了）。
 */
function completeImageTargetSize(size, limit) {
	const w = size.w > 0 ? size.w : 0;
	const h = size.h > 0 ? size.h : 0;
	let ratio;
	let short;
	/*尺寸未知（后端没给也没加载完）：先不写尺寸，等加载完再排*/
	if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 };
	/*长边：优先用这一档的上限；不限档用原图长边*/
	const long = limit > 0 ? limit : Math.max(w, h);
	/*短边按原图比例跟着缩，长宽比不变；短边一定不超上限*/
	ratio = w >= h ? h / w : w / h;
	short = Math.max(1, Math.round(long * ratio));
	return w >= h ? { w: long, h: short } : { w: short, h: long };
}

/*
 * 完成界面单轮排布：按缩放系数把图从左到右贪心换行（与 CSS 的 flex-wrap 一致）。
 * 返回每张显示宽高、总内容宽高。
 */
function completeImageRows(sizes, scale, areaW, gap) {
	const items = [];
	let rowW = 0;
	let rowH = 0;
	let totalH = 0;
	let maxW = 0;
	let i;
	let w;
	let h;
	for (i = 0; i < sizes.length; i++) {
		w = Math.max(1, Math.round(sizes[i].w * scale));
		h = Math.max(1, Math.round(sizes[i].h * scale));
		if (rowW > 0 && rowW + gap + w > areaW) {
			totalH += rowH + gap;
			if (rowW > maxW) maxW = rowW;
			rowW = 0;
			rowH = 0;
		}
		rowW += (rowW > 0 ? gap : 0) + w;
		if (h > rowH) rowH = h;
		items.push({ w: w, h: h });
	}
	totalH += rowH;
	if (rowW > maxW) maxW = rowW;
	return { items: items, w: maxW, h: totalH };
}

/*
 * 完成界面最小显示尺寸：宽或高小于下限时抬到下限，两边一起抬（保持长宽比不变）。
 * 只抬小的档位：上限大的图本来就够大，不受影响。
 */
function raiseCompleteImageMinSize(items, minSize) {
	let long;
	let short;
	let scale;
	let i;
	for (i = 0; i < items.length; i++) {
		long = Math.max(items[i].w, items[i].h);
		short = Math.min(items[i].w, items[i].h);
		if (long <= 0 || short <= 0) continue;
		if (short >= minSize) continue;
		/*短边太小：按比例整体放大到短边达标，长宽比保持不变*/
		scale = minSize / short;
		items[i] = {
			w: Math.max(1, Math.round(items[i].w * scale)),
			h: Math.max(1, Math.round(items[i].h * scale))
		};
	}
}

/*
 * 完成界面档位保序：按上限从大到小排（上限相同则保持同尺寸），
 * 显示尺寸必须严格递减——用户乱设上限时（如 25000 与 100），整组压缩后两档可能压成同一像素，
 * 这里把小的档位按比例拉开，保证用户肉眼能看出这几张图的大小关系。
 */
function keepCompleteImageOrder(items, limits, sizes, minSize) {
	const order = [];
	let p;
	let c;
	let lp;
	let lc;
	let pLong;
	let cLong;
	let nl;
	let factor;
	let i;
	for (i = 0; i < items.length; i++) order.push(i);
	order.sort(function(a, b) {
		const la = limits[a] > 0 ? limits[a] : Math.max(sizes[a].w, sizes[a].h);
		const lb = limits[b] > 0 ? limits[b] : Math.max(sizes[b].w, sizes[b].h);
		return lb - la;
	});
	for (i = 1; i < order.length; i++) {
		p = order[i - 1];
		c = order[i];
		lp = limits[p] > 0 ? limits[p] : Math.max(sizes[p].w, sizes[p].h);
		lc = limits[c] > 0 ? limits[c] : Math.max(sizes[c].w, sizes[c].h);
		/*上限相同：这两档本来就该一样大，不强行区分*/
		if (lc >= lp) continue;
		pLong = Math.max(items[p].w, items[p].h);
		cLong = Math.max(items[c].w, items[c].h);
		/*下限优先：拉开后不能低于最小显示尺寸，否则保持原样（宁可两档一样大也要看得见）*/
		nl = pLong - 1;
		if (cLong >= pLong && nl >= minSize) {
			/*小的那档压到大的那档之下：长边至少差 1px，短边按比例跟着缩*/
			factor = nl / cLong;
			items[c].w = Math.max(1, Math.round(items[c].w * factor));
			items[c].h = Math.max(1, Math.round(items[c].h * factor));
		}
	}
}

/*
 * 完成界面整组缩放：所有图共用一个缩放系数，二分求「排得下」的最大系数（上限 1，不放大）。
 * 宽是硬约束：单张图超过可用宽就按可用宽缩；总高超可用高时整体缩小，图多时按可用宽换行。
 * 缩到极小仍排不下时按可用宽硬缩，超高部分由列表纵向滚动承接。
 */
function fitCompleteImages(sizes, areaW, areaH, gap) {
	const fits = function(rows) {
		return rows.w <= areaW && rows.h <= areaH;
	};
	let lo = 0;
	let hi = 1;
	let mid;
	let rows;
	let best = 0;
	let bestRows = false;
	let maxW = 0;
	let i;
	if (!sizes.length || !(areaW > 0)) return { scale: 1, items: [], h: 0, scroll: false };
	rows = completeImageRows(sizes, 1, areaW, gap);
	if (fits(rows)) return { scale: 1, items: rows.items, h: rows.h, scroll: false };
	/*二分时留住最后一次成功的那轮排布，收尾不再重算一遍*/
	for (i = 0; i < 12; i++) {
		mid = (lo + hi) / 2;
		rows = completeImageRows(sizes, mid, areaW, gap);
		if (fits(rows)) {
			best = mid;
			bestRows = rows;
			lo = mid;
		} else {
			hi = mid;
		}
	}
	if (!bestRows) {
		/*缩到接近 0 也放不下：按可用宽硬约束缩，宁可纵向溢出也不让横向越界*/
		for (i = 0; i < sizes.length; i++) {
			if (sizes[i].w > maxW) maxW = sizes[i].w;
		}
		best = maxW > 0 ? areaW / maxW : 0;
		bestRows = completeImageRows(sizes, best, areaW, gap);
	}
	return { scale: best, items: bestRows.items, h: bestRows.h, scroll: bestRows.h > areaH };
}

/*完成界面单张图的原始尺寸：优先用后端返回的 ImgWidth / ImgHeight*/
function completeImageSize(item) {
	return {
		w: Math.max(0, safeParseFloat(item && item.ImgWidth) || 0),
		h: Math.max(0, safeParseFloat(item && item.ImgHeight) || 0)
	};
}

/*后端没给尺寸时，等图片加载完补上自然尺寸再重排一次*/
function bindCompleteImageSize(instance, node, entry) {
	on(node, "load", function() {
		const width = node.naturalWidth || node.width,
			height = node.naturalHeight || node.height;
		if (!(width > 0) || !(height > 0)) return;
		entry.w = width;
		entry.h = height;
		if (instance && instance._completed) layoutCompleteImages(instance);
	}, { once: true });
}

/*
 * 完成界面图片排版：
 * 1) 每张图按 saveImgDimension 里自己那一档的上限定目标尺寸（长边对齐上限，短边按比例，比例不变）；
 * 2) 目标长边再压进「显示尺度」内：上限设得离谱时（如 25000）不至于把界面撑破，
 *    但各档之间的大小关系仍然保留，用户能看出这几张图是不同尺寸的；
 * 3) 整组图共用一个缩放系数，二分求「排得下」的最大系数：宽是硬约束，
 *    高度超出就整体缩小，图多时按可用宽换行排布；
 * 4) 排完仍超高则由列表纵向滚动承接，界面不会走位。
 */
function layoutCompleteImages(instance) {
	const arg = instance.arg;
	const complete = instance._completeNode;
	const list = instance._completeList;
	const card = instance._completeCard;
	const sizes = instance._completeSizes;
	const imgs = instance._completeImgs;
	const limits = arg && isArray(arg.saveImgDimension) ? arg.saveImgDimension : [];
	const lang = instance._lang || currentLang;
	let completeW;
	let completeH;
	let compact;
	let cardH;
	let cardW;
	let reserve;
	let listW;
	let listH;
	let areaW;
	let areaH;
	let cardLeft;
	let cardTop;
	let prev;
	let same;
	let style;
	let limit;
	let items;
	let fit;
	let maxLong;
	let factor;
	let long;
	let i;
	if (!arg || !complete || !list || !card || !imgs || !isArray(sizes) || !sizes.length) return;
	completeW = complete.clientWidth;
	completeH = complete.clientHeight;
	if (!(completeW > 0) || !(completeH > 0)) return;
	/*矮容器换成紧凑卡片：卡片内边距与按钮高度收紧，给图片区多留一些高度*/
	compact = completeH < COMPLETE_COMPACT_H;
	if (compact !== !!instance._completeCompact) {
		instance._completeCompact = compact;
		compact ? addClass(complete, "shearphoto-complete-compact") : removeClass(complete, "shearphoto-complete-compact");
	}
	/*卡片尺寸随宽度、语言、紧凑样式变化：三者都没变就复用上一次测量值*/
	if (instance._completeCardW !== completeW || instance._completeCardLang !== lang || instance._completeCardCompact !== compact) {
		instance._completeCardW = completeW;
		instance._completeCardLang = lang;
		instance._completeCardCompact = compact;
		instance._completeCardH = card.offsetHeight || 0;
		instance._completeCardWidth = card.offsetWidth || 0;
	}
	cardH = instance._completeCardH || 0;
	cardW = instance._completeCardWidth || Math.min(280, Math.max(0, completeW - COMPLETE_CARD_RIGHT));
	/*卡片底距 + 与图片区间距预留给卡片，图片不会压到卡片。
	  卡片是操作入口必须完整可见，所以这块空间先给卡片；
	  剩下的高度才给图片区，面板太矮时图片区变窄并纵向滚动，而不是把卡片挤掉*/
	reserve = Math.min(cardH + COMPLETE_CARD_BOTTOM + COMPLETE_CARD_GAP, Math.max(0, completeH - COMPLETE_TOP));
	/*列表内边距留给图片外发光：可用区要扣掉这圈阴影，图片才不会被压住或裁掉。
	  面板比卡片还矮时图片区让位为 0：卡片放不下属于面板本身过矮，
	  但图片区留 1px 仍会被卡片压住，所以这里不给图片留位置*/
	listW = Math.max(1, completeW - COMPLETE_INSET * 2);
	listH = completeH - COMPLETE_TOP - reserve > 0 ? completeH - COMPLETE_TOP - reserve : 0;
	areaW = Math.max(1, listW - COMPLETE_SHADOW * 2);
	/*图片区高度为 0（面板比卡片还矮）时可用高也给 0，缩放系数按最小值处理，图片不占位置*/
	areaH = listH > COMPLETE_SHADOW * 2 ? listH - COMPLETE_SHADOW * 2 : 0;
	/*每张图按自己那档上限定目标尺寸：长边对齐上限，短边按比例；宽高都不超上限，长宽比不变*/
	items = [];
	for (i = 0; i < sizes.length; i++) {
		limit = i < limits.length ? limits[i] : 0;
		items.push(completeImageTargetSize(sizes[i], limit));
	}
	/*目标长边超出显示尺度时整组统一压缩：所有档位乘同一个系数，档位之间的大小关系因此保留。
	  逐档单独压缩会把 2500 与 1200 都压成同一尺寸，比例感全丢*/
	maxLong = 0;
	for (i = 0; i < items.length; i++) {
		long = Math.max(items[i].w, items[i].h);
		if (long > maxLong) maxLong = long;
	}
	if (maxLong > COMPLETE_MAX_SIZE) {
		factor = COMPLETE_MAX_SIZE / maxLong;
		for (i = 0; i < items.length; i++) {
			items[i] = {
				w: Math.max(1, Math.round(items[i].w * factor)),
				h: Math.max(1, Math.round(items[i].h * factor))
			};
		}
	}
	/*整组共用一个缩放系数：二分求排得下的最大系数，档位间的大小关系按同一比例缩放*/
	fit = fitCompleteImages(items, areaW, areaH, COMPLETE_GAP);
	/*缩放系数为 0（可用区退化到 0）时退回目标尺寸，至少保证每张图有可见尺寸*/
	items = fit.items.length ? fit.items : items;
	/*最小显示尺寸：太小的图宽高抬到下限，太小时不再顾及比例感，保证每张都看得见*/
	raiseCompleteImageMinSize(items, COMPLETE_MIN_SIZE);
	/*档位保序：整组压缩后大小档可能压成同一像素，按上限顺序把小的档位拉开*/
	keepCompleteImageOrder(items, limits, sizes, COMPLETE_MIN_SIZE);
	/*签名一样就不写 DOM：视口拖动时每帧都会走到这里*/
	prev = instance._completeKey;
	same = !!prev && prev.w === completeW && prev.h === completeH && prev.cardH === cardH &&
		prev.cardW === cardW && prev.areaW === areaW && prev.areaH === areaH &&
		prev.limits === limits.join(",") && prev.items.length === items.length;
	if (same) {
		for (i = 0; i < items.length; i++) {
			if (prev.items[i][0] !== items[i].w || prev.items[i][1] !== items[i].h) {
				same = false;
				break;
			}
		}
	}
	if (same) return;
	instance._completeKey = { w: completeW, h: completeH, cardH: cardH, cardW: cardW, areaW: areaW, areaH: areaH, limits: limits.join(","), items: items.map(function(item) { return [item.w, item.h]; }) };
	for (i = 0; i < imgs.length && i < items.length; i++) {
		/*尺寸还没拿到（后端没给且未加载完）：先不写尺寸，等加载完再排*/
		if (!(items[i].w > 0) || !(items[i].h > 0)) continue;
		style = imgs[i].style;
		if (style.width !== items[i].w + "px") style.width = items[i].w + "px";
		if (style.height !== items[i].h + "px") style.height = items[i].h + "px";
	}
	style = list.style;
	if (style.width !== listW + "px") style.width = listW + "px";
	if (style.height !== listH + "px") style.height = listH + "px";
	/*排完仍放不下：纵向由列表滚动承接，横向永不滚动（宽度已由缩放系数保证不越界）*/
	style.overflowY = fit.scroll ? "auto" : "hidden";
	style.overflowX = "hidden";
	/*完成卡片贴在图片内容底边的右侧：以图片实际内容高度定位，不以完成层底边为准。
	  图片区高度是为卡片预留的（含图片没占满的余量），按它定位卡片会飘在图片下面很远，
	  看着像贴着完成层底部；按实际内容底边定位，卡片紧跟图片排布。
	  内容比图片区还高（纵向滚动）时用图片区底边，卡片仍在区外不压图*/
	cardTop = COMPLETE_TOP + (fit.h > areaH ? listH : fit.h) + COMPLETE_CARD_GAP;
	if (cardTop + cardH > completeH - COMPLETE_INSET) {
		/*面板装不下：卡片上移到图片区底边之上仍不压图的位置*/
		cardTop = Math.max(COMPLETE_TOP, completeH - cardH - COMPLETE_INSET);
	}
	/*右侧按 COMPLETE_CARD_RIGHT 留白，与图片区的内缩边距分开：
	  面板太窄时卡片贴右边缘也不越界*/
	cardLeft = Math.max(0, completeW - COMPLETE_CARD_RIGHT - cardW);
	if (card.style.left !== Math.round(cardLeft) + "px") card.style.left = Math.round(cardLeft) + "px";
	if (card.style.top !== Math.round(cardTop) + "px") card.style.top = Math.round(cardTop) + "px";
	if (card.style.right !== "auto") card.style.right = "auto";
	if (card.style.bottom !== "auto") card.style.bottom = "auto";
}

/*移动端参数为 "auto"（兼容旧写法 null 与未设置）时跟随全局配置*/
function followsGlobal(value) {
	return value === "auto" || value == null;
}

/*入口按钮配置：兼容 true/false、纯文案字符串和 { show, text }，统一返回 { show, text }。
  文案与显隐放在同一个参数里，不另外新增一堆文字参数*/
function normalizeEntryConfig(value, defaultText) {
	const config = { show: true, text: defaultText };
	if (isString(value)) {
		config.text = value;
	} else if (isObject(value)) {
		config.show = value.show !== false;
		if (isString(value.text)) config.text = value.text;
	} else {
		config.show = value !== false;
	}
	return config;
}

/*相册配置：数组直接作为图片列表；也支持 { list, text, title, show }
  把弹窗标题、按钮文案、显隐和相册数据都放在 album 一个参数里*/
function normalizeAlbumConfig(value, defaultText, defaultTitle) {
	const config = { show: true, text: defaultText, title: defaultTitle, list: [] };
	if (isArray(value)) {
		config.list = value;
	} else if (isObject(value)) {
		config.show = value.show !== false;
		if (isString(value.text)) config.text = value.text;
		if (isString(value.title)) config.title = value.title;
		if (isArray(value.list)) config.list = value.list;
	}
	return config;
}

/*相册列表转 li 结构；同时把点击时要用的原始配置按顺序收进 albumItems*/
function buildAlbumMarkup(album, albumItems) {
	let html = "",
		i, item, src, url;
	for (i = 0; i < album.length; i++) {
		item = album[i];
		if (!item) continue;
		/*src / url 原样使用：只去首尾空白，不拼任何前缀*/
		src = albumAddress(item, "src");
		url = albumAddress(item, "url") || src;
		if (!src) continue;
		html += '<li><img data-src="' + escapeAttribute(src) + '" serveUrl="' + escapeAttribute(url) + '" loading="lazy" decoding="async" alt="" /></li>';
		/*记下原始配置：url 是函数 / thenable 时，点击再按需解析出真图地址*/
		albumItems.push(item);
	}
	return html;
}

/*相册项点击：字符串直接载入；url 是函数 / thenable 时按需解析后再载入*/
function bindAlbumItem(this_, li, item) {
	const target = item && item.url;
	on(li, "click", function() {
		let serveUrl, pending;
		this_.dom.photoalbum.style.display = "none";
		/*url 是函数 / thenable：用到哪张才去取哪张的地址，解析完成再载入*/
		if (isFunction(target) || (target && isFunction(target.then))) {
			if (li._spAlbumBusy) return;
			li._spAlbumBusy = true;
			const fail = function() {
				li._spAlbumBusy = false;
				tipWithLang(this_, "error.album.load", { duration: 2000 });
				this_.emitError("load", "ALBUM_LOAD_FAILED", t("error.album.load"), "");
			};
			const ok = function(url) {
				if (!isString(url) || url === "") {
					fail();
					return;
				}
				li._spAlbumBusy = false;
				this_.run(url);
			};
			tipWithLang(this_, "tip.albumLoading", { duration: 2000, speed: 1, color: TIP_COLORS.wait });
			try {
				pending = isFunction(target) ? target() : target;
			} catch (error) {
				fail();
				return;
			}
			if (pending && isFunction(pending.then)) pending.then(ok, fail);
			else ok(pending);
			return;
		}
		serveUrl = li.getElementsByTagName("img")[0].getAttribute("serveUrl");
		this_.HTML5.ImagesType = this_.getImageType(serveUrl);
		/*base64 相册图由 run 统一转 Blob*/
		this_.run(serveUrl);
	});
}

/*把相册项按顺序绑到对应的 li；初始化与运行时导入共用*/
function bindAlbumItems(this_) {
	const lis = this_.dom.albumList.getElementsByTagName("li");
	const items = this_.arg.album;
	let i;
	for (i = 0; i < lis.length; i++) bindAlbumItem(this_, lis[i], items[i]);
}

/*相册缩略图懒加载：打开相册或运行时导入后，把 data-src 赋给 src*/
function loadAlbumThumbs(instance) {
	const imgs = instance.dom.photoalbum.getElementsByTagName("img");
	let i;
	let src;
	for (i = 0; i < imgs.length; i++) {
		if (imgs[i].getAttribute("src")) continue;
		src = imgs[i].getAttribute("data-src");
		if (src) imgs[i].src = src;
	}
}

/*相册打开中：补缩略图并重算布局与滚动条；关闭状态直接跳过*/
function refreshAlbumView(instance) {
	if (instance.dom.photoalbum.style.display === "none") return;
	loadAlbumThumbs(instance);
	syncAlbumLayout(instance);
	instance._updateAlbumScroll();
}

/*相册为空或显式关闭时隐藏入口，并按剩余入口重算面板高度*/
function syncAlbumEntry(instance) {
	const arg = instance.arg;
	const selectBox = instance.dom.SelectBox;
	const entries = selectBox.querySelectorAll(".shearphoto-selectimage,.shearphoto-photoloading,.shearphoto-camerasimage");
	let count = 0;
	let i;
	let k;
	instance.dom.PhotoLoading.style.display = arg.album.length && arg.albumShow ? "" : "none";
	for (i = 0; i < entries.length; i++) {
		if (entries[i].style.display !== "none") count++;
	}
	for (k = 0; k <= entries.length; k++) removeClass(selectBox, `shearphoto-select-count-${k}`);
	addClass(selectBox, `shearphoto-select-count-${count}`);
	selectBox.style.display = count ? "" : "none";
}

/*当前断点是否允许拉伸截框：移动端优先 mobileIsStretchCrop，"auto" 时跟随 isStretchCrop*/
function resolveStretchCrop(arg) {
	if (arg && arg.mobileUI && !followsGlobal(arg.mobileIsStretchCrop)) {
		return arg.mobileIsStretchCrop !== false;
	}
	return !arg || arg.isStretchCrop !== false;
}

/*按当前断点同步 shearphoto-no-resize 类，控制 8 个拉伸手柄显隐*/
function syncResizeHandleState(instance) {
	const arg = instance && instance.arg,
		form = arg && arg.form,
		box = form && form.parentNode;
	if (!box || !isString(box.className)) return;
	if (resolveStretchCrop(arg)) removeClass(box, "shearphoto-no-resize");
	else addClass(box, "shearphoto-no-resize");
}

/*按当前断点同步预览容器的圆形类名，跨断点时预览形状跟着切换*/
function syncPreviewRoundState(instance) {
	const arg = instance && instance.arg,
		dom = instance && instance.preview && instance.preview.dom;
	if (!arg || !dom || !isString(dom.className)) return;
	dom.className = withRoundClass("shearphoto-preview", CropBox.previewRound(arg));
}

/*按当前断点同步 shearphoto-crop-round 类：截框变圆/椭圆，四角手柄隐藏，svg 形状跟着重算*/
function syncRoundCropState(instance) {
	const arg = instance && instance.arg,
		form = arg && arg.form,
		box = form && form.parentNode;
	if (!box || !isString(box.className)) return;
	if (CropBox.round(arg)) addClass(box, "shearphoto-crop-round");
	else removeClass(box, "shearphoto-crop-round");
	syncCropMaskGeometry(instance);
}

/*只给比例、不给宽高时推导截框尺寸：沿用给定宽度，高度按比例换算；
  先夹进编辑区，再保证不小于最小边，最后再夹一次（放大会重新越界）*/
function fitRatioCropSize(ratio, width, boxW, boxH, minSide) {
	let w = width > 0 ? width : 130;
	let h = Math.round(w / ratio);
	if (h > boxH) {
		h = boxH;
		w = Math.round(h * ratio);
	}
	if (w > boxW) {
		w = boxW;
		h = Math.round(w / ratio);
	}
	if (w < minSide) {
		w = minSide;
		h = Math.round(w / ratio);
	}
	if (h < minSide) {
		h = minSide;
		w = Math.round(h * ratio);
	}
	if (w > boxW) {
		w = boxW;
		h = Math.round(w / ratio);
	}
	if (h > boxH) {
		h = boxH;
		w = Math.round(h * ratio);
	}
	return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
}

/*把截框尺寸限制在图片和编辑区内，并尽量保持当前比例*/
function clampCropSize(w, h, boxW, boxH, imgW, imgH, ratio, min) {
	let maxW, maxH;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	maxW = Math.min(boxW, imgW);
	maxH = Math.min(boxH, imgH);
	if (!(maxW > 0) || !(maxH > 0)) return false;
	w = Math.max(1, safeParseFloat(w) || 1);
	h = Math.max(1, safeParseFloat(h) || 1);
	ratio = safeParseFloat(ratio) || 0;
	if (w > maxW) {
		w = maxW;
		h = ratio > 0 ? w / ratio : Math.min(h, maxH);
	}
	if (h > maxH) {
		h = maxH;
		w = ratio > 0 ? h * ratio : Math.min(w, maxW);
	}
	if (min > 0 && (w < min || h < min)) {
		if (w < min) {
			w = Math.min(min, maxW);
			h = ratio > 0 ? w / ratio : Math.max(h, Math.min(min, maxH));
		}
		if (h < min) {
			h = Math.min(min, maxH);
			w = ratio > 0 ? h * ratio : Math.max(w, Math.min(min, maxW));
		}
	}
	w = Math.max(1, Math.round(w));
	h = Math.max(1, Math.round(h));
	/*四舍五入后再次限制，避免超出图片或编辑区*/
	if (w > maxW) {
		w = Math.max(1, Math.floor(maxW));
		h = ratio > 0 ? Math.max(1, Math.round(w / ratio)) : Math.min(h, Math.floor(maxH));
	}
	if (h > maxH) {
		h = Math.max(1, Math.floor(maxH));
		w = ratio > 0 ? Math.max(1, Math.round(h * ratio)) : Math.min(w, Math.floor(maxW));
	}
	return [w, h];
}

/*极小视口下截框可能被压到 0，恢复到较大视口时按初始比例还原*/
function getCropRestoreSize(arg, currentW, currentH, boxW, boxH, imgW, imgH, min) {
	let ratio, preset;
	if (currentW >= min && currentH >= min) return false;
	if (!(boxW > 0) || !(boxH > 0) || !(imgW > 0) || !(imgH > 0)) return false;
	/*图片或编辑区本身就小于最小截框时没有可恢复空间*/
	if (Math.min(boxW, imgW) < min || Math.min(boxH, imgH) < min) return false;
	ratio = arg && arg.proportional ? safeParseFloat(arg.proportional[0]) || 0 : 0;
	/*百分比预设按当前截图区宽度重新换算，恢复后不会回到旧视口的固定像素*/
	preset = resolveCropPreset(arg.proportional, boxW, ratio);
	return clampCropSize(preset[0], preset[1], boxW, boxH, imgW, imgH, ratio, min);
}



/*插件默认参数：只放可选参数；container 必填，不在这里兜底；uploadUrl 保存时必填*/
/*依赖地址：文件名只从 PLUGIN_FILES 取，固定以 CORE_BASE（shearphoto.js 所在目录）为参照解析 pluginUrl；
  pluginUrl 变化时才重新解析目录并清空完整地址缓存，同一文件第二次直接复用，不再重复拼接*/
let pluginUrlCacheKey = null;
let pluginUrlCacheBase = "";
let pluginUrlCacheFiles = Object.create(null);
function pluginUrlOf(file) {
	const pluginUrl = shearphoto.pluginUrl;
	if (pluginUrl !== pluginUrlCacheKey) {
		pluginUrlCacheKey = pluginUrl;
		pluginUrlCacheFiles = Object.create(null);
		const dir = pluginUrl.charAt(pluginUrl.length - 1) === "/" ? pluginUrl : pluginUrl + "/";
		pluginUrlCacheBase = new URL(dir, CORE_BASE).href;
	}
	return pluginUrlCacheFiles[file] || (pluginUrlCacheFiles[file] = pluginUrlCacheBase + file + PLUGIN_VERSION_QUERY);
}

const shearphotodefaults = {
	/*是否允许拖动 8 个手柄拉伸截框；false 时隐藏手柄，只保留整体拖动*/
	isStretchCrop: true,
	/*移动端是否允许拉伸截框；默认 false 禁止拉伸，显式 true 开启，"auto" 跟随全局 isStretchCrop*/
	mobileIsStretchCrop: false,
	/*移动端是否启用双指缩放截框；默认开启*/
	mobilePinch: true,
	/*截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，比例非 1:1 时为椭圆*/
	roundCrop: false,
	/*移动端截框是否圆形；默认 "auto" 跟随 roundCrop，显式 true/false 时移动端优先*/
	mobileRoundCrop: "auto",
	/*外部接口操作时是否显示顶部 tip 提示；默认 false*/
	loadTip: false,
	traverse: true,
	translate3d: false,
	/*移动端自适应：默认开启，按容器宽度收缩编辑区；forceDevice 可强制布局*/
	mobile: true,
	mobileBreakpoint: 760,
	/*强制设备：auto 按视口宽度自动判断；mobile 强制手机端布局；pc 强制 PC 布局*/
	forceDevice: "auto",
	/*移动端编辑区宽度；与 scopeWidth 完全同一套逻辑，默认 100%，只影响移动端*/
	mobileScopeWidth: "100%",
	/*移动端编辑区高度；与 scopeHeight 同一套逻辑（sh / sw 规则），默认 100%，只影响移动端*/
	mobileScopeHeight: "100%",
	/*移动端专用预览：默认 false 关闭移动端预览；"auto" 跟随全局 preview；数字 / 百分比 / 数组规则与 preview 一致*/
	mobilePreview: false,
	saveImgQuality: 0.95,
	selectImgSize: 50,
	/*保存输出格式："auto" 跟随源格式；"jpg"/"png" 全部强制；也支持 {gif:"jpg", "*":"png"} 按源格式映射，"*" 表示其它未列出的格式*/
	saveImgType: "auto",
	/*允许导入的图片扩展名数组，如 ["jpg","png","heic"]；默认包含全部已支持类型，false 表示不做扩展名限制*/
	imageTypes: DEFAULT_UP_TYPES.slice(),
	/*排除的图片类型，从 imageTypes 中移除；如 ["gif"] 表示即使支持 GIF 也不允许导入*/
	excludeImageTypes: false,
	/*特效栏宽度：auto 由内容自动撑开，数字为像素，百分比以挂载容器宽度为基准；默认 auto*/
	effectsWidth: "auto",
	/*是否启用截图左侧特效栏（PC）；false 时移除特效栏，仍可通过外部 API 调用特效*/
	isEffects: true,
	/*移动端是否启用截图左侧特效栏：auto 跟随 isEffects，false 关闭，true 启用；默认 auto*/
	mobileIsEffects: "auto",
	/*是否显示“选择照片”入口，默认开启*/
	selectImage: true,
	/*是否显示“拍摄照片”入口，默认开启；页面内摄像头需要 HTTPS 或 localhost*/
	camera: true,
	/*初始化时移除底部工具栏的“重新选择”“保存截图”节点，由外部界面接管操作*/
	hideSaveAndAgain: false,
	/*初始化时移除底部工具栏的左右旋转和缩放条节点，适合只保留外部缩放/旋转控制*/
	hideRotateAndZoom: false,
	/*载入前压缩大图：[最大边, 质量]；默认 [1200, 0.9]*/
	loadImgZip: [1200, 0.9],
	/*最大档基准：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸*/
	baseTier: "output",
	/*保存静态图时特效与基准档裁剪顺序：crop-first（默认）=先裁基准档再加特效；effect-first=整张原图先加特效再裁基准档*/
	effectCropOrder: EFFECT_CROP_ORDER_CROP_FIRST,
	preview: [150],
	/*预览是否圆形显示；比例 1:1 时为正圆，其它比例显示为椭圆*/
	previewRound: false,
	/*移动端预览是否圆形；默认 "auto" 跟随 previewRound，显式 true/false 时移动端优先*/
	mobilePreviewRound: "auto",
	/*scopeWidth（sw）：默认 500，数字为像素；百分比与 auto 以挂载容器宽度为基准（auto 等价 100%）
	  scopeHeight（sh）：默认 500；百分比/auto 取当前截框实际宽度的百分比；sh 与 sw 都是固定数值时按 sh/sw 比例随宽度换算；
	  sh 固定数值而 sw 为百分比/auto 时高度直接取 sh 参数值，不做上限限制*/
	scopeWidth: DEFAULT_SCOPE_WIDTH,
	scopeHeight: 500,
	/*[宽高比, 截框初始宽, 截框初始高]；比例不为 0 时高度按宽度自动换算，第三项高度无效*/
	proportional: DEFAULT_PROPORTIONAL.slice(0),
	min: 50,
	/*工作图最大尺寸：数字为最长边上限；"auto" 跟随截图区宽高*/
	max: "auto",
	backgroundColor: "#000",
	backgroundOpacity: 0.7,
	Border: 0,
	BorderStyle: "solid",
	BorderColor: "#09F",
	/*相册数据；默认空值 false，需要时传入 [{src, url}] 或 { list, text, title, show }*/
	album: false,
	/*脱离后端：true 时截图只生成本地 Blob 地址，不发送 uploadUrl*/
	localSave: false,
	/*后端截图提交地址；localSave 为 false 时必填，不做自动拼接*/
	uploadUrl: "",
	/*模块依赖目录：PLUGIN_FILES 里的插件包 / Worker 与 lang/ 全部直接拼在它后面；相对路径固定以 shearphoto.js 所在目录为参照（默认同级 shearphoto-plugin/），也可写根路径或 http(s):// 地址*/
	pluginUrl: "shearphoto-plugin",
	/*是否在第一次 init 时把内置样式注入 <style>；页面已自行引入样式时可传 false 关闭*/
	injectCss: true,
	/*额外提交参数；默认空值 false，需要时再设置对象*/
	extraParams: false,
	/*提交后端前的钩子：可修改提交参数，返回 false 取消本次提交*/
	beforeSubmit: false,
	/*载入图片并在截图区显示后的钩子：只做通知，返回 false 中止本次加载并回到初始界面*/
	afterLoad: false,
	/*截图框变化钩子：拖动、拉伸、缩放、旋转、布局变化时触发 (crop, image)*/
	cropChange: false,
	/*载入或保存失败时的钩子：收到 { type, code, message, detail }*/
	fail: false,
	/*截图完成回调：等价于 photo.complete = fn，也可以直接在 init 里传*/
	complete: false,
	/*插件加载完毕回调：等价于 photo.on("ready", fn)，在 init 返回前触发一次*/
	ready: false,
	/*界面语言：默认空（中文）；语言是全局的，多实例不同 lang 时后设置者生效*/
	lang: ""
};

/*特效点击上下文：节点 → { instance, html5, effectName }，监听器为模块级共享函数，不按节点创建闭包*/
const EFFECT_NODES = new WeakMap();

function handleEffectClick(this_, HTML5, StrEvent, effectNode) {
	if (HTML5.lock) return;
	if (this_._saving) {
		this_.pointhandle(1500, 1, instanceT(this_, "tip.saving"), 1, TIP_COLORS.wait, "#fff");
		return;
	}
	if (HTML5.Aclick === effectNode) {
		this_.pointhandle(1500, 1, instanceT(this_, "effect.applied", { effect: instanceEffectName(this_, StrEvent) }), 3, TIP_COLORS.success, "#fff");
		return;
	}
	/*特效失败时恢复上一个高亮项，保证同一个效果可以再次点击重试*/
	const ctx = effectRollbackCtx(this_, effectNode);
	setEffectBusy(this_, true);
	moveEffectHighlight(HTML5, effectNode);
	/*记录当前特效名，保存时据此重新应用（顺序由 effectCropOrder 控制）*/
	HTML5._effectName = isOriginalEffect(StrEvent) ? "" : StrEvent;

	/*GIF 特效：预览、缓存与令牌都在 GIF 引擎里，这里只负责换图与提示*/
	if (this_._gifSource || this_._gifRemoteUrl) {
		applyGifEffectPipeline(this_, StrEvent, { ctx: ctx, flag: 1 });
		return;
	}

	/*普通特效：缓存、Worker/psLib 调度与结果落地走统一管线*/
	applyEffectPipeline(this_, StrEvent, { ctx: ctx, quality: 0.9, flag: 1 });
}

function onEffectClick(event) {
	const effectNode = event.currentTarget,
		data = EFFECT_NODES.get(effectNode);
	if (!data) return;
	handleEffectClick(data.instance, data.html5, data.effectName, effectNode);
}

/*HTML5 变换读写方法：按是否支持 CSS transform 共享两套函数，不再每个实例新建 4 个闭包*/
const HTML5_TRANSFORM_METHODS = {
	getLT: function(dom) {
		const domstyleTransform = this.Reg.exec(dom.style[this._transform]);
		return domstyleTransform ? domstyleTransform[1].split(",", 2) : [0, 0];
	},
	/*值没变时跳过 CSSOM 写入：拖动/拉伸每帧都会调用，避免无效样式失效*/
	setLT: function(dom, L, T) {
		const Transform = this._transform;
		const domstyle = dom.style;
		const domstyleTransform = domstyle[Transform];
		const txt = `translate3d(${L},${T},0)`;
		const replaced = replaceFirstMatch(domstyleTransform, this.Reg, txt);
		const next = replaced === null ? `${domstyleTransform} ${txt}` : replaced;
		if (domstyleTransform !== next) domstyle[Transform] = next;
	},
	setL: function(dom, L) {
		setTransformAxis(this, dom, L, false);
	},
	setT: function(dom, T) {
		setTransformAxis(this, dom, T, true);
	}
};
/*单轴更新 translate3d：保留另一轴原值，两个方向的写入逻辑共用*/
function setTransformAxis(methods, dom, value, isT) {
	const Transform = methods._transform;
	const domstyle = dom.style;
	const current = domstyle[Transform];
	const matched = methods.Reg.exec(current);
	let next;
	if (matched) {
		const parts = matched[1].split(",", 2);
		const L = isT ? parts[0] : value;
		const T = isT ? value : parts[1];
		next = current.slice(0, matched.index) + `translate3d(${L},${T},0)` + current.slice(matched.index + matched[0].length);
	} else {
		next = `${current} translate3d(${isT ? 0 : value},${isT ? value : 0},0)`;
	}
	if (current !== next) domstyle[Transform] = next;
}
const HTML5_PLAIN_METHODS = {
	getLT: function(dom) {
		const domstyle = dom.style;
		return [domstyle.left || 0, domstyle.top || 0];
	},
	setLT: function(dom, L, T) {
		const domstyle = dom.style;
		if (domstyle.left !== L) domstyle.left = L;
		if (domstyle.top !== T) domstyle.top = T;
	},
	setL: function(dom, L) {
		if (dom.style.left !== L) dom.style.left = L;
	},
	setT: function(dom, T) {
		if (dom.style.top !== T) dom.style.top = T;
	}
};

/*Blob 能力探测只做一次：首次 init 检测后缓存，后续实例直接复用结果*/
let blobSupported = null;
function isBlobSupported() {
	if (blobSupported === null) {
		try {
			new Blob(["1"], { type: "text/plain" });
			blobSupported = true;
		} catch (error) {
			blobSupported = false;
		}
	}
	return blobSupported;
}

/*从基准档画布按输出上限逐档缩放并编码；source 画布由本函数负责释放*/
function buildStaticOutputs(context, source, baseW, baseH, makeSend) {
	/*同一时间只有一张图在编码，画布可以反复复用，减少创建和回收*/
	let canvas = null;
	let ctx = null;
	function release() {
		if (canvas) {
			releaseCanvas(canvas);
			canvas = ctx = null;
		}
		if (source) {
			releaseCanvas(source);
			source = null;
		}
	}
	runOutputLimits(context.limits, baseW, baseH, context.pair, function(target, done) {
		const limit = target.limit;
		if (!canvas) {
			canvas = document.createElement("canvas");
			ctx = canvas.getContext("2d");
		}
		try {
			context.html5.CtxDrawImage(ctx, makeSend(limit), canvas, context.instance, source, context.keepAlpha, limit, baseW, baseH);
		} catch (error) {
			release();
			context.fail(error);
			return;
		}
		encodeCanvasBlob(context.html5, context.instance, canvas, function(blob, width, height) {
			done({
				blob: blob,
				width: width,
				height: height,
				reused: false
			});
		}, function(error) {
			release();
			context.fail(error);
		});
	}, function(outputs) {
		release();
		context.success(outputs);
	});
}

/*基准档画布已校验尺寸：按输出上限逐档缩放编码，画布由 buildStaticOutputs 负责释放*/
function buildStaticBaseOutputs(context, baseCanvas, baseW, baseH) {
	/*基准档已经处理过旋转和可选特效，后续只按上限缩放；每档都给一份新参数*/
	buildStaticOutputs(context, baseCanvas, baseW, baseH, function() {
		return {
			X: 0,
			Y: 0,
			IW: baseW,
			IH: baseH,
			R: 0,
			P: context.sendArray.P,
			RW: context.pair.a,
			RH: context.pair.b
		};
	});
}

/*从任意源裁出基准档，再逐档缩放；source 为 null 时使用当前预览图。
  effectName 非空时在基准档画布上应用特效后再缩放其他档，其他档统一从该基准档输出*/
function buildStaticFromSource(context, source, sourceW, sourceH, send, ownsSource, effectName) {
	const html5 = context.html5;
	let baseCanvas;
	function releaseSource() {
		if (!ownsSource || !source) return;
		if (isImageBitmap(source)) {
			if (isFunction(source.close)) source.close();
		} else {
			releaseCanvas(source);
		}
		source = null;
	}
	try {
		/*baseLimit = 0：按裁剪区原生像素输出；否则按最大输出上限缩放*/
		baseCanvas = cropBaseCanvas(html5, context.instance, send, source, sourceW, sourceH, context.keepAlpha, context.baseLimit);
	} catch (error) {
		releaseSource();
		context.fail(error);
		return;
	}
	/*裁剪已经同步把像素画进基准档画布，源图/源画布可立即释放*/
	releaseSource();
	const baseW = baseCanvas.width;
	const baseH = baseCanvas.height;
	if (!(baseW > 0 && baseH > 0)) {
		releaseCanvas(baseCanvas);
		context.fail(new Error(t("error.image.generate")));
		return;
	}
	if (!effectName) {
		buildStaticBaseOutputs(context, baseCanvas, baseW, baseH);
		return;
	}
	function finishEffect(effectCanvas) {
		releaseCanvas(baseCanvas);
		const effectW = effectCanvas ? effectCanvas.width : 0;
		const effectH = effectCanvas ? effectCanvas.height : 0;
		if (!(effectW > 0 && effectH > 0)) {
			releaseCanvas(effectCanvas);
			context.fail(new Error(t("error.effect.failed")));
			return;
		}
		buildStaticBaseOutputs(context, effectCanvas, effectW, effectH);
	}
	function failEffect(error) {
		releaseCanvas(baseCanvas);
		context.fail(error || new Error(t("error.effect.failed")));
	}
	/*把特效应用到基准档画布：Worker raw 优先，主线程 psLib 兜底，结果画布交给逐档输出释放*/
	renderEffectToCanvas(baseCanvas, effectName, finishEffect, failEffect);
}

const shearphotohtml5 = {
		Reg: new RegExp("translate3d\\((.*?)\\)", "i"),
		HTML5LT: function(Transform = "") {
			if (!isString(Transform)) throw new TypeError("HTML5LT Transform 必须是字符串");
			this._transform = Transform;
			const methods = Transform ? HTML5_TRANSFORM_METHODS : HTML5_PLAIN_METHODS;
			this.getLT = methods.getLT;
			this.setLT = methods.setLT;
			this.setL = methods.setL;
			this.setT = methods.setT;
		},
		URL: window.URL || window.webkitURL || window.mozURL || window.msURL || false,
		canvas: false,
		Images: false,
		ImagesType: "image/jpeg",
		/*旋转后直接按最终画布绘制裁剪区，避免先创建整图旋转画布再 getImageData/putImageData 的双份内存和拷贝*/
		HandleRotation: function(this_, MyR, SendArry, newcanvas, ctx, p, W, H, source, keepAlpha, baseW, baseH) {
			const ImgH = positiveNumberOr(baseH, this_.ImgOHeight);
			const ImgW = positiveNumberOr(baseW, this_.ImgOWidth);
			const cropW = SendArry.IW;
			const cropH = SendArry.IH;
			let pivotX = 0;
			let pivotY = 0;
			let angle = 0;
			switch (MyR) {
				case 90:
					pivotY = ImgW;
					angle = 270;
					break;
				case 180:
					pivotX = ImgW;
					pivotY = ImgH;
					angle = 180;
					break;
				case 270:
					pivotX = ImgH;
					angle = 90;
					break;
				default:
					return;
			}
			newcanvas.width = SendArry.IW = W;
			newcanvas.height = SendArry.IH = H;
			useHighQualitySmoothing(ctx);
			fillOpaqueBackground(ctx, W, H, keepAlpha);
			ctx.save();
			/*先按视觉坐标等比映射到输出画布，再平移裁框原点、旋转整图；
			   不取整 drawW/drawH，避免缩放档位下旋转后的整图尺寸被 ceil 放大产生偏移*/
			ctx.scale(p, H / cropH);
			ctx.translate(-SendArry.X, -SendArry.Y);
			ctx.translate(pivotX, pivotY);
			ctx.rotate(angle * Math.PI / 180);
			ctx.drawImage(source || this_.arg.ImgMain, 0, 0, ImgW, ImgH, 0, 0, ImgW, ImgH);
			ctx.restore();
		},
		CtxDrawImage: function(ctx, SendArry, newcanvas, this_, source, keepAlpha, outputMax, baseW, baseH) {
			const MyR = SendArry.R;
			const sourceNode = source || this_.arg.ImgMain;
			const limit = positiveNumberOr(outputMax, 0);
			const cropW = SendArry.IW;
			const cropH = SendArry.IH;
			const pair = ratioPairOf(SendArry);
			const fitted = fitSizeFromBase(cropW, cropH, pair, limit);
			const W = fitted[0];
			const H = fitted[1];
			if (MyR === 0) {
				newcanvas.width = SendArry.IW = W;
				newcanvas.height = SendArry.IH = H;
				useHighQualitySmoothing(ctx);
				fillOpaqueBackground(ctx, W, H, keepAlpha);
				/*只绘制裁剪区，避免把裁剪框右侧/下方的整块图也交给画布裁剪*/
				ctx.drawImage(sourceNode, SendArry.X, SendArry.Y, cropW, cropH, 0, 0, W, H);
			} else {
				/*原图输出时传入原图宽高；未传时沿用预览图尺寸*/
				const sourceW = positiveNumberOr(baseW, this_.ImgOWidth);
				const sourceH = positiveNumberOr(baseH, this_.ImgOHeight);
				this.HandleRotation(this_, MyR, SendArry, newcanvas, ctx, W / cropW, W, H, sourceNode, keepAlpha, sourceW, sourceH);
			}
		},
		lock: false,
		SetSrc: function(newsrc, ImgMain, domimg) {
			ImgMain.src = newsrc;
			/*没有预览 DOM（如移动端关闭预览、跨断点重建中）时只换编辑区大图*/
			if (!domimg) return;
			for (let i = 0; i < domimg[1]; i++) {
				domimg[0][i].src = newsrc;
			}
		},
		BOLBID: false,
		/*当前显示特效结果对应的 Blob：同一 Blob 复用 URL，不重复解码*/
		BOLBIDBlob: false,
		/*原图真身与地址：originalSource 为可加载地址（objectURL/远端 URL），originalPackage 为原图包指针*/
		originalSource: false,
		originalObjectUrl: false,
		originalPackage: false,
		/*预览图包：预览地址 + 对应原始包，供钩子原样取用*/
		previewPackage: false,
		originalWidth: 0,
		originalHeight: 0,
		/*压缩预览（仅 loadImgZip 命中时存在）：独立 Blob 与其 objectURL*/
		previewBlob: false,
		previewObjectUrl: false,
		separateOriginal: false,
		/*一次性交付：openImageSource 写入，run 消费*/
		pendingDelivery: false,
		Aclick: false,
		artwork: false,
		/*当前特效名；不依赖 DOM，关闭特效面板后外部接口也能驱动保存时重新应用*/
		_effectName: "",
		EffectsReturn: function() {
			removeClass(this.Aclick, "Aclick");
			this.Aclick = this.artwork;
			this._effectName = "";
			addClass(this.artwork, "Aclick");
		},
		BlobRegExp: new RegExp("^data:.*base64,"),
		/*dataURL → Blob：字符串快路径用 exec + slice，避免 replace 回调；非字符串保留原替换语义*/
		FormBlob: function(dataURI) {
			let splits = false;
			let payload = dataURI;
			if (isString(dataURI)) {
				const match = this.BlobRegExp.exec(dataURI);
				if (match) {
					splits = true;
					payload = dataURI.slice(match.index + match[0].length);
				}
			} else {
				payload = dataURI.replace(this.BlobRegExp, function() {
					splits = true;
					return "";
				});
			}
			if (splits) {
				return new Blob([decodeBase64Bytes(payload)], {
					type: this.ImagesType
				});
			}
			const byteString = unescape(payload);
			const byteStringlength = byteString.length,
				ia = new Uint8Array(byteStringlength);
			for (let i = 0; i < byteStringlength; i++) {
				ia[i] = byteString.charCodeAt(i);
			}
			return new Blob([ia], {
				type: this.ImagesType
			});
		},
		IfHTML5: function(transform, H5True) {
			if (!isBlobSupported()) H5True = false;
			transform && H5True && (this.canvas = true);
		},
		/*按当前截图参数生成单张裁剪图 Blob，供 beforeSubmit 或兜底使用*/
		CanvasBlob: function(SendArry, this_, outputMax) {
			const newcanvas = document.createElement("canvas");
			try {
				this.CtxDrawImage(newcanvas.getContext("2d"), SendArry, newcanvas, this_, null, outputAlphaEnabled(this), outputMax);
				return this.FormBlob(newcanvas.toDataURL(this.ImagesType, this_.arg.saveImgQuality));
			} finally {
				releaseCanvas(newcanvas);
			}
		},
		/*按 saveImgDimension 顺序生成静态图；后续上限能装下前一张时直接复用，不重复绘制和编码*/
		buildStatic: function(SendArry, this_, limits, success, fail) {
			const html5 = this;
			/*双图模式（loadImgZip 命中压缩）：原图 File/Blob 仅指针保留，保存时按需解码原图；
			  单图模式：无特效时用当前 ImgMain；有特效时从原始载入图按 effectCropOrder 重算，不直接复用预览特效*/
			const hasOriginal = hasSeparateOriginal(html5);
			const effectName = html5._effectName || "";
			/*默认 crop-first：先按 baseTier 裁基准档再加特效；effect-first：整张原图先加特效再裁基准档*/
			const effectFirst = this_.arg.effectCropOrder === EFFECT_CROP_ORDER_EFFECT_FIRST;
			const rawSingle = hasOriginal ? null : (html5.Images || null);
			/*单图 effect-first 也从原始未加特效的图重新应用特效：
			  复用预览特效图会带入预览编码/重采样差异，还会受主图尚未解码完成影响*/
			const fullEffectName = effectFirst && effectName && (hasOriginal || rawSingle) ? effectName : "";
			const afterCropEffect = effectFirst ? "" : effectName;
			const context = {
				html5: html5,
				instance: this_,
				sendArray: SendArry,
				pair: ratioPairOf(SendArry),
				/*PNG / WebP 输出保留透明，JPEG 才铺白底*/
				keepAlpha: outputAlphaEnabled(html5),
				limits: limits,
				/*基准档：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸*/
				baseLimit: getBaseLimit(this_.arg, limits),
				success: success,
				fail: fail
			};
			let image = null;
			let settled = false;
			function finish(source, owns, w, h, send, effectAfter) {
				if (settled) return;
				settled = true;
				buildStaticFromSource(context, source, w, h, send, owns, effectAfter);
			}
			function failOnce(error) {
				if (settled) return;
				settled = true;
				if (image) image.src = "";
				if (isFunction(context.fail)) context.fail(error || new Error(t("error.image.generate")));
			}
			function finishFullEffect(effectCanvas, width, height, drawSend) {
				if (settled) {
					releaseCanvas(effectCanvas);
					return;
				}
				finish(effectCanvas, true, width, height, drawSend);
			}
			/*整图特效统一提交：结果画布交给 finishFullEffect；位图被 Worker transfer 后由 recover 重新取图*/
			function applyFullEffect(effectSource, width, height, drawSend, recover) {
				renderEffectToCanvas(effectSource, fullEffectName, function(effectCanvas) {
					finishFullEffect(effectCanvas, width, height, drawSend);
				}, failOnce, recover);
			}
			/*双图原图就绪后的统一分流：crop-first/无特效直接裁基准档（返回 true）；effect-first 返回 false 继续整图特效*/
			function settleOriginal(source, owns, width, height, drawSend) {
				if (afterCropEffect) {
					finish(source, owns, width, height, drawSend, afterCropEffect);
					return true;
				}
				if (fullEffectName) return false;
				finish(source, owns, width, height, drawSend);
				return true;
			}
			if (!hasOriginal) {
				/*单图模式：
				   - 无特效或 effect-first 且缺少原始载入图：沿用当前显示的 ImgMain（强制静态 GIF=冻结首帧）；
				   - crop-first 且有特效：用 HTML5.Images 裁基准档后再应用特效；
				   - effect-first 且有特效：用 HTML5.Images 整张重算特效后再裁基准档，不复用预览特效结果。
				     HTML5.Images 可能是压缩后的静态首帧，裁剪坐标系以 ImgOWidth/ImgOHeight 为准，不能取压缩前的 originalWidth/Height*/
				const width = positiveNumberOr(this_.ImgOWidth, html5.originalWidth);
				const height = positiveNumberOr(this_.ImgOHeight, html5.originalHeight);
				if (fullEffectName) {
					prepareEffectImage(rawSingle, width, height);
					applyFullEffect(rawSingle, width, height, SendArry);
					return;
				}
				if (afterCropEffect && rawSingle) {
					buildStaticFromSource(context, rawSingle, width, height, SendArry, false, afterCropEffect);
				} else {
					buildStaticFromSource(context, null, 0, 0, SendArry, false);
				}
				return;
			}
			/*双图模式：把裁剪坐标从压缩预览图映射到原图像素空间*/
			const mapOriginalSend = function(width, height) {
				return mapCropSend(SendArry, this_.ImgOWidth, this_.ImgOHeight, width, height);
			};
			const workerEffectReady = !!(fullEffectName && window.shearphoto && window.shearphoto.effectWorker &&
				isFunction(window.shearphoto.effectWorker.supported) && window.shearphoto.effectWorker.supported());
			const runImagePath = function() {
				image = new Image();
				bindLoadError(image, function(img) {
					if (settled) return;
					const width = img.naturalWidth || img.width;
					const height = img.naturalHeight || img.height;
					if (!(width > 0 && height > 0)) {
						image.src = "";
						finish(null, false, 0, 0, SendArry);
						return;
					}
					const drawSend = mapOriginalSend(width, height);
					if (settleOriginal(img, false, width, height, drawSend)) {
						image.src = "";
						return;
					}
					/*总原则：整张原图特效后作为基准再裁剪。
					   Worker 可用才建 ImageBitmap transfer；无 Worker/无 createImageBitmap 时直接把已解码的 img 交给 psLib 主线程，
					   省掉位图副本与临时中转画布（psLib 构造内部同步 drawImage+getImageData）。*/
					const runPsLibOnImage = function() {
						prepareEffectImage(img, width, height);
						applyEffectMain(img, fullEffectName, html5.ImagesType, this_.arg.saveImgQuality, true).then(function(effectCanvas) {
							image.src = "";
							finishFullEffect(effectCanvas, width, height, drawSend);
						}, function(error) {
							image.src = "";
							failOnce(error);
						});
					};
					if (!workerEffectReady) {
						runPsLibOnImage();
						return;
					}
					/*Worker 失败且位图已被 transfer 时的恢复工厂：重新解一张原图位图*/
					const recoverBitmap = function() {
						return new Promise(function(resolve, reject) {
							const again = new Image();
							bindLoadError(again, function() {
								createBitmap(again).then(function(next) {
									again.src = "";
									resolve(next);
								}, function(error) {
									again.src = "";
									reject(error);
								});
							}, function() {
								again.src = "";
								reject(new Error(t("error.effect.failed")));
							});
							again.src = html5.originalSource;
						});
					};
					createBitmap(img).then(function(bitmap) {
						/*位图已独立持有原图数据：尽早清掉原图 Image 的解码占用*/
						image.src = "";
						applyFullEffect(bitmap, width, height, drawSend, recoverBitmap);
					}, function() {
						/*createImageBitmap 失败：img 仍已解码，直接交给 psLib 主线程（不建中转画布）*/
						runPsLibOnImage();
					});
					return;
				}, function() {
					/*原图解码失败时回退预览图（可能已带效果，不能再应用特效）*/
					image.src = "";
					finish(null, false, 0, 0, SendArry);
				});
				image.src = html5.originalSource;
			};
			/*双图 + 原图真身是 File/Blob → 直接 createImageBitmap(blob)：
			  无特效、crop-first 裁基准档后立即关闭位图，省掉 Image 解码；
			  effect-first 需要 Worker transfer 位图，无 Worker 时走 Image 直接交 psLib 更省一份副本*/
			const originalBlob = isBlobOrFile(html5.originalPackage) ? html5.originalPackage : false;
			const directBlob = !!(originalBlob && createBitmap && html5.originalWidth > 0 && html5.originalHeight > 0 &&
				(!fullEffectName || workerEffectReady));
			if (directBlob) {
				const width = html5.originalWidth, height = html5.originalHeight;
				const drawSend = mapOriginalSend(width, height);
				createBitmap(originalBlob).then(function(bitmap) {
					if (settled) {
						if (isFunction(bitmap.close)) bitmap.close();
						return;
					}
					if (settleOriginal(bitmap, true, width, height, drawSend)) return;
					/*effect-first：Worker 失败且位图已 transfer 时，直接再从原图 Blob 解码一张，无需重新加载 Image*/
					applyFullEffect(bitmap, width, height, drawSend, function() { return createBitmap(originalBlob); });
				}, function() {
					/*createImageBitmap(blob) 失败（损坏/极老实现/EXIF 兼容问题）：回落到原 Image 路径*/
					runImagePath();
				});
				return;
			}
			runImagePath();
		},
		CanvasImg: function(SendArry, postArgs, this_, blobs) {
			const sourceList = isArray(blobs) ? blobs : (blobs ? [blobs] : []);
			const list = sourceList.length ? sourceList : [this.CanvasBlob(SendArry, this_, 0)];
			const readerForm = new FormData();
			if (isPlainObject(postArgs)) {
				/*旧截图字段即使出现在参数里也过滤掉，不再提交给后端*/
				for (const key in postArgs) {
					if (Object.prototype.hasOwnProperty.call(postArgs, key) && !BUILTIN_SUBMIT_FIELDS[key]) {
						readerForm.append(key, postArgs[key]);
					}
				}
			}
			/*单张沿用 upImg；多张使用 upImg[]，顺序与 saveImgDimension 一致*/
			const field = list.length > 1 ? "upImg[]" : "upImg";
			for (let i = 0; i < list.length; i++) {
				const ext = getExtensionByType(list[i] && list[i].type) || "jpg";
				readerForm.append(field, list[i], `shearphoto_${i + 1}.${ext}`);
			}
			return readerForm;
		}
	};

const shearphotosetrote = {
		run: function(DOM, Transform, RO, SL) {
			return StageGeometry.composeRotate(DOM.style[Transform], RO, SL);
		},
		runSL: function(DOM, Transform, SL) {
			return StageGeometry.composeShift(DOM.style[Transform], SL);
		}
	};

/*预览几何缓存：样式值按数值比较，避免浮点字符串被浏览器序列化后反复判定变化而每帧重写*/
function resetPreviewCaches(preview) {
	preview.isW = [];
	preview.isH = [];
	preview.clipW = [];
	preview.clipH = [];
	preview.clipL = [];
	preview.clipT = [];
	preview.offL = [];
	preview.offT = [];
}

/*预览图片尺寸与旋转写入，供预览重建和高频刷新复用*/
function previewApplySize(preview, main, img, WH, pro, index) {
	const W = WH[0] * pro;
	const H = WH[1] * pro;
	let changed = false;
	if (preview.isW[index] !== W) {
		img.style.width = W + "px";
		preview.isW[index] = W;
		changed = true;
	}
	if (preview.isH[index] !== H) {
		img.style.height = H + "px";
		preview.isH[index] = H;
		changed = true;
	}
	if (changed && isQuarterTurn(main.rotate)) {
		const mylt = StageGeometry.rotateSlate(main.ImgWidth, main.ImgHeight, main.rotate) * pro + "px";
		img.style[main.transform] = main.SetRote.runSL(img, main.transform, `translate(${mylt},${mylt})`);
	}
}

function previewApplyRotate(main, img, styleR, R, pro) {
	if (main.transform) {
		const SL = R[1] * pro + "px";
		img.style[styleR] = main.SetRote.run(img, styleR, R[0], `translate(${SL},${SL})`);
	} else {
		img.style[styleR] = R;
	}
}

/*预览参数对象：拖动与重绘共用同一份引用，避免每帧新建；TF 控制是否重算图片尺寸*/
function previewStateFor(instance, TF) {
	const state = instance._previewArg || (instance._previewArg = {});
	state.left = instance.ImgDomL;
	state.top = instance.ImgDomT;
	state.formAllW = instance.formAllW;
	state.formAllH = instance.formAllH;
	state.imgUrl = false;
	state.TF = TF;
	state.styleR = false;
	state.R = false;
	state.HTML3D = instance.HTML5;
	return state;
}

const shearphotopreview = {
		run: function(arg, thisMain) {
			if (!isArray(arg.preview) || arg.preview.length === 0) return;
			resetPreviewCaches(this);
			const leng = arg.preview.length,
				srcDefault = BLANK_IMAGE;
			const previewDom = document.createElement("div");
			previewDom.className = withRoundClass("shearphoto-preview", CropBox.previewRound(arg));
			previewDom.style.display = "none";
			previewDom.style.marginLeft = PREVIEW_MARGIN + "px";
			/*排列方式与间隔固定，只在创建时写一次；后续布局只更新宽高*/
			previewDom.style.flexDirection = "column";
			previewDom.style.flexWrap = "wrap";
			previewDom.style.alignContent = "flex-start";
			previewDom.style.gap = PREVIEW_GAP + "px";
			arg.scope.parentNode.insertBefore(previewDom, arg.scope.nextSibling);
			let HTML = "";
			for (let i = 0; i < leng; i++) {
				/*裁切层按截框比例居中：预览框是正方形时，长方形截框上下或左右留出等宽背景；
				   白边框宽度走 CSS 变量：桌面 2px，移动端 1px，排列占位按同一宽度计算*/
				HTML += `<a href="javascript:;" style="width:${arg.preview[i][0]}px;height:${arg.preview[i][1]}px;background-color: #F5F5F5;border: var(--shearphoto-preview-border, 2px) solid #F5F5F5;"><span style="position:absolute;left:0;top:0;width:${arg.preview[i][0]}px;height:${arg.preview[i][1]}px;overflow:hidden;display:block;line-height:0;font-size:0;"><img src="${srcDefault}"/></span></a>`;
			}
			this.dom = previewDom;
			this.dom.innerHTML = HTML;
			this.dom.parentNode.style.width = arg.scopeWidth + "px";
			const imgNodes = this.dom.getElementsByTagName("img");
			const tileNodes = this.dom.getElementsByTagName("a");
			/*裁切层与图片节点一起缓存，布局时直接复用*/
			const clipNodes = this.dom.getElementsByTagName("span");
			/*预览节点与参数缓存到预览实例，共享 handle/close_ 方法直接复用，不再每次重建闭包*/
			this._arg = arg;
			this._main = thisMain;
			this._clipNodes = clipNodes;
			this.tileNodes = Array.prototype.slice.call(tileNodes);
			/*先上下、放不下再左右；同时写入预览占位宽度*/
			applyPreviewLayout(this, arg);
			this.domimg = [imgNodes, leng];
		},
		dom: false,
		domWidth: 0,
		domimg: false,
		WH: new Array(2),
		handle: function(state, True, openArg) {
			if (!this.dom || !this.domimg || !this._main || !this._arg) {
				True && this.open_(openArg);
				return;
			}
			const arg = this._arg;
			True && this.open_(arg);
			const main = this._main;
			const domimgA = this.domimg[0];
			const clipNodes = this._clipNodes;
			const leng = this.domimg[1];
			const previewSizes = arg.preview;
			const clipWCache = this.clipW;
			const clipHCache = this.clipH;
			const clipLCache = this.clipL;
			const clipTCache = this.clipT;
			const offLCache = this.offL;
			const offTCache = this.offT;
			const left = state.left;
			const top = state.top;
			const hasLeft = !isBoolean(left);
			const formAllW = state.formAllW;
			const formAllH = state.formAllH;
			const imgUrl = state.imgUrl;
			const TF = state.TF;
			const styleR = state.styleR;
			const R = state.R;
			const HTML3D = state.HTML3D;
			const setSrc = !isBoolean(imgUrl);
			const setRotate = !isBoolean(R);
			const leftBorder = hasLeft ? left + arg.Border : 0;
			const topBorder = hasLeft ? top + arg.Border : 0;
			for (let i = 0; i < leng; i++) {
				const previewItem = previewSizes[i];
				const domimgi = domimgA[i];
				/*contain：按预览框与截框宽高的较小比例缩放，完整显示截框范围；多出的空间上下左右居中*/
				const pro = Math.min(previewItem[0] / formAllW, previewItem[1] / formAllH);
				const clip = clipNodes[i],
					clipW = formAllW * pro,
					clipH = formAllH * pro,
					clipL = (previewItem[0] - clipW) / 2,
					clipT = (previewItem[1] - clipH) / 2;
				if (clip) {
					if (clipWCache[i] !== clipW) {
						clip.style.width = clipW + "px";
						clipWCache[i] = clipW;
					}
					if (clipHCache[i] !== clipH) {
						clip.style.height = clipH + "px";
						clipHCache[i] = clipH;
					}
					if (clipLCache[i] !== clipL) {
						clip.style.left = clipL + "px";
						clipLCache[i] = clipL;
					}
					if (clipTCache[i] !== clipT) {
						clip.style.top = clipT + "px";
						clipTCache[i] = clipT;
					}
				}
				if (hasLeft) {
					const offL = leftBorder * pro;
					const offT = topBorder * pro;
					if (offLCache[i] !== offL || offTCache[i] !== offT) {
						HTML3D.setLT(domimgi, offL + "px", offT + "px");
						offLCache[i] = offL;
						offTCache[i] = offT;
					}
				}
				if (setSrc) domimgi.src = imgUrl;
				/*先写旋转再算尺寸：旋转必须排在平移修正之前，否则重建预览时 quarter-turn 平移会留在 rotate 前导致预览错位*/
				if (setRotate) previewApplyRotate(main, domimgi, styleR, R, pro);
				if (TF) previewApplySize(this, main, domimgi, this.WH, pro, i);
			}
		},
		close_: function() {
			const arg = this._arg || this.arg;
			const domimg = this.domimg;
			const liveDom = !!(this.dom && domimg && this._arg);
			let widthValue;
			let domimgi;
			if (!arg) return;
			widthValue = arg.scopeWidth + "px";
			if (liveDom) {
				for (let i = 0; i < domimg[1]; i++) {
					domimgi = domimg[0][i];
					domimgi.src = BLANK_IMAGE;
					domimgi.style.cssText = "";
				}
				this.dom.style.display = "none";
			}
			resetPreviewCaches(this);
			if (this.dom) {
				this.dom.parentNode.style.width = widthValue;
				this.dom.parentNode.parentNode.style.width = widthValue;
			}
			if (!liveDom && arg.Shearbar) {
				arg.Shearbar.style.width = widthValue;
				syncShearbarCompact(arg.Shearbar, arg.scopeWidth);
			}
			syncEffectsDisplay(arg, false);
			if (arg._spInstance) arg._spInstance.syncEffectsLayout();
		},
		open_: function(arg) {
			let efffwidth = 0,
				primary, root, parentWidth, barWidth;
			let scopeWidth;
			let widthValue;
			this.arg = arg;
			if (arg.Effects && effectsEnabled(arg)) {
				syncEffectsDisplay(arg, true);
				/*特效区高度只能跟随已经算好的截图区高度*/
				syncEffectsHeight(arg);
				/*移动端 CSS 强制隐藏特效栏时 offsetWidth 为 0，不会占布局宽度*/
				efffwidth = arg.Effects.offsetWidth;
			} else {
				syncEffectsDisplay(arg, false);
			}
			/*特效栏显示后，移动端重新按实际占用宽度排版*/
			arg._spInstance && arg._spInstance.syncEffectsLayout();
			scopeWidth = safeParseFloat(arg.scopeWidth) || 0;
			if (this.dom) {
				this.dom.style.display = "flex";
				primary = this.dom.parentNode;
				root = primary.parentNode;
				parentWidth = scopeWidth + this.domWidth + PREVIEW_MARGIN;
				widthValue = parentWidth + "px";
				primary.style.width = widthValue;
				root.style.width = parentWidth + efffwidth + "px";
			} else if (arg.Effects) {
				arg.Effects.parentNode.style.width = scopeWidth + this.domWidth + efffwidth + "px";
			}
			/*工具条从插件左边缘延伸到截图区右边缘*/
			if (arg.Shearbar) {
				barWidth = efffwidth + scopeWidth;
				arg.Shearbar.style.width = barWidth + "px";
				syncShearbarCompact(arg.Shearbar, barWidth);
			}
		}
	};

/*--------------------------DOM 组装（buildDOM 拆分）开始-------------------------------------------------------------------------------*/
/*按实例前缀查询插件节点，返回 dom 引用表；wrap 已挂载后调用*/
function queryDom(p) {
	const q = function(name) {
		return document.getElementById(p + name);
	};
	const dom = {
		root: q("root"),
		loading: q("loading"),
		Effects: q("Effects"),
		SelectBox: q("SelectBox"),
		form: q("shearphotoform"),
		selectImage: q("selectImage"),
		photoalbum: q("photoalbum"),
		albumScroll: q("albumScroll"),
		PhotoLoading: q("PhotoLoading"),
		camerasImage: q("camerasImage"),
		scope: q("main"),
		relat: q("relat"),
		smallbox: q("smallbox"),
		Shearbar: q("Shearbar"),
		LeftRotate: q("LeftRotate"),
		RightRotate: q("RightRotate"),
		ZoomGroup: q("ZoomGroup"),
		ZoomOut: q("ZoomOut"),
		ZoomIn: q("ZoomIn"),
		ZoomDist: q("ZoomDist"),
		ZoomBar: q("ZoomBar"),
		againIMG: q("againIMG"),
		saveShear: q("saveShear"),
		CamBox: q("CamBox"),
		CamFlash: q("CamFlash"),
		camStatus: q("camStatus"),
		CamOk: q("CamOk"),
		setCam: q("setCam"),
		camClose: q("camClose"),
		close: q("close"),
		to: {
			BottomRight: q("BottomRight"),
			TopRight: q("TopRight"),
			Bottomleft: q("Bottomleft"),
			Topleft: q("Topleft"),
			Topmiddle: q("Topmiddle"),
			leftmiddle: q("leftmiddle"),
			Rightmiddle: q("Rightmiddle"),
			Bottommiddle: q("Bottommiddle")
		},
		dashSvg: q("dashSvg"),
		dashRect: q("dashRect")
	};
	dom.ImgMain = dom.relat.getElementsByTagName("img")[0];
	/*相册列表/标题节点只查一次，布局和滚动条共用*/
	dom.albumList = dom.photoalbum.getElementsByTagName("ul")[0];
	dom.albumTitle = dom.photoalbum.getElementsByTagName("h1")[0];
	dom.albumEntryText = dom.PhotoLoading.getElementsByTagName("span")[0];
	return dom;
}

/*文案节点写入：默认文案挂语言标记并跟随语言包，自定义文案原样写入并清掉标记*/
const applyLangText = function(node, key, isDefault, value, lang) {
	if (!node) return;
	if (isDefault && isFunction(node.setAttribute)) {
		node.setAttribute("data-shearphoto-lang", key);
		const text = translate(lang, key);
		if (node.textContent !== text) node.textContent = text;
		return;
	}
	if (isFunction(node.getAttribute) && node.getAttribute("data-shearphoto-lang")) {
		node.removeAttribute("data-shearphoto-lang");
	}
	if (node.textContent !== value) node.textContent = value;
};

/*等待型提示：标上语言 key（特效提示再记特效标识），切换语言时同步刷新*/
const markPointLang = function(instance, key, effectSource) {
	const node = instance && instance._pointTextNode;
	if (!node || !isFunction(node.setAttribute)) return;
	node.setAttribute("data-shearphoto-lang", key);
	if (effectSource) node.setAttribute("data-shearphoto-lang-effect", effectSource);
};

/*
 * 提示统一出口：取词 → SendUserMsg；mark=true 时同时给提示节点标上语言 key，切换语言后同一条提示跟着刷新。
 * options 省略即错误提示默认值：5 秒、speed 0、错误色、不收工具条；
 * lang: "instance" 按实例语言取词；effect 配合 mark 记录特效标识。
 */
function tipWithLang(instance, key, options = {}) {
	if (!isObject(options)) throw new TypeError("tipWithLang options 必须是对象");
	const text = options.lang === "instance" ? instanceT(instance, key) : t(key);
	instance.SendUserMsg(
		text,
		options.duration === undefined ? 5e3 : options.duration,
		options.speed === undefined ? 0 : options.speed,
		options.color || TIP_COLORS.error,
		"#fff",
		false,
		options.hideBar
	);
	if (options.mark) markPointLang(instance, key, options.effect);
}

/*实例级提示文案：实例切换过语言时，动态提示也用自己的语言，不跟全局走*/
const instanceT = function(instance, key, args) {
	return translate(instance && instance._lang, key, args);
};
/*特效结果无法落地时的统一错误：普通图与 GIF 共用同一条文案*/
const effectUnsupportedError = function(instance) {
	return new Error(instanceT(instance, "error.effect.unsupportedThis"));
};
/*实例级特效名：同上，避免提示语言换了、特效名还是旧语言*/
const instanceEffectName = function(instance, id) {
	return effectName(id, instance && instance._lang);
};

/*选图提示：文案跟着语言包刷新；标上 key 后全局切换或实例切换都会同步*/
const showSourceTip = function(instance) {
	instance.pointhandle(3e3, 10, t("tip.chooseSource"), 2, TIP_COLORS.info, "#fff");
	markPointLang(instance, "tip.chooseSource");
};

/*把常用节点与样式引用挂到 arg，关闭特效时移除特效栏；必须在 this.dom 赋值之后调用*/
function applyArgShortcuts(arg, dom, effectsOn) {
	/*默认入口/相册文案节点打语言包标记：本期只标记不重刷；自定义文案不打标，避免将来重刷覆盖用户文本*/
	if (arg.selectImageText === t("ui.pickImage")) {
		dom.selectImage.getElementsByTagName("span")[0].setAttribute("data-shearphoto-lang", "ui.pickImage");
	}
	if (arg.cameraText === t("ui.takePhoto")) {
		dom.camerasImage.getElementsByTagName("span")[0].setAttribute("data-shearphoto-lang", "ui.takePhoto");
	}
	applyLangText(dom.albumEntryText, "ui.fromAlbum", arg._albumTextIsDefault, arg.albumText);
	applyLangText(dom.albumTitle, "tip.albumPick", arg._albumTitleIsDefault, arg.albumTitle);
	arg.scope = dom.scope;
	arg.relat = dom.relat;
	arg.form = dom.smallbox;
	arg.ImgMain = dom.ImgMain;
	/*常用节点的 style 引用只取一次，拖动/缩放时直接复用*/
	arg.ImgMainStyle = dom.ImgMain.style;
	arg.FormStyle = dom.smallbox.style;
	arg.RelatStyle = dom.relat.style;
	arg.ScopeStyle = dom.scope.style;
	arg.ZoomDist = dom.ZoomDist;
	arg.ZoomBar = dom.ZoomBar;
	arg.to = dom.to;
	arg.DashSvg = dom.dashSvg;
	arg.DashRect = dom.dashRect;
	arg.SelectBox = dom.SelectBox;
	arg.Shearbar = dom.Shearbar;
	arg.Effects = effectsOn ? dom.Effects : false;
	/*关闭特效时直接移除特效栏，避免页面上留下空白列和可点击节点*/
	if (!effectsOn && dom.Effects && dom.Effects.parentNode) {
		dom.Effects.parentNode.removeChild(dom.Effects);
	}
}
/*特效面板链接：第一列是 StrEvent 标识，第二列是已本地化的标签*/
function buildEffectsMarkup() {
	let effectsHTML = "";
	for (let i = 0; i < EFFECT_SOURCES.length; i++) {
		const source = EFFECT_SOURCES[i][0];
		effectsHTML += '<a href="javascript:;" StrEvent="' + source + '"' + (i === 0 ? ' class="Aclick"' : "") + '>' + effectLabel(source) + "</a>";
	}
	return effectsHTML;
}

/*插件主体 HTML：只做字符串拼装，返回值交给 buildDOM 写入 wrap*/
function buildWidgetHTML(arg, p, effectsHTML, albumHTML, imageAccept) {
	let html;
	html =
		'<div class="shearphoto-loading" id="' + p + 'loading" data-shearphoto-lang="ui.loading">' + t("ui.loading") + '</div>' +
		'<div class="shearphoto-root" id="' + p + 'root">' +
		'<div class="Effects shearphoto-effects" id="' + p + 'Effects" autocomplete="off">' +
		'<strong class="EffectsStrong shearphoto-effects-strong" data-shearphoto-lang="ui.effectsTitle">' + t("ui.effectsTitle") + '</strong>' + effectsHTML +
		'</div>' +
		'<div class="primary shearphoto-primary">' +
		'<div class="shearphoto-scope" id="' + p + 'main">' +
		'<div class="point"></div>' +
		'<div class="shearphoto-selectbox" id="' + p + 'SelectBox">' +
		'<form id="' + p + 'shearphotoform" enctype="multipart/form-data" method="post">' +
		'<input name="shearphoto" type="hidden" value="我要传参数" autocomplete="off">' +
		'<a href="javascript:;" class="shearphoto-selectimage" id="' + p + 'selectImage">' +
		'<input type="file" name="upImg" accept="' + imageAccept + '" autocomplete="off" />' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		/*图片右上角带加号，表达“添加 / 选择图片”*/
		'<path d="M16 5h6"></path>' +
		'<path d="M19 2v6"></path>' +
		'<path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"></path>' +
		'<path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>' +
		'<circle cx="9" cy="9" r="2"></circle>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.selectImageText) + '</span>' +
		'</a>' +
		'</form>' +
		'<a href="javascript:;" class="shearphoto-photoloading" id="' + p + 'PhotoLoading">' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<rect x="6" y="2" width="16" height="16" rx="3"></rect>' +
		'<path d="M18 22H4a2 2 0 0 1-2-2V6"></path>' +
		'<circle cx="12" cy="8" r="2"></circle>' +
		'<path d="M22 13l-1.3-1.3a2 2 0 0 0-2.83 0L12.6 17"></path>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.albumText) + '</span>' +
		'</a>' +
		'<a href="javascript:;" class="shearphoto-camerasimage" id="' + p + 'camerasImage">' +
		'<svg class="shearphoto-entry-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
		'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>' +
		'<circle cx="12" cy="13" r="3.4"></circle>' +
		'</svg>' +
		'<span class="shearphoto-entry-text">' + escapeAttribute(arg.cameraText) + '</span>' +
		'</a>' +
		'</div>' +
		'<div class="shearphoto-relat" id="' + p + 'relat">' +
		'<div class="shearphoto-movebox' + (resolveStretchCrop(arg) === false ? ' shearphoto-no-resize' : '') + '" id="' + p + 'movebox">' +
		'<div class="shearphoto-smallbox" id="' + p + 'smallbox">' +
		'<svg class="shearphoto-dash" id="' + p + 'dashSvg" aria-hidden="true"><rect id="' + p + 'dashRect" x="0.5" y="0.5"></rect></svg>' +
		'</div>' +
		'<i class="shearphoto-handle shearphoto-h-br" id="' + p + 'BottomRight"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tr" id="' + p + 'TopRight"></i>' +
		'<i class="shearphoto-handle shearphoto-h-bl" id="' + p + 'Bottomleft"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tl" id="' + p + 'Topleft"></i>' +
		'<i class="shearphoto-handle shearphoto-h-tm" id="' + p + 'Topmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-lm" id="' + p + 'leftmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-rm" id="' + p + 'Rightmiddle"></i>' +
		'<i class="shearphoto-handle shearphoto-h-bm" id="' + p + 'Bottommiddle"></i>' +
		'</div>' +
		'<img src="' + BLANK_IMAGE + '" class="BigImg shearphoto-bigimg" />' +
		'</div>' +
		'</div>' +
		'<div style="clear: both"></div>' +
		'<div class="shearphoto-shearbar" id="' + p + 'Shearbar">' +
		'<a class="shearphoto-leftrotate" id="' + p + 'LeftRotate" href="javascript:;">' + rotateButtonIcon(true) + ' <span data-shearphoto-lang="ui.rotateLeft">' + t("ui.rotateLeft") + '</span></a>' +
		/*缩放条两侧的放大镜：左减号缩小，右加号放大*/
		'<div class="shearphoto-zoomgroup" id="' + p + 'ZoomGroup">' +
		'<a class="shearphoto-zoombtn shearphoto-zoomout" id="' + p + 'ZoomOut" href="javascript:;" title="' + t("ui.zoomOut") + '" aria-label="' + t("ui.zoomOut") + '" data-shearphoto-lang-title="ui.zoomOut" data-shearphoto-lang-aria="ui.zoomOut">' +
		zoomButtonIcon(false) +
		'</a>' +
		'<div class="ZoomDist shearphoto-zoomdist" id="' + p + 'ZoomDist">' +
		'<div class="shearphoto-zoomcentre" id="' + p + 'Zoomcentre"></div>' +
		'<div class="shearphoto-zoombar" id="' + p + 'ZoomBar"></div>' +
		'<span class="progress shearphoto-progress"></span>' +
		'</div>' +
		'<a class="shearphoto-zoombtn shearphoto-zoomin" id="' + p + 'ZoomIn" href="javascript:;" title="' + t("ui.zoomIn") + '" aria-label="' + t("ui.zoomIn") + '" data-shearphoto-lang-title="ui.zoomIn" data-shearphoto-lang-aria="ui.zoomIn">' +
		zoomButtonIcon(true) +
		'</a>' +
		'</div>' +
		'<a class="shearphoto-rightrotate" id="' + p + 'RightRotate" href="javascript:;">' + '<span data-shearphoto-lang="ui.rotateRight">' + t("ui.rotateRight") + '</span>' + rotateButtonIcon(false) + '</a>' +
		'<p class="Psava shearphoto-psava">' +
		'<a class="shearphoto-againimg" id="' + p + 'againIMG" href="javascript:;" data-shearphoto-lang="ui.again">' + t("ui.again") + '</a>' +
		'<a class="shearphoto-saveshear" id="' + p + 'saveShear" href="javascript:;" data-shearphoto-lang="ui.save">' + t("ui.save") + '</a>' +
		'</p>' +
		'</div>' +
		'</div>' +
		'<div style="clear: both"></div>' +
		'</div>' +
		'<div class="shearphoto-photoalbum" id="' + p + 'photoalbum">' +
		'<h1>' + escapeAttribute(arg.albumTitle) + '</h1>' +
		'<i class="shearphoto-close" id="' + p + 'close"></i>' +
		'<ul>' + albumHTML + '</ul>' +
		'<span class="shearphoto-album-scroll" id="' + p + 'albumScroll"><i></i></span>' +
		'</div>' +
		'<dialog class="shearphoto-cambox" id="' + p + 'CamBox">' +
		'<div class="shearphoto-cam-head">' +
		'<strong class="shearphoto-cam-title" data-shearphoto-lang="ui.camera">' + t("ui.camera") + '</strong>' +
		'<a href="javascript:;" class="shearphoto-camclose" id="' + p + 'camClose" title="' + t("ui.close") + '" data-shearphoto-lang-title="ui.close">×</a>' +
		'</div>' +
		'<div class="shearphoto-cam-stage">' +
		'<div class="shearphoto-camflash" id="' + p + 'CamFlash"></div>' +
		'<div class="shearphoto-cam-status" id="' + p + 'camStatus">' +
		'<i class="shearphoto-cam-spinner"></i>' +
		'<span data-shearphoto-lang="ui.camStarting">' + t("ui.camStarting") + '</span>' +
		'</div>' +
		'</div>' +
		'<div class="shearphoto-cambar">' +
		'<a href="javascript:;" class="shearphoto-setcam" id="' + p + 'setCam" data-shearphoto-lang="ui.switchCamera">' + t("ui.switchCamera") + '</a>' +
		'<a href="javascript:;" class="shearphoto-camok" id="' + p + 'CamOk" title="' + t("ui.camera") + '" data-shearphoto-lang-title="ui.camera"><span class="shearphoto-camok-inner"></span></a>' +
		'<span class="shearphoto-cam-spacer"></span>' +
		'</div>' +
		'</dialog>';

	return html;
}
/*--------------------------DOM 组装（buildDOM 拆分）结束-------------------------------------------------------------------------------*/

/*init 里的非中文语言包：等插件初始化完成后再加载，加载完再全局切换；不传或已注册时什么都不做*/
function applyInitLang(arg) {
	const code = arg.lang;
	if (!code || hasLang(code)) return;
	/*语言包加载失败不阻断 init，语言保持当前值*/
	applyLang(code).catch(noop);
}

/*插件加载完毕：先触发 ready 事件，再执行 init 里的 ready 回调，参数都是实例本身；回调异常不影响初始化，回调内销毁实例后不再继续*/
function fireReady(instance, arg) {
	const ready = arg.ready;
	const hasEvent = hasHookListener(instance, "ready");
	if (!hasEvent && !isFunction(ready)) return;
	if (hasEvent) instance.emit("ready", instance);
	if (instance._destroyed || !isFunction(ready)) return;
	invokeHook(ready, instance, instance);
}

/*初始化参数归一化：defaults 合并、类型归一、入口文案与移动端默认值；返回同一个 arg*/
function normalizeInitOptions(arg) {
	const defaults = window.shearphoto.defaults;
	let containerWidth;
	let rawImageTypes;
	let entryConfig;
	let key;
	for (key in defaults) {
		if (Object.prototype.hasOwnProperty.call(defaults, key) && arg[key] === undefined) {
			arg[key] = defaults[key];
		}
	}
	/*统一 imageTypes / excludeImageTypes 配置，最终白名单 = 支持类型 - 排除类型*/
	/*空数组是一次显式配置，表示所有类型都被排除；normalizeImageTypes 会把它归一成 false（全部允许），
	  这里必须保留空数组语义，否则 imageTypes: [] 会反向放开所有类型*/
	rawImageTypes = arg.imageTypes;
	arg.imageTypes = normalizeImageTypes(arg.imageTypes);
	if (isArray(rawImageTypes) && rawImageTypes.length === 0) {
		arg.imageTypes = [];
	}
	arg.excludeImageTypes = normalizeImageTypes(arg.excludeImageTypes);
	if (arg.excludeImageTypes) {
		arg.imageTypes = subtractImageTypes(arg.imageTypes === false ? DEFAULT_UP_TYPES : arg.imageTypes, arg.excludeImageTypes);
	}
	/*saveImgDimension 必填：数组长度决定上传数量，缺失或为空时直接报错，避免悄悄使用默认值*/
	if ((isNumber(arg.saveImgDimension) && (!isFinite(arg.saveImgDimension) || arg.saveImgDimension < 0)) ||
		(isString(arg.saveImgDimension) && arg.saveImgDimension.replace(RE_TRIM, "") === "") ||
		(isArray(arg.saveImgDimension) && arg.saveImgDimension.length === 0) ||
		(!isNumber(arg.saveImgDimension) && !isString(arg.saveImgDimension) && !isArray(arg.saveImgDimension))) {
		throw new Error(t("error.init.saveImgDimension"));
	}
	arg.saveImgDimension = normalizeSaveImgDimension(arg.saveImgDimension);
	arg.loadImgZip = normalizeLoadImgZip(arg.loadImgZip);
	/*最大档基准：只接受 output / native，其它值回退 defaults.baseTier*/
	if (arg.baseTier !== "output" && arg.baseTier !== "native") arg.baseTier = defaults.baseTier;
	/*特效与裁剪顺序：只接受 crop-first / effect-first，其它值回退 defaults.effectCropOrder*/
	arg.effectCropOrder = normalizeEffectCropOrder(arg.effectCropOrder, defaults.effectCropOrder);
	arg.saveImgQuality = normalizeQuality(arg.saveImgQuality);
	arg.selectImgSize = normalizePositiveNumber(arg.selectImgSize, "selectImgSize");
	arg.proportional = normalizeProportional(arg.proportional);
	arg.preview = normalizePreview(arg.preview);
	/*mobilePreview：auto / true 跟随全局 preview；未设置时用 defaults（默认 false，关闭移动端预览）；其它值按移动端自己的预览配置解析*/
	if (arg.mobilePreview === "auto" || arg.mobilePreview === true) {
		arg.mobilePreview = "auto";
	} else if (arg.mobilePreview === null) {
		arg.mobilePreview = defaults.mobilePreview;
	} else if (arg.mobilePreview !== false) {
		arg.mobilePreview = normalizePreview(arg.mobilePreview);
	}
	arg.min = normalizePositiveNumber(arg.min, "min");
	arg.max = normalizeMaxValue(arg.max);
	if (isNumber(arg.max) && arg.max < arg.min) arg.max = arg.min;
	arg.mobileBreakpoint = normalizePositiveNumber(arg.mobileBreakpoint, "mobileBreakpoint");
	arg.forceDevice = normalizeForceDevice(arg.forceDevice);
	arg.Border = normalizeNonNegativeNumber(arg.Border, "Border");
	arg.backgroundOpacity = normalizeOpacity(arg.backgroundOpacity, "backgroundOpacity");
	if (!isString(arg.backgroundColor)) arg.backgroundColor = defaults.backgroundColor;
	if (!isString(arg.BorderStyle)) arg.BorderStyle = defaults.BorderStyle;
	if (!isString(arg.BorderColor)) arg.BorderColor = defaults.BorderColor;
	/*编辑区尺寸只归一化一次；PC / 移动端四参数共用同一套 auto / 百分比 / 数字规则*/
	arg.scopeWidth = normalizeScopeSize(arg.scopeWidth, "scopeWidth", true);
	arg.scopeHeight = normalizeScopeSize(arg.scopeHeight, "scopeHeight", true);
	arg.mobileScopeWidth = normalizeScopeSize(arg.mobileScopeWidth, "mobileScopeWidth", true);
	arg.mobileScopeHeight = normalizeScopeSize(arg.mobileScopeHeight, "mobileScopeHeight", true);
	/*特效栏宽度：auto 由内容自动撑开，数字为像素，百分比以容器宽度为基准*/
	arg.effectsWidth = normalizeScopeSize(arg.effectsWidth, "effectsWidth", true);
	/*特效栏开关：PC 读 isEffects；移动端 mobileIsEffects 为 auto 时跟随 isEffects*/
	arg.isEffects = arg.isEffects !== false;
	if (arg.mobileIsEffects !== true && arg.mobileIsEffects !== false) arg.mobileIsEffects = "auto";
	/*记录原始尺寸，窗口变化时据此重新计算，避免百分比被反复解析成像素*/
	if (arg._spBaseWidth === undefined) {
		arg._spBaseWidth = arg.scopeWidth;
		arg._spBaseHeight = arg.scopeHeight;
		arg._spBasePreview = clonePreview(arg.preview);
	}
	/*视口尺寸一次 pass 只读一次，resolve / isMobile 共用*/
	const viewportSize = readViewportSize();
	const mobileLayout = isMobileLayout(arg, viewportSize);
	const widthSetting = mobileLayout ? arg.mobileScopeWidth : arg.scopeWidth;
	const heightSetting = mobileLayout ? arg.mobileScopeHeight : arg.scopeHeight;
	/*容器宽度只读一次，避免重复触发样式计算：
	  百分比/auto 宽度取容器可用布局宽度（clientWidth 口径，不含滚动条、不被组件外框撑大）*/
	containerWidth = getScopeContainerWidth(arg, null, mobileLayout);
	/*特效栏宽度只解析一次；auto 先记 0，等特效栏渲染后按实际内容宽度测量；
	   宽度上限为容器宽度的 20%，超出部分由 CSS 省略号截断*/
	arg._spEffectsWidth = arg.effectsWidth === "auto" ? 0 :
		clampEffectsWidth(resolveScopeValue(arg.effectsWidth, containerWidth), containerWidth);
	/*初始选图界面没有特效区和预览区：宽高按容器宽度解析并收进容器宽度上限*/
	const initialBase = containerWidth || readLayoutViewportWidth();
	const initialSize = resolveScopeSize(widthSetting, heightSetting, initialBase, initialBase);
	arg.scopeWidth = initialSize.width;
	arg.scopeHeight = initialSize.height;
	arg.mobileUI = mobileLayout;
	/*界面语言：已注册（含 zh）同步切换；未注册的非中文语言包等 init 完成后再加载*/
	if (arg.lang && hasLang(arg.lang)) shearphoto.setLang(arg.lang);
	if (!isString(arg.uploadUrl)) arg.uploadUrl = defaults.uploadUrl;
	arg.uploadUrl = arg.uploadUrl.replace(RE_TRIM, "");
	if (!isString(arg.pluginUrl) || !arg.pluginUrl) arg.pluginUrl = defaults.pluginUrl;
	arg.localSave = !!arg.localSave;
	arg.saveImgType = normalizeSaveImgType(arg.saveImgType) || normalizeSaveImgType(defaults.saveImgType) || "auto";
	/*三个入口的文案与显隐：文案就写在原来的显隐参数里，保持参数数量不变*/
	entryConfig = normalizeEntryConfig(arg.selectImage, t("ui.pickImage"));
	arg.selectImage = entryConfig.show;
	arg.selectImageText = entryConfig.text;
	entryConfig = normalizeEntryConfig(arg.camera, t("ui.takePhoto"));
	arg.camera = entryConfig.show;
	arg.cameraText = entryConfig.text;
	entryConfig = normalizeAlbumConfig(arg.album, t("ui.fromAlbum"), t("tip.albumPick"));
	arg.album = entryConfig.list;
	arg.albumShow = entryConfig.show;
	arg.albumText = entryConfig.text;
	/*记录文案是否来自默认值：之后 ImportAlbum 换列表时要按当前语言重刷，不能写回初始化时的中文*/
	arg._albumTextIsDefault = entryConfig.text === t("ui.fromAlbum");
	/*弹窗标题并入 album 配置，不再单独占用顶层参数*/
	arg.albumTitle = entryConfig.title;
	arg._albumTitleIsDefault = entryConfig.title === t("tip.albumPick");
	arg.hideSaveAndAgain = !!arg.hideSaveAndAgain;
	arg.hideRotateAndZoom = !!arg.hideRotateAndZoom;
	arg.isStretchCrop = arg.isStretchCrop !== false;
	arg.mobileIsStretchCrop = followsGlobal(arg.mobileIsStretchCrop) ? "auto" : arg.mobileIsStretchCrop !== false;
	arg.mobilePinch = arg.mobilePinch !== false;
	arg.loadTip = !!arg.loadTip;
	arg.roundCrop = !!arg.roundCrop;
	if (arg.mobileRoundCrop !== true && arg.mobileRoundCrop !== false && arg.mobileRoundCrop !== "auto") {
		arg.mobileRoundCrop = defaults.mobileRoundCrop;
	}
	if (arg.mobilePreviewRound !== true && arg.mobilePreviewRound !== false && arg.mobilePreviewRound !== "auto") {
		arg.mobilePreviewRound = defaults.mobilePreviewRound;
	}
	return arg;
}

/*bindUI 第 1 段：按 hide* 参数移除节点，设置起始步骤与 arg.UpFun*/
function prepareUI(instance) {
	const this_ = instance;
	const arg = instance.arg;
	const dom = instance.dom;
	/*按参数先移除不需要的节点，后续绑定遇到空节点由 on 统一跳过*/
	if (arg.hideSaveAndAgain && dom.saveShear && dom.saveShear.parentNode) {
		/*按钮外层容器只包含这两个按钮，整块移除避免留下空白占位*/
		removeNode(dom.saveShear.parentNode);
		dom.againIMG = dom.saveShear = null;
	}
	if (arg.hideRotateAndZoom) {
		removeNode(dom.LeftRotate);
		removeNode(dom.RightRotate);
		/*整组移除，放大镜按钮不能单独留在工具栏里*/
		removeNode(dom.ZoomGroup || dom.ZoomDist);
		dom.LeftRotate = dom.RightRotate = dom.ZoomGroup = dom.ZoomOut = dom.ZoomIn = dom.ZoomDist = dom.ZoomBar = null;
		arg.ZoomDist = arg.ZoomBar = false;
	}
	arg.UpFun || (arg.UpFun = function() {
		this_.MoveDiv && isFunction(this_.MoveDiv.DivWHFun) && this_.MoveDiv.DivWHFun();
	});

}

/*bindUI 第 2 段：保存、左右旋转、缩放、重来的工具条事件*/
function bindToolbar(instance) {
	const this_ = instance;
	const arg = instance.arg;
	const dom = instance.dom;
	instance.addEvent(dom.saveShear, "click", function() {
		this_.SendServer(arg.extraParams);
	});
	instance.addEvent(dom.LeftRotate, "click", function() {
		this_.Rotate("left");
	});
	instance.addEvent(dom.RightRotate, "click", function() {
		this_.Rotate("right");
	});
	instance.addEvent(dom.ZoomOut, "click", function() {
		this_.Zoom(1 / 1.2);
	});
	instance.addEvent(dom.ZoomIn, "click", function() {
		this_.Zoom(1.2);
	});
	instance.addEvent(dom.againIMG, "click", function() {
		if (this_._saving) return;
		this_.again();
		this_.pointhandle(3e3, 10, t("tip.cancelled"), 2, TIP_COLORS.info, "#fff");
	});

}

/*bindUI 第 3 段：选图上传器与上传结果回调*/
function createUploader(instance) {
	const this_ = instance;
	const arg = instance.arg;
	const dom = instance.dom;
	let up;
	let upfileInput;
	/*不依赖 HTMLFormElement 的命名属性：部分 Safari 版本对表单内嵌 <a> 的文件控件
	  存在解析/命名访问差异，直接从选图节点取 input，避免 init 在这里中断*/
	upfileInput = dom.selectImage && dom.selectImage.getElementsByTagName
		? dom.selectImage.getElementsByTagName("input")[0]
		: null;
	up = instance.up = new window.shearphoto.frameUpImg({
		FORM: dom.form,
		upfile: upfileInput,
		accept: getImageAccept(arg.imageTypes),
		instance: this_,
		erro: function(msg) {
			this_.pointhandle(3e3, 10, msg, 0, TIP_COLORS.error, "#fff");
		},
		fileClick: function() {
			this_.pointhandle(-1);
		},
		preced: function(fun) {
			dom.photoalbum.style.display = "none";
			this_.closeCamera();
			this_.pointhandle(0, 10, t("tip.loading"), 1, TIP_COLORS.wait, "#fff", fun);
			markPointLang(this_, "tip.loading");
		}
	});
	up.run(function(data, True) {
		True || (data = window.shearphoto.JsonString.StringToJson(data));
		if (data === false) {
			tipWithLang(this_, "error.backend.env", { hideBar: true });
			return;
		}
		if (data["erro"]) {
			this_.SendUserMsg(t("error.prefix") + data["erro"], 5e3, 0, TIP_COLORS.error, "#fff", true, true);
			return;
		}
		this_.run(data["success"]);
	});

	return up;
}

/*拍照弹窗优先进入顶层：dialog.showModal 不受父级 z-index / transform 影响，确保不会被页面内容盖住*/
function showCameraBox(box) {
	if (!box) return;
	box.style.display = "";
	if (isFunction(box.showModal)) {
		if (box.open) return;
		try {
			box.showModal();
			return;
		} catch (error) {
			/*showModal 异常（嵌套 dialog 等）时降级为普通弹层，确保拍照界面能打开*/
		}
	}
	/*不支持 dialog 的老浏览器降级为普通弹层，仍用最高层级兜底*/
	if (box.className.indexOf("shearphoto-cam-fallback") < 0) box.className += " shearphoto-cam-fallback";
	box.style.display = "block";
}

/*关闭拍照弹窗：dialog 走原生 close，失败或降级模式都强制隐藏*/
function hideCameraBox(box) {
	if (!box) return;
	if (isFunction(box.close)) {
		if (box.open) {
			try {
				box.close();
				return;
			} catch (error) {
				box.removeAttribute("open");
			}
		} else if (box.className.indexOf("shearphoto-cam-fallback") < 0) {
			return;
		}
	}
	if (box.className.indexOf("shearphoto-cam-fallback") >= 0) {
		box.className = box.className.replace(/\s*shearphoto-cam-fallback\s*/g, " ").trim();
	}
	box.style.display = "none";
}

/*摄像头启动状态：启动中在预览区显示提示并禁用快门，首帧就绪后才允许拍照*/
function setCameraBusy(instance, busy) {
	const dom = instance.dom;
	if (!dom) return;
	const status = dom.camStatus;
	const shutter = dom.CamOk;
	if (status && status.classList) {
		if (busy) {
			status.classList.add("shearphoto-cam-on");
		} else {
			status.classList.remove("shearphoto-cam-on");
		}
	}
	if (shutter && shutter.classList) {
		if (busy) {
			shutter.classList.add("shearphoto-cam-busy");
		} else {
			shutter.classList.remove("shearphoto-cam-busy");
		}
	}
}

/*释放当前相机流与预览，不改变拍照弹窗显隐；重复打开入口时先调用它*/
function releaseCamera(instance) {
	if (!instance) return;
	const camera = instance.camera;
	instance.camera = null;
	try {
		if (camera) camera.close();
	} finally {
		/*相机已释放，启动态必须复位，下次打开才是“正在启动摄像头”*/
		setCameraBusy(instance, false);
	}
}

/*bindUI 第 4 段：拍照入口与无摄像头环境兜底*/
function bindCameraUI(instance, up) {
	const arg = instance.arg;
	const dom = instance.dom;
	/*非安全环境（如局域网 HTTP 的手机）没有 getUserMedia，
	手机 / 平板等触屏设备用带 capture 的文件输入直接盖在拍照按钮上，真实点击唤起系统相机；
	Windows 桌面浏览器不认 capture 属性，统一按桌面处理，HTTP 下直接隐藏拍照入口*/
	const noCamera = window.isSecureContext === false || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia,
		isTouch = (isCoarsePointer(window) || (navigator.maxTouchPoints || 0) > 0) && !/Windows/i.test(navigator.userAgent || "");
	if (arg.camera === false) {
		/*主动关闭拍摄照片功能*/
		dom.camerasImage.style.display = "none";
	} else if (noCamera && isTouch) {
		const camInput = document.createElement("input");
		camInput.type = "file";
		/*可选类型与内置选图保持一致，同样跟随 imageTypes*/
		/*imageAccept 是 buildDOM 的局部变量，这里必须重新计算，否则 HTTP + 触摸设备
		  （真实 iPhone 局域网访问）会在此处抛 ReferenceError，init 永远停在加载层*/
		camInput.accept = getImageAccept(arg.imageTypes);
		camInput.setAttribute("capture", "environment");
		camInput.setAttribute("name", "CamFile");
		camInput.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer;z-index:3;";
		instance.addEvent(camInput, {
			click: function(e) {
				e.stopPropagation && e.stopPropagation();
			},
			change: function() {
				if (camInput.files && camInput.files.length) {
					up.Upsubmit(camInput);
				}
				camInput.value = "";
			}
		});
		dom.camerasImage.appendChild(camInput);
		instance.camInput = camInput;
	} else if (noCamera) {
		/*桌面端 HTTP 等环境无法调用摄像头，直接隐藏拍照入口*/
		dom.camerasImage.style.display = "none";
	}
	if (arg.selectImage === false) {
		/*主动关闭选择照片功能*/
		dom.selectImage.style.display = "none";
	}

	return noCamera;
}

/*bindUI 第 5 段：相册滚动、入口、相册/拍照弹窗事件*/
function bindAlbumUI(instance, noCamera) {
	const this_ = instance;
	const dom = instance.dom;
	const albumList = dom.albumList,
		albumScroll = dom.albumScroll,
		albumThumb = albumScroll && albumScroll.getElementsByTagName("i")[0];
	/*移动端系统滚动条默认隐藏，用自定义轨道/滑块保证相册始终能看出可滚动*/
	instance._updateAlbumScroll = function() {
		if (!albumList || !albumScroll || !albumThumb) return;
		const scrollable = albumList.scrollHeight - albumList.clientHeight;
		let trackH;
		let thumbH;
		let maxTop;
		if (scrollable <= 1) {
			albumScroll.style.display = "none";
			return;
		}
		albumScroll.style.display = "block";
		trackH = albumScroll.clientHeight;
		if (!(trackH > 0)) return;
		thumbH = Math.max(24, Math.round(trackH * albumList.clientHeight / albumList.scrollHeight));
		albumThumb.style.height = thumbH + "px";
		maxTop = Math.max(0, trackH - thumbH);
		albumThumb.style.top = Math.round(albumList.scrollTop / scrollable * maxTop) + "px";
	};
	if (albumList) instance.addEvent(albumList, "scroll", instance._updateAlbumScroll);
	bindAlbumItems(this_);
	/*相册列表为空时隐藏相册入口，剩余入口由 CSS 弹性布局自动居中*/
	syncAlbumEntry(this_);
	instance.addEvent(dom.PhotoLoading, "click", function() {
		dom.photoalbum.style.display = "block";
		refreshAlbumView(this_);
	});
	instance.addEvent(dom.close, "click", function() {
		dom.photoalbum.style.display = "none";
	});
	/*打开拍照弹窗并启动摄像头：入口点击与拍照失败后的自动重试共用同一流程*/
	const openCameraView = function() {
		/*重复点击拍照入口时先释放旧流，但保持弹窗打开，避免 close/showModal 事件竞态*/
		releaseCamera(this_);
		showCameraBox(dom.CamBox);
		/*摄像头启动完成前不允许拍照，预览区同时提示“正在启动摄像头”*/
		setCameraBusy(this_, true);
		this_.camera = new window.shearphoto.Camera(dom.CamFlash, {
			width: 1920,
			height: 1440,
			quality: 0.95
		});
		this_.camera.open(function(err) {
			if (err) {
				/*关闭弹窗/切后台触发的取消由关闭流程收尾，不再重复提示错误*/
				if (err.code === CAMERA_CANCEL_CODE) return;
				/*启动失败就关掉拍照弹窗，快门不会被点到*/
				this_.closeCamera();
				this_.SendUserMsg(t("error.cam.open") + (err.message || err), 5e3, 0, TIP_COLORS.error, "#fff", true, true);
				return;
			}
			setCameraBusy(this_, false);
		});
	};
	/*拍照结果统一收口：成功进入裁剪管线；失败提示并自动重开相机，用户可直接重拍*/
	const finishShot = function(loadToken, shot) {
		if (this_._destroyed || loadToken !== this_._loadToken) return;
		const source = shot && shot.blob;
		if (!source) {
			tipWithLang(this_, "error.cam.capture", { duration: 3e3 });
			/*弹窗已随快门关闭；仍停在选图流程且没有新相机会话时才重开，避免打断后续操作*/
			if (!this_.camera) openCameraView();
			return;
		}
		this_.HTML5.ImagesType = "image/jpeg";
		this_.loadCapturedImage(source);
	};
	instance.addEvent(dom.camerasImage, "click", function() {
		if (noCamera) {
			/*移动端由上面的相机输入框接管；桌面端 HTTP 无法调用摄像头，给出明确提示*/
			if (this_.camInput) {
				this_.camInput.click();
			} else {
				tipWithLang(this_, "error.cam.insecure", { duration: 6e3, hideBar: true });
			}
			return;
		}
		openCameraView();
	});
	instance.addEvent(dom.CamOk, "click", function() {
		const loadToken = this_._loadToken;
		/*首帧未到时拍照只会得到黑图，这里直接忽略*/
		if (!this_.camera || !this_.camera.ready) return;
		/*snapBlob 同步抓取当前帧后异步编码；直接产出 Blob，避免 dataURL 大字符串与二次转 Blob*/
		const shotTask = this_.camera.snapBlob();
		this_.closeCamera();
		shotTask.then(function(shot) {
			finishShot(loadToken, shot);
		}, function() {
			finishShot(loadToken, false);
		});
	});
	instance.addEvent(dom.setCam, "click", function() {
		if (!this_.camera) return;
		/*切换摄像头要重新启动，期间同样禁止拍照*/
		setCameraBusy(this_, true);
		this_.camera.switchCamera(function(err) {
			if (err) {
				/*关闭弹窗/切后台触发的取消由关闭流程收尾，不再提示切换失败*/
				if (err.code === CAMERA_CANCEL_CODE) return;
				/*切换失败就关掉拍照弹窗，快门不会被点到*/
				this_.closeCamera();
				this_.SendUserMsg(t("error.cam.switch") + (err.message || err), 3e3, 0, TIP_COLORS.error, "#fff", false);
				return;
			}
			setCameraBusy(this_, false);
		});
	});
	const closeCameraBox = function() {
		this_.closeCamera();
	};
	instance.addEvent(dom.camClose, "click", closeCameraBox);
	/*Esc 取消时立即释放；dialog 的 close 事件异步到达，若期间弹窗已重新打开则忽略迟到的关闭*/
	instance.addEvent(dom.CamBox, {
		cancel: closeCameraBox,
		close: function() {
			if (dom.CamBox && dom.CamBox.open) return;
			closeCameraBox();
		}
	});
	/*页面隐藏/卸载时关闭摄像头弹窗并释放流，回来后从选图界面重新进入*/
	if (this_.arg.camera !== false && !noCamera) {
		instance.addEvent(document, "visibilitychange", function() {
			if (document.visibilityState === "hidden") this_.closeCamera();
		});
		instance.addEvent(window, "pagehide", function() {
			this_.closeCamera();
		});
	}

}

/*载图解码完成：进入编辑界面并显示图片，显示完成后再触发 afterLoad 钩子。
  截框预设、单图遮罩、预览、拖拽组件、工具栏与首次响应式布局都在这里，
  run 的 onload 只负责令牌校验与来源替换*/
function enterEditStage(instance, arg, image, relatImgUrl, done, loadToken, skipAfterLoad) {
	arg.ImgMain.src = relatImgUrl;
	instance.ImgScales = StageGeometry.scale(image.width, image.height);
	/*未压缩单图模式：原图尺寸 = 解码尺寸；双图模式已有探测尺寸，不覆盖*/
	if (!(instance.HTML5.originalWidth > 0 && instance.HTML5.originalHeight > 0)) {
		instance.HTML5.originalWidth = image.naturalWidth || image.width || 0;
		instance.HTML5.originalHeight = image.naturalHeight || image.height || 0;
	}
	/*GIF 未走压缩探测时从当前原图补齐；压缩 GIF 已在探测阶段记下原图尺寸，保留不被预览尺寸覆盖*/
	if ((instance._gifSource || instance._gifRemoteUrl) && !(instance._gifOriginalWidth > 0 && instance._gifOriginalHeight > 0)) {
		instance._gifOriginalWidth = Math.max(0, Math.round(safeParseFloat(image.naturalWidth || image.width) || 0));
		instance._gifOriginalHeight = Math.max(0, Math.round(safeParseFloat(image.naturalHeight || image.height) || 0));
	}
	instance.min = arg.min;
	instance.BoxW = arg.scope.offsetWidth;
	instance.BoxH = arg.scope.offsetHeight;
	/*MaxMinLimit 读的是图片元素的 width / height，实例作为第二个参数传入*/
	instance.MaxMinLimit.call(image, instance);
	instance.Border = arg.Border;
	instance.Mdouble = StageGeometry.borderDouble(arg.Border);
	/*百分比宽高按当前截图区宽度换算并夹紧；纯数字配置走原固定像素逻辑*/
	const preset = resolveResponsiveCropSize(arg, instance.BoxW, instance.BoxH, instance.ImgWidth, instance.ImgHeight, instance.min) ||
		resolveCropPreset(arg.proportional, instance.BoxW);
	let W;
	let H;
	W = CropBox.inner(preset[0], instance.Mdouble);
	H = CropBox.inner(preset[1], instance.Mdouble);
	instance.formW = W = Math.round(W);
	instance.formH = H = Math.round(H);
	instance.formAllW = CropBox.outer(W, instance.Mdouble);
	instance.formAllH = CropBox.outer(H, instance.Mdouble);
	setPreviewWH(instance, instance.artworkW, instance.artworkH);
	instance.formParent = arg.form.offsetParent;
	instance.et();
	resetCropHookState(instance);
	/*初始布框会多次调用 MovePhoto，先静默，到 ResponsiveLayout 后再统一通知一次*/
	instance._cropQuiet = true;
	instance.setinitial(arg);
	/*进入编辑状态才切换成单图遮罩，选图界面继续沿用原黑遮罩外观*/
	setCropMaskActive(instance, true);
	/*记录当前预览图地址，断点切换重建预览节点时直接复用，GIF / 特效后的地址也不会丢*/
	instance._previewImgUrl = relatImgUrl;
	/*预览 DOM 延迟到真正载图后创建；PC 用全局 preview，移动端按 mobilePreview 覆盖后的配置解析*/
	if (!instance.preview.dom) {
		const mobileLayout = !!arg.mobileUI;
		const previewBase = previewBaseFor(arg, mobileLayout);
		if (isArray(previewBase) && previewBase.length > 0) {
			const previewWidget = instance.dom && instance.dom.root ? instance.dom.root.parentNode : null;
			/*百分比预览按稳定布局宽度算基准，容器布局只测一次，结果同时给预览基准和兜底宽度复用*/
			const containerInfo = measureContainerLayoutWidth(arg.container, previewWidget);
			const layoutWidth = previewPercentFlag(instance, previewBase) ?
				measureLayoutWidth(containerInfo, mobileLayout) : 0;
			const previewLayoutWidth = layoutWidth > 0 ? layoutWidth :
				getScopeContainerWidth(arg, previewWidget, mobileLayout, containerInfo);
			const previewPixels = previewLayout({ preview: clonePreview(previewBase), mobileUI: mobileLayout },
				previewLayoutWidth, arg.scopeHeight);
			if (previewPixels.sizes.length > 0) arg.preview = previewPixels.sizes;
			instance.preview.run(arg, instance);
		} else {
			arg.preview = [];
		}
		instance._previewBase = previewBase;
	}
	/*预览关闭时没有预览 DOM，不调用 open_ 做中间态布局，后续 ResponsiveLayout 统一同步宽度*/
	if (instance.preview.dom) {
		instance.preview.handle({
			left: false,
			top: false,
			formAllW: instance.formAllW,
			formAllH: instance.formAllH,
			TF: true,
			imgUrl: relatImgUrl,
			styleR: false,
			R: false,
			HTML3D: instance.HTML5
		}, true, arg);
	}
	const str = instance.MoveDiv = new window.shearphoto.MoveDiv();
	str._size_(arg.relat);
	str.selectionempty = instance.selectionempty;
	str.HTML5 = instance.HTML5;
	str.run({
		to: new Array(arg.form),
		form: instance.formParent,
		MoveWidth: instance.relatW,
		MoveHeight: instance.relatH,
		shifting: new Array(),
		center: 1,
		centerFront: function() {
			return [instance.relatW, instance.relatH];
		},
		DivDownFun: function(t) {
			t.arg.MoveWidth = instance.relatW;
			t.arg.MoveHeight = instance.relatH;
			t.DivW = CropBox.outer(instance.formW, instance.Mdouble);
			t.DivH = CropBox.outer(instance.formH, instance.Mdouble);
		},
		centerfun: function(l, t, tt) {
			instance.formLeft = l;
			instance.formTop = t;
			instance.MovePhoto(false, 0, 0);
			tt.arg.MoveWidth = instance.relatW;
			tt.arg.MoveHeight = instance.relatH;
			tt.DivW = CropBox.outer(instance.formW, instance.Mdouble);
			tt.DivH = CropBox.outer(instance.formH, instance.Mdouble);
		},
		zIndex: 100,
		MoveFun: function(iL, iT) {
			instance.formLeft = iL;
			instance.formTop = iT;
			/*同步记录当前位置，缩放图片时才能原样保持，而不是跳回上一次的位置*/
			instance.saveL = iL + instance.relatL;
			instance.saveT = iT + instance.relatT;
			instance.MovePhoto(true, 0, 0);
		}
	});
	instance.MoveDivEve = str.delDownEve.bind(str);
	/*交给 CSS 决定布局：桌面 flex、移动端 grid*/
	arg.Shearbar.style.display = "";
	arg.SelectBox.style.visibility = "hidden";
	instance.zoom();
	/*载图进入编辑界面：按特效栏/预览占位重新收缩一次，初始界面不预留这些宽度；
	  这里先保持静默，等 afterLoad 通过后再统一通知初始裁剪位置，避免 afterLoad 中止或重入时先弹出 cropChange*/
	instance.ResponsiveLayout();
	/*图片已在截图区显示：此时触发 afterLoad，只做通知；钩子重入时跳过本轮后续通知与回调*/
	instance.notifyAfterLoad(image, skipAfterLoad);
	if (loadAborted(instance, loadToken)) return;
	instance._cropQuiet = false;
	instance.refreshPreview();
	if (loadAborted(instance, loadToken)) return;
	if (arg.loadTip) {
		instance.pointhandle(2e3, 10, t("tip.dragHint"), 3, TIP_COLORS.success, "#fff");
	} else {
		/*不显示导入成功提示时，顺手收起“正在创建截图环境”的加载提示*/
		instance.pointhandle(-1, 0, "");
	}
	if (isFunction(done)) done(image);
}

/*载图失败：清掉上一轮残留的冻结标记与原图包，提示、统一上报并回调 done(false)*/
function handleRunError(instance, relatImgUrl, done, options) {
	const config = isObject(options) ? options : {};
	const detail = { url: errorUrlText(relatImgUrl) };
	if (config.reason) detail.reason = config.reason;
	/*新图没载入成功：丢弃本轮登记的原图/预览/特效字段，避免保存时误用为基准*/
	instance.releaseMemory({ fail: true });
	instance.pointhandle(config.tipDuration || 0, 10, config.tip || t("error.image.read"), 0, TIP_COLORS.error, "#fff");
	instance.emitError("load", config.code || "LOAD_ERROR", config.message || t("error.image.readDetail"), detail);
	if (isFunction(done)) done(false);
}

/*载图解码完成后的 GIF 首帧冻结：返回本轮可用的图片地址。
  afterLoad 钩子在图片进入截图区显示后执行，见 enterEditStage*/
/*加载流程是否已被取消：销毁、重选或重新 run 都会让令牌失效*/
function loadAborted(instance, loadToken) {
	return !instance.arg || instance._destroyed || loadToken !== instance._loadToken;
}

function resolveLoadedSource(instance, image, relatImgUrl, loadToken) {
	/*GIF 强制静态时用首帧替换源：直接 canvas.toBlob 得静态 PNG Blob，再统一建 Blob URL*/
	if (instance._freezeGifFirstFrame) {
		instance._freezeGifFirstFrame = false;
		return freezeGifFirstFrameBlob(image, relatImgUrl).then(function(frozen) {
			if (loadAborted(instance, loadToken)) return null;
			return applyFrozenGifFrame(instance, image, frozen);
		});
	}
	return relatImgUrl;
}

/*拉伸手柄按下处理器：每次手柄共用实例状态 + 固定配置，按 D3 用 class 承载，监听器只创建一次*/
class CropResizeDownHandler {
	constructor(this_, name) {
		this._this = this_;
		this._cfg = RESIZE_HANDLES[name];
	}
	handleEvent(event) {
		const this_ = this._this;
		const cfg = this._cfg;
		const gesture = dragGestureStart(this_, event);
		if (!gesture) return false;
		if (!gesture.active) {
			finishDrag(this_);
			return false;
		}
		const W = this_.formAllW;
		const H = this_.formAllH;
		const left = this_.formLeft;
		const top = this_.formTop;
		const maxW = resizeMaxSpace(cfg.maxW, left, top, W, H, this_.relatW, this_.relatH);
		const maxH = resizeMaxSpace(cfg.maxH, left, top, W, H, this_.relatW, this_.relatH);
		this_.PointerShape(cfg.cursor);
		attachDragMove(this_, this_.DomMove(this_, gesture.clientX - cfg.pnw * W, gesture.clientY - cfg.pnh * H, cfg, maxW, maxH));
		return false;
	}
}

/*缩放条轨道事件处理器：鼠标与触摸共用同一实例，按事件类型分发到共享函数，状态放在 zoom state 上*/
class ZoomTrackHandler {
	constructor(state) {
		this._state = state;
	}
	handleEvent(event) {
		const state = this._state;
		const type = event.type;
		if (type === "mousedown" || type === "touchstart") zoomTrackStart(state, event);
		else if (type === "mousemove" || type === "touchmove") zoomTrackMove(state, event);
		else if (type === "mouseup" || type === "touchend" || type === "touchcancel") zoomEndTrackDrag(state, event);
		else if (type === "blur") zoomStopTrackDrag(state);
	}
}

/*缩放条拖动共享函数：原 zoom() 内闭包按 D3 提升为顶层函数，每次缩放的独立状态通过 state 显式传入*/
function zoomPoint(event) {
	if (event && event.touches) return event.touches.length ? event.touches[0] : null;
	return event || null;
}

function zoomApplyTrackPoint(state, point) {
	const zoom = state.zoom;
	const rect = state.trackRect || state.track.getBoundingClientRect();
	const barWidth = state.barWidth;
	const maxL = Math.max(0, zoom.ReckonWH.W - barWidth);
	let L = point.clientX - rect.left - barWidth / 2;
	const top = state.barTop;
	L = L < 0 ? 0 : (L > maxL ? maxL : L);
	/*走统一的位置写入，兼容 translate3d 与 left 两种模式，避免直接改 left 造成偏移叠加*/
	zoom.HTML5.setLT(state.Draggable, L + "px", top + "px");
	zoomMoveFun(state, L);
}

function zoomStopTrackDrag(state) {
	const trackDrag = state.trackDrag;
	if (!trackDrag) return;
	const handler = state.handler;
	const instance = state.this_;
	let i;
	for (i = 0; i < trackDrag.moves.length; i++) instance.delEvent(document, trackDrag.moves[i], handler);
	for (i = 0; i < trackDrag.ends.length; i++) {
		instance.delEvent(document, trackDrag.ends[i], handler);
	}
	instance.delEvent(window, "blur", handler);
	state.trackRect = null;
	state.trackDrag = null;
}

function zoomEndTrackDrag(state, event) {
	if (state.trackDrag && event) {
		const point = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0] : event;
		if (point && isNumber(point.clientX)) zoomApplyTrackPoint(state, point);
	}
	zoomStopTrackDrag(state);
}

function zoomTrackMove(state, event) {
	const instance = state.this_;
	if (!state.trackDrag || instance.pinchActive || instance._saving) return;
	const point = zoomPoint(event);
	let now;
	if (!point) return;
	event.cancelable && event.preventDefault && event.preventDefault();
	now = Date.now();
	if (now - state.trackLast < 15) return;
	state.trackLast = now;
	zoomApplyTrackPoint(state, point);
}

function zoomTrackStart(state, event) {
	const instance = state.this_;
	const target = event.target || event.srcElement;
	const point = zoomPoint(event);
	let i;
	if (!point || target === state.Draggable || instance.pinchActive || instance._saving) return;
	/*正在拖动截框或手柄时，第二根手指不要再来抢滑块*/
	if (instance.DomMoveEve || (instance.MoveDiv && instance.MoveDiv.DomMoveEve)) return;
	if (event.touches && event.touches.length > 1) return;
	event.cancelable && event.preventDefault && event.preventDefault();
	zoomStopTrackDrag(state);
	state.trackRect = state.track.getBoundingClientRect();
	zoomApplyTrackPoint(state, point);
	state.trackLast = Date.now();
	state.trackDrag = event.touches
		? { moves: ["touchmove"], ends: ["touchend", "touchcancel"] }
		: { moves: ["mousemove"], ends: ["mouseup"] };
	instance.addEvent(document, state.trackDrag.moves[0], state.handler);
	for (i = 0; i < state.trackDrag.ends.length; i++) instance.addEvent(document, state.trackDrag.ends[i], state.handler);
	instance.addEvent(window, "blur", state.handler);
}

function zoomUnbindTrack(state) {
	zoomStopTrackDrag(state);
	state.this_.delEvent(state.track, "mousedown", state.handler);
	state.this_.delEvent(state.track, "touchstart", state.handler);
}

function zoomMoveFun(state, L) {
	const this_ = state.this_;
	const bisect = state.bisect;
	const zoom = state.zoom;
	const Draggable = state.Draggable;
	let schedule;
	if (L < bisect) schedule = Math.round(state.Zoomout * L + 10) / 100;
	else schedule = Math.round(L * state.magnify - 100) / 100;
	let W = Math.round(this_.artworkW * schedule),
		H = Math.round(this_.artworkH * schedule);
	W < state.MW && (W = state.MW, H = Math.round(W / this_.ImgScales));
	H < state.MH && (H = state.MH, W = Math.round(H * this_.ImgScales));
	const IMGWH = this_.ImgRotateFun(W, H);
	this_.ImgWidth = IMGWH[0];
	this_.ImgHeight = IMGWH[1];
	setImageSize(this_.arg, W, H);
	setPreviewWH(this_, W, H);
	this_.setinitial(this_.arg, true);
	/*移动端轨道加高到 40px 后，拖动仍只允许横向；纵向强制居中，
	  否则手指上下滑动会把蓝色滑块拖离轨道*/
	zoom.HTML5.setLT(Draggable, L + "px", state.barTop + "px");
}

function zoomDivDownFun(this_, state) {
	const instance = state.this_;
	instance.saveL = instance.formLeft + instance.relatL;
	instance.saveT = instance.formTop + instance.relatT;
}

/*缩放条统一解绑：原 zoomEve 闭包提升为共享函数，从实例的 _zoomState 读取本次缩放状态*/
function zoomCleanup() {
	const state = this._zoomState;
	if (!state) return;
	this._zoomState = null;
	const zoom = state.zoom;
	zoom.delDownEve();
	if (zoom.eveMold) unbindDrag(zoom);
	zoomUnbindTrack(state);
}

class shearphoto {
	constructor() {
		this.transform = this.DomMoveEve = this.DomUpEve = this.MoveDivEve = this.zoomEve = this.eveMold = false;
		this.pinchActive = false;
		this.pinchState = false;
		this.DivDownEVe = {};
		this._events = {};
		/*没有 cropChange 钩子时跳过整套裁剪钩子计算*/
		this._cropHookActive = false;
		/*GIF 原图像素尺寸：压缩预览只用于显示，裁剪钩子与保存链都以原图尺寸为画布基准*/
		this._gifOriginalWidth = this._gifOriginalHeight = 0;
		this._gifPreviewPackage = false;
		/*通过实例 addEvent 绑定的 DOM 监听统一登记，destroy 时逐个解绑，避免卸载后仍持有回调*/
		this._domEvents = [];
		this._pointToken = 0;
		this._cropMaskToken = 0;
		this._saving = false;
		this._saveToken = 0;
		/*自定义 complete 返回 false 时保留的特效名：下一次保存完成后按名字清掉*/
		this._keepEffectNames = [];
		this._effectBusy = false;
		this._busyLocked = false;
		this._loadToken = 0;
		this._responsiveFrame = null;
		this._syncEffectsFrame = null;
		this.uid = ++shearphotouid;
		/*随机后缀，避免与用户页面已有 id 冲突*/
		this.idPrefix = `shearphoto-${this.uid}_${Math.random().toString(36).slice(2, 7)}_`;
		this.transformFun();
		/*Selection 对象每个 window 唯一，构造时缓存；没有选区时不做清除操作，避免每帧 mousemove 空跑 API*/
		const selection = window.getSelection ? window.getSelection() : null;
		this.selectionempty = function() {
			if (selection && selection.rangeCount) selection.removeAllRanges();
		};
		this.MyAjax = new window.shearphoto.MyAjax();
		/*每个实例独占 HTML5 / preview，避免多实例共享状态*/
		this.HTML5 = shearClone(window.shearphoto.prototype.HTML5);
		this.HTML5.canvas = false;
		this.HTML5.Images = false;
		this.HTML5.ImagesType = "image/jpeg";
		this.HTML5.lock = false;
		this.HTML5.BOLBID = false;
		this.HTML5.BOLBIDBlob = false;
		/*原图真身与地址：originalSource 为可加载地址（objectURL/远端 URL），originalPackage 为原图包指针*/
		this.HTML5.originalSource = false;
		this.HTML5.originalObjectUrl = false;
		this.HTML5.originalPackage = false;
		this.HTML5.previewPackage = false;
		this.HTML5.originalWidth = 0;
		this.HTML5.originalHeight = 0;
		/*压缩预览（仅 loadImgZip 命中时存在）：独立 Blob 与其 objectURL*/
		this.HTML5.previewBlob = false;
		this.HTML5.previewObjectUrl = false;
		this.HTML5.separateOriginal = false;
		/*一次性交付：openImageSource 写入，run 消费*/
		this.HTML5.pendingDelivery = false;
		this.HTML5.Aclick = false;
		this.HTML5.artwork = false;
		this.HTML5.effectCache = new Map();
		/*特效任务版本号：换图、重选、销毁时递增，丢弃旧图片的迟到结果*/
		this.HTML5.effectToken = 0;
		this.preview = shearClone(window.shearphoto.prototype.preview);
		resetPreviewCaches(this.preview);
		this.preview.dom = false;
		this.preview.domWidth = 0;
		this.preview.domimg = false;
		this.preview.WH = [];
		this.preview.arg = false;
		this.preview._arg = false;
		this.preview._main = false;
		this.preview._clipNodes = null;
	}
	transformFun() {
		const Imgstyle = document.body.style,
			arr = new Array("MsTransform", "MozTransform", "WebkitTransform", "msTransform", "OTransform", "transform");
		for (let i = 0; i < arr.length; i++) {
			if (arr[i] in Imgstyle) {
				this.transform = arr[i];
				break;
			}
		}
	}
	_ieexchange_() {
		const this_ = this;

		function e(a, b) {
			const exchange = new Array(this_[a], this_[b]);
			this_[a] = exchange[1];
			this_[b] = exchange[0];
		}
		e("ImgWidth", "ImgHeight");
	}
	/*按当前旋转角度返回逻辑尺寸；90 / 270 时同步写入旋转补偿平移*/
	ImgRotateFun(W, H) {
		const IfRotate = this.rotate;
		if (IfRotate === 90 || IfRotate === 270) {
			const offset = StageGeometry.rotateOffset(W, H, IfRotate) + "px",
				arg = this.arg,
				str = `translate(${offset},${offset})`;
			arg.ImgMain.style[this.transform] = this.SetRote.runSL(arg.ImgMain, this.transform, str);
		}
		return StageGeometry.rotatedSize(W, H, IfRotate);
	}
	_exchange_() {
		this._ieexchange_();
		const IfRotate = this.rotate;
		if (IfRotate !== 90 && IfRotate !== 270) setPreviewWH(this, this.ImgWidth, this.ImgHeight);
	}
	/*是否处于可编辑状态：已载入图片、未完成截图、无特效处理*/
	canEdit(context) {
		let message;
		if (!this.arg) return false;
		if (this._saving) {
			message = t("tip.saving");
			this.SendUserMsg(message, 1500, 1, TIP_COLORS.wait, "#fff", false);
			context === "save" && this.emitError("save", "SAVE_BUSY", message);
			return false;
		}
		if (!this.artworkW || !this.artworkH) {
			/*初始界面：外部调用放大、旋转、特效、保存时直接返回，不弹提示*/
			message = t("error.noImage");
			context === "save" && this.emitError("save", "SAVE_NO_IMAGE", message);
			return false;
		}
		if (this._completed) {
			/*完成界面已经提供“完成 / 重新选择”出口：编辑、保存直接忽略，
			  不再弹提示盖住截图结果；保存仍保留 fail 上报*/
			context === "save" && this.emitError("save", "SAVE_COMPLETED", t("error.busyCropping"));
			return false;
		}
		if (this.HTML5.lock) {
			message = t("tip.effectBusy");
			this.SendUserMsg(message, 1500, 1, TIP_COLORS.wait, "#fff", false);
			context === "save" && this.emitError("save", "SAVE_LOCKED", message);
			return false;
		}
		return true;
	}
	Rotate(arg) {
		if (arg !== "left" && arg !== "right") return;
		if (!this.canEdit()) return;
		let rotate;
		this.saveL = this.formLeft + this.relatL;
		this.saveT = this.formTop + this.relatT;
		if (this.transform) {
			arg === "left" ? this.rotate -= 90 : this.rotate += 90;
			this.rotate = {
				"-90": 270,
				0: 0,
				"-270": 90,
				360: 0,
				180: 180,
				90: 90,
				270: 270,
				"-360": 0,
				"-180": 180
			}[this.rotate] || 0;
			rotate = `rotate(${this.rotate}deg)`;
			const IfRotate = this.rotate;
			/*setinitial 内会刷新预览并触发钩子，此时旋转样式还没写进 ImgMain，0° 分支会量到旧 transform；
			  先静默中间态，旋转样式写完后按最终几何补发一次 cropChange*/
			const cropQuietBefore = this._cropQuiet;
			this._cropQuiet = true;
			this._exchange_();
			this.setinitial(this.arg, true);
			this._cropQuiet = cropQuietBefore;
			const SL = applyStageRotation(this, IfRotate, this.arg.ImgMain, rotate);
			if (this._cropHookActive) notifyCropChange(this);
			this.preview.handle({
				left: this.ImgDomL,
				top: this.ImgDomT,
				formAllW: this.formAllW,
				formAllH: this.formAllH,
				imgUrl: false,
				styleR: this.transform,
				R: [rotate, SL],
				HTML3D: this.HTML5
			});
		}
	}
	/*提示裁剪层按当前截图区位置和尺寸重新对齐，避免布局切换后提示走位*/
	positionPoint(clip) {
		const arg = this.arg,
			widget = this.dom && this.dom.root && this.dom.root.parentNode;
		if (!arg || !arg.scope || !widget) return;
		clip = clip || this._pointClip;
		if (!clip || clip.parentNode !== widget) return;
		const scopeRect = arg.scope.getBoundingClientRect(),
			widgetRect = widget.getBoundingClientRect(),
			left = scopeRect.left - widgetRect.left,
			top = scopeRect.top - widgetRect.top,
			width = Math.max(0, scopeRect.width),
			height = Math.max(0, scopeRect.height);
		if (clip.style.left !== left + "px") clip.style.left = left + "px";
		if (clip.style.top !== top + "px") clip.style.top = top + "px";
		if (clip.style.width !== width + "px") clip.style.width = width + "px";
		if (clip.style.height !== height + "px") clip.style.height = height + "px";
	}
	/*拖动视口期间逐帧重排，避免防抖窗口内插件保持旧尺寸而溢出用户容器；
	  同一帧内 resize / orientationchange / ResizeObserver 多次通知只排一次，布局读取统一放在帧内*/
	scheduleResponsiveLayout() {
		let run;
		if (this._responsiveRaf) return;
		if (!this._responsiveFrame) {
			const this_ = this;
			this._responsiveFrame = function() {
				this_._responsiveRaf = 0;
				this_.runResponsiveLayout();
			};
		}
		run = this._responsiveFrame;
		if (requestFrame) {
			this._responsiveRaf = requestFrame(run);
		} else {
			run();
		}
	}
	/*帧内统一读一次视口与容器宽度：resize 事件和 ResizeObserver 会重复通知同一尺寸，
	  宽度与视口都没变就不重排，变化才更新基准并交给 ResponsiveLayout；提示层由收尾的 positionPoint 统一对齐。
	  测量帧一次算齐视口、布局模式与容器布局，排版阶段直接复用，不再二次读布局*/
	runResponsiveLayout() {
		const arg = this.arg;
		let frame;
		if (!arg || !arg.container) return;
		frame = this.measureResponsiveFrame();
		if (frame.width === this._responsiveLastWidth &&
			frame.mobileLayout === this._responsiveLastMobile &&
			frame.viewportSize[0] === this._responsiveLastViewportWidth &&
			frame.viewportSize[1] === this._responsiveLastViewportHeight) return;
		this.updateResponsiveBaseline(frame);
		this.ResponsiveLayout(frame.width, 0, frame);
	}
	pointhandle(residencetime, speed, txt, Position, backgroundColor, color, functions) {
		if (!this.arg || this._destroyed) return;
		const token = this._pointToken = this._pointToken + 1;
		const pointTimers = this._pointTimers || (this._pointTimers = {});
		let entryTimer;
		let holdTimer;
		const widget = this.dom && this.dom.root && this.dom.root.parentNode;
		let pointClip = this._pointClip;
		let point = this._pointNode;
		if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
		else if (widget && isFunction(widget.querySelector)) {
			pointClip = widget.querySelector(".shearphoto-point-clip");
			if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
		}
		if (point && point.parentNode) point.parentNode.removeChild(point);
		else if (widget && isFunction(widget.querySelector)) {
			point = widget.querySelector(".point");
			if (point && point.className === "point" && point.parentNode) point.parentNode.removeChild(point);
		} else if (this.arg.scope && this.arg.scope.children) {
			point = this.arg.scope.children[0];
			if (point && point.className === "point" && point.parentNode) point.parentNode.removeChild(point);
		}
		this._pointClip = false;
		this._pointNode = false;
		this._pointTextNode = false;
		this._pointHide = false;
		this._pointSwitch = false;
		if (residencetime === -1) return;
		point = document.createElement("div");
		point.className = "point";
		point.setAttribute("aria-atomic", "true");
		if (widget) {
			/*挂在截图区上方的裁剪层里：既能盖住选图层，又严格限制在截图区范围内动画*/
			pointClip = document.createElement("div");
			pointClip.className = "shearphoto-point-clip";
			widget.appendChild(pointClip);
			pointClip.appendChild(point);
			this._pointClip = pointClip;
			this.positionPoint(pointClip);
		} else {
			this.arg.scope.insertBefore(point, this.arg.scope.childNodes[0]);
		}
		const this_ = this;
		const num = -35;
		/*沿用 speed 参数换算过渡时长，保留内部调用的快慢差异，同时用 CSS 缓动让动画更顺滑*/
		const pointInDuration = Math.max(450, Math.min(900, (safeParseFloat(speed) || 1) * 55));
		const pointOutDuration = Math.max(300, Math.min(650, Math.round(pointInDuration * .72)));
		const pointInEase = "cubic-bezier(.22,1,.36,1)";
		const pointOutEase = "cubic-bezier(.55,0,.85,.36)";
		let entered = false;

		function removePoint(runToken) {
			if (this_._destroyed || !this_.arg || runToken !== this_._pointToken) return;
			if (pointClip && pointClip.parentNode) pointClip.parentNode.removeChild(pointClip);
			else if (point.parentNode) point.parentNode.removeChild(point);
			if (this_._pointNode === point) {
				this_._pointNode = false;
				this_._pointTextNode = false;
				this_._pointHide = false;
				this_._pointSwitch = false;
				this_._pointClip = false;
			}
		}

		/*当前纵向位移：入场过程中收起时，从当前视觉位置继续上滑*/
		function currentOffset() {
			let transform = "",
				match,
				values,
				value;
			if (window.getComputedStyle) {
				try {
					transform = window.getComputedStyle(point).transform || "";
				} catch (e) {}
			}
			transform = transform || point.style.transform || "";
			match = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
			if (match) {
				values = match[1].split(",");
				value = safeParseFloat(values.length > 6 ? values[13] : values[5]);
			} else {
				match = transform.match(/translate3d\([^,]+,\s*(-?[\d.]+)px/);
				value = match ? safeParseFloat(match[1]) : NaN;
			}
			return isFinite(value) ? value : 0;
		}

		/*动画统一交给 CSS transform 过渡，由合成器执行，避免逐像素定时器造成抖动*/
		point.style.transform = `translate3d(0,${num}px,0)`;

		/*供 showTip / hideTip 使用：从当前位置平滑上滑收起提示*/
		this._pointHide = function() {
			const hideToken = this_._pointToken = this_._pointToken + 1;
			const current = currentOffset();
			let finished = false;
			let hideTimer = 0;
			/*已经滑出截图区，直接移除，避免空白等待*/
			if (current <= num + .5) {
				removePoint(hideToken);
				return;
			}
			function finish(event) {
				if (event && (event.target !== point || event.propertyName !== "transform")) return;
				if (finished) return;
				finished = true;
				if (hideTimer) {
					clearTimeout(hideTimer);
					delete pointTimers[hideTimer];
					hideTimer = 0;
				}
				off(point, "transitionend", finish);
				removePoint(hideToken);
			}
			point.style.transition = `transform ${pointOutDuration}ms ${pointOutEase}`;
			point.style.transform = `translate3d(0,${num}px,0)`;
			on(point, "transitionend", finish);
			hideTimer = setTimeout(finish, pointOutDuration + 80);
			pointTimers[hideTimer] = hideTimer;
		};
		/*提示已显示时再次呼出：交替播放两个等价 keyframes，避免强制重排*/
		this._pointSwitch = function() {
			if (this_._destroyed || !point.parentNode || !entered) return;
			this_.switchPoint(point);
		};
		point.innerHTML = "<i></i>";
		const pointText = document.createElement("span");
		pointText.className = "shearphoto-point-text";
		pointText.textContent = txt == null ? "" : String(txt);
		point.appendChild(pointText);
		this._pointNode = point;
		this._pointTextNode = pointText;
		setPointStyle(point, Position, backgroundColor, color);

		/*强制一次样式计算，确保 -35px 被浏览器记录为过渡起点*/
		if (point.offsetHeight) {}
		point.style.transition = `transform ${pointInDuration}ms ${pointInEase}`;
		point.style.transform = "translate3d(0,0,0)";
		/*入场完成后再开始计时驻留，避免提示还没滑入就消费停留时间*/
		entryTimer = setTimeout(function() {
			delete pointTimers[entryTimer];
			entered = true;
			if (this_._destroyed || !this_.arg) return;
			if (token !== this_._pointToken) {
				/*提示被新的提示替换或收起，只影响外观；未执行的业务回调仍要补跑一次*/
				if (isFunction(functions)) functions();
				return;
			}
			if (residencetime) {
				holdTimer = setTimeout(function() {
					delete pointTimers[holdTimer];
					if (this_._destroyed || !this_.arg || token !== this_._pointToken) return;
					if (isFunction(this_._pointHide)) this_._pointHide();
				}, residencetime);
				pointTimers[holdTimer] = holdTimer;
			} else if (isFunction(functions)) {
				functions();
			}
		}, pointInDuration + 20);
		pointTimers[entryTimer] = entryTimer;
	}
	setinitial(arg, TF) {
		let cl = 0;
		let ct = 0;
		const TrueTraverse = !arg.traverse;
		const HTML53D = this.HTML5;
		const relatStyle = arg.RelatStyle || arg.relat.style;
		/*已有截框位置时，先记录它当前的屏幕中心；重排后放回同一位置，避免缩放时向左/右漂移。
			  中心用定位链算术得出（relat 偏移 + 截框偏移 + 外框半宽），
			  避免缩放每帧 getBoundingClientRect 强制同步重排；截图区隐藏时不取值*/
		const prevCenter = (this.saveL && this.formAllW > 0 && this.formAllH > 0 && !this._completed) ?
				[this.relatL + this.formLeft + this.formAllW * .5, this.relatT + this.formTop + this.formAllH * .5] : null;
		let RL;
		let RT;
		if (this.BoxW > this.ImgWidth) {
			this.relatW = this.ImgWidth;
			const BiW = Math.round((this.BoxW - this.ImgWidth) * .5);
			RL = (this.relatL = BiW) + "px";
		} else {
			this.relatW = this.BoxW;
			RL = this.relatL = 0;
			TrueTraverse && (cl = (this.BoxW - this.ImgWidth) * .5);
		}
		if (this.BoxH > this.ImgHeight) {
			this.relatH = this.ImgHeight;
			const BiH = Math.round((this.BoxH - this.ImgHeight) * .5);
			this.relatT = BiH;
			RT = BiH + "px";
		} else {
			this.relatH = this.BoxH;
			RT = this.relatT = 0;
			TrueTraverse && (ct = (this.BoxH - this.ImgHeight) * .5);
		}
		/*值没变时跳过写入：缩放夹住后尺寸不再变化，避免每帧无效样式失效*/
		const rw = this.relatW + "px",
			rh = this.relatH + "px";
		if (relatStyle.width !== rw) relatStyle.width = rw;
		if (relatStyle.height !== rh) relatStyle.height = rh;
		HTML53D.setLT(arg.relat, RL, RT);
		this.AmendOffset(prevCenter);
		this.MovePhoto(TF, cl, ct, TrueTraverse);
	}
	MovePhoto(TF, cl, ct, True) {
		const arg = this.arg;
		const ImgMain = arg.ImgMain;
		let also;
		let scale;
		let ImgMainL;
		let ImgMainT;
		let ImgDomL;
		let ImgDomT;
		const HTML3D = this.HTML5;
		if (arg.traverse && this.BoxW < this.ImgWidth) {
			const MinusImgWBoxW = this.ImgWidth - this.BoxW;
			also = this.BoxW - this.formAllW;
			scale = also && MinusImgWBoxW / also;
			const L = Math.round(-this.formLeft * scale);
			ImgMainL = L;
			ImgDomL = L - this.formLeft - this.Border;
		} else {
			ImgMainL = cl = arg.traverse ? 0 : True ? cl : this.ImgMainL;
			ImgDomL = cl - this.formLeft - this.Border;
		}
		if (arg.traverse && this.BoxH < this.ImgHeight) {
			const MinusImgHBoxH = this.ImgHeight - this.BoxH;
			also = this.BoxH - this.formAllH;
			scale = also && MinusImgHBoxH / also;
			const T = Math.round(-this.formTop * scale);
			ImgMainT = T;
			ImgDomT = T - this.formTop - this.Border;
		} else {
			ImgMainT = ct = arg.traverse ? 0 : True ? ct : this.ImgMainT;
			ImgDomT = ct - this.formTop - this.Border;
		}
		this.ImgMainT = ImgMainT, this.ImgMainL = ImgMainL;
		this.ImgDomL = ImgDomL, this.ImgDomT = ImgDomT;
		HTML3D.setLT(ImgMain, ImgMainL + "px", ImgMainT + "px");
		this.refreshPreview(TF, false);
	}
	AmendOffset(prevCenter) {
		const HTML53D = this.HTML5;
		let LT3D;
		if (this.saveL) {
			this.formLeft = this.saveL - this.relatL;
			this.formTop = this.saveT - this.relatT;
		} else {
			LT3D = HTML53D.getLT(this.formParent);
			isBoolean(this.formLeft) && (this.formLeft = safeParseFloat(LT3D[0]));
			isBoolean(this.formTop) && (this.formTop = safeParseFloat(LT3D[1]));
			this.formLeft -= this.relatL;
			this.formTop -= this.relatT;
		}
		this.formLeft < 0 && (this.formLeft = 0, this.saveL = this.relatL);
		this.formTop < 0 && (this.formTop = 0, this.saveT = this.relatT);
		const formWL = this.formLeft + this.formAllW,
			formHT = this.formTop + this.formAllH;
		if (formWL > this.relatW) {
			const FrL = formWL - this.relatW;
			if (FrL > this.formLeft) {
				this.formW = this.formW - (FrL - this.formLeft);
				this.formLeft = 0;
				this.saveL = this.relatL;
				this.formAllW = CropBox.outer(this.formW, this.Mdouble);
			} else {
				this.formLeft -= FrL;
				this.saveL = this.formLeft + this.relatL;
			}
		}
		if (formHT > this.relatH) {
			const FrT = formHT - this.relatH;
			if (FrT > this.formTop) {
				this.formH = this.formH - (FrT - this.formTop);
				this.formTop = 0;
				this.saveT = this.relatT;
				this.formAllH = CropBox.outer(this.formH, this.Mdouble);
			} else {
				this.formTop -= FrT;
				this.saveT = this.formTop + this.relatT;
			}
		}
		HTML53D.setLT(this.formParent, this.formLeft + "px", this.formTop + "px");
		if (this.arg.proportional[0]) {
			const ratio = this.arg.proportional[0];
			/*旋转/缩放改变可视区后，按比例取能完整放进图片的最大整数尺寸*/
			const maxH = Math.min(Math.floor(this.relatH), Math.floor(this.relatW / ratio));
			const maxW = Math.floor(maxH * ratio);
			let W = Math.min(Math.round(this.formAllW), maxW);
			let H = Math.min(maxH, Math.round(W / ratio));
			W = Math.round(H * ratio);
			if (W > maxW) {
				W = maxW;
				H = Math.floor(W / ratio);
				W = Math.round(H * ratio);
			}
			H = Math.max(1, H);
			W = Math.max(1, W);
			/*空间足够时恢复到最小尺寸，避免视口变大后截框仍然偏小*/
			if (H < this.min && maxH >= this.min) {
				H = this.min;
				W = Math.round(H * ratio);
				if (W > maxW) {
					W = maxW;
					H = Math.floor(W / ratio);
					W = Math.round(H * ratio);
				}
			}
			if (W < this.min && maxW >= this.min) {
				W = this.min;
				H = Math.round(W / ratio);
			}
			/*连最小尺寸都放不下时直接用满可用空间，避免截框停在半大不小的状态*/
			if (H < this.min && maxH < this.min) {
				H = maxH;
				W = maxW;
			}
			this.formAllW = W;
			this.formAllH = H;
			this.formW = CropBox.inner(W, this.Mdouble);
			this.formH = CropBox.inner(H, this.Mdouble);
			/*尺寸恢复后重新夹紧位置，避免右下角被顶出图片*/
			setFormPosition(this,
				clampRange(this.formLeft, 0, this.relatW - W),
				clampRange(this.formTop, 0, this.relatH - H));
		}
		/*按进入前记录的真实中心重新定位截框：缩放使图片变化时截框保持原位，缩小时仍居中。
		  这里不取整，保留亚像素，避免宽高为奇数时反复四舍五入累积成可见偏移*/
		if (prevCenter && isFinite(prevCenter[0]) && isFinite(prevCenter[1])) {
			setFormPosition(this,
				clampRange(prevCenter[0] - this.relatL - this.formAllW * .5, 0, this.relatW - this.formAllW),
				clampRange(prevCenter[1] - this.relatT - this.formAllH * .5, 0, this.relatH - this.formAllH));
		}
		setFormSize(this, this.formW, this.formH);
		/*布局修正结束后记录最终位置，后续缩放图片时不会恢复到旧坐标*/
		this.saveL = this.formLeft + this.relatL;
		this.saveT = this.formTop + this.relatT;

	}
	MaxMinLimit(this_) {
		const width = Math.max(1, Math.round(safeParseFloat(this.width) || 0)),
			height = Math.max(1, Math.round(safeParseFloat(this.height) || 0));
		this_.ImgOWidth = width;
		this_.ImgOHeight = height;
		/*auto 且截图区尚未布局时，先按原图尺寸工作，布局完成后由 refreshMaxLimit 修正*/
		applyMaxWorkingSize(this_, width, height, false);
	}
	/*max="auto" 时截图区尺寸 / 旋转变化后重新计算工作图尺寸，并保留当前缩放比例；返回是否已重算*/
	refreshMaxLimit() {
		if (!this.arg || this.arg.max !== "auto" || !(this.ImgOWidth > 0) || !(this.ImgOHeight > 0)) return false;
		if (!(this.BoxW > 0) || !(this.BoxH > 0)) return false;
		const key = this.ImgOWidth + "|" + this.ImgOHeight + "|" + this.BoxW + "|" + this.BoxH + "|" + this.rotate + "|" + this.arg.max + "|" + this.min + "|" + (this.arg.proportional ? (safeParseFloat(this.arg.proportional[0]) || 0) : 0);
		/*同尺寸重复布局不再按四舍五入后的显示宽度二次反推缩放比例，避免 54/55 来回抖动*/
		if (this._maxLimitKey === key) return false;
		this._maxLimitKey = key;
		applyMaxWorkingSize(this, this.ImgOWidth, this.ImgOHeight, true);
		return true;
	}
	/*图片已载入时原地切换截框比例：只调整截框尺寸和位置，不重新载入图片。
	  usePreset=true 表示调用方显式给了宽高（数组形式），按配置的宽高重排；数字形式沿用当前截框宽度。
	  自由比例且没有显式宽高时截框保持不动，只让预览按自由比例重算*/
	applyProportionalInPlace(ratio, usePreset) {
		const arg = this.arg;
		const boxW = this.relatW;
		const boxH = this.relatH;
		const presetMode = !!usePreset || proportionalUsesPercent(arg && arg.proportional);
		let preset;
		let size = false;
		let left;
		let top;
		if (!arg || !arg.form || !this.formParent || !(boxW > 0) || !(boxH > 0)) return false;
		if (ratio > 0 || presetMode) {
			if (presetMode) {
				/*百分比宽高按当前截图区宽度重算，数字宽高按原值；比例 > 0 时第三项不参与*/
				preset = resolveCropPreset(arg.proportional, this.BoxW || boxW);
				size = clampCropSize(preset[0], preset[1], boxW, boxH, this.ImgWidth, this.ImgHeight, ratio, this.min);
			} else {
				/*数字形式只给了比例：沿用当前截框宽度，高度按比例推导*/
				size = fitRatioCropSize(ratio, this.formAllW > 0 ? this.formAllW : (safeParseFloat(arg.proportional[1]) || 130),
					boxW, boxH, CropBox.minSide(this.min, this.Mdouble));
			}
			if (!size) return false;
			/*以原中心为基准缩放，再夹回截图区内*/
			left = Math.round((this.formLeft || 0) + (this.formAllW || 0) / 2 - size[0] / 2);
			top = Math.round((this.formTop || 0) + (this.formAllH || 0) / 2 - size[1] / 2);
			this.formAllW = size[0];
			this.formAllH = size[1];
			this.formW = CropBox.innerClamped(size[0], this.Mdouble);
			this.formH = CropBox.innerClamped(size[1], this.Mdouble);
			setFormPosition(this, Math.max(0, Math.min(left, boxW - size[0])), Math.max(0, Math.min(top, boxH - size[1])));
			setFormSize(this, this.formW, this.formH);
		}
		/*配置已经生效：预览按新比例重算，大图原地不动，避免反复切换比例时页面抖动*/
		movePhotoStill(this);
		if (size && this.MoveDiv && isFunction(this.MoveDiv.DivWHFun)) this.MoveDiv.DivWHFun();
		return true;
	}
	SetProportional(pro) {
		const explicitSize = isArray(pro);
		let current;
		let next;
		let changed = false;
		let i;
		if (!this.arg || this._destroyed) return false;
		this._cropRestore = false;
		current = this.arg.proportional;
		next = normalizeProportional(pro, current);
		/*原地改三项：比例、宽度、高度都与 init 里的 proportional 是同一份配置*/
		for (i = 0; i < 3; i++) {
			if (next[i] === current[i]) continue;
			current[i] = next[i];
			changed = true;
		}
		if (!changed) return false;
		if (!this.runImgUrl) return true;
		/*图片已载入时原地调整截框，避免来回切换比例时反复重载图片、页面猛抖*/
		if (this.applyProportionalInPlace(next[0], explicitSize)) return true;
		const Type = this.HTML5.ImagesType,
			this_ = this,
			runImgUrl = this.runImgUrl;
		this.preview.close_();
		this.pointhandle(0, 1, instanceT(this, "tip.changingRatio"), 1, TIP_COLORS.wait, "#fff", function() {
			this_.reset(true);
			this_.run.apply(this_, runImgUrl);
			this_.HTML5.ImagesType = Type;
		});
		return true;
	}
	/*放大/缩小已载入的图片：factor 是相对倍数，1.2 放大 20%，0.8 缩小 20%*/
	/*调用截图特效：name 支持“美肤”或“美肤效果”；关闭特效面板后也能直接调用*/
	ApplyEffect(name) {
		if (!this.canEdit()) return false;
		const target = String(name == null ? "" : name).replace(RE_TRIM, "");
		let resolved = "";
		const effects = this.arg.Effects;
		let links;
		let link;
		let eventName;
		let label;
		let item;
		let i;
		if (!target) {
			tipWithLang(this, "error.effect.noName", { duration: 2000, lang: "instance" });
			return false;
		}
		const targetLower = target.toLowerCase();
		/*先用内置列表解析，不依赖特效 DOM*/
		for (i = 0; i < EFFECT_SOURCES.length; i++) {
			item = EFFECT_SOURCES[i];
			eventName = item[0];
			label = t(item[2]);
			if (eventName === target || label === target || eventName.toLowerCase() === targetLower || label.toLowerCase() === targetLower) {
				resolved = eventName;
				break;
			}
		}
		if (effects && isFunction(effects.getElementsByTagName)) {
			links = effects.getElementsByTagName("a");
			for (i = 0; i < links.length; i++) {
				link = links[i];
				eventName = link.getAttribute("StrEvent") || "";
				label = String(link.textContent || "").replace(RE_TRIM, "");
				if (resolved ? eventName === resolved : (eventName === target || label === target || eventName.toLowerCase() === targetLower || label.toLowerCase() === targetLower)) {
					if (isFunction(link.click)) {
						link.click();
					} else if (isFunction(link.dispatchEvent)) {
						const clickEvent = document.createEvent("MouseEvents");
						clickEvent.initEvent("click", true, true);
						link.dispatchEvent(clickEvent);
					}
					return true;
				}
			}
		}
		if (resolved) return this.applyEffectExternal(resolved);
		this.SendUserMsg(instanceT(this, "error.effect.notFound") + target, 2000, 0, TIP_COLORS.error, "#fff", false);
		return false;
	}
	/*关闭特效面板时的外部特效入口：预览照常更新，保存时按 effectCropOrder 从原图重新应用*/
	applyEffectExternal(name) {
		if (!this.arg || this._destroyed) return false;
		if (this._gifSource || this._gifRemoteUrl) return this.applyGifEffectExternal(name);
		const HTML5 = this.HTML5;
		const arg = this.arg;
		/*外部入口不改面板高亮，回滚时只恢复特效名*/
		const ctx = effectRollbackCtx(this, false);
		if (HTML5.lock) {
			this.pointhandle(1500, 1, instanceT(this, "tip.effectBusy"), 1, TIP_COLORS.wait, "#fff");
			return false;
		}
		if (!HTML5.Images) {
			this.pointhandle(2000, 0, instanceT(this, "error.image.notLoaded"), 0, TIP_COLORS.error, "#fff");
			return false;
		}
		setEffectBusy(this, true);
		HTML5._effectName = isOriginalEffect(name) ? "" : name;
		/*缓存、Worker/psLib 调度与结果落地都在统一管线里，这里只负责锁与返回值*/
		applyEffectPipeline(this, name, {
			ctx: ctx,
			quality: arg.saveImgQuality,
			flag: 0
		});
		return true;
	}
	applyGifEffectExternal(name) {
		const HTML5 = this.HTML5;
		/*外部入口不改面板高亮，回滚时只恢复特效名*/
		const ctx = effectRollbackCtx(this, false);
		if (HTML5.lock) {
			this.pointhandle(1500, 1, instanceT(this, "tip.effectBusy"), 1, TIP_COLORS.wait, "#fff");
			return false;
		}
		if (isOriginalEffect(name)) {
			HTML5._effectName = "";
			return applyGifEffectPipeline(this, name, { ctx: ctx, flag: 0 });
		}
		setEffectBusy(this, true);
		HTML5._effectName = name;
		return applyGifEffectPipeline(this, name, { ctx: ctx, flag: 0 });
	}
	Zoom(factor) {
		factor = safeParseFloat(factor);
		if (!this.canEdit()) return false;
		if (!this.ImgScales || !(factor > 0) || !isFinite(factor)) {
			return false;
		}
		const arg = this.arg;
		const mainStyle = arg.ImgMainStyle || arg.ImgMain.style;
		let W = safeParseFloat(mainStyle.width) || this.artworkW;
		let MW;
		let MH;
		let IMGWH;
		let scale;
		W *= factor;
		/*高度由宽度按原图比例推导，避免连续缩放时宽高分别取整造成图片比例漂移*/
		let H = Math.round(W / this.ImgScales);
		/*不能小于 min 对应尺寸，也不能超过原图 3 倍，与缩放条保持一致*/
		if (arg.proportional[0]) {
			MH = this.min;
			MW = Math.round(MH * arg.proportional[0]);
			if (MW < this.min) {
				MW = this.min;
				MH = Math.round(MW / arg.proportional[0]);
			}
		} else {
			MW = MH = this.min;
		}
		if (W < MW) {
			W = MW;
			H = Math.round(W / this.ImgScales);
		}
		if (H < MH) {
			H = MH;
			W = Math.round(H * this.ImgScales);
		}
		if (W > this.artworkW * 3) {
			W = this.artworkW * 3;
			H = Math.round(W / this.ImgScales);
		}
		if (H > this.artworkH * 3) {
			H = this.artworkH * 3;
			W = Math.round(H * this.ImgScales);
		}
		W = Math.round(W);
		H = Math.round(H);
		IMGWH = this.ImgRotateFun(W, H);
		this.ImgWidth = IMGWH[0];
		this.ImgHeight = IMGWH[1];
		setImageSize(arg, W, H);
		setPreviewWH(this, W, H);
		this.setinitial(arg, true);
		scale = W / this.artworkW;
		this.restoreZoom(scale);
		return true;
	}
	/*图片已在截图区显示后的通知钩子：事件或 option 返回 false 时中止本次加载并回到初始界面；
	  skipAfterLoad 用于 SetProportional 原地重跑，改比例不算重新载图，不重复触发*/
	notifyAfterLoad(image, skipAfterLoad) {
		if (skipAfterLoad || !this.arg) return;
		const afterLoad = this.arg.afterLoad;
		const hasEvent = hasHookListener(this, "afterLoad");
		if (!hasEvent && !isFunction(afterLoad)) return;
		const loadToken = this._loadToken;
		if (hasEvent) {
			const eventResult = this.emit("afterLoad", image, this);
			if (loadAborted(this, loadToken)) return;
			if (eventResult === false) {
				this.again();
				return;
			}
		}
		if (!isFunction(afterLoad)) return;
		const optionResult = invokeHook(afterLoad, this, image, this);
		if (loadAborted(this, loadToken)) return;
		if (optionResult === false) this.again();
	}
	/*按地址导入图片：地址原样交给浏览器加载；done 收到加载完成的 Image 或 false*/
	run(ImgUrl, done, SetPro) {
		if (!this.arg || this._destroyed) return false;
		if (!isString(ImgUrl) || ImgUrl === "") {
			tipWithLang(this, "error.image.badUrl", { duration: 2000 });
			this.emitError("load", "INVALID_URL", t("error.image.badUrl"), ImgUrl);
			if (isFunction(done)) done(false);
			return false;
		}
		const allowedTypes = this.arg.imageTypes;
		/*白名单为空表示所有类型都已排除：data/blob 地址也必须拒绝，不能借协议绕过空名单；
		  非空白名单沿用约定，data/blob 地址不做扩展名限制*/
		if (allowedTypes && (allowedTypes.length === 0 || !/^(data|blob):/i.test(ImgUrl))) {
			const urlExt = getImageExtension(ImgUrl);
			if (allowedTypes.length === 0 || (urlExt && !allowedTypes.includes(urlExt))) {
				const allowMessage = t("error.image.typeDenied") + imageTypesText(allowedTypes);
				this.SendUserMsg(allowMessage, 2000, 0, TIP_COLORS.error, "#fff", false);
				this.emitError("load", "TYPE_NOT_ALLOWED", allowMessage, {
					url: ImgUrl,
					allowed: allowedTypes
				});
				if (isFunction(done)) done(false);
				return false;
			}
		}
		/*校验通过后才释放旧状态：无效地址/类型不影响当前图片、完成层与特效保留缓存*/
		releaseLocalResults(this);
		resetCropHookState(this);
		/*换图后上一轮保留的特效名作废，避免新图同名特效被误删*/
		this._keepEffectNames = [];
		/*上一轮异常残留的冻结地址不带到下一张图*/
		this._frozenGifUrl = false;
		/*切换图片前关闭仍打开的相机弹窗，释放摄像头流与预览节点*/
		this.releaseMemory({ camera: true });
		/*接手交付信息：openImageSource 预置时直接消费；外部直接 run 时按入口类型现造*/
		const html5 = this.HTML5;
		/*普通换图清掉上一轮中断残留的 GIF 冻结标记；一次性交付的强制静态 GIF 通过 pendingDelivery 保留*/
		if (!html5.pendingDelivery) this._freezeGifFirstFrame = false;
		/*原地复跑识别：SetProportional 的 reset(true)→run(runImgUrl[0]) 或外部重复导入当前同一张图时，
		  地址仍等于当前预览/原图/当前显示特效地址 → 沿用现有字段与 objectURL，不重新交付、不释放（reset 不释放原图）*/
		let reuseOrigin = false;
		if (!html5.pendingDelivery && html5.originalSource && isString(ImgUrl)) {
			const curPreview = html5.previewObjectUrl || html5.originalSource;
			const effectUrl = (html5.BOLBID && html5.BOLBIDBlob) ? html5.BOLBID : false;
			reuseOrigin = ImgUrl === curPreview ||
				ImgUrl === html5.originalSource ||
				(effectUrl && ImgUrl === effectUrl) ||
				(!!(html5.previewPackage && html5.previewPackage.url) && ImgUrl === html5.previewPackage.url);
			/*双图模式下外部传原图地址时收敛到预览基准；复跑当前特效地址时保持特效显示*/
			if (reuseOrigin) ImgUrl = (effectUrl && ImgUrl === effectUrl) ? effectUrl : curPreview;
		}
		let delivery = html5.pendingDelivery || false;
		html5.pendingDelivery = false;
		/*已由 ImageSource 交付的格式以及原地复跑都是最终输出格式，不能再次按目标格式套 saveImgType 映射，避免 png↔jpg 互相翻转*/
		const formatResolved = !!delivery || reuseOrigin;
		const dataType = /^data:(image\/[^;,]+)/i.exec(ImgUrl);
		const dataGifType = dataType ? dataType[1] : false;
		if (!delivery && !reuseOrigin) {
			if (dataType) {
				/*外部直接 run(dataURL)：一次性转 Blob，原字符串立即丢弃（不常驻、不进 originalPackage）*/
				html5.ImagesType = dataType[1];
				let blob = false;
				try { blob = html5.FormBlob(ImgUrl); } catch (error) { blob = false; }
				const URLFun = html5.URL || window.URL;
				const blobUrl = blob ? createBlobUrl(URLFun, blob) : "";
				if (blobUrl) {
					delivery = {
						blob: blob, url: blobUrl, objectUrl: true, package: blob,
						width: 0, height: 0, previewBlob: false, previewUrl: blobUrl, separateOriginal: false
					};
					ImgUrl = blobUrl;
				} else {
					delivery = {
						blob: false, url: ImgUrl, objectUrl: false, package: blob || ImgUrl,
						width: 0, height: 0, previewBlob: false, previewUrl: ImgUrl, separateOriginal: false
					};
				}
			} else {
				/*外部 run(url)：远端 URL 直通 / blobURL 由调用方持有*/
				delivery = {
					blob: false, url: ImgUrl, objectUrl: false, package: ImgUrl,
					width: 0, height: 0, previewBlob: false, previewUrl: ImgUrl, separateOriginal: false
				};
			}
		}
		/*进入编辑的地址 = 预览地址（单图=原图 URL；双图=压缩预览 URL；原地复跑=当前预览地址）*/
		if (delivery) ImgUrl = delivery.previewUrl || delivery.url || ImgUrl;
		/*导入新图前取消旧保存请求、关掉旧的截图完成界面，并让旧加载失效*/
		this.cancelSave();
		this.clearComplete();
		this._cropRestore = false;
		/*换图后清空上一张图的截框记录位置，避免新图沿用旧中心*/
		this.saveL = this.saveT = false;
		this._loadToken = this._loadToken + 1;
		const loadToken = this._loadToken;
		this.runImgUrl = [ImgUrl, null, true];
		/*预览图包：压缩管线已记录 Blob / base64 时保留，直接按地址导入时原样记地址*/
		ensurePreviewPackage(html5, ImgUrl);
		const this_ = this;
		const arg = this.arg;
		let relatImgUrl = ImgUrl;
		let image = new Image();
		/*data URI 没有扩展名，GIF 要按 MIME 识别，否则动图会被当成静态图*/
		const sourceIsGif = isGifUrl(relatImgUrl) || isGifType(dataGifType);
		/*saveImgType：按源格式决定强制输出格式；GIF 强制静态时不走 gif 模块*/
		const runSourceType = sourceIsGif ? "image/gif" :
				(dataGifType ? dataGifType :
					(/^(blob|data):/i.test(relatImgUrl) ? html5.ImagesType : this.getImageType(relatImgUrl)));
		const forcedSaveType = formatResolved ? false : resolveForcedSaveType(arg, runSourceType);
		if (!formatResolved) html5.ImagesType = saveImgMime(forcedSaveType, defaultSaveMime(runSourceType));
		if (!formatResolved && forcedSaveType && runSourceType === "image/gif") {
			/*强制静态：切断 gif 模块资源（detachGifAnimation 内部已走 releaseGifSource，含旧 blob 地址撤销），加载完成后冻结第一帧作为静态源*/
			detachGifAnimation(this, true);
		} else {
			/*只有再次载入同一个 GIF 地址时才保留现有 GIF 状态；换图先彻底释放上一张 GIF（含 blob URL）*/
			const keepGifSource = !!this._gifUrl && relatImgUrl === this._gifUrl;
			const keepGifRemote = !!this._gifRemoteUrl && relatImgUrl === this._gifRemoteUrl;
			if (!keepGifSource && !keepGifRemote) {
				releaseGifSource(this);
				if (sourceIsGif) {
					/*换入新的远端 GIF / dataURL GIF 转出的 blob 地址：保留原地址，_gifUrl 留给压缩预览或留空*/
					this._gifSource = false;
					this._gifUrl = false;
					this._gifRemoteUrl = relatImgUrl;
					/*远端 / data GIF 的预览包先记原始地址，命中压缩后由 StageSource 换成压缩预览 Blob*/
					this._gifPreviewPackage = relatImgUrl;
				} else {
					/*换成静态图：GIF 状态已由 releaseGifSource 彻底释放，这里只需保持 _gifRemoteUrl=false*/
					this._gifRemoteUrl = false;
				}
			}
		}
		/*切图：先撤销旧的特效 URL（BOLBID）与旧静态图对象地址；GIF 的 BOLBID 归 releaseGifSource 管，不在这里碰*/
		if (html5.BOLBID && html5.BOLBID !== relatImgUrl) releaseBlobUrl(html5);
		/*GIF 路径（本地 GIF / 远端 GIF / 强制静态由静态交付处理）保持现状：不套用静态图 delivery 字段*/
		const gifFlow = !!(this._gifSource || this._gifRemoteUrl || (this._gifUrl && relatImgUrl === this._gifUrl));
		if (reuseOrigin) {
			/*原地复跑同一张图：保留既有 original/preview 字段与 objectURL（绝不 releaseOrigin），只恢复预览包指针；
			   若复跑的是当前特效地址，预览包指向 BOLBIDBlob（同一 Blob 指针，不新建解码）*/
			setPreviewPackage(html5, html5.BOLBIDBlob || html5.previewBlob || html5.originalPackage || ImgUrl, ImgUrl);
		} else if (gifFlow) {
			releaseOrigin(html5);
		} else {
			/*静态图：一次性把原图/预览/尺寸登记到 HTML5，旧字段由 releaseOrigin 内部释放*/
			applyOriginDelivery(html5, delivery);
		}
		SetPro || (html5.EffectsReturn(), html5.Images = image, releaseEffectCache(this), html5.effectToken++);
		this.defaultShear();
		this.arg = arg;
		if (isHeicUrl(relatImgUrl)) {
			this.loadHeicUrl(relatImgUrl, loadToken, SetPro, done);
			return true;
		}
		bindLoadError(image, function() {
			if (loadToken !== this_._loadToken) {
				image = null;
				return;
			}
			this.width = Math.round(this.width);
			this.height = Math.round(this.height);
			if (!(this.width > 0) || !(this.height > 0)) {
				const wrongFile = t("error.image.wrongFile");
				handleRunError(this_, relatImgUrl, done, {
					tip: wrongFile,
					tipDuration: 3e3,
					code: "LOAD_INVALID_IMAGE",
					message: wrongFile,
					reason: "empty"
				});
				return;
			}
			/*GIF 首帧冻结：返回本轮可用的地址，冻结失败或令牌失效时返回 null*/
			const resolved = resolveLoadedSource(this_, image, relatImgUrl, loadToken);
			const finishEnter = function(resolvedUrl) {
				if (loadToken !== this_._loadToken || this_._destroyed) { image = null; return; }
				if (!resolvedUrl) { image = null; return; }
				relatImgUrl = resolvedUrl;
				enterEditStage(this_, arg, image, relatImgUrl, done, loadToken, SetPro);
				/*afterLoad 内重新 run / again / destroy 或事件返回 false 回到初始界面时，旧流程已失效，不再碰新一轮状态*/
				if (loadToken !== this_._loadToken || this_._destroyed) { image = null; return; }
				/*强制静态 GIF 冻结成功时，loader Image（常规流程里同时是 HTML5.Images 特效源）切到静态首帧 URL，
				   丢弃动图解码；尺寸已在 enterEditStage 内读旧 image 完成，重复 load 不会重跑回调（LoadErrorHandler 一次性解绑）*/
				const frozenGifUrl = this_._frozenGifUrl;
				this_._frozenGifUrl = false;
				if (frozenGifUrl && image) {
					try { image.src = html5.Images === image ? frozenGifUrl : ""; } catch (error) {}
				}
				relatImgUrl = null;
				ImgUrl = null;
			};
			if (resolved && isFunction(resolved.then)) {
				/*强制静态 GIF 冻结为异步 toBlob：等静态 Blob/objectURL 落地后再进入编辑态*/
				resolved.then(finishEnter, function() {
					if (loadToken !== this_._loadToken || this_._destroyed) { image = null; return; }
					handleRunError(this_, relatImgUrl, done);
				});
				return;
			}
			finishEnter(resolved);
		}, function() {
			if (loadToken !== this_._loadToken) {
				image = null;
				return;
			}
			handleRunError(this_, relatImgUrl, done);
		});
		this.pointhandle(0, 1, t("tip.creating"), 1, TIP_COLORS.wait, "#fff");
		markPointLang(this, "tip.creating");
		/*立即开始解码图片，不再等待提示动画的定时器，避免后台标签页被节流*/
		if (loadToken !== this_._loadToken) return;
		/*取图分流交给 StageSource：只决定解码方式，裁剪与 DOM 初始化仍在 run*/
		StageSource.attach(this, image, relatImgUrl, {
			token: loadToken,
			forcedSaveType: forcedSaveType,
			setUrl: function(src) {
				relatImgUrl = src;
			}
		});
		return true;
	}
	/*桌面拍照结果按 loadImgZip 处理后再进入裁剪流程；原拍照图保留给保存*/
	loadCapturedImage(source) {
		const this_ = this,
			zip = this.arg.loadImgZip,
			type = saveImgMime(resolveForcedSaveType(this.arg, "image/jpeg"), "image/jpeg");
		const loadToken = this._loadToken = this._loadToken + 1;
		this.releaseMemory({ camera: true });
		this.HTML5.ImagesType = type;
		/*新拍照入口直接给 Blob：零 base64、零 FormBlob，原图 Blob 直接作为唯一真身进统一管线*/
		if (isBlobOrFile(source)) {
			ImageSource.open({
				instance: this,
				html5: this.HTML5,
				arg: this.arg,
				source: source,
				zip: zip,
				mime: "image/jpeg",
				type: type,
				forcedSaveType: resolveForcedSaveType(this.arg, "image/jpeg"),
				keepGif: false,
				originalBlob: source,
				previewQuality: CAMERA_PREVIEW_QUALITY,
				guard: function() {
					return !this_._destroyed && loadToken === this_._loadToken;
				},
				success: this_.run.bind(this_),
				fail: function() {
					if (this_._destroyed || loadToken !== this_._loadToken) return;
					this_.loadFile(source);
				}
			});
			return;
		}
		if (!zip) {
			this.run(source);
			return;
		}
		ImageSource.open({
			instance: this,
			html5: this.HTML5,
			arg: this.arg,
			source: source,
			zip: zip,
			type: this.HTML5.ImagesType,
			previewQuality: CAMERA_PREVIEW_QUALITY,
			guard: function() {
				return !this_._destroyed && loadToken === this_._loadToken;
			},
			success: this_.run.bind(this_),
			fail: function() {
				if (this_._destroyed || loadToken !== this_._loadToken) return;
				this_.run(source);
			}
		});
	}
	/*普通 URL 图片按 loadImgZip：下载 → Blob → 前端压缩预览；失败交给调用方回退直连*/
	zipRemoteImage(url, type, success, fail) {
		if (!isFunction(window.fetch)) {
			fail();
			return;
		}
		ImageSource.open({
			instance: this,
			html5: this.HTML5,
			arg: this.arg,
			source: url,
			type: type,
			zip: this.arg.loadImgZip,
			direct: true,
			success: success,
			fail: fail
		});
	}
	/*按地址导入 HEIC / HEIF：下载与转码都交给统一入口，转出的 PNG 再按普通图片走裁剪流程*/
	loadHeicUrl(url, loadToken, SetPro, done) {
		const this_ = this;
		if (!isFunction(window.fetch)) {
			this.releaseMemory({ fail: true });
			tipWithLang(this, "error.heic.unsupported");
			this.emitError("load", "HEIC_UNSUPPORTED", t("error.heic.unsupported"), {
				url: url
			});
			if (isFunction(done)) done(false);
			return;
		}
		tipWithLang(this, "tip.heicConverting", { duration: 0, speed: 1, color: TIP_COLORS.wait, hideBar: true, mark: true });
		ImageSource.open({
			instance: this,
			html5: this.HTML5,
			arg: this.arg,
			source: url,
			zip: this.arg.loadImgZip,
			guard: function() {
				return !this_._destroyed && loadToken === this_._loadToken;
			},
			success: function(DataUrl) {
				this_.run(DataUrl, done, SetPro);
			},
			fail: function(reason, detail) {
				this_.releaseMemory({ fail: true });
				if (reason === "fetch") {
					tipWithLang(this_, "error.heic.readCors");
					this_.emitError("load", "HEIC_LOAD_ERROR", t("error.heic.readCors"), detail);
				} else if (reason === "convert") {
					tipWithLang(this_, "error.heic.convertHint");
					this_.emitError("load", "HEIC_DECODE_ERROR", t("error.heic.convertHint"), detail);
				} else {
					tipWithLang(this_, "error.heic.convertHint");
					this_.emitError("load", "HEIC_DECODE_ERROR", t("error.heic.convertHint"));
				}
				if (isFunction(done)) done(false);
			}
		});
	}
	/*从外部 input 的 File 对象导入图片：自动校验类型/大小，按 loadImgZip 压缩后载入；callback 收到加载完成的图片对象或 false*/
	loadFile(file, callback) {
		const this_ = this;
		let loadToken;
		const fileInfo = ImageSource.describeFile(file, file && file.type, this.arg);
		const fileType = fileInfo.mime;
		const heic = fileInfo.isHeic;
		const type = fileInfo.saveType;
		const forcedSaveType = fileInfo.forcedSaveType;
		let maxSize;
		if (!this.arg || this._destroyed) {
			if (isFunction(callback)) callback(false);
			return false;
		}
		const previousImagesType = this.HTML5.ImagesType;
		maxSize = this.arg.selectImgSize * 1024 * 1024;

		function fail(message, code, detail) {
			this_.HTML5.ImagesType = previousImagesType;
			this_.SendUserMsg(message, 5e3, 0, TIP_COLORS.error, "#fff", false);
			this_.emitError("load", code || "LOAD_ERROR", message, detail);
			if (isFunction(callback)) callback(false);
			return false;
		}

		/*本地导入统一走 ImageSource：这里只补充实例、格式与并发令牌*/
		function readSource(source, originalBlob) {
			return ImageSource.open({
				instance: this_,
				html5: this_.HTML5,
				arg: this_.arg,
				source: source,
				mime: fileType,
				type: type,
				forcedSaveType: forcedSaveType,
				zip: this_.arg.loadImgZip,
				keepGif: fileType === "image/gif" && !forcedSaveType,
				originalBlob: originalBlob,
				guard: function() {
					/*并发选择时旧读取结果直接丢弃*/
					return loadToken === this_._loadToken;
				},
				success: function(previewUrl) {
					this_.run(previewUrl, callback);
				},
				fail: function(reason, detail) {
					if (reason === "gif") {
						fail(t("error.gif.noAnim"), "GIF_UNSUPPORTED");
					} else if (reason === "read") {
						fail(t("error.image.readRetry"), "READ_ERROR");
					} else if (reason === "convert") {
						fail(t("error.heic.convertHint"), "HEIC_DECODE_ERROR", detail);
					} else {
						fail(t("error.image.decode"), "DECODE_ERROR");
					}
				}
			});
		}

		if (!file || !isNumber(file.size) || !isFinite(file.size)) {
			return fail(t("error.file.choose"), "INVALID_FILE", file || null);
		}
		/*先按真实 MIME 排除明确的非图片类型（text/plain 等），避免被误报成“白名单不允许”；
		  通用二进制 MIME 交给扩展名白名单和浏览器解码，兼容 imageTypes 自定义格式*/
		const mimeIsImage = /^image\//i.test(fileType),
			mimeGeneric = !fileType || fileType === "application/octet-stream";
		if (!heic && fileType && (
			(!mimeIsImage && !mimeGeneric) ||
			(!this.arg.imageTypes && !LOAD_ALLOWED_TYPES.includes(fileType))
		)) {
			return fail(t("error.file.chooseTypes"), "UNSUPPORTED_TYPE", {
				fileName: file.name || "",
				fileType: fileType,
				size: file.size
			});
		}
		const fileExt = getImageExtension(file && file.name) || getExtensionByType(fileType);
		if (this.arg.imageTypes && (!fileExt || !this.arg.imageTypes.includes(fileExt))) {
			return fail(t("error.image.typeDenied") + imageTypesText(this.arg.imageTypes), "TYPE_NOT_ALLOWED", {
				fileName: file.name || "",
				fileType: fileType,
				allowed: this.arg.imageTypes
			});
		}
		if (file.size <= 0) {
			return fail(t("error.file.empty"), "EMPTY_FILE");
		}
		if (file.size > maxSize) {
			return fail(t("error.file.tooBig") + Math.round(maxSize / 1024 / 1024) + "M", "FILE_TOO_LARGE", {
				size: file.size,
				maxSize: maxSize
			});
		}
		if (!window.FileReader) {
			return fail(t("error.file.localUnsupported"), "READER_UNSUPPORTED");
		}
		/*校验通过后才清理旧状态并占用新令牌：无效文件不影响当前图片、完成层与相机占用；本地结果地址等真正导入新图时由 run 释放*/
		this.releaseMemory({ camera: true });
		loadToken = this._loadToken = this._loadToken + 1;
		/*强制静态的 GIF 切断动画源，保存不再走回 gif 模块*/
		if (fileType === "image/gif" && forcedSaveType) detachGifAnimation(this, false);
		/*HEIC 的 PNG 只作为加载/裁剪基准，截图输出默认 JPEG；saveImgType 强制时按强制格式；HEIC 解码成功后再写入类型，避免失败污染当前图片*/
		if (!(fileType === "image/gif" && !forcedSaveType) && !heic) {
			this.HTML5.ImagesType = saveImgMime(forcedSaveType, type);
		}
		if (heic) {
			tipWithLang(this, "tip.heicConverting", { duration: 0, speed: 1, color: TIP_COLORS.wait, hideBar: true, mark: true });
		}
		/*强制静态的 GIF 不保留原始动图作为保存基准，保存统一使用重编码后的首帧静态图*/
		readSource(file, fileType === "image/gif" && forcedSaveType ? null : file);
		return true;
	}
	on(name, fun) {
		if (isFunction(fun)) {
			const key = eventKeyOf(name);
			(this._events[key] || (this._events[key] = [])).push(fun);
			if (key === EVENT_CROP_CHANGE) this._cropHookActive = true;
		}
		return this;
	}
	emit(name) {
		let list = this._events[eventKeyOf(name)],
			i;
		let canceled = false;
		if (!isArray(list) || !list.length) return this;
		/*复制一份再遍历：监听器内部新增/移除监听不会影响本次触发*/
		list = list.slice();
		const args = Array.prototype.slice.call(arguments, 1);
		for (i = 0; i < list.length; i++) {
			try {
				if (list[i].apply(this, args) === false) canceled = true;
			} catch (error) {
				/*单个监听器异常不影响其他监听器和插件后续流程*/
			}
		}
		return canceled ? false : this;
	}
	getImageType(url) {
		const ext = getImageExtension(url);
		return ext ? (getImageTypeByName(`x.${ext}`) || "image/jpeg") : "image/jpeg";
	}
	closeCamera() {
		/*先摘掉实例引用并释放流，dialog 的 close 事件再进来时不会重复关闭*/
		try {
			releaseCamera(this);
		} finally {
			hideCameraBox(this.dom && this.dom.CamBox);
		}
	}
	buildDOM(arg) {
		const p = this.idPrefix;
		let container = arg.container;
		let html;
		let wrap;
		/*任一布局启用特效栏就保留面板节点，另一布局在布局切换时隐藏*/
		const effectsOn = effectsEnabled(arg, false) || effectsEnabled(arg, true);
		const imageAccept = getImageAccept(arg.imageTypes);
		let albumHTML;
		const albumItems = [];
		container = resolveContainerElement(container);
		if (!container || !isFunction(container.appendChild)) throw new Error(t("error.init.container"));
		arg.container = container;
		const effectsHTML = buildEffectsMarkup();
		albumHTML = buildAlbumMarkup(arg.album, albumItems);
		/*以实际渲染的有效项为准，点击与追加导入都直接读 arg.album*/
		arg.album = albumItems;
		html = buildWidgetHTML(arg, p, effectsHTML, albumHTML, imageAccept);
		wrap = document.createElement("div");
		wrap.className = "shearphoto-widget";
		wrap.innerHTML = html;
		container.appendChild(wrap);
		this.dom = queryDom(p);
		applyArgShortcuts(arg, this.dom, effectsOn);
	}
	bindUI() {
		prepareUI(this);
		bindToolbar(this);
		const up = createUploader(this);
		const noCamera = bindCameraUI(this, up);
		bindAlbumUI(this, noCamera);

	}

	init(arg) {
		let selectBoxRoot;
		if (!isObject(arg)) throw new Error(t("error.init.invalid"));
		if (this.arg) throw new Error(t("error.init.duplicated"));
		if (this._destroyed) throw new Error(t("error.init.destroyed"));
		normalizeInitOptions(arg);
		/*核心样式随脚本发布：第一次 init 时注入，页面不再需要 <link>；injectCss:false 可关闭*/
		if (arg.injectCss !== false) injectCss();
		/*插件依赖目录：已在 normalizeInitOptions 归一化，页面内共享同一套静态资源*/
		shearphoto.pluginUrl = arg.pluginUrl;
		const mobileUI = arg.mobileUI;
		/*强制使用 HTML5，本地压缩、本地截图后直接提交*/
		this.HTML5.IfHTML5(this.transform, true);
		if (!this.HTML5.canvas) throw new Error(t("error.upload.unsupported"));
		/*container 必填，由 buildDOM 统一校验并挂载；缺失时直接报错*/
		this.buildDOM(arg);
		/*工具条升到根节点，横向拉满整个插件宽度（含左侧特效栏）*/
		if (arg.Shearbar && arg.Shearbar.parentNode && arg.Shearbar.parentNode.parentNode) {
			arg.Shearbar.parentNode.parentNode.appendChild(arg.Shearbar);
		}
		/*移动端选图界面升到根节点，未选图时可占满整行宽度*/
		selectBoxRoot = mobileUI && arg.SelectBox && arg.SelectBox.parentNode && arg.SelectBox.parentNode.parentNode && arg.SelectBox.parentNode.parentNode.parentNode;
		if (selectBoxRoot) selectBoxRoot.appendChild(arg.SelectBox);
		/*移动端布局由类名驱动，让 mobileBreakpoint / mobile 参数真正控制排版*/
		if (mobileUI && this.dom && this.dom.root) {
			const widget = this.dom.root.parentNode;
			addClass(widget, "shearphoto-mobile");
			if (previewEnabled(arg, true)) addClass(widget, "shearphoto-mobile-preview");
			syncMobileMetrics(arg, widget, false);
		}
		/*特效栏宽度变量桌面和移动端都要同步*/
		syncEffectsWidth(arg, this.dom && this.dom.root ? this.dom.root.parentNode : false, false);
		if (!arg.scope) throw new Error(t("error.init.containerScope"));
		this.arg = arg;
		/*option 钩子或提前通过 on 订阅的 cropChange 监听器存在时才启用钩子计算*/
		const cropListeners = this._events[EVENT_CROP_CHANGE];
		this._cropHookActive = isFunction(arg.cropChange) || !!(cropListeners && cropListeners.length);
		/*按参数与当前断点确定截框形状（圆形/矩形）*/
		syncRoundCropState(this);
		/*供预览/特效面板切换显示状态时回调，重新计算移动端宽度*/
		arg._spInstance = this;
		LIVE_INSTANCES.add(this);
		/*支持在 init 里直接传 complete 回调；也保留 photo.complete = fn 的写法*/
		if (isFunction(arg.complete)) this.complete = arg.complete;
		arg.Shearbar.style.display = "none";
		arg.scope.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		arg.scope.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		const scopeparentNode = arg.scope.parentNode;
		scopeparentNode.style.width = scopeparentNode.parentNode.style.width = arg.scopeWidth + "px";
		this.HTML5.HTML5LT(arg.translate3d && isString(this.transform) ? this.transform : "");
		if (arg.Border > 0) {
			/*自定义边框模式下隐藏 svg 虚线，尺寸恢复 content-box 保持原有 formAllW 算法*/
			arg.DashSvg.style.display = "none";
			arg.form.style.webkitBoxSizing = arg.form.style.boxSizing = "content-box";
			for (const tip of Object.values(arg.to)) {
				tip.style.border = `1px solid ${arg.BorderColor}`;
				tip.style.background = arg.BorderColor;
				tip.style.opacity = 1;
			}
			arg.form.style.border = `${arg.Border}px  ${arg.BorderStyle}  ${arg.BorderColor}`;
		}
		/*阴影颜色只解析一次，编辑态直接复用*/
		arg._spMaskColor = resolveMaskColor(arg);
		this.preview.arg = arg;
		/*工具条拉满整个插件宽度，旋转按钮分列滑条左右*/
		arg.Shearbar.style.width = "100%";
		arg.Shearbar.style.marginLeft = "0";
		arg.Shearbar.style.marginRight = "0";
		/*安卓长按图片会弹出“保存图片”菜单并打断拖动，编辑态统一屏蔽截图区右键/长按菜单；
		  完成界面（桌面端挂在截图区内）保留右键，方便直接另存结果图*/
		this.addEvent(arg.scope, {
			dragstart: preventDefaultEvent,
			contextmenu: function(event) {
				if (!(arg._spInstance && arg._spInstance._completed)) event.preventDefault();
			}
		});
		if (arg.Effects) {
			const EffectsA = arg.Effects.getElementsByTagName("a");
			let EffectsAi;
			this.HTML5.artwork = this.HTML5.Aclick = EffectsA[0];
			for (let i = 0; i < EffectsA.length; i++) {
				EffectsAi = EffectsA[i];
				EFFECT_NODES.set(EffectsAi, { instance: this, html5: this.HTML5, effectName: EffectsAi.getAttribute("StrEvent") });
				this.addEvent(EffectsAi, "click", onEffectClick);
			}
		}
		if (this.dom) {
			this.bindUI();
			this.bindPinch();
			if (this.dom.loading && this.dom.loading.parentNode) this.dom.loading.parentNode.removeChild(this.dom.loading);
			this.dom.root.style.visibility = "visible";
		}
		this.bindResponsive();
		showSourceTip(this);
		fireReady(this, arg);
		/*语言包必须等插件加载完毕（ready 之后）再请求；ready 回调内已销毁则不再切换语言*/
		if (!this._destroyed) applyInitLang(arg);
	}
	/*监听窗口变化，动态切换移动端布局 / 调整编辑区尺寸*/
	bindResponsive() {
		const this_ = this;
		let handleChange;
		if (this._responsiveBound) return;
		this._responsiveBound = true;
		/*事件回调只排队：视口与容器宽度的布局读取统一放到帧内，避免三路通知各自强制一次布局；
		  逐帧重排已经覆盖拖动过程，最后一帧就是最终尺寸，不再额外做延时重排*/
		handleChange = function() {
			if (!this_.arg || !this_.arg.container) return;
			this_.scheduleResponsiveLayout();
		};
		this.addEvent(window, "resize", handleChange);
		this.addEvent(window, "orientationchange", handleChange);
		/*保存同一个引用，destroy 时才能正确解绑*/
		this._responsiveHandler = handleChange;
		/*记录初始尺寸，跳过 ResizeObserver 对初始布局的重复通知*/
		if (this.arg && this.arg.container) this.updateResponsiveBaseline(this.measureResponsiveFrame());
		if (isFunction(window.ResizeObserver) && this.arg && this.arg.container) {
			this._resizeObserver = new window.ResizeObserver(handleChange);
			this._resizeObserver.observe(this.arg.container);
		}
	}
	/*响应式测量帧：视口尺寸、布局模式、容器布局实测一次算齐，
	  排版与去重基准共用同一份数据，避免同一帧内重复读布局触发强制重排*/
	measureResponsiveFrame(containerWidth) {
		const arg = this.arg;
		const viewportSize = readViewportSize();
		const mobileLayout = isMobileLayout(arg, viewportSize);
		const widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		const editing = responsiveEditing(this);
		const baseWidth = responsiveBaseWidth(arg, mobileLayout);
		/*固定像素宽度且非编辑态时排版只用容器自身宽度，不必走祖先链测量*/
		const info = isString(baseWidth) || editing ? measureContainerLayoutWidth(arg.container, widget) : null;
		const resolved = resolveResponsiveContainerWidth(arg, widget, mobileLayout, baseWidth, editing, containerWidth, info);
		return {
			viewportSize: viewportSize,
			mobileLayout: mobileLayout,
			widget: widget,
			editing: editing,
			baseWidth: baseWidth,
			info: info,
			layoutWidth: resolved.layoutWidth,
			width: resolved.width
		};
	}
	/*记录本轮响应式基准，避免 resize / ResizeObserver 重复重排；
	  宽度与布局模式取自同一次测量，保证去重口径和排版口径一致；
	  布局模式也参与比较：跨断点时即使两种模式排版宽度相同也要重排一次*/
	updateResponsiveBaseline(frame) {
		const viewportSize = frame.viewportSize;
		this._responsiveLastWidth = frame.width;
		this._responsiveLastMobile = frame.mobileLayout;
		this._responsiveLastViewportWidth = viewportSize[0];
		this._responsiveLastViewportHeight = viewportSize[1];
	}
	/*响应式收尾：移动端 widget 像素宽度已在布局前同步断开宽度循环；
	  桌面端恢复 widget 原样式并记录上次桌面外框宽度，供跨断点探测使用，最后刷新响应式基准*/
	commitResponsiveLayout(widget, containerWidth, mobileLayout) {
		const arg = this.arg;
		let root;
		let outer;
		if (!mobileLayout) {
			root = this.dom && this.dom.root;
			outer = root ? parseFloat(root.style.width) || 0 : 0;
			if (widget && arg._spMobileWidgetSaved) {
				widget.style.width = arg._spMobileWidgetSaved.width;
				widget.style.maxWidth = arg._spMobileWidgetSaved.maxWidth;
				arg._spMobileWidgetSaved = null;
			}
			this._spDesktopOuter = outer > 0 ? outer : containerWidth;
		}
		/*排版后重新量一次容器宽度作为基准：下一轮测量用的是同一套解析口径，尺寸没变时不会多余重排*/
		this.updateResponsiveBaseline(this.measureResponsiveFrame());
	}
	/*按当前容器和视口重新计算布局；containerWidth 由调用方传入时复用，避免重复读取布局；
	  frame 由调用方传入时复用已测好的视口、布局模式与容器布局，避免同一帧内重复读布局*/
	ResponsiveLayout(containerWidth, retry = 0, frame) {
		if (!isNumber(retry)) throw new TypeError("ResponsiveLayout retry 必须是数字");
		const arg = this.arg;
		let preview;
		let previewBase;
		let previewBaseWidth;
		let hasPreview;
		let effectsShown;
		let mobileLayout;
		let baseWidth;
		let baseHeight;
		let effectsWidth;
		let effectsSetting;
		let effectsMax;
		let previewMax;
		let previewPixels;
		let previewAreaWidth;
		let chromeWidth;
		let gaps;
		let layout;
		let size;
		let previewSame = true;
		if (!arg || !arg.scope || arg._spBaseWidth === undefined) return;
		/*测量帧只建一次：视口、布局模式、容器布局实测、编辑态与容器宽度全部复用*/
		const measure = frame || this.measureResponsiveFrame(containerWidth);
		mobileLayout = measure.mobileLayout;
		const widget = measure.widget;
		const editing = measure.editing;
		/*PC 用 scopeWidth/scopeHeight，移动端用 mobileScopeWidth/mobileScopeHeight*/
		baseWidth = measure.baseWidth;
		baseHeight = mobileLayout ? arg.mobileScopeHeight : arg._spBaseHeight;
		containerWidth = measure.width;
		if (mobileLayout && widget) containerWidth = probeMobileHostWidth(arg, widget, containerWidth);
		if (arg.mobileUI && !mobileLayout && widget) containerWidth = probeDesktopAutoWidth(this, arg, widget, containerWidth);
		syncMobileWidgetWidth(arg, widget, containerWidth, mobileLayout);
		/*特效栏宽度按当前容器宽度重新解析；auto 先让 CSS 撑开，再读实际宽度*/
		effectsSetting = arg.effectsWidth;
		effectsMax = effectsMaxWidth(containerWidth);
		/*特效区最大宽度 = 容器宽度 × 0.2：上限写进 CSS 变量，auto 撑开时也在这里截断，文字用省略号*/
		if (widget) setMobileVar(widget, "--shearphoto-effects-max-width", effectsMax > 0 ? effectsMax + "px" : null);
		if (effectsSetting !== "auto") {
			arg._spEffectsWidth = clampEffectsWidth(resolveScopeValue(effectsSetting, containerWidth), containerWidth);
		}
		/*特效栏先按目标布局同步显隐：选图/完成态隐藏，编辑态由 isEffects / mobileIsEffects 决定*/
		syncEffectsDisplay(arg, effectsEnabled(arg, mobileLayout) && editing);
		/*特效栏显隐、断点判定一次 pass 只算一次，向下复用*/
		effectsShown = effectsVisible(arg, mobileLayout);
		syncEffectsWidth(arg, widget, effectsShown);
		if (effectsSetting === "auto") {
			/*syncEffectsWidth 只在状态变化时写 class/变量：稳态下这里读宽度不会触发写后读的强制同步布局*/
			arg._spEffectsWidth = clampEffectsWidth(measureEffectsWidth(arg, effectsShown), containerWidth);
		}
		/*预览单格白边框占用：移动端 1px×2，桌面 2px×2；排列和占位宽度都按这个值算*/
		const previewBorder = previewBorderWidth(mobileLayout);
		/*当前布局没有预览配置时，预览不占布局宽度，也不做排列计算*/
		previewBase = editing ? previewBaseFor(arg, mobileLayout) : false;
		hasPreview = isArray(previewBase) && previewBase.length > 0;
		/*特效区宽、两侧栏间隔都实时占容器宽度；关闭的侧栏对应部分为 0*/
		effectsWidth = effectsShown ? arg._spEffectsWidth : 0;
		/*预览百分比使用稳定布局宽度作基准；否则固定 scopeWidth 的内容撑开型容器会被预览撑大后反复迭代。
		  百分比判定与像素解析都按配置引用缓存：同一份配置每轮只解析一次*/
		previewBaseWidth = containerWidth;
		if (hasPreview && previewPercentFlag(this, previewBase)) {
			previewBaseWidth = measure.layoutWidth || containerWidth;
		}
		/*预览区单格宽高上限 = (基准宽度 - 特效区宽度) × PREVIEW_MAX_RATIO；特效区关闭时按基准宽度算*/
		previewMax = Math.max(0, (previewBaseWidth - effectsWidth) * PREVIEW_MAX_RATIO);
		/*预览配置解析成像素并封顶，两个排版分支和迭代过程共用，避免重复解析百分比*/
		previewPixels = hasPreview ? capPreviewSizes(copyPreviewSizes(previewPixelsCache(this, previewBase, previewBaseWidth).sizes), previewMax) : [];
		/*间隔只读一次：截图区排版用 total，移动端工具条占位直接复用 preview*/
		gaps = pluginGaps(arg, this.preview.dom, effectsShown, hasPreview);
		chromeWidth = effectsWidth + gaps.total;
		preview = hasPreview ? clonePreview(previewBase) : arg.preview;
		if (!editing) {
			/*初始选图界面没有特效区和预览区：宽高取设定值与容器宽度的较小值*/
			size = resolveScopeSize(baseWidth, baseHeight, containerWidth, containerWidth);
		} else if (!hasPreview) {
			/*预览关闭：只按特效区宽度排版，不进入预览排列*/
			size = resolveScopeSize(baseWidth, baseHeight, containerWidth, Math.max(0, containerWidth - chromeWidth));
		} else {
			/*截图区优先：先按设定宽高给截图区留够位置，预览等比缩小到剩余宽度；
			   预览优先在一列里上下排，超过截图区高度才换到右侧新列*/
			const room = Math.max(0, containerWidth - chromeWidth);
			const wantWidth = resolveScopeValue(baseWidth, containerWidth);
			/*先按宽度上限收出截框宽度，再按 sh / sw 规则解析高度（高度不做上限限制）*/
			const widthBasis = clampScopeValue(wantWidth, room);
			const wantHeight = resolveScopeHeightValue(baseHeight, baseWidth, widthBasis);
			if (wantWidth < room && wantHeight < room) {
				layout = fitPreviewToSpace(
					previewPixels,
					Math.min(room - wantWidth, room - wantHeight),
					wantHeight,
					previewBorder
				);
				if (layout) {
					preview = layout.sizes;
					const finalWidth = clampScopeValue(wantWidth, room - layout.width);
					size = {
						width: finalWidth,
						height: resolveScopeHeightValue(baseHeight, baseWidth, finalWidth)
					};
				}
			}
			if (!size) {
				/*设定尺寸本身占满可用宽度（例如 100% / auto）：截图区和预览互相约束，迭代到稳定*/
				const fitted = fitPreviewScope(previewPixels, baseWidth, baseHeight, containerWidth, chromeWidth, previewBorder);
				preview = fitted.preview;
				size = fitted.size;
				layout = fitted.layout;
				/*预览全部无效时按没有预览的规则收尾*/
				if (!size) size = resolveScopeSize(baseWidth, baseHeight, containerWidth, Math.max(0, containerWidth - chromeWidth));
			}
		}
		/*特效栏 auto 宽度在高度出现滚动条后会变宽：按最终截框高度复测一次，
		  宽度变化时用新宽度重排，避免组件外框超出容器可用宽度*/
		if (effectsSetting === "auto" && effectsShown && size && arg.Effects) {
			syncEffectsHeight(arg, size.height);
			const finalEffectsWidth = clampEffectsWidth(measureEffectsWidth(arg, effectsShown), containerWidth);
			if (finalEffectsWidth > 0 && Math.abs(finalEffectsWidth - arg._spEffectsWidth) > 1) {
				arg._spEffectsWidth = finalEffectsWidth;
				if (retry < 4) return this.ResponsiveLayout(containerWidth, retry + 1);
			}
		}
		/*移动端工具条只在特效区和截图区之间居中：记下预览区实际占位（含间隔）；
		   预览未显示时不补占位，工具条跟随特效区 + 截图区居中*/
		previewAreaWidth = hasPreview && layout && this.preview.dom &&
			this.preview.dom.style.display !== "none" ? layout.width + gaps.preview : 0;
		arg._spPreviewAreaWidth = previewAreaWidth;
		/*视口宽度变化时百分比预览会重新解析，尺寸没变也要同步预览格子；预览关闭时跳过*/
		if (hasPreview) {
			if (isArray(preview) && isArray(arg.preview) && preview.length === arg.preview.length) {
				for (let i = 0; i < preview.length; i++) {
					if (preview[i][0] !== arg.preview[i][0] || preview[i][1] !== arg.preview[i][1]) {
						previewSame = false;
						break;
					}
				}
			} else if (preview !== arg.preview) {
				previewSame = false;
			}
		}
		if (size.width === arg.scopeWidth && size.height === arg.scopeHeight && mobileLayout === arg.mobileUI) {
			if (!previewSame) {
				/*仅预览尺寸随视口变化：只同步预览格子，不重排整张图*/
				arg.preview = preview;
				this.syncPreviewSize(arg);
				if (this.preview.dom && this.preview.dom.style.display !== "none") {
					this.preview.open_(arg);
				}
			}
			/*跨断点重建预览 DOM 时，上一轮在真正重排前就 return 了：
			   截图区 DOM 可能还停在上一个断点的尺寸，这里按最终尺寸补一次同步*/
			let resized = false;
			/*选择器尺寸也要和截框一起同步：编辑态收窄后完成界面恢复初始尺寸，再次回到选图界面时
			  若只判断截图区样式，隐藏期间残留旧宽度的选择器会跳过 resizeLayout，导致选图按钮居中偏移*/
			if (arg.scope && (arg.scope.style.width !== size.width + "px" ||
				arg.scope.style.height !== size.height + "px" ||
				(arg.SelectBox && (arg.SelectBox.style.width !== size.width + "px" ||
					arg.SelectBox.style.height !== size.height + "px")))) {
				this.resizeLayout();
				resized = true;
			}
			if (!resized) {
				/*预览尺寸/位置可能在上面的更新里用的是中间态：按当前图片和截框再渲染一次*/
				this.refreshPreview();
			}
			/*截图区尺寸没变，但特效区、工具条、滑块与完成界面可能随视口/语言变化*/
			finishResponsiveLayout(this, effectsShown, true);
			this.commitResponsiveLayout(widget, containerWidth, mobileLayout);
			return;
		}
		arg.scopeWidth = size.width;
		arg.scopeHeight = size.height;
		arg.preview = preview;
		if (mobileLayout !== arg.mobileUI) {
			arg.mobileUI = mobileLayout;
			this.applyMobile(mobileLayout, effectsShown);
		}
		/*完成界面与初始选图界面不参与编辑态预览：完成层显示期间不断改视口（尤其跨断点）时，
		  不能重建/打开预览 DOM，否则会把已隐藏的特效栏和预览区重新显示出来*/
		if (editing) {
			const oldPreviewDom = this.preview.dom;
			syncPreviewDom(this, arg);
			/*预览 DOM 刚创建或重建：再算一次，把预览区的实际间隔也算进最大承载宽度*/
			if (this.preview.dom && this.preview.dom !== oldPreviewDom) {
				this.ResponsiveLayout(containerWidth, retry);
				return;
			}
		}
		this.resizeLayout();
		finishResponsiveLayout(this, effectsShown, false);
		this.commitResponsiveLayout(widget, containerWidth, mobileLayout);
	}
	/*切换移动端 / 桌面端标记，并调整选图层的归属*/
	applyMobile(mobile, visible) {
		const arg = this.arg,
			widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		if (!widget) return;
		/*跨断点后截图区实际渲染尺寸缓存失效*/
		this._scopeRenderedW = 0;
		this._scopeRenderedH = 0;
		if (mobile) {
			addClass(widget, "shearphoto-mobile");
			visible ? addClass(widget, "shearphoto-mobile-effects") : removeClass(widget, "shearphoto-mobile-effects");
			previewEnabled(arg, true) ? addClass(widget, "shearphoto-mobile-preview") : removeClass(widget, "shearphoto-mobile-preview");
			syncMobileMetrics(arg, widget, visible);
			if (arg.SelectBox && arg.SelectBox.parentNode !== this.dom.root) {
				this.dom.root.appendChild(arg.SelectBox);
			}
		} else {
			removeClass(widget, "shearphoto-mobile");
			removeClass(widget, "shearphoto-mobile-effects");
			removeClass(widget, "shearphoto-mobile-preview");
			syncMobileMetrics(arg, widget, visible);
			if (arg.SelectBox && arg.SelectBox.parentNode !== arg.scope) {
				arg.scope.insertBefore(arg.SelectBox, arg.relat);
			}
		}
		/*跨断点后按移动端优先级重新切换拉伸手柄显隐和截框形状*/
		syncResizeHandleState(this);
		syncRoundCropState(this);
		syncPreviewRoundState(this);
	}
	/*特效栏显示/隐藏后同步截图区圆角状态，移动端再按实际占用宽度重排*/
	syncEffectsLayout() {
		const arg = this.arg;
		const widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		let visible;
		let hasEffects;
		if (!arg || !widget) return;
		visible = effectsVisible(arg);
		syncEffectsWidth(arg, widget, visible);
		if (!arg.mobileUI) return;
		hasEffects = hasClass(widget, "shearphoto-mobile-effects");
		/*特效栏显隐状态没有变化时不需要再重排，避免 resize 期间产生成倍的空重排*/
		if (visible === hasEffects) return;
		visible ? addClass(widget, "shearphoto-mobile-effects") : removeClass(widget, "shearphoto-mobile-effects");
		/*放到当前调用栈之后执行，避免预览/特效打开过程中重复排版*/
		if (this._syncTimer) clearTimeout(this._syncTimer);
		if (!this._syncEffectsFrame) {
			const this_ = this;
			this._syncEffectsFrame = function() {
				this_._syncTimer = null;
				this_.ResponsiveLayout();
			};
		}
		this._syncTimer = setTimeout(this._syncEffectsFrame, 0);
	}
	/*只调整尺寸和位置，不重建 DOM，图片、旋转和特效都保留*/
	resizeLayout() {
		const arg = this.arg;
		const scope = arg.scope;
		/*旧尺寸直接取上一轮记下的实际渲染尺寸，省掉一次 offsetWidth、offsetHeight 布局读取*/
		const oldScopeW = this._scopeRenderedW || scope.offsetWidth;
		const oldScopeH = this._scopeRenderedH || scope.offsetHeight;
		const oldFrameW = this.formAllW;
		const oldFrameH = this.formAllH;
		let previewShown;
		scope.style.width = arg.SelectBox.style.width = arg.scopeWidth + "px";
		scope.style.height = arg.SelectBox.style.height = arg.scopeHeight + "px";
		/*没载入图片、已点“重新选择”，或当前布局没有预览配置时，预览处于隐藏状态，resize 不能把它重新显示出来*/
		previewShown = this.preview.dom && this.preview.dom.style.display !== "none";
		if (previewShown) {
			this.syncPreviewSize(arg);
			this.preview.open_(arg);
		} else {
			/*无预览时外层宽度、工具条宽度统一交给工具条布局同步*/
			syncShearbarWidth(arg, !!(arg.Effects && arg.Effects.style.display !== "none"));
		}
		if (!this.ImgWidth) return;
		/*按新的编辑区尺寸重新摆放图片和截框*/
		const scopeW = scope.offsetWidth;
		const scopeH = scope.offsetHeight;
		this.BoxW = scopeW;
		this.BoxH = scopeH;
		/*记住本轮实际渲染尺寸：下一轮 resizeLayout 直接当旧尺寸用，省掉一次布局读取*/
		this._scopeRenderedW = scopeW;
		this._scopeRenderedH = scopeH;
		/*max="auto" 时工作图上限跟随截图区尺寸，先重算再还原截框*/
		this.refreshMaxLimit();
		this.saveL = this.saveT = false;
		this.formLeft = this.formTop = false;
		const shrink = scopeW < oldScopeW - 1 || scopeH < oldScopeH - 1;
		const grow = scopeW > oldScopeW + 1 || scopeH > oldScopeH + 1;
		let presetSize;
		let maxW;
		let maxH;
		let restoreSize = null;
		let restoreMin;
		/*百分比宽高按截图区实际宽度重算：不能只看 offsetWidth 前后变化，
		  移动端 CSS 可能先把实际宽度收窄，再由脚本写入同值，严格比较会漏掉百分比；
		  纯数字配置返回 null，保持原有固定像素逻辑*/
		presetSize = resolveResponsiveCropSize(arg, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, this.min);
		if (presetSize) {
			restoreSize = presetSize;
			this._cropRestore = false;
		} else {
			/*缩小时记住当前截框尺寸，恢复大视口时还原，避免被临时压小后回不来*/
			if (shrink && oldFrameW > this.Mdouble && oldFrameH > this.Mdouble) {
				this._cropRestore = [oldFrameW, oldFrameH];
			}
			if (grow && this._cropRestore) {
				maxW = Math.min(this.BoxW, this.ImgWidth);
				maxH = Math.min(this.BoxH, this.ImgHeight);
				if (maxW >= this._cropRestore[0] && maxH >= this._cropRestore[1]) {
					restoreSize = [this._cropRestore[0], this._cropRestore[1]];
					this._cropRestore = false;
				}
			}
			if (!restoreSize) {
				/*没有可还原的旧尺寸时，只处理被压到 min 以下的极端情况；
				  编辑区本身小于 min 时按可用空间降级，避免截框直接变成 0*/
				restoreMin = Math.min(this.min, Math.max(1, Math.min(this.BoxW, this.BoxH) - 2));
				restoreSize = getCropRestoreSize(arg, this.formAllW, this.formAllH, this.BoxW, this.BoxH, this.ImgWidth, this.ImgHeight, restoreMin);
			}
		}
		if (restoreSize) {
			this.formAllW = restoreSize[0];
			this.formAllH = restoreSize[1];
			this.formW = CropBox.inner(restoreSize[0], this.Mdouble);
			this.formH = CropBox.inner(restoreSize[1], this.Mdouble);
		}
		/*整段布局会多次移动截框（setinitial / SetCenter），静默中间态，只在最终位置触发一次钩子；
		  预览同理：中间态不重复写预览 DOM，末尾由 refreshPreview 按最终几何渲染一次；外层已静默时保持静默*/
		const cropQuietBefore = this._cropQuiet;
		this._cropQuiet = true;
		this._previewQuiet = true;
		this.setinitial(arg, true);
		if (this.MoveDiv) {
			/*截图区尺寸已由 setinitial 写进 relat：MoveWidth / MoveHeight / DivW / DivH 直接按实例值同步，
			  SetCenter 的 centerFront 也给同一份尺寸，不需要再读一次布局*/
			this.MoveDiv.arg.MoveWidth = this.relatW;
			this.MoveDiv.arg.MoveHeight = this.relatH;
			this.MoveDiv.DivW = CropBox.outer(this.formW, this.Mdouble);
			this.MoveDiv.DivH = CropBox.outer(this.formH, this.Mdouble);
			/*尺寸变化后重新居中截框，避免载图时移动端特效栏展开、截图区收缩后截框停在旧坐标*/
			this.MoveDiv.SetCenter(this.MoveDiv.arg);
		}
		this._cropQuiet = cropQuietBefore;
		this._previewQuiet = false;
		/*缩放条几何（可移动距离 / 轨道高度）变了才重建拖动映射并还原滑块位置，没变时保留当前位置*/
		this.refreshZoomBar();
		/*图片和截框都摆好后按当前几何再通知钩子并渲染一次预览*/
		this.refreshPreview();
		if (this._completed) this.layoutComplete();
	}
	/*视口变化但截图区尺寸没变时，工具栏宽度也可能变化；重新对齐缩放滑块，避免蓝点偏移*/
	refreshZoomBar() {
		const arg = this.arg;
		const track = arg && arg.ZoomDist;
		const bar = arg && arg.ZoomBar;
		const state = this._zoomState;
		let maxL;
		let trackHeight;
		let scale;
		if (!this.ImgWidth || !track || !bar || !track.offsetWidth || !bar.offsetWidth) return;
		maxL = Math.max(0, track.offsetWidth - bar.offsetWidth);
		trackHeight = track.clientHeight;
		/*可移动距离和轨道高度都没变时保留当前位置，避免每次 resize 都重建拖动映射把滑块重置*/
		if (Math.abs(maxL - (this._zoomMaxL || 0)) <= 1 && trackHeight === this._zoomTrackHeight) return;
		scale = currentZoomScale(this);
		if (!(scale > 0) || !isFinite(scale)) scale = 1;
		/*轨道与滑块节点没换时只更新几何，省掉每帧 new MoveDiv + 重绑拖动事件；
		  节点被重建（跨断点重建工具栏）时只能整体重建拖动映射*/
		if (state && state.track === track && state.Draggable === bar) {
			this.updateZoomGeometry();
		} else {
			this.zoom();
		}
		this.restoreZoom(scale);
	}
	/*缩放条几何就地更新：轨道与滑块尺寸变化时同步拖动映射和滑块位置，
	  不重建 MoveDiv、不重绑事件，避免 resize 期间反复创建和销毁监听*/
	updateZoomGeometry() {
		const state = this._zoomState;
		const zoom = state.zoom;
		const track = state.track;
		const Draggable = state.Draggable;
		const trackW = track.offsetWidth;
		const trackH = track.offsetHeight;
		const barW = Draggable.offsetWidth;
		const barH = Draggable.offsetHeight;
		const maxL = Math.max(0, trackW - barW);
		zoom.ReckonWH = { W: trackW, H: trackH, CW: trackW, CH: trackH };
		zoom.DivW = barW;
		zoom.DivH = barH;
		zoom.arg.MoveWidth = trackW;
		zoom.arg.MoveHeight = trackH;
		state.bisect = maxL * .5;
		state.magnify = 200 / state.bisect;
		state.Zoomout = 90 / state.bisect;
		state.barWidth = barW;
		state.barTop = Math.max(0, Math.round((track.clientHeight - barH) / 2));
		/*轨道位置可能随布局变化，拖动中的缓存矩形作废，下次拖动重新量*/
		state.trackRect = null;
		this._zoomMaxL = maxL;
		this._zoomBisect = state.bisect;
		this._zoomBarWidth = barW;
		this._zoomBarTop = state.barTop;
		this._zoomTrackHeight = track.clientHeight;
	}
	/*视口切换后重新挂载截图完成层，避免跨断点后被旧的挂载点或旧高度卡住*/
	layoutComplete() {
		const arg = this.arg;
		const complete = this._completeNode;
		if (!arg || !complete) return;
		const scope = arg.scope;
		/*完成层始终挂在截图区，跨断点后由响应式布局重新给截图区定尺寸*/
		if (complete.parentNode !== scope) scope.insertBefore(complete, scope.childNodes[0]);
		/*值没变时跳过写入，避免每次布局通知都触发样式失效*/
		const height = arg.scopeHeight + "px";
		if (complete.style.height !== height) complete.style.height = height;
		if (complete.style.minHeight !== height) complete.style.minHeight = height;
		layoutCompleteImages(this);
	}
	/*按当前预览像素 pair 重设预览框，窗口收缩时预览不会超出可用宽度*/
	syncPreviewSize(arg) {
		const preview = this.preview;
		const sizes = arg.preview;
		let nodes;
		let pair;
		let i;
		if (!preview.dom || !isArray(sizes)) return;
		nodes = preview.tileNodes || preview.dom.getElementsByTagName("a");
		if (!nodes.length) return;
		for (i = 0; i < nodes.length && i < sizes.length; i++) {
			pair = sizes[i];
			const w = pair[0] + "px",
				h = pair[1] + "px";
			if (nodes[i].style.width !== w) nodes[i].style.width = w;
			if (nodes[i].style.height !== h) nodes[i].style.height = h;
		}
		/*尺寸变化后重新判断上下/左右排列，并同步占位宽度*/
		applyPreviewLayout(preview, arg);
	}
	/*按当前图片实际显示尺寸和截框位置重新渲染预览：
	   裁剪钩子和右侧预览共用同一套刷新入口，预览关闭时也照常触发钩子*/
	refreshPreview(TF = true, syncWH = true) {
		const preview = this.preview;
		/*预览关闭且没有 cropChange 钩子时直接跳过，不进入后续参数读取与预览判断*/
		if (!this._cropHookActive && (!preview || !preview.dom)) return;
		const arg = this.arg;
		let style;
		let width;
		if (this._cropHookActive) notifyCropChange(this);
		if (this._previewQuiet || !arg || !preview || !preview.dom || preview.dom.style.display === "none") return;
		if (!(this.formAllW > 0) || !(this.formAllH > 0)) return;
		if (!isNumber(this.ImgDomL) || !isNumber(this.ImgDomT)) return;
		if (syncWH) {
			/*预览图按主图当前显示宽度映射：工作图可能被压缩/缩放，用原图尺寸会让预览画面和截框对不上*/
			style = arg.ImgMainStyle || (arg.ImgMain && arg.ImgMain.style);
			width = style ? safeParseFloat(style.width) : 0;
			if (width > 0 && this.ImgScales > 0) {
				setPreviewWH(this, Math.round(width), Math.max(1, Math.round(width / this.ImgScales)));
			}
		}
		preview.handle(previewStateFor(this, TF));
	}
	/*根据当前缩放比例还原缩放条滑块位置*/
	restoreZoom(scale) {
		const arg = this.arg;
		const track = arg.ZoomDist;
		const bar = arg.ZoomBar;
		let maxL;
		let bisect;
		let L;
		let top;
		if (!track || !bar || !track.clientWidth) return;
		/*优先使用拖动时的实际可移动距离，避免轨道边框造成几个像素的偏差*/
		maxL = this._zoomMaxL > 0 ? this._zoomMaxL : Math.max(0, track.clientWidth - (this._zoomBarWidth || bar.offsetWidth));
		bisect = this._zoomBisect > 0 ? this._zoomBisect : maxL / 2;
		if (!(scale > 0)) scale = 1;
		/*与 zoomMoveFun 的比例映射保持一致：0.1~1 对应左半段，1~3 对应右半段*/
		L = scale <= 1 ? (scale * 100 - 10) * bisect / 90 : (scale + 1) * bisect / 2;
		L = clampRange(L, 0, maxL);
		top = isNumber(this._zoomBarTop) ? this._zoomBarTop : Math.max(0, Math.round((track.clientHeight - bar.offsetHeight) / 2));
		this.HTML5.setLT(bar, L + "px", top + "px");
	}
	zoom() {
		const this_ = this;
		/*重建前先清理上一轮缩放条拖动与轨道监听，避免重复绑定泄漏；先清理再判断参数，arg 失效时旧监听也能解绑*/
		if (isFunction(this_.zoomEve)) {
			this_.zoomEve();
			this_.zoomEve = false;
		}
		if (!this_.arg || !this_.arg.ZoomDist || !this_.arg.ZoomBar) return;
		const zoom = new window.shearphoto.MoveDiv();
		zoom._size_(this_.arg.ZoomDist);
		zoom.selectionempty = this_.selectionempty;
		zoom.HTML5 = this.HTML5;
		const Draggable = this_.arg.ZoomBar;
		const track = this_.arg.ZoomDist;
		let MH;
		let MW;
		let trackHeight;
		const PRO = this_.arg.proportional[0];
		if (PRO) {
			MH = this_.min;
			MW = Math.round(MH * PRO);
			if (MW < this_.min) {
				MW = this_.min;
				MH = Math.round(MW / PRO);
			}
		} else {
			MW = MH = this_.min;
		}
		/*保持原变量语义：先声明后赋值，zoomMoveFun 在赋值点之前被调用时读到 undefined 而不是抛 TDZ*/
		const state = {
			this_: this_,
			zoom: zoom,
			track: track,
			Draggable: Draggable,
			MW: MW,
			MH: MH,
			bisect: undefined,
			magnify: undefined,
			Zoomout: undefined,
			barTop: undefined,
			barWidth: undefined,
			/*缓存轨道位置：拖动过程中页面不会移动，避免每个 touchmove 都强制重排*/
			trackDrag: null,
			trackLast: 0,
			trackRect: null,
			handler: null
		};
		state.handler = new ZoomTrackHandler(state);
		zoom.run({
			to: [Draggable],
			form: Draggable,
			MoveWidth: zoom.ReckonWH.W,
			MoveHeight: zoom.ReckonWH.H,
			shifting: new Array(),
			center: 1,
			zIndex: 100,
			DivDownFun: zoomDivDownFun,
			DivDownFunCtx: state,
			cursor: "pointer",
			MoveFun: zoomMoveFun,
			MoveCtx: state
		});
		const zoomMAx = zoom.ReckonWH.W - zoom.DivW;
		state.bisect = zoomMAx * .5;
		state.magnify = 200 / state.bisect;
		state.Zoomout = 90 / state.bisect;
		/*记录本次布局的可移动距离，resize 还原滑块时与拖动映射保持一致*/
		this._zoomMaxL = zoomMAx;
		this._zoomBisect = state.bisect;
		/*缓存滑块尺寸、纵向位置和轨道高度，拖动过程中不再反复读取布局；
		  轨道高度随断点变化，refreshZoomBar 靠它判断缩放条几何是否真的变了*/
		state.barWidth = Draggable.offsetWidth;
		trackHeight = track.clientHeight;
		state.barTop = Math.max(0, Math.round((trackHeight - Draggable.offsetHeight) / 2));
		this._zoomBarWidth = state.barWidth;
		this._zoomBarTop = state.barTop;
		this._zoomTrackHeight = trackHeight;
		/*进度条支持点击 / 拖动跳转；触摸事件使用 passive:false，并由 track 接管整段拖动*/
		this_._zoomState = state;
		this_.addEvent(track, "mousedown", state.handler);
		this_.addEvent(track, "touchstart", state.handler);
		this_.zoomEve = zoomCleanup;
	}
	PointerShape(Shape) {
		this.arg.ScopeStyle.cursor = this.arg.FormStyle.cursor = Shape;
	}
	DelPointerShape() {
		this.arg.ScopeStyle.cursor = "";
		this.arg.FormStyle.cursor = "move";
	}
	/*提示内容切换：交替两个等价 keyframes 重新触发动画，避免读取布局强制重排*/
	switchPoint(point) {
		if (!point) return;
		const next = point._tipSwitch === "shearphoto-point-switch-a" ? "shearphoto-point-switch-b" : "shearphoto-point-switch-a";
		point._tipSwitch = next;
		removeClass(point, "shearphoto-point-switch-a");
		removeClass(point, "shearphoto-point-switch-b");
		addClass(point, next);
	}
	et() {
		for (const [key, dom] of Object.entries(this.arg.to)) {
			let handler = this.DivDownEVe[key];
			if (!handler) {
				handler = this.DivDownEVe[key] = new CropResizeDownHandler(this, key);
			} else {
				this.delEvent(dom, { mousedown: handler, touchstart: handler });
			}
			this.addEvent(dom, { mousedown: handler, touchstart: handler });
		}
	}
	/*触摸屏双指缩放截框：以截框中心为基准缩放，靠近图片边缘时自动向图片内部扩展*/
	cancelPinch() {
		const state = this.pinchState,
			wasActive = !!(state && state.active);
		if (state) {
			state.active = false;
			if (state.raf && cancelFrame) cancelFrame(state.raf);
			state.raf = 0;
			state.last = null;
		}
		this.pinchActive = false;
		if (this.MoveDiv) {
			this.MoveDiv.pinchActive = false;
		}
		/*手势被外部中断（旋转、重置、销毁）时也要解除页面手势锁，避免页面永久不能滚动*/
		if (wasActive) unlockPageGesture();
	}
	bindPinch() {
		const this_ = this,
			scope = this.arg.scope,
			state = this.pinchState = {
				active: false,
				dist: 0,
				w: 0,
				h: 0,
				cx: 0,
				cy: 0,
				min: 0,
				max: 0,
				raf: 0,
				last: null,
				p0: { clientX: 0, clientY: 0 },
				p1: { clientX: 0, clientY: 0 }
			};
		/*坐标对象与数组全程复用，避免高刷屏每个 touchmove 分配小对象*/
		state.lastArr = [state.p0, state.p1];
		if (!scope || !scope.addEventListener) return;
		function distance(touches) {
			const dx = touches[0].clientX - touches[1].clientX,
				dy = touches[0].clientY - touches[1].clientY;
			return Math.sqrt(dx * dx + dy * dy) || 1;
		}
		function start(e) {
			/*保存期间不接管双指手势，避免修改截框并拦截页面滚动*/
			if (this_._saving) return;
			/*移动端关闭双指缩放后，不启动捏合手势，也不抢占页面触摸*/
			if (this_.arg.mobilePinch === false && this_.arg.mobileUI) return;
			if (!this_.formAllW || !e.touches || e.touches.length !== 2) return;
			e.cancelable && e.preventDefault();
			e.stopPropagation && e.stopPropagation();
			/*双指开始前先结算上一路拖动还没执行的最后一帧，避免尺寸回跳*/
			if (this_.DomMoveEve) this_.DomMoveEve.flush();
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) this_.MoveDiv.DomMoveEve.flush();
			/*取消上一轮尚未执行的帧，避免旧坐标覆盖本轮手势*/
			if (state.raf && cancelFrame) cancelFrame(state.raf);
			state.raf = 0;
			state.last = null;
			this_.pinchActive = true;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = true;
			state.active = true;
			lockPageGesture();
			state.dist = distance(e.touches);
			state.w = this_.formAllW;
			state.h = this_.formAllH;
			state.cx = this_.formLeft + state.w / 2;
			state.cy = this_.formTop + state.h / 2;
			state.min = Math.max(this_.min / state.w, this_.min / state.h);
			/*最大不超过整张图片；靠近边缘时由 L/T 约束自动向图片内部扩展*/
			state.max = Math.min(this_.relatW / state.w, this_.relatH / state.h);
			if (!(state.max > state.min)) state.max = state.min;
		}
		function apply(touches) {
			if (this_._destroyed) return;
			const ratio = this_.arg.proportional[0];
			const maxW = this_.relatW;
			const maxH = this_.relatH;
			const minW = this_.min < maxW ? this_.min : maxW;
			const minH = this_.min < maxH ? this_.min : maxH;
			let loH;
			let hiH;
			let scale = distance(touches) / state.dist;
			let iW;
			let iH;
			let L;
			let T;
			scale < state.min && (scale = state.min);
			scale > state.max && (scale = state.max);
			iW = Math.round(state.w * scale);
			iH = Math.round(state.h * scale);
			if (ratio) {
				/*按比例计算可用的整数高度区间，避免最小/最大尺寸把宽高比拉坏*/
				loH = Math.max(minH, Math.ceil(minW / ratio));
				hiH = Math.min(maxH, Math.floor(maxW / ratio));
				if (loH > hiH) {
					hiH = Math.min(maxH, Math.floor(maxW / ratio));
					loH = Math.min(hiH, minH);
				}
				iH = Math.min(Math.max(Math.round(iH), loH), hiH);
				iW = Math.round(iH * ratio);
				if (iW > maxW) {
					iH = Math.max(1, Math.floor(maxW / ratio));
					iW = Math.round(iH * ratio);
				} else if (iW < minW) {
					iW = minW;
					iH = Math.max(1, Math.floor(iW / ratio));
					iW = Math.round(iH * ratio);
				}
			} else {
				iW = Math.min(Math.max(iW, minW), maxW);
				iH = Math.min(Math.max(iH, minH), maxH);
			}
			/*兜底：四舍五入后仍不能超出图片*/
			iW > maxW && (iW = maxW);
			iH > maxH && (iH = maxH);
			/*位置保留亚像素：尺寸取整后中心可能落在 .5px，四舍五入会让连续双指缩放每次偏移 0.5px*/
			L = state.cx - iW / 2;
			T = state.cy - iH / 2;
			L = clampRange(L, 0, maxW - iW);
			T = clampRange(T, 0, maxH - iH);
			this_._cropRestore = false;
			this_.formAllW = iW;
			this_.formAllH = iH;
			this_.formW = CropBox.inner(iW, this_.Mdouble);
			this_.formH = CropBox.inner(iH, this_.Mdouble);
			this_.formLeft = L;
			this_.formTop = T;
			this_.saveL = L + this_.relatL;
			this_.saveT = T + this_.relatT;
			/*尺寸加在小图上，位置移动外层的截框容器，和拉伸手柄的布局方式保持一致*/
			this_.HTML5.setLT(this_.formParent, L + "px", T + "px");
			setFormSize(this_, this_.formW, this_.formH);
			/*缩放截框时临时冻结大图，避免 traverse 跟随计算导致图片抖动*/
			movePhotoStill(this_);
		}
		function move(e) {
			if (!state.active || !e.touches || e.touches.length !== 2) {
				/*单指拖动/拉伸时，部分 WebView 会把 document 级 touchmove 当 passive，
				  这里在 scope 上再兜底阻止一次页面滚动*/
				if (e.touches && e.touches.length === 1 && e.cancelable &&
					(this_.DomMoveEve || (this_.MoveDiv && this_.MoveDiv.DomMoveEve))) {
					e.preventDefault();
				}
				return;
			}
			e.cancelable && e.preventDefault();
			/*只记录最新坐标，每帧最多更新一次 DOM，降低高刷屏上的重排次数*/
			state.p0.clientX = e.touches[0].clientX;
			state.p0.clientY = e.touches[0].clientY;
			state.p1.clientX = e.touches[1].clientX;
			state.p1.clientY = e.touches[1].clientY;
			state.last = state.lastArr;
			if (state.raf) return;
			if (!requestFrame) {
				apply(state.last);
				state.last = null;
				return;
			}
			state.raf = requestFrame(frame);
		}
		function frame() {
			state.raf = 0;
			const touches = state.last;
			state.last = null;
			if (state.active && touches) apply(touches);
		}
		function end(e) {
			/*手指离开前把最后一帧坐标补上，避免松手时停在上一帧*/
			if (state.raf && cancelFrame) cancelFrame(state.raf);
			state.raf = 0;
			if (state.last && state.active) {
				apply(state.last);
				state.last = null;
			}
			if (!state.active) return;
			if (e.touches && e.touches.length > 1) return;
			state.active = false;
			this_.pinchActive = false;
			if (this_.MoveDiv) this_.MoveDiv.pinchActive = false;
			unlockPageGesture();
			/*DomUp 内部已经触发过 UpFun，这里只补没有拖动时的结束回调，避免重复触发*/
			const hadDrag = !!this_.DomMoveEve;
			if (this_.DomMoveEve) finishDrag(this_);
			if (this_.MoveDiv && this_.MoveDiv.DomMoveEve) finishDrag(this_.MoveDiv);
			if (!hadDrag && isFunction(this_.arg.UpFun)) this_.arg.UpFun();
		}
		/*触摸开始必须捕获且非被动，双指才能抢在页面缩放前拦截；touchmove 必须 passive:false，否则 iOS 会忽略 preventDefault*/
		this_.addEvent(scope, {
			touchstart: [start, { capture: true, passive: false }],
			touchmove: [move, { passive: false }],
			touchend: end,
			touchcancel: end,
			/*未载图时也要拦截，否则双指捏合会把整个页面缩放、布局错乱*/
			gesturestart: [preventDefaultEvent, { passive: false }],
			gesturechange: [preventDefaultEvent, { passive: false }]
		});
	}
	addEvent(obj, evetype, fun, options) {
		on(obj, evetype, fun, options, this._domEvents);
	}
	delEvent(obj, evetype, fun, options) {
		off(obj, evetype, fun, options, this._domEvents);
	}
	DomUp() {
		return new DragEndHandler(this, afterCropDragEnd);
	}
	DomMove(this_, disX, disY, cfg, maxW, maxH) {
		/*拉伸开始时的位置和尺寸作为锚点，整段拉伸都按它计算，避免逐帧取整累积*/
		const arg = this_.arg;
		const state = {
			this_: this_,
			point: this_.eveMold[3],
			html5: this_.HTML5,
			disX: disX,
			disY: disY,
			pnw: cfg.pnw,
			pnh: cfg.pnh,
			formParent: this_.formParent,
			maxW: maxW,
			maxH: maxH,
			strLL: cfg.ll,
			strTT: cfg.tt,
			ratio: arg.proportional[0],
			axis: cfg.axis,
			free: cfg.free,
			startLeft: this_.formLeft,
			startTop: this_.formTop,
			startW: this_.formAllW,
			startH: this_.formAllH,
			mdouble: this_.Mdouble,
			width: 0,
			height: 0
		};
		cancelDragMove(this_);
		bindDragEnd(this_);
		return new DragMoveHandler(this_, applyCropResizeDrag, state);
	}
	defaultShear() {
		this.cancelPinch();
		/*换图/重载前恢复原黑遮罩和复制图，避免选图界面沿用编辑态样式*/
		setCropMaskActive(this, false);
		/*换图/重载前清掉上一轮特效忙状态，避免特效栏一直处于不可点击*/
		setEffectBusy(this, false);
		this.arg.Shearbar.style.display = "none";
		releaseCropDrag(this);
		this.arg.ImgMain.style.cssText = "";
		this.arg = this.formW = this.formH = this.formAllW = this.formAllH = this.formParent = this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = this.BoxW = this.BoxH = this.Border = this.Mdouble = this.ImgScales = this.min = this.formLeft = this.formTop = this.relatL = this.relatT = this.relatW = this.relatH = this.saveL = this.ImgOWidth = this.ImgOHeight = this.saveT = this.HTML5.lock = false;
		this.rotate = this.ImgMainT = this.ImgDomT = this.ImgMainL = this.ImgDomL = 0;
		resetPreviewCaches(this.preview);
	}
	/*统一上报载入 / 保存错误；未配置 fail 钩子时不构造错误对象；钩子异常不会影响插件自身流程*/
	emitError(type, code, message, detail) {
		const hasOption = !!(this.arg && isFunction(this.arg.fail));
		if (!hasOption && !hasHookListener(this, "fail")) return null;
		const info = {
			type: type,
			code: code,
			message: message,
			detail: detail === undefined ? null : detail
		};
		if (hasOption) invokeHook(this.arg.fail, this, info, this);
		/*无 option 时进入这里已确认存在事件监听器；有 option 时 option 内可能刚注册监听器，仍需复查*/
		if (!hasOption || hasHookListener(this, "fail")) this.emit("fail", info, this);
		return info;
	}
	SendUserMsg(msg, n, p, b, c, i, k, f) {
		if (!this.arg) return;
		this.pointhandle(n, 5, msg, p, b, c, f);
		/*未导入图片时不要显示底部工具条，避免在选图界面露出空白工具条*/
		if (k) {
			this.arg.Shearbar.style.display = "none";
		} else if (this.artworkW && this.artworkH) {
			this.arg.Shearbar.style.display = "";
		}
	}

	/*取消正在进行的保存请求，导入新图/重选/销毁时调用*/
	cancelSave() {
		this._saveToken = this._saveToken + 1;
		this.endSaving();
		if (isFunction(this.MyAjax.abort)) {
			this.MyAjax.abort();
		}
	}
	/*保存开始：先结束进行中的手势，只锁插件内操作，不拦截页面滚动*/
	beginSaving() {
		this._saving = true;
		this.cancelPinch();
		finishDrag(this);
		if (this.MoveDiv) finishDrag(this.MoveDiv);
		if (this._zoomState) {
			finishDrag(this._zoomState.zoom);
			zoomStopTrackDrag(this._zoomState);
		}
		const widget = this.dom && this.dom.root && this.dom.root.parentNode,
			active = document.activeElement;
		if (widget) {
			addClass(widget, "shearphoto-saving");
			/*把焦点移出插件，避免键盘 Enter 继续触发已禁用的按钮*/
			if (active && widget.contains && widget.contains(active) && isFunction(active.blur)) active.blur();
		}
		syncBusyLocks(this);
	}
	/*保存结束：恢复交互；工具栏是否隐藏由成功分支单独处理*/
	endSaving() {
		this._saving = false;
		const widget = this.dom && this.dom.root && this.dom.root.parentNode;
		if (widget) removeClass(widget, "shearphoto-saving");
		syncBusyLocks(this);
	}
	/*保存中禁用工具栏控件；结束后恢复原有 tabindex*/
	setToolbarDisabled(disabled) {
		const dom = this.dom,
			arg = this.arg;
		if (!dom) return;
		const nodes = [arg && arg.ZoomDist || dom.ZoomDist, arg && arg.ZoomBar || dom.ZoomBar, dom.ZoomOut, dom.ZoomIn, dom.LeftRotate, dom.RightRotate, dom.againIMG, dom.saveShear];
		let i;
		let node;
		let oldTab;
		for (i = 0; i < nodes.length; i++) {
			node = nodes[i];
			if (!node || !isFunction(node.setAttribute)) continue;
			if (disabled) {
				if (node.getAttribute("aria-disabled") === "true") continue;
				oldTab = node.getAttribute("tabindex");
				node.setAttribute("data-shearphoto-tab", oldTab === null ? "" : oldTab);
				node.setAttribute("tabindex", "-1");
				node.setAttribute("aria-disabled", "true");
			} else if (node.getAttribute("aria-disabled") === "true") {
				node.removeAttribute("aria-disabled");
				oldTab = node.getAttribute("data-shearphoto-tab");
				if (!oldTab) node.removeAttribute("tabindex");
				else node.setAttribute("tabindex", oldTab);
				node.removeAttribute("data-shearphoto-tab");
			}
		}
	}
	/*导入相册：运行时覆盖或追加相册数据，供外部接口调用
	  album 支持 [{src, url}]、字符串数组，或 { list, text, title, show }；
	  options.mode：replace（默认，覆盖导入）| append（全新导入，追加到现有相册）
	  options.text / title / show：本次导入的按钮文案、弹窗标题、入口显隐，优先于 album 对象里的配置
	  返回是否导入成功*/
	ImportAlbum(album, options) {
		const arg = this.arg;
		const dom = this.dom;
		const append = !!options && options.mode === "append";
		let config;
		let list;
		const items = [];
		if (!dom || !dom.albumList || this._destroyed) return false;
		/*文案、标题、显隐的默认值就是当前值，导入数据时不会覆盖现有配置*/
		config = normalizeAlbumConfig(album, arg.albumText, arg.albumTitle);
		/*对象里带了新文案说明是自定义文案，之后切换语言不再覆盖它*/
		if (config.text !== arg.albumText) arg._albumTextIsDefault = false;
		if (config.title !== arg.albumTitle) arg._albumTitleIsDefault = false;
		/*options 里的文案 / 标题 / 显隐优先，方便直接 ImportAlbum(list, { text, title, show }) 调用*/
		if (options) {
			if (isString(options.text)) {
				config.text = options.text;
				arg._albumTextIsDefault = false;
			}
			if (isString(options.title)) {
				config.title = options.title;
				arg._albumTitleIsDefault = false;
			}
			if (options.show !== undefined) config.show = options.show !== false;
		}
		list = append ? arg.album.concat(config.list) : config.list;
		dom.albumList.innerHTML = buildAlbumMarkup(list, items);
		/*过滤无效项后以实际渲染的列表为准，追加导入直接基于它*/
		arg.album = items;
		arg.albumShow = config.show;
		arg.albumText = config.text;
		arg.albumTitle = config.title;
		bindAlbumItems(this);
		/*默认文案按当前实例语言重刷，自定义文案保持原文；不能写回初始化时的中文默认值*/
		applyLangText(dom.albumTitle, "tip.albumPick", arg._albumTitleIsDefault, arg.albumTitle, this._lang);
		applyLangText(dom.albumEntryText, "ui.fromAlbum", arg._albumTextIsDefault, arg.albumText, this._lang);
		/*覆盖导入回到列表顶部；追加导入保留当前滚动位置*/
		if (!append) dom.albumList.scrollTop = 0;
		if (!items.length) dom.photoalbum.style.display = "none";
		else refreshAlbumView(this);
		syncAlbumEntry(this);
		return true;
	}
	/*
	 * 统一内存清理入口：按阶段释放图像、预览、完成层、缓存与运行态引用；
	 * 流程只声明需要清理的阶段，新增字段统一补在这里，避免各处漏清。
	 * 阶段：save/complete/camera/preview/effectsReturn/effect/gif/blob/origin/local/editing/image/fields/fail/drag/worker
	 * fields: 清预览包/预览运行态/冻结残留；fail: 载图失败，释放原图并清图片与运行态引用
	 */
	releaseMemory(options) {
		const opt = isObject(options) ? options : {};
		const html5 = this.HTML5;
		if (!html5) return;
		if (opt.save) this.cancelSave();
		if (opt.camera) this.closeCamera();
		if (opt.complete) this.clearComplete();
		if (opt.preview) this.preview.close_();
		if (opt.effectsReturn) html5.EffectsReturn();
		if (opt.effect) {
			if (html5.BOLBIDBlob) releaseBlobUrl(html5);
			html5._effectName = "";
			GifEngine.clearCurrentEffect(this);
			releaseEffectCache(this);
		}
		if (opt.gif || opt.fail) releaseGifSource(this);
		if (opt.blob || opt.fail) releaseBlobUrl(html5);
		if (opt.origin || opt.fail) releaseOrigin(html5);
		if (opt.local) releaseLocalResults(this);
		if (opt.editing) {
			releaseEffectCache(this);
			html5.effectToken++;
			if (this.arg && this.arg.ImgMain) this.arg.ImgMain.src = BLANK_IMAGE;
		}
		if (opt.editing || opt.fields || opt.fail) {
			html5.previewPackage = false;
			this._previewArg = false;
			this._previewImgUrl = false;
		}
		if (opt.fields || opt.fail) {
			this._previewQuiet = false;
			this._frozenGifUrl = false;
			this._freezeGifFirstFrame = false;
			resetCropHookState(this);
		}
		if (opt.image || opt.fail) html5.Images = false;
		if (opt.fail) this.runImgUrl = false;
		if (opt.drag) {
			this.cancelPinch();
			releaseCropDrag(this);
		}
		if (opt.worker) releaseEffectWorkerIfIdle();
	}
	/*移除截图完成界面，避免导入新图或重新选择时被旧遮罩挡住*/
	clearComplete() {
		removeNode(this._completeNode);
		this._completeNode = false;
		this._completed = false;
		/*图片列表、图片节点、卡片与排版缓存跟随完成层一起失效*/
		this._completeList = false;
		this._completeImgs = false;
		this._completeCard = false;
		this._completeSizes = false;
		this._completeCardW = 0;
		this._completeCardWidth = 0;
		this._completeCardLang = "";
		this._completeCardCompact = false;
		this._completeCardH = 0;
		this._completeKey = false;
		this._completeCompact = false;
	}
	again() {
		if (!this.arg || this._destroyed) return;
		/*已在初始界面时只做清理，不再重复弹出选图提示；载图中止时提示要恢复成选图提示*/
		const initialNoImage = !this.artworkW || !this.artworkH;
		const loadingTip = !!(this._pointTextNode && isFunction(this._pointTextNode.getAttribute) &&
			this._pointTextNode.getAttribute("data-shearphoto-lang") === "tip.creating");
		/*重置前先记下容器宽度：close_/reset 会按旧 scopeWidth 收窄节点，
		  自适应宽度的外部容器会跟着变窄，之后再取宽就回不到初始尺寸；
		  百分比/auto 宽度取稳定布局宽度，不受组件收窄影响*/
		const containerWidth = getScopeContainerWidth(this.arg,
			this.dom && this.dom.root ? this.dom.root.parentNode : null,
			!!this.arg.mobileUI);
		/*重新选择：统一清理保存、完成层、预览、特效、原图/GIF/结果图地址，再重置编辑器（相机由 reset 关闭）*/
		this.releaseMemory({
			save: true, complete: true, preview: true, effectsReturn: true,
			gif: true, blob: true, origin: true, local: true
		});
		this.reset();
		/*回到初始选图界面：恢复全宽，不再为特效栏/预览预留空间*/
		this.ResponsiveLayout(containerWidth);
		this.releaseMemory({ worker: true });
		/*外部直接调用 again() 时同步回到选图提示；初始界面调用且未在载图中止时不重复提示*/
		if ((!initialNoImage || loadingTip) && this.arg.scope && this.arg.scope.children) {
			showSourceTip(this);
		}
	}
	/*呼起插件原有的顶部提示（初始化提示所在位置），不修改用户容器*/
	showTip(text, options) {
		const arg = this.arg;
		let duration;
		const this_ = this;
		let type;
		let preset;
		let background;
		let color;
		let visible;
		let customBackground;
		let customColor;
		if (!arg || !arg.scope || this._destroyed) return false;
		text = text == null ? "" : String(text);
		if (!text.replace(RE_TRIM, "")) return false;
		if (isNumber(options)) options = { duration: options };
		options = isObject(options) ? options : {};
		duration = safeParseFloat(options.duration);
		if (!isFinite(duration) || duration < 0) duration = 0;
		type = isString(options.type) ? options.type.toLowerCase().replace(RE_TRIM, "") : "";
		if (type === "warn" || type === "warning") type = "wait";
		visible = !!(this._tipNode && this._tipTextNode && tipNodeInDom(this, this._tipNode));

		/*传了 type 就切换样式；只改文字或只改颜色时沿用当前样式*/
		if (type) {
			preset = getTipStyle(type);
		} else if (visible && this._tipStyle) {
			preset = this._tipStyle;
		} else {
			preset = getTipStyle("info");
		}
		customBackground = isString(options.background) ? options.background.replace(RE_TRIM, "") : "";
		customColor = isString(options.color) ? options.color.replace(RE_TRIM, "") : "";
		background = customBackground || preset.background;
		color = customColor || preset.color;
		const previousStyle = this._tipStyle,
			styleChanged = !previousStyle || previousStyle.position !== preset.position ||
				previousStyle.background !== background || previousStyle.color !== color;
		this._tipStyle = { position: preset.position, background: background, color: color };

		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}

		/*提示还在显示时只更新变化的内容，并用轻量切换动画衔接，避免文字直接跳变*/
		if (visible) {
			const contentChanged = this._tipTextNode.textContent !== text || styleChanged;
			if (this._tipTextNode.textContent !== text) this._tipTextNode.textContent = text;
			/*自定义提示不再跟随语言包，去掉等待提示留下的语言标记*/
			if (isFunction(this._tipTextNode.removeAttribute)) {
				this._tipTextNode.removeAttribute("data-shearphoto-lang");
				this._tipTextNode.removeAttribute("data-shearphoto-lang-effect");
			}
			if (styleChanged) setPointStyle(this._tipNode, preset.position, background, color);
			if (contentChanged && isFunction(this._pointSwitch)) this._pointSwitch();
		} else {
			/*直接复用原有提示渲染，不额外改变遮罩层级或工具条显示状态*/
			this.pointhandle(0, 5, text, preset.position, background, color);
			this._tipNode = this._pointNode;
			this._tipTextNode = this._pointTextNode;
		}

		if (duration > 0) {
			this._tipTimer = setTimeout(function() {
				this_._tipTimer = null;
				if (this_._destroyed || !this_.arg) return;
				if (this_._tipNode && tipNodeInDom(this_, this_._tipNode)) {
					this_.hideTip();
				}
			}, duration);
		}
		return tipNodeInDom(this, this._tipNode);
	}
	/*关闭由 showTip 呼起的顶部提示，沿用插件原来的上滑收起动画*/
	hideTip() {
		const arg = this.arg;
		let point;
		let hide;
		if (!arg || !arg.scope || this._destroyed) return false;
		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}
		if (!this._tipNode || !tipNodeInDom(this, this._tipNode)) {
			this._tipNode = false;
			this._tipTextNode = false;
			this._tipStyle = false;
			return false;
		}
		point = this._tipNode;
		hide = this._pointNode === point ? this._pointHide : false;
		this._tipNode = false;
		this._tipTextNode = false;
		this._tipStyle = false;
		if (this._pointNode === point) {
			this._pointNode = false;
			this._pointTextNode = false;
			this._pointHide = false;
		}
		if (isFunction(hide)) {
			hide();
		} else {
			this._pointToken = this._pointToken + 1;
			if (point.parentNode) point.parentNode.removeChild(point);
		}
		return true;
	}
	/* keepCurrent=true：仅重置编辑器 UI/尺寸，保留当前显示状态（含特效 URL/Blob、_effectName、effectCache 3 份缓存），供 SetProportional 复跑；
	   keepCurrent 非真：额外释放当前特效显示 BOLBID 并清 _effectName/effectCache。
	   两种情况都【不释放】原图/预览 origin/preview 字段与 objectURL：again()/destroy() 已在外层 releaseOrigin，
	   外部 reset() 后若换图，新 run 的 applyOriginDelivery 会释放旧 origin；若销毁，destroy 会释放。 */
	reset(keepCurrent) {
		if (!this.arg || this._destroyed) return;
		/*重置/重新选择时关闭仍打开的相机弹窗并释放摄像头流*/
		this.releaseMemory({
			camera: true,
			effect: !keepCurrent,
			image: !keepCurrent,
			fields: !keepCurrent
		});
		this.HTML5.pendingDelivery = false;
		/*回到选图界面：恢复原黑遮罩和复制图，移除单图遮罩状态*/
		setCropMaskActive(this, false);
		this.releaseMemory({ drag: true });
		this._cropRestore = false;
		this._cropQuiet = false;
		resetCropHookState(this);
		this._loadToken = this._loadToken + 1;
		this.arg.SelectBox.style.visibility = "visible";
		this.arg.Shearbar.style.display = "none";
		this.runImgUrl = false;
		this.HTML5.previewPackage = false;
		/*让仍在处理中的旧特效结果失效，避免回到选图状态后又被写回图片*/
		this.HTML5.effectToken++;
		setEffectBusy(this, false);
		/*回到选图界面，保留中的编辑态缓存不再需要*/
		this._keepEffectNames = [];
		/*回到选图状态，清掉图片尺寸，resize 时不会再按旧图片重新排版*/
		this.ImgWidth = this.ImgHeight = this.artworkW = this.artworkH = false;
		/*截图区 class 与尺寸都变了，实际渲染尺寸缓存一并失效*/
		this._scopeRenderedW = 0;
		this._scopeRenderedH = 0;
		this._maxLimitKey = "";
		this.arg.ImgMain.src = BLANK_IMAGE;
	}
	/*销毁实例：供 Vue 等组件卸载时调用*/
	destroy() {
		if (this._destroyed) return;
		this._destroyed = true;
		LIVE_INSTANCES.delete(this);
		/*统一解绑实例登记的 DOM 监听，避免组件卸载后文档/窗口监听继续持有实例与回调*/
		if (this._domEvents.length) {
			const domEvents = this._domEvents;
			this._domEvents = [];
			for (let i = 0; i < domEvents.length; i++) {
				const rec = domEvents[i];
				off(rec.obj, rec.type, rec.fun, rec.options);
			}
		}
		/*停止尚未结束的提示动画，避免销毁后定时器继续访问已释放的 DOM*/
		this._pointToken = this._pointToken + 1;
		/*取消延后启用的裁剪遮罩计时器，避免销毁后回调仍持有实例与 DOM*/
		this._cropMaskToken = this._cropMaskToken + 1;
		if (this._maskTimer) {
			clearTimeout(this._maskTimer);
			this._maskTimer = null;
		}
		/*彻底移除遗留提示和裁剪层，不让旧提示留在页面上*/
		if (this._pointClip) removeNode(this._pointClip);
		else removeNode(this._pointNode);
		if (this._tipTimer) {
			clearTimeout(this._tipTimer);
			this._tipTimer = null;
		}
		this._tipStyle = false;
		this._tipNode = false;
		this._tipTextNode = false;
		this._pointNode = false;
		this._pointTextNode = false;
		this._pointHide = false;
		this._pointSwitch = false;
		this._pointClip = false;
		/*清理提示入场/驻留定时器，避免销毁后定时器继续持有已移除的节点*/
		if (this._pointTimers) {
			for (const timer of Object.values(this._pointTimers)) {
				clearTimeout(timer);
			}
			this._pointTimers = {};
		}
		this.cancelSave();
		this._loadToken = this._loadToken + 1;
		const root = this.dom && this.dom.root;
		let wrap;
		this.cancelPinch();
		this.preview.close_();
		this.releaseMemory({ camera: true });
		/*让未完成的特效任务失效，防止结果写回已销毁的实例*/
		this.HTML5.effectToken++;
		setEffectBusy(this, false);
		releaseEffectCache(this);
		this._keepEffectNames = [];
		this.HTML5.Aclick = false;
		this.HTML5.artwork = false;
		this.HTML5._effectName = "";
		/*释放窗口监听与 ResizeObserver，避免组件卸载后实例被持续引用*/
		if (this._resizeObserver) {
			this._resizeObserver.disconnect();
			this._resizeObserver = false;
		}
		/*窗口监听已由上方 _domEvents 统一解绑，这里只清引用*/
		this._responsiveHandler = false;
		this._responsiveBound = false;
		if (this._responsiveRaf) {
			if (cancelFrame) cancelFrame(this._responsiveRaf);
			this._responsiveRaf = 0;
		}
		if (this._syncTimer) {
			clearTimeout(this._syncTimer);
			this._syncTimer = null;
		}
		this._responsiveFrame = null;
		this._syncEffectsFrame = null;
		if (isFunction(this.MoveDivEve)) {
			this.MoveDivEve();
			this.MoveDivEve = false;
		}
		if (isFunction(this.zoomEve)) {
			this.zoomEve();
			this.zoomEve = false;
		}
		/*组件在拖动途中被卸载时，取消待执行帧并清理拖动状态；文档/窗口监听已由上方统一解绑*/
		if (this.eveMold) {
			const up = this.DomUpEve;
			cancelDragMove(this, true);
			this.DomMoveEve = false;
			this.DomUpEve = false;
			if (up && up._pageLocked) {
				up._pageLocked = false;
				unlockPageGesture();
			}
		}
		if (this.MoveDiv && this.MoveDiv.eveMold) unbindDrag(this.MoveDiv);
		this.eveMold = false;
		this.pinchState = false;
		this._zoomState = null;
		this.DivDownEVe = {};
		this.releaseMemory({
			complete: true, gif: true, blob: true, origin: true, local: true,
			image: true, fields: true, worker: true
		});
		if (root) {
			wrap = root.parentNode;
			if (wrap && wrap.parentNode && hasClass(wrap, "shearphoto-widget")) {
				wrap.parentNode.removeChild(wrap);
			}
		}
		this.preview.dom = false;
		this.preview.domimg = false;
		this.preview.tileNodes = false;
		this.preview.arg = false;
		this.preview._arg = false;
		this.preview._main = false;
		this.preview._clipNodes = null;
		this.preview.WH = [];
		resetPreviewCaches(this.preview);
		this.preview.domWidth = 0;
		/*释放大图、选择器、拖拽组件和业务回调对 DOM 的引用*/
		this.runImgUrl = false;
		this._previewBase = false;
		resetCropHookState(this);
		this._cropHookActive = false;
		this._cropRestore = false;
		this._cropQuiet = false;
		this._scopeRenderedW = 0;
		this._scopeRenderedH = 0;
		this._maxLimitKey = "";
		this._updateAlbumScroll = false;
		if (this.up && isFunction(this.up.destroy)) this.up.destroy();
		this.up = false;
		if (this.arg) this.arg._spInstance = false;
		this.MoveDiv = false;
		this.camInput = false;
		this.complete = false;
		this._completed = false;
		this._completeNode = false;
		this._events = {};
		this.MyAjax = false;
		this.dom = false;
		this.arg = false;
	}
	renderComplete(serverdata) {
		if (!this.arg || this._destroyed) return;
		if (!isArray(serverdata)) return;
		const arg = this.arg;
		const scope = arg.scope;
		this.pointhandle(-1, 0, "");
		const complete = document.createElement("div");
		let length = 0;
		const list = [];
		let item;
		let completeA;
		let widget;
		const this_ = this;
		let i;
		for (i = 0; i < serverdata.length; i++) {
			item = serverdata[i];
			if (isObject(item)) list.push(item);
		}
		length = list.length;
		this.clearComplete();
		complete.className = withRoundClass("shearphoto-complete", CropBox.previewRound(arg));
		this._completeNode = complete;
		this._completed = true;
		widget = this.dom && this.dom.root ? this.dom.root.parentNode : false;
		/*桌面与移动端同一套：完成界面与初始选图界面同尺寸，挂载点统一在截图区*/
		const mobileLayout = !!arg.mobileUI;
		const completeBaseWidth = mobileLayout ? arg.mobileScopeWidth : arg._spBaseWidth;
		const completeBaseHeight = mobileLayout ? arg.mobileScopeHeight : arg._spBaseHeight;
		const containerWidth = getScopeContainerWidth(arg, widget, mobileLayout) || readLayoutViewportWidth();
		const initial = resolveScopeSize(completeBaseWidth, completeBaseHeight, containerWidth, containerWidth);
		arg.scopeWidth = initial.width;
		arg.scopeHeight = initial.height;
		scope.style.width = initial.width + "px";
		scope.style.height = initial.height + "px";
		/*截图区尺寸已换，缓存的实际渲染尺寸失效*/
		this._scopeRenderedW = 0;
		this._scopeRenderedH = 0;
		this._maxLimitKey = "";
		/*选图界面被隐藏但保留在截图区内，尺寸同步恢复，避免回到选图界面时按钮按旧宽度居中*/
		if (arg.SelectBox) {
			arg.SelectBox.style.width = initial.width + "px";
			arg.SelectBox.style.height = initial.height + "px";
		}
		scope.insertBefore(complete, scope.childNodes[0]);
		complete.style.height = arg.scopeHeight + "px";
		complete.style.minHeight = arg.scopeHeight + "px";
		/*图片放进独立列表：卡片区先预留，图片只在剩余区域里按统一比例排布*/
		const imageList = document.createElement("div");
		const imageSizes = [];
		const imageNodes = [];
		let imgNode;
		imageList.className = "shearphoto-complete-list";
		complete.appendChild(imageList);
		this._completeList = imageList;
		this._completeSizes = imageSizes;
		this._completeImgs = imageNodes;
		for (i = 0; i < length; i++) {
			imgNode = document.createElement("img");
			imageList.appendChild(imgNode);
			imageNodes.push(imgNode);
			imageSizes.push(completeImageSize(list[i]));
			/*后端没给 ImgWidth / ImgHeight 时，加载完按自然尺寸再排一次*/
			if (!(imageSizes[i].w > 0) || !(imageSizes[i].h > 0)) {
				bindCompleteImageSize(this_, imgNode, imageSizes[i]);
			}
			imgNode.src = list[i]["ImgUrl"] || "";
		}
		/*截图完成，统一释放当前特效、GIF、原图与预览字段*/
		this.releaseMemory({ effectsReturn: true, gif: true, blob: true, origin: true, fields: true });
		const card = document.createElement("DIV");
		card.className = "shearphoto-complete-txt";
		card.innerHTML = '<strong><i aria-hidden="true">' + TIP_ICONS.success + '</i><span data-shearphoto-lang="ui.completeTitle">' + instanceT(this_, "ui.completeTitle") +
			'</span></strong><p data-shearphoto-lang="ui.completeSizes" data-shearphoto-lang-count="' + length + '">' + instanceT(this_, "ui.completeSizes", { count: length }) + '</p><a href="javascript:;" class="shearphoto-complete-a" data-shearphoto-lang="ui.done">' + instanceT(this_, "ui.done") + '</a>';
		complete.appendChild(card);
		this._completeCard = card;
		layoutCompleteImages(this);
		completeA = complete.getElementsByTagName("a")[0];
		this.preview.close_();
		on(completeA, "click", function() {
			/*完成层只做展示；关闭后统一交给 again 走重选清理链路（complete:true 会清理完成层）*/
			this_.again();
			this_.pointhandle(3e3, 10, instanceT(this_, "tip.complete"), 3, TIP_COLORS.success, "#fff");
		}, { once: true });
	}
	CoordinateData() {
		const sendArray = createCropSendState();
		readCropSend(this, sendArray);
		return sendArray;
	}
	/*组装最终提交内容：extraParams + upImg，钩子里看到的就是这份数据*/
	ExtendSubmitData(postArgs, outputs) {
		const data = isPlainObject(postArgs) ? Object.assign({}, postArgs) : {};
		const list = isArray(outputs) ? outputs : (outputs && outputs.blob ? [outputs] : []);
		const blobs = [];
		for (let i = 0; i < list.length; i++) {
			if (list[i] && list[i].blob) blobs.push(list[i].blob);
		}
		/*单张保持 upImg Blob；多张为 upImg 数组，顺序与 saveImgDimension 一致*/
		data.upImg = blobs.length === 1 ? blobs[0] : blobs;
		return data;
	}
	/*保存截图并提交到后端；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址*/
	SendServer(postArgs, uploadUrl) {
		if (!this.canEdit("save")) return;
		/*uploadUrl 可选；localSave 不需要后端，上传地址在截图生成并触发 beforeSubmit 后再校验*/
		const saveUrl = resolveSaveUrl(this.arg, uploadUrl);
		this._saveToken = this._saveToken + 1;
		const saveToken = this._saveToken;
		const this_ = this;
		this.beginSaving();
		/*保存中工具栏保持可见，只禁用插件内交互；成功后由 finishSaveSuccess 隐藏*/
		tipWithLang(this, "tip.processing", { duration: 0, speed: 1, color: TIP_COLORS.wait, lang: "instance", mark: true });
		const startSave = function() {
			if (saveToken !== this_._saveToken) return;
			executeSave(this_, saveToken, postArgs, saveUrl);
		};
		/*保存流程不依赖提示动画回调：提示被其他消息替换时也必须继续执行*/
		if (requestFrame) {
			requestFrame(function() {
				requestFrame(startSave);
			});
		} else {
			startSave();
		}
	}
}
window.shearphoto = shearphoto;
window.shearphoto.defaults = shearphotodefaults;
shearphoto.pluginUrl = shearphotodefaults.pluginUrl;
shearphoto.prototype.HTML5 = shearphotohtml5;
shearphoto.prototype.SetRote = shearphotosetrote;
shearphoto.prototype.preview = shearphotopreview;

/*设备判断静态方法：全部走 shearphoto-ua.js 插件；插件未就绪时触发按需加载并返回 false / null，需要立即获取准确结果前先 await loadUA()*/
function uaEngine() {
	const ns = window.shearphotos;
	return ns && isObject(ns.uaEngine) ? ns.uaEngine : null;
}
function loadUAPlugin() {
	return loadPluginResource("ua", uaEngine, {
		file: PLUGIN_FILES.ua,
		key: "ua",
		id: "shearphoto-ua",
		error: t("error.ua.load")
	});
}
function queryUA(method) {
	const engine = uaEngine();
	if (!engine) {
		loadUAPlugin().catch(noop);
		return null;
	}
	const fn = engine[method];
	return isFunction(fn) ? fn.call(engine) : null;
}
shearphoto.loadUA = function() {
	return loadUAPlugin().then(function() {
		return shearphoto;
	});
};
shearphoto.deviceInfo = function() {
	return queryUA("deviceInfo");
};
shearphoto.isTouch = function() {
	return !!queryUA("isTouch");
};
shearphoto.isMobile = function() {
	return !!queryUA("isMobile");
};
shearphoto.isIPad = function() {
	return !!queryUA("isIPad");
};

/*--------------------------语言运行时开始-------------------------------------------------------------------------------*/
/*语言代码只允许字母、数字、下划线和短横线，防止拼出越界路径*/
const LANG_CODE_RE = /^[A-Za-z0-9_-]+$/;

/*只认自己注册的语言包：LANG 是无原型对象，不会把原型属性当成语言*/
function hasLang(code) {
	return isString(code) && isObject(LANG[code]);
}

/*注册语言包：同 key 覆盖；参数不合法直接忽略。原地合并，已缓存的包引用继续有效*/
shearphoto.addLang = function(code, dict) {
	if (!isString(code) || !LANG_CODE_RE.test(code) || !isPlainObject(dict)) return shearphoto;
	const keys = Object.keys(dict);
	let pack = LANG[code];
	for (let i = 0; i < keys.length; i++) {
		const value = dict[keys[i]];
		if (!isString(value)) continue;
		if (!pack) {
			pack = LANG[code] = Object.create(null);
			if (code === currentLang) currentPack = pack;
		}
		pack[keys[i]] = value;
	}
	return shearphoto;
};

/*记录单个实例语言并按新文案重排布局；未初始化或已销毁实例跳过*/
function applyInstanceLang(instance, code) {
	if (instance._destroyed || !instance.arg) return;
	instance._lang = code;
	instance.ResponsiveLayout();
}

/*四类文案节点一次查完，减少大页面上的 DOM 遍历次数*/
const LANG_NODE_SELECTOR = "[data-shearphoto-lang],[data-shearphoto-lang-title],[data-shearphoto-lang-aria],.shearphoto-effects a";

/*按给定语言重刷一个范围内的文案节点：值没变不写 DOM，避免切语言时无谓的样式失效*/
function refreshLangNodes(root, lang) {
	const nodes = root.querySelectorAll(LANG_NODE_SELECTOR);
	for (let i = 0; i < nodes.length; i++) {
		const node = nodes[i];
		const textKey = node.getAttribute("data-shearphoto-lang");
		let value;
		if (textKey) {
			/*带特效名的等待提示：特效名也要按目标语言重取，避免模板换了、名字还是旧语言*/
			const effectSource = node.getAttribute("data-shearphoto-lang-effect");
			/*带数量的文案（完成页“N 种尺寸”）：数量记在节点上，切语言后占位符才能还原*/
			const count = node.getAttribute("data-shearphoto-lang-count");
			if (effectSource) value = translate(lang, textKey, { effect: effectName(effectSource, lang) });
			else if (count !== null) value = translate(lang, textKey, { count: count });
			else value = translate(lang, textKey);
			if (node.textContent !== value) node.textContent = value;
		} else {
			/*特效链接只按 StrEvent 取词；与 data-shearphoto-lang 互斥，同一节点不会写两遍文本*/
			const effectId = node.getAttribute("StrEvent");
			if (effectId) {
				value = effectLabel(effectId, lang);
				if (node.textContent !== value) node.textContent = value;
			}
		}
		const titleKey = node.getAttribute("data-shearphoto-lang-title");
		if (titleKey) {
			value = translate(lang, titleKey);
			if (node.getAttribute("title") !== value) node.setAttribute("title", value);
		}
		const ariaKey = node.getAttribute("data-shearphoto-lang-aria");
		if (ariaKey) {
			value = translate(lang, ariaKey);
			if (node.getAttribute("aria-label") !== value) node.setAttribute("aria-label", value);
		}
	}
}

/*scope 可以是实例或 DOM；实例取整个插件节点（root 的父节点，含工具条 / 选图框 / 弹窗）*/
function langScopeRoot(scope) {
	if (!scope) return null;
	if (isFunction(scope.querySelectorAll)) return scope;
	const dom = scope.dom;
	if (!dom || !dom.root) return null;
	const root = dom.root.parentNode || dom.root;
	return isFunction(root.querySelectorAll) ? root : null;
}

/*切换语言：没有该包返回 false；不带 scope 时全局切换（原有行为），带 scope 时只刷新该范围、不改全局语言*/
shearphoto.setLang = function(code, scope) {
	if (!hasLang(code)) return false;
	if (!scope) {
		currentLang = code;
		currentPack = LANG[code];
		refreshLangNodes(document, code);
		/*全局切换覆盖所有实例：清掉单实例语言并按新文案重排所有存活实例（单趟遍历）*/
		LIVE_INSTANCES.forEach(function(instance) {
			applyInstanceLang(instance, "");
		});
		return true;
	}
	const root = langScopeRoot(scope);
	if (!root) return false;
	refreshLangNodes(root, code);
	/*只重排这一个实例，其它实例不受影响；记下实例语言，后续导入默认文案按它重刷*/
	applyInstanceLang(scope, code);
	return true;
};

/*已注册语言：至少含 zh*/
shearphoto.langs = function() {
	return Object.keys(LANG);
};

/*按需加载语言包：和 loadEffects 同一模式，只注入选中的那一种模块；加载后由语言包自己 addLang*/
shearphoto._langLoading = Object.create(null);
/*页面级语言包登记表：挂在 window.shearphotos 命名空间下，模块脚本执行一次后把字典写在这里*/
const LANG_PACK_STORE = "langPacks";

/*从全局登记表补注册当前核心：开发热更新或页面存在第二个核心时，模块可能已经执行过而不再执行*/
function registerStoredLang(code) {
	if (hasLang(code)) return true;
	const store = window.shearphotos && window.shearphotos[LANG_PACK_STORE];
	if (!isObject(store) || !hasOwn.call(store, code)) return false;
	const dict = store[code];
	if (!isPlainObject(dict)) return false;
	shearphoto.addLang(code, dict);
	return hasLang(code);
}

/*注入一个语言模块脚本并确认注册结果；loader 同步抛错或返回非 Promise 统一转成 Promise 结果*/
function loadLangScript(code) {
	const loader = window.shearphoto.pluginLoader;
	const fromLoader = !!(loader && isFunction(loader.lang));
	const errorText = "语言包加载后未注册：" + code;
	let task;
	try {
		task = fromLoader ?
			loader.lang(code) :
			shearphoto.loadScript(pluginUrlOf(PLUGIN_FILES.langDir + code + ".mjs"), {
				type: "module",
				key: `lang:${code}`,
				test: function() {
					return registerStoredLang(code);
				},
				error: errorText
			});
	} catch (error) {
		return Promise.reject(error);
	}
	return Promise.resolve(task).then(function() {
		/*原生 script 路径已由 loadScript.test 校验过注册，这里只需补 loader 动态 import 的校验*/
		if (fromLoader && !registerStoredLang(code)) throw new Error(errorText);
		return shearphoto;
	});
}

shearphoto.loadLang = function(code) {
	if (!isString(code) || !LANG_CODE_RE.test(code)) {
		return Promise.reject(new Error("语言代码无效：" + code));
	}
	/*已注册或页面登记表已有字典：直接可用，不再发起请求（registerStoredLang 内部先查已注册）*/
	if (registerStoredLang(code)) return Promise.resolve(shearphoto);
	const loading = shearphoto._langLoading;
	if (loading[code]) return loading[code];
	const task = loadLangScript(code).then(function() {
		delete loading[code];
		return shearphoto;
	}, function(error) {
		delete loading[code];
		throw error;
	});
	loading[code] = task;
	return task;
};
shearphoto.lang = LANG;

/*统一入口：已注册同步切换；未注册只加载这一种，加载完再切换；返回 boolean 或 Promise<boolean>*/
function applyLang(code, scope) {
	if (hasLang(code)) return shearphoto.setLang(code, scope);
	return shearphoto.loadLang(code).then(function() {
		return shearphoto.setLang(code, scope);
	});
}

/*实例切换语言：语言包按需加载，加载完只刷新当前实例；始终返回 Promise*/
shearphoto.prototype.setLang = function(code) {
	if (!this.arg) return Promise.reject(new Error("shearphoto 实例未初始化，无法切换语言"));
	return Promise.resolve(applyLang(code, this));
};
/*--------------------------语言运行时结束-------------------------------------------------------------------------------*/




window.shearphoto.MINGGE = function(a) {
	if (!isFunction(a)) return;
	if (document.readyState !== "loading") {
		a();
		return;
	}
	const c = function() {
		off(document, "DOMContentLoaded", c);
		a();
	};
	on(document, "DOMContentLoaded", c);
};
/*--------------------------拉伸，截图.HTML5的压缩，剪图的处理核心部份结束-----------------------------------------------------------------------------*/


/*--------------------------拖拽移动处理开始-----------------------------------------------------------------------------*/



/*移动组件按下处理器：原返回闭包改为 class 方法，实例级绑定状态按 D3 用 class 承载*/
class MoveDivDownHandler {
	constructor(this_) {
		this._this = this_;
	}
	handleEvent(event) {
		const this_ = this._this;
		const gesture = dragGestureStart(this_, event);
		if (!gesture) return false;
		if (!gesture.active) {
			finishDrag(this_);
			return false;
		}
		const getLT = this_.HTML5.getLT(this_.arg.form);
		const disX = gesture.clientX - safeParseFloat(getLT[0]);
		const disY = gesture.clientY - safeParseFloat(getLT[1]);
		if (isFunction(this_.arg.DivDownFun)) this_.arg.DivDownFun(this_, this_.arg.DivDownFunCtx);
		attachDragMove(this_, this_.DomMove(this_, disX, disY));
		return false;
	}
}

class MoveDiv {
	constructor() {
		this.arg = new Array();
		this.ReckonWH = this.DivW = this.DivH = this.selectionempty = this.DivDownEVe = this.DomMoveEve = this.DomUpEve = this.eveMold = false;
		this.pinchActive = false;
	}
	_size_(obj, t) {
		let w, h, ReckonWH;
		if (obj === window) {
			const DE = document.documentElement;
			w = DE.clientWidth;
			h = DE.clientHeight;
			ReckonWH = {
				W: Math.max(DE.scrollWidth, w),
				H: Math.max(DE.scrollHeight, h),
				CW: w,
				CH: h
			};
		} else {
			w = obj.offsetWidth;
			h = obj.offsetHeight;
			ReckonWH = {
				W: w,
				H: h,
				CW: w,
				CH: h
			};
		}
		if (t === true) return ReckonWH;
		this.ReckonWH = ReckonWH;
	}
	DomUp() {
		return new DragEndHandler(this);
	}
	DivWHFun() {
		this.DivW = this.arg.form.offsetWidth;
		this.DivH = this.arg.form.offsetHeight;
	}
	DomMove(this_, disX, disY) {
		const arg = this_.arg;
		const shifting = arg.shifting = isArray(arg.shifting) && arg.shifting.length > 1 ? arg.shifting : [0, 0];
		/*截框比可移动区域还大时，不允许出现负坐标，避免整框被拖出图片*/
		const maxL = Math.max(0, arg.MoveWidth - shifting[0] - this_.DivW);
		const maxT = Math.max(0, arg.MoveHeight - shifting[1] - this_.DivH);
		const state = {
			this_: this_,
			point: this_.eveMold[3],
			html5: this_.HTML5,
			disX: disX,
			disY: disY,
			argform: arg.form,
			shifting: shifting,
			maxL: maxL,
			maxT: maxT,
			MoveFun: isFunction(arg.MoveFun) ? arg.MoveFun : noop,
			MoveCtx: arg.MoveCtx,
			MoveScale: [maxL, maxT]
		};
		cancelDragMove(this_);
		bindDragEnd(this_);
		return new DragMoveHandler(this_, applyMoveDivDrag, state);
	}
	et() {
		const to = this.arg.to;
		const cursor = this.arg.cursor || "move";
		const reused = !!this.DivDownEVe;
		const handler = this.DivDownEVe || (this.DivDownEVe = new MoveDivDownHandler(this));
		for (let i = 0; i < to.length; i++) {
			const node = to[i];
			if (reused) this.delEvent(node, { mousedown: handler, touchstart: handler });
			this.addEvent(node, { mousedown: handler, touchstart: handler });
			node.style.cursor = cursor;
		}
	}
	delDownEve() {
		const handler = this.DivDownEVe;
		if (!handler) return;
		const to = this.arg.to;
		for (let i = 0; i < to.length; i++) {
			this.delEvent(to[i], { mousedown: handler, touchstart: handler });
		}
	}
	setdiv(argform, CW, CH, arg) {
		if (isFunction(arg.centerFront)) {
			const CWCH = arg.centerFront();
			CW = CWCH[0];
			CH = CWCH[1];
		}
		const DivT = Math.max(0, Math.round((CH - this.DivH) * .5));
		const DivL = Math.max(0, Math.round((CW - this.DivW) * .5));
		this.HTML5.setLT(argform, DivL + "px", DivT + "px");
		if (isFunction(arg.centerfun)) arg.centerfun(DivL, DivT, this);
	}
	SetCenter(arg) {
		if (!arg.center) return;
		let CW;
		let CH;
		if (arg.center === 1) {
			CW = this.ReckonWH.CW;
			CH = this.ReckonWH.CH;
		} else {
			const ReckonWH = this._size_(arg.center, true);
			CW = ReckonWH.CW;
			CH = ReckonWH.CH;
		}
		this.setdiv(arg.form, CW, CH, arg);
	}
	run(arg) {
		this.arg = arg;
		this.DivW = arg.form.offsetWidth;
		this.DivH = arg.form.offsetHeight;
		this.SetCenter(arg);
		isNumber(arg.zIndex) && (arg.form.style.zIndex = arg.zIndex);
		this.et();
	}
}
/*事件监听直接复用公共实现，不再多包一层转发方法*/
MoveDiv.prototype.addEvent = on;
MoveDiv.prototype.delEvent = off;
window.shearphoto.MoveDiv = MoveDiv;


/*--------------------------拖拽移动处理结束--------------------------------------------------------------------------------------*/

/*--------------------------与服务器交互数据JS部份开始-------------------------------------------------------------------------------*/

window.shearphoto.JsonString = {
	StringToJson: function(arrtxt) {
		if (!isString(arrtxt)) return false;
		try {
			/*只接受标准 JSON；禁止用 new Function 执行后端返回内容，避免不可信数据被当成脚本执行*/
			if (!window.JSON || !isFunction(window.JSON.parse)) return false;
			const array = window.JSON.parse(arrtxt);
			if (!isPlainObject(array) && !isArray(array)) return false;
			return array;
		} catch (e) {
			return false;
		}
	}
};

class MyAjax {
	constructor() {
		this.serverdata = this.erromsg = this.timeout = this.stop = this.xmlhttp = false;
		this.transit = true;
		this._requestCleanup = null;
	}
	/*中止当前请求：解绑事件、清理定时器并断开连接；主动取消不触发任何回调*/
	abort() {
	const xmlhttp = this.xmlhttp,
		timer = this.timeout;
	this.stop = true;
	this.transit = true;
	this.xmlhttp = false;
	this.timeout = false;
	if (timer) clearTimeout(timer);
	if (!xmlhttp) return;
	if (this._requestCleanup) {
		this._requestCleanup();
		this._requestCleanup = null;
	}
	try {
		xmlhttp.abort();
	} catch (error) {}
	}
	/*统一的 AJAX 入口：兼容字符串 / FormData、GET / POST、同步 / 异步、超时与上传进度。
  arg: { url, data, type, async, timeout, cache, lock, progress, complete, success, error }
  返回 false 表示锁未释放或环境不支持；请求已发起返回 true。
  success 只接收 2xx 响应并去掉首尾空白；error 接收状态码与原始响应文本：
  0 = 完全没收到响应（连不上/断网），504 = 超时，505 = 请求创建/发送失败*/
	carry(arg) {
	if (!arg || !arg.url || isUndefined(window.XMLHttpRequest)) return false;
	if (arg.lock && !this.transit) return false;
	const self = this;
	const isFormData = objectToString.call(arg.data) === "[object FormData]";
	let method = String(arg.type || "GET").toUpperCase();
	const async = arg.async !== false;
	let data = isFormData ? arg.data : (isString(arg.data) ? arg.data.replace(RE_TRIM, "") : "");
	let url = arg.url;
	const xmlhttp = new XMLHttpRequest();
	let timer = false;
	let finished = false;
	let progressHandler = null;
	let readyHandler = null;

	/*解绑本次请求的监听，避免结束后的 XHR 继续持有闭包*/
	function cleanupRequest() {
		if (readyHandler) off(xmlhttp, "readystatechange", readyHandler);
		readyHandler = null;
		if (progressHandler && xmlhttp.upload) off(xmlhttp.upload, "progress", progressHandler);
		progressHandler = null;
		if (self._requestCleanup === cleanupRequest) self._requestCleanup = null;
	}

	/*统一结算：只执行一次，避免 readystatechange / 超时 / abort 重复回调*/
	function finish(code, text) {
		if (finished) return;
		finished = true;
		if (timer) {
			clearTimeout(timer);
			timer = false;
		}
		cleanupRequest();
		/*已被更晚的请求顶替：旧响应直接丢弃，不动当前请求状态*/
		if (self.xmlhttp !== xmlhttp) return;
		self.xmlhttp = false;
		self.timeout = false;
		self.transit = true;
		if (self.stop) return;
		if (code >= 200 && code < 300) {
			self.erromsg = false;
			self.serverdata = String(text == null ? "" : text).replace(RE_TRIM, "");
			if (isFunction(arg.success)) arg.success(self.serverdata);
			return;
		}
		self.erromsg = code;
		/*错误回调带上原始响应文本：保存等场景据此区分「服务端没返回任何数据」和「后端明确报错」*/
		if (isFunction(arg.error)) arg.error(code, String(text == null ? "" : text));
	}

	if (isFormData) method = "POST";
	if (method === "GET") {
		if (data) url += (url.indexOf("?") < 0 ? "?" : "&") + data;
		data = null;
	}
	self.transit = false;
	self.stop = false;
	self.erromsg = false;
	self.serverdata = false;
	self.xmlhttp = xmlhttp;
	self._requestCleanup = cleanupRequest;
	readyHandler = function() {
		if (finished) return;
		if (xmlhttp.readyState === 4) {
			finish(xmlhttp.status || 0, xmlhttp.responseText);
		} else if (xmlhttp.readyState === 0) {
			/*部分老内核连不上时只回到 0，不会进入 4*/
			finish(0, "");
		}
	};
	on(xmlhttp, "readystatechange", readyHandler);
	if (isFunction(arg.progress) && xmlhttp.upload) {
		progressHandler = arg.progress;
		on(xmlhttp.upload, "progress", progressHandler);
	}
	try {
		xmlhttp.open(method, url, async);
		if (method !== "GET" && !isFormData) {
			xmlhttp.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
		}
		if (method === "GET" && arg.cache !== true) {
			xmlhttp.setRequestHeader("If-Modified-Since", "0");
		}
		if (async && arg.timeout > 0) {
			timer = self.timeout = setTimeout(function() {
				if (finished) return;
				finish(504, "");
				try {
					xmlhttp.abort();
				} catch (error) {}
			}, arg.timeout);
		}
		isFunction(arg.complete) && arg.complete();
		xmlhttp.send(method === "GET" ? null : data || null);
	} catch (error) {
		finish(505, "");
		return true;
	}
	/*同步请求：send 返回即结算；部分浏览器也会同步触发 readystatechange，finish 保证只执行一次*/
	if (!async) finish(xmlhttp.status || 0, xmlhttp.responseText);
	return true;
	}
}
window.shearphoto.MyAjax = MyAjax;
/*--------------------------与服务器交互数据JS部份结束-------------------------------------------------------------------------------*/





/*--------------------------选择上传截图的JS部份开始-------------------------------------------------------------------------------*/
class frameUpImg {
	constructor(options = {}) {
		if (!isObject(options)) throw new TypeError("frameUpImg options 必须是对象");
		let inputs, i;
		this.FORM = options.FORM || null;
		this.upfile = options.upfile || (this.FORM && this.FORM.upImg) || null;
		if (!this.upfile && this.FORM && this.FORM.getElementsByTagName) {
			inputs = this.FORM.getElementsByTagName("input");
			for (i = 0; i < inputs.length; i++) {
				if (inputs[i].name === "upImg") {
					this.upfile = inputs[i];
					break;
				}
			}
		}
		this.options = options;
		this.upfileclick = false;
		this._changeHandler = null;
		this._clickHandler = null;
		this._clickBlocked = false;
		!isFunction(options.erro) && (options.erro = noop);
		this.parentNodes = this.upfile && this.upfile.parentNode;
	}
	_unbindUpfile() {
		const input = this.upfile;
		if (!input) return;
		if (this._changeHandler || this._clickHandler) {
			off(input, { change: this._changeHandler, click: this._clickHandler });
		}
		this._changeHandler = null;
		this._clickHandler = null;
	}
	_bindUpfile() {
		const input = this.upfile, this_ = this;
		if (!input || this._changeHandler) return;
		this._changeHandler = function() {
			if (input.value === "") return;
			this_._clickBlocked = true;
			this_.Upsubmit(input);
		};
		this._clickHandler = function(event) {
			if (this_._clickBlocked) {
				event.preventDefault();
				return;
			}
			if (isFunction(this_.upfileclick)) this_.upfileclick.call(input, event);
		};
		on(input, { change: this._changeHandler, click: this._clickHandler });
	}
	DelCreateUpfile() {
		if (!this.upfile || !this.parentNodes) return;
		const bound = !!this._changeHandler;
		this._unbindUpfile();
		this.parentNodes.removeChild(this.upfile);
		const inputfile = document.createElement("input");
		inputfile.setAttribute("type", "file");
		inputfile.setAttribute("name", "upImg");
		inputfile.setAttribute("accept", this.options.accept || IMAGE_ACCEPT);
		this.parentNodes.appendChild(inputfile);
		this.upfile = inputfile;
		this._clickBlocked = false;
		if (bound) this._bindUpfile();
	}
	destroy() {
		this._unbindUpfile();
		this.upfile = null;
		this.upfileclick = false;
		this.fun = false;
		this.FORM = false;
		this.parentNodes = false;
	}
	/*选图与拍照降级 input 统一交给实例 loadFile：类型白名单/排除、MIME 校验、大小限制、
	  强制输出格式与 GIF/HEIC 处理只保留一处入口，避免两套加载逻辑产生行为差异*/
	Upsubmit(upfile) {
		let file;
		let instance;
		let self;
		try {
			file = upfile && upfile.files && upfile.files[0];
			if (!file) {
				this.DelCreateUpfile();
				this.options.erro(t("error.upload.unsupported2"));
				return;
			}
			instance = this.options.instance;
			if (!instance || !isFunction(instance.loadFile)) {
				this.DelCreateUpfile();
				this.options.erro(t("error.image.formatUnsupported"));
				return;
			}
			self = this;
			if (isFunction(this.options.preced)) {
				this.options.preced(function() {
					self.DelCreateUpfile();
					instance.loadFile(file);
				});
			} else {
				this.DelCreateUpfile();
				instance.loadFile(file);
			}
		} catch (e) {
			this.DelCreateUpfile();
			this.options.erro(t("error.image.notImage"));
		}
	}
	run(fun) {
		const this_ = this;
		this.fun = fun;
		if (!this.upfile) return;
		this.upfileclick = function() {
			isFunction(this_.options.fileClick) && this_.options.fileClick();
		};
		this._clickBlocked = false;
		this._bindUpfile();
	}
}
window.shearphoto.frameUpImg = frameUpImg;
/*--------------------------选择上传截图的JS部份结束-------------------------------------------------------------------------------*/

/*--------------------------H5 拍照（getUserMedia）开始-------------------------------------------------------------------------------*/
/*停止媒体流的所有轨道；close 之后迟到的流也必须释放，避免摄像头一直占用。
  单个轨道 stop 异常不能阻断其余轨道释放*/
function stopMediaStream(stream) {
	let tracks;
	let i;
	let track;
	if (!stream) return;
	try {
		tracks = isFunction(stream.getTracks) ? stream.getTracks() : (isFunction(stream.getVideoTracks) ? stream.getVideoTracks() : []);
	} catch (error) {
		return;
	}
	if (!tracks) return;
	for (i = 0; i < tracks.length; i++) {
		track = tracks[i];
		if (!track || !isFunction(track.stop)) continue;
		try {
			track.stop();
		} catch (stopError) {
			/*继续停止后面的轨道*/
		}
	}
}

/*视频首帧就绪的 readyState：HAVE_CURRENT_DATA，此时 drawImage 才拿得到真实画面*/
const CAMERA_FRAME_READY = 2;
/*相机默认启动超时、拍照最长边上限与预览质量上限：避免弹窗一直等待及离屏画布/预览 Blob 过大*/
const CAMERA_OPEN_TIMEOUT = 15000;
const CAMERA_SNAP_MAX = 1600;
const CAMERA_PREVIEW_QUALITY = 0.85;
/*打开流程被关闭/切后台打断时的错误码：插件层据此静默收尾，不重复弹错误提示*/
const CAMERA_CANCEL_CODE = "cancelled";
/*相机编码质量：允许显式 0，非法值回退 0.9*/
function cameraEncodeQuality(value) {
	const quality = safeParseFloat(value);
	return isFinite(quality) ? Math.min(1, Math.max(0, quality)) : 0.9;
}
/*播放摄像头画面：个别移动端浏览器在元数据就绪前调用 play 会被拒绝，后续事件触发时允许重试*/
function playVideoElement(video) {
	try {
		const result = video.play();
		if (result && isFunction(result["catch"])) result["catch"](noop);
	} catch (error) {
		/*同步异常交给后续帧事件重试*/
	}
}
/*发起 getUserMedia：个别浏览器会在参数不合法时同步抛错，统一包成 Promise 便于错误回调*/
function startUserMedia(constraints) {
	try {
		return Promise.resolve(navigator.mediaDevices.getUserMedia(constraints));
	} catch (error) {
		return Promise.reject(error);
	}
}
/*默认约束失败且属于约束不满足时退回纯视频约束：兼容不支持 facingMode / 理想分辨率的摄像头驱动*/
function requestCameraStream(options, facingMode) {
	return startUserMedia({
		video: {
			width: { ideal: options.width || 1280 },
			height: { ideal: options.height || 960 },
			facingMode: facingMode
		},
		audio: false
	})["catch"](function(error) {
		if (error && (error.name === "OverconstrainedError" || error.name === "ConstraintNotSatisfiedError")) {
			return startUserMedia({ video: true, audio: false });
		}
		throw error;
	});
}

class Camera {
	constructor(container, options = {}) {
		if (!isObject(options)) throw new TypeError("Camera options 必须是对象");
		this.container = container;
		this.options = options;
		this.stream = null;
		this.video = null;
		this._videoObjectUrl = null;
		this.facingMode = this.options.facingMode || "user";
		/*首帧就绪才允许拍照：未就绪时快照只会得到一张黑图*/
		this.ready = false;
		this._streamToken = 0;
		this._videoHandler = null;
		this._openTimer = null;
		this._onVisibility = null;
		this._onPageHide = null;
		/*打开完成前保存回调：期间被 close / 页面隐藏取消时通知调用方，避免回调永远悬着*/
		this._openCallback = null;
	}
	open(callback) {
		const this_ = this;
		let video;
		let token;
		callback = isFunction(callback) ? callback : noop;
		/*任何一次打开先释放旧的流，避免在环境校验失败时残留上一次摄像头占用*/
		this.close();
		/*getUserMedia 要求安全上下文：http 局域网 IP 下真机不可用，明确提示便于自查*/
		if (window.isSecureContext === false) {
			callback(new Error(t("error.cam.context")));
			return;
		}
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			callback(new Error(t("error.cam.unsupported")));
			return;
		}
		if (!this.container) {
			callback(new Error(t("error.cam.noContainer")));
			return;
		}
		token = this._streamToken = this._streamToken + 1;
		this._openCallback = callback;
		/*启动超时：不授权或首帧一直不到时自动关流并报错，避免弹窗无限等待*/
		const timeoutMs = isNumber(this.options.timeout) && this.options.timeout > 0 ? this.options.timeout : CAMERA_OPEN_TIMEOUT;
		this._openTimer = setTimeout(function() {
			this_._openTimer = null;
			if (token !== this_._streamToken || !this_._openCallback) return;
			this_._openCallback = null;
			this_.close();
			callback(new Error(t("error.cam.timeout")));
		}, timeoutMs);
		/*页面隐藏/卸载时自动释放摄像头，避免后台继续占用设备*/
		const hideCamera = function() {
			this_.close();
		};
		this_._onVisibility = function() {
			if (document.visibilityState === "hidden") hideCamera();
		};
		this_._onPageHide = hideCamera;
		on(document, "visibilitychange", this_._onVisibility);
		on(window, "pagehide", this_._onPageHide);
		video = document.createElement("video");
		video.autoplay = true;
		video.muted = true;
		video.defaultMuted = true;
		video.playsInline = true;
		video.setAttribute("autoplay", "");
		video.setAttribute("muted", "");
		video.setAttribute("playsinline", "");
		video.setAttribute("webkit-playsinline", "");
		video.style.width = "100%";
		video.style.height = "100%";
		video.style.objectFit = "contain";
		video.style.background = "#000";
		this.container.appendChild(video);
		this.video = video;
		requestCameraStream(this.options, this.facingMode).then(function(stream) {
			/*close / switchCamera / destroy 之后迟到的流必须立即停止*/
			if (token !== this_._streamToken || !this_.video || this_.video !== video || !video.parentNode) {
				stopMediaStream(stream);
				return;
			}
			this_.stream = stream;
			if ("srcObject" in video) {
				video.srcObject = stream;
			} else {
				const URLFun = window.URL || window.webkitURL;
				const videoUrl = createBlobUrl(URLFun, stream);
				if (!videoUrl) {
					this_._openCallback = null;
					this_.close();
					callback(new Error(t("error.cam.openFailed")));
					return;
				}
				this_._videoObjectUrl = videoUrl;
				video.src = videoUrl;
			}
			/*首帧到达才算摄像头启动完成：预览比例同步为摄像头原始宽高比，快照也才有真实画面*/
			const onFrame = function() {
				if (this_.video !== video || !video.parentNode) return;
				/*部分移动端 / Safari 在元数据就绪前播放会被拒绝，事件触发后补一次播放请求*/
				if (video.paused) playVideoElement(video);
				if (!video.videoWidth || !video.videoHeight) return;
				if (this_.container.parentNode) {
					this_.container.parentNode.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
				}
				if (this_.ready || video.readyState < CAMERA_FRAME_READY) return;
				if (this_._openTimer) {
					clearTimeout(this_._openTimer);
					this_._openTimer = null;
				}
				this_._openCallback = null;
				this_.ready = true;
				callback(null);
			};
			this_._videoHandler = onFrame;
			on(video, "loadedmetadata", onFrame);
			on(video, "loadeddata", onFrame);
			on(video, "canplay", onFrame);
			/*事件可能已经触发过，补判一次首帧状态；未开始播放时 onFrame 内会发起播放*/
			onFrame();
		})["catch"](function(err) {
			if (token !== this_._streamToken || !this_._openCallback) return;
			this_._openCallback = null;
			this_.close();
			callback(err || new Error(t("error.cam.openFailed")));
		});
	}
	/*按当前视频帧画到离屏画布，保证快照尺寸与镜像口径统一*/
	snapshotCanvas() {
		const video = this.video;
		let w;
		let h;
		let max;
		let scale;
		let cw;
		let ch;
		let canvas;
		let ctx;
		/*首帧未到就拍照只会得到一张黑图，直接拒绝出图*/
		if (!this.ready || !video) return false;
		/*就绪时 videoWidth / videoHeight 就是摄像头原始宽高，快照与预览完全一致*/
		w = video.videoWidth;
		h = video.videoHeight;
		if (!w || !h) return false;
		/*默认限制最长边，避免按摄像头最高分辨率创建大画布拉高峰值内存；显式 snapMax:0 才不限制*/
		max = this.options.snapMax === undefined ? CAMERA_SNAP_MAX : (safeParseFloat(this.options.snapMax) || 0);
		scale = max > 0 ? Math.min(1, max / Math.max(w, h)) : 1;
		cw = Math.round(w * scale);
		ch = Math.round(h * scale);
		canvas = createCanvas(cw, ch);
		if (!canvas) return false;
		ctx = isFunction(canvas.getContext) ? canvas.getContext("2d") : null;
		if (!ctx) {
			releaseCanvas(canvas);
			return false;
		}
		try {
			if (this.options.mirror && this.facingMode === "user") {
				ctx.translate(cw, 0);
				ctx.scale(-1, 1);
			}
			ctx.drawImage(video, 0, 0, cw, ch);
		} catch (error) {
			releaseCanvas(canvas);
			return false;
		}
		return { canvas: canvas, width: cw, height: ch };
	}
	/*直接产出 JPEG/PNG Blob：内部拍照入口走这里，跳过 dataURL/base64 拷贝与二次 FormBlob*/
	snapBlob() {
		const frame = this.snapshotCanvas();
		if (!frame) return Promise.resolve(false);
		const canvas = frame.canvas, width = frame.width, height = frame.height,
			type = this.options.type || "image/jpeg", quality = cameraEncodeQuality(this.options.quality);
		const finish = function(blob) {
			releaseCanvas(canvas);
			return { blob: blob, width: width, height: height };
		};
		return blobFromCanvas(canvas, type, quality).then(finish, function(error) {
			/*toBlob 异常或返回空时自动回退一次 dataURL→Blob，尽量不丢本次快门*/
			try {
				const dataUrl = canvas.toDataURL(type, quality);
				if (!isString(dataUrl) || dataUrl.indexOf("data:") !== 0 || dataUrl.length <= 5) throw error;
				return finish(dataUrlToBlob(dataUrl, type));
			} catch (fallbackError) {
				releaseCanvas(canvas);
				throw error;
			}
		});
	}
	switchCamera(callback) {
		this.facingMode = this.facingMode === "user" ? "environment" : "user";
		this.open(callback);
	}
	close() {
		const video = this.video;
		const stream = this.stream || (video && video.srcObject) || null;
		const pending = this._openCallback;
		this._openCallback = null;
		this._streamToken = this._streamToken + 1;
		this.stream = null;
		this.ready = false;
		if (this._openTimer) {
			clearTimeout(this._openTimer);
			this._openTimer = null;
		}
		if (this._onVisibility) {
			off(document, "visibilitychange", this._onVisibility);
			this._onVisibility = null;
		}
		if (this._onPageHide) {
			off(window, "pagehide", this._onPageHide);
			this._onPageHide = null;
		}
		try {
			/*停止所有轨道；即使流挂在 video.srcObject 上也要释放，避免摄像头指示灯常亮*/
			stopMediaStream(stream);
			if (this._videoObjectUrl) {
				revokeBlobUrl(window.URL || window.webkitURL, this._videoObjectUrl);
				this._videoObjectUrl = null;
			}
			if (video) {
				if (this._videoHandler) {
					off(video, "loadedmetadata", this._videoHandler);
					off(video, "loadeddata", this._videoHandler);
					off(video, "canplay", this._videoHandler);
					this._videoHandler = null;
				}
				if (isFunction(video.pause)) video.pause();
				if ("srcObject" in video) video.srcObject = null;
				else if (video.src) video.src = "";
				if (video.parentNode) video.parentNode.removeChild(video);
			}
		} catch (error) {
			/*某项媒体资源清理异常时仍继续收尾，避免摄像头流占用或弹窗卡死*/
		} finally {
			this.video = null;
			if (this.container) this.container.innerHTML = "";
			/*打开尚未完成时被关闭（页面隐藏、重复打开、切换摄像头）：通知调用方已取消，避免等待悬空*/
			if (pending) {
				const cancelError = new Error(t("error.cam.cancelled"));
				cancelError.code = CAMERA_CANCEL_CODE;
				pending(cancelError);
			}
		}
	}
}
window.shearphoto.Camera = Camera;
/*--------------------------H5 拍照（getUserMedia）结束-------------------------------------------------------------------------------*/

/*--------------------------依赖脚本按需加载（语言包 / 特效 / GIF / HEIC / 相册共用）--------------------------*/
/*插件加载器：由打包器接管时（动态 import）核心不再拼 URL；不设置就保持 pluginUrl 的脚本加载方式。
  loader 形状：{ script(name) -> Promise, lang(code) -> Promise, worker() -> URL }。*/
shearphoto.pluginLoader = null;
shearphoto.setPluginLoader = function(loader) {
	shearphoto.pluginLoader = loader && isFunction(loader.script) ? loader : null;
	return shearphoto;
};
/*同一 key 并发只注入一个标签；onload 必须通过 test 校验才算成功，失败移除节点并清掉去重记录，可再次重试。
  一个 key 只对应一套 test：不同校验条件请用不同 key，否则后到的调用会复用前一个的加载结果*/
shearphoto._scriptLoading = Object.create(null);
shearphoto.loadScript = function(url, options = {}) {
	if (!isString(url)) throw new TypeError("loadScript url 必须是字符串");
	if (!isObject(options)) throw new TypeError("loadScript options 必须是对象");
	const test = isFunction(options.test) ? options.test : null,
		key = options.key || url,
		/*默认 20 秒超时；显式传 0 表示不超时*/
		timeout = isNumber(options.timeout) && options.timeout >= 0 ? options.timeout : 20000;
	/*test 由调用方提供：异常按“未就绪”处理，避免 Promise 一直悬着*/
	const check = function() {
		if (!test) return true;
		try {
			return !!test();
		} catch (error) {
			return false;
		}
	};
	if (test && check()) return Promise.resolve(true);
	if (shearphoto._scriptLoading[key]) return shearphoto._scriptLoading[key];
	const task = new Promise(function(resolve, reject) {
		const script = document.createElement("script");
		let timer = 0,
			done = false;
		function onLoad() {
			/*load 只代表脚本执行结束：内容无效时浏览器同样触发，必须由 test 确认依赖已注册*/
			if (test && !check()) {
				finish(false, new Error(options.error || ("脚本加载后未就绪：" + url)));
				return;
			}
			finish(true);
		}
		function onError() {
			finish(false, new Error(options.error || ("脚本加载失败：" + url)));
		}
		function finish(ok, error) {
			if (done) return;
			done = true;
			if (timer) clearTimeout(timer);
			off(script, { load: onLoad, error: onError });
			delete shearphoto._scriptLoading[key];
			if (!ok && script.parentNode) script.parentNode.removeChild(script);
			if (ok) resolve(true);
			else reject(error);
		}
		/*同 id 的旧节点先清掉，重试或版本切换时不会留下重复标签*/
		if (options.id) {
			const old = document.getElementById(options.id);
			if (old && old.parentNode) old.parentNode.removeChild(old);
		}
		script.async = true;
		if (options.type === "module") script.type = "module";
		if (options.id) script.id = options.id;
		on(script, { load: onLoad, error: onError });
		script.src = url;
		(document.head || document.body).appendChild(script);
		if (timeout) {
			timer = setTimeout(function() {
				finish(false, new Error(options.error || ("脚本加载超时：" + url)));
			}, timeout);
		}
	});
	shearphoto._scriptLoading[key] = task;
	return task;
};

/*运行时依赖按需加载：已就绪直接复用；同一依赖并发只加载一次，失败后清掉任务允许重试。
  loader 存在时交给打包器动态 import，否则按 pluginUrl 加载脚本；ready 返回就绪对象或布尔值。
  loader 同步抛错或返回非 Promise 统一转成 Promise 结果，loadScript 的 timeout 默认值只在 loadScript 里兜底。*/
const pluginLoadTasks = Object.create(null);
function loadPluginResource(name, ready, options) {
	const current = ready();
	if (current) return Promise.resolve(current);
	if (pluginLoadTasks[name]) return pluginLoadTasks[name];
	const loader = window.shearphoto.pluginLoader,
		errorText = options.error,
		read = function() {
			const value = ready();
			if (!value) throw new Error(errorText);
			return value;
		};
	let task;
	try {
		task = loader ?
			loader.script(name) :
			window.shearphoto.loadScript(pluginUrlOf(options.file), {
				key: options.key || name,
				id: options.id,
				timeout: options.timeout,
				test: function() {
					return !!ready();
				},
				error: errorText
			});
	} catch (error) {
		task = Promise.reject(error);
	}
	task = Promise.resolve(task).then(read);
	pluginLoadTasks[name] = task;
	const clear = function() {
		pluginLoadTasks[name] = null;
	};
	task.then(clear, clear);
	return task;
}

/*--------------------------效果引擎按需加载（ES6 Promise）-------------------------------------------------------------------------------*/
window.shearphoto.loadEffects = function() {
	const SP = window.shearphoto;
	/*主线程已有 psLib 或页面登记表可补挂时直接复用，不再请求*/
	if (mainThreadPsLib()) return Promise.resolve(SP);
	/*浏览器支持 Worker 时特效在 Worker 内执行，主线程无需下载 effects 脚本*/
	const worker = SP.effectWorker;
	if (worker.supported()) return Promise.resolve(SP);
	return loadEffectsFallback().then(function() {
		return SP;
	});
};

/*--------------------------效果 Worker：把像素计算移出主线程-------------------------------------------------------------------------------*/
/*能力检测只算一次：环境不会在运行期变化，避免每次特效/GIF 调用重复做类型判断*/
let effectWorkerSupported = null;
/*解析特效 Worker 来源：loader 可返回地址或 Promise；未注册 / 抛错返回 null */
function resolveEffectWorkerSource() {
	const loader = window.shearphoto.pluginLoader;
	if (!loader) return pluginUrlOf(PLUGIN_FILES.effectWorker);
	if (!isFunction(loader.worker)) return null;
	try {
		return loader.worker();
	} catch (error) {
		return null;
	}
}
window.shearphoto.effectWorker = {
	worker: false,
	workerHandlers: null,
	pending: Object.create(null),
	uid: 0,
	idleTimer: false,
	/*进行中的任务数：覆盖 acquire / createImageBitmap 到结果返回，避免释放逻辑在任务准备阶段终止 Worker*/
	activeTasks: 0,
	/*Worker 空闲多久后自动释放（毫秒），避免长页面一直占住线程和引擎内存；0 表示常驻*/
	idleMs: 5e3,
	supported: function() {
		if (effectWorkerSupported === null) {
			effectWorkerSupported = !!(!isUndefined(window.Worker) && createBitmap && !isUndefined(window.OffscreenCanvas));
		}
		return effectWorkerSupported;
	},
	/*清掉空闲回收计时器*/
	cancelIdle: function() {
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = false;
		}
	},
	/*没有排队任务时启动空闲计时；新任务进来会先清掉计时器*/
	maybeIdle: function() {
		const self_ = this;
		if (!this.idleMs || !this.worker || this.activeTasks > 0 || hasPendingTask(this.pending)) return;
		this.cancelIdle();
		this.idleTimer = setTimeout(function() {
			self_.idleTimer = false;
			self_.release();
		}, this.idleMs);
	},
	/*解绑 Worker 消息/错误监听，避免终止后的 Worker 继续持有回调与实例状态*/
	detachWorker: function(worker) {
		const meta = this.workerHandlers;
		if (!meta || meta.worker !== worker) return;
		this.workerHandlers = null;
		off(meta.worker, { message: meta.message, error: meta.error });
	},
	/*拒绝所有未完成任务：先跑任务自己的失败清理（如关闭位图），再失败 Promise*/
	rejectPending: function(error) {
		const pending = this.pending;
		const keys = Object.keys(pending);
		let task;
		this.pending = Object.create(null);
		for (let i = 0; i < keys.length; i++) {
			task = pending[keys[i]];
			if (task.onFail) task.onFail();
			task.reject(error);
		}
	},
	/*终止 Worker 并让未完成任务失败，避免销毁后 Promise 一直悬挂*/
	release: function() {
		this.cancelIdle();
		const worker = this.worker;
		if (!worker) return;
		this.worker = false;
		this.detachWorker(worker);
		try {
			worker.terminate();
		} catch (error) {}
		this.rejectPending(new Error(t("tip.workerReleased")));
	},
	/*没有进行中的任务时立即回收 Worker：释放 GIF 解码帧/编码缓存与特效引擎内存；有任务时等任务结束再按空闲计时回收*/
	releaseIfIdle: function() {
		if (!this.worker || this.activeTasks > 0 || hasPendingTask(this.pending)) return false;
		this.cancelIdle();
		this.release();
		return true;
	},
	/*任务计数：在结果返回或失败后递减并重新安排空闲回收*/
	trackTask: function(task) {
		const self_ = this;
		this.activeTasks = this.activeTasks + 1;
		const done = function() {
			self_.activeTasks = Math.max(0, self_.activeTasks - 1);
			self_.maybeIdle();
		};
		return task.then(function(value) {
			done();
			return value;
		}, function(error) {
			done();
			throw error;
		});
	},
	/*创建 Worker 的公共逻辑：地址为空或构造失败返回 false*/
	open: function(url) {
		try {
			const worker = new Worker(url),
				self_ = this;
			const handleMessage = function(event) {
				if (self_.worker !== worker) return;
				const data = event.data || {},
					task = self_.pending[data.id];
				if (!task) return;
				delete self_.pending[data.id];
				if (data.error) {
					const err = new Error(data.error);
					err.limit = !!data.limit;
					task.reject(err);
				} else if (task.raw) {
					/*GIF 管线返回结构化结果（meta / 帧 / 编码缓冲），不做 blob 包装*/
					task.resolve(data);
				} else {
					task.resolve(data.buffer ? { width: data.width, height: data.height, data: new Uint8ClampedArray(data.buffer) } : data.blob);
				}
			};
			const handleError = function(event) {
				if (self_.worker !== worker) return;
				self_.cancelIdle();
				self_.detachWorker(worker);
				self_.worker = false;
				self_.rejectPending(new Error(event.message || t("error.worker.run")));
				try {
					worker.terminate();
				} catch (error) {}
			};
			on(worker, { message: handleMessage, error: handleError });
			this.workerHandlers = { worker: worker, message: handleMessage, error: handleError };
			this.worker = worker;
			return worker;
		} catch (error) {
			this.worker = false;
			return false;
		}
	},
	/*统一获取 Worker：loader.worker 可返回地址或 Promise；源码未就绪时等待，不再误判成不支持*/
	acquire: function() {
		if (this.worker) return Promise.resolve(this.worker);
		if (!this.supported()) return Promise.resolve(false);
		const source = resolveEffectWorkerSource();
		if (!source) return Promise.resolve(false);
		if (isFunction(source.then)) {
			const self_ = this;
			return Promise.resolve(source).then(function(url) {
				return self_.worker || self_.open(url);
			}, function() {
				return false;
			});
		}
		return Promise.resolve(this.worker || this.open(source));
	},
	/*
	 * 一次性 Worker 请求：登记 pending → 投递 → 超时统一失败，返回 Promise。
	 * options.worker 复用已取到的 Worker（解码期间被释放时不重建）；
	 * options.transfer 转移列表；options.timeout 超时毫秒；
	 * options.raw 原样返回 Worker 结构化结果；
	 * options.onFail 任一失败路径（Worker 已释放 / 投递失败 / 超时 / 异常退出）的清理回调。
	 */
	postWorkerRequest: function(payload, options = {}) {
		if (!isObject(payload)) throw new TypeError("postWorkerRequest payload 必须是对象");
		if (!isObject(options)) throw new TypeError("postWorkerRequest options 必须是对象");
		const self_ = this;
		const timeout = options.timeout || 15000;
		const raw = !!options.raw;
		const transfer = options.transfer || [];
		const onFail = isFunction(options.onFail) ? options.onFail : null;
		const send = function(worker) {
			if (!worker) return Promise.reject(new Error(t("error.worker.unavailable")));
			self_.cancelIdle();
			const id = ++self_.uid;
			return new Promise(function(resolve, reject) {
				if (self_.worker !== worker) {
					onFail && onFail();
					reject(new Error(t("error.worker.exited")));
					return;
				}
				const timer = setTimeout(function() {
					if (!self_.pending[id]) return;
					const error = new Error(t("error.worker.timeout"));
					error.code = "EFFECT_TIMEOUT";
					/*终止卡住的 Worker，避免后续请求全部排队超时*/
					if (self_.worker === worker) {
						self_.worker = false;
						self_.detachWorker(worker);
					}
					try {
						worker.terminate();
					} catch (e) {}
					self_.rejectPending(error);
				}, timeout);
				self_.pending[id] = {
					raw: raw,
					onFail: onFail,
					resolve: function(value) {
						clearTimeout(timer);
						resolve(value);
						self_.maybeIdle();
					},
					reject: function(error) {
						clearTimeout(timer);
						reject(error);
						self_.maybeIdle();
					}
				};
				try {
					payload.id = id;
					worker.postMessage(payload, transfer);
				} catch (error) {
					delete self_.pending[id];
					clearTimeout(timer);
					onFail && onFail();
					reject(error);
					self_.maybeIdle();
				}
			});
		};
		if (options.worker) return this.trackTask(send(options.worker));
		return this.trackTask(this.acquire().then(function(worker) {
			if (!worker) throw new Error(t("error.worker.unavailable"));
			return send(worker);
		}));
	},
	apply: function(image, name, type, quality, raw, background) {
		const self_ = this;
		return this.trackTask(this.acquire().then(function(worker) {
			if (!worker) throw new Error(t("error.worker.unavailable"));
			/*解码是异步的：先把空闲计时停掉，避免解码期间 Worker 被回收*/
			self_.cancelIdle();
			const post = function(bitmap) {
				return self_.postWorkerRequest({
					name: name,
					type: type,
					quality: quality,
					raw: !!raw,
					background: background || "",
					bitmap: bitmap
				}, {
					worker: worker,
					transfer: [bitmap],
					onFail: function() {
						if (isFunction(bitmap.close)) bitmap.close();
					}
				});
			};
			/*调用方已经给了 ImageBitmap（保存路径）：直接 transfer 复用*/
			if (isImageBitmap(image)) return post(image);
			return createBitmap(image).then(post);
		}));
	},
	/*通用 Worker 请求：返回结构化结果（GIF 管线用），超时比单帧特效更宽*/
	request: function(payload, transfer, timeoutMs = 60000) {
		if (!isObject(payload)) throw new TypeError("effectWorker.request payload 必须是对象");
		if (!isArray(transfer)) throw new TypeError("effectWorker.request transfer 必须是数组");
		if (!isNumber(timeoutMs)) throw new TypeError("effectWorker.request timeoutMs 必须是数字");
		return this.postWorkerRequest(payload, {
			transfer: transfer,
			timeout: timeoutMs,
			raw: true
		});
	},
	/*GIF 解码（Worker 内缓存，切换特效不重复解码）*/
	gifDecode: function(opts) {
		if (!isObject(opts)) throw new TypeError("effectWorker.gifDecode opts 必须是对象");
		return this.request({
			type: "gifDecode",
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			limits: opts.limits,
			metaOnly: !!opts.metaOnly
		}, [opts.buffer]);
	},
	/*GIF 管线：解码(缓存) + 可选缩放 + 批量帧特效 + 编码，一次往返*/
	gif: function(opts) {
		if (!isObject(opts)) throw new TypeError("effectWorker.gif opts 必须是对象");
		return this.request({
			type: "gif",
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			name: opts.name || "",
			maxColors: opts.maxColors,
			scaleMaxEdge: opts.scaleMaxEdge || 0,
			wantFrames: !!opts.wantFrames,
			previewMaxEdge: opts.previewMaxEdge || 0,
			previewMaxColors: opts.previewMaxColors || 0,
			limits: opts.limits
		}, [opts.buffer]);
	},
	/*保存整只 GIF：Worker 内裁剪 + 分档缩放 + 编码，主线程零像素操作*/
	gifSave: function(opts) {
		if (!isObject(opts)) throw new TypeError("effectWorker.gifSave opts 必须是对象");
		return this.request({
			type: "gifSave",
			sourceId: opts.sourceId,
			buffer: opts.buffer,
			crop: opts.crop,
			rotation: opts.rotation || 0,
			tiers: opts.tiers,
			name: opts.name || "",
			maxColors: opts.maxColors,
			limits: opts.limits
		}, [opts.buffer]);
	},
	/*保存路径：基准帧位图转移给 Worker，缩放 + 读回 + 编码全在 Worker，主线程零 getImageData*/
	gifEncodeBitmaps: function(opts, transfer) {
		if (!isObject(opts)) throw new TypeError("effectWorker.gifEncodeBitmaps opts 必须是对象");
		return this.request({
			type: "gifEncodeBitmaps",
			width: opts.width,
			height: opts.height,
			baseWidth: opts.baseWidth,
			baseHeight: opts.baseHeight,
			looped: opts.looped,
			loopCount: opts.loopCount,
			maxColors: opts.maxColors,
			frames: opts.frames
		}, transfer);
	}
};

})(window);
