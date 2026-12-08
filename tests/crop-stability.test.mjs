import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";
import { createWorld, HANDLES } from "./helpers/crop-world.mjs";

const SP = loadCore();
const EPS = 0.51;

function finite(value) {
	return typeof value === "number" && Number.isFinite(value);
}

/* 当前布局下截框的可行最小尺寸：空间不足时允许小于 Min */
function feasibleMin(inst) {
	const ratio = inst.arg.proportional[0];
	let minW = Math.min(inst.Min, inst.relatW);
	let minH = Math.min(inst.Min, inst.relatH);
	if (ratio > 0) {
		const ratioMaxH = Math.min(inst.relatH, Math.floor(inst.relatW / ratio));
		const ratioMaxW = Math.floor(ratioMaxH * ratio);
		minH = Math.min(minH, ratioMaxH);
		minW = Math.min(minW, ratioMaxW);
	}
	return [minW, minH];
}

/* 所有操作后的统一不变量：数字有效、截框在图内、比例不漂、尺寸不小于可行下限 */
function checkState(world, tag, violations) {
	const inst = world.inst;
	const s = world.snap();
	const ratio = inst.arg.proportional[0];
	const record = function (name, detail) {
		if (violations.length < 12) violations.push(tag + " | " + name + " | " + detail);
	};
	if (![s.left, s.top, s.w, s.h, s.relatW, s.relatH].every(finite)) {
		record("NaN", JSON.stringify(s));
		return false;
	}
	if (s.left < -EPS) record("越出左边界", JSON.stringify(s));
	if (s.top < -EPS) record("越出上边界", JSON.stringify(s));
	if (s.left + s.w > s.relatW + EPS) record("越出右边界", JSON.stringify(s));
	if (s.top + s.h > s.relatH + EPS) record("越出下边界", JSON.stringify(s));
	if (s.w > s.relatW + EPS) record("宽度超过图片区域", JSON.stringify(s));
	if (s.h > s.relatH + EPS) record("高度超过图片区域", JSON.stringify(s));
	if (s.w < 1 - EPS || s.h < 1 - EPS) record("尺寸过小", JSON.stringify(s));
	const min = feasibleMin(inst);
	/* 空间本身不足 Min 时，截框会退化为占满可用空间；自由比例还会在图片缩小时
	   临时低于 Min，因此最小尺寸只在固定比例下作为必须满足的条件 */
	const spaceEnough = Math.min(s.relatW, s.relatH) >= inst.Min - 0.01;
	if (spaceEnough && ratio > 0) {
		if (s.w < min[0] - 1.01) record("宽度低于可行最小值", JSON.stringify({ s, min }));
		if (s.h < min[1] - 1.01) record("高度低于可行最小值", JSON.stringify({ s, min }));
	}
	/* 比例按像素误差判断，避免小尺寸下 1px 取整被误报为比例漂移 */
	if (ratio > 0 && s.h > 0 && spaceEnough && Math.abs(s.w - s.h * ratio) > 2.01) {
		record("比例漂移", "w=" + s.w + " h=" + s.h + " 目标比例=" + ratio + " " + JSON.stringify(s));
	}
	const saveL = inst.saveL;
	const saveT = inst.saveT;
	if (saveL !== false && Math.abs(saveL - (s.left + inst.relatL)) > 0.01) {
		record("saveL 不同步", "saveL=" + saveL + " left+relatL=" + (s.left + inst.relatL));
	}
	if (saveT !== false && Math.abs(saveT - (s.top + inst.relatT)) > 0.01) {
		record("saveT 不同步", "saveT=" + saveT + " top+relatT=" + (s.top + inst.relatT));
	}
	return violations.length === 0;
}

/* 缩放后若截框没有被边界夹住，中心必须保持；被夹住时允许贴边平移 */
function centerCanStay(world, beforeCenter, before) {
	const s = world.snap();
	const desiredX = beforeCenter.x - world.inst.relatL - s.w / 2;
	const desiredY = beforeCenter.y - world.inst.relatT - s.h / 2;
	return desiredX >= -0.01 && desiredX <= s.relatW - s.w + 0.01 &&
		desiredY >= -0.01 && desiredY <= s.relatH - s.h + 0.01;
}

