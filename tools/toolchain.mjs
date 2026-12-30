#!/usr/bin/env node
/**
 * 后端运行环境引导：系统装了就直接用；没装就自动下载便携版到 runtime/<后端>/ 下（不再询问用户）。
 * 目标：npm run php-dev / go-dev / py-dev / java-dev 在 Windows / macOS / Linux 上只打一条命令就能跑。
 * 各后端便携版下载地址统一在 apps/shearphoto/appConfig.js 底部的 SETTINGS.runtimeDownloads 里配置。
 *
 * 环境变量：
 *   PHP_BIN / GO_BIN / PYTHON_BIN   指定可执行文件（优先于自动探测）
 *   JAVA_HOME                       指定 JDK 目录
 *   shearphoto_portable=1           忽略系统已装的运行时，统一使用 runtime/ 里的便携版
 *   shearphoto_no_download=1        禁用自动下载，没装运行时时直接报错
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { projectRoot, runtimeRoot, SETTINGS } from "./settings.mjs";
import { canRun, isFile, isObject, isString, isWin, listDirs, platformKey, prependEnvPath, sleep, winProgramRoots } from "./util.mjs";

/*下载地址统一读 SETTINGS.runtimeDownloads（apps/shearphoto/appConfig.js 设置底部）：
  支持按后端写字符串（所有平台统一）或按平台映射对象（{ "win32-x64": "..." }）；当前平台没配置时返回空字符串*/
function runtimeUrl(name) {
	const table = SETTINGS.runtimeDownloads;
	const entry = table[name];
	if (isString(entry) && entry.trim()) return entry.trim();
	if (isObject(entry)) {
		const value = entry[platformKey];
		if (isString(value) && value.trim()) return value.trim();
	}
	return "";
}

/*各后端的便携运行时元信息（版本号决定目录名，下载地址在设置里配）*/
const RUNTIMES = {
	php: { label: "PHP", version: "8.6.1", env: "PHP_BIN", versionArgs: ["-v"], names: ["php.exe", "php"] },
	go: { label: "Go", version: "1.27.5", env: "GO_BIN", versionArgs: ["version"], names: ["go.exe", "go"] },
	python: {
		label: "Python",
		version: "3.15.3",
		env: "PYTHON_BIN",
		versionArgs: ["--version"],
		names: ["python3.exe", "python.exe", "python3", "python"]
	},
	dotnet: { label: ".NET SDK", version: "10.0.405", env: "DOTNET_BIN", versionArgs: ["--version"], names: ["dotnet.exe", "dotnet"], downloadKey: "csharp" }
};

/*JDK 走 Adoptium：当前最新 LTS 为 25；win32-arm64 上游暂无 25 构建，保留 21 LTS*/
const JDK = {
	label: "JDK",
	version: "25",
	platformVersions: { "win32-arm64": "21" },
	env: "JAVA_HOME",
	versionArgs: ["-version"]
};

/*Rust 官方只有 rustup 安装器，没有便携压缩包：
  把 stable 工具链以 minimal profile 装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）*/
const RUST = { label: "Rust", version: "stable", env: "CARGO_BIN" };

/*Windows 上 Rust 用便携 MinGW-w64 + GNU 工具链，不要求机器装 Visual Studio 或 Windows SDK；
  ARM64 机器跑 x64 版 MinGW（Windows 自带 x64 模拟），产出 x64 程序，演示够用*/
const MINGW = { label: "MinGW-w64", version: "15.2.0", env: "" };
const PORTABLE_DIR_RE = new RegExp("^(" + Object.keys(RUNTIMES).join("|") + "|jdk|maven|mingw)-");

/*便携运行时目录名识别：doctor 展示与 toolchain 下载目录共用同一口径*/
export function isPortableRuntimeDir(name) {
	return isString(name) && (PORTABLE_DIR_RE.test(name) || name === "rustup" || name === "iisexpress");
}

