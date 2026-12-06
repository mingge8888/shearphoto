import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { spawn } from "child_process";
import fs from "fs";
import net from "net";
import path from "path";
import { fileURLToPath } from "url";
import { ViteImageOptimizer } from "vite-plugin-image-optimizer";

const previewRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(previewRoot, "../..");
const staticRoot = path.join(repoRoot, "shearphoto_common");
/*dev/preview 下额外提供根目录的官方手册与 README*/
const rootDocs = {
	"/官方开发手册.html": "text/html; charset=utf-8",
	"/README.md": "text/markdown; charset=utf-8"
};

/*跨 Vite 配置重载保留 PHP 子进程引用，重载时先结束旧进程再启动新的*/
const phpChildren = globalThis.__shearphotoPhpChildren || (globalThis.__shearphotoPhpChildren = []);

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

/*把主项目的 shearphoto_common 映射到 /shearphoto_common/，不复制文件*/
/*静态资源中间件：dev 与 preview 共用*/
function serveShearphotoStatic(req, res, next) {
	const urlPath = decodeURIComponent((req.url || "").split("?")[0]);
	/*PHP 接口交给下面的 proxy 处理*/
	if (urlPath.indexOf("/php/") === 0) return next();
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

/*检查端口是否已有服务在监听*/
function isPortBusy(port) {
	return new Promise(function (resolve) {
		const socket = net.createConnection({ host: "127.0.0.1", port });
		socket.setTimeout(500);
		socket.once("connect", function () {
			socket.destroy();
			resolve(true);
		});
		socket.once("timeout", function () {
			socket.destroy();
			resolve(false);
		});
		socket.once("error", function () {
			resolve(false);
		});
	});
}

/*等待端口释放；Vite 重启时旧 PHP 可能还没完全退出*/
function waitPortFree(port, timeout) {
	return new Promise(function (resolve) {
		const start = Date.now();
		(function check() {
			isPortBusy(port).then(function (busy) {
				if (!busy) return resolve(true);
				if (Date.now() - start >= timeout) return resolve(false);
				setTimeout(check, 100);
			});
		})();
	});
}

/*PHP 查找顺序：PHP_BIN -> php-dev -> .php-env -> PATH
 * 按平台区分二进制，避免在 Windows 上命中 macOS 的 php 文件（反之亦然）*/
function findPhp() {
	const isWin = process.platform === "win32";
	const candidates = isWin
		? [
			process.env.PHP_BIN,
			path.join(repoRoot, "php-dev/php.exe"),
			path.join(repoRoot, "php-dev/php-win/php.exe"),
			path.join(repoRoot, ".php-env/php.exe")
		]
		: [
			process.env.PHP_BIN,
			path.join(repoRoot, "php-dev/php"),
			path.join(repoRoot, ".php-env/php")
		];
	for (const bin of candidates) {
		if (bin && fs.existsSync(bin)) return bin;
	}
	return "php";
}

/*Windows 便携版需要显式加载 ext 目录里的 DLL（如 gd）*/
function phpArgs(bin, port) {
	const args = ["-c", path.join(repoRoot, "php-dev/php.ini")];
	if (process.platform === "win32" && bin !== "php") {
		const extDir = path.join(path.dirname(bin), "ext");
		if (fs.existsSync(path.join(extDir, "php_gd.dll"))) {
			args.push("-d", "extension_dir=" + extDir, "-d", "extension=gd");
		}
	}
	args.push("-S", "127.0.0.1:" + port, "-t", repoRoot);
	return args;
}

/*结束当前进程启动过的 PHP，避免配置重载时新旧实例抢 8765*/
function stopPhpChildren() {
	while (phpChildren.length) {
		const old = phpChildren.pop();
		if (old && !old.killed) {
			try {
				old.kill();
			} catch { }
		}
	}
}

/*启动 PHP 内置服务器，dev/preview 共用；preview 优先复用已运行实例*/
async function launchPhp(server, reuseExisting) {
	const port = 8765;
	if (reuseExisting) {
		if (await isPortBusy(port)) {
			console.log("[php] 8765 已有服务在运行，直接复用");
			return;
		}
	} else {
		stopPhpChildren();
		if (await isPortBusy(port)) {
			/*Vite 重启时旧 PHP 正在退出，等端口真正释放后再启动*/
			const released = await waitPortFree(port, 2000);
			if (!released) {
				console.log("[php] 8765 已有服务在运行，直接复用");
				return;
			}
		}
	}
	const bin = findPhp();
	const child = spawn(bin, phpArgs(bin, port), {
		cwd: repoRoot,
		stdio: ["ignore", "pipe", "pipe"]
	});
	phpChildren.push(child);
	child.stdout.on("data", function (chunk) {
		process.stdout.write("[php] " + chunk);
	});
	child.stderr.on("data", function (chunk) {
		process.stderr.write("[php] " + chunk);
	});
	child.once("error", function (err) {
		console.warn("[php] 启动失败（" + bin + "）：" + err.message + "，保存截图将不可用");
	});
	child.once("exit", function (code) {
		if (code !== null) console.log("[php] 已退出，code=" + code);
	});
	const stop = function () {
		if (!child.killed) child.kill();
	};
	if (server.httpServer) server.httpServer.once("close", stop);
	process.once("exit", stop);
	console.log("[php] 已启动 127.0.0.1:" + port + "（" + bin + "）");
}

function phpServer() {
	return {
		name: "shearphoto-php",
		configureServer(server) {
			return launchPhp(server, false);
		},
		configurePreviewServer(server) {
			return launchPhp(server, true);
		}
	};
}

export default defineConfig({
	plugins: [
		vue(),
		shearphotoStatic(),
		phpServer(),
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
				find: /^shearphoto-vue\/style\.css$/,
				replacement: path.resolve(repoRoot, "packages/shearphoto-vue/src/style.css")
			},
			{
				find: /^shearphoto-vue$/,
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
		/*监听所有网卡，便于同一 Wi-Fi 下的手机通过电脑 IP 访问*/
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
			/*截图接口转发给本地 PHP（php-dev/start.sh 默认 8765）*/
			"/shearphoto_common/php": {
				target: "http://127.0.0.1:8765",
				changeOrigin: true
			}
		}
	},
	preview: {
		/*预览同样提供静态资源和截图接口，保证构建产物可完整验收*/
		proxy: {
			"/shearphoto_common/php": {
				target: "http://127.0.0.1:8765",
				changeOrigin: true
			}
		}
	}
});
