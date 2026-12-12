using System;
using System.Collections.Generic;
using System.Collections.Specialized;
using System.Configuration;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Web;

namespace ShearPhoto.Aspx
{
    /* 业务错误：抛它，前端就收到你的文案。 */
    public class ShearPhotoException : Exception
    {
        public ShearPhotoException(string message) : base(message)
        {
        }
    }

    /// <summary>
    /// ShearPhoto 3.0 截图接口 ASPX 版。
    ///
    /// 一个类包住整个后端：配置读取、请求处理、图片校验、落盘、业务钩子都在这里。
    /// 业务代码在最底部 BeforeSave / AfterSave。
    /// </summary>
    public class ShearPhoto
    {
        private static readonly Regex NumberedField = new Regex(@"^upImg([1-9][0-9]*)$", RegexOptions.Compiled);
        private readonly HttpContext _context;
        private bool _responded;

        public ShearPhoto(HttpContext context)
        {
            _context = context;
        }

        /// <summary>
        /// 入口：处理一次上传：校验全部图片 → 业务前置 → 全部通过后统一保存 → 业务后置
        /// </summary>
        public void Handle()
        {
            HttpContext context = _context;
            try
            {
                Options options = Options.Load();
                ApplyCors(context, options.Cors);

                if (string.Equals(context.Request.HttpMethod, "OPTIONS", StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.StatusCode = 204;
                    _responded = true;
                    Complete(context);
                    return;
                }
                if (!string.Equals(context.Request.HttpMethod, "POST", StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.AddHeader("Allow", "POST, OPTIONS");
                    WriteError(context, "仅支持 POST / OPTIONS");
                    return;
                }

                List<UploadFile> files = CollectFiles(context.Request);
                if (files.Count == 0)
                {
                    throw new ShearPhotoException("没有接收到上传文件，请至少上传 1 张图片");
                }
                List<SavedImage> result = Process(files, context.Request.Form, options);
                WriteJson(context, 200, SavedImage.ToJsonArray(result));
            }
            catch (ShearPhotoException ex)
            {
                if (!_responded)
                {
                    WriteError(context, ex.Message);
                }
            }
            catch (Exception)
            {
                if (!_responded)
                {
                    WriteError(context, "服务器处理失败，请查看后端日志");
                }
            }
        }

        private static void ApplyCors(HttpContext context, string cors)
        {
            if (string.IsNullOrWhiteSpace(cors))
            {
                return;
            }
            context.Response.AddHeader("Access-Control-Allow-Origin", cors);
            context.Response.AddHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
            context.Response.AddHeader("Access-Control-Allow-Headers", "Content-Type");
            context.Response.AddHeader("Access-Control-Max-Age", "86400");
            if (cors != "*")
            {
                context.Response.AddHeader("Vary", "Origin");
            }
        }

        private static void Complete(HttpContext context)
        {
            context.Response.Flush();
            context.ApplicationInstance.CompleteRequest();
        }

        private void WriteJson(HttpContext context, int status, string json)
        {
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/json; charset=utf-8";
            context.Response.ContentEncoding = Encoding.UTF8;
            context.Response.Write(json);
            _responded = true;
            Complete(context);
        }

        private void WriteError(HttpContext context, string message)
        {
            WriteJson(context, 200, "{\"erro\":\"" + JsonString(message) + "\"}");
        }

        private static string JsonString(string value)
        {
            return HttpUtility.JavaScriptStringEncode(value ?? "");
        }

        /*upImg 优先；没有 upImg 才用 upImg[]；两者都没有才按数字后缀排序处理。
         * 空 filename 的槽位（没选文件）跳过但序号照占；带文件名的 0 字节文件保留，交给校验阶段报错。*/
        private static List<UploadFile> CollectFiles(HttpRequest request)
        {
            List<HttpPostedFile> direct = FilesByName(request, "upImg");
            if (direct.Count == 0)
            {
                direct = FilesByName(request, "upImg[]");
            }
            List<UploadFile> result = new List<UploadFile>();
            if (direct.Count > 0)
            {
                for (int index = 0; index < direct.Count; index++)
                {
                    if (!string.IsNullOrEmpty(direct[index].FileName))
                    {
                        result.Add(new UploadFile(index, direct[index]));
                    }
                }
                return result;
            }

            SortedDictionary<int, HttpPostedFile> numbered = new SortedDictionary<int, HttpPostedFile>();
            for (int i = 0; i < request.Files.Count; i++)
            {
                string field = request.Files.GetKey(i) ?? "";
                Match matched = NumberedField.Match(field);
                if (!matched.Success)
                {
                    continue;
                }
                int number;
                if (!int.TryParse(matched.Groups[1].Value, NumberStyles.None, CultureInfo.InvariantCulture, out number) ||
                    number < 1)
                {
                    continue;
                }
                HttpPostedFile file = request.Files.Get(i);
                if (file != null && !string.IsNullOrEmpty(file.FileName))
                {
                    numbered[number - 1] = file;
                }
            }
            foreach (KeyValuePair<int, HttpPostedFile> pair in numbered)
            {
                result.Add(new UploadFile(pair.Key, pair.Value));
            }
            return result;
        }

        private static List<HttpPostedFile> FilesByName(HttpRequest request, string field)
        {
            List<HttpPostedFile> result = new List<HttpPostedFile>();
            for (int i = 0; i < request.Files.Count; i++)
            {
                if (string.Equals(request.Files.GetKey(i), field, StringComparison.Ordinal))
                {
                    HttpPostedFile file = request.Files.Get(i);
                    if (file != null)
                    {
                        result.Add(file);
                    }
                }
            }
            return result;
        }

        /// <summary>
        /// 真正的处理：校验 → 业务前置 → 统一保存 → 业务后置
        /// </summary>
        private List<SavedImage> Process(List<UploadFile> files, NameValueCollection fields, Options options)
        {
            if (options.MaxCount > 0 && files.Count > options.MaxCount)
            {
                throw new ShearPhotoException("最多只能上传 " + options.MaxCount.ToString(CultureInfo.InvariantCulture) +
                    " 张图片，本次上传了 " + files.Count.ToString(CultureInfo.InvariantCulture) + " 张");
            }

            List<CheckedFile> checkedFiles = new List<CheckedFile>(files.Count);
            foreach (UploadFile file in files)
            {
                int limit = LimitFor(file.Index, options);
                checkedFiles.Add(Validate(file, limit, options));
            }

            /*业务前置：返回 false 或抛 ShearPhotoException 就整批拒绝，一张都不存*/
            if (!BeforeSave(fields, Describe(checkedFiles)))
            {
                throw new ShearPhotoException("业务校验未通过");
            }

            List<SavedImage> result = SaveAll(checkedFiles, options);

            /*业务后置：抛错只记日志，图片已经存好，响应照常返回*/
            try
            {
                AfterSave(fields, result);
            }
            catch (Exception ex)
            {
                Trace.TraceError("[aspx] AfterSave 失败，图片已保存：" + ex.Message);
            }
            return result;
        }

        /// <summary>
        /// 给业务看的摘要：不含文件内容，可以安全写日志或入库
        /// </summary>
        private static List<BusinessImage> Describe(List<CheckedFile> checkedFiles)
        {
            List<BusinessImage> result = new List<BusinessImage>(checkedFiles.Count);
            foreach (CheckedFile item in checkedFiles)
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

        private static int LimitFor(int index, Options options)
        {
            if (options.PerFileLimits == null)
            {
                return options.UniformLimit;
            }
            if (index < 0 || index >= options.PerFileLimits.Length)
            {
                throw FileError(index, "没有配置宽高限制");
            }
            return options.PerFileLimits[index];
        }

        private static CheckedFile Validate(UploadFile item, int limit, Options options)
        {
            HttpPostedFile file = item.File;
            if (file.ContentLength == 0)
            {
                throw FileError(item.Index, "文件大小为 0，请重新选择图片");
            }
            if (options.UploadMaxSize > 0 &&
                file.ContentLength > (long)options.UploadMaxSize * 1024 * 1024)
            {
                throw FileError(item.Index, "单张大小不能超过 " +
                    options.UploadMaxSize.ToString(CultureInfo.InvariantCulture) + "MB");
            }

            byte[] data = ReadAllBytes(file);
            ImageInfo info = ImageInfoParser.Read(data);
            if (info == null)
            {
                throw FileError(item.Index, "无法识别，请上传有效的图片文件");
            }
            if (!options.AllowedTypes.Contains(info.Ext))
            {
                throw FileError(item.Index, "图片类型与后端设置不符");
            }
            if (info.Width < 1 || info.Height < 1)
            {
                throw FileError(item.Index, "无法识别，请上传有效的图片文件");
            }
            if (limit > 0 && (info.Width > limit || info.Height > limit))
            {
                throw FileError(item.Index,
                    "宽和高不能超过 " + limit.ToString(CultureInfo.InvariantCulture) + "px（当前 " +
                    info.Width.ToString(CultureInfo.InvariantCulture) + "x" +
                    info.Height.ToString(CultureInfo.InvariantCulture) +
                    "），请检查前端 outputSizes 是否与后端 upMaxWH 一致");
            }
            if (options.Proportions.Count > 0)
            {
                double tolerance = ProportionTolerance(info.Width, info.Height, options);
                bool matched = false;
                foreach (double proportion in options.Proportions)
                {
                    if (Math.Abs(info.Width - info.Height * proportion) <= tolerance + 1e-9)
                    {
                        matched = true;
                        break;
                    }
                }
                if (!matched)
                {
                    throw FileError(item.Index, "与后端绑定的比例不一致");
                }
            }
            return new CheckedFile(item.Index, data, info);
        }

        private static double ProportionTolerance(int width, int height, Options options)
        {
            if (options.FixedTolerance.HasValue)
            {
                return options.FixedTolerance.Value;
            }
            double value = Math.Max(0.5, height * 0.01);
            if (width >= 50 || height >= 50)
            {
                value = Math.Max(1, value);
            }
            return value;
        }

        private static byte[] ReadAllBytes(HttpPostedFile file)
        {
            int length = file.ContentLength;
            byte[] data = new byte[length];
            int offset = 0;
            while (offset < length)
            {
                int read = file.InputStream.Read(data, offset, length - offset);
                if (read <= 0)
                {
                    break;
                }
                offset += read;
            }
            if (offset != length)
            {
                throw new ShearPhotoException("读取上传文件失败");
            }
            return data;
        }

        private static List<SavedImage> SaveAll(List<CheckedFile> checkedFiles, Options options)
        {
            EnsureDirectory(options.SaveDirectoryFullPath);
            List<string> written = new List<string>(checkedFiles.Count);
            List<SavedImage> result = new List<SavedImage>(checkedFiles.Count);
            try
            {
                foreach (CheckedFile item in checkedFiles)
                {
                    string name = GenerateFileName(item.Index, item.Info.Ext);
                    string target = Path.Combine(options.SaveDirectoryFullPath, name);
                    written.Add(target);
                    try
                    {
                        File.WriteAllBytes(target, item.Data);
                    }
                    catch (Exception ex) when (ex is IOException || ex is UnauthorizedAccessException)
                    {
                        throw FileError(item.Index, "保存失败，请检查目录权限");
                    }
                    result.Add(new SavedImage(
                        options.UrlBase + name,
                        name,
                        item.Info.Width,
                        item.Info.Height));
                }
            }
            catch
            {
                foreach (string path in written)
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

        private static void EnsureDirectory(string dir)
        {
            if (File.Exists(dir))
            {
                throw new ShearPhotoException("截图目录路径被文件占用，请检查 saveDir 配置");
            }
            try
            {
                if (!Directory.Exists(dir))
                {
                    Directory.CreateDirectory(dir);
                }
                string probe = Path.Combine(dir, ".shearphoto-write-test-" + Guid.NewGuid().ToString("N"));
                File.WriteAllText(probe, "");
                File.Delete(probe);
            }
            catch
            {
                throw new ShearPhotoException("截图目录创建失败或不可写，请检查 saveDir 配置和目录权限");
            }
        }

        private static string GenerateFileName(int index, string ext)
        {
            string stamp = Guid.NewGuid().ToString("N").Substring(0, 16);
            string random = new Random().Next(100, 1000).ToString(CultureInfo.InvariantCulture);
            return "shearphoto_" + stamp + "_" + random + "_" +
                (index + 1).ToString(CultureInfo.InvariantCulture) + "." + ext;
        }

        private static ShearPhotoException FileError(int index, string message)
        {
            return new ShearPhotoException("第" + (index + 1).ToString(CultureInfo.InvariantCulture) + "张图片：" + message);
        }

        private sealed class UploadFile
        {
            public UploadFile(int index, HttpPostedFile file)
            {
                Index = index;
                File = file;
            }

            public int Index { get; private set; }
            public HttpPostedFile File { get; private set; }
        }

        private sealed class CheckedFile
        {
            public CheckedFile(int index, byte[] data, ImageInfo info)
            {
                Index = index;
                Data = data;
                Info = info;
            }

            public int Index { get; private set; }
            public byte[] Data { get; private set; }
            public ImageInfo Info { get; private set; }
        }

        /// <summary>给 BeforeSave 用的图片摘要，不暴露文件内容。</summary>
        public sealed class BusinessImage
        {
            public BusinessImage(int index, int size, string ext, int width, int height)
            {
                Index = index;
                Size = size;
                Ext = ext;
                Width = width;
                Height = height;
            }

            public int Index { get; private set; }
            public int Size { get; private set; }
            public string Ext { get; private set; }
            public int Width { get; private set; }
            public int Height { get; private set; }
        }

        public sealed class SavedImage
        {
            public SavedImage(string imgUrl, string imgName, int width, int height)
            {
                ImgUrl = imgUrl;
                ImgName = imgName;
                ImgWidth = width;
                ImgHeight = height;
            }

            public string ImgUrl { get; private set; }
            public string ImgName { get; private set; }
            public int ImgWidth { get; private set; }
            public int ImgHeight { get; private set; }

            public static string ToJsonArray(List<SavedImage> items)
            {
                StringBuilder builder = new StringBuilder();
                builder.Append('[');
                for (int i = 0; i < items.Count; i++)
                {
                    if (i > 0)
                    {
                        builder.Append(',');
                    }
                    SavedImage item = items[i];
                    builder.Append("{\"ImgUrl\":\"").Append(JsonString(item.ImgUrl));
                    builder.Append("\",\"ImgName\":\"").Append(JsonString(item.ImgName));
                    builder.Append("\",\"ImgWidth\":").Append(item.ImgWidth.ToString(CultureInfo.InvariantCulture));
                    builder.Append(",\"ImgHeight\":").Append(item.ImgHeight.ToString(CultureInfo.InvariantCulture));
                    builder.Append('}');
                }
                builder.Append(']');
                return builder.ToString();
            }
        }

        private sealed class Options
        {
            public string SaveDirectoryFullPath { get; private set; }
            public string UrlBase { get; private set; }
            public List<double> Proportions { get; private set; }
            public double? FixedTolerance { get; private set; }
            public HashSet<string> AllowedTypes { get; private set; }
            public int[] PerFileLimits { get; private set; }
            public int UniformLimit { get; private set; }
            public int MaxCount { get; private set; }
            public int UploadMaxSize { get; private set; }
            public string Cors { get; private set; }

            public static Options Load()
            {
                NameValueCollection app = ConfigurationManager.AppSettings;
                Options options = new Options();

                /*默认参数只写在 web.config 里，代码不兜底：缺哪项直接报错*/
                options.SaveDirectoryFullPath = ResolveSaveDir(Require(app, "shearphoto.saveDir"));
                options.UrlBase = Require(app, "shearphoto.saveUrl");

                options.Proportions = new List<double>();
                foreach (string item in SplitList(Require(app, "shearphoto.proportional")))
                {
                    double? proportion = ParseProportion(item);
                    if (proportion.HasValue && !options.Proportions.Contains(proportion.Value))
                    {
                        options.Proportions.Add(proportion.Value);
                    }
                }
                options.FixedTolerance = ParseNonNegativeDouble(Require(app, "shearphoto.proportionalTolerance"));

                options.AllowedTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (string item in SplitList(Require(app, "shearphoto.imageTypes")))
                {
                    string name = item.Trim().TrimStart('.').ToLowerInvariant();
                    if (name == "jpeg" || name == "jpe" || name == "jfif")
                    {
                        name = "jpg";
                    }
                    if (name == "jpg" || name == "png" || name == "gif" || name == "webp")
                    {
                        options.AllowedTypes.Add(name);
                    }
                }

                string up = Require(app, "shearphoto.upMaxWH");
                if (up.Contains(",") || up.Contains("["))
                {
                    List<string> items = SplitList(up);
                    if (items.Count == 0)
                    {
                        items.Add("0");
                    }
                    options.PerFileLimits = items.Select(ToNonNegativeInt).ToArray();
                    options.MaxCount = options.PerFileLimits.Length;
                    options.UniformLimit = 0;
                }
                else
                {
                    options.PerFileLimits = null;
                    options.UniformLimit = ToNonNegativeInt(up);
                    options.MaxCount = ToNonNegativeInt(Require(app, "shearphoto.upMaxCount"));
                }
                options.UploadMaxSize = ToNonNegativeInt(Require(app, "shearphoto.uploadMaxSize"));
                options.Cors = Require(app, "shearphoto.cors");
                return options;
            }

            /*配置项必须存在：默认值只写在 web.config 里，代码不兜底*/
            private static string Require(NameValueCollection app, string key)
            {
                string value = app[key];
                if (value == null)
                {
                    throw new ShearPhotoException("请先在 web.config 中配置 " + key);
                }
                return value.Trim();
            }

            /*saveDir 原样使用，主程序不做任何拼接；IIS 工作进程目录不固定，所以必须是绝对路径*/
            private static string ResolveSaveDir(string raw)
            {
                if (raw.Length == 0)
                {
                    throw new ShearPhotoException("请先配置 saveDir");
                }
                if (!Path.IsPathRooted(raw))
                {
                    throw new ShearPhotoException("saveDir 请配置绝对路径，例如 D:\\wwwroot\\shearphoto\\file\\shearphoto_file");
                }
                return raw;
            }

            private static List<string> SplitList(string raw)
            {
                string value = raw.Replace("[", " ").Replace("]", " ");
                return value
                    .Split(new char[] { ',', ';', ' ', '\t', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries)
                    .Select(item => item.Trim())
                    .Where(item => item.Length > 0)
                    .ToList();
            }

            private static int ToNonNegativeInt(string raw)
            {
                int value;
                if (!int.TryParse(raw.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out value) || value < 0)
                {
                    return 0;
                }
                return value;
            }

            private static double? ParseProportion(string raw)
            {
                string text = raw.Trim();
                if (text.Length == 0)
                {
                    return null;
                }
                double value;
                int slash = text.IndexOf('/');
                if (slash > 0)
                {
                    double left;
                    double right;
                    if (!double.TryParse(text.Substring(0, slash).Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out left) ||
                        !double.TryParse(text.Substring(slash + 1).Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out right) ||
                        left <= 0 || right <= 0)
                    {
                        return null;
                    }
                    value = left / right;
                }
                else if (!double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out value))
                {
                    return null;
                }
                if (double.IsNaN(value) || double.IsInfinity(value) || value <= 0)
                {
                    return null;
                }
                return value;
            }

            private static double? ParseNonNegativeDouble(string raw)
            {
                double value;
                if (!double.TryParse(raw.Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out value) ||
                    double.IsNaN(value) || double.IsInfinity(value) || value < 0)
                {
                    return null;
                }
                return value;
            }
        }

        private sealed class ImageInfo
        {
            public ImageInfo(int width, int height, string ext)
            {
                Width = width;
                Height = height;
                Ext = ext;
            }

            public int Width { get; private set; }
            public int Height { get; private set; }
            public string Ext { get; private set; }
        }

        private static class ImageInfoParser
        {
            private static readonly byte[] PngSignature = new byte[] { 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a };
            private static readonly byte[] Bmp = new byte[] { 0x42, 0x4d };
            private static readonly byte[] Ico = new byte[] { 0x00, 0x00, 0x01, 0x00 };
            private static readonly byte[] TiffLittle = new byte[] { 0x49, 0x49, 0x2a, 0x00 };
            private static readonly byte[] TiffBig = new byte[] { 0x4d, 0x4d, 0x00, 0x2a };
            private static readonly byte[] Psd = new byte[] { 0x38, 0x42, 0x50, 0x53 };
            private static readonly byte[] Fws = new byte[] { 0x46, 0x57, 0x53 };
            private static readonly byte[] Cws = new byte[] { 0x43, 0x57, 0x53 };
            private static readonly byte[] Define = new byte[] { 0x23, 0x64, 0x65, 0x66, 0x69, 0x6e, 0x65 };

            public static ImageInfo Read(byte[] data)
            {
                if (data == null || data.Length == 0)
                {
                    return null;
                }
                if (StartsWith(data, PngSignature))
                {
                    if (data.Length < 24 || !AsciiEquals(data, 12, "IHDR"))
                    {
                        return null;
                    }
                    return new ImageInfo((int)ReadUInt32Big(data, 16), (int)ReadUInt32Big(data, 20), "png");
                }
                if (AsciiEquals(data, 0, "GIF87a") || AsciiEquals(data, 0, "GIF89a"))
                {
                    if (data.Length < 10)
                    {
                        return null;
                    }
                    return new ImageInfo(ReadUInt16Little(data, 6), ReadUInt16Little(data, 8), "gif");
                }
                if (data.Length >= 2 && data[0] == 0xff && data[1] == 0xd8)
                {
                    int width;
                    int height;
                    if (!TryJpegSize(data, out width, out height))
                    {
                        return null;
                    }
                    return new ImageInfo(width, height, "jpg");
                }
                if (data.Length >= 16 && AsciiEquals(data, 0, "RIFF") && AsciiEquals(data, 8, "WEBP"))
                {
                    return ReadWebP(data);
                }
                if (IsOtherImage(data))
                {
                    return new ImageInfo(0, 0, "");
                }
                return null;
            }

            private static bool TryJpegSize(byte[] data, out int width, out int height)
            {
                width = 0;
                height = 0;
                int position = 2;
                while (position + 4 <= data.Length)
                {
                    if (data[position] != 0xff)
                    {
                        position++;
                        continue;
                    }
                    byte marker = data[position + 1];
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
                    int segment = ReadUInt16Big(data, position + 2);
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
                        height = ReadUInt16Big(data, position + 5);
                        width = ReadUInt16Big(data, position + 7);
                        return true;
                    }
                    position += 2 + segment;
                }
                return false;
            }

            private static bool IsJpegSof(byte marker)
            {
                return marker == 0xc0 || marker == 0xc1 || marker == 0xc2 || marker == 0xc3 ||
                       marker == 0xc5 || marker == 0xc6 || marker == 0xc7 || marker == 0xc9 ||
                       marker == 0xca || marker == 0xcb || marker == 0xcd || marker == 0xce ||
                       marker == 0xcf;
            }

            private static ImageInfo ReadWebP(byte[] data)
            {
                if (AsciiEquals(data, 12, "VP8 "))
                {
                    if (data.Length < 30 || data[23] != 0x9d || data[24] != 0x01 || data[25] != 0x2a)
                    {
                        return null;
                    }
                    return new ImageInfo(
                        ReadUInt16Little(data, 26) & 0x3fff,
                        ReadUInt16Little(data, 28) & 0x3fff,
                        "webp");
                }
                if (AsciiEquals(data, 12, "VP8L"))
                {
                    if (data.Length < 25 || data[20] != 0x2f)
                    {
                        return null;
                    }
                    uint bits = ReadUInt32Little(data, 21);
                    return new ImageInfo((int)(bits & 0x3fff) + 1, (int)((bits >> 14) & 0x3fff) + 1, "webp");
                }
                if (AsciiEquals(data, 12, "VP8X"))
                {
                    if (data.Length < 30)
                    {
                        return null;
                    }
                    int width = data[24] | (data[25] << 8) | (data[26] << 16);
                    int height = data[27] | (data[28] << 8) | (data[29] << 16);
                    return new ImageInfo(width + 1, height + 1, "webp");
                }
                return null;
            }

            private static bool IsOtherImage(byte[] data)
            {
                if (StartsWith(data, Bmp) || StartsWith(data, Ico) || StartsWith(data, TiffLittle) ||
                    StartsWith(data, TiffBig) || StartsWith(data, Psd) || StartsWith(data, Fws) ||
                    StartsWith(data, Cws) || StartsWith(data, Define))
                {
                    return true;
                }
                if (data.Length >= 8 && AsciiEquals(data, 4, "jP  "))
                {
                    return true;
                }
                if (data.Length >= 12 && AsciiEquals(data, 4, "ftyp"))
                {
                    return AsciiEquals(data, 8, "avif") || AsciiEquals(data, 8, "avis") ||
                           AsciiEquals(data, 8, "heic") || AsciiEquals(data, 8, "heix") ||
                           AsciiEquals(data, 8, "hevc") || AsciiEquals(data, 8, "hevx") ||
                           AsciiEquals(data, 8, "mif1") || AsciiEquals(data, 8, "msf1");
                }
                return false;
            }

            private static bool StartsWith(byte[] data, byte[] signature)
            {
                if (data.Length < signature.Length)
                {
                    return false;
                }
                for (int i = 0; i < signature.Length; i++)
                {
                    if (data[i] != signature[i])
                    {
                        return false;
                    }
                }
                return true;
            }

            private static bool AsciiEquals(byte[] data, int offset, string text)
            {
                if (offset < 0 || offset + text.Length > data.Length)
                {
                    return false;
                }
                for (int i = 0; i < text.Length; i++)
                {
                    if (data[offset + i] != (byte)text[i])
                    {
                        return false;
                    }
                }
                return true;
            }

            private static int ReadUInt16Big(byte[] data, int offset)
            {
                return (data[offset] << 8) | data[offset + 1];
            }

            private static int ReadUInt16Little(byte[] data, int offset)
            {
                return data[offset] | (data[offset + 1] << 8);
            }

            private static uint ReadUInt32Big(byte[] data, int offset)
            {
                return ((uint)data[offset] << 24) | ((uint)data[offset + 1] << 16) |
                       ((uint)data[offset + 2] << 8) | data[offset + 3];
            }

            private static uint ReadUInt32Little(byte[] data, int offset)
            {
                return data[offset] | ((uint)data[offset + 1] << 8) |
                       ((uint)data[offset + 2] << 16) | ((uint)data[offset + 3] << 24);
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
         *   fields                       业务参数（表单字段），由前端 extraParams / postData 提交
         *
         * 成功：HTTP 200，返回数组，顺序与上传一致
         *   [{"ImgUrl":"uploads/xxx_1.jpg","ImgName":"xxx_1.jpg","ImgWidth":250,"ImgHeight":250}]
         *   ImgUrl 为相对路径，前端以 relativeUrl 为基准解析
         *
         * 失败：HTTP 200，返回 {"erro":"第2张图片：与后端绑定的比例不一致"}
         *   校验不通过不会写入任何文件
         * ══════════════════════════════════════════════════════════════════════ */

        /* ┌──────────────────────────────────────────────────────────────────┐
         * │  业 务 逻 辑 ①：存图之前检查                                        │
         * │                                                                  │
         * │  fields  就是前端提交的表单字段：userid、token 这些                │
         * │  files   本次每张图的摘要：index、size、ext、width、height          │
         * │                                                                  │
         * │  返回 true                        → 继续存                         │
         * │  返回 false                       → 整批拒绝，前端：业务校验未通过  │
         * │  抛 ShearPhotoException("文案")   → 整批拒绝，前端看到你的文案      │
         * │                                                                  │
         * │  返回 false 和抛异常这两种拒绝，磁盘上都不会产生文件。              │
         * └──────────────────────────────────────────────────────────────────┘ */
        public bool BeforeSave(NameValueCollection fields, List<BusinessImage> files)
        {
            // ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

            // 例：没登录就别传
            // if (string.IsNullOrEmpty(fields["userid"]))
            // {
            //     throw new ShearPhotoException("请先登录");
            // }
            //
            // 例：配额不够就拒绝
            // if (remaining < files.Count) return false;

            return true;
        }

        /* ┌──────────────────────────────────────────────────────────────────┐
         * │  业 务 逻 辑 ②：全部存好之后做事                                    │
         * │                                                                  │
         * │  fields  同上                                                      │
         * │  result  已保存的文件：                                            │
         * │           [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}, ...]      │
         * │                                                                  │
         * │  没有返回值；这里抛异常只写 Trace，图片已存好、前端照常收到结果。   │
         * │  需要"入库失败就撤销上传"，请把检查放到 BeforeSave。               │
         * └──────────────────────────────────────────────────────────────────┘ */
        public void AfterSave(NameValueCollection fields, List<SavedImage> result)
        {
            // ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

            // 例：把地址写进数据库
            // SaveAvatarToDatabase(fields["userid"], result);
        }
    }

    /* 最底下两行入口：new 再 Handle()，下面没有任何代码 */
    public partial class ShearPhotoUpload : System.Web.UI.Page
    {
        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            ShearPhoto shearPhoto = new ShearPhoto(HttpContext.Current);
            shearPhoto.Handle();
        }
    }
}
