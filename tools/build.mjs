/**
 * 生产构建编排：先同步一次核心代码，再并行构建 npm 包和演示站。
 * 运行：npm run build
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function run(args) {
	return new Promise(function (resolve, reject) {
		const child = spawn(npm, args, {
			cwd: root,
			stdio: "inherit",
			shell: process.platform === "win32"
		});
		child.once("error", reject);
		child.once("exit", function (code) {
			if (code === 0) return resolve();
			reject(new Error("命令失败（" + args.join(" ") + "），退出码 " + code));
		});
	});
}

(async function () {
	console.log("[build] 同步核心代码");
	await run(["run", "sync"]);
	console.log("[build] 并行构建 npm 包和演示站");
	await Promise.all([
		run(["run", "build:only", "-w", "shearphoto-vue"]),
		run(["run", "build", "-w", "shearphoto-playground"])
	]);
	console.log("[build] 全部完成");
})().catch(function (error) {
	console.error("[build] " + error.message);
	process.exit(1);
});
