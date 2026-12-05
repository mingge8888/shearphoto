import { defineConfig } from "vite";
import { resolve } from "path";
import losslessImages from "../../tools/lossless-images.mjs";

export default defineConfig({
	plugins: [losslessImages()],
	build: {
		/*图片不内联 base64，保持独立文件，方便浏览器缓存*/
		assetsInlineLimit: 0,
		lib: {
			entry: resolve(process.cwd(), "src/index.js"),
			formats: ["es"],
			fileName: function() {
				return "shearphoto-vue.js";
			}
		},
		cssCodeSplit: false,
		sourcemap: true,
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
