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
 *   node tools/start.mjs aspx     前端 + C# ASPX 后端（仅 Windows，需要 IIS Express）
 *   node tools/start.mjs --dist   构建后预览生产产物
 *   node tools/start.mjs php --dist   构建后预览生产产物 + PHP 后端（其它后端同理）
 *   node tools/start.mjs php --backend-only   只启动 PHP 后端，不启前端（其它后端同理）
 *   node tools/start.mjs --pkg npm   前端改消费 npm 安装的正式包（apps/shearphoto 依赖 shearphoto-npm，npm install 即可）
 *   node tools/start.mjs php --pkg npm   + PHP 后端；任何后端 / --dist 都可以叠加 --pkg npm
 *
 * 端口、监听地址、各后端运行目录等设置只在 apps/shearphoto/settings.js 的 SETTINGS 里改。
 * --dist 先完整构建一次，再启动 preview 预览生产产物（端口取 SETTINGS.preview.port），后端照常启动；
 *   构建失败会直接停止，不会拿旧产物充数。
 * --backend-only 跳过前端相关的依赖自检、端口检查、构建和启动，只跑后端；
 *   不会结束已经在跑的前端，适合前端已经另开一个终端时单独重启后端。
 *
 * 启动前会先停止本项目已有的 web 服务（前端 / PHP / Java / Python / Node.js / Go / Rust），避免端口冲突。
 * PHP / Go / Python / JDK 运行时由 tools/toolchain.mjs 引导：系统装了就直接用；没装会先询问，
 *   确认后下载官方便携版到仓库根目录的 runtime/，所以 Windows / macOS / Linux 都只需要这一条命令。
 *   可用 PHP_BIN / GO_BIN / PYTHON_BIN / JAVA_HOME 指定，SHEARPHOTO_PORTABLE=1 强制用便携版，
 *   SHEARPHOTO_INSTALL=1 非交互终端也直接下载，SHEARPHOTO_NO_DOWNLOAD=1 禁用下载。
 * Rust 没有官方便携包，同样由 toolchain.mjs 引导：没装 cargo 时下载官方 rustup-init，
 *   把 stable 工具链以 minimal profile 装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）；
 *   可用 CARGO_BIN 指定 cargo 路径。
 * Maven 可选：优先读 MVN_BIN / MAVEN_HOME，再探测常见安装目录和 PATH；都没装时用项目自带的 mvnw。
 * Node.js 后端直接用当前 node 进程运行，不需要额外环境。
 * 各后端的运行环境设置放在 runtime/<后端>/config/ 下：runtime/php/config/php.ini、runtime/python/config/python.env、
 *   runtime/node/config/node.env、runtime/go/config/go.env、runtime/dotnet/config/dotnet.env、runtime/java/config/java.env、
 *   runtime/rust/config/rust.env、runtime/aspx/config/aspx.env，
 *   启动时自动读取并注入；文件缺失会自动生成，改完重新执行命令生效。
 * ASPX 的动态编译缓存由启动脚本指到 runtime/aspx/cache（通过 TEMP / TMP），后端源码目录不会产生文件。
 * 任一子进程退出都会停止其余服务；Ctrl+C / Ctrl+Z / 关闭终端都会整组结束所有后端进程，不留残留。
 * 前端就绪后自动打开浏览器（地址取 SETTINGS.frontend.port，SETTINGS.openBrowser 可关闭）；
 *   带后端时会等后端端口也可连接后再打开，避免首次编译期间页面请求接口出现代理失败。
 * 首次运行自检：Node 版本不够会直接提示升级；前端依赖没装会自动执行 npm ci。
 * 临时参数（不改 SETTINGS）：--port 9631 临时换前端端口，--no-open 不自动打开浏览器。
 */
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { ensureCargo, ensureJdk, ensureRuntime } from "./toolchain.mjs";
import { runtimeEnv } from "./runtime-env.mjs";
import { SETTINGS, projectRoot as root } from "./settings.mjs";

