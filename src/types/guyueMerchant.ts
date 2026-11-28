export type GuyueMerchantType = '企业' | '个体户' | '个人';
export type GuyueMerchantStatus = '正常' | '已迁移';
export type GuyueTransactionStatus = '开启' | '关停';
export type GuyueRegistrationStatus = '未报名' | '报名中' | '报名成功' | '报名失败';
export type GuyueSubmissionSource =
  | '管理平台'
  | '哆鑫宝APP'
  | '多鑫创联APP'
  | '多鑫创联小程序';

/** 报名资格核验指标 */
export interface GuyueEligibilityCheck {
  /** 1. 是否完成支付宝认证 */
  alipayCertified: boolean;
  alipayAccount?: string;
  alipayCertifyTime?: string;

  /** 2. 报名前30个自然日固定窗口（不滚动）内是否有实际交易（不设交易金额门槛） */
  recent30DaysHasTransaction: boolean;
  recent30DaysTxnCount?: number;
  recent30DaysTxnAmount?: number; // 元

  /** 3. 报名前30个自然日固定窗口内贷记卡交易额占比 (< 准入线，默认 35%) */
  creditCardRatio: number; // 百分比，如 24.5 表示 24.5%
  recent30DaysCreditCardAmount?: number; // 元

  /** 综合判定：三项均通过 */
  isEligible: boolean;
  failReasons: string[];
}

/** 报名变更记录项 */
export interface GuyueChangeLogItem {
  id: string;
  merchantId: string;
  changeTime: string;
  changeType: '初始入网' | '提交报名' | '审核通过' | '审核驳回' | '系统核验' | '状态同步';
  beforeStatus: GuyueRegistrationStatus | '—';
  afterStatus: GuyueRegistrationStatus;
  operator: string;
  source: GuyueSubmissionSource | '系统自动';
  remark: string;
}

/** 谷雨计划商户信息模型 */
export interface GuyueMerchantItem {
  id: string;
  /** 商户名称 */
  merchantName: string;
  /** 经营名称 */
  businessName: string;
  /** 聚合商户号 */
  aggregateMerchantNo: string;
  /** 三方商户号 */
  thirdPartyMerchantNo: string;
  /** 支付宝子商户号 */
  alipaySubMerchantNo: string;
  /** 商户性质：企业、个体户、个人 */
  merchantType: GuyueMerchantType;
  /** 入网时间 */
  networkEntryTime: string;
  /** 商户状态：正常、已迁移 */
  merchantStatus: GuyueMerchantStatus;
  /** 交易状态：开启、关停 */
  transactionStatus: GuyueTransactionStatus;
  /** 商户所属区域 (省市区) */
  region: string;
  /** 所属业务员姓名 */
  salespersonName: string;
  /** 所属业务员账号 */
  salespersonAccount: string;
  /** 所属分公司 */
  branchCompany: string;
  /** 所属运营中心 */
  operationCenter: string;
  /** 所属集团 */
  groupName: string;
  /** 报名状态：未报名、报名中、报名成功、报名失败 */
  registrationStatus: GuyueRegistrationStatus;
  /** 报名时间 */
  registrationTime: string;
  /** 提交人 */
  submitter: string;
  /** 提交来源：管理平台、哆鑫宝APP、多鑫创联APP、多鑫创联小程序 */
  submissionSource: GuyueSubmissionSource | '—';
  /** 报名状态备注 */
  registrationRemark: string;
  /** 报名状态更新时间 */
  statusUpdateTime: string;

  /** 资格核验指标数据 */
  eligibility: GuyueEligibilityCheck;
  /** 变更历史记录 */
  changeLogs: GuyueChangeLogItem[];
}

/** 筛选参数模型 */
export interface GuyueMerchantFilters {
  /** 1.2.1 文本模糊搜索输入项 */
  merchantName: string;
  businessName: string;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo: string;
  alipaySubMerchantNo: string;
  salesperson: string;
  branchCompany: string;
  operationCenter: string;
  submitter: string;
  region: string;

  /** 1.2.2 单选项（默认全部） */
  merchantStatus: '全部' | GuyueMerchantStatus;
  transactionStatus: '全部' | GuyueTransactionStatus;

  /** 1.2.3 多选项（默认为空数组） */
  registrationStatuses: GuyueRegistrationStatus[];
  merchantTypes: GuyueMerchantType[];
  groupNames: string[];
  submissionSources: GuyueSubmissionSource[];

  /** 1.2.4 日期区间控件 */
  networkEntryTimeRange: [string, string];
  registrationTimeRange: [string, string];
  statusUpdateTimeRange: [string, string];
}
