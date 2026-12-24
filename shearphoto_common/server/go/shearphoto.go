/*
 * ========================================================================
 *  shearphoto 3.0 正式版 - Go 截图接口（单文件版）
 *  纯原生 JavaScript 图片裁剪 / 头像截取插件（Go 标准库演示接口）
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
 *  ║  业务逻辑写在文件最底部、struct shearphoto 的两个方法：            ║
 *  ║      beforeSave(fields, files)   存图之前，可以整批拒绝            ║
 *  ║      afterSave(fields, result)   存好之后，入库、记账、发通知      ║
 *  ║  一路滚到「业 务 逻 辑 区」，就是你要改的地方。                     ║
 *  ╚══════════════════════════════════════════════════════════════════╝
 *
 *  这个文件从上到下就三块：
 *      1. 几个数据结构（上传项、校验结果、返回结构，不用管）
 *      2. shearphoto 的构造函数和方法 —— 校验、存图、HTTP 的机器 + 你的业务方法
 *      3. 最底下两行入口 —— new 再 Handle()，下面没有任何代码
 *
 *  配置仍在 shearphoto.config.go / shearphoto.config.json，只放参数，不放业务。
 *  只依赖 Go 标准库，不需要 go mod tidy。
 */

package main

import (
	"bytes"
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"mime/multipart"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
)

const apiPath = "/api/shearphoto"

/*routeHandler 路由处理方法：统一签名，查表后直接分发*/
type routeHandler func(s *shearphoto, w http.ResponseWriter, r *http.Request)

/*路由表：请求方法 + 接口地址 -> 处理方法；没登记的组合统一回 405，不在代码里逐个 if 判断*/
var routes = map[string]routeHandler{
	http.MethodOptions + " " + apiPath: (*shearphoto).preflight,
	http.MethodGet + " " + apiPath:     (*shearphoto).probe,
	http.MethodPost + " " + apiPath:    (*shearphoto).upload,
}

const (
	/*先只读文件头：绝大多数图片在前 64KB 内就能识别，不必把整张图读进内存*/
	headerPeek = 64 << 10
	/*文件头读满仍识别不出来时（只有 JPEG 的帧头可能靠后），最多再读到 16MB*/
	headerLimit = 16 << 20
)

var pngSignature = []byte{0x89, 'P', 'N', 'G', '\r', '\n', 0x1a, '\n'}
var jpegSignature = []byte{0xff, 0xd8}

/*shearphotoerror 统一转成 HTTP 200 + {"erro":"..."}，与 PHP/Python/Node 一致。*/
type shearphotoerror struct {
	Message string
}

func (e *shearphotoerror) Error() string {
	return e.Message
}

func (s *shearphoto) photoError(format string, args ...interface{}) error {
	return &shearphotoerror{Message: fmt.Sprintf(format, args...)}
}

func (s *shearphoto) fileError(index int, format string, args ...interface{}) error {
	return s.photoError("第%d张图片：%s", index+1, fmt.Sprintf(format, args...))
}

type uploadedFile struct {
	index  int
	header *multipart.FileHeader
}

type checkedFile struct {
	uploadedFile
	info imageInfo
}

type imageInfo struct {
	width  int
	height int
	ext    string
}

/*SavedImage 是接口返回的一项，也是 afterSave 收到的结果。*/
type SavedImage struct {
	ImgURL    string `json:"ImgUrl"`
	ImgName   string `json:"ImgName"`
	ImgWidth  int    `json:"ImgWidth"`
	ImgHeight int    `json:"ImgHeight"`
}

/*BusinessImage 交给业务层看的文件摘要：不含图片字节，可以直接打日志或入库。*/
type BusinessImage struct {
	Index  int
	Size   int64
	Ext    string
	Width  int
	Height int
}

type uploadRule struct {
	uniform  bool
	limit    int
	limits   []int
	maxCount int
}

