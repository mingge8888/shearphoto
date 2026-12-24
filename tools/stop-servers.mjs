/**
 * 停止本项目启动的 web 服务：前端 dev / preview（Vite）、各后端，以及它们实际监听的端口和残留进程。
 * 运行：npm run stop（停止全部）；start.mjs 启动前按本次命令范围调用 stopServices：
 *   只清理会阻碍本次启动的端口和同范围进程，不触碰无关的前端 / 后端。
 *
 * 清理范围（scope）：
 *   all：前端 dev / preview + 所有后端（npm run stop 使用）
 *   其余：frontend=dev|preview|""、backend=后端名或 ""，只清理对应端口、启动器与同范围残余进程
 * 清理步骤：
 *   1. 枚举 TCP 监听端口，结束占用目标端口的进程；
 *   2. 按命令行参数识别残留的 start.mjs 启动器与同范围未监听的 Vite / 后端进程，连同进程树结束；
 *   3. 等待相关端口真正释放，确保下一次启动不会撞端口。
 * 不处理编辑器等无关进程（跳过当前进程及其祖先进程）。
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SETTINGS, mainPath, projectRoot as root, resolveBackend } from "./settings.mjs";

/*固定端口：前端 dev / preview 与所有后端端口（全局 backend.port + backendLang 各后端覆盖/默认值）*/
const backendPorts = new Set([SETTINGS.backend.port].concat(Object.keys(SETTINGS.backendLang).map(function(name) {
	return resolveBackend(name).port;
})));
const basePorts = [...new Set([SETTINGS.frontend.port, SETTINGS.preview.port, ...backendPorts])];
const isWin = process.platform === "win32";
const rootLower = root.toLowerCase();
const winRootPrefix = rootLower + "\\";
/*项目内可执行 / 脚本路径的目录前缀：命令行里出现这些路径才算项目进程，避免误杀打开本目录的编辑器插件*/
const projectDirs = ["runtime", "tools", "node_modules", "apps", "packages", "shearphoto_common"];
const BACKEND_ALIASES = Object.assign(Object.create(null), { py: "python", "c#": "csharp" });
const START_LAUNCHER_ARGS_RE = /tools[\\/]start\.mjs["']?(?:\s+([\s\S]*))?$/i;
const POSIX_LAUNCHER_RE = /^\s*["']?(?:[^\s"']*[\\/])?node(?:\.exe)?["']?\s+(?:--?[^\s"']+\s+)*["']?(?:[^\s"']*[\\/])?tools[\\/]start\.mjs["']?(?:\s|$)/i;
const WINDOWS_LAUNCHER_CMD_RE = /(?:^|[\s"'\\/])node(?:\.exe)?["']?\s+["']?(?:[^\s"']*[\\/])?tools[\\/]start\.mjs(?:\s|$)/;
const VITE_LAUNCH_RE = /vite[\\/]+bin[\\/]+vite\.js["']?(?:\s+([\s\S]*))?$/i;
const PREVIEW_ARG_RE = /(^|\s)preview(\s|$)/i;
const LAUNCHER_TOKEN_RE = /"[^"]*"|'[^']*'|[^\s]+/g;
const TOKEN_QUOTES_RE = /^["']+|["']+$/g;
const LINE_SPLIT_RE = /\r?\n/;
const WHITESPACE_SPLIT_RE = /\s+/;
const WINDOWS_TCP_RE = /^TCP$/i;
const WINDOWS_LISTENING_RE = /LISTENING/i;
const PS_LINE_RE = /^\s*(\d+)\s+(\d+)\s+([\s\S]+)$/;
const MAX_ANCESTOR_DEPTH = 64;
const PORT_RELEASE_TIMEOUT_MS = 5000;
const KILL_ESCALATE_MS = 500;
const PORT_POLL_MS = 100;
const SLEEP_BUFFER = new Int32Array(new SharedArrayBuffer(4));
const viteLockDirs = [
	path.resolve(mainPath, SETTINGS.frontendDir, "node_modules/.vite/lock"),
	path.join(root, "node_modules/.vite/lock")
];

/*把本次启动需要的资源归一成清理范围：只覆盖本次命令实际占用的端口与进程类型*/
function normalizeScope(options) {
	if (options.all) {
		return {
			all: true,
			frontend: "",
			backend: "",
			backendDir: "",
			ports: new Set(basePorts),
			backendPorts: new Set(backendPorts),
			backendMarkers: []
		};
	}
	const requestedBackend = BACKEND_ALIASES[options.backend] || options.backend || "";
	const backend = requestedBackend && SETTINGS.backendLang[requestedBackend] ? requestedBackend : "";
	const backendConfig = backend ? resolveBackend(backend) : null;
	const frontend = options.backendOnly ? "" : (options.dist ? "preview" : "dev");
	const rawFrontendPort = Number(options.frontendPort);
	const frontendPort = frontend ? (rawFrontendPort > 0 ? rawFrontendPort :
		(frontend === "preview" ? SETTINGS.preview.port : SETTINGS.frontend.port)) : 0;
	let backendPort = 0;
	if (backendConfig) {
		const rawBackendPort = Number(options.backendPort);
		backendPort = rawBackendPort > 0 ? rawBackendPort : backendConfig.port;
	}
	const ports = new Set();
	if (frontendPort) ports.add(frontendPort);
	if (backendPort) ports.add(backendPort);
	return {
		all: false,
		frontend: frontend,
		backend: backend,
		backendDir: backendConfig ? backendConfig.dir : "",
		ports: ports,
		backendPorts: new Set(backendPort ? [backendPort] : []),
		/*命令行标记：识别没有启动器、也没监听端口的同后端残留进程*/
		backendMarkers: backend ? backendScopeMarkers(backend) : []
	};
}

/*后端进程命令行标记：用于识别没有启动器、也没监听端口的同后端残留进程*/
function backendScopeMarkers(backend) {
	const config = resolveBackend(backend);
	const entry = path.resolve(config.dir, config.entry);
	const markers = [
		config.dir,
		path.relative(root, config.dir),
		path.join(root, "runtime", backend),
		entry,
		path.basename(entry)
	];
	const result = [];
	for (let i = 0; i < markers.length; i++) {
		const marker = markers[i];
		if (!marker) continue;
		const lower = String(marker).toLowerCase();
		if (result.indexOf(lower) < 0) result.push(lower);
	}
	return result;
}

/*解析残留 start.mjs 的命令行参数，得到它实际需要的服务范围*/
function parseLauncherScope(command) {
	const match = START_LAUNCHER_ARGS_RE.exec(command);
	if (!match) return null;
	const tokens = (match[1] || "").match(LAUNCHER_TOKEN_RE) || [];
	let backend = "";
	let dist = false;
	let backendOnly = false;
	for (let i = 0; i < tokens.length; i++) {
		const token = tokens[i].replace(TOKEN_QUOTES_RE, "");
		if (token === "--dist") {
			dist = true;
		} else if (token === "--backend-only") {
			backendOnly = true;
		} else if (token === "--port" || token === "-p") {
			i++;
		} else if (token.charAt(0) !== "-" && !backend) {
			backend = BACKEND_ALIASES[token] || token;
		}
	}
	return {
		frontend: backendOnly ? "" : (dist ? "preview" : "dev"),
		backend: backend
	};
}

/*只有启动器所需的全部资源都在本次清理范围内才结束它，避免动到无关的后端或另一端前端*/
function launcherMatchesScope(launcher, scope) {
	if (scope.all) return true;
	if (launcher.backend && launcher.backend !== scope.backend) return false;
	if (launcher.frontend && launcher.frontend !== scope.frontend) return false;
	return true;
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
	for (const line of out.split(LINE_SPLIT_RE)) {
		const columns = line.trim().split(WHITESPACE_SPLIT_RE);
		/*TCP  0.0.0.0:9527  0.0.0.0:0  LISTENING  PID（IPv6 本地地址形如 [::]:9527）*/
		if (columns.length < 5 || !WINDOWS_TCP_RE.test(columns[0]) || !WINDOWS_LISTENING_RE.test(columns[3])) continue;
		const local = columns[1];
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
	for (const line of out.split(LINE_SPLIT_RE)) {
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

/*只删除指定 Vite 命令的锁文件（不传命令清全部）：清理 preview 时不会误删仍在运行的 dev 锁*/
function clearViteLocks(commands) {
	for (const dir of viteLockDirs) {
		if (!fs.existsSync(dir)) continue;
		for (const name of fs.readdirSync(dir)) {
			if (!name.endsWith(".json")) continue;
			const file = path.join(dir, name);
			if (commands) {
				let command = "";
				try {
					command = JSON.parse(fs.readFileSync(file, "utf8")).command || "";
				} catch {
					fs.rmSync(file, { force: true });
					continue;
				}
				if (!commands.includes(command)) continue;
			}
			fs.rmSync(file, { force: true });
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
		return Array.isArray(data) ? data : [data];
	} catch {
		return [];
	}
}

/*当前进程及其所有祖先（start.mjs / npm / cmd / 终端），清理时不能误杀自己人和所在终端链*/
function excludeAncestors(parentOf) {
	const excluded = new Set();
	let current = process.pid;
	for (let i = 0; i < MAX_ANCESTOR_DEPTH && current; i++) {
		if (excluded.has(current)) break;
		excluded.add(current);
		current = parentOf.get(current) || (current === process.pid ? process.ppid || 0 : 0);
	}
	/*ps / WMI 偶尔取不到父进程时，至少保住直接父进程*/
	if (process.ppid) excluded.add(process.ppid);
	return excluded;
}

function windowsExcludedPids(processes) {
	const parentOf = new Map();
	for (const info of processes) {
		parentOf.set(Number(info.ProcessId), Number(info.ParentProcessId) || 0);
	}
	return excludeAncestors(parentOf);
}

function matchesProjectProcess(info) {
	const cmd = String(info.CommandLine || "").toLowerCase();
	const exe = String(info.ExecutablePath || "").toLowerCase();
	/*便携运行时 / 构建产物都在仓库 runtime 下，可执行文件路径能直接认出项目后端*/
	if (exe && exe.startsWith(winRootPrefix)) return true;
	if (cmd.includes(winRootPrefix)) {
		for (const dir of projectDirs) {
			if (cmd.includes(winRootPrefix + dir + "\\")) return true;
		}
	}
	/*npm run 启动的 `node tools/start.mjs ...` 命令行可能用相对路径或 node.exe 绝对路径（前面是盘符路径分隔符）；
	  必须紧跟在 node 后面，避免误匹配包含该字样的终端命令*/
	return WINDOWS_LAUNCHER_CMD_RE.test(cmd);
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
	for (let i = 0; i < queue.length; i++) {
		for (const child of children.get(queue[i]) || []) {
			if (excluded.has(child) || project.has(child)) continue;
			project.add(child);
			queue.push(child);
		}
	}
	return project;
}

/*进程是否属于本次清理范围：前端按 Vite 启动参数区分 dev / preview，后端按后端标记匹配*/
function processInScope(command, exe, scope) {
	if (scope.all) return true;
	const cmd = command.toLowerCase();
	const pathText = exe.toLowerCase();
	if (scope.frontend) {
		const match = VITE_LAUNCH_RE.exec(command);
		if (match && ((scope.frontend === "preview") === PREVIEW_ARG_RE.test(match[1] || ""))) return true;
	}
	if (scope.backend) {
		for (let i = 0; i < scope.backendMarkers.length; i++) {
			const marker = scope.backendMarkers[i];
			if (cmd.includes(marker) || pathText.includes(marker)) return true;
		}
	}
	return false;
}

/*Windows 结束进程树：taskkill /T /F 连同子进程一起结束*/
function killWindowsTree(pid) {
	try {
		execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
	} catch {
		return;
	}
}

/* ── POSIX 进程清理 ─────────────────────────────────────────────────────── */

function cwdOf(pid) {
	try {
		const out = execFileSync("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
		const line = out.split(LINE_SPLIT_RE).find(function (item) {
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

/*进程工作目录是否确认落在仓库内：lsof 读不到时返回 false，避免误杀外部进程*/
function belongsToProject(pid) {
	const cwd = cwdOf(pid);
	return Boolean(cwd) && inProject(cwd);
}

function childPids(pid) {
	try {
		const out = execFileSync("pgrep", ["-P", String(pid)], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
		return out ? out.split(WHITESPACE_SPLIT_RE).map(Number) : [];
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
	if (!pid || pid === process.pid) return;
	if (isWin) {
		killWindowsTree(pid);
		return;
	}
	try {
		process.kill(-pid, signal);
	} catch {
		killPosixTree(pid, signal);
	}
}

/*POSIX 所有进程的 PID / 父 PID / 命令行：一次快照识别残留启动器与未监听的 Vite / 后端进程*/
function posixProcesses() {
	let out = "";
	try {
		out = execFileSync("ps", ["-ax", "-ww", "-o", "pid=,ppid=,command="], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
	} catch {
		return [];
	}
	const result = [];
	for (const line of out.split(LINE_SPLIT_RE)) {
		const match = PS_LINE_RE.exec(line);
		if (!match) continue;
		const pid = Number(match[1]);
		if (pid > 0) result.push({ pid: pid, ppid: Number(match[2]) || 0, command: match[3] });
	}
	return result;
}

function posixExcludedPids(processes) {
	const parentOf = new Map();
	for (const info of processes) parentOf.set(info.pid, info.ppid);
	return excludeAncestors(parentOf);
}

/* ── 统一清理流程 ───────────────────────────────────────────────────────── */

export function stopServices(options = { all: true }) {
	const scope = normalizeScope(options);
	if (scope.all) clearViteLocks();
	else if (scope.frontend) clearViteLocks([scope.frontend]);
	const listeners = isWin ? windowsListeners() : posixListeners();

	let excluded;
	let projectPids = new Set();
	const residuals = new Map();
	if (isWin) {
		/*Windows：进程快照里同时带出项目进程树与祖先排除表*/
		const snapshot = windowsProcesses();
		excluded = windowsExcludedPids(snapshot);
		projectPids = windowsProjectPids(snapshot, excluded);
		for (const info of snapshot) {
			const pid = Number(info.ProcessId) || 0;
			if (!pid || excluded.has(pid) || !projectPids.has(pid)) continue;
			const command = String(info.CommandLine || "");
			const launcher = parseLauncherScope(command);
			if (launcher) {
				if (launcherMatchesScope(launcher, scope)) residuals.set(pid, "launcher");
			} else if (processInScope(command, String(info.ExecutablePath || ""), scope)) {
				residuals.set(pid, "process");
			}
		}
	} else {
		/*POSIX 一次进程快照同时处理残留启动器与未监听的同范围 Vite / 后端进程*/
		const snapshot = posixProcesses();
		excluded = posixExcludedPids(snapshot);
		const matchResidual = !scope.all && Boolean(scope.frontend || scope.backend);
		for (const info of snapshot) {
			const pid = info.pid;
			if (excluded.has(pid)) continue;
			const command = info.command;
			const launcher = POSIX_LAUNCHER_RE.test(command) ? parseLauncherScope(command) : null;
			if (launcher) {
				if (launcherMatchesScope(launcher, scope) && belongsToProject(pid)) residuals.set(pid, "launcher");
				continue;
			}
			if (!matchResidual) continue;
			if (!processInScope(command, "", scope)) continue;
			/*命令行带仓库绝对路径时要求工作目录在仓库内；相对入口（如 node shearphoto.mjs）要求工作目录正好在后端目录*/
			const cwd = cwdOf(pid);
			const trusted = command.toLowerCase().includes(rootLower) ?
				(Boolean(cwd) && inProject(cwd)) :
				(Boolean(scope.backendDir) && cwd === scope.backendDir);
			if (trusted) residuals.set(pid, "process");
		}
		if (scope.all) {
			/*npm run stop 保持完整清理：项目内监听非固定端口的 Vite / 后端也一并收集*/
			const checked = new Set();
			for (const item of listeners) {
				const pid = item.pid;
				if (excluded.has(pid) || checked.has(pid)) continue;
				checked.add(pid);
				if (belongsToProject(pid)) projectPids.add(pid);
			}
		}
	}

	/*按 PID 归并要清理的端口：本次范围需要的端口被任何进程占用都算目标；
	  全量停止额外收集项目进程监听的非固定端口（临时 --port、后端改过配置端口）*/
	const portsByPid = new Map();
	for (const item of listeners) {
		const pid = item.pid;
		/*Windows 下 PID 4 / 0 是 System 内核进程（HTTP.sys 等），杀不掉也不能杀；
		  ASPX 场景由下面的项目进程识别结束 iisexpress，HTTP.sys 会自行释放端口*/
		if (pid <= 4 || excluded.has(pid)) continue;
		if (!scope.ports.has(item.port) && !(scope.all && projectPids.has(pid))) continue;
		let list = portsByPid.get(pid);
		if (!list) {
			list = [];
			portsByPid.set(pid, list);
		}
		if (!list.includes(item.port)) list.push(item.port);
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
	for (const entry of residuals) {
		const pid = entry[0];
		if (!excluded.has(pid) && !portsByPid.has(pid)) {
			leftoverTargets.push({ pid: pid, note: entry[1] === "launcher" ? "项目残留启动器" : "项目残留进程" });
		}
	}

	const log = function (phase, targets) {
		for (const item of targets) {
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

	const trackedPorts = new Set(scope.ports);
	for (const entry of portsByPid) {
		for (const port of entry[1]) trackedPorts.add(port);
	}
	const trackedPids = new Set(targets.map(function (item) {
		return item.pid;
	}));
	const portList = [...trackedPorts];

	for (const item of targets) killProcessTree(item.pid, "SIGTERM");

	/*等待所有相关端口释放：Windows 直接强杀；POSIX 先 SIGTERM，500ms 后仍未退出则 SIGKILL。
	  Windows 上 IIS Express 通过 HTTP.sys 监听，netstat 里归属 PID 4；结束 iisexpress 后要等 PID 4 的
	  监听也消失（只针对后端端口，避免其它 IIS 站点占用时无谓等待）*/
	const startedAt = Date.now();
	let escalated = isWin;
	let current = [];
	while (Date.now() - startedAt < PORT_RELEASE_TIMEOUT_MS) {
		current = isWin ? windowsListeners() : posixListeners();
		const busyMap = new Map();
		let protectedBusy = false;
		for (const item of current) {
			const pid = item.pid;
			if (excluded.has(pid)) continue;
			if (pid <= 4) {
				if (scope.backendPorts.has(item.port)) protectedBusy = true;
				continue;
			}
			if (!trackedPorts.has(item.port) && !trackedPids.has(pid)) continue;
			let ports = busyMap.get(pid);
			if (!ports) {
				ports = [];
				busyMap.set(pid, ports);
			}
			if (!ports.includes(item.port)) ports.push(item.port);
		}
		if (!busyMap.size && !protectedBusy) {
			console.log("[stop] 端口 " + portList.join(" / ") + " 已释放");
			return;
		}
		if (!escalated && Date.now() - startedAt >= KILL_ESCALATE_MS) escalated = true;
		for (const entry of busyMap) {
			killProcessTree(entry[0], escalated ? "SIGKILL" : "SIGTERM");
		}
		Atomics.wait(SLEEP_BUFFER, 0, 0, PORT_POLL_MS);
	}
	const left = portList.filter(function (port) {
		return current.some(function (item) {
			const pid = item.pid;
			if (excluded.has(pid)) return false;
			return item.port === port && (pid > 4 || (scope.backendPorts.has(port) && pid > 0));
		});
	});
	console.log(left.length ? "[stop] 仍被占用：" + left.join(", ") : "[stop] 端口 " + portList.join(" / ") + " 已释放");
}

/*直接执行 npm run stop 时停止全部服务；被 start.mjs import 时按传入范围清理*/
const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const selfPath = fileURLToPath(import.meta.url);
const invokedDirectly = entryPath && (isWin ? entryPath.toLowerCase() === selfPath.toLowerCase() : entryPath === selfPath);
if (invokedDirectly) stopServices({ all: true });
