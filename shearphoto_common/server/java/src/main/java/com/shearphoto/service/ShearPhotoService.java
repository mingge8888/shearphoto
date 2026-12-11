package com.shearphoto.service;

import com.shearphoto.config.ShearPhotoProperties;
import com.shearphoto.exception.ShearPhotoException;
import com.shearphoto.model.IndexedFile;
import com.shearphoto.model.SavedImage;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Pattern;

/**
 * 上传校验与保存，顺序：
 * 数量 -> 大小 -> 真实格式 -> 宽高 -> 比例 -> 原样保存。
 * 任意一张失败整批拒绝，不会写入部分文件。
 */
@Service
public class ShearPhotoService {

	private static final Set<String> SUPPORTED_TYPES = Set.of("jpg", "png", "gif", "webp");
	private static final Pattern LIST_SEPARATOR = Pattern.compile("[,;\\s]+");

	private final ShearPhotoProperties properties;

	public ShearPhotoService(ShearPhotoProperties properties) {
		this.properties = properties;
	}

	public List<SavedImage> handle(List<IndexedFile> files) {
		if (files == null || files.isEmpty()) {
			throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
		}
		UploadRule rule = uploadRule();
		if (rule.maxCount() > 0 && files.size() > rule.maxCount()) {
			throw new ShearPhotoException("最多只能上传 " + rule.maxCount() + " 张图片，本次上传了 " + files.size() + " 张");
		}
		List<Double> proportions = proportions();
		Set<String> allowedTypes = allowedTypes();
		Double fixedTolerance = configuredTolerance();
		List<ValidatedFile> checked = new ArrayList<>();
		for (IndexedFile item : files) {
			int limit;
			if (rule.uniform()) {
				limit = rule.limit();
			} else {
				if (item.index() < 0 || item.index() >= rule.limits().size()) {
					fileError(item.index(), "没有配置宽高限制");
				}
				limit = rule.limits().get(item.index());
			}
			checked.add(validateFile(item, limit, proportions, allowedTypes, fixedTolerance));
		}
		return saveAll(checked);
	}

	/**
	 * upMaxWH 数字/数组解析。包含逗号或方括号按数组处理，否则按数字处理。
	 */
	private UploadRule uploadRule() {
		String raw = properties.getUpMaxWh();
		boolean arrayMode = raw != null && (raw.contains(",") || raw.contains("["));
		if (arrayMode) {
			List<String> items = splitList(raw);
			if (items.isEmpty()) {
				items = List.of("0");
			}
			List<Integer> limits = new ArrayList<>();
			for (String item : items) {
				limits.add(toNonNegativeInt(item));
			}
			return new UploadRule(false, 0, Collections.unmodifiableList(limits), limits.size());
		}
		int limit = toNonNegativeInt(raw);
		int maxCount = Math.max(0, properties.getUpMaxCount());
		return new UploadRule(true, limit, List.of(), maxCount);
	}

	private ValidatedFile validateFile(IndexedFile item, int limit, List<Double> proportions,
			Set<String> allowedTypes, Double fixedTolerance) {
		int index = item.index();
		MultipartFile file = item.file();
		if (file == null || file.isEmpty()) {
			fileError(index, "文件大小为 0，请重新选择图片");
		}
		long size = file.getSize();
		int maxSizeMb = properties.getUploadMaxSize();
		if (maxSizeMb > 0 && size > (long) maxSizeMb * 1024 * 1024) {
			fileError(index, "单张大小不能超过 " + maxSizeMb + "MB");
		}
		ImageInfo info = readImageInfo(file);
		if (info == null) {
			fileError(index, "无法识别，请上传有效的图片文件");
		}
		if (!allowedTypes.contains(info.ext())) {
			fileError(index, "图片类型与后端设置不符");
		}
		if (limit > 0 && (info.width() > limit || info.height() > limit)) {
			fileError(index, "宽和高不能超过 " + limit + "px（当前 " + info.width() + "x" + info.height()
					+ "），请检查前端 outputSizes 是否与后端 upMaxWH 一致");
		}
		if (!proportions.isEmpty()) {
			double tolerance = tolerance(info.width(), info.height(), fixedTolerance);
			boolean matched = false;
			for (Double proportion : proportions) {
				if (Math.abs(info.width() - info.height() * proportion) <= tolerance + 1e-9) {
					matched = true;
					break;
				}
			}
			if (!matched) {
				fileError(index, "与后端绑定的比例不一致");
			}
		}
		return new ValidatedFile(index, file, info.width(), info.height(), info.ext());
	}

	private ImageInfo readImageInfo(MultipartFile file) {
		try (InputStream input = file.getInputStream();
				ImageInputStream stream = ImageIO.createImageInputStream(input)) {
			if (stream == null) {
				return null;
			}
			Iterator<ImageReader> readers = ImageIO.getImageReaders(stream);
			if (!readers.hasNext()) {
				return null;
			}
			ImageReader reader = readers.next();
			try {
				reader.setInput(stream, true, true);
				int width = reader.getWidth(0);
				int height = reader.getHeight(0);
				if (width < 1 || height < 1) {
					return null;
				}
				String format = reader.getFormatName().toLowerCase(Locale.ROOT);
				String ext = "jpeg".equals(format) ? "jpg" : format;
				return new ImageInfo(width, height, ext);
			} finally {
				reader.dispose();
			}
		} catch (IOException | RuntimeException e) {
			return null;
		}
	}