function previewMatchesImage(world, tag, violations) {
	const inst = world.inst;
	const cssW = parseFloat(inst.arg.ImgMain.style.width) || 0;
	const cssH = parseFloat(inst.arg.ImgMain.style.height) || 0;
	const wh = inst.preview.WH || [];
	if (!finite(wh[0]) || !finite(wh[1])) {
		violations.push(tag + " | preview.WH 无效 | " + JSON.stringify(wh));
		return;
	}
	if (Math.abs(wh[0] - cssW) > 1 || Math.abs(wh[1] - cssH) > 1) {
		violations.push(tag + " | preview.WH 未同步 | WH=" + JSON.stringify(wh) + " css=" + cssW + "x" + cssH);
	}
}

test("视口宽度变化：各种尺寸下截框不越界、比例不漂移、恢复后尺寸还原", function () {
	const widths = [140, 180, 240, 320, 480, 640, 900, 1200];
	const ratios = [0, 1, 3 / 4, 4 / 3];
	widths.forEach(function (width) {
		ratios.forEach(function (ratio) {
			const height = Math.max(100, Math.round(width * 0.7));
			const world = createWorld(SP, {
				relatW: 600,
				relatH: 400,
				cropW: 130,
				ratio: ratio,
				min: 50
			});
			const violations = [];
			world.resizeViewport(width, height);
			checkState(world, "视口=" + width + "x" + height + " 比例=" + ratio, violations);
			assert.deepEqual(violations, [], violations.join("\n"));
		});
	});

	/* 从 600x400 缩到极小视口再恢复：尺寸和中心都应还原 */
	ratios.forEach(function (ratio) {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, ratio: ratio, min: 50 });
		const before = world.snap();
		const beforeCenter = world.center();
		const violations = [];
		world.resizeViewport(160, 120);
		checkState(world, "缩到 160x120 后", violations);
		world.resizeViewport(600, 400);
		checkState(world, "恢复到 600x400 后", violations);
		const after = world.snap();
		const afterCenter = world.center();
		assert.ok(Math.abs(after.w - before.w) <= 2, "恢复后宽度应还原：" + before.w + " -> " + after.w);
		assert.ok(Math.abs(after.h - before.h) <= 2, "恢复后高度应还原：" + before.h + " -> " + after.h);
		assert.ok(Math.abs(afterCenter.x - beforeCenter.x) <= 2, "恢复后横向中心应还原");
		assert.ok(Math.abs(afterCenter.y - beforeCenter.y) <= 2, "恢复后纵向中心应还原");
		assert.deepEqual(violations, [], violations.join("\n"));
	});
});

test("拖动截框：鼠标与触摸位移一致，边界正确夹紧", function () {
	const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, cropH: 130, ratio: 1 });
	const start = world.snap();
	const startCenter = world.center();

	/* 鼠标拖动 +80,+60 */
	world.drag(startCenter.x, startCenter.y, startCenter.x + 80, startCenter.y + 60, "mouse");
	let now = world.snap();
	assert.ok(Math.abs(now.left - (start.left + 80)) <= 0.51, "鼠标拖动横向位移不正确：" + now.left);
	assert.ok(Math.abs(now.top - (start.top + 60)) <= 0.51, "鼠标拖动纵向位移不正确：" + now.top);

	/* 触摸拖动回原位，结果应与鼠标一致 */
	const center = world.center();
	world.drag(center.x, center.y, center.x - 80, center.y - 60, "touch");
	now = world.snap();
	assert.ok(Math.abs(now.left - start.left) <= 0.51, "触摸拖动未回到原位：" + now.left);
	assert.ok(Math.abs(now.top - start.top) <= 0.51, "触摸拖动未回到原位：" + now.top);

	/* 拖出左上角和右下角，必须夹在图片范围内 */
	world.drag(world.center().x, world.center().y, -9999, -9999, "mouse");
	now = world.snap();
	assert.ok(now.left >= -EPS && now.top >= -EPS, "拖出左上角后未夹紧：" + JSON.stringify(now));
	world.drag(world.center().x, world.center().y, 99999, 99999, "touch");
	now = world.snap();
	assert.ok(now.left + now.w <= now.relatW + EPS, "拖出右下角后横向未夹紧：" + JSON.stringify(now));
	assert.ok(now.top + now.h <= now.relatH + EPS, "拖出右下角后纵向未夹紧：" + JSON.stringify(now));

	const violations = [];
	checkState(world, "拖动边界夹紧后", violations);
	assert.deepEqual(violations, [], violations.join("\n"));
});

