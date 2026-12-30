import "./error-collector.js";
/*核心样式由 shearphoto 运行时自动注入，入口不再单独 import shearphoto.css，避免规则重复*/
import { createApp } from "vue";
import App from "./App.vue";

createApp(App).mount("#app");
