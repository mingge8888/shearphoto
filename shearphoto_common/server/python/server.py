#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
============================================================================
 ShearPhoto 3.0 正式版 - 截图接口（Python 演示接口）
 纯原生 JavaScript 图片裁剪 / 头像截取插件（Python 演示接口）

 作者：明哥（大头仔）
 联系QQ：399195513
 版权所有 © 2026 ShearPhoto. All Rights Reserved.
 许可证：MIT

 二次开发请保留本版权与联系方式注释。
============================================================================

只依赖 Python 3.8+ 标准库，不需要安装任何第三方包。
配置只看同目录 config.py；接口地址与 Java 版一致：POST /api/shearphoto。
运行逻辑与 PHP 版 shearphoto.php 一致：先校验全部图片，全部通过后再原样保存。
"""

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

from config import CONFIG

# 接口路径：与 Java 版保持一致
API_PATH = "/api/shearphoto"

# 相对路径的基准目录：shearphoto_common（server.py 位于 shearphoto_common/server/python）
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 支持识别的真实图片格式：只有这里列出的类型才可能通过类型校验
SUPPORTED_TYPES = frozenset(("jpg", "png", "gif", "webp"))

# 兼容 upImg1、upImg2……upImgN 的分开字段写法
NUMBERED_FIELD = re.compile(r"^upImg([1-9][0-9]*)$")

# JPEG 帧头标记（SOF0~SOF15，排除 DHT / JPG / DAC）
JPEG_SOF_MARKERS = frozenset((
    0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
    0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF
))

# 绝对路径：/...、C:\...、\\server\...
ABSOLUTE_PATH = re.compile(r"^(?:[A-Za-z]:[\\/]|[\\/])")

# 上传错误码对应的提示；本服务里只有"请求体被截断"会出现
UPLOAD_ERRORS = {
    3: "文件只有部分被上传"
}


class ShearPhotoError(Exception):
    """业务错误：统一返回 HTTP 200 + {"erro": "..."}"""


class Upload(object):
    """一张上传的图片：index 是原始序号，用于匹配 upMaxWH 对应项；error 是上传错误码"""

    __slots__ = ("index", "data", "error")

    def __init__(self, index, data, error=0):
        self.index = index
        self.data = data
        self.error = error


class ImageInfo(object):
    """按文件内容识别出的真实格式和宽高"""

    __slots__ = ("width", "height", "ext")

    def __init__(self, width, height, ext):
        self.width = width
        self.height = height
        self.ext = ext


def is_numeric(value):
    """对应 PHP 的 is_numeric：数字或纯数字字符串"""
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


def php_int(value):
    """对应 PHP 的 (int) 转换：数字字符串截断取整，非法值返回 0"""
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


def parse_proportion(value):
    """单个比例值：数字或分数字符串（如 "1/1"、"3/4"），非法值返回 None"""
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        return None
    text = str(value).strip()
    if "/" in text:
        # 支持 "3/4" 这种分数写法
        left, _, right = text.partition("/")
        left = left.strip()
        right = right.strip()
        if not is_numeric(left) or not is_numeric(right):
            return None
        left_number = float(left)
        right_number = float(right)
        if left_number <= 0 or right_number <= 0:
            return None
        number = left_number / right_number
    elif is_numeric(text):
        number = float(text)
    else:
        return None
    return number if math.isfinite(number) and number > 0 else None


def _header_param(headers, key):
    """读取 Content-Disposition 里的参数；不存在返回 None"""
    value = headers.get_param(key, header="content-disposition")
    if value is None:
        return None
    if isinstance(value, tuple):
        value = collapse_rfc2231_value(value)
    return value.strip() if isinstance(value, str) else str(value).strip()


def parse_boundary(content_type):
    """从 Content-Type 里取出 multipart 边界；不是 multipart 返回空字节串"""
    if not content_type or "multipart/form-data" not in content_type.lower():
        return b""
    headers = BytesHeaderParser().parsebytes(
        b"Content-Type: " + content_type.encode("latin-1", "replace") + b"\r\n\r\n"
    )
    boundary = headers.get_param("boundary")
    if not boundary:
        return b""
    return boundary.encode("latin-1", "replace") if isinstance(boundary, str) else boundary


def parse_multipart(body, boundary):
    """
    解析 multipart/form-data，返回 (文件字段列表, 是否解析出任何字段)。
    文件字段是 [(字段名, 文件名, 文件内容, 错误码), ...]，顺序与提交顺序一致；
    没有 filename 的普通文本字段只用来判断请求体是否带数据，不在这里返回。
    请求体被截断（没有结束边界）时，最后一段的错误码是 3。
    """
    delimiter = b"--" + boundary
    parts = []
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
        filename = _header_param(headers, "filename")
        if filename is None:
            continue
        parts.append((_header_param(headers, "name") or "", filename, data, error))
    return parts, has_fields


def collect_uploads(parts):
    """
    收集上传文件：支持 upImg、upImg[]、upImg1~N
    每个文件保留原始序号，用于匹配 upMaxWH 对应项；空 filename 的槽位直接跳过
    """
    entries = []
    direct = [part for part in parts if part[0] in ("upImg", "upImg[]")]
    if direct:
        for index, part in enumerate(direct):
            entries.append((index, part[1], part[2], part[3]))
    else:
        numbered = {}
        for name, filename, data, error in parts:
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
        uploads.append(Upload(index, data, error))
    return uploads


def _png_size(data):
    if len(data) < 24 or data[8:12] != b"\x00\x00\x00\x0d" or data[12:16] != b"IHDR":
        return None
    return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")


def _gif_size(data):
    if len(data) < 10:
        return None
    return int.from_bytes(data[6:8], "little"), int.from_bytes(data[8:10], "little")


def _jpeg_size(data):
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


def _webp_size(data):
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


def _is_other_image(data):
    """
    PHP 的 getimagesize 还能识别这些真实图片格式，但它们不在允许列表里。
    只需要认出"是图片"，宽高不解析，校验时会在类型这一步被拒绝。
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


