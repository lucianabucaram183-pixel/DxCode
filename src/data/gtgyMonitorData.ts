import {
  GtgyRiskConfig,
  GtgyMonitorOverview,
  GtgyTrendDataPoint,
  GtgyTxnTypeSummaryItem,
  GtgyMerchantNatureSummaryItem,
  GtgyTopMerchantItem,
} from '../types/gtgyMonitor';

/** 默认双侧风控阈值配置（风控方案第八版 / PRD v2.22） */
export const DEFAULT_RISK_CONFIG: GtgyRiskConfig = {
  // 大盘侧风控线
  overallWarningRate: 55,       // 大盘预警线 55%
  overallPersonalStopRate: 60,  // 大盘关闸一线 60%（停个人贷记卡 + 停个人新增报名）
  overallAllStopRate: 67,       // 大盘关闸二线 67%（企业/个体户贷记卡也停）
  overallRedLineRate: 70,       // 支付宝考核红线 70%（只读外部参考）
  capacityAlertRatio: 10,       // 容量预警触发比例 10%（单笔 ≥ D×10% 立即预警）

  // 商户侧风控线
  merchantEntryRate: 35,        // 报名准入线 35%（前30自然日固定窗口）
  merchantWarningRate: 50,      // 商户预警线 50%
  merchantDisposalRate: 65,     // 商户处置线 65%（日终批量限制贷记卡）
  merchantReleaseRate: 60,      // 商户解除线 60%（近7天占比 <60% 自动恢复）

  // 兼容同步字段
  warningRate: 50,
  disposalRate: 65,
  redLineRate: 70,
};

/** 现算大盘剩余可收贷记卡额度 D = (p × T - C) ÷ (1 - p)（不落库，p = gateRatePercent / 100） */
export function calcRemainingCapacityD(
  totalAmount: number,
  creditAmount: number,
  gateRatePercent: number = 60
): number {
  const p = Math.min(0.99, Math.max(0.01, gateRatePercent / 100));
  return Number(((p * totalAmount - creditAmount) / (1 - p)).toFixed(2));
}

/** 计算商户报名生效已满天数 */
function buildMerchantObservability(
  _totalAmount: number,
  _creditAmount: number,
  activeDays: number
): Pick<GtgyTopMerchantItem, 'activeDays'> {
  return { activeDays };
}

const INIT_T = 24850210.0;
const INIT_C = 11850420.0;
const INIT_D = calcRemainingCapacityD(INIT_T, INIT_C);

/** 大盘核心统计指标数据（近 7 天滚动窗口，仅含已报名成功商户） */
export const MOCK_MONITOR_OVERVIEW: GtgyMonitorOverview = {
  totalAmount: INIT_T,
  totalCount: 48290,
  creditAmount: INIT_C,
  creditRatio: 47.69,
  marginToRedLine: 22.31,
  remainingCapacityD: INIT_D,
  capacityAlertThreshold: Number(((INIT_D * DEFAULT_RISK_CONFIG.capacityAlertRatio) / 100).toFixed(2)),
  safeCreditCapacity: Math.max(0, INIT_D),
  dilutionAmountNeeded: 0,
  disposalMerchantCount: 11,

  businessStatusCounts: {
    pendingSignUp: 0,
    inAudit: 0,
    signUpSuccess: 162,
    signUpFailed: 0,
  },

  riskStatusCounts: {
    normal: 109,
    warning: 42,
    inDisposal: 11,
    released: 0,
  },
};

