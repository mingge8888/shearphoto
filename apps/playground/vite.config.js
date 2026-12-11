import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import os from "node:os";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

const previewRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(previewRoot, "../..");
const staticRoot = path.join(repoRoot, "shearphoto_common");
/*dev/preview 下额外提供根目录的官方手册与 README*/
const rootDocs = {
	"/官方开发手册.html": "text/html; charset=utf-8",
	"/developer-manual.en.html": "text/html; charset=utf-8",
	"/README.md": "text/markdown; charset=utf-8",
	"/README.en.md": "text/markdown; charset=utf-8"
};

const MIME = {
	".css": "text/css",
	".gif": "image/gif",
	".html": "text/html",
	".ico": "image/x-icon",
	".jpeg": "image/jpeg",
	".jpg": "image/jpeg",
	".js": "application/javascript",
	".json": "application/json",
	".mp4": "video/mp4",
	".png": "image/png",
	".svg": "image/svg+xml",
	".ttf": "font/ttf",
	".webp": "image/webp",
	".woff": "font/woff",
	".woff2": "font/woff2"
};

/*把主项目的 shearphoto_common 映射到 /shearphoto_common/，不复制文件；dev 与 preview 共用*/
function serveShearphotoStatic(req, res, next) {
	const urlPath = decodeURIComponent((req.url || "").split("?")[0]);
	/*后端代码目录不提供静态访问，避免泄露 PHP 源码*/
	if (urlPath.indexOf("/server/") === 0) return next();
	const file = path.join(staticRoot, urlPath);
	const relative = path.relative(staticRoot, file);
	if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) return next();
	fs.stat(file, function (err, stat) {
		if (err || !stat.isFile()) return next();
		res.setHeader("Content-Type", MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
		fs.createReadStream(file).pipe(res);
	});
}

/*根目录手册文件：dev/preview 共用，生产部署时需一起上传*/
function serveRootDocs(req, res, next) {
	const urlPath = decodeURIComponent((req.url || "").split("?")[0]);
	const contentType = rootDocs[urlPath];
	if (!contentType) return next();
	const file = path.join(repoRoot, urlPath.slice(1));
	fs.stat(file, function (err, stat) {
		if (err || !stat.isFile()) return next();
		res.setHeader("Content-Type", contentType);
		fs.createReadStream(file).pipe(res);
	});
}

function shearphotoStatic() {
	return {
		name: "shearphoto-static",
		configureServer(server) {
			server.middlewares.use(serveRootDocs);
			server.middlewares.use("/shearphoto_common", serveShearphotoStatic);
		},
		configurePreviewServer(server) {
			server.middlewares.use(serveRootDocs);
			server.middlewares.use("/shearphoto_common", serveShearphotoStatic);
		}
	};
}

/*监听所有网卡时，控制台只打印本机地址，不列出 VPN/虚拟网卡的 Network 行*/
function localOnlyUrls() {
	return {
		name: "shearphoto-local-urls",
		configureServer(server) {
			const printUrls = server.printUrls;
			if (typeof printUrls !== "function") return;
			server.printUrls = function () {
				const logger = server.config.logger;
				const port = server.config.server.port || 5173;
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

export default defineConfig({
	plugins: [
		vue(),
		shearphotoStatic(),
		localOnlyUrls(),
		ViteImageOptimizer({
			/*PNG/WebP/AVIF/SVG 无损；JPEG 用 quality 100 + 4:4:4，视觉无损*/
			png: { compressionLevel: 9, effort: 10 },
			jpg: { quality: 100, chromaSubsampling: "4:4:4" },
			jpeg: { quality: 100, chromaSubsampling: "4:4:4" },
			webp: { lossless: true },
			avif: { lossless: true },
			gif: {},
			cache: true,
			cacheLocation: path.join(repoRoot, "node_modules/.cache/shearphoto-images/playground"),
			logStats: true
		})
	],
	resolve: {
		/*index.vue 在仓库根目录，直接指向 workspace 里的 npm 包产物*/
		alias: [
			{
				/*模板里写 ~sc/... 时，Vue 会把 ~ 去掉后按 sc/... 解析*/
				find: "sc",
				replacement: path.resolve(repoRoot, "shearphoto_common")
			},
			{
				find: /^shearphoto\/style\.css$/,
				replacement: path.resolve(repoRoot, "packages/shearphoto-vue/src/style.css")
			},
			{
				find: /^shearphoto$/,
				replacement: path.resolve(repoRoot, "packages/shearphoto-vue/src/index.js")
			}
		],
		dedupe: ["vue"]
	},
	build: {
		/*图片不内联 base64，统一输出为可缓存的独立文件*/
		assetsInlineLimit: 0,
		minify: "terser",
		terserOptions: {
			compress: { passes: 2 },
			mangle: true
		},
		cssMinify: true
	},
	server: {
		/*监听所有网卡，兼容 localhost、127.0.0.1、局域网 IP 和外网 IP；控制台只打印本机地址*/
		host: "0.0.0.0",
		/*关闭跨域响应头，降低 dev server 被其他网站读取的风险*/
		cors: false,
		port: 5173,
		strictPort: true,
		fs: {
			/*允许直接引用仓库根目录的 index.vue*/
			allow: [repoRoot]
		},
		proxy: {
			/*截图接口：Java / Python / Node.js 共用 8080；PHP 可选（npm run php-dev，8765）*/
			"/shearphoto.php": {
				target: "http://127.0.0.1:8765",
				changeOrigin: true
			},
			/*Java（npm run java-dev）、Python（npm run py-dev）或 Node.js（npm run node-dev），默认 8080*/
			"/api/shearphoto": {
				target: "http://127.0.0.1:8080",
				changeOrigin: true
			}
		}
	},
	preview: {
		/*预览同样提供静态资源和截图接口，保证构建产物可完整验收*/
		proxy: {
			"/shearphoto.php": {
				target: "http://127.0.0.1:8765",
				changeOrigin: true
			},
			"/api/shearphoto": {
				target: "http://127.0.0.1:8080",
				changeOrigin: true
			}
		}
	}
});
