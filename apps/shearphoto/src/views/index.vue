<template>
	<div class="shearphoto-demo">
		<header class="shearphoto-demo-head">
			<div class="shearphoto-demo-head-main">
				<img class="shearphoto-demo-head-avatar" src="@img/avatar.png" alt="ShearPhoto 作者头像" width="56" height="56" />
				<div>
					<h1>ShearPhoto 3.0 正式版 · Vue 3 示例</h1>
					<p class="shearphoto-demo-meta">作者：明哥（大头仔） · 联系QQ：399195513 · 版权所有 © 2026 ShearPhoto</p>
					<p>本页为 Vite / Vue CLI 单文件组件示例：从 npm 包 <code>shearphoto</code> 引入 <code>&lt;ShearPhoto&gt;</code> 组件，样式由入口导入 <code>shearphoto/shearphoto.css</code>；组件参数、事件与方法见官方开发手册，其它示例见下方导航。</p>
				</div>
			</div>
			<div class="shearphoto-demo-head-actions">
				<a class="shearphoto-demo-link" href="官方开发手册.html" target="_blank" rel="noopener noreferrer"
					title="在新窗口打开官方开发手册">
					<span class="shearphoto-demo-link-icon" aria-hidden="true">
						<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
							stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
							<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
							<path d="M8 7h8M8 10.5h6" />
						</svg>
					</span>
					<span class="shearphoto-demo-link-text">
						<strong>官方开发手册</strong>
						<small>参数 · 回调 · 移动端</small>
					</span>
					<svg class="shearphoto-demo-link-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none"
						stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
						aria-hidden="true">
						<path d="M7 17 17 7M8 7h9v9" />
					</svg>
				</a>
				<span v-if="ready" class="shearphoto-demo-badge">组件已就绪</span>
			</div>
			<p class="shearphoto-demo-switch">
				<a class="shearphoto-demo-chip shearphoto-demo-chip-native" href="index.html">原生引入示例</a>
				<a class="shearphoto-demo-chip shearphoto-demo-chip-module" href="index-module.html">ESM 模块示例</a>
				<a class="shearphoto-demo-chip shearphoto-demo-chip-vue" href="index-vue.html">Vue 3 示例</a>
			</p>
		</header>

		<div class="shearphoto-demo-card shearphoto-demo-card-instance1">
			<div class="shearphoto-demo-split">
				<aside class="shearphoto-demo-panel shearphoto-demo-panel-side">
					<div class="shearphoto-demo-panel-head">
						<strong>实例一外部接口调用示例</strong>
						<span>按钮直接调用组件实例方法，效果与插件内置工具条一致</span>
						<span class="shearphoto-demo-local-note">实例一：本地保存演示，截图不上传服务器</span>
					</div>
					<div class="shearphoto-demo-env">
						<span class="shearphoto-demo-env-main">
							<span class="shearphoto-demo-env-icon" aria-hidden="true">
								<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
							</span>
							<span class="shearphoto-demo-env-label">内置后端环境</span>
						</span>
						<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[options.uploadUrl].status">{{ backendEnvs[options.uploadUrl].text }}</span>
					</div>
					<div class="shearphoto-demo-toolbar shearphoto-demo-toolbar-side">
						<div class="shearphoto-demo-row shearphoto-demo-row-top">
							<div class="shearphoto-demo-group">
								<span class="shearphoto-demo-group-label">图片</span>
								<button type="button" @click="load">导入图片</button>
								<button type="button" @click="importAlbum">导入相册</button>
								<button type="button" @click="chooseExternalFile">外部选图</button>
								<button type="button" @click="again">重新选择</button>
								<input ref="externalFile" type="file" accept="image/*,.heic,.heif,.hif,.avif,.jxl,.apng,.bmp"
									class="shearphoto-demo-file-input" hidden style="display:none" @change="onExternalFile" />
							</div>
							<div class="shearphoto-demo-group">
								<span class="shearphoto-demo-group-label">编辑</span>
								<button type="button" @click="zoom(1.2)">放大</button>
								<button type="button" @click="zoom(1 / 1.2)">缩小</button>
								<select v-model="selectedEffect" class="shearphoto-demo-effect-select" data-role="effect" title="选择后立即调用特效"
									@change="applyEffect">
									<option value="" selected disabled>调用特效</option>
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
						</div>
						<div class="shearphoto-demo-row shearphoto-demo-row-bottom">
							<div class="shearphoto-demo-group shearphoto-demo-group-single">
								<span class="shearphoto-demo-group-label">输出</span>
								<button type="button" @click="save">保存截图</button>
							</div>
							<div class="shearphoto-demo-group">
								<span class="shearphoto-demo-group-label">语言</span>
								<select class="shearphoto-demo-lang-select" data-role="lang" title="调用外部接口动态切换语言" @change="changeLang">
									<option value="zh" selected>简体中文</option>
									<option value="zh-TW">繁体中文</option>
									<option value="en">English</option>
									<option value="ja">日本語</option>
									<option value="ko">한국어</option>
									<option value="ru">Русский</option>
									<option value="de">Deutsch</option>
								</select>
							</div>
							<div class="shearphoto-demo-group shearphoto-demo-group-single">
								<span class="shearphoto-demo-group-label">提示</span>
								<select class="shearphoto-demo-tip-type" data-role="tip-type" title="选择提示类型并呼起" @change="showTip">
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
				</aside>
				<div class="shearphoto-demo-stage shearphoto-demo-stage-main">
					<!-- container 由组件自动注入，不要写在 options 里 -->
					<ShearPhoto ref="photoRef" :options="options" @ready="demoReady" />
				</div>
			</div>
		</div>

		<div class="shearphoto-demo-card">
			<div class="shearphoto-demo-panel">
				<div class="shearphoto-demo-panel-head">
					<strong>实例 2（自由方形截框）</strong>
					<span>roundCrop: false、previewRound: false，截框与预览都是自由方形，截框初始宽高为截图区的 25%，其余参数与实例 1 一致</span>
				</div>
				<div class="shearphoto-demo-env">
					<span class="shearphoto-demo-env-main">
						<span class="shearphoto-demo-env-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
						</span>
						<span class="shearphoto-demo-env-label">内置后端环境</span>
					</span>
					<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[squareOptions.uploadUrl].status">{{ backendEnvs[squareOptions.uploadUrl].text }}</span>
				</div>
			</div>
			<div class="shearphoto-demo-stage">
				<!-- container 由组件自动注入，不要写在 options 里 -->
				<ShearPhoto :options="squareOptions" @ready="demoReady" />
			</div>
		</div>

		<div class="shearphoto-demo-card">
			<div class="shearphoto-demo-panel">
				<div class="shearphoto-demo-panel-head">
					<strong>实例 3（3:4 长方形截框 · 关闭特效）</strong>
					<span>proportional: [0.75, …] 与 preview: [["9%", "12%"]] 都是 3:4 长方形，HTML5Effects: false 移除截图特效栏，其余参数与实例 1 一致</span>
				</div>
				<div class="shearphoto-demo-env">
					<span class="shearphoto-demo-env-main">
						<span class="shearphoto-demo-env-icon" aria-hidden="true">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7h.01M7 17h.01" /></svg>
						</span>
						<span class="shearphoto-demo-env-label">内置后端环境</span>
					</span>
					<span class="shearphoto-demo-env-chip" :class="'is-' + backendEnvs[noEffectsOptions.uploadUrl].status">{{ backendEnvs[noEffectsOptions.uploadUrl].text }}</span>
				</div>
			</div>
			<div class="shearphoto-demo-stage">
				<!-- container 由组件自动注入，不要写在 options 里 -->
				<ShearPhoto :options="noEffectsOptions" @ready="demoReady" />
			</div>
		</div>

		<div class="author">
			<img class="author-avatar" src="@img/avatar.png" alt="ShearPhoto 作者肖像" width="56" height="56" loading="lazy" decoding="async" />
			<div class="author-info">
				<h3>ShearPhoto 作者</h3>
				<p class="author-name">明哥（大头仔）</p>
			</div>
			<div class="author-meta">
				<p class="author-contact">联系QQ：399195513</p>
				<p class="author-copyright">版权所有 © 2026 ShearPhoto</p>
			</div>
		</div>
	</div>