func (r uploadRule) limitFor(index int) (int, error) {
	if r.uniform {
		return r.limit, nil
	}
	if index < 0 || index >= len(r.limits) {
		return 0, errors.New("没有配置宽高限制")
	}
	return r.limits[index], nil
}

type shearphoto struct {
	cfg           Config
	rule          uploadRule
	proportions   []float64
	allowed       map[string]bool
	fixed         *float64
	numberedField *regexp.Regexp
}

/*newshearphoto 读配置、解析规则；参数不合法就打印原因并退出，和旧版启动行为一致。*/
func newshearphoto() *shearphoto {
	cfg, err := loadConfig(configPath())
	if err != nil {
		fmt.Fprintln(os.Stderr, "[go] 配置加载失败："+err.Error())
		os.Exit(1)
	}
	if len(os.Args) > 1 {
		port, err := strconv.Atoi(strings.TrimSpace(os.Args[1]))
		if err != nil || port < 1 || port > 65535 {
			fmt.Fprintln(os.Stderr, "[go] 端口无效："+os.Args[1])
			os.Exit(1)
		}
		cfg.Port = port
	}

	photo := &shearphoto{
		cfg:           cfg,
		numberedField: regexp.MustCompile(`^upImg([1-9][0-9]*)$`),
	}
	photo.rule = photo.buildUploadRule()
	photo.proportions = photo.parseProportions(string(cfg.Proportional))
	photo.allowed = photo.allowedTypes(string(cfg.ImageTypes))
	photo.fixed = photo.fixedTolerance(string(cfg.ProportionalTolerance))
	return photo
}

/*Handle 建 HTTP 服务并开始监听。*/
func (s *shearphoto) Handle() {
	mux := http.NewServeMux()
	mux.Handle(apiPath, s)

	addr := fmt.Sprintf("%s:%d", s.cfg.Host, s.cfg.Port)
	fmt.Printf("[go] 接口服务已启动：http://%s%s\n", addr, apiPath)
	fmt.Println("[go] 业务逻辑写在这里：shearphoto_common/server/go/shearphoto.go 最底部的 beforeSave / afterSave")
	server := &http.Server{Addr: addr, Handler: mux}
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}

/*ServeHTTP 是接口入口：CORS 头之后按路由表分发，成功和失败都返回 JSON。*/
func (s *shearphoto) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.applyCORS(w)
	handler, ok := routes[r.Method+" "+r.URL.Path]
	if !ok {
		w.Header().Set("Allow", "GET, POST, OPTIONS")
		s.writeJSON(w, http.StatusMethodNotAllowed, map[string]string{"erro": "仅支持 GET / POST / OPTIONS"})
		return
	}
	handler(s, w, r)
}

/*preflight CORS 预检：204 无正文*/
func (*shearphoto) preflight(w http.ResponseWriter, _ *http.Request) {
	w.WriteHeader(http.StatusNoContent)
}

/*probe 环境探测：直接返回名称，不读请求体、不写文件、不产生上传日志*/
func (s *shearphoto) probe(w http.ResponseWriter, _ *http.Request) {
	s.writeJSON(w, http.StatusOK, map[string]string{"backend": "go", "name": "Go"})
}

/*upload 上传接口：解析 multipart -> 校验 -> 业务前置 -> 落盘 -> 业务后置 -> 响应*/
func (s *shearphoto) upload(w http.ResponseWriter, r *http.Request) {
	payload, err := s.handleRequest(w, r)
	if err != nil {
		var expected *shearphotoerror
		message := "服务器处理失败，请查看后端日志"
		if errors.As(err, &expected) {
			message = expected.Error()
		} else {
			log.Printf("[go] %v", err)
		}
		s.writeJSON(w, http.StatusOK, map[string]string{"erro": message})
		return
	}
	s.writeJSON(w, http.StatusOK, payload)
}