/** 近 30 天贷记卡占比日走势数据 */
export const MOCK_TREND_DATA_30D: GtgyTrendDataPoint[] = [
  { date: '10-19', totalAmount: 780000, creditAmount: 374400, nonCreditAmount: 405600, creditRatio: 48.0, cumulativeRatio: 47.9, merchantActiveCount: 112 },
  { date: '10-20', totalAmount: 820000, creditAmount: 395240, nonCreditAmount: 424760, creditRatio: 48.2, cumulativeRatio: 47.9, merchantActiveCount: 115 },
  { date: '10-21', totalAmount: 790000, creditAmount: 376040, nonCreditAmount: 413960, creditRatio: 47.6, cumulativeRatio: 47.8, merchantActiveCount: 114 },
  { date: '10-22', totalAmount: 840000, creditAmount: 404880, nonCreditAmount: 435120, creditRatio: 48.2, cumulativeRatio: 47.9, merchantActiveCount: 118 },
  { date: '10-23', totalAmount: 860000, creditAmount: 417100, nonCreditAmount: 442900, creditRatio: 48.5, cumulativeRatio: 48.0, merchantActiveCount: 120 },
  { date: '10-24', totalAmount: 920000, creditAmount: 449880, nonCreditAmount: 470120, creditRatio: 48.9, cumulativeRatio: 48.1, merchantActiveCount: 125 },
  { date: '10-25', totalAmount: 950000, creditAmount: 466450, nonCreditAmount: 483550, creditRatio: 49.1, cumulativeRatio: 48.2, merchantActiveCount: 128 },
  { date: '10-26', totalAmount: 810000, creditAmount: 387180, nonCreditAmount: 422820, creditRatio: 47.8, cumulativeRatio: 48.1, merchantActiveCount: 119 },
  { date: '10-27', totalAmount: 800000, creditAmount: 379200, nonCreditAmount: 420800, creditRatio: 47.4, cumulativeRatio: 48.0, merchantActiveCount: 117 },
  { date: '10-28', totalAmount: 830000, creditAmount: 394250, nonCreditAmount: 435750, creditRatio: 47.5, cumulativeRatio: 48.0, merchantActiveCount: 121 },
  { date: '10-29', totalAmount: 850000, creditAmount: 406300, nonCreditAmount: 443700, creditRatio: 47.8, cumulativeRatio: 47.9, merchantActiveCount: 122 },
  { date: '10-30', totalAmount: 880000, creditAmount: 420640, nonCreditAmount: 459360, creditRatio: 47.8, cumulativeRatio: 47.9, merchantActiveCount: 124 },
  { date: '10-31', totalAmount: 910000, creditAmount: 439530, nonCreditAmount: 470470, creditRatio: 48.3, cumulativeRatio: 48.0, merchantActiveCount: 126 },
  { date: '11-01', totalAmount: 890000, creditAmount: 425420, nonCreditAmount: 464580, creditRatio: 47.8, cumulativeRatio: 47.9, merchantActiveCount: 125 },
  { date: '11-02', totalAmount: 830000, creditAmount: 391760, nonCreditAmount: 438240, creditRatio: 47.2, cumulativeRatio: 47.9, merchantActiveCount: 120 },
  { date: '11-03', totalAmount: 820000, creditAmount: 386220, nonCreditAmount: 433780, creditRatio: 47.1, cumulativeRatio: 47.8, merchantActiveCount: 118 },
  { date: '11-04', totalAmount: 840000, creditAmount: 397320, nonCreditAmount: 442680, creditRatio: 47.3, cumulativeRatio: 47.8, merchantActiveCount: 122 },
  { date: '11-05', totalAmount: 870000, creditAmount: 414120, nonCreditAmount: 455880, creditRatio: 47.6, cumulativeRatio: 47.8, merchantActiveCount: 123 },
  { date: '11-06', totalAmount: 890000, creditAmount: 427200, nonCreditAmount: 462800, creditRatio: 48.0, cumulativeRatio: 47.8, merchantActiveCount: 125 },
  { date: '11-07', totalAmount: 930000, creditAmount: 450120, nonCreditAmount: 479880, creditRatio: 48.4, cumulativeRatio: 47.9, merchantActiveCount: 127 },
  { date: '11-08', totalAmount: 960000, creditAmount: 467520, nonCreditAmount: 492480, creditRatio: 48.7, cumulativeRatio: 48.0, merchantActiveCount: 130 },
  { date: '11-09', totalAmount: 850000, creditAmount: 405450, nonCreditAmount: 444550, creditRatio: 47.7, cumulativeRatio: 47.9, merchantActiveCount: 122 },
  { date: '11-10', totalAmount: 840000, creditAmount: 399840, nonCreditAmount: 440160, creditRatio: 47.6, cumulativeRatio: 47.9, merchantActiveCount: 121 },
  { date: '11-11', totalAmount: 1120000, creditAmount: 529760, nonCreditAmount: 590240, creditRatio: 47.3, cumulativeRatio: 47.8, merchantActiveCount: 142 },
  { date: '11-12', totalAmount: 910000, creditAmount: 432250, nonCreditAmount: 477750, creditRatio: 47.5, cumulativeRatio: 47.8, merchantActiveCount: 128 },
  { date: '11-13', totalAmount: 860000, creditAmount: 407640, nonCreditAmount: 452360, creditRatio: 47.4, cumulativeRatio: 47.8, merchantActiveCount: 125 },
  { date: '11-14', totalAmount: 880000, creditAmount: 418880, nonCreditAmount: 461120, creditRatio: 47.6, cumulativeRatio: 47.8, merchantActiveCount: 126 },
  { date: '11-15', totalAmount: 940000, creditAmount: 453080, nonCreditAmount: 486920, creditRatio: 48.2, cumulativeRatio: 47.8, merchantActiveCount: 131 },
  { date: '11-16', totalAmount: 970000, creditAmount: 471420, nonCreditAmount: 498580, creditRatio: 48.6, cumulativeRatio: 47.8, merchantActiveCount: 133 },
  { date: '11-17', totalAmount: 760000, creditAmount: 361760, nonCreditAmount: 398240, creditRatio: 47.6, cumulativeRatio: 47.69, merchantActiveCount: 129 },
];

