# shearphoto

ShearPhoto 3.0 正式版的 Vue 3 插件封装，支持头像裁剪、旋转、HTML5 本地切图、压缩和上传。

在线演示：<https://mingge8888.github.io/shearphoto/>

- Vue 3
- 原生 `index.html` 仍然可以直接使用 `ShearPhoto.js`
- npm 包内包含核心 JS、效果引擎、CSS，以及 `images/`、`js/` 静态资源
- 特效优先在 Web Worker 中处理，不阻塞界面
- 容器或视口宽度 ≤ 760px 时自动收缩编辑区，截图效果固定在左侧，可通过 `mobile` / `mobileBreakpoint` 调整
- 三个选择入口按剩余数量自动居中，按钮间距最大 40px，移动端误触更少
- 拍照入口按环境自动选择页面内摄像头或系统相机，HTTP 桌面浏览器自动隐藏
- 移动端完成界面按内容自适应增高，原尺寸结果图完整显示
- 组件卸载时自动销毁实例

## 演示

按引入方式分类：

| 分类 | 示例 | 说明 | 地址 |
| --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `ShearPhoto.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) |
| Vue 3（浏览器 ESM） | `index-vue.html` | 页面内通过 importmap 引入本地 Vue 运行文件，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) |
| Vue 3（单文件组件） | `index.vue` | 通过 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) |

## 安装

```bash
npm install shearphoto
```

`vue` 不随包内置，项目需要提供 Vue 3；peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`），当前演示项目使用 3.5.47。npm 7+ 通常会自动安装 peer 依赖。

本包只发布 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，推荐用 `import`；Node 22.12+ 的 `require()` 可以加载，但拿到的是模块命名空间，旧版 Node 和部分打包器不保证，因此不把 CommonJS 作为支持用法。

## 静态资源

`relativeUrl` 指向的静态目录需要包含：

```text
shearphoto_common/static/
├── images/                # Logo 图（插件样式已全部内联，不再需要）
└── js/
    ├── alloyimage.js
    ├── effects-worker.js
    ├── heic2any.min.js
    └── modern-gif.min.js
```

缺少 Worker 时会自动回退到主线程处理特效，功能仍可用，但切换特效会变慢。

然后设置：

```js
const options = {
  //静态资源目录必填
  relativeUrl: "/shearphoto_common/static/",
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  outputSizes: [250, 100, 50],
  //截图接口保存时必填（默认 Java 演示接口）
  uploadUrl: "/api/shearphoto"
};
```

## 相册模块

包内自带一份示例相册（8 张图），不用复制任何图片文件：

```js
import { album, loadPhoto } from "shearphoto/album";

const options = {
  // …其它参数
  album: album // 清单里只有小缩略图，点到哪张才按需加载那张原图
};

// 也可以在外部按钮里按需取某张原图的地址
loadPhoto("3").then(function (url) {
  photoRef.value.load(url);
});
```

`album` 的每一项是 `{ src, url }`：`src` 是小缩略图 data URI，`url` 是函数，点击时才 `import` 对应模块并把 base64 转成 data URI（插件相册的 `url` 支持函数 / Promise）。原生 ESM 页面同样可以直接 `import` 这个模块；打包器里每张原图会被拆成按需加载的独立 chunk。

## 引入

