<?php
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - 截图接口（单文件版）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（PHP 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 ShearPhoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 *  文件从上到下只有三块：
 *    1. ShearPhotoException：业务异常，抛出后前端收到 erro 文案
 *    2. class ShearPhoto：校验 + 保存 + 输出；业务逻辑在类底部的 beforeSave / afterSave
 *    3. 文件最后两行：new ShearPhoto($shearConfig) 再调用 handle()
 *
 *  配置在同目录 shearphoto.config.php（只放参数）；接口字段与返回格式见类底部“业务逻辑区”。
 */

/* 读取配置：$ShearPhoto["config"] 来自同目录 shearphoto.config.php */
require __DIR__ . "/shearphoto.config.php";
$shearConfig = $ShearPhoto["config"];

/**
 * 业务异常：抛出后前端收到你的文案。
 * 例：throw new ShearPhotoException("登录状态已失效，请重新登录");
 */
class ShearPhotoException extends Exception {
}

class ShearPhoto {

	/*图片格式表：扩展名 => 真实类型编号 / MIME；新增格式在这里补一行*/
	private const IMAGE_TYPES = array(
		"jpg" => array("type" => IMAGETYPE_JPEG, "mime" => "image/jpeg"),
		"png" => array("type" => IMAGETYPE_PNG, "mime" => "image/png"),
		"gif" => array("type" => IMAGETYPE_GIF, "mime" => "image/gif"),
		"webp" => array("type" => IMAGETYPE_WEBP, "mime" => "image/webp")
	);

	/*PHP 上传错误码（$_FILES["error"]）对应的提示文案*/
	private const UPLOAD_ERRORS = array(
		UPLOAD_ERR_INI_SIZE => "上传文件超过 php.ini 的 upload_max_filesize 限制",
		UPLOAD_ERR_FORM_SIZE => "上传文件超过表单 MAX_FILE_SIZE 限制",
		UPLOAD_ERR_PARTIAL => "文件只有部分被上传",
		UPLOAD_ERR_NO_FILE => "没有文件被上传",
		UPLOAD_ERR_NO_TMP_DIR => "服务器缺少临时目录",
		UPLOAD_ERR_CANT_WRITE => "文件写入临时目录失败",
		UPLOAD_ERR_EXTENSION => "PHP 扩展阻止了文件上传"
	);

	private $config;
	private $saveDir;
	private $urlBase;
	private $cors;
	private $rule;
	private $proportions;
	private $allowed;
	private $tolerance;
	private $maxSizeMb;
	private $maxSizeBytes;
	private $typeNames;
	/*finfo 实例按需创建，一次请求处理多张图时复用；false 表示当前 PHP 没有 fileinfo 扩展*/
	private $finfo = null;

	public function __construct($config) {
		if (!is_array($config)) {
			throw new ShearPhotoException("shearphoto.config.php 配置无效");
		}
		$this->config = $config;
		/*所有配置在构造时一次解析完并缓存：请求过程中不再重复读配置、重复建表*/
		$this->saveDir = $this->requiredText("saveDir", "请先在 shearphoto.config.php 中配置 saveDir");
		$this->urlBase = $this->requiredText("saveUrl", "请先在 shearphoto.config.php 中配置 saveUrl");
		$this->cors = $this->configText("cors");
		$this->rule = $this->uploadRule();
		$this->proportions = $this->getProportions();
		$this->allowed = $this->allowedImageTypes();
		$this->tolerance = $this->getProportionalTolerance();
		$this->maxSizeMb = max(0, (int) $this->configValue("uploadMaxSize"));
		$this->maxSizeBytes = $this->maxSizeMb * 1024 * 1024;
		/*图片类型编号 => 扩展名 反查表：校验每张图时直接命中，不再循环查找*/
		$this->typeNames = array();
		foreach (self::IMAGE_TYPES as $name => $item) {
			$this->typeNames[$item["type"]] = $name;
		}
	}

	/**
	 * 处理一次上传：接收请求 → 校验全部图片 → 业务前置 → 统一保存 → 业务后置
	 * 任意一张校验不通过整批拒绝，不会写入任何文件
	 */
	public function handle() {
		/*错误只写日志，避免 Warning / Notice 混进 JSON 响应*/
		ini_set("display_errors", "0");
		error_reporting(E_ALL);

		if (!headers_sent()) {
			header("Content-Type: application/json; charset=utf-8");
		}
		/*OPTIONS 预检已在 sendCors() 里响应完，直接结束*/
		if ($this->sendCors()) {
			return;
		}

		/*后端环境探测：GET 直接返回名称，不读写文件、不产生日志*/
		if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "GET") {
			$this->respond(array("backend" => "php", "name" => "PHP"));
			return;
		}

