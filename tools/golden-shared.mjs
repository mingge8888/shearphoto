#!/usr/bin/env node
/**
 * golden 回归的公共逻辑：启动本机 Chrome、跑固定交互流程、抓取保存结果、像素比对。
 * golden-capture / golden-check / golden-diff 三个脚本共用这里，避免三份重复实现。
 *
 * 运行前提：npm run php-dev -- --no-open（提供 9527 页面 + 59527 截图接口）。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const materialsDir = path.join(root, "baseline/materials");
export const baselineGolden = path.join(root, "baseline/golden");
export const defaultRunDir = path.join(root, ".golden-run");
export const APP_URL = process.env.SP_GOLDEN_URL || "http://127.0.0.1:9527/";
export const VIEWPORT = { width: 1440, height: 1000, deviceScaleFactor: 1 };

/*固定流程：每个 case 都从素材原图开始，最后保存；two-sources 在同一会话里连续传两张*/
export const CASES = [
	{ id: "crop-original", material: "portrait.jpg" },
	{ id: "ratio-3-4", material: "portrait.jpg", ratio: "3:4" },
	{ id: "two-sources", materials: ["portrait.jpg", "landscape.jpg"] },
	{ id: "rotate-left", material: "portrait.jpg", rotate: "left" },
	{ id: "rotate-right", material: "portrait.jpg", rotate: "right" },
	{ id: "effect-美肤", material: "portrait.jpg", effect: "美肤" },
	{ id: "effect-素描", material: "portrait.jpg", effect: "素描" },
	{ id: "effect-自然增强", material: "portrait.jpg", effect: "自然增强" },
	{ id: "effect-紫调", material: "portrait.jpg", effect: "紫调" },
	{ id: "effect-柔焦", material: "portrait.jpg", effect: "柔焦" },
	{ id: "effect-黑白", material: "portrait.jpg", effect: "黑白" },
	{ id: "effect-仿lomo", material: "portrait.jpg", effect: "仿lomo" },
	{ id: "effect-亮白增强", material: "portrait.jpg", effect: "亮白增强" },
	{ id: "export-gif", material: "animated.gif" },
	{ id: "heic-load", material: "sample.heic" },
	{ id: "transparent-png", material: "transparent.png" }
];

const CHROME_PATHS = [
	process.env.SP_CHROME_PATH,
	"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
	"/Applications/浏览器/Google Chrome.app/Contents/MacOS/Google Chrome",
	"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
	"C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
	"/usr/bin/google-chrome",
	"/usr/bin/chromium",
	"/usr/bin/chromium-browser"
].filter(Boolean);

/*优先 channel: "chrome" 调本机 Chrome；Chrome 装在非标准目录时退回 executablePath*/
export async function launchBrowser() {
	const args = ["--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1"];
	try {
		return await puppeteer.launch({ channel: "chrome", headless: true, args: args });
	} catch (error) {
		const executablePath = CHROME_PATHS.find(function(item) {
			return fs.existsSync(item);
		});
		if (!executablePath) {
			throw new Error("没有找到本机 Chrome，请先安装 Google Chrome，或用 SP_CHROME_PATH 指定可执行文件路径");
		}
		return await puppeteer.launch({ executablePath: executablePath, headless: true, args: args });
	}
}

/*服务没起就直接给可执行的命令，不要等到页面 404 才报错*/
export async function ensureServer(url) {
	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error("HTTP " + response.status);
	} catch (error) {
		throw new Error("页面打不开（" + url + "）：" + error.message + "。请先执行 npm run php-dev -- --no-open");
	}
}

export async function openPage(browser) {
	const page = await browser.newPage();
	await page.setViewport(VIEWPORT);
	page.on("pageerror", function (error) {
		console.log("[pageerror] " + error.message);
	});
	return page;
}

