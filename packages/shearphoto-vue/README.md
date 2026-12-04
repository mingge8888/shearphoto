# shearphoto-vue

ShearPhoto 3.0 正式版的 Vue 3 插件封装，支持头像裁剪、旋转、HTML5 本地切图、压缩和上传。

在线演示：<https://mingge8888.github.io/shearphoto/>

- Vue 3
- 原生 `index.html` 仍然可以直接使用 `ShearPhoto.js`
- npm 包内包含核心 JS、效果引擎、CSS，以及 `images/`、`js/` 静态资源
- 特效优先在 Web Worker 中处理，不阻塞界面
- 默认 760px 以下自动收缩编辑区，截图效果固定在左侧，可通过 `mobile` / `mobileBreakpoint` 调整
- 三个选择入口按剩余数量自动居中，按钮间距 40px，移动端误触更少
- 拍照入口按环境自动选择页面内摄像头或系统相机，HTTP 桌面浏览器自动隐藏
- 移动端完成界面按内容自适应增高，原尺寸结果图完整显示
- 组件卸载时自动销毁实例

## 演示

按引入方式分类：

| 分类 | 示例 | 说明 | 地址 |
| --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `ShearPhoto.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) |
| Vue 3（CDN） | `index-vue.html` | 页面内 CDN 引入 Vue 3，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) |
| Vue 3（单文件组件） | `index.vue` | 通过 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) |

## 安装

```bash
npm install shearphoto-vue
```

`vue` 需要单独安装，版本要求 `^3.2.0`。

本包只提供 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，不支持 CommonJS `require()`。

## 静态资源

组件运行还需要占位图、特效 Worker 和效果引擎。把包内的 `images/`、`js/` 复制到项目的静态目录：

```bash
mkdir -p public/shearphoto_common
cp -R node_modules/shearphoto-vue/images public/shearphoto_common/
cp -R node_modules/shearphoto-vue/js public/shearphoto_common/
```

然后设置：

```js
const options = {
  //两者都必填：静态资源目录 + 截图接口
  relativeUrl: "/shearphoto_common/",
  uploadUrl: "/shearphoto_common/php/shearphoto.php"
};
```

`relativeUrl` 指向的目录需要包含：

```text
shearphoto_common/
├── images/default.gif
└── js/
    ├── alloyimage.js
    └── effects-worker.js
```

缺少 Worker 时会自动回退到主线程处理特效，功能仍可用，但切换特效会变慢。

## 引入

```js
import { createApp } from "vue";
import ShearPhotoPlugin from "shearphoto-vue";
import "shearphoto-vue/style.css";
import App from "./App.vue";

createApp(App).use(ShearPhotoPlugin).mount("#app");
```

组件用法：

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
  uploadUrl: "shearphoto_common/php/shearphoto.php"
};

function onComplete(serverdata) {
  // serverdata: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }, ...]
  console.log(serverdata);
}

function onReady(instance) {
  console.log("ShearPhoto 实例：", instance);
}

function onError(error) {
  console.error("ShearPhoto 初始化失败：", error);
}
</script>
```

## 参数

