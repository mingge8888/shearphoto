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
 *  ╔══════════════════════════════════════════════════════════════════╗
 *  ║  业务逻辑写在 class ShearPhoto 最底部的两个方法：                  ║
 *  ║      beforeSave($fields, $files)   存图之前，可以整批拒绝          ║
 *  ║      afterSave($fields, $result)   存好之后，入库、记账、发通知    ║
 *  ║  一路滚到类底部的「业 务 逻 辑 区」，就是你要改的地方。            ║
 *  ╚══════════════════════════════════════════════════════════════════╝
 *
 *  这个文件从上到下就三块：
 *      1. 异常类（3 行，不用管）
 *      2. class ShearPhoto —— 校验、存图的机器 + 你的业务方法
 *      3. 最底下两行入口 —— new ShearPhoto($shearConfig) 再 handle()，下面没有任何代码
 *
 *  配置仍然在同目录 shearphoto.config.php，只放参数，不放业务。
 */

/* 配置：参数都在 shearphoto.config.php 里改，这里只负责读进来 */
require __DIR__ . "/shearphoto.config.php";
$shearConfig = $ShearPhoto["config"];

/**
 * 业务错误：抛它，前端就收到你的文案。
 * 例：throw new ShearPhotoException("登录状态已失效，请重新登录");
 */
class ShearPhotoException extends Exception {
}


class ShearPhoto {

	private $config;
	private $saveDir;
	private $urlBase;
	private $rule;
	private $proportions;
	private $allowed;
	private $tolerance;
	private $maxSizeMb;

	public function __construct($config) {
		if (!is_array($config)) {
			throw new ShearPhotoException("shearphoto.config.php 配置无效");
		}
		$this->config = $config;
		/*配置在构造时一次解析完，请求过程中不再重复计算*/
		$this->saveDir = $this->resolveSaveDir();
		$this->urlBase = $this->resolveSaveUrl();
		$this->rule = $this->uploadRule();
		$this->proportions = $this->getProportions();
		$this->allowed = $this->allowedImageTypes();
		$this->tolerance = $this->getProportionalTolerance();
		$this->maxSizeMb = (int) $this->configValue("uploadMaxSize");
	}

	/**
	 * 处理一次上传：校验全部图片 → 业务前置 → 全部通过后统一保存 → 业务后置
	 * 任意一张校验不通过都会整批拒绝，不会写入任何文件
	 */
	public function handle() {
		/*错误只写日志，避免 Warning / Notice 混进 JSON 响应*/
		ini_set("display_errors", "0");
		error_reporting(E_ALL);

		if (!headers_sent()) {
			header("Content-Type: application/json; charset=utf-8");
		}
		/*OPTIONS 预检已经在 sendCors 里响应完，这次请求到此为止*/
		if ($this->sendCors()) {
			return;
		}

		/*仅探测后端环境：GET 直接返回名称，不读文件、不写文件、不产生上传日志*/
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
	 * 真正的处理：校验 → 业务前置 → 统一保存 → 业务后置
	 * 只返回结果数组，不输出；所有响应都由 handle() 统一发出去
	 */
	private function process() {
		$this->checkPostSize();
		$files = $this->collectUploads($_FILES);
		$checked = $this->validateAll($files);

		/*业务前置：返回 false 或抛 ShearPhotoException 就整批拒绝，一张都不存*/
		$accepted = $this->beforeSave($_POST, $this->describe($checked));
		if ($accepted === false) {
			throw new ShearPhotoException("业务校验未通过");
		}

		$result = $this->saveAll($checked);

		/*业务后置：抛错只记日志，图片已经存好，响应照常返回*/
		try {
			$this->afterSave($_POST, $result);
		} catch (Throwable $error) {
			error_log("[php] afterSave 失败，图片已保存：" . $error->getMessage() . "\n" . $error->getTraceAsString());
		}
		return $result;
	}

	/**
	 * 输出 JSON 响应
	 * 成功、失败都是 HTTP 200，前端只看有没有 erro 字段
	 */
	private function respond($data) {
		$json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
		echo $json === false ? '{"erro":"结果编码失败"}' : $json;
	}

	/**
	 * 跨域：cors 留空表示同源部署，不输出任何 CORS 头
	 * 返回 true 表示这次是 OPTIONS 预检且已经响应完，handle() 直接返回即可
	 */
	private function sendCors() {
		$cors = $this->configText("cors");
		if ($cors === "") {
			return false;
		}
		header("Access-Control-Allow-Origin: " . $cors);
		header("Access-Control-Allow-Methods: POST, OPTIONS");
		header("Access-Control-Allow-Headers: Content-Type");
		/*缓存预检结果，减少跨域请求的 OPTIONS 次数*/
		header("Access-Control-Max-Age: 86400");
		if ($cors !== "*") {
			header("Vary: Origin");
		}
		if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
			http_response_code(204);
			return true;
		}
		return false;
	}


