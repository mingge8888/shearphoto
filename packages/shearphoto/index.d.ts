import type { DefineComponent, Plugin } from "vue";
import type { shearphotoexpose, shearphotoinstance, shearphotooptions, shearphotoresult } from "./types.js";

export * from "./types.js";

export declare const shearphoto: DefineComponent<
	{ options?: shearphotooptions },
	shearphotoexpose,
	{},
	{},
	{},
	{},
	{},
	{
		complete: (serverdata: shearphotoresult[]) => void;
		ready: (instance: shearphotoinstance) => void;
		error: (error: Error) => void;
	}
>;

declare const plugin: Plugin;
export default plugin;
