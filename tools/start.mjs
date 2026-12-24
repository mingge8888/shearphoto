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
 *
 * shearphoto 包来源统一由 apps/shearphoto/appConfig.js 的 is-shearphoto-node_modules 控制。
 *
 * 端口、监听地址、各后端运行目录等设置只在 apps/shearphoto/appConfig.js 的 SETTINGS 里改。
 * --dist 先完整构建一次，再启动 preview 预览生产产物（端口取 SETTINGS.preview.port），后端照常启动；
 *   构建失败会直接停止，不会拿旧产物充数。
 * --backend-only 只启动后端、不启动前端；启动前同样会清理本项目已有服务和端口占用，避免端口冲突。
 *
 * 启动前只按本次命令范围停止会阻碍启动的旧端口与进程：dev 只清前端 dev，后端命令只清所选后端，
 *   后端-dev / 后端-dist 才同时清理前后端；避免端口冲突又不误杀无关服务。
 * PHP / Go / Python / JDK 运行时由 tools/toolchain.mjs 引导：系统装了就直接用；没装就自动下载官方便携版到
 *   仓库根目录的 runtime/（不再询问用户），所以 Windows / macOS / Linux 都只需要这一条命令。
 *   可用 PHP_BIN / GO_BIN / PYTHON_BIN / JAVA_HOME 指定，shearphoto_portable=1 强制用便携版，
 *   shearphoto_no_download=1 禁用自动下载。
 * Rust 没有官方便携包，同样由 toolchain.mjs 引导：没装 cargo 时下载官方 rustup-init，
 *   把 stable 工具链以 minimal profile 装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）；
 *   可用 CARGO_BIN 指定 cargo 路径。
 * Maven：优先用 runtime/java/maven-<版本> 便携版，其次系统 Maven（MVN_BIN / MAVEN_HOME / 常见安装目录 / PATH），
 *   都没有就下载便携版到 runtime/java/；Windows 直接调用 java.exe 跑 classworlds（避免批处理 Ctrl+C 询问），
 *   macOS / Linux 调用便携目录里的 bin/mvn。
 * Node.js 后端直接用当前 node 进程运行，不需要额外环境。
 * 各后端的运行环境设置放在 runtime/<后端>/config/ 下：runtime/php/config/php.ini、runtime/python/config/python.env、
 *   runtime/node/config/node.env、runtime/go/config/go.env、runtime/csharp/config/csharp.env、runtime/java/config/java.env、
 *   runtime/rust/config/rust.env、runtime/aspx/config/aspx.env，
 *   启动时自动读取并注入；文件缺失会自动生成，改完重新执行命令生效。
 * 各后端的运行时缓存（编译产物、字节码、临时文件等）统一收进 runtime/<后端>/cache/，后端源码目录不会产生缓存文件。
 * runtime/ 下按后端分文件夹：runtime/<后端>/config（配置）、runtime/<后端>/cache（缓存），
 *   绿色启动文件（便携版运行时）直接放 runtime/<后端>/ 下，如 runtime/php/php-8.6.1-win32-x64、
 *   runtime/java/jdk-25-win32-x64（win32-arm64 为 jdk-21-win32-arm64）、runtime/java/maven-3.9.9、runtime/aspx/iisexpress。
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
import { download, ensureCargo, ensureIisExpress, ensureJdk, ensureRuntime, extract, formatMegabytes, manualDownloadError } from "./toolchain.mjs";
import { prepareAspxSite, warmUpAspx } from "./aspx-runtime.mjs";
import { printStartupBanner } from "./banner.mjs";
import { runtimeEnv } from "./runtime-env.mjs";
import { phpServerArgs } from "./php-runtime.mjs";
import { connectHost, normalizeProxyPaths, SETTINGS, useNpmPackage, mainPath, projectRoot as root, resolveBackend, runtimeRoot } from "./settings.mjs";
import { killProcessTree, stopServices } from "./stop-servers.mjs";
import { ensureDependencies, npmInvocation } from "./deps.mjs";
import { ensureExecutable, findInPath, isFile, isWin, listDirs, portOpen, prependEnvPath, sleep, winProgramRoots } from "./util.mjs";

/*类型判断工具*/
const hasOwn = Object.prototype.hasOwnProperty;

