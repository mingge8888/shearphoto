import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(scriptDir, "../dist");
const cssFile = path.join(distDir, "style.css");
const assetsDir = path.join(distDir, "assets");

if (!fs.existsSync(cssFile)) {
	console.error("[css-assets] 找不到 dist/style.css，请先执行 vite build");
	process.exit(1);
}

let css = fs.readFileSync(cssFile, "utf8");
const dataUrlRe = /data:image\/(png|jpe?g|gif|svg\+xml);base64,([A-Za-z0-9+/=\s]+)/g;
const replacements = new Map();

for (const match of css.matchAll(dataUrlRe)) {
	if (replacements.has(match[0])) continue;
	const mime = match[1].toLowerCase();
	const ext = mime === "svg+xml" ? "svg" : mime === "jpeg" ? "jpg" : mime;
	let buffer = Buffer.from(match[2].replace(/\s/g, ""), "base64");

	/*PNG 用 sharp 做无损重压，像素不变*/
	if (ext === "png") {
		try {
			const optimized = await sharp(buffer).png({ compressionLevel: 9, effort: 10 }).toBuffer();
			if (optimized.length < buffer.length) buffer = optimized;
		} catch (error) {
			console.warn("[css-assets] PNG 压缩失败：" + error.message);
		}
	}

	const hash = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 10);
	const fileName = "img-" + hash + "." + ext;
	fs.mkdirSync(assetsDir, { recursive: true });
	fs.writeFileSync(path.join(assetsDir, fileName), buffer);
	replacements.set(match[0], "assets/" + fileName);
}

if (replacements.size) {
	css = css.replace(dataUrlRe, function (full) {
		return replacements.get(full) || full;
	});
	fs.writeFileSync(cssFile, css);
}

console.log("[css-assets] 已外置 " + replacements.size + " 张图片，CSS 中不再内联 base64");
