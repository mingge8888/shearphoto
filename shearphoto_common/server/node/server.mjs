#!/usr/bin/env node
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - 截图接口（Node.js 演示接口）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（Node.js 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 * 只依赖 Node.js 内置模块，不需要安装任何第三方包。
 * 配置只看同目录 config.mjs；接口地址与 Java 版一致：POST /api/shearphoto。
 * 运行逻辑与 PHP 版 shearphoto.php 一致：先校验全部图片，全部通过后再原样保存。
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "./config.mjs";

// 接口路径：与 Java 版保持一致
const API_PATH = "/api/shearphoto";

// 相对路径的基准目录：shearphoto_common（server.mjs 位于 shearphoto_common/server/node）
const BASE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

// 支持识别的真实图片格式：只有这里列出的类型才可能通过类型校验
const SUPPORTED_TYPES = new Set(["jpg", "png", "gif", "webp"]);

// 兼容 upImg1、upImg2……upImgN 的分开字段写法
const NUMBERED_FIELD = /^upImg([1-9][0-9]*)$/;

// JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC）
const JPEG_SOF_MARKERS = new Set([
	0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
	0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
]);

// 绝对路径：/...、C:\...、\\server\...
const ABSOLUTE_PATH = /^(?:[A-Za-z]:[\\/]|[\\/])/;

// 请求体超过 postMaxSize，或带长度却解析不出任何字段（被截断）时的统一提示
const POST_MAX_MESSAGE = "上传数据超过 postMaxSize 限制，请调整 config.mjs";

// 上传错误码对应的提示；本服务里只有"请求体被截断"会出现
const UPLOAD_ERRORS = { 3: "文件只有部分被上传" };

const CRLF_CRLF = Buffer.from("\r\n\r\n");
const LF_LF = Buffer.from("\n\n");

/** 业务错误：统一返回 HTTP 200 + {"erro": "..."} */
class ShearPhotoError extends Error {}

/** 对应 PHP 的 is_numeric：数字或纯数字字符串 */
function isNumeric(value) {
	if (typeof value === "boolean") return false;
	if (typeof value === "number") return Number.isFinite(value);
	if (typeof value !== "string") return false;
	const text = value.trim();
	if (text === "") return false;
	return Number.isFinite(Number(text));
}

/** 对应 PHP 的 (int) 转换：数字字符串截断取整，非法值返回 0 */
function phpInt(value) {
	if (typeof value === "boolean") return value ? 1 : 0;
	if (typeof value === "number") return Number.isFinite(value) ? Math.trunc(value) : 0;
	const number = Number(String(value).trim());
	return Number.isFinite(number) ? Math.trunc(number) : 0;
}

/** 单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 null */
function parseProportion(value) {
	if (typeof value !== "string" && typeof value !== "number") return null;
	const text = String(value).trim();
	const slash = text.indexOf("/");
	let number;
	if (slash !== -1) {
		// 支持 "3/4" 这种分数写法
		const left = text.slice(0, slash).trim();
		const right = text.slice(slash + 1).trim();
		if (!isNumeric(left) || !isNumeric(right)) return null;
		const leftNumber = Number(left);
		const rightNumber = Number(right);
		if (leftNumber <= 0 || rightNumber <= 0) return null;
		number = leftNumber / rightNumber;
	} else if (isNumeric(text)) {
		number = Number(text);
	} else {
		return null;
	}
	return Number.isFinite(number) && number > 0 ? number : null;
}

/** 去掉末尾的指定字符 */
function trimEnd(value, char) {
	let end = value.length;
	while (end > 0 && value[end - 1] === char) end--;
	return value.slice(0, end);
}

/** 去掉首尾的指定字符 */
function trim(value, char) {
	let start = 0;
	let end = value.length;
	while (start < end && value[start] === char) start++;
	while (end > start && value[end - 1] === char) end--;
	return value.slice(start, end);
}

