import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  GtgyRiskConfig,
  GtgyTopMerchantItem,
} from '../types/gtgyMonitor';
import {
  DEFAULT_RISK_CONFIG,
  MOCK_MONITOR_MERCHANTS,
} from '../data/gtgyMonitorData';

export const GTGY_RISK_CONFIG_STORAGE_KEY = 'dxcl_gtgy_risk_config';

export interface GtgyRiskConfigUpdateResult {
  success: boolean;
  message: string;
}

const nowString = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/** 同步新旧兼容字段，确保阈值一致 */
function normalizeRiskConfig(raw: Partial<GtgyRiskConfig>, base: GtgyRiskConfig): GtgyRiskConfig {
  const merchantWarningRate = Number(raw.merchantWarningRate ?? raw.warningRate ?? base.merchantWarningRate);
  const merchantDisposalRate = Number(raw.merchantDisposalRate ?? raw.disposalRate ?? base.merchantDisposalRate);
  const overallRedLineRate = Number(raw.overallRedLineRate ?? raw.redLineRate ?? base.overallRedLineRate);

  return {
    overallWarningRate: Number(raw.overallWarningRate ?? base.overallWarningRate),
    overallPersonalStopRate: Number(raw.overallPersonalStopRate ?? base.overallPersonalStopRate),
    overallAllStopRate: Number(raw.overallAllStopRate ?? base.overallAllStopRate),
    overallRedLineRate,
    capacityAlertRatio: Number(raw.capacityAlertRatio ?? base.capacityAlertRatio),
    merchantEntryRate: Number(raw.merchantEntryRate ?? base.merchantEntryRate),
    merchantWarningRate,
    merchantDisposalRate,
    merchantReleaseRate: Number(raw.merchantReleaseRate ?? base.merchantReleaseRate),
    // 兼容字段同步映射
    warningRate: merchantWarningRate,
    disposalRate: merchantDisposalRate,
    redLineRate: overallRedLineRate,
  };
}

/** 校验双侧风控阈值合法性（大盘预警 < 停个人 < 全停 < 100%；单户预警 < 解除 ≤ 处置 ≤ 100%） */
export function validateGtgyRiskConfig(config: GtgyRiskConfig): { valid: boolean; message?: string } {
  const numericFields: Array<[keyof GtgyRiskConfig, string]> = [
    ['overallWarningRate', '预警提醒线'],
    ['overallPersonalStopRate', '停个人商户线'],
    ['overallAllStopRate', '停全部商户线'],
    ['capacityAlertRatio', '单笔大额预警比例'],
    ['merchantEntryRate', '报名准入线'],
    ['merchantWarningRate', '单户预警线'],
    ['merchantReleaseRate', '单户解除线'],
    ['merchantDisposalRate', '单户处置线'],
  ];

  for (const [key, label] of numericFields) {
    const val = config[key];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return { valid: false, message: `${label}必须为有效数字` };
    }
  }

  if (
    config.overallWarningRate <= 0 ||
    config.overallWarningRate >= config.overallPersonalStopRate ||
    config.overallPersonalStopRate >= config.overallAllStopRate ||
    config.overallAllStopRate >= 100
  ) {
    return {
      valid: false,
      message: '大盘风控阈值须满足：0 < 预警提醒线 < 停个人商户线 < 停全部商户线 < 100%',
    };
  }

  if (config.capacityAlertRatio <= 0 || config.capacityAlertRatio > 100) {
    return {
      valid: false,
      message: '单笔大额预警比例须在 1% ~ 100% 之间',
    };
  }

  if (config.merchantEntryRate <= 0 || config.merchantEntryRate > 100) {
    return {
      valid: false,
      message: '报名准入线须在 1% ~ 100% 之间',
    };
  }

  if (
    config.merchantWarningRate <= 0 ||
    config.merchantWarningRate >= config.merchantReleaseRate ||
    config.merchantReleaseRate > config.merchantDisposalRate ||
    config.merchantDisposalRate > 100
  ) {
    return {
      valid: false,
      message: '单户风控阈值须满足：0 < 单户预警线 < 单户解除线 ≤ 单户处置线 ≤ 100%',
    };
  }

  return { valid: true };
}

function nextPatchVersion(current: string): string {
  const match = /^v(\d+)\.(\d+)$/i.exec(current.trim());
  if (!match) return 'v8.1';
  const major = Number(match[1]);
  const minor = Number(match[2]) + 1;
  return `v${major}.${minor}`;
}

export interface GtgyMonitorState {
  /** 双侧风控阈值配置 */
  riskConfig: GtgyRiskConfig;
  /** 配置最近更新时间 */
  updatedAt: string;
  /** 配置版本号（第八版基线为 v8.0） */
  version: string;
  /** 数据截止时间 */
  cutoffTime: string;
  /** 刷新状态 */
  isRefreshing: boolean;
  /** 商户集合 */
  merchants: GtgyTopMerchantItem[];

  /** 更新双侧风控阈值配置（保存前执行顺序校验并持久化） */
  updateRiskConfig: (newConfig: Partial<GtgyRiskConfig>) => GtgyRiskConfigUpdateResult;
  /** 恢复风控方案第八版默认配置 */
  resetRiskConfig: () => void;
  /** 手动触发数据刷新 */
  refreshData: () => Promise<void>;
}

export const useGtgyMonitorStore = create<GtgyMonitorState>()(
  persist(
    (set, get) => ({
      riskConfig: { ...DEFAULT_RISK_CONFIG },
      updatedAt: '2026-11-17 09:00:00',
      version: 'v8.0',
      cutoffTime: '2026-11-17 17:00:00',
      isRefreshing: false,
      merchants: MOCK_MONITOR_MERCHANTS,

      updateRiskConfig: (newConfig) => {
        const merged = normalizeRiskConfig(newConfig, get().riskConfig);
        const validation = validateGtgyRiskConfig(merged);
        if (!validation.valid) {
          return {
            success: false,
            message: validation.message || '阈值配置校验不通过',
          };
        }

        set((state) => ({
          riskConfig: merged,
          updatedAt: nowString(),
          version: nextPatchVersion(state.version),
        }));
        return { success: true, message: '双侧风控线配置已保存并持久化生效' };
      },

      resetRiskConfig: () =>
        set({
          riskConfig: { ...DEFAULT_RISK_CONFIG },
          updatedAt: nowString(),
          version: 'v8.0',
        }),

      refreshData: async () => {
        set({ isRefreshing: true });
        await new Promise((resolve) => setTimeout(resolve, 500));

        const now = new Date(
          2026,
          10,
          17,
          17,
          Math.floor(Math.random() * 15) + 1,
          Math.floor(Math.random() * 60)
        );
        const pad = (n: number) => String(n).padStart(2, '0');
        const timeStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

        set({
          cutoffTime: timeStr,
          isRefreshing: false,
        });
      },
    }),
    {
      name: GTGY_RISK_CONFIG_STORAGE_KEY,
      partialize: (state) => ({
        riskConfig: state.riskConfig,
        updatedAt: state.updatedAt,
        version: state.version,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<GtgyMonitorState> | undefined;
        if (!persisted?.riskConfig) return currentState;
        return {
          ...currentState,
          riskConfig: normalizeRiskConfig(persisted.riskConfig, DEFAULT_RISK_CONFIG),
          updatedAt: persisted.updatedAt || currentState.updatedAt,
          version: persisted.version || currentState.version,
        };
      },
    }
  )
);
