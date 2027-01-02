#!/usr/bin/env node
/**
 * 核心样式合并：把 shearphoto.css 压成一行写进核心脚本的标记之间。
 *
 * 唯一维护源是 shearphoto_common/core/shearphoto.css，改完样式执行：
 *   npm run css:merge
 * 核心在第一次 init 时用它注入 <style>，页面因此不再需要额外的 <link>。
 *
 * 用法：
 *   node vite_config/tools/css-merge.mjs          合并（源码有变化才写文件）
 *   node vite_config/tools/css-merge.mjs --check  只校验是否已同步（verify 用）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ensureDependencies } from "./deps.mjs";
import { CSS_END, CSS_START, buildCoreCss, findCssBlock } from "./css-tools.mjs";
import { SETTINGS, projectRoot as root, urlToFile } from "./settings.mjs";

/*样式源文件由 SETTINGS.coreCssUrl 指定，按 urlMap 反查物理路径；核心脚本路径同样从配置推导*/
const cssFile = path.resolve(root, urlToFile(SETTINGS.coreCssUrl));
const coreFile = path.resolve(root, urlToFile(SETTINGS.coreJsUrl));

let toolsPromise = null;
function loadTools() {
	if (!toolsPromise) {
		toolsPromise = (async function () {
			if (!(await ensureDependencies())) throw new Error("项目依赖未安装，无法合并核心样式");
			const [{ transform }, { default: sharp }, { optimize: optimizeSvg }] = await Promise.all([
				import("esbuild"),
				import("sharp"),
				import("svgo")
			]);
			return { transform: transform, sharp: sharp, optimizeSvg: optimizeSvg };
		})().catch(function (error) {
			toolsPromise = null;
			throw error;
		});
	}
	return toolsPromise;
}

/*同步外置源码 CSS 到核心内嵌块：返回 { changed, css, cssFile, coreFile }；checkOnly 为 true 时不写文件*/
export async function syncCoreCss(options = {}) {
	const checkOnly = options.checkOnly === true;
	const tools = options.tools || await loadTools();
	const css = await buildCoreCss(fs.readFileSync(cssFile, "utf8"), {
		sharp: tools.sharp,
		optimizeSvg: tools.optimizeSvg,
		transform: tools.transform
	});
	const core = fs.readFileSync(coreFile, "utf8");
	const found = findCssBlock(core);
	if (!found) throw new Error("核心脚本里找不到合并标记：" + CSS_START + " … " + CSS_END);
	const block = CSS_START + "\nconst CORE_CSS = " + JSON.stringify(css) + ";\n" + CSS_END;
	const changed = found.block !== block;
	if (changed && !checkOnly) {
		const next = core.slice(0, found.start) + block + core.slice(found.end + CSS_END.length);
		fs.writeFileSync(coreFile, next);
	}
	return { changed: changed, css: css, cssFile: cssFile, coreFile: coreFile };
}

const isDirectRun = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectRun) {
	const checkOnly = process.argv.indexOf("--check") >= 0;
	try {
		const result = await syncCoreCss({ checkOnly: checkOnly });
		if (!result.changed) {
			console.log("[css-merge] 已是最新：" + result.css.length + " 字节样式已在核心里");
			process.exit(0);
		}
		if (checkOnly) {
			console.error("[css-merge] 核心样式与 shearphoto.css 不一致，请执行 npm run css:merge");
			process.exit(1);
		}
		console.log("[css-merge] 已合并：" + result.css.length + " 字节样式写入 shearphoto.js");
	} catch (error) {
		console.error("[css-merge] " + error.message);
		process.exit(1);
	}
}
