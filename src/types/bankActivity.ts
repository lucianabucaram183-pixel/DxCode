// 银行活动管理类型定义

export interface ActivityMerchantItem {
  key: string;
  merchantName: string; // 商户名称
  channel: string; // 所属通道
  thirdPartyMerchantNo: string; // 第三方商户号
  salesperson: string; // 所属业务员
  salespersonAccount?: string; // 所属业务员账号
  salespersonStatus: 'active' | 'inactive'; // 业务员状态
  team: string; // 所属团队
  activityTag: string; // 报名活动标签
  submitTime: string; // 报名提交时间
  registrationStatus: 'pending' | 'passed' | 'rejected' | 'not_registered' | string; // 报名状态
  registrationRemark?: string; // 报名状态备注
  joinTime?: string; // 报名加入时间 / 入网时间
  merchantRegion?: string[]; // 商户所在地区 [省, 市]
  branch: string; // 分行
  subBranch: string; // 支行
  merchantStatus: 'normal' | 'migrated'; // 商户状态
  settlementPersonName: string; // 结算人姓名
  settlementPersonCardNo: string; // 结算人卡号
  isEmployed: boolean; // 是否在职
  battalionCommander?: string; // 所属营长
  companyCommander?: string; // 所属连长
  activityName?: string; // 报名活动名称
  activityNo?: string; // 报名活动编号
  settlementAccountName?: string; // 结算户名
  settlementAccount?: string; // 结算账号
  openingBranchName?: string; // 开户支行名称
  operator?: string; // 操作人
  updateTime?: string; // 报名更新时间
  bankManagerName?: string; // 客户经理姓名
  isBankManagerNameLinked?: boolean;
  bankManagerNameLinkField?: string;
  bankManagerId?: string; // 客户经理工号
  isBankManagerIdLinked?: boolean;
  bankManagerIdLinkField?: string;
  businessConfirmation?: string; // 业务确认书
  isBusinessConfirmationLinked?: boolean;
  businessConfirmationLinkField?: string;
  bankBusinessConfirmation?: string; // 银行准入确认书
  isBankBusinessConfirmationLinked?: boolean;
  bankBusinessConfirmationLinkField?: string;
}

export interface ActivityMerchantPreviewItem {
  key: string;
  merchantName: string;
  channel: string;
  thirdPartyMerchantNo: string;
  registrationStatus: string;
  registrationRemark: string;
  isMismatch: boolean;
  mismatchReason?: string;
}

export interface ActivityMerchantChangeHistory {
  id: string;
  merchantKey: string;
  activityTag: string; // 活动标签
  changeTime: string; // 变更时间
  operation: string; // 操作类型（如：商户报名、取消报名、重新提报）
  operator?: string; // 操作人
  remark?: string;
}

export interface TieredAssessment {
  assessment: string; // 考核阶梯区间 (如 "5万-10万: 0.1%")
  limit: string; // 补贴额度上限 (如 "每户每月 500 元")
}

export interface BankPolicyItem {
  id: string;
  key: string;
  activityName: string; // 活动/政策名称
  bankActivityTag?: string; // 银行活动标签
  institution: string; // 合作银行机构
  targetAudience: string; // 适用对象
  subsidyMode: string; // 补贴模式 (立减 / 先收后返 / 立减&先收后返)
  scope: string; // 适用范围
  validityPeriod: string; // 有效期
  type: string; // 政策类型
  status: 'not_registered' | 'registering' | 'success' | 'failed'; // 状态
  region: string; // 省份/区域
  city?: string; // 城市
  cities?: string[]; // 覆盖城市列表
  channel?: string; // 所属通道
  bank?: string; // 银行名称
  subsidyCycle?: string; // 手续费补贴周期 (如 按月结算)
  subsidyRateMethod?: string; // 补贴费率及方式 (如 0.2% 返还)
  subsidyType?: string; // 补贴类型
  newCustomerPolicy?: string; // 新客活动政策
  tieredAssessments?: TieredAssessment[]; // 商户月日均阶梯考核
  effectiveTime?: string; // 生效时间
  policyNotes?: string; // 政策须知
  registrationNotes?: string; // 报名须知
  configProcess?: string; // 配置流程
  dateRange?: [string, string]; // 日期范围
  remarks?: string; // 备注
  introduction?: string; // 政策简介
  updateTime: string; // 更新时间
  operator?: string; // 操作人
}