test("八个拉伸点：对角锚点固定，中间点垂直方向中心不漂移", function () {
	const deltas = {
		Topleft: [-24, -24],
		Topmiddle: [0, -24],
		TopRight: [24, -24],
		leftmiddle: [-24, 0],
		Rightmiddle: [24, 0],
		Bottomleft: [-24, 24],
		Bottommiddle: [0, 24],
		BottomRight: [24, 24]
	};
	HANDLES.forEach(function (handle) {
		["mouse", "touch"].forEach(function (mode) {
			const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 200, cropH: 200, ratio: 1 });
			const before = world.snap();
			const beforeCenter = world.center();
			const delta = deltas[handle];
			world.resize(handle, delta[0], delta[1], mode);
			const after = world.snap();
			const afterCenter = world.center();
			const tag = handle + " " + mode;

			/* 对角锚点：上边动则下边不动，左边动则右边不动 */
			if (handle.indexOf("Top") === 0) {
				assert.ok(Math.abs((after.top + after.h) - (before.top + before.h)) <= EPS, tag + " 下边锚点漂移");
			}
			if (handle.indexOf("Bottom") === 0) {
				assert.ok(Math.abs(after.top - before.top) <= EPS, tag + " 上边锚点漂移");
			}
			if (handle.indexOf("left") > -1) {
				assert.ok(Math.abs((after.left + after.w) - (before.left + before.w)) <= EPS, tag + " 右边锚点漂移");
			}
			if (handle.indexOf("Right") > -1) {
				assert.ok(Math.abs(after.left - before.left) <= EPS, tag + " 左边锚点漂移");
			}
			/* 中间点只改一个方向，另一方向的中心必须保持 */
			if (handle === "Topmiddle" || handle === "Bottommiddle") {
				assert.ok(Math.abs(afterCenter.x - beforeCenter.x) <= EPS, tag + " 横向中心漂移");
			}
			if (handle === "leftmiddle" || handle === "Rightmiddle") {
				assert.ok(Math.abs(afterCenter.y - beforeCenter.y) <= EPS, tag + " 纵向中心漂移");
			}

			const violations = [];
			checkState(world, tag + " 向外拉伸", violations);
			assert.deepEqual(violations, [], violations.join("\n"));

			/* 反方向拉回，继续检查锚点和比例 */
			world.resize(handle, -delta[0], -delta[1], mode === "mouse" ? "touch" : "mouse");
			const back = world.snap();
			const backCenter = world.center();
			if (handle === "Topmiddle" || handle === "Bottommiddle") {
				assert.ok(Math.abs(backCenter.x - afterCenter.x) <= EPS, tag + " 拉回后横向中心漂移");
			}
			if (handle === "leftmiddle" || handle === "Rightmiddle") {
				assert.ok(Math.abs(backCenter.y - afterCenter.y) <= EPS, tag + " 拉回后纵向中心漂移");
			}
			checkState(world, tag + " 拉回", violations);
			assert.deepEqual(violations, [], violations.join("\n"));
		});
	});
});

test("八个拉伸点向内拉到底：截框不小于 Min 且不越界", function () {
	const inward = {
		Topleft: [500, 500],
		Topmiddle: [0, 500],
		TopRight: [-500, 500],
		leftmiddle: [500, 0],
		Rightmiddle: [-500, 0],
		Bottomleft: [500, -500],
		Bottommiddle: [0, -500],
		BottomRight: [-500, -500]
	};
	HANDLES.forEach(function (handle) {
		const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 200, cropH: 200, ratio: 1, min: 50 });
		const delta = inward[handle];
		world.resize(handle, delta[0], delta[1], "mouse");
		const s = world.snap();
		const violations = [];
		checkState(world, handle + " 向内拉到底", violations);
		assert.deepEqual(violations, [], violations.join("\n"));
		assert.ok(s.w >= 49.01 && s.h >= 49.01, handle + " 向内拉到底小于 Min：" + s.w + "x" + s.h);
	});
});

