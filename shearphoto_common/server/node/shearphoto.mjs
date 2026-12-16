#!/usr/bin/env node
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - Node.js 截图接口（单文件版）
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
 *  ╔══════════════════════════════════════════════════════════════════╗
 *  ║  业务逻辑写在 class ShearPhoto 最底部的两个方法：                  ║
 *  ║      beforeSave({ fields, files })    存图之前，可以整批拒绝       ║
 *  ║      afterSave({ fields, result })    存好之后，入库、记账、发通知 ║
 *  ║  一路滚到类底部的「业 务 逻 辑 区」，就是你要改的地方。            ║
 *  ╚══════════════════════════════════════════════════════════════════╝
 *
 *  这个文件从上到下就三块：
 *      1. 异常类（1 行，不用管）
 *      2. class ShearPhoto —— 校验、存图、HTTP 的机器 + 你的业务方法
 *      3. 最底下两行入口 —— new ShearPhoto(shearConfig) 再 handle()，下面没有任何代码
 *
 *  配置仍然在同目录 shearphoto.config.mjs，只放参数，不放业务。
 *  只依赖 Node.js 内置模块，不需要 npm install。
 */

import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

import { CONFIG as shearConfig } from "./shearphoto.config.mjs";

// 接口路径：与 Java 版保持一致
const API_PATH = "/api/shearphoto";

/** 真正允许通过校验的格式 */
const SUPPORTED_TYPES = new Set(["jpg", "png", "gif", "webp"]);

/** 上传错误码对应的提示；本服务里只有"请求体被截断"会出现 */
const UPLOAD_ERRORS = { 3: "文件只有部分被上传" };

/** 请求体超限或中途断开时的提示 */
const POST_MAX_MESSAGE = "上传数据超过 postMaxSize 限制，请调整 shearphoto.config.mjs";

/** multipart 段里请求头和正文的两种分界 */
const HEADER_SPLIT_CRLF = Buffer.from("\r\n\r\n");
const HEADER_SPLIT_LF = Buffer.from("\n\n");

/** upImg1、upImg2……upImgN 编号字段 */
const NUMBERED_FIELD = /^upImg([1-9][0-9]*)$/;

/** 业务错误：统一返回 HTTP 200 + {"erro": "..."} */
class ShearPhotoError extends Error {}


class ShearPhoto {

	/**
	 * @param {object} config shearphoto.config.mjs 里的 CONFIG
	 */
	constructor(config) {
		this.config = config;
	}

	/**
	 * 启动时把配置一次性解析完，请求过程中不再重复计算
	 * @throws {ShearPhotoError} saveDir / saveUrl 未配置时
	 */
	_init() {
		this.host = this._configText("host");
		this.saveDir = this._resolveSaveDir();
		this.urlBase = this._resolveSaveUrl();
		this.cors = this._configText("cors");
		this.maxSizeMb = Math.trunc(Number(this._config("uploadMaxSize")));
		this.postMaxBytes = Math.trunc(Number(this._config("postMaxSize"))) * 1024 * 1024;
		this.rule = this._uploadRule();
		this.proportions = this._proportions();
		this.allowed = this._allowedImageTypes();
		this.fixedTolerance = this._fixedTolerance();
	}

	/**
	 * 入口：建 HTTP 服务并开始监听
	 * 底部两行 new + handle() 调的就是这里；端口、路由、异常都在这和下面的私有方法里
	 */
	handle() {
		let port;
		try {
			this._init();
			const rawPort = process.argv[2] !== undefined ? process.argv[2] : this._config("port");
			port = Math.trunc(Number(rawPort));
			if (port < 1 || port > 65535) {
				console.log("[node] 端口无效：" + rawPort);
				process.exit(1);
			}
		} catch (error) {
			console.error("[node] 启动失败：" + (error && error.message ? error.message : error));
			process.exit(1);
		}
		const host = this.host;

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
		server.listen(port, host, function () {
			console.log("[node] 接口服务已启动：http://" + host + ":" + port + API_PATH);
			console.log("[node] 业务逻辑写在这里：shearphoto_common/server/node/shearphoto.mjs 类底部的 beforeSave / afterSave");
		});
	}


	/* ── 以下都是机器，新手不用改 ─────────────────────────────────────── */

