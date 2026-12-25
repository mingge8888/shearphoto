#!/usr/bin/env node
/**
 * 构建 UA 设备判断插件：把 tools/vendor/ua-parser-js 的浏览器产物打包装进 shearphoto-ua.js。
 * 产物写入 shearphoto_common/core/shearphoto-plugin/shearphoto-ua.js，由核心按需注入。
 *
 * 源码版本：ua-parser-js 2.0.11（AGPL-3.0-or-later，LICENSE 在 vendor 目录）。
 * 产物不写全局 UAParser：uaparser 内部拿到的 window 只是局部对象，API 只登记到 window.shearphotos.uaEngine。
 * 用法：node tools/build-ua-lib.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureDependencies } from "./deps.mjs";

if (!(await ensureDependencies())) process.exit(1);
const acorn = await import("acorn");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vendorFile = path.join(root, "tools/vendor/ua-parser-js/ua-parser.min.js");
const outfile = path.join(root, "shearphoto_common/core/shearphoto-plugin/shearphoto-ua.js");
const VERSION = "2.0.11";
const vendorRaw = fs.readFileSync(vendorFile, "utf8").trim();
if (vendorRaw.indexOf("UAParser.js v" + VERSION) < 0) throw new Error("ua-parser-js 版本不是 " + VERSION);
if (vendorRaw.indexOf("AGPLv3 License") < 0) throw new Error("ua-parser-js 许可证标记缺失");
const vendor = vendorRaw.replace(/^\/\*[\s\S]*?\*\/\s*/, "");

/*局部 window 承接 vendor 写入；局部 exports/module/define 阻断 CommonJS 与 AMD 分支*/
const code = `(function(global) {
	"use strict";
	var exports, module, define, window = { navigator: global.navigator };
	${vendor.replace(/\n/g, "\n\t")}
	var UAParser = window.UAParser;
	var cachedUA, cachedTouchPoints, cachedStandalone, cachedUADataMobile, cachedDevice;

	function deviceInfo() {
		var nav = global.navigator;
		var ua = nav.userAgent;
		var touchPoints = nav.maxTouchPoints;
		var standalone = nav.standalone;
		var uaDataMobile = nav.userAgentData && nav.userAgentData.mobile;
		if (cachedDevice && ua === cachedUA && touchPoints === cachedTouchPoints && standalone === cachedStandalone && uaDataMobile === cachedUADataMobile) {
			return cachedDevice;
		}
		var info = Object.freeze(new UAParser(ua).getDevice().withFeatureCheck());
		cachedUA = ua;
		cachedTouchPoints = touchPoints;
		cachedStandalone = standalone;
		cachedUADataMobile = uaDataMobile;
		cachedDevice = info;
		return info;
	}
	function isTouch() {
		var nav = global.navigator;
		return nav.maxTouchPoints > 0 || nav.msMaxTouchPoints > 0 || "ontouchstart" in global;
	}
	function isMobile() {
		return deviceInfo().type === "mobile";
	}
	function isIPad() {
		var model = deviceInfo().model;
		return typeof model === "string" && model.toLowerCase() === "ipad";
	}
	var host = global.window;
	if (host) {
		var namespace = host.shearphotos || (host.shearphotos = {});
		namespace.uaEngine = {
			deviceInfo: deviceInfo,
			isTouch: isTouch,
			isMobile: isMobile,
			isIPad: isIPad
		};
	}
})(self);
`;
const comments = [];

acorn.parse(code, { ecmaVersion: 2017, sourceType: "script", onComment: comments });
if (comments.length) throw new Error("UA 插件产物不能包含注释，实际 " + comments.length + " 处");
if (code.indexOf("namespace.uaEngine =") < 0) throw new Error("UA 插件缺少命名空间登记");
if (code.indexOf("var exports, module, define, window =") < 0) throw new Error("UA 插件缺少 CommonJS/AMD 分支遮蔽");
if (code.indexOf("global.UAParser") >= 0 || code.indexOf("global.window.UAParser") >= 0) {
	throw new Error("UA 插件不能写全局 UAParser");
}
fs.writeFileSync(outfile, code);
console.log("[ua-lib] 已生成 " + path.relative(root, outfile) + "：" + Buffer.byteLength(code) + " 字节");