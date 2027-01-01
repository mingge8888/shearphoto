/**
 * dev / preview 之前执行：清理被 Ctrl+Z 挂起或异常退出留下的 Vite 进程。
 * 只用 Vite 自己写的锁文件判断，不影响其他项目的进程。
 *
 * 用法：
 *   node vite_config/tools/predev.mjs [项目名]            清理 dev 的残留进程
 *   node vite_config/tools/predev.mjs preview [项目名]    结束已有 preview，保证可以重新启动
 */
import fs from "node:fs";
import path from "node:path";
import { isObject, isProcessAlive, isString, killProcessTree, processState } from "./util.mjs";
import { SETTINGS, resolveDemoByDir, resolveDemoTarget, viteLockDirs } from "./settings.mjs";

/*用法：predev.mjs [preview] [profileConf 项目名]；直接 npm -w 启动时按运行目录识别演示项目*/
const args = process.argv.slice(2);
const previewMode = args.indexOf("preview") !== -1;
const tag = previewMode ? "[prepreview]" : "[predev]";
const requestedDemo = args.filter(function(arg) {
	return Object.prototype.hasOwnProperty.call(SETTINGS.profileConf, arg);
})[0];
/*只清理目标演示项目的 Vite 锁，不影响其他目录；按当前目录匹配项目时共用 settings 的嵌套目录识别*/
const cwdDemo = resolveDemoByDir(process.cwd());
const root = resolveDemoTarget(requestedDemo || (cwdDemo ? cwdDemo.name : undefined)).frontendRoot;

for (const lockDir of viteLockDirs) {
	let files = [];
	try {
		files = fs.readdirSync(lockDir).filter(function (file) {
			return file.endsWith(".json");
		});
	} catch {
		/*锁目录不存在或无权限时保持空列表*/
	}

	for (const file of files) {
		const lockFile = path.join(lockDir, file);
		let record;
		try {
			record = JSON.parse(fs.readFileSync(lockFile, "utf8"));
		} catch {
			continue;
		}
		if (!isObject(record) || !isString(record.root) || !record.pid) continue;
		const sameRoot = process.platform === "win32"
			? record.root.toLowerCase() === root.toLowerCase()
			: record.root === root;
		if (!sameRoot) continue;
		/*dev 和 preview 的锁互不干扰*/
		const isPreview = record.command === "preview";
		if (isPreview !== previewMode) continue;
		/*preview 可以重复启动，直接结束旧进程；dev 只清挂起或残留进程*/
		if (!previewMode && isProcessAlive(record.pid)) {
			const state = processState(record.pid);
			if (!state.startsWith("T") && !state.startsWith("Z")) continue;
		}
		console.log(tag + " 结束已有 " + (isPreview ? "preview" : "dev server") + "（PID " + record.pid + "）");
		killProcessTree(record.pid, "SIGKILL");
		fs.rmSync(lockFile, { force: true });
	}
}