/** 读取 Content-Disposition 里的参数；不存在返回 null */
function headerParam(value, key) {
	const plain = new RegExp("(?:^|;)\\s*" + key + "\\s*=\\s*(?:\"([^\"]*)\"|([^;]*))", "i").exec(value);
	if (plain) return (plain[1] !== undefined ? plain[1] : plain[2]).trim();
	// RFC 2231 写法：filename*=UTF-8''%E4%B8%AD.jpg
	const extended = new RegExp("(?:^|;)\\s*" + key + "\\*\\s*=\\s*([^;]*)", "i").exec(value);
	if (!extended) return null;
	const raw = extended[1].trim();
	const parts = raw.split("'");
	const encoded = parts.length > 2 ? parts.slice(2).join("'") : raw;
	try {
		return decodeURIComponent(encoded);
	} catch {
		return encoded;
	}
}

/** 从 Content-Type 里取出 multipart 边界；不是 multipart 返回空字符串 */
function parseBoundary(contentType) {
	if (!contentType || !/multipart\/form-data/i.test(contentType)) return "";
	const matched = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
	if (!matched) return "";
	return matched[1] !== undefined ? matched[1] : matched[2];
}

/** 找到请求头和正文的分界位置 */
function splitHeaders(chunk) {
	let index = chunk.indexOf(CRLF_CRLF);
	let length = 4;
	if (index === -1) {
		index = chunk.indexOf(LF_LF);
		length = 2;
		if (index === -1) return null;
	}
	return { headerEnd: index, bodyStart: index + length };
}

/** 解析一段请求头 */
function parseHeaders(buffer) {
	const headers = {};
	for (const line of buffer.toString("utf8").split(/\r?\n/)) {
		const index = line.indexOf(":");
		if (index > 0) headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
	}
	return headers;
}

/**
 * 解析 multipart/form-data，返回 { parts, hasFields }。
 * parts 是带 filename 的文件字段 [{ name, filename, data, error }, ...]，顺序与提交顺序一致；
 * 没有 filename 的普通文本字段只用来判断请求体是否带数据，不在这里返回。
 * 请求体被截断（没有结束边界）时，最后一段的 error 是 3。
 */
function parseMultipart(body, boundary) {
	const delimiter = Buffer.from("--" + boundary, "latin1");
	const parts = [];
	let hasFields = false;
	let cursor = body.indexOf(delimiter);
	while (cursor !== -1) {
		let start = cursor + delimiter.length;
		if (body[start] === 0x2d && body[start + 1] === 0x2d) break;
		if (body[start] === 0x0d && body[start + 1] === 0x0a) start += 2;
		else if (body[start] === 0x0a) start += 1;
		const next = body.indexOf(delimiter, start);
		// 后面没有边界了：这一段就是没传完的最后一段
		const truncated = next === -1;
		let end = truncated ? body.length : next;
		if (!truncated) {
			if (end >= 2 && body[end - 2] === 0x0d && body[end - 1] === 0x0a) end -= 2;
			else if (end >= 1 && body[end - 1] === 0x0a) end -= 1;
		}
		const chunk = body.subarray(start, end);
		const split = splitHeaders(chunk);
		if (split) {
			const headers = parseHeaders(chunk.subarray(0, split.headerEnd));
			const disposition = headers["content-disposition"];
			if (disposition !== undefined) {
				hasFields = true;
				const filename = headerParam(disposition, "filename");
				if (filename !== null) {
					parts.push({
						name: headerParam(disposition, "name") || "",
						filename: filename,
						data: chunk.subarray(split.bodyStart),
						error: truncated ? 3 : 0
					});
				}
			}
		}
		if (truncated) break;
		cursor = next;
	}
	return { parts: parts, hasFields: hasFields };
}

/**
 * 收集上传文件：支持 upImg、upImg[]、upImg1~N
 * 每个文件保留原始序号，用于匹配 upMaxWH 对应项；空 filename 的槽位直接跳过
 */
