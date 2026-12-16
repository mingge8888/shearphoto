use serde::Deserialize;
use serde_json::Value;
use std::collections::HashSet;
use std::env;
use std::fs;
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct UploadRule {
    pub uniform: bool,
    pub limit: usize,
    pub limits: Vec<usize>,
    pub max_count: usize,
}

impl UploadRule {
    pub fn limit_for(&self, index: usize) -> Result<usize, String> {
        if self.uniform {
            return Ok(self.limit);
        }
        self.limits
            .get(index)
            .copied()
            .ok_or_else(|| "没有配置宽高限制".to_string())
    }

    fn new(raw: &str, max_count: usize) -> Self {
        let value = raw.trim();
        if value.contains(',') || value.contains('[') {
            let limits: Vec<usize> = split_list(value)
                .iter()
                .map(|item| to_non_negative_usize(item))
                .collect();
            let effective = if limits.is_empty() { vec![0] } else { limits };
            return UploadRule {
                uniform: false,
                limit: 0,
                max_count: effective.len(),
                limits: effective,
            };
        }
        UploadRule {
            uniform: true,
            limit: to_non_negative_usize(value),
            limits: Vec::new(),
            max_count,
        }
    }
}

#[derive(Clone, Debug)]
pub struct Config {
    pub host: String,
    pub port: u16,
    pub post_max_size: usize,
    pub save_dir_abs: PathBuf,
    pub url_base: String,
    pub upload_max_size: usize,
    pub cors: String,
    pub rule: UploadRule,
    pub proportions: Vec<f64>,
    pub fixed_tolerance: Option<f64>,
    pub allowed: HashSet<String>,
}

#[derive(Debug, Deserialize)]
struct ConfigFile {
    host: Option<Value>,
    port: Option<Value>,
    #[serde(rename = "postMaxSize")]
    post_max_size: Option<Value>,
    #[serde(rename = "saveDir")]
    save_dir: Option<Value>,
    #[serde(rename = "saveUrl")]
    save_url: Option<Value>,
    proportional: Option<Value>,
    #[serde(rename = "proportionalTolerance")]
    proportional_tolerance: Option<Value>,
    #[serde(rename = "imageTypes")]
    image_types: Option<Value>,
    #[serde(rename = "upMaxWH")]
    up_max_wh: Option<Value>,
    #[serde(rename = "upMaxCount")]
    up_max_count: Option<Value>,
    #[serde(rename = "uploadMaxSize")]
    upload_max_size: Option<Value>,
    cors: Option<Value>,
}

pub fn load() -> Result<Config, String> {
    let path = env::var("SHEARPHOTO_CONFIG")
        .ok()
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| "shearphoto.config.json".to_string());

    /*默认参数只写在 shearphoto.config.json 里，代码不兜底：读不到配置直接报错*/
    let text = fs::read_to_string(&path).map_err(|err| format!("读取配置失败：{}", err))?;
    let file: ConfigFile =
        serde_json::from_str(&text).map_err(|err| format!("解析配置失败：{}", err))?;
    let mut config = finish(file)?;

    if let Some(raw) = env::args().nth(1) {
        let port: u16 = raw
            .trim()
            .parse()
            .map_err(|_| format!("端口无效：{}", raw))?;
        if port == 0 {
            return Err(format!("端口无效：{}", raw));
        }
        config.port = port;
    }
    Ok(config)
}