/*脚本里允许 py、c# 这些写法，内部统一成 SETTINGS.backendLang 的键*/
const BACKEND_ALIASES = Object.assign(Object.create(null), { py: "python", "c#": "csharp" });

/*命令行：第一个非选项参数是后端名；--dist 预览生产产物，--backend-only 只启动后端，
  --port 临时换前端端口，--no-open 关闭自动打开*/
function parseArgs(argv) {
	const options = { backend: "", port: 0, open: SETTINGS.openBrowser, dist: false, backendOnly: false };
	let portRaw = null;
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--no-open") options.open = false;
		else if (arg === "--open") options.open = true;
		else if (arg === "--dist") options.dist = true;
		else if (arg === "--backend-only") options.backendOnly = true;
		else if (arg === "--port" || arg === "-p") portRaw = argv[++i];
		else if (arg.indexOf("--port=") === 0) portRaw = arg.slice(7);
		else if (arg.charAt(0) !== "-" && !options.backend) options.backend = arg;
	}
	if (portRaw !== null) {
		options.port = Number(portRaw);
		if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
			console.error("[start] --port 必须是 1 到 65535 之间的整数");
			process.exit(1);
		}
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
/*当前启动的后端配置：dir / entry 取 backendLang，host / port / viteProxyPash 未单独配置时跟随全局 backend*/
const backendConfig = backendKey && hasOwn.call(SETTINGS.backendLang, backendKey) ? SETTINGS.backendLang[backendKey] : null;
const backendOptions = backendConfig ? resolveBackend(backendKey) : null;
const backendPort = backendOptions ? backendOptions.port : SETTINGS.backend.port;
const backendProxyPaths = backendOptions ? backendOptions.viteProxyPash : normalizeProxyPaths(SETTINGS.backend.viteProxyPash);
/*aspx 没有路由，真实接口就是入口页面文件（shearphotoupload.aspx），不使用 viteProxyPash*/
const backendPagePath = backendOptions && backendKey === "aspx" ? "/" + backendOptions.entry.replace(/^\/+/, "") : "";
const backendUrlPath = backendPagePath || backendProxyPaths[0] || "";
const backendConnectHost = connectHost(backendOptions ? backendOptions.host : SETTINGS.backend.host);
/*包来源由 appConfig.js 的 is-shearphoto-node_modules 控制（tools/settings.mjs 读取并校验）*/
const requireFromApp = createRequire(path.resolve(mainPath, SETTINGS.frontendDir, "package.json"));
/*node_modules 正式包信息：没有安装（或没执行过 npm install）时返回 null*/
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
	const message = "找不到 Vite 可执行文件，请先执行 npm ci 重新安装依赖";
	let pkgPath = "";
	let pkg;
	try {
		pkgPath = requireFromApp.resolve("vite/package.json");
		pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
	} catch (error) {
		throw new Error(message + "：" + error.message);
	}
	const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin && pkg.bin.vite;
	if (!bin) throw new Error(message);
	return path.resolve(path.dirname(pkgPath), bin);
}
/*前端端口：开发用 SETTINGS.frontend，预览生产产物用 SETTINGS.preview，命令行 --port 可临时覆盖*/
const frontendPort = cli.port > 0 ? cli.port : (isDist ? SETTINGS.preview.port : SETTINGS.frontend.port);
/*npm 调用方式统一由 deps.mjs 解析：Windows 上直接跑 npm-cli.js，不经过 cmd.exe*/
const npm = npmInvocation();

const rootPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const requiredNode = /(\d+)\.(\d+)\.(\d+)/.exec(rootPackage.engines.node).slice(1).map(Number);