</template>

<script setup>
/*
 * ShearPhoto 3.0 Vue 3 单文件组件示例（Vite / Vue CLI）
 * 1. 安装：npm install shearphoto
 * 2. 入口导入样式：import "shearphoto/shearphoto.css"
 * 3. 组件按需引入：import { ShearPhoto } from "shearphoto"
 * 参数、回调与方法说明请参考根目录下：官方开发手册.html
 * 作者：明哥（大头仔） · 联系QQ：399195513
 * 版权所有 © 2026 ShearPhoto
 * options 只在组件挂载时读取一次，挂载后修改不会自动重建
 */
import { ref } from "vue";
import { ShearPhoto } from "shearphoto";

/* 示例相册：src 是列表缩略图，url 是点击后载入的原图；按 Vite base 拼接，生产换成自己的服务器地址 */
const albumBase = import.meta.env.BASE_URL + "image/shearphoto-photo/";
const demoAlbum = [
	{ src: albumBase + "thumb/1.jpg", url: albumBase + "1.jpg" },
	{ src: albumBase + "thumb/2.jpg", url: albumBase + "2.jpg" },
	{ src: albumBase + "thumb/3.jpg", url: albumBase + "3.jpg" },
	{ src: albumBase + "thumb/4.jpg", url: albumBase + "4.jpg" },
	{ src: albumBase + "thumb/5.jpg", url: albumBase + "5.gif" },
	{ src: albumBase + "thumb/6.jpg", url: albumBase + "6.jpg" },
	{ src: albumBase + "thumb/7.jpg", url: albumBase + "7.jpg" },
	{ src: albumBase + "thumb/8.jpg", url: albumBase + "8.jpg" }
];

