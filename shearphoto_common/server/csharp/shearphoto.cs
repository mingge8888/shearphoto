using System.Buffers.Binary;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Net.Http.Headers;

namespace shearphoto.Api;

/* 业务错误：抛它，前端就收到你的文案。 */
public sealed class shearphotoException : Exception
{
    public shearphotoException(string message) : base(message)
    {
    }

    public static shearphotoException ForFile(int index, string message)
    {
        return new shearphotoException($"第{index + 1}张图片：{message}");
    }
}

/// <summary>
/// ShearPhoto 3.0 截图接口 C# 版。
///
/// 一个类包住整个后端：配置读取、HTTP 接口、图片校验、落盘、业务钩子都在这里。
/// 配置在 appsettings.json，业务代码在最底部 BeforeSave / AfterSave，最底下是入口。
/// </summary>
public sealed class shearphoto
{
    public const string ApiPath = "/api/shearphoto";

    private static readonly Regex NumberedField = new(@"^upImg([1-9][0-9]*)$", RegexOptions.Compiled);
    private readonly shearphotoConfig _config;

    /** 入口 ①：读参数与配置；读不到就打印原因并退出 */
    private shearphoto(string[] args)
    {
        _config = LoadConfig(ParsePort(args));
    }

    private static int? ParsePort(string[] args)
    {
        if (args.Length == 0)
        {
            return null;
        }
        if (!int.TryParse(args[0], out var parsedPort) || parsedPort < 1 || parsedPort > 65535)
        {
            Console.Error.WriteLine("[csharp] 端口无效：" + args[0]);
            Environment.Exit(1);
        }
        return parsedPort;
    }

    private static shearphotoConfig LoadConfig(int? portOverride)
    {
        try
        {
            return shearphotoConfig.Load(portOverride);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("[csharp] 配置加载失败：" + ex.Message);
            Environment.Exit(1);
            throw;
        }
    }

    /** 入口 ②：建 HTTP 服务并开始监听 */
    public async Task HandleAsync()
    {
        var maxBodyBytes = _config.PostMaxSize > 0 ? (long)_config.PostMaxSize * 1024 * 1024 : long.MaxValue;

        var builder = WebApplication.CreateBuilder(Array.Empty<string>());
        builder.WebHost.UseUrls($"http://{_config.Host}:{_config.Port}");
        builder.WebHost.ConfigureKestrel(options =>
        {
            options.Limits.MaxRequestBodySize = _config.PostMaxSize > 0 ? (long)_config.PostMaxSize * 1024 * 1024 : null;
        });
        builder.Services.Configure<FormOptions>(options =>
        {
            options.MultipartBodyLengthLimit = maxBodyBytes;
            options.ValueLengthLimit = int.MaxValue;
            options.MultipartHeadersLengthLimit = 16 * 1024;
        });

        var app = builder.Build();

        app.Use(async (context, next) =>
        {
            ApplyCors(context.Response, _config.Cors);
            if (context.Request.Path == ApiPath && context.Request.Method == "OPTIONS")
            {
                context.Response.StatusCode = StatusCodes.Status204NoContent;
                return;
            }

            try
            {
                await next();
            }
            catch (BadHttpRequestException)
            {
                await WriteErrorAsync(context.Response, "上传数据超过 postMaxSize 限制，请调整 appsettings.json");
            }
            catch (shearphotoException ex)
            {
                await WriteErrorAsync(context.Response, ex.Message);
            }
            catch (Exception)
            {
                await WriteErrorAsync(context.Response, "服务器处理失败，请查看后端日志");
            }
        });

        app.MapPost(ApiPath, async context =>
        {
            var payload = await ProcessAsync(context.Request);
            await WriteJsonAsync(context.Response, StatusCodes.Status200OK, payload);
        });

        app.MapMethods(ApiPath, new[] { "GET" }, async context =>
        {
            await WriteJsonAsync(context.Response, StatusCodes.Status200OK,
                new Dictionary<string, string> { ["backend"] = "csharp", ["name"] = "C#" });
        });

        app.MapMethods(ApiPath, new[] { "PUT", "DELETE", "PATCH" }, async context =>
        {
            context.Response.Headers["Allow"] = "GET, POST, OPTIONS";
            await WriteErrorAsync(context.Response, "仅支持 GET / POST / OPTIONS");
        });

        app.Logger.LogInformation(
            "[csharp] 接口服务已启动：http://{Host}:{Port}{Path}",
            _config.Host,
            _config.Port,
            ApiPath);
        await app.RunAsync();
    }

