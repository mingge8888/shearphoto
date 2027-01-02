#!/usr/bin/env node
/**
 * ESM 产物生成：从 shearphoto_common/core/shearphoto.js 生成同目录的 shearphoto.esm.js。
 *
 * 变换只有三处（其余逐字节保留，保证浏览器与模块两条入口跑同一份实现）：
 *   1. 尾部挂载 window.shearphoto = shearphoto 改为 IIFE 返回，模块末尾 export default；
 *   2. 内部的 window.shearphoto.X 引用同步改为 shearphoto.X（不改名、不改逻辑）；
 *   3. 文件头插入“自动生成”标记，避免把产物当源码手改。
 *
 * 用法：
 *   node vite_config/tools/build-esm.mjs          重新生成 shearphoto.esm.js
 *   node vite_config/tools/build-esm.mjs --check  只校验产物是否与源码同步（verify 用）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const sourceFile = path.join(root, "shearphoto_common/core/shearphoto.js");
const targetFile = path.join(root, "shearphoto_common/core/shearphoto.esm.js");

const GENERATED_MARK = "/* 本文件由 vite_config/tools/build-esm.mjs 从 shearphoto.js 自动生成，请勿手改；改源码后执行 npm run build:esm 重新生成。*/";
const MOUNT_LINE = "window.shearphoto = shearphoto;";
const IIFE_HEAD = "(function(window) {";
const IIFE_TAIL = "})(window);";
/*经典脚本靠 currentScript 定位核心自身；ESM 没有 currentScript，构建时整段换成 import.meta.url 基准*/
const ESM_BASE_START = "/*__shearphoto_esm_base_start__*/";
const ESM_BASE_END = "/*__shearphoto_esm_base_end__*/";
const ESM_BASE_RE = /\/\*__shearphoto_esm_base_start__\*\/[\s\S]*?\/\*__shearphoto_esm_base_end__\*\//;
const ESM_BASE_CODE = '/*核心自身地址：ESM 固定以当前模块所在目录为参照*/\nconst CORE_BASE = new URL(".", import.meta.url).href;';
const EXPORT_BLOCK = [
	"",
	"/* ESM 导出：默认导出核心构造器；具名导出与原薄封装保持一致 */",
	"const Core = __shearphotocore;",
	"export default Core;",
	"export const Camera = Core.Camera;",
	"export const MoveDiv = Core.MoveDiv;",
	"export const MyAjax = Core.MyAjax;",
	"export const JsonString = Core.JsonString;",
	"export const effectWorker = Core.effectWorker;",
	"export const loadEffects = Core.loadEffects;",
	"export const loadUA = Core.loadUA;",
	"export const deviceInfo = Core.deviceInfo;",
	"export const isTouch = Core.isTouch;",
	"export const isMobile = Core.isMobile;",
	"export const isIPad = Core.isIPad;",
	"export function addLang(code, dict) {",
	"\tCore.addLang(code, dict);",
	"\treturn dict;",
	"}",
	"export const loadLang = Core.loadLang;",
	"export const langs = Core.langs;",
	""
].join("\n");

function build() {
	const source = fs.readFileSync(sourceFile, "utf8");
	if (source.indexOf(GENERATED_MARK) >= 0) {
		throw new Error("源码里出现了生成标记：请确认没有把 shearphoto.esm.js 的内容写回 shearphoto.js");
	}
	/*锚点必须唯一：源码结构变了就让构建直接失败，避免生成一个“看起来对”的残件*/
	const mounts = source.split(MOUNT_LINE).length - 1;
	if (mounts !== 1) throw new Error("尾部挂载 " + MOUNT_LINE + " 应出现 1 次，实际 " + mounts + " 次");
	const heads = source.split(IIFE_HEAD).length - 1;
	if (heads !== 1) throw new Error("IIFE 头 " + IIFE_HEAD + " 应出现 1 次，实际 " + heads + " 次");
	const baseStarts = source.split(ESM_BASE_START).length - 1;
	const baseEnds = source.split(ESM_BASE_END).length - 1;
	if (baseStarts !== 1 || baseEnds !== 1) {
		throw new Error("核心基准地址标记应各出现 1 次，实际 " + baseStarts + " / " + baseEnds + " 次");
	}
	if (source.lastIndexOf(IIFE_TAIL) !== source.trimEnd().length - IIFE_TAIL.length) {
		throw new Error("IIFE 尾 " + IIFE_TAIL + " 不在文件末尾，源码结构可能已变");
	}

	let code = source.replace(MOUNT_LINE + "\n", "");
	code = code.replace(ESM_BASE_RE, ESM_BASE_CODE);
	code = code.replace(/\bwindow\.shearphoto\b(?![\w$])/g, "shearphoto");
	code = code.replace(IIFE_HEAD, "const __shearphotocore = " + IIFE_HEAD);
	/*IIFE 返回核心构造器，模块末尾统一导出，浏览器全局挂载在 ESM 里不再发生*/
	code = code.slice(0, code.lastIndexOf(IIFE_TAIL)) + "\treturn shearphoto;\n" + code.slice(code.lastIndexOf(IIFE_TAIL));
	/*自动生成标记插在版权注释之后，保持版权与联系方式仍然醒目*/
	const licenseEnd = code.indexOf(" */\n");
	if (licenseEnd < 0) throw new Error("未找到文件头版权注释");
	const insertAt = licenseEnd + " */\n".length;
	code = code.slice(0, insertAt) + GENERATED_MARK + "\n" + code.slice(insertAt);
	code = code + EXPORT_BLOCK;
	return code;
}

/*生成或校验 ESM 产物：返回 { output, targetFile, changed }，供 CLI 与静态产物构建复用*/
export function buildEsm(options = {}) {
	const checkOnly = options.checkOnly === true;
	const output = build();
	const current = fs.existsSync(targetFile) ? fs.readFileSync(targetFile, "utf8") : "";
	const changed = current !== output;
	if (!checkOnly && changed) fs.writeFileSync(targetFile, output);
	return { output: output, targetFile: targetFile, changed: changed };
}

const isDirectRun = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isDirectRun) {
	const checkOnly = process.argv.indexOf("--check") >= 0;
	const result = buildEsm({ checkOnly: checkOnly });
	if (checkOnly) {
		if (result.changed) {
			console.error("[build-esm] shearphoto.esm.js 与源码不同步：执行 npm run build:esm 重新生成");
			process.exit(1);
		}
		console.log("[build-esm] ESM 产物同步：" + result.output.length + " 字节");
		process.exit(0);
	}
	if (result.changed) console.log("[build-esm] 已生成 shearphoto.esm.js：" + result.output.length + " 字节");
	else console.log("[build-esm] ESM 产物已是最新：" + result.output.length + " 字节");
}
