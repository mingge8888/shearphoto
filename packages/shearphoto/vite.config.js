import { defineConfig } from "vite";
import fs from "node:fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { transform } from "esbuild";

/*路径以配置文件所在目录为基准，不依赖执行时的 cwd*/
const packageRoot = dirname(fileURLToPath(import.meta.url));
const packageSrcDir = resolve(packageRoot, "src").replace(/\\/g, "/");

/*包自己的构建参数：不引用演示站的预设，npm 包可以独立构建*/
const BUILD_TARGET = "es2017";
const ASSETS_INLINE_LIMIT = 0;
const TERSER_OPTIONS = { compress: { passes: 2 }, mangle: true };

/*Worker 源码入口通过 ?raw 引入特效与 GIF 两个脚本：构建时压缩成字符串直接打进 dist chunk，
  开发期走 Vite 原生 ?raw 原样加载，不再生成 src 中间文件*/
const WORKER_RAW_FILES = new Set(["shearphoto-gif-effects-worker.js", "shearphoto-effects.js", "shearphoto-gif.js"]);
const RAW_QUERY_RE = /\?raw(?:&|$)/;
function workerRawMinifyPlugin() {
	return {
		name: "shearphoto-worker-raw-minify",
		enforce: "pre",
		async load(id) {
			if (!RAW_QUERY_RE.test(id)) return null;
			const file = id.split("?")[0];
			const name = file.replace(/\\/g, "/").split("/").pop();
			if (!WORKER_RAW_FILES.has(name)) return null;
			const source = await fs.promises.readFile(file, "utf8");
			const code = (await transform(source, { loader: "js", minify: true, target: BUILD_TARGET })).code.trim();
			return "export default " + JSON.stringify(code) + ";\n";
		}
	};
}

export default defineConfig({
	plugins: [workerRawMinifyPlugin()],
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
				/*运行时模块与 Worker 产物统一进 chunks/shearphoto-plugin：语言包再往下进 lang，Worker 按用途命名*/
				chunkFileNames: function(chunkInfo) {
					const facade = String((chunkInfo && chunkInfo.facadeModuleId) || "").split("?")[0].replace(/\\/g, "/");
					/*特效 + GIF 合一的 Blob Worker 源码*/
					if (facade === packageSrcDir + "/worker-source.js") return "chunks/shearphoto-plugin/shearphoto-gif-effects-worker-[hash].js";
					/*HEIC 专用 Worker 源码*/
					if (facade === packageSrcDir + "/heic-worker-source.js") return "chunks/shearphoto-plugin/shearphoto-heic-worker-[hash].js";
					if (/[\\/]shearphoto-plugin[\\/]lang[\\/]/.test(facade)) return "chunks/shearphoto-plugin/lang/[name]-[hash].js";
					if (/[\\/]shearphoto-plugin[\\/]/.test(facade)) return "chunks/shearphoto-plugin/[name]-[hash].js";
					return "chunks/[name]-[hash].js";
				}
			}
		}
	}
});
