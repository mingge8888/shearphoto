import optimizeImage from "./optimize-image.mjs";

const TARGET = /\.(png|jpe?g|gif|svg)$/i;

/*构建期对所有图片做无损优化，图片本身保持独立文件，不内联 base64*/
export default function losslessImages() {
	return {
		name: "shearphoto-lossless-images",
		apply: "build",
		async generateBundle(_, bundle) {
			for (const [fileName, item] of Object.entries(bundle)) {
				if (item.type !== "asset" || !TARGET.test(fileName)) continue;
				const source = Buffer.isBuffer(item.source) ? item.source : Buffer.from(item.source);
				const ext = fileName.split(".").pop().toLowerCase();
				let output;
				try {
					output = await optimizeImage(source, ext);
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
