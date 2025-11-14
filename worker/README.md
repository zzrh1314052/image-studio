# WebDAV 代理服务部署指南

## 概述

这是 Image Studio 的 Cloudflare Worker 代理服务,用于绕过浏览器 CORS 限制,实现与 WebDAV 云存储的通信。

## 功能

- ✅ 测试 WebDAV 连接
- ✅ 列出目录内容
- ✅ 上传文件(JSON 格式)
- ✅ 下载文件
- ✅ 创建目录
- ✅ 删除文件/目录
- ✅ 完整的 CORS 支持
- ✅ Basic 认证支持

## 本地开发

### 1. 安装依赖

```bash
cd worker
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

开发服务器将在 `http://localhost:8787` 运行。

### 3. 测试 API

使用 curl 或 Postman 测试:

```bash
curl -X POST http://localhost:8787/ \
  -H "Content-Type: application/json" \
  -d '{
    "action": "test",
    "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
    "username": "你的用户名",
    "password": "你的密码"
  }'
```

预期响应:
```json
{
  "success": true,
  "message": "连接成功"
}
```

## 部署到 Cloudflare

### 1. 安装 Wrangler CLI

```bash
npm install -g wrangler
```

### 2. 登录 Cloudflare 账号

```bash
npx wrangler login
```

这将打开浏览器,让你授权 Wrangler 访问你的 Cloudflare 账号。

### 3. 部署

```bash
npm run deploy
```

部署成功后,你会得到一个 Worker URL,例如:
```
https://image-studio-webdav-proxy.your-subdomain.workers.dev
```

### 4. 更新前端配置

将 Worker URL 配置到前端代码中(见下文)。

## API 接口文档

### 通用请求格式

所有请求都使用 POST 方法,Content-Type 为 `application/json`。

### 1. 测试连接

```typescript
POST /
Content-Type: application/json

{
  "action": "test",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password"
}
```

**响应**:
```json
{
  "success": true,
  "message": "连接成功"
}
```

### 2. 列出目录

```typescript
POST /
Content-Type: application/json

{
  "action": "list",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password",
  "path": "image-studio/"
}
```

**响应**:
```json
{
  "success": true,
  "data": "<?xml version=\"1.0\"?>...</>" // WebDAV XML 响应
}
```

### 3. 上传文件

```typescript
POST /
Content-Type: application/json

{
  "action": "upload",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password",
  "path": "image-studio/records/123.json",
  "data": "{\"id\":\"123\",\"prompt\":\"...\"}"
}
```

**响应**:
```json
{
  "success": true,
  "message": "上传成功"
}
```

### 4. 下载文件

```typescript
POST /
Content-Type: application/json

{
  "action": "download",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password",
  "path": "image-studio/records/123.json"
}
```

**响应**:
```json
{
  "success": true,
  "data": "{\"id\":\"123\",\"prompt\":\"...\"}"
}
```

### 5. 创建目录

```typescript
POST /
Content-Type: application/json

{
  "action": "mkdir",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password",
  "path": "image-studio/"
}
```

**响应**:
```json
{
  "success": true,
  "message": "目录创建成功"
}
```

### 6. 删除文件/目录

```typescript
POST /
Content-Type: application/json

{
  "action": "delete",
  "webdavUrl": "https://ajiro.infini-cloud.net/dav/",
  "username": "your-username",
  "password": "your-password",
  "path": "image-studio/records/123.json"
}
```

**响应**:
```json
{
  "success": true,
  "message": "删除成功"
}
```

## 错误处理

所有错误响应都包含 `success: false` 和 `error` 字段:

```json
{
  "success": false,
  "error": "连接失败: 401 Unauthorized"
}
```

常见错误:
- **400 Bad Request**: 缺少必需参数
- **401 Unauthorized**: 用户名或密码错误
- **404 Not Found**: 文件或目录不存在
- **500 Internal Server Error**: 代理服务器内部错误

## 安全注意事项

### 1. 生产环境 CORS 配置

在 `src/index.ts` 中,将 CORS_HEADERS 的 `Access-Control-Allow-Origin` 改为你的前端域名:

```typescript
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://your-app-domain.com', // 改为你的域名
  // ...
};
```

### 2. 凭证加密

前端应该加密存储 WebDAV 凭证,不要明文存储在 LocalStorage 中。

建议使用 Web Crypto API:
```typescript
// 加密
const key = await crypto.subtle.generateKey(
  { name: 'AES-GCM', length: 256 },
  true,
  ['encrypt', 'decrypt']
);
const encrypted = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv: new Uint8Array(12) },
  key,
  new TextEncoder().encode(password)
);
```

### 3. 速率限制

Cloudflare Workers 免费版有以下限制:
- 每天 100,000 次请求
- 每个请求最长 10 秒 CPU 时间
- 每个请求最大 10MB 响应体

如果需要更高配额,升级到 Workers Paid 计划($5/月)。

## 前端集成

在前端项目中创建 `services/webdavService.ts`:

```typescript
const WORKER_URL = 'https://your-worker.workers.dev';

export async function testConnection(
  webdavUrl: string,
  username: string,
  password: string
): Promise<boolean> {
  const response = await fetch(WORKER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'test',
      webdavUrl,
      username,
      password
    })
  });

  const result = await response.json();
  return result.success;
}
```

## 故障排查

### 问题: 部署时报错 "Authentication error"

**解决方案**: 重新登录 Wrangler
```bash
npx wrangler logout
npx wrangler login
```

### 问题: Worker 返回 500 错误

**解决方案**: 查看日志
```bash
npx wrangler tail
```

### 问题: CORS 错误

**解决方案**: 确认 `CORS_HEADERS` 配置正确,并且前端使用了正确的 Worker URL。

## 监控和日志

### 实时日志

```bash
npx wrangler tail
```

### Cloudflare Dashboard

访问 https://dash.cloudflare.com/,查看:
- 请求数量统计
- 错误率
- CPU 时间消耗
- 流量分布

## 成本估算

### 免费额度

- 每天 100,000 次请求
- 适合个人使用或小型应用

### 付费计划 ($5/月)

- 每月 1000 万次请求
- 超出部分 $0.50/百万次请求
- 适合中等流量应用

## 后续优化

1. **请求缓存**: 使用 Cloudflare Cache API 缓存 GET 请求
2. **批量上传**: 支持一次上传多个文件
3. **压缩**: 使用 gzip 压缩 JSON 数据
4. **断点续传**: 支持大文件分片上传
5. **Webhook**: 文件变更时通知前端

## 支持

如有问题,请在项目 GitHub 仓库提 Issue。
