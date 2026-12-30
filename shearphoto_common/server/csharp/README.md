# shearphoto C# 后端（ASP.NET Core 10）

## 快速启动（先记这条）

在项目根目录执行一条命令即可（前端 9527 + C# 接口 59527）：

```bash
npm run c#-dev
```

运行时会自动准备：优先用仓库根目录 `runtime/` 里的便携版 .NET SDK，其次是系统 SDK；都没有时会自动下载便携版到 `runtime/`（约 200 MB，需要联网），装好并启动。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会准备运行时、也不会启动 C# 接口；要连后端请用 `npm run c#-dev`。

独立的截图上传校验与保存接口，基于 **ASP.NET Core 10 Minimal API**，只依赖 Web SDK，不需要额外 NuGet 包。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留
- 与平级目录 `server/aspx/` 下的 WebForms 版是独立实现，代码不共用

## 1. 运行命令

### 1.1 环境要求

- .NET 10 SDK：优先用仓库根目录 `runtime/` 里已装的便携版（10.0.405），其次按 `DOTNET_BIN` → 常见安装目录 → `PATH` 找系统 SDK；都没有时 `npm run c#-dev` 会自动下载便携版到 `runtime/`（约 230–290 MB，需要联网）
- `shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载
- Windows / macOS / Linux 均可运行

### 1.2 只启动 C# 接口

```bash
cd shearphoto_common/server/csharp
dotnet run
dotnet run -- 8081   # 用命令行参数覆盖 appsettings.json 的 port
```

首次运行会还原 Web SDK 依赖；后续可离线运行。默认监听 `http://127.0.0.1:59527`。

### 1.3 前端 + 后端一起跑

在项目根目录执行：

```bash
npm run c#-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，准备 .NET 运行时（见 1.1），再启动前端 Vite（9527）和 C# 接口（59527）；退出时按 `Ctrl+C` 一起结束。

.NET 没有 ini 配置文件：SDK 的环境变量写在 `runtime/csharp/config/csharp.env`（缺失时自动生成，默认关闭遥测和首次运行提示），启动时自动注入。`npm run c#-dev` 会把构建产物、NuGet 包缓存与临时文件统一收在 `runtime/csharp/cache`；手动 `dotnet run` 时构建产物默认输出到系统临时目录（项目通过 `Directory.Build.props` 开启 `UseArtifactsOutput`，避免在源码目录生成 `bin/`、`obj/`）。

Vite 已把 `/api/shearphoto` 代理到 `127.0.0.1:59527`，不需要改前端配置。

### 1.4 构建与发布

```bash
cd shearphoto_common/server/csharp
dotnet build
dotnet publish -c Release -o ./publish
cd publish && dotnet shearphoto.Api.dll
```

`dotnet build` 默认输出到系统临时目录（`npm run c#-dev` 时在 `runtime/csharp/cache`），不会在源码目录生成 `bin/`、`obj/`；上面的 `./publish` 是手动指定的发布输出目录，用完可删除，不要提交。

### 1.5 停止服务

- 前台运行：按 `Ctrl+C`
- 前端服务：按 `Ctrl+C`，或在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一配置文件：

```text
shearphoto_common/server/csharp/appsettings.json
```

也可以用环境变量指定另一份 JSON：

```bash
shearphoto_config=/path/to/custom.json dotnet run
```

相对 `saveDir` 按进程工作目录解析（`npm run c#-dev` 从 `server/csharp` 启动）；默认 `../../static/file/shearphoto_file` 落到 `shearphoto_common/static/file/shearphoto_file`。主程序原样使用，不做拼接。

所有配置项都必须写在 `appsettings.json` 里，缺哪项接口会直接报错，代码不兜底默认值。

### 2.1 参数总表

