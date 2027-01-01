/*
 * shearphoto Vue / React 适配层公共实现
 * 不直接导入核心、插件、Vue 或 React，Core、实例引用容器与通知函数由调用方传入：
 * 两个框架入口共用类型判断、挂载/卸载生命周期、expose 方法表和未就绪兜底
 */
/*排除带 nodeType 的可调用宿主对象，与核心类型判断保持一致*/
export function isFunction(value) {
	return typeof value === "function" && typeof value.nodeType !== "number";
}

/*统一转发实例方法：未就绪时返回 fallback，避免每个方法重复判空。
  fallback 传函数时按需调用，可用于「未就绪就 reject」这类需要每次求值的兜底*/
function forward(instance, method, fallback) {
	return function () {
		const current = instance.value;
		if (current) return current[method].apply(current, arguments);
		return isFunction(fallback) ? fallback() : fallback;
	};
}

function rejectNotReady() {
	return Promise.reject(new Error("shearphoto 实例未就绪"));
}

/*组件暴露给父组件的方法表：[对外方法名, 核心方法名, 未就绪兜底]
  新增转发方法只改这张表，Vue 与 React 版本自动同步*/
const EXPOSE_METHODS = [
	["save", "SendServer", undefined],
	["rotate", "Rotate", undefined],
	["again", "again", undefined],
	["setProportional", "SetProportional", false],
	["setScope", "setScope", false],
	["preview", "preview", false],
	["setLang", "setLang", rejectNotReady],
	["load", "run", false],
	["loadFile", "loadFile", false],
	["importAlbum", "ImportAlbum", false],
	["zoom", "Zoom", false],
	["applyEffect", "ApplyEffect", false],
	["showTip", "showTip", false],
	["hideTip", "hideTip", false]
];

/*创建核心实例并执行 init：先写入引用容器，保证 init 内 ready 回调可通过组件 ref 调方法；
  ready 内可能销毁实例，销毁后不再注册 complete 或抛 ready；失败统一清理并用 notify 通知框架*/
export function mountCore(Core, instance, options, container, notify) {
	let photo = null;
	try {
		photo = new Core();
		instance.value = photo;
		photo.init(Object.assign({}, options, { container: container }));
		if (photo._destroyed) {
			instance.value = null;
			return;
		}
		photo.on("complete", function (serverdata) {
			notify("complete", serverdata);
		});
		notify("ready", photo);
	} catch (error) {
		instance.value = null;
		if (photo) photo.destroy();
		notify("error", error);
	}
}

/*卸载核心实例：先清空引用，避免 destroy 过程中或重复清理再次拿到旧实例*/
export function unmountCore(instance) {
	const current = instance.value;
	if (!current) return;
	instance.value = null;
	current.destroy();
}

export function buildExpose(instance) {
	const exposed = {
		get instance() {
			return instance.value;
		}
	};
	for (let i = 0; i < EXPOSE_METHODS.length; i++) {
		const method = EXPOSE_METHODS[i];
		exposed[method[0]] = forward(instance, method[1], method[2]);
	}
	return exposed;
}
