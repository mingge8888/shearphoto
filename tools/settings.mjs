/**
 * 统一设置入口：端口、监听地址、各后端运行目录等可调项只写在
 * apps/shearphoto/vite.config.js 顶部的 SETTINGS 里，tools/ 下的启动脚本从这里读取，
 * 代码里不再写第二份默认值。改完 SETTINGS 重新执行命令生效。
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const settingsFile = path.join(projectRoot, "apps", "shearphoto", "vite.config.js");
const { SETTINGS } = await import(pathToFileURL(settingsFile).href);

export { SETTINGS };
