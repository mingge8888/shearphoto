import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const coreCode = fs.readFileSync(path.join(root, "shearphoto_common/js/ShearPhoto.js"), "utf8");

/*最小浏览器环境：加载真实核心，不模拟绘制*/
export function loadCore(options) {
	const rafState = { queue: [], next: 1 };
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

	class FakeImage {
		constructor(w, h) {
			this.width = w || (options && options.imageSize && options.imageSize[0]) || 2000;
			this.height = h || (options && options.imageSize && options.imageSize[1]) || 1500;
			this.naturalWidth = this.width;
			this.naturalHeight = this.height;
		}
		set src(v) {
			this._src = v;
			if (this.onload) this.onload();
		}
		get src() {
			return this._src;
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
		Image: FakeImage,
		URL: urlStub,
		navigator: {},
		addEventListener() {},
		removeEventListener() {},
		document: {
			createElement(tag) {
				return tag === "canvas" ? new FakeCanvas() : {};
			},
			documentElement: { classList: { add() {}, remove() {} } }
		}
	};
	win.window = win;
	if (options && options.raf) {
		win.requestAnimationFrame = function(fn) {
			const id = rafState.next++;
			rafState.queue.push({ id, fn });
			return id;
		};
		win.cancelAnimationFrame = function(id) {
			rafState.queue = rafState.queue.filter(function(item) {
				return item.id !== id;
			});
		};
	}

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
	win.ShearPhoto.__frames = rafState;
	win.ShearPhoto.__window = win;
	win.ShearPhoto.__sandbox = sandbox;
	return win.ShearPhoto;
}
