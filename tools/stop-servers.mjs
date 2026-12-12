/**
 * 停止本项目启动的所有 web 服务：前端 dev / preview 与后端接口端口取自 SETTINGS；8080 与 8765 只用于清理旧版本进程。
 * 运行：npm run stop
 *
 * 直接按端口结束监听进程，不依赖 ps 判断进程归属。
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

function stop() {
	clearViteLocks();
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
			try {
				if (isWin) {
					execFileSync("taskkill", ["/PID", String(n), "/T", "/F"], { stdio: "ignore" });
				} else {
					process.kill(n, "SIGTERM");
				}
			} catch {}
		}
	}
	if (!killed.size) {
		console.log("[stop] 没有需要停止的 web 服务");
		return;
	}
	setTimeout(function () {
		for (const pid of killed) {
			try {
				process.kill(pid, "SIGKILL");
			} catch {}
		}
		const left = ports.filter(function (port) {
			return pidsOnPort(port).length > 0;
		});
		console.log(left.length ? "[stop] 仍被占用：" + left.join(", ") : "[stop] " + ports.join(" / ") + " 已释放");
	}, 500);
}

stop();
