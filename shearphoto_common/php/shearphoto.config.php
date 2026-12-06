<?php
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - 后端配置
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（PHP 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 */
/**
 * ShearPhoto 3.0 正式版 - 后端配置
 *
 * 所有目录建议使用绝对路径；返回给前端的图片地址由 saveURLWeb 决定。
 * 接入 TP / Laravel 时只需要改 saveURL、saveURLWeb 两项，其余保持默认即可。
 *
 * ★ 业务扩展：截图保存成功后的写库、OSS 上传、内容审核等逻辑，
 *   请写在 shearphoto.php 底部的【业务扩展区】，不需要改本文件。
 */

define('IOURL', dirname(dirname(__FILE__)));
//项目根目录
define('ShearURL', IOURL . DIRECTORY_SEPARATOR);
//带结尾斜杠的项目根目录，兼容 Windows 和 Linux

$ShearPhoto["config"] = array(

	/*截框比例：数字表示强制比例（如 1、3/4）；false 表示完全使用前端比例；0 表示按实际截框比例*/
	/*演示环境使用前端比例，方便体验 1:1 与 3:4；正式项目可按业务强制比例*/
	"proportional" => false,

	/*JPEG 质量：1-100；0 表示使用 PHP 默认质量。PNG / GIF 不受此项影响*/
	"quality" => 95,

	/*是否允许放大：false 时目标尺寸超过上传图片时按原图能提供的最大尺寸输出，避免放大造成模糊*/
	"allow_upscale" => false,

	/*是否强制输出 JPG；false 时保留原图格式（GIF / PNG / JPG）
	 *GIF 动画会直接原样保存，不受此项影响
	 */
	"force_jpg" => true,

	/*允许接收的图片类型：jpg、jpeg、png、gif、webp
	 * 默认全部支持；只允许 JPG / PNG / GIF 时改成 array("jpg", "jpeg", "png", "gif")
	 * 前端 WebP 截图会按 WebP 上传，不需要 WebP 时可删掉 "webp"
	 * 按上传文件的真实格式判断，与 force_jpg 输出格式无关
	 */
	"imageTypes" => array("jpg", "jpeg", "png", "gif", "webp"),

	/*生成截图的尺寸：array(宽度, 是否加水印, 文件名后缀)
	 * 宽度：0 表示使用前端截框宽度；-1 表示使用前端输出宽度
	 * 高度由比例自动计算
	 * GIF 动画不参与此项，会原样保存为单个动画文件
	 * 是否真正加水印会按缩放后的实际输出尺寸再次判断 water_scope
	 */
	"width" => array(
		array(150, true, "big"),
		array(100, true, "centre"),
		array(70, true, "small")
	),

	/*水印：false 关闭；开启时填写 PNG 绝对路径（或相对 php 目录的路径）
	 *仅对 JPG / PNG / WebP 静态图生效；GIF 动画原样保存，不加水印
	 */
	"water" => false,//如"../images/waterimg2.png",

	/*截图尺寸小于该值时不再添加水印；按缩放后的真实宽高判断*/
	"water_scope" => 100,

	/*截图保存目录（绝对路径）*/
	"saveURL" => ShearURL . "file" . DIRECTORY_SEPARATOR . "shearphoto_file" . DIRECTORY_SEPARATOR,

	/*返回给前端的 URL 前缀；留空时自动按 saveURL 相对项目根目录推算
	 * TP 示例："/uploads/avatar/"；CDN 示例："https://cdn.example.com/avatar/"
	 */
	"saveURLWeb" => "file/shearphoto_file/",

	/*截图文件名前缀：uniqid 保证毫秒级唯一，随机数降低并发碰撞概率
	 * 系统会自动追加尺寸后缀和扩展名
	 */
	"filename" => uniqid("shearphoto_") . "_" . mt_rand(100, 999) . "_",

	/*是否复用最大尺寸作为中间图：
	 * true  时先用最大尺寸生成一张基准图，再缩放其他较小尺寸，CPU 更快
	 * false 时每个尺寸都从原图单独缩放，细节最好但更慢
	 */
	"reuse_largest" => true,

	/*允许上传的图片大小（MB）*/
	"uploadMaxSize" => 50,

	/*允许处理的最大像素数，防止超大图片耗尽内存；0 表示不限制
	 * 参考：4000 万像素的 JPEG 解码后约占 160MB，请确保 memory_limit 足够
	 */
	"maxPixels" => 40000000,

	/*跨域部署时填写前端域名，例如 "https://www.example.com"；留空不输出 CORS 头
	 * 填写具体域名时会输出 Vary: Origin，并缓存 OPTIONS 预检结果
	 */
	"cors" => ""
);
