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

// 批量变更活动标签导入预检项
export interface ActivityTagChangePreviewItem {
  key: string;
  merchantName: string;
  channel: string;
  thirdPartyMerchantNo: string;
  oldTag: string;
  newTag: string;
  activityName: string;
  activityNo: string;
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
  targetAudience?: string; // 适用对象
  subsidyMode?: string; // 补贴模式 (立减 / 先收后返 / 立减&先收后返)
  scope?: string; // 适用范围
  validityPeriod?: string; // 有效期
  type?: string; // 政策类型
  status?: '进行中' | '未开始' | '已暂停' | '已结束' | 'not_registered' | 'registering' | 'success' | 'failed' | string; // 状态
  region?: string; // 省份/区域
  city?: string; // 城市
  cities?: string[]; // 覆盖城市列表
  provinces?: string; // 适用省份
  channel?: string; // 所属通道
  channels?: string[]; // 支付通道列表 (如 微信支付, 支付宝, 银联二维码)
  bank?: string; // 银行名称
  tags?: string[]; // 活动标签列表 (如 满减立减, 刷卡返现, 爆款引流, 积分加倍)
  subsidyCycle?: string; // 手续费补贴周期 (如 日结T+1自动划扣打款)
  subsidyRateMethod?: string; // 补贴费率及方式 (如 单笔交易全额补贴0.38%手续费)
  subsidyType?: string; // 补贴类型
  newCustomerPolicy?: string; // 新客活动政策
  tieredAssessments?: TieredAssessment[]; // 商户月日均阶梯考核
  effectiveTime?: string; // 生效时间
  effectiveTimeDesc?: string; // 生效参考时间 (如 审核通过后 24 小时内实时生效)
  policyNotes?: string; // 政策须知 / 政策注意事项
  registrationNotes?: string; // 报名须知 / 报活动注意事项
  configProcess?: string; // 配置流程 / 活动配置流程及注意事项
  dateRange?: [string, string]; // 日期范围
  remarks?: string; // 备注 / 备注说明
  introduction?: string; // 政策简介
  updateTime: string; // 更新时间
  operator?: string; // 操作人
}

export interface CustomFieldConfig {
  id: string;
  fieldName: string; // 字段名称
  fieldType: '文本' | '数字' | '日期' | '图片' | '下拉多选' | 'text' | 'number' | 'select' | 'multi_select' | 'date' | 'image' | string; // 字段类型
  isRequired: boolean; // 是否必填
  isLinkSystemField?: boolean; // 是否关联系统字段
  linkSystemFieldName?: string; // 关联字段名
  guotongReturn?: '是' | '否' | string; // 国通返回 (单选)
  options?: string[]; // 下拉选项
}

export interface BankNoticeItemConfig {
  id: string;
  name: string; // 机构名称 (总行或分行名称)
  isHeadBank: boolean; // 是否总行
  isPushNotice: boolean; // 是否推送政策告知书
  noticeImageUrl?: string; // 告知书图片预览URL/文件名
}

export interface NoticeModalConfig {
  bankName: string; // 所属银行 (例如 中原银行股份有限公司)
  branches: string[]; // 总行对应分行名称 (例如 中原银行股份有限公司南阳分行, 中原银行股份有限公司商丘分行)
  headNotice: BankNoticeItemConfig; // 银行级别告知书
  branchNotices: BankNoticeItemConfig[]; // 各分行级别告知书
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
  supportedChannel: string; // 支持通道 (单选: 国通, 国通-GY, 易生, 银盛, 乐刷, 富友, 拉卡拉, 中投, 兴业自收单, 华夏自收单-GT)
  channelActivityCode?: string; // 通道活动编号
  headOfficeBankCode?: string; // 总行联行号
  bankBranches?: string[]; // 银行合作分行 (多选)
  isZhongyuanBank: boolean; // 是否中原银行活动
  isNeedAdditionalInfo?: boolean; // 是否需要附加信息 (是/否)
  isExportConfig?: boolean; // 活动导出字段配置 (是/否)
  exportFields?: string[]; // 导出字段 (多选)
  
  // 适用范围
  merchantTypes?: string[]; // 商户性质 (个体户, 企业, 小微)
  accountTypes?: string[]; // 账户类型 (对公, 对私法人, 对私非法人)
  settlementCycles?: string[]; // 结算周期 (T1, D1, D0)
  region?: string[]; // 适用地区 (两级省市多选)

  // 附加信息自定义字段
  customFields?: CustomFieldConfig[];

  // 是否推送告知书
  isPushNotification: boolean; // 是否推送告知书
  noticeConfig?: NoticeModalConfig; // 配置告知书结构化数据

  status: 'active' | 'inactive'; // 状态
  creator: string; // 创建人
  createdAt: string; // 创建时间
  updateTime?: string; // 更新时间
  updatedAt?: string; // 更新时间兼容别名

  // 兼容旧字段
  is18ActivityTag?: boolean; // 是否18活动标签
  headOfficeBankName?: string; // 适配总行名称
  branchNotices?: BranchNoticeConfig[]; // 旧版各机构告知书配置
}

export interface HistorySubsidyPeriod {
  id?: string;
  subsidyCycleStartTime: string; // 补贴周期起始时间
  subsidyEffectiveTime: string; // 商户补贴生效时间
  subsidyCycleEndTime: string; // 补贴周期结束时间
  currentCycleTotalQuota: string; // 当期总额度
  currentCycleUsedQuota: string; // 当期使用额度
}

export interface MerchantSubsidyItem {
  id: string;
  key: string;
  thirdPartyMerchantNo: string; // 三方商户号
  merchantName: string; // 商户名称
  channel: string; // 所属通道 (国通, 国通-GY, 银盛, 拉卡拉, 乐刷, 易生, 富友, 中投, 兴业自收单, 华夏自收单-GT)
  subsidyCycleStartTime: string; // 补贴周期起始
  subsidyCycleEndTime: string; // 补贴周期结束
  subsidyEffectiveTime: string; // 商户补贴生效 (商户活动生效时间)
  currentCycleTotalQuota: string; // 周期总额度
  currentCycleRemainingQuota: string; // 周期剩余额度
  activityTag: string; // 活动标签
  merchantStatus: 'normal' | 'cleared' | 'migrated' | string; // 商户状态 (正常 / 已清除)
  subsidyStatus: 'active' | 'inactive' | 'pending' | string; // 商户补贴状态 (生效中 / 失效 / 未生效)
  team: string; // 团队
  battalionCommander?: string; // 营长
  companyCommander?: string; // 连长
  salespersonName: string; // 所属业务员
  salespersonPhone?: string; // 业务员手机号
  salespersonAccount?: string; // 业务员账号
  updateMethod: '文件导入' | 'API接口获取' | '人工调整' | string; // 更新方式
  updateTime?: string; // 更新时间
  merchantParticipationTime?: string; // 参与时间兼容字段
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