/*handleRequest 解析 multipart，把文件列表和普通表单字段交给 process。*/
func (s *shearphoto) handleRequest(w http.ResponseWriter, r *http.Request) ([]SavedImage, error) {
	contentType := strings.TrimSpace(strings.ToLower(r.Header.Get("Content-Type")))
	if !strings.HasPrefix(contentType, "multipart/form-data") {
		return nil, s.photoError("没有接收到上传文件，请至少上传 1 张图片")
	}
	if s.cfg.PostMaxSize > 0 {
		r.Body = http.MaxBytesReader(w, r.Body, int64(s.cfg.PostMaxSize)*1024*1024)
	}
	if err := r.ParseMultipartForm(32 << 20); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			return nil, s.photoError("上传数据超过服务器限制，请调整 postMaxSize 配置")
		}
		return nil, s.photoError("上传数据解析失败：" + err.Error())
	}
	if r.MultipartForm != nil {
		defer r.MultipartForm.RemoveAll()
	}

	/*普通表单字段留给业务使用；同名取最后一个，与 PHP 的 $_POST 一致*/
	fields := make(map[string]string)
	if r.MultipartForm != nil {
		for name, values := range r.MultipartForm.Value {
			if len(values) > 0 {
				fields[name] = values[len(values)-1]
			}
		}
	}
	return s.process(s.collectFiles(r.MultipartForm), fields)
}

/*字段优先级与 Java 一致：upImg 优先；没有 upImg 才看 upImg[]；两者都没有才看 upImg1~N。*/
func (s *shearphoto) collectFiles(form *multipart.Form) []uploadedFile {
	if form == nil {
		return nil
	}
	direct := form.File["upImg"]
	if len(direct) == 0 {
		direct = form.File["upImg[]"]
	}
	if len(direct) > 0 {
		result := make([]uploadedFile, 0, len(direct))
		for index, header := range direct {
			result = append(result, uploadedFile{index: index, header: header})
		}
		return result
	}

	/*数字后缀字段：同一序号只保留最后提交的一张，与 PHP 一致*/
	numbered := make(map[int]uploadedFile, len(form.File))
	for name, headers := range form.File {
		matched := s.numberedField.FindStringSubmatch(name)
		if matched == nil {
			continue
		}
		number, err := strconv.Atoi(matched[1])
		if err != nil || number < 1 {
			continue
		}
		numbered[number-1] = uploadedFile{index: number - 1, header: headers[len(headers)-1]}
	}
	indexes := make([]int, 0, len(numbered))
	for index := range numbered {
		indexes = append(indexes, index)
	}
	sort.Ints(indexes)

	result := make([]uploadedFile, 0, len(indexes))
	for _, index := range indexes {
		result = append(result, numbered[index])
	}
	return result
}

/*process：校验 -> 业务前置 -> 落盘 -> 业务后置。*/
func (s *shearphoto) process(files []uploadedFile, fields map[string]string) ([]SavedImage, error) {
	checked, err := s.validate(files)
	if err != nil {
		return nil, err
	}

	/*业务前置：返回 false 或 error 就整批拒绝，磁盘上不会留下文件*/
	accepted, err := s.beforeSave(fields, describe(checked))
	if err != nil {
		return nil, s.photoError("%s", err.Error())
	}
	if !accepted {
		return nil, s.photoError("业务校验未通过")
	}

	result, err := s.saveAll(checked)
	if err != nil {
		return nil, err
	}

	/*业务后置：这里出错只记日志，图片已经存好、响应照常返回*/
	if err := s.afterSave(fields, result); err != nil {
		log.Printf("[go] afterSave 失败，图片已保存：%v", err)
	}
	return result, nil
}

/*describe 给业务层看的文件摘要：不含图片字节，可以直接打日志或入库。*/
func describe(checked []checkedFile) []BusinessImage {
	summaries := make([]BusinessImage, 0, len(checked))
	for _, item := range checked {
		summaries = append(summaries, BusinessImage{
			Index:  item.index,
			Size:   item.header.Size,
			Ext:    item.info.ext,
			Width:  item.info.width,
			Height: item.info.height,
		})
	}
	return summaries
}

