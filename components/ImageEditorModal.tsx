
import React, { useState, useEffect, useRef } from 'react';

interface ImageEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageFile: File | null;
  onSave: (editedFile: File) => void;
}

type ToolType = 'brush' | 'eraser';

const BRUSH_SIZES = { small: 5, medium: 15, large: 30 };
const BRUSH_COLORS = [
  { name: '红色', value: 'rgba(239, 68, 68, 0.5)' },
  { name: '蓝色', value: 'rgba(59, 130, 246, 0.5)' },
  { name: '绿色', value: 'rgba(16, 185, 129, 0.5)' },
  { name: '黄色', value: 'rgba(245, 158, 11, 0.5)' },
  { name: '紫色', value: 'rgba(168, 85, 247, 0.5)' },
  { name: '黑色', value: 'rgba(0, 0, 0, 0.5)' },
  { name: '白色', value: 'rgba(255, 255, 255, 0.5)' },
];

type Path = {
  tool: ToolType;
  size: number;
  color: string;
  points: { x: number; y: number }[];
};

const drawPaths = (ctx: CanvasRenderingContext2D, pathsToDraw: Path[]) => {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  pathsToDraw.forEach(path => {
    if (path.points.length < 1) return;

    if (path.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = path.color;
    }

    ctx.lineWidth = path.size;
    ctx.beginPath();
    ctx.moveTo(path.points[0].x, path.points[0].y);
    path.points.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
    ctx.stroke();
  });

  // Reset composite operation
  ctx.globalCompositeOperation = 'source-over';
};

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  isOpen,
  onClose,
  imageFile,
  onSave,
}) => {
  const [tool, setTool] = useState<ToolType>('brush');
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES.medium);
  const [brushColor, setBrushColor] = useState(BRUSH_COLORS[5].value); // 默认黑色
  const [paths, setPaths] = useState<Path[]>([]);
  const [currentPath, setCurrentPath] = useState<Path | null>(null);
  const [redoStack, setRedoStack] = useState<Path[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const drawingLayerRef = useRef<HTMLCanvasElement | null>(null); // 离屏 Canvas 用于绘制层
  const isDrawing = useRef(false);

  // 加载图片到 Canvas
  useEffect(() => {
    if (!isOpen || !imageFile) {
      setPaths([]);
      setCurrentPath(null);
      setRedoStack([]);
      drawingLayerRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    const imageEl = new Image();
    const reader = new FileReader();

    reader.onload = (e) => {
      if (e.target?.result) {
        imageEl.src = e.target.result as string;
        imageRef.current = imageEl;

        imageEl.onload = () => {
          if (canvas && imageRef.current) {
            const imageToDraw = imageRef.current;
            const aspectRatio = imageToDraw.naturalWidth / imageToDraw.naturalHeight;
            const maxHeight = window.innerHeight * 0.7;
            const maxWidth = Math.min(window.innerWidth * 0.7, imageToDraw.naturalWidth, 800, maxHeight * aspectRatio);

            canvas.width = maxWidth;
            canvas.height = maxWidth / aspectRatio;

            // 创建离屏 Canvas 用于绘制层
            const drawingLayer = document.createElement('canvas');
            drawingLayer.width = canvas.width;
            drawingLayer.height = canvas.height;
            drawingLayerRef.current = drawingLayer;

            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              ctx.drawImage(imageToDraw, 0, 0, canvas.width, canvas.height);
            }
          }
        };
      }
    };

    reader.readAsDataURL(imageFile);
  }, [isOpen, imageFile]);

  // 重绘 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const drawingLayer = drawingLayerRef.current;
    if (!isOpen || !canvas || !drawingLayer) return;

    const ctx = canvas.getContext('2d');
    const layerCtx = drawingLayer.getContext('2d');
    if (!ctx || !layerCtx) return;

    const imageEl = imageRef.current;
    if (!imageEl || !imageEl.complete) return;

    // 清除离屏 Canvas 的绘制层
    layerCtx.clearRect(0, 0, drawingLayer.width, drawingLayer.height);

    // 在离屏 Canvas 上绘制所有路径
    const allPaths = currentPath ? [...paths, currentPath] : paths;
    drawPaths(layerCtx, allPaths);

    // 在主 Canvas 上合成：原图 + 绘制层
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imageEl, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(drawingLayer, 0, 0);
  }, [isOpen, paths, currentPath]);

  const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    isDrawing.current = true;
    const point = getCanvasPoint(e);
    if (!point) return;
    setCurrentPath({
      tool,
      size: brushSize,
      color: brushColor,
      points: [point],
    });
    // 清空重做栈
    setRedoStack([]);
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current) return;
    e.preventDefault();
    const point = getCanvasPoint(e);
    if (!point) return;

    setCurrentPath(prev => {
      if (!prev) return null;
      return { ...prev, points: [...prev.points, point] };
    });
  };

  const handleMouseUp = () => {
    if (isDrawing.current && currentPath && currentPath.points.length > 0) {
      setPaths(prevPaths => [...prevPaths, currentPath]);
    }
    isDrawing.current = false;
    setCurrentPath(null);
  };

  const handleUndo = () => {
    if (paths.length === 0) return;
    const lastPath = paths[paths.length - 1];
    setPaths(prevPaths => prevPaths.slice(0, -1));
    setRedoStack(prevStack => [...prevStack, lastPath]);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const pathToRestore = redoStack[redoStack.length - 1];
    setPaths(prevPaths => [...prevPaths, pathToRestore]);
    setRedoStack(prevStack => prevStack.slice(0, -1));
  };

  const handleClear = () => {
    if (paths.length === 0) return;
    setRedoStack([...redoStack, ...paths]);
    setPaths([]);
    setCurrentPath(null);
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // 将 Canvas 转换为 Blob
    canvas.toBlob(async (blob) => {
      if (!blob || !imageFile) return;

      // 创建新的 File 对象
      const editedFile = new File([blob], imageFile.name, {
        type: imageFile.type,
        lastModified: Date.now(),
      });

      onSave(editedFile);
      onClose();
    }, imageFile.type);
  };

  const handleCancel = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={handleCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-slate-800 rounded-2xl shadow-2xl p-4 md:p-6 max-w-7xl w-full text-white flex flex-col md:flex-row gap-6 max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Canvas 区域 */}
        <div className="flex-grow flex flex-col items-center justify-center relative">
          <canvas
            ref={canvasRef}
            className={`rounded-lg max-w-full max-h-[75vh] border-2 border-slate-600 ${
              tool === 'brush' ? 'cursor-crosshair' : 'cursor-pointer'
            }`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleMouseDown}
            onTouchMove={handleMouseMove}
            onTouchEnd={handleMouseUp}
          />
        </div>

        {/* 工具栏区域 */}
        <div className="w-full md:w-80 flex-shrink-0 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">图片编辑器</h2>
            <button
              onClick={handleCancel}
              className="text-slate-400 text-3xl leading-none hover:text-white"
            >
              &times;
            </button>
          </div>

          {/* 工具选择 */}
          <div>
            <label className="text-sm font-medium text-slate-300 mb-2 block">工具</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setTool('brush')}
                className={`py-3 px-4 rounded-lg font-medium transition-colors ${
                  tool === 'brush'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                🖌️ 画笔
              </button>
              <button
                onClick={() => setTool('eraser')}
                className={`py-3 px-4 rounded-lg font-medium transition-colors ${
                  tool === 'eraser'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                🧹 橡皮擦
              </button>
            </div>
          </div>

          {/* 画笔大小 */}
          <div>
            <label className="text-sm font-medium text-slate-300 mb-2 block">
              {tool === 'brush' ? '画笔' : '橡皮擦'}大小
            </label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(BRUSH_SIZES).map(([name, size]) => (
                <button
                  key={name}
                  onClick={() => setBrushSize(size)}
                  className={`py-2 text-sm rounded-md capitalize transition-colors ${
                    brushSize === size
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {name === 'small' ? '小' : name === 'medium' ? '中' : '大'}
                </button>
              ))}
            </div>
          </div>

          {/* 画笔颜色 */}
          {tool === 'brush' && (
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">画笔颜色</label>
              <div className="grid grid-cols-4 gap-2">
                {BRUSH_COLORS.map(color => {
                  // 提取纯色用于显示（不含透明度）
                  const displayColor = color.value.replace('0.5)', '1)');
                  return (
                    <button
                      key={color.value}
                      onClick={() => setBrushColor(color.value)}
                      className={`h-10 rounded-md border-2 transition-all relative overflow-hidden ${
                        brushColor === color.value
                          ? 'border-indigo-400 scale-110'
                          : 'border-slate-600 hover:border-slate-500'
                      }`}
                      title={`${color.name} (50%透明度)`}
                    >
                      {/* 棋盘格背景显示透明度 */}
                      <div className="absolute inset-0" style={{
                        backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                        backgroundSize: '8px 8px',
                        backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px'
                      }} />
                      {/* 实际颜色层 */}
                      <div className="absolute inset-0" style={{ backgroundColor: color.value }} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          <div>
            <label className="text-sm font-medium text-slate-300 mb-2 block">操作</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleUndo}
                disabled={paths.length === 0}
                className="py-2 text-sm bg-slate-700 text-slate-300 rounded-md hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                撤销
              </button>
              <button
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="py-2 text-sm bg-slate-700 text-slate-300 rounded-md hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                重做
              </button>
              <button
                onClick={handleClear}
                disabled={paths.length === 0}
                className="py-2 text-sm bg-slate-700 text-slate-300 rounded-md hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                清除
              </button>
            </div>
          </div>

          {/* 保存/取消按钮 */}
          <div className="mt-auto flex flex-col gap-3">
            <button
              onClick={handleSave}
              className="w-full bg-indigo-600 text-white font-bold py-3 px-8 rounded-full hover:bg-indigo-700 transition-transform transform hover:scale-105"
            >
              ✓ 保存编辑
            </button>
            <button
              onClick={handleCancel}
              className="w-full bg-slate-600 text-white font-semibold py-3 px-8 rounded-full hover:bg-slate-500 transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
