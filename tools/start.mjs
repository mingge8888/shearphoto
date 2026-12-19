#!/usr/bin/env node
/**
 * 一键启动前端 Vue 脚手架（apps/shearphoto），可选同时启动后端；--dist 构建后预览生产产物。
 * 开发服务和生产预览都由这里启动，所以文件名是 start。
 *
 * 用法：
 *   node tools/start.mjs          只启动前端
 *   node tools/start.mjs php      前端 + PHP 后端
 *   node tools/start.mjs java     前端 + Java 后端
 *   node tools/start.mjs python   前端 + Python 后端
 *   node tools/start.mjs node     前端 + Node.js 后端
 *   node tools/start.mjs go       前端 + Go 后端
 *   node tools/start.mjs c#       前端 + C# 后端
 *   node tools/start.mjs rust     前端 + Rust 后端
 *   node tools/start.mjs aspx     前端 + C# ASPX 后端（仅 Windows，IIS Express 缺失时自动解包到 runtime/）
 *   node tools/start.mjs --dist   构建后预览生产产物
 *   node tools/start.mjs php --dist   构建后预览生产产物 + PHP 后端（其它后端同理）
 *   node tools/start.mjs php --backend-only   只启动 PHP 后端，不启前端（其它后端同理）
 *   node tools/start.mjs --pkg npm   前端改消费 npm 安装的正式包（apps/shearphoto 依赖 shearphoto-npm，npm install 即可）
 *   node tools/start.mjs php --pkg npm   + PHP 后端；任何后端 / --dist 都可以叠加 --pkg npm
 *
 * 端口、监听地址、各后端运行目录等设置只在 apps/shearphoto/appConfig.js 的 SETTINGS 里改。
 * --dist 先完整构建一次，再启动 preview 预览生产产物（端口取 SETTINGS.preview.port），后端照常启动；
 *   构建失败会直接停止，不会拿旧产物充数。
 * --backend-only 只启动后端、不启动前端；启动前同样会清理本项目已有服务和端口占用，避免端口冲突。
 *
 * 启动前会先停止本项目已有的 web 服务（前端 / PHP / Java / Python / Node.js / Go / Rust），避免端口冲突。
 * PHP / Go / Python / JDK 运行时由 tools/toolchain.mjs 引导：系统装了就直接用；没装就自动下载官方便携版到
 *   仓库根目录的 runtime/（不再询问用户），所以 Windows / macOS / Linux 都只需要这一条命令。
 *   可用 PHP_BIN / GO_BIN / PYTHON_BIN / JAVA_HOME 指定，shearphoto_portable=1 强制用便携版，
 *   shearphoto_no_download=1 禁用自动下载。
 * Rust 没有官方便携包，同样由 toolchain.mjs 引导：没装 cargo 时下载官方 rustup-init，
 *   把 stable 工具链以 minimal profile 装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）；
 *   可用 CARGO_BIN 指定 cargo 路径。
 * Maven：Windows 优先用 runtime/java/maven-<版本> 或系统 Maven，直接调用 java.exe（避免批处理 Ctrl+C 询问）；
 *   macOS / Linux 优先读 MVN_BIN / MAVEN_HOME / 常见安装目录 / PATH，都没装时用项目自带的 mvnw。
 * Node.js 后端直接用当前 node 进程运行，不需要额外环境。
 * 各后端的运行环境设置放在 runtime/<后端>/config/ 下：runtime/php/config/php.ini、runtime/python/config/python.env、
 *   runtime/node/config/node.env、runtime/go/config/go.env、runtime/csharp/config/csharp.env、runtime/java/config/java.env、
 *   runtime/rust/config/rust.env、runtime/aspx/config/aspx.env，
 *   启动时自动读取并注入；文件缺失会自动生成，改完重新执行命令生效。
 * 各后端的运行时缓存（编译产物、字节码、临时文件等）统一收进 runtime/<后端>/cache/，后端源码目录不会产生缓存文件。
 * runtime/ 下按后端分文件夹：runtime/<后端>/config（配置）、runtime/<后端>/cache（缓存），
 *   绿色启动文件（便携版运行时）直接放 runtime/<后端>/ 下，如 runtime/php/php-8.5.7-win32-x64、
 *   runtime/java/jdk-21-win32-x64、runtime/java/maven-3.9.9、runtime/aspx/iisexpress。
 * 任一子进程退出都会停止其余服务；Ctrl+C / Ctrl+Z / 关闭终端都会整组结束所有后端进程，不留残留。
 * 前端就绪后自动打开浏览器（地址取 SETTINGS.frontend.port，SETTINGS.openBrowser 可关闭）；
 *   带后端时会等后端端口也可连接后再打开，避免首次编译期间页面请求接口出现代理失败。
 * 首次运行自检：Node 版本不够会直接提示升级；项目依赖没装会自动执行 npm ci（无需手动安装，也不询问）。
 * 临时参数（不改 SETTINGS）：--port 9631 临时换前端端口，--no-open 不自动打开浏览器。
 */
import { spawn, execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { download, ensureCargo, ensureIisExpress, ensureJdk, ensureRuntime, extract, formatMegabytes, manualDownloadError } from "./toolchain.mjs";
import { prepareAspxSite, warmUpAspx } from "./aspx-runtime.mjs";
import { printStartupBanner } from "./banner.mjs";
import { runtimeEnv } from "./runtime-env.mjs";
import { phpServerArgs } from "./php-runtime.mjs";
import { SETTINGS, mainPath, projectRoot as root, resolveBackend, runtimeRoot } from "./settings.mjs";
import { ensureDependencies, npmInvocation } from "./deps.mjs";
import { canRun, ensureExecutable, findInPath, firstExisting, isWin, listDirs, portOpen, prependEnvPath, sleep, winProgramRoots } from "./util.mjs";

/*类型判断工具*/
function isString(value) {
	return typeof value === "string";
}

/*脚本里允许 py、c# 这些写法，内部统一成 SETTINGS.backendLang 的键*/
const BACKEND_ALIASES = { py: "python", "c#": "csharp" };

/*命令行：第一个非选项参数是后端名；--dist 预览生产产物，--backend-only 只启动后端，
  --port 临时换前端端口，--no-open 关闭自动打开*/
function parseArgs(argv) {
	const options = { backend: "", port: 0, open: SETTINGS.openBrowser, dist: false, backendOnly: false, pkg: "" };
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--no-open") options.open = false;
		else if (arg === "--open") options.open = true;
		else if (arg === "--dist") options.dist = true;
		else if (arg === "--backend-only") options.backendOnly = true;
		else if (arg === "--pkg") options.pkg = String(argv[++i] || "").toLowerCase();
		else if (arg.indexOf("--pkg=") === 0) options.pkg = arg.slice(6).toLowerCase();
		else if (arg === "--port" || arg === "-p") options.port = Number(argv[++i]);
		else if (arg.indexOf("--port=") === 0) options.port = Number(arg.slice(7));
		else if (arg.charAt(0) !== "-" && !options.backend) options.backend = arg;
	}
	if (options.port && (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535)) {
		console.error("[start] --port 必须是 1 到 65535 之间的整数");
		process.exit(1);
	}
	if (options.pkg && options.pkg !== "npm" && options.pkg !== "workspace") {
		console.error("[start] --pkg 只支持 workspace（默认，工作区包）或 npm（npm 安装的正式包）");
		process.exit(1);
	}
	if (options.backendOnly && !options.backend) {
		console.error("[start] --backend-only 需要同时指定后端名，例如：node tools/start.mjs php --backend-only");
		process.exit(1);
	}
	return options;
}