    /// <summary>
    /// 真正的处理顺序：校验 -> 业务前置 -> 落盘 -> 业务后置。
    /// </summary>
    private async Task<List<SavedImage>> ProcessAsync(HttpRequest request)
    {
        var contentType = request.ContentType ?? "";
        if (!contentType.TrimStart().StartsWith("multipart/form-data", StringComparison.OrdinalIgnoreCase))
        {
            throw new shearphotoException("没有接收到上传文件，请至少上传 1 张图片");
        }

        var payload = await CollectPayloadAsync(request);
        var files = payload.Files;
        if (files.Count == 0)
        {
            throw new shearphotoException("没有接收到上传文件，请至少上传 1 张图片");
        }
        if (_config.MaxCount > 0 && files.Count > _config.MaxCount)
        {
            throw new shearphotoException($"最多只能上传 {_config.MaxCount} 张图片，本次上传了 {files.Count} 张");
        }

        var checkedFiles = new List<CheckedFile>(files.Count);
        foreach (var file in files)
        {
            var info = ValidateFile(file, LimitFor(file.Index));
            checkedFiles.Add(new CheckedFile(file.Index, file.Data, info));
        }

        /* 业务前置：返回 false 或抛 shearphotoException 都整批拒绝，此时一张文件都没写 */
        if (!BeforeSave(payload.Fields, Describe(checkedFiles)))
        {
            throw new shearphotoException("业务校验未通过");
        }

        var result = SaveAll(checkedFiles);

        /* 业务后置：这里出错只记日志，图片已保存，前端照常收到结果 */
        try
        {
            AfterSave(payload.Fields, result);
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("[csharp] AfterSave 失败，图片已保存：" + ex.Message);
        }
        return result;
    }

    /*
     * 字段优先级与 Java/Go 一致：upImg 优先，其次 upImg[]，最后才看 upImg1~N。
     * 手动读取 multipart 是为了保留空槽位占用的序号：ReadFormAsync 会丢掉没有 filename 的段，
     * 导致后面的图片序号整体前移（文件名后缀和 upMaxWH 数组按序号匹配都会错）。
     * 空 filename 的槽位直接跳过；带文件名但 0 字节的文件保留，交给校验阶段报错。
     */
    private static async Task<UploadPayload> CollectPayloadAsync(HttpRequest request)
    {
        if (!MediaTypeHeaderValue.TryParse(request.ContentType, out var mediaType) ||
            !mediaType.Boundary.HasValue ||
            string.IsNullOrEmpty(mediaType.Boundary.Value))
        {
            throw new shearphotoException("没有接收到上传文件，请至少上传 1 张图片");
        }

        var reader = new MultipartReader(mediaType.Boundary.Value, request.Body);
        var direct = new List<IndexedFile>();
        var numbered = new SortedDictionary<int, IndexedFile>();
        var fields = new Dictionary<string, string>(StringComparer.Ordinal);
        var hasDirect = false;
        var directCount = 0;

        MultipartSection? section;
        while ((section = await reader.ReadNextSectionAsync()) != null)
        {
            if (!ContentDispositionHeaderValue.TryParse(section.ContentDisposition, out var disposition))
            {
                continue;
            }
            var name = disposition.Name.Value;
            if (string.IsNullOrEmpty(name))
            {
                continue;
            }
            var fileName = disposition.FileName;

            /* 没有 filename 的是普通文本字段，交给业务钩子 */
            if (!fileName.HasValue)
            {
                using var fieldReader = new StreamReader(section.Body, Encoding.UTF8);
                fields[name] = await fieldReader.ReadToEndAsync();
                continue;
            }

            var isDirect = name == "upImg" || name == "upImg[]";
            int index;
            if (isDirect)
            {
                hasDirect = true;
                index = directCount++;
            }
            else
            {
                var matched = NumberedField.Match(name);
                if (!matched.Success ||
                    !int.TryParse(matched.Groups[1].Value, NumberStyles.None, CultureInfo.InvariantCulture, out var number) ||
                    number < 1)
                {
                    continue;
                }
                index = number - 1;
            }

            /* 空 filename 的槽位（没选文件）跳过，但序号已经占用 */
            if (fileName.Value.Length == 0)
            {
                continue;
            }

            var buffer = new MemoryStream();
            await section.Body.CopyToAsync(buffer);
            var entry = new IndexedFile(index, buffer.ToArray());
            if (isDirect)
            {
                direct.Add(entry);
            }
            else
            {
                /* 同一编号字段重复提交时只保留最后一张，与 PHP 一致 */
                numbered[index] = entry;
            }
        }

        return new UploadPayload(hasDirect ? direct : numbered.Values.ToList(), fields);
    }