const children = [];
let shuttingDown = false;
/*子进程退出后从登记表移除，避免后续清理对已退出 PID 误发信号或误杀复用的 PID*/
function removeChild(child) {
	const index = children.indexOf(child);
	if (index >= 0) children.splice(index, 1);
}
const SHUTDOWN_GRACE_MS = 500;
const STARTUP_TIMEOUT_MS = 10 * 60 * 1000;
const STARTUP_POLL_MS = 200;
const STARTUP_BANNER_DELAY_MS = 180;
const NPM_RUN_RE = /npm(\.cmd)?\s+run\b/;
const SHELL_LAUNCHER_RE = /(?:^|[\s/])(?:sh|bash|zsh|dash)\s+-c\s+[\s\S]*tools[\\/]start\.mjs/;
const PS_WRAPPER_LINE_RE = /^(\d+)\s+([\s\S]+)$/;
const MAX_WRAPPER_DEPTH = 4;
const LINE_SPLIT_RE = /\r?\n/;
const PLEXUS_JAR_RE = /^plexus-classworlds-.*\.jar$/;
const WINDOWS_BATCH_RE = /\.(cmd|bat)$/i;
const WINDOWS_CMD_META_RE = /[\s&()^"'\\/]/;
const DOUBLE_QUOTE_RE = /"/g;

/*结束一个子进程的整组：POSIX 用负 PID 杀进程组（npm -> vite、cargo -> 后端二进制都会一起结束），
  Windows 用 taskkill /T；Ctrl+C / Ctrl+Z / 关闭终端时都不留下残留进程*/
function terminateChildren(signal) {
	for (const child of children) {
		if (child.pid) killProcessTree(child.pid, signal);
	}
}

function shutdown(code) {
	if (shuttingDown) return;
	shuttingDown = true;
	terminateChildren("SIGTERM");
	setTimeout(function () {
		terminateChildren("SIGKILL");
		process.exit(code || 0);
	}, SHUTDOWN_GRACE_MS);
}

/*Ctrl+Z 会把外层 npm / shell 包装进程一起挂起，留下停住的作业；沿父进程链恢复这些包装进程，
  等本脚本退出后它们自然结束（直接 node tools/start.mjs 启动时父进程是终端 shell，不能动）*/
function resumeParentWrappers() {
	let pid = process.ppid;
	for (let i = 0; i < MAX_WRAPPER_DEPTH && pid > 1; i++) {
		let output = "";
		try {
			output = execFileSync("ps", ["-o", "ppid=,command=", "-p", String(pid)], {
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"]
			}).trim();
		} catch {
			return;
		}
		const match = PS_WRAPPER_LINE_RE.exec(output);
		if (!match || !(NPM_RUN_RE.test(match[2]) || SHELL_LAUNCHER_RE.test(match[2]))) return;
		try {
			process.kill(pid, "SIGCONT");
		} catch {
			return;
		}
		pid = Number(match[1]) || 0;
	}
}

/*信号统一在这里处理，覆盖所有后端命令：Ctrl+C / Ctrl+Z / 关闭终端都整组结束子进程；
  Ctrl+Z 默认只挂起，会留下占着端口又看不见的服务，这里改成清理后退出*/
function shutdownOnSignal() {
	shutdown(0);
}
process.on("SIGINT", shutdownOnSignal);
process.on("SIGTERM", shutdownOnSignal);
/*终端窗口关闭（POSIX）或控制台关闭（Windows 的 SIGHUP）都按退出清理全部子服务*/
process.on("SIGHUP", shutdownOnSignal);
if (isWin) {
	/*Windows 控制台的 Ctrl+Break 同样按退出清理全部子服务*/
	process.on("SIGBREAK", shutdownOnSignal);
} else {
	process.on("SIGQUIT", shutdownOnSignal);
	process.on("SIGTSTP", function () {
		console.log("[start] 收到 Ctrl+Z：已按退出处理，全部服务已停止");
		resumeParentWrappers();
		shutdownOnSignal();
	});
}
/*异常退出路径兜底：没有走到 shutdown 时也同步结束仍在运行的子进程*/
process.on("exit", function () {
	if (shuttingDown || !children.length) return;
	terminateChildren(isWin ? "SIGTERM" : "SIGKILL");
});

/*Windows 上 .cmd / .bat 必须经 shell 启动（Node 18.20.2+ 的安全限制）；参数补引号，路径含空格也不会断开。
  裸命令名（npm.cmd）不能补引号：cmd 会把带引号的命令当相对路径，去当前目录拼 node_modules\npm\bin，报 MODULE_NOT_FOUND*/
function quoteWindowsArg(value) {
	return '"' + String(value).replace(DOUBLE_QUOTE_RE, '""') + '"';
}
function spawnCommand(cmd, args, options) {
	if (!isWin || !WINDOWS_BATCH_RE.test(cmd)) return spawn(cmd, args, options);
	/*只有含路径分隔符、空白或 cmd 元字符时才给命令名加引号；纯命令名交给 PATH 解析*/
	const command = WINDOWS_CMD_META_RE.test(cmd) ? quoteWindowsArg(cmd) : cmd;
	return spawn(command, args.map(quoteWindowsArg), { ...options, shell: true });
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
		let settled = false;
		function finish(error) {
			removeChild(child);
			if (settled) return;
			settled = true;
			if (error) reject(error);
			else resolve();
		}
		child.once("error", finish);
		child.once("exit", function (code, signal) {
			if (signal) finish(new Error("命令被信号中断（" + signal + "）：" + cmd));
			else if (code !== 0) finish(new Error("命令退出码 " + code + "：" + cmd));
			else finish();
		});
	});
}