const cli = parseArgs(process.argv.slice(2));
const backend = cli.backend;
const backendKey = BACKEND_ALIASES[backend] || backend;
const isDist = cli.dist;
const backendOnly = cli.backendOnly;
/*当前启动的后端配置：dir / entry 取 backendLang，host / port / url 未单独配置时跟随全局 backend*/
const backendOptions = backendKey && SETTINGS.backendLang[backendKey] ? resolveBackend(backendKey) : null;
const backendPort = backendOptions ? backendOptions.port : SETTINGS.backend.port;
const backendUrlPath = backendOptions ? backendOptions.url : SETTINGS.backend.apiPath;
const backendHostRaw = backendOptions ? backendOptions.host : SETTINGS.backend.host;
const backendConnectHost = backendHostRaw === "0.0.0.0" || backendHostRaw === "::" ? "127.0.0.1" : backendHostRaw;
/*包来源：默认工作区 packages/shearphoto；--pkg npm 时改消费 apps/shearphoto 依赖的正式包 shearphoto-npm*/
const useNpmPackage = cli.pkg === "npm";
const requireFromApp = createRequire(path.resolve(mainPath, SETTINGS.frontendDir, "package.json"));
/*npm 模式的正式包信息：没有安装（或没执行过 npm install）时返回 null*/
function npmPackageInfo() {
	try {
		return {
			entry: requireFromApp.resolve("shearphoto-npm"),
			version: requireFromApp("shearphoto-npm/package.json").version
		};
	} catch {
		return null;
	}
}

/*前端 Vite 入口：直接交给当前 node 执行，不再经 npm 生命周期嵌套 cmd.exe / vite.cmd 批处理，
  Ctrl+C 时不会弹出“Terminate batch job (Y/N)?”询问*/
function resolveViteBin() {
	try {
		const pkgPath = requireFromApp.resolve("vite/package.json");
		const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
		const bin = isString(pkg.bin) ? pkg.bin : pkg.bin && pkg.bin.vite;
		if (bin) return path.resolve(path.dirname(pkgPath), bin);
	} catch {}
	throw new Error("找不到 Vite 可执行文件，请先执行 npm ci 重新安装依赖");
}
/*前端端口：开发用 SETTINGS.frontend，预览生产产物用 SETTINGS.preview，命令行 --port 可临时覆盖*/
const frontendPort = cli.port || (isDist ? SETTINGS.preview.port : SETTINGS.frontend.port);
/*npm 调用方式统一由 deps.mjs 解析：Windows 上直接跑 npm-cli.js，不经过 cmd.exe*/
const npm = npmInvocation();

const rootPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const requiredNode = /(\d+)\.(\d+)\.(\d+)/.exec(rootPackage.engines.node).slice(1).map(Number);

const children = [];
let shuttingDown = false;

/*结束一个子进程的整组：POSIX 用负 PID 杀进程组（npm -> vite、cargo -> 后端二进制都会一起结束），
  Windows 用 taskkill /T；Ctrl+C / Ctrl+Z / 关闭终端时都不留下残留进程*/
function killTree(child, signal) {
	if (!child || !child.pid) return;
	if (isWin) {
		try {
			execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
		} catch {}
		return;
	}
	try {
		process.kill(-child.pid, signal);
	} catch {}
}

function shutdown(code) {
	if (shuttingDown) return;
	shuttingDown = true;
	for (const child of children) killTree(child, "SIGTERM");
	setTimeout(function () {
		for (const child of children) killTree(child, "SIGKILL");
		process.exit(code || 0);
	}, 500);
}

/*Ctrl+Z 会把外层 npm 一起挂起，留下一个停住的作业；确认父进程是 npm run 时让它继续运行，
  等本脚本退出后它自然结束（直接 node tools/start.mjs 启动时父进程是 shell，不能动）*/
function stopNpmWrapper() {
	try {
		const parent = process.ppid;
		if (!parent || parent <= 1) return;
		const command = execFileSync("ps", ["-o", "command=", "-p", String(parent)], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"]
		});
		if (!/npm(\.cmd)?\s+run\b/.test(command)) return;
		process.kill(parent, "SIGCONT");
	} catch {}
}

/*信号统一在这里处理，覆盖所有后端命令：Ctrl+C / Ctrl+Z / 关闭终端都整组结束子进程；
  Ctrl+Z 默认只挂起，会留下占着端口又看不见的服务，这里改成清理后退出*/
process.on("SIGINT", function () {
	shutdown(0);
});
process.on("SIGTERM", function () {
	shutdown(0);
});
if (!isWin) {
	process.on("SIGHUP", function () {
		shutdown(0);
	});
	process.on("SIGTSTP", function () {
		console.log("[start] 收到 Ctrl+Z：已按退出处理，全部服务已停止");
		stopNpmWrapper();
		shutdown(0);
	});
}

/*Windows 上 .cmd / .bat 必须经 shell 启动（Node 18.20.2+ 的安全限制）；参数补引号，路径含空格也不会断开。
  裸命令名（npm.cmd）不能补引号：cmd 会把带引号的命令当相对路径，去当前目录拼 node_modules\npm\bin，报 MODULE_NOT_FOUND*/