/*脚本里允许 py、c# 这些写法，内部统一成 SETTINGS.backendDir 的键*/
const BACKEND_ALIASES = { py: "python", "c#": "csharp" };
/*需要自动引导运行时的后端；aspx 与 rust 单独处理*/
const BACKEND_RUNTIME = { php: "php", go: "go", python: "python", java: "jdk", csharp: "dotnet" };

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
/*包来源：默认工作区 packages/shearphoto；--pkg npm 时改消费 apps/shearphoto 依赖的正式包 shearphoto-npm*/
const useNpmPackage = cli.pkg === "npm";
const requireFromApp = createRequire(path.join(root, SETTINGS.frontendDir, "package.json"));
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
/*前端端口：开发用 SETTINGS.frontend，预览生产产物用 SETTINGS.preview，命令行 --port 可临时覆盖*/
const frontendPort = cli.port || (isDist ? SETTINGS.preview.port : SETTINGS.frontend.port);
const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";
/*Windows 的 Program Files 可能在别的盘，统一从环境变量取根目录，不写死 C:\Program Files*/
const winProgramRoots = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.ProgramW6432].filter(Boolean);

const rootPackage = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const frontendPackage = JSON.parse(fs.readFileSync(path.join(root, SETTINGS.frontendDir, "package.json"), "utf8"));
const requiredNode = /(\d+)\.(\d+)\.(\d+)/.exec(rootPackage.engines.node).slice(1).map(Number);
/*前端跑起来必需的依赖直接从两个 package.json 取，不另外维护清单*/
const REQUIRED_PACKAGES = Array.from(new Set(
	Object.keys(frontendPackage.dependencies)
		.concat(Object.keys(frontendPackage.devDependencies), Object.keys(rootPackage.devDependencies))
));

const children = [];
let shuttingDown = false;

function sleep(ms) {
	return new Promise(function (resolve) {
		setTimeout(resolve, ms);
	});
}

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

