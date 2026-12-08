/**
 * 特效 Worker 生命周期单元测试
 * 覆盖：Worker 复用、空闲自动释放与重建、release 拒绝排队任务、解码位图释放、不支持时的降级。
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coreCode = fs.readFileSync(path.join(root, "shearphoto_common/js/ShearPhoto.js"), "utf8");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createEnv(options = {}) {
	const state = {
		workers: [],
		closedBitmaps: 0,
		noReply: false,
		resolveDecode: null
	};

	class FakeWorker {
		constructor(url) {
			this.url = url;
			this.terminated = false;
			this.posted = [];
			this.onmessage = null;
			this.onerror = null;
			state.workers.push(this);
		}
		postMessage(message) {
			this.posted.push(message);
			if (state.noReply) return;
			const self = this;
			setTimeout(function () {
				if (self.terminated || !self.onmessage) return;
				self.onmessage({ data: { id: message.id, blob: { fake: true, type: "image/jpeg" } } });
			}, 1);
		}
		terminate() {
			this.terminated = true;
		}
	}

	function createImageBitmap() {
		if (options.manualDecode) {
			return new Promise(function (resolve) {
				state.resolveDecode = resolve;
			});
		}
		return Promise.resolve({
			width: 1,
			height: 1,
			close() {
				state.closedBitmaps++;
			}
		});
	}

	const urlStub = {
		createObjectURL() {
			return "blob:fake";
		},
		revokeObjectURL() {}
	};

	const documentStub = {
		createElement(tag) {
			if (tag !== "canvas") return {};
			return {
				style: {},
				getContext() {
					return {};
				},
				toBlob(callback) {
					callback({});
				},
				toDataURL() {
					return "data:image/jpeg;base64,AAAA";
				}
			};
		},
		documentElement: {
			classList: { add() {}, remove() {} },
			clientWidth: 1200,
			clientHeight: 800
		},
		addEventListener() {},
		removeEventListener() {},
		getElementById() {
			return null;
		}
	};

	const sandbox = {
		Blob,
		Uint8ClampedArray,
		Promise,
		setTimeout,
		clearTimeout,
		console,
		URL: urlStub,
		navigator: {},
		document: documentStub,
		Image: function () {}
	};
	sandbox.window = sandbox;
	if (options.supportWorker !== false) {
		sandbox.Worker = FakeWorker;
		sandbox.createImageBitmap = createImageBitmap;
		sandbox.OffscreenCanvas = function () {};
	}

	vm.createContext(sandbox);
	vm.runInContext(coreCode, sandbox);
	const api = sandbox.ShearPhoto.effectWorker;
	/*测试默认关闭空闲释放，避免计时器影响其他断言*/
	api.idleMs = options.idleMs === undefined ? 0 : options.idleMs;
	return { api, state };
}

test("连续应用特效复用同一个 Worker", async () => {
	const { api, state } = createEnv();
	const first = await api.apply({}, "美肤", "image/jpeg", 0.9, "shearphoto_common/", true);
	const second = await api.apply({}, "素描", "image/jpeg", 0.9, "shearphoto_common/", true);
	assert.equal(first.fake, true);
	assert.equal(second.fake, true);
	assert.equal(state.workers.length, 1, "不应重复创建 Worker");
	assert.equal(state.workers[0].posted.length, 2);
	assert.deepEqual(Object.keys(api.pending), [], "任务完成后不应残留 pending");
});

test("空闲超时后终止 Worker，下次按需重建", async () => {
	const { api, state } = createEnv({ idleMs: 20 });
	await api.apply({}, "美肤", "image/jpeg", 1, "shearphoto_common/", true);
	await sleep(80);
	assert.equal(state.workers[0].terminated, true, "空闲后应终止 Worker");
	assert.equal(api.worker, false);

	await api.apply({}, "素描", "image/jpeg", 1, "shearphoto_common/", true);
	assert.equal(state.workers.length, 2, "再次使用时应重建 Worker");
	assert.equal(state.workers[1].terminated, false);
});

test("release 终止 Worker 并拒绝排队任务，不产生悬挂 Promise", async () => {
	const { api, state } = createEnv();
	state.noReply = true;
	const promise = api.apply({}, "美肤", "image/jpeg", 1, "shearphoto_common/", true);
	await sleep(5);
	assert.equal(Object.keys(api.pending).length, 1, "任务应已排队");

	api.release();
	await assert.rejects(promise, /已释放/);
	assert.equal(state.workers[0].terminated, true);
	assert.equal(api.worker, false);
	assert.deepEqual(Object.keys(api.pending), []);
});

test("解码期间 Worker 退出时释放位图并拒绝任务", async () => {
	const { api, state } = createEnv({ manualDecode: true });
	const promise = api.apply({}, "美肤", "image/jpeg", 1, "shearphoto_common/", true);
	await sleep(5);

	/*模拟 Worker 在解码完成前被终止（例如超时或外部释放）*/
	api.worker = false;
	state.resolveDecode({
		width: 1,
		height: 1,
		close() {
			state.closedBitmaps++;
		}
	});

	await assert.rejects(promise, /已退出/);
	assert.equal(state.closedBitmaps, 1, "位图必须关闭，避免占用解码内存");
});

test("不支持 Worker 时直接拒绝，不创建 Worker", async () => {
	const { api, state } = createEnv({ supportWorker: false });
	assert.equal(api.supported(), false);
	await assert.rejects(
		api.apply({}, "美肤", "image/jpeg", 1, "shearphoto_common/", true),
		/Worker 不可用/
	);
	assert.equal(state.workers.length, 0);
});