test("双指缩放截框：中心保持、比例正确、不越界", function () {
	const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, cropH: 130, ratio: 1, min: 50 });
	/* 先拖偏，确认双指缩放不会把截框拉回中心 */
	const c = world.center();
	world.drag(c.x, c.y, c.x - 90, c.y - 40, "touch");
	const center = world.center();
	const start = world.snap();
	const violations = [];

	world.pinch(1.5, false);
	let s = world.snap();
	let cc = world.center();
	assert.ok(s.w > start.w, "双指放大后截框应变大");
	assert.ok(Math.abs(cc.x - center.x) <= 1.01 && Math.abs(cc.y - center.y) <= 1.01, "双指放大后中心漂移");
	checkState(world, "双指放大", violations);

	/* 连续缩小到底，中心保持、尺寸不小于 Min */
	for (let i = 0; i < 8; i++) {
		world.pinch(0.7, i % 2 === 0);
		cc = world.center();
		assert.ok(Math.abs(cc.x - center.x) <= 1.01, "双指缩小第 " + (i + 1) + " 次横向中心漂移");
		assert.ok(Math.abs(cc.y - center.y) <= 1.01, "双指缩小第 " + (i + 1) + " 次纵向中心漂移");
		checkState(world, "双指缩小第 " + (i + 1) + " 次", violations);
	}
	s = world.snap();
	assert.ok(s.w >= 49.01 && s.h >= 49.01, "双指缩小到底小于 Min：" + s.w + "x" + s.h);
	assert.deepEqual(violations, [], violations.join("\n"));
});

test("底部工具栏缩小：拖偏的截框不被瞬移到中间，缩到最小仍在图片内", function () {
	const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, cropH: 130, ratio: 1 });
	/* 先真实拖到偏左位置，模拟用户已经放好截框 */
	const c = world.center();
	world.drag(c.x, c.y, c.x - 120, c.y - 60, "mouse");

	const violations = [];
	const stepCount = 36;
	const from = world.zoomLForScale(world.currentScale());
	let previous = world.snap();
	let previousCenter = world.center();
	for (let i = 1; i <= stepCount; i++) {
		const L = from + (0 - from) * i / stepCount;
		world.slideZoomTo(L);
		const current = world.snap();
		const currentCenter = world.center();
		checkState(world, "工具栏缩小第 " + i + " 步", violations);
		/* 未被边界夹住时必须保持中心；被夹住时允许沿边平移 */
		if (centerCanStay(world, previousCenter, previous)) {
			assert.ok(Math.abs(currentCenter.x - previousCenter.x) <= 1.01,
				"第 " + i + " 步横向中心瞬移：" + previousCenter.x + " -> " + currentCenter.x);
			assert.ok(Math.abs(currentCenter.y - previousCenter.y) <= 1.01,
				"第 " + i + " 步纵向中心瞬移：" + previousCenter.y + " -> " + currentCenter.y);
		}
		previous = current;
		previousCenter = currentCenter;
	}
	/* 到最小时截框不能超出图片 */
	const minState = world.snap();
	assert.ok(minState.left >= -EPS && minState.top >= -EPS, "缩到最小时越出左上角");
	assert.ok(minState.left + minState.w <= minState.relatW + EPS, "缩到最小时越出右边");
	assert.ok(minState.top + minState.h <= minState.relatH + EPS, "缩到最小时越出下边");
	assert.deepEqual(violations, [], violations.join("\n"));

	/* 从最小放大回 1 倍，继续检查不越界 */
	for (let i = 1; i <= stepCount; i++) {
		const L = (0 + from) * i / stepCount;
		world.slideZoomTo(L);
		checkState(world, "工具栏放大第 " + i + " 步", violations);
	}
	assert.deepEqual(violations, [], violations.join("\n"));

	/* 反复放大缩小 40 轮，未被夹住时中心漂移不超过 1px */
	const one = world.zoomLForScale(1);
	const half = world.zoomLForScale(0.6);
	const anchor = world.center();
	for (let i = 0; i < 40; i++) {
		world.slideZoom(12, one, half);
		world.slideZoom(12, half, one);
		const now = world.center();
		const s = world.snap();
		if (s.imgW >= s.w && s.imgH >= s.h) {
			assert.ok(Math.abs(now.x - anchor.x) <= 1.01, "缩放循环后横向漂移：" + (now.x - anchor.x));
			assert.ok(Math.abs(now.y - anchor.y) <= 1.01, "缩放循环后纵向漂移：" + (now.y - anchor.y));
		}
		checkState(world, "缩放循环第 " + (i + 1) + " 轮", violations);
	}
	/* Zoom(1) 不应改变截框 */
	const beforeNoop = world.snap();
	for (let i = 0; i < 50; i++) world.zoom(1);
	const afterNoop = world.snap();
	assert.ok(Math.abs(afterNoop.left - beforeNoop.left) <= 1.01, "Zoom(1) 横向漂移");
	assert.ok(Math.abs(afterNoop.top - beforeNoop.top) <= 1.01, "Zoom(1) 纵向漂移");
	assert.ok(Math.abs(afterNoop.w - beforeNoop.w) <= 1.01, "Zoom(1) 宽度漂移");
	assert.ok(Math.abs(afterNoop.h - beforeNoop.h) <= 1.01, "Zoom(1) 高度漂移");
	assert.deepEqual(violations, [], violations.join("\n"));
});

