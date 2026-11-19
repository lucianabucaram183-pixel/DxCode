export type GuyueRiskTier = 'warning' | 'high_risk' | 'exceeded' | 'released' | 'safe';
export type GuyueRiskStatus = '处置中' | '受限' | '待恢复' | '已解除';
export type GuyueMerchantNature = '企业' | '个体户' | '个人';

export interface GuyueRiskMerchantItem {
  id: string;
  /** 商户名称 */
  merchantName: string;
  /** 经营名称 */
  operatingName: string;
  /** 聚合商户号 */
  aggregateMerchantNo: string;
  /** 三方商户号 */
  thirdPartyMerchantNo?: string;
  /** 商户性质：企业、个体户、个人 */
  merchantNature: GuyueMerchantNature;
  /** 所属业务员 */
  salespersonName: string;
  /** 所属分公司 */
  branchCompany: string;
  /** 所属运营中心 */
  operationCenter: string;
  /** 所属集团 */
  groupName: string;
  /** 累计交易总金额 (元) */
  totalAmount: number;
  /** 贷记卡交易金额 (元) */
  creditAmount: number;
  /** 贷记卡占比 (%) */
  creditRatio: number;
  /** 距红线余量 (%) */
  marginToRedLine: number;
  /** 风险档位：warning(50%~55%) / high_risk(55%~60%) / exceeded(≥60%) / released(已解除) */
  riskTier: GuyueRiskTier;
  /** 当前风控状态：处置中 / 受限 / 待恢复 / 已解除 */
  riskStatus: GuyueRiskStatus;
  /** 处置执行动作 */
  actionTaken: string;
  /** 需补充非贷记卡稀释金额 (元) */
  dilutionNeeded: number;
  /** 处置触发时间 (YYYY-MM-DD HH:mm:ss) */
  disposalTriggerTime: string;
  /** 解除处置时间 */
  releaseTime?: string;
  /** 解除操作人 */
  releaseOperator?: string;
  /** 解除原因/审核说明 */
  releaseReason?: string;
  /** 来源：系统自动判定 / 手动添加 */
  source: '系统自动判定' | '手动添加';
  /** 业务/审核备注 */
  remark?: string;
}

export interface GuyueRiskFilterParams {
  /** 商户信息模糊搜索（商户名称 / 经营名称 / 聚合商户号） */
  merchantInfo: string;
  /** 商户性质（多选） */
  merchantNatures: string[];
  /** 风控状态（多选：处置中、受限、待恢复、已解除） */
  riskStatuses: string[];
  /** 贷记卡占比快捷搜索：全部 / 50%~55% / 55%~60% / ≥60% / 已解除 */
  quickRatioTier: string;
  /** 贷记卡占比区间最小值 (%) */
  ratioMin: string;
  /** 贷记卡占比区间最大值 (%) */
  ratioMax: string;
  /** 所属分公司 */
  branchCompany: string;
  /** 所属运营中心 */
  operationCenter: string;
  /** 所属业务员 */
  salespersonName: string;
  /** 所属集团 */
  groupName: string;
  /** 处置触发时间起 (YYYY-MM-DD) */
  triggerDateStart: string;
  /** 处置触发时间止 (YYYY-MM-DD) */
  triggerDateEnd: string;
}

export interface AddRiskMerchantPayload {
  merchantName: string;
  operatingName: string;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo?: string;
  merchantNature: GuyueMerchantNature;
  salespersonName: string;
  branchCompany: string;
  operationCenter: string;
  groupName: string;
  totalAmount: number;
  creditAmount: number;
  creditRatio: number;
  riskStatus: GuyueRiskStatus;
  actionTaken: string;
  remark?: string;
}
