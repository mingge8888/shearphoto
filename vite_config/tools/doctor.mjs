#!/usr/bin/env node
/**
 * 环境体检：只读检查，不改文件、不启动服务。
 * 运行：npm run doctor
 */
import fs from "node:fs";
import path from "node:path";
import { ENV_HOME } from "./runtime-env.mjs";
import { urlMapPrefix } from "./backend-config.mjs";
import { missingPackages } from "./deps.mjs";
import { SETTINGS, projectRoot as root, resolveBackend, resolveDemoTarget, runtimeRoot } from "./settings.mjs";
import { isPortableRuntimeDir } from "./toolchain.mjs";
import { isArray, isObject, isString, portOpen } from "./util.mjs";

function row(label, value) {
	console.log("  " + label.padEnd(18, " ") + value);
}

function exists(target) {
	return fs.existsSync(target);
}

/*各运行时的环境文件（相对 runtime/），与 runtime-env.mjs 的归属表保持一致*/
const ENV_FILES = Object.keys(ENV_HOME).map(function (name) {
	return ENV_HOME[name] + "/" + name;
});

async function main() {
	const activeDemo = resolveDemoTarget();
	console.log("shearphoto 环境体检（只读）");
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
	const missing = missingPackages();
	row("状态", missing.length ? "缺少 " + missing.join("、") + "，启动任意 npm run 命令会自动 npm ci" : "已安装");

	console.log("");
	console.log("端口占用");
	const ports = [
		[activeDemo.shortLabel + " 前端 " + activeDemo.profileDev.port, activeDemo.profileDev.port],
		[activeDemo.shortLabel + " 预览 " + activeDemo.profileDist.port, activeDemo.profileDist.port],
		["后端 " + SETTINGS.backend.port, SETTINGS.backend.port]
	];
	for (const item of ports) {
		row(item[0], await portOpen(item[1]) ? "被占用" : "空闲");
	}

	console.log("");
	console.log("当前设置（vite_config/appConfig.js 的 SETTINGS）");
	row("MAIN_PATH", SETTINGS.MAIN_PATH);
	row("profileTarget", activeDemo.name);
	row("profileConf", Object.keys(SETTINGS.profileConf).map(function(name) {
		return name + ": " + SETTINGS.profileConf[name].pash;
	}).join(" · "));
	row("profileDev", activeDemo.profileDev.host + ":" + activeDemo.profileDev.port);
	row("profileDist", activeDemo.profileDist.host + ":" + activeDemo.profileDist.port);
	const proxyPaths = isArray(SETTINGS.backend.viteProxyPash) ? SETTINGS.backend.viteProxyPash.join(", ") : SETTINGS.backend.viteProxyPash || "";
	row("backend", SETTINGS.backend.host + ":" + SETTINGS.backend.port + proxyPaths);
	/*urlMap 逐条打印：物理路径 → 对外 URL（含可选后缀限制），第一条决定构建产物与截图地址*/
	for (const dir of Object.keys(SETTINGS.urlMap)) {
		const target = SETTINGS.urlMap[dir];
		const url = urlMapPrefix(target);
		const ext = isObject(target) && isArray(target.ext) && target.ext.length ?
			"（仅 " + target.ext.join(", ") + "）" : "";
		row("urlMap", dir + " → " + url + ext);
	}
	row("coreJsUrl", SETTINGS.coreJsUrl);
	row("pluginPath", SETTINGS.pluginPath);
	row("copyPaths", [].concat(SETTINGS.copyPaths).map(function(item) {
		return isString(item) ? item : (item.from + (item.to ? " → " + item.to : ""));
	}).join(", "));
	row("coreCssUrl", SETTINGS.coreCssUrl);
	if (activeDemo.hasPackage) row("packageEntry", activeDemo.packageEntry);
	else row("packageEntry", "未关联 npm 包");
	row("openBrowser", String(SETTINGS.openBrowser));

	console.log("");
	console.log("目录");
	row("前端目录", exists(activeDemo.frontendRoot) ? "存在" : "缺失：" + activeDemo.pash);
	for (const name of Object.keys(SETTINGS.backendLang)) {
		const backend = resolveBackend(name);
		row("后端 " + name, exists(backend.dir) ? "存在：" + SETTINGS.backendLang[name].dir + " · " + backend.entry : "缺失：" + SETTINGS.backendLang[name].dir);
	}

	console.log("");
	console.log("运行环境");
	let portable = [];
	try {
		/*便携版按后端归位：runtime/php/php-8.6.1-<平台>、runtime/java/jdk-25-<平台>（win32-arm64 为 jdk-21-<平台>）+ maven-<版本>、
		  runtime/rust/rustup + mingw-<版本>、runtime/aspx/iisexpress*/
		for (const backend of fs.readdirSync(runtimeRoot)) {
			const backendDir = path.join(runtimeRoot, backend);
			if (!fs.statSync(backendDir).isDirectory()) continue;
			for (const name of fs.readdirSync(backendDir)) {
				if (isPortableRuntimeDir(name)) {
					portable.push(backend + "/" + name);
				}
			}
		}
	} catch {
		portable = [];
	}
	row("当前平台", process.platform + "-" + process.arch);
	row("便携版", portable.length ? portable.join("、") : "未下载（首次启动对应 *-dev 时会自动下载）");
	const missingEnv = ENV_FILES.filter(function (name) {
		return !exists(path.join(runtimeRoot, name));
	});
	row("运行环境文件", missingEnv.length ? "缺少 " + missingEnv.join("、") + "（启动时自动生成）" : "齐全");
}

main();