    private static List<BusinessImage> Describe(List<CheckedFile> checkedFiles)
    {
        var result = new List<BusinessImage>(checkedFiles.Count);
        foreach (var item in checkedFiles)
        {
            result.Add(new BusinessImage(
                item.Index,
                item.Data.Length,
                item.Info.Ext,
                item.Info.Width,
                item.Info.Height));
        }
        return result;
    }

    private static void ApplyCors(HttpResponse response, string cors)
    {
        if (string.IsNullOrWhiteSpace(cors))
        {
            return;
        }
        response.Headers["Access-Control-Allow-Origin"] = cors;
        response.Headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
        response.Headers["Access-Control-Allow-Headers"] = "Content-Type";
        response.Headers["Access-Control-Max-Age"] = "86400";
        if (cors != "*")
        {
            response.Headers.Append("Vary", "Origin");
        }
    }

    private static async Task WriteErrorAsync(HttpResponse response, string message)
    {
        if (response.HasStarted)
        {
            return;
        }
        var payload = new Dictionary<string, string> { ["erro"] = message };
        await WriteJsonAsync(response, StatusCodes.Status200OK, payload);
    }

    private static async Task WriteJsonAsync(HttpResponse response, int status, object payload)
    {
        response.StatusCode = status;
        response.ContentType = "application/json; charset=utf-8";
        var options = new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
        await response.WriteAsync(JsonSerializer.Serialize(payload, options));
    }

    public sealed class SavedImage
    {
        [JsonPropertyName("ImgUrl")]
        public string ImgUrl { get; init; } = "";

        [JsonPropertyName("ImgName")]
        public string ImgName { get; init; } = "";

        [JsonPropertyName("ImgWidth")]
        public int ImgWidth { get; init; }

        [JsonPropertyName("ImgHeight")]
        public int ImgHeight { get; init; }
    }

    /// <summary>给 BeforeSave 用的图片摘要，不暴露文件内容。</summary>
    public sealed record BusinessImage(int Index, long Size, string Ext, int Width, int Height);

    private sealed record UploadPayload(List<IndexedFile> Files, Dictionary<string, string> Fields);

    private int LimitFor(int index)
    {
        var limits = _config.PerFileLimits;
        if (limits == null)
        {
            return _config.UniformLimit;
        }
        if (index < 0 || index >= limits.Count)
        {
            throw shearphotoException.ForFile(index, "没有配置宽高限制");
        }
        return limits[index];
    }

