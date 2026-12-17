/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  Vite 装配                                                                        ║
 * ║                                                                                   ║
 * ║  这里只放插件、别名与 dev / preview 接线；端口、接口地址、静态资源目录等可调项     ║
 * ║  全部在 settings.js 的 SETTINGS 里改，tools/ 下的启动脚本同样只读那一份。          ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { SETTINGS } from "./settings.js";
/*通用能力全部来自仓库内的构建预设：静态映射 / 缓存头 / base64 外置 / 构建参数 / 接口代理*/
import {
	imageOptimizerOptions,
	localOnlyUrls,
	shearphotoBuild,
	shearphotoInlineImages,
	shearphotoServer,
	shearphotoStatic
} from "../../tools/vite-presets.mjs";

/*保持既有引用路径：脚本与文档里从 vite.config.js 取 SETTINGS 的写法仍然有效*/
export { SETTINGS };

const appRoot = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(appRoot, "../..");

/*urlMap 访问后缀：支持字符串数组或 Set，统一转成带点的小写 Set；空值表示不限制*/
function normalizeExtensions(value) {
	if (!value) return null;
	const list = value instanceof Set ? Array.from(value) : (Array.isArray(value) ? value : []);
	const normalized = list.map(function(item) {
		const ext = String(item || "").trim().toLowerCase();
		return ext && ext.charAt(0) !== "." ? "." + ext : ext;
	}).filter(Boolean);
	return normalized.length ? new Set(normalized) : null;
}

/*urlMap 物理路径基准目录：相对仓库根目录或绝对路径，默认项目根目录*/
const urlMapRoot = path.resolve(repoRoot, SETTINGS.urlMapRoot || ".");

/*URL 映射：SETTINGS.urlMap 只解析一次成绝对路径（目录或单个文件），之后的查找都复用这张表*/
const urlMappings = Object.keys(SETTINGS.urlMap).map(function(source) {
	const target = SETTINGS.urlMap[source];
	const isObject = !!target && typeof target === "object";
	const urlPrefix = isObject ? target.url : target;
	if (typeof urlPrefix !== "string") {
		throw new Error("SETTINGS.urlMap 的值必须是 URL 字符串或 { url, ext }：" + source);
	}
	const root = path.resolve(urlMapRoot, source);
	let isFile = false;
	try {
		isFile = fs.statSync(root).isFile();
	} catch (err) {
		isFile = false;
	}
	return {
		root: root,
		urlPrefix: urlPrefix,
		isFile: isFile,
		extensions: isObject ? normalizeExtensions(target.ext) : null
	};
});
if (!urlMappings.length) throw new Error("SETTINGS.urlMap 至少要配置一条映射，例如 { \"shearphoto_common/static\": \"/static\" }");
/*两套排序各配一个场景：按 URL 路径查（/image/shearphoto-photo 先于 /image），按物理路径查（子文件/子目录先于父目录）*/
const mappingsByPrefix = urlMappings.slice().sort(function(a, b) {
	return b.urlPrefix.length - a.urlPrefix.length;
});
const mappingsByRoot = urlMappings.slice().sort(function(a, b) {
	return b.root.length - a.root.length;
});

/*URL → 映射项：目录按最长前缀命中，文件按完整 URL 精确命中；配置了后缀限制时后缀不符也返回 null*/
function mappingForUrl(url) {
	const pathname = String(url || "").split("?")[0];
	const mapping = mappingsByPrefix.find(function(item) {
		if (item.isFile) return pathname === item.urlPrefix;
		return pathname.indexOf(item.urlPrefix + "/") === 0;
	}) || null;
	if (mapping && mapping.extensions && !mapping.extensions.has(path.extname(pathname).toLowerCase())) return null;
	return mapping;
}

/*磁盘文件 → 映射项：命中映射文件本身或落在映射目录内，越界返回 null*/
function mappingForFile(file) {
	const target = path.resolve(file);
	return mappingsByRoot.find(function(item) {
		if (item.isFile) return item.root === target;
		const relative = path.relative(item.root, target);
		return relative && relative.indexOf("..") !== 0 && !path.isAbsolute(relative);
	}) || null;
}

/*映射项 + 磁盘文件 → 对外 URL：文件用配置的完整 URL，目录拼上相对路径*/
function mappedFileUrl(mapping, file) {
	if (mapping.isFile) return mapping.urlPrefix;
	return mapping.urlPrefix + "/" + path.relative(mapping.root, file).split(path.sep).join("/");
}

