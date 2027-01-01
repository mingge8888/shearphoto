export interface shearphotoresult {
	ImgUrl: string;
	ImgName: string;
	ImgWidth: number;
	ImgHeight: number;
}

/** 最终提交内容，beforeSubmit 的参数，和后端收到的字段一一对应 */
export interface shearphotosubmitdata extends Record<string, unknown> {
	/** 裁剪后的图片 Blob；多尺寸时为按 saveImgDimension 顺序排列的 Blob 数组，可替换成自己处理过的图片再上传 */
	upImg?: Blob | Blob[];
}

/** 选图入口配置：show 控制显隐，text 控制按钮文案 */
export interface shearphotoentryconfig {
	/** 是否显示该入口，默认 true */
	show?: boolean;
	/** 按钮文案；不传时使用默认文案 */
	text?: string;
}

/** 相册项：src 是列表里显示的缩略图，url 是点击后载入的原图地址，可传函数或 Promise 按需取值 */
export interface shearphotoalbumitem {
	/** 列表缩略图地址 */
	src: string;
	/** 点击后载入的原图地址；不传时使用 src；支持函数或 Promise 按需返回 */
	url?: string | (() => string | Promise<string>);
}

/** 相册配置：list 为相册数据，show / text / title 控制入口显隐、按钮文案和弹窗标题 */
export interface shearphotoalbumconfig {
	/** 相册图片列表 */
	list: shearphotoalbumitem[];
	/** 是否显示相册入口，默认 true */
	show?: boolean;
	/** 相册按钮文案，默认 "相册选取" */
	text?: string;
	/** 相册弹窗标题，默认 "点击图片即可载入截图"；传空字符串可留空 */
	title?: string;
}

/** 运行时导入相册的配置 */
export interface shearphotoimportalbumoptions {
	/** replace：覆盖导入，用新列表替换现有相册（默认）；append：全新导入，追加到现有相册后面 */
	mode?: "replace" | "append";
	/** 相册按钮文案；不传沿用当前值 */
	text?: string;
	/** 相册弹窗标题；不传沿用当前值，传空字符串可留空 */
	title?: string;
	/** 是否显示相册入口；不传沿用当前值 */
	show?: boolean;
}

/** 插件顶部提示的原有样式类型 */
export type shearphototiptype = "info" | "success" | "wait" | "error";

/** showTip 的可选配置 */
export interface shearphototipoptions {
	/** 提示类型，默认 info；对应插件原有的图标和配色 */
	type?: shearphototiptype;
	/** 自动收起时间（毫秒）；0 或不传表示常驻，需要调用 hideTip */
	duration?: number;
	/** 自定义背景色，传入后覆盖 type 的默认背景 */
	background?: string;
	/** 自定义文字色，传入后覆盖 type 的默认文字色 */
	color?: string;
}

/** 载入 / 保存失败时 fail 收到的错误对象 */
export interface shearphotoerror {
	/** load：载入图片失败；save：保存截图失败 */
	type: "load" | "save";
	/** 稳定的错误码，见官方手册“fail”错误码表 */
	code: string;
	/** 直接展示给用户的错误提示 */
	message: string;
	/** 原始错误信息：Error、图片地址、后端响应等，可能为 null */
	detail: unknown;
}

/** 截图框变化时传给 cropChange 的截框信息：坐标相对图片显示区域，宽高含边框 */
export interface shearphotocropbox {
	left: number;
	top: number;
	width: number;
	height: number;
}

/** 图片包：Blob 仍是 Blob、URL 仍是地址字符串；base64 会转为 Blob，不保留原字符串 */
export type shearphotoimagepackage = Blob | string | false;

/** 截图框变化时传给 cropChange 的图片信息：cropX/cropY 是画布要剪的起点，cropWidth/cropHeight 是画布原生裁剪宽高 */
export interface shearphotocropimage {
	/** 剪裁原生最大档的宽 */
	cropWidth: number;
	/** 剪裁原生最大档的高 */
	cropHeight: number;
	/** 画布要剪的 x 值 */
	cropX: number;
	/** 画布要剪的 y 值 */
	cropY: number;
	/** 画布基准图的宽 */
	originalWidth: number;
	/** 画布基准图的高 */
	originalHeight: number;
	/** 当前特效标识；未使用特效时为 "" */
	effectName: string;
	/** 当前旋转角度：0 / 90 / 180 / 270 */
	rotate: number;
	/** 当前预览图的原始包：特效生效时为当前特效结果 Blob；切回原图后恢复导入时的预览包 */
	previewPackage: shearphotoimagepackage;
	/** 当前原图的原始包：压缩前是 Blob / File 时返回原对象，地址导入时返回原 URL 字符串；base64 会转为 Blob，不保留原字符串；没有独立原图时与 previewPackage 相同 */
	originalPackage: shearphotoimagepackage;
}

