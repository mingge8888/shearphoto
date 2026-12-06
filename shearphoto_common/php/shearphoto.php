<?php
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - 截图接口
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
 * ShearPhoto 3.0 正式版 - 截图接口
 *
 * 请求方式：POST multipart/form-data
 * 必传字段：UpFile、ShearPhotoIW、ShearPhotoIH、ShearPhotoFW、ShearPhotoFH、ShearPhotoP
 * 返回格式：
 *   成功：[{"ImgUrl":"...","ImgName":"...","ImgWidth":150,"ImgHeight":150}]
 *   失败：{"erro":"错误原因"}
 *
 * ★ 业务扩展：截图保存成功后，在文件底部的【业务扩展区】写自己的逻辑。
 *   例如写入用户表、同步 OSS/CDN、内容审核、清理旧头像等。
 *
 * ★ GIF 说明：只有 GIF 动画走原样保存，PHP 不解码、不压缩、不缩放、不加水印、不转 JPG，
 *   以免动画被转成静态首帧；JPG / PNG / WebP 等静态图仍会按配置缩放、加水印并重新编码。
 *   如需对 GIF 做自定义处理，请在底部【业务扩展区】自行处理。
 */

/*错误只写日志，避免 Warning / Notice 混进 JSON 响应*/
ini_set("display_errors", "0");
error_reporting(E_ALL);

require_once __DIR__ . "/shearphoto.config.php";
$shearConfig = $ShearPhoto["config"];

/*兼容旧版 PHP：WebP 图片类型常量*/
if (!defined("IMAGETYPE_WEBP")) {
	define("IMAGETYPE_WEBP", 18);
}

if (!headers_sent()) {
	header("Content-Type: application/json; charset=utf-8");
}

/*跨域配置：cors 留空表示同源部署，不输出任何 CORS 头*/
$shearCors = isset($shearConfig["cors"]) ? trim((string) $shearConfig["cors"]) : "";
if ($shearCors !== "") {
	header("Access-Control-Allow-Origin: " . $shearCors);
	header("Access-Control-Allow-Methods: POST, OPTIONS");
	header("Access-Control-Allow-Headers: Content-Type");
	/*缓存预检结果，减少跨域请求的 OPTIONS 次数*/
	header("Access-Control-Max-Age: 86400");
	if ($shearCors !== "*") {
		header("Vary: Origin");
	}
	if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
		http_response_code(204);
		exit;
	}
}

/**
 * 输出 JSON 并结束请求
 * 所有错误也使用 HTTP 200 + erro 字段，前端只需判断 erro 是否存在
 */
function shearphoto_json($data) {
	$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
	echo $json === false ? '{"erro":"结果编码失败"}' : $json;
	exit;
}

function shearphoto_error($message) {
	shearphoto_json(array("erro" => $message));
}

class ShearPhoto {

	private $config;
	private $source = false;
	private $gdFunction = "";
	private $extension = "";
	private $error = "";
	private $proportion = 1;
	private $saveDir = "";
	private $urlBase = "";

	public function __construct($config) {
		$this->config = $config;
	}

	/**
	 * 处理一次截图请求
	 * 依次完成：POST 大小检查 -> 参数校验 -> 文件校验 -> 目录准备 -> 解码 -> 缩放保存
	 */
	public function handle() {
		$this->checkPostSize();
		$js = $this->readJsConfig();
		$upload = $this->readUpload();
		$this->prepareDirs();
		/*GIF 动画直接原样保存：不压缩、不缩放、不加水印、不转 JPG*/
		if ($upload["type"] === IMAGETYPE_GIF) {
			return $this->saveGif($upload["tmp"]);
		}
		$this->proportion = $this->resolveProportion($js);
		$this->openImage($upload["tmp"], $upload["type"]);
		$targets = $this->buildTargets($js);
		return $this->compress($targets[0], $targets[1]);
	}

	public function getError() {
		return $this->error;
	}

	/**
	 * POST 数据被 php.ini 的 post_max_size 截断时，$_POST / $_FILES 会为空
	 * 这里提前给出明确提示，避免误报“缺少参数”
	 */
	private function checkPostSize() {
		if (empty($_POST) && empty($_FILES) && !empty($_SERVER["CONTENT_LENGTH"])) {
			shearphoto_error("上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini");
		}
	}

