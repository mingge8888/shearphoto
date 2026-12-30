<template>
	<div class="shop-shell">
		<div class="shop-page">

			<header class="shearphoto-demo-head">
				<div class="shearphoto-demo-head-main">
					<img class="shearphoto-demo-head-avatar" src="@img/avatar.png" alt="shearphoto 作者头像" width="56" height="56" decoding="async" />
					<div>
						<h1>shearphoto 3.0 正式版 · 商品放大镜演试</h1>
						<p class="shearphoto-demo-meta">作者：明哥（大头仔） · 联系QQ：399195513 · 版权所有 © 2026 shearphoto</p>
						<p>本页无构建：直接引入 <code>shearphoto_common/core/shearphoto.js</code>，演示 <code>mode: "magnifier"</code> 商品主图放大镜交互。</p>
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
					<span class="shearphoto-demo-badge" id="readyBadge" :hidden="!badgeVisible">&lt;script&gt;方式加载</span>
				</div>
				<p class="shearphoto-demo-switch">
					<a class="shearphoto-demo-chip shearphoto-demo-chip-vue" href="#/">Vue 3 示例</a>
					<a class="shearphoto-demo-chip shearphoto-demo-chip-magnifier" href="#/magnifier" aria-current="page">商品放大镜示例</a>
				</p>
			</header>

			<main class="product">
				<section class="gallery-card" aria-label="商品主图">
					<div class="gallery-head">
						<p class="eyebrow">01 / 商品主图</p>
						<div class="gallery-badge">商品放大镜</div>
					</div>
					<div class="canvas-wrap">
						<div class="stage-inner" id="stage-inner" ref="stageInner">
							<div class="load-error" v-if="loadError">{{ loadError }}</div>
							<template v-else>
								<div id="shearphoto-magnifier" ref="magnifierHost">
									<shearphoto v-if="options" ref="spRef" :options="options" @ready="onPluginReady" @error="onPluginError" />
								</div>
								<div class="taobao-zoom" id="zoom-popup" ref="zoomPopup" aria-hidden="true"></div>
								<button class="gallery-arrow gallery-arrow-prev" id="gallery-prev" type="button" aria-label="上一张商品图" aria-controls="stage-inner" :disabled="switching" @click="switchImage(-1)">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
								</button>
								<button class="gallery-arrow gallery-arrow-next" id="gallery-next" type="button" aria-label="下一张商品图" aria-controls="stage-inner" :disabled="switching" @click="switchImage(1)">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
								</button>
							</template>
						</div>
					</div>
					<div class="gallery-foot">
						<p class="gallery-tip">鼠标移入主图查看局部细节，白色镜框跟随并弹出右侧放大预览</p>
						<div class="detail-chips">
							<span>哥本帅哥</span>
							<span>靠脸吃饭</span>
							<span>专啃软饭</span>
						</div>
					</div>
				</section>

				<aside class="info-column">
					<section class="product-card">
						<p class="eyebrow">shearphoto商品放大镜.演试</p>
						<h1><em>出售帅哥</em></h1>
						<div class="rating-row">
							<div class="stars" aria-label="4.9 分">★★★★★</div>
							<div>4.9</div>
							<div class="dot">·</div>
							<div>128 条细节评价</div>
						</div>
						<div class="price-row">
							<strong><small>¥</small>888</strong>
							<div class="save-pill">限时礼遇</div>
						</div>
						<p class="description">哥本帅哥,价格公道,童叟无欺,医生说哥肠胃不好,硬饭不能吃,只能吃软的</p>
						<div class="feature-list">
							<span>肠胃认证</span>
							<span>只吃软饭</span>
							<span>童叟无欺</span>
							<span>价格公道</span>
						</div>
						<div class="product-specs">
							<div><span>颜色</span><strong>只有颜值没有颜色</strong></div>
							<div><span>尺码</span><strong>XS 到 2XL，帅得没边界</strong></div>
							<div><span>发货</span><strong>48 小时内 · 顺丰包邮，帅哥不包邮</strong></div>
						</div>
						<p class="product-quote">耐不住对哥的爱恋，扑到哥怀里，含情脉脉，嘴唇呢喃，对哥说：但求一吻，终生无憾！ 哥不是小气的人</p>
						<div class="zoom-tip">
							<div class="zoom-tip-icon">
								<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<circle cx="11" cy="11" r="6.5"></circle>
									<path d="m16 16 4.5 4.5"></path>
									<path d="M11 8v6M8 11h6"></path>
								</svg>
							</div>
							<div>
								<strong>局部放大预览</strong>
								鼠标移入左侧主图，右侧实时显示细节放大窗
							</div>
						</div>
					</section>
				</aside>
			</main>

			<section class="product-detail" aria-label="商品详情">
				<div class="pd-head">
					<div>
						<p class="eyebrow">02 / 商品详情</p>
						<h2>关于“出售帅哥”的详细说明</h2>
						<p>哥也曾想过避身世外,与相爱的人看那细水长流。 怎奈世人却不休止的追求哥，又有几人知晓哥心中这分孤独难耐的寂寞。</p>
					</div>
					<div class="gallery-badge">正品保障 · 假一赔十</div>
				</div>
				<div class="pd-story">
					<p>十多年前，我读高中，同桌是个安静漂亮的姑娘，很是喜欢我，但也许是性启蒙过晚的原因，我对她熟视无睹，我唯一的爱好就是踢球，而她唯一的爱好就是看我踢球……</p>
					<p>我当时非常喜欢德国队，不厌其烦地向她灌输金色轰炸机如何厉害，哈斯勒如何牛逼，虽然她听不懂，但还是安安静静地看着我，眼含笑意。</p>
					<p>时光荏苒，当德国队折戟法国世界杯那个夏天，我高三已经快毕业了，临别那天，我送了一张克林斯曼的明信片给她，她满心欢喜，毕竟三年来我第一次送她东西……</p>
					<p>慢慢的，克林斯曼从球员变成了教练，我大学毕业、工作、应酬、整日在推杯换盏中虚与委蛇，不知不觉间很多人和事情都已淡忘，只有看球的时候偶尔也会想起当年同桌的她。</p>
					<p>去年春节回家，无事可做，决定去踢踢球，结果没跑几步就气喘吁吁，索性坐在场边看其他人踢。看了一会儿，视线被一个身穿德国队18号球衣的孩子吸引了，感觉这孩子盘带、传球很有章法，趁那孩子休息的时候，我主动过去和他攀谈起来。</p>
					<p class="story-dialogue">“踢得不错嘛，几岁了？”</p>
					<p class="story-dialogue">“8岁了。”</p>
					<p class="story-dialogue">“踢这么好，平时没少踢吧？”</p>
					<p class="story-dialogue">“平时没怎么踢，我爸爸不喜欢我踢球，说踢球没用。”</p>
					<p>我一愣，顿时接不上话，气氛显得有些沉闷，我换了个话题。</p>
					<p class="story-dialogue">“你喜欢德国队？”</p>
					<p class="story-dialogue">“嗯。”</p>
					<p class="story-dialogue">“那你最喜欢德国队哪个球星？”</p>
					<p class="story-dialogue">“克林斯曼。”他不假思索地回答道。</p>
					<p class="story-dialogue">“嘿，你也知道克林斯曼啊。”我顿时来了兴致。</p>
					<p>他骄傲地回答：“当然了，我妈妈有一张他的明信片，她说克林斯曼是金色轰炸机……”</p>
					<p>夕阳的余光照在我满含笑意的脸庞，就像她当年那样。有些人，有些事，一旦错过就是错过，不再擦肩，也没有回头，但是，岁月带走的是心中最美好的曾经。</p>
					<p class="story-punchline">但是我一点也不伤心，因为上面全他妈是我瞎编的。</p>
				</div>
				<div class="pd-grid">
					<div class="pd-copy">
						<p class="pd-lead">哥只是个传说，不要迷恋哥。</p>
						<div class="pd-highlights">
							<article class="pd-highlight">
								<span>01 / 外观</span>
								<h3>不要恶搞哥</h3>
								<p>这个世界创造了哥，是为了我们能够更好更多的去崇拜、尊敬、同时也给大家创造了一个美好的向往。</p>
							</article>
							<article class="pd-highlight">
								<span>02 / 体验</span>
								<h3>琐事红尘,哥早已看破</h3>
								<p>哥早已不在江湖，江湖上却流传着哥的传说,迷恋哥不是错，错在哥如此传神而又如此淡漠。</p>
							</article>
							<article class="pd-highlight">
								<span>03 / 须知</span>
								<h3>哥与寂寞有染</h3>
								<p>世上本没有哥，但迷哥的人多了，就开始出现了哥!哥从不寂寞，因为有寂寞陪着哥。</p>
							</article>
						</div>
					</div>
					<aside class="pd-spec" aria-label="商品参数">
						<h3>商品参数</h3>
						<dl class="pd-spec-list">
							<div><dt>商品名称</dt><dd>哥本帅哥（限量款）</dd></div>
							<div><dt>颜色</dt><dd>只有颜值没有颜色</dd></div>
							<div><dt>尺码</dt><dd>XS 到 2XL，帅得没边界</dd></div>
							<div><dt>材质</dt><dd>80% 胶原蛋白 + 20% 嘴甜</dd></div>
							<div><dt>适用场景</dt><dd>早春出行 · 日常通勤 · 陪吃软饭</dd></div>
							<div><dt>发货</dt><dd>48 小时内 · 顺丰包邮，帅哥不包邮</dd></div>
							<div><dt>售后</dt><dd>支持 7 天围观；帅脸签收后不支持退换</dd></div>
						</dl>
						<p class="pd-spec-note">温馨提示：一切以实物为准，照片已尽力低调处理；如对帅气程度过敏，请谨慎下单。</p>
					</aside>
				</div>
			</section>

			<div class="author">
				<img class="author-avatar" src="@img/avatar.png" alt="shearphoto 作者肖像"
					width="56" height="56" loading="lazy" decoding="async" />
				<div class="author-info">
					<h3>shearphoto 作者</h3>
					<p class="author-name">明哥（大头仔）</p>
				</div>
				<div class="author-meta">
					<p class="author-contact">联系QQ：399195513</p>
					<p class="author-copyright">版权所有 © 2026 shearphoto</p>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
