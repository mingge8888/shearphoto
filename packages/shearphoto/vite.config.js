import { defineConfig } from "vite";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

/*路径以配置文件所在目录为基准，不依赖执行时的 cwd*/
const packageRoot = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	plugins: [
		ViteImageOptimizer({
			/*PNG/WebP/AVIF/SVG 无损；JPEG 用 quality 100 + 4:4:4，视觉无损*/
			png: { compressionLevel: 9, effort: 10 },
			jpg: { quality: 100, chromaSubsampling: "4:4:4" },
			jpeg: { quality: 100, chromaSubsampling: "4:4:4" },
			webp: { lossless: true },
			avif: { lossless: true },
			gif: {},
			cache: true,
			cacheLocation: resolve(packageRoot, "../../node_modules/.cache/shearphoto-images/package"),
			logStats: true
		})
	],
	build: {
		/*图片不内联 base64，保持独立文件，方便浏览器缓存*/
		assetsInlineLimit: 0,
		minify: "terser",
		terserOptions: {
			compress: { passes: 2 },
			mangle: true
		},
		lib: {
			entry: resolve(packageRoot, "src/index.js"),
			formats: ["es"],
			fileName: function() {
				return "shearphoto-vue.js";
			}
		},
		cssCodeSplit: false,
		/*发布包不带 source map，减少体积；需要调试时本地临时打开即可*/
		sourcemap: false,
		emptyOutDir: true,
		rollupOptions: {
			external: ["vue"],
			output: {
				assetFileNames: function(assetInfo) {
					if (assetInfo.name && /\.css$/i.test(assetInfo.name)) {
						return "style.css";
					}
					return "assets/[name]-[hash][extname]";
				},
				chunkFileNames: "chunks/[name]-[hash].js"
			}
		}
	}
});
