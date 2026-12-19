/**
 * shearphoto 演示站的 Vite 预设（仓库内部使用，不随 npm 包发布）：
 * 把静态目录映射到插件使用的 URL 前缀（带 ETag / 304 / preview immutable）、
 * 构建后把内联 base64 还原成独立文件，并给出与演示站一致的构建参数与截图接口代理。
 *
 * 只依赖 node 内置模块，不 import vite 或任何 npm 包：
 * 演示站的 vite.config.js 与 tools/ 下的脚本会直接 import，预设不能把整套构建依赖拖起来。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

/*类型判断工具*/
function isString(value) {
	return typeof value === "string";
}
function isFunction(value) {
	return typeof value === "function";
}
const isArray = Array.isArray;

/*产物语法锁定 ES2017：与源码基线一致，避免依赖里混入 ?. / ?? 后悄悄抬高浏览器下限*/
export const BUILD_TARGET = "es2017";

/*图片不内联 base64，统一输出为可缓存的独立文件*/
export const ASSETS_INLINE_LIMIT = 0;

/*terser 压得比默认的 esbuild 更小，构建会慢一点；两轮压缩进一步减小体积*/
export const TERSER_OPTIONS = {
	compress: { passes: 2 },
	mangle: true
};

/*产物图片无损压缩：PNG/WebP/AVIF/SVG 无损，JPEG 用 quality 100 + 4:4:4，视觉无损*/
export function imageOptimizerOptions(cacheLocation) {
	return {
		png: { compressionLevel: 9, effort: 10 },
		jpg: { quality: 100, chromaSubsampling: "4:4:4" },
		jpeg: { quality: 100, chromaSubsampling: "4:4:4" },
		webp: { lossless: true },
		avif: { lossless: true },
		gif: {},
		cache: true,
		cacheLocation,
		logStats: true
	};
}

const MIME = {
	".apng": "image/apng",
	".avif": "image/avif",
	".bmp": "image/bmp",
	".css": "text/css",
	".gif": "image/gif",
	".htm": "text/html",
	".html": "text/html",
	".ico": "image/x-icon",
	".jpeg": "image/jpeg",
	".jpg": "image/jpeg",
	".js": "application/javascript",
	".mjs": "application/javascript",
	".json": "application/json",
	".md": "text/markdown; charset=utf-8",
	".mp4": "video/mp4",
	".png": "image/png",
	".svg": "image/svg+xml",
	".ttf": "font/ttf",
	".webp": "image/webp",
	".woff": "font/woff",
	".woff2": "font/woff2"
};

/*产物按扩展名分类：CSS 进 css，图片进 img，其余放产物根目录*/
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif", ".bmp", ".ico", ".apng"]);