/*
 * shearphoto 3.0 商品主图放大镜 Demo（Vue 3 单文件组件示例）
 * 界面与根目录 magnifier.html 保持一致，核心能力通过 <shearphoto> 组件调用
 */
import { onBeforeUnmount, onMounted, ref, shallowRef } from "vue";
import { shearphoto } from "shearphoto";

/* 1. 图片清单：相册全部图片，顺序就是左右箭头切换顺序 */
const albumBase = import.meta.env.BASE_URL + "static/images/shearphoto-photo/";
const GALLERY_IMAGES = [
	albumBase + "2.jpg",
	albumBase + "5.gif",
	albumBase + "3.jpg",
	albumBase + "7.jpg",
	albumBase + "1.jpg",
	albumBase + "4.jpg",
	albumBase + "6.jpg",
	albumBase + "8.jpg"
];
const ART_URL = GALLERY_IMAGES[0];

/* 2. 页面元素与运行状态 */
const spRef = ref(null);              // <shearphoto> 组件引用，转发核心方法
const stageInner = ref(null);         // 截区外层，用来计算可用宽度
const magnifierHost = ref(null);      // 插件挂载容器
const zoomPopup = ref(null);          // 外部放大预览容器
const options = shallowRef(null);     // 组件参数，首图预加载完成后赋值并挂载
const switching = ref(false);         // 正在切换图片时禁用左右箭头
const badgeVisible = ref(false);      // 首图加载后显示右上角徽章
const loadError = ref("");            // 图片加载失败提示