| 分组 | 配置项 | 默认值 | 作用 |
| --- | --- | --- | --- |
| 服务 | `host` | `"127.0.0.1"` | 接口监听地址 |
| 服务 | `port` | `59527` | 接口监听端口 |
| 服务 | `postMaxSize` | `50` | 单次请求总体积上限（MB，0 表示不限制） |
| 校验 | `shearphoto.saveDir` | `"../../static/file/shearphoto_file"` | 截图保存目录（原样使用，不拼接） |
| 校验 | `shearphoto.saveUrl` | `"/static/file/shearphoto_file/"` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| 校验 | `shearphoto.proportional` | `""` | 允许的图片比例（每张图符合任意一项即可） |
| 校验 | `shearphoto.proportionalTolerance` | `"auto"` | 图片比例校验容差（`auto` 或固定像素） |
| 校验 | `shearphoto.imageTypes` | `["jpg", "png", "gif"]` | 允许接收的图片类型（按真实内容识别） |
| 校验 | `shearphoto.upMaxWH` | `250` | 上传图片的宽高上限（数字为统一限制，数组按张限制） |
| 校验 | `shearphoto.upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| 校验 | `shearphoto.uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| 校验 | `shearphoto.cors` | `""` | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |

### 2.2 参数详细教程

#### `host` 与 `port`：监听地址

```json
{
  "host": "127.0.0.1",
  "port": 59527
}
```

- `127.0.0.1` 只允许本机访问；手机或局域网设备访问时改成 `0.0.0.0`。
- `port` 可用 `dotnet run -- 8081` 临时覆盖（仅影响手动直连，`npm run c#-dev` 仍按配置文件端口启动）；命令行参数优先级高于配置文件。
- 端口必须在 1–65535 之间；要让前端一键启动也走新端口，需同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port` 与 `appsettings.json` 的 `port`。

#### `postMaxSize`：请求体积上限

```json
"postMaxSize": 50
```

- 单位是 MB，限制整个 `multipart/form-data` 请求，对应 Kestrel 的 `MaxRequestBodySize` 和 multipart 的 `MultipartBodyLengthLimit`。
- `0` 表示不限制。
- 多图上传时要按 `单张上限 × 张数` 留余量。

#### `shearphoto.saveDir`：保存目录

```json
"saveDir": "../../static/file/shearphoto_file"
```

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录（`server/csharp`）解析；默认落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `"/var/www/uploads/shearphoto"` 或 `C:\\uploads\\shearphoto`。
- 目录不存在时会自动递归创建，但进程必须有写权限。

#### `shearphoto.saveUrl`：图片 URL 前缀

```json
"saveUrl": "/static/file/shearphoto_file/"
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；后端不会在 `saveUrl` 前面加项目目录，URL 目录层级完全由这里决定，换目录/URL 层级只改这里，不用改 C# 代码。
- 必须与 `saveDir` 对应、可直接访问；返回的 `ImgUrl = saveUrl + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 可用根路径 `"/uploads/shearphoto/"`，也可用 CDN 完整地址。

#### `shearphoto.proportional`：允许的图片比例

```json
"proportional": [1, 0.75]
```

- 数组中的每一项都是一种允许的图片比例，每张图符合其中任意一项即可；默认 `""`（空字符串）表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`"3/4"` 等写法（小数或 `/` 分数均可，不支持冒号写法）；也可以写成逗号分隔的字符串 `"1,0.75"`。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `shearphoto.proportionalTolerance`：图片比例容差

```json
"proportionalTolerance": "auto"
```

- `"auto"`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `"0"` 或 `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `shearphoto.imageTypes`：允许类型

```json
"imageTypes": ["jpg", "png", "gif"]
```

- 可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`），也可以写成逗号分隔的字符串 `"jpg,png,gif"`；按上传文件的**真实内容**识别，不看扩展名和 MIME 声明。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时改成 `["jpg", "png", "gif", "webp"]`。

#### `shearphoto.upMaxWH` 与 `upMaxCount`：张数与宽高

数字写法——所有图片统一上限，例如 `250`；`0` 表示不限制，最多张数看 `upMaxCount`：

```json
"upMaxWH": 250,
"upMaxCount": 3
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```json
"upMaxWH": [250, 100, 50, 40],
"upMaxCount": 999
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。
- `upMaxCount` 写 `0` 表示不限制张数，但仅当 `upMaxWH` 为数字时生效；前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `shearphoto.uploadMaxSize`：单张大小上限

```json
"uploadMaxSize": 5
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 与 `postMaxSize` 是两道关卡：后者管整个请求，前者管单张业务校验。