    private ImageInfo ValidateFile(IndexedFile indexed, int limit)
    {
        var data = indexed.Data;
        if (data.Length == 0)
        {
            throw shearphotoException.ForFile(indexed.Index, "文件大小为 0，请重新选择图片");
        }
        if (_config.UploadMaxSize > 0 &&
            data.Length > (long)_config.UploadMaxSize * 1024 * 1024)
        {
            throw shearphotoException.ForFile(indexed.Index, $"单张大小不能超过 {_config.UploadMaxSize}MB");
        }

        var info = ImageInfoParser.Read(data);
        if (info == null)
        {
            throw shearphotoException.ForFile(indexed.Index, "无法识别，请上传有效的图片文件");
        }
        if (!_config.AllowedTypes.Contains(info.Ext))
        {
            throw shearphotoException.ForFile(indexed.Index, "图片类型与后端设置不符");
        }
        if (info.Width < 1 || info.Height < 1)
        {
            throw shearphotoException.ForFile(indexed.Index, "无法识别，请上传有效的图片文件");
        }
        if (limit > 0 && (info.Width > limit || info.Height > limit))
        {
            throw shearphotoException.ForFile(indexed.Index,
                $"宽和高不能超过 {limit}px（当前 {info.Width}x{info.Height}），请检查前端 outputSizes 是否与后端 upMaxWH 一致");
        }
        if (_config.Proportions.Count > 0)
        {
            var tolerance = ProportionTolerance(info.Width, info.Height);
            var matched = false;
            foreach (var proportion in _config.Proportions)
            {
                if (Math.Abs(info.Width - info.Height * proportion) <= tolerance + 1e-9)
                {
                    matched = true;
                    break;
                }
            }
            if (!matched)
            {
                throw shearphotoException.ForFile(indexed.Index, "与后端绑定的比例不一致");
            }
        }
        return info;
    }

    private double ProportionTolerance(int width, int height)
    {
        if (_config.FixedTolerance.HasValue)
        {
            return _config.FixedTolerance.Value;
        }
        var value = Math.Max(0.5, height * 0.01);
        if (width >= 50 || height >= 50)
        {
            value = Math.Max(1, value);
        }
        return value;
    }

