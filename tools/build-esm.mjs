#!/usr/bin/env node
/**
 * ESM 产物生成：从 shearphoto_common/core/ShearPhoto.js 生成同目录的 ShearPhoto.esm.js。
 *
 * 变换只有三处（其余逐字节保留，保证浏览器与模块两条入口跑同一份实现）：
 *   1. 尾部挂载 window.ShearPhoto = ShearPhoto 改为 IIFE 返回，模块末尾 export default；
 *   2. 内部的 window.ShearPhoto.X 引用同步改为 ShearPhoto.X（不改名、不改逻辑）；
 *   3. 文件头插入“自动生成”标记，避免把产物当源码手改。
 *
 * 用法：
 *   node tools/build-esm.mjs          重新生成 ShearPhoto.esm.js
 *   node tools/build-esm.mjs --check  只校验产物是否与源码同步（verify 用）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceFile = path.join(root, "shearphoto_common/core/ShearPhoto.js");
const targetFile = path.join(root, "shearphoto_common/core/ShearPhoto.esm.js");
const checkOnly = process.argv.indexOf("--check") >= 0;

const GENERATED_MARK = "/* 本文件由 tools/build-esm.mjs 从 ShearPhoto.js 自动生成，请勿手改；改源码后执行 npm run build:esm 重新生成。*/";
const MOUNT_LINE = "window.ShearPhoto = ShearPhoto;";
const IIFE_HEAD = "(function(window) {";
const IIFE_TAIL = "})(window);";
const EXPORT_BLOCK = [
	"",
	"/* ESM 导出：默认导出核心构造器；具名导出与原薄封装保持一致 */",
	"const Core = __ShearPhotoCore;",
	"export default Core;",
	"export const Camera = Core.Camera;",
	"export const MoveDiv = Core.MoveDiv;",
	"export const MyAjax = Core.MyAjax;",
	"export const JsonString = Core.JsonString;",
	"export const effectWorker = Core.effectWorker;",
	"export const loadEffects = Core.loadEffects;",
	""
].join("\n");

function build() {
	const source = fs.readFileSync(sourceFile, "utf8");
	if (source.indexOf(GENERATED_MARK) >= 0) {
		throw new Error("源码里出现了生成标记：请确认没有把 ShearPhoto.esm.js 的内容写回 ShearPhoto.js");
	}
	/*锚点必须唯一：源码结构变了就让构建直接失败，避免生成一个“看起来对”的残件*/
	const mounts = source.split(MOUNT_LINE).length - 1;
	if (mounts !== 1) throw new Error("尾部挂载 " + MOUNT_LINE + " 应出现 1 次，实际 " + mounts + " 次");
	const heads = source.split(IIFE_HEAD).length - 1;
	if (heads !== 1) throw new Error("IIFE 头 " + IIFE_HEAD + " 应出现 1 次，实际 " + heads + " 次");
	if (source.lastIndexOf(IIFE_TAIL) !== source.trimEnd().length - IIFE_TAIL.length) {
		throw new Error("IIFE 尾 " + IIFE_TAIL + " 不在文件末尾，源码结构可能已变");
	}

	let code = source.replace(MOUNT_LINE + "\n", "");
	code = code.replace(/\bwindow\.ShearPhoto\b(?![\w$])/g, "ShearPhoto");
	code = code.replace(IIFE_HEAD, "const __ShearPhotoCore = " + IIFE_HEAD);
	/*IIFE 返回核心构造器，模块末尾统一导出，浏览器全局挂载在 ESM 里不再发生*/
	code = code.slice(0, code.lastIndexOf(IIFE_TAIL)) + "\treturn ShearPhoto;\n" + code.slice(code.lastIndexOf(IIFE_TAIL));
	/*自动生成标记插在版权注释之后，保持版权与联系方式仍然醒目*/
	const licenseEnd = code.indexOf(" */\n");
	if (licenseEnd < 0) throw new Error("未找到文件头版权注释");
	const insertAt = licenseEnd + " */\n".length;
	code = code.slice(0, insertAt) + GENERATED_MARK + "\n" + code.slice(insertAt);
	code = code + EXPORT_BLOCK;
	return code;
}

const output = build();
if (checkOnly) {
	const current = fs.existsSync(targetFile) ? fs.readFileSync(targetFile, "utf8") : "";
	if (current !== output) {
		console.error("[build-esm] ShearPhoto.esm.js 与源码不同步：执行 npm run build:esm 重新生成");
		process.exit(1);
	}
	console.log("[build-esm] ESM 产物同步：" + output.length + " 字节");
	process.exit(0);
}
fs.writeFileSync(targetFile, output);
console.log("[build-esm] 已生成 ShearPhoto.esm.js：" + output.length + " 字节");
