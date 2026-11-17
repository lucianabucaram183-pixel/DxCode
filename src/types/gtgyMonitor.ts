/**
 * 国通-GY 交易数据监控页面相关业务模型与类型定义
 */

/** 风控阈值配置模型（支持动态配置，不写死在代码里） */
export interface GtgyRiskConfig {
  /** 预警线 (%)，默认 50% */
  warningRate: number;
  /** 处置线 (%)，默认 55% */
  disposalRate: number;
  /** 服务商考核红线 (%)，固定 60% 与支付宝一致 */
  redLineRate: number;
}

/** 大盘概览核心指标模型 */
export interface GtgyMonitorOverview {
  /** 累计交易总额 (元) */
  totalAmount: number;
  /** 累计总笔数 */
  totalCount: number;
  /** 累计贷记卡金额 (元) - 仅限绑定的银行贷记卡 */
  creditAmount: number;
  /** 当前贷记卡占比 (%) = 贷记卡金额 / 累计总额 */
  creditRatio: number;
  /** 距红线余量 (%) = 60% - creditRatio */
  marginToRedLine: number;
  /** 还可容纳贷记卡交易金额安全余量 (元) */
  safeCreditCapacity: number;
  /** 超限时需补充的非贷记卡稀释金额 (元，未超限时为 0) */
  dilutionAmountNeeded: number;
  /** 处于处置中的商户总数 (占比≥处置线或被风控) */
  disposalMerchantCount: number;
  /** 近 7 天新增受限商户数 */
  recent7DaysRestrictedCount: number;
  /** 上周受限环比变动 */
  recent7DaysChangeText: string;

  /** 商户全生命周期业务状态分布 */
  businessStatusCounts: {
    pendingSignUp: number;    // 待报名
    inAudit: number;          // 审核中
    signUpSuccess: number;    // 报名成功
    signUpFailed: number;     // 报名失败
  };

  /** 商户风控处置状态分布 */
  riskStatusCounts: {
    restricted: number;       // 受限
    inDisposal: number;       // 处置中
    pendingRecovery: number;  // 待恢复
    normal: number;           // 正常
  };
}

/** 占比按日趋势数据点 */
export interface GtgyTrendDataPoint {
  date: string;               // 日期 YYYY-MM-DD 或 MM-DD
  totalAmount: number;        // 当日交易总额
  creditAmount: number;       // 当日贷记卡金额
  nonCreditAmount: number;    // 当日非贷记卡金额
  creditRatio: number;        // 当日贷记卡占比 (%)
  cumulativeRatio: number;    // 截至当天的累计综合贷记卡占比 (%)
  merchantActiveCount: number;// 当日活跃商户数
}

/** 4 档位商户分布模型 */
export interface GtgyDistributionTier {
  id: 'safe' | 'warning' | 'high_risk' | 'exceeded';
  /** 档位名称（动态反映阈值，如「低于预警线 (<50%)」） */
  name: string;
  /** 档位标签（如「正常安全区」「预警提示区」「高危防范区」「超限处置区」） */
  label: string;
  /** 规则说明（如「后台不动作」「提示业务员关注」「重点稀释」「系统自动限制贷记卡收款」） */
  ruleDesc: string;
  /** 商户户数 */
  merchantCount: number;
  /** 商户户数占比 (%) */
  merchantRatio: number;
  /** 该档位商户累计交易额 (元) */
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
  isCredit: boolean;        // 是否计入贷记卡口径
}

/** 结构汇总 - 维度二：按商户性质结构汇总条目 */
export interface GtgyMerchantNatureSummaryItem {
  nature: '个人商户' | '个体工商户' | '企业商户';
  merchantCount: number;    // 商户数
  totalAmount: number;      // 累计交易额 (元)
  amountRatio: number;      // 交易额占比 (%)
  creditAmount: number;     // 贷记卡交易额 (元)
  creditRatio: number;      // 该类商户贷记卡占比 (%)
}

/** 商户排行条目（占比最高榜 Top 10 / 交易额最高榜 Top 10） */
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
  riskStatus: '正常' | '受限' | '处置中' | '待恢复';
  actionTaken?: string;     // 当前执行动作（如：限制贷记卡收款、保留借记卡）
  dilutionNeeded: number;   // 降至红线所需非贷记卡交易额
}
