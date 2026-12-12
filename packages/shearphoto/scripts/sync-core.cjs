/*
 * 把主项目的 ShearPhoto 核心、CSS、图片同步到 npm 包源码目录。
 * 运行：npm run sync
 */
const fs = require("fs");
const path = require("path");

const packageRoot = path.resolve(__dirname, "..");
const projectRoot = path.resolve(packageRoot, "../..");
const coreRoot = path.join(projectRoot, "shearphoto_common", "static");
const targetCore = path.join(packageRoot, "src/core");
const targetImages = path.join(packageRoot, "images");
const targetJs = path.join(packageRoot, "js");
const targetAlbum = path.join(packageRoot, "album");
const targetCss = path.join(packageRoot, "src/style.css");

function copyFile(from, to) {
	fs.mkdirSync(path.dirname(to), { recursive: true });
	fs.copyFileSync(from, to);
}

function copyDir(from, to) {
	fs.mkdirSync(to, { recursive: true });
	fs.readdirSync(from).forEach(function(name) {
		/*跳过 .DS_Store 等隐藏文件，避免同步进 npm 包*/
		if (name.charAt(0) === ".") return;
		const source = path.join(from, name);
		const target = path.join(to, name);
		if (fs.statSync(source).isDirectory()) {
			copyDir(source, target);
		} else {
			fs.copyFileSync(source, target);
		}
	});
}

/*复制前先清空目标目录，避免主项目删除的文件在 npm 包里残留*/
function emptyDir(dir) {
	fs.mkdirSync(dir, { recursive: true });
	fs.readdirSync(dir).forEach(function(name) {
		fs.rmSync(path.join(dir, name), { recursive: true, force: true });
	});
}

if (!fs.existsSync(coreRoot)) {
	console.error("找不到 shearphoto_common，请确认包目录位于主项目内。");
	process.exit(1);
}

emptyDir(targetCore);
copyFile(path.join(coreRoot, "js/ShearPhoto.js"), path.join(targetCore, "ShearPhoto.js"));
copyFile(path.join(coreRoot, "js/alloyimage.js"), path.join(targetCore, "alloyimage.js"));

var css = fs.readFileSync(path.join(coreRoot, "css/ShearPhoto.css"), "utf8");
css = css.replace(/\n\s*background:\s*url\(\);\s*\n/g, "\n");
fs.writeFileSync(targetCss, css);

emptyDir(targetImages);
copyDir(path.join(coreRoot, "images"), targetImages);
/*相册模块：清单 + 每张原图一个按需加载的模块，npm 用户直接 import，不用再 copy 图片*/
emptyDir(targetAlbum);
copyDir(path.join(coreRoot, "js/album"), targetAlbum);
emptyDir(targetJs);
copyFile(path.join(coreRoot, "js/effects-worker.js"), path.join(targetJs, "effects-worker.js"));
copyFile(path.join(coreRoot, "js/alloyimage.js"), path.join(targetJs, "alloyimage.js"));
/*HEIC 解码器按需加载，同时保留其 MIT 许可证*/
copyFile(path.join(coreRoot, "js/heic2any.min.js"), path.join(targetJs, "heic2any.min.js"));
copyFile(path.join(coreRoot, "js/LICENSE.heic2any.txt"), path.join(targetJs, "LICENSE.heic2any.txt"));
/*GIF 动画编解码按需加载，同时保留其 MIT 许可证*/
copyFile(path.join(coreRoot, "js/modern-gif.min.js"), path.join(targetJs, "modern-gif.min.js"));
copyFile(path.join(coreRoot, "js/LICENSE.modern-gif.txt"), path.join(targetJs, "LICENSE.modern-gif.txt"));
/*页面与特效 Worker 共用的工具（截断 GIF 修复等），只有一份实现*/
copyFile(path.join(coreRoot, "js/effects-shared.js"), path.join(targetJs, "effects-shared.js"));
console.log("ShearPhoto core synced.");
