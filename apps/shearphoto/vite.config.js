/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  手动设置项  SETTINGS                                                             ║
 * ║                                                                                   ║
 * ║  端口、接口路径、静态资源目录、各后端运行目录都只改这里。                         ║
 * ║  vite.config.js 与 tools/ 下的启动脚本（npm run dev / *-dev / stop）共用这一份。  ║
 * ║  代码里不再写第二份默认值；改完重新执行命令生效。                                 ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
export const SETTINGS = {
	/*前端 Vue 脚手架目录（相对仓库根目录）：npm run dev / build 都在这个目录里跑 Vite*/
	frontendDir: "apps/shearphoto",

	/*前端开发服务器（npm run dev）：host 是监听地址（0.0.0.0 = 所有网卡）；
	  strictPort 为 true 时端口被占用直接报错，不会自动换一个端口*/
	frontend: { host: "0.0.0.0", port: 9527, strictPort: true },

	/*前端生产预览服务器（npm run dist / npm run preview）：提供 apps/shearphoto/dist 的构建产物*/
	preview: { host: "127.0.0.1", port: 9528 },

	/*截图接口：所有演示后端共用这一个地址，换后端不用改前端 uploadUrl；dev / preview 都由 Vite 代理到 host:port*/
	backend: {
		/*后端监听地址与端口；port 同时用于 PHP 启动器、aspx 站点端口和 npm run stop，
		  改这里时要同步各后端自己的配置文件里的 port*/
		host: "127.0.0.1",
		port: 59527,

		/*统一接口地址：前端 uploadUrl 用它；Vite 把请求原样转发到后端（aspx 模式会重写，见 aspxPage）*/
		apiPath: "/api/shearphoto",

		/*PHP 后端的真实文件名：旧页面/旧配置写 uploadUrl: "/shearphoto.php" 时也能直通后端，代理时原样转发；
		  其它后端没有这个路由。仓库里已没有页面使用，不需要兼容旧地址时可以删掉这一项*/
		legacyPath: "/shearphoto.php",

		/*aspx-dev（SHEARPHOTO_ASPX=1）时 /api/shearphoto 重写到的页面：
		  IIS Express 的站点根是 backendDir.aspx，WebForms 没有 /api/shearphoto 路由，真正接口就是页面文件*/
		aspxPage: "/ShearPhotoUpload.aspx"
	},

	/*各后端运行目录（相对仓库根目录）：既是启动目录，也是进程工作目录，后端配置里的相对 saveDir 以它为基准*/
	backendDir: {
		php: "shearphoto_common/server/php",
		python: "shearphoto_common/server/python",
		node: "shearphoto_common/server/node",
		go: "shearphoto_common/server/go",
		java: "shearphoto_common/server/java",
		csharp: "shearphoto_common/server/csharp",
		rust: "shearphoto_common/server/rust",
		aspx: "shearphoto_common/server/aspx"
	},

	/*前端静态资源根目录（相对仓库根目录）：dev / preview 把它映射到 staticUrl，不复制文件；
	  后端的 saveDir 也指向这里，截图存进来就能直接访问*/
	staticDir: "shearphoto_common/static",

	/*静态资源对外前缀：插件运行时脚本、截图地址都以它为基准；构建产物也输出到 static/，保持同一个前缀*/
	staticUrl: "/static",

	/*构建时图片压缩缓存目录（相对仓库根目录）：默认在 node_modules 下，想集中管理可以改到 runtime/ 里*/
	imageCacheDir: "node_modules/.cache/shearphoto-images/playground",

	/*前端就绪后是否自动打开浏览器（地址固定为 http://127.0.0.1:<frontend.port>/，命令行 --no-open 可临时关闭）*/
	openBrowser: true
};

/* ════════════════════════════════════════ 以下是实现代码，改上面的 SETTINGS 即可，一般不用往下看 ════════ */

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import os from "node:os";
import crypto from "node:crypto";

const previewRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(previewRoot, "../..");
const staticRoot = path.join(repoRoot, SETTINGS.staticDir);
const staticUrl = SETTINGS.staticUrl;
const backendTarget = "http://" + SETTINGS.backend.host + ":" + SETTINGS.backend.port;

/*aspx-dev（Windows + IIS Express）时，统一接口地址重写到 WebForms 页面；其它后端不受影响。
  IIS 站点根就是 SETTINGS.backendDir.aspx，页面与 web.config 都在这个目录，所以路径是 SETTINGS.backend.aspxPage*/
const aspxMode = process.env.SHEARPHOTO_ASPX === "1";
const aspxPage = SETTINGS.backend.aspxPage;
const proxyTarget = { target: backendTarget, changeOrigin: true };
const apiProxy = aspxMode ? { ...proxyTarget, rewrite: function () { return aspxPage; } } : proxyTarget;

