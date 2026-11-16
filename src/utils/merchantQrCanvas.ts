import { MerchantQrBackground } from '../types/merchantQr';

export interface GenerateMerchantQrCanvasParams {
  background: MerchantQrBackground;
  plateNo: string;
  qrCanvas: HTMLCanvasElement;
  bgImageUrl?: string;
}

/**
 * 绘制并生成商户二维码图片（DataURL），支持「无背景」与「哆鑫宝背景」两种模式
 */
export async function generateMerchantQrImage({
  background,
  plateNo,
  qrCanvas,
  bgImageUrl,
}: GenerateMerchantQrCanvasParams): Promise<string> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法创建 Canvas 2D 绘图上下文');
  }

  if (background === 'none') {
    // ─── 1. 无背景模式：仅展示白色卡片 + 二维码 + NO.xx ───
    const width = 600;
    const height = 700;
    canvas.width = width;
    canvas.height = height;

    // 白色底色
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // 细致内边框，提升无背景时的视觉质感
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, width - 32, height - 32);

    // 居中绘制二维码（上下结构）
    const qrSize = 420;
    const qrX = (width - qrSize) / 2;
    const qrY = 70;
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // 底部居中编号 NO.xx
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 36px "DIN Alternate", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`NO.${plateNo}`, width / 2, 570);

    return canvas.toDataURL('image/png');
  }

  // ─── 2. 哆鑫宝背景模式：高分辨率绘制官方背景模板与白色卡片内上下结构二维码 ───
  // 原图 539 x 900，按 2x 超采样 (1078 x 1800) 输出，确保下载图片超清细腻
  const targetWidth = 1078;
  const targetHeight = 1800;
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const bgImg = new Image();
  bgImg.crossOrigin = 'anonymous';
  const loadPromise = new Promise<void>((resolve, reject) => {
    bgImg.onload = () => resolve();
    bgImg.onerror = () => reject(new Error('哆鑫宝背景模板图片加载失败'));
  });
  bgImg.src = bgImageUrl || '/images/dxb-qr-bg.png';
  await loadPromise;

  // 绘制哆鑫宝背景
  ctx.drawImage(bgImg, 0, 0, targetWidth, targetHeight);

  // 截图模板中白色区域测量坐标（2x 缩放）：
  // minX: 120, maxX: 958, width: 838; minY: 602, maxY: 1446, height: 844; centerX: 539
  const centerX = targetWidth / 2; // 539
  const boxTop = 602;
  const qrSize = 580;
  const qrX = centerX - qrSize / 2;
  const qrY = boxTop + 75; // 677

  // 绘制二维码
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  // 居中绘制编号：NO.xx（上下结构，位于二维码正下方）
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 46px "DIN Alternate", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`NO.${plateNo}`, centerX, 1345);

  return canvas.toDataURL('image/png');
}