/*打开页面并上传素材，等到裁剪区真正就绪（sp-crop-active）*/
export async function loadMaterial(page, file) {
	await page.goto(APP_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
	await page.waitForSelector("input.sp-demo-file-input", { timeout: 30000 });
	/*“组件已就绪”出现说明核心已加载、实例可以接 loadFile，否则上传会被直接忽略*/
	await page.waitForSelector(".sp-demo-badge", { timeout: 60000 });
	const input = await page.$("input.sp-demo-file-input");
	await input.uploadFile(path.join(materialsDir, file));
	await page.waitForSelector(".sp-widget .sp-relat.sp-crop-active", { timeout: 60000 });
	await page.waitForFunction(function() {
		const effects = document.querySelector(".sp-effects");
		return !effects || effects.className.indexOf("sp-effects-busy") < 0;
	}, { timeout: 30000 });
}

/*按 case 配置执行编辑动作：比例、旋转、特效*/
export async function applyOps(page, item) {
	if (!item.ratio && !item.rotate && !item.effect) return;
	if (item.ratio) {
		const found = await page.evaluate(function(ratio) {
			const buttons = Array.prototype.slice.call(document.querySelectorAll(".sp-demo-toolbar button"));
			const button = buttons.filter(function(el) {
				return (el.textContent || "").trim() === ratio;
			})[0];
			if (!button) return false;
			button.click();
			return true;
		}, item.ratio);
		if (!found) throw new Error("找不到比例按钮：" + item.ratio);
	}
	if (item.rotate) {
		const selector = item.rotate === "left" ? ".sp-widget .sp-leftrotate" : ".sp-widget .sp-rightrotate";
		await page.click(selector);
	}
	if (item.effect) {
		const clicked = await page.evaluate(function(name) {
			const link = Array.prototype.slice.call(document.querySelectorAll(".sp-effects a[strevent]")).filter(function(el) {
				return el.getAttribute("strevent") === name;
			})[0];
			if (!link) return false;
			link.click();
			return true;
		}, item.effect);
		if (!clicked) throw new Error("找不到特效：" + item.effect);
		await page.waitForFunction(function() {
			const effects = document.querySelector(".sp-effects");
			const active = document.querySelector('.sp-effects a[strevent].Aclick');
			return effects && effects.className.indexOf("sp-effects-busy") < 0 && !!active;
		}, { timeout: 60000 });
	}
	/*等一帧，保证旋转/比例的预览重绘完成再保存*/
	await new Promise(function(resolve) {
		setTimeout(resolve, 250);
	});
}

/*点“保存截图”，等接口返回，再把服务端保存的文件按 base64 取回来*/
export async function saveAndCollect(page) {
	await page.click(".sp-widget .sp-saveshear");
	await page.waitForSelector(".sp-demo-json", { timeout: 90000 });
	await new Promise(function(resolve) {
		setTimeout(resolve, 300);
	});
	const data = JSON.parse(await page.$eval(".sp-demo-json", function(el) {
		return el.textContent;
	}));
	if (!data || !data.length) throw new Error("保存后没有返回图片列表");
	const files = await page.evaluate(async function(list) {
		function toBase64(buffer) {
			let binary = "";
			const bytes = new Uint8Array(buffer);
			for (let i = 0; i < bytes.length; i += 0x8000) {
				binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
			}
			return btoa(binary);
		}
		const out = [];
		for (const item of list) {
			const response = await fetch("/static/" + item.url);
			if (!response.ok) throw new Error("取图失败：" + item.url + "（HTTP " + response.status + "）");
			out.push({ base64: toBase64(await response.arrayBuffer()), type: response.headers.get("content-type") || "" });
		}
		return out;
	}, data.map(function(item) {
		return { url: item.ImgUrl };
	}));
	return data.map(function(item, index) {
		const ext = (item.ImgName.split(".").pop() || "jpg").toLowerCase();
		return {
			file: (index + 1) + "." + ext,
			width: item.ImgWidth,
			height: item.ImgHeight,
			mime: files[index].type || "image/" + (ext === "jpg" ? "jpeg" : ext),
			buffer: Buffer.from(files[index].base64, "base64")
		};
	});
}

/*同一会话里连续传两张：第一张保存后点“重新选择”，再传第二张*/
async function captureTwoSources(page, item) {
	const groups = [];
	for (let i = 0; i < item.materials.length; i++) {
		if (i === 0) {
			await loadMaterial(page, item.materials[i]);
		} else {
			await page.evaluate(function() {
				const buttons = Array.prototype.slice.call(document.querySelectorAll(".sp-demo-toolbar button"));
				const button = buttons.filter(function(el) {
					return (el.textContent || "").trim() === "重新选择";
				})[0];
				if (!button) throw new Error("找不到“重新选择”按钮");
				button.click();
			});
			await page.waitForFunction(function() {
				return !document.querySelector(".sp-demo-json");
			}, { timeout: 30000 });
			const input = await page.$("input.sp-demo-file-input");
			await input.uploadFile(path.join(materialsDir, item.materials[i]));
			await page.waitForSelector(".sp-widget .sp-relat.sp-crop-active", { timeout: 60000 });
		}
		const outputs = await saveAndCollect(page);
		const prefix = item.materials[i].replace(/\.[^.]+$/, "");
		outputs.forEach(function(output) {
			output.file = prefix + "-" + output.file;
		});
		groups.push({ material: item.materials[i], outputs: outputs });
	}
	return groups;
}

/*读示例页收集到的运行期错误（apps/shearphoto/src/error-collector.js 写入）*/
export async function readPageErrors(page) {
	return await page.evaluate(function() {
		/*收集器被删掉也算失败，避免“没有错误”其实是没装探针*/
		if (!Array.isArray(window.__SP_ERRORS__)) {
			return [{ stage: "unknown", message: "错误收集器未加载（window.__SP_ERRORS__ 缺失）", file: "", line: 0 }];
		}
		return window.__SP_ERRORS__.map(function(item) {
			return { stage: item.stage, message: item.message, file: item.file, line: item.line };
		});
	});
}

/*跑完整套固定流程，返回清单（不含时间戳，方便直接 diff）*/
export async function capture(page) {
	const manifest = { app: APP_URL, viewport: VIEWPORT, cases: [] };
	for (const item of CASES) {
		console.log("[golden] " + item.id);
		if (item.materials) {
			const groups = await captureTwoSources(page, item);
			manifest.cases.push({ id: item.id, groups: groups, errors: await readPageErrors(page) });
			continue;
		}
		await loadMaterial(page, item.material);
		await applyOps(page, item);
		const outputs = await saveAndCollect(page);
		manifest.cases.push({ id: item.id, material: item.material, outputs: outputs, errors: await readPageErrors(page) });
	}
	return manifest;
}

/*把内存里的产物写到目录，并补上 sha256 方便快速比对*/
export function writeManifest(dir, manifest) {
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	/*逐个 case 写文件并生成清单；不能先 JSON 克隆，否则 Buffer 会变成普通对象*/
	const clean = {
		app: manifest.app,
		viewport: manifest.viewport,
		cases: manifest.cases.map(function(item) {
			const entry = { id: item.id, errors: item.errors || [] };
			if (item.groups) {
				entry.groups = item.groups.map(function(group) {
					return { material: group.material, outputs: writeOutputs(dir, item.id, group.outputs) };
				});
			} else {
				entry.material = item.material;
				entry.outputs = writeOutputs(dir, item.id, item.outputs);
			}
			return entry;
		})
	};
	fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(clean, null, "\t") + "\n");
	return clean;
}