		try {
			$this->respond($this->process());
		} catch (ShearPhotoException $error) {
			$this->respond(array("erro" => $error->getMessage()));
		} catch (Throwable $error) {
			error_log("[php] 服务器处理失败：" . $error->getMessage() . "\n" . $error->getTraceAsString());
			$this->respond(array("erro" => "服务器处理失败，请查看后端日志"));
		}
	}

	/**
	 * 真正的处理：校验 → 业务前置 → 保存 → 业务后置，只返回结果数组
	 */
	private function process() {
		$this->checkPostSize();
		$files = self::collectUploads($_FILES);
		$checked = $this->validateAll($files);

		/*业务前置：返回 false 或抛 ShearPhotoException 就整批拒绝，一张都不存*/
		if ($this->beforeSave($_POST, $this->describe($checked)) === false) {
			throw new ShearPhotoException("业务校验未通过");
		}

		$result = $this->saveAll($checked);

		/*业务后置：抛错只记日志；图片已经存好，响应照常返回*/
		try {
			$this->afterSave($_POST, $result);
		} catch (Throwable $error) {
			error_log("[php] afterSave 失败，图片已保存：" . $error->getMessage() . "\n" . $error->getTraceAsString());
		}
		return $result;
	}

	/**
	 * 输出 JSON 响应：成功与失败都是 HTTP 200，前端按有没有 erro 字段判断
	 */
	private function respond($data) {
		$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
		echo $json === false ? '{"erro":"结果编码失败"}' : $json;
	}

	/**
	 * 输出跨域头：cors 留空表示同源部署，不输出任何 CORS 头
	 * 返回 true 表示本次是 OPTIONS 预检且已响应完
	 */
	private function sendCors() {
		if ($this->cors === "") {
			return false;
		}
		header("Access-Control-Allow-Origin: " . $this->cors);
		header("Access-Control-Allow-Methods: POST, OPTIONS");
		header("Access-Control-Allow-Headers: Content-Type");
		/*缓存预检结果，减少跨域请求的 OPTIONS 次数*/
		header("Access-Control-Max-Age: 86400");
		if ($this->cors !== "*") {
			header("Vary: Origin");
		}
		if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
			http_response_code(204);
			return true;
		}
		return false;
	}


	/* ── 以下为校验与保存实现，业务开发一般不用改 ───────────────────── */

	/**
	 * 给业务用的图片摘要：不含文件内容，可以安全写日志或入库
	 */
	private function describe($checked) {
		$list = array();
		foreach ($checked as $item) {
			$list[] = array(
				"index" => (int) $item["index"],
				"size" => (int) $item["info"]["size"],
				"ext" => $item["info"]["ext"],
				"width" => (int) $item["info"]["width"],
				"height" => (int) $item["info"]["height"]
			);
		}
		return $list;
	}

	/**
	 * 第一轮只校验不写盘：任意一张失败直接抛异常，磁盘上不会出现本批文件
	 */
	private function validateAll($files) {
		if (!$files) {
			throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
		}
		$total = count($files);
		$maxCount = $this->rule["maxCount"];
		if ($maxCount > 0 && $total > $maxCount) {
			throw new ShearPhotoException("最多只能上传 " . $maxCount . " 张图片，本次上传了 " . $total . " 张");
		}
		$checked = array();
		foreach ($files as $file) {
			$index = (int) $file["index"];
			$checked[] = array(
				"file" => $file,
				"index" => $index,
				"info" => $this->validateFile($file, $this->limitFor($index))
			);
		}
		return $checked;
	}

	/**
	 * 第 N 张图的宽高上限：统一数字直接返回；数组配置按原始序号取，缺项报错
	 */
	private function limitFor($index) {
		if ($this->rule["uniform"]) {
			return $this->rule["limit"];
		}
		if ($index < 0 || !isset($this->rule["limits"][$index])) {
			$this->fileError($index, "没有配置宽高限制");
		}
		return $this->rule["limits"][$index];
	}

	/**
	 * 全部校验通过后才统一落盘
	 */
	private function saveAll($checked) {
		$this->prepareDir();
		$result = array();
		foreach ($checked as $item) {
			$saved = $this->saveFile($item["file"], $item["info"]);
			if ($saved === false) {
				$this->fileError((int) $item["index"], "保存失败，请检查目录权限");
			}
			$result[] = $saved;
		}
		return $result;
	}

	/**
	 * 单张图片错误：统一带“第 N 张图片：”前缀
	 */
	private function fileError($index, $message) {
		throw new ShearPhotoException("第" . ((int) $index + 1) . "张图片：" . $message);
	}

	/**
	 * POST 数据超过 php.ini 的 post_max_size 时，$_POST / $_FILES 会为空
	 */
	private function checkPostSize() {
		if (empty($_POST) && empty($_FILES) && !empty($_SERVER["CONTENT_LENGTH"])) {
			throw new ShearPhotoException("上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini");
		}
	}

	/**
	 * 收集上传文件：支持 upImg、upImg[]、upImg1~N
	 * 每个文件保留原始序号，用于对应 upMaxWH 的顺序；空槽位（error=4）跳过但序号照占
	 */
	public static function collectUploads($files) {
		if (!is_array($files)) {
			return array();
		}
		$list = array();
		if (isset($files["upImg"])) {
			$raw = $files["upImg"];
			if (isset($raw["name"]) && is_array($raw["name"])) {
				foreach ($raw["name"] as $index => $name) {
					$list[] = self::fileEntry($raw, $index);
				}
			} else {
				$list[] = self::fileEntry($raw, 0);
			}
		} else {
			/*兼容 upImg1、upImg2……upImgN 的分开字段写法；同编号重复提交只保留最后一张*/
			foreach ($files as $key => $file) {
				if (is_array($file) && preg_match('/^upImg([1-9][0-9]*)$/', $key, $matched)) {
					$index = (int) $matched[1] - 1;
					$list[$index] = self::fileEntry($file, $index);
				}
			}
			ksort($list);
		}

		$uploads = array();
		foreach ($list as $file) {
			$name = (string) $file["name"];
			$tmp = (string) $file["tmp_name"];
			if ((int) $file["error"] === UPLOAD_ERR_NO_FILE || ($name === "" && $tmp === "")) {
				continue;
			}
			$file["name"] = $name;
			$file["tmp_name"] = $tmp;
			$uploads[] = $file;
		}
		return $uploads;
	}

	/**
	 * 把一条 $_FILES 记录统一成固定字段（单文件与多文件数组写法共用）
	 */
	private static function fileEntry($raw, $index) {
		$entry = array("index" => $index);
		foreach (array("name", "tmp_name", "error", "size") as $key) {
			$entry[$key] = self::fileField($raw, $key, $index);
		}
		return $entry;
	}

	/**
	 * 读取单条上传字段：数组写法按序号取值，单文件写法直接取值
	 */
	private static function fileField($raw, $key, $index) {
		$value = isset($raw[$key]) ? $raw[$key] : null;
		if (is_array($value)) {
			$value = isset($value[$index]) ? $value[$index] : null;
		}
		if ($value !== null) {
			return $value;
		}
		if ($key === "error") {
			return UPLOAD_ERR_NO_FILE;
		}
		return $key === "size" ? 0 : "";
	}

	/**
	 * 读取配置项：默认值只写在 shearphoto.config.php，代码不兜底，缺项直接报错
	 */
	private function configValue($key) {
		if (!array_key_exists($key, $this->config)) {
			throw new ShearPhotoException("请先在 shearphoto.config.php 中配置 " . $key);
		}
		return $this->config[$key];
	}

	/**
	 * 读取字符串配置项并去掉首尾空白
	 */
	private function configText($key) {
		return trim((string) $this->configValue($key));
	}

	/**
	 * 读取必填文本配置；为空时抛出指定提示
	 */
	private function requiredText($key, $message) {
		$value = $this->configText($key);
		if ($value === "") {
			throw new ShearPhotoException($message);
		}
		return $value;
	}

	/**
	 * 上传规则：
	 * - upMaxWH 为数组：第 N 项限制第 N 张，数组长度即最多张数（upMaxCount 忽略）
	 * - upMaxWH 为数字：所有图片统一上限，最多张数由 upMaxCount 控制（0 不限制）
	 */
	private function uploadRule() {
		$value = $this->configValue("upMaxWH");
		if (is_array($value)) {
			if (!$value) {
				$value = array(0);
			}
			$limits = array();
			foreach ($value as $item) {
				$limits[] = max(0, (int) $item);
			}
			return array(
				"uniform" => false,
				"limit" => 0,
				"limits" => $limits,
				"maxCount" => count($limits)
			);
		}
		$limit = is_numeric($value) ? max(0, (int) $value) : 0;
		return array(
			"uniform" => true,
			"limit" => $limit,
			"limits" => array(),
			"maxCount" => max(0, (int) $this->configValue("upMaxCount"))
		);
	}

	/**
	 * 解析单个比例：数字或分数字符串（如 "3/4"），非法值返回 false
	 */
	private function parseProportion($value) {
		if (!is_string($value) && !is_int($value) && !is_float($value)) {
			return false;
		}
		$text = trim((string) $value);
		if (strpos($text, "/") !== false) {
			$parts = array_map("trim", explode("/", $text, 2));
			if (!is_numeric($parts[0]) || !is_numeric($parts[1]) || (float) $parts[0] <= 0 || (float) $parts[1] <= 0) {
				return false;
			}
			$text = (float) $parts[0] / (float) $parts[1];
		}
		if (!is_numeric($text)) {
			return false;
		}
		$number = (float) $text;
		return is_finite($number) && $number > 0 ? $number : false;
	}

	/**
	 * 比例列表：支持单值或数组；非法项跳过并去重；空数组表示不校验比例
	 */
	private function getProportions() {
		$value = $this->configValue("proportional");
		$items = is_array($value) ? $value : array($value);
		$proportions = array();
		foreach ($items as $item) {
			$number = $this->parseProportion($item);
			if ($number !== false && !in_array($number, $proportions, true)) {
				$proportions[] = $number;
			}
		}
		return $proportions;
	}

	/**
	 * 比例容差：auto 自动计算；0 严格比例；数字为固定像素容差；非法值按 auto 处理
	 */
	private function getProportionalTolerance() {
		$value = $this->configValue("proportionalTolerance");
		if (is_numeric($value)) {
			$number = (float) $value;
			if (is_finite($number) && $number >= 0) {
				return $number;
			}
		}
		return "auto";
	}

	/**
	 * 校验单张图片：上传状态 → 临时文件 → 大小 → 真实格式 → 宽高 → 比例
	 */
	private function validateFile($file, $limit) {
		$index = (int) $file["index"];
		$errorCode = (int) $file["error"];
		if ($errorCode !== UPLOAD_ERR_OK) {
			$message = isset(self::UPLOAD_ERRORS[$errorCode]) ? self::UPLOAD_ERRORS[$errorCode] : "上传失败";
			$this->fileError($index, $message);
		}

		$tmp = $file["tmp_name"];
		if (!is_string($tmp) || $tmp === "" || !is_uploaded_file($tmp)) {
			$this->fileError($index, "无法读取上传的临时文件");
		}

		$size = (int) $file["size"];
		if ($size <= 0) {
			$size = (int) @filesize($tmp);
		}
		if ($size <= 0) {
			$this->fileError($index, "文件大小为 0，请重新选择图片");
		}
		if ($this->maxSizeBytes > 0 && $size > $this->maxSizeBytes) {
			$this->fileError($index, "单张大小不能超过 " . $this->maxSizeMb . "MB");
		}

		$info = @getimagesize($tmp);
		if (!$info || empty($info[2]) || $info[0] < 1 || $info[1] < 1) {
			$this->fileError($index, "无法识别，请上传有效的图片文件");
		}
		$typeCode = (int) $info[2];
		$type = isset($this->typeNames[$typeCode]) ? $this->typeNames[$typeCode] : "";
		if ($type === "" || !isset($this->allowed[$type])) {
			$this->fileError($index, "图片类型与后端设置不符");
		}

		/*getimagesize 已按文件头识别格式；再用 fileinfo 交叉校验，防止伪造图片内容*/
		if ($this->finfo === null) {
			$this->finfo = class_exists("finfo") ? new finfo(FILEINFO_MIME_TYPE) : false;
		}
		if ($this->finfo) {
			$mime = (string) $this->finfo->file($tmp);
			if ($mime !== "" && $mime !== self::IMAGE_TYPES[$type]["mime"]) {
				$this->fileError($index, "格式校验失败，文件内容不是真正的 " . strtoupper($type) . " 图片");
			}
		}

		$width = (int) $info[0];
		$height = (int) $info[1];
		if ($limit > 0 && ($width > $limit || $height > $limit)) {
			$this->fileError($index, "宽和高不能超过 " . $limit . "px（当前 " . $width . "x" . $height . "），请检查前端 outputSizes 是否与后端 upMaxWH 一致");
		}

		if ($this->proportions) {
			$tolerance = $this->tolerance;
			if ($tolerance === "auto") {
				/*auto 容差：至少 0.5px；宽或高达到 50px 时至少 1px；大图按高度 1% 放宽*/
				$tolerance = max(0.5, $height * 0.01);
				if ($width >= 50 || $height >= 50) {
					$tolerance = max(1, $tolerance);
				}
			}
			/*多个比例任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差*/
			$matched = false;
			foreach ($this->proportions as $proportion) {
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
			"ext" => $type,
			"size" => $size
		);
	}

	/**
	 * 原样保存上传文件，不做任何图像处理
	 */
	private function saveFile($file, $info) {
		$index = (int) $file["index"];
		$name = "shearphoto_" . str_replace(".", "", uniqid("", true)) . "_" . mt_rand(100, 999) . "_" . ($index + 1) . "." . $info["ext"];
		$target = $this->saveDir . DIRECTORY_SEPARATOR . $name;
		if (!@move_uploaded_file($file["tmp_name"], $target)) {
			return false;
		}
		return array(
			"ImgUrl" => $this->urlBase . $name,
			"ImgName" => $name,
			"ImgWidth" => (int) $info["width"],
			"ImgHeight" => (int) $info["height"]
		);
	}

	/**
	 * 保存目录不存在就递归创建；被文件占用、创建失败或不可写时给出明确原因
	 */
	private function prepareDir() {
		$dir = $this->saveDir;
		if (file_exists($dir) && !is_dir($dir)) {
			throw new ShearPhotoException("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
			throw new ShearPhotoException("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		if (!is_writable($dir)) {
			throw new ShearPhotoException("截图目录不可写，请检查 saveDir 配置和目录权限");
		}
	}

	/**
	 * 读取允许的图片类型（仅以配置 imageTypes 为准），返回 扩展名 => true 的集合
	 */
	private function allowedImageTypes() {
		$config = $this->configValue("imageTypes");
		if (!is_array($config)) {
			throw new ShearPhotoException("shearphoto.config.php 的 imageTypes 必须是数组");
		}
		$allowed = array();
		foreach ($config as $type) {
			$type = ltrim(strtolower(trim((string) $type)), ".");
			if ($type === "jpeg" || $type === "jpe" || $type === "jfif") {
				$type = "jpg";
			}
			if (isset(self::IMAGE_TYPES[$type])) {
				$allowed[$type] = true;
			}
		}
		return $allowed;
	}

	/* ══════════════════════════════════════════════════════════════
	 *  业 务 逻 辑 区：只需要改下面两个方法
	 *
	 *  接口（POST multipart/form-data）
	 *    文件字段：upImg / upImg[] / upImg1~N，按顺序对应 upMaxWH 的每一项
	 *    业务参数：$_POST（由前端 extraParams 或 SendServer(postData) 提交）
	 *
	 *  成功：HTTP 200，返回数组，顺序与上传一致
	 *    [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg",
	 *      "ImgWidth":250,"ImgHeight":250}, ...]
	 *    ImgUrl = saveUrl + 文件名，前端原样使用
	 *
	 *  失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *    校验不通过不会写入任何文件
	 * ══════════════════════════════════════════════════════════════ */

	/**
	 * 存图之前：返回 false 或抛 ShearPhotoException 会整批拒绝（磁盘上不会产生文件）
	 *
	 * @param array $fields $_POST 表单字段（userid、token 等）
	 * @param array $files  每张图摘要：[index, size, ext, width, height]
	 * @return bool|null    true / null 继续保存；false 整批拒绝（前端收到“业务校验未通过”）
	 */
	public function beforeSave($fields, $files) {
		/* 在这里写你的校验：登录、配额、内容审核、去重等 */

		// 例：未登录直接拒绝，前端看到自定义文案
		// if (empty($fields["userid"])) {
		//     throw new ShearPhotoException("请先登录");
		// }
		//
		// 例：配额不够返回 false
		// if ($user["remaining"] < count($files)) {
		//     return false;
		// }

		return true;
	}

	/**
	 * 全部存好之后：入库、记账、发通知等后置处理
	 *
	 * @param array $fields $_POST 表单字段
	 * @param array $result 已保存文件：[{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]
	 * @return void         这里抛错只写 error_log，图片已保存、响应照常返回
	 */
	public function afterSave($fields, $result) {
		/* 在这里写你的后置处理：入库、记账、发消息等 */

		// 例：把保存结果写进数据库
		// saveAvatarToDatabase((int) $fields["userid"], $result);
	}
}

$shearPhoto = new ShearPhoto($shearConfig);
$shearPhoto->handle();
