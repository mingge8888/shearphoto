# shearphoto ASP.NET WebForms（ASPX）后端

> ## 📌 业务逻辑写在 `shearphotoupload.aspx.cs` 里 class shearphoto 的两个方法
>
> 打开 `shearphotoupload.aspx.cs`，一路滚到类底部的「业 务 逻 辑 区」就是你要改的地方：
> `BeforeSave()` 在落盘前执行，可整批拒绝；`AfterSave()` 在落盘后执行，做后置处理。
> 上面全是校验、存图、HTTP 的机器方法，**新手不用动**。具体约定见下方[业务扩展](#5-业务扩展)。

## 快速启动（先记这条）

在项目根目录执行一条命令（前端 9527 + ASPX 接口 59527，**仅 Windows**）：

```bash
npm run aspx-dev
```

它用 IIS Express 托管 `shearphoto_common/server/aspx`（页面在 `/shearphotoupload.aspx`），并让 Vite 把 `/api/shearphoto` 重写到这个页面，所以前端 `uploadUrl` 不用改。默认 `saveDir` 是 `../../static/file/shearphoto_file`，相对路径以 `.aspx` 所在目录为基准，与其它后端一致；部署到独立站点时也可以改成绝对路径。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会启动 ASPX 后端。要连后端请用上面的 `npm run aspx-dev`，或按下文手动部署。

> 限制：ASPX 是 WebForms，只能在 Windows 上跑（需要 IIS Express + .NET Framework 4.8，macOS / Linux 执行只会提示并退出）。
> 系统装了 IIS Express 就直接用；没装会自动把官方 MSI 解包到 `runtime/aspx/iisexpress`（只解包，不写注册表、不需要管理员），也可用 `IIS_EXPRESS_BIN` 指定。`shearphoto_portable=1` 强制用 `runtime/` 里的解包版，`shearphoto_no_download=1` 禁止自动下载。
> 要部署到自己的 IIS 站点，按本文“部署与运行命令”操作，前端 `uploadUrl` 指向 `/shearphotoupload.aspx`。

经典 ASP.NET WebForms 上传接口，面向已有 `.aspx` 站点部署，目标框架为 **.NET Framework 4.8**，只依赖 `System.Web`，不需要 NuGet 包。

这是独立实现，不会影响同级目录的 ASP.NET Core 10 后端。两者接口行为一致，但代码分开维护。

- 接口：`POST /shearphotoupload.aspx`
- 默认地址：`http://127.0.0.1:59527/shearphotoupload.aspx`（`npm run aspx-dev` 时由 Vite 把 `/api/shearphoto` 重写到这里）
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 1. 文件说明

| 文件 | 作用 |
| --- | --- |
| `shearphotoupload.aspx` | 页面入口与指令声明 |
| `shearphotoupload.aspx.cs` | 一个文件：`class shearphoto`（请求处理、校验、存图）+ 类底部的 `BeforeSave` / `AfterSave`，最底下是页面入口 |
| `web.config` | 业务参数与请求体积限制 |

> `npm run aspx-dev` 会把 IIS Express 进程的临时目录指到 `runtime/aspx/cache`，运行环境文件是 `runtime/aspx/config/aspx.env`（缺失时自动生成，启动时注入）；
> IIS Express 站点配置与用户目录生成在 `runtime/aspx/config/site`（绑定 `127.0.0.1` 与 `localhost`，并放开 OPTIONS 供 CORS 预检），运行日志输出到 `runtime/aspx/cache/logs`；
> `shearphoto_common/server/aspx` 只放页面、代码与 `web.config`，跑起来不会多出缓存文件。

## 2. 部署与运行命令

### 2.1 环境要求

- Windows + IIS（或 IIS Express），应用程序池设为 **.NET CLR v4.0**
- 目标框架：.NET Framework 4.8
- 站点物理目录需要对保存目录有写权限

### 2.2 部署命令示例（Windows PowerShell）

把三个文件复制到站点目录：

```powershell
$site = "C:\inetpub\wwwroot\shearphoto"
New-Item -ItemType Directory -Force -Path $site
Copy-Item .\shearphotoupload.aspx, .\shearphotoupload.aspx.cs, .\web.config -Destination $site
```

> 默认 `saveDir` 是相对路径，以 `.aspx` 所在目录为基准。按上面的命令复制到独立站点根后，`../../static/...` 会指到站点目录之外；请把 `web.config` 里的 `saveDir` 改成站点内的绝对路径（例如 `C:\inetpub\wwwroot\shearphoto\static\file\shearphoto_file`）。

用 IIS Express 临时启动（需已安装 IIS Express）：

```powershell
& "C:\Program Files\IIS Express\iisexpress.exe" /path:C:\inetpub\wwwroot\shearphoto /port:59527
```

正式环境请在 IIS 管理器中创建站点或应用程序，绑定端口后访问：

```text
POST http://<域名或IP>:<端口>/shearphotoupload.aspx
```

可选预编译检查（需安装 .NET Framework 4.8 SDK）：

```powershell
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\aspnet_compiler.exe" -v / -p C:\inetpub\wwwroot\shearphoto C:\inetpub\wwwroot\shearphoto_precompiled
```

### 2.3 Web Site 与 Web Application 的区别

页面第一行当前是 **Web Site 写法**（`CodeFile`：`.aspx.cs` 由 ASP.NET 在首次请求时动态编译，不需要编译、不需要 `bin` 目录）：

```aspx
<%@ Page Language="C#" AutoEventWireup="false" CodeFile="shearphotoupload.aspx.cs" Inherits="shearphoto.Aspx.shearphotoupload" ValidateRequest="false" %>
```

按 2.2 把三个文件复制过去就能直接访问，这也是 IIS Express 演示（`npm run aspx-dev`）用的写法。

如果部署为 **Web Application** 项目（`.cs` 参与项目编译、产物是 `bin` 下的 DLL），要把 `CodeFile` 改成 `CodeBehind`：

```aspx
<%@ Page Language="C#" AutoEventWireup="false" CodeBehind="shearphotoupload.aspx.cs" Inherits="shearphoto.Aspx.shearphotoupload" ValidateRequest="false" %>
```

反过来用会上报 `Could not load type 'shearphoto.Aspx.shearphotoupload'`（`CodeBehind` 找不到 `bin` 里的类型）或 `Cannot find type`（`CodeFile` 缺 `.aspx.cs`）。

> `CodeFile` 走的是 .NET Framework 自带的 C# 5 编译器，所以 `.aspx.cs` 里不能出现 C# 6 及以上语法（异常过滤器 `catch … when`、字符串插值 `$""`、`?.`、`nameof` 等）。当前代码已按 C# 5 写，改动时别引入。

改完必须和 `.aspx.cs` 一起复制到站点目录。

### 2.4 前端地址

前端需要把 `uploadUrl` 指向这个地址：

```js
var demoUploadUrl = "/shearphotoupload.aspx";
```

如果想保持 `/api/shearphoto` 不变，需要在站点根的 `web.config` 里配置 URL Rewrite（需要安装 URL Rewrite 模块）：

```xml
<system.webServer>
  <rewrite>
    <rules>
      <rule name="shearphoto API" stopProcessing="true">
        <match url="^api/shearphoto$" />
        <action type="Rewrite" url="shearphotoupload.aspx" />
      </rule>
    </rules>
  </rewrite>
</system.webServer>
```

本文档只说明配置方法，没有修改仓库的 `index.html` 或站点根配置。

## 3. 配置入口

唯一业务配置文件：

```text
shearphoto_common/server/aspx/web.config
```

直接在 `<appSettings>` 里改 `<add key="..." value="..." />` 即可，改完重启应用程序池或回收站点。

### 3.1 参数总表

| appSettings key | 默认值 | 作用 |
| --- | --- | --- |
| `shearphoto.saveDir` | `../../static/file/shearphoto_file` | 截图保存目录（原样使用，不拼接；相对路径以 `.aspx` 所在目录为基准） |
| `shearphoto.saveUrl` | `/static/file/shearphoto_file/` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| `shearphoto.proportional` | 空（不校验比例） | 允许的图片比例（每张图符合任意一项即可） |
| `shearphoto.proportionalTolerance` | `auto` | 图片比例校验容差（`auto` 或固定像素） |
| `shearphoto.imageTypes` | `jpg,png,gif` | 允许接收的图片类型（按真实内容识别） |
| `shearphoto.upMaxWH` | `250` | 上传图片的宽高上限（数字为统一限制，逗号分隔为按张限制） |
| `shearphoto.upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| `shearphoto.uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| `shearphoto.cors` | 空 | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |

### 3.2 参数详细教程

#### `shearphoto.saveDir`：保存目录

```xml
<add key="shearphoto.saveDir" value="../../static/file/shearphoto_file" />
```

- 必填，程序原样使用，不做拼接；相对路径以 `.aspx` 所在目录（仓库演示为 `server/aspx`）为基准，`../../static/file/shearphoto_file` 实际指向 `shearphoto_common/static/file/shearphoto_file`，与其它后端一致。
- 需要固定位置就写绝对路径，例如 `<add key="shearphoto.saveDir" value="D:\wwwroot\shearphoto\static\file\shearphoto_file" />`。
- 目录不存在时会自动递归创建，但要确认应用程序池身份对该目录有写权限。

#### `shearphoto.saveUrl`：图片 URL 前缀

```xml
<add key="shearphoto.saveUrl" value="/static/file/shearphoto_file/" />
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；原样写入返回值的 `ImgUrl`，前端直接使用，这里必须返回可直接访问的完整地址。
- 必须与 `saveDir` 对应，默认返回 `/static/file/shearphoto_file/a.jpg`；ASPX 部署到站点根时按实际访问路径改 `saveUrl`。
- 可用根路径 `/uploads/shearphoto/`，也可用 CDN 完整地址。

#### `shearphoto.proportional`：允许的图片比例

```xml
<add key="shearphoto.proportional" value="1,0.75" />
```

- 逗号分隔，每张图符合其中任意一项即可；默认留空表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`3/4` 等写法（小数或 `/` 分数均可，不支持 `a:b` 冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `shearphoto.proportionalTolerance`：图片比例容差

```xml
<add key="shearphoto.proportionalTolerance" value="auto" />
```

- `auto`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `shearphoto.imageTypes`：允许类型

```xml
<add key="shearphoto.imageTypes" value="jpg,png,gif" />
```

- 逗号分隔，可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`）；按上传文件的**真实内容**识别，不看扩展名和 MIME 声明。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时改成 `jpg,png,gif,webp`。

#### `shearphoto.upMaxWH` 与 `shearphoto.upMaxCount`：张数与宽高

数字写法——所有图片统一上限，例如 `250`；`0` 表示不限制，最多张数看 `upMaxCount`：

```xml
<add key="shearphoto.upMaxWH" value="250" />
<add key="shearphoto.upMaxCount" value="3" />
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```xml
<add key="shearphoto.upMaxWH" value="250,100,50,40" />
<add key="shearphoto.upMaxCount" value="999" />
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。
- `upMaxCount` 写 `0` 表示不限制张数，但仅当 `upMaxWH` 为数字时生效；前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `shearphoto.uploadMaxSize`：单张大小上限

```xml
<add key="shearphoto.uploadMaxSize" value="5" />
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 调大这个值时，必须同步调大下面两个 IIS 请求限制。

#### `shearphoto.cors`：跨域来源

```xml
<add key="shearphoto.cors" value="https://www.example.com" />
```

- 留空不输出 CORS 头（同源部署）。
- 填 `*` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠；`OPTIONS` 预检请求由后端直接返回，不会进入保存流程。

#### IIS 请求体积限制

```xml
<system.web>
  <httpRuntime targetFramework="4.8" maxRequestLength="51200" executionTimeout="120" />
</system.web>
<system.webServer>
  <security>
    <requestFiltering>
      <requestLimits maxAllowedContentLength="52428800" />
    </requestFiltering>
  </security>
</system.webServer>
```

| 配置项 | 当前值 | 单位 | 说明 |
| --- | --- | --- | --- |
| `maxRequestLength` | `51200` | KB | ASP.NET 层请求体积，约 50 MB |
| `maxAllowedContentLength` | `52428800` | 字节 | IIS 层请求体积，50 MB |
| `executionTimeout` | `120` | 秒 | 请求执行超时时间 |

- 两个体积限制要一起调整；只改一个仍会被另一层拦截。
- 多图上传时按 `单张上限 × 张数` 留余量，并相应提高 `executionTimeout`。
- `web.config` 放在站点根时会影响整个应用；放在虚拟目录时只影响该目录。

## 4. 请求与响应

接收 `POST multipart/form-data`，文件字段支持：

- `upImg`
- `upImg[]`
- `upImg1`、`upImg2`…`upImgN`

优先级：`upImg` 真的带文件时只用 `upImg`；否则用 `upImg[]`；两者都没有才按数字后缀排序使用 `upImg1~N`。空槽位（没选文件、`filename` 为空）会跳过，但序号照占；带文件名但 0 字节的文件会保留，并在校验时报 `第N张图片：文件大小为 0，请重新选择图片`；同一编号字段重复提交时只保留最后一张。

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

## 5. 业务扩展

业务代码只写 `shearphotoupload.aspx.cs` 里 `class shearphoto` 底部的两个方法，机器方法一律不动。两个钩子都有默认空实现，不写也能跑：

```csharp
// 业务①：落盘之前调用，此时磁盘上还没有本次的任何文件
public bool BeforeSave(NameValueCollection fields, List<BusinessImage> files)
{
    // fields: Request.Form，userid、token 这些表单字段
    // files:  [{ Index: 0, Size: 12823, Ext: "jpg", Width: 250, Height: 250 }]
    return true;   // false → 整批拒绝，前端收到「业务校验未通过」
                   // throw new shearphotoexception("请先登录") → 整批拒绝，前端看到你的文案
}

// 业务②：全部落盘成功之后调用；抛异常只写 Trace，不影响本次响应
public void AfterSave(NameValueCollection fields, List<SavedImage> result)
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

两种拒绝都发生在写盘之前，磁盘上不会留下文件。`AfterSave` 抛异常时只写 `[aspx] AfterSave 失败，图片已保存：…`，本次仍返回成功。

前端的业务参数（`extraParams` / `SendServer(postData)`）会进入 `fields`（即 `Request.Form`）。

## 6. 注意事项

1. **已在 Windows 实机验证**：`.aspx.cs` 按 C# 5 编写，已在 Windows 环境用 `CodeFile` 动态编译调试通过；部署到自己的 IIS 时，按本文确认应用程序池、`saveDir` 权限和请求体积限制。macOS / Linux 不能运行 ASPX 后端。
2. **与 ASP.NET Core 版独立**：`server/aspx/` 使用 `System.Web`，和 `server/csharp/` 的 .NET 10 项目是两个平级目录，互不包含对方的 `.cs` 文件。
3. **端口由 IIS 决定**：ASPX 没有固定端口；访问地址取决于站点绑定。PHP / Java / Python / Node.js / Go / ASP.NET Core 默认共用 59527，和它不直接冲突，但要避免 IIS 绑定端口撞车。
4. **CodeBehind / CodeFile**：Web Application 用 `CodeBehind`，Web Site 用 `CodeFile`，选错会报“未能加载类型”。
5. **权限**：应用程序池身份需要对物理保存目录有写权限，通常需要给 `IIS_IUSRS` 或应用池专用用户授权。
6. **预览路径**：`saveUrl` 必须是能访问到 `saveDir` 的完整地址；部署到站点根时尤其要检查。
7. **整批失败**：校验在写盘前完成，任意一张不合格都不会留下部分文件。
8. **业务扩展**：写在 `shearphotoupload.aspx.cs` 里 `class shearphoto` 最底部的 `BeforeSave` / `AfterSave`，上面全是机器方法；具体约定见[业务扩展](#5-业务扩展)。
9. **入口方法**：页面指令是 `AutoEventWireup="false"`，`Page_Load` 不会自动触发，所以入口写成 `protected override void OnLoad(EventArgs e)`，里面只有 `new shearphoto(HttpContext.Current)` 和 `Handle()`。

## 7. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
- [ASP.NET Core 10 后端](../csharp/README.md)