let artWidth = 0;                     // 当前主图真实宽高，用来让截区保持图片比例
let artHeight = 0;
let currentImage = 0;                 // 当前显示第几张图
let imageReady = false;               // 当前图片是否已进入编辑区
let previewReady = false;             // 外部预览是否已创建
let zoomActive = false;               // 外部预览当前是否显示
let resizeFrame = 0;                  // resize 按帧合并的句柄
let lastScopeKey = "";                // 上一次同步给插件的截区尺寸
let zoomOptions = null;               // sp.preview() 的外部预览配置
let scopeEl = null;                   // 核心截图区
let relatEl = null;                   // 核心图片命中区
let moveboxEl = null;                 // 核心放大镜截框
let hoverTarget = null;               // 当前绑定悬停事件的节点
let outsideMoveHandler = null;        // 刷新恢复后监听首次移出图片区
let preloadImage = null;              // 首图预加载 Image
let alive = true;                     // 组件是否仍挂载，避免异步图片回调落空

/* 3. 核心状态与几何工具 */
// 从真实图片读取并记录宽高；尺寸非法时返回 false
function setArtSize(image) {
	const width = image && image.naturalWidth;
	const height = image && image.naturalHeight;
	if (!(width > 0) || !(height > 0)) return false;
	artWidth = width;
	artHeight = height;
	return true;
}

// 按容器可用宽度和当前图片真实宽高，算出截区应有的宽高
function readStageSize() {
	const width = Math.max(200, Math.min(600, Math.floor(stageInner.value.clientWidth || 520)));
	return { width: width, height: Math.round(width * artHeight / artWidth) };
}

// 核心截框当前是否可见（刷新恢复后的状态判断共用）
function isMagnifierVisible() {
	return !!moveboxEl && moveboxEl.style.visibility === "visible";
}

// 桌面端位置交给 CSS；窄屏贴近主图上方显示，空间不足时自动缩小并保留顶部间距
function positionTaobaoZoom() {
	const zoom = zoomPopup.value;
	if (!zoom || !scopeEl) return;
	const mobile = window.innerWidth <= 920;
	zoom.classList.toggle("is-mobile-zoom", mobile);
	if (!mobile) return;
	const scopeRect = scopeEl.getBoundingClientRect();
	const gap = 10;
	const available = Math.max(0, Math.floor(scopeRect.top) - gap - 12);
	const size = Math.max(0, Math.min(Math.floor(scopeRect.height), window.innerWidth - 28, available));
	const top = Math.max(12, Math.floor(scopeRect.top) - size - gap);
	zoom.style.setProperty("--zoom-size", size + "px");
	zoom.style.setProperty("--zoom-top", top + "px");
}

/* 4. 核心接口：同步截区尺寸与外部预览 */
// 图片加载完或窗口变化后：同步 setScope()，并创建/刷新外部预览
function syncScopeAndPreview() {
	const api = spRef.value;
	if (!imageReady || !api) return;
	const size = readStageSize();
	const key = size.width + "x" + size.height;
	if (key !== lastScopeKey) {
		lastScopeKey = key;
		if (!api.setScope(size.width, size.height)) return;
	}
	if (!previewReady) {
		if (!api.preview(zoomOptions)) return;
		previewReady = true;
		api.preview("hide");
		zoomPopup.value.classList.add("is-ready");
	}
	if (!zoomActive) return;
	api.preview(zoomOptions);
	positionTaobaoZoom();
}

// 刷新页面后核心可能已恢复放大镜截框；此时同步显示外部预览
function restorePreview() {
	if (!isMagnifierVisible()) return;
	setZoomState(true);
	if (outsideMoveHandler) window.removeEventListener("pointermove", outsideMoveHandler);
	const handler = function (event) {
		if (relatEl && relatEl.contains(event.target)) return;
		outsideMoveHandler = null;
		setZoomState(false);
	};
	outsideMoveHandler = handler;
	window.addEventListener("pointermove", handler, { passive: true, once: true });
}

// 刷新恢复后浏览器可能补发 resize：核心仍显示截框就保留预览，核心隐藏了才收起
function syncAfterResize() {
	if (zoomActive && !isMagnifierVisible()) setZoomState(false);
	syncScopeAndPreview();
}