test("旋转与视口、缩小组合：截框不出图，四次旋转复位，预览基准同步", function () {
	const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, cropH: 130, ratio: 1 });
	const violations = [];
	const initial = world.snap();
	const initialCenter = world.center();

	/* 旋转 90 度后连续缩到最小：用户重点提醒的场景 */
	world.rotate("right");
	checkState(world, "旋转 90 度后", violations);
	previewMatchesImage(world, "旋转 90 度后", violations);
	world.slideZoom(24, world.zoomLForScale(world.currentScale()), 0);
	checkState(world, "旋转 90 度后缩到最小", violations);
	previewMatchesImage(world, "旋转 90 度后缩到最小", violations);
	world.slideZoom(24, 0, world.zoomLForScale(1));
	checkState(world, "旋转 90 度后恢复 1 倍", violations);

	/* 再旋转 3 次（合计 4 次，方向回正），中间穿插视口变化 */
	for (let i = 0; i < 3; i++) {
		world.rotate("right");
		checkState(world, "第 " + (i + 2) + " 次旋转", violations);
		previewMatchesImage(world, "第 " + (i + 2) + " 次旋转", violations);
		const sizes = [[320, 240], [900, 600], [420, 300]];
		const size = sizes[i];
		world.resizeViewport(size[0], size[1]);
		checkState(world, "第 " + (i + 2) + " 次旋转后视口 " + size[0] + "x" + size[1], violations);
		previewMatchesImage(world, "第 " + (i + 2) + " 次旋转后视口", violations);
	}
	world.resizeViewport(600, 400);
	checkState(world, "四次旋转后恢复 600x400", violations);
	previewMatchesImage(world, "四次旋转后恢复 600x400", violations);
	const final = world.snap();
	assert.equal(world.inst.rotate, 0, "四次旋转后角度应归零");
	assert.ok(Math.abs(final.imgW - initial.imgW) <= 1, "四次旋转后图片宽度应还原：" + initial.imgW + " -> " + final.imgW);
	assert.ok(Math.abs(final.imgH - initial.imgH) <= 1, "四次旋转后图片高度应还原：" + initial.imgH + " -> " + final.imgH);
	assert.ok(Math.abs(world.center().x - initialCenter.x) <= 2, "四次旋转后横向中心应还原");
	assert.ok(Math.abs(world.center().y - initialCenter.y) <= 2, "四次旋转后纵向中心应还原");
	assert.deepEqual(violations, [], violations.join("\n"));
});

test("视口先缩到 300、导入后旋转、再回 PC：截图区大图始终居中", function () {
	const flows = [
		{ small: [300, 200], big: [600, 400] },
		{ small: [280, 420], big: [900, 600] },
		{ small: [320, 240], big: [700, 500] }
	];
	flows.forEach(function (flow) {
		["left", "right"].forEach(function (direction) {
			const world = createWorld(SP, {
				relatW: flow.big[0],
				relatH: flow.big[1],
				cropW: 130,
				ratio: 1
			});
			world.resizeViewport(flow.small[0], flow.small[1]);
			let center = world.imageCenter();
			assert.ok(Math.abs(center.x - flow.small[0] / 2) <= 1 && Math.abs(center.y - flow.small[1] / 2) <= 1,
				"小视口导入后大图未居中：" + JSON.stringify({ flow, center }));

			world.rotate(direction);
			center = world.imageCenter();
			assert.ok(Math.abs(center.x - flow.small[0] / 2) <= 1 && Math.abs(center.y - flow.small[1] / 2) <= 1,
				"小视口旋转后大图未居中：" + JSON.stringify({ flow, direction, center }));

			world.resizeViewport(flow.big[0], flow.big[1]);
			center = world.imageCenter();
			assert.ok(Math.abs(center.x - flow.big[0] / 2) <= 1 && Math.abs(center.y - flow.big[1] / 2) <= 1,
				"回到 PC 后大图未居中：" + JSON.stringify({ flow, direction, center }));
		});
	});
});

