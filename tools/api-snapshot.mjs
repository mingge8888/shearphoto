#!/usr/bin/env node
/**
 * 契约快照：把 ShearPhoto 核心的对外表面固化成 baseline/api.json，之后每次运行都做 diff。
 *
 * 用法：
 *   node tools/api-snapshot.mjs          与 baseline/api.json 对比，多/少一项都报错
 *   node tools/api-snapshot.mjs --update 重新生成 baseline/api.json
 *
 * 记录内容：
 *   prototype  ShearPhoto.prototype 的全部属性名（排序）
 *   statics    window.ShearPhoto 上挂的静态属性/方法名（排序，去掉 length / name / prototype）
 *   events     源码里 emit("...") / trigger("...") 的事件名（去重排序）
 *   errors     源码里 throw / new Error(...) / fail(...) 的错误文案字符串（去重排序）
 *
 * 核心是 IIFE，不是模块，这里用最小 window 桩在 vm 里执行，和浏览器加载同一份源码。
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coreFile = path.join(root, "shearphoto_common/static/js/ShearPhoto.js");
const baselineFile = path.join(root, "baseline/api.json");
const update = process.argv.indexOf("--update") >= 0;

/* ── 1. 在最小浏览器环境里执行核心，拿到真实的原型与静态成员 ───────────────── */

function loadCore() {
	class FakeCanvas {
		constructor() {
			this.style = {};
			this.width = 0;
			this.height = 0;
		}
		getContext() {
			return {
				imageSmoothingEnabled: true,
				imageSmoothingQuality: "high",
				fillStyle: "",
				drawImage() {},
				fillRect() {},
				clearRect() {},
				getImageData(x, y, w, h) {
					return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
				},
				putImageData() {},
				createImageData(w, h) {
					return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
				}
			};
		}
		toBlob(cb) {
			cb({ type: "image/jpeg" });
		}
		toDataURL() {
			return "data:image/jpeg;base64,AAAA";
		}
	}

	const urlStub = {
		createObjectURL() {
			return "blob:fake";
		},
		revokeObjectURL() {}
	};

	const win = {
		Promise,
		Blob,
		Uint8ClampedArray,
		setTimeout,
		clearTimeout,
		console,
		Image: function() {},
		URL: urlStub,
		navigator: {},
		addEventListener() {},
		removeEventListener() {},
		requestAnimationFrame(fn) {
			fn(0);
			return 1;
		},
		cancelAnimationFrame() {},
		document: {
			body: { style: {} },
			head: { appendChild() {} },
			createElement(tag) {
				return tag === "canvas" ? new FakeCanvas() : {};
			},
			documentElement: { classList: { add() {}, remove() {} } }
		}
	};
	win.window = win;

	const sandbox = {
		window: win,
		document: win.document,
		Image: win.Image,
		Blob,
		Uint8ClampedArray,
		Promise,
		setTimeout,
		clearTimeout,
		console,
		URL: urlStub,
		navigator: win.navigator,
		requestAnimationFrame: win.requestAnimationFrame,
		cancelAnimationFrame: win.cancelAnimationFrame
	};
	vm.createContext(sandbox);
	vm.runInContext(fs.readFileSync(coreFile, "utf8"), sandbox);
	if (!win.ShearPhoto) throw new Error("核心执行后没有挂载 window.ShearPhoto");
	return win.ShearPhoto;
}

/* ── 2. 从源码里提取事件名与错误文案 ─────────────────────────────────────── */

/*匹配从 index 处的左括号开始的一段括号内容，跳过字符串里的括号*/
function readParen(source, index) {
	let depth = 0;
	let quote = "";
	for (let i = index; i < source.length; i++) {
		const ch = source[i];
		if (quote) {
			if (ch === "\\") i++;
			else if (ch === quote) quote = "";
			continue;
		}
		if (ch === '"' || ch === "'" || ch === "`") {
			quote = ch;
			continue;
		}
		if (ch === "(") depth++;
		else if (ch === ")") {
			depth--;
			if (depth === 0) return source.slice(index + 1, i);
		}
	}
	return "";
}

/*取参数列表的第一个参数，忽略嵌套括号与字符串里的逗号*/
function firstArg(text) {
	let depth = 0;
	let quote = "";
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quote) {
			if (ch === "\\") i++;
			else if (ch === quote) quote = "";
			continue;
		}
		if (ch === '"' || ch === "'" || ch === "`") {
			quote = ch;
			continue;
		}
		if (ch === "(" || ch === "[" || ch === "{") depth++;
		else if (ch === ")" || ch === "]" || ch === "}") depth--;
		else if (ch === "," && depth === 0) return text.slice(0, i);
	}
	return text;
}

