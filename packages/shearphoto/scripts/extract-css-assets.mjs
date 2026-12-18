/*
 * 1. 源码 CSS 自带的 base64：无损压缩后仍以 base64 写回。
 * 2. Vite 库模式新内联的图片：外置成 chunks/css/assets 文件，不再留在 CSS 里。
 * 运行：npm run postbuild
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { optimize as optimizeSvg } from "svgo";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(scriptDir, "..");
const distDir = path.join(packageRoot, "dist");
const distCss = path.join(distDir, "chunks/css/shearphoto.css");
const srcCss = path.join(packageRoot, "../../shearphoto_common/static/css/shearphoto.css");
/*外置图片放在 CSS 同级 assets 下：CSS 里的 "assets/xxx" 相对路径按 CSS 所在目录解析*/
const assetsDir = path.join(distDir, "chunks/css/assets");
const dataUrlRe = /data:image\/(png|jpe?g|gif|svg\+xml);base64,([A-Za-z0-9+/=\s]+)/g;

if (!fs.existsSync(distCss)) {
	console.error("[css-assets] 找不到 dist/chunks/css/shearphoto.css，请先执行 vite build");
	process.exit(1);
}

function extOf(mime) {
	return mime === "svg+xml" ? "svg" : mime === "jpeg" ? "jpg" : mime;
}

/*源码 base64 图片无损压缩；压不小时保留原图，GIF 不重编码避免丢帧*/
async function compressPayload(payload, mime) {
	const original = Buffer.from(payload, "base64");
	const ext = extOf(mime);
	try {
		let output;
		if (ext === "png") {
			output = await sharp(original).png({ compressionLevel: 9, effort: 10 }).toBuffer();
		} else if (ext === "jpg") {
			output = await sharp(original).jpeg({ quality: 100, chromaSubsampling: "4:4:4" }).toBuffer();
		} else if (ext === "svg") {
			output = Buffer.from(optimizeSvg(original.toString("utf8")).data);
		} else {
			return original;
		}
		return output.length < original.length ? output : original;
	} catch {
		return original;
	}
}

/*收集源码 CSS 自带的 base64，构建后压缩并保持 base64*/
const authored = new Set();
if (fs.existsSync(srcCss)) {
	for (const match of fs.readFileSync(srcCss, "utf8").matchAll(dataUrlRe)) {
		authored.add(match[2].replace(/\s/g, ""));
	}
}

let css = fs.readFileSync(distCss, "utf8");
const replacements = new Map();
let authoredCount = 0;
let externalCount = 0;

for (const match of css.matchAll(dataUrlRe)) {
	const mime = match[1].toLowerCase();
	const payload = match[2].replace(/\s/g, "");
	if (replacements.has(payload)) continue;

	if (authored.has(payload)) {
		const compressed = await compressPayload(payload, mime);
		replacements.set(payload, "data:image/" + mime + ";base64," + compressed.toString("base64"));
		authoredCount++;
		continue;
	}

	/*构建新内联的图片也做无损压缩，GIF 在 compressPayload 内部保持原样*/
	const buffer = await compressPayload(payload, mime);
	const hash = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 10);
	const fileName = "img-" + hash + "." + extOf(mime);

	fs.mkdirSync(assetsDir, { recursive: true });
	fs.writeFileSync(path.join(assetsDir, fileName), buffer);
	replacements.set(payload, "assets/" + fileName);
	externalCount++;
}

if (replacements.size) {
	css = css.replace(dataUrlRe, function (full, mime, payload) {
		return replacements.get(payload.replace(/\s/g, "")) || full;
	});
	fs.writeFileSync(distCss, css);
}

console.log("[css-assets] 压缩源码 base64 " + authoredCount + " 张，外置构建图片 " + externalCount + " 张");
