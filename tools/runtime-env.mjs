/**
 * 后端运行环境文件（类似 PHP 的 php.ini），按运行时放在 runtime/ 下各自的目录里。
 * runtime/ 已加入 .gitignore，删掉后下次启动会自动重新生成。
 *
 * 各运行时的机制：
 *   PHP     runtime/php/config/php.ini        便携版自带机制，用 -c 指定（见 tools/php-runtime.mjs）
 *   Python  runtime/python/config/python.env、runtime/python/config/sitecustomize.py
 *                                      sitecustomize.py 由 Python 启动时自动导入，统一 UTF-8 输出
 *   Go      runtime/go/config/go.env    与 go env -w 相同的 KEY=VALUE 格式，启动时注入为环境变量（不覆盖你的 GOENV）
 *   Node.js runtime/node/config/node.env      Node 没有 ini，由启动脚本读取并注入
 *   C#      runtime/csharp/config/csharp.env  同上（.NET SDK 开关）
 *   Java    runtime/java/config/java.env      同上（MAVEN_OPTS 等）
 *   Rust    runtime/rust/config/rust.env      同上
 *   ASPX    runtime/aspx/config/aspx.env      同上，注入 IIS Express 进程（仅 Windows）
 *
 * 目录约定：runtime/<后端>/<便携版目录> 放程序本体，runtime/<后端>/config/ 放配置文件，
 * runtime/<后端>/cache/ 放运行时的编译 / 字节码 / 临时缓存；模板里的 @RUNTIME@ 是仓库 runtime/ 的绝对路径。
 * 文件格式都是 KEY=VALUE，# 开头为注释；改完重新执行对应的 *-dev 命令生效。
 */
import fs from "node:fs";
import path from "node:path";
import { runtimeRoot } from "./settings.mjs";

/*模板里的路径占位符：生成文件时换成 runtime/ 的绝对路径（统一用正斜杠，Windows 下各运行时都能识别）*/
const RUNTIME_PATH = runtimeRoot.replace(/\\/g, "/");

/*每个环境文件归属的运行时目录：runtime/php/config/php.ini、runtime/rust/config/rust.env…*/
export const ENV_HOME = {
	"php.ini": "php/config",
	"python.env": "python/config",
	"sitecustomize.py": "python/config",
	"node.env": "node/config",
	"go.env": "go/config",
	"csharp.env": "csharp/config",
	"java.env": "java/config",
	"rust.env": "rust/config",
	"aspx.env": "aspx/config"
};

/*各后端对应的环境文件：由 ENV_HOME 自动推导（目录名前缀就是后端名），新增环境文件不用再改第二份映射*/
const BACKEND_ENV_FILE = {};
for (const file of Object.keys(ENV_HOME)) {
	if (file.endsWith(".env")) BACKEND_ENV_FILE[ENV_HOME[file].split("/")[0]] = file;
}

/*环境文件的绝对路径；php-runtime.mjs 也用它拼 -c 参数*/
export function envPath(name) {
	return path.join(runtimeRoot, ENV_HOME[name], name);
}

const FILES = {
	"python.env": [
		"# Python 运行环境（runtime/python/config/python.env）",
		"# 由 npm run py-dev / python-dev 读取并注入；格式 KEY=VALUE，# 开头是注释",
		"# Windows 控制台默认不是 UTF-8，这里强制标准输入输出使用 UTF-8",
		"PYTHONUTF8=1",
		"PYTHONIOENCODING=utf-8",
		"# 字节码缓存统一写到 runtime/python/cache，不在 server/ 目录生成 __pycache__",
		"PYTHONPYCACHEPREFIX=@RUNTIME@/python/cache",
		""
	].join("\n"),
	"sitecustomize.py": [
		"# -*- coding: utf-8 -*-",
		'"""Python 启动钩子（runtime/python/config/sitecustomize.py）',
		"",
		"npm run py-dev 会把本目录加入 PYTHONPATH，Python 启动时自动导入本文件。",
		"作用：统一标准输出为 UTF-8，避免 Windows 控制台把中文日志显示成乱码。",
		'"""',
		"import sys",
		"",
		"for _stream in (sys.stdout, sys.stderr):",
		"    try:",
		'        _stream.reconfigure(encoding="utf-8", errors="replace")',
		"    except Exception:",
		"        pass",
		""
	].join("\n"),
	"node.env": [
		"# Node.js 运行环境（runtime/node/config/node.env）",
		"# Node.js 没有 ini 配置文件，这里的变量由 npm run node-dev 读取并注入；去掉注释即可生效",
		"# V8 编译缓存统一写到 runtime/node/cache（Node 22+ 支持），不在源码目录或用户目录留缓存",
		"NODE_COMPILE_CACHE=@RUNTIME@/node/cache",
		"# NODE_OPTIONS=--max-old-space-size=2048",
		"# TZ=Asia/Shanghai",
		""
	].join("\n"),
	"go.env": [
		"# Go 环境文件（runtime/go/config/go.env）",
		"# 格式与 go env -w 写出的文件一致（KEY=VALUE），npm run go-dev 启动时注入为环境变量",
		"# 只用本机已装的 Go，不在编译时自动下载其它工具链",
		"GOTOOLCHAIN=local",
		"# 需要国内代理时取消注释",
		"# GOPROXY=https://goproxy.cn,direct",
		"# 构建 / 模块 / 临时缓存由启动脚本统一指到 runtime/go/cache，不在源码目录或用户目录留缓存",
		""
	].join("\n"),
	"csharp.env": [
		"# C# / .NET SDK 运行环境（runtime/csharp/config/csharp.env）",
		"# 由 npm run c#-dev 读取并注入；.NET 没有 ini，这些变量就是它的标准开关",
		"DOTNET_CLI_TELEMETRY_OPTOUT=1",
		"DOTNET_NOLOGO=1",
		"DOTNET_SKIP_FIRST_TIME_EXPERIENCE=1",
		"# 需要固定中文提示时取消注释（需本机有对应语言包）",
		"# DOTNET_CLI_UI_LANGUAGE=zh-CN",
		""
	].join("\n"),
	"java.env": [
		"# Java / Maven 运行环境（runtime/java/config/java.env）",
		"# 由 npm run java-dev 读取并注入；Maven 在同一 JVM 里跑 Spring Boot，这里配 MAVEN_OPTS",
		"MAVEN_OPTS=-Xmx512m -Dfile.encoding=UTF-8",
		"# Maven 本地仓库与临时文件由启动脚本指到 runtime/java/cache，便携 Maven/JDK 在 runtime/java/maven-<版本>、jdk-<版本>，构建产物在 runtime/java/cache/target",
		"# 需要给 JVM 加参数时取消注释（每次启动都会打印提示，属正常现象）",
		"# JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8",
		""
	].join("\n"),
	"rust.env": [
		"# Rust 运行环境（runtime/rust/config/rust.env）",
		"# 由 npm run rust-dev 读取并注入；Rust 没有 ini，这些变量就是它的标准开关",
		"# 出错时打印完整调用栈，方便定位 panic 位置",
		"RUST_BACKTRACE=1",
		"# 终端保留彩色编译输出",
		"CARGO_TERM_COLOR=always",
		"# 首次构建要联网下载 crate；国内加速请在 ~/.cargo/config.toml 里做 source 替换（如 rsproxy.cn）",
		""
	].join("\n"),
	"aspx.env": [
		"# ASPX 运行环境（runtime/aspx/config/aspx.env）",
		"# 由 npm run aspx-dev 读取并注入 IIS Express 进程；格式 KEY=VALUE，# 开头是注释",
		"# ASP.NET 动态编译的临时文件由启动脚本重定向到 runtime/aspx/cache（TEMP / TMP），",
		"# 后端源码目录不会产生任何缓存文件",
		"# 需要额外环境变量时按 KEY=VALUE 往下写",
		""
	].join("\n")
};

