import "./error-collector.js";
/*核心样式由 shearphoto 运行时自动注入（injectCss: true），入口无需单独引入 CSS，避免规则重复*/
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("app")).render(<App />);