/*Windows 用 GNU 工具链编译 Rust：dlltool / ld / gcc 全部来自上面的便携 MinGW*/
const RUST_GNU_TOOLCHAIN = "stable-x86_64-pc-windows-gnu";

/*在目录树里按相对路径找文件，最多往下找 depth 层（解压后的布局各不相同）*/
function findFile(root, relative, depth) {
	const direct = path.join(root, relative);
	if (isFile(direct)) return direct;
	if (depth <= 0) return "";
	for (const item of listDirs(root)) {
		const found = findFile(path.join(root, item), relative, depth - 1);
		if (found) return found;
	}
	return "";
}

function findBinary(dir, names) {
	for (const name of names) {
		const found = findFile(dir, name, 4);
		if (found) return found;
	}
	return "";
}

/*各系统的常见安装位置：图形界面启动的终端常常缺少 /usr/local/bin 这类目录*/
function commonPaths(name) {
	if (name === "go") {
		const goName = isWin ? "go.exe" : "go";
		const dirs = isWin
			? [
				...winProgramRoots.map(function (root) {
					return path.join(root, "Go", "bin");
				}),
				path.join(process.env.LOCALAPPDATA || "", "Programs", "Go", "bin"),
				path.join(process.env.USERPROFILE || "", "scoop", "apps", "go", "current", "bin")
			]
			: ["/usr/local/go/bin", "/usr/local/bin", "/opt/homebrew/bin", "/usr/lib/go/bin", "/usr/lib/golang/bin"];
		const list = dirs.map(function (dir) {
			return path.join(dir, goName);
		});
		/*带版本号的安装目录：/usr/lib/go-1.21、/opt/go1.22、~/sdk/go1.23、SDKMAN*/
		for (const base of isWin ? [] : ["/usr/lib", "/opt", path.join(os.homedir(), "sdk"), path.join(os.homedir(), ".sdkman/candidates/go")]) {
			for (const item of listDirs(base)) {
				if (/^go-?\d/i.test(item)) list.push(path.join(base, item, "bin", goName));
			}
		}
		return list;
	}
	if (name === "php") {
		if (isWin) {
			return winProgramRoots.map(function (root) {
				return path.join(root, "php", "php.exe");
			});
		}
		return ["/usr/local/bin/php", "/opt/homebrew/bin/php", "/usr/bin/php"];
	}
	if (name === "dotnet") {
		if (isWin) {
			return winProgramRoots.map(function (root) {
				return path.join(root, "dotnet", "dotnet.exe");
			}).concat([
				path.join(process.env.LOCALAPPDATA || "", "Microsoft", "dotnet", "dotnet.exe"),
				path.join(os.homedir(), ".dotnet", "dotnet.exe")
			]);
		}
		return [
			path.join(os.homedir(), ".dotnet", "dotnet"),
			"/usr/local/share/dotnet/dotnet",
			"/opt/homebrew/bin/dotnet",
			"/usr/share/dotnet/dotnet"
		];
	}
	if (isWin) {
		const base = path.join(process.env.LOCALAPPDATA || "", "Programs", "Python");
		return listDirs(base)
			.filter(function (item) {
				return /^Python3/i.test(item);
			})
			.sort()
			.reverse()
			.map(function (item) {
				return path.join(base, item, "python.exe");
			});
	}
	return ["/usr/bin/python3", "/usr/local/bin/python3", "/opt/homebrew/bin/python3"];
}

/*系统已装的运行时：环境变量 -> 常见安装目录 -> PATH*/
function systemBinary(name, def) {
	const explicit = process.env[def.env];
	if (explicit && isFile(explicit)) return explicit;
	for (const candidate of commonPaths(name)) {
		if (candidate && isFile(candidate)) return candidate;
	}
	const pathNames = name === "python" ? ["python3", "python"] : [isWin ? name + ".exe" : name];
	for (const candidate of pathNames) {
		if (canRun(candidate, def.versionArgs)) return candidate;
	}
	return "";
}

