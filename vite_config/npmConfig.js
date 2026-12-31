/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  npm 包设置  NPM_CONFIG                                                           ║
 * ║                                                                                   ║
 * ║  核心脚本 / 样式 / 插件与 npm 包（packages/shearphoto）对接的路径和地址。          ║
 * ║  appConfig.js 会自动合并进 SETTINGS，vite.config.js 与 vite_config/tools/ 照常读取。║
 * ║  本文件只放数据、不 import 任何模块。                                              ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
export const NPM_CONFIG = {
	/*shearphoto 包来源开关：
	  true = dev / dist / build 全程使用 node_modules 里 npm 安装的 shearphoto 正式包（shearphoto-npm，版本在 apps/shearphoto-vue/package.json 控制），不再构建 packages/shearphoto；
	  false = 使用项目内 packages/shearphoto：dev 走源码热更新，build / dist 先构建包产物再构建演示站*/
	"is-shearphoto-node_modules": true,

	/*核心脚本的对外地址（URL 完整路径）：目录部分用来在 urlMap 里认出核心目录，
	  同时也是构建时运行时模块的落点前缀；改这里要同步改 urlMap 里的值，两处必须一致*/
	coreJsUrl: "/js/shearphoto.js",

	/*运行时模块目录（相对 MAIN_PATH 的完整路径）：构建时插件 chunk 输出到 <核心前缀>/<目录名>，
	  dev 下由 urlMap 的核心映射直接读取；目录改名后构建输出自动跟随*/
	pluginPath: "shearphoto_common/core/shearphoto-plugin",

	/*核心样式文件的对外地址（URL 完整路径）：css:merge 按 urlMap 反查仓库内源码。
	  注意：npm 包的 dist/chunks/css/shearphoto.css 由包内固定相对路径生成，不受这里影响；
	  改了这个地址却没同步包内路径，会出现"核心内联样式"与"dist 样式文件"来源不一致*/
	coreCssUrl: "/static/css/shearphoto.css",

	/*npm 包源码入口（相对 MAIN_PATH）：dev 别名到它，改核心源码即时热更新*/
	packageEntry: "packages/shearphoto/src/index.js",

	/*npm 包构建产物目录（相对 MAIN_PATH）：演示站构建时从它拿核心 js / 核心 css / 插件，
	  模拟 npm install shearphoto 的新用户（新用户没有源码，只能消费包产物）；
	  构建前必须先构建 npm 包，npm run build 已按“先包后演示站”串行*/
	packageDist: "packages/shearphoto/dist"
};