所有参数都通过 `:options` 传入。`container` 由组件自动注入，不需要自己传。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `relativeUrl` | `string` | **必填** | 静态资源目录（`images`、`js`），不自动推断，与接口 `uploadUrl` 相互独立 |
| `uploadUrl` | `string` | **必填** | 截图接口地址；插件不做自动拼接，未配置时保存会提示；TP/Laravel 可直接写路由 |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的参数，默认空值不传 |
| `beforeSubmit` | `function \| false` | `false` | 提交前钩子 `(postData, instance)`：`postData` 就是最终提交内容，直接修改即生效，字段与后端接收的一致，包含你的 `extraParams` 字段以及 `ShearPhotoIW`、`ShearPhotoIH`、`ShearPhotoFW`、`ShearPhotoFH`、`ShearPhotoP`、`UpFile`（裁剪后的图片 Blob）；返回 `false` 取消提交 |
| `complete` | `function \| false` | `false` | 截图完成回调 `(serverdata)`；Vue 中通常直接用 `@complete` 事件 |
| `scopeWidth` | `number \| string` | `500` | 可拖动区域宽，传 `"100%"` 占满可用宽度（自动扣除特效栏与预览） |
| `scopeHeight` | `number \| string` | `500` | 可拖动区域高，传 `"100%"` 表示与 `scopeWidth` 等高 |
| `proportional` | `number[]` | `[1, 130, 130]` | `[宽高比例, 截框初始宽, 截框初始高]`；设置比例后高度按宽度自动换算，第三项高度无效 |
| `Min` | `number` | `50` | 截框最小尺寸 |
| `Max` | `number` | `500` | 载入图片的最大初始尺寸 |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局 |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的宽度阈值 |
| `mobileScopeWidth` | `number` | `500` | 移动端编辑区最大宽度，`0` 不限制 |
| `mobileEffectsHeight` | `number` | `500` | 移动端效果栏最大高度，`0` 与编辑区等高 |
| `mobilePreview` | `boolean` | `false` | 移动端是否显示即时预览，默认隐藏 |
| `backgroundColor` | `string` | `"#000"` | 遮罩颜色 |
| `backgroundOpacity` | `number` | `0.6` | 遮罩透明度 |
| `Border` | `number` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细 |
| `BorderStyle` | `string` | `"solid"` | 静态边框样式 |
| `BorderColor` | `string` | `"#09F"` | 静态边框颜色 |
| `HTML5MAX` | `number` | `800` | 截图最大宽/高，`0` 表示不限制 |
| `HTML5Quality` | `number` | `1` | 截图质量，`0-1` |
| `HTML5FilesSize` | `number` | `50` | 选择图片最大多少 M |
| `HTML5Effects` | `boolean` | `true` | 是否开启特效 |
| `HTML5ZIP` | `[number, number] \| false` | `[800, 1]` | 载入前压缩大图 |
| `selectImage` | `boolean` | `true` | 是否显示“选择照片”入口 |
| `camera` | `boolean` | `true` | 是否显示“拍摄照片”入口；页面内摄像头需要 HTTPS 或 localhost |
| `preview` | `number[] \| false` | `[150]` | 预览图宽度数组 |
| `traverse` | `boolean` | `true` | 拖动截框时大图是否跟随移动 |
| `translate3d` | `boolean` | `false` | 是否使用 `translate3d` 移动 |
| `album` | `array \| false` | `false` | 相册数据，格式 `[{ src, url }]`；默认关闭，需要时传入 |

## 移动端与拍照

### 移动端布局

满足 `mobileBreakpoint`（默认 760px，取视口与容器宽度的较小值）即进入移动端布局。

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽 104px；关闭特效时不占宽度 |
| 截图区 | 占满剩余宽度，按 `scopeHeight / scopeWidth` 等比缩放 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认隐藏，`mobilePreview: true` 后显示 |
| 选择入口 | 按剩余数量自动垂直居中；按钮 168×56，间距 40px，降低误触 |
| 完成界面 | 替换编辑区，按内容自适应增高，原尺寸图片完整显示、不滚动、不整屏覆盖 |

窗口尺寸变化或屏幕旋转后会自动重新排版，已载入的图片、旋转和特效都会保留。

### 拍照入口

| 环境 | 表现 |
| --- | --- |
| HTTPS 或 localhost + 支持的浏览器 | 打开页面内摄像头，拍照后直接裁剪 |
| HTTP 局域网 + 手机 | 自动改用系统相机（`<input type="file" capture="environment">`） |
| HTTP + 桌面浏览器 | 自动隐藏拍照入口（浏览器不允许调用摄像头） |
| `camera: false` | 完全隐藏拍照入口；`selectImage: false` 同理隐藏本地选图 |

上线建议配置 HTTPS，页面内摄像头与系统相机降级都能正常工作。

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `complete` | `ShearPhotoResult[]` | 截图成功，返回后端数据 |
| `ready` | `ShearPhotoInstance` | 组件初始化完成 |
| `error` | `Error` | 核心加载或初始化失败 |

`ShearPhotoResult`：

```ts
interface ShearPhotoResult {
  ImgUrl: string;
  ImgName: string;
  ImgWidth: number;
  ImgHeight: number;
}
```

## 方法

通过组件 `ref` 调用：

```js
photoRef.value.save();                 // 保存截图
photoRef.value.rotate("left");         // 向左旋转
photoRef.value.rotate("right");        // 向右旋转
photoRef.value.again();                // 重新选择
photoRef.value.setProportional(3 / 4); // 动态修改比例
```

