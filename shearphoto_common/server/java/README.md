# ShearPhoto Java 后端

## 快速启动（先记这条）

在项目根目录执行：

```bash
npm run java-dev
```

它会同时启动前端（9527）和 Java 接口（59527）。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会安装 JDK / Maven、不会启动或配置 Java 后端。要连后端请用上面的 `npm run java-dev`，或按下文手动启动接口。

独立的截图上传校验与保存接口，基于 **Spring Boot 3.3 / Java 17**。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 1. 运行命令

### 1.1 环境要求

- JDK 17+：优先用仓库根目录 `runtime/` 里的便携版 JDK 21，其次是系统 JDK；都没有时 `npm run java-dev` 会询问是否下载便携版到 `runtime/`（约 190 MB，需要联网）
- Maven 可选：工程自带 Maven Wrapper（`mvnw` / `mvnw.cmd`，固定 Maven 3.9.9）
- 首次运行需要联网下载 Spring Boot 依赖到本地 `~/.m2`，之后可离线运行

### 1.2 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run java-dev
```

这条命令会按 `MVN_BIN` → `MAVEN_HOME` → 常见安装目录 → `PATH` 的顺序找 Maven，都没装时自动改用 `mvnw`；同时启动前端 Vite（9527）和 Java 接口（59527）。启动前会停止本项目已有的开发服务，退出时按 `Ctrl+C` 一起结束。

可用 `JAVA_HOME` 指定 JDK 安装目录；`SHEARPHOTO_PORTABLE=1` 强制用便携版，`SHEARPHOTO_INSTALL=1` 非交互终端也直接下载，`SHEARPHOTO_NO_DOWNLOAD=1` 禁用下载。端口固定按 `application.yml` 的 `server.port` 启动；修改端口后，前端直连地址要同步修改。

### 1.3 只启动 Java 接口

从 `server/java` 目录启动：

```bash
cd shearphoto_common/server/java

# macOS / Linux
./mvnw spring-boot:run

# Windows
mvnw.cmd spring-boot:run

# 已安装 Maven 3.8+ 时
mvn spring-boot:run
```

临时覆盖端口：

```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments=--server.port=8081
# Windows 把 ./mvnw 换成 mvnw.cmd
```

### 1.4 打成 jar 运行

```bash
cd shearphoto_common/server/java
./mvnw clean package
java -jar target/shearphoto-backend-3.0.3.jar
```

> 用 `java -jar` 启动时，工作目录决定相对路径的解析结果。建议仍在 `server/java` 目录执行，或把 `save-dir` 改成绝对路径。

### 1.5 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 需要清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一需要修改的配置文件：

```text
shearphoto_common/server/java/src/main/resources/application.yml
```

`ShearPhotoProperties.java` 只是配置绑定类和缺省兜底，不是日常配置入口。

### 2.1 参数总表

| 分组 | 配置项 | 默认值 | 作用 |
| --- | --- | --- | --- |
| 服务 | `server.port` | `59527` | 接口监听端口 |
| 请求体 | `spring.servlet.multipart.max-file-size` | `50MB` | 单个 multipart 文件体积上限 |
| 请求体 | `spring.servlet.multipart.max-request-size` | `200MB` | 整个 multipart 请求体积上限 |
| 校验 | `shearphoto.save-dir` | `../../static/file/shearphoto_file` | 截图保存目录 |
| 校验 | `shearphoto.save-url` | `file/shearphoto_file/` | 返回给前端的图片 URL 前缀 |
| 校验 | `shearphoto.proportional` | `"1,0.75"` | 允许的截框比例 |
| 校验 | `shearphoto.proportional-tolerance` | `auto` | 比例容差 |
| 校验 | `shearphoto.image-types` | `"jpg,png,gif"` | 允许的图片类型 |
| 校验 | `shearphoto.up-max-wh` | `"250"` | 宽高上限 |
| 校验 | `shearphoto.up-max-count` | `3` | 单次最多张数 |
| 校验 | `shearphoto.upload-max-size` | `5` | 单张输出图大小上限（MB） |
| 跨域 | `shearphoto.cors` | 空 | 允许的来源域名 |

### 2.2 参数详细教程

#### `save-dir`：保存目录

```yaml
shearphoto:
  save-dir: ../../static/file/shearphoto_file
```

- 相对路径按 **Java 进程工作目录** 解析；从 `server/java` 启动时，`../../` 回到 `shearphoto_common`。
- 可写绝对路径，例如 `save-dir: /var/www/uploads/shearphoto`。
- 目录不存在会自动递归创建，但进程必须有写权限。
- 生产环境建议写绝对路径，避免不同的启动方式导致保存位置变化。

#### `save-url`：图片 URL 前缀

```yaml
shearphoto:
  save-url: file/shearphoto_file/
```

- 这个字符串会原样写入返回值的 `ImgUrl`，前端再用 `relativeUrl` 拼出最终地址。
- 默认 `relativeUrl` 为 `/shearphoto_common/static/` 时，`file/shearphoto_file/a.jpg` 显示为 `/shearphoto_common/static/file/shearphoto_file/a.jpg`。
- 必须与 `save-dir` 对应的可访问地址一致；使用 CDN 时可写成完整 URL。
- 目录部署时加前导 `/`，例如 `/uploads/shearphoto/`；相对部署时保持默认写法。

#### `proportional`：允许比例

```yaml
shearphoto:
  proportional: "1,0.75"
```

- 逗号分隔，每张图只要符合其中一种比例即可。
- 支持 `1`、`0.75`、`3/4` 等写法；`1:1` 可写成 `1`。
- 留空 `proportional: ""` 表示不校验比例。
- 前端 `proportional` 的数组项要与这里一致，例如前端 `[1, 1]`、`[3, 4]` 对应后端 `1,0.75`。

#### `proportional-tolerance`：比例容差

```yaml
shearphoto:
  proportional-tolerance: auto