/*查找 JDK：JAVA_HOME -> 各系统常见安装目录和 IDE 自带 JBR -> 交给 PATH 的 java*/
function findJavaHome() {
	const javaBin = isWin ? "java.exe" : "java";
	const homes = [];
	if (process.env.JAVA_HOME) homes.push(process.env.JAVA_HOME);
	if (process.platform === "darwin") {
		homes.push(
			"/Applications/Android Studio.app/Contents/jbr/Contents/Home",
			"/Applications/IntelliJ IDEA.app/Contents/jbr/Contents/Home",
			"/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home",
			"/usr/local/opt/openjdk/libexec/openjdk.jdk/Contents/Home"
		);
		for (const name of listDirs("/Library/Java/JavaVirtualMachines")) {
			homes.push(path.join("/Library/Java/JavaVirtualMachines", name, "Contents", "Home"));
		}
	} else if (isWin) {
		for (const root of winProgramRoots) {
			const bases = ["Java", "Eclipse Adoptium", "Microsoft", "Amazon Corretto", "JetBrains"];
			for (const name of bases) {
				const base = path.join(root, name);
				for (const item of listDirs(base)) {
					const dir = path.join(base, item);
					/*JetBrains 系 IDE 的 JDK 在 jbr 子目录，其余安装包直接就是 JDK 根目录*/
					homes.push(isFile(path.join(dir, "bin", javaBin)) ? dir : path.join(dir, "jbr"));
				}
			}
			homes.push(path.join(root, "Android", "Android Studio", "jbr"));
		}
	} else {
		for (const base of ["/usr/lib/jvm", "/opt/java", "/opt/jdk", path.join(os.homedir(), ".sdkman/candidates/java")]) {
			for (const name of listDirs(base)) {
				homes.push(path.join(base, name));
			}
		}
	}
	for (const home of homes) {
		if (home && isFile(path.join(home, "bin", javaBin))) return home;
	}
	return "";
}

/*下载大小统一按 M 显示，保留一位小数*/
export function formatMegabytes(bytes) {
	const value = Math.max(0, Number(bytes) || 0);
	return (value / 1048576).toFixed(1) + "M";
}

/*下载进度：只显示百分比与已下载大小，用 \r 原地刷新同一行，不换行不滚动。
  不依赖 process.stdout.isTTY：Windows 的 Git Bash / mintty 里原生 node 进程常常检测不到 TTY，
  按非 TTY 分行输出会看起来一直在滚动，这里统一走单行原地刷新。
  没有 content-length（总大小未知）时只显示已下载大小*/
function createProgress(label, total) {
	let lastDrawAt = 0;
	let drawn = false;

	function line(received) {
		if (!total) {
			return "[" + label + "] 正在下载: 已下载 " + formatMegabytes(received);
		}
		const ratio = Math.min(1, received / total);
		const percent = Math.floor(ratio * 100);
		return "[" + label + "] 正在下载: 已下 " + percent + "%, " +
			formatMegabytes(received) + "/" + formatMegabytes(total);
	}

	function draw(received, final) {
		const now = Date.now();
		if (!final && drawn && now - lastDrawAt < 120) return;
		lastDrawAt = now;
		process.stdout.write("\r" + line(received) + (final ? "\n" : ""));
		drawn = true;
	}

	return {
		update: function (received) {
			draw(received, false);
		},
		finish: function (received) {
			draw(received, true);
		},
		/*失败时把还没结束的进度行换行收尾，错误信息从下一行开始打印*/
		abort: function () {
			if (drawn) process.stdout.write("\n");
		}
	};
}

const DOWNLOAD_ATTEMPTS = 3;

/*错误文案：保留主信息并带上 fetch 的底层原因（如 DNS 解析失败），方便判断网络问题*/
function errorText(error) {
	if (!error) return "未知错误";
	const message = error.message ? String(error.message) : String(error);
	const cause = error.cause && error.cause.message ? String(error.cause.message) : "";
	return cause && message.indexOf(cause) === -1 ? message + "（" + cause + "）" : message;
}

