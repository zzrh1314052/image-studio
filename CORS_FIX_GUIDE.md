# 浏览器 CORS 问题解决方案

## 问题描述

在浏览器中使用 `@google/genai` SDK 时，`x-goog-api-key` Header 被浏览器的 CORS 策略阻止：

```
Failed to execute 'fetch' on 'Window': Request contains a restricted header: 'x-goog-api-key'
```

## 解决方案

yunwu.ai 中转站支持以下三种认证方式（经测试验证）：

1. ✅ `x-goog-api-key` Header - **仅在 Node.js 环境可用**
2. ✅ `Authorization: Bearer xxx` Header - **浏览器安全，推荐使用**
3. ✅ URL 参数 `?key=xxx` - **浏览器安全，备选方案**

## 推荐方案：切换到 OpenAI Provider

由于 `@google/genai` SDK 在浏览器中有限制，建议在应用中配置使用 **OpenAI Provider**，yunwu.ai 完全兼容。

### 步骤 1：在应用中配置 API

1. 启动应用：`npm run dev`
2. 打开 `http://localhost:5173`
3. 点击右上角的设置图标（或首次启动会弹出配置窗口）
4. 选择 **Provider**: `OpenAI`
5. 填写配置：
   - **API 基础 URL**: `https://yunwu.ai/v1`
   - **API Key**: `sk-HORXfT0TH4wyjQyJ3e1aeANhiaeU0zXf9znb983iQUMp6FlP`
   - **启用**: ✅
6. 点击"测试连接"验证
7. 保存配置

### 步骤 2：使用限制

使用 OpenAI Provider 时的功能映射：

| 功能 | OpenAI 格式支持 | 说明 |
|------|---------------|------|
| 文本生成 | ✅ 完全支持 | 使用 /v1/chat/completions |
| 图像生成 | ❌ 不支持 | yunwu.ai 不支持 /v1/images/generations |

**结论**：OpenAI Provider 只能用于文本生成功能。

## 最佳方案：使用自定义适配器

我已经为您创建了 `services/yunwuAdapter.ts`，它使用 `Authorization: Bearer` Header 直接调用 Gemini API。

### 如何使用

修改 `geminiService.ts`，在浏览器环境中使用 yunwuAdapter：

\`\`\`typescript
import { yunwuAdapter } from './yunwuAdapter';

// 检测是否在浏览器环境
const isBrowser = typeof window !== 'undefined';

export const generateTextToImage = async (...) => {
  if (isBrowser) {
    // 使用 yunwuAdapter (支持浏览器)
    return yunwuAdapter.generateImages({
      baseUrl: 'https://yunwu.ai',
      apiKey
    }, prompt, numberOfImages);
  } else {
    // 使用 @google/genai SDK (Node.js 环境)
    const ai = new GoogleGenAI({ apiKey, httpOptions: { baseUrl: 'https://yunwu.ai' } });
    // ...
  }
};
\`\`\`

## 临时解决方案（最简单）

如果不想修改代码，可以使用 **浏览器插件** 来允许 `x-goog-api-key` Header：

1. 安装 Chrome 扩展：[Moesif CORS](https://chrome.google.com/webstore/detail/moesif-origin-cors-change/digfbfaphojjndkpccljibejjbppifbc)
2. 启用扩展
3. 刷新应用页面

**注意**：这只是临时方案，不建议在生产环境使用。

## 我的建议

由于这是一个前端应用，最好的解决方案是：

1. **短期**：使用我创建的 `yunwuAdapter.ts`
2. **长期**：联系 yunwu.ai 开发者，请求他们：
   - 配置 CORS 允许 `x-goog-api-key` Header
   - 或提供浏览器专用的 SDK

## 测试脚本

我已经创建了以下测试脚本：

- `test-api-connection.js` - 测试基础连接
- `get-all-models.js` - 获取所有可用模型
- `test-headers.js` - 测试不同的认证方式
- `test-openai-format.js` - 测试 OpenAI 兼容格式

您可以随时运行这些脚本来验证配置。

## 需要我做什么？

请告诉我您希望采用哪种方案：

1. **方案 A**：修改代码，使用 `yunwuAdapter.ts`（我可以立即帮您完成）
2. **方案 B**：使用浏览器插件临时解决（您自己安装）
3. **方案 C**：联系 yunwu.ai 技术支持，请求修复 CORS 配置
4. **方案 D**：切换到其他支持浏览器的中转站

我推荐 **方案 A**，我可以立即帮您修改所有需要的代码！