def read_image_info(data):
    """
    按文件内容识别真实格式和宽高，无法识别返回 None。
    只认文件头，不看扩展名和提交时声明的类型，伪造扩展名无法绕过。
    """
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        size = _png_size(data)
        ext = "png"
    elif data[:6] in (b"GIF87a", b"GIF89a"):
        size = _gif_size(data)
        ext = "gif"
    elif data[:2] == b"\xff\xd8":
        size = _jpeg_size(data)
        ext = "jpg"
    elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        size = _webp_size(data)
        ext = "webp"
    elif _is_other_image(data):
        # 是图片但类型不在允许列表，ext 留空，校验时按"图片类型与后端设置不符"拒绝
        return ImageInfo(0, 0, "")
    else:
        return None
    if size is None:
        return None
    width, height = size
    if width < 1 or height < 1:
        return None
    return ImageInfo(width, height, ext)


class ShearPhoto(object):
    """上传校验与保存：数量 -> 大小 -> 真实格式 -> 宽高 -> 比例 -> 原样保存"""

    def __init__(self, config):
        self.config = config if isinstance(config, dict) else {}
        self.save_dir = self._resolve_save_dir()
        self.url_base = self._resolve_save_url()
        self.cors = self._config_text("cors")
        self.max_size_mb = php_int(self.config.get("uploadMaxSize", 5))
        self.post_max_bytes = max(0, php_int(self.config.get("postMaxSize", 0))) * 1024 * 1024

    def _config_text(self, key):
        """读取字符串配置项并去掉首尾空白；未配置返回空字符串"""
        value = self.config.get(key)
        return "" if value is None else str(value).strip()

    def _resolve_save_dir(self):
        """保存目录：绝对路径原样使用，相对路径相对 shearphoto_common 解析"""
        directory = self._config_text("saveDir")
        if not directory:
            raise ShearPhotoError("请先在 config.py 中配置 saveDir")
        directory = directory.replace("/", os.sep).replace("\\", os.sep)
        if ABSOLUTE_PATH.match(directory):
            return directory.rstrip(os.sep) + os.sep
        return os.path.join(BASE_DIR, directory.strip(os.sep)) + os.sep

    def _resolve_save_url(self):
        """返回给前端的图片 URL 前缀：相对路径、根路径或 CDN 绝对地址"""
        url = self._config_text("saveUrl")
        if not url:
            raise ShearPhotoError("请先在 config.py 中配置 saveUrl")
        return url.replace("\\", "/").rstrip("/") + "/"

    def handle(self, uploads):
        """处理一次上传：先校验全部图片，全部通过后再统一保存"""
        if not uploads:
            raise ShearPhotoError("没有接收到上传文件，请至少上传 1 张图片")
        rule = self._upload_rule()
        if rule["maxCount"] > 0 and len(uploads) > rule["maxCount"]:
            raise ShearPhotoError(
                "最多只能上传 %d 张图片，本次上传了 %d 张" % (rule["maxCount"], len(uploads))
            )
        return self._save_all(self._validate_all(uploads, rule))

    def _validate_all(self, uploads, rule):
        """第一轮只校验，不写文件；任意一张失败会直接返回错误，此时磁盘上没有任何本批文件"""
        proportions = self._proportions()
        allowed = self._allowed_image_types()
        fixed_tolerance = self._fixed_tolerance()
        checked = []
        for upload in uploads:
            index = upload.index
            if rule["uniform"]:
                # upMaxWH 为数字：所有图片统一上限，0 表示不限制
                limit = rule["limit"]
            else:
                limits = rule["limits"]
                if index < 0 or index >= len(limits):
                    self._file_error(index, "没有配置宽高限制")
                limit = limits[index]
            checked.append((upload, self._validate_file(upload, limit, proportions, allowed, fixed_tolerance)))
        return checked

    def _save_all(self, checked):
        """全部校验通过后再落盘"""
        self._prepare_dir()
        result = []
        written = []
        try:
            for upload, info in checked:
                result.append(self._save_file(upload, info, written))
        except ShearPhotoError:
            # 任何一张写盘失败都清理本批已写文件，避免留下半批结果
            for path in written:
                try:
                    os.remove(path)
                except OSError:
                    pass
            raise
        return result

    def _file_error(self, index, message):
        """统一输出单张图片错误：第几张图片 + 具体原因"""
        raise ShearPhotoError("第%d张图片：%s" % (index + 1, message))

    def _upload_rule(self):
        """
        读取上传规则：
        - upMaxWH 为列表时，第 N 项对应第 N 张的宽高上限，列表长度即最多张数，upMaxCount 忽略；
        - upMaxWH 为数字时，所有图片宽高统一限制为该数字，最多张数由 upMaxCount 控制（0 不限制）。
        """
        value = self.config.get("upMaxWH", 250)
        if isinstance(value, (list, tuple)):
            if not value:
                value = [0]
            limits = [max(0, php_int(item)) for item in value]
            return {
                "uniform": False,
                "limit": 0,
                "limits": limits,
                "maxCount": len(limits)
            }
        limit = max(0, php_int(value)) if is_numeric(value) else 0
        return {
            "uniform": True,
            "limit": limit,
            "limits": [],
            "maxCount": max(0, php_int(self.config.get("upMaxCount", 3)))
        }

    def _proportions(self):
        """截图比例列表：支持单个值或列表；列表时每张图片符合任意一项即可；空列表表示不校验比例"""
        value = self.config.get("proportional", False)
        items = value if isinstance(value, (list, tuple)) else [value]
        proportions = []
        for item in items:
            number = parse_proportion(item)
            # 跳过非法项并去重，避免报错信息里出现重复比例
            if number is not None and number not in proportions:
                proportions.append(number)
        return proportions

    def _fixed_tolerance(self):
        """比例容差：数字表示固定像素容差；"auto" 或非法值返回 None，走自动规则"""
        value = self.config.get("proportionalTolerance", "auto")
        if is_numeric(value):
            number = float(value)
            if math.isfinite(number) and number >= 0:
                return number
        return None

    def _validate_file(self, upload, limit, proportions, allowed, fixed_tolerance):
        """校验单张图片：上传状态、大小、真实格式、宽高、比例"""
        index = upload.index
        if upload.error:
            self._file_error(index, UPLOAD_ERRORS.get(upload.error, "上传失败"))
        size = len(upload.data)
        if size <= 0:
            self._file_error(index, "文件大小为 0，请重新选择图片")
        if self.max_size_mb > 0 and size > self.max_size_mb * 1024 * 1024:
            self._file_error(index, "单张大小不能超过 %dMB" % self.max_size_mb)
        info = read_image_info(upload.data)
        if info is None:
            self._file_error(index, "无法识别，请上传有效的图片文件")
        if info.ext not in allowed:
            self._file_error(index, "图片类型与后端设置不符")
        if limit > 0 and (info.width > limit or info.height > limit):
            self._file_error(
                index,
                "宽和高不能超过 %dpx（当前 %dx%d），请检查前端 outputSizes 是否与后端 upMaxWH 一致"
                % (limit, info.width, info.height)
            )
        if proportions:
            tolerance = fixed_tolerance
            if tolerance is None:
                # auto 分三档：
                # 1. 至少 0.5px，容纳整数像素四舍五入；
                # 2. 输出大于等于 50px 时放宽到 1px，容纳宽高分别取整造成的 1px 差异；
                # 3. 大图保留 1% 容差
                tolerance = max(0.5, info.height * 0.01)
                if max(info.width, info.height) >= 50:
                    tolerance = max(1, tolerance)
            # 多个比例时，任意一项匹配即通过；在像素空间比较，浮点误差远小于 0.5px 容差
            for proportion in proportions:
                if abs(info.width - info.height * proportion) <= tolerance + 1e-9:
                    break
            else:
                self._file_error(index, "与后端绑定的比例不一致")
        return info

    def _save_file(self, upload, info, written):
        """原样保存上传文件，不做任何图像处理"""
        name = "shearphoto_%s_%d_%d.%s" % (
            uuid.uuid4().hex, random.randint(100, 999), upload.index + 1, info.ext
        )
        target = os.path.join(self.save_dir, name)
        # 先登记目标路径：写入失败时也能把可能生成的半截文件清掉
        written.append(target)
        try:
            with open(target, "wb") as handle:
                handle.write(upload.data)
        except OSError:
            self._file_error(upload.index, "保存失败，请检查目录权限")
        return {
            "ImgUrl": self.url_base + name,
            "ImgName": name,
            "ImgWidth": info.width,
            "ImgHeight": info.height
        }

    def _prepare_dir(self):
        # 路径被文件占用时直接提示，避免创建目录报一个含糊的错误
        if os.path.exists(self.save_dir) and not os.path.isdir(self.save_dir):
            raise ShearPhotoError("截图目录路径被文件占用，请检查 saveDir 配置")
        # 递归创建，支持 uploads/2026/12 这类多级目录
        if not os.path.isdir(self.save_dir):
            try:
                os.makedirs(self.save_dir, 0o755, exist_ok=True)
            except OSError:
                pass
            if not os.path.isdir(self.save_dir):
                raise ShearPhotoError("截图目录创建失败，请检查 saveDir 配置和目录权限")
        if not os.access(self.save_dir, os.W_OK):
            raise ShearPhotoError("截图目录不可写，请检查 saveDir 配置和目录权限")

    def _allowed_image_types(self):
        """读取允许的图片类型，仅以配置的 imageTypes 为准"""
        value = self.config.get("imageTypes", [])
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


