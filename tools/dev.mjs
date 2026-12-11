#!/usr/bin/env node
/**
 * 一键启动前端 Vue 脚手架（apps/playground），可选同时启动后端。
 *
 * 用法：
 *   node tools/dev.mjs          只启动前端（Vite 5173）
 *   node tools/dev.mjs php      前端 + PHP 后端（8765）
 *   node tools/dev.mjs java     前端 + Java 后端（8080）
 *   node tools/dev.mjs python   前端 + Python 后端（8080）
 *   node tools/dev.mjs node     前端 + Node.js 后端（8080）
 *
 * 启动前会先停止本项目已有的 web 服务（前端 / PHP / Java / Python / Node.js），避免端口冲突。
 * Java 需要 JDK 17+：优先读 JAVA_HOME，再探测各系统常见安装目录和 IDE 自带 JBR，找不到就交给 PATH 的 java。
 * Maven 可选：优先读 MVN_BIN / MAVEN_HOME，再探测常见安装目录和 PATH；都没装时用项目自带的 mvnw。
 * Python 需要 Python 3.8+：优先读 PYTHON_BIN，否则用系统 PATH 的 python3 / python。
 * Node.js 后端直接用当前 node 进程运行，不需要额外环境。
 * 任一子进程退出都会停止其余服务；Ctrl+C 会一起结束。
 */
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backend = process.argv[2] || "";
const isWin = process.platform === "win32";
const npm = isWin ? "npm.cmd" : "npm";

const children = [];
let shuttingDown = false;

function sleep(ms) {
	return new Promise(function (resolve) {
		setTimeout(resolve, ms);
	});
}

function shutdown(code) {
	if (shuttingDown) return;
	shuttingDown = true;
	for (const child of children) {
		if (!child.killed) {
			try {
				child.kill("SIGTERM");
			} catch {}
		}
	}
	setTimeout(function () {
		for (const child of children) {
			try {
				child.kill("SIGKILL");
			} catch {}
		}
		process.exit(code === null ? 0 : code);
	}, 500);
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
		cwd: cwd || root,
		stdio: "inherit",
		env: env || process.env,
		shell: target.shell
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

/*查找 JDK：JAVA_HOME -> 各系统常见安装目录和 IDE 自带 JBR -> 交给 PATH 的 java*/
function findJavaHome() {
	const javaBin = isWin ? "java.exe" : "java";
	const homes = [];
	if (process.env.JAVA_HOME) homes.push(process.env.JAVA_HOME);
	if (process.platform === "darwin") {
		homes.push(
			"/Applications/Android Studio.app/Contents/jbr/Contents/Home",
			"/Applications/IntelliJ IDEA.app/Contents/jbr/Contents/Home",
			"/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home",
			"/usr/local/opt/openjdk/libexec/openjdk.jdk/Contents/Home"
		);
		for (const name of listDirs("/Library/Java/JavaVirtualMachines")) {
			homes.push(path.join("/Library/Java/JavaVirtualMachines", name, "Contents", "Home"));
		}
	} else if (isWin) {
		const bases = [
			"C:\\Program Files\\Java",
			"C:\\Program Files\\Eclipse Adoptium",
			"C:\\Program Files\\Microsoft",
			"C:\\Program Files\\Amazon Corretto",
			"C:\\Program Files\\JetBrains"
		];
		for (const base of bases) {
			for (const name of listDirs(base)) {
				const dir = path.join(base, name);
				/*JetBrains 系 IDE 的 JDK 在 jbr 子目录，其余安装包直接就是 JDK 根目录*/
				homes.push(fs.existsSync(path.join(dir, "bin", javaBin)) ? dir : path.join(dir, "jbr"));
			}
		}
		homes.push("C:\\Program Files\\Android\\Android Studio\\jbr");
	} else {
		for (const base of ["/usr/lib/jvm", "/opt/java", "/opt/jdk", path.join(os.homedir(), ".sdkman/candidates/java")]) {
			for (const name of listDirs(base)) {
				homes.push(path.join(base, name));
			}
		}
	}
	for (const home of homes) {
		if (home && fs.existsSync(path.join(home, "bin", javaBin))) return home;
	}
	return "";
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
	for (const base of [os.homedir(), "/opt", "/usr/local", "/usr/share", "C:\\Program Files\\Apache"]) {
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
		"/usr/share/maven/bin/mvn",
		"C:\\Program Files\\Apache\\maven\\bin\\mvn.cmd"
	]));
	if (installed) return installed;

	/*PATH 里装了 Maven 就直接用；都没装时退回项目自带的 Maven Wrapper（首次会联网下载 Maven）*/
	if (canRun(mvnName, ["-v"])) return mvnName;
	return path.join(root, "shearphoto_common/server/java", isWin ? "mvnw.cmd" : "mvnw");
}

/*查找 Python：PYTHON_BIN -> PATH 的 python3 -> PATH 的 python*/
function findPython() {
	const candidates = [process.env.PYTHON_BIN, "python3", "python"];
	for (const candidate of candidates) {
		if (candidate && canRun(candidate, ["--version"])) return candidate;
	}
	return "python3";
}

async function main() {
	/*先停止本项目已有的 web 服务（前端 / PHP / Java / Python / Node.js），再启动*/
	try {
		execFileSync(process.execPath, [path.join(root, "tools/stop-servers.mjs")], { stdio: "inherit" });
	} catch {}
	await sleep(300);

	/*前端：先同步核心到 npm 包源码，再启动 Vue 脚手架（apps/playground，Vite 5173）*/
	try {
		const sync = shellCommand(npm, ["run", "sync"]);
		execFileSync(sync.command, sync.args, { cwd: root, stdio: "inherit", shell: sync.shell });
	} catch {
		console.error("[sync] 核心代码同步失败，停止启动");
		shutdown(1);
		return;
	}
	run("frontend", npm, ["run", "dev", "-w", "shearphoto-playground"]);

	/*后端：可选*/
	if (backend === "php") {
		run("php", process.execPath, [path.join(root, "tools/php-server.mjs")]);
	} else if (backend === "java") {
		const mvn = findMvn();
		const javaHome = findJavaHome();
		const env = { ...process.env };
		if (javaHome) {
			env.JAVA_HOME = javaHome;
			env.PATH = path.join(javaHome, "bin") + path.delimiter + (process.env.PATH || "");
		}
		run("java", mvn, ["spring-boot:run"], env, path.join(root, "shearphoto_common/server/java"));
	} else if (backend === "python" || backend === "py") {
		run("python", findPython(), ["server.py"], undefined, path.join(root, "shearphoto_common/server/python"));
	} else if (backend === "node") {
		run("node", process.execPath, ["server.mjs"], undefined, path.join(root, "shearphoto_common/server/node"));
	}

	process.on("SIGINT", function () {
		shutdown(0);
	});
	process.on("SIGTERM", function () {
		shutdown(0);
	});
}

main();