	/**
	 * 读取并校验前端传来的截图参数
	 * 统一转成数字，后续尺寸计算只使用 IW / IH / FW / FH / P
	 */
	private function readJsConfig() {
		$fields = array(
			"ShearPhotoIW" => "IW",
			"ShearPhotoIH" => "IH",
			"ShearPhotoFW" => "FW",
			"ShearPhotoFH" => "FH",
			"ShearPhotoP" => "P"
		);
		$js = array();
		foreach ($fields as $field => $key) {
			if (!isset($_POST[$field]) || !is_scalar($_POST[$field])) {
				shearphoto_error("缺少参数：" . $field);
			}
			$value = trim((string) $_POST[$field]);
			if ($value === "" || !is_numeric($value)) {
				shearphoto_error("参数格式错误：" . $field);
			}
			$js[$key] = (float) $value;
		}
		foreach (array("IW", "IH", "FW", "FH") as $key) {
			if ($js[$key] < 1 || $js[$key] > 20000) {
				shearphoto_error("图片尺寸超出允许范围");
			}
		}
		if ($js["P"] < 0) {
			shearphoto_error("截框比例参数错误");
		}
		return $js;
	}

	/**
	 * 校验上传文件
	 * 使用 is_uploaded_file + getimagesize 双重校验，既防止伪造路径，也保证是真实图片
	 */
	private function readUpload() {
		if (!isset($_FILES["UpFile"]) || !is_array($_FILES["UpFile"])) {
			shearphoto_error("没有接收到上传文件");
		}
		$file = $_FILES["UpFile"];
		$errorMap = array(
			1 => "上传文件超过 php.ini 的 upload_max_filesize 限制",
			2 => "上传文件超过表单 MAX_FILE_SIZE 限制",
			3 => "文件只有部分被上传",
			4 => "没有文件被上传",
			6 => "服务器缺少临时目录",
			7 => "文件写入临时目录失败",
			8 => "PHP 扩展阻止了文件上传"
		);
		$errorCode = isset($file["error"]) && is_scalar($file["error"]) ? (int) $file["error"] : 4;
		if ($errorCode !== 0) {
			shearphoto_error(isset($errorMap[$errorCode]) ? $errorMap[$errorCode] : "文件上传失败");
		}
		if (!isset($file["tmp_name"]) || !is_string($file["tmp_name"]) || !is_uploaded_file($file["tmp_name"])) {
			shearphoto_error("无法读取上传的临时文件");
		}
		/*优先使用 PHP 已计算好的文件大小，避免一次多余的 stat 系统调用*/
		$fileSize = isset($file["size"]) ? (int) $file["size"] : 0;
		if ($fileSize <= 0) {
			$fileSize = @filesize($file["tmp_name"]);
		}
		if (!$fileSize) {
			shearphoto_error("上传文件为空");
		}
		$maxSizeMb = isset($this->config["uploadMaxSize"]) ? (int) $this->config["uploadMaxSize"] : 50;
		$maxSize = $maxSizeMb * 1024 * 1024;
		if ($maxSize > 0 && $fileSize > $maxSize) {
			shearphoto_error("上传图片不能超过 " . $maxSizeMb . "MB");
		}
		/*只读图片头，不会把整张图加载进内存*/
		$info = @getimagesize($file["tmp_name"]);
		if (!$info || empty($info[2]) || $info[0] < 1 || $info[1] < 1) {
			shearphoto_error("无法识别图片格式，请上传有效的图片文件");
		}
		/*按上传文件的真实格式检查允许类型，避免只改扩展名绕过限制*/
		$typeName = $this->imageTypeName((int) $info[2]);
		$allowedTypes = $this->allowedImageTypes();
		if ($typeName === "" || empty($allowedTypes[$typeName])) {
			shearphoto_error("服务器仅允许 " . $this->allowedTypesText($allowedTypes) . " 图片");
		}
		$maxPixels = isset($this->config["maxPixels"]) ? (int) $this->config["maxPixels"] : 40000000;
		/*转成浮点再相乘，避免 32 位 PHP 下大图像素数溢出*/
		if ($maxPixels > 0 && ((float) $info[0] * (float) $info[1]) > $maxPixels) {
			shearphoto_error("图片像素过大，已超过服务器处理上限");
		}
		return array("tmp" => $file["tmp_name"], "type" => (int) $info[2]);
	}

