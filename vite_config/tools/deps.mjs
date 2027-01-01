/**
 * 依赖自检与 npm 调用解析：vite_config/tools/ 下所有入口共用。
 * 首次运行（没有 node_modules）自动执行 npm ci，用户不需要先手动安装。
 *
 * 安装只走 npm ci，不要改成 npm install：npm 11 重算 lock 时会裁掉 29 条跨平台可选依赖
 * （@rolldown / lightningcss 的 Windows、Linux、macOS 原生绑定等），
 * 之后执行 npm ci 或换机器重装会因缺少原生绑定导致 Vite 启动失败。
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { resolveDemoTarget, projectRoot as root } from "./settings.mjs";
import { isFunction, isObject, isWin } from "./util.mjs";

/*
 * npm 的调用方式：
 * - Windows：优先用当前 node 直接执行 npm-cli.js，不经过 cmd.exe。
 *   既避开「带引号的 npm.cmd 被 cmd 当相对路径解析」的问题，也没有 shell + args 的 DEP0190 告警；
 *   找不到 npm-cli.js 时退回 PATH 里的 npm.cmd，此时必须经 shell 启动（Node 18.20.2+ 限制）。
 * - macOS / Linux：直接执行 PATH 里的 npm，不需要 shell。
 * 返回 { command, args, shell }，调用方把额外参数接在 args 后面。
 */
export function npmInvocation(options) {
	const opts = options || {};
	const win = opts.win === undefined ? isWin : opts.win;
	if (!win) return { command: "npm", args: [], shell: false };
	const env = opts.env || process.env;
	const exists = opts.exists || fs.existsSync;
	const winPath = path.win32;
	/*优先当前 npm 进程自己的入口（npm run 里 npm_execpath 有值），其次按 node 安装目录推导*/
	const candidates = [
		env.npm_execpath,
		winPath.join(winPath.dirname(opts.execPath || process.execPath), "node_modules", "npm", "bin", "npm-cli.js")
	];
	for (const cli of candidates) {
		if (!cli || !/\.js$/i.test(cli)) continue;
		try {
			if (exists(cli)) return { command: opts.execPath || process.execPath, args: [cli], shell: false };
		} catch {
			/*路径非法时换下一个候选*/
		}
	}
	return { command: "npm.cmd", args: [], shell: true };
}

function readJson(file) {
	return JSON.parse(fs.readFileSync(file, "utf8"));
}

/*前端跑起来必需的依赖直接从根目录与当前 profileTarget 对应的前端 package.json 取，不另外维护清单；同一进程只读一次 package.json*/
let cachedRequired = null;
export function requiredPackages() {
	if (cachedRequired) return cachedRequired;
	const rootPackage = readJson(path.join(root, "package.json"));
	const frontendPackage = readJson(resolveDemoTarget().packageJson);
	cachedRequired = Array.from(new Set(
		Object.keys(frontendPackage.dependencies || {})
			.concat(
				Object.keys(frontendPackage.devDependencies || {}),
				Object.keys(rootPackage.dependencies || {}),
				Object.keys(rootPackage.devDependencies || {})
			)
	));
	return cachedRequired;
}

export function missingPackages() {
	return requiredPackages().filter(function (name) {
		return !fs.existsSync(path.join(root, "node_modules", name, "package.json"));
	});
}

/*执行 npm 子进程并等待退出；调用方按需覆盖 stdio/env 与失败提示*/
export function runNpmCommand(args, options = {}) {
	if (!isObject(options)) throw new TypeError("runNpmCommand options 必须是对象");
	const npm = npmInvocation();
	return new Promise(function (resolve, reject) {
		const child = spawn(npm.command, npm.args.concat(args), {
			cwd: root,
			stdio: options.stdio === undefined ? ["ignore", "inherit", "inherit"] : options.stdio,
			env: options.env === undefined ? process.env : options.env,
			shell: npm.shell
		});
		child.once("error", reject);
		child.once("exit", function (code, signal) {
			if (signal) reject(new Error("命令被信号中断（" + signal + "）"));
			else if (code !== 0) {
				reject(new Error(isFunction(options.failureMessage) ? options.failureMessage(args, code) : "命令退出码 " + code));
			} else resolve();
		});
	});
}

/*执行 npm ci 并等它结束；npm 的输出直接透传到当前终端，安装进度可见*/
function runNpmInstall() {
	/*npm ci 一律非交互执行：不需要用户按任何键确认*/
	return runNpmCommand(["ci"], {
		stdio: ["ignore", "inherit", "inherit"],
		env: { ...process.env, CI: "1" }
	});
}

/*依赖没装就自动 npm ci（不询问用户）；装完再核对一次，避免 npm 静默失败。返回是否可用*/
export async function ensureDependencies() {
	const missing = missingPackages();
	if (!missing.length) return true;
	console.log("[setup] 检测到项目依赖未安装（缺少 " + missing.join("、") + "），自动执行 npm ci …");
	try {
		await runNpmInstall();
	} catch (error) {
		const reason = error && error.message ? "（" + error.message + "）" : "";
		console.error("[setup] npm ci 执行失败" + reason + "：请检查网络后重试，或在仓库根目录手动执行 npm ci。");
		return false;
	}
	const still = missingPackages();
	if (still.length) {
		console.error("[setup] 依赖安装后仍缺少 " + still.join("、") + "，请手动执行 npm ci。");
		return false;
	}
	return true;
}