/*内联 base64 图片：构建后还原成独立文件*/
const INLINE_IMAGE_RE = /data:image\/([a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/gi;
const INLINE_IMAGE_EXT = {
	png: "png",
	jpg: "jpg",
	jpeg: "jpg",
	gif: "gif",
	webp: "webp",
	avif: "avif",
	bmp: "bmp",
	"svg+xml": "svg",
	"x-icon": "ico",
	"vnd.microsoft.icon": "ico"
};
const INLINE_SCAN_EXTENSIONS = new Set([".html", ".css", ".js", ".mjs"]);

/*URL 前缀统一成 /xxx 形式，去掉首尾多余斜杠；空值回退默认前缀*/
export function normalizeUrlPrefix(value, fallback) {
	const text = isString(value) ? value.trim() : "";
	const prefix = text || fallback;
	return ("/" + prefix.replace(/^\/+/, "")).replace(/\/+$/, "");
}

/*URL 前缀 → 产物目录名：/static → static*/
export function assetDirFromPrefix(urlPrefix) {
	return normalizeUrlPrefix(urlPrefix, "/static").replace(/^\/+|\/+$/g, "");
}

/*查询串里是否带版本号（?v=）：只有带版本的运行时脚本才允许 preview 长缓存*/
function hasVersionQuery(query) {
	return /(^|&)v=/.test(query);
}

/*条件请求是否命中：有 If-None-Match 时只比 ETag，没有才退回 If-Modified-Since（HTTP 日期只到秒）*/
function isNotModified(req, etag, mtimeMs) {
	const noneMatch = req.headers["if-none-match"];
	if (noneMatch) {
		return noneMatch.split(",").some(function (item) {
			const value = item.trim();
			return value === etag || value === "*";
		});
	}
	const since = req.headers["if-modified-since"];
	if (!since) return false;
	const time = Date.parse(since);
	return !isNaN(time) && Math.floor(mtimeMs / 1000) * 1000 <= time;
}

function listFiles(dir) {
	try {
		/*Node 22+ 原生递归，比手写遍历少一层函数调用和数组拼接*/
		return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
			.filter(function (entry) {
				return entry.isFile();
			})
			.map(function (entry) {
				return path.join(entry.parentPath, entry.name);
			});
	} catch {
		return [];
	}
}

/*发送磁盘文件：协商缓存 + 可选的长缓存，文件不存在时交回后续中间件*/
function sendStaticFile(file, immutable, query, req, res, next) {
	fs.stat(file, function (err, stat) {
		if (err || !stat.isFile()) return next();
		/*弱 ETag 由文件大小与修改时间拼成，dev 改文件后立刻失效*/
		const etag = 'W/"' + stat.size + "-" + stat.mtimeMs + '"';
		res.setHeader("Content-Type", MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
		res.setHeader("Cache-Control", immutable && hasVersionQuery(query || "") ?
			"public, max-age=31536000, immutable" : "no-cache");
		res.setHeader("ETag", etag);
		res.setHeader("Last-Modified", stat.mtime.toUTCString());
		if (isNotModified(req, etag, stat.mtimeMs)) {
			res.statusCode = 304;
			res.end();
			return;
		}
		res.setHeader("Content-Length", stat.size);
		if (req.method === "HEAD") {
			res.end();
			return;
		}
		fs.createReadStream(file).pipe(res);
	});
}

/*允许访问的后缀：统一转成带点的小写 Set；空值不限制*/
export function normalizeExtensions(value) {
	if (!value || (!(value instanceof Set) && !isArray(value))) return null;
	const normalized = new Set();
	for (const item of value) {
		const ext = String(item || "").trim().toLowerCase();
		if (ext) normalized.add(ext.charAt(0) === "." ? ext : "." + ext);
	}
	return normalized.size ? normalized : null;
}

/*目录映射请求：后缀过滤、解析相对路径并防越界，命中后发送对应文件*/
function serveStaticFile(sourceRoot, immutable, extensions, req, res, next) {
	const parts = (req.url || "").split("?");
	let urlPath;
	try {
		urlPath = decodeURIComponent(parts[0]);
	} catch (err) {
		return next();
	}
	const file = path.join(sourceRoot, urlPath);
	const relative = path.relative(sourceRoot, file);
	if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) return next();
	if (extensions && !extensions.has(path.extname(file).toLowerCase())) return next();
	sendStaticFile(file, immutable, parts[1] || "", req, res, next);
}

/**
 * 静态映射插件：dev 与 preview 都带上 ETag / 304 协商缓存。
 * sourceDir 可以是目录（按 urlPrefix 前缀映射子路径），也可以是单个文件（urlPrefix 为完整 URL）。
 * preview 提供的是构建产物，带 ?v= 的运行时脚本按不可变资源长缓存；其余资源一律 no-cache。
 *
 * @param {{ sourceDir?: string, urlPrefix?: string, extensions?: string[]|Set<string>|null, immutable?: boolean }} options
 *   sourceDir：静态资源目录或单个文件，相对 Vite root 或绝对路径，默认 public/shearphoto
 *   urlPrefix：目录时是对外前缀，文件时是完整 URL，必须与页面里的访问路径一致，默认 /static
 *   extensions：允许访问的文件后缀，空值不限制
 *   immutable：preview 下是否对带 ?v= 的脚本启用长缓存，默认 true
 */
export function shearphotostatic(options) {
	const opts = options || {};
	const urlPrefix = normalizeUrlPrefix(opts.urlPrefix, "/static");
	const sourceDir = opts.sourceDir || "public/shearphoto";
	const extensions = normalizeExtensions(opts.extensions);
	const immutable = opts.immutable !== false;
	/*绝对路径到 configResolved 再解析：Vite 一定会在请求进来前调用它，这里不做无用计算*/
	let sourceRoot = "";
	let isFile = false;
	let fileAllowed = true;
	function serveMappedFile(immutableFlag, req, res, next) {
		if (req.method !== "GET" && req.method !== "HEAD") return next();
		const parts = (req.url || "").split("?");
		let urlPath;
		try {
			urlPath = decodeURIComponent(parts[0]);
		} catch (err) {
			return next();
		}
		if (urlPath !== urlPrefix) return next();
		sendStaticFile(sourceRoot, immutableFlag, parts[1] || "", req, res, next);
	}
	function registerMiddleware(server, immutableFlag) {
		if (isFile) {
			/*单文件映射只注册一次，后缀不合法时直接不挂载*/
			if (!fileAllowed) return;
			server.middlewares.use(function (req, res, next) {
				serveMappedFile(immutableFlag, req, res, next);
			});
			return;
		}
		server.middlewares.use(urlPrefix, function (req, res, next) {
			serveStaticFile(sourceRoot, immutableFlag, extensions, req, res, next);
		});
	}
	return {
		name: "shearphoto-static",
		configResolved: function (config) {
			sourceRoot = path.resolve(config.root, sourceDir);
			try {
				isFile = fs.statSync(sourceRoot).isFile();
			} catch (err) {
				/*不存在时按目录处理，沿用初始 false*/
			}
			fileAllowed = !isFile || !extensions || extensions.has(path.extname(sourceRoot).toLowerCase());
		},
		configureServer: function (server) {
			registerMiddleware(server, false);
		},
		configurePreviewServer: function (server) {
			registerMiddleware(server, immutable);
		}
	};
}

/**
 * 构建后处理插件：把 CSS / HTML / JS 里内联的 base64 图片还原成独立文件，引用改回路径。
 *
 * @param {{ urlPrefix?: string, assetDir?: string, imageDir?: string }} options
 *   urlPrefix：对外前缀，默认 /static；assetDir 默认由它派生；imageDir 指定产物里的图片目录，默认 <assetDir>/img
 */
export function shearphotoinlineimages(options) {
	const opts = options || {};
	const assetDir = opts.assetDir || assetDirFromPrefix(opts.urlPrefix);
	const imageDirName = opts.imageDir || (assetDir + "/img");
	let outDir = "";
	let publicBase = "";
	return {
		name: "shearphoto-inline-images",
		apply: "build",
		configResolved: function (config) {
			outDir = path.resolve(config.root, config.build.outDir);
			publicBase = config.base;
		},
		closeBundle: function () {
			const imgDir = path.join(outDir, imageDirName);
			const written = new Map();
			let imgReady = false;
			let rewritten = 0;
			let touched = 0;
			for (const file of listFiles(outDir)) {
				const ext = path.extname(file).toLowerCase();
				if (!INLINE_SCAN_EXTENSIONS.has(ext)) continue;
				const source = fs.readFileSync(file, "utf8");
				if (source.indexOf("data:image/") < 0) continue;
				let hits = 0;
				const next = source.replace(INLINE_IMAGE_RE, function (match, mime, payload) {
					const imageExt = INLINE_IMAGE_EXT[mime.toLowerCase()];
					if (!imageExt) return match;
					const buffer = Buffer.from(payload, "base64");
					const key = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 10) + "." + imageExt;
					let fileName = written.get(key);
					if (!fileName) {
						fileName = "inline-" + key;
						if (!imgReady) {
							fs.mkdirSync(imgDir, { recursive: true });
							imgReady = true;
						}
						fs.writeFileSync(path.join(imgDir, fileName), buffer);
						written.set(key, fileName);
					}
					hits++;
					/*CSS 的 url() 相对样式表本身；HTML / JS 里的图片地址相对页面解析，所以带 base 前缀*/
					if (ext === ".css") {
						return path.relative(path.dirname(file), path.join(imgDir, fileName)).split(path.sep).join("/");
					}
					return publicBase + imageDirName + "/" + fileName;
				});
				if (!hits) continue;
				fs.writeFileSync(file, next);
				rewritten += hits;
				touched++;
			}
			if (rewritten) {
				console.log("[inline-images] 还原 base64 图片 " + written.size + " 张，改写引用 " + rewritten + " 处（" + touched + " 个文件）");
			}
		}
	};
}

/*虚拟 / 隧道网卡名：VPN、容器、虚拟机网桥的地址不打印成 Network 行*/
const VIRTUAL_INTERFACE_RE = /(vmware|virtual|vbox|docker|wsl|vethernet|hyper-v|tailscale|zerotier|veth|br-|utun|tun\d|tap|bridge|vmenet|awdl|llw)/i;

/*通配监听时打印本机地址与真实局域网地址，过滤 VPN / 虚拟网卡的 Network 行；指定 host 时只打印该地址*/
export function localOnlyUrls() {
	return {
		name: "shearphoto-local-urls",
		configureServer: function (server) {
			server.printUrls = function () {
				const config = server.config;
				const logger = config.logger;
				const host = config.server.host;
				const port = config.server.port;
				/*通配监听回落到本机回环；配置了具体 IP / 域名时按 host 拼接，IPv6 加方括号*/
				const wildcard = host === true || host === "0.0.0.0" || host === "::";
				const localHost = !host || wildcard ? "127.0.0.1" : host;
				logger.info("  ➜  Local:   http://" + (localHost.indexOf(":") >= 0 ? "[" + localHost + "]" : localHost) + ":" + port + "/");
				/*非通配监听只绑定指定地址，不列出其它网卡*/
				if (!wildcard) return;
				const seen = new Set();
				const interfaces = os.networkInterfaces();
				for (const name of Object.keys(interfaces)) {
					if (VIRTUAL_INTERFACE_RE.test(name)) continue;
					for (const info of interfaces[name] || []) {
						if ((info.family !== "IPv4" && info.family !== 4) || info.internal) continue;
						if (info.address.startsWith("169.254.") || info.address.startsWith("198.18.") || info.address.startsWith("198.19.")) continue;
						if (seen.has(info.address)) continue;
						seen.add(info.address);
						logger.info("  ➜  Network: http://" + info.address + ":" + port + "/");
					}
				}
			};
		}
	};
}

/**
 * 构建片段：ES2017、图片不内联、terser 两轮压缩，产物按 js / css / image 分类。
 *
 * @param {{ urlPrefix?: string, assetDir?: string, jsDir?: string, cssDir?: string, imageDir?: string, langDir?: string, cssName?: string }} options
 *   urlPrefix：对外前缀，默认 /static；assetDir 默认由它派生；
 *   jsDir / cssDir / imageDir：自定义产物目录，默认 <assetDir>/js、<assetDir>/css、<assetDir>/img；
 *   pluginName：运行时模块源码目录名，默认 shearphoto-plugin；
 *   pluginDir：运行时模块 chunk 目录，默认 <jsDir>/<pluginName>；langDir：语言包 chunk 目录，默认与 jsDir 相同；
 *   chunkName：非入口 chunk 文件名模板，默认 [name]-[hash]；
 *   cssName / entryName：CSS 与入口文件名模板，默认 index-[hash]；
 *   Worker 静态资源（shearphoto-*-worker.js）同样收进 pluginDir，文件名保持 [name]-[hash]
 */
export function shearphotobuild(options) {
	const opts = options || {};
	const assetDir = opts.assetDir || assetDirFromPrefix(opts.urlPrefix);
	const jsDir = opts.jsDir || (assetDir + "/js");
	const cssDir = opts.cssDir || (assetDir + "/css");
	const imageDir = opts.imageDir || (assetDir + "/img");
	const pluginName = opts.pluginName || "shearphoto-plugin";
	const pluginDir = opts.pluginDir || (jsDir + "/" + pluginName);
	const langDir = opts.langDir || jsDir;
	/*非入口 chunk 名模板：消费已带 hash 的预构建包时传 [name]，避免出现 xxx-aaaa-bbbb 双层 hash*/
	const chunkName = opts.chunkName || "[name]-[hash]";
	/*运行时模块（特效 / GIF / HEIC / 语言包）的源码路径特征：Chunk 统一收进 pluginDir*/
	const pluginRe = new RegExp("[\\\\/]" + pluginName + "[\\\\/]");
	const pluginLangRe = new RegExp("[\\\\/]" + pluginName + "[\\\\/]lang[\\\\/]");
	/*Worker 脚本以静态资源形式产出：和运行时模块一起收进 pluginDir，不散落在 js 根*/
	const workerAssetRe = /(?:^|[\\/])shearphoto-[^\\/]*-worker\.js$/i;
	/*CSS 与入口都沿用 index-<hash> 的惯例：index-<hash>.js / index-<hash>.css*/
	const cssName = opts.cssName || "index-[hash]";
	const entryName = opts.entryName || "index-[hash]";
	return {
		target: BUILD_TARGET,
		assetsInlineLimit: ASSETS_INLINE_LIMIT,
		rollupOptions: {
			output: {
				entryFileNames: jsDir + "/" + entryName + ".js",
				chunkFileNames: function (chunkInfo) {
					const facade = String((chunkInfo && chunkInfo.facadeModuleId) || "").split("?")[0];
					if (pluginLangRe.test(facade)) return langDir + "/" + chunkName + ".js";
					/*插件本体（特效 / GIF / HEIC / 共享工具）与语言包同属运行时模块目录，不散落在 js 根*/
					if (pluginRe.test(facade)) return pluginDir + "/" + chunkName + ".js";
					return jsDir + "/" + chunkName + ".js";
				},
				assetFileNames: function (asset) {
					const source = (asset.names && asset.names[0]) || asset.name || "";
					const ext = path.extname(source).toLowerCase();
					if (ext === ".css") return cssDir + "/" + cssName + "[extname]";
					if (IMAGE_EXTENSIONS.has(ext)) return imageDir + "/[name]-[hash][extname]";
					if (workerAssetRe.test(source)) return pluginDir + "/[name]-[hash][extname]";
					return jsDir + "/[name]-[hash][extname]";
				}
			}
		},
		minify: "terser",
		terserOptions: TERSER_OPTIONS
	};
}

/**
 * server 片段：截图接口代理。传 rewrite 时统一接口地址按需重写。
 *
 * @param {{ proxy?: { target?: string, apiPath?: string }, rewrite?: Function }} options
 */
export function shearphotoserver(options) {
	const opts = options || {};
	const config = opts.proxy;
	let target;
	let api;
	const routes = {};
	if (!config || !config.target) return {};
	target = { target: config.target, changeOrigin: true };
	api = isFunction(opts.rewrite) ? Object.assign({}, target, { rewrite: opts.rewrite }) : target;
	routes[config.apiPath] = api;
	return { proxy: routes };
}