export interface shearphotooptions {
	/** 运行时模块目录：effects / gif / heic / ua / worker / lang 所在目录；默认 "shearphoto-plugin"（相对核心 JS 所在目录解析），可写根路径或 CDN 地址 */
	pluginUrl?: string;
	/** 是否在第一次 init 时把内置样式注入 <style>；页面已自行引入样式时可传 false；默认 true */
	injectCss?: boolean;
	uploadUrl?: string;
	/** 保存截图 Ajax 上传超时（毫秒），默认 90000（90 秒）；0 表示不超时；仅后端上传模式生效 */
	saveTimeout?: number;
	/** 初始界面语言，默认中文；可传内置语言代码（如 "en"）、已注册语言代码，或外挂语言包地址（如 "./js/xx.mjs" / "https://.../xx.mjs"，相对路径按当前页面地址解析）；加载失败回退中文 */
	lang?: string;
	/** 脱离后端：true 时截图不发送后端，直接生成本地 Blob 地址并照常触发 beforeSubmit、complete；默认 false */
	localSave?: boolean;
	extraParams?: shearphotosubmitdata | false;
	beforeSubmit?: (postData: shearphotosubmitdata, instance: shearphotoinstance) => boolean | shearphotosubmitdata | void;
	/** 导入图片加载完成后触发 `(image, event)`，可读取图片尺寸或更新界面；也可用 `photo.on("loadImgEve", fn)` 订阅 */
	loadImgEve?: (image: HTMLImageElement, event: Event) => void;
	/** 图片在截图区显示后的钩子：image 是当前显示的图片（开启 loadImgZip / 双图模式时为预览图，原图取 cropChange 的 image.originalPackage）；返回 false 可中止本次加载 */
	afterLoad?: (image: HTMLImageElement, instance: shearphotoinstance) => boolean | void;
	/** 截图框变化钩子：拖动、拉伸、缩放、旋转、布局变化、切换特效 / 恢复原图、修改比例时触发 */
	cropChange?: (crop: shearphotocropbox, image: shearphotocropimage) => void;
	/** 放大镜模式下进入图片实际可见区域时触发 `(event, instance)`；刷新恢复等场景 event 可能为 undefined；也可用 `photo.on("magnifierHoverIn", fn)` 订阅 */
	magnifierHoverIn?: (event: Event | undefined, instance: shearphotoinstance) => void;
	/** 放大镜模式下离开图片实际可见区域时触发 `(event, instance)`；部分清理路径 event 可能为 undefined；也可用 `photo.on("magnifierHoverOut", fn)` 订阅 */
	magnifierHoverOut?: (event: Event | undefined, instance: shearphotoinstance) => void;
	/** 载入图片失败或保存截图失败时触发，返回值会被忽略 */
	fail?: (error: shearphotoerror, instance: shearphotoinstance) => void;
	/** 保存成功后触发 `(serverdata)`，serverdata 为结果数组；返回 `false` 可跳过内置完成界面；也可初始化后赋值 `photo.complete` 或 `photo.on("complete", fn)` 订阅 */
	complete?: (serverdata: shearphotoresult[]) => boolean | void;
	/** 初始化完成时触发（`init` 返回前），参数是当前实例；也可用 `photo.on("ready", fn)` 订阅（需在 `init` 前注册） */
	ready?: (instance: shearphotoinstance) => void;
	/** PC 编辑区宽度；可写数字、百分比或 "auto"，百分比以挂载容器宽度为基准，"auto" 等价 "100%" */
	scopeWidth?: number | string;
	/** PC 编辑区高度；百分比或 "auto" 取当前截图区实际宽度的百分比；sh 与 scopeWidth 都为固定数值时按 sh/sw 比例换算；sh 固定而 width 为百分比 / "auto" 时直接取 sh 值 */
	scopeHeight?: number | string;
	/** [宽高比, 截框初始宽, 截框初始高]；宽/高可传 "37%" 表示截图区宽度的 37%，并随截图区宽度响应式变化；第一项为 0 表示自由比例、第三项高度生效；比例不为 0 时高度按宽度换算，第三项无效 */
	proportional?: (number | string)[];
	min?: number;
	max?: number | "auto";
	mobile?: boolean;
	/** 触发移动端布局的视口宽度阈值（像素），默认 760 */
	mobileBreakpoint?: number;
	/** 强制设备：默认 "auto" 按视口宽度自动判断；"mobile" 强制手机端；"pc" 强制 PC 端；强制值优先于 mobile: false，视口变化不再切换布局 */
	forceDevice?: "auto" | "mobile" | "pc";
	/** 移动端是否允许拉伸截框；默认 false：8 个拉伸手柄消失，截框只能整体拖动；true 显示手柄；"auto" 跟随全局 isStretchCrop；不影响双指缩放，双指缩放由 mobilePinch 控制 */
	mobileIsStretchCrop?: boolean | "auto";
	/** 移动端截框是否圆形显示；默认 "auto" 跟随全局 roundCrop，显式 true/false 时移动端优先 */
	mobileRoundCrop?: boolean | "auto";
	/** 移动端是否启用双指缩放截框；默认 true */
	mobilePinch?: boolean;
	/** 是否启用触摸操作；默认 true，设为 false 后禁用所有触摸/手势操作，鼠标操作不受影响；与静态接口 isTouch() 无关 */
	isTouch?: boolean;
	/** 移动端编辑区宽度；与 scopeWidth 完全同一套逻辑，默认 "100%"，只影响移动端 */
	mobileScopeWidth?: number | string;
	/** 移动端编辑区高度；与 scopeHeight 完全同一套逻辑，默认 "100%"，只影响移动端 */
	mobileScopeHeight?: number | string;
	/** 移动端专用预览：默认 false 关闭移动端预览；"auto" 或 true 跟随全局 preview；也可写数字 / 百分比 / [宽, 高] / 数组，规则与 preview 一致 */
	mobilePreview?: "auto" | true | false | number | string | Array<number | string | [number | string, number | string]>;
	/** 遮罩背景色，支持 CSS 颜色，默认 "#000"；false、空字符串或 "transparent" 关闭遮罩并清除阴影 CSS */
	maskBgColor?: string | false;
	/** 遮罩透明度，范围 0~1，默认 0.7，与颜色自带透明度相乘；0 关闭遮罩并清除阴影 CSS */
	maskBgOpacity?: number;
	/** 截框内背景颜色；默认空字符串无颜色；支持带透明度的 CSS 颜色，如 "rgba(255,0,0,0.3)"、"#ff000080" */
	cropBgColor?: string | false;
	/** 选图区与截图区的背景样式；true（默认）使用内置棋盘格，false 或 "none" 清空背景，字符串按 CSS background 写法设置颜色、图片或渐变 */
	bgStyle?: string | boolean;
	/** 截框边框：0 为动态边框（默认），大于 0 为静态边框粗细，false 关闭边框 */
	cropBorder?: number | false;
	/** 8 个拉伸手柄的宽高（不含 1px 描边）：数字为正方形，[宽, 高] 分别设置；上/下中点横放、左/右中点自动竖放（宽高对调）；圆形截框下保持原宽高，圆角半径按含 1px 描边的外框短边一半计算（min(宽, 高) / 2 + 1px）；默认 [8, 8] */
	cropHandleSize?: number | [number, number];
	/** 静态边框样式，cropBorder > 0 时生效，默认 "solid" */
	cropBorderStyle?: string;
	/** 静态边框颜色，cropBorder > 0 时生效，默认 "#FFF" */
	cropBorderColor?: string;
	saveImgQuality?: number;
	selectImgSize?: number;
	/** 保存输出格式："auto" 跟随源格式；"jpg"/"png" 全部强制（"jpeg" 等同 "jpg"）；也支持 { gif: "jpg", "*": "auto" } 按源格式映射，"*" 表示其它未列出的格式（可写 "auto" 跟随系统）；默认 "auto" */
	saveImgType?: "auto" | "jpg" | "jpeg" | "png" | { [sourceType: string]: "auto" | "jpg" | "jpeg" | "png" };
	/** 允许导入的图片类型；默认全部已支持类型，内置选图 accept 会自动跟随；false 表示不启用自定义扩展名白名单（仍校验图片类型） */
	imageTypes?: string[] | string | false;
	/** 从 imageTypes 中排除的类型，如 ["gif"]；排除后内置选图、loadFile、run 都不允许该类型 */
	excludeImageTypes?: string[] | string | false;
	/** 输出尺寸上限数组；每项对应一张图的宽和高上限，0 表示该张不限制；数组写几项就输出几张（不限数量），例如 [250, 100, 50, 40] 输出 4 张；传数字等同只输出一张，如 200 等同 [200]；逗号分隔字符串如 "250,100,50" 等同 [250, 100, 50]；裁剪模式必填，mode: "magnifier" 可省略 */
	saveImgDimension?: number[] | number | string;
	/** 是否启用截图左侧特效栏（PC）；false 时移除特效栏，仍可通过外部 API 调用特效；默认 true */
	isEffects?: boolean;
	/** 移动端是否启用截图左侧特效栏：auto 跟随 isEffects，false 关闭，true 启用；默认 "auto" */
	mobileIsEffects?: boolean | "auto";
	/** 特效栏宽度：默认 "auto"，不写固定宽度、由内容自动撑开（不是 100%）；数字为像素，百分比以挂载容器宽度为基准；上限为挂载容器宽度的 20%，过窄时标题和特效名省略，不溢出截图区 */
	effectsWidth?: number | string;
	/** 载入前压缩大图：[最大边, 质量]；false 不压缩；默认 [1200, 0.9] */
	loadImgZip?: [number, number] | false;
	/** 初始化后自动加载的图片地址（如 "./xxx.jpg"）；受 isExternalApiTip 管制：默认 false 时静默载入且成功进入截图区后才显示，失败回到初始界面；true 时按普通外部接口显示提示；默认 "" */
	autoLoadImg?: string;
	/** 最大档基准：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸 */
	baseTier?: "output" | "native";
	/** 保存静态图时特效与基准档裁剪顺序："crop-first"（默认）先裁基准档再加特效；"effect-first" 先对整张原图加特效再裁基准档 */
	effectCropOrder?: "crop-first" | "effect-first";
	/** 拍摄照片入口：false 隐藏；字符串显示入口并修改按钮文案；对象同时设置显隐和文案 */
	camera?: boolean | string | shearphotoentryconfig;
	/** 选择图片入口：false 隐藏；字符串显示入口并修改按钮文案；对象同时设置显隐和文案 */
	selectImage?: boolean | string | shearphotoentryconfig;
	/** 导入图片后删除底部工具栏的“重新选择”“保存截图”按钮节点（含外层容器），默认 false */
	hideSaveAndAgain?: boolean;
	/** 导入图片后删除底部工具栏的左右旋转按钮和缩放条节点，默认 false */
	hideRotateAndZoom?: boolean;
	/** 即时预览尺寸：数字/百分比为正方形，[宽, 高] 为矩形，数组为多张预览；可直接传单个数字或百分比表示一张预览；宽高百分比都按挂载容器宽度计算；false 关闭；默认 [150] */
	preview?: number | string | Array<number | string | [number | string, number | string]> | false;
	/** 工作模式："crop"（默认）正常裁剪；"magnifier" 为商品主图放大镜模式：主图区域默认不设置光标，鼠标移入或单指触摸显示截框并实时跟随，移出/抬指隐藏 */
	mode?: "magnifier" | "crop";
	/** 各模式主图与截框区域默认鼠标光标：值支持 CSS cursor 字符串，空字符串表示不设置光标；默认 { crop: "move", magnifier: "" } */
	cursor?: { crop?: string; magnifier?: string };
	/** 右侧预览图来源："preview"（默认）使用当前编辑预览图；"original" 优先使用原图（有生效特效时仍显示特效图） */
	previewSource?: "preview" | "original";
	/** 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；默认 false */
	previewRound?: boolean;
	/** 移动端预览是否圆形显示；默认 "auto" 跟随全局 previewRound，显式 true/false 时移动端优先 */
	mobilePreviewRound?: boolean | "auto";
	/** 是否允许拖动 8 个手柄拉伸截框；false 时 8 个拉伸手柄消失，截框只能整体拖动；默认 true */
	isStretchCrop?: boolean;
	/** 截框是否圆形显示；圆形时四角手柄沿圆角/椭圆边缘调整位置（8 个拉伸手柄仍保留），比例非 1:1 时为椭圆；默认 false */
	roundCrop?: boolean;
	/** 外部接口操作时是否显示顶部 tip 提示；默认 false：外部接口不显示提示，外部图片导入（run / loadFile）与 autoLoadImg 载入期间隐藏组件、载入截图区后再显示，加载成功时只收起仍在显示的内部加载/等待提示；错误仍通过 fail/回调返回；内置界面操作与显式 showTip()/hideTip() 不受影响 */
	isExternalApiTip?: boolean;
	/** 拖动或拉伸截框时大图是否跟随移动；默认 true */
	traverse?: boolean;
	/** 相册数据；也可用 { list, text, title, show } 同时配置数据、按钮文案、弹窗标题和显隐 */
	album?: shearphotoalbumitem[] | shearphotoalbumconfig | false;
	[key: string]: unknown;
}

