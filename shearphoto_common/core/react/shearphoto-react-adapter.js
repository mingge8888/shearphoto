/*
 * shearphoto React 适配层
 * 只接收核心构造函数与 React API，不直接导入核心、插件或 react：
 * 复用公共挂载/卸载生命周期与 expose 方法表，生命周期按 React Hooks 实现
 */
import { buildExpose, isFunction, mountCore, unmountCore } from "../shearphoto-adapter.js";

/*React 组件根节点与 Vue 挂载层保持同一套占位布局，不改动核心 CSS*/
const MOUNT_STYLE = { display: "flex", justifyContent: "center", width: "100%" };

/*创建 React 组件：Core 与 React API 由入口传入，公共层不关心核心来源*/
export function createShearphotoReactAdapter(Core, React) {
	const { createElement, forwardRef, memo, useEffect, useImperativeHandle, useRef } = React;
	/*memo 与 Vue 响应式一样，只在 props 变化时重渲染，父组件无关更新不重建 VNode*/
	const Shearphoto = memo(forwardRef(function Shearphoto(props, ref) {
		const mountRef = useRef(null);
		const holderRef = useRef(null);
		const callbacksRef = useRef(null);
		/*实例引用容器：给公共 buildExpose 提供与 Vue shallowRef 相同的 .value 读取方式*/
		if (holderRef.current === null) holderRef.current = { value: null };
		if (callbacksRef.current === null) callbacksRef.current = {};

		/*回调变化时才同步 ref，事件回调统一读取最新 props*/
		useEffect(function () {
			const callbacks = callbacksRef.current;
			callbacks.complete = props.onComplete;
			callbacks.ready = props.onReady;
			callbacks.error = props.onError;
		}, [props.onComplete, props.onReady, props.onError]);

		useEffect(function () {
			const holder = holderRef.current;
			const callbacks = callbacksRef.current;
			mountCore(Core, holder, props.options, mountRef.current, function (name, value) {
				const callback = callbacks[name];
				if (isFunction(callback)) callback(value);
			});
			return function () {
				unmountCore(holder);
			};
		}, []);

		useImperativeHandle(ref, function () {
			return buildExpose(holderRef.current);
		}, []);

		/*支持常见容器属性：className 直接透传，style 在挂载布局样式基础上合并，保留核心要求的居中满宽*/
		return createElement("div", {
			ref: mountRef,
			className: props.className,
			style: props.style ? Object.assign({}, MOUNT_STYLE, props.style) : MOUNT_STYLE
		});
	}));

	return { Shearphoto: Shearphoto };
}
