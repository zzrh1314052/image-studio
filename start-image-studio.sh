#!/bin/bash

# 设置颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${PURPLE}    🎨 Image Studio 启动器${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""

# 检查是否安装了npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ 错误：未找到 npm，请先安装 Node.js${NC}"
    exit 1
fi

# 检查是否存在package.json
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ 错误：未找到 package.json 文件${NC}"
    exit 1
fi

echo -e "${YELLOW}正在启动开发服务器...${NC}"
echo ""

# 启动开发服务器（后台运行）
npm run dev &
SERVER_PID=$!

# 等待服务器启动
echo -e "${BLUE}等待服务器启动中...${NC}"
sleep 5

# 检查服务器是否成功启动
if kill -0 $SERVER_PID 2>/dev/null; then
    echo -e "${GREEN}✅ 开发服务器启动成功！${NC}"
    
    # 尝试打开浏览器
    URL="http://localhost:5173"
    echo -e "${BLUE}正在打开浏览器...${NC}"
    
    if command -v xdg-open &> /dev/null; then
        xdg-open "$URL"
    elif command -v open &> /dev/null; then
        open "$URL"
    elif command -v start &> /dev/null; then
        start "$URL"
    else
        echo -e "${YELLOW}⚠️ 无法自动打开浏览器，请手动访问: ${URL}${NC}"
    fi
    
    echo ""
    echo -e "${GREEN}✅ Image Studio 已启动！${NC}"
    echo -e "${CYAN}📱 浏览器地址: ${URL}${NC}"
    echo ""
    echo -e "${YELLOW}提示：${NC}"
    echo -e "${YELLOW}- 按 Ctrl+C 停止服务器${NC}"
    echo -e "${YELLOW}- 保持此终端打开以维持服务运行${NC}"
    echo -e "${CYAN}========================================${NC}"
    
    # 等待用户中断
    wait $SERVER_PID
else
    echo -e "${RED}❌ 服务器启动失败${NC}"
    exit 1
fi