<template>
	<div class="sp-demo">
		<header class="sp-demo-head">
			<div>
				<h1>ShearPhoto 3.0 正式版 · Vue 3 示例</h1>
				<p>适用于 Vite / Vue CLI 脚手架，组件参数、事件和方法都在下方脚本中注解。</p>
			</div>
			<span v-if="ready" class="sp-demo-badge">组件已就绪</span>
		</header>

		<div class="sp-demo-card">
			<div class="sp-demo-toolbar">
				<button type="button" @click="save">保存截图</button>
				<button type="button" @click="rotate('left')">向左旋转</button>
				<button type="button" @click="rotate('right')">向右旋转</button>
				<button type="button" @click="setSquare">1:1</button>
				<button type="button" @click="setPortrait">3:4</button>
				<button type="button" @click="again">重新选择</button>
				<span v-if="completeData">已生成 {{ completeData.length }} 种尺寸</span>
			</div>

			<!-- container 由组件自动注入，不要写在 options 里 -->
			<ShearPhoto
				ref="photoRef"
				:options="options"
				@complete="handleComplete"
				@ready="handleReady"
				@error="handleError"
			/>

			<p v-if="errorMessage" class="sp-demo-error">{{ errorMessage }}</p>
		</div>

		<pre v-if="completeData" class="sp-demo-json">{{ pretty }}</pre>
	</div>
</template>

<script setup>
/*
 * ============================ 脚手架接入步骤 ============================
 * 1. 安装：
 *      npm install shearphoto-vue
 *
 * 2. main.js 注册插件（也可以像本文件一样按需 import 组件）：
 *      import { createApp } from "vue";
 *      import ShearPhotoPlugin from "shearphoto-vue";
 *      import "shearphoto-vue/style.css";
 *      import App from "./App.vue";
 *
 *      createApp(App).use(ShearPhotoPlugin).mount("#app");
 *
 * 3. 把项目里的 shearphoto_common 目录复制到脚手架的 public/ 下：
 *      public/shearphoto_common/
 *        ├── js/
 *        ├── images/
 *        ├── css/
 *        └── php/
 *
 * 4. 本文件中的 options 只会在组件挂载时读取一次，挂载后修改不会自动重建。
 * ========================================================================
 */
import { computed, ref } from "vue";
import { ShearPhoto } from "shearphoto-vue";
// 如果已在 main.js 中 app.use(ShearPhotoPlugin)，可以删掉上面这行 import

