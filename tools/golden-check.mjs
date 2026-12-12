#!/usr/bin/env node
/**
 * golden 回归比对：用同样流程再跑一遍，和 baseline/golden 逐项比较。
 *
 * 规则：
 *   尺寸必须完全一致
 *   静态图（JPEG / PNG）允许 0.1% 像素差异（编码误差），超过即失败
 *   GIF 做字节比对（sha256），不一致即失败，并输出首帧对比图
 *
 * 用法：
 *   npm run php-dev -- --no-open     # 另一个终端先起页面与后端
 *   node tools/golden-check.mjs      # 结果写到 .golden-run/，默认与 baseline/golden 比
 *   node tools/golden-check.mjs --baseline baseline/golden --out .golden-run
 */
import fs from "node:fs";
import path from "node:path";
import {
	APP_URL,
	baselineGolden,
	capture,
	comparePixels,
	composeDiff,
	defaultRunDir,
	ensureServer,
	launchBrowser,
	openPage,
	writeManifest
} from "./golden-shared.mjs";

const arg = function(name, fallback) {
	const index = process.argv.indexOf(name);
	return index >= 0 && process.argv[index + 1] ? path.resolve(process.argv[index + 1]) : fallback;
};
const baselineDir = arg("--baseline", baselineGolden);
const runDir = arg("--out", defaultRunDir);
const diffDir = path.join(baselineDir, "..", "golden-diff");
const PIXEL_TOLERANCE = 0.001;

function readManifest(dir) {
	const file = path.join(dir, "manifest.json");
	if (!fs.existsSync(file)) throw new Error("缺少清单：" + file + "，请先运行 node tools/golden-capture.mjs");
	return JSON.parse(fs.readFileSync(file, "utf8"));
}

function eachOutput(manifest, callback) {
	manifest.cases.forEach(function(item) {
		if (item.groups) {
			item.groups.forEach(function(group) {
				group.outputs.forEach(function(output) {
					callback(item.id, group.material, output);
				});
			});
		} else {
			item.outputs.forEach(function(output) {
				callback(item.id, item.material, output);
			});
		}
	});
}

async function main() {
	const started = Date.now();
	await ensureServer(APP_URL);
	const browser = await launchBrowser();
	const failures = [];
	let checked = 0;
	try {
		const page = await openPage(browser);
		const fresh = await capture(page);
		writeManifest(runDir, fresh);

		/*示例页收集到的运行期错误一律判失败，不只是打印*/
		fresh.cases.forEach(function(item) {
			(item.errors || []).forEach(function(error) {
				failures.push("运行期错误 " + item.id + " [" + error.stage + "] " + error.message +
					" @ " + (error.file || "unknown") + ":" + (error.line || 0));
			});
		});

		const baseline = readManifest(baselineDir);
		const current = readManifest(runDir);
		if (baseline.cases.length !== current.cases.length) {
			failures.push("用例数量不一致：基线 " + baseline.cases.length + "，本次 " + current.cases.length);
		}
		fs.rmSync(diffDir, { recursive: true, force: true });

		const currentMap = new Map();
		eachOutput(current, function(caseId, material, output) {
			currentMap.set(caseId + "/" + output.file, output);
		});

		const tasks = [];
		eachOutput(baseline, function(caseId, material, output) {
			const key = caseId + "/" + output.file;
			const other = currentMap.get(key);
			const fileA = path.join(baselineDir, caseId, output.file);
			const fileB = path.join(runDir, caseId, output.file);
			if (!other) {
				failures.push(caseId + "/" + output.file + "：本次缺少该文件");
				return;
			}
			checked++;
			const isGif = /\.gif$/i.test(output.file);
			const sameSize = output.width === other.width && output.height === other.height;
			if (!sameSize) {
				failures.push(caseId + "/" + output.file + "：尺寸不一致 " +
					output.width + "x" + output.height + " → " + other.width + "x" + other.height);
				return;
			}
			if (isGif) {
				if (output.sha256 !== other.sha256) {
					const title = caseId + "/" + output.file + "：GIF 字节不一致（" + output.bytes + " → " + other.bytes + " 字节）";
					failures.push(title);
					tasks.push({ title: title, fileA: fileA, fileB: fileB, name: caseId + "-" + output.file });
				}
			} else {
				tasks.push({ title: caseId + "/" + output.file, fileA: fileA, fileB: fileB, name: caseId + "-" + output.file, pixels: true });
			}
		});
		eachOutput(current, function(caseId, material, output) {
			const key = caseId + "/" + output.file;
			if (!fs.existsSync(path.join(baselineDir, caseId, output.file))) {
				failures.push(key + "：基线里没有该文件（新增输出）");
			}
		});

		/*逐项像素比对；静态图超容差、GIF 字节不一致都导出对比图*/
		for (const task of tasks) {
			if (!task.pixels) {
				await exportDiff(page, task, diffDir);
				continue;
			}
			const result = await comparePixels(page, task.fileA, task.fileB);
			if (result.sizeMismatch) {
				failures.push(task.title + "：解码后的尺寸不一致 " + result.a.join("x") + " → " + result.b.join("x"));
				await exportDiff(page, task, diffDir);
			} else if (result.ratio > PIXEL_TOLERANCE) {
				failures.push(task.title + "：像素差异 " + (result.ratio * 100).toFixed(4) + "%（上限 0.1%）");
				await exportDiff(page, task, diffDir);
			}
		}
	} finally {
		await browser.close();
	}

	const seconds = ((Date.now() - started) / 1000).toFixed(1);
	if (failures.length) {
		console.error("[golden-check] 失败 " + failures.length + " 项（" + checked + " 项已比对，" + seconds + "s）：");
		failures.forEach(function(item) {
			console.error("  ✗ " + item);
		});
		console.error("[golden-check] 对比图目录：" + path.relative(process.cwd(), diffDir) + "/");
		process.exit(1);
	}
	console.log("[golden-check] 通过：用例 " + readManifest(baselineDir).cases.length + " 个，文件 " + checked +
		" 个，耗时 " + seconds + "s");
}

async function exportDiff(page, task, dir) {
	fs.mkdirSync(dir, { recursive: true });
	const base64 = await composeDiff(page, task.fileA, task.fileB);
	fs.writeFileSync(path.join(dir, task.name + ".png"), Buffer.from(base64, "base64"));
}

main().catch(function(error) {
	console.error("[golden-check] 失败：" + error.message);
	process.exit(1);
});
