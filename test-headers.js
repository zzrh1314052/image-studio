/**
 * 测试不同的 Header 认证方式
 */

const API_KEY = 'sk-HORXfT0TH4wyjQyJ3e1aeANhiaeU0zXf9znb983iQUMp6FlP';
const BASE_URL = 'https://yunwu.ai';

async function testDifferentHeaders() {
  console.log('🔍 测试不同的认证方式...\n');

  // 方式1: x-goog-api-key (Gemini 官方方式)
  console.log('1️⃣ 测试 x-goog-api-key Header:');
  try {
    const response = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Hello' }] }]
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

  // 方式2: Authorization Bearer (OpenAI 标准方式)
  console.log('2️⃣ 测试 Authorization: Bearer Header:');
  try {
    const response = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Hello' }] }]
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

  // 方式3: 在 URL 参数中传递 key
  console.log('3️⃣ 测试 URL 参数方式:');
  try {
    const response = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Hello' }] }]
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

  // 方式4: api-key Header (某些中转站的方式)
  console.log('4️⃣ 测试 api-key Header:');
  try {
    const response = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Hello' }] }]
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

testDifferentHeaders();
