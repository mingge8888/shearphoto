import sharp from "sharp";
import { optimize as optimizeSvg } from "svgo";

const TARGET = /\.(png|svg)$/i;

/*
 * 构建期对 PNG / SVG 做无损压缩：
 * - PNG 用 sharp 的 zlib level 9 重压，像素不变
 * - SVG 用 svgo 清理冗余节点
 * JPEG / GIF 不重新编码，避免任何画质损失；需要 jpegtran/gifsicle 时可再扩展。
 */
export default function losslessImages() {
	return {
		name: "shearphoto-lossless-images",
		apply: "build",
		async generateBundle(_, bundle) {
			for (const [fileName, item] of Object.entries(bundle)) {
				if (item.type !== "asset" || !TARGET.test(fileName)) continue;
				const source = Buffer.isBuffer(item.source) ? item.source : Buffer.from(item.source);
				let output;
				try {
					output = /\.png$/i.test(fileName)
						? await sharp(source).png({ compressionLevel: 9, effort: 10 }).toBuffer()
						: Buffer.from(optimizeSvg(source.toString("utf8")).data);
				} catch (error) {
					this.warn("[images] " + fileName + " 无损压缩失败：" + error.message);
					continue;
				}
				if (output.length >= source.length) continue;
				item.source = output;
				console.log("[images] " + fileName + " " + source.length + " -> " + output.length + " bytes");
			}
		}
	};
}
