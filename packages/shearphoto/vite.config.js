import { defineConfig } from "vite";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

/*路径以配置文件所在目录为基准，不依赖执行时的 cwd*/
const packageRoot = dirname(fileURLToPath(import.meta.url));

/*包自己的构建参数：不引用演示站的预设，npm 包可以独立构建*/
const BUILD_TARGET = "es2017";
const ASSETS_INLINE_LIMIT = 0;
const TERSER_OPTIONS = { compress: { passes: 2 }, mangle: true };

export default defineConfig({
	build: {
		target: BUILD_TARGET,
		assetsInlineLimit: ASSETS_INLINE_LIMIT,
		minify: "terser",
		terserOptions: TERSER_OPTIONS,
		lib: {
			entry: resolve(packageRoot, "src/index.js"),
			formats: ["es"],
			fileName: "shearphoto-vue"
		},
		/*样式并成一份固定路径：适配层随包引入核心 CSS，构建时压缩后落到 chunks/css/shearphoto.css*/
		cssCodeSplit: false,
		rollupOptions: {
			external: ["vue"],
			output: {
				assetFileNames: function(assetInfo) {
					if (assetInfo.name && /\.css$/i.test(assetInfo.name)) {
						return "chunks/css/shearphoto.css";
					}
					return "assets/[name]-[hash][extname]";
				},
				/*运行时模块产物统一进 chunks/shearphoto-plugin：语言包再往下进 lang，不散落在 chunks 根*/
				chunkFileNames: function(chunkInfo) {
					const facade = String((chunkInfo && chunkInfo.facadeModuleId) || "").split("?")[0];
					if (/[\\/]shearphoto-plugin[\\/]lang[\\/]/.test(facade)) return "chunks/shearphoto-plugin/lang/[name]-[hash].js";
					if (/[\\/]shearphoto-plugin[\\/]/.test(facade)) return "chunks/shearphoto-plugin/[name]-[hash].js";
					return "chunks/[name]-[hash].js";
				}
			}
		}
	}
});
