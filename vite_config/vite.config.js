/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  Vite 装配                                                                        ║
 * ║                                                                                   ║
 * ║  这里只放插件、别名与 dev / preview 接线；端口、接口地址、静态资源目录等可调项     ║
 * ║  全部在 appConfig.js 的 SETTINGS 里改，vite_config/tools/ 下的启动脚本同样只读那一份。║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { SETTINGS, mainPath, projectRoot as repoRoot, resolveDemoByDir, resolveDemoTarget } from "./tools/settings.mjs";
import { connectHost, normalizeProxyPaths, resolveBackendLang, urlMapPrefix } from "./tools/backend-config.mjs";
/*通用能力全部来自仓库内的构建预设：静态映射 / 缓存头 / base64 外置 / 构建参数 / 接口代理*/
import {
	IMAGE_COMPRESSION,
	escapeRegExp,
	imageOptimizerOptions,
	isFunction,
	isObject,
	isPathInside,
	isString,
	localOnlyUrls,
	normalizeExtensions,
	shearphotobuild,
	shearphotoinlineimages,
	shearphotoserver,
	shearphotostatic,
	shearphotoapiguard
} from "./tools/vite-presets.mjs";

/*保持既有引用路径：脚本与文档里从 vite.config.js 取 SETTINGS 的写法仍然有效*/
export { SETTINGS };

/*高频匹配的正则提到模块级，避免每次模块请求重复创建*/
const BACKSLASH_RE = /\\/g;
const URL_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const HOT_UPDATE_QUERY_RE = /^\?t=\d+$/;
const JS_FILE_RE = /\.m?js$/i;
const HTTP_URL_RE = /^https?:\/\//i;

/*构建钩子返回值：空值不干预，其他非字符串直接报错*/
function hookResultName(name, label) {
	if (name == null || name === "") return undefined;
	if (!isString(name)) throw new Error(label + " 返回值必须是字符串或空：" + name);
	return name;
}
/*构建文件钩子：接线到 manualChunks，file 统一成 / 分隔，返回空则交给打包器自动拆分*/
if (!isFunction(SETTINGS.buildFileHook)) {
	throw new Error("SETTINGS.buildFileHook 必须是函数");
}
function buildFileChunks(file, meta) {
	return hookResultName(SETTINGS.buildFileHook(file.replace(BACKSLASH_RE, "/"), meta), "SETTINGS.buildFileHook");
}
/*构建资源钩子：接线到 assetFileNames，返回空则走既定资源目录布局*/
if (!isFunction(SETTINGS.buildAssetHook)) {
	throw new Error("SETTINGS.buildAssetHook 必须是函数");
}
function buildAssetFileNames(asset) {
	return hookResultName(SETTINGS.buildAssetHook(asset), "SETTINGS.buildAssetHook");
}

/*MAIN_PATH 改到仓库外时也要允许 Vite 读取对应源码与包目录；默认路径不重复加入*/
const allowedRoots = mainPath === repoRoot ? [repoRoot] : [repoRoot, mainPath];

/*URL 映射：SETTINGS.urlMap 只解析一次成绝对路径（目录或单个文件），之后的查找都复用这张表*/
const urlMappings = Object.keys(SETTINGS.urlMap).map(function(source) {
	const target = SETTINGS.urlMap[source];
	const targetIsObject = isObject(target);
	const urlPrefix = urlMapPrefix(target);
	if (!isString(urlPrefix)) {
		throw new Error("SETTINGS.urlMap 的值必须是 URL 字符串或 { url, ext }：" + source);
	}
	const root = path.resolve(mainPath, source);
	let isFile = false;
	try {
		isFile = fs.statSync(root).isFile();
	} catch {
		/*不存在时按目录处理，沿用初始 false*/
	}
	return {
		root: root,
		rootDir: isFile ? "" : root + path.sep,
		urlPrefix: urlPrefix,
		urlDir: isFile ? "" : urlPrefix === "/" ? "/" : urlPrefix + "/",
		isFile: isFile,
		extensions: targetIsObject ? normalizeExtensions(target.ext) : null
	};
});
if (!urlMappings.length) throw new Error("SETTINGS.urlMap 至少要配置一条映射，例如 { \"shearphoto_common/static\": \"/static\" }");
/*文件映射按完整 URL 精确查，目录映射按最长前缀匹配：各拆一张表避免每次请求遍历全部映射*/
const fileMappingsByUrl = new Map();
const directoryMappings = [];
for (const mapping of urlMappings) {
	if (mapping.isFile) {
		fileMappingsByUrl.set(mapping.urlPrefix, mapping);
	} else {
		directoryMappings.push(mapping);
	}
}
directoryMappings.sort(function(a, b) {
	return b.urlPrefix.length - a.urlPrefix.length;
});
const mappingsByRoot = urlMappings.slice().sort(function(a, b) {
	return b.root.length - a.root.length;
});

