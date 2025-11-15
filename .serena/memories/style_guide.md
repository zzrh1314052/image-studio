# 代码风格与约定
- **语言**: TypeScript + JSX，函数组件 + Hooks，为跨组件状态通过 props 传递，关键逻辑集中在 `App.tsx` 与 `services/`。
- **命名**: 采用驼峰式变量/函数，类型、枚举等使用帕斯卡命名，`types.ts` 维护公共类型与枚举。
- **注释**: 以中文说明业务逻辑，尤其围绕提示词构建、API 配置、CORS 处理等模块。
- **状态管理**: React `useState`/`useEffect`，通过本地存储/IndexedDB 持久化用户数据。
- **API 适配**: `services/apiConfigService.ts` 管理 API Provider（Gemini/OpenAI）的配置、加密存储与测试；`services/geminiService.ts` 是与 Gemini SDK 交互的核心，默认把 API Key 附加到 URL 查询串以规避浏览器限制。
- **资源/工具**: `utils` 下封装图像尺寸调整、视频拼接（FFmpeg.wasm）、提示词模板等，组件层负责界面与交互，服务层负责网络请求。