/*连续下载失败后的统一收尾：清空放置目录里的残留文件，并给出手动下载地址、放置目录与操作步骤*/
export function manualDownloadError(error, label, url, dir, steps) {
	/*清空失败目录里的残留；删不掉也不能挡住后面的手动下载提示*/
	try {
		fs.rmSync(dir, { recursive: true, force: true });
	} catch {
		/*清理失败不阻断手动下载提示*/
	}
	const result = new Error(
		errorText(error) + "\n" +
		"请手动下载 " + label + "：\n" +
		"  下载地址：" + url + "\n" +
		"  放置目录：" + dir + "（已清空该目录内的残留文件）\n" +
		"  操作方法：" + steps
	);
	result.manual = true;
	return result;
}

/*单次下载：请求、写入文件并显示进度；失败时清理半截文件，由 download() 统一决定是否重试*/
async function downloadOnce(label, url, dir) {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error("HTTP " + response.status);
	}
	const total = Number(response.headers.get("content-length") || 0);
	/*重定向后的最终地址才有真实文件名和扩展名*/
	const name = path.basename(new URL(response.url).pathname) || "download";
	const archive = path.join(dir, name);
	const progress = createProgress(label, total);
	let received = 0;
	/*计数流只累计字节并刷新进度，分片直接写给文件，不会把整个安装包读进内存*/
	const counter = new Transform({
		transform(chunk, _encoding, callback) {
			received += chunk.length;
			progress.update(received);
			callback(null, chunk);
		}
	});
	try {
		await pipeline(Readable.fromWeb(response.body), counter, fs.createWriteStream(archive));
	} catch (error) {
		progress.abort();
		fs.rmSync(archive, { force: true });
		throw new Error("下载中断（已下载 " + formatMegabytes(received) + (total ? "/" + formatMegabytes(total) : "") + "）：" +
			errorText(error));
	}
	progress.finish(received);
	return archive;
}

export async function download(label, url, dir) {
	let reason = "";
	/*连接失败、HTTP 错误、下载中途断流都算一次失败；连续 3 次失败后把原因交给调用方做手动下载指引*/
	for (let attempt = 1; attempt <= DOWNLOAD_ATTEMPTS; attempt++) {
		try {
			return await downloadOnce(label, url, dir);
		} catch (error) {
			reason = errorText(error);
			if (attempt < DOWNLOAD_ATTEMPTS) {
				console.log("[" + label + "] 第 " + attempt + " 次下载失败（" + reason + "），" + attempt + " 秒后重试…");
				await sleep(1000 * attempt);
			}
		}
	}
	throw new Error("已连续 " + DOWNLOAD_ATTEMPTS + " 次下载失败：" + reason);
}

/*下载失败统一转手动下载提示；manualDir 用于下载目录与提示/清理目录不同的场景（如 Maven 暂存目录）*/
export async function downloadWithManualHint(label, url, downloadDir, steps, manualDir) {
	try {
		return await download(label, url, downloadDir);
	} catch (error) {
		throw manualDownloadError(error, label, url, manualDir === undefined ? downloadDir : manualDir, steps);
	}
}

/*Windows 上解压必须交给系统自带的 bsdtar：Git Bash / MSYS 的 GNU tar 会排在 PATH 前面，
  它把 C:\... 的盘符当成远程主机（Cannot connect to c:），而且不支持解 zip*/
const TAR_BIN = (function () {
	if (isWin) {
		const systemTar = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe");
		if (isFile(systemTar)) return systemTar;
	}
	return "tar";
})();

/*tar 在 macOS / Linux / Windows 10+ 都自带，.tar.gz 和 .zip 都能解；
  压缩包类型看文件头而不是扩展名：Adoptium 下载地址重定向后可能是不带后缀的 GUID 文件名，
  只按 .zip 判断会把 zip 当成 tar.gz 去解（Windows 上 JDK 就是这么挂的）；
  没有 tar（精简版 Linux 容器、Windows 7）时给出可执行的补救办法，而不是抛 ENOENT*/