/*validate 先完整校验，不写文件；任意一张失败都整批拒绝。*/
func (s *shearphoto) validate(files []uploadedFile) ([]checkedFile, error) {
	if len(files) == 0 {
		return nil, s.photoError("没有接收到上传文件，请至少上传 1 张图片")
	}
	if s.rule.maxCount > 0 && len(files) > s.rule.maxCount {
		return nil, s.photoError("最多只能上传 %d 张图片，本次上传了 %d 张", s.rule.maxCount, len(files))
	}

	checked := make([]checkedFile, 0, len(files))
	for _, file := range files {
		limit, err := s.rule.limitFor(file.index)
		if err != nil {
			return nil, s.fileError(file.index, "%s", err.Error())
		}
		info, err := s.validateFile(file, limit)
		if err != nil {
			return nil, err
		}
		checked = append(checked, checkedFile{uploadedFile: file, info: info})
	}
	return checked, nil
}

/*validateFile 校验单张图片：大小 -> 真实格式 -> 允许类型 -> 宽高 -> 比例。*/
func (s *shearphoto) validateFile(file uploadedFile, limit int) (imageInfo, error) {
	index := file.index
	if file.header.Size == 0 {
		return imageInfo{}, s.fileError(index, "文件大小为 0，请重新选择图片")
	}
	if s.cfg.UploadMaxSize > 0 && file.header.Size > int64(s.cfg.UploadMaxSize)*1024*1024 {
		return imageInfo{}, s.fileError(index, "单张大小不能超过 %dMB", s.cfg.UploadMaxSize)
	}
	source, err := file.header.Open()
	if err != nil {
		return imageInfo{}, s.fileError(index, "无法读取上传文件")
	}
	defer source.Close()

	info, err := s.readImageInfo(source)
	if err != nil {
		return imageInfo{}, s.fileError(index, "无法识别，请上传有效的图片文件")
	}
	if !s.allowed[info.ext] {
		return imageInfo{}, s.fileError(index, "图片类型与后端设置不符")
	}
	if info.width < 1 || info.height < 1 {
		return imageInfo{}, s.fileError(index, "无法识别，请上传有效的图片文件")
	}
	if limit > 0 && (info.width > limit || info.height > limit) {
		return imageInfo{}, s.fileError(index,
			"宽和高不能超过 %dpx（当前 %dx%d），请检查前端 outputSizes 是否与后端 upMaxWH 一致",
			limit, info.width, info.height)
	}
	if len(s.proportions) > 0 {
		tolerance := s.proportionTolerance(info.width, info.height)
		matched := false
		for _, proportion := range s.proportions {
			if math.Abs(float64(info.width)-float64(info.height)*proportion) <= tolerance+1e-9 {
				matched = true
				break
			}
		}
		if !matched {
			return imageInfo{}, s.fileError(index, "与后端绑定的比例不一致")
		}
	}
	return info, nil
}

/*saveAll 全部校验通过后再落盘；任意一张失败会清掉本批已写文件。*/
func (s *shearphoto) saveAll(checked []checkedFile) ([]SavedImage, error) {
	if err := s.prepareDir(s.cfg.saveDirAbs); err != nil {
		return nil, err
	}
	result := make([]SavedImage, 0, len(checked))
	written := make([]string, 0, len(checked))
	committed := false
	defer func() {
		if committed {
			return
		}
		for _, path := range written {
			_ = os.Remove(path)
		}
	}()

	for _, item := range checked {
		name, err := s.generateFileName(item.index, item.info.ext)
		if err != nil {
			return nil, s.fileError(item.index, "保存失败，请检查目录权限")
		}
		target := filepath.Join(s.cfg.saveDirAbs, name)
		written = append(written, target)

		source, err := item.header.Open()
		if err != nil {
			return nil, s.fileError(item.index, "保存失败，请检查目录权限")
		}
		err = copyUpload(source, target)
		_ = source.Close()
		if err != nil {
			return nil, s.fileError(item.index, "保存失败，请检查目录权限")
		}
		result = append(result, SavedImage{
			ImgURL:    s.cfg.urlBase + name,
			ImgName:   name,
			ImgWidth:  item.info.width,
			ImgHeight: item.info.height,
		})
	}

	committed = true
	return result, nil
}

