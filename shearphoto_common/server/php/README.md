# shearphoto PHP 后端

> ## 📌 业务逻辑写在 `shearphoto.php` 里 class shearphoto 的两个方法
>
> 整个后端只有一个文件：`shearphoto.php`。往下滚到「业 务 逻 辑 区」的框注释，就是你要改的地方：
>
> - `beforeSave($fields, $files)` —— 存图之前；返回 `false` 或抛 `shearphotoexception` 就整批拒绝，磁盘上不会产生文件。
> - `afterSave($fields, $result)` —— 全部存好之后；抛错只写 `error_log`，不影响本次响应。
>
> 同一个类上面是校验、存图的机器，不用看；配置在 `shearphoto.config.php`，只放参数。
> 详见 [5. 业务扩展](#5-业务扩展（写你自己的逻辑）) 和 [6. 复制进你自己的框架](#6-复制进你自己的框架)。

## 快速启动（先记这条）

在项目根目录执行：

```bash
npm run php-dev
```

它会同时启动前端（9527）和 PHP 接口（59527）。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会安装 PHP、不会启动或配置 PHP 后端。要连后端请用上面的 `npm run php-dev`，或按下文手动启动接口。

独立的截图上传校验与保存接口，面向 PHP 内置服务器或常规 PHP 站点。

- 接口：`POST /api/shearphoto`（与 Java / Python / Node.js / Go 统一；`/shearphoto.php` 仍可直接访问）
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 文件分工

| 文件 | 职责 | 能不能改 |
| --- | --- | --- |
| `shearphoto.php` | 一个文件：class shearphoto（校验、存图、输出）+ 类里的 `beforeSave` / `afterSave`，最后两行是入口 | 业务改类里两个方法，其余别动 |
| `shearphoto.config.php` | 配置值：目录、宽高、比例、允许格式、CORS | 按需改 |
| `router.php` | PHP 内置服务器路由：`/api/shearphoto` → `shearphoto.php` | 一般不用动 |

## 1. 运行命令

### 1.1 环境要求

- 运行时优先用仓库根目录 `runtime/` 里已装的便携版 PHP 8.6.1，其次按 `PHP_BIN` → 常见安装目录 → `PATH` 找系统 PHP（建议 8.x）；都没有时 `npm run php-dev` 会自动下载便携版到 `runtime/`（约 20–40 MB，需要联网）
- `shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载
- 依赖 `getimagesize` 识别真实格式；`fileinfo` 存在时会做交叉校验，不是必需扩展（便携版已自带）
- `runtime/php/config/php.ini` 缺失时（`npm run php-dev` / `npm run php` 启动时）会自动补回一份演示用配置（`upload_max_filesize=20M`、`post_max_size=200M`、`max_file_uploads=20`、`display_errors=Off` 等）；已存在则不覆盖，可自行修改，重启后生效。便携版 PHP 用 `-c` 指定加载这份 ini，系统 PHP 仍用它自己的配置

### 1.2 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run php-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，准备 PHP 运行时（见 1.1），再启动前端 Vite（9527）和 PHP 内置服务器（59527）；退出时按 `Ctrl+C` 一起结束。PHP 可执行文件优先用 `runtime/` 里已装的便携版，其次按 `PHP_BIN` → 常见安装目录 → `PATH` 找系统 PHP；都没有时会自动下载便携版到 `runtime/`。`shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载。

> `npm run php-dev` 的后端端口来自 `apps/shearphoto/appConfig.js` 的 `backend.port`（默认 59527，同一时间只能启动一个后端）；`--port` 只临时改前端端口，不改后端端口。

### 1.3 只启动 PHP 接口

在项目根目录执行：

```bash
npm run php             # 只启动 PHP 接口，默认端口 59527
```

`npm run php` 与 `npm run php-dev` 使用同一套准备流程：停止已有服务、缺少依赖时自动 `npm ci`，PHP 运行时优先用 `runtime/` 已装便携版，其次是系统 PHP / `PHP_BIN`，都没有时自动下载便携版到 `runtime/`，区别只是不启动前端。内置服务器的文档根目录固定为 `shearphoto_common/server/php`，并由同目录的 `router.php` 把 `/api/shearphoto` 转发给 `shearphoto.php`；直接访问 `/shearphoto.php` 仍然可用。

修改后端端口：编辑 `apps/shearphoto/appConfig.js` 的 `backend.port`（Vite 代理和启动脚本共用它）并重启；手动执行 `php -S` 时自行指定端口，并让它与代理目标保持一致。

等价的原生命令：

```bash
php -S 0.0.0.0:59527 -t shearphoto_common/server/php shearphoto_common/server/php/router.php
```

文档根目录不能写成项目根目录，否则找不到 `shearphoto.php`；路由脚本也必须带上，否则 `/api/shearphoto` 会 404。

临时调整 PHP 上传限制时，用原生命令加 `-d` 参数：

```bash
php -d file_uploads=On \
    -d upload_max_filesize=20M \
    -d post_max_size=100M \
    -d max_file_uploads=20 \
    -S 0.0.0.0:59527 -t shearphoto_common/server/php shearphoto_common/server/php/router.php
```

用 `php --ini` 查看当前加载的 `php.ini` 路径。

### 1.4 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

上传业务参数只改：

```text
shearphoto_common/server/php/shearphoto.config.php
```

PHP 自身的请求体积限制在 `php.ini` 或启动参数里，不在这个文件中。

### 2.1 参数总表

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `saveDir` | `"../../static/file/shearphoto_file"` | 截图保存目录（原样使用，不拼接） |
| `saveUrl` | `"/static/file/shearphoto_file/"` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| `proportional` | `array()`（空表示不校验） | 允许的图片比例（每张图符合任意一项即可） |
| `proportionalTolerance` | `"auto"` | 图片比例校验容差（`auto` 或固定像素） |
| `imageTypes` | `array("jpg", "png", "gif")` | 允许接收的图片类型（按真实内容识别） |
| `upMaxWH` | `250` | 上传图片的宽高上限（数字为统一限制，数组按张限制） |
| `upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| `uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| `cors` | `""` | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |

### 2.2 参数详细教程

#### `saveDir`：保存目录

```php
"saveDir" => "../../static/file/shearphoto_file",
```

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录解析（`npm run php-dev` 从 `server/php` 启动），默认 `../../static/file/shearphoto_file` 落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `"saveDir" => "/var/www/uploads/shearphoto"` 或 `C:/uploads/shearphoto`。
- 目录不存在时会自动递归创建，但 PHP 进程必须有写权限。
- 部署到普通站点时，确认 Web 服务器用户（如 `www-data`、`IIS_IUSRS`）对该目录可写，不要只给当前登录用户权限。

#### `saveUrl`：图片 URL 前缀

```php
"saveUrl" => "/static/file/shearphoto_file/",
```

- 必填，程序原样使用（不补斜杠、不改分隔符）；后端不会在 `saveUrl` 前面加项目目录，URL 目录层级完全由这一行决定，换目录/URL 层级只改这里，不用改 `shearphoto.php`。
- 必须与 `saveDir` 对应、可直接访问，并且自己带好结尾的 `/`；返回的 `ImgUrl = saveUrl + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 可用根路径 `"/uploads/shearphoto/"`，也可用 CDN 完整地址。

#### `proportional`：允许的图片比例

```php
"proportional" => array(1 / 1, 3 / 4),
```

- 数组每一项都是一种允许的图片比例，每张图符合其中任意一项即可；默认 `array()` 表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`"3/4"` 等写法；`false`、`0` 或空数组表示不校验比例（不支持 `a:b` 冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `proportionalTolerance`：图片比例容差

```php
"proportionalTolerance" => "auto",
```

- `"auto"`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `imageTypes`：允许类型

```php
"imageTypes" => array("jpg", "png", "gif"),
```

- 可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`），按上传文件的**真实内容**识别，不看扩展名和提交时声明的 MIME。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- WebP 检测依赖 PHP 的图片解析能力；如果当前 PHP 不支持 WebP，请升级 PHP 或改用 Python / Node.js / Go / C# 后端。

#### `upMaxWH`：宽高上限

数字写法——所有图片统一上限，例如 `250`；`0` 表示不限制，最多张数看 `upMaxCount`：

```php
"upMaxWH" => 250,
"upMaxCount" => 3,
```

数组写法——第 1 项限制第 1 张、第 2 项限制第 2 张，数组长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```php
"upMaxWH" => array(250, 100, 50, 40),
"upMaxCount" => 999,  // 被忽略，实际最多 4 张
```

- 上面数组表示最多 4 张，宽高上限依次为 250、100、50、40。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。

#### `upMaxCount`：单次最多张数

```php
"upMaxCount" => 3,
```

- `0` 表示不限制张数。
- 仅当 `upMaxWH` 为数字时生效；`upMaxWH` 为数组时由数组长度决定最多张数。
- 前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `uploadMaxSize`：单张大小上限

```php
"uploadMaxSize" => 5,
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 它和 `php.ini` 的限制是两道关卡：先由 PHP 接收请求，再由本配置做业务校验。

#### `cors`：跨域来源

```php
"cors" => "https://www.example.com",
```

- 留空不输出 CORS 头（同源部署）。
- 填 `"*"` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠。

#### PHP 请求体积参数

| php.ini 项 | 建议值 | 说明 |
| --- | --- | --- |
| `file_uploads` | `On` | 关闭后完全无法接收文件 |
| `upload_max_filesize` | ≥ `uploadMaxSize` | 单个上传文件体积上限 |
| `post_max_size` | ≥ `upload_max_filesize × max_file_uploads` | 整个 POST 请求体积上限 |
| `max_file_uploads` | ≥ 前端 `saveImgDimension` 项数 | 单次请求允许的文件数 |
| `max_execution_time` | 视图片大小调整 | 大图处理超时时间 |

- 改完 `php.ini` 要重启 PHP；内置服务器按 `Ctrl+C` 后重新启动。
- 接口检测到 `post_max_size` 超限时返回 `上传数据超过 PHP 的 post_max_size 限制，请调整 php.ini`。

## 3. 请求与响应

接收 `POST multipart/form-data`，文件字段支持：

- `upImg`
- `upImg[]`
- `upImg1`、`upImg2`…`upImgN`

`upImg` 与 `upImg[]` 在 PHP 里都归到 `$_FILES["upImg"]`（PHP 会去掉方括号），两种写法等价；只有 `upImg` / `upImg[]` 都没有时才按数字后缀排序使用 `upImg1~N`。空槽位（没选文件）会跳过，但序号照占；带文件名但 0 字节的文件会保留，并在校验时报 `第N张图片：文件大小为 0，请重新选择图片`；同一编号字段重复提交时只保留最后一张。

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

1. **端口互斥**：PHP 与 Java / Python / Node.js / Go / C# ASP.NET Core 都默认 59527，同时只能启动一个。
2. **文档根目录与路由**：`-t shearphoto_common/server/php` 加上 `router.php` 才有 `/api/shearphoto`；用其他目录启动时接口会 404。
3. **只启动后端也走同一套准备流程**：`npm run php` 与 `npm run php-dev` 都会停掉已有服务、按需执行 `npm ci` 并准备 PHP 运行时（优先 `runtime/` 已装便携版，其次系统 PHP / `PHP_BIN`，都没有时自动下载便携版到 `runtime/`），区别只是不启动前端。
4. **不要提交运行时**：仓库不附带便携 PHP；程序输出缓存也不要放进版本控制。
5. **整批失败**：校验在写盘前完成，任意一张不合格都不会留下部分文件。
6. **错误不混进 JSON**：`handle()` 里已关闭 `display_errors`；业务里也不要用 `var_dump` / `echo` 输出调试内容。
7. **业务扩展位置**：`shearphoto.php` 里 class shearphoto 的 `beforeSave` / `afterSave`，就在类的底部，有框注释。
8. **预览依赖静态映射**：接口只返回 `ImgUrl`；开发演示由 Vite 映射 `shearphoto_common`，生产环境需自行配置静态目录或 CDN。

## 5. 业务扩展（写你自己的逻辑）

只改一个文件：`shearphoto_common/server/php/shearphoto.php`，滚到类的底部「业 务 逻 辑 区」，只改下面两个方法。

### 5.1 只有两个方法

| 方法 | 调用时机 | 典型用途 |
| --- | --- | --- |
| `beforeSave($fields, $files)` | 存图之前 | 登录态、配额、内容审核、去重 |
| `afterSave($fields, $result)` | 全部存好之后 | 入库、记账、发通知、生成缩略图 |

### 5.2 能拿到什么

- `$fields`：就是 `$_POST`，前端用 `extraParams` 或 `SendServer(postData)` 传的 `userid`、`token` 都在这里；同名取最后一个。
- `$files`：每张图的摘要，**不含图片内容**，可以直接写日志或入库：

```php
array(
	array("index" => 0, "size" => 15995, "ext" => "jpg", "width" => 250, "height" => 250)
)
```

- `$result`（只有 afterSave 有）：已保存的文件，和接口返回一致：

```php
array(
	array("ImgUrl" => "/static/file/shearphoto_file/xxx.jpg", "ImgName" => "xxx.jpg", "ImgWidth" => 250, "ImgHeight" => 250)
)
```

### 5.3 返回值约定

`beforeSave`：

| 返回 / 行为 | 结果 |
| --- | --- |
| `true` 或不返回（`null`） | 继续保存（默认） |
| `false` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `throw new shearphotoexception("文案")` | 整批拒绝，前端收到你的文案 |
| 抛其它异常 | 整批拒绝，前端收到通用失败文案，堆栈进 `error_log` |

前三种拒绝都**不会在磁盘上产生任何文件**。

`afterSave`：没有返回值；抛异常只写 `error_log`，图片已保存、响应照常返回。要"入库失败就撤销上传"，请把检查放到 `beforeSave`。

### 5.4 示例

```php
public function beforeSave($fields, $files) {
	$userId = isset($fields["userid"]) ? (int) $fields["userid"] : 0;
	$user = getUserById($userId);
	if (!$user) {
		throw new shearphotoexception("登录状态已失效，请重新登录");
	}
	if ($user["remaining"] < count($files)) {
		return false;
	}
	foreach ($files as $file) {
		if ($file["width"] < 50) {
			throw new shearphotoexception("第" . ($file["index"] + 1) . "张图片太小");
		}
	}
	return true;
}

public function afterSave($fields, $result) {
	saveFilesToDatabase((int) $fields["userid"], $result);
}
```

### 5.5 三条硬规则

1. 不要在方法里 `echo` / `var_dump` —— 响应由 `handle()` 统一输出。
2. 不要改 `$result` 里的字段名 —— 前端按 `ImgUrl` / `ImgName` / `ImgWidth` / `ImgHeight` 取值。
3. 想给用户看文案就抛 `shearphotoexception`；内部错误直接让异常冒出去（会记日志、返回通用文案）。

## 6. 复制进你自己的框架

复制 `shearphoto.php` 里的 **两个类**（`class shearphotoexception` 到 `class shearphoto` 结束），**不要带文件最后这两行**：

```php
$shearphoto = new shearphoto($shearConfig);
$shearphoto->handle();
```

这两行是演示入口：直接访问或用 `router.php` 转发时，由它启动。框架里 `require` 它会立刻处理当前请求并输出，所以别把它当类库引入。

### 6.1 推荐：继承后在子类里写业务

这样升级时把 `shearphoto.php` 整个换掉，你的业务还在自己文件里。

```php
// app/Services/shearphoto.php
// 从 server/php/shearphoto.php 复制两个类，去掉最后两行入口

class MyBusinessPhoto extends shearphoto {
	public function beforeSave($fields, $files) {
		if (empty($fields["userid"])) {
			throw new shearphotoexception("请先登录");
		}
		return true;
	}
	public function afterSave($fields, $result) {
		saveFilesToDatabase((int) $fields["userid"], $result);
	}
}
```

控制器里：

```php
// 直接复制 shearphoto.config.php 里的完整 $shearConfig，再改 saveDir / saveUrl
// 代码不设兜底默认值，下面所有键都必须保留
$config = array(
	"saveDir" => "/var/www/uploads/shearphoto",   // 写绝对路径
	"saveUrl" => "/uploads/shearphoto/",
	"proportional" => array(1, 0.75),
	"proportionalTolerance" => "auto",
	"imageTypes" => array("jpg", "png", "gif"),
	"upMaxWH" => 250,
	"upMaxCount" => 3,
	"uploadMaxSize" => 5,
	"cors" => ""
);

$photo = new MyBusinessPhoto($config);
$photo->handle();   // 直接输出 JSON 并结束请求，放在控制器最后一行，不用再 return
```

不想继承也行：直接 `new shearphoto($config)`，然后改类里的两个方法（升级时会覆盖，记得先备份）。

### 6.2 复制时注意

- **不要 `require` 演示入口文件本身**：`shearphoto.php` 底部两行会立刻执行并输出；框架里要么复制类、要么删掉最后两行。
- `$shearConfig` 是演示文件顶部从 `shearphoto.config.php` 读出来的；复制进框架时换成你自己的 `$config` 数组即可。
- `saveDir` 原样使用、不做拼接，相对路径按进程工作目录算；换项目或目录层级变化时，建议直接写**绝对路径**。
- 类名就叫 `shearphoto`、异常类叫 `shearphotoexception`，避免和你项目里的类重名；重名就自己改个名。
- 用 `require_once`，不要重复 include，否则类会重复定义。
- `handle()` 直接 `echo` JSON 后返回，不会 `exit`；如果你要把结果交给框架的 Response 再加工，就别调 `handle()`，改调类里的校验/保存逻辑或自行包一层。

## 7. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