export function extract(archive, dir) {
	const head = Buffer.alloc(2);
	try {
		const fd = fs.openSync(archive, "r");
		fs.readSync(fd, head, 0, 2, 0);
		fs.closeSync(fd);
	} catch {
		/*读不到文件头时按 tar.gz 处理，后续由解压命令决定是否报错*/
	}
	/*"PK" = zip，其余按 gzip 压缩的 tar 处理*/
	const isZip = head[0] === 0x50 && head[1] === 0x4b;
	const args = isZip ? ["-xf", archive, "-C", dir] : ["-xzf", archive, "-C", dir];
	try {
		execFileSync(TAR_BIN, args, { stdio: "inherit" });
	} catch (error) {
		if (error && error.code === "ENOENT") {
			throw new Error("当前系统没有 tar 命令：" + (isWin
				? "请确认系统是 Windows 10 1803 及以上（自带 tar），或安装 tar 后重试。"
				: "请先安装 tar（如 apt install tar / yum install tar）后重试。"));
		}
		throw new Error("解压失败（" + path.basename(archive) + "）：压缩包可能下载不完整，删除 " +
			path.relative(projectRoot, dir) + " 后重试。");
	}
}

/*runtime/ 里已经装好就直接复用：标记文件优先，其次在目录里找可执行文件*/
function reuse(dir, names, versionArgs) {
	const marker = markerPath(dir);
	if (isFile(marker)) {
		const cached = fs.readFileSync(marker, "utf8").trim();
		if (cached && isFile(cached)) return cached;
	}
	if (!fs.existsSync(dir)) return "";
	const existing = findBinary(dir, names);
	if (existing && (!versionArgs || canRun(existing, versionArgs))) {
		fs.writeFileSync(marker, existing);
		return existing;
	}
	return "";
}

/*下载并解压到 runtime/ 下的指定目录，返回可执行文件路径（已装好的由调用方提前 reuse 复用）*/
async function install(def, url, dir, names, versionArgs) {
	const label = def.label;
	const version = def.version;
	console.log("[" + label + "] 正在下载便携版 " + label + " " + version + " 到 " + path.relative(projectRoot, dir) + " …");
	/*目录里可能留着上次中断留下的半成品：先清空再解压，否则残留的坏可执行文件会先被 findBinary 找到，
	  让之后每次都报“无法在当前系统执行”，重新下载也救不回来*/
	if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	const archive = await downloadWithManualHint(label, url, dir,
		"下载压缩包后解压到上述目录（目录内应能找到 " + names.join(" 或 ") + "），放好后重新执行当前启动命令");
	try {
		extract(archive, dir);
	} finally {
		fs.rmSync(archive, { force: true });
	}

	const binary = findBinary(dir, names);
	if (!binary) throw new Error("便携版 " + label + " 解压后找不到可执行文件：" + dir);
	/*先补执行位再试运行：有些包（尤其是 Windows 上重新打过的 tar.gz）解出来是 644，
	  少了这一步会在 Linux / macOS 上误报“无法在当前系统执行”*/
	if (!isWin) fs.chmodSync(binary, 0o755);
	if (!canRun(binary, versionArgs)) {
		throw new Error("便携版 " + label + " 无法在当前系统执行：" + binary);
	}
	fs.writeFileSync(markerPath(dir), binary);
	console.log("[" + label + "] 已就绪：" + binary);
	return binary;
}

function markerPath(dir) {
	return path.join(dir, ".ready");
}

/*没有可指定路径的环境变量时（如 MinGW），错误提示里不提「用 XXX 指定」*/
function envHint(def) {
	return def.env ? "，或用 " + def.env + " 指定" : "";
}

