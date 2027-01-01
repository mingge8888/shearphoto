import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from "react";
import type { shearphotoexpose, shearphotoinstance, shearphotooptions, shearphotoresult } from "./types.js";

export * from "./types.js";

export type ShearphotoHandle = shearphotoexpose;

export interface ShearphotoProps {
	options?: shearphotooptions;
	/** 挂载容器 class，与 Vue 组件的 attrs 继承保持一致 */
	className?: string;
	/** 挂载容器内联样式，会与内置的 flex 居中布局样式合并 */
	style?: CSSProperties;
	onComplete?: (serverdata: shearphotoresult[]) => void;
	onReady?: (instance: shearphotoinstance) => void;
	onError?: (error: Error) => void;
}

export declare const Shearphoto: ForwardRefExoticComponent<ShearphotoProps & RefAttributes<shearphotoexpose>>;
export default Shearphoto;