/* ============================ 参数说明 ============================
 *
 * ★ 必填
 *   container         由组件自动注入，不要手写。
 *
 * 一、资源与接口
 *   relativeUrl       String   必填，静态资源目录（不自动推断）
 *                     静态资源目录（images、js）。Vite 建议写 "/shearphoto_common/"。
 *   uploadUrl         String   必填，截图接口地址（插件不做自动拼接）
 *                     截图提交地址。TP 示例："/index.php/api/crop"。
 *   extraParams       Object   默认 false（不传）
 *                     额外提交参数，例如 { userId: 1, token: "xxx" }。
 *
 * 二、编辑器尺寸
 *   scopeWidth        Number | String   默认 500
 *                     编辑区宽度；"100%" 表示占满容器宽度
 *   scopeHeight       Number | String   默认 500
 *                     编辑区高度；"100%" 表示与 scopeWidth 等高
 *   proportional      Array    默认 [1, 130, 130]
 *                     [宽高比, 截框初始宽, 截框初始高]
 *                     1 = 1:1；3/4 = 0.75；0 = 不限制比例。
 *                     注意：设置比例（第一项不为 0）后，高度按宽度自动换算，
 *                     第三项高度无效；只有比例为 0 时第三项高度才生效。
 *   Min               Number   默认 50      截框最小尺寸
 *   Max               Number   默认 500     载入图片的最大初始宽/高
 *   mobile            Boolean  默认 true    是否启用移动端自适应布局
 *   mobileBreakpoint  Number   默认 760     触发移动端布局的宽度阈值
 *   mobileScopeWidth  Number   默认 500     移动端编辑区最大宽度，0 不限制
 *   mobileEffectsHeight Number 默认 500     移动端效果栏最大高度，0 与编辑区等高
 *
 * 三、遮罩与边框
 *   backgroundColor   String   默认 "#000"  遮罩颜色
 *   backgroundOpacity Number   默认 0.6     遮罩透明度 0-1
 *   Border            Number   默认 0       0 动态边框；大于 0 为静态边框粗细
 *   BorderStyle       String   默认 "solid"
 *   BorderColor       String   默认 "#09F"
 *
 * 四、HTML5 压缩（强制启用）
 *   HTML5MAX          Number   默认 800     截图最大宽/高；0 不限制
 *   HTML5Quality      Number   默认 1       截图质量 0-1
 *   HTML5FilesSize    Number   默认 50      选择图片大小上限（MB）
 *   HTML5Effects      Boolean  默认 true    是否开启特效
 *   selectImage       Boolean  默认 true    是否显示“选择照片”入口
 *   camera            Boolean  默认 true    是否显示“拍摄照片”入口（页面内摄像头需 HTTPS 或 localhost）
 *   HTML5ZIP          Array    默认 [800, 1]   载入前压缩大图；false 关闭
 *
 * 五、预览与相册
 *   preview           Array    默认 [150]   预览图宽度；false 关闭
 *   album             Array    默认 false   相册数据 [{ src, url }]
 *   traverse          Boolean  默认 true    拖动截框时大图是否跟随移动
 *   translate3d       Boolean  默认 false，本 demo 已开启
 *
 * 六、事件与方法
 *   @complete(serverdata)  截图完成，serverdata：
 *                          [{ ImgUrl, ImgName, ImgWidth, ImgHeight }, ...]
 *   @ready(instance)       组件就绪，instance 为 ShearPhoto 实例
 *   @error(error)          核心或特效引擎加载失败
 *
 *   photoRef.value.save()                  保存截图
 *   photoRef.value.rotate("left")          向左旋转
 *   photoRef.value.rotate("right")         向右旋转
 *   photoRef.value.again()                 重新选择
 *   photoRef.value.setProportional(3 / 4)  动态修改比例
 * ==================================================================
 */

const photoRef = ref(null);
const completeData = ref(null);
const ready = ref(false);
const errorMessage = ref("");

//默认部署在站点根目录，对应 public/shearphoto_common/
//部署到子目录时可改为：const staticBase = (import.meta.env.BASE_URL || "/") + "shearphoto_common/";
const staticBase = "/shearphoto_common/";

const options = {
	//静态资源目录：Vite 中对应 public/shearphoto_common/
	relativeUrl: staticBase,

	//截图接口：必填，指向部署后的 PHP 接口
	//Vite 开发时可配置 server.proxy，把接口路径转发到后端
	uploadUrl: "/shearphoto_common/php/shearphoto.php",

	//需要额外参数时才设置，默认不传
	extraParams: {
		userId: 1,
		token: "demo-token"
	},

	//提交前钩子：直接修改 postData 即会提交；返回 false 取消本次提交
	beforeSubmit: function (postData) {
		console.log("beforeSubmit:", postData);
		return true;
	},

	//截图完成回调：接管内置完成界面，需要手动调用 renderComplete
	complete: function (serverdata) {
		console.log("complete:", serverdata);
		this.renderComplete(serverdata);
	},

	//编辑区尺寸
	scopeWidth: 500,
	scopeHeight: 500,

	//[宽高比, 截框初始宽, 截框初始高]
	proportional: [1, 130, 130],

	//截框最小 / 图片最大尺寸
	Min: 50,
	Max: 500,

	//遮罩与边框
	backgroundColor: "#000",
	backgroundOpacity: 0.6,
	Border: 0,
	BorderStyle: "solid",
	BorderColor: "#09F",

	//HTML5 输出
	HTML5MAX: 800,
	HTML5Quality: 1,
	HTML5FilesSize: 50,
	HTML5Effects: true,
	HTML5ZIP: [800, 1],

	//预览与交互
	preview: [150],
	traverse: true,
	translate3d: true,

	//相册：不需要时删掉这一段即可
	album: [
		{ src: staticBase + "file/photo/1.jpg", url: "file/photo/1.jpg" },
		{ src: staticBase + "file/photo/2.jpg", url: "file/photo/2.jpg" },
		{ src: staticBase + "file/photo/3.jpg", url: "file/photo/3.jpg" },
		{ src: staticBase + "file/photo/4.jpg", url: "file/photo/4.jpg" },
		{ src: staticBase + "file/photo/5.jpg", url: "file/photo/5.jpg" },
		{ src: staticBase + "file/photo/6.jpg", url: "file/photo/6.jpg" },
		{ src: staticBase + "file/photo/7.jpg", url: "file/photo/7.jpg" },
		{ src: staticBase + "file/photo/8.jpg", url: "file/photo/8.jpg" }
	]
};

