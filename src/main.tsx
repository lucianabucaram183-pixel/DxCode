import '@ant-design/v5-patch-for-react-19';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// 全局图片加载失败兜底：外部占位图（如 Unsplash）在离线/受限网络下无法加载时，
// 使用内联 SVG 占位图，避免页面出现破图。
const FALLBACK_IMAGE =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#eef2f7"/><g fill="none" stroke="#cbd5e1" stroke-width="2"><rect x="120" y="90" width="160" height="120" rx="8"/><circle cx="160" cy="130" r="14"/><path d="M128 200l48-40 32 26 28-22 28 30"/></g><text x="200" y="240" font-size="16" fill="#94a3b8" text-anchor="middle" font-family="sans-serif">图片加载失败</text></svg>`,
  );

document.addEventListener(
  'error',
  (e) => {
    const target = e.target as HTMLElement | null;
    if (target && target.tagName === 'IMG') {
      const img = target as HTMLImageElement;
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = 'true';
      img.src = FALLBACK_IMAGE;
    }
  },
  true,
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
