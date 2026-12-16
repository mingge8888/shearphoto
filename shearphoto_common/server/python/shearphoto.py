# -*- coding: utf-8 -*-
"""
ShearPhoto 3.0 正式版 - Python 后端（单文件版）
作者：明哥（大头仔）· 联系QQ：399195513 · 版权所有 © 2026 ShearPhoto
许可证：MIT

════════════════════════════════════════════════════════════════════════════
 ╔══════════════════════════════════════════════════════════════════════╗
 ║  业务逻辑写在 class ShearPhoto 最底部的两个方法：                      ║
 ║      before_save(fields, files)    存图之前，可以整批拒绝             ║
 ║      after_save(fields, result)    存好之后，入库、记账、发通知       ║
 ║  一路滚到类底部的「业 务 逻 辑 区」，就是你要改的地方。                ║
 ╚══════════════════════════════════════════════════════════════════════╝

 这个文件从上到下就三块：
     1. 异常类（1 行，不用管）
     2. class ShearPhoto —— 校验、存图、HTTP 的机器 + 你的业务方法
     3. 最底下入口 —— if __name__ == "__main__": 里面两行，下面没有任何代码

 配置仍然在同目录 shearphoto.config.py，只放参数，不放业务。
 只依赖 Python 标准库，不需要 pip install。
════════════════════════════════════════════════════════════════════════════
"""

import importlib.util
import json
import math
import os
import random
import re
import sys
import traceback
import uuid
from email.parser import BytesHeaderParser
from email.utils import collapse_rfc2231_value
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qsl

# 配置文件带点号，不能直接 import，这里按文件路径加载一次
_CONFIG_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "shearphoto.config.py"
)
_CONFIG_SPEC = importlib.util.spec_from_file_location("shearphoto_config", _CONFIG_PATH)
if _CONFIG_SPEC is None or _CONFIG_SPEC.loader is None:
    raise RuntimeError("找不到配置文件 shearphoto.config.py")
_CONFIG_MODULE = importlib.util.module_from_spec(_CONFIG_SPEC)
_CONFIG_SPEC.loader.exec_module(_CONFIG_MODULE)
CONFIG = _CONFIG_MODULE.CONFIG

API_PATH = "/api/shearphoto"
POST_MAX_MESSAGE = "上传数据超过 postMaxSize 限制，请调整 shearphoto.config.py"

# 真正允许通过校验的格式
SUPPORTED_TYPES = frozenset(("jpg", "png", "gif", "webp"))

# JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC）
JPEG_SOF_MARKERS = frozenset((
    0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
    0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF
))

# 上传错误码对应的提示；本服务里只有"请求体被截断"会出现
UPLOAD_ERRORS = {3: "文件只有部分被上传"}

# 兼容 upImg1、upImg2……upImgN 的分开字段写法
NUMBERED_FIELD = re.compile(r"^upImg([1-9][0-9]*)$")


class ShearPhotoError(Exception):
    """业务错误：统一返回 HTTP 200 + {"erro": "..."}。"""


