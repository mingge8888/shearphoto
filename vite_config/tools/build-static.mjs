#!/usr/bin/env node
/**
 * 原生 HTML 静态产物：压缩核心 JS / ESM 核心 / Vue 与 React 浏览器适配入口 / 运行时插件与语言包到 static/js，
 * 核心 CSS 到 static/css。浏览器适配入口会内联本地适配层，只保留框架运行时与 ESM 核心两个外部模块。
 * 输出保持与 core 相同的相对目录结构，核心默认从同级 shearphoto-plugin/ 加载插件与语言包；
 * 源文件路径与输出目录全部从 SETTINGS / urlMap 推导，改配置不用改本脚本。
 *
 * 每次构建都会先同步核心 CSS 内嵌块与 ESM 核心，再生成静态产物。
 *
 * 用法：
 *   npm run build:static
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ensureDependencies } from "./deps.mjs";
import { SETTINGS, mainPath, projectRoot as root, urlToFile } from "./settings.mjs";
import { syncCoreCss } from "./css-merge.mjs";
import { buildEsm } from "./build-esm.mjs";

const BUILD_TARGET = "es2017";
const VERSION = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
const CORE_IMPORT = "../shearphoto.esm.js";
const TERSER_OPTIONS = {
	compress: { passes: 2 },
	mangle: true,
	format: { comments: /^!/ }
};

/*按配置的 URL 反查仓库文件：核心 JS/CSS 与静态输出目录都从 urlMap 得到，不另写一份路径*/
function fileFromUrl(url) {
	return path.resolve(root, urlToFile(url));
}
function outputDirFromSetting(dirSetting) {
	const relative = String(dirSetting || "").replace(/^\/+|\/+$/g, "");
	if (!relative) throw new Error("SETTINGS.jsDir / cssDir 不能为空");
	return fileFromUrl("/" + relative);
}
function sizeText(bytes) {
	return (bytes / 1024).toFixed(1) + " KB";
}

const coreJsFile = fileFromUrl(SETTINGS.coreJsUrl);
const coreCssFile = fileFromUrl(SETTINGS.coreCssUrl);
const coreDir = path.dirname(coreJsFile);
const coreEsmFile = path.join(coreDir, path.basename(coreJsFile, path.extname(coreJsFile)) + ".esm.js");
const vueEntryFile = path.join(coreDir, "vue", "shearphoto-vue.js");
const reactEntryFile = path.join(coreDir, "react", "shearphoto-react.js");
const pluginSourceDir = path.resolve(mainPath, SETTINGS.pluginPath);
const jsOutDir = outputDirFromSetting(SETTINGS.jsDir);
const cssOutDir = outputDirFromSetting(SETTINGS.cssDir);
const coreCssOut = path.join(cssOutDir, path.basename(coreCssFile));
const sharedAdapterFile = path.join(coreDir, "shearphoto-adapter.js");
const vueAdapterFile = path.join(coreDir, "vue", "shearphoto-vue-adapter.js");
const reactAdapterFile = path.join(coreDir, "react", "shearphoto-react-adapter.js");
/*本地适配层只服务各自的浏览器入口，打包后不再单独输出*/
const skipOutputFiles = new Set([
	path.resolve(sharedAdapterFile),
	path.resolve(vueAdapterFile),
	path.resolve(reactAdapterFile)
]);
const bundleEntries = new Map([
	[path.resolve(vueEntryFile), ["vue", CORE_IMPORT]],
	[path.resolve(reactEntryFile), ["react", CORE_IMPORT]]
]);

/*压缩依赖只在首次构建时加载*/
let toolsPromise = null;
function loadTools() {
	if (!toolsPromise) {
		toolsPromise = (async function () {
			if (!(await ensureDependencies())) throw new Error("项目依赖未安装，无法生成静态产物");
			const [{ minify }, { transform, build }] = await Promise.all([
				import("terser"),
				import("esbuild")
			]);
			return { minify: minify, transform: transform, build: build };
		})().catch(function (error) {
			toolsPromise = null;
			throw error;
		});
	}
	return toolsPromise;
}

/*核心脚本用 terser 两轮压缩，保留文件头版权注释；ESM 核心走 module 模式，其它 ES 模块沿用 esbuild 压缩口径*/
async function minifyCoreJs(tools, source, isModule) {
	const options = Object.assign({ ecma: isModule ? 2020 : 2017 }, TERSER_OPTIONS, isModule ? { module: true } : {});
	const result = await tools.minify(source, options);
	if (!result.code) throw new Error("核心 JS 压缩结果为空");
	return result.code.trim() + "\n";
}
async function minifyModuleScript(tools, source, file) {
	try {
		return (await tools.transform(source, { loader: "js", minify: true, target: BUILD_TARGET, charset: "utf8" })).code.trim() + "\n";
	} catch (error) {
		throw new Error("压缩失败：" + file + "（" + error.message + "）");
	}
}