const pretty = computed(function () {
	return completeData.value ? JSON.stringify(completeData.value, null, 2) : "";
});

function handleComplete(serverdata) {
	//serverdata: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }, ...]
	console.log("ShearPhoto @complete:", serverdata);
	completeData.value = serverdata;
}

function handleReady(instance) {
	ready.value = true;
	errorMessage.value = "";
	console.log("ShearPhoto @ready:", instance);
}

function handleError(error) {
	errorMessage.value = error && error.message ? error.message : "组件加载失败";
	console.error("ShearPhoto @error:", error);
}

function save() {
	photoRef.value && photoRef.value.save();
}

function rotate(direction) {
	photoRef.value && photoRef.value.rotate(direction);
}

function again() {
	completeData.value = null;
	photoRef.value && photoRef.value.again();
}

function setSquare() {
	photoRef.value && photoRef.value.setProportional(1);
}

function setPortrait() {
	photoRef.value && photoRef.value.setProportional(3 / 4);
}
</script>

<style scoped>
.sp-demo {
	width: 90%;
	box-sizing: border-box;
	margin: 0 auto;
	padding: 24px;
	color: #1f2937;
	font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.sp-demo-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	margin-bottom: 16px;
}
.sp-demo-head h1 {
	margin: 0 0 6px;
	font-size: 20px;
}
.sp-demo-head p {
	margin: 0;
	color: #6b7280;
	font-size: 13px;
}
.sp-demo-badge {
	flex: none;
	padding: 4px 10px;
	border-radius: 999px;
	background: #ecfdf5;
	color: #047857;
	font-size: 12px;
}
.sp-demo-card {
	padding: 16px;
	border: 1px solid #e5e7eb;
	border-radius: 12px;
	background: #fff;
	box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);
}
.sp-demo-toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-bottom: 14px;
	font-size: 13px;
	color: #6b7280;
}
.sp-demo-toolbar button {
	padding: 6px 12px;
	border: 1px solid #d1d5db;
	border-radius: 8px;
	background: #fff;
	color: #374151;
	cursor: pointer;
	transition: border-color 0.2s, color 0.2s;
}
.sp-demo-toolbar button:hover {
	border-color: #3b82f6;
	color: #2563eb;
}
.sp-demo-error {
	margin: 12px 0 0;
	color: #dc2626;
	font-size: 13px;
}
.sp-demo-json {
	margin-top: 16px;
	padding: 14px;
	overflow: auto;
	border-radius: 10px;
	background: #0f172a;
	color: #e2e8f0;
	font-size: 12px;
	line-height: 1.6;
}
@media (max-width: 760px) {
	html,
	body {
		overflow-x: hidden;
	}
	.sp-demo {
		padding: 14px 10px;
	}
	.sp-demo-head {
		flex-wrap: wrap;
		align-items: flex-start;
	}
	.sp-demo-card {
		padding: 10px;
	}
}
</style>
