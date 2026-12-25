/*!
 * ========================================================================
 *  shearphoto 3.0 正式版 - Rust 截图接口（单文件版）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（Rust Axum 演示接口）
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
 *  ║  业务逻辑写在 impl shearphoto 最底部的两个方法：                   ║
 *  ║      beforeSave(&fields, &files)   存图之前，可以整批拒绝          ║
 *  ║      afterSave(&fields, &result)   存好之后，入库、记账、发通知    ║
 *  ║  一路滚到「业 务 逻 辑 区」，就是你要改的地方。                     ║
 *  ╚══════════════════════════════════════════════════════════════════╝
 *
 *  这个文件从上到下就三块：
 *      1. 几个数据结构（上传项、校验结果、返回结构，不用管）
 *      2. struct shearphoto + impl —— 校验、存图、HTTP 的机器 + 你的业务方法
 *      3. 最底下两行入口 —— new 再 handle()，下面没有任何代码
 *
 *  配置仍在 shearphoto.config.rs / shearphoto.config.json，只放参数，不放业务。
 *  只依赖 axum / tokio / serde，不需要额外安装。
 */

#[path = "shearphoto.config.rs"]
mod config;

use axum::body::to_bytes;
use axum::extract::{Request, State};
use axum::http::header::{
    ACCESS_CONTROL_ALLOW_HEADERS, ACCESS_CONTROL_ALLOW_METHODS, ACCESS_CONTROL_ALLOW_ORIGIN,
    ACCESS_CONTROL_MAX_AGE, ALLOW, CONTENT_TYPE, VARY,
};
use axum::http::{HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::{Json, Router};
use config::Config;
use serde::Serialize;
use std::collections::{BTreeMap, HashMap};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};
use tokio::net::TcpListener;

const API_PATH: &str = "/api/shearphoto";

static COUNTER: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Serialize)]
struct ErrorBody {
    erro: String,
}

/** 环境探测响应：GET /api/shearphoto 直接返回后端名称 */
#[derive(Debug, Serialize)]
struct EnvBody {
    backend: &'static str,
    name: &'static str,
}

/** 已保存的文件，也是接口返回的一项 */
#[derive(Debug, Serialize)]
pub struct SavedImage {
    #[serde(rename = "ImgUrl")]
    pub img_url: String,
    #[serde(rename = "ImgName")]
    pub img_name: String,
    #[serde(rename = "ImgWidth")]
    pub img_width: usize,
    #[serde(rename = "ImgHeight")]
    pub img_height: usize,
}

/** 交给业务层看的文件摘要：不含图片字节，可以直接打日志或入库 */
#[derive(Debug, Clone)]
pub struct BusinessImage {
    pub index: usize,
    pub size: usize,
    pub ext: String,
    pub width: usize,
    pub height: usize,
}

struct UploadedFile {
    index: usize,
    data: Vec<u8>,
}

struct CheckedFile {
    index: usize,
    info: ImageInfo,
    data: Vec<u8>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct ImageInfo {
    width: usize,
    height: usize,
    ext: &'static str,
}

struct ParsedForm {
    files: Vec<UploadedFile>,
    fields: HashMap<String, String>,
}

#[allow(non_camel_case_types)]
pub struct shearphoto {
    config: Config,
}

impl shearphoto {
    /** 入口 ①：读配置；读不到就打印原因并退出，和旧版启动行为一致 */
    pub fn new() -> Self {
        let config = match config::load() {
            Ok(value) => value,
            Err(message) => {
                eprintln!("[rust] 配置加载失败：{}", message);
                std::process::exit(1);
            }
        };
        Self { config }
    }

