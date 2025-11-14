# WebDAV 云同步功能集成指南

## 📋 功能概述

Image Studio 现已支持 WebDAV 云存储同步功能,可将生成的图片、视频、提示词模板等数据备份到日本云存储服务器 (`https://ajiro.infini-cloud.net/dav/`)。

### ✨ 核心特性

- ✅ **手动同步控制** - 完全由用户决定何时同步
- ✅ **双向同步** - 支持上传到云端和从云端拉取
- ✅ **加密存储** - WebDAV 凭证加密保存在本地
- ✅ **进度显示** - 实时显示同步进度
- ✅ **CORS 绕过** - 通过 Cloudflare Worker 代理解决浏览器限制
- ✅ **完整数据备份** - 历史记录、提示词模板、标签全部同步

---

## 🚀 快速开始

### 步骤 1: 部署 Cloudflare Worker

```bash
# 进入 worker 目录
cd worker

# 安装依赖
npm install

# 登录 Cloudflare 账号
npx wrangler login

# 部署到 Cloudflare
npm run deploy
```

部署成功后,你会得到一个 Worker URL,例如:
```
https://image-studio-webdav-proxy.your-subdomain.workers.dev
```

**请保存这个 URL,后续配置需要用到!**

### 步骤 2: 在前端集成 WebDAV 配置界面

在 `App.tsx` 中添加以下内容:

#### 2.1 导入组件和状态

```typescript
import { WebDAVSettings } from './components/WebDAVSettings';
import { getWebDAVConfig } from './services/webdavService';
import { getAllHistory, getPromptTemplates, getTags } from './services/historyService';

// 在组件状态中添加
const [showWebDAVSettings, setShowWebDAVSettings] = useState(false);
```

#### 2.2 在 Header 组件中添加云同步按钮

修改 `Header.tsx`,添加云同步入口:

```typescript
// 在 Header.tsx 中添加 WebDAV 按钮
interface HeaderProps {
  // ... 现有 props
  onWebDAVClick: () => void; // 新增
}

const WebDAVButton = () => (
  <button
    onClick={onWebDAVClick}
    className="p-2 rounded-full text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors"
    aria-label="云同步设置"
  >
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
    </svg>
  </button>
);
```

#### 2.3 在 App.tsx 中渲染 WebDAV 设置弹窗

```typescript
return (
  <div className="...">
    {/* 现有代码 */}

    {/* WebDAV 设置弹窗 */}
    {showWebDAVSettings && (
      <WebDAVSettings
        onClose={() => setShowWebDAVSettings(false)}
        onSyncComplete={() => {
          // 同步完成后刷新数据
          loadHistoryData();
        }}
      />
    )}
  </div>
);
```

### 步骤 3: 修改 WebDAVSettings 组件以获取实际数据

由于当前 `WebDAVSettings` 组件中同步功能使用的是空数组,需要修改为实际数据:

```typescript
// 在 WebDAVSettings.tsx 中修改同步函数

interface WebDAVSettingsProps {
  onClose: () => void;
  onSyncComplete?: () => void;
  // 新增: 传入实际数据
  historyRecords: HistoryRecord[];
  promptTemplates: PromptTemplate[];
  tags: string[];
}

// 在 handleSyncToCloud 函数中
const result = await syncToCloud(
  config,
  historyRecords, // 从 props 获取
  promptTemplates, // 从 props 获取
  tags, // 从 props 获取
  (stage, current, total) => {
    setSyncProgress({ stage, current, total });
  }
);
```

然后在 `App.tsx` 中传入数据:

```typescript
{showWebDAVSettings && (
  <WebDAVSettings
    onClose={() => setShowWebDAVSettings(false)}
    onSyncComplete={() => loadHistoryData()}
    historyRecords={history}
    promptTemplates={promptTemplates}
    tags={allTags}
  />
)}
```

### 步骤 4: 用户配置 WebDAV

1. 点击右上角的云图标打开设置
2. 填写以下信息:
   - **Cloudflare Worker URL**: 步骤 1 部署后的 URL
   - **WebDAV 服务器地址**: `https://ajiro.infini-cloud.net/dav/`
   - **用户名**: 你的 InfiniCLOUD 用户名
   - **密码**: 你的 InfiniCLOUD 密码
3. 点击"测试连接"验证配置
4. 测试成功后点击"保存配置"
5. 启用"云同步"开关

### 步骤 5: 开始同步

- 点击"上传到云端"将所有数据备份到云端
- 点击"从云端拉取"恢复数据到新设备

---

## 📂 WebDAV 目录结构

同步后,云端将创建以下目录结构:

```
https://ajiro.infini-cloud.net/dav/
└── image-studio/
    ├── records/
    │   ├── 1234567890-wiki.json
    │   ├── 1234567891-textToImage.json
    │   ├── 1234567892-comicStrip.json
    │   └── ... (所有历史记录)
    ├── metadata/
    │   ├── prompt-templates.json
    │   └── tags.json
    └── (自动创建)
```

### 文件说明

