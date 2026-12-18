#!/usr/bin/env node
/**
 * 生成 npm 包的 Worker 内联源码。
 *
 * npm 用户只写 import { shearphoto } from "shearphoto";，没有地方配置 Worker 地址，
 * 所以把 effects / gif 两个 classic 脚本压成一段字符串打进包里：
 * 适配层用 Blob URL 交给核心的 effectWorker，Worker 才能真正跑起来。
 *
 * 顺序不能换：effects 先执行（注册 shearphoto:gif 监听），gif 后执行（派发事件）。
 * 产物是生成文件，不提交；npm run build 会经 prebuild 自动重新生成。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pluginDir = path.join(root, "shearphoto_common/core/shearphoto-plugin");
const effectsFile = path.join(pluginDir, "shearphoto-effects.js");
const gifFile = path.join(pluginDir, "shearphoto-gif.js");
const outFile = path.join(root, "packages/shearphoto/src/worker-source.js");

async function minify(file) {
	const source = fs.readFileSync(file, "utf8");
	return (await transform(source, { loader: "js", minify: true, target: "es2017" })).code.trim();
}

/*两份源码互不依赖，并行压缩*/
const [effects, gif] = await Promise.all([minify(effectsFile), minify(gifFile)]);
/*分号隔开：两段都是自执行代码，避免 ASI 把边界粘成一行表达式*/
const workerSource = effects + ";\n" + gif + ";\n";
const content = "/*生成文件：node tools/build-worker-lib.mjs，勿手改*/\nexport default " + JSON.stringify(workerSource) + ";\n";

const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8") : "";
if (current === content) {
	console.log("[worker-lib] 已是最新：" + Buffer.byteLength(workerSource) + " 字节 Worker 源码");
	process.exit(0);
}
fs.writeFileSync(outFile, content);
console.log("[worker-lib] 已生成：" + Buffer.byteLength(workerSource) + " 字节 Worker 源码（effects " +
	Buffer.byteLength(effects) + " + gif " + Buffer.byteLength(gif) + "）");