/*下载前检查：默认一律自动下载；shearphoto_no_download=1 时禁用下载并给出提示*/
function confirmInstall(def, url) {
	if (process.env.shearphoto_no_download) {
		throw new Error("未找到 " + def.label + "，且已设置 shearphoto_no_download 禁用下载。请先安装 " + def.label + envHint(def) + "。");
	}
	if (!url) {
		throw new Error("未找到 " + def.label + "，且 SETTINGS.runtimeDownloads 没有配置当前平台（" + platformKey +
			"）的下载地址。请在 apps/shearphoto/appConfig.js 里配置，或先安装 " + def.label + envHint(def) + "。");
	}
}

/**
 * 返回可用的运行时路径：runtime/ 里装好就直接用，其次是系统已装的，
 * 都没有就自动下载到 runtime/；下载失败或平台不支持时抛出带指引的错误。
 */
export async function ensureRuntime(name) {
	const def = RUNTIMES[name];
	if (!def) throw new Error("未知的运行时：" + name);
	/*downloadKey 用于目录 / 下载地址与后端目录不一致的情况（如 C# 后端的 .NET SDK 收在 runtime/csharp）*/
	const key = def.downloadKey || name;
	const dir = path.join(runtimeRoot, key, name + "-" + def.version + "-" + platformKey);
	const cached = reuse(dir, def.names, def.versionArgs);
	if (cached) return cached;
	if (!process.env.shearphoto_portable) {
		const system = systemBinary(name, def);
		if (system) return system;
	}
	const url = runtimeUrl(key);
	confirmInstall(def, url);
	return install(def, url, dir, def.names, def.versionArgs);
}

/**
 * 返回 JDK 根目录：runtime/ 里装好就直接用，其次是系统已装的，
 * 都没有就自动下载到 runtime/；只有 PATH 里的 java 时返回空字符串，交给 Maven 自己找。
 */
export async function ensureJdk() {
	const javaName = isWin ? "java.exe" : "java";
	const version = JDK.platformVersions[platformKey] || JDK.version;
	const dir = path.join(runtimeRoot, "java", "jdk-" + version + "-" + platformKey);
	const cached = reuse(dir, [javaName], JDK.versionArgs);
	if (cached) return path.dirname(path.dirname(cached));
	if (!process.env.shearphoto_portable) {
		const system = findJavaHome();
		if (system) return system;
		if (canRun(javaName, JDK.versionArgs)) return "";
	}
	const def = { label: JDK.label, version: version, env: JDK.env };
	const url = runtimeUrl("java");
	confirmInstall(def, url);
	const java = await install(def, url, dir, [javaName], JDK.versionArgs);
	return path.dirname(path.dirname(java));
}

/*便携 MinGW-w64：返回 bin 目录，gcc / ld / dlltool 都在里面*/
async function ensureMingw() {
	const dir = path.join(runtimeRoot, "rust", "mingw-" + MINGW.version);
	const cached = reuse(dir, ["gcc.exe"], ["--version"]);
	if (cached) return path.dirname(cached);
	const url = runtimeUrl("mingw");
	confirmInstall(MINGW, url);
	return path.dirname(await install(MINGW, url, dir, ["gcc.exe"], ["--version"]));
}

/*把 GNU 工具链设为默认：已装过只切默认，没装过才补装（minimal，只多一个 host 工具链）*/
function ensureGnuToolchain(rustup, env) {
	const childEnv = { ...process.env, ...env };
	let installed = "";
	try {
		installed = execFileSync(rustup, ["toolchain", "list"], { encoding: "utf8", env: childEnv, stdio: ["ignore", "pipe", "ignore"] });
	} catch {
		/*未安装时按空列表处理，后续补装 GNU 工具链*/
	}
	if (!installed.includes(RUST_GNU_TOOLCHAIN)) {
		console.log("[rust] 正在安装 GNU 工具链（" + RUST_GNU_TOOLCHAIN + "）…");
		execFileSync(rustup, ["toolchain", "install", RUST_GNU_TOOLCHAIN, "--profile", "minimal"], { stdio: "inherit", env: childEnv });
	}
	execFileSync(rustup, ["default", RUST_GNU_TOOLCHAIN], { stdio: "ignore", env: childEnv });
}

