/**
 * API 连接测试脚本
 * 用于测试 yunwu.ai 中转站的连接性
 */

const API_KEY = 'sk-HORXfT0TH4wyjQyJ3e1aeANhiaeU0zXf9znb983iQUMp6FlP';
const BASE_URL = 'https://yunwu.ai';

async function testGeminiConnection() {
  console.log('🔍 测试 Gemini API 连接...');
  console.log(`📍 API 地址: ${BASE_URL}`);
  console.log(`🔑 API Key: ${API_KEY.substring(0, 20)}...`);
  console.log('');

  try {
    // 测试1: 获取模型列表
    console.log('📋 测试1: 获取模型列表');
    const modelsResponse = await fetch(`${BASE_URL}/v1beta/models`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': API_KEY,
      },
    });

    console.log(`   状态码: ${modelsResponse.status}`);

    if (modelsResponse.ok) {
      const data = await modelsResponse.json();
      console.log(`   ✅ 成功! 可用模型数量: ${data.models?.length || 0}`);

      // 显示图像生成相关的模型
      if (data.models) {
        const imageModels = data.models.filter(m =>
          m.name?.includes('image') || m.name?.includes('flash')
        );
        console.log('   🎨 图像相关模型:');
        imageModels.slice(0, 5).forEach(model => {
          const modelName = model.name?.replace('models/', '') || model.name;
          console.log(`      - ${modelName}`);
        });
      }
    } else {
      const errorText = await modelsResponse.text();
      console.log(`   ❌ 失败: ${modelsResponse.status}`);
      console.log(`   错误信息: ${errorText}`);
      return false;
    }

    console.log('');

    // 测试2: 测试文本生成
    console.log('📝 测试2: 测试文本生成 (gemini-2.5-flash)');
    const textResponse = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': API_KEY,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: '请用一句话介绍你自己'
          }]
        }]
      })
    });

    console.log(`   状态码: ${textResponse.status}`);

    if (textResponse.ok) {
      const data = await textResponse.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '无响应';
      console.log(`   ✅ 成功!`);
      console.log(`   响应: ${text.substring(0, 100)}...`);
    } else {
      const errorText = await textResponse.text();
      console.log(`   ❌ 失败: ${textResponse.status}`);
      console.log(`   错误信息: ${errorText}`);
      return false;
    }

    console.log('');

    // 测试3: 测试图像生成模型可用性
    console.log('🎨 测试3: 检查图像生成模型 (gemini-2.5-flash-image)');
    const imageModelResponse = await fetch(`${BASE_URL}/v1beta/models/gemini-2.5-flash-image`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': API_KEY,
      },
    });

    console.log(`   状态码: ${imageModelResponse.status}`);

    if (imageModelResponse.ok) {
      const data = await imageModelResponse.json();
      console.log(`   ✅ 模型可用!`);
      console.log(`   模型名称: ${data.name || '未知'}`);
      console.log(`   显示名称: ${data.displayName || '未知'}`);
      console.log(`   支持的功能: ${data.supportedGenerationMethods?.join(', ') || '未知'}`);
    } else {
      const errorText = await imageModelResponse.text();
      console.log(`   ⚠️  模型信息获取失败: ${imageModelResponse.status}`);
      console.log(`   错误信息: ${errorText}`);
      console.log(`   💡 这可能是正常的，某些 API 不支持直接查询单个模型`);
    }

    console.log('');
    console.log('🎉 所有基础测试完成!');
    console.log('');
    console.log('📊 测试总结:');
    console.log('   ✅ API 连接正常');
    console.log('   ✅ 认证成功');
    console.log('   ✅ 文本生成功能可用');
    console.log('   💡 建议在应用中测试图像生成功能');

    return true;

  } catch (error) {
    console.error('❌ 测试过程中出现错误:');
    console.error(error);
    return false;
  }
}

// 执行测试
console.log('');
console.log('='.repeat(60));
console.log('   yunwu.ai API 连接测试');
console.log('='.repeat(60));
console.log('');

testGeminiConnection().then(success => {
  console.log('');
  console.log('='.repeat(60));
  if (success) {
    console.log('   ✅ 测试成功! API 配置正确');
  } else {
    console.log('   ❌ 测试失败! 请检查配置');
  }
  console.log('='.repeat(60));
  console.log('');
});
