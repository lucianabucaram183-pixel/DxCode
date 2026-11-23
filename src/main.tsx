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

// [DEMO-RESET] 每次手动刷新（整页加载）后自动复位商户演示数据，
// 使手动操作产生的记录 / 变更申请 / 商户编辑覆盖回到「未操作」前的初始状态。
// 整页刷新才会重新执行本文件，SPA 内部路由跳转不会触发，因此不影响会话内的连续操作。
import { resetMerchantDemoData } from './utils/merchantStorage';

declare global {
  interface Window {
    __resetDemoData?: () => void;
  }
}
// 仅在浏览器「刷新/重新加载」时复位演示数据，避免首次打开页面或 SPA 内部切页时误清。
const isReload = (() => {
  try {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return entry?.type === 'reload';
  } catch {
    // 兼容旧浏览器
    return (window.performance as any)?.navigation?.type === 1;
  }
})();
if (isReload) {
  resetMerchantDemoData();
  // 刷新后一并回到演示初始页：重置地址栏，使面包屑与页签不再停留在上次操作的业务页面。
  // 仅处理业务页，登录页仍按原逻辑由路由守卫决定去向。
  if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
    window.history.replaceState(null, '', '/');
  }
}
// 保留手动触发入口，便于在控制台随时还原：window.__resetDemoData()
window.__resetDemoData = resetMerchantDemoData;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
