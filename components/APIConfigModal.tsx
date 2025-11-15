/**
 * API配置模态框组件
 *
 * 功能:
 * 1. 选择API Provider (Gemini/OpenAI)
 * 2. 输入配置信息
 * 3. 测试连接
 * 4. 保存配置
 * 5. 获取可用模型列表
 */

import React, { useState, useEffect } from 'react';
import type { APIConfig, APIProviderType, APITestResult, ModelsListResult, ModelInfo } from '../types';
import {
  getAPIConfig,
  saveAPIConfig,
  clearAPIConfig,
  testAPIConnection,
  getDefaultConfig,
  getAPIModels,
} from '../services/apiConfigService';

interface APIConfigModalProps {
  onClose: () => void;
  onSaveComplete?: () => void;
}

export const APIConfigModal: React.FC<APIConfigModalProps> = ({ onClose, onSaveComplete }) => {
  // 配置状态
  const [config, setConfig] = useState<APIConfig>(() => {
    const saved = getAPIConfig();
    return saved || getDefaultConfig('gemini');
  });

  // UI 状态
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<APITestResult | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);

  // 模型列表状态
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelsResult, setModelsResult] = useState<ModelsListResult | null>(null);
  const [showModels, setShowModels] = useState(false);
  const [modelSelectionMessage, setModelSelectionMessage] = useState<string | null>(null);

  // 处理输入变化
  const handleInputChange = (field: keyof APIConfig, value: string | boolean | APIProviderType) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setTestResult(null); // 清除测试结果
    setModelsResult(null); // 清除模型列表
  };

  // 切换Provider
  const handleProviderChange = (provider: APIProviderType) => {
    const defaultConfig = getDefaultConfig(provider);
    setConfig({
      ...defaultConfig,
      enabled: config.enabled, // 保持启用状态
    });
    setTestResult(null);
    setModelsResult(null); // 清除模型列表
    setModelSelectionMessage(null);
  };

  const handleModelSelect = (modelId: string, type: 'image' | 'text') => {
    setConfig(prev => ({
      ...prev,
      imageModel: type === 'image' ? modelId : prev.imageModel,
      textModel: type === 'text' ? modelId : prev.textModel,
    }));
    setModelSelectionMessage(`已将 ${modelId} 设为${type === 'image' ? '图像' : '文本'}模型`);
  };

  // 测试连接
  const handleTestConnection = async () => {
    if (!config.apiKey || !config.baseUrl) {
      setTestResult({ success: false, error: '请填写完整的配置信息', provider: config.provider });
      return;
    }

    setIsTestingConnection(true);
    setTestResult(null);

    const result = await testAPIConnection(config);

    setIsTestingConnection(false);
    setTestResult(result);
  };

  // 获取模型列表
  const handleGetModels = async () => {
    if (!config.apiKey || !config.baseUrl) {
      setModelsResult({ success: false, error: '请先填写API密钥和基础URL' });
      return;
    }

    setIsLoadingModels(true);
    setModelsResult(null);

    const result = await getAPIModels(config);

    setIsLoadingModels(false);
    setModelsResult(result);
    if (result.success) {
      setShowModels(true);
    }
  };

  // 保存配置
  const handleSaveConfig = () => {
    if (!testResult?.success) {
      alert('请先测试连接成功后再保存');
      return;
    }

    saveAPIConfig(config);
    alert('配置已保存!');
    onSaveComplete?.();
  };

  // 清除配置
  const handleClearConfig = () => {
    if (confirm('确定要清除API配置吗? 将恢复为默认Gemini配置。')) {
      clearAPIConfig();
      setConfig(getDefaultConfig('gemini'));
      setTestResult(null);
      alert('配置已清除');
      onSaveComplete?.();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* 头部 */}
        <div className="sticky top-0 bg-gradient-to-r from-purple-500 to-indigo-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div>
                <h2 className="text-2xl font-bold">API 配置</h2>
                <p className="text-sm text-purple-100">配置您的AI服务提供商</p>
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

          {config.provider === 'openai' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  图像模型 ID
                </label>
                <input
                  type="text"
                  value={config.imageModel || ''}
                  onChange={(e) => handleInputChange('imageModel', e.target.value)}
                  placeholder="dall-e-3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  发送到 `/images/generations` 时使用的模型 ID，例如 DuckCoding 需填写 `gemini-2.5-flash-image`
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  文本/脚本模型 ID
                </label>
                <input
                  type="text"
                  value={config.textModel || ''}
                  onChange={(e) => handleInputChange('textModel', e.target.value)}
                  placeholder="gpt-4o"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="mt-1 text-xs text-gray-500">
                  用于脚本/提示词生成的聊天模型 ID（可根据中转站提供的名称填写）
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 内容区域 */}
        <div className="p-6 space-y-6">
          {/* Provider 选择 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              选择 API 提供商 *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleProviderChange('gemini')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  config.provider === 'gemini'
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    config.provider === 'gemini' ? 'border-purple-500 bg-purple-500' : 'border-gray-300'
                  }`}>
                    {config.provider === 'gemini' && (
                      <div className="w-2 h-2 m-auto mt-0.5 bg-white rounded-full" />
                    )}
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">Google Gemini</div>
                    <div className="text-xs text-gray-500">默认提供商</div>
                  </div>
                </div>
              </button>

              <button
                onClick={() => handleProviderChange('openai')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  config.provider === 'openai'
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded-full border-2 ${
                    config.provider === 'openai' ? 'border-purple-500 bg-purple-500' : 'border-gray-300'
                  }`}>
                    {config.provider === 'openai' && (
                      <div className="w-2 h-2 m-auto mt-0.5 bg-white rounded-full" />
                    )}
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900">OpenAI</div>
                    <div className="text-xs text-gray-500">OpenAI 官方或兼容接口</div>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {(config.imageModel || config.textModel) && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 space-y-1">
              <div className="text-xs text-gray-500">当前模型选择</div>
              <div className="text-sm text-gray-800">
                图像模型: <span className="font-semibold">{config.imageModel || '未设置'}</span>
              </div>
              <div className="text-sm text-gray-800">
                文本/脚本模型: <span className="font-semibold">{config.textModel || '未设置'}</span>
              </div>
            </div>
          )}

          {/* 配置名称 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              配置名称 *
            </label>
            <input
              type="text"
              value={config.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              placeholder="例如: 我的中转站"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* API 基础URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API 基础 URL *
            </label>
            <input
              type="url"
              value={config.baseUrl}
              onChange={(e) => handleInputChange('baseUrl', e.target.value)}
              placeholder={config.provider === 'openai' ? 'https://api.openai.com/v1' : 'https://yunwu.ai'}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">
              {config.provider === 'openai'
                ? 'OpenAI 兼容接口地址 (例如 https://api.openai.com/v1)'
                : 'Gemini API 地址 (例如 https://yunwu.ai)'}
            </p>
          </div>

          {/* API Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API 密钥 *
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={config.apiKey}
                onChange={(e) => handleInputChange('apiKey', e.target.value)}
                placeholder="sk-..."
                className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                type="button"
              >
                {showApiKey ? '🙈' : '👁️'}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              密钥将加密存储在本地浏览器中
            </p>
          </div>

          {/* 启用开关 */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <span className="text-sm font-medium text-gray-700">启用此配置</span>
            <button
              onClick={() => handleInputChange('enabled', !config.enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                config.enabled ? 'bg-purple-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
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
                  {testResult.message || testResult.error}
                </span>
              </div>
            </div>
          )}

          {/* 获取模型列表按钮 */}
          <div>
            <button
              onClick={handleGetModels}
              disabled={isLoadingModels}
              className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              {isLoadingModels ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  加载中...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  获取可用模型列表
                </>
              )}
            </button>
          </div>

          {/* 模型列表显示 */}
          {modelsResult && (
            <div className={`p-4 rounded-lg border ${modelsResult.success ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'}`}>
              {modelsResult.success && modelsResult.models ? (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-blue-900">
                      找到 {modelsResult.models.length} 个可用模型
                    </span>
                    <button
                      onClick={() => setShowModels(!showModels)}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      {showModels ? '收起' : '展开'}
                    </button>
                  </div>
                  {showModels && (
                    <div className="mt-3 max-h-60 overflow-y-auto space-y-2">
                      {modelsResult.models.map((model) => (
                        <div
                          key={model.id}
                          className="p-2 bg-white rounded border border-blue-100 hover:border-blue-300 transition-colors"
                        >
                          <div className="font-medium text-sm text-gray-900">{model.id}</div>
                          {model.description && (
                            <div className="text-xs text-gray-600 mt-1">{model.description}</div>
                          )}
                          {model.capabilities && model.capabilities.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {model.capabilities.map((cap) => (
                                <span
                                  key={cap}
                                  className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded"
                                >
                                  {cap}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => handleModelSelect(model.id, 'image')}
                              className={`text-xs px-3 py-1 rounded border ${
                                config.imageModel === model.id
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'border-purple-200 text-purple-700 hover:bg-purple-50'
                              }`}
                            >
                              设为图像模型
                            </button>
                            <button
                              type="button"
                              onClick={() => handleModelSelect(model.id, 'text')}
                              className={`text-xs px-3 py-1 rounded border ${
                                config.textModel === model.id
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'border-indigo-200 text-indigo-700 hover:bg-indigo-50'
                              }`}
                            >
                              设为文本模型
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {modelSelectionMessage && (
                    <div className="mt-3 text-sm text-blue-800 bg-blue-100 border border-blue-200 rounded px-3 py-2">
                      {modelSelectionMessage}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-2xl">❌</span>
                  <span className="text-sm font-medium text-red-800">{modelsResult.error}</span>
                </div>
              )}
            </div>
          )}

          {/* 按钮组 */}
          <div className="grid grid-cols-2 gap-3">
            {/* 测试连接 */}
            <button
              onClick={handleTestConnection}
              disabled={isTestingConnection}
              className="px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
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
              disabled={!testResult?.success}
              className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              保存配置
            </button>
          </div>

          {/* 危险操作 */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleClearConfig}
              className="w-full px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              清除配置
            </button>
          </div>

          {/* 帮助说明 */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <h3 className="text-sm font-semibold text-amber-900 mb-2">📝 使用说明</h3>
            <ul className="text-xs text-amber-800 space-y-1">
              <li>1. 选择您的API提供商(Gemini或OpenAI)</li>
              <li>2. 填写API基础URL和密钥</li>
              <li>3. 点击"测试连接"确认配置正确</li>
              <li>4. 测试成功后点击"保存配置"</li>
              <li>5. 启用配置后,所有AI功能将使用此API</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