	/**
	 * 单次请求的处理流程：传输 -> 校验 -> 业务前置 -> 落盘 -> 业务后置 -> 响应
	 */
	async _handleRequest(req, res) {
		const reply = this._createResponder(res);
		req.on("error", function () {});
		res.on("error", function () {});
		res.on("finish", function () {
			console.log("[node] " + req.method + " " + req.url + " " + res.statusCode);
		});
		try {
			// 跨域配置：cors 留空表示同源部署，不输出任何 CORS 头
			if (req.method === "OPTIONS" && this.cors) {
				reply.noContent();
				return;
			}
			const pathname = (req.url || "").split("?")[0];
			if (pathname !== API_PATH) {
				reply.json({ erro: "接口不存在：" + pathname }, 404);
				return;
			}

			// 仅探测后端环境：GET 直接返回名称，不读请求体、不写文件、不产生上传日志
			if (req.method === "GET") {
				reply.json({ backend: "node", name: "Node.js" });
				return;
			}

			const body = await this._readBody(req);
			const parsed = this._parseUploads(req, body);
			// 与 PHP 的 checkPostSize 一致：请求体带长度却解析不出任何字段，按数据被截断处理
			if (!parsed.hasFields && this._contentLength(req) > 0) throw new ShearPhotoError(POST_MAX_MESSAGE);

			// 1) 校验：任意一张不合格就整批拒绝，此时磁盘上还没有本次的文件
			const checked = this.validate(parsed.uploads);

			// 2) 业务前置：鉴权、配额、审核等，返回 false 或抛错即整批拒绝，磁盘上不会留下文件
			const accepted = await this.beforeSave({
				fields: parsed.fields,
				files: this.describe(checked)
			});
			if (accepted === false) throw new ShearPhotoError("业务校验未通过");

			// 3) 落盘：全部校验通过后才写文件，中途失败会回滚本批
			const result = this.save(checked);

			// 4) 业务后置：这里出错只记日志，不影响已经成功的上传
			try {
				await this.afterSave({ fields: parsed.fields, result: result });
			} catch (error) {
				console.error("[node] afterSave 失败：" + (error && error.message ? error.message : error));
			}

			reply.json(result);
		} catch (error) {
			if (error instanceof ShearPhotoError) {
				reply.json({ erro: error.message });
			} else {
				console.error(error);
				reply.json({ erro: "服务器处理失败，请查看后端日志" });
			}
		}
	}