/*copyUpload 把一个上传段原样写到目标文件；写失败或关失败都算失败。*/
func copyUpload(source multipart.File, target string) error {
	destination, err := os.Create(target)
	if err != nil {
		return err
	}
	if _, err := io.Copy(destination, source); err != nil {
		_ = destination.Close()
		return err
	}
	return destination.Close()
}

func (s *shearphoto) prepareDir(dir string) error {
	info, err := os.Stat(dir)
	if err == nil && !info.IsDir() {
		return s.photoError("截图目录路径被文件占用，请检查 saveDir 配置")
	}
	if err != nil && !os.IsNotExist(err) {
		return s.photoError("截图目录创建失败，请检查 saveDir 配置和目录权限")
	}
	if os.IsNotExist(err) {
		if err := os.MkdirAll(dir, 0755); err != nil {
			return s.photoError("截图目录创建失败，请检查 saveDir 配置和目录权限")
		}
	}
	info, err = os.Stat(dir)
	if err != nil || !info.IsDir() {
		return s.photoError("截图目录创建失败，请检查 saveDir 配置和目录权限")
	}
	probe, err := os.CreateTemp(dir, ".shearphoto-write-test-")
	if err != nil {
		return s.photoError("截图目录不可写，请检查 saveDir 配置和目录权限")
	}
	probeName := probe.Name()
	_ = probe.Close()
	_ = os.Remove(probeName)
	return nil
}

func (s *shearphoto) generateFileName(index int, ext string) (string, error) {
	var randomBytes [2]byte
	if _, err := rand.Read(randomBytes[:]); err != nil {
		return "", err
	}
	random := 100 + ((int(randomBytes[0])<<8 | int(randomBytes[1])) % 900)
	return fmt.Sprintf("shearphoto_%x_%d_%d.%s", time.Now().UnixNano(), random, index+1, ext), nil
}

func (s *shearphoto) buildUploadRule() uploadRule {
	raw := strings.TrimSpace(string(s.cfg.UpMaxWH))
	if strings.Contains(raw, ",") || strings.Contains(raw, "[") {
		items := s.splitList(raw)
		if len(items) == 0 {
			items = []string{"0"}
		}
		limits := make([]int, 0, len(items))
		for _, item := range items {
			limits = append(limits, s.toNonNegativeInt(item))
		}
		return uploadRule{uniform: false, limits: limits, maxCount: len(limits)}
	}
	return uploadRule{uniform: true, limit: s.toNonNegativeInt(raw), maxCount: s.cfg.UpMaxCount}
}

func (s *shearphoto) splitList(raw string) []string {
	value := strings.NewReplacer("[", "", "]", "").Replace(raw)
	return strings.FieldsFunc(value, func(r rune) bool {
		return r == ',' || r == ';' || r == ' ' || r == '\t' || r == '\n' || r == '\r'
	})
}

func (s *shearphoto) toNonNegativeInt(raw string) int {
	number, err := strconv.Atoi(strings.TrimSpace(raw))
	if err != nil || number < 0 {
		return 0
	}
	return number
}

func (s *shearphoto) parseProportions(raw string) []float64 {
	result := make([]float64, 0)
	seen := make(map[float64]bool)
	for _, item := range s.splitList(raw) {
		value, ok := s.parseProportion(item)
		if ok && !seen[value] {
			result = append(result, value)
			seen[value] = true
		}
	}
	return result
}

