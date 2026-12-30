package main

import (
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
)

/*configString 让 upMaxWH 等配置既能写字符串也能写数字，兼容 Java/Python 两种配置习惯。*/
type configString string

func (s *configString) UnmarshalJSON(data []byte) error {
	raw := strings.TrimSpace(string(data))
	if raw == "" || raw == "null" {
		*s = ""
		return nil
	}
	if raw[0] == '"' {
		var value string
		if err := json.Unmarshal(data, &value); err != nil {
			return err
		}
		*s = configString(value)
		return nil
	}
	var number json.Number
	if err := json.Unmarshal(data, &number); err == nil {
		*s = configString(number.String())
		return nil
	}
	var flag bool
	if err := json.Unmarshal(data, &flag); err == nil {
		*s = configString(strconv.FormatBool(flag))
		return nil
	}
	return fmt.Errorf("配置项必须是字符串、数字或布尔值")
}

/*Config 是 Go 后端唯一的配置结构；用户只改 shearphoto.config.json。*/
type Config struct {
	Host                  string       `json:"host"`
	Port                  int          `json:"port"`
	PostMaxSize           int          `json:"postMaxSize"`
	SaveDir               configString `json:"saveDir"`
	SaveURL               configString `json:"saveUrl"`
	Proportional          configString `json:"proportional"`
	ProportionalTolerance configString `json:"proportionalTolerance"`
	ImageTypes            configString `json:"imageTypes"`
	UpMaxWH               configString `json:"upMaxWH"`
	UpMaxCount            int          `json:"upMaxCount"`
	UploadMaxSize         int          `json:"uploadMaxSize"`
	Cors                  string       `json:"cors"`

	saveDirAbs string
	urlBase    string
}

func configPath() string {
	if path := strings.TrimSpace(os.Getenv("shearphoto_config")); path != "" {
		return path
	}
	return "shearphoto.config.json"
}

func loadConfig(path string) (Config, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return Config{}, fmt.Errorf("读取配置失败：%w", err)
	}
	/*默认参数只写在 shearphoto.config.json 里，代码不兜底：缺哪项直接报错*/
	var raw map[string]json.RawMessage
	if err := json.Unmarshal(data, &raw); err != nil {
		return Config{}, fmt.Errorf("解析配置失败：%w", err)
	}
	for _, key := range []string{
		"host", "port", "postMaxSize", "saveDir", "saveUrl", "proportional",
		"proportionalTolerance", "imageTypes", "upMaxWH", "upMaxCount", "uploadMaxSize", "cors",
	} {
		if _, ok := raw[key]; !ok {
			return Config{}, fmt.Errorf("请先在 shearphoto.config.json 中配置 %s", key)
		}
	}
	var cfg Config
	if err := json.Unmarshal(data, &cfg); err != nil {
		return Config{}, fmt.Errorf("解析配置失败：%w", err)
	}
	return finishConfig(cfg)
}

func finishConfig(cfg Config) (Config, error) {
	cfg.Host = strings.TrimSpace(cfg.Host)
	if cfg.Host == "" {
		return Config{}, fmt.Errorf("请先配置 host")
	}
	if cfg.Port < 1 || cfg.Port > 65535 {
		return Config{}, fmt.Errorf("port 必须在 1 到 65535 之间")
	}
	if cfg.PostMaxSize < 0 {
		return Config{}, fmt.Errorf("postMaxSize 不能为负数")
	}
	if cfg.UpMaxCount < 0 {
		return Config{}, fmt.Errorf("upMaxCount 不能为负数")
	}
	if cfg.UploadMaxSize < 0 {
		return Config{}, fmt.Errorf("uploadMaxSize 不能为负数")
	}
	dir, err := resolveSaveDir(string(cfg.SaveDir))
	if err != nil {
		return Config{}, err
	}
	url, err := normalizeSaveURL(string(cfg.SaveURL))
	if err != nil {
		return Config{}, err
	}
	cfg.saveDirAbs = dir
	cfg.urlBase = url
	return cfg, nil
}

/*saveDir 原样使用，主程序不做任何拼接；相对路径按进程工作目录解析。*/
func resolveSaveDir(raw string) (string, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return "", fmt.Errorf("请先配置 saveDir")
	}
	return value, nil
}

/*saveUrl 原样使用，主程序不补斜杠、不改分隔符，必须是可直接访问的完整地址。*/
func normalizeSaveURL(raw string) (string, error) {
	value := strings.TrimSpace(raw)
	if value == "" {
		return "", fmt.Errorf("请先配置 saveUrl")
	}
	return value, nil
}