/*Maven 下载依赖时每个文件都会打一行 Downloading / Downloaded，几百行会把终端刷屏。
  接管 Maven 输出：吞掉传输日志、累加已下载字节并用一行进度原地刷新，其它构建与运行日志照常输出*/
const ANSI_ESCAPE_RE = /\x1b\[[0-9;]*m/g;
const MAVEN_DOWNLOADING_RE = /^\[INFO\]\s+Downloading from\s/;
const MAVEN_DOWNLOADED_RE = /^\[INFO\]\s+Downloaded from\s/;
const MAVEN_DOWNLOAD_SIZE_RE = /\(([\d.]+)\s*(GB|MB|KB|kB|B)\b/;
const MAVEN_LINE_SPLIT_RE = /\r\n|\r|\n/;
const MAVEN_SIZE_UNITS = { B: 1, kB: 1024, KB: 1024, MB: 1024 * 1024, GB: 1024 * 1024 * 1024 };

function pipeMavenOutput(label, child) {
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
		const text = raw.replace(ANSI_ESCAPE_RE, "");
		if (MAVEN_DOWNLOADING_RE.test(text)) return;
		if (MAVEN_DOWNLOADED_RE.test(text)) {
			const matched = MAVEN_DOWNLOAD_SIZE_RE.exec(text);
			if (matched) received += Number(matched[1]) * MAVEN_SIZE_UNITS[matched[2]];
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
			const lines = buffer.split(MAVEN_LINE_SPLIT_RE);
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
		removeChild(child);
		console.error("[" + label + "] 启动失败：" + err.message);
		shutdown(1);
	});
	child.once("exit", function (code) {
		removeChild(child);
		if (!shuttingDown) {
			console.error("[" + label + "] 已退出（code=" + code + "），停止其余服务");
			shutdown(code);
		}
	});
	children.push(child);
	return child;
}

function run(label, cmd, args, env, cwd, filter) {
	const hasFilter = typeof filter === "function";
	const child = spawnCommand(cmd, args, {
		cwd: cwd,
		/*不接 stdin：Vite 等工具在独立进程组里读终端会被 SIGTTIN 停住；日志照常继承输出*/
		stdio: hasFilter ? ["ignore", "pipe", "pipe"] : ["ignore", "inherit", "inherit"],
		env: env,
		/*每个服务独立成组，退出时整组结束，所有后端（含 npm -> vite、cargo -> 二进制）都不会残留*/
		detached: !isWin
	});
	if (hasFilter) filter(label, child);
	watchChild(child, label);
}

/*IIS Express 输出过滤规则与行尾：提到模块级复用，避免每条日志重复创建正则*/
const TRAILING_CR_RE = /\r$/;
const IIS_STOP_PROMPT_RE = /^Enter 'Q' to stop IIS Express$/i;
const IIS_REQUEST_START_RE = /^请求已开始[:：]/;
const IIS_RESPONSE_SENT_RE = /^Response sent:/i;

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
	const handleLine = function (rawLine) {
		const line = rawLine.replace(TRAILING_CR_RE, "");
		const trimmed = line.trim();
		if (!trimmed) {
			return;
		}
		/*原生控制台交互提示：不转发，也不响应输入，退出统一由 start.mjs 控制*/
		if (IIS_STOP_PROMPT_RE.test(trimmed)) {
			return;
		}
		/*每条请求的 IIS Express 跟踪日志太吵，也容易暴露内部路径，直接过滤*/
		if (IIS_REQUEST_START_RE.test(trimmed) || IIS_RESPONSE_SENT_RE.test(trimmed)) {
			return;
		}
		process.stdout.write(line + "\n");
	};
	/*stdout / stderr 各自持有解码器与未完成行缓冲，避免两路输出交错解码时串行*/
	const listen = function (stream) {
		const decoder = new TextDecoder("gbk");
		let pending = "";
		const drainLines = function () {
			let index;
			while ((index = pending.indexOf("\n")) >= 0) {
				handleLine(pending.slice(0, index));
				pending = pending.slice(index + 1);
			}
		};
		stream.on("data", function (chunk) {
			pending += decoder.decode(chunk, { stream: true });
			drainLines();
		});
		stream.on("end", function () {
			pending += decoder.decode();
			drainLines();
			if (pending) {
				handleLine(pending);
			}
			pending = "";
		});
	};
	listen(child.stdout);
	listen(child.stderr);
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
			const child = spawn("code", ["--openExternal", url], { stdio: "ignore" });
			child.once("error", hint);
			child.once("exit", function (code) {
				if (code !== 0) hint();
			});
			return;
		}
		printRemoteOpenHint(url);
		return;
	}
	const cmd = isWin ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
	const args = isWin ? ["/c", "start", "", url] : [url];
	const child = spawn(cmd, args, { stdio: "ignore", detached: true });
	child.once("error", function () { printRemoteOpenHint(url); });
	child.unref();
}

