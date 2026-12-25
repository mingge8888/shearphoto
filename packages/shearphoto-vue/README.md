# shearphoto-vue

shearphoto 3.0 正式版的 Vue 3 插件封装，`shearphoto` 的别名包。

本包只做转出：组件、类型、按需加载的 Worker 与样式都来自 [`shearphoto`](https://www.npmjs.com/package/shearphoto)，两个包名安装后的用法完全一致。

## 安装

```bash
npm install shearphoto-vue
```

`vue` 需要单独安装，版本要求 `^3.2.0`。

本包只提供 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，不支持 CommonJS `require()`。

## 使用

```js
import { createApp } from "vue";
import shearphotoplugin from "shearphoto-vue";
import App from "./App.vue";

createApp(App).use(shearphotoplugin).mount("#app");
```

```vue
<template>
	<shearphoto ref="photoRef" :options="options" @complete="onComplete" />
</template>

<script setup>
import { ref } from "vue";
import { shearphoto } from "shearphoto-vue";

const photoRef = ref(null);
const options = {
	uploadUrl: "/api/shearphoto",
	saveImgDimension: [250, 100, 50],
	isEffects: true
};
const onComplete = (serverdata) => {
	console.log(serverdata);
};
</script>
```

样式默认由核心在首次 `init` 时自动注入；需要外链样式时再引入：

```js
import "shearphoto-vue/shearphoto.css";
```

旧版样式路径 `shearphoto-vue/style.css` 同样保留，指向同一份样式。

## 文档

完整参数、事件与示例请查看 [shearphoto README](https://www.npmjs.com/package/shearphoto) 或 [在线开发手册](https://mingge8888.github.io/shearphoto/官方开发手册.html)。

## 许可

MIT License，Copyright (c) 2026 明哥（大头仔）。
