// services/geminiService.ts - 修复示例

import { GoogleGenAI, Modality, GenerateImagesConfig, Type } from "@google/genai";
import { ImageStyle, CameraMovement, ImageModel, AspectRatio, InspirationStrength, GeneratedImage } from '../types';
import { getActiveAPIConfig } from './apiConfigService';
import { generateImageWithOpenAI, generateTextWithOpenAI, generateJSONWithOpenAI } from './openaiAdapter';

/**
 * 创建浏览器兼容的 GoogleGenAI 实例
 *
 * 解决方案:
 * 1. 使用正确的 baseUrl (不含查询参数)
 * 2. 通过自定义 fetch 在完整URL后添加 ?key 参数
 * 3. 移除 x-goog-api-key header 以避免浏览器 CORS 限制
 *
 * @param apiKey - yunwu.ai API密钥
 * @returns GoogleGenAI 实例
 */
const createBrowserCompatibleAI = (apiKey: string): GoogleGenAI => {
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      baseUrl: 'https://yunwu.ai',
      // 自定义 fetch 函数
      fetch: async (url: string, init?: RequestInit) => {
        // SDK 会先拼接完整URL: https://yunwu.ai/v1beta/models/xxx:generateContent
        // 然后我们在后面添加 ?key=xxx
        const urlWithKey = url.includes('?')
          ? `${url}&key=${apiKey}`
          : `${url}?key=${apiKey}`;

        // 移除受限的 x-goog-api-key header
        const headers = new Headers(init?.headers);
        headers.delete('x-goog-api-key');

        console.log('[Gemini API] Request URL:', urlWithKey);

        return fetch(urlWithKey, {
          ...init,
          headers
        });
      }
    }
  });
};

// 使用示例1: generateIllustratedCards 函数中
export const generateIllustratedCards = async (prompt: string, style: ImageStyle, model: ImageModel, apiKey: string): Promise<string[]> => {
  if (!apiKey) {
    throw new Error("API Key is required to generate images.");
  }

  // 获取当前激活的API配置
  const activeConfig = getActiveAPIConfig();

  // 根据provider路由到相应的实现
  if (activeConfig.enabled && activeConfig.provider === 'openai') {
    // ... OpenAI 实现保持不变
  }

  // ✅ 使用新的创建方式
  const ai = createBrowserCompatibleAI(apiKey);

  try {
    if (model === ImageModel.NANO_BANANA) {
      const fullPrompt = `...`; // 提示词

      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: [{ text: fullPrompt }],
        },
        config: {
          responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
      });

      const images: string[] = [];
      if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const mimeType = part.inlineData.mimeType;
            images.push(`data:${mimeType};base64,${part.inlineData.data}`);
          }
        }
      }
      if (images.length > 0) return images.slice(0, 4);

    } else if (model === ImageModel.IMAGEN) {
      // 类似的实现...
    }

    throw new Error("AI未能生成任何图片。请尝试更换您的问题或风格。");

  } catch (error) {
    throw handleApiError(error);
  }
};

// 使用示例2: generateComicStrip 函数中
export const generateComicStrip = async (story: string, style: ImageStyle, apiKey: string, numberOfImages: number): Promise<{ imageUrls: string[], panelPrompts: string[] }> => {
    if (!apiKey) {
        throw new Error("API Key is required to generate images.");
    }

    // ✅ 使用新的创建方式
    const ai = createBrowserCompatibleAI(apiKey);

    try {
        // Step 1: 生成详细提示词
        const promptGenerationResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [{
                    text: `...` // 提示词生成请求
                }]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.STRING,
                        description: 'A detailed visual prompt for a single story book panel.'
                    }
                }
            }
        });

        const jsonStr = promptGenerationResponse.text.trim();
        const panelPrompts = JSON.parse(jsonStr);

        // Step 2: 为每个提示词生成图像
        const imageGenerationPromises = panelPrompts.map(panelPrompt => {
            return ai.models.generateContent({
                model: ImageModel.IMAGEN,
                contents: {
                    parts: [{ text: panelPrompt }],
                },
                config: {
                    responseModalities: [Modality.IMAGE, Modality.TEXT],
                },
            });
        });

        const imageResponses = await Promise.all(imageGenerationPromises);

        const images: string[] = imageResponses.map(response => {
            if (response.candidates && response.candidates.length > 0) {
                const imagePart = response.candidates[0].content.parts.find(p => p.inlineData);
                if (imagePart?.inlineData) {
                    return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
                }
            }
            throw new Error("One or more story panels failed to generate.");
        });

        if (images.length > 0) {
            return { imageUrls: images, panelPrompts };
        }

        throw new Error("AI failed to generate any story panels. Please check your story or try another style.");

    } catch (error) {
        throw handleApiError(error);
    }
};

// 所有其他函数都使用相同的模式:
// const ai = createBrowserCompatibleAI(apiKey);
