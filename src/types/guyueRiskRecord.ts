/**
 * 谷雨计划风控记录数据模型与类型定义（PRD v2.22 / 风控方案第八版）
 */
import {
  GuyueMerchantNature,
  GuyueRiskStatus,
  GuyueRiskTier,
} from './guyueRiskMerchant';

/** 风控记录范围：单户风控与解除 vs 大盘关闸与容量预警 */
export type GuyueRiskRecordScope = 'merchant' | 'overall';

/** 时间类型（与系统现有快捷时间类型保持一致，多选并集） */
export type GuyueRiskTimeType = '本日' | '本周' | '本月' | '本年';

/** 标准事件状态：所有留痕统一归并为四态 */
export type GuyueRiskEventState = '风险预警' | '风控触发' | '升级处置' | '风控解除';

/** 风控记录大类分类 */
export type GuyueRiskRecordCategory =
  | '系统自动风控'
  | '系统自动解除'
  | '人工手动风控'
  | '人工手动解除'
  | '大盘关闸触发'
  | '大盘关闸恢复'
  | '容量预警触发';

/** 风控记录子类型 */
export type GuyueRiskRecordSubType =
  | '超限自动处置'
  | '预警关注纳管'
  | '达标自动解除'
  | '手动纳管商户'
  | '单笔人工解除'
  | '批量人工解除'
  | '关闸一线停个人'
  | '关闸二线全停'
  | '大盘回落恢复'
  | '单笔容量预警';

/** 解除/风控依据分类 */
export type GuyueRiskBasisCategory =
  | '系统指标超限'
  | '占比回落自动解除'
  | '真实凭据核验'
  | '实地走访排查'
  | '机构专项特批'
  | '外部协查纳管'
  | '大盘水位关闸'
  | '大盘容量实时预警';

/** 单条风控操作流水审计记录 */
export interface GuyueRiskRecordItem {
  /** 记录唯一标识流水号，如 "RC202611190001" */
  id: string;
  recordNo: string;
  /** 记录归属范围 */
  recordScope: GuyueRiskRecordScope;

  /** 关联商户关键主数据（大盘记录时为通道汇总标识） */
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo: string;
  merchantNature: GuyueMerchantNature | '大盘通道';

  /** 组织归属快照 */
  salespersonName: string;
  /** 业务员账号快照 */
  salespersonAccount?: string;
  branchCompany: string;
  operationCenter: string;
  groupName: string;

  /** 核心事件类型 */
  category: GuyueRiskRecordCategory;
  subType: GuyueRiskRecordSubType;

  /** 状态变更轨迹 (变更前 -> 变更后) */
  beforeStatus: GuyueRiskStatus | '正常在保' | '大盘正常' | '大盘预警' | '关闸一线' | '关闸二线';
  afterStatus: GuyueRiskStatus | '大盘预警' | '关闸一线' | '关闸二线' | '大盘恢复' | '容量预警';
  riskTier: GuyueRiskTier;

  /** 触发当时的业务数据快照 (历史不可篡改) */
  totalAmountSnapshot: number; // 当时累计/大盘近7天交易总额 T (元)
  creditAmountSnapshot: number; // 当时贷记卡金额 C (元)
  creditRatioSnapshot: number; // 当时贷记卡占比 (%)
  triggeredThreshold: number; // 当时触发的判定线 (%)

  /** 单户处置附加字段 */
  zfbDisablePayChannels?: string; // 如 creditCard,creditCardExpress,creditCardCartoon

  /** 大盘关闸与容量预警附加字段 */
  channelCode?: string; // 通道标识，如 国通-GY
  capacityDSnapshot?: number; // 现算 D = (0.6×T - C) ÷ 0.4
  singleTxnAmountSnapshot?: number; // 触发容量预警的单笔贷记卡金额
  capacityAlertRatioSnapshot?: number; // 容量预警触发比例 (默认 10%)
  stopScope?: string; // 停收范围（如：停个人贷记卡+停个人报名 / 全停贷记卡 / 仅预警）
  recoveredAt?: string; // 恢复时间（YYYY-MM-DD HH:mm:ss 或 持续管控中）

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
  merchantInfo: string; // 商户名称/经营名称/聚合号/记录单号/停收范围
  /** 时间类型（多选：本日 / 本周 / 本月 / 本年，取并集） */
  timeTypes: GuyueRiskTimeType[];
  operatorType: string; // "全部" | "系统自动" | "人工操作人"
  /** 所属分公司（输入框模糊匹配） */
  branchCompany: string;
  /** 所属运营中心（输入框模糊匹配） */
  operationCenter: string;
  /** 所属业务员（输入框，匹配账号或姓名） */
  salespersonName: string;
  /** 所属集团（多选） */
  groupNames: string[];
  /** 事件状态："全部" | "风险预警" | "风控触发" | "升级处置" | "风控解除" */
  eventState: string;
  dateStart: string; // 发生开始日期 YYYY-MM-DD
  dateEnd: string; // 发生结束日期 YYYY-MM-DD
}
