import { defineConfig } from "vite";
import { createLibConfig } from "./vite.shared.js";

/*Vue 入口先构建并清空 dist，React 入口只追加自己的入口与动态 chunk*/
export default defineConfig(createLibConfig({
	entry: "src/react.js",
	fileName: "shearphoto.react",
	external: ["react"],
	emptyOutDir: false
}));
