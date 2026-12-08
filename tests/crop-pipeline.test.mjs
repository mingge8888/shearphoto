import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coreCode = fs.readFileSync(path.join(root, "shearphoto_common/js/ShearPhoto.js"), "utf8");

/*构建一个最小浏览器环境，加载真实核心，记录裁剪与特效调用*/
function createEnv() {
	const state = {
		drawCalls: [],
		workerCalls: [],
		canvasSeq: 0,
		objectUrls: 0
	};

	class FakeCanvas {
		constructor() {
			this.id = ++state.canvasSeq;
			this.style = {};
			this._w = 0;
			this._h = 0;
		}
		get width() {
			return this._w;
		}
		set width(v) {
			this._w = v;
		}
		get height() {
			return this._h;
		}
		set height(v) {
			this._h = v;
		}
		getContext() {
			if (!this._ctx) {
				const canvas = this;
				this._ctx = {
					imageSmoothingEnabled: true,
					imageSmoothingQuality: "high",
					fillStyle: "",
					drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh) {
						state.drawCalls.push({
							source,
							sourceId: source && source.id,
							sourceW: source ? source.width : 0,
							sourceH: source ? source.height : 0,
							canvasId: canvas.id,
							sx,
							sy,
							sw,
							sh,
							dw,
							dh
						});
					},
					fillRect() {},
					clearRect() {},
					getImageData(x, y, w, h) {
						return {
							data: new Uint8ClampedArray(w * h * 4),
							width: w,
							height: h
						};
					},
					putImageData() {},
					createImageData(w, h) {
						return {
							data: new Uint8ClampedArray(w * h * 4),
							width: w,
							height: h
						};
					}
				};
			}
			return this._ctx;
		}
		toBlob(cb, type, quality) {
			cb({
				type: type || "image/jpeg",
				quality,
				fakeBlob: true
			});
		}
		toDataURL() {
			return "data:image/jpeg;base64,AAAA";
		}
	}

	class FakeImage {
		constructor(width, height) {
			this.width = width || 2000;
			this.height = height || 1500;
			this.naturalWidth = this.width;
			this.naturalHeight = this.height;
		}
		set src(v) {
			this._src = v;
			if (v === "blob:fail") {
				if (this.onerror) this.onerror();
				return;
			}
			if (this.onload) this.onload();
		}
		get src() {
			return this._src;
		}
	}

	const urlStub = {
		createObjectURL() {
			state.objectUrls++;
			return "blob:fake-" + state.objectUrls;
		},
		revokeObjectURL() {}
	};

	const win = {
		Promise,
		Blob,
		Uint8ClampedArray,
		setTimeout,
		clearTimeout,
		console,
		Image: FakeImage,
		URL: urlStub,
		navigator: {},
		addEventListener() {},
		removeEventListener() {},
		document: {
			createElement(tag) {
				return tag === "canvas" ? new FakeCanvas() : {};
			},
			documentElement: {
				classList: {
					add() {},
					remove() {}
				}
			}
		}
	};
	win.window = win;

	const sandbox = {
		window: win,
		document: win.document,
		Image: FakeImage,
		Blob,
		Uint8ClampedArray,
		Promise,
		setTimeout,
		clearTimeout,
		console,
		URL: urlStub,
		navigator: win.navigator
	};
	vm.createContext(sandbox);
	vm.runInContext(coreCode, sandbox);

	const ShearPhoto = win.ShearPhoto;
	const HTML5 = ShearPhoto.prototype.HTML5;

	function setWorker(handler) {
		win.ShearPhoto.effectWorker = {
			supported: () => true,
			apply(source, name, type, quality, relativeUrl, raw) {
				state.workerCalls.push({
					source,
					w: source.width,
					h: source.height,
					name,
					raw: !!raw
				});
				return handler(source, name, raw);
			}
		};
	}

	/*默认特效 Worker：raw 返回像素，非 raw 返回 Blob（外部预览路径）*/
	function useDefaultWorker() {
		setWorker((source, name, raw) => {
			if (raw) {
				return Promise.resolve({
					width: source.width,
					height: source.height,
					data: new Uint8ClampedArray(source.width * source.height * 4)
				});
			}
			return Promise.resolve(new Blob(["effect"], {
				type: "image/jpeg"
			}));
		});
	}

	function makeHTML5(effectName) {
		const html5 = Object.create(HTML5);
		html5.originalSource = "blob:original";
		html5.originalWidth = 2000;
		html5.originalHeight = 1500;
		html5.ImagesType = "image/jpeg";
		html5._effectName = effectName || "";
		html5.effectCache = {};
		html5.effectToken = 0;
		html5.lock = false;
		html5.BOLBID = false;
		html5.Aclick = false;
		return html5;
	}

	function makeInstance(html5, previewW, previewH, baseTier) {
		const w = previewW || 1200;
		const h = previewH || 900;
		return {
			arg: {
				relativeUrl: "",
				HTML5Quality: 0.9,
				ImgMain: new FakeImage(w, h),
				proportional: [0, ""],
				/*测试默认按原生基准，便于逐项断言；产品默认是 output*/
				baseTier: baseTier || "native"
			},
			ImgOWidth: w,
			ImgOHeight: h,
			ImgWidth: w,
			ImgHeight: h,
			HTML5: html5,
			_destroyed: false,
			SendUserMsg() {},
			pointhandle() {}
		};
	}

	return {
		state,
		win,
		urlStub,
		FakeCanvas,
		FakeImage,
		ShearPhoto,
		HTML5,
		setWorker,
		useDefaultWorker,
		makeHTML5,
		makeInstance
	};
}

