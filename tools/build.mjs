/**
 * 生产构建编排：先构建 GIF 库与 npm 包，再构建演示站。
 * 演示站构建消费 npm 包产物（模拟 npm install shearphoto），所以两者必须串行：先包、后演示站。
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
	console.log("[build] 构建 GIF 库");
	await run(["run", "build:gif"]);
	console.log("[build] 构建 npm 包");
	await run(["run", "build", "-w", "shearphoto"]);
	console.log("[build] 构建演示站（消费 npm 包产物）");
	await run(["run", "build", "-w", "shearphoto-playground"]);
	console.log("[build] 全部完成");
})().catch(function (error) {
	console.error("[build] " + error.message);
	process.exit(1);
});