function collectUploads(parts) {
	let entries = [];
	const direct = parts.filter(function (part) {
		return part.name === "upImg" || part.name === "upImg[]";
	});
	if (direct.length) {
		entries = direct.map(function (part, index) {
			return { index: index, filename: part.filename, data: part.data, error: part.error };
		});
	} else {
		const numbered = new Map();
		for (const part of parts) {
			const matched = NUMBERED_FIELD.exec(part.name);
			if (matched) {
				const index = Number(matched[1]) - 1;
				numbered.set(index, {
					index: index,
					filename: part.filename,
					data: part.data,
					error: part.error
				});
			}
		}
		entries = Array.from(numbered.keys()).sort(function (a, b) {
			return a - b;
		}).map(function (key) {
			return numbered.get(key);
		});
	}

	const uploads = [];
	for (const entry of entries) {
		// 空 filename 的槽位（没选文件）直接跳过，方便前端固定传 3 个字段
		if (entry.filename === "") continue;
		uploads.push({ index: entry.index, data: entry.data, error: entry.error });
	}
	return uploads;
}

function pngSize(data) {
	if (data.length < 24) return null;
	if (data.readUInt32BE(8) !== 13 || data.toString("latin1", 12, 16) !== "IHDR") return null;
	return [data.readUInt32BE(16), data.readUInt32BE(20)];
}

function gifSize(data) {
	if (data.length < 10) return null;
	return [data.readUInt16LE(6), data.readUInt16LE(8)];
}

function jpegSize(data) {
	const length = data.length;
	let position = 2;
	while (position + 4 <= length) {
		if (data[position] !== 0xff) {
			position += 1;
			continue;
		}
		const marker = data[position + 1];
		if (marker === 0xff) {
			position += 1;
			continue;
		}
		if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
			position += 2;
			continue;
		}
		if (marker === 0xda) {
			// 扫描数据之前没有帧头，不是有效的 JPEG
			return null;
		}
		const segment = data.readUInt16BE(position + 2);
		if (segment < 2) return null;
		if (JPEG_SOF_MARKERS.has(marker)) {
			if (position + 9 > length) return null;
			const height = data.readUInt16BE(position + 5);
			const width = data.readUInt16BE(position + 7);
			return [width, height];
		}
		position += 2 + segment;
	}
	return null;
}

function webpSize(data) {
	const chunk = data.toString("latin1", 12, 16);
	if (chunk === "VP8 ") {
		if (data.length < 30 || data.toString("latin1", 23, 26) !== "\x9d\x01\x2a") return null;
		return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
	}
	if (chunk === "VP8L") {
		if (data.length < 25 || data[20] !== 0x2f) return null;
		const bits = data.readUInt32LE(21);
		return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
	}
	if (chunk === "VP8X") {
		if (data.length < 30) return null;
		return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
	}
	return null;
}

/**
 * PHP 的 getimagesize 还能识别这些真实图片格式，但它们不在允许列表里。
 * 只需要认出"是图片"，宽高不解析，校验时会在类型这一步被拒绝。
 */
