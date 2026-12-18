package com.shearphoto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.env.Environment;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;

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
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * ShearPhoto 3.0 截图接口 Java 版。
 *
 * <p>一个类包住整个后端：HTTP 接口、图片校验、落盘、业务钩子都在这里。</p>
 * <p>配置在 {@code src/main/resources/shearphoto.config.yml}，只放参数；
 * 业务逻辑写在类底部的 {@link #beforeSave(Map, List)} 和 {@link #afterSave(Map, List)}。</p>
 * <p>启动：在 {@code server/java} 目录执行 {@code ./mvnw spring-boot:run}。</p>
 */
@SpringBootApplication
public class ShearPhoto {

    private static final Set<String> SUPPORTED_TYPES = Set.of("jpg", "png", "gif", "webp");
    private static final Pattern LIST_SEPARATOR = Pattern.compile("[,;\\s]+");
    private static final Pattern NUMBERED_FIELD = Pattern.compile("^upImg([1-9][0-9]*)$");
    private static final String METHOD_GET = "GET";
    private static final String METHOD_OPTIONS = "OPTIONS";

    @Autowired
    private Environment environment;

    /* 所有参数只从 shearphoto.config.yml 读取，启动时一次解析并缓存，请求过程中不再重复解析 */
    private Path saveDirPath;
    private String urlBase;
    private String cors;
    private UploadRule uploadRule;
    private List<Double> proportions;
    private Set<String> allowedTypes;
    private Double fixedTolerance;
    private int upMaxCount;
    private int uploadMaxSize;
    private long maxSizeBytes;

    public static void main(String[] args) {
        SpringApplication application = new SpringApplication(ShearPhoto.class);
        /* 配置文件不叫 application.yml，启动时明确告诉 Spring Boot 去读它 */
        application.setDefaultProperties(Map.of("spring.config.name", "shearphoto.config"));
        application.run(args);
    }

    /**
     * 启动时解析全部配置并缓存为运行时直接可用的结构；缺项或非法值直接启动失败。
     */
    @PostConstruct
    void loadConfig() {
        saveDirPath = resolveSaveDir(required("shearphoto.save-dir"));
        urlBase = resolveSaveUrl(required("shearphoto.save-url"));
        upMaxCount = requiredInt("shearphoto.up-max-count");
        uploadMaxSize = requiredInt("shearphoto.upload-max-size");
        if (upMaxCount < 0) {
            throw new ShearPhotoException("shearphoto.config.yml 的 up-max-count 不能为负数");
        }
        if (uploadMaxSize < 0) {
            throw new ShearPhotoException("shearphoto.config.yml 的 upload-max-size 不能为负数");
        }
        maxSizeBytes = (long) uploadMaxSize * 1024L * 1024L;
        cors = required("shearphoto.cors").trim();
        uploadRule = parseUploadRule(required("shearphoto.up-max-wh"));
        proportions = parseProportions(required("shearphoto.proportional"));
        allowedTypes = parseAllowedTypes(required("shearphoto.image-types"));
        fixedTolerance = parseTolerance(required("shearphoto.proportional-tolerance"));
    }

    /* 默认参数只写在 shearphoto.config.yml 里，代码不兜底：缺哪项直接报错 */
    private String required(String key) {
        String value = environment.getProperty(key);
        if (value == null) {
            throw new ShearPhotoException("请先在 shearphoto.config.yml 中配置 " + key);
        }
        return value;
    }

    /* 必填整数配置：解析失败时给出明确提示 */
    private int requiredInt(String key) {
        String raw = required(key).trim();
        try {
            return Integer.parseInt(raw);
        } catch (NumberFormatException error) {
            throw new ShearPhotoException("shearphoto.config.yml 的 " + key + " 必须是整数");
        }
    }

    /**
     * 所有请求的总入口：统一 CORS、统一 JSON、统一异常。
     */
    public ResponseEntity<?> handle(HttpServletRequest request, HttpServletResponse response) {
        applyCors(response);
        String method = request.getMethod();
        if (METHOD_OPTIONS.equalsIgnoreCase(method)) {
            return ResponseEntity.noContent().build();
        }
        /* 后端环境探测：GET 直接返回名称，不读文件、不写文件、不产生上传日志 */
        if (METHOD_GET.equalsIgnoreCase(method)) {
            response.setHeader("Content-Type", "application/json; charset=utf-8");
            return ResponseEntity.ok(Map.of("backend", "java", "name", "Java"));
        }
        try {
            return ResponseEntity.ok(process(request));
        } catch (ShearPhotoException error) {
            return ResponseEntity.ok(Map.of("erro", error.getMessage()));
        } catch (Exception error) {
            error.printStackTrace();
            return ResponseEntity.ok(Map.of("erro", "服务器处理失败，请查看后端日志"));
        }
    }

    /**
     * 完整处理顺序：解析 -> 校验 -> 业务前置 -> 落盘 -> 业务后置。
     */
    private List<SavedImage> process(HttpServletRequest request) {
        if (!(request instanceof MultipartHttpServletRequest multipart)) {
            throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
        }
        Map<String, String> fields = collectFields(multipart);
        List<IndexedFile> files = collectFiles(multipart);
        if (files.isEmpty()) {
            throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
        }

        UploadRule rule = uploadRule;
        if (rule.maxCount() > 0 && files.size() > rule.maxCount()) {
            throw new ShearPhotoException("最多只能上传 " + rule.maxCount() + " 张图片，本次上传了 " + files.size() + " 张");
        }

        List<ValidatedFile> checked = new ArrayList<>(files.size());
        for (IndexedFile item : files) {
            checked.add(validateFile(item, limitFor(item.index())));
        }

        /* 业务前置：返回 false 或抛 ShearPhotoException 都整批拒绝，此时一张文件都没写 */
        if (!beforeSave(fields, describe(checked))) {
            throw new ShearPhotoException("业务校验未通过");
        }

        List<SavedImage> result = saveAll(checked);

        /* 业务后置：这里出错只记日志，图片已保存，前端照常收到结果 */
        try {
            afterSave(fields, result);
        } catch (Exception error) {
            System.err.println("[java] afterSave 失败，图片已保存：" + error.getMessage());
            error.printStackTrace();
        }
        return result;
    }

    private Map<String, String> collectFields(MultipartHttpServletRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        for (Map.Entry<String, String[]> entry : request.getParameterMap().entrySet()) {
            String[] values = entry.getValue();
            if (values != null && values.length > 0) {
                fields.put(entry.getKey(), values[values.length - 1]);
            }
        }
        return fields;
    }

    /**
     * 收集上传文件：支持 upImg、upImg[]、upImg1~N 三种字段写法。
     * 优先级：upImg -> upImg[] -> upImg1~N；保留原始序号用于对应 upMaxWH；空槽位跳过但序号照占。
     */
    private List<IndexedFile> collectFiles(MultipartHttpServletRequest request) {
        List<IndexedFile> result = new ArrayList<>();
        List<MultipartFile> direct = request.getFiles("upImg");
        if (direct.isEmpty()) {
            direct = request.getFiles("upImg[]");
        }
        if (!direct.isEmpty()) {
            for (int index = 0; index < direct.size(); index++) {
                addIfPresent(result, index, direct.get(index));
            }
            return result;
        }

        TreeMap<Integer, MultipartFile> numbered = new TreeMap<>();
        for (Map.Entry<String, MultipartFile> entry : request.getFileMap().entrySet()) {
            Matcher matcher = NUMBERED_FIELD.matcher(entry.getKey());
            if (!matcher.matches()) {
                continue;
            }
            try {
                numbered.put(Integer.parseInt(matcher.group(1)) - 1, entry.getValue());
            } catch (NumberFormatException ignored) {
                // 超大编号不可能来自正常前端，直接忽略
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

    /**
     * 解析 upMaxWH：包含逗号或方括号按数组处理，否则按数字处理。
     */
    private UploadRule parseUploadRule(String raw) {
        if (raw.contains(",") || raw.contains("[")) {
            List<String> items = splitList(raw);
            if (items.isEmpty()) {
                items = List.of("0");
            }
            List<Integer> limits = new ArrayList<>(items.size());
            for (String item : items) {
                limits.add(toNonNegativeInt(item));
            }
            return new UploadRule(false, 0, List.copyOf(limits), limits.size());
        }
        return new UploadRule(true, toNonNegativeInt(raw), List.of(), upMaxCount);
    }

    /* 第 index 张图的宽高上限：数字写法统一，数组写法按序号取，缺项直接报错 */
    private int limitFor(int index) {
        if (uploadRule.uniform()) {
            return uploadRule.limit();
        }
        if (index < 0 || index >= uploadRule.limits().size()) {
            fileError(index, "没有配置宽高限制");
        }
        return uploadRule.limits().get(index);
    }

    /**
     * 校验单张图片：大小 -> 真实格式 -> 允许类型 -> 宽高 -> 比例。
     */
    private ValidatedFile validateFile(IndexedFile item, int limit) {
        int index = item.index();
        MultipartFile file = item.file();
        long size = file.getSize();
        if (maxSizeBytes > 0 && size > maxSizeBytes) {
            fileError(index, "单张大小不能超过 " + uploadMaxSize + "MB");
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
            double tolerance = tolerance(info.width(), info.height());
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
        } catch (IOException | RuntimeException error) {
            return null;
        }
    }

    /**
     * 解析比例列表：逗号/空白分隔，支持 1、0.75、3/4；非法项跳过并去重；空列表表示不校验比例。
     */
    private List<Double> parseProportions(String raw) {
        Set<Double> result = new LinkedHashSet<>();
        for (String item : splitList(raw)) {
            Double value = parseProportion(item);
            if (value != null) {
                result.add(value);
            }
        }
        return List.copyOf(result);
    }

    private Double parseProportion(String raw) {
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
        } catch (NumberFormatException error) {
            return null;
        }
    }

    /**
     * 比例容差：固定值直接返回；auto 自动规则为 max(0.5px, 高度 × 1%)，宽或高 >= 50px 时至少 1px。
     */
    private double tolerance(int width, int height) {
        if (fixedTolerance != null) {
            return fixedTolerance;
        }
        double value = Math.max(0.5, height * 0.01);
        if (width >= 50 || height >= 50) {
            value = Math.max(1, value);
        }
        return value;
    }

    /** 解析固定容差；auto 或非法值返回 null，走自动规则 */
    private Double parseTolerance(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.isEmpty() || "auto".equalsIgnoreCase(value)) {
            return null;
        }
        try {
            double number = Double.parseDouble(value);
            return Double.isFinite(number) && number >= 0 ? number : null;
        } catch (NumberFormatException error) {
            return null;
        }
    }

    /** 解析允许的图片类型；jpeg / jpe / jfif 统一成 jpg */
    private Set<String> parseAllowedTypes(String raw) {
        Set<String> allowed = new LinkedHashSet<>();
        for (String item : splitList(raw)) {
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
        return Set.copyOf(allowed);
    }

    private List<BusinessImage> describe(List<ValidatedFile> checked) {
        List<BusinessImage> result = new ArrayList<>(checked.size());
        for (ValidatedFile item : checked) {
            result.add(new BusinessImage(item.index(), item.file().getSize(), item.ext(), item.width(), item.height()));
        }
        return result;
    }

    private List<SavedImage> saveAll(List<ValidatedFile> checked) {
        Path dir = prepareDir();
        List<SavedImage> result = new ArrayList<>(checked.size());
        List<Path> written = new ArrayList<>(checked.size());
        try {
            for (ValidatedFile item : checked) {
                String name = "shearphoto_" + Long.toHexString(System.nanoTime()) + "_"
                        + ThreadLocalRandom.current().nextInt(100, 1000) + "_" + (item.index() + 1) + "." + item.ext();
                Path target = dir.resolve(name);
                /* 先登记目标路径：复制失败时也能把可能生成的半截文件清掉 */
                written.add(target);
                try (InputStream input = item.file().getInputStream()) {
                    Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
                } catch (IOException error) {
                    fileError(item.index(), "保存失败，请检查目录权限");
                }
                result.add(new SavedImage(urlBase + name, name, item.width(), item.height()));
            }
        } catch (RuntimeException error) {
            /* 任何一张写盘失败都清理已写文件，避免留下半批结果 */
            for (Path path : written) {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                    // 清理失败不覆盖原始错误
                }
            }
            throw error;
        }
        return result;
    }

    private Path prepareDir() {
        Path dir = saveDirPath;
        try {
            if (Files.exists(dir) && !Files.isDirectory(dir)) {
                throw new ShearPhotoException("截图目录路径被文件占用，请检查 saveDir 配置");
            }
            Files.createDirectories(dir);
        } catch (IOException error) {
            throw new ShearPhotoException("截图目录创建失败，请检查 saveDir 配置和目录权限");
        }
        if (!Files.isWritable(dir)) {
            throw new ShearPhotoException("截图目录不可写，请检查 saveDir 配置和目录权限");
        }
        return dir;
    }

    /* saveDir 原样使用，主程序不做任何拼接；相对路径按进程工作目录解析 */
    private static Path resolveSaveDir(String raw) {
        String dir = raw.trim();
        if (dir.isEmpty()) {
            throw new ShearPhotoException("请先配置 saveDir");
        }
        return Paths.get(dir);
    }

    /* saveUrl 原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址 */
    private static String resolveSaveUrl(String raw) {
        String url = raw.trim();
        if (url.isEmpty()) {
            throw new ShearPhotoException("请先配置 saveUrl");
        }
        return url;
    }

    /** 拆分配置里的列表字符串：去掉方括号，按逗号 / 分号 / 空白分隔 */
    private List<String> splitList(String raw) {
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
        try {
            return Math.max(0, Integer.parseInt(raw.trim()));
        } catch (NumberFormatException error) {
            return 0;
        }
    }

    private void fileError(int index, String message) {
        throw new ShearPhotoException("第" + (index + 1) + "张图片：" + message);
    }

    /** 输出跨域头；cors 留空表示同源部署，不输出任何 CORS 头 */
    private void applyCors(HttpServletResponse response) {
        if (cors.isEmpty()) {
            return;
        }
        response.setHeader("Access-Control-Allow-Origin", cors);
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
        // 缓存预检结果，减少跨域请求的 OPTIONS 次数
        response.setHeader("Access-Control-Max-Age", "86400");
        if (!"*".equals(cors)) {
            response.setHeader("Vary", "Origin");
        }
    }

    private record IndexedFile(int index, MultipartFile file) {
    }

    private record ImageInfo(int width, int height, String ext) {
    }

    private record UploadRule(boolean uniform, int limit, List<Integer> limits, int maxCount) {
    }

    private record ValidatedFile(int index, MultipartFile file, int width, int height, String ext) {
    }

    /**
     * 保存成功后的单张返回结构，字段名与前端约定一致。
     */
    public record SavedImage(
            @JsonProperty("ImgUrl") String imgUrl,
            @JsonProperty("ImgName") String imgName,
            @JsonProperty("ImgWidth") int imgWidth,
            @JsonProperty("ImgHeight") int imgHeight) {
    }

    /**
     * 传给 beforeSave 的已校验文件信息（还没有落盘）。
     */
    public record BusinessImage(int index, long size, String ext, int width, int height) {
    }

    /**
     * 业务校验失败；统一返回 {"erro":"..."}，HTTP 200。
     */
    public static class ShearPhotoException extends RuntimeException {
        public ShearPhotoException(String message) {
            super(message);
        }
    }

    /**
     * HTTP 控制器：只负责收请求、转给 ShearPhoto.handle()。
     */
    @RestController
    static class Api {

        private final ShearPhoto shearPhoto;

        Api(ShearPhoto shearPhoto) {
            this.shearPhoto = shearPhoto;
        }

        @RequestMapping(value = "/api/shearphoto",
                method = { RequestMethod.GET, RequestMethod.POST, RequestMethod.OPTIONS })
        public ResponseEntity<?> handle(HttpServletRequest request, HttpServletResponse response) {
            return shearPhoto.handle(request, response);
        }

        @ExceptionHandler(MaxUploadSizeExceededException.class)
        public ResponseEntity<Map<String, String>> handleTooLarge() {
            return ResponseEntity.ok(Map.of("erro", "上传数据超过服务器限制，请调整 spring.servlet.multipart 配置"));
        }
    }

    /* ============================================================================
     * 业务逻辑区：只需要改下面两个方法
     *
     * 接口（POST multipart/form-data）
     *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
     *   fields                       业务参数（相当于 PHP 的 $_POST），
     *                                由前端 extraParams 或 SendServer(postData) 提交
     *
     * 成功：HTTP 200，返回数组，顺序与上传一致
     *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg",
     *     "ImgWidth":250,"ImgHeight":250}, ...]
     *   ImgUrl = saveUrl + 文件名，前端原样使用
     *
     * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
     *   校验不通过不会写入任何文件
     * ========================================================================== */

    /**
     * 存图之前调用：返回 false 或抛 ShearPhotoException 都会整批拒绝，磁盘上不会产生任何文件。
     *
     * @param fields 表单业务参数，来自前端 extraParams / postData
     * @param files  已通过图片校验的文件信息，尚未落盘
     * @return true 继续保存；false 整批拒绝（前端显示“业务校验未通过”）
     */
    public boolean beforeSave(Map<String, String> fields, List<BusinessImage> files) {
        // ↓↓↓ 在这里写你的校验：登录、配额、内容审核、去重等 ↓↓↓

        // 例：未登录直接拒绝，前端看到自定义文案
        // if (fields.get("userid") == null || fields.get("userid").isBlank()) {
        //     throw new ShearPhotoException("请先登录");
        // }
        //
        // 例：配额不够返回 false
        // if (remaining < files.size()) {
        //     return false;
        // }

        return true;
    }

    /**
     * 全部文件落盘成功之后调用：入库、记账、发通知等后置处理。
     * 这里抛异常只写日志，图片已经保存，前端照常收到成功结果；需要失败时撤销上传请放到 beforeSave。
     *
     * @param fields 表单业务参数
     * @param result 已保存的文件，字段与接口响应一致
     */
    public void afterSave(Map<String, String> fields, List<SavedImage> result) {
        // ↓↓↓ 在这里写你的后置处理：入库、记账、发消息等 ↓↓↓

        // 例：把保存结果写进数据库
        // saveAvatarToDatabase(fields.get("userid"), result);
    }
}
