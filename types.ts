// types.ts

export enum ImageStyle {
  ILLUSTRATION = 'ILLUSTRATION',
  CLAY = 'CLAY',
  DOODLE = 'DOODLE',
  CARTOON = 'CARTOON',
  INK_WASH = 'INK_WASH',
  AMERICAN_COMIC = 'AMERICAN_COMIC',
  WATERCOLOR = 'WATERCOLOR',
  PHOTOREALISTIC = 'PHOTOREALISTIC',
  JAPANESE_MANGA = 'JAPANESE_MANGA',
  THREE_D_ANIMATION = 'THREE_D_ANIMATION',
}

export enum ImageModel {
  IMAGEN = 'gemini-2.5-flash-image', // 图像生成统一模型
  NANO_BANANA = 'gemini-2.5-flash-image',
}

export enum VideoModel {
  VEO3_1_FAST = 'veo3.1-fast',
  VEO3_1 = 'veo3.1',
  SORA_VIDEO2_LANDSCAPE_15S = 'sora_video2-landscape-15s',
  SORA_VIDEO2_LANDSCAPE_HD_15S = 'sora_video2-landscape-hd-15s',
}

export interface GeneratedImage {
  id: string;
  src: string;
  isFavorite?: boolean;
}

export type AppMode = 'wiki' | 'textToImage' | 'imageToImage' | 'video' | 'infiniteCanvas' | 'comicStrip' | 'promptManager';
export type PromptApplyTarget = 'wiki' | 'textToImage' | 'imageToImage' | 'video';


export interface PromptTemplate {
  id: string;
  title: string;
  prompt: string;
  imageDataUrl?: string;
  createdAt: number;
  tags?: string[];
}

export type CameraMovement = 'subtle' | 'zoomIn' | 'zoomOut';
export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
export type InspirationStrength = 'low' | 'medium' | 'high' | 'veryHigh';
export type ComicStripGenerationPhase = 'idle' | 'editing' | 'generating_panels' | 'generating_transitions' | 'completed';
export type ComicStripPanelStatus = 'queued' | 'generating' | 'completed';
export type ComicStripTransitionStatus = 'queued' | 'generating' | 'completed';
export type ComicStripTransitionOption = 'none' | 'ai_smart';


export interface HistoryRecord {
  id:string;
  mode: AppMode;
  prompt: string;
  style?: ImageStyle; // For wiki mode & comicStrip mode
  model?: ImageModel; // For wiki mode
  videoModel?: VideoModel; // For video mode
  thumbnail: string; // Base64 thumbnail
  images?: GeneratedImage[]; // For image modes
  videoUrl?: string; // For video mode
  sourceImage?: string; // For imageToImage and video modes
  timestamp: number;
  cameraMovement?: CameraMovement; // For video mode
  numberOfImages?: number; // For textToImage mode
  aspectRatio?: AspectRatio; // For textToImage mode
  comicStripNumImages?: number;
  comicStripPanelPrompts?: string[];
  comicStripType?: 'images' | 'video';
  tags?: string[];
  selectedKeywords?: string[]; // For textToImage mode
  negativePrompt?: string; // For textToImage mode
  i2iMode?: 'edit' | 'inspiration'; // For imageToImage mode
  inspirationNumImages?: number; // For imageToImage inspiration mode
  inspirationAspectRatio?: AspectRatio; // For imageToImage inspiration mode
  inspirationStrength?: InspirationStrength;
  parentId?: string | null; // ID of the parent record for grouping
  videoScripts?: string[]; // For comic strip video mode
  videoUrls?: (string | null)[]; // For comic strip video mode
  transitionUrls?: (string | null)[]; // For AI smart transitions
  transitionOption?: ComicStripTransitionOption; // User choice for transitions
  syncedToCloud?: boolean; // 是否已同步到 WebDAV 云端
}

// WebDAV 配置接口
export interface WebDAVConfig {
  url: string; // WebDAV 服务器地址
  username: string; // 用户名
  password: string; // 密码(加密存储)
  enabled: boolean; // 是否启用同步
  workerUrl: string; // Cloudflare Worker 代理地址
}

// WebDAV 同步状态
export interface WebDAVSyncStatus {
  lastSyncTime: number; // 最后同步时间戳
  pendingCount: number; // 待同步记录数
  isSyncing: boolean; // 是否正在同步
  error?: string; // 错误信息
}

// WebDAV 操作结果
export interface WebDAVOperationResult {
  success: boolean;
  message?: string;
  error?: string;
  data?: any;
}

// API Provider类型
export type APIProviderType = 'gemini' | 'openai';

// API配置接口
export interface APIConfig {
  provider: APIProviderType; // API提供商类型
  baseUrl: string; // API基础URL
  apiKey: string; // API密钥(加密存储)
  enabled: boolean; // 是否启用
  name: string; // 配置名称
  imageModel?: string; // 自定义图像模型
  textModel?: string; // 自定义文本/推理模型
}

// API测试结果
export interface APITestResult {
  success: boolean;
  message?: string;
  error?: string;
  provider?: APIProviderType;
}

// 模型信息
export interface ModelInfo {
  id: string; // 模型ID
  name?: string; // 模型名称
  description?: string; // 模型描述
  created?: number; // 创建时间
  owned_by?: string; // 所有者
  capabilities?: string[]; // 能力列表(如: text, image, video)
}

// 模型列表响应
export interface ModelsListResult {
  success: boolean;
  models?: ModelInfo[];
  error?: string;
}