func (s *shearphoto) parseProportion(raw string) (float64, bool) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return 0, false
	}
	var number float64
	if slash := strings.IndexByte(value, '/'); slash > 0 {
		left, leftErr := strconv.ParseFloat(strings.TrimSpace(value[:slash]), 64)
		right, rightErr := strconv.ParseFloat(strings.TrimSpace(value[slash+1:]), 64)
		if leftErr != nil || rightErr != nil || left <= 0 || right <= 0 {
			return 0, false
		}
		number = left / right
	} else {
		parsed, err := strconv.ParseFloat(value, 64)
		if err != nil {
			return 0, false
		}
		number = parsed
	}
	if !s.finite(number) || number <= 0 {
		return 0, false
	}
	return number, true
}

func (s *shearphoto) fixedTolerance(raw string) *float64 {
	value, err := strconv.ParseFloat(strings.TrimSpace(raw), 64)
	if err != nil || !s.finite(value) || value < 0 {
		return nil
	}
	return &value
}

func (s *shearphoto) proportionTolerance(width, height int) float64 {
	if s.fixed != nil {
		return *s.fixed
	}
	value := math.Max(0.5, float64(height)*0.01)
	if width >= 50 || height >= 50 {
		value = math.Max(1, value)
	}
	return value
}

func (s *shearphoto) allowedTypes(raw string) map[string]bool {
	allowed := make(map[string]bool)
	for _, item := range s.splitList(raw) {
		name := strings.ToLower(strings.TrimSpace(item))
		name = strings.TrimLeft(name, ".")
		switch name {
		case "jpeg", "jpe", "jfif":
			name = "jpg"
		}
		switch name {
		case "jpg", "png", "gif", "webp":
			allowed[name] = true
		}
	}
	return allowed
}

func (s *shearphoto) finite(value float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0)
}

func (s *shearphoto) applyCORS(w http.ResponseWriter) {
	value := strings.TrimSpace(s.cfg.Cors)
	if value == "" {
		return
	}
	header := w.Header()
	header.Set("Access-Control-Allow-Origin", value)
	header.Set("Access-Control-Allow-Methods", "POST, OPTIONS")
	header.Set("Access-Control-Allow-Headers", "Content-Type")
	header.Set("Access-Control-Max-Age", "86400")
	if value != "*" {
		header.Set("Vary", "Origin")
	}
}

func (s *shearphoto) writeJSON(w http.ResponseWriter, status int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	encoder := json.NewEncoder(w)
	encoder.SetEscapeHTML(false)
	_ = encoder.Encode(payload)
}

/*readImageInfo 只按文件内容识别真实格式与宽高，不看扩展名和上传时声明的 MIME。*/
func (s *shearphoto) readImageInfo(reader io.Reader) (imageInfo, error) {
	data, err := io.ReadAll(io.LimitReader(reader, headerPeek))
	if err != nil {
		return imageInfo{}, err
	}
	info, err := s.parseImageInfo(data)
	if err == nil || len(data) < headerPeek || !bytes.HasPrefix(data, jpegSignature) {
		return info, err
	}
	rest, err := io.ReadAll(io.LimitReader(reader, headerLimit-headerPeek))
	if err != nil {
		return imageInfo{}, err
	}
	return s.parseImageInfo(append(data, rest...))
}