test("预览基准尺寸复用同一数组，视口/旋转/缩放后仍同步", function () {
	const world = createWorld(SP, { relatW: 600, relatH: 400, cropW: 130, ratio: 1 });
	const wh = world.inst.preview.WH;
	const violations = [];
	assert.ok(Array.isArray(wh), "preview.WH 应为数组");
	previewMatchesImage(world, "初始", violations);

	world.resizeViewport(300, 200);
	assert.equal(world.inst.preview.WH, wh, "视口变化后不应重新分配 preview.WH");
	previewMatchesImage(world, "视口变化后", violations);

	world.rotate("right");
	assert.equal(world.inst.preview.WH, wh, "旋转后不应重新分配 preview.WH");
	previewMatchesImage(world, "旋转后", violations);

	world.slideZoomTo(world.zoomLForScale(0.8));
	assert.equal(world.inst.preview.WH, wh, "缩小时不应重新分配 preview.WH");
	previewMatchesImage(world, "缩小时", violations);

	world.slideZoomTo(world.zoomLForScale(1.2));
	assert.equal(world.inst.preview.WH, wh, "放大时不应重新分配 preview.WH");
	previewMatchesImage(world, "放大时", violations);

	world.resizeViewport(600, 400);
	assert.equal(world.inst.preview.WH, wh, "恢复视口后不应重新分配 preview.WH");
	previewMatchesImage(world, "恢复视口后", violations);
	assert.deepEqual(violations, [], violations.join("\n"));
});

test("频繁混合操作随机压力：拖动/八点拉伸/工具栏缩放/双指/旋转/视口", function () {
	const configs = [
		{ relatW: 600, relatH: 400, cropW: 130, ratio: 1, min: 50 },
		{ relatW: 480, relatH: 320, cropW: 100, ratio: 4 / 3, min: 40 },
		{ relatW: 360, relatH: 640, cropW: 120, ratio: 0, min: 50 },
		{ relatW: 800, relatH: 600, cropW: 250, ratio: 3 / 4, min: 60, max: 500 },
		{ relatW: 300, relatH: 300, cropW: 60, ratio: 1, min: 50 },
		{ relatW: 1024, relatH: 768, cropW: 400, ratio: 2, min: 80 }
	];
	const seeds = [1, 2, 3, 4, 5, 6];
	const iterations = 1200;
	const violations = [];

	function random(seed) {
		let state = seed >>> 0;
		return function () {
			state = (state + 0x6D2B79F5) | 0;
			let t = Math.imul(state ^ (state >>> 15), 1 | state);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	configs.forEach(function (config, ci) {
		seeds.forEach(function (seed) {
			const world = createWorld(SP, config);
			const rnd = random(seed * 977 + ci);
			for (let i = 0; i < iterations; i++) {
				const op = rnd();
				const tag = "配置" + ci + " 种子" + seed + " 第" + i + "步";
				if (op < 0.2) {
					const center = world.center();
					world.drag(center.x, center.y,
						center.x + (rnd() - 0.5) * 1200,
						center.y + (rnd() - 0.5) * 900,
						rnd() < 0.5 ? "mouse" : "touch");
				} else if (op < 0.5) {
					const handle = HANDLES[Math.floor(rnd() * HANDLES.length)];
					const dx = (rnd() - 0.5) * 260;
					const dy = (rnd() - 0.5) * 260;
					world.resize(handle, dx, dy, rnd() < 0.5 ? "mouse" : "touch");
				} else if (op < 0.7) {
					const range = world.zoomRange();
					world.slideZoomTo(rnd() * range.maxL);
					/* 与工具栏拖动一致：每步都按当前滑块位置重新取参数 */
				} else if (op < 0.8) {
					world.pinch(0.5 + rnd() * 2.5, rnd() < 0.5);
				} else if (op < 0.9) {
					world.rotate(rnd() < 0.5 ? "left" : "right");
				} else {
					const width = Math.max(140, Math.round(140 + rnd() * 860));
					const height = Math.max(100, Math.round(width * (0.5 + rnd() * 0.8)));
					world.resizeViewport(width, height);
				}
				checkState(world, tag, violations);
				previewMatchesImage(world, tag, violations);
				if (violations.length >= 12) break;
			}
		});
	});
	assert.deepEqual(violations, [], violations.join("\n"));
});
