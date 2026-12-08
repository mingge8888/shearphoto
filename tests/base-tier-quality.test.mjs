import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const photoPath = path.join(root, "shearphoto_common/file/photo/1.jpg");
const KERNEL = "lanczos3";
const TARGETS = [250, 100, 50];

async function rawFrom(buffer, size) {
	const { data, info } = await sharp(buffer)
		.resize(size, size, { kernel: KERNEL, fit: "fill" })
		.removeAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	return { data, width: info.width, height: info.height, channels: info.channels };
}

function psnr(a, b) {
	let sum = 0;
	for (let i = 0; i < a.data.length; i++) {
		const d = a.data[i] - b.data[i];
		sum += d * d;
	}
	const mse = sum / a.data.length;
	return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}

function sharpness(img) {
	const { data, width, height, channels } = img;
	let sum = 0;
	let count = 0;
	for (let y = 1; y < height - 1; y++) {
		for (let x = 1; x < width - 1; x++) {
			const i = (y * width + x) * channels;
			const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
			const ri = (y * width + x + 1) * channels;
			const bi = ((y + 1) * width + x) * channels;
			const rlum = data[ri] * 0.299 + data[ri + 1] * 0.587 + data[ri + 2] * 0.114;
			const blum = data[bi] * 0.299 + data[bi + 1] * 0.587 + data[bi + 2] * 0.114;
			sum += Math.abs(rlum - lum) + Math.abs(blum - lum);
			count++;
		}
	}
	return count ? sum / count : 0;
}

async function makePattern() {
	const w = 500;
	const h = 500;
	const data = Buffer.alloc(w * h * 3);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 3;
			const checker = ((x >> 2) + (y >> 2)) % 2 ? 255 : 0;
			const diagonal = (x + y) % 17 < 2 ? 255 : 0;
			const v = diagonal ? 255 : checker;
			data[i] = data[i + 1] = data[i + 2] = v;
		}
	}
	return sharp(data, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
}

test("baseTier=output 相对 native 的画质失真", async () => {
	const hasPhoto = fs.existsSync(photoPath);
	const base = hasPhoto
		? await sharp(photoPath)
			.resize(500, 500, { kernel: KERNEL, fit: "cover", position: "centre" })
			.png()
			.toBuffer()
		: await makePattern();
	const outputBase = await sharp(base).resize(250, 250, { kernel: KERNEL, fit: "fill" }).png().toBuffer();

	const rows = [];
	for (const size of TARGETS) {
		const native = await rawFrom(base, size);
		const output = await rawFrom(outputBase, size);
		const nativeSharp = sharpness(native);
		const outputSharp = sharpness(output);
		const delta = ((outputSharp - nativeSharp) / nativeSharp) * 100;
		const p = psnr(native, output);
		rows.push({ size, delta, psnr: p });
	}

	console.log("\nbaseTier=output 相对 native 的画质对比（" + (hasPhoto ? "真实照片" : "高频图案") + "，Lanczos3）");
	console.log("| 档位 | 锐度变化 | PSNR |");
	console.log("| --- | --- | --- |");
	for (const row of rows) {
		console.log(`| ${row.size}×${row.size} | ${row.delta.toFixed(2)}% | ${row.psnr === Infinity ? "∞" : row.psnr.toFixed(2) + " dB"} |`);
	}

	const maxAbsDelta = Math.max(...rows.map((r) => Math.abs(r.delta)));
	if (hasPhoto) {
		assert.ok(rows[0].psnr === Infinity || rows[0].psnr > 60, "250 档应与 native 一致");
		assert.ok(rows[1].psnr > 45, "照片 100 档 PSNR 应高于 45 dB");
		assert.ok(rows[2].psnr > 44, "照片 50 档 PSNR 应高于 44 dB");
		assert.ok(maxAbsDelta < 5, "照片锐度变化应小于 5%");
	} else {
		assert.ok(rows[1].psnr > 38, "高频图案 100 档 PSNR 应高于 38 dB");
		assert.ok(rows[2].psnr > 38, "高频图案 50 档 PSNR 应高于 38 dB");
		assert.ok(maxAbsDelta < 15, "高频图案锐度变化应小于 15%");
	}
});