	/**
	 * 读取允许接收的图片类型
	 * config.imageTypes 支持 jpg / jpeg / png / gif / webp；未配置或为空时默认全部支持
	 */
	private function allowedImageTypes() {
		$default = array("jpg", "jpeg", "png", "gif", "webp");
		$config = isset($this->config["imageTypes"]) && is_array($this->config["imageTypes"]) ? $this->config["imageTypes"] : $default;
		$allowed = array();
		foreach ($config as $type) {
			$type = strtolower(trim((string) $type));
			$type = ltrim($type, ".");
			if ($type === "jpg" || $type === "jpeg" || $type === "jpe" || $type === "jfif") {
				$allowed["jpg"] = true;
				$allowed["jpeg"] = true;
			} elseif ($type === "png" || $type === "gif" || $type === "webp") {
				$allowed[$type] = true;
			}
		}
		if (empty($allowed)) {
			foreach ($default as $type) {
				$allowed[$type] = true;
			}
		}
		return $allowed;
	}

	/**
	 * 把 getimagesize 的类型常量转成配置里使用的扩展名
	 */
	private function imageTypeName($type) {
		switch ($type) {
			case IMAGETYPE_JPEG :
				return "jpg";
			case IMAGETYPE_PNG :
				return "png";
			case IMAGETYPE_GIF :
				return "gif";
			case IMAGETYPE_WEBP :
				return "webp";
			default :
				return "";
		}
	}

	/**
	 * 生成错误提示里的允许类型文案
	 */
	private function allowedTypesText($allowed) {
		$labels = array();
		if (!empty($allowed["jpg"]) || !empty($allowed["jpeg"])) {
			$labels[] = "JPG";
		}
		if (!empty($allowed["png"])) {
			$labels[] = "PNG";
		}
		if (!empty($allowed["gif"])) {
			$labels[] = "GIF";
		}
		if (!empty($allowed["webp"])) {
			$labels[] = "WebP";
		}
		return implode("、", $labels);
	}

	/**
	 * 准备保存目录和返回给前端的 URL 前缀
	 */
	private function prepareDirs() {
		$this->saveDir = $this->normalizeDir($this->config["saveURL"]);
		$this->ensureDir($this->saveDir);

		$web = isset($this->config["saveURLWeb"]) ? trim((string) $this->config["saveURLWeb"]) : "";
		if ($web === "") {
			$savePath = str_replace("\\", "/", $this->saveDir);
			$rootPath = str_replace("\\", "/", ShearURL);
			if (strpos($savePath, $rootPath) === 0) {
				$web = substr($savePath, strlen($rootPath));
			} else {
				$web = basename($this->saveDir);
			}
		}
		$this->urlBase = rtrim($web, "/") . "/";
	}

	private function normalizeDir($path) {
		$path = rtrim((string) $path, "/\\");
		return ($path === "" ? "" : $path . DIRECTORY_SEPARATOR);
	}

	/**
	 * 目录存在时提前检查可写权限，避免所有尺寸处理完才在保存阶段失败
	 */
	private function ensureDir($dir) {
		if ($dir === "") {
			shearphoto_error("截图目录配置不能为空");
		}
		if (is_dir($dir)) {
			if (!is_writable($dir)) {
				shearphoto_error("截图目录不可写，请检查目录权限");
			}
			return;
		}
		if (!@mkdir($dir, 0755, true) && !is_dir($dir)) {
			shearphoto_error("截图目录创建失败，请检查目录权限");
		}
		if (!is_writable($dir)) {
			shearphoto_error("截图目录不可写，请检查目录权限");
		}
	}

	/**
	 * 计算最终裁剪比例
	 * config.proportional：
	 *   数字：强制比例，并要求前端 P 与之一致
	 *   false：完全信任前端 P
	 *   其他：按前端输出宽高 IW / IH 计算
	 */
	private function resolveProportion($js) {
		$configProportion = $this->config["proportional"];
		if ($configProportion === false) {
			if ($js["P"] <= 0) {
				shearphoto_error("截框比例参数错误");
			}
			return $js["P"];
		}
		if (is_numeric($configProportion) && $configProportion > 0) {
			if ($js["P"] > 0 && abs($configProportion - $js["P"]) > 0.001) {
				shearphoto_error("JS 设置的比例和 PHP 设置不一致");
			}
			return (float) $configProportion;
		}
		return $js["IW"] / $js["IH"];
	}