    /** 入口 ②：建 HTTP 服务并开始监听 */
    pub async fn handle(self) {
        let address = format!("{}:{}", self.config.host, self.config.port);
        let listener = match TcpListener::bind(&address).await {
            Ok(value) => value,
            Err(err) => {
                eprintln!("[rust] 端口绑定失败：{}", err);
                std::process::exit(1);
            }
        };
        println!("[rust] 接口服务已启动：http://{}{}", address, API_PATH);
        println!(
            "[rust] 业务逻辑写在这里：shearphoto_common/server/rust/src/shearphoto.rs 类底部的 beforeSave / afterSave"
        );

        let app = Router::new()
            /*真路由交给 axum：方法 + 路径一起匹配，方法不符走下面的兜底*/
            .route(API_PATH, get(Self::probe).post(Self::upload).options(Self::preflight))
            .method_not_allowed_fallback(Self::method_not_allowed)
            .with_state(Arc::new(self));
        if let Err(err) = axum::serve(listener, app).await {
            eprintln!("[rust] 服务退出：{}", err);
            std::process::exit(1);
        }
    }

    /* ── 以下都是机器，新手不用改 ─────────────────────────────────────── */

    /** 路由处理：CORS 预检，只回 204 + 跨域头 */
    async fn preflight(State(service): State<Arc<shearphoto>>) -> Response {
        Self::apply_cors(
            StatusCode::NO_CONTENT.into_response(),
            &service.config.cors,
        )
    }

    /** 路由处理：环境探测，直接回名称，不读请求体、不写文件、不产生上传日志 */
    async fn probe(State(service): State<Arc<shearphoto>>) -> Response {
        let mut response = Self::json_response(
            StatusCode::OK,
            EnvBody {
                backend: "rust",
                name: "Rust",
            },
        );
        response.headers_mut().insert(
            CONTENT_TYPE,
            HeaderValue::from_static("application/json; charset=utf-8"),
        );
        Self::apply_cors(response, &service.config.cors)
    }

    /** 方法兜底：未登记的方法（PUT / DELETE 等）统一回 JSON 405，与其它后端一致 */
    async fn method_not_allowed(State(service): State<Arc<shearphoto>>) -> Response {
        let mut response = Self::json_response(
            StatusCode::METHOD_NOT_ALLOWED,
            ErrorBody {
                erro: "仅支持 GET / POST / OPTIONS".to_string(),
            },
        );
        response
            .headers_mut()
            .insert(ALLOW, HeaderValue::from_static("GET, POST, OPTIONS"));
        Self::apply_cors(response, &service.config.cors)
    }

    /** 路由处理：上传接口，读请求体 -> 校验 -> 业务前置 -> 落盘 -> 业务后置 */
    async fn upload(State(service): State<Arc<shearphoto>>, request: Request) -> Response {
        let (parts, body) = request.into_parts();

        let limit = if service.config.post_max_size > 0 {
            service.config.post_max_size.saturating_mul(1024 * 1024)
        } else {
            usize::MAX
        };
        let bytes = match to_bytes(body, limit).await {
            Ok(value) => value,
            Err(_) => {
                return Self::apply_cors(
                    Self::error_response("上传数据超过服务器限制，请调整 postMaxSize 配置"),
                    &service.config.cors,
                );
            }
        };

        let content_type = parts
            .headers
            .get(CONTENT_TYPE)
            .and_then(|value| value.to_str().ok())
            .unwrap_or("");
        if !content_type.to_ascii_lowercase().starts_with("multipart/form-data") {
            return Self::apply_cors(
                Self::error_response("没有接收到上传文件，请至少上传 1 张图片"),
                &service.config.cors,
            );
        }
        let boundary = match Self::boundary_from_content_type(content_type) {
            Some(value) => value,
            None => {
                return Self::apply_cors(
                    Self::error_response("没有接收到上传文件，请至少上传 1 张图片"),
                    &service.config.cors,
                );
            }
        };

        let parsed = Self::parse_multipart(&bytes, &boundary);
        match service.process(parsed.files, parsed.fields) {
            Ok(payload) => {
                Self::apply_cors(Self::json_response(StatusCode::OK, payload), &service.config.cors)
            }
            Err(message) => Self::apply_cors(Self::error_response(message), &service.config.cors),
        }
    }

