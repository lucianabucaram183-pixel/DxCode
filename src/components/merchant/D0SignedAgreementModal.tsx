import React, { useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';

/** 签署协议图片渲染所需的商户信息（仅取展示字段，避免与列表 Merchant 类型耦合） */
export interface SignedAgreementMerchant {
  merchantName: string;
  legalPerson?: string;
  contactPerson?: string;
  accountHolderName?: string;
  accountNumber?: string;
  idNumber?: string;
  aggregatedMerchantId?: string;
  onboardingTime?: string;
  createTime?: string;
}

export interface D0SignedAgreementModalProps {
  merchant: SignedAgreementMerchant;
  onClose: () => void;
  onToast?: (text: string, type?: 'success' | 'error' | 'info') => void;
}

/** 图片画布尺寸（A4 比例，单位 px） */
const PAGE_W = 794;
const PAGE_H = 1123;
const PAGE_PAD = 68;
const CONTENT_W = PAGE_W - PAGE_PAD * 2;
const BODY_SIZE = 15;
const LINE_H = 28;
const FONT_FAMILY = '"Songti SC", SimSun, "Noto Serif CJK SC", serif';

/** XML 转义（商户名称可能含 & < > 等字符） */
const escapeXml = (text: string) =>
  text.replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[ch] as string));

/** 单字符近似宽度：中文按 1 个字宽，西文/数字按 0.55 */
const charWidth = (ch: string, size: number) => (/[\x00-\xff]/.test(ch) ? size * 0.55 : size);

/** 行首不宜出现的标点（避免标点单独成行） */
const TRAILING_PUNCT = '，。；：、）》”’！？';

/** 按可用宽度折行（SVG 无自动换行，需手工分行） */
const wrapText = (text: string, maxWidth: number, size: number) => {
  const lines: string[] = [];
  let current = '';
  let width = 0;
  for (const ch of text) {
    const w = charWidth(ch, size);
    if (width + w > maxWidth && current) {
      lines.push(current);
      current = ch;
      width = w;
    } else {
      current += ch;
      width += w;
    }
  }
  if (current) lines.push(current);
  // 把只剩标点的末行并回上一行，避免出现孤立标点
  for (let i = lines.length - 1; i > 0; i -= 1) {
    if (lines[i].length <= 2 && Array.from(lines[i]).every((ch) => TRAILING_PUNCT.includes(ch))) {
      lines[i - 1] += lines[i];
      lines.splice(i, 1);
    }
  }
  return lines;
};

/** 结算账户脱敏：保留前 4 位与后 4 位 */
const maskAccount = (value?: string) => {
  const text = (value || '').replace(/\s/g, '');
  if (!text) return '—';
  if (text.length <= 8) return text;
  return `${text.slice(0, 4)} **** **** ${text.slice(-4)}`;
};

/** 身份证号脱敏：保留前 6 位与后 4 位 */
const maskIdNumber = (value?: string) => {
  const text = (value || '').replace(/\s/g, '');
  if (!text) return '—';
  if (text.length <= 10) return text;
  return `${text.slice(0, 6)}********${text.slice(-4)}`;
};

/** 取签署日期：优先入网时间（D0 开通时签署），无则回退创建时间 */
const resolveSignedDate = (merchant: SignedAgreementMerchant) => {
  const source = merchant.onboardingTime || merchant.createTime || '';
  const match = source.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return { year: '2026', month: '01', day: '01', text: '2026-01-01' };
  const [, year, month, day] = match;
  return { year, month, day, text: `${year}-${month}-${day}` };
};