	/**
	 * GIF 动画直接保存上传文件，PHP 不做任何图片处理，也不加水印。
	 * 前端已经逐帧裁剪并重新编码，后端不解码、不缩放、不转 JPG，避免动画丢失。
	 * 注意：这里只处理 GIF 分支；JPG / PNG / WebP 等静态图仍会走 openImage + compress，
	 * 按配置进行缩放、水印和重新编码。如需对 GIF 做自定义处理，请在底部【业务扩展区】自行处理。
	 */
	private function saveGif($tmp) {
		$baseName = isset($this->config["filename"]) ? (string) $this->config["filename"] : "";
		if ($baseName === "") {
			shearphoto_error("filename 配置不能为空");
		}
		$file = $this->saveDir . $baseName . "gif.gif";
		if (!@move_uploaded_file($tmp, $file) && !@copy($tmp, $file)) {
			shearphoto_error("GIF 保存失败，请检查目录权限");
		}
		$info = @getimagesize($file);
		if (!$info) {
			@unlink($file);
			shearphoto_error("GIF 图片读取失败");
		}
		$name = basename($file);
		return array(array(
			"ImgUrl" => $this->urlBase . $name,
			"ImgName" => $name,
			"ImgWidth" => (int) $info[0],
			"ImgHeight" => (int) $info[1]
		));
	}

	/**
	 * 按图片类型解码，保留原始格式（除非 zip_img 配置了 force_jpg）
	 * GIF 已在 handle() 中直接原样保存，不会进入这里，避免动画被压缩成静态首帧
	 */
	private function openImage($path, $type) {
		switch ($type) {
			case IMAGETYPE_JPEG :
				$source = @imagecreatefromjpeg($path);
				$this->gdFunction = "imagejpeg";
				$this->extension = ".jpg";
				break;
			case IMAGETYPE_PNG :
				$source = @imagecreatefrompng($path);
				$this->gdFunction = "imagepng";
				$this->extension = ".png";
				break;
			case IMAGETYPE_WEBP :
				if (!function_exists("imagecreatefromwebp")) {
					shearphoto_error("服务器 GD 不支持 WebP，请改用 JPG / PNG 图片");
				}
				$source = @imagecreatefromwebp($path);
				$this->gdFunction = function_exists("imagewebp") ? "imagewebp" : "imagejpeg";
				$this->extension = $this->gdFunction === "imagewebp" ? ".webp" : ".jpg";
				break;
			default :
				shearphoto_error("服务器不支持该图片格式");
		}
		if (!$source) {
			shearphoto_error("图片读取失败，文件可能已损坏");
		}
		$this->source = $source;
	}

	/**
	 * 水印路径解析：支持绝对路径，也支持相对当前 php 目录的路径
	 */
	private function resolveWater() {
		$water = isset($this->config["water"]) ? $this->config["water"] : false;
		if (!$water) {
			return false;
		}
		if (!preg_match('#^(/|[A-Za-z]:[\\\\/])#', $water)) {
			$water = dirname(__FILE__) . DIRECTORY_SEPARATOR . $water;
		}
		return is_file($water) ? $water : false;
	}

	/**
	 * 根据 config.width 生成目标尺寸列表
	 * 每个目标为 [宽, 高, 保存路径前缀, 是否允许加水印]
	 * 实际是否加水印由 zip_img 在缩放后按真实输出尺寸判断
	 */
	private function buildTargets($js) {
		$widths = isset($this->config["width"]) && is_array($this->config["width"]) ? $this->config["width"] : array();
		if (empty($widths)) {
			shearphoto_error("系统没有检测到处理截图的尺寸配置");
		}
		$baseName = isset($this->config["filename"]) ? (string) $this->config["filename"] : "";
		if ($baseName === "") {
			shearphoto_error("filename 配置不能为空");
		}
		$water = $this->resolveWater();
		$targets = array();
		foreach ($widths as $item) {
			if (!is_array($item) || !isset($item[0])) {
				continue;
			}
			$width = (int) $item[0];
			if ($width === 0) {
				$width = (int) $js["FW"];
			} elseif ($width === -1) {
				$width = (int) $js["IW"];
			}
			if ($width < 1 || $width > 20000) {
				shearphoto_error("width 配置的生成宽度有误");
			}
			$height = (int) round($width / $this->proportion);
			if ($height < 1) {
				shearphoto_error("按比例计算出的高度无效");
			}
			$suffix = isset($item[2]) ? (string) $item[2] : "0";
			if (!preg_match('/^[A-Za-z0-9_-]*$/', $suffix)) {
				shearphoto_error("width 配置的后缀只能包含字母、数字、下划线或短横线");
			}
			$targets[] = array($width, $height, $this->saveDir . $baseName . $suffix, !empty($item[1]));
		}
		if (empty($targets)) {
			shearphoto_error("系统没有检测到处理截图的尺寸配置");
		}
		return array($targets, $water);
	}

