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
	/** [宽高比, 截框初始宽, 截框初始高]；设置比例后高度按宽度自动换算，第三项高度无效 */
	proportional?: number[];
	Min?: number;
	Max?: number | "auto";
	mobile?: boolean;
	mobileBreakpoint?: number;
	mobileScopeWidth?: number;
	mobileEffectsHeight?: number;
	mobilePreview?: boolean;
	backgroundColor?: string;
	backgroundOpacity?: number;
	Border?: number;
	BorderStyle?: string;
	BorderColor?: string;
	HTML5Quality?: number;
	HTML5FilesSize?: number;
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
	camera?: boolean;
	selectImage?: boolean;
	preview?: number[] | false;
	traverse?: boolean;
	translate3d?: boolean;
	album?: Array<{ src: string; url: string }> | false;
	[key: string]: unknown;
}

export interface ShearPhotoInstance {
	destroy(): void;
	run(url: string, callback?: (image: HTMLImageElement | false) => void): void;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
	Zoom(factor: number): boolean;
	ApplyEffect(name: string): boolean;
	Rotate(direction: "left" | "right"): void;
	SendPHP(postData?: Record<string, unknown>): void;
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
	save(postData?: Record<string, unknown>): void;
	load(url: string, callback?: (image: HTMLImageElement | false) => void): boolean;
	loadFile(file: File, callback?: (image: HTMLImageElement | false) => void): boolean;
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
