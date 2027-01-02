<template>
	<div class="shop-shell">
		<div class="shop-page">

			<header class="shearphoto-demo-head">
				<div class="shearphoto-demo-head-main">
					<img class="shearphoto-demo-head-avatar" src="@img/avatar.png" alt="shearphoto 作者头像" width="56" height="56" decoding="async" />
					<div>
						<h1>shearphoto 3.0 正式版 · 商品放大镜演试</h1>
						<p class="shearphoto-demo-meta">作者：明哥（大头仔） · 联系QQ：399195513 · 版权所有 © 2026 shearphoto</p>
						<p>本页为 Vite / Vue脚手架(cli) 单文件组件示例：从 npm 包 <code>shearphoto</code> 导入，演示 <code>mode: "magnifier"</code> 商品主图放大镜交互；样式已并入核心。</p>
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
					<span class="shearphoto-demo-badge" :hidden="!badgeVisible">组件已就绪</span>
				</div>
				<p class="shearphoto-demo-switch">
					<a class="shearphoto-demo-chip" href="#/">Vue 3 示例</a>
					<a class="shearphoto-demo-chip" href="#/magnifier" aria-current="page">商品放大镜示例</a>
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
							<div class="load-error" role="alert" v-if="loadError">{{ loadError }}</div>
							<template v-else>
								<div id="shearphoto-magnifier" ref="magnifierHost">
									<shearphoto v-if="options" ref="spRef" :options="options" @ready="onPluginReady" @error="showLoadError" />
								</div>
								<button class="gallery-arrow gallery-arrow-prev" type="button" aria-label="上一张商品图" aria-controls="stage-inner" @click="switchImage(-1)">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
								</button>
								<button class="gallery-arrow gallery-arrow-next" type="button" aria-label="下一张商品图" aria-controls="stage-inner" @click="switchImage(1)">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
								</button>
							</template>
						</div>
					</div>
					<div class="gallery-foot">
						<p class="gallery-tip">真实手机默认禁用触摸，有需要触摸使用放大镜可把demo内的 isTouch设置打开</p>
						<div class="detail-chips">
							<span>哥本帅哥</span>
							<span>靠脸吃饭</span>
							<span>专啃软饭</span>
						</div>
					</div>
				</section>

				<div class="taobao-zoom" id="zoom-popup" ref="zoomPopup" aria-hidden="true"></div>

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
						<div class="buy-actions" ref="buyActions">
							<div class="buy-tools">
								<button type="button" class="buy-tool" aria-label="店铺">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h16l-1.3-4.6a1 1 0 0 0-1-.7H6.3a1 1 0 0 0-1 .7L4 9Z"/><path d="M5 9v10h14V9"/><path d="M9.5 19v-5h5v5"/><path d="M4 9c0 1.5 1.1 2.5 2.5 2.5S9 10.5 9 9c0 1.5 1.1 2.5 2.5 2.5S14 10.5 14 9c0 1.5 1.1 2.5 2.5 2.5S19 10.5 19 9"/></svg>
									<span>店铺</span>
								</button>
								<button type="button" class="buy-tool" aria-label="客服">
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.8c4.7 0 8.2 3.4 8.2 7.7s-3.5 7.7-8.2 7.7c-1.1 0-2.2-.2-3.2-.5l-4 1.4 1.2-3.5c-1.4-1.4-2.2-3.2-2.2-5.1 0-4.3 3.5-7.7 8.2-7.7Z"/><circle cx="9.5" cy="11.3" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="11.3" r="1.1" fill="currentColor" stroke="none"/></svg>
									<span>客服</span>
								</button>
								<button type="button" class="buy-tool" aria-label="收藏">
									<span class="buy-tool-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 17l-5.2 2.9 1-5.9-4.3-4.2 5.9-.9L12 3.6Z"/></svg><i class="buy-tool-count">8</i></span>
									<span>收藏</span>
								</button>
							</div>
							<button type="button" class="buy-cart">加入购物车</button>
							<button type="button" class="buy-now">立即购买</button>
						</div>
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

				<section class="product-detail" aria-label="商品详情">
					<div class="pd-head">
						<div>
							<p class="eyebrow">演试商品详情(纯测试内容,请略过)</p>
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
						<div>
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
			</main>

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

/* 新手先看这里：
   1. 换图片：改 GALLERY_IMAGES
   2. 改参数：改 buildOptions() 返回的配置
   3. 看调用：buildOptions() 的 loadImgEve / afterLoad / magnifierHoverIn / magnifierHoverOut，以及模板 @ready/@error、下方 syncStage() / setZoom() / switchImage()
      （通过组件 ref 调用 load() / setScope() / preview()，不直接操作核心 DOM）
   4. 其余是演示页面的交互与响应式避让，可按自己的页面删改
*/

/* 1. 图片清单（可替换成自己的图片，顺序就是左右箭头切换顺序） */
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

/* 2. 组件参数配置（重点：二次开发主要改这里） */

