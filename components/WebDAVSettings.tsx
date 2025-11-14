/**
 * WebDAV 云同步配置组件
 *
 * 功能:
 * 1. 配置 WebDAV 服务器信息
 * 2. 测试连接
 * 3. 手动同步到云端
 * 4. 从云端拉取数据
 * 5. 显示同步状态
 */

import React, { useState, useEffect } from 'react';
import type { WebDAVConfig, WebDAVSyncStatus, HistoryRecord, PromptTemplate } from '../types';
import {
  getWebDAVConfig,
  saveWebDAVConfig,
  clearWebDAVConfig,
  testWebDAVConnection,
  getSyncStatus,
  saveSyncStatus,
  syncToCloud,
  syncFromCloud,
} from '../services/webdavService';

interface WebDAVSettingsProps {
  onClose: () => void;
  onSyncComplete?: () => void; // 同步完成后的回调
  historyRecords: HistoryRecord[]; // 历史记录数据
  promptTemplates: PromptTemplate[]; // 提示词模板数据
  tags: string[]; // 标签数据
}

export const WebDAVSettings: React.FC<WebDAVSettingsProps> = ({
  onClose,
  onSyncComplete,
  historyRecords,
  promptTemplates,
  tags
}) => {
  // 配置状态
  const [config, setConfig] = useState<WebDAVConfig>({
    url: 'https://ajiro.infini-cloud.net/dav/',
    username: '',
    password: '',
    enabled: false,
    workerUrl: '', // 用户需要填写部署后的 Worker URL
  });

  // UI 状态
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ stage: string; current: number; total: number } | null>(null);
  const [syncStatus, setSyncStatus] = useState<WebDAVSyncStatus>(getSyncStatus());
  const [showPassword, setShowPassword] = useState(false);

  // 加载已保存的配置
  useEffect(() => {
    const savedConfig = getWebDAVConfig();
    if (savedConfig) {
      setConfig(savedConfig);
    }
  }, []);

  // 处理输入变化
  const handleInputChange = (field: keyof WebDAVConfig, value: string | boolean) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setTestResult(null); // 清除测试结果
  };

  // 测试连接
  const handleTestConnection = async () => {
    if (!config.workerUrl || !config.url || !config.username || !config.password) {
      setTestResult({ success: false, message: '请填写完整的配置信息' });
      return;
    }

    setIsTestingConnection(true);
    setTestResult(null);

    const result = await testWebDAVConnection(config);

    setIsTestingConnection(false);
    setTestResult({
      success: result.success,
      message: result.success ? result.message || '连接成功!' : result.error || '连接失败',
    });
  };

  // 保存配置
  const handleSaveConfig = () => {
    if (!testResult?.success) {
      alert('请先测试连接成功后再保存');
      return;
    }

    saveWebDAVConfig(config);
    alert('配置已保存!');
  };

  // 清除配置
  const handleClearConfig = () => {
    if (confirm('确定要清除 WebDAV 配置吗?')) {
      clearWebDAVConfig();
      setConfig({
        url: 'https://ajiro.infini-cloud.net/dav/',
        username: '',
        password: '',
        enabled: false,
        workerUrl: '',
      });
      setTestResult(null);
      setSyncStatus({ lastSyncTime: 0, pendingCount: 0, isSyncing: false });
      alert('配置已清除');
    }
  };

  // 同步到云端
  const handleSyncToCloud = async () => {
    if (!testResult?.success) {
      alert('请先测试连接成功');
      return;
    }

    if (confirm('确定要将所有数据同步到云端吗? 这可能需要一些时间。')) {
      setIsSyncing(true);
      setSyncProgress({ stage: '准备中...', current: 0, total: 1 });

      // 使用从 props 传入的数据
      const result = await syncToCloud(
        config,
        historyRecords, // 从 props 获取
        promptTemplates, // 从 props 获取
        tags, // 从 props 获取
        (stage, current, total) => {
          setSyncProgress({ stage, current, total });
        }
      );

      setIsSyncing(false);
      setSyncProgress(null);

      if (result.success) {
        const newStatus: WebDAVSyncStatus = {
          lastSyncTime: Date.now(),
          pendingCount: 0,
          isSyncing: false,
        };
        saveSyncStatus(newStatus);
        setSyncStatus(newStatus);
        alert('同步到云端成功!');
        onSyncComplete?.();
      } else {
        alert(`同步失败: ${result.error}`);
      }
    }
  };

  // 从云端拉取
  const handleSyncFromCloud = async () => {
    if (!testResult?.success) {
      alert('请先测试连接成功');
      return;
    }

    if (
      confirm(
        '确定要从云端拉取数据吗? 这将覆盖本地数据! 建议先导出备份。'
      )
    ) {
      setIsSyncing(true);
      setSyncProgress({ stage: '准备中...', current: 0, total: 1 });

      const result = await syncFromCloud(config, (stage, current, total) => {
        setSyncProgress({ stage, current, total });
      });

      setIsSyncing(false);
      setSyncProgress(null);

      if (result.success) {
        alert('从云端拉取成功! 请刷新页面查看数据。');
        onSyncComplete?.();
      } else {
        alert(`拉取失败: ${result.error}`);
      }
    }
  };

  // 格式化时间
  const formatTime = (timestamp: number): string => {
    if (!timestamp) return '从未同步';
    const date = new Date(timestamp);
    const now = Date.now();
    const diff = now - timestamp;

    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
    return date.toLocaleString('zh-CN');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* 头部 */}
        <div className="sticky top-0 bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
              <div>
                <h2 className="text-2xl font-bold">WebDAV 云同步</h2>
                <p className="text-sm text-indigo-100">将数据备份到日本云存储</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/20 transition-colors"
              aria-label="关闭"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* 内容区域 */}
        <div className="p-6 space-y-6">
          {/* 同步状态卡片 */}
          {config.enabled && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-indigo-200">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-indigo-900">同步状态</span>
                <span className={`text-xs px-2 py-1 rounded-full ${config.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                  {config.enabled ? '已启用' : '未启用'}
                </span>
              </div>
              <div className="text-sm text-indigo-700">
                最后同步: {formatTime(syncStatus.lastSyncTime)}
              </div>
            </div>
          )}

          {/* 配置表单 */}
          <div className="space-y-4">
            {/* Worker URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cloudflare Worker URL *
              </label>
              <input
                type="url"
                value={config.workerUrl}
                onChange={(e) => handleInputChange('workerUrl', e.target.value)}
                placeholder="https://your-worker.workers.dev"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="mt-1 text-xs text-gray-500">
                部署 Worker 后的 URL (见 worker/README.md)
              </p>
            </div>

            {/* WebDAV URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WebDAV 服务器地址 *
              </label>
              <input
                type="url"
                value={config.url}
                onChange={(e) => handleInputChange('url', e.target.value)}
                placeholder="https://ajiro.infini-cloud.net/dav/"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* 用户名 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                用户名 *
              </label>
              <input
                type="text"
                value={config.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                placeholder="your-username"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* 密码 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码 *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={config.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="your-password"
                  className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  type="button"
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                密码将加密存储在本地浏览器中
              </p>
            </div>

            {/* 启用同步开关 */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">启用云同步</span>
              <button
                onClick={() => handleInputChange('enabled', !config.enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.enabled ? 'bg-indigo-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    config.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 测试结果 */}
          {testResult && (
            <div
              className={`p-4 rounded-lg ${
                testResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {testResult.success ? (
                  <span className="text-2xl">✅</span>
                ) : (
                  <span className="text-2xl">❌</span>
                )}
                <span className={`text-sm font-medium ${testResult.success ? 'text-green-800' : 'text-red-800'}`}>
                  {testResult.message}
                </span>
              </div>
            </div>
          )}

          {/* 同步进度 */}
          {syncProgress && (
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600"></div>
                <span className="text-sm font-medium text-indigo-900">{syncProgress.stage}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* 按钮组 */}
          <div className="grid grid-cols-2 gap-3">
            {/* 测试连接 */}
            <button
              onClick={handleTestConnection}
              disabled={isTestingConnection || isSyncing}
              className="px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              {isTestingConnection ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  测试中...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  测试连接
                </>
              )}
            </button>

            {/* 保存配置 */}
            <button
              onClick={handleSaveConfig}
              disabled={!testResult?.success || isSyncing}
              className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              保存配置
            </button>

            {/* 同步到云端 */}
            <button
              onClick={handleSyncToCloud}
              disabled={!config.enabled || isSyncing}
              className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              {isSyncing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  同步中...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  上传到云端
                </>
              )}
            </button>

            {/* 从云端拉取 */}
            <button
              onClick={handleSyncFromCloud}
              disabled={!config.enabled || isSyncing}
              className="px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
              </svg>
              从云端拉取
            </button>
          </div>

          {/* 危险操作 */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleClearConfig}
              disabled={isSyncing}
              className="w-full px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              清除配置
            </button>
          </div>

          {/* 帮助说明 */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <h3 className="text-sm font-semibold text-amber-900 mb-2">📝 使用说明</h3>
            <ul className="text-xs text-amber-800 space-y-1">
              <li>1. 先部署 Cloudflare Worker (见 worker/README.md)</li>
              <li>2. 填写 Worker URL 和 WebDAV 凭证</li>
              <li>3. 点击"测试连接"确认配置正确</li>
              <li>4. 保存配置并启用云同步</li>
              <li>5. 使用"上传到云端"备份数据</li>
              <li>6. 跨设备时使用"从云端拉取"恢复数据</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
