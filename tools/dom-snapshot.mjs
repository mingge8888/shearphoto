#!/usr/bin/env node
/**
 * DOM 契约快照：用 Chrome 渲染一次完整裁剪界面（导入图 → 开特效 → 显示预览），
 * 抓插件生成的 id / class / data-* 属性，落成 baseline/dom.json。
 *
 * 用法：
 *   npm run php-dev -- --no-open      # 另一个终端
 *   node tools/dom-snapshot.mjs          与 baseline/dom.json 对比
 *   node tools/dom-snapshot.mjs --update 重新生成
 *
 * id 里的随机实例号会归一化成 shearphoto<uid>，data-* 的 blob/data/http 值归一化成 <url>，
 * 其余值原样记录，保证同一次代码多次运行结果一致。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	APP_URL,
	applyOps,
	ensureServer,
	launchBrowser,
	loadMaterial,
	openPage
} from "./golden-shared.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baselineFile = path.join(root, "baseline/dom.json");
const update = process.argv.indexOf("--update") >= 0;

async function main() {
	await ensureServer(APP_URL);
	const browser = await launchBrowser();
	let snapshot;
	try {
		const page = await openPage(browser);
		await loadMaterial(page, "portrait.jpg");
		await applyOps(page, { effect: "美肤" });
		await page.waitForSelector(".sp-widget .sp-preview", { timeout: 60000 });
		await new Promise(function(resolve) {
			setTimeout(resolve, 500);
		});
		snapshot = await page.evaluate(function() {
			const widget = document.querySelector(".sp-widget");
			const ids = [];
			const classes = [];
			const data = {};
			widget.querySelectorAll("*").forEach(function(el) {
				let id = el.getAttribute("id") || "";
				if (id) ids.push(id.replace(/shearphoto\d+_[a-z0-9]+/g, "shearphoto<uid>"));
				const cls = el.getAttribute("class") || "";
				cls.split(/\s+/).forEach(function(name) {
					if (name) classes.push(name);
				});
				Array.prototype.forEach.call(el.attributes, function(attr) {
					if (attr.name.indexOf("data-") !== 0) return;
					const value = /^(blob:|data:|https?:|\/\/|\/)/.test(attr.value) || attr.value.length > 80 ? "<url>" : attr.value;
					(data[attr.name] || (data[attr.name] = [])).push(value);
				});
			});
			const uniq = function(list) {
				return Array.from(new Set(list)).sort();
			};
			Object.keys(data).forEach(function(name) {
				data[name] = uniq(data[name]);
			});
			return { ids: uniq(ids), classes: uniq(classes), data: data };
		});
	} finally {
		await browser.close();
	}

	if (update || !fs.existsSync(baselineFile)) {
		fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
		fs.writeFileSync(baselineFile, JSON.stringify(snapshot, null, "\t") + "\n");
		console.log("[dom-snapshot] 已写入 baseline/dom.json");
		console.log("  id " + snapshot.ids.length + " 个、class " + snapshot.classes.length +
			" 个、data-* " + Object.keys(snapshot.data).length + " 个");
		return;
	}

	const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
	let changed = false;
	function diffArray(label, before, after) {
		const removed = before.filter(function(item) {
			return after.indexOf(item) < 0;
		});
		const added = after.filter(function(item) {
			return before.indexOf(item) < 0;
		});
		if (!removed.length && !added.length) return;
		changed = true;
		console.log("[dom-snapshot] " + label + " 有变化：");
		removed.forEach(function(item) {
			console.log("  - " + item);
		});
		added.forEach(function(item) {
			console.log("  + " + item);
		});
	}
	diffArray("id", baseline.ids || [], snapshot.ids);
	diffArray("class", baseline.classes || [], snapshot.classes);
	const baseData = baseline.data || {};
	const nowData = snapshot.data;
	diffArray("data-* 属性名", Object.keys(baseData), Object.keys(nowData));
	Object.keys(baseData).forEach(function(name) {
		if (nowData[name]) diffArray("data-* 值 " + name, baseData[name], nowData[name]);
	});
	if (changed) {
		console.log("[dom-snapshot] DOM 契约与 baseline 不一致（确认是有意修改后再执行 --update）");
		process.exit(1);
	}
	console.log("[dom-snapshot] DOM 契约一致：id " + snapshot.ids.length + " 个、class " +
		snapshot.classes.length + " 个、data-* " + Object.keys(snapshot.data).length + " 个");
}

main().catch(function(error) {
	console.error("[dom-snapshot] 失败：" + error.message);
	process.exit(1);
});
