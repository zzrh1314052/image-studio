# Image Studio API 配置分析报告

生成时间：2025-01-14

## 📋 执行摘要

Image Studio 当前使用两个主要API端点提供AI图像和视频生成服务：
1. **主要图像生成API**: `https://api.ai-wave.org/gemini`
2. **视频生成API**: `https://jp.duckcoding.com/v1`

项目使用Google Gemini API SDK (`@google/genai`)，通过自定义baseUrl实现中转服务接入。

---

## 🌐 当前API端点详情

### 1. 图像生成API (主要服务)

**基础URL**: `https://api.ai-wave.org/gemini`

**使用的GoogleGenAI SDK配置**:
```typescript
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    baseUrl: 'https://api.ai-wave.org/gemini'
  }
});
```

**使用场景**:
- 图解百科图片生成 (`generateIllustratedCards`)
- 连环画生成 (`generateComicStrip`)
- 连环画编辑 (`editComicPanel`)
- 视频脚本生成 (`generateVideoScriptsForComicStrip`)
- 以文生图 (`generateTextToImage`)
- 以图生图 (`generateFromImageAndPrompt`)
- 风格灵感生成 (`generateWithStyleInspiration`)
- 图像局部重绘 (`generateInpainting`)
- 视频转场生成 (`generateVideoTransition`)

### 2. 视频生成API (专用服务)

**基础URL**: `https://jp.duckcoding.com/v1`

**使用的GoogleGenAI SDK配置**:
```typescript
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    baseUrl: 'https://jp.duckcoding.com/v1'
  }
});
```

**使用场景**:
- 图生视频 (`generateVideo`)
- 视频操作查询 (`getVideosOperation`)

---

## 🤖 当前使用的AI模型

### 图像生成模型

| 模型标识符 | 实际模型名称 | 用途 | 代码中的枚举 |
|-----------|-------------|------|-------------|
| `gemini-2.5-flash-image-preview` | Gemini 2.5 Flash Image | 所有图像生成任务 | `ImageModel.IMAGEN` |
| `gemini-2.5-flash-image-preview` | Gemini 2.5 Flash Image | 备用图像生成 | `ImageModel.NANO_BANANA` |

**注意**: 项目已从 `imagen-4.0` 迁移到 `gemini-2.5-flash-image-preview`

### 文本生成模型

| 模型标识符 | 用途 |
|-----------|------|
| `gemini-2.5-flash` | 连环画提示词生成 |
| `gemini-2.5-flash` | 视频脚本生成 |

### 视频生成模型

| 模型标识符 | 用途 | 代码中的枚举 |
|-----------|------|-------------|
| `veo3.1-fast` | 快速视频生成 | `VideoModel.VEO3_1_FAST` |
| `veo3.1` | 标准视频生成 | `VideoModel.VEO3_1` |
| `sora_video2-landscape-15s` | Sora视频(标准) | `VideoModel.SORA_VIDEO2_LANDSCAPE_15S` |
| `sora_video2-landscape-hd-15s` | Sora视频(高清) | `VideoModel.SORA_VIDEO2_LANDSCAPE_HD_15S` |
| `veo-3.0-generate-preview` | 视频转场生成(固定) | (硬编码) |

---

## 🔑 API密钥管理

### 密钥来源优先级

1. **环境变量** (最高优先级)
   - `VITE_GEMINI_API_KEY` (Vite环境变量)
   - `process.env.GEMINI_API_KEY` (Node.js环境变量)

2. **LocalStorage存储**
   - Key: `'gemini-api-key-generic'`
   - 仅在环境变量未配置时使用

### 密钥使用位置

所有API调用函数都需要传入`apiKey`参数：
```typescript
generateIllustratedCards(prompt, style, model, apiKey)
generateComicStrip(story, style, apiKey, numberOfImages)
generateTextToImage(prompt, negativePrompt, apiKey, numberOfImages, aspectRatio)
generateVideo(prompt, startFile, aspectRatio, cameraMovement, videoModel, apiKey)
// ... 等等
```

