export type GuyueRiskTier = 'normal' | 'warning' | 'disposal' | 'released';
export type GuyueRiskStatus = '正常' | '预警关注' | '处置中' | '已解除';
export type GuyueMerchantNature = '企业' | '个体户' | '个人';

/** 固定禁用贷记卡渠道参数（严禁传入 credit_group） */
export const GUYUE_DISABLE_CREDIT_CHANNELS =
  'creditCard,creditCardExpress,creditCardCartoon' as const;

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
  /** 所属业务员账号 */
  salespersonAccount?: string;
  /** 所属分公司 */
  branchCompany: string;
  /** 所属运营中心 */
  operationCenter: string;
  /** 所属集团 */
  groupName: string;
  /** 近 7 天累计交易总金额 (元) */
  totalAmount: number;
  /** 近 7 天贷记卡交易金额 (元，含贷记卡+信用卡分期) */
  creditAmount: number;
  /** 近 7 天贷记卡占比 (%) */
  creditRatio: number;
  /** 距商户处置线余量 (%) */
  marginToDisposal: number;
  /** 风险档位：normal(<预警线) / warning(预警~处置线) / disposal(≥处置线) / released(已解除) */
  riskTier: GuyueRiskTier;
  /** 当前风控状态 */
  riskStatus: GuyueRiskStatus;
  /** 上送支付宝禁用渠道（处置中固定 creditCard,creditCardExpress,creditCardCartoon） */
  zfbDisablePayChannels?: string;
  /** 处置执行动作 */
  actionTaken: string;
  /** 降至商户解除线(<merchantReleaseRate)需补充非贷记卡稀释金额 (元) */
  dilutionNeeded: number;
  /** 起盘/报名生效已满天数 */
  activeDays?: number;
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
  /** 风控状态（多选：处置中、预警关注、已解除、正常） */
  riskStatuses: string[];
  /** 档位快捷搜索：all / disposal / warning / released */
  quickRatioTier: string;
  /** 贷记卡占比区间最小值 (%) */
  ratioMin: string;
  /** 贷记卡占比区间最大值 (%) */
  ratioMax: string;
  /** 所属分公司（输入框模糊匹配） */
  branchCompany: string;
  /** 所属运营中心（输入框模糊匹配） */
  operationCenter: string;
  /** 所属业务员（输入框，匹配账号或姓名） */
  salespersonName: string;
  /** 所属集团（多选） */
  groupNames: string[];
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
  salespersonAccount?: string;
  branchCompany: string;
  operationCenter: string;
  groupName: string;
  totalAmount: number;
  creditAmount: number;
  creditRatio: number;
  riskStatus: GuyueRiskStatus;
  zfbDisablePayChannels?: string;
  actionTaken: string;
  remark?: string;
}
