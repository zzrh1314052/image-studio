# CORS 问题完整解决方案

## 问题根源

当前代码使用了错误的 baseUrl 设置方式:

```typescript
const ai = new GoogleGenAI({
    apiKey: 'placeholder',
    httpOptions: {
        baseUrl: `https://yunwu.ai?key=${apiKey}` // ❌ 错误!
    }
});
```

**问题**: SDK 会在 baseUrl 后面拼接路径,导致无效URL:
```
https://yunwu.ai?key=xxx/v1beta/models/gemini-2.5-flash-image:generateContent
                       ↑ 这里多了路径,导致404
```

## 正确解决方案

使用 **自定义 fetch 函数** 来正确添加 `?key=` 参数:

```typescript
const ai = new GoogleGenAI({
    apiKey: apiKey,  // 必须提供有效的 apiKey
    httpOptions: {
        baseUrl: 'https://yunwu.ai',  // ✅ 正确的 baseUrl
        // 自定义 fetch 来添加 ?key 参数并移除受限的 header
        fetch: async (url: string, init?: RequestInit) => {
            // 在完整URL后添加 ?key 参数
            const urlWithKey = url.includes('?')
                ? `${url}&key=${apiKey}`
                : `${url}?key=${apiKey}`;

            // 移除 x-goog-api-key header 以避免 CORS 错误
            const headers = new Headers(init?.headers);
            headers.delete('x-goog-api-key');

            return fetch(urlWithKey, {
                ...init,
                headers
            });
        }
    }
});
```

## 工作原理

1. **baseUrl 保持干净**: `https://yunwu.ai`
2. **SDK 正常拼接路径**: `https://yunwu.ai/v1beta/models/gemini-2.5-flash-image:generateContent`
3. **自定义 fetch 添加 key**: `https://yunwu.ai/v1beta/models/gemini-2.5-flash-image:generateContent?key=xxx`
4. **移除受限 header**: 删除 `x-goog-api-key`,避免浏览器 CORS 阻止

## 需要修改的位置

在 `services/geminiService.ts` 中,以下9个函数需要修改:

1. `generateIllustratedCards` (第119行)
2. `generateComicStrip` (第206行)
3. `editComicPanel` (第296行)
4. `generateVideoScriptsForComicStrip` (第335行)
5. `generateTextToImage` (第447行)
6. `generateFromImageAndPrompt` (第516行)
7. `generateWithStyleInspiration` (第568行)
8. `generateInpainting` (第624行)
9. `generateVideoTransition` (第728行)

## 实施步骤

### 步骤1: 创建辅助函数(可选,用于代码复用)

在 `geminiService.ts` 顶部添加:

```typescript
/**
 * 创建带有自定义fetch的GoogleGenAI实例,用于浏览器环境
 * 通过URL参数传递API Key,避免x-goog-api-key header被CORS阻止
 */
const createBrowserCompatibleAI = (apiKey: string): GoogleGenAI => {
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      baseUrl: 'https://yunwu.ai',
      fetch: async (url: string, init?: RequestInit) => {
        const urlWithKey = url.includes('?')
          ? `${url}&key=${apiKey}`
          : `${url}?key=${apiKey}`;

        const headers = new Headers(init?.headers);
        headers.delete('x-goog-api-key');

        return fetch(urlWithKey, {
          ...init,
          headers
        });
      }
    }
  });
};
```

### 步骤2: 替换所有错误的初始化

将所有出现的:
```typescript
const ai = new GoogleGenAI({
    apiKey: 'placeholder',
    httpOptions: {
        baseUrl: `https://yunwu.ai?key=${apiKey}`
    }
});
```

替换为:
```typescript
const ai = createBrowserCompatibleAI(apiKey);
```

## 验证测试

### 测试1: 简单的图像生成
```typescript
const ai = createBrowserCompatibleAI(apiKey);
const response = await ai.models.generateContent({
  model: 'gemini-2.5-flash-image',
  contents: {
    parts: [{ text: 'A cute cat' }],
  },
  config: {
    responseModalities: [Modality.IMAGE, Modality.TEXT],
  },
});
```

### 测试2: 检查网络请求
1. 打开浏览器开发者工具 → Network 标签
2. 触发图像生成
3. 确认请求URL格式为:
   ```
   https://yunwu.ai/v1beta/models/gemini-2.5-flash-image:generateContent?key=xxx
   ```
4. 确认请求 Headers 中**没有** `x-goog-api-key`

## 常见问题

### Q: 为什么不能直接在 baseUrl 中加参数?

A: 因为 SDK 会在 baseUrl 后面**直接拼接路径**,不会处理查询参数:
- 错误: `baseUrl?key=xxx` + `/path` = `baseUrl?key=xxx/path` (无效)
- 正确: `baseUrl` + `/path` + `?key=xxx` = `baseUrl/path?key=xxx` (有效)

### Q: 为什么要删除 x-goog-api-key header?

A: 浏览器将其标记为 **受限 header**,会抛出错误:
```
Failed to execute 'fetch' on 'Window': Request contains a restricted header: 'x-goog-api-key'
```

### Q: apiKey 参数还有用吗?

A: 有用!SDK 内部可能用于其他用途,且删除 header 后不影响认证(因为我们通过URL参数传递了key)。

## 与 yunwuAdapter.ts 的对比

| 特性 | 当前方案(自定义fetch) | yunwuAdapter.ts |
|------|----------------------|-----------------|
| 使用官方SDK | ✅ 是 | ❌ 否 |
| 类型安全 | ✅ 完整 | ⚠️ 部分 |
| 代码复用 | ✅ 高 | ❌ 低(需重写) |
| 维护成本 | ✅ 低 | ⚠️ 高 |
| 认证方式 | URL参数 | Bearer token |

**建议**: 使用自定义fetch方案,保留yunwuAdapter.ts作为备用/参考。

## 预期结果

修复后:
- ✅ 浏览器中正常生成图像
- ✅ 无 CORS 错误
- ✅ 网络请求显示正确的URL格式
- ✅ API返回JSON而非HTML

---

**修复时间**: 2025-11-15
**修复方法**: 自定义fetch函数 + URL参数认证
**影响范围**: `services/geminiService.ts` (9处修改)