function settle(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms || 20));
}

function withTimeout(promise, label) {
	return Promise.race([
		promise,
		new Promise((resolve, reject) => {
			setTimeout(() => reject(new Error("超时：" + label)), 2000);
		})
	]);
}

function runStatic(html5, instance, send, limits) {
	return withTimeout(new Promise((resolve, reject) => {
		html5.buildStatic(send, instance, limits, resolve, reject);
	}), "buildStatic");
}

function fromOriginal(env) {
	return env.state.drawCalls.filter((call) => call.source instanceof env.FakeImage);
}

function scaledDraws(env) {
	return env.state.drawCalls.filter((call) => !(call.source instanceof env.FakeImage));
}

test("静态：原图只裁剪一次到原生最大档，其余档从最大档缩放", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x188,100x75,50x38");
	const originals = fromOriginal(env);
	assert.equal(originals.length, 1, "原图只能被裁剪一次");
	assert.equal(originals[0].dw + "x" + originals[0].dh, "1000x750", "原生最大档尺寸");
	const scaled = scaledDraws(env);
	assert.equal(scaled.length, 3);
	assert.ok(scaled.every((c) => c.sourceW === 1000 && c.sourceH === 750), "所有档位必须从原生最大档缩放");
});

test("静态（双图）：特效先作用整张原图，再裁原生最大档，其余档缩放", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 1, "静态图特效只调用一次");
	assert.equal(raw[0].w + "x" + raw[0].h, "2000x1500", "特效应作用在整张原图");
	assert.equal(raw[0].name, "复古");
	const nativeDraw = env.state.drawCalls.find((c) => c.dw === 1000 && c.dh === 750 && c.sourceW === 2000);
	assert.ok(nativeDraw, "应从整图特效结果裁出原生最大档");
	const tiers = env.state.drawCalls.filter((c) => c.sourceW === 1000 && c.sourceH === 750 && c.dw <= 250);
	assert.equal(tiers.length, 3, "各档必须从原生最大档缩放");
});

test("静态：上限大于原生最大档时不放大", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	/*预览裁剪 90x90，按 2000/1200 映射到原图是 150x150*/
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 90,
		IH: 90,
		R: 0,
		P: 1
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "150x150,100x100,50x50");
	assert.equal(fromOriginal(env).length, 1);
});

test("静态：目标尺寸相同时复用 Blob", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	/*预览裁剪 300x300，按 2000/1200 映射到原图是 500x500*/
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [200, 200]);

	assert.equal(outputs.length, 2);
	assert.equal(outputs[0].width, 200);
	assert.equal(outputs[1].width, 200);
	assert.equal(outputs[1].reused, true);
	assert.equal(outputs[1].blob, outputs[0].blob);
});

