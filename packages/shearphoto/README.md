# shearphoto

shearphoto 3.0 正式版的 Vue 3 插件封装，支持头像裁剪、旋转、HTML5 本地切图、压缩和上传。

在线演示：<https://mingge8888.github.io/shearphoto/> · 商品放大镜示例：<https://mingge8888.github.io/shearphoto/magnifier.html>

- Vue 3
- 原生 `index.html` 仍然可以直接使用 `shearphoto.js`
- npm 包内包含核心、全部运行时模块与样式，装完即用
- 内置美肤、素描、复古、黑白等 14 种特效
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
| 商品放大镜 | `magnifier.html` | 商品主图放大镜与实时预览，无需构建 | [在线运行](https://mingge8888.github.io/shearphoto/magnifier.html) |
| Vue 3（单文件组件） | `index.vue` | 通过 Vite / Vue CLI + npm 包构建 | [查看源码](https://github.com/mingge8888/shearphoto/blob/master/index.vue) |

## 安装

```bash
npm install shearphoto
```

`vue` 不随包内置，项目需要提供 Vue 3；peer 依赖范围是 `^3.2.0`（即 `>=3.2.0 <4.0.0`），npm 7+ 通常会自动安装 peer 依赖。

本包只发布 ESM 入口，适用于 Vite、Webpack、Rollup 等现代构建工具，推荐用 `import`；入口执行时依赖浏览器 `window` 和 DOM，不支持在 Node 中直接加载，也不支持 CommonJS `require()`。

## 运行时模块

npm 用户不需要部署任何静态资源：特效、GIF、HEIC、UA 设备判断与语言包都由包内按需加载。
`pluginUrl` 只在原生 `<script>` 引入 `shearphoto.js` 时才需要，默认 `"shearphoto-plugin"`（相对核心 JS 所在目录解析），也可写根路径或 CDN 地址。

原生用法需要的目录结构：

```text
core/shearphoto-plugin/
├── shearphoto-effects.js
├── shearphoto-gif.js
├── shearphoto-heic.js
├── shearphoto-ua.js
├── shearphoto-worker.js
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

也可以只命名导入组件，不使用插件注册（样式仍自动生效）：

```js
import { shearphoto } from "shearphoto";
```

组件用法：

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

默认不需要手动引入 CSS，装完即用。

想让打包器统一处理样式时，显式引入样式并关闭自动注入：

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

## 多语言

默认简体中文 `zh`；npm 包已内置 `zh-TW`、`en`、`ja`、`ko`、`ru`、`de`、`fr` 语言包，无需手动复制或部署。通过 `options.lang` 设置界面语言：

```js
const options = {
  saveImgDimension: [250, 100, 50],
  uploadUrl: "/api/shearphoto",
  lang: "en"
};
```

`lang` 支持三种写法：

| 写法 | 示例 | 说明 |
| --- | --- | --- |
| 语言代码 | `"en"`、`"zh-TW"` | 使用内置语言包；`zh` 直接生效，其它代码按需加载 |
| 相对路径 | `"./js/xx.mjs"` | 以当前页面地址为基准解析，与包内文件、`pluginUrl` 目录无关 |
| 绝对地址 | `"https://cdn.example.com/lang/xx.mjs"` | 支持 `http(s)://`，按地址原样加载 |

`init` 里的语言包加载失败会回退到中文；空值表示中文。语言是全局的，多实例设置不同 `lang` 时后设置者生效。运行时也可以切换或预加载：

```js
import { loadLang } from "shearphoto";

spRef.value.setLang("ja");         // 只切换当前组件，返回 Promise
await loadLang("./js/xx.mjs");     // 预加载外挂语言包，失败 reject
```

### 外挂语言包

外挂语言包是 ES Module（`.mjs`），字典为扁平的 `{ "key": "文案" }`，key 与内置中文一致，值必须是字符串；缺失的 key 自动回退中文，`{effect}` 等占位符原样保留。通过 `lang` 或 `loadLang` 按地址加载时，模块执行后必须完成自注册：

```js
// xx.mjs：语言代码为 xx 的外挂语言包
const dict = {
  "ui.save": "Custom save",
  "effect.applying": "Applying {effect}…"
};

window.shearphotos = window.shearphotos || {};
window.shearphotos.langPacks = window.shearphotos.langPacks || {};
window.shearphotos.langPacks.xx = dict;

if (window.shearphoto && window.shearphoto.addLang) {
  window.shearphoto.addLang("xx", dict);
}

export default dict;
```

语言代码只允许字母、数字、下划线和短横线（如 `xx`、`pt-BR`）；模块文件名与语言代码一致时（如 `en.mjs` 对应 `en`），核心可直接识别。重复加载同一语言包幂等（同 key 覆盖）；`javascript:`、`vbscript:`、`data:` 地址会被拒绝。也可以手动注册字典：

```js
import { addLang, langs } from "shearphoto";
import xx from "./js/xx.mjs";

addLang("xx", xx);
spRef.value.setLang("xx");
langs(); // 已注册语言代码列表，至少包含 "zh"
```

## 参数

所有参数都通过 `:options` 传入。`container` 由组件自动注入，不需要自己传。

> `options` 只在组件挂载时用于初始化，修改不会自动重建实例；需要整体生效请重新挂载组件。`extraParams` 以对象引用传入，原地修改会在下一次内置保存时读取。

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `pluginUrl` | `string` | `"shearphoto-plugin"` | 运行时模块目录（effects / gif / heic / ua / worker / lang）；相对核心 JS 所在目录解析，也可写根路径或 CDN 地址 |
| `injectCss` | `boolean` | `true` | 是否自动注入内置样式；默认无需再引入 `shearphoto.css`，页面已自行引入样式时传 `false` |
| `lang` | `string` | `""` | 界面语言：可传语言代码 `zh` / `en` / `zh-TW` / `ja` / `ko` / `ru` / `de` / `fr`（`zh` 内置；其它代码已注册时同步切换，未注册时按需加载对应语言包），也可传外挂语言包地址：相对路径如 `"./js/xx.mjs"` 按当前页面地址解析，`http(s)://...` 绝对地址原样加载；`init` 加载失败回退中文。空值表示中文，语言是全局的，多实例设置不同 `lang` 时后设置者生效 |
| `uploadUrl` | `string` | 保存时必填 | 截图接口地址；插件不做自动拼接，不配置也能初始化和裁剪，但点击保存会提示；TP/Laravel 可直接写路由；`localSave: true` 时不需要 |
| `saveTimeout` | `number` | `90000` | 保存截图 Ajax 上传超时时间（毫秒），默认 `90000`（90 秒）；`0` 表示不超时；仅后端上传模式生效，`localSave: true` 时不使用 Ajax |
| `localSave` | `boolean` | `false` | 脱离后端：`true` 时截图不发送后端，直接生成本地 Blob 地址，并照常触发 `beforeSubmit`、`complete` 和完成界面 |
| `extraParams` | `object \| false` | `false` | 额外提交到后端的参数，默认空值不传；仅插件内置保存按钮自动使用，外部调用 `SendServer / save` 时请通过 `postData` 传入 |
| `beforeSubmit` | `function \| false` | `false` | 提交前钩子 `(postData, instance)`：`postData` 就是最终提交内容，直接修改即生效，只包含你的 `extraParams` 字段和 `upImg`（单张为 Blob，多张为 Blob 数组，按 `saveImgDimension` 顺序）；截图生成后即触发，未配置 `uploadUrl` 且未开启 `localSave` 时也会先触发再以 `SAVE_NO_UPLOAD_URL` 中止；返回 `false` 取消提交，实例事件 `photo.on("beforeSubmit", fn)` 返回 `false` 同样取消提交（不再执行该 option） |
| `afterLoad` | `function \| false` | `false` | 图片载入并在截图区显示后的钩子 `(image, instance)`；`image` 是当前截图区实际显示的图片（开启 `loadImgZip` 压缩或双图模式时为预览图，原图请取 `cropChange` 的 `image.originalPackage`）；不能替换图片；事件监听器或 `init` 里的 option 返回 `false` 会中止本次加载，回到初始界面并释放已加载的图片资源 |
| `loadImgEve` | `function \| false` | `false` | 导入图片加载完成后触发 `(image, event)`，可读取图片尺寸或更新界面；也可用 `photo.on("loadImgEve", fn)` 订阅 |
| `cropChange` | `function \| false` | `false` | 截图框变化钩子 `(crop, image)`：截框拖动、拉伸、放大镜模式下鼠标移动带动截框、图片缩放、旋转、切换特效 / 恢复原图、修改比例、布局变化时触发；`crop` 为相对图片显示区域的截框坐标/宽高；`image` 包含基准画布裁剪数据 `cropWidth`、`cropHeight`、`cropX`、`cropY`、`originalWidth`、`originalHeight`、当前 `effectName`、`rotate`，以及原样带出的 `previewPackage`、`originalPackage`（原内存引用，不复制） |
| `magnifierHoverIn` | `function \| false` | `false` | 放大镜模式下进入图片实际可见区域时触发 `(event, instance)`，可用于显示外部预览或自定义 UI；也可用 `photo.on("magnifierHoverIn", fn)` 订阅 |
| `magnifierHoverOut` | `function \| false` | `false` | 放大镜模式下离开图片实际可见区域时触发 `(event, instance)`，可用于隐藏外部预览或自定义 UI；也可用 `photo.on("magnifierHoverOut", fn)` 订阅 |
| `complete` | `function \| false` | `false` | 保存成功后触发 `(serverdata)`，`serverdata` 为结果数组；在 `init` 中配置或赋值 `photo.complete` 并返回 `false` 可跳过内置完成界面；也可用 `photo.on("complete", fn)` 订阅；Vue 中通常直接用 `@complete` 事件 |
| `ready` | `function \| false` | `false` | 初始化完成时触发 `(instance)`（`init` 返回前）；等价于 `photo.on("ready", fn)`（需在 `init` 前注册）；Vue 中也可用 `@ready` 事件 |
| `fail` | `function \| false` | `false` | 载入图片失败或保存截图失败时触发 `(error, instance)`；`error` 包含 `type`、`code`、`message`、`detail`，错误码与示例见主项目 README 的“fail”章节 |
| `scopeWidth` | `number \| string` | `500` | PC 编辑区宽度；可写数字、百分比或 `"auto"`，百分比以挂载容器宽度为基准，`"auto"` 等价 `"100%"` |
| `scopeHeight` | `number \| string` | `500` | PC 编辑区高度（sh）。百分比或 `"auto"` 直接取当前截图区实际宽度的百分比（`"auto"` 等同 `"100%"`）；当 sh 与 `scopeWidth`（sw）都是固定数值时，按 `sh / sw` 的比例随当前截图区实际宽度换算；当 sh 为固定数值而 `scopeWidth`（sw）为百分比 / `"auto"` 时，高度直接取 sh 的参数值，不做上限限制 |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[宽高比例, 截框初始宽, 截框初始高]`；宽/高可传 `"37%"` 表示截图区宽度的 37%，并随截图区宽度响应式变化；第一项为 `0` 表示自由比例，此时宽、高都生效；比例不为 `0` 时高度按宽度自动换算，第三项高度无效 |
| `min` | `number` | `50` | 截框最小尺寸 |
| `max` | `number \| "auto"` | `"auto"` | 编辑工作图最大尺寸：数字为最长边上限（不放大）；`"auto"` 在不超过截图区的前提下取最大尺寸（小图会等比放大），并随视口变化自动调整 |
| `mobile` | `boolean` | `true` | 是否启用移动端自适应布局 |
| `mobileBreakpoint` | `number` | `760` | 触发移动端布局的视口宽度阈值 |
| `forceDevice` | `"auto" \| "mobile" \| "pc"` | `"auto"` | 强制设备：`"auto"` 按视口宽度自动判断；`"mobile"` 强制手机端布局；`"pc"` 强制 PC 布局；强制值优先于 `mobile: false`，视口变化不再切换布局 |
| `mobileIsStretchCrop` | `boolean \| "auto"` | `false` | 移动端是否允许拉伸截框；默认 `false`：8 个拉伸手柄消失，截框只能整体拖动；显式 `true` 显示手柄；`"auto"` 跟随全局 `isStretchCrop`；不影响双指缩放（双指缩放由 `mobilePinch` 控制） |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | 移动端截框是否圆形显示；默认 `"auto"` 跟随全局 `roundCrop`，显式 `true` / `false` 时移动端优先 |
| `mobilePinch` | `boolean` | `true` | 移动端是否启用双指缩放截框；`false` 时双指手势不再缩放 |
| `isTouch` | `boolean` | `true` | 是否启用触摸操作；默认 `true`，设为 `false` 后禁用所有触摸/手势操作，鼠标操作不受影响；与静态接口 `window.shearphoto.isTouch()` 无关 |
| `mobileScopeWidth` | `number \| string` | `"100%"` | 移动端编辑区宽度；与 `scopeWidth` 完全同一套逻辑，默认铺满容器，只影响移动端；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景 |
| `mobileScopeHeight` | `number \| string` | `"100%"` | 移动端编辑区高度；与 `scopeHeight` 同一套逻辑：百分比或 `"auto"` 取当前截图区实际宽度的百分比，sh 与 `mobileScopeWidth` 都是固定数值时按 `sh / sw` 比例换算，sh 为固定数值而 sw 为百分比 / `"auto"` 时直接取 sh 参数值且不做上限限制；默认 `100%` 即与截图区同宽的正方形；手机是响应式视口，建议使用百分比（默认 `"100%"`），固定像素只适合明确需要固定尺寸的场景；只影响移动端 |
| `mobilePreview` | `"auto" \| true \| false \| number \| string \| (number \| string \| [number \| string, number \| string])[]` | `false` | 移动端专用预览：默认 `false` 关闭移动端预览（PC 不受影响）；设为 `"auto"` 或 `true` 跟随全局 `preview`；数字 / 百分比 / `[宽, 高]` / 数组规则与 `preview` 一致 |
| `mobileIsEffects` | `boolean \| "auto"` | `"auto"` | 移动端是否启用截图左侧特效栏；默认 `"auto"` 跟随全局 `isEffects`，显式 `true` / `false` 时移动端优先；`false` 时不显示特效栏、不占布局宽度，仍可通过 `applyEffect` / `ApplyEffect` 外部调用特效 |
| `maskBgColor` | `string \| false` | `"#000"` | 遮罩背景颜色，支持 CSS 颜色（如 `#000`、`rgba(0, 0, 0, 0.7)`、命名色）；`false`、空字符串或 `"transparent"` 表示关闭遮罩并清除阴影 CSS |
| `maskBgOpacity` | `number` | `0.7` | 遮罩透明度，范围 `0~1`，与颜色自带透明度相乘；设为 `0` 时不显示遮罩并清除阴影 CSS |
| `cropBgColor` | `string \| false` | `""` | 截框内背景颜色；默认空字符串表示无颜色；支持带透明度的 CSS 颜色，如 `"rgba(255, 0, 0, 0.35)"`、`"#ff000080"`；`false` 或 `"transparent"` 表示无颜色 |
| `bgStyle` | `string \| boolean` | `true` | 选图区与截图区的背景样式；`true` 使用默认棋盘格，`false` 或 `"none"` 清空背景，字符串按 CSS `background` 写法设置（如 `"#0e9bd1"`、`url(...)`、`linear-gradient(...)`） |
| `cropBorder` | `number \| false` | `0` | `0` 为动态边框，大于 `0` 为静态边框粗细，`false` 关闭边框 |
| `cropBorderStyle` | `string` | `"solid"` | 静态边框样式；`cropBorder > 0` 时生效，支持 CSS `border-style` 值，如 `"solid"`、`"dashed"`、`"dotted"` |
| `cropBorderColor` | `string` | `"#FFF"` | 静态边框颜色；`cropBorder > 0` 时生效，默认白色，支持 CSS 颜色及透明度，如 `"#FFF"`、`"rgba(255, 0, 0, 0.8)"` |
| `saveImgQuality` | `number` | `0.95` | 截图质量，`0-1`；仅 JPEG / WebP 生效，PNG 无损忽略；输出为 PNG / APNG / WebP 等支持透明的格式时保留透明通道，JPEG 及强制转 JPEG 的格式自动铺白 |
| `selectImgSize` | `number` | `50` | 选择图片大小上限（MB） |
| `saveImgType` | `"auto" \| "jpg" \| "jpeg" \| "png" \| object` | `"auto"` | 保存输出格式：`"auto"` 跟随源格式；`"jpg"` / `"png"` 全部强制（`"jpeg"` 等同 `"jpg"`）；也可传对象按源格式映射，如 `{ gif: "jpg", png: "jpg", "*": "auto" }`，源格式键可用扩展名或 MIME（不区分大小写），`"*"` 表示未列出的其它格式且可写 `"auto"` 表示跟随系统，精确匹配优先。目标值只认 jpg / png / auto（`jpeg` 等同 `jpg`），其它值忽略；PNG / APNG 透明通道保留，转 JPG 时透明区域铺白；GIF 被强制为静态格式时不走 GIF 模块，取第一帧 |
| `imageTypes` | `string[] \| string \| false` | 全部已支持类型 | 允许导入的图片类型，如 `["jpg","png","heic"]`；默认是插件已支持的全部类型，内置选图 `accept` 自动跟随；`false` 表示不启用自定义扩展名白名单，但仍会校验图片类型 |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | 从 `imageTypes` 中排除的类型，如 `["gif"]`；排除后内置选图、`loadFile`、`run` 都不允许该类型 |
| `saveImgDimension` | `number[] \| number \| string` | 裁剪必填；放大镜 `[0]` | 输出尺寸上限：每项对应一张图的宽和高上限，`0` 表示该张不限制，数组写几项就生成几张（不限数量，如 `[250, 100, 50, 40]` 生成 4 张），例如 `[250, 100]` 只生成并上传 2 张；传数字时等同只输出一张，例如 `200` 等同 `[200]`；也可传逗号分隔字符串，如 `"250,100,50"` 等同 `[250, 100, 50]`；裁剪模式必填，`mode: "magnifier"` 可省略；各档目标尺寸独立计算，和顺序无关，只有尺寸完全相同时才复用；GIF 也按此数组生成对应数量的动画 GIF |
| `isEffects` | `boolean` | `true` | 是否启用截图左侧特效栏（PC）；设为 `false` 时移除特效栏、不占布局宽度，仍可通过外部 API 调用特效（核心 `ApplyEffect` / Vue `applyEffect`）；移动端开关见 `mobileIsEffects` |
| `effectsWidth` | `number \| string` | `"auto"` | 特效栏宽度；默认 `"auto"`：不写固定宽度，由特效名内容自动撑开（不是 100%）；数字为像素，百分比以挂载容器宽度为基准；宽度上限为挂载容器宽度的 20%，过窄时标题和特效名省略，不溢出截图区 |
| `loadImgZip` | `[number, number] \| false` | `[1200, 0.9]` | 载入前压缩大图，仅影响编辑预览；GIF 会逐帧缩放后重新编码并保留动画，但压缩图仅用于预览；截图输出仍以压缩前的原图为基准（GIF 读取原 GIF）；URL 导入和桌面 H5 拍照同样尝试压缩，失败回退直连；只有实际压缩 / 重编码时才生成 `blob:` 预览，未压缩保留原地址；`false` 表示不压缩 |
| `autoLoadImg` | `string` | `""` | 初始化后自动加载的图片地址（如 `"./xxx.jpg"`）；空字符串关闭；受 `isExternalApiTip` 管制，静默时载入截图区后才显示、失败回初始界面 |
| `baseTier` | `"output" \| "native"` | `"output"` | 最大档基准：`"output"` 以最大实际输出档为基准，其余档从它缩放；`"native"` 以原图裁剪区原生尺寸为基准，其余档从原生最大档缩放 |
| `effectCropOrder` | `"crop-first" \| "effect-first"` | `"crop-first"` | 保存静态图时特效与基准档裁剪的先后顺序：`"crop-first"`（默认）先按 `baseTier` 裁出基准档再在基准档上应用特效；`"effect-first"` 先对整张原图应用特效再裁基准档；其他档统一从基准档缩放 |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | 选择图片入口：`false` 隐藏；字符串显示入口并修改按钮文案；对象可同时设置 `show`（显隐）和 `text`（文案） |
| `camera` | `boolean \| string \| { show, text }` | `true` | 拍摄照片入口：`false` 隐藏；字符串显示入口并修改按钮文案；对象可同时设置 `show` 和 `text`。HTTP 桌面浏览器或浏览器不支持 `getUserMedia` 时也会自动隐藏，详细请看[摄像头拍照](#拍照入口) |
| `hideSaveAndAgain` | `boolean` | `false` | 初始化时移除底部工具栏的“重新选择”“保存截图”按钮节点（含外层容器），适合由外部界面接管保存 / 重选 |
| `hideRotateAndZoom` | `boolean` | `false` | 初始化时移除底部工具栏的左右旋转按钮和整组缩放条（含两侧放大镜），适合由外部界面接管旋转 / 缩放 |
| `preview` | `number \| string \| (number \| string \| [number \| string, number \| string])[] \| false` | `[150]` | 预览尺寸：数字为正方形，`[宽, 高]` 为矩形，`"10%"` 宽高都按挂载容器宽度计算；非数组直接写数字或百分比时视为一张正方形预览；预览先上下排，一列超过截图区高度时换右侧新列，移动端同样在右侧 |
| `mode` | `"crop" \| "magnifier"` | `"crop"` | 工作模式：`"crop"`（默认）正常裁剪；`"magnifier"` 为商品主图放大镜模式，鼠标移入或单指触摸图片自动显示截框，无需按键，截框中心实时跟随并限制在图片范围内，移出/抬手隐藏；保存功能禁用 |
| `cursor` | `{ crop?: string, magnifier?: string }` | `{ crop: "move", magnifier: "" }` | 各模式主图与截框区域默认鼠标光标；值支持 CSS `cursor` 字符串，如 `"default"`、`"pointer"`、`"zoom-in"`、`"grab"`；空字符串表示不设置光标；省略或非字符串使用该模式默认值 |
| `previewSource` | `"preview" \| "original"` | `"preview"` | 右侧预览区图片使用预览图还是原图：`"preview"`（默认）使用当前编辑预览图；`"original"` 优先使用原图，有生效特效时仍显示特效图 |
| `previewRound` | `boolean` | `false` | 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；保存后的截图完成界面同步圆形显示 |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | 移动端预览是否圆形显示；默认 `"auto"` 跟随全局 `previewRound`，显式 `true` / `false` 时移动端优先 |
| `isStretchCrop` | `boolean` | `true` | 是否允许拖动 8 个手柄拉伸截框；`false` 时 8 个拉伸手柄消失，截框只能整体拖动 |
| `roundCrop` | `boolean` | `false` | 截框是否圆形显示；圆形时四角手柄会沿圆角/椭圆边缘调整位置（8 个拉伸手柄仍保留）；比例非 1:1 时显示为椭圆；只影响编辑界面，不影响 `previewRound` 的预览形状 |
| `cropHandleSize` | `number \| [number, number]` | `[8, 8]` | 8 个拉伸手柄的宽高（CSS 内容区像素，不含 1px 描边）；数字表示正方形，`[宽, 高]` 分别设置宽高；上/下中点横放，左/右中点自动竖放（宽高对调）；圆形截框下保持原宽高，圆角半径按含 1px 描边的外框短边一半计算（`min(宽, 高) / 2 + 1px`，正圆/胶囊形）；默认 `[8, 8]` |
| `isExternalApiTip` | `boolean` | `false` | 外部接口操作时是否显示顶部 tip 提示；`false`（默认）时外部接口操作不显示 tip 提示，外部图片导入（`run` / `loadFile`）与 `autoLoadImg` 载入期间隐藏组件，载入截图区后再显示，内置界面操作与显式 `showTip()` / `hideTip()` 不受影响 |
| `traverse` | `boolean` | `true` | 拖动或拉伸截框时大图是否跟随移动 |
| `album` | `array \| { list, text, title, show } \| false` | `false` | 相册数据，格式 `[{ src, url }]`；也可用 `{ list, text, title, show }` 把相册数据、按钮文案、弹窗标题和显隐放在同一个参数里；默认关闭，需要时传入 |

### 最大档基准 `baseTier`

`baseTier` 控制其他档位从哪个尺寸缩放，默认 `"output"`：

- `"output"`：原图裁剪区先缩到最大的实际输出档，再输出其他档；内存和耗时更低，适合头像、缩略图和 GIF。
- `"native"`：原图裁剪区先裁到原生尺寸，再输出其他档；小档少一次重采样，清晰度略高，但大图和 GIF 多帧更耗内存。

有特效时，静态图默认先按 `baseTier` 裁基准档，再在基准档上应用特效；设置 `effectCropOrder: "effect-first"` 时先对整张原图应用特效，再按 `baseTier` 裁基准档。输出顺序不受该参数影响。

### 外部接口提示 `isExternalApiTip`

默认 `false`，外部接口（`load` / `loadFile` / `applyEffect` / `rotate` / `zoom` / `setProportional` / `setScope` / `save` / `again` 等）静默执行，不显示加载中、成功、失败等顶部 tip；外部图片导入（`run` / `loadFile`）及 `autoLoadImg` 在载入期间隐藏组件，图片进入截图区后再显示，避免可见的导入过渡；加载成功进入编辑界面时只收起仍在显示的内部加载/等待提示；错误仍通过 `fail` 事件和回调返回。

内置界面操作（选图入口、相册、拍照、工具栏、特效栏、完成界面）始终显示提示；显式 `showTip()` / `hideTip()` 也不受该参数影响。设为 `isExternalApiTip: true` 时，外部接口调用恢复按需显示提示，外部图片导入和 `autoLoadImg` 保持正常可见界面流程。

### 自动加载图片 `autoLoadImg`

初始化后自动按地址载入一张图片，默认 `""` 关闭；可传相对地址（如 `"./xxx.jpg"`）、绝对地址或 `data:` / `blob:` 地址。

受 `isExternalApiTip` 管制：默认 `false` 时全程静默，自动加载期间组件保持隐藏，图片真正载入截图区后才显示；`isExternalApiTip: true` 时按普通外部接口流程显示加载提示。静默模式下不显示加载、成功或失败 tip，载入失败自动回到初始选图界面。图片 `load` 事件后触发 `loadImgEve`；载入成功进入截图区后触发 `afterLoad` / `cropChange`，失败只触发 `fail`（`ready` 仍在初始化时先触发）。

```js
autoLoadImg: "./xxx.jpg"  //初始化后自动载入
```

### 放大镜模式 `mode`

默认 `"crop"` 正常裁剪；设为 `"magnifier"` 进入商品主图放大镜模式。`mode` 是 `init` 顶层参数，只影响主图区域的截框交互和保存，`preview`、`sp.preview()` 与 `cropChange` 钩子仍正常工作；放大镜模式下主图与截框区域默认不设置光标，需要时可通过 `cursor.magnifier` 自定义。

- 鼠标移入图片显示区域后自动显示截框，不需要点击或按住鼠标键。
- 鼠标移动时截框中心实时跟随；靠近图片边缘时自动夹紧在图片范围内。
- 鼠标移出图片区域后截框自动隐藏；移动端同样支持单指触摸：按下显示截框，拖动跟随手指，抬起或触摸取消时隐藏，双指手势不驱动截框。
- 截框位置变化时触发 `cropChange`，并按当前截框刷新 `preview` / `sp.preview()`。
- 进入/离开图片实际可见区域时分别触发 `magnifierHoverIn` / `magnifierHoverOut`，参数 `(event, instance)`，支持 option 回调或 `photo.on(...)` 订阅；`event` 在刷新恢复或部分清理路径可能为 `undefined`。
- 保存功能禁用：保存按钮以及 `SendServer()` / `save()` 都不会执行保存、上传或生成截图；可同时设置 `hideSaveAndAgain: true` 隐藏保存和重新选择按钮。
- 截框尺寸和外观继续由 `proportional`、`cropBgColor`、`cropBorder*`、`roundCrop`、`cropHandleSize` 等参数控制；`cropBgColor: "rgba(255, 255, 255, 0.4)"` 可设置半透明白色镜框，`maskBgOpacity: 0` 可去掉框外阴影。

```js
photo.init({
  mode: "magnifier",
  proportional: [1, "35%", "35%"],          // 截框大小
  cropBgColor: "rgba(255, 255, 255, 0.4)",  // 可选：截框半透明白底
  maskBgColor: "#000",
  maskBgOpacity: 0.7,
  preview: [240],                           // 可选：右侧实时放大预览
  magnifierHoverIn: function (event, instance) {},  // 可选：进入图片实际可见区域时触发
  magnifierHoverOut: function (event, instance) {}  // 可选：离开图片实际可见区域时触发
});
```

### 鼠标光标 `cursor`

默认 `{ crop: "move", magnifier: "" }`：`crop` 控制裁剪模式主图与截框区域光标，`magnifier` 控制放大镜模式光标。值支持任意 CSS `cursor` 字符串（如 `"default"`、`"pointer"`、`"zoom-in"`、`"grab"`）；空字符串表示不设置光标，使用页面/浏览器默认样式；只写其中一个模式时另一个保持默认，非字符串或非法类型回退默认值；拖动拉伸手柄期间临时显示对应方向的拉伸光标，结束后恢复对应模式光标；拖动整个截框时保持对应模式默认光标。

```js
cursor: { magnifier: "zoom-in" } // 仅修改放大镜模式光标
```

### 预览来源与截框外观

- `maskBgColor`：遮罩（截框外阴影）背景颜色，默认 `"#000"`，支持 `#hex`、`rgb()`、`rgba()`、百分比通道和命名色；颜色自带透明度会与 `maskBgOpacity` 相乘；`false`、`""` 或 `"transparent"` 表示关闭遮罩并清除阴影 CSS。
- `maskBgOpacity`：遮罩透明度，默认 `0.7`，范围 `0~1`，超出范围夹紧，非数字回退默认值；设为 `0` 时不显示遮罩并清除阴影 CSS。
- `previewSource`：默认 `"preview"` 使用当前编辑预览图；设为 `"original"` 时右侧预览优先使用原图，有生效特效时仍显示特效图。只复用已有图片地址/原图指针，不复制图片；右侧预览关闭时不执行该来源逻辑。
- `cropBgColor`：默认 `""` 无颜色；支持带透明度的 CSS 颜色，如 `"rgba(255, 0, 0, 0.35)"`、`"#ff000080"`；`false` 或 `"transparent"` 表示关闭；重新选择、清理或退出编辑时自动清除。
- `bgStyle`：选图区与截图区的背景样式，默认 `true` 使用内置棋盘格；`false` 或 `"none"` 清空背景；其他字符串按 CSS `background` 写法设置（如 `"#0e9bd1"`、`url(...)`、`linear-gradient(...)`）。
- `cropBorder`：默认 `0` 为动态边框；大于 `0` 为静态边框粗细，配合 `cropBorderStyle` / `cropBorderColor`；设为 `false` 关闭边框，隐藏动态虚线并清除截框 CSS 边框，不影响拖拽手柄。
- `cropBorderStyle`：静态边框样式（`cropBorder > 0` 时生效），默认 `"solid"`，支持 CSS `border-style` 值。
- `cropBorderColor`：静态边框颜色（`cropBorder > 0` 时生效），默认 `"#FFF"`（白色），支持 CSS 颜色及透明度。
- `cropHandleSize`：8 个拉伸手柄的宽高，默认 `[8, 8]`；数字表示正方形，`[宽, 高]` 分别设置宽高，不含 1px 描边；上/下中点横放，左/右中点自动竖放（宽高对调）；圆形截框下 8 个手柄保持原宽高，圆角半径为 `min(宽, 高) / 2 + 1px`（含描边），形成两端圆角胶囊形；宽高相等时为正圆。

```js
maskBgColor: "#000"                      // 遮罩背景色
maskBgOpacity: 0.7                       // 遮罩透明度
maskBgColor: false                       // 关闭遮罩并清除阴影 CSS
maskBgOpacity: 0                         // 同样关闭遮罩并清除阴影 CSS
previewSource: "original"                // 右侧预览优先显示原图
cropBgColor: "rgba(255, 0, 0, 0.35)"     // 截框内半透明红色背景
bgStyle: "#0e9bd1",                   // 背景样式：true 默认棋盘格，false 清空，字符串按 CSS background 写法设置
cropBorder: 2,                           // 静态边框，2px
cropBorderStyle: "dashed",               // 静态边框样式
cropBorderColor: "rgba(255, 0, 0, 0.8)"  // 静态边框颜色
cropHandleSize: [10, 6]                  // 四角及上/下中点 10×6，左/右中点竖放 6×10；圆形截框下仍为原宽高，圆角取 `min(宽, 高) / 2 + 1px`（含描边）形成胶囊形/正圆
```

## 移动端与拍照

### 移动端布局

满足 `mobileBreakpoint`（默认 760px，以视口宽度为基准）即进入移动端布局。

| 区域 | 移动端表现 |
| --- | --- |
| 截图特效栏 | 固定在截图区左侧，宽度由 `effectsWidth` 决定（默认 `"auto"`，由内容自动撑开），高度与截图区一致；关闭特效时不占宽度 |
| 截图区 | PC 用 `scopeWidth` / `scopeHeight`，移动端用 `mobileScopeWidth` / `mobileScopeHeight`；手机是响应式视口，移动端宽高建议使用百分比（默认 `"100%"`）；宽度百分比与 `"auto"` 以容器宽度为基准；高度百分比与 `"auto"` 以当前截图区实际宽度为基准，sh 与 sw 都是固定数值时按 `sh / sw` 比例换算，sh 固定而 sw 为百分比 / `"auto"` 时直接取 sh 值且不限制高度 |
| 操作工具条 | 占满整行，旋转、缩放、保存按钮自动换行 |
| 即时预览 | 默认 `mobilePreview: false` 不显示移动端预览；设为 `"auto"` 或 `true` 跟随全局 `preview`，也可单独设置移动端尺寸 |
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

> 载入失败、保存失败、截框变化、图片 load 事件、载入后处理以及放大镜进入/离开也可以用实例事件订阅：`spRef.value.instance.on("fail" | "cropChange" | "loadImgEve" | "afterLoad" | "beforeSubmit" | "magnifierHoverIn" | "magnifierHoverOut", fn)`。它们是实例事件，不是上面的组件事件，可与 `@error` 同时配置。

实例事件用 `spRef.value.instance.off("事件名")` 解绑该事件的全部监听器，或用 `spRef.value.instance.off("事件名", callback)` 只解绑指定回调；`on` / `off` 均返回实例本身，可链式调用，且 `off` 只解绑事件监听，不影响 `init` 中的同名 option 回调。

```js
var raw = spRef.value.instance;
var onCropChange = function (crop, image) {
  console.log(crop, image);
};
raw.on("cropChange", onCropChange);
raw.off("cropChange", onCropChange); // 只解绑这个回调
raw.off("cropChange"); // 解绑 cropChange 的全部监听器
```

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
spRef.value.save();                 // 保存截图
spRef.value.load("photo/3.jpg"); // 按地址导入，地址原样加载
spRef.value.loadFile(file);           // 外部 input 的 File 导入，支持 HEIC / GIF 动画 / AVIF / JXL / APNG / BMP 等
spRef.value.importAlbum(list, { mode: "append" }); // 运行时追加或覆盖相册
spRef.value.zoom(1.2);                // 放大 20%
spRef.value.applyEffect("美肤");      // 调用截图特效
spRef.value.rotate("left");         // 向左旋转
spRef.value.rotate("right");        // 向右旋转
spRef.value.again();                // 重新选择
spRef.value.setProportional(3 / 4); // 动态修改比例
spRef.value.setProportional([0, "35%", "35%"]); // 动态切自由比例 + 指定宽高
spRef.value.setScope(320, 240);       // 同步修改 scopeWidth / scopeHeight / mobileScopeWidth / mobileScopeHeight 四个尺寸参数
spRef.value.setScope("50%", "50%");   // 支持百分比，之后继续跟随容器响应式调整
spRef.value.setScope(false);          // 解除覆盖，恢复初始化时配置的四个尺寸参数
spRef.value.preview({ container: "my-preview", width: 180, height: 180 }); // 创建/更新外部预览，不同容器可创建多个
spRef.value.preview("my-preview", "hide"); // 按容器控制指定外部预览；单参数动作只控制第一条
spRef.value.preview("my-preview", "show"); // 从隐藏或删除状态恢复指定容器预览
spRef.value.preview("my-preview", "delete"); // 移除插件生成的预览节点，容器与配置保留
spRef.value.showTip("图片已保存", { duration: 3000 }); // 插件顶部提示
spRef.value.hideTip();              // 按原动画收起顶部提示
spRef.value.setLang("en");          // 切换界面语言，支持语言代码或外挂语言包地址
```

> 上述外部方法默认静默执行（`isExternalApiTip: false`），不显示顶部操作提示；内置界面操作和显式 `showTip()` / `hideTip()` 不受影响。需要外部方法显示提示时，初始化时设置 `isExternalApiTip: true`。

也可以读取原始实例：

```js
spRef.value.instance;
```

### 模块导出

```js
import shearphotoPlugin, { shearphoto, loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "shearphoto";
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
- `loadLang(code)`：预加载语言包，支持内置语言代码、已注册语言代码或外挂语言包地址（相对路径按当前页面地址解析）；加载失败 reject
- `langs()`：返回已注册语言代码列表，至少包含 `"zh"`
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

在模板中把 `options` 传给组件即可：`<shearphoto :options="options" />`。`forceDevice: "mobile"` / `"pc"` 会锁定对应布局，不随视口宽度切换；只需要强制手机端、桌面端仍自动响应时使用 `"mobile"` / `"auto"`。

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
│  ├─ shearphoto-worker.js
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

后端返回的 `ImgUrl` 会被内置完成界面原样使用，不拼接任何前缀；请让后端直接返回 `/uploads/a.jpg` 这样的根路径或完整 URL。`complete` 回调 / 事件拿到的 `serverdata` 始终保持后端返回的原样。

后端要求：

- Java 后端负责校验图片真实格式、大小、宽高和比例，然后原样保存；任意一张不合格会整批拒绝，不保存部分文件，并返回是第几张图片、具体什么错误（Python / Node.js / Go / PHP / C# 后端逻辑与之一致）
- 多尺寸时前端会提交 `upImg[]`；`upMaxWH` 用数组写法时，数组长度就是单次最多接收数量
- `uploadMaxSize` 针对截图输出图，演示配置为 5MB；前端 `selectImgSize` 默认 50MB，限制选择原图的大小，按实际需求调整即可
- 前后端不同域时需要配置 `cors`
- 设置 `localSave: true` 时可以完全跳过以上后端要求，截图直接在浏览器本地生成并通过 `complete` 返回 Blob 数组

## SSR

不支持 SSR：ESM 入口依赖浏览器的 `window` 和 DOM。

如果使用 Nuxt 等框架，请只在客户端加载该包（例如放到 `.client.vue` 组件中，或在客户端导入），不要在服务端导入。

## 浏览器支持

现代浏览器（Chrome、Edge、Firefox、Safari、Android WebView），不支持 IE。

## License

MIT License，Copyright (c) 2026 明哥（大头仔）。

- 开发：明哥（大头仔）
- 联系方式：QQ 399195513
- 版本：shearphoto 3.0.23

二次开发请保留源码内的版权注释。