**records/** - 历史记录目录
- 每个 JSON 文件对应一条历史记录
- 文件名格式: `{记录ID}.json`
- 包含完整的生成参数、Base64 图片数据、时间戳等

**metadata/** - 元数据目录
- `prompt-templates.json`: 提示词模板列表
- `tags.json`: 所有标签列表

---

## 🔧 高级配置

### 修改 Worker CORS 配置

如果你的前端部署在特定域名,建议修改 `worker/src/index.ts` 的 CORS 头:

```typescript
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://your-domain.com', // 改为你的域名
  // ...
};
```

### 自定义 WebDAV 路径

如果你想更改云端存储路径,修改 `services/webdavService.ts`:

```typescript
// 在 ensureWebDAVStructure 函数中
const rootPath = 'my-custom-path'; // 改为自定义路径
```

### 添加自动同步(可选)

如果想要自动后台同步,在 `App.tsx` 中添加定时器:

```typescript
useEffect(() => {
  const config = getWebDAVConfig();
  if (!config || !config.enabled) return;

  const interval = setInterval(async () => {
    console.log('开始自动同步...');
    await syncToCloud(config, history, promptTemplates, allTags);
  }, 5 * 60 * 1000); // 每 5 分钟同步一次

  return () => clearInterval(interval);
}, [history, promptTemplates, allTags]);
```

---

## 🛡️ 安全最佳实践

### 1. 凭证加密

当前实现使用简单的 XOR 加密 + Base64 编码,生产环境建议升级为 Web Crypto API:

```typescript
// 使用 AES-GCM 加密
async function encryptPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );

  return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
}
```

### 2. HTTPS 强制

确保所有通信都通过 HTTPS:
- WebDAV 服务器必须使用 HTTPS
- Cloudflare Worker 默认使用 HTTPS
- 前端应用建议部署在 HTTPS 域名

### 3. 凭证存储

- 密码加密后存储在 LocalStorage
- 不要在代码中硬编码密码
- 建议用户定期更换密码

---

## 🔍 故障排查

### 问题 1: 测试连接失败,提示"401 Unauthorized"

**原因**: 用户名或密码错误

**解决方案**:
1. 确认 WebDAV 凭证正确
2. 尝试在浏览器中直接访问 `https://ajiro.infini-cloud.net/dav/`
3. 检查是否需要特殊字符转义

### 问题 2: Worker 部署失败

**原因**: 未登录 Cloudflare 账号或权限不足

**解决方案**:
```bash
# 重新登录
npx wrangler logout
npx wrangler login

# 确认账号
npx wrangler whoami
```

### 问题 3: 同步速度慢

**原因**: 历史记录包含大量 Base64 图片数据

**优化方案**:
1. 压缩 JSON 数据(使用 gzip)
2. 批量上传改为并发上传
3. 分片上传大文件

### 问题 4: CORS 错误

**原因**: Worker URL 配置错误或 Worker 未部署

**解决方案**:
1. 确认 Worker URL 正确
2. 在浏览器控制台查看具体错误
3. 检查 Worker 日志: `npx wrangler tail`

### 问题 5: 同步后数据丢失

**原因**: 从云端拉取数据时覆盖了本地

**解决方案**:
1. 使用"导入/导出"功能先备份本地数据
2. 拉取云端数据前先确认云端数据的时间戳
3. 建议实现合并策略而非覆盖策略

---

## 📊 性能优化建议

### 1. 减少同步数据量

```typescript
// 仅同步最近 100 条记录
const recentRecords = history.slice(0, 100);
await syncToCloud(config, recentRecords, promptTemplates, tags);
```

### 2. 使用压缩

```typescript
// 在 webdavService.ts 中添加压缩
import pako from 'pako';

const compressedData = pako.gzip(JSON.stringify(record));
await callWorkerAPI(config.workerUrl, 'upload', ..., compressedData);
```

### 3. 并发上传

```typescript
// 修改 uploadHistoryRecords 使用 Promise.all
const promises = records.map(record => uploadHistoryRecord(config, record));
await Promise.all(promises);
```

---

## 🧪 测试清单

在上线前,请完成以下测试:

- [ ] Worker 部署成功并可访问
- [ ] 测试连接功能正常
- [ ] 保存配置后刷新页面,配置仍然存在
- [ ] 上传 1 条测试记录成功
- [ ] 上传 10+ 条记录成功
- [ ] 从云端拉取数据成功
- [ ] 密码显示/隐藏功能正常
- [ ] 同步进度显示正确
- [ ] 错误提示清晰友好
- [ ] 在不同浏览器测试(Chrome, Firefox, Safari)
- [ ] 清除配置后数据确实被删除

---

## 📈 未来优化方向

1. **增量同步** - 仅同步变更的记录,而非全量同步
2. **冲突解决** - 当本地和云端都有变更时,智能合并
3. **版本控制** - 保存历史版本,支持回滚
4. **多设备协同** - 实时同步,多设备无缝切换
5. **选择性同步** - 用户可选择同步哪些类型的数据
6. **断点续传** - 大文件上传失败后可续传
7. **离线队列** - 离线时记录操作,联网后自动同步

---

## 📞 支持

如果遇到问题:
1. 查看浏览器控制台日志
2. 查看 Worker 日志: `npx wrangler tail`
3. 在项目 GitHub 仓库提 Issue
4. 附上详细错误信息和操作步骤

---

## 🎉 完成!

现在 Image Studio 已经支持 WebDAV 云同步功能,用户可以安全地备份和恢复数据了!
