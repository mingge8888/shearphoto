@echo off
rem 启动演示用 PHP 内置服务器（Windows，读取 php.win.ini）
rem 用法：php-dev\start.bat [端口]，默认 8765
rem 推荐：npm run php   自动选择平台配置，macOS / Linux 也能用
rem
rem PHP 查找顺序：
rem   1. 环境变量 PHP_BIN
rem   2. php-dev\php.exe
rem   3. php-dev\php-win\php.exe（官方 Windows 便携包，含 ext 目录）
rem   4. .php-env\php.exe
rem   5. 系统 PATH 中的 php
setlocal
set "ROOT=%~dp0.."
set "PORT=%~1"
if "%PORT%"=="" set "PORT=8765"

if not "%PHP_BIN%"=="" if exist "%PHP_BIN%" goto run
if exist "%ROOT%\php-dev\php.exe" (
	set "PHP_BIN=%ROOT%\php-dev\php.exe"
	goto run
)
if exist "%ROOT%\php-dev\php-win\php.exe" (
	set "PHP_BIN=%ROOT%\php-dev\php-win\php.exe"
	goto run
)
if exist "%ROOT%\.php-env\php.exe" (
	set "PHP_BIN=%ROOT%\.php-env\php.exe"
	goto run
)
set "PHP_BIN=php"

:run
rem GD 由 php.win.ini 的 extension=gd 开启；这里只补绝对 extension_dir，防止工作目录不同导致找不到扩展
set "EXT_ARGS="
for %%D in ("%PHP_BIN%") do set "PHP_DIR=%%~dpD"
if exist "%PHP_DIR%ext\php_gd.dll" set "EXT_ARGS=-d extension_dir="%PHP_DIR%ext""
"%PHP_BIN%" -c "%ROOT%\php-dev\php.win.ini" %EXT_ARGS% -S 127.0.0.1:%PORT% -t "%ROOT%"
endlocal