/*已经生成过环境文件的后端：同一进程里再次调用不重复扫目录*/
const prepared = new Set();

/*生成缺失的环境文件；已存在的不覆盖，方便用户自己改。
  传了 name 就只生成这个后端的那一份：启动 node 后端不该在 runtime/ 里凭空造出 csharp、java 这些目录*/
function ensureRuntimeEnvFiles(name) {
	const key = name || "*";
	if (prepared.has(key)) return;
	for (const file of Object.keys(FILES)) {
		if (name && ENV_HOME[file].indexOf(name + "/") !== 0) continue;
		const target = envPath(file);
		if (fs.existsSync(target)) continue;
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, FILES[file].replace(/@RUNTIME@/g, RUNTIME_PATH));
	}
	prepared.add(key);
}

/*已解析环境文件缓存：按 mtime + size 判断，文件没变时直接复用上次结果*/
const envFileCache = new Map();

/*读取 KEY=VALUE 环境文件；忽略注释和空行，值可以带引号*/
function readEnvFile(name) {
	const file = envPath(name);
	let stat;
	try {
		stat = fs.statSync(file);
	} catch {
		envFileCache.delete(name);
		return {};
	}
	const cached = envFileCache.get(name);
	if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.data;

	const result = {};
	let text = "";
	try {
		text = fs.readFileSync(file, "utf8");
	} catch {
		envFileCache.delete(name);
		return result;
	}
	for (const line of text.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#")) continue;
		const index = trimmed.indexOf("=");
		if (index <= 0) continue;
		const key = trimmed.slice(0, index).trim();
		let value = trimmed.slice(index + 1).trim();
		if (value.length >= 2 &&
			((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
			value = value.slice(1, -1);
		}
		if (key) result[key] = value;
	}
	envFileCache.set(name, { mtimeMs: stat.mtimeMs, size: stat.size, data: result });
	return result;
}

/*各后端的默认环境变量（先写入默认值，再叠加用户在环境文件里的设置，用户配置优先）*/
const DEFAULT_ENV = {
	python: function (env) {
		/*sitecustomize.py 在 runtime/python 里，加入 PYTHONPATH 后 Python 启动会自动导入*/
		const pyDir = path.dirname(envPath("sitecustomize.py"));
		env.PYTHONPATH = env.PYTHONPATH ? pyDir + path.delimiter + env.PYTHONPATH : pyDir;
		/*字节码缓存默认写进 runtime/python/cache；PYTHONDONTWRITEBYTECODE 等用户设置由环境文件覆盖*/
		const pythonCache = path.join(runtimeRoot, "python", "cache");
		fs.mkdirSync(pythonCache, { recursive: true });
		env.PYTHONPYCACHEPREFIX = pythonCache.replace(/\\/g, "/");
	},
	node: function (env) {
		/*V8 编译缓存默认写进 runtime/node/cache，不在源码目录或用户目录留缓存*/
		env.NODE_COMPILE_CACHE = path.join(runtimeRoot, "node", "cache").replace(/\\/g, "/");
	}
};

/*返回给子进程用的完整环境变量：在 process.env 基础上叠加对应运行时的环境文件*/
export function runtimeEnv(name) {
	ensureRuntimeEnvFiles(name);
	const env = { ...process.env };
	if (DEFAULT_ENV[name]) DEFAULT_ENV[name](env);
	const file = BACKEND_ENV_FILE[name];
	if (file) Object.assign(env, readEnvFile(file));
	return env;
}