// 组件初始化参数：通过模板 <shearphoto :options="options"> 传入
function buildOptions(initial) {
	return {
		/* 核心参数：模式、主图、截区尺寸与比例 */
		mode: "magnifier", // 商品放大镜模式：悬停跟随，禁用保存、拉伸和双指缩放
		autoLoadImg: ART_URL, // 初始化时直接载入第一张主图
		isTouch: false, // 是否启用触摸操作；false 关闭所有触摸/手势事件（鼠标悬停保留，移动端页面可正常滚动）
		preview: false, // 关闭组件内置右侧预览，改用组件 preview()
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
		bgStyle: "#e7f2f8", // 背景样式：直写 CSS background（主题浅蓝，与 --surface 一致）
		cropBorder: false, // 不显示截框边框
		isStretchCrop: false, // 关闭 8 个拉伸手柄

		/* 隐藏与商品放大镜无关的界面入口 */
		hideSaveAndAgain: true, // 隐藏保存/重选按钮
		hideRotateAndZoom: true, // 隐藏旋转/缩放按钮
		selectImage: false, // 隐藏“选择图片”
		camera: false, // 隐藏“拍摄照片”
		album: false, // 隐藏相册入口
		isEffects: false, // 关闭特效栏
		mobilePreview: false, // 关闭移动端内置预览

		/* 次要配置 */
		forceDevice: "pc", // 强制 PC 布局，窄屏只自适应截区尺寸
		loadImgZip: false, // 不压缩主图，保留放大细节
		lang: "zh", // 界面语言

		/* 回调 */
		loadImgEve: onLoadImgEve, // 图片 load 事件：提前读取真实宽高，替代手动 new Image 监听 load
		afterLoad: onAfterLoad,
		/* 放大镜进入/离开主图（回调参数 event, instance）：Demo 只负责显示/隐藏外部预览 */
		magnifierHoverIn: function () {
			hoverActive = true;
			if (imageReady) setZoom(true);
		},
		magnifierHoverOut: function () {
			hoverActive = false;
			setZoom(false);
		},
		fail: showLoadError
	};
}

// 组件 preview() 的外部预览配置：挂进 #zoom-popup，从原图取细节
function createPreviewOptions() {
	return {
		container: zoomPopup.value,
		width: "100%",
		height: "100%",
		previewSource: "original"
	};
}

/* 3. 页面元素与运行状态 */
const spRef = ref(null);              // <shearphoto> 组件引用：用 load()/setScope()/preview() 等组件方法操作
const stageInner = ref(null);         // 截区外层，用来计算可用宽度
const magnifierHost = ref(null);      // 插件挂载容器
const zoomPopup = ref(null);          // 外部放大预览容器
const buyActions = ref(null);         // 移动端固定购买栏，用于预览底部避让
const options = shallowRef(null);     // 组件参数，挂载时赋值
const badgeVisible = ref(false);      // 首图加载后显示右上角徽章
const loadError = ref("");            // 图片加载失败提示

let artWidth = 1;                     // 当前主图真实宽高（首图 loadImgEve 前先用 1:1 占位）
let artHeight = 1;
let currentImage = 0;                 // 当前显示第几张图
let imageReady = false;               // 当前图片是否已进入编辑区
let previewReady = false;             // 外部预览是否已创建
let zoomActive = false;               // 外部预览当前是否显示
let resizeFrame = 0;                  // resize 按帧合并
let scrollFrame = 0;                  // scroll 按帧合并
let zoomSize = -1;                    // 最近写入的预览尺寸，值未变不重复写 CSS 变量
let zoomTop = -1;
let scopeWidth = 0;                   // 最近一次同步给核心的截区尺寸
let scopeHeight = 0;
let zoomOptions = null;               // 组件 preview() 的外部预览配置
let hoverActive = false;              // 放大镜是否悬停主图（由组件回调维护）
let switchSeq = 0;                    // 切图请求序号：只采用最后一次点击
let switchAbort = null;               // 切图预下载控制器：重复点击时取消旧请求

/* 4. 几何工具（读取图片真实宽高与截区尺寸） */

// 每次图片 load 事件：提前记录真实宽高，供首图初始化和切图后同步截区尺寸
function onLoadImgEve(image) {
	if (!image.naturalWidth || !image.naturalHeight) return;
	artWidth = image.naturalWidth;
	artHeight = image.naturalHeight;
}

function readStageSize() {
	const width = Math.max(200, Math.floor(stageInner.value.clientWidth || 520));
	return { width: width, height: Math.round(width * artHeight / artWidth) };
}

/* 5. 插件接口与回调（同步截区、外部预览与切图） */

// 同步截区尺寸；首图加载后创建外部预览
function syncStage() {
	const api = spRef.value;
	if (!imageReady) return;
	const size = readStageSize();
	if (size.width !== scopeWidth || size.height !== scopeHeight) {
		scopeWidth = size.width;
		scopeHeight = size.height;
		api.setScope(size.width, size.height);
	}
	if (!previewReady) {
		// 把外部预览挂到 #zoom-popup；返回 true 表示创建成功
		if (!api.preview(zoomOptions)) return;
		previewReady = true;
		if (zoomPopup.value) zoomPopup.value.classList.add("is-ready");
		if (!hoverActive) api.preview("hide");
	}
	if (hoverActive !== zoomActive) {
		setZoom(hoverActive);
		return;
	}
	if (!zoomActive) return;
	api.preview(zoomOptions);
	positionZoom();
}

