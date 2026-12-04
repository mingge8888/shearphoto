<?php
/**
 * ShearPhoto 3.0 正式版 - 后端配置
 *
 * 所有目录建议使用绝对路径；返回给前端的图片地址由 saveURLWeb 决定。
 * 接入 TP / Laravel 时只需要改 saveURL、saveURLWeb 两项，其余保持默认即可。
 */

define('IOURL', dirname(dirname(__FILE__)));
//项目根目录
define('ShearURL', IOURL . DIRECTORY_SEPARATOR);
//带结尾斜杠的项目根目录，兼容 Windows 和 Linux

$ShearPhoto["config"] = array(

	/*截框比例：数字表示强制比例（如 1、3/4）；false 表示完全使用前端比例；0 表示按实际截框比例*/
	"proportional" => 1 / 1,

	/*JPEG 质量：1-100；0 表示使用 PHP 默认质量*/
	"quality" => 95,

	/*是否允许放大：false 时目标尺寸超过上传图片时按原图尺寸输出，避免放大造成模糊*/
	"allow_upscale" => false,

	/*是否强制输出 JPG；false 时保留原图格式（GIF / PNG / JPG）*/
	"force_jpg" => true,

	/*生成截图的尺寸：array(宽度, 是否加水印, 文件名后缀)
	 * 宽度：0 表示使用前端截框宽度；-1 表示使用前端输出宽度
	 * 高度由比例自动计算
	 */
	"width" => array(
		array(150, true, "big"),
		array(100, true, "centre"),
		array(70, true, "small")
	),

	/*水印：false 关闭；开启时填写 PNG 绝对路径*/
	"water" => false,//如"../images/waterimg2.png",

	/*截图尺寸小于该值时不再添加水印*/
	"water_scope" => 100,

	/*截图保存目录（绝对路径）*/
	"saveURL" => ShearURL . "file" . DIRECTORY_SEPARATOR . "shearphoto_file" . DIRECTORY_SEPARATOR,

	/*返回给前端的 URL 前缀；留空时自动按 saveURL 相对项目根目录推算
	 * TP 示例："/uploads/avatar/"；CDN 示例："https://cdn.example.com/avatar/"
	 */
	"saveURLWeb" => "file/shearphoto_file/",

	/*截图文件名前缀，系统会自动追加尺寸后缀和扩展名*/
	"filename" => uniqid("shearphoto_") . "_" . mt_rand(100, 999) . "_",

	/*允许上传的图片大小（MB）*/
	"uploadMaxSize" => 50,

	/*允许处理的最大像素数，防止超大图片耗尽内存；0 表示不限制*/
	"maxPixels" => 40000000,

	/*跨域部署时填写前端域名，例如 "https://www.example.com"；留空不输出 CORS 头*/
	"cors" => ""
);
