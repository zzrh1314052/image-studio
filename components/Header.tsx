import React from 'react';
import { KeyIcon } from './icons/KeyIcon';
import { AppMode } from '../types';
import { BookOpenIcon } from './icons/BookOpenIcon';

interface HeaderProps {
  onApiKeyClick: (() => void) | undefined; // 修改类型以允许undefined
  onImportExportClick: () => void;
  onWebDAVClick: () => void; // 新增云同步点击回调
  onAPIConfigClick: () => void; // 新增API配置点击回调
  appMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  isLoading: boolean;
}

const ModeButton: React.FC<{
  label: string;
  isActive: boolean;
  onClick: () => void;
  disabled: boolean;
}> = ({ label, isActive, onClick, disabled }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-3 sm:px-4 py-1.5 rounded-full transition-all duration-300 text-xs sm:text-sm font-semibold whitespace-nowrap ${
        isActive
          ? 'bg-white text-indigo-600 shadow-md'
          : 'bg-transparent text-slate-600 hover:bg-white/50'
      } disabled:opacity-60 disabled:cursor-not-allowed`}
    >
      {label}
    </button>
  );
};

export const Header: React.FC<HeaderProps> = ({ onApiKeyClick, onImportExportClick, onWebDAVClick, onAPIConfigClick, appMode, onModeChange, isLoading }) => {
  const titles = {
    wiki: { icon: '💡', text: '图解百科' },
    textToImage: { icon: '✨', text: '以文生图' },
    imageToImage: { icon: '🖼️', text: '以图生图' },
    video: { icon: '🎬', text: '图生视频' },
    infiniteCanvas: { icon: '🌌', text: '无限画布' },
    comicStrip: { icon: <BookOpenIcon className="w-6 h-6" />, text: '连环画本' },
    promptManager: { icon: '📝', text: '提示词管理器' },
  };

  const { icon, text } = titles[appMode];

  const Title = () => (
    <h1 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
      <span className="text-xl sm:text-2xl">{icon}</span>
      <span>{text}</span>
    </h1>
  );

  const ApiKeyButton = () => (
     <button
        onClick={onApiKeyClick}
        className="p-2 rounded-full text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
        aria-label="设置 API Key"
      >
        <KeyIcon className="w-6 h-6" />
      </button>
  );

  // 新增导入导出按钮
  const ImportExportButton = () => (
    <button
      onClick={onImportExportClick}
      className="p-2 rounded-full text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      aria-label="导入/导出数据"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
      </svg>
    </button>
  );

  // 新增 WebDAV 云同步按钮
  const WebDAVButton = () => (
    <button
      onClick={onWebDAVClick}
      className="p-2 rounded-full text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      aria-label="云同步设置"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
      </svg>
    </button>
  );

  // 新增API配置按钮
  const APIConfigButton = () => (
    <button
      onClick={onAPIConfigClick}
      className="p-2 rounded-full text-slate-600 hover:bg-slate-200 hover:text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
      aria-label="API配置"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    </button>
  );

  const ModeSwitcher = () => (
    <div className="flex items-center bg-slate-200/80 p-1 rounded-full overflow-x-auto">
      <ModeButton label="图解百科" isActive={appMode === 'wiki'} onClick={() => onModeChange('wiki')} disabled={isLoading} />
      <ModeButton label="连环画本" isActive={appMode === 'comicStrip'} onClick={() => onModeChange('comicStrip')} disabled={isLoading} />
      <ModeButton label="无限画布" isActive={appMode === 'infiniteCanvas'} onClick={() => onModeChange('infiniteCanvas')} disabled={isLoading} />
      <ModeButton label="以文生图" isActive={appMode === 'textToImage'} onClick={() => onModeChange('textToImage')} disabled={isLoading} />
      <ModeButton label="以图生图" isActive={appMode === 'imageToImage'} onClick={() => onModeChange('imageToImage')} disabled={isLoading} />
      <ModeButton label="图生视频" isActive={appMode === 'video'} onClick={() => onModeChange('video')} disabled={isLoading} />
      <ModeButton label="提示词管理器" isActive={appMode === 'promptManager'} onClick={() => onModeChange('promptManager')} disabled={isLoading} />
    </div>
  );

  return (
    <header className="bg-white/90 backdrop-blur-sm sticky top-0 z-30 border-b border-slate-200">
      <div className="container mx-auto px-4 py-3">
        {/* Desktop Layout */}
        <div className="hidden md:flex items-center justify-between">
          <div className="flex-1 flex justify-start">
            <Title />
          </div>
          <div className="flex-shrink-0">
            <ModeSwitcher />
          </div>
          <div className="flex-1 flex justify-end gap-2">
            <APIConfigButton />
            <WebDAVButton />
            <ImportExportButton />
            {/* 只有在非环境变量API Key的情况下才显示API Key按钮 */}
            {onApiKeyClick && (
              <ApiKeyButton />
            )}
          </div>
        </div>
        
        {/* Mobile Layout */}
        <div className="md:hidden">
          <div className="flex items-center justify-between">
            <Title />
            <div className="flex gap-1">
              <APIConfigButton />
              <WebDAVButton />
              <ImportExportButton />
              {/* 只有在非环境变量API Key的情况下才显示API Key按钮 */}
              {onApiKeyClick && (
                <ApiKeyButton />
              )}
            </div>
          </div>
          <div className="mt-3 flex justify-center">
            <ModeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
};