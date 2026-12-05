import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { optimize as optimizeSvg } from "svgo";

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const binDir = path.join(toolsDir, "bin");
let jpegtranBin;
let gifEncode;

/*jpegtran 优先使用仓库内置二进制，其次使用环境变量或系统 PATH*/
function findJpegtran() {
	if (jpegtranBin !== undefined) return jpegtranBin;
	const candidates = [process.env.JPEGTRAN_BIN];
	if (process.platform === "win32") candidates.push(path.join(binDir, "jpegtran.exe"));
	if (process.platform === "darwin") candidates.push(path.join(binDir, "jpegtran"));
	for (const bin of candidates.filter(Boolean)) {
		if (!fs.existsSync(bin)) continue;
		try {
			execFileSync(bin, ["-version"], { stdio: "ignore" });
			return (jpegtranBin = bin);
		} catch {
			/*二进制与当前平台不兼容，继续尝试下一个*/
		}
	}
	try {
		execFileSync("jpegtran", ["-version"], { stdio: "ignore" });
		return (jpegtranBin = "jpegtran");
	} catch {
		return (jpegtranBin = null);
	}
}

/*jpegtran 做系数域无损优化，不重新编码像素*/
function optimizeJpeg(buffer) {
	const bin = findJpegtran();
	if (!bin) return buffer;
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shearphoto-jpeg-"));
	const input = path.join(dir, "in.jpg");
	const output = path.join(dir, "out.jpg");
	try {
		fs.writeFileSync(input, buffer);
		execFileSync(bin, ["-copy", "none", "-optimize", "-progressive", "-outfile", output, input], {
			stdio: "ignore"
		});
		const optimized = fs.readFileSync(output);
		return optimized.length < buffer.length ? optimized : buffer;
	} catch {
		return buffer;
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
}

/*gifsicle WASM 的加载器在 Node 下会用 fetch 读本地 .wasm，这里临时接管 fetch*/
async function optimizeGif(buffer) {
	if (!gifEncode) {
		gifEncode = (await import("@wasm-codecs/gifsicle")).default;
	}
	const originalFetch = globalThis.fetch;
	globalThis.fetch = async function (input, init) {
		const target = typeof input === "string" ? input : input && input.url;
		if (target && fs.existsSync(target)) {
			return new Response(fs.readFileSync(target), { headers: { "Content-Type": "application/wasm" } });
		}
		return originalFetch(input, init);
	};
	try {
		/*gifsicle 会读取整个 ArrayBuffer，必须传入长度精确的副本，避免 Buffer 池化数据混入*/
		const input = new Uint8Array(buffer.byteLength);
		input.set(buffer);
		const optimized = await gifEncode(input, { optimizationLevel: 3 });
		return optimized.length < buffer.length ? optimized : buffer;
	} catch {
		return buffer;
	} finally {
		globalThis.fetch = originalFetch;
	}
}

/*
 * 按格式做无损优化：
 * - PNG：sharp 重新压缩像素数据
 * - JPEG：jpegtran 系数域优化
 * - GIF：gifsicle WASM 优化
 * - SVG：svgo 清理
 */
export default async function optimizeImage(buffer, ext) {
	switch (ext.toLowerCase()) {
		case "png":
			try {
				return await sharp(buffer).png({ compressionLevel: 9, effort: 10 }).toBuffer();
			} catch {
				return buffer;
			}
		case "jpg":
		case "jpeg":
			return optimizeJpeg(buffer);
		case "gif":
			return optimizeGif(buffer);
		case "svg":
			try {
				return Buffer.from(optimizeSvg(buffer.toString("utf8")).data);
			} catch {
				return buffer;
			}
		default:
			return buffer;
	}
}
