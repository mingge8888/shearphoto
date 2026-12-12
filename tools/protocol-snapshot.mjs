#!/usr/bin/env node
/**
 * worker 协议快照：静态提取 postMessage / onmessage 的字段、顺序与 transfer 列表。
 *
 * 用法：
 *   node tools/protocol-snapshot.mjs          与 baseline/protocol.json 对比
 *   node tools/protocol-snapshot.mjs --update 重新生成 baseline/protocol.json
 *
 * 记录：
 *   postMessage  每个调用点的 payload 顶层字段（按源码顺序）与 transfer 表达式
 *   request      主线程把参数对象交给 postMessage 包装器（request）的字段顺序
 *   onmessage    每个 message 处理函数里读取的 data.* 字段（按首次出现顺序）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baselineFile = path.join(root, "baseline/protocol.json");
const update = process.argv.indexOf("--update") >= 0;
const FILES = [
	"shearphoto_common/static/js/ShearPhoto.js",
	"shearphoto_common/static/js/effects-worker.js"
];

/*从 index 处的左括号开始取平衡内容，跳过字符串里的括号*/
function readBalanced(source, index) {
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
		if (ch === "(" || ch === "{" || ch === "[") depth++;
		else if (ch === ")" || ch === "}" || ch === "]") {
			depth--;
			if (depth === 0) return { text: source.slice(index + 1, i), end: i };
		}
	}
	return { text: "", end: source.length };
}

/*按顶层逗号切参数*/
function splitArgs(text) {
	const parts = [];
	let depth = 0;
	let quote = "";
	let start = 0;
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
		if (ch === "(" || ch === "{" || ch === "[") depth++;
		else if (ch === ")" || ch === "}" || ch === "]") depth--;
		else if (ch === "," && depth === 0) {
			parts.push(text.slice(start, i));
			start = i + 1;
		}
	}
	parts.push(text.slice(start));
	return parts;
}

function compact(text) {
	return String(text || "").replace(/\s+/g, " ").trim();
}

/*取对象字面量的顶层 key，保持源码顺序；不是对象字面量就当成表达式*/
function payloadOf(expr) {
	const text = String(expr || "").trim();
	if (text.charAt(0) !== "{" || text.charAt(text.length - 1) !== "}") {
		return { kind: "expression", expression: compact(text) };
	}
	const keys = [];
	splitArgs(text.slice(1, -1)).forEach(function(part) {
		const segment = part.trim();
		if (!segment) return;
		if (segment.indexOf("...") === 0) {
			keys.push("...");
			return;
		}
		const named = /^(?:"([^"]*)"|'([^']*)'|([A-Za-z_$][\w$]*))\s*:/.exec(segment);
		if (named) {
			keys.push(named[1] || named[2] || named[3]);
			return;
		}
		const shorthand = /^([A-Za-z_$][\w$]*)\s*$/.exec(segment);
		if (shorthand) {
			keys.push(shorthand[1]);
			return;
		}
		const method = /^([A-Za-z_$][\w$]*)\s*\(/.exec(segment);
		if (method) keys.push(method[1]);
	});
	return { kind: "object", keys: keys };
}

function lineOf(source, index) {
	return source.slice(0, index).split("\n").length;
}

