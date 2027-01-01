import { useEffect, useState } from "react";
import IndexView from "./views/index.jsx";
import MagnifierView from "./views/magnifier.jsx";

const INDEX_TITLE = "shearphoto 3.0 · React 示例";
const MAGNIFIER_TITLE = "SHEARPHOTO · 商品放大镜演试";

function isMagnifierHash() {
	return window.location.hash.indexOf("magnifier") !== -1;
}

function resolveView() {
	return isMagnifierHash() ? "magnifier" : "index";
}

function pageTitle(view) {
	return view === "magnifier" ? MAGNIFIER_TITLE : INDEX_TITLE;
}

/* 首屏标题在模块加载时同步设置，避免直接刷新放大镜页时短暂显示首页标题 */
const initialView = resolveView();
document.title = pageTitle(initialView);

export default function App() {
	const [view, setView] = useState(initialView);

	useEffect(function () {
		function syncPage() {
			const next = resolveView();
			setView(next);
			document.title = pageTitle(next);
		}
		window.addEventListener("hashchange", syncPage);
		return function () {
			window.removeEventListener("hashchange", syncPage);
		};
	}, []);

	return view === "magnifier" ? <MagnifierView /> : <IndexView />;
}