export interface shearphotoexternalpreviewoptions {
	/** 外部预览容器：DOM 元素、元素 id 或 CSS 选择器 */
	container: string | HTMLElement;
	/** 预览外框宽度：像素数、纯数字串、百分比或 "auto"；缺省/auto 铺满容器 */
	width?: number | string;
	/** 预览外框高度：像素数、纯数字串、百分比或 "auto"；缺省/auto 铺满容器 */
	height?: number | string;
	/** 图源：preview 用当前编辑预览图，original（默认）优先原图、有生效特效时仍显示特效图 */
	previewSource?: "preview" | "original";
}

export interface shearphotoinstance {
	destroy(): void;
	/** 保存成功回调；可在初始化后赋值，返回 false 可跳过内置完成界面 */
	complete?: (serverdata: shearphotoresult[]) => boolean | void;
	run(url: string, callback?: (image: HTMLImageElement | false) => void): boolean;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
	Zoom(factor: number): boolean;
	ApplyEffect(name: string): boolean;
	Rotate(direction: "left" | "right"): void;
	/** 保存截图；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址 */
	SendServer(postData?: Record<string, unknown>, uploadUrl?: string): void;
	/** 导入相册：默认覆盖现有相册，mode: "append" 时追加；返回是否导入成功 */
	ImportAlbum(album: shearphotoalbumitem[] | shearphotoalbumconfig | false, options?: shearphotoimportalbumoptions): boolean;
	again(): void;
	/** 修改截框比例：数字只改比例（沿用当前宽度），数组与 init.proportional 同一套参数；返回是否有变化 */
	SetProportional(value: number | (number | string)[]): boolean;
	/** 同步修改 scopeWidth / scopeHeight / mobileScopeWidth / mobileScopeHeight 四个尺寸参数，支持像素、百分比和 "auto"；参数非法、未初始化或已销毁时返回 false */
	setScope(width: number | string, height: number | string): boolean;
	/** 解除 setScope 覆盖，恢复初始化时的四个尺寸配置 */
	setScope(reset: false): boolean;
	/** 外部预览：传配置创建/更新；单参数 delete/hide/show 只控制第一条外部预览，传两个参数时只控制指定容器对应的预览 */
	preview(options: shearphotoexternalpreviewoptions | "delete" | "hide" | "show"): boolean;
	preview(container: string | HTMLElement, action: "delete" | "hide" | "show"): boolean;
	/** 呼起或更新插件原有的顶部提示；未初始化或已销毁时返回 false */
	showTip(text: string | number, options?: shearphototipoptions | number): boolean;
	/** 关闭 showTip 呼起的顶部提示；没有可关闭的提示时返回 false */
	hideTip(): boolean;
	/** 插件加载完毕时触发，参数是当前实例（需在 init 之前注册） */
	on(name: "ready", callback: (instance: shearphotoinstance) => void): shearphotoinstance;
	/** 保存成功后触发，参数是结果数组 `(serverdata)`（后端返回或 `localSave: true` 本地保存结果） */
	on(name: "complete", callback: (serverdata: shearphotoresult[]) => void): shearphotoinstance;
	/** 截图框变化时触发：拖动、拉伸、缩放、旋转、切换特效 / 恢复原图、修改比例、布局变化都会通知截框与图片信息 */
	on(name: "cropChange", callback: (crop: shearphotocropbox, image: shearphotocropimage) => void): shearphotoinstance;
	/** 放大镜模式下进入图片实际可见区域时触发，参数 `(event, instance)` */
	on(name: "magnifierHoverIn", callback: (event: Event | undefined, instance: shearphotoinstance) => void): shearphotoinstance;
	/** 放大镜模式下离开图片实际可见区域时触发，参数 `(event, instance)` */
	on(name: "magnifierHoverOut", callback: (event: Event | undefined, instance: shearphotoinstance) => void): shearphotoinstance;
	/** 载入图片或保存截图失败时触发，参数与 fail 选项一致 */
	on(name: "fail", callback: (error: shearphotoerror, instance: shearphotoinstance) => void): shearphotoinstance;
	/** 导入图片加载完成后触发，参数 `(image, event)` */
	on(name: "loadImgEve", callback: (image: HTMLImageElement, event: Event) => void): shearphotoinstance;
	/** 图片载入并在截图区显示后触发；只做通知，返回 false 中止本次加载 */
	on(name: "afterLoad", callback: (image: HTMLImageElement, instance: shearphotoinstance) => boolean | void): shearphotoinstance;
	/** 提交前触发，可直接修改 postData；返回 false 取消提交 */
	on(name: "beforeSubmit", callback: (postData: shearphotosubmitdata, instance: shearphotoinstance) => boolean | void): shearphotoinstance;
	/** 解绑事件：只传事件名时移除该事件的全部监听器；传入 callback 时移除该回调的所有登记；返回实例本身 */
	off(name: string): shearphotoinstance;
	off(name: string, callback: (...args: any[]) => any): shearphotoinstance;
	/** 切换当前实例语言：支持语言代码或外挂语言包地址，按需加载，加载完只刷新该实例；成功 resolve true */
	setLang(code: string): Promise<boolean>;
	[key: string]: unknown;
}

