# WebDAV 云同步快速开始

## 🚀 5分钟完成配置

### 第一步: 部署 Cloudflare Worker (2分钟)

```bash
cd worker
npm install
npx wrangler login
npm run deploy
```

复制输出的 Worker URL,例如: `https://xxx.workers.dev`

### 第二步: 在App.tsx中集成 (2分钟)

```typescript
// 1. 导入组件
import { WebDAVSettings } from './components/WebDAVSettings';
import { getAllHistory, getPromptTemplates, getTags } from './services/historyService';

// 2. 添加状态
const [showWebDAVSettings, setShowWebDAVSettings] = useState(false);

// 3. 添加Header按钮 (在Header组件的props中添加)
<Header
  // ...现有props
  onWebDAVClick={() => setShowWebDAVSettings(true)}
/>

// 4. 渲染设置弹窗
{showWebDAVSettings && (
  <WebDAVSettings
    onClose={() => setShowWebDAVSettings(false)}
    onSyncComplete={async () => {
      // 刷新数据
      const records = await getAllHistory();
      const templates = await getPromptTemplates();
      const tags = await getTags();
      setHistory(records);
      setPromptTemplates(templates);
      setAllTags(tags);
    }}
    historyRecords={history}
    promptTemplates={promptTemplates}
    tags={allTags}
  />
)}
```

### 第三步: 在Header.tsx中添加云图标按钮 (1分钟)

```typescript
// 在Header组件的props接口中添加
interface HeaderProps {
  // ...现有props
  onWebDAVClick: () => void;
}

// 在导入导出按钮旁边添加云按钮
const WebDAVButton = () => (
  <button
    onClick={onWebDAVClick}
    className="p-2 rounded-full text-slate-600 hover:bg-slate-200"
    aria-label="云同步"
  >
    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
    </svg>
  </button>
);

// 在Header返回的JSX中添加
<div className="flex items-center gap-2">
  {onApiKeyClick && <ApiKeyButton />}
  <ImportExportButton />
  <WebDAVButton /> {/* 新增 */}
</div>
```

### 第四步: 用户配置 (1分钟)

1. 点击右上角云图标
2. 填写配置:
   - Worker URL: 第一步部署后的URL
   - WebDAV地址: `https://ajiro.infini-cloud.net/dav/`
   - 用户名和密码: 你的InfiniCLOUD凭证
3. 测试连接 → 保存配置 → 启用同步

### 完成! 🎉

现在可以:
- 点击"上传到云端"备份所有数据
- 点击"从云端拉取"恢复数据

---

## 📚 详细文档

- **完整集成指南**: [WEBDAV_INTEGRATION.md](./WEBDAV_INTEGRATION.md)
- **Worker部署文档**: [worker/README.md](./worker/README.md)
- **更新日志**: [CHANGELOG_WEBDAV.md](./CHANGELOG_WEBDAV.md)

---

## 🔧 故障排查

**测试连接失败?**
- 确认 Worker 已成功部署
- 检查 WebDAV 凭证是否正确
- 查看浏览器控制台错误信息

**同步速度慢?**
- 正常现象,历史记录包含Base64图片数据
- 建议分批同步,或等待未来的增量同步功能

**需要帮助?**
- 查看 [WEBDAV_INTEGRATION.md](./WEBDAV_INTEGRATION.md) 的故障排查章节
- 在GitHub提Issue

---

## 🌟 功能特性

- ✅ **安全** - 凭证加密存储,HTTPS传输
- ✅ **可靠** - 通过Cloudflare Worker绕过CORS限制
- ✅ **完整** - 历史记录、提示词模板、标签全部同步
- ✅ **灵活** - 手动控制同步时机
- ✅ **直观** - 实时进度显示,清晰的错误提示

---

**注意**: 此功能需要部署Cloudflare Worker,需要有Cloudflare账号(免费版即可)。
