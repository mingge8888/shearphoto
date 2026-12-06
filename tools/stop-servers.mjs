/**
 * 停止本项目启动的所有 Vite（dev / preview）和 PHP 开发服务器。
 * 运行：npm run stop
 *
 * 只处理三个端口和 Vite 锁文件，不影响其他项目：
 *   5173  dev
 *   4173  preview
 *   8765  PHP
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ports = [5173, 4173, 8765];
const isWin = process.platform === "win32";
const targets = new Map();

function run(cmd, args) {
	try {
		return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
	} catch {
		return "";
	}
}

function isAlive(pid) {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

function commandOf(pid) {
	if (isWin) {
		return run("powershell", [
			"-NoProfile",
			"-Command",
			"(Get-CimInstance Win32_Process -Filter \"ProcessId=" + pid + "\").CommandLine"
		]);
	}
	return run("ps", ["-p", String(pid), "-o", "command="]);
}

function add(pid, reason) {
	const n = Number(pid);
	if (!n || n <= 0 || n === process.pid || targets.has(n)) return;
	targets.set(n, reason);
}

/*从 Vite 锁文件里找出本项目 dev / preview 的进程*/
function scanLocks() {
	const dirs = [
		path.join(root, "apps/playground/node_modules/.vite/lock"),
		path.join(root, "node_modules/.vite/lock")
	];
	for (const dir of dirs) {
		if (!fs.existsSync(dir)) continue;
		for (const name of fs.readdirSync(dir)) {
			if (!name.endsWith(".json")) continue;
			const file = path.join(dir, name);
			let record;
			try {
				record = JSON.parse(fs.readFileSync(file, "utf8"));
			} catch {
				continue;
			}
			const sameRoot = typeof record.root === "string" && (
				isWin
					? record.root.toLowerCase() === root.toLowerCase()
					: record.root === root
			);
			if (!sameRoot) continue;
			if (record.pid) add(record.pid, "vite " + (record.command || "server"));
			fs.rmSync(file, { force: true });
		}
	}
}

/*从端口反查进程，避免锁文件丢失时漏掉服务*/
function scanPorts() {
	for (const port of ports) {
		let pids = [];
		if (isWin) {
			const out = run("netstat", ["-ano", "-p", "tcp"]);
			pids = out
				.split(/\r?\n/)
				.filter(function (line) {
					return line.includes(":" + port) && /LISTENING/i.test(line);
				})
				.map(function (line) {
					return line.trim().split(/\s+/).pop();
				});
		} else {
			const out = run("lsof", ["-nP", "-iTCP:" + port, "-sTCP:LISTEN", "-t"]);
			pids = out ? out.split(/\s+/) : [];
		}
		for (const pid of pids) {
			if (!pid || pid === "0") continue;
			const command = commandOf(pid);
			if (!command) continue;
			const normalized = command.replace(/\\/g, "/").toLowerCase();
			const projectRoot = root.replace(/\\/g, "/").toLowerCase();
			if (!normalized.includes(projectRoot)) continue;
			const looksLikeServer = port === 8765
				? /php(\.exe)?/i.test(command)
				: /\bvite\b/i.test(command);
			if (looksLikeServer) add(pid, "port " + port);
		}
	}
}

/*收集进程树，先结束子进程*/
function processTree(pid, table) {
	const result = [];
	(function walk(current) {
		const children = table.get(current) || [];
		for (const child of children) walk(child);
		result.push(current);
	})(pid);
	return result;
}

function childrenTable() {
	const table = new Map();
	if (isWin) return table;
	const out = run("ps", ["-axo", "pid=,ppid="]);
	for (const line of out.split(/\r?\n/)) {
		const parts = line.trim().split(/\s+/);
		if (parts.length !== 2) continue;
		const pid = Number(parts[0]);
		const ppid = Number(parts[1]);
		if (!table.has(ppid)) table.set(ppid, []);
		table.get(ppid).push(pid);
	}
	return table;
}

function stop() {
	scanLocks();
	scanPorts();
	if (!targets.size) {
		console.log("[stop] 没有需要停止的 Vite / PHP 服务");
		return;
	}

	const table = childrenTable();
	for (const [pid, reason] of targets) {
		if (!isAlive(pid)) {
			console.log("[stop] 跳过已退出的进程 " + pid + "（" + reason + "）");
			continue;
		}
		console.log("[stop] 停止 " + reason + "（PID " + pid + "）");
		if (isWin) {
			run("taskkill", ["/PID", String(pid), "/T", "/F"]);
			continue;
		}
		const tree = processTree(pid, table);
		for (const child of tree) {
			try {
				process.kill(child, "SIGTERM");
			} catch {}
		}
	}
	if (isWin) return;

	/*给进程一点退出时间，仍未退出的强制结束*/
	setTimeout(function () {
		for (const pid of targets.keys()) {
			if (!isAlive(pid)) continue;
			for (const child of processTree(pid, table)) {
				try {
					process.kill(child, "SIGKILL");
				} catch {}
			}
		}
		const left = ports.filter(function (port) {
			const out = run("lsof", ["-nP", "-iTCP:" + port, "-sTCP:LISTEN", "-t"]);
			return out !== "";
		});
		console.log(left.length ? "[stop] 仍被占用：" + left.join(", ") : "[stop] 5173 / 4173 / 8765 已释放");
	}, 500);
}

stop();
