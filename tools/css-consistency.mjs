#!/usr/bin/env node
/**
 * 样式一致性校验：确认「外置源码 CSS → 核心内嵌 CSS → npm 包 dist 外置 CSS」三者完全一致。
 *
 * 背景：同一份样式有三条载体，任意两条不一致都会表现为「有的环境样式生效、有的不生效」：
 *   1. shearphoto_common/static/css/shearphoto.css  唯一维护源（未压缩，供阅读与二次开发）
 *   2. 核心内嵌 CORE_CSS                            压缩成一行，原生引入时由核心注入
 *   3. packages/shearphoto/dist/chunks/css/shearphoto.css  npm 包外置样式，供 import 使用
 *
 * 内嵌是唯一来源：外置源码经 css-merge 压缩得到内嵌，dist 外置由内嵌直接写出，
 * 所以三者本应逐字节相同。本脚本只做校验，不写任何文件。
 *
 * 用法：
 *   node tools/css-consistency.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";
import { default as sharp } from "sharp";
import { optimize as optimizeSvg } from "svgo";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coreFile = path.join(root, "shearphoto_common/core/shearphoto.js");
const distFile = path.join(root, "packages/shearphoto/dist/chunks/css/shearphoto.css");
const sourceFile = path.join(root, "shearphoto_common/static/css/shearphoto.css");
const START = "/*__shearphoto_css_start__*/";
const END = "/*__shearphoto_css_end__*/";
const DATA_URL = /data:image\/(png|jpe?g|svg\+xml);base64,([A-Za-z0-9+/=]+)/g;

/*内联图无损压缩：与 css-merge 同口径，保证比对结果一致*/
async function shrinkImage(mime, payload) {
	const original = Buffer.from(payload, "base64");
	let output;
	try {
		if (mime === "png") output = await sharp(original).png({ compressionLevel: 9, effort: 10 }).toBuffer();
		else if (mime === "svg+xml") output = Buffer.from(optimizeSvg(original.toString("utf8")).data);
		else output = await sharp(original).jpeg({ quality: 100, chromaSubsampling: "4:4:4" }).toBuffer();
	} catch {
		return original;
	}
	return output.length < original.length ? output : original;
}

const core = fs.readFileSync(coreFile, "utf8");
const start = core.indexOf(START);
const end = core.indexOf(END);
if (start < 0 || end < 0 || end < start) {
	console.error("[css-consistency] 核心脚本里找不到合并标记：" + START + " … " + END);
	process.exit(1);
}
const block = core.slice(start, end + END.length);
const embedded = /const CORE_CSS = ("(?:[^"\\]|\\.)*");/.exec(block);
if (!embedded) {
	console.error("[css-consistency] 核心脚本里找不到 CORE_CSS");
	process.exit(1);
}
const css = JSON.parse(embedded[1]);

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
	let source = fs.readFileSync(sourceFile, "utf8")
		/*与 css-merge 相同的预处理：去掉空的 background: url() 规则*/
		.replace(/\n\s*background:\s*url\(\);\s*\n/g, "\n");
	for (const match of source.matchAll(DATA_URL)) {
		const buffer = await shrinkImage(match[1], match[2]);
		if (buffer.equals(Buffer.from(match[2], "base64"))) continue;
		source = source.replace(match[0], "data:image/" + match[1] + ";base64," + buffer.toString("base64"));
	}
	const minified = (await transform(source, { loader: "css", minify: true })).code.trim();
	if (minified !== css) {
		console.error("[css-consistency] 外置源码样式与核心内嵌样式不一致，请执行 npm run css:merge");
		failed = true;
	}
}

if (failed) {
	process.exit(1);
}
console.log("[css-consistency] 三处样式一致（压缩后 " + css.length + " 字节）：外置源码 → 核心内嵌 → dist 外置");
