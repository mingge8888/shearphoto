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
	private $saveDir;
	private $urlBase;

	public function __construct($config) {
		$this->config = is_array($config) ? $config : array();
		$this->saveDir = $this->resolveSaveDir();
		$this->urlBase = $this->resolveSaveUrl();
	}

	/**
	 * 读取配置项，未配置时返回默认值
	 */
	private function configValue($key, $default = null) {
		return isset($this->config[$key]) ? $this->config[$key] : $default;
	}

	/**
	 * 读取字符串配置项并去掉首尾空白
	 */
	private function configText($key) {
		return trim((string) $this->configValue($key, ""));
	}

	/**
	 * 是否绝对路径：/...、C:\...、\\server\...
	 */
	private function isAbsolutePath($path) {
		return preg_match('/^(?:[A-Za-z]:[\\\\\/]|[\\\\\/])/', $path) === 1;
	}

	/**
	 * 保存目录：绝对路径原样使用，相对路径相对 shearphoto_common 解析
	 */
	private function resolveSaveDir() {
		$dir = $this->configText("saveDir");
		if ($dir === "") {
			shearphoto_error("请先在 shearphoto.config.php 中配置 saveDir");
		}
		$dir = str_replace(array("/", "\\"), DIRECTORY_SEPARATOR, $dir);
		if ($this->isAbsolutePath($dir)) {
			return rtrim($dir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
		}
		return dirname(__DIR__) . DIRECTORY_SEPARATOR . trim($dir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
	}

	/**
	 * 返回给前端的图片 URL 前缀：相对路径、根路径或 CDN 绝对地址
	 */
	private function resolveSaveUrl() {
		$url = $this->configText("saveUrl");
		if ($url === "") {
			shearphoto_error("请先在 shearphoto.config.php 中配置 saveUrl");
		}
		return rtrim(str_replace("\\", "/", $url), "/") . "/";
	}

	/**
	 * 处理一次上传：先校验全部图片，全部通过后再统一保存
	 * 任意一张校验不通过都会整批拒绝，不会写入任何文件
	 */
	public function handle() {
		$this->checkPostSize();
		$files = $this->collectUploads();
		if (empty($files)) {
			shearphoto_error("没有接收到上传文件，请至少上传 1 张图片");
		}
		$limits = $this->uploadLimits();
		if (count($files) > count($limits)) {
			shearphoto_error("最多只能上传 " . count($limits) . " 张图片，本次上传了 " . count($files) . " 张");
		}
		return $this->saveAll($this->validateAll($files, $limits));
	}

	/**
	 * 第一轮只校验，不写文件；任意一张失败会直接返回错误，此时磁盘上没有任何本批文件
	 */
	private function validateAll($files, $limits) {
		$proportions = $this->getProportions();
		$checked = array();
		foreach ($files as $file) {
			$index = (int) $file["index"];
			if ($index < 0 || $index >= count($limits)) {
				$this->fileError($index, "没有配置宽高限制");
			}
			$checked[] = array(
				"file" => $file,
				"index" => $index,
				"info" => $this->validateFile($file, $index, $limits[$index], $proportions)
			);
		}
		return $checked;
	}

	/**
	 * 全部校验通过后再落盘
	 */
	private function saveAll($checked) {
		$this->prepareDir();
		$result = array();
		foreach ($checked as $item) {
			$saved = $this->saveFile($item["file"], $item["index"], $item["info"]);
			if ($saved === false) {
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
				foreach ($raw["name"] as $index => $name) {
					$list[] = $this->fileEntry($raw, $index);
				}
			} else {
				$list[] = $this->fileEntry($raw, 0);
			}
		} else {
			/*兼容 upImg1、upImg2……upImgN 的分开字段写法*/
			foreach ($_FILES as $key => $file) {
				if (is_array($file) && preg_match('/^upImg([1-9][0-9]*)$/', $key, $matched)) {
					$index = (int) $matched[1] - 1;
					$list[$index] = $this->fileEntry($file, $index);
				}
			}
			ksort($list);
			$list = array_values($list);
		}

		$files = array();
		foreach ($list as $file) {
			$name = (string) $file["name"];
			$tmp = (string) $file["tmp_name"];
			/*空槽位（error=4）直接跳过，方便前端固定传 3 个字段*/
			if ((int) $file["error"] === 4 || ($name === "" && $tmp === "")) {
				continue;
			}
			$file["name"] = $name;
			$file["tmp_name"] = $tmp;
			$files[] = $file;
		}
		return $files;
	}

	/**
	 * 把一条 $_FILES 记录统一成固定字段，数组和单文件写法共用
	 */
	private function fileEntry($raw, $index) {
		$entry = array("index" => $index);
		foreach (array("name", "tmp_name", "error", "size") as $key) {
			$entry[$key] = $this->fileField($raw, $key, $index);
		}
		return $entry;
	}

	/**
	 * 读取单条上传字段：数组写法按序号取值，单文件写法直接取值
	 */
	private function fileField($raw, $key, $index) {
		$value = isset($raw[$key]) ? $raw[$key] : null;
		if (is_array($value)) {
			$value = isset($value[$index]) ? $value[$index] : null;
		}
		if ($value !== null) {
			return $value;
		}
		if ($key === "error") {
			return 4;
		}
		return $key === "size" ? 0 : "";
	}

	/**
	 * 读取 upMaxWH：数组长度即单次最多上传数量，0 表示该张不限制宽高
	 */
	private function uploadLimits() {
		$value = $this->configValue("upMaxWH", array(0));
		if (!is_array($value) || empty($value)) {
			return array(0);
		}
		$limits = array();
		foreach ($value as $item) {
			$limits[] = max(0, (int) $item);
		}
		return $limits;
	}

	/**
	 * 单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 false
	 */
	private function parseProportion($value) {
		if (!is_string($value) && !is_int($value) && !is_float($value)) {
			return false;
		}
		$value = trim((string) $value);
		/*支持 "3/4" 这种分数写法*/
		if (strpos($value, "/") !== false) {
			$parts = array_map("trim", explode("/", $value, 2));
			if (!is_numeric($parts[0]) || !is_numeric($parts[1]) || (float) $parts[0] <= 0 || (float) $parts[1] <= 0) {
				return false;
			}
			$value = (float) $parts[0] / (float) $parts[1];
		}
		if (!is_numeric($value)) {
			return false;
		}
		$number = (float) $value;
		return is_finite($number) && $number > 0 ? $number : false;
	}

	/**
	 * 截图比例列表：支持单个值或数组；数组时每张图片符合任意一项即可
	 * 返回空数组表示不校验比例
	 */
	private function getProportions() {
		$value = $this->configValue("proportional", false);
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
		$value = $this->configValue("proportionalTolerance", "auto");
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
		$errorCode = (int) $file["error"];
		if ($errorCode !== 0) {
			$message = isset($errorMap[$errorCode]) ? $errorMap[$errorCode] : "上传失败";
			$this->fileError($index, $message);
		}
		$tmp = $file["tmp_name"];
		if (!is_string($tmp) || $tmp === "" || !is_uploaded_file($tmp)) {
			$this->fileError($index, "无法读取上传的临时文件");
		}
		$size = (int) $file["size"];
		if ($size <= 0) {
			$size = @filesize($tmp);
		}
		if (!$size) {
			$this->fileError($index, "文件大小为 0，请重新选择图片");
		}
		$maxSizeMb = (int) $this->configValue("uploadMaxSize", 5);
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
			$this->fileError($index, "图片类型与后端设置不符");
		}
		/*getimagesize 已按文件头识别格式；再用 fileinfo 交叉校验，防止伪造扩展名*/
		$mime = "";
		if (class_exists("finfo")) {
			$finfo = new finfo(FILEINFO_MIME_TYPE);
			$mime = (string) $finfo->file($tmp);
		}
		$types = $this->imageTypeMap();
		if ($mime !== "" && isset($types[$type]) && $mime !== $types[$type]["mime"]) {
			$this->fileError($index, "格式校验失败，文件内容不是真正的 " . strtoupper($type) . " 图片");
		}
		$width = (int) $info[0];
		$height = (int) $info[1];
		if ($limit > 0 && ($width > $limit || $height > $limit)) {
			$this->fileError($index, "宽和高不能超过 " . $limit . "px（当前 " . $width . "x" . $height . "），请检查前端 outputSizes 是否与后端 upMaxWH 一致");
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
				$this->fileError($index, "与后端绑定的比例不一致");
			}
		}
		return array(
			"width" => $width,
			"height" => $height,
			"ext" => $type
		);
	}

	/**
	 * 原样保存上传文件，不做任何图像处理
	 */
	private function saveFile($file, $index, $info) {
		$name = "shearphoto_" . str_replace(".", "", uniqid("", true)) . "_" . mt_rand(100, 999) . "_" . ($index + 1) . "." . $info["ext"];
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
		/*路径被文件占用时直接提示，避免 mkdir 报一个含糊的错误*/
		if (file_exists($this->saveDir) && !is_dir($this->saveDir)) {
			shearphoto_error("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		/*递归创建，支持 uploads/2026/12 这类多级目录*/
		if (!is_dir($this->saveDir) && !@mkdir($this->saveDir, 0755, true) && !is_dir($this->saveDir)) {
			shearphoto_error("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		if (!is_writable($this->saveDir)) {
			shearphoto_error("截图目录不可写，请检查 saveDir 配置和目录权限");
		}
	}

	/**
	 * 图片类型信息：扩展名和 MIME 只在这里维护
	 */
	private function imageTypeMap() {
		return array(
			"jpg" => array("type" => IMAGETYPE_JPEG, "mime" => "image/jpeg"),
			"png" => array("type" => IMAGETYPE_PNG, "mime" => "image/png"),
			"gif" => array("type" => IMAGETYPE_GIF, "mime" => "image/gif"),
			"webp" => array("type" => IMAGETYPE_WEBP, "mime" => "image/webp")
		);
	}

	/**
	 * 按真实图片类型返回扩展名
	 */
	private function imageTypeName($type) {
		foreach ($this->imageTypeMap() as $name => $item) {
			if ($item["type"] === $type) {
				return $name;
			}
		}
		return "";
	}

	/**
	 * 读取允许的图片类型，仅以配置的 imageTypes 为准
	 */
	private function allowedImageTypes() {
		$config = $this->configValue("imageTypes", array());
		if (!is_array($config)) {
			$config = array();
		}
		$map = $this->imageTypeMap();
		$allowed = array();
		foreach ($config as $type) {
			$type = ltrim(strtolower(trim((string) $type)), ".");
			if ($type === "jpeg" || $type === "jpe" || $type === "jfif") {
				$type = "jpg";
			}
			if (isset($map[$type])) {
				$allowed[$type] = true;
			}
		}
		return $allowed;
	}
}

$shearPhoto = new ShearPhoto($shearConfig);

/* ============================================================================
 * 接口说明
 * ----------------------------------------------------------------------------
 * 接收（POST multipart/form-data）
 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
 *   $_POST                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
 *
 * 成功：HTTP 200，返回数组，顺序与上传一致
 *   [{"ImgUrl":"uploads/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
 *   ImgUrl 为相对路径，前端以 relativeUrl 为基准解析
 *
 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
 *   handle() 会直接输出错误并结束请求，校验不通过不会写入任何文件
 *
 * 业务扩展：写在下方成功分支里，可读取 $result 和 $_POST，
 * 最后由 shearphoto_json($result) 输出；不要在此之前 echo / var_dump 破坏 JSON。
 * ========================================================================== */
$result = $shearPhoto->handle();

if (is_array($result) && empty($result["erro"])) {
	/* ================= 成功：业务逻辑写在这里 ================= */
	// $userId = isset($_POST["userId"]) ? (int) $_POST["userId"] : 0;
	// saveAvatarToDatabase($userId, $result[0]["ImgUrl"]);
}

shearphoto_json($result);