/*列出目录下的子目录名；目录不存在或无权限时返回空数组*/
function listDirs(dir) {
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

/*返回第一个存在的路径，没有就返回空字符串*/
function firstExisting(paths) {
	for (const item of paths) {
		if (item && fs.existsSync(item)) return item;
	}
	return "";
}

/*Windows 上 .cmd / .bat 必须经 shell 启动（Node 18.20.2+ 的安全限制）；命令和参数补引号，路径含空格也不会断开*/
function shellCommand(cmd, args) {
	if (!isWin || !/\.(cmd|bat)$/i.test(cmd)) return { command: cmd, args: args, shell: false };
	const quote = function (value) {
		return '"' + String(value).replace(/"/g, '""') + '"';
	};
	return { command: quote(cmd), args: args.map(quote), shell: true };
}

/*异步执行并等结果，失败抛给调用方处理（npm ci / 构建 / 同步核心 / 停止旧服务）；
  进程也登记到 children：独立进程组 + 不接 stdin，Ctrl+C / Ctrl+Z 时能立刻整组结束，不留构建残留*/
function exec(cmd, args) {
	return new Promise(function (resolve, reject) {
		const target = shellCommand(cmd, args);
		const child = spawn(target.command, target.args, {
			cwd: root,
			stdio: ["ignore", "inherit", "inherit"],
			shell: target.shell,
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

/*命令能否直接执行（用于判断 PATH 里是否装了该工具）*/
function canRun(cmd, args) {
	const target = shellCommand(cmd, args);
	try {
		execFileSync(target.command, target.args, { stdio: "ignore", shell: target.shell });
		return true;
	} catch {
		return false;
	}
}

function run(label, cmd, args, env, cwd) {
	const target = shellCommand(cmd, args);
	const child = spawn(target.command, target.args, {
		cwd: cwd,
		/*不接 stdin：Vite 等工具在独立进程组里读终端会被 SIGTTIN 停住；日志照常继承输出*/
		stdio: ["ignore", "inherit", "inherit"],
		env: env,
		shell: target.shell,
		/*每个服务独立成组，退出时整组结束，所有后端（含 npm -> vite、cargo -> 二进制）都不会残留*/
		detached: !isWin
	});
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
}

/*前端端口是否已可连接*/
function portOpen(port) {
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

/*调系统默认浏览器打开地址；失败静默，不影响服务*/
function openBrowser(url) {
	const cmd = isWin ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
	const args = isWin ? ["/c", "start", "", url] : [url];
	try {
		const child = spawn(cmd, args, { stdio: "ignore", detached: true });
		child.once("error", function () {});
		child.unref();
	} catch {}
}

/*等 Vite 和后端都真正监听后再打开，避免浏览器先于服务启动看到连接失败；
   带后端时一并等后端端口：Rust / Java 等首次编译可能要几十秒，提前打开页面会出现代理失败*/
async function openFrontendWhenReady() {
	if (!cli.open) return;
	const url = "http://127.0.0.1:" + frontendPort + "/";
	const needBackend = !!backendKey;
	let frontendReady = false;
	let backendReady = false;
	let waitingLogged = false;
	for (let i = 0; i < 600; i++) {
		frontendReady = await portOpen(frontendPort);
		backendReady = needBackend ? await portOpen(SETTINGS.backend.port) : true;
		if (frontendReady && backendReady) {
			openBrowser(url);
			console.log((isDist ? "[preview] 生产预览：" : "[dev] Vue 脚手架：") + url);
			return;
		}
		if (needBackend && frontendReady && !waitingLogged) {
			waitingLogged = true;
			console.log("[start] 等待后端就绪（端口 " + SETTINGS.backend.port + "）…");
		}
		await sleep(200);
	}
	/*后端超过两分钟仍未就绪也先把页面打开，避免一直卡在等待；后端进度看终端输出*/
	if (frontendReady) {
		openBrowser(url);
		console.log((isDist ? "[preview] 生产预览：" : "[dev] Vue 脚手架：") + url);
		console.log("[start] 后端端口 " + SETTINGS.backend.port + " 仍未就绪，请检查终端里的后端日志");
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

function missingPackages() {
	return REQUIRED_PACKAGES.filter(function (name) {
		return !fs.existsSync(path.join(root, "node_modules", name, "package.json"));
	});
}

/*前端依赖没装就自动 npm ci；装完再核对一次，避免 npm 静默失败*/
async function ensureDependencies() {
	const missing = missingPackages();
	if (!missing.length) return true;
	console.log("[setup] 检测到前端依赖未安装（缺少 " + missing.join("、") + "），先执行 npm ci …");
	try {
		await exec(npm, ["ci"]);
	} catch {
		console.error("[setup] npm ci 执行失败：请检查网络后重试，或手动在仓库根目录执行 npm ci。");
		return false;
	}
	const still = missingPackages();
	if (still.length) {
		console.error("[setup] 依赖安装后仍缺少 " + still.join("、") + "，请手动执行 npm ci。");
		return false;
	}
	return true;
}

/*查找 Maven：MVN_BIN -> MAVEN_HOME -> 常见安装目录的任意 apache-maven-* -> PATH -> 项目自带的 mvnw*/
function findMvn() {
	const mvnName = isWin ? "mvn.cmd" : "mvn";
	const explicit = firstExisting([
		process.env.MVN_BIN,
		process.env.MAVEN_HOME ? path.join(process.env.MAVEN_HOME, "bin", mvnName) : ""
	]);
	if (explicit) return explicit;

	/*常见安装目录下的任意 apache-maven-* 版本，按目录名倒序优先较新的*/
	const installs = [];
	const mavenBases = [os.homedir(), "/opt", "/usr/local", "/usr/share"];
	for (const root of winProgramRoots) mavenBases.push(path.join(root, "Apache"));
	for (const base of mavenBases) {
		for (const name of listDirs(base)) {
			if (/^apache-maven-/i.test(name)) installs.push(path.join(base, name));
		}
	}
	installs.sort().reverse();
	const installed = firstExisting(installs.map(function (dir) {
		return path.join(dir, "bin", mvnName);
	}).concat([
		"/opt/homebrew/opt/maven/bin/mvn",
		"/usr/local/opt/maven/bin/mvn",
		"/usr/share/maven/bin/mvn"
	], winProgramRoots.map(function (root) {
		return path.join(root, "Apache", "maven", "bin", mvnName);
	})));
	if (installed) return installed;

	/*PATH 里装了 Maven 就直接用；都没装时退回项目自带的 Maven Wrapper（首次会联网下载 Maven）*/
	if (canRun(mvnName, ["-v"])) return mvnName;
	return path.join(root, SETTINGS.backendDir.java, isWin ? "mvnw.cmd" : "mvnw");
}

/*查找 IIS Express：IIS_EXPRESS_BIN -> Program Files 下的常见安装目录*/
function findIisExpress() {
	return firstExisting([
		process.env.IIS_EXPRESS_BIN
	].concat(winProgramRoots.map(function (root) {
		return path.join(root, "IIS Express", "iisexpress.exe");
	})));
}

/*Go 的编译 / 模块 / 临时缓存统一放 runtime/go，后端源码目录不会多出文件；
  其余运行时用各自目录下的配置文件（pom.xml / Directory.Build.props / .cargo/config.toml）指定缓存位置*/
function goCacheEnv(env) {
	const dir = path.join(root, "runtime", "go");
	const tmp = path.join(dir, "tmp");
	fs.mkdirSync(tmp, { recursive: true });
	return { ...env, GOCACHE: path.join(dir, "cache"), GOMODCACHE: path.join(dir, "mod"), GOTMPDIR: tmp };
}

async function main() {
	if (!checkNodeVersion()) process.exit(1);

	/*ASPX 的前置条件（Windows + IIS Express）先判：否则 macOS / Linux 或没装 IIS 的机器会先白跑一遍 npm ci，
	  几分钟后才告诉你跑不起来*/
	let iisExpress;
	if (backendKey === "aspx") {
		if (!isWin) {
			console.error("[aspx] ASPX 版只能在 Windows 上运行（需要 IIS Express + .NET Framework 4.8），当前系统不会启动。");
			process.exit(1);
		}
		iisExpress = findIisExpress();
		if (!iisExpress) {
			console.error("[aspx] 未找到 IIS Express：ASPX 依赖系统的 IIS Express + .NET Framework 4.8（官方没有绿色版，runtime/ 里装不了），" +
				"请先安装（通常随 Visual Studio 安装），或用 IIS_EXPRESS_BIN 指定 iisexpress.exe 后重试。");
			process.exit(1);
		}
	}

	if (!backendOnly && !(await ensureDependencies())) process.exit(1);

	/*未知后端直接提示可选值，避免什么服务都没启动却静默退出*/
	if (backend && !SETTINGS.backendDir[backendKey]) {
		console.error("[start] 未知后端：" + backend + "（可选 " + Object.keys(SETTINGS.backendDir).join(" / ") + "）");
		process.exit(1);
	}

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

	/*后端运行时：系统装了就用，没装就下载便携版；失败时直接退出，不动现有服务*/
	const runtimeName = BACKEND_RUNTIME[backendKey];
	let runtime;
	if (runtimeName) {
		try {
			runtime = runtimeName === "jdk" ? await ensureJdk() : await ensureRuntime(runtimeName);
		} catch (error) {
			console.error("[" + backend + "] " + error.message);
			process.exit(1);
		}
	}

	/*Rust 与其它后端一样自动引导：系统装了 cargo 就直接用，没装就下载官方 rustup 装进 runtime/；
	  失败时提前退出，不动现有服务*/
	let cargo;
	if (backendKey === "rust") {
		try {
			cargo = await ensureCargo();
		} catch (error) {
			console.error("[rust] " + error.message);
			process.exit(1);
		}
	}

	/*先停止本项目已有的 web 服务，再启动；纯后端模式不动正在运行的前端，只保证后端端口可用*/
	if (!backendOnly) {
		try {
			await exec(process.execPath, [path.join(root, "tools/stop-servers.mjs")]);
		} catch {}
		await sleep(300);
	}

	/*端口自检：stop 之后仍被占用，说明是别的程序；不去强杀，直接提示*/
	if (!backendOnly && await portOpen(frontendPort)) {
		console.error("[setup] " + (isDist ? "预览" : "前端") + "端口 " + frontendPort + " 已被其他程序占用：请关闭它，或在 apps/shearphoto/settings.js 的 " +
			(isDist ? "SETTINGS.preview.port" : "SETTINGS.frontend.port") + " 换一个端口（临时可用 --port）。");
		process.exit(1);
	}
	if (backendKey && await portOpen(SETTINGS.backend.port)) {
		console.error("[setup] 后端端口 " + SETTINGS.backend.port + " 已被其他程序占用：请关闭它，或同步修改 SETTINGS.backend.port 与该后端配置文件里的 port。");
		process.exit(1);
	}

	/*前端：开发模式先同步包内静态图片再启动 Vite dev；--dist 先完整构建，再启动 preview 预览生产产物；
	  --backend-only 跳过整个前端段*/
	if (!backendOnly) {
		const frontendEnv = backendKey === "aspx" ? { ...process.env, SHEARPHOTO_ASPX: "1" } : process.env;
		const frontendCwd = path.join(root, SETTINGS.frontendDir);
		if (isDist) {
			console.log("[build] 构建生产产物");
			try {
				/*npm 模式只构建演示站本身（消费正式包），不重新构建工作区里的包*/
				await exec(npm, useNpmPackage ? ["run", "build:npm", "-w", "shearphoto-playground"] : ["run", "build"]);
			} catch {
				console.error("[build] 生产构建失败，停止启动");
				shutdown(1);
				return;
			}
			run("preview", npm, ["run", "preview", "--", "--port", String(frontendPort)], frontendEnv, frontendCwd);
		} else {
			const devArgs = ["run", "dev", "--", "--port", String(frontendPort)];
			if (useNpmPackage) devArgs.push("--mode", "npm");
			run("frontend", npm, devArgs, frontendEnv, frontendCwd);
		}
		/*前端与后端端口都就绪后再打开浏览器；后端在下面按分支并行启动*/
		openFrontendWhenReady();
	}

	/*后端：可选*/
	if (backendKey) {
		const backendCwd = path.join(root, SETTINGS.backendDir[backendKey]);
		if (backendKey === "php") {
			run("php", process.execPath, [path.join(root, "tools/php-server.mjs")], { ...process.env, PHP_BIN: runtime }, root);
		} else if (backendKey === "java") {
			const javaEnv = runtimeEnv("java");
			if (runtime) {
				javaEnv.JAVA_HOME = runtime;
				javaEnv.PATH = path.join(runtime, "bin") + path.delimiter + javaEnv.PATH;
			}
			run("java", findMvn(), ["spring-boot:run"], javaEnv, backendCwd);
		} else if (backendKey === "python") {
			run("python", runtime, ["shearphoto.py"], runtimeEnv("python"), backendCwd);
		} else if (backendKey === "node") {
			run("node", process.execPath, ["shearphoto.mjs"], runtimeEnv("node"), backendCwd);
		} else if (backendKey === "go") {
			run("go", runtime, ["run", "."], goCacheEnv(runtimeEnv("go")), backendCwd);
		} else if (backendKey === "csharp") {
			run("csharp", runtime, ["run"], runtimeEnv("dotnet"), backendCwd);
		} else if (backendKey === "rust") {
			run("rust", cargo.path, ["run"], { ...runtimeEnv("rust"), ...cargo.env }, backendCwd);
		} else if (backendKey === "aspx") {
			/*站点根设为 SETTINGS.backendDir.aspx：页面与 web.config 都在这个目录，Vite 把统一接口地址重写到该页面。
			  IIS Express 以当前用户运行，ASP.NET 动态编译的临时文件按 TEMP 落盘；这里统一指到 runtime/aspx/cache，
			  缓存跟着仓库走，删掉下次启动自动重建，后端源码目录不会多出文件*/
			const aspxCache = path.join(root, "runtime/aspx/cache");
			fs.mkdirSync(aspxCache, { recursive: true });
			run("aspx", iisExpress, ["/path:" + path.join(root, SETTINGS.backendDir.aspx), "/port:" + SETTINGS.backend.port],
				{ ...runtimeEnv("aspx"), TEMP: aspxCache, TMP: aspxCache }, backendCwd);
		}
	}
}

main().catch(function (error) {
	console.error("[start] " + error.message);
	shutdown(1);
});
