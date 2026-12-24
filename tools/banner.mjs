/**
 * 终端启动横幅：左侧带背景的完整头像 + 版权信息，下方紧贴启动地址卡片。
 * 兼容各终端：
 *   - 现代终端：真彩色半块字符头像 + 圆角边框；
 *   - 传统终端（旧 cmd / PowerShell 控制台）或不支持真彩色：自动退回 ASCII 边框 + 字符头像；
 *   - 需要强制纯 ASCII 可设置环境变量 shearphoto_ascii=1；
 *   - 卡片总宽 71 列，80 列 / 72 列终端都不会折行错位；
 *   - NO_COLOR / 非 TTY 自动去掉颜色，中英文按显示宽度对齐。
 */
import { PORTRAIT_PLAIN, PORTRAIT_ROWS, PORTRAIT_WIDTH } from "./portrait.mjs";

const CONTENT_WIDTH = 67;
const PORTRAIT_GAP = 2;
const TEXT_WIDTH = CONTENT_WIDTH - PORTRAIT_WIDTH - PORTRAIT_GAP;

const isTTY = Boolean(process.stdout.isTTY);
const modernTerm = Boolean(
	process.env.WT_SESSION ||
	process.env.TERM_PROGRAM ||
	process.env.COLORTERM ||
	process.env.TERM ||
	process.env.ConEmuANSI ||
	process.env.ANSICON
);
const forceAscii = /^(1|true|yes)$/i.test(process.env.shearphoto_ascii || "");
const locale = process.env.LC_ALL || process.env.LC_CTYPE || process.env.LANG || "";
const utf8Locale = !locale || /utf-?8/i.test(locale);
const colorEnabled = !process.env.NO_COLOR &&
	process.env.FORCE_COLOR !== "0" &&
	(process.env.FORCE_COLOR !== undefined || (isTTY && (modernTerm || process.platform !== "win32")));
/*Linux 控制台 / 传统无真彩色终端才降级为 ASCII 头像；普通 POSIX TTY（ssh / docker / xterm）默认启用真彩色*/
const legacyTerm = /^(dumb|linux|ansi|vt\d+|cons\d+|cons25|cygwin)$/i.test(process.env.TERM || "");
const posixTrueColor = isTTY && process.platform !== "win32" && !legacyTerm;
const trueColorEnabled = colorEnabled && !forceAscii && (
	process.env.FORCE_COLOR !== undefined ||
	posixTrueColor ||
	Boolean(process.env.WT_SESSION) ||
	/truecolor|24bit/i.test(process.env.COLORTERM || "") ||
	/256color/i.test(process.env.TERM || "") ||
	/vscode|iterm|wezterm|kitty|alacritty|hyper/i.test(process.env.TERM_PROGRAM || "")
);
const unicodeMode = !forceAscii && (isTTY ? (process.platform === "win32" ? modernTerm : utf8Locale) : true);
const G = unicodeMode
	? { tl: "╭", tr: "╮", bl: "╰", br: "╯", ml: "├", mr: "┤", h: "─", v: "│" }
	: { tl: "+", tr: "+", bl: "+", br: "+", ml: "+", mr: "+", h: "-", v: "|" };

function paint(code, text) {
	if (!colorEnabled || !code) return text;
	return "\x1b[" + code + "m" + text + "\x1b[0m";
}

function hexToRgb(hex) {
	return [
		parseInt(hex.slice(0, 2), 16),
		parseInt(hex.slice(2, 4), 16),
		parseInt(hex.slice(4, 6), 16)
	];
}

/*真彩色终端用 ▀/▄ 半块字符绘制肖像，每格对应上下两个像素；其余终端退回 ASCII 字符肖像*/
function renderPortrait() {
	if (!trueColorEnabled || !unicodeMode) return PORTRAIT_PLAIN;
	const lines = [];
	for (let row = 0; row < PORTRAIT_ROWS.length; row += 2) {
		const top = PORTRAIT_ROWS[row] || [];
		const bottom = PORTRAIT_ROWS[row + 1] || [];
		let line = "";
		for (let col = 0; col < PORTRAIT_WIDTH; col++) {
			const upper = top[col];
			const lower = bottom[col];
			if (!upper && !lower) {
				line += " ";
				continue;
			}
			if (upper && lower) {
				const a = hexToRgb(upper);
				const b = hexToRgb(lower);
				line += "\x1b[38;2;" + a[0] + ";" + a[1] + ";" + a[2] + "m\x1b[48;2;" +
					b[0] + ";" + b[1] + ";" + b[2] + "m▀\x1b[0m";
			} else if (upper) {
				const a = hexToRgb(upper);
				line += "\x1b[38;2;" + a[0] + ";" + a[1] + ";" + a[2] + "m▀\x1b[0m";
			} else {
				const b = hexToRgb(lower);
				line += "\x1b[38;2;" + b[0] + ";" + b[1] + ";" + b[2] + "m▄\x1b[0m";
			}
		}
		lines.push(line);
	}
	return lines;
}

const PORTRAIT_LINES = renderPortrait();

