# shearphoto Go 后端

> ## 📌 业务逻辑写在 `shearphoto.go` 最底部、`shearphoto` 的两个方法
>
> 打开 `shearphoto.go`，一路滚到「业 务 逻 辑 区」就是你要改的地方：
> `beforeSave()` 在落盘前执行，可整批拒绝；`afterSave()` 在落盘后执行，做后置处理。
> 上面全是校验、存图、HTTP 的机器方法，**新手不用动**。具体约定见下方[业务扩展](#4-业务扩展)。

## 快速启动（先记这条）

在项目根目录执行：

```bash
npm run go-dev
```

它会同时启动前端（9527）和 Go 接口（59527）。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会安装 Go、不会启动或配置 Go 后端。要连后端请用上面的 `npm run go-dev`，或按下文手动启动接口。

独立的截图上传校验与保存接口，只依赖 **Go 标准库**，不需要 `go mod tidy`。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 文件分工

| 文件 | 职责 |
| --- | --- |
| `shearphoto.go` | 一个文件：`type shearphoto` + 它的全部方法（校验、存图、HTTP）+ 底部的 `beforeSave` / `afterSave`，最后两行是入口 |
| `shearphoto.config.go` | 只负责读配置、解析参数（只放参数，不放业务） |
| `shearphoto.config.json` | 全部配置项的值 |

`shearphoto.go` 从上到下就三块：几个数据结构 → `shearphoto` 的构造函数和方法 → 最底下两行入口：

```go
func main() {
	shearphoto := newshearphoto()
	shearphoto.Handle()
}
```

下面没有任何代码，全部逻辑都在 `shearphoto` 的方法里。Go 没有 class 关键字，`func (s *shearphoto) ...` 就是"类的方法"，所有方法都挂在这一个类型上。

## 1. 运行命令

### 1.1 环境要求

- Go 1.20+（`go.mod` 声明的版本）
- 只依赖标准库，不需要执行 `go mod tidy`
- `runtime/` 里没有便携版、系统也没装 Go 时，`npm run go-dev` 会自动下载便携版到仓库根目录的 `runtime/`（约 70 MB，需要联网）

### 1.2 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run go-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，准备 Go 工具链（见 1.1），再启动前端 Vite（9527）和 Go 接口（59527），并在 `server/go` 目录执行 `go run .`；退出时按 `Ctrl+C` 一起结束。Go 工具链优先用 `runtime/` 里已装的便携版，其次按 `GO_BIN` → 常见安装目录 → `PATH` 找系统 Go；都没有时会自动下载便携版到 `runtime/`。`shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载。

Go 的环境设置写在 `runtime/go/config/go.env`（与 `go env -w` 相同的 `KEY=VALUE` 格式，缺失时自动生成），启动时注入为环境变量，不会覆盖你已有的 `go env -w` 全局设置；默认只使用本机 Go 工具链、不自动下载其它版本。

### 1.3 只启动 Go 接口

```bash
cd shearphoto_common/server/go
go run .
go run . 8081   # 用命令行参数覆盖 shearphoto.config.json 里的 port
```

`shearphoto.config.json` 按当前工作目录解析，所以请从 `server/go` 启动。

打包后运行：

```bash
cd shearphoto_common/server/go
go build -o shearphoto .
./shearphoto
./shearphoto 8081
```

生成的二进制文件不要提交到仓库。

### 1.4 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一配置文件：

```text
shearphoto_common/server/go/shearphoto.config.json
```

也可以用环境变量指定另一份配置：

```bash
shearphoto_config=/path/to/custom.json go run .
```

相对 `saveDir` 按 **进程工作目录** 解析（`npm run go-dev` 从 `server/go` 启动）；因此 `../../static/file/shearphoto_file` 实际落到 `shearphoto_common/static/file/shearphoto_file`。主程序原样使用，不做拼接。

### 2.1 参数总表

所有参数只从 `shearphoto.config.json` 读取，代码直接读配置值，没有兜底默认值。

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `host` | `"127.0.0.1"` | 接口监听地址 |
| `port` | `59527` | 接口监听端口 |
| `postMaxSize` | `50` | 单次请求总体积上限（MB，0 表示不限制） |
| `saveDir` | `"../../static/file/shearphoto_file"` | 截图保存目录（原样使用，不拼接） |
| `saveUrl` | `"/static/file/shearphoto_file/"` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| `proportional` | `""` | 允许的图片比例（每张图符合任意一项即可） |
| `proportionalTolerance` | `"auto"` | 图片比例校验容差（`auto` 或固定像素） |
| `imageTypes` | `"jpg,png,gif"` | 允许接收的图片类型（按真实内容识别） |
| `upMaxWH` | `"250"` | 上传图片的宽高上限（数字为统一限制，逗号分隔为按张限制） |
| `upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| `uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| `cors` | `""` | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |

### 2.2 参数详细教程

#### `host` 与 `port`：监听地址

```json
{
  "host": "127.0.0.1",
  "port": 59527
}
```

- `127.0.0.1` 只允许本机访问；手机或局域网设备访问时改成 `0.0.0.0`。
- `port` 可用 `go run . 8081` 临时覆盖（仅影响手动直连），命令行参数优先级高于配置文件。
- 要让前端一键启动也走新端口，需同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port` 与 `shearphoto.config.json` 的 `port`；默认代理目标是 `127.0.0.1:59527`。

#### `postMaxSize`：请求体积上限

```json
"postMaxSize": 50
```

- 单位是 MB，限制整个 `multipart/form-data` 请求。
- `0` 表示不限制。
- 多图上传时要按 `单张上限 × 张数` 留余量，否则请求会在业务校验前被拒绝。

#### `saveDir`：保存目录

```json
"saveDir": "../../static/file/shearphoto_file"
```

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录 `server/go` 解析，默认落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `"/var/www/uploads/shearphoto"`。
- 目录不存在时会自动递归创建，但进程必须有写权限。

#### `saveUrl`：图片 URL 前缀

```json
"saveUrl": "/static/file/shearphoto_file/"
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；后端不会在 `saveUrl` 前面加项目目录，URL 目录层级完全由这一行决定，换目录/URL 层级只改这里，不用改主程序。
- 必须与 `saveDir` 对应、可直接访问；返回的 `ImgUrl = saveUrl + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 可用根路径 `"/uploads/shearphoto/"`，也可用 CDN 完整地址。

#### `proportional`：允许的图片比例

```json
"proportional": "1,0.75"
```

- 逗号分隔，每张图符合其中任意一项即可；默认 `""` 表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`3/4` 等写法（小数或 `/` 分数均可，不支持冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `proportionalTolerance`：图片比例容差

```json
"proportionalTolerance": "auto"
```

- `"auto"`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `"0"` 或 `0`：严格比例，100×99 也会被拒绝。
- 数字或数字字符串：固定像素容差，例如 `1`、`"2"`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `imageTypes`：允许类型

```json
"imageTypes": "jpg,png,gif"
```

- 逗号分隔，可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`）；按上传文件的**真实内容**识别，不看扩展名和 MIME 声明。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时改成 `"jpg,png,gif,webp"`。

#### `upMaxWH` 与 `upMaxCount`：张数与宽高

数字写法——所有图片统一上限，例如 `"250"`；`"0"` 表示不限制，最多张数看 `upMaxCount`：

```json
"upMaxWH": "250",
"upMaxCount": 3
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```json
"upMaxWH": "250,100,50,40",
"upMaxCount": 999
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 这里的 JSON 值推荐写成字符串，逗号分隔即可；`"0"` 或 `0` 表示不限制。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。
- `upMaxCount` 写 `0` 表示不限制张数，但仅当 `upMaxWH` 为数字时生效；前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `uploadMaxSize`：单张大小上限

```json
"uploadMaxSize": 5
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 与 `postMaxSize` 是两道关卡：后者管整个请求，前者管单张业务校验。

#### `cors`：跨域来源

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

优先级：有 `upImg` 时只用 `upImg`；否则用 `upImg[]`；两者都没有才按数字后缀排序使用 `upImg1~N`。空槽位（没选文件、`filename` 为空）会被 Go 标准库当成普通字段丢弃，不参与校验：`upImg` / `upImg[]` 的序号按实际收到的文件顺序编号，`upImg1~N` 仍按字段名里的编号；带文件名但 0 字节的文件会保留，并在校验时报 `第N张图片：文件大小为 0，请重新选择图片`；同一编号字段重复提交时只保留最后一张。

普通表单字段不会丢，后端会收进 `map[string]string` 传给 `beforeSave` / `afterSave`（同名取最后一个，与 PHP 的 `$_POST` 一致）。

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

业务代码只写 `shearphoto.go` 底部的两个方法，机器方法一律不动。两个钩子都有默认空实现，不写也能跑：

```go
// 业务①：落盘之前调用，此时磁盘上还没有本次的任何文件
func (s *shearphoto) beforeSave(fields map[string]string, files []BusinessImage) (bool, error) {
	// fields: map[userid:42 token:…]
	// files:  []BusinessImage{{Index:0, Size:12823, Ext:"jpg", Width:250, Height:250}}
	return true, nil // false, nil → 整批拒绝，前端收到「业务校验未通过」
	// false, errors.New("请先登录") → 整批拒绝，前端看到你的文案
}

// 业务②：全部落盘成功之后调用；返回 error 只记日志，不影响本次响应
func (s *shearphoto) afterSave(fields map[string]string, result []SavedImage) error {
	// result: []SavedImage{{ImgURL, ImgName, ImgWidth, ImgHeight}}
	return nil
}
```

`beforeSave` 的返回值：

| 返回 | 结果 |
| --- | --- |
| `true, nil` | 继续保存（默认行为） |
| `false, nil` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `false, errors.New("文案")` | 整批拒绝，前端收到 `{"erro":"文案"}` |

两种拒绝都发生在写盘之前，磁盘上不会留下文件。`afterSave` 返回 `error` 时只打印 `[go] afterSave 失败，图片已保存：…`，本次仍返回成功。

前端的业务参数（`extraParams` / `SendServer(postData)`）会以字符串形式进入 `fields`，同名取最后一个。

## 5. 注意事项

1. **端口互斥**：Go 默认 59527，和 PHP / Java / Python / Node.js / C# ASP.NET Core 冲突，同时只能启动一个。
2. **工作目录**：直接 `go run .` 时请从 `server/go` 执行；相对路径按进程工作目录解析，换目录执行会改变保存位置。
3. **不要把生成物提交**：`go build -o shearphoto .` 生成的二进制文件和任何运行时缓存都不要提交。
4. **预览依赖静态映射**：接口只返回 `ImgUrl`；开发演示由 Vite 映射 `shearphoto_common`，生产环境需自行配置静态目录或 CDN。
5. **整批失败**：校验在写盘前完成，任意一张不合格都不会留下部分文件。
6. **无需 `go mod tidy`**：项目没有外部依赖；如果执行后出现 `go.sum`，说明环境或命令有偏差，请检查是否在 `server/go` 目录运行。
7. **业务扩展位置**：写在 `shearphoto.go` 最底部的 `beforeSave` / `afterSave`，上面全是机器方法，新手不用动；具体约定见[业务扩展](#4-业务扩展)。

## 6. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