/** 结构汇总 - 维度一：按交易类型结构汇总（5大类严格平账） */
export const MOCK_TXN_TYPE_SUMMARY: GtgyTxnTypeSummaryItem[] = [
  {
    type: '借记卡',
    count: 21240,
    countRatio: 44.0,
    amount: 8420100.0,
    amountRatio: 33.88,
    isCredit: false,
  },
  {
    type: '贷记卡',
    count: 18520,
    countRatio: 38.35,
    amount: 10120400.0,
    amountRatio: 40.73,
    isCredit: true,
  },
  {
    type: '花呗分期',
    count: 4110,
    countRatio: 8.51,
    amount: 2850200.0,
    amountRatio: 11.47,
    isCredit: false,
  },
  {
    type: '信用卡分期',
    count: 2920,
    countRatio: 6.05,
    amount: 1730020.0,
    amountRatio: 6.96,
    isCredit: true,
  },
  {
    type: '其他',
    count: 1500,
    countRatio: 3.09,
    amount: 1729490.0,
    amountRatio: 6.96,
    isCredit: false,
  },
];

/** 结构汇总 - 维度二：按商户性质结构汇总（3大类与维度一总额严格一致） */
export const MOCK_MERCHANT_NATURE_SUMMARY: GtgyMerchantNatureSummaryItem[] = [
  {
    nature: '个人商户',
    merchantCount: 48,
    totalAmount: 4820000.0,
    amountRatio: 19.4,
    creditAmount: 2410000.0,
    creditRatio: 50.0,
  },
  {
    nature: '个体工商户',
    merchantCount: 76,
    totalAmount: 11430210.0,
    amountRatio: 46.0,
    creditAmount: 5486500.0,
    creditRatio: 48.0,
  },
  {
    nature: '企业商户',
    merchantCount: 38,
    totalAmount: 8600000.0,
    amountRatio: 34.6,
    creditAmount: 3953920.0,
    creditRatio: 45.98,
  },
];

/** 业务员姓名 → 系统账号映射（风控商户表 / 风控记录表展示"账号 + 名称"） */
export const SALESPERSON_ACCOUNT_MAP: Record<string, string> = {
  张明远: 'zhangmingyuan001',
  李华: 'lihua002',
  王小波: 'wangxiaobo003',
  陈思齐: 'chensiqi004',
  刘建国: 'liujianguo005',
  赵雪梅: 'zhaoxuemei006',
  孙大伟: 'sundawwei007',
  杨振华: 'yangzhenhua008',
  周明: 'zhouming009',
};

/** 根据业务员姓名获取系统账号（未知姓名回退为拼音首字母占位账号） */
export function getSalespersonAccount(salespersonName?: string): string {
  if (!salespersonName) return '—';
  return SALESPERSON_ACCOUNT_MAP[salespersonName] || `sp_${salespersonName}`;
}

const SALESPERSON_LIST = ['张明远', '李华', '王小波', '陈思齐', '刘建国', '赵雪梅', '孙大伟', '杨振华'];
const BRANCH_LIST = ['河南分公司', '广东分公司', '北京分公司', '四川分公司', '上海分公司', '浙江分公司', '陕西分公司', '湖北分公司'];
const OP_CENTER_LIST = ['华中运营中心', '华南运营中心', '华北运营中心', '西南运营中心', '华东运营中心', '西北运营中心'];
const GROUP_LIST = ['中原商贸集团', '粤港澳餐饮产业集团', '京华文旅商业集团', '天府新消费产业联盟', '申城商业投资集团', '长三角零售供应链联盟', '三秦餐饮服务集团', '江城数字生活集团'];