const photoRef = ref(null);
const externalFile = ref(null);
const selectedEffect = ref("");
const ready = ref(false);

/* 三个实例共用参数（完整参数见 官方开发手册.html） */
const baseOptions = {
	injectCss: false,                            // 是否首次 init 注入内置样式：入口已导入 shearphoto/shearphoto.css，关闭二次注入避免规则重复
	lang: "zh",                                  // 界面语言：zh 简体中文 / zh-TW 繁体 / en / ja / ko / ru / de
	localSave: false,                            // 是否脱离后端本地保存：false 走上传接口，true 只生成本地 Blob 结果
	uploadUrl: "/api/shearphoto",                // 截图上传接口地址；localSave: true 时不请求后端
	extraParams: { userId: 1, token: "demo-token" }, // 追加提交给后端的自定义参数，原样放入 postData
	scopeWidth: 500,                             // 编辑区宽度：数字为像素，字符串百分比按挂载容器可用宽度计算，"auto" 等价 100%
	scopeHeight: 500,                            // 编辑区高度：百分比取当前截框实际宽度百分比；sh/sw 都数字按 sh/sw 比例；sh 数字而 sw 百分比/auto 时直接取 sh 像素且不限制
	proportional: [1, "35%", "35%"],             // [截框宽高比, 截框初始宽, 截框初始高]；宽高可写编辑区宽度的百分比，0 表示自由比例
	outputSizes: [250, 100, 50],                 // 输出尺寸上限（必填）；数组长度就是生成并上传的截图张数
	preview: ["12%"],                            // 预览框尺寸：数字为固定像素，百分比按挂载容器可用宽度计算，也可写 [宽, 高]
	previewRound: true,                          // 预览框是否圆形显示（比例 1:1 为正圆，其它比例显示为椭圆）
	roundCrop: true,                             // 截框是否圆形显示（只影响编辑界面，不影响输出尺寸）
	loadTip: false,                              // 外部接口操作时是否显示顶部 tip 提示（默认 false）
	HTML5Effects: true,                          // 是否显示截图左侧特效栏；false 时仍可通过外部 API 调用特效
	HTML5ZIP: [1200, 1],                         // 载入前压缩 [最长边上限px, JPEG质量0-1]；仅影响编辑预览，false 关闭
	translate3d: true,                           // 是否使用 translate3d 移动大图（GPU 加速）
	beforeSubmit: function (postData) { return true; }, // 提交前钩子：可直接修改 postData；返回 false 取消提交
	complete: function (result) { console.log("截图完成", result); } // 截图完成回调；参数 result 为后端返回数据或本地 Blob 结果
};

// 实例 1：圆形 1:1 截框（左侧外部接口按钮操作的就是这个实例）
// container 由组件自动注入，不要写在 options 里
const options = Object.assign({}, baseOptions, {
	localSave: true                              // 是否脱离后端本地保存：false 走上传接口，true 只生成本地 Blob 结果
	// ready 由 @ready 事件接收，参数为当前插件实例；complete 等其它参数见 baseOptions
});

// 实例 2：自由方形截框，截框初始宽高为编辑区的 25%
const squareOptions = Object.assign({}, baseOptions, {
	proportional: [0, "25%", "25%"],             // [截框宽高比, 截框初始宽, 截框初始高]；宽高可写编辑区宽度的百分比，0 表示自由比例
	preview: "12%",                              // 预览框尺寸：数字为固定像素，百分比按挂载容器可用宽度计算，也可写 [宽, 高]
	mobilePreview: "12%",                        // 移动端专用预览尺寸：规则同 preview；默认 false 关闭，写 "auto" 跟随 global preview
	roundCrop: false,                            // 截框是否圆形显示（只影响编辑界面，不影响输出尺寸）
	previewRound: false                          // 预览框是否圆形显示（比例 1:1 为正圆，其它比例显示为椭圆）
});

// 实例 3：3:4 长方形截框，关闭截图特效栏
const noEffectsOptions = Object.assign({}, baseOptions, {
	proportional: [0.75, "35%"],                 // [截框宽高比, 截框初始宽, 截框初始高]；宽高可写编辑区宽度的百分比，0 表示自由比例
	preview: [["9%", "12%"]],                    // 预览框尺寸：数字为固定像素，百分比按挂载容器可用宽度计算，也可写 [宽, 高]
	roundCrop: false,                            // 截框是否圆形显示（只影响编辑界面，不影响输出尺寸）
	previewRound: false,                         // 预览框是否圆形显示（比例 1:1 为正圆，其它比例显示为椭圆）
	HTML5Effects: false                          // 是否显示截图左侧特效栏；false 时仍可通过外部 API 调用特效
});

