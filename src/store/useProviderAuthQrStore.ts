import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ProviderAuthQrFormPayload,
  ProviderAuthQrItem,
  PayChannelType,
} from '../types/providerAuthQr';

/** 格式化当前时间为 YYYY-MM-DD HH:mm:ss */
export function formatDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * 基于文本种子生成确定性 SVG 二维码 Data URI，
 * 保证离线环境下所有初始示例数据均能稳定高清渲染。
 */
export function createMockQrSvgDataUri(seed: string, payChannel: PayChannelType): string {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const nextBit = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) % 2 === 1;
  };

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const isFinderDark = (r: number, c: number) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const accent = payChannel === '微信' ? '#07C160' : '#1677FF';
  const rects: string[] = [];

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let dark = false;
      if (isFinder(r, c)) {
        dark = isFinderDark(r, c);
      } else if (
        (r === 7 && (c < 8 || c >= size - 8)) ||
        (c === 7 && (r < 8 || r >= size - 8)) ||
        (r === size - 8 && c < 8)
      ) {
        dark = false;
      } else {
        dark = nextBit();
      }
      if (dark) {
        rects.push(`<rect x="${c + 2}" y="${r + 2}" width="1" height="1"/>`);
      }
    }
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 4} ${size + 4}" shape-rendering="crispEdges">`,
    `<rect width="${size + 4}" height="${size + 4}" fill="#ffffff"/>`,
    `<g fill="#0f172a">${rects.join('')}</g>`,
    `<rect x="10.2" y="10.2" width="4.6" height="4.6" rx="1" fill="#ffffff"/>`,
    `<rect x="10.9" y="10.9" width="3.2" height="3.2" rx="0.7" fill="${accent}"/>`,
    `</svg>`,
  ].join('');

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CHANNEL_SLUGS: Record<string, string> = {
  易生: 'yisheng',
  乐刷: 'leshua',
  富友: 'fuyou',
  银盛: 'yinsheng',
  国通: 'guotong',
  易生特殊费率: 'yisheng-special',
  中投: 'zhongtou',
  兴业自收单: 'xingye',
  拉卡拉: 'lakala',
  平安自收单: 'pingan',
  '华夏自收单-GT': 'huaxia-gt',
  '18费率通道': 'rate18',
  '国通-GY': 'guotong-gy',
};

export function buildProviderQrUrl(channel: string, payChannel: PayChannelType, suffix: string): string {
  const chSlug = CHANNEL_SLUGS[channel] || encodeURIComponent(channel);
  const paySlug = payChannel === '微信' ? 'wechat' : 'alipay';
  return `https://cdn.dxcl-erp.com/provider-auth-qr/${chSlug}-${paySlug}-${suffix}.png`;
}

function createSeedItem(
  index: number,
  channel: string,
  payChannel: PayChannelType,
  operator: string,
  operatedAt: string
): ProviderAuthQrItem {
  const id = `paqr-${String(index).padStart(3, '0')}`;
  const suffix = String(1000 + index);
  return {
    id,
    channel,
    payChannel,
    qrImage: createMockQrSvgDataUri(`${id}-${channel}-${payChannel}`, payChannel),
    qrUrl: buildProviderQrUrl(channel, payChannel, suffix),
    fileName: `${channel}-${payChannel}服务商认证码.png`,
    operator,
    operatedAt,
  };
}

const INITIAL_ITEMS: ProviderAuthQrItem[] = [
  createSeedItem(1, '国通-GY', '微信', '张伟', '2026-11-10 15:42:18'),
  createSeedItem(2, '国通-GY', '支付宝', '张伟', '2026-11-10 15:45:03'),
  createSeedItem(3, '易生', '微信', '李敏', '2026-11-08 11:20:45'),
  createSeedItem(4, '易生', '支付宝', '李敏', '2026-11-08 11:24:12'),
  createSeedItem(5, '国通', '微信', '王强', '2026-11-05 09:38:27'),
  createSeedItem(6, '国通', '支付宝', '王强', '2026-11-05 09:41:50'),
  createSeedItem(7, '银盛', '微信', '赵雪', '2026-11-03 16:15:33'),
  createSeedItem(8, '银盛', '支付宝', '赵雪', '2026-11-03 16:19:08'),
  createSeedItem(9, '乐刷', '微信', '系统管理员', '2026-10-29 14:05:19'),
  createSeedItem(10, '乐刷', '支付宝', '系统管理员', '2026-10-29 14:08:44'),
  createSeedItem(11, '富友', '微信', '陈晨', '2026-10-25 10:30:11'),
  createSeedItem(12, '拉卡拉', '支付宝', '陈晨', '2026-10-22 17:12:56'),
  createSeedItem(13, '中投', '微信', '张伟', '2026-10-18 13:47:02'),
  createSeedItem(14, '兴业自收单', '微信', '李敏', '2026-10-15 10:11:39'),
  createSeedItem(15, '华夏自收单-GT', '支付宝', '王强', '2026-10-12 09:26:51'),
  createSeedItem(16, '平安自收单', '微信', '赵雪', '2026-10-09 18:04:15'),
];

interface ProviderAuthQrState {
  items: ProviderAuthQrItem[];
  addItem: (payload: ProviderAuthQrFormPayload, operator: string) => ProviderAuthQrItem;
  updateItem: (id: string, payload: ProviderAuthQrFormPayload, operator: string) => void;
  deleteItem: (id: string) => void;
  resetDemoData: () => void;
}

export const useProviderAuthQrStore = create<ProviderAuthQrState>()(
  persist(
    (set) => ({
      items: INITIAL_ITEMS,
      addItem: (payload, operator) => {
        const now = new Date();
        const newItem: ProviderAuthQrItem = {
          id: `paqr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          channel: payload.channel,
          payChannel: payload.payChannel,
          qrImage: payload.qrImage,
          qrUrl: payload.qrUrl,
          fileName: payload.fileName,
          operator,
          operatedAt: formatDateTime(now),
        };
        set((state) => ({
          items: [newItem, ...state.items],
        }));
        return newItem;
      },
      updateItem: (id, payload, operator) => {
        const operatedAt = formatDateTime(new Date());
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  channel: payload.channel,
                  payChannel: payload.payChannel,
                  qrImage: payload.qrImage,
                  qrUrl: payload.qrUrl,
                  fileName: payload.fileName ?? item.fileName,
                  operator,
                  operatedAt,
                }
              : item
          ),
        }));
      },
      deleteItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
      },
      resetDemoData: () => set({ items: INITIAL_ITEMS }),
    }),
    {
      name: 'dxcl_provider_auth_qr_storage_v1',
    }
  )
);
