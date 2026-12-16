#!/usr/bin/env node
/**
 * 后端运行环境引导：系统装了就直接用；没装就询问用户，确认后下载官方便携版到 runtime/<后端>/ 下。
 * 目标：npm run php-dev / go-dev / py-dev / java-dev 在 Windows / macOS / Linux 上只打一条命令就能跑。
 *
 * 环境变量：
 *   PHP_BIN / GO_BIN / PYTHON_BIN   指定可执行文件（优先于自动探测）
 *   JAVA_HOME                       指定 JDK 目录
 *   SHEARPHOTO_PORTABLE=1           忽略系统已装的运行时，统一使用 runtime/ 里的便携版
 *   SHEARPHOTO_INSTALL=1            非交互终端下也直接下载（CI 用）
 *   SHEARPHOTO_NO_DOWNLOAD=1        禁用下载，没装运行时时直接报错
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const isWin = process.platform === "win32";
const platformKey = process.platform + "-" + process.arch;
/*Windows 的 Program Files 可能在别的盘，统一从环境变量取根目录，不写死 C:\Program Files*/
const winProgramRoots = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.ProgramW6432].filter(Boolean);
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/*官方便携包：版本固定、下载地址不可变；新增平台只需要补一条 URL*/
const RUNTIMES = {
	php: {
		label: "PHP",
		version: "8.5.7",
		size: "约 15 MB",
		env: "PHP_BIN",
		versionArgs: ["-v"],
		names: ["php.exe", "php"],
		urls: {
			"darwin-x64": "https://dl.static-php.dev/static-php-cli/common/php-8.5.7-cli-macos-x86_64.tar.gz",
			"darwin-arm64": "https://dl.static-php.dev/static-php-cli/common/php-8.5.7-cli-macos-aarch64.tar.gz",
			"linux-x64": "https://dl.static-php.dev/static-php-cli/common/php-8.5.7-cli-linux-x86_64.tar.gz",
			"linux-arm64": "https://dl.static-php.dev/static-php-cli/common/php-8.5.7-cli-linux-aarch64.tar.gz",
			"win32-x64": "https://dl.static-php.dev/static-php-cli/windows/spc-min/php-8.5.7-cli-win.zip",
			"win32-arm64": "https://dl.static-php.dev/static-php-cli/windows/spc-min/php-8.5.7-cli-win.zip"
		}
	},
	go: {
		label: "Go",
		version: "1.27.5",
		size: "约 70 MB",
		env: "GO_BIN",
		versionArgs: ["version"],
		names: ["go.exe", "go"],
		urls: {
			"darwin-x64": "https://go.dev/dl/go1.27.5.darwin-amd64.tar.gz",
			"darwin-arm64": "https://go.dev/dl/go1.27.5.darwin-arm64.tar.gz",
			"linux-x64": "https://go.dev/dl/go1.27.5.linux-amd64.tar.gz",
			"linux-arm64": "https://go.dev/dl/go1.27.5.linux-arm64.tar.gz",
			"win32-x64": "https://go.dev/dl/go1.27.5.windows-amd64.zip",
			"win32-arm64": "https://go.dev/dl/go1.27.5.windows-arm64.zip"
		}
	},
	python: {
		label: "Python",
		version: "3.12.16",
		size: "约 22 MB",
		env: "PYTHON_BIN",
		versionArgs: ["--version"],
		names: ["python3.exe", "python.exe", "python3", "python"],
		urls: {
			"darwin-x64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-x86_64-apple-darwin-install_only_stripped.tar.gz",
			"darwin-arm64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-aarch64-apple-darwin-install_only_stripped.tar.gz",
			"linux-x64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz",
			"linux-arm64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-aarch64-unknown-linux-gnu-install_only_stripped.tar.gz",
			"win32-x64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-x86_64-pc-windows-msvc-install_only_stripped.tar.gz",
			"win32-arm64": "https://github.com/astral-sh/python-build-standalone/releases/download/20261210/cpython-3.12.16+20261210-aarch64-pc-windows-msvc-install_only_stripped.tar.gz"
		}
	},
	dotnet: {
		label: ".NET SDK",
		version: "8.0.428",
		size: "约 200 MB",
		env: "DOTNET_BIN",
		versionArgs: ["--version"],
		names: ["dotnet.exe", "dotnet"],
		urls: {
			"darwin-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-osx-x64.tar.gz",
			"darwin-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-osx-arm64.tar.gz",
			"linux-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-linux-x64.tar.gz",
			"linux-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-linux-arm64.tar.gz",
			"win32-x64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-win-x64.zip",
			"win32-arm64": "https://builds.dotnet.microsoft.com/dotnet/Sdk/8.0.428/dotnet-sdk-8.0.428-win-arm64.zip"
		}
	}
};