const BACKEND_LABELS = Object.assign(Object.create(null), {
	php: "PHP",
	python: "Python",
	node: "Node.js",
	go: "Go",
	java: "Java",
	csharp: "C#",
	rust: "Rust",
	aspx: "ASP.NET (ASPX)"
});
const VIRTUAL_INTERFACE_RE = /(vmware|virtual|vbox|docker|wsl|vethernet|hyper-v|tailscale|zerotier|veth|br-|utun|tun\d|tap|bridge|vmenet|awdl|llw)/i;
const PRIVATE_IPV4_RE = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/;

/*本机局域网 IPv4：优先真实网卡上的私有地址（192.168 / 10 / 172.16-31），过滤回环与常见虚拟网卡*/
function localIp() {
	const candidates = [];
	for (const [name, items] of Object.entries(os.networkInterfaces())) {
		for (const item of items || []) {
			if ((item.family !== "IPv4" && item.family !== 4) || item.internal) continue;
			if (item.address.indexOf("169.254.") === 0) continue;
			candidates.push({ name: name, address: item.address });
		}
	}
	const usable = candidates.filter(function (item) {
		return !VIRTUAL_INTERFACE_RE.test(item.name);
	});
	const pool = usable.length ? usable : candidates;
	const privateIp = pool.find(function (item) {
		return PRIVATE_IPV4_RE.test(item.address);
	});
	return (privateIp || pool[0] || {}).address || "";
}

/*启动横幅里展示的服务信息：按当前命令实际启动的前端 / 后端组合生成*/
function startupInfo() {
	const hasBackend = Boolean(backendKey);
	const hasFrontend = !backendOnly;
	const backendBase = "http://" + backendConnectHost + ":" + backendPort;
	const ip = hasFrontend ? localIp() : "";
	return {
		backend: hasBackend ? (BACKEND_LABELS[backendKey] || backendKey) : "未启动（仅前端）",
		mode: isDist ? "生产模式" : "开发模式",
		backendUrl: hasBackend ? backendBase : "未启动（仅前端）",
		apiUrl: hasBackend ? backendBase + backendUrlPath : "未启动（仅前端）",
		frontendUrl: hasFrontend ? "http://127.0.0.1:" + frontendPort + "/" : "未启动（仅后端）",
		frontendIpUrl: hasFrontend ? (ip ? "http://" + ip + ":" + frontendPort + "/" : "未检测到") : "未启动（仅后端）"
	};
}