/*URL 路径 → 映射项：调用方已剥离查询串；文件走 O(1) Map，目录按最长前缀命中，后缀不符返回 null*/
function mappingForUrl(pathname) {
	let mapping = fileMappingsByUrl.get(pathname);
	if (!mapping) {
		for (let i = 0; i < directoryMappings.length; i++) {
			const item = directoryMappings[i];
			if (pathname.startsWith(item.urlDir)) {
				mapping = item;
				break;
			}
		}
	}
	if (!mapping) return null;
	if (mapping.extensions && !mapping.extensions.has(path.extname(pathname).toLowerCase())) return null;
	return mapping;
}

/*磁盘文件（绝对路径）→ 映射项：命中映射文件本身或落在映射目录内，越界返回 null*/
function mappingForFile(file) {
	for (let i = 0; i < mappingsByRoot.length; i++) {
		const item = mappingsByRoot[i];
		if (item.isFile ? item.root === file : file.startsWith(item.rootDir)) return item;
	}
	return null;
}

/*映射项 + 映射后的路径名 → 磁盘绝对路径：文件映射直接返回 root，目录映射拼相对路径*/
function mappingFilePath(mapping, pathname) {
	if (mapping.isFile) return mapping.root;
	const relative = mapping.urlPrefix === "/" ? pathname.slice(1) : pathname.slice(mapping.urlPrefix.length + 1);
	return path.join(mapping.root, relative);
}
/*映射项 + 磁盘文件 → 对外 URL：文件用配置的完整 URL，目录拼上相对路径*/
function mappedFileUrl(mapping, file) {
	if (mapping.isFile) return mapping.urlPrefix;
	const relative = path.relative(mapping.root, file).split(path.sep).join("/");
	return mapping.urlPrefix === "/" ? "/" + relative : mapping.urlPrefix + "/" + relative;
}

/*当前启动的后端（vite_config/tools/start.mjs 通过 shearphoto_backend 传入）：
  host / port / viteProxyPash 复用 vite_config/tools/backend-config.mjs 的解析规则，未配置时跟随全局 backend*/
const activeBackend = process.env.shearphoto_backend || "";
const activeConfig = activeBackend && SETTINGS.backendLang[activeBackend] ?
	resolveBackendLang(SETTINGS, activeBackend, mainPath) : null;
const backendTarget = activeConfig ?
	"http://" + connectHost(activeConfig.host) + ":" + activeConfig.port :
	"http://" + connectHost(SETTINGS.backend.host) + ":" + SETTINGS.backend.port;
/*backend.isProxy === false 时 Vite 端不做代理：viteProxyPash 与 viteProxy 全部无效*/
const proxyEnabled = SETTINGS.backend.isProxy !== false;
/*接口代理前缀：当前启动后端解析出的 viteProxyPash（backendLang 优先，未写跟随全局）；字符串或数组都支持*/
const proxyPaths = proxyEnabled
	? activeConfig
		? activeConfig.viteProxyPash
		: normalizeProxyPaths(SETTINGS.backend.viteProxyPash)
	: [];
