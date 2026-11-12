import type { DeviceDepositRecordItem, RefundApprovalNode, RefundAuditStage } from '../types/deviceDeposit';

/** 押金退款审核阶段全集（顺序即审批顺序） */
export const REFUND_AUDIT_STAGES: RefundAuditStage[] = [
  '团队客服待审核',
  '团队客服已驳回',
  '多鑫客服待审核',
  '多鑫客服已驳回',
  '多鑫财务待审核',
  '多鑫财务已通过',
  '多鑫财务已驳回',
];

/** 待审核阶段选项（用于筛选 / 待办统计） */
export const PENDING_AUDIT_STAGES: RefundAuditStage[] = ['团队客服待审核', '多鑫客服待审核', '多鑫财务待审核'];

/** 三个审批节点名称（与阶段一一对应） */
export const REFUND_AUDIT_NODE_TITLES = ['团队客服审核', '多鑫客服审核', '多鑫财务审核'];

/** 各审批节点对应的待审核 / 已驳回阶段 */
const PENDING_STAGE_BY_INDEX: RefundAuditStage[] = ['团队客服待审核', '多鑫客服待审核', '多鑫财务待审核'];
const REJECTED_STAGE_BY_INDEX: RefundAuditStage[] = ['团队客服已驳回', '多鑫客服已驳回', '多鑫财务已驳回'];

/**
 * 审批节点名称 → 节点下标（团队客服 / 多鑫客服 / 多鑫财务）
 * 兼容历史节点名（如「财务审核」），识别不到时按位置兜底。
 */
const auditNodeIndexByTitle = (title: string, position: number): number => {
  if (title.includes('财务')) return 2;
  if (title.includes('团队')) return 0;
  if (title.includes('客服')) return position > 0 ? 1 : 0;
  return Math.min(position, 2);
};

/**
 * 从历史审批链反推当前审核阶段（兼容仅存审批链、无阶段字段的历史数据）
 */
export function inferStageFromChain(chain?: RefundApprovalNode[]): RefundAuditStage | undefined {
  if (!chain || chain.length === 0) return undefined;
  const auditNodes = chain.filter((n) => n.title !== '申请提交');
  if (auditNodes.length === 0) return undefined;

  const rejectedIdx = auditNodes.findIndex((n) => n.status === '已驳回');
  if (rejectedIdx >= 0) {
    return REJECTED_STAGE_BY_INDEX[auditNodeIndexByTitle(auditNodes[rejectedIdx].title, rejectedIdx)];
  }

  const pendingIdx = auditNodes.findIndex((n) => n.status === '待审核' || n.status === '进行中');
  if (pendingIdx >= 0) {
    return PENDING_STAGE_BY_INDEX[auditNodeIndexByTitle(auditNodes[pendingIdx].title, pendingIdx)];
  }

  return '多鑫财务已通过';
}

/** 阶段是否处于待审核 */
export const isPendingAuditStage = (stage: string): boolean => stage.endsWith('待审核');

/** 阶段是否已驳回 */
export const isRejectedAuditStage = (stage: string): boolean => stage.endsWith('已驳回');

/** 阶段是否已通过（仅多鑫财务通过视为完成） */
export const isApprovedAuditStage = (stage: string): boolean => stage === '多鑫财务已通过';

/** 读取单据当前审核阶段（兼容历史数据：待审核→团队客服待审核 / 审核通过→多鑫财务已通过 / 审核驳回→多鑫财务已驳回） */
export const getAuditStage = (r: Pick<DeviceDepositRecordItem, 'auditStageStatus' | 'auditStatus'>): RefundAuditStage => {
  if (r.auditStageStatus) return r.auditStageStatus;
  if (r.auditStatus === '审核通过') return '多鑫财务已通过';
  if (r.auditStatus === '审核驳回') return '多鑫财务已驳回';
  return '团队客服待审核';
};

/** 阶段对应的审批节点下标（0 团队客服 / 1 多鑫客服 / 2 多鑫财务） */
export const stageNodeIndex = (stage: RefundAuditStage): number => {
  if (stage.startsWith('团队客服')) return 0;
  if (stage.startsWith('多鑫客服')) return 1;
  return 2;
};

/** 阶段对应的审批节点名称 */
export const stageNodeTitle = (stage: RefundAuditStage): string =>
  REFUND_AUDIT_NODE_TITLES[stageNodeIndex(stage)];

/** 通过后进入的下一阶段 */
export const nextStageOnApprove = (stage: RefundAuditStage): RefundAuditStage => {
  if (stage === '团队客服待审核') return '多鑫客服待审核';
  if (stage === '多鑫客服待审核') return '多鑫财务待审核';
  return '多鑫财务已通过';
};

