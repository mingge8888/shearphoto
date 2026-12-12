import type { DefineComponent, Plugin } from "vue";

export interface ShearPhotoResult {
	ImgUrl: string;
	ImgName: string;
	ImgWidth: number;
	ImgHeight: number;
}

/** 最终提交内容，beforeSubmit 的参数，和后端收到的字段一一对应 */
export interface ShearPhotoSubmitData extends Record<string, unknown> {
	/** 裁剪后的图片 Blob；多尺寸时为按 outputSizes 顺序排列的 Blob 数组，可替换成自己处理过的图片再上传 */
	upImg?: Blob | Blob[];
}

/** 选图入口配置：show 控制显隐，text 控制按钮文案 */
export interface ShearPhotoEntryConfig {
	/** 是否显示该入口，默认 true */
	show?: boolean;
	/** 按钮文案；不传时使用默认文案 */
	text?: string;
}

/** 相册项：src 是列表里显示的缩略图，url 是点击后载入的原图地址，可传函数或 Promise 按需取值 */
export interface ShearPhotoAlbumItem {
	/** 列表缩略图地址 */
	src: string;
	/** 点击后载入的原图地址；不传时使用 src；支持函数或 Promise 按需返回 */
	url?: string | (() => string | Promise<string>);
}

/** 相册配置：list 为相册数据，show / text / title 控制入口显隐、按钮文案和弹窗标题 */
export interface ShearPhotoAlbumConfig {
	/** 相册图片列表 */
	list: ShearPhotoAlbumItem[];
	/** 是否显示相册入口，默认 true */
	show?: boolean;
	/** 相册按钮文案，默认 "相册选取" */
	text?: string;
	/** 相册弹窗标题，默认 "点击图片即可载入截图"；传空字符串可留空 */
	title?: string;
}

