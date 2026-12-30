/**
 * 统一设置入口：端口、监听地址、各后端运行目录等可调项只写在
 * apps/shearphoto/appConfig.js 的 SETTINGS 里，tools/ 下的启动脚本从这里读取，
 * 代码里不再写第二份默认值。改完 SETTINGS 重新执行命令生效。
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolveBackendLang, urlMapPrefix } from "./backend-config.mjs";

export { connectHost, normalizeProxyPaths } from "./backend-config.mjs";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/*所有后端运行环境的根目录：runtime/<后端>/{config,cache,绿色运行时}*/
export const runtimeRoot = path.join(projectRoot, "runtime");

const appRoot = path.join(projectRoot, "apps", "shearphoto");
const settingsFile = path.join(appRoot, "appConfig.js");
const { SETTINGS } = await import(pathToFileURL(settingsFile).href);

export { SETTINGS };

/*主路径基准 MAIN_PATH：参照物是 vite.config.js 所在目录 apps/shearphoto（默认值由 appConfig.js 提供）；
  frontendDir、backendLang、urlMap、copyPaths、imageCacheDir 与 npm 包物理路径都以它为参照物*/
export const mainPath = path.resolve(appRoot, SETTINGS.MAIN_PATH);

/*后端别名表：start / stop-servers 共用同一份，新增别名只改这里*/
export const BACKEND_ALIASES = Object.freeze(Object.assign(Object.create(null), { py: "python", "c#": "csharp" }));
export function normalizeBackendName(name) {
	return BACKEND_ALIASES[name] || name || "";
}

/*Vite 锁目录：app 与仓库根两处，predev / stop-servers 共用同一份*/
export const viteLockDirs = [
	path.resolve(mainPath, SETTINGS.frontendDir, "node_modules/.vite/lock"),
	path.join(projectRoot, "node_modules/.vite/lock")
];

/*shearphoto 包来源开关：true 用 node_modules 里的 npm 正式包，false 用项目内 packages/shearphoto*/
const nodeModulesPackageSetting = SETTINGS["is-shearphoto-node_modules"];
if (typeof nodeModulesPackageSetting !== "boolean") {
	throw new Error("npmConfig.js 的 is-shearphoto-node_modules 必须是 true 或 false");
}
export const useNpmPackage = nodeModulesPackageSetting;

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
