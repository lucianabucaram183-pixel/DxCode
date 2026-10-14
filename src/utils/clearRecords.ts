import { create } from 'zustand';

/** 批量申请中的单商户明细 */
export interface BatchSubItem {
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  merchantAuditStatus: string;
  channel: string;
  thirdPartyMerchantId: string;
  legalPersonName: string;
  salesmanName: string;
  clearType: string;
  clearReason: string;
  orgStructure: string;
  deviceBinding: string;
  serviceFeeRefund: string;
  serviceFeeRefundTime: string;
}

/** 清除商户记录 */
export interface ClearRecord {
  id: string;
  merchantId: string;
  createTime: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  auditStatus: string;
  /** 商户入网审核状态（入网过程，与清除申请的审核结果区分） */
  merchantAuditStatus: string;
  channel: string;
  merchantNature: string;
  settlementType: string;
  thirdPartyMerchantId: string;
  operator: string;
  operatorAccount: string;
  clearType: string;
  clearReason: string;
  source: string;
  auditPerson: string;
  auditTime: string;
  clearTime: string;
  deviceBinding: string;
  serviceFeeRefund: string;
  serviceFeeRefundTime: string;
  orgStructure: string;
  salesmanName: string;
  rejectReason?: string;
  /** 是否为批量申请：一行代表多个商户 */
  isBatch?: boolean;
  /** 批量申请包含的子商户明细（仅 isBatch 行有值） */
  batchItems?: BatchSubItem[];
}

interface ClearRecordsState {
  /** 本次会话新增的清除申请（纯内存，刷新后自动清空） */
  addedRecords: ClearRecord[];
  /** 追加清除申请（来自导入清除弹窗 / 单商户清除弹窗） */
  appendClearRecords: (items: ClearRecord[]) => void;
  /** 审核：仅更新内存，刷新后自然回到待审核 */
  updateClearAudit: (id: string, patch: Partial<ClearRecord>) => void;
  /** 批量审核：仅更新内存 */
  batchUpdateClearAudit: (ids: string[], patch: Partial<ClearRecord>) => void;
  /** 重置（关闭弹窗等场景可选调用） */
  reset: () => void;
}

/**
 * 清除记录内存数据源。
 *
 * 刻意 **不使用 persist**：项目约定「刷新后所有数据回归初始状态」，
 * 因此这里只做进程内共享——SPA 内路由跳转不会重新执行模块，
 * 提交后跳到清除商户记录页能读到最新数据，刷新浏览器即回到初始假数据。
 */
export const useClearRecordsStore = create<ClearRecordsState>((set) => ({
  addedRecords: [],

  appendClearRecords: (items) =>
    set((s) => (items.length ? { addedRecords: [...items, ...s.addedRecords] } : s)),

  updateClearAudit: (id, patch) =>
    set((s) => ({
      addedRecords: s.addedRecords.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    })),

  batchUpdateClearAudit: (ids, patch) =>
    set((s) => ({
      addedRecords: s.addedRecords.map((r) => (ids.includes(r.id) ? { ...r, ...patch } : r)),
    })),

  reset: () => set({ addedRecords: [] }),
}));

/** 生成清除申请流水号：CR-日期-时间戳，刷新后不会与初始数据冲突 */
export function nextClearRecordId(): string {
  return `CR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-6)}`;
}

/** 当前时间，格式 YYYY-MM-DD HH:mm:ss */
export function nowText(): string {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}