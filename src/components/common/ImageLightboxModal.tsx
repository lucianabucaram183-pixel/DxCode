import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Move,
} from 'lucide-react';

export interface LightboxImageItem {
  label: string;
  src: string;
}

export interface ImageLightboxModalProps {
  isOpen: boolean;
  groupName: string;
  images: LightboxImageItem[];
  currentIndex: number;
  onClose: () => void;
  onIndexChange?: (newIndex: number) => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  groupName,
  images,
  currentIndex,
  onClose,
  onIndexChange,
}) => {
  const [index, setIndex] = useState(currentIndex);
  const [scale, setScale] = useState(1);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 }); // 图片在画框内拖拽平移
  const [isImgDragging, setIsImgDragging] = useState(false);
  const imgDragStartRef = useRef({ x: 0, y: 0, startX: 0, startY: 0 });

  // 图片画框元素（滚轮缩放的命中区域）
  const stageRef = useRef<HTMLDivElement | null>(null);
  // 与 scale 同步的引用，供原生 wheel 事件中同步读取最新缩放值
  const scaleRef = useRef(1);

  // 视窗卡片整体位置（支持拖动整个窗口以便对照不同区域的文字）
  const [modalOffset, setModalOffset] = useState({ x: 0, y: 0 });
  const [isModalDragging, setIsModalDragging] = useState(false);
  const modalDragStartRef = useRef({ x: 0, y: 0, startOffsetX: 0, startOffsetY: 0 });

  // 保持 scaleRef 与 scale 状态一致（供原生 wheel 事件读取）
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  // 同步外部传入的 currentIndex 并重置图片变换状态
  useEffect(() => {
    setIndex(currentIndex);
    setScale(1);
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setPosition({ x: 0, y: 0 });
  }, [currentIndex, isOpen]);

  // 重置变换状态
  const handleReset = useCallback(() => {
    setScale(1);
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setPosition({ x: 0, y: 0 });
  }, []);

  // 切换上一张（本区域内循环）
  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    const nextIdx = (index - 1 + images.length) % images.length;
    setIndex(nextIdx);
    handleReset();
    onIndexChange?.(nextIdx);
  }, [images.length, index, handleReset, onIndexChange]);

  // 切换下一张（本区域内循环）
  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    const nextIdx = (index + 1) % images.length;
    setIndex(nextIdx);
    handleReset();
    onIndexChange?.(nextIdx);
  }, [images.length, index, handleReset, onIndexChange]);

  // 放大
  const handleZoomIn = useCallback(() => {
    setScale(prev => Math.min(Number((prev + 0.25).toFixed(2)), 4));
  }, []);

  // 缩小
  const handleZoomOut = useCallback(() => {
    setScale(prev => Math.max(Number((prev - 0.25).toFixed(2)), 0.4));
  }, []);

  // 顺时针旋转90度
  const handleRotateCw = useCallback(() => {
    setRotate(prev => (prev + 90) % 360);
  }, []);

  // 逆时针旋转90度
  const handleRotateCcw = useCallback(() => {
    setRotate(prev => (prev - 90 + 360) % 360);
  }, []);

  // 水平翻转
  const handleFlipH = useCallback(() => {
    setFlipH(prev => !prev);
  }, []);

  // 垂直翻转
  const handleFlipV = useCallback(() => {
    setFlipV(prev => !prev);
  }, []);

  // 键盘快捷键监听
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        handleZoomOut();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRotateCw();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext, handleZoomIn, handleZoomOut, handleRotateCw]);

  // 全局鼠标移动/松开监听（支持窗口拖动与图片画布平移）
  useEffect(() => {
    if (!isOpen) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isModalDragging) {
        const dx = e.clientX - modalDragStartRef.current.x;
        const dy = e.clientY - modalDragStartRef.current.y;
        setModalOffset({
          x: modalDragStartRef.current.startOffsetX + dx,
          y: modalDragStartRef.current.startOffsetY + dy,
        });
      } else if (isImgDragging) {
        const dx = e.clientX - imgDragStartRef.current.x;
        const dy = e.clientY - imgDragStartRef.current.y;
        setPosition({
          x: imgDragStartRef.current.startX + dx,
          y: imgDragStartRef.current.startY + dy,
        });
      }
    };

    const handleGlobalMouseUp = () => {
      setIsModalDragging(false);
      setIsImgDragging(false);
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isOpen, isModalDragging, isImgDragging]);

  // 窗口顶栏按下开始拖动窗口
  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsModalDragging(true);
    modalDragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startOffsetX: modalOffset.x,
      startOffsetY: modalOffset.y,
    };
  };

  // 图片画布按下开始平移图片
  const handleImgMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsImgDragging(true);
    imgDragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startX: position.x,
      startY: position.y,
    };
  };

  // 图片舞台（画框）内滚轮缩放：以鼠标位置为锚点，保持光标下的像素不漂移
  useEffect(() => {
    if (!isOpen) return;
    const stage = stageRef.current;
    if (!stage) return;

    const handleStageWheel = (e: WheelEvent) => {
      // 阻止底层页面滚动与浏览器默认缩放
      e.preventDefault();
      e.stopPropagation();

      // 归一化步进，兼容鼠标滚轮（±100）与触控板（小增量）
      const raw = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const step = Math.max(-0.3, Math.min(0.3, -raw * 0.0015));
      if (step === 0) return;

      const prevScale = scaleRef.current;
      const nextScale = Math.min(Math.max(Number((prevScale + step).toFixed(3)), 0.4), 4);
      if (nextScale === prevScale) return;
      const ratio = nextScale / prevScale;

      // 光标相对画框中心的偏移量
      const rect = stage.getBoundingClientRect();
      const cursorX = e.clientX - (rect.left + rect.width / 2);
      const cursorY = e.clientY - (rect.top + rect.height / 2);

      scaleRef.current = nextScale;
      setScale(nextScale);
      setPosition(prev => ({
        x: Math.round(cursorX - (cursorX - prev.x) * ratio),
        y: Math.round(cursorY - (cursorY - prev.y) * ratio),
      }));
    };

    stage.addEventListener('wheel', handleStageWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleStageWheel);
  }, [isOpen, images.length]);

  // 画框外滚轮：穿透滚动底层「预检详情」页面（main 滚动容器）
  const handleOuterWheel = (e: React.WheelEvent) => {
    const main = document.querySelector('main');
    if (main) {
      main.scrollTop += e.deltaY;
    }
  };

  if (!isOpen || images.length === 0) return null;

  const currentItem = images[index] || images[0];

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/15 dark:bg-black/35 flex items-center justify-center p-3 sm:p-5 select-none animate-in fade-in duration-150"
      onClick={onClose}
      onWheel={handleOuterWheel}
    >
      {/* 浮动图片展示视窗卡片 (高透背景、不阻挡阅读、支持顶栏拖拽移位) */}
      <div
        className="relative w-full max-w-4xl max-h-[88vh] bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 dark:border-zinc-700/80 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        style={{
          transform: `translate(${modalOffset.x}px, ${modalOffset.y}px)`,
        }}
        onClick={e => e.stopPropagation()}
        onWheel={handleOuterWheel}
      >
        {/* 顶部标题与控制栏（可按住拖拽移动整个放大窗口，方便对照底部文本） */}
        <div
          className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-950/70 cursor-move select-none"
          onMouseDown={handleHeaderMouseDown}
          title="按住此处可拖拽移动预览窗口，方便比对不同位置的表单内容"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200">
              <Move className="w-3.5 h-3.5" />
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-600 border border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800 shrink-0">
              {groupName}
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">
              {currentItem.label}
            </span>
            {images.length > 1 && (
              <span className="text-[11px] text-slate-400 font-mono shrink-0">
                ({index + 1} / {images.length})
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-2 shrink-0 cursor-default"
            onMouseDown={e => e.stopPropagation()}
          >
            {/* 缩放比例指示 */}
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
              {Math.round(scale * 100)}%
            </span>

            {/* 关闭按钮 */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors cursor-pointer"
              title="关闭 (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 中间图片舞台区域（鼠标在画框内滚动滚轮 = 图片放大/缩小） */}
        <div
          ref={stageRef}
          className={`relative flex-1 min-h-[380px] max-h-[64vh] overflow-hidden flex items-center justify-center bg-slate-100/60 dark:bg-zinc-950/60 select-none ${
            isImgDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onMouseDown={handleImgMouseDown}
        >
          {/* 水印标识 */}
          <div
            className="absolute inset-0 pointer-events-none opacity-15 select-none overflow-hidden flex flex-wrap gap-10 p-4"
            style={{ fontSize: '11px', transform: 'rotate(-25deg)' }}
          >
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} className="text-slate-900 dark:text-white font-mono whitespace-nowrap">
                多鑫创联预检·原图比对
              </span>
            ))}
          </div>

          {/* 变换图片主体 */}
          <img
            src={currentItem.src}
            alt={currentItem.label}
            draggable={false}
            style={{
              transform: `translate(${position.x}px, ${position.y}px) rotate(${rotate}deg) scale(${
                scale * (flipH ? -1 : 1)
              }, ${scale * (flipV ? -1 : 1)})`,
              transition: isImgDragging ? 'none' : 'transform 0.15s ease-out',
            }}
            className="max-w-[90%] max-h-[90%] object-contain rounded-lg shadow-sm pointer-events-none select-none"
          />

          {/* 左右两侧切换大箭头 (本区域内图片 > 1 时显示) */}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handlePrev();
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-zinc-800/90 shadow-lg hover:bg-white dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-zinc-200 transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="切换上一张 (←)"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  handleNext();
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-zinc-800/90 shadow-lg hover:bg-white dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-zinc-200 transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="切换下一张 (→)"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* 底部功能工具栏 (MD3 胶囊操作栏：旋转、翻转、缩放、切换) */}
        <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* 本区域内上一张 / 下一张快捷切换 */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={images.length <= 1}
              onClick={handlePrev}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="切换上一张 (←)"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>上一张</span>
            </button>

            <button
              type="button"
              disabled={images.length <= 1}
              onClick={handleNext}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="切换下一张 (→)"
            >
              <span>下一张</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 图像交互工具组：旋转、翻转、放大、缩小、复位 */}
          <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-zinc-800/90 p-1 rounded-xl">
            {/* 逆时针旋转90° */}
            <button
              type="button"
              onClick={handleRotateCcw}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:shadow-2xs transition-all cursor-pointer"
              title="逆时针旋转 90°"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* 顺时针旋转90° */}
            <button
              type="button"
              onClick={handleRotateCw}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:shadow-2xs transition-all cursor-pointer"
              title="顺时针旋转 90° (R)"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-3.5 bg-slate-300 dark:bg-zinc-700 mx-0.5" />

            {/* 水平翻转 */}
            <button
              type="button"
              onClick={handleFlipH}
              className={`p-1.5 rounded-lg hover:shadow-2xs transition-all cursor-pointer ${
                flipH
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200'
              }`}
              title="水平翻转"
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            {/* 垂直翻转 */}
            <button
              type="button"
              onClick={handleFlipV}
              className={`p-1.5 rounded-lg hover:shadow-2xs transition-all cursor-pointer ${
                flipV
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200'
              }`}
              title="垂直翻转"
            >
              <FlipVertical className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-3.5 bg-slate-300 dark:bg-zinc-700 mx-0.5" />

            {/* 缩小 */}
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:shadow-2xs transition-all cursor-pointer"
              title="缩小 (-)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            {/* 放大 */}
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:shadow-2xs transition-all cursor-pointer"
              title="放大 (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-3.5 bg-slate-300 dark:bg-zinc-700 mx-0.5" />

            {/* 复位 */}
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 hover:shadow-2xs text-[11px] font-medium transition-all cursor-pointer"
              title="复位至初始大小、角度与位置"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>复位</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageLightboxModal;
