/**
 * tools/ 共用的小工具：平台常量与目录 / 端口探测，避免各启动脚本各写一份。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

export const isWin = process.platform === "win32";
export const platformKey = process.platform + "-" + process.arch;
/*Windows 的 Program Files 可能在别的盘，统一从环境变量取根目录，不写死 C:\Program Files*/
export const winProgramRoots = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.ProgramW6432].filter(Boolean);

/*列出目录下的子目录名；目录不存在或无权限时返回空数组*/
export function listDirs(dir) {
	try {
		return fs.readdirSync(dir, { withFileTypes: true })
			.filter(function (item) {
				return item.isDirectory();
			})
			.map(function (item) {
				return item.name;
			});
	} catch {
		return [];
	}
}

/*路径是否是普通文件（目录不能当可执行文件）*/
export function isFile(target) {
	try {
		return fs.statSync(target).isFile();
	} catch {
		return false;
	}
}

/*返回第一个存在的路径，没有就返回空字符串*/
export function firstExisting(paths) {
	for (const item of paths) {
		if (item && fs.existsSync(item)) return item;
	}
	return "";
}

/*命令能否直接执行（用于判断 PATH 里是否装了该工具）*/
export function canRun(cmd, args) {
	try {
		execFileSync(cmd, args, { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

export function sleep(ms) {
	return new Promise(function (resolve) {
		setTimeout(resolve, ms);
	});
}

/*环境变量名在 Windows 上不区分大小写（Path / PATH 都可能出现），始终复用已有的那个键*/
export function envPathKey(env) {
	return Object.keys(env).find(function (name) {
		return name.toLowerCase() === "path";
	}) || "PATH";
}

/*把目录加到 PATH 最前面；env 里还没 PATH 时沿用当前进程的 PATH（键名跟着当前进程，避免 Windows 出现 Path / PATH 两个键）*/
export function prependEnvPath(env, dir) {
	let key = envPathKey(env);
	let current = env[key];
	if (current === undefined) {
		key = envPathKey(process.env);
		current = process.env[key] || "";
	}
	env[key] = current ? dir + path.delimiter + current : dir;
	return key;
}

/*在 PATH 里按文件名找可执行文件，找不到返回空字符串*/
export function findInPath(env, name) {
	for (const dir of (env[envPathKey(env)] || "").split(path.delimiter)) {
		const clean = dir.replace(/^"|"$/g, "");
		if (!clean) continue;
		const candidate = path.join(clean, name);
		if (isFile(candidate)) return candidate;
	}
	return "";
}

/*确保文件具备可执行权限（仅 POSIX）：ZIP 下载、从 Windows 拷贝到 Linux/macOS 时常常会丢掉 x 位*/
export function ensureExecutable(file) {
	if (isWin) return true;
	try {
		fs.accessSync(file, fs.constants.X_OK);
		return true;
	} catch {
		try {
			fs.chmodSync(file, 0o755);
			return true;
		} catch {
			return false;
		}
	}
}

/*端口是否可连接*/
export function portOpen(port) {
	return new Promise(function (resolve) {
		const socket = net.createConnection({ host: "127.0.0.1", port: port });
		socket.setTimeout(500);
		socket.once("connect", function () {
			socket.destroy();
			resolve(true);
		});
		socket.once("timeout", function () {
			socket.destroy();
			resolve(false);
		});
		socket.once("error", function () {
			resolve(false);
		});
	});
}
