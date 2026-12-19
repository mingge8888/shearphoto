/**
 * 停止本项目启动的所有 web 服务：前端 dev / preview（Vite）、各后端，以及它们实际监听的端口和残留进程。
 * 运行：npm run stop
 *
 * 每次启动（start.mjs）和 npm run stop 都会调用这里：
 *   1. 枚举所有 TCP 监听端口：SETTINGS 里的前端 / 预览 / 后端端口只要被占用就结束占用进程；
 *      项目进程（Vite / 各后端）监听的其它端口（例如 --port 临时端口、后端改过配置端口）同样一并处理；
 *   2. 清理本项目的残留进程（启动器、Vite、后端子孙，含进程挂起 / 终端关闭后的孤儿）；
 *   3. 等待所有相关端口真正释放，确保下一次启动不会撞端口。
 * 不处理编辑器等无关进程（跳过当前进程及其祖先进程）。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { SETTINGS, mainPath, projectRoot as root, resolveBackend } from "./settings.mjs";

/*类型判断工具*/
const isArray = Array.isArray;

/*固定端口：前端 dev / preview 与所有后端端口（全局 backend.port + backendLang 各后端覆盖/默认值）*/
const backendPorts = new Set([SETTINGS.backend.port].concat(Object.keys(SETTINGS.backendLang).map(function(name) {
	return resolveBackend(name).port;
})));
const basePorts = Array.from(new Set([SETTINGS.frontend.port, SETTINGS.preview.port].concat(Array.from(backendPorts))));
const isWin = process.platform === "win32";
const rootLower = root.toLowerCase();
/*项目内可执行 / 脚本路径的目录前缀：命令行里出现这些路径才算项目进程，避免误杀打开本目录的编辑器插件*/
const projectDirs = ["runtime", "tools", "node_modules", "apps", "packages", "shearphoto_common"];

