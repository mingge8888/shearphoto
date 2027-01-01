/**
 * 核心样式工具链公共逻辑：css-merge、css-consistency 与 extract-css-assets 共用同一套标记、内联图压缩与压缩口径。
 * 仅 Node 构建脚本使用，不随浏览器运行时发布。
 */
export const CSS_START = "/*__shearphoto_css_start__*/";
export const CSS_END = "/*__shearphoto_css_end__*/";
const CSS_DATA_URL_RE = /data:image\/(png|jpe?g|svg\+xml);base64,([A-Za-z0-9+/=]+)/g;
/*与 npm 包同步逻辑一致：去掉空的 background: url() 规则*/
const CSS_EMPTY_BACKGROUND_RE = /\n\s*background:\s*url\(\);\s*\n/g;
const CORE_CSS_RE = /const CORE_CSS = ("(?:[^"\\]|\\.)*");/;

/*内联图无损压缩：压不小就保留原图，GIF 不重编码避免丢帧*/
async function shrinkCssImage(mime, payload, deps) {
	const original = Buffer.from(payload, "base64");
	let output;
	try {
		if (mime === "png") output = await deps.sharp(original).png({ compressionLevel: 9, effort: 10 }).toBuffer();
		else if (mime === "svg+xml") output = Buffer.from(deps.optimizeSvg(original.toString("utf8")).data);
		else output = await deps.sharp(original).jpeg({ quality: 100, chromaSubsampling: "4:4:4" }).toBuffer();
	} catch {
		return original;
	}
	return output.length < original.length ? output : original;
}

/*压缩 CSS 内联图片：只处理 png / jpg / svg+xml，顺序与原有实现保持一致*/
export async function shrinkCssInlineImages(source, deps) {
	const matches = Array.from(source.matchAll(CSS_DATA_URL_RE));
	for (const match of matches) {
		const buffer = await shrinkCssImage(match[1], match[2], deps);
		if (buffer.equals(Buffer.from(match[2], "base64"))) continue;
		source = source.replace(match[0], "data:image/" + match[1] + ";base64," + buffer.toString("base64"));
	}
	return source;
}

/*外置源码 → 去空背景 → 压缩内联图 → esbuild CSS minify，产出与核心内嵌一致的压缩样式*/
export async function buildCoreCss(source, deps) {
	const compressed = await shrinkCssInlineImages(source.replace(CSS_EMPTY_BACKGROUND_RE, "\n"), deps);
	const output = (await deps.transform(compressed, { loader: "css", minify: true })).code.trim();
	/*压缩产物为纯 ASCII，去掉只对外部 CSS 文件首行有意义的 @charset，避免内嵌进 <style> 时无效*/
	return output.replace(/^@charset "UTF-8";/i, "");
}

/*查找核心脚本里的样式合并标记；标记缺失或顺序异常返回 null，由各脚本输出自己的错误文案*/
export function findCssBlock(core) {
	const start = core.indexOf(CSS_START);
	const end = core.indexOf(CSS_END);
	if (start < 0 || end < 0 || end < start) return null;
	return { start: start, end: end, block: core.slice(start, end + CSS_END.length) };
}

/*从核心样式块解析 CORE_CSS；找不到返回 null*/
export function parseCoreCss(block) {
	const match = CORE_CSS_RE.exec(block);
	return match ? JSON.parse(match[1]) : null;
}

/*直接从整份核心脚本提取 CORE_CSS；找不到返回 null*/
export function extractCoreCss(core) {
	return parseCoreCss(core);
}
