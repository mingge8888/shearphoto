#!/usr/bin/env node
/*!
 * ========================================================================
 *  shearphoto 3.0 正式版 - Node.js 截图接口（单文件版）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（Node.js 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 shearphoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 *  文件从上到下只有三块：
 *    1. shearphotoerror：业务异常，抛出后前端收到 {"erro": "..."} 文案
 *    2. class shearphoto：HTTP、校验、保存 + 类底部的 beforeSave / afterSave
 *    3. 文件最后两行入口：new shearphoto(shearConfig) 再调用 handle()
 *
 *  配置在同目录 shearphoto.config.mjs（只放参数）；接口字段与返回格式见类底部“业务逻辑区”。
 *  只依赖 Node.js 内置模块，不需要 npm install。
 */

import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

import { CONFIG as shearConfig } from "./shearphoto.config.mjs";

/*类型判断工具*/
function isBoolean(value) {
	return typeof value === "boolean";
}
function isNumber(value) {
	return typeof value === "number";
}
function isString(value) {
	return typeof value === "string";
}
const isArray = Array.isArray;

// 接口路径：与其它后端保持一致
const API_PATH = "/api/shearphoto";

/** 路由表：`请求方法 + 接口地址` -> 类里的处理方法；没登记的组合统一按接口不存在回应 */
const ROUTES = new Map([
	["GET " + API_PATH, "_probe"],
	["POST " + API_PATH, "_upload"]
]);

/** 允许通过校验的图片类型 */
const SUPPORTED_TYPES = new Set(["jpg", "png", "gif", "webp"]);

/** 本服务解析 multipart 时只会上报错误码 3（请求体被截断） */
const UPLOAD_ERRORS = { 3: "文件只有部分被上传" };

/** 请求体超限或中途断开时的提示 */
const POST_MAX_MESSAGE = "上传数据超过 postMaxSize 限制，请调整 shearphoto.config.mjs";

/** multipart 段里请求头和正文的两种分界 */
const HEADER_SPLIT_CRLF = Buffer.from("\r\n\r\n");
const HEADER_SPLIT_LF = Buffer.from("\n\n");

/** upImg1、upImg2……upImgN 编号字段 */
const NUMBERED_FIELD = /^upImg([1-9][0-9]*)$/;

/** JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC） */
const JPEG_SOF_MARKERS = new Set([
	0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
	0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
]);

/** 其它图片格式识别：HEIF / AVIF 品牌标识 */
const HEIF_BRANDS = new Set(["avif", "avis", "heic", "heix", "hevc", "hevx", "mif1", "msf1"]);

/** Content-Disposition 参数正则缓存：name / filename 这类固定 key 只编译一次 */
const HEADER_PARAM_PATTERNS = new Map();
function headerParamPatterns(key) {
	let patterns = HEADER_PARAM_PATTERNS.get(key);
	if (!patterns) {
		patterns = {
			plain: new RegExp("(?:^|;)\\s*" + key + "\\s*=\\s*(?:\"([^\"]*)\"|([^;]*))", "i"),
			extended: new RegExp("(?:^|;)\\s*" + key + "\\*\\s*=\\s*([^;]*)", "i")
		};
		HEADER_PARAM_PATTERNS.set(key, patterns);
	}
	return patterns;
}

/** 业务错误：统一返回 HTTP 200 + {"erro": "..."} */
class shearphotoerror extends Error {}


