/**
 * PHP 的 php.ini 生成与启动参数拼装，供 tools/start.mjs 直接启动 PHP 内置服务器使用。
 * runtime/php/config/php.ini 缺失就补回来（已存在不覆盖）；便携版 PHP 用 -c 指定加载它，系统 PHP 继续用它自己的配置。
 */
import fs from "node:fs";
import path from "node:path";
import { envPath } from "./runtime-env.mjs";
import { SETTINGS, mainPath, runtimeRoot } from "./settings.mjs";

/*PHP 后端目录（相对 MAIN_PATH）：既是站点根目录，也是 PHP 进程的工作目录（相对 saveDir 以它为基准）*/
export const phpServerDir = path.resolve(mainPath, SETTINGS.backendDir.php);

/*php.ini 放在 PHP 自己的 runtime/php/config/ 下*/
const phpIniPath = envPath("php.ini");

/*PHP 运行时缓存（上传临时文件、sys_temp_dir）统一放 runtime/php/cache，不落到系统临时目录或源码目录*/
const phpCacheDir = path.join(runtimeRoot, "php", "cache");

/*演示用 php.ini：上传限制按「单张 20M、最多 20 张」留余量，需与 shearphoto.config.php 的 uploadMaxSize 匹配*/
function defaultPhpIni() {
	const cachePath = phpCacheDir.replace(/\\/g, "/");
	return [
		"; shearphoto 演示用 php.ini（runtime/php/config 自动生成，可自行修改，重启后生效）",
		"file_uploads = On",
		"upload_max_filesize = 20M",
		"post_max_size = 200M",
		"max_file_uploads = 20",
		"memory_limit = 256M",
		"max_execution_time = 120",
		"max_input_time = 120",
		"display_errors = Off",
		"log_errors = On",
		"error_reporting = E_ALL",
		"date.timezone = Asia/Shanghai",
		"expose_php = Off",
		"; 运行时临时/缓存文件统一放 runtime/php/cache",
		"upload_tmp_dir = " + cachePath,
		"sys_temp_dir = " + cachePath,
		""
	].join("\n");
}

/*只给 runtime/ 里的便携版生成 ini；系统 PHP 继续用它自己的配置*/
function isPortablePhp(bin) {
	if (!path.isAbsolute(bin)) return false;
	const dir = path.dirname(bin);
	return dir === runtimeRoot || dir.startsWith(runtimeRoot + path.sep);
}

/*php.ini 缺失就补回来（无论用哪种 PHP）；只有便携版才用 -c 指定它，系统 PHP 继续用它自己的配置*/
function ensurePhpIni(bin) {
	fs.mkdirSync(phpCacheDir, { recursive: true });
	if (!fs.existsSync(phpIniPath)) {
		fs.mkdirSync(path.dirname(phpIniPath), { recursive: true });
		fs.writeFileSync(phpIniPath, defaultPhpIni());
		console.log("[php] 已生成演示用 php.ini：" + phpIniPath);
	}
	return isPortablePhp(bin) ? phpIniPath : "";
}

export function phpServerArgs(port, bin) {
	const docroot = phpServerDir;
	/*路由脚本把 /api/shearphoto 交给 shearphoto.php，与其它后端统一接口地址*/
	const args = ["-S", "0.0.0.0:" + port, "-t", docroot, path.join(docroot, "router.php")];
	/*便携版 PHP 编译时没有指向 runtime 的 ini 路径，必须用 -c 指定*/
	const ini = ensurePhpIni(bin);
	if (ini) args.unshift("-c", ini);
	return args;
}
