/**
 * ASPX 后端的 IIS Express 站点配置：用官方模板生成一次性站点，返回启动参数。
 *
 * 两件必须自己做的事：
 * 1. 默认站点只绑定 localhost，而前端 Vite 代理连的是后端配置里的 host（默认 127.0.0.1），
 *    会直接 400 Invalid Hostname；这里生成同时绑定 127.0.0.1 和 localhost 的站点。
 * 2. IIS 的 OPTIONSVerbHandler 会抢在页面之前回答 OPTIONS（200 + Allow，没有 CORS 头），
 *    去掉它，预检请求才会进页面的 CORS 逻辑。
 *
 * 站点配置落在 runtime/aspx/config/site，运行日志落在 runtime/aspx/cache/logs，后端源码目录不会多出文件。
 */
import fs from "node:fs";
import path from "node:path";
import { runtimeRoot } from "./settings.mjs";
import { sleep } from "./util.mjs";

const SITE_NAME = "shearphotoaspx";

/*监听端口一开 IIS Express 就能连上，但第一次请求 .aspx 时 ASP.NET 才动态编译页面（约 1 秒）。
  启动阶段先发一次 GET 预热，用户真正点截图时直接走热响应。*/
export async function warmUpAspx(port, pageUrl) {
	const url = "http://127.0.0.1:" + port + pageUrl;
	const deadline = Date.now() + 60000;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
			await response.text();
			if (response.status === 200) return true;
			if (response.status !== 503) return false;
		} catch {
			/*启动编译或连接尚未就绪，继续重试直到超时*/
		}
		await sleep(150);
	}
	return false;
}

function escapeXml(value) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

/*生成运行时站点目录：web.config 的 compilation tempDirectory 必须是绝对路径，
  不能直接写进源码目录的 web.config；这里把页面、代码与改写后的 web.config 复制到 runtime/aspx/app。
  同时把相对的 saveDir 按源码 aspx 目录解析成绝对路径，避免站点换目录后保存位置失效*/
function prepareAppDir(sourceDir, appDir, aspnetTemp) {
	fs.rmSync(appDir, { recursive: true, force: true });
	fs.mkdirSync(appDir, { recursive: true });
	for (const name of fs.readdirSync(sourceDir)) {
		if (/\.(aspx|cs|ashx|asmx)$/i.test(name) || /\.config$/i.test(name)) {
			fs.copyFileSync(path.join(sourceDir, name), path.join(appDir, name));
		}
	}
	const configFile = path.join(appDir, "web.config");
	let config = fs.readFileSync(configFile, "utf8");
	config = config.replace(/<compilation\b([^>]*?)\/>/, function (_all, attrs) {
		const clean = attrs.replace(/\s+tempDirectory="[^"]*"/ig, "").replace(/\s+$/, "");
		return "<compilation" + clean + ' tempDirectory="' + escapeXml(aspnetTemp) + '" />';
	});
	config = config.replace(/(<add\s+key="shearphoto\.saveDir"\s+value=")([^"]*)(")/, function (_all, head, value, tail) {
		const resolved = path.isAbsolute(value) ? value : path.resolve(sourceDir, value);
		return head + escapeXml(resolved) + tail;
	});
	fs.writeFileSync(configFile, config);
}

/**
 * 生成站点配置，返回 { home, args }：args 直接交给 iisexpress.exe。
 * exePath 用系统装的或 runtime/ 里解包的都行，两者的 config/templates 布局一致。
 */
export function prepareAspxSite(exePath, siteDir, port) {
	const templateDir = path.join(path.dirname(exePath), "config", "templates", "PersonalWebServer");
	const template = path.join(templateDir, "applicationhost.config");
	if (!fs.existsSync(template)) {
		throw new Error("IIS Express 目录缺少站点配置模板：" + template + "（安装不完整，请删掉后重试）");
	}

	const home = path.join(runtimeRoot, "aspx", "config", "site");
	const configDir = path.join(home, "config");
	const logs = path.join(runtimeRoot, "aspx", "cache", "logs");
	/*ASP.NET 动态编译缓存目录：默认目录在 Windows 系统盘下普通用户无写权限，统一落到仓库 runtime 下*/
	const aspnetTemp = path.join(runtimeRoot, "aspx", "cache", "aspnet");
	const appDir = path.join(runtimeRoot, "aspx", "app");
	fs.mkdirSync(configDir, { recursive: true });
	fs.mkdirSync(logs, { recursive: true });
	fs.mkdirSync(aspnetTemp, { recursive: true });
	prepareAppDir(siteDir, appDir, aspnetTemp);
	/*应用池配置引用 %IIS_USER_HOME%\config\aspnet.config，这两个文件要跟站点配置放在一起*/
	for (const name of ["aspnet.config", "redirection.config"]) {
		fs.copyFileSync(path.join(templateDir, name), path.join(configDir, name));
	}

	const sites = [
		"<sites>",
		'            <site name="' + SITE_NAME + '" id="1" serverAutoStart="true">',
		'                <application path="/">',
		'                    <virtualDirectory path="/" physicalPath="' + escapeXml(appDir) + '" />',
		"                </application>",
		"                <bindings>",
		'                    <binding protocol="http" bindingInformation="127.0.0.1:' + port + ':" />',
		'                    <binding protocol="http" bindingInformation=":' + port + ':localhost" />',
		"                </bindings>",
		"            </site>",
		"            <siteDefaults>",
		'                <logFile logFormat="W3C" directory="' + escapeXml(logs) + '" enabled="false" />',
		'                <traceFailedRequestsLogging directory="' + escapeXml(logs) + '" enabled="false" maxLogFileSizeKB="1024" />',
		"            </siteDefaults>",
		'            <applicationDefaults applicationPool="Clr4IntegratedAppPool" />',
		'            <virtualDirectoryDefaults allowSubDirConfig="true" />',
		"        </sites>"
	].join("\n");

	let config = fs.readFileSync(template, "utf8");
	config = config.replace(/<sites>[\s\S]*?<\/sites>/, sites);
	/*OPTIONS 交给页面处理：先去掉抢答的 OPTIONSVerbHandler，再给 .aspx 页面处理器补上 OPTIONS 动词，
	  否则预检请求会被 IIS 回 200/405，页面里的 CORS 逻辑永远等不到请求*/
	config = config.replace(/^[ \t]*<add name="OPTIONSVerbHandler"[^>]*\/>[ \t]*\r?\n/m, "");
	config = config.replace(/path="\*\.aspx" verb="GET,HEAD,POST,DEBUG"/g, 'path="*.aspx" verb="GET,HEAD,POST,DEBUG,OPTIONS"');
	const configPath = path.join(configDir, "applicationhost.config");
	fs.writeFileSync(configPath, config);

	return {
		home: home,
		args: ["/userhome:" + home, "/config:" + configPath, "/site:" + SITE_NAME, "/systray:false", "/trace:none"]
	};
}