/*parseImageInfo 从已读入的字节里识别真实格式与宽高。*/
func (s *shearphoto) parseImageInfo(data []byte) (imageInfo, error) {
	if bytes.HasPrefix(data, pngSignature) {
		if len(data) < 24 || !bytes.Equal(data[12:16], []byte("IHDR")) {
			return imageInfo{}, errors.New("invalid png")
		}
		width := int(binary.BigEndian.Uint32(data[16:20]))
		height := int(binary.BigEndian.Uint32(data[20:24]))
		return imageInfo{width: width, height: height, ext: "png"}, nil
	}

	if bytes.HasPrefix(data, []byte("GIF87a")) || bytes.HasPrefix(data, []byte("GIF89a")) {
		if len(data) < 10 {
			return imageInfo{}, errors.New("invalid gif")
		}
		width := int(binary.LittleEndian.Uint16(data[6:8]))
		height := int(binary.LittleEndian.Uint16(data[8:10]))
		return imageInfo{width: width, height: height, ext: "gif"}, nil
	}

	if len(data) >= 2 && data[0] == 0xff && data[1] == 0xd8 {
		width, height, ok := s.jpegSize(data)
		if !ok {
			return imageInfo{}, errors.New("invalid jpeg")
		}
		return imageInfo{width: width, height: height, ext: "jpg"}, nil
	}

	if len(data) >= 16 && bytes.Equal(data[0:4], []byte("RIFF")) && bytes.Equal(data[8:12], []byte("WEBP")) {
		return s.webpSize(data)
	}

	/*能认出是图片但类型不在允许列表时，返回空 ext，让校验阶段报“类型不符”。*/
	if s.isOtherImageSignature(data) {
		return imageInfo{}, nil
	}
	return imageInfo{}, errors.New("unrecognized image")
}

func (s *shearphoto) jpegSize(data []byte) (int, int, bool) {
	position := 2
	for position+4 <= len(data) {
		if data[position] != 0xff {
			position++
			continue
		}
		marker := data[position+1]
		if marker == 0xff {
			position++
			continue
		}
		if marker == 0xd8 || marker == 0x01 || (marker >= 0xd0 && marker <= 0xd7) {
			position += 2
			continue
		}
		if marker == 0xda {
			return 0, 0, false
		}
		segment := int(binary.BigEndian.Uint16(data[position+2 : position+4]))
		if segment < 2 {
			return 0, 0, false
		}
		if s.isJPEGSOF(marker) {
			if position+9 > len(data) {
				return 0, 0, false
			}
			height := int(binary.BigEndian.Uint16(data[position+5 : position+7]))
			width := int(binary.BigEndian.Uint16(data[position+7 : position+9]))
			return width, height, true
		}
		position += 2 + segment
	}
	return 0, 0, false
}

func (s *shearphoto) isJPEGSOF(marker byte) bool {
	switch marker {
	case 0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
		0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf:
		return true
	default:
		return false
	}
}

func (s *shearphoto) webpSize(data []byte) (imageInfo, error) {
	chunk := string(data[12:16])
	switch chunk {
	case "VP8 ":
		if len(data) < 30 || !bytes.Equal(data[23:26], []byte{0x9d, 0x01, 0x2a}) {
			return imageInfo{}, errors.New("invalid webp")
		}
		width := int(binary.LittleEndian.Uint16(data[26:28])) & 0x3fff
		height := int(binary.LittleEndian.Uint16(data[28:30])) & 0x3fff
		return imageInfo{width: width, height: height, ext: "webp"}, nil
	case "VP8L":
		if len(data) < 25 || data[20] != 0x2f {
			return imageInfo{}, errors.New("invalid webp")
		}
		bits := binary.LittleEndian.Uint32(data[21:25])
		width := int(bits&0x3fff) + 1
		height := int((bits>>14)&0x3fff) + 1
		return imageInfo{width: width, height: height, ext: "webp"}, nil
	case "VP8X":
		if len(data) < 30 {
			return imageInfo{}, errors.New("invalid webp")
		}
		width := int(uint32(data[24])|uint32(data[25])<<8|uint32(data[26])<<16) + 1
		height := int(uint32(data[27])|uint32(data[28])<<8|uint32(data[29])<<16) + 1
		return imageInfo{width: width, height: height, ext: "webp"}, nil
	default:
		return imageInfo{}, errors.New("invalid webp")
	}
}

