/**
 * 获取完整模型列表
 */

const API_KEY = 'sk-HORXfT0TH4wyjQyJ3e1aeANhiaeU0zXf9znb983iQUMp6FlP';
const BASE_URL = 'https://yunwu.ai';

async function getAllModels() {
  console.log('📋 获取所有可用模型...\n');

  try {
    const response = await fetch(`${BASE_URL}/v1beta/models`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': API_KEY,
      },
    });

    if (response.ok) {
      const data = await response.json();
      const models = data.models || [];

      console.log(`✅ 找到 ${models.length} 个模型\n`);
      console.log('完整模型列表:');
      console.log('='.repeat(80));

      models.forEach((model, index) => {
        const name = model.name?.replace('models/', '') || model.name;
        const displayName = model.displayName || '';
        const methods = model.supportedGenerationMethods?.join(', ') || '';

        console.log(`${(index + 1).toString().padStart(3)}. ${name}`);
        if (displayName) console.log(`     显示名: ${displayName}`);
        if (methods) console.log(`     支持: ${methods}`);
        console.log('');
      });

      console.log('='.repeat(80));
      console.log('\n🔍 搜索图像生成相关模型:\n');

      const imageRelated = models.filter(m => {
        const name = (m.name || '').toLowerCase();
        return name.includes('image') ||
               name.includes('vision') ||
               name.includes('imagen') ||
               name.includes('dalle') ||
               name.includes('veo');
      });

      if (imageRelated.length > 0) {
        console.log(`✅ 找到 ${imageRelated.length} 个图像相关模型:`);
        imageRelated.forEach(model => {
          const name = model.name?.replace('models/', '') || model.name;
          console.log(`   - ${name}`);
        });
      } else {
        console.log('⚠️  未找到明确的图像生成模型');
        console.log('💡 可能需要使用多模态模型 (如 gemini-2.5-flash) 进行图像生成');
      }

    } else {
      console.log('❌ 获取失败:', response.status);
    }

  } catch (error) {
    console.error('❌ 错误:', error.message);
  }
}

getAllModels();
