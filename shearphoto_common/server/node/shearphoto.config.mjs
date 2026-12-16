/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - Node.js 后端配置
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（Node.js 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 * 本文件是 Node.js 后端唯一需要修改的配置文件。
 * 业务逻辑（鉴权、配额、入库）写在同目录 shearphoto.mjs 里 class ShearPhoto 的底部，
 * 两个方法 beforeSave / afterSave，接口字段约定见 README.md。
 *
 * 当前接口行为：
 *   - 只校验图片类型、大小、宽高和比例，然后原样保存；
 *   - 任意一张不合格都会整批拒绝，不会保存部分文件；
 *   - 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留。
 *
 * 可配置路径：
 *   保存目录：saveDir，必填，未配置会直接报错；主程序原样使用，不做任何拼接
 *   返回前缀：saveUrl，必填，未配置会直接报错；主程序原样使用，必须是可直接访问的完整地址
 */

export const CONFIG = {

	// 截图保存目录：必填，主程序原样使用，不做拼接
	// 相对路径按进程工作目录解析（npm run node-dev 从 server/node 启动）
	// 需要固定位置就写绝对路径；目录不存在时会自动递归创建，需要进程有写权限
	saveDir: "../../static/file/shearphoto_file",

	// 返回给前端的图片 URL 前缀：必填，主程序原样使用，不补斜杠、不改分隔符，必须是可直接访问的完整地址
	// 前端不再拼接任何前缀，这里必须写成浏览器能直接访问的完整地址：
	// 根路径（/static/file/shearphoto_file/）或完整 URL（https://cdn.example.com/shot/）
	// 开发演示由 Vite 把 /static/file 映射到 shearphoto_common/static/file
	saveUrl: "/static/file/shearphoto_file/",

	// 截框比例：所有图片都必须符合其中之一；支持 1、0.75、"3/4" 等写法；false / 0 表示不校验
	// 数组即多种比例，例如 [1, 0.75]：每张图片符合其中任意一种即可
	proportional: [1, 0.75],

	// 比例容差："auto" 推荐，自动按像素取整容差；0 表示严格比例（100x99 也会拒绝）
	// 数字表示固定像素容差，例如 1、2；auto 规则：至少 0.5px，宽高 ≥50px 时 1px，大图 1%
	proportionalTolerance: "auto",

	// 允许接收的图片类型：jpg、jpeg、png、gif、webp
	// 只允许这里列出的类型，留空或类型不在列表时直接报错
	// jpg 也可以写成 jpeg；按上传文件的真实格式判断
	imageTypes: ["jpg", "png", "gif"],

	// 上传图片宽高限制：当前统一上限 250
	//  - 数字写法：所有图片宽高统一限制为该数字，0 表示不限制；
	//    最多张数由 upMaxCount 控制。
	//  - 数组写法：第 1 项对应第 1 张图、第 2 项对应第 2 张图，数组长度即单次最多张数；
	//    某项为 0 表示该张不限制宽高；此时 upMaxCount 忽略。
	//    例如 [250, 100, 50, 40] 表示最多 4 张，宽高分别不能超过 250、100、50、40。
	upMaxWH: 250,

	// 单次最多可上传的图片数量；当前 3，0 表示不限制张数
	// 仅当 upMaxWH 为数字时生效；upMaxWH 为数组时忽略本项（数组长度即最多张数）
	upMaxCount: 3,

	// 单张输出图的大小上限（MB）；原图不会上传，这里限制的是截图输出
	uploadMaxSize: 5,

	// 跨域部署时填写前端域名，例如 "https://www.example.com"；留空不输出 CORS 头
	// 填写具体域名时会输出 Vary: Origin，并缓存 OPTIONS 预检结果
	cors: "",

	// ---------------- 以下三项是 Node.js 版独有（PHP 对应 php.ini 和启动参数） ----------------

	// 接口监听端口；接口地址与 Java 版一致：POST /api/shearphoto
	// 也可以启动时用参数覆盖：node shearphoto.mjs 59527
	port: 59527,

	// 接口监听地址；需要局域网直接访问接口时改成 "0.0.0.0"
	host: "127.0.0.1",

	// 单次请求总体积上限（MB），相当于 php.ini 的 post_max_size；0 表示不限制
	postMaxSize: 50

};