/*原生框架入口把本地适配层打进同一个文件，只保留框架运行时与 ESM 核心两个外部依赖，减少额外模块请求*/
async function bundleAdapterEntry(tools, file, external) {
	try {
		const result = await tools.build({
			entryPoints: [file],
			bundle: true,
			write: false,
			format: "esm",
			target: BUILD_TARGET,
			minify: true,
			charset: "utf8",
			external: external
		});
		/*给外部核心依赖带上版本参数，避免静态服务器强缓存旧核心*/
		const code = result.outputFiles[0].text.trim().replace(/(["'])\.\.\/shearphoto\.esm\.js\1/g, "$1" + CORE_IMPORT + "?v=" + VERSION + "$1");
		return code + "\n";
	} catch (error) {
		throw new Error("打包失败：" + file + "（" + error.message + "）");
	}
}

/*递归镜像核心目录：JS/MJS 压缩，其它文件原样复制，核心 CSS 留给 style 目录单独处理；隐藏文件跳过*/
async function writeCoreTree(tools, sourceDir, targetDir) {
	fs.mkdirSync(targetDir, { recursive: true });
	const entries = await fs.promises.readdir(sourceDir, { withFileTypes: true });
	entries.sort(function (a, b) { return a.name.localeCompare(b.name); });
	for (const entry of entries) {
		if (entry.name.charAt(0) === ".") continue;
		const sourcePath = path.join(sourceDir, entry.name);
		const targetPath = path.join(targetDir, entry.name);
		if (entry.isDirectory()) {
			await writeCoreTree(tools, sourcePath, targetPath);
			continue;
		}
		if (!entry.isFile()) continue;
		if (path.resolve(sourcePath) === path.resolve(coreCssFile) || skipOutputFiles.has(path.resolve(sourcePath))) continue;
		const ext = path.extname(entry.name).toLowerCase();
		if (ext === ".js" || ext === ".mjs") {
			const source = await fs.promises.readFile(sourcePath, "utf8");
			const bundleExternal = bundleEntries.get(path.resolve(sourcePath));
			if (bundleExternal) {
				const output = await bundleAdapterEntry(tools, sourcePath, bundleExternal);
				fs.writeFileSync(targetPath, output);
				console.log("[build-static] " + path.relative(root, targetPath) + "：" + sizeText(Buffer.byteLength(source)) + " → " + sizeText(Buffer.byteLength(output)) + "（已内联适配层）");
				continue;
			}
			if (/\.prod\.js$/i.test(entry.name)) {
				fs.copyFileSync(sourcePath, targetPath);
				console.log("[build-static] " + path.relative(root, targetPath) + "：已复制（" + sizeText(Buffer.byteLength(source)) + "）");
				continue;
			}
			let output;
			if (path.resolve(sourcePath) === path.resolve(coreJsFile)) output = await minifyCoreJs(tools, source, false);
			else if (path.resolve(sourcePath) === path.resolve(coreEsmFile)) output = await minifyCoreJs(tools, source, true);
			else output = await minifyModuleScript(tools, source, sourcePath);
			fs.writeFileSync(targetPath, output);
			console.log("[build-static] " + path.relative(root, targetPath) + "：" + sizeText(Buffer.byteLength(source)) + " → " + sizeText(Buffer.byteLength(output)));
		} else {
			await fs.promises.copyFile(sourcePath, targetPath);
		}
	}
}

/*生成静态产物：先同步核心内嵌 CSS 与 ESM 核心，再压缩输出静态 JS / 插件 / CSS*/
async function buildStatic() {
	const tools = await loadTools();

	if (!fs.existsSync(coreJsFile)) throw new Error("找不到核心 JS：" + path.relative(root, coreJsFile));
	if (!fs.existsSync(coreCssFile)) throw new Error("找不到核心 CSS：" + path.relative(root, coreCssFile));
	if (!fs.existsSync(vueEntryFile)) throw new Error("找不到 Vue 浏览器入口：" + path.relative(root, vueEntryFile));
	if (!fs.existsSync(reactEntryFile)) throw new Error("找不到 React 浏览器入口：" + path.relative(root, reactEntryFile));
	if (!fs.existsSync(pluginSourceDir)) throw new Error("找不到核心插件目录：" + path.relative(root, pluginSourceDir));

	/*样式源文件先同步进核心 JS，再生成 ESM，保证静态 JS 与静态 CSS 都来自同一份最新源码*/
	const cssSync = await syncCoreCss();
	if (cssSync.changed) console.log("[build-static] 已同步核心内嵌样式");
	const esm = buildEsm();
	if (esm.changed) console.log("[build-static] 已同步 ESM 核心：" + path.relative(root, esm.targetFile));

	fs.mkdirSync(jsOutDir, { recursive: true });
	fs.mkdirSync(cssOutDir, { recursive: true });

	/*输出前按核心顶层条目清理旧产物，避免源码已删除的文件残留，同时不动该目录里的其它文件*/
	const coreEntries = await fs.promises.readdir(coreDir, { withFileTypes: true });
	for (const entry of coreEntries) {
		if (entry.name.charAt(0) === ".") continue;
		const sourcePath = path.resolve(coreDir, entry.name);
		if (sourcePath === path.resolve(coreCssFile)) continue;
		fs.rmSync(path.join(jsOutDir, entry.name), { recursive: true, force: true });
	}

	await writeCoreTree(tools, coreDir, jsOutDir);

	fs.writeFileSync(coreCssOut, cssSync.css);
	console.log("[build-static] " + path.relative(root, coreCssOut) + "：" + sizeText(fs.statSync(coreCssFile).size) + " → " + sizeText(Buffer.byteLength(cssSync.css)));

	console.log("[build-static] 完成：核心、Vue / React 适配入口、插件与语言包已输出到 " + path.relative(root, jsOutDir) + "，样式已输出到 " + path.relative(root, cssOutDir));
}

const isDirectRun = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectRun) {
	try {
		await buildStatic();
	} catch (error) {
		console.error("[build-static] " + error.message);
		process.exit(1);
	}
}
