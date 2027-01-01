/**
 * 生产构建编排：带 ShearPhoto 本地包的项目先构建 ESM 与 npm 包，再构建前端工作区；
 * hasPackage: false 的项目（直接依赖 npm shearphoto）跳过包构建，只构建前端自身。
 * 运行：npm run build
 */
import { ensureDependencies, runNpmCommand } from "./deps.mjs";
import { resolveDemoTarget } from "./settings.mjs";

function run(args) {
	return runNpmCommand(args, {
		stdio: "inherit",
		failureMessage: function (cmdArgs, code) {
			return "命令失败（" + cmdArgs.join(" ") + "），退出码 " + code;
		}
	});
}

(async function () {
	const demo = resolveDemoTarget();
	/*首次运行（没有 node_modules）先自动 npm ci，不需要用户手动安装*/
	if (!(await ensureDependencies())) process.exit(1);
	if (!demo.hasPackage) {
		console.log("[build] " + demo.label + " 未关联 npm 包，跳过 ESM 与 npm 包构建");
	} else if (demo.useNpmPackage) {
		console.log("[build] " + demo.name + " 的 isGet_Node_modules = true，跳过 packages/shearphoto 构建");
	} else {
		console.log("[build] 构建 ESM 模块入口");
		await run(["run", "build:esm"]);
		console.log("[build] 构建 npm 包");
		await run(["run", "build", "-w", "shearphoto"]);
	}
	if (demo.hasPackage) {
		const sourceLabel = demo.useNpmPackage ? "node_modules 里的 shearphoto 正式包" : "npm 包产物";
		console.log("[build] 构建 " + demo.label + "（消费 " + sourceLabel + "）");
	} else {
		console.log("[build] 构建 " + demo.label);
	}
	await run(["run", "build", "-w", demo.workspace]);
	console.log("[build] 全部完成");
})().catch(function (error) {
	console.error("[build] " + error.message);
	process.exit(1);
});