/*终端里 CJK 字符占两列，边框才能对齐*/
function charWidth(codePoint) {
	if (codePoint >= 0x1100 && (
		codePoint <= 0x115f ||
		codePoint === 0x2329 ||
		codePoint === 0x232a ||
		(codePoint >= 0x2e80 && codePoint <= 0xa4cf && codePoint !== 0x303f) ||
		(codePoint >= 0xac00 && codePoint <= 0xd7a3) ||
		(codePoint >= 0xf900 && codePoint <= 0xfaff) ||
		(codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
		(codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
		(codePoint >= 0xff00 && codePoint <= 0xff60) ||
		(codePoint >= 0xffe0 && codePoint <= 0xffe6)
	)) {
		return 2;
	}
	return 1;
}

function displayWidth(text) {
	let width = 0;
	for (const ch of String(text)) {
		width += charWidth(ch.codePointAt(0));
	}
	return width;
}

function padEndDisplay(text, width) {
	return text + " ".repeat(Math.max(0, width - displayWidth(text)));
}

function border(left, right) {
	return paint("36", left + G.h.repeat(CONTENT_WIDTH + 2) + right);
}

function renderLine(parts, center) {
	const plain = parts.map(function (part) {
		return part.text;
	}).join("");
	const padding = Math.max(0, CONTENT_WIDTH - displayWidth(plain));
	const leftPad = center ? Math.floor(padding / 2) : 0;
	const rightPad = padding - leftPad;
	const body = parts.map(function (part) {
		return paint(part.color, part.text);
	}).join("");
	return paint("36", G.v) + " " + " ".repeat(leftPad) + body + " ".repeat(rightPad) + " " + paint("36", G.v);
}

function renderRow(label, labelWidth, value, color) {
	const valueColor = color || (value.indexOf("未启动") === 0 ? "90" : "96");
	return renderLine([
		{ text: padEndDisplay(label, labelWidth), color: "36" },
		{ text: "  " },
		{ text: value, color: valueColor }
	], false);
}

function renderPortraitLine(portrait, parts, center) {
	const plain = parts.map(function (part) {
		return part.text;
	}).join("");
	const padding = Math.max(0, TEXT_WIDTH - displayWidth(plain));
	const leftPad = center ? Math.floor(padding / 2) : 0;
	const rightPad = padding - leftPad;
	const body = parts.map(function (part) {
		return paint(part.color, part.text);
	}).join("");
	return paint("36", G.v) + " " + portrait + " ".repeat(PORTRAIT_GAP) +
		" ".repeat(leftPad) + body + " ".repeat(rightPad) + " " + paint("36", G.v);
}

/*版权横幅：左侧终端字符肖像，右侧标题 / 版权 / 联系信息*/
function copyrightLines() {
	const textRows = new Map([
		[3, [{ text: " " }, { text: "shearphoto 3.0", color: "1;96" }]],
		[4, [{ text: " " }, { text: G.h.repeat(33), color: "36" }]],
		[6, [{ text: " " }, { text: "明哥(大头仔) 版权所有", color: "1;93" }]],
		[7, [{ text: " " }, { text: unicodeMode ? "© 2026 shearphoto" : "(C) 2026 shearphoto", color: "1;93" }]],
		[10, [{ text: " 联系QQ: ", color: "36" }, { text: "399195513", color: "1;97" }]],
		[11, [{ text: " 认准肖像,用于商业保留版权信息", color: "1;90" }]]
	]);
	const lines = [border(G.tl, G.tr)];
	for (let i = 0; i < PORTRAIT_LINES.length; i++) {
		lines.push(renderPortraitLine(PORTRAIT_LINES[i], textRows.get(i) || [{ text: "" }], false));
	}
	lines.push(border(G.bl, G.br));
	return lines;
}

/*启动信息卡：居中标题，展示当前后端、后端 / API / 前端地址与前端页面 IP 地址*/
function runtimeInfoLines(info) {
	const rows = [
		{ label: "当前后端环境", value: info.backend, color: "1;92" },
		{ label: "当前模式", value: info.mode, color: info.mode === "生产模式" ? "1;92" : "1;93" },
		{ label: "后端地址", value: info.backendUrl },
		{ label: "后端 API 地址", value: info.apiUrl },
		{ label: "前端页面地址", value: info.frontendUrl, color: "1;96" },
		{ label: "前端页面IP地址", value: info.frontendIpUrl, color: info.frontendIpUrl.indexOf("http://") === 0 ? "1;93" : "90" }
	];
	const labelWidth = rows.reduce(function (max, row) {
		return Math.max(max, displayWidth(row.label));
	}, 0);
	const title = "shearphoto " + (unicodeMode ? "·" : "-") + " 启动信息";
	const lines = [
		border(G.tl, G.tr),
		renderLine([{ text: title, color: "1;96" }], true),
		paint("36", G.ml + G.h.repeat(CONTENT_WIDTH + 2) + G.mr)
	];
	for (const row of rows) {
		lines.push(renderRow(row.label, labelWidth, row.value, row.color));
	}
	lines.push(border(G.bl, G.br));
	return lines;
}

/*整块横幅一次性写入 stdout，避免子进程（Vite / 后端）日志插进卡片中间把排版冲乱*/
export function printStartupBanner(info) {
	const lines = [""].concat(copyrightLines(), runtimeInfoLines(info), [""]);
	process.stdout.write(lines.join("\n") + "\n");
}
