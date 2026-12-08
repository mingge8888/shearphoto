import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const coreCode = fs.readFileSync(path.join(root, "shearphoto_common/js/ShearPhoto.js"), "utf8");

/* 最小浏览器环境：加载真实核心，只替换绘制和图片解码 */
export function loadCore() {
	class FakeCanvas {
		constructor() {
			this.style = {};
			this.width = 0;
			this.height = 0;
		}
		getContext() {
			return {
				imageSmoothingEnabled: true,
				imageSmoothingQuality: "high",
				fillStyle: "",
				drawImage() {},
				fillRect() {},
				clearRect() {},
				getImageData(x, y, w, h) {
					return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
				},
				putImageData() {},
				createImageData(w, h) {
					return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h };
				}
			};
		}
		toBlob(cb) {
			cb({ type: "image/jpeg" });
		}
		toDataURL() {
			return "data:image/jpeg;base64,AAAA";
		}
	}

	const urlStub = {
		createObjectURL() {
			return "blob:fake";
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
		Image: function() {},
		URL: urlStub,
		navigator: {},
		addEventListener() {},
		removeEventListener() {},
		/* 拖动处理器在触摸移动时按帧合并；测试里立即执行，保证断言同步 */
		requestAnimationFrame(fn) {
			fn(0);
			return 1;
		},
		cancelAnimationFrame() {},
		document: {
			body: { style: {} },
			head: { appendChild() {} },
			createElement(tag) {
				return tag === "canvas" ? new FakeCanvas() : {};
			},
			documentElement: { classList: { add() {}, remove() {} } }
		}
	};
	win.window = win;

	const sandbox = {
		window: win,
		document: win.document,
		Image: win.Image,
		Blob,
		Uint8ClampedArray,
		Promise,
		setTimeout,
		clearTimeout,
		console,
		URL: urlStub,
		navigator: win.navigator,
		requestAnimationFrame: win.requestAnimationFrame,
		cancelAnimationFrame: win.cancelAnimationFrame
	};
	vm.createContext(sandbox);
	vm.runInContext(coreCode, sandbox);
	win.ShearPhoto.__window = win;
	win.ShearPhoto.__sandbox = sandbox;
	return win.ShearPhoto;
}
