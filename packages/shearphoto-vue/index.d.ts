import type { DefineComponent, Plugin } from "vue";

export interface ShearPhotoResult {
	ImgUrl: string;
	ImgName: string;
	ImgWidth: number;
	ImgHeight: number;
}

/** 最终提交内容，beforeSubmit 的参数，和后端收到的字段一一对应 */
export interface ShearPhotoSubmitData extends Record<string, unknown> {
	/** 输出宽 / 高，修改会影响实际输出 */
	ShearPhotoIW?: number;
	ShearPhotoIH?: number;
	/** 截图框宽 / 高 */
	ShearPhotoFW?: number;
	ShearPhotoFH?: number;
	/** 截图比例 */
	ShearPhotoP?: number;
	/** 裁剪后的图片 Blob，可替换成自己处理过的图片再上传 */
	UpFile?: Blob;
}

export interface ShearPhotoOptions {
	relativeUrl: string;
	uploadUrl?: string;
	extraParams?: ShearPhotoSubmitData | false;
	beforeSubmit?: (postData: ShearPhotoSubmitData, instance: ShearPhotoInstance) => boolean | ShearPhotoSubmitData | void;
	complete?: (serverdata: ShearPhotoResult[]) => void;
	scopeWidth?: number | string;
	scopeHeight?: number | string;
	/** [宽高比, 截框初始宽, 截框初始高]；设置比例后高度按宽度自动换算，第三项高度无效 */
	proportional?: number[];
	Min?: number;
	Max?: number;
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
	HTML5MAX?: number;
	HTML5Quality?: number;
	HTML5FilesSize?: number;
	HTML5Effects?: boolean;
	HTML5ZIP?: [number, number] | false;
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
	Rotate(direction: "left" | "right"): void;
	SendPHP(postData?: Record<string, unknown>): void;
	again(): void;
	SetProportional(value: number | number[]): void;
	[key: string]: unknown;
}

export interface ShearPhotoExpose {
	readonly instance: ShearPhotoInstance | null;
	save(postData?: Record<string, unknown>): void;
	rotate(direction: "left" | "right"): void;
	again(): void;
	setProportional(value: number | number[]): void;
}

export declare function loadEffects(): Promise<unknown>;

export declare const ShearPhoto: DefineComponent<{
	options?: ShearPhotoOptions;
}>;

declare const plugin: Plugin;
export default plugin;
