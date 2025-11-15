# 项目概览
- **名称**: Image Studio
- **定位**: 纯前端的 AI 视觉创作套件，支持图解百科、连环画、以文生图/图生图、无限画布、图生视频等流程，主要通过 Gemini 系列模型与本地 IndexedDB 存储完成创作与历史管理。
- **主要目录**: `components/`（React UI 组件）、`services/`（API、Gemini/OpenAI 适配器、WebDAV、历史记录）、`utils/`（图像/视频/提示词等工具）、`worker/`（可能的 Web Worker 逻辑），根目录包含 `App.tsx`、`types.ts`、各类 CORS/测试脚本等。
- **依赖栈**: React 19、TypeScript、Vite 6、Tailwind CSS（通过 CDN 注入）、`@google/genai` SDK，用 IndexedDB 与 LocalStorage 持久化配置与历史。
- **运行方式**: 纯浏览器应用，可通过 `npm run dev` 在 `http://localhost:5173` 启动调试，也可 `npm run build`/`npm run preview` 进行生产预览。