/*核心脚本地址来自 SETTINGS.coreJsUrl：目录部分用于在 urlMap 里认出核心目录，文件名不参与映射*/
const coreUrlPrefix = path.posix.dirname(SETTINGS.coreJsUrl);
if (!urlMappings.some(function(item) { return item.urlPrefix === coreUrlPrefix; })) {
	throw new Error("SETTINGS.urlMap 里缺少核心目录映射：urlPrefix 需要等于 " + coreUrlPrefix);
}
/*npm 包产物：演示站构建时从这里拿核心 js / 核心 css / 插件，与 npm install shearphoto 的新用户一致*/
const packageDistRoot = path.resolve(mainPath, SETTINGS.packageDist);
const packageDistCss = path.join(packageDistRoot, "chunks/css/shearphoto.css");
/*SETTINGS.coreCssUrl 反查仓库里的源码 CSS：dev 下 shearphoto/shearphoto.css 指向它*/
const coreCssMapping = mappingForUrl(SETTINGS.coreCssUrl);
if (!coreCssMapping) {
	throw new Error("SETTINGS.urlMap 里找不到核心样式映射：" + SETTINGS.coreCssUrl);
}
const coreCssSource = mappingFilePath(coreCssMapping, SETTINGS.coreCssUrl);

/*前端相关路径：按演示应用解析构建复制项、包入口、npm 包入口与路径别名*/
function createFrontendPaths(demo, hasPackage) {
	const frontendRoot = path.resolve(mainPath, demo.pash);
	const distRoot = path.resolve(frontendRoot, "dist");
	const copyItems = [].concat(SETTINGS.copyPaths).map(function(item) {
		const itemIsObject = isObject(item);
		const from = itemIsObject ? item.from : item;
		const to = (itemIsObject && item.to) || path.basename(from);
		return {
			source: path.resolve(mainPath, from),
			target: path.join(distRoot, to),
			isZip: itemIsObject && item.isZip === true
		};
	});
	let packageEntry = null;
	let packageDistEntry = null;
	let npmPackageEntry = null;
	let npmPackageCss = null;
	if (hasPackage) {
		packageEntry = path.resolve(mainPath, demo.packageEntry);
		packageDistEntry = path.join(packageDistRoot, demo.packageDistFile);
		const requireFromApp = createRequire(path.join(frontendRoot, "package.json"));
		const resolveNpmPackage = function(spec, fallback) {
			try {
				return requireFromApp.resolve(spec);
			} catch {
				return path.join(mainPath, "node_modules/shearphoto-npm", fallback);
			}
		};
		npmPackageEntry = resolveNpmPackage(demo.npmEntrySpec, "dist/" + demo.packageDistFile);
		npmPackageCss = resolveNpmPackage("shearphoto-npm/shearphoto.css", "dist/chunks/css/shearphoto.css");
	}
	const aliasEntries = Object.keys(SETTINGS.alias).map(function(target) {
		const name = SETTINGS.alias[target];
		return {
			/*按“别名 + /”前缀匹配：@img/ 命中 @img，@/ 命中 @，两者互不抢*/
			find: new RegExp("^" + escapeRegExp(name) + "/"),
			replacement: path.resolve(frontendRoot, target) + "/"
		};
	});
	return {
		frontendRoot: frontendRoot,
		distRoot: distRoot,
		copyItems: copyItems,
		packageEntry: packageEntry,
		packageDistEntry: packageDistEntry,
		npmPackageEntry: npmPackageEntry,
		npmPackageCss: npmPackageCss,
		aliasEntries: aliasEntries
	};
}

/*复制单个文件：isZip 为 true 时图片按构建规则无损压缩，失败或压完更大时回退原图，不阻断构建；
  isZip 为 false 时直接原样复制*/
async function copyFileWithImages(sharp, source, target, isZip) {
	const rule = isZip ? IMAGE_COMPRESSION[path.extname(source).toLowerCase()] : null;
	if (rule) {
		try {
			const output = await sharp(source)[rule[0]](rule[1]).toBuffer();
			/*已压过的 JPEG 用 quality 100 重编码会膨胀，只采用更小的结果*/
			if (output.length < fs.statSync(source).size) {
				fs.writeFileSync(target, output);
				return;
			}
		} catch {
			/*压缩失败走下面的原图复制*/
		}
	}
	fs.copyFileSync(source, target);
}