/* 内置后端环境：GET 各实例的 uploadUrl 探测一次，后端返回 { backend, name }；探测不到显示“未检测到” */
const backendEnvs = ref({});
function detectBackend(url) {
	if (backendEnvs.value[url]) return;
	backendEnvs.value[url] = { status: "loading", text: "检测中…" };
	fetch(url, { cache: "no-store" })
		.then(function (response) { return response.ok ? response.json() : null; })
		.then(function (data) {
			const name = data && typeof data.name === "string" ? data.name.trim() : "";
			backendEnvs.value[url] = name ? { status: "ok", text: name } : { status: "none", text: "未检测到" };
		})
		.catch(function () {
			backendEnvs.value[url] = { status: "none", text: "未检测到" };
		});
}
[options, squareOptions, noEffectsOptions].forEach(function (item) { detectBackend(item.uploadUrl); });

/* 实例就绪：导入示例相册并显示徽章（demo 演示用） */
function demoReady(instance) {
	instance.ImportAlbum(demoAlbum, { mode: "append" });
	ready.value = true;
}

function save() {
	//extraParams 要显式传入，和插件内置“保存截图”保持一致；第二个参数可临时覆盖发送地址
	photoRef.value && photoRef.value.save(options.extraParams);
}

function load() {
	//载入指定图片：演示按需加载原图，取清单里第 3 张
	photoRef.value && photoRef.value.load(demoAlbum[2].url);
}

function importAlbum() {
	//追加相册：把清单前 3 张追加到现有列表；改传 { mode: "replace" } 可覆盖现有相册
	photoRef.value && photoRef.value.importAlbum(demoAlbum.slice(0, 3), { mode: "append" });
}

function chooseExternalFile() {
	//触发外部 input，选图后交给 loadFile
	externalFile.value && externalFile.value.click();
}

function onExternalFile(event) {
	const file = event.target.files && event.target.files[0];
	if (file) photoRef.value && photoRef.value.loadFile(file);
	event.target.value = "";
}

function zoom(factor) {
	//相对当前大小缩放，1.2 放大 20%
	photoRef.value && photoRef.value.zoom(factor);
}

function applyEffect(event) {
	//调用截图特效：下拉框选中即调用，选项值可用“美肤”或“美肤效果”
	const name = event && event.target ? event.target.value : selectedEffect.value;
	photoRef.value && photoRef.value.applyEffect(name);
}

function rotate(direction) {
	photoRef.value && photoRef.value.rotate(direction);
}

function again() {
	photoRef.value && photoRef.value.again();
}

