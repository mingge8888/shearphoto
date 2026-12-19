/**
 * backendLang 配置解析（纯函数，无副作用）：vite.config.js 与 tools/ 共用同一套覆盖规则。
 */
import path from "node:path";

/*解析某个后端的运行配置：dir / entry 来自 backendLang；
  url / port / host 选填，未写时跟随全局 backend.apiPath / backend.port / backend.host*/
export function resolveBackendLang(settings, name, baseDir) {
	const lang = settings.backendLang[name];
	return {
		dir: path.resolve(baseDir, lang.dir),
		entry: lang.entry,
		url: lang.url === undefined ? settings.backend.apiPath : lang.url,
		port: lang.port === undefined ? settings.backend.port : lang.port,
		host: lang.host === undefined ? settings.backend.host : lang.host
	};
}

/*代理连接地址：0.0.0.0 / :: 表示监听所有网卡，本机连接仍走 127.0.0.1*/
export function connectHost(host) {
	return host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;
}