/** 生成「笔笔提（D+0）结算业务开通承诺函」签署件图片（SVG data URL） */
const buildAgreementImage = (merchant: SignedAgreementMerchant) => {
  const legalPerson = merchant.legalPerson || merchant.contactPerson || '—';
  const accountHolder = merchant.accountHolderName || merchant.merchantName;
  const signed = resolveSignedDate(merchant);

  const parts: string[] = [];
  let y = 186;

  const pushText = (text: string, x: number, size: number, extra = '') => {
    parts.push(
      `<text x="${x}" y="${y}" font-size="${size}" font-family='${FONT_FAMILY}' fill="#1a1a1a" ${extra}>${escapeXml(text)}</text>`
    );
  };

  /** 段落：自动折行 */
  const pushParagraph = (text: string, indent = 0, gapAfter = 8) => {
    // 预留 1 个字宽余量，便于把末尾标点并回上一行
    const lines = wrapText(text, CONTENT_W - indent - BODY_SIZE, BODY_SIZE);
    lines.forEach((line, index) => {
      pushText(line, PAGE_PAD + (index === 0 ? indent : 0), BODY_SIZE);
      y += LINE_H;
    });
    y += gapAfter;
  };

  // 抬头：致 / 法定代表人 / 结算账户
  pushParagraph(`致：哆鑫宝支付平台（多鑫创联）`, 0, 4);
  pushParagraph(`法定代表人姓名：${legalPerson}　　结算账户：${accountHolder} ${maskAccount(merchant.accountNumber)}`, 0, 12);

  // 正文
  pushParagraph(
    '因业务经营需要，现向贵司申请开通“笔笔提（D+0）实时结算”服务。本公司已充分了解该服务的结算规则、风险特征及相关责任，现就有关事项向贵司作出如下承诺：',
    30,
    10
  );
  pushParagraph(
    '1.本公司/个人提交的入网经营信息均真实、完整、有效，不存在伪造、变造或借用他人材料的情形；',
    0,
    10
  );
  pushParagraph(
    '2.本公司/个人承诺，通过贵司受理渠道发生的每一笔交易均基于真实、合法的商品销售或服务提供；实时结算取得的资金均为本公司自身合法经营收入，用于本公司正常经营支出，不用于非法用途；',
    0,
    10
  );
  pushParagraph(
    '3.本公司/个人确认已阅读并理解实时结算的到账时间、结算周期、手续费计费方式，以及遇法定节假日、银行清算窗口关闭、系统维护、清算机构或银行系统故障时的顺延规则，并同意按协议约定执行。',
    0,
    16
  );

  // 签署区（靠页面底部，符合纸质承诺函版式）
  const signX = 372;
  y = Math.max(y + 26, PAGE_H - 300);
  pushText(`承诺人（商户）签字/盖章：${merchant.merchantName}`, signX, 14);
  y += LINE_H;
  pushText(`商户身份证号：${maskIdNumber(merchant.idNumber)}`, signX, 14);
  y += LINE_H;
  pushText(`签署日期：${signed.year} 年 ${signed.month} 月 ${signed.day} 日`, signX, 14);

  // 红色印章（压在签署区右下方，避免遮挡签署文字）
  const sealCx = PAGE_W - 176;
  const sealCy = y + 96;
  const seal = `
    <g opacity="0.86" transform="rotate(-11 ${sealCx} ${sealCy})">
      <circle cx="${sealCx}" cy="${sealCy}" r="72" fill="none" stroke="#c62828" stroke-width="3"/>
      <circle cx="${sealCx}" cy="${sealCy}" r="63" fill="none" stroke="#c62828" stroke-width="1"/>
      <text x="${sealCx}" y="${sealCy - 4}" text-anchor="middle" font-size="16" font-weight="bold" fill="#c62828" font-family='${FONT_FAMILY}'>哆鑫宝支付</text>
      <text x="${sealCx}" y="${sealCy + 20}" text-anchor="middle" font-size="13" fill="#c62828" font-family='${FONT_FAMILY}'>业务专用章</text>
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">
  <rect width="${PAGE_W}" height="${PAGE_H}" fill="#ffffff"/>
  <rect x="18" y="18" width="${PAGE_W - 36}" height="${PAGE_H - 36}" fill="none" stroke="#e2e8f0" stroke-width="1"/>
  <text x="${PAGE_W / 2}" y="120" text-anchor="middle" font-size="27" font-weight="bold" fill="#111111" font-family='${FONT_FAMILY}'>笔笔提（D+0）结算业务开通承诺函</text>
  <line x1="${PAGE_PAD}" y1="146" x2="${PAGE_W - PAGE_PAD}" y2="146" stroke="#111111" stroke-width="1"/>
  ${parts.join('\n  ')}
  ${seal}
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/**
 * 已签署协议图片预览（结算周期为 D0 的商户）
 * 图片内容依据「笔笔提（D+0）业务开通承诺函」生成，商户信息自动回填。
 */
export default function D0SignedAgreementModal({ merchant, onClose, onToast }: D0SignedAgreementModalProps) {
  const [downloading, setDownloading] = useState(false);
  const imageUrl = useMemo(() => buildAgreementImage(merchant), [merchant]);
  const signedDate = resolveSignedDate(merchant).text;

  /** 下载为 PNG：把 SVG 绘制到 canvas 后导出，保证下载物是图片 */
  const handleDownload = () => {
    setDownloading(true);
    const image = new Image();
    image.onload = () => {
      try {
        const scale = 2;
        const canvas = document.createElement('canvas');
        canvas.width = PAGE_W * scale;
        canvas.height = PAGE_H * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas unavailable');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `${merchant.merchantName}-笔笔提D0业务开通承诺函.png`;
        link.click();
        onToast?.('已下载签署协议图片', 'success');
      } catch {
        onToast?.('图片下载失败，请重试', 'error');
      } finally {
        setDownloading(false);
      }
    };
    image.onerror = () => {
      setDownloading(false);
      onToast?.('图片加载失败，请重试', 'error');
    };
    image.src = imageUrl;
  };

  return (
    <div
      className="fixed inset-0 z-[10002] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl animate-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">已签署协议</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                已签署
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-zinc-400">
              {merchant.merchantName} · 笔笔提（D+0）结算业务开通承诺函 · 签署日期 {signedDate}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* 协议图片 */}
        <div className="flex-1 overflow-auto bg-slate-100 p-5 dark:bg-zinc-950">
          <img
            src={imageUrl}
            alt={`${merchant.merchantName} 笔笔提（D+0）结算业务开通承诺函`}
            className="mx-auto block w-full max-w-[720px] rounded-xl bg-white shadow-lg ring-1 ring-slate-200/70 dark:ring-zinc-800"
          />
        </div>

        {/* 底部操作 */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-5 py-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-600 px-4 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download size={14} />
            {downloading ? '下载中…' : '下载图片'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl bg-slate-100 px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