export interface CustomFieldConfig {
  id: string;
  fieldName: string; // 字段名称
  fieldType: 'text' | 'number' | 'select' | 'multi_select' | 'date' | 'image'; // 字段类型
  isRequired: boolean; // 是否必填
  options?: string[]; // 下拉选项（用于单选/多选）
  linkSystemField?: string; // 关联系统字段
  linkBankField?: string; // 关联银行字段
}

export interface BranchNoticeConfig {
  branchKey: string; // 机构Key (总行或分行)
  branchName: string; // 机构名称
  isHeadBank: boolean; // 是否总行
  isPushNotice: boolean; // 是否推送政策告知书
  noticeFileName?: string; // 上传的告知书文件名
  noticeFileUrl?: string; // 上传的告知书文件URL
}

export interface ActivityTagItem {
  id: string;
  key: string;
  tagName: string; // 标签名称
  tagCode: string; // 标签编码
  supportedChannel: string; // 所属通道
  isZhongyuanBank: boolean; // 是否中原银行
  is18ActivityTag: boolean; // 是否18活动标签
  isPushNotification: boolean; // 是否推送通知
  status: 'active' | 'inactive'; // 状态
  creator: string; // 创建人
  createdAt: string; // 创建时间
  region?: string[]; // 适用地区
  channelActivityCode?: string; // 通道活动编号
  headOfficeBankCode?: string; // 总行银行编码
  headOfficeBankName?: string; // 适配总行名称
  customFields?: CustomFieldConfig[]; // 附加信息自定义字段
  branchNotices?: BranchNoticeConfig[]; // 各机构告知书配置
}

export interface HistorySubsidyPeriod {
  subsidyCycleStartTime: string;
  subsidyCycleEndTime: string;
  subsidyEffectiveTime: string;
  currentCycleTotalQuota: string;
  currentCycleUsedQuota: string;
}

export interface MerchantSubsidyItem {
  id: string;
  key: string;
  thirdPartyMerchantNo: string; // 第三方商户号
  merchantName: string; // 商户名称
  channel?: string; // 所属通道
  activityTag?: string; // 活动标签
  merchantStatus: 'normal' | 'abnormal'; // 商户状态
  team?: string; // 所属团队
  battalionCommander?: string; // 所属营长
  companyCommander?: string; // 所属连长
  subsidyCycleStartTime: string; // 补贴周期开始时间
  subsidyCycleEndTime: string; // 补贴周期结束时间
  merchantParticipationTime: string; // 商户参与补贴时间
  currentCycleTotalQuota: string; // 当前周期总额度
  currentCycleRemainingQuota: string; // 当前周期剩余额度
  salespersonName: string; // 业务员姓名
  salespersonAccount: string; // 业务员账号
  historySubsidy?: HistorySubsidyPeriod[]; // 历史补贴记录
}

export interface SubsidyPreviewItem {
  key: string;
  thirdPartyMerchantNo: string;
  merchantName: string;
  channel: string;
  subsidyCycleStartTime: string;
  merchantParticipationTime: string;
  subsidyCycleEndTime: string;
  currentCycleTotalQuota: string;
  isMismatch: boolean;
  mismatchReason?: string;
}

export interface QuotaChangeRecord {
  id: string;
  key: string;
  thirdPartyMerchantId: string; // 三方商户号
  bankActivityName: string; // 银行活动名称
  subsidyPeriodStart: string; // 补贴周期起始时间
  subsidyPeriodEnd: string; // 补贴周期结束时间
  beforeTotalAmount: number; // 修改前总额度
  afterTotalAmount: number; // 修改后总额度
  changeReason: string; // 修改原因
  changeTime: string; // 修改时间
  operator?: string; // 操作人
}