function setupGif(env, effectName, baseTier) {
	env.state.drawCalls.length = 0;
	env.state.workerCalls.length = 0;
	env.win.modernGif = {
		decode() {
			return {
				width: 800,
				height: 800,
				looped: true,
				loopCount: 0,
				frames: [{}, {}, {}]
			};
		},
		decodeFrames() {
			return [0, 1, 2].map(() => ({
				width: 800,
				height: 800,
				delay: 100,
				data: new Uint8ClampedArray(800 * 800 * 4)
			}));
		},
		encode(options) {
			env.state.encodeCalls = env.state.encodeCalls || [];
			env.state.encodeCalls.push({
				width: options.width,
				height: options.height,
				frames: options.frames.length
			});
			return Promise.resolve(new ArrayBuffer(4));
		}
	};
	env.win.fetch = () => Promise.resolve({
		ok: true,
		arrayBuffer: () => Promise.resolve(new ArrayBuffer(8))
	});
	const html5 = env.makeHTML5(effectName);
	const instance = env.makeInstance(html5, 800, 800, baseTier);
	instance._gifRemoteUrl = "gif:fake";
	instance._gifEffectName = effectName || false;
	return {
		html5,
		instance
	};
}

function runGif(html5, instance, send, limits) {
	return withTimeout(new Promise((resolve, reject) => {
		html5.buildGif(send, instance, limits, resolve, reject);
	}), "buildGif");
}

test("GIF：逐帧只裁一次原生档，其余档从原生帧缩放", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "");

	const outputs = await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	const nativeDraws = env.state.drawCalls.filter((c) => c.dw === 400 && c.dh === 400);
	assert.equal(nativeDraws.length, 3, "3 帧各裁一次原生档");
	const scaled = env.state.drawCalls.filter((c) => !(c.dw === 400 && c.dh === 400));
	assert.equal(scaled.length, 9);
	assert.ok(scaled.every((c) => c.sourceW === 400 && c.sourceH === 400), "各档必须从原生帧缩放");
	assert.deepEqual(
		env.state.encodeCalls.map((e) => e.width + "x" + e.height + "x" + e.frames),
		["250x250x3", "100x100x3", "50x50x3"]
	);
});

test("GIF：特效先作用整帧，再裁原生档，其余档缩放", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "复古");

	await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 3, "3 帧各应用一次特效");
	assert.ok(raw.every((c) => c.w === 800 && c.h === 800), "特效必须作用在整帧上");
	assert.ok(raw.every((c) => c.name === "复古"));
	const nativeDraws = env.state.drawCalls.filter((c) => c.dw === 400 && c.dh === 400);
	assert.equal(nativeDraws.length, 3, "整帧特效后再逐帧裁原生档");
	assert.ok(nativeDraws.every((c) => c.sourceW === 800), "原生档应从整帧特效结果裁出");
});

test("HTML5Effects 关闭后外部 ApplyEffect 仍可改特效，保存先整图特效再裁原生档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = Object.create(env.ShearPhoto.prototype);
	instance.arg = {
		relativeUrl: "",
		HTML5Quality: 0.9,
		ImgMain: new env.FakeImage(1200, 900),
		ImgDom: new env.FakeImage(1200, 900),
		proportional: [0, ""],
		Effects: null,
		HTML5Effects: false,
		baseTier: "native"
	};
	instance.preview = {
		domimg: [
			[],
			0
		]
	};
	instance.HTML5 = html5;
	instance.ImgOWidth = 1200;
	instance.ImgOHeight = 900;
	instance._destroyed = false;
	instance.canEdit = () => true;
	instance.pointhandle = () => {};
	instance.SendUserMsg = () => {};
	html5.Images = new env.FakeCanvas();
	html5.Images.width = 1200;
	html5.Images.height = 900;

	assert.equal(instance.ApplyEffect("复古效果"), true);
	await settle();
	assert.equal(html5._effectName, "复古", "外部接口应记录当前特效");
	const previewCall = env.state.workerCalls.find((c) => c.raw === false);
	assert.ok(previewCall, "外部预览应调用特效");
	assert.equal(previewCall.w + "x" + previewCall.h, "1200x900");

	env.state.workerCalls.length = 0;
	env.state.drawCalls.length = 0;
	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [250, 100, 50]);
	assert.equal(outputs.length, 3);
	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 1);
	assert.equal(raw[0].w + "x" + raw[0].h, "2000x1500", "保存时特效应作用在整张原图");
	assert.equal(raw[0].name, "复古");

	assert.equal(instance.ApplyEffect("原图"), true);
	await settle();
	assert.equal(html5._effectName, "", "恢复原图应清空特效名");
});

test("单图模式：预览就是原图+特效，保存直接取原生最大档再缩放", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	html5.originalSource = false;
	html5.originalWidth = 0;
	html5.originalHeight = 0;
	const instance = env.makeInstance(html5, 1100, 1100);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 550,
		IH: 550,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	assert.equal(env.state.workerCalls.length, 0, "特效已经烘焙在预览图，保存不应再应用一次");
	const nativeDraw = env.state.drawCalls.find((c) => c.dw === 550 && c.dh === 550);
	assert.ok(nativeDraw, "应从预览特效图裁出原生最大档");
	assert.equal(
		env.state.drawCalls.filter((c) => c.sourceW === 550 && c.dw <= 250).length,
		3,
		"各档必须从原生最大档缩放"
	);
});

