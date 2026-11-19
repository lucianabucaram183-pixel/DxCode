/**
 * 谷雨计划风控记录数据模型与类型定义
 */
import { GuyueMerchantNature, GuyueRiskStatus, GuyueRiskTier } from './guyueRiskMerchant';

/** 风控记录大类分类 */
export type GuyueRiskRecordCategory =
  | '系统自动风控'
  | '系统自动解除'
  | '人工手动风控'
  | '人工手动解除';

/** 风控记录子类型 */
export type GuyueRiskRecordSubType =
  | '超限自动处置'
  | '高危自动受限'
  | '预警关注自动纳管'
  | '自然稀释自动解除'
  | '手动纳管商户'
  | '单笔人工解除'
  | '批量人工解除';

/** 解除/风控依据分类 */
export type GuyueRiskBasisCategory =
  | '系统指标超限'
  | '流水自然稀释'
  | '真实凭据核验'
  | '实地走访排查'
  | '机构专项特批'
  | '外部协查纳管';

/** 单条风控操作流水审计记录 */
export interface GuyueRiskRecordItem {
  /** 记录唯一标识流水号，如 "RC202611190001" */
  id: string;
  recordNo: string;

  /** 关联商户关键主数据 */
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo: string;
  merchantNature: GuyueMerchantNature;

  /** 组织归属快照 */
  salespersonName: string;
  branchCompany: string;
  operationCenter: string;
  groupName: string;

  /** 核心事件类型 */
  category: GuyueRiskRecordCategory;
  subType: GuyueRiskRecordSubType;

  /** 状态变更轨迹 (变更前 -> 变更后) */
  beforeStatus: GuyueRiskStatus | '正常在保';
  afterStatus: GuyueRiskStatus;
  riskTier: GuyueRiskTier;

  /** 触发当时的业务数据快照 (历史不可篡改) */
  totalAmountSnapshot: number; // 当时累计交易金额 (元)
  creditAmountSnapshot: number; // 当时贷记卡金额 (元)
  creditRatioSnapshot: number; // 当时贷记卡占比 (%)
  triggeredThreshold: number; // 当时触发的判定红线 (50% / 55% / 60%)

  /** 执行处置或恢复动作 */
  actionTaken: string;

  /** 处置/解除原因与审核说明 */
  reason: string;
  basisCategory: GuyueRiskBasisCategory;
  approvalNo?: string; // 审批批次号/凭据编号

  /** 操作人与时间 */
  operator: string;
  operatorRole?: string;
  createdAt: string; // "YYYY-MM-DD HH:mm:ss"
}

/** 筛选查询条件 */
export interface GuyueRiskRecordFilterParams {
  merchantInfo: string; // 商户名称/经营名称/聚合号/记录单号
  categories: GuyueRiskRecordCategory[]; // 记录大类多选
  subTypes: GuyueRiskRecordSubType[]; // 子类型多选
  beforeStatuses: string[]; // 变更前状态多选
  afterStatuses: string[]; // 变更后状态多选
  operatorType: string; // "全部" | "系统自动" | "人工操作人"
  branchCompany: string;
  operationCenter: string;
  salespersonName: string;
  groupName: string;
  basisCategory: string;
  dateStart: string; // 发生开始日期 YYYY-MM-DD
  dateEnd: string; // 发生结束日期 YYYY-MM-DD
  quickCategory: string; // "all" | "sys_risk" | "sys_release" | "manual_risk" | "manual_release"
}
