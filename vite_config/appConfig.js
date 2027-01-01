/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  手动设置项  SETTINGS                                                               ║
 * ║                                                                                    ║
 * ║  端口、接口路径、静态资源目录、各后端运行目录都只改这里；npm 包相关设置在                     ║
 * ║  packageConfig.js，构建钩子在 hookConfig.js（都自动合并进 SETTINGS）。                     ║
 * ║  vite.config.js 与 vite_config/tools/ 下的启动脚本（npm run dev / *-dev / stop）共用这一份。║
 * ║  本文件只放数据、不 import 构建依赖：vite_config/tools/ 读端口时不必加载 Vite 配置。   ║
 * ║------------------------------------------------------------                   ║
 * ║   Vite 运行目录由下方 profileConf 的 vue / react 配置决定，                         ║
 * ║     配置文件在仓库根目录 vite_config/ 下，                                      ║
 * ║    所以http://127.0.0.1:9527/public/img/avatar.png 默认能打开                       ║     
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
import { PACKAGE_CONFIG } from "./packageConfig.js";
import { HOOK_CONFIG } from "./hookConfig.js";
const API_PATH = "/api/shearphoto";
export const SETTINGS = {
	/*主路径基准 MAIN_PATH（相对 vite_config 目录或绝对路径），默认 "../" 即项目根目录。
	  profileConf、backendLang、urlMap、copyPaths、imageCacheDir 以及 npm 包相关物理路径
	  全部以它为参照物解析；换基准目录只改这一处*/
	MAIN_PATH: "../",

	/*前端演示站配置（路径相对 MAIN_PATH）：按项目名配置，profileTarget 决定当前使用哪一个。
	  pash = 前端工程目录；
	  framework = 框架类型："vue" / "react" / "none"（none 不加载框架插件，适合纯 HTML/JS）；
	  hasPackage = 是否关联 ShearPhoto npm 包；false 时无需填写下面包相关字段，也不会构建/校验/映射包；
	  packageEntry = 包源码入口，packageDistFile = 包构建产物文件名；
	  npmEntrySpec = node_modules 包入口（回退路径由 dist/ + packageDistFile 推导）；
	  optimizeDeps / dedupe = 该框架的 Vite 依赖预构建与去重列表（可省略，默认空数组）。

	  新增项目：在 profileConf 里加一项，再把 profileTarget 改成项目名即可。
	  1) 不关联 npm 包项目（纯 HTML/JS 或普通前端项目）示例：
	     demo: {
	         pash: "apps/demo",
	         framework: "none", // 普通前端项目按实际填 "vue" / "react"；纯 HTML/JS 填 "none"
	         hasPackage: false
	     }
	     包相关字段（packageEntry / packageDistFile / npmEntrySpec）不用填；
	     项目如果用到框架依赖，再按需补 optimizeDeps / dedupe。
	  2) 关联 npm 包项目：复制上面 vue 或 react 整项，改 pash、framework、packageEntry、
	     packageDistFile、npmEntrySpec，保持 hasPackage: true，并按需调整 optimizeDeps / dedupe。
	  3) 每个项目自己的 package.json 仍需手动准备；项目放在 apps/ 下会被根 package.json
	     的 workspaces（apps/*）自动包含，放到其它目录时要手动把目录加入根 package.json 的 workspaces。*/
	profileConf: {
		vue: {
			pash: "apps/shearphoto-vue", //前端工程目录（相对 MAIN_PATH）
			framework: "vue", //框架插件类型："vue" / "react" / "none"
			hasPackage: true, //是否关联 ShearPhoto npm 包；false 时跳过包构建、校验、别名和资源映射
			isGet_Node_modules: false, //包来源：true=node_modules 里的 shearphoto-npm 正式包；false=项目内 packages/shearphoto（dev 源码热更新，build/dist 用包产物）
			packageEntry: "packages/shearphoto/src/vue.js", //包源码入口（本项目 isGet_Node_modules=false 时使用）
			packageDistFile: "shearphoto.vue.js", //包构建产物文件名（build / dist 时从 packageDist 目录读取）
			npmEntrySpec: "shearphoto-npm", //node_modules 中 npm 包入口（解析失败时回退 dist/<packageDistFile>）
			optimizeDeps: ["vue"], //Vite 开发期预构建依赖（noDiscovery 已关闭，只认这里显式列出的依赖）
			dedupe: ["vue"] //Vite 去重依赖，避免框架运行时被打包出多份
		},
		react: {
			pash: "apps/shearphoto-react", //前端工程目录（相对 MAIN_PATH）
			framework: "react", //框架插件类型："vue" / "react" / "none"
			hasPackage: true, //是否关联 ShearPhoto npm 包；false 时跳过包构建、校验、别名和资源映射
			isGet_Node_modules: false, //包来源：true=node_modules 里的 shearphoto-npm 正式包；false=项目内 packages/shearphoto（dev 源码热更新，build/dist 用包产物）
			packageEntry: "packages/shearphoto/src/react.js", //包源码入口（本项目 isGet_Node_modules=false 时使用）
			packageDistFile: "shearphoto.react.js", //包构建产物文件名（build / dist 时从 packageDist 目录读取）
			npmEntrySpec: "shearphoto-npm/react", //node_modules 中 npm 包入口（解析失败时回退 dist/<packageDistFile>）
			optimizeDeps: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"], //Vite 开发期预构建依赖
			dedupe: ["react", "react-dom"] //Vite 去重依赖，避免 React 运行时被打包出多份
		}
	},

	/*演示项目目标：profileConf 中的项目名，例如 "vue" / "react"（默认 vue）；
	  同时决定 npm run build 的构建对象，以及 npm run dev / dist / preview 启动和展示的前端项目*/
	profileTarget: "react",

	/*前端开发服务器（npm run dev）：所有演示项目共用 9527，由 profileTarget 决定当前启动哪一个；
	  host 是监听地址（0.0.0.0 = 所有网卡），strictPort 为 true 时端口被占用直接报错，不会自动换端口*/
	profileDev: { host: "0.0.0.0", port: 9527, strictPort: true },

	/*前端生产预览服务器（npm run dist / npm run preview）：所有演示项目共用 9528；
	  strictPort 同样为 true：端口被旧进程占着时直接报错，不会悄悄换端口让人以为卡在旧页面上*/
	profileDist: { host: "0.0.0.0", port: 9528, strictPort: true },

	/*构建产物资源前缀（Vite base）："./" = 相对路径，dist 放到任意子目录都能加载 js/css/favicon；
	  "/" = 站点根目录。dev 始终按 "/" 处理，不受这里影响*/
	base: "./",

	/*构建时 CSS 代码分割：true = 异步 chunk 的 CSS 拆成独立文件；
	  false = 默认合并，所有 CSS 合并成一份 index-[hash].css*/
	cssCodeSplit: false,

	/*构建产物目录（相对 dist 产物根）：JS / CSS / 图片与运行时插件目录名；
	  pluginName 需与 packageConfig.js 的 pluginPath 目录名保持一致*/
	jsDir: "static/js",
	cssDir: "static/css",
	imageDir: "static/images",
	pluginName: "shearphoto-plugin",

	/*构建文件钩子 / 构建资源钩子：统一在 hookConfig.js，这里合并进 SETTINGS*/
	...HOOK_CONFIG,

	/*截图接口全局默认设置：同一个后端组合共用 host / port / viteProxyPash；单个后端可在 backendLang 里覆盖*/
	backend: {
		/*默认后端地址与端口；port 同时用于 PHP 启动器、aspx 站点端口和 npm run stop，
		  改这里时要同步各后端自己的配置文件里的 port（或在 backendLang 里单独覆盖）*/
		host: "127.0.0.1",
		port: 59527,

		/*默认统一接口地址：Vite 代理按它转发到后端（后端可在 backendLang.<后端>.viteProxyPash 单独覆盖）；
		  viteProxyPash 可写字符串或数组，不配置时不注册默认接口代理，只保留 viteProxy 的代理映射；
		  isProxy 设为 false 时 Vite 端不做任何代理：viteProxyPash 与 viteProxy 全部无效（都不注册）；
		  四份演示页的 uploadUrl 也固定写这个路径，修改这里时要同步改 index.html、index-vue.html、index-module.html、apps/shearphoto-vue/src/views/index.vue 与 apps/shearphoto-react/src/views/index.jsx*/
		viteProxyPash: API_PATH,
		isProxy: true
	},

	/*各后端运行配置（路径都相对 MAIN_PATH）：
	  dir = 工作目录（启动目录 / 进程工作目录，后端配置里的相对 saveDir 以它为基准）
	  entry = 默认运行文件（脚本入口或项目运行文件）
	  viteProxyPash = 接口地址前缀（选填，字符串或数组；backendLang 优先，未写时跟随全局 backend.viteProxyPash；aspx 没有路由，设置无效，只在 viteProxy 单独配置）
	  port = 工作端口（选填，默认跟随 backend.port）
	  host = 后端地址（选填，默认跟随 backend.host）*/
	backendLang: {
		php: { dir: "shearphoto_common/server/php", entry: "shearphoto.php" },
		python: { dir: "shearphoto_common/server/python", entry: "shearphoto.py" },
		node: { dir: "shearphoto_common/server/node", entry: "shearphoto.mjs"  },
		go: { dir: "shearphoto_common/server/go", entry: "shearphoto.go" },
		java: { dir: "shearphoto_common/server/java", entry: "pom.xml" },
		csharp: { dir: "shearphoto_common/server/csharp", entry: "shearphotoapi.csproj" },
		rust: { dir: "shearphoto_common/server/rust", entry: "Cargo.toml" },
		/*aspx 没有路由，不走 viteProxyPash；只在 viteProxy 单独把统一接口地址映射到入口页面*/
		aspx: { dir: "shearphoto_common/server/aspx", entry: "shearphotoupload.aspx" }
	},

	/*Vite 代理映射：{ 要代理的完整地址: Vite 出口地址 }
	  键必须写全 http:// 或 https:// 地址（含端口和路径）：前端请求 Vite 出口地址，Vite 代理到该完整地址。
	  - 指向其他地址（域名/端口不同）：始终生效；
	    例："http://www.qq.com": "/123/456" 时，前端访问 "/123/456" 就是访问 "http://www.qq.com"；
	    地址自带路径时（如 "http://qq.com/api": "/remote-api"）会重写到该路径。
	  - 指向当前后端同源地址：只有当前启动后端的完整接口地址（backend host:port + viteProxyPash 或入口页面 entry）与键完全一致时才生效；
	    例：aspx 真正接口是 "http://127.0.0.1:59527/shearphotoupload.aspx"，前端统一请求 "/api/shearphoto"；
	    注意地址和端口要与后端设置保持一致*/
	viteProxy: { 
		//因为aspx没有路由功能
		"http://127.0.0.1:59527/shearphotoupload.aspx": API_PATH,
		'http://www.baidu.com':'/123456'
	},

	/*urlMap：物理路径 → 对外 URL，dev / preview 按这里挂载静态目录或单文件。
	  写法：键 = 相对 MAIN_PATH 的目录或单个文件；值 = 以 / 开头的 URL，或 { url, ext }。
	  - 目录：整个目录挂到 URL 前缀下；第一条同时作为静态资源根（截图、各后端 saveDir 都在它下面）。
	  - 文件：只挂这一个文件，键是文件路径，值是完整 URL。
	  - 后缀限制：值写 { url: "/x", ext: [".html", ".md"] }，ext 不区分大小写、可省略点号；
	    省略或空数组表示不限制后缀。
	  示例：
	    "shearphoto_common/static": "/static"                       // 目录 → /static/...
	    "官方开发手册.html": "/官方开发手册.html"                    // 文件 → 完整 URL
	    "shearphoto_common": { url: "/shearphoto_common", ext: [".html", ".md", ".png"] }  // 目录 + 后缀限制
	*/
	urlMap: { //  前面key是这个值MAIN_PATH 拼出来的
		/*静态资源根：截图在 file/shearphoto_file 下，各后端 saveDir 也指向这里*/
		"./shearphoto_common/static": "/static",
		/*核心与运行时模块：dev 下 URL 直接是 /js/...，不暴露 /@fs 本机路径*/
		"./shearphoto_common/core": "/js",
		/*图片：与构建产物 static/images/ 目录一致*/
		"./shearphoto_common/static/images": "/static/images",
		/*相册：与构建产物复制出来的位置一致*/
		"./shearphoto_common/static/file/shearphoto-photo": "/static/images/shearphoto-photo",
		 /*根目录官方手册与 README：单文件映射*/
		"./官方开发手册.html": "/官方开发手册.html",
		"./developer-manual.en.html": "/developer-manual.en.html",
		"./README.md": "/README.md",
		"./README.en.md": "/README.en.md",
		"./index-vue.html": "/index-vue.html",
		"./index-module.html": "/index-module.html",
		/*站点图标：dev 直接映射根目录文件，构建时由 copyPaths 复制到产物根*/
		"./favicon.ico": "/favicon.ico",
		"./apple-touch-icon.png": "/apple-touch-icon.png",
		/*后端手册 / README / logo：整个目录只放行文档和图片后缀*/
		"./shearphoto_common": {
			url: "/shearphoto_common",
			ext: [".js",".html", ".htm", ".md", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"]
		}
	},

	/*npm 包相关设置（核心脚本 / 样式 / 插件地址、包源码与产物目录）统一在 packageConfig.js，
	  这里合并进 SETTINGS，vite.config.js 与 vite_config/tools/ 继续通过 SETTINGS 读取*/
	...PACKAGE_CONFIG,

	/*构建复制：从 from（相对 MAIN_PATH 的目录或单个文件）复制到产物根目录下的 to。
	  单条、{ from, to, isZip } 或数组均可；目录把内容复制到 to 目录，单个文件复制为 to 文件，
	  省略 to 时按来源同名放置；图片默认不压缩，需要无损压缩时加 isZip: true。
	  相册：复制到 static/images/shearphoto-photo，与 dev 的 /static/images/shearphoto-photo 是同一个 URL*/
	copyPaths: [
		//{ from: "shearphoto_common/static/images", to: "static/images" },
		{ from: "./shearphoto_common/static/file/shearphoto-photo", to: "static/images/shearphoto-photo" },
		/*站点图标复制到产物根：index.html 用相对路径 ./favicon.ico 引用*/
		{ from: "./favicon.ico", to: "favicon.ico" },
		{ from: "./apple-touch-icon.png", to: "apple-touch-icon.png" },
		 { from: "./官方开发手册.html", to: "官方开发手册.html" },
		 { from: "./README.md", to: "README.md" }
	],

	/*路径别名（键是相对当前框架演示目录 profileConf.<vue|react>.pash 的目录，值是别名）：模板 / 脚本里写 "<别名>/<文件>" 就能引用，
	  dev 与构建都按这一份解析，不用再写 ../../ 这种相对路径。
	  例：public/img/avatar.png → @img/avatar.png，构建后是 dist/static/images/avatar-<hash>.png；
	      src/views/index.vue → @/views/index.vue*/
	alias: {
		"public/img": "@img"
	},

	/*构建时图片压缩缓存目录（相对 MAIN_PATH）：默认在 node_modules 下，想集中管理可以改到 runtime/ 里*/
	imageCacheDir: "node_modules/.cache/shearphoto-images/playground",

	/*前端与后端端口都就绪后是否自动打开浏览器（地址固定为 http://127.0.0.1:<profileDev.port>/，命令行 --no-open 可临时关闭）*/
	openBrowser: true,

	/*各后端便携运行时（绿色版）下载地址：首次启动对应后端且系统没装该环境时，自动下载并解压到 runtime/<后端>/。
	  优先使用国内镜像 / CDN（均已验证可下载），没有可用国内源时使用官方 CDN。
	  可按后端改成自己的镜像 / 内网地址：值写字符串 = 所有平台统一用该地址；写对象 = 按“平台-架构”分别指定，
	  未配置的平台会提示缺少下载地址。平台键：win32-x64 / win32-arm64 / darwin-x64 / darwin-arm64 / linux-x64 / linux-arm64。
	  node 后端直接复用当前 Node.js，不需要下载。*/
	runtimeDownloads: {
		/*PHP 后端：macOS/Linux 用 Workerman 托管的 StaticPHP 8.6.1 静态包；
		  Windows 暂无 8.6 静态包，用 PHP 官方 8.6.1 NTS x64 包（需 VC++ v14 x64 运行库，ARM64 走 x64 模拟）*/
		php: {
			"darwin-x64": "https://download.workerman.net/php/php-8.6-macos-x86_64.tar.gz",
			"darwin-arm64": "https://download.workerman.net/php/php-8.6-macos-aarch64.tar.gz",
			"linux-x64": "https://download.workerman.net/php/php-8.6-linux-x86_64.tar.gz",
			"linux-arm64": "https://download.workerman.net/php/php-8.6-linux-aarch64.tar.gz",
			"win32-x64": "https://windows.php.net/downloads/releases/php-8.6.1-nts-Win32-vs18-x64.zip",
			"win32-arm64": "https://windows.php.net/downloads/releases/php-8.6.1-nts-Win32-vs18-x64.zip"
		},
		/*Go 后端：阿里云镜像*/
		go: {
			"darwin-x64": "https://mirrors.aliyun.com/golang/go1.27.5.darwin-amd64.tar.gz",
			"darwin-arm64": "https://mirrors.aliyun.com/golang/go1.27.5.darwin-arm64.tar.gz",
			"linux-x64": "https://mirrors.aliyun.com/golang/go1.27.5.linux-amd64.tar.gz",
			"linux-arm64": "https://mirrors.aliyun.com/golang/go1.27.5.linux-arm64.tar.gz",
			"win32-x64": "https://mirrors.aliyun.com/golang/go1.27.5.windows-amd64.zip",
			"win32-arm64": "https://mirrors.aliyun.com/golang/go1.27.5.windows-arm64.zip"
		},
		/*Python 后端：南大镜像站（python-build-standalone）*/
		python: {
			"darwin-x64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-x86_64-apple-darwin-install_only_stripped.tar.gz",
			"darwin-arm64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-aarch64-apple-darwin-install_only_stripped.tar.gz",
			"linux-x64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz",
			"linux-arm64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-aarch64-unknown-linux-gnu-install_only_stripped.tar.gz",
			"win32-x64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-x86_64-pc-windows-msvc-install_only_stripped.tar.gz",
			"win32-arm64": "https://mirror.nju.edu.cn/github-release/astral-sh/python-build-standalone/20261215/cpython-3.15.3%2B20261215-aarch64-pc-windows-msvc-install_only_stripped.tar.gz"
		},
		/*C# 后端：.NET SDK 压缩包（微软官方 CDN，.NET 10 LTS）*/
		csharp: {
			"darwin-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-osx-x64.tar.gz",
			"darwin-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-osx-arm64.tar.gz",
			"linux-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-linux-x64.tar.gz",
			"linux-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-linux-arm64.tar.gz",
			"win32-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-win-x64.zip",
			"win32-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-win-arm64.zip"
		},
		/*Java 后端：南大镜像站 Adoptium JDK 25 LTS（win32-arm64 上游暂无 25 构建，保留 21.0.12.1_1）*/
		java: {
			"darwin-x64": "https://mirrors.nju.edu.cn/adoptium/25/jdk/x64/mac/OpenJDK25U-jdk_x64_mac_hotspot_25.0.5.1_2.tar.gz",
			"darwin-arm64": "https://mirrors.nju.edu.cn/adoptium/25/jdk/aarch64/mac/OpenJDK25U-jdk_aarch64_mac_hotspot_25.0.5.1_2.tar.gz",
			"linux-x64": "https://mirrors.nju.edu.cn/adoptium/25/jdk/x64/linux/OpenJDK25U-jdk_x64_linux_hotspot_25.0.5.1_2.tar.gz",
			"linux-arm64": "https://mirrors.nju.edu.cn/adoptium/25/jdk/aarch64/linux/OpenJDK25U-jdk_aarch64_linux_hotspot_25.0.5.1_2.tar.gz",
			"win32-x64": "https://mirrors.nju.edu.cn/adoptium/25/jdk/x64/windows/OpenJDK25U-jdk_x64_windows_hotspot_25.0.5.1_2.zip",
			"win32-arm64": "https://mirrors.nju.edu.cn/adoptium/21/jdk/aarch64/windows/OpenJDK21U-jdk_aarch64_windows_hotspot_21.0.12.1_1.zip"
		},
		/*Rust 后端：rsproxy.cn 镜像的 rustup-init（工具链下载也在 toolchain.mjs 里指到同一镜像）*/
		rust: {
			"darwin-x64": "https://rsproxy.cn/rustup/dist/x86_64-apple-darwin/rustup-init",
			"darwin-arm64": "https://rsproxy.cn/rustup/dist/aarch64-apple-darwin/rustup-init",
			"linux-x64": "https://rsproxy.cn/rustup/dist/x86_64-unknown-linux-gnu/rustup-init",
			"linux-arm64": "https://rsproxy.cn/rustup/dist/aarch64-unknown-linux-gnu/rustup-init",
			"win32-x64": "https://rsproxy.cn/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe",
			"win32-arm64": "https://rsproxy.cn/rustup/dist/aarch64-pc-windows-msvc/rustup-init.exe"
		},
		/*Rust（Windows）编译依赖的便携 MinGW-w64 工具链（GitHub 国内代理）*/
		mingw: {
			"win32-x64": "https://gh-proxy.org/https://github.com/brechtsanders/winlibs_mingw/releases/download/15.2.0posix-13.0.0-ucrt-r2/winlibs-x86_64-posix-seh-gcc-15.2.0-mingw-w64ucrt-13.0.0-r2.zip",
			"win32-arm64": "https://gh-proxy.org/https://github.com/brechtsanders/winlibs_mingw/releases/download/15.2.0posix-13.0.0-ucrt-r2/winlibs-x86_64-posix-seh-gcc-15.2.0-mingw-w64ucrt-13.0.0-r2.zip"
		},
		/*ASPX 后端（Windows）：IIS Express MSI 安装包（微软官方 CDN）*/
		aspx: {
			"win32-x64": "https://download.microsoft.com/download/C/E/8/CE8D18F5-D4C0-45B5-B531-ADECD637A1AA/iisexpress_amd64_en-US.msi",
			"win32-arm64": "https://download.microsoft.com/download/C/E/8/CE8D18F5-D4C0-45B5-B531-ADECD637A1AA/iisexpress_amd64_en-US.msi"
		}
	}
};