fn finish(file: ConfigFile) -> Result<Config, String> {
    let host = require_text("host", file.host)?;
    if host.is_empty() {
        return Err("请先在 shearphoto.config.json 中配置 host".to_string());
    }

    let port = require_i64("port", file.port)?;
    if !(1..=65535).contains(&port) {
        return Err("port 必须在 1 到 65535 之间".to_string());
    }

    let post_max_size = require_i64("postMaxSize", file.post_max_size)?;
    if post_max_size < 0 {
        return Err("postMaxSize 不能为负数".to_string());
    }
    let upload_max_size = require_i64("uploadMaxSize", file.upload_max_size)?;
    if upload_max_size < 0 {
        return Err("uploadMaxSize 不能为负数".to_string());
    }
    let up_max_count = require_i64("upMaxCount", file.up_max_count)?;
    if up_max_count < 0 {
        return Err("upMaxCount 不能为负数".to_string());
    }

    /*saveDir / saveUrl 原样使用，主程序不做任何拼接*/
    let save_dir = require_text("saveDir", file.save_dir)?;
    if save_dir.is_empty() {
        return Err("请先在 shearphoto.config.json 中配置 saveDir".to_string());
    }
    let save_url = require_text("saveUrl", file.save_url)?;
    if save_url.is_empty() {
        return Err("请先在 shearphoto.config.json 中配置 saveUrl".to_string());
    }

    let up_max_wh = require_text("upMaxWH", file.up_max_wh)?;
    let proportional = require_text("proportional", file.proportional)?;
    let tolerance = require_text("proportionalTolerance", file.proportional_tolerance)?;
    let image_types = require_text("imageTypes", file.image_types)?;
    let cors = require_text("cors", file.cors)?;

    Ok(Config {
        host,
        port: port as u16,
        post_max_size: post_max_size as usize,
        save_dir_abs: PathBuf::from(save_dir),
        url_base: save_url,
        upload_max_size: upload_max_size as usize,
        cors,
        rule: UploadRule::new(&up_max_wh, up_max_count as usize),
        proportions: parse_proportions(&proportional),
        fixed_tolerance: fixed_tolerance(&tolerance),
        allowed: allowed_types(&image_types),
    })
}

/*配置项必须存在：默认值只写在 shearphoto.config.json 里，代码不兜底*/
fn require_text(key: &str, value: Option<Value>) -> Result<String, String> {
    match value {
        Some(Value::String(text)) => Ok(text.trim().to_string()),
        Some(Value::Number(number)) => Ok(number.to_string()),
        Some(Value::Bool(flag)) => Ok(flag.to_string()),
        _ => Err(format!("请先在 shearphoto.config.json 中配置 {}", key)),
    }
}

fn require_i64(key: &str, value: Option<Value>) -> Result<i64, String> {
    match value {
        Some(Value::Number(number)) => number
            .as_i64()
            .or_else(|| number.as_f64().map(|item| item as i64))
            .ok_or_else(|| format!("配置项 {} 不是整数", key)),
        Some(Value::String(text)) => text
            .trim()
            .parse::<i64>()
            .map_err(|_| format!("配置项 {} 不是整数：{}", key, text)),
        _ => Err(format!("请先在 shearphoto.config.json 中配置 {}", key)),
    }
}

fn split_list(raw: &str) -> Vec<String> {
    raw.replace(['[', ']'], " ")
        .split(|item: char| item == ',' || item == ';' || item.is_whitespace())
        .filter(|item| !item.is_empty())
        .map(|item| item.to_string())
        .collect()
}

fn to_non_negative_usize(raw: &str) -> usize {
    raw.trim().parse::<usize>().unwrap_or(0)
}

fn parse_proportions(raw: &str) -> Vec<f64> {
    let mut result: Vec<f64> = Vec::new();
    for item in split_list(raw) {
        if let Some(value) = parse_proportion(&item) {
            if !result.contains(&value) {
                result.push(value);
            }
        }
    }
    result
}

fn parse_proportion(raw: &str) -> Option<f64> {
    let value = raw.trim();
    if value.is_empty() {
        return None;
    }
    let number = if let Some((left, right)) = value.split_once('/') {
        let left: f64 = left.trim().parse().ok()?;
        let right: f64 = right.trim().parse().ok()?;
        if left <= 0.0 || right <= 0.0 {
            return None;
        }
        left / right
    } else {
        value.parse::<f64>().ok()?
    };
    if number.is_finite() && number > 0.0 {
        Some(number)
    } else {
        None
    }
}

fn fixed_tolerance(raw: &str) -> Option<f64> {
    let value = raw.trim();
    if value.eq_ignore_ascii_case("auto") || value.is_empty() {
        return None;
    }
    match value.parse::<f64>() {
        Ok(number) if number.is_finite() && number >= 0.0 => Some(number),
        _ => None,
    }
}

fn allowed_types(raw: &str) -> HashSet<String> {
    let mut allowed = HashSet::new();
    for item in split_list(raw) {
        let mut name = item.trim().trim_start_matches('.').to_ascii_lowercase();
        if name == "jpeg" || name == "jpe" || name == "jfif" {
            name = "jpg".to_string();
        }
        if name == "jpg" || name == "png" || name == "gif" || name == "webp" {
            allowed.insert(name);
        }
    }
    allowed
}