function showTip(event) {
	//选择哪种提示类型就呼起哪种，选完自动回到“呼起提示”
	const type = event && event.target ? event.target.value : "";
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

function changeLang(event) {
	//动态切换语言：只切换实例一，语言包由核心按需加载；实例 2、3 保持中文
	const code = event && event.target ? event.target.value : "zh";
	photoRef.value && photoRef.value.setLang(code).then(function () {
		//设置成功，实例一已切换语言
	}, function (error) {
		console.warn("语言包加载失败：" + code, error);
	});
}

function setSquare() {
	photoRef.value && photoRef.value.setProportional(1);
}

function setPortrait() {
	photoRef.value && photoRef.value.setProportional(3 / 4);
}
</script>

<style scoped>:global(body){margin:0;background:#f3f5f9}.shearphoto-demo{box-sizing:border-box;color:#1f2937;width:98%;margin:0 auto;padding:24px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}.shearphoto-demo-head{justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px;display:flex}.shearphoto-demo-head h1{margin:0 0 6px;font-size:20px}.shearphoto-demo-head p{color:#6b7280;margin:0;font-size:13px}.shearphoto-demo-head p.shearphoto-demo-meta{color:#2563eb;margin-bottom:4px;font-size:12px}.shearphoto-demo-head-actions{flex:none;align-items:center;gap:10px;display:flex}.shearphoto-demo-link{box-sizing:border-box;color:#fff;background:linear-gradient(135deg,#4fc3f7,#2563eb);border:1px solid #ffffffb3;border-radius:999px;flex:none;align-items:center;gap:10px;padding:9px 16px 9px 11px;text-decoration:none;transition:transform .2s,box-shadow .2s,filter .2s;display:inline-flex;position:relative;box-shadow:0 10px 24px #2563eb59,inset 0 1px #ffffff4d}.shearphoto-demo-link:hover{filter:brightness(1.05);transform:translateY(-2px);box-shadow:0 14px 30px #2563eb73,inset 0 1px #ffffff57}.shearphoto-demo-link:focus-visible{outline-offset:3px;outline:3px solid #1677ff59}.shearphoto-demo-link-icon{background:#ffffff2e;border-radius:50%;flex:none;justify-content:center;align-items:center;width:32px;height:32px;display:flex}.shearphoto-demo-link-text{flex-direction:column;line-height:1.25;display:flex}.shearphoto-demo-link-text strong{letter-spacing:.3px;font-size:14px;font-weight:700}.shearphoto-demo-link-text small{color:#ffffffd9;letter-spacing:.3px;margin-top:2px;font-size:11px}.shearphoto-demo-link-arrow{opacity:.9;flex:none;transition:transform .2s}.shearphoto-demo-link:hover .shearphoto-demo-link-arrow{transform:translate(2px,-2px)}.shearphoto-demo-badge{color:#047857;background:#ecfdf5;border-radius:999px;flex:none;padding:4px 10px;font-size:12px}.shearphoto-demo-stage{justify-content:center;display:flex}.shearphoto-demo-stage>*{min-width:0;max-width:100%}.shearphoto-demo-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;box-shadow:0 8px 28px #0f172a0f}.shearphoto-demo-panel{background:#f8fafc;border:1px solid #e5eaf1;border-radius:12px;margin-bottom:14px;padding:12px}.shearphoto-demo-panel-head{justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:10px;display:flex}.shearphoto-demo-panel-head strong{color:#374151;font-size:13px}.shearphoto-demo-panel-head span{color:#8a95a5;font-size:12px}.shearphoto-demo-panel-head span.shearphoto-demo-status{color:#047857}.shearphoto-demo-toolbar{color:#6b7280;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;font-size:13px;display:grid}.shearphoto-demo-group{background:#fff;border:1px solid #e5eaf1;border-radius:10px;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;display:flex}.shearphoto-demo-group-label{color:#94a3b8;letter-spacing:.5px;flex:0 0 100%;font-size:12px}@media(max-width:760px){.shearphoto-demo-panel-head{flex-direction:column;align-items:flex-start;gap:2px}.shearphoto-demo-toolbar{grid-template-columns:1fr}}.shearphoto-demo-toolbar button{color:#374151;cursor:pointer;background:#fff;border:1px solid #d1d5db;border-radius:8px;padding:6px 12px;transition:border-color .2s,color .2s}.shearphoto-demo-toolbar button:hover{color:#2563eb;border-color:#3b82f6}.shearphoto-demo-toolbar select{color:#374151;cursor:pointer;background:#fff;border:1px solid #d1d5db;border-radius:8px;padding:6px 10px;font-size:13px}.shearphoto-demo-toolbar select:hover{border-color:#3b82f6}.shearphoto-demo-json{color:#e2e8f0;background:#0f172a;border-radius:10px;margin-top:16px;padding:14px;font-size:12px;line-height:1.6;overflow:auto}.author{background:radial-gradient(circle at 0 0,#3b82f61a,#0000 42%),linear-gradient(135deg,#f8fafc,#eef2f7);border:1px solid #e5e7eb;border-radius:14px;flex-wrap:wrap;align-items:center;gap:12px 14px;margin-top:18px;padding:14px 16px;display:flex;box-shadow:inset 0 1px #fffc}.author-avatar{box-sizing:border-box;object-fit:cover;background:#fff;border:2px solid #fff;border-radius:50%;flex:none;width:56px;height:56px;box-shadow:0 6px 16px #0f172a2e}.author-info{min-width:0}.author-info h3{color:#1f2937;margin:0 0 4px;font-size:14px;font-weight:600}.author-info p{color:#6b7280;margin:0;font-size:12px}.author-name{color:#4b5563}.author-meta{text-align:right;flex-direction:column;flex:none;gap:4px;margin-left:auto;display:flex}.author-meta p{margin:0}.author-contact{color:#4b5563;font-size:12px}.author-copyright{color:#9ca3af;font-size:11px}@media(max-width:760px){:global(html),:global(body){overflow-x:hidden}.shearphoto-demo{padding:14px 4px}.shearphoto-demo-head{flex-wrap:wrap;align-items:flex-start}.shearphoto-demo-card{padding:6px}.author{gap:12px;margin-top:14px;padding:12px}.author-avatar{width:48px;height:48px}}.shearphoto-demo-card+.shearphoto-demo-card{margin-top:16px}.shearphoto-demo-head{color:#fff;padding:22px 26px;border-radius:16px;overflow:hidden;position:relative;background:linear-gradient(135deg,#0e9bd1,#0c88b8 55%,#0a7099);box-shadow:0 16px 34px #0e9bd140}.shearphoto-demo-head:before,.shearphoto-demo-head:after{content:"";position:absolute;border-radius:50%;background:#ffffff1f;pointer-events:none}.shearphoto-demo-head:before{width:220px;height:220px;top:-96px;right:16%}.shearphoto-demo-head:after{width:150px;height:150px;bottom:-74px;right:3%}.shearphoto-demo-head>div{position:relative;z-index:1}.shearphoto-demo-head-main{min-width:0;align-items:center;gap:14px;display:flex}.shearphoto-demo-head-avatar{box-sizing:border-box;object-fit:cover;border-radius:50%;flex:none;width:56px;height:56px;background:#fff;border:2px solid #ffffffd9;box-shadow:0 8px 20px #075f8540}.shearphoto-demo-head h1{color:#fff;font-size:22px;letter-spacing:.4px;text-shadow:0 1px 2px #075f8533}.shearphoto-demo-head p{color:#ffffffe6}.shearphoto-demo-head p.shearphoto-demo-meta{color:#ffffffbf}.shearphoto-demo-link{color:#0e9bd1;background:#fff;border-color:#ffffffd9;box-shadow:0 10px 22px #075f8542}.shearphoto-demo-link:hover{color:#0b86b8;filter:none;transform:translateY(-2px);box-shadow:0 14px 28px #075f8559}.shearphoto-demo-link:focus-visible{outline-color:#ffffffa6}.shearphoto-demo-link-icon{background:#0e9bd11f}.shearphoto-demo-link-text small{color:#0e9bd1;opacity:.78}.shearphoto-demo-badge{color:#0e9bd1;background:#fff;box-shadow:0 6px 14px #075f8524}@media(max-width:760px){.shearphoto-demo-head{padding:16px 18px;border-radius:12px}.shearphoto-demo-head h1{font-size:19px}.shearphoto-demo-head:before{width:160px;height:160px;top:-80px;right:-30px}.shearphoto-demo-head:after{width:110px;height:110px;bottom:-60px;right:-10px}.shearphoto-demo-head-main{gap:10px}.shearphoto-demo-head-avatar{width:46px;height:46px}}.shearphoto-demo-head{margin:-22px 0 16px;border-radius:16px}@media(max-width:760px){.shearphoto-demo-head{margin:-12px 0 16px;border-radius:12px}}.shearphoto-demo-card-instance1{padding:16px}.shearphoto-demo-split{display:flex;align-items:stretch;justify-content:center;gap:clamp(24px,2.5vw,48px)}.shearphoto-demo-panel-side{display:flex;flex-direction:column;order:2;flex:0 1 600px;width:600px;min-width:328px;max-width:600px;box-sizing:border-box;margin-bottom:0;padding:8px 16px;background:linear-gradient(180deg,#fbfdff,#f7f9fc);border:1px solid #e5eaf1;border-radius:12px;box-shadow:inset 0 1px #fff;container-type:inline-size;container-name:shearphoto-demo-side}.shearphoto-demo-panel-side .shearphoto-demo-panel-head{flex-direction:column;align-items:flex-start;gap:2px;margin-bottom:6px;padding:0 2px}.shearphoto-demo-panel-side .shearphoto-demo-panel-head strong{color:#1f2937;font-size:14px;letter-spacing:.2px}.shearphoto-demo-panel-side .shearphoto-demo-panel-head span{line-height:1.3;color:#8a95a5;font-size:12px}.shearphoto-demo-panel-side .shearphoto-demo-panel-head .shearphoto-demo-local-note{display:inline-flex;align-items:center;gap:7px;align-self:flex-start;margin-top:2px;padding:3px 10px;border:1px solid #bfe7f7;border-radius:999px;background:linear-gradient(135deg,#f2fbff,#e7f6fd);color:#0b7fa8;font-size:12px;font-weight:600;line-height:1.3}.shearphoto-demo-panel-side .shearphoto-demo-panel-head .shearphoto-demo-local-note:before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:#0e9bd1;box-shadow:0 0 0 3px #0e9bd126}.shearphoto-demo-toolbar-side{display:flex;flex-direction:column;flex:1;justify-content:space-between;gap:8px}.shearphoto-demo-row{display:flex;align-items:stretch;gap:12px}.shearphoto-demo-toolbar-side .shearphoto-demo-group{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;align-content:center;box-sizing:border-box;gap:8px;margin:0;padding:10px 14px;background:#fff;border:1px solid #e8eef6;border-radius:10px;box-shadow:0 2px 6px #0f172a08}.shearphoto-demo-row-top .shearphoto-demo-group:first-child{flex:0 0 220px;grid-template-columns:1fr}.shearphoto-demo-row-top .shearphoto-demo-group:last-child{flex:1}.shearphoto-demo-row-bottom .shearphoto-demo-group{flex:1 1 0;min-width:0}.shearphoto-demo-toolbar-side .shearphoto-demo-group-label{grid-column:1/-1;flex:none;margin:0;color:#8b98ab;font-size:12px;font-weight:600;letter-spacing:.6px;line-height:1.3}.shearphoto-demo-toolbar-side .shearphoto-demo-group-label:before{content:"";display:inline-block;width:6px;height:6px;margin-right:6px;border-radius:50%;background:#3b82f6;vertical-align:1px}.shearphoto-demo-toolbar-side .shearphoto-demo-group button,.shearphoto-demo-toolbar-side .shearphoto-demo-group select{box-sizing:border-box;width:100%;min-width:0;height:46px;padding:0 10px;color:#fff;font-size:15px;font-weight:500;white-space:nowrap;background:#0e9bd1;border:1px solid #0E9BD1;border-radius:10px;box-shadow:0 4px 10px #0e9bd12e;transition:background-color .2s,border-color .2s,box-shadow .2s}.shearphoto-demo-toolbar-side .shearphoto-demo-group select{grid-column:1/-1;appearance:none;-webkit-appearance:none;padding:0 30px 0 12px;background:#0e9bd1 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23ffffff' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center/12px 12px;cursor:pointer}.shearphoto-demo-toolbar-side .shearphoto-demo-group select option{color:#1f2937;background:#fff;font-weight:400}.shearphoto-demo-toolbar-side .shearphoto-demo-group button:hover,.shearphoto-demo-toolbar-side .shearphoto-demo-group select:hover{background-color:#0c88b8;border-color:#0c88b8;box-shadow:0 6px 14px #0e9bd140}.shearphoto-demo-toolbar-side .shearphoto-demo-group button:active{background-color:#0a7099;border-color:#0a7099}.shearphoto-demo-toolbar-side .shearphoto-demo-group-single button{grid-column:1/-1}.shearphoto-demo-stage-main{order:1;flex:0 0 auto;min-width:0;align-items:flex-start;justify-content:flex-start;padding:0}@media(min-width:1000px)and (max-width:1120px){.shearphoto-demo-panel-side{padding:12px}.shearphoto-demo-row{gap:10px}.shearphoto-demo-toolbar-side .shearphoto-demo-group{padding:12px 10px;gap:7px}.shearphoto-demo-row-top .shearphoto-demo-group:first-child{flex:0 0 140px}.shearphoto-demo-toolbar-side .shearphoto-demo-group button,.shearphoto-demo-toolbar-side .shearphoto-demo-group select{padding:0 8px;font-size:14px}.shearphoto-demo-toolbar-side .shearphoto-demo-group select{padding:0 18px 0 5px;background-position:right 4px center}}@media(max-width:999px){.shearphoto-demo-panel-side{padding:12px 10px}.shearphoto-demo-row{gap:8px}.shearphoto-demo-toolbar-side .shearphoto-demo-group{padding:14px 8px;gap:6px}.shearphoto-demo-row-top .shearphoto-demo-group:first-child{flex:0 0 112px}.shearphoto-demo-toolbar-side .shearphoto-demo-group button,.shearphoto-demo-toolbar-side .shearphoto-demo-group select{height:44px;padding:0 5px;font-size:13px}.shearphoto-demo-toolbar-side .shearphoto-demo-group select{padding:0 16px 0 4px;background-position:right 3px center;background-size:10px 10px}}@container shearphoto-demo-side (max-width: 400px){.shearphoto-demo-row{gap:8px}.shearphoto-demo-toolbar-side .shearphoto-demo-group{padding:14px 8px;gap:6px}.shearphoto-demo-row-top .shearphoto-demo-group:first-child{flex:0 0 112px}.shearphoto-demo-toolbar-side .shearphoto-demo-group button,.shearphoto-demo-toolbar-side .shearphoto-demo-group select{height:44px;padding:0 5px;font-size:13px}.shearphoto-demo-toolbar-side .shearphoto-demo-group select{padding:0 16px 0 4px;background-position:right 3px center;background-size:10px 10px}}@media(min-width:956px)and (max-width:1250px){.shearphoto-demo-split{justify-content:flex-start;overflow-x:auto;overflow-y:hidden;padding-bottom:2px}}@media(max-width:955px){.shearphoto-demo-split{justify-content:flex-start;overflow-x:auto;overflow-y:hidden;padding-bottom:2px}.shearphoto-demo-panel-side{flex:0 0 328px;width:328px;min-width:328px;max-width:none}}@media(max-width:760px){.shearphoto-demo-stage-main{flex:0 0 100%;width:100%;min-width:0}}@media(max-width:560px){.shearphoto-demo-card-instance1{padding:8px}}.shearphoto-demo-head{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"main actions" "nav nav";align-items:center;gap:14px 20px}.shearphoto-demo-head-main{grid-area:main;display:flex;align-items:center;gap:14px;min-width:0}.shearphoto-demo-head-main>div{flex:1 1 auto;min-width:0}.shearphoto-demo-head-actions{grid-area:actions;justify-self:end;align-self:center;flex-wrap:wrap;max-width:100%}.shearphoto-demo-head h1{text-wrap:balance}.shearphoto-demo-head p{overflow-wrap:anywhere;text-wrap:pretty}.shearphoto-demo-head p code{color:#fff;background:#ffffff2e;border-radius:4px;padding:1px 5px;font-size:12px;white-space:normal;overflow-wrap:anywhere;word-break:break-word}.shearphoto-demo-head p.shearphoto-demo-switch{grid-area:nav;display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0;padding-top:12px;border-top:1px solid rgba(255,255,255,.22);min-width:0}.shearphoto-demo-head p a{color:#fff;text-decoration:underline;text-underline-offset:2px}.shearphoto-demo-head p a:hover{color:#e6f7ff}.shearphoto-demo-head p a.shearphoto-demo-chip{display:inline-flex;align-items:center;gap:7px;box-sizing:border-box;min-height:32px;padding:5px 14px;color:#fff;font-size:13px;font-weight:600;line-height:1.4;text-decoration:none;background:#ffffff29;border:1px solid rgba(255,255,255,.42);border-radius:999px;box-shadow:0 6px 14px #075f8524;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:transform .2s,box-shadow .2s,background-color .2s,border-color .2s,color .2s}.shearphoto-demo-head p a.shearphoto-demo-chip:before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.9}.shearphoto-demo-head p a.shearphoto-demo-chip:hover{color:#fff;background:#ffffff47;border-color:#ffffffc7;transform:translateY(-1px);box-shadow:0 10px 18px #075f853d}.shearphoto-demo-head p a.shearphoto-demo-chip[aria-current=page]{color:#0b86b8;background:#fff;border-color:#fff;box-shadow:0 8px 18px #075f8547}.shearphoto-demo-head p a.shearphoto-demo-chip[aria-current=page]:hover{color:#0b86b8;background:#fff;border-color:#fff}@media(max-width:880px){.shearphoto-demo-head{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "actions" "nav";align-items:start;gap:12px}.shearphoto-demo-head-main{align-items:flex-start;gap:12px}.shearphoto-demo-head-actions{justify-self:stretch;justify-content:flex-start;align-self:start}}@media(max-width:760px){.shearphoto-demo-head-main{gap:10px}.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 6px;padding-top:10px}.shearphoto-demo-head p a.shearphoto-demo-chip{min-height:30px;padding:4px 10px;font-size:12px;gap:5px}}@media(max-width:380px){.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 5px}.shearphoto-demo-head p a.shearphoto-demo-chip{padding:4px 8px}}.shearphoto-demo-env{background:#fff;border:1px solid #e5eaf1;border-radius:10px;align-items:center;gap:10px;margin:0 0 10px;padding:8px 10px 8px 8px;display:flex;box-shadow:0 1px 2px #0f172a0a}.shearphoto-demo-env:last-child{margin-bottom:0}.shearphoto-demo-env-main{align-items:center;gap:10px;min-width:0;display:flex}.shearphoto-demo-env-icon{color:#fff;background:linear-gradient(135deg,#38bdf8,#0e9bd1 55%,#2563eb);border-radius:8px;flex:none;justify-content:center;align-items:center;width:26px;height:26px;display:flex;box-shadow:0 4px 10px #0e9bd140}.shearphoto-demo-env-label{color:#475569;letter-spacing:.5px;font-size:12px;font-weight:600}.shearphoto-demo-env-chip{color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:999px;align-items:center;gap:6px;flex:none;padding:3px 11px 3px 9px;font-size:12px;font-weight:600;line-height:1.5;display:inline-flex}.shearphoto-demo-env-chip:before{content:"";background:currentColor;border-radius:50%;flex:none;width:6px;height:6px;animation:shearphoto-demo-env-pulse 1s ease-in-out infinite}.shearphoto-demo-env-chip.is-ok{color:#047857;background:linear-gradient(180deg,#f0fdf4,#dcfce7);border-color:#86efac}.shearphoto-demo-env-chip.is-ok:before{animation:none;box-shadow:0 0 0 3px #10b9812e}.shearphoto-demo-env-chip.is-none{color:#94a3b8;background:#f8fafc;border:1px dashed #cbd5e1}.shearphoto-demo-env-chip.is-none:before{animation:none;opacity:.6}@keyframes shearphoto-demo-env-pulse{50%{opacity:.25}}</style>
