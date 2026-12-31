/**
 * 生产构建编排：先构建 ESM 产物，再构建 npm 包，最后构建演示站。
 * 演示站构建消费 npm 包产物（模拟 npm install shearphoto），所以两者必须串行：先包、后演示站。
 * 运行：npm run build
 */
import { ensureDependencies, runNpmCommand } from "./deps.mjs";
import { useNpmPackage } from "./settings.mjs";

function run(args) {
	return runNpmCommand(args, {
		stdio: "inherit",
		failureMessage: function (cmdArgs, code) {
			return "命令失败（" + cmdArgs.join(" ") + "），退出码 " + code;
		}
	});
}

(async function () {
	/*首次运行（没有 node_modules）先自动 npm ci，不需要用户手动安装*/
	if (!(await ensureDependencies())) process.exit(1);
	if (useNpmPackage) {
		console.log("[build] is-shearphoto-node_modules = true，跳过 packages/shearphoto 构建");
		console.log("[build] 构建演示站（消费 node_modules 里的 shearphoto 正式包）");
		await run(["run", "build", "-w", "shearphoto-playground"]);
	} else {
		console.log("[build] 构建 ESM 模块入口");
		await run(["run", "build:esm"]);
		console.log("[build] 构建 npm 包");
		await run(["run", "build", "-w", "shearphoto"]);
		console.log("[build] 构建演示站（消费 npm 包产物）");
		await run(["run", "build", "-w", "shearphoto-playground"]);
	}
	console.log("[build] 全部完成");
})().catch(function (error) {
	console.error("[build] " + error.message);
	process.exit(1);
});