function writeOutputs(dir, caseId, outputs) {
	const caseDir = path.join(dir, caseId);
	fs.mkdirSync(caseDir, { recursive: true });
	return outputs.map(function(output) {
		fs.writeFileSync(path.join(caseDir, output.file), output.buffer);
		const copy = {
			file: output.file,
			width: output.width,
			height: output.height,
			mime: output.mime,
			bytes: output.buffer.length,
			sha256: crypto.createHash("sha256").update(output.buffer).digest("hex")
		};
		return copy;
	});
}

/*把文件读成 data URL，交给浏览器统一解码（支持 jpg / png / gif 首帧）*/
export function dataUrl(file) {
	const ext = path.extname(file).toLowerCase();
	const mime = ext === ".gif" ? "image/gif" : ext === ".png" ? "image/png" : "image/jpeg";
	return "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
}

/*浏览器里逐像素比较：返回尺寸与差异像素占比。
  只比较插件 canvas 导出的保存文件（JPEG / PNG / GIF 首帧），不用整页截图，避免字体渲染差异误报。
  视口固定 deviceScaleFactor=1，导出图尺寸不受系统缩放影响。*/
export async function comparePixels(page, fileA, fileB) {
	return await page.evaluate(async function(srcA, srcB) {
		function load(src) {
			return new Promise(function(resolve, reject) {
				const img = new Image();
				img.onload = function() {
					resolve(img);
				};
				img.onerror = function() {
					reject(new Error("图片解码失败"));
				};
				img.src = src;
			});
		}
		const a = await load(srcA);
		const b = await load(srcB);
		if (a.naturalWidth !== b.naturalWidth || a.naturalHeight !== b.naturalHeight) {
			return { sizeMismatch: true, a: [a.naturalWidth, a.naturalHeight], b: [b.naturalWidth, b.naturalHeight] };
		}
		const width = a.naturalWidth;
		const height = a.naturalHeight;
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d", { willReadFrequently: true });
		ctx.drawImage(a, 0, 0);
		const dataA = ctx.getImageData(0, 0, width, height).data;
		ctx.clearRect(0, 0, width, height);
		ctx.drawImage(b, 0, 0);
		const dataB = ctx.getImageData(0, 0, width, height).data;
		let changed = 0;
		for (let i = 0; i < dataA.length; i += 4) {
			if (dataA[i] !== dataB[i] || dataA[i + 1] !== dataB[i + 1] || dataA[i + 2] !== dataB[i + 2] || dataA[i + 3] !== dataB[i + 3]) {
				changed++;
			}
		}
		return { width: width, height: height, changed: changed, total: width * height, ratio: changed / (width * height) };
	}, dataUrl(fileA), dataUrl(fileB));
}

