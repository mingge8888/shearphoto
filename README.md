<div align="center">

<img src="shearphoto_common/static/images/logo.png" alt="shearphoto" height="52" />

# shearphoto 3.0 正式版

**纯原生 JavaScript 图片裁剪 / 头像截取插件**

**语言 / Language：** 简体中文 · [English](developer-manual.en.html)

零依赖的浏览器端图片裁剪组件，支持 PC / 移动端、多国语言切换、GIF 动画、HEIC / HEIF、双指缩放与 14 种特效；既能完成头像裁剪，也可用于商城商品放大镜展示，并提供 Vue 3 组件封装与 TypeScript 类型声明。

<div class="online-demo" id="在线演示">
	<span class="online-demo-title">在线演示</span>
	<span class="online-demo-links">
		<a href="https://mingge8888.github.io/shearphoto/index.html">基础示例</a>
		<a href="https://mingge8888.github.io/shearphoto/index-module.html">ES Module 示例</a>
		<a href="https://mingge8888.github.io/shearphoto/index-vue.html">Vue 3 示例</a>
		<a href="https://mingge8888.github.io/shearphoto/magnifier.html">商品放大镜示例</a>
	</span>
</div>

![npm](https://img.shields.io/npm/v/shearphoto?logo=npm&label=npm)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2017-F7DF1E?logo=javascript&logoColor=black)
![Vue 3](https://img.shields.io/badge/Vue-3.x-42B883?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-types%20included-3178C6?logo=typescript&logoColor=white)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

[核心特性](#核心特性) · [安装与运行](#安装与运行) · [在线演示](#在线演示) · [快速开始](#快速开始) · [官方手册](官方开发手册.html) · [配置选项](#参数总览) · [事件钩子](#事件钩子) · [API](#外部接口调用) · [移动端](#移动端适配) · [摄像头](#摄像头拍照) · [常见问题](#常见问题)

</div>

---

## 核心特性

shearphoto 3.0 是零依赖的浏览器端图片裁剪组件，覆盖桌面与移动端、多国语言切换、静态图与 GIF；既可用于头像裁剪，也可作为商城商品放大镜使用，并提供 Vue 3 封装与 TypeScript 类型声明。

| 特性 | 说明 |
| --- | --- |
| **GIF 动画** | 支持 GIF 导入与导出，保留帧、帧间隔和循环次数；裁剪、缩放、特效后仍输出动画。 |
| **多格式支持** | 支持 JPEG、PNG、GIF、WebP、AVIF、JPEG XL、APNG、BMP、HEIC / HEIF；PNG / APNG / WebP 截图保留透明通道。 |
| **桌面 / 移动端** | 桌面支持鼠标拖动、截框拉伸和缩放条；移动端宽度 ≤ 760px 自动切换布局，支持双指缩放、单指拖动和八向拉伸。 |
| **14 种特效** | 内置美肤、素描、复古、黑白等 14 种特效。 |
| **本地处理** | 压缩、裁剪和特效均在浏览器本地完成；`localSave` 可脱离后端生成本地截图。 |
| **商品图放大镜** | 用 `mode: "magnifier"` 开启商品主图放大镜：鼠标移入显示截框并跟随鼠标，移出隐藏；配合 `preview` 输出实时放大预览，保存功能禁用，可隐藏保存按钮作为纯展示组件使用。 |
| **完整能力** | 旋转、动态比例、即时预览、相册、拍照、多国语言切换、多实例和 Vue 3 封装。 |
| **零依赖** | 不依赖 jQuery 或框架。 |

---

## 安装与运行

shearphoto 运行时零依赖，按使用方式选择对应方法即可。

### 方法一：直接运行本项目（最简单）

适合想先看效果或本地开发的情况。

**1. 获取代码**

克隆或下载 GitHub / 码云（Gitee）仓库。下面两条 `git clone` **二选一，只复制其中一行执行**，克隆完成后再执行 `cd shearphoto`：

```bash
# 二选一：GitHub 或 码云（Gitee），只复制其中一行执行
git clone https://github.com/mingge8888/shearphoto.git   # GitHub
git clone https://gitee.com/mingge8888/shearphoto.git    # 码云（Gitee）

cd shearphoto
```

也可以直接下载 GitHub 仓库 ZIP，解压后进入根目录。

**2. 运行项目**

环境要求：Node.js >= 22.12（未安装可到 [Node.js 官网下载](https://nodejs.org/zh-cn/download)）；Windows / macOS / Linux 均可（ASPX 后端仅 Windows）。首次运行任意 `npm run` 命令会自动执行 `npm ci` 安装依赖，不需要手动安装。

> 需要手动安装或重装依赖时，请在仓库根目录执行 `npm ci`，不要执行 `npm install`。

只启动前端演示站：

```bash
npm run dev          # 启动前端开发服务器并自动打开浏览器（默认 http://127.0.0.1:9527/）
npm run dist         # 构建生产产物并启动本地预览（默认 http://127.0.0.1:9528/）
```

前端 + 演示后端一起启动（保存截图需要后端，按需选一个）：

```bash
npm run php-dev      # 前端 + PHP 后端（开发模式）
npm run py-dev       # 前端 + Python 后端
npm run node-dev     # 前端 + Node.js 后端
npm run go-dev       # 前端 + Go 后端
npm run java-dev     # 前端 + Java 后端
npm run c#-dev       # 前端 + C# 后端
npm run rust-dev     # 前端 + Rust 后端
npm run aspx-dev     # 前端 + ASPX 后端（仅 Windows）
```

构建生产产物后预览，同时启动对应后端：

```bash
npm run php-dist     # 构建 + 预览 + PHP 后端
npm run py-dist      # 构建 + 预览 + Python 后端
npm run node-dist    # 构建 + 预览 + Node.js 后端
npm run go-dist      # 构建 + 预览 + Go 后端
npm run java-dist    # 构建 + 预览 + Java 后端
npm run c#-dist      # 构建 + 预览 + C# 后端
npm run rust-dist    # 构建 + 预览 + Rust 后端
npm run aspx-dist    # 构建 + 预览 + ASPX 后端（仅 Windows）
```

> `npm run shearphoto` 等价于 `npm run dev`；`npm run <后端>`（如 `npm run php`）只启动对应后端、不启动前端；`npm run stop` 可停止本项目所有服务。接口地址与字段见[后端接口文档](#后端接口文档)。

**3. 构建与部署**

`npm run build` 生成 `apps/shearphoto-vue/dist/`，核心 JS/CSS、运行时模块与示例图片均已打进产物，直接把 `dist/` 目录部署到站点根目录即可，不需要再复制 `shearphoto_common/static/`；截图接口由你的后端提供，通过 `uploadUrl` 指定。

### 方法二：npm 包（Vue 3 / Vite / Webpack 项目）

```bash
npm install shearphoto
```

详见 [Vue 3 用法](#vue-3-用法)。

### 方法三：静态文件（原生 HTML / 传统页面）

复制 `shearphoto_common/` 到站点可访问位置，引入 `shearphoto.js` 即可（内置样式会自动注入），详见[快速开始](#快速开始)。

> 包内附带 TypeScript 类型声明（`index.d.ts`），无需额外安装类型包。本地开发需要 Node.js >= 22.12，运行时没有 Node 依赖。

---

## 在线演示

全部示例已部署到 GitHub Pages；本地启动方式见[安装与运行](#安装与运行)。

| 分类 | 示例 | 说明 | 在线 | 本地地址 |
| --- | --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `shearphoto.js`（内置样式自动注入），无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) | 根目录静态页，需自行用静态服务器打开 |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入 `shearphoto.esm.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) | 根目录静态页，需自行用静态服务器打开 |
| Vue 3（浏览器 ESM） | `index-vue.html` | 页面内通过 importmap 引入本地 Vue 运行文件，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) | 根目录静态页，需自行用静态服务器打开 |
| 商品放大镜 | `magnifier.html` | 商品主图放大镜与实时预览，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/magnifier.html) | 根目录静态页，需自行用静态服务器打开 |
| Vue 3（单文件组件） | `apps/shearphoto-vue/src/views/index.vue` | 需 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/apps/shearphoto-vue/src/views/index.vue) | `http://127.0.0.1:9527/` |

> 在线演示只覆盖选图、旋转、特效等前端交互；保存截图需要本地演示接口，见[安装与运行](#安装与运行)。

---

## 快速开始

先选你的接入方式：

| 场景 | 推荐入口 |
| --- | --- |
| Vue 3 项目 | [Vue 3 用法](#vue-3-用法) |
| 原生 HTML / 传统页面 | 下面的 1～4 步（ESM 见第 5 步） |
| 只想先看效果 | 回到开头[安装与运行](#安装与运行) |

### 1. 引入资源

把整个 `shearphoto_common` 目录放到站点可访问的位置，下面以它位于站点根目录为例；核心会自动注入内置样式，无需再引入 CSS：

```html
<script src="shearphoto_common/core/shearphoto.js"></script>
```

### 2. 准备容器

```html
<div id="my-photo"></div>
```

### 3. 初始化

```html
<script>
  window.shearphoto.MINGGE(function () {
    var photo = new shearphoto;
    photo.init({
      container: "my-photo",
      //输出尺寸上限：必填
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop"
    });
  });
</script>
```

> `shearphoto.MINGGE(fn)` 等价于在 DOM 就绪后执行 `fn`。
> 特效、GIF、HEIC 解码器与 UA 设备判断模块均按需加载，无需首屏引入。
> 设备判断接口是同步接口，首次需要准确结果时先 `await loadUA()`。
> 若不需要等待 DOM 就绪，可省略 `MINGGE`，直接 `new shearphoto` 后调用 `init`。

插件加载完毕时会触发 `ready`，参数是实例本身；用参数回调或事件注册都可以：

```js
var photo = new shearphoto;
photo.on("ready", function (instance) {
  //instance === photo，插件已经初始化完成
});
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  ready: function (instance) {
    //也可以直接在 init 参数里写
  }
});
```

`pluginUrl` 指向运行时模块目录（默认 `"shearphoto-plugin"`，相对核心 JS 所在目录解析）；`uploadUrl` 在保存时必填，是截图接口地址（不自动拼接），不配置也能初始化和裁剪，但点击保存会提示。`run` / `load` 的图片地址和截图结果地址都原样使用。

### 4. 直接载入图片

```js
photo.run("photo/1.jpg");
```

### 5. 模块化 / ESM 引入

原生 `<script src>` 与 ESM 使用同一个核心，参数、回调和方法完全一致。

```html
<script type="module">
  import shearphoto from "./shearphoto_common/core/shearphoto.esm.js";

  shearphoto.MINGGE(function () {
    var photo = new shearphoto;
    photo.init({
      container: "my-photo",
      //输出尺寸上限：必填
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop"
    });
  });
</script>
```

ESM 入口同时提供命名导出：

```js
import shearphoto, { Camera, MyAjax, loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "./shearphoto_common/core/shearphoto.esm.js";
```

`shearphoto.esm.js` 与 `shearphoto.js` 功能完全一致，只是采用 ESM 导出；直接引入即可，不需要自行生成。

Vite / Webpack 中可以直接引用，或配置别名：

```js
import shearphoto from "@/shearphoto_common/core/shearphoto.esm.js";
```

注意：

- ESM 入口依赖 `window` 和 DOM，不支持 SSR；
- ESM 入口通过默认导出获取构造器，不依赖 `window.shearphoto`；
- 同一页面不要同时加载 `shearphoto.js` 和 `shearphoto.esm.js`，否则核心会重复执行；
- 完整示例见 [index-module.html](index-module.html)。

---

## Vue 3 用法

### 安装

```bash
npm install shearphoto
```

组件要求 Vue 3，peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`）；项目里已有满足范围的 Vue 3 就不用重复安装。当前演示项目使用 Vue 3.5.47。包内已包含核心 JS、效果引擎、样式、图片和 TypeScript 类型声明（`index.d.ts`），不需要另外下载或安装类型包。

对应的参数：

```js
const options = {
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  saveImgDimension: [250, 100, 50],
  //截图接口：保存时必填
  uploadUrl: "/api/crop"
};
```

### 注册插件

```js
import { createApp } from "vue";
import shearphotoplugin from "shearphoto";
import App from "./App.vue";

createApp(App).use(shearphotoplugin).mount("#app");
```

### 使用组件

```vue
<template>
  <shearphoto
    ref="spRef"
    :options="options"
    @complete="onComplete"
    @ready="onReady"
    @error="fail"
  />
</template>

<script setup>
import { ref } from "vue";

const spRef = ref(null);

const options = {
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/crop",
  proportional: [1, "35%", "35%"],
  preview: [150]
};

function onComplete(serverdata) {
  console.log(serverdata);
}

function onReady(instance) {
  console.log("shearphoto 实例：", instance);
}

function fail(error) {
  console.error("初始化失败：", error);
}
</script>
```

> `container` 由组件自动注入，**不要自己传**。

完整可运行示例见 [apps/shearphoto-vue/src/views/index.vue](apps/shearphoto-vue/src/views/index.vue)，包含全部参数注解、事件和 ref 方法调用。

### 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `complete` | `array`（`shearphotoresult[]`） | 截图完成，返回后端数据 |
| `ready` | `object`（`shearphotoinstance`） | 组件初始化完成 |
| `error` | `object`（`Error`） | 核心加载或初始化失败 |

> 载入失败、保存失败、截框变化、放大镜进入/离开和提交前处理也可以用实例事件订阅：`photo.on("fail" | "cropChange" | "loadImgEve" | "afterLoad" | "beforeSubmit" | "magnifierHoverIn" | "magnifierHoverOut", fn)`，需要时用 `photo.off(...)` 解绑。它们是实例事件，不是上面的组件事件，详见[事件钩子详解](#事件钩子详解)。

### 通过 ref 调用方法

```js
spRef.value.save();                  //保存截图
spRef.value.load("photo/3.jpg"); //按地址导入，地址原样加载
spRef.value.loadFile(file);           //外部 input 的 File 导入
spRef.value.importAlbum(list, { mode: "append" }); //运行时追加相册
spRef.value.zoom(1.2);                //放大 20%
spRef.value.applyEffect("美肤");      //调用截图特效
spRef.value.rotate("left");          //左转
spRef.value.rotate("right");         //右转
spRef.value.again();                 //重新选择
spRef.value.setProportional(3 / 4);  //修改比例
spRef.value.showTip("图片已保存", { duration: 3000 }); //插件顶部提示
spRef.value.hideTip();              //按原动画收起顶部提示
spRef.value.instance;                //原始 shearphoto 实例
```

### 注意事项

1. `options` 只在组件挂载时用于初始化，修改 `options` 不会自动重建实例；需要整体生效时请重新挂载组件（例如改变 `key`）。注意 `extraParams` 以对象引用传入，挂载后原地修改其中字段，会被内置保存按钮在下一次提交时读取；
2. 截图完成可用 `@complete` 事件；若在 `options` 中配置 `complete`，钩子会在内置完成界面前执行，返回 `false` 可跳过内置界面，详见 [`complete`](#complete)；
3. 包只发布 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，推荐用 `import`；入口执行时依赖浏览器 `window` 和 DOM，不支持在 Node 中直接加载，也不支持 CommonJS `require()`；
4. `vue` 不随包内置，项目需要提供 Vue 3；peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`），当前演示项目使用 3.5.47。npm 7+ 通常会自动安装 peer 依赖。

---

## 参数总览

原生通过 `photo.init(options)` 传入参数，Vue 通过组件的 `:options` 传入；未传的参数使用 `window.shearphoto.defaults` 中的默认值。同一个实例只能初始化一次；需要重新初始化时请先 `destroy()`，再 `new shearphoto`。

> 文中示例为突出当前参数，可能省略 `container`、`pluginUrl`、`uploadUrl`；实际调用时请按[快速开始](#快速开始)补齐：`container` 在 `init` 时必填，`uploadUrl` 在保存时必填（`localSave: true` 时不需要）。
>
> 文档约定：类型中的 `|` 表示任选其一；默认值列与 `window.shearphoto.defaults` 保持一致；标为「必填」的参数必须在 `init` 时提供；`false` 通常表示关闭对应功能，具体以该参数的说明为准。

### 基础与挂载

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `container` | `string \| HTMLElement` | **必填** | 挂载容器，可传元素 id 或 DOM 对象；详细请看[container](#container) |
| `pluginUrl` | `string` | `"shearphoto-plugin"` | 运行时模块目录（effects / gif / heic / ua / worker / lang）；相对核心 JS 所在目录解析，也可写根路径或 CDN 地址；详细请看[pluginUrl](#pluginurl) |
| `injectCss` | `boolean` | `true` | 是否自动注入内置样式；默认无需再引入 CSS，页面已自行引入样式时传 `false` |
| `lang` | `string` | `""` | 界面语言：可传语言代码 `zh` / `en` / `zh-TW` / `ja` / `ko` / `ru` / `de` / `fr`，或外挂语言包地址（相对路径如 `"./js/xx.mjs"` 按当前页面地址解析，`http(s)://...` 绝对地址原样加载）；`zh` 内置，其它语言代码按需加载对应语言包，加载失败 `init` 回退中文；空值表示中文。语言是全局的，多实例设置不同 `lang` 时后设置者生效；详细请看[多语言](#多语言)中的 [lang](#lang) |
| `ready` | `function \| false` | `false` | 初始化完成时触发 `(instance)`（`init` 返回前）；可在 `init` 中配置，也可用 `photo.on("ready", fn)` 订阅（需在 `init` 前注册）；详细请看[ready](#ready) |

### 上传与保存

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `uploadUrl` | `string` | 保存时必填 | 截图接口地址；插件不做自动拼接，不配置也能初始化，但点击保存会提示；`localSave: true` 时不需要；详细请看[接口约定](#api-contract) |
| `saveTimeout` | `number` | `90000` | 保存截图 Ajax 上传超时时间（毫秒），默认 `90000`（90 秒）；`0` 表示不超时；仅后端上传模式生效，`localSave: true` 时不使用 Ajax |
| `localSave` | `boolean` | `false` | 脱离后端：`true` 时截图不发送后端，直接生成本地 Blob 地址并触发 `complete`；详细请看[localSave](#localsave) |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的业务字段；默认 `false` 表示不附加，仅插件内置保存按钮自动使用；详细请看[extraParams](#extraparams) |
| `beforeSubmit` | `function \| false` | `false` | 提交后端前的钩子 `(postData, instance)`；修改 `postData` 即生效，返回 `false` 取消提交；详细请看[beforeSubmit](#beforesubmit) |
| `loadImgEve` | `function \| false` | `false` | 导入图片加载完成后触发 `(image, event)`，可读取图片尺寸或更新界面；也可用 `photo.on("loadImgEve", fn)` 订阅；详细请看[loadImgEve](#loadimgeve) |
| `complete` | `function \| false` | `false` | 保存成功后触发 `(serverdata)`，`serverdata` 为结果数组；在 `init` 中配置或赋值 `photo.complete` 并返回 `false` 可跳过内置完成界面；也可用 `photo.on("complete", fn)` 订阅；详细请看[complete](#complete) |
| `fail` | `function \| false` | `false` | 载入图片或保存截图失败时触发 `(error, instance)`，`error` 包含 `type`、`code`、`message`、`detail`；也可用 `photo.on("fail", fn)` 订阅；详细请看[fail](#fail) |

### 编辑区与截框

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `scopeWidth` | `number \| string` | `500` | PC 编辑区宽度；可写数字、百分比或 `"auto"`，百分比以挂载容器宽度为基准，`"auto"` 等同 `"100%"` |
| `scopeHeight` | `number \| string` | `500` | PC 编辑区高度（sh）。百分比或 `"auto"` 直接取当前截图区实际宽度的百分比（`"auto"` 等同 `"100%"`）；当 sh 与 `scopeWidth`（sw）都是固定数值时，按 `sh / sw` 的比例随当前截图区实际宽度换算；当 sh 为固定数值而 `scopeWidth`（sw）为百分比 / `"auto"` 时，高度直接取 sh 的参数值，不做上限限制 |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[宽高比, 截框初始宽, 截框初始高]`；宽/高可传 `"37%"` 表示截图区宽度的 37%，并随截图区宽度响应式变化；第一项为 `0` 表示自由比例，此时宽、高都生效；比例不为 `0` 时高度按宽度自动换算，第三项无效；详细请看[proportional](#proportional) |
| `min` | `number` | `50` | 截框允许的最小尺寸 |
| `max` | `number \| "auto"` | `"auto"` | 编辑工作图最大尺寸：数字表示最长边上限（不放大）；`"auto"` 表示在不超过截图区的前提下，等比放大或缩小到能取到的最大尺寸（小图会等比放大），并随视口 / 截图区变化自动调整 |
| `isStretchCrop` | `boolean` | `true` | 是否允许拖动 8 个手柄拉伸截框；`false` 时 8 个拉伸手柄消失，截框只能整体拖动；移动端由 `mobileIsStretchCrop` 决定；跨 PC / 移动端断点时手柄按当前生效值动态创建或删除 |
| `roundCrop` | `boolean` | `false` | 截框是否圆形显示；圆形时四角手柄会沿圆角/椭圆边缘调整位置（8 个拉伸手柄仍保留）；比例非 1:1 时显示为椭圆；只影响编辑界面，不影响 `previewRound` 的预览形状 |
| `cropHandleSize` | `number \| [number, number]` | `[8, 8]` | 8 个拉伸手柄的宽高（CSS 内容区像素，不含 1px 描边）；数字表示正方形，`[宽, 高]` 分别设置宽高；上/下中点横放，左/右中点自动竖放（宽高对调）；圆形截框下保持原宽高，圆角半径按含 1px 描边的外框短边一半计算（`min(宽, 高) / 2 + 1px`，正圆/胶囊形）；默认 `[8, 8]`；详细请看[cropHandleSize](#crophandlesize) |
| `traverse` | `boolean` | `true` | 拖动或拉伸截框时大图是否跟随移动 |
| `isExternalApiTip` | `boolean` | `false` | 外部接口操作时是否显示顶部 tip 提示；`false`（默认）时外部接口操作不显示 tip 提示，外部图片导入（`run` / `loadFile`）与 `autoLoadImg` 载入期间隐藏组件，载入截图区后再显示，内置界面操作与显式 `showTip()` / `hideTip()` 不受影响；详细请看[isExternalApiTip](#isexternalapitip) |
| `afterLoad` | `function \| false` | `false` | 图片载入并显示到截图区后触发 `(image, instance)`，可在此读取当前图片信息；返回 `false` 可中止本次加载；也可用 `photo.on("afterLoad", fn)` 订阅；详细请看[afterLoad](#afterload) |
| `cropChange` | `function \| false` | `false` | 拖动或拉伸截框、缩放或旋转图片、切换特效或恢复原图、修改比例或布局变化时触发 `(crop, image)`；也可用 `photo.on("cropChange", fn)` 订阅；详细请看[cropChange](#cropchange) |

### 预览与外观

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `preview` | `number \| string \| (number \| string \| [number \| string, number \| string])[] \| false` | `[150]` | 即时预览尺寸：数字为正方形，`[宽, 高]` 为矩形，`"10%"` 按挂载容器宽度计算（宽高都以容器宽度为基准，容器变化时重算）；非数组直接写数字或百分比时视为一张正方形预览；`false` 关闭；详细请看[preview](#preview) |
| `mode` | `"crop" \| "magnifier"` | `"crop"` | 工作模式：`"crop"`（默认）正常裁剪；`"magnifier"` 为商品主图放大镜模式，鼠标移入或单指触摸图片自动显示截框，无需按键，截框中心实时跟随并限制在图片范围内，移出/抬手隐藏；保存功能禁用；详细请看[mode](#mode) |
| `cursor` | `{ crop?: string, magnifier?: string }` | `{ crop: "move", magnifier: "" }` | 各模式主图与截框区域默认鼠标光标；值支持 CSS `cursor` 字符串，如 `"default"`、`"pointer"`、`"zoom-in"`、`"grab"`；空字符串表示不设置光标，使用页面/浏览器默认光标；省略或非字符串使用该模式默认值；详细请看[cursor](#cursor) |
| `magnifierHoverIn` | `function \| false` | `false` | 放大镜模式下进入图片实际可见区域时触发 `(event, instance)`，可用于显示外部预览或自定义 UI；也可用 `photo.on("magnifierHoverIn", fn)` 订阅；详细请看[magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout) |
| `magnifierHoverOut` | `function \| false` | `false` | 放大镜模式下离开图片实际可见区域时触发 `(event, instance)`，可用于隐藏外部预览或自定义 UI；也可用 `photo.on("magnifierHoverOut", fn)` 订阅；详细请看[magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout) |
| `previewSource` | `"preview" \| "original"` | `"preview"` | 右侧预览区图片使用预览图还是原图：`"preview"`（默认）使用当前编辑预览图；`"original"` 优先使用原图，有生效特效时仍显示特效图；详细请看[previewSource](#previewsource) |
| `previewRound` | `boolean` | `false` | 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；保存后的截图完成界面同步圆形显示；详细请看[preview](#preview) |
| `maskBgColor` | `string \| false` | `"#000"` | 遮罩背景颜色，支持 CSS 颜色（如 `#000`、`rgba(0, 0, 0, 0.7)`、命名色）；`false`、空字符串或 `"transparent"` 表示关闭遮罩并清除阴影 CSS；详细请看[maskBgColor / maskBgOpacity](#maskbgcolor-maskbgopacity) |
| `maskBgOpacity` | `number` | `0.7` | 遮罩透明度，范围 `0~1`，与颜色自带透明度相乘；设为 `0` 时不显示遮罩并清除阴影 CSS；详细请看[maskBgColor / maskBgOpacity](#maskbgcolor-maskbgopacity) |
| `cropBgColor` | `string \| false` | `""` | 截框内背景颜色；默认空字符串表示无颜色；支持带透明度的 CSS 颜色，如 `"rgba(255, 0, 0, 0.35)"`、`"#ff000080"`；`false` 或 `"transparent"` 表示无颜色；详细请看[cropBgColor](#cropbgcolor) |
| `bgStyle` | `string \| boolean` | `true` | 选图区与截图区的背景样式；`true` 使用默认棋盘格，`false` 或 `"none"` 清空背景，字符串按 CSS `background` 写法设置颜色、图片或渐变；详细请看[bgStyle](#bgstyle) |
| `cropBorder` | `number \| false` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细，`false` 关闭边框；详细请看[cropBorder](#cropborder) |
| `cropBorderStyle` | `string` | `"solid"` | 静态边框样式；`cropBorder > 0` 时生效，支持 CSS `border-style` 值，如 `"solid"`、`"dashed"`、`"dotted"`；详细请看[cropBorderStyle](#cropborderstyle) |
| `cropBorderColor` | `string` | `"#FFF"` | 静态边框颜色；`cropBorder > 0` 时生效，默认白色，支持 CSS 颜色及透明度，如 `"#FFF"`、`"rgba(255, 0, 0, 0.8)"`；详细请看[cropBorderColor](#cropbordercolor) |

### 选图入口与工具栏

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | 选择图片入口：`false` 隐藏；字符串表示显示入口并修改按钮文案；对象可同时设置 `show`（显隐）和 `text`（文案）；详细请看[选图与拍照](#selectimage-与-camera) |
| `camera` | `boolean \| string \| { show, text }` | `true` | 拍摄照片入口：`false` 隐藏；字符串表示显示入口并修改按钮文案；对象可同时设置 `show` 和 `text`；HTTP 或浏览器不支持 `getUserMedia` 时自动隐藏；详细请看[摄像头拍照](#摄像头拍照) |
| `album` | `array \| { list, text, title, show } \| false` | `false` | 相册数据，格式 `[{ src, url }]`；也可用 `{ list, text, title, show }` 同时配置数据、按钮文案、弹窗标题和显隐；默认关闭；详细请看[album](#album) |
| `hideSaveAndAgain` | `boolean` | `false` | 初始化时移除底部工具栏的“重新选择”“保存截图”按钮节点（含外层容器），适合由外部界面接管保存 / 重选 |
| `hideRotateAndZoom` | `boolean` | `false` | 初始化时移除底部工具栏的左右旋转按钮和整组缩放条（含两侧放大镜），适合由外部界面接管旋转 / 缩放 |

### 导入与格式限制

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `imageTypes` | `string[] \| string \| false` | 全部已支持类型 | 允许导入的类型；`false` 表示不启用自定义扩展名白名单，但仍校验图片类型；详细请看[imageTypes](#imagetypes) |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | 从 `imageTypes` 中排除的类型，如 `["gif"]`；排除后内置选图、`loadFile`、`run` 都不允许该类型；详细请看[excludeImageTypes](#excludeimagetypes) |
| `selectImgSize` | `number` | `50` | 选择图片大小上限（MB） |
| `loadImgZip` | `[number, number] \| false` | `[1200, 0.9]` | 载入大图前压缩：`[最大边, 质量]`；`false` 表示不压缩；只有实际发生缩放 / 重编码的图片才使用 `blob:` 预览，未压缩时保留原始地址显示；详细请看[loadImgZip](#loadimgzip) |
| `autoLoadImg` | `string` | `""` | 初始化后自动加载的图片地址（如 `"./xxx.jpg"`）；空字符串关闭；受 `isExternalApiTip` 管制，静默时载入截图区后才显示、失败回初始界面；详细请看[autoLoadImg](#autoloadimg) |

### 输出与特效

> 上传方式固定使用 HTML5：图片在浏览器本地压缩、截图后直接提交。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `saveImgDimension` | `number[] \| number \| string` | 裁剪必填；放大镜 `[0]` | 输出尺寸上限；`0` 表示不限制；数组长度决定输出张数；裁剪模式必填，`mode: "magnifier"` 可省略；详细请看[saveImgDimension](#saveimgdimension) |
| `saveImgQuality` | `number` | `0.95` | 输出截图质量，取值 `0 ~ 1`；仅 JPEG / WebP 生效，PNG 无损忽略；详见[输出格式与透明通道](#output-alpha) |
| `saveImgType` | `"auto" \| "jpg" \| "jpeg" \| "png" \| object` | `"auto"` | 保存输出格式：`"auto"` 跟随源格式；`"jpg"` / `"png"` 全部强制；也可传对象按源格式映射，如 `{ gif: "jpg", png: "jpg", "*": "auto" }`，源格式键可用扩展名或 MIME（不区分大小写），`"*"` 表示未列出的其它格式且可写 `"auto"` 表示跟随系统，精确匹配优先。值只认 jpg / png / auto（`jpeg` 等同 `jpg`），其它值忽略；PNG / APNG 透明通道保留，转 JPG 时透明区域铺白；GIF 被强制为静态格式时不走 GIF 模块，取第一帧 |
| `baseTier` | `"output" \| "native"` | `"output"` | 最大档基准：`"output"` 以最大实际输出档为基准，其余档从它缩放；`"native"` 以原图裁剪区原生尺寸为基准，其余档从原生最大档缩放。默认 `"output"`，兼顾清晰度和性能；详细请看[baseTier](#basetier) |
| `effectCropOrder` | `"crop-first" \| "effect-first"` | `"crop-first"` | 保存静态图时特效与基准档裁剪的先后顺序：`"crop-first"`（默认）先按 `baseTier` 裁出基准档，再加特效；`"effect-first"` 先对整张原图加特效，再裁基准档；其他档统一从基准档缩放；详细请看[effectCropOrder](#effectcroporder) |
| `isEffects` | `boolean` | `true` | 是否启用截图左侧特效栏（PC）；`false` 时直接移除特效栏，不占布局宽度，仍可通过外部 API 调用特效；移动端开关见 `mobileIsEffects` |
| `effectsWidth` | `number \| string` | `"auto"` | 特效栏宽度；默认 `"auto"`：不写固定宽度，由特效名内容自动撑开（不是 100%）；数字为像素，百分比以挂载容器宽度为基准；宽度上限为挂载容器宽度的 20%，过窄时标题和特效名自动省略，不会溢出到截图区 |

### 移动端

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | :---: | --- |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局；详细请看[移动端适配](#移动端适配) |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的视口宽度阈值（像素）；详细请看[移动端适配](#移动端适配) |
| `forceDevice` | `"auto" \| "mobile" \| "pc"` | `"auto"` | 强制设备：`"auto"` 按视口宽度自动判断；`"mobile"` 强制手机端布局；`"pc"` 强制 PC 布局；强制值优先于 `mobile: false`，视口变化不再切换布局 |
| `mobileScopeWidth` | `number \| string` | `"100%"` | 移动端编辑区宽度；与 `scopeWidth` 完全同一套逻辑，默认铺满容器，只影响移动端；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景；详细请看[移动端适配](#移动端适配) |
| `mobileScopeHeight` | `number \| string` | `"100%"` | 移动端编辑区高度；与 `scopeHeight` 同一套逻辑：百分比或 `"auto"` 取当前截图区实际宽度的百分比，sh 与 `mobileScopeWidth` 都是固定数值时按 `sh / sw` 比例换算，sh 为固定数值而 sw 为百分比 / `"auto"` 时直接取 sh 参数值且不做上限限制；默认 `100%` 即与截图区同宽的正方形；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景；只影响移动端；详细请看[移动端适配](#移动端适配) |
| `mobilePreview` | `"auto" \| true \| false \| number \| string \| (number \| string \| [number \| string, number \| string])[]` | `false` | 移动端专用预览配置：默认 `false` 关闭移动端预览（PC 不受影响）；设为 `"auto"` 或 `true` 跟随全局 `preview`；也可直接写数字、百分比、`[宽, 高]` 或数组，规则与 `preview` 完全一致；详细请看[移动端适配](#移动端适配) |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | 移动端预览是否圆形显示；默认 `"auto"` 跟随全局 `previewRound`，显式 `true` / `false` 时移动端优先 |
| `mobileIsEffects` | `boolean \| "auto"` | `"auto"` | 移动端是否启用截图左侧特效栏；默认 `"auto"` 跟随全局 `isEffects`，显式 `true` / `false` 时移动端优先；`false` 时不显示特效栏、不占布局宽度，仍可通过外部 API 调用特效 |
| `mobileIsStretchCrop` | `boolean \| "auto"` | `false` | 移动端是否允许拉伸截框；默认 `false`：8 个拉伸手柄消失，截框只能整体拖动；显式 `true` 显示手柄；`"auto"` 跟随全局 `isStretchCrop`；不影响双指缩放（双指缩放由 `mobilePinch` 控制）；跨断点切换时按当前生效值动态创建或删除手柄 |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | 移动端截框是否圆形显示；默认 `"auto"` 跟随全局 `roundCrop`，显式 `true` / `false` 时移动端优先 |
| `mobilePinch` | `boolean` | `true` | 移动端是否启用双指缩放截框；`false` 时双指手势不再缩放；详细请看[移动端适配](#移动端适配) |
| `isTouch` | `boolean` | `true` | 是否启用触摸操作；默认 `true`，设为 `false` 后禁用所有触摸/手势操作，鼠标操作不受影响；与静态接口 `window.shearphoto.isTouch()` 无关 |

> `scopeWidth` / `scopeHeight` 只作用于 PC，`mobileScopeWidth` / `mobileScopeHeight` 只作用于移动端。四个参数都可写数字、百分比或 `"auto"`。**宽度（sw）**的百分比与 `"auto"` 以挂载容器宽度（不是视口宽度）为基准，`"auto"` 等同 `"100%"`；**高度（sh）**按三条规则解析：sh 为百分比或 `"auto"` 时直接取当前截图区实际宽度的百分比；sh 与 sw 都是固定数值时按 `sh / sw` 的比例随当前截图区宽度换算；sh 为固定数值而 sw 为百分比 / `"auto"` 时高度直接取 sh 的参数值，不做上限限制。
>
> 窗口尺寸变化时会自动重算布局并即时切换 PC / 移动端，已载入的图片、旋转和特效都会保留。
>
> 手机是响应式视口，`mobileScopeWidth` / `mobileScopeHeight` 建议直接使用默认值 `"100%"` 或百分比，避免固定像素在不同屏幕宽度下比例失调；固定像素只适合明确需要固定尺寸的场景。
>
> `max` 默认 `"auto"`：编辑工作图在不超过截图区的前提下取最大尺寸（小图会等比放大），并在窗口 / 容器尺寸变化时自动重算；设为数字时按最长边限制，且不会放大。

---

## 多语言

核心内置简体中文 `zh`，并提供以下按需加载的语言包：`zh-TW`（繁体中文）、`en`（英语）、`ja`（日语）、`ko`（韩语）、`ru`（俄语）、`de`（德语）、`fr`（法语）。npm 包和原生部署都已包含这些语言包，无需手动复制或引入。

### `lang`

通过 `init({ lang })` 设置界面语言，默认 `""`（简体中文）。`lang` 支持三种写法：

| 写法 | 示例 | 解析与加载 |
| --- | --- | --- |
| 语言代码 | `"en"`、`"zh-TW"` | `zh` 内置；其它代码已注册时直接使用，未注册时按需加载 `pluginUrl` 下的 `lang/<code>.mjs`（`pluginUrl` 默认相对核心 JS 所在目录解析） |
| 相对路径 | `"./shearphoto_common/core/shearphoto-plugin/lang/en.mjs"` | 以当前页面地址（`window.location.href`）为基准解析，与核心 JS、`pluginUrl` 所在目录无关，也不受页面 `<base>` 标签影响 |
| 绝对地址 | `"https://cdn.example.com/lang/en.mjs"` | 按地址原样加载，支持 `http://` 和 `https://` |

```html
<script src="shearphoto_common/core/shearphoto.js"></script>
<script>
  var sp = new shearphoto();
  sp.init({
    container: "my-photo",
    saveImgDimension: [250, 100, 50],
    lang: "en" // 按需加载 en 语言包；不写 lang 则不请求语言包
  });
</script>
```

`init` 里的非中文语言包会等插件初始化完成（`ready`）后再加载；没有设置 `lang` 时不请求任何语言包。语言包加载失败时，`init` 会回退到简体中文；也可以调用 `shearphoto.loadLang(code)` 预加载语言包（加载失败会 reject）。

### 外挂语言包

外挂语言包是一个 ES Module（`.mjs`）文件。字典是扁平的 `{ "key": "文案" }` 对象，key 与内置 `LANG.zh` 保持一致，值必须是字符串；缺失的 key 会自动回退到 `zh`，`{effect}` 等占位符需要原样保留。文件模板如下：

```js
// xx.mjs：语言代码为 xx 的外挂语言包
const dict = {
  "ui.save": "Custom save",
  "ui.camera": "Camera",
  "effect.applied": "{effect} is already applied",
  "effect.applying": "Applying {effect}…"
};

// 写入页面登记表，供核心识别语言代码
window.shearphotos = window.shearphotos || {};
window.shearphotos.langPacks = window.shearphotos.langPacks || {};
window.shearphotos.langPacks["xx"] = dict;

// 核心已加载时立即注册
if (window.shearphoto && window.shearphoto.addLang) {
  window.shearphoto.addLang("xx", dict);
}

// 需要手动 import 时可直接拿到字典
export default dict;
```

通过 `lang` 或 `loadLang` 按 URL 加载时，模块执行后必须完成上面的自注册；只有“手动 import 后调用 `addLang`”的方式可以只导出字典对象。语言代码只允许字母、数字、下划线和短横线（如 `xx`、`pt-BR`）；模块文件名与语言代码一致时（如 `en.mjs` 对应 `en`），核心可直接识别。重复加载同一语言包是幂等的（同 key 覆盖）；`javascript:`、`vbscript:`、`data:` 地址会被拒绝。实例 `setLang(...)` 和 `shearphoto.loadLang(...)` 加载失败时会 reject。

### 自定义语言

如果不单独建语言包文件，也可以直接注册字典（内容格式与上面的 `dict` 相同，缺键会自动回退到 `zh`）：

```js
shearphoto.addLang("xx", { "ui.save": "Custom save" });
shearphoto.setLang("xx");
shearphoto.langs(); // 已注册语言，至少包含 "zh"
```

### 切换语言

- 全局切换：`shearphoto.setLang(code)`，返回 `true` / `false`；
- 只切换当前实例：`sp.setLang(code)`，支持语言代码或外挂语言包地址，返回 Promise，语言包按需加载，加载完成后只刷新该实例；加载失败 reject；
- 只刷新指定范围：`shearphoto.setLang(code, scope)`，`scope` 可传实例或 DOM，不改变全局语言。

```js
sp.setLang("ja").then(function () {
  // 切换成功
});
```

`setLang` 只重刷带 `data-shearphoto-lang` 的文案节点、`title` / `aria-label` 与特效面板文字，不重建 DOM。取词顺序：`t(key, { lang })` 指定 → 当前语言 → `zh` → 返回 key 本身。语言是全局的，多实例设置不同语言时以最后设置的为准。

### 手动注册语言包

常规用法直接通过 `lang` 传语言代码或语言包地址即可，不需要手动引入。只有在打包器中提前静态引入、需要在初始化前同步生效，或字典文件只导出字典、不自行注册时，才需要手动导入并注册：

```js
import { shearphoto, addLang } from "shearphoto";
// 仓库 / 原生 ESM 示例可直接按路径引入
import en from "./shearphoto_common/core/shearphoto-plugin/lang/en.mjs";

addLang("en", en);

const sp = new shearphoto();
sp.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  lang: "en"
});
```

---

## 参数详解

> 参数总览已列出全部参数和默认值；下面按功能分类只展开需要额外说明的部分，其余按总览表使用即可。事件钩子（`ready`、`loadImgEve`、`afterLoad`、`cropChange`、`magnifierHoverIn`、`magnifierHoverOut`、`beforeSubmit`、`complete`、`fail`）的详细说明统一放在[事件钩子详解](#事件钩子详解)。

### 基础与挂载

#### `container`

可传 id 字符串，也可直接传 DOM：

```js
photo.init({ container: "my-photo", saveImgDimension: [250, 100, 50] });
photo.init({ container: document.getElementById("my-photo"), saveImgDimension: [250, 100, 50] });
```

插件不会给容器设置居中、浮动或外边距，也不会修改容器已有的行内样式和类名；插件内容默认从容器左侧开始。需要居中时，请由你的容器负责，例如：

```html
<div style="display:flex; justify-content:center;">
  <div id="my-photo"></div>
</div>
```

#### `pluginUrl`

用于指定**运行时模块目录**（effects、gif、heic、ua、worker 与 `lang/`），默认 `"shearphoto-plugin"`；与后端接口 `uploadUrl` 相互独立。

- 相对路径固定以 `shearphoto.js` 所在目录为参照解析（默认解析到核心同级 `shearphoto-plugin/`）；也支持根路径（`/static/core/shearphoto-plugin`）和 CDN 地址；
- `run` / `load` 的图片地址和相册的 `src` / `url` 都原样使用，不与 `pluginUrl` 拼接。

```js
photo.init({
  container: "my-photo",
  pluginUrl: "/static/core/shearphoto-plugin",
  saveImgDimension: [250, 100, 50]
});
```

### 上传与保存

<a id="api-contract"></a>

#### `uploadUrl` 与接口约定

`uploadUrl` 是你的上传接口地址。插件只负责前端裁剪和提交，不限定后端语言，只要按下面的约定接收请求即可。`uploadUrl` 在保存截图时必填：不配置也能初始化、选图和裁剪，但点击保存会提示；设置 `localSave: true` 时不需要后端，也不要求 `uploadUrl`。

对接只需 3 步：

| 步骤 | 你要做的事 |
| --- | --- |
| 1 | 后端提供一个接收 `POST multipart/form-data` 的接口 |
| 2 | 按下方字段表读取图片和参数，保存后返回 JSON 数组 |
| 3 | 把接口地址填入 `uploadUrl`，前端即可保存截图 |

> 不需要后端时，设置 `localSave: true` 跳过以上 3 步；截图直接本地生成，`complete` 仍会收到同样结构的模拟数据。

##### 请求

- 方法：`POST`
- 类型：`multipart/form-data`
- 地址：`uploadUrl` 配置的完整路径

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `upImg` | Blob | 只有 1 张输出时使用；裁剪后的图片文件 |
| `upImg[]` | Blob[] | 多张输出时使用；按 `saveImgDimension` 顺序重复提交，数组几项就提交几张，不限制数量 |
| `extraParams` 中的字段 | 任意 | 原样附加提交 |

演示后端还兼容 `upImg1`、`upImg2`…`upImgN` 这种编号字段；空槽位、0 字节文件和重复编号字段的处理各后端略有差异，细节见[后端接口文档](#后端接口文档)里对应后端的手册。

##### 成功响应

返回 HTTP 200，响应体是一个 JSON 数组，每项对应一张输出图（项数与 `saveImgDimension` 一致，不限制数量，顺序也一致）：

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

内置完成界面直接使用后端返回的 `ImgUrl`，不拼接任何前缀；因此后端必须返回浏览器能直接访问的完整地址（根路径或完整 URL）。传给 `complete` 回调 / 事件的 `serverdata` 保持后端原样，不会被改写。

```js
ImgUrl = "/static/file/shearphoto_file/a.jpg"
//内置完成界面最终地址：/static/file/shearphoto_file/a.jpg
```

内置完成界面的排版规则：

- 所有输出共用同一个缩放系数，从左上角开始按行左对齐排列，`750 / 250 / 100` 这类大小差异始终按比例保留；比可用区小的图片按原尺寸显示，不放大。
- 成功卡片位于实际结果图片区域外的右上侧（紧邻图片区下方，右侧与图片列表右缘对齐，不遮挡图片，也不沉到完成大面板底部）；图片区仍按卡片高度预留空间，容器过小时卡片会收回完成层内显示。
- 图片多、尺寸大时先缩到可读下限（0.25 倍）；仍放不下时图片区纵向滚动，滚动条为黑色、常驻可见。输出图片本身不会被裁剪、缩放或重新压缩。
- 完成层高度小于 320 时卡片切换为紧凑样式；`ImgWidth / ImgHeight` 缺失时等图片加载完再排一次。
- 桌面端与移动端共用同一套完成界面排版：移动端按 `mobileScopeWidth / mobileScopeHeight` 取初始尺寸，视口跨断点时按当前模式重新取尺寸并重排。

##### 失败响应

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

需要定位具体原因时，监听 [`fail`](#fail) 的 `detail`（网络错误码、HTTP 状态码或后端原始响应）。

#### `localSave`

默认 `false`。设为 `true` 后完全不走后端：截图生成后直接生成本地 Blob 地址，不发送 `uploadUrl`，也不需要配置 `uploadUrl`；即使同时配置了 `uploadUrl`，也以 `localSave: true` 优先。

```js
localSave: true
```

- `beforeSubmit` 照常触发，可修改 `postData.upImg`，返回 `false` 取消保存；
- `complete` 照常触发，参数是模拟后端返回的数组：`[{ ImgUrl, ImgName, ImgWidth, ImgHeight }]`，其中 `ImgUrl` 是本地 `blob:` 地址；
- 内置完成界面照常显示本地图片，`complete` 事件也会触发；
- 本地结果 URL 会在再次保存、重新选图、`again()` 或 `destroy()` 时释放；需要长期保存时请及时下载或转存到自己的存储。

#### `extraParams`

默认 `false`，表示不附加任何业务字段。需要时传对象：

```js
extraParams: {
  userId: 1,
  token: "abc"
}
```

`extraParams` 只用于插件内置的保存按钮；如果你用自己的按钮调用 [SendServer / save](#method-sendserver)，请通过 `postData` 传入业务字段。

### 编辑区与截框

#### `proportional`

格式：`[宽高比, 截框初始宽, 截框初始高]`

> 第一项不为 `0` 时，高度按宽度自动换算，第三项“截框初始高”无效；只有第一项为 `0` 时，第三项高度才生效。

宽、高填数字时是固定像素，保持原有逻辑；填百分比字符串时以**截图区宽度**为基准，并随截图区宽度响应式变化（PC 跟随 `scopeWidth`，移动端跟随 `mobileScopeWidth` 决定的实际截图区宽度）。高度百分比同样以截图区宽度为基准，不是截图区高度。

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

#### `cropHandleSize`

设置 8 个拉伸点（四角 + 四边中点）的宽高，默认 `[8, 8]`。数字表示宽高相同的正方形，也可以传 `[宽, 高]` 分别设置；上/下中点按 `[宽, 高]` 横放，左/右中点自动竖放（宽高对调）；只设置手柄本身的宽高，不改变描边、颜色和移动端额外触摸热区。圆形截框（`roundCrop` 或移动端 `mobileRoundCrop` 生效）下，8 个手柄保持原有 `[宽, 高]` 尺寸，圆角半径按含 1px 描边的外框短边一半计算（`min(宽, 高) / 2 + 1px`），形成两端圆角胶囊形；宽高相等时为正圆，非圆形截框保持直角矩形。

```js
cropHandleSize: 8          // 默认：8×8
cropHandleSize: [10, 6]    // 四角及上/下中点宽 10px、高 6px；左/右中点竖放为宽 6px、高 10px；圆形截框下仍保持原宽高，圆角取 `min(宽, 高) / 2 + 1px`（含描边）形成胶囊形/正圆
```

#### `mode`

工作模式，默认 `"crop"`：

- `"crop"`：正常裁剪模式。
- `"magnifier"`：商品主图放大镜模式。

`mode` 是 `init` 顶层参数，只影响主图区域的截框交互和保存；右侧 `preview`、外部 `sp.preview()` 和 `cropChange` 钩子仍正常工作。放大镜模式下主图与截框区域默认不设置光标，需要时可通过 `cursor.magnifier` 自定义。

`mode: "magnifier"` 时的交互规则：

- 鼠标移入图片显示区域后自动显示截框，不需要点击或按住鼠标键。
- 鼠标在图片区域内移动时，截框中心实时跟随鼠标位置；靠近图片边缘时截框自动夹紧在图片范围内。
- 鼠标移出图片区域后截框自动隐藏；移动端同样支持单指触摸：按下显示截框，拖动跟随手指，抬起或触摸取消时隐藏，双指手势不驱动截框。
- 进入/离开图片实际可见区域时分别触发 `magnifierHoverIn` / `magnifierHoverOut`，可按需监听用于显示/隐藏外部预览或 UI，详见[magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout)。
- 截框位置变化时触发 `cropChange`，并按当前截框刷新 `preview` / `sp.preview()`。
- 保存功能禁用：点击保存按钮以及调用 `SendServer()` / `save()` 都不会执行保存、上传或生成截图；需要隐藏保存和重新选择按钮时可同时设置 `hideSaveAndAgain: true`。
- 截框尺寸和外观继续由 `proportional`、`cropBgColor`、`cropBorder` / `cropBorderStyle` / `cropBorderColor`、`roundCrop`、`cropHandleSize` 等参数控制；例如 `cropBgColor: "rgba(255, 255, 255, 0.4)"` 可设置半透明白色镜框，`maskBgOpacity: 0` 可去掉框外阴影。

```js
mode: "crop"       // 默认：正常裁剪
mode: "magnifier"  // 商品主图放大镜模式

photo.init({
  mode: "magnifier",
  proportional: [1, "35%", "35%"],          // 截框大小
  cropBgColor: "rgba(255, 255, 255, 0.4)",  // 可选：截框半透明白底
  maskBgColor: "#000",
  maskBgOpacity: 0.7,
  preview: [240]                            // 可选：右侧实时放大预览
});
```

#### `cursor`

设置各工作模式主图与截框区域的默认鼠标光标，默认：

```js
cursor: {
  crop: "move", // 默认：裁剪模式
  magnifier: "" // 默认：放大镜模式不设置光标
}
```

值支持任意 CSS `cursor` 字符串，如 `"default"`、`"pointer"`、`"zoom-in"`、`"grab"` 等；空字符串表示不设置光标，交给页面/浏览器默认样式；只写其中一个模式时，另一个模式保持默认值；非字符串或非对象配置回退到对应默认值。拉伸手柄拖动过程中会临时显示对应方向的拉伸光标，结束后恢复当前模式的默认光标；拖动整个截框时保持当前模式的默认光标。

```js
cursor: { magnifier: "zoom-in" } // 放大镜模式改为缩放光标，裁剪模式仍为 move
```

#### `isExternalApiTip`

控制**外部接口调用**是否在编辑区顶部显示操作 tip，默认 `false`，即外部接口静默执行、不显示提示。

- `false`（默认）：调用 `run` / `loadFile` / `ApplyEffect` / `Rotate` / `Zoom` / `SetProportional` / `SendServer` / `again` 等外部接口时，不显示加载中、成功、失败等操作提示；其中外部图片导入（`run` / `loadFile`）及 `autoLoadImg` 在载入期间隐藏组件，图片真正进入截图区后再显示，避免可见的导入过渡；加载成功进入编辑界面时只收起仍在显示的内部加载/等待提示；错误仍会触发 `fail` 事件并返回给回调，业务流程不受影响；
- `true`：外部接口调用沿用界面操作的提示流程，按需显示加载中、成功、失败等提示；外部图片导入和 `autoLoadImg` 保持正常可见界面流程；
- 内置界面操作（初始选图提示、选择图片、相册、拍照、特效栏点击、工具栏旋转 / 缩放 / 重新选择 / 保存、完成界面按钮）始终正常显示提示，不受该参数影响；显式调用 `showTip()` / `hideTip()` 也不受影响。

```js
isExternalApiTip: false // 默认：外部接口静默执行，界面操作提示照常
isExternalApiTip: true  // 外部接口操作也显示顶部 tip 提示
```

### 预览与外观

#### `preview`

```js
preview: [150]                              // 1 张 150×150
preview: 150                                // 1 张 150×150，非数组写法
preview: "10%"                              // 1 张，宽高都是挂载容器宽度的 10%，非数组写法
preview: [[150, 200]]                       // 1 张 150×200
preview: [[150, 200], [160, 210]]           // 2 张
preview: [["10%", "12%"], ["12%", "15%"]]   // 2 张，宽高都按挂载容器宽度计算
preview: ["10%"]                            // 1 张，宽高都是挂载容器宽度的 10%，数组写法
preview: false                              // 关闭预览
previewRound: true                          // 圆形预览（比例 1:1 时为正圆）
```

数字表示正方形；需要长方形时用 `[宽, 高]`。数组表示多张预览，非数组只写一个数字或百分比时等同于一张正方形预览。百分比宽高都以挂载容器宽度为基准（不是按视口宽度、也不是按容器高度），容器宽度变化时会自动重算。

预览先在一列里从上到下排列，格子间距 10px；一列超过截图区高度时，多出的预览换到右侧新的一列继续从上到下，左右列间距同样 10px。PC 与移动端规则一致，移动端预览同样位于编辑区右侧。

预览数量过多、横向放不下时会自动等比缩小格子，避免挤占编辑区。

预览始终完整显示截框内的图片范围；预览框与截框比例不同时按比例缩放并居中，多余区域留背景。

作为商品图放大镜使用时，把 `preview` 设为较大的尺寸（如 `[240]`），拖动图片或调用 `Zoom` 时预览会实时显示放大后的细节；不需要保存能力时，再配合 `hideSaveAndAgain: true` 隐藏「重新选择 / 保存截图」，即可作为纯展示组件使用。

#### `previewSource`

控制右侧预览区图片使用预览图还是原图，默认 `"preview"`：

- `"preview"`：使用当前编辑预览图（开启 `loadImgZip` 时为压缩后的预览图）。
- `"original"`：优先使用原图显示右侧预览；有生效中的特效时仍显示特效图，避免右侧预览与截框画面不一致。

右侧预览只复用已有的图片地址/原图指针，不复制图片；关闭右侧预览（`preview: false`，或移动端未开启 `mobilePreview`）时不执行预览来源逻辑。

```js
previewSource: "preview"   // 默认：使用当前编辑预览图
previewSource: "original"  // 右侧预览优先使用原图
```

#### `maskBgColor` / `maskBgOpacity`

遮罩是截框外侧的阴影，颜色与透明度合并后写入截框的阴影样式。

- `maskBgColor`：遮罩背景颜色，默认 `"#000"`，支持 `#hex`、`rgb()`、`rgba()`、百分比通道和命名色；颜色自身带透明度时，会与 `maskBgOpacity` 相乘。`false`、`""` 或 `"transparent"` 表示关闭遮罩并清除阴影 CSS。
- `maskBgOpacity`：遮罩透明度，默认 `0.7`，范围 `0~1`，超出范围会夹紧到 `0~1`，非数字回退默认值；设为 `0` 时不显示遮罩并清除阴影 CSS。

```js
maskBgColor: "#000",                     // 默认黑色遮罩
maskBgOpacity: 0.7,                      // 默认透明度
maskBgColor: "rgba(0, 0, 0, 0.4)",       // 颜色自身透明度再乘 maskBgOpacity
maskBgColor: "rgba(255, 255, 255, 0.4)",
maskBgOpacity: 0.5,
maskBgColor: false,                      // 关闭遮罩并清除阴影 CSS
maskBgColor: "transparent",              // 同上
maskBgOpacity: 0                         // 同样关闭遮罩并清除阴影 CSS
```

#### `cropBgColor`

设置截框内背景颜色，默认 `""` 无颜色。支持带透明度的 CSS 颜色（`rgba()`、`#RRGGBBAA` 等）；`false` 或 `"transparent"` 表示关闭。重新选择图片、清理或退出编辑状态时会自动清掉背景色。

```js
cropBgColor: ""                          // 默认：无颜色
cropBgColor: "rgba(255, 0, 0, 0.35)"     // 半透明红色
cropBgColor: "#ff000080"                 // 8 位十六进制带透明度
cropBgColor: false                       // 关闭
```

#### `bgStyle`

设置选图区与截图区的背景，默认 `true` 使用内置棋盘格。

- `true`：使用内置棋盘格背景。
- `false` 或 `"none"`：清空背景。
- CSS 字符串：直接作为 `background` 值，写法与 CSS 一致，例如纯色 `"#0e9bd1"`、图片 `'url("./pattern.png")'`、平铺 `'url("./pattern.png") repeat'`、渐变 `"linear-gradient(...)"`。

```js
bgStyle: true                               //默认：内置棋盘格
bgStyle: false                              //清空背景
bgStyle: "#0e9bd1"                          //纯色
bgStyle: 'url("./pattern.png") repeat'      //CSS background 简写
```

#### `cropBorder`

截框边框：默认 `0` 显示动态边框；大于 `0` 显示对应像素粗细的静态边框，配合 `cropBorderStyle` / `cropBorderColor` 使用；设为 `false` 时关闭边框，隐藏动态虚线并清除截框 CSS 边框，不影响拖拽手柄。

```js
cropBorder: 0        // 默认：动态边框
cropBorder: 2        // 静态边框，2px
cropBorder: false    // 关闭边框
```

#### `cropBorderStyle`

`cropBorder > 0` 时生效的静态边框样式，默认 `"solid"`；可写 CSS `border-style` 值，如 `"solid"`、`"dashed"`、`"dotted"`。

#### `cropBorderColor`

`cropBorder > 0` 时生效的静态边框颜色，默认 `"#FFF"`（白色）；支持 CSS 颜色及透明度，如 `"#FFF"`、`"rgba(255, 0, 0, 0.8)"`。

```js
cropBorder: 2,
cropBorderStyle: "dashed",
cropBorderColor: "rgba(255, 0, 0, 0.8)"
```

`cropBorder: false` 时不显示动态虚线和静态边框，`cropBorderStyle` / `cropBorderColor` 不生效。

### 选图入口与工具栏

#### `selectImage` 与 `camera`

分别控制“选择照片”和“拍摄照片”两个入口，按钮文案也写在这两个参数里，不额外增加文字参数：

```js
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  // 布尔：只控制显隐，文案用默认值
  selectImage: true,
  // 字符串：显示入口，同时把按钮文案改成这个值
  // camera: "拍照上传",
  // 对象：显隐和文案一起设置
  camera: { show: true, text: "拍照上传" }
});
```

相册入口同理，`album` 既支持数组写法，也支持 `{ list, text, title, show }` 把数据、文案、标题、显隐放在同一个参数里（详见 [album](#album)）。

三个入口的默认文案分别为「选择图片」「相册选取」「拍摄照片」；`text` 传空字符串时只显示图标、不显示文字。

剩余入口会自动重新排布：3 个按原间距排列，2 个在上下方向居中分布，1 个垂直居中；全部关闭时整层选择界面自动隐藏。

`camera: false` 会完全隐藏拍照入口；HTTP 桌面浏览器或浏览器不支持 `getUserMedia` 时也会自动隐藏入口。

#### `album`

```js
// 示例图片在仓库 demo 里（shearphoto_common/static/file/shearphoto-photo），npm 包不内置；
// 生产环境直接传自己的图片地址：
album: album

// 也可以自己写，src / url 都是完整地址
album: [
  { src: "photo/1.jpg", url: "photo/1.jpg" },
  { src: "photo/2.jpg", url: "photo/2.jpg" }
]

// url 还可以是函数或 Promise：点击时才解析出地址再载入，适合按需加载大图
album: [
  { src: "photo/thumb-1.jpg", url: function () { return fetchPhotoUrl(1); } }
]

// 也可以把相册入口的文案、弹窗标题、显隐和图片数据写在同一个参数里
album: {
  list: [
    { src: "photo/1.jpg", url: "photo/1.jpg" }
  ],
  text: "相册选取",                    // 按钮文案，默认“相册选取”
  title: "点击图片即可载入截图",        // 弹窗标题，默认“点击图片即可载入截图”；传空字符串可留空
  show: true                          // 是否显示相册入口，默认 true
}
```

`src` 是页面显示的图片地址，`url` 是点击相册后载入的图片地址；两者都原样使用，不与任何前缀拼接，请写完整地址。`url` 还可以是函数或 Promise，点击时才解析出地址再载入。默认 `false`（关闭相册）。示例图片在仓库 demo 里（`shearphoto_common/static/file/shearphoto-photo`），生产环境请换成自己的图片地址。

实例运行后需要替换或追加相册时，用 [ImportAlbum / importAlbum](#method-importalbum)。

### 导入与格式限制

#### `imageTypes`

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
- `jpg` 会自动兼容 `jpeg`、`jpe`、`jfif`；`heic` 自动兼容 `heif`、`hif`、`heics`、`heifs`；`avif` 自动兼容 `avifs`；
- 内置选图的 `accept` 会按 `imageTypes` 生成，文件选择器里只能看到允许的类型；
- 拍照降级用的文件 input 也使用同一份 `accept`；
- 不在白名单内的本地文件会提示“当前仅允许导入：…”；
- `run` 只对能识别扩展名的地址做限制，`data:` / `blob:` 地址不做类型限制；
- 浏览器本身无法解码的格式，即使加入白名单也无法导入。

#### `excludeImageTypes`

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

#### `loadImgZip`

```js
loadImgZip: [1200, 0.9]  //默认：大图最大边压到 1200，质量 0.9
loadImgZip: [800, 0.9]   //更小的压缩尺寸
loadImgZip: false        //不压缩，保留原图分辨率
```

默认质量为 `0.9`；需保留原图且同类型、无需缩放时，PNG 或质量为 `1` 的图片会跳过重编码、直接使用原图。
GIF 动画同样按 `loadImgZip` 压缩：逐帧缩放到最大边后重新编码，保留帧数、帧间隔和循环；原图已满足限制时不重编码。完整规则见 [loadFile](#method-loadfile) 的 GIF 说明。
`loadImgZip` 只影响编辑区预览：保存时 `saveImgDimension` 仍以压缩前的原图为来源（GIF 读取压缩前的原 GIF），基准档由 `baseTier` 决定，保存成功后才会释放原图。
按 URL 导入的图片同样会按 `loadImgZip` 压缩：需要同源或允许 CORS，下载/解码失败时会自动回退为直接加载原地址。
桌面端 H5 拍照的结果同样按 `loadImgZip` 生成预览，并保留拍照原图作为保存基准；移动端拍照走本地文件流程，也受它控制。

#### `autoLoadImg`

初始化后自动按地址载入一张图片，默认 `""` 关闭；可传相对地址（如 `"./xxx.jpg"`）、绝对地址或 `data:` / `blob:` 地址。

```js
autoLoadImg: "./xxx.jpg"  //初始化后自动载入
autoLoadImg: ""           //默认：不自动载入
```

- 受 `isExternalApiTip` 管制：默认 `false` 时全程静默，自动加载期间组件保持隐藏，图片真正载入截图区后才显示，不展示选图界面到编辑界面的过渡；`isExternalApiTip: true` 时按普通外部接口流程显示加载提示；
- 静默模式下不显示加载、成功或失败 tip；载入失败自动回到初始选图界面；
- 钩子触发：`ready` 在初始化时先触发；`loadImgEve` 在图片 `load` 事件后触发；载入成功进入截图区后触发 `afterLoad` 和 `cropChange`；载入失败触发 `fail`，不触发 `afterLoad` / `cropChange`；
- 内部复用地址载入的 `load` / `error` 事件绑定，事件触发后立即解绑，不残留监听。

### 输出与特效

<a id="saveimgdimension"></a>

#### `saveImgDimension`

控制生成并上传几张图，以及每张图的宽高上限。裁剪模式必填，`mode: "magnifier"` 禁用保存可省略（核心自动使用 `[0]` 占位）。数组写几项就生成几张，不限制数量；每项数字同时限制该张图的宽和高，`0` 表示该张不限制。

```js
saveImgDimension: [250, 100, 50]      //生成并上传 3 张
saveImgDimension: [250, 100, 50, 40]  //生成并上传 4 张，可以继续加
saveImgDimension: [250, 100]          //只生成并上传 2 张
saveImgDimension: 200             //等同 [200]：只生成并上传 1 张，宽高上限 200
saveImgDimension: [0]             //1 张，不限制宽高
```

规则：

- 裁剪模式必填，不传、传空数组或无效类型会初始化失败；`mode: "magnifier"` 禁用保存，可省略，核心自动使用 `[0]` 占位；
- 可以直接传数字，此时等同只输出一张，例如 `saveImgDimension: 200` 等同 `[200]`；也可以传逗号分隔字符串，例如 `saveImgDimension: "250,100,50"` 等同 `[250, 100, 50]`；
- 不限项数，数组写几项就生成几张；
- 等比缩放，不放大；只有需要变小时才重绘；
- 配置了 `proportional` 时会按比例对齐输出宽高，1:1 始终输出正方形（例如 `100×100`），不会出现 `100×99`；
- 各档目标尺寸独立计算，和数组顺序无关；
- GIF 同样按数组生成对应数量的动画 GIF；
- 开启 `loadImgZip` 时，编辑区使用压缩后的预览图，但这里生成的每张图仍以压缩前的原图为来源，不会把压缩图放大；基准档由 `baseTier` 决定；
- 建议与后端 `upMaxWH` 保持一致。默认 250 是统一上限；非正方形比例时每项上限同时限制宽和高，高度可能先达到上限；例如 3:4 图片想输出 250 宽，高度约 333，需要把 `upMaxWH` 调到约 333，或改用数组按张配置。

<a id="basetier"></a>

#### `baseTier`

控制“基准档”用哪个尺寸，影响其他档位的缩放来源，默认 `"output"`。

```js
baseTier: "output"  //默认：以最大实际输出档为基准
baseTier: "native"  //以原图裁剪区原生尺寸为基准
```

规则：

- `"output"`：先把原图裁剪区缩到 `saveImgDimension` 中最大的实际输出档（原生不足时不放大），再以它为准输出其他档；内存和耗时更低，适合头像、缩略图和 GIF。
- `"native"`：先把原图裁剪区裁到原生尺寸，再以它为准输出其他档；小档少一次重采样，清晰度略高，但中间画布更大，大图和 GIF 多帧更耗内存。
- 有特效时：静态图默认（`effectCropOrder: "crop-first"`）先按 `baseTier` 裁出基准档，再在基准档上应用特效；`effectCropOrder: "effect-first"` 时先对整张原图应用特效再裁基准档；其他档统一从基准档缩放。GIF 动画逐帧保存仍按原 GIF 管线处理（逐帧先应用特效再裁剪）。
- 输出上限超过原生尺寸时仍然不会放大，基准档会自动回退到原生尺寸。
- 输出顺序与 `baseTier` 无关：始终按 `saveImgDimension` 顺序输出。

示例：原生裁剪区 500×500，`saveImgDimension: [250, 100, 50]`

| baseTier | 基准档 | 100 / 50 的来源 |
| --- | --- | --- |
| `"output"` | 250×250 | 250 → 100、250 → 50 |
| `"native"` | 500×500 | 500 → 100、500 → 50 |

> 照片场景两种基准的差异很小（PSNR 约 47–51 dB，锐度差约 1%）；文字、线条等高频内容在 50px 左右的小档，`"native"` 会更锐一些。

<a id="effectcroporder"></a>

#### `effectCropOrder`

控制保存静态图时“裁基准档”和“加特效”的先后顺序，默认 `"crop-first"`。

```js
effectCropOrder: "crop-first"    //默认：先裁基准档，再在基准档上应用特效
effectCropOrder: "effect-first"  //先对整张原图应用特效，再裁基准档
```

规则：

- `"crop-first"`（默认）：先从原图（单图模式用未加特效的原图）裁出基准档，再对基准档画布应用特效，其他档统一从这张基准档缩放；特效只处理基准档大小，大图默认更省内存和耗时。
- `"effect-first"`：先对整张原图应用特效，再按 `baseTier` 裁出基准档，其他档从基准档缩放。
- 两种顺序只调整特效与裁剪的先后，不影响 `saveImgDimension` 输出档位、`baseTier`、旋转裁剪和透明通道保留。
- 没有应用特效时，两种配置结果一致；强制静态 GIF 的首帧也走这套静态保存流程。动画 GIF 的逐帧保存仍按 GIF 管线处理。

<a id="output-alpha"></a>

#### 输出格式与透明通道

截图输出格式跟随导入图片类型，透明能力也随之不同：

| 导入格式 | 截图输出 | 透明 |
| --- | --- | :---: |
| JPG / JPEG | JPEG | 否，自动铺白 |
| PNG | PNG | 是 |
| WebP | WebP | 是 |
| GIF | 动画 GIF | — |
| APNG | PNG | 是 |
| AVIF / JPEG XL / BMP | JPEG | 否，自动铺白 |
| HEIC / HEIF | JPEG | 否，自动铺白 |

- PNG / APNG / WebP 输出会保留 alpha；JPEG 以及强制转成 JPEG 的格式统一铺白，避免透明区域变黑或出现杂色。
- APNG 默认输出 PNG 并保留透明，目前按静态首帧处理。
- GIF 保留动画帧、帧间隔和循环；透明像素的处理取决于 GIF 编码器。
- `saveImgQuality` 只影响 JPEG / WebP 的有损压缩；PNG 无损，会忽略该参数。
- 需要透明头像、图标或贴纸时，请导入 PNG / APNG / WebP。

### 移动端

移动端相关参数（`mobile`、`mobileBreakpoint`、`forceDevice`、`mobileScopeWidth`、`mobileScopeHeight`、`mobilePreview`、`mobilePreviewRound`、`mobileIsEffects`、`mobileIsStretchCrop`、`mobileRoundCrop`、`mobilePinch`）的默认值与说明见[参数总览](#移动端)，布局与手势规则见[移动端适配](#移动端适配)。

### 完整配置示例

```js
window.shearphoto.MINGGE(function () {
  var photo = new shearphoto;

  photo.init({
    container: "my-photo",
    uploadUrl: "/api/crop",
    localSave: false, //可选：true 时脱离后端，截图直接本地生成并显示
    saveTimeout: 90000, //可选：保存接口 Ajax 超时（毫秒），默认 90000（90 秒），0 表示不超时
    scopeWidth: 500,
    scopeHeight: 500,
    proportional: [1, "35%", "35%"],
    //mode: "crop", //可选：工作模式，crop 正常裁剪（默认），magnifier 商品主图放大镜
    //cursor: { crop: "move", magnifier: "" }, //可选：各模式主图/截框默认鼠标光标
    //magnifierHoverIn: function (event, instance) {}, //可选：放大镜进入图片实际可见区域时触发
    //magnifierHoverOut: function (event, instance) {}, //可选：放大镜离开图片实际可见区域时触发
    min: 50,
    max: "auto", //默认：工作图不超出截图区并随视口调整；也可改为数字，如 500
    preview: [[150, 200], [160, 210]],
    //maskBgColor: "#000", //可选：遮罩背景色，支持 CSS 颜色；false/""/"transparent" 关闭遮罩并清除阴影 CSS
    //maskBgOpacity: 0.7, //可选：遮罩透明度，范围 0~1；设为 0 关闭遮罩并清除阴影 CSS
    //previewSource: "preview", //可选：右侧预览来源，preview 使用编辑预览图，original 优先使用原图
    //cropBgColor: "", //可选：截框内背景色，支持带透明度 CSS 颜色；默认无颜色
    //bgStyle: true, //可选：选图区/截图区背景样式；true 默认棋盘格，false 清空，字符串按 CSS background 写法设置
    //cropBorder: 0, //可选：0 动态边框，大于 0 静态边框粗细，false 关闭边框
    //cropBorderStyle: "solid", //可选：静态边框样式，cropBorder > 0 时生效
    //cropBorderColor: "#FFF", //可选：静态边框颜色，cropBorder > 0 时生效
    //cropHandleSize: [8, 8], //可选：8 个拉伸手柄宽高，数字或 [宽, 高]；左/右中点自动竖放
    saveImgDimension: [250, 100, 50], //裁剪模式必填：按顺序生成 3 张图，宽高上限依次为 250 / 100 / 50；0 表示不限制；mode: "magnifier" 可省略
    saveImgQuality: 0.95,
    selectImgSize: 50,
    //imageTypes: ["jpg", "png"], //可选：限制导入类型；默认全部已支持类型
    //excludeImageTypes: ["gif"], //可选：从 imageTypes 中排除 GIF
    isEffects: true,
    //mobileIsEffects: "auto", //可选：移动端特效栏开关，auto 跟随 isEffects；false 关闭，true 启用
    loadImgZip: [1200, 0.9],
    //autoLoadImg: "./xxx.jpg", //可选：初始化后自动载入图片；受 isExternalApiTip 管制，静默模式载入截图区后才显示、失败回初始界面
    selectImage: true,
    camera: true,
    album: false,
    extraParams: { userId: 1 }
    //cropChange / beforeSubmit / complete 等事件钩子的写法见“事件钩子详解”
  });
});
```

---

## 事件钩子

shearphoto 提供 9 个钩子（`loadImgEve`、`afterLoad`、`cropChange`、`magnifierHoverIn`、`magnifierHoverOut`、`beforeSubmit`、`fail`、`complete`、`ready`），每个钩子既可以在 `init` 里配置，也可以用 `photo.on("名称", fn)` 订阅，两种写法可以同时使用。`magnifierHoverIn` / `magnifierHoverOut` 只在 `mode: "magnifier"` 下触发。下面只列参数结构与公共规则，完整用法见[事件钩子详解](#事件钩子详解)。

### 事件与钩子总览

| 名称 | 配置 / 调用方式 | 触发时机 | 回调参数 | 参数示例 |
| --- | --- | --- | --- | --- |
| [`loadImgEve`](#loadimgeve) | `init({ loadImgEve: fn })` 或 `photo.on("loadImgEve", fn)` | 导入图片加载完成后 | `(image, event)` | `Image` / 原生 `load` 事件 |
| [`afterLoad`](#afterload)<br>[详情点击 #afterload](#afterload) | `init({ afterLoad: fn })` 或 `photo.on("afterLoad", fn)` | 图片载入并在截图区显示后 | `image` (`object`), `instance` (`object`) | { src: "blob:http://127.0.0.1:9527/8f3c...", naturalWidth: 270, naturalHeight: 270, width: 270, height: 270 } |
| [`ready`](#ready)<br>[详情点击 #ready](#ready) | `init({ ready: fn })` 或 `photo.on("ready", fn)` | 插件加载完毕，`init` 返回前 | `instance` (`object`) | shearphoto 实例本身 |
| [`cropChange`](#cropchange)<br>[详情点击 #cropchange](#cropchange) | `init({ cropChange: fn })` 或 `photo.on("cropChange", fn)` | 截框拖动、拉伸、图片缩放、旋转、切换特效 / 恢复原图、修改比例或布局变化后 | `crop` (`object`), `image` (`object`) | { left: 120, top: 80, width: 130, height: 130 } / { cropWidth: 347, cropHeight: 347, cropX: 213, cropY: 160, originalWidth: 1600, originalHeight: 1200, effectName: "", rotate: 0, previewPackage: Blob, originalPackage: File } |
| [`magnifierHoverIn`](#magnifierhoverin-magnifierhoverout) | `init({ magnifierHoverIn: fn })` 或 `photo.on("magnifierHoverIn", fn)` | 放大镜进入图片实际可见区域时 | `(event, instance)` | `event` / 实例 |
| [`magnifierHoverOut`](#magnifierhoverin-magnifierhoverout) | `init({ magnifierHoverOut: fn })` 或 `photo.on("magnifierHoverOut", fn)` | 放大镜离开图片实际可见区域时 | `(event, instance)` | `event` / 实例 |
| [`beforeSubmit`](#beforesubmit)<br>[详情点击 #beforesubmit](#beforesubmit) | `init({ beforeSubmit: fn })` 或 `photo.on("beforeSubmit", fn)` | 截图已生成，提交后端之前（无上传地址也先触发） | `postData` (`object`), `instance` (`object`) | { userId: 1001, token: "demo-token", upImg: [Blob, Blob, Blob] } |
| [`fail`](#fail)<br>[详情点击 #fail](#fail) | `init({ fail: fn })` 或 `photo.on("fail", fn)` | 载入图片失败或保存截图失败时 | `error` (`object`), `instance` (`object`) | { type: "load", code: "UNSUPPORTED_TYPE", message: "请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片", detail: { fileName: "a.svg", fileType: "image/svg+xml", size: 1024 } } |
| [`complete`](#complete)<br>[详情点击 #complete](#complete) | `init({ complete: fn })`、`photo.complete = fn` 或 `photo.on("complete", fn)` | 后端返回成功的图片数据后，或 `localSave: true` 本地保存成功后（失败只走 `fail`，不触发 `complete`） | `serverdata` (`array`) | [{ ImgUrl: "file/shearphoto_file/shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgName: "shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgWidth: 250, ImgHeight: 250 }] |

`photo.on("名称", fn)` 订阅监听器，`photo.off("名称")` 或 `photo.off("名称", fn)` 解绑监听器，均返回实例本身，可链式调用。`ready` 需在 `init` 前注册，其余事件在 `init` 前后均可；事件监听与同名 option 可以同时使用，`off` 只解绑事件监听，不影响 option 回调。`afterLoad` 返回 `false` 中止本次加载，`beforeSubmit` 返回 `false` 取消提交。

`fail` 的 `type` 为 `"load"`（载入失败）或 `"save"`（保存失败）；完整错误码见 [`fail` 错误码](#onerror-codes)。

---

### 事件钩子详解

> 这里逐一说明 9 个事件钩子的完整用法；每个钩子既可以在 `init` 里配置，也可以用 `photo.on("名称", fn)` 订阅，两种写法可以同时使用。总览与公共规则见[事件钩子](#事件钩子)。

#### `ready`

默认 `false`。插件加载完毕、`init` 返回前触发一次，签名 `(instance)`，`this` 指向当前实例。

```js
ready: function (instance) {
  // instance === this
  console.log(instance);
}
```

- 先触发 `photo.on("ready", fn)` 事件监听器，再执行 `init` 里的 `ready` 回调；
- `photo.on("ready", fn)` 必须在 `init` 之前注册，其余事件在 `init` 前后注册都可以；
- 回调异常会被捕获，不影响初始化；回调内调用 `destroy()` 后不再继续执行后续回调。

#### `loadImgEve`

导入图片加载完成后触发 `(image, event)`，`image` 为加载完成的图片对象，`event` 为原生 `load` 事件；可用于读取图片尺寸或更新界面。可在 `init` 中配置，也可用 `photo.on("loadImgEve", fn)` 订阅。

```js
loadImgEve: function (image, event) {
  console.log(image.naturalWidth, image.naturalHeight);
}

photo.on("loadImgEve", function (image, event) { /* ... */ });
```

#### `afterLoad`

默认 `false`。图片载入并已在截图区显示后触发，签名 `(image, instance)`，`this` 指向当前实例。`image` 是当前截图区实际显示的图片；开启 `loadImgZip` 压缩或双图模式时为预览图，原图请取 `cropChange` 的 `image.originalPackage`。

```js
afterLoad: function (image, instance) {
  console.log(image, instance);
}
```

- 事件监听器或 `init` 里的 option 返回 `false` 都会中止本次加载，回到初始界面并释放已加载的图片资源；事件监听器返回 `false` 时不再执行 `afterLoad` option；
- 不能替换图片；需要换图请在回调内调用 `run` / `loadFile`，旧的加载流程会自动中止；
- 回调异常会被捕获，不影响已显示的图片与后续流程。

#### `cropChange`

截图框变化钩子，默认 `false`（关闭）。签名 `(crop, image)`，以下操作都会触发：

- 拖动截框；
- 拉伸截框（存在可拉伸的边角手柄时）；
- 放大镜模式下鼠标移动带动截框；
- 缩放图片（滚轮、按钮、缩放条、双指缩放）；
- 旋转图片；
- 图片切换特效或从特效恢复原图；
- 修改截框比例（`SetProportional` / `setProportional`）；
- 窗口 / 容器尺寸变化引起的重新布局。

同一组截框 / 图片数据只触发一次；回调内抛出的异常会被捕获，不会中断拖动、缩放或裁剪流程。钩子触发频率高，回调里直接读取参数即可，不要在其中做重绘或转码。

```js
cropChange: function (crop, image) {
  //crop：截框相对图片显示区域的坐标和宽高（含 cropBorder 边框）
  console.log(crop.left, crop.top, crop.width, crop.height);

  //image：基准画布尺寸 + 基准画布坐标下的裁剪范围 + 当前特效 / 旋转 + 预览图包 / 原图包
  console.log(image.cropWidth, image.cropHeight);         //基准画布要裁剪的宽高（原生像素）
  console.log(image.cropX, image.cropY);                  //基准画布要裁剪的起点
  console.log(image.originalWidth, image.originalHeight); //裁剪基准画布的宽高
  console.log(image.effectName);                          //当前特效标识，未使用特效时为空字符串
  console.log(image.rotate);                              //当前旋转角度：0 / 90 / 180 / 270
  console.log(image.previewPackage);                      //预览图包（原内存引用）
  console.log(image.originalPackage);                     //原图包（原内存引用）
}
```

##### `crop` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `left` / `top` | `number` | 截框左上角相对图片显示区域的坐标（像素） |
| `width` / `height` | `number` | 截框宽高，含 `cropBorder` 边框 |

##### `image` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `cropWidth` / `cropHeight` | `number` | 按裁剪基准图画布换算后的裁剪宽高（原生像素） |
| `cropX` / `cropY` | `number` | 按裁剪基准图画布换算后的裁剪起点 |
| `originalWidth` / `originalHeight` | `number` | 裁剪基准画布尺寸：开启压缩双图或压缩 GIF 时为原图尺寸，其余为当前工作图尺寸；不随旋转变化 |
| `effectName` | `string` | 当前特效标识；未使用特效时为空字符串 |
| `rotate` | `number` | 当前旋转角度（0 / 90 / 180 / 270） |
| `previewPackage` | `Blob \| string \| false` | 当前预览图的原始包引用：特效生效时为当前特效结果 `Blob`（普通特效与 GIF 特效相同）；切回原图后恢复为导入时的预览包（压缩模式为压缩预览 `Blob`） |
| `originalPackage` | `Blob \| string \| false` | 当前原图包引用：压缩双图 / GIF 保留原 `File` / `Blob` / 原 URL；没有独立原图时与 `previewPackage` 相同 |

`image.cropX` / `image.cropY` / `image.cropWidth` / `image.cropHeight` 已按当前旋转角度和裁剪基准图换算，可直接用于裁剪 `originalWidth × originalHeight` 的基准图、生成辅助图或提交给后端；屏幕坐标换算用 `crop`。

`crop` 和 `image` 两个参数对象为高频触发原地复用，回调内直接读取即可；如需保留历史值请自行复制所需字段。`previewPackage` / `originalPackage` 始终是原内存引用，不会复制。

##### 预览图包与原图包

钩子直接带出当前预览图包和原图包的原始对象引用，不复制、不转换格式；压缩预览 `Blob` 与特效结果由插件生成，`originalPackage` 始终保留原图包：

| 导入方式 | `previewPackage` | `originalPackage` |
| --- | --- | --- |
| 本地文件 + `loadImgZip` | 压缩后的预览 `Blob`（未命中压缩时为原 `File`） | 原 `File`（无独立预览时与 `previewPackage` 是同一引用） |
| 未开启 `loadImgZip` | 原 `File`（预览包） | 与 `previewPackage` 相同 |
| 图片地址 + `loadImgZip` | 压缩后的预览 `Blob`（未命中压缩时为下载到的原图 `Blob`） | 下载到的原图 `Blob` |
| 图片地址且未压缩 | 原始 URL 字符串 | 与 `previewPackage` 相同 |
| base64 导入 | 实际参与预览的 `Blob`（压缩后为压缩预览 `Blob`） | 转出的原图 `Blob`；没有独立原图时与 `previewPackage` 相同（输入字符串不保留） |
| GIF | 压缩预览 `Blob` 或原 `File`（强制静态时为冻结首帧 `Blob`） | 原 `File` 或原 URL |
| 应用特效后 | 当前特效结果 `Blob`（普通特效与 GIF 特效相同） | 保持原图包；未记录原图包时与 `previewPackage` 相同 |

> 没有独立原图（未开启 `loadImgZip`、按地址直接载入或普通单图导入）时，`originalPackage` 与 `previewPackage` 是同一份包。换图、重新选择或销毁后，插件会释放对应引用，请不要长期缓存包对象。

#### `magnifierHoverIn` / `magnifierHoverOut`

仅在放大镜模式（`mode: "magnifier"`）生效，默认 `false`。进入 / 离开图片实际可见区域时触发 `(event, instance)`，可在回调中显示或隐藏外部预览、自定义 UI；部分自动恢复或清理场景 `event` 可能为 `undefined`。支持在 `init` 中配置，也可用 `photo.on("magnifierHoverIn", fn)` / `photo.on("magnifierHoverOut", fn)` 订阅。

```js
photo.init({
  mode: "magnifier",
  magnifierHoverIn: function (event, instance) {
    //进入图片区域：显示外部预览或自定义 UI
  },
  magnifierHoverOut: function (event, instance) {
    //离开图片区域：隐藏外部预览或自定义 UI
  }
});

photo.on("magnifierHoverIn", function (event, instance) { /* ... */ });
photo.on("magnifierHoverOut", function (event, instance) { /* ... */ });
```

#### `beforeSubmit`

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
- 用 `photo.on("beforeSubmit", fn)` 订阅时，监听器返回 `false` 同样取消提交，界面提示“已取消提交”，不会发送请求，也不再执行 `init` 里的 `beforeSubmit`；
- 只要截图已生成就会触发；即使未配置 `uploadUrl` 且未开启 `localSave`，也会先触发 `beforeSubmit`，之后再通过 `fail` 上报 `SAVE_NO_UPLOAD_URL`，不会发送后端；
- `postData` 只包含 `extraParams` 中的字段和 `upImg`；
- 直接返回对象会整体替换 `postData`，请确保对象里包含你需要的业务字段；
- `upImg` 可以是单个 `Blob` / `File`，也可以是 Blob / File 数组；数组顺序与 `saveImgDimension` 一致；
- 钩子内抛异常会中止提交，并通过 `fail` 上报 `SAVE_HOOK_ERROR`。

#### `complete`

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
- `this` 指向当前 shearphoto 实例；
- 初始化后也可以赋值：`photo.complete = function (serverdata) {...}`；
- `photo.on("complete", fn)` 是事件订阅，与 `complete` 钩子可以同时使用，内置完成界面默认显示；
- 保存失败不会触发，失败走 `fail`。

#### `fail`

默认 `false`。载入图片失败或保存截图失败时触发，签名 `(error, instance)`，`this` 指向当前实例；`photo.on("fail", fn)` 可同时使用。

```js
fail: function (error, instance) {
  console.log(error.type, error.code, error.message, error.detail);
}
```

- `error` 包含 `type`（`"load"` / `"save"`）、`code`、`message`、`detail`；完整错误码见 [`fail` 错误码](#onerror-codes)；
- 载入失败（`run` / `loadFile` / 相册 / HEIC 等）与保存失败都会上报；取消提交、`afterLoad` 主动中止以及被新加载或销毁取代的过期任务不会触发；
- 事件监听器与 option 回调内部异常会被捕获，不影响后续流程。

<a id="onerror-codes"></a>

##### `fail` 错误码

| `type` | `code` | 含义 |
| --- | --- | --- |
| `load` | `INVALID_URL` | 图片地址无效（`run` 传入空值或非字符串） |
| `load` | `ALBUM_LOAD_FAILED` | 相册项动态 `url` 解析失败或返回空地址 |
| `load` | `INVALID_FILE` | `loadFile` 未收到有效文件 |
| `load` | `UNSUPPORTED_TYPE` | 浏览器无法识别或不支持该图片类型 |
| `load` | `TYPE_NOT_ALLOWED` | 图片不在 `imageTypes` 允许范围内 |
| `load` | `EMPTY_FILE` | 本地文件内容为空 |
| `load` | `FILE_TOO_LARGE` | 本地文件超过 `selectImgSize` 大小限制 |
| `load` | `READER_UNSUPPORTED` | 当前浏览器不支持 `FileReader` |
| `load` | `READ_ERROR` | 本地文件读取失败 |
| `load` | `DECODE_ERROR` | 图片解码失败 |
| `load` | `LOAD_INVALID_IMAGE` | 图片地址加载完成但未得到有效图片尺寸 |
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
| `save` | `SAVE_HOOK_ERROR` | `beforeSubmit` option 抛出异常 |
| `save` | `SAVE_LOCAL_ERROR` | `localSave` 本地生成失败 |
| `save` | `SAVE_BAD_RESPONSE` | 后端响应无法解析或结构不符 |
| `save` | `SAVE_BACKEND_ERROR` | 后端返回 `erro` |
| `save` | `SAVE_NETWORK_ERROR` | 网络错误、无响应或 HTTP 错误 |
| `save` | `SAVE_SEND_ERROR` | 请求创建或发送失败 |
| `save` | `GIF_ENCODE_ERROR` | GIF 动画生成失败 |

---

## 外部接口调用

除了直接点击插件界面，你还可以在自己的按钮、表单或业务逻辑里调用实例方法。下面按“导入图片 → 编辑图片 → 保存截图 → 收尾”的顺序，列出全部外部接口。

> 外部接口默认静默执行：`isExternalApiTip` 默认为 `false`，不显示顶部操作 tip，但仍照常触发事件、钩子和回调；需要外部接口调用也显示提示时，在初始化参数中设置 `isExternalApiTip: true`。内置界面操作与显式 `showTip()` / `hideTip()` 不受该参数影响。

### 方法总览

| 用途 | 原生写法 | Vue 组件 ref 写法 | 返回值 | 说明 |
| --- | --- | --- | :---: | --- |
| 初始化 | `sp.init(options)` | 组件自动调用 | 实例本身 | 挂载插件并返回实例，可继续链式调用；详细请看[参数总览](#参数总览) |
| 按地址导入图片 | `sp.run(url, callback)` | `spRef.value.load(url, callback)` | `boolean` | 地址原样加载；返回 `true` 表示已开始加载，参数或类型不允许时返回 `false`；详细请看[run / load](#method-run) |
| 从外部 input 导入 | `sp.loadFile(file, callback)` | `spRef.value.loadFile(file, callback)` | `boolean` | 校验类型和大小，自动压缩；详细请看[loadFile](#method-loadfile) |
| 运行时导入相册 | `sp.ImportAlbum(album, options)` | `spRef.value.importAlbum(album, options)` | `boolean` | 覆盖或追加相册，可同时改按钮文案、弹窗标题和显隐；详细请看[ImportAlbum / importAlbum](#method-importalbum) |
| 放大 / 缩小 | `sp.Zoom(factor)` | `spRef.value.zoom(factor)` | `boolean` | 相对倍数，如 `1.2`、`0.8`；详细请看[Zoom / zoom](#method-zoom) |
| 调用特效 | `sp.ApplyEffect(name)` | `spRef.value.applyEffect(name)` | `boolean` | 特效 key 或显示名称均可；详细请看[ApplyEffect / applyEffect](#method-applyeffect) |
| 旋转图片 | `sp.Rotate(direction)` | `spRef.value.rotate(direction)` | 无 | `"left"` / `"right"`；详细请看[Rotate / rotate](#method-rotate) |
| 修改截框比例 | `sp.SetProportional(value)` | `spRef.value.setProportional(value)` | 无 | 数字：`1`、`3 / 4`、`0`；数组：`[1, "35%", "35%"]`、`[0, "35%", "35%"]`；详细请看[SetProportional / setProportional](#method-setproportional) |
| 设置截图区宽高 | `sp.setScope(width, height)` / `sp.setScope(false)` | `spRef.value.setScope(...)` | `boolean` | 同步修改 `scopeWidth`、`scopeHeight`、`mobileScopeWidth`、`mobileScopeHeight` 四个尺寸参数，支持像素、百分比和 `"auto"`；传 `false` 解除覆盖并恢复初始化配置；详细请看[setScope](#method-setscope) |
| 外部预览 | `sp.preview(options)` / `sp.preview("hide" \| "show" \| "delete")` / `sp.preview(container, action)` | `spRef.value.preview(...)` | `boolean` | 在指定容器创建/更新外部预览，支持多容器并存；单参数动作只作用于第一条，双参数按容器控制指定预览；详细请看[preview](#method-preview) |
| 保存截图 | `sp.SendServer(postData, uploadUrl?)` | `spRef.value.save(postData, uploadUrl?)` | 无 | 异步保存，结果走 `complete`；后端或 `localSave` 本地模式通用；`uploadUrl` 可临时覆盖接口地址；详细请看[SendServer / save](#method-sendserver) |
| 重新选择 | `sp.again()` | `spRef.value.again()` | 无 | 回到最初的选图界面；详细请看[again](#method-again) |
| 呼起顶部提示 | `sp.showTip(text, options)` | `spRef.value.showTip(text, options)` | `boolean` | 呼起或更新插件原有的顶部提示；详细请看[showTip / hideTip](#method-showtip) |
| 收起顶部提示 | `sp.hideTip()` | `spRef.value.hideTip()` | `boolean` | 按原动画收起由 `showTip` 呼起的提示；详细请看[showTip / hideTip](#method-showtip) |
| 事件订阅 | `sp.on(name, fn)` | `spRef.value.instance.on(name, fn)` | 实例本身 | `ready`、`complete`、`cropChange`、`fail`、`loadImgEve`、`afterLoad`、`beforeSubmit`、`magnifierHoverIn`、`magnifierHoverOut`；详细请看[on / off / destroy](#method-on) |
| 事件解绑 | `sp.off(name)` / `sp.off(name, callback)` | `spRef.value.instance.off(name, callback)` | 实例本身 | 不传 callback 时移除该事件全部监听器；传入 callback 时只移除对应函数；详细请看[on / off / destroy](#method-on) |
| 销毁实例 | `sp.destroy()` | 组件卸载时自动调用 | 无 | 释放请求、图片和 DOM；详细请看[on / off / destroy](#method-on) |
| 按需加载外部 JS | `window.shearphoto.loadScript(url, options)` | 无（静态接口） | `Promise` | 提供给用户自己加载 JS 脚本 / 第三方依赖的接口，支持去重与就绪校验；详细请看[静态接口：loadScript](#method-loadscript) |
| DOM 就绪后执行 | `window.shearphoto.MINGGE(fn)` | 无（静态接口） | 无 | DOM 就绪后执行 `fn`，用于等待页面可挂载再初始化插件；详细请看[快速开始](#快速开始) |
| 准备设备检测 | `window.shearphoto.loadUA()` | 无（静态接口） | `Promise` | 等待设备检测就绪，返回 `window.shearphoto`；详细请看[静态接口：设备检测](#method-device) |
| 获取设备信息 | `window.shearphoto.deviceInfo()` | 无（静态接口） | `object \| null` | 返回设备信息对象（`type` / `model` / `vendor`）；详细请看[静态接口：设备检测](#method-device) |
| 是否支持触控 | `window.shearphoto.isTouch()` | 无（静态接口） | `boolean` | 判断设备是否支持触控（带触摸屏的 PC 也会返回 `true`）；详细请看[静态接口：设备检测](#method-device) |
| 是否手机 | `window.shearphoto.isMobile()` | 无（静态接口） | `boolean` | 判断是否为手机，平板 / iPad 不算手机；详细请看[静态接口：设备检测](#method-device) |
| 是否 iPad | `window.shearphoto.isIPad()` | 无（静态接口） | `boolean` | 判断是否为 iPad；详细请看[静态接口：设备检测](#method-device) |

> 原生方法名首字母大写；Vue 封装统一为小驼峰。两套写法功能完全一致，按你的项目选一种即可。

<a id="method-run"></a>
### `run` / `load`：按地址导入图片

把一个图片地址交给插件，立即进入裁剪界面。地址原样交给浏览器加载，**不做任何拼接**。

```js
sp.run("photo/1.jpg");
sp.run("https://example.com/photo.jpg");

sp.run("photo/1.jpg", function (image) {
  if (image) {
    console.log(image.naturalWidth, image.naturalHeight);
  } else {
    console.log("导入失败");
  }
});

//Vue 组件
spRef.value.load("photo/3.jpg");
spRef.value.load("https://example.com/photo.jpg", function (image) {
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
- 图片地址与相册 `src` / `url` 都原样使用，插件不参与拼接；

说明：

- `callback` 在图片真正加载完成并在截图区显示后才触发；配置了 `afterLoad` 时会在显示后先执行 `afterLoad`，再触发 `callback`；如果 `afterLoad` 事件监听器或 option 返回 `false`，本次加载会回到初始界面并释放资源，不触发 `callback`；
- `run` 返回 `true` 表示已开始加载；地址为空、不是字符串或扩展名被白名单排除时返回 `false`；浏览器无法解码时会在加载阶段通过 `callback(false)` 和 `fail` 报告；
- 失败时 `callback(false)`，具体错误通过 `fail` 获取（如 `LOAD_ERROR`）；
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
  document.getElementById("my-btn").addEventListener("click", function () {
    picker.click();
  });

  picker.addEventListener("change", function () {
    var file = picker.files && picker.files[0];
    if (file) {
      sp.loadFile(file, function (image) {
        console.log(image ? "载入完成" : "导入失败");
      });
    }
    picker.value = ""; //清空后才能重复选择同一个文件
  });
</script>
```

```js
//Vue 组件
spRef.value.loadFile(file, function (image) {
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
- 如果配置了 `afterLoad`，图片在截图区显示后会先执行 `afterLoad`，再触发 `callback`；如果 `afterLoad` 事件监听器或 option 返回 `false`，本次加载会回到初始界面并释放资源，不触发 `callback`；
- 连续快速选择文件时，只有最后一次载入会触发 `callback`；
- 失败详情通过 `fail(error, instance)` 获取，`callback` 只给 `false`。

校验与处理规则：

- 支持 JPG / PNG / GIF / WebP / AVIF / JPEG XL / APNG / BMP / HEIC / HEIF（含 `.hif`、`.heics`、`.heifs`）；
- 大小上限由 `selectImgSize` 控制，默认 50MB；压缩参数由 `loadImgZip` 控制，默认 `[1200, 0.9]`；
- 输出格式跟随导入类型：JPG → JPEG、PNG → PNG、APNG → PNG、WebP → WebP、GIF → 动画 GIF；AVIF / JPEG XL / BMP / HEIC / HEIF 强制转成 JPEG。PNG / APNG / WebP 保留透明，JPEG 及强制转 JPEG 的格式会铺白，详见[输出格式与透明通道](#output-alpha)；
- GIF 载入后按 `loadImgZip` 缩放并保留帧、帧间隔和循环；压缩图只用于编辑预览，保存时按 `saveImgDimension` 生成对应数量的动画 GIF；特效上限 300 帧 / 约 3000 万像素，保存上限 500 帧 / 约 4000 万像素；按地址导入需以 `.gif` 结尾并允许 CORS；文件末尾不完整时保留前面完整帧继续处理；
- HEIC / HEIF 先无损转成 PNG，再按普通 PNG 图片走 `loadImgZip`：PNG 作为预览和原图基准，截图输出仍为 JPEG；浏览器支持原生解码时直接使用原生能力，否则按需加载解码器；
- AVIF / JPEG XL / APNG / BMP 使用浏览器原生解码，浏览器不支持时会提示无法读取。

> 连续快速选择多个文件时只采用最后一次；`callback` 只在最终图片载入成功时收到 `Image`，失败收到 `false`。

<a id="method-importalbum"></a>
### `ImportAlbum` / `importAlbum`：运行时导入相册

实例运行后替换或追加相册数据，适合相册由接口返回的场景。第一个参数是图片列表或完整配置，第二个参数控制导入方式和本次的按钮文案、弹窗标题、显隐。

```js
//列表格式：src 是列表缩略图，url 是点击后载入的原图；不写 url 时使用 src
sp.ImportAlbum([
  { src: "photo/thumb-1.jpg", url: "photo/1.jpg" },
  { src: "photo/thumb-2.jpg", url: function () { return fetchPhotoUrl(2); } }
]);

//覆盖导入（默认）或追加导入
sp.ImportAlbum(list);                       //覆盖
sp.ImportAlbum(list, { mode: "append" });   //追加到现有相册后面

//也可以直接传字符串数组，此时 src 与 url 使用同一个地址
sp.ImportAlbum(["photo/1.jpg", "photo/2.jpg"]);

//文案、标题、显隐可以写在第一个参数的对象里
sp.ImportAlbum({
  list: list,
  text: "我的相册",
  title: "选一张图片",
  show: true
});

//也可以放在第二个参数里，优先级高于第一个参数
sp.ImportAlbum(list, {
  mode: "append",
  text: "我的相册",
  title: "选一张图片",
  show: true
});

//Vue 组件
spRef.value.importAlbum(list, { mode: "append" });
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `album` | `array \| { list, text, title, show }` | 是 | `[{ src, url }]`、字符串数组，或带文案 / 标题 / 显隐的完整配置 |
| `options` | `{ mode, text, title, show }` | 否 | `mode`：`replace`（默认，覆盖） / `append`（追加）；`text` / `title` / `show` 覆盖本次导入的按钮文案、弹窗标题、入口显隐 |

说明：

- `src` / `url` 原样使用，请写完整地址；
- `url` 支持字符串、返回地址的函数和 Promise，点击时才解析，适合按需加载大图；
- 传空数组会清空相册并隐藏入口；`show: false` 只隐藏入口，数据仍保留，之后可用 `show: true` 重新显示；
- 返回 `true` 表示已导入；实例未初始化或已销毁时返回 `false`；
- 相册弹窗打开时会立即补上缩略图并保持打开；
- 仓库 demo 的 `shearphoto_common/static/file/shearphoto-photo` 只是演示图片，生产环境请直接传自己的服务器图片地址。

<a id="method-zoom"></a>
### `Zoom` / `zoom`：放大、缩小已载入图片

`factor` 是相对当前大小的倍数，不是绝对尺寸。

```js
sp.Zoom(1.2); //放大 20%
sp.Zoom(0.8); //缩小 20%

spRef.value.zoom(1.2);
spRef.value.zoom(1 / 1.2);
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `factor` | `number` | 是 | 大于 0 的倍数，`1.2` 表示放大 20% |

返回值：`true` 表示已缩放；未导入图片（初始界面不弹提示）、截图完成界面未关闭、特效处理中或 `factor` 无效时返回 `false`。

限制：

- 最小尺寸受 `min` 参数限制；
- 最大不超过原图 3 倍，与插件内置缩放条保持一致；
- 旋转 90° 后仍按正确的宽高比例缩放；
- 工具栏缩放条两侧的放大镜按钮分别等价于 `Zoom(1 / 1.2)` 和 `Zoom(1.2)`。

<a id="method-applyeffect"></a>
### `ApplyEffect` / `applyEffect`：调用截图特效

按名称调用左侧特效栏里的效果，等同于用户手动点击该特效。

```js
sp.ApplyEffect("美肤");
sp.ApplyEffect("美肤效果"); //显示名称也可以
sp.ApplyEffect("原图");     //恢复原图
```

```js
//Vue 组件
spRef.value.applyEffect("美肤");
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
- 名称必须完整匹配，写错会返回 `false` 并提示“未找到特效：xxx”；即使 `isEffects: false` 或移动端 `mobileIsEffects: false` 关闭了特效栏，也可以直接调用；保存静态图时默认先按 `baseTier` 裁基准档再加特效，设置 `effectCropOrder: "effect-first"` 时先对整张原图加特效再裁基准档，其他档位统一从基准档缩放；
- 第一次使用某个特效会加载特效引擎，可能需要稍等；同一张图切回已用过的特效会直接复用结果，不会重复处理；
- 特效会参与后续预览、裁剪和保存；换图或重新选择后特效状态会重置；
- 不同图片、不同浏览器下的效果可能略有差异，以页面预览为准。

<a id="method-rotate"></a>
### `Rotate` / `rotate`：旋转图片

```js
sp.Rotate("left");  //向左旋转 90°
sp.Rotate("right"); //向右旋转 90°

spRef.value.rotate("left");
spRef.value.rotate("right");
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
sp.SetProportional(1);                  //1:1（沿用当前截框宽度）
sp.SetProportional(3 / 4);              //3:4
sp.SetProportional(0);                  //自由比例（保持当前截框不动）
sp.SetProportional([1, "35%", "35%"]);  //和 init 的 proportional 参数一致
sp.SetProportional([0, "35%", "35%"]);  //自由比例 + 指定宽高
sp.SetProportional([3 / 4, 240, 320]);  //数字宽高按像素

spRef.value.setProportional([0, "35%", "35%"]);
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `value` | `number \| array` | 是 | 数字只改比例；数组 `[比例, 宽, 高]` 与 `init.proportional` 同一套解析 |

说明：

- 数字形式只改比例、沿用当前截框宽度；数组形式按配置的宽高重新排框，`0` 表示自由比例；
- 数组缺省项沿用当前配置（例如 `[0]` 只切自由比例，不动宽高）；
- 百分比宽高在视口变化时继续响应式重算，数字宽高保持固定像素；
- 已导入图片时会原地调整截框尺寸和位置，不会重新载入图片，也不会打断即时预览；
- 截框会围绕当前中心按新比例调整，并自动限制在图片范围和最小截框尺寸内；
- 自由比例下拖动、拉伸不再锁宽高；
- 未导入图片时只记录配置，下次导入生效；
- 返回 `true` 表示配置或截框有变化，`false` 表示参数非法或配置完全相同；
- 与 `init` 里的 `proportional` 是同一份配置，可通过 `sp.arg.proportional` 读取。

<a id="method-setscope"></a>
### `setScope`：动态设置截图区宽高

动态设置截图区宽高：调用时等同同时修改 `scopeWidth`、`scopeHeight`、`mobileScopeWidth`、`mobileScopeHeight` 四个尺寸参数；支持正数像素、百分比和 `"auto"`。传入 `false` 解除覆盖并恢复初始化时的尺寸配置。

```js
sp.setScope(320, 240);
// PC 与移动端的截图区宽高都按 320 × 240 重新布局

sp.setScope("50%", "50%");
// 支持百分比：四个尺寸参数同步为 50%，之后继续跟随容器响应式调整

sp.setScope(false);
// 解除 setScope 覆盖，恢复初始化时配置的四个尺寸参数

spRef.value.setScope(320, 240);
spRef.value.setScope(false);
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `width` | `number \| string \| false` | 是 | 新的截图区宽度：正数像素（自动四舍五入）、正百分比字符串（如 `"50%"`）或 `"auto"`；传 `false` 表示解除覆盖并恢复初始化尺寸配置 |
| `height` | `number \| string` | `width` 不为 `false` 时必填 | 新的截图区高度，规则同 `width`；`width` 为 `false` 时不需要 |

说明：

- 返回 `true` 表示修改/解除成功并已应用；参数为 0、负数、非法值、`false` 却带 `height`、实例未初始化或已销毁时返回 `false`，且不改变当前配置；
- 普通模式会同时写入 `scopeWidth`、`scopeHeight`、`mobileScopeWidth`、`mobileScopeHeight` 四个配置，PC 与移动端都使用传入的宽高；之后视口或容器尺寸变化、PC 与移动端断点切换会继续按这四个参数自身的响应式规则计算；
- 百分比复用 `scopeWidth` / `scopeHeight` 的解析规则；宽高都传百分比时，高度以解析后的截图区宽度为基准换算；
- 初始界面、编辑界面和保存完成界面都会立即按新尺寸刷新；已导入图片时截框、图片和预览会一并重新排布；
- 传入 `false` 会解除 `setScope` 覆盖，恢复首次调用 `setScope` 之前的四个初始化尺寸配置；重复传入 `false` 保持幂等；
- `scopeWidth` / `scopeHeight` / `mobileScopeWidth` / `mobileScopeHeight` 四个配置同步更新；`sp.arg.scopeWidth` / `sp.arg.scopeHeight` 为当前实际渲染宽高，`sp.arg.mobileScopeWidth` / `sp.arg.mobileScopeHeight` 为同步后的移动端配置值。

<a id="method-preview"></a>
### `preview`：创建与管理外部预览

在指定容器内创建独立的裁剪预览，与右侧预览区共享当前裁剪位置、旋转、特效和图源结果；右侧预览区关闭时，外部预览仍可独立工作。支持多个容器同时创建外部预览。

```js
// 创建外部预览
sp.preview({
  container: "my-preview", // DOM 元素、元素 id 或 CSS 选择器
  width: 180,              // 正数像素、纯数字字符串、百分比或 "auto"
  height: 180,
  previewSource: "original" // "original"（默认）优先原图；有生效特效时仍显示特效图
});

// 不同容器再次调用会创建另一条外部预览
sp.preview({
  container: "my-preview-2",
  width: "50%",            // 相对容器宽度
  height: "50%",           // 相对容器高度
  previewSource: "preview" // 使用当前编辑预览图
});

// 单参数动作：只控制第一条外部预览
sp.preview("hide");
sp.preview("show");
sp.preview("delete");

// 双参数动作：控制指定容器对应的外部预览
sp.preview("my-preview", "hide");
sp.preview("my-preview", "show");
sp.preview("my-preview", "delete");

// Vue 组件
spRef.value.preview({ container: "my-preview", width: 180, height: 180 });
spRef.value.preview("my-preview", "show");
```

#### 创建或更新

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `options` | `object` | 是 | 外部预览配置对象 |
| `options.container` | `string \| HTMLElement` | 是 | 外部预览容器：DOM 元素、元素 id 或 CSS 选择器 |
| `options.width` | `number \| string` | 否 | 预览宽度：正数像素、纯数字字符串、百分比或 `"auto"`；缺省、`null`、空白字符串或 `"auto"` 铺满容器；百分比相对容器宽度；非法值或 `0` 返回 `false` 并保留原有预览 |
| `options.height` | `number \| string` | 否 | 预览高度，规则同 `width`；百分比相对容器高度 |
| `options.previewSource` | `"original" \| "preview"` | 否 | 默认 `"original"`：无生效特效时显示原图，有生效特效时仍显示特效图；`"preview"` 使用当前编辑预览图 |

- 容器必须存在且可挂载；`width` / `height` 使用百分比或 `"auto"` 时，对应方向需要容器有可测量的宽度/高度，固定正数像素宽高不依赖容器自身尺寸；容器无效、尺寸无法解析或计算后为 `0` 时返回 `false`，不会破坏已有的其它外部预览。
- 同一容器再次传入配置会更新该条外部预览的尺寸和 `previewSource`，成功后保持原有创建顺序并显示该预览；不同容器会创建新的外部预览，互不影响。
- 创建或更新成功返回 `true`，失败返回 `false`。

#### 控制已有预览

| 调用方式 | 说明 |
| --- | --- |
| `sp.preview("hide" \| "show" \| "delete")` | 只控制第一条外部预览 |
| `sp.preview(container, "hide" \| "show" \| "delete")` | 只控制指定容器对应的外部预览；`container` 支持 DOM 元素、元素 id 或 CSS 选择器 |

动作名忽略大小写和首尾空白，支持：

- `hide`：隐藏外部预览所在容器，并记录容器原来的 inline `display`；隐藏期间不参与预览布局和渲染；
- `show`：恢复通过 `hide` 隐藏的容器；若当前处于 `delete` 状态，则重新创建预览节点并挂回容器；原容器已替换时，会重新查找同一 id / 选择器对应的当前元素；
- `delete`：移除插件生成的预览节点，并恢复由 `hide` 隐藏的容器；配置会保留，之后可通过 `show` 重建。

找不到对应预览、动作无效、`show` 时容器不存在或百分比/`"auto"` 尺寸无法测量、实例未初始化或已销毁时返回 `false`；动作执行成功返回 `true`。

#### 结构与样式

- 外部预览只生成 `div.shearphoto-external-preview > img`，不带 `a`、`span`、边框、阴影或额外包裹标签；容器本身不会被删除或替换。
- 需要自定义外观（如边框、圆角、阴影）时，直接通过外部 CSS 设置 `.shearphoto-external-preview` 或其内部 `img`；裁剪、定位和尺寸由插件维护。
- 支持同时存在多条外部预览；`delete` 只移除插件生成的节点，不会影响容器内的其它内容。

<a id="method-sendserver"></a>
### `SendServer` / `save`：保存截图

把当前裁剪结果提交到 `uploadUrl`；开启 `localSave: true` 时不提交后端，直接生成本地结果并走 `complete`。

```js
sp.SendServer({ userId: 1, token: "abc" });

//第二个参数可临时覆盖 init 里的接口地址，只对本次保存生效
sp.SendServer({ userId: 1 }, "/api/upload/avatar");

//Vue 组件
spRef.value.save({ userId: 1 }, "/api/upload/avatar");
```

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | :---: | --- |
| `postData` | `object` | 否 | 本次提交附带的业务字段，会和 `upImg` 一起发给后端 |
| `uploadUrl` | `string` | 否 | 本次保存使用的接口地址，优先于 `init.uploadUrl`；不传则用 `init.uploadUrl`，`localSave` 模式不需要 |

提交字段与[接口约定](#api-contract)一致：`postData` 里的字段，加上 `upImg` / `upImg[]`（裁剪后的图片；1 张时为 Blob，多张时为 Blob 数组）。

说明：

- 异步提交，结果通过 [`complete`](#complete) 回调或 `sp.on("complete", fn)` 获取；
- 初始界面调用直接返回，不弹提示（保存仍会通过 `fail` 上报 `SAVE_NO_IMAGE`）；截图完成界面未关闭、正在保存或特效处理中时会提示并阻止提交；未配置 `uploadUrl` 且未开启 `localSave` 时，会在截图生成并触发 `beforeSubmit` 后提示并阻止提交；
- `localSave: true` 时结果仍是 `complete` 数组，只是 `ImgUrl` 变成本地 `blob:` 地址；
- 连续快速点击只会提交一次；
- `init` 里的 `extraParams` 只用于插件内置的保存按钮；外部调用 `SendServer` / `save` 时，需要把业务字段通过 `postData` 传入；
- 需要统一补参数时，可以在 [`beforeSubmit`](#beforesubmit) 里修改，详见[事件钩子](#事件钩子)。

如果 `init` 里已经配置了 `extraParams`，外部调用时想两者一起提交，先合并再传入：

```js
var postData = Object.assign({}, sp.arg.extraParams || {}, {
  userId: 1,
  token: "abc"
});
sp.SendServer(postData);
```

`upImg` 由插件自动附加，不需要也不应该手动传。

<a id="method-again"></a>
### `again`：重新选择图片

```js
sp.again();
spRef.value.again();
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

控制插件顶部提示，也就是初始化时显示“请选择本地照片、相册、拍照……”的那一条。提示位置、动画和样式与插件界面一致。

```js
//常驻显示，需要手动关闭
sp.showTip("请先选择一张图片");

//显示中再次调用：原地更新文字，只播放轻量切换动画
sp.showTip("正在上传，请稍候……");

//3 秒后自动收起
sp.showTip("截图已保存", { type: "success", duration: 3000 });

//自定义背景色和文字色
sp.showTip("自定义提示", { type: "error", background: "#222", color: "#ffd166" });

//按默认上滑动画收起
sp.hideTip();
```

```js
//Vue 组件
spRef.value.showTip("当前为 3:4 比例", { duration: 3000 });
spRef.value.hideTip();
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
- 显式调用 `showTip()` / `hideTip()` 不受 `isExternalApiTip` 影响：即使外部接口提示已关闭，也会正常显示和收起；
- 文字使用 `textContent` 写入，不解析 HTML；提示是编辑区顶部浮层，不改变插件高度；
- 多实例各自独立，`destroy()` 会清理提示和未完成的定时器。

### `instance`：获取原始实例（仅 Vue 封装）

```js
var raw = spRef.value.instance;

raw.on("complete", function (serverdata) {
  console.log(serverdata);
});
```

`instance` 是原始的 `shearphoto` 实例。Vue 封装没有提供的方法（例如 `on`、`destroy`、`renderComplete`），都可以通过它调用。

<a id="method-on"></a>
### `on` / `off` / `destroy`：事件订阅、解绑与销毁

```js
sp.on("complete", function (serverdata) {
  console.log(serverdata);
});

var onCropChange = function (crop, image) {
  console.log(crop, image);
};
sp.on("cropChange", onCropChange);
sp.off("cropChange", onCropChange); // 只解绑这个回调
sp.off("cropChange"); // 解绑 cropChange 的全部监听器

sp.on("fail", function (error, instance) {
  console.error(error.code, error.message);
});
```

`on` 支持 `ready`、`complete`、`cropChange`、`fail`、`loadImgEve`、`afterLoad`、`beforeSubmit`、`magnifierHoverIn`、`magnifierHoverOut` 九个事件，返回实例本身，可以链式调用；详细说明见[事件钩子](#事件钩子)。

`sp.off(name)` 移除该事件的全部监听器；`sp.off(name, callback)` 只移除指定 callback 的监听器，同一个 callback 重复登记时会一并移除。`off` 只解绑通过 `on` 订阅的监听器，不影响 `init` 中的同名 option 回调；返回实例本身，可以链式调用。

`sp.destroy()` 会彻底销毁当前实例：取消未完成的保存和图片加载、关闭预览与摄像头、终止特效任务、解绑窗口和全局事件、释放 Blob 图片地址，并删除插件生成的 `.shearphoto-widget` DOM（你页面里的容器元素会保留，只清空内容）。Vue 组件卸载时会自动调用，通常不需要手动执行；销毁后的实例不可再使用，需要重新 `new shearphoto` 并 `init`。重复调用 `destroy()` 是安全的。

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
  document.getElementById("load").addEventListener("click", function () {
    sp.run("photo/1.jpg");
  });

  document.getElementById("zoom-in").addEventListener("click", function () {
    sp.Zoom(1.2);
  });

  document.getElementById("zoom-out").addEventListener("click", function () {
    sp.Zoom(1 / 1.2);
  });

  document.getElementById("effect").addEventListener("change", function (event) {
    sp.ApplyEffect(event.target.value);
  });

  document.getElementById("save").addEventListener("click", function () {
    sp.SendServer({ userId: 1 });
  });
</script>
```

> 以上接口在四个示例中都有可运行版本：`index.html`、`index-module.html`、`index-vue.html`、`apps/shearphoto-vue/src/views/index.vue`。

<a id="method-loadscript"></a>
### 静态接口：按需加载外部脚本

提供给用户按需加载自己的 JS 脚本或第三方依赖的接口，不用再手写 `<script>` 注入：

```js
window.shearphoto.loadScript(url, {
  type: "module",         // 可选：按 ES 模块加载；默认经典脚本
  timeout: 20000,         // 可选：超时毫秒，默认 20000；传 0 表示不超时
  id: "my-dependency",    // 可选：script 标签 id，同名旧节点会先清掉
  key: "my-dependency",   // 可选：并发去重键，默认用 url
  test: function () {     // 可选：加载结束后确认依赖真的可用
    return !!window.MyLib;
  },
  error: "依赖加载后未就绪" // 可选：test 不通过时的报错文案
}).then(function () {
  //依赖已就绪
});
```

- 注入前先执行 `test()`，命中直接成功，不重复下载；
- 同一个 `key` 并发只注入一个标签，共享同一个 Promise；
- `onload` 只代表脚本执行结束，`test()` 不通过直接失败，不换地址重试；`test()` 抛异常按“未就绪”处理；
- 失败或超时会移除标签、清掉去重记录，之后再调用可以重试。

> 一个 `key` 只对应一套 `test`；不同校验条件请用不同 `key`，否则后到的调用会复用前一个的加载结果。

`window.shearphoto` 是唯一入口；示例页的相册直接传 `{ src, url }` 普通图片地址即可。

<a id="method-device"></a>
### 静态接口：设备检测

```js
//需要首次判断就准确，先等待设备检测就绪
await window.shearphoto.loadUA();

window.shearphoto.deviceInfo(); //设备信息对象（type / model / vendor）
window.shearphoto.isTouch();    //是否支持触控，带触摸屏的 PC 也会返回 true
window.shearphoto.isMobile(); //是否手机，平板 / iPad 不算手机
window.shearphoto.isIPad();   //是否 iPad
```

- `deviceInfo()` / `isTouch()` / `isMobile()` / `isIPad()` 都是**同步接口**，调用后直接返回结果，不返回 Promise；
- 设备检测插件按需加载：如果尚未就绪就直接调用上述接口，它们不会等待加载，只会在后台开始加载，并立即返回兜底值（`deviceInfo()` 返回 `null`，`isTouch()` / `isMobile()` / `isIPad()` 返回 `false`），本次结果可能不准确；
- 需要首次调用就得到准确结果，必须先 `await window.shearphoto.loadUA()`，就绪后再调用这些同步接口；
- 不要写 `await window.shearphoto.isMobile()`：`isMobile()` 本身不是异步接口，`await` 它不会等待设备检测加载完成，仍会直接拿到 `false`；
- `loadUA()` 返回 `Promise`，等待设备检测就绪，成功后 resolve `window.shearphoto`；重复调用会复用同一次加载；
- `deviceInfo()`：返回设备信息对象，`type` 为设备类型（`mobile` / `tablet` 等），`model` / `vendor` 可能为 `undefined`；
- `isTouch()`：设备支持触控时返回 `true`，带触摸屏的笔记本也会返回 `true`，不等同于手机；
- `isMobile()`：设备类型为 `mobile` 时返回 `true`，平板和 iPad 返回 `false`；
- `isIPad()`：识别为 iPad 时返回 `true`。

> 这些接口只做设备判断，不改变插件布局；需要强制切换 PC / 手机端布局时，可以配合 `forceDevice` 参数（`"auto"` / `"mobile"` / `"pc"`）使用。

例如，手机 UA 强制手机端布局，其他设备保持自动判断：

```js
window.shearphoto.MINGGE(async function () {
  await window.shearphoto.loadUA();
  var sp = new shearphoto;
  sp.init({
    container: "my-photo",
    saveImgDimension: [250, 100, 50],
    uploadUrl: "/api/crop",
    forceDevice: window.shearphoto.isMobile() ? "mobile" : "auto"
  });
});
```

> `MINGGE` 只负责在 DOM 就绪后执行回调，不会等待回调返回的 Promise；上面示例能拿到准确结果，是因为回调内先 `await loadUA()`，再同步调用 `isMobile()`。如果没先等待 `loadUA()`，直接在 `init` 参数里同步调用 `window.shearphoto.isMobile()`，首次可能得到 `false`。

需要把平板也按移动端布局时，可以用 `deviceInfo()` 判断设备类型：

```js
await window.shearphoto.loadUA();
var info = window.shearphoto.deviceInfo();
var mobileLayout = !!(info && (info.type === "mobile" || info.type === "tablet"));
var sp = new shearphoto;
sp.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/crop",
  forceDevice: mobileLayout ? "mobile" : "pc"
});
```

- `forceDevice: "mobile"` / `"pc"` 会锁定对应布局，不再随视口宽度切换；只需要强制手机端、桌面端仍自动响应时可以写 `"mobile"` / `"auto"`；
- 示例中的 `await` 需要放在 `async` 函数或支持顶层 `await` 的 ESM 模块中使用。

#### 在 Vue 3 中使用

Vue 项目引入 ShearPhoto 插件后，适配层会自动挂载 `window.shearphoto`，可以直接使用 `window.shearphoto.isMobile()`。它同样是同步接口，首次判断前仍要先等待 `loadUA()`：

```vue
<template>
  <shearphoto v-if="ready" ref="spRef" :options="options" />
</template>

<script setup>
import { onMounted, ref } from "vue";

const ready = ref(false);
const options = ref(null);
const spRef = ref(null);

onMounted(async () => {
  await window.shearphoto.loadUA();
  const isMobile = window.shearphoto.isMobile();

  options.value = {
    saveImgDimension: [250, 100, 50],
    uploadUrl: "/api/crop",
    forceDevice: isMobile ? "mobile" : "auto"
  };
  ready.value = true;
});
</script>
```

- 只是在业务逻辑里判断设备时，可以先 `await window.shearphoto.loadUA()`，再同步调用 `window.shearphoto.isMobile()`；
- 需要把判断结果作为 `forceDevice` 传给 `<shearphoto>` 时，用 `v-if="ready"` 等设备检测完成后再挂载组件，避免组件先按默认值初始化；
- `isMobile()` 本身不是异步接口，不要写 `await window.shearphoto.isMobile()`；
- 平板 / iPad 不算手机，需要同时判断平板时用 `window.shearphoto.deviceInfo()`；
- SSR / Nuxt 中不要顶层直接访问 `window`，把相关逻辑放到 `onMounted` 或客户端生命周期中。

---

## 后端接口文档

### 后端官方开发手册

详细参数教程、启动命令和注意事项，请点击查看：

- 点击查看 [Java 后端官方开发手册](shearphoto_common/server/java/Java后端官方开发手册.html)
- 点击查看 [Python 后端官方开发手册](shearphoto_common/server/python/Python后端官方开发手册.html)
- 点击查看 [Node.js 后端官方开发手册](shearphoto_common/server/node/Node.js后端官方开发手册.html)
- 点击查看 [PHP 后端官方开发手册](shearphoto_common/server/php/PHP后端官方开发手册.html)
- 点击查看 [Go 后端官方开发手册](shearphoto_common/server/go/Go后端官方开发手册.html)
- 点击查看 [Rust 后端官方开发手册](shearphoto_common/server/rust/Rust后端官方开发手册.html)
- 点击查看 [CSharp 后端官方开发手册](shearphoto_common/server/csharp/CSharp后端官方开发手册.html)
- 点击查看 [ASPX 后端官方开发手册](shearphoto_common/server/aspx/ASPX后端官方开发手册.html)

> 手册页面在浏览器里读取同目录的 `README.md` 渲染，需要通过本地 HTTP 服务打开；直接双击 `file://` 会被浏览器拦截。

### 后端一键启动

在项目根目录执行一条命令，会同时启动前端（9527）和对应后端（默认 59527）；同一时间只能启动一个后端：

| 后端 | 启动前端 + 后端 | 仅启动后端 |
| --- | --- | --- |
| PHP | `npm run php-dev` | `npm run php` |
| Python | `npm run py-dev` | `npm run py` |
| Node.js | `npm run node-dev` | `npm run node` |
| Go | `npm run go-dev` | `npm run go` |
| Java | `npm run java-dev` | `npm run java` |
| C# / ASP.NET Core | `npm run c#-dev` | `npm run c#` |
| C# / ASPX（仅 Windows） | `npm run aspx-dev` | `npm run aspx` |
| Rust | `npm run rust-dev` | `npm run rust` |

「仅启动后端」不检查也不启动前端，适合前端另开终端时单独重启后端。


各演示后端一致的部分：

- 统一接口 `POST /api/shearphoto`、默认端口 `59527`，换后端不用改前端 `uploadUrl`；同一时间只能启动一个后端。ASPX 版是例外：`npm run aspx-dev` 由 Vite 把 `/api/shearphoto` 重写到 `/shearphotoupload.aspx`（端口仍是 59527），自己部署到 IIS 时接口地址和端口由站点决定。
- 校验顺序都是 数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存；任意一张不合格整批拒绝，不会留下部分文件。
- 默认都把截图保存到 `shearphoto_common/static/file/shearphoto_file`；开发演示由 Vite 映射该目录，预览可以直接显示。

### 后端参数速览

各后端配置参数大体一致，这里只列名称和简单用途；默认值、路径基准、完整写法和注意事项请点开后面的官方开发手册。

| 参数名 | 简单用法 |
| --- | --- |
| `saveDir` | 截图保存到服务器的目录；相对路径基准各后端略有不同 |
| `saveUrl` | 返回给前端的图片地址前缀，要和 `saveDir` 对应 |
| `proportional` | 允许的截框比例，如 `1`、`0.75`、`3/4` |
| `proportionalTolerance` | 比例容差；`auto` 自动，`0` 严格 |
| `imageTypes` | 允许的图片格式，如 `jpg,png,gif,webp` |
| `upMaxWH` | 图片宽高上限；可统一数字，也可按张写数组或逗号列表 |
| `upMaxCount` | 单次最多几张图；`0` 不限制，按张写法时以数组长度为准 |
| `uploadMaxSize` | 单张输出图大小上限（MB） |
| `cors` | 跨域时填写前端域名；留空不输出 CORS 头 |
| `host` / `port` | 接口监听地址和端口；演示后端默认 `59527` |
| `postMaxSize` | 单次请求总体积上限（MB）；PHP / IIS / ASPX 由各自配置控制 |

参数名各后端写法略有不同：PHP / Python / Node.js / Go / Rust 直接写 `saveDir`；Java 写成 `shearphoto.save-dir`（短横线）；C# 写在 `appsettings.json` 的 `shearphoto.saveDir`；ASPX 写在 `web.config` 的 `appSettings`。完整写法见对应手册。


---

## 多实例用法

```html
<div id="photo-a"></div>
<div id="photo-b"></div>

<script>
  window.shearphoto.MINGGE(function () {
    var a = new shearphoto;
    a.init({
      container: "photo-a",
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop"
    });

    var b = new shearphoto;
    b.init({
      container: "photo-b",
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop",
      proportional: [3 / 4, 100, 100],
      preview: [120]
    });
  });
</script>
```

每个实例相互独立，支持同页多实例；样式限定在 `.shearphoto-*` 作用域内。

---

## 移动端适配

满足 `mobileBreakpoint`（默认 760px，以视口宽度为基准）即进入移动端布局。

### 布局规则

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽度由 `effectsWidth` 决定（默认 `"auto"`，由内容自动撑开），高度与截图区一致；当前端特效栏关闭（PC 由 `isEffects` 控制，移动端由 `mobileIsEffects` 控制）时不占宽度 |
| 截图区 | PC 用 `scopeWidth` / `scopeHeight`，移动端用 `mobileScopeWidth` / `mobileScopeHeight`；手机是响应式视口，移动端宽高建议使用百分比（默认 `"100%"`）；宽度百分比与 `"auto"` 以容器宽度为基准；高度百分比与 `"auto"` 以当前截图区实际宽度为基准，sh 与 sw 都是固定数值时按 `sh / sw` 比例换算，sh 固定而 sw 为百分比 / `"auto"` 时直接取 sh 值且不限制高度 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认 `mobilePreview: false` 不显示移动端预览；设为 `"auto"` 或 `true` 跟随全局 `preview`，也可单独设置移动端尺寸 |
| 选择入口 | 三个入口按剩余数量在选图区垂直居中排布；按钮 168×56，间距随屏幕宽度自适应（最大 40px），降低误触 |
| 完成界面 | 替换编辑区，按内容自适应增高，原尺寸图片完整显示、不滚动、不整屏覆盖 |

### 手势

- 单指拖动图片或截框；
- 拉伸截框四角 / 四边调整大小；
- 双指捏合缩放图片；
- 屏幕旋转、窗口尺寸变化后自动重新排版，已载入图片和特效保留。

### 常用调整

```js
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  mobile: true,
  mobileBreakpoint: 760,
  mobileScopeWidth: "100%",  //移动端编辑区宽度；手机是响应式视口，建议用百分比（默认 "100%"）
  mobileScopeHeight: "100%", //移动端编辑区高度；手机是响应式视口，建议用百分比（默认 "100%"）
  mobilePreview: "auto"    //移动端跟随全局 preview；默认 false 不显示移动端预览
});
```

> `mobileScopeWidth` / `mobileScopeHeight` 建议直接使用默认值 `"100%"` 或百分比，因为手机是响应式视口；固定像素只适合明确需要固定尺寸的场景。
```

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
  saveImgDimension: [250, 100, 50],
  selectImage: false,  //只要拍照 + 相册
  camera: true
});
```

> 上线建议直接配置 HTTPS。这样页面内摄像头和系统相机降级都能正常工作。

---

## 常见问题

<details>
<summary><b>Q1：初始化后页面没有内容？</b></summary>

1. `container` 对应的元素是否存在；
2. `pluginUrl` 是否指向包含 effects / gif / heic / ua / worker / lang 的运行时模块目录；
3. `shearphoto.js` 路径是否正确；
4. 是否在 DOM 加载完成后才调用 `init`（可用 `shearphoto.MINGGE`）。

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

检查 `pluginUrl` 是否指向正确的运行时模块目录；CDN 场景下确认 `uploadUrl` 与 `pluginUrl` 分开配置。

</details>

<details>
<summary><b>Q4：多个实例互相影响？</b></summary>

每个实例使用不同的 `container`，不要对同一个容器重复 `init`。

</details>

<details>
<summary><b>Q5：特效卡顿或没有效果？</b></summary>

- 确认 `shearphoto-effects.js`、`shearphoto-gif.js`、`shearphoto-worker.js` 已部署；
- 确认 `pluginUrl` 路径正确；
- 打开控制台查看资源加载是否报错；
- 不需要特效可设置 `isEffects: false`；只在移动端关闭可设置 `mobileIsEffects: false`。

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

可以。`loadFile` 支持 HEIC / HEIF 及 `.hif`，会自动无损转成 PNG 后再裁剪、压缩和保存；`run` 只自动转换以 `.heic` / `.heif` 结尾的地址，`.hif` 请改用 `loadFile`；转换与输出规则见 [loadFile](#method-loadfile)。

转换失败时依次检查：运行时模块是否随 `pluginUrl` 正确部署、页面是否通过 HTTP(S) 打开、跨域地址是否允许 CORS、CSP 是否放行所需的脚本与解码资源。转换后按 JPEG 提交，PHP 接口无需适配。

</details>

<details>
<summary><b>Q13：AVIF、JPEG XL 等新图片格式能导入吗？</b></summary>

可以。AVIF、JPEG XL（JXL）、APNG、BMP 使用浏览器原生解码，不需要插件或额外解码文件。AVIF 支持 Chrome / Edge / Firefox / Safari 16.4+；JXL 取决于浏览器版本，Chrome 已移除支持。浏览器不支持时提示无法读取，换用 JPG / PNG 即可；转换与压缩规则见 [loadFile](#method-loadfile)。

</details>

<details>
<summary><b>Q14：GIF 截图后还是动画吗？</b></summary>

是。GIF 保留原始帧、帧间隔和循环，编辑器里直接播放动画，保存时按 `saveImgDimension` 生成对应数量的动画 GIF；导入压缩、特效和保存上限等完整规则见 [loadFile](#method-loadfile)。

</details>

<details>
<summary><b>Q15：PNG 截图后透明通道没了？</b></summary>

先确认导入的是 PNG / APNG / WebP。JPG 以及 AVIF / JPEG XL / BMP / HEIC 会被强制转成 JPEG，JPEG 不支持透明，透明区域会自动铺白；PNG / APNG / WebP 输出会保留 alpha。详见[输出格式与透明通道](#output-alpha)。

</details>

---

## 浏览器兼容性

| 浏览器 | 支持情况 |
| --- | :---: |
| Chrome / Edge | 90+ |
| Firefox | 90+ |
| Safari（桌面 / iOS） | 15.4+ |
| Android 浏览器 / WebView | 跟随系统 Chromium 90+ |
| IE 系列 | 不支持 |

---

## 许可证

**Copyright © 2026 明哥（大头仔）**

- 版本：shearphoto 3.0.22
- 许可证：MIT

> shearphoto 是作者心血与汗水开发而成，
> 你可以对 shearphoto 进行任意二次开发，但请保留源码内的版权注释！

<div align="center">

<table class="author-card">
	<tr>
		<td align="left" valign="middle">
			<strong>shearphoto 作者</strong><br />
			<small>明哥（大头仔）</small>
		</td>
		<td align="right" valign="middle">
			<strong>QQ：399195513</strong><br />
			<small>版权所有 © 2026 shearphoto</small>
		</td>
	</tr>
</table>

</div>
