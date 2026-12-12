#!/usr/bin/env node
/**
 * 把基线与本次运行的差异导出成对比图：左“基线”、中“本次”、右“差异标红”。
 * GIF 取首帧比较；静态图逐像素比较。
 *
 * 用法：
 *   node tools/golden-check.mjs                    # 先跑一遍，结果在 .golden-run/
 *   node tools/golden-diff.mjs                     # 导出到 baseline/golden-diff/
 *   node tools/golden-diff.mjs --case effect-美肤  # 只看某个用例
 *   node tools/golden-diff.mjs --baseline baseline/golden --current .golden-run --out /tmp/diff
 */
import fs from "node:fs";
import path from "node:path";
import {
	baselineGolden,
	comparePixels,
	composeDiff,
	defaultRunDir,
	launchBrowser,
	openPage
} from "./golden-shared.mjs";

const arg = function(name, fallback) {
	const index = process.argv.indexOf(name);
	return index >= 0 && process.argv[index + 1] ? path.resolve(process.argv[index + 1]) : fallback;
};
const baselineDir = arg("--baseline", baselineGolden);
const currentDir = arg("--current", defaultRunDir);
const outDir = arg("--out", path.join(baselineGolden, "..", "golden-diff"));
const onlyCase = (function() {
	const index = process.argv.indexOf("--case");
	return index >= 0 ? process.argv[index + 1] : "";
})();

function readManifest(dir) {
	const file = path.join(dir, "manifest.json");
	if (!fs.existsSync(file)) throw new Error("缺少清单：" + file);
	return JSON.parse(fs.readFileSync(file, "utf8"));
}

function eachOutput(manifest, callback) {
	manifest.cases.forEach(function(item) {
		if (onlyCase && item.id !== onlyCase) return;
		if (item.groups) {
			item.groups.forEach(function(group) {
				group.outputs.forEach(function(output) {
					callback(item.id, output);
				});
			});
		} else {
			item.outputs.forEach(function(output) {
				callback(item.id, output);
			});
		}
	});
}

async function main() {
	if (!fs.existsSync(currentDir)) {
		throw new Error("没有本次运行结果：" + currentDir + "，请先执行 node tools/golden-check.mjs");
	}
	const baseline = readManifest(baselineDir);
	const current = readManifest(currentDir);
	const currentMap = new Map();
	eachOutput(current, function(caseId, output) {
		currentMap.set(caseId + "/" + output.file, output);
	});

	const browser = await launchBrowser();
	const rows = [];
	try {
		const page = await openPage(browser);
		const jobs = [];
		eachOutput(baseline, function(caseId, output) {
			const key = caseId + "/" + output.file;
			const other = currentMap.get(key);
			const fileA = path.join(baselineDir, caseId, output.file);
			const fileB = path.join(currentDir, caseId, output.file);
			if (!other) {
				rows.push({ key: key, state: "本次缺少" });
				return;
			}
			if (!fs.existsSync(fileB)) {
				rows.push({ key: key, state: "本次缺少" });
				return;
			}
			if (/\.gif$/i.test(output.file)) {
				const same = output.sha256 === other.sha256;
				rows.push({ key: key, state: same ? "一致（字节）" : "GIF 字节不同" });
				if (!same) jobs.push({ key: key, fileA: fileA, fileB: fileB });
			} else {
				jobs.push({ key: key, fileA: fileA, fileB: fileB, pixels: true });
			}
		});
		eachOutput(current, function(caseId, output) {
			const key = caseId + "/" + output.file;
			if (!fs.existsSync(path.join(baselineDir, caseId, output.file))) {
				rows.push({ key: key, state: "基线缺少（新增）" });
			}
		});

		fs.rmSync(outDir, { recursive: true, force: true });
		fs.mkdirSync(outDir, { recursive: true });
		let exported = 0;
		for (const job of jobs) {
			let label = "";
			if (job.pixels) {
				const result = await comparePixels(page, job.fileA, job.fileB);
				if (result.sizeMismatch) {
					label = "尺寸 " + result.a.join("x") + " → " + result.b.join("x");
				} else if (result.ratio > 0) {
					label = "像素差异 " + (result.ratio * 100).toFixed(4) + "%";
				}
				rows.push({ key: job.key, state: label || "一致" });
				if (!label) continue;
			} else {
				label = "GIF 首帧对比";
			}
			const base64 = await composeDiff(page, job.fileA, job.fileB);
			const name = job.key.replace(/\//g, "-") + ".png";
			fs.writeFileSync(path.join(outDir, name), Buffer.from(base64, "base64"));
			exported++;
		}
		console.log("[golden-diff] 导出 " + exported + " 张对比图到 " + path.relative(process.cwd(), outDir) + "/");
	} finally {
		await browser.close();
	}

	rows.forEach(function(row) {
		console.log("  " + row.state.padEnd(16, " ") + row.key);
	});
}

main().catch(function(error) {
	console.error("[golden-diff] 失败：" + error.message);
	process.exit(1);
});
