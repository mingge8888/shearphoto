# shearphoto

shearphoto 3.0 正式版的 Vue 3 插件封装，支持头像裁剪、旋转、HTML5 本地切图、压缩和上传。

在线演示：<https://mingge8888.github.io/shearphoto/>

- Vue 3
- 原生 `index.html` 仍然可以直接使用 `shearphoto.js`
- npm 包内包含核心、全部运行时模块（动态 import 按需加载）与样式，装完即用
- 特效优先在 Web Worker 中处理，不阻塞界面
- 视口宽度 ≤ 760px 时自动收缩编辑区，截图效果固定在左侧，可通过 `mobile` / `mobileBreakpoint` 调整
- 三个选择入口按剩余数量自动居中，按钮间距最大 40px，移动端误触更少
- 拍照入口按环境自动选择页面内摄像头或系统相机，HTTP 桌面浏览器自动隐藏
- 移动端完成界面按内容自适应增高，原尺寸结果图完整显示
- 组件卸载时自动销毁实例

## 演示

按引入方式分类：

| 分类 | 示例 | 说明 | 地址 |
| --- | --- | --- | --- |
| 原生 `<script>` | `index.html` | 直接引入 `shearphoto.js`，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index.html) |
| ESM 模块化 | `index-module.html` | `<script type="module">` 引入，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-module.html) |
| Vue 3（浏览器 ESM） | `index-vue.html` | 页面内通过 importmap 引入本地 Vue 运行文件，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/index-vue.html) |
| Vue 3（单文件组件） | `index.vue` | 通过 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) |

## 安装

```bash
npm install shearphoto
```

`vue` 不随包内置，项目需要提供 Vue 3；peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`），当前演示项目使用 3.5.47。npm 7+ 通常会自动安装 peer 依赖。

本包只发布 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，推荐用 `import`；入口执行时依赖浏览器 `window` 和 DOM，不支持在 Node 中直接加载，也不支持 CommonJS `require()`。

## 运行时模块

npm 用户不需要任何部署：特效、GIF、HEIC、UA 设备判断与语言包都由包内动态 `import()` 按需加载，地址由打包器决定。
特效 Worker 同样随包自带，构建时由打包器随包复制为静态资源，运行时用同源文件 URL 自动创建，不需要部署 Worker 文件或做任何额外配置；浏览器不支持或 Worker 加载失败时会自动回退主线程。
`pluginUrl` 只在原生 `<script>` 引入 `shearphoto.js` 时才需要，默认 `"shearphoto-plugin"`（相对核心 JS 所在目录解析）；插件包、Worker 与语言包文件名都写死在该目录下，也可写根路径或 CDN 地址。

原生用法需要的目录结构：

```text
core/shearphoto-plugin/
├── shearphoto-effects.js
├── shearphoto-gif.js
├── shearphoto-heic.js
├── shearphoto-ua.js
└── lang/                  # 外挂语言包 <code>.mjs
```

然后设置：

```js
const options = {
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  saveImgDimension: [250, 100, 50],
  //截图接口保存时必填（默认 Java 演示接口）
  uploadUrl: "/api/shearphoto"
};
```

## 引入

全局注册插件：

```js
import { createApp } from "vue";
import shearphotoplugin from "shearphoto";
import App from "./App.vue";

createApp(App).use(shearphotoplugin).mount("#app");
```

也可以只命名导入组件，不使用插件注册（样式与 Worker 仍自动生效）：

```js
import { shearphoto } from "shearphoto";
```

组件用法：

```vue
<template>
  <shearphoto
    ref="photoRef"
    :options="options"
    @complete="onComplete"
    @ready="onReady"
    @error="fail"
  />
</template>

<script setup>
import { ref } from "vue";

const photoRef = ref(null);

const options = {
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/shearphoto"
};

function onComplete(serverdata) {
  // serverdata: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }, ...]
  console.log(serverdata);
}

function onReady(instance) {
  console.log("shearphoto 实例：", instance);
}

