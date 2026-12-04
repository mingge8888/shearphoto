import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
	build: {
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
