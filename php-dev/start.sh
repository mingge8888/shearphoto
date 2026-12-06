#!/usr/bin/env bash
# 启动演示用 PHP 内置服务器（macOS / Linux，读取 php.ini）
# 用法：php-dev/start.sh [端口]，默认 8765
# 推荐：npm run php   自动选择平台配置，Windows 也能用
#
# 浏览器访问：http://127.0.0.1:8765/index.html
#
# PHP 可执行文件查找顺序：
#   1. 环境变量 PHP_BIN
#   2. 项目内 php-dev/php（便携版）
#   3. 项目根目录 .php-env/php
#   4. 系统 PATH 中的 php

set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${1:-8765}"

if [ -n "$PHP_BIN" ] && [ -x "$PHP_BIN" ]; then
	:
elif [ -x "$ROOT/php-dev/php" ]; then
	PHP_BIN="$ROOT/php-dev/php"
elif [ -x "$ROOT/.php-env/php" ]; then
	PHP_BIN="$ROOT/.php-env/php"
else
	PHP_BIN="php"
fi

exec "$PHP_BIN" -c "$ROOT/php-dev/php.ini" -S "127.0.0.1:$PORT" -t "$ROOT"
