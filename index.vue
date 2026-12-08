 <template>
	<div class="sp-demo">
		<header class="sp-demo-head">
			<div>
				<h1>ShearPhoto 3.0 正式版 · Vue 3 示例</h1>
				<p class="sp-demo-meta">作者：明哥（大头仔） · 联系QQ：399195513 · 版权所有 © 2026 ShearPhoto</p>
				<p>适用于 Vite / Vue CLI 脚手架，组件参数、事件与方法请参考官方开发手册。</p>
			</div>
			<div class="sp-demo-head-actions">
				<a class="sp-demo-link" href="官方开发手册.html" target="_blank"
					title="在新窗口打开官方开发手册">官方开发手册</a>
				<span v-if="ready" class="sp-demo-badge">组件已就绪</span>
			</div>
		</header>

		<div class="sp-demo-card">
			<div class="sp-demo-panel">
				<div class="sp-demo-panel-head">
					<strong>外部接口调用示例</strong>
					<span v-if="completeData" class="sp-demo-status">已生成 {{ completeData.length }} 种尺寸</span>
					<span v-else>按钮直接调用组件方法，效果与插件内置工具条一致</span>
				</div>
				<div class="sp-demo-toolbar">
					<div class="sp-demo-group">
						<span class="sp-demo-group-label">图片</span>
						<button type="button" @click="load">导入图片</button>
						<button type="button" @click="chooseExternalFile">外部选图</button>
						<button type="button" @click="again">重新选择</button>
						<input ref="externalFile" class="sp-demo-file-input" type="file" accept="image/*,.heic,.heif,.hif,.avif,.jxl,.apng,.bmp" hidden style="display:none" @change="onExternalFile" />
					</div>
					<div class="sp-demo-group">
						<span class="sp-demo-group-label">编辑</span>
						<button type="button" @click="zoom(1.2)">放大</button>
						<button type="button" @click="zoom(1 / 1.2)">缩小</button>
						<select v-model="selectedEffect" class="sp-demo-effect-select" title="选择后立即调用特效"
							@change="applyEffect">
							<option value="" disabled>调用特效</option>
							<option value="美肤">美肤</option>
							<option value="素描">素描</option>
							<option value="黑白">黑白</option>
							<option value="复古">复古</option>
							<option value="柔焦">柔焦</option>
							<option value="原图">原图</option>
						</select>
						<button type="button" @click="rotate('left')">向左旋转</button>
						<button type="button" @click="rotate('right')">向右旋转</button>
						<button type="button" @click="setSquare">1:1</button>
						<button type="button" @click="setPortrait">3:4</button>
					</div>
					<div class="sp-demo-group">
						<span class="sp-demo-group-label">输出</span>
						<button type="button" @click="save">保存截图</button>
					</div>
					<div class="sp-demo-group">
						<span class="sp-demo-group-label">提示</span>
						<select class="sp-demo-tip-type" title="选择提示类型并呼起" @change="showTip">
							<option value="" selected disabled>呼起提示</option>
							<option value="info">普通提示</option>
							<option value="success">成功提示</option>
							<option value="wait">等待提示</option>
							<option value="error">错误提示</option>
						</select>
						<button type="button" @click="hideTip">收起提示</button>
					</div>
				</div>
			</div>

			<div class="sp-demo-stage">
				<!-- container 由组件自动注入，不要写在 options 里 -->
				<ShearPhoto ref="photoRef" :options="options" @complete="handleComplete" @ready="handleReady"
					@error="handleError" />
			</div>

			<p v-if="errorMessage" class="sp-demo-error">{{ errorMessage }}</p>
		</div>
		<div class="author">
			<img class="author-avatar" src="~sc/images/Author.png" alt="ShearPhoto 作者肖像"
				width="56" height="56" loading="lazy" decoding="async" />
			<div class="author-info">
				<h3>ShearPhoto 作者</h3>
				<p class="author-name">明哥（大头仔）</p>
			</div>
			<div class="author-meta">
				<p class="author-contact">联系QQ：399195513</p>
				<p class="author-copyright">版权所有 © 2026 ShearPhoto</p>
			</div>
		</div>
		<pre v-if="completeData" class="sp-demo-json">{{ pretty }}</pre>
	</div>
</template>