/*提取一段表达式里的字符串字面量，去掉引号并还原常见转义*/
function stringLiterals(text) {
	const list = [];
	const re = /(["'])((?:\\.|(?!\1)[^\\])*)\1/g;
	let match;
	while ((match = re.exec(text))) {
		const value = match[2].replace(/\\(["'\\])/g, "$1").replace(/\\n/g, "\n").replace(/\\t/g, "\t");
		if (value) list.push(value);
	}
	return list;
}

function extractEvents(source) {
	const names = [];
	const re = /\b(?:emit|trigger)\s*\(/g;
	let match;
	while ((match = re.exec(source))) {
		const arg = firstArg(readParen(source, match.index + match[0].length - 1));
		stringLiterals(arg).forEach(function(name) {
			names.push(name);
		});
	}
	return Array.from(new Set(names)).sort();
}

function extractErrors(source) {
	const messages = [];
	/*new Error("...") 与 fail("...")：只取第一个参数，避免把错误码当成文案*/
	const callRe = /\b(?:new\s+Error|fail)\s*\(/g;
	let match;
	while ((match = callRe.exec(source))) {
		const open = match.index + match[0].length - 1;
		stringLiterals(firstArg(readParen(source, open))).forEach(function(text) {
			messages.push(text);
		});
	}
	/*throw "..." / throw new Error(...) 已覆盖，这里只补 throw 后直接跟字符串的写法*/
	const throwRe = /\bthrow\s+(["'])/g;
	while ((match = throwRe.exec(source))) {
		const end = source.indexOf(match[1], match.index + match[0].length);
		if (end > 0) {
			stringLiterals(source.slice(match.index + 6, end + 1)).forEach(function(text) {
				messages.push(text);
			});
		}
	}
	return Array.from(new Set(messages)).sort();
}

/* ── 3. 生成快照并和 baseline 对比 ───────────────────────────────────────── */

const Core = loadCore();
const source = fs.readFileSync(coreFile, "utf8");
const snapshot = {
	core: "shearphoto_common/static/js/ShearPhoto.js",
	prototype: Object.getOwnPropertyNames(Core.prototype).sort(),
	statics: Object.getOwnPropertyNames(Core)
		.filter(function(name) {
			return name !== "length" && name !== "name" && name !== "prototype";
		})
		.sort(),
	events: extractEvents(source),
	errors: extractErrors(source)
};

function diffList(label, before, after) {
	const removed = before.filter(function(item) {
		return after.indexOf(item) < 0;
	});
	const added = after.filter(function(item) {
		return before.indexOf(item) < 0;
	});
	if (!removed.length && !added.length) return false;
	console.log("[api-snapshot] " + label + " 有变化：");
	removed.forEach(function(item) {
		console.log("  - " + item);
	});
	added.forEach(function(item) {
		console.log("  + " + item);
	});
	return true;
}

if (update || !fs.existsSync(baselineFile)) {
	fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
	fs.writeFileSync(baselineFile, JSON.stringify(snapshot, null, "\t") + "\n");
	console.log("[api-snapshot] 已写入 baseline/api.json");
	console.log("  原型方法 " + snapshot.prototype.length +
		" 个、静态成员 " + snapshot.statics.length +
		" 个、事件 " + snapshot.events.length +
		" 个、错误文案 " + snapshot.errors.length + " 条");
	process.exit(0);
}

const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
let changed = false;
changed = diffList("prototype", baseline.prototype || [], snapshot.prototype) || changed;
changed = diffList("statics", baseline.statics || [], snapshot.statics) || changed;
changed = diffList("events", baseline.events || [], snapshot.events) || changed;
changed = diffList("errors", baseline.errors || [], snapshot.errors) || changed;

if (changed) {
	console.log("[api-snapshot] 契约与 baseline 不一致（确认是有意修改后再执行 node tools/api-snapshot.mjs --update）");
	process.exit(1);
}
console.log("[api-snapshot] 契约一致：原型方法 " + snapshot.prototype.length +
	" 个、静态成员 " + snapshot.statics.length +
	" 个、事件 " + snapshot.events.length +
	" 个、错误文案 " + snapshot.errors.length + " 条");