test("GIF：已有整帧特效缓存时直接复用，不重复计算也不破坏预览帧", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	const instance = env.makeInstance(html5, 800, 800);
	instance._gifEffectName = "复古";
	instance._gifEffectMeta = { looped: true, loopCount: 0 };
	instance._gifEffectFrames = [0, 1, 2].map(() => {
		const canvas = new env.FakeCanvas();
		canvas.width = 800;
		canvas.height = 800;
		return { canvas, delay: 100 };
	});
	env.state.encodeCalls = [];
	env.win.modernGif = {
		encode(options) {
			env.state.encodeCalls.push({
				width: options.width,
				height: options.height,
				frames: options.frames.length
			});
			return Promise.resolve(new ArrayBuffer(4));
		}
	};

	const outputs = await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	assert.equal(env.state.workerCalls.length, 0, "缓存已带特效，保存不应重复应用");
	const nativeDraws = env.state.drawCalls.filter((c) => c.dw === 400 && c.dh === 400);
	assert.equal(nativeDraws.length, 3);
	assert.ok(nativeDraws.every((c) => c.sourceW === 800));
	assert.ok(
		instance._gifEffectFrames.every((f) => f.canvas.width === 800 && f.canvas.height === 800),
		"缓存帧不能被保存流程清空"
	);
});

test("静态：outputSizes 顺序不影响每档目标尺寸", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	/*原生最大档 500x500*/
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [100, 250, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "100x100,250x250,50x50");
	assert.equal(outputs[1].reused, false, "250 档不能复用前面的 100");
});

test("静态：原生 150 时 [100,250,50] 输出 100/150/50", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	/*预览裁剪 90x90，按 2000/1200 映射到原图是 150x150*/
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 90,
		IH: 90,
		R: 0,
		P: 0
	}, [100, 250, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "100x100,150x150,50x50");
	assert.equal(outputs[1].reused, false);
});

test("静态：4 个档位 + 特效，特效只跑一次，其余档全部来自原生最大档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [250, 200, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x188,200x150,100x75,50x38");
	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 1, "4 个档位也只应用一次特效");
	assert.equal(raw[0].w + "x" + raw[0].h, "2000x1500");
	const tiers = env.state.drawCalls.filter((c) => c.sourceW === 1000 && c.sourceH === 750 && c.dw <= 250);
	assert.equal(tiers.length, 4);
});

test("静态：原图解码失败时回退预览图，不会再次应用特效", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	html5.originalSource = "blob:fail";
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	assert.equal(env.state.workerCalls.length, 0, "回退预览图时不应再次应用特效");
	const nativeDraw = env.state.drawCalls.find((c) => c.dw === 600 && c.dh === 450);
	assert.ok(nativeDraw, "回退时应从预览图裁原生最大档");
});

test("静态：baseTier=output 时以最大输出档为基准", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	/*原生裁剪区 500x500，最大输出档 250*/
	const instance = env.makeInstance(html5, 1200, 900, "output");

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x250,100x100,50x50");
	const originals = fromOriginal(env);
	assert.equal(originals.length, 1);
	assert.equal(originals[0].dw, 250, "基准应是最大输出档 250，而不是原生 500");
	assert.equal(env.state.drawCalls.filter((c) => c.dw === 500).length, 0, "不应生成原生 500 中间档");
	assert.equal(env.state.drawCalls.filter((c) => c.sourceW === 250 && c.dw <= 250).length, 3);
});

test("静态（双图）：baseTier=output + 特效先整图，再裁最大输出档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("复古");
	const instance = env.makeInstance(html5, 1200, 900, "output");

	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 600,
		R: 0,
		P: 1
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x250,100x100,50x50");
	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 1);
	assert.equal(raw[0].w + "x" + raw[0].h, "2000x1500", "特效仍作用在整张原图");
	const baseDraw = env.state.drawCalls.find((c) => c.sourceW === 2000 && c.dw === 250 && c.dh === 250);
	assert.ok(baseDraw, "应从整图特效结果裁出最大输出档 250");
	assert.equal(env.state.drawCalls.filter((c) => c.sourceW === 250 && c.dw <= 250).length, 3);
});