let shearphoto = class shearphoto {

	/**
	 * @param {object} config shearphoto.config.mjs 里的 CONFIG
	 */
	constructor(config) {
		this.config = config;
		this._initialized = false;
	}

	/**
	 * 启动时把配置一次性解析完并缓存，请求过程中不再重复读配置、重复换算
	 * @throws {shearphotoerror} saveDir / saveUrl 未配置或 imageTypes 非法时
	 */
	_init() {
		this.host = this._configText("host");
		this.saveDir = this._requiredText("saveDir", "请先在 shearphoto.config.mjs 中配置 saveDir");
		this.urlBase = this._requiredText("saveUrl", "请先在 shearphoto.config.mjs 中配置 saveUrl");
		this.cors = this._configText("cors");
		this.corsHeaders = this._buildCorsHeaders();
		this.maxSizeMb = Math.max(0, this._toInt(this._config("uploadMaxSize")));
		this.maxSizeBytes = this.maxSizeMb * 1024 * 1024;
		this.postMaxBytes = Math.max(0, this._toInt(this._config("postMaxSize"))) * 1024 * 1024;
		this.rule = this._uploadRule();
		this.proportions = this._proportions();
		this.allowed = this._allowedImageTypes();
		this.fixedTolerance = this._fixedTolerance();
		this._initialized = true;
	}

	/** 惰性初始化：HTTP 启动或直接调用 validate / save 时都能拿到配置 */
	_ensureInit() {
		if (!this._initialized) this._init();
	}

	/**
	 * 入口：建 HTTP 服务并开始监听
	 */
	handle() {
		let port;
		try {
			this._ensureInit();
			const rawPort = process.argv[2] !== undefined ? process.argv[2] : this._config("port");
			port = this._toInt(rawPort);
			if (port < 1 || port > 65535) {
				console.log("[node] 端口无效：" + rawPort);
				process.exit(1);
			}
		} catch (error) {
			console.error("[node] 启动失败：" + (error && error.message ? error.message : error));
			process.exit(1);
		}

		const service = this;
		const server = http.createServer(function (req, res) {
			service._handleRequest(req, res).catch(function (error) {
				console.error("[node] 响应失败：" + error.message);
			});
		});
		server.on("error", function (error) {
			console.error("[node] 启动失败：" + error.message);
			process.exit(1);
		});
		server.listen(port, this.host, function () {
			console.log("[node] 接口服务已启动：http://" + service.host + ":" + port + API_PATH);
			console.log("[node] 业务逻辑写在这里：shearphoto_common/server/node/shearphoto.mjs 类底部的 beforeSave / afterSave");
		});
	}


	/* ── 以下为校验与保存实现，业务开发一般不用改 ─────────────────────── */

	/**
	 * 单次请求的处理流程：OPTIONS 预检 -> 路由匹配 -> 交给对应处理方法
	 */
	async _handleRequest(req, res) {
		this._ensureInit();
		const reply = this._createResponder(res);
		req.on("error", function () {});
		res.on("error", function () {});
		res.on("finish", function () {
			console.log("[node] " + req.method + " " + req.url + " " + res.statusCode);
		});
		try {
			// OPTIONS 预检：配置了 cors 才返回 204
			if (req.method === "OPTIONS" && this.cors) {
				reply.noContent();
				return;
			}
			// 路由分发：地址与方法都查表，不在代码里逐个 if 判断
			const pathname = (req.url || "").split("?")[0];
			const action = ROUTES.get(req.method + " " + pathname);
			if (!action) {
				reply.json({ erro: "接口不存在：" + pathname }, 404);
				return;
			}
			await this[action]({ req: req, reply: reply });
		} catch (error) {
			if (error instanceof shearphotoerror) {
				reply.json({ erro: error.message });
			} else {
				console.error(error);
				reply.json({ erro: "服务器处理失败，请查看后端日志" });
			}
		}
	}

	/** 环境探测：GET 直接返回后端名称，不读请求体、不写文件 */
	_probe({ reply }) {
		reply.json({ backend: "node", name: "Node.js" });
	}

	/**
	 * 上传接口：传输 -> 校验 -> 业务前置 -> 落盘 -> 业务后置 -> 响应
	 */
	async _upload({ req, reply }) {
		const body = await this._readBody(req);
		const parsed = this._parseUploads(req, body);
		// 请求体非空却解析不出任何表单字段，按 postMaxSize 截断处理
		if (!parsed.hasFields && body.length) throw new shearphotoerror(POST_MAX_MESSAGE);

		// 1) 校验：任意一张不合格整批拒绝，此时磁盘上还没有本次的文件
		const checked = this.validate(parsed.uploads);

		// 2) 业务前置：返回 false 或抛错即整批拒绝，磁盘上不会留下文件
		const accepted = await this.beforeSave({
			fields: parsed.fields,
			files: this.describe(checked)
		});
		if (accepted === false) throw new shearphotoerror("业务校验未通过");

		// 3) 落盘：全部校验通过后才写文件，中途失败会回滚本批
		const result = this.save(checked);

		// 4) 业务后置：这里出错只记日志，不影响已经成功的上传
		try {
			await this.afterSave({ fields: parsed.fields, result: result });
		} catch (error) {
			console.error("[node] afterSave 失败：" + (error && error.message ? error.message : error));
		}

		reply.json(result);
	}

	/** 绑定到一个响应对象上的输出器：直接复用启动时缓存的 CORS 头 */
	_createResponder(res) {
		const base = this.corsHeaders;
		const send = function (status, headers, body) {
			res.writeHead(status, Object.assign(headers, base));
			res.end(body);
		};
		return {
			/** 统一 JSON 输出；所有错误也走这里，前端只判断 erro 是否存在 */
			json(payload, status) {
				const body = Buffer.from(JSON.stringify(payload), "utf8");
				send(status || 200, { "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length }, body);
			},
			/** CORS 预检 */
			noContent() {
				send(204, {}, undefined);
			}
		};
	}

	/** 启动时按配置生成 CORS 头并缓存；留空表示同源部署，不输出任何头 */
	_buildCorsHeaders() {
		if (!this.cors) return {};
		const headers = {
			"Access-Control-Allow-Origin": this.cors,
			"Access-Control-Allow-Methods": "POST, OPTIONS",
			"Access-Control-Allow-Headers": "Content-Type",
			// 缓存预检结果，减少跨域请求的 OPTIONS 次数
			"Access-Control-Max-Age": "86400"
		};
		if (this.cors !== "*") headers.Vary = "Origin";
		return headers;
	}

	/** Content-Length；没有或非法时返回 0 */
	_contentLength(req) {
		const value = Number(req.headers["content-length"]);
		return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
	}

	/** 读取完整请求体；超过上限时丢弃剩余数据再报错（0 表示不限制） */
	async _readBody(req) {
		const limit = this.postMaxBytes;
		let oversized = limit > 0 && this._contentLength(req) > limit;
		const chunks = [];
		let size = 0;
		try {
			for await (const chunk of req) {
				size += chunk.length;
				if (!oversized && limit > 0 && size > limit) oversized = true;
				if (!oversized) chunks.push(chunk);
			}
		} catch {
			// 请求体中途断开：按其它后端的行为当作数据被截断
			throw new shearphotoerror(POST_MAX_MESSAGE);
		}
		if (oversized) throw new shearphotoerror(POST_MAX_MESSAGE);
		return Buffer.concat(chunks);
	}

	/** 按 Content-Type 解析上传 */
	_parseUploads(req, body) {
		const contentType = req.headers["content-type"] || "";
		const boundary = this._parseBoundary(contentType);
		if (boundary) {
			const parsed = this._parseMultipart(body, boundary);
			return { uploads: this._collectUploads(parsed.files), fields: parsed.fields, hasFields: parsed.hasFields };
		}
		if (/application\/x-www-form-urlencoded/i.test(contentType)) {
			const params = new URLSearchParams(body.toString("utf8"));
			const fields = {};
			for (const [name, value] of params) fields[name] = value;
			return { uploads: [], fields: fields, hasFields: params.size > 0 };
		}
		return { uploads: [], fields: {}, hasFields: false };
	}

	/**
	 * 第一轮只校验，不写文件。
	 * @param {Array<{ index: number, data: Buffer, error: number }>} uploads
	 * @returns {Array<{ upload: object, info: { width: number, height: number, ext: string } }>}
	 * @throws {shearphotoerror} 任意一张不合格
	 */
	validate(uploads) {
		this._ensureInit();
		if (!uploads.length) throw new shearphotoerror("没有接收到上传文件，请至少上传 1 张图片");
		const total = uploads.length;
		const maxCount = this.rule.maxCount;
		if (maxCount > 0 && total > maxCount) {
			throw new shearphotoerror("最多只能上传 " + maxCount + " 张图片，本次上传了 " + total + " 张");
		}
		const checked = [];
		for (const upload of uploads) {
			checked.push({ upload: upload, info: this._validateFile(upload, this._limitFor(upload.index)) });
		}
		return checked;
	}

	/** 第 index 张图的宽高上限：数字写法统一，数组写法按序号取，缺项直接报错 */
	_limitFor(index) {
		if (this.rule.uniform) return this.rule.limit;
		if (index < 0 || index >= this.rule.limits.length) {
			throw this._fileError(index, "没有配置宽高限制");
		}
		return this.rule.limits[index];
	}

	/**
	 * 给业务层看的摘要：不含图片字节，可安全打日志或入库。
	 * @param {Array<{ upload: object, info: object }>} checked
	 * @returns {Array<{ index: number, size: number, ext: string, width: number, height: number }>}
	 */
	describe(checked) {
		return checked.map(function (item) {
			return {
				index: item.upload.index,
				size: item.upload.data.length,
				ext: item.info.ext,
				width: item.info.width,
				height: item.info.height
			};
		});
	}

	/**
	 * 全部校验通过后再落盘；任意一张写失败会清掉本批已写文件。
	 * @param {Array<{ upload: object, info: object }>} checked
	 * @returns {Array<object>}
	 */
	save(checked) {
		this._ensureInit();
		this._prepareDir();
		const result = [];
		const written = [];
		try {
			for (const item of checked) {
				result.push(this._saveFile(item.upload, item.info, written));
			}
		} catch (error) {
			// 任何一张写盘失败都清理本批已写文件，避免留下半批结果
			for (const target of written) {
				try {
					fs.rmSync(target, { force: true });
				} catch {
					console.error("[node] 回滚失败，需手工删除：" + target);
				}
			}
			throw error;
		}
		return result;
	}

	/** 构造一条带"第几张图片"前缀的业务错误 */
	_fileError(index, message) {
		return new shearphotoerror("第" + (index + 1) + "张图片：" + message);
	}

	/**
	 * 校验单张图片：上传状态 -> 大小 -> 真实格式 -> 允许类型 -> 宽高 -> 比例。
	 * @throws {shearphotoerror}
	 */
	_validateFile(upload, limit) {
		const index = upload.index;
		if (upload.error) throw this._fileError(index, UPLOAD_ERRORS[upload.error] || "上传失败");
		const size = upload.data.length;
		if (size <= 0) throw this._fileError(index, "文件大小为 0，请重新选择图片");
		if (this.maxSizeBytes > 0 && size > this.maxSizeBytes) {
			throw this._fileError(index, "单张大小不能超过 " + this.maxSizeMb + "MB");
		}
		const info = this._readImageInfo(upload.data);
		if (info === null) throw this._fileError(index, "无法识别，请上传有效的图片文件");
		if (!this.allowed.has(info.ext)) throw this._fileError(index, "图片类型与后端设置不符");
		if (limit > 0 && (info.width > limit || info.height > limit)) {
			throw this._fileError(
				index,
				"宽和高不能超过 " + limit + "px（当前 " + info.width + "x" + info.height +
				"），请检查前端 outputSizes 是否与后端 upMaxWH 一致"
			);
		}
		if (this.proportions.length) {
			let tolerance = this.fixedTolerance;
			if (tolerance === null) {
				// auto 容差：至少 0.5px；宽或高达到 50px 时至少 1px；大图按高度 1% 放宽
				tolerance = Math.max(0.5, info.height * 0.01);
				if (info.width >= 50 || info.height >= 50) tolerance = Math.max(1, tolerance);
			}
			// 多个比例任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
			let matched = false;
			for (const proportion of this.proportions) {
				if (Math.abs(info.width - info.height * proportion) <= tolerance + 1e-9) {
					matched = true;
					break;
				}
			}
			if (!matched) throw this._fileError(index, "与后端绑定的比例不一致");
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
		} catch (error) {
			// 错误文案保持与其它语言版本一致，系统错误码只进日志
			console.error("[node] 写入失败：" + target + " " + (error && error.code ? error.code : error));
			throw this._fileError(upload.index, "保存失败，请检查目录权限");
		}
		return {
			ImgUrl: this.urlBase + name,
			ImgName: name,
			ImgWidth: info.width,
			ImgHeight: info.height
		};
	}

	/** 目录不存在就递归创建；被文件占用、不可创建或不可写时给出明确原因 */
	_prepareDir() {
		const dir = this.saveDir;
		let mkdirError = null;
		if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) {
			throw new shearphotoerror("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		if (!fs.existsSync(dir)) {
			try {
				fs.mkdirSync(dir, { recursive: true, mode: 0o755 });
			} catch (error) {
				mkdirError = error;
			}
		}
		if (!fs.existsSync(dir)) {
			if (mkdirError) console.error("[node] 创建目录失败：" + dir + " " + (mkdirError.code || mkdirError));
			throw new shearphotoerror("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		try {
			fs.accessSync(dir, fs.constants.W_OK);
		} catch {
			throw new shearphotoerror("截图目录不可写，请检查 saveDir 配置和目录权限");
		}
	}

	/* ── multipart 解析：把请求体切成"文件段"和"普通字段" ─────────────── */

	/** 从 Content-Type 里取出 multipart 边界；不是 multipart 返回空字符串 */
	_parseBoundary(contentType) {
		if (!contentType || !/multipart\/form-data/i.test(contentType)) return "";
		const matched = /boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
		if (!matched) return "";
		return matched[1] !== undefined ? matched[1] : matched[2];
	}

	/** 找到一段里请求头和正文的分界位置；没有分界返回 null */
	_splitHeaders(chunk) {
		let index = chunk.indexOf(HEADER_SPLIT_CRLF);
		let length = 4;
		if (index === -1) {
			index = chunk.indexOf(HEADER_SPLIT_LF);
			length = 2;
			if (index === -1) return null;
		}
		return { headerEnd: index, bodyStart: index + length };
	}

	/** 解析一段请求头；字段名统一小写 */
	_parseHeaders(buffer) {
		const headers = {};
		for (const line of buffer.toString("utf8").split(/\r?\n/)) {
			const index = line.indexOf(":");
			if (index > 0) headers[line.slice(0, index).trim().toLowerCase()] = line.slice(index + 1).trim();
		}
		return headers;
	}

	/** 读取 Content-Disposition 里的参数；不存在返回 null */
	_headerParam(value, key) {
		if (!value) return null;
		const patterns = headerParamPatterns(key);
		const plain = patterns.plain.exec(value);
		if (plain) return (plain[1] !== undefined ? plain[1] : plain[2]).trim();
		// RFC 2231 写法：filename*=UTF-8''%E4%B8%AD.jpg
		const extended = patterns.extended.exec(value);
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

	/**
	 * 解析 multipart/form-data 请求体。
	 * files 为带 filename 的段，顺序与提交顺序一致，error 为 3 表示该段没传完；
	 * fields 为普通文本字段（同名以最后一个为准，与 PHP $_POST 一致）；
	 * hasFields 表示请求体里是否存在任何 form 段，用于判断请求体是否被截断。
	 */
	_parseMultipart(body, boundary) {
		const delimiter = Buffer.from("--" + boundary, "latin1");
		const files = [];
		const fields = {};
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
			const split = this._splitHeaders(chunk);
			if (split) {
				const headers = this._parseHeaders(chunk.subarray(0, split.headerEnd));
				const disposition = headers["content-disposition"];
				if (disposition !== undefined) {
					hasFields = true;
					const name = this._headerParam(disposition, "name") || "";
					const filename = this._headerParam(disposition, "filename");
					if (filename !== null) {
						files.push({
							name: name,
							filename: filename,
							data: chunk.subarray(split.bodyStart),
							error: truncated ? 3 : 0
						});
					} else {
						// 普通字段保留下来交给业务使用
						fields[name] = chunk.subarray(split.bodyStart).toString("utf8");
					}
				}
			}
			if (truncated) break;
			cursor = next;
		}
		return { files: files, fields: fields, hasFields: hasFields };
	}

	/**
	 * 把文件段整理成待校验的上传项。
	 * 兼容 upImg、upImg[]、upImg1~N 三种字段名，保留原始序号用于匹配 upMaxWH 对应项；
	 * filename 为空的槽位（没选文件）直接跳过，方便前端固定传固定数量的字段。
	 */
	_collectUploads(files) {
		let entries = [];
		const direct = files.filter(function (file) {
			return file.name === "upImg" || file.name === "upImg[]";
		});
		if (direct.length) {
			entries = direct.map(function (file, index) {
				return { index: index, filename: file.filename, data: file.data, error: file.error };
			});
		} else {
			const numbered = new Map();
			for (const file of files) {
				const matched = NUMBERED_FIELD.exec(file.name);
				if (matched) {
					const index = Number(matched[1]) - 1;
					numbered.set(index, { index: index, filename: file.filename, data: file.data, error: file.error });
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
			// 空 filename 的槽位（没选文件）直接跳过
			if (entry.filename === "") continue;
			uploads.push({ index: entry.index, data: entry.data, error: entry.error });
		}
		return uploads;
	}

	/* ── 图片头识别：只认文件内容，不看扩展名和提交时声明的 MIME ───────── */

	/** 按文件内容识别真实格式和宽高；无法识别返回 null */
	_readImageInfo(data) {
		let size = null;
		let ext = "";
		if (data.toString("latin1", 0, 8) === "\x89PNG\r\n\x1a\n") {
			size = this._pngSize(data);
			ext = "png";
		} else if (data.toString("latin1", 0, 6) === "GIF87a" || data.toString("latin1", 0, 6) === "GIF89a") {
			size = this._gifSize(data);
			ext = "gif";
		} else if (data[0] === 0xff && data[1] === 0xd8) {
			size = this._jpegSize(data);
			ext = "jpg";
		} else if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") {
			size = this._webpSize(data);
			ext = "webp";
		} else if (this._isOtherImage(data)) {
			// 是图片但类型不在允许列表，ext 留空，后续按"图片类型与后端设置不符"拒绝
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

	_pngSize(data) {
		if (data.length < 24) return null;
		if (data.readUInt32BE(8) !== 13 || data.toString("latin1", 12, 16) !== "IHDR") return null;
		return [data.readUInt32BE(16), data.readUInt32BE(20)];
	}

	_gifSize(data) {
		if (data.length < 10) return null;
		return [data.readUInt16LE(6), data.readUInt16LE(8)];
	}

	_jpegSize(data) {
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

	_webpSize(data) {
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
	 * 识别不在允许列表里的常见图片格式（BMP / ICO / TIFF / PSD / SWF / XBM / JPEG2000 / HEIC/AVIF）。
	 * 只判断"是图片"，宽高不解析，后续类型校验会返回"图片类型与后端设置不符"。
	 */
	_isOtherImage(data) {
		if (data.toString("latin1", 0, 2) === "BM") return true;
		const head = data.toString("latin1", 0, 4);
		if (head === "\x00\x00\x01\x00" || head === "II*\x00" || head === "MM\x00*" || head === "8BPS") return true;
		const head3 = data.toString("latin1", 0, 3);
		if (head3 === "FWS" || head3 === "CWS") return true;
		if (data.toString("latin1", 0, 7) === "#define") return true;
		if (data.toString("latin1", 4, 8) === "jP  ") return true;
		if (data.toString("latin1", 4, 8) === "ftyp" && HEIF_BRANDS.has(data.toString("latin1", 8, 12))) return true;
		return false;
	}

	/* ── 配置解析：把 shearphoto.config.mjs 变成运行时直接复用的值 ───────────── */

	/** 读取配置项：默认参数只写在 shearphoto.config.mjs，代码不兜底，缺项直接报错 */
	_config(key) {
		if (!Object.prototype.hasOwnProperty.call(this.config, key)) {
			throw new shearphotoerror("请先在 shearphoto.config.mjs 中配置 " + key);
		}
		return this.config[key];
	}

	/** 读取字符串配置项并去掉首尾空白 */
	_configText(key) {
		const value = this._config(key);
		return value === null || value === undefined ? "" : String(value).trim();
	}

	/** 读取必填文本配置；为空时抛出指定提示 */
	_requiredText(key, message) {
		const value = this._configText(key);
		if (!value) throw new shearphotoerror(message);
		return value;
	}

	/** 对应 PHP 的 is_numeric：数字或纯数字字符串 */
	_isNumeric(value) {
		if (isBoolean(value)) return false;
		if (isNumber(value)) return Number.isFinite(value);
		if (!isString(value)) return false;
		const text = value.trim();
		if (text === "") return false;
		return Number.isFinite(Number(text));
	}

	/** 对应 PHP 的 (int) 转换：数字字符串截断取整，非法值返回 0 */
	_toInt(value) {
		if (isBoolean(value)) return value ? 1 : 0;
		const text = value === null || value === undefined ? "" : String(value).trim();
		const number = isNumber(value) ? value : Number(text);
		return Number.isFinite(number) ? Math.trunc(number) : 0;
	}

	/** 解析单个比例：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 null */
	_parseProportion(value) {
		if (!isString(value) && !isNumber(value)) return null;
		const text = String(value).trim();
		const slash = text.indexOf("/");
		let number;
		if (slash !== -1) {
			const left = text.slice(0, slash).trim();
			const right = text.slice(slash + 1).trim();
			if (!this._isNumeric(left) || !this._isNumeric(right)) return null;
			const leftNumber = Number(left);
			const rightNumber = Number(right);
			if (leftNumber <= 0 || rightNumber <= 0) return null;
			number = leftNumber / rightNumber;
		} else if (this._isNumeric(text)) {
			number = Number(text);
		} else {
			return null;
		}
		return Number.isFinite(number) && number > 0 ? number : null;
	}

	/**
	 * 上传规则：
	 * - upMaxWH 为数组：第 N 项限制第 N 张，数组长度即最多张数（upMaxCount 忽略）
	 * - upMaxWH 为数字：所有图片统一上限，最多张数由 upMaxCount 控制（0 不限制）
	 */
	_uploadRule() {
		const value = this._config("upMaxWH");
		if (isArray(value)) {
			const limits = value.map((item) => Math.max(0, this._toInt(item)));
			return { uniform: false, limit: 0, limits: limits, maxCount: limits.length };
		}
		return {
			uniform: true,
			limit: Math.max(0, this._toInt(value)),
			limits: [],
			maxCount: Math.max(0, this._toInt(this._config("upMaxCount")))
		};
	}

	/** 比例列表：支持单值或数组；非法项跳过并去重；空列表表示不校验比例 */
	_proportions() {
		const value = this._config("proportional");
		const items = isArray(value) ? value : [value];
		const list = [];
		for (const item of items) {
			const number = this._parseProportion(item);
			if (number !== null && !list.includes(number)) list.push(number);
		}
		return list;
	}

	/** 比例容差：数字表示固定像素容差；"auto" 或非法值返回 null，走自动规则 */
	_fixedTolerance() {
		const raw = this._config("proportionalTolerance");
		const value = raw === null || raw === undefined ? "" : String(raw).trim();
		if (value === "auto") return null;
		if (this._isNumeric(value)) {
			const number = Number(value);
			if (Number.isFinite(number) && number >= 0) return number;
		}
		return null;
	}

	/** 读取允许的图片类型，仅以 imageTypes 数组为准；jpeg / jpe / jfif 统一成 jpg */
	_allowedImageTypes() {
		const value = this._config("imageTypes");
		if (!isArray(value)) {
			throw new shearphotoerror("shearphoto.config.mjs 的 imageTypes 必须是数组");
		}
		const allowed = new Set();
		for (const item of value) {
			let name = String(item).trim().toLowerCase().replace(/^\.+/, "");
			if (name === "jpeg" || name === "jpe" || name === "jfif") name = "jpg";
			if (SUPPORTED_TYPES.has(name)) allowed.add(name);
		}
		return allowed;
	}

	/* ══════════════════════════════════════════════════════════════════
	 *   业 务 逻 辑 区：只需要改下面两个方法
	 *
	 *   接口（POST multipart/form-data）
	 *     文件字段：upImg / upImg[] / upImg1~N，按顺序对应 upMaxWH 每一项
	 *     业务参数：fields，即表单普通字段（前端 extraParams 或 SendServer(postData) 提交）
	 *
	 *   成功：HTTP 200，返回数组，顺序与上传一致
	 *     [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg",
	 *       "ImgWidth":250,"ImgHeight":250}, ...]
	 *     ImgUrl = saveUrl + 文件名，前端原样使用
	 *
	 *   失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *     校验不通过不会写入任何文件
	 * ══════════════════════════════════════════════════════════════════ */

	/**
	 * 存图之前调用：返回 false 或抛出 shearphotoerror 都会整批拒绝，磁盘上不会产生文件。
	 * @param {{ fields: object, files: Array<{index:number, size:number, ext:string, width:number, height:number}> }} params
	 * @returns {Promise<boolean|undefined>|boolean|undefined} true / undefined 继续；false 整批拒绝
	 */
	async beforeSave({ fields, files }) {
		/* 在这里写你的校验：登录、配额、内容审核、去重等 */

		// 例：未登录直接拒绝，前端看到自定义文案
		// if (!fields.userid) {
		//     throw new shearphotoerror("请先登录");
		// }
		//
		// 例：配额不够返回 false
		// if (user.remaining < files.length) {
		//     return false;
		// }

		return true;
	}

	/**
	 * 全部存好之后调用：入库、记账、发通知等后置处理。
	 * 这里抛错只记日志，图片已经存好、前端照常收到结果；需要失败时撤销上传请放到 beforeSave。
	 * @param {{ fields: object, result: Array<{ImgUrl:string, ImgName:string, ImgWidth:number, ImgHeight:number}> }} params
	 * @returns {Promise<void>|void}
	 */
	async afterSave({ fields, result }) {
		/* 在这里写你的后置处理：入库、记账、发消息等 */

		// 例：把保存结果写进数据库
		// await saveAvatarToDatabase(Number(fields.userid), result);
	}
};

shearphoto = new shearphoto(shearConfig);
shearphoto.handle();