// 显示/隐藏外部预览：api.preview("show") / api.preview("hide")
function setZoom(active) {
	const api = spRef.value;
	const zoom = zoomPopup.value;
	if (!previewReady || active === zoomActive) return;
	zoomActive = active;
	zoom.setAttribute("aria-hidden", active ? "false" : "true");
	if (active) positionZoom();
	api.preview(active ? "show" : "hide");
}

// 隐藏外部预览容器并复位状态，供就绪重置/加载失败/卸载共用
function hideZoomPopup() {
	previewReady = false;
	zoomActive = false;
	const zoom = zoomPopup.value;
	if (!zoom) return;
	zoom.classList.remove("is-ready");
	zoom.setAttribute("aria-hidden", "true");
}

// 初始化完成：新组件实例就绪时重置外部预览状态，避免旧实例残留
function onPluginReady() {
	hoverActive = false;
	hideZoomPopup();
}

function onAfterLoad() {
	imageReady = true;
	badgeVisible.value = true;
	syncStage();
}

function showLoadError(error) {
	const detail = typeof error === "string" ? error : error && error.message ? error.message : "请检查图片地址";
	imageReady = false;
	hoverActive = false;
	hideZoomPopup();
	loadError.value = "商品主图加载失败：" + detail;
}

// 取消尚未落地的切图请求：切新图与卸载页面共用
function cancelPendingSwitch() {
	if (switchAbort) {
		switchAbort.abort();
		switchAbort = null;
	}
	return ++switchSeq;
}

