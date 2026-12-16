import "./error-collector.js";
/*核心样式随包带入：dev 指向仓库源码 CSS，build 指向 npm 包产物里的 shearphoto.css*/
import "shearphoto/shearphoto.css";
import { createApp } from "vue";
import App from "./App.vue";

createApp(App).mount("#app");