/** 运行时导入相册的配置 */
export interface ShearPhotoImportAlbumOptions {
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
export type ShearPhotoTipType = "info" | "success" | "wait" | "error";

/** showTip 的可选配置 */
export interface ShearPhotoTipOptions {
	/** 提示类型，默认 info；对应插件原有的图标和配色 */
	type?: ShearPhotoTipType;
	/** 自动收起时间（毫秒）；0 或不传表示常驻，需要调用 hideTip */
	duration?: number;
	/** 自定义背景色，传入后覆盖 type 的默认背景 */
	background?: string;
	/** 自定义文字色，传入后覆盖 type 的默认文字色 */
	color?: string;
}

/** 载入 / 保存失败时 onError 收到的错误对象 */
export interface ShearPhotoError {
	/** load：载入图片失败；save：保存截图失败 */
	type: "load" | "save";
	/** 稳定的错误码，见官方手册“onError”错误码表 */
	code: string;
	/** 直接展示给用户的错误提示 */
	message: string;
	/** 原始错误信息：Error、图片地址、后端响应等，可能为 null */
	detail: unknown;
}

export interface ShearPhotoOptions {
	relativeUrl: string;
	uploadUrl?: string;
	/** 脱离后端：true 时截图不发送后端，直接生成本地 Blob 地址并触发 complete；默认 false */
	localSave?: boolean;
	extraParams?: ShearPhotoSubmitData | false;
	beforeSubmit?: (postData: ShearPhotoSubmitData, instance: ShearPhotoInstance) => boolean | ShearPhotoSubmitData | void;
	afterLoad?: (image: HTMLImageElement, instance: ShearPhotoInstance) => HTMLImageElement | Blob | File | string | false | void;
	/** 载入图片失败或保存截图失败时触发，返回值会被忽略 */
	onError?: (error: ShearPhotoError, instance: ShearPhotoInstance) => void;
	complete?: (serverdata: ShearPhotoResult[]) => void;
	scopeWidth?: number | string;
	scopeHeight?: number | string;
	/** [宽高比, 截框初始宽, 截框初始高]；宽/高可传 "37%" 表示截图区宽度的 37%，并随截图区宽度响应式变化；设置比例后高度按宽度自动换算，第三项高度无效 */
	proportional?: (number | string)[];
	Min?: number;
	Max?: number | "auto";
	mobile?: boolean;
	mobileBreakpoint?: number;
	/** 移动端是否允许拉伸截框；默认 false：8 个拉伸手柄消失，截框只能整体拖动；true 显示手柄；"auto" 跟随全局 allowResize；不影响双指缩放，双指缩放由 mobilePinch 控制 */
	mobileAllowResize?: boolean | "auto";
	/** 移动端截框是否圆形显示；默认 "auto" 跟随全局 roundCrop，显式 true/false 时移动端优先 */
	mobileRoundCrop?: boolean | "auto";
	/** 移动端是否启用双指缩放截框；默认 true */
	mobilePinch?: boolean;
	mobileScopeWidth?: number;
	mobileScopeHeight?: number;
	mobileEffectsHeight?: number;
	mobilePreview?: boolean;
	backgroundColor?: string;
	backgroundOpacity?: number;
	Border?: number;
	BorderStyle?: string;
	BorderColor?: string;
	HTML5Quality?: number;
	HTML5FilesSize?: number;
	/** 保存输出格式："auto" 跟随源格式；"jpg"/"png" 全部强制；也支持 { gif: "jpg", "*": "auto" } 按源格式映射，"*" 表示其它未列出的格式（可写 "auto" 跟随系统）；默认 "auto" */
	saveImgType?: "auto" | "jpg" | "png" | { [sourceType: string]: "auto" | "jpg" | "png" };
	/** 允许导入的图片类型；默认全部已支持类型，内置选图 accept 会自动跟随；false 表示不做扩展名限制 */
	imageTypes?: string[] | string | false;
	/** 从 imageTypes 中排除的类型，如 ["gif"]；排除后内置选图、loadFile、run 都不允许该类型 */
	excludeImageTypes?: string[] | string | false;
	/** 输出尺寸上限数组，必填；每项对应一张图的宽和高上限，0 表示该张不限制；数组写几项就输出几张（不限数量），例如 [250, 100, 50, 40] 输出 4 张；传数字时等同只输出一张，如 200 等同 [200] */
	outputSizes: number[] | number | string;
	HTML5Effects?: boolean;
	HTML5ZIP?: [number, number] | false;
	/** 最大档基准：output = 最大实际输出档（默认）；native = 原图裁剪区原生尺寸 */
	baseTier?: "output" | "native";
	/** 拍摄照片入口：false 隐藏；字符串只改按钮文案；对象同时设置显隐和文案 */
	camera?: boolean | string | ShearPhotoEntryConfig;
	/** 选择图片入口：false 隐藏；字符串只改按钮文案；对象同时设置显隐和文案 */
	selectImage?: boolean | string | ShearPhotoEntryConfig;
	/** 导入图片后删除底部工具栏的“重新选择”“保存截图”按钮节点，默认 false */
	hideSaveAndAgain?: boolean;
	/** 导入图片后删除底部工具栏的左右旋转按钮和缩放条节点，默认 false */
	hideRotateAndZoom?: boolean;
	preview?: number[] | false;
	/** 预览是否圆形显示；比例 1:1 时为正圆，其它比例为椭圆；默认 false */
	previewRound?: boolean;
	/** 移动端预览是否圆形显示；默认 "auto" 跟随全局 previewRound，显式 true/false 时移动端优先 */
	mobilePreviewRound?: boolean | "auto";
	/** 是否允许拖动 8 个手柄拉伸截框；false 时 8 个拉伸手柄消失，截框只能整体拖动；默认 true */
	allowResize?: boolean;
	/** 截框是否圆形显示；圆形时只保留上下左右 4 个边中点手柄，比例非 1:1 时为椭圆；默认 false */
	roundCrop?: boolean;
	/** 导入图片成功后是否显示“可以拖动或拉伸蓝边框进行截图”提示；默认 true */
	loadTip?: boolean;
	traverse?: boolean;
	translate3d?: boolean;
	/** 相册数据；也可用 { list, text, title, show } 同时配置数据、按钮文案、弹窗标题和显隐 */
	album?: ShearPhotoAlbumItem[] | ShearPhotoAlbumConfig | false;
	[key: string]: unknown;
}

export interface ShearPhotoInstance {
	destroy(): void;
	run(url: string, callback?: (image: HTMLImageElement | false) => void): void;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
	Zoom(factor: number): boolean;
	ApplyEffect(name: string): boolean;
	Rotate(direction: "left" | "right"): void;
	/** 保存截图；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址 */
	SendServer(postData?: Record<string, unknown>, uploadUrl?: string): void;
	/** @deprecated 已改名为 SendServer，建议改用 SendServer(postData, uploadUrl) */
	SendPHP(postData?: Record<string, unknown>, uploadUrl?: string): void;
	/** 导入相册：默认覆盖现有相册，mode: "append" 时追加；返回是否导入成功 */
	ImportAlbum(album: ShearPhotoAlbumItem[] | ShearPhotoAlbumConfig | false, options?: ShearPhotoImportAlbumOptions): boolean;
	again(): void;
	SetProportional(value: number | number[]): void;
	/** 呼起或更新插件原有的顶部提示；未初始化或已销毁时返回 false */
	showTip(text: string | number, options?: ShearPhotoTipOptions | number): boolean;
	/** 关闭 showTip 呼起的顶部提示；没有可关闭的提示时返回 false */
	hideTip(): boolean;
	[key: string]: unknown;
}

export interface ShearPhotoExpose {
	readonly instance: ShearPhotoInstance | null;
	/** 保存截图；uploadUrl 可选，用于本次保存临时覆盖 init 里的接口地址 */
	save(postData?: Record<string, unknown>, uploadUrl?: string): void;
	load(url: string, callback?: (image: HTMLImageElement | false) => void): boolean;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
	/** 导入相册：默认覆盖现有相册，mode: "append" 时追加；返回是否导入成功 */
	importAlbum(album: ShearPhotoAlbumItem[] | ShearPhotoAlbumConfig | false, options?: ShearPhotoImportAlbumOptions): boolean;
	zoom(factor: number): boolean;
	applyEffect(name: string): boolean;
	rotate(direction: "left" | "right"): void;
	again(): void;
	setProportional(value: number | number[]): void;
	showTip(text: string | number, options?: ShearPhotoTipOptions | number): boolean;
	hideTip(): boolean;
}

export declare function loadEffects(): Promise<unknown>;

export declare const ShearPhoto: DefineComponent<{
	options?: ShearPhotoOptions;
}>;

declare const plugin: Plugin;
export default plugin;
