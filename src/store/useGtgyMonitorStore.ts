import { create } from 'zustand';
import {
  GtgyRiskConfig,
  GtgyTopMerchantItem,
} from '../types/gtgyMonitor';
import {
  DEFAULT_RISK_CONFIG,
  MOCK_MONITOR_MERCHANTS,
} from '../data/gtgyMonitorData';

interface GtgyMonitorState {
  /** 7.10 风控阈值配置 */
  riskConfig: GtgyRiskConfig;
  /** 数据截止时间 */
  cutoffTime: string;
  /** 刷新状态 */
  isRefreshing: boolean;
  /** 商户集合 */
  merchants: GtgyTopMerchantItem[];

  /** 更新风控阈值配置（触发分档自动重新计算） */
  updateRiskConfig: (newConfig: Partial<GtgyRiskConfig>) => void;
  /** 恢复默认阈值 (50% / 55% / 60%) */
  resetRiskConfig: () => void;
  /** 手动触发数据刷新 */
  refreshData: () => Promise<void>;
}

export const useGtgyMonitorStore = create<GtgyMonitorState>((set) => ({
  riskConfig: { ...DEFAULT_RISK_CONFIG },
  cutoffTime: '2026-11-17 17:00:00',
  isRefreshing: false,
  merchants: MOCK_MONITOR_MERCHANTS,

  updateRiskConfig: (newConfig) =>
    set((state) => ({
      riskConfig: { ...state.riskConfig, ...newConfig },
    })),

  resetRiskConfig: () =>
    set({
      riskConfig: { ...DEFAULT_RISK_CONFIG },
    }),

  refreshData: async () => {
    set({ isRefreshing: true });
    // 模拟异步数据拉取
    await new Promise((resolve) => setTimeout(resolve, 600));

    const now = new Date(2026, 10, 17, 17, Math.floor(Math.random() * 15) + 1, Math.floor(Math.random() * 60));
    const pad = (n: number) => String(n).padStart(2, '0');
    const timeStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    set({
      cutoffTime: timeStr,
      isRefreshing: false,
    });
  },
}));