/*JDK 走 Adoptium 官方 API：固定 21 LTS，下载地址由 API 按平台重定向*/
const JDK = {
	label: "JDK",
	version: "21",
	size: "约 190 MB",
	env: "JAVA_HOME",
	versionArgs: ["-version"],
	url: "https://api.adoptium.net/v3/binary/latest/21/ga/" +
		(process.platform === "darwin" ? "mac" : (isWin ? "windows" : "linux")) + "/" +
		(process.arch === "arm64" ? "aarch64" : "x64") + "/jdk/hotspot/normal/eclipse"
};

/*Rust 官方只有 rustup 安装器，没有便携压缩包：
  下载 rustup-init 到 runtime/，把 RUSTUP_HOME / CARGO_HOME 都指向 runtime/，
  用 minimal profile 静默安装 stable 工具链，用户目录不会多出 .cargo / .rustup*/
const RUST = {
	label: "Rust",
	version: "stable",
	size: "约 300 MB",
	env: "CARGO_BIN",
	urls: {
		"darwin-x64": "https://static.rust-lang.org/rustup/dist/x86_64-apple-darwin/rustup-init",
		"darwin-arm64": "https://static.rust-lang.org/rustup/dist/aarch64-apple-darwin/rustup-init",
		"linux-x64": "https://static.rust-lang.org/rustup/dist/x86_64-unknown-linux-gnu/rustup-init",
		"linux-arm64": "https://static.rust-lang.org/rustup/dist/aarch64-unknown-linux-gnu/rustup-init",
		"win32-x64": "https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe",
		"win32-arm64": "https://static.rust-lang.org/rustup/dist/aarch64-pc-windows-msvc/rustup-init.exe"
	}
};

/*后端运行环境统一放在仓库根目录的 runtime/（已加入 .gitignore）*/
function runtimeRoot() {
	return path.join(projectRoot, "runtime");
}

/*列出目录下的子目录名；目录不存在或无权限时返回空数组*/
function listDirs(dir) {
	try {
		return fs.readdirSync(dir, { withFileTypes: true })
			.filter(function (item) {
				return item.isDirectory();
			})
			.map(function (item) {
				return item.name;
			});
	} catch {
		return [];
	}
}

/*路径是否是普通文件（目录不能当可执行文件）*/
function isFile(target) {
	try {
		return fs.statSync(target).isFile();
	} catch {
		return false;
	}
}

/*命令能否直接执行（用于判断 PATH 里是否装了该工具）*/
function canRun(cmd, args) {
	try {
		execFileSync(cmd, args, { stdio: "ignore" });
		return true;
	} catch {
		return false;
	}
}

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
export function findJavaHome() {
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

/*询问用户是否下载：非交互终端只有显式设置 SHEARPHOTO_INSTALL=1 才继续*/
function askYesNo(question) {
	if (process.env.SHEARPHOTO_INSTALL) return Promise.resolve(true);
	if (!process.stdin.isTTY) return Promise.resolve(false);
	return new Promise(function (resolve) {
		const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
		rl.question(question, function (answer) {
			rl.close();
			resolve(/^y(es)?$/i.test(answer.trim()));
		});
	});
}

async function download(label, url, dir) {
	let response;
	/*大文件走 CDN，偶发连接被掐；重试两次比让用户重跑一遍 200MB 划算*/
	for (let attempt = 1; ; attempt++) {
		try {
			response = await fetch(url);
			break;
		} catch (error) {
			if (attempt >= 3) {
				throw new Error("下载失败（网络错误：" + error.message + "）：" + url + "，请检查网络后重试。");
			}
			console.log("[" + label + "] 连接中断，重试第 " + attempt + " 次…");
			await new Promise(function (resolve) {
				setTimeout(resolve, 1000 * attempt);
			});
		}
	}
	if (!response.ok || !response.body) {
		throw new Error("下载失败（HTTP " + response.status + "）：" + url);
	}
	const size = Number(response.headers.get("content-length") || 0);
	console.log("[" + label + "] 下载中" + (size ? "（约 " + Math.round(size / 1048576) + " MB）" : "") + "…");
	/*重定向后的最终地址才有真实文件名和扩展名*/
	const name = path.basename(new URL(response.url).pathname) || "download";
	const archive = path.join(dir, name);
	await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(archive));
	return archive;
}

