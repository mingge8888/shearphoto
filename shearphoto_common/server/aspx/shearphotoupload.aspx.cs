/*
 * ========================================================================
 *  shearphoto 3.0 正式版 - ASPX 截图接口（WebForms 单文件版）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（ASP.NET WebForms 演示接口）
 *
 *  作者：明哥（大头仔）
 *  联系QQ：399195513
 *  版权所有 © 2026 shearphoto. All Rights Reserved.
 *  许可证：MIT
 *
 *  二次开发请保留本版权与联系方式注释。
 * ========================================================================
 *
 *  ╔══════════════════════════════════════════════════════════════════╗
 *  ║  业务逻辑写在 class shearphoto 最底部的两个方法：                  ║
 *  ║      BeforeSave(fields, files)    存图之前，可以整批拒绝           ║
 *  ║      AfterSave(fields, result)    存好之后，入库、记账、发通知     ║
 *  ║  一路滚到类底部的「业 务 逻 辑 区」，就是你要改的地方。            ║
 *  ╚══════════════════════════════════════════════════════════════════╝
 *
 *  这个文件从上到下就三块：
 *      1. 异常类（几行，不用管）
 *      2. class shearphoto —— 校验、存图、HTTP 的机器 + 你的业务方法
 *      3. 最底下入口 —— new shearphoto(HttpContext.Current) 再 Handle()，下面没有任何代码
 *
 *  配置仍然在同目录 web.config 的 appSettings，只放参数，不放业务。
 *  只依赖 System.Web，不需要 NuGet 包。
 */

using System;
using System.Collections.Generic;
using System.Collections.Specialized;
using System.Configuration;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Web;

namespace shearphoto.Aspx
{
    /* 业务错误：抛它，前端就收到你的文案。 */
    public class shearphotoexception : Exception
    {
        public shearphotoexception(string message) : base(message)
        {
        }
    }

    /* shearphoto 3.0 截图接口 ASPX 版：读配置 → 收文件 → 逐张校验 → 业务前置 → 统一落盘 → 业务后置 → 出 JSON。
     *
     * 接口：POST multipart/form-data，字段 upImg / upImg[] / upImg1~N，序号对应 upMaxWH 的每一项；
     *   成功 200 返回 [{"ImgUrl","ImgName","ImgWidth","ImgHeight"}]，失败 200 返回 {"erro":"文案"}，
     *   任意一张不合格整批拒绝，磁盘上不留文件。
     *
     * 业务代码只改文件底部的 BeforeSave / AfterSave。
     */
    public class shearphoto
    {
        private const string FieldDirect = "upImg";
        private const string FieldArray = "upImg[]";
        private const string NumberedPrefix = "upImg";
        private const string JsonContentType = "application/json; charset=utf-8";

        /*只读文件头：绝大多数图片在前 64KB 内就能识别，不必把整张图读进内存*/
        private const int HeaderPeek = 64 << 10;
        /*文件头读满仍识别不出来时（只有 JPEG 的帧头可能靠后），最多再读到 16MB*/
        private const int HeaderLimit = 16 << 20;

        /*配置只解析一次：web.config 一改 ASP.NET 会重启应用域，缓存自然失效；解析失败不进缓存，改完立刻生效*/
        private static Options _cachedOptions;

        private readonly HttpContext _context;
        private bool _responded;

        public shearphoto(HttpContext context)
        {
            _context = context;
        }

