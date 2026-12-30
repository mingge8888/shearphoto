# shearphoto Python 后端

> ## 📌 业务逻辑写在 `shearphoto.py` 类的最底部
>
> 打开 `shearphoto.py`，一路滚到 `class shearphoto` 的底部，「业 务 逻 辑 区」就是你要改的地方：
> - `before_save(fields, files)` —— 校验通过、写盘之前；返回 `False` 或抛 `shearphotoerror` 就整批拒绝，磁盘上不会产生文件。
> - `after_save(fields, result)` —— 全部写盘成功之后；抛错只记日志，不影响本次响应。
>
> 上面全是校验、存图、HTTP 的机器方法，**新手不用动**。详见 [5. 业务扩展](#5-业务扩展（写你自己的逻辑）) 和 [6. 复制进你自己的框架](#6-复制进你自己的框架)。

## 快速启动（先记这条）

在项目根目录执行：

```bash
npm run py-dev
```

这条命令会同时启动前端（9527）和 Python 接口（59527）。只启动接口、改端口和配置参数的方法见下文。

> 注意：`npm run dev` **只启动前端 Vite（9527）**，不会安装 Python、不会启动或配置 Python 后端。要连后端请用上面的 `npm run py-dev`，或按下文手动启动接口。

独立的截图上传校验与保存接口，基于 **Python 3.8+ 标准库**，不需要安装第三方包。

- 接口：`POST /api/shearphoto`
- 默认地址：`http://127.0.0.1:59527/api/shearphoto`
- 校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存
- 任意一张不合格整批拒绝，不会保存部分文件
- 不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留

## 文件分工

| 文件 | 职责 | 能不能改 |
| --- | --- | --- |
| `shearphoto.py` | 一个文件：class shearphoto（校验、存图、HTTP）+ 类里的 `before_save` / `after_save`，最底下是入口 | 业务改类底部两个方法，其余别动 |
| `shearphoto.config.py` | 配置值：端口、目录、宽高、比例、允许格式 | 按需改 |

`shearphoto.py` 从上到下就三块：异常类 → `class shearphoto` → 最底下入口：

```python
if __name__ == "__main__":
    shearphoto = shearphoto(CONFIG)
    shearphoto.handle()
```

导入时不会启动服务（有 `__main__` 保护）；在代码里取类用 `from shearphoto import shearphoto`。

## 1. 运行命令

### 1.1 环境要求

- Python 3.8+，只需要标准库，不需要安装第三方包
- 运行时优先用仓库根目录 `runtime/` 里已装的便携版，其次按 `PYTHON_BIN` → 常见安装目录 → `PATH` 找系统 Python；都没有时 `npm run py-dev` 会自动下载便携版到 `runtime/`（约 22 MB，需要联网）
- `shearphoto_portable=1` 强制用便携版，`shearphoto_no_download=1` 禁用自动下载

### 1.2 一键启动（前端 + 后端）

在项目根目录执行：

```bash
npm run py-dev
```

这条命令会先停止本项目已有的开发服务，缺少依赖时自动执行 `npm ci`，准备 Python 运行时（见 1.1），再启动前端 Vite（9527）和 Python 接口（59527）；退出时按 `Ctrl+C` 一起结束。

运行环境变量写在 `runtime/python/config/python.env`（缺失时自动生成），启动时自动注入；同目录的 `sitecustomize.py`（即 `runtime/python/config/sitecustomize.py`）会统一标准输出为 UTF-8，避免 Windows 控制台中文乱码。

### 1.3 只启动 Python 接口

```bash
cd shearphoto_common/server/python
python3 shearphoto.py
python3 shearphoto.py 8081    # 临时覆盖端口（默认 59527）
```

脚本会在 `server/python` 目录读取 `shearphoto.config.py`。命令行参数只覆盖端口，其他参数都以配置文件为准。

### 1.4 停止服务

- 前台运行：按 `Ctrl+C`
- 一键启动：按 `Ctrl+C` 会同时结束前端和后端
- 清理本项目全部开发服务：在项目根目录执行 `npm run stop`

## 2. 配置入口

唯一需要修改的配置文件：

```text
shearphoto_common/server/python/shearphoto.config.py
```

直接编辑 `CONFIG = { ... }` 字典即可。改完重启服务生效。

### 2.1 参数总表

所有参数只从 `shearphoto.config.py` 读取，代码直接读配置值，没有兜底默认值。

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `saveDir` | `"../../static/file/shearphoto_file"` | 截图保存目录（原样使用，不拼接） |
| `saveUrl` | `"/static/file/shearphoto_file/"` | 返回给前端的图片 URL 前缀（原样使用，不补斜杠） |
| `proportional` | `[]` | 允许的图片比例（每张图符合任意一项即可） |
| `proportionalTolerance` | `"auto"` | 图片比例校验容差（`auto` 或固定像素） |
| `imageTypes` | `["jpg", "png", "gif"]` | 允许接收的图片类型（按真实内容识别） |
| `upMaxWH` | `250` | 上传图片的宽高上限（数字为统一限制，列表按张限制） |
| `upMaxCount` | `3` | 单次最多可上传的图片数量（仅 `upMaxWH` 为数字时生效） |
| `uploadMaxSize` | `5` | 单张截图输出大小上限（MB，0 表示不限制） |
| `cors` | `""` | 允许跨域访问的前端来源域名（留空不输出 CORS 头） |
| `port` | `59527` | 接口监听端口 |
| `host` | `"127.0.0.1"` | 接口监听地址 |
| `postMaxSize` | `50` | 单次请求总体积上限（MB，0 表示不限制） |

### 2.2 参数详细教程

#### `saveDir`：保存目录

```python
"saveDir": "../../static/file/shearphoto_file",
```

- 必填，程序原样使用，不做拼接；相对路径按进程工作目录解析（`npm run py-dev` 从 `server/python` 启动），默认落到 `shearphoto_common/static/file/shearphoto_file`。
- 需要固定位置就写绝对路径，例如 `"saveDir": "/var/www/uploads/shearphoto"`。
- 目录不存在时会自动递归创建，但运行进程必须有写权限。
- `saveDir` 是磁盘路径，`saveUrl` 是浏览器访问路径，两者必须指向同一份文件。

#### `saveUrl`：图片 URL 前缀

```python
"saveUrl": "/static/file/shearphoto_file/",
```

- 必填，程序原样使用（不补斜杠、不改分隔符），需要自己带好结尾的 `/`；后端不会在 `saveUrl` 前面加项目目录，只会在后面拼生成的文件名，换目录/URL 层级只改这一处，不用改 `shearphoto.py`。
- 必须与 `saveDir` 对应、可直接访问；返回的 `ImgUrl = saveUrl + 文件名`，默认返回 `/static/file/shearphoto_file/a.jpg`。
- 可用根路径 `"/uploads/shearphoto/"`，也可用 CDN 完整地址 `"https://cdn.example.com/shearphoto/"`。

#### `proportional`：允许的图片比例

```python
"proportional": [1, 0.75],        # 也可以写分数字符串：["3/4", "1/1"]
```

- 列表中的每一项都是一种允许的图片比例，每张图符合其中任意一项即可；默认 `[]` 表示不校验比例。
- 支持 `1`、`1/1`、`0.75`、`"3/4"` 等写法；`False`、`0` 或空列表表示不校验比例（不支持冒号写法）。
- 上面示例表示正方形或 3:4 都可以；前端 `proportional` 配了 `[1, 1]`、`[3, 4]` 时保持一致即可。

#### `proportionalTolerance`：图片比例容差

```python
"proportionalTolerance": "auto",
```

- `"auto"`（推荐）：基础容差 `max(0.5px, 高度 × 1%)`；宽或高 ≥ 50px 时至少 1px。
- `0`：严格比例，100×99 也会被拒绝。
- 数字：固定像素容差，例如 `1`、`2`。
- 浏览器缩放、设备像素比会带来 1px 左右误差，生产环境建议保持 `auto`。

#### `imageTypes`：允许类型

```python
"imageTypes": ["jpg", "png", "gif"],
```

- 必须是列表，可填 `jpg`、`jpeg`、`png`、`gif`、`webp`（`jpeg` 等价于 `jpg`）；按上传文件的**真实内容**识别，不看扩展名和 MIME 声明。
- 留空或上传类型不在列表时，请求会返回：`{"erro":"第1张图片：图片类型与后端设置不符"}`。
- 需要 WebP 时改成 `["jpg", "png", "gif", "webp"]`。

#### `upMaxWH`：宽高上限

数字写法——所有图片统一上限，例如 `250`；`0` 表示不限制，最多张数看 `upMaxCount`：

```python
"upMaxWH": 250,
"upMaxCount": 3,
```

列表写法——第 1 项限制第 1 张、第 2 项限制第 2 张，列表长度就是单次最多张数，此时忽略 `upMaxCount`；某项写 `0` 表示该张不限制宽高：

```python
"upMaxWH": [250, 100, 50, 40],
"upMaxCount": 999,  # 被忽略，实际最多 4 张
```

- 上面列表表示最多 4 张，宽高上限依次为 250、100、50、40。
- 序号按上传字段顺序匹配：`upImg1` 对应第 1 项，`upImg2` 对应第 2 项。
- 宽和高分别比较，任意一边超限就整批失败。

#### `upMaxCount`：单次最多张数

```python
"upMaxCount": 3,
```

- `0` 表示不限制张数，仅当 `upMaxWH` 为数字时生效；`upMaxWH` 为列表时由列表长度决定最多张数。
- 前端 `saveImgDimension` 配了几项就会提交几张，两边需要一致。

#### `uploadMaxSize`：单张大小上限

```python
"uploadMaxSize": 5,
```

- 单位是 MB，限制的是上传的裁剪结果，不是原始选图；`0` 表示不限制。
- 单张超限整批拒绝，不写任何文件。
- 与 `postMaxSize` 的区别：这里是单张业务校验，后者是整个 HTTP 请求的体积上限。

#### `cors`：跨域来源

```python
"cors": "https://www.example.com",
```

- 留空不输出 CORS 头（同源部署）。
- 填 `"*"` 或具体域名时，会输出跨域头并缓存 `OPTIONS` 预检；填具体域名时额外输出 `Vary: Origin`。
- 填具体域名时要与浏览器 `Origin` 完全一致，不要带尾斜杠。

#### `host`、`port`、`postMaxSize`：服务级参数

```python
"host": "127.0.0.1",
"port": 59527,
"postMaxSize": 50,
```

- `host` 改成 `"0.0.0.0"` 后手机或局域网设备可直接访问接口；默认只监听本机。
- `port` 可用 `python3 shearphoto.py 8081` 临时覆盖（仅影响手动直连，`npm run py-dev` 仍按配置文件端口启动）；要让前端一键启动也走新端口，需同步修改 `apps/shearphoto/appConfig.js` 的 `backend.port` 与 `shearphoto.config.py` 的 `port`。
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

## 4. 注意事项

1. **配置只改 `shearphoto.config.py`**：所有参数只从该文件读取，代码直接读配置值，没有兜底默认值；改完必须重启进程。
2. **端口互斥**：Python 默认 59527，和 PHP / Java / Node.js / Go / C# ASP.NET Core 冲突，同时只能启动一个。
3. **路径基准**：`saveDir` 原样使用、不做拼接，相对路径按进程工作目录（`server/python`）解析；`saveUrl` 原样使用、不补斜杠，要与之匹配。
4. **预览依赖静态映射**：接口只返回 `ImgUrl`，开发演示由 Vite 映射 `shearphoto_common` 静态资源；生产环境需自行配置静态目录或 CDN。
5. **整批失败**：校验先于写盘，任意一张不合格都不会留下部分文件。
6. **无第三方依赖**：接口本身只用标准库；业务需要数据库、Redis 等，自己 `pip install`，依赖写在你的部署环境里。
7. **不要在 JSON 前打印内容**：响应由 `shearphoto.py` 统一输出，业务里提前 `print` 出 JSON 会破坏响应（调试日志打到 stderr 更稳）。

## 5. 业务扩展（写你自己的逻辑）

只改 `shearphoto.py` 里 `class shearphoto` 最底部的两个方法，机器方法一律不动。

### 5.1 两个钩子

| 钩子 | 调用时机 | 典型用途 |
| --- | --- | --- |
| `before_save(self, fields, files)` | 校验通过、写盘之前 | 登录态、配额、内容审核、去重 |
| `after_save(self, fields, result)` | 全部写盘成功之后 | 入库、记账、发通知、生成缩略图 |

`fields` 是普通表单字段（`dict`），前端用 `extraParams` 或 `SendServer(postData)` 传的 `userid`、`token` 都在这里；同名取最后一个，与 PHP 的 `$_POST` 一致。

`files` 是本次文件的摘要，**不含图片字节**，可以直接打日志或入库：

```python
[{"index": 0, "size": 15995, "ext": "jpg", "width": 250, "height": 250}]
```

`result` 是已保存的文件，结构与接口返回一致：

```python
[{"ImgUrl": "/static/file/shearphoto_file/xxx.jpg", "ImgName": "xxx.jpg", "ImgWidth": 250, "ImgHeight": 250}]
```

### 5.2 返回值约定

`before_save`：

| 返回 / 行为 | 结果 |
| --- | --- |
| `True` 或 `None` | 继续保存（默认） |
| `False` | 整批拒绝，前端收到 `{"erro":"业务校验未通过"}` |
| `raise shearphotoerror("文案")` | 整批拒绝，前端收到你的文案 |
| 抛其它异常 | 整批拒绝，前端收到通用失败文案，堆栈进日志 |

以上三种拒绝方式，**磁盘上都不会产生本次的任何文件**。

`after_save`：没有返回值；抛错只记日志，图片已保存、响应照常返回。需要"入库失败就撤销上传"，请把校验放到 `before_save`。

### 5.3 示例

```python
class MyPhoto(shearphoto):
    def before_save(self, fields, files):
        user = db.find_user(fields.get("userid"))
        if not user:
            raise shearphotoerror("登录状态已失效，请重新登录")
        if user["remaining"] < len(files):
            return False
        for file in files:
            if file["width"] < 50:
                raise shearphotoerror("第%d张图片太小" % (file["index"] + 1))
        return True

    def after_save(self, fields, result):
        db.insert_files(fields.get("userid"), result)
        db.decrease_quota(fields.get("userid"), len(result))
```

不继承也行：直接改 `shearphoto` 里两个方法的实现（升级时会被覆盖，记得先备份）。

### 5.4 三条硬规则

1. 不要在钩子里 `print` 出 JSON —— 响应由 HTTP 层统一发送。
2. 不要改 `result` 里的字段名 —— 前端按 `ImgUrl` / `ImgName` / `ImgWidth` / `ImgHeight` 取值。
3. 钩子里的异常要分清：想给用户看文案就抛 `shearphotoerror`，内部错误直接让异常冒出去（会记日志、返回通用文案）。

## 6. 复制进你自己的框架

`shearphoto.py` 只有两个类（`shearphotoerror` + `shearphoto`），底部入口有 `if __name__ == "__main__"` 保护，`import` 不会启动服务。复制 `shearphoto.py` 进你的项目，或者只把这两个类粘过去，再传自己的配置字典即可。

### 6.1 继承后在子类里写业务

```python
from shearphoto import shearphoto, shearphotoerror

# 直接复制 shearphoto.config.py 里的完整 CONFIG，再改 saveDir / saveUrl
# 代码不设兜底默认值，下面所有键都必须保留
CONFIG = {
    "saveDir": "/abs/path",
    "saveUrl": "/uploads/",
    "proportional": [1, 0.75],
    "proportionalTolerance": "auto",
    "imageTypes": ["jpg", "png", "gif"],
    "upMaxWH": 250,
    "upMaxCount": 3,
    "uploadMaxSize": 5,
    "cors": "",
    "port": 59527,
    "host": "127.0.0.1",
    "postMaxSize": 50
}

class MyPhoto(shearphoto):
    def before_save(self, fields, files):
        if not fields.get("userid"):
            raise shearphotoerror("请先登录")
        return True

    def after_save(self, fields, result):
        db.insert_files(fields.get("userid"), result)
```

Flask：

```python
from flask import request, jsonify

@app.post("/api/shearphoto")
def upload():
    try:
        result = MyPhoto(CONFIG).handle_upload(request.get_data(), request.content_type)
        return jsonify(result)
    except shearphotoerror as error:
        return jsonify({"erro": str(error)})
```

FastAPI / Django 一样，把 `request.body`、`request.META.get("CONTENT_TYPE", "")` 传给 `handle_upload(body, content_type)` 即可。

### 6.2 自己控制流程

```python
photo = shearphoto(CONFIG)

uploads, fields, has_fields = photo._parse_form(body, content_type)
checked = photo.validate(uploads)      # 只校验，磁盘上不会有文件
result = photo.save(checked)           # 通过后才落盘
```

或者一步到位：`photo.handle_upload(body, content_type)`，内部会跑完整的钩子流程。

### 6.3 复制时注意

- `saveDir` 原样使用、不做拼接，相对路径按进程工作目录算；换项目或目录层级变化时，建议直接写**绝对路径**。
- `saveUrl` 填你自己的静态目录或 CDN 前缀，必须是浏览器能直接访问的完整地址。
- `shearphoto.py` 顶部用按路径加载的方式读取 `shearphoto.config.py`；你的项目没有这个文件时，改成自己的配置来源，或者只复制两个类。
- 类名就叫 `shearphoto`、异常类叫 `shearphotoerror`，避免和你项目里的类重名。

## 7. 相关文档

- [根参数手册](../../../README.md)
- [根官方开发手册](../../../官方开发手册.html)
- [后端接口文档索引](../../../README.md#后端接口文档)