<script setup>
/*
 * 脚手架接入
 * 1. 安装：npm install shearphoto-vue
 * 2. 注册插件（也可以像本文件一样按需 import 组件）：
 *      import { createApp } from "vue";
 *      import ShearPhotoPlugin from "shearphoto-vue";
 *      import "shearphoto-vue/style.css";
 *      import App from "./App.vue";
 *      createApp(App).use(ShearPhotoPlugin).mount("#app");
 * 3. 把 shearphoto_common 复制到 public/ 下（js、images、css、php）
 * 4. options 只在组件挂载时读取一次，挂载后修改不会自动重建
 *
 * 参数说明请参考根目录下：官方开发手册.html
 * 作者：明哥（大头仔） · 联系QQ：399195513
 * 版权所有 © 2026 ShearPhoto
 */
import { computed, ref } from "vue";
import { ShearPhoto } from "shearphoto-vue";
// 如果已在 main.js 中 app.use(ShearPhotoPlugin)，可以删掉上面这行 import

const photoRef = ref(null);
const externalFile = ref(null);
const selectedEffect = ref("");
const completeData = ref(null);
const ready = ref(false);
const errorMessage = ref("");

//默认部署在站点根目录，对应 public/shearphoto_common/
//部署到子目录时可改为：const staticBase = (import.meta.env.BASE_URL || "/") + "shearphoto_common/";
const staticBase = "/shearphoto_common/";

