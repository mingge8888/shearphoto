<template>
	<!-- 演示页组件放在 views/ 下，改完热更新；用 hash 在 Vue 3 示例与商品放大镜示例之间切换 -->
	<component :is="view" />
</template>

<script setup>
import { onBeforeUnmount, onMounted, shallowRef } from "vue";
import IndexView from "./views/index.vue";
import MagnifierView from "./views/magnifier.vue";

const INDEX_TITLE = "shearphoto 3.0 · Vue 3 示例";
const MAGNIFIER_TITLE = "SHEARPHOTO · 商品放大镜演试";

function isMagnifierHash() {
	return window.location.hash.indexOf("magnifier") !== -1;
}

function resolveView() {
	return isMagnifierHash() ? MagnifierView : IndexView;
}

function syncPage() {
	view.value = resolveView();
	document.title = isMagnifierHash() ? MAGNIFIER_TITLE : INDEX_TITLE;
}

const view = shallowRef(resolveView());
document.title = isMagnifierHash() ? MAGNIFIER_TITLE : INDEX_TITLE;

onMounted(function () {
	window.addEventListener("hashchange", syncPage);
});

onBeforeUnmount(function () {
	window.removeEventListener("hashchange", syncPage);
});
</script>
