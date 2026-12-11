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
 * Java 需要 JDK + Maven：优先读 JAVA_HOME / MAVEN_HOME / MVN_BIN，
 * 找不到时探测 Android Studio / IntelliJ IDEA 自带 JBR 和 ~/apache-maven-*。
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

function run(label, cmd, args, env, cwd) {
	const child = spawn(cmd, args, { cwd: cwd || root, stdio: "inherit", env: env || process.env });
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

/*查找 JDK：JAVA_HOME -> Android Studio / IDEA 自带 JBR -> 交给 PATH*/
function findJavaHome() {
	if (process.env.JAVA_HOME) return process.env.JAVA_HOME;
	if (process.platform === "darwin") {
		const candidates = [
			"/Applications/Android Studio.app/Contents/jbr/Contents/Home",
			"/Applications/IntelliJ IDEA.app/Contents/jbr/Contents/Home"
		];
		for (const dir of candidates) {
			if (fs.existsSync(path.join(dir, "bin", "java"))) return dir;
		}
	}
	return "";
}

/*查找 Maven：MVN_BIN -> MAVEN_HOME -> 家目录 apache-maven 的 bin 目录 -> PATH*/
function findMvn() {
	const mvnName = isWin ? "mvn.cmd" : "mvn";
	const candidates = [
		process.env.MVN_BIN,
		process.env.MAVEN_HOME ? path.join(process.env.MAVEN_HOME, "bin", mvnName) : "",
		path.join(os.homedir(), "apache-maven-3.9.9", "bin", mvnName)
	];
	for (const candidate of candidates) {
		if (candidate && fs.existsSync(candidate)) return candidate;
	}
	/*没有显式路径时交给 PATH 解析，避免 Homebrew / SDKMAN 安装的 Maven 被误判为未安装*/
	return mvnName;
}

/*查找 Python：PYTHON_BIN -> PATH 的 python3 -> PATH 的 python*/
function findPython() {
	const candidates = [process.env.PYTHON_BIN, "python3", "python"];
	for (const candidate of candidates) {
		if (!candidate) continue;
		try {
			execFileSync(candidate, ["--version"], { stdio: "ignore" });
			return candidate;
		} catch {}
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
		execFileSync(npm, ["run", "sync"], { cwd: root, stdio: "inherit" });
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
