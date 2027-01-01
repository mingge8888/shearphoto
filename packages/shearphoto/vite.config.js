import { defineConfig } from "vite";
import { createLibConfig } from "./vite.shared.js";

export default defineConfig(createLibConfig({
	entry: "src/vue.js",
	fileName: "shearphoto.vue",
	external: ["vue"]
}));