    /** 校验 -> 业务前置 -> 落盘 -> 业务后置 */
    fn process(
        &self,
        files: Vec<UploadedFile>,
        fields: HashMap<String, String>,
    ) -> Result<Vec<SavedImage>, String> {
        let checked = self.validate(files)?;

        // 业务前置：返回 Ok(false) 或 Err("文案") 就整批拒绝，磁盘上不会留下文件
        if !self.beforeSave(&fields, &Self::describe(&checked))? {
            return Err("业务校验未通过".to_string());
        }

        let result = self.save_all(checked)?;

        // 业务后置：这里出错只记日志，图片已经存好、响应照常返回
        if let Err(message) = self.afterSave(&fields, &result) {
            eprintln!("[rust] afterSave 失败，图片已保存：{}", message);
        }
        Ok(result)
    }

    /** 给业务层看的文件摘要：不含图片字节，可以直接打日志或入库 */
    fn describe(checked: &[CheckedFile]) -> Vec<BusinessImage> {
        checked
            .iter()
            .map(|item| BusinessImage {
                index: item.index,
                size: item.data.len(),
                ext: item.info.ext.to_string(),
                width: item.info.width,
                height: item.info.height,
            })
            .collect()
    }

    /** 第一轮只校验，不写文件；任意一张不合格都整批拒绝 */
    fn validate(&self, files: Vec<UploadedFile>) -> Result<Vec<CheckedFile>, String> {
        if files.is_empty() {
            return Err("没有接收到上传文件，请至少上传 1 张图片".to_string());
        }
        if self.config.rule.max_count > 0 && files.len() > self.config.rule.max_count {
            return Err(format!(
                "最多只能上传 {} 张图片，本次上传了 {} 张",
                self.config.rule.max_count,
                files.len()
            ));
        }

        let mut checked: Vec<CheckedFile> = Vec::with_capacity(files.len());
        for file in files {
            let limit = self
                .config
                .rule
                .limit_for(file.index)
                .map_err(|message| format!("第{}张图片：{}", file.index + 1, message))?;
            let info = self.validate_file(&file, limit)?;
            checked.push(CheckedFile {
                index: file.index,
                info,
                data: file.data,
            });
        }
        Ok(checked)
    }

    /** 校验单张图片：大小 -> 真实格式 -> 允许类型 -> 宽高 -> 比例 */
    fn validate_file(&self, file: &UploadedFile, limit: usize) -> Result<ImageInfo, String> {
        let at = |message: String| format!("第{}张图片：{}", file.index + 1, message);
        if file.data.is_empty() {
            return Err(at("文件大小为 0，请重新选择图片".to_string()));
        }
        if self.config.upload_max_size > 0
            && file.data.len() > self.config.upload_max_size.saturating_mul(1024 * 1024)
        {
            return Err(at(format!(
                "单张大小不能超过 {}MB",
                self.config.upload_max_size
            )));
        }

        let readable = &file.data[..file.data.len().min(16 * 1024 * 1024)];
        let info = Self::parse_image_info(readable)
            .map_err(|_| at("无法识别，请上传有效的图片文件".to_string()))?;
        if !self.config.allowed.contains(info.ext) {
            return Err(at("图片类型与后端设置不符".to_string()));
        }
        if info.width < 1 || info.height < 1 {
            return Err(at("无法识别，请上传有效的图片文件".to_string()));
        }
        if limit > 0 && (info.width > limit || info.height > limit) {
            return Err(at(format!(
                "宽和高不能超过 {}px（当前 {}x{}），请检查前端 saveImgDimension 是否与后端 upMaxWH 一致",
                limit, info.width, info.height
            )));
        }
        if !self.config.proportions.is_empty() {
            let tolerance = self.config.fixed_tolerance.unwrap_or_else(|| {
                let mut value = 0.5f64.max(info.height as f64 * 0.01);
                if info.width >= 50 || info.height >= 50 {
                    value = value.max(1.0);
                }
                value
            });
            let matched = self.config.proportions.iter().any(|proportion| {
                ((info.width as f64) - (info.height as f64) * proportion).abs() <= tolerance + 1e-9
            });
            if !matched {
                return Err(at("与后端绑定的比例不一致".to_string()));
            }
        }
        Ok(info)
    }