/** 商户总表（162 户用于动态分档计算与榜单抽取） */
export const MOCK_MONITOR_MERCHANTS: GtgyTopMerchantItem[] = [
  {
    id: 'm1',
    rank: 1,
    merchantName: '郑州多鑫盛宴餐饮管理有限公司',
    operatingName: '多鑫海鲜融合料理-郑东新区店',
    aggregateMerchantNo: 'DX8820240901001',
    thirdPartyMerchantNo: 'TP892348102938',
    merchantNature: '企业',
    salespersonName: '张明远',
    branchCompany: '河南分公司',
    operationCenter: '华中运营中心',
    groupName: '中原商贸集团',
    totalAmount: 285400.0,
    creditAmount: 195799.0,
    creditRatio: 68.6,
    marginToRedLine: 1.4,
    businessStatus: '报名成功',
    riskStatus: '处置中',
    actionTaken: '日终限制贷记卡收款，保留非贷记卡',
    dilutionNeeded: 40931.67,
    ...buildMerchantObservability(285400.0, 195799.0, 46),
  },
  {
    id: 'm2',
    rank: 2,
    merchantName: '洛阳市老城区老街牛肉汤馆',
    operatingName: '洛阳老街老字号清真牛肉汤馆',
    aggregateMerchantNo: 'DX8820240901002',
    thirdPartyMerchantNo: 'TP892348102939',
    merchantNature: '个体户',
    salespersonName: '李华',
    branchCompany: '河南分公司',
    operationCenter: '华中运营中心',
    groupName: '中原商贸集团',
    totalAmount: 198200.0,
    creditAmount: 132398.0,
    creditRatio: 66.8,
    marginToRedLine: 3.2,
    businessStatus: '报名成功',
    riskStatus: '处置中',
    actionTaken: '日终限制贷记卡收款，保留非贷记卡',
    dilutionNeeded: 22463.33,
    ...buildMerchantObservability(198200.0, 132398.0, 38),
  },
  {
    id: 'm3',
    rank: 3,
    merchantName: '开封市鼓楼区汴京特色灌汤包店',
    operatingName: '第一楼传统灌汤包小吃总汇',
    aggregateMerchantNo: 'DX8820240901003',
    thirdPartyMerchantNo: 'TP892348102940',
    merchantNature: '个体户',
    salespersonName: '王小波',
    branchCompany: '河南分公司',
    operationCenter: '华中运营中心',
    groupName: '中原商贸集团',
    totalAmount: 215000.0,
    creditAmount: 140825.0,
    creditRatio: 65.5,
    marginToRedLine: 4.5,
    businessStatus: '报名成功',
    riskStatus: '处置中',
    actionTaken: '日终限制贷记卡收款，保留非贷记卡',
    dilutionNeeded: 19708.33,
    ...buildMerchantObservability(215000.0, 140825.0, 29),
  },
  {
    id: 'm4',
    rank: 4,
    merchantName: '成都市武侯区锦江春茶艺馆',
    operatingName: '锦江春功夫茶道品茗会所',
    aggregateMerchantNo: 'DX8820240901008',
    thirdPartyMerchantNo: 'TP892348102945',
    merchantNature: '个人',
    salespersonName: '陈思齐',
    branchCompany: '四川分公司',
    operationCenter: '西南运营中心',
    groupName: '天府新消费产业联盟',
    totalAmount: 168000.0,
    creditAmount: 106176.0,
    creditRatio: 63.2,
    marginToRedLine: 6.8,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '处于60%~65%高危预警区（回落至<60%自动解除）',
    dilutionNeeded: 8960.0,
    ...buildMerchantObservability(168000.0, 106176.0, 25),
  },
  {
    id: 'm5',
    rank: 5,
    merchantName: '南京市玄武区江南印象私房菜馆',
    operatingName: '江南印象金陵风味私房菜',
    aggregateMerchantNo: 'DX8820240901011',
    thirdPartyMerchantNo: 'TP892348102948',
    merchantNature: '个人',
    salespersonName: '刘建国',
    branchCompany: '浙江分公司',
    operationCenter: '华东运营中心',
    groupName: '长三角零售供应链联盟',
    totalAmount: 312000.0,
    creditAmount: 191880.0,
    creditRatio: 61.5,
    marginToRedLine: 8.5,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警关注，重点引导非贷记卡稀释',
    dilutionNeeded: 7800.0,
    ...buildMerchantObservability(312000.0, 191880.0, 21),
  },
  {
    id: 'm6',
    rank: 6,
    merchantName: '西安市碑林区大唐长安烤肉坊',
    operatingName: '长安大唐老城根地道烤肉坊',
    aggregateMerchantNo: 'DX8820240901012',
    thirdPartyMerchantNo: 'TP892348102949',
    merchantNature: '个体户',
    salespersonName: '赵雪梅',
    branchCompany: '陕西分公司',
    operationCenter: '西北运营中心',
    groupName: '三秦餐饮服务集团',
    totalAmount: 345000.0,
    creditAmount: 204930.0,
    creditRatio: 59.4,
    marginToRedLine: 10.6,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警提示业务员（50%~65%区间）',
    dilutionNeeded: 0,
    ...buildMerchantObservability(345000.0, 204930.0, 19),
  },
  {
    id: 'm7',
    rank: 7,
    merchantName: '广州市天河区悦享咖啡厅',
    operatingName: '悦享精品烘焙咖啡（天河城店）',
    aggregateMerchantNo: 'DX8820240901007',
    thirdPartyMerchantNo: 'TP892348102944',
    merchantNature: '个体户',
    salespersonName: '孙大伟',
    branchCompany: '广东分公司',
    operationCenter: '华南运营中心',
    groupName: '粤港澳餐饮产业集团',
    totalAmount: 420000.0,
    creditAmount: 246960.0,
    creditRatio: 58.8,
    marginToRedLine: 11.2,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警提示业务员，关注近7天走势',
    dilutionNeeded: 0,
    ...buildMerchantObservability(420000.0, 246960.0, 27),
  },
  {
    id: 'm8',
    rank: 8,
    merchantName: '武汉市洪山区光谷数码体验馆',
    operatingName: '光谷步行街数码科技潮流馆',
    aggregateMerchantNo: 'DX8820240901004',
    thirdPartyMerchantNo: 'TP892348102941',
    merchantNature: '企业',
    salespersonName: '杨振华',
    branchCompany: '湖北分公司',
    operationCenter: '华中运营中心',
    groupName: '江城数字生活集团',
    totalAmount: 580000.0,
    creditAmount: 334080.0,
    creditRatio: 57.6,
    marginToRedLine: 12.4,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警关注中',
    dilutionNeeded: 0,
    ...buildMerchantObservability(580000.0, 334080.0, 34),
  },
  {
    id: 'm9',
    rank: 9,
    merchantName: '杭州市西湖区明月楼私房菜馆',
    operatingName: '明月楼江南私房菜（西湖文化广场店）',
    aggregateMerchantNo: 'DX8820240901009',
    thirdPartyMerchantNo: 'TP892348102946',
    merchantNature: '个体户',
    salespersonName: '李华',
    branchCompany: '浙江分公司',
    operationCenter: '华东运营中心',
    groupName: '长三角零售供应链联盟',
    totalAmount: 490000.0,
    creditAmount: 275380.0,
    creditRatio: 56.2,
    marginToRedLine: 13.8,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警关注中',
    dilutionNeeded: 0,
    ...buildMerchantObservability(490000.0, 275380.0, 22),
  },
  {
    id: 'm10',
    rank: 10,
    merchantName: '上海市黄浦区新天地摩登买手店',
    operatingName: 'MODERN摩登设计师品牌买手集合店',
    aggregateMerchantNo: 'DX8820240901010',
    thirdPartyMerchantNo: 'TP892348102947',
    merchantNature: '企业',
    salespersonName: '张明远',
    branchCompany: '上海分公司',
    operationCenter: '华东运营中心',
    groupName: '申城商业投资集团',
    totalAmount: 640000.0,
    creditAmount: 355200.0,
    creditRatio: 55.5,
    marginToRedLine: 14.5,
    businessStatus: '报名成功',
    riskStatus: '预警关注',
    actionTaken: '预警关注中',
    dilutionNeeded: 0,
    ...buildMerchantObservability(640000.0, 355200.0, 18),
  },
  {
    id: 'm11',
    rank: 11,
    merchantName: '深圳市福田区数码先锋数码专营店',
    operatingName: '数码先锋手机配件连锁（华强北店）',
    aggregateMerchantNo: 'DX8820240901005',
    thirdPartyMerchantNo: 'TP892348102942',
    merchantNature: '个体户',
    salespersonName: '孙大伟',
    branchCompany: '广东分公司',
    operationCenter: '华南运营中心',
    groupName: '粤港澳餐饮产业集团',
    totalAmount: 1850000.0,
    creditAmount: 832500.0,
    creditRatio: 45.0,
    marginToRedLine: 25.0,
    businessStatus: '报名成功',
    riskStatus: '正常',
    actionTaken: '正常交易',
    dilutionNeeded: 0,
    ...buildMerchantObservability(1850000.0, 832500.0, 42),
  },
  {
    id: 'm12',
    rank: 12,
    merchantName: '北京朝阳区书香门第咖啡书吧',
    operatingName: '书香门第咖啡吧（三里屯店）',
    aggregateMerchantNo: 'DX8820240901006',
    thirdPartyMerchantNo: 'TP892348102943',
    merchantNature: '个体户',
    salespersonName: '王小波',
    branchCompany: '北京分公司',
    operationCenter: '华北运营中心',
    groupName: '京华文旅商业集团',
    totalAmount: 1420000.0,
    creditAmount: 681600.0,
    creditRatio: 48.0,
    marginToRedLine: 22.0,
    businessStatus: '报名成功',
    riskStatus: '正常',
    actionTaken: '正常交易',
    dilutionNeeded: 0,
    ...buildMerchantObservability(1420000.0, 681600.0, 39),
  },
];

