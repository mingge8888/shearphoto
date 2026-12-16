/**
 * 停止本项目启动的所有 web 服务：前端 dev / preview 与后端接口端口取自 SETTINGS；8080 与 8765 只用于清理旧版本进程。
 * 运行：npm run stop
 *
 * 先按端口结束监听进程（连同子孙进程），再清理没有监听端口、却还活着的启动器；
 * 只处理工作目录在本仓库内的进程，不依赖 ps 判断进程归属。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { SETTINGS, projectRoot as root } from "./settings.mjs";

/*本项目的端口：前端 dev / preview 与后端接口取自 SETTINGS；8080 与 8765 只用于清理旧版本进程*/
const ports = [SETTINGS.frontend.port, SETTINGS.preview.port, SETTINGS.backend.port, 8080, 8765];
const isWin = process.platform === "win32";

function pidsOnPort(port) {
	let out = "";
	try {
		if (isWin) {
			out = execFileSync("netstat", ["-ano", "-p", "tcp"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
			return out.split(/\r?\n/)
				.filter(function (line) {
					return line.includes(":" + port) && /LISTENING/i.test(line);
				})
				.map(function (line) {
					return line.trim().split(/\s+/).pop();
				})
				.filter(Boolean);
		}
		out = execFileSync("lsof", ["-nP", "-iTCP:" + port, "-sTCP:LISTEN", "-t"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
		return out.trim() ? out.trim().split(/\s+/) : [];
	} catch {
		return [];
	}
}

function clearViteLocks() {
	for (const dir of [
		path.join(root, "apps/shearphoto/node_modules/.vite/lock"),
		path.join(root, "node_modules/.vite/lock")
	]) {
		if (!fs.existsSync(dir)) continue;
		for (const name of fs.readdirSync(dir)) {
			if (name.endsWith(".json")) fs.rmSync(path.join(dir, name), { force: true });
		}
	}
}

function cwdOf(pid) {
	try {
		const out = execFileSync("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
		const line = out.split(/\r?\n/).find(function (item) {
			return item.startsWith("n");
		});
		return line ? line.slice(1) : "";
	} catch {
		return "";
	}
}

/*POSIX 下只结束工作目录在本仓库内的进程，避免误杀后端端口上的其他项目*/
function belongsToProject(pid) {
	if (isWin) return true;
	const cwd = cwdOf(pid);
	if (!cwd) return true;
	const relative = path.relative(root, cwd);
	return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

/*结束进程树：端口上的监听进程往往只是 npm / vite / cargo 的子孙，单独结束会留下父进程继续等待*/
function childPids(pid) {
	if (isWin) return [];
	try {
		const out = execFileSync("pgrep", ["-P", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
		return out.trim() ? out.trim().split(/\s+/).map(Number) : [];
	} catch {
		return [];
	}
}

function killTree(pid, signal) {
	if (isWin) {
		try {
			execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
		} catch {}
		return;
	}
	for (const child of childPids(pid)) {
		if (child > 0 && child !== process.pid) killTree(child, signal);
	}
	try {
		process.kill(pid, signal);
	} catch {}
}

/*清理没在监听端口、却还活着的启动器（Ctrl+Z 挂起、构建中途被打断留下的），连同其子进程一起结束；
  只处理工作目录确实在仓库内的进程，Windows 交给端口 + taskkill*/
function stopLaunchers() {
	if (isWin) return;
	let out = "";
	try {
		out = execFileSync("pgrep", ["-f", "node.*tools/start\\.mjs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
	} catch {
		return;
	}
	for (const value of out.trim().split(/\s+/)) {
		const pid = Number(value);
		if (!pid || pid === process.pid || pid === process.ppid) continue;
		const cwd = cwdOf(pid);
		if (!cwd) continue;
		const relative = path.relative(root, cwd);
		if (relative !== "" && (relative.startsWith("..") || path.isAbsolute(relative))) continue;
		console.log("[stop] 清理残留启动器（PID " + pid + "）");
		killTree(pid, "SIGKILL");
	}
}

function stop() {
	clearViteLocks();
	stopLaunchers();
	const killed = new Set();
	for (const port of ports) {
		for (const pid of pidsOnPort(port)) {
			const n = Number(pid);
			if (!n || n <= 0 || n === process.pid || killed.has(n)) continue;
			if (!belongsToProject(n)) {
				console.log("[stop] 跳过非本项目进程（端口 " + port + "，PID " + n + "）");
				continue;
			}
			killed.add(n);
			console.log("[stop] 停止端口 " + port + "（PID " + n + "）");
			killTree(n, "SIGTERM");
		}
	}
	if (!killed.size) {
		console.log("[stop] 没有需要停止的 web 服务");
		return;
	}
	setTimeout(function () {
		for (const pid of killed) killTree(pid, "SIGKILL");
		const left = ports.filter(function (port) {
			return pidsOnPort(port).length > 0;
		});
		console.log(left.length ? "[stop] 仍被占用：" + left.join(", ") : "[stop] " + ports.join(" / ") + " 已释放");
	}, 500);
}

stop();
