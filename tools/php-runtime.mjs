/**
 * PHP 运行时查找与参数拼装，供 vite.config.js 和 tools/php-server.mjs 共用。
 * macOS / Linux 读取 php-dev/php.ini，Windows 读取 php-dev/php.win.ini。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const phpDev = path.join(projectRoot, "php-dev");

/*按平台选择配置文件，避免把 Windows 的扩展指令带进 macOS / Linux*/
export function phpIniPath(platform = process.platform) {
	return path.join(phpDev, platform === "win32" ? "php.win.ini" : "php.ini");
}

/*候选路径必须是真实文件；POSIX 下还要求可执行，避免 PHP_BIN 指向普通文本文件*/
function usablePhp(bin, platform) {
	if (!bin) return false;
	try {
		if (!fs.statSync(bin).isFile()) return false;
		if (platform !== "win32") fs.accessSync(bin, fs.constants.X_OK);
		return true;
	} catch {
		return false;
	}
}

/*PHP 查找顺序：PHP_BIN -> php-dev -> .php-env -> PATH*/
export function findPhp(platform = process.platform) {
	const isWin = platform === "win32";
	const candidates = isWin
		? [
			process.env.PHP_BIN,
			path.join(phpDev, "php.exe"),
			path.join(phpDev, "php-win", "php.exe"),
			path.join(projectRoot, ".php-env", "php.exe")
		]
		: [
			process.env.PHP_BIN,
			path.join(phpDev, "php"),
			path.join(projectRoot, ".php-env", "php")
		];
	for (const bin of candidates) {
		if (usablePhp(bin, platform)) return path.resolve(bin);
	}
	/*PATH 中的 php，交给系统解析*/
	return "php";
}

/*拼装内置服务器参数；Windows 便携版额外用绝对路径指定 ext，防止工作目录不同导致 GD 加载失败*/
export function phpServerArgs(bin, port, platform = process.platform) {
	const args = ["-c", phpIniPath(platform)];
	if (platform === "win32" && bin !== "php") {
		const extDir = path.join(path.dirname(bin), "ext");
		if (fs.existsSync(path.join(extDir, "php_gd.dll"))) {
			args.push("-d", "extension_dir=" + extDir);
		}
	}
	args.push("-S", "127.0.0.1:" + port, "-t", projectRoot);
	return args;
}
