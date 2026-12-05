<div align="center">

<img src="shearphoto_common/images/logo.png" alt="ShearPhoto" height="52" />

# ShearPhoto 3.0 正式版

**纯原生 JavaScript 图片裁剪 / 头像截取插件**

支持本地选图 · 相册 · 摄像头拍照 · 拖动缩放 · 旋转 · 图片特效 · HTML5 本地压缩

![JavaScript](https://img.shields.io/badge/JavaScript-ES5+-F7DF1E?logo=javascript&logoColor=black)
![Vue 3](https://img.shields.io/badge/Vue-3.x-42B883?logo=vue.js&logoColor=white)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

[一键运行](#一键运行演示) · [在线演示](#在线演示) · [快速开始](#快速开始) · [参数总览](#参数总览) · [回调](#回调与事件) · [方法](#实例方法) · [移动端](#移动端适配) · [摄像头](#摄像头拍照) · [常见问题](#常见问题)

</div>

---

## 一键运行演示

仓库采用 npm workspaces 管理，`apps/playground/` 是本地演示应用，`packages/shearphoto-vue/` 是 npm 包。在仓库根目录执行即可直接运行根目录的 `index.vue`，并自动拉起 PHP 接口，不需要单独部署后端。

环境要求：Node.js >= 22.12（`node -v` 检查）。

```bash
npm install
npm run dev
```

也可以合并成一条：

```bash
npm install && npm run dev
```

停止演示服务：

```bash
npm run stop
```

`npm run stop` 会结束本项目的 Vite（5173 / 4173）和 PHP（8765），适合 `Ctrl+Z` 挂起后清理残留进程。

启动成功后终端会输出类似内容：

```text
[php] 已启动 127.0.0.1:8765（.../php-dev/php）

VITE v8.4.1  ready in 451 ms
➜  Local:   http://127.0.0.1:5173/
[php] PHP 8.4.23 Development Server (http://127.0.0.1:8765) started
```

两个地址的用途：

| 地址 | 内容 |
| --- | --- |
| `http://127.0.0.1:5173/` | 脚手架页面，直接加载根目录 `index.vue`，修改后热更新 |
| `http://127.0.0.1:8765/` | PHP 内置服务器，以仓库根目录为站点根，可打开三个 HTML 示例 |

> Vite 监听 `0.0.0.0`，同一 Wi-Fi 下的手机可以用电脑局域网 IP 访问，例如 `http://192.168.3.33:5173/`。PHP 仍只监听本机，保存接口由 Vite 代理转发。

`npm run dev` 自动完成以下事情：

1. 启动 Vite（5173），`src/App.vue` 直接 `import` 根目录的 `index.vue`
2. `vite.config.js` 中的 `phpServer()` 插件自动启动 PHP（8765）
3. `/shearphoto_common` 静态资源映射到仓库目录，`/shearphoto_common/php/*` 反向代理到 8765
4. 关闭 Vite（Ctrl+C）时同步结束 PHP 子进程

因此选图、旋转、保存截图等完整流程都可以在本地直接体验。

### 生产构建

```bash
npm run build             # 先构建 npm 包，再构建演示站
npm run build:lib         # 只构建 packages/shearphoto-vue
npm run build:playground  # 只构建 apps/playground
npm run preview           # 本地预览构建结果（127.0.0.1:4173）
npm run stop              # 停止本项目的 Vite 和 PHP 服务（5173 / 4173 / 8765）
```

构建产物：

- `packages/shearphoto-vue/dist/`：npm 包，JS/CSS 已压缩，图片输出为独立文件
- `apps/playground/dist/`：演示站，图片不内联 base64；PNG/JPEG/GIF/SVG 构建期无损压缩（JPEG 使用 jpegtran，GIF 使用 gifsicle WASM）

部署时把 `apps/playground/dist/` 和 `shearphoto_common/` 放到站点根目录，静态文件交给 Nginx/Apache，PHP 接口交给 PHP-FPM。Vite 的 dev proxy 只用于本地开发，生产环境需要 Web 服务器直接转发 `/shearphoto_common/php`。

> JPEG 无损压缩使用仓库内置的 macOS x64 `jpegtran`；Windows/Linux 会优先使用 PATH 中的 `jpegtran`，找不到时自动跳过 JPEG，不影响构建。GIF 使用 gifsicle WASM，跨平台可用。

---

## 目录

- [一键运行演示](#一键运行演示)
- [特性一览](#特性一览)
- [在线演示](#在线演示)
- [目录结构](#目录结构)
- [快速开始](#快速开始)
- [Vue 3 用法](#vue-3-用法)
- [参数总览](#参数总览)
- [参数详解](#参数详解)
- [回调与事件](#回调与事件)
- [实例方法](#实例方法)
- [多实例用法](#多实例用法)
- [移动端适配](#移动端适配)
- [摄像头拍照](#摄像头拍照)
- [特效说明](#特效说明)
- [本地调试](#本地调试)
- [常见问题](#常见问题)
- [浏览器兼容性](#浏览器兼容性)
- [版权说明](#版权说明)

---

## 特性一览

| 能力 | 说明 |
| --- | --- |
| **本地选图** | 支持 JPG / PNG / GIF，选择后立即进入裁剪 |
| **HTML5 压缩** | 大图在浏览器本地压缩，减少传输体积 |
| **自由裁剪** | 拖动图片、拖动截框、拉伸截框，实时预览 |
| **相册选择** | 内置相册数据，可替换为自己的图片 |
| **摄像头拍照** | HTTPS / localhost 下使用页面内摄像头；HTTP 手机端自动改用系统相机 |
| **旋转** | 支持左转 / 右转 |
| **动态比例** | 支持 1:1、3:4、4:3 或自由比例 |
| **图片特效** | 美肤、素描、复古等，优先在 Worker 中处理 |
| **多实例** | 同一页面可放多个裁剪器，互不干扰 |
| **移动端自适应** | 760px 以下自动切换移动布局，特效栏固定在左侧，截图区与按钮自动重排 |
| **完成界面自适应** | 移动端截图结果界面按内容增高，原尺寸图片完整显示、不滚动 |
| **Vue 3** | 提供插件式组件封装 |
| **零依赖** | 不依赖 jQuery 或任何前端框架 |

---

## 在线演示

全部示例已部署到 GitHub Pages，按引入方式分类：

| 分类 | 示例 | 说明 | 地址 |
| --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `ShearPhoto.css` + `ShearPhoto.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入 `ShearPhoto.esm.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) |
| Vue 3（CDN） | `index-vue.html` | 页面内 CDN 引入 Vue 3，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) |
| Vue 3（单文件组件） | `index.vue` | 需 Vite / Vue CLI + npm 包构建，作为演示应用示例 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) |

> 在线演示部署在 GitHub Pages，只能体验选图、旋转、特效等前端交互；保存截图需要本地启动 PHP，见[一键运行演示](#一键运行演示)。
> 想在本地运行 `index.vue`，见[一键运行演示](#一键运行演示)。

## 目录结构

```text
shearphoto/
├─ index.html                        # 原生 <script> 引入示例
├─ index-module.html                 # ESM 模块化引入示例
├─ index-vue.html                    # Vue 3（CDN）示例
├─ index.vue                         # Vue 3 单文件组件示例
├─ shearphoto_common/
│  ├─ css/
│  │  └─ ShearPhoto.css              # 插件样式（含移动端布局）
│  ├─ js/
│  │  ├─ ShearPhoto.js               # 核心（ES5 语法，可被旧内核解析）
│  │  ├─ ShearPhoto.esm.js           # ESM 入口（薄封装，转发到 ShearPhoto.js）
│  │  ├─ alloyimage.js               # 特效引擎，首次使用特效时按需加载
│  │  ├─ effects-worker.js           # 特效 Worker，按需加载
│  │  └─ vue/                        # 演示页使用的 Vue 运行文件
│  ├─ images/                        # 背景图、图标、默认图
│  ├─ file/
│  │  ├─ photo/                      # 示例图片 / 相册素材
│  │  └─ shearphoto_file/            # 截图输出目录（需可写）
│  └─ php/
│     ├─ shearphoto.php              # 截图接口
│     └─ shearphoto.config.php       # 后端配置
├─ apps/playground/                  # Vite + Vue 3 演示应用（运行根目录 index.vue）
├─ packages/shearphoto-vue/          # npm 包（Vue 3 组件 + dist 构建产物）
├─ tools/lossless-images.mjs         # 构建期图片无损压缩插件
├─ php-dev/                          # 便携 PHP、开发用 php.ini、start.sh / start.bat
├─ package.json                      # npm workspaces 与根目录脚本
└─ README.md
```

---

## 快速开始

### 1. 引入资源

```html
<link rel="stylesheet" href="shearphoto_common/css/ShearPhoto.css" />
<script src="shearphoto_common/js/ShearPhoto.js"></script>
```

### 2. 准备容器

```html
<div id="my-photo"></div>
```

### 3. 初始化

```html
<script>
  window.ShearPhoto.MINGGE(function () {
    var photo = new ShearPhoto;
    photo.init({
      container: "my-photo",
      relativeUrl: "shearphoto_common/",
      uploadUrl: "shearphoto_common/php/shearphoto.php"
    });
  });
</script>
```

> `ShearPhoto.MINGGE(fn)` 等价于在 DOM 就绪后执行 `fn`。
> `alloyimage.js` 和 `effects-worker.js` 不需要首屏引入，首次使用特效时会自动加载。

### 4. 最简写法

```js
var photo = new ShearPhoto;
photo.init({
  container: "my-photo",
  relativeUrl: "shearphoto_common/",
  uploadUrl: "shearphoto_common/php/shearphoto.php"
});
```

`relativeUrl` 与 `uploadUrl` 均为必填项：前者指向静态资源目录（不自动推断），后者是截图接口地址（不自动拼接）。

### 5. 直接载入图片

```js
photo.run("shearphoto_common/file/photo/1.jpg");
```

### 6. 模块化 / ESM 引入

原生 `<script src>` 与 ESM 使用同一个核心，参数、回调和方法完全一致。

```html
<link rel="stylesheet" href="shearphoto_common/css/ShearPhoto.css" />

<script type="module">
  import ShearPhoto from "./shearphoto_common/js/ShearPhoto.esm.js";

  ShearPhoto.MINGGE(function () {
    var photo = new ShearPhoto;
    photo.init({
      container: "my-photo",
      //静态资源目录：必填
      relativeUrl: "shearphoto_common/",
      uploadUrl: "shearphoto_common/php/shearphoto.php"
    });
  });
</script>
```

ESM 入口同时提供命名导出：

```js
import ShearPhoto, { Camera, MyAjax } from "./shearphoto_common/js/ShearPhoto.esm.js";
```

Vite / Webpack 中可以直接引用，或配置别名：

```js
import ShearPhoto from "@/shearphoto_common/js/ShearPhoto.esm.js";
```

注意：

- CSS 仍需单独引入；
- ESM 入口依赖 `window` 和 DOM，不支持 SSR；
- 同一页面不要同时加载 `ShearPhoto.js` 和 `ShearPhoto.esm.js`，否则核心会重复执行；
- 完整示例见 [index-module.html](index-module.html)。

---

## Vue 3 用法

### 安装

```bash
npm install shearphoto-vue
```

组件依赖 `vue ^3.2.0`，项目里已有 Vue 3 就不用重复安装。包内已包含核心 JS、效果引擎、样式和图片，不需要另外下载。

安装后把静态资源复制到项目的 `public` 目录（路径可自定义，保持和 `relativeUrl` 一致即可）：

```bash
mkdir -p public/shearphoto_common
cp -R node_modules/shearphoto-vue/images public/shearphoto_common/
cp -R node_modules/shearphoto-vue/js public/shearphoto_common/
```

对应的参数：

```js
const options = {
  //静态资源目录：必填，指向 public/shearphoto_common/
  relativeUrl: "/shearphoto_common/",
  //截图接口：必填
  uploadUrl: "/shearphoto_common/php/shearphoto.php"
};
```

### 注册插件

```js
import { createApp } from "vue";
import ShearPhotoPlugin from "shearphoto-vue";
import "shearphoto-vue/style.css";
import App from "./App.vue";

createApp(App).use(ShearPhotoPlugin).mount("#app");
```

### 使用组件

```vue
<template>
  <ShearPhoto
    ref="photoRef"
    :options="options"
    @complete="onComplete"
    @ready="onReady"
    @error="onError"
  />
</template>

<script setup>
import { ref } from "vue";

const photoRef = ref(null);

const options = {
  relativeUrl: "shearphoto_common/",
  uploadUrl: "shearphoto_common/php/shearphoto.php",
  proportional: [1, 130, 130],
  preview: [150]
};

function onComplete(serverdata) {
  console.log(serverdata);
}

function onReady(instance) {
  console.log("ShearPhoto 实例：", instance);
}

function onError(error) {
  console.error("初始化失败：", error);
}
</script>
```

> `container` 由组件自动注入，**不要自己传**。

完整可运行示例见根目录 [index.vue](index.vue)，包含全部参数注解、事件和 ref 方法调用。

### 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `complete` | `ShearPhotoResult[]` | 截图完成，返回后端数据 |
| `ready` | `ShearPhotoInstance` | 组件初始化完成 |
| `error` | `Error` | 核心加载或初始化失败 |

### 通过 ref 调用方法

```js
photoRef.value.save();                  //保存截图
photoRef.value.rotate("left");          //左转
photoRef.value.rotate("right");         //右转
photoRef.value.again();                 //重新选择
photoRef.value.setProportional(3 / 4);  //修改比例
photoRef.value.instance;                //原始 ShearPhoto 实例
```

### 注意事项

1. `options` 只在组件挂载时读取，挂载后修改不会自动重建实例；
2. 截图完成可用 `@complete` 事件；若在 options 中配置 `complete`，会接管内置完成界面，需要在回调里调用 `this.renderComplete(serverdata)`；
3. 包只提供 ESM 入口，不支持 CommonJS `require()`；
4. `vue` 需要单独安装，版本要求 `^3.2.0`。

---

## 参数总览

所有参数通过 `photo.init(options)` 传入，未传的参数使用 `window.ShearPhoto.defaults` 中的默认值。

### 基础参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `container` | `string \| HTMLElement` | **必填** | 挂载容器，可传元素 id 或 DOM 对象 |
| `relativeUrl` | `string` | **必填** | 静态资源目录（`images`、`js`），不自动推断，与后端接口无关 |
| `uploadUrl` | `string` | **必填** | 截图接口地址；插件不做自动拼接，未配置时点击保存会提示 |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的参数，默认空值不传 |
| `beforeSubmit` | `function \| false` | `false` | 提交后端前的钩子，签名 `(postData, instance)`；直接修改 `postData` 即生效，返回 `false` 取消本次提交 |
| `complete` | `function \| false` | `false` | 截图完成回调 `(serverdata)`，也可初始化后赋值 `photo.complete` |

### 尺寸与比例

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `scopeWidth` | `number \| string` | `500` | 编辑区宽度；数字为像素，`"100%"` 占满可用宽度（自动扣除特效栏、即时预览） |
| `scopeHeight` | `number \| string` | `500` | 编辑区高度；数字为像素，`"100%"` 表示与 `scopeWidth` 等高 |
| `proportional` | `number[]` | `[1, 130, 130]` | `[宽高比, 截框初始宽, 截框初始高]`；比例不为 `0` 时高度自动换算，第三项无效 |
| `Min` | `number` | `50` | 截框允许的最小尺寸 |
| `Max` | `number` | `500` | 载入图片时允许的最大宽 / 高 |
| `preview` | `number[] \| false` | `[150]` | 即时预览图宽度数组，可传多个值，`false` 关闭 |
| `album` | `array \| false` | `false` | 相册数据，格式 `[{ src, url }]`，默认关闭 |

### 移动端参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局 |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的视口 / 容器宽度阈值（像素） |
| `mobileScopeWidth` | `number` | `500` | 移动端编辑区最大宽度，`0` 表示不额外限制 |
| `mobileEffectsHeight` | `number` | `500` | 移动端效果栏最大高度，`0` 表示与编辑区等高 |
| `mobilePreview` | `boolean` | `false` | 移动端是否显示即时预览，默认隐藏 |

> `scopeHeight` 的百分比以 `scopeWidth` 为参照：若 `scopeWidth: "100%"`、`scopeHeight: "100%"`，编辑区就是可用宽度的正方形。百分比会先解析成像素，再参与移动端收缩计算；桌面端扣特效栏和预览，移动端只扣特效栏。
>
> 窗口尺寸变化时会自动重算布局并即时切换 PC / 移动端，已载入的图片、旋转和特效都会保留。

### HTML5 与压缩

> 上传方式固定使用 HTML5：图片在浏览器本地压缩、截图后直接提交，不再有旧版 Flash 流程。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `HTML5MAX` | `number` | `800` | 输出截图最大宽 / 高，`0` 表示不限制 |
| `HTML5Quality` | `number` | `1` | 输出截图质量，取值 `0 ~ 1` |
| `HTML5FilesSize` | `number` | `50` | 选择图片大小上限（MB） |
| `HTML5Effects` | `boolean` | `true` | 是否启用截图特效 |
| `HTML5ZIP` | `[number, number] \| false` | `[800, 1]` | 载入大图前压缩：`[最大边, 质量]`，`false` 表示不压缩 |
| `selectImage` | `boolean` | `true` | 是否显示“选择照片”入口，`false` 隐藏本地选图 |
| `camera` | `boolean` | `true` | 是否显示“拍摄照片”入口，`false` 完全隐藏拍照功能 |

### 外观与交互

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `backgroundColor` | `string` | `"#000"` | 遮罩颜色 |
| `backgroundOpacity` | `number` | `0.6` | 遮罩透明度 |
| `Border` | `number` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细 |
| `BorderStyle` | `string` | `"solid"` | 静态边框样式 |
| `BorderColor` | `string` | `"#09F"` | 静态边框颜色 |
| `traverse` | `boolean` | `true` | 拖动或拉伸截框时大图是否跟随移动 |
| `translate3d` | `boolean` | `false` | 是否用 `translate3d` 移动，移动端可开启以提升流畅度 |

---

## 参数详解

### `container`

可传 id 字符串，也可直接传 DOM：

```js
photo.init({ container: "my-photo" });
photo.init({ container: document.getElementById("my-photo") });
```

### `relativeUrl`

必填，只表示**静态资源目录**（`images`、`js`），与后端接口 `uploadUrl` 相互独立。

- 插件不再自动推断，必须在 `init` 中显式传入；
- 支持相对路径、绝对路径和 CDN 地址。

```js
photo.init({
  container: "my-photo",
  relativeUrl: "/static/shearphoto_common/"
});
```

### `uploadUrl`

后端截图接口地址，与静态资源目录无关。TP、Laravel 等框架直接写自己的路由：

```js
photo.init({
  container: "my-photo",
  relativeUrl: "/static/shearphoto_common/",
  uploadUrl: "/index.php/api/crop"
});
```

`uploadUrl` 为必填项，插件不再自动拼接。静态资源在 CDN、接口在独立服务器时，同样通过 `uploadUrl` 指定接口地址；跨域部署时后端需要允许 CORS。

后端返回的 `ImgUrl` 支持三种写法：

| 写法 | 示例 | 处理方式 |
| --- | --- | --- |
| 相对路径 | `"file/shearphoto/a.jpg"` | 拼接 `relativeUrl` |
| 根路径 | `"/uploads/a.jpg"` | 原样使用 |
| 完整地址 | `"https://cdn.com/a.jpg"` | 原样使用 |

因此 TP / Laravel 把裁剪结果保存到 `/uploads` 时，直接返回 `/uploads/xxx.jpg` 即可，不会被错误拼接。

> 跨域加载相册图片时，图片服务器必须返回 `Access-Control-Allow-Origin`，否则 canvas 会被污染，保存截图会失败。本地选图和拍照不受影响。

### `proportional`

格式：`[宽高比, 截框初始宽, 截框初始高]`

> 第一项不为 `0` 时，高度按宽度自动换算，第三项“截框初始高”无效；只有第一项为 `0` 时，第三项高度才生效。

```js
proportional: [1, 130, 130]      // 1:1
proportional: [3 / 4, 100, 100]  // 3:4
proportional: [0, 100, 100]      // 不限制比例
```

也可以运行时修改：

```js
photo.SetProportional(3 / 4);
```

### `selectImage` 与 `camera`

分别控制“选择照片”和“拍摄照片”两个入口：

```js
photo.init({
  container: "my-photo",
  selectImage: true,   // 显示本地选图
  camera: false        // 隐藏拍照入口
});
```

剩余入口会自动重新排布：3 个保持原位置，2 个上下居中，1 个垂直居中；全部关闭时整层选择界面自动隐藏。

拍照入口在不同环境下的表现：

| 环境 | 表现 |
| --- | --- |
| HTTPS 或 localhost + 支持的浏览器 | 打开页面内摄像头，拍照后直接裁剪 |
| HTTP 局域网 + 手机 | 自动改用系统相机（`<input type="file" capture="environment">`） |
| HTTP + 桌面浏览器 | 自动隐藏拍照入口（浏览器不允许调用摄像头） |
| `camera: false` | 完全隐藏拍照入口 |

### `preview`

```js
preview: [150]        // 一个预览图
preview: [150, 300]   // 两个不同宽度的预览图
preview: false        // 关闭预览
```

### `album`

```js
album: [
  { src: "shearphoto_common/file/photo/1.jpg", url: "file/photo/1.jpg" },
  { src: "shearphoto_common/file/photo/2.jpg", url: "file/photo/2.jpg" }
]
```

`src` 是页面显示的图片地址，`url` 是提交给后端的相对路径。默认 `false`（关闭相册）。

### `extraParams`

默认 `false`，表示不额外提交参数。需要时传对象：

```js
extraParams: {
  userId: 1,
  token: "abc"
}
```

### `HTML5ZIP`

```js
HTML5ZIP: [800, 1]   // 载入前把大图压到最大边 800，质量 1
HTML5ZIP: false      // 不压缩
```

### 完整配置示例

```js
window.ShearPhoto.MINGGE(function () {
  var photo = new ShearPhoto;

  photo.init({
    container: "my-photo",
    relativeUrl: "shearphoto_common/",
    uploadUrl: "shearphoto_common/php/shearphoto.php",
    scopeWidth: 500,
    scopeHeight: 500,
    proportional: [1, 130, 130],
    Min: 50,
    Max: 500,
    preview: [150, 300],
    HTML5MAX: 800,
    HTML5Quality: 1,
    HTML5FilesSize: 50,
    HTML5Effects: true,
    HTML5ZIP: [800, 1],
    selectImage: true,
    camera: true,
    album: false,
    extraParams: { userId: 1 },
    complete: function (serverdata) {
      console.log(serverdata);
    }
  });
});
```

---

## 回调与事件

### `complete`

可以直接写在 `init` 参数里，也支持 `photo.complete = fn` 的写法：

```js
photo.init({
  container: "my-photo",
  complete: function (serverdata) {
    for (var i = 0; i < serverdata.length; i++) {
      var item = serverdata[i];
      console.log(item.ImgName, item.ImgWidth, item.ImgHeight);
      console.log("完整地址：" + this.arg.relativeUrl + item.ImgUrl);
    }

    //使用插件内置结果界面；只想自己处理时可删掉
    this.renderComplete(serverdata);
  }
});
```

```js
//也可以初始化后再赋值
photo.complete = function (serverdata) {
  console.log(serverdata);
};
```

### 返回数据结构

`serverdata` 是数组，每项对应一种输出尺寸：

```js
[
  {
    ImgUrl: "file/shearphoto_file/xxx_150x150.jpg", //相对路径
    ImgName: "xxx_150x150.jpg",                     //文件名
    ImgWidth: 150,
    ImgHeight: 150
  }
]
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `ImgUrl` | `string` | 图片相对路径（也可能是根路径或完整地址，取决于后端） |
| `ImgName` | `string` | 图片文件名 |
| `ImgWidth` | `number` | 图片宽度 |
| `ImgHeight` | `number` | 图片高度 |

> 相对路径的完整地址 = `photo.arg.relativeUrl + item.ImgUrl`。

### `photo.on`

```js
photo.on("complete", function (serverdata) {
  console.log(serverdata);
});
```

### `beforeSubmit`

在截图发往后端之前执行，可用于补 token、改参数或拦截提交。

```js
photo.init({
  container: "my-photo",
  extraParams: { uid: 1001 },
  beforeSubmit: function (postData) {
    //postData 就是最终提交内容，和后端接收的字段完全一致
    postData.token = "your-token";

    //修改图片字段会影响截图输出
    //postData.ShearPhotoIW = 300;
    //postData.ShearPhotoIH = 300;
    //postData.UpFile = new Blob([...], { type: "image/jpeg" });

    //直接修改 postData 就会提交，不需要 return 它
    return true;
    //return false; //取消本次提交
  }
});
```

`beforeSubmit` 只有一个参数 `postData`，它就是最终提交内容，与后端收到的字段一一对应；直接修改字段即生效。

| 字段 | 说明 |
| --- | --- |
| 你自己 `extraParams` 里的字段 | 原样提交，可增删改 |
| `ShearPhotoIW` / `ShearPhotoIH` | 输出宽 / 高，修改会影响实际输出 |
| `ShearPhotoFW` / `ShearPhotoFH` | 截图框宽 / 高 |
| `ShearPhotoP` | 截图比例 |
| `UpFile` | 裁剪后的图片 Blob，可替换成自己处理过的图片再上传 |

`postData` 里除上述字段外不会多发其他内容；`extraParams` 中不要使用 `ShearPhoto*` 和 `UpFile` 这些保留名。

---

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `photo.init(options)` | 初始化并挂载 |
| `photo.run(url)` | 直接载入一张图片 |
| `photo.Rotate("left")` | 向左旋转 |
| `photo.Rotate("right")` | 向右旋转 |
| `photo.SetProportional(value)` | 动态修改截框比例 |
| `photo.SendPHP(postData)` | 触发保存截图 |
| `photo.again()` | 重新选择图片 |
| `photo.destroy()` | 销毁实例 |
| `photo.on(event, fn)` | 绑定事件 |

```js
photo.run("shearphoto_common/file/photo/1.jpg"); //载入图片
photo.Rotate("right");                            //右转
photo.SetProportional(0.75);                      //改成 3:4
photo.SendPHP({ userId: 1 });                     //保存截图
photo.again();                                    //重新选图
```

---

## 多实例用法

```html
<div id="photo-a"></div>
<div id="photo-b"></div>

<script>
  window.ShearPhoto.MINGGE(function () {
    var a = new ShearPhoto;
    a.init({
      container: "photo-a",
      uploadUrl: "shearphoto_common/php/shearphoto.php"
    });

    var b = new ShearPhoto;
    b.init({
      container: "photo-b",
      uploadUrl: "shearphoto_common/php/shearphoto.php",
      proportional: [3 / 4, 100, 100],
      preview: [120]
    });
  });
</script>
```

每个实例都有独立的内部状态、随机 `id` 前缀和 `.sp-widget` 根节点，CSS 限定在 `.sp-*` 作用域内，多个实例互不影响。

---

## 移动端适配

满足 `mobileBreakpoint`（默认 760px，取视口与容器宽度中较小值）即进入移动端布局。

### 布局规则

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽 104px；`HTML5Effects: false` 或特效栏关闭时不占宽度 |
| 截图区 | 占满剩余宽度，按 `scopeHeight / scopeWidth` 等比缩放，超出不再横向滚动 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认隐藏，设置 `mobilePreview: true` 后显示 |
| 选择入口 | 三个入口按剩余数量自动垂直居中；按钮 168×56，间距 40px，降低误触 |
| 完成界面 | 替换编辑区，按内容自适应增高，原尺寸图片完整显示、不滚动、不整屏覆盖 |

### 手势

- 单指拖动图片或截框；
- 拉伸截框四角 / 四边调整大小；
- 双指捏合缩放图片；
- 截图区设置 `touch-action: none`，避免浏览器手势抢占拖动；
- 屏幕旋转、窗口尺寸变化后自动重新排版，已载入图片和特效保留。

### 常用调整

```js
photo.init({
  container: "my-photo",
  mobile: true,
  mobileBreakpoint: 760,
  mobileScopeWidth: 420,   //限制移动端编辑区最大宽度
  mobilePreview: false,    //移动端隐藏即时预览
  translate3d: true        //移动端建议开启，拖动更顺滑
});
```

---

## 摄像头拍照

### 环境要求

浏览器只在**安全上下文**下允许 `getUserMedia`：

| 地址 | 页面内摄像头 |
| --- | :---: |
| `https://` 域名 | 可用 |
| `http://localhost` / `http://127.0.0.1` | 可用 |
| `http://192.168.x.x`（局域网） | 不可用 |

### 自动降级策略

插件按环境自动选择方案，不需要额外配置：

1. **安全上下文 + 支持 getUserMedia**：点击“拍摄照片”打开页面内摄像头，拍照后直接进入裁剪；
2. **HTTP 局域网 + 手机**：自动改用系统相机（`capture="environment"`），调用手机原生拍照后进入裁剪；
3. **HTTP + 桌面浏览器**：浏览器无法调用摄像头，自动隐藏“拍摄照片”入口；
4. **`camera: false`**：无论什么环境都隐藏拍照入口。

如果只想保留某一种入口：

```js
photo.init({
  container: "my-photo",
  selectImage: false,  //只要拍照 + 相册
  camera: true
});
```

> 上线建议直接配置 HTTPS。这样页面内摄像头和系统相机降级都能正常工作。

---

## 特效说明

插件根据 `HTML5Effects` 决定是否显示特效：

```js
photo.init({
  container: "my-photo",
  HTML5Effects: true   //开启
});
```

### 处理流程

```text
点击特效
  ↓
检查当前实例缓存
  ↓ 命中 → 直接使用
  ↓ 未命中
优先交给 Web Worker 处理
  ↓ 成功 → 回传 Blob → 写入缓存
  ↓ 失败或超时（5 秒）
回退主线程处理
```

> 极旧浏览器没有 `Promise` 时，会直接在主线程同步处理，不会报错。

### 相关文件

| 文件 | 作用 |
| --- | --- |
| `shearphoto_common/js/alloyimage.js` | 特效引擎，按需加载 |
| `shearphoto_common/js/effects-worker.js` | Worker 脚本，按需加载 |

> 部署时请保留这两个文件，并确保 `relativeUrl` 指向正确目录。
> `effects-worker.js` 未部署时，Worker 创建失败会自动回退主线程，功能仍可用，但切换特效时可能卡顿。

---

## 本地调试

> 快速启动见文档开头的[一键运行演示](#一键运行演示)；下面是对 PHP 配置、各示例地址和常见问题的补充。

### 1. PHP 查找顺序与配置

不需要手动安装 PHP：优先使用 `php-dev/` 内的便携版，找不到时才回退到系统 `php`。

| 平台 | 查找顺序 |
| --- | --- |
| macOS / Linux | `PHP_BIN` → `php-dev/php` → `.php-env/php` → `PATH` 中的 `php` |
| Windows | `PHP_BIN` → `php-dev/php.exe` → `php-dev/php-win/php.exe` → `.php-env/php.exe` → `PATH` 中的 `php` |

两个平台共用 `php-dev/php.ini`；Windows 使用便携版时会自动追加 `extension_dir` 和 `extension=gd`，用于加载 `php_gd.dll`。

> 如果克隆下来的仓库里没有便携 PHP 二进制，会自动回退到系统 `php`；想要开箱即用，把对应平台的 PHP 放入 `php-dev/` 即可。
> Windows 便携版依赖系统安装 Visual C++ 2015-2022 Redistributable（x64），缺少时 `php.exe` 会启动失败，安装 `vc_redist.x64.exe` 即可。

也可以脱离 Vite 单独启动 PHP：

```bash
# macOS / Linux（默认 8765，可传端口：php-dev/start.sh 9000）
php-dev/start.sh

# Windows
php-dev\start.bat

# 或手动指定 ini
php -c php-dev/php.ini -S 127.0.0.1:8765 -t .
```

验证接口是否正常：

```bash
curl http://127.0.0.1:8765/shearphoto_common/php/shearphoto.php
# {"erro":"请使用 POST 方式提交"}
```

### 2. 四个示例

| 文件 | 说明 | 本地地址 |
| --- | --- | --- |
| `index.html` | 原生 `<script>` 引入，含完整参数注释和双实例演示 | `http://127.0.0.1:8765/index.html` |
| `index-module.html` | ESM `import` 引入 | `http://127.0.0.1:8765/index-module.html` |
| `index-vue.html` | Vue 3 组件（浏览器 ESM 方式） | `http://127.0.0.1:8765/index-vue.html` |
| `index.vue` | Vue 3 单文件组件示例 | `http://127.0.0.1:5173/` |

`localhost` 属于安全上下文，可以直接测试页面内摄像头；手机通过局域网 IP 访问时，摄像头会按[摄像头拍照](#摄像头拍照)中的规则自动降级。

### 3. 常见问题

- **5173 被占用**：脚手架使用 `strictPort`，不会自动换端口。停止服务请用 `Ctrl+C`，不要用 `Ctrl+Z`（挂起后进程仍占用 5173 和锁文件）；也可以执行 `npm run stop` 一次性结束本项目的 Vite 和 PHP 服务。`npm run dev` 启动前会自动清理被挂起或已退出的残留进程；如果提示 `Found another Vite dev process` 且 5173 能正常打开，说明已有服务在运行，直接使用即可。
- **8765 被占用**：日志显示 `[php] 8765 已有服务在运行，直接复用` 时会跳过启动；如果占用者不是本项目的 PHP，先结束对应进程再启动。
- **保存没有生成图片**：确认 PHP 已启动、`gd` 扩展存在（`php -m` 查看），以及 `shearphoto_common/file/shearphoto_file/` 目录可写，终端里带 `[php]` 前缀的输出会给出错误信息。
- **手机 / 局域网访问**：Vite 已监听 `0.0.0.0`，手机与电脑在同一 Wi-Fi 时直接访问 `http://<电脑IP>:5173/` 即可；PHP 仍只监听 `127.0.0.1`，接口通过 Vite 代理转发。Windows 首次启动如弹出防火墙提示，请允许 Node.js 访问专用网络；通过局域网 HTTP 访问时，摄像头会按移动端规则降级为系统相机。

---

## 常见问题

<details>
<summary><b>Q1：初始化后页面没有内容？</b></summary>

1. `container` 对应的元素是否存在；
2. `ShearPhoto.js` 和 `ShearPhoto.css` 路径是否正确；
3. 是否在 DOM 加载完成后才调用 `init`（可用 `ShearPhoto.MINGGE`）。

</details>

<details>
<summary><b>Q2：点击保存没有反应？</b></summary>

检查 `uploadUrl` 是否指向可用接口、保存目录是否可写，以及控制台是否有报错或跨域信息。

</details>

<details>
<summary><b>Q3：图片路径 404？</b></summary>

检查 `relativeUrl` 是否指向正确的资源目录；CDN 场景下确认 `uploadUrl` 与 `relativeUrl` 分开配置。

</details>

<details>
<summary><b>Q4：多个实例互相影响？</b></summary>

每个实例使用不同的 `container`，不要对同一个容器重复 `init`。

</details>

<details>
<summary><b>Q5：特效卡顿或没有效果？</b></summary>

- 确认 `alloyimage.js` 和 `effects-worker.js` 已部署；
- 确认 `relativeUrl` 路径正确；
- 打开控制台查看 Worker 是否加载失败；
- 不需要特效可设置 `HTML5Effects: false`。

</details>

<details>
<summary><b>Q6：Vue 中修改 options 不生效？</b></summary>

`options` 只在组件挂载时读取。需要修改时请重新挂载组件（例如改变 `key`）。

</details>

<details>
<summary><b>Q7：如何关闭相册或预览？</b></summary>

```js
album: false
preview: false
```

</details>

<details>
<summary><b>Q8：手机上点“拍摄照片”没反应？</b></summary>

- 页面内摄像头需要 HTTPS 或 localhost；
- HTTP 局域网 + 手机时会自动改用系统相机，请确认手机允许浏览器访问相机；
- HTTP + 桌面浏览器会隐藏拍照入口，这是浏览器限制，不是插件问题；
- 建议上线时配置 HTTPS。

</details>

<details>
<summary><b>Q9：移动端截框和按钮偏了？</b></summary>

插件会按截图区实际尺寸重新居中截框，并在移动端使用弹性布局排布入口按钮。若自定义了容器样式（例如改变内边距、宽度或 `overflow`），可能影响计算，请先恢复默认样式再排查。

</details>

<details>
<summary><b>Q10：保存后看不到全部结果？</b></summary>

移动端完成界面会替换编辑区并按内容自适应增高，结果图保持原始尺寸；如果页面容器自身限制了高度或 `overflow: hidden`，请调整外层样式。

</details>

<details>
<summary><b>Q11：保存截图报 canvas 被污染？</b></summary>

跨域加载相册图片时，图片服务器需要返回 `Access-Control-Allow-Origin`，否则无法导出截图。本地选图和拍照不受影响。

</details>

---

## 浏览器兼容性

| 浏览器 | 支持情况 |
| --- | :---: |
| Chrome | 支持 |
| Edge | 支持 |
| Firefox | 支持 |
| Safari（桌面 / iOS） | 支持 |
| Android 浏览器 / WebView | 支持 |
| IE 系列 | 不支持 |

实现细节：

- 核心代码保持 ES5 语法（无箭头函数、`let/const`、模板字符串），旧内核不会因语法解析失败导致整插件不可用；
- 依赖 Canvas、Blob、`URL.createObjectURL`；
- `Promise` 仅特效回退需要：没有 `Promise` 时直接主线程同步处理；
- Web Worker、OffscreenCanvas 为可选增强，失败自动回退；
- CSS 对 `display: contents`、Grid、`aspect-ratio`、flex `gap` 等较新特性都有降级兜底，旧内核仍可正常操作。

---

## 版权说明

**Copyright © 2026 明哥（大头仔）**

- 开发：明哥（大头仔），2026 年
- 联系方式：QQ 399195513
- 版本：ShearPhoto 3.0
- 许可证：MIT

> shearphoto 是作者心血与汗水开发而成，
> 你可以对 shearphoto 进行任意二次开发，但请保留源码内的版权注释！

二次开发、商用或再发布时，请保留原作者信息和源码内的版权注释。

<div align="center">

原作者：明哥（大头仔） · QQ 399195513 · 官网：[www.shearphoto.com](http://www.shearphoto.com)

</div>
