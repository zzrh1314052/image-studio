# OpenAI格式中转站集成方案

## 需求分析

### 用户需求
1. 集成OpenAI格式的中转站 `https://duckcoding.com/`
2. 在右上角添加配置按钮
3. 用户可输入自定义中转站URL和API Key
4. 提供连接测试功能

### 技术挑战
- 当前项目使用Google Gemini API格式
- OpenAI API格式与Gemini不同,需要适配层
- 需要支持两种API格式共存

## 技术方案

### 架构设计

```
用户界面
    ↓
API配置管理器 (apiConfigService.ts)
    ↓
API适配器层 (apiAdapter.ts)
    ├─ GeminiAdapter (现有)
    └─ OpenAIAdapter (新增)
    ↓
实际API调用
```

### 实施步骤

#### 1. 类型定义扩展 (types.ts)

添加API provider配置类型:
```typescript
export type APIProvider = 'gemini' | 'openai';

export interface APIConfig {
  provider: APIProvider;
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
}
```

#### 2. API配置服务 (services/apiConfigService.ts)

负责:
- 配置的读取/保存(LocalStorage)
- 配置的加密存储
- 默认配置管理

#### 3. OpenAI适配器 (services/openaiAdapter.ts)

实现:
- OpenAI API调用封装
- 请求格式转换(项目内部格式 → OpenAI格式)
- 响应格式转换(OpenAI格式 → 项目内部格式)
- 支持图像生成(DALL-E)
- 支持文本生成(GPT-4)

#### 4. API适配器抽象层 (services/apiAdapter.ts)

统一接口:
```typescript
interface APIAdapter {
  generateImage(prompt: string, options: any): Promise<string[]>;
  generateText(prompt: string, options: any): Promise<string>;
  testConnection(apiKey: string): Promise<boolean>;
}
```

#### 5. API配置UI组件 (components/APIConfigModal.tsx)

功能:
- 选择API Provider (Gemini/OpenAI)
- 输入BaseURL
- 输入API Key
- 测试连接按钮
- 保存配置

#### 6. Header集成

添加配置图标按钮(齿轮图标)

## OpenAI API格式参考

### 图像生成 (DALL-E)

**请求**:
```json
POST https://api.openai.com/v1/images/generations
{
  "model": "dall-e-3",
  "prompt": "详细描述",
  "n": 1,
  "size": "1024x1024"
}
```

**响应**:
```json
{
  "data": [{
    "url": "https://..."
  }]
}
```

### 文本生成 (GPT)

**请求**:
```json
POST https://api.openai.com/v1/chat/completions
{
  "model": "gpt-4",
  "messages": [
    {"role": "user", "content": "提示词"}
  ]
}
```

**响应**:
```json
{
  "choices": [{
    "message": {
      "content": "生成的文本"
    }
  }]
}
```

## 兼容性映射

### 图像生成模型映射

| 项目功能 | Gemini模型 | OpenAI模型 |
|---------|-----------|-----------|
| 图解百科 | gemini-2.5-flash-image | dall-e-3 |
| 连环画 | gemini-2.5-flash-image | dall-e-3 |
| 以文生图 | gemini-2.5-flash-image | dall-e-3 |

### 文本生成模型映射

| 项目功能 | Gemini模型 | OpenAI模型 |
|---------|-----------|-----------|
| 提示词生成 | gemini-2.5-flash | gpt-4o |
| 视频脚本 | gemini-2.5-flash | gpt-4o |

### 视频生成

OpenAI暂不支持原生视频生成,保持使用现有Gemini端点

## 实施优先级

1. ✅ 创建API配置服务和类型定义
2. ✅ 创建OpenAI适配器
3. ✅ 创建API配置UI组件
4. ✅ 修改geminiService支持适配器模式
5. ✅ 集成到Header和App
6. ✅ 测试功能

## 测试计划

### 功能测试
- [ ] 测试OpenAI连接
- [ ] 测试图像生成
- [ ] 测试文本生成
- [ ] 测试配置保存/读取
- [ ] 测试API切换

### 兼容性测试
- [ ] Gemini模式仍然正常工作
- [ ] OpenAI模式正常工作
- [ ] 两种模式可以自由切换
