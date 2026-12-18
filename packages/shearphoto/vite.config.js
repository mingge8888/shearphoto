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

/*Worker 源码不进 src 文件：由虚拟模块在构建/开发时直接读取、压缩并导出字符串，
  产物直接落到 dist/chunks/shearphoto-plugin*/
const WORKER_VIRTUAL = {
	gifEffects: "virtual:shearphoto-gif-effects-worker",
	heic: "virtual:shearphoto-heic-worker"
};
export function workerSourcePlugin() {
	const files = {
		gifEffects: resolve(pluginDir, "shearphoto-gif-effects-worker.js"),
		heic: resolve(pluginDir, "shearphoto-heic-worker.js")
	};
	const sheet = function(source) {
		return "export default " + JSON.stringify(source) + ";\n";
	};
	return {
		name: "shearphoto-worker-source",
		enforce: "pre",
		resolveId: function(id) {
			return id === WORKER_VIRTUAL.gifEffects || id === WORKER_VIRTUAL.heic ? "\0" + id : null;
		},
		load: async function(id) {
			if (id === "\0" + WORKER_VIRTUAL.gifEffects) {
				/*特效与 GIF 处理全部在 shearphoto-gif-effects-worker.js 内完成，直接压缩导出*/
				const raw = await fs.promises.readFile(files.gifEffects, "utf8");
				const code = (await transform(raw, { loader: "js", minify: true, target: BUILD_TARGET })).code.trim();
				return sheet(code + ";\n");
			}
			if (id === "\0" + WORKER_VIRTUAL.heic) {
				return sheet(await fs.promises.readFile(files.heic, "utf8"));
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
				/*运行时模块与 Worker 产物统一进 chunks/shearphoto-plugin：语言包再往下进 lang，Worker 按用途命名*/
				chunkFileNames: function(chunkInfo) {
					const facade = String((chunkInfo && chunkInfo.facadeModuleId) || "").split("?")[0].replace(/\\/g, "/");
					/*特效 + GIF 合一的 Blob Worker 源码（虚拟模块直接生成）*/
					if (facade.includes(WORKER_VIRTUAL.gifEffects)) return "chunks/shearphoto-plugin/shearphoto-gif-effects-worker-[hash].js";
					/*HEIC 专用 Worker 源码（虚拟模块直接生成）*/
					if (facade.includes(WORKER_VIRTUAL.heic)) return "chunks/shearphoto-plugin/shearphoto-heic-worker-[hash].js";
					if (facade.includes("/shearphoto-plugin/lang/")) return "chunks/shearphoto-plugin/lang/[name]-[hash].js";
					if (facade.includes("/shearphoto-plugin/")) return "chunks/shearphoto-plugin/[name]-[hash].js";
					return "chunks/[name]-[hash].js";
				}
			}
		}
	}
});
