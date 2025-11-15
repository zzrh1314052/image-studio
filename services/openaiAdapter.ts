/**
 * OpenAI API适配器服务
 *
 * 功能:
 * 1. 适配OpenAI API格式到项目内部格式
 * 2. 支持图像生成 (DALL-E 3)
 * 3. 支持文本生成 (GPT-4)
 * 4. 请求/响应格式转换
 */

import type { AspectRatio, InspirationStrength } from '../types';

/**
 * OpenAI图像生成请求
 */
interface OpenAIImageGenerationRequest {
  model: string;
  prompt: string;
  n?: number;
  size?: string;
  quality?: 'standard' | 'hd';
  style?: 'vivid' | 'natural';
}

/**
 * OpenAI图像生成响应
 */
interface OpenAIImageGenerationResponse {
  created: number;
  data: Array<{
    url?: string;
    b64_json?: string;
    revised_prompt?: string;
  }>;
}

/**
 * OpenAI文本生成请求
 */
interface OpenAIChatCompletionRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  max_tokens?: number;
}

/**
 * OpenAI文本生成响应
 */
interface OpenAIChatCompletionResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
}

/**
 * 宽高比转换为OpenAI size格式
 */
function aspectRatioToSize(aspectRatio: AspectRatio): string {
  const sizeMap: Record<AspectRatio, string> = {
    '1:1': '1024x1024',
    '16:9': '1792x1024',
    '9:16': '1024x1792',
    '4:3': '1024x1024', // DALL-E不支持4:3,使用1:1替代
    '3:4': '1024x1024', // DALL-E不支持3:4,使用1:1替代
  };
  return sizeMap[aspectRatio] || '1024x1024';
}

/**
 * 下载图片并转换为Base64
 */
async function downloadImageAsBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('下载图片失败:', error);
    throw new Error('图片下载失败');
  }
}

/**
 * 使用OpenAI生成图像
 */
export async function generateImageWithOpenAI(
  prompt: string,
  baseUrl: string,
  apiKey: string,
  numberOfImages: number = 1,
  aspectRatio: AspectRatio = '1:1',
  quality: 'standard' | 'hd' = 'standard',
  model: string = 'dall-e-3'
): Promise<string[]> {
  const size = aspectRatioToSize(aspectRatio);

  const requestBody: OpenAIImageGenerationRequest = {
    model,
    prompt,
    n: Math.min(numberOfImages, 1), // DALL-E 3 每次只能生成1张
    size,
    quality,
    style: 'vivid',
  };

  try {
    const response = await fetch(`${baseUrl}/images/generations`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data: OpenAIImageGenerationResponse = await response.json();

    // 将URL转换为Base64
    const images: string[] = [];
    for (const item of data.data) {
      if (item.url) {
        const base64 = await downloadImageAsBase64(item.url);
        images.push(base64);
      } else if (item.b64_json) {
        images.push(`data:image/png;base64,${item.b64_json}`);
      }
    }

    // 如果需要多张图片,多次调用
    if (numberOfImages > 1) {
      for (let i = 1; i < numberOfImages; i++) {
        const extraResponse = await fetch(`${baseUrl}/images/generations`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        });

        if (extraResponse.ok) {
          const extraData: OpenAIImageGenerationResponse = await extraResponse.json();
          for (const item of extraData.data) {
            if (item.url) {
              const base64 = await downloadImageAsBase64(item.url);
              images.push(base64);
            } else if (item.b64_json) {
              images.push(`data:image/png;base64,${item.b64_json}`);
            }
          }
        }
      }
    }

    return images;
  } catch (error) {
    console.error('OpenAI图像生成失败:', error);
    throw error instanceof Error ? error : new Error('图像生成失败');
  }
}

/**
 * 使用OpenAI生成文本
 */
export async function generateTextWithOpenAI(
  prompt: string,
  baseUrl: string,
  apiKey: string,
  systemPrompt?: string,
  model: string = 'gpt-4o'
): Promise<string> {
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];

  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }

  messages.push({ role: 'user', content: prompt });

  const requestBody: OpenAIChatCompletionRequest = {
    model,
    messages,
    temperature: 0.7,
  };

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    const data: OpenAIChatCompletionResponse = await response.json();

    if (!data.choices || data.choices.length === 0) {
      throw new Error('OpenAI返回了空响应');
    }

    return data.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI文本生成失败:', error);
    throw error instanceof Error ? error : new Error('文本生成失败');
  }
}

/**
 * 生成带JSON格式的文本响应
 */
export async function generateJSONWithOpenAI<T = any>(
  prompt: string,
  baseUrl: string,
  apiKey: string,
  systemPrompt?: string,
  model: string = 'gpt-4o'
): Promise<T> {
  const fullSystemPrompt = (systemPrompt || '') + '\n\n请以JSON格式回复,不要包含任何其他文本。';
  const textResponse = await generateTextWithOpenAI(prompt, baseUrl, apiKey, fullSystemPrompt, model);

  try {
    // 尝试提取JSON内容
    const jsonMatch = textResponse.match(/```json\n?([\s\S]*?)\n?```/) ||
                      textResponse.match(/```\n?([\s\S]*?)\n?```/) ||
                      [null, textResponse];

    const jsonStr = jsonMatch[1] || textResponse;
    return JSON.parse(jsonStr.trim()) as T;
  } catch (error) {
    console.error('JSON解析失败,原始响应:', textResponse);
    throw new Error('无法解析JSON响应');
  }
}