        /*入口：处理一次请求。*/
        public void Handle()
        {
            HttpContext context = _context;
            try
            {
                Options options = GetOptions(context);
                ApplyCors(context, options.Cors);

                string method = context.Request.HttpMethod;
                if (string.Equals(method, "OPTIONS", StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.StatusCode = 204;
                    Finish(context);
                    return;
                }
                /*仅探测后端环境：GET 直接返回名称，不读文件、不写文件、不产生上传日志*/
                if (string.Equals(method, "GET", StringComparison.OrdinalIgnoreCase))
                {
                    WriteJson(context, 200, "{\"backend\":\"aspx\",\"name\":\"ASP.NET\"}");
                    return;
                }
                if (!string.Equals(method, "POST", StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.AddHeader("Allow", "GET, POST, OPTIONS");
                    WriteError(context, "仅支持 GET / POST / OPTIONS");
                    return;
                }

                List<UploadFile> files = CollectFiles(context.Request);
                if (files.Count == 0)
                {
                    throw new shearphotoexception("没有接收到上传文件，请至少上传 1 张图片");
                }
                WriteJson(context, 200, SavedImage.ToJsonArray(Process(files, context.Request.Form, options)));
            }
            catch (shearphotoexception ex)
            {
                if (!_responded)
                {
                    WriteError(context, ex.Message);
                }
            }
            catch (Exception ex)
            {
                /*业务错误上面已单独处理；这里记日志，响应文案与其它后端一致*/
                Trace.TraceError("[aspx] 服务器处理失败：" + ex);
                if (!_responded)
                {
                    WriteError(context, "服务器处理失败，请查看后端日志");
                }
            }
        }

        private static Options GetOptions(HttpContext context)
        {
            Options options = _cachedOptions;
            if (options != null)
            {
                return options;
            }
            options = Options.Load(context);
            _cachedOptions = options;
            return options;
        }

        private static void ApplyCors(HttpContext context, string cors)
        {
            if (string.IsNullOrEmpty(cors))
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

        /*写完就结束请求：Flush 之后 CompleteRequest，后续生命周期事件不再执行*/
        private void Finish(HttpContext context)
        {
            _responded = true;
            context.Response.Flush();
            context.ApplicationInstance.CompleteRequest();
        }

        private void WriteJson(HttpContext context, int status, string json)
        {
            context.Response.StatusCode = status;
            context.Response.ContentType = JsonContentType;
            context.Response.ContentEncoding = Encoding.UTF8;
            context.Response.Write(json);
            Finish(context);
        }

        private void WriteError(HttpContext context, string message)
        {
            WriteJson(context, 200, "{\"erro\":\"" + JsonString(message) + "\"}");
        }

        private static string JsonString(string value)
        {
            return HttpUtility.JavaScriptStringEncode(value ?? "");
        }

        /* ══ 请求解析 ══════════════════════════════════════════════════════════ */

        /*字段组优先级：upImg → upImg[] → upImg1~N，取第一个真有文件的组（只有空槽的组直接跳过）。
         *一遍扫描同时收集三组，省掉“先选字段名、再扫一遍”的重复遍历。
         *空 filename 的槽位（没选文件）跳过但序号照占；带文件名的 0 字节文件保留，交给校验阶段报错。*/
        private static List<UploadFile> CollectFiles(HttpRequest request)
        {
            int count = request.Files.Count;
            if (count == 0)
            {
                return new List<UploadFile>(0);
            }

            List<UploadFile> direct = null;
            List<UploadFile> array = null;
            SortedDictionary<int, List<HttpPostedFile>> numbered = null;
            int directSlot = 0;
            int arraySlot = 0;
            for (int i = 0; i < count; i++)
            {
                string key = request.Files.GetKey(i);
                HttpPostedFile file = request.Files.Get(i);
                bool hasFile = file != null && !string.IsNullOrEmpty(file.FileName);
                if (string.Equals(key, FieldDirect, StringComparison.Ordinal))
                {
                    if (hasFile)
                    {
                        if (direct == null) direct = new List<UploadFile>(count);
                        direct.Add(new UploadFile(directSlot, file));
                    }
                    directSlot++;
                }
                else if (string.Equals(key, FieldArray, StringComparison.Ordinal))
                {
                    if (hasFile)
                    {
                        if (array == null) array = new List<UploadFile>(count);
                        array.Add(new UploadFile(arraySlot, file));
                    }
                    arraySlot++;
                }
                else if (hasFile)
                {
                    int number;
                    if (TryParseNumberedField(key, out number))
                    {
                        /*同一个字段名可能出现多次：全部保留，不能后一个覆盖前一个（会静默丢图）*/
                        if (numbered == null) numbered = new SortedDictionary<int, List<HttpPostedFile>>();
                        List<HttpPostedFile> slot;
                        if (!numbered.TryGetValue(number, out slot))
                        {
                            slot = new List<HttpPostedFile>(1);
                            numbered[number] = slot;
                        }
                        slot.Add(file);
                    }
                }
            }

            if (direct != null && direct.Count > 0) return direct;
            if (array != null && array.Count > 0) return array;
            if (numbered == null) return new List<UploadFile>(0);

            List<UploadFile> result = new List<UploadFile>(numbered.Count);
            foreach (KeyValuePair<int, List<HttpPostedFile>> pair in numbered)
            {
                for (int i = 0; i < pair.Value.Count; i++)
                {
                    result.Add(new UploadFile(pair.Key, pair.Value[i]));
                }
            }
            return result;
        }

        /*upImg1~N 的字段名解析：纯字符判断，比正则快，也不产生 Match 临时对象*/
        private static bool TryParseNumberedField(string field, out int index)
        {
            index = 0;
            int start = NumberedPrefix.Length;
            if (field == null || field.Length <= start ||
                string.CompareOrdinal(field, 0, NumberedPrefix, 0, start) != 0 ||
                field[start] < '1' || field[start] > '9')
            {
                return false;
            }
            int value = 0;
            for (int i = start; i < field.Length; i++)
            {
                char c = field[i];
                if (c < '0' || c > '9' || value > 1000)
                {
                    return false;
                }
                value = value * 10 + (c - '0');
            }
            index = value - 1;
            return true;
        }

        /* ══ 业务流程 ══════════════════════════════════════════════════════════ */

        /*校验 → 业务前置 → 统一保存 → 业务后置。*/
        private List<SavedImage> Process(List<UploadFile> files, NameValueCollection fields, Options options)
        {
            if (options.MaxCount > 0 && files.Count > options.MaxCount)
            {
                throw new shearphotoexception("最多只能上传 " + options.MaxCount.ToString(CultureInfo.InvariantCulture) +
                    " 张图片，本次上传了 " + files.Count.ToString(CultureInfo.InvariantCulture) + " 张");
            }

            List<CheckedFile> checkedFiles = new List<CheckedFile>(files.Count);
            for (int i = 0; i < files.Count; i++)
            {
                UploadFile file = files[i];
                checkedFiles.Add(Validate(file, options.LimitFor(file.Index), options));
            }

            /*业务前置：返回 false 或抛 shearphotoexception 就整批拒绝，一张都不存*/
            if (!BeforeSave(fields, Describe(checkedFiles)))
            {
                throw new shearphotoexception("业务校验未通过");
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

        /*给业务看的摘要：不含文件内容，可以安全写日志或入库。*/
        private static List<BusinessImage> Describe(List<CheckedFile> checkedFiles)
        {
            List<BusinessImage> result = new List<BusinessImage>(checkedFiles.Count);
            for (int i = 0; i < checkedFiles.Count; i++)
            {
                CheckedFile item = checkedFiles[i];
                result.Add(new BusinessImage(item.Index, item.File.ContentLength, item.Info.Ext, item.Info.Width, item.Info.Height));
            }
            return result;
        }

        /*校验顺序：大小 → 真实格式 → 类型白名单 → 宽高 → 比例，任意一张不合格整批拒绝*/
        private static CheckedFile Validate(UploadFile item, int limit, Options options)
        {
            HttpPostedFile file = item.File;
            if (file.ContentLength <= 0)
            {
                throw FileError(item.Index, "文件大小为 0，请重新选择图片");
            }
            if (options.UploadMaxSizeBytes > 0 && file.ContentLength > options.UploadMaxSizeBytes)
            {
                throw FileError(item.Index, "单张大小不能超过 " +
                    options.UploadMaxSize.ToString(CultureInfo.InvariantCulture) + "MB");
            }

            byte[] data = null;
            ImageInfo info;
            Stream stream = file.InputStream;
            if (stream.CanSeek)
            {
                /*校验阶段只读文件头；读完复位流位置，保存时直接流式写盘，不再整张图读进内存再复制一次*/
                info = ReadImageInfo(stream, file.ContentLength);
                stream.Position = 0;
            }
            else
            {
                data = ReadAllBytes(file);
                info = ImageInfoParser.Read(data);
            }
            if (info == null)
            {
                throw FileError(item.Index, "无法识别，请上传有效的图片文件");
            }
            /*认得出是图片但不支持的类型，单独给“类型不符”，别和“不是图片”混在一起*/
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
                    "），请检查前端 saveImgDimension 是否与后端 upMaxWH 一致");
            }
            if (options.Proportions.Count > 0 && !options.AcceptsProportion(info.Width, info.Height))
            {
                throw FileError(item.Index, "与后端绑定的比例不一致");
            }
            return new CheckedFile(item.Index, file, data, info);
        }

        /*读取文件头识别真实格式与宽高：先读前 64KB，JPEG 帧头靠后时再补读（上限 16MB）*/
        private static ImageInfo ReadImageInfo(Stream stream, int contentLength)
        {
            int first = Math.Min(contentLength, HeaderPeek);
            byte[] data = ReadStreamBytes(stream, first);
            ImageInfo info = ImageInfoParser.Read(data);
            if (info != null || data.Length < HeaderPeek || data.Length < 2 || data[0] != 0xff || data[1] != 0xd8)
            {
                return info;
            }
            int remaining = Math.Min(contentLength - first, HeaderLimit - first);
            if (remaining <= 0)
            {
                return null;
            }
            byte[] rest = ReadStreamBytes(stream, remaining);
            byte[] merged = new byte[first + rest.Length];
            Buffer.BlockCopy(data, 0, merged, 0, first);
            Buffer.BlockCopy(rest, 0, merged, first, rest.Length);
            return ImageInfoParser.Read(merged);
        }

        private static byte[] ReadStreamBytes(Stream stream, int count)
        {
            byte[] buffer = new byte[count];
            int offset = 0;
            while (offset < count)
            {
                int read = stream.Read(buffer, offset, count - offset);
                if (read <= 0)
                {
                    break;
                }
                offset += read;
            }
            if (offset != count)
            {
                throw new shearphotoexception("读取上传文件失败");
            }
            return buffer;
        }

        private static byte[] ReadAllBytes(HttpPostedFile file)
        {
            return ReadStreamBytes(file.InputStream, file.ContentLength);
        }

        /*直接把上传流写到目标文件；先复位到开头，避免校验只读文件头后从中间开始写*/
        private static void WriteUploadedFile(HttpPostedFile file, string target)
        {
            Stream source = file.InputStream;
            if (source.CanSeek)
            {
                source.Position = 0;
            }
            using (FileStream output = new FileStream(target, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                source.CopyTo(output);
            }
        }

        /*先全写完再返回；中途失败把已写的删掉，避免半套结果留在磁盘上*/
        private static List<SavedImage> SaveAll(List<CheckedFile> checkedFiles, Options options)
        {
            EnsureDirectory(options.SaveDirectoryFullPath);
            List<string> written = new List<string>(checkedFiles.Count);
            List<SavedImage> result = new List<SavedImage>(checkedFiles.Count);
            try
            {
                for (int i = 0; i < checkedFiles.Count; i++)
                {
                    CheckedFile item = checkedFiles[i];
                    string name = GenerateFileName(item.Index, item.Info.Ext);
                    string target = Path.Combine(options.SaveDirectoryFullPath, name);
                    written.Add(target);
                    try
                    {
                        if (item.Data != null)
                        {
                            File.WriteAllBytes(target, item.Data);
                        }
                        else
                        {
                            WriteUploadedFile(item.File, target);
                        }
                    }
                    catch (Exception ex)
                    {
                        /*不用 when 异常过滤器：CodeFile 动态编译走的是 C# 5 编译器，过滤器编译不过*/
                        if (ex is IOException || ex is UnauthorizedAccessException)
                        {
                            throw FileError(item.Index, "保存失败，请检查目录权限");
                        }
                        throw;
                    }
                    result.Add(new SavedImage(options.UrlBase + name, name, item.Info.Width, item.Info.Height));
                }
            }
            catch
            {
                for (int i = 0; i < written.Count; i++)
                {
                    try
                    {
                        File.Delete(written[i]);
                    }
                    catch
                    {
                        /*清理失败不覆盖原始错误*/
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
                throw new shearphotoexception("截图目录路径被文件占用，请检查 saveDir 配置");
            }
            try
            {
                if (Directory.Exists(dir))
                {
                    return;
                }
                Directory.CreateDirectory(dir);
                /*只在“刚创建”这一下探一次可写性，之后每张图直接写，不再多付两次系统调用*/
                string probe = Path.Combine(dir, ".shearphoto-write-test-" + Guid.NewGuid().ToString("N"));
                File.WriteAllText(probe, "");
                File.Delete(probe);
            }
            catch
            {
                throw new shearphotoexception("截图目录创建失败或不可写，请检查 saveDir 配置和目录权限");
            }
        }

        /*文件名只靠 GUID + 序号：不引入 Random（同一次 tick 里 new Random 会拿到同一个种子，纯浪费）*/
        private static string GenerateFileName(int index, string ext)
        {
            return "shearphoto_" + Guid.NewGuid().ToString("N").Substring(0, 16) + "_" +
                (index + 1).ToString(CultureInfo.InvariantCulture) + "." + ext;
        }

        private static shearphotoexception FileError(int index, string message)
        {
            return new shearphotoexception("第" + (index + 1).ToString(CultureInfo.InvariantCulture) + "张图片：" + message);
        }

        /* ══ 数据模型 ══════════════════════════════════════════════════════════ */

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
            public CheckedFile(int index, HttpPostedFile file, byte[] data, ImageInfo info)
            {
                Index = index;
                File = file;
                Data = data;
                Info = info;
            }

            public int Index { get; private set; }
            /*上传文件句柄；流可定位时 Data 为 null，保存阶段直接从流写盘*/
            public HttpPostedFile File { get; private set; }
            /*流不可定位时兜底缓存的上传字节*/
            public byte[] Data { get; private set; }
            public ImageInfo Info { get; private set; }
        }

        /*给 BeforeSave 用的图片摘要，不暴露文件内容。*/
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
                StringBuilder builder = new StringBuilder(64 + items.Count * 96);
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

        /* ══ 配置 ══════════════════════════════════════════════════════════════ */

        private sealed class Options
        {
            private static readonly char[] ListSeparators = { ',', ';', ' ', '\t', '\r', '\n', '[', ']' };

            public string SaveDirectoryFullPath { get; private set; }
            public string UrlBase { get; private set; }
            public List<double> Proportions { get; private set; }
            public double? FixedTolerance { get; private set; }
            public HashSet<string> AllowedTypes { get; private set; }

            /*Limits 永远是一个数组：数字写法就是“同一个上限铺满 N 张”，数组写法按位取，校验时不再分支*/
            public int[] Limits { get; private set; }
            public int MaxCount { get; private set; }
            public int UploadMaxSize { get; private set; }
            public long UploadMaxSizeBytes { get; private set; }
            public string Cors { get; private set; }

            public int LimitFor(int index)
            {
                int[] limits = Limits;
                if (limits.Length == 0)
                {
                    return 0;
                }
                return index < limits.Length ? limits[index] : limits[limits.Length - 1];
            }

            public bool AcceptsProportion(int width, int height)
            {
                double tolerance = FixedTolerance.HasValue
                    ? FixedTolerance.Value
                    : Math.Max(width >= 50 || height >= 50 ? 1 : 0.5, height * 0.01);
                for (int i = 0; i < Proportions.Count; i++)
                {
                    if (Math.Abs(width - height * Proportions[i]) <= tolerance + 1e-9)
                    {
                        return true;
                    }
                }
                return false;
            }

            public static Options Load(HttpContext context)
            {
                NameValueCollection app = ConfigurationManager.AppSettings;
                Options options = new Options();

                /*默认参数只写在 web.config 里，代码不兜底：缺哪项直接报错*/
                options.SaveDirectoryFullPath = ResolveSaveDir(Require(app, "shearphoto.saveDir"), context);
                options.UrlBase = Require(app, "shearphoto.saveUrl");
                options.Proportions = ParseProportions(Require(app, "shearphoto.proportional"));
                options.FixedTolerance = ParseNonNegativeDouble(Require(app, "shearphoto.proportionalTolerance"));
                options.AllowedTypes = ParseTypes(Require(app, "shearphoto.imageTypes"));
                options.UploadMaxSize = ToNonNegativeInt(Require(app, "shearphoto.uploadMaxSize"));
                options.UploadMaxSizeBytes = (long)options.UploadMaxSize * 1024 * 1024;
                options.Cors = Require(app, "shearphoto.cors");
                ParseLimits(options, Require(app, "shearphoto.upMaxWH"), app);
                return options;
            }

            /*upMaxWH 两种写法：250 = 统一上限 + upMaxCount 管张数；
             *  250,100,50 = 第 N 项限制第 N 张，数组长度就是最多张数，upMaxCount 不再读*/
            private static void ParseLimits(Options options, string raw, NameValueCollection app)
            {
                if (raw.IndexOf(',') >= 0 || raw.IndexOf('[') >= 0)
                {
                    List<string> items = SplitPositions(raw);
                    options.Limits = new int[items.Count == 0 ? 1 : items.Count];
                    for (int i = 0; i < items.Count; i++)
                    {
                        options.Limits[i] = ToNonNegativeInt(items[i]);
                    }
                    options.MaxCount = options.Limits.Length;
                    return;
                }

                int limit = ToNonNegativeInt(raw);
                options.MaxCount = ToNonNegativeInt(Require(app, "shearphoto.upMaxCount"));
                options.Limits = new int[options.MaxCount > 0 ? options.MaxCount : 1];
                for (int i = 0; i < options.Limits.Length; i++)
                {
                    options.Limits[i] = limit;
                }
            }

            private static List<double> ParseProportions(string raw)
            {
                List<double> result = new List<double>();
                List<string> items = SplitList(raw);
                for (int i = 0; i < items.Count; i++)
                {
                    double? proportion = ParseProportion(items[i]);
                    if (proportion.HasValue && !result.Contains(proportion.Value))
                    {
                        result.Add(proportion.Value);
                    }
                }
                return result;
            }

            /*只认能解析宽高的 4 种格式；jpeg/jpe/jfif 归一成 jpg，其余写法直接忽略*/
            private static HashSet<string> ParseTypes(string raw)
            {
                HashSet<string> result = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                List<string> items = SplitList(raw);
                for (int i = 0; i < items.Count; i++)
                {
                    string name = items[i].TrimStart('.').ToLowerInvariant();
                    if (name == "jpeg" || name == "jpe" || name == "jfif")
                    {
                        name = "jpg";
                    }
                    if (name == "jpg" || name == "png" || name == "gif" || name == "webp")
                    {
                        result.Add(name);
                    }
                }
                return result;
            }

            /*配置项必须存在：默认值只写在 web.config 里，代码不兜底*/
            private static string Require(NameValueCollection app, string key)
            {
                string value = app[key];
                if (value == null)
                {
                    throw new shearphotoexception("请先在 web.config 中配置 " + key);
                }
                return value.Trim();
            }

            /*saveDir 支持相对和绝对路径：相对路径以 .aspx 所在目录为基准，与其它后端以各自后端目录为基准一致*/
            private static string ResolveSaveDir(string raw, HttpContext context)
            {
                if (raw.Length == 0)
                {
                    throw new shearphotoexception("请先配置 saveDir");
                }
                if (Path.IsPathRooted(raw))
                {
                    return raw;
                }
                string pageDir = Path.GetDirectoryName(context.Request.PhysicalPath);
                if (string.IsNullOrEmpty(pageDir))
                {
                    throw new shearphotoexception("无法解析 saveDir 的相对路径，请改成绝对路径");
                }
                return Path.GetFullPath(Path.Combine(pageDir, raw));
            }

            private static List<string> SplitList(string raw)
            {
                return new List<string>(raw.Split(ListSeparators, StringSplitOptions.RemoveEmptyEntries));
            }

            /*数组写法按位对齐：中间空位保留成 0（不限），否则 "250,,80" 被压缩成两项后，第 3 张会错用第 2 个上限*/
            private static List<string> SplitPositions(string raw)
            {
                List<string> items = new List<string>(raw.Trim().Trim('[', ']').Split(ListSeparators));
                while (items.Count > 0 && items[0].Trim().Length == 0)
                {
                    items.RemoveAt(0);
                }
                while (items.Count > 0 && items[items.Count - 1].Trim().Length == 0)
                {
                    items.RemoveAt(items.Count - 1);
                }
                return items;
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

            /*支持 1、0.75、3/4 三种写法；非法值当作没写*/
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

        /* ══ 图片头解析（只读文件头，不解码像素） ═══════════════════════════════ */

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
            private static readonly byte[] PngSignature = { 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a };

            /*认得出是图片、但不在 imageTypes 白名单里 → 报“类型不符”而不是“无法识别”。
             *加一种要拦的格式，往这张表里加一行就行。*/
            private static readonly byte[][] OtherSignatures =
            {
                new byte[] { 0x42, 0x4d },                              /* BMP */
                new byte[] { 0x00, 0x00, 0x01, 0x00 },                  /* ICO */
                new byte[] { 0x49, 0x49, 0x2a, 0x00 },                  /* TIFF 小端 */
                new byte[] { 0x4d, 0x4d, 0x00, 0x2a },                  /* TIFF 大端 */
                new byte[] { 0x38, 0x42, 0x50, 0x53 },                  /* PSD */
                new byte[] { 0x46, 0x57, 0x53 },                        /* SWF 未压缩 */
                new byte[] { 0x43, 0x57, 0x53 },                        /* SWF zlib */
                new byte[] { 0x23, 0x64, 0x65, 0x66, 0x69, 0x6e, 0x65 } /* GIMP XCF "#define" */
            };

            /*HEIF / AVIF 家族：ftyp 盒子的 major brand，加格式同样只加一行*/
            private static readonly string[] IsoBmffBrands = { "avif", "avis", "heic", "heix", "hevc", "hevx", "mif1", "msf1" };

            public static ImageInfo Read(byte[] data)
            {
                if (data == null || data.Length < 2)
                {
                    return null;
                }
                /*JPEG 最常见，放第一个判断，命中只要比 2 个字节*/
                if (data[0] == 0xff && data[1] == 0xd8)
                {
                    int width;
                    int height;
                    return TryJpegSize(data, out width, out height) ? new ImageInfo(width, height, "jpg") : null;
                }
                if (StartsWith(data, PngSignature))
                {
                    return ReadPng(data);
                }
                if (AsciiEquals(data, 0, "GIF87a") || AsciiEquals(data, 0, "GIF89a"))
                {
                    return ReadGif(data);
                }
                if (data.Length >= 16 && AsciiEquals(data, 0, "RIFF") && AsciiEquals(data, 8, "WEBP"))
                {
                    return ReadWebp(data);
                }
                return IsKnownOther(data) ? new ImageInfo(0, 0, "") : null;
            }

            /*PNG：IHDR 固定是第一个块，宽高在大端 offset 16 / 20*/
            private static ImageInfo ReadPng(byte[] data)
            {
                if (data.Length < 24 || !AsciiEquals(data, 12, "IHDR"))
                {
                    return null;
                }
                return new ImageInfo((int)ReadUInt32Big(data, 16), (int)ReadUInt32Big(data, 20), "png");
            }

            /*GIF：逻辑屏幕描述符紧跟 6 字节签名 + 2 字节版本*/
            private static ImageInfo ReadGif(byte[] data)
            {
                if (data.Length < 10)
                {
                    return null;
                }
                return new ImageInfo(ReadUInt16Little(data, 6), ReadUInt16Little(data, 8), "gif");
            }

            /*WebP 三种子格式：有损 VP8、无损 VP8L、扩展 VP8X*/
            private static ImageInfo ReadWebp(byte[] data)
            {
                if (AsciiEquals(data, 12, "VP8 "))
                {
                    if (data.Length < 30 || data[23] != 0x9d || data[24] != 0x01 || data[25] != 0x2a)
                    {
                        return null;
                    }
                    return new ImageInfo(ReadUInt16Little(data, 26) & 0x3fff, ReadUInt16Little(data, 28) & 0x3fff, "webp");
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

            /*按段往后跳，遇到 SOF 取宽高；到 SOS 还没见到 SOF 就放弃*/
            private static bool TryJpegSize(byte[] data, out int width, out int height)
            {
                width = 0;
                height = 0;
                int position = 2;
                int length = data.Length;
                while (position + 4 <= length)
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
                    /*无参数段：SOI、TEM、RST0~RST7*/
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
                        if (position + 9 > length)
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
                       marker == 0xca || marker == 0xcb || marker == 0xcd || marker == 0xce || marker == 0xcf;
            }

            private static bool IsKnownOther(byte[] data)
            {
                for (int i = 0; i < OtherSignatures.Length; i++)
                {
                    if (StartsWith(data, OtherSignatures[i]))
                    {
                        return true;
                    }
                }
                /*JPEG XL 容器：offset 4 是 "jP  "*/
                if (AsciiEquals(data, 4, "jP  "))
                {
                    return true;
                }
                if (data.Length >= 12 && AsciiEquals(data, 4, "ftyp"))
                {
                    for (int i = 0; i < IsoBmffBrands.Length; i++)
                    {
                        if (AsciiEquals(data, 8, IsoBmffBrands[i]))
                        {
                            return true;
                        }
                    }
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

        /* ══════════════════════════════════════════════════════════════
         *   业 务 逻 辑 区（类的底部，只改下面两个方法）
         * ══════════════════════════════════════════════════════════════ */

        /* ══════════════════════════════════════════════════════════════════════
         *                          接 口 说 明
         * ----------------------------------------------------------------------
         * 接收（POST multipart/form-data）
         *   upImg / upImg[] / upImg1~N   图片文件，按顺序对应 upMaxWH 的每一项
         *   Request.Form                 业务参数，字段由 extraParams 或 SendServer(postData) 提交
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
         * │  fields  就是 Request.Form：userid、token 这些表单字段            │
         * │  files   本次每张图的摘要：Index、Size、Ext、Width、Height         │
         * │                                                                  │
         * │  返回 true                       → 继续存                          │
         * │  返回 false                      → 整批拒绝，前端：业务校验未通过  │
         * │  抛 shearphotoexception("文案")  → 整批拒绝，前端看到你的文案      │
         * │                                                                  │
         * │  上面三种拒绝，磁盘上都不会产生文件。                              │
         * └──────────────────────────────────────────────────────────────────┘ */
        public bool BeforeSave(NameValueCollection fields, List<BusinessImage> files)
        {
            // ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

            // 例：没登录就别传
            // if (string.IsNullOrEmpty(fields["userid"]))
            // {
            //     throw new shearphotoexception("请先登录");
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
         *   Request.Form                 业务参数，字段由 extraParams 或 SendServer(postData) 提交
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
         * │  没有返回值；这里抛错只记日志，图片已经存好、前端照常收到结果。      │
         * │  需要“入库失败就撤销上传”，请把检查放到 BeforeSave。              │
         * └──────────────────────────────────────────────────────────────────┘ */
        public void AfterSave(NameValueCollection fields, List<SavedImage> result)
        {
            // ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

            // 例：把地址写进数据库
            // SaveAvatarToDatabase(fields["userid"], result);
        }
    }

    /* 最底下两行入口：new 再 Handle()，下面没有任何代码 */
    public partial class shearphotoupload : System.Web.UI.Page
    {
        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            shearphoto shearphoto = new shearphoto(HttpContext.Current);
            shearphoto.Handle();
        }
    }
}
