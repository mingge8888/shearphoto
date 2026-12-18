#!/usr/bin/env node
/**
 * 核心样式合并：把 shearphoto.css 压成一行写进核心脚本的标记之间。
 *
 * 唯一维护源是 shearphoto_common/static/css/shearphoto.css，改完样式执行：
 *   npm run css:merge
 * 核心在第一次 init 时用它注入 <style>，页面因此不再需要额外的 <link>。
 *
 * 用法：
 *   node tools/css-merge.mjs          合并（源码有变化才写文件）
 *   node tools/css-merge.mjs --check  只校验是否已同步（verify 用）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureDependencies } from "./deps.mjs";
import { SETTINGS, urlToFile } from "./settings.mjs";

/*首次运行（没有 node_modules）先自动 npm ci，再加载需要安装的依赖*/
if (!(await ensureDependencies())) process.exit(1);
const { transform } = await import("esbuild");
const { default: sharp } = await import("sharp");
const { optimize: optimizeSvg } = await import("svgo");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/*样式源文件由 SETTINGS.coreCssUrl 指定，按 urlMap 反查物理路径，改地址不用改脚本*/
const cssFile = path.resolve(root, urlToFile(SETTINGS.coreCssUrl));
const coreFile = path.join(root, "shearphoto_common/core/shearphoto.js");
const START = "/*__shearphoto_css_start__*/";
const END = "/*__shearphoto_css_end__*/";
const checkOnly = process.argv.indexOf("--check") >= 0;
const DATA_URL = /data:image\/(png|jpe?g|svg\+xml);base64,([A-Za-z0-9+/=]+)/g;

/*内联图无损压缩：压不小就保留原图，GIF 不重编码避免丢帧*/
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

async function shrinkInlineImages(source) {
	const matches = Array.from(source.matchAll(DATA_URL));
	for (const match of matches) {
		const buffer = await shrinkImage(match[1], match[2]);
		if (buffer.equals(Buffer.from(match[2], "base64"))) continue;
		source = source.replace(match[0], "data:image/" + match[1] + ";base64," + buffer.toString("base64"));
	}
	return source;
}

const source = fs.readFileSync(cssFile, "utf8")
	/*与 npm 包同步逻辑一致：去掉空的 background: url() 规则*/
	.replace(/\n\s*background:\s*url\(\);\s*\n/g, "\n");
const compressed = await shrinkInlineImages(source);
/*压成一行：去注释、去多余空白与冗余分号，注入的副本不保留任何排版*/
const css = (await transform(compressed, { loader: "css", minify: true })).code.trim();
const core = fs.readFileSync(coreFile, "utf8");
const start = core.indexOf(START);
const end = core.indexOf(END);
if (start < 0 || end < 0 || end < start) {
	console.error("[css-merge] 核心脚本里找不到合并标记：" + START + " … " + END);
	process.exit(1);
}

const block = START + "\nconst CORE_CSS = " + JSON.stringify(css) + ";\n" + END;
const current = core.slice(start, end + END.length);
const next = core.slice(0, start) + block + core.slice(end + END.length);

if (current === block) {
	console.log("[css-merge] 已是最新：" + css.length + " 字节样式已在核心里");
	process.exit(0);
}
if (checkOnly) {
	console.error("[css-merge] 核心样式与 shearphoto.css 不一致，请执行 npm run css:merge");
	process.exit(1);
}
fs.writeFileSync(coreFile, next);
console.log("[css-merge] 已合并：" + css.length + " 字节样式写入 shearphoto.js");
