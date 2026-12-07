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


/*错误只写日志，避免 Warning / Notice 混进 JSON 响应*/
ini_set("display_errors", "0");
error_reporting(E_ALL);

if (!headers_sent()) {
	header("Content-Type: application/json; charset=utf-8");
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

require_once __DIR__ . "/shearphoto.config.php";
$shearConfig = $ShearPhoto["config"];

/*兼容旧版 PHP：WebP 图片类型常量*/
if (!defined("IMAGETYPE_WEBP")) {
	define("IMAGETYPE_WEBP", 18);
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

class ShearPhoto {

	private $config;
	private $saveDir = "";
	private $urlBase = "file/shearphoto_file/";

	public function __construct($config) {
		$this->config = is_array($config) ? $config : array();
		$this->saveDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . "file" . DIRECTORY_SEPARATOR . "shearphoto_file" . DIRECTORY_SEPARATOR;
	}

	/**
	 * 处理一次上传：先校验全部图片，全部通过后再统一保存
	 * 任意一张不符合要求都会整批拒绝，不会留下部分文件
	 */
	public function handle() {
		$this->checkPostSize();
		$files = $this->collectUploads();
		if (empty($files)) {
			shearphoto_error("没有接收到上传文件，请至少上传 1 张图片");
		}
		$limits = $this->uploadLimits();
		$limitCount = count($limits);
		if (count($files) > $limitCount) {
			shearphoto_error("最多只能上传 " . $limitCount . " 张图片，本次上传了 " . count($files) . " 张");
		}

		/*第一轮只校验，不写文件；任意一张失败会直接返回错误，此时磁盘上没有任何本批文件*/
		$proportions = $this->getProportions();
		$checked = array();
		foreach ($files as $file) {
			$index = isset($file["index"]) ? (int) $file["index"] : 0;
			if ($index < 0 || $index >= $limitCount) {
				$this->fileError($index, "没有配置宽高限制");
			}
			$checked[] = array(
				"file" => $file,
				"index" => $index,
				"info" => $this->validateFile($file, $index, $limits[$index], $proportions)
			);
		}

		/*全部校验通过后再落盘；保存过程中失败会回滚已保存文件，保证整批成功或整批失败*/
		$this->prepareDir();
		$result = array();
		foreach ($checked as $item) {
			$saved = $this->saveFile($item["file"], $item["index"], $item["info"]);
			if ($saved === false) {
				$this->removeSaved($result);
				$this->fileError($item["index"], "保存失败，请检查目录权限");
			}
			$result[] = $saved;
		}
		return $result;
	}

	/**
	 * 统一输出单张图片错误：第几张图片 + 具体原因
	 */
	private function fileError($index, $message) {
		shearphoto_error("第" . ((int) $index + 1) . "张图片：" . $message);
	}

	/**
	 * 保存失败时删除本批已经写入的文件
	 */
	private function removeSaved($result) {
		foreach ($result as $item) {
			if (!empty($item["ImgName"])) {
				@unlink($this->saveDir . $item["ImgName"]);
			}
		}
	}

	/**
	 * POST 数据被 php.ini 的 post_max_size 截断时，$_POST / $_FILES 会为空
	 */
	private function checkPostSize() {
		if (empty($_POST) && empty($_FILES) && !empty($_SERVER["CONTENT_LENGTH"])) {
			shearphoto_error("上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini");
		}
	}

	/**
	 * 收集上传文件：支持 upImg、upImg[]、upImg1~N
	 * 每个文件保留原始序号，用于匹配 upMaxWH 对应项
	 */
	private function collectUploads() {
		$list = array();
		if (isset($_FILES["upImg"])) {
			$raw = $_FILES["upImg"];
			if (isset($raw["name"]) && is_array($raw["name"])) {
				foreach ($raw["name"] as $i => $name) {
					$list[] = array(
						"index" => $i,
						"name" => $name,
						"type" => isset($raw["type"][$i]) ? $raw["type"][$i] : "",
						"tmp_name" => isset($raw["tmp_name"][$i]) ? $raw["tmp_name"][$i] : "",
						"error" => isset($raw["error"][$i]) ? $raw["error"][$i] : 4,
						"size" => isset($raw["size"][$i]) ? $raw["size"][$i] : 0
					);
				}
			} else {
				$list[] = array(
					"index" => 0,
					"name" => isset($raw["name"]) ? $raw["name"] : "",
					"type" => isset($raw["type"]) ? $raw["type"] : "",
					"tmp_name" => isset($raw["tmp_name"]) ? $raw["tmp_name"] : "",
					"error" => isset($raw["error"]) ? $raw["error"] : 4,
					"size" => isset($raw["size"]) ? $raw["size"] : 0
				);
			}
		} else {
			/*兼容 upImg1、upImg2……upImgN 的分开字段写法*/
			$legacy = array();
			foreach ($_FILES as $key => $file) {
				if (!is_array($file) || !preg_match('/^upImg([1-9][0-9]*)$/', $key, $matched)) {
					continue;
				}
				$file["index"] = (int) $matched[1] - 1;
				$legacy[] = $file;
			}
			usort($legacy, function($a, $b) {
				return $a["index"] - $b["index"];
			});
			$list = $legacy;
		}
		$files = array();
		foreach ($list as $file) {
			if (!is_array($file) || !isset($file["error"])) {
				continue;
			}
			$error = (int) $file["error"];
			$name = isset($file["name"]) ? (string) $file["name"] : "";
			$tmp = isset($file["tmp_name"]) ? (string) $file["tmp_name"] : "";
			/*空槽位（error=4）直接跳过，方便前端固定传 3 个字段*/
			if ($error === 4 || ($name === "" && $tmp === "")) {
				continue;
			}
			$files[] = $file;
		}
		return $files;
	}

	/**
	 * 读取 upMaxWH：数组长度即单次最多上传数量，0 表示该张不限制宽高
	 */
	private function uploadLimits() {
		$value = isset($this->config["upMaxWH"]) ? $this->config["upMaxWH"] : array(0);
		if (!is_array($value) || empty($value)) {
			return array(0);
		}
		$limits = array();
		foreach ($value as $item) {
			$limit = (int) $item;
			$limits[] = $limit > 0 ? $limit : 0;
		}
		return empty($limits) ? array(0) : $limits;
	}

	/**
	 * 单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 false
	 */
	private function parseProportion($value) {
		if (is_string($value)) {
			$value = trim($value);
			if ($value === "") {
				return false;
			}
			/*支持 "3/4" 这种分数写法*/
			if (strpos($value, "/") !== false) {
				$parts = explode("/", $value, 2);
				$numerator = trim($parts[0]);
				$denominator = trim($parts[1]);
				if (!is_numeric($numerator) || !is_numeric($denominator) || (float) $denominator <= 0 || (float) $numerator <= 0) {
					return false;
				}
				$number = (float) $numerator / (float) $denominator;
			} elseif (is_numeric($value)) {
				$number = (float) $value;
			} else {
				return false;
			}
		} elseif (is_int($value) || is_float($value)) {
			$number = (float) $value;
		} else {
			return false;
		}
		return is_finite($number) && $number > 0 ? $number : false;
	}

	/**
	 * 截图比例列表：支持单个值或数组；数组时每张图片符合任意一项即可
	 * 返回空数组表示不校验比例
	 */
	private function getProportions() {
		$value = isset($this->config["proportional"]) ? $this->config["proportional"] : false;
		$items = is_array($value) ? $value : array($value);
		$proportions = array();
		foreach ($items as $item) {
			$number = $this->parseProportion($item);
			/*跳过非法项并去重，避免报错信息里出现重复比例*/
			if ($number !== false && !in_array($number, $proportions, true)) {
				$proportions[] = $number;
			}
		}
		return $proportions;
	}

	/**
	 * 比例容差："auto" 自动计算；0 严格比例；数字表示固定像素容差
	 */
	private function getProportionalTolerance() {
		$value = isset($this->config["proportionalTolerance"]) ? $this->config["proportionalTolerance"] : "auto";
		if (is_string($value) && strtolower(trim($value)) === "auto") {
			return "auto";
		}
		if (is_numeric($value)) {
			$number = (float) $value;
			if (is_finite($number) && $number >= 0) {
				return $number;
			}
		}
		return "auto";
	}

	/**
	 * 校验单张图片：上传状态、大小、真实格式、宽高、比例
	 */
	private function validateFile($file, $index, $limit, $proportions) {
		$errorMap = array(
			1 => "上传文件超过 php.ini 的 upload_max_filesize 限制",
			2 => "上传文件超过表单 MAX_FILE_SIZE 限制",
			3 => "文件只有部分被上传",
			4 => "没有文件被上传",
			6 => "服务器缺少临时目录",
			7 => "文件写入临时目录失败",
			8 => "PHP 扩展阻止了文件上传"
		);
		$errorCode = isset($file["error"]) ? (int) $file["error"] : 4;
		if ($errorCode !== 0) {
			$message = isset($errorMap[$errorCode]) ? $errorMap[$errorCode] : "上传失败";
			$this->fileError($index, $message);
		}
		$tmp = isset($file["tmp_name"]) ? $file["tmp_name"] : "";
		if (!is_string($tmp) || $tmp === "" || !is_uploaded_file($tmp)) {
			$this->fileError($index, "无法读取上传的临时文件");
		}
		$size = isset($file["size"]) ? (int) $file["size"] : 0;
		if ($size <= 0) {
			$size = @filesize($tmp);
		}
		if (!$size) {
			$this->fileError($index, "文件大小为 0，请重新选择图片");
		}
		$maxSizeMb = isset($this->config["uploadMaxSize"]) ? (int) $this->config["uploadMaxSize"] : 5;
		if ($maxSizeMb > 0 && $size > $maxSizeMb * 1024 * 1024) {
			$this->fileError($index, "单张大小不能超过 " . $maxSizeMb . "MB");
		}
		$info = @getimagesize($tmp);
		if (!$info || empty($info[2]) || $info[0] < 1 || $info[1] < 1) {
			$this->fileError($index, "无法识别，请上传有效的图片文件");
		}
		$type = $this->imageTypeName((int) $info[2]);
		$allowed = $this->allowedImageTypes();
		if ($type === "" || empty($allowed[$type])) {
			$this->fileError($index, "格式不允许，仅支持 " . $this->allowedTypesText($allowed));
		}
		/*getimagesize 已按文件头识别格式；再用 fileinfo 交叉校验，防止伪造扩展名*/
		$mime = "";
		if (class_exists("finfo")) {
			$finfo = new finfo(FILEINFO_MIME_TYPE);
			$mime = (string) $finfo->file($tmp);
		}
		$expectedMime = array(
			"jpg" => "image/jpeg",
			"png" => "image/png",
			"gif" => "image/gif",
			"webp" => "image/webp"
		);
		if ($mime !== "" && isset($expectedMime[$type]) && $mime !== $expectedMime[$type]) {
			$this->fileError($index, "格式校验失败，文件内容不是真正的 " . strtoupper($type) . " 图片");
		}
		$width = (int) $info[0];
		$height = (int) $info[1];
		if ($limit > 0 && ($width > $limit || $height > $limit)) {
			$this->fileError($index, "宽和高都不能超过 " . $limit . "px，当前为 " . $width . "x" . $height);
		}
		if (!empty($proportions)) {
			$tolerance = $this->getProportionalTolerance();
			if ($tolerance === "auto") {
				/*auto 分三档：
				  1. 至少 0.5px，容纳整数像素四舍五入；
				  2. 输出大于等于 50px 时放宽到 1px，容纳宽高分别取整造成的 1px 差异；
				  3. 大图保留 1% 容差*/
				$tolerance = max(0.5, $height * 0.01);
				if (max($width, $height) >= 50) {
					$tolerance = max(1, $tolerance);
				}
			}
			/*多个比例时，任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差*/
			$matched = false;
			foreach ($proportions as $proportion) {
				if (abs($width - $height * $proportion) <= $tolerance + 1e-9) {
					$matched = true;
					break;
				}
			}
			if (!$matched) {
				$labels = array();
				foreach ($proportions as $proportion) {
					$labels[] = $this->proportionText($proportion);
				}
				$this->fileError($index, "比例不符合要求，需要 " . implode(" 或 ", $labels) . "，当前为 " . $width . "x" . $height);
			}
		}
		return array(
			"width" => $width,
			"height" => $height,
			"ext" => $type === "jpg" ? "jpg" : $type
		);
	}

	/**
	 * 原样保存上传文件，不做任何图像处理
	 */
	private function saveFile($file, $index, $info) {
		$baseName = "shearphoto_" . str_replace(".", "", uniqid("", true)) . "_" . mt_rand(100, 999);
		$name = $baseName . "_" . ($index + 1) . "." . $info["ext"];
		$target = $this->saveDir . $name;
		$tmp = $file["tmp_name"];
		if (!@move_uploaded_file($tmp, $target) && !@copy($tmp, $target)) {
			return false;
		}
		return array(
			"ImgUrl" => $this->urlBase . $name,
			"ImgName" => $name,
			"ImgWidth" => (int) $info["width"],
			"ImgHeight" => (int) $info["height"]
		);
	}

	private function prepareDir() {
		if (!is_dir($this->saveDir)) {
			if (!@mkdir($this->saveDir, 0755, true) && !is_dir($this->saveDir)) {
				shearphoto_error("截图目录创建失败，请检查目录权限");
			}
		}
		if (!is_writable($this->saveDir)) {
			shearphoto_error("截图目录不可写，请检查目录权限");
		}
	}

	/**
	 * 按真实图片类型返回扩展名
	 */
	private function imageTypeName($type) {
		switch ($type) {
			case IMAGETYPE_JPEG:
				return "jpg";
			case IMAGETYPE_PNG:
				return "png";
			case IMAGETYPE_GIF:
				return "gif";
			case IMAGETYPE_WEBP:
				return "webp";
			default:
				return "";
		}
	}

	/**
	 * 读取允许的图片类型
	 */
	private function allowedImageTypes() {
		$default = array("jpg", "png", "gif", "webp");
		$config = isset($this->config["imageTypes"]) && is_array($this->config["imageTypes"]) ? $this->config["imageTypes"] : $default;
		$allowed = array();
		foreach ($config as $type) {
			$type = strtolower(trim((string) $type));
			$type = ltrim($type, ".");
			if ($type === "jpg" || $type === "jpeg" || $type === "jpe" || $type === "jfif") {
				$allowed["jpg"] = true;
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

	private function allowedTypesText($allowed) {
		$labels = array();
		if (!empty($allowed["jpg"])) {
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
	 * 把比例转成易读文本，例如 1:1、3:4
	 */
	private function proportionText($proportion) {
		for ($height = 1; $height <= 100; $height++) {
			$width = $proportion * $height;
			if (abs($width - round($width)) < 0.001) {
				return (int) round($width) . ":" . $height;
			}
		}
		return rtrim(rtrim(number_format($proportion, 4, ".", ""), "0"), ".") . ":1";
	}
}

/*只接受 POST，避免 GET 访问时执行文件保存*/
if (!isset($_SERVER["REQUEST_METHOD"]) || $_SERVER["REQUEST_METHOD"] !== "POST") {
	shearphoto_error("请使用 POST 方式提交");
}

$shearPhoto = new ShearPhoto($shearConfig);

/* ============================================================================
 * ShearPhoto 接口说明（接收 / 返回 / 错误 / 业务扩展）
 * ============================================================================
 *
 * 一、接收前端什么数据（POST multipart/form-data）
 * ----------------------------------------------------------------------------
 * $_FILES（图片文件，按顺序对应 upMaxWH）
 *   upImg        单张图片：$_FILES["upImg"]
 *   upImg[]      多张图片：前端字段名为 upImg[]，PHP 中仍是 $_FILES["upImg"]，
 *                其中 name / tmp_name / error / size 是数组
 *   upImg1~N     可选写法：分成多个字段提交，依次对应 upMaxWH 的第 1~N 项，N 不限
 *
 * $_POST（业务参数，来自前端 extraParams 或 SendPHP(postData)）
 *   userId       示例业务字段，字段名和数量由你自己决定
 *   token        示例业务字段，字段名和数量由你自己决定
 *   ...          插件不再提交截图尺寸、截框尺寸、截图比例等字段
 *
 * 二、后端返回前端什么数据（成功）
 * ----------------------------------------------------------------------------
 * Content-Type: application/json; charset=utf-8
 * HTTP 200，返回 JSON 数组，共 1～N 项；每项对应一张输出图，顺序与上传顺序一致：
 *
 * [
 *   {
 *     "ImgUrl": "file/shearphoto_file/xxx_1.jpg",
 *     "ImgName": "xxx_1.jpg",
 *     "ImgWidth": 250,
 *     "ImgHeight": 250
 *   }
 * ]
 *
 * 字段说明：
 *   ImgUrl       图片地址（相对路径，前端以 relativeUrl 为基准解析）
 *   ImgName      文件名
 *   ImgWidth     图片宽度
 *   ImgHeight    图片高度
 *
 * 三、后端返回前端什么数据（失败）
 * ----------------------------------------------------------------------------
 * HTTP 200，返回 JSON 对象，前端会直接显示 erro 的内容：
 *
 * {"erro":"第2张图片：比例不符合要求，需要 1:1，当前为 80x60"}
 *
 * 其他错误示例：
 *   {"erro":"没有接收到上传文件，请至少上传 1 张图片"}
 *   {"erro":"最多只能上传 3 张图片，本次上传了 4 张"}（数量由 upMaxWH 数组长度决定）
 *   {"erro":"第2张图片：单张大小不能超过 5MB"}
 *   {"erro":"第2张图片：宽和高都不能超过 100px，当前为 300x300"}
 *
 * 四、用户在哪里扩展自己的业务逻辑
 * ----------------------------------------------------------------------------
 * $result 就是即将发送给前端的 JSON 数据：
 *   成功时：$result 是图片数组，见上方“二”；
 *   失败时：handle() 内部会直接输出 {"erro":"..."} 并结束请求。
 *
 * 业务扩展就写在下面的成功分支里：
 *
 *   $result = $shearPhoto->handle();
 *
 *   if (is_array($result) && empty($result["erro"])) {
 *       // 成功：用户扩展逻辑写在这里
 *       // 例如写数据库、同步 OSS、内容审核、清理旧头像
 *   } else {
 *       // 失败时：记录日志、告警等
 *   }
 *
 *   shearphoto_json($result);
 *
 * 可读取 $result（图片保存结果）和 $_POST（业务参数）。
 * 如果希望失败也进入 else 分支统一处理，请让 handle() 返回
 * array("erro" => $message)，不要在 handle() 内部直接 shearphoto_error()。
 * 注意：不要在 shearphoto_json() 之前 echo / var_dump / 输出 HTML，否则会破坏 JSON。
 *
 * 校验说明：
 *   PHP 只校验图片类型、大小、宽高和比例，然后原样保存上传文件；任意一张
 *   不合格都会整批拒绝，不会保存部分文件，并返回是第几张图片、具体什么错误。
 *   不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留。
 *   比例容差由 config 的 proportionalTolerance 控制："auto" 自动像素容差，
 *   0 表示严格比例，数字表示固定像素容差。proportional 可以是单个比例，
 *   也可以是比例数组，数组时每张图片符合其中任意一项即可。
 * ========================================================================== */
$result = $shearPhoto->handle();

/* $result 就是最终发送给前端的 JSON 数据 */
if (is_array($result) && empty($result["erro"])) {
	/* ================= 成功：用户扩展逻辑写在这里 ================= */
	// $userId = isset($_POST["userId"]) ? (int) $_POST["userId"] : 0;
	// saveAvatarToDatabase($userId, $result[0]["ImgUrl"]);
} else {
	/* ================= 失败时：记录日志、告警等 =================
	   当前 handle() 遇到错误会直接输出 {"erro":"..."} 并结束请求，
	   正常不会执行到这里；如果希望失败也走统一分支，可让 handle()
	   返回 array("erro" => $message)，不要直接调用 shearphoto_error()。 */
}

/* 把 $result 原样发送给前端：成功是图片数组，失败是 {"erro":"..."} */
shearphoto_json($result);
