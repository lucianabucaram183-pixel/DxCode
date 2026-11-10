import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RefundTypeOption } from '../types/deviceDeposit';

/** 押金退款设置维度：多鑫退款（平台退款） / 团队退款（团队垫付） */
export type RefundSettingKey = 'duoxin' | 'team';

export interface RefundAuditSetting {
  /** 是否人工审核：关闭后该类型退款申请提交即自动通过 */
  manualAudit: boolean;
  /** 审核角色：拥有这些角色（或超级管理员）的账号可执行通过 / 驳回 */
  auditRoles: string[];
  /** 最近保存时间 */
  updatedAt?: string;
  /** 最近保存操作人 */
  operator?: string;
}

interface DepositRefundSettingsState {
  settings: Record<RefundSettingKey, RefundAuditSetting>;
  /** 保存单个退款类型的设置 */
  saveSetting: (
    key: RefundSettingKey,
    payload: { manualAudit: boolean; auditRoles: string[] },
    operator?: string,
  ) => { success: boolean; message: string };
  /** 恢复默认设置 */
  resetSettings: (operator?: string) => void;
  /** 该退款类型是否需要人工审核 */
  isManualAudit: (refundType?: RefundTypeOption | string) => boolean;
  /** 该退款类型的人工审核角色范围 */
  getAuditRoles: (refundType?: RefundTypeOption | string) => string[];
}

const DEFAULT_SETTINGS: Record<RefundSettingKey, RefundAuditSetting> = {
  duoxin: { manualAudit: true, auditRoles: ['财务主管'] },
  team: { manualAudit: true, auditRoles: ['财务主管'] },
};

/** 退款类型 → 设置维度：团队退款走 team，其余（多鑫 / 常规退款）走 duoxin */
export const resolveRefundSettingKey = (refundType?: RefundTypeOption | string): RefundSettingKey =>
  refundType === '团队退款' ? 'team' : 'duoxin';

const nowString = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

export const useDepositRefundSettingsStore = create<DepositRefundSettingsState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,

      saveSetting: (key, payload, operator) => {
        const roles = Array.from(new Set(payload.auditRoles.filter((r) => !!r && r.trim())));
        if (payload.manualAudit && roles.length === 0) {
          return { success: false, message: '开启人工审核时，请至少选择一个审核角色！' };
        }
        const next: RefundAuditSetting = {
          manualAudit: payload.manualAudit,
          auditRoles: payload.manualAudit ? roles : [],
          updatedAt: nowString(),
          operator: operator || '当前操作人',
        };
        set((state) => ({ settings: { ...state.settings, [key]: next } }));
        return {
          success: true,
          message: `${key === 'team' ? '团队退款' : '多鑫退款'}设置已保存！`,
        };
      },

      resetSettings: (operator) => {
        const stamp = nowString();
        const restored = {
          duoxin: { ...DEFAULT_SETTINGS.duoxin, updatedAt: stamp, operator: operator || '当前操作人' },
          team: { ...DEFAULT_SETTINGS.team, updatedAt: stamp, operator: operator || '当前操作人' },
        };
        set({ settings: restored });
      },

      isManualAudit: (refundType) => {
        const key = resolveRefundSettingKey(refundType);
        return get().settings[key]?.manualAudit !== false;
      },

      getAuditRoles: (refundType) => {
        const key = resolveRefundSettingKey(refundType);
        return get().settings[key]?.auditRoles ?? [];
      },
    }),
    { name: 'deposit-refund-settings-storage' },
  ),
);