```

- `auto`（推荐）：按像素取整自动容差，至少 0.5px；宽高 ≥ 50px 时约 1px，大图约 1%。
- `0`：严格比例，例如 100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 截图尺寸受浏览器缩放和设备像素比影响，通常不要设 `0`。

#### `image-types`：允许类型

```yaml
shearphoto:
  image-types: "jpg,png,gif"
```

- 逗号分隔；按上传文件的**真实内容**判断，不看扩展名和浏览器声明的 MIME。
- `jpg` 与 `jpeg` 等价，写其中一个即可。
- 需要 WebP 时写成 `"jpg,png,gif,webp"`。
- Java 版依赖 JDK `ImageIO`：默认支持 JPG / PNG / GIF / BMP / TIFF；**WebP 需要额外安装 ImageIO 解码器**，AVIF / HEIC 不支持。没装解码器时即使写了 `webp` 也会识别失败。

#### `up-max-wh`：宽高上限

数字写法——所有图片统一上限，张数看 `up-max-count`：

```yaml
shearphoto:
  up-max-wh: "250"
  up-max-count: 3
```

数组写法——第 N 项限制第 N 张，数组长度就是最多张数，`up-max-count` 被忽略：

```yaml
shearphoto:
  up-max-wh: "250,100,50"
  up-max-count: 999  # 被忽略，实际最多 3 张
```

- 数字写法和数组写法在 YAML 里都建议加引号，避免逗号被解析成其他类型。
- `0` 表示不限制： `"0"` 不限宽高，数组中的 `0` 表示对应那张不限宽高。
- 宽和高**分别**与上限比较，只要有一边超出就整批失败。

#### `up-max-count`：单次最多张数

```yaml
shearphoto:
  up-max-wh: "250"
  up-max-count: 3
```

- `0` 表示不限制张数。
- 仅当 `up-max-wh` 是数字时生效；`up-max-wh` 为数组时以数组长度为准。
- 前端 `outputSizes` 配了几项就会提交几张，需和这里保持一致。

#### `upload-max-size`：单张大小上限

```yaml
shearphoto:
  upload-max-size: 5
```

- 单位是 MB，限制的是裁剪输出的图片，不是原始选图。
- 单张超限整批拒绝；与 `spring.servlet.multipart.max-file-size` 的区别是：后者是 HTTP 层体积，前者是业务校验。
- 需要上传更大的截图时，两个值都要调大。

#### `cors`：跨域来源

```yaml
shearphoto:
  cors: "https://www.example.com"
```

- 留空时不输出 CORS 响应头。
- 前端与接口不同源时填写具体来源；字符串必须与浏览器 `Origin` 完全一致，不需要带尾斜杠。
- 预检 `OPTIONS` 请求由后端直接返回，业务参数不会进入保存流程。

#### `server.port` 与 multipart 限制

```yaml
server:
  port: 59527

spring:
  servlet:
    multipart:
      max-file-size: 50MB
      max-request-size: 200MB
```

- `server.port` 改了以后，前端 `uploadUrl` 和 Vite 代理目标都要同步改；本项目默认代理目标是 59527。
- `max-file-size` 必须 ≥ `upload-max-size`，否则请求还没进业务逻辑就被 Spring 拒绝。
- `max-request-size` 要能容纳多张图加表单字段；多图场景建议按 `单张上限 × 张数` 留余量。

## 3. 请求与响应

接收 `POST multipart/form-data`，文件字段支持：

- `upImg`
- `upImg[]`
- `upImg1`、`upImg2`…`upImgN`

优先级：有 `upImg` 时只用 `upImg`；否则用 `upImg[]`；两者都没有才按数字后缀排序使用 `upImg1~N`。空槽位会跳过。

成功返回 HTTP 200：

```json
[
  {
    "ImgUrl": "file/shearphoto_file/shearphoto_xxx_1.jpg",
    "ImgName": "shearphoto_xxx_1.jpg",
    "ImgWidth": 200,
    "ImgHeight": 200
  }
]
```

失败也返回 HTTP 200：

```json
{"erro":"第2张图片：与后端绑定的比例不一致"}
```

前端只需判断是否存在 `erro`。完整字段约定见[根参数手册](../../../README.md#api-contract)。

## 4. 注意事项

1. **端口互斥**：Java / PHP / Python / Node.js / Go / C# ASP.NET Core 默认都用 59527，同时只能启动一个。
2. **工作目录**：`save-dir` 的相对路径按进程工作目录解析。`mvn spring-boot:run` / `mvnw spring-boot:run` 从 `server/java` 执行；`java -jar` 时也建议在 `server/java` 执行，否则改用绝对路径。
3. **静态预览**：接口只返回 `ImgUrl`，图片能否显示取决于前端静态资源是否映射到该路径。开发演示由 Vite 映射 `shearphoto_common`，生产环境需自行配置静态目录或 CDN。
4. **整批失败**：校验在写文件之前完成，任意一张不合格不会留下半成品；浏览器 Network 里看到的 `erro` 会直接显示在插件界面。
5. **格式差异**：Java 版没有内置 WebP 解码器，需要 WebP 时请额外安装 ImageIO 插件，或改用 Python / Node.js / PHP / Go / C# 后端。
6. **不要改绑定类**：默认值写在 `application.yml`，不要修改 `ShearPhotoProperties.java` 里的兜底值。
7. **业务扩展**：在上传成功分支中读取已校验的文件信息和业务参数，再输出 JSON；不要在输出前 `System.out.print` 或写其他内容，否则会破坏 JSON 响应。

## 5. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
