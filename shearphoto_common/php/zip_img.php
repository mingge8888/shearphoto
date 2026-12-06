<?php
/*!
 * ========================================================================
 *  ShearPhoto 3.0 正式版 - 图片缩放、水印与保存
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
 * ShearPhoto 3.0 正式版 - 图片缩放、水印与保存
 *
 * 性能要点：
 *  - 复用最大尺寸作为中间图：先缩一张最大的，再由它生成小图，避免多次从原图重采样
 *  - 先计算最终输出尺寸，再创建画布，避免“创建大画布 -> 销毁 -> 重建小画布”
 *  - 缓存源图尺寸和格式，多个尺寸复用，不重复读取
 *  - JPEG 源图不透明，跳过无意义的白色填充
 *  - 水印图片按需加载，没有目标需要水印时不解码
 *  - 水印阈值按缩放后的真实输出尺寸判断
 *
 * 如果业务要求每个尺寸都从原图独立缩放，可在配置中把 reuse_largest 设为 false。
 */
class zip_img {

	protected $arg;
	protected $waterimg = false;
	protected $waterPath = false;
	protected $waterLoaded = false;
	protected $waterScope = 100;
	protected $gdFunction = "imagejpeg";
	protected $extension = ".jpg";
	protected $quality = 0;
	protected $sourceWidth = 0;
	protected $sourceHeight = 0;
	protected $sourceIsJpeg = false;
	protected $reuseLargest = true;
	protected $result = array();
	protected $written = array();
	protected $error = "";

	public function __construct($arg) {
		$this->arg = $arg;
		$this->quality = isset($arg["quality"]) ? (int) $arg["quality"] : 0;
		if (!empty($arg["force_jpg"])) {
			$this->gdFunction = "imagejpeg";
			$this->extension = ".jpg";
		} else {
			$this->gdFunction = isset($arg["GdFun"][0]) ? $arg["GdFun"][0] : "imagejpeg";
			$this->extension = isset($arg["GdFun"][1]) ? $arg["GdFun"][1] : ".jpg";
		}
		$this->sourceIsJpeg = isset($arg["GdFun"][0]) && $arg["GdFun"][0] === "imagejpeg";
		$this->reuseLargest = !isset($arg["reuse_largest"]) || !empty($arg["reuse_largest"]);
		/*源图尺寸只读一次，后面每个尺寸都复用*/
		$this->sourceWidth = @imagesx($arg["dest"]);
		$this->sourceHeight = @imagesy($arg["dest"]);
		$this->waterPath = !empty($arg["water"]) ? $arg["water"] : false;
		$this->waterScope = isset($arg["water_scope"]) ? (int) $arg["water_scope"] : 100;
	}

	/**
	 * 依次处理所有目标尺寸
	 * 任意一个失败都会删除本次已生成的文件，避免前端拿到一半结果
	 */
	public function run() {
		if ($this->sourceWidth < 1 || $this->sourceHeight < 1) {
			$this->error = "源图片尺寸无效";
			return false;
		}
		$this->result = array();
		$this->written = array();
		$targets = $this->arg["zip_array"];
		/*水印开启时，大图可能带水印，不能再拿它作为小图的来源*/
		$shareBase = $this->reuseLargest && !$this->hasWaterRequest($targets);
		$base = false;
		$baseWidth = 0;
		$baseHeight = 0;
		if ($shareBase) {
			$base = $this->buildBase($targets, $baseWidth, $baseHeight);
			if ($base === false) {
				return false;
			}
		}
		foreach ($targets as $item) {
			list($width, $height, $saveBase, $water) = $item;
			if ($base) {
				$ok = $this->resizeFromBase($base, $baseWidth, $baseHeight, $width, $height, $saveBase, $water);
			} else {
				$ok = $this->resize($width, $height, $saveBase, $water);
			}
			if (!$ok) {
				foreach ($this->written as $file) {
					@unlink($file);
				}
				$this->written = array();
				if ($base) {
					@imagedestroy($base);
				}
				return false;
			}
		}
		if ($base) {
			@imagedestroy($base);
		}
		return $this->result;
	}

	public function getError() {
		return $this->error;
	}

	/**
	 * 是否有目标需要真实水印；没有水印时才能安全复用最大尺寸中间图
	 */
	protected function hasWaterRequest($targets) {
		if (!$this->waterPath) {
			return false;
		}
		foreach ($targets as $item) {
			if (!empty($item[3])) {
				return true;
			}
		}
		return false;
	}

	/**
	 * 先按最大目标尺寸生成一张基准图，后续小图都从它缩放
	 */
	protected function buildBase($targets, &$baseWidth, &$baseHeight) {
		$best = null;
		$maxWidth = -1;
		foreach ($targets as $item) {
			$width = (int) $item[0];
			if ($width > $maxWidth) {
				$maxWidth = $width;
				$best = $item;
			}
		}
		if (!$best) {
			$this->error = "没有可用的生成尺寸";
			return false;
		}
		$baseWidth = (int) $best[0];
		$baseHeight = (int) $best[1];
		$this->clampSize($baseWidth, $baseHeight);
		$canvas = $this->createCanvas($baseWidth, $baseHeight);
		if (!$canvas) {
			return false;
		}
		$ok = imagecopyresampled($canvas, $this->arg["dest"], 0, 0, 0, 0, $baseWidth, $baseHeight, $this->sourceWidth, $this->sourceHeight);
		if (!$ok) {
			@imagedestroy($canvas);
			$this->error = "图片缩放失败";
			return false;
		}
		return $canvas;
	}

