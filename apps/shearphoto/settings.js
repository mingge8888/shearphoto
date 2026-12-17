/* ╔═══════════════════════════════════════════════════════════════════════════════════╗
 * ║  手动设置项  SETTINGS                                                             ║
 * ║                                                                                   ║
 * ║  端口、接口路径、静态资源目录、各后端运行目录都只改这里。                         ║
 * ║  vite.config.js 与 tools/ 下的启动脚本（npm run dev / *-dev / stop）共用这一份。  ║
 * ║  本文件只放数据、不 import 任何模块：tools/ 读端口时不必加载 Vite 配置。          ║
 * ╚═══════════════════════════════════════════════════════════════════════════════════╝ */
export const SETTINGS = {
	/*前端 Vue 脚手架目录（相对仓库根目录）：npm run dev / build 都在这个目录里跑 Vite*/
	frontendDir: "apps/shearphoto",

	/*前端开发服务器（npm run dev）：host 是监听地址（0.0.0.0 = 所有网卡）；
	  strictPort 为 true 时端口被占用直接报错，不会自动换一个端口*/
	frontend: { host: "0.0.0.0", port: 9527, strictPort: true },

	/*前端生产预览服务器（npm run dist / npm run preview）：提供 apps/shearphoto/dist 的构建产物；
	  strictPort 同样为 true：9528 被旧进程占着时直接报错，不会悄悄换端口让人以为卡在旧页面上*/
	preview: { host: "127.0.0.1", port: 9528, strictPort: true },

	/*构建产物资源前缀（Vite base）："./" = 相对路径，dist 放到任意子目录都能加载 js/css/favicon；
	  "/" = 站点根目录。dev 始终按 "/" 处理，不受这里影响*/
	base: "./",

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

	/*URL 映射：物理目录（相对仓库根目录）→ 对外 URL 前缀。想加别的目录直接在这里加一行，
	  dev / preview 会逐条挂载成静态目录；第一条放静态资源根，截图地址仍走它的 /static。
	  - 静态资源根：截图在 file/shearphoto_file 下，各后端 saveDir 也指向这里，存进来就能直接访问；
	  - 核心目录：dev 下核心与运行时模块的 URL 直接是 /js/...，不再暴露 /@fs 机器路径；
	  - 图片：/image，与构建产物的 image/ 目录一致；
	  - 相册：dev 下按 /image/shearphoto-photo 提供，与构建产物里复制出来的位置完全一致。
	  键必须是相对仓库根的目录，值必须是 / 开头的非根路径*/
	urlMap: {
		"shearphoto_common/static": "/static",
		"shearphoto_common/core": "/js",
		"shearphoto_common/static/images": "/image",
		"shearphoto_common/static/file/shearphoto-photo": "/image/shearphoto-photo"
	},

	/*核心脚本的对外地址（URL 完整路径）：目录部分用来在 urlMap 里认出核心目录，
	  同时也是构建时运行时模块的落点前缀；改这里要同步改 urlMap 里的值，两处必须一致*/
	coreJsUrl: "/js/ShearPhoto.js",

	/*运行时模块目录（相对仓库根目录的完整路径）：构建时插件 chunk 输出到 <核心前缀>/<目录名>，
	  dev 下由 urlMap 的核心映射直接读取；目录改名后构建输出自动跟随*/
	pluginPath: "shearphoto_common/core/shearphoto-plugin",

	/*示例图片目录（相对仓库根目录；字符串、{ path, out } 或数组）：
	  构建时逐项复制到 <产物根>/<out>，out 可指定子路径；dev 下由 urlMap 的静态映射直接读取。
	  相册也在这里：复制到 image/shearphoto-photo，与 dev 的 /image/shearphoto-photo 是同一个 URL*/
	imagesPath: [
		//{ path: "shearphoto_common/static/images", out: "image" },
		{ path: "shearphoto_common/static/file/shearphoto-photo", out: "image/shearphoto-photo" }
	],

	/*路径别名（值相对应用目录 apps/shearphoto）：模板 / 脚本里写 "<别名>/<文件>" 就能引用，
	  dev 与构建都按这一份解析，不用再写 ../../ 这种相对路径。
	  例：@img/avatar.png → apps/shearphoto/public/img/avatar.png，构建后是 dist/image/avatar-<hash>.png；
	      @/views/index.vue → apps/shearphoto/src/views/index.vue*/
	alias: {
		"@img": "public/img"
	},

	/*核心样式文件的对外地址（URL 完整路径）：css:merge 按 urlMap 反查仓库内源码。
	  注意：npm 包的 dist/chunks/css/shearphoto.css 由包内固定相对路径生成，不受这里影响；
	  改了这个地址却没同步包内路径，会出现"核心内联样式"与"dist 样式文件"来源不一致*/
	coreCssUrl: "/static/css/ShearPhoto.css",

	/*npm 包源码入口（相对仓库根目录）：dev 别名到它，改核心源码即时热更新*/
	packageEntry: "packages/shearphoto/src/index.js",

	/*npm 包构建产物目录（相对仓库根目录）：演示站构建时从它拿核心 js / 核心 css / 插件，
	  模拟 npm install shearphoto 的新用户（新用户没有源码，只能消费包产物）；
	  构建前必须先构建 npm 包，npm run build 已按“先包后演示站”串行*/
	packageDist: "packages/shearphoto/dist",

	/*构建时图片压缩缓存目录（相对仓库根目录）：默认在 node_modules 下，想集中管理可以改到 runtime/ 里*/
	imageCacheDir: "node_modules/.cache/shearphoto-images/playground",

	/*前端与后端端口都就绪后是否自动打开浏览器（地址固定为 http://127.0.0.1:<frontend.port>/，命令行 --no-open 可临时关闭）*/
	openBrowser: true
};