/** 驳回后停留的阶段 */
export const nextStageOnReject = (stage: RefundAuditStage): RefundAuditStage => {
  if (stage === '团队客服待审核') return '团队客服已驳回';
  if (stage === '多鑫客服待审核') return '多鑫客服已驳回';
  return '多鑫财务已驳回';
};

/** 阶段当前应展示的待办文案 */
export const auditStageTodoText = (stage: RefundAuditStage): string => {
  if (isPendingAuditStage(stage)) return `待${stageNodeTitle(stage)}`;
  if (isRejectedAuditStage(stage)) return `${stageNodeTitle(stage)}已驳回`;
  return '审核完成';
};

/** 审核通过后的流转提示（用于操作按钮 / Toast） */
export const approveStageHint = (stage: RefundAuditStage): string => {
  const next = nextStageOnApprove(stage);
  return isApprovedAuditStage(next) ? '通过并完成退款' : `通过并流转至${next}`;
};

/**
 * 依据审核阶段重建审批链（保留历史节点上的审批人 / 时间 / 意见 / 附件）
 * - 已处理节点：已通过 / 已驳回
 * - 当前待审节点：待审核（审批人留空）
 * - 驳回或待审之后的节点不展示
 */
export function buildApprovalChain(params: {
  refundApplicant?: string;
  refundApplyTime?: string;
  /** 旧的审批链，用于保留已完成节点的信息 */
  prevChain?: RefundApprovalNode[];
  /** 目标审核阶段 */
  stage: RefundAuditStage;
  /** 本次操作人（用户账号） */
  operator?: string;
  /** 本次操作时间 */
  time?: string;
  /** 本次审核意见 */
  opinion?: string;
  /** 已完成节点的兜底审批人（如系统自动审核） */
  fallbackOperator?: string;
  /** 已完成节点的兜底时间 */
  fallbackTime?: string;
  /** 已完成节点的兜底意见 */
  fallbackOpinion?: string;
}): RefundApprovalNode[] {
  const {
    refundApplicant,
    refundApplyTime,
    prevChain,
    stage,
    operator,
    time,
    opinion,
    fallbackOperator,
    fallbackTime,
    fallbackOpinion,
  } = params;

  const prevSubmitNode = prevChain?.find((n) => n.title === '申请提交');
  const prevAuditNodes = (prevChain || []).filter((n) => n.title !== '申请提交');
  // 历史节点按名称映射到 0/1/2 号审批节点
  const prevByIndex = new Map<number, RefundApprovalNode>();
  prevAuditNodes.forEach((node, position) => {
    const idx = auditNodeIndexByTitle(node.title, position);
    if (!prevByIndex.has(idx)) prevByIndex.set(idx, node);
  });

  const pendingIdx = isPendingAuditStage(stage) ? stageNodeIndex(stage) : -1;
  const rejectedIdx = isRejectedAuditStage(stage) ? stageNodeIndex(stage) : -1;
  // 本次操作命中的节点：驳回节点 / 刚通过的节点（多鑫财务已通过时为最后一个节点）
  const lastActedIdx = rejectedIdx >= 0 ? rejectedIdx : pendingIdx >= 0 ? pendingIdx - 1 : REFUND_AUDIT_NODE_TITLES.length - 1;

  const nodes: RefundApprovalNode[] = [
    {
      title: '申请提交',
      operator: prevSubmitNode?.operator || refundApplicant || '',
      time: prevSubmitNode?.time || refundApplyTime || '',
      status: '已提交',
    },
  ];

  REFUND_AUDIT_NODE_TITLES.forEach((title, idx) => {
    if (idx > lastActedIdx) {
      // 仅当前待审节点保留一条「待审核」，其余未开始节点不展示
      if (idx === pendingIdx) {
        nodes.push({ title, operator: '', time: '', status: '待审核' });
      }
      return;
    }

    const prev = prevByIndex.get(idx);
    const isCurrent = idx === lastActedIdx;

    if (rejectedIdx === idx) {
      nodes.push({
        title,
        operator: operator || prev?.operator || '',
        time: time || '',
        status: '已驳回',
        opinion: opinion || prev?.opinion || '',
      });
      return;
    }

    nodes.push({
      title,
      operator: isCurrent ? operator || prev?.operator || '' : prev?.operator || fallbackOperator || '',
      time: isCurrent ? time || '' : prev?.time || fallbackTime || '',
      status: '已通过',
      opinion: isCurrent ? opinion || prev?.opinion : prev?.opinion || fallbackOpinion,
      attachmentName: prev?.attachmentName,
      attachmentUrl: prev?.attachmentUrl,
    });
  });

  return nodes;
}
