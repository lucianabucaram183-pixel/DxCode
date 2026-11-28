/**
 * 国通-GY交易明细表业务类型定义
 */

/** 交易来源 */
export type GtgyTxnSource = '哆鑫宝聚合' | '慧徕店';

/** 设备类型 */
export type GtgyDeviceType = '纯码牌' | '碰一下云音箱' | '碰码牌' | '华智融云音响';

/** 交易状态 */
export type GtgyTxnStatus = '支付成功' | '支付失败' | '支付超时' | '支付中';

/** 交易类型 */
export type GtgyTxnType = '消费' | '退款';

/** 交易方式 */
export type GtgyPayMethod = '支付宝' | '微信' | '云闪付' | '抖音';

/** 交易途径 */
export type GtgyPayRoute = '主扫' | '被扫';

/** 资金来源 */
export type GtgyFundSource = '借记卡' | '贷记卡' | '花呗分期' | '信用卡分期' | '其他';

/** 商户性质 */
export type GtgyMerchantNature = '企业' | '个体户' | '个人';

/** 报名阶段（用于区分交易是否计入谷雨计划风控大盘） */
export type GtgyRegistrationStage = '报名后' | '报名前';

/** 国通-GY交易明细单条记录（严格包含用户要求的全部列表字段） */
export interface GtgyTransactionItem {
  id: string;
  /** 1. 商户名称 */
  merchantName: string;
  /** 2. 经营名称 */
  operatingName: string;
  /** 3. 商户性质（企业、个体户、个人，位置在经营名称后边） */
  merchantNature: GtgyMerchantNature;
  /** 是否报名（已报名、未报名） */
  registrationStatus: '已报名' | '未报名';
  /** 报名阶段（报名后计入风控 / 报名前不计大盘） */
  registrationStage: GtgyRegistrationStage;
  /** 报名成功日期（YYYY-MM-DD，仅已报名商户有值，当日及之后交易计入报名后） */
  signUpSuccessDate?: string;
  /** 4. 聚合商户号 */
  aggregateMerchantNo: string;
  /** 5. 三方商户号 */
  thirdPartyMerchantNo: string;
  /** 6. 交易来源（哆鑫宝聚合、慧徕店） */
  txnSource: GtgyTxnSource;
  /** 7. 设备类型（纯码牌、碰一下云音箱、碰码牌、华智融云音响） */
  deviceType: GtgyDeviceType;
  /** 8. 设备SN */
  deviceSn: string;
  /** 9. 交易状态（支付成功、支付失败、支付超时、支付中） */
  txnStatus: GtgyTxnStatus;
  /** 10. 交易创建时间 */
  createdAt: string;
  /** 10. 交易完成时间 */
  completedAt: string;
  /** 11. 交易金额 (元) */
  amount: number;
  /** 12. 交易费率 (%) 如 0.38 表示 0.38% */
  rate: number;
  /** 13. 手续费 (元) */
  fee: number;
  /** 14. 订单号 */
  orderNo: string;
  /** 15. 三方订单号 */
  thirdPartyOrderNo: string;
  /** 16. 支付渠道订单号 */
  channelOrderNo: string;
  /** 17. 消费者标识 */
  consumerId: string;
  /** 18. 交易类型（消费、退款） */
  txnType: GtgyTxnType;
  /** 19. 交易方式（支付宝、微信、云闪付、抖音） */
  payMethod: GtgyPayMethod;
  /** 20. 交易途径（主扫、被扫） */
  payRoute: GtgyPayRoute;
  /** 21. 资金来源（借记卡、贷记卡、花呗分期、信用卡分期、其他） */
  fundSource: GtgyFundSource;
  /** 22. 支付通道（固定为：国通-GY） */
  channel: '国通-GY';
}

/** 筛选项参数模型 */
export interface GtgyTransactionFilterParams {
  /** 商户信息（商户名称/经营名称/聚合商户号模糊查询） */
  merchantInfo: string;
  /** 商户性质（多选：企业、个体户、个人） */
  merchantNatures: string[];
  /** 三方商户号 */
  thirdPartyMerchantNo: string;
  /** 设备类型（多选：纯码牌/碰一下云音箱/碰码牌/华智融云音响） */
  deviceTypes: string[];
  /** 设备SN */
  deviceSn: string;
  /** 交易状态（单选，默认全部，支付成功/支付失败/支付超时/支付中） */
  txnStatus: string;
  /** 交易创建时间范围 (起始) */
  createDateStart: string;
  /** 交易创建时间范围 (结束) */
  createDateEnd: string;
  /** 交易完成时间范围 (起始) */
  completeDateStart: string;
  /** 交易完成时间范围 (结束) */
  completeDateEnd: string;
  /** 订单号 */
  orderNo: string;
  /** 三方订单号 */
  thirdPartyOrderNo: string;
  /** 支付渠道订单号 */
  channelOrderNo: string;
  /** 消费者标识 */
  consumerId: string;
  /** 交易类型（单选，默认全部，消费/退款） */
  txnType: string;
  /** 交易方式（多选：支付宝、微信、云闪付、抖音） */
  payMethods: string[];
  /** 交易途径（单选，默认全部，主扫/被扫） */
  payRoute: string;
  /** 资金来源（多选：借记卡、贷记卡、花呗分期、信用卡分期、其他） */
  fundSources: string[];
  /** 是否报名（单选，默认全部，已报名/未报名） */
  registrationStatus: string;
  /** 报名阶段（单选，默认全部，报名前/报名后） */
  registrationStage: '全部' | GtgyRegistrationStage;
}

/** 兼容旧引用别名 */
export type GtgyFilterParams = GtgyTransactionFilterParams;

/** 汇总统计指标模型 */
export interface GtgySummaryMetrics {
  /** 交易总金额 (元) */
  totalAmount: number;
  /** 交易总笔数 */
  totalCount: number;
  /** 成功笔数 */
  successCount: number;
  /** 成功金额 (元) */
  successAmount: number;
  /** 贷记卡金额（风控计入口径：仅报名后成功交易的贷记卡 + 信用卡分期）(元) */
  creditAmount: number;
  /** 贷记卡占比 (%) = 风控口径贷记卡金额 / 风控口径成功金额 */
  creditRatio: number;
  /** 非贷记卡金额（风控计入口径：仅报名后成功交易的借记卡 + 花呗分期 + 其他）(元) */
  nonCreditAmount: number;
  /** 非贷记卡占比 (%) = 风控口径非贷记卡金额 / 风控口径成功金额 */
  nonCreditRatio: number;
  /** 风控计入口径（仅报名后成功交易）笔数 */
  riskEligibleCount: number;
  /** 风控计入口径（仅报名后成功交易）金额 (元) */
  riskEligibleAmount: number;
  /** 当前查询全部成功交易中的贷记卡金额 (元，纯查报名前时作参考) */
  querySuccessCreditAmount: number;
  /** 当前查询全部成功交易中的非贷记卡金额 (元，纯查报名前时作参考) */
  querySuccessNonCreditAmount: number;
  /** 当前查询全部成功交易中的贷记卡参考占比 (%) */
  querySuccessCreditRatio: number;
  /** 当前查询全部成功交易中的非贷记卡参考占比 (%) */
  querySuccessNonCreditRatio: number;
  /** 是否纯查报名前（或当前无报名后成功交易） */
  isPreRegistrationOnly: boolean;
  /** 退款笔数 */
  refundCount: number;
  /** 退款金额 (元) */
  refundAmount: number;
}
