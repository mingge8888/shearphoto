# shearphoto Rust 后端（Axum）

> ## 📌 业务逻辑写在 `src/shearphoto.rs` 类的最底部
>
> 打开 `src/shearphoto.rs`，一路滚到 `impl shearphoto` 的底部，「业 务 逻 辑 区」就是你要改的地方：
> `beforeSave()` 在落盘前执行，可整批拒绝；`afterSave()` 在落盘后执行，做后置处理。
> 上面全是校验、存图、HTTP 的机器方法，**新手不用动**。具体约定见下方[业务扩展](#4-业务扩展)。

独立的截图上传校验与保存接口，基于 **Rust + Axum**，只使用 `axum` / `tokio` / `serde` / `serde_json` 四个依赖。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 文件分工

| 文件 | 职责 |
| --- | --- |
| `src/shearphoto.rs` | 一个文件：`struct shearphoto` + `impl`（校验、存图、HTTP）+ 类底部的 `beforeSave` / `afterSave`，最后两行是入口 |
| `src/shearphoto.config.rs` | 只负责读配置、解析参数（只放参数，不放业务） |
| `shearphoto.config.json` | 全部配置项的值 |

`src/shearphoto.rs` 从上到下就三块：几个数据结构 → `struct shearphoto` + `impl` → 最底下两行入口：

```rust
#[tokio::main]
async fn main() {
    let shearphoto = shearphoto::new();
    shearphoto.handle().await;
}
```

下面没有任何代码，全部逻辑都在类里。

## 快速启动（先记这条）

在项目根目录一条命令同时起前端和 Rust 后端：

```bash
npm run rust-dev
```

等价于 `node vite_config/tools/start.mjs rust`：先停掉本项目已有服务、缺少依赖时自动执行 `npm ci`、准备 Rust 工具链，再启动 Vite（9527）和 `cargo run`（后端 59527）。
优先用 `runtime/rust/rustup` 里已装的便携版；没有时按 `CARGO_BIN` → `~/.cargo/bin/cargo` → `PATH` 查找系统 `cargo`；都没有时会自动下载官方 `rustup-init`，
把 stable 工具链以 minimal profile 装进仓库根目录的 `runtime/rust/rustup`（`RUSTUP_HOME` / `CARGO_HOME` 都在里面，不写用户目录）。
`shearphoto_portable=1` 强制用 `runtime/` 里的版本，`shearphoto_no_download=1` 禁用自动下载。

只想起后端、不要前端时，在本目录直接运行：

```bash
cd shearphoto_common/server/rust
cargo run
cargo run -- 8081   # 用命令行参数覆盖 shearphoto.config.json 的 port
```

首次构建会从 crates.io 下载依赖，需要联网；之后可离线构建。默认监听 `http://127.0.0.1:59527`。

如果要同时跑前端又不想用一键脚本，请开两个终端：

```bash
# 终端 1（项目根目录）
npm run dev

# 终端 2
cd shearphoto_common/server/rust
cargo run
```

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会安装 Rust、不会下载 crate、不会启动或配置 Rust 后端；要一起跑请用 `npm run rust-dev`。

## 1. 运行命令

### 1.1 环境要求

- Rust 1.75+，需要 `cargo` 和 `rustc`
- 首次构建需要联网下载 `axum`、`tokio`、`serde`、`serde_json`
- 只依赖标准库之外的四个常用 crate，不使用数据库和模板引擎

### 1.2 开发运行

```bash
cd shearphoto_common/server/rust
cargo run
```

临时覆盖端口：

```bash
cargo run -- 8081
```

命令行参数只覆盖端口，其他参数都以 `shearphoto.config.json` 为准。

### 1.3 构建发布版

```bash
cd shearphoto_common/server/rust
cargo build --release
../../../runtime/rust/cache/target/release/shearphoto
../../../runtime/rust/cache/target/release/shearphoto 8081
```

`.cargo/config.toml` 把 `target-dir` 指向仓库根目录的 `runtime/rust/cache/target`，所以不会在 `server/rust` 下生成 `target/`；直接运行二进制时也请从 `server/rust` 目录执行，`saveDir` 相对路径才按预期解析。

### 1.4 停止服务

- 前台运行：按 `Ctrl+C`
- 前端服务：按 `Ctrl+C`，或在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一配置文件：

```text
shearphoto_common/server/rust/shearphoto.config.json
```

也可以用环境变量指定另一份配置：

```bash
shearphoto_config=/path/to/custom.json cargo run
```

相对 `saveDir` 按**进程工作目录**解析（`cargo run` 从 `server/rust` 启动）；因此 `../../static/file/shearphoto_file` 实际落到 `shearphoto_common/static/file/shearphoto_file`。主程序原样使用，不做拼接。

### 2.1 参数总表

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
- `port` 可用 `cargo run -- 8081` 临时覆盖（仅影响手动直连），命令行参数优先级高于配置文件。
- 要让前端一键启动也走新端口，需同步修改 `vite_config/appConfig.js` 的 `backend.port` 与 `shearphoto.config.json` 的 `port`；默认代理目标是 `127.0.0.1:59527`。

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

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录 `server/rust` 解析，默认落到 `shearphoto_common/static/file/shearphoto_file`。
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

`upImg` 与 `upImg[]` 一起按提交顺序收集（前端只会用其中一种）；两者都没有时才按数字后缀排序使用 `upImg1~N`，同一编号重复提交时只保留最后一张。没有 `filename` 的普通文本字段不参与上传，会收集进 `fields` 交给 `beforeSave` / `afterSave` 使用；空槽位（没选文件、`filename` 为空）不会被跳过，而是当作 0 字节文件，在校验时报 `第N张图片：文件大小为 0，请重新选择图片`。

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

前端只需判断是否存在 `erro`。业务错误都是 HTTP 200 + `erro`；只有非 `POST` / `OPTIONS` 的请求会返回 HTTP 405 + `{"erro":"仅支持 POST / OPTIONS"}`。完整字段约定见[根参数手册](../../../README.md#api-contract)。

## 4. 业务扩展

业务代码只写 `src/shearphoto.rs` 里 `impl shearphoto` 底部的两个方法，机器方法一律不动。两个钩子都有默认空实现，不写也能跑：

```rust
// 业务①：落盘之前调用，此时磁盘上还没有本次的任何文件
fn beforeSave(
    &self,
    fields: &HashMap<String, String>,
    files: &[BusinessImage],
) -> Result<bool, String> {
    // fields: {"userid": "42", "token": "…"}
    // files:  [{ index: 0, size: 12823, ext: "jpg", width: 250, height: 250 }]
    Ok(true)   // Ok(false) → 整批拒绝，前端收到「业务校验未通过」
               // Err("请先登录".into()) → 整批拒绝，前端看到你的文案
}

// 业务②：全部落盘成功之后调用；返回 Err 只记日志，不影响本次响应
fn afterSave(
    &self,
    fields: &HashMap<String, String>,
    result: &[SavedImage],
) -> Result<(), String> {
    // result: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }]
    Ok(())
}
```

`beforeSave` 的返回值：

| 返回 | 结果 |
| --- | --- |
| `Ok(true)` | 继续保存（默认行为） |
| `Ok(false)` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `Err("文案".into())` | 整批拒绝，前端收到 `{"erro":"文案"}` |

两种拒绝都发生在写盘之前，磁盘上不会留下文件。`afterSave` 返回 `Err` 时只打印 `[rust] afterSave 失败，图片已保存：…`，本次仍返回成功。

前端的业务参数（`extraParams` / `SendServer(postData)`）会以字符串形式进入 `fields`，同名取最后一个，与 PHP 的 `$_POST` 一致。

## 5. 注意事项

1. **一键启动已接好**：`npm run rust-dev` 会启动 Vite + `cargo run`；单独跑后端仍是 `cd` 到本目录 `cargo run`。
2. **已编译验证**：`cargo build` 无警告通过，接口已验证上传成功、超宽高、比例不符、非图片、超张数、编号字段、伪装扩展名、超大小、405/OPTIONS 等场景。
3. **端口互斥**：Rust 默认 59527，和 PHP / Java / Python / Node.js / Go / C# ASP.NET Core 默认端口一致，同一时间只能启动一个；ASPX 端口由 IIS 决定。
4. **工作目录**：`shearphoto.config.json` 按当前目录解析，请从 `server/rust` 启动；相对 `saveDir` 按进程工作目录解析。
5. **首次构建需要联网**：`cargo` 会下载四个依赖；内网环境需配置私有 crates.io 镜像。
6. **预览依赖静态映射**：接口只返回 `ImgUrl`；开发演示由 Vite 映射 `shearphoto_common`，生产环境需自行配置静态目录或 CDN。
7. **整批失败**：校验在写盘前完成，任意一张不合格都不会留下部分文件；写盘过程中出错会清理已写文件。
8. **业务扩展位置**：写在 `src/shearphoto.rs` 里 `impl shearphoto` 最底部的 `beforeSave` / `afterSave`，上面全是机器方法，新手不用动；具体约定见[业务扩展](#4-业务扩展)。

## 6. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