function fail(error) {
  console.error("shearphoto 初始化失败：", error);
}
</script>
```

## 样式

默认不需要手动引入：核心首次 `init` 时把内置样式注入 `<style id="shearphoto-style">`，装完即用。

想让打包器统一处理样式（外链 CSS、构建期压缩、缓存指纹），改成显式引入，并关闭运行时注入：

```js
// main.js
import "shearphoto/shearphoto.css";
```

```js
// options
{
  injectCss: false
}
```

两种方式二选一，同时使用会让同一份样式加载两次。

## 参数

所有参数都通过 `:options` 传入。`container` 由组件自动注入，不需要自己传。

> `options` 只在组件挂载时用于初始化，修改不会自动重建实例；需要整体生效请重新挂载组件。`extraParams` 以对象引用传入，原地修改会在下一次内置保存时读取。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `pluginUrl` | `string` | `"shearphoto-plugin"` | 运行时模块目录（effects / gif / heic / ua / worker / lang），插件包、Worker 与语言包文件名都固定写死在该目录下并直接拼在它后面；相对核心 JS 所在目录解析（默认解析到核心同级 shearphoto-plugin/），也可写根路径或 CDN 地址 |
| `injectCss` | `boolean` | `true` | 第一次 `init` 时把内置样式注入 `<style id="shearphoto-style">`，无需再引入 `shearphoto.css`；页面已自行引入样式时传 `false` |
| `uploadUrl` | `string` | 保存时必填 | 截图接口地址；插件不做自动拼接，不配置也能初始化和裁剪，但点击保存会提示；TP/Laravel 可直接写路由；`localSave: true` 时不需要 |
| `localSave` | `boolean` | `false` | 脱离后端：`true` 时截图不发送后端，直接生成本地 Blob 地址，并照常触发 `beforeSubmit`、`complete` 和完成界面 |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的参数，默认空值不传 |
| `beforeSubmit` | `function \| false` | `false` | 提交前钩子 `(postData, instance)`：`postData` 就是最终提交内容，直接修改即生效，只包含你的 `extraParams` 字段和 `upImg`（单张为 Blob，多张为 Blob 数组，按 `saveImgDimension` 顺序）；截图生成后即触发，未配置 `uploadUrl` 且未开启 `localSave` 时也会先触发再以 `SAVE_NO_UPLOAD_URL` 中止；返回 `false` 取消提交，实例事件 `photo.on("beforeSubmit", fn)` 返回 `false` 同样取消提交（不再执行该 option） |
| `afterLoad` | `function \| false` | `false` | 图片载入并在截图区显示后的钩子 `(image, instance)`；`image` 是当前截图区实际显示的图片（开启 `loadImgZip` 压缩或双图模式时为预览图，原图请取 `cropChange` 的 `image.originalPackage`）；不能替换图片；事件监听器或 `init` 里的 option 返回 `false` 会中止本次加载，回到初始界面并释放已加载的图片资源 |
| `cropChange` | `function \| false` | `false` | 截图框变化钩子 `(crop, image)`：截框拖动、拉伸、图片缩放、旋转、切换特效 / 恢复原图、修改比例、布局变化时触发；`crop` 为相对图片显示区域的截框坐标/宽高；`image` 包含基准画布裁剪数据 `cropWidth`、`cropHeight`、`cropX`、`cropY`、`originalWidth`、`originalHeight`、当前 `effectName`、`rotate`，以及原样带出的 `previewPackage`、`originalPackage`（原内存引用，不复制） |
| `complete` | `function \| false` | `false` | 截图完成回调 `(serverdata)`；后端返回成功的图片数据后触发，`localSave: true` 本地保存成功后同样触发；保存失败只走 `fail`，不触发 `complete`；内置完成界面默认显示，返回 `false` 可跳过并保留底部工具栏；Vue 中通常直接用 `@complete` 事件 |
| `fail` | `function \| false` | `false` | 载入图片失败或保存截图失败时触发 `(error, instance)`；`error` 包含 `type`、`code`、`message`、`detail`，错误码与示例见主项目 README 的“fail”章节 |
| `scopeWidth` | `number \| string` | `500` | PC 编辑区宽度；可写数字、百分比或 `"auto"`，百分比以挂载容器宽度为基准，`"auto"` 等价 `"100%"` |
| `scopeHeight` | `number \| string` | `500` | PC 编辑区高度（sh）。百分比或 `"auto"` 直接取当前截框实际宽度的百分比（`"auto"` 等同 `"100%"`）；当 sh 与 `scopeWidth`（sw）都是固定数值时，按 `sh / sw` 的比例随当前截框实际宽度换算；当 sh 为固定数值而 `scopeWidth`（sw）为百分比 / `"auto"` 时，高度直接取 sh 的参数值，不做上限限制 |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[宽高比例, 截框初始宽, 截框初始高]`；宽/高可传 `"37%"` 表示截图区宽度的 37%，并随截图区宽度响应式变化；设置比例后高度按宽度自动换算，第三项高度无效 |
| `min` | `number` | `50` | 截框最小尺寸 |
| `max` | `number \| "auto"` | `"auto"` | 编辑工作图最大尺寸：数字为最长边上限（不放大）；`"auto"` 在不超过截图区的前提下取最大尺寸，并随视口变化自动调整 |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局 |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的视口宽度阈值 |
| `forceDevice` | `"auto" \| "mobile" \| "pc"` | `"auto"` | 强制设备：`"auto"` 按视口宽度自动判断；`"mobile"` 强制手机端布局；`"pc"` 强制 PC 布局；强制值优先于 `mobile: false` |
| `mobileIsStretchCrop` | `boolean \| "auto"` | `false` | 移动端是否允许拉伸截框；默认 `false`：8 个拉伸手柄消失，截框只能整体拖动；显式 `true` 显示手柄；`"auto"` 跟随全局 `isStretchCrop`；不影响双指缩放（双指缩放由 `mobilePinch` 控制） |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | 移动端截框是否圆形显示；默认 `"auto"` 跟随全局 `roundCrop`，显式 `true` / `false` 时移动端优先 |
| `mobilePinch` | `boolean` | `true` | 移动端是否启用双指缩放截框；`false` 时双指手势不再缩放 |
| `mobileScopeWidth` | `number \| string` | `"100%"` | 移动端编辑区宽度；与 `scopeWidth` 完全同一套逻辑，默认铺满容器，只影响移动端；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景 |
| `mobileScopeHeight` | `number \| string` | `"100%"` | 移动端编辑区高度；与 `scopeHeight` 同一套逻辑：百分比或 `"auto"` 取当前截框实际宽度的百分比，sh 与 `mobileScopeWidth` 都是固定数值时按 `sh / sw` 比例换算，sh 为固定数值而 sw 为百分比 / `"auto"` 时直接取 sh 参数值且不做上限限制；默认 `100%` 即与截框同宽的正方形；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景；只影响移动端 |
| `mobilePreview` | `"auto" \| false \| number \| string \| (number \| string \| [number \| string, number \| string])[]` | `false` | 移动端专用预览：默认 `false` 关闭移动端预览（PC 不受影响）；设为 `"auto"` 才跟随全局 `preview`；数字 / 百分比 / `[宽, 高]` / 数组规则与 `preview` 一致 |
| `mobileIsEffects` | `boolean \| "auto"` | `"auto"` | 移动端是否启用截图左侧特效栏；默认 `"auto"` 跟随全局 `isEffects`，显式 `true` / `false` 时移动端优先；`false` 时不显示特效栏、不占布局宽度，仍可通过 `applyEffect` / `ApplyEffect` 外部调用特效 |
| `backgroundColor` | `string` | `"#000"` | 遮罩颜色 |
| `backgroundOpacity` | `number` | `0.7` | 遮罩透明度 |
| `Border` | `number` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细 |
| `BorderStyle` | `string` | `"solid"` | 静态边框样式 |
| `BorderColor` | `string` | `"#09F"` | 静态边框颜色 |
| `saveImgQuality` | `number` | `0.95` | 截图质量，`0-1`；仅 JPEG / WebP 生效，PNG 无损忽略；PNG / WebP 输出保留透明通道，JPEG 及强制转 JPEG 的格式自动铺白 |
| `selectImgSize` | `number` | `50` | 选择图片最大多少 M |
| `saveImgType` | `"auto" \| "jpg" \| "png" \| object` | `"auto"` | 保存输出格式：`"auto"` 跟随源格式；`"jpg"` / `"png"` 全部强制；也可传对象按源格式映射，如 `{ gif: "jpg", png: "jpg", "*": "auto" }`，`"*"` 表示未列出的其它格式且可写 `"auto"` 表示跟随系统，精确匹配优先。值只认 jpg / png / auto，其它值忽略；PNG 透明通道保留，转 JPG 时透明区域铺白；GIF 被强制为静态格式时不走 GIF 模块，取第一帧 |
| `imageTypes` | `string[] \| string \| false` | 全部已支持类型 | 允许导入的图片类型，如 `["jpg","png","heic"]`；默认是插件已支持的全部类型，内置选图 `accept` 自动跟随；`false` 表示不启用自定义扩展名白名单，但仍会校验图片类型 |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | 从 `imageTypes` 中排除的类型，如 `["gif"]`；排除后内置选图、`loadFile`、`run` 都不允许该类型 |
| `saveImgDimension` | `number[] \| number \| string` | **必填** | **必填。** 输出尺寸上限：每项对应一张图的宽和高上限，`0` 表示该张不限制，数组写几项就生成几张（不限数量，如 `[250, 100, 50, 40]` 生成 4 张），例如 `[250, 100]` 只生成并上传 2 张；传数字时等同只输出一张，例如 `200` 等同 `[200]`；各档目标尺寸独立计算，和顺序无关，只有尺寸完全相同时才复用；GIF 也按此数组生成对应数量的动画 GIF |
| `isEffects` | `boolean` | `true` | 是否启用截图左侧特效栏（PC）；设为 `false` 仍可通过 `applyEffect` / `ApplyEffect` 外部调用特效，保存静态图时默认先按 `baseTier` 裁基准档再加特效（`effectCropOrder: "effect-first"` 可保留整张原图先加特效再裁基准档的旧行为）；移动端开关见 `mobileIsEffects` |
| `effectsWidth` | `number \| string` | `"auto"` | 特效栏宽度；默认 `"auto"`：不写固定宽度，由特效名内容自动撑开（不是 100%）；数字为像素，百分比以挂载容器宽度为基准；宽度上限为挂载容器宽度的 20%，过窄时标题和特效名省略，不溢出截图区 |
| `loadImgZip` | `[number, number] \| false` | `[1200, 0.9]` | 载入前压缩大图，仅影响编辑预览；GIF 会逐帧缩放后重新编码并保留动画，但压缩图仅用于预览；截图输出仍以压缩前的原图为基准（GIF 读取原 GIF）；URL 导入和桌面 H5 拍照同样尝试压缩，失败回退直连；只有实际压缩 / 重编码时才生成 `blob:` 预览，未压缩保留原地址；`false` 表示不压缩 |
| `baseTier` | `"output" \| "native"` | `"output"` | 最大档基准：`"output"` 以最大实际输出档为基准，其余档从它缩放；`"native"` 以原图裁剪区原生尺寸为基准，其余档从原生最大档缩放 |
| `effectCropOrder` | `"crop-first" \| "effect-first"` | `"crop-first"` | 保存静态图时特效与基准档裁剪的先后顺序：`"crop-first"`（默认）先按 `baseTier` 裁出基准档再在基准档上应用特效；`"effect-first"` 先对整张原图应用特效再裁基准档；其他档统一从基准档缩放 |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | 选择图片入口：`false` 隐藏；字符串只改按钮文案；对象可同时设置 `show`（显隐）和 `text`（文案） |
| `camera` | `boolean \| string \| { show, text }` | `true` | 拍摄照片入口：`false` 隐藏；字符串只改按钮文案；对象可同时设置 `show` 和 `text`。HTTP 桌面浏览器或浏览器不支持 `getUserMedia` 时也会自动隐藏，详细请看[摄像头拍照](#拍照入口) |
| `hideSaveAndAgain` | `boolean` | `false` | 初始化时移除底部工具栏的“重新选择”“保存截图”按钮节点，适合由外部界面接管保存 / 重选 |
| `hideRotateAndZoom` | `boolean` | `false` | 初始化时移除底部工具栏的左右旋转按钮和整组缩放条（含两侧放大镜），适合由外部界面接管旋转 / 缩放 |
| `preview` | `number \| string \| (number \| string \| [number \| string, number \| string])[] \| false` | `[150]` | 预览尺寸：数字为正方形，`[宽, 高]` 为矩形，`"10%"` 宽高都按挂载容器宽度计算；非数组直接写数字或百分比时视为一张正方形预览；预览先上下排，一列超过截图区高度时换右侧新列，移动端同样在右侧 |
| `previewRound` | `boolean` | `false` | 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；保存后的截图完成界面同步圆形显示 |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | 移动端预览是否圆形显示；默认 `"auto"` 跟随全局 `previewRound`，显式 `true` / `false` 时移动端优先 |
| `isStretchCrop` | `boolean` | `true` | 是否允许拖动 8 个手柄拉伸截框；`false` 时 8 个拉伸手柄消失，截框只能整体拖动 |
| `roundCrop` | `boolean` | `false` | 截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，四角手柄隐藏；比例非 1:1 时显示为椭圆；只影响编辑界面，不影响 `previewRound` 的预览形状 |
| `loadTip` | `boolean` | `false` | 外部接口操作时是否显示顶部 tip 提示；`false` 时不显示 |
| `traverse` | `boolean` | `true` | 拖动截框时大图是否跟随移动 |
| `translate3d` | `boolean` | `false` | 是否使用 `translate3d` 移动 |
| `album` | `array \| { list, text, title, show } \| false` | `false` | 相册数据，格式 `[{ src, url }]`；也可用 `{ list, text, title, show }` 把相册数据、按钮文案、弹窗标题和显隐放在同一个参数里；默认关闭，需要时传入 |

### 最大档基准 `baseTier`

`baseTier` 控制其他档位从哪个尺寸缩放，默认 `"output"`：

- `"output"`：原图裁剪区先缩到最大的实际输出档，再输出其他档；内存和耗时更低，适合头像、缩略图和 GIF。
- `"native"`：原图裁剪区先裁到原生尺寸，再输出其他档；小档少一次重采样，清晰度略高，但大图和 GIF 多帧更耗内存。

有特效时，静态图默认先按 `baseTier` 裁基准档，再在基准档上应用特效；设置 `effectCropOrder: "effect-first"` 可保留旧行为（先对整张原图应用特效，再按 `baseTier` 裁基准档）。输出顺序和复用规则不受该参数影响。

## 移动端与拍照

### 移动端布局

满足 `mobileBreakpoint`（默认 760px，以视口宽度为基准）即进入移动端布局。

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽度由 `effectsWidth` 决定（默认 `"auto"`，由内容自动撑开），高度与截图区一致；关闭特效时不占宽度 |
| 截图区 | PC 用 `scopeWidth` / `scopeHeight`，移动端用 `mobileScopeWidth` / `mobileScopeHeight`；手机是响应式视口，移动端宽高建议使用百分比（默认 `"100%"`）；宽度百分比与 `"auto"` 以容器宽度为基准；高度百分比与 `"auto"` 以当前截框实际宽度为基准，sh 与 sw 都是固定数值时按 `sh / sw` 比例换算，sh 固定而 sw 为百分比 / `"auto"` 时直接取 sh 值且不限制高度 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认 `mobilePreview: false` 不显示移动端预览；设为 `"auto"` 跟随全局 `preview`，也可单独设置移动端尺寸 |
| 选择入口 | 按剩余数量自动垂直居中；按钮 168×56，间距随屏幕宽度自适应（最大 40px），降低误触 |
| 完成界面 | 与 PC 共用同一套排版：替换编辑区、宽度取初始选图界面尺寸，图片行左对齐；图多放不下时纵向滚动，滚动条为黑色 |

窗口尺寸变化或屏幕旋转后会自动重新排版，已载入的图片、旋转和特效都会保留。

> 手机是响应式视口，`mobileScopeWidth` / `mobileScopeHeight` 建议直接使用默认值 `"100%"` 或百分比，固定像素只适合明确需要固定尺寸的场景。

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
4. 手机 / 平板使用 HTTP：入口会改用系统相机，不显示页面内摄像头界面；Windows 桌面浏览器不认 `capture`，HTTP 下直接隐藏拍照入口；
5. 权限被拒绝或设备没有摄像头：点击拍照后才会提示，入口本身不一定隐藏。

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `complete` | `shearphotoresult[]` | 截图成功，返回后端数据 |
| `ready` | `shearphotoinstance` | 组件初始化完成 |
| `error` | `Error` | 核心加载或初始化失败 |

> 载入失败、保存失败、截框变化和载入后处理也可以用实例事件订阅：`photoRef.value.instance.on("fail" | "cropChange" | "afterLoad" | "beforeSubmit", fn)`。它们是实例事件，不是上面的组件事件，可与 `@error` 同时配置。

`shearphotoresult`：

```ts
interface shearphotoresult {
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
photoRef.value.setProportional([0, "35%", "35%"]); // 动态切自由比例 + 指定宽高
photoRef.value.showTip("图片已保存", { duration: 3000 }); // 插件顶部提示
photoRef.value.hideTip();              // 按原动画收起顶部提示
```

也可以读取底层实例：

```js
photoRef.value.instance;
```

### 模块导出

```js
import shearphotoPlugin, { shearphoto, loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang } from "shearphoto";
```

- 默认导出插件对象：`app.use(shearphotoPlugin)` 全局注册组件
- `shearphoto`：组件对象，也可按需命名导入
- `loadEffects()`：确保特效引擎就绪，返回 Promise
- `loadUA()`：等待设备检测就绪，返回 Promise，成功后 resolve `window.shearphoto`；重复调用会复用同一次加载
- `deviceInfo()`：同步返回设备信息对象（`type` / `model` / `vendor`）；设备检测未就绪时返回 `null`
- `isTouch()`：同步返回布尔值；带触摸屏的 PC 也会返回 `true`；设备检测未就绪时返回 `false`
- `isMobile()` / `isIPad()`：同步返回布尔值；设备检测未就绪时返回 `false`，`isMobile()` 对平板 / iPad 返回 `false`
- 设备检测按需加载：未先 `await loadUA()` 就直接调用上述同步接口时，不会等待加载，只会在后台开始加载并立即返回 `null` / `false`，本次结果可能不准确；它们不是异步接口，写 `await isMobile()` 不会等待加载完成
- `addLang(code, dict)`：注册语言字典并返回该字典，适合配合按需加载的语言包使用
- 设备判断：核心加载后也可通过 `window.shearphoto.deviceInfo()`、`window.shearphoto.isTouch()`、`window.shearphoto.isMobile()`、`window.shearphoto.isIPad()` 同步获取设备信息、判断触控、手机和 iPad；首次需要准确判断前先 `await window.shearphoto.loadUA()`

配合 `forceDevice` 的 Vue 用法示例（组件会自动处理容器，不需要传 `container`）：

```js
import { loadUA, isMobile, deviceInfo } from "shearphoto";

// await 放在 async 函数或支持顶层 await 的 ESM 模块中
await loadUA();

const options = {
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/shearphoto",
  // 手机 UA 强制手机端布局，其他设备保持自动判断
  forceDevice: isMobile() ? "mobile" : "auto"
};

// 需要把平板也按移动端布局时，可改用 deviceInfo 判断：
// const info = deviceInfo();
// const mobileLayout = !!(info && (info.type === "mobile" || info.type === "tablet"));
// options.forceDevice = mobileLayout ? "mobile" : "pc";
```

在模板中把 `options` 传给组件即可：`<shearphoto :options="options" />`。`forceDevice: "mobile"` / `"pc"` 会锁定对应布局，不再随视口宽度切换；只需要强制手机端、桌面端仍自动响应时使用 `"mobile"` / `"auto"`。

## 资源和后端

npm 包自带核心、样式与全部运行时模块（`dist/chunks/`），装完即可用，不需要部署任何静态资源。
只有原生 `<script src="shearphoto.js">` 用法才需要把仓库里的 `shearphoto_common/core/shearphoto-plugin` 放到 `pluginUrl` 指向的目录（默认核心同级 `shearphoto-plugin/`，可用 `pluginUrl` 显式指定）。

```text
shearphoto_common/
├─ core/shearphoto-plugin/            # 原生用法：放在核心同级 shearphoto-plugin/（或 pluginUrl 指定目录）
│  ├─ shearphoto-effects.js
│  ├─ shearphoto-heic.js
│  ├─ shearphoto-gif.js
│  ├─ shearphoto-ua.js
│  └─ lang/                # 外挂语言包 <code>.mjs
└─ server/                 # 后端示例（Java 默认，Python / Node.js / Go / PHP / C# 可选）
   ├─ java/                # Spring Boot 接口
   ├─ python/              # Python 标准库接口
   ├─ node/                # Node.js 内置模块接口
   ├─ go/                  # Go 标准库接口
   ├─ php/                 # shearphoto.php 等 PHP 接口
   ├─ csharp/              # ASP.NET Core 10 接口
   └─ aspx/                # .NET Framework 4.8 的 WebForms 接口
```

默认演示后端是 Java（Spring Boot，59527，接口 `/api/shearphoto`）；Python 版在 `server/python`、Node.js 版在 `server/node`、Go 版在 `server/go`、C# 版在 `server/csharp`（同一接口地址和端口，Python 需 3.8+、Node.js 需 22.12+、Go 需 1.20+、C# 需 .NET 10 SDK，都不需要第三方依赖），PHP 版保留在 `server/php`，需要系统 PHP；`server/aspx` 是 .NET Framework 4.8 的 WebForms 版，接口 `/shearphotoupload.aspx`，只能在 Windows + IIS 上运行。`server/` 是仓库示例，不随 npm 包发布。

npm 用法不需要部署任何文件，只需要接口地址：

```js
const options = {
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/shearphoto"
};
```

如果你的页面路径不是根目录，`pluginUrl` 要按实际位置调整。

`pluginUrl` 只负责运行时模块，后端接口由 `uploadUrl` 单独控制，例如 TP：

```js
const options = {
  //输出尺寸上限：必填，数组长度就是生成并上传的数量
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/index.php/api/crop"
};
```

静态资源在 CDN、接口在独立服务器时，必须显式设置 `uploadUrl`；跨域时后端需允许 CORS。

后端返回的 `ImgUrl` 会被内置完成界面原样使用，不再拼接任何前缀；请让后端直接返回 `/uploads/a.jpg` 这样的根路径或完整 URL。`complete` 回调 / 事件拿到的 `serverdata` 始终保持后端返回的原样。

后端要求：

- Java 后端负责校验图片真实格式、大小、宽高和比例，然后原样保存；任意一张不合格会整批拒绝，不保存部分文件，并返回是第几张图片、具体什么错误（Python / Node.js / Go / PHP / C# 后端逻辑与之一致）
- 多尺寸时前端会提交 `upImg[]`；`upMaxWH` 用数组写法时，数组长度就是单次最多接收数量
- `uploadMaxSize` 针对截图输出图，演示配置为 5MB；前端 `selectImgSize` 默认 50MB，限制选择原图的大小，按实际需求调整即可
- 前后端不同域时需要配置 `cors`
- 设置 `localSave: true` 时可以完全跳过以上后端要求，截图直接在浏览器本地生成并通过 `complete` 返回 Blob 数组

## SSR

不支持 SSR：ESM 入口在导入时就会执行核心，依赖 `window` 和 DOM，服务端执行 `import "shearphoto"` 会抛出 `window is not defined`。

如果使用 Nuxt 等框架，请只在客户端加载该包（例如放到 `.client.vue` 组件中，或在客户端动态 `import()`），不要在服务端导入。

## 浏览器支持

现代浏览器（Chrome、Edge、Firefox、Safari、Android WebView），不再支持 IE。

## License

MIT License，Copyright (c) 2026 明哥（大头仔）。

- 开发：明哥（大头仔）
- 联系方式：QQ 399195513
- 版本：shearphoto 3.0.19

二次开发请保留源码内的版权注释。