	/* ── 以下都是机器，新手不用改 ─────────────────────────────────────── */

	/**
	 * 给业务看的摘要：不含文件内容，可以安全写日志或入库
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
	 * 第一轮只校验，不写文件；任意一张失败直接抛异常，此时磁盘上没有任何本批文件
	 */
	private function validateAll($files) {
		if (empty($files)) {
			throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
		}
		$rule = $this->rule;
		if ($rule["maxCount"] > 0 && count($files) > $rule["maxCount"]) {
			throw new ShearPhotoException("最多只能上传 " . $rule["maxCount"] . " 张图片，本次上传了 " . count($files) . " 张");
		}
		$checked = array();
		foreach ($files as $file) {
			$limit = $this->limitFor($rule, (int) $file["index"]);
			$checked[] = array(
				"file" => $file,
				"index" => (int) $file["index"],
				"info" => $this->validateFile($file, $limit)
			);
		}
		return $checked;
	}

	/**
	 * 第 N 张图的宽高上限：数字写法统一，数组写法按序号取，缺项直接报错
	 */
	private function limitFor($rule, $index) {
		if ($rule["uniform"]) {
			return $rule["limit"];
		}
		if ($index < 0 || $index >= count($rule["limits"])) {
			$this->fileError($index, "没有配置宽高限制");
		}
		return $rule["limits"][$index];
	}

	/**
	 * 全部校验通过后再落盘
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
	 * 统一抛出单张图片错误：第几张图片 + 具体原因
	 */
	private function fileError($index, $message) {
		throw new ShearPhotoException("第" . ((int) $index + 1) . "张图片：" . $message);
	}

	/**
	 * POST 数据被 php.ini 的 post_max_size 截断时，$_POST / $_FILES 会为空
	 */
	private function checkPostSize() {
		if (empty($_POST) && empty($_FILES) && !empty($_SERVER["CONTENT_LENGTH"])) {
			throw new ShearPhotoException("上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini");
		}
	}

	/**
	 * 收集上传文件：支持 upImg、upImg[]、upImg1~N
	 * 每个文件保留原始序号，用于匹配 upMaxWH 对应项
	 */
	public static function collectUploads($files) {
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
			/*兼容 upImg1、upImg2……upImgN 的分开字段写法*/
			foreach ($files as $key => $file) {
				if (is_array($file) && preg_match('/^upImg([1-9][0-9]*)$/', $key, $matched)) {
					$index = (int) $matched[1] - 1;
					$list[$index] = self::fileEntry($file, $index);
				}
			}
			ksort($list);
			$list = array_values($list);
		}

