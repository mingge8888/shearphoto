#!/usr/bin/env node
/**
 * 样式一致性校验：确认「外置源码 CSS → 核心内嵌 CSS → npm 包 dist 外置 CSS」三者完全一致。
 *
 * 背景：同一份样式有三条载体，任意两条不一致都会表现为「有的环境样式生效、有的不生效」：
 *   1. shearphoto_common/core/shearphoto.css  唯一维护源（未压缩，供阅读与二次开发）
 *   2. 核心内嵌 CORE_CSS                            压缩成一行，原生引入时由核心注入
 *   3. packages/shearphoto/dist/chunks/css/shearphoto.css  npm 包外置样式，供 import 使用
 *
 * 内嵌是唯一来源：外置源码经 css-merge 压缩得到内嵌，dist 外置由内嵌直接写出，
 * 所以三者本应逐字节相同。本脚本只做校验，不写任何文件。
 *
 * 用法：
 *   node vite_config/tools/css-consistency.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";
import { default as sharp } from "sharp";
import { optimize as optimizeSvg } from "svgo";
import { CSS_END, CSS_START, buildCoreCss, findCssBlock, parseCoreCss } from "./css-tools.mjs";
import { SETTINGS, urlToFile } from "./settings.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const coreFile = path.join(root, "shearphoto_common/core/shearphoto.js");
const distFile = path.join(root, "packages/shearphoto/dist/chunks/css/shearphoto.css");
const sourceFile = path.resolve(root, urlToFile(SETTINGS.coreCssUrl));

const core = fs.readFileSync(coreFile, "utf8");
const found = findCssBlock(core);
if (!found) {
	console.error("[css-consistency] 核心脚本里找不到合并标记：" + CSS_START + " … " + CSS_END);
	process.exit(1);
}
const css = parseCoreCss(found.block);
if (css === null) {
	console.error("[css-consistency] 核心脚本里找不到 CORE_CSS");
	process.exit(1);
}

/*内嵌必须是被压缩的一行：多行说明 css-merge 的压缩没生效*/
if (css.indexOf("\n") >= 0) {
	console.error("[css-consistency] 内嵌样式不是压缩后的单行，请执行 npm run css:merge");
	process.exit(1);
}

let failed = false;

/*① dist 外置样式必须与内嵌逐字节相同（npm 包 postbuild 从内嵌写出）*/
if (!fs.existsSync(distFile)) {
	console.error("[css-consistency] dist 外置样式不存在：" + path.relative(root, distFile));
	failed = true;
} else {
	const dist = fs.readFileSync(distFile, "utf8");
	if (dist !== css) {
		console.error("[css-consistency] dist 外置样式与核心内嵌样式不一致，请执行 npm run build -w shearphoto");
		failed = true;
	}
}

/*② 外置源码 CSS 经 css-merge 同流程压缩后必须等于内嵌（唯一维护源 → 内嵌的链路）*/
if (fs.existsSync(sourceFile)) {
	const minified = await buildCoreCss(fs.readFileSync(sourceFile, "utf8"), { sharp: sharp, optimizeSvg: optimizeSvg, transform: transform });
	if (minified !== css) {
		console.error("[css-consistency] 外置源码样式与核心内嵌样式不一致，请执行 npm run css:merge");
		failed = true;
	}
}

if (failed) {
	process.exit(1);
}
console.log("[css-consistency] 三处样式一致（压缩后 " + css.length + " 字节）：外置源码 → 核心内嵌 → dist 外置");