export interface shearphotoexpose {
	readonly instance: shearphotoinstance | null;
	/** 保存截图；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址 */
	save(postData?: Record<string, unknown>, uploadUrl?: string): void;
	load(url: string, callback?: (image: HTMLImageElement | false) => void): boolean;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
	/** 导入相册：默认覆盖现有相册，mode: "append" 时追加；返回是否导入成功 */
	importAlbum(album: shearphotoalbumitem[] | shearphotoalbumconfig | false, options?: shearphotoimportalbumoptions): boolean;
	zoom(factor: number): boolean;
	applyEffect(name: string): boolean;
	rotate(direction: "left" | "right"): void;
	again(): void;
	setProportional(value: number | (number | string)[]): boolean;
	/** 同步修改 scopeWidth / scopeHeight / mobileScopeWidth / mobileScopeHeight 四个尺寸参数，支持像素、百分比和 "auto"；参数非法、未初始化或已销毁时返回 false */
	setScope(width: number | string, height: number | string): boolean;
	/** 解除 setScope 覆盖，恢复初始化时的四个尺寸配置 */
	setScope(reset: false): boolean;
	/** 外部预览：传配置创建/更新；单参数 delete/hide/show 只控制第一条外部预览，传两个参数时只控制指定容器对应的预览 */
	preview(options: shearphotoexternalpreviewoptions | "delete" | "hide" | "show"): boolean;
	preview(container: string | HTMLElement, action: "delete" | "hide" | "show"): boolean;
	showTip(text: string | number, options?: shearphototipoptions | number): boolean;
	hideTip(): boolean;
	/** 切换当前实例语言：支持语言代码或外挂语言包地址，按需加载，加载完只刷新该实例；成功 resolve true */
	setLang(code: string): Promise<boolean>;
}