	/** 绑定到一个响应对象上的输出器：后面只管调用 */
	_createResponder(res) {
		const base = this._corsHeaders();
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

	/** 按配置生成 CORS 头；留空表示同源部署，不输出任何头 */
	_corsHeaders() {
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
			// 请求体中途断开：按 PHP 的行为当作数据被截断
			throw new ShearPhotoError(POST_MAX_MESSAGE);
		}
		if (oversized) throw new ShearPhotoError(POST_MAX_MESSAGE);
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
	 * @throws {ShearPhotoError} 任意一张不合格
	 */
	validate(uploads) {
		if (!uploads.length) throw new ShearPhotoError("没有接收到上传文件，请至少上传 1 张图片");
		const rule = this.rule;
		if (rule.maxCount > 0 && uploads.length > rule.maxCount) {
			throw new ShearPhotoError("最多只能上传 " + rule.maxCount + " 张图片，本次上传了 " + uploads.length + " 张");
		}
		const checked = [];
		for (const upload of uploads) {
			checked.push({ upload: upload, info: this._validateFile(upload, this._limitFor(rule, upload.index)) });
		}
		return checked;
	}

	/** 第 index 张图的宽高上限：数字写法统一，数组写法按序号取，缺项直接报错 */
	_limitFor(rule, index) {
		if (rule.uniform) return rule.limit;
		if (index < 0 || index >= rule.limits.length) {
			throw this._fileError(index, "没有配置宽高限制");
		}
		return rule.limits[index];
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
		return new ShearPhotoError("第" + (index + 1) + "张图片：" + message);
	}

	/**
	 * 校验单张图片：上传状态 -> 大小 -> 真实格式 -> 允许类型 -> 宽高 -> 比例。
	 * @throws {ShearPhotoError}
	 */
	_validateFile(upload, limit) {
		const index = upload.index;
		if (upload.error) throw this._fileError(index, UPLOAD_ERRORS[upload.error] || "上传失败");
		const size = upload.data.length;
		if (size <= 0) throw this._fileError(index, "文件大小为 0，请重新选择图片");
		if (this.maxSizeMb > 0 && size > this.maxSizeMb * 1024 * 1024) {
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
				// auto 分三档：
				// 1. 至少 0.5px，容纳整数像素四舍五入；
				// 2. 输出大于等于 50px 时放宽到 1px，容纳宽高分别取整造成的 1px 差异；
				// 3. 大图保留 1% 容差
				tolerance = Math.max(0.5, info.height * 0.01);
				if (Math.max(info.width, info.height) >= 50) tolerance = Math.max(1, tolerance);
			}
			// 多个比例时任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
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

	/** 目录不存在就递归创建，创建不了或不可写时给明确原因 */
	_prepareDir() {
		let mkdirError = null;
		// 路径被文件占用时直接提示，避免创建目录报一个含糊的错误
		if (fs.existsSync(this.saveDir) && !fs.statSync(this.saveDir).isDirectory()) {
			throw new ShearPhotoError("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		// 递归创建，支持 uploads/2026/12 这类多级目录
		if (!fs.existsSync(this.saveDir)) {
			try {
				fs.mkdirSync(this.saveDir, { recursive: true, mode: 0o755 });
			} catch (error) {
				mkdirError = error;
			}
		}
		if (!fs.existsSync(this.saveDir)) {
			if (mkdirError) console.error("[node] 创建目录失败：" + this.saveDir + " " + (mkdirError.code || mkdirError));
			throw new ShearPhotoError("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		try {
			fs.accessSync(this.saveDir, fs.constants.W_OK);
		} catch {
			throw new ShearPhotoError("截图目录不可写，请检查 saveDir 配置和目录权限");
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
						// 普通字段保留下来交给业务使用，不再只记一个布尔值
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
		// JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC）
		const JPEG_SOF_MARKERS = new Set([
			0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
			0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf
		]);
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
	 * PHP 的 getimagesize 还能识别这些真实图片格式，但它们不在允许列表里。
	 * 只需要认出"这是图片"，宽高不解析，校验时会在类型那一步被拒绝，
	 * 这样错误提示是"图片类型与后端设置不符"而不是"无法识别"。
	 */
	_isOtherImage(data) {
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

	/* ── 配置解析：把 shearphoto.config.mjs 变成运行时能用的值 ───────────────────── */

	/** 读取配置项：默认参数只写在 shearphoto.config.mjs 里，代码不兜底，缺哪项直接报错 */
	_config(key) {
		if (!Object.prototype.hasOwnProperty.call(this.config, key)) {
			throw new ShearPhotoError("请先在 shearphoto.config.mjs 中配置 " + key);
		}
		return this.config[key];
	}

	/** 读取字符串配置项并去掉首尾空白 */
	_configText(key) {
		const value = this._config(key);
		return value === null || value === undefined ? "" : String(value).trim();
	}

	/** 对应 PHP 的 is_numeric：数字或纯数字字符串 */
	_isNumeric(value) {
		if (typeof value === "boolean") return false;
		if (typeof value === "number") return Number.isFinite(value);
		if (typeof value !== "string") return false;
		const text = value.trim();
		if (text === "") return false;
		return Number.isFinite(Number(text));
	}

	/** 单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 null */
	_parseProportion(value) {
		if (typeof value !== "string" && typeof value !== "number") return null;
		const text = String(value).trim();
		const slash = text.indexOf("/");
		let number;
		if (slash !== -1) {
			// 支持 "3/4" 这种分数写法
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
	 * 保存目录：原样使用，主程序不做任何拼接；相对路径按进程工作目录解析
	 * @throws {ShearPhotoError} 未配置时抛出
	 */
	_resolveSaveDir() {
		const directory = this._configText("saveDir");
		if (!directory) throw new ShearPhotoError("请先在 shearphoto.config.mjs 中配置 saveDir");
		return directory;
	}

	/** 返回给前端的图片 URL 前缀：原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址 */
	_resolveSaveUrl() {
		const url = this._configText("saveUrl");
		if (!url) throw new ShearPhotoError("请先在 shearphoto.config.mjs 中配置 saveUrl");
		return url;
	}

	/**
	 * 读取上传规则：
	 * - upMaxWH 为数组时，第 N 项对应第 N 张的宽高上限，数组长度即最多张数，upMaxCount 忽略；
	 * - upMaxWH 为数字时，所有图片宽高统一限制为该数字，最多张数由 upMaxCount 控制（0 不限制）。
	 */
	_uploadRule() {
		const value = this._config("upMaxWH");
		if (Array.isArray(value)) {
			const limits = value.map(function (item) {
				return Math.max(0, Math.trunc(Number(item)));
			});
			return { uniform: false, limit: 0, limits: limits, maxCount: limits.length };
		}
		return {
			uniform: true,
			limit: Math.max(0, Math.trunc(Number(value))),
			limits: [],
			maxCount: Math.max(0, Math.trunc(Number(this._config("upMaxCount"))))
		};
	}

	/** 截图比例列表：支持单个值或数组；数组时每张图片符合任意一项即可；空列表表示不校验比例 */
	_proportions() {
		const value = this._config("proportional");
		const items = Array.isArray(value) ? value : [value];
		const list = [];
		for (const item of items) {
			const number = this._parseProportion(item);
			// 跳过非法项并去重，避免报错信息里出现重复比例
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

	/** 读取允许的图片类型，仅以配置的 imageTypes 为准；jpeg / jpe / jfif 统一成 jpg */
	_allowedImageTypes() {
		const value = this._config("imageTypes");
		const items = Array.isArray(value) ? value : [];
		const allowed = new Set();
		for (const item of items) {
			let name = String(item).trim().toLowerCase().replace(/^\.+/, "");
			if (name === "jpeg" || name === "jpe" || name === "jfif") name = "jpg";
			if (SUPPORTED_TYPES.has(name)) allowed.add(name);
		}
		return allowed;
	}

	/* ══════════════════════════════════════════════════════════════════
	 *   业 务 逻 辑 区（类的底部，只改下面两个方法）
	 * ══════════════════════════════════════════════════════════════════ */

	/* ──────────────────────────────────────────────────────────────────────
	 *                          接 口 说 明
	 * ----------------------------------------------------------------------
	 * 接收（POST multipart/form-data）
	 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
	 *   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
	 *
	 * 成功：HTTP 200，返回数组，顺序与上传一致
	 *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
	 *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
	 *
	 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *   校验不通过不会写入任何文件
	 * ────────────────────────────────────────────────────────────────────── */

	/* ┌──────────────────────────────────────────────────────────────────┐
	 * │  业 务 逻 辑 ①：存图之前检查                                        │
	 * │                                                                  │
	 * │  fields  就是前端提交的业务参数：userid、token 这些表单字段         │
	 * │  files   本次每张图的摘要：index、size、ext、width、height          │
	 * │                                                                  │
	 * │  返回 true 或什么都不返回（undefined）→ 继续存                     │
	 * │  返回 false                          → 整批拒绝，前端：业务校验未通过│
	 * │  抛 ShearPhotoError("文案")          → 整批拒绝，前端看到你的文案   │
	 * │                                                                  │
	 * │  上面三种拒绝，磁盘上都不会产生文件。                              │
	 * └──────────────────────────────────────────────────────────────────┘ */
	async beforeSave({ fields, files }) {
		/* ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓ */

		// 例：没登录就别传
		// if (!fields.userid) {
		//     throw new ShearPhotoError("请先登录");
		// }
		//
		// 例：配额不够就拒绝
		// if (user.remaining < files.length) {
		//     return false;
		// }

		return true;
	}

	/* ──────────────────────────────────────────────────────────────────────
	 *                          接 口 说 明
	 * ----------------------------------------------------------------------
	 * 接收（POST multipart/form-data）
	 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
	 *   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
	 *
	 * 成功：HTTP 200，返回数组，顺序与上传一致
	 *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
	 *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
	 *
	 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *   校验不通过不会写入任何文件
	 * ────────────────────────────────────────────────────────────────────── */

	/* ┌──────────────────────────────────────────────────────────────────┐
	 * │  业 务 逻 辑 ②：全部存好之后做事                                    │
	 * │                                                                  │
	 * │  fields  同上                                                      │
	 * │  result  已保存的文件：                                            │
	 * │           [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]      │
	 * │                                                                  │
	 * │  没有返回值；这里抛错只写日志，图片已经存好、前端照常收到结果。      │
	 * │  需要"入库失败就撤销上传"，请把检查放到 beforeSave。               │
	 * └──────────────────────────────────────────────────────────────────┘ */
	async afterSave({ fields, result }) {
		/* ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓ */

		// 例：把地址写进数据库
		// await saveAvatarToDatabase(Number(fields.userid), result);
	}
}

const shearPhoto = new ShearPhoto(shearConfig);
shearPhoto.handle();
