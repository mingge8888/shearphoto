/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  构建钩子设置  HOOK_CONFIG                                                        ║
 * ║                                                                                   ║
 * ║  构建文件钩子 / 构建资源钩子统一写在这里；appConfig.js 会自动合并进 SETTINGS。       ║
 * ║  本文件只放钩子函数，不 import 构建依赖；只在生产构建时由 vite.config.js 调用。       ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
export const HOOK_CONFIG = {
	/*构建文件钩子（等价 Rolldown/Rollup 的 manualChunks(file, meta)，只对生产构建生效）：
	  file = 模块绝对路径（Windows 反斜杠已统一成 /）；meta = 构建器原始 meta（可用 meta.getModuleInfo(id) 查引用关系）；
	  返回字符串 = 该模块放进名为该字符串的 chunk；返回 undefined / null / "" = 不干预，交给打包器自动拆分。
	  注意：同一个模块只能归属一个 chunk；返回名称会参与输出文件名，不要与内部 chunk / 插件目录名冲突。
	  示例：
	  buildFileHook: function(file, meta) {
	      if (file.endsWith("/src/public.js")) return "public"; //只匹配结尾
	      // file.includes 前后匹配
	      // file.startsWith 只匹配开头
	  },*/
	buildFileHook: function(file, meta) { //构建生成进dist的钩子
		/*默认不干预：按需写条件并返回 chunk 名称*/
		//if (file.endsWith("/shearphoto.js")) return "shearphoto";
	},

	/*构建资源钩子（等价 Vite/Rolldown 的 output.assetFileNames，只对生产构建生效，处理 CSS / 图片 / 字体等非 JS 资源）：
	  asset = 构建器传入的资源信息对象：
	    asset.names[0] / asset.name：资源原始文件名（如 index.css、avatar.png）
	    asset.originalFileNames：原始文件绝对路径列表
	    asset.source：资源内容（字符串或 Uint8Array）
	  返回字符串 = 该资源的输出路径（支持 [name] / [hash] / [extname] 占位符，如 "static/css/custom-[hash][extname]"）；
	  返回 undefined / null / "" = 使用既定布局：CSS→static/css，图片→static/images，Worker→插件目录，其余→static/js。
	  注意：返回路径由你完全接管，不要漏掉扩展名/目录；CSS 的拆分仍由 cssCodeSplit 控制。
	  示例：
	  buildAssetHook: function(asset) {
	      const name = (asset.names && asset.names[0]) || asset.name || "";
	      if (name.endsWith(".css")) return "static/css/app-[hash][extname]";
	  },*/
	buildAssetHook: function(asset) {
		/*默认不干预：按需写条件并返回资源输出路径*/
	}
};
