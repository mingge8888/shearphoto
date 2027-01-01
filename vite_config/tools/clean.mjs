#!/usr/bin/env node
/**
 * 一键清理：构建产物、所有 node_modules（含 Vite / 图片压缩缓存）、演示截图输出和后端便携运行时。
 * 只删下面清单里的路径，不碰源码、依赖锁定文件以及 .codebuddy、.trae（项目级规则与 Skill 等本地配置）、.screenshots、.trae-html-share-packages。
 * 运行：npm run clean；npm run cleanAll（--all）会连 .git 一起删掉。
 */
import fs from "node:fs";
import path from "node:path";
import { SETTINGS, mainPath, projectRoot as root, resolveDemo } from "./settings.mjs";

const demos = Object.keys(SETTINGS.profileConf).map(resolveDemo);
const hasPackage = demos.some(function(demo) {
	return demo.hasPackage === true;
});
const packageDist = path.resolve(mainPath, SETTINGS.packageDist);
const packageRoot = path.dirname(packageDist);
const targets = [];
for (const demo of demos) {
	targets.push([demo.label + "构建产物", path.join(demo.frontendRoot, "dist")]);
}
if (hasPackage) targets.push(["npm 包构建产物", packageDist]);
for (const demo of demos) {
	targets.push([demo.label + "依赖", path.join(demo.frontendRoot, "node_modules")]);
}
if (hasPackage) targets.push(["npm 包依赖", path.join(packageRoot, "node_modules")]);
targets.push(
	["根依赖", path.join(root, "node_modules")],
	["后端便携运行时", path.join(root, "runtime")]
);
/*--all（npm run cleanAll）：在常规清理基础上连 .git 一起删掉*/
if (process.argv.includes("--all")) {
	targets.push(["Git 仓库（.git）", path.join(root, ".git")]);
}

let removed = 0;

for (const item of targets) {
	if (!fs.existsSync(item[1])) continue;
	fs.rmSync(item[1], { recursive: true, force: true });
	removed++;
	console.log("[clean] 已删除 " + item[0] + "：" + path.relative(root, item[1]));
}

/*演示截图输出：保留 .gitkeep，其余清空；静态根取 urlMap 第一条（与构建产物前缀同源）*/
const staticRoot = Object.keys(SETTINGS.urlMap)[0];
const shotsDir = path.resolve(mainPath, staticRoot, "file", "shearphoto_file");
let shots = 0;
if (fs.existsSync(shotsDir)) {
	for (const name of fs.readdirSync(shotsDir)) {
		if (name.charAt(0) === ".") continue;
		fs.rmSync(path.join(shotsDir, name), { recursive: true, force: true });
		shots++;
	}
	if (shots) console.log("[clean] 已删除演示截图 " + shots + " 个：" + path.relative(root, shotsDir));
}

console.log(removed || shots ? "[clean] 清理完成" : "[clean] 没有需要清理的内容");