class ShearPhotoHandler(BaseHTTPRequestHandler):
    """HTTP 层：只暴露 POST /api/shearphoto，与 Java 版接口地址一致"""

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
            if self.path.split("?")[0] != API_PATH:
                self._send_json({"erro": "接口不存在：" + self.path.split("?")[0]}, 404)
                return
            body = self._read_body(service.post_max_bytes)
            uploads, has_fields = self._parse_uploads(body)
            # 与 PHP 的 checkPostSize 一致：请求体带长度却解析不出任何字段，按数据被截断处理
            if not has_fields and self._content_length() > 0:
                raise ShearPhotoError("上传数据超过 postMaxSize 限制，请调整 config.py")
            result = service.handle(uploads)
            # ================= 成功：业务逻辑写在这里 =================
            self._send_json(result)
        except ShearPhotoError as error:
            self._send_json({"erro": str(error)})
        except Exception:
            traceback.print_exc()
            self._send_json({"erro": "服务器处理失败，请查看后端日志"})

    def _parse_uploads(self, body):
        """解析请求体，返回 (上传文件列表, 是否解析出任何字段)"""
        content_type = self.headers.get("Content-Type") or ""
        boundary = parse_boundary(content_type)
        if boundary:
            parts, has_fields = parse_multipart(body, boundary)
            return collect_uploads(parts), has_fields
        if "application/x-www-form-urlencoded" in content_type.lower():
            return [], bool(parse_qsl(body.decode("utf-8", "replace"), keep_blank_values=True))
        return [], False

    def _read_body(self, limit):
        """读取请求体；超过 limit 字节直接报错（limit <= 0 表示不限制）"""
        if "chunked" in (self.headers.get("Transfer-Encoding") or "").lower():
            data = self._read_chunked()
        else:
            length = self._content_length()
            if limit > 0 and length > limit:
                self.close_connection = True
                raise ShearPhotoError("上传数据超过 postMaxSize 限制，请调整 config.py")
            data = self.rfile.read(length) if length > 0 else b""
        if limit > 0 and len(data) > limit:
            self.close_connection = True
            raise ShearPhotoError("上传数据超过 postMaxSize 限制，请调整 config.py")
        return data

    def _read_chunked(self):
        """读取 Transfer-Encoding: chunked 的请求体；没读到结束块时按截断处理"""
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
        """所有错误也使用 HTTP 200 + erro 字段，前端只需判断 erro 是否存在"""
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


class ShearPhotoServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    service = ShearPhoto(CONFIG)
    port = php_int(sys.argv[1]) if len(sys.argv) > 1 else php_int(CONFIG.get("port", 8080))
    if port < 1 or port > 65535:
        print("[python] 端口无效：" + str(sys.argv[1] if len(sys.argv) > 1 else CONFIG.get("port")))
        sys.exit(1)
    host = str(CONFIG.get("host", "127.0.0.1")).strip() or "127.0.0.1"
    server = ShearPhotoServer((host, port), ShearPhotoHandler)
    server.service = service
    print("[python] 接口服务已启动：http://127.0.0.1:%d%s" % (port, API_PATH), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


# ============================================================================
# 接口说明
# ----------------------------------------------------------------------------
# 接收（POST multipart/form-data）
#   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
#   其余字段                     业务参数，由 extraParams 或 SendServer(postData) 提交
#
# 成功：HTTP 200，返回数组，顺序与上传一致
#   [{"ImgUrl":"uploads/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
#   ImgUrl 为相对路径，前端以 relativeUrl 为基准解析
#
# 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
#   handle() 会直接输出错误并结束请求，校验不通过不会写入任何文件
#
# 业务扩展：写在 _dispatch 的成功分支里，可读取 result 和提交字段，
# 最后由 _send_json(result) 输出；不要在此之前 print 破坏 JSON。
# ============================================================================
if __name__ == "__main__":
    main()