		$uploads = array();
		foreach ($list as $file) {
			$name = (string) $file["name"];
			$tmp = (string) $file["tmp_name"];
			/*空槽位（error=4）直接跳过，方便前端固定传 3 个字段*/
			if ((int) $file["error"] === 4 || ($name === "" && $tmp === "")) {
				continue;
			}
			$file["name"] = $name;
			$file["tmp_name"] = $tmp;
			$uploads[] = $file;
		}
		return $uploads;
	}

	/**
	 * 把一条 $_FILES 记录统一成固定字段，数组和单文件写法共用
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
			return 4;
		}
		return $key === "size" ? 0 : "";
	}

	/**
	 * 读取配置项：默认参数只写在 shearphoto.config.php 里，代码不兜底，缺哪项直接报错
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
	 * 保存目录：原样使用，主程序不做任何拼接；相对路径按进程工作目录解析
	 */
	private function resolveSaveDir() {
		$dir = $this->configText("saveDir");
		if ($dir === "") {
			throw new ShearPhotoException("请先在 shearphoto.config.php 中配置 saveDir");
		}
		return $dir;
	}

	/**
	 * 返回给前端的图片 URL 前缀：原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址
	 */
	private function resolveSaveUrl() {
		$url = $this->configText("saveUrl");
		if ($url === "") {
			throw new ShearPhotoException("请先在 shearphoto.config.php 中配置 saveUrl");
		}
		return $url;
	}

	/**
	 * 读取上传规则：
	 * - upMaxWH 为数组时，第 N 项对应第 N 张的宽高上限，数组长度即最多张数，upMaxCount 忽略；
	 * - upMaxWH 为数字时，所有图片宽高统一限制为该数字，最多张数由 upMaxCount 控制（0 不限制）。
	 */
	private function uploadRule() {
		$value = $this->configValue("upMaxWH");
		if (is_array($value)) {
			if (empty($value)) {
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
		$value = $this->configValue("proportional");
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
	 * 校验单张图片：上传状态、大小、真实格式、宽高、比例
	 */
	private function validateFile($file, $limit) {
		$index = (int) $file["index"];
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
		if ($this->maxSizeMb > 0 && $size > $this->maxSizeMb * 1024 * 1024) {
			$this->fileError($index, "单张大小不能超过 " . $this->maxSizeMb . "MB");
		}
		$info = @getimagesize($tmp);
		if (!$info || empty($info[2]) || $info[0] < 1 || $info[1] < 1) {
			$this->fileError($index, "无法识别，请上传有效的图片文件");
		}
		$type = $this->imageTypeName((int) $info[2]);
		if ($type === "" || empty($this->allowed[$type])) {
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
		if (!empty($this->proportions)) {
			$tolerance = $this->tolerance;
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
			"size" => (int) $size
		);
	}

	/**
	 * 原样保存上传文件，不做任何图像处理
	 */
	private function saveFile($file, $info) {
		$index = (int) $file["index"];
		$name = "shearphoto_" . str_replace(".", "", uniqid("", true)) . "_" . mt_rand(100, 999) . "_" . ($index + 1) . "." . $info["ext"];
		$target = $this->saveDir . DIRECTORY_SEPARATOR . $name;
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

	/**
	 * 目录不存在就递归创建，创建不了或不可写时给明确原因
	 */
	private function prepareDir() {
		/*路径被文件占用时直接提示，避免 mkdir 报一个含糊的错误*/
		if (file_exists($this->saveDir) && !is_dir($this->saveDir)) {
			throw new ShearPhotoException("截图目录路径被文件占用，请检查 saveDir 配置");
		}
		/*递归创建，支持 uploads/2026/12 这类多级目录*/
		if (!is_dir($this->saveDir) && !@mkdir($this->saveDir, 0755, true) && !is_dir($this->saveDir)) {
			throw new ShearPhotoException("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		if (!is_writable($this->saveDir)) {
			throw new ShearPhotoException("截图目录不可写，请检查 saveDir 配置和目录权限");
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
		$config = $this->configValue("imageTypes");
		if (!is_array($config)) {
			throw new ShearPhotoException("shearphoto.config.php 的 imageTypes 必须是数组");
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

	/* ══════════════════════════════════════════════════════════════
	 *   业 务 逻 辑 区（类的底部，只改下面两个方法）
	 * ══════════════════════════════════════════════════════════════ */

	/* ══════════════════════════════════════════════════════════════════════
	 *                          接 口 说 明
	 * ----------------------------------------------------------------------
	 * 接收（POST multipart/form-data）
	 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
	 *   $_POST                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
	 *
	 * 成功：HTTP 200，返回数组，顺序与上传一致
	 *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
	 *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
	 *
	 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *   校验不通过不会写入任何文件
	 * ══════════════════════════════════════════════════════════════════════ */

	/* ┌──────────────────────────────────────────────────────────────────┐
	 * │  业 务 逻 辑 ①：存图之前检查                                        │
	 * │                                                                  │
	 * │  $fields  就是 $_POST：userid、token 这些表单字段                 │
	 * │  $files   本次每张图的摘要：index、size、ext、width、height        │
	 * │                                                                  │
	 * │  返回 true 或什么都不返回（null）→ 继续存                         │
	 * │  返回 false                      → 整批拒绝，前端：业务校验未通过 │
	 * │  抛 ShearPhotoException("文案")  → 整批拒绝，前端看到你的文案      │
	 * │                                                                  │
	 * │  上面三种拒绝，磁盘上都不会产生文件。                              │
	 * └──────────────────────────────────────────────────────────────────┘ */
	public function beforeSave($fields, $files) {
		/* ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓ */

		// 例：没登录就别传
		// if (empty($fields["userid"])) {
		//     throw new ShearPhotoException("请先登录");
		// }
		//
		// 例：配额不够就拒绝
		// if ($user["remaining"] < count($files)) {
		//     return false;
		// }

		return true;
	}

	/* ══════════════════════════════════════════════════════════════════════
	 *                          接 口 说 明
	 * ----------------------------------------------------------------------
	 * 接收（POST multipart/form-data）
	 *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
	 *   $_POST                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
	 *
	 * 成功：HTTP 200，返回数组，顺序与上传一致
	 *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
	 *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
	 *
	 * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
	 *   校验不通过不会写入任何文件
	 * ══════════════════════════════════════════════════════════════════════ */

	/* ┌──────────────────────────────────────────────────────────────────┐
	 * │  业 务 逻 辑 ②：全部存好之后做事                                    │
	 * │                                                                  │
	 * │  $fields  同上（$_POST）                                          │
	 * │  $result  已保存的文件：                                          │
	 * │           [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]      │
	 * │                                                                  │
	 * │  没有返回值；这里抛错只写 error_log，图片已经存好、前端照常收到结果。│
	 * │  需要“入库失败就撤销上传”，请把检查放到 beforeSave。              │
	 * └──────────────────────────────────────────────────────────────────┘ */
	public function afterSave($fields, $result) {
		/* ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓ */

		// 例：把地址写进数据库
		// saveAvatarToDatabase((int) $fields["userid"], $result);
	}
}

$shearPhoto = new ShearPhoto($shearConfig);
$shearPhoto->handle();