/*复制目录：递归保持目录结构，文件走同一套压缩 / 复制规则*/
async function copyDirWithImages(sharp, from, to, isZip) {
	fs.mkdirSync(to, { recursive: true });
	await Promise.all(fs.readdirSync(from, { withFileTypes: true }).map(function(entry) {
		const source = path.join(from, entry.name);
		const target = path.join(to, entry.name);
		return entry.isDirectory() ?
			copyDirWithImages(sharp, source, target, isZip) :
			copyFileWithImages(sharp, source, target, isZip);
	}));
}

/*构建复制：来源是单个文件时只复制该文件，是目录时递归复制目录内容*/
async function copyAsset(sharp, source, target, isZip) {
	if (fs.statSync(source).isFile()) {
		fs.mkdirSync(path.dirname(target), { recursive: true });
		await copyFileWithImages(sharp, source, target, isZip);
		return;
	}
	await copyDirWithImages(sharp, source, target, isZip);
}

/*旧版 node_modules 正式包仍按同目录固定文件名加载插件，切换 npm 包模式时补齐；
  工作区包产物已经由 Vite 资源图自动输出带 hash 的真实文件，不再重复复制固定文件*/
const PLUGIN_RUNTIME_FILES = ["shearphoto-effects.js", "shearphoto-gif.js", "shearphoto-heic.js"];
function copyPluginRuntimeFiles(sourceDir, targetDir) {
	fs.mkdirSync(targetDir, { recursive: true });
	PLUGIN_RUNTIME_FILES.forEach(function(name) {
		fs.copyFileSync(path.join(sourceDir, name), path.join(targetDir, name));
	});
}

/*构建时把 copyPaths 配置的目录 / 文件复制进产物；npm 包模式再补齐旧包依赖的固定运行时文件*/
function packageDemoAssets(sharp, pluginRuntime, copyItems) {
	return {
		name: "shearphoto-package-assets",
		apply: "build",
		closeBundle: async function() {
			await Promise.all(copyItems.map(function(item) {
				return copyAsset(sharp, item.source, item.target, item.isZip);
			}));
			if (pluginRuntime) copyPluginRuntimeFiles(pluginRuntime.source, pluginRuntime.target);
		}
	};
}

/*开发期短路径：SETTINGS.urlMap 里映射的目录或文件，模块 URL 直接是指定前缀/路径，不暴露 /@fs 机器路径*/
function urlMapPlugin() {
	/*importer 可能是 /@fs 路径，也可能是已经改写过的短路径，统一还原成磁盘路径*/
	function diskPathOf(url) {
		if (url.indexOf("/@fs/") === 0) return url.slice(4);
		const mapping = mappingForUrl(url);
		if (!mapping) return url;
		return mappingFilePath(mapping, url);
	}
	/*模块自身请求与热更新时间戳直接走短路径；?raw / ?url / ?worker / ?inline 等特殊查询交给 Vite 原生链路*/
	function isModuleQuery(query) {
		return !query || HOT_UPDATE_QUERY_RE.test(query);
	}
	return {
		name: "shearphoto-url-map",
		apply: "serve",
		enforce: "pre",
		resolveId: function(id, importer) {
			if (!id || !isString(id) || !isString(importer) || id.charAt(0) === "\0" || URL_SCHEME_RE.test(id)) return null;
			const queryIndex = id.indexOf("?");
			const query = queryIndex < 0 ? "" : id.slice(queryIndex);
			const pathname = queryIndex < 0 ? id : id.slice(0, queryIndex);
			/*已经是映射后的短路径：普通模块与热更新请求直接接管，不再参与二次解析*/
			const mappedUrl = mappingForUrl(pathname);
			if (mappedUrl) {
				if (isModuleQuery(query)) return id;
				const mappedFile = mappingFilePath(mappedUrl, pathname);
				return mappedFile + query;
			}
			const diskFile = path.resolve(path.dirname(diskPathOf(importer.split("?")[0])), pathname);
			/*只改脚本模块：CSS / 图片等资源必须留给 Vite 处理，直接走静态目录会变成裸文件*/
			if (!JS_FILE_RE.test(diskFile)) return null;
			const mapping = mappingForFile(diskFile);
			if (!mapping) return null;
			/*保留查询串：普通模块映射成短路径，Vite 特殊查询返回真实文件路径交给原生插件*/
			if (!isModuleQuery(query)) return diskFile + query;
			return mappedFileUrl(mapping, diskFile) + query;
		},
		load: function(id) {
			const pathname = id.split("?")[0];
			const mapping = mappingForUrl(pathname);
			if (!mapping) return null;
			const file = mappingFilePath(mapping, pathname);
			/*防目录越界：与静态映射保持同一条边界规则*/
			if (!isPathInside(mapping.root, file)) return null;
			try {
				return fs.readFileSync(file, "utf8");
			} catch {
				return null;
			}
		}
	};
}