/*启动前端前先等后端端口监听：避免 Vite 先监听时旧页面刷新请求接口，代理连不到还在编译的后端而报 ECONNREFUSED*/
async function waitBackendBeforeFrontend() {
	const deadline = Date.now() + STARTUP_TIMEOUT_MS;
	let logged = false;
	while (Date.now() < deadline) {
		if (shuttingDown) return false;
		if (await portOpen(backendPort)) return true;
		if (!logged) {
			logged = true;
			console.log("[start] 等待后端就绪（端口 " + backendPort + "）…");
		}
		await sleep(STARTUP_POLL_MS);
	}
	return false;
}

/*等前端和后端都真正监听后，才在启动流程的最后阶段输出启动信息卡并打开浏览器；
   便携运行时下载、服务启动都在调用这里之前完成，超时 / 端口未就绪 / 子进程提前退出都不会输出启动卡片*/
async function waitStartupAndReport() {
	const needFrontend = !backendOnly;
	const needBackend = !!backendKey;
	let frontendReady = !needFrontend;
	let backendReady = !needBackend;
	let waitingLogged = false;
	/*首次编译 Rust / Java 可能较慢，最多等 10 分钟；任一子进程退出会触发 shutdown，这里立即返回*/
	const deadline = Date.now() + STARTUP_TIMEOUT_MS;
	while (Date.now() < deadline) {
		if (shuttingDown) return;
		/*前端与后端并行探测，不把两边的超时叠加；已就绪的一侧不再重复建连探测*/
		const ready = await Promise.all([
			frontendReady ? true : portOpen(frontendPort),
			backendReady ? true : portOpen(backendPort)
		]);
		frontendReady = ready[0];
		backendReady = ready[1];
		if (frontendReady && backendReady) break;
		if (needBackend && needFrontend && frontendReady && !waitingLogged) {
			waitingLogged = true;
			console.log("[start] 等待后端就绪（端口 " + backendPort + "）…");
		}
		await sleep(STARTUP_POLL_MS);
	}
	if (shuttingDown) return;
	/*没有真正启动成功（超时 / 端口未就绪）不显示启动信息卡，避免看起来像启动成功*/
	if ((needFrontend && !frontendReady) || (needBackend && !backendReady)) {
		const missing = [];
		if (needFrontend && !frontendReady) missing.push("前端端口 " + frontendPort);
		if (needBackend && !backendReady) missing.push("后端端口 " + backendPort);
		console.error("[start] 启动未完成：" + missing.join("、") + " 仍未就绪，请检查上面的日志");
		/*超时后清掉仍在运行的子进程，避免脚本看起来没退出又占着端口*/
		shutdown(1);
		return;
	}
	/*等 Vite / 后端把启动日志刷完再整块输出，避免日志插进卡片把排版冲乱*/
	await sleep(STARTUP_BANNER_DELAY_MS);
	if (shuttingDown) return;
	printStartupBanner(startupInfo());
	if (cli.open && needFrontend) {
		openBrowser("http://127.0.0.1:" + frontendPort + "/");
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

/*macOS / Linux 系统 Maven 所在目录：MVN_BIN -> MAVEN_HOME -> 常见安装目录 -> PATH（便携版由 ensureMavenHome 优先处理）*/
function findPosixMavenHome() {
	const bins = [];
	if (process.env.MVN_BIN) bins.push(process.env.MVN_BIN);
	if (process.env.MAVEN_HOME) bins.push(path.join(process.env.MAVEN_HOME, "bin", "mvn"));
	for (const dir of mavenInstallDirs()) bins.push(path.join(dir, "bin", "mvn"));
	bins.push("/opt/homebrew/opt/maven/bin/mvn", "/usr/local/opt/maven/bin/mvn", "/usr/share/maven/bin/mvn");
	const fromPath = findInPath(process.env, "mvn");
	if (fromPath) bins.push(fromPath);
	for (const bin of bins) {
		if (!isFile(bin)) continue;
		const home = path.dirname(path.dirname(bin));
		if (isMavenHome(home)) return home;
	}
	return "";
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
			return PLEXUS_JAR_RE.test(name);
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
	let text = "";
	try {
		text = fs.readFileSync(path.join(backendCwd, ".mvn", "wrapper", "maven-wrapper.properties"), "utf8");
	} catch {
		return result;
	}
	for (const line of text.split(LINE_SPLIT_RE)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const index = trimmed.indexOf("=");
		if (index <= 0) continue;
		const key = trimmed.slice(0, index).trim();
		const value = trimmed.slice(index + 1).trim();
		if (key === "distributionUrl" && value) result.url = value;
		else if (key === "distributionSha256Sum" && value) result.sha256 = value;
	}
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

/*没有 Maven 时把便携版下载解压到 runtime/java/maven-<版本>，全程走 Node + 系统 tar，不执行批处理脚本*/
async function downloadPortableMaven(maven) {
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

/*Maven 目录：runtime/java/maven-<版本> 便携版优先（与 JDK 并列），其次系统 Maven，都没有就下载便携版*/
async function ensureMavenHome(backendCwd) {
	const maven = mavenLayout(backendCwd);
	if (isMavenHome(maven.home)) return maven.home;
	const system = isWin ? findWindowsMavenHome() : findPosixMavenHome();
	if (system) return system;
	return downloadPortableMaven(maven);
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

/*Maven 参数空白判断正则：提到模块级，避免逐字符复用字面量每次都新建正则*/
const WHITESPACE_RE = /\s/;

/*按 shell / mvn.cmd 的规则拆 MAVEN_OPTS 这类用空格分隔的 JVM 参数，支持双引号包住带空格的路径*/
function splitCommandLine(value) {
	const result = [];
	const text = String(value || "");
	let current = "";
	let quote = "";
	for (let i = 0; i < text.length; i++) {
		const ch = text.charAt(i);
		if (quote) {
			if (ch === quote) quote = "";
			else current += ch;
		} else if (ch === '"' || ch === "'") {
			quote = ch;
		} else if (WHITESPACE_RE.test(ch)) {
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
		for (const line of fs.readFileSync(jvmConfig, "utf8").split(LINE_SPLIT_RE)) {
			const trimmed = line.trim();
			if (trimmed && !trimmed.startsWith("#")) args.push(...splitCommandLine(trimmed));
		}
	}
	for (const key of ["MAVEN_OPTS", "MAVEN_DEBUG_OPTS"]) {
		if (javaEnv[key]) args.push(...splitCommandLine(javaEnv[key]));
	}
	let classworlds = "";
	const bootDir = path.join(mavenHome, "boot");
	try {
		const jar = fs.readdirSync(bootDir).find(function (name) {
			return PLEXUS_JAR_RE.test(name);
		});
		if (jar) classworlds = path.join(bootDir, jar);
	} catch (error) {
		throw new Error("Maven 目录缺少 boot/plexus-classworlds-*.jar：" + mavenHome + "（" + error.message + "）");
	}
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
const BACKENDS = Object.assign(Object.create(null), {
	php: {
		prepare: function () { return ensureRuntime("php"); },
		launch: function (runtime) {
			const cache = backendCache("php");
			const entryPath = path.resolve(backendOptions.dir, backendOptions.entry);
			console.log("[php] PHP 接口服务已启动（" + runtime + "）");
			console.log("[php] 接口地址：http://" + backendConnectHost + ":" + backendPort + backendUrlPath);
			run("php", runtime, phpServerArgs(backendPort, runtime),
				withTempEnv({ ...process.env, PHP_BIN: runtime, SHEARPHOTO_ENTRY: entryPath, SHEARPHOTO_VITE_PROXY_PASH: backendUrlPath }, cache.tmp), backendOptions.dir);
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
			const env = withTempEnv(javaEnv, cache.tmp);
			let mavenHome;
			try {
				mavenHome = await ensureMavenHome(backendCwd);
			} catch (error) {
				console.error("[java] " + error.message);
				shutdown(1);
				return;
			}
			if (isWin) {
				/*不走 mvn.cmd / mvnw.cmd：批处理收到 Ctrl+C 会让 cmd.exe 弹出“终止批处理操作吗(Y/N)?”*/
				run("java", findJavaExe(javaEnv), mavenJavaArgs(javaEnv, mavenHome, backendCwd, mavenArgs), env, backendCwd);
				return;
			}
			/*-B 关闭 Maven 的交互式传输进度，-Dstyle.color=never 去掉颜色码，方便把下载日志压成一行进度*/
			const mvn = path.join(mavenHome, "bin", "mvn");
			ensureExecutable(mvn);
			run("java", mvn, ["-B", "-Dstyle.color=never"].concat(mavenArgs), env, backendCwd, pipeMavenOutput);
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
			if (!(await warmUpAspx(backendPort, backendUrlPath))) {
				console.log("[aspx] 页面预热未完成，首次请求可能会稍慢");
			}
		}
	}
});

async function main() {
	if (!checkNodeVersion()) process.exit(1);

	/*ASPX 只能在 Windows 上跑，先判掉：否则 macOS / Linux 会先白跑一遍 npm ci。
	  IIS Express 本身在下面按需引导（系统装了就用，没装就解包官方 MSI 到 runtime/）*/
	if (backendKey === "aspx" && !isWin) {
		console.error("[aspx] ASPX 版只能在 Windows 上运行（需要 IIS Express + .NET Framework 4.8），当前系统不会启动。");
		process.exit(1);
	}

	/*未知后端直接提示可选值，避免什么服务都没启动却静默退出*/
	const backendEntry = backendKey ? BACKENDS[backendKey] : null;
	if (backend && (!backendEntry || !backendConfig)) {
		console.error("[start] 未知后端：" + backend + "（可选 " + Object.keys(BACKENDS).join(" / ") + "）");
		process.exit(1);
	}
	if (backendOptions) {
		const entryFile = path.resolve(backendOptions.dir, backendOptions.entry);
		if (!fs.existsSync(entryFile)) {
			console.error("[start] 找不到后端运行文件：" + entryFile + "（请检查 SETTINGS.backendLang." + backendKey + ".entry）");
			process.exit(1);
		}
	}

	/*按本次命令范围清理会阻碍启动的旧端口与残留进程：dev 只清前端 dev，后端命令只清对应后端，
	  后端+dev/dist 才同时清前后端；放在 npm ci 之前，避免旧进程占着端口或文件锁导致新启动失败*/
	stopServices({
		backend: backendKey,
		backendOnly: backendOnly,
		dist: isDist,
		frontendPort: frontendPort,
		backendPort: backendKey ? backendPort : 0
	});

	/*所有启动命令（含 --backend-only）首次运行都自动 npm ci，不允许因缺少依赖在启动阶段报错*/
	if (!(await ensureDependencies())) process.exit(1);

	/*包来源自检：is-shearphoto-node_modules=true 时必须已经装好正式包（shearphoto-npm），提前报错，不让 Vite 半路失败*/
	if (!backendOnly) {
		if (useNpmPackage) {
			const info = npmPackageInfo();
			if (!info) {
				console.error("[start] 找不到 node_modules 里的 shearphoto（shearphoto-npm），请先在仓库根目录执行 npm install");
				process.exit(1);
			}
			console.log("[start] 包来源：node_modules 里的 shearphoto@" + info.version + "（" + path.relative(root, info.entry) + "）");
		} else {
			console.log("[start] 包来源：工作区 " + (isDist ? SETTINGS.packageDist : SETTINGS.packageEntry));
		}
	}

	/*端口自检：已按当前命令范围清理目标端口，这里仍被占用说明是清不掉的外部进程，给出明确提示；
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

	/*后端：可选；与前端同时启动时先等后端端口监听，再启动 Vite*/
	if (backendEntry) {
		const backendCwd = backendOptions.dir;
		await backendEntry.launch(prepared, backendCwd);
		if (!backendOnly && !shuttingDown) {
			const backendReady = await waitBackendBeforeFrontend();
			if (shuttingDown) return;
			if (!backendReady) {
				console.error("[start] 启动未完成：后端端口 " + backendPort + " 仍未就绪，请检查上面的日志");
				shutdown(1);
				return;
			}
		}
		if (shuttingDown) return;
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
				/*是否构建工作区 packages/shearphoto 由 appConfig.js 的 is-shearphoto-node_modules 决定*/
				await exec(npm.command, npm.args.concat(["run", "build"]));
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
			run("frontend", process.execPath, [viteBin, "--port", String(frontendPort)], frontendEnv, frontendCwd);
		}
	}

	/*所有启动命令都等服务就绪后输出启动信息卡（前端命令此时再打开浏览器）*/
	if (!shuttingDown) {
		await waitStartupAndReport();
	}
}

main().catch(function (error) {
	console.error("[start] " + error.message);
	shutdown(1);
});