const backendTarget = "http://" + SETTINGS.backend.host + ":" + SETTINGS.backend.port;
/*核心脚本地址来自 SETTINGS.coreJsUrl：目录部分用于在 urlMap 里认出核心目录，文件名不参与映射*/
const coreUrlPrefix = path.posix.dirname(SETTINGS.coreJsUrl);
if (!urlMappings.some(function(item) { return item.urlPrefix === coreUrlPrefix; })) {
	throw new Error("SETTINGS.urlMap 里缺少核心目录映射：urlPrefix 需要等于 " + coreUrlPrefix);
}
const pluginOutName = path.basename(SETTINGS.pluginPath);
/*示例图片目录：配置里是相对仓库根的路径，可写字符串或 { path, out }；产物落在 dist/<out 或目录名>*/
const demoImages = [].concat(SETTINGS.imagesPath).map(function(item) {
	const isObject = typeof item !== "string";
	const source = isObject ? item.path : item;
	return {
		root: path.resolve(repoRoot, source),
		outName: (isObject && item.out) || path.basename(source)
	};
});
const packageEntry = path.resolve(repoRoot, SETTINGS.packageEntry);
/*npm 包产物：演示站构建时从这里拿核心 js / 核心 css / 插件，与 npm install shearphoto 的新用户一致*/
const packageDistRoot = path.resolve(repoRoot, SETTINGS.packageDist);
const packageDistEntry = path.join(packageDistRoot, "shearphoto-vue.js");
const packageDistCss = path.join(packageDistRoot, "chunks/css/shearphoto.css");
/*npm 模式：消费 apps/shearphoto 依赖里的正式包 shearphoto-npm（npm:shearphoto@x.y.z），
  普通 npm install 就会装好，与工作区 packages/shearphoto 互不影响*/
const requireFromApp = createRequire(path.join(appRoot, "package.json"));
function resolveNpmPackage(spec, fallback) {
	try {
		return requireFromApp.resolve(spec);
	} catch {
		return path.join(appRoot, "node_modules/shearphoto-npm", fallback);
	}
}
const npmPackageEntry = resolveNpmPackage("shearphoto-npm", "dist/shearphoto-vue.js");
const npmPackageCss = resolveNpmPackage("shearphoto-npm/shearphoto.css", "dist/chunks/css/shearphoto.css");
/*SETTINGS.coreCssUrl 反查仓库里的源码 CSS：dev 下 shearphoto/shearphoto.css 指向它*/
const coreCssMapping = mappingForUrl(SETTINGS.coreCssUrl);
const coreCssSource = coreCssMapping ?
	path.join(coreCssMapping.root, SETTINGS.coreCssUrl.slice(coreCssMapping.urlPrefix.length + 1)) : "";
/*路径别名来自 SETTINGS.alias：键是别名，值是相对应用目录的路径；模板 / 脚本里写 <别名>/<文件>*/
const ALIAS_ESCAPE_RE = /[.*+?^${}()|[\]\\]/g;
const aliasEntries = Object.keys(SETTINGS.alias || {}).map(function(name) {
	return {
		/*按“别名 + /”前缀匹配：@img/ 命中 @img，@/ 命中 @，两者互不抢*/
		find: new RegExp("^" + name.replace(ALIAS_ESCAPE_RE, "\\$&") + "/"),
		replacement: path.resolve(appRoot, SETTINGS.alias[name]) + "/"
	};
});

/*构建期图片压缩表：扩展名 → [sharp 方法, 压缩参数]，新增格式只补一行；不在表里的原样复制。
  PNG 最高压缩、JPEG quality 100 + 4:4:4、WebP / AVIF lossless，都是视觉无损*/
const IMAGE_COMPRESSION = {
	".png": ["png", { compressionLevel: 9, effort: 10 }],
	".jpg": ["jpeg", { quality: 100, chromaSubsampling: "4:4:4" }],
	".jpeg": ["jpeg", { quality: 100, chromaSubsampling: "4:4:4" }],
	".webp": ["webp", { lossless: true }],
	".avif": ["avif", { lossless: true }]
};

/*逐文件复制并压缩：目标目录结构与来源一致；单张压缩失败或压完更大时回退原图，不阻断构建*/
async function copyImages(sharp, sourceRoot, destRoot) {
	async function walk(from, to) {
		fs.mkdirSync(to, { recursive: true });
		for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
			const source = path.join(from, entry.name);
			const target = path.join(to, entry.name);
			if (entry.isDirectory()) {
				await walk(source, target);
				continue;
			}
			const rule = IMAGE_COMPRESSION[path.extname(entry.name).toLowerCase()];
			if (rule) {
				try {
					const output = await sharp(source)[rule[0]](rule[1]).toBuffer();
					/*已压过的 JPEG 用 quality 100 重编码会膨胀，只采用更小的结果*/
					if (output.length < fs.statSync(source).size) {
						fs.writeFileSync(target, output);
						continue;
					}
				} catch {
					/*压缩失败走下面的原图复制*/
				}
			}
			fs.copyFileSync(source, target);
		}
	}
	await walk(sourceRoot, destRoot);
}