/*截图接口代理：按当前生效的 viteProxyPash 前缀原样转发到当前后端；
  viteProxy 按 { 要代理的完整地址: Vite 出口地址 } 追加/覆盖路由：同源地址仅当前后端完整接口地址匹配时生效，
  其他地址始终生效。dev 与 preview 共用*/
const proxyRoutes = shearphotoserver({
	proxy: {
		target: backendTarget,
		viteProxyPash: proxyPaths
	}
}).proxy;
const guardPaths = proxyPaths.slice();
if (proxyEnabled) {
	const viteProxyKeys = Object.keys(SETTINGS.viteProxy);
	if (viteProxyKeys.length) {
		/*同源判断与当前后端完整地址只算一次，循环内复用*/
		const localOrigin = new URL(backendTarget).origin;
		const activeBackendUrls = new Set();
		for (let i = 0; i < proxyPaths.length; i++) {
			activeBackendUrls.add(new URL(proxyPaths[i], backendTarget).href);
		}
		/*无路由后端的真实接口就是入口页面文件（如 aspx 的 shearphotoupload.aspx）：entry 路径也作为当前后端地址参与同源匹配*/
		if (activeConfig && activeConfig.entry) {
			activeBackendUrls.add(new URL("/" + activeConfig.entry.replace(/^\/+/, ""), backendTarget).href);
		}
		viteProxyKeys.forEach(function(backendPath) {
			if (!HTTP_URL_RE.test(backendPath)) {
				throw new Error("SETTINGS.viteProxy 的键必须是完整地址（http:// 或 https://）：" + backendPath);
			}
			const url = new URL(backendPath);
			if (url.origin === localOrigin && !activeBackendUrls.has(url.href)) return;
			/*followRedirects：目标站返回 301/302（如 http → https）时由 Vite 内部跟随，浏览器地址保持在本地代理路径，
			  不会像默认行为那样把 Location 透传给浏览器导致地址栏跳到目标站*/
			const route = { target: url.origin, changeOrigin: true, followRedirects: true };
			route.rewrite = function(requestPath) {
				const queryIndex = requestPath.indexOf("?");
				const requestSearch = queryIndex >= 0 ? requestPath.slice(queryIndex) : "";
				return url.pathname + (url.search || requestSearch);
			};
			const proxyPath = SETTINGS.viteProxy[backendPath];
			proxyRoutes[proxyPath] = route;
			if (url.origin === localOrigin && guardPaths.indexOf(proxyPath) < 0) guardPaths.push(proxyPath);
		});
	}
}

