#!/usr/bin/env node
/**
 * golden 基线抓取：用本机 Chrome 跑固定流程，把每一步保存结果落到 baseline/golden/。
 *
 * 用法：
 *   npm run php-dev -- --no-open   # 另一个终端先起页面与后端
 *   node tools/golden-capture.mjs  # 重新生成 baseline/golden/
 *   node tools/golden-capture.mjs --out .golden-run   # 输出到别的目录（golden-check 内部用）
 *
 * 产物：
 *   baseline/golden/manifest.json      每个 case 的素材、输出文件、尺寸、字节数、sha256
 *   baseline/golden/<case>/1.jpg ...   保存后的实际文件（扩展名由核心决定，GIF / PNG / JPEG）
 */
import fs from "node:fs";
import path from "node:path";
import {
	APP_URL,
	baselineGolden,
	capture,
	ensureServer,
	launchBrowser,
	openPage,
	writeManifest
} from "./golden-shared.mjs";

const outIndex = process.argv.indexOf("--out");
const outDir = outIndex >= 0 && process.argv[outIndex + 1] ? path.resolve(process.argv[outIndex + 1]) : baselineGolden;

function folderSize(dir) {
	let bytes = 0;
	let files = 0;
	fs.readdirSync(dir, { withFileTypes: true }).forEach(function(entry) {
		const target = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			const sub = folderSize(target);
			bytes += sub.bytes;
			files += sub.files;
		} else {
			bytes += fs.statSync(target).size;
			files++;
		}
	});
	return { bytes: bytes, files: files };
}

async function main() {
	await ensureServer(APP_URL);
	const browser = await launchBrowser();
	try {
		const page = await openPage(browser);
		const manifest = await capture(page);
		writeManifest(outDir, manifest);
		const stat = folderSize(outDir);
		console.log("[golden] 浏览器：" + (await browser.version()));
		console.log("[golden] 用例 " + manifest.cases.length + " 个，文件 " + stat.files + " 个，共 " +
			(stat.bytes / 1024).toFixed(1) + " KB");
		console.log("[golden] 输出目录：" + path.relative(process.cwd(), outDir) + "/");
		manifest.cases.forEach(function(item) {
			const count = item.groups ? item.groups.reduce(function(sum, group) {
				return sum + group.outputs.length;
			}, 0) : item.outputs.length;
			console.log("  " + item.id + "：" + count + " 个文件");
		});
	} finally {
		await browser.close();
	}
}

main().catch(function(error) {
	console.error("[golden] 失败：" + error.message);
	process.exit(1);
});
