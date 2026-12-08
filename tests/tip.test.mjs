import test from "node:test";
import assert from "node:assert/strict";
import { loadCore } from "./helpers/load-core.mjs";

const ShearPhoto = loadCore();

/*提示节点：模拟 DOM 中挂在插件根节点下的提示条*/
function createTipInstance() {
	const scope = {};
	const point = {
		parentNode: scope,
		className: "point",
		style: { setProperty() {} },
		setAttribute() {},
		getElementsByTagName() {
			return [];
		}
	};
	const textNode = { textContent: "" };
	let drawCount = 0;
	let switchCount = 0;
	const st = {
		arg: { scope },
		dom: null,
		_destroyed: false,
		_pointClip: false,
		_pointNode: false,
		_pointTextNode: false,
		_tipNode: false,
		_tipTextNode: false,
		_tipStyle: false,
		_tipTimer: null,
		/*真实实现会创建节点和动画；这里只记录是否重建、是否触发切换动画*/
		pointhandle(time, speed, text) {
			drawCount++;
			point.className = "point";
			textNode.textContent = text;
			this._pointNode = point;
			this._pointTextNode = textNode;
			this._pointSwitch = function() {
				switchCount++;
			};
		}
	};
	Object.setPrototypeOf(st, ShearPhoto.prototype);
	return {
		st,
		point,
		textNode,
		counts() {
			return { drawCount, switchCount };
		}
	};
}

test("提示内容切换：两个动画类交替出现，不会叠加", function() {
	const st = Object.create(ShearPhoto.prototype);
	const point = { className: "point" };

	st.switchPoint(point);
	assert.equal(point.className, "point sp-point-switch-a");
	st.switchPoint(point);
	assert.equal(point.className, "point sp-point-switch-b");
	st.switchPoint(point);
	assert.equal(point.className, "point sp-point-switch-a");

	for (let i = 0; i < 50; i++) st.switchPoint(point);
	const classes = point.className.split(/\s+/);
	assert.equal(classes.filter(function(name) {
		return name.indexOf("sp-point-switch-") === 0;
	}).length, 1, "动画类不能叠加");
});

test("showTip：内容没变时复用节点，不重建也不播动画", function() {
	const rig = createTipInstance();
	assert.equal(rig.st.showTip("加载中"), true);
	assert.equal(rig.counts().drawCount, 1);
	assert.equal(rig.textNode.textContent, "加载中");

	assert.equal(rig.st.showTip("加载中"), true);
	assert.equal(rig.counts().drawCount, 1, "相同内容不应重建节点");
	assert.equal(rig.counts().switchCount, 0, "相同内容不应播放切换动画");
});

test("showTip：内容变化时原地更新并播放切换动画", function() {
	const rig = createTipInstance();
	rig.st.showTip("第一步");
	rig.st.showTip("第二步");
	assert.equal(rig.textNode.textContent, "第二步");
	assert.equal(rig.counts().drawCount, 1, "显示中应复用节点");
	assert.equal(rig.counts().switchCount, 1);
});

test("showTip：切换类型只更新样式并播放切换动画", function() {
	const rig = createTipInstance();
	rig.st.showTip("加载中", { type: "wait" });
	assert.equal(rig.st._tipStyle.position, 1);

	rig.st.showTip("加载中", { type: "error" });
	assert.equal(rig.st._tipStyle.position, 0);
	assert.equal(rig.st._tipStyle.background, "#f4102b");
	assert.equal(rig.counts().switchCount, 1);
});

test("showTip：duration 到期自动收起", async function() {
	const rig = createTipInstance();
	let hidden = 0;
	rig.st._pointHide = function() {
		hidden++;
	};
	rig.st.showTip("稍后关闭", { duration: 15 });
	await new Promise(function(resolve) {
		setTimeout(resolve, 40);
	});
	assert.equal(hidden, 1);
	assert.equal(rig.st._tipNode, false);
});

test("hideTip：手动收起会清掉 duration 定时器，不会重复收起", async function() {
	const rig = createTipInstance();
	let hidden = 0;
	rig.st._pointHide = function() {
		hidden++;
	};
	rig.st.showTip("手动关闭", { duration: 30 });
	assert.equal(rig.st.hideTip(), true);
	await new Promise(function(resolve) {
		setTimeout(resolve, 60);
	});
	assert.equal(hidden, 1);
});

test("showTip：空文本或未初始化时直接返回 false", function() {
	const rig = createTipInstance();
	assert.equal(rig.st.showTip("   "), false);
	rig.st.arg = null;
	assert.equal(rig.st.showTip("提示"), false);
});