func (s *shearphoto) isOtherImageSignature(data []byte) bool {
	if bytes.HasPrefix(data, []byte("BM")) || bytes.HasPrefix(data, []byte{0x00, 0x00, 0x01, 0x00}) {
		return true
	}
	signatures := [][]byte{
		[]byte("II*\x00"),
		[]byte("MM\x00*"),
		[]byte("8BPS"),
		[]byte("FWS"),
		[]byte("CWS"),
	}
	for _, signature := range signatures {
		if bytes.HasPrefix(data, signature) {
			return true
		}
	}
	if bytes.HasPrefix(data, []byte("#define")) {
		return true
	}
	if len(data) >= 8 && bytes.Equal(data[4:8], []byte("jP  ")) {
		return true
	}
	if len(data) >= 12 && bytes.Equal(data[4:8], []byte("ftyp")) {
		brands := [][]byte{
			[]byte("avif"), []byte("avis"), []byte("heic"), []byte("heix"),
			[]byte("hevc"), []byte("hevx"), []byte("mif1"), []byte("msf1"),
		}
		for _, brand := range brands {
			if bytes.Equal(data[8:12], brand) {
				return true
			}
		}
	}
	return false
}

/* ══════════════════════════════════════════════════════════════════════
 *   业 务 逻 辑 区（文件底部，只改下面两个方法）
 * ══════════════════════════════════════════════════════════════════════ */

/* ──────────────────────────────────────────────────────────────────────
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
 * ────────────────────────────────────────────────────────────────────── */

/* ┌──────────────────────────────────────────────────────────────────┐
 * │  业 务 逻 辑 ①：存图之前检查                                        │
 * │                                                                  │
 * │  fields  就是前端提交的业务参数：userid、token 这些表单字段         │
 * │  files   本次每张图的摘要：Index、Size、Ext、Width、Height          │
 * │                                                                  │
 * │  返回 true, nil                  → 继续存                          │
 * │  返回 false, nil                 → 整批拒绝，前端：业务校验未通过   │
 * │  返回 false, errors.New("文案")  → 整批拒绝，前端看到你的文案       │
 * │                                                                  │
 * │  两种拒绝，磁盘上都不会产生文件。                                  │
 * └──────────────────────────────────────────────────────────────────┘ */
func (s *shearphoto) beforeSave(fields map[string]string, files []BusinessImage) (bool, error) {
	// ↓↓↓ 在这里写你的校验：登录、配额、审核、去重 ↓↓↓

	// 例：没登录就别传
	// if _, ok := fields["userid"]; !ok {
	//     return false, errors.New("请先登录")
	// }
	//
	// 例：配额不够就拒绝
	// if user.Remaining < len(files) {
	//     return false, nil
	// }

	return true, nil
}

/* ──────────────────────────────────────────────────────────────────────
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
 * ────────────────────────────────────────────────────────────────────── */

/* ┌──────────────────────────────────────────────────────────────────┐
 * │  业 务 逻 辑 ②：全部存好之后做事                                    │
 * │                                                                  │
 * │  fields  同上                                                      │
 * │  result  已保存的文件：                                            │
 * │           []SavedImage{{ImgURL, ImgName, ImgWidth, ImgHeight}}     │
 * │                                                                  │
 * │  返回 nil；这里返回 error 只记日志，图片已存好、前端照常收到结果。  │
 * │  需要"入库失败就撤销上传"，请把检查放到 beforeSave。               │
 * └──────────────────────────────────────────────────────────────────┘ */
func (s *shearphoto) afterSave(fields map[string]string, result []SavedImage) error {
	// ↓↓↓ 在这里写你的后置处理：入库、记账、发消息 ↓↓↓

	// 例：把地址写进数据库
	// db.InsertFiles(fields["userid"], result)

	return nil
}

func main() {
	shearphoto := newshearphoto()
	shearphoto.Handle()
}