```js
import { createApp } from "vue";
import ShearPhotoPlugin from "shearphoto";
import "shearphoto/style.css";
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
  relativeUrl: "shearphoto_common/static/",
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  outputSizes: [250, 100, 50],
  uploadUrl: "/api/shearphoto"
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

> `options` 只在组件挂载时用于初始化，修改不会自动重建实例；需要整体生效请重新挂载组件。`extraParams` 以对象引用传入，原地修改会在下一次内置保存时读取。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `relativeUrl` | `string` | **必填** | 静态资源目录（`images`、`js`），不自动推断，与接口 `uploadUrl` 相互独立 |
| `uploadUrl` | `string` | 保存时必填 | 截图接口地址；插件不做自动拼接，不配置也能初始化和裁剪，但点击保存会提示；TP/Laravel 可直接写路由；`localSave: true` 时不需要 |
| `localSave` | `boolean` | `false` | 脱离后端：`true` 时截图不发送后端，直接生成本地 Blob 地址，并照常触发 `beforeSubmit`、`complete` 和完成界面 |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的参数，默认空值不传 |
| `beforeSubmit` | `function \| false` | `false` | 提交前钩子 `(postData, instance)`：`postData` 就是最终提交内容，直接修改即生效，只包含你的 `extraParams` 字段和 `upImg`（单张为 Blob，多张为 Blob 数组，按 `outputSizes` 顺序）；返回 `false` 取消提交 |
| `afterLoad` | `function \| false` | `false` | 载入图片后的钩子 `(image, instance)`；返回新的图片地址 / `Blob` / `File` / `Image` 可替换图片，返回原图或空则继续 |
| `complete` | `function \| false` | `false` | 截图完成回调 `(serverdata)`；内置完成界面默认显示，返回 `false` 可跳过并保留底部工具栏；Vue 中通常直接用 `@complete` 事件 |
| `onError` | `function \| false` | `false` | 载入图片失败或保存截图失败时触发 `(error, instance)`；`error` 包含 `type`、`code`、`message`、`detail`，错误码与示例见主项目 README 的“onError”章节 |
| `scopeWidth` | `number \| string` | `500` | 可拖动区域宽，传 `"100%"` 占满可用宽度（自动扣除特效栏与预览） |
| `scopeHeight` | `number \| string` | `500` | 可拖动区域高，传 `"100%"` 表示与 `scopeWidth` 等高 |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[宽高比例, 截框初始宽, 截框初始高]`；宽/高可传 `"37%"` 表示截图区宽度的 37%，并随截图区宽度响应式变化；设置比例后高度按宽度自动换算，第三项高度无效 |
| `Min` | `number` | `50` | 截框最小尺寸 |
| `Max` | `number \| "auto"` | `"auto"` | 编辑工作图最大尺寸：数字为最长边上限（不放大）；`"auto"` 在不超过截图区的前提下取最大尺寸，并随视口变化自动调整 |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局 |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的宽度阈值 |
| `mobileAllowResize` | `boolean \| "auto"` | `false` | 移动端是否允许拉伸截框；默认 `false`：8 个拉伸手柄消失，截框只能整体拖动；显式 `true` 显示手柄；`"auto"` 跟随全局 `allowResize`；不影响双指缩放（双指缩放由 `mobilePinch` 控制） |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | 移动端截框是否圆形显示；默认 `"auto"` 跟随全局 `roundCrop`，显式 `true` / `false` 时移动端优先 |
| `mobilePinch` | `boolean` | `true` | 移动端是否启用双指缩放截框；`false` 时双指手势不再缩放 |
| `mobileScopeWidth` | `number` | `0` | 移动端编辑区最大宽度，`0` 不限制 |
| `mobileScopeHeight` | `number` | `0` | 移动端编辑区最大高度，`0` 只受视口高度限制 |
| `mobileEffectsHeight` | `number` | `500` | 移动端效果栏最大高度，`0` 与编辑区等高 |
| `mobilePreview` | `boolean` | `false` | 移动端是否显示即时预览，默认隐藏 |
| `backgroundColor` | `string` | `"#000"` | 遮罩颜色 |
| `backgroundOpacity` | `number` | `0.7` | 遮罩透明度 |
| `Border` | `number` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细 |
| `BorderStyle` | `string` | `"solid"` | 静态边框样式 |
| `BorderColor` | `string` | `"#09F"` | 静态边框颜色 |
| `HTML5Quality` | `number` | `1` | 截图质量，`0-1`；仅 JPEG / WebP 生效，PNG 无损忽略；PNG / WebP 输出保留透明通道，JPEG 及强制转 JPEG 的格式自动铺白 |
| `HTML5FilesSize` | `number` | `50` | 选择图片最大多少 M |
| `saveImgType` | `"auto" \| "jpg" \| "png" \| object` | `"auto"` | 保存输出格式：`"auto"` 跟随源格式；`"jpg"` / `"png"` 全部强制；也可传对象按源格式映射，如 `{ gif: "jpg", png: "jpg", "*": "auto" }`，`"*"` 表示未列出的其它格式且可写 `"auto"` 表示跟随系统，精确匹配优先。值只认 jpg / png / auto，其它值忽略；PNG 透明通道保留，转 JPG 时透明区域铺白；GIF 被强制为静态格式时不走 GIF 模块，取第一帧 |
| `imageTypes` | `string[] \| string \| false` | 全部已支持类型 | 允许导入的图片类型，如 `["jpg","png","heic"]`；默认是插件已支持的全部类型，内置选图 `accept` 自动跟随；`false` 表示不启用自定义扩展名白名单，但仍会校验图片类型 |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | 从 `imageTypes` 中排除的类型，如 `["gif"]`；排除后内置选图、`loadFile`、`run` 都不允许该类型 |
| `outputSizes` | `number[] \| number \| string` | **必填** | **必填。** 输出尺寸上限：每项对应一张图的宽和高上限，`0` 表示该张不限制，数组写几项就生成几张（不限数量，如 `[250, 100, 50, 40]` 生成 4 张），例如 `[250, 100]` 只生成并上传 2 张；传数字时等同只输出一张，例如 `200` 等同 `[200]`；各档目标尺寸独立计算，和顺序无关，只有尺寸完全相同时才复用；GIF 也按此数组生成对应数量的动画 GIF |
| `HTML5Effects` | `boolean` | `true` | 是否显示特效栏；设为 `false` 仍可通过 `applyEffect` / `ApplyEffect` 外部调用特效，保存时先把特效应用到整张原图，再按 `baseTier` 裁基准档并缩放其他档位 |
| `HTML5ZIP` | `[number, number] \| false` | `[1200, 1]` | 载入前压缩大图，仅影响编辑预览；GIF 会逐帧缩放后重新编码并保留动画，但压缩图仅用于预览；截图输出仍以压缩前的原图为基准（GIF 读取原 GIF）；URL 导入和桌面 H5 拍照同样尝试压缩，失败回退直连；只有实际压缩 / 重编码时才生成 `blob:` 预览，未压缩保留原地址；`false` 表示不压缩 |
| `baseTier` | `"output" \| "native"` | `"output"` | 最大档基准：`"output"` 以最大实际输出档为基准，其余档从它缩放；`"native"` 以原图裁剪区原生尺寸为基准，其余档从原生最大档缩放 |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | 选择图片入口：`false` 隐藏；字符串只改按钮文案；对象可同时设置 `show`（显隐）和 `text`（文案） |
| `camera` | `boolean \| string \| { show, text }` | `true` | 拍摄照片入口：`false` 隐藏；字符串只改按钮文案；对象可同时设置 `show` 和 `text`。HTTP 桌面浏览器或浏览器不支持 `getUserMedia` 时也会自动隐藏，详细请看[摄像头拍照](#拍照入口) |
| `hideSaveAndAgain` | `boolean` | `false` | 初始化时移除底部工具栏的“重新选择”“保存截图”按钮节点，适合由外部界面接管保存 / 重选 |
| `hideRotateAndZoom` | `boolean` | `false` | 初始化时移除底部工具栏的左右旋转按钮和整组缩放条（含两侧放大镜），适合由外部界面接管旋转 / 缩放 |
| `preview` | `number[] \| false` | `[150]` | 预览图宽度数组 |
| `previewRound` | `boolean` | `false` | 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；保存后的截图完成界面同步圆形显示 |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | 移动端预览是否圆形显示；默认 `"auto"` 跟随全局 `previewRound`，显式 `true` / `false` 时移动端优先 |
| `allowResize` | `boolean` | `true` | 是否允许拖动 8 个手柄拉伸截框；`false` 时 8 个拉伸手柄消失，截框只能整体拖动 |
| `roundCrop` | `boolean` | `false` | 截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，四角手柄隐藏；比例非 1:1 时显示为椭圆；只影响编辑界面，不影响 `previewRound` 的预览形状 |
| `loadTip` | `boolean` | `true` | 导入图片成功后是否显示“可以拖动或拉伸蓝边框进行截图”提示；`false` 时不显示 |
| `traverse` | `boolean` | `true` | 拖动截框时大图是否跟随移动 |
| `translate3d` | `boolean` | `false` | 是否使用 `translate3d` 移动 |
| `album` | `array \| { list, text, title, show } \| false` | `false` | 相册数据，格式 `[{ src, url }]`；也可用 `{ list, text, title, show }` 把相册数据、按钮文案、弹窗标题和显隐放在同一个参数里；默认关闭，需要时传入 |

### 最大档基准 `baseTier`

`baseTier` 控制其他档位从哪个尺寸缩放，默认 `"output"`：

- `"output"`：原图裁剪区先缩到最大的实际输出档，再输出其他档；内存和耗时更低，适合头像、缩略图和 GIF。
- `"native"`：原图裁剪区先裁到原生尺寸，再输出其他档；小档少一次重采样，清晰度略高，但大图和 GIF 多帧更耗内存。

有特效时先对整张原图应用特效，再按 `baseTier` 裁基准档。输出顺序和复用规则不受该参数影响。

## 移动端与拍照

### 移动端布局

满足 `mobileBreakpoint`（默认 760px，取视口与容器宽度的较小值）即进入移动端布局。

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽 104px；关闭特效时不占宽度 |
| 截图区 | 占满剩余宽度，按 `scopeHeight / scopeWidth` 等比缩放 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认隐藏，`mobilePreview: true` 后显示 |
| 选择入口 | 按剩余数量自动垂直居中；按钮 168×56，间距随屏幕宽度自适应（最大 40px），降低误触 |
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

拍照入口不显示时，按顺序排查：

1. `camera: false`：代码里主动关闭了拍照功能；
2. 桌面浏览器使用 HTTP（非 `localhost` / `127.0.0.1`）：浏览器禁止 `getUserMedia`，入口会自动隐藏；
3. 浏览器不支持 `navigator.mediaDevices.getUserMedia`：入口会自动隐藏；
4. 手机使用 HTTP：入口会改用系统相机，不显示页面内摄像头界面；
5. 权限被拒绝或设备没有摄像头：点击拍照后才会提示，入口本身不一定隐藏。

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `complete` | `ShearPhotoResult[]` | 截图成功，返回后端数据 |
| `ready` | `ShearPhotoInstance` | 组件初始化完成 |
| `error` | `Error` | 核心加载或初始化失败 |

> 图片载入失败、保存截图失败不走 `@error`，而是使用 `options.onError`；两者含义不同，可同时配置。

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
photoRef.value.load("photo/3.jpg"); // 按地址导入，地址原样加载
photoRef.value.loadFile(file);           // 外部 input 的 File 导入，支持 HEIC / GIF 动画 / AVIF / JXL / APNG / BMP 等
photoRef.value.zoom(1.2);                // 放大 20%
photoRef.value.applyEffect("美肤");      // 调用截图特效
photoRef.value.rotate("left");         // 向左旋转
photoRef.value.rotate("right");        // 向右旋转
photoRef.value.again();                // 重新选择
photoRef.value.setProportional(3 / 4); // 动态修改比例
photoRef.value.showTip("图片已保存", { duration: 3000 }); // 插件顶部提示
photoRef.value.hideTip();              // 按原动画收起顶部提示
```

也可以读取底层实例：

```js
photoRef.value.instance;
```

## 资源和后端

npm 包内包含核心 JS、效果引擎、CSS 和 CSS 背景图（已内联进 `style.css`）。以下资源需要你自己部署：

```text
shearphoto_common/
├─ static/                 # 部署到 public/shearphoto_common/static/
│  ├─ images/              # 相册、特效缩略图、默认图等
│  └─ js/
│     ├─ effects-worker.js    # 推荐部署：特效 Worker，切换时不阻塞界面
│     ├─ alloyimage.js        # 特效引擎，首次使用特效时按需加载
│     ├─ heic2any.min.js      # HEIC / HEIF 解码器，首次导入时按需加载
│     └─ modern-gif.min.js    # GIF 动画编解码，使用 GIF 特效或保存时按需加载
└─ server/                 # 后端示例（Java 默认，Python / Node.js / Go / PHP / C# 可选）
   ├─ java/                # Spring Boot 接口
   ├─ python/              # Python 标准库接口
   ├─ node/                # Node.js 内置模块接口
   ├─ go/                  # Go 标准库接口
   ├─ php/                 # shearphoto.php 等 PHP 接口
   ├─ csharp/              # ASP.NET Core 8 接口
   └─ aspx/                # .NET Framework 4.8 的 WebForms 接口
```

默认演示后端是 Java（Spring Boot，59527，接口 `/api/shearphoto`）；Python 版在 `server/python`、Node.js 版在 `server/node`、Go 版在 `server/go`、C# 版在 `server/csharp`（同一接口地址和端口，Python 需 3.8+、Node.js 需 22.12+、Go 需 1.20+、C# 需 .NET 8 SDK，都不需要第三方依赖），PHP 版保留在 `server/php`，需要系统 PHP；`server/aspx` 是 .NET Framework 4.8 的 WebForms 版，接口 `/ShearPhotoUpload.aspx`，只能在 Windows + IIS 上运行。`server/` 是仓库示例，不随 npm 包发布。

把 `shearphoto_common/static` 放到项目的 `public/shearphoto_common/static` 目录，或者放到 CDN，然后设置：

```js
const options = {
  relativeUrl: "shearphoto_common/static/",
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  outputSizes: [250, 100, 50],
  uploadUrl: "/api/shearphoto"
};
```

如果你的页面路径不是根目录，`relativeUrl` 要按实际位置调整。

`relativeUrl` 只负责静态资源，后端接口由 `uploadUrl` 单独控制，例如 TP：

```js
const options = {
  relativeUrl: "/static/shearphoto_common/",
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  outputSizes: [250, 100, 50],
  uploadUrl: "/index.php/api/crop"
};
```

静态资源在 CDN、接口在独立服务器时，必须显式设置 `uploadUrl`；跨域时后端需允许 CORS。

后端返回的 `ImgUrl` 如果是 `/uploads/a.jpg` 或完整 URL，内置完成界面会原样使用，不再拼接 `relativeUrl`；相对路径则会以 `relativeUrl` 为基准解析。`complete` 回调 / 事件拿到的 `serverdata` 始终保持后端返回的原样。

后端要求：

- Java 后端负责校验图片真实格式、大小、宽高和比例，然后原样保存；任意一张不合格会整批拒绝，不保存部分文件，并返回是第几张图片、具体什么错误（Python / Node.js / Go / PHP / C# 后端逻辑与之一致）
- 多尺寸时前端会提交 `upImg[]`；`upMaxWH` 用数组写法时，数组长度就是单次最多接收数量
- `uploadMaxSize` 针对截图输出图，演示配置为 5MB；前端 `HTML5FilesSize` 默认 50MB，限制选择原图的大小，按实际需求调整即可
- 前后端不同域时需要配置 `cors`
- 设置 `localSave: true` 时可以完全跳过以上后端要求，截图直接在浏览器本地生成并通过 `complete` 返回 Blob 数组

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

## License

MIT License，Copyright (c) 2026 明哥（大头仔）。

- 开发：明哥（大头仔）
- 联系方式：QQ 399195513
- 版本：shearphoto 3.0.3

二次开发请保留源码内的版权注释。
