/**
 * 云雾 AI 中转站适配器
 *
 * 解决浏览器中 x-goog-api-key Header 被阻止的问题
 * 使用 Authorization: Bearer 替代
 */

interface YunwuAIConfig {
  baseUrl: string;
  apiKey: string;
}

// Base64 转 GenerativePart 格式
const base64ToGenerativePart = (base64Data: string): {inlineData: {data: string, mimeType: string}} => {
  const [header, data] = base64Data.split(',');
  if (!data) {
    const bstr = atob(header);
    let mimeType = 'image/png';
    if (bstr.charCodeAt(0) === 0xFF && bstr.charCodeAt(1) === 0xD8) {
      mimeType = 'image/jpeg';
    }
    return {
      inlineData: {
        data: header,
        mimeType,
      }
    };
  }
  const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
  return {
    inlineData: {
      data,
      mimeType,
    }
  };
};

// File 转 GenerativePart 格式
const fileToGenerativePart = (file: File): Promise<{inlineData: {data: string, mimeType: string}}> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64Data = (reader.result as string).split(',')[1];
      if (base64Data) {
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type,
          },
        });
      } else {
        reject(new Error("Failed to read file data."));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

/**
 * 调用云雾 AI API
 */
async function callYunwuAI(
  config: YunwuAIConfig,
  model: string,
  contents: any,
  responseModalities?: string[]
): Promise<any> {
  const url = `${config.baseUrl}/v1beta/models/${model}:generateContent`;

  const requestBody: any = {
    contents: Array.isArray(contents) ? contents : [contents],
  };

  if (responseModalities) {
    requestBody.config = {
      responseModalities,
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`, // 使用 Bearer 而不是 x-goog-api-key
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API 调用失败 (${response.status}): ${errorText}`);
  }

  return response.json();
}

/**
 * 提取响应中的图片
 */
function extractImages(response: any): string[] {
  const images: string[] = [];

  if (response.candidates && response.candidates.length > 0) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData && part.inlineData.data) {
        const mimeType = part.inlineData.mimeType;
        images.push(`data:${mimeType};base64,${part.inlineData.data}`);
      }
    }
  }

  return images;
}

/**
 * 提取响应中的文本
 */
function extractText(response: any): string {
  if (response.candidates && response.candidates.length > 0) {
    for (const part of response.candidates[0].content.parts) {
      if (part.text) {
        return part.text;
      }
    }
  }
  return '';
}

/**
 * 生成图片（文生图）
 */
export async function generateImages(
  config: YunwuAIConfig,
  prompt: string,
  numberOfImages: number = 1
): Promise<string[]> {
  const response = await callYunwuAI(
    config,
    'gemini-2.5-flash-image',
    {
      parts: [{ text: prompt }],
    },
    ['IMAGE', 'TEXT']
  );

  const images = extractImages(response);
  return images.slice(0, numberOfImages);
}

/**
 * 生成文本
 */
export async function generateText(
  config: YunwuAIConfig,
  prompt: string,
  model: string = 'gemini-2.5-flash'
): Promise<string> {
  const response = await callYunwuAI(
    config,
    model,
    {
      parts: [{ text: prompt }],
    }
  );

  return extractText(response);
}

/**
 * 生成 JSON
 */
export async function generateJSON(
  config: YunwuAIConfig,
  prompt: string,
  schema: any,
  model: string = 'gemini-2.5-flash'
): Promise<any> {
  const url = `${config.baseUrl}/v1beta/models/${model}:generateContent`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: prompt }],
      }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: schema,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API 调用失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = extractText(data);
  return JSON.parse(text);
}

/**
 * 多模态生成（图片+文字输入）
 */
export async function generateWithMultimodal(
  config: YunwuAIConfig,
  parts: any[],
  responseModalities: string[] = ['IMAGE', 'TEXT']
): Promise<{ images: string[]; text: string }> {
  const response = await callYunwuAI(
    config,
    'gemini-2.5-flash-image',
    {
      parts,
    },
    responseModalities
  );

  return {
    images: extractImages(response),
    text: extractText(response),
  };
}

export const yunwuAdapter = {
  generateImages,
  generateText,
  generateJSON,
  generateWithMultimodal,
};
