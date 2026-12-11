# ShearPhoto Java 后端

独立的上传校验与保存接口，基于 Spring Boot 3.3 / Java 17。

校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存。任意一张不合格整批拒绝，不保存部分文件。

## 运行

要求 Java 17+。Maven 可选：工程自带 Maven Wrapper（`mvnw` / `mvnw.cmd`，固定 Maven 3.9.9），没装 Maven 也能直接跑。

```bash
cd shearphoto_common/server/java
./mvnw spring-boot:run      # Windows 用 mvnw.cmd spring-boot:run
# 或已装 Maven 3.8+：mvn spring-boot:run
```

首次运行需要联网：Wrapper 会下载 Maven，Spring Boot 依赖也会下载到本地 `~/.m2`，之后可离线运行。

`npm run java-dev` 会按 `MVN_BIN` → `MAVEN_HOME` → 常见安装目录 → `PATH` 的顺序找 Maven，都没装时自动改用 `mvnw`。

默认端口 `8080`，接口：

```text
POST http://127.0.0.1:8080/api/shearphoto
```

前端把 `uploadUrl` 指到上面的地址即可。

## 配置：只改 application.yml

Java 后端只有一处配置需要修改：

```text
shearphoto_common/server/java/src/main/resources/application.yml
```

`ShearPhotoProperties.java` 是 Spring 的配置绑定类，里面的默认值只是缺省兜底，正常不要改。

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `save-dir` | `../../file/shearphoto_file` | 截图保存目录；相对路径按 Java 工作目录（`server/java`）解析 |
| `save-url` | `file/shearphoto_file/` | 返回给前端的图片 URL 前缀，由前端 `relativeUrl` 拼接 |
| `proportional` | `1,0.75` | 允许的比例，逗号分隔；支持 `1`、`0.75`、`3/4`；留空不校验 |
| `proportional-tolerance` | `auto` | 比例容差：`auto` 自动；`0` 严格；数字为固定像素容差 |
| `image-types` | `jpg,png,gif` | 允许的图片类型，逗号分隔 |
| `up-max-wh` | `250` | 宽高限制，默认统一上限 250；也支持逗号分隔数组按张限制 |
| `up-max-count` | `3` | 单次最多张数；仅 `up-max-wh` 为数字时生效；`0` 不限制 |
| `upload-max-size` | `5` | 单张输出图大小上限（MB） |
| `cors` | 空 | 跨域时填写前端域名；留空不输出 CORS 头 |

### `up-max-wh` 两种写法

```yaml
# 数字：所有图片宽高统一不超过 250，最多张数看 up-max-count
up-max-wh: 250

# 数组：第 N 项对应第 N 张，数组长度即最多张数，up-max-count 忽略
up-max-wh: "250,100,50"
```

`0` 表示不限制：`up-max-wh: 0` 不限宽高，`up-max-count: 0` 不限张数。

## 行为说明

- 保存目录不存在时会自动递归创建，需要进程有写权限；
- 图片解码使用 JDK `ImageIO`，默认支持 JPG / PNG / GIF / BMP / TIFF；**WebP 需要额外 ImageIO 解码器**，AVIF / HEIC 不支持；
- 与 PHP / Python / Node.js 后端的差异：这三个后端自带 WebP 识别，`image-types` 里加 `webp` 即可正常保存；Java 没装解码器时会返回“无法识别，请上传有效的图片文件”；
- 单张大小由 `upload-max-size` 控制，multipart 总量由 `spring.servlet.multipart` 控制；
- 返回结构：`[{ "ImgUrl", "ImgName", "ImgWidth", "ImgHeight" }]`；
- 失败返回：`{ "erro": "错误信息" }`，HTTP 200。