    /** 全部校验通过后再落盘；任意一张写失败会清掉本批已写文件 */
    fn save_all(&self, checked: Vec<CheckedFile>) -> Result<Vec<SavedImage>, String> {
        Self::prepare_dir(&self.config.save_dir_abs)?;
        let mut result = Vec::with_capacity(checked.len());
        let mut written: Vec<PathBuf> = Vec::with_capacity(checked.len());

        for item in checked {
            let name = Self::generate_filename(item.index, item.info.ext);
            let target = self.config.save_dir_abs.join(&name);
            if fs::write(&target, &item.data).is_err() {
                Self::cleanup(&written);
                return Err(format!(
                    "第{}张图片：保存失败，请检查目录权限",
                    item.index + 1
                ));
            }
            written.push(target);
            result.push(SavedImage {
                img_url: format!("{}{}", self.config.url_base, name),
                img_name: name,
                img_width: item.info.width,
                img_height: item.info.height,
            });
        }
        Ok(result)
    }

    fn prepare_dir(dir: &Path) -> Result<(), String> {
        if dir.exists() {
            if !dir.is_dir() {
                return Err("截图目录路径被文件占用，请检查 saveDir 配置".to_string());
            }
        } else if fs::create_dir_all(dir).is_err() {
            return Err("截图目录创建失败，请检查 saveDir 配置和目录权限".to_string());
        }

        let probe = dir.join(format!(".shearphoto-write-test-{}", Self::next_counter()));
        match fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&probe)
        {
            Ok(file) => {
                drop(file);
                let _ = fs::remove_file(&probe);
                Ok(())
            }
            Err(_) => Err("截图目录不可写，请检查 saveDir 配置和目录权限".to_string()),
        }
    }

    fn generate_filename(index: usize, ext: &str) -> String {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_nanos();
        let random = 100 + Self::next_counter() % 900;
        format!("shearphoto_{:x}_{}_{}.{}", nanos, random, index + 1, ext)
    }

    fn cleanup(paths: &[PathBuf]) {
        for path in paths {
            let _ = fs::remove_file(path);
        }
    }

    fn next_counter() -> u64 {
        COUNTER.fetch_add(1, Ordering::Relaxed)
    }

    fn json_response<T: Serialize>(status: StatusCode, payload: T) -> Response {
        (status, Json(payload)).into_response()
    }

    fn error_response(message: impl Into<String>) -> Response {
        Self::json_response(
            StatusCode::OK,
            ErrorBody {
                erro: message.into(),
            },
        )
    }

    fn apply_cors(mut response: Response, cors: &str) -> Response {
        let value = cors.trim();
        if value.is_empty() {
            return response;
        }
        let headers = response.headers_mut();
        if let Ok(header) = HeaderValue::from_str(value) {
            headers.insert(ACCESS_CONTROL_ALLOW_ORIGIN, header);
        }
        headers.insert(
            ACCESS_CONTROL_ALLOW_METHODS,
            HeaderValue::from_static("POST, OPTIONS"),
        );
        headers.insert(
            ACCESS_CONTROL_ALLOW_HEADERS,
            HeaderValue::from_static("Content-Type"),
        );
        headers.insert(ACCESS_CONTROL_MAX_AGE, HeaderValue::from_static("86400"));
        if value != "*" {
            headers.insert(VARY, HeaderValue::from_static("Origin"));
        }
        response
    }

    /* ── multipart 解析：把请求体切成"文件段"和"普通字段" ─────────────── */

    fn boundary_from_content_type(content_type: &str) -> Option<String> {
        let lower = content_type.to_ascii_lowercase();
        let marker = "boundary=";
        let position = lower.find(marker)? + marker.len();
        let rest = &content_type[position..];
        let end = rest.find(';').unwrap_or(rest.len());
        let value = rest[..end].trim().trim_matches('"').trim();
        if value.is_empty() {
            None
        } else {
            Some(value.to_string())
        }
    }

