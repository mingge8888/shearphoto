<div align="center">

<img src="shearphoto_common/static/images/logo.png" alt="shearphoto" height="52" />

# shearphoto 3.0 Stable

**Pure vanilla JavaScript image cropping / avatar picker plugin**

**Language:** English · [简体中文](官方开发手册.html)

A zero-dependency, browser-side image cropping component with desktop and mobile support, multi-language switching, GIF animation, HEIC / HEIF, pinch-to-zoom and 14 effects. Use it for avatar cropping or as an e-commerce product magnifier, with a Vue 3 wrapper and TypeScript type definitions included.

<div class="online-demo" id="live-demo">
	<span class="online-demo-title">Live Demo</span>
	<span class="online-demo-links">
		<a href="https://mingge8888.github.io/shearphoto/index.html">Basic example</a>
		<a href="https://mingge8888.github.io/shearphoto/index-module.html">ES Module example</a>
		<a href="https://mingge8888.github.io/shearphoto/index-vue.html">Vue 3 example</a>
		<a href="https://mingge8888.github.io/shearphoto/magnifier.html">Product magnifier example</a>
	</span>
</div>

![npm](https://img.shields.io/npm/v/shearphoto?logo=npm&label=npm)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2017-F7DF1E?logo=javascript&logoColor=black)
![Vue 3](https://img.shields.io/badge/Vue-3.x-42B883?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-types%20included-3178C6?logo=typescript&logoColor=white)
![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)

[Highlights](#highlights) · [Installation and Running](#installation-and-running) · [Live Demos](#live-demos) · [Quick Start](#quick-start) · [Developer Manual](developer-manual.en.html) · [Options](#options-overview) · [Event Hooks](#event-hooks) · [API](#external-api) · [Mobile](#mobile-adaptation) · [Camera](#camera-capture) · [FAQ](#faq)

</div>

---

## Highlights

shearphoto 3.0 is a zero-dependency browser-side image cropping component for desktop and mobile, multi-language switching, static images and GIF. It works for avatar cropping and as an e-commerce product magnifier, and ships with a Vue 3 wrapper and TypeScript definitions.

| Feature | Details |
| --- | --- |
| **GIF animation** | Imports and exports GIF while preserving frames, frame delays and loop count; cropping, scaling and effects keep the animation. |
| **Broad format support** | JPEG, PNG, GIF, WebP, AVIF, JPEG XL, APNG, BMP and HEIC / HEIF; PNG / APNG / WebP screenshots keep their alpha channel. |
| **Desktop and mobile** | Mouse dragging, crop-box resizing and a zoom bar on desktop; at ≤ 760px the layout switches to mobile with pinch-to-zoom, one-finger drag and eight-direction resizing. |
| **14 built-in effects** | Beauty, sketch, vintage, black & white and 10 more. |
| **Local processing** | Compression, cropping and effects run locally in the browser; `localSave` generates screenshots without a backend. |
| **Product image magnifier** | Use `mode: "magnifier"` for product-image magnifier mode: the crop box appears on hover, follows the pointer and hides on leave; combine with `preview` for a live enlarged view; saving is disabled, and the save buttons can be hidden for display-only use. |
| **Complete feature set** | Rotation, dynamic ratios, live preview, album, camera capture, multi-language switching, multiple instances and a Vue 3 wrapper. |
| **Zero dependencies** | No jQuery or framework lock-in. |

---

## Installation and Running

shearphoto has no runtime dependencies. Choose the option that fits how you want to use it.

### Option 1: Run this repository directly (easiest)

Best for trying it out or local development.

**1. Get the code**

Clone or download the repository from GitHub or Gitee. **Choose one of the two `git clone` commands below (run only one line)**, then run `cd shearphoto`:

```bash
# Choose one: GitHub or Gitee (run only one of the two lines)
git clone https://github.com/mingge8888/shearphoto.git   # GitHub
git clone https://gitee.com/mingge8888/shearphoto.git    # Gitee

cd shearphoto
```

You can also download the ZIP from GitHub, extract it and enter the root directory.

**2. Run it**

Requirements: Node.js >= 22.12 ([download from nodejs.org](https://nodejs.org/en/download)); Windows / macOS / Linux are supported (the ASPX backend is Windows-only). The first `npm run` command installs dependencies automatically with `npm ci`, so no manual install is needed.

> To install or reinstall dependencies manually, run `npm ci` in the repository root; do not run `npm install`.

Frontend demo only:

```bash
npm run dev          # start the Vite dev server and open the browser (http://127.0.0.1:9527/)
npm run dist         # build for production and start the local preview (http://127.0.0.1:9528/)
```

Frontend + a demo backend (saving screenshots needs a backend; pick one):

```bash
npm run php-dev      # frontend + PHP backend (development mode)
npm run py-dev       # frontend + Python backend
npm run node-dev     # frontend + Node.js backend
npm run go-dev       # frontend + Go backend
npm run java-dev     # frontend + Java backend
npm run c#-dev       # frontend + C# backend
npm run rust-dev     # frontend + Rust backend
npm run aspx-dev     # frontend + ASPX backend (Windows only)
```

Build for production, preview, and start the matching backend:

```bash
npm run php-dist     # build + preview + PHP backend
npm run py-dist      # build + preview + Python backend
npm run node-dist    # build + preview + Node.js backend
npm run go-dist      # build + preview + Go backend
npm run java-dist    # build + preview + Java backend
npm run c#-dist      # build + preview + C# backend
npm run rust-dist    # build + preview + Rust backend
npm run aspx-dist    # build + preview + ASPX backend (Windows only)
```

> `npm run shearphoto` is an alias for `npm run dev`; `npm run <backend>` (for example `npm run php`) starts only the backend; `npm run stop` stops all project services. See [Backend Documentation](#backend-documentation) for the API contract.

**3. Build and deploy**

`npm run build` outputs `apps/shearphoto-vue/dist/` with the core JS/CSS, runtime modules and sample images bundled. Deploy that directory to the site root; there is no need to copy `shearphoto_common/static/`. The screenshot endpoint is provided by your backend and passed through `uploadUrl`.

### Option 2: npm package (Vue 3 / Vite / Webpack projects)

```bash
npm install shearphoto
```

See [Vue 3 Usage](#vue-3-usage).

### Option 3: Static files (plain HTML / traditional pages)

Copy `shearphoto_common/` into a web-accessible location and include `shearphoto.js` (built-in styles are injected automatically); see [Quick Start](#quick-start).

> The package ships TypeScript definitions (`index.d.ts`), so no extra types package is needed. Local development requires Node.js >= 22.12; the runtime has no Node dependency.

---

## Live Demos

All examples are deployed to GitHub Pages; see [Installation and Running](#installation-and-running) for local startup.

| Category | Example | Description | Online | Local URL |
| --- | --- | --- | --- | --- |
| Native `<script>` | `index.html` | Includes `shearphoto.js` directly (built-in styles are injected automatically), no build step | [Run online](https://mingge8888.github.io/shearphoto/index.html) | Static page in the repo root; serve the root yourself |
| ESM modules | `index-module.html` | Loads `shearphoto.esm.js` via `<script type="module">`, no build step | [Run online](https://mingge8888.github.io/shearphoto/index-module.html) | Static page in the repo root; serve the root yourself |
| Vue 3 (browser ESM) | `index-vue.html` | Imports local Vue runtime files via importmap, no build step | [Run online](https://mingge8888.github.io/shearphoto/index-vue.html) | Static page in the repo root; serve the root yourself |
| Product magnifier | `magnifier.html` | Product-image magnifier with live preview, no build step | [Run online](https://mingge8888.github.io/shearphoto/magnifier.html) | Static page in the repo root; serve the root yourself |
| Vue 3 (single-file component) | `apps/shearphoto-vue/src/views/index.vue` | Requires Vite / Vue CLI + npm package build | [View source](https://github.com/mingge8888/shearphoto/blob/master/apps/shearphoto-vue/src/views/index.vue) | `http://127.0.0.1:9527/` |

> The live demos only cover frontend interactions such as picking, rotation and effects; saving screenshots needs the local demo endpoint, see [Installation and Running](#installation-and-running).

---

## Quick Start

First pick your integration style:

| Scenario | Recommended entry point |
| --- | --- |
| Vue 3 project | [Vue 3 Usage](#vue-3-usage) |
| Plain HTML / traditional pages | Steps 1–4 below (see step 5 for ESM) |
| Just want to see it working | Go back to [Installation and Running](#installation-and-running) |

### 1. Include the assets

Place the whole `shearphoto_common` directory somewhere the site can access. The examples below assume it sits in the site root; the core injects the built-in styles automatically, so no CSS import is needed:

```html
<script src="shearphoto_common/core/shearphoto.js"></script>
```

### 2. Prepare the container

```html
<div id="my-photo"></div>
```

### 3. Initialize

```html
<script>
  window.shearphoto.MINGGE(function () {
    var photo = new shearphoto;
    photo.init({
      container: "my-photo",
      //Output size limits: required
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop"
    });
  });
</script>
```

> `shearphoto.MINGGE(fn)` is equivalent to running `fn` once the DOM is ready.
> Effects, GIF, the HEIC decoder and UA device detection load on demand and do not need to be included up front.
> Device detection APIs are synchronous; `await loadUA()` first when the first result must be accurate.
> If DOM readiness does not matter, omit `MINGGE` and call `init` directly after `new shearphoto`.

A `ready` hook fires when the plugin finishes loading; the callback receives the instance:

```js
var photo = new shearphoto;
photo.on("ready", function (instance) {
  //instance === photo; the plugin is fully initialized
});
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  ready: function (instance) {
    //or pass it directly in init
  }
});
```

`pluginUrl` points to the runtime module directory (default `"shearphoto-plugin"`, resolved relative to the directory containing the core JS file). `uploadUrl` is required when saving screenshots and is the screenshot endpoint URL (it is not concatenated automatically). Without it you can still initialize and crop, but clicking save shows a tip. Image URLs and saved result URLs are used as-is.

### 4. Load an image directly

```js
photo.run("photo/1.jpg");
```

### 5. Module / ESM import

The native `<script src>` and ESM entry share the same core, so options, callbacks and methods are identical.

```html
<script type="module">
  import shearphoto from "./shearphoto_common/core/shearphoto.esm.js";

  shearphoto.MINGGE(function () {
    var photo = new shearphoto;
    photo.init({
      container: "my-photo",
      //Output size limits: required
      saveImgDimension: [250, 100, 50],
      uploadUrl: "/api/crop"
    });
  });
</script>
```

The ESM entry also provides named exports:

```js
import shearphoto, { Camera, MyAjax, loadEffects, loadUA, deviceInfo, isTouch, isMobile, isIPad, addLang, loadLang, langs } from "./shearphoto_common/core/shearphoto.esm.js";
```

`shearphoto.esm.js` and `shearphoto.js` have identical functionality; only the export style differs. Include it directly — there is no need to generate it yourself.

In Vite / Webpack you can import it directly, or configure an alias:

```js
import shearphoto from "@/shearphoto_common/core/shearphoto.esm.js";
```

Notes:

- The ESM entry depends on `window` and the DOM, so SSR is not supported;
- The ESM entry exposes the constructor as the default export and does not rely on `window.shearphoto`;
- Do not load both `shearphoto.js` and `shearphoto.esm.js` on the same page, or the core will run twice;
- See [index-module.html](index-module.html) for a complete example.

---

## Vue 3 Usage

### Installation

```bash
npm install shearphoto
```

The component requires Vue 3, with a peer dependency range of `^3.2.0` (that is, `>=3.2.0 <4.0.0`); if your project already has a matching Vue 3, you do not need to install it again. The current demo project uses Vue 3.5.47. The package already bundles the core JS, effects engine, styles, images and TypeScript definitions (`index.d.ts`), so nothing else needs to be downloaded or installed.

The corresponding options:

```js
const options = {
  //Output size limits: required; the array length is the number of images generated and uploaded
  saveImgDimension: [250, 100, 50],
  //Screenshot endpoint: required when saving
  uploadUrl: "/api/crop"
};
```

### Register the plugin

```js
import { createApp } from "vue";
import shearphotoplugin from "shearphoto";
import App from "./App.vue";

createApp(App).use(shearphotoplugin).mount("#app");
```

### Use the component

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
  console.log("shearphoto instance:", instance);
}

function fail(error) {
  console.error("Initialization failed:", error);
}
</script>
```

> `container` is injected by the component automatically — **do not pass it yourself**.

See [apps/shearphoto-vue/src/views/index.vue](apps/shearphoto-vue/src/views/index.vue) for a complete runnable example, including annotations for every option, events and ref method calls.

### Events

| Event | Arguments | Description |
| --- | --- | --- |
| `complete` | `array` (`shearphotoresult[]`) | Cropping finished; returns backend data |
| `ready` | `object` (`shearphotoinstance`) | Component initialization finished |
| `error` | `object` (`Error`) | Core loading or initialization failed |

> Load failures, save failures, crop-box changes, magnifier enter/leave and pre-submit handling can also be subscribed as instance events: `photo.on("fail" | "cropChange" | "loadImgEve" | "afterLoad" | "beforeSubmit" | "magnifierHoverIn" | "magnifierHoverOut", fn)`, and unsubscribed with `photo.off(...)` when needed. They are instance events, not the component events above; see [Event Hooks in Detail](#event-hooks-in-detail).

### Calling methods through ref

```js
spRef.value.save();                  //Save the screenshot
spRef.value.load("photo/3.jpg"); //Import by URL; the URL is loaded as-is
spRef.value.loadFile(file);           //Import a File from an external input
spRef.value.importAlbum(list, { mode: "append" }); //Append album items at runtime
spRef.value.zoom(1.2);                //Zoom in by 20%
spRef.value.applyEffect("美肤");      //Apply an effect
spRef.value.rotate("left");          //Rotate left
spRef.value.rotate("right");         //Rotate right
spRef.value.again();                 //Choose again
spRef.value.setProportional(3 / 4);  //Change the ratio
spRef.value.showTip("图片已保存", { duration: 3000 }); //Tip at the top of the plugin
spRef.value.hideTip();              //Hide the top tip with the original animation
spRef.value.instance;                //Raw shearphoto instance
```

### Notes

1. `options` is only read when the component mounts; changing `options` does not rebuild the instance. Remount the component (for example by changing its `key`) when the whole configuration must take effect. Note that `extraParams` is passed by object reference: modifying its fields in place after mounting is picked up by the built-in save button on the next submission;
2. Use the `@complete` event when cropping finishes; if you configure `complete` in `options`, the hook runs before the built-in completion screen and can return `false` to skip it, see [`complete`](#complete);
3. The package only publishes an ESM entry, intended for modern bundlers such as Vite, Webpack and Rollup, so `import` is recommended. The entry depends on the browser `window` and DOM when executed, so it cannot be loaded directly in Node and CommonJS `require()` is not supported;
4. `vue` is not bundled; your project must provide Vue 3. The peer dependency range is `^3.2.0` (that is, `>=3.2.0 <4.0.0`), and the current demo project uses 3.5.47. npm 7+ usually installs peer dependencies automatically.

---

## Options Overview

Native usage passes options through `photo.init(options)`; Vue passes them through the component's `:options`. Options you omit fall back to the defaults in `window.shearphoto.defaults`. An instance can only be initialized once; to reinitialize, call `destroy()` first, then `new shearphoto`.

> For brevity, the examples in this document may omit `container`, `pluginUrl` and `uploadUrl`. In real usage, add them as described in [Quick Start](#quick-start): `container` is required for `init`, and `uploadUrl` is required when saving (not needed when `localSave: true`).
>
> Documentation conventions: `|` in a type means any one of the listed forms; the Default column matches `window.shearphoto.defaults`; **Required** options must be provided to `init`; `false` usually disables the corresponding feature, as stated in each option's description.

### Mounting and basics

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `container` | `string \| HTMLElement` | **required** | Mount container; accepts an element id or a DOM object; see [container](#container) |
| `pluginUrl` | `string` | `"shearphoto-plugin"` | Runtime module directory (effects / gif / heic / ua / worker / lang); resolved relative to the directory containing the core JS file, or set to a root path or CDN URL; see [pluginUrl](#pluginurl) |
| `injectCss` | `boolean` | `true` | Whether to inject the built-in styles automatically; no separate CSS is needed by default, or pass `false` when the page already includes the stylesheet |
| `lang` | `string` | `""` | UI language: a language code `zh` / `en` / `zh-TW` / `ja` / `ko` / `ru` / `de` / `fr`, or an external language-pack URL (relative paths such as `"./js/xx.mjs"` resolve against the current page URL; `http(s)://...` URLs load as-is). `zh` is built in, other codes load their pack on demand, and a failed load falls back to Chinese during `init`. Empty means Chinese. The language is global: with multiple instances, the last one set wins; see [Multi-language](#multi-language) and [lang](#lang) |
| `ready` | `function \| false` | `false` | Fires when initialization completes (before `init` returns); callback argument is `instance`. Configure it in `init` or subscribe with `photo.on("ready", fn)` (register before `init`); see [ready](#ready) |

### Upload and saving

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `uploadUrl` | `string` | required when saving | Screenshot endpoint URL; the plugin does not join paths automatically. Initialization works without it, but clicking save shows a tip; not needed when `localSave: true`; see [API contract](#api-contract) |
| `saveTimeout` | `number` | `90000` | Timeout in milliseconds for saving screenshots via Ajax upload, 90 seconds by default; `0` disables the timeout; applies to backend upload mode only and is not used when `localSave: true` |
| `localSave` | `boolean` | `false` | Detach from the backend: when `true`, screenshots are not uploaded; local Blob URLs are generated and `complete` still fires; see [localSave](#localsave) |
| `extraParams` | `object \| false` | `false` | Extra business fields submitted to the backend; `false` means nothing is attached. Used automatically by the built-in save button only; see [extraParams](#extraparams) |
| `beforeSubmit` | `function \| false` | `false` | Hook before submitting `(postData, instance)`; modify `postData` directly to take effect; return `false` to cancel; see [beforeSubmit](#beforesubmit) |
| `loadImgEve` | `function \| false` | `false` | Fires after the imported image finishes loading; callback arguments are `(image, event)`. Use it to read image dimensions or update the UI; also available as `photo.on("loadImgEve", fn)`; see [loadImgEve](#loadimgeve) |
| `complete` | `function \| false` | `false` | Fires after saving succeeds; callback arguments are `(serverdata)`, where `serverdata` is the result array. Returning `false` from the callback configured in `init` or assigned to `photo.complete` skips the built-in completion screen; also available as `photo.on("complete", fn)`; see [complete](#complete) |
| `fail` | `function \| false` | `false` | Fires when loading an image or saving the screenshot fails; callback arguments are `(error, instance)`, where `error` contains `type`, `code`, `message` and `detail`. Also available as `photo.on("fail", fn)`; see [fail](#fail) |

### Editor and crop box

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `scopeWidth` | `number \| string` | `500` | Desktop editor width; accepts a number, percentage or `"auto"`. Percentages are based on the mount container width and `"auto"` equals `"100%"` |
| `scopeHeight` | `number \| string` | `500` | Desktop editor height (sh). A percentage or `"auto"` directly takes that percentage of the current actual crop-area width (`"auto"` equals `"100%"`); when sh and `scopeWidth` (sw) are both fixed numbers, height is scaled with the current actual crop-area width by `sh / sw`; when sh is a fixed number and `scopeWidth` (sw) is a percentage / `"auto"`, height directly uses sh's value with no upper limit |
| `proportional` | `(number \| string)[]` | `[1, "35%", "35%"]` | `[aspect ratio, initial crop box width, initial crop box height]`; width/height accept `"37%"` meaning 37% of the crop-area width and update responsively; a first value of `0` means free ratio and both width and height take effect; when the ratio is not `0`, the height is derived from the width and the third value is ignored; see [proportional](#proportional) |
| `min` | `number` | `50` | Minimum size allowed for the crop box |
| `max` | `number \| "auto"` | `"auto"` | Maximum working-image size: a number caps the longest edge (never upscales); `"auto"` scales the image up or down proportionally to the largest size that fits inside the crop area (small images are upscaled) and adjusts automatically when the viewport / crop area changes |
| `isStretchCrop` | `boolean` | `true` | Whether the 8 handles can be dragged to resize the crop box; when `false`, the 8 resize handles disappear and the box can only be dragged as a whole; on mobile `mobileIsStretchCrop` takes effect; handles are created or removed dynamically when switching between PC and mobile breakpoints |
| `roundCrop` | `boolean` | `false` | Whether the crop box is displayed as a circle; when enabled, the corner handles are repositioned along the rounded/ellipse edge (all 8 resize handles remain); a non-1:1 ratio turns it into an ellipse; it affects the editor only and does not change the `previewRound` preview shape |
| `cropHandleSize` | `number \| [number, number]` | `[8, 8]` | Width and height of the 8 resize handles (CSS content-box pixels, excluding the 1px border); a number means a square, `[width, height]` sets width and height separately; top/bottom midpoints are horizontal, and left/right midpoints are automatically vertical with width and height swapped; round crop keeps the configured width and height with a radius based on half the border-box short side including the 1px border (`min(width, height) / 2 + 1px`, circle or pill shape); default `[8, 8]`; see [cropHandleSize](#crophandlesize) |
| `traverse` | `boolean` | `true` | Whether the large image follows when the crop box is dragged or resized |
| `isExternalApiTip` | `boolean` | `false` | Whether top tips are shown during external API operations; when `false` (default), external API operations do not show tips, external image imports (`run` / `loadFile`) and `autoLoadImg` keep the widget hidden while loading and show it once the image enters the crop area, while built-in UI interactions and explicit `showTip()` / `hideTip()` calls are unaffected; see [isExternalApiTip](#isexternalapitip) |
| `afterLoad` | `function \| false` | `false` | Fires after the image is loaded and displayed in the crop area; callback arguments are `(image, instance)`. Use it to read the current image info, and return `false` to abort this load; also available as `photo.on("afterLoad", fn)`; see [afterLoad](#afterload) |
| `cropChange` | `function \| false` | `false` | Fires on crop-box drag/resize, image zoom/rotation, effect switch or restoring the original, ratio or layout changes; callback arguments are `(crop, image)`. Also available as `photo.on("cropChange", fn)`; see [cropChange](#cropchange) |

### Preview and appearance

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `preview` | `number \| string \| (number \| string \| [number \| string, number \| string])[] \| false` | `[150]` | Live preview sizes: a number is a square, `[width, height]` is a rectangle, and `"10%"` is relative to the mount container width (both width and height use the container width and are recalculated when it changes); a single non-array number or percentage means one square preview; `false` disables previews; see [preview](#preview) |
| `mode` | `"crop" \| "magnifier"` | `"crop"` | Work mode: `"crop"` (default) for normal cropping; `"magnifier"` for product-image magnifier mode: entering the image with a mouse or touching it with one finger shows the crop box without a button press, its center follows the pointer/finger and stays inside the image, and it hides on leave/lift; saving is disabled; see [mode](#mode) |
| `cursor` | `{ crop?: string, magnifier?: string }` | `{ crop: "move", magnifier: "" }` | Default cursor for the main image and crop-box area in each mode; accepts CSS `cursor` strings such as `"default"`, `"pointer"`, `"zoom-in"`, `"grab"`; an empty string disables the custom cursor and uses the page/browser default; omitted or non-string values fall back to the mode default; see [cursor](#cursor) |
| `magnifierHoverIn` | `function \| false` | `false` | Fires when magnifier mode enters the actual visible image area; callback arguments are `(event, instance)`. Use it to show an external preview or custom UI; also available as `photo.on("magnifierHoverIn", fn)`; see [magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout) |
| `magnifierHoverOut` | `function \| false` | `false` | Fires when magnifier mode leaves the actual visible image area; callback arguments are `(event, instance)`. Use it to hide the external preview or custom UI; also available as `photo.on("magnifierHoverOut", fn)`; see [magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout) |
| `previewSource` | `"preview" \| "original"` | `"preview"` | Whether the right-side preview uses the preview image or the original image: `"preview"` (default) uses the current editing preview; `"original"` prefers the original image (an active effect still shows the effect result); see [previewSource](#previewsource) |
| `previewRound` | `boolean` | `false` | Whether previews are displayed as circles; a true circle at 1:1, an ellipse for other ratios; the saved result screen follows the same style; see [preview](#preview) |
| `maskBgColor` | `string \| false` | `"#000"` | Mask background color; accepts CSS colors such as `#000`, `rgba(0, 0, 0, 0.7)` and named colors; `false`, an empty string or `"transparent"` disables the mask and clears the shadow CSS; see [maskBgColor / maskBgOpacity](#maskbgcolor-maskbgopacity) |
| `maskBgOpacity` | `number` | `0.7` | Mask opacity in the range `0~1`, multiplied by any alpha in the color; `0` hides the mask and clears the shadow CSS; see [maskBgColor / maskBgOpacity](#maskbgcolor-maskbgopacity) |
| `cropBgColor` | `string \| false` | `""` | Background color inside the crop box; empty string means no color; supports CSS colors with alpha, e.g. `"rgba(255, 0, 0, 0.35)"`, `"#ff000080"`; `false` or `"transparent"` disables it; see [cropBgColor](#cropbgcolor) |
| `bgStyle` | `string \| boolean` | `true` | Background for the select box and crop area; `true` uses the default checkerboard, `false` or `"none"` clears it, and a string sets the CSS `background` (color, image, gradient); see [bgStyle](#bgstyle) |
| `cropBorder` | `number \| false` | `0` | `0` means a dynamic border; a value greater than `0` sets the static border thickness; `false` disables the border; see [cropBorder](#cropborder) |
| `cropBorderStyle` | `string` | `"solid"` | Static border style; applies when `cropBorder > 0`; accepts CSS `border-style` values such as `"solid"`, `"dashed"`, `"dotted"`; see [cropBorderStyle](#cropborderstyle) |
| `cropBorderColor` | `string` | `"#FFF"` | Static border color; applies when `cropBorder > 0`, white by default; accepts CSS colors with alpha, such as `"#FFF"`, `"rgba(255, 0, 0, 0.8)"`; see [cropBorderColor](#cropbordercolor) |

### Image sources and toolbar

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `selectImage` | `boolean \| string \| { show, text }` | `true` | Choose Photo entry: `false` hides it; a string shows the entry and changes the button text; an object sets both `show` and `text`; see [selectImage and camera](#selectimage-and-camera) |
| `camera` | `boolean \| string \| { show, text }` | `true` | Camera entry: `false` hides it; a string shows the entry and changes the button text; an object sets both `show` and `text`; also hidden on HTTP or when `getUserMedia` is unsupported; see [Camera Capture](#camera-capture) |
| `album` | `array \| { list, text, title, show } \| false` | `false` | Album data in the form `[{ src, url }]`; you can also use `{ list, text, title, show }` to configure the data, button text, dialog title and visibility together; disabled by default; see [album](#album) |
| `hideSaveAndAgain` | `boolean` | `false` | At initialization, remove the “重新选择” (reselect) and “保存截图” (save) button nodes (including their wrapper) from the bottom toolbar, suitable when an external UI handles saving / reselecting |
| `hideRotateAndZoom` | `boolean` | `false` | At initialization, remove the left/right rotate buttons and the whole zoom bar (including both magnifier buttons) from the bottom toolbar, suitable when an external UI handles rotating / zooming |

### Import and format limits

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `imageTypes` | `string[] \| string \| false` | All supported types | Image types allowed for import; `false` disables the custom extension allowlist but still validates image types; see [imageTypes](#imagetypes) |
| `excludeImageTypes` | `string[] \| string \| false` | `false` | Types excluded from `imageTypes`, such as `["gif"]`; once excluded, the built-in picker, `loadFile` and `run` all reject that type; see [excludeImageTypes](#excludeimagetypes) |
| `selectImgSize` | `number` | `50` | Maximum size of a selected image (MB) |
| `loadImgZip` | `[number, number] \| false` | `[1200, 0.9]` | Compress before loading large images: `[longest edge, quality]`; `false` disables compression; only images that are actually scaled / re-encoded use a `blob:` preview, while uncompressed images keep their original URL; see [loadImgZip](#loadimgzip) |
| `autoLoadImg` | `string` | `""` | Image URL loaded automatically after init (e.g. `"./xxx.jpg"`); empty disables it; governed by `isExternalApiTip`; in silent mode the widget stays hidden until the image is in the crop area and failures return to the initial picker screen; see [autoLoadImg](#autoloadimg) |

### Output and effects

> Uploading always uses HTML5: images are compressed locally in the browser and submitted right after cropping.

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `saveImgDimension` | `number[] \| number \| string` | Required for crop; `[0]` in magnifier | Output size limits; `0` means unlimited; the array length is the output count; required for crop and optional in `mode: "magnifier"`; see [saveImgDimension](#saveimgdimension) |
| `saveImgQuality` | `number` | `0.95` | Output quality of the screenshot, from `0` to `1`; applies to JPEG / WebP only, PNG is lossless and ignores it; see [Output format and transparency](#output-alpha) |
| `saveImgType` | `"auto" \| "jpg" \| "jpeg" \| "png" \| object` | `"auto"` | Output format for saving: `"auto"` follows the source format; `"jpg"` / `"png"` force all outputs; an object maps by source format, e.g. `{ gif: "jpg", png: "jpg", "*": "auto" }`, where source keys may be extensions or MIME types (case-insensitive), `"*"` matches any unlisted format and may be `"auto"` to follow the system default; exact keys take priority. Only jpg / png / auto (`jpeg` is treated as `jpg`) are valid values and others are ignored; PNG / APNG transparency is preserved, while transparent areas are flattened to white when converting to JPG; a GIF forced to a static format skips the GIF module and uses its first frame |
| `baseTier` | `"output" \| "native"` | `"output"` | Max tier base: `"output"` uses the largest actual output as the base and scales the other tiers from it; `"native"` uses the native crop size as the base and scales from the native max tier. Default `"output"` balances sharpness and performance; see [baseTier](#basetier) |
| `effectCropOrder` | `"crop-first" \| "effect-first"` | `"crop-first"` | Order of effects and base-tier cropping when saving static images: `"crop-first"` (default) crops the base tier according to `baseTier` first, then applies the effect; `"effect-first"` applies the effect to the whole original image first, then crops the base tier; the other tiers are always scaled from the base tier; see [effectCropOrder](#effectcroporder) |
| `isEffects` | `boolean` | `true` | Whether to enable the effects bar on desktop; `false` removes the effects bar entirely, freeing its layout width, while external API effect calls still work; see `mobileIsEffects` for mobile |
| `effectsWidth` | `number \| string` | `"auto"` | Effects bar width; defaults to `"auto"`, which writes no fixed width and lets the effect names size the bar (not 100%); a number means pixels, while percentages are relative to the mount container width; capped at 20% of the mount container width; when too narrow the title and effect names are ellipsized instead of overflowing into the crop area |

### Mobile

| Option | Type | Default | Description |
| --- | --- | :---: | --- |
| `mobile` | `boolean` | `true` | Whether to enable the responsive mobile layout; see [Mobile Adaptation](#mobile-adaptation) |
| `mobileBreakpoint` | `number` | `760` | Viewport width threshold (in pixels) that triggers the mobile layout; see [Mobile Adaptation](#mobile-adaptation) |
| `forceDevice` | `"auto" \| "mobile" \| "pc"` | `"auto"` | Forced device: `"auto"` detects by viewport width; `"mobile"` forces the mobile layout; `"pc"` forces the desktop layout. A forced value takes priority over `mobile: false`, and viewport changes no longer switch the layout |
| `mobileScopeWidth` | `number \| string` | `"100%"` | Editor width on mobile; exactly the same rules as `scopeWidth`, fills the container by default, and only affects mobile; mobile is a responsive viewport, so percentages are recommended (default `"100%"`), while fixed pixels are only for cases that truly need a fixed size; see [Mobile Adaptation](#mobile-adaptation) |
| `mobileScopeHeight` | `number \| string` | `"100%"` | Editor height on mobile; same rules as `scopeHeight`: a percentage or `"auto"` takes that percentage of the current actual crop-area width, sh and `mobileScopeWidth` both fixed numbers scale by `sh / sw`, and a fixed sh with a percentage / `"auto"` sw directly uses sh's value with no upper limit; the default `100%` gives a square matching the crop-area width; mobile is a responsive viewport, so percentages are recommended (default `"100%"`), while fixed pixels are only for cases that truly need a fixed size; only affects mobile; see [Mobile Adaptation](#mobile-adaptation) |
| `mobilePreview` | `"auto" \| true \| false \| number \| string \| (number \| string \| [number \| string, number \| string])[]` | `false` | Mobile-only preview configuration: defaults to `false`, which disables previews on mobile (desktop is unaffected); set it to `"auto"` or `true` to follow the global `preview`; numbers, percentages, `[width, height]` and arrays follow exactly the same rules as `preview`; see [Mobile Adaptation](#mobile-adaptation) |
| `mobilePreviewRound` | `boolean \| "auto"` | `"auto"` | Whether previews are displayed as circles on mobile; defaults to `"auto"`, which follows the global `previewRound`; an explicit `true` / `false` takes priority on mobile |
| `mobileIsEffects` | `boolean \| "auto"` | `"auto"` | Whether to enable the effects bar on mobile; defaults to `"auto"`, which follows the global `isEffects`; an explicit `true` / `false` takes priority on mobile; `false` hides the effects bar and frees its layout width while external API effect calls still work |
| `mobileIsStretchCrop` | `boolean \| "auto"` | `false` | Whether resizing is allowed on mobile; defaults to `false`: the 8 resize handles disappear and the crop box can only be dragged as a whole; `true` shows the handles; `"auto"` follows the global `isStretchCrop`; does not affect pinch-to-zoom, which is controlled by `mobilePinch`; handles are created or removed dynamically when switching breakpoints; see [Mobile Adaptation](#mobile-adaptation) |
| `mobileRoundCrop` | `boolean \| "auto"` | `"auto"` | Whether the crop box is displayed as a circle on mobile; defaults to `"auto"`, which follows the global `roundCrop`; an explicit `true` / `false` takes priority on mobile |
| `mobilePinch` | `boolean` | `true` | Whether pinch-to-resize is enabled on mobile; when `false`, two-finger gestures no longer resize the crop box; see [Mobile Adaptation](#mobile-adaptation) |
| `isTouch` | `boolean` | `true` | Whether touch interactions are enabled; defaults to `true`, and setting it to `false` disables all touch/gesture interactions while mouse interactions remain unaffected; unrelated to the static API `window.shearphoto.isTouch()` |

> `scopeWidth` / `scopeHeight` only apply to desktop, while `mobileScopeWidth` / `mobileScopeHeight` only apply to mobile. All four accept a number, percentage or `"auto"`. For **width (sw)**, percentages and `"auto"` are based on the mount container width (not the viewport), and `"auto"` equals `"100%"`. **Height (sh)** follows three rules: a percentage or `"auto"` sh directly takes that percentage of the current actual crop-area width; when sh and sw are both fixed numbers, height is scaled with the current crop-area width by `sh / sw`; when sh is a fixed number and sw is a percentage / `"auto"`, height directly uses sh's value with no upper limit.
>
> When the window is resized, the layout is recalculated automatically and switches between desktop and mobile instantly; the loaded image, rotation and effects are preserved.
>
> Mobile is a responsive viewport, so `mobileScopeWidth` / `mobileScopeHeight` should use the default `"100%"` or percentages; fixed pixels are only for cases that truly need a fixed size and can look disproportionate across screen widths.
>
> `max` defaults to `"auto"`: the working image takes the largest size that fits inside the crop area (small images are upscaled proportionally) and is recalculated when the window / container size changes. Set a number to cap the longest edge instead, which never upscales.

---

<a id="multi-language"></a>

## Multi-language

The core includes Simplified Chinese (`zh`) built in and provides the following language packs loaded on demand: `zh-TW` (Traditional Chinese), `en` (English), `ja` (Japanese), `ko` (Korean), `ru` (Russian), `de` (German), and `fr` (French). Both the npm package and the native distribution include these packs — no manual copying or importing is required.

### `lang`

Set the UI language with `init({ lang })`; the default is `""` (Simplified Chinese). Three forms are supported:

| Form | Example | Resolution and loading |
| --- | --- | --- |
| Language code | `"en"`, `"zh-TW"` | `zh` is built in; other codes apply directly when already registered, otherwise `lang/<code>.mjs` loads on demand from `pluginUrl` (`pluginUrl` resolves relative to the core JS directory by default) |
| Relative path | `"./shearphoto_common/core/shearphoto-plugin/lang/en.mjs"` | Resolved against the current page URL (`window.location.href`), independent of the core JS and `pluginUrl` directories, and unaffected by a `<base>` tag |
| Absolute URL | `"https://cdn.example.com/lang/en.mjs"` | Loaded as-is; `http://` and `https://` are supported |

```html
<script src="shearphoto_common/core/shearphoto.js"></script>
<script>
  var sp = new shearphoto();
  sp.init({
    container: "my-photo",
    saveImgDimension: [250, 100, 50],
    lang: "en" // loads the en pack on demand; omit lang to request no pack
  });
</script>
```

A non-Chinese language pack passed to `init` loads after the plugin finishes initialization (`ready`). With no `lang`, no pack is requested. If loading fails during `init`, it falls back to Simplified Chinese; you can also call `shearphoto.loadLang(code)` to preload a pack (the returned Promise rejects on failure).

### External language packs

An external language pack is an ES module (`.mjs`) file. Its dictionary is a flat `{ "key": "text" }` object using the same keys as the built-in `LANG.zh`; values must be strings, missing keys fall back to `zh`, and placeholders such as `{effect}` must be preserved. Template:

```js
// xx.mjs: external pack for language code xx
const dict = {
  "ui.save": "Custom save",
  "ui.camera": "Camera",
  "effect.applied": "{effect} is already applied",
  "effect.applying": "Applying {effect}…"
};

// Write to the page registry so the core can identify the language code
window.shearphotos = window.shearphotos || {};
window.shearphotos.langPacks = window.shearphotos.langPacks || {};
window.shearphotos.langPacks["xx"] = dict;

// Register immediately if the core is already loaded
if (window.shearphoto && window.shearphoto.addLang) {
  window.shearphoto.addLang("xx", dict);
}

// Default export for manual imports
export default dict;
```

When loaded by URL through `lang` or `loadLang`, the module must register itself as shown above; only the manual `import` + `addLang` path may export a dictionary without self-registering. Language codes may contain letters, digits, underscores and hyphens only (for example `xx` or `pt-BR`); when the filename matches the language code (for example `en.mjs` for `en`), the core identifies it directly. Loading the same pack twice is idempotent (same-key merge). `javascript:`, `vbscript:` and `data:` URLs are rejected. Instance `setLang(...)` and `shearphoto.loadLang(...)` reject when a pack fails to load.

### Custom languages

To register a language without a separate pack file, pass a dictionary directly (same `dict` format as above; missing keys fall back to `zh`):

```js
shearphoto.addLang("xx", { "ui.save": "Custom save" });
shearphoto.setLang("xx");
shearphoto.langs(); // registered languages, always includes "zh"
```

### Switching languages

- Global switch: `shearphoto.setLang(code)`, returns `true` / `false`;
- Switch the current instance only: `sp.setLang(code)` accepts a language code or an external pack URL, returns a Promise, loads the pack on demand, and refreshes only that instance after loading; it rejects on failure;
- Refresh a specific scope only: `shearphoto.setLang(code, scope)` accepts an instance or a DOM element without changing the global language.

```js
sp.setLang("ja").then(function () {
  // switched successfully
});
```

`setLang` only refreshes `data-shearphoto-lang` text nodes, `title` / `aria-label` and effect-panel labels; it never rebuilds the DOM. Lookup order: `t(key, { lang })` → current language → `zh` → return the key itself. The language is global: with multiple instances, the last one set wins.

### Manual registration

Regular usage only needs `lang` with a language code or pack URL; manual importing is not required. Import and register a pack manually only when your bundler should include it statically, when it must be ready synchronously before initialization, or when the dictionary file only exports a dictionary and does not register itself:

```js
import { shearphoto, addLang } from "shearphoto";
// Repository / native ESM examples can import by path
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

## Options in Detail

> The Options Overview lists all options and default values. The sections below group the options that need extra explanation by feature area; use the overview table for the rest. Event hooks (`ready`, `loadImgEve`, `afterLoad`, `cropChange`, `magnifierHoverIn`, `magnifierHoverOut`, `beforeSubmit`, `complete`, `fail`) are documented separately in [Event Hooks in Detail](#event-hooks-in-detail).

### Mounting and basics

#### `container`

You can pass an id string or a DOM object directly:

```js
photo.init({ container: "my-photo", saveImgDimension: [250, 100, 50] });
photo.init({ container: document.getElementById("my-photo"), saveImgDimension: [250, 100, 50] });
```

The plugin does not center, float or add margins to the container, nor does it modify the container's existing inline styles or class names; plugin content starts from the left edge of the container by default. If you need centering, handle it in your own container, for example:

```html
<div style="display:flex; justify-content:center;">
  <div id="my-photo"></div>
</div>
```

#### `pluginUrl`

Specifies the **runtime module directory** (effects, gif, heic, ua, worker and `lang/`), defaulting to `"shearphoto-plugin"`. It is independent of the backend endpoint `uploadUrl`.

- Relative paths are fixed against the directory containing `shearphoto.js` (defaults to `shearphoto-plugin/` next to the core); root paths (`/static/core/shearphoto-plugin`) and CDN URLs are also supported;
- Image URLs for `run` / `load` and album `src` / `url` are used as-is and are never joined with `pluginUrl`.

```js
photo.init({
  container: "my-photo",
  pluginUrl: "/static/core/shearphoto-plugin",
  saveImgDimension: [250, 100, 50]
});
```

### Upload and saving

<a id="api-contract"></a>

#### `uploadUrl` and the API contract

`uploadUrl` is the address of your upload endpoint. The plugin only handles frontend cropping and submission and does not restrict the backend language, as long as the endpoint follows the contract below. `uploadUrl` is required when saving screenshots: without it you can still initialize, pick and crop, but clicking save shows a tip; when `localSave: true` is enabled, no backend or `uploadUrl` is needed.

Integration takes three steps:

| Step | What you need to do |
| --- | --- |
| 1 | Provide a backend endpoint that accepts `POST multipart/form-data` |
| 2 | Read the image and parameters using the field table below, save them, and return a JSON array |
| 3 | Put the endpoint address into `uploadUrl`, and the frontend can save screenshots |

> When no backend is needed, set `localSave: true` and skip the three steps above; screenshots are generated locally and `complete` still receives an array with the same shape.

##### Request

- Method: `POST`
- Type: `multipart/form-data`
- Address: the full path configured in `uploadUrl`

| Field | Type | Description |
| --- | --- | --- |
| `upImg` | Blob | Used when there is only 1 output; the cropped image file |
| `upImg[]` | Blob[] | Used for multiple outputs; repeated in `saveImgDimension` order, with no count limit |
| Fields in `extraParams` | Any | Attached and submitted as-is |

The demo backends also accept numbered fields such as `upImg1`, `upImg2`…`upImgN`; empty slots, 0-byte files and duplicated numbers are handled slightly differently per backend, so see the matching backend manual under [Backend Documentation](#backend-documentation) for the details.

##### Success response

Return HTTP 200 with a JSON array as the body, where each item corresponds to one output image (the count matches `saveImgDimension`, with no limit, in the same order):

```json
[
  {
    "ImgUrl": "file/shearphoto_file/shearphoto_6b16365d9fe72271821228_310_1.jpg",
    "ImgName": "shearphoto_6b16365d9fe72271821228_310_1.jpg",
    "ImgWidth": 150,
    "ImgHeight": 150
  }
]
```

| Field | Description |
| --- | --- |
| `ImgUrl` | Image URL; relative paths, root paths and full URLs are supported |
| `ImgName` | File name |
| `ImgWidth` / `ImgHeight` | Image dimensions |

The built-in completion screen uses the backend `ImgUrl` directly and adds no prefix, so the backend must return a fully accessible address (a root path or a full URL). The `serverdata` passed to the `complete` callback / event stays exactly as returned by the backend and is not rewritten.

```js
ImgUrl = "/static/file/shearphoto_file/a.jpg"
//final URL in the built-in completion screen: /static/file/shearphoto_file/a.jpg
```

Layout rules of the built-in completion screen:

- Every output shares one scale factor and is laid out left-aligned in rows from the top-left corner, so size differences such as `750 / 250 / 100` stay proportional; images smaller than the area keep their natural size and are never enlarged.
- The success card sits at the upper-right outside the actual result image area (directly below the images and right-aligned with the image list's right edge, covering no images and not pinned to the bottom of the whole panel); the image area still reserves room for the card, and the card is kept inside the completion layer in very small containers.
- With many or very large outputs the scale stops at the readable floor (0.25x); if they still do not fit, the image area scrolls vertically with a black, always-visible scrollbar. Output files are never cropped, resized or re-encoded.
- When the completion layer is shorter than 320px the card switches to a compact style; if `ImgWidth / ImgHeight` are missing, the layout runs again after the images load.
- Desktop and mobile share the same completion layout: mobile takes its initial size from `mobileScopeWidth / mobileScopeHeight`, and crossing the breakpoint re-reads the current mode's size and lays out again.

##### Failure response

Return HTTP 200 with this body:

```json
{ "erro": "错误原因" }
```

The plugin displays the content of `erro` directly in the UI. For cross-origin endpoints the server must allow CORS; when using cross-origin images in the album or via `run`, the image server must also return `Access-Control-Allow-Origin`. If saving still reports a tainted canvas, switch to a same-origin URL or proxy the image through your backend.

When saving fails, the UI distinguishes two cases:

| Case | UI message |
| --- | --- |
| No response at all: offline, connection refused, timeout, or a static server returning an empty response to POST | 无法连接服务器 (Cannot reach the server) |
| The backend responded, but the body cannot be parsed, contains `erro`, or an HTTP error carries a response body | 截图保存失败 (Screenshot save failed) |

To inspect the exact cause, read `detail` from [`fail`](#fail) (network error code, HTTP status code, or the raw backend response).

#### `localSave`

Default `false`. When set to `true`, the plugin does not use the backend at all: after cropping it creates local Blob URLs and never sends `uploadUrl`, so `uploadUrl` is not required. If both are configured, `localSave: true` takes priority.

```js
localSave: true
```

- `beforeSubmit` still fires; you can modify `postData.upImg` or return `false` to cancel saving;
- `complete` still fires with an array that mimics the backend response: `[{ ImgUrl, ImgName, ImgWidth, ImgHeight }]`, where `ImgUrl` is a local `blob:` URL;
- The built-in completion screen still displays the local images, and the `complete` event also fires;
- Local result URLs are released on the next save, when a new image is selected, or on `again()` / `destroy()`; download or move the data to your own storage if it must persist.

#### `extraParams`

The default is `false`, meaning no business fields are attached. Pass an object when needed:

```js
extraParams: {
  userId: 1,
  token: "abc"
}
```

`extraParams` is only used by the plugin's built-in save button; if you use your own button and call [SendServer / save](#method-sendserver), pass business fields through `postData` instead.

### Editor and crop box

#### `proportional`

Format: `[aspect ratio, initial crop box width, initial crop box height]`

> When the first value is not `0`, the height is derived from the width and the third value “initial crop box height” is ignored; the third value only takes effect when the first value is `0`.

Numeric width/height values keep the original fixed-pixel behavior. Percentage strings are relative to the **crop-area width** and update responsively when that width changes (PC follows `scopeWidth`; mobile follows the actual crop-area width determined by `mobileScopeWidth`). Height percentages are also based on the crop-area width, not its height.

```js
proportional: [1, "35%", "35%"]    // default: 1:1, width = 35% of crop-area width
proportional: [1, 130, 130]        // 1:1, fixed 130px
proportional: [3 / 4, 100, 100]    // 3:4, fixed 100px
proportional: [0, 100, 100]        // no ratio limit
proportional: [1, "37%", "37%"]    // 1:1, width = 37% of crop-area width
proportional: [0, "50%", "25%"]    // free ratio, width = 50%, height = 25% of crop-area width
```

It can also be changed at runtime:

```js
photo.SetProportional(3 / 4);
```

#### `cropHandleSize`

Sets the width and height of the 8 resize handles (four corners and four edge midpoints), default `[8, 8]`. A number sets both width and height to the same square size; `[width, height]` sets them separately. Top/bottom midpoint handles stay horizontal, while left/right midpoint handles are automatically vertical with width and height swapped. It only changes the handle width/height, not the border, color, or the extra mobile touch area. In round crop mode (`roundCrop` or mobile `mobileRoundCrop` active), all 8 handles keep the configured `[width, height]` sizes and use half the border-box short side including the 1px border (`min(width, height) / 2 + 1px`) as the corner radius to form pill-shaped ends or a true circle when width equals height; non-round crops keep square-corner rectangles.

```js
cropHandleSize: 8          // default: 8×8
cropHandleSize: [10, 6]    // corners and top/bottom midpoints 10px wide, 6px high; left/right midpoints 6px wide, 10px high; round crop keeps these sizes with `min(width, height) / 2 + 1px` radius (pill shape or circle)
```

#### `mode`

Work mode, default `"crop"`:

- `"crop"`: normal cropping mode.
- `"magnifier"`: product-image magnifier mode.

`mode` is a top-level `init` option. It only changes the crop-box interaction in the main image area and the save behavior; the right-side `preview`, external `sp.preview()` and the `cropChange` hook continue to work normally. In magnifier mode the main image and crop-box area have no cursor set by default; use `cursor.magnifier` to customize it.

In `mode: "magnifier"`:

- Moving the pointer into the image display area automatically shows the crop box; no click or mouse-button press is needed.
- As the pointer moves within the image area, the crop-box center follows the pointer in real time; near the image edges the crop box is clamped inside the image bounds.
- Moving the pointer out of the image area hides the crop box automatically; on mobile, single-finger touch is supported as well: touch-down shows the crop box, dragging follows the finger, and lifting or touch cancel hides it; two-finger gestures do not drive the magnifier.
- Entering/leaving the actual visible image area fires `magnifierHoverIn` / `magnifierHoverOut`, which can be used to show/hide an external preview or custom UI; see [magnifierHoverIn / magnifierHoverOut](#magnifierhoverin-magnifierhoverout).
- Crop-box position changes trigger `cropChange` and refresh `preview` / `sp.preview()` for the current crop box.
- Saving is disabled: clicking the save button or calling `SendServer()` / `save()` does not save, upload or generate a screenshot; set `hideSaveAndAgain: true` as well if you want to hide the save and reselect buttons from the UI.
- Crop-box size and appearance continue to use `proportional`, `cropBgColor`, `cropBorder` / `cropBorderStyle` / `cropBorderColor`, `roundCrop`, `cropHandleSize`, etc.; for example, `cropBgColor: "rgba(255, 255, 255, 0.4)"` gives a semi-transparent white lens frame, and `maskBgOpacity: 0` removes the outer shadow.

```js
mode: "crop"       // default: normal cropping
mode: "magnifier"  // product-image magnifier mode

photo.init({
  mode: "magnifier",
  proportional: [1, "35%", "35%"],          // crop-box size
  cropBgColor: "rgba(255, 255, 255, 0.4)",  // optional: semi-transparent white lens background
  maskBgColor: "#000",
  maskBgOpacity: 0.7,
  preview: [240]                            // optional: live enlarged preview on the right
});
```

#### `cursor`

Sets the default cursor for the main image and crop-box area in each work mode. Defaults:

```js
cursor: {
  crop: "move", // default: crop mode
  magnifier: "" // default: no cursor set in magnifier mode
}
```

Values accept any CSS `cursor` string such as `"default"`, `"pointer"`, `"zoom-in"` or `"grab"`. An empty string disables the custom cursor and lets the page/browser default apply. Setting only one mode keeps the other at its default; non-strings or non-object values fall back to the mode defaults. Dragging a resize handle temporarily shows the cursor for that resize direction and restores the mode default when the gesture ends; dragging the whole crop box keeps the mode default cursor.

```js
cursor: { magnifier: "zoom-in" } // magnifier uses zoom-in; crop keeps move
```

#### `isExternalApiTip`

Controls whether **external API calls** show operation tips at the top of the editor. The default is `false`, so external API calls run silently without showing tips.

- `false` (default): external API methods such as `run` / `loadFile` / `ApplyEffect` / `Rotate` / `Zoom` / `SetProportional` / `SendServer` / `again` do not show loading, success or error operation tips; external image imports (`run` / `loadFile`) and `autoLoadImg` keep the widget hidden during loading and show it only after the image enters the crop area, avoiding a visible import transition; when a load successfully enters the editor, only a pending internal loading/waiting tip is dismissed; errors still trigger `fail` and are returned to callbacks, so the workflow is unaffected;
- `true`: external API calls follow the normal UI tip flow and show loading, success or error tips as needed; external image imports and `autoLoadImg` keep the normal visible UI flow;
- Built-in UI interactions (initial source hint, select image, album, camera, effect panel clicks, toolbar rotate / zoom / choose again / save, completion layer buttons) always show tips regardless of this option; explicit `showTip()` / `hideTip()` calls are also unaffected.

```js
isExternalApiTip: false // default: silent external API calls; built-in UI tips remain
isExternalApiTip: true  // external API calls also show top tips
```

### Preview and appearance

#### `preview`

```js
preview: [150]                              // one 150×150 preview
preview: 150                                // one 150×150 preview, non-array form
preview: "10%"                              // one preview, 10% of the mount container width in both dimensions, non-array form
preview: [[150, 200]]                       // one 150×200 preview
preview: [[150, 200], [160, 210]]           // two previews
preview: [["10%", "12%"], ["12%", "15%"]]   // two previews, both dimensions relative to the mount container width
preview: ["10%"]                            // one preview, 10% of the mount container width in both dimensions, array form
preview: false                              // disable previews
previewRound: true                          // circular previews (a true circle at 1:1)
```

A number is a square; use `[width, height]` for a rectangle. An array means multiple previews, while a single non-array number or percentage is the same as one square preview. Percentage width and height are both relative to the mount container width (not the viewport width, and not the container height) and are recalculated when the container width changes.

Previews fill the first column from top to bottom with 10px spacing; when a column exceeds the crop-area height, the remaining previews continue in a new column to the right, also with 10px column spacing. The same rule applies to PC and mobile, and mobile previews also sit to the right of the editor.

If there are too many previews to fit horizontally, the tiles are scaled down proportionally so the editor is never pushed out of the container.

Previews always show the complete image range inside the crop box; when the preview and crop box aspect ratios differ, the image is scaled proportionally and centered, with background filling the remaining space.

To use the plugin as a product image magnifier, set `preview` to a larger size such as `[240]`. Dragging the image or calling `Zoom` updates the enlarged preview in real time; when saving is not needed, combine it with `hideSaveAndAgain: true` to hide the “重新选择 / 保存截图” buttons and use it as a display-only component.

#### `previewSource`

Controls whether the right-side preview uses the preview image or the original image. Defaults to `"preview"`:

- `"preview"`: uses the current editing preview (the compressed preview when `loadImgZip` is enabled).
- `"original"`: prefers the original image for the right-side preview; an active effect still shows the effect result so the preview stays consistent with the crop box.

The right-side preview only reuses existing image URLs / original pointers and never copies the image. When the right-side preview is disabled (`preview: false`, or mobile `mobilePreview` is not enabled), this source-selection logic is skipped.

```js
previewSource: "preview"   // default: use the current editing preview
previewSource: "original"  // prefer the original image in the right-side preview
```

#### `maskBgColor` / `maskBgOpacity`

The mask is the shadow around the outside of the crop box; the color and opacity are combined and written to the crop box shadow.

- `maskBgColor`: mask background color, default `"#000"`; accepts `#hex`, `rgb()`, `rgba()`, percentage channels and named colors. Any alpha in the color is multiplied by `maskBgOpacity`. `false`, `""` or `"transparent"` disables the mask and clears the shadow CSS.
- `maskBgOpacity`: mask opacity, default `0.7`, range `0~1`; values outside the range are clamped, non-numbers fall back to the default. `0` hides the mask and clears the shadow CSS.

```js
maskBgColor: "#000",                     // default black mask
maskBgOpacity: 0.7,                      // default opacity
maskBgColor: "rgba(0, 0, 0, 0.4)",       // color alpha is multiplied by maskBgOpacity
maskBgColor: "rgba(255, 255, 255, 0.4)",
maskBgOpacity: 0.5,
maskBgColor: false,                      // disable the mask and clear the shadow CSS
maskBgColor: "transparent",              // same as above
maskBgOpacity: 0                         // disable the mask and clear the shadow CSS
```

#### `cropBgColor`

Sets the background color inside the crop box. Defaults to `""` (no color). Supports CSS colors with alpha (`rgba()`, `#RRGGBBAA`, etc.); `false` or `"transparent"` disables it. The background color is cleared automatically when choosing another image, cleaning up, or leaving the editing state.

```js
cropBgColor: ""                          // default: no color
cropBgColor: "rgba(255, 0, 0, 0.35)"     // semi-transparent red
cropBgColor: "#ff000080"                 // 8-digit hex with alpha
cropBgColor: false                       // disabled
```

#### `bgStyle`

Sets the background of the select box and crop area; defaults to `true` (built-in checkerboard).

- `true`: uses the built-in checkerboard background.
- `false` or `"none"`: clears the background.
- CSS string: used directly as the `background` value, same syntax as CSS, e.g. solid color `"#0e9bd1"`, image `'url("./pattern.png")'`, repeat `'url("./pattern.png") repeat'`, gradient `"linear-gradient(...)"`.

```js
bgStyle: true                               // default: built-in checkerboard
bgStyle: false                              // clear the background
bgStyle: "#0e9bd1"                          // solid color
bgStyle: 'url("./pattern.png") repeat'      // CSS background shorthand
```

#### `cropBorder`

Crop-box border: `0` (default) shows the dynamic border; a value greater than `0` sets the static border thickness and works with `cropBorderStyle` / `cropBorderColor`; `false` disables the border, hiding the animated dashed line and clearing the crop-box CSS border without affecting resize handles.

```js
cropBorder: 0        // default: dynamic border
cropBorder: 2        // static border, 2px
cropBorder: false    // disable the border
```

#### `cropBorderStyle`

Static border style used when `cropBorder > 0`, defaults to `"solid"`; accepts CSS `border-style` values such as `"solid"`, `"dashed"`, `"dotted"`.

#### `cropBorderColor`

Static border color used when `cropBorder > 0`, defaults to `"#FFF"` (white); accepts CSS colors with alpha, such as `"#FFF"`, `"rgba(255, 0, 0, 0.8)"`.

```js
cropBorder: 2,
cropBorderStyle: "dashed",
cropBorderColor: "rgba(255, 0, 0, 0.8)"
```

When `cropBorder: false`, neither the animated dashed line nor the static border is shown, and `cropBorderStyle` / `cropBorderColor` have no effect.

### Image sources and toolbar

#### `selectImage` and `camera`

These control the “选择照片” (Choose Photo) and “拍摄照片” (Take Photo) entries respectively. Configure the button text in these same options instead of adding extra text parameters:

```js
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  // Boolean: visibility only, default text
  selectImage: true,
  // String: show the entry and use this as the button text
  // camera: "Take a photo",
  // Object: set visibility and text together
  camera: { show: true, text: "Take a photo" }
});
```

The album entry works the same way: `album` accepts the array form, or `{ list, text, title, show }` to keep the data, text, title and visibility in one option (see [album](#album)).

The three entries default to “选择图片”, “相册选取” and “拍摄照片”; passing an empty string as `text` shows the icon only.

The remaining entries reflow automatically: three are spaced as before, two are centered vertically, and one is vertically centered; when all are disabled the whole picker layer is hidden.

`camera: false` hides the camera entry completely; it is also hidden on HTTP desktop browsers or when `getUserMedia` is unsupported.

#### `album`

```js
// The sample images live in the repo demo (shearphoto_common/static/file/shearphoto-photo); the npm package does not ship them.
// Use your own image URLs in production:
album: album

// Or write it yourself; src and url are full addresses
album: [
  { src: "photo/1.jpg", url: "photo/1.jpg" },
  { src: "photo/2.jpg", url: "photo/2.jpg" }
]

// url may also be a function or a Promise: the address is resolved on click, which suits large images
album: [
  { src: "photo/thumb-1.jpg", url: function () { return fetchPhotoUrl(1); } }
]

// Keep the album entry text, dialog title, visibility and image data in one option
album: {
  list: [
    { src: "photo/1.jpg", url: "photo/1.jpg" }
  ],
  text: "Albums",                    // button text, defaults to “相册选取”
  title: "点击图片即可载入截图",      // dialog title, defaults to “点击图片即可载入截图”; pass an empty string to leave it blank
  show: true                         // whether to show the album entry, defaults to true
}
```

`src` is the image URL shown on the page, while `url` is the image URL loaded when an album item is clicked; both are used as-is with no prefix, so write full addresses. `url` may also be a function or a Promise, in which case the address is resolved on click. The default is `false` (album disabled). The sample images live in the repo demo (`shearphoto_common/static/file/shearphoto-photo`); use your own image URLs in production.

To replace or append album items after the instance has started, use [ImportAlbum / importAlbum](#method-importalbum).

### Import and format limits

#### `imageTypes`

Restricts which image types can be imported. It applies to the built-in “选择照片” picker, external `loadFile` and URL-based `run`; the `accept` of the built-in picker input is synced automatically as well.

```js
imageTypes: ["jpg", "png", "webp"] //only these three
imageTypes: ["jpg", "heic"]        //allow common phone photos
imageTypes: ["image/png"]          //MIME notation is also supported
imageTypes: "jpg,png"              //comma-separated string
imageTypes: false                  //do not use a custom extension allowlist
```

`false` only means “do not use the custom allowlist from `imageTypes`”; it does **not** mean any file can be uploaded:

- The built-in picker still filters by the extensions the plugin supports, so `.txt` cannot be selected;
- `loadFile` still validates the file MIME type, and non-image types such as `text/plain` are rejected outright;
- `run` does not pre-check extensions (to support extensionless or dynamic URLs), but the browser must be able to decode the content as an image; a real `.txt` reports `LOAD_ERROR` and never reaches the save flow.

The default is every type the plugin supports:

```js
["jpg", "jpeg", "jpe", "jfif", "png", "gif", "webp", "avif", "avifs", "jxl", "apng", "bmp", "heic", "heif", "hif", "heics", "heifs"]
```

Notes:

- Extensions are case-insensitive and may have a leading dot, such as `.jpg`;
- `jpg` automatically covers `jpeg`, `jpe` and `jfif`; `heic` automatically covers `heif`, `hif`, `heics` and `heifs`; `avif` automatically covers `avifs`;
- The `accept` of the built-in picker is generated from `imageTypes`, so only allowed types are visible in the file dialog;
- The file input used for camera fallback uses the same `accept`;
- Local files outside the allowlist show the tip “当前仅允许导入：…” (only these types can be imported: …);
- `run` only restricts URLs whose extension can be recognized; `data:` / `blob:` URLs are not type-restricted;
- Formats the browser itself cannot decode cannot be imported even if added to the allowlist.

#### `excludeImageTypes`

Excludes disallowed types on top of `imageTypes`. If a type is present in both `imageTypes` and `excludeImageTypes`, it is not allowed for import.

```js
imageTypes: ["jpg", "png", "gif"],
excludeImageTypes: ["gif"] //only JPG and PNG remain allowed
```

```js
//no type restriction, but exclude GIF and HEIC individually
imageTypes: false,
excludeImageTypes: ["gif", "heic"]
```

Rules:

- Final allowed types = `imageTypes` − `excludeImageTypes`;
- With `imageTypes: false`, exclusion applies to all types the plugin supports;
- Excluding `jpg` also excludes `jpeg`, `jpe` and `jfif`; excluding `heic` also excludes variants such as `heif` and `hif`;
- The built-in picker `accept`, the camera fallback input, `loadFile` and `run` all use the final excluded result;
- If every type is excluded, the final allowlist is empty, no image can be imported, and the tip shows “当前仅允许导入：无” (only these types can be imported: none);
- `excludeImageTypes: false` (the default) excludes nothing.

#### `loadImgZip`

```js
loadImgZip: [1200, 0.9]  //default: cap the longest edge of large images at 1200, quality 0.9
loadImgZip: [800, 0.9]   //a smaller compression size
loadImgZip: false        //no compression; keep the original resolution
```

The default quality is `0.9`; when the original is kept and the type is the same with no scaling needed, PNG images or images using quality `1` skip re-encoding and keep the original image.
GIF animations also follow `loadImgZip`: every frame is scaled to the longest-edge limit and re-encoded, keeping the frame count, delays and loop count; the original is kept as-is when it already fits. See the GIF notes under [loadFile](#method-loadfile) for the full rules.
`loadImgZip` only affects the editor preview: when saving, `saveImgDimension` still comes from the original bitmap before compression (GIF reads the original GIF), the base tier is controlled by `baseTier`, and the original is released only after a successful save.
Images imported by URL also follow `loadImgZip`: same-origin or CORS is required, and the plugin falls back to loading the original URL directly when the download or decode fails.
Desktop H5 camera captures also build their preview through `loadImgZip` and keep the captured original as the save baseline; mobile camera captures use the local file flow and follow the same setting.

#### `autoLoadImg`

Automatically loads an image by URL after init. The default `""` disables it; accepts a relative URL (e.g. `"./xxx.jpg"`), an absolute URL, or a `data:` / `blob:` URL.

```js
autoLoadImg: "./xxx.jpg"  //load automatically after init
autoLoadImg: ""           //default: disabled
```

- Governed by `isExternalApiTip`: with the default `false`, it is completely silent, the widget stays hidden during auto loading and is shown only after the image is loaded into the crop area, avoiding a visible picker-to-editor transition; with `isExternalApiTip: true`, it follows the normal external API tip flow;
- In silent mode no loading, success or failure tips are shown; a failed load returns to the initial picker screen;
- Hooks: `ready` fires during initialization; `loadImgEve` fires on the image `load` event; on success, `afterLoad` and `cropChange` fire after the image enters the crop area; on failure, `fail` fires while `afterLoad` / `cropChange` do not;
- It reuses the URL loader's `load` / `error` listener binding, which is removed once either event fires, so no listener is left behind.

### Output and effects

<a id="saveimgdimension"></a>

#### `saveImgDimension`

Controls how many images are generated and uploaded, and the width/height limit of each image. Required for crop mode; optional in `mode: "magnifier"` (saving is disabled, so `[0]` is used as a placeholder). The array length is the output count (no limit; add as many entries as you need); each number caps both width and height for that image, and `0` means unlimited.

```js
saveImgDimension: [250, 100, 50]      //generate and upload 3 images
saveImgDimension: [250, 100, 50, 40]  //generate and upload 4 images; keep adding as needed
saveImgDimension: [250, 100]          //generate and upload only 2 images
saveImgDimension: 200             //same as [200]: one image with a 200 width/height limit
saveImgDimension: [0]             //1 image, no size limit
```

Rules:

- Required for crop mode: missing, an empty array or an invalid type makes init fail; `mode: "magnifier"` disables saving, so it can be omitted and the core uses `[0]` as a placeholder;
- A plain number is shorthand for a single image, so `saveImgDimension: 200` equals `[200]`; a comma-separated string is also accepted, e.g. `saveImgDimension: "250,100,50"` equals `[250, 100, 50]`;
- No limit on the number of items; the array length is the output count;
- Scales proportionally and never upscales; redraws only when the image must become smaller;
- When `proportional` is configured, output dimensions are aligned to that ratio, so 1:1 always produces a square (for example, `100×100`) and never `100×99`;
- Each tier's target size is computed independently, regardless of array order;
- GIF also produces the matching number of animated GIFs from this array;
- With `loadImgZip` enabled, the editor uses the compressed preview, but every image generated here still comes from the original bitmap before compression, never upscaled from the preview; the base tier is controlled by `baseTier`;
- Keep it consistent with the backend `upMaxWH`. The default 250 is a uniform cap; with a non-square ratio each limit caps both width and height, so height may hit the limit first. For example, a 3:4 image at 250 wide is about 333 high, so raise `upMaxWH` to about 333 or switch to an array per image.

<a id="basetier"></a>

#### `baseTier`

Controls which size is used as the **base tier**, which determines where the other tiers are scaled from. Default: `"output"`.

```js
baseTier: "output"  //default: use the largest actual output as the base
baseTier: "native"  //use the native crop size as the base
```

Rules:

- `"output"`: first scale the original crop region down to the largest actual output in `saveImgDimension` (never upscale), then produce the other tiers from it. Lower memory and CPU cost; best for avatars, thumbnails and GIF.
- `"native"`: first crop the original to its native size, then produce the other tiers from it. Smaller tiers skip one resample and are slightly sharper, but the intermediate canvas is larger and costs more memory on large images and multi-frame GIF.
- With effects: for static images, the default (`effectCropOrder: "crop-first"`) crops the base tier according to `baseTier` first, then applies the effect to the base tier; with `effectCropOrder: "effect-first"`, the effect is applied to the whole original image first and then the base tier is cropped; the other tiers are always scaled from the base tier. Animated GIF saving still uses the GIF pipeline (effect per frame first, then crop).
- Limits larger than the native size still never upscale; the base tier falls back to the native size automatically.
- Output order does not depend on `baseTier`: output always follows the `saveImgDimension` order.

Example: native crop 500×500, `saveImgDimension: [250, 100, 50]`

| baseTier | Base tier | Where 100 / 50 come from |
| --- | --- | --- |
| `"output"` | 250×250 | 250 → 100, 250 → 50 |
| `"native"` | 500×500 | 500 → 100, 500 → 50 |

> On photos the difference is tiny (PSNR about 47–51 dB, sharpness difference about 1%); for text and line art around 50px, `"native"` is slightly sharper.

<a id="effectcroporder"></a>

#### `effectCropOrder`

Controls whether static-image saving crops the base tier before or after applying an effect. Default: `"crop-first"`.

```js
effectCropOrder: "crop-first"    //default: crop the base tier first, then apply the effect
effectCropOrder: "effect-first"  //apply the effect to the whole original image first, then crop the base tier
```

Rules:

- `"crop-first"` (default): crop the base tier from the original image first (the original without effects in single-image mode), then apply the effect to that base-tier canvas; all other tiers are scaled from it. The effect only processes the base-tier size, which reduces memory and CPU cost on large images.
- `"effect-first"`: apply the effect to the whole original image first, then crop the base tier according to `baseTier`, and scale the other tiers from it.
- The setting only changes the order of effects and cropping; output tiers from `saveImgDimension`, `baseTier`, rotated cropping and transparency preservation are unaffected.
- Without an effect both settings behave the same; a static GIF (frozen first frame) also uses the static save flow. Animated GIF saving still uses the GIF frame pipeline.

<a id="output-alpha"></a>

#### Output format and transparency

The screenshot format follows the imported image type, and transparency support follows the format:

| Imported format | Output | Transparent |
| --- | --- | :---: |
| JPG / JPEG | JPEG | No, flattened onto white |
| PNG | PNG | Yes |
| WebP | WebP | Yes |
| GIF | Animated GIF | — |
| APNG | PNG | Yes |
| AVIF / JPEG XL / BMP | JPEG | No, flattened onto white |
| HEIC / HEIF | JPEG | No, flattened onto white |

- PNG / APNG / WebP outputs keep the alpha channel; JPEG and formats forced to JPEG are flattened onto white so transparent areas do not turn black.
- APNG outputs PNG by default and keeps transparency; only its first frame is currently used as a static image.
- GIF keeps its animation frames, delays and loop count; transparent-pixel handling depends on the GIF encoder.
- `saveImgQuality` only affects lossy JPEG / WebP compression; PNG is lossless and ignores it.
- Use PNG / APNG / WebP when you need transparent avatars, icons or stickers.

### Mobile

See [Options Overview](#mobile) for defaults and descriptions of the mobile options (`mobile`, `mobileBreakpoint`, `forceDevice`, `mobileScopeWidth`, `mobileScopeHeight`, `mobilePreview`, `mobilePreviewRound`, `mobileIsEffects`, `mobileIsStretchCrop`, `mobileRoundCrop`, `mobilePinch`), and [Mobile Adaptation](#mobile-adaptation) for layout and gesture rules.

### Full configuration example

```js
window.shearphoto.MINGGE(function () {
  var photo = new shearphoto;

  photo.init({
    container: "my-photo",
    uploadUrl: "/api/crop",
    localSave: false, //optional: when true, screenshots are generated locally and shown without a backend
    saveTimeout: 90000, //optional: Ajax timeout for saving in milliseconds, 90000 (90 seconds) by default; 0 disables it
    scopeWidth: 500,
    scopeHeight: 500,
    proportional: [1, "35%", "35%"],
    //mode: "crop", //optional: work mode; "crop" for normal cropping (default), "magnifier" for product-image magnifier
    //cursor: { crop: "move", magnifier: "" }, //optional: default cursor for each mode's main image / crop box
    //magnifierHoverIn: function (event, instance) {}, //optional: fires when magnifier mode enters the actual visible image area
    //magnifierHoverOut: function (event, instance) {}, //optional: fires when magnifier mode leaves the actual visible image area
    min: 50,
    max: "auto", //default: fit the crop area and follow viewport changes; a number such as 500 is also accepted
    preview: [[150, 200], [160, 210]],
    //maskBgColor: "#000", //optional: mask background color, accepts CSS colors; false/""/"transparent" disables the mask and clears the shadow CSS
    //maskBgOpacity: 0.7, //optional: mask opacity in the range 0~1; 0 disables the mask and clears the shadow CSS
    //previewSource: "preview", //optional: right-side preview source; "preview" uses the editing preview, "original" prefers the original image
    //cropBgColor: "", //optional: background color inside the crop box; supports CSS colors with alpha; no color by default
    //bgStyle: true, //optional: background style for the select box / crop area; true uses the default checkerboard, false clears, string follows CSS background syntax
    //cropBorder: 0, //optional: 0 uses the dynamic border, greater than 0 sets the static border thickness, false disables the border
    //cropBorderStyle: "solid", //optional: static border style, applies when cropBorder > 0
    //cropBorderColor: "#FFF", //optional: static border color, applies when cropBorder > 0
    //cropHandleSize: [8, 8], //optional: size of the 8 resize handles, number or [width, height]; left/right midpoints are vertical
    saveImgDimension: [250, 100, 50], //required: generate 3 images in order, with 250 / 100 / 50 width and height limits; 0 means unlimited
    saveImgQuality: 0.95,
    selectImgSize: 50,
    //imageTypes: ["jpg", "png"], //optional: restrict import types; default is all supported types
    //excludeImageTypes: ["gif"], //optional: exclude GIF from imageTypes
    isEffects: true,
    //mobileIsEffects: "auto", //optional: mobile effects bar switch; "auto" follows isEffects, false disables, true enables
    loadImgZip: [1200, 0.9],
    //autoLoadImg: "./xxx.jpg", //optional: auto-load an image after init; governed by isExternalApiTip; silent mode waits until loaded into the crop area and returns to the picker screen on failure
    selectImage: true,
    camera: true,
    album: false,
    extraParams: { userId: 1 }
    //see "Event Hooks in Detail" for cropChange / beforeSubmit / complete
  });
});
```

---

## Event Hooks

shearphoto provides 9 hooks (`loadImgEve`, `afterLoad`, `cropChange`, `magnifierHoverIn`, `magnifierHoverOut`, `beforeSubmit`, `fail`, `complete`, `ready`). Each hook can be configured in `init` or subscribed with `photo.on("name", fn)`; both styles can be used together. `magnifierHoverIn` / `magnifierHoverOut` only fire in `mode: "magnifier"`. The table below lists argument shapes and shared rules only; full usage is in [Event Hooks in Detail](#event-hooks-in-detail).

### Events and hooks overview

| Name | Configuration / invocation | When it fires | Callback argument | Example argument |
| --- | --- | --- | --- | --- |
| [`loadImgEve`](#loadimgeve) | `init({ loadImgEve: fn })` or `photo.on("loadImgEve", fn)` | After the imported image finishes loading | `(image, event)` | `Image` / native `load` event |
| [`afterLoad`](#afterload)<br>[Details: #afterload](#afterload) | `init({ afterLoad: fn })` or `photo.on("afterLoad", fn)` | Image loaded and displayed in the crop area | `image` (`object`), `instance` (`object`) | { src: "blob:http://127.0.0.1:9527/8f3c...", naturalWidth: 270, naturalHeight: 270, width: 270, height: 270 } |
| [`ready`](#ready)<br>[Details: #ready](#ready) | `init({ ready: fn })` or `photo.on("ready", fn)` | Plugin loaded, before `init` returns | `instance` (`object`) | The shearphoto instance itself |
| [`cropChange`](#cropchange)<br>[Details: #cropchange](#cropchange) | `init({ cropChange: fn })` or `photo.on("cropChange", fn)` | After crop-box drag / resize, image zoom / rotation, effect switch / restoring the original, ratio change or layout change | `crop` (`object`), `image` (`object`) | { left: 120, top: 80, width: 130, height: 130 } / { cropWidth: 347, cropHeight: 347, cropX: 213, cropY: 160, originalWidth: 1600, originalHeight: 1200, effectName: "", rotate: 0, previewPackage: Blob, originalPackage: File } |
| [`magnifierHoverIn`](#magnifierhoverin-magnifierhoverout) | `init({ magnifierHoverIn: fn })` or `photo.on("magnifierHoverIn", fn)` | When the magnifier enters the actual visible image area | `(event, instance)` | `event` / instance |
| [`magnifierHoverOut`](#magnifierhoverin-magnifierhoverout) | `init({ magnifierHoverOut: fn })` or `photo.on("magnifierHoverOut", fn)` | When the magnifier leaves the actual visible image area | `(event, instance)` | `event` / instance |
| [`beforeSubmit`](#beforesubmit)<br>[Details: #beforesubmit](#beforesubmit) | `init({ beforeSubmit: fn })` or `photo.on("beforeSubmit", fn)` | Screenshot generated, before submitting to the backend (also fires first when no upload URL is configured) | `postData` (`object`), `instance` (`object`) | { userId: 1001, token: "demo-token", upImg: [Blob, Blob, Blob] } |
| [`fail`](#fail)<br>[Details: #fail](#fail) | `init({ fail: fn })` or `photo.on("fail", fn)` | Image load failure or screenshot save failure | `error` (`object`), `instance` (`object`) | { type: "load", code: "UNSUPPORTED_TYPE", message: "请选择 JPG、PNG、GIF、WebP、AVIF、JXL、APNG、BMP 或 HEIC 图片", detail: { fileName: "a.svg", fileType: "image/svg+xml", size: 1024 } } |
| [`complete`](#complete)<br>[Details: #complete](#complete) | `init({ complete: fn })`, `photo.complete = fn` or `photo.on("complete", fn)` | After the backend returns successful image data, or after a local save succeeds with `localSave: true` (failures only go through `fail` and do not trigger `complete`) | `serverdata` (`array`) | [{ ImgUrl: "file/shearphoto_file/shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgName: "shearphoto_6b16365d9fe72271821228_310_1.jpg", ImgWidth: 250, ImgHeight: 250 }] |

`photo.on("name", fn)` subscribes a listener, and `photo.off("name")` or `photo.off("name", fn)` unsubscribes it; both return the instance itself and support chaining. Register `ready` before `init`; other events can be registered before or after `init`. Event listeners and same-named options can be used together; `off` only removes event listeners and does not affect option callbacks. Returning `false` from `afterLoad` aborts the load, and returning `false` from `beforeSubmit` cancels the submit.

For `fail`, `type` is `"load"` (load failure) or `"save"` (save failure); see [`fail` error codes](#onerror-codes) for the complete list.

---

### Event Hooks in Detail

> Complete documentation for the nine event hooks. Each hook can be configured in `init` or subscribed with `photo.on("name", fn)`; both styles can be used together. For the overview and shared rules, see [Event Hooks](#event-hooks).

#### `ready`

Default `false`. Fires once when the plugin finishes loading, before `init` returns, with signature `(instance)`; `this` points to the current instance.

```js
ready: function (instance) {
  // instance === this
  console.log(instance);
}
```

- `photo.on("ready", fn)` event listeners run first, then the `ready` option callback in `init`;
- `photo.on("ready", fn)` must be registered before `init`; other events can be registered before or after `init`;
- Exceptions thrown by the callback are caught and do not affect initialization; calling `destroy()` inside the callback stops the remaining callbacks.

#### `loadImgEve`

Fires after the imported image finishes loading; callback arguments are `(image, event)`, where `image` is the loaded image object and `event` is the native `load` event. Use it to read image dimensions or update the UI. Configure it in `init` or subscribe with `photo.on("loadImgEve", fn)`.

```js
loadImgEve: function (image, event) {
  console.log(image.naturalWidth, image.naturalHeight);
}

photo.on("loadImgEve", function (image, event) { /* ... */ });
```

#### `afterLoad`

Default `false`. Fires after an image is loaded and displayed in the crop area, with signature `(image, instance)`; `this` points to the current instance. `image` is the image actually displayed in the crop area (the preview image when `loadImgZip` or dual-image mode is enabled; read `image.originalPackage` from `cropChange` for the original).

```js
afterLoad: function (image, instance) {
  console.log(image, instance);
}
```

- Returning `false` from either an event listener or the `init` option aborts this load, returns to the initial screen and releases the loaded image resources; when an event listener returns `false`, the `afterLoad` option is not executed;
- The image cannot be replaced; to load another image, call `run` / `loadFile` inside the callback, and the old loading flow is aborted automatically;
- Exceptions thrown by the callback are caught and do not affect the displayed image or the following flow.

#### `cropChange`

Crop-box change hook, `false` (disabled) by default. Signature `(crop, image)`; it fires when:

- the crop box is dragged;
- the crop box is resized (when resize handles are available);
- the pointer moves the crop box in magnifier mode;
- the image is zoomed (wheel, buttons, zoom bar, pinch);
- the image is rotated;
- an effect is applied or the original image is restored from an effect;
- the crop ratio is changed (`SetProportional` / `setProportional`);
- the layout is recalculated after a window / container size change.

The same crop/image data is only emitted once; an exception thrown inside the callback is caught and never interrupts dragging, zooming or cropping. This hook fires frequently, so read the arguments directly instead of redrawing or transcoding inside it.

```js
cropChange: function (crop, image) {
  //crop: crop-box position and size (including the cropBorder), relative to the image display area
  console.log(crop.left, crop.top, crop.width, crop.height);

  //image: base canvas size + crop range in base-canvas coordinates + current effect / rotation + preview / original packages
  console.log(image.cropWidth, image.cropHeight);         //crop width / height on the base canvas (native pixels)
  console.log(image.cropX, image.cropY);                  //crop origin on the base canvas
  console.log(image.originalWidth, image.originalHeight); //base canvas width / height
  console.log(image.effectName);                          //current effect id; empty string when no effect is applied
  console.log(image.rotate);                              //current rotation: 0 / 90 / 180 / 270
  console.log(image.previewPackage);                      //preview image package (raw memory reference)
  console.log(image.originalPackage);                     //original image package (raw memory reference)
}
```

##### `crop` fields

| Field | Type | Description |
| --- | --- | --- |
| `left` / `top` | `number` | Crop-box top-left corner relative to the image display area (pixels) |
| `width` / `height` | `number` | Crop-box size, including the `cropBorder` |

##### `image` fields

| Field | Type | Description |
| --- | --- | --- |
| `cropWidth` / `cropHeight` | `number` | Crop width / height converted to the base canvas (native pixels) |
| `cropX` / `cropY` | `number` | Crop origin converted to the base canvas |
| `originalWidth` / `originalHeight` | `number` | Base canvas size: original-image size for compressed dual-image or compressed GIF mode, otherwise the current working image size; unchanged by rotation |
| `effectName` | `string` | Current effect id; empty string when no effect is applied |
| `rotate` | `number` | Current rotation angle (0 / 90 / 180 / 270) |
| `previewPackage` | `Blob \| string \| false` | Raw package reference of the current preview: the effect result `Blob` while an effect is active (both regular and GIF effects); switching back to the original restores the import-time preview package (compressed preview `Blob` in compressed mode) |
| `originalPackage` | `Blob \| string \| false` | Raw original package reference: compressed dual-image / GIF keeps the original `File` / `Blob` / URL; same as `previewPackage` when there is no separate original |

`image.cropX` / `image.cropY` / `image.cropWidth` / `image.cropHeight` are already converted for the current rotation and base canvas, and can be used directly to crop the `originalWidth × originalHeight` base image, build overlays or send to the backend; use `crop` for screen-coordinate conversion.

The `crop` and `image` argument objects are reused in place because the hook fires frequently; read them directly inside the callback, and copy any fields you need if you keep historical values. `previewPackage` / `originalPackage` are always raw memory references and are never copied.

##### Preview and original packages

The hook passes the current preview and original packages by their raw object reference, without copying or converting formats; compressed preview `Blob`s and effect results are generated by the plugin, while `originalPackage` always keeps the original package:

| Import method | `previewPackage` | `originalPackage` |
| --- | --- | --- |
| Local file + `loadImgZip` | Compressed preview `Blob` (original `File` when compression is skipped) | Original `File` (same reference as `previewPackage` when there is no separate preview) |
| `loadImgZip` disabled | Original `File` (preview package) | Same as `previewPackage` |
| Image URL + `loadImgZip` | Compressed preview `Blob` (downloaded original `Blob` when compression is skipped) | Downloaded original `Blob` |
| Image URL, no compression | Original URL string | Same as `previewPackage` |
| base64 import | The `Blob` actually used for preview (compressed preview `Blob` when compressed) | Converted original `Blob`; same as `previewPackage` when there is no separate original (the input base64 string is not kept) |
| GIF | Compressed preview `Blob` or original `File` (frozen first-frame `Blob` in forced-static mode) | Original `File` or URL |
| After applying an effect | Current effect result `Blob` (both regular and GIF effects) | Keeps the original package; same as `previewPackage` when no original package was recorded |

> When there is no separate original (no `loadImgZip`, loaded directly by URL, or regular single-image import), `originalPackage` is the same package as `previewPackage`. The plugin releases these references after an image change, choosing another image or `destroy()`, so do not cache them long-term.

#### `magnifierHoverIn` / `magnifierHoverOut`

Only applies in magnifier mode (`mode: "magnifier"`), disabled by default (`false`). Fires when entering or leaving the actual visible image area; callback arguments are `(event, instance)`. Use it to show or hide an external preview or custom UI. `event` may be `undefined` in some auto-restore or cleanup cases. Configure it in `init` or subscribe with `photo.on("magnifierHoverIn", fn)` / `photo.on("magnifierHoverOut", fn)`.

```js
photo.init({
  mode: "magnifier",
  magnifierHoverIn: function (event, instance) {
    //entered the image: show an external preview or custom UI
  },
  magnifierHoverOut: function (event, instance) {
    //left the image: hide the external preview or custom UI
  }
});

photo.on("magnifierHoverIn", function (event, instance) { /* ... */ });
photo.on("magnifierHoverOut", function (event, instance) { /* ... */ });
```

#### `beforeSubmit`

Hook before submitting to the backend, signature `(postData, instance)`. `postData` is exactly the final submission payload, with fields matching the [API contract](#api-contract); modify it directly to take effect, no `return postData` needed.

```js
beforeSubmit: function (postData) {
  postData.userId = 1001;
  postData.token = "abc";

  if (!postData.token) {
    return false; //cancel this submission; no request is sent
  }

  return true; //continue; omitting return also continues
}
```

- Returning `false` blocks the submission; the UI shows “已取消提交” (submission cancelled) and no request is sent;
- When subscribed with `photo.on("beforeSubmit", fn)`, returning `false` from the listener also cancels the submission; the UI shows “已取消提交” and no request is sent, and the `init` `beforeSubmit` option is not executed;
- It fires whenever the screenshot has been generated; even when `uploadUrl` is not configured and `localSave` is off, `beforeSubmit` still fires first, then `fail` reports `SAVE_NO_UPLOAD_URL` and nothing is sent to the backend;
- `postData` contains only the fields from `extraParams` and `upImg`;
- Returning an object replaces `postData` entirely; make sure the object contains the business fields you need;
- `upImg` can be a single `Blob` / `File` or an array of them; the array order matches `saveImgDimension`;
- An exception thrown inside the hook aborts the submission and is reported through `fail` as `SAVE_HOOK_ERROR`.

#### `complete`

Fired after a successful backend save, or after a local save when `localSave: true`. Signature `(serverdata)`. `serverdata` is an **array** (not `{ serverdata: [...] }`), and each item contains `ImgUrl`, `ImgName`, `ImgWidth` and `ImgHeight`; in local mode `ImgUrl` is a `blob:` URL.

```js
complete: function (serverdata) {
  console.log(serverdata);

  //The built-in completion screen is shown by default; return false to take over
  //return false;
}
```

- `complete` does not take over the built-in completion screen: the hook runs first, then the built-in result screen is shown by default;
- Return `false` from the hook to skip the built-in screen; the editor and bottom toolbar stay available, and you can keep applying effects or save again;
- `this` points to the current shearphoto instance;
- It can also be assigned after initialization: `photo.complete = function (serverdata) {...}`;
- `photo.on("complete", fn)` is an event subscription that can be used together with the `complete` hook; the built-in completion screen is shown by default;
- Saving failures do not trigger it; failures go through `fail`.

#### `fail`

Default `false`. Fires when an image fails to load or a screenshot fails to save, with signature `(error, instance)`; `this` points to the current instance, and `photo.on("fail", fn)` can be used together with it.

```js
fail: function (error, instance) {
  console.log(error.type, error.code, error.message, error.detail);
}
```

- `error` contains `type` (`"load"` / `"save"`), `code`, `message`, and `detail`; see [`fail` error codes](#onerror-codes) for the complete list;
- Both load failures (`run` / `loadFile` / album / HEIC, etc.) and save failures are reported; cancelled submissions, loads aborted by `afterLoad`, and stale tasks superseded by a new load or `destroy` are not reported;
- Exceptions thrown inside event listeners or the option callback are caught and do not affect the following flow.

<a id="onerror-codes"></a>

##### `fail` error codes

| `type` | `code` | Meaning |
| --- | --- | --- |
| `load` | `INVALID_URL` | Invalid image URL (`run` received an empty or non-string value) |
| `load` | `ALBUM_LOAD_FAILED` | The dynamic `url` of an album item failed to resolve or resolved to an empty address |
| `load` | `INVALID_FILE` | `loadFile` did not receive a valid file |
| `load` | `UNSUPPORTED_TYPE` | The browser cannot recognize or does not support the image type |
| `load` | `TYPE_NOT_ALLOWED` | The image is not allowed by `imageTypes` |
| `load` | `EMPTY_FILE` | The local file is empty |
| `load` | `FILE_TOO_LARGE` | The local file exceeds the `selectImgSize` size limit |
| `load` | `READER_UNSUPPORTED` | The current browser does not support `FileReader` |
| `load` | `READ_ERROR` | Failed to read the local file |
| `load` | `DECODE_ERROR` | Failed to decode the image |
| `load` | `LOAD_INVALID_IMAGE` | The image URL loaded but did not produce valid image dimensions |
| `load` | `GIF_UNSUPPORTED` | GIF animation is not supported by the current browser |
| `load` | `HEIC_UNSUPPORTED` | HEIC / HEIF is not supported by the current browser |
| `load` | `HEIC_DECODE_ERROR` | Failed to decode the HEIC / HEIF image |
| `load` | `HEIC_LOAD_ERROR` | Failed to read the HEIC / HEIF image (URL or CORS) |
| `load` | `LOAD_ERROR` | Other loading failures (network, decode, size, etc.) |
| `save` | `SAVE_BUSY` | A save operation is already running |
| `save` | `SAVE_NO_IMAGE` | No image has been loaded yet |
| `save` | `SAVE_COMPLETED` | The completion screen is still open |
| `save` | `SAVE_LOCKED` | An effect is being processed |
| `save` | `SAVE_NO_UPLOAD_URL` | `uploadUrl` is not configured |
| `save` | `SAVE_PROCESS_ERROR` | Cropping / processing failed |
| `save` | `SAVE_HOOK_ERROR` | The `beforeSubmit` option threw an error |
| `save` | `SAVE_LOCAL_ERROR` | Local `localSave` generation failed |
| `save` | `SAVE_BAD_RESPONSE` | The backend response cannot be parsed or has an invalid structure |
| `save` | `SAVE_BACKEND_ERROR` | The backend returned `erro` |
| `save` | `SAVE_NETWORK_ERROR` | Network error, no response, or HTTP error |
| `save` | `SAVE_SEND_ERROR` | The request could not be created or sent |
| `save` | `GIF_ENCODE_ERROR` | Failed to generate the GIF animation |

---

## External API

Besides clicking the plugin UI, you can call instance methods from your own buttons, forms or business logic. Below is the complete external API in the order “import image → edit image → save screenshot → clean up”.

> External API calls are silent by default: `isExternalApiTip` defaults to `false`, so no top operation tips are shown, while events, hooks and callbacks still fire as usual. Set `isExternalApiTip: true` in the initialization options if external API calls should also show tips. Built-in UI interactions and explicit `showTip()` / `hideTip()` calls are unaffected.

### Method overview

| Purpose | Native call | Vue component ref call | Returns | Description |
| --- | --- | --- | :---: | --- |
| Initialize | `sp.init(options)` | Called automatically by the component | instance itself | Mounts the plugin and returns the instance for chaining; see [Options Overview](#options-overview) |
| Import an image by URL | `sp.run(url, callback)` | `spRef.value.load(url, callback)` | `boolean` | The URL is loaded as-is; `true` means loading started, `false` means the arguments or type are not allowed; see [run / load](#method-run) |
| Import from an external input | `sp.loadFile(file, callback)` | `spRef.value.loadFile(file, callback)` | `boolean` | Validates type and size, compresses automatically; see [loadFile](#method-loadfile) |
| Import album items at runtime | `sp.ImportAlbum(album, options)` | `spRef.value.importAlbum(album, options)` | `boolean` | Replaces or appends album items and can update the button text, dialog title and visibility; see [ImportAlbum / importAlbum](#method-importalbum) |
| Zoom in / out | `sp.Zoom(factor)` | `spRef.value.zoom(factor)` | `boolean` | Relative factor, such as `1.2` or `0.8`; see [Zoom / zoom](#method-zoom) |
| Apply an effect | `sp.ApplyEffect(name)` | `spRef.value.applyEffect(name)` | `boolean` | Accepts an effect key or display name; see [ApplyEffect / applyEffect](#method-applyeffect) |
| Rotate the image | `sp.Rotate(direction)` | `spRef.value.rotate(direction)` | none | `"left"` / `"right"`; see [Rotate / rotate](#method-rotate) |
| Change the crop box ratio | `sp.SetProportional(value)` | `spRef.value.setProportional(value)` | none | Number: `1`, `3 / 4`, `0`; array: `[1, "35%", "35%"]`, `[0, "35%", "35%"]`; see [SetProportional / setProportional](#method-setproportional) |
| Set the scope size | `sp.setScope(width, height)` / `sp.setScope(false)` | `spRef.value.setScope(...)` | `boolean` | Updates `scopeWidth`, `scopeHeight`, `mobileScopeWidth` and `mobileScopeHeight` together; accepts pixels, percentages and `"auto"`; pass `false` to remove the override and restore the initialization configuration; see [setScope](#method-setscope) |
| External preview | `sp.preview(options)` / `sp.preview("hide" \| "show" \| "delete")` / `sp.preview(container, action)` | `spRef.value.preview(...)` | `boolean` | Creates or updates an external preview in a container; multiple containers can coexist; single-argument actions target only the first preview and two-argument calls target a specific container; see [preview](#method-preview) |
| Save the screenshot | `sp.SendServer(postData, uploadUrl?)` | `spRef.value.save(postData, uploadUrl?)` | none | Asynchronous save; the result goes through `complete`; works with the backend or `localSave`; `uploadUrl` overrides the endpoint for this call; see [SendServer / save](#method-sendserver) |
| Choose again | `sp.again()` | `spRef.value.again()` | none | Returns to the initial image picker; see [again](#method-again) |
| Show the top tip | `sp.showTip(text, options)` | `spRef.value.showTip(text, options)` | `boolean` | Shows or updates the plugin's existing top tip; see [showTip / hideTip](#method-showtip) |
| Hide the top tip | `sp.hideTip()` | `spRef.value.hideTip()` | `boolean` | Hides a tip shown by `showTip` using the original animation; see [showTip / hideTip](#method-showtip) |
| Subscribe to events | `sp.on(name, fn)` | `spRef.value.instance.on(name, fn)` | the instance | `ready`, `complete`, `cropChange`, `fail`, `loadImgEve`, `afterLoad`, `beforeSubmit`, `magnifierHoverIn`, `magnifierHoverOut`; see [on / off / destroy](#method-on) |
| Unsubscribe from events | `sp.off(name)` / `sp.off(name, callback)` | `spRef.value.instance.off(name, callback)` | the instance | Omit `callback` to remove all listeners for the event; pass `callback` to remove only that function; see [on / off / destroy](#method-on) |
| Destroy the instance | `sp.destroy()` | Called automatically when the component unmounts | none | Releases requests, images and DOM; see [on / off / destroy](#method-on) |
| Load external JS on demand | `window.shearphoto.loadScript(url, options)` | N/A (static API) | `Promise` | A static API for loading your own JS scripts / third-party dependencies, with dedupe and readiness checks; see [Static API: loadScript](#method-loadscript) |
| Run once the DOM is ready | `window.shearphoto.MINGGE(fn)` | N/A (static API) | none | Runs `fn` once the DOM is ready, so the plugin can be initialized after mounting; see [Quick Start](#quick-start) |
| Prepare device detection | `window.shearphoto.loadUA()` | N/A (static API) | `Promise` | Waits until device detection is ready and resolves with `window.shearphoto`; see [Static API: Device Detection](#method-device) |
| Get device info | `window.shearphoto.deviceInfo()` | N/A (static API) | `object \| null` | Returns the device info object (`type` / `model` / `vendor`); see [Static API: Device Detection](#method-device) |
| Touch support check | `window.shearphoto.isTouch()` | N/A (static API) | `boolean` | Checks whether the device supports touch (touchscreen PCs also return `true`); see [Static API: Device Detection](#method-device) |
| Phone check | `window.shearphoto.isMobile()` | N/A (static API) | `boolean` | Detects whether the device is a phone; tablets / iPads return `false`; see [Static API: Device Detection](#method-device) |
| iPad check | `window.shearphoto.isIPad()` | N/A (static API) | `boolean` | Detects whether the device is an iPad; see [Static API: Device Detection](#method-device) |

> Native method names start with a capital letter; the Vue wrapper uses lower camelCase consistently. Both styles are fully equivalent — pick whichever fits your project.

<a id="method-run"></a>
### `run` / `load`: Import an image by URL

Hand an image URL to the plugin and it enters the cropping screen immediately. The URL is given to the browser as-is, **with no prefix added**.

```js
sp.run("photo/1.jpg");
sp.run("https://example.com/photo.jpg");

sp.run("photo/1.jpg", function (image) {
  if (image) {
    console.log(image.naturalWidth, image.naturalHeight);
  } else {
    console.log("Import failed");
  }
});

//Vue component
spRef.value.load("photo/3.jpg");
spRef.value.load("https://example.com/photo.jpg", function (image) {
  console.log(image);
});
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `url` | `string` | yes | Image URL, handed to the browser as-is |
| `callback` | `function` | no | Called as `callback(image)`. On success `image` is the fully loaded `Image` object; on failure it is `false` |

URL rules:

- Relative URLs are resolved against the **current page URL**, for example `"images/a.jpg"` means `images/a.jpg` next to the current page;
- URLs starting with `http://`, `https://`, `//`, `/`, `data:` or `blob:` are used as-is;
- Image URLs and album `src` / `url` values are used as-is; the plugin never joins them;

Notes:

- `callback` fires only after the image has actually loaded and is displayed in the crop area; if `afterLoad` is configured, `afterLoad` runs after display and then `callback` fires; if the `afterLoad` event listener or option returns `false`, this load returns to the initial screen and releases resources without firing `callback`;
- `run` returns `true` when loading has started; it returns `false` when the URL is empty, is not a string, or has an extension excluded by the allowlist; if the browser cannot decode the image, the failure is reported during loading through `callback(false)` and `fail`;
- On failure, `callback(false)` is called and the specific error is available through `fail` (such as `LOAD_ERROR`);
- Before importing a new image, any unfinished save is cancelled and the previous completion screen is closed automatically;
- With rapid consecutive calls only the last one wins; late results from older images are discarded;
- URLs ending in `.heic` / `.heif` are downloaded and converted to PNG before cropping; use `loadFile` for variants such as `.hif` / `.heics` / `.heifs`; cross-origin URLs need CORS on the image server, and if saving still reports a tainted canvas, switch to a same-origin URL or proxy it through your backend;
- If the image is unreachable, the tip “无法读取图片…” (cannot read the image) appears; check the image URL;
- `run` only accepts string URLs; use `loadFile` for local `File` / `Blob` objects.

<a id="method-loadfile"></a>
### `loadFile`: Import a local file from an external input

Useful when you want the image picker outside the plugin. Pass a browser `File` object and the plugin handles validation, compression and loading.

```html
<input id="picker" type="file" accept="image/*,.heic,.heif" hidden />

<script>
  var picker = document.getElementById("picker");

  //trigger file selection from your own button
  document.getElementById("my-btn").addEventListener("click", function () {
    picker.click();
  });

  picker.addEventListener("change", function () {
    var file = picker.files && picker.files[0];
    if (file) {
      sp.loadFile(file, function (image) {
        console.log(image ? "Loaded" : "Import failed");
      });
    }
    picker.value = ""; //clear it so the same file can be selected again
  });
</script>
```

```js
//Vue component
spRef.value.loadFile(file, function (image) {
  console.log(image);
});
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `file` | `File` | yes | An image file from `<input type="file">` or drag-and-drop |
| `callback` | `function` | no | Called as `callback(image)`. On success `image` is the fully loaded `Image` object; on failure it is `false` |

Return values:

- `true`: the file passed validation and reading has started;
- `false`: the file is empty, exceeds the size limit or has an unsupported type; the plugin has already shown a tip.

Notes:

- `callback` fires only after the image has actually finished loading, not when reading starts;
- If `afterLoad` is configured, it runs after the image is displayed in the crop area and then `callback` fires; if the `afterLoad` event listener or option returns `false`, this load returns to the initial screen and releases resources without firing `callback`;
- With rapid consecutive file selections, only the last load triggers `callback`;
- Failure details are available through `fail(error, instance)`; `callback` only receives `false`.

Validation and processing rules:

- Supports JPG / PNG / GIF / WebP / AVIF / JPEG XL / APNG / BMP / HEIC / HEIF (including `.hif`, `.heics` and `.heifs`);
- The size limit is controlled by `selectImgSize`, 50MB by default; compression is controlled by `loadImgZip`, `[1200, 0.9]` by default;
- The output format follows the imported type: JPG → JPEG, PNG → PNG, APNG → PNG, WebP → WebP, GIF → animated GIF; AVIF / JPEG XL / BMP / HEIC / HEIF are forced to JPEG. PNG / APNG / WebP keep transparency, while JPEG and formats forced to JPEG are flattened onto white; see [Output format and transparency](#output-alpha);
- GIF is scaled according to `loadImgZip` while keeping frames, delays and loop; the compressed image is used only for editing preview, and saving produces the corresponding number of animated GIFs per `saveImgDimension`; effects support up to 300 frames / about 30 million pixels and saving up to 500 frames / about 40 million pixels; URL imports must end with `.gif` and allow CORS; an incomplete trailing frame is skipped while complete leading frames are kept;
- HEIC / HEIF is first converted losslessly to PNG, then treated as a normal PNG image through `loadImgZip`: the PNG is used as the preview and original baseline, while screenshots are still output as JPEG; when the browser supports native decoding it is used directly, otherwise the decoder loads on demand;
- AVIF / JPEG XL / APNG / BMP are decoded natively by the browser and report an error when unsupported.

> With rapid consecutive selections only the last file is used; `callback` receives an `Image` only when the final image loads successfully, otherwise `false`.

<a id="method-importalbum"></a>
### `ImportAlbum` / `importAlbum`: Import album items at runtime

Replace or append album data after the instance has started, which fits albums returned by an API. The first argument is the image list or the complete config; the second controls the import mode and this call's button text, dialog title and visibility.

```js
//List format: src is the thumbnail shown in the list, url is the full image loaded on click; url falls back to src
sp.ImportAlbum([
  { src: "photo/thumb-1.jpg", url: "photo/1.jpg" },
  { src: "photo/thumb-2.jpg", url: function () { return fetchPhotoUrl(2); } }
]);

//Replace (default) or append
sp.ImportAlbum(list);                       //replace
sp.ImportAlbum(list, { mode: "append" });   //append to the current album

//A plain string array also works; src and url use the same URL
sp.ImportAlbum(["photo/1.jpg", "photo/2.jpg"]);

//Text, title and visibility can live in the first argument
sp.ImportAlbum({
  list: list,
  text: "My album",
  title: "Pick an image",
  show: true
});

//...or in the second argument, which takes precedence
sp.ImportAlbum(list, {
  mode: "append",
  text: "My album",
  title: "Pick an image",
  show: true
});

//Vue component
spRef.value.importAlbum(list, { mode: "append" });
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `album` | `array \| { list, text, title, show }` | yes | `[{ src, url }]`, an array of URL strings, or a complete config with text / title / visibility |
| `options` | `{ mode, text, title, show }` | no | `mode`: `replace` (default, replaces) / `append` (appends); `text` / `title` / `show` override the button text, dialog title and visibility for this import |

Notes:

- `src` / `url` are used as-is; write full URLs;
- `url` accepts a string, a function returning a URL, or a Promise; it is resolved on click, which suits on-demand full images;
- An empty array clears the album and hides the entry; `show: false` only hides the entry while keeping the data, and a later `show: true` brings it back;
- Returns `true` when the import is applied; returns `false` when the instance is not initialized or has been destroyed;
- If the album dialog is open, thumbnails are filled in immediately and the dialog stays open;
- The repo demo's `shearphoto_common/static/file/shearphoto-photo` only contains sample images; in production pass your own server image URLs.

<a id="method-zoom"></a>
### `Zoom` / `zoom`: Enlarge or shrink the loaded image

`factor` is a multiplier relative to the current size, not an absolute size.

```js
sp.Zoom(1.2); //zoom in by 20%
sp.Zoom(0.8); //zoom out by 20%

spRef.value.zoom(1.2);
spRef.value.zoom(1 / 1.2);
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `factor` | `number` | yes | A multiplier greater than 0; `1.2` means zoom in by 20% |

Returns: `true` when zoomed; `false` when no image is loaded (the initial screen shows no tip), the completion screen is still open, an effect is being processed, or `factor` is invalid.

Limits:

- The minimum size is limited by the `min` option;
- The maximum is 3× the original image, consistent with the plugin's built-in zoom bar;
- After a 90° rotation, scaling still follows the correct width/height ratio;
- The magnifier buttons on both sides of the toolbar zoom bar are equivalent to `Zoom(1 / 1.2)` and `Zoom(1.2)`.

<a id="method-applyeffect"></a>
### `ApplyEffect` / `applyEffect`: Apply an effect

Applies an effect from the left effects bar by name, equivalent to the user clicking that effect manually.

```js
sp.ApplyEffect("美肤");
sp.ApplyEffect("美肤效果"); //the display name also works
sp.ApplyEffect("原图");     //restore the original image
```

```js
//Vue component
spRef.value.applyEffect("美肤");
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `name` | `string` | yes | Effect key or display name; leading and trailing spaces are trimmed automatically |

Available effects:

| Effect key | Display name (also accepted) | Description |
| --- | --- | --- |
| `原图` | `原图` | Restores the unprocessed original and clears the current effect |
| `美肤` | `美肤效果` | Softens skin detail and brightens skin tone |
| `素描` | `素描效果` | Pencil-sketch line style |
| `自然增强` | `自然增强` | Slightly boosts color and contrast while staying natural |
| `紫调` | `紫调效果` | Adds a purple filter |
| `柔焦` | `柔焦效果` | Softens the image with a slight haze |
| `复古` | `复古效果` | Yellowish, low-saturation film look |
| `黑白` | `黑白效果` | Converts to black and white |
| `仿lomo` | `仿lomo` | High contrast, vignetting and other Lomo traits |
| `亮白增强` | `亮白增强` | Brightens the image and boosts a fair look |
| `灰白` | `灰白效果` | Low-saturation gray-white tone |
| `灰色` | `灰色效果` | Overall gray tone |
| `暖秋` | `暖秋效果` | Warm orange-yellow tone |
| `木雕` | `木雕效果` | Woodcut / relief texture |
| `粗糙` | `粗糙效果` | Adds grain and a coarse texture |

Returns:

- `true`: the effect was found and applied;
- `false`: no image is loaded (the initial screen shows no tip), the completion screen is still open, an effect is being processed, the name is empty or does not exist; except for the no-image case, the UI shows the corresponding tip.

Notes:

- Passing the “effect key” is recommended, such as `ApplyEffect("美肤")`; the display name `"美肤效果"` is also recognized, and matching of the English part is case-insensitive (`仿LOMO` and `仿lomo` are equivalent);
- Names must match exactly; a typo returns `false` and shows “未找到特效：xxx”. Even when `isEffects: false` or mobile `mobileIsEffects: false` hides the effects bar, `ApplyEffect` still works; when saving static images, the default crops the base tier according to `baseTier` first and then applies the effect; set `effectCropOrder: "effect-first"` to apply the effect to the whole original image first and then crop the base tier; the other tiers are always scaled from the base tier;
- The first use of an effect loads the effects engine; switching back to an already-used effect on the same image reuses the cached result without reprocessing;
- Effects apply to subsequent previews, cropping and saving; switching images or choosing again resets the effect state;
- Actual results may differ slightly across images and browsers; the on-page preview is the source of truth.

<a id="method-rotate"></a>
### `Rotate` / `rotate`: Rotate the image

```js
sp.Rotate("left");  //rotate 90° to the left
sp.Rotate("right"); //rotate 90° to the right

spRef.value.rotate("left");
spRef.value.rotate("right");
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `direction` | `string` | yes | `"left"` rotates left, `"right"` rotates right |

Notes:

- Each call rotates 90°, and calls can be chained;
- Rotation updates the live preview and the final screenshot together;
- On the initial screen the call returns without a tip; if the completion screen is still open or an effect is being processed, only a tip is shown and no rotation happens.

<a id="method-setproportional"></a>
### `SetProportional` / `setProportional`: Change the crop box ratio

```js
sp.SetProportional(1);                  //1:1 (keeps the current crop width)
sp.SetProportional(3 / 4);              //3:4
sp.SetProportional(0);                  //free ratio (keeps the current crop box)
sp.SetProportional([1, "35%", "35%"]);  //same arguments as init's proportional
sp.SetProportional([0, "35%", "35%"]);  //free ratio with explicit sizes
sp.SetProportional([3 / 4, 240, 320]);  //numeric sizes in pixels

spRef.value.setProportional([0, "35%", "35%"]);
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `value` | `number \| array` | yes | A number only changes the ratio; an array `[ratio, width, height]` is parsed exactly like `init.proportional` |

Notes:

- A number only changes the ratio and keeps the current crop width; an array re-applies the configured width/height, and `0` means a free ratio;
- Missing array items keep the current configuration (for example `[0]` only switches to a free ratio);
- Percentage sizes keep recalculating on viewport changes; numeric sizes stay fixed in pixels;
- When an image is loaded, the crop box size and position are adjusted in place; the image is not reloaded and live previews are not interrupted;
- The crop box is resized around its current center and clamped to the image bounds and minimum crop size automatically;
- With a free ratio, dragging and resizing no longer lock width and height together;
- When no image is loaded, the configuration is only recorded and takes effect on the next import;
- Returns `true` when the configuration or crop box changed, `false` for invalid input or an identical configuration;
- It is the same configuration as `proportional` in `init` and can be read via `sp.arg.proportional`.

<a id="method-setscope"></a>
### `setScope`: Dynamically set the scope size

Dynamically sets the scope size: calling it is equivalent to updating `scopeWidth`, `scopeHeight`, `mobileScopeWidth` and `mobileScopeHeight` together. It accepts positive pixel values, percentages and `"auto"`. Pass `false` to remove the override and restore the initialization size configuration.

```js
sp.setScope(320, 240);
// Both desktop and mobile scopes relayout at 320 × 240

sp.setScope("50%", "50%");
// Percentages are supported: all four size settings become 50% and keep responding to the container

sp.setScope(false);
// Removes the setScope override and restores the four initialization size settings

spRef.value.setScope(320, 240);
spRef.value.setScope(false);
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `width` | `number \| string \| false` | yes | New scope width: a positive pixel value (rounded automatically), a positive percentage string (such as `"50%"`), or `"auto"`; pass `false` to remove the override and restore the initialization size configuration |
| `height` | `number \| string` | required when `width` is not `false` | New scope height, using the same rules as `width`; not required when `width` is `false` |

Notes:

- Returns `true` when the change or reset is applied; returns `false` for 0, negative values, invalid values, `false` with a `height` argument, before initialization or after destroy, without changing the current configuration;
- Normal mode writes `scopeWidth`, `scopeHeight`, `mobileScopeWidth` and `mobileScopeHeight` together, so both desktop and mobile use the supplied width and height. Viewport or container size changes and PC/mobile breakpoint switches continue to follow the responsive rules of those four parameters;
- Percentages use the same parsing rules as `scopeWidth` / `scopeHeight`; when both width and height are percentages, the height is calculated relative to the resolved scope width;
- The initial, editing and completed screens refresh immediately with the new size; when an image is loaded, the crop box, image and preview are laid out again together;
- Passing `false` removes the `setScope` override and restores the four initialization size settings from before the first `setScope` call; repeated `false` calls are idempotent;
- All four size settings are updated together; `sp.arg.scopeWidth` / `sp.arg.scopeHeight` expose the current rendered size, while `sp.arg.mobileScopeWidth` / `sp.arg.mobileScopeHeight` expose the updated mobile configuration values.

<a id="method-preview"></a>
### `preview`: Create and manage external previews

Creates an independent crop preview inside a container. It shares the current crop position, rotation, effects and image source result with the right-side preview, and keeps working when the right-side preview is disabled. Multiple external previews can coexist in different containers.

```js
// Create an external preview
sp.preview({
  container: "my-preview", // DOM element, element id or CSS selector
  width: 180,              // positive pixels, numeric string, percentage or "auto"
  height: 180,
  previewSource: "original" // "original" (default) prefers the original image; active effects still show the effect image
});

// A different container creates another external preview
sp.preview({
  container: "my-preview-2",
  width: "50%",            // relative to container width
  height: "50%",           // relative to container height
  previewSource: "preview" // uses the current editing preview image
});

// Single-argument actions control only the first external preview
sp.preview("hide");
sp.preview("show");
sp.preview("delete");

// Two-argument actions control the external preview in the specified container
sp.preview("my-preview", "hide");
sp.preview("my-preview", "show");
sp.preview("my-preview", "delete");

// Vue component
spRef.value.preview({ container: "my-preview", width: 180, height: 180 });
spRef.value.preview("my-preview", "show");
```

#### Create or update

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `options` | `object` | yes | External preview configuration object |
| `options.container` | `string \| HTMLElement` | yes | External preview container: a DOM element, element id or CSS selector |
| `options.width` | `number \| string` | no | Preview width: positive pixels, numeric string, percentage or `"auto"`; omitted, `null`, blank string or `"auto"` fills the container; percentages are relative to container width; invalid values or `0` return `false` and keep existing previews intact |
| `options.height` | `number \| string` | no | Preview height, using the same rules as `width`; percentages are relative to container height |
| `options.previewSource` | `"original" \| "preview"` | no | Defaults to `"original"`: shows the original image when no effect is active and still shows the effect image when an effect is active; `"preview"` uses the current editing preview image |

- The container must exist and accept child nodes; percentage or `"auto"` `width` / `height` values need a measurable container dimension in the corresponding direction, while fixed positive pixel sizes do not depend on the container's own size. An invalid container, an unparsable size or a resolved size of `0` returns `false` without affecting other existing previews.
- Calling again with the same container updates that preview's size and `previewSource`, keeps its original creation order and shows it on success; a different container creates a new preview without affecting the others.
- Returns `true` on a successful create or update, otherwise `false`.

#### Control an existing preview

| Call form | Description |
| --- | --- |
| `sp.preview("hide" \| "show" \| "delete")` | Controls only the first external preview |
| `sp.preview(container, "hide" \| "show" \| "delete")` | Controls only the external preview for the specified container; `container` accepts a DOM element, element id or CSS selector |

Action names ignore case and surrounding whitespace:

- `hide`: hides the external preview container and remembers its original inline `display`; while hidden it is skipped by preview layout and rendering;
- `show`: restores a container hidden by `hide`; from the `delete` state it rebuilds and mounts the preview nodes again; if the original element was replaced, it looks up the current element with the same id / selector;
- `delete`: removes the generated preview nodes and restores a container hidden by `hide`; the configuration is kept so `show` can rebuild the preview.

Returns `false` when no matching preview exists, the action is invalid, the container is missing or percentage/`"auto"` sizing cannot be measured on `show`, or the instance is uninitialized or destroyed; a successful action returns `true`.

#### Structure and styling

- An external preview only generates `div.shearphoto-external-preview > img`, with no `a`, `span`, border, shadow or extra wrapper tags; the container itself is never deleted or replaced.
- Customize appearance such as borders, rounded corners and shadows directly with external CSS targeting `.shearphoto-external-preview` or its inner `img`; cropping, positioning and dimensions are maintained by the plugin.
- Multiple external previews are supported; `delete` removes only the plugin-generated nodes and leaves other content in the container untouched.

<a id="method-sendserver"></a>
### `SendServer` / `save`: Save the screenshot

Submits the current crop result to `uploadUrl`; when `localSave: true` is enabled, nothing is uploaded and local results go through `complete`.

```js
sp.SendServer({ userId: 1, token: "abc" });

//The second argument overrides the endpoint from init for this call only
sp.SendServer({ userId: 1 }, "/api/upload/avatar");

//Vue component
spRef.value.save({ userId: 1 }, "/api/upload/avatar");
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `postData` | `object` | no | Business fields attached to this submission, sent to the backend together with `upImg` |
| `uploadUrl` | `string` | no | Endpoint used for this save, taking precedence over `init.uploadUrl`; falls back to `init.uploadUrl`, not needed in `localSave` mode |

Submission fields match the [API contract](#api-contract): the fields in `postData`, plus `upImg` / `upImg[]` (the cropped image; a single Blob for 1 output, an array of Blobs for multiple outputs).

Notes:

- Submission is asynchronous; the result is obtained through the [`complete`](#complete) callback or `sp.on("complete", fn)`;
- On the initial screen the call returns without a tip (saving still reports `SAVE_NO_IMAGE` through `fail`); if the completion screen is still open, a save is in progress, or an effect is being processed, a tip is shown and the submission is blocked; if `uploadUrl` is not configured while `localSave` is off, the screenshot is generated and `beforeSubmit` fires first, then a tip is shown and the submission is blocked;
- With `localSave: true`, `complete` still receives an array; only `ImgUrl` becomes a local `blob:` URL;
- Rapid consecutive clicks submit only once;
- `extraParams` in `init` is only used by the plugin's built-in save button; when calling `SendServer` / `save` externally, pass business fields through `postData`;
- To add parameters globally, modify them in [`beforeSubmit`](#beforesubmit), see [Event Hooks](#event-hooks).

If `extraParams` is already configured in `init` and you want to submit both when calling externally, merge them first:

```js
var postData = Object.assign({}, sp.arg.extraParams || {}, {
  userId: 1,
  token: "abc"
});
sp.SendServer(postData);
```

`upImg` is attached by the plugin automatically; it need not and should not be passed manually.

<a id="method-again"></a>
### `again`: Choose another image

```js
sp.again();
spRef.value.again();
```

After calling it:

- Cancels any in-progress save request;
- Closes the completion screen;
- Closes live previews and resets the effects bar;
- Releases the Blob URL of the old image;
- Returns to the initial image picker.

> The plugin's built-in “重新选择” (Choose Again) button runs the same method. If you are already on the initial picker screen, the call only performs cleanup and does not show the picker tip again. If your Vue example keeps the crop result itself, remember to clear it too.

<a id="method-showtip"></a>
### `showTip` / `hideTip`: Control the plugin's top tip

Controls the plugin's top tip, the one shown at initialization saying “请选择本地照片、相册、拍照……” (choose a local photo, album, or take a photo…). Its position, animations and styles match the rest of the plugin UI.

```js
//Shown persistently; close it manually
sp.showTip("请先选择一张图片");

//Called again while visible: updates the text in place with a light transition
sp.showTip("正在上传，请稍候……");

//Auto-hide after 3 seconds
sp.showTip("截图已保存", { type: "success", duration: 3000 });

//Custom background and text color
sp.showTip("自定义提示", { type: "error", background: "#222", color: "#ffd166" });

//Dismiss with the default slide-up animation
sp.hideTip();
```

```js
//Vue component
spRef.value.showTip("当前为 3:4 比例", { duration: 3000 });
spRef.value.hideTip();
```

| Argument | Type | Required | Description |
| --- | --- | :---: | --- |
| `text` | `string \| number` | yes | Tip text, displayed as plain text |
| `options` | `object \| number` | no | Configuration object; you can also pass a number meaning the auto-hide delay in milliseconds |
| `options.type` | `string` | no | `info` (default), `success`, `wait`, `error`, each with its own icon and colors |
| `options.duration` | `number` | no | Auto-hide time (ms); the default `0` means persistent, requiring `hideTip()` |
| `options.background` | `string` | no | Custom background color, overriding the `type` default |
| `options.color` | `string` | no | Custom text color, overriding the `type` default |

Returns:

- `showTip`: `true` when shown or updated successfully; `false` when the instance is not initialized, has been destroyed, or the text is empty;
- `hideTip`: `true` when dismissal starts; `false` when there is no tip currently shown by `showTip`.

Notes:

- Calling `showTip` again while a tip is visible updates the text in place with a light transition; without `type` the current style is kept, while a new `type` switches the icon and colors in place;
- Default `type` styles: `info` is a blue “i”, `success` a green “✓”, `wait` a yellow “clock”, `error` a red “×”, all with white text;
- When `duration` is greater than `0` the tip auto-hides; `0` or omitted keeps it visible; both manual and automatic dismissal use the original slide-up animation;
- It shares the same position as the plugin's built-in loading and error tips, so built-in messages may replace the current tip; `hideTip()` only closes tips shown by `showTip` and returns `false` when the current message is an internal one;
- Explicit `showTip()` / `hideTip()` calls are not affected by `isExternalApiTip`; they show and dismiss normally even when external API tips are disabled;
- Text is written via `textContent`, so HTML is not parsed; the tip is an overlay at the top of the editor and does not change the plugin height;
- Multiple instances are independent, and `destroy()` cleans up tips and pending timers.

### `instance`: Access the raw instance (Vue wrapper only)

```js
var raw = spRef.value.instance;

raw.on("complete", function (serverdata) {
  console.log(serverdata);
});
```

`instance` is the raw `shearphoto` instance. Any method the Vue wrapper does not expose (such as `on`, `destroy`, `renderComplete`) can be called through it.

<a id="method-on"></a>
### `on` / `off` / `destroy`: Event subscription, unsubscribing and disposal

```js
sp.on("complete", function (serverdata) {
  console.log(serverdata);
});

var onCropChange = function (crop, image) {
  console.log(crop, image);
};
sp.on("cropChange", onCropChange);
sp.off("cropChange", onCropChange); // remove only this callback
sp.off("cropChange"); // remove all cropChange listeners

sp.on("fail", function (error, instance) {
  console.error(error.code, error.message);
});
```

`on` supports nine events: `ready`, `complete`, `cropChange`, `fail`, `loadImgEve`, `afterLoad`, `beforeSubmit`, `magnifierHoverIn`, `magnifierHoverOut`. It returns the instance itself, so calls can be chained; see [Event Hooks](#event-hooks) for details.

`sp.off(name)` removes all listeners for that event; `sp.off(name, callback)` removes only the matching callback, including all of its registrations. `off` only unbinds listeners added with `on` and does not affect same-named `init` option callbacks; it returns the instance itself for chaining.

`sp.destroy()` fully disposes the current instance: it cancels unfinished saves and image loads, closes previews and the camera, aborts effect tasks, unbinds window and global events, releases Blob image URLs, and removes the `.shearphoto-widget` DOM generated by the plugin (your page container element remains, only its contents are cleared). The Vue component calls it automatically on unmount, so manual calls are usually unnecessary. A destroyed instance cannot be used again; create a new one with `new shearphoto` and call `init`. Calling `destroy()` repeatedly is safe.

### Complete example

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

> Runnable versions of all of these APIs are available in the four examples: `index.html`, `index-module.html`, `index-vue.html` and `apps/shearphoto-vue/src/views/index.vue`.

<a id="method-loadscript"></a>
### Static API: Load External Scripts on Demand

A static API for loading your own JS scripts or third-party dependencies on demand, instead of hand-writing `<script>` injection:

```js
window.shearphoto.loadScript(url, {
  type: "module",         // optional: load as an ES module; classic script by default
  timeout: 20000,         // optional: timeout in ms, 20000 by default; pass 0 to disable
  id: "my-dependency",    // optional: script tag id; an existing node with the same id is removed first
  key: "my-dependency",   // optional: in-flight dedupe key, defaults to url
  test: function () {     // optional: confirm the dependency really registered after loading
    return !!window.MyLib;
  },
  error: "Dependency not ready after load" // optional: error text when test fails
}).then(function () {
  //dependency is ready
});
```

- `test()` runs before injection; a hit resolves immediately without downloading again;
- concurrent calls with the same `key` inject one tag and share one Promise;
- `onload` only means the script finished executing; if `test()` fails it rejects without retrying another URL, and a throwing `test()` counts as not ready;
- failures and timeouts remove the tag and clear the dedupe entry, so a later call can retry.

> One `key` maps to one `test`; use different keys for different checks, otherwise a later call reuses the earlier result.

`window.shearphoto` is the only entry point; demo pages pass plain `{ src, url }` image objects directly.

<a id="method-device"></a>
### Static API: Device Detection

```js
//Await device detection readiness first when the first result must be accurate
await window.shearphoto.loadUA();

window.shearphoto.deviceInfo(); //device info object (type / model / vendor)
window.shearphoto.isTouch();    //whether the device supports touch; touchscreen PCs also return true
window.shearphoto.isMobile(); //whether this is a phone; tablets / iPads return false
window.shearphoto.isIPad();   //whether this is an iPad
```

- `deviceInfo()` / `isTouch()` / `isMobile()` / `isIPad()` are all **synchronous APIs**: they return a value directly, not a Promise;
- The device detection plugin loads on demand. If it is not ready yet and you call these APIs directly, they do not wait for loading: they start loading in the background and immediately return fallback values (`deviceInfo()` returns `null`, and `isTouch()` / `isMobile()` / `isIPad()` return `false`), so that call may be inaccurate;
- When the very first call must be accurate, `await window.shearphoto.loadUA()` first, then call these synchronous APIs;
- Do not write `await window.shearphoto.isMobile()`: `isMobile()` itself is not async, so awaiting it does not wait for device detection to finish loading and still returns `false`;
- `loadUA()` returns a `Promise` that resolves with `window.shearphoto` when device detection is ready; repeated calls reuse the same load;
- `deviceInfo()`: returns the device info object, where `type` is the device type (`mobile` / `tablet` etc.) and `model` / `vendor` may be `undefined`;
- `isTouch()`: returns `true` when the device supports touch; touchscreen laptops also return `true`, so it is not the same as being a phone;
- `isMobile()`: returns `true` when the device type is `mobile`; tablets and iPads return `false`;
- `isIPad()`: returns `true` when the device is an iPad.

> These APIs only detect the device and do not change the layout; combine them with the `forceDevice` option (`"auto"` / `"mobile"` / `"pc"`) when you need to force a layout yourself.

For example, force the mobile layout for phone UAs while keeping auto detection for other devices:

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

> `MINGGE` only runs the callback once the DOM is ready; it does not wait for the Promise returned by the callback. The example above gets an accurate result because it awaits `loadUA()` inside the callback before calling `isMobile()` synchronously. Without awaiting `loadUA()` first, calling `window.shearphoto.isMobile()` directly in the `init` options may return `false` on the first call.

When tablets should also use the mobile layout, use `deviceInfo()` to inspect the device type:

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

- `forceDevice: "mobile"` / `"pc"` locks that layout and stops switching with the viewport; if you only want to force phones and keep desktop responsive, use `"mobile"` / `"auto"`;
- The `await` in these examples must run inside an `async` function or an ESM module that supports top-level `await`.

#### Using in Vue 3

After a Vue project imports the ShearPhoto plugin, the adapter automatically mounts `window.shearphoto`, so `window.shearphoto.isMobile()` can be used directly. It is still a synchronous API; wait for `loadUA()` before the first accurate check:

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

- To check the device inside business logic, first `await window.shearphoto.loadUA()`, then call `window.shearphoto.isMobile()` synchronously;
- When passing the result to `<shearphoto>` as `forceDevice`, use `v-if="ready"` so the component mounts only after device detection finishes and does not initialize with the default value;
- `isMobile()` is not asynchronous; do not write `await window.shearphoto.isMobile()`;
- Tablets and iPads are not treated as phones; use `window.shearphoto.deviceInfo()` when tablets also need to be detected;
- In SSR / Nuxt, do not access `window` at the top level; run the logic in `onMounted` or a client lifecycle hook.

---

## Backend Documentation

### Backend official manuals

For detailed parameters, run commands and notes, see:

- See the [Java backend official manual](shearphoto_common/server/java/Java后端官方开发手册.html)
- See the [Python backend official manual](shearphoto_common/server/python/Python后端官方开发手册.html)
- See the [Node.js backend official manual](shearphoto_common/server/node/Node.js后端官方开发手册.html)
- See the [PHP backend official manual](shearphoto_common/server/php/PHP后端官方开发手册.html)
- See the [Go backend official manual](shearphoto_common/server/go/Go后端官方开发手册.html)
- See the [Rust backend official manual](shearphoto_common/server/rust/Rust后端官方开发手册.html)
- See the [CSharp backend official manual](shearphoto_common/server/csharp/CSharp后端官方开发手册.html)
- See the [ASPX backend official manual](shearphoto_common/server/aspx/ASPX后端官方开发手册.html)

> A manual page renders the `README.md` next to it in the browser, so open it through a local HTTP server; opening it with `file://` is blocked and shows no content.

### One-command backend startup

Run one command from the project root; it starts the frontend (9527) plus that backend (default 59527). Only one backend can run at a time:

| Backend | Frontend + backend | Backend only |
| --- | --- | --- |
| PHP | `npm run php-dev` | `npm run php` |
| Python | `npm run py-dev` | `npm run py` |
| Node.js | `npm run node-dev` | `npm run node` |
| Go | `npm run go-dev` | `npm run go` |
| Java | `npm run java-dev` | `npm run java` |
| C# / ASP.NET Core | `npm run c#-dev` | `npm run c#` |
| C# / ASPX (Windows only) | `npm run aspx-dev` | `npm run aspx` |
| Rust | `npm run rust-dev` | `npm run rust` |

The backend-only commands skip every frontend step and never stop a frontend that is already running, which makes them handy for restarting just the backend.


What all demo backends share:

- The same endpoint `POST /api/shearphoto` and the same default port `59527`, so switching backend does not change the frontend `uploadUrl`; only one backend can run at a time. The ASPX backend is the exception: `npm run aspx-dev` lets Vite rewrite `/api/shearphoto` to `/shearphotoupload.aspx` (still port `59527`), while a self-hosted IIS site decides its own endpoint and port.
- The same validation order: count → size → real format → width/height → ratio → save as-is; one rejected image rejects the whole batch and leaves no partial files.
- Screenshots are saved to `shearphoto_common/static/file/shearphoto_file` by default; the Vite dev server maps that directory, so previews display directly.

### Backend parameter overview

Backend options are mostly the same. This table only lists names and their purpose; defaults, path bases, complete syntax and notes are in the linked manuals.

| Option | What it does |
| --- | --- |
| `saveDir` | Server directory for saved screenshots; the base for relative paths differs slightly per backend |
| `saveUrl` | URL prefix returned to the frontend; must match `saveDir` |
| `proportional` | Allowed crop ratios, for example `1`, `0.75`, `3/4` |
| `proportionalTolerance` | Ratio tolerance; `auto` adapts, `0` is strict |
| `imageTypes` | Allowed image formats, for example `jpg,png,gif,webp` |
| `upMaxWH` | Width/height limit; a single number or a per-image array/comma-separated list |
| `upMaxCount` | Maximum images per request; `0` means unlimited, ignored when `upMaxWH` is a list |
| `uploadMaxSize` | Maximum size of one output image (MB) |
| `cors` | Frontend origin for cross-origin requests; leave empty to omit CORS headers |
| `host` / `port` | Listen address and port; demo backends default to `59527` |
| `postMaxSize` | Maximum total request size (MB); controlled by PHP / IIS / ASPX config where applicable |

Option names differ slightly per backend: PHP / Python / Node.js / Go / Rust write `saveDir` directly; Java uses `shearphoto.save-dir` (kebab-case); C# nests it as `shearphoto.saveDir` in `appsettings.json`; ASPX puts it in `web.config` `appSettings`. See the matching manual for the complete syntax.


---

## Multiple Instances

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

Each instance is independent, so multiple instances can coexist on the same page; CSS is scoped under `.shearphoto-*`.

---

## Mobile Adaptation

The mobile layout kicks in once `mobileBreakpoint` is met (760px by default, based on the viewport width).

### Layout rules

| Area | Mobile behavior |
| --- | --- |
| Effects bar | Pinned to the left of the crop area; its width comes from `effectsWidth` (`"auto"` by default, sized by its content) and its height always matches the crop area; takes no width when the effects bar is disabled for the current layout (desktop via `isEffects`, mobile via `mobileIsEffects`) |
| Crop area | PC uses `scopeWidth` / `scopeHeight`; mobile uses `mobileScopeWidth` / `mobileScopeHeight`; mobile is a responsive viewport, so mobile width and height should use percentages (default `"100%"`); width percentages and `"auto"` are based on the container width; height percentages and `"auto"` are based on the current actual crop-area width, a fixed sh with a fixed sw scales by `sh / sw`, and a fixed sh with a percentage / `"auto"` sw uses sh's value with no height limit |
| Toolbar | Fills the whole row; rotate, zoom and save buttons wrap automatically |
| Live preview | Defaults to `mobilePreview: false`, so no previews are shown on mobile; set it to `"auto"` or `true` to follow the global `preview`, or give it mobile-specific sizes |
| Picker entries | The remaining entries are vertically centered in the picker area; buttons are 168×56 and the gap adapts to screen width (max 40px) to reduce mis-taps |
| Completion screen | Shares the desktop layout: replaces the editor, takes its width from the initial picker size and lays images out left-aligned; with too many outputs it scrolls vertically with a black scrollbar |

### Gestures

- Drag the image or the crop box with one finger;
- Resize the crop box by dragging its four corners / four edges;
- Pinch to zoom the image with two fingers;
- After screen rotation or window resizing the layout is rebuilt automatically, keeping the loaded image and effects.

### Common adjustments

```js
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  mobile: true,
  mobileBreakpoint: 760,
  mobileScopeWidth: "100%",  //mobile editor width; responsive viewport, percentages recommended (default "100%")
  mobileScopeHeight: "100%", //mobile editor height; responsive viewport, percentages recommended (default "100%")
  mobilePreview: "auto"    //follow the global preview on mobile; defaults to false (no mobile preview)
});
```

> `mobileScopeWidth` / `mobileScopeHeight` should use the default `"100%"` or percentages because mobile is a responsive viewport; fixed pixels are only for cases that truly need a fixed size.
```

## Camera Capture

### Requirements

Browsers only allow `getUserMedia` in a **secure context**:

| Address | In-page camera |
| --- | :---: |
| `https://` domain | Available |
| `http://localhost` / `http://127.0.0.1` | Available |
| `http://192.168.x.x` (LAN) | Unavailable |

### Automatic fallback

The plugin chooses a strategy based on the environment automatically; no extra configuration is needed:

| Environment | Behavior |
| --- | --- |
| HTTPS or localhost + supported browser | Opens the in-page camera and crops right after taking the photo |
| HTTP LAN + mobile | Switches to the system camera (`capture="environment"`) automatically |
| HTTP + desktop browser | Hides the “拍摄照片” (Take Photo) entry automatically |
| `camera: false` | Hides the camera entry in every environment |

If the entry does not appear, first make sure `camera` is not set to `false`; if the environment should support it, check whether the browser supports `getUserMedia` and whether camera permission was denied.

If you only want one kind of entry:

```js
photo.init({
  container: "my-photo",
  saveImgDimension: [250, 100, 50],
  selectImage: false,  //only camera + album
  camera: true
});
```

> We recommend serving the site over HTTPS in production, so both the in-page camera and the system camera fallback work properly.

---

## FAQ

<details>
<summary><b>Q1: Nothing appears on the page after initialization?</b></summary>

1. Does the element referenced by `container` exist?
2. Does `pluginUrl` point to the directory containing effects / gif / heic / ua / worker / lang?
3. Is the `shearphoto.js` path correct?
4. Is `init` called after the DOM is ready (use `shearphoto.MINGGE` if needed)?

</details>

<details>
<summary><b>Q2: Clicking save does nothing?</b></summary>

Check in order:

1. Does `uploadUrl` point to a working endpoint?
2. In the browser Network panel, what are the status code and response body of that request (success should be a JSON array, failure should be `{ "erro": "..." }`)?
3. Does the Console show CORS or JavaScript errors?

</details>

<details>
<summary><b>Q3: Image paths return 404?</b></summary>

Check whether `pluginUrl` points to the correct runtime module directory; in CDN scenarios, make sure `uploadUrl` and `pluginUrl` are configured separately.

</details>

<details>
<summary><b>Q4: Multiple instances affect each other?</b></summary>

Give each instance a different `container`, and do not call `init` repeatedly on the same container.

</details>

<details>
<summary><b>Q5: Effects stutter or have no visible result?</b></summary>

- Make sure `shearphoto-effects.js`, `shearphoto-gif.js` and `shearphoto-worker.js` are deployed;
- Make sure the `pluginUrl` path is correct;
- Open the console and check whether any resource failed to load;
- If you do not need effects, set `isEffects: false`; to disable them on mobile only, set `mobileIsEffects: false`.

</details>

<details>
<summary><b>Q6: Changing options in Vue has no effect?</b></summary>

`options` is only read when the component mounts; remount the component after changing it. See the notes in [Vue 3 Usage](#vue-3-usage).

</details>

<details>
<summary><b>Q7: How do I disable the album or previews?</b></summary>

```js
album: false
preview: false
```

</details>

<details>
<summary><b>Q8: Tapping “拍摄照片” (Take Photo) on a phone does nothing?</b></summary>

See [Camera Capture](#camera-capture) first: HTTPS / localhost uses the in-page camera, HTTP mobile switches to the system camera, and HTTP desktop browsers hide the entry. Then check whether the phone allows the browser to access the camera.

</details>

<details>
<summary><b>Q9: The crop box and buttons are misaligned on mobile?</b></summary>

The plugin recenters the crop box based on the actual crop area size and uses a flexible layout for the picker buttons on mobile. Custom container styles (such as changed padding, width or `overflow`) may affect the calculation; restore the default styles before troubleshooting.

</details>

<details>
<summary><b>Q10: Not all results are visible after saving?</b></summary>

On mobile the completion screen replaces the editor and grows with its content, keeping result images at their original size. If the page container itself limits height or sets `overflow: hidden`, adjust the outer styles.

</details>

<details>
<summary><b>Q11: Saving reports a tainted canvas?</b></summary>

When loading cross-origin album or `run` images, the image server must return `Access-Control-Allow-Origin`; if the tainted canvas error persists, switch to a same-origin URL or proxy the image through your backend. Local picking and camera capture are unaffected.

</details>

<details>
<summary><b>Q12: Can iPhone HEIC photos be imported?</b></summary>

Yes. `loadFile` supports HEIC / HEIF and `.hif`, converting them losslessly to PNG in the browser before cropping, compressing and saving; `run` only converts URLs ending in `.heic` / `.heif` automatically, so use `loadFile` for `.hif` URLs; see [loadFile](#method-loadfile) for conversion and output rules.

If conversion fails, check in order: whether the runtime modules are deployed under `pluginUrl`, whether the page is opened over HTTP(S), whether cross-origin URLs allow CORS, and whether CSP permits the required scripts and decoding resources. Converted images are submitted as JPEG, so the PHP endpoint needs no adaptation.

</details>

<details>
<summary><b>Q13: Can newer formats such as AVIF and JPEG XL be imported?</b></summary>

Yes. AVIF, JPEG XL (JXL), APNG and BMP are decoded natively by the browser, with no plugin or extra decoder files. AVIF is supported by Chrome / Edge / Firefox / Safari 16.4+; JXL depends on the browser version and Chrome has removed support. When unsupported, the plugin reports that the image cannot be read; switch to JPG / PNG. For conversion and compression rules, see [loadFile](#method-loadfile).

</details>

<details>
<summary><b>Q14: Does a GIF stay animated after cropping?</b></summary>

Yes. GIF keeps the original frames, frame delays and loop count, plays directly in the editor, and is saved as the corresponding number of animated GIFs per `saveImgDimension`; see [loadFile](#method-loadfile) for import compression, effects and save limits.

</details>

<details>
<summary><b>Q15: Why did my PNG screenshot lose transparency?</b></summary>

Make sure the imported image is PNG / APNG / WebP. JPG and AVIF / JPEG XL / BMP / HEIC are forced to JPEG, which has no alpha channel, so transparent areas are flattened onto white. PNG / APNG / WebP outputs keep the alpha channel. See [Output format and transparency](#output-alpha).

</details>

---

## Browser Compatibility

| Browser | Support |
| --- | :---: |
| Chrome / Edge | 90+ |
| Firefox | 90+ |
| Safari (desktop / iOS) | 15.4+ |
| Android browser / WebView | System Chromium 90+ |
| Internet Explorer | Not supported |

---

## License

**Copyright © 2026 明哥（大头仔 / Mingge "Datouzi")**

- Version: shearphoto 3.0.22
- License: MIT

> shearphoto was built with the author's dedication and hard work.
> You are free to build on shearphoto in any way, but please keep the copyright notices in the source code!

<div align="center">

<table class="author-card">
	<tr>
		<td align="left" valign="middle">
			<strong>shearphoto Author</strong><br />
			<small>明哥（大头仔 / Mingge "Datouzi")</small>
		</td>
		<td align="right" valign="middle">
			<strong>QQ: 399195513</strong><br />
			<small>Copyright © 2026 shearphoto</small>
		</td>
	</tr>
</table>

</div>