/*Windows 上的 GNU 编译链路：MinGW 的 bin 放到 PATH 最前面（否则 Git Bash 的 /usr/bin
  会先命中 GNU 版 link / ld），rustup 已在位时顺手把 gnu 工具链设为默认*/
async function useMingw(env) {
	const mingwBin = await ensureMingw();
	/*env 里还没有 PATH 时沿用当前进程的 PATH，键名跟着当前进程（Windows 上可能是 Path）*/
	prependEnvPath(env, mingwBin);
	const rustup = path.join(env.CARGO_HOME, "bin", "rustup.exe");
	if (isFile(rustup)) ensureGnuToolchain(rustup, env);
}

/*系统已装的 cargo：CARGO_BIN -> ~/.cargo/bin -> PATH；CARGO_BIN 填错时直接报错，不静默跳过*/
function findSystemCargo() {
	const name = isWin ? "cargo.exe" : "cargo";
	const explicit = process.env.CARGO_BIN;
	if (explicit) {
		if (isFile(explicit)) return explicit;
		throw new Error("CARGO_BIN 指向的文件不存在：" + explicit);
	}
	const home = path.join(os.homedir(), ".cargo", "bin", name);
	if (isFile(home)) return home;
	if (canRun(name, ["--version"])) return name;
	return "";
}

/**
 * 返回 cargo 可执行文件和它需要的环境变量：
 * 优先用系统已装的 Rust；没有就自动下载官方 rustup-init，
 * 以 minimal profile 把 stable 工具链装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）。
 * Windows 走 GNU 工具链 + 便携 MinGW：不要求机器装 Visual Studio 或 Windows SDK。
 */
export async function ensureCargo() {
	const dir = path.join(runtimeRoot, "rust", "rustup");
	const cargoName = isWin ? "cargo.exe" : "cargo";
	const env = {
		RUSTUP_HOME: path.join(dir, "home"),
		CARGO_HOME: path.join(dir, "cargo"),
		/*rustup-init 下载工具链与更新也走 rsproxy 国内镜像，避免再直连 static.rust-lang.org*/
		RUSTUP_DIST_SERVER: "https://rsproxy.cn",
		RUSTUP_UPDATE_ROOT: "https://rsproxy.cn/rustup"
	};
	const portable = path.join(env.CARGO_HOME, "bin", cargoName);

	if (isFile(portable)) {
		if (isWin) await useMingw(env);
		return { path: portable, env };
	}
	if (!process.env.shearphoto_portable) {
		const system = findSystemCargo();
		/*系统 cargo 用它自己的工具链，环境变量原样透传*/
		if (system) return { path: system, env: {} };
	}

	/*编译 Rust 还要系统具备链接工具，先检查再下载：省得下完 300MB 才看到报错*/
	if (process.platform === "darwin" && !canRun("xcode-select", ["-p"])) {
		throw new Error("macOS 编译 Rust 需要 Xcode Command Line Tools，请先执行 xcode-select --install 后重试。");
	}
	/*Windows 先备好便携 MinGW，rustup-init 装完后直接就能编译*/
	if (isWin) await useMingw(env);

	const url = runtimeUrl("rust");
	confirmInstall(RUST, url);
	fs.mkdirSync(dir, { recursive: true });
	console.log("[" + RUST.label + "] 正在下载官方 rustup 安装器到 " + path.relative(projectRoot, dir) + " …");
	const installer = await downloadWithManualHint(RUST.label, url, dir,
		"下载 rustup-init 安装器后运行它完成 Rust 安装（Windows 为 rustup-init.exe；macOS / Linux 先 chmod +x），完成后重新执行当前启动命令");
	if (!isWin) fs.chmodSync(installer, 0o755);
	const args = [
		"-y",
		"--no-modify-path",
		"--profile", "minimal",
		"--default-toolchain", RUST.version
	];
	/*Windows 直接装 GNU host，少下一份 MSVC 工具链*/
	if (isWin) args.push("--default-host", "x86_64-pc-windows-gnu");
	try {
		execFileSync(installer, args, {
			stdio: "inherit",
			env: { ...process.env, ...env }
		});
	} finally {
		fs.rmSync(installer, { force: true });
	}
	if (!isFile(portable)) {
		throw new Error("Rust 安装完成后找不到 cargo：" + portable);
	}
	if (isWin) ensureGnuToolchain(path.join(env.CARGO_HOME, "bin", "rustup.exe"), env);
	console.log("[" + RUST.label + "] 已就绪：" + portable);
	return { path: portable, env };
}