// 辅助补充生成至 162 户，适配第八版商户侧四档（<50%, 50%~60%, 60%~65%, ≥65%）
for (let i = 13; i <= 162; i++) {
  const nature: '个人' | '个体户' | '企业' = i % 3 === 0 ? '企业' : i % 2 === 0 ? '个体户' : '个人';
  let ratio = 36.0 + (i % 16) * 0.8; // < 50%
  if (i >= 155) {
    ratio = 65.2 + (i - 155) * 1.1; // >= 65%（处置线以上）
  } else if (i >= 145) {
    ratio = 60.2 + (i - 145) * 0.45; // 60%~65%（解除缓冲 / 高危区）
  } else if (i >= 120) {
    ratio = 50.2 + (i - 120) * 0.38; // 50%~60%（预警提示区）
  }

  const baseAmt = 40000 + ((i * 7321) % 450000);
  const creditAmt = Math.round((baseAmt * ratio) / 100);
  const activeDays = 10 + (i % 45);

  MOCK_MONITOR_MERCHANTS.push({
    id: `m${i}`,
    rank: i,
    merchantName: `${nature === '企业' ? '多鑫创联供应链科技' : nature === '个体户' ? '街角生活便民' : '同城精选'}服务店_${i}号`,
    operatingName: `便民综合服务中心（分店_${i}）`,
    aggregateMerchantNo: `DX88202409${String(1000 + i)}`,
    thirdPartyMerchantNo: `TP892348${String(20000 + i)}`,
    merchantNature: nature,
    salespersonName: SALESPERSON_LIST[i % SALESPERSON_LIST.length],
    branchCompany: BRANCH_LIST[i % BRANCH_LIST.length],
    operationCenter: OP_CENTER_LIST[i % OP_CENTER_LIST.length],
    groupName: GROUP_LIST[i % GROUP_LIST.length],
    totalAmount: baseAmt,
    creditAmount: creditAmt,
    creditRatio: Number(ratio.toFixed(2)),
    marginToRedLine: Number((70 - ratio).toFixed(2)),
    businessStatus: '报名成功',
    riskStatus: ratio >= 65 ? '处置中' : ratio >= 50 ? '预警关注' : '正常',
    actionTaken:
      ratio >= 65
        ? '日终限制贷记卡收款，保留非贷记卡'
        : ratio >= 60
        ? '高危缓冲（回落<60%解除），重点引导非贷记卡稀释'
        : ratio >= 50
        ? '预警提示业务员（50%~65%区间）'
        : '正常收款',
    dilutionNeeded: ratio >= 60 ? Math.max(0, Math.round((creditAmt - baseAmt * 0.6) / 0.6)) : 0,
    ...buildMerchantObservability(baseAmt, creditAmt, activeDays),
  });
}
