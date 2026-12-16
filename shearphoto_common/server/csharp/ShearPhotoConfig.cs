using System.Globalization;
using Microsoft.Extensions.Configuration;

namespace ShearPhoto.Api;

/*Go/Java 之外的新后端配置入口：用户只改 appsettings.json。*/
public sealed class ShearPhotoConfig
{
    private ShearPhotoConfig()
    {
    }

    public string Host { get; private set; } = "";
    public int Port { get; private set; }
    public int PostMaxSize { get; private set; }
    public string SaveDirectoryFullPath { get; private set; } = "";
    public string UrlBase { get; private set; } = "";
    public IReadOnlyList<double> Proportions { get; private set; } = Array.Empty<double>();
    public double? FixedTolerance { get; private set; }
    public HashSet<string> AllowedTypes { get; private set; } = new(StringComparer.OrdinalIgnoreCase);
    public IReadOnlyList<int>? PerFileLimits { get; private set; }
    public int UniformLimit { get; private set; }
    public int MaxCount { get; private set; }
    public int UploadMaxSize { get; private set; }
    public string Cors { get; private set; } = "";

    public static ShearPhotoConfig Load(int? portOverride = null)
    {
        var projectDir = FindProjectDirectory();
        IConfigurationRoot configuration;
        var custom = Environment.GetEnvironmentVariable("SHEARPHOTO_CONFIG");

        if (!string.IsNullOrWhiteSpace(custom))
        {
            var full = Path.GetFullPath(custom);
            if (!File.Exists(full))
            {
                throw new ShearPhotoException($"配置文件不存在：{full}");
            }
            projectDir = Path.GetDirectoryName(full) ?? Directory.GetCurrentDirectory();
            configuration = new ConfigurationBuilder()
                .SetBasePath(projectDir)
                .AddJsonFile(Path.GetFileName(full), optional: false, reloadOnChange: false)
                .Build();
        }
        else
        {
            configuration = new ConfigurationBuilder()
                .SetBasePath(projectDir)
                .AddJsonFile("appsettings.json", optional: false, reloadOnChange: false)
                .Build();
        }

        var shear = configuration.GetSection("shearphoto");
        var config = new ShearPhotoConfig();

        /*默认参数只写在 appsettings.json 里，代码不兜底：缺哪项直接报错*/
        config.Host = RequireText(configuration, "host");
        config.Port = RequireInt(configuration, "port");
        if (portOverride.HasValue)
        {
            config.Port = portOverride.Value;
        }
        if (config.Port < 1 || config.Port > 65535)
        {
            throw new ShearPhotoException("port 必须在 1 到 65535 之间");
        }

        config.PostMaxSize = RequireInt(configuration, "postMaxSize");
        if (config.PostMaxSize < 0)
        {
            throw new ShearPhotoException("postMaxSize 不能为负数");
        }

        config.SaveDirectoryFullPath = ResolveSaveDir(RequireText(shear, "saveDir"));
        config.UrlBase = NormalizeSaveUrl(RequireText(shear, "saveUrl"));
        config.FixedTolerance = ParseNonNegativeDouble(RequireText(shear, "proportionalTolerance"));

        var proportions = new List<double>();
        foreach (var item in ReadList(shear, "proportional"))
        {
            var value = ParseProportion(item);
            if (value.HasValue && !proportions.Contains(value.Value))
            {
                proportions.Add(value.Value);
            }
        }
        config.Proportions = proportions;

        foreach (var item in ReadList(shear, "imageTypes"))
        {
            var name = item.Trim().TrimStart('.').ToLowerInvariant();
            if (name is "jpeg" or "jpe" or "jfif")
            {
                name = "jpg";
            }
            if (name is "jpg" or "png" or "gif" or "webp")
            {
                config.AllowedTypes.Add(name);
            }
        }

        var upSection = shear.GetSection("upMaxWH");
        var upChildren = upSection.GetChildren().ToArray();
        var upRaw = RequireText(shear, "upMaxWH");
        var upIsArray = upChildren.Length > 0 || upRaw.Contains(',') || upRaw.Contains('[');
        var upValues = upChildren.Length > 0
            ? upChildren.Select(child => child.Value ?? "").ToList()
            : SplitList(upRaw);

        if (upIsArray)
        {
            if (upValues.Count == 0)
            {
                upValues.Add("0");
            }
            config.PerFileLimits = upValues.Select(ToNonNegativeInt).ToList();
            config.MaxCount = config.PerFileLimits.Count;
            config.UniformLimit = 0;
        }
        else
        {
            config.UniformLimit = ToNonNegativeInt(upRaw);
            config.PerFileLimits = null;
            config.MaxCount = RequireInt(shear, "upMaxCount");
        }

        config.UploadMaxSize = RequireInt(shear, "uploadMaxSize");
        if (config.UploadMaxSize < 0)
        {
            throw new ShearPhotoException("uploadMaxSize 不能为负数");
        }
        config.Cors = RequireText(shear, "cors");
        return config;
    }

