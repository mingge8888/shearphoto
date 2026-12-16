/**
 * PHP 可执行文件查找、php.ini 生成与启动参数拼装，供 tools/php-server.mjs 使用。
 * 优先 PHP_BIN 环境变量，否则用系统 PATH 的 php；runtime/php/config/php.ini 缺失就补回来（已存在不覆盖），
 * 其中便携版 PHP 用 -c 指定加载它，系统 PHP 继续用它自己的配置。
 */
import fs from "node:fs";
import path from "node:path";
import { envPath } from "./runtime-env.mjs";
import { SETTINGS, projectRoot } from "./settings.mjs";

/*PHP 后端目录：既是站点根目录，也是 PHP 进程的工作目录（相对 saveDir 以它为基准）*/
export const phpServerDir = path.join(projectRoot, SETTINGS.backendDir.php);

const runtimeDir = path.join(projectRoot, "runtime");

/*php.ini 放在 PHP 自己的 runtime/php/config/ 下*/
export const phpIniPath = envPath("php.ini");

/*演示用 php.ini：上传限制按「单张 20M、最多 20 张」留余量，需与 shearphoto.config.php 的 uploadMaxSize 匹配*/
const PHP_INI = [
	"; ShearPhoto 演示用 php.ini（runtime/php/config 自动生成，可自行修改，重启后生效）",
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
	""
].join("\n");

export function findPhp() {
	return process.env.PHP_BIN || "php";
}

/*只给 runtime/ 里的便携版生成 ini；系统 PHP 继续用它自己的配置*/
function isPortablePhp(bin) {
	if (!path.isAbsolute(bin)) return false;
	const dir = path.dirname(bin);
	return dir === runtimeDir || dir.startsWith(runtimeDir + path.sep);
}

/*php.ini 缺失就补回来（无论用哪种 PHP）；只有便携版才用 -c 指定它，系统 PHP 继续用它自己的配置*/
export function ensurePhpIni(bin) {
	if (!fs.existsSync(phpIniPath)) {
		fs.mkdirSync(path.dirname(phpIniPath), { recursive: true });
		fs.writeFileSync(phpIniPath, PHP_INI);
		console.log("[php] 已生成演示用 php.ini：" + phpIniPath);
	}
	return isPortablePhp(bin) ? phpIniPath : "";
}

export function phpServerArgs(port) {
	const docroot = phpServerDir;
	/*路由脚本把 /api/shearphoto 交给 shearphoto.php，与其它后端统一接口地址*/
	const args = ["-S", "0.0.0.0:" + port, "-t", docroot, path.join(docroot, "router.php")];
	/*便携版 PHP 编译时没有指向 runtime 的 ini 路径，必须用 -c 指定*/
	const ini = ensurePhpIni(findPhp());
	if (ini) args.unshift("-c", ini);
	return args;
}
