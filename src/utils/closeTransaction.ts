import { create } from 'zustand';

/** 单个字段变更明细 */
export interface CloseApplyChange {
  field: string;
  before: string;
  after: string;
}

/** 批量关停交易申请（待平台审核） */
export interface CloseApplyRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  operatingName?: string;
  aggregatedMerchantId?: string;
  thirdPartyMerchantId?: string;
  channel?: string;
  merchantNature?: string;
  /** 提交时间 YYYY-MM-DD HH:mm:ss */
  submitTime: string;
  /** 提交人 */
  submitter: string;
  /** 变更类型：固定「关停交易」 */
  changeType: '关停交易';
  /** 录入源 */
  source?: string;
  /** 平台审核状态：待审核 / 审核通过 / 审核驳回 */
  auditStatus: string;
  /** 平台审核时间 */
  auditTime?: string;
  /** 平台审核人 */
  auditor?: string;
  /** 平台审核意见 / 驳回原因 */
  auditOpinion?: string;
  /** 变更前后明细（交易状态：开启 → 关闭） */
  changes: CloseApplyChange[];
}

interface CloseApplyState {
  /** 本次会话新增的关停申请（纯内存，刷新后自动清空） */
  addedRecords: CloseApplyRecord[];
  /** 追加关停申请（来自导入关停交易弹窗） */
  appendCloseApplies: (items: CloseApplyRecord[]) => void;
  /** 审核：仅更新内存，刷新后自然回到待审核 */
  updateCloseApplyAudit: (id: string, patch: Partial<CloseApplyRecord>) => void;
  /** 重置 */
  reset: () => void;
}

/**
 * 关停交易申请内存数据源。
 * 刻意 **不使用 persist**：项目约定「刷新后所有数据回归初始状态」，这里只做进程内共享——
 * 提交后跳到商户资料变更审核页能读到最新数据，刷新浏览器即回到初始假数据。
 */
export const useCloseApplyStore = create<CloseApplyState>((set) => ({
  addedRecords: [],

  appendCloseApplies: (items) =>
    set((s) => (items.length ? { addedRecords: [...items, ...s.addedRecords] } : s)),

  updateCloseApplyAudit: (id, patch) =>
    set((s) => ({
      addedRecords: s.addedRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),

  reset: () => set({ addedRecords: [] }),
}));

/** 生成关停申请流水号：CT-日期-时间戳 */
export function nextCloseApplyId(): string {
  return `CT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-6)}`;
}