	/**
	 * 把源图和目标列表交给 zip_img 完成缩放、水印和保存
	 * 资源所有权在这里移交，避免源图被重复销毁
	 */
	private function compress($targets, $water) {
		require_once __DIR__ . "/zip_img.php";
		$zip = new zip_img(array(
			"dest" => $this->source,
			"GdFun" => array($this->gdFunction, $this->extension),
			"quality" => isset($this->config["quality"]) ? (int) $this->config["quality"] : 0,
			"force_jpg" => !empty($this->config["force_jpg"]),
			"allow_upscale" => !empty($this->config["allow_upscale"]),
			"water" => $water,
			"water_scope" => isset($this->config["water_scope"]) ? (int) $this->config["water_scope"] : 100,
			/*默认复用最大尺寸作为中间图；不配置时按开启处理*/
			"reuse_largest" => !isset($this->config["reuse_largest"]) || !empty($this->config["reuse_largest"]),
			"zip_array" => $targets,
			"url_base" => $this->urlBase
		));
		$this->source = false;
		$result = $zip->run();
		if ($result === false) {
			$this->error = $zip->getError();
			return false;
		}
		return $result;
	}

	public function __destruct() {
		if ($this->source) {
			@imagedestroy($this->source);
		}
	}

}

/*只接受 POST，避免 GET 访问时执行不必要的图片处理*/
if (!isset($_SERVER["REQUEST_METHOD"]) || $_SERVER["REQUEST_METHOD"] !== "POST") {
	shearphoto_error("请使用 POST 方式提交");
}

$shearPhoto = new ShearPhoto($shearConfig);
$result = $shearPhoto->handle();
if ($result === false) {
	shearphoto_error($shearPhoto->getError());
}

/* ============================================================================
 * 【业务扩展区】截图文件已经保存成功，在返回 JSON 前写自己的业务逻辑
 * ----------------------------------------------------------------------------
 * 这里拿到的 $result 是返回给前端的数组，结构固定：
 *   [
 *     ["ImgUrl" => "file/shearphoto_file/xxx_big.jpg",
 *      "ImgName" => "xxx_big.jpg",
 *      "ImgWidth" => 150, "ImgHeight" => 150],
 *     ...
 *   ]
 *
 * 可以在这里做的事情：
 *   1. 把头像地址写入用户表、更新 Redis 缓存
 *   2. 把文件同步到阿里云 OSS / 腾讯云 COS / 七牛等对象存储
 *   3. 记录操作日志、做内容安全审核、生成业务缩略图
 *   4. 删除用户旧头像、清理临时文件
 *
 * 用户身份 / Token 等业务参数：在 init 的 extraParams 中传入，这里用 $_POST 读取。
 *
 * 注意：
 *   - 不要修改 $result 里的 ImgUrl / ImgName / ImgWidth / ImgHeight 字段，前端依赖它们
 *   - 不要在 shearphoto_json() 之前 echo 任何内容，否则会破坏 JSON
 *   - 扩展逻辑推荐自己 try/catch 并写日志，不要让异常影响已经保存成功的截图
 *   - GIF 动画：PHP 只原样保存，不做压缩 / 水印 / 转码；如需处理请在这里自行实现
 * ========================================================================== */
// 示例：$userId = isset($_POST["userId"]) ? (int) $_POST["userId"] : 0;
// 示例：saveAvatarToDatabase($userId, $result[0]["ImgUrl"]);

shearphoto_json($result);
