/**
 * WebDAV 云存储服务
 *
 * 功能:
 * 1. 测试 WebDAV 连接
 * 2. 上传历史记录到云端
 * 3. 从云端下载历史记录
 * 4. 管理 WebDAV 配置(加密存储)
 * 5. 同步状态管理
 */

import type { WebDAVConfig, WebDAVOperationResult, WebDAVSyncStatus, HistoryRecord, PromptTemplate } from './types';

// LocalStorage 键名
const WEBDAV_CONFIG_KEY = 'image-studio-webdav-config';
const WEBDAV_SYNC_STATUS_KEY = 'image-studio-webdav-sync-status';

/**
 * 简单的 XOR 加密/解密函数
 * 注意: 这只是基础混淆,生产环境建议使用 Web Crypto API
 */
function simpleEncrypt(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result); // Base64 编码
}

function simpleDecrypt(encrypted: string, key: string): string {
  const text = atob(encrypted); // Base64 解码
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

/**
 * 获取加密密钥(基于浏览器指纹)
 */
function getEncryptionKey(): string {
  // 使用 userAgent + 随机字符串作为密钥
  const fingerprint = navigator.userAgent + 'image-studio-2025';
  return fingerprint.slice(0, 32); // 截取前32位
}

/**
 * 保存 WebDAV 配置(加密存储)
 */
export function saveWebDAVConfig(config: WebDAVConfig): void {
  try {
    const key = getEncryptionKey();
    // 加密密码
    const encryptedConfig = {
      ...config,
      password: simpleEncrypt(config.password, key),
    };
    localStorage.setItem(WEBDAV_CONFIG_KEY, JSON.stringify(encryptedConfig));
  } catch (error) {
    console.error('保存 WebDAV 配置失败:', error);
    throw new Error('保存配置失败');
  }
}

/**
 * 获取 WebDAV 配置(解密密码)
 */
export function getWebDAVConfig(): WebDAVConfig | null {
  try {
    const configStr = localStorage.getItem(WEBDAV_CONFIG_KEY);
    if (!configStr) return null;

    const config = JSON.parse(configStr) as WebDAVConfig;
    const key = getEncryptionKey();

    // 解密密码
    return {
      ...config,
      password: simpleDecrypt(config.password, key),
    };
  } catch (error) {
    console.error('读取 WebDAV 配置失败:', error);
    return null;
  }
}

/**
 * 删除 WebDAV 配置
 */
export function clearWebDAVConfig(): void {
  localStorage.removeItem(WEBDAV_CONFIG_KEY);
  localStorage.removeItem(WEBDAV_SYNC_STATUS_KEY);
}

/**
 * 保存同步状态
 */
export function saveSyncStatus(status: WebDAVSyncStatus): void {
  localStorage.setItem(WEBDAV_SYNC_STATUS_KEY, JSON.stringify(status));
}

/**
 * 获取同步状态
 */
export function getSyncStatus(): WebDAVSyncStatus {
  const statusStr = localStorage.getItem(WEBDAV_SYNC_STATUS_KEY);
  if (!statusStr) {
    return {
      lastSyncTime: 0,
      pendingCount: 0,
      isSyncing: false,
    };
  }
  return JSON.parse(statusStr);
}

/**
 * 调用 Cloudflare Worker 代理
 */
async function callWorkerAPI(
  workerUrl: string,
  action: string,
  webdavUrl: string,
  username: string,
  password: string,
  path?: string,
  data?: string
): Promise<WebDAVOperationResult> {
  try {
    const response = await fetch(workerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action,
        webdavUrl,
        username,
        password,
        path,
        data,
      }),
    });

    // 尝试解析 JSON 响应,即使状态码不是 200
    const result = await response.json();

    // 如果响应不成功但有错误信息,返回错误详情
    if (!response.ok) {
      console.error(`Worker API 返回错误 (${response.status}):`, result);
      return {
        success: false,
        error: result.error || result.details || `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return result;
  } catch (error) {
    console.error('Worker API 调用失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
    };
  }
}

/**
 * 测试 WebDAV 连接
 */
export async function testWebDAVConnection(config: WebDAVConfig): Promise<WebDAVOperationResult> {
  return callWorkerAPI(
    config.workerUrl,
    'test',
    config.url,
    config.username,
    config.password
  );
}

/**
 * 确保 WebDAV 目录结构存在
 */
export async function ensureWebDAVStructure(config: WebDAVConfig): Promise<WebDAVOperationResult> {
  // 创建根目录
  const rootResult = await callWorkerAPI(
    config.workerUrl,
    'mkdir',
    config.url,
    config.username,
    config.password,
    'image-studio'
  );

  if (!rootResult.success) {
    return rootResult;
  }

  // 创建子目录
  const subdirs = ['records', 'metadata'];
  for (const subdir of subdirs) {
    const result = await callWorkerAPI(
      config.workerUrl,
      'mkdir',
      config.url,
      config.username,
      config.password,
      `image-studio/${subdir}`
    );

    if (!result.success && !result.message?.includes('已存在')) {
      return result;
    }
  }

  return { success: true, message: '目录结构已就绪' };
}

/**
 * 上传单个历史记录到 WebDAV
 */
export async function uploadHistoryRecord(
  config: WebDAVConfig,
  record: HistoryRecord
): Promise<WebDAVOperationResult> {
  const fileName = `${record.id}.json`;
  const path = `image-studio/records/${fileName}`;

  return callWorkerAPI(
    config.workerUrl,
    'upload',
    config.url,
    config.username,
    config.password,
    path,
    JSON.stringify(record, null, 2)
  );
}

/**
 * 批量上传历史记录
 */
export async function uploadHistoryRecords(
  config: WebDAVConfig,
  records: HistoryRecord[],
  onProgress?: (current: number, total: number) => void
): Promise<WebDAVOperationResult> {
  const results: { success: number; failed: number; errors: string[] } = {
    success: 0,
    failed: 0,
    errors: [],
  };

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const result = await uploadHistoryRecord(config, record);

    if (result.success) {
      results.success++;
    } else {
      results.failed++;
      results.errors.push(`${record.id}: ${result.error}`);
    }

    onProgress?.(i + 1, records.length);
  }

  if (results.failed === 0) {
    return {
      success: true,
      message: `成功上传 ${results.success} 条记录`,
    };
  } else {
    return {
      success: false,
      error: `上传完成: ${results.success} 成功, ${results.failed} 失败`,
      data: results,
    };
  }
}

/**
 * 从 WebDAV 下载单个历史记录
 */
export async function downloadHistoryRecord(
  config: WebDAVConfig,
  recordId: string
): Promise<WebDAVOperationResult> {
  const fileName = `${recordId}.json`;
  const path = `image-studio/records/${fileName}`;

  const result = await callWorkerAPI(
    config.workerUrl,
    'download',
    config.url,
    config.username,
    config.password,
    path
  );

  if (result.success && result.data) {
    try {
      const record = JSON.parse(result.data) as HistoryRecord;
      return { success: true, data: record };
    } catch (error) {
      return { success: false, error: 'JSON 解析失败' };
    }
  }

  return result;
}

/**
 * 列出 WebDAV 目录中的所有记录
 */
export async function listWebDAVRecords(config: WebDAVConfig): Promise<WebDAVOperationResult> {
  const result = await callWorkerAPI(
    config.workerUrl,
    'list',
    config.url,
    config.username,
    config.password,
    'image-studio/records/'
  );

  if (!result.success || !result.data) {
    return result;
  }

  // 解析 WebDAV XML 响应
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(result.data, 'text/xml');
    const responses = xmlDoc.getElementsByTagName('D:response');

    const fileNames: string[] = [];
    for (let i = 0; i < responses.length; i++) {
      const href = responses[i].getElementsByTagName('D:href')[0]?.textContent;
      if (href && href.endsWith('.json')) {
        const fileName = href.split('/').pop();
        if (fileName) {
          fileNames.push(fileName.replace('.json', ''));
        }
      }
    }

    return {
      success: true,
      data: fileNames, // 返回记录 ID 数组
    };
  } catch (error) {
    return {
      success: false,
      error: 'XML 解析失败',
    };
  }
}

/**
 * 从 WebDAV 下载所有历史记录
 */
export async function downloadAllHistoryRecords(
  config: WebDAVConfig,
  onProgress?: (current: number, total: number) => void
): Promise<WebDAVOperationResult> {
  // 1. 列出所有记录
  const listResult = await listWebDAVRecords(config);
  if (!listResult.success || !listResult.data) {
    return listResult;
  }

  const recordIds = listResult.data as string[];
  const records: HistoryRecord[] = [];
  const errors: string[] = [];

  // 2. 逐个下载
  for (let i = 0; i < recordIds.length; i++) {
    const recordId = recordIds[i];
    const result = await downloadHistoryRecord(config, recordId);

    if (result.success && result.data) {
      records.push(result.data as HistoryRecord);
    } else {
      errors.push(`${recordId}: ${result.error}`);
    }

    onProgress?.(i + 1, recordIds.length);
  }

  return {
    success: true,
    data: records,
    error: errors.length > 0 ? `部分下载失败: ${errors.join(', ')}` : undefined,
  };
}

/**
 * 上传提示词模板到 WebDAV
 */
export async function uploadPromptTemplates(
  config: WebDAVConfig,
  templates: PromptTemplate[]
): Promise<WebDAVOperationResult> {
  const path = 'image-studio/metadata/prompt-templates.json';

  return callWorkerAPI(
    config.workerUrl,
    'upload',
    config.url,
    config.username,
    config.password,
    path,
    JSON.stringify(templates, null, 2)
  );
}

/**
 * 从 WebDAV 下载提示词模板
 */
export async function downloadPromptTemplates(
  config: WebDAVConfig
): Promise<WebDAVOperationResult> {
  const path = 'image-studio/metadata/prompt-templates.json';

  const result = await callWorkerAPI(
    config.workerUrl,
    'download',
    config.url,
    config.username,
    config.password,
    path
  );

  if (result.success && result.data) {
    try {
      const templates = JSON.parse(result.data) as PromptTemplate[];
      return { success: true, data: templates };
    } catch (error) {
      return { success: false, error: 'JSON 解析失败' };
    }
  }

  return result;
}

/**
 * 上传标签列表到 WebDAV
 */
export async function uploadTags(
  config: WebDAVConfig,
  tags: string[]
): Promise<WebDAVOperationResult> {
  const path = 'image-studio/metadata/tags.json';

  return callWorkerAPI(
    config.workerUrl,
    'upload',
    config.url,
    config.username,
    config.password,
    path,
    JSON.stringify(tags, null, 2)
  );
}

/**
 * 从 WebDAV 下载标签列表
 */
export async function downloadTags(config: WebDAVConfig): Promise<WebDAVOperationResult> {
  const path = 'image-studio/metadata/tags.json';

  const result = await callWorkerAPI(
    config.workerUrl,
    'download',
    config.url,
    config.username,
    config.password,
    path
  );

  if (result.success && result.data) {
    try {
      const tags = JSON.parse(result.data) as string[];
      return { success: true, data: tags };
    } catch (error) {
      return { success: false, error: 'JSON 解析失败' };
    }
  }

  return result;
}

/**
 * 完整同步(上传所有数据)
 */
export async function syncToCloud(
  config: WebDAVConfig,
  records: HistoryRecord[],
  templates: PromptTemplate[],
  tags: string[],
  onProgress?: (stage: string, current: number, total: number) => void
): Promise<WebDAVOperationResult> {
  // 1. 确保目录结构
  onProgress?.('初始化目录结构', 0, 4);
  const structureResult = await ensureWebDAVStructure(config);
  if (!structureResult.success) {
    return structureResult;
  }

  // 2. 上传历史记录
  onProgress?.('上传历史记录', 1, 4);
  const recordsResult = await uploadHistoryRecords(config, records, (current, total) => {
    onProgress?.(`上传历史记录 (${current}/${total})`, 1, 4);
  });

  // 3. 上传提示词模板
  onProgress?.('上传提示词模板', 2, 4);
  await uploadPromptTemplates(config, templates);

  // 4. 上传标签
  onProgress?.('上传标签', 3, 4);
  await uploadTags(config, tags);

  onProgress?.('同步完成', 4, 4);

  // 更新同步状态
  saveSyncStatus({
    lastSyncTime: Date.now(),
    pendingCount: 0,
    isSyncing: false,
  });

  return {
    success: recordsResult.success,
    message: recordsResult.message,
    error: recordsResult.error,
  };
}

/**
 * 从云端拉取所有数据
 */
export async function syncFromCloud(
  config: WebDAVConfig,
  onProgress?: (stage: string, current: number, total: number) => void
): Promise<WebDAVOperationResult> {
  // 1. 下载历史记录
  onProgress?.('下载历史记录', 0, 3);
  const recordsResult = await downloadAllHistoryRecords(config, (current, total) => {
    onProgress?.(`下载历史记录 (${current}/${total})`, 0, 3);
  });

  // 2. 下载提示词模板
  onProgress?.('下载提示词模板', 1, 3);
  const templatesResult = await downloadPromptTemplates(config);

  // 3. 下载标签
  onProgress?.('下载标签', 2, 3);
  const tagsResult = await downloadTags(config);

  onProgress?.('同步完成', 3, 3);

  return {
    success: recordsResult.success,
    data: {
      records: recordsResult.data || [],
      templates: templatesResult.data || [],
      tags: tagsResult.data || [],
    },
    error: recordsResult.error || templatesResult.error || tagsResult.error,
  };
}
