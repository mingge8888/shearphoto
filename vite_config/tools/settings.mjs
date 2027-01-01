/**
 * 统一设置入口：端口、监听地址、各后端运行目录等可调项只写在
 * vite_config/appConfig.js 的 SETTINGS 里，vite_config/tools/ 下的启动脚本从这里读取，
 * 代码里不再写第二份默认值。改完 SETTINGS 重新执行命令生效。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveBackendLang, urlMapPrefix } from "./backend-config.mjs";

export { connectHost, normalizeProxyPaths } from "./backend-config.mjs";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
/*所有后端运行环境的根目录：runtime/<后端>/{config,cache,绿色运行时}*/
export const runtimeRoot = path.join(projectRoot, "runtime");

const configRoot = path.join(projectRoot, "vite_config");
const settingsFile = path.join(configRoot, "appConfig.js");
const { SETTINGS } = await import(pathToFileURL(settingsFile).href);

export { SETTINGS };

/*主路径基准 MAIN_PATH：参照物是 vite_config 目录（默认值由 appConfig.js 提供）；
  profileConf、backendLang、urlMap、copyPaths、imageCacheDir 与 npm 包物理路径都以它为参照物*/
export const mainPath = path.resolve(configRoot, SETTINGS.MAIN_PATH);

/*后端别名表：start / stop-servers 共用同一份，新增别名只改这里*/
export const BACKEND_ALIASES = Object.freeze(Object.assign(Object.create(null), { py: "python", "c#": "csharp" }));
export function normalizeBackendName(name) {
	return BACKEND_ALIASES[name] || name || "";
}

/*演示站配置共用：目录、包入口、框架依赖项取 SETTINGS.profileConf[name]，端口取 SETTINGS.profileDev / SETTINGS.profileDist*/
function profileRoot(name) {
	return path.resolve(mainPath, SETTINGS.profileConf[name].pash);
}
const DEMO_DESCRIPTORS = Object.create(null);
function createDemoDescriptor(name) {
	const profile = SETTINGS.profileConf[name];
	const framework = profile.framework || name;
	const hasPackage = profile.hasPackage === true;
	const useNpmPackage = profile.isGet_Node_modules;
	if (hasPackage && typeof useNpmPackage !== "boolean") {
		throw new Error("SETTINGS.profileConf." + name + ".isGet_Node_modules 必须是 true 或 false");
	}
	const frontendRoot = profileRoot(name);
	const packageJson = path.resolve(frontendRoot, "package.json");
	return Object.assign({}, profile, {
		name: name,
		framework: framework,
		hasPackage: hasPackage,
		useNpmPackage: hasPackage ? useNpmPackage : false,
		profileDev: SETTINGS.profileDev,
		profileDist: SETTINGS.profileDist,
		label: profile.label || (framework === "vue" ? "Vue 演示站" : framework === "react" ? "React 演示站" : name + " 演示站"),
		shortLabel: profile.shortLabel || (framework === "vue" ? "Vue" : framework === "react" ? "React" : name),
		workspace: JSON.parse(fs.readFileSync(packageJson, "utf8")).name,
		frontendRoot: frontendRoot,
		packageJson: packageJson,
		viteConfigPath: path.join(projectRoot, "vite_config", "vite.config.js")
	});
}

/*Vite 锁目录：profileConf 中所有演示项目与仓库根，predev / stop-servers 共用同一份*/
export const viteLockDirs = Object.keys(SETTINGS.profileConf).map(function(name) {
	return path.join(profileRoot(name), "node_modules/.vite/lock");
}).concat(path.join(projectRoot, "node_modules/.vite/lock"));
/*按名称取演示应用描述（profileConf 中的任意项目名），结果缓存复用*/
export function resolveDemo(name) {
	if (!Object.prototype.hasOwnProperty.call(SETTINGS.profileConf, name)) {
		throw new Error("未知演示项目：" + name + "（可选：" + Object.keys(SETTINGS.profileConf).join(" / ") + "）");
	}
	if (!DEMO_DESCRIPTORS[name]) DEMO_DESCRIPTORS[name] = createDemoDescriptor(name);
	return DEMO_DESCRIPTORS[name];
}
/*按运行目录匹配项目：嵌套目录优先匹配更具体的项目，predev 与 vite.config 共用*/
export function resolveDemoByDir(dir) {
	const matched = Object.keys(SETTINGS.profileConf).map(function(name) {
		return { name: name, root: profileRoot(name) };
	}).filter(function(item) {
		return dir === item.root || dir.startsWith(item.root + path.sep);
	}).sort(function(a, b) {
		return b.root.length - a.root.length;
	})[0];
	return matched ? resolveDemo(matched.name) : null;
}
/*profileTarget 合法值：profileConf 中已配置的任意项目名，未配置时默认 vue*/
function normalizeBuildTarget(value) {
	const configured = value === undefined ? SETTINGS.profileTarget : value;
	const target = configured === undefined ? "vue" : configured;
	if (!Object.prototype.hasOwnProperty.call(SETTINGS.profileConf, target)) {
		throw new Error("SETTINGS.profileTarget 必须是 profileConf 中已配置的项目名：" + Object.keys(SETTINGS.profileConf).join(" / "));
	}
	return target;
}
/*把 profileTarget 解析成当前演示项目*/
export function resolveDemoTarget(value) {
	return resolveDemo(normalizeBuildTarget(value));
}

/*解析某个后端的运行配置（SETTINGS 启动期只读，解析结果按名称缓存，重复调用直接复用）*/
const backendCache = new Map();
export function resolveBackend(name) {
	let config = backendCache.get(name);
	if (config === undefined) {
		config = resolveBackendLang(SETTINGS, name, mainPath);
		backendCache.set(name, config);
	}
	return config;
}

/*URL → 仓库内相对路径：按 SETTINGS.urlMap 的最长前缀反查；找不到直接报错，避免工具读错文件。
  映射表只解析一次（按前缀长度倒序），同一进程里多次调用直接复用*/
let urlEntries = null;
function urlMapEntries() {
	if (!urlEntries) {
		urlEntries = Object.keys(SETTINGS.urlMap).map(function(dir) {
			const target = SETTINGS.urlMap[dir];
			const value = urlMapPrefix(target);
			return { dir: dir, prefix: String(value).replace(/\/$/, "") };
		}).sort(function(a, b) {
			return b.prefix.length - a.prefix.length;
		});
	}
	return urlEntries;
}

export function urlToFile(url) {
	const resolveTarget = function(relative) {
		return path.relative(projectRoot, path.resolve(mainPath, relative)).split(path.sep).join("/");
	};
	for (const entry of urlMapEntries()) {
		if (url === entry.prefix) return resolveTarget(entry.dir);
		if (url.indexOf(entry.prefix + "/") === 0) {
			return resolveTarget(path.posix.join(entry.dir, url.slice(entry.prefix.length + 1)));
		}
	}
	throw new Error("SETTINGS.urlMap 里没有能解析这个地址的映射：" + url);
}
