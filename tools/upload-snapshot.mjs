#!/usr/bin/env node
/**
 * 上传协议快照：用 Chrome 真的保存一次截图，抓 multipart 的字段名列表与顺序。
 *
 * 用法：
 *   npm run php-dev -- --no-open      # 另一个终端
 *   node tools/upload-snapshot.mjs          与 baseline/upload.json 对比
 *   node tools/upload-snapshot.mjs --update 重新生成
 *
 * 做法：在页面里包一层 XMLHttpRequest.open/send，记录保存请求的 URL、方法与 FormData 字段顺序；
 * 文件字段只记录字段名（文件名每次随机，不进入快照）。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	APP_URL,
	ensureServer,
	launchBrowser,
	loadMaterial,
	openPage,
	saveAndCollect
} from "./golden-shared.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baselineFile = path.join(root, "baseline/upload.json");
const update = process.argv.indexOf("--update") >= 0;

async function main() {
	await ensureServer(APP_URL);
	const browser = await launchBrowser();
	let snapshot;
	try {
		const page = await openPage(browser);
		await page.evaluateOnNewDocument(function() {
			window.__SP_UPLOAD__ = null;
			const originalOpen = XMLHttpRequest.prototype.open;
			const originalSend = XMLHttpRequest.prototype.send;
			XMLHttpRequest.prototype.open = function(method, url) {
				this.__spMethod = method;
				this.__spUrl = url;
				return originalOpen.apply(this, arguments);
			};
			XMLHttpRequest.prototype.send = function(body) {
				try {
					if (body && typeof body.entries === "function") {
						const fields = [];
						for (const pair of body.entries()) {
							const value = pair[1];
							fields.push({
								name: pair[0],
								file: !!(value && typeof value === "object" && "name" in value && "size" in value)
							});
						}
						window.__SP_UPLOAD__ = {
							url: this.__spUrl || "",
							method: this.__spMethod || "",
							fields: fields
						};
					}
				} catch (error) {}
				return originalSend.apply(this, arguments);
			};
		});
		await loadMaterial(page, "portrait.jpg");
		await saveAndCollect(page);
		await new Promise(function(resolve) {
			setTimeout(resolve, 300);
		});
		const captured = await page.evaluate(function() {
			return window.__SP_UPLOAD__;
		});
		if (!captured || !captured.fields.length) throw new Error("没有抓到保存请求的 FormData 字段");
		const names = [];
		captured.fields.forEach(function(field) {
			if (names.indexOf(field.name) < 0) names.push(field.name);
		});
		snapshot = {
			endpoint: captured.url,
			method: captured.method,
			fields: captured.fields,
			uniqueNames: names
		};
	} finally {
		await browser.close();
	}

	if (update || !fs.existsSync(baselineFile)) {
		fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
		fs.writeFileSync(baselineFile, JSON.stringify(snapshot, null, "\t") + "\n");
		console.log("[upload-snapshot] 已写入 baseline/upload.json");
		console.log("  字段顺序：" + snapshot.fields.map(function(field) {
			return field.name + (field.file ? "(file)" : "");
		}).join(" → "));
		return;
	}

	const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
	const before = JSON.stringify({ endpoint: baseline.endpoint, method: baseline.method, fields: baseline.fields });
	const after = JSON.stringify({ endpoint: snapshot.endpoint, method: snapshot.method, fields: snapshot.fields });
	if (before !== after) {
		console.log("[upload-snapshot] 上传协议与 baseline 不一致：");
		console.log("  基线：" + JSON.stringify(baseline.fields));
		console.log("  本次：" + JSON.stringify(snapshot.fields));
		process.exit(1);
	}
	console.log("[upload-snapshot] 上传协议一致：" + snapshot.fields.map(function(field) {
		return field.name;
	}).join(", "));
}

main().catch(function(error) {
	console.error("[upload-snapshot] 失败：" + error.message);
	process.exit(1);
});
