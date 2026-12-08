import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";
import { createWorld, HANDLES } from "./helpers/crop-world.mjs";

const SP = loadCore();
const NS = 1e6;

function percentile(sorted, ratio) {
	const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * ratio) - 1));
	return sorted[index] / 1000;
}

function summarize(name, samples, wallNs) {
	const sorted = samples.slice().sort();
	let sum = 0;
	for (let i = 0; i < samples.length; i++) sum += samples[i];
	return {
		name: name,
		count: samples.length,
		opsPerSec: samples.length / (wallNs / 1e9),
		avgUs: sum / samples.length / 1000,
		p50Us: percentile(sorted, 0.5),
		p95Us: percentile(sorted, 0.95),
		p99Us: percentile(sorted, 0.99),
		maxUs: sorted[sorted.length - 1] / 1000
	};
}

function measure(name, count, run) {
	const samples = new Float64Array(count);
	for (let i = 0; i < Math.min(3000, Math.floor(count / 10)); i++) run(i);
	const start = process.hrtime.bigint();
	for (let i = 0; i < count; i++) {
		const begin = process.hrtime.bigint();
		run(i);
		samples[i] = Number(process.hrtime.bigint() - begin);
	}
	const wall = Number(process.hrtime.bigint() - start);
	return summarize(name, samples, wall);
}

function printRows(rows) {
	console.log("\n场景 | 样本 | ops/s | 平均(µs) | p50(µs) | p95(µs) | p99(µs) | 最大(µs)");
	console.log("--- | ---: | ---: | ---: | ---: | ---: | ---: | ---:");
	rows.forEach(function (row) {
		console.log(row.name + " | " + row.count + " | " + row.opsPerSec.toFixed(0) + " | " +
			row.avgUs.toFixed(2) + " | " + row.p50Us.toFixed(2) + " | " + row.p95Us.toFixed(2) + " | " +
			row.p99Us.toFixed(2) + " | " + row.maxUs.toFixed(2));
	});
}

test("拖动与八点拉伸性能：吞吐、延迟分位数与稳定性", function () {
	const rows = [];
	const heapBefore = process.memoryUsage().heapUsed;
	if (typeof global.gc === "function") global.gc();

	/* 基础拖动：鼠标 10 万次，触摸 10 万次 */
	(function () {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, ratio: 1 });
		const center = world.center();
		const session = world.beginDrag(center.x, center.y, "mouse");
		rows.push(measure("拖动-鼠标", 100000, function (i) {
			session.move(center.x + ((i & 1) ? 60 : -60), center.y + ((i & 3) < 2 ? 40 : -40));
		}));
		session.end();
	})();

	(function () {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, ratio: 1 });
		const center = world.center();
		const session = world.beginDrag(center.x, center.y, "touch");
		rows.push(measure("拖动-触摸", 100000, function (i) {
			session.move(center.x + ((i & 1) ? 50 : -50), center.y + ((i & 3) < 2 ? 35 : -35));
		}));
		session.end();
	})();

	/* 八个拉伸点：每个 2 万次 */
	const resizeRows = [];
	HANDLES.forEach(function (handle) {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 200, cropH: 200, ratio: 1 });
		const session = world.beginResize(handle, "mouse");
		const row = measure("拉伸-" + handle, 20000, function (i) {
			session.move((i & 1) ? 12 : -12, (i & 3) < 2 ? 12 : -12);
		});
		session.end();
		resizeRows.push(row);
		rows.push(row);
	});

	(function () {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 200, cropH: 200, ratio: 1 });
		const session = world.beginResize("Rightmiddle", "touch");
		rows.push(measure("拉伸-触摸", 50000, function (i) {
			session.move((i & 1) ? 15 : -15, 0);
		}));
		session.end();
	})();

	/* 大编辑区 + 旋转状态 */
	(function () {
		const world = createWorld(SP, { relatW: 1200, relatH: 800, cropW: 200, ratio: 1 });
		const center = world.center();
		world.rotate("right");
		const rotatedCenter = world.center();
		const session = world.beginDrag(rotatedCenter.x, rotatedCenter.y, "mouse");
		rows.push(measure("拖动-旋转90°", 50000, function (i) {
			session.move(rotatedCenter.x + ((i & 1) ? 40 : -40), rotatedCenter.y + ((i & 3) < 2 ? 30 : -30));
		}));
		session.end();

		const world2 = createWorld(SP, { relatW: 1200, relatH: 800, cropW: 200, ratio: 1 });
		const c2 = world2.center();
		const session2 = world2.beginDrag(c2.x, c2.y, "mouse");
		rows.push(measure("拖动-大编辑区", 50000, function (i) {
			session2.move(c2.x + ((i & 1) ? 80 : -80), c2.y + ((i & 3) < 2 ? 50 : -50));
		}));
		session2.end();
	})();

	if (typeof global.gc === "function") global.gc();
	const heapAfter = process.memoryUsage().heapUsed;
	printRows(rows);
	console.log("\n堆内存变化（仅参考，未强制 GC）：" + ((heapAfter - heapBefore) / 1024 / 1024).toFixed(2) + " MB");
	console.log("拉伸八点平均 p99：" + (resizeRows.reduce(function (sum, row) { return sum + row.p99Us; }, 0) / resizeRows.length).toFixed(2) + " µs");

	/* 阈值保持宽松，避免不同机器抖动导致误报，同时能拦住数量级退化 */
	const drag = rows.find(function (row) { return row.name === "拖动-鼠标"; });
	const resize = resizeRows[0];
	assert.ok(drag && drag.opsPerSec > 20000, "鼠标拖动吞吐异常：" + (drag && drag.opsPerSec));
	assert.ok(drag && drag.avgUs < 200, "鼠标拖动平均延迟异常：" + (drag && drag.avgUs));
	assert.ok(drag && drag.p99Us < 2000, "鼠标拖动 p99 延迟异常：" + (drag && drag.p99Us));
	assert.ok(resize && resize.opsPerSec > 10000, "拉伸吞吐异常：" + (resize && resize.opsPerSec));
	assert.ok(resize && resize.avgUs < 300, "拉伸平均延迟异常：" + (resize && resize.avgUs));
	assert.ok(resize && resize.p99Us < 3000, "拉伸 p99 延迟异常：" + (resize && resize.p99Us));
});
