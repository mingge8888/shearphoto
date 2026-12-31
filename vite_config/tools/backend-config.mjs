/**
 * 后端与 URL 映射配置解析（纯函数，无副作用）：vite.config.js 与 vite_config/tools/ 共用同一套解析规则。
 */
import path from "node:path";

/*urlMap 值归一：字符串或 { url, ext } → URL 前缀字符串*/
export function urlMapPrefix(target) {
	return typeof target === "string" ? target : target && target.url;
}

/*接口路径配置：字符串或数组统一成去重后的数组；未配置返回空数组*/
export function normalizeProxyPaths(value) {
	if (value == null) return [];
	const list = Array.isArray(value) ? value : [value];
	const result = [];
	for (let i = 0; i < list.length; i++) {
		const item = list[i];
		if (typeof item !== "string" || item.charAt(0) !== "/") {
			throw new Error("viteProxyPash 必须是以 / 开头的字符串或数组：" + item);
		}
		if (result.indexOf(item) < 0) result.push(item);
	}
	return result;
}

/*解析某个后端的运行配置：dir / entry 来自 backendLang；
  viteProxyPash / port / host 选填，未写时跟随全局 backend.viteProxyPash / backend.port / backend.host*/
export function resolveBackendLang(settings, name, baseDir) {
	const lang = settings.backendLang[name];
	/*aspx 没有路由，不走 viteProxyPash 代理（配置也无效）：只能在 viteProxy 单独配置映射*/
	let viteProxyPash = [];
	if (name !== "aspx") {
		viteProxyPash = lang.viteProxyPash === undefined ? settings.backend.viteProxyPash : lang.viteProxyPash;
	}
	return {
		dir: path.resolve(baseDir, lang.dir),
		entry: lang.entry,
		viteProxyPash: normalizeProxyPaths(viteProxyPash),
		port: lang.port === undefined ? settings.backend.port : lang.port,
		host: lang.host === undefined ? settings.backend.host : lang.host
	};
}

/*代理连接地址：0.0.0.0 / :: 表示监听所有网卡，本机连接仍走 127.0.0.1*/
export function connectHost(host) {
	return host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;
}
