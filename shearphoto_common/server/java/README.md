# shearphoto Java 后端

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

- JDK 17+：优先用仓库根目录 `runtime/` 里的便携版 JDK 25 LTS（`win32-arm64` 因上游暂无 25 构建仍为 JDK 21），其次是系统 JDK；都没有时 `npm run java-dev` 会自动下载便携版到 `runtime/`（约 115–135 MB，需要联网）
- Maven 可选：工程自带 Maven Wrapper（`mvnw` / `mvnw.cmd`，固定 Maven 3.9.9）
- 首次运行需要联网下载 Spring Boot 依赖；`npm run java-dev` / `npm run java` 会把 Maven 本地仓库放在 `runtime/java/cache/m2/repository`，手动执行 `./mvnw` 时使用 Maven 默认本地仓库（通常是 `~/.m2`），之后可离线运行

### 1.2 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run java-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，准备 JDK（见 1.1），再启动前端 Vite（9527）和 Java 接口（59527）；退出时按 `Ctrl+C` 一起结束。macOS / Linux 按 `MVN_BIN` → `MAVEN_HOME` → 常见安装目录 → `PATH` 查找 Maven，都没有时使用工程自带 `mvnw`；Windows 没有 Maven 时会自动下载便携版到 `runtime/java/`。

可用 `JAVA_HOME` 指定 JDK 安装目录；`shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载。端口来自 `shearphoto.config.yml` 的 `server.port`（默认 59527）；改端口时还要同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port`（Vite 代理与启动脚本都读它）。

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
./mvnw clean package                 # Windows 换成 mvnw.cmd clean package
java -jar ../../../runtime/java/cache/target/shearphoto.jar
```

> 构建产物目录和 jar 名由 `pom.xml` 固定为 `runtime/java/cache/target/shearphoto.jar`（不会在 `server/java/target` 生成）。用 `java -jar` 启动时，工作目录决定 `save-dir` 相对路径的解析结果，建议仍在 `server/java` 目录执行，或把 `save-dir` 改成绝对路径。

### 1.5 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 需要清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一需要修改的配置文件：

```text
shearphoto_common/server/java/src/main/resources/shearphoto.config.yml
```

配置由 `shearphoto.java` 里的 `loadConfig()` 在启动时一次解析并缓存；代码不设兜底默认值，缺项或非法值会直接启动失败。

### 2.1 参数总表

| 分组 | 配置项 | 默认值 | 作用 |
| --- | --- | --- | --- |
| 服务 | `server.port` | `59527` | 接口监听端口 |
| 请求体 | `spring.servlet.multipart.max-file-size` | `50MB` | 单个 multipart 文件体积上限 |
| 请求体 | `spring.servlet.multipart.max-request-size` | `200MB` | 整个 multipart 请求体积上限 |
| 校验 | `shearphoto.save-dir` | `../../static/file/shearphoto_file` | 截图保存目录（原样使用，不拼接） |
| 校验 | `shearphoto.save-url` | `/static/file/shearphoto_file/` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| 校验 | `shearphoto.proportional` | `""` | 允许的图片比例（每张图符合任意一项即可） |
| 校验 | `shearphoto.proportional-tolerance` | `auto` | 图片比例校验容差（`auto` 或固定像素） |
| 校验 | `shearphoto.image-types` | `"jpg,png,gif"` | 允许接收的图片类型（按真实内容识别） |
| 校验 | `shearphoto.up-max-wh` | `"250"` | 上传图片的宽高上限（数字为统一限制，逗号分隔为按张限制） |
| 校验 | `shearphoto.up-max-count` | `3` | 单次最多可上传的图片数量（仅 `up-max-wh` 为数字时生效） |
| 校验 | `shearphoto.upload-max-size` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| 跨域 | `shearphoto.cors` | 空 | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |

### 2.2 参数详细教程

#### `save-dir`：保存目录

```yaml
shearphoto:
  save-dir: ../../static/file/shearphoto_file
```

- 必填，程序原样使用，不做拼接；相对路径按 **Java 进程工作目录** 解析，从 `server/java` 启动时，`../../` 回到 `shearphoto_common`，默认落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `save-dir: /var/www/uploads/shearphoto`，避免不同的启动方式导致保存位置变化。
- 目录不存在时会自动递归创建，但进程必须有写权限。

#### `save-url`：图片 URL 前缀

```yaml
shearphoto:
  save-url: /static/file/shearphoto_file/
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；后端不会在 `save-url` 前面加项目目录，URL 目录层级完全由这里决定。
- 必须与 `save-dir` 对应、可直接访问；返回的 `ImgUrl = save-url + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 目录部署时加前导 `/`，例如 `/uploads/shearphoto/`；换成 CDN 时直接写完整 URL。

#### `proportional`：允许的图片比例

```yaml
shearphoto:
  proportional: "1,0.75"
