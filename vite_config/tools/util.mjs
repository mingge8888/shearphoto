/**
 * vite_config/tools/ 共用的小工具：平台常量与目录 / 端口探测，避免各启动脚本各写一份。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

export const isWin = process.platform === "win32";
export const platformKey = process.platform + "-" + process.arch;
/*Windows 的 Program Files 可能在别的盘，统一从环境变量取根目录，不写死 C:\Program Files*/
export const winProgramRoots = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.ProgramW6432].filter(Boolean);

/*类型判断工具：vite_config/tools/ 共用同一套语义（isObject 排除数组）*/
export function isString(value) {
	return typeof value === "string";
}

export function isFunction(value) {
	return typeof value === "function";
}

export const isArray = Array.isArray;

export function isObject(value) {
	return value !== null && typeof value === "object" && !isArray(value);
}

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
function envPathKey(env) {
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

/*虚拟 / 隧道网卡名：VPN、容器、虚拟机网桥的地址不打印成 Network 行*/
export const VIRTUAL_INTERFACE_RE = /(vmware|virtual|vbox|docker|wsl|vethernet|hyper-v|tailscale|zerotier|veth|br-|utun|tun\d|tap|bridge|vmenet|awdl|llw)/i;

/*列出非回环、非 169.254 链路本地的 IPv4 网卡地址；虚拟网卡与保留段筛选留给调用方*/
export function listIPv4Interfaces() {
	const result = [];
	const interfaces = os.networkInterfaces();
	for (const [name, items] of Object.entries(interfaces)) {
		for (const item of items || []) {
			if ((item.family !== "IPv4" && item.family !== 4) || item.internal) continue;
			if (item.address.indexOf("169.254.") === 0) continue;
			result.push({ name: name, address: item.address });
		}
	}
	return result;
}

/*端口是否可连接：默认本机 127.0.0.1，可按调用方 host 探测其它监听地址*/
export function portOpen(port, host = "127.0.0.1") {
	return new Promise(function (resolve) {
		const socket = net.createConnection({ host: host, port: port });
		let settled = false;
		const finish = function (open) {
			if (settled) return;
			settled = true;
			socket.destroy();
			resolve(open);
		};
		socket.setTimeout(500);
		socket.once("connect", function () { finish(true); });
		socket.once("timeout", function () { finish(false); });
		socket.once("error", function () { finish(false); });
	});
}

/*进程是否存活：仅探测当前用户可见的进程，权限不足按不存在处理*/
export function isProcessAlive(pid) {
	const target = Number(pid);
	if (!(target > 0)) return false;
	try {
		process.kill(target, 0);
		return true;
	} catch {
		return false;
	}
}

/*macOS / Linux 下 T 表示被挂起，Z 表示僵尸进程；Windows 不适用*/
export function processState(pid) {
	if (isWin) return "";
	try {
		return execFileSync("ps", ["-o", "stat=", "-p", String(pid)], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		}).trim().split(/\s+/)[0] || "";
	} catch {
		return "";
	}
}

function childPids(pid) {
	try {
		const out = execFileSync("pgrep", ["-P", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
		return out ? out.split(/\s+/).map(Number) : [];
	} catch {
		return [];
	}
}

function killPosixTree(pid, signal) {
	for (const child of childPids(pid)) {
		if (child > 0 && child !== process.pid) killPosixTree(child, signal);
	}
	try {
		process.kill(pid, signal);
	} catch {
		return;
	}
}

/*共用结束进程树入口：Windows 走 taskkill /T；POSIX 优先结束整个进程组，组不存在时递归结束子进程*/
export function killProcessTree(pid, signal = "SIGTERM") {
	const target = Number(pid);
	if (!(target > 0) || target === process.pid) return;
	if (isWin) {
		try {
			execFileSync("taskkill", ["/PID", String(target), "/T", "/F"], { stdio: "ignore" });
		} catch {
			return;
		}
		return;
	}
	try {
		process.kill(-target, signal);
	} catch {
		killPosixTree(target, signal);
	}
}