/*生成“基线 | 新版 | 差异”三联图，返回 PNG 的 base64（不含前缀）*/
export async function composeDiff(page, fileA, fileB) {
	return await page.evaluate(async function(srcA, srcB) {
		function load(src) {
			return new Promise(function(resolve, reject) {
				const img = new Image();
				img.onload = function() {
					resolve(img);
				};
				img.onerror = function() {
					reject(new Error("图片解码失败"));
				};
				img.src = src;
			});
		}
		const a = await load(srcA);
		const b = await load(srcB);
		const width = Math.max(a.naturalWidth, b.naturalWidth);
		const height = Math.max(a.naturalHeight, b.naturalHeight);
		const panel = 12;
		const canvas = document.createElement("canvas");
		canvas.width = width * 3 + panel * 2;
		canvas.height = height;
		const ctx = canvas.getContext("2d", { willReadFrequently: true });
		ctx.fillStyle = "#111";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(a, 0, 0);
		ctx.drawImage(b, width + panel, 0);
		/*第三格：灰度底 + 差异像素标红*/
		const temp = document.createElement("canvas");
		temp.width = width;
		temp.height = height;
		const tctx = temp.getContext("2d", { willReadFrequently: true });
		tctx.drawImage(a, 0, 0);
		const dataA = tctx.getImageData(0, 0, width, height);
		tctx.clearRect(0, 0, width, height);
		tctx.drawImage(b, 0, 0);
		const dataB = tctx.getImageData(0, 0, width, height);
		for (let i = 0; i < dataA.data.length; i += 4) {
			const same = dataA.data[i] === dataB.data[i] && dataA.data[i + 1] === dataB.data[i + 1] &&
				dataA.data[i + 2] === dataB.data[i + 2] && dataA.data[i + 3] === dataB.data[i + 3];
			if (same) {
				const gray = Math.round((dataA.data[i] + dataA.data[i + 1] + dataA.data[i + 2]) / 3 * 0.35);
				dataB.data[i] = gray;
				dataB.data[i + 1] = gray;
				dataB.data[i + 2] = gray;
				dataB.data[i + 3] = 255;
			} else {
				dataB.data[i] = 255;
				dataB.data[i + 1] = 0;
				dataB.data[i + 2] = 0;
				dataB.data[i + 3] = 255;
			}
		}
		tctx.putImageData(dataB, 0, 0);
		ctx.drawImage(temp, width * 2 + panel * 2, 0);
		return canvas.toDataURL("image/png").split(",")[1];
	}, dataUrl(fileA), dataUrl(fileB));
}

/*遍历两份清单，返回结构化的差异项*/
export function diffManifests(baseline, current) {
	const problems = [];
	const base = new Map(baseline.cases.map(function(item) {
		return [item.id, item];
	}));
	const now = new Map(current.cases.map(function(item) {
		return [item.id, item];
	}));
	base.forEach(function(item, id) {
		if (!now.has(id)) problems.push({ type: "missing-case", case: id });
	});
	now.forEach(function(item, id) {
		if (!base.has(id)) problems.push({ type: "extra-case", case: id });
	});
	base.forEach(function(item, id) {
		const other = now.get(id);
		if (!other) return;
		const groupsA = item.groups || [{ outputs: item.outputs }];
		const groupsB = other.groups || [{ outputs: other.outputs }];
		if (groupsA.length !== groupsB.length) {
			problems.push({ type: "group-count", case: id, baseline: groupsA.length, current: groupsB.length });
			return;
		}
		groupsA.forEach(function(group, index) {
			const filesA = new Map(group.outputs.map(function(output) {
				return [output.file, output];
			}));
			const filesB = new Map(groupsB[index].outputs.map(function(output) {
				return [output.file, output];
			}));
			filesA.forEach(function(output, file) {
				if (!filesB.has(file)) {
					problems.push({ type: "missing-file", case: id, file: file });
					return;
				}
				problems.push({ type: "file", case: id, file: file, baseline: output, current: filesB.get(file) });
			});
			filesB.forEach(function(output, file) {
				if (!filesA.has(file)) problems.push({ type: "extra-file", case: id, file: file });
			});
		});
	});
	return problems;
}