const options = {
	//静态资源目录：Vite 中对应 public/shearphoto_common/
	relativeUrl: staticBase,

	//脱机模式：false 时走下面的 uploadUrl；改为 true 可脱离后端本地保存
	localSave: false,

	//截图接口：保留配置；localSave: true 时不会被请求
	uploadUrl: "/shearphoto_common/php/shearphoto.php",

	//需要额外参数时才设置，默认不传
	extraParams: {
		userId: 1,
		token: "demo-token"
	},

	//载入图片后的钩子：返回 image 继续；也可返回新地址 / Blob / File 替换
	//afterLoad: function (image) { return image; },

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

	//截框最小尺寸 / 工作图最大尺寸（auto：跟随截图区宽高自动调整）
	Min: 50,
	Max: "auto",

	//遮罩与边框
	backgroundColor: "#000",
	backgroundOpacity: 0.6,
	Border: 0,
	BorderStyle: "solid",
	BorderColor: "#09F",

	//HTML5 输出
	HTML5Quality: 1,
	HTML5FilesSize: 50,
	HTML5Effects: true,
	HTML5ZIP: [1200, 1], //默认最大边压缩到 1200；不需要压缩时改成 false

	//outputSizes：必填，截图输出宽高上限，数组长度就是生成的数量
	outputSizes: [250, 100, 50],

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

function load() {
	//直接按图片地址导入，不经过 input 选图；地址原样加载，不再拼接 relativeUrl
	photoRef.value && photoRef.value.load(staticBase + "file/photo/3.jpg");
}

function chooseExternalFile() {
	//触发外部 input，选图后交给 loadFile
	externalFile.value && externalFile.value.click();
}

function onExternalFile(event) {
	var file = event.target.files && event.target.files[0];
	if (file) photoRef.value && photoRef.value.loadFile(file);
	event.target.value = "";
}

function zoom(factor) {
	//相对当前大小缩放，1.2 放大 20%
	photoRef.value && photoRef.value.zoom(factor);
}

function applyEffect(event) {
	//调用截图特效：下拉框选中即调用，选项值可用“美肤”或“美肤效果”
	var name = event && event.target ? event.target.value : selectedEffect.value;
	photoRef.value && photoRef.value.applyEffect(name);
}

function rotate(direction) {
	photoRef.value && photoRef.value.rotate(direction);
}

function again() {
	completeData.value = null;
	photoRef.value && photoRef.value.again();
}

function showTip(event) {
	//选择哪种提示类型就呼起哪种，选完自动回到“呼起提示”
	var type = event && event.target ? event.target.value : "";
	if (!type) return;
	photoRef.value && photoRef.value.showTip("这是一条自定义顶部提示，3 秒后自动收起。", {
		type: type,
		duration: 3000
	});
	if (event && event.target) event.target.value = "";
}

function hideTip() {
	photoRef.value && photoRef.value.hideTip();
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
	width: 98%;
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

.sp-demo-head p.sp-demo-meta {
	margin-bottom: 4px;
	color: #2563eb;
	font-size: 12px;
}

.sp-demo-head-actions {
	display: flex;
	flex: none;
	align-items: center;
	gap: 10px;
}

.sp-demo-link {
	padding: 4px 10px;
	border: 1px solid #d1d5db;
	border-radius: 8px;
	color: #2563eb;
	font-size: 12px;
	text-decoration: none;
	transition: border-color 0.2s, background-color 0.2s;
}

.sp-demo-link:hover {
	border-color: #3b82f6;
	background: #eff6ff;
}

.sp-demo-badge {
	flex: none;
	padding: 4px 10px;
	border-radius: 999px;
	background: #ecfdf5;
	color: #047857;
	font-size: 12px;
}

.sp-demo-stage {
	display: flex;
	justify-content: center;
}

/*挂载容器作为 flex 子项时允许收缩到可用宽度，插件据此做移动端自适应*/
.sp-demo-stage > * {
	min-width: 0;
	max-width: 100%;
}

.sp-demo-card {
	padding: 16px;
	border: 1px solid #e5e7eb;
	border-radius: 12px;
	background: #fff;
	box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);
}

.sp-demo-panel {
	margin-bottom: 14px;
	padding: 12px;
	border: 1px solid #e5eaf1;
	border-radius: 12px;
	background: #f8fafc;
}

.sp-demo-panel-head {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 10px;
}

.sp-demo-panel-head strong {
	color: #374151;
	font-size: 13px;
}

.sp-demo-panel-head span {
	color: #8a95a5;
	font-size: 12px;
}

.sp-demo-panel-head span.sp-demo-status {
	color: #047857;
}

.sp-demo-toolbar {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 10px;
	font-size: 13px;
	color: #6b7280;
}

.sp-demo-group {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	padding: 10px 12px;
	border: 1px solid #e5eaf1;
	border-radius: 10px;
	background: #fff;
}

.sp-demo-group-label {
	flex: 0 0 100%;
	color: #94a3b8;
	font-size: 12px;
	letter-spacing: .5px;
}

@media (max-width: 760px) {
	.sp-demo-panel-head {
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
	}

	.sp-demo-toolbar {
		grid-template-columns: 1fr;
	}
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

.sp-demo-toolbar select {
	padding: 6px 10px;
	border: 1px solid #d1d5db;
	border-radius: 8px;
	background: #fff;
	color: #374151;
	font-size: 13px;
	cursor: pointer;
}

.sp-demo-toolbar select:hover {
	border-color: #3b82f6;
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

.author {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 12px 14px;
	margin-top: 18px;
	padding: 14px 16px;
	border: 1px solid #e5e7eb;
	border-radius: 14px;
	background:
		radial-gradient(circle at 0% 0%, rgba(59, 130, 246, .1), transparent 42%),
		linear-gradient(135deg, #f8fafc, #eef2f7);
	box-shadow: inset 0 1px 0 rgba(255, 255, 255, .8);
}

.author-avatar {
	flex: none;
	width: 56px;
	height: 56px;
	box-sizing: border-box;
	object-fit: cover;
	border: 2px solid #fff;
	border-radius: 50%;
	background: #fff;
	box-shadow: 0 6px 16px rgba(15, 23, 42, .18);
}

.author-info {
	min-width: 0;
}

.author-info h3 {
	margin: 0 0 4px;
	color: #1f2937;
	font-size: 14px;
	font-weight: 600;
}

.author-info p {
	margin: 0;
	color: #6b7280;
	font-size: 12px;
}

.author-name {
	color: #4b5563;
}

.author-meta {
	display: flex;
	flex: none;
	flex-direction: column;
	gap: 4px;
	margin-left: auto;
	text-align: right;
}

.author-meta p {
	margin: 0;
}

.author-contact {
	color: #4b5563;
	font-size: 12px;
}

.author-copyright {
	color: #9ca3af;
	font-size: 11px;
}

@media (max-width: 760px) {

	html,
	body {
		overflow-x: hidden;
	}

	.sp-demo {
		padding: 14px 4px;
	}

	.sp-demo-head {
		flex-wrap: wrap;
		align-items: flex-start;
	}

	.sp-demo-card {
		padding: 6px;
	}

	.author {
		gap: 12px;
		margin-top: 14px;
		padding: 12px;
	}

	.author-avatar {
		width: 48px;
		height: 48px;
	}
}
</style>