// 统一控制外部预览显示/隐藏，sp.preview("show" | "hide") 由它切换
function setZoomState(active) {
	const on = !!active;
	if (on === zoomActive) return;
	zoomActive = on;
	zoomPopup.value.setAttribute("aria-hidden", on ? "false" : "true");
	if (!previewReady || !spRef.value) return;
	if (!on) {
		spRef.value.preview("hide");
		return;
	}
	positionTaobaoZoom();
	spRef.value.preview("show");
}

// 首图加载/切图完成后执行：同步宽高、截区和外部预览
function onAfterLoad(image) {
	setArtSize(image);
	imageReady = true;
	badgeVisible.value = true;
	syncScopeAndPreview();
	restorePreview();
}

// 主图加载失败提示
function showLoadError(detail) {
	switching.value = false;
	loadError.value = "商品主图加载失败：" + detail;
}

/* 5. 插件事件与图片切换 */
const handleHoverEnter = function () { setZoomState(true); };
const handleHoverLeave = function () { setZoomState(false); };

function onWindowResize() {
	if (resizeFrame) return;
	resizeFrame = requestAnimationFrame(function () {
		resizeFrame = 0;
		syncAfterResize();
	});
}

// 组件就绪后缓存核心节点；pointerenter/pointerleave 同时覆盖鼠标和单指触摸
function onPluginReady() {
	if (!magnifierHost.value) return;
	scopeEl = magnifierHost.value.querySelector(".shearphoto-scope");
	relatEl = magnifierHost.value.querySelector(".shearphoto-relat");
	moveboxEl = magnifierHost.value.querySelector(".shearphoto-movebox");
	hoverTarget = relatEl || magnifierHost.value;
	hoverTarget.addEventListener("pointerenter", handleHoverEnter);
	hoverTarget.addEventListener("pointerleave", handleHoverLeave);
	window.addEventListener("blur", handleHoverLeave);
}

function onPluginError(error) {
	showLoadError(error && error.message ? error.message : "请检查图片地址");
}

// 切换商品图：直接复用组件 load() -> 核心 run(url, callback) 导入新图
function switchImage(step) {
	const api = spRef.value;
	if (switching.value || !api) return;
	const nextIndex = (currentImage + step + GALLERY_IMAGES.length) % GALLERY_IMAGES.length;
	switching.value = true;
	setZoomState(false);
	imageReady = false;
	if (!api.load(GALLERY_IMAGES[nextIndex], function (image) {
		switching.value = false;
		if (image) currentImage = nextIndex;
	})) {
		switching.value = false;
		imageReady = true;
	}
}

/* 6. 组件参数：常用参数集中在这里，按重要程度从上到下排列 */
function buildOptions(initial) {
	return {
		/* 核心参数：模式、主图、截区尺寸与比例 */
		mode: "magnifier", // 商品放大镜模式：悬停跟随，禁用保存、拉伸和双指缩放
		autoLoadImg: ART_URL, // 初始化时直接载入第一张主图
		preview: false, // 关闭插件内置右侧预览，改用外部 preview()
		scopeWidth: initial.width, // 截区初始宽高；容器变化时由 setScope() 同步
		scopeHeight: initial.height,
		mobileScopeWidth: initial.width, // 移动端也先使用同一初始尺寸
		mobileScopeHeight: initial.height,
		proportional: [1, "32%", "32%"], // 1:1 截框，初始宽高占截区 32%
		min: 40, // 截框最小尺寸
		roundCrop: false, // 方形截框
		cursor: { crop: "move", magnifier: "" }, // 各模式光标；空字符串表示不设置

		/* 放大镜外观与交互 */
		maskBgOpacity: 0, // 遮罩完全透明
		cropBgColor: "rgba(255, 255, 255, 0.4)", // 截框内部半透明白色
		cropBorder: false, // 不显示截框边框
		isStretchCrop: false, // 关闭 8 个拉伸手柄

		/* 隐藏与商品放大镜无关的界面入口 */
		hideSaveAndAgain: true,
		hideRotateAndZoom: true,
		selectImage: false,
		camera: false,
		album: false,
		isEffects: false,
		mobilePreview: false,

		/* 次要配置 */
		forceDevice: "pc", // 强制 PC 布局，窄屏只自适应截区尺寸
		loadImgZip: false, // 不压缩主图，保留放大细节
		lang: "zh", // 界面语言

		/* 回调 */
		afterLoad: onAfterLoad,
		fail: function (error) {
			showLoadError(error && error.message ? error.message : "请检查图片地址");
		}
	};
}

/* 7. 挂载：预加载首图读取真实尺寸，再挂载组件 */
onMounted(function () {
	zoomOptions = {
		container: zoomPopup.value,
		width: "100%",
		height: "100%",
		previewSource: "original"
	};
	window.addEventListener("resize", onWindowResize);

	preloadImage = new Image();
	preloadImage.addEventListener("load", function () {
		if (!alive) return;
		preloadImage = null;
		if (!setArtSize(this)) {
			showLoadError("无法读取图片尺寸");
			return;
		}
		options.value = buildOptions(readStageSize());
	}, { once: true });
	preloadImage.addEventListener("error", function () {
		if (!alive) return;
		preloadImage = null;
		showLoadError("请检查图片地址");
	}, { once: true });
	preloadImage.src = ART_URL;
});

