# shearphoto Node.js 后端

> ## 📌 业务逻辑写在 `shearphoto.mjs` 类的最底部
>
> 打开 `shearphoto.mjs`，一路滚到 `class shearphoto` 的底部，「业 务 逻 辑 区」就是你要改的地方：
> `beforeSave()` 在落盘前执行，可整批拒绝；`afterSave()` 在落盘后执行，做后置处理。
> 上面全是校验、存图、HTTP 的机器方法，**新手不用动**。具体约定见下方[业务扩展](#4-业务扩展)。

## 快速启动（先记这条）

在项目根目录执行：

```bash
npm run node-dev
```

它会同时启动前端（9527）和 Node.js 接口（59527）。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会启动或配置 Node.js 后端。要连后端请用上面的 `npm run node-dev`，或按下文手动启动接口。

独立的截图上传校验与保存接口，只依赖 **Node.js 内置模块**，不需要安装第三方包（仓库 `engines` 要求 Node.js 22.12+）。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 文件分工

| 文件 | 职责 |
| --- | --- |
| `shearphoto.mjs` | 一个文件：class shearphoto（校验、存图、HTTP）+ 类里的 `beforeSave` / `afterSave`，最后两行是入口 |
| `shearphoto.config.mjs` | 全部配置项（只放参数，不放业务） |

`shearphoto.mjs` 从上到下就三块：异常类 → `class shearphoto` → 最底下两行入口：

```js
const shearphoto = new shearphoto(shearConfig);
shearphoto.handle();
```

下面没有任何代码，全部逻辑都在类里。


## 1. 运行命令

### 1.1 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run node-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，再启动前端 Vite（9527）和 Node.js 接口（59527）；退出时按 `Ctrl+C` 一起结束。Node.js 后端直接使用当前 `node` 进程（要求 Node.js 22.12+），不需要额外下载运行时。

Node.js 没有 ini 配置文件：运行环境变量写在 `runtime/node/config/node.env`（缺失时自动生成），启动时自动注入，去掉注释即可生效。

### 1.2 只启动 Node.js 接口

```bash
cd shearphoto_common/server/node
node shearphoto.mjs
node shearphoto.mjs 8081    # 临时覆盖端口（默认 59527）
```

脚本会在 `server/node` 目录读取 `shearphoto.config.mjs`。命令行参数只覆盖端口，其他参数都以配置文件为准。

### 1.3 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一需要修改的配置文件：

```text
shearphoto_common/server/node/shearphoto.config.mjs
```

直接编辑 `export const CONFIG = { ... }` 对象即可。改完重启服务生效。

### 2.1 参数总表

所有参数只从 `shearphoto.config.mjs` 读取，代码直接读配置值，没有兜底默认值。

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `saveDir` | `"../../static/file/shearphoto_file"` | 截图保存目录（原样使用，不拼接） |
| `saveUrl` | `"/static/file/shearphoto_file/"` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| `proportional` | `[]` | 允许的图片比例（每张图符合任意一项即可） |
| `proportionalTolerance` | `"auto"` | 图片比例校验容差（`auto` 或固定像素） |
| `imageTypes` | `["jpg", "png", "gif"]` | 允许接收的图片类型（按真实内容识别） |
| `upMaxWH` | `250` | 上传图片的宽高上限（数字为统一限制，数组按张限制） |
| `upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| `uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| `cors` | `""` | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |
| `port` | `59527` | 接口监听端口 |
| `host` | `"127.0.0.1"` | 接口监听地址 |
| `postMaxSize` | `50` | 单次请求总体积上限（MB，0 表示不限制） |

### 2.2 参数详细教程

#### `saveDir`：保存目录

```js
saveDir: "../../static/file/shearphoto_file",
```

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录解析（`npm run node-dev` 从 `server/node` 启动），默认落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `saveDir: "/var/www/uploads/shearphoto"`。
- 目录不存在时会自动递归创建，但运行进程必须有写权限。
- `saveDir` 是磁盘路径，`saveUrl` 是浏览器访问路径，两者必须指向同一份文件。

#### `saveUrl`：图片 URL 前缀

```js
saveUrl: "/static/file/shearphoto_file/",
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；后端不会在 `saveUrl` 前面加项目目录，URL 目录层级完全由这一行决定，换目录/URL 层级只改这里，不用改 `shearphoto.mjs`。
- 必须与 `saveDir` 对应、可直接访问；返回的 `ImgUrl = saveUrl + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 可用根路径 `"/uploads/shearphoto/"`，也可用 CDN 完整地址。

#### `proportional`：允许的图片比例

```js
proportional: [1, 0.75],          // 也可以写分数字符串：["3/4", "1/1"]
```

- 数组中的每一项都是一种允许的图片比例，每张图符合其中任意一项即可；默认 `[]` 表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`"3/4"` 等写法；`false`、`0` 或空数组表示不校验比例（不支持冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `proportionalTolerance`：图片比例容差

```js
proportionalTolerance: "auto",
```

- `"auto"`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `imageTypes`：允许类型

```js
imageTypes: ["jpg", "png", "gif"],
```

- 必须是数组，可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`）；按上传文件的**真实内容**识别，不看扩展名和 MIME 声明。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时改成 `["jpg", "png", "gif", "webp"]`。

#### `upMaxWH`：宽高上限

数字写法——所有图片统一上限，例如 `250`；`0` 表示不限制，最多张数看 `upMaxCount`：

```js
upMaxWH: 250,
upMaxCount: 3,
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```js
upMaxWH: [250, 100, 50, 40],
upMaxCount: 999,  // 被忽略，实际最多 4 张
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。

#### `upMaxCount`：单次最多张数

```js
upMaxCount: 3,
```

- `0` 表示不限制张数，仅当 `upMaxWH` 为数字时生效；`upMaxWH` 为数组时由数组长度决定最多张数。
- 前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `uploadMaxSize`：单张大小上限

```js
uploadMaxSize: 5,
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 与 `postMaxSize` 的区别：这里是单张业务校验，后者是整个 HTTP 请求的体积上限。

#### `cors`：跨域来源

```js
cors: "https://www.example.com",
```

- 留空不输出 CORS 头（同源部署）。
- 填 `"*"` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠。

#### `host`、`port`、`postMaxSize`：服务级参数

```js
host: "127.0.0.1",
port: 59527,
postMaxSize: 50,
```

- `host` 改成 `"0.0.0.0"` 后手机或局域网设备可直接访问接口；默认只监听本机。
- `port` 可用 `node shearphoto.mjs 8081` 临时覆盖（仅影响手动直连，`npm run node-dev` 仍按配置文件端口启动）；要让前端一键启动也走新端口，需同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port` 与 `shearphoto.config.mjs` 的 `port`。
- `postMaxSize` 相当于 PHP 的 `post_max_size`，`0` 表示不限制；超出时返回体积相关错误。
- Java / Python / Node.js / Go / C# ASP.NET Core 默认共用 59527，同一时间只能启动一个。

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

除文件字段外，其余表单字段（如 `userid`、`token`、`album`）会原样收集成 `fields` 交给业务层，同名取最后一个，与 PHP 的 `$_POST` 一致。

## 4. 业务扩展

业务代码只写 `shearphoto.mjs` 里 `class shearphoto` 底部的两个方法，机器方法一律不动。两个钩子都是可选的：

```js
// 业务①：写盘之前调用，此时磁盘上还没有本次的任何文件
async beforeSave({ fields, files }) {
    // fields: { userid: "42", token: "…" }
    // files:  [{ index: 0, size: 12823, ext: "jpg", width: 250, height: 250 }]
    return true;      // 返回 false 则整批拒绝（前端收到「业务校验未通过」）
}

// 业务②：全部写盘成功之后调用，异常只记日志，不影响本次响应
async afterSave({ fields, result }) {
    // result: [{ ImgUrl, ImgName, ImgWidth, ImgHeight }]
}
```

返回值与异常的含义：

| `beforeSave` 的返回 / 抛出 | 结果 |
| --- | --- |
| `true` / `undefined` / 无返回 | 继续保存（默认行为） |
| `false` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `throw new shearphotoerror("…")` | 整批拒绝，前端原样收到你写的文案 |
| `throw` 其它错误 | 整批拒绝，前端收到通用失败文案，堆栈进日志 |

`shearphotoerror` 就在同一个 `shearphoto.mjs` 顶部，直接用。`afterSave` 没有返回值，抛错只记日志、不影响响应。

`beforeSave` 在落盘之前执行，所以鉴权、配额、审核这类判断不会留下任何文件；`afterSave` 适合入库、记账、发通知。

## 5. 注意事项

1. **配置只改 `shearphoto.config.mjs`**：日常参数都写在 `shearphoto.config.mjs`；改完必须重启进程。
2. **业务只写类底部两个方法**：`shearphoto.mjs` 里 `beforeSave` / `afterSave` 以外都是机器代码，升级时会被整体替换。
3. **端口互斥**：Node.js 默认 59527，和 PHP / Java / Python / Go / C# ASP.NET Core 冲突，同时只能启动一个。
4. **路径基准**：`saveDir` 原样使用、不做拼接，相对路径按进程工作目录（`server/node`）解析；`saveUrl` 原样使用、不补斜杠，要与之匹配。
5. **预览依赖静态映射**：接口只返回 `ImgUrl`，开发演示由 Vite 映射 `shearphoto_common` 静态资源；生产环境需自行配置静态目录或 CDN。
6. **整批失败**：校验先于写盘，任意一张不合格都不会留下部分文件。
7. **无第三方依赖**：校验与保存只用 Node.js 内置模块；业务钩子里自行 `import` 的依赖需要你自己 `npm install` 并纳入部署。
8. **`afterSave` 不会回滚文件**：它抛错只写日志，图片已经存好、响应照常返回，需要补偿请在自己的业务里处理。

## 6. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
