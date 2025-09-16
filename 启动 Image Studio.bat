@echo off
chcp 65001 >nul
title Image Studio 启动器

echo.
echo ========================================
echo    🎨 Image Studio 启动器
echo ========================================
echo.
echo 正在启动开发服务器...
echo.

:: 启动开发服务器
start /B npm run dev

:: 等待服务器启动
echo 等待服务器启动中...
timeout /t 5 /nobreak >nul

:: 打开浏览器
echo 正在打开浏览器...
start http://localhost:5173

echo.
echo ✅ Image Studio 已启动！
echo 📱 浏览器地址: http://localhost:5173
echo.
echo 提示：
echo - 关闭此窗口将停止开发服务器
echo - 保持此窗口打开以维持服务运行
echo.
echo 按 Ctrl+C 停止服务器...
echo ========================================

:: 保持窗口打开并等待用户操作
pause >nul