class ShearPhoto(object):
    """图片上传校验与保存，一个类装下 HTTP、校验、存图和你的业务逻辑。"""

    class _Handler(BaseHTTPRequestHandler):
        """HTTP 适配：只暴露 POST /api/shearphoto，与 Java 版接口地址一致。"""

        server_version = "ShearPhotoPython/3.0"
        protocol_version = "HTTP/1.1"

        def do_POST(self):
            self._dispatch()

        def do_GET(self):
            self._dispatch()

        def do_OPTIONS(self):
            self._dispatch()

        def _dispatch(self):
            service = self.server.service
            try:
                # 跨域配置：cors 留空表示同源部署，不输出任何 CORS 头
                if self.command == "OPTIONS" and service.cors:
                    self._send_no_content()
                    return
                path = self.path.split("?")[0]
                if path != API_PATH:
                    self._send_json({"erro": "接口不存在：" + path}, 404)
                    return

                # 仅探测后端环境：GET 直接返回名称，不读请求体、不写文件、不产生上传日志
                if self.command == "GET":
                    self._send_json({"backend": "python", "name": "Python"})
                    return

                body = self._read_body(service.post_max_bytes)
                uploads, fields, has_fields = service._parse_form(
                    body, self.headers.get("Content-Type") or ""
                )
                # 与 PHP 的 checkPostSize 一致：请求体带长度却解析不出任何字段，按数据被截断处理
                if not has_fields and self._content_length() > 0:
                    raise ShearPhotoError(POST_MAX_MESSAGE)

                result = service._process(uploads, fields)
                self._send_json(result)
            except ShearPhotoError as error:
                self._send_json({"erro": str(error)})
            except Exception:
                traceback.print_exc()
                self._send_json({"erro": "服务器处理失败，请查看后端日志"})

        def _read_body(self, limit):
            """读取请求体；超过 limit 字节直接报错（limit <= 0 表示不限制）。"""
            if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
                data = self._read_chunked()
            else:
                length = self._content_length()
                if limit > 0 and length > limit:
                    self.close_connection = True
                    raise ShearPhotoError(POST_MAX_MESSAGE)
                data = self.rfile.read(length) if length > 0 else b""
            if limit > 0 and len(data) > limit:
                self.close_connection = True
                raise ShearPhotoError(POST_MAX_MESSAGE)
            return data

        def _read_chunked(self):
            """读取 Transfer-Encoding: chunked 的请求体；没读到结束块时按截断处理。"""
            chunks = []
            while True:
                line = self.rfile.readline()
                if not line:
                    return b"".join(chunks)
                try:
                    size = int(line.split(b";", 1)[0].strip(), 16)
                except ValueError:
                    return b"".join(chunks)
                if size == 0:
                    # 读完结尾的空行和 trailer
                    while True:
                        trailer = self.rfile.readline()
                        if not trailer or trailer in (b"\r\n", b"\n"):
                            break
                    return b"".join(chunks)
                chunk = self.rfile.read(size)
                if len(chunk) < size:
                    return b"".join(chunks) + chunk
                chunks.append(chunk)
                self.rfile.read(2)

        def _content_length(self):
            try:
                return max(0, int(self.headers.get("Content-Length") or 0))
            except ValueError:
                return 0

        def _cors_headers(self):
            cors = self.server.service.cors
            if not cors:
                return []
            headers = [
                ("Access-Control-Allow-Origin", cors),
                ("Access-Control-Allow-Methods", "POST, OPTIONS"),
                ("Access-Control-Allow-Headers", "Content-Type"),
                # 缓存预检结果，减少跨域请求的 OPTIONS 次数
                ("Access-Control-Max-Age", "86400")
            ]
            if cors != "*":
                headers.append(("Vary", "Origin"))
            return headers

        def _send_json(self, payload, status=200):
            """所有错误也使用 HTTP 200 + erro 字段，前端只需判断 erro 是否存在。"""
            body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            try:
                self.send_response(status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                for name, value in self._cors_headers():
                    self.send_header(name, value)
                self.end_headers()
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

        def _send_no_content(self):
            try:
                self.send_response(204)
                for name, value in self._cors_headers():
                    self.send_header(name, value)
                self.end_headers()
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

    class _Server(ThreadingHTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    def __init__(self, config):
        self.config = config

    def _init(self):
        """启动时把配置一次性解析完，请求过程中不再重复计算。"""
        self.host = self._config_text("host")
        self.save_dir = self._resolve_save_dir()
        self.url_base = self._resolve_save_url()
        self.cors = self._config_text("cors")
        self.max_size_mb = int(self._config("uploadMaxSize"))
        self.post_max_bytes = int(self._config("postMaxSize")) * 1024 * 1024
        self.rule = self._upload_rule()
        self.proportions = self._proportions()
        self.allowed = self._allowed_image_types()
        self.fixed_tolerance = self._fixed_tolerance()

    def handle(self):
        """入口：建 HTTP 服务并开始监听。底部 __main__ 里调的就是这里。"""
        try:
            self._init()
            raw_port = sys.argv[1] if len(sys.argv) > 1 else self._config("port")
            port = self._php_int(raw_port)
        except ShearPhotoError as error:
            print("[python] 启动失败：" + str(error))
            sys.exit(1)

        if port < 1 or port > 65535:
            print("[python] 端口无效：" + str(raw_port))
            sys.exit(1)
        host = self.host

        server = self._Server((host, port), self._Handler)
        server.service = self
        print("[python] 接口服务已启动：http://%s:%d%s" % (host, port, API_PATH), flush=True)
        print("[python] 业务逻辑写在这里：%s 类底部的 before_save / after_save" % os.path.abspath(__file__), flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            server.server_close()

    # ── 以下都是机器，新手不用改 ──────────────────────────────────────────

    def _process(self, uploads, fields):
        """校验 -> 业务前置 -> 保存 -> 业务后置。"""
        checked = self.validate(uploads)

        # 业务前置：返回 False 或抛 ShearPhotoError 就整批拒绝，一张都不存
        accepted = self.before_save(fields=fields, files=self.describe(checked))
        if accepted is False:
            raise ShearPhotoError("业务校验未通过")

        result = self.save(checked)

        # 业务后置：抛错只记日志，图片已经存好，响应照常返回
        try:
            self.after_save(fields=fields, result=result)
        except Exception:
            print("[python] after_save 失败，图片已保存：", file=sys.stderr, flush=True)
            traceback.print_exc()
        return result

    def handle_upload(self, body, content_type):
        """框架里用：给请求体和 Content-Type，返回接口结果，不启动 HTTP 服务。"""
        if not self.save_dir:
            self._init()
        uploads, fields, _has_fields = self._parse_form(body, content_type)
        return self._process(uploads, fields)

    def validate(self, uploads):
        """全部校验，不写文件；任意一张不合格抛 ShearPhotoError。"""
        if not uploads:
            raise ShearPhotoError("没有接收到上传文件，请至少上传 1 张图片")
        rule = self.rule
        if rule["maxCount"] > 0 and len(uploads) > rule["maxCount"]:
            raise ShearPhotoError(
                "最多只能上传 %d 张图片，本次上传了 %d 张" % (rule["maxCount"], len(uploads))
            )
        checked = []
        for upload in uploads:
            limit = self._limit_for(rule, upload["index"])
            checked.append({"upload": upload, "info": self._validate_file(upload, limit)})
        return checked

    def _limit_for(self, rule, index):
        """第 index 张图的宽高上限：数字写法统一，数组写法按序号取，缺项直接报错。"""
        if rule["uniform"]:
            return rule["limit"]
        limits = rule["limits"]
        if index < 0 or index >= len(limits):
            self._file_error(index, "没有配置宽高限制")
        return limits[index]

    def describe(self, checked):
        """给业务层看的摘要：不含图片字节，可以安全打日志或入库。"""
        result = []
        for item in checked:
            result.append({
                "index": item["upload"]["index"],
                "size": len(item["upload"]["data"]),
                "ext": item["info"]["ext"],
                "width": item["info"]["width"],
                "height": item["info"]["height"]
            })
        return result

    def save(self, checked):
        """全部校验通过后再落盘；任意一张写失败会清掉本批已写文件。"""
        self._prepare_dir()
        result = []
        written = []
        try:
            for item in checked:
                result.append(self._save_file(item["upload"], item["info"], written))
        except ShearPhotoError:
            # 任何一张写盘失败都清理本批已写文件，避免留下半批结果
            for target in written:
                try:
                    os.remove(target)
                except OSError:
                    pass
            raise
        return result

    def _file_error(self, index, message):
        """统一输出单张图片错误：第几张图片 + 具体原因。"""
        raise ShearPhotoError("第%d张图片：%s" % (index + 1, message))

    def _validate_file(self, upload, limit):
        """校验单张图片：上传状态、大小、真实格式、宽高、比例。"""
        index = upload["index"]
        if upload["error"]:
            self._file_error(index, UPLOAD_ERRORS.get(upload["error"], "上传失败"))
        size = len(upload["data"])
        if size <= 0:
            self._file_error(index, "文件大小为 0，请重新选择图片")
        if self.max_size_mb > 0 and size > self.max_size_mb * 1024 * 1024:
            self._file_error(index, "单张大小不能超过 %dMB" % self.max_size_mb)
        info = self._read_image_info(upload["data"])
        if info is None:
            self._file_error(index, "无法识别，请上传有效的图片文件")
        if info["ext"] not in self.allowed:
            self._file_error(index, "图片类型与后端设置不符")
        if limit > 0 and (info["width"] > limit or info["height"] > limit):
            self._file_error(
                index,
                "宽和高不能超过 %dpx（当前 %dx%d），请检查前端 outputSizes 是否与后端 upMaxWH 一致"
                % (limit, info["width"], info["height"])
            )
        if self.proportions:
            tolerance = self.fixed_tolerance
            if tolerance is None:
                # auto 分三档：
                # 1. 至少 0.5px，容纳整数像素四舍五入；
                # 2. 输出大于等于 50px 时放宽到 1px，容纳宽高分别取整造成的 1px 差异；
                # 3. 大图保留 1% 容差
                tolerance = max(0.5, info["height"] * 0.01)
                if max(info["width"], info["height"]) >= 50:
                    tolerance = max(1, tolerance)
            # 多个比例时，任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
            for proportion in self.proportions:
                if abs(info["width"] - info["height"] * proportion) <= tolerance + 1e-9:
                    break
            else:
                self._file_error(index, "与后端绑定的比例不一致")
        return info

    def _save_file(self, upload, info, written):
        """原样保存上传文件，不做任何图像处理。"""
        name = "shearphoto_%s_%d_%d.%s" % (
            uuid.uuid4().hex, random.randint(100, 999), upload["index"] + 1, info["ext"]
        )
        target = os.path.join(self.save_dir, name)
        # 先登记目标路径：写入失败时也能把可能生成的半截文件清掉
        written.append(target)
        try:
            with open(target, "wb") as handle:
                handle.write(upload["data"])
        except OSError:
            self._file_error(upload["index"], "保存失败，请检查目录权限")
        return {
            "ImgUrl": self.url_base + name,
            "ImgName": name,
            "ImgWidth": info["width"],
            "ImgHeight": info["height"]
        }

    def _prepare_dir(self):
        """目录不存在就递归创建，创建不了或不可写时给明确原因。"""
        # 路径被文件占用时直接提示，避免创建目录报一个含糊的错误
        if os.path.exists(self.save_dir) and not os.path.isdir(self.save_dir):
            raise ShearPhotoError("截图目录路径被文件占用，请检查 saveDir 配置")
        # 递归创建，支持 uploads/2026/12 这类多级目录
        if not os.path.isdir(self.save_dir):
            try:
                os.makedirs(self.save_dir, 0o755, exist_ok=True)
            except OSError:
                traceback.print_exc()
            if not os.path.isdir(self.save_dir):
                raise ShearPhotoError("截图目录创建失败，请检查 saveDir 配置和目录权限")
        if not os.access(self.save_dir, os.W_OK):
            raise ShearPhotoError("截图目录不可写，请检查 saveDir 配置和目录权限")

    # ── multipart 解析：把请求体切成"文件段"和"普通字段" ──────────────────

    def _header_param(self, headers, key):
        """读取 Content-Disposition 里的参数；不存在返回 None。"""
        value = headers.get_param(key, header="content-disposition")
        if value is None:
            return None
        if isinstance(value, tuple):
            value = collapse_rfc2231_value(value)
        return value.strip() if isinstance(value, str) else str(value).strip()

    def _parse_boundary(self, content_type):
        """从 Content-Type 里取出 multipart 边界；不是 multipart 返回空字节串。"""
        if not content_type or "multipart/form-data" not in content_type.lower():
            return b""
        headers = BytesHeaderParser().parsebytes(
            b"Content-Type: " + content_type.encode("latin-1", "replace") + b"\r\n\r\n"
        )
        boundary = headers.get_param("boundary")
        if not boundary:
            return b""
        return boundary.encode("latin-1", "replace") if isinstance(boundary, str) else boundary

    def _parse_multipart(self, body, boundary):
        """
        解析 multipart/form-data。

        返回 (files, fields, has_fields)：
          files       文件字段列表 [(字段名, 文件名, 内容, 错误码)]，顺序与提交顺序一致
          fields      普通表单字段 {字段名: 字符串值}，同名取最后一个（同 PHP 的 $_POST）
          has_fields  请求体里是否有任何 form 段，用于判断请求体是否被截断
        """
        delimiter = b"--" + boundary
        files = []
        fields = {}
        has_fields = False
        chunks = body.split(delimiter)[1:]
        for position, chunk in enumerate(chunks):
            if chunk[:2] == b"--":
                break
            # 没有结束边界时，最后一段就是没传完的那一段
            error = 3 if position == len(chunks) - 1 else 0
            if chunk[:2] == b"\r\n":
                chunk = chunk[2:]
            elif chunk[:1] == b"\n":
                chunk = chunk[1:]
            if not error:
                if chunk[-2:] == b"\r\n":
                    chunk = chunk[:-2]
                elif chunk[-1:] == b"\n":
                    chunk = chunk[:-1]
            head, separator, data = chunk.partition(b"\r\n\r\n")
            if not separator:
                head, separator, data = chunk.partition(b"\n\n")
                if not separator:
                    continue
            headers = BytesHeaderParser().parsebytes(head + b"\r\n\r\n")
            if not headers.get("Content-Disposition"):
                continue
            has_fields = True
            name = self._header_param(headers, "name") or ""
            filename = self._header_param(headers, "filename")
            if filename is None:
                # 普通字段保留下来交给业务使用
                fields[name] = data.decode("utf-8", "replace")
                continue
            files.append((name, filename, data, error))
        return files, fields, has_fields

    def _collect_uploads(self, files):
        """
        收集上传文件：支持 upImg、upImg[]、upImg1~N。

        每个文件保留原始序号，用于匹配 upMaxWH 对应项；空 filename 的槽位直接跳过。
        """
        entries = []
        direct = [part for part in files if part[0] in ("upImg", "upImg[]")]
        if direct:
            for index, part in enumerate(direct):
                entries.append((index, part[1], part[2], part[3]))
        else:
            numbered = {}
            for name, filename, data, error in files:
                matched = NUMBERED_FIELD.match(name)
                if matched:
                    index = int(matched.group(1)) - 1
                    numbered[index] = (index, filename, data, error)
            entries = [numbered[key] for key in sorted(numbered)]

        uploads = []
        for index, filename, data, error in entries:
            # 空 filename 的槽位（没选文件）直接跳过，方便前端固定传 3 个字段
            if filename == "":
                continue
            uploads.append({"index": index, "data": data, "error": error})
        return uploads

    def _parse_form(self, body, content_type):
        """按 Content-Type 解析请求体，返回 (uploads, fields, has_fields)。"""
        boundary = self._parse_boundary(content_type)
        if boundary:
            files, fields, has_fields = self._parse_multipart(body, boundary)
            return self._collect_uploads(files), fields, has_fields
        if "application/x-www-form-urlencoded" in (content_type or "").lower():
            fields = dict(parse_qsl(body.decode("utf-8", "replace"), keep_blank_values=True))
            return [], fields, bool(fields)
        return [], {}, False

    # ── 图片头识别：只认文件内容，不看扩展名和提交时声明的 MIME ───────────

    def _read_image_info(self, data):
        """按文件内容识别真实格式和宽高；无法识别返回 None。"""
        if data[:8] == b"\x89PNG\r\n\x1a\n":
            size = self._png_size(data)
            ext = "png"
        elif data[:6] in (b"GIF87a", b"GIF89a"):
            size = self._gif_size(data)
            ext = "gif"
        elif data[:2] == b"\xff\xd8":
            size = self._jpeg_size(data)
            ext = "jpg"
        elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            size = self._webp_size(data)
            ext = "webp"
        elif self._is_other_image(data):
            # 是图片但类型不在允许列表，ext 留空，校验时按"图片类型与后端设置不符"拒绝
            return {"width": 0, "height": 0, "ext": ""}
        else:
            return None
        if size is None:
            return None
        width, height = size
        if width < 1 or height < 1:
            return None
        return {"width": width, "height": height, "ext": ext}

    def _png_size(self, data):
        if len(data) < 24 or data[8:12] != b"\x00\x00\x00\x0d" or data[12:16] != b"IHDR":
            return None
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")

    def _gif_size(self, data):
        if len(data) < 10:
            return None
        return int.from_bytes(data[6:8], "little"), int.from_bytes(data[8:10], "little")

    def _jpeg_size(self, data):
        length = len(data)
        position = 2
        while position + 4 <= length:
            if data[position] != 0xFF:
                position += 1
                continue
            marker = data[position + 1]
            if marker == 0xFF:
                position += 1
                continue
            if marker == 0xD8 or marker == 0x01 or 0xD0 <= marker <= 0xD7:
                position += 2
                continue
            if marker == 0xDA:
                # 扫描数据之前没有帧头，不是有效的 JPEG
                return None
            segment = int.from_bytes(data[position + 2:position + 4], "big")
            if segment < 2:
                return None
            if marker in JPEG_SOF_MARKERS:
                if position + 9 > length:
                    return None
                height = int.from_bytes(data[position + 5:position + 7], "big")
                width = int.from_bytes(data[position + 7:position + 9], "big")
                return width, height
            position += 2 + segment
        return None

    def _webp_size(self, data):
        chunk = data[12:16]
        if chunk == b"VP8 ":
            if len(data) < 30 or data[23:26] != b"\x9d\x01\x2a":
                return None
            width = int.from_bytes(data[26:28], "little") & 0x3FFF
            height = int.from_bytes(data[28:30], "little") & 0x3FFF
            return width, height
        if chunk == b"VP8L":
            if len(data) < 25 or data[20] != 0x2F:
                return None
            bits = int.from_bytes(data[21:25], "little")
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
        if chunk == b"VP8X":
            if len(data) < 30:
                return None
            return (
                int.from_bytes(data[24:27], "little") + 1,
                int.from_bytes(data[27:30], "little") + 1
            )
        return None

    def _is_other_image(self, data):
        """
        PHP 的 getimagesize 还能识别这些真实图片格式，但它们不在允许列表里。
        只需要认出"是图片"，宽高不解析，校验时会在类型这一步被拒绝，
        这样错误提示是"图片类型与后端设置不符"而不是"无法识别"。
        """
        if data[:2] == b"BM" or data[:4] == b"\x00\x00\x01\x00":
            return True
        if data[:4] in (b"II*\x00", b"MM\x00*", b"8BPS"):
            return True
        if data[:3] in (b"FWS", b"CWS"):
            return True
        if data[:7] == b"#define":
            return True
        if data[4:8] == b"jP  ":
            return True
        if data[4:8] == b"ftyp" and data[8:12] in (
            b"avif", b"avis", b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1"
        ):
            return True
        return False

    # ── 配置解析：把 shearphoto.config.py 变成运行时能用的值 ─────────────────────────

    def _config(self, key):
        """读取配置项：默认参数只写在 shearphoto.config.py 里，代码不兜底，缺哪项直接报错。"""
        if key not in self.config:
            raise ShearPhotoError("请先在 shearphoto.config.py 中配置 " + key)
        return self.config[key]

    def _config_text(self, key):
        """读取字符串配置项并去掉首尾空白。"""
        value = self._config(key)
        return "" if value is None else str(value).strip()

    def _is_numeric(self, value):
        """对应 PHP 的 is_numeric：数字或纯数字字符串。"""
        if isinstance(value, bool):
            return False
        if isinstance(value, (int, float)):
            return math.isfinite(value)
        if not isinstance(value, str):
            return False
        try:
            return math.isfinite(float(value.strip()))
        except ValueError:
            return False

    def _php_int(self, value):
        """对应 PHP 的 (int) 转换：数字字符串截断取整，非法值返回 0。"""
        if isinstance(value, bool):
            return int(value)
        if isinstance(value, int):
            return value
        if isinstance(value, float):
            return int(value) if math.isfinite(value) else 0
        try:
            number = float(str(value).strip())
        except (TypeError, ValueError):
            return 0
        return int(number) if math.isfinite(number) else 0

    def _parse_proportion(self, value):
        """单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 None。"""
        if not isinstance(value, (str, int, float)) or isinstance(value, bool):
            return None
        text = str(value).strip()
        slash = text.find("/")
        if slash != -1:
            left = text[:slash].strip()
            right = text[slash + 1:].strip()
            if not self._is_numeric(left) or not self._is_numeric(right):
                return None
            left_number = float(left)
            right_number = float(right)
            if left_number <= 0 or right_number <= 0:
                return None
            number = left_number / right_number
        elif self._is_numeric(text):
            number = float(text)
        else:
            return None
        return number if math.isfinite(number) and number > 0 else None

    def _resolve_save_dir(self):
        """保存目录：原样使用，主程序不做任何拼接；相对路径按进程工作目录解析。"""
        directory = self._config_text("saveDir")
        if not directory:
            raise ShearPhotoError("请先在 shearphoto.config.py 中配置 saveDir")
        return directory

    def _resolve_save_url(self):
        """返回给前端的图片 URL 前缀：原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址。"""
        url = self._config_text("saveUrl")
        if not url:
            raise ShearPhotoError("请先在 shearphoto.config.py 中配置 saveUrl")
        return url

    def _upload_rule(self):
        """
        读取上传规则：

        - upMaxWH 为列表时，第 N 项对应第 N 张的宽高上限，列表长度即最多张数，upMaxCount 忽略；
        - upMaxWH 为数字时，所有图片宽高统一限制为该数字，最多张数由 upMaxCount 控制（0 不限制）。
        """
        value = self._config("upMaxWH")
        if isinstance(value, (list, tuple)):
            limits = [max(0, int(item)) for item in value]
            return {"uniform": False, "limit": 0, "limits": limits, "maxCount": len(limits)}
        return {
            "uniform": True,
            "limit": max(0, int(value)),
            "limits": [],
            "maxCount": max(0, int(self._config("upMaxCount")))
        }

    def _proportions(self):
        """截图比例列表：支持单个值或列表；列表时每张图片符合任意一项即可；空列表表示不校验比例。"""
        value = self._config("proportional")
        items = value if isinstance(value, (list, tuple)) else [value]
        result = []
        for item in items:
            number = self._parse_proportion(item)
            # 跳过非法项并去重，避免报错信息里出现重复比例
            if number is not None and number not in result:
                result.append(number)
        return result

    def _fixed_tolerance(self):
        """比例容差：auto 走自动规则，数字表示固定像素容差。"""
        value = self._config("proportionalTolerance")
        if isinstance(value, str) and value.strip() == "auto":
            return None
        if self._is_numeric(value):
            number = float(value)
            if math.isfinite(number) and number >= 0:
                return number
        return None

    def _allowed_image_types(self):
        """读取允许的图片类型，仅以 imageTypes 为准；jpeg / jpe / jfif 统一成 jpg。"""
        value = self._config("imageTypes")
        if not isinstance(value, (list, tuple)):
            value = []
        allowed = set()
        for item in value:
            name = str(item).strip().lower().lstrip(".")
            if name in ("jpeg", "jpe", "jfif"):
                name = "jpg"
            if name in SUPPORTED_TYPES:
                allowed.add(name)
        return allowed

    # ══════════════════════════════════════════════════════════════════════
    #   业 务 逻 辑 区（类的底部，只改下面两个方法）
    # ══════════════════════════════════════════════════════════════════════

    # ──────────────────────────────────────────────────────────────────────
    #                          接 口 说 明
    # ----------------------------------------------------------------------
    # 接收（POST multipart/form-data）
    #   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
    #   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
    #
    # 成功：HTTP 200，返回数组，顺序与上传一致
    #   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
    #   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
    #
    # 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
    #   校验不通过不会写入任何文件
    # ──────────────────────────────────────────────────────────────────────

    # ┌──────────────────────────────────────────────────────────────────┐
    # │  业 务 逻 辑 ①：存图之前检查                                        │
    # │                                                                  │
    # │  fields  就是前端提交的业务参数：userid、token 这些表单字段         │
    # │  files   本次每张图的摘要：index、size、ext、width、height          │
    # │                                                                  │
    # │  返回 True 或什么都不返回（None）→ 继续存                          │
    # │  返回 False                       → 整批拒绝，前端：业务校验未通过  │
    # │  抛 ShearPhotoError("文案")       → 整批拒绝，前端看到你的文案     │
    # │                                                                  │
    # │  上面三种拒绝，磁盘上都不会产生文件。                              │
    # └──────────────────────────────────────────────────────────────────┘
    def before_save(self, fields, files):
        """写盘之前调用；返回 False 或抛出 ShearPhotoError 都会整批拒绝，且不产生任何文件。"""
        # ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

        # 例：没登录就别传
        # if not fields.get("userid"):
        #     raise ShearPhotoError("请先登录")
        #
        # 例：配额不够就拒绝
        # if user["remaining"] < len(files):
        #     return False

        return True

    # ──────────────────────────────────────────────────────────────────────
    #                          接 口 说 明
    # ----------------------------------------------------------------------
    # 接收（POST multipart/form-data）
    #   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
    #   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
    #
    # 成功：HTTP 200，返回数组，顺序与上传一致
    #   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
    #   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
    #
    # 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
    #   校验不通过不会写入任何文件
    # ──────────────────────────────────────────────────────────────────────

    # ┌──────────────────────────────────────────────────────────────────┐
    # │  业 务 逻 辑 ②：全部存好之后做事                                    │
    # │                                                                  │
    # │  fields  同上                                                      │
    # │  result  已保存的文件：                                            │
    # │           [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]      │
    # │                                                                  │
    # │  没有返回值；这里抛错只记日志，图片已经存好、前端照常收到结果。      │
    # │  需要"入库失败就撤销上传"，请把检查放到 before_save。               │
    # └──────────────────────────────────────────────────────────────────┘
    def after_save(self, fields, result):
        """全部写盘成功之后调用；这里抛错只记日志，不影响本次响应。"""
        # ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

        # 例：把地址写进数据库
        # db.insert_files(fields.get("userid"), result)
        pass


if __name__ == "__main__":
    shear_photo = ShearPhoto(CONFIG)
    shear_photo.handle()