function isOtherImage(data) {
	if (data.toString("latin1", 0, 2) === "BM") return true;
	const head = data.toString("latin1", 0, 4);
	if (head === "\x00\x00\x01\x00" || head === "II*\x00" || head === "MM\x00*" || head === "8BPS") return true;
	const head3 = data.toString("latin1", 0, 3);
	if (head3 === "FWS" || head3 === "CWS") return true;
	if (data.toString("latin1", 0, 7) === "#define") return true;
	if (data.toString("latin1", 4, 8) === "jP  ") return true;
	if (data.toString("latin1", 4, 8) === "ftyp") {
		const brand = data.toString("latin1", 8, 12);
		if (["avif", "avis", "heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) return true;
	}
	return false;
}

/**
 * 按文件内容识别真实格式和宽高，无法识别返回 null。
 * 只认文件头，不看扩展名和提交时声明的类型，伪造扩展名无法绕过。
 */
function readImageInfo(data) {
	let size = null;
	let ext = "";
	if (data.toString("latin1", 0, 8) === "\x89PNG\r\n\x1a\n") {
		size = pngSize(data);
		ext = "png";
	} else if (data.toString("latin1", 0, 6) === "GIF87a" || data.toString("latin1", 0, 6) === "GIF89a") {
		size = gifSize(data);
		ext = "gif";
	} else if (data[0] === 0xff && data[1] === 0xd8) {
		size = jpegSize(data);
		ext = "jpg";
	} else if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") {
		size = webpSize(data);
		ext = "webp";
	} else if (isOtherImage(data)) {
		// 是图片但类型不在允许列表，ext 留空，校验时按"图片类型与后端设置不符"拒绝
		return { width: 0, height: 0, ext: "" };
	} else {
		return null;
	}
	if (size === null) return null;
	const width = size[0];
	const height = size[1];
	if (width < 1 || height < 1) return null;
	return { width: width, height: height, ext: ext };
}

/** 上传校验与保存：数量 -> 大小 -> 真实格式 -> 宽高 -> 比例 -> 原样保存 */
class ShearPhoto {

	constructor(config) {
		this.config = config && typeof config === "object" ? config : {};
		this.saveDir = this._resolveSaveDir();
		this.urlBase = this._resolveSaveUrl();
		this.cors = this._configText("cors");
		this.maxSizeMb = phpInt(this.config.uploadMaxSize ?? 5);
		this.postMaxBytes = Math.max(0, phpInt(this.config.postMaxSize ?? 0)) * 1024 * 1024;
	}

	/** 读取字符串配置项并去掉首尾空白；未配置返回空字符串 */
	_configText(key) {
		const value = this.config[key];
		return value === null || value === undefined ? "" : String(value).trim();
	}

	/** 保存目录：绝对路径原样使用，相对路径相对 shearphoto_common 解析 */
	_resolveSaveDir() {
		let directory = this._configText("saveDir");
		if (!directory) throw new ShearPhotoError("请先在 config.mjs 中配置 saveDir");
		directory = directory.split("/").join(path.sep).split("\\").join(path.sep);
		if (ABSOLUTE_PATH.test(directory)) return trimEnd(directory, path.sep) + path.sep;
		return path.join(BASE_DIR, trim(directory, path.sep)) + path.sep;
	}

	/** 返回给前端的图片 URL 前缀：相对路径、根路径或 CDN 绝对地址 */
	_resolveSaveUrl() {
		const url = this._configText("saveUrl");
		if (!url) throw new ShearPhotoError("请先在 config.mjs 中配置 saveUrl");
		return url.split("\\").join("/").replace(/\/+$/, "") + "/";
	}

	/** 处理一次上传：先校验全部图片，全部通过后再统一保存 */
	handle(uploads) {
		if (!uploads.length) throw new ShearPhotoError("没有接收到上传文件，请至少上传 1 张图片");
		const rule = this._uploadRule();
		if (rule.maxCount > 0 && uploads.length > rule.maxCount) {
			throw new ShearPhotoError("最多只能上传 " + rule.maxCount + " 张图片，本次上传了 " + uploads.length + " 张");
		}
		return this._saveAll(this._validateAll(uploads, rule));
	}

	/** 第一轮只校验，不写文件；任意一张失败会直接返回错误，此时磁盘上没有任何本批文件 */
	_validateAll(uploads, rule) {
		const proportions = this._proportions();
		const allowed = this._allowedImageTypes();
		const fixedTolerance = this._fixedTolerance();
		const checked = [];
		for (const upload of uploads) {
			const index = upload.index;
			let limit;
			if (rule.uniform) {
				// upMaxWH 为数字：所有图片统一上限，0 表示不限制
				limit = rule.limit;
			} else {
				if (index < 0 || index >= rule.limits.length) {
					this._fileError(index, "没有配置宽高限制");
				}
				limit = rule.limits[index];
			}
			checked.push([upload, this._validateFile(upload, limit, proportions, allowed, fixedTolerance)]);
		}
		return checked;
	}

	/** 全部校验通过后再落盘 */
	_saveAll(checked) {
		this._prepareDir();
		const result = [];
		const written = [];
		try {
			for (const item of checked) {
				result.push(this._saveFile(item[0], item[1], written));
			}
		} catch (error) {
			// 任何一张写盘失败都清理本批已写文件，避免留下半批结果
			for (const target of written) {
				try {
					fs.rmSync(target, { force: true });
				} catch {}
			}
			throw error;
		}
		return result;
	}

	/** 统一输出单张图片错误：第几张图片 + 具体原因 */
	_fileError(index, message) {
		throw new ShearPhotoError("第" + (index + 1) + "张图片：" + message);
	}

	/**
	 * 读取上传规则：
	 * - upMaxWH 为数组时，第 N 项对应第 N 张的宽高上限，数组长度即最多张数，upMaxCount 忽略；
	 * - upMaxWH 为数字时，所有图片宽高统一限制为该数字，最多张数由 upMaxCount 控制（0 不限制）。
	 */
	_uploadRule() {
		const value = this.config.upMaxWH ?? 250;
		if (Array.isArray(value)) {
			const items = value.length ? value : [0];
			const limits = items.map(function (item) {
				return Math.max(0, phpInt(item));
			});
			return { uniform: false, limit: 0, limits: limits, maxCount: limits.length };
		}
		const limit = isNumeric(value) ? Math.max(0, phpInt(value)) : 0;
		return {
			uniform: true,
			limit: limit,
			limits: [],
			maxCount: Math.max(0, phpInt(this.config.upMaxCount ?? 3))
		};
	}

	/** 截图比例列表：支持单个值或数组；数组时每张图片符合任意一项即可；空列表表示不校验比例 */
	_proportions() {
		const value = this.config.proportional ?? false;
		const items = Array.isArray(value) ? value : [value];
		const proportions = [];
		for (const item of items) {
			const number = parseProportion(item);
			// 跳过非法项并去重，避免报错信息里出现重复比例
			if (number !== null && !proportions.includes(number)) proportions.push(number);
		}
		return proportions;
	}

	/** 比例容差：数字表示固定像素容差；"auto" 或非法值返回 null，走自动规则 */
	_fixedTolerance() {
		const value = this.config.proportionalTolerance ?? "auto";
		if (isNumeric(value)) {
			const number = Number(value);
			if (Number.isFinite(number) && number >= 0) return number;
		}
		return null;
	}

	/** 校验单张图片：上传状态、大小、真实格式、宽高、比例 */
	_validateFile(upload, limit, proportions, allowed, fixedTolerance) {
		const index = upload.index;
		if (upload.error) this._fileError(index, UPLOAD_ERRORS[upload.error] || "上传失败");
		const size = upload.data.length;
		if (size <= 0) this._fileError(index, "文件大小为 0，请重新选择图片");
		if (this.maxSizeMb > 0 && size > this.maxSizeMb * 1024 * 1024) {
			this._fileError(index, "单张大小不能超过 " + this.maxSizeMb + "MB");
		}
		const info = readImageInfo(upload.data);
		if (info === null) this._fileError(index, "无法识别，请上传有效的图片文件");
		if (!allowed.has(info.ext)) this._fileError(index, "图片类型与后端设置不符");
		if (limit > 0 && (info.width > limit || info.height > limit)) {
			this._fileError(
				index,
				"宽和高不能超过 " + limit + "px（当前 " + info.width + "x" + info.height +
				"），请检查前端 outputSizes 是否与后端 upMaxWH 一致"
			);
		}
		if (proportions.length) {
			let tolerance = fixedTolerance;
			if (tolerance === null) {
				// auto 分三档：
				// 1. 至少 0.5px，容纳整数像素四舍五入；
				// 2. 输出大于等于 50px 时放宽到 1px，容纳宽高分别取整造成的 1px 差异；
				// 3. 大图保留 1% 容差
				tolerance = Math.max(0.5, info.height * 0.01);
				if (Math.max(info.width, info.height) >= 50) tolerance = Math.max(1, tolerance);
			}
			// 多个比例时，任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
			let matched = false;
			for (const proportion of proportions) {
				if (Math.abs(info.width - info.height * proportion) <= tolerance + 1e-9) {
					matched = true;
					break;
				}
			}
			if (!matched) this._fileError(index, "与后端绑定的比例不一致");
		}
		return info;
	}

	/** 原样保存上传文件，不做任何图像处理 */
	_saveFile(upload, info, written) {
		const name = "shearphoto_" + crypto.randomBytes(16).toString("hex") + "_" +
			crypto.randomInt(100, 1000) + "_" + (upload.index + 1) + "." + info.ext;
		const target = path.join(this.saveDir, name);
		// 先登记目标路径：写入失败时也能把可能生成的半截文件清掉
		written.push(target);
		try {
			fs.writeFileSync(target, upload.data);
		} catch {
			this._fileError(upload.index, "保存失败，请检查目录权限");
		}
		return {
			ImgUrl: this.urlBase + name,
			ImgName: name,
			ImgWidth: info.width,
			ImgHeight: info.height
		};
	}

	_prepareDir() {
		// 路径被文件占用时直接提示，避免创建目录报一个含糊的错误
		if (fs.existsSync(this.saveDir) && !fs.statSync(this.saveDir).isDirectory()) {
			throw new ShearPhotoError("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		// 递归创建，支持 uploads/2026/12 这类多级目录
		if (!fs.existsSync(this.saveDir)) {
			try {
				fs.mkdirSync(this.saveDir, { recursive: true, mode: 0o755 });
			} catch {}
		}
		if (!fs.existsSync(this.saveDir)) {
			throw new ShearPhotoError("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		try {
			fs.accessSync(this.saveDir, fs.constants.W_OK);
		} catch {
			throw new ShearPhotoError("截图目录不可写，请检查 saveDir 配置和目录权限");
		}
	}

	/** 读取允许的图片类型，仅以配置的 imageTypes 为准 */
	_allowedImageTypes() {
		const value = this.config.imageTypes ?? [];
		const items = Array.isArray(value) ? value : [];
		const allowed = new Set();
		for (const item of items) {
			let name = String(item).trim().toLowerCase().replace(/^\.+/, "");
			if (name === "jpeg" || name === "jpe" || name === "jfif") name = "jpg";
			if (SUPPORTED_TYPES.has(name)) allowed.add(name);
		}
		return allowed;
	}

}

function corsHeaders(service) {
	if (!service.cors) return {};
	const headers = {
		"Access-Control-Allow-Origin": service.cors,
		"Access-Control-Allow-Methods": "POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		// 缓存预检结果，减少跨域请求的 OPTIONS 次数
		"Access-Control-Max-Age": "86400"
	};
	if (service.cors !== "*") headers.Vary = "Origin";
	return headers;
}

/** 所有错误也使用 HTTP 200 + erro 字段，前端只需判断 erro 是否存在 */
function sendJson(res, service, payload, status) {
	const body = Buffer.from(JSON.stringify(payload), "utf8");
	res.writeHead(status || 200, Object.assign({
		"Content-Type": "application/json; charset=utf-8",
		"Content-Length": body.length
	}, corsHeaders(service)));
	res.end(body);
}

function sendNoContent(res, service) {
	res.writeHead(204, corsHeaders(service));
	res.end();
}

function contentLength(req) {
	const value = Number(req.headers["content-length"]);
	return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
}

/** 读取请求体；超过 limit 字节时丢弃剩余数据再报错（limit <= 0 表示不限制） */
async function readBody(req, limit) {
	let oversized = limit > 0 && contentLength(req) > limit;
	const chunks = [];
	let size = 0;
	try {
		for await (const chunk of req) {
			size += chunk.length;
			if (!oversized && limit > 0 && size > limit) oversized = true;
			if (!oversized) chunks.push(chunk);
		}
	} catch {
		// 请求体中途断开：按 PHP 的行为当作数据被截断
		throw new ShearPhotoError(POST_MAX_MESSAGE);
	}
	if (oversized) throw new ShearPhotoError(POST_MAX_MESSAGE);
	return Buffer.concat(chunks);
}

/** 解析请求体，返回 { uploads, hasFields } */
function parseUploads(req, body) {
	const contentType = req.headers["content-type"] || "";
	const boundary = parseBoundary(contentType);
	if (boundary) {
		const parsed = parseMultipart(body, boundary);
		return { uploads: collectUploads(parsed.parts), hasFields: parsed.hasFields };
	}
	if (/application\/x-www-form-urlencoded/i.test(contentType)) {
		return { uploads: [], hasFields: new URLSearchParams(body.toString("utf8")).size > 0 };
	}
	return { uploads: [], hasFields: false };
}

async function handleRequest(req, res, service) {
	req.on("error", function () {});
	res.on("error", function () {});
	res.on("finish", function () {
		console.log("[node] " + req.method + " " + req.url + " " + res.statusCode);
	});
	try {
		// 跨域配置：cors 留空表示同源部署，不输出任何 CORS 头
		if (req.method === "OPTIONS" && service.cors) {
			sendNoContent(res, service);
			return;
		}
		const pathname = (req.url || "").split("?")[0];
		if (pathname !== API_PATH) {
			sendJson(res, service, { erro: "接口不存在：" + pathname }, 404);
			return;
		}
		const body = await readBody(req, service.postMaxBytes);
		const parsed = parseUploads(req, body);
		// 与 PHP 的 checkPostSize 一致：请求体带长度却解析不出任何字段，按数据被截断处理
		if (!parsed.hasFields && contentLength(req) > 0) throw new ShearPhotoError(POST_MAX_MESSAGE);
		const result = service.handle(parsed.uploads);
		// ================= 成功：业务逻辑写在这里 =================
		sendJson(res, service, result);
	} catch (error) {
		if (error instanceof ShearPhotoError) {
			sendJson(res, service, { erro: error.message });
		} else {
			console.error(error);
			sendJson(res, service, { erro: "服务器处理失败，请查看后端日志" });
		}
	}
}

function main() {
	const service = new ShearPhoto(CONFIG);
	const hasPortArg = process.argv[2] !== undefined;
	const port = phpInt(hasPortArg ? process.argv[2] : CONFIG.port ?? 8080);
	if (port < 1 || port > 65535) {
		console.log("[node] 端口无效：" + (hasPortArg ? process.argv[2] : CONFIG.port));
		process.exit(1);
	}
	const host = String(CONFIG.host ?? "127.0.0.1").trim() || "127.0.0.1";
	const server = http.createServer(function (req, res) {
		handleRequest(req, res, service).catch(function (error) {
			console.error("[node] 响应失败：" + error.message);
		});
	});
	server.on("error", function (error) {
		console.error("[node] 启动失败：" + error.message);
		process.exit(1);
	});
	server.listen(port, host, function () {
		console.log("[node] 接口服务已启动：http://127.0.0.1:" + port + API_PATH);
	});
}

/* ============================================================================
 * 接口说明
 * ----------------------------------------------------------------------------
 * 接收（POST multipart/form-data）
 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
 *   其余字段                     业务参数，由 extraParams 或 SendServer(postData) 提交
 *
 * 成功：HTTP 200，返回数组，顺序与上传一致
 *   [{"ImgUrl":"uploads/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
 *   ImgUrl 为相对路径，前端以 relativeUrl 为基准解析
 *
 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
 *   handle() 会直接输出错误并结束请求，校验不通过不会写入任何文件
 *
 * 业务扩展：写在 handleRequest 的成功分支里，可读取 result 和提交字段，
 * 最后由 sendJson() 输出；不要在此之前 console.log 破坏 JSON。
 * ========================================================================== */

// 直接运行时才启动服务，被其他模块引入时只导出逻辑
function isDirectRun() {
	try {
		return fs.realpathSync(process.argv[1] || "") === fs.realpathSync(fileURLToPath(import.meta.url));
	} catch {
		return false;
	}
}

if (isDirectRun()) main();

export { ShearPhoto, ShearPhotoError, readImageInfo, parseMultipart, collectUploads, CONFIG };