    private static string FindProjectDirectory()
    {
        string[] starts = { Directory.GetCurrentDirectory(), AppContext.BaseDirectory };
        foreach (var start in starts)
        {
            var dir = new DirectoryInfo(start);
            while (dir != null)
            {
                if (File.Exists(Path.Combine(dir.FullName, "appsettings.json")))
                {
                    return dir.FullName;
                }
                dir = dir.Parent;
            }
        }
        return Directory.GetCurrentDirectory();
    }

    /*配置项必须存在：默认值只写在 appsettings.json 里，代码不兜底*/
    private static string RequireText(IConfiguration configuration, string key)
    {
        var value = configuration[key];
        if (value == null)
        {
            throw new ShearPhotoException($"请先在 appsettings.json 中配置 {key}");
        }
        return value.Trim();
    }

    private static int RequireInt(IConfiguration configuration, string key)
    {
        var value = RequireText(configuration, key);
        if (!int.TryParse(value, NumberStyles.Integer, CultureInfo.InvariantCulture, out var number))
        {
            throw new ShearPhotoException($"配置项 {key} 不是整数：{value}");
        }
        return number;
    }

    private static List<string> ReadList(IConfigurationSection section, string key)
    {
        var child = section.GetSection(key);
        if (!child.Exists())
        {
            throw new ShearPhotoException($"请先在 appsettings.json 中配置 {key}");
        }
        var children = child.GetChildren().ToArray();
        if (children.Length > 0)
        {
            return children
                .Select(item => item.Value ?? "")
                .Where(value => !string.IsNullOrWhiteSpace(value))
                .Select(value => value.Trim())
                .ToList();
        }
        return SplitList(child.Value ?? "");
    }

    private static List<string> SplitList(string raw)
    {
        return raw
            .Replace("[", " ", StringComparison.Ordinal)
            .Replace("]", " ", StringComparison.Ordinal)
            .Split(new[] { ',', ';', ' ', '\t', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries)
            .Select(item => item.Trim())
            .Where(item => item.Length > 0)
            .ToList();
    }

    private static int ToNonNegativeInt(string raw)
    {
        if (!int.TryParse(raw.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var value) || value < 0)
        {
            return 0;
        }
        return value;
    }

    private static double? ParseProportion(string raw)
    {
        var text = raw.Trim();
        if (text.Length == 0)
        {
            return null;
        }
        double value;
        var slash = text.IndexOf('/');
        if (slash > 0)
        {
            if (!double.TryParse(text[..slash].Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var left) ||
                !double.TryParse(text[(slash + 1)..].Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var right) ||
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
        if (!double.IsFinite(value) || value <= 0)
        {
            return null;
        }
        return value;
    }

    private static double? ParseNonNegativeDouble(string raw)
    {
        if (!double.TryParse(raw.Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) ||
            !double.IsFinite(value) || value < 0)
        {
            return null;
        }
        return value;
    }

    /*saveDir 原样使用，主程序不做任何拼接；相对路径按进程工作目录解析*/
    private static string ResolveSaveDir(string raw)
    {
        if (raw.Length == 0)
        {
            throw new ShearPhotoException("请先配置 saveDir");
        }
        return raw;
    }

    /*saveUrl 原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址*/
    private static string NormalizeSaveUrl(string raw)
    {
        if (raw.Length == 0)
        {
            throw new ShearPhotoException("请先配置 saveUrl");
        }
        return raw;
    }
}