也可以读取底层实例：

```js
photoRef.value.instance;
```

## 资源和后端

npm 包内包含核心 JS、效果引擎、CSS 和 CSS 背景图（已内联进 `style.css`）。以下资源需要你自己部署：

```text
shearphoto_common/
├─ images/                 # 相册、特效缩略图、默认图等
├─ js/effects-worker.js    # 推荐部署：特效 Worker，切换时不阻塞界面
└─ php/                    # shearphoto.php 等后端
```

把 `shearphoto_common` 放到项目的 `public/` 目录，或者放到 CDN，然后设置：

```js
const options = {
  relativeUrl: "shearphoto_common/",
  uploadUrl: "shearphoto_common/php/shearphoto.php"
};
```

如果你的页面路径不是根目录，`relativeUrl` 要按实际位置调整。

`relativeUrl` 只负责静态资源，后端接口由 `uploadUrl` 单独控制，例如 TP：

```js
const options = {
  relativeUrl: "/static/shearphoto_common/",
  uploadUrl: "/index.php/api/crop"
};
```

静态资源在 CDN、接口在独立服务器时，必须显式设置 `uploadUrl`；跨域时后端需允许 CORS。

后端返回的 `ImgUrl` 如果是 `/uploads/a.jpg` 或完整 URL，会原样使用，不再拼接 `relativeUrl`，方便 TP / Laravel 保存到独立上传目录。

后端要求：

- `shearphoto.php` 负责截图处理
- PHP 上传上限要大于前端 `HTML5FilesSize`
- 前后端不同域时需要配置 CORS

## 特效说明

npm 包已内置效果引擎，第一次点击特效时才动态加载，不会阻塞首屏。

- 优先使用 `relativeUrl + "js/effects-worker.js"`，在 Web Worker 中处理像素，切换特效不阻塞界面。
- 没有 Worker 文件或浏览器不支持时，自动回退到主线程引擎。
- Vue：包内的 `loadEffects()` 负责加载主线程回退引擎，不需要手动引入脚本。
- 原生 `index.html`：没有 Worker 时，核心会从 `relativeUrl + "js/alloyimage.js"` 加载。
- 已使用过的特效会走缓存，再次切换会明显更快。

如果不使用特效，设置：

```js
const options = {
  HTML5Effects: false
};
```

## SSR

组件本身可以在 SSR 中导入，核心 `ShearPhoto.js` 会在组件挂载后动态加载，不会在服务端访问 `window`。

如果使用 Nuxt 等框架，建议仍然使用客户端渲染：

```vue
<ClientOnly>
  <ShearPhoto :options="options" />
</ClientOnly>
```

## 浏览器支持

现代浏览器（Chrome、Edge、Firefox、Safari、Android WebView），不再支持 IE。

实现细节：

- 核心保持 ES5 语法，旧内核不会因语法解析失败导致插件不可用；
- `Promise` 仅特效回退需要，没有 `Promise` 时直接主线程同步处理；
- Web Worker、OffscreenCanvas 为可选增强，失败自动回退主线程；
- CSS 对 `display: contents`、Grid、`aspect-ratio`、flex `gap` 都有降级兜底。

## 开发与发布

```bash
npm install
npm run build

npm login --registry=https://registry.npmjs.org/
npm publish --registry=https://registry.npmjs.org/
```

`npm run build` 会先把主项目的 `shearphoto_common/js/ShearPhoto.js`、CSS 和图片同步到包内，再执行 Vite 构建。

如果本机 npm 配置的是淘宝镜像，发布时请显式加上 `--registry=https://registry.npmjs.org/`，否则可能出现证书过期或登录失败。

发布前请确认：

- `package.json` 的 `name` 是否可用（当前为 `shearphoto-vue`）
- `version` 是否正确
- `LICENSE` 和 `license` 字段是否已填写（当前为 MIT）
- 是否已执行 `npm run build`

## License

MIT License，Copyright (c) 2026 明哥（大头仔）。

- 开发：明哥（大头仔）
- 联系方式：QQ 399195513
- 版本：ShearPhoto 3.0

二次开发请保留源码内的版权注释。