    /*字段优先级与 Java / Go 一致：upImg 优先；没有才看 upImg[]；两者都没有才看 upImg1~N。*/
    fn parse_multipart(body: &[u8], boundary: &str) -> ParsedForm {
        let delimiter = format!("--{}", boundary).into_bytes();
        let mut direct: Vec<UploadedFile> = Vec::new();
        let mut numbered: BTreeMap<usize, UploadedFile> = BTreeMap::new();
        let mut fields: HashMap<String, String> = HashMap::new();
        let mut search = 0usize;

        while search < body.len() {
            let relative = match Self::find_subslice(&body[search..], &delimiter) {
                Some(value) => value,
                None => break,
            };
            let start = search + relative + delimiter.len();
            if body.get(start..start.saturating_add(2)) == Some(b"--".as_slice()) {
                break;
            }
            let mut part_start = start;
            if body.get(part_start..part_start.saturating_add(2)) == Some(b"\r\n".as_slice()) {
                part_start += 2;
            }
            let end = match Self::find_subslice(&body[part_start..], &delimiter) {
                Some(value) => part_start + value,
                None => break,
            };
            let mut part = &body[part_start..end];
            if part.ends_with(b"\r\n") {
                part = &part[..part.len() - 2];
            }
            if let Some((name, filename, data)) = Self::parse_part(part) {
                if filename.is_some() {
                    if name == "upImg" || name == "upImg[]" {
                        direct.push(UploadedFile {
                            index: direct.len(),
                            data,
                        });
                    } else if let Some(index) = Self::numbered_index(&name) {
                        numbered.insert(index, UploadedFile { index, data });
                    }
                } else {
                    // 普通表单字段留给业务使用；同名取最后一个，与 PHP 的 $_POST 一致
                    fields.insert(name, String::from_utf8_lossy(&data).to_string());
                }
            }
            search = end;
        }

        let files = if !direct.is_empty() {
            direct
        } else {
            numbered.into_values().collect()
        };
        ParsedForm { files, fields }
    }

    fn parse_part(part: &[u8]) -> Option<(String, Option<String>, Vec<u8>)> {
        let split = Self::find_subslice(part, b"\r\n\r\n")?;
        let headers = String::from_utf8_lossy(&part[..split]);
        let name = Self::disposition_param(&headers, "name")?;
        let filename = Self::disposition_param(&headers, "filename");
        Some((name, filename, part[split + 4..].to_vec()))
    }

    fn disposition_param(headers: &str, key: &str) -> Option<String> {
        for line in headers.lines() {
            if !line.to_ascii_lowercase().starts_with("content-disposition:") {
                continue;
            }
            for piece in line.split(';').skip(1) {
                let piece = piece.trim();
                if let Some((name, value)) = piece.split_once('=') {
                    if name.trim().eq_ignore_ascii_case(key) {
                        return Some(Self::unquote(value.trim()));
                    }
                }
            }
        }
        None
    }

    fn unquote(value: &str) -> String {
        let trimmed = value.trim();
        let inner = if trimmed.len() >= 2 && trimmed.starts_with('"') && trimmed.ends_with('"') {
            &trimmed[1..trimmed.len() - 1]
        } else {
            trimmed
        };
        inner.replace("\\\"", "\"").replace("\\\\", "\\")
    }

    fn numbered_index(name: &str) -> Option<usize> {
        let rest = name.strip_prefix("upImg")?;
        if rest.is_empty() || !rest.bytes().all(|item| item.is_ascii_digit()) {
            return None;
        }
        if rest.starts_with('0') {
            return None;
        }
        rest.parse::<usize>().ok().map(|value| value - 1)
    }

