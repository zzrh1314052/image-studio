import React, { useMemo, useState } from 'react';
import { PromptApplyTarget, PromptTemplate } from '../types';
import { fileToBase64 } from '../utils/imageUtils';

interface PromptManagerProps {
  templates: PromptTemplate[];
  onCreate: (template: { title: string; prompt: string; imageDataUrl?: string }) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
  onApply?: (template: PromptTemplate, target: PromptApplyTarget) => Promise<void> | void;
}

export const PromptManager: React.FC<PromptManagerProps> = ({ templates, onCreate, onDelete, onApply }) => {
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    if (!search.trim()) {
      return templates;
    }
    const keyword = search.trim().toLowerCase();
    return templates.filter(template =>
      template.title.toLowerCase().includes(keyword) ||
      template.prompt.toLowerCase().includes(keyword)
    );
  }, [templates, search]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    setPreview(null);
    if (file) {
      fileToBase64(file)
        .then(setPreview)
        .catch(() => {
          setError('无法解析所选图片，请重试。');
          setSelectedFile(null);
        });
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!prompt.trim()) {
      setError('提示词内容不能为空。');
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      let imageDataUrl: string | undefined;
      if (selectedFile) {
        imageDataUrl = preview || await fileToBase64(selectedFile);
      }
      await onCreate({
        title: title.trim() || '未命名提示词',
        prompt: prompt.trim(),
        imageDataUrl,
      });
      setTitle('');
      setPrompt('');
      setSelectedFile(null);
      setPreview(null);
    } catch (err) {
      console.error('保存提示词失败:', err);
      setError(err instanceof Error ? err.message : '保存提示词失败，请稍后重试。');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } catch (err) {
      console.error('删除失败:', err);
      setError(err instanceof Error ? err.message : '删除提示词失败，请稍后重试。');
    } finally {
      setDeletingId(null);
    }
  };

  const handleApply = async (template: PromptTemplate, target: PromptApplyTarget) => {
    if (!onApply) {
      return;
    }
    setApplyingId(template.id + '-' + target);
    try {
      await onApply(template, target);
      setError(null);
    } catch (err) {
      console.error('应用提示词失败:', err);
      setError(err instanceof Error ? err.message : '应用提示词失败，请稍后重试。');
    } finally {
      setApplyingId(null);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError('复制失败，请手动选择文本。');
    }
  };

  const applyButtons: Array<{ label: string; target: PromptApplyTarget; description: string }> = [
    { label: '用于图解百科', target: 'wiki', description: '切换至图解百科并填充提示词' },
    { label: '用于以文生图', target: 'textToImage', description: '切换至以文生图并填充提示词' },
    { label: '用于以图生图', target: 'imageToImage', description: '如含图片则同步为起始素材' },
    { label: '用于图生视频', target: 'video', description: '如含图片则同步为起始画面' },
  ];

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-5xl mx-auto">
        <header className="text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-800">提示词管理器</h1>
          <p className="mt-3 text-slate-600 text-base md:text-lg">
            保存常用提示词与配套参考图，随时复用到各创作模式。
          </p>
        </header>

        <section className="mt-10 bg-white shadow-lg rounded-2xl border border-slate-200 p-6 md:p-8">
          <h2 className="text-2xl font-semibold text-slate-800">新建提示词</h2>
          <p className="mt-1 text-sm text-slate-500">提示词与图片均保存在本地浏览器，无需担心隐私。</p>
          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">标题（可选）</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：赛博朋克城市夜景"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">提示词内容 *</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                placeholder="请输入完整的提示词描述"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">参考图片（可选）</label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="text-sm"
                />
                {preview && (
                  <img
                    src={preview}
                    alt="预览图"
                    className="w-32 h-32 object-cover rounded-xl border border-slate-200"
                  />
                )}
              </div>
              <p className="mt-1 text-xs text-slate-400">支持常见图片格式，建议大小在 2MB 以内。</p>
            </div>
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 text-red-600 px-4 py-3 text-sm">
                {error}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSaving ? '保存中…' : '保存提示词'}
              </button>
            </div>
          </form>
        </section>

        <section className="mt-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <h2 className="text-2xl font-semibold text-slate-800">已保存的提示词</h2>
            <div className="flex items-center gap-3">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索标题或提示词内容"
                className="w-full md:w-72 rounded-full border border-slate-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <span className="text-sm text-slate-500">共 {templates.length} 条</span>
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="mt-10 text-center text-slate-500 bg-white border border-dashed border-slate-300 rounded-2xl py-16">
              暂无匹配的提示词，先尝试新建或调整搜索条件。
            </div>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {filteredTemplates.map((template) => (
                <article key={template.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col">
                  {template.imageDataUrl && (
                    <img
                      src={template.imageDataUrl}
                      alt={template.title}
                      className="w-full h-52 object-cover rounded-t-2xl border-b border-slate-200"
                    />
                  )}
                  <div className="p-6 flex flex-col gap-4 flex-grow">
                    <header>
                      <h3 className="text-lg font-semibold text-slate-800 truncate" title={template.title}>
                        {template.title || '未命名提示词'}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        保存于 {new Date(template.createdAt).toLocaleString()}
                      </p>
                    </header>
                    <p className="flex-1 text-sm text-slate-600 whitespace-pre-wrap break-words bg-slate-50 border border-slate-200 rounded-xl px-3 py-3">
                      {template.prompt}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleCopy(template.prompt)}
                        className="px-3 py-1.5 text-sm rounded-full border border-slate-300 text-slate-600 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
                      >
                        复制提示词
                      </button>
                      {onApply && applyButtons.map(({ label, target, description }) => (
                        <button
                          key={target}
                          onClick={() => handleApply(template, target)}
                          title={description}
                          disabled={applyingId === template.id + '-' + target}
                          className="px-3 py-1.5 text-sm rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {applyingId === template.id + '-' + target ? '应用中...' : label}
                        </button>
                      ))}
                      <button
                        onClick={() => handleDelete(template.id)}
                        disabled={deletingId === template.id}
                        className="ml-auto px-3 py-1.5 text-sm rounded-full text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-60"
                      >
                        {deletingId === template.id ? '删除中…' : '删除'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
