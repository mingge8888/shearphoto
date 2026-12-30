/**
 * dev / preview 之前执行：清理被 Ctrl+Z 挂起或异常退出留下的 Vite 进程。
 * 只用 Vite 自己写的锁文件判断，不影响其他项目的进程。
 *
 * 用法：
 *   node scripts/predev.mjs         清理 dev 的残留进程
 *   node scripts/predev.mjs preview 结束已有 preview，保证可以重新启动
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isProcessAlive, isString, killProcessTree, processState } from "../../../tools/util.mjs";
import { viteLockDirs } from "../../../tools/settings.mjs";

const mode = process.argv[2] === "preview" ? "preview" : "dev";
const tag = mode === "preview" ? "[prepreview]" : "[predev]";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

for (const lockDir of viteLockDirs) {
	let files = [];
	try {
		files = fs.readdirSync(lockDir).filter(function (file) {
			return file.endsWith(".json");
		});
	} catch {
		/*锁目录不存在或无权限时按空列表继续*/
		files = [];
	}

	for (const file of files) {
		const lockFile = path.join(lockDir, file);
		let record;
		try {
			record = JSON.parse(fs.readFileSync(lockFile, "utf8"));
		} catch {
			continue;
		}
		if (!isString(record.root) || !record.pid) continue;
		const sameRoot = process.platform === "win32"
			? record.root.toLowerCase() === root.toLowerCase()
			: record.root === root;
		if (!sameRoot) continue;
		/*dev 和 preview 的锁互不干扰*/
		const isPreview = record.command === "preview";
		if (mode === "preview" ? !isPreview : isPreview) continue;
		const state = processState(record.pid);
		const stale = !isProcessAlive(record.pid) || state.startsWith("T") || state.startsWith("Z");
		/*preview 可以重复启动，直接结束旧进程；dev 只清挂起或残留进程*/
		if (mode !== "preview" && !stale) continue;
		console.log(tag + " 结束已有 " + (isPreview ? "preview" : "dev server") + "（PID " + record.pid + "）");
		killProcessTree(record.pid, "SIGKILL");
		fs.rmSync(lockFile, { force: true });
	}
}
