#!/usr/bin/env node
/**
 * 构建 shearphoto-gif.js：把 tools/vendor 下的 modern-gif / modern-palette 源码打成单文件 ES2017 IIFE。
 *
 * 源码版本：modern-gif 2.1.0 + modern-palette 2.0.0（均为 MIT，LICENSE 在各自目录）。
 * 与原版的差异（输出 GIF 字节保持一致）：
 *   - LZW 解码 / 隔行重排改用 TypedArray，去掉末尾无意义的补零循环；
 *   - LZW 编码码表改用固定 Int32Array，只回写本次插入的键；
 *   - 调色板采样、最近色查找补不透明像素快路径，平方改乘法；
 *   - Writer 去掉逐字节的数组 / split 临时对象。
 *
 * 产物不写任何 window / self 变量，API 只通过一次 shearphoto:gif 事件交接。
 *
 * 刻意不压缩（minify: false）：产物要能直接阅读和排查（编解码 + 页面侧引擎都在里面），
 * 用体积换可审计性；gzip 后约 22 KB，只在真正用到 GIF 时加载。
 * 用法：node tools/build-gif-lib.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import * as acorn from "acorn";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(root, "tools/vendor/gif-entry.ts");
const palette = path.join(root, "tools/vendor/modern-palette/index.ts");
const outfile = path.join(root, "shearphoto_common/core/shearphoto-plugin/shearphoto-gif.js");
/*主线程兜底与 Worker 各自独立的 GIF 库文件，内容保持一致，避免跨线程互载*/
const workerOutfile = path.join(root, "shearphoto_common/core/shearphoto-plugin/shearphoto-gif-worker.js");

const result = await esbuild.build({
	entryPoints: [entry],
	bundle: true,
	format: "iife",
	target: "es2017",
	/*保留源码格式与变量名，产物可直接阅读；不压成一行*/
	minify: false,
	legalComments: "none",
	alias: { "modern-palette": palette },
	outfile,
	logLevel: "silent"
});

if (result.errors.length) throw new Error("GIF 库构建失败：" + result.errors[0].text);

const code = fs.readFileSync(outfile, "utf8");
acorn.parse(code, { ecmaVersion: 2017, sourceType: "script" });
if (/G\.shearphoto|modernGif\s*=/.test(code)) throw new Error("GIF 库不能写全局命名空间");
if (!code.includes("shearphoto:gif")) throw new Error("GIF 库缺少事件交接");
fs.writeFileSync(workerOutfile, code);
console.log("[gif-lib] 已生成 " + path.relative(root, outfile) + " / " + path.relative(root, workerOutfile) + "：" + Buffer.byteLength(code) + " 字节");