	private List<Double> proportions() {
		List<Double> result = new ArrayList<>();
		for (String item : splitList(properties.getProportional())) {
			Double value = parseProportion(item);
			if (value != null && !result.contains(value)) {
				result.add(value);
			}
		}
		return result;
	}

	private Double parseProportion(String raw) {
		if (raw == null) {
			return null;
		}
		String value = raw.trim();
		if (value.isEmpty()) {
			return null;
		}
		int slash = value.indexOf('/');
		try {
			if (slash > 0) {
				double left = Double.parseDouble(value.substring(0, slash).trim());
				double right = Double.parseDouble(value.substring(slash + 1).trim());
				if (left <= 0 || right <= 0) {
					return null;
				}
				return left / right;
			}
			double number = Double.parseDouble(value);
			return Double.isFinite(number) && number > 0 ? number : null;
		} catch (NumberFormatException e) {
			return null;
		}
	}

	private double tolerance(int width, int height, Double fixedTolerance) {
		if (fixedTolerance != null) {
			return fixedTolerance;
		}
		double value = Math.max(0.5, height * 0.01);
		if (Math.max(width, height) >= 50) {
			value = Math.max(1, value);
		}
		return value;
	}

	/*配置里的固定容差只解析一次；auto 或非法值返回 null，走自动规则*/
	private Double configuredTolerance() {
		String raw = properties.getProportionalTolerance();
		if (raw == null) {
			return null;
		}
		try {
			double value = Double.parseDouble(raw.trim());
			return Double.isFinite(value) && value >= 0 ? value : null;
		} catch (NumberFormatException e) {
			return null;
		}
	}

	private Set<String> allowedTypes() {
		Set<String> allowed = new LinkedHashSet<>();
		for (String item : splitList(properties.getImageTypes())) {
			String type = item.toLowerCase(Locale.ROOT);
			while (type.startsWith(".")) {
				type = type.substring(1);
			}
			if ("jpeg".equals(type) || "jpe".equals(type) || "jfif".equals(type)) {
				type = "jpg";
			}
			if (SUPPORTED_TYPES.contains(type)) {
				allowed.add(type);
			}
		}
		return allowed;
	}

	private List<SavedImage> saveAll(List<ValidatedFile> checked) {
		Path dir = prepareDir();
		String urlBase = saveUrl();
		List<SavedImage> result = new ArrayList<>();
		List<Path> written = new ArrayList<>();
		try {
			for (ValidatedFile item : checked) {
				String name = "shearphoto_" + Long.toHexString(System.nanoTime()) + "_"
						+ ThreadLocalRandom.current().nextInt(100, 1000) + "_" + (item.index() + 1) + "." + item.ext();
				Path target = dir.resolve(name);
				/*先登记目标路径：复制失败时也能把可能生成的半截文件清掉*/
				written.add(target);
				try (InputStream input = item.file().getInputStream()) {
					Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
				} catch (IOException e) {
					fileError(item.index(), "保存失败，请检查目录权限");
				}
				result.add(new SavedImage(urlBase + name, name, item.width(), item.height()));
			}
		} catch (RuntimeException e) {
			/*任何一张写盘失败都清理已写文件，避免留下半批结果*/
			for (Path path : written) {
				try {
					Files.deleteIfExists(path);
				} catch (IOException ignored) {
					// 清理失败不覆盖原始错误
				}
			}
			throw e;
		}
		return result;
	}

	private Path prepareDir() {
		Path dir = saveDir();
		try {
			if (Files.exists(dir) && !Files.isDirectory(dir)) {
				throw new ShearPhotoException("截图目录路径被文件占用，请检查 saveDir 配置");
			}
			Files.createDirectories(dir);
		} catch (IOException e) {
			throw new ShearPhotoException("截图目录创建失败，请检查 saveDir 配置和目录权限");
		}
		if (!Files.isWritable(dir)) {
			throw new ShearPhotoException("截图目录不可写，请检查 saveDir 配置和目录权限");
		}
		return dir;
	}

	private Path saveDir() {
		String raw = properties.getSaveDir();
		if (raw == null || raw.isBlank()) {
			throw new ShearPhotoException("请先配置 saveDir");
		}
		return Paths.get(raw).toAbsolutePath().normalize();
	}

	private String saveUrl() {
		String raw = properties.getSaveUrl();
		if (raw == null || raw.isBlank()) {
			throw new ShearPhotoException("请先配置 saveUrl");
		}
		String url = raw.replace("\\", "/");
		return url.endsWith("/") ? url : url + "/";
	}

	private List<String> splitList(String raw) {
		if (raw == null) {
			return List.of();
		}
		String value = raw.replace("[", "").replace("]", "").trim();
		if (value.isEmpty()) {
			return List.of();
		}
		List<String> result = new ArrayList<>();
		for (String item : LIST_SEPARATOR.split(value)) {
			if (!item.isBlank()) {
				result.add(item.trim());
			}
		}
		return result;
	}

	private int toNonNegativeInt(String raw) {
		if (raw == null) {
			return 0;
		}
		try {
			return Math.max(0, Integer.parseInt(raw.trim()));
		} catch (NumberFormatException e) {
			return 0;
		}
	}

	private void fileError(int index, String message) {
		throw new ShearPhotoException("第" + (index + 1) + "张图片：" + message);
	}

	private record ImageInfo(int width, int height, String ext) {
	}

	private record UploadRule(boolean uniform, int limit, List<Integer> limits, int maxCount) {
	}

	private record ValidatedFile(int index, MultipartFile file, int width, int height, String ext) {
	}
}