onBeforeUnmount(function () {
	alive = false;
	if (preloadImage) {
		preloadImage.src = "";
		preloadImage = null;
	}
	window.removeEventListener("resize", onWindowResize);
	window.removeEventListener("blur", handleHoverLeave);
	if (hoverTarget) {
		hoverTarget.removeEventListener("pointerenter", handleHoverEnter);
		hoverTarget.removeEventListener("pointerleave", handleHoverLeave);
		hoverTarget = null;
	}
	if (outsideMoveHandler) {
		window.removeEventListener("pointermove", outsideMoveHandler);
		outsideMoveHandler = null;
	}
	if (resizeFrame) {
		cancelAnimationFrame(resizeFrame);
		resizeFrame = 0;
	}
});
</script>

<style scoped>:global(:root){--paper: #f4efe7;--paper-deep: #e9e1d5;--card: #fffdf9;--ink: #1d1c1a;--muted: #777168;--faint: #9a9287;--line: rgba(29, 28, 26, .1);--gold: #b48a58;--gold-soft: #ead9c2;--shadow: 0 26px 70px rgba(58, 45, 28, .13)}.shop-shell,.shop-shell :deep(*){box-sizing:border-box}:global(html){min-height:100%;scroll-behavior:smooth}:global(body){margin:0}.shop-shell{min-height:100vh;color:var(--ink);font:14px/1.65 -apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif;background:radial-gradient(900px 520px at 10% -10%,rgba(255,255,255,.92),transparent 62%),radial-gradient(760px 500px at 100% 2%,rgba(208,183,148,.3),transparent 62%),linear-gradient(180deg,#f8f4ed,#efe8dd);-webkit-font-smoothing:antialiased}.shop-shell button,.shop-shell input{font:inherit}.shop-page{width:min(1040px,calc(100% - 36px));margin:0 auto;padding:22px 0 32px}.shearphoto-demo-head{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"main actions" "nav nav";align-items:center;gap:14px 20px;color:#fff;padding:22px 26px;margin:0 0 20px;border-radius:16px;overflow:hidden;position:relative;background:linear-gradient(135deg,#0e9bd1,#0c88b8 55%,#0a7099);box-shadow:0 16px 34px #0e9bd140}.shearphoto-demo-head:before,.shearphoto-demo-head:after{content:"";position:absolute;border-radius:50%;background:#ffffff1f;pointer-events:none}.shearphoto-demo-head:before{width:220px;height:220px;top:-96px;right:16%}.shearphoto-demo-head:after{width:150px;height:150px;bottom:-74px;right:3%}.shearphoto-demo-head>div{position:relative;z-index:1}.shearphoto-demo-head-main{grid-area:main;display:flex;align-items:center;gap:14px;min-width:0}.shearphoto-demo-head-main>div{flex:1 1 auto;min-width:0}.shearphoto-demo-head-avatar{box-sizing:border-box;object-fit:cover;border-radius:50%;flex:none;width:56px;height:56px;background:#fff;border:2px solid #ffffffd9;box-shadow:0 8px 20px #075f8540}.shearphoto-demo-head h1{margin:0 0 6px;color:#fff;font-size:22px;letter-spacing:.4px;text-shadow:0 1px 2px #075f8533;text-wrap:balance}.shearphoto-demo-head p{color:#ffffffe6;margin:0;font-size:13px;overflow-wrap:anywhere;text-wrap:pretty}.shearphoto-demo-head p.shearphoto-demo-meta{color:#ffffffbf;margin-bottom:4px;font-size:12px}.shearphoto-demo-head p code{color:#fff;background:#ffffff2e;border-radius:4px;padding:1px 5px;font-size:12px;white-space:normal;overflow-wrap:anywhere;word-break:break-word}.shearphoto-demo-head-actions{grid-area:actions;justify-self:end;align-self:center;flex:none;flex-wrap:wrap;max-width:100%;align-items:center;gap:10px;display:flex;position:relative;z-index:1}.shearphoto-demo-link{box-sizing:border-box;color:#0e9bd1;background:#fff;border:1px solid #ffffffd9;border-radius:999px;flex:none;align-items:center;gap:10px;padding:9px 16px 9px 11px;text-decoration:none;transition:transform .2s,box-shadow .2s,filter .2s;display:inline-flex;position:relative;box-shadow:0 10px 22px #075f8542}.shearphoto-demo-link:hover{color:#0b86b8;filter:none;transform:translateY(-2px);box-shadow:0 14px 28px #075f8559}.shearphoto-demo-link:focus-visible{outline-offset:3px;outline:3px solid #ffffffa6}.shearphoto-demo-link-icon{background:#0e9bd11f;border-radius:50%;flex:none;justify-content:center;align-items:center;width:32px;height:32px;display:flex}.shearphoto-demo-link-text{flex-direction:column;line-height:1.25;display:flex}.shearphoto-demo-link-text strong{letter-spacing:.3px;font-size:14px;font-weight:700}.shearphoto-demo-link-text small{color:#0e9bd1;opacity:.78;letter-spacing:.3px;margin-top:2px;font-size:11px}.shearphoto-demo-link-arrow{opacity:.9;flex:none;transition:transform .2s}.shearphoto-demo-link:hover .shearphoto-demo-link-arrow{transform:translate(2px,-2px)}.shearphoto-demo-badge{color:#0e9bd1;background:#fff;border-radius:999px;flex:none;padding:4px 10px;font-size:12px;box-shadow:0 6px 14px #075f8524}.shearphoto-demo-head p.shearphoto-demo-switch{grid-area:nav;display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0;padding-top:12px;border-top:1px solid rgba(255,255,255,.22);min-width:0}.shearphoto-demo-head p a.shearphoto-demo-chip{display:inline-flex;align-items:center;gap:7px;box-sizing:border-box;min-height:32px;padding:5px 14px;color:#fff;font-size:13px;font-weight:600;line-height:1.4;text-decoration:none;background:#ffffff29;border:1px solid rgba(255,255,255,.42);border-radius:999px;box-shadow:0 6px 14px #075f8524;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:transform .2s,box-shadow .2s,background-color .2s,border-color .2s,color .2s}.shearphoto-demo-head p a.shearphoto-demo-chip:before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.9}.shearphoto-demo-head p a.shearphoto-demo-chip:hover{color:#fff;background:#ffffff47;border-color:#ffffffc7;transform:translateY(-1px);box-shadow:0 10px 18px #075f853d}.shearphoto-demo-head p a.shearphoto-demo-chip[aria-current=page]{color:#0b86b8;background:#fff;border-color:#fff;box-shadow:0 8px 18px #075f8547}.shearphoto-demo-head p a.shearphoto-demo-chip[aria-current=page]:hover{color:#0b86b8;background:#fff;border-color:#fff}.author{background:#f5ecdf;border:1px solid #fff;border-radius:14px;flex-wrap:wrap;align-items:center;gap:12px 14px;margin-top:24px;padding:14px 16px;display:flex;box-shadow:inset 0 1px #fffc}.author-avatar{box-sizing:border-box;object-fit:cover;background:#fff;border:2px solid #fff;border-radius:50%;flex:none;width:56px;height:56px;box-shadow:0 6px 16px #0f172a2e}.author-info{min-width:0}.author-info h3{color:#1f2937;margin:0 0 4px;font-size:14px;font-weight:600}.author-info p{color:#6b7280;margin:0;font-size:12px}.author-name{color:#4b5563}.author-meta{text-align:right;flex-direction:column;flex:none;gap:4px;margin-left:auto;display:flex}.author-meta p{margin:0}.author-contact{color:#4b5563;font-size:12px}.author-copyright{color:#9ca3af;font-size:11px}@media(max-width:880px){.shearphoto-demo-head{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "actions" "nav";align-items:start;gap:12px}.shearphoto-demo-head-main{align-items:flex-start;gap:12px}.shearphoto-demo-head-actions{justify-self:stretch;justify-content:flex-start;align-self:start}}@media(max-width:760px){.shearphoto-demo-head{padding:16px 18px;border-radius:12px}.shearphoto-demo-head h1{font-size:19px}.shearphoto-demo-head:before{width:160px;height:160px;top:-80px;right:-30px}.shearphoto-demo-head:after{width:110px;height:110px;bottom:-60px;right:-10px}.shearphoto-demo-head-main{gap:10px}.shearphoto-demo-head-avatar{width:46px;height:46px}.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 6px;padding-top:10px}.shearphoto-demo-head p a.shearphoto-demo-chip{min-height:30px;padding:4px 10px;font-size:12px;gap:5px}.author{gap:12px;margin-top:18px;padding:12px}.author-avatar{width:48px;height:48px}}@media(max-width:380px){.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 5px}.shearphoto-demo-head p a.shearphoto-demo-chip{padding:4px 8px}}.product{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:22px;align-items:stretch}.gallery-card,.product-card{border:1px solid rgba(255,255,255,.78);background:#fffdf9e6;box-shadow:var(--shadow)}.gallery-card{position:relative;display:flex;flex-direction:column;padding:22px;border-radius:26px;overflow:visible}.gallery-card:before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.5),transparent 42%);border-radius:inherit;pointer-events:none}.gallery-head,.gallery-foot{position:relative;z-index:1}.gallery-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.eyebrow{margin:0;color:var(--gold);font:700 10px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;letter-spacing:.17em;text-transform:uppercase}.gallery-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border:1px solid rgba(180,138,88,.24);border-radius:999px;color:#7d6546;background:#fffbf4d1;font-size:11px;letter-spacing:.04em}.gallery-badge:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 3px #b48a5826}.canvas-wrap{position:relative;z-index:1;display:flex;flex:1;flex-direction:column;justify-content:center;min-height:330px;margin-top:14px;padding:10px;border:1px solid rgba(180,138,88,.26);border-radius:19px;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.72),transparent 58%),linear-gradient(145deg,#e5dacb,#efe6da);overflow:visible}.stage-inner{position:relative;width:100%}#shearphoto-magnifier{display:flex;justify-content:center;width:100%}#shearphoto-magnifier :deep(.shearphoto-widget){width:100%!important;max-width:100%!important}#shearphoto-magnifier :deep(.shearphoto-root){display:block!important;width:100%!important;height:auto!important;overflow:visible!important}#shearphoto-magnifier :deep(.shearphoto-selectbox),#shearphoto-magnifier :deep(.shearphoto-shearbar),#shearphoto-magnifier :deep(.shearphoto-effects),#shearphoto-magnifier :deep(.shearphoto-preview){display:none!important}#shearphoto-magnifier :deep(.shearphoto-primary){display:flex!important;justify-content:center!important;float:none!important;width:100%!important}#shearphoto-magnifier :deep(.shearphoto-scope){float:none!important;margin:0 auto!important;border-radius:19px!important;background:#e8dfd1!important;box-shadow:0 10px 22px #3d301f1f,inset 0 0 0 1px rgba(180,138,88,.28)!important;overflow:hidden!important}#shearphoto-magnifier :deep(.shearphoto-movebox){pointer-events:none!important}#shearphoto-magnifier :deep(.shearphoto-handle),#shearphoto-magnifier :deep(.shearphoto-dash){display:none!important}#shearphoto-magnifier :deep(.shearphoto-smallbox){border:0!important;box-shadow:none!important}.gallery-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:16px;padding:0 2px}.gallery-tip{display:flex;align-items:center;gap:8px;margin:0;color:var(--muted);font-size:12px}.gallery-tip:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--gold);flex:none}.detail-chips{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}.detail-chips span{padding:4px 9px;border:1px solid rgba(29,28,26,.08);border-radius:999px;color:#81786c;background:#fffcf7b3;font-size:10px;white-space:nowrap}.info-column{display:flex;flex-direction:column;gap:18px;min-width:0}.product-card{display:flex;flex:1;flex-direction:column;padding:25px 27px 24px;border-radius:24px}.product-card h1{margin:10px 0 9px;font:400 clamp(30px,3vw,39px)/1.16 Georgia,"Songti SC","STSong",serif;letter-spacing:-.02em}.product-card h1 em{color:#302b24;font-style:normal}.rating-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px;color:var(--faint);font-size:11px}.stars{color:var(--gold);font-size:13px;letter-spacing:.08em}.dot{color:#bdb4a8}.price-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:9px;margin:15px 0 13px}.price-row strong{font:400 32px/1 Georgia,Times New Roman,serif;letter-spacing:-.02em}.price-row strong small{margin-right:2px;font-size:17px;vertical-align:3px}.price-row del{color:#aaa095;font-size:12px}.save-pill{padding:4px 9px;border-radius:999px;color:#7f5d34;background:#f3e5d2;font-size:10px;font-weight:600;letter-spacing:.04em}.description{margin:0;color:#71695f;font-size:13px;line-height:1.8}.feature-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:15px}.feature-list span{padding:5px 10px;border:1px solid rgba(180,138,88,.18);border-radius:8px;color:#6f5a3d;background:#f9f2e8c7;font-size:11px}.product-specs{display:grid;gap:8px;margin-top:17px;padding-top:15px;border-top:1px solid rgba(29,28,26,.08)}.product-specs div{display:flex;align-items:baseline;gap:12px;font-size:12px}.product-specs span{flex:none;width:36px;color:#9a9083}.product-specs strong{color:#5f574d;font-weight:400}.zoom-tip{display:flex;align-items:center;gap:10px;margin-top:auto;padding-top:18px;border-top:1px solid rgba(29,28,26,.08);color:#8b8174;font-size:11px;line-height:1.55}.zoom-tip-icon{display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;border:1px solid rgba(180,138,88,.28);border-radius:50%;color:var(--gold);background:#f9f2e8b8}.zoom-tip-icon svg{width:14px;height:14px}.zoom-tip strong{display:block;margin-bottom:1px;color:#5f574d;font-weight:500;font-size:12px}.taobao-zoom{position:absolute;left:calc(100% + 46px);top:0;z-index:30;width:auto;height:100%;max-height:360px;aspect-ratio:1;box-sizing:border-box;border:5px solid rgba(180,138,88,.26);border-radius:14px;background:#e8dfd1;overflow:hidden;visibility:hidden;pointer-events:none;box-shadow:0 10px 24px rgba(58,45,28,.16)}.taobao-zoom.is-mobile-zoom{position:fixed;top:var(--zoom-top,12px);left:50%;width:var(--zoom-size,0);height:var(--zoom-size,0);max-height:none;aspect-ratio:auto;transform:translateX(-50%)}.taobao-zoom.is-ready{visibility:visible}#zoom-popup :deep(.shearphoto-external-preview){border-radius:0!important;box-shadow:none!important}#zoom-popup :deep(.shearphoto-external-preview) img{display:block}.load-error{display:flex;align-items:center;justify-content:center;min-height:280px;padding:24px;color:#8b5c48;text-align:center;font-size:13px}@media(max-width:920px){.product{grid-template-columns:1fr;align-items:start}.gallery-card{display:block}.info-column{gap:16px}}@media(max-width:640px){.shop-page{width:calc(100% - 36px);padding-top:14px}.gallery-card,.product-card{border-radius:20px}.gallery-foot{align-items:flex-start;flex-direction:column;gap:9px;padding:0}.detail-chips{justify-content:flex-start}.product-card{padding:20px 18px}}
.gallery-arrow{position:absolute;top:50%;z-index:35;display:inline-flex;align-items:center;justify-content:center;width:30px;height:50%;padding:0;border:0;border-radius:0;color:#7d6546;background:transparent;filter:drop-shadow(0 8px 14px rgba(61,48,31,.24));cursor:pointer;transform:translateY(-50%);transition:transform .2s,color .2s,opacity .2s;-webkit-tap-highlight-color:transparent}.gallery-arrow:before,.gallery-arrow:after{content:"";position:absolute;z-index:0;clip-path:polygon(0 6%,100% 0,100% 100%,0 94%)}.gallery-arrow:before{inset:0;background:#b48a58}.gallery-arrow:after{inset:1px;background:#fff}.gallery-arrow:hover{color:#0b86b8;transform:translateY(-50%) scale(1.05)}.gallery-arrow:focus-visible{outline:3px solid #0e9bd133;outline-offset:2px}.gallery-arrow:active{transform:translateY(-50%) scale(.96)}.gallery-arrow:disabled{opacity:.45;cursor:default;pointer-events:none}.gallery-arrow svg{position:relative;z-index:1;display:block;width:16px;height:16px;pointer-events:none}.gallery-arrow-prev{left:-38px}.gallery-arrow-next{right:-38px}.gallery-arrow-next:before,.gallery-arrow-next:after{clip-path:polygon(0 0,100% 6%,100% 94%,0 100%)}@media(max-width:1120px){.gallery-arrow-prev{left:-34px}.gallery-arrow-next{right:-34px}}@media(max-width:640px){.gallery-card{padding:14px 16px}.canvas-wrap{min-height:240px;padding:10px;border-radius:15px}#shearphoto-magnifier :deep(.shearphoto-scope){border-radius:15px!important}.gallery-arrow{width:26px}.gallery-arrow-prev{left:-30px}.gallery-arrow-next{right:-30px}.gallery-arrow svg{width:14px;height:14px}}@keyframes gallery-arrow-breathe{0%,100%{filter:drop-shadow(0 8px 14px rgba(61,48,31,.24)) brightness(1)}50%{filter:drop-shadow(0 12px 20px rgba(61,48,31,.32)) drop-shadow(0 0 4px rgba(14,155,209,.18)) brightness(1.04)}}@keyframes gallery-arrow-nudge-left{0%,100%{transform:translateX(2px)}50%{transform:translateX(-2px)}}@keyframes gallery-arrow-nudge-right{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2px)}}.gallery-arrow{animation:gallery-arrow-breathe 2.8s ease-in-out infinite}.gallery-arrow svg{animation:gallery-arrow-nudge-left 1.8s ease-in-out infinite}.gallery-arrow-next svg{animation-name:gallery-arrow-nudge-right}.gallery-arrow:hover,.gallery-arrow:hover svg{animation-play-state:paused}@media(prefers-reduced-motion:reduce){.gallery-arrow,.gallery-arrow svg{animation:none}}
.product-detail{margin-top:22px;padding:26px 27px;border:1px solid rgba(255,255,255,.78);border-radius:26px;background:#fffdf9e6;box-shadow:var(--shadow)}.pd-head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px}.pd-head h2{margin:8px 0 0;font:400 clamp(24px,2.6vw,32px)/1.15 Georgia,"Songti SC","STSong",serif;letter-spacing:-.02em}.pd-head>div>p:last-child{max-width:640px;margin:9px 0 0;color:var(--muted);font-size:13px;line-height:1.8;text-wrap:pretty}.pd-head .gallery-badge{flex:none;margin-top:2px}.pd-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(270px,.65fr);gap:24px;margin-top:20px}.pd-lead{margin:0;color:#71695f;font-size:14px;line-height:1.9;text-wrap:pretty}.pd-highlights{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:18px}.pd-highlight{display:flex;flex-direction:column;padding:14px 14px 13px;border:1px solid rgba(180,138,88,.18);border-radius:14px;background:linear-gradient(145deg,#fbf6ee,#f5ecdf)}.pd-highlight span{color:var(--gold);font:700 10px/1.3 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;letter-spacing:.1em;text-transform:uppercase}.pd-highlight h3{margin:8px 0 5px;color:#4d4032;font-size:14px;font-weight:600}.pd-highlight p{margin:0;color:#827466;font-size:12px;line-height:1.75}.pd-spec{padding:17px 18px 16px;border:1px solid rgba(180,138,88,.18);border-radius:16px;background:linear-gradient(160deg,#fbf7f0,#f3eadd)}.pd-spec h3{margin:0;color:#544534;font-size:14px;font-weight:600;letter-spacing:.04em}.pd-spec-list{display:grid;margin:11px 0 0}.pd-spec-list div{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid rgba(29,28,26,.08);font-size:12px;line-height:1.6}.pd-spec-list dt{flex:none;color:#9a8a77}.pd-spec-list dd{margin:0;color:#5f574d;text-align:right}.pd-spec-note{margin:12px 0 0;padding-top:11px;border-top:1px solid rgba(29,28,26,.08);color:#8b8174;font-size:11px;line-height:1.75}@media(max-width:920px){.pd-grid{grid-template-columns:1fr;gap:18px}}@media(max-width:640px){.product-detail{margin-top:16px;padding:20px 18px;border-radius:20px}.pd-head{flex-direction:column;gap:10px}.pd-head .gallery-badge{margin-top:0}.pd-highlights{grid-template-columns:1fr}.pd-spec{padding:15px 15px 14px}}.pd-story{margin-top:18px;padding-top:18px;border-top:1px solid rgba(180,138,88,.16);color:#5f574d;font-size:14px;line-height:2;text-wrap:pretty}.pd-story p{margin:0 0 12px}.pd-story p:first-child{color:#4d4032;font-size:15px}.pd-story p.story-dialogue{margin-bottom:6px;color:#6b5d4e}.pd-story p.story-punchline{margin:16px 0 0;padding:13px 16px;border-left:3px solid var(--gold);border-radius:0 10px 10px 0;background:#f7eee1;color:#4d4032;font-weight:600}.pd-story+.pd-grid{margin-top:20px;padding-top:18px;border-top:1px solid rgba(29,28,26,.08)}@media(max-width:640px){.pd-story{margin-top:15px;padding-top:15px;font-size:13px;line-height:1.9}.pd-story p:first-child{font-size:14px}}.product-quote{margin:16px 0 0;padding:13px 15px;border-left:3px solid var(--gold);border-radius:0 10px 10px 0;background:#f7eee1;color:#6f5a3d;font-size:12px;line-height:1.85}</style>