#### `shearphoto.cors`：跨域来源

```json
"cors": "https://www.example.com"
```

- 留空不输出 CORS 头（同源部署）。
- 填 `"*"` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠；`OPTIONS` 预检请求由后端直接返回，不会进入保存流程。

## 3. 请求与响应

接收 `POST multipart/form-data`，文件字段支持：

- `upImg`
- `upImg[]`
- `upImg1`、`upImg2`…`upImgN`

`upImg` 与 `upImg[]` 一起按提交顺序收集（前端只会用其中一种）；两者都没有时才按数字后缀排序使用 `upImg1~N`。空槽位（没选文件、`filename` 为空）会跳过，但序号照占；带文件名但 0 字节的文件会保留，并在校验时报 `第N张图片：文件大小为 0，请重新选择图片`；同一编号字段重复提交时只保留最后一张。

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

## 4. 业务扩展

业务代码只写 `shearphoto.cs` 里 `class shearphoto` 底部的两个方法，机器方法一律不动。两个钩子都有默认空实现，不写也能跑：

```csharp
// 业务①：落盘之前调用，此时磁盘上还没有本次的任何文件
public bool BeforeSave(Dictionary<string, string> fields, List<BusinessImage> files)
{
    // fields: {"userid": "42", "token": "…"}
    // files:  [{ Index: 0, Size: 12823, Ext: "jpg", Width: 250, Height: 250 }]
    return true;   // false → 整批拒绝，前端收到「业务校验未通过」
                   // throw new shearphotoexception("请先登录") → 整批拒绝，前端看到你的文案
}

// 业务②：全部落盘成功之后调用；抛异常只记日志，不影响本次响应
public void AfterSave(Dictionary<string, string> fields, List<SavedImage> result)
{
    // result: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }]
}
```

`BeforeSave` 的返回值：

| 返回 | 结果 |
| --- | --- |
| `true` | 继续保存（默认行为） |
| `false` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `throw new shearphotoexception("文案")` | 整批拒绝，前端收到 `{"erro":"文案"}` |

两种拒绝都发生在写盘之前，磁盘上不会留下文件。`AfterSave` 抛异常时只打印 `[csharp] AfterSave 失败，图片已保存：…`，本次仍返回成功。

前端的业务参数（`extraParams` / `SendServer(postData)`）会以字符串形式进入 `fields`，同名取最后一个，与 PHP 的 `$_POST` 一致。

## 5. 注意事项

1. **端口互斥**：ASP.NET Core 版默认 59527，和 PHP / Java / Python / Node.js / Go 冲突，同时只能启动一个；ASPX 版端口由 IIS 决定。
2. **脚本名带 `#`**：`npm run c#-dev` 手敲没问题；写进脚本、CI 或 Makefile 时记得加引号（如 `npm run "c#-dev"`），避免 `#` 被当成注释。
3. **生成目录**：项目通过 `Directory.Build.props` 开启 `UseArtifactsOutput`，源码目录不会生成 `bin/`、`obj/`；`npm run c#-dev` 的产物在 `runtime/csharp/cache`（手动 `dotnet run` 在系统临时目录），手动 `dotnet publish -o ./publish` 的输出目录也不要提交。
4. **路径基准**：`saveDir` 原样使用、不做拼接，相对路径按进程工作目录（默认 `server/csharp`）解析；`saveUrl` 原样使用、不补斜杠，要与之匹配。
5. **预览依赖静态映射**：接口只返回 `ImgUrl`；开发演示由 Vite 映射 `shearphoto_common`，生产环境需自行配置静态目录或 CDN。
6. **整批失败**：校验在写盘前完成，任意一张不合格都不会留下部分文件。
7. **不要改 ASPX 版来实现这里的功能**：`server/aspx/` 是 WebForms 独立实现，用的是 `System.Web`，不能混进 .NET 10 项目。
8. **业务扩展位置**：写在 `shearphoto.cs` 里 `class shearphoto` 最底部的 `BeforeSave` / `AfterSave`，上面全是机器方法，新手不用动；具体约定见[业务扩展](#4-业务扩展)。

## 6. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
- [ASPX WebForms 后端](../aspx/README.md)
