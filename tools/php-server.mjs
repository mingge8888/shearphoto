#!/usr/bin/env node
/**
 * 跨平台启动演示用 PHP 内置服务器。
 *
 * 用法：npm run php -- [端口]      默认 8765
 * 平台配置自动选择：Windows -> php-dev/php.win.ini，macOS / Linux -> php-dev/php.ini。
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { findPhp, phpIniPath, phpServerArgs, projectRoot } from "./php-runtime.mjs";

const portArg = Number(process.argv[2]);
const port = Number.isInteger(portArg) && portArg > 0 && portArg < 65536 ? portArg : 8765;
const bin = findPhp();
const ini = phpIniPath();

const child = spawn(bin, phpServerArgs(bin, port), {
	cwd: projectRoot,
	stdio: "inherit"
});

console.log("[php] " + path.basename(ini) + " -> http://127.0.0.1:" + port + "（" + bin + "）");

child.once("error", function (err) {
	console.error("[php] 启动失败（" + bin + "）：" + err.message);
	process.exit(1);
});

child.once("exit", function (code) {
	process.exit(code === null ? 0 : code);
});

/*Ctrl+C 时结束子进程，避免 8765 端口残留*/
let stopping = false;
function stop(signal) {
	if (stopping) return;
	stopping = true;
	try {
		child.kill(signal);
	} catch { }
}
process.on("SIGINT", function () {
	stop("SIGINT");
});
process.on("SIGTERM", function () {
	stop("SIGTERM");
});
