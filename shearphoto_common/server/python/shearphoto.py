# -*- coding: utf-8 -*-
"""
shearphoto 3.0 正式版 - Python 后端（单文件版）
作者：明哥（大头仔）· 联系QQ：399195513 · 版权所有 © 2026 shearphoto
许可证：MIT

文件从上到下只有三块：
  1. shearphotoerror：业务异常，抛出后前端收到 {"erro": "..."} 文案
  2. class shearphoto：HTTP、校验、保存 + 类底部的 before_save / after_save 业务方法
  3. 文件最后两行入口：if __name__ == "__main__" 创建实例并启动服务

配置在同目录 shearphoto.config.py（只放参数）。
只依赖 Python 3.8+ 标准库，不需要 pip install。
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

# 路由表：请求方法 + 接口地址 -> HTTP 适配层里的处理方法；没登记的组合统一按接口不存在回应
ROUTES = {
    "GET " + API_PATH: "_probe",
    "POST " + API_PATH: "_upload",
}

POST_MAX_MESSAGE = "上传数据超过 postMaxSize 限制，请调整 shearphoto.config.py"

# 允许通过校验的图片类型
SUPPORTED_TYPES = frozenset(("jpg", "png", "gif", "webp"))

# JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC）
JPEG_SOF_MARKERS = frozenset((
    0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
    0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF
))

# 本服务解析 multipart 时只会上报错误码 3（请求体被截断）
UPLOAD_ERRORS = {3: "文件只有部分被上传"}

# 兼容 upImg1、upImg2……upImgN 的分开字段写法
NUMBERED_FIELD = re.compile(r"^upImg([1-9][0-9]*)$")


class shearphotoerror(Exception):
    """业务错误：统一返回 HTTP 200 + {"erro": "..."}。"""


class shearphoto(object):
    """图片上传校验与保存，一个类装下 HTTP、校验、存图和业务逻辑。"""

    class _Handler(BaseHTTPRequestHandler):
        """HTTP 适配层：只处理 /api/shearphoto。"""

        server_version = "shearphoto/3.0"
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
                # OPTIONS 预检：配置了 cors 才处理，返回 204
                if self.command == "OPTIONS" and service.cors:
                    self._send_no_content()
                    return
                # 路由分发：地址与方法都查表，不在代码里逐个 if 判断
                path = self.path.split("?")[0]
                action = ROUTES.get(self.command + " " + path)
                if action is None:
                    self._send_json({"erro": "接口不存在：" + path}, 404)
                    return
                getattr(self, action)()
            except shearphotoerror as error:
                self._send_json({"erro": str(error)})
            except Exception:
                traceback.print_exc()
                self._send_json({"erro": "服务器处理失败，请查看后端日志"})

        def _probe(self):
            """环境探测：GET 直接返回后端名称，不读请求体、不写文件。"""
            self._send_json({"backend": "python", "name": "Python"})

        def _upload(self):
            """上传接口：传输 -> 校验 -> 业务前置 -> 落盘 -> 业务后置 -> 响应。"""
            service = self.server.service
            body = self._read_body(service.post_max_bytes)
            uploads, fields, has_fields = service._parse_form(
                body, self.headers.get("Content-Type") or ""
            )
            # 请求体非空却解析不出任何表单字段，按 postMaxSize 截断处理
            if not has_fields and body:
                raise shearphotoerror(POST_MAX_MESSAGE)
            self._send_json(service._process(uploads, fields))

        def _read_body(self, limit):
            """读取请求体；超过 limit 字节直接报错（limit <= 0 表示不限制）。"""
            if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
                return self._read_chunked(limit)
            length = self._content_length()
            if limit > 0 and length > limit:
                self.close_connection = True
                raise shearphotoerror(POST_MAX_MESSAGE)
            return self.rfile.read(length) if length > 0 else b""

        def _read_chunked(self, limit):
            """读取 Transfer-Encoding: chunked 请求体；边读边累计大小，超过 limit 立即中止。"""
            chunks = []
            total = 0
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
                    total += len(chunk)
                    if limit > 0 and total > limit:
                        self.close_connection = True
                        raise shearphotoerror(POST_MAX_MESSAGE)
                    chunks.append(chunk)
                    return b"".join(chunks)
                total += size
                if limit > 0 and total > limit:
                    self.close_connection = True
                    raise shearphotoerror(POST_MAX_MESSAGE)
                chunks.append(chunk)
                self.rfile.read(2)

        def _content_length(self):
            try:
                return max(0, int(self.headers.get("Content-Length") or 0))
            except ValueError:
                return 0

        def _send_json(self, payload, status=200):
            """输出 JSON；成功和失败都用 HTTP 200，前端按有没有 erro 判断。"""
            body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            try:
                self.send_response(status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                for name, value in self.server.service.cors_headers:
                    self.send_header(name, value)
                self.end_headers()
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

        def _send_no_content(self):
            """OPTIONS 预检响应：204 无正文。"""
            try:
                self.send_response(204)
                for name, value in self.server.service.cors_headers:
                    self.send_header(name, value)
                self.end_headers()
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

    class _Server(ThreadingHTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    def __init__(self, config):
        self.config = config
        self._initialized = False

    def _init(self):
        """启动时把配置一次性解析完并缓存，请求过程中不再重复读配置、重复换算。"""
        self.host = self._config_text("host")
        self.save_dir = self._required_text("saveDir", "请先在 shearphoto.config.py 中配置 saveDir")
        self.url_base = self._required_text("saveUrl", "请先在 shearphoto.config.py 中配置 saveUrl")
        self.cors = self._config_text("cors")
        self.cors_headers = self._build_cors_headers()
        self.max_size_mb = max(0, self._php_int(self._config("uploadMaxSize")))
        self.max_size_bytes = self.max_size_mb * 1024 * 1024
        self.post_max_bytes = max(0, self._php_int(self._config("postMaxSize"))) * 1024 * 1024
        self.rule = self._upload_rule()
        self.proportions = self._proportions()
        self.allowed = self._allowed_image_types()
        self.fixed_tolerance = self._fixed_tolerance()

    def _ensure_init(self):
        """惰性初始化：HTTP 启动或框架直接调用 validate / save / handle_upload 时都能拿到配置。"""
        if not self._initialized:
            self._init()
            self._initialized = True

    def handle(self):
        """入口：建 HTTP 服务并开始监听。底部 __main__ 调用的就是这里。"""
        try:
            self._ensure_init()
            raw_port = sys.argv[1] if len(sys.argv) > 1 else self._config("port")
            port = self._php_int(raw_port)
        except shearphotoerror as error:
            print("[python] 启动失败：" + str(error))
            sys.exit(1)

        if port < 1 or port > 65535:
            print("[python] 端口无效：" + str(raw_port))
            sys.exit(1)

        server = self._Server((self.host, port), self._Handler)
        server.service = self
        print("[python] 接口服务已启动：http://%s:%d%s" % (self.host, port, API_PATH), flush=True)
        print("[python] 业务逻辑写在这里：%s 类底部的 before_save / after_save" % os.path.abspath(__file__), flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            server.server_close()

    # ── 以下为校验与保存实现，业务开发一般不用改 ──────────────────────────

    def _process(self, uploads, fields):
        """完整流程：校验 → 业务前置 → 保存 → 业务后置。"""
        checked = self.validate(uploads)

        # 业务前置：返回 False 或抛 shearphotoerror 就整批拒绝，一张都不存
        if self.before_save(fields=fields, files=self.describe(checked)) is False:
            raise shearphotoerror("业务校验未通过")

        result = self.save(checked)

        # 业务后置：抛错只记日志，图片已经存好，响应照常返回
        try:
            self.after_save(fields=fields, result=result)
        except Exception:
            print("[python] after_save 失败，图片已保存：", file=sys.stderr, flush=True)
            traceback.print_exc()
        return result

    def handle_upload(self, body, content_type):
        """框架里用：传请求体和 Content-Type，返回接口结果，不启动 HTTP 服务。"""
        self._ensure_init()
        uploads, fields, has_fields = self._parse_form(body, content_type)
        if not has_fields and body:
            raise shearphotoerror(POST_MAX_MESSAGE)
        return self._process(uploads, fields)

    def validate(self, uploads):
        """校验全部上传；任意一张不合格抛 shearphotoerror，不写任何文件。"""
        self._ensure_init()
        if not uploads:
            raise shearphotoerror("没有接收到上传文件，请至少上传 1 张图片")
        total = len(uploads)
        max_count = self.rule["maxCount"]
        if max_count > 0 and total > max_count:
            raise shearphotoerror("最多只能上传 %d 张图片，本次上传了 %d 张" % (max_count, total))
        checked = []
        for upload in uploads:
            limit = self._limit_for(upload["index"])
            checked.append({"upload": upload, "info": self._validate_file(upload, limit)})
        return checked

    def _limit_for(self, index):
        """第 index 张图的宽高上限：数字写法统一，列表写法按序号取，缺项直接报错。"""
        if self.rule["uniform"]:
            return self.rule["limit"]
        limits = self.rule["limits"]
        if index < 0 or index >= len(limits):
            self._file_error(index, "没有配置宽高限制")
        return limits[index]

    def describe(self, checked):
        """给业务层看的摘要：不含图片字节，可以安全写日志或入库。"""
        result = []
        for item in checked:
            upload = item["upload"]
            info = item["info"]
            result.append({
                "index": upload["index"],
                "size": len(upload["data"]),
                "ext": info["ext"],
                "width": info["width"],
                "height": info["height"]
            })
        return result

    def save(self, checked):
        """全部校验通过后再落盘；任意一张写失败会清掉本批已写文件。"""
        self._ensure_init()
        self._prepare_dir()
        result = []
        written = []
        try:
            for item in checked:
                result.append(self._save_file(item["upload"], item["info"], written))
        except shearphotoerror:
            # 任意一张写盘失败都清理本批已写文件，避免留下半批结果
            for target in written:
                try:
                    os.remove(target)
                except OSError:
                    pass
            raise
        return result

    def _file_error(self, index, message):
        """统一输出单张图片错误：第 N 张图片：原因。"""
        raise shearphotoerror("第%d张图片：%s" % (index + 1, message))

    def _validate_file(self, upload, limit):
        """校验单张图片：上传状态 → 大小 → 真实格式 → 宽高 → 比例。"""
        index = upload["index"]
        if upload["error"]:
            self._file_error(index, UPLOAD_ERRORS.get(upload["error"], "上传失败"))
        size = len(upload["data"])
        if size <= 0:
            self._file_error(index, "文件大小为 0，请重新选择图片")
        if self.max_size_bytes > 0 and size > self.max_size_bytes:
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
                # auto 容差：至少 0.5px；宽或高达到 50px 时至少 1px；大图按高度 1% 放宽
                tolerance = max(0.5, info["height"] * 0.01)
                if info["width"] >= 50 or info["height"] >= 50:
                    tolerance = max(1, tolerance)
            # 多个比例任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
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
        """目录不存在就递归创建；被文件占用、不可创建或不可写时给出明确原因。"""
        if os.path.exists(self.save_dir) and not os.path.isdir(self.save_dir):
            raise shearphotoerror("截图目录路径被文件占用，请检查 saveDir 配置")
        if not os.path.isdir(self.save_dir):
            try:
                os.makedirs(self.save_dir, 0o755, exist_ok=True)
            except OSError:
                traceback.print_exc()
            if not os.path.isdir(self.save_dir):
                raise shearphotoerror("截图目录创建失败，请检查 saveDir 配置和目录权限")
        if not os.access(self.save_dir, os.W_OK):
            raise shearphotoerror("截图目录不可写，请检查 saveDir 配置和目录权限")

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
          files       文件段列表 [(字段名, 文件名, 内容, 错误码)]，顺序与提交顺序一致
          fields      普通表单字段 {字段名: 字符串值}，同名取最后一个（同 PHP 的 $_POST）
          has_fields  是否解析到任何带 Content-Disposition 的段，用于判断请求体是否被截断
        """
        delimiter = b"--" + boundary
        start = body.find(delimiter)
        if start == -1:
            return [], {}, False

        files = []
        fields = {}
        has_fields = False
        position = start + len(delimiter)
        length = len(body)

        while position < length:
            # 结束边界 --boundary--
            if body[position:position + 2] == b"--":
                break
            # 跳过分隔符后面的换行
            if body[position:position + 2] == b"\r\n":
                position += 2
            elif body[position:position + 1] == b"\n":
                position += 1

            next_position = body.find(delimiter, position)
            truncated = next_position == -1
            end = length if truncated else next_position
            chunk = body[position:end]
            if not truncated:
                # 非截断段的末尾有分隔符前的 CRLF/LF，去掉它才是段内容
                if chunk[-2:] == b"\r\n":
                    chunk = chunk[:-2]
                elif chunk[-1:] == b"\n":
                    chunk = chunk[:-1]

            head, separator, data = chunk.partition(b"\r\n\r\n")
            if not separator:
                head, separator, data = chunk.partition(b"\n\n")
            if not separator:
                if truncated:
                    break
                position = next_position + len(delimiter)
                continue

            headers = BytesHeaderParser().parsebytes(head + b"\r\n\r\n")
            if headers.get("Content-Disposition"):
                has_fields = True
                name = self._header_param(headers, "name") or ""
                filename = self._header_param(headers, "filename")
                if filename is None:
                    # 普通表单字段交给业务使用
                    fields[name] = data.decode("utf-8", "replace")
                else:
                    files.append((name, filename, data, 3 if truncated else 0))

            if truncated:
                break
            position = next_position + len(delimiter)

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
            # 没选文件的空槽位跳过，方便前端固定传 3 个字段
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
            # 是图片但类型不在允许列表，ext 留空，后续按"图片类型与后端设置不符"拒绝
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
        识别不在允许列表里的常见图片格式（BMP / ICO / TIFF / PSD / SWF / XBM / JPEG2000 / HEIC/AVIF）。
        只判断"是图片"，宽高不解析，后续类型校验会返回"图片类型与后端设置不符"。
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

    # ── 配置解析：把 shearphoto.config.py 变成运行时直接复用的值 ─────────────

    def _config(self, key):
        """读取配置项：默认参数只写在 shearphoto.config.py，代码不兜底，缺项直接报错。"""
        if key not in self.config:
            raise shearphotoerror("请先在 shearphoto.config.py 中配置 " + key)
        return self.config[key]

    def _config_text(self, key):
        """读取字符串配置并去掉首尾空白。"""
        value = self._config(key)
        return "" if value is None else str(value).strip()

    def _required_text(self, key, message):
        """读取必填文本配置；为空时抛出指定提示。"""
        value = self._config_text(key)
        if not value:
            raise shearphotoerror(message)
        return value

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
        """解析单个比例：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 None。"""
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

    def _upload_rule(self):
        """
        上传规则：
        - upMaxWH 为列表 / 元组：第 N 项限制第 N 张，长度即最多张数（upMaxCount 忽略）
        - upMaxWH 为数字：所有图片统一上限，最多张数由 upMaxCount 控制（0 不限制）
        """
        value = self._config("upMaxWH")
        if isinstance(value, (list, tuple)):
            limits = [max(0, self._php_int(item)) for item in value]
            return {"uniform": False, "limit": 0, "limits": limits, "maxCount": len(limits)}
        return {
            "uniform": True,
            "limit": max(0, self._php_int(value)),
            "limits": [],
            "maxCount": max(0, self._php_int(self._config("upMaxCount")))
        }

    def _proportions(self):
        """比例列表：支持单值或列表；非法项跳过并去重；空列表表示不校验比例。"""
        value = self._config("proportional")
        items = value if isinstance(value, (list, tuple)) else [value]
        result = []
        for item in items:
            number = self._parse_proportion(item)
            if number is not None and number not in result:
                result.append(number)
        return result

    def _fixed_tolerance(self):
        """比例容差：auto 自动计算（返回 None）；数字表示固定像素容差；非法值按 auto 处理。"""
        value = self._config("proportionalTolerance")
        if isinstance(value, str) and value.strip() == "auto":
            return None
        if self._is_numeric(value):
            number = float(value)
            if math.isfinite(number) and number >= 0:
                return number
        return None

    def _allowed_image_types(self):
        """读取允许的图片类型，仅以 imageTypes 列表为准；jpeg / jpe / jfif 统一成 jpg。"""
        value = self._config("imageTypes")
        if not isinstance(value, (list, tuple)):
            raise shearphotoerror("shearphoto.config.py 的 imageTypes 必须是列表")
        allowed = set()
        for item in value:
            name = str(item).strip().lower().lstrip(".")
            if name in ("jpeg", "jpe", "jfif"):
                name = "jpg"
            if name in SUPPORTED_TYPES:
                allowed.add(name)
        return allowed

    def _build_cors_headers(self):
        """预先拼好本次启动要输出的 CORS 头；cors 留空返回空列表。"""
        if not self.cors:
            return []
        headers = [
            ("Access-Control-Allow-Origin", self.cors),
            ("Access-Control-Allow-Methods", "POST, OPTIONS"),
            ("Access-Control-Allow-Headers", "Content-Type"),
            # 缓存预检结果，减少跨域请求的 OPTIONS 次数
            ("Access-Control-Max-Age", "86400")
        ]
        if self.cors != "*":
            headers.append(("Vary", "Origin"))
        return headers

    # ══════════════════════════════════════════════════════════════════════
    #   业 务 逻 辑 区：只需要改下面两个方法
    #
    #   接口（POST multipart/form-data）
    #     文件字段：upImg / upImg[] / upImg1~N，按顺序对应 upMaxWH 每一项
    #     业务参数：fields，即表单普通字段（前端 extraParams 或 SendServer(postData) 提交）
    #
    #   成功：HTTP 200，返回数组，顺序与上传一致
    #     [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg",
    #       "ImgWidth":250,"ImgHeight":250}, ...]
    #     ImgUrl = saveUrl + 文件名，前端原样使用
    #
    #   失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
    #     校验不通过不会写入任何文件
    # ══════════════════════════════════════════════════════════════════════

    def before_save(self, fields, files):
        """
        写盘之前调用；返回 False 或抛出 shearphotoerror 都会整批拒绝，且不产生任何文件。

        fields：业务参数字典（userid、token 等）
        files ：每张图摘要列表 [{index, size, ext, width, height}, ...]
        返回 True / None 继续保存；返回 False 整批拒绝（前端收到“业务校验未通过”）
        """
        # ↓↓↓ 在这里写你的校验：登录、配额、内容审核、去重等 ↓↓↓

        # 例：未登录直接拒绝，前端看到自定义文案
        # if not fields.get("userid"):
        #     raise shearphotoerror("请先登录")
        #
        # 例：配额不够返回 False
        # if user["remaining"] < len(files):
        #     return False

        return True

    def after_save(self, fields, result):
        """
        全部写盘成功之后调用；入库、记账、发通知等后置处理。

        fields：业务参数字典
        result：已保存文件列表 [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]
        这里抛错只记日志，图片已经保存好、前端照常收到结果；需要失败时撤销上传请放到 before_save。
        """
        # ↓↓↓ 在这里写你的后置处理：入库、记账、发消息等 ↓↓↓

        # 例：把保存结果写进数据库
        # db.insert_files(fields.get("userid"), result)
        pass


if __name__ == "__main__":
    shearphoto = shearphoto(CONFIG)
    shearphoto.handle()