/*示例图片（含相册）构建时复制进产物：静态目录 = 示例图 + 相册，两者同一套复制 / 压缩规则*/
function packageDemoAssets(sharp) {
	const distRoot = path.join(appRoot, "dist");
	return {
		name: "shearphoto-package-assets",
		apply: "build",
		closeBundle: async function() {
			for (const item of demoImages) {
				await copyImages(sharp, item.root, path.join(distRoot, item.outName));
			}
		}
	};
}

/*开发期短路径：SETTINGS.urlMap 里映射的目录，模块 URL 直接是指定前缀（/js/...），不暴露 /@fs 机器路径*/
function urlMapPlugin() {
	/*importer 目录与“importer + 模块”的解析结果都缓存：热更新时同一批 import 不再重复 path.resolve 与前缀扫描*/
	const importerDirs = new Map();
	const resolved = new Map();
	function importerDir(importer) {
		let dir = importerDirs.get(importer);
		if (dir === undefined) {
			/*importer 可能是 /@fs 路径，也可能是已经改写过的短路径，统一还原成磁盘路径*/
			let file = importer.split("?")[0];
			if (file.indexOf("/@fs/") === 0) file = file.slice(4);
			dir = path.dirname(file);
			importerDirs.set(importer, dir);
		}
		return dir;
	}
	return {
		name: "shearphoto-url-map",
		apply: "serve",
		enforce: "pre",
		resolveId: function(id, importer) {
			if (!importer || !id || id.charAt(0) === "\0" || /^[a-z][a-z0-9+.-]*:/i.test(id)) return null;
			/*已经是映射后的短路径：直接接管，不再参与二次解析*/
			if (mappingForUrl(id)) return id;
			const key = importer + "\0" + id;
			if (resolved.has(key)) return resolved.get(key);
			const file = path.resolve(importerDir(importer), id.split("?")[0]);
			const mapping = /\.m?js$/i.test(file) ? mappingForFile(file) : null;
			/*只改脚本模块：CSS / 图片等资源必须留给 Vite 处理，直接走静态目录会变成裸文件*/
			const next = mapping ? mappedFileUrl(mapping, file) : null;
			resolved.set(key, next);
			return next;
		},
		load: function(id) {
			const mapping = mappingForUrl(id);
			if (!mapping) return null;
			const pathname = String(id || "").split("?")[0];
			const file = mapping.isFile ? mapping.root : path.join(mapping.root, pathname.slice(mapping.urlPrefix.length + 1));
			return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
		}
	};
}

/*aspx-dev（Windows + IIS Express）时，统一接口地址重写到 WebForms 页面；其它后端不受影响*/
const aspxPage = process.env.SHEARPHOTO_ASPX === "1" ? SETTINGS.backend.aspxPage : null;

/*截图接口代理：统一接口地址 + 兼容旧地址，dev 与 preview 共用*/
const screenshotProxy = shearphotoServer({
	proxy: {
		target: backendTarget,
		apiPath: SETTINGS.backend.apiPath,
		legacyPath: SETTINGS.backend.legacyPath
	},
	rewrite: aspxPage ? function() { return aspxPage; } : null
}).proxy;

