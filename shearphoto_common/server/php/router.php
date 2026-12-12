<?php
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - PHP 内置服务器路由
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 * 作用：把 /api/shearphoto 交给同目录 shearphoto.php，让 PHP 后端和 Java / Python /
 * Node.js / Go 使用同一个接口地址，前端 demo 不需要为 PHP 单独改 uploadUrl。
 * 其余请求按静态文件处理；直接访问 /shearphoto.php 仍然可用，兼容旧用法。
 */


//这是vite 启动PHP的路由文件,为了路由"/api/shearphoto"这URL而已,你不用管这个文件
//直接拿shearphoto.php 这个文件开工就行
$path = parse_url(isset($_SERVER["REQUEST_URI"]) ? $_SERVER["REQUEST_URI"] : "/", PHP_URL_PATH);

if ($path === "/api/shearphoto") {
	/*shearphoto.php 最后两行就是入口，require 进来即执行*/
	require __DIR__ . "/shearphoto.php";
	return true;
}

return false;
