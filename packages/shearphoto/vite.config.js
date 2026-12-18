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
const TERSER_OPTIONS = { compress: { passes: 2 } };

/*Worker 以真实文件输出到 dist，适配层用文件 URL 创建 Worker，不再生成字符串 chunk / Blob。
  源码里的相对路径用于开发模式直接读取仓库插件目录，构建后改写为 dist 内相对路径*/
const SOURCE_WORKER_DIR = "../../../shearphoto_common/core/shearphoto-plugin/";
const DIST_WORKER_DIR = "./chunks/shearphoto-plugin/";
const WORKER_FILES = {
	gifEffects: {
		source: resolve(pluginDir, "shearphoto-gif-effects-worker.js"),
		output: "chunks/shearphoto-plugin/shearphoto-gif-effects-worker.js"
	},
	heic: {
		source: resolve(pluginDir, "shearphoto-heic-worker.js"),
		output: "chunks/shearphoto-plugin/shearphoto-heic-worker.js"
	}
};
function workerFilesPlugin() {
	const readMinified = async function(file) {
		const source = await fs.promises.readFile(file, "utf8");
		return (await transform(source, { loader: "js", minify: true, target: BUILD_TARGET })).code.trim() + "\n";
	};
	return {
		name: "shearphoto-worker-files",
		enforce: "pre",
		apply: "build",
		async buildStart() {
			const entries = Object.keys(WORKER_FILES);
			const sources = await Promise.all(entries.map(function(key) {
				return readMinified(WORKER_FILES[key].source);
			}));
			for (let i = 0; i < entries.length; i++) {
				this.emitFile({
					type: "asset",
					fileName: WORKER_FILES[entries[i]].output,
					source: sources[i]
				});
			}
		},
		generateBundle(options, bundle) {
			for (const name of Object.keys(bundle)) {
				const item = bundle[name];
				if (item.type !== "chunk" || item.code.indexOf(SOURCE_WORKER_DIR) < 0) continue;
				item.code = item.code.split(SOURCE_WORKER_DIR).join(DIST_WORKER_DIR);
			}
		}
	};
}

export default defineConfig({
	plugins: [workerFilesPlugin()],
	build: {
		target: BUILD_TARGET,
		assetsInlineLimit: ASSETS_INLINE_LIMIT,
		minify: "terser",
		terserOptions: TERSER_OPTIONS,
		lib: {
			entry: resolve(packageRoot, "src/index.js"),
			formats: ["es"],
			fileName: "shearphoto"
		},
		/*样式并成一份固定路径：适配层随包引入核心 CSS，构建时压缩后落到 chunks/css/shearphoto.css*/
		cssCodeSplit: false,
		rollupOptions: {
			external: ["vue"],
			output: {
				assetFileNames: function(assetInfo) {
					return assetInfo.name && /\.css$/i.test(assetInfo.name) ? "chunks/css/shearphoto.css" : "assets/[name]-[hash][extname]";
				},
				/*运行时模块统一进 chunks/shearphoto-plugin：语言包再往下进 lang*/
				chunkFileNames: function(chunkInfo) {
					const facade = String((chunkInfo && chunkInfo.facadeModuleId) || "").split("?")[0].replace(/\\/g, "/");
					if (facade.includes("/shearphoto-plugin/lang/")) return "chunks/shearphoto-plugin/lang/[name]-[hash].js";
					if (facade.includes("/shearphoto-plugin/")) return "chunks/shearphoto-plugin/[name]-[hash].js";
					return "chunks/[name]-[hash].js";
				}
			}
		}
	}
});
