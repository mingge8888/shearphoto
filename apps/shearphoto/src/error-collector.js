/*
 * 示例页统一错误收集（只挂在 apps/shearphoto，不改核心）：
 * 捕获 window error、unhandledrejection、worker error，统一打印一行：
 *   [SP-ERR][stage] message @ file:line
 * stage 取值：load / render / effect / export / upload，判断不出来写 unknown。
 */
(function() {
	/*jQuery 风格类型判断工具*/
	function isFunction(value) {
		return typeof value === "function";
	}
	var STAGES = [
		["upload", /上传|接口|服务器|请求|网络|HTTP|fetch|status|upload/i],
		["export", /保存|导出|编码|截图|GIF|toBlob|toDataURL|canvas\.to/i],
		["effect", /特效|效果|worker|alloy/i],
		["load", /加载|载入|读取|解码|图片|HEIC|FileReader|Image/i],
		["render", /渲染|绘制|预览|getContext|drawImage|requestAnimationFrame/i]
	];

	window.__SP_ERRORS__ = [];

	function pickStage(message, file, error) {
		var text = String(message || "") + " " + String(file || "") + " " +
			(error && error.stack ? String(error.stack) : "");
		for (var i = 0; i < STAGES.length; i++) {
			if (STAGES[i][1].test(text)) return STAGES[i][0];
		}
		return "unknown";
	}

	function report(message, file, line, column, error) {
		var stage = pickStage(message, file, error);
		var text = "[SP-ERR][" + stage + "] " + (message || "unknown") + " @ " +
			(file || "unknown") + ":" + (line || 0);
		window.__SP_ERRORS__.push({
			stage: stage,
			message: String(message || ""),
			file: file || "",
			line: line || 0,
			column: column || 0,
			stack: error && error.stack ? error.stack : ""
		});
		console.error(text);
	}

	window.addEventListener("error", function(event) {
		report(event.message, event.filename, event.lineno, event.colno, event.error);
	});

	window.addEventListener("unhandledrejection", function(event) {
		var reason = event.reason;
		report(reason && reason.message ? reason.message : String(reason), "", 0, 0, reason);
	});

	/*worker 的报错不会冒泡到 window，这里包一层构造器补 error 事件监听*/
	var NativeWorker = window.Worker;
	if (isFunction(NativeWorker)) {
		window.Worker = function(url, options) {
			var worker = new NativeWorker(url, options);
			worker.addEventListener("error", function(event) {
				report(event.message || "worker error", event.filename, event.lineno, event.colno, event.error);
			});
			return worker;
		};
		window.Worker.prototype = NativeWorker.prototype;
	}
})();