test("GIF：baseTier=output 时逐帧裁到最大输出档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "", "output");

	const outputs = await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.length, 3);
	const baseDraws = env.state.drawCalls.filter((c) => c.dw === 250 && c.dh === 250);
	assert.equal(baseDraws.length, 3, "3 帧各裁一次最大输出档");
	assert.ok(baseDraws.every((c) => c.sourceW === 800));
	const tierDraws = env.state.drawCalls.filter((c) => c.sourceW === 250 && c.dw <= 250);
	assert.equal(tierDraws.length, 6, "100/50 两档从 250 缩放");
	assert.equal(env.state.workerCalls.length, 0);
	assert.deepEqual(
		env.state.encodeCalls.map((e) => e.width + "x" + e.height + "x" + e.frames),
		["250x250x3", "100x100x3", "50x50x3"]
	);
});

test("静态：未配置 baseTier 时默认走 output 基准", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);
	delete instance.arg.baseTier;

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x250,100x100,50x50");
	assert.equal(fromOriginal(env)[0].dw, 250, "未配置时应按最大输出档 250 作为基准");
});

test("GIF：baseTier=output + 特效先整帧，再裁最大输出档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "复古", "output");

	await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	const raw = env.state.workerCalls.filter((c) => c.raw);
	assert.equal(raw.length, 3);
	assert.ok(raw.every((c) => c.w === 800 && c.h === 800), "特效仍作用在整帧上");
	const baseDraws = env.state.drawCalls.filter((c) => c.dw === 250 && c.dh === 250);
	assert.equal(baseDraws.length, 3);
	assert.ok(baseDraws.every((c) => c.sourceW === 800));
	const tierDraws = env.state.drawCalls.filter((c) => c.sourceW === 250 && c.dw <= 250);
	assert.equal(tierDraws.length, 6);
});

test("静态：baseTier 非法值时按 output 处理", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);
	instance.arg.baseTier = "bogus";

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [250, 100, 50]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "250x250,100x100,50x50");
	assert.equal(fromOriginal(env)[0].dw, 250, "非法值应回退到最大输出档");
});

test("静态：上限包含 0 时按原生尺寸作为基准", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900, "output");

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [0, 100]);

	assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), "500x500,100x100");
	assert.equal(fromOriginal(env)[0].dw, 500);
});

test("GIF：目标尺寸相同时复用 Blob", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "", "output");

	const outputs = await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [200, 200]);

	assert.equal(outputs.length, 2);
	assert.equal(outputs[0].width, 200);
	assert.equal(outputs[1].width, 200);
	assert.equal(outputs[1].reused, true);
	assert.equal(outputs[1].blob, outputs[0].blob);
	assert.equal(env.state.encodeCalls.length, 1, "复用后只编码一次");
});

test("静态：outputSizes 所有排列结果一致，顺序不影响每档尺寸", async () => {
	const cases = [
		[[250, 100, 50], "250x250,100x100,50x50"],
		[[100, 250, 50], "100x100,250x250,50x50"],
		[[50, 250, 100], "50x50,250x250,100x100"],
		[[50, 100, 250], "50x50,100x100,250x250"],
		[[100, 50, 250], "100x100,50x50,250x250"],
		[[250, 50, 100], "250x250,50x50,100x100"]
	];
	for (const [limits, expected] of cases) {
		const env = createEnv();
		env.useDefaultWorker();
		const html5 = env.makeHTML5("");
		const instance = env.makeInstance(html5, 1200, 900);
		const outputs = await runStatic(html5, instance, {
			X: 0,
			Y: 0,
			IW: 300,
			IH: 300,
			R: 0,
			P: 0
		}, limits);
		assert.equal(outputs.map((o) => o.width + "x" + o.height).join(","), expected);
		assert.ok(outputs.every((o) => !o.reused), "没有重复目标时不应复用");
	}
});

test("静态：复用只由目标尺寸是否重复决定，与位置无关", async () => {
	async function run(limits) {
		const env = createEnv();
		env.useDefaultWorker();
		const html5 = env.makeHTML5("");
		const instance = env.makeInstance(html5, 1200, 900);
		const outputs = await runStatic(html5, instance, {
			X: 0,
			Y: 0,
			IW: 300,
			IH: 300,
			R: 0,
			P: 0
		}, limits);
		return outputs;
	}

	const a = await run([200, 100, 200]);
	assert.equal(a.map((o) => o.reused).join(","), "false,false,true");
	assert.equal(a[2].blob, a[0].blob);

	const b = await run([200, 200, 100]);
	assert.equal(b.map((o) => o.reused).join(","), "false,true,false");
	assert.equal(b[1].blob, b[0].blob);

	const c = await run([100, 200, 200]);
	assert.equal(c.map((o) => o.reused).join(","), "false,false,true");
	assert.equal(c[2].blob, c[1].blob);
});