    fn find_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
        if needle.is_empty() {
            return Some(0);
        }
        haystack
            .windows(needle.len())
            .position(|item| item == needle)
    }

    /* ── 图片头识别：只认文件内容，不看扩展名和上传时声明的 MIME ───────── */

    fn parse_image_info(data: &[u8]) -> Result<ImageInfo, ()> {
        if Self::starts_with(data, &[0x89, b'P', b'N', b'G', b'\r', b'\n', 0x1a, b'\n']) {
            if !Self::equal_at(data, 12, b"IHDR") {
                return Err(());
            }
            let width = Self::be_uint(data, 16, 4).ok_or(())?;
            let height = Self::be_uint(data, 20, 4).ok_or(())?;
            return Ok(ImageInfo {
                width,
                height,
                ext: "png",
            });
        }

        if Self::starts_with(data, b"GIF87a") || Self::starts_with(data, b"GIF89a") {
            let width = Self::le_uint(data, 6, 2).ok_or(())?;
            let height = Self::le_uint(data, 8, 2).ok_or(())?;
            return Ok(ImageInfo {
                width,
                height,
                ext: "gif",
            });
        }

        if data.len() >= 2 && data[0] == 0xff && data[1] == 0xd8 {
            let (width, height) = Self::jpeg_size(data).ok_or(())?;
            return Ok(ImageInfo {
                width,
                height,
                ext: "jpg",
            });
        }

        if Self::starts_with(data, b"RIFF") && Self::equal_at(data, 8, b"WEBP") {
            return Self::webp_size(data);
        }

        /*能认出是图片但类型不在允许列表时，返回空 ext，让校验阶段报“类型不符”。*/
        if Self::is_other_image_signature(data) {
            return Ok(ImageInfo {
                width: 0,
                height: 0,
                ext: "",
            });
        }
        Err(())
    }

    fn jpeg_size(data: &[u8]) -> Option<(usize, usize)> {
        let mut position = 2usize;
        while position + 4 <= data.len() {
            if data[position] != 0xff {
                position += 1;
                continue;
            }
            let marker = data[position + 1];
            if marker == 0xff {
                position += 1;
                continue;
            }
            if marker == 0xd8 || marker == 0x01 || (0xd0..=0xd7).contains(&marker) {
                position += 2;
                continue;
            }
            if marker == 0xda {
                return None;
            }
            let segment = Self::be_uint(data, position + 2, 2)?;
            if segment < 2 {
                return None;
            }
            if Self::is_jpeg_sof(marker) {
                let height = Self::be_uint(data, position + 5, 2)?;
                let width = Self::be_uint(data, position + 7, 2)?;
                return Some((width, height));
            }
            position = position.checked_add(2 + segment)?;
        }
        None
    }

    fn is_jpeg_sof(marker: u8) -> bool {
        matches!(
            marker,
            0xc0 | 0xc1 | 0xc2 | 0xc3 | 0xc5 | 0xc6 | 0xc7 | 0xc9 | 0xca | 0xcb | 0xcd | 0xce | 0xcf
        )
    }

    fn webp_size(data: &[u8]) -> Result<ImageInfo, ()> {
        if data.len() < 16 {
            return Err(());
        }
        match &data[12..16] {
            b"VP8 " => {
                if !Self::equal_at(data, 23, &[0x9d, 0x01, 0x2a]) {
                    return Err(());
                }
                let width = Self::le_uint(data, 26, 2).ok_or(())? & 0x3fff;
                let height = Self::le_uint(data, 28, 2).ok_or(())? & 0x3fff;
                Ok(ImageInfo {
                    width,
                    height,
                    ext: "webp",
                })
            }
            b"VP8L" => {
                if data.get(20) != Some(&0x2f) {
                    return Err(());
                }
                let bits = Self::le_uint(data, 21, 4).ok_or(())?;
                Ok(ImageInfo {
                    width: (bits & 0x3fff) + 1,
                    height: ((bits >> 14) & 0x3fff) + 1,
                    ext: "webp",
                })
            }
            b"VP8X" => {
                let width = Self::le_uint(data, 24, 3).ok_or(())? + 1;
                let height = Self::le_uint(data, 27, 3).ok_or(())? + 1;
                Ok(ImageInfo {
                    width,
                    height,
                    ext: "webp",
                })
            }
            _ => Err(()),
        }
    }

    fn is_other_image_signature(data: &[u8]) -> bool {
        if Self::starts_with(data, b"BM") || Self::starts_with(data, &[0x00, 0x00, 0x01, 0x00]) {
            return true;
        }
        for signature in [
            b"II*\x00".as_slice(),
            b"MM\x00*".as_slice(),
            b"8BPS".as_slice(),
            b"FWS".as_slice(),
            b"CWS".as_slice(),
        ] {
            if Self::starts_with(data, signature) {
                return true;
            }
        }
        if Self::starts_with(data, b"#define") || Self::equal_at(data, 4, b"jP  ") {
            return true;
        }
        if Self::equal_at(data, 4, b"ftyp") {
            for brand in [
                b"avif".as_slice(),
                b"avis".as_slice(),
                b"heic".as_slice(),
                b"heix".as_slice(),
                b"hevc".as_slice(),
                b"hevx".as_slice(),
                b"mif1".as_slice(),
                b"msf1".as_slice(),
            ] {
                if Self::equal_at(data, 8, brand) {
                    return true;
                }
            }
        }
        false
    }

    fn starts_with(data: &[u8], prefix: &[u8]) -> bool {
        data.len() >= prefix.len() && &data[..prefix.len()] == prefix
    }

    fn equal_at(data: &[u8], offset: usize, expected: &[u8]) -> bool {
        data.get(offset..offset.saturating_add(expected.len())) == Some(expected)
    }

    /*按字节序读 1~4 字节无符号整数：PNG / JPEG 用大端，GIF / WebP 用小端*/
    fn be_uint(data: &[u8], offset: usize, size: usize) -> Option<usize> {
        let bytes = data.get(offset..offset.checked_add(size)?)?;
        Some(bytes.iter().fold(0usize, |value, byte| (value << 8) | *byte as usize))
    }

    fn le_uint(data: &[u8], offset: usize, size: usize) -> Option<usize> {
        let bytes = data.get(offset..offset.checked_add(size)?)?;
        Some(
            bytes
                .iter()
                .enumerate()
                .fold(0usize, |value, (index, byte)| value | (*byte as usize) << (index * 8)),
        )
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
     * │  返回 Ok(true)                    → 继续存                         │
     * │  返回 Ok(false)                   → 整批拒绝，前端：业务校验未通过  │
     * │  返回 Err("文案".to_string())     → 整批拒绝，前端看到你的文案      │
     * │                                                                  │
     * │  Ok(false) 和 Err 这两种拒绝，磁盘上都不会产生文件。                │
     * └──────────────────────────────────────────────────────────────────┘ */
    #[allow(non_snake_case)]
    fn beforeSave(
        &self,
        fields: &HashMap<String, String>,
        files: &[BusinessImage],
    ) -> Result<bool, String> {
        // ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

        // 例：没登录就别传
        // if !fields.contains_key("userid") {
        //     return Err("请先登录".to_string());
        // }
        //
        // 例：配额不够就拒绝
        // if user.remaining < files.len() {
        //     return Ok(false);
        // }

        let _ = (fields, files);
        Ok(true)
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
     * │  返回 Ok(())；这里返回 Err 只记日志，图片已存好、前端照常收到结果。 │
     * │  需要"入库失败就撤销上传"，请把检查放到 beforeSave。                │
     * └──────────────────────────────────────────────────────────────────┘ */
    #[allow(non_snake_case)]
    fn afterSave(
        &self,
        fields: &HashMap<String, String>,
        result: &[SavedImage],
    ) -> Result<(), String> {
        // ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

        // 例：把地址写进数据库
        // db.insert_files(fields.get("userid"), result);

        let _ = (fields, result);
        Ok(())
    }
}

#[tokio::main]
async fn main() {
    let shearphoto = shearphoto::new();
    shearphoto.handle().await;
}
