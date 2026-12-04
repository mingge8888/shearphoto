<?php
/**
 * ShearPhoto 3.0 正式版 - 图片缩放、水印与保存
 */
class zip_img {

	protected $arg;
	protected $waterimg = false;
	protected $gdFunction;
	protected $extension;
	protected $quality = 0;
	protected $result = array();
	protected $written = array();
	protected $error = "";

	public function __construct($arg) {
		$this -> arg = $arg;
		$this -> quality = isset($arg["quality"]) ? (int) $arg["quality"] : 0;
		if (!empty($arg["force_jpg"])) {
			$this -> gdFunction = "imagejpeg";
			$this -> extension = ".jpg";
		} else {
			$this -> gdFunction = $arg["GdFun"][0];
			$this -> extension = $arg["GdFun"][1];
		}
		if (!empty($arg["water"])) {
			$info = @getimagesize($arg["water"]);
			if ($info && $info[2] === IMAGETYPE_PNG) {
				$water = @imagecreatefrompng($arg["water"]);
				if ($water) {
					$this -> waterimg = array($water, $info[0], $info[1]);
				}
			}
		}
	}

	public function run() {
		foreach ($this -> arg["zip_array"] as $item) {
			list($width, $height, $saveBase, $water) = $item;
			if (!$this -> resize($this -> arg["dest"], $width, $height, $saveBase, $water)) {
				foreach ($this -> written as $file) {
					@unlink($file);
				}
				return false;
			}
		}
		return $this -> result;
	}

	public function getError() {
		return $this -> error;
	}

	protected function resize($source, $width, $height, $saveBase, $water) {
		$width = (int) $width;
		$height = (int) $height;
		if ($width < 1 || $height < 1) {
			$this -> error = "生成尺寸无效";
			return false;
		}
		$canvas = imagecreatetruecolor($width, $height);
		if (!$canvas) {
			$this -> error = "创建画布失败，请检查 GD 扩展";
			return false;
		}
		$sourceWidth = imagesx($source);
		$sourceHeight = imagesy($source);
		if ($sourceWidth < 1 || $sourceHeight < 1) {
			imagedestroy($canvas);
			$this -> error = "源图片尺寸无效";
			return false;
		}
		/*目标尺寸大于上传图片时不放大，按原图能提供的最大尺寸输出，避免虚化*/
		if (empty($this -> arg["allow_upscale"])) {
			$scale = min(1, $sourceWidth / $width, $sourceHeight / $height);
			if ($scale < 1) {
				$width = max(1, (int) round($width * $scale));
				$height = max(1, (int) round($height * $scale));
				imagedestroy($canvas);
				$canvas = imagecreatetruecolor($width, $height);
				if (!$canvas) {
					$this -> error = "创建画布失败，请检查 GD 扩展";
					return false;
				}
			}
		}
		if ($this -> extension === ".png") {
			imagealphablending($canvas, false);
			imagesavealpha($canvas, true);
			imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 255, 255, 255, 127));
			imagealphablending($canvas, true);
		} else {
			imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
		}
		$ok = imagecopyresampled($canvas, $source, 0, 0, 0, 0, $width, $height, $sourceWidth, $sourceHeight);
		if (!$ok) {
			imagedestroy($canvas);
			$this -> error = "图片缩放失败";
			return false;
		}
		if ($water && $this -> waterimg) {
			$this -> addWater($canvas, $width, $height);
		}
		return $this -> save($canvas, $saveBase, $width, $height);
	}

	protected function addWater($canvas, $width, $height) {
		$waterWidth = $this -> waterimg[1];
		$waterHeight = $this -> waterimg[2];
		$x = $width - $waterWidth - 10;
		$y = $height - $waterHeight - 10;
		if ($x < 0 || $y < 0) {
			return;
		}
		imagecopy($canvas, $this -> waterimg[0], $x, $y, 0, 0, $waterWidth, $waterHeight);
	}

	protected function save($canvas, $saveBase, $width, $height) {
		$file = $saveBase . $this -> extension;
		if ($this -> quality > 0 && $this -> gdFunction === "imagejpeg") {
			$ok = @call_user_func($this -> gdFunction, $canvas, $file, $this -> quality);
		} else {
			$ok = @call_user_func($this -> gdFunction, $canvas, $file);
		}
		imagedestroy($canvas);
		if (!$ok) {
			$this -> error = "无法写入图片，请检查保存目录权限";
			return false;
		}
		$this -> written[] = $file;
		$this -> result[] = array(
			"ImgUrl" => $this -> arg["url_base"] . basename($file),
			"ImgName" => basename($file),
			"ImgWidth" => $width,
			"ImgHeight" => $height
		);
		return true;
	}

	public function __destruct() {
		if (!empty($this -> arg["dest"])) {
			@imagedestroy($this -> arg["dest"]);
		}
		if ($this -> waterimg) {
			@imagedestroy($this -> waterimg[0]);
		}
	}

}
