#!/usr/bin/env node
/**
 * 环境体检：只读检查，不改文件、不启动服务。
 * 运行：npm run doctor
 */
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { SETTINGS, projectRoot as root } from "./settings.mjs";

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

function row(label, value) {
	console.log("  " + label.padEnd(18, " ") + value);
}

function exists(target) {
	return fs.existsSync(target);
}

const REQUIRED_PACKAGES = ["vite", "vue", "@vitejs/plugin-vue", "vite-plugin-image-optimizer"];
/*各运行时的环境文件（相对 runtime/），启动时缺失会自动生成*/
const ENV_FILES = [
	"php/config/php.ini",
	"python/config/python.env",
	"python/config/sitecustomize.py",
	"node/config/node.env",
	"go/config/go.env",
	"dotnet/config/dotnet.env",
	"java/config/java.env",
	"rust/config/rust.env",
	"aspx/config/aspx.env"
];

async function main() {
	console.log("ShearPhoto 环境体检（只读）");
	console.log("");

	console.log("Node.js");
	const required = (function () {
		try {
			const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
			return (pkg.engines && pkg.engines.node) || "未声明";
		} catch {
			return "读取失败";
		}
	})();
	row("当前版本", process.versions.node + "（要求 " + required + "）");

	console.log("");
	console.log("前端依赖");
	const missing = REQUIRED_PACKAGES.filter(function (name) {
		return !exists(path.join(root, "node_modules", name, "package.json"));
	});
	row("状态", missing.length ? "缺少 " + missing.join("、") + "，执行 npm run shearphoto 会自动 npm ci" : "已安装");

	console.log("");
	console.log("端口占用");
	const ports = [
		["前端 " + SETTINGS.frontend.port, SETTINGS.frontend.port],
		["预览 " + SETTINGS.preview.port, SETTINGS.preview.port],
		["后端 " + SETTINGS.backend.port, SETTINGS.backend.port]
	];
	for (const item of ports) {
		row(item[0], await portOpen(item[1]) ? "被占用" : "空闲");
	}

	console.log("");
	console.log("当前设置（apps/shearphoto/appConfig.js 的 SETTINGS）");
	row("frontendDir", SETTINGS.frontendDir);
	row("frontend", SETTINGS.frontend.host + ":" + SETTINGS.frontend.port);
	row("preview", SETTINGS.preview.host + ":" + SETTINGS.preview.port);
	row("backend", SETTINGS.backend.host + ":" + SETTINGS.backend.port + SETTINGS.backend.apiPath);
	/*urlMap 逐条打印：物理路径 → 对外 URL（含可选后缀限制），第一条决定构建产物与截图地址*/
	for (const dir of Object.keys(SETTINGS.urlMap)) {
		const target = SETTINGS.urlMap[dir];
		const url = typeof target === "string" ? target : target && target.url;
		const ext = target && typeof target === "object" && Array.isArray(target.ext) && target.ext.length ?
			"（仅 " + target.ext.join(", ") + "）" : "";
		row("urlMap", dir + " → " + url + ext);
	}
	row("coreJsUrl", SETTINGS.coreJsUrl);
	row("pluginPath", SETTINGS.pluginPath);
	row("copyPaths", [].concat(SETTINGS.copyPaths || []).map(function(item) {
		return typeof item === "string" ? item : (item.from + (item.to ? " → " + item.to : ""));
	}).join(", "));
	row("coreCssUrl", SETTINGS.coreCssUrl);
	row("packageEntry", SETTINGS.packageEntry);
	row("openBrowser", String(SETTINGS.openBrowser));

	console.log("");
	console.log("目录");
	row("前端目录", exists(path.join(root, SETTINGS.frontendDir)) ? "存在" : "缺失：" + SETTINGS.frontendDir);
	for (const name of Object.keys(SETTINGS.backendDir)) {
		row("后端 " + name, exists(path.join(root, SETTINGS.backendDir[name])) ? "存在" : "缺失：" + SETTINGS.backendDir[name]);
	}

	console.log("");
	console.log("运行环境");
	const runtimeDir = path.join(root, "runtime");
	let portable = [];
	try {
		/*便携版按后端归位：runtime/php/php-8.5.7-<平台>、runtime/java/jdk-21-<平台>、runtime/rust/rustup*/
		for (const backend of fs.readdirSync(runtimeDir)) {
			const backendDir = path.join(runtimeDir, backend);
			if (!fs.statSync(backendDir).isDirectory()) continue;
			for (const name of fs.readdirSync(backendDir)) {
				if (/^(php|go|python|dotnet|jdk)-/.test(name) || name === "rustup") {
					portable.push(backend + "/" + name);
				}
			}
		}
	} catch {}
	row("当前平台", process.platform + "-" + process.arch);
	row("便携版", portable.length ? portable.join("、") : "未下载（首次启动对应 *-dev 时会询问是否下载）");
	const missingEnv = ENV_FILES.filter(function (name) {
		return !exists(path.join(runtimeDir, name));
	});
	row("运行环境文件", missingEnv.length ? "缺少 " + missingEnv.join("、") + "（启动时自动生成）" : "齐全");
}

main();
