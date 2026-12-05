import { create } from 'zustand';

/** 批量申请中的单个商户明细（与批量审核表明细一致） */
export interface BatchAuditDetailRow {
  merchantName: string;
  thirdPartyMerchantId?: string;
  aggregatedMerchantId?: string;
  legalPerson?: string;
  salesPerson?: string;
  /** 所属团队 / 运营中心 / 分公司（用于导出明细） */
  teamName?: string;
  opsCenter?: string;
  branchOffice?: string;
  /** 导入信息实际匹配到的通道（手动操作区为历史入网通道，可多条） */
  matchedImportChannel?: string;
  /** 商户当前使用通道 */
  currentChannel?: string;
  /** 7天内交易笔数（不含已退款笔数） */
  txnCount7d?: string;
  /** 正在变更的信息，如「正在变更结算卡」 */
  changingInfo?: string;
  /** 绑定设备/硬件/软件数量 */
  deviceCount?: string;
  reason: string;
}

/** 批量变更活动申请中的单个商户明细（类型 === '批量变更活动'） */
export interface BatchActivityChangeDetail {
  merchantName: string; // 商户名称
  thirdPartyMerchantNo: string; // 三方商户号
  region: string; // 所属区域
  oldActivity: string; // 原活动
  newActivity: string; // 新活动
  /** 审核通过后的流转状态：待确认 / 已确认 */
  merchantConfirm?: string;
  /** 审核通过后的流转状态：待审核 / 已通过 / 已驳回 */
  thirdAudit?: string;
}

/** 由导入弹窗（批量清除商户 / 批量关停）提交的批量审核申请 */
export interface BatchAuditApplication {
  id: string;
  type: string;
  count: number;
  channel: string;
  applicant: string;
  applyTime: string;
  auditStatus: string;
  auditor: string;
  auditTime: string;
  /** 驳回原因（仅「审核驳回」时有值） */
  rejectReason?: string;
  details: BatchAuditDetailRow[];
  /** 批量变更活动明细（仅 type === '批量变更活动' 时存在） */
  activityDetails?: BatchActivityChangeDetail[];
  /** 批量切换通道时选定的报名活动（仅 type === '批量切换通道' 时存在） */
  activity?: string;
}

interface BatchAuditState {
  /** 本次会话新增的批量审核申请（纯内存，刷新后自动清空） */
  addedApplications: BatchAuditApplication[];
  /** 追加批量审核申请（来自导入清除商户 / 导入批量关停交易） */
  appendApplication: (app: BatchAuditApplication) => void;
  /** 回写审核结果（审核状态 / 审核人 / 审核时间 / 驳回原因） */
  updateAudit: (
    id: string,
    patch: Partial<Pick<BatchAuditApplication, 'auditStatus' | 'auditor' | 'auditTime' | 'rejectReason'>>
  ) => void;
  /** 重置 */
  reset: () => void;
}

/**
 * 批量审核申请内存数据源。
 * 刻意 **不使用 persist**：项目约定「刷新后所有数据回归初始状态」，这里只做进程内共享——
 * 提交后跳到批量审核页能读到最新数据，刷新浏览器即回到初始假数据。
 */
export const useBatchAuditStore = create<BatchAuditState>((set) => ({
  addedApplications: [],

  appendApplication: (app) =>
    set((s) => ({ addedApplications: [app, ...s.addedApplications] })),

  updateAudit: (id, patch) =>
    set((s) => ({
      addedApplications: s.addedApplications.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    })),

  reset: () => set({ addedApplications: [] }),
}));

/** 生成批量审核申请流水号 */
export function nextBatchAuditId(): string {
  return `BA-${Date.now().toString(36).toUpperCase()}`;
}