function collectFile(relative) {
	const source = fs.readFileSync(path.join(root, relative), "utf8");
	const postMessage = [];
	const request = [];
	const onmessage = [];

	const postRe = /\bpostMessage\s*\(/g;
	let match;
	while ((match = postRe.exec(source))) {
		const open = match.index + match[0].length - 1;
		const balanced = readBalanced(source, open);
		const args = splitArgs(balanced.text);
		postMessage.push({
			file: relative,
			line: lineOf(source, match.index),
			payload: payloadOf(args[0]),
			transfer: args.length > 1 ? compact(args[1]) : null
		});
	}

	const requestRe = /\.request\s*\(/g;
	while ((match = requestRe.exec(source))) {
		const open = match.index + match[0].length - 1;
		const balanced = readBalanced(source, open);
		const args = splitArgs(balanced.text);
		request.push({
			file: relative,
			line: lineOf(source, match.index),
			payload: payloadOf(args[0]),
			transfer: args.length > 1 ? compact(args[1]) : null
		});
	}

	/*两个入口：worker.onmessage = function(...) 与 addEventListener("message", ...)*/
	const handlerRe = /\.onmessage\s*=\s*function\s*\(|addEventListener\s*\(\s*["']message["']/g;
	while ((match = handlerRe.exec(source))) {
		let from = match.index;
		let brace = source.indexOf("{", from);
		if (brace < 0) continue;
		/*跳过参数列表，找到函数体第一个左花括号*/
		const paren = source.indexOf("(", from);
		if (paren >= 0 && paren < brace) {
			const params = readBalanced(source, paren);
			brace = source.indexOf("{", params.end);
		}
		if (brace < 0) continue;
		const body = readBalanced(source, brace).text;
		const fields = [];
		const fieldRe = /\b(?:data|event\.data|evt\.data|e\.data)\.([A-Za-z_$][\w$]*)/g;
		let field;
		while ((field = fieldRe.exec(body))) {
			if (fields.indexOf(field[1]) < 0) fields.push(field[1]);
		}
		onmessage.push({ file: relative, line: lineOf(source, match.index), fields: fields });
	}

	return { postMessage: postMessage, request: request, onmessage: onmessage };
}

const snapshot = { files: FILES.slice(), postMessage: [], request: [], onmessage: [] };
FILES.forEach(function(relative) {
	const part = collectFile(relative);
	snapshot.postMessage = snapshot.postMessage.concat(part.postMessage);
	snapshot.request = snapshot.request.concat(part.request);
	snapshot.onmessage = snapshot.onmessage.concat(part.onmessage);
});

function entryKey(entry) {
	return entry.file + ":" + entry.line + ":" + JSON.stringify(entry);
}

function diffList(label, before, after) {
	const beforeKeys = new Set(before.map(entryKey));
	const afterKeys = new Set(after.map(entryKey));
	const removed = before.filter(function(entry) {
		return !afterKeys.has(entryKey(entry));
	});
	const added = after.filter(function(entry) {
		return !beforeKeys.has(entryKey(entry));
	});
	if (!removed.length && !added.length) return false;
	console.log("[protocol-snapshot] " + label + " 有变化：");
	removed.forEach(function(entry) {
		console.log("  - " + entry.file + ":" + entry.line + " " + JSON.stringify(entry.payload || entry.fields) +
			(entry.transfer ? " transfer=" + entry.transfer : ""));
	});
	added.forEach(function(entry) {
		console.log("  + " + entry.file + ":" + entry.line + " " + JSON.stringify(entry.payload || entry.fields) +
			(entry.transfer ? " transfer=" + entry.transfer : ""));
	});
	return true;
}

if (update || !fs.existsSync(baselineFile)) {
	fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
	fs.writeFileSync(baselineFile, JSON.stringify(snapshot, null, "\t") + "\n");
	console.log("[protocol-snapshot] 已写入 baseline/protocol.json");
	console.log("  postMessage " + snapshot.postMessage.length + " 处、request " + snapshot.request.length +
		" 处、onmessage " + snapshot.onmessage.length + " 处");
	process.exit(0);
}

const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
let changed = false;
changed = diffList("postMessage", baseline.postMessage || [], snapshot.postMessage) || changed;
changed = diffList("request", baseline.request || [], snapshot.request) || changed;
changed = diffList("onmessage", baseline.onmessage || [], snapshot.onmessage) || changed;
if (changed) {
	console.log("[protocol-snapshot] 协议与 baseline 不一致（确认是有意修改后再执行 --update）");
	process.exit(1);
}
console.log("[protocol-snapshot] 协议一致：postMessage " + snapshot.postMessage.length +
	" 处、request " + snapshot.request.length + " 处、onmessage " + snapshot.onmessage.length + " 处");