    private List<SavedImage> SaveAll(List<CheckedFile> checkedFiles)
    {
        EnsureDirectory();
        var written = new List<string>();
        var result = new List<SavedImage>(checkedFiles.Count);
        try
        {
            foreach (var item in checkedFiles)
            {
                var name = GenerateFileName(item.Index, item.Info.Ext);
                var target = Path.Combine(_config.SaveDirectoryFullPath, name);
                written.Add(target);
                try
                {
                    File.WriteAllBytes(target, item.Data);
                }
                catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException)
                {
                    throw shearphotoException.ForFile(item.Index, "保存失败，请检查目录权限");
                }
                result.Add(new SavedImage
                {
                    ImgUrl = _config.UrlBase + name,
                    ImgName = name,
                    ImgWidth = item.Info.Width,
                    ImgHeight = item.Info.Height
                });
            }
        }
        catch
        {
            foreach (var path in written)
            {
                try
                {
                    File.Delete(path);
                }
                catch
                {
                    /*清理失败不覆盖原始错误。*/
                }
            }
            throw;
        }
        return result;
    }

    private void EnsureDirectory()
    {
        var dir = _config.SaveDirectoryFullPath;
        if (File.Exists(dir))
        {
            throw new shearphotoException("截图目录路径被文件占用，请检查 saveDir 配置");
        }
        if (!Directory.Exists(dir))
        {
            try
            {
                Directory.CreateDirectory(dir);
            }
            catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException || ex is ArgumentException)
            {
                throw new shearphotoException("截图目录创建失败，请检查 saveDir 配置和目录权限");
            }
        }

        var probe = Path.Combine(dir, ".shearphoto-write-test-" + Guid.NewGuid().ToString("N"));
        try
        {
            File.WriteAllText(probe, "");
        }
        catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException)
        {
            throw new shearphotoException("截图目录不可写，请检查 saveDir 配置和目录权限");
        }
        finally
        {
            try
            {
                File.Delete(probe);
            }
            catch
            {
                /*忽略探针清理失败。*/
            }
        }
    }

    private static string GenerateFileName(int index, string ext)
    {
        var stamp = Stopwatch.GetTimestamp().ToString("x", CultureInfo.InvariantCulture);
        var random = Random.Shared.Next(100, 1000).ToString(CultureInfo.InvariantCulture);
        return $"shearphoto_{stamp}_{random}_{index + 1}.{ext}";
    }

    private readonly record struct IndexedFile(int Index, byte[] Data);

    private sealed record CheckedFile(int Index, byte[] Data, ImageInfo Info);

    /// <summary>
    /// 只按文件内容识别真实格式与宽高，不看扩展名和上传时声明的 MIME。
    /// </summary>
    private sealed record ImageInfo(int Width, int Height, string Ext);

    /*只按文件内容识别真实格式与宽高，不看扩展名和上传时声明的 MIME。*/
    private static class ImageInfoParser
    {
        private static readonly byte[] PngSignature = { 0x89, (byte)'P', (byte)'N', (byte)'G', 0x0d, 0x0a, 0x1a, 0x0a };
        private static readonly byte[] Gif87 = { (byte)'G', (byte)'I', (byte)'F', (byte)'8', (byte)'7', (byte)'a' };
        private static readonly byte[] Gif89 = { (byte)'G', (byte)'I', (byte)'F', (byte)'8', (byte)'9', (byte)'a' };
        private static readonly byte[] Bmp = { (byte)'B', (byte)'M' };
        private static readonly byte[] Ico = { 0x00, 0x00, 0x01, 0x00 };
        private static readonly byte[] TiffLittle = { (byte)'I', (byte)'I', (byte)'*', 0x00 };
        private static readonly byte[] TiffBig = { (byte)'M', (byte)'M', 0x00, (byte)'*' };
        private static readonly byte[] Psd = { (byte)'8', (byte)'B', (byte)'P', (byte)'S' };
        private static readonly byte[] Fws = { (byte)'F', (byte)'W', (byte)'S' };
        private static readonly byte[] Cws = { (byte)'C', (byte)'W', (byte)'S' };
        private static readonly byte[] Define = { (byte)'#', (byte)'d', (byte)'e', (byte)'f', (byte)'i', (byte)'n', (byte)'e' };

        public static ImageInfo? Read(ReadOnlySpan<byte> data)
        {
            if (data.StartsWith(PngSignature))
            {
                if (data.Length < 24 || !EqualsAscii(data.Slice(12, 4), "IHDR"))
                {
                    return null;
                }
                var width = BinaryPrimitives.ReadUInt32BigEndian(data.Slice(16, 4));
                var height = BinaryPrimitives.ReadUInt32BigEndian(data.Slice(20, 4));
                return new ImageInfo((int)width, (int)height, "png");
            }

            if (data.StartsWith(Gif87) || data.StartsWith(Gif89))
            {
                if (data.Length < 10)
                {
                    return null;
                }
                return new ImageInfo(
                    BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(6, 2)),
                    BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(8, 2)),
                    "gif");
            }

            if (data.Length >= 2 && data[0] == 0xff && data[1] == 0xd8)
            {
                if (!TryJpegSize(data, out var width, out var height))
                {
                    return null;
                }
                return new ImageInfo(width, height, "jpg");
            }

            if (data.Length >= 16 && EqualsAscii(data.Slice(0, 4), "RIFF") && EqualsAscii(data.Slice(8, 4), "WEBP"))
            {
                return ReadWebP(data);
            }

            /*能认出是图片但类型不在允许列表时，返回空 Ext，让校验阶段报“类型不符”。*/
            if (IsOtherImage(data))
            {
                return new ImageInfo(0, 0, "");
            }
            return null;
        }

        private static bool TryJpegSize(ReadOnlySpan<byte> data, out int width, out int height)
        {
            width = 0;
            height = 0;
            var position = 2;
            while (position + 4 <= data.Length)
            {
                if (data[position] != 0xff)
                {
                    position++;
                    continue;
                }
                var marker = data[position + 1];
                if (marker == 0xff)
                {
                    position++;
                    continue;
                }
                if (marker == 0xd8 || marker == 0x01 || (marker >= 0xd0 && marker <= 0xd7))
                {
                    position += 2;
                    continue;
                }
                if (marker == 0xda)
                {
                    return false;
                }
                var segment = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(position + 2, 2));
                if (segment < 2)
                {
                    return false;
                }
                if (IsJpegSof(marker))
                {
                    if (position + 9 > data.Length)
                    {
                        return false;
                    }
                    height = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(position + 5, 2));
                    width = BinaryPrimitives.ReadUInt16BigEndian(data.Slice(position + 7, 2));
                    return true;
                }
                position += 2 + segment;
            }
            return false;
        }

        private static bool IsJpegSof(byte marker)
        {
            return marker is 0xc0 or 0xc1 or 0xc2 or 0xc3 or 0xc5 or 0xc6 or 0xc7
                or 0xc9 or 0xca or 0xcb or 0xcd or 0xce or 0xcf;
        }

        private static ImageInfo? ReadWebP(ReadOnlySpan<byte> data)
        {
            if (EqualsAscii(data.Slice(12, 4), "VP8 "))
            {
                if (data.Length < 30 || data[23] != 0x9d || data[24] != 0x01 || data[25] != 0x2a)
                {
                    return null;
                }
                var width = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(26, 2)) & 0x3fff;
                var height = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(28, 2)) & 0x3fff;
                return new ImageInfo(width, height, "webp");
            }

            if (EqualsAscii(data.Slice(12, 4), "VP8L"))
            {
                if (data.Length < 25 || data[20] != 0x2f)
                {
                    return null;
                }
                var bits = BinaryPrimitives.ReadUInt32LittleEndian(data.Slice(21, 4));
                var width = (int)(bits & 0x3fff) + 1;
                var height = (int)((bits >> 14) & 0x3fff) + 1;
                return new ImageInfo(width, height, "webp");
            }

            if (EqualsAscii(data.Slice(12, 4), "VP8X"))
            {
                if (data.Length < 30)
                {
                    return null;
                }
                var width = (data[24] | (data[25] << 8) | (data[26] << 16)) + 1;
                var height = (data[27] | (data[28] << 8) | (data[29] << 16)) + 1;
                return new ImageInfo(width, height, "webp");
            }
            return null;
        }

        private static bool IsOtherImage(ReadOnlySpan<byte> data)
        {
            if (data.StartsWith(Bmp) || data.StartsWith(Ico) || data.StartsWith(TiffLittle) ||
                data.StartsWith(TiffBig) || data.StartsWith(Psd) || data.StartsWith(Fws) ||
                data.StartsWith(Cws) || data.StartsWith(Define))
            {
                return true;
            }
            if (data.Length >= 8 && EqualsAscii(data.Slice(4, 4), "jP  "))
            {
                return true;
            }
            if (data.Length >= 12 && EqualsAscii(data.Slice(4, 4), "ftyp"))
            {
                var brand = data.Slice(8, 4);
                return EqualsAscii(brand, "avif") || EqualsAscii(brand, "avis") ||
                       EqualsAscii(brand, "heic") || EqualsAscii(brand, "heix") ||
                       EqualsAscii(brand, "hevc") || EqualsAscii(brand, "hevx") ||
                       EqualsAscii(brand, "mif1") || EqualsAscii(brand, "msf1");
            }
            return false;
        }

        private static bool EqualsAscii(ReadOnlySpan<byte> value, string text)
        {
            if (value.Length != text.Length)
            {
                return false;
            }
            for (var index = 0; index < text.Length; index++)
            {
                if (value[index] != (byte)text[index])
                {
                    return false;
                }
            }
            return true;
        }

        }

    /* ══════════════════════════════════════════════════════════════════════
     *   业 务 逻 辑 区（类的底部，只改下面两个方法）
     * ══════════════════════════════════════════════════════════════════════ */

    /* ══════════════════════════════════════════════════════════════════════
     *                          接 口 说 明
     * ----------------------------------------------------------------------
     * 接收（POST multipart/form-data）
     *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
     *   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
     *
     * 成功：HTTP 200，返回数组，顺序与上传一致
     *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
     *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
     *
     * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
     *   校验不通过不会写入任何文件
     * ══════════════════════════════════════════════════════════════════════ */

    /* ┌──────────────────────────────────────────────────────────────────┐
     * │  业 务 逻 辑 ①：存图之前检查                                        │
     * │                                                                  │
     * │  fields  就是前端提交的业务参数：userid、token 这些表单字段         │
     * │  files   本次每张图的摘要：index、size、ext、width、height          │
     * │                                                                  │
     * │  返回 true                        → 继续存                         │
     * │  返回 false                       → 整批拒绝，前端：业务校验未通过  │
     * │  抛 shearphotoException("文案")   → 整批拒绝，前端看到你的文案      │
     * │                                                                  │
     * │  返回 false 和抛异常这两种拒绝，磁盘上都不会产生文件。              │
     * └──────────────────────────────────────────────────────────────────┘ */
    public bool BeforeSave(Dictionary<string, string> fields, List<BusinessImage> files)
    {
        // ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

        // 例：没登录就别传
        // if (!fields.TryGetValue("userid", out var userId) || string.IsNullOrWhiteSpace(userId))
        // {
        //     throw new shearphotoException("请先登录");
        // }
        //
        // 例：配额不够就拒绝
        // if (remaining < files.Count) return false;

        return true;
    }

    /* ══════════════════════════════════════════════════════════════════════
     *                          接 口 说 明
     * ----------------------------------------------------------------------
     * 接收（POST multipart/form-data）
     *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
     *   fields                       业务参数，字段由 extraParams 或 SendServer(postData) 提交
     *
     * 成功：HTTP 200，返回数组，顺序与上传一致
     *   [{"ImgUrl":"/static/file/shearphoto_file/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
     *   ImgUrl 由 saveUrl + 文件名组成，前端原样使用；saveUrl 必须写成可直接访问的完整地址
     *
     * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
     *   校验不通过不会写入任何文件
     * ══════════════════════════════════════════════════════════════════════ */

    /* ┌──────────────────────────────────────────────────────────────────┐
     * │  业 务 逻 辑 ②：全部存好之后做事                                    │
     * │                                                                  │
     * │  fields  同上                                                      │
     * │  result  已保存的文件：                                            │
     * │           [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]      │
     * │                                                                  │
     * │  没有返回值；这里抛异常只写日志，图片已存好、前端照常收到结果。      │
     * │  需要"入库失败就撤销上传"，请把检查放到 BeforeSave。               │
     * └──────────────────────────────────────────────────────────────────┘ */
    public void AfterSave(Dictionary<string, string> fields, List<SavedImage> result)
    {
        // ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

        // 例：把地址写进数据库
        // SaveAvatarToDatabase(fields["userid"], result);
    }

    /* 最底下两行入口：new 再 HandleAsync()，下面没有任何代码 */
    public static async Task Main(string[] args)
    {
        var shearphoto = new shearphoto(args);
        await shearphoto.HandleAsync();
    }
}
