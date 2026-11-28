/**
 * 国通-GY 交易数据监控页面相关业务模型与类型定义（PRD v2.22 / 风控方案第八版）
 */

/** 双侧风控阈值配置模型（按通道独立持久化配置） */
export interface GtgyRiskConfig {
  // ─── 大盘侧风控线（仅统计本通道已报名成功商户近 7 天滚动合计） ───
  /** 大盘预警线 (%)，默认 55% */
  overallWarningRate: number;
  /** 大盘关闸一线 (%)，默认 60%（停个人商户贷记卡 + 禁止新增个人商户报名） */
  overallPersonalStopRate: number;
  /** 大盘关闸二线 (%)，默认 67%（企业/个体户贷记卡也停） */
  overallAllStopRate: number;
  /** 支付宝考核红线 (%)，默认 70%（只读外部参考展示，不扣钱不停返佣、仅卡个人新增报名） */
  overallRedLineRate: number;
  /** 容量预警触发比例 (%)，默认 10%（基于 D=(0.6×T-C)÷0.4，单笔贷记卡 ≥ D×10% 立即预警） */
  capacityAlertRatio: number;

  // ─── 商户侧风控线（单户近 7 天滚动，准入看报名前 30 自然日固定窗口） ───
  /** 报名准入线 (%)，默认 35%（前 30 自然日固定窗口，不设金额门槛） */
  merchantEntryRate: number;
  /** 商户预警线 (%)，默认 50%（50%~处置线提示业务员） */
  merchantWarningRate: number;
  /** 商户处置线 (%)，默认 65%（日终批量限制贷记卡：creditCard,creditCardExpress,creditCardCartoon） */
  merchantDisposalRate: number;
  /** 商户解除线 (%)，默认 60%（处置中商户近 7 天占比 < 60% 自动恢复，不按天数） */
  merchantReleaseRate: number;

  // ─── 兼容映射字段（与商户预警 / 商户处置 / 考核红线保持同步） ───
  /** @deprecated 请使用 merchantWarningRate */
  warningRate: number;
  /** @deprecated 请使用 merchantDisposalRate */
  disposalRate: number;
  /** @deprecated 请使用 overallRedLineRate */
  redLineRate: number;
}

/** 大盘水位状态 */
export type GtgyOverallGateLevel = 'normal' | 'warning' | 'personal_stop' | 'all_stop';

/** 大盘概览核心指标模型（近 7 天滚动窗口，仅含已报名成功商户） */
export interface GtgyMonitorOverview {
  /** 近 7 天交易总额 T (元) */
  totalAmount: number;
  /** 近 7 天总笔数 */
  totalCount: number;
  /** 近 7 天贷记卡金额 C (元) - 明确为「贷记卡 + 信用卡分期」 */
  creditAmount: number;
  /** 当前贷记卡占比 (%) = C / T × 100 */
  creditRatio: number;
  /** 距 70% 考核红线余量 (%) = overallRedLineRate - creditRatio */
  marginToRedLine: number;
  /** 距停个人商户线余量 (%) = overallPersonalStopRate - creditRatio */
  marginToPersonalStop?: number;
  /** 剩余可收贷记卡额度 D (元) = (p × T - C) ÷ (1 - p)（现算不落库） */
  remainingCapacityD: number;
  /** 单笔贷记卡立即预警金额线 (元) = D × capacityAlertRatio% */
  capacityAlertThreshold: number;
  /** 兼容旧字段：等同于 remainingCapacityD（小于 0 时取 0） */
  safeCreditCapacity: number;
  /** 超越红线时需补充的非贷记卡稀释金额 (元，未超限时为 0) */
  dilutionAmountNeeded: number;
  /** 处于处置中的商户总数 (占比 ≥ 商户处置线) */
  disposalMerchantCount: number;

  /** 商户全生命周期业务状态分布 */
  businessStatusCounts: {
    pendingSignUp: number;    // 待报名
    inAudit: number;          // 审核中
    signUpSuccess: number;    // 报名成功
    signUpFailed: number;     // 报名失败
  };

