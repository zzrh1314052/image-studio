# 提交前检查清单
1. 本地执行 `npm run build` 确认 Vite 构建无误（项目无单独测试套件）。
2. 启动 `npm run dev` 访问 `http://localhost:5173` 进行关键交互的人工验证（API Key、图像/视频生成流程等）。
3. 检查浏览器控制台无未处理错误，尤其是 CORS、API Key 读写、IndexedDB 操作。
4. 变更涉及 API 配置时，确保在 `services/apiConfigService.ts`、`geminiService.ts` 等核心模块保持一致逻辑，并更新文档/提示。