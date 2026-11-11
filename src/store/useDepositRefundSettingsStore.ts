import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** 押金退款方式（可多选，至少勾选一个） */
export type DepositRefundMethod = '多鑫退款' | '团队退款';

/** 全部可配置的押金退款方式 */
export const DEPOSIT_REFUND_METHODS: DepositRefundMethod[] = ['多鑫退款', '团队退款'];

export interface DepositRefundSettingsPayload {
  /** 押金退款方式：多选，至少一个 */
  refundMethods: DepositRefundMethod[];
  /** 多鑫客服人工审核：true=需人工审核；false=系统自动完成多鑫客服审核环节 */
  manualAuditByCs: boolean;
}

interface DepositRefundSettingsState extends DepositRefundSettingsPayload {
  /** 最近保存时间 */
  updatedAt?: string;
  /** 最近保存操作人 */
  operator?: string;
  /** 保存设置（校验：退款方式至少勾选一个） */
  saveSettings: (payload: DepositRefundSettingsPayload, operator?: string) => { success: boolean; message: string };
  /** 恢复默认设置 */
  resetSettings: (operator?: string) => void;
  /** 该退款方式是否已启用 */
  isRefundMethodEnabled: (method?: string) => boolean;
  /** 多鑫客服是否需要人工审核（false 表示系统自动完成该审核环节） */
  isManualAuditByCs: () => boolean;
}

const DEFAULT_SETTINGS: DepositRefundSettingsPayload = {
  refundMethods: ['多鑫退款', '团队退款'],
  manualAuditByCs: true,
};

const nowString = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/** 去重并只保留合法枚举，顺序按 DEPOSIT_REFUND_METHODS */
const normalizeMethods = (methods: string[]): DepositRefundMethod[] =>
  DEPOSIT_REFUND_METHODS.filter((m) => methods.includes(m));

export const useDepositRefundSettingsStore = create<DepositRefundSettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,

      saveSettings: (payload, operator) => {
        const methods = normalizeMethods(payload.refundMethods);
        if (methods.length === 0) {
          return { success: false, message: '押金退款方式至少需要勾选一个（多鑫退款 / 团队退款）！' };
        }
        set({
          refundMethods: methods,
          manualAuditByCs: payload.manualAuditByCs,
          updatedAt: nowString(),
          operator: operator || '当前操作人',
        });
        return { success: true, message: '押金退款设置已保存并生效！' };
      },

      resetSettings: (operator) => {
        set({
          ...DEFAULT_SETTINGS,
          updatedAt: nowString(),
          operator: operator || '当前操作人',
        });
      },

      isRefundMethodEnabled: (method) => {
        if (!method) return false;
        return get().refundMethods.includes(method as DepositRefundMethod);
      },

      isManualAuditByCs: () => get().manualAuditByCs !== false,
    }),
    { name: 'deposit-refund-settings-storage' },
  ),
);