export function shellCommand(cmd, args, win) {
	const windows = win === undefined ? isWin : win;
	if (!windows || !/\.(cmd|bat)$/i.test(cmd)) return { command: cmd, args: args, shell: false };
	const quote = function (value) {
		return '"' + String(value).replace(/"/g, '""') + '"';
	};
	/*只有含路径分隔符、空白或 cmd 元字符时才给命令名加引号；纯命令名交给 PATH 解析*/
	const command = /[\s&()^"'\\/]/.test(cmd) ? quote(cmd) : cmd;
	return { command: command, args: args.map(quote), shell: true };
}

function spawnCommand(cmd, args, options) {
	const target = shellCommand(cmd, args);
	return spawn(target.command, target.args, Object.assign({}, options, { shell: target.shell }));
}

/*异步执行并等结果，失败抛给调用方处理（npm ci / 构建 / 同步核心 / 停止旧服务）；
  进程也登记到 children：独立进程组 + 不接 stdin，Ctrl+C / Ctrl+Z 时能立刻整组结束，不留构建残留*/
function exec(cmd, args) {
	return new Promise(function (resolve, reject) {
		const child = spawnCommand(cmd, args, {
			cwd: root,
			stdio: ["ignore", "inherit", "inherit"],
			detached: !isWin
		});
		children.push(child);
		child.once("error", reject);
		child.once("exit", function (code, signal) {
			const index = children.indexOf(child);
			if (index >= 0) children.splice(index, 1);
			if (signal) reject(new Error("命令被信号中断（" + signal + "）：" + cmd));
			else if (code !== 0) reject(new Error("命令退出码 " + code + "：" + cmd));
			else resolve();
		});
	});
}

/*Maven 下载依赖时每个文件都会打一行 Downloading / Downloaded，几百行会把终端刷屏。
  接管 Maven 输出：吞掉传输日志、累加已下载字节并用一行进度原地刷新，其它构建与运行日志照常输出*/
function pipeMavenOutput(label, child) {
	const units = { B: 1, kB: 1024, KB: 1024, MB: 1024 * 1024, GB: 1024 * 1024 * 1024 };
	let received = 0;
	let drawn = false;

	function draw() {
		process.stdout.write("\r[" + label + "] 正在下载: 已下载 " + formatMegabytes(received));
		drawn = true;
	}

	function endLine() {
		if (!drawn) return;
		process.stdout.write("\n");
		drawn = false;
	}

	function handleLine(raw, isErr) {
		const text = raw.replace(/\x1b\[[0-9;]*m/g, "");
		if (/^\[INFO\]\s+Downloading from\s/.test(text)) return;
		if (/^\[INFO\]\s+Downloaded from\s/.test(text)) {
			const matched = /\(([\d.]+)\s*(GB|MB|KB|kB|B)\b/.exec(text);
			if (matched) received += Number(matched[1]) * (units[matched[2]] || 0);
			draw();
			return;
		}
		/*批量模式下 Maven 会输出空行，直接跳过，避免刷屏*/
		if (!text.trim()) return;
		endLine();
		(isErr ? process.stderr : process.stdout).write(raw + "\n");
	}

	function listen(stream, isErr) {
		stream.setEncoding("utf8");
		let buffer = "";
		stream.on("data", function (chunk) {
			buffer += chunk;
			const lines = buffer.split(/\r\n|\r|\n/);
			buffer = lines.pop();
			for (const line of lines) handleLine(line, isErr);
		});
		stream.on("end", function () {
			if (buffer) handleLine(buffer, isErr);
			buffer = "";
		});
	}
	listen(child.stdout, false);
	listen(child.stderr, true);
	child.once("close", endLine);
}

/*登记子进程并监听失败 / 退出：任一服务退出都停止其余服务，不留半套环境*/
function watchChild(child, label) {
	child.once("error", function (err) {
		console.error("[" + label + "] 启动失败：" + err.message);
		shutdown(1);
	});
	child.once("exit", function (code) {
		if (!shuttingDown) {
			console.error("[" + label + "] 已退出（code=" + code + "），停止其余服务");
			shutdown(code);
		}
	});
	children.push(child);
	return child;
}

function run(label, cmd, args, env, cwd, filter) {
	const child = spawnCommand(cmd, args, {
		cwd: cwd,
		/*不接 stdin：Vite 等工具在独立进程组里读终端会被 SIGTTIN 停住；日志照常继承输出*/
		stdio: filter ? ["ignore", "pipe", "pipe"] : ["ignore", "inherit", "inherit"],
		env: env,
		/*每个服务独立成组，退出时整组结束，所有后端（含 npm -> vite、cargo -> 二进制）都不会残留*/
		detached: !isWin
	});
	if (filter) filter(label, child);
	watchChild(child, label);
}

/*IIS Express 是控制台程序：中文日志按系统代码页（GBK）输出，直接继承到 UTF-8 终端会乱码；
  而且它作为控制台程序会进入交互提示（Enter 'Q' to stop IIS Express），收到 Ctrl+C 也不退出。
  这里用 windowsHide 让它脱离当前控制台，再接管输出：按 GBK 解码成 UTF-8、过滤每条请求的跟踪日志
  和 Q 提示，Ctrl+C 统一由 start.mjs 结束进程树。*/
function startAspx(exe, args, env, cwd) {
	const child = spawn(exe, args, {
		cwd: cwd,
		stdio: ["pipe", "pipe", "pipe"],
		env: env,
		shell: false,
		/*脱离当前终端控制台，避免 IIS Express 截获 Ctrl+C 进入 Q 交互模式*/
		windowsHide: true
	});
	const decoder = new TextDecoder("gbk");
	let pending = "";
	const handleLine = function (rawLine) {
		const line = rawLine.replace(/\r$/, "");
		const trimmed = line.trim();
		if (!trimmed) {
			return;
		}
		/*原生控制台交互提示：不转发，也不响应输入，退出统一由 start.mjs 控制*/
		if (/^Enter 'Q' to stop IIS Express$/i.test(trimmed)) {
			return;
		}
		/*每条请求的 IIS Express 跟踪日志太吵，也容易暴露内部路径，直接过滤*/
		if (/^请求已开始[:：]/.test(trimmed) || /^Response sent:/i.test(trimmed)) {
			return;
		}
		process.stdout.write(line + "\n");
	};
	const onData = function (chunk) {
		pending += decoder.decode(chunk, { stream: true });
		let index;
		while ((index = pending.indexOf("\n")) >= 0) {
			handleLine(pending.slice(0, index));
			pending = pending.slice(index + 1);
		}
	};
	const onEnd = function () {
		pending += decoder.decode();
		if (pending) {
			handleLine(pending);
		}
		pending = "";
	};
	child.stdout.on("data", onData);
	child.stdout.on("end", onEnd);
	child.stderr.on("data", onData);
	child.stderr.on("end", onEnd);
	child.stdin.on("error", function () {});
	watchChild(child, "aspx");
}

/*远程 SSH 无本机图形环境时，提示手动打开地址*/
function printRemoteOpenHint(url) {
	console.log("[start] 检测到 SSH 远程会话，无法直接拉起本机浏览器");
	console.log("[start] 请在本机浏览器打开：" + url);
}
/*调系统默认浏览器打开地址；远程 VS Code / Trae 终端优先用客户端 CLI 打开本机浏览器，普通 SSH 给出提示*/
function openBrowser(url) {
	const ssh = Boolean(process.env.SSH_CONNECTION || process.env.SSH_CLIENT || process.env.SSH_TTY);
	if (ssh) {
		if (process.env.VSCODE_IPC_HOOK_CLI || process.env.VSCODE_IPC_HOOK) {
			let hinted = false;
			const hint = function () {
				if (hinted) return;
				hinted = true;
				printRemoteOpenHint(url);
			};
			try {
				const child = spawn("code", ["--openExternal", url], { stdio: "ignore" });
				child.once("error", hint);
				child.once("exit", function (code) {
					if (code !== 0) hint();
				});
				return;
			} catch (error) {}
		}
		printRemoteOpenHint(url);
		return;
	}
	const cmd = isWin ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
	const args = isWin ? ["/c", "start", "", url] : [url];
	try {
		const child = spawn(cmd, args, { stdio: "ignore", detached: true });
		child.once("error", function () { printRemoteOpenHint(url); });
		child.unref();
	} catch {}
}

const BACKEND_LABELS = {
	php: "PHP",
	python: "Python",
	node: "Node.js",
	go: "Go",
	java: "Java",
	csharp: "C#",
	rust: "Rust",
	aspx: "ASP.NET (ASPX)"
};

/*本机局域网 IPv4：优先真实网卡上的私有地址（192.168 / 10 / 172.16-31），过滤回环与常见虚拟网卡*/
function localIp() {
	const virtualName = /(vmware|virtual|vbox|docker|wsl|vethernet|hyper-v|tailscale|zerotier|veth|br-|utun|tun\d|tap|bridge|vmenet|awdl|llw)/i;
	const candidates = [];
	for (const [name, items] of Object.entries(os.networkInterfaces())) {
		for (const item of items || []) {
			if ((item.family !== "IPv4" && item.family !== 4) || item.internal) continue;
			if (item.address.indexOf("169.254.") === 0) continue;
			candidates.push({ name: name, address: item.address });
		}
	}
	const usable = candidates.filter(function (item) {
		return !virtualName.test(item.name);
	});
	const pool = usable.length ? usable : candidates;
	const privateIp = pool.find(function (item) {
		return /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(item.address);
	});
	return (privateIp || pool[0] || {}).address || "";
}

/*启动横幅里展示的服务信息：按当前命令实际启动的前端 / 后端组合生成*/
function startupInfo() {
	const hasBackend = Boolean(backendKey);
	const hasFrontend = !backendOnly;
	const backendBase = "http://" + backendConnectHost + ":" + backendPort;
	const apiPath = backendUrlPath;
	const ip = localIp();
	let frontendIpUrl = "未启动（仅后端）";
	if (hasFrontend) frontendIpUrl = ip ? "http://" + ip + ":" + frontendPort + "/" : "未检测到";
	return {
		backend: hasBackend ? (BACKEND_LABELS[backendKey] || backendKey) : "未启动（仅前端）",
		mode: isDist ? "生产模式" : "开发模式",
		backendUrl: hasBackend ? backendBase : "未启动（仅前端）",
		apiUrl: hasBackend ? backendBase + apiPath : "未启动（仅前端）",
		frontendUrl: hasFrontend ? "http://127.0.0.1:" + frontendPort + "/" : "未启动（仅后端）",
		frontendIpUrl: frontendIpUrl
	};
}

/*等前端和后端都真正监听后，才在启动流程的最后阶段输出启动信息卡并打开浏览器；
   便携运行时下载、服务启动都在调用这里之前完成，超时 / 端口未就绪 / 子进程提前退出都不会输出启动卡片*/
async function waitStartupAndReport() {
	const needFrontend = !backendOnly;
	const needBackend = !!backendKey;
	const url = "http://127.0.0.1:" + frontendPort + "/";
	let frontendReady = !needFrontend;
	let backendReady = !needBackend;
	let waitingLogged = false;
	/*首次编译 Rust / Java 可能较慢，最多等 10 分钟；任一子进程退出会触发 shutdown，这里立即返回*/
	const deadline = Date.now() + 10 * 60 * 1000;
	while (Date.now() < deadline) {
		if (shuttingDown) return;
		const checks = [];
		/*前端与后端并行探测，不把两边的超时叠加*/
		if (!frontendReady) checks.push(portOpen(frontendPort).then(function (ok) { frontendReady = ok; }));
		if (!backendReady) checks.push(portOpen(backendPort).then(function (ok) { backendReady = ok; }));
		if (checks.length) await Promise.all(checks);
		if (frontendReady && backendReady) break;
		if (needBackend && needFrontend && frontendReady && !waitingLogged) {
			waitingLogged = true;
			console.log("[start] 等待后端就绪（端口 " + backendPort + "）…");
		}
		await sleep(200);
	}
	if (shuttingDown) return;
	/*没有真正启动成功（超时 / 端口未就绪）不显示启动信息卡，避免看起来像启动成功*/
	if ((needFrontend && !frontendReady) || (needBackend && !backendReady)) {
		const missing = [];
		if (needFrontend && !frontendReady) missing.push("前端端口 " + frontendPort);
		if (needBackend && !backendReady) missing.push("后端端口 " + backendPort);
		console.error("[start] 启动未完成：" + missing.join("、") + " 仍未就绪，请检查上面的日志");
		return;
	}
	/*等 Vite / 后端把启动日志刷完再整块输出，避免日志插进卡片把排版冲乱*/
	await sleep(180);
	if (shuttingDown) return;
	printStartupBanner(startupInfo());
	if (cli.open && needFrontend) {
		openBrowser(url);
	}
}

function nodeVersionOk() {
	const current = process.versions.node.split(".").map(Number);
	for (let i = 0; i < 3; i++) {
		if (current[i] > requiredNode[i]) return true;
		if (current[i] < requiredNode[i]) return false;
	}
	return true;
}

function checkNodeVersion() {
	if (nodeVersionOk()) return true;
	console.error("[setup] Node.js 版本过低：当前 " + process.versions.node + "，需要 " + requiredNode.join(".") + " 及以上，请升级后重试。");
	return false;
}

/*常见安装目录下的任意 apache-maven-* 版本，按目录名倒序优先较新的*/
function mavenInstallDirs() {
	const bases = [os.homedir(), "/opt", "/usr/local", "/usr/share"];
	for (const rootDir of winProgramRoots) bases.push(path.join(rootDir, "Apache"));
	const installs = [];
	for (const base of bases) {
		for (const name of listDirs(base)) {
			if (/^apache-maven-/i.test(name)) installs.push(path.join(base, name));
		}
	}
	return installs.sort().reverse();
}

/*macOS / Linux 查找 Maven：MVN_BIN -> MAVEN_HOME -> 常见安装目录 -> PATH -> 项目自带的 mvnw*/
function findPosixMaven() {
	const explicit = firstExisting([
		process.env.MVN_BIN,
		process.env.MAVEN_HOME ? path.join(process.env.MAVEN_HOME, "bin", "mvn") : ""
	]);
	if (explicit) return explicit;
	const installed = firstExisting(mavenInstallDirs().map(function (dir) {
		return path.join(dir, "bin", "mvn");
	}).concat([
		"/opt/homebrew/opt/maven/bin/mvn",
		"/usr/local/opt/maven/bin/mvn",
		"/usr/share/maven/bin/mvn"
	]));
	if (installed) return installed;
	if (canRun("mvn", ["-v"])) return "mvn";
	/*项目自带的 mvnw：ZIP 下载或从 Windows 拷贝到 Linux/macOS 可能丢失可执行位，启动前补回*/
	const mvnw = path.resolve(mainPath, SETTINGS.backendLang.java.dir, "mvnw");
	ensureExecutable(mvnw);
	return mvnw;
}

/* ── Windows 上直接启动 Maven（不经过 .cmd 批处理）────────────────────────────
   Windows 的 cmd.exe 执行 mvn.cmd / mvnw.cmd 时收到 Ctrl+C 会弹出
  “终止批处理操作吗(Y/N)?” 询问；这里定位 Maven 分发目录后直接调用 java.exe
  运行 classworlds 入口（与 mvn.cmd 等价），Ctrl+C 由 start.mjs 统一结束进程树。*/
const MAVEN_LAUNCHER = "org.codehaus.plexus.classworlds.launcher.Launcher";

function isMavenHome(dir) {
	if (!dir || !fs.existsSync(path.join(dir, "bin", "m2.conf"))) return false;
	try {
		return fs.readdirSync(path.join(dir, "boot")).some(function (name) {
			return /^plexus-classworlds-.*\.jar$/.test(name);
		});
	} catch {
		return false;
	}
}

/*系统 Maven 所在目录：MVN_BIN / MAVEN_HOME / 常见安装目录 / PATH 里的 mvn.cmd*/
function findWindowsMavenHome() {
	const candidates = [];
	if (process.env.MVN_BIN) candidates.push(process.env.MVN_BIN);
	if (process.env.MAVEN_HOME) candidates.push(path.join(process.env.MAVEN_HOME, "bin", "mvn.cmd"));
	for (const dir of mavenInstallDirs()) candidates.push(path.join(dir, "bin", "mvn.cmd"));
	for (const rootDir of winProgramRoots) candidates.push(path.join(rootDir, "Apache", "maven", "bin", "mvn.cmd"));
	const fromPath = findInPath(process.env, "mvn.cmd");
	if (fromPath) candidates.push(fromPath);
	for (const bin of candidates) {
		if (!bin) continue;
		let file = bin;
		try {
			if (!fs.existsSync(file)) continue;
			if (fs.statSync(file).isDirectory()) file = path.join(file, "bin", "mvn.cmd");
		} catch {
			continue;
		}
		const home = path.dirname(path.dirname(file));
		if (isMavenHome(home)) return home;
	}
	return "";
}

function readMavenWrapper(backendCwd) {
	const result = { url: "", sha256: "" };
	try {
		const text = fs.readFileSync(path.join(backendCwd, ".mvn", "wrapper", "maven-wrapper.properties"), "utf8");
		for (const line of text.split(/\r?\n/)) {
			const trimmed = line.trim();
			if (!trimmed || trimmed.startsWith("#")) continue;
			const index = trimmed.indexOf("=");
			if (index <= 0) continue;
			const key = trimmed.slice(0, index).trim();
			const value = trimmed.slice(index + 1).trim();
			if (key === "distributionUrl" && value) result.url = value;
			else if (key === "distributionSha256Sum" && value) result.sha256 = value;
		}
	} catch {}
	return result;
}

/*Maven 绿色运行时统一放 runtime/java/maven-<版本>，与 JDK 并列*/
function mavenLayout(backendCwd) {
	const wrapper = readMavenWrapper(backendCwd);
	const fileName = wrapper.url.slice(wrapper.url.lastIndexOf("/") + 1);
	const main = fileName.replace(/\.[^.]+$/, "").replace(/-bin$/, "");
	if (!main) {
		throw new Error("找不到 Maven Wrapper 配置：请检查 .mvn/wrapper/maven-wrapper.properties 里的 distributionUrl");
	}
	return {
		home: path.join(runtimeRoot, "java", "maven-" + main.replace(/^apache-maven-/, "")),
		url: wrapper.url,
		sha256: wrapper.sha256
	};
}

function findMavenHomeIn(dir, depth) {
	if (isMavenHome(dir)) return dir;
	if (depth <= 0) return "";
	for (const name of listDirs(dir)) {
		const found = findMavenHomeIn(path.join(dir, name), depth - 1);
		if (found) return found;
	}
	return "";
}

/*没有系统 Maven 时把 Maven 下载解压到 runtime/java/maven-<版本>，全程走 Node + 系统 tar，不执行批处理脚本*/
async function ensureWindowsMavenHome(backendCwd) {
	const system = findWindowsMavenHome();
	if (system) return system;
	const maven = mavenLayout(backendCwd);
	if (isMavenHome(maven.home)) return maven.home;

	fs.mkdirSync(path.dirname(maven.home), { recursive: true });
	const staging = path.join(runtimeRoot, "java", "cache", "tmp", ".maven-download-" + process.pid);
	fs.rmSync(staging, { recursive: true, force: true });
	fs.mkdirSync(staging, { recursive: true });
	console.log("[java] 正在下载 Maven 到 " + path.relative(root, maven.home) + " …");
	try {
		let archive;
		try {
			archive = await download("Maven", maven.url, staging);
		} catch (error) {
			throw manualDownloadError(error, "Maven", maven.url, maven.home,
				"下载 Maven 压缩包后解压到上述目录（目录内应有 bin/m2.conf），放好后重新执行当前启动命令");
		}
		if (maven.sha256) {
			const actual = crypto.createHash("sha256").update(fs.readFileSync(archive)).digest("hex");
			if (actual.toLowerCase() !== maven.sha256.toLowerCase()) {
				throw new Error("Maven 压缩包 SHA-256 校验失败");
			}
		}
		extract(archive, staging);
		fs.rmSync(archive, { force: true });
		const found = findMavenHomeIn(staging, 2);
		if (!found) throw new Error("Maven 解压后找不到 bin/m2.conf");
		fs.rmSync(maven.home, { recursive: true, force: true });
		fs.renameSync(found, maven.home);
		if (!isMavenHome(maven.home)) throw new Error("Maven 安装不完整");
		return maven.home;
	} catch (error) {
		if (error && error.manual) throw error;
		throw new Error(error.message + "（可手动下载 " + maven.url + " 解压到 " + path.relative(root, maven.home) + "）");
	} finally {
		fs.rmSync(staging, { recursive: true, force: true });
	}
}

function findJavaExe(javaEnv) {
	const home = javaEnv.JAVA_HOME || process.env.JAVA_HOME;
	if (home) {
		const candidate = path.join(home, "bin", isWin ? "java.exe" : "java");
		if (fs.existsSync(candidate)) return candidate;
	}
	const found = findInPath(javaEnv, isWin ? "java.exe" : "java");
	if (found) return found;
	return isWin ? "java.exe" : "java";
}

/*按 shell / mvn.cmd 的规则拆 MAVEN_OPTS 这类用空格分隔的 JVM 参数，支持双引号包住带空格的路径*/
function splitCommandLine(value) {
	const result = [];
	let current = "";
	let quote = "";
	for (const ch of String(value || "")) {
		if (quote) {
			if (ch === quote) quote = "";
			else current += ch;
		} else if (ch === '"' || ch === "'") {
			quote = ch;
		} else if (/\s/.test(ch)) {
			if (current) {
				result.push(current);
				current = "";
			}
		} else {
			current += ch;
		}
	}
	if (current) result.push(current);
	return result;
}

/*与 Maven 自带 mvn.cmd 的 java 调用保持一致：.mvn/jvm.config + MAVEN_OPTS + classworlds 入口*/
function mavenJavaArgs(javaEnv, mavenHome, backendCwd, mavenArgs) {
	const args = [];
	const jvmConfig = path.join(backendCwd, ".mvn", "jvm.config");
	if (fs.existsSync(jvmConfig)) {
		for (const line of fs.readFileSync(jvmConfig, "utf8").split(/\r?\n/)) {
			const trimmed = line.trim();
			if (trimmed && !trimmed.startsWith("#")) args.push(...splitCommandLine(trimmed));
		}
	}
	for (const key of ["MAVEN_OPTS", "MAVEN_DEBUG_OPTS"]) {
		if (javaEnv[key]) args.push(...splitCommandLine(javaEnv[key]));
	}
	let classworlds = "";
	try {
		const jar = fs.readdirSync(path.join(mavenHome, "boot")).find(function (name) {
			return /^plexus-classworlds-.*\.jar$/.test(name);
		});
		if (jar) classworlds = path.join(mavenHome, "boot", jar);
	} catch {}
	if (!classworlds) throw new Error("Maven 目录缺少 boot/plexus-classworlds-*.jar：" + mavenHome);
	args.push(
		"-classpath", classworlds,
		"-Dclassworlds.conf=" + path.join(mavenHome, "bin", "m2.conf"),
		"-Dmaven.home=" + mavenHome,
		"-Dlibrary.jansi.path=" + path.join(mavenHome, "lib", "jansi-native"),
		"-Dmaven.multiModuleProjectDirectory=" + backendCwd,
		MAVEN_LAUNCHER
	);
	if (javaEnv.MAVEN_ARGS) args.push(...splitCommandLine(javaEnv.MAVEN_ARGS));
	args.push(...mavenArgs);
	return args;
}

/*每个后端的运行时缓存统一收进 runtime/<后端>/cache：源码目录不会产生缓存文件；
   tmp 是给 TMP / TEMP / TMPDIR 用的临时目录，同样放在 cache 下；同一后端重复取直接复用*/
const backendCaches = new Map();
function backendCache(name) {
	const cached = backendCaches.get(name);
	if (cached) return cached;
	const dir = path.join(runtimeRoot, name, "cache");
	const tmp = path.join(dir, "tmp");
	fs.mkdirSync(tmp, { recursive: true });
	const value = { dir: dir, tmp: tmp };
	backendCaches.set(name, value);
	return value;
}

/*把临时目录环境变量指到后端自己的 cache/tmp，运行时及其子进程都不会往源码目录或系统临时目录写缓存*/
function withTempEnv(env, tmp) {
	return { ...env, TMP: tmp, TEMP: tmp, TMPDIR: tmp };
}

/*Go 的构建 / 模块 / 临时缓存统一收进 runtime/go/cache，后端源码目录不会多出文件*/
function goCacheEnv(env) {
	const cache = backendCache("go");
	const build = path.join(cache.dir, "build");
	const mod = path.join(cache.dir, "mod");
	fs.mkdirSync(build, { recursive: true });
	fs.mkdirSync(mod, { recursive: true });
	return { ...withTempEnv(env, cache.tmp), GOCACHE: build, GOMODCACHE: mod, GOTMPDIR: cache.tmp };
}

/*后端注册表：每个后端只在这里登记一次，prepare 负责准备运行时（可省略），launch 负责启动。
  prepare 的返回值直接交给 launch（路径字符串 / Rust 对象 / ASPX 站点对象）；新增后端只补一项*/
const BACKENDS = {
	php: {
		prepare: function () { return ensureRuntime("php"); },
		launch: function (runtime) {
			const cache = backendCache("php");
			const entryPath = path.resolve(backendOptions.dir, backendOptions.entry);
			console.log("[php] PHP 接口服务已启动（" + runtime + "）");
			console.log("[php] 接口地址：http://" + backendConnectHost + ":" + backendPort + backendUrlPath);
			run("php", runtime, phpServerArgs(backendPort, runtime),
				withTempEnv({ ...process.env, PHP_BIN: runtime, SHEARPHOTO_ENTRY: entryPath, SHEARPHOTO_API_PATH: backendUrlPath }, cache.tmp), backendOptions.dir);
		}
	},
	go: {
		prepare: function () { return ensureRuntime("go"); },
		launch: function (runtime, backendCwd) {
			run("go", runtime, ["run", ".", String(backendPort)], goCacheEnv(runtimeEnv("go")), backendCwd);
		}
	},
	python: {
		prepare: function () { return ensureRuntime("python"); },
		launch: function (runtime, backendCwd) {
			const cache = backendCache("python");
			run("python", runtime, [backendOptions.entry, String(backendPort)], withTempEnv(runtimeEnv("python"), cache.tmp), backendCwd);
		}
	},
	node: {
		launch: function (_runtime, backendCwd) {
			const cache = backendCache("node");
			run("node", process.execPath, [backendOptions.entry, String(backendPort)], withTempEnv(runtimeEnv("node"), cache.tmp), backendCwd);
		}
	},
	java: {
		prepare: function () { return ensureJdk(); },
		launch: async function (runtime, backendCwd) {
			const javaEnv = runtimeEnv("java");
			if (runtime) {
				javaEnv.JAVA_HOME = runtime;
				prependEnvPath(javaEnv, path.join(runtime, "bin"));
			}
			/*Maven 本地仓库、临时文件与构建产物都收在 runtime/java/cache，便携 Maven 放 runtime/java/maven-<版本>，
			  不写 ~/.m2，也不在后端目录生成 target*/
			const cache = backendCache("java");
			const m2 = path.join(cache.dir, "m2");
			javaEnv.MAVEN_USER_HOME = m2;
			const entryPath = path.resolve(backendCwd, backendOptions.entry);
			const mavenArgs = [
				"-f", entryPath,
				"-Dmaven.repo.local=" + path.join(m2, "repository"),
				"-Dspring-boot.run.arguments=--server.port=" + backendPort,
				"spring-boot:run"
			];
			if (isWin) {
				/*不走 mvnw.cmd / mvn.cmd：批处理收到 Ctrl+C 会让 cmd.exe 弹出“终止批处理操作吗(Y/N)?”*/
				let mavenDist;
				try {
					mavenDist = await ensureWindowsMavenHome(backendCwd);
				} catch (error) {
					console.error("[java] " + error.message);
					shutdown(1);
					return;
				}
				run("java", findJavaExe(javaEnv), mavenJavaArgs(javaEnv, mavenDist, backendCwd, mavenArgs),
					withTempEnv(javaEnv, cache.tmp), backendCwd);
			} else {
				/*-B 关闭 Maven 的交互式传输进度，-Dstyle.color=never 去掉颜色码，方便把下载日志压成一行进度*/
				const posixArgs = ["-B", "-Dstyle.color=never"].concat(mavenArgs);
				run("java", findPosixMaven(), posixArgs, withTempEnv(javaEnv, cache.tmp), backendCwd, pipeMavenOutput);
			}
		}
	},
	csharp: {
		prepare: function () { return ensureRuntime("dotnet"); },
		launch: function (runtime, backendCwd) {
			/*MSBuild 产物收进 runtime/csharp/cache（Directory.Build.props 依据 shearphoto_artifacts 重定向），
			  NuGet 包缓存与临时文件也指到 cache 下，后端源码目录不会多出 bin / obj*/
			const cache = backendCache("csharp");
			const env = withTempEnv(runtimeEnv("csharp"), cache.tmp);
			const entryPath = path.resolve(backendCwd, backendOptions.entry);
			env.shearphoto_artifacts = cache.dir;
			env.NUGET_PACKAGES = path.join(cache.dir, "nuget");
			run("csharp", runtime, ["run", "--project", entryPath, "--", String(backendPort)], env, backendCwd);
		}
	},
	rust: {
		prepare: function () { return ensureCargo(); },
		launch: function (prepared, backendCwd) {
			const cache = backendCache("rust");
			const entryPath = path.resolve(backendCwd, backendOptions.entry);
			run("rust", prepared.path, ["run", "--manifest-path", entryPath, "--", String(backendPort)],
				withTempEnv({ ...runtimeEnv("rust"), ...prepared.env }, cache.tmp), backendCwd);
		}
	},
	aspx: {
		prepare: async function () {
			const exe = await ensureIisExpress();
			return { exe: exe, site: prepareAspxSite(exe, backendOptions.dir, backendPort) };
		},
		launch: async function (prepared, backendCwd) {
			/*站点根设为 backendLang.aspx.dir：页面与 web.config 都在这个目录，Vite 把统一接口地址重写到该页面。
			  IIS Express 以当前用户运行，ASP.NET 动态编译的临时文件按 TEMP 落盘；这里统一指到 runtime/aspx/cache，
			  缓存跟着仓库走，删掉下次启动自动重建，后端源码目录不会多出文件*/
			const cache = backendCache("aspx");
			startAspx(prepared.exe, prepared.site.args,
				{ ...runtimeEnv("aspx"), TEMP: cache.dir, TMP: cache.dir, TMPDIR: cache.dir }, backendCwd);
			/*提前触发 ASP.NET 首次动态编译，避免用户第一次截图等一秒多*/
			const entryUrl = backendOptions.entry.charAt(0) === "/" ? backendOptions.entry : "/" + backendOptions.entry;
			if (!(await warmUpAspx(backendPort, entryUrl))) {
				console.log("[aspx] 页面预热未完成，首次请求可能会稍慢");
			}
		}
	}
};

async function main() {
	if (!checkNodeVersion()) process.exit(1);

	/*ASPX 只能在 Windows 上跑，先判掉：否则 macOS / Linux 会先白跑一遍 npm ci。
	  IIS Express 本身在下面按需引导（系统装了就用，没装就解包官方 MSI 到 runtime/）*/
	if (backendKey === "aspx" && !isWin) {
		console.error("[aspx] ASPX 版只能在 Windows 上运行（需要 IIS Express + .NET Framework 4.8），当前系统不会启动。");
		process.exit(1);
	}

	/*未知后端直接提示可选值，避免什么服务都没启动却静默退出*/
	if (backend && (!BACKENDS[backendKey] || !SETTINGS.backendLang[backendKey])) {
		console.error("[start] 未知后端：" + backend + "（可选 " + Object.keys(BACKENDS).join(" / ") + "）");
		process.exit(1);
	}
	const backendEntry = backendKey ? BACKENDS[backendKey] : null;
	if (backendOptions) {
		const entryFile = path.resolve(backendOptions.dir, backendOptions.entry);
		if (!fs.existsSync(entryFile)) {
			console.error("[start] 找不到后端运行文件：" + entryFile + "（请检查 SETTINGS.backendLang." + backendKey + ".entry）");
			process.exit(1);
		}
	}

	/*任何启动命令（含 backend-only / dist）都先清掉本项目已有服务、残留进程和端口占用；
	  放在 npm ci 之前，避免旧进程占着端口或文件锁导致新启动失败*/
	try {
		await exec(process.execPath, [path.join(root, "tools/stop-servers.mjs")]);
	} catch {}

	/*所有启动命令（含 --backend-only）首次运行都自动 npm ci，不允许因缺少依赖在启动阶段报错*/
	if (!(await ensureDependencies())) process.exit(1);

	/*包来源自检：npm 模式必须已经装好正式包（apps/shearphoto 依赖 shearphoto-npm），提前报错，不让 Vite 半路失败*/
	if (!backendOnly) {
		if (useNpmPackage) {
			const info = npmPackageInfo();
			if (!info) {
				console.error("[start] 找不到 npm 安装的 shearphoto（shearphoto-npm），请先在仓库根目录执行 npm install；" +
					"\n        需要更新到最新已发布版本：npm i shearphoto-npm@npm:shearphoto@latest -w shearphoto-playground");
				process.exit(1);
			}
			console.log("[start] 包来源：npm 安装的 shearphoto@" + info.version + "（" + path.relative(root, info.entry) + "）");
		} else {
			console.log("[start] 包来源：工作区 " + (isDist ? SETTINGS.packageDist : SETTINGS.packageEntry));
		}
	}

	/*端口自检：stop-servers 已清理本项目端口，这里仍被占用说明是清不掉的外部进程，给出明确提示；
	  放在下载便携运行时之前，端口冲突时不用先白等下载*/
	const [frontendBusy, backendBusy] = await Promise.all([
		!backendOnly && portOpen(frontendPort),
		Boolean(backendKey) && portOpen(backendPort)
	]);
	if (frontendBusy) {
		console.error("[setup] " + (isDist ? "预览" : "前端") + "端口 " + frontendPort + " 已被其他程序占用：请关闭它，或在 apps/shearphoto/appConfig.js 的 " +
			(isDist ? "SETTINGS.preview.port" : "SETTINGS.frontend.port") + " 换一个端口（临时可用 --port）。");
		process.exit(1);
	}
	if (backendBusy) {
		console.error("[setup] 后端端口 " + backendPort + " 已被其他程序占用：请关闭它，或修改 SETTINGS.backendLang." + backendKey +
			".port（或 SETTINGS.backend.port）与该后端配置文件里的 port。");
		process.exit(1);
	}

	/*后端运行环境准备（系统装了就用，没装就下载便携版）；失败时直接退出，不动现有服务*/
	let prepared;
	if (backendEntry && backendEntry.prepare) {
		try {
			prepared = await backendEntry.prepare();
		} catch (error) {
			console.error("[" + backend + "] " + error.message);
			process.exit(1);
		}
	}

	/*前端：开发模式先同步包内静态图片再启动 Vite dev；--dist 先完整构建，再启动 preview 预览生产产物；
	  --backend-only 跳过整个前端段*/
	if (!backendOnly) {
		const frontendEnv = backendKey ? { ...process.env, shearphoto_backend: backendKey } : process.env;
		const frontendCwd = path.resolve(mainPath, SETTINGS.frontendDir);
		const viteBin = resolveViteBin();
		const predevScript = path.join(frontendCwd, "scripts", "predev.mjs");
		if (isDist) {
			console.log("[build] 构建生产产物");
			try {
				/*npm 模式只构建演示站本身（消费正式包），不重新构建工作区里的包*/
				await exec(npm.command, npm.args.concat(useNpmPackage ?
					["run", "build:npm", "-w", "shearphoto-playground"] : ["run", "build"]));
			} catch {
				console.error("[build] 生产构建失败，停止启动");
				shutdown(1);
				return;
			}
			try {
				await exec(process.execPath, [predevScript, "preview"]);
			} catch {
				console.error("[preview] 静态资源同步失败，停止启动");
				shutdown(1);
				return;
			}
			run("preview", process.execPath, [viteBin, "preview", "--port", String(frontendPort)], frontendEnv, frontendCwd);
		} else {
			try {
				await exec(process.execPath, [predevScript]);
			} catch {
				console.error("[frontend] 静态资源同步失败，停止启动");
				shutdown(1);
				return;
			}
			const devArgs = [viteBin, "--port", String(frontendPort)];
			if (useNpmPackage) devArgs.push("--mode", "npm");
			run("frontend", process.execPath, devArgs, frontendEnv, frontendCwd);
		}
	}

	/*后端：可选*/
	if (backendEntry) {
		const backendCwd = backendOptions.dir;
		await backendEntry.launch(prepared, backendCwd);
	}

	/*所有启动命令都等服务就绪后输出启动信息卡（前端命令此时再打开浏览器）*/
	if (!shuttingDown) {
		waitStartupAndReport();
	}
}

/*直接执行时才启动服务；被测试脚本 import 时只导出 shellCommand 等工具函数*/
const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const selfPath = fileURLToPath(import.meta.url);
const invokedDirectly = entryPath && (isWin ? entryPath.toLowerCase() === selfPath.toLowerCase() : entryPath === selfPath);
if (invokedDirectly) {
	main().catch(function (error) {
		console.error("[start] " + error.message);
		shutdown(1);
	});
}