  /** 商户风控状态分布（与风控商户表统一：正常、预警关注、处置中、已解除） */
  riskStatusCounts: {
    normal: number;           // 正常
    warning: number;          // 预警关注
    inDisposal: number;       // 处置中
    released: number;         // 已解除
  };
}

/** 占比按日趋势数据点 */
export interface GtgyTrendDataPoint {
  date: string;               // 日期 YYYY-MM-DD 或 MM-DD
  totalAmount: number;        // 当日交易总额
  creditAmount: number;       // 当日贷记卡金额（贷记卡+信用卡分期）
  nonCreditAmount: number;    // 当日非贷记卡金额
  creditRatio: number;        // 当日贷记卡占比 (%)
  cumulativeRatio: number;    // 近7日滚动综合贷记卡占比 (%)
  merchantActiveCount: number;// 当日活跃商户数
}

/** 4 档位商户分布模型（按商户侧阈值动态划分） */
export interface GtgyDistributionTier {
  id: 'safe' | 'warning' | 'high_risk' | 'exceeded';
  /** 档位名称（动态反映商户侧阈值，如「低于预警线 (<50%)」） */
  name: string;
  /** 档位标签（如「正常安全区」「预警提示区」「解除缓冲/高危区」「处置区」） */
  label: string;
  /** 规则说明 */
  ruleDesc: string;
  /** 商户户数 */
  merchantCount: number;
  /** 商户户数占比 (%) */
  merchantRatio: number;
  /** 该档位商户近 7 天交易额 (元) */
  totalAmount: number;
  /** 交易额占比 (%) */
  amountRatio: number;
  /** 颜色主题标识 */
  colorTheme: 'emerald' | 'amber' | 'orange' | 'rose';
  /** 该档位包含的商户列表 */
  merchants: GtgyTopMerchantItem[];
}

/** 结构汇总 - 维度一：按交易类型结构汇总条目 */
export interface GtgyTxnTypeSummaryItem {
  type: string;             // 借记卡、贷记卡、花呗分期、信用卡分期、其他
  count: number;            // 交易笔数
  countRatio: number;       // 笔数占比 (%)
  amount: number;           // 交易金额 (元)
  amountRatio: number;      // 金额占比 (%)
  isCredit: boolean;        // 是否计入贷记卡口径（贷记卡、信用卡分期）
}

/** 结构汇总 - 维度二：按商户性质结构汇总条目 */
export interface GtgyMerchantNatureSummaryItem {
  nature: '个人商户' | '个体工商户' | '企业商户';
  merchantCount: number;    // 商户数
  totalAmount: number;      // 近 7 天交易额 (元)
  amountRatio: number;      // 交易额占比 (%)
  creditAmount: number;     // 贷记卡交易额 (元)
  creditRatio: number;      // 该类商户贷记卡占比 (%)
}

/** 商户排行条目（占比最高榜 Top 100 / 交易额最高榜 Top 100） */
export interface GtgyTopMerchantItem {
  id: string;
  rank: number;
  merchantName: string;
  operatingName: string;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo: string;
  merchantNature: '个人' | '个体户' | '企业';
  /** 所属业务员 */
  salespersonName?: string;
  /** 所属分公司 */
  branchCompany?: string;
  /** 所属运营中心 */
  operationCenter?: string;
  /** 所属集团 */
  groupName?: string;
  totalAmount: number;
  creditAmount: number;
  creditRatio: number;
  marginToRedLine: number;
  businessStatus: '待报名' | '审核中' | '报名成功' | '报名失败';
  riskStatus: '正常' | '预警关注' | '处置中' | '已解除';
  actionTaken?: string;     // 当前执行动作（如：日终限制贷记卡、保留非贷记卡）
  dilutionNeeded: number;   // 降至解除线(60%)所需非贷记卡交易额
  /** 报名生效已满天数 */
  activeDays?: number;
}