/*插件与 vite 本身按需加载：vite_config/tools/ 下的启动脚本只读 SETTINGS，不会拖起整套构建依赖*/
async function createDemoConfig(configEnv, demo) {
	const target = demo.name;
	const framework = demo.framework;
	const hasPackage = demo.hasPackage;
	const useNpmPackage = demo.useNpmPackage;
	const paths = createFrontendPaths(demo, hasPackage);
	const build = configEnv.command === "build";
	/*包来源由当前项目的 isGet_Node_modules 控制；无包项目不走包校验*/
	if (hasPackage) {
		if (useNpmPackage) {
			if (!fs.existsSync(paths.npmPackageEntry)) {
				throw new Error("找不到 node_modules 里的 shearphoto 正式包（shearphoto-npm）：" + paths.npmPackageEntry +
					"，请先在仓库根目录执行 npm ci");
			}
		} else if (build && !fs.existsSync(paths.packageDistEntry)) {
			/*构建必须消费 npm 包产物：包还没构出来时直接报错，避免演示站又退回源码打包*/
			throw new Error("找不到 npm 包构建产物：" + paths.packageDistEntry + "，请先执行 npm run build:lib");
		}
	}
	const { defineConfig } = await import("vite");
	let frameworkPlugin = null;
	const frameworkModules = { vue: "@vitejs/plugin-vue", react: "@vitejs/plugin-react" };
	if (framework === "vue" || framework === "react") {
		/*按需加载，避免未安装对应框架插件的项目在 Vite 解析配置时报缺包警告*/
		frameworkPlugin = (await import(frameworkModules[framework])).default;
	} else if (framework !== "none") {
		throw new Error("SETTINGS.profileConf." + target + ".framework 只支持 vue / react / none");
	}
	/*sharp 与图片优化插件只在构建期使用：dev / preview 不加载构建专用依赖*/
	const buildPlugins = [];
	if (build) {
		const sharp = (await import("sharp")).default;
		const imageOptimizer = (await import("vite-plugin-image-optimizer")).ViteImageOptimizer;
		const pluginRuntime = useNpmPackage ? {
			source: path.join(path.dirname(paths.npmPackageEntry), "chunks", SETTINGS.pluginName),
			target: path.join(paths.distRoot, SETTINGS.jsDir, SETTINGS.pluginName)
		} : null;
		buildPlugins.push(
			packageDemoAssets(sharp, pluginRuntime, paths.copyItems),
			imageOptimizer(imageOptimizerOptions(path.resolve(mainPath, SETTINGS.imageCacheDir)))
		);
	}
	const packageAliases = [];
	if (hasPackage) {
		const packageRuntimeEntry = useNpmPackage ? paths.npmPackageEntry : build ? paths.packageDistEntry : paths.packageEntry;
		packageAliases.push({
			find: framework === "react" ? /^shearphoto\/react$/ : /^shearphoto$/,
			replacement: packageRuntimeEntry
		}, {
			find: /^shearphoto\/shearphoto\.css$/,
			replacement: useNpmPackage ? paths.npmPackageCss : build ? packageDistCss : coreCssSource
		});
	}

	return defineConfig({
		/*显式根目录：配置文件在 vite_config/ 下，Vite 仍以对应演示应用目录作为 root / dist 基准*/
		root: paths.frontendRoot,
		/*单入口但没有 history 路由：不存在的 html / 路径直接 404，不回落 index.html*/
		appType: "mpa",
		/*资源前缀取 SETTINGS.base：构建用相对路径，dist 放子目录也能打开；dev 固定 "/"*/
		base: build ? SETTINGS.base : "/",
		/*public 不启用 Vite 特殊 publicDir 机制：仅作为普通源码目录被 @img 别名引用；
		  favicon 与 index.html 同级、按相对路径处理，运行时模块与相册来自仓库源码*/
		publicDir: false,
		plugins: [
			/*dev 下按 SETTINGS.urlMap 把模块 URL 改成配置的前缀，不暴露本机 /@fs 路径*/
			urlMapPlugin(),
			/*后端未启动时由守护中间件直接响应接口探测，避免控制台刷 Vite 代理连接错误*/
			shearphotoapiguard({ target: backendTarget, viteProxyPash: guardPaths }),
			...(frameworkPlugin ? [frameworkPlugin()] : []),
			/*SETTINGS.urlMap 逐条挂载成静态目录或单文件：截图在 /static/file 下，越界文件一律拒绝*/
			...urlMappings.map(function(mapping) {
				return shearphotostatic({
					sourceDir: mapping.root,
					urlPrefix: mapping.urlPrefix,
					extensions: mapping.extensions
				});
			}),
			/*构建后把 CSS / HTML / JS 里残留的 base64 图片还原成独立文件（产物 static/images/ 目录）*/
			shearphotoinlineimages({ imageDir: SETTINGS.imageDir }),
			/*通配监听时打印本机地址与真实局域网地址，过滤 VPN / 虚拟网卡的 Network 行；指定 host 时只打印该地址*/
			localOnlyUrls(),
			/*构建专用插件：示例图片/相册复制、npm 包固定运行时文件补齐、产物图片无损压缩*/
			...buildPlugins
		],
		resolve: {
			/*包来源：当前项目 isGet_Node_modules=true 用 node_modules 正式包；false 时 build 用工作区包产物、dev 用工作区源码（热更新）*/
			alias: [
				...packageAliases,
				/*源码与图片短路径：路径在 SETTINGS.alias 里改（默认 public/img → @img，相对前端目录）*/
				...paths.aliasEntries
			],
			/*示例和 npm 包共用同一份框架运行时，避免打包出两个实例*/
			dedupe: demo.dedupe || []
		},
		/*产物布局：dist/index.html + favicon.ico / apple-touch-icon.png（copyPaths 复制），
		  JS / CSS / 图片统一收进 dist/static/：static/js/（入口 index-<hash>.js 与核心 chunk）、
		  static/js/shearphoto-plugin/（特效 / GIF / HEIC 运行时 chunk、*-worker.js 与 lang/ 语言包）、
		  static/css/、static/images/；CSS 名同样是 index-<hash>.css*/
		build: Object.assign(shearphotobuild({
			jsDir: SETTINGS.jsDir,
			cssDir: SETTINGS.cssDir,
			imageDir: SETTINGS.imageDir,
			pluginName: SETTINGS.pluginName,
			fontDir: SETTINGS.fontDir,
			langDir: SETTINGS.jsDir + "/" + SETTINGS.pluginName + "/lang",
			/*带本地 npm 包的项目消费已带 hash 的预构建文件，不再叠一层；无包项目仍按 [name]-[hash] 生成缓存安全文件名*/
			chunkName: hasPackage ? "[name]" : "[name]-[hash]",
			/*hookConfig.js 的构建文件钩子：决定某模块进入哪个 chunk，返回空则由打包器默认拆分*/
			manualChunks: buildFileChunks,
			/*hookConfig.js 的构建资源钩子：决定 CSS / 图片等资源的输出路径，返回空走既定目录布局*/
			assetHook: buildAssetFileNames
		}), {
			cssCodeSplit: SETTINGS.cssCodeSplit
		}),
		/*dev 依赖预构建只认显式 include：扫描器会把核心的 /js/... 短路径当文件解析而报错，
		  跳过自动发现后，框架运行时仍会正常预构建*/
		optimizeDeps: {
			noDiscovery: true,
			include: demo.optimizeDeps || []
		},
		server: {
			host: SETTINGS.profileDev.host,
			/*关闭跨域响应头，降低 dev server 被其他网站读取的风险*/
			cors: false,
			port: SETTINGS.profileDev.port,
			strictPort: SETTINGS.profileDev.strictPort,
			fs: {
				/*允许读取仓库内的 npm 包源码与静态目录（都在应用目录之外）*/
				allow: allowedRoots,
				/*dev 下只开放前端资源：后端源码不得通过 /@fs 读取；核心与插件是浏览器代码，正常开放*/
				deny: ["**/shearphoto_common/server/**"]
			},
			proxy: proxyRoutes
		},
		preview: {
			host: SETTINGS.profileDist.host,
			port: SETTINGS.profileDist.port,
			strictPort: SETTINGS.profileDist.strictPort,
			/*预览同样提供静态资源和截图接口，保证构建产物可完整验收*/
			proxy: proxyRoutes
		}
	});
}

/*Vite 在前端应用目录内启动（独立命令与 start.mjs 都如此），按运行目录匹配 profileConf 中任意项目；其它目录用 profileTarget*/
export default async function config(configEnv) {
	return createDemoConfig(configEnv, resolveDemoByDir(process.cwd()) || resolveDemoTarget());
}