/** 确保特效引擎就绪，返回 Promise */
export declare function loadEffects(): Promise<unknown>;
/** 等待设备检测就绪；首次准确判断前先 await loadUA() */
export declare function loadUA(): Promise<unknown>;
/** 设备信息：type 为设备类型（mobile / tablet 等），model / vendor 可能为 undefined */
export interface shearphotodeviceinfo {
	type?: string;
	model?: string;
	vendor?: string;
}
/** 获取设备信息对象；就绪前返回 null，首次准确获取前先 await loadUA() */
export declare function deviceInfo(): shearphotodeviceinfo | null;
/** 是否支持触控；带触摸屏的 PC 也会返回 true；就绪前返回 false */
export declare function isTouch(): boolean;
/** 是否手机（平板 / iPad 为 false）；就绪前返回 false */
export declare function isMobile(): boolean;
/** 是否 iPad；就绪前返回 false */
export declare function isIPad(): boolean;
/** 注册语言字典：组件挂载前即可调用，核心加载后会在 init 之前写入 */
export declare function addLang(code: string, dict: Record<string, string>): Record<string, string>;
/** 预加载语言包：支持内置语言代码、已注册语言代码或外挂语言包地址（相对路径按当前页面地址解析）；加载失败 reject */
export declare function loadLang(code: string): Promise<unknown>;
/** 返回已注册语言代码列表，至少包含 "zh" */
export declare function langs(): string[];