/*tar 在 macOS / Linux / Windows 10+ 都自带，.tar.gz 和 .zip 都能解；
  压缩包类型看文件头而不是扩展名：Adoptium 下载地址重定向后可能是不带后缀的 GUID 文件名，
  只按 .zip 判断会把 zip 当成 tar.gz 去解（Windows 上 JDK 就是这么挂的）；
  没有 tar（精简版 Linux 容器、Windows 7）时给出可执行的补救办法，而不是抛 ENOENT*/
function extract(archive, dir) {
	const head = Buffer.alloc(2);
	try {
		const fd = fs.openSync(archive, "r");
		fs.readSync(fd, head, 0, 2, 0);
		fs.closeSync(fd);
	} catch {}
	/*"PK" = zip，其余按 gzip 压缩的 tar 处理*/
	const isZip = head[0] === 0x50 && head[1] === 0x4b;
	const args = isZip ? ["-xf", archive, "-C", dir] : ["-xzf", archive, "-C", dir];
	try {
		execFileSync("tar", args, { stdio: "inherit" });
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
	if (existing && canRun(existing, versionArgs)) {
		fs.writeFileSync(marker, existing);
		return existing;
	}
	return "";
}

/*下载并解压到 runtime/ 下的指定目录，返回可执行文件路径；已装过就直接复用*/
async function install(label, version, url, dir, names, versionArgs) {
	const existing = reuse(dir, names, versionArgs);
	if (existing) {
		console.log("[" + label + "] 已就绪：" + existing);
		return existing;
	}

	console.log("[" + label + "] 正在下载便携版 " + label + " " + version + " 到 " + path.relative(projectRoot, dir) + " …");
	fs.mkdirSync(dir, { recursive: true });
	const archive = await download(label, url, dir);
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

async function confirmInstall(name, def, url) {
	if (process.env.SHEARPHOTO_NO_DOWNLOAD) {
		throw new Error("未找到 " + def.label + "，且已设置 SHEARPHOTO_NO_DOWNLOAD 禁用下载。请先安装 " + def.label + "，或用 " + def.env + " 指定。");
	}
	if (!url) {
		throw new Error("暂不支持当前平台（" + platformKey + "）的自动下载，请先安装 " + def.label + "，或用 " + def.env + " 指定。");
	}
	const question = "[" + name + "] 未检测到 " + def.label + "，是否下载便携版 " + def.label + " " + def.version +
		" 到 runtime/ 目录（" + def.size + "，需要联网）？[y/N] ";
	const accepted = await askYesNo(question);
	if (!accepted) {
		throw new Error("已取消安装。请先安装 " + def.label + "，或用 " + def.env + " 指定后重试。");
	}
}

/**
 * 返回可用的运行时路径：runtime/ 里装好就直接用，其次是系统已装的，
 * 都没有就询问用户，确认后下载到 runtime/。
 * 用户拒绝、下载失败或平台不支持时抛出带指引的错误。
 */
export async function ensureRuntime(name) {
	const def = RUNTIMES[name];
	if (!def) throw new Error("未知的运行时：" + name);
	const dir = path.join(runtimeRoot(), name, name + "-" + def.version + "-" + platformKey);
	const cached = reuse(dir, def.names, def.versionArgs);
	if (cached) return cached;
	if (!process.env.SHEARPHOTO_PORTABLE) {
		const system = systemBinary(name, def);
		if (system) return system;
	}
	const url = def.urls[platformKey];
	await confirmInstall(name, def, url);
	return install(def.label, def.version, url, dir, def.names, def.versionArgs);
}

/**
 * 返回 JDK 根目录：runtime/ 里装好就直接用，其次是系统已装的，
 * 都没有就询问用户，确认后下载到 runtime/；只有 PATH 里的 java 时返回空字符串，交给 Maven 自己找。
 */
export async function ensureJdk() {
	const javaName = isWin ? "java.exe" : "java";
	const dir = path.join(runtimeRoot(), "java", "jdk-" + JDK.version + "-" + platformKey);
	const cached = reuse(dir, [javaName], JDK.versionArgs);
	if (cached) return path.dirname(path.dirname(cached));
	if (!process.env.SHEARPHOTO_PORTABLE) {
		const system = findJavaHome();
		if (system) return system;
		if (canRun(javaName, JDK.versionArgs)) return "";
	}
	await confirmInstall("java", JDK, JDK.url);
	const java = await install(JDK.label, JDK.version, JDK.url, dir, [javaName], JDK.versionArgs);
	return path.dirname(path.dirname(java));
}

/*Windows 是否装了 MSVC C++ 生成工具：cl 在 PATH（开发者命令提示符），或存在 Visual Studio 安装目录*/
function hasMsvcBuildTools() {
	if (canRun("where", ["cl"])) return true;
	for (const root of winProgramRoots) {
		if (root && listDirs(path.join(root, "Microsoft Visual Studio")).length) return true;
	}
	return false;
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
 * 优先用系统已装的 Rust；没有就问用户，确认后下载官方 rustup-init，
 * 以 minimal profile 把 stable 工具链装进 runtime/rust/rustup（RUSTUP_HOME / CARGO_HOME 都在里面）。
 */
export async function ensureCargo() {
	const dir = path.join(runtimeRoot(), "rust", "rustup");
	const cargoName = isWin ? "cargo.exe" : "cargo";
	const env = {
		RUSTUP_HOME: path.join(dir, "home"),
		CARGO_HOME: path.join(dir, "cargo")
	};
	const portable = path.join(env.CARGO_HOME, "bin", cargoName);
	if (isFile(portable)) return { path: portable, env };
	if (!process.env.SHEARPHOTO_PORTABLE) {
		const system = findSystemCargo();
		if (system) return { path: system, env: {} };
	}

	/*编译 Rust 还要系统具备链接工具，先检查再询问：确认完 300MB 下载才看到报错，等于白问一遍*/
	if (process.platform === "darwin" && !canRun("xcode-select", ["-p"])) {
		throw new Error("macOS 编译 Rust 需要 Xcode Command Line Tools，请先执行 xcode-select --install 后重试。");
	}
	/*Windows 默认用 MSVC 工具链：没有 C++ 生成工具时 rustup 能装完但编不了，先挡住，别白下 300MB*/
	if (isWin && !hasMsvcBuildTools()) {
		throw new Error("Windows 编译 Rust 需要 MSVC 生成工具：请安装 Visual Studio Build Tools 并勾选“使用 C++ 的桌面开发”，" +
			"或在“x64 Native Tools 命令提示符”里执行本命令；已装 MinGW 工具链的话请用 CARGO_BIN 指定 cargo 后重试。");
	}

	const url = RUST.urls[platformKey];
	await confirmInstall("rust", RUST, url);
	fs.mkdirSync(dir, { recursive: true });
	console.log("[" + RUST.label + "] 正在下载官方 rustup 安装器到 " + path.relative(projectRoot, dir) + " …");
	const installer = await download(RUST.label, url, dir);
	if (!isWin) fs.chmodSync(installer, 0o755);
	try {
		execFileSync(installer, [
			"-y",
			"--no-modify-path",
			"--profile", "minimal",
			"--default-toolchain", RUST.version
		], {
			stdio: "inherit",
			env: { ...process.env, ...env }
		});
	} finally {
		fs.rmSync(installer, { force: true });
	}
	if (!isFile(portable)) {
		throw new Error("Rust 安装完成后找不到 cargo：" + portable);
	}
	console.log("[" + RUST.label + "] 已就绪：" + portable);
	return { path: portable, env };
}