// 切换图片：先把下一张下载成 Blob，再交给组件 loadFile 本地切换；下载期间当前图继续可操作
async function switchImage(step) {
	const api = spRef.value;
	if (!api) return;
	currentImage = (currentImage + step + GALLERY_IMAGES.length) % GALLERY_IMAGES.length;
	const url = GALLERY_IMAGES[currentImage];
	const seq = cancelPendingSwitch();
	if (typeof window.fetch !== "function") {
		api.load(url);
		return;
	}
	switchAbort = typeof window.AbortController === "function" ? new window.AbortController() : null;
	try {
		const response = await window.fetch(url, switchAbort ? { signal: switchAbort.signal } : undefined);
		if (!response || !response.ok) throw new Error("HTTP " + (response ? response.status : ""));
		const blob = await response.blob();
		if (seq !== switchSeq) return;
		switchAbort = null;
		// 带原文件名转 File：服务器未返回准确 MIME 时，核心仍可按扩展名识别
		const fileName = url.split(/[?#]/)[0].split("/").pop() || "image";
		api.loadFile(typeof window.File === "function" ? new window.File([blob], fileName, { type: blob.type }) : blob);
	} catch (error) {
		if (seq !== switchSeq) return;
		switchAbort = null;
		api.load(url);
	}
}

/* 6. Demo UI 事件与挂载（仅演示页面使用：布局定位、滚动避让与生命周期，可删改） */

// 手机端预览在主图上下择优显示；PC 端位置由 CSS 控制
function positionZoom() {
	const zoom = zoomPopup.value;
	const host = magnifierHost.value;
	if (window.innerWidth > 760 || !zoom || !host) return;
	const rect = host.getBoundingClientRect();
	if (rect.bottom <= 0 || rect.top >= window.innerHeight || !rect.width || !rect.height) {
		zoom.classList.add("is-mobile-empty");
		return;
	}
	const gap = 10;
	const margin = 12;
	const buyBar = buyActions.value;
	const reserved = buyBar ? buyBar.offsetHeight : 0;
	const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
	const size = Math.min(Math.floor(rect.height), viewportWidth - 28);
	const above = Math.max(0, Math.floor(rect.top) - gap - margin);
	const below = Math.max(0, window.innerHeight - reserved - Math.ceil(rect.bottom) - gap - margin);
	const useBelow = below >= above;
	const boxSize = Math.max(0, Math.min(size, useBelow ? below : above));
	const top = useBelow ? Math.ceil(rect.bottom) + gap : Math.max(margin, Math.floor(rect.top) - boxSize - gap);
	if (boxSize !== zoomSize) {
		zoomSize = boxSize;
		zoom.style.setProperty("--zoom-size", boxSize + "px");
	}
	if (top !== zoomTop) {
		zoomTop = top;
		zoom.style.setProperty("--zoom-top", top + "px");
	}
	zoom.classList.toggle("is-mobile-empty", boxSize < 1);
}

function onWindowResize() {
	if (resizeFrame) return;
	resizeFrame = requestAnimationFrame(function () {
		resizeFrame = 0;
		syncStage();
	});
}

function onWindowScroll() {
	if (!zoomActive || scrollFrame || window.innerWidth > 760) return;
	scrollFrame = requestAnimationFrame(function () {
		scrollFrame = 0;
		if (zoomActive) positionZoom();
	});
}

onMounted(function () {
	zoomOptions = createPreviewOptions();
	window.addEventListener("resize", onWindowResize);
	window.addEventListener("scroll", onWindowScroll, { passive: true });
	// 组件通过 autoLoadImg 自行载图，首图尺寸由 loadImgEve 回调读取，这里直接生成参数挂载
	options.value = buildOptions(readStageSize());
});

onBeforeUnmount(function () {
	window.removeEventListener("resize", onWindowResize);
	window.removeEventListener("scroll", onWindowScroll);
	cancelPendingSwitch();
	hideZoomPopup();
	zoomOptions = null;
	if (resizeFrame) {
		cancelAnimationFrame(resizeFrame);
		resizeFrame = 0;
	}
	if (scrollFrame) {
		cancelAnimationFrame(scrollFrame);
		scrollFrame = 0;
	}
});
</script>

<style scoped>:global(:root){--ink:#13252f;--muted:#5f7482;--faint:#8ca0ad;--accent:#0e9bd1;--shadow:0 26px 70px rgba(10,79,110,.13);--line:rgba(13,90,122,.1);--accent-line:rgba(14,155,209,.18);--accent-border:#b3deef;--card-line:#fff;--card-bg:#fffffff2;--accent-deep:#0b6f96;--title:#1c4459;--body:#3f5a68;--copy:#4e6675;--soft:#6f8794;--label:#7a93a1;--surface:#e7f2f8;--radius:14px;--radius-sm:12px;--radius-pill:999px;--font-ui-compact:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;--font-display:Georgia,"Songti SC","STSong",serif}.shop-shell,.shop-shell :deep(*){box-sizing:border-box}:global(html){min-height:100%;scroll-behavior:smooth}:global(body){margin:0}.shop-shell{min-height:100vh;color:var(--ink);font:14px/1.65 -apple-system,BlinkMacSystemFont,Segoe UI,PingFang SC,Hiragino Sans GB,Microsoft YaHei,sans-serif;background:radial-gradient(900px 520px at 10% -10%,rgba(255,255,255,.96),transparent 62%),radial-gradient(760px 500px at 100% 2%,rgba(125,193,224,.32),transparent 62%),linear-gradient(180deg,#f4fafd,#e5f1f7);-webkit-font-smoothing:antialiased}.shop-shell button,.shop-shell input{font:inherit}.shop-page{width:98%;margin:0 auto;padding:22px 24px 32px}.shearphoto-demo-head{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"main actions" "nav nav";align-items:center;gap:14px 20px;color:#fff;padding:22px 26px;margin:0 0 20px;border-radius:16px;overflow:hidden;position:relative;background:linear-gradient(135deg,#0e9bd1,#0c88b8 55%,#0a7099);box-shadow:0 16px 34px #0e9bd140}.shearphoto-demo-head:before,.shearphoto-demo-head:after{content:"";position:absolute;border-radius:50%;background:#ffffff1f;pointer-events:none}.shearphoto-demo-head:before{width:220px;height:220px;top:-96px;right:16%}.shearphoto-demo-head:after{width:150px;height:150px;bottom:-74px;right:3%}.shearphoto-demo-head>div{position:relative;z-index:1}.shearphoto-demo-head-main{grid-area:main;display:flex;align-items:center;gap:14px;min-width:0}.shearphoto-demo-head-main>div{flex:1 1 auto;min-width:0}.shearphoto-demo-head-avatar{object-fit:cover;border-radius:50%;flex:none;width:56px;height:56px;background:#fff;border:2px solid #ffffffd9;box-shadow:0 8px 20px #075f8540}.shearphoto-demo-head h1{margin:0 0 6px;font-size:22px;letter-spacing:.4px;text-shadow:0 1px 2px #075f8533;text-wrap:balance}.shearphoto-demo-head p{color:#ffffffe6;margin:0;font-size:13px;overflow-wrap:anywhere;text-wrap:pretty}.shearphoto-demo-head p.shearphoto-demo-meta{color:#ffffffbf;margin-bottom:4px;font-size:12px}.shearphoto-demo-head p code{color:#fff;background:#ffffff2e;border-radius:4px;padding:1px 5px;font-size:12px;overflow-wrap:anywhere}.shearphoto-demo-head-actions{grid-area:actions;justify-self:end;align-self:center;flex:none;flex-wrap:wrap;max-width:100%;align-items:center;gap:10px;display:flex}.shearphoto-demo-link{color:#0e9bd1;background:#fff;border:1px solid #ffffffd9;border-radius:var(--radius-pill);flex:none;align-items:center;gap:10px;padding:9px 16px 9px 11px;text-decoration:none;transition:transform .2s,box-shadow .2s;display:inline-flex;box-shadow:0 10px 22px #075f8542}.shearphoto-demo-link:hover{color:#0b86b8;transform:translateY(-2px);box-shadow:0 14px 28px #075f8559}.shearphoto-demo-link:focus-visible{outline-offset:3px;outline:3px solid #ffffffa6}.shearphoto-demo-link-icon{background:#0e9bd11f;border-radius:50%;flex:none;justify-content:center;align-items:center;width:32px;height:32px;display:flex}.shearphoto-demo-link-text{flex-direction:column;line-height:1.25;display:flex}.shearphoto-demo-link-text strong{letter-spacing:.3px;font-size:14px;font-weight:700}.shearphoto-demo-link-text small{color:#0e9bd1;opacity:.78;letter-spacing:.3px;margin-top:2px;font-size:11px}.shearphoto-demo-link-arrow{opacity:.9;flex:none;transition:transform .2s}.shearphoto-demo-link:hover .shearphoto-demo-link-arrow{transform:translate(2px,-2px)}.shearphoto-demo-badge{color:#0e9bd1;background:#fff;border-radius:var(--radius-pill);flex:none;padding:4px 10px;font-size:12px;box-shadow:0 6px 14px #075f8524}.shearphoto-demo-head p.shearphoto-demo-switch{grid-area:nav;display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0;padding-top:12px;border-top:1px solid rgba(255,255,255,.22);min-width:0}.shearphoto-demo-head p a.shearphoto-demo-chip{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:5px 14px;color:#fff;font-size:13px;font-weight:600;line-height:1.4;text-decoration:none;background:#ffffff29;border:1px solid rgba(255,255,255,.42);border-radius:var(--radius-pill);box-shadow:0 6px 14px #075f8524;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:transform .2s,box-shadow .2s,background-color .2s,border-color .2s,color .2s}.shearphoto-demo-head p a.shearphoto-demo-chip:before{content:"";flex:none;width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.9}.shearphoto-demo-head p a.shearphoto-demo-chip:hover{color:#fff;background:#ffffff47;border-color:#ffffffc7;transform:translateY(-1px);box-shadow:0 10px 18px #075f853d}.shearphoto-demo-head p a.shearphoto-demo-chip[aria-current=page]{color:#0b86b8;background:#fff;border-color:#fff;box-shadow:0 8px 18px #075f8547}.author{background:radial-gradient(circle at 0 0,#3b82f61a,#0000 42%),linear-gradient(135deg,#f8fafc,#eef2f7);border:1px solid #fff;border-radius:var(--radius);flex-wrap:wrap;align-items:center;gap:12px 14px;margin-top:18px;padding:14px 16px;display:flex}.author-avatar{object-fit:cover;background:#fff;border:2px solid #fff;border-radius:50%;flex:none;width:56px;height:56px;box-shadow:0 6px 16px #0f172a2e}.author-info{min-width:0}.author-info h3{color:#1f2937;margin:0 0 4px;font-size:14px;font-weight:600}.author-info p{color:#6b7280;margin:0;font-size:12px}.author-name{color:#4b5563}.author-meta{text-align:right;flex-direction:column;flex:none;gap:4px;margin-left:auto;display:flex}.author-meta p{margin:0}.author-contact{color:#4b5563;font-size:12px}.author-copyright{color:#9ca3af;font-size:11px}.product{position:relative;display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:22px;align-items:start}.gallery-card,.product-card,.product-detail{border:1px solid var(--card-line);background:var(--card-bg);box-shadow:var(--shadow)}.gallery-card{position:relative;display:flex;flex-direction:column;grid-column:1;grid-row:1;min-width:0;padding:22px 28px;border-radius:var(--radius)}.gallery-card:before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.5),transparent 42%);border-radius:inherit;pointer-events:none}.gallery-head,.gallery-foot{position:relative;z-index:1}.gallery-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.eyebrow{margin:0;color:var(--accent);font:700 10px/1.3 var(--font-ui-compact);letter-spacing:.17em;text-transform:uppercase}.gallery-badge{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border:1px solid rgba(14,155,209,.24);border-radius:var(--radius-pill);color:var(--accent-deep);background:#eef8fdf2;font-size:11px;letter-spacing:.04em}.gallery-badge:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 3px #0e9bd126}.canvas-wrap,.taobao-zoom{border:5px solid var(--accent-border);border-radius:var(--radius)}.canvas-wrap{position:relative;z-index:2;display:flex;flex:1;flex-direction:column;justify-content:center;margin-top:14px;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.72),transparent 58%),linear-gradient(145deg,#dcecf4,#edf6fa)}.stage-inner{position:relative;width:100%}#shearphoto-magnifier{display:flex;justify-content:center;width:100%}#shearphoto-magnifier :deep(.shearphoto-widget){display:flex;justify-content:center;width:100%;max-width:100%}#shearphoto-magnifier :deep(.shearphoto-root){display:block;width:100%;height:auto;overflow:visible}#shearphoto-magnifier :deep(.shearphoto-selectbox){display:none}#shearphoto-magnifier :deep(.shearphoto-primary){display:flex;justify-content:center;float:none;width:100%}#shearphoto-magnifier :deep(.shearphoto-scope){float:none;margin:0 auto;border-radius:var(--radius);background:var(--surface);box-shadow:0 10px 22px #0a4e6e1f,inset 0 0 0 1px rgba(14,155,209,.28);overflow:hidden}#shearphoto-magnifier :deep(.shearphoto-movebox){pointer-events:none}#shearphoto-magnifier :deep(.shearphoto-dash){display:none}#shearphoto-magnifier :deep(.shearphoto-smallbox){border:0;box-shadow:none}.gallery-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:16px;padding:0 2px}.gallery-tip{display:flex;align-items:center;gap:8px;margin:0;color:#9f1d1d;font-size:14px}.gallery-tip:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--accent);flex:none}.detail-chips{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}.detail-chips span{padding:4px 9px;border:1px solid var(--line);border-radius:var(--radius-pill);color:var(--muted);background:#f5fbfee6;font-size:10px;white-space:nowrap}.info-column{display:flex;flex-direction:column;grid-column:2;grid-row:1 / span 2;align-self:start;position:sticky;top:16px;gap:18px;min-width:0}.product-card{display:flex;flex:1;flex-direction:column;padding:25px 27px 24px;border-radius:var(--radius)}.product-card h1{margin:10px 0 9px;font:400 clamp(30px,3vw,39px)/1.16 var(--font-display);letter-spacing:-.02em}.product-card h1 em{font-style:normal}.rating-row{display:flex;align-items:center;flex-wrap:wrap;gap:7px;color:var(--faint);font-size:11px}.stars{color:#ffbf0e;font-size:13px;letter-spacing:.08em}.dot{color:#9cb2bf}.price-row{display:flex;align-items:baseline;flex-wrap:wrap;gap:9px;margin:15px 0 13px}.price-row strong{font:400 32px/1 Georgia,Times New Roman,serif;letter-spacing:-.02em}.price-row strong small{margin-right:2px;font-size:17px;vertical-align:3px}.save-pill{padding:4px 9px;border-radius:var(--radius-pill);color:#fff;background:#ff7909;font-size:10px;font-weight:600;letter-spacing:.04em}.description{margin:0;color:var(--copy);font-size:13px;line-height:1.8}.feature-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:15px}.feature-list span{padding:5px 10px;border:1px solid var(--accent-line);border-radius:8px;color:#2f6a86;background:#eef7fcd9;font-size:11px}.product-specs{display:grid;gap:8px;margin-top:17px;padding-top:15px;border-top:1px solid var(--line)}.product-specs div{display:flex;align-items:baseline;gap:12px;font-size:12px}.product-specs span{flex:none;width:36px;color:var(--label)}.product-specs strong{color:var(--body);font-weight:400}.zoom-tip{display:flex;align-items:center;gap:10px;margin-top:auto;padding-top:18px;border-top:1px solid var(--line);color:var(--soft);font-size:11px;line-height:1.55}.zoom-tip-icon{display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;border:1px solid rgba(14,155,209,.28);border-radius:50%;color:var(--accent);background:#eef7fce6}.zoom-tip-icon svg{width:14px;height:14px}.zoom-tip strong{display:block;margin-bottom:1px;color:var(--body);font-weight:500;font-size:12px}.taobao-zoom{position:sticky;top:16px;grid-column:2;grid-row:1 / span 2;align-self:start;justify-self:start;z-index:30;width:clamp(320px,36vw,500px);max-width:calc(100% + 4px);aspect-ratio:1;margin:67px 0 0 -4px;background:var(--surface);overflow:hidden;visibility:hidden;pointer-events:none;box-shadow:0 10px 24px rgba(10,79,110,.16)}.taobao-zoom.is-ready{visibility:visible}#zoom-popup :deep(.shearphoto-external-preview){border-radius:0;box-shadow:none}#zoom-popup :deep(.shearphoto-external-preview) img{display:block}.load-error{display:flex;align-items:center;justify-content:center;min-height:280px;padding:24px;color:#a34a40;text-align:center;font-size:13px}.gallery-arrow{position:absolute;top:50%;z-index:35;display:inline-flex;align-items:center;justify-content:center;width:30px;height:50%;padding:0;border:0;color:#fff;background:transparent;cursor:pointer;transform:translateY(-50%);transition:transform .2s,color .2s;-webkit-tap-highlight-color:transparent;animation:gallery-arrow-breathe 2.8s ease-in-out infinite}.gallery-arrow:before{content:"";position:absolute;z-index:0;inset:0;background:var(--accent-border);clip-path:polygon(0 6%,100% 0,100% 100%,0 94%)}.gallery-arrow:focus-visible{outline:3px solid #0e9bd133;outline-offset:2px}.gallery-arrow:active{transform:translateY(-50%) scale(.96)}.gallery-arrow svg{position:relative;z-index:1;display:block;width:22px;height:22px;color:#fff;stroke-width:2.4;pointer-events:none;filter:drop-shadow(0 2px 5px rgba(10,79,110,.55));animation:gallery-arrow-nudge 1.8s ease-in-out infinite}.gallery-arrow-prev{left:-30px}.gallery-arrow-next{right:-30px}.gallery-arrow-next:before{clip-path:polygon(0 0,100% 6%,100% 94%,0 100%)}@keyframes gallery-arrow-breathe{0%,100%{filter:brightness(1)}50%{filter:brightness(1.04)}}@keyframes gallery-arrow-nudge{0%,100%{transform:translateX(2px)}50%{transform:translateX(-2px)}}.gallery-arrow-next svg{animation-direction:reverse}.gallery-arrow:hover,.gallery-arrow:hover svg{animation-play-state:paused}.product-detail{grid-column:1;grid-row:2;padding:26px 27px;border-radius:var(--radius)}.pd-head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px}.pd-head h2{margin:8px 0 0;font:400 clamp(24px,2.6vw,32px)/1.15 var(--font-display);letter-spacing:-.02em}.pd-head>div>p:last-child{max-width:640px;margin:9px 0 0;color:var(--muted);font-size:13px;line-height:1.8;text-wrap:pretty}.pd-head .gallery-badge{flex:none;margin-top:2px;border-color:#ffbf0e;color:#fff;background:#ff7909;font-size:13px;font-weight:700}.pd-head .gallery-badge:before{background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.35)}.pd-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(270px,.65fr);gap:24px;margin-top:20px}.pd-lead{margin:0;color:var(--copy);font-size:14px;line-height:1.9;text-wrap:pretty}.pd-highlights{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:18px}.pd-highlight,.pd-spec{border:1px solid var(--accent-line)}.pd-highlight{display:flex;flex-direction:column;padding:14px 14px 13px;border-radius:var(--radius);background:linear-gradient(145deg,#f7fcff,#eaf5fb)}.pd-highlight span{color:var(--accent);font:700 10px/1.3 var(--font-ui-compact);letter-spacing:.1em;text-transform:uppercase}.pd-highlight h3,.pd-spec h3{color:var(--title);font-size:14px;font-weight:600}.pd-highlight h3{margin:8px 0 5px}.pd-highlight p{margin:0;color:var(--muted);font-size:12px;line-height:1.75}.pd-spec{padding:17px 18px 16px;border-radius:16px;background:linear-gradient(160deg,#f7fcff,#e7f3fa)}.pd-spec h3{margin:0;letter-spacing:.04em}.pd-spec-list{display:grid;margin:11px 0 0}.pd-spec-list div{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:8px 0;border-top:1px solid var(--line);font-size:12px;line-height:1.6}.pd-spec-list dt{flex:none;color:var(--label)}.pd-spec-list dd{margin:0;color:var(--body);text-align:right}.pd-spec-note{margin:12px 0 0;padding-top:11px;border-top:1px solid var(--line);color:var(--soft);font-size:11px;line-height:1.75}.pd-story{margin-top:18px;padding-top:18px;border-top:1px solid rgba(14,155,209,.16);color:var(--body);font-size:14px;line-height:2;text-wrap:pretty}.pd-story p{margin:0 0 12px}.pd-story p:first-child{color:var(--title);font-size:15px}.pd-story p.story-dialogue{margin-bottom:6px;color:#4f6876}.pd-story p.story-punchline,.product-quote{border-left:3px solid var(--accent);border-radius:0 10px 10px 0;background:#eaf6fc}.pd-story p.story-punchline{margin:16px 0 0;padding:13px 16px;color:var(--title);font-weight:600}.pd-story+.pd-grid{margin-top:20px;padding-top:18px;border-top:1px solid var(--line)}.product-quote{margin:16px 0 0;padding:13px 15px;color:#2f6a86;font-size:12px;line-height:1.85}.buy-actions{--buy-pad:clamp(2px,.5vw,8px);--buy-font:clamp(12px,1.45vw,18px);--buy-tools-margin:clamp(4px,.7vw,12px);--buy-gap:clamp(2px,.5vw,8px);--buy-tool-font:clamp(10px,.9vw,12px);--buy-tool-icon:clamp(17px,2.2vw,24px);--buy-tool-size:clamp(23px,3.4vw,42px);display:flex;align-items:center;gap:0;margin-top:16px;margin-bottom:16px}.buy-tools{display:flex;align-items:center;flex:none;width:calc(var(--buy-tool-size) * 3 + var(--buy-gap) * 2);gap:var(--buy-gap);margin-right:var(--buy-tools-margin)}.buy-tools .buy-tool{display:flex;flex:0 0 var(--buy-tool-size);flex-direction:column;align-items:center;justify-content:center;gap:3px;height:auto;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--muted);font-size:var(--buy-tool-font);font-weight:500;line-height:1.2;cursor:pointer}.buy-tools .buy-tool svg{display:block;width:var(--buy-tool-icon);height:var(--buy-tool-icon);color:var(--accent-deep)}.buy-tools .buy-tool-icon{position:relative;display:inline-flex}.buy-tools .buy-tool-count{position:absolute;top:-5px;right:-7px;color:var(--accent-deep);font-size:11px;font-weight:700;font-style:normal;line-height:1}.buy-actions .buy-cart{border-radius:var(--radius-sm) 0 0 var(--radius-sm)}.buy-actions .buy-now{border-radius:0 var(--radius-sm) var(--radius-sm) 0}.buy-actions button{flex:1;height:var(--buy-height,44px);padding:0 var(--buy-pad);border-radius:var(--radius-sm);font-size:var(--buy-font);white-space:nowrap;font-weight:700;cursor:pointer;transition:filter .2s}.buy-cart,.buy-now{color:#fff;border:0;box-shadow:none}.buy-cart{background:linear-gradient(90deg,#f8d45a,#f4ae4b)}.buy-now{background:linear-gradient(90deg,#f48c3e,#f17237)}.buy-cart:hover,.buy-now:hover{filter:brightness(1.03)}.buy-actions button:focus-visible{outline:3px solid rgba(14,155,209,.35);outline-offset:2px}@media(max-width:1280px){.pd-grid{grid-template-columns:1fr;gap:18px}}@media(max-width:1120px){.pd-highlights{grid-template-columns:1fr}}@media(min-width:761px){.buy-actions{width:100%;max-width:520px;margin-left:auto;margin-right:auto}}@media(min-width:761px) and (max-width:950px){.buy-actions{--buy-pad:6px;--buy-font:clamp(14px,1.6vw,18px);--buy-tools-margin:0;--buy-gap:16px;--buy-tool-font:12px;--buy-tool-icon:22px;--buy-tool-size:38px;flex-wrap:wrap;gap:10px 0}.buy-tools{flex:0 0 100%}}@media(max-width:760px){.shop-page{padding:10px 4px 32px;padding-bottom:calc(96px + env(safe-area-inset-bottom))}.shearphoto-demo-head{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "actions" "nav";align-items:start;gap:12px;padding:16px 18px;border-radius:var(--radius-sm)}.shearphoto-demo-head-main{align-items:flex-start;gap:10px}.shearphoto-demo-head-actions{justify-self:stretch;justify-content:flex-start;align-self:start}.shearphoto-demo-head h1{font-size:19px}.shearphoto-demo-head:before{width:160px;height:160px;top:-80px;right:-30px}.shearphoto-demo-head:after{width:110px;height:110px;bottom:-60px;right:-10px}.shearphoto-demo-head-avatar{width:46px;height:46px}.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 6px;padding-top:10px}.shearphoto-demo-head p a.shearphoto-demo-chip{min-height:30px;padding:4px 10px;font-size:12px;gap:5px}.author{gap:12px;margin-top:14px;padding:12px}.author-avatar{width:48px;height:48px}.taobao-zoom{position:fixed;top:var(--zoom-top,12px);left:50%;grid-column:auto;grid-row:auto;width:var(--zoom-size,0);max-width:none;height:var(--zoom-size,0);margin:0;aspect-ratio:auto;transform:translateX(-50%)}.taobao-zoom.is-mobile-empty{visibility:hidden}.product{grid-template-columns:1fr}.gallery-card{display:block;padding:14px 16px}.info-column{gap:16px}.gallery-foot{align-items:flex-start;flex-direction:column;gap:9px;padding:0}.detail-chips{justify-content:flex-start}.product-card,.product-detail{padding:20px 18px}.gallery-arrow{width:20px}.gallery-arrow-prev{left:-20px}.gallery-arrow-next{right:-20px}.gallery-arrow svg{width:16px;height:16px}.pd-head{flex-direction:column;gap:10px}.pd-head .gallery-badge{margin-top:0}.pd-spec{padding:15px 15px 14px}.pd-story{margin-top:15px;padding-top:15px;font-size:13px;line-height:1.9}.pd-story p:first-child{font-size:14px}.product .info-column,.product .product-detail{grid-column:1;grid-row:auto}.product .info-column{position:static;top:auto;align-self:stretch}.buy-actions{--buy-height:46px;--buy-pad:6px;--buy-font:18px;--buy-tools-margin:8px;--buy-gap:6px;--buy-tool-font:12px;--buy-tool-icon:22px;--buy-tool-size:36px;position:fixed;left:0;right:0;bottom:0;z-index:40;margin:0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));background:rgba(247,252,254,.96);border-top:1px solid rgba(14,155,209,.22);box-shadow:0 -10px 26px rgba(10,79,110,.22),0 -2px 6px rgba(10,79,110,.14);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}}@media(max-width:380px){.buy-actions{--buy-tool-size:32px;--buy-tool-icon:20px;--buy-tool-font:11px;--buy-gap:4px;--buy-tools-margin:4px;--buy-font:16px;--buy-pad:4px}.shearphoto-demo-head p.shearphoto-demo-switch{gap:8px 5px}.shearphoto-demo-head p a.shearphoto-demo-chip{padding:4px 8px}}@media(prefers-reduced-motion:reduce){.gallery-arrow,.gallery-arrow svg{animation:none}}</style>