/*IIS Express 官方只发 MSI：用管理安装（msiexec /a）解包到 runtime/aspx/iisexpress，
  不写注册表、不需要管理员，和 PHP / JDK 的便携运行时一个思路。
  系统装了（Program Files）就用系统的；shearphoto_portable=1 强制用 runtime/ 里的解包版*/
const IIS_EXPRESS = { label: "IIS Express", version: "10.0.2001", env: "IIS_EXPRESS_BIN" };

/*IIS Express 可执行文件：IIS_EXPRESS_BIN -> Program Files 下的安装目录*/
function findIisExpress() {
	const explicit = process.env.IIS_EXPRESS_BIN;
	if (explicit && isFile(explicit)) return explicit;
	for (const root of winProgramRoots) {
		const candidate = path.join(root, "IIS Express", "iisexpress.exe");
		if (isFile(candidate)) return candidate;
	}
	return "";
}

/**
 * 返回可用的 iisexpress.exe：系统装了直接用，没装就自动下载官方 MSI 并解包进
 * runtime/aspx/iisexpress（不注册、不需要管理员）。
 */
export async function ensureIisExpress() {
	if (!isWin) {
		throw new Error("ASPX 版只能在 Windows 上运行（需要 IIS Express + .NET Framework 4.8）");
	}
	const system = process.env.shearphoto_portable ? "" : findIisExpress();
	if (system) return system;

	const dir = path.join(runtimeRoot, "aspx", "iisexpress");
	const cached = reuse(dir, ["iisexpress.exe"]);
	if (cached) return cached;

	const url = runtimeUrl("aspx");
	confirmInstall(IIS_EXPRESS, url);
	console.log("[" + IIS_EXPRESS.label + "] 正在下载 " + IIS_EXPRESS.label + " " + IIS_EXPRESS.version +
		" 到 " + path.relative(projectRoot, dir) + " …");
	fs.mkdirSync(dir, { recursive: true });
	const extractDir = path.join(dir, "files");
	const msi = await downloadWithManualHint(IIS_EXPRESS.label, url, dir,
		"下载 MSI 后放到上述目录并解包到 " + extractDir +
		"（可执行 msiexec /a <MSI 文件> /qn TARGETDIR=\"" + extractDir + "\"），或者直接安装 IIS Express，完成后重新执行当前启动命令");
	const msiName = path.basename(msi);
	const target = path.join(dir, "files");
	fs.mkdirSync(target, { recursive: true });
	try {
		/*管理安装只解包文件，不写注册表；/qn 静默，失败时由 msiexec 返回非 0*/
		execFileSync("msiexec", ["/a", msi, "/qn", "TARGETDIR=" + target], { stdio: "inherit" });
	} catch (error) {
		throw new Error("IIS Express 解包失败（" + error.message + "）：请重试，或改用“以管理员身份运行”的终端再执行本命令。");
	} finally {
		fs.rmSync(msi, { force: true });
		/*管理安装会把 MSI 本身也复制进目标目录，删掉这个安装包，只留解包后的绿色运行时*/
		fs.rmSync(path.join(target, msiName), { force: true });
	}
	const exe = findBinary(dir, ["iisexpress.exe"]);
	if (!exe) {
		throw new Error("IIS Express 解包后找不到 iisexpress.exe：" + dir);
	}
	fs.writeFileSync(markerPath(dir), exe);
	console.log("[" + IIS_EXPRESS.label + "] 已就绪：" + exe);
	return exe;
}
