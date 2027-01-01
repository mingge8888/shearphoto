import fs from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";

/*路径以本文件所在目录（包根目录）为基准，不依赖执行时的 cwd*/
const packageRoot = dirname(fileURLToPath(import.meta.url));
const pluginDir = resolve(packageRoot, "../../shearphoto_common/core/shearphoto-plugin");

/*包自己的构建参数：不引用演示站的预设，npm 包可以独立构建*/
const BUILD_TARGET = "es2017";
const ASSETS_INLINE_LIMIT = 0;
const TERSER_OPTIONS = { compress: { passes: 2 } };
const BACKSLASH_RE = /\\/g;

/*Worker 以真实文件输出到 dist，适配层用文件 URL 创建 Worker，不再生成字符串 chunk / Blob。
  特效 / GIF / HEIC 共用同一份 Worker 脚本，只输出一个文件；源码里的相对路径用于开发模式直接读取仓库插件目录，构建后改写为 dist 内相对路径*/
const SOURCE_PLUGIN_DIR = "../../../shearphoto_common/core/shearphoto-plugin/";
const PLUGIN_OUTPUT_DIR = "chunks/shearphoto-plugin/";
const DIST_PLUGIN_DIR = "./" + PLUGIN_OUTPUT_DIR;
/*Worker 与主线程兜底共用、通过固定文件名加载的插件文件：源码目录与 dist 内保持同名同目录，同样压缩输出；
  顺序固定为 worker 在前、依赖在后，保证输出文件顺序稳定*/
const PLUGIN_ASSET_FILES = [
	"shearphoto-worker.js",
	"shearphoto-effects.js",
	"shearphoto-gif.js",
	"shearphoto-heic.js"
].map(function (fileName) {
	return {
		source: resolve(pluginDir, fileName),
		output: PLUGIN_OUTPUT_DIR + fileName
	};
});
async function readMinifiedPlugin(file) {
	const source = await fs.promises.readFile(file, "utf8");
	return (await transform(source, { loader: "js", minify: true, target: BUILD_TARGET })).code.trim() + "\n";
}
function workerFilesPlugin() {
	return {
		name: "shearphoto-worker-files",
		enforce: "pre",
		apply: "build",
		async buildStart() {
			const sources = await Promise.all(PLUGIN_ASSET_FILES.map(function (entry) {
				return readMinifiedPlugin(entry.source);
			}));
			for (let i = 0; i < PLUGIN_ASSET_FILES.length; i++) {
				this.emitFile({ type: "asset", fileName: PLUGIN_ASSET_FILES[i].output, source: sources[i] });
			}
		},
		generateBundle(_, bundle) {
			/*把适配层里的源码相对路径改为 dist 内真实插件文件路径*/
			for (const item of Object.values(bundle)) {
				if (item.type === "chunk" && item.code.includes(SOURCE_PLUGIN_DIR)) {
					item.code = item.code.split(SOURCE_PLUGIN_DIR).join(DIST_PLUGIN_DIR);
				}
			}
		}
	};
}

/*运行时模块统一进 chunks/shearphoto-plugin：语言包再往下进 lang；Vue/React 两个入口共用同一份输出规则*/
function chunkFileNames(chunkInfo) {
	const facadeId = chunkInfo.facadeModuleId;
	const facade = (typeof facadeId === "string" ? facadeId : "").split("?")[0].replace(BACKSLASH_RE, "/");
	if (facade.includes("/shearphoto-plugin/lang/")) return PLUGIN_OUTPUT_DIR + "lang/[name]-[hash].js";
	if (facade.includes("/shearphoto-plugin/")) return PLUGIN_OUTPUT_DIR + "[name]-[hash].js";
	return "chunks/[name]-[hash].js";
}

/*Vue/React 两个库入口共用的构建配置：入口文件、产物名、框架 external 与是否清空产物由调用方指定*/
export function createLibConfig(options) {
	return {
		plugins: [workerFilesPlugin()],
		build: {
			target: BUILD_TARGET,
			assetsInlineLimit: ASSETS_INLINE_LIMIT,
			minify: "terser",
			terserOptions: TERSER_OPTIONS,
			emptyOutDir: options.emptyOutDir !== false,
			lib: {
				entry: resolve(packageRoot, options.entry),
				formats: ["es"],
				fileName: options.fileName
			},
			rollupOptions: {
				external: options.external,
				output: {
					chunkFileNames: chunkFileNames
				}
			}
		}
	};
}
