#!/usr/bin/env node
/**
 * 跨平台启动演示用 PHP 内置服务器；启动前先释放占用的端口。
 *
 * 用法：npm run php-dev -- [端口]      默认取 SETTINGS.backend.port（与其它后端统一）
 * PHP 可执行文件：优先 PHP_BIN 环境变量，否则用系统 PATH 的 php。
 */
import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
import { findPhp, phpServerArgs, phpServerDir } from "./php-runtime.mjs";
import { SETTINGS } from "./settings.mjs";

const portArg = Number(process.argv[2]);
const port = Number.isInteger(portArg) && portArg > 0 && portArg < 65536 ? portArg : SETTINGS.backend.port;
const bin = findPhp();

function sleep(ms) {
	return new Promise(function (resolve) {
		setTimeout(resolve, ms);
	});
}

function portBusy(port) {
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

function pidsOnPort(port) {
	const isWin = process.platform === "win32";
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

/*启动前释放端口：结束占用该端口的进程并等待端口空闲*/
async function freePort(port) {
	const isWin = process.platform === "win32";
	const pids = Array.from(new Set(pidsOnPort(port))).filter(function (pid) {
		return Number(pid) > 0 && Number(pid) !== process.pid;
	});
	for (const pid of pids) {
		console.log("[php] 端口 " + port + " 被占用（PID " + pid + "），正在停止...");
		if (isWin) {
			try {
				execFileSync("taskkill", ["/PID", pid, "/T", "/F"], { stdio: "ignore" });
			} catch {}
		} else {
			try {
				process.kill(Number(pid), "SIGTERM");
			} catch {}
		}
	}
	for (let i = 0; i < 20; i++) {
		await sleep(100);
		if (!(await portBusy(port))) return;
	}
	if (!isWin) {
		for (const pid of pids) {
			try {
				process.kill(Number(pid), "SIGKILL");
			} catch {}
		}
		await sleep(300);
	}
}

async function main() {
	if (await portBusy(port)) {
		await freePort(port);
		if (await portBusy(port)) {
			console.error("[php] 端口 " + port + " 仍被占用，无法启动");
			process.exit(1);
		}
	}

	const child = spawn(bin, phpServerArgs(port), {
		cwd: phpServerDir,
		stdio: "inherit"
	});

	child.once("spawn", function () {
		console.log("[php] PHP 接口服务已启动（" + bin + "）");
		console.log("[php] 接口地址：http://127.0.0.1:" + port + "/api/shearphoto");
	});

	child.once("error", function (err) {
		if (err.code === "ENOENT") {
			console.error("[php] 未找到 PHP 环境：请先安装 PHP，或设置 PHP_BIN 指向 php 可执行文件后重试");
		} else {
			console.error("[php] 启动失败（" + bin + "）：" + err.message);
		}
		process.exit(1);
	});

	child.once("exit", function (code) {
		process.exit(code === null ? 0 : code);
	});

	let stopping = false;
	function stop(signal) {
		if (stopping) return;
		stopping = true;
		try {
			child.kill(signal);
		} catch {}
	}
	process.on("SIGINT", function () {
		stop("SIGINT");
	});
	process.on("SIGTERM", function () {
		stop("SIGTERM");
	});
}

main();