/*插件与 vite 本身按需加载：tools/ 下的启动脚本只读 SETTINGS，不会拖起整套构建依赖*/
export default async function config(configEnv) {
	const build = !!configEnv && configEnv.command === "build";
	/*包来源开关：vite --mode npm 走 apps/shearphoto 依赖的正式包 shearphoto-npm，其余 mode 走工作区源码 / 构建产物*/
	const useNpmPackage = !!configEnv && configEnv.mode === "npm";
	if (useNpmPackage) {
		if (!fs.existsSync(npmPackageEntry)) {
			throw new Error("找不到 npm 安装的 shearphoto（shearphoto-npm）：" + npmPackageEntry +
				"，请先在仓库根目录执行 npm install");
		}
	} else if (build && !fs.existsSync(packageDistEntry)) {
		/*构建必须消费 npm 包产物：包还没构出来时直接报错，避免演示站又退回源码打包*/
		throw new Error("找不到 npm 包构建产物：" + packageDistEntry + "，请先执行 npm run build:lib");
	}
	const { defineConfig } = await import("vite");
	const { default: vue } = await import("@vitejs/plugin-vue");
	const { ViteImageOptimizer } = await import("vite-plugin-image-optimizer");
	/*sharp 只在构建期复制图片时用：dev / preview 不加载这个原生模块*/
	const sharp = build ? (await import("sharp")).default : null;

	return defineConfig({
		/*单入口但没有 history 路由：不存在的 html / 路径直接 404，不回落 index.html*/
		appType: "mpa",
		/*资源前缀取 SETTINGS.base：构建用相对路径，dist 放子目录也能打开；dev 固定 "/"*/
		base: build ? SETTINGS.base : "/",
		/*没有 public 目录：favicon 与 index.html 同级、按相对路径被 Vite 处理；运行时模块与相册来自仓库源码*/
		publicDir: false,
		plugins: [
			/*dev 下按 SETTINGS.urlMap 把模块 URL 改成配置的前缀，不暴露本机 /@fs 路径*/
			urlMapPlugin(),
			vue(),
			/*SETTINGS.urlMap 逐条挂载成静态目录或单文件：截图在 /static/file 下，越界文件一律拒绝*/
			...urlMappings.map(function(mapping) {
				return shearphotoStatic({
					sourceDir: mapping.root,
					urlPrefix: mapping.urlPrefix,
					extensions: mapping.extensions
				});
			}),
			/*构建后把 CSS / HTML / JS 里残留的 base64 图片还原成独立文件（产物 image/ 目录）*/
			shearphotoInlineImages({ imageDir: "image" }),
			/*控制台只打印本机地址，不列出 VPN / 虚拟网卡的 Network 行*/
			localOnlyUrls(),
			/*构建时把示例图片与相册复制到产物根*/
			...(build ? [packageDemoAssets(sharp)] : []),
			/*产物图片无损压缩；缓存目录取 SETTINGS.imageCacheDir*/
			ViteImageOptimizer(imageOptimizerOptions(path.join(repoRoot, SETTINGS.imageCacheDir)))
		],
		resolve: {
			/*包来源三档：npm 模式 = 正式包产物；build = 工作区包产物；dev = 工作区源码（热更新）*/
			alias: [
				{
					find: /^shearphoto$/,
					replacement: useNpmPackage ? npmPackageEntry : build ? packageDistEntry : packageEntry
				},
				{
					find: /^shearphoto\/shearphoto\.css$/,
					replacement: useNpmPackage ? npmPackageCss : build ? packageDistCss : coreCssSource
				},
				/*源码与图片短路径：路径在 SETTINGS.alias 里改（默认 @img → public/img）*/
				...aliasEntries
			],
			/*示例和 npm 包共用同一份 Vue，避免打包出两个实例*/
			dedupe: ["vue"]
		},
		/*产物布局：dist/index.html + favicon.ico、js/（入口 index-<hash>.js，shearphoto-plugin 含 lang）、css/、image/；CSS 名同样是 index-<hash>.css*/
		build: shearphotoBuild({
			jsDir: "js",
			cssDir: "css",
			imageDir: "image",
			pluginName: pluginOutName,
			langDir: "js/" + pluginOutName + "/lang",
			/*核心与插件来自 npm 包产物，文件名本身已带包构建 hash，不再叠一层*/
			chunkName: "[name]"
		}),
		/*dev 依赖预构建只认显式 include：扫描器会把核心的 /js/... 短路径当文件解析而报错，
		  跳过自动发现后，vue 仍会正常预构建*/
		optimizeDeps: {
			noDiscovery: true,
			include: ["vue"]
		},
		server: {
			host: SETTINGS.frontend.host,
			/*关闭跨域响应头，降低 dev server 被其他网站读取的风险*/
			cors: false,
			port: SETTINGS.frontend.port,
			strictPort: SETTINGS.frontend.strictPort,
			fs: {
				/*允许读取仓库内的 npm 包源码与静态目录（都在应用目录之外）*/
				allow: [repoRoot],
				/*dev 下只开放前端资源：后端源码不得通过 /@fs 读取；核心与插件是浏览器代码，正常开放*/
				deny: ["**/shearphoto_common/server/**"]
			},
			proxy: screenshotProxy
		},
		preview: {
			host: SETTINGS.preview.host,
			port: SETTINGS.preview.port,
			strictPort: SETTINGS.preview.strictPort,
			/*预览同样提供静态资源和截图接口，保证构建产物可完整验收*/
			proxy: screenshotProxy
		}
	});
}
