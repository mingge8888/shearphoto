<?php
/**
 * ShearPhoto 3.0 正式版 - 截图接口
 *
 * 请求方式：POST multipart/form-data
 * 必传字段：UpFile、ShearPhotoIW、ShearPhotoIH、ShearPhotoFW、ShearPhotoFH、ShearPhotoP
 * 返回格式：
 *   成功：[{"ImgUrl":"...","ImgName":"...","ImgWidth":150,"ImgHeight":150}]
 *   失败：{"erro":"错误原因"}
 */

ini_set("display_errors", "0");
//错误只写日志，避免破坏 JSON 输出
error_reporting(E_ALL);

require_once __DIR__ . "/shearphoto.config.php";
$shearConfig = $ShearPhoto["config"];

if (!headers_sent()) {
	header("Content-Type: application/json; charset=utf-8");
}

/*跨域配置：config 中 cors 留空时不输出任何 CORS 头*/
if (!empty($shearConfig["cors"])) {
	header("Access-Control-Allow-Origin: " . $shearConfig["cors"]);
	header("Access-Control-Allow-Methods: POST, OPTIONS");
	header("Access-Control-Allow-Headers: Content-Type");
	if (isset($_SERVER["REQUEST_METHOD"]) && $_SERVER["REQUEST_METHOD"] === "OPTIONS") {
		http_response_code(204);
		exit;
	}
}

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
		$this -> config = $config;
	}

	public function handle() {
		$this -> checkPostSize();
		$js = $this -> readJsConfig();
		$upload = $this -> readUpload();
		$this -> prepareDirs();
		$this -> proportion = $this -> resolveProportion($js);
		$this -> openImage($upload["tmp"], $upload["type"]);
		$targets = $this -> buildTargets($js);
		return $this -> compress($targets[0], $targets[1]);
	}

	public function getError() {
		return $this -> error;
	}

	private function checkPostSize() {
		if (empty($_POST) && empty($_FILES) && !empty($_SERVER["CONTENT_LENGTH"])) {
			shearphoto_error("上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini");
		}
	}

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
		$fileSize = @filesize($file["tmp_name"]);
		if (!$fileSize) {
			shearphoto_error("上传文件为空");
		}
		$maxSizeMb = isset($this -> config["uploadMaxSize"]) ? (int) $this -> config["uploadMaxSize"] : 50;
		$maxSize = $maxSizeMb * 1024 * 1024;
		if ($maxSize > 0 && $fileSize > $maxSize) {
			shearphoto_error("上传图片不能超过 " . $maxSizeMb . "MB");
		}
		$info = @getimagesize($file["tmp_name"]);
		if (!$info || empty($info[2]) || $info[0] < 1 || $info[1] < 1) {
			shearphoto_error("无法识别图片格式，请上传 JPG、PNG 或 GIF");
		}
		$maxPixels = isset($this -> config["maxPixels"]) ? (int) $this -> config["maxPixels"] : 40000000;
		if ($maxPixels > 0 && $info[0] * $info[1] > $maxPixels) {
			shearphoto_error("图片像素过大，已超过服务器处理上限");
		}
		return array("tmp" => $file["tmp_name"], "type" => (int) $info[2]);
	}

	private function prepareDirs() {
		$this -> saveDir = $this -> normalizeDir($this -> config["saveURL"]);
		$this -> ensureDir($this -> saveDir);

		$web = isset($this -> config["saveURLWeb"]) ? trim((string) $this -> config["saveURLWeb"]) : "";
		if ($web === "") {
			$savePath = str_replace("\\", "/", $this -> saveDir);
			$rootPath = str_replace("\\", "/", ShearURL);
			if (strpos($savePath, $rootPath) === 0) {
				$web = substr($savePath, strlen($rootPath));
			} else {
				$web = basename($this -> saveDir);
			}
		}
		$this -> urlBase = rtrim($web, "/") . "/";
	}

	private function normalizeDir($path) {
		$path = rtrim((string) $path, "/\\");
		return ($path === "" ? "" : $path . DIRECTORY_SEPARATOR);
	}

	private function ensureDir($dir) {
		if ($dir === "") {
			shearphoto_error("截图目录配置不能为空");
		}
		if (is_dir($dir)) {
			return;
		}
		if (!@mkdir($dir, 0755, true) && !is_dir($dir)) {
			shearphoto_error("截图目录创建失败，请检查目录权限");
		}
	}

	private function resolveProportion($js) {
		$configProportion = $this -> config["proportional"];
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

	private function openImage($path, $type) {
		switch ($type) {
			case IMAGETYPE_GIF :
				$source = @imagecreatefromgif($path);
				$this -> gdFunction = "imagegif";
				$this -> extension = ".gif";
				break;
			case IMAGETYPE_JPEG :
				$source = @imagecreatefromjpeg($path);
				$this -> gdFunction = "imagejpeg";
				$this -> extension = ".jpg";
				break;
			case IMAGETYPE_PNG :
				$source = @imagecreatefrompng($path);
				$this -> gdFunction = "imagepng";
				$this -> extension = ".png";
				break;
			default :
				shearphoto_error("仅支持 JPG、PNG、GIF 图片");
		}
		if (!$source) {
			shearphoto_error("图片读取失败，文件可能已损坏");
		}
		$this -> source = $source;
	}

	private function resolveWater() {
		$water = isset($this -> config["water"]) ? $this -> config["water"] : false;
		if (!$water) {
			return false;
		}
		if (!preg_match('#^(/|[A-Za-z]:[\\\\/])#', $water)) {
			$water = dirname(__FILE__) . DIRECTORY_SEPARATOR . $water;
		}
		return is_file($water) ? $water : false;
	}

	private function buildTargets($js) {
		$widths = isset($this -> config["width"]) && is_array($this -> config["width"]) ? $this -> config["width"] : array();
		if (empty($widths)) {
			shearphoto_error("系统没有检测到处理截图的尺寸配置");
		}
		$baseName = isset($this -> config["filename"]) ? (string) $this -> config["filename"] : "";
		if ($baseName === "") {
			shearphoto_error("filename 配置不能为空");
		}
		$water = $this -> resolveWater();
		$waterScope = isset($this -> config["water_scope"]) ? (int) $this -> config["water_scope"] : 100;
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
			$height = (int) round($width / $this -> proportion);
			if ($height < 1) {
				shearphoto_error("按比例计算出的高度无效");
			}
			$suffix = isset($item[2]) ? (string) $item[2] : "0";
			if (!preg_match('/^[A-Za-z0-9_-]*$/', $suffix)) {
				shearphoto_error("width 配置的后缀只能包含字母、数字、下划线或短横线");
			}
			$addWater = !empty($item[1]) && $water !== false && $width > $waterScope && $height > $waterScope;
			$targets[] = array($width, $height, $this -> saveDir . $baseName . $suffix, $addWater);
		}
		if (empty($targets)) {
			shearphoto_error("系统没有检测到处理截图的尺寸配置");
		}
		return array($targets, $water);
	}

	private function compress($targets, $water) {
		require_once __DIR__ . "/zip_img.php";
		$zip = new zip_img(array(
			"dest" => $this -> source,
			"GdFun" => array($this -> gdFunction, $this -> extension),
			"quality" => isset($this -> config["quality"]) ? (int) $this -> config["quality"] : 0,
			"force_jpg" => !empty($this -> config["force_jpg"]),
			"allow_upscale" => !empty($this -> config["allow_upscale"]),
			"water" => $water,
			"zip_array" => $targets,
			"url_base" => $this -> urlBase
		));
		$this -> source = false;
		//资源所有权已交给 zip_img，避免重复释放
		$result = $zip -> run();
		if ($result === false) {
			$this -> error = $zip -> getError();
			return false;
		}
		return $result;
	}

	public function __destruct() {
		if ($this -> source) {
			@imagedestroy($this -> source);
		}
	}

}

if (!isset($_SERVER["REQUEST_METHOD"]) || $_SERVER["REQUEST_METHOD"] !== "POST") {
	shearphoto_error("请使用 POST 方式提交");
}

$shearPhoto = new ShearPhoto($shearConfig);
$result = $shearPhoto -> handle();
if ($result === false) {
	shearphoto_error($shearPhoto -> getError());
}
shearphoto_json($result);
