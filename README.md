<div align="center">

<img src="shearphoto_common/images/logo.png" alt="ShearPhoto" height="52" />

# ShearPhoto 3.0 正式版

**纯原生 JavaScript 图片裁剪 / 头像截取插件**

**语言 / Language：** 简体中文（主文档） · [English](README.en.md)

零依赖的浏览器端图片裁剪组件，支持 PC / 移动端、GIF 动画、HEIC / HEIF、双指缩放与 14 种特效，并提供 Vue 3 组件封装与 TypeScript 类型声明。

![npm](https://img.shields.io/npm/v/shearphoto?logo=npm&label=npm)
![JavaScript](https://img.shields.io/badge/JavaScript-ES5+-F7DF1E?logo=javascript&logoColor=black)
![Vue 3](https://img.shields.io/badge/Vue-3.x-42B883?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-types%20included-3178C6?logo=typescript&logoColor=white)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![GitHub stars](https://img.shields.io/github/stars/mingge8888/shearphoto?logo=github&label=stars)

[核心特性](#核心特性) · [安装](#安装) · [在线演示](#在线演示) · [本地运行](#本地运行) · [快速开始](#快速开始) · [官方手册](官方开发手册.html) · [配置选项](#参数总览) · [回调与事件](#回调与事件) · [API](#外部接口调用) · [移动端](#移动端适配) · [摄像头](#摄像头拍照) · [常见问题](#常见问题)

</div>

---

## 核心特性

ShearPhoto 3.0 是零依赖的浏览器端图片裁剪组件，覆盖桌面与移动端、静态图与 GIF，并提供 Vue 3 封装与 TypeScript 类型声明。

| 特性 | 说明 |
| --- | --- |
| **GIF 动画** | 支持 GIF 导入与导出，保留帧、帧间隔和循环次数；裁剪、缩放、特效后仍输出动画。 |
| **多格式支持** | 支持 JPEG、PNG、GIF、WebP、AVIF、JPEG XL、APNG、BMP、HEIC / HEIF；PNG / WebP 截图保留透明通道。 |
| **桌面 / 移动端** | 桌面支持鼠标拖动、截框拉伸和缩放条；移动端宽度 ≤ 760px 自动切换布局，支持双指缩放、单指拖动和八向拉伸。 |
| **14 种特效** | 内置美肤、素描、复古、黑白等 14 种特效，优先在 Worker 中处理。 |
| **本地处理** | 压缩、裁剪和特效均在浏览器本地完成；`localSave` 可脱离后端生成本地截图。 |
| **商品图放大镜** | 用 `preview` 输出实时放大预览，配合拖动和 `Zoom` 查看商品细节；不需要保存时可隐藏保存按钮，作为纯展示组件使用。 |
| **完整能力** | 旋转、动态比例、即时预览、相册、拍照、多实例和 Vue 3 封装。 |
| **零依赖** | 不依赖 jQuery 或框架，ES5 语法兼容旧内核。 |

---

## 安装

运行时零依赖，按项目形态选择接入方式：

| 方式 | 适用场景 | 安装 |
| --- | --- | --- |
| npm 包 | Vue 3 / Vite / Webpack 项目 | `npm install shearphoto`，详见 [Vue 3 用法](#vue-3-用法) |
| 静态文件 | 原生 HTML / 传统页面 | 复制 `shearphoto_common/`，引入 CSS 与 JS，详见 [快速开始](#快速开始) |
| 源码运行 | 本地体验与二次开发 | `npm ci && npm run dev`，详见 [本地运行](#本地运行) |

```bash
npm install shearphoto
```

> 包内附带 TypeScript 类型声明（`index.d.ts`），无需额外安装类型包。本地开发需要 Node.js >= 22.12，运行时没有 Node 依赖。

---

## 在线演示

全部示例已部署到 GitHub Pages；本地启动方式见[本地运行](#本地运行)。

| 分类 | 示例 | 说明 | 在线 | 本地地址 |
| --- | --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `ShearPhoto.css` + `ShearPhoto.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) | `http://127.0.0.1:8765/index.html` |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入 `ShearPhoto.esm.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) | `http://127.0.0.1:8765/index-module.html` |
| Vue 3（浏览器 ESM） | `index-vue.html` | 页面内通过 importmap 引入本地 Vue 运行文件，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) | `http://127.0.0.1:8765/index-vue.html` |
| Vue 3（单文件组件） | `index.vue` | 需 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) | `http://127.0.0.1:5173/` |

> 在线演示只覆盖选图、旋转、特效等前端交互；保存截图需要本地演示接口，见[本地运行](#本地运行)。

---

## 本地运行

快速体验只需 3 步。环境要求：Node.js >= 22.12（`node -v` 检查）。

```bash
npm ci
npm run java-dev   # 前端 5173 + Java 接口 8080；只裁剪可改用 npm run dev
```

打开 `http://127.0.0.1:5173/`，即可体验选图、拖动、旋转和特效；启动 `npm run java-dev` 后即可保存截图。

> 首次安装请用 `npm ci`。npm 11 的 `npm install` 存在可选依赖已知问题，可能改写 lock 并删掉其他平台的二进制包，导致 Vite 启动时报 `Cannot find native binding`。

> 截图保存默认使用 Java 演示接口：执行 `npm run java-dev` 会同时启动前端（5173）和 Java 接口（8080），需要 JDK 17+；Maven 可选，没装时自动改用工程自带的 `mvnw`。
> Python 版接口与 Java 版共用 `/api/shearphoto` 和 8080 端口：安装 Python 3.8+ 后执行 `npm run py-dev` 或 `npm run python-dev`，同样同时启动前端和接口，同一时间只能启动其中一个后端。
> Node.js 版接口同样共用 `/api/shearphoto` 和 8080 端口：执行 `npm run node-dev` 即可同时启动前端和接口，不需要额外环境。
> 只做裁剪、不需要保存时执行 `npm run dev` 即可；PHP 版接口仍保留，安装 PHP 后可执行 `npm run php-dev`（8765）。
> 想停止服务：按 `Ctrl+C`，或执行 `npm run stop`。

启动成功后终端会显示：

```text
VITE v8.4.1  ready

➜  Local:   http://127.0.0.1:5173/
```

`npm run java-dev` 会启动：

1. Vite 开发服务器（5173）
2. Java 演示接口（8080）
3. 映射 `shearphoto_common` 静态资源
4. 退出时一起关闭

`npm run py-dev` / `npm run python-dev` 启动的是同一套前端加 Python 接口（8080），`npm run node-dev` 启动的是同一套前端加 Node.js 接口（8080）。

### 生产构建

```bash
npm run build             # 构建 npm 包和演示站
npm run build:lib         # 只构建 npm 包
npm run build:playground  # 只构建演示站
npm run preview           # 本地预览构建结果（127.0.0.1:4173）
npm run stop              # 停止本地服务
```

构建产物：

- `packages/shearphoto-vue/dist/`：npm 包，JS/CSS 已压缩；CSS 中原有 base64 会无损压缩后仍保留为 base64，构建内联产生的图片外置为独立文件
- `apps/playground/dist/`：演示站，图片不内联 base64

部署时把 `apps/playground/dist/` 和 `shearphoto_common/` 放到站点根目录。截图接口由你的项目后端提供，通过 `uploadUrl` 指定；插件本身只负责前端裁剪和提交，不限制后端语言。

---

## 文档导航

- [核心特性](#核心特性)
- [安装](#安装)
- [在线演示](#在线演示)
- [本地运行](#本地运行)
- [目录结构](#目录结构)
- [快速开始](#快速开始)
- [Vue 3 用法](#vue-3-用法)
- [参数总览](#参数总览)
- [参数详解](#参数详解)
- [回调与事件](#回调与事件)
- [外部接口调用](#外部接口调用)
- [Java 接口教程](#java-接口教程)
- [Python 接口教程](#python-接口教程)
- [Node.js 接口教程](#nodejs-接口教程)
- [PHP 接口教程](#php-接口教程)
- [多实例用法](#多实例用法)
- [移动端适配](#移动端适配)
- [摄像头拍照](#摄像头拍照)
- [特效说明](#特效说明)
- [本地示例与排查](#本地示例与排查)
- [常见问题](#常见问题)
- [浏览器兼容性](#浏览器兼容性)
- [参与贡献](#参与贡献)
- [许可证](#许可证)

---

## 目录结构

```text
shearphoto/
├─ index.html                        # 原生 <script> 引入示例
├─ index-module.html                 # ESM 模块化引入示例
├─ index-vue.html                    # Vue 3（浏览器 ESM）示例
├─ index.vue                         # Vue 3 单文件组件示例
├─ 官方开发手册.html                 # 官方开发手册（读取 README.md 渲染）
├─ developer-manual.en.html          # 英文版官方开发手册（读取 README.en.md 渲染）
├─ favicon.ico                       # 站点图标
├─ apple-touch-icon.png              # iOS 主屏图标
├─ shearphoto_common/
│  ├─ css/
│  │  └─ ShearPhoto.css              # 插件样式（含移动端布局）
│  ├─ js/
│  │  ├─ ShearPhoto.js               # 核心（ES5 语法，可被旧内核解析）
│  │  ├─ ShearPhoto.esm.js           # ESM 入口（薄封装，转发到 ShearPhoto.js）
│  │  ├─ alloyimage.js               # 特效引擎，首次使用特效时按需加载
│  │  ├─ effects-worker.js           # 特效 Worker，按需加载
│  │  ├─ heic2any.min.js             # HEIC 解码器，按需加载
│  │  ├─ modern-gif.min.js           # GIF 动画编解码，按需加载
│  │  ├─ LICENSE.heic2any.txt        # HEIC 解码器许可证
│  │  ├─ LICENSE.modern-gif.txt      # GIF 编解码许可证
│  │  └─ vue/                        # 演示页使用的 Vue 运行文件
│  ├─ images/                        # 背景图、图标、默认图、缩放条素材
│  ├─ file/
│  │  ├─ photo/                      # 示例图片 / 相册素材
│  │  └─ shearphoto_file/            # 截图输出目录（需可写，产物默认忽略）
│  └─ server/
│     ├─ java/                       # Spring Boot 演示接口（默认，8080）
│     ├─ python/                     # Python 演示接口（可选，8080）
│     │  ├─ server.py                # 演示用保存接口（接口地址 /api/shearphoto）
│     │  └─ config.py                # 演示配置
│     ├─ node/                       # Node.js 演示接口（可选，8080）
│     │  ├─ server.mjs               # 演示用保存接口（接口地址 /api/shearphoto）
│     │  └─ config.mjs               # 演示配置
│     └─ php/                        # PHP 演示接口（可选）
│        ├─ shearphoto.php           # 演示用保存接口（插件不依赖特定后端语言）
│        └─ shearphoto.config.php    # 演示配置
├─ apps/playground/                  # Vite + Vue 3 演示应用
│  ├─ index.html                     # 演示页入口
│  ├─ src/
│  │  ├─ App.vue                     # 复用根目录 index.vue 的示例组件
│  │  └─ main.js                     # Vue 应用入口
│  ├─ scripts/
│  │  └─ predev.mjs                  # 开发/预览前清理残留 Vite 进程
│  └─ vite.config.js                 # 开发服务器与 PHP / Java / Python / Node.js 接口转发配置
├─ packages/shearphoto-vue/          # npm 包（Vue 3 组件）
│  ├─ src/
│  │  ├─ core/                       # 同步自 shearphoto_common/js 的核心副本
│  │  ├─ index.js                    # 组件入口
│  │  └─ style.css                   # 同步自 ShearPhoto.css
│  ├─ images/                        # 包内样式所需图片
│  ├─ js/                            # 特效、HEIC、GIF 等运行时资源
│  ├─ scripts/
│  │  ├─ sync-core.cjs               # 从主项目同步核心、CSS 与图片
│  │  └─ extract-css-assets.mjs      # 构建后外置 CSS 引用图片
│  ├─ dist/                          # 构建产物（ESM 入口、chunks、style.css）
│  ├─ index.d.ts                     # TypeScript 类型声明
│  ├─ vite.config.js                 # 库模式构建配置
│  ├─ package.json
│  ├─ README.md
│  └─ LICENSE
├─ tools/
│  ├─ build.mjs                      # 一键同步并构建 npm 包与演示站
│  ├─ dev.mjs                        # npm run dev / java-dev / py-dev / python-dev / node-dev / php-dev
│  ├─ php-server.mjs                 # npm run php（PHP 可选）
│  ├─ php-runtime.mjs                # PHP 查找与启动参数
│  └─ stop-servers.mjs               # 停止本地开发服务
├─ package.json                      # npm workspaces 与根目录脚本
├─ package-lock.json
├─ LICENSE
├─ README.md                         # 简体中文说明（主文档）
└─ README.en.md                      # English documentation
```

---

## 快速开始

先选你的接入方式：

| 场景 | 推荐入口 |
| --- | --- |
| Vue 3 项目 | [Vue 3 用法](#vue-3-用法) |
| 原生 HTML / 传统页面 | 下面的 1～4 步（ESM 见第 5 步） |
| 只想先看效果 | 回到开头[本地运行](#本地运行) |

### 1. 引入资源

把整个 `shearphoto_common` 目录放到站点可访问的位置，下面以它位于站点根目录为例：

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
      //输出尺寸上限：必填
      outputSizes: [250, 100, 50],
      uploadUrl: "/api/crop"
    });
  });
</script>
```

> `ShearPhoto.MINGGE(fn)` 等价于在 DOM 就绪后执行 `fn`。
> `alloyimage.js` 和 `effects-worker.js` 不需要首屏引入，首次使用特效时会自动加载。
> `heic2any.min.js` 同样不需要首屏引入，只有第一次导入 HEIC / HEIF 图片时才会加载。
> 若不需要等待 DOM 就绪，可省略 `MINGGE`，直接 `new ShearPhoto` 后调用 `init`。

`relativeUrl` 必填，指向静态资源目录（不自动推断）；`uploadUrl` 在保存时必填，是截图接口地址（不自动拼接），不配置也能初始化和裁剪，但点击保存会提示。`run` / `load` 的图片地址不拼接 `relativeUrl`。

### 4. 直接载入图片

```js
photo.run("shearphoto_common/file/photo/1.jpg");
```

### 5. 模块化 / ESM 引入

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
      //输出尺寸上限：必填
      outputSizes: [250, 100, 50],
      uploadUrl: "/api/crop"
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
npm install shearphoto
```

组件要求 Vue 3，peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`）；项目里已有满足范围的 Vue 3 就不用重复安装。当前演示项目使用 Vue 3.5.47。包内已包含核心 JS、效果引擎、样式、图片和 TypeScript 类型声明（`index.d.ts`），不需要另外下载或安装类型包。

安装后把静态资源复制到项目的 `public` 目录（路径可自定义，保持和 `relativeUrl` 一致即可）：

```bash
mkdir -p public/shearphoto_common
cp -R node_modules/shearphoto/images public/shearphoto_common/
cp -R node_modules/shearphoto/js public/shearphoto_common/
```

对应的参数：

```js
const options = {
  //静态资源目录：必填，指向 public/shearphoto_common/
  relativeUrl: "/shearphoto_common/",
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  outputSizes: [250, 100, 50],
  //截图接口：保存时必填
  uploadUrl: "/api/crop"
};
```

### 注册插件

```js
import { createApp } from "vue";
import ShearPhotoPlugin from "shearphoto";
import "shearphoto/style.css";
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
  outputSizes: [250, 100, 50],
  uploadUrl: "/api/crop",
  proportional: [1, "35%", "35%"],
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
| `complete` | `array`（`ShearPhotoResult[]`） | 截图完成，返回后端数据 |
| `ready` | `object`（`ShearPhotoInstance`） | 组件初始化完成 |
| `error` | `object`（`Error`） | 核心加载或初始化失败 |

> 图片载入失败、保存截图失败不走 `@error`，而是走 `options.onError`，详见[事件与钩子总览](#事件与钩子总览)。

### 通过 ref 调用方法

```js
photoRef.value.save();                  //保存截图
photoRef.value.load("shearphoto_common/file/photo/3.jpg"); //按地址导入，地址原样加载
photoRef.value.loadFile(file);           //外部 input 的 File 导入
photoRef.value.zoom(1.2);                //放大 20%
photoRef.value.applyEffect("美肤");      //调用截图特效
photoRef.value.rotate("left");          //左转
photoRef.value.rotate("right");         //右转
photoRef.value.again();                 //重新选择
photoRef.value.setProportional(3 / 4);  //修改比例
photoRef.value.showTip("图片已保存", { duration: 3000 }); //插件顶部提示
photoRef.value.hideTip();              //按原动画收起顶部提示
photoRef.value.instance;                //原始 ShearPhoto 实例
```

### 注意事项

1. `options` 只在组件挂载时用于初始化，修改 `options` 不会自动重建实例；需要整体生效时请重新挂载组件（例如改变 `key`）。注意 `extraParams` 以对象引用传入，挂载后原地修改其中字段，会被内置保存按钮在下一次提交时读取；
2. 截图完成可用 `@complete` 事件；若在 `options` 中配置 `complete`，钩子会在内置完成界面前执行，返回 `false` 可跳过内置界面，详见 [`complete`](#complete)；
3. 包只发布 ESM 入口，推荐用 `import`；项目要求的 Node 22.12+ 可以用 `require()` 加载，但拿到的是模块命名空间，旧版 Node 和部分打包器不保证，因此不把 CommonJS 作为支持用法；
4. `vue` 不随包内置，项目需要提供 Vue 3；peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`），当前演示项目使用 3.5.47。npm 7+ 通常会自动安装 peer 依赖。

---

## 参数总览

原生通过 `photo.init(options)` 传入参数，Vue 通过组件的 `:options` 传入；未传的参数使用 `window.ShearPhoto.defaults` 中的默认值。同一个实例只能初始化一次；需要重新初始化时请先 `destroy()`，再 `new ShearPhoto`。

> 文中示例为突出当前参数，可能省略 `container`、`relativeUrl`、`uploadUrl`；实际调用时请按[快速开始](#快速开始)补齐：前两个在 `init` 时必填，`uploadUrl` 在保存时必填（`localSave: true` 时不需要）。
>
> 文档约定：类型中的 `|` 表示任选其一；默认值列与 `window.ShearPhoto.defaults` 保持一致；标为「必填」的参数必须在 `init` 时提供；`false` 通常表示关闭对应功能，具体以该参数的说明为准。

### 基础参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `container` | `string \| HTMLElement` | **必填** | 挂载容器，可传元素 id 或 DOM 对象；详细请看[container](#container) |
| `relativeUrl` | `string` | **必填** | 静态资源目录（`images`、`js`），不自动推断，与后端接口无关；详细请看[relativeUrl](#relativeurl) |
| `uploadUrl` | `string` | 保存时必填 | 截图接口地址；插件不做自动拼接，不配置也能初始化，但点击保存会提示；`localSave: true` 时不需要；详细请看[接口约定](#api-contract) |
| `localSave` | `boolean` | `false` | 脱离后端：`true` 时截图不发送后端，直接生成本地 Blob 地址并触发 `complete`；详细请看[localSave](#localsave) |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的业务字段；默认 `false` 表示不附加，仅插件内置保存按钮自动使用；详细请看[extraParams](#extraparams) |
| `beforeSubmit` | `function \| false` | `false` | 提交后端前的钩子 `(postData, instance)`；修改 `postData` 即生效，返回 `false` 取消提交；详细请看[beforeSubmit](#beforesubmit) |
| `onError` | `function \| false` | `false` | 载入图片失败或保存截图失败时的钩子，签名 `(error, instance)`；`error` 包含 `type`、`code`、`message`、`detail`；详细请看[事件与钩子总览](#事件与钩子总览) |
| `afterLoad` | `function \| false` | `false` | 载入图片后的钩子，签名 `(image, instance)`；返回新的图片地址 / `Blob` / `File` / `Image` 可替换图片，返回原图或空则继续；详细请看[事件与钩子总览](#事件与钩子总览) |
| `complete` | `function \| false` | `false` | 截图完成回调 `(serverdata)`，也可初始化后赋值 `photo.complete`；默认在显示内置完成界面前触发，返回 `false` 可跳过内置界面；详细请看[complete](#complete) |

### 尺寸与比例

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `scopeWidth` | `number \| string` | `500` | 编辑区宽度；数字为像素，`"100%"` 占满可用宽度（自动扣除特效栏、即时预览） |
| `scopeHeight` | `number \| string` | `500` | 编辑区高度；数字为像素，`"100%"` 表示与 `scopeWidth` 等高 |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[宽高比, 截框初始宽, 截框初始高]`；宽/高可传 `"37%"` 表示截图区宽度的 37%，并随截图区宽度响应式变化；比例不为 `0` 时高度自动换算，第三项无效；详细请看[proportional](#proportional) |
| `Min` | `number` | `50` | 截框允许的最小尺寸 |
| `Max` | `number \| "auto"` | `"auto"` | 编辑工作图最大尺寸：数字表示最长边上限（不放大）；`"auto"` 表示在不超过截图区的前提下，等比缩放到能取到的最大尺寸，并随视口 / 截图区变化自动调整 |
| `preview` | `number[] \| false` | `[150]` | 即时预览图宽度数组，可传多个值，`false` 关闭；详细请看[preview](#preview) |
| `previewRound` | `boolean` | `false` | 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；保存后的截图完成界面同步圆形显示；详细请看[preview](#preview) |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | 移动端预览是否圆形显示；默认 `"auto"` 跟随全局 `previewRound`，显式 `true` / `false` 时移动端优先 |
| `album` | `array \| { list, text, title, show } \| false` | `false` | 相册数据，格式 `[{ src, url }]`；也可用 `{ list, text, title, show }` 同时配置数据、按钮文案、弹窗标题和显隐；默认关闭；详细请看[album](#album) |

### 移动端参数

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局；详细请看[移动端适配](#移动端适配) |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的视口 / 容器宽度阈值（像素）；详细请看[移动端适配](#移动端适配) |
| `mobileAllowResize` | `boolean \| "auto"` | `false` | 移动端是否允许拉伸截框；默认 `false`：8 个拉伸手柄消失，截框只能整体拖动；显式 `true` 显示手柄；`"auto"` 跟随全局 `allowResize`；不影响双指缩放（双指缩放由 `mobilePinch` 控制） |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | 移动端截框是否圆形显示；默认 `"auto"` 跟随全局 `roundCrop`，显式 `true` / `false` 时移动端优先 |
| `mobilePinch` | `boolean` | `true` | 移动端是否启用双指缩放截框；`false` 时双指手势不再缩放；详细请看[移动端适配](#移动端适配) |
| `mobileScopeWidth` | `number` | `0` | 移动端编辑区最大宽度，`0` 表示不额外限制；详细请看[移动端适配](#移动端适配) |
| `mobileScopeHeight` | `number` | `0` | 移动端编辑区最大高度，`0` 表示只受视口高度限制；详细请看[移动端适配](#移动端适配) |
| `mobileEffectsHeight` | `number` | `500` | 移动端效果栏最大高度，`0` 表示与编辑区等高；详细请看[移动端适配](#移动端适配) |
| `mobilePreview` | `boolean` | `false` | 移动端是否显示即时预览，默认隐藏；详细请看[移动端适配](#移动端适配) |

> `scopeHeight` 的百分比以 `scopeWidth` 为参照：若 `scopeWidth: "100%"`、`scopeHeight: "100%"`，编辑区就是可用宽度的正方形。百分比会先解析成像素，再参与移动端收缩计算；桌面端扣特效栏和预览，移动端只扣特效栏。
>
> 窗口尺寸变化时会自动重算布局并即时切换 PC / 移动端，已载入的图片、旋转和特效都会保留。
>
> `Max` 默认 `"auto"`：编辑工作图在不超过截图区的前提下取最大尺寸（小图会等比放大），并在窗口 / 容器尺寸变化时自动重算；设为数字时按最长边限制，且不会放大。

### HTML5 与压缩

> 上传方式固定使用 HTML5：图片在浏览器本地压缩、截图后直接提交。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `HTML5Quality` | `number` | `1` | 输出截图质量，取值 `0 ~ 1`；仅 JPEG / WebP 生效，PNG 无损忽略；详见[输出格式与透明通道](#output-alpha) |
| `HTML5FilesSize` | `number` | `50` | 选择图片大小上限（MB） |
| `saveImgType` | `"auto" \| "jpg" \| "png" \| object` | `"auto"` | 保存输出格式：`"auto"` 跟随源格式；`"jpg"` / `"png"` 全部强制；也可传对象按源格式映射，如 `{ gif: "jpg", png: "jpg", "*": "auto" }`，`"*"` 表示未列出的其它格式且可写 `"auto"` 表示跟随系统，精确匹配优先。值只认 jpg / png / auto，其它值忽略；PNG 透明通道保留，转 JPG 时透明区域铺白；GIF 被强制为静态格式时不走 GIF 模块，取第一帧 |
| `imageTypes` | `string[] \| string \| false` | 全部已支持类型 | 允许导入的类型；`false` 表示不启用自定义扩展名白名单，但仍校验图片类型；详细请看[imageTypes](#imagetypes) |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | 从 `imageTypes` 中排除的类型，如 `["gif"]`；排除后内置选图、`loadFile`、`run` 都不允许该类型；详细请看[excludeImageTypes](#excludeimagetypes) |
| `outputSizes` | `number[] \| number \| string` | **必填** | **必填。** 输出尺寸上限；`0` 表示不限制；数组长度决定输出张数；详细请看[outputSizes](#outputsizes) |
| `HTML5Effects` | `boolean` | `true` | 是否启用截图特效；`false` 时直接移除特效栏，不占布局宽度；详细请看[特效说明](#特效说明) |
| `HTML5ZIP` | `[number, number] \| false` | `[1200, 1]` | 载入大图前压缩：`[最大边, 质量]`；`false` 表示不压缩；只有实际发生缩放 / 重编码的图片才使用 `blob:` 预览，未压缩时保留原始地址显示 |
| `baseTier` | `"output" \| "native"` | `"output"` | 最大档基准：`"output"` 以最大实际输出档为基准，其余档从它缩放；`"native"` 以原图裁剪区原生尺寸为基准，其余档从原生最大档缩放。默认 `"output"`，兼顾清晰度和性能 |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | 选择图片入口：`false` 隐藏；字符串表示只改按钮文案；对象可同时设置 `show`（显隐）和 `text`（文案）；详细请看[选图与拍照](#selectimage-与-camera) |
| `camera` | `boolean \| string \| { show, text }` | `true` | 拍摄照片入口：`false` 隐藏；字符串表示只改按钮文案；对象可同时设置 `show` 和 `text`；HTTP 或浏览器不支持 `getUserMedia` 时自动隐藏；详细请看[摄像头拍照](#摄像头拍照) |

### 外观与交互

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `backgroundColor` | `string` | `"#000"` | 遮罩颜色 |
| `backgroundOpacity` | `number` | `0.7` | 遮罩透明度 |
| `Border` | `number` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细 |
| `BorderStyle` | `string` | `"solid"` | 静态边框样式 |
| `BorderColor` | `string` | `"#09F"` | 静态边框颜色 |
| `allowResize` | `boolean` | `true` | 是否允许拖动 8 个手柄拉伸截框；`false` 时 8 个拉伸手柄消失，截框只能整体拖动 |
| `roundCrop` | `boolean` | `false` | 截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，四角手柄隐藏；比例非 1:1 时显示为椭圆；只影响编辑界面，不影响 `previewRound` 的预览形状 |
| `loadTip` | `boolean` | `true` | 导入图片成功后是否显示“可以拖动或拉伸蓝边框进行截图”提示；`false` 时不显示，并同时收起加载中的提示 |
| `traverse` | `boolean` | `true` | 拖动或拉伸截框时大图是否跟随移动 |
| `translate3d` | `boolean` | `false` | 是否用 `translate3d` 移动，移动端可开启以提升流畅度；详细请看[移动端适配](#移动端适配) |
| `hideSaveAndAgain` | `boolean` | `false` | 初始化时移除底部工具栏的“重新选择”“保存截图”按钮节点（含外层容器），适合由外部界面接管保存 / 重选 |
| `hideRotateAndZoom` | `boolean` | `false` | 初始化时移除底部工具栏的左右旋转按钮和整组缩放条（含两侧放大镜），适合由外部界面接管旋转 / 缩放 |

---

## 参数详解

> 参数总览已列出全部参数和默认值；下面只展开需要额外说明的参数，其余按总览表使用即可。

### `container`

可传 id 字符串，也可直接传 DOM：

```js
photo.init({ container: "my-photo", relativeUrl: "shearphoto_common/", outputSizes: [250, 100, 50] });
photo.init({ container: document.getElementById("my-photo"), relativeUrl: "shearphoto_common/", outputSizes: [250, 100, 50] });
```

插件不会给容器设置居中、浮动或外边距，也不会修改容器已有的行内样式和类名；插件内容默认从容器左侧开始。需要居中时，请由你的容器负责，例如：

```html
<div style="display:flex; justify-content:center;">
  <div id="my-photo"></div>
</div>
```

### `relativeUrl`

必填，用于指定**静态资源目录**（`images`、`js` 等按需加载资源），与后端接口 `uploadUrl` 相互独立。

- 插件不再自动推断，必须在 `init` 中显式传入；
- 支持相对路径、绝对路径和 CDN 地址；
- `run` / `load` 的图片地址不再拼接 `relativeUrl`，相册 `url` 为相对路径时仍会基于它拼接。

```js
photo.init({
  container: "my-photo",
  relativeUrl: "/static/shearphoto_common/",
  outputSizes: [250, 100, 50]
});
```

<a id="api-contract"></a>

### `uploadUrl` 与接口约定

`uploadUrl` 是你的上传接口地址，插件只负责前端裁剪和提交，不限定后端语言。Node.js、Java、Python、PHP 等都可以，只要按下面的约定接收请求即可。`uploadUrl` 在保存截图时必填：不配置也能初始化、选图和裁剪，但点击保存会提示；设置 `localSave: true` 时不需要后端，也不要求 `uploadUrl`。

对接只需 3 步：

| 步骤 | 你要做的事 |
| --- | --- |
| 1 | 后端提供一个接收 `POST multipart/form-data` 的接口 |
| 2 | 按下方字段表读取图片和参数，保存后返回 JSON 数组 |
| 3 | 把接口地址填入 `uploadUrl`，前端即可保存截图 |

> 不需要后端时，设置 `localSave: true` 跳过以上 3 步；截图直接本地生成，`complete` 仍会收到同样结构的模拟数据。

#### 请求

- 方法：`POST`
- 类型：`multipart/form-data`
- 地址：`uploadUrl` 配置的完整路径

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `upImg` | Blob | 只有 1 张输出时使用；裁剪后的图片文件 |
| `upImg[]` | Blob[] | 多张输出时使用；按 `outputSizes` 顺序重复提交，数组几项就提交几张，不限制数量 |
| `extraParams` 中的字段 | 任意 | 原样附加提交 |

> 示例后端接口会先校验全部图片；任意一张类型、大小、宽高或比例不符合要求时整批拒绝，并返回是第几张图片、具体什么错误，不会保存部分文件。

#### 成功响应

返回 HTTP 200，响应体是一个 JSON 数组，每项对应一张输出图（项数与 `outputSizes` 一致，不限制数量，顺序也一致）：

```json
[
  {
    "ImgUrl": "file/shearphoto_file/shearphoto_6b16365d9fe72271821228_310_1.jpg",
    "ImgName": "shearphoto_6b16365d9fe72271821228_310_1.jpg",
    "ImgWidth": 250,
    "ImgHeight": 250
  }
]
```

| 字段 | 说明 |
| --- | --- |
| `ImgUrl` | 图片地址，支持相对路径、根路径、完整 URL |
| `ImgName` | 文件名 |
| `ImgWidth` / `ImgHeight` | 图片尺寸 |

内置完成界面显示图片时，`ImgUrl` 如果是相对路径，会以 `relativeUrl` 为基准解析；传给 `complete` 回调 / 事件的 `serverdata` 保持后端原样，不会被改写。

```js
//relativeUrl = "/shearphoto_common/"
ImgUrl = "file/shearphoto_file/a.jpg"
//内置完成界面最终地址：/shearphoto_common/file/shearphoto_file/a.jpg
```

#### 失败响应

返回 HTTP 200，响应体为：

```json
{ "erro": "错误原因" }
```

插件会直接把 `erro` 的内容显示在界面上。接口跨域时，服务端需要允许 CORS；相册或 `run` 使用跨域图片时，图片服务器也需要返回 `Access-Control-Allow-Origin`。如果保存时仍提示画布被污染，请把图片改为同源地址或由后端代理。

保存失败时，界面提示会区分两种情况：

| 情况 | 界面提示 |
| --- | --- |
| 完全收不到响应：断网、连接被拒、超时，或静态服务器对 POST 返回空响应 | 无法连接服务器 |
| 后端有响应，但内容无法解析、返回 `erro`，或 HTTP 错误带有响应体 | 截图保存失败 |

需要定位具体原因时，监听 [`onError`](#事件与钩子总览) 的 `detail`（网络错误码、HTTP 状态码或后端原始响应）。

### `proportional`

格式：`[宽高比, 截框初始宽, 截框初始高]`

> 第一项不为 `0` 时，高度按宽度自动换算，第三项“截框初始高”无效；只有第一项为 `0` 时，第三项高度才生效。

宽、高填数字时是固定像素，保持原有逻辑；填百分比字符串时以**截图区宽度**为基准，并随截图区宽度响应式变化（PC 跟随 `scopeWidth`，移动端跟随实际截图区宽度，含 `mobileScopeWidth` 限制）。高度百分比同样以截图区宽度为基准，不是截图区高度。

```js
proportional: [1, "35%", "35%"]    // 默认：1:1，宽度 = 截图区宽度 × 35%
proportional: [1, 130, 130]        // 1:1，固定 130px
proportional: [3 / 4, 100, 100]    // 3:4，固定 100px
proportional: [0, 100, 100]        // 不限制比例
proportional: [1, "37%", "37%"]    // 1:1，宽度 = 截图区宽度 × 37%
proportional: [0, "50%", "25%"]    // 自由比例，宽 = 截图区宽度 × 50%，高 = 截图区宽度 × 25%
```

也可以运行时修改：

```js
photo.SetProportional(3 / 4);
```

### `selectImage` 与 `camera`

分别控制“选择照片”和“拍摄照片”两个入口，按钮文案也写在这两个参数里，不额外增加文字参数：

```js
photo.init({
  container: "my-photo",
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
  // 布尔：只控制显隐，文案用默认值
  selectImage: true,
  // 字符串：显示入口，同时把按钮文案改成这个值
  // camera: "拍照上传",
  // 对象：显隐和文案一起设置
  camera: { show: true, text: "拍照上传" }
});
```

相册入口同理，`album` 既支持原来的数组写法，也支持 `{ list, text, show }` 把数据、文案、显隐放在同一个参数里（详见 [album](#album)）。

三个入口的默认文案分别为「选择图片」「相册选取」「拍摄照片」；`text` 传空字符串时只显示图标、不显示文字。

剩余入口会自动重新排布：3 个按原间距排列，2 个在上下方向居中分布，1 个垂直居中；全部关闭时整层选择界面自动隐藏。

`camera: false` 会完全隐藏拍照入口。HTTPS / localhost、HTTP 手机和 HTTP 桌面下的具体表现与排查方法，见[摄像头拍照](#摄像头拍照)。

### `preview`

```js
preview: [150]        // 一个预览图
preview: [150, 300]   // 两个不同宽度的预览图
preview: false        // 关闭预览
previewRound: true    // 圆形预览（比例 1:1 时为正圆）
```

作为商品图放大镜使用时，把 `preview` 设为较大的宽度（如 `[240]`），拖动图片或调用 `Zoom` 时预览会实时显示放大后的细节；不需要保存能力时，再配合 `hideSaveAndAgain: true` 隐藏「重新选择 / 保存截图」，即可作为纯展示组件使用。

### `album`

```js
album: [
  { src: "shearphoto_common/file/photo/1.jpg", url: "file/photo/1.jpg" },
  { src: "shearphoto_common/file/photo/2.jpg", url: "file/photo/2.jpg" }
]

// 也可以把相册入口的文案、弹窗标题、显隐和图片数据写在同一个参数里
album: {
  list: [
    { src: "shearphoto_common/file/photo/1.jpg", url: "file/photo/1.jpg" }
  ],
  text: "相册选取",                    // 按钮文案，默认“相册选取”
  title: "点击图片即可载入截图",        // 弹窗标题，默认“点击图片即可载入截图”；传空字符串可留空
  show: true                          // 是否显示相册入口，默认 true
}
```

`src` 是页面显示的图片地址，`url` 是点击相册后载入的图片地址；`url` 为相对路径时会基于 `relativeUrl` 拼接。默认 `false`（关闭相册）。

### `localSave`

默认 `false`。设为 `true` 后完全不走后端：截图生成后直接生成本地 Blob 地址，不发送 `uploadUrl`，也不需要配置 `uploadUrl`；即使同时配置了 `uploadUrl`，也以 `localSave: true` 优先。

```js
localSave: true
```

- `beforeSubmit` 照常触发，可修改 `postData.upImg`，返回 `false` 取消保存；
- `complete` 照常触发，参数是模拟后端返回的数组：`[{ ImgUrl, ImgName, ImgWidth, ImgHeight }]`，其中 `ImgUrl` 是本地 `blob:` 地址；
- 内置完成界面照常显示本地图片，`complete` 事件也会触发；
- 本地结果 URL 会在再次保存、重新选图、`again()` 或 `destroy()` 时释放；需要长期保存时请及时下载或转存到自己的存储。

### `extraParams`

默认 `false`，表示不附加任何业务字段。需要时传对象：

```js
extraParams: {
  userId: 1,
  token: "abc"
}
```

`extraParams` 只用于插件内置的保存按钮；如果你用自己的按钮调用 [SendServer / save](#method-sendserver)，请通过 `postData` 传入业务字段。

### `beforeSubmit`

提交后端前的钩子，签名 `(postData, instance)`。`postData` 就是最终提交内容，字段与[接口约定](#api-contract)一致；直接修改它即可生效，不需要 `return postData`。

```js
beforeSubmit: function (postData) {
  postData.userId = 1001;
  postData.token = "abc";

  if (!postData.token) {
    return false; //取消本次提交，不会请求后端
  }

  return true; //继续提交；不写 return 也会继续
}
```

- 返回 `false` 会拦截提交，界面提示“已取消提交”，不会发送请求；
- `postData` 只包含 `extraParams` 中的字段和 `upImg`；
- 直接返回对象会整体替换 `postData`，请确保对象里包含你需要的业务字段；
- `upImg` 可以是单个 `Blob` / `File`，也可以是 Blob / File 数组；数组顺序与 `outputSizes` 一致；
- 钩子内抛异常会中止提交，并通过 `onError` 上报 `SAVE_HOOK_ERROR`。

### `complete`

后端保存成功，或 `localSave: true` 本地保存成功后触发，签名 `(serverdata)`。`serverdata` 是**数组**（不是 `{ serverdata: [...] }`），每项包含 `ImgUrl`、`ImgName`、`ImgWidth`、`ImgHeight`；本地模式下 `ImgUrl` 是 `blob:` 地址。

```js
complete: function (serverdata) {
  console.log(serverdata);

  //内置完成界面默认显示；需要自己接管结果界面时返回 false
  //return false;
}
```

- `complete` 不会接管内置完成界面：钩子先执行，随后默认显示内置结果界面；
- 在钩子里 `return false` 可跳过内置界面，编辑器和底部工具栏保持可用，可以继续用特效或再次保存；
- `this` 指向当前 ShearPhoto 实例；
- 初始化后也可以赋值：`photo.complete = function (serverdata) {...}`；
- `photo.on("complete", fn)` 是事件订阅，与 `complete` 钩子可以同时使用，内置完成界面默认显示；
- 保存失败不会触发，失败走 `onError`。

### `imageTypes`

限制可以导入哪些图片类型。内置“选择照片”、外部 `loadFile` 和按地址 `run` 都会生效；内置选图 input 的 `accept` 也会自动同步。

```js
imageTypes: ["jpg", "png", "webp"] //只允许这三种
imageTypes: ["jpg", "heic"]        //允许手机常见照片
imageTypes: ["image/png"]          //也支持 MIME 写法
imageTypes: "jpg,png"              //逗号分隔字符串
imageTypes: false                  //不启用自定义扩展名白名单
```

`false` 只表示“不使用 `imageTypes` 这份自定义白名单”，**不是任何文件都能上传**：

- 内置选图仍按插件支持的扩展名过滤，`.txt` 选不中；
- `loadFile` 仍会校验文件 MIME，`text/plain` 等非图片类型会直接拒绝；
- `run` 不做扩展名预检（方便无后缀或动态地址），但浏览器必须能把内容解码成图片；真正的 `.txt` 会报 `LOAD_ERROR`，不会进入保存流程。

默认值是插件已支持的全部类型：

```js
["jpg", "jpeg", "jpe", "jfif", "png", "gif", "webp", "avif", "avifs", "jxl", "apng", "bmp", "heic", "heif", "hif", "heics", "heifs"]
```

说明：

- 扩展名不区分大小写，可以带前导点，如 `.jpg`；
- `jpg` 会自动兼容 `jpeg`、`jpe`、`jfif`；`heic` 自动兼容 `heif`、`hif`；`avif` 自动兼容 `avifs`；
- 内置选图的 `accept` 会按 `imageTypes` 生成，文件选择器里只能看到允许的类型；
- 拍照降级用的文件 input 也使用同一份 `accept`；
- 不在白名单内的本地文件会提示“当前仅允许导入：…”；
- `run` 只对能识别扩展名的地址做限制，`data:` / `blob:` 地址不做类型限制；
- 浏览器本身无法解码的格式，即使加入白名单也无法导入。

### `excludeImageTypes`

在 `imageTypes` 的基础上排除不允许的类型。`imageTypes` 里包含、但 `excludeImageTypes` 里也包含的类型，最终不允许导入。

```js
imageTypes: ["jpg", "png", "gif"],
excludeImageTypes: ["gif"] //最终只允许 JPG、PNG
```

```js
//不限制支持类型，但单独排除 GIF 和 HEIC
imageTypes: false,
excludeImageTypes: ["gif", "heic"]
```

规则：

- 最终允许类型 = `imageTypes` − `excludeImageTypes`；
- `imageTypes: false` 时，从插件已支持的全部类型中排除；
- 排除 `jpg` 会同时排除 `jpeg`、`jpe`、`jfif`；排除 `heic` 会同时排除 `heif`、`hif` 等变体；
- 内置选图 `accept`、拍照降级 input、`loadFile`、`run` 都使用排除后的最终结果；
- 如果所有类型都被排除，最终白名单为空，任何图片都无法导入，提示“当前仅允许导入：无”；
- `excludeImageTypes: false`（默认）表示不排除任何类型。

<a id="outputsizes"></a>
### `outputSizes`

**必填。** 控制生成并上传几张图，以及每张图的宽高上限。数组写几项就生成几张，不限制数量；每项数字同时限制该张图的宽和高，`0` 表示该张不限制。

```js
outputSizes: [250, 100, 50]      //生成并上传 3 张
outputSizes: [250, 100, 50, 40]  //生成并上传 4 张，可以继续加
outputSizes: [250, 100]          //只生成并上传 2 张
outputSizes: 200             //等同 [200]：只生成并上传 1 张，宽高上限 200
outputSizes: [0]             //1 张，不限制宽高
```

规则：

- 必填，不传、传空数组或无效类型会初始化失败；
- 可以直接传数字，此时等同只输出一张，例如 `outputSizes: 200` 等同 `[200]`；
- 不限项数，数组写几项就生成几张；
- 等比缩放，不放大；只有需要变小时才重绘；
- 配置了 `proportional` 时会按比例对齐输出宽高，1:1 始终输出正方形（例如 `100×100`），不会出现 `100×99`；
- 各档目标尺寸独立计算，和数组顺序无关；只有目标尺寸完全相同时才复用上一张 Blob，不重复绘制和编码；
- GIF 同样按数组生成对应数量的动画 GIF；
- 开启 `HTML5ZIP` 时，编辑区使用压缩后的预览图，但这里生成的每张图仍以压缩前的原图为来源，不会把压缩图放大；基准档由 `baseTier` 决定；
- 建议与后端 `upMaxWH` 保持一致。默认 250 是统一上限；非正方形比例时每项上限同时限制宽和高，高度可能先达到上限；例如 3:4 图片想输出 250 宽，高度约 333，需要把 `upMaxWH` 调到约 333，或改用数组按张配置。

### `HTML5ZIP`

```js
HTML5ZIP: [1200, 1]  //默认：大图最大边压到 1200，质量 1
HTML5ZIP: [800, 1]   //更小的压缩尺寸
HTML5ZIP: false      //不压缩，保留原图分辨率
```

GIF 动画同样按 `HTML5ZIP` 压缩：逐帧缩放到最大边后重新编码，保留帧数、帧间隔和循环；原图已满足限制时不重编码。完整规则见 [loadFile](#method-loadfile) 的 GIF 说明。
`HTML5ZIP` 只影响编辑区预览：保存时 `outputSizes` 仍以压缩前的原图为来源（GIF 读取压缩前的原 GIF），基准档由 `baseTier` 决定，保存成功后才会释放原图。
按 URL 导入的图片同样会按 `HTML5ZIP` 压缩：需要同源或允许 CORS，下载/解码失败时会自动回退为直接加载原地址。
桌面端 H5 拍照的结果同样按 `HTML5ZIP` 生成预览，并保留拍照原图作为保存基准；移动端拍照走本地文件流程，也受其控制。

<a id="basetier"></a>
### `baseTier`

控制“基准档”用哪个尺寸，影响其他档位的缩放来源，默认 `"output"`。

```js
baseTier: "output"  //默认：以最大实际输出档为基准
baseTier: "native"  //以原图裁剪区原生尺寸为基准
```

规则：

- `"output"`：先把原图裁剪区缩到 `outputSizes` 中最大的实际输出档（原生不足时不放大），再以它为准输出其他档；内存和耗时更低，适合头像、缩略图和 GIF。
- `"native"`：先把原图裁剪区裁到原生尺寸，再以它为准输出其他档；小档少一次重采样，清晰度略高，但中间画布更大，大图和 GIF 多帧更耗内存。
- 有特效时：先把特效应用到整张原图（GIF 为整帧），再按 `baseTier` 裁基准档，其他档从基准档缩放。
- 输出上限超过原生尺寸时仍然不会放大，基准档会自动回退到原生尺寸。
- 输出顺序和复用规则与 `baseTier` 无关：始终按 `outputSizes` 顺序输出，目标尺寸相同才复用。

示例：原生裁剪区 500×500，`outputSizes: [250, 100, 50]`

| baseTier | 基准档 | 100 / 50 的来源 |
| --- | --- | --- |
| `"output"` | 250×250 | 250 → 100、250 → 50 |
| `"native"` | 500×500 | 500 → 100、500 → 50 |

> 照片场景两种基准的差异很小（PSNR 约 47–51 dB，锐度差约 1%）；文字、线条等高频内容在 50px 左右的小档，`"native"` 会更锐一些。

<a id="output-alpha"></a>
### 输出格式与透明通道

截图输出格式跟随导入图片类型，透明能力也随之不同：

| 导入格式 | 截图输出 | 透明 |
| --- | --- | :---: |
| JPG / JPEG | JPEG | 否，自动铺白 |
| PNG | PNG | 是 |
| WebP | WebP | 是 |
| GIF | 动画 GIF | — |
| AVIF / JPEG XL / APNG / BMP | JPEG | 否，自动铺白 |
| HEIC / HEIF | JPEG | 否，自动铺白 |

- PNG / WebP 输出会保留 alpha；JPEG 以及强制转成 JPEG 的格式统一铺白，避免透明区域变黑或出现杂色。
- GIF 保留动画帧、帧间隔和循环；透明像素的处理取决于 GIF 编码器。
- `HTML5Quality` 只影响 JPEG / WebP 的有损压缩；PNG 无损，会忽略该参数。
- 需要透明头像、图标或贴纸时，请导入 PNG / WebP。

### 完整配置示例

```js
window.ShearPhoto.MINGGE(function () {
  var photo = new ShearPhoto;

  photo.init({
    container: "my-photo",
    relativeUrl: "shearphoto_common/",
    uploadUrl: "/api/crop",
    localSave: false, //可选：true 时脱离后端，截图直接本地生成并显示
    scopeWidth: 500,
    scopeHeight: 500,
    proportional: [1, "35%", "35%"],
    Min: 50,
    Max: "auto", //默认：工作图不超出截图区并随视口调整；也可改为数字，如 500
    preview: [150, 300],
    outputSizes: [250, 100, 50], //必填：按顺序生成 3 张图，宽高上限依次为 250 / 100 / 50；0 表示不限制
    HTML5Quality: 1,
    HTML5FilesSize: 50,
    //imageTypes: ["jpg", "png"], //可选：限制导入类型；默认全部已支持类型
    //excludeImageTypes: ["gif"], //可选：从 imageTypes 中排除 GIF
    HTML5Effects: true,
    HTML5ZIP: [1200, 1],
    selectImage: true,
    camera: true,
    album: false,
    extraParams: { userId: 1 }
    //beforeSubmit / complete 的写法见本文对应小节
  });
});
```

---

## 回调与事件

ShearPhoto 提供 4 个钩子（`afterLoad`、`beforeSubmit`、`onError`、`complete`）和 1 个 `complete` 事件。`beforeSubmit` 和 `complete` 的完整用法见[参数详解](#参数详解)，下面只列参数结构。

### 事件与钩子总览

| 名称 | 配置 / 调用方式 | 触发时机 | 回调参数 | 参数示例 |
| --- | --- | --- | --- | --- |
| `afterLoad` | `init({ afterLoad: fn })` | 图片载入完成，进入裁剪前 | `image` (`object`) | { src: "blob:http://127.0.0.1:5173/8f3c...", naturalWidth: 270, naturalHeight: 270, width: 270, height: 270 } |
| `beforeSubmit` | `init({ beforeSubmit: fn })` | 截图已生成，提交后端之前 | `postData` (`object`) | { userId: 1001, token: "demo-token", upImg: [Blob, Blob, Blob] } |
| `onError` | `init({ onError: fn })` | 载入图片失败或保存截图失败时 | `error` (`object`) | { type: "load", code: "UNSUPPORTED_TYPE", message: "请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片", detail: { fileName: "a.svg", fileType: "image/svg+xml", size: 1024 } } |
| `complete` | `init({ complete: fn })` 或 `photo.complete = fn` | 后端返回成功结果后 | `serverdata` (`array`) | [{ ImgUrl: "file/shearphoto_file/shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgName: "shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgWidth: 250, ImgHeight: 250 }] |
| `complete` 事件 | `photo.on("complete", fn)` | 同上 | `serverdata` (`array`) | 同上 |

`afterLoad`、`onError`、`complete` 和事件监听器内部抛出的异常会被捕获并输出到 `console.error`，不会中断插件流程，也不会影响其他监听器。`beforeSubmit` 抛出的异常例外：它会中止本次提交，并通过 `onError` 上报 `SAVE_HOOK_ERROR`。

`afterLoad` 内如果再次调用 `run` / `again` / `destroy`，旧的加载流程会自动中止；`beforeSubmit` 内调用 `again` / `destroy` 会取消本次提交。

`onError` 的 `type` 为 `"load"`（载入图片失败）或 `"save"`（保存截图失败）。

<a id="onerror-codes"></a>

#### `onError` 错误码

| `type` | `code` | 含义 |
| --- | --- | --- |
| `load` | `INVALID_URL` | 图片地址无效（`run` 传入空值或非字符串） |
| `load` | `INVALID_FILE` | `loadFile` 未收到有效文件 |
| `load` | `UNSUPPORTED_TYPE` | 浏览器无法识别或不支持该图片类型 |
| `load` | `TYPE_NOT_ALLOWED` | 图片不在 `imageTypes` 允许范围内 |
| `load` | `GIF_UNSUPPORTED` | 当前浏览器不支持 GIF 动画 |
| `load` | `HEIC_UNSUPPORTED` | 浏览器不支持读取 HEIC / HEIF |
| `load` | `HEIC_DECODE_ERROR` | HEIC / HEIF 解码失败 |
| `load` | `HEIC_LOAD_ERROR` | HEIC / HEIF 读取失败（地址或跨域） |
| `load` | `LOAD_ERROR` | 其他载入失败（网络、解码、尺寸等） |
| `save` | `SAVE_BUSY` | 正在保存中 |
| `save` | `SAVE_NO_IMAGE` | 尚未导入图片 |
| `save` | `SAVE_COMPLETED` | 截图完成界面尚未关闭 |
| `save` | `SAVE_LOCKED` | 特效处理中 |
| `save` | `SAVE_NO_UPLOAD_URL` | 未配置 `uploadUrl` |
| `save` | `SAVE_PROCESS_ERROR` | 裁剪 / 处理过程异常 |
| `save` | `SAVE_HOOK_ERROR` | `beforeSubmit` 抛出异常 |
| `save` | `SAVE_LOCAL_ERROR` | `localSave` 本地生成失败 |
| `save` | `SAVE_BAD_RESPONSE` | 后端响应无法解析或结构不符 |
| `save` | `SAVE_BACKEND_ERROR` | 后端返回 `erro` |
| `save` | `SAVE_NETWORK_ERROR` | 网络错误、无响应或 HTTP 错误 |
| `save` | `SAVE_SEND_ERROR` | 请求创建或发送失败 |
| `save` | `GIF_ENCODE_ERROR` | GIF 动画生成失败 |

---

## 外部接口调用

除了直接点击插件界面，你还可以在自己的按钮、表单或业务逻辑里调用实例方法。下面按“导入图片 → 编辑图片 → 保存截图 → 收尾”的顺序，列出全部外部接口。

### 方法总览

| 用途 | 原生写法 | Vue 组件 ref 写法 | 返回值 | 说明 |
| --- | --- | --- | :---: | --- |
| 初始化 | `photo.init(options)` | 组件自动调用 | 无 | 挂载插件；详细请看[参数总览](#参数总览) |
| 按地址导入图片 | `photo.run(url, callback)` | `photoRef.value.load(url, callback)` | `boolean` | 地址原样加载，不拼 `relativeUrl`；返回 `true` 表示已开始加载，参数或类型不允许时返回 `false`；详细请看[run / load](#method-run) |
| 从外部 input 导入 | `photo.loadFile(file, callback)` | `photoRef.value.loadFile(file, callback)` | `boolean` | 校验类型和大小，自动压缩；详细请看[loadFile](#method-loadfile) |
| 放大 / 缩小 | `photo.Zoom(factor)` | `photoRef.value.zoom(factor)` | `boolean` | 相对倍数，如 `1.2`、`0.8`；详细请看[Zoom / zoom](#method-zoom) |
| 调用特效 | `photo.ApplyEffect(name)` | `photoRef.value.applyEffect(name)` | `boolean` | 特效 key 或显示名称均可；详细请看[ApplyEffect / applyEffect](#method-applyeffect) |
| 旋转图片 | `photo.Rotate(direction)` | `photoRef.value.rotate(direction)` | 无 | `"left"` / `"right"`；详细请看[Rotate / rotate](#method-rotate) |
| 修改截框比例 | `photo.SetProportional(value)` | `photoRef.value.setProportional(value)` | 无 | 如 `1`、`3 / 4`、`0`；详细请看[SetProportional / setProportional](#method-setproportional) |
| 保存截图 | `photo.SendServer(postData, uploadUrl?)` | `photoRef.value.save(postData, uploadUrl?)` | 无 | 异步保存，结果走 `complete`；后端或 `localSave` 本地模式通用；`uploadUrl` 可临时覆盖接口地址；详细请看[SendServer / save](#method-sendserver) |
| 重新选择 | `photo.again()` | `photoRef.value.again()` | 无 | 回到最初的选图界面；详细请看[again](#method-again) |
| 呼起顶部提示 | `photo.showTip(text, options)` | `photoRef.value.showTip(text, options)` | `boolean` | 呼起或更新插件原有的顶部提示；详细请看[showTip / hideTip](#method-showtip) |
| 收起顶部提示 | `photo.hideTip()` | `photoRef.value.hideTip()` | `boolean` | 按原动画收起由 `showTip` 呼起的提示；详细请看[showTip / hideTip](#method-showtip) |
| 事件订阅 | `photo.on(name, fn)` | `photoRef.value.instance.on(name, fn)` | 实例本身 | 例如 `complete`；详细请看[on / destroy](#method-on) |
| 销毁实例 | `photo.destroy()` | 组件卸载时自动调用 | 无 | 释放请求、图片和 DOM；详细请看[on / destroy](#method-on) |

> 原生方法名沿用插件历史命名，首字母大写；Vue 封装统一为小驼峰。两套写法功能完全一致，按你的项目选一种即可。

<a id="method-run"></a>
### `run` / `load`：按地址导入图片

把一个图片地址交给插件，立即进入裁剪界面。地址原样交给浏览器加载，**不再拼接 `relativeUrl`**。

```js
photo.run("shearphoto_common/file/photo/1.jpg");
photo.run("https://example.com/photo.jpg");

photo.run("shearphoto_common/file/photo/1.jpg", function (image) {
  if (image) {
    console.log(image.naturalWidth, image.naturalHeight);
  } else {
    console.log("导入失败");
  }
});

//Vue 组件
photoRef.value.load("shearphoto_common/file/photo/3.jpg");
photoRef.value.load("https://example.com/photo.jpg", function (image) {
  console.log(image);
});
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `url` | `string` | 是 | 图片地址，原样交给浏览器加载 |
| `callback` | `function` | 否 | 回调形式为 `callback(image)`。载入成功时 `image` 是加载完成的 `Image` 对象；失败时是 `false` |

地址规则：

- 相对地址以**当前页面地址**为基准解析，例如 `"images/a.jpg"` 就是当前页面同级的 `images/a.jpg`；
- `http://`、`https://`、`//`、`/`、`data:`、`blob:` 开头的地址原样使用；
- `relativeUrl` 只用于插件静态资源（`images`、`js` 等）和相册 `url` 的相对路径，不再参与 `run` 的图片地址拼接。

说明：

- `callback` 在图片真正加载完成后才触发；配置了 `afterLoad` 时先执行 `afterLoad`，再触发 `callback`；`afterLoad` 替换了图片时，`callback` 收到最终加载成功的图片；
- `run` 返回 `true` 表示已开始加载；地址为空、不是字符串或扩展名被白名单排除时返回 `false`；浏览器无法解码时会在加载阶段通过 `callback(false)` 和 `onError` 报告；
- 失败时 `callback(false)`，具体错误通过 `onError` 获取（如 `LOAD_ERROR`）；
- 导入新图前会自动取消上一次未完成的保存、关闭上一次的截图完成界面；
- 连续快速调用时只有最后一次生效，旧图片迟到的加载结果会被丢弃；
- 地址以 `.heic` / `.heif` 结尾时会自动下载并转成 PNG 后裁剪；`.hif` / `.heics` / `.heifs` 等变体请改用 `loadFile`；跨域地址需要图片服务器允许 CORS，如果保存时仍提示画布被污染，请改用同源地址或由后端代理；
- 图片无法访问时会提示“无法读取图片…”，请检查图片地址；
- `run` 只接收字符串地址；本地 `File` / `Blob` 请用 `loadFile` 导入。

<a id="method-loadfile"></a>
### `loadFile`：从外部 input 导入本地文件

适合把选图入口放在插件外面。传入浏览器 `File` 对象即可，插件负责校验、压缩和载入。

```html
<input id="picker" type="file" accept="image/*,.heic,.heif" hidden />

<script>
  var picker = document.getElementById("picker");

  //用自己的按钮触发文件选择
  document.getElementById("my-btn").onclick = function () {
    picker.click();
  };

  picker.onchange = function () {
    var file = picker.files && picker.files[0];
    if (file) {
      photo.loadFile(file, function (image) {
        console.log(image ? "载入完成" : "导入失败");
      });
    }
    picker.value = ""; //清空后才能重复选择同一个文件
  };
</script>
```

```js
//Vue 组件
photoRef.value.loadFile(file, function (image) {
  console.log(image);
});
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `file` | `File` | 是 | 来自 `<input type="file">` 或拖拽的图片文件 |
| `callback` | `function` | 否 | 回调形式为 `callback(image)`。载入成功时 `image` 是加载完成的 `Image` 对象；失败时是 `false` |

返回值：

- `true`：文件通过校验，已开始读取；
- `false`：文件为空、超过大小限制或类型不支持，插件已直接提示。

说明：

- `callback` 在图片真正加载完成后才触发，不是“开始读取”就触发；
- 如果配置了 `afterLoad`，会先执行 `afterLoad`，再触发 `callback`；`afterLoad` 替换了图片时，`callback` 收到的是最终加载成功的图片；
- 连续快速选择文件时，只有最后一次载入会触发 `callback`；
- 失败详情通过 `onError(error, instance)` 获取，`callback` 只给 `false`。

校验与处理规则：

- 支持 JPG / PNG / GIF / WebP / AVIF / JPEG XL / APNG / BMP / HEIC / HEIF（含 `.hif`、`.heics`、`.heifs`）；
- 大小上限由 `HTML5FilesSize` 控制，默认 50MB；压缩参数由 `HTML5ZIP` 控制，默认 `[1200, 1]`；
- 输出格式跟随导入类型：JPG → JPEG、PNG → PNG、WebP → WebP、GIF → 动画 GIF；AVIF / JPEG XL / APNG / BMP / HEIC / HEIF 强制转成 JPEG。PNG / WebP 保留透明，JPEG 及强制转 JPEG 的格式会铺白，详见[输出格式与透明通道](#output-alpha)；
- GIF 载入时按 `HTML5ZIP` 长边逐帧缩放后重新编码，保留帧数、帧间隔和循环；原图已满足限制时不重编码。压缩图只用于编辑预览，保存仍读取原 GIF，逐帧裁剪并按 `outputSizes` 生成对应数量的动画 GIF；特效上限 300 帧 / 约 3000 万像素，保存上限 500 帧 / 约 4000 万像素，`js/modern-gif.min.js`（约 32KB）首次使用时按需加载；按地址导入需以 `.gif` 结尾并允许 CORS；文件末尾不完整时保留前面完整帧继续处理；
- HEIC / HEIF 先无损转成 PNG，再按普通 PNG 图片走 `HTML5ZIP`：PNG 作为预览和原图基准，截图输出仍为 JPEG；`js/heic2any.min.js`（约 1.3MB）首次导入时按需加载，部署需带上 `shearphoto_common/js/`；
- AVIF / JPEG XL / APNG / BMP 使用浏览器原生解码，浏览器不支持时会提示无法读取。

> 连续快速选择多个文件时只采用最后一次；`callback` 只在最终图片载入成功时收到 `Image`，失败收到 `false`。

<a id="method-zoom"></a>
### `Zoom` / `zoom`：放大、缩小已载入图片

`factor` 是相对当前大小的倍数，不是绝对尺寸。

```js
photo.Zoom(1.2); //放大 20%
photo.Zoom(0.8); //缩小 20%

photoRef.value.zoom(1.2);
photoRef.value.zoom(1 / 1.2);
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `factor` | `number` | 是 | 大于 0 的倍数，`1.2` 表示放大 20% |

返回值：`true` 表示已缩放；未导入图片（初始界面不弹提示）、截图完成界面未关闭、特效处理中或 `factor` 无效时返回 `false`。

限制：

- 最小尺寸受 `Min` 参数限制；
- 最大不超过原图 3 倍，与插件内置缩放条保持一致；
- 旋转 90° 后仍按正确的宽高比例缩放；
- 工具栏缩放条两侧的放大镜按钮分别等价于 `Zoom(1 / 1.2)` 和 `Zoom(1.2)`。

<a id="method-applyeffect"></a>
### `ApplyEffect` / `applyEffect`：调用截图特效

按名称调用左侧特效栏里的效果，等同于用户手动点击该特效。

```js
photo.ApplyEffect("美肤");
photo.ApplyEffect("美肤效果"); //显示名称也可以
photo.ApplyEffect("原图");     //恢复原图
```

```js
//Vue 组件
photoRef.value.applyEffect("美肤");
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `name` | `string` | 是 | 特效 key 或显示名称，首尾空格会自动去掉 |

可用特效一览：

| 特效 key | 显示名称（也可传入） | 效果说明 |
| --- | --- | --- |
| `原图` | `原图` | 恢复未处理的原图，取消当前特效 |
| `美肤` | `美肤效果` | 柔化皮肤细节、提亮肤色 |
| `素描` | `素描效果` | 铅笔素描线条风格 |
| `自然增强` | `自然增强` | 轻度提升色彩和对比，保持自然 |
| `紫调` | `紫调效果` | 添加紫色调滤镜 |
| `柔焦` | `柔焦效果` | 柔化画面、轻微朦胧 |
| `复古` | `复古效果` | 偏黄、低饱和的胶片复古感 |
| `黑白` | `黑白效果` | 转为黑白照片 |
| `仿lomo` | `仿lomo` | 高对比、暗角等 Lomo 风格 |
| `亮白增强` | `亮白增强` | 提亮画面、增强白皙感 |
| `灰白` | `灰白效果` | 低饱和灰白调 |
| `灰色` | `灰色效果` | 整体灰色调 |
| `暖秋` | `暖秋效果` | 偏暖的橙黄色调 |
| `木雕` | `木雕效果` | 木刻、浮雕质感 |
| `粗糙` | `粗糙效果` | 增加颗粒和粗糙质感 |

返回值：

- `true`：已找到并应用该特效；
- `false`：未导入图片（初始界面不弹提示）、截图完成界面未关闭、特效处理中、名称为空或名称不存在；除未导入图片外，界面会给出对应提示。

说明：

- 推荐传“特效 key”，例如 `ApplyEffect("美肤")`；显示名称 `"美肤效果"` 也能识别，英文匹配不区分大小写（`仿LOMO` 与 `仿lomo` 等价）；
- 名称必须完整匹配，写错会返回 `false` 并提示“未找到特效：xxx”；即使 `HTML5Effects: false` 关闭了特效栏，也可以直接调用，保存时会先把特效应用到整张原图，再按 `baseTier` 裁基准档（默认最大输出档，可设为原生最大档），其他档位从基准档缩放；
- 第一次使用某个特效会加载特效引擎，可能需要稍等；同一张图切回已用过的特效会直接复用结果，不会重复处理；
- 特效会参与后续预览、裁剪和保存；换图或重新选择后特效状态会重置；
- 不同图片、不同浏览器下的效果可能略有差异，以页面预览为准。

<a id="method-rotate"></a>
### `Rotate` / `rotate`：旋转图片

```js
photo.Rotate("left");  //向左旋转 90°
photo.Rotate("right"); //向右旋转 90°

photoRef.value.rotate("left");
photoRef.value.rotate("right");
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `direction` | `string` | 是 | `"left"` 向左，`"right"` 向右 |

说明：

- 每次旋转 90°，可以连续调用；
- 旋转会同步更新即时预览和最终截图；
- 初始界面调用直接返回，不弹提示；截图完成界面未关闭或特效处理中时只提示，不会旋转。

<a id="method-setproportional"></a>
### `SetProportional` / `setProportional`：修改截框比例

```js
photo.SetProportional(1);     //1:1
photo.SetProportional(3 / 4); //3:4
photo.SetProportional(4 / 3); //4:3
photo.SetProportional(0);     //自由比例

photoRef.value.setProportional(1);
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `value` | `number` | 是 | 截框宽高比；`0` 表示不限制比例 |

说明：

- 已导入图片时会原地调整截框尺寸和位置，不会重新载入图片，也不会打断即时预览；
- 截框会围绕当前中心按新比例调整，并自动限制在图片范围内；
- 传 `0` 时只取消比例限制，保持当前截框不动，即时预览恢复自由比例；
- 未导入图片时只记录比例，下次导入生效；
- 与 `init` 里的 `proportional[0]` 是同一个值，可通过 `photo.arg.proportional[0]` 读取。

<a id="method-sendserver"></a>
### `SendServer` / `save`：保存截图

把当前裁剪结果提交到 `uploadUrl`；开启 `localSave: true` 时不提交后端，直接生成本地结果并走 `complete`。

```js
photo.SendServer({ userId: 1, token: "abc" });

//第二个参数可临时覆盖 init 里的接口地址，只对本次保存生效
photo.SendServer({ userId: 1 }, "/api/upload/avatar");

//Vue 组件
photoRef.value.save({ userId: 1 }, "/api/upload/avatar");
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `postData` | `object` | 否 | 本次提交附带的业务字段，会和 `upImg` 一起发给后端 |
| `uploadUrl` | `string` | 否 | 本次保存使用的接口地址，优先于 `init.uploadUrl`；不传则用 `init.uploadUrl`，`localSave` 模式不需要 |

提交字段与[接口约定](#api-contract)一致：`postData` 里的字段，加上 `upImg` / `upImg[]`（裁剪后的图片；1 张时为 Blob，多张时为 Blob 数组）。

说明：

- 异步提交，结果通过 [`complete`](#complete) 回调或 `photo.on("complete", fn)` 获取；
- 初始界面调用直接返回，不弹提示（保存仍会通过 `onError` 上报 `SAVE_NO_IMAGE`）；截图完成界面未关闭、正在保存、特效处理中，或未配置 `uploadUrl` 且未开启 `localSave` 时会提示并阻止提交；
- `localSave: true` 时结果仍是 `complete` 数组，只是 `ImgUrl` 变成本地 `blob:` 地址；
- 连续快速点击只会提交一次；
- `init` 里的 `extraParams` 只用于插件内置的保存按钮；外部调用 `SendServer` / `save` 时，需要把业务字段通过 `postData` 传入；
- 需要统一补参数时，可以在 [`beforeSubmit`](#beforesubmit) 里修改，详见[回调与事件](#回调与事件)。

如果 `init` 里已经配置了 `extraParams`，外部调用时想两者一起提交，先合并再传入：

```js
var postData = Object.assign({}, photo.arg.extraParams || {}, {
  userId: 1,
  token: "abc"
});
photo.SendServer(postData);
```

`upImg` 由插件自动附加，不需要也不应该手动传。

<a id="method-again"></a>
### `again`：重新选择图片

```js
photo.again();
photoRef.value.again();
```

调用后会：

- 取消正在进行的保存请求；
- 关闭截图完成界面；
- 关闭即时预览并重置特效栏；
- 释放旧图片的 Blob 地址；
- 回到最初的选图界面。

> 用户点击插件内置的“重新选择”按钮，执行的也是同一个方法。如果当前已经在初始选图界面，调用只做清理，不会重复弹出选图提示。Vue 示例如果自己保存了截图结果，记得同步清空。

<a id="method-showtip"></a>
### `showTip` / `hideTip`：控制插件顶部提示

控制插件**原有的顶部提示**，也就是初始化时显示“请选择本地照片、相册、拍照……”的那一条。提示位置、入场动画、上滑收起动画和样式都沿用插件原版，不是新增的弹层。

```js
//常驻显示，需要手动关闭
photo.showTip("请先选择一张图片");

//显示中再次调用：原地更新文字，只播放轻量切换动画
photo.showTip("正在上传，请稍候……");

//3 秒后自动收起
photo.showTip("截图已保存", { type: "success", duration: 3000 });

//自定义背景色和文字色
photo.showTip("自定义提示", { type: "error", background: "#222", color: "#ffd166" });

//按插件原来的上滑动画收起
photo.hideTip();
```

```js
//Vue 组件
photoRef.value.showTip("当前为 3:4 比例", { duration: 3000 });
photoRef.value.hideTip();
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `text` | `string \| number` | 是 | 提示文字，按纯文本显示 |
| `options` | `object \| number` | 否 | 配置对象；也可以直接传数字表示自动收起毫秒数 |
| `options.type` | `string` | 否 | `info`（默认）、`success`、`wait`、`error`，对应不同图标和配色 |
| `options.duration` | `number` | 否 | 自动收起时间（毫秒），默认 `0` 表示常驻，需要调用 `hideTip()` |
| `options.background` | `string` | 否 | 自定义背景色，覆盖 `type` 的默认背景 |
| `options.color` | `string` | 否 | 自定义文字色，覆盖 `type` 的默认文字色 |

返回值：

- `showTip`：呼起或更新成功返回 `true`；实例未初始化、已销毁或文字为空时返回 `false`；
- `hideTip`：开始收起返回 `true`；当前没有由 `showTip` 呼起的提示时返回 `false`。

说明：

- 显示中再次调用 `showTip` 会原地更新文字，只播放轻量切换动画；不传 `type` 时沿用当前样式，传入新 `type` 会原地切换图标和配色；
- `type` 默认样式：`info` 蓝色「i」、`success` 绿色「✓」、`wait` 黄色「时钟」、`error` 红色「×」，文字统一为白色；
- `duration` 大于 `0` 时自动收起，`0` 或不传则常驻；手动收起和自动收起都沿用原上滑动画；
- 与插件内置的加载、错误提示共用同一位置，内部消息出现时可能替换当前提示；`hideTip()` 只关闭 `showTip` 呼起的提示，当前位置已是内部消息时返回 `false`；
- 文字使用 `textContent` 写入，不解析 HTML；提示是编辑区顶部浮层，不改变插件高度；
- 多实例各自独立，`destroy()` 会清理提示和未完成的定时器。

### `instance`：获取原始实例（仅 Vue 封装）

```js
var raw = photoRef.value.instance;

raw.on("complete", function (serverdata) {
  console.log(serverdata);
});
```

`instance` 是原始的 `ShearPhoto` 实例。Vue 封装没有提供的方法（例如 `on`、`destroy`、`renderComplete`），都可以通过它调用。

<a id="method-on"></a>
### `on` / `destroy`：事件订阅与销毁

```js
photo.on("complete", function (serverdata) {
  console.log(serverdata);
});
```

`on` 返回实例本身，可以链式调用；详细说明见[回调与事件](#回调与事件)。

`photo.destroy()` 会彻底销毁当前实例：取消未完成的保存和图片加载、关闭预览与摄像头、终止特效任务、解绑窗口和全局事件、释放 Blob 图片地址，并删除插件生成的 `.sp-widget` DOM（你页面里的容器元素会保留，只清空内容）。Vue 组件卸载时会自动调用，通常不需要手动执行；销毁后的实例不可再使用，需要重新 `new ShearPhoto` 并 `init`。重复调用 `destroy()` 是安全的。

### 完整调用示例

```html
<button id="load">导入图片</button>
<button id="zoom-in">放大</button>
<button id="zoom-out">缩小</button>
<select id="effect" title="选择后立即调用特效">
  <option value="" selected disabled>调用特效</option>
  <option value="美肤">美肤</option>
  <option value="原图">原图</option>
</select>
<button id="save">保存截图</button>

<script>
  document.getElementById("load").onclick = function () {
    photo.run("shearphoto_common/file/photo/1.jpg");
  };

  document.getElementById("zoom-in").onclick = function () {
    photo.Zoom(1.2);
  };

  document.getElementById("zoom-out").onclick = function () {
    photo.Zoom(1 / 1.2);
  };

  document.getElementById("effect").onchange = function () {
    photo.ApplyEffect(this.value);
  };

  document.getElementById("save").onclick = function () {
    photo.SendServer({ userId: 1 });
  };
</script>
```

> 以上接口在四个示例中都有可运行版本：`index.html`、`index-module.html`、`index-vue.html`、`index.vue`。

---

## Java 接口教程

Java 版演示接口位于 `shearphoto_common/server/java/`，基于 Spring Boot 3.3 / Java 17，默认接口：

```text
POST http://127.0.0.1:8080/api/shearphoto
```

启动方式：

```bash
cd shearphoto_common/server/java
./mvnw spring-boot:run      # Windows 用 mvnw.cmd；已装 Maven 3.8+ 可用 mvn spring-boot:run
```

开发时也可以执行 `npm run java-dev`，同时启动前端（5173）和 Java 接口（8080）。前端把 `uploadUrl` 写成 `"/api/shearphoto"` 即可。

配置只需要改 `shearphoto_common/server/java/src/main/resources/application.yml`；`ShearPhotoProperties.java` 是绑定类，里面的默认值只是兜底，正常不用改。返回结构、错误格式和校验顺序保持稳定。完整说明见 `shearphoto_common/server/java/README.md`。

> 需要 JDK 17+；Maven 可选，工程自带 Maven Wrapper，没装 Maven 时 `npm run java-dev` 会自动改用 `mvnw`。首次运行需联网下载 Maven 和依赖；默认保存目录为 `shearphoto_common/file/shearphoto_file/`。

## Python 接口教程

Python 版演示接口位于 `shearphoto_common/server/python/`，只依赖 Python 3.8+ 标准库，不需要安装第三方包，接口地址与 Java 版一致：

```text
POST http://127.0.0.1:8080/api/shearphoto
```

启动方式：

```bash
cd shearphoto_common/server/python
python3 server.py          # 端口取 config.py 的 port
python3 server.py 8080     # 用参数覆盖端口
```

开发时执行 `npm run py-dev` 或 `npm run python-dev`，同时启动前端（5173）和 Python 接口（8080）。前端把 `uploadUrl` 写成 `"/api/shearphoto"` 即可。

配置只需要改 `shearphoto_common/server/python/config.py`；运行逻辑、校验顺序、返回结构和错误格式与 PHP 版一致。完整说明见 `shearphoto_common/server/python/README.md`。

> 需要 Python 3.8+（或用 `PYTHON_BIN` 指定可执行文件）；默认保存目录为 `shearphoto_common/file/shearphoto_file/`。
> Java 版和 Python 版共用 `/api/shearphoto` 与 8080 端口，同一时间只能启动其中一个。

## Node.js 接口教程

Node.js 版演示接口位于 `shearphoto_common/server/node/`，只依赖 Node.js 内置模块，不需要安装第三方包，接口地址与 Java 版一致：

```text
POST http://127.0.0.1:8080/api/shearphoto
```

启动方式：

```bash
cd shearphoto_common/server/node
node server.mjs          # 端口取 config.mjs 的 port
node server.mjs 8080     # 用参数覆盖端口
```

开发时执行 `npm run node-dev`，同时启动前端（5173）和 Node.js 接口（8080）。前端把 `uploadUrl` 写成 `"/api/shearphoto"` 即可。

配置只需要改 `shearphoto_common/server/node/config.mjs`；运行逻辑、校验顺序、返回结构和错误格式与 PHP 版一致。完整说明见 `shearphoto_common/server/node/README.md`。

> 需要 Node.js 22.12+（与项目 `engines` 一致）；默认保存目录为 `shearphoto_common/file/shearphoto_file/`。
> Java / Python / Node.js 三个后端共用 `/api/shearphoto` 与 8080 端口，同一时间只能启动其中一个。

## PHP 接口教程

> PHP 版为可选后端，默认演示使用 Java；需要系统安装 PHP，或设置 `PHP_BIN` 指向 php 可执行文件。

> 后端接口只是演示，插件本身不限制后端语言。只要接口能接收 POST 表单并返回约定 JSON，用 Node、Java、Go、Python 都可以。

演示接口位于 `shearphoto_common/server/php/`：

| 文件 | 作用 | 是否需要改 |
| --- | --- | --- |
| `shearphoto.php` | 接口入口：接收数据、校验、原样保存图片、返回 JSON | 通常只改底部的【业务扩展区】 |
| `shearphoto.config.php` | 上传类型、宽高限制、大小、比例、跨域等配置 | 按项目修改 |

### 1. 对接前端

```js
photo.init({
  container: "my-photo",
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
  uploadUrl: "/shearphoto.php"
});
```

服务器需要 PHP 和截图目录写权限，不依赖 GD；接口通过 POST multipart/form-data 接收上传。保存目录由配置里的 `saveDir` 指定（示例为 `shearphoto_common/file/shearphoto_file/`），不存在时会自动创建，创建失败直接报错。

> 前端按 `outputSizes` 生成任意张数（数组写几项就几张）：只有 1 张时发送 `upImg`，多张时发送 `upImg[]`，顺序与 `outputSizes` 一致；PHP 也兼容 `upImg1` / `upImg2` / … / `upImgN`。`upMaxWH` 为数组时，每张图按序号对应其对应项。
>
> PHP 只校验图片真实格式、大小、宽高和比例，然后原样保存，不压缩、不缩放、不加水印、不转格式；GIF 动画的帧、帧间隔和循环次数都会原样保留。
>
> PHP 会先校验全部图片：任意一张类型、大小、宽高或比例不符合要求，整批拒绝并返回是第几张图片、具体什么错误，不会保存任何文件。

### 2. 修改配置

打开 `shearphoto_common/server/php/shearphoto.config.php`，主要配置项如下：

```php
$ShearPhoto["config"] = array(
  //截图保存目录：必填，可写绝对路径，或相对 shearphoto_common 的路径
  "saveDir" => "file/shearphoto_file",
  //返回给前端的图片 URL 前缀：必填，未配置会直接报错
  "saveUrl" => "file/shearphoto_file/",
  //截图比例：支持 1 / 1、0.75、"3/4" 等写法；false / 0 表示不校验
  //数组表示多种比例，如 array(1 / 1, 3 / 4)，符合任意一种即可
  "proportional" => array(1 / 1, 3 / 4),
  //比例容差："auto" 自动；0 严格；数字为固定像素容差
  "proportionalTolerance" => "auto",
  //允许接收的图片真实格式：不在列表直接报错
  "imageTypes" => array("jpg", "png", "gif", "webp"),
  //每张图的宽高上限：默认统一 250；数组写法可按张限制，0 表示不限制
  "upMaxWH" => 250,
  //单张图片大小上限（MB）
  "uploadMaxSize" => 5,
  //跨域部署时填写前端域名；留空不输出 CORS 头
  "cors" => ""
);
```

说明：

- `saveDir` 是实际落盘目录，**必填**；填绝对路径（如 `/var/www/uploads`、`C:/uploads`）时按绝对路径使用，填相对路径时相对 `shearphoto_common/` 解析；目录不存在时会自动递归创建，需要 PHP 有写权限；未配置时接口直接返回错误提示；
- `saveUrl` 是返回给前端的 `ImgUrl` 前缀，**必填**；必须和 `saveDir` 对应的可访问地址一致，未配置时接口直接返回错误提示；可以填相对路径、根路径（`/uploads/`）或 CDN 绝对地址（`https://cdn.example.com/avatar/`）；
- `proportional` 是强制比例，支持 `1 / 1`、`0.75`、`"3/4"` 等写法；`false` 或 `0` 表示不校验；也可以传数组，如默认的 `array(1 / 1, 3 / 4)`，此时每张图片符合其中任意一种即可；建议与前端 `proportional` 保持一致；
- `proportionalTolerance` 控制比例容差：`"auto"`（推荐）按像素取整自动计算，规则是“至少 0.5px，宽高 ≥50px 时 1px，大图 1%”；设为 `0` 表示严格比例，`100x99` 也会拒绝（适合 1:1 等能保证整数比例的场景，3:4 等比例可能因整数取整被拒）；设为数字（如 `1`、`2`）表示固定像素容差；
- `imageTypes` 按文件真实内容判断：`getimagesize` 读文件头，再用 `finfo` 交叉校验 MIME；只有这里列出的类型会被接收，未配置或类型不在列表时直接报错；把 txt 改成 `.jpg` 会被拒绝，PNG 改成 `.jpg` 会被识别为 PNG 并按 `.png` 保存；
- `upMaxWH` 默认 `250`，表示所有图片宽高统一不超过 250，最多张数由 `upMaxCount` 控制（默认 3，0 不限制）；也可以写成数组，数组长度就是单次最多接收数量，每一项只限制对应序号那张图的宽和高；某一项为 `0` 表示该张不限制；上传 1 到该数量都可以，少于上限不报错，**一张都没有或超过上限会直接返回错误**；建议与前端 `outputSizes` 保持一致，否则超过对应上限的图片会被拒绝；
- `uploadMaxSize` 按单张输出图计算（原图不会上传），演示配置为 5MB；前端 `HTML5FilesSize` 默认 50MB，限制的是选择原图的大小，两者作用对象不同，前端通过后仍会再经过后端校验；
- `cors` 填具体域名或 `*`；填具体域名时会输出 `Vary: Origin`，并缓存 OPTIONS 预检结果。

> 校验是全有或全无：先检查所有图片的类型、大小、宽高和比例，全部通过后才开始保存；任意一张不合格都会返回类似 `第2张图片：与后端绑定的比例不一致` 的错误，整批文件都不会落盘。

保存目录和返回 URL 前缀通过配置里的 `saveDir` / `saveUrl` 控制，详见下一节。

### 3. 保存文件与文件名

演示接口默认把图片保存在：

```text
shearphoto_common/file/shearphoto_file/
```

文件名由服务端生成，不使用用户上传时的原始文件名：

```php
$name = "shearphoto_" . uniqid("", true) . "_" . mt_rand(100, 999) . "_" . ($index + 1) . "." . $info["ext"];
```

- 扩展名来自 `getimagesize` 识别出的真实类型（jpg / png / gif / webp），不是用户文件名；
- 使用 `move_uploaded_file` 落盘，不执行、不 include；
- 目录不存在时自动创建，权限 0755；
- 全部图片校验通过后才开始写入文件。

保存目录和 URL 前缀通过 `saveDir` / `saveUrl` 配置；文件名规则改 `shearphoto_common/server/php/shearphoto.php` 里的 `saveFile()`。示例：按日期分目录 + 随机文件名：

```php
private function saveFile($file, $index, $info) {
    $sub = date("Y/m/d");
    $dir = $this->saveDir . $sub . DIRECTORY_SEPARATOR;
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        return false;
    }
    $name = "avatar_" . date("YmdHis") . "_" . bin2hex(random_bytes(6)) . "_" . ($index + 1) . "." . $info["ext"];
    $target = $dir . $name;
    if (!@move_uploaded_file($file["tmp_name"], $target)) {
        return false;
    }
    return array(
        "ImgUrl" => $this->urlBase . $sub . "/" . $name,
        "ImgName" => $sub . "/" . $name,
        "ImgWidth" => (int) $info["width"],
        "ImgHeight" => (int) $info["height"]
    );
}
```

命名建议：

| 场景 | 建议 |
| --- | --- |
| 通用 | 随机字符串 + 序号 + 真实扩展名，避免重名和用户控制文件名 |
| 按用户 | `userId + 时间 + 随机串`，不要直接用昵称 |
| 按日期 | `Y/m/d` 子目录，避免单目录文件过多 |
| 需要原始名 | 数据库单独保存 `original_name`，不要用于磁盘路径 |

落盘后建议把元数据写入数据库：

```php
$pdo->prepare("INSERT INTO uploads (user_id, path, original_name, mime, size, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())")
    ->execute(array($userId, $result[0]["ImgName"], $originalName, $mime, $size, $result[0]["ImgWidth"], $result[0]["ImgHeight"]));
```

安全建议：

- 上传目录不要执行脚本，能放到 Web 根目录外更好；
- 文件权限 0644、目录 0755，不要给执行位；
- 返回图片时使用正确的 `Content-Type`，并加 `X-Content-Type-Options: nosniff`；
- 不要用用户原始文件名拼路径；
- 定期清理未引用的旧截图。

### 4. 在哪里写自己的业务逻辑

打开 `shearphoto_common/server/php/shearphoto.php`，拉到文件底部。`$result` 就是最终发送给前端的 JSON 数据，业务逻辑写在成功分支里：

```php
/* $result 就是最终发送给前端的 JSON 数据 */
$result = $shearPhoto->handle();

if (is_array($result) && empty($result["erro"])) {
    /* 【业务扩展区】成功：图片已经保存，在这里写业务逻辑 */
    //前端通过 extraParams 传过来的业务参数
    $userId = isset($_POST["userId"]) ? (int) $_POST["userId"] : 0;

    //$result 按上传顺序排列，第一项就是第一张输出图
    $avatar = $result[0]["ImgUrl"];

    //示例：写入用户表、同步 OSS、删除旧头像……
    //saveUserAvatar($userId, $avatar);
} else {
    /* 失败时：记录日志、告警等 */
}

/* 把 $result 原样发送给前端 */
shearphoto_json($result);
```

> 当前 `handle()` 遇到校验或保存失败时，会在内部直接输出 `{"erro":"..."}` 并结束请求，因此失败不会进入 `else`；如果希望失败也走统一分支，请让 `handle()` 返回 `array("erro" => $message)`，不要直接调用 `shearphoto_error()`。

前端传入业务参数：

```js
photo.init({
  container: "my-photo",
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
  uploadUrl: "/shearphoto.php",
  extraParams: { userId: 1001 }
});
```

使用外部按钮保存时，直接传给 `SendServer`：

```js
photo.SendServer({ userId: 1001 });
```

注意：

- 不要修改 `$result` 里的 `ImgUrl`、`ImgName`、`ImgWidth`、`ImgHeight`，前端依赖这些字段；
- 不要在 `shearphoto_json()` 之前 `echo`、`var_dump` 或输出 HTML，否则会破坏 JSON；
- 写库、上传 OSS 等逻辑建议自己 `try/catch` 并记录日志，不要影响已经保存成功的截图。

### 5. 接口返回格式

按前端生成的数量返回对应项，每项对应一张输出图；GIF 的每个尺寸都是一个独立的动画 GIF 文件。

成功 / 失败的 JSON 字段与[接口约定](#api-contract)一致，这里不再重复。前端收到成功结果后会触发 `complete`，失败时会显示 `erro` 的内容。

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
      relativeUrl: "shearphoto_common/",
      outputSizes: [250, 100, 50],
      uploadUrl: "/api/crop"
    });

    var b = new ShearPhoto;
    b.init({
      container: "photo-b",
      relativeUrl: "shearphoto_common/",
      outputSizes: [250, 100, 50],
      uploadUrl: "/api/crop",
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
| 选择入口 | 三个入口按剩余数量在选图区垂直居中排布；按钮 168×56，间距随屏幕宽度自适应（最大 40px），降低误触 |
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
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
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

| 环境 | 表现 |
| --- | --- |
| HTTPS 或 localhost + 支持的浏览器 | 打开页面内摄像头，拍照后直接裁剪 |
| HTTP 局域网 + 手机 | 自动改用系统相机（`capture="environment"`） |
| HTTP + 桌面浏览器 | 自动隐藏“拍摄照片”入口 |
| `camera: false` | 无论什么环境都隐藏拍照入口 |

如果入口没有显示，先确认 `camera` 没有被设为 `false`；如果环境本应支持，再检查浏览器是否支持 `getUserMedia`、相机权限是否被拒绝。

如果只想保留某一种入口：

```js
photo.init({
  container: "my-photo",
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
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
  relativeUrl: "shearphoto_common/",
  outputSizes: [250, 100, 50],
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
  ↓ 失败 → 回退主线程处理
  ↓ 超时（15 秒）→ 终止 Worker，提示重试
```

> 超时说明计算量已超出预期，此时不会回退主线程，避免界面长时间卡死。
> 极旧浏览器没有 `Promise` 时，会直接在主线程同步处理，不会报错。

### 保存时的特效顺序

有特效时，保存会先把特效应用到**整张原图**（GIF 为整帧），再按 [`baseTier`](#basetier) 裁基准档，最后把其他档位从基准档缩放。

- 默认 `baseTier: "output"`：整图特效 → 最大实际输出档 → 其他档缩放。
- `baseTier: "native"`：整图特效 → 原生最大档 → 其他档缩放。
- GIF 如果已有整帧特效缓存，会直接复用，不重复计算。

### 相关文件

| 文件 | 作用 |
| --- | --- |
| `shearphoto_common/js/alloyimage.js` | 特效引擎，按需加载 |
| `shearphoto_common/js/effects-worker.js` | Worker 脚本，按需加载 |
| `shearphoto_common/js/heic2any.min.js` | HEIC / HEIF 解码器，按需加载 |
| `shearphoto_common/js/modern-gif.min.js` | GIF 动画编解码，使用 GIF 特效或保存动画时按需加载 |

> 至少保留 `alloyimage.js` 和 `effects-worker.js`；用到 HEIC / GIF 时再保留对应解码器。所有文件都通过 `relativeUrl` 定位。
> `effects-worker.js` 未部署时，Worker 创建失败会自动回退主线程，功能仍可用，但切换特效时可能卡顿。

---

## 本地示例与排查

> 一键运行见[本地运行](#本地运行)；示例及本地地址见[在线演示](#在线演示)。本节只列常见问题排查。

`localhost` 属于安全上下文，可以直接测试页面内摄像头；手机通过局域网 IP 访问时，摄像头会按[摄像头拍照](#摄像头拍照)中的规则自动降级。

### 运行排查

- **5173 被占用**：脚手架使用 `strictPort`，不会自动换端口。停止服务请用 `Ctrl+C`，不要用 `Ctrl+Z`（挂起后进程仍占用 5173 和锁文件）；也可以执行 `npm run stop` 一次性结束本项目服务。
- **只想启动保存接口**：执行 `cd shearphoto_common/server/java && ./mvnw spring-boot:run`（8080，没装 Maven 也能跑；已装 Maven 可用 `mvn spring-boot:run`）；或执行 `npm run java-dev` 同时启动前端和 Java。Python 版执行 `cd shearphoto_common/server/python && python3 server.py`（8080），或执行 `npm run py-dev` / `npm run python-dev` 同时启动前端。Node.js 版执行 `cd shearphoto_common/server/node && node server.mjs`（8080），或执行 `npm run node-dev` 同时启动前端。PHP 版为可选：安装 PHP 后执行 `npm run php-dev`（8765），或用 `PHP_BIN` 指定 php 可执行文件。
- **Vite 报 `Cannot find native binding`**：执行 `npm ci` 重新安装依赖。不要提交 `npm install` 自动改写的 `package-lock.json`，它可能删掉其他平台的二进制包。
- **保存没有生成图片**：检查 `uploadUrl` 是否指向你的接口，接口是否按[接口约定](#api-contract)返回 JSON，以及浏览器 Network / Console 是否有报错或跨域提示。
- **手机 / 局域网访问**：Vite 监听 `0.0.0.0`，手机与电脑在同一 Wi-Fi 时访问 `http://<电脑IP>:5173/` 即可。Windows 首次启动如弹出防火墙提示，请允许 Node.js 访问专用网络。
- **想停止所有服务**：执行 `npm run stop`，会结束本项目的 Vite 和本地演示接口。

---

## 常见问题

<details>
<summary><b>Q1：初始化后页面没有内容？</b></summary>

1. `container` 对应的元素是否存在；
2. `relativeUrl` 是否已传入并指向正确的资源目录；
3. `ShearPhoto.js` 和 `ShearPhoto.css` 路径是否正确；
4. 是否在 DOM 加载完成后才调用 `init`（可用 `ShearPhoto.MINGGE`）。

</details>

<details>
<summary><b>Q2：点击保存没有反应？</b></summary>

按顺序检查：

1. `uploadUrl` 是否指向可用接口；
2. 浏览器 Network 中该请求的状态码和响应体（成功应为 JSON 数组，失败应为 `{ "erro": "..." }`）；
3. Console 是否有跨域（CORS）或 JavaScript 报错。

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

`options` 只在组件挂载时读取，修改后请重新挂载组件；详见 [Vue 3 用法](#vue-3-用法)的注意事项。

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

先看[摄像头拍照](#摄像头拍照)：HTTPS / localhost 使用页面内摄像头，HTTP 手机会改用系统相机，HTTP 桌面浏览器会隐藏入口；再检查手机是否允许浏览器访问相机。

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

跨域加载相册或 `run` 图片时，图片服务器需要返回 `Access-Control-Allow-Origin`；如果仍提示画布被污染，请改用同源地址或由后端代理。本地选图和拍照不受影响。

</details>

<details>
<summary><b>Q12：iPhone 的 HEIC 照片能导入吗？</b></summary>

可以。`loadFile` 支持 HEIC / HEIF 及 `.hif`，会在浏览器里无损转成 PNG 后再裁剪、压缩和保存；`run` 只自动转换以 `.heic` / `.heif` 结尾的地址，`.hif` 请改用 `loadFile`；转换与输出规则见 [loadFile](#method-loadfile)。

解码器 `shearphoto_common/js/heic2any.min.js`（约 1.3MB）在首次导入时按需加载，之后复用。转换失败时依次检查：解码器是否随 `relativeUrl` 正确部署、页面是否通过 HTTP(S) 打开、跨域地址是否允许 CORS、CSP 是否放行 WebAssembly 与 `blob:` Worker。转换后按 JPEG 提交，PHP 接口无需适配。

</details>

<details>
<summary><b>Q13：AVIF、JPEG XL 等新图片格式能导入吗？</b></summary>

可以。AVIF、JPEG XL（JXL）、APNG、BMP 使用浏览器原生解码，不需要插件或额外解码文件。AVIF 支持 Chrome / Edge / Firefox / Safari 16.4+；JXL 取决于浏览器版本，Chrome 已移除支持。浏览器不支持时提示无法读取，换用 JPG / PNG 即可；转换与压缩规则见 [loadFile](#method-loadfile)。

</details>

<details>
<summary><b>Q14：GIF 截图后还是动画吗？</b></summary>

是。GIF 保留原始帧、帧间隔和循环，编辑器里直接播放动画，保存时按 `outputSizes` 生成对应数量的动画 GIF；导入压缩、特效和保存上限等完整规则见 [loadFile](#method-loadfile)。

</details>

<details>
<summary><b>Q15：PNG 截图后透明通道没了？</b></summary>

先确认导入的是 PNG / WebP。JPG 以及 AVIF / JPEG XL / APNG / BMP / HEIC 会被强制转成 JPEG，JPEG 不支持透明，透明区域会自动铺白；PNG / WebP 输出会保留 alpha。详见[输出格式与透明通道](#output-alpha)。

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
- HEIC 转换依赖 WebAssembly；不支持 WebAssembly 的旧浏览器仍可正常导入 JPG / PNG / GIF / WebP；
- AVIF / JXL / APNG / BMP 依赖浏览器原生解码；浏览器不支持时无法导入，插件不额外转码；
- CSS 对 `display: contents`、Grid、`aspect-ratio`、flex `gap` 等较新特性都有降级兜底，旧内核仍可正常操作。

---

## 参与贡献

- 问题反馈：通过 [GitHub Issues](https://github.com/mingge8888/shearphoto/issues) 提交，请附上运行环境、复现步骤和截图；
- 代码贡献：欢迎提交 Pull Request，请保持现有代码风格；
- 仓库镜像：[GitHub](https://github.com/mingge8888/shearphoto) · [Gitee](https://gitee.com/mingge8888/shearphoto)；
- 二次开发请保留源码内的版权与联系方式注释。

---

## 许可证

**Copyright © 2026 明哥（大头仔）**

- 版本：ShearPhoto 3.0.3
- 许可证：MIT

> shearphoto 是作者心血与汗水开发而成，
> 你可以对 shearphoto 进行任意二次开发，但请保留源码内的版权注释！

<div align="center">

<table class="author-card">
	<tr>
		<td valign="middle" width="72">
			<img src="shearphoto_common/images/Author.png" width="56" height="56" alt="ShearPhoto 作者肖像" />
		</td>
		<td align="left" valign="middle">
			<strong>ShearPhoto 作者</strong><br />
			<small>明哥（大头仔）</small>
		</td>
		<td align="right" valign="middle">
			<strong>QQ：399195513</strong><br />
			<small>版权所有 © 2026 ShearPhoto</small>
		</td>
	</tr>
</table>

</div>
