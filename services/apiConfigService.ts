/**
 * API配置服务
 *
 * 功能:
 * 1. 管理API配置(Gemini/OpenAI)
 * 2. 加密存储API密钥
 * 3. 测试API连接
 * 4. 配置的读取和保存
 * 5. 获取可用模型列表
 */

import type { APIConfig, APIProviderType, APITestResult, ModelsListResult, ModelInfo } from '../types';

// LocalStorage 键名
const API_CONFIG_KEY = 'image-studio-api-config';

// 默认配置
const DEFAULT_GEMINI_CONFIG: APIConfig = {
  provider: 'gemini',
  name: 'Gemini (默认)',
  baseUrl: 'https://yunwu.ai',
  apiKey: '',
  enabled: true,
  imageModel: 'gemini-2.5-flash-image',
  textModel: 'gemini-2.5-flash',
};

const DEFAULT_OPENAI_CONFIG: APIConfig = {
  provider: 'openai',
  name: 'OpenAI',
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  enabled: false,
  imageModel: 'dall-e-3',
  textModel: 'gpt-4o',
};

/**
 * 简单的 XOR 加密函数
 * 参考 webdavService.ts 的加密方式
 */
function simpleEncrypt(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result); // Base64 编码
}

/**
 * 简单的 XOR 解密函数
 */
function simpleDecrypt(encrypted: string, key: string): string {
  try {
    const text = atob(encrypted); // Base64 解码
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  } catch (error) {
    console.error('解密失败:', error);
    return '';
  }
}

/**
 * 获取加密密钥(基于浏览器指纹)
 */
function getEncryptionKey(): string {
  const fingerprint = navigator.userAgent + 'image-studio-api-2025';
  return fingerprint.slice(0, 32);
}

/**
 * 保存API配置(加密存储)
 */
export function saveAPIConfig(config: APIConfig): void {
  try {
    const key = getEncryptionKey();
    // 加密API密钥
    const encryptedConfig = {
      ...config,
      apiKey: simpleEncrypt(config.apiKey, key),
    };
    localStorage.setItem(API_CONFIG_KEY, JSON.stringify(encryptedConfig));
  } catch (error) {
    console.error('保存API配置失败:', error);
    throw new Error('保存配置失败');
  }
}

/**
 * 获取API配置(解密密钥)
 */
export function getAPIConfig(): APIConfig | null {
  try {
    const configStr = localStorage.getItem(API_CONFIG_KEY);
    if (!configStr) return null;

    const config = JSON.parse(configStr) as APIConfig;
    const key = getEncryptionKey();

    // 解密API密钥
    const decryptedKey = simpleDecrypt(config.apiKey, key);
    const defaults = getDefaultConfig(config.provider || 'gemini');

    return {
      ...defaults,
      ...config,
      apiKey: decryptedKey,
    };
  } catch (error) {
    console.error('读取API配置失败:', error);
    return null;
  }
}

/**
 * 删除API配置
 */
export function clearAPIConfig(): void {
  localStorage.removeItem(API_CONFIG_KEY);
}

/**
 * 获取默认配置
 */
export function getDefaultConfig(provider: APIProviderType): APIConfig {
  return provider === 'gemini'
    ? { ...DEFAULT_GEMINI_CONFIG }
    : { ...DEFAULT_OPENAI_CONFIG };
}

/**
 * 测试Gemini API连接
 */
async function testGeminiConnection(baseUrl: string, apiKey: string): Promise<APITestResult> {
  try {
    // 使用简单的模型列表请求测试连接
    const response = await fetch(`${baseUrl}/v1beta/models`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
      },
    });

    if (response.ok) {
      return {
        success: true,
        message: 'Gemini API连接成功!',
        provider: 'gemini',
      };
    } else {
      const error = await response.text();
      return {
        success: false,
        error: `连接失败: ${response.status} - ${error}`,
        provider: 'gemini',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
      provider: 'gemini',
    };
  }
}

/**
 * 测试OpenAI API连接
 */
async function testOpenAIConnection(baseUrl: string, apiKey: string): Promise<APITestResult> {
  try {
    // 使用模型列表请求测试连接
    const response = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        success: true,
        message: `OpenAI API连接成功! 可用模型数: ${data.data?.length || 0}`,
        provider: 'openai',
      };
    } else {
      const error = await response.json();
      return {
        success: false,
        error: `连接失败: ${response.status} - ${error.error?.message || response.statusText}`,
        provider: 'openai',
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
      provider: 'openai',
    };
  }
}

/**
 * 测试API连接
 */
export async function testAPIConnection(config: APIConfig): Promise<APITestResult> {
  if (!config.apiKey) {
    return {
      success: false,
      error: '请输入API密钥',
      provider: config.provider,
    };
  }

  if (!config.baseUrl) {
    return {
      success: false,
      error: '请输入API基础URL',
      provider: config.provider,
    };
  }

  if (config.provider === 'gemini') {
    return testGeminiConnection(config.baseUrl, config.apiKey);
  }

  return testOpenAIConnection(config.baseUrl, config.apiKey);
}

/**
 * 获取当前激活的API配置
 * 优先返回已保存的配置,否则返回默认Gemini配置
 */
export function getActiveAPIConfig(): APIConfig {
  const saved = getAPIConfig();
  if (saved && saved.enabled) {
    return saved;
  }
  // 返回默认Gemini配置
  return { ...DEFAULT_GEMINI_CONFIG };
}

/**
 * 获取Gemini模型列表
 */
async function getGeminiModels(baseUrl: string, apiKey: string): Promise<ModelsListResult> {
  try {
    const response = await fetch(`${baseUrl}/v1beta/models`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': apiKey,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const models: ModelInfo[] = (data.models || []).map((model: any) => ({
        id: model.name?.replace('models/', '') || model.name,
        name: model.displayName || model.name,
        description: model.description,
        capabilities: model.supportedGenerationMethods || [],
      }));

      return {
        success: true,
        models,
      };
    } else {
      const error = await response.text();
      return {
        success: false,
        error: `获取模型列表失败: ${response.status} - ${error}`,
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
    };
  }
}

/**
 * 获取OpenAI模型列表
 */
async function getOpenAIModels(baseUrl: string, apiKey: string): Promise<ModelsListResult> {
  try {
    const response = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      const models: ModelInfo[] = (data.data || []).map((model: any) => ({
        id: model.id,
        name: model.id,
        description: `Owner: ${model.owned_by}`,
        created: model.created,
        owned_by: model.owned_by,
      }));

      return {
        success: true,
        models,
      };
    } else {
      const error = await response.json();
      return {
        success: false,
        error: `获取模型列表失败: ${response.status} - ${error.error?.message || response.statusText}`,
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '网络请求失败',
    };
  }
}

/**
 * 获取API模型列表
 */
export async function getAPIModels(config: APIConfig): Promise<ModelsListResult> {
  if (!config.apiKey) {
    return {
      success: false,
      error: '请输入API密钥',
    };
  }

  if (!config.baseUrl) {
    return {
      success: false,
      error: '请输入API基础URL',
    };
  }

  if (config.provider === 'gemini') {
    return getGeminiModels(config.baseUrl, config.apiKey);
  } else {
    return getOpenAIModels(config.baseUrl, config.apiKey);
  }
}
