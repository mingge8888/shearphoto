# ShearPhoto Python 后端

独立的上传校验与保存接口，只依赖 Python 3.8+ 标准库，不需要安装任何第三方包。

校验顺序：数量 → 大小 → 真实格式 → 宽高 → 比例 → 原样保存。任意一张不合格整批拒绝，不保存部分文件。

运行逻辑与 PHP 版 `shearphoto.php` 一致，接口地址与 Java 版一致。

## 运行

需要系统已安装 Python 3.8+（或用 `PYTHON_BIN` 指定可执行文件）。

从项目根目录执行，会同时启动前端（5173）和 Python 接口（8080）：

```bash
npm run py-dev
# 或
npm run python-dev
```

只启动接口：

```bash
cd shearphoto_common/server/python
python3 server.py          # 端口取 config.py 的 port
python3 server.py 8080     # 用参数覆盖端口
```

默认端口 `8080`，接口：

```text
POST http://127.0.0.1:8080/api/shearphoto
```

前端把 `uploadUrl` 指到上面的地址即可。

> Java 版和 Python 版共用 `/api/shearphoto` 与 8080 端口，同一时间只能启动其中一个。

## 配置：只改 config.py

Python 后端只有一处配置需要修改：

```text
shearphoto_common/server/python/config.py
```

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `saveDir` | `file/shearphoto_file` | 截图保存目录；相对路径按 `shearphoto_common` 解析 |
| `saveUrl` | `file/shearphoto_file/` | 返回给前端的图片 URL 前缀，由前端 `relativeUrl` 拼接 |
| `proportional` | `[1, 0.75]` | 允许的比例；支持 `1`、`0.75`、`"3/4"`；`False` / `0` 不校验 |
| `proportionalTolerance` | `auto` | 比例容差：`auto` 自动；`0` 严格；数字为固定像素容差 |
| `imageTypes` | `["jpg", "png", "gif"]` | 允许的图片类型 |
| `upMaxWH` | `250` | 宽高限制，默认统一上限 250；也支持列表按张限制 |
| `upMaxCount` | `3` | 单次最多张数；仅 `upMaxWH` 为数字时生效；`0` 不限制 |
| `uploadMaxSize` | `5` | 单张输出图大小上限（MB） |
| `cors` | 空 | 跨域时填写前端域名；留空不输出 CORS 头 |
| `port` | `8080` | 接口监听端口（Python 版独有） |
| `host` | `127.0.0.1` | 接口监听地址；局域网直接访问接口时改成 `0.0.0.0` |
| `postMaxSize` | `50` | 单次请求总体积上限（MB），相当于 php.ini 的 `post_max_size`；`0` 不限制 |

### `upMaxWH` 两种写法

```python
# 数字：所有图片宽高统一不超过 250，最多张数看 upMaxCount
"upMaxWH": 250,

# 列表：第 N 项对应第 N 张，列表长度即最多张数，upMaxCount 忽略
"upMaxWH": [250, 100, 50],
```

`0` 表示不限制：`"upMaxWH": 0` 不限宽高，`"upMaxCount": 0` 不限张数。

## 行为说明

- 接收字段：`upImg`、`upImg[]`、`upImg1~N`，序号用于匹配列表写法的 `upMaxWH`；空槽位自动跳过；
- 真实格式只按文件内容识别（jpg / png / gif / webp），不看扩展名和提交时声明的类型；
- 保存目录不存在时会自动递归创建，需要进程有写权限；
- 原样保存，不解码、不压缩、不缩放、不加水印、不转格式，GIF 动画原样保留；
- 返回结构：`[{ "ImgUrl", "ImgName", "ImgWidth", "ImgHeight" }]`；
- 失败返回：`{ "erro": "错误信息" }`，HTTP 200。