	/**
	 * 不复用中间图时，每个尺寸直接从原图缩放
	 */
	protected function resize($width, $height, $saveBase, $water) {
		$width = (int) $width;
		$height = (int) $height;
		if ($width < 1 || $height < 1) {
			$this->error = "生成尺寸无效";
			return false;
		}
		$this->clampSize($width, $height);
		return $this->render($this->arg["dest"], $this->sourceWidth, $this->sourceHeight, $width, $height, $saveBase, $water);
	}

	/**
	 * 从最大尺寸基准图生成小图，避免再次从原图重采样
	 */
	protected function resizeFromBase($base, $baseWidth, $baseHeight, $width, $height, $saveBase, $water) {
		$width = (int) $width;
		$height = (int) $height;
		if ($width < 1 || $height < 1) {
			$this->error = "生成尺寸无效";
			return false;
		}
		$this->clampSize($width, $height);
		return $this->render($base, $baseWidth, $baseHeight, $width, $height, $saveBase, $water);
	}

	/**
	 * allow_upscale=false 时把目标尺寸限制在原图能提供的范围内
	 */
	protected function clampSize(&$width, &$height) {
		if (empty($this->arg["allow_upscale"])) {
			$scale = min(1, $this->sourceWidth / $width, $this->sourceHeight / $height);
			if ($scale < 1) {
				$width = max(1, (int) round($width * $scale));
				$height = max(1, (int) round($height * $scale));
			}
		}
	}

	/**
	 * 创建画布并处理透明通道 / 白底
	 * JPEG 源图不透明，imagecopyresampled 会覆盖整张画布，不需要额外填充
	 */
	protected function createCanvas($width, $height) {
		$canvas = imagecreatetruecolor($width, $height);
		if (!$canvas) {
			$this->error = "创建画布失败，请检查 GD 扩展";
			return false;
		}
		if ($this->extension === ".png") {
			/*PNG 输出保留透明通道*/
			imagealphablending($canvas, false);
			imagesavealpha($canvas, true);
			imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 255, 255, 255, 127));
			imagealphablending($canvas, true);
		} elseif (!$this->sourceIsJpeg) {
			/*GIF / PNG 转成不透明格式时铺白底*/
			imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
		}
		return $canvas;
	}

	/**
	 * 把源图/基准图缩放到目标画布，按需加水印并保存
	 */
	protected function render($source, $sourceWidth, $sourceHeight, $width, $height, $saveBase, $water) {
		$canvas = $this->createCanvas($width, $height);
		if (!$canvas) {
			return false;
		}
		$ok = imagecopyresampled($canvas, $source, 0, 0, 0, 0, $width, $height, $sourceWidth, $sourceHeight);
		if (!$ok) {
			@imagedestroy($canvas);
			$this->error = "图片缩放失败";
			return false;
		}
		/*按缩放后的真实尺寸判断是否达到水印阈值*/
		if ($water && $this->waterPath && $width > $this->waterScope && $height > $this->waterScope) {
			$this->addWater($canvas, $width, $height);
		}
		return $this->save($canvas, $saveBase, $width, $height);
	}

	/**
	 * 按需加载水印 PNG，同一个请求只解码一次
	 */
	protected function loadWater() {
		if ($this->waterLoaded) {
			return $this->waterimg !== false;
		}
		$this->waterLoaded = true;
		if (!$this->waterPath || !is_file($this->waterPath)) {
			return false;
		}
		$info = @getimagesize($this->waterPath);
		if (!$info || $info[2] !== IMAGETYPE_PNG) {
			return false;
		}
		$water = @imagecreatefrompng($this->waterPath);
		if (!$water) {
			return false;
		}
		$this->waterimg = array($water, (int) $info[0], (int) $info[1]);
		return true;
	}

	/**
	 * 右下角水印；水印比目标图大时不绘制
	 */
	protected function addWater($canvas, $width, $height) {
		if (!$this->loadWater()) {
			return;
		}
		$waterWidth = $this->waterimg[1];
		$waterHeight = $this->waterimg[2];
		$x = $width - $waterWidth - 10;
		$y = $height - $waterHeight - 10;
		if ($x < 0 || $y < 0) {
			return;
		}
		imagecopy($canvas, $this->waterimg[0], $x, $y, 0, 0, $waterWidth, $waterHeight);
	}

	/**
	 * 按指定格式落盘，并记录返回给前端的数据
	 */
	protected function save($canvas, $saveBase, $width, $height) {
		$file = $saveBase . $this->extension;
		$gd = $this->gdFunction;
		if ($this->quality > 0 && $gd === "imagejpeg") {
			$ok = @$gd($canvas, $file, $this->quality);
		} else {
			$ok = @$gd($canvas, $file);
		}
		@imagedestroy($canvas);
		if (!$ok) {
			$this->error = "无法写入图片，请检查保存目录权限";
			return false;
		}
		$name = basename($file);
		$this->written[] = $file;
		$this->result[] = array(
			"ImgUrl" => $this->arg["url_base"] . $name,
			"ImgName" => $name,
			"ImgWidth" => $width,
			"ImgHeight" => $height
		);
		return true;
	}

	public function __destruct() {
		if (!empty($this->arg["dest"])) {
			@imagedestroy($this->arg["dest"]);
		}
		if ($this->waterimg) {
			@imagedestroy($this->waterimg[0]);
		}
	}

}