function sleepSync(ms) {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/* ── 端口监听枚举 ───────────────────────────────────────────────────────── */

/*Windows 所有 TCP 监听端口（IPv4 + IPv6）：netstat -ano 每行末尾是 PID，本地地址最后一节是端口*/
function windowsListeners() {
	let out = "";
	try {
		out = execFileSync("netstat", ["-ano"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
	} catch {
		return [];
	}
	const result = [];
	for (const line of out.split(/\r?\n/)) {
		const columns = line.trim().split(/\s+/);
		/*TCP  0.0.0.0:9527  0.0.0.0:0  LISTENING  PID（IPv6 本地地址形如 [::]:9527）*/
		if (columns.length < 5 || !/^TCP$/i.test(columns[0]) || !/LISTENING/i.test(columns[3] || "")) continue;
		const local = columns[1] || "";
		const port = Number(local.slice(local.lastIndexOf(":") + 1));
		const pid = Number(columns[columns.length - 1]);
		if (port > 0 && pid > 0) result.push({ port: port, pid: pid });
	}
	return result;
}

/*POSIX 所有 TCP 监听端口：lsof -Fpn 输出 p<PID> / n<地址:端口> 两类行*/
function posixListeners() {
	let out = "";
	try {
		out = execFileSync("lsof", ["-nP", "-iTCP", "-sTCP:LISTEN", "-Fpn"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
	} catch {
		return [];
	}
	const result = [];
	const seen = new Set();
	let pid = 0;
	for (const line of out.split(/\r?\n/)) {
		if (line.charAt(0) === "p") {
			pid = Number(line.slice(1)) || 0;
			continue;
		}
		if (line.charAt(0) !== "n" || !pid) continue;
		const address = line.slice(1);
		const port = Number(address.slice(address.lastIndexOf(":") + 1));
		const key = pid + ":" + port;
		if (port > 0 && !seen.has(key)) {
			seen.add(key);
			result.push({ port: port, pid: pid });
		}
	}
	return result;
}

function clearViteLocks() {
	for (const dir of [
		path.resolve(mainPath, SETTINGS.frontendDir, "node_modules/.vite/lock"),
		path.join(root, "node_modules/.vite/lock")
	]) {
		if (!fs.existsSync(dir)) continue;
		for (const name of fs.readdirSync(dir)) {
			if (name.endsWith(".json")) fs.rmSync(path.join(dir, name), { force: true });
		}
	}
}

/* ── Windows 进程枚举与清理 ─────────────────────────────────────────────── */

/*一次取出所有进程的命令行和可执行文件路径，供识别项目残留进程（编辑器扩展等无关进程不会命中）*/
function windowsProcesses() {
	const script = "[Console]::OutputEncoding=[System.Text.Encoding]::UTF8;" +
		"Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,CommandLine,ExecutablePath | ConvertTo-Json -Compress";
	try {
		const out = execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", script], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
			maxBuffer: 16 * 1024 * 1024
		}).trim();
		if (!out) return [];
		const data = JSON.parse(out);
		return isArray(data) ? data : [data];
	} catch {
		return [];
	}
}

/*当前进程及其所有祖先（start.mjs / npm / cmd / 终端），清理时不能误杀自己人*/
function excludedPids(processes) {
	const parentOf = new Map();
	for (const info of processes) {
		parentOf.set(Number(info.ProcessId), Number(info.ParentProcessId) || 0);
	}
	const excluded = new Set();
	let current = process.pid;
	for (let i = 0; i < 64 && current; i++) {
		if (excluded.has(current)) break;
		excluded.add(current);
		current = parentOf.get(current) || 0;
	}
	/*ps / WMI 偶尔取不到父进程时，至少保住直接父进程*/
	if (process.ppid) excluded.add(process.ppid);
	return excluded;
}

function matchesProjectProcess(info) {
	const cmd = String(info.CommandLine || "").toLowerCase();
	const exe = String(info.ExecutablePath || "").toLowerCase();
	/*便携运行时 / 构建产物都在仓库 runtime 下，可执行文件路径能直接认出项目后端*/
	if (exe && exe.startsWith(rootLower + "\\")) return true;
	if (cmd.includes(rootLower + "\\")) {
		for (const dir of projectDirs) {
			if (cmd.includes(rootLower + "\\" + dir + "\\")) return true;
		}
	}
	/*npm run 启动的 `node tools/start.mjs ...` 命令行可能用相对路径或 node.exe 绝对路径（前面是盘符路径分隔符）；
	  必须紧跟在 node 后面，避免误匹配包含该字样的终端命令*/
	if (/(?:^|[\s"'\\/])node(?:\.exe)?["']?\s+["']?(?:[^\s"']*[\\/])?tools[\\/]start\.mjs(?:\s|$)/.test(cmd)) return true;
	return false;
}

/*本项目的进程集合：先按路径 / 启动器识别，再把它们的子孙（如命令行只有相对路径的 `node shearphoto.mjs`）一并算进来*/
function windowsProjectPids(processes, excluded) {
	const children = new Map();
	const project = new Set();
	for (const info of processes) {
		const pid = Number(info.ProcessId) || 0;
		const parent = Number(info.ParentProcessId) || 0;
		if (!pid) continue;
		if (parent) {
			if (!children.has(parent)) children.set(parent, []);
			children.get(parent).push(pid);
		}
		if (!excluded.has(pid) && matchesProjectProcess(info)) project.add(pid);
	}
	const queue = [...project];
	while (queue.length) {
		const current = queue.shift();
		for (const child of children.get(current) || []) {
			if (excluded.has(child) || project.has(child)) continue;
			project.add(child);
			queue.push(child);
		}
	}
	return project;
}

/*Windows 结束进程树：taskkill /T /F 连同子进程一起结束*/
function killWindowsTree(pid) {
	try {
		execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
	} catch {}
}

/* ── POSIX 进程清理 ─────────────────────────────────────────────────────── */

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

function inProject(dir) {
	const relative = path.relative(root, dir);
	return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function belongsToProject(pid) {
	const cwd = cwdOf(pid);
	if (!cwd) return true;
	return inProject(cwd);
}

/*监听进程是否属于本项目：只认能读到且落在仓库内的 cwd，避免 lsof 读不到信息时误杀外部进程*/
function listenerBelongsToProject(pid) {
	const cwd = cwdOf(pid);
	return Boolean(cwd) && inProject(cwd);
}

function childPids(pid) {
	try {
		const out = execFileSync("pgrep", ["-P", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
		return out.trim() ? out.trim().split(/\s+/).map(Number) : [];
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
	} catch {}
}

function posixParentPid(pid) {
	try {
		const out = execFileSync("ps", ["-o", "ppid=", "-p", String(pid)], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
		return Number(out.trim()) || 0;
	} catch {
		return 0;
	}
}

/*当前进程及其祖先进程：npm run stop 自身所在的终端链不能被误杀*/
function posixExcludedPids() {
	const excluded = new Set([process.pid]);
	if (process.ppid) excluded.add(process.ppid);
	let current = process.ppid || 0;
	for (let i = 0; i < 64 && current > 1; i++) {
		const parent = posixParentPid(current);
		if (!parent || excluded.has(parent)) break;
		excluded.add(parent);
		current = parent;
	}
	return excluded;
}

/*POSIX 下找出本项目残留的启动器（node tools/start.mjs，含 Ctrl+Z 挂起 / 终端关闭后的孤儿）*/
function posixLaunchers(excluded) {
	let out = "";
	try {
		out = execFileSync("pgrep", ["-f", "node.*tools/start\\.mjs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
	} catch {
		return [];
	}
	const result = [];
	for (const value of out.trim().split(/\s+/)) {
		const pid = Number(value);
		if (!pid || excluded.has(pid)) continue;
		if (belongsToProject(pid)) result.push(pid);
	}
	return result;
}

/*POSIX 项目进程：启动器 + cwd 在仓库内的监听进程（孤儿 Vite / 后端即使换了端口也能认出来）*/
function posixProject(listeners, excluded) {
	const launchers = posixLaunchers(excluded);
	const project = new Set(launchers);
	const checked = new Set();
	for (const item of listeners) {
		const pid = Number(item.pid) || 0;
		if (!pid || excluded.has(pid) || project.has(pid) || checked.has(pid)) continue;
		checked.add(pid);
		if (listenerBelongsToProject(pid)) project.add(pid);
	}
	return { project: project, launchers: launchers };
}

/* ── 统一清理流程 ───────────────────────────────────────────────────────── */

function stop() {
	clearViteLocks();
	const listeners = isWin ? windowsListeners() : posixListeners();

	let excluded;
	let snapshot = [];
	let projectPids = new Set();
	let launchers = [];
	if (isWin) {
		/*Windows：进程快照里同时带出项目进程树与祖先排除表*/
		snapshot = windowsProcesses();
		excluded = excludedPids(snapshot);
		projectPids = windowsProjectPids(snapshot, excluded);
	} else {
		excluded = posixExcludedPids();
		const found = posixProject(listeners, excluded);
		projectPids = found.project;
		launchers = found.launchers;
	}

	/*按 PID 归并要清理的端口：固定端口被任何进程占用都算目标；
	  项目进程监听的其它端口（临时 --port、后端改过配置端口）同样算目标*/
	const portsByPid = new Map();
	for (const item of listeners) {
		const pid = Number(item.pid) || 0;
		/*Windows 下 PID 4 / 0 是 System 内核进程（HTTP.sys 等），杀不掉也不能杀；
		  ASPX 场景由下面的项目进程识别结束 iisexpress，HTTP.sys 会自行释放端口*/
		if (!pid || pid <= 4 || excluded.has(pid)) continue;
		if (basePorts.indexOf(item.port) === -1 && !projectPids.has(pid)) continue;
		if (!portsByPid.has(pid)) portsByPid.set(pid, []);
		const list = portsByPid.get(pid);
		if (list.indexOf(item.port) === -1) list.push(item.port);
	}
	const portTargets = [];
	for (const entry of portsByPid) {
		portTargets.push({
			pid: entry[0],
			note: "占用端口 " + entry[1].slice().sort(function (a, b) {
				return a - b;
			}).join(" / ")
		});
	}

	/*非监听状态的项目残留进程（启动器 / npm 包装 / 编译器等）：连同进程树一起结束*/
	const leftoverTargets = [];
	if (isWin) {
		for (const info of snapshot) {
			const pid = Number(info.ProcessId) || 0;
			if (!pid || excluded.has(pid) || !projectPids.has(pid) || portsByPid.has(pid)) continue;
			leftoverTargets.push({ pid: pid, note: "项目残留进程" });
		}
	} else {
		for (const pid of launchers) {
			if (!excluded.has(pid) && !portsByPid.has(pid)) leftoverTargets.push({ pid: pid, note: "项目残留启动器" });
		}
	}

	const killed = new Set();
	const log = function (phase, targets) {
		for (const item of targets) {
			if (killed.has(item.pid)) continue;
			killed.add(item.pid);
			console.log("[stop] " + phase + "（PID " + item.pid + "）" + (item.note ? "：" + item.note : ""));
		}
	};
	if (leftoverTargets.length) log("清理项目残留进程", leftoverTargets);
	if (portTargets.length) log("停止端口占用进程", portTargets);
	const targets = portTargets.concat(leftoverTargets);
	if (!targets.length) {
		console.log("[stop] 没有需要停止的 web 服务");
		return;
	}

	const trackedPorts = new Set(basePorts);
	for (const entry of portsByPid) {
		for (const port of entry[1]) trackedPorts.add(port);
	}
	const trackedPids = new Set(targets.map(function (item) {
		return item.pid;
	}));
	const portList = [...trackedPorts];

	if (isWin) {
		for (const item of targets) killWindowsTree(item.pid);
	} else {
		for (const item of targets) killPosixTree(item.pid, "SIGTERM");
	}

	/*等待所有相关端口释放：Windows 直接强杀；POSIX 先 SIGTERM，500ms 后仍未退出则 SIGKILL。
	  Windows 上 IIS Express 通过 HTTP.sys 监听，netstat 里归属 PID 4；结束 iisexpress 后要等 PID 4 的
	  监听也消失（只针对后端端口，避免其它 IIS 站点占用时无谓等待）*/
	const startedAt = Date.now();
	let escalated = isWin;
	while (Date.now() - startedAt < 5000) {
		const current = isWin ? windowsListeners() : posixListeners();
		const busyMap = new Map();
		let protectedBusy = false;
		for (const item of current) {
			const pid = Number(item.pid) || 0;
			if (!pid || pid === process.pid || excluded.has(pid)) continue;
			if (pid <= 4) {
				if (backendPorts.has(item.port)) protectedBusy = true;
				continue;
			}
			if (!trackedPorts.has(item.port) && !trackedPids.has(pid)) continue;
			if (!busyMap.has(pid)) busyMap.set(pid, []);
			if (busyMap.get(pid).indexOf(item.port) === -1) busyMap.get(pid).push(item.port);
		}
		if (!busyMap.size && !protectedBusy) {
			console.log("[stop] 端口 " + portList.join(" / ") + " 已释放");
			return;
		}
		if (!escalated && Date.now() - startedAt >= 500) escalated = true;
		for (const entry of busyMap) {
			if (isWin) killWindowsTree(entry[0]);
			else if (escalated) killPosixTree(entry[0], "SIGKILL");
			else killPosixTree(entry[0], "SIGTERM");
		}
		sleepSync(100);
	}
	const current = isWin ? windowsListeners() : posixListeners();
	const left = portList.filter(function (port) {
		return current.some(function (item) {
			const pid = Number(item.pid) || 0;
			if (pid === process.pid || excluded.has(pid)) return false;
			return item.port === port && (pid > 4 || (backendPorts.has(port) && pid > 0));
		});
	});
	console.log(left.length ? "[stop] 仍被占用：" + left.join(", ") : "[stop] 端口 " + portList.join(" / ") + " 已释放");
}

stop();