---

## 📊 API调用流程图

### 图像生成流程

```
用户输入提示词
    ↓
App.tsx 调用服务函数
    ↓
geminiService.ts 构建完整提示词
    ↓
GoogleGenAI SDK (baseUrl: api.ai-wave.org)
    ↓
中转服务器 → Google Gemini API
    ↓
返回 Base64 图像数据
    ↓
存储到 IndexedDB (historyService)
```

### 视频生成流程

```
用户上传图片 + 输入提示词
    ↓
App.tsx 调用 generateVideo
    ↓
geminiService.ts 构建视频请求
    ↓
GoogleGenAI SDK (baseUrl: jp.duckcoding.com)
    ↓
返回 operation 对象
    ↓
轮询 getVideosOperation 直到完成
    ↓
获取视频URL并显示
```

---

## 🛠️ 请求/响应格式

### 图像生成请求格式

```typescript
{
  model: 'gemini-2.5-flash-image-preview',
  contents: {
    parts: [
      { text: '详细的提示词...' },
      // 可选：图像数据 { inlineData: { data: base64, mimeType: 'image/png' } }
    ]
  },
  config: {
    responseModalities: ['IMAGE', 'TEXT']
  }
}
```

### 图像生成响应格式

```typescript
{
  candidates: [{
    content: {
      parts: [{
        inlineData: {
          data: 'base64编码的图像数据',
          mimeType: 'image/png' // 或 'image/jpeg'
        }
      }]
    }
  }]
}
```

### 视频生成请求格式

```typescript
{
  model: 'veo3.1-fast', // 或其他视频模型
  prompt: '视频生成提示词',
  image: {
    imageBytes: 'base64图像数据',
    mimeType: 'image/png'
  },
  config: {
    numberOfVideos: 1
  }
}
```

### 视频生成响应格式

```typescript
// 初始响应 (operation对象)
{
  name: 'operations/xxxxx',
  done: false
}

// 完成后的响应
{
  name: 'operations/xxxxx',
  done: true,
  response: {
    generatedVideos: [{
      video: {
        uri: 'https://...视频URL'
      }
    }]
  }
}
```

---

## 🔧 替换为自定义中转服务的步骤

### 选项1：修改baseUrl（推荐）

**优点**: 改动最小，保持现有代码结构

**步骤**:

1. **创建配置文件** `services/apiConfig.ts`:
```typescript
export const API_CONFIG = {
  // 您的自定义中转服务地址
  IMAGE_BASE_URL: import.meta.env.VITE_IMAGE_API_URL || 'https://api.ai-wave.org/gemini',
  VIDEO_BASE_URL: import.meta.env.VITE_VIDEO_API_URL || 'https://jp.duckcoding.com/v1',
};
```

2. **修改 geminiService.ts**:

将所有硬编码的baseUrl替换为配置变量：

```typescript
import { API_CONFIG } from './apiConfig';

// 图像生成API实例
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    baseUrl: API_CONFIG.IMAGE_BASE_URL  // ← 使用配置变量
  }
});

// 视频生成API实例
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    baseUrl: API_CONFIG.VIDEO_BASE_URL  // ← 使用配置变量
  }
});
```

3. **在 `.env` 文件中配置**:
```bash
VITE_IMAGE_API_URL=https://your-relay-service.com/gemini
VITE_VIDEO_API_URL=https://your-relay-service.com/video
VITE_GEMINI_API_KEY=your-api-key
```

### 选项2：创建API抽象层（可扩展）

**优点**: 支持多个API提供商，易于切换

**步骤**:

1. **创建 `services/apiProviders.ts`**:
```typescript
export interface APIProvider {
  name: string;
  imageBaseUrl: string;
  videoBaseUrl: string;
  supportedImageModels: string[];
  supportedVideoModels: string[];
}

export const API_PROVIDERS: Record<string, APIProvider> = {
  default: {
    name: 'AI Wave',
    imageBaseUrl: 'https://api.ai-wave.org/gemini',
    videoBaseUrl: 'https://jp.duckcoding.com/v1',
    supportedImageModels: ['gemini-2.5-flash-image-preview'],
    supportedVideoModels: ['veo3.1-fast', 'veo3.1', 'sora_video2-landscape-15s'],
  },
  custom: {
    name: '自定义中转',
    imageBaseUrl: import.meta.env.VITE_CUSTOM_IMAGE_API || '',
    videoBaseUrl: import.meta.env.VITE_CUSTOM_VIDEO_API || '',
    supportedImageModels: [], // 您的中转支持的模型
    supportedVideoModels: [],
  }
};

export const getCurrentProvider = (): APIProvider => {
  const providerName = import.meta.env.VITE_API_PROVIDER || 'default';
  return API_PROVIDERS[providerName] || API_PROVIDERS.default;
};
```

2. **修改 geminiService.ts 使用provider**:
```typescript
import { getCurrentProvider } from './apiProviders';

const provider = getCurrentProvider();

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    baseUrl: provider.imageBaseUrl
  }
});
```

---

## 📋 需要您提供的信息

为了完成自定义中转服务的集成，请提供以下信息：

### 1. 中转服务基本信息
- [ ] 图像生成API基础URL: `https://____________________`
- [ ] 视频生成API基础URL: `https://____________________`
- [ ] 是否需要特殊的请求头或认证方式？
- [ ] API调用限制（QPS、配额等）

### 2. 兼容性信息
- [ ] 您的中转服务是否完全兼容Google Gemini API格式？
  - ✅ 是（可直接替换baseUrl）
  - ❌ 否（需要适配层）

### 3. 支持的模型
请列出您的中转服务支持的模型名称：

**图像生成模型**:
- [ ] `gemini-2.5-flash-image-preview` (当前使用)
- [ ] 其他模型: ___________________________

**文本生成模型**:
- [ ] `gemini-2.5-flash` (当前使用)
- [ ] 其他模型: ___________________________

**视频生成模型**:
- [ ] `veo3.1-fast`
- [ ] `veo3.1`
- [ ] `sora_video2-landscape-15s`
- [ ] `sora_video2-landscape-hd-15s`
- [ ] `veo-3.0-generate-preview`
- [ ] 其他模型: ___________________________

### 4. 请求格式差异
如果您的中转服务与Google Gemini API格式不同，请提供：
- [ ] 请求格式示例
- [ ] 响应格式示例
- [ ] 特殊参数说明

### 5. 测试信息
- [ ] 测试API Key（用于验证集成）
- [ ] 测试用例（可选）

---

## 🚀 下一步行动计划

1. **您提供上述信息** → 我将为您定制集成方案
2. **创建配置文件** → 最小化代码改动
3. **修改geminiService.ts** → 替换API端点
4. **本地测试验证** → 确保所有功能正常
5. **更新文档** → 记录自定义配置方法

---

## 📝 注意事项

### 兼容性要点
- 项目使用 `@google/genai` SDK，中转服务必须兼容其API格式
- 如果格式不兼容，需要创建适配层转换请求/响应
- 图像数据使用Base64内联格式传输

### 安全建议
- 使用环境变量存储API密钥，不要硬编码
- 中转服务应该支持HTTPS
- 考虑实现API密钥轮换机制

### 性能优化
- 视频生成是轮询操作，注意调整轮询间隔
- 大批量图像生成考虑实现并发控制
- 考虑添加请求重试机制

---

## 📞 待办清单

- [ ] 用户提供自定义中转服务信息
- [ ] 评估兼容性和所需改动范围
- [ ] 实施配置方案（选项1或2）
- [ ] 测试所有功能模块
- [ ] 更新用户文档

**准备好后请告知，我将立即开始集成工作！** 🚀
