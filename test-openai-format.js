/**
 * 测试 OpenAI 兼容格式
 */

const API_KEY = 'sk-HORXfT0TH4wyjQyJ3e1aeANhiaeU0zXf9znb983iQUMp6FlP';
const BASE_URL = 'https://yunwu.ai';

async function testOpenAIFormat() {
  console.log('🔍 测试 OpenAI 兼容格式...\n');

  // 测试 /v1/chat/completions 端点
  console.log('1️⃣ 测试 /v1/chat/completions (OpenAI 标准):');
  try {
    const response = await fetch(`${BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gemini-2.5-flash',
        messages: [
          { role: 'user', content: 'Hello' }
        ]
      })
    });
    console.log(`   状态码: ${response.status}`);
    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ 成功!');
      console.log(`   响应: ${JSON.stringify(data).substring(0, 200)}...\n`);
    } else {
      const error = await response.text();
      console.log(`   ❌ 失败: ${error.substring(0, 100)}...\n`);
    }
  } catch (error) {
    console.log(`   ❌ 错误: ${error.message}\n`);
  }

  // 测试图像生成
  console.log('2️⃣ 测试 /v1/images/generations (DALL-E 格式):');
  try {
    const response = await fetch(`${BASE_URL}/v1/images/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gemini-2.5-flash-image',
        prompt: 'A beautiful sunset',
        n: 1
      })
    });
    console.log(`   状态码: ${response.status}`);
    if (response.ok) {
      console.log('   ✅ 成功!\n');
    } else {
      const error = await response.text();
      console.log(`   ❌ 失败: ${error.substring(0, 100)}...\n`);
    }
  } catch (error) {
    console.log(`   ❌ 错误: ${error.message}\n`);
  }
}

testOpenAIFormat();