```

- 逗号或空白分隔，每张图符合其中任意一项即可；默认 `""` 表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`3/4` 等写法（小数或 `/` 分数均可，不支持冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 的数组项要与这里一致，例如前端 `[1, 1]`、`[3, 4]` 对应后端 `1,0.75`。

#### `proportional-tolerance`：图片比例容差

```yaml
shearphoto:
  proportional-tolerance: auto
```

- `auto`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `image-types`：允许类型

```yaml
shearphoto:
  image-types: "jpg,png,gif"
```

- 逗号分隔，可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`）；按上传文件的**真实内容**判断，不看扩展名和浏览器声明的 MIME。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时写成 `"jpg,png,gif,webp"`。
- Java 版依赖 JDK `ImageIO`：默认支持 JPG / PNG / GIF / BMP / TIFF；**WebP 需要额外安装 ImageIO 解码器**，AVIF / HEIC 不支持。没装解码器时即使写了 `webp` 也会识别失败。

#### `up-max-wh`：宽高上限

数字写法——所有图片统一上限，例如 `"250"`；`"0"` 表示不限制，最多张数看 `up-max-count`：

```yaml
shearphoto:
  up-max-wh: "250"
  up-max-count: 3
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `up-max-count`；某项写 `0` 表示该张不限制宽高：

```yaml
shearphoto:
  up-max-wh: "250,100,50,40"
  up-max-count: 999  # 被忽略，实际最多 4 张
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 数字写法和数组写法在 YAML 里都建议加引号，避免逗号被解析成其他类型。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高**分别**与上限比较，只要有一边超出就整批失败。

#### `up-max-count`：单次最多张数

```yaml
shearphoto:
  up-max-wh: "250"
  up-max-count: 3
```

- `0` 表示不限制张数。
- 仅当 `up-max-wh` 为数字时生效；`up-max-wh` 为数组时由数组长度决定最多张数。
- 前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `upload-max-size`：单张大小上限

```yaml
shearphoto:
  upload-max-size: 5
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 与 `spring.servlet.multipart.max-file-size` 的区别是：后者是 HTTP 层体积，前者是业务校验；需要上传更大的截图时，两个值都要调大。

#### `cors`：跨域来源

```yaml
shearphoto:
  cors: "https://www.example.com"
```

- 留空不输出 CORS 头（同源部署）。
- 填 `"*"` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠；`OPTIONS` 预检请求由后端直接返回，业务参数不会进入保存流程。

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

- `server.port` 改了以后，要同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port`（Vite 代理目标和启动脚本的端口检查都使用它）；只改一处会导致前端请求不到接口。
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
    "ImgUrl": "/static/file/shearphoto_file/shearphoto_xxx_1.jpg",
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
6. **配置只改 `shearphoto.config.yml`**：所有参数只从该文件读取，代码不设兜底默认值；不要修改 `shearphoto.java` 里的校验/保存机器方法。
7. **业务扩展**：写在 `shearphoto.java` 里 `class shearphoto` 底部的 `beforeSave` / `afterSave` 两个方法，详见下方“业务扩展”。不要在业务里直接向 `HttpServletResponse` 写内容，否则会破坏 JSON 响应。

## 5. 业务扩展

业务代码只写 `shearphoto.java` 里 `class shearphoto` 底部的两个方法，机器方法一律不动。两个钩子都有默认空实现，不写也能跑：

```java
// 业务①：落盘之前调用，此时磁盘上还没有本次的任何文件
public boolean beforeSave(Map<String, String> fields, List<BusinessImage> files) {
    // fields: {"userid": "42", "token": "…"}
    // files:  [{ index: 0, size: 12823, ext: "jpg", width: 250, height: 250 }]
    return true;   // false → 整批拒绝，前端收到「业务校验未通过」
                   // throw new shearphotoexception("请先登录") → 整批拒绝，前端看到你的文案
}

// 业务②：全部落盘成功之后调用；抛异常只记日志，不影响本次响应
public void afterSave(Map<String, String> fields, List<SavedImage> result) {
    // result: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }]
}
```

`beforeSave` 的返回值：

| 返回 / 行为 | 结果 |
| --- | --- |
| `true` | 继续保存（默认行为） |
| `false` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `throw new shearphotoexception("文案")` | 整批拒绝，前端收到 `{"erro":"文案"}` |

两种拒绝都发生在写盘之前，磁盘上不会留下文件。`afterSave` 抛异常时只打印 `[java] afterSave 失败，图片已保存：…`，本次仍返回成功。

前端的业务参数（`extraParams` / `SendServer(postData)`）会进入 `fields`，同名取最后一个，与 PHP 的 `$_POST` 一致；`BusinessImage` 的取值方法是 `index()`、`size()`、`ext()`、`width()`、`height()`，`SavedImage` 的 JSON 字段是 `ImgUrl` / `ImgName` / `ImgWidth` / `ImgHeight`。

## 6. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
