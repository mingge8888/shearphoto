#!/usr/bin/env node
/**
 * npm 包外置样式（packages/shearphoto 的 postbuild 调用）：
 * 直接用核心内嵌的 CORE_CSS 写出 dist/chunks/css/shearphoto.css，
 * 保证「运行时注入的内置样式」与「用户外链引入的样式」两份完全一致。
 *
 * 用法：
 *   node vite_config/tools/extract-css-assets.mjs            生成 dist 外置样式
 *   node vite_config/tools/extract-css-assets.mjs --check    只校验 dist 外置样式与内嵌是否一致（verify 用）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractCoreCss } from "./css-tools.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const coreFile = path.join(root, "shearphoto_common/core/shearphoto.js");
const checkOnly = process.argv.indexOf("--check") >= 0;
const distCss = path.join(root, "packages/shearphoto/dist/chunks/css/shearphoto.css");

const core = fs.readFileSync(coreFile, "utf8");
const css = extractCoreCss(core);
if (css === null) {
	console.error("[css-assets] 核心脚本里找不到 CORE_CSS，无法生成外置样式");
	process.exit(1);
}
if (checkOnly) {
	/*校验 dist 外置样式与核心内嵌样式一致：内嵌是唯一来源，两者必须逐字节相同*/
	if (!fs.existsSync(distCss)) {
		console.error("[css-assets] dist 外置样式不存在，请执行 npm run build -w shearphoto");
		process.exit(1);
	}
	const current = fs.readFileSync(distCss, "utf8");
	if (current !== css) {
		console.error("[css-assets] dist 外置样式与核心内嵌样式不一致，请执行 npm run build -w shearphoto");
		process.exit(1);
	}
	console.log("[css-assets] dist 外置样式与核心内嵌样式一致：" + css.length + " 字节");
	process.exit(0);
}
fs.mkdirSync(path.dirname(distCss), { recursive: true });
fs.writeFileSync(distCss, css);
console.log("[css-assets] 外置样式已与核心内嵌样式同步：" + css.length + " 字节");
