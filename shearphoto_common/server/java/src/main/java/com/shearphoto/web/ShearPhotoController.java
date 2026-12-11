package com.shearphoto.web;

import com.shearphoto.config.ShearPhotoProperties;
import com.shearphoto.exception.ShearPhotoException;
import com.shearphoto.model.IndexedFile;
import com.shearphoto.service.ShearPhotoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 上传接口：POST /api/shearphoto。
 * 支持 upImg、upImg[]、upImg1~N 三种字段写法。
 */
@RestController
public class ShearPhotoController {

	private static final Pattern NUMBERED_FIELD = Pattern.compile("^upImg([1-9][0-9]*)$");

	private final ShearPhotoService service;
	private final ShearPhotoProperties properties;

	public ShearPhotoController(ShearPhotoService service, ShearPhotoProperties properties) {
		this.service = service;
		this.properties = properties;
	}

	@RequestMapping(value = "/api/shearphoto",
			method = { RequestMethod.POST, RequestMethod.OPTIONS })
	public ResponseEntity<?> handle(HttpServletRequest request, HttpServletResponse response) {
		applyCors(response);
		if (RequestMethod.OPTIONS.name().equalsIgnoreCase(request.getMethod())) {
			return ResponseEntity.noContent().build();
		}
		try {
			return ResponseEntity.ok(service.handle(collectFiles(request)));
		} catch (ShearPhotoException e) {
			return ResponseEntity.ok(Map.of("erro", e.getMessage()));
		}
	}

	@ExceptionHandler(MaxUploadSizeExceededException.class)
	public ResponseEntity<Map<String, String>> handleTooLarge() {
		return ResponseEntity.ok(Map.of("erro", "上传数据超过服务器限制，请调整 spring.servlet.multipart 配置"));
	}

	private List<IndexedFile> collectFiles(HttpServletRequest request) {
		if (!(request instanceof MultipartHttpServletRequest multipart)) {
			return List.of();
		}
		List<IndexedFile> result = new ArrayList<>();
		List<MultipartFile> direct = multipart.getFiles("upImg");
		if (direct.isEmpty()) {
			direct = multipart.getFiles("upImg[]");
		}
		if (!direct.isEmpty()) {
			for (int index = 0; index < direct.size(); index++) {
				addIfPresent(result, index, direct.get(index));
			}
			return result;
		}
		TreeMap<Integer, MultipartFile> numbered = new TreeMap<>();
		for (Map.Entry<String, MultipartFile> entry : multipart.getFileMap().entrySet()) {
			Matcher matcher = NUMBERED_FIELD.matcher(entry.getKey());
			if (matcher.matches()) {
				numbered.put(Integer.parseInt(matcher.group(1)) - 1, entry.getValue());
			}
		}
		for (Map.Entry<Integer, MultipartFile> entry : numbered.entrySet()) {
			addIfPresent(result, entry.getKey(), entry.getValue());
		}
		return result;
	}

	private void addIfPresent(List<IndexedFile> result, int index, MultipartFile file) {
		if (file == null || file.isEmpty()) {
			return;
		}
		result.add(new IndexedFile(index, file));
	}

	private void applyCors(HttpServletResponse response) {
		String cors = properties.getCors();
		if (cors == null || cors.isBlank()) {
			return;
		}
		cors = cors.trim();
		response.setHeader("Access-Control-Allow-Origin", cors);
		response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
		response.setHeader("Access-Control-Allow-Headers", "Content-Type");
		response.setHeader("Access-Control-Max-Age", "86400");
		if (!"*".equals(cors)) {
			response.setHeader("Vary", "Origin");
		}
	}
}
