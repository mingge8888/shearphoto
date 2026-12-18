import { defineConfig } from "vite";
import fs from "node:fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { transform } from "esbuild";

/*路径以配置文件所在目录为基准，不依赖执行时的 cwd*/
const packageRoot = dirname(fileURLToPath(import.meta.url));
const pluginDir = resolve(packageRoot, "../../shearphoto_common/core/shearphoto-plugin");

/*包自己的构建参数：不引用演示站的预设，npm 包可以独立构建*/
const BUILD_TARGET = "es2017";
const ASSETS_INLINE_LIMIT = 0;
const TERSER_OPTIONS = { compress: { passes: 2 }, mangle: true };

/*Worker 源码不进 src 文件：由虚拟模块在构建/开发时直接读取、压缩并导出字符串，
  产物直接落到 dist/chunks/shearphoto-plugin*/
const WORKER_VIRTUAL = {
	gifEffects: "virtual:shearphoto-gif-effects-worker",
	heic: "virtual:shearphoto-heic-worker"
};
function workerSourcePlugin() {
	const effectsWorkerFile = resolve(pluginDir, "shearphoto-gif-effects-worker.js");
	const gifWorkerFile = resolve(pluginDir, "shearphoto-gif-worker.js");
	const heicWorkerFile = resolve(pluginDir, "shearphoto-heic-worker.js");
	const readMinified = async function(file) {
		const source = await fs.promises.readFile(file, "utf8");
		return (await transform(source, { loader: "js", minify: true, target: BUILD_TARGET })).code.trim();
	};
	return {
		name: "shearphoto-worker-source",
		enforce: "pre",
		resolveId(id) {
			if (id === WORKER_VIRTUAL.gifEffects || id === WORKER_VIRTUAL.heic) return "\0" + id;
			return null;
		},
		async load(id) {
			if (id === "\0" + WORKER_VIRTUAL.gifEffects) {
				const parts = await Promise.all([readMinified(effectsWorkerFile), readMinified(gifWorkerFile)]);
				/*npm Blob Worker 无法 importScripts 相对文件：合并工作脚本与 Worker 专用 GIF 库，并跳过 importScripts*/
				const source = "self.__shearphotoWorkerInline = true;\n" + parts[0] + ";\n" + parts[1] + ";\n";
				return "export default " + JSON.stringify(source) + ";\n";
			}
			if (id === "\0" + WORKER_VIRTUAL.heic) {
				const source = await fs.promises.readFile(heicWorkerFile, "utf8");
				return "export default " + JSON.stringify(source) + ";\n";
			}
			return null;
		}
	};
}

export default defineConfig({
	plugins: [workerSourcePlugin()],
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
					/*特效 + GIF 合一的 Blob Worker 源码（虚拟模块直接生成）*/
					if (facade.includes(WORKER_VIRTUAL.gifEffects)) return "chunks/shearphoto-plugin/shearphoto-gif-effects-worker-[hash].js";
					/*HEIC 专用 Worker 源码（虚拟模块直接生成）*/
					if (facade.includes(WORKER_VIRTUAL.heic)) return "chunks/shearphoto-plugin/shearphoto-heic-worker-[hash].js";
					if (/[\\/]shearphoto-plugin[\\/]lang[\\/]/.test(facade)) return "chunks/shearphoto-plugin/lang/[name]-[hash].js";
					if (/[\\/]shearphoto-plugin[\\/]/.test(facade)) return "chunks/shearphoto-plugin/[name]-[hash].js";
					return "chunks/[name]-[hash].js";
				}
			}
		}
	}
});