test("静态：输出顺序与 outputSizes 完全一致", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, [50, 250, 100, 50]);

	assert.equal(outputs.map((o) => o.width).join(","), "50,250,100,50");
	assert.equal(outputs.map((o) => o.reused).join(","), "false,false,false,true");
	assert.equal(outputs[3].blob, outputs[0].blob);
});

test("GIF：outputSizes 顺序不影响每档目标尺寸", async () => {
	async function run(limits) {
		const env = createEnv();
		env.useDefaultWorker();
		const { html5, instance } = setupGif(env, "", "output");
		const outputs = await runGif(html5, instance, {
			X: 100,
			Y: 100,
			IW: 400,
			IH: 400,
			R: 0,
			P: 0
		}, limits);
		return {
			outputs,
			encodeCalls: env.state.encodeCalls
		};
	}

	const a = await run([250, 100, 50]);
	assert.equal(a.outputs.map((o) => o.width).join(","), "250,100,50");
	assert.equal(a.encodeCalls.map((e) => e.width).join(","), "250,100,50");

	const b = await run([100, 250, 50]);
	assert.equal(b.outputs.map((o) => o.width).join(","), "100,250,50");
	assert.equal(b.encodeCalls.map((e) => e.width).join(","), "100,250,50");
});

test("GIF：复用只由目标尺寸是否重复决定，输出顺序不变", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const { html5, instance } = setupGif(env, "", "output");

	const outputs = await runGif(html5, instance, {
		X: 100,
		Y: 100,
		IW: 400,
		IH: 400,
		R: 0,
		P: 0
	}, [50, 250, 100, 50]);

	assert.equal(outputs.map((o) => o.width).join(","), "50,250,100,50");
	assert.equal(outputs.map((o) => o.reused).join(","), "false,false,false,true");
	assert.equal(outputs[3].blob, outputs[0].blob);
	assert.equal(env.state.encodeCalls.map((e) => e.width).join(","), "50,250,100");
});

test("静态：大量 outputSizes 也能按顺序完成", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);
	const limits = [];
	for (let i = 300; i >= 1; i--) limits.push(i);

	const outputs = await runStatic(html5, instance, {
		X: 0,
		Y: 0,
		IW: 300,
		IH: 300,
		R: 0,
		P: 0
	}, limits);

	assert.equal(outputs.length, limits.length);
	assert.ok(outputs.every((o, i) => o.width === limits[i] && o.height === limits[i]));
});

test("静态：特效 Worker 失败时走兜底并结束，不会挂起", async () => {
	const env = createEnv();
	env.setWorker(() => Promise.reject(new Error("worker boom")));
	const html5 = env.makeHTML5("复古");
	const instance = env.makeInstance(html5, 1200, 900);

	await assert.rejects(
		runStatic(html5, instance, {
			X: 100,
			Y: 80,
			IW: 600,
			IH: 450,
			R: 0,
			P: 0
		}, [250, 100, 50]),
		/relativeUrl 未配置|特效引擎加载失败|特效处理失败/
	);
});

test("静态：HTML5ZIP 压缩后，裁剪坐标映射回原图再裁基准档", async () => {
	const env = createEnv();
	env.useDefaultWorker();
	/*原图 2000x1500，压缩预览 1200x900*/
	const html5 = env.makeHTML5("");
	const instance = env.makeInstance(html5, 1200, 900);
	const outputs = await runStatic(html5, instance, {
		X: 100,
		Y: 80,
		IW: 600,
		IH: 450,
		R: 0,
		P: 0
	}, [0]);

	assert.equal(outputs.length, 1);
	const baseDraw = env.state.drawCalls.find(function(call) {
		return call.sourceW === 2000 && call.sourceH === 1500;
	});
	assert.ok(baseDraw, "基准档应从原图裁剪");
	/*2000 / 1200 = 1.6667，坐标和尺寸都要按原图放大*/
	assert.equal(baseDraw.sx, 167);
	assert.equal(baseDraw.sy, 133);
	assert.equal(baseDraw.sw, 1000);
	assert.equal(baseDraw.sh, 750);
});
