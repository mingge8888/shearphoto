<?php
/*!
 * ========================================================================
 *  shearphoto 3.0 正式版 - PHP 内置服务器路由
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 shearphoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 *  作用：把统一接口地址 /api/shearphoto 交给同目录 shearphoto.php，
 *  让 PHP 与 Java / Python / Node.js / Go 等后端共用同一个接口地址，
 *  前端演示页不需要为 PHP 单独修改 uploadUrl。
 *
 *  其余 URL 返回 false，由 PHP 内置服务器按静态文件处理；
 *  直接访问 /shearphoto.php 仍然可用（兼容旧地址）。
 */

$path = parse_url(isset($_SERVER["REQUEST_URI"]) ? $_SERVER["REQUEST_URI"] : "/", PHP_URL_PATH);
$viteProxyPash = getenv("SHEARPHOTO_VITE_PROXY_PASH");
if (!$viteProxyPash) $viteProxyPash = "/api/shearphoto";

if ($path === $viteProxyPash) {
	/*默认运行文件来自 appConfig.js 的 backendLang.php.entry，最后两行就是入口，require 进来即执行*/
	$entry = getenv("SHEARPHOTO_ENTRY");
	if (!$entry) $entry = __DIR__ . "/shearphoto.php";
	require $entry;
	return true;
}

return false;