const MIME = {
	".css": "text/css",
	".gif": "image/gif",
	".html": "text/html",
	".ico": "image/x-icon",
	".jpeg": "image/jpeg",
	".jpg": "image/jpeg",
	".js": "application/javascript",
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

/*把静态资源根目录映射到 staticUrl（/static/），不复制文件；dev 与 preview 共用*/
function serveShearphotoStatic(req, res, next) {
	const urlPath = decodeURIComponent((req.url || "").split("?")[0]);
	const file = path.join(staticRoot, urlPath);
	const relative = path.relative(staticRoot, file);
	if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) return next();
	fs.stat(file, function (err, stat) {
		if (err || !stat.isFile()) return next();
		res.setHeader("Content-Type", MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
		fs.createReadStream(file).pipe(res);
	});
}

/*脚手架只托管自己的目录和插件静态资源；根目录的 *.html、README 与手册不再由它提供*/
function shearphotoStatic() {
	return {
		name: "shearphoto-static",
		configureServer(server) {
			server.middlewares.use(staticUrl, serveShearphotoStatic);
		},
		configurePreviewServer(server) {
			server.middlewares.use(staticUrl, serveShearphotoStatic);
		}
	};
}

/*生产产物统一收进 static/：CSS 进 static/css，JS 进 static/js，图片进 static/img，其它资源放 static 根目录*/
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif", ".bmp", ".ico", ".apng"]);

function staticAssetFileNames(asset) {
	const source = (asset.names && asset.names[0]) || asset.name || "";
	const ext = path.extname(source).toLowerCase();
	if (ext === ".css") return "static/css/[name]-[hash][extname]";
	if (IMAGE_EXTENSIONS.has(ext)) return "static/img/[name]-[hash][extname]";
	return "static/[name]-[hash][extname]";
}

/*生产构建后把 CSS / HTML / JS 里内联的 base64 图片还原成 static/img 下的本地文件，引用改回路径*/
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

function inlineImagesToFiles() {
	let outDir = "";
	let publicBase = "";
	return {
		name: "shearphoto-inline-images",
		apply: "build",
		configResolved(config) {
			outDir = path.resolve(config.root, config.build.outDir);
			publicBase = config.base;
		},
		closeBundle() {
			const imgDir = path.join(outDir, "static", "img");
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
					return publicBase + "static/img/" + fileName;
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

/*生产构建：相册图从 base64 模块还原成 static/file/photo 下的独立图片，
  清单直接写图片地址；产物里不再包含相册模块，也不再按需 import 原图*/
const ALBUM_VIRTUAL_ID = "\0shearphoto-album-files";
const ALBUM_ENTRY_RE = /(?:shearphoto_common\/static\/js\/album|packages\/shearphoto\/album)\/index\.js$/;

function decodeAlbumImage(dataUri, name) {
	const match = /^data:image\/([a-z0-9.+-]+);base64,(.+)$/i.exec(dataUri);
	const ext = match && INLINE_IMAGE_EXT[match[1].toLowerCase()];
	if (!ext) throw new Error("相册图片格式无法识别：" + name);
	return { fileName: name + "." + ext, buffer: Buffer.from(match[2], "base64") };
}

function albumAsFiles() {
	let base = "";
	let outDir = "";
	let images = new Map();
	return {
		name: "shearphoto-album-files",
		apply: "build",
		enforce: "pre",
		configResolved(config) {
			base = config.base;
			outDir = path.resolve(config.root, config.build.outDir);
		},
		resolveId(id) {
			if (id === "shearphoto/album") return ALBUM_VIRTUAL_ID;
			if (ALBUM_ENTRY_RE.test(id.replace(/\\/g, "/"))) return ALBUM_VIRTUAL_ID;
		},
		async load(id) {
			if (id !== ALBUM_VIRTUAL_ID) return;
			const entry = path.join(staticRoot, "js", "album", "index.js");
			const albumModule = await import(pathToFileURL(entry).href);
			const photos = {};
			const list = [];
			for (let i = 0; i < albumModule.album.length; i++) {
				const item = albumModule.album[i];
				const found = /loadPhoto\("([^"]+)"\)/.exec(String(item.url));
				const key = found ? found[1] : String(i + 1);
				const thumb = decodeAlbumImage(item.src, "thumb-" + key);
				const photo = decodeAlbumImage(await item.url(), key);
				images.set(thumb.fileName, thumb.buffer);
				images.set(photo.fileName, photo.buffer);
				const thumbUrl = base + "static/file/photo/" + thumb.fileName;
				const photoUrl = base + "static/file/photo/" + photo.fileName;
				photos[key] = photoUrl;
				list.push({ src: thumbUrl, url: photoUrl });
			}
			return [
				"const photos = " + JSON.stringify(photos) + ";",
				"",
				"export function loadPhoto(id) {",
				"\tif (!photos[id]) return Promise.reject(new Error(\"相册里没有这张图：\" + id));",
				"\treturn Promise.resolve(photos[id]);",
				"}",
				"",
				"export const album = " + JSON.stringify(list) + ";",
				""
			].join("\n");
		},
		closeBundle() {
			if (!images.size) return;
			const dir = path.join(outDir, "static", "file", "photo");
			fs.mkdirSync(dir, { recursive: true });
			images.forEach(function (buffer, fileName) {
				fs.writeFileSync(path.join(dir, fileName), buffer);
			});
			console.log("[album] 相册图已还原为 static/file/photo 下的 " + images.size + " 个文件");
			images = new Map();
		}
	};
}

/*监听所有网卡时，控制台只打印本机地址，不列出 VPN/虚拟网卡的 Network 行*/
function localOnlyUrls() {
	return {
		name: "shearphoto-local-urls",
		configureServer(server) {
			server.printUrls = function () {
				const logger = server.config.logger;
				const port = server.config.server.port;
				logger.info("  ➜  Local:   http://127.0.0.1:" + port + "/");
				const interfaces = os.networkInterfaces();
				for (const name of Object.keys(interfaces)) {
					for (const info of interfaces[name] || []) {
						if (info.family === "IPv4" && !info.internal &&
							!info.address.startsWith("169.254.") &&
							!info.address.startsWith("198.18.") &&
							!info.address.startsWith("198.19.")) {
							logger.info("  ➜  Network: http://" + info.address + ":" + port + "/");
						}
					}
				}
			};
		}
	};
}

/*截图接口代理：统一接口地址 + 兼容旧地址，dev 与 preview 共用*/
const screenshotProxy = {
	[SETTINGS.backend.legacyPath]: proxyTarget,
	[SETTINGS.backend.apiPath]: apiProxy
};

/*插件与 vite 本身按需加载：tools/ 下的启动脚本只读 SETTINGS，不会拖起整套构建依赖*/
export default async function config() {
	const { defineConfig } = await import("vite");
	const { default: vue } = await import("@vitejs/plugin-vue");
	const { ViteImageOptimizer } = await import("vite-plugin-image-optimizer");

	return defineConfig({
		plugins: [
			vue(),
			/*staticDir → /static/ 的映射，dev 与 preview 共用*/
			shearphotoStatic(),
			/*构建时把相册的 base64 模块换成 static/file/photo 下的独立图片*/
			albumAsFiles(),
			/*构建后把 CSS / HTML / JS 里残留的 base64 图片还原成 static/img 下的文件*/
			inlineImagesToFiles(),
			/*控制台只打印本机地址，不列出 VPN / 虚拟网卡的 Network 行*/
			localOnlyUrls(),
			/*产物图片无损压缩；缓存目录取 SETTINGS.imageCacheDir*/
			ViteImageOptimizer({
				/*PNG/WebP/AVIF/SVG 无损；JPEG 用 quality 100 + 4:4:4，视觉无损*/
				png: { compressionLevel: 9, effort: 10 },
				jpg: { quality: 100, chromaSubsampling: "4:4:4" },
				jpeg: { quality: 100, chromaSubsampling: "4:4:4" },
				webp: { lossless: true },
				avif: { lossless: true },
				gif: {},
				cache: true,
				cacheLocation: path.join(repoRoot, SETTINGS.imageCacheDir),
				logStats: true
			})
		],
		resolve: {
			/*index.vue 在仓库根目录，直接指向 workspace 里的 npm 包产物*/
			alias: [
				{
					/*模板里写 ~sc/... 时，Vue 会把 ~ 去掉后按 sc/... 解析*/
					find: "sc",
					replacement: path.resolve(repoRoot, SETTINGS.staticDir)
				},
				{
					find: /^shearphoto\/style\.css$/,
					replacement: path.resolve(repoRoot, "packages/shearphoto/src/style.css")
				},
				{
					/*相册模块：清单只含小缩略图，原图按需 import*/
					find: /^shearphoto\/album$/,
					replacement: path.resolve(repoRoot, "packages/shearphoto/album/index.js")
				},
				{
					find: /^shearphoto$/,
					replacement: path.resolve(repoRoot, "packages/shearphoto/src/index.js")
				}
			],
			/*示例和 npm 包共用同一份 Vue，避免打包出两个实例*/
			dedupe: ["vue"]
		},
		build: {
			/*图片不内联 base64，统一输出为可缓存的独立文件*/
			assetsInlineLimit: 0,
			/*生产产物统一收进 static/，按 css / js / img 三个子目录分类存放*/
			assetsDir: "static",
			rollupOptions: {
				output: {
					entryFileNames: "static/js/[name]-[hash].js",
					chunkFileNames: "static/js/[name]-[hash].js",
					assetFileNames: staticAssetFileNames
				}
			},
			/*terser 压得比默认的 esbuild 更小，构建会慢一点*/
			minify: "terser",
			terserOptions: {
				/*两轮压缩，进一步减小体积*/
				compress: { passes: 2 },
				mangle: true
			},
			cssMinify: true
		},
		server: {
			host: SETTINGS.frontend.host,
			/*关闭跨域响应头，降低 dev server 被其他网站读取的风险*/
			cors: false,
			port: SETTINGS.frontend.port,
			strictPort: SETTINGS.frontend.strictPort,
			fs: {
				/*允许直接引用仓库根目录的 index.vue*/
				allow: [repoRoot]
			},
			proxy: screenshotProxy
		},
		preview: {
			host: SETTINGS.preview.host,
			port: SETTINGS.preview.port,
			/*预览同样提供静态资源和截图接口，保证构建产物可完整验收*/
			proxy: screenshotProxy
		}
	});
}
