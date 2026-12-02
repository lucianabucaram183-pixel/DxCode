export type PreCheckStatus = '全部' | '待预检' | '预检中' | '预检驳回' | '预检通过';

export type MerchantStatus = '全部' | '正常' | '已清除';

export type EntryType = '全部' | '正常入网' | '切换通道';

export type PreCheckDeviceType = 
  | '全部'
  | '哆鑫宝碰码牌'
  | '18码牌'
  | '碰一下云音箱'
  | '插件'
  | '碰一下'
  | '扫码王'
  | '纯码牌'
  | '华智融云音响'
  | '无设备';

export type PreCheckChannel =
  | '全部'
  | '易生'
  | '乐刷'
  | '富友'
  | '银盛'
  | '国通'
  | '易生-YCB'
  | '中投'
  | '兴业自收单'
  | '拉卡拉'
  | '平安自收单'
  | '华夏自收单-GT'
  | '哆鑫宝特殊费率';

export type QuickTimeRange = '本日' | '本周' | '本月' | '本年';

export interface RejectHistoryItem {
  time: string;
  auditor: string;
  reason: string;
}

export interface MerchantPreCheckItem {
  id: string;
  merchantId: string;           // 商户ID
  systemMerchantId?: string;    // 系统商户 id（切换通道审核通过后联动写回 override）
  thirdPartyMerchantNo?: string; // 三方商户号（用于联动更新活动商户）
  merchantName: string;         // 商户名称
  contactPerson: string;        // 联系人
  contactPhone: string;         // 联系电话
  submitTime: string;           // 提交时间 (YYYY.MM.DD HH:mm:ss)
  entryType: '正常入网' | '切换通道'; // 入网类型 (新增)
  deviceType: string;           // 设备类型
  qrCodeId: string;             // 码牌ID
  bankActivity: string;         // 报名银行活动 (如 '测试平安合作分行' / '国通中原18' / '')
  merchantStatus: '正常' | '已清除'; // 商户状态
  preCheckStatus: '待预检' | '预检中' | '预检驳回' | '预检通过'; // 预检状态
  channel: string;              // 入网通道 (原所属通道)
  rejectReason?: string;        // 驳回原因
  auditor?: string;             // 审核人
  auditTime?: string;           // 审核时间
  rejectHistory?: RejectHistoryItem[]; // 历史驳回记录

  // --- 进件详情表单字段 (预检详情页面) ---
  // 1. 基础信息
  salesmanPhone?: string;       // 业务员手机号 (如 18252224444)
  merchantNature?: string;      // 商户性质 (个体户 / 企业 / 个人)

  // 2. 经营信息
  licenseImage?: string;        // 营业执照照片
  legalPersonName?: string;     // 营业执照法人姓名
  creditCode?: string;          // 统一社会信用代码
  licenseStartDate?: string;    // 营业执照有效期开始
  licenseEndDate?: string;      // 营业执照有效期结束
  licenseIsLongTerm?: boolean;  // 是否长期
  registeredName?: string;      // 注册名称
  registeredCapital?: string;   // 注册资本(万元)
  registeredAddress?: string;   // 注册地址

  // 3. 商户基本信息 (严格对齐最新截图)
  operatingName?: string;       // 经营名称
  industryCategory?: string;    // 所属行业 (如 快餐店 (5814))
  mainBusiness?: string;        // 主营业务 (如 餐饮)
  merchantQualification?: string; // 商户资质 (如 一般商户)
  storeLocation?: string;       // 门店所在位置 (如 商业区)
  businessLandType?: string;    // 营业用地 (如 租用)
  region?: string;              // 所属区域 (如 河南省郑州市金水区)
  actualAddress?: string;       // 实际经营地址 (如 郑州市金水区花园路国基路)
  contactEmail?: string;        // 联系邮箱 (如 cs@163.com)

  // 兼容旧字段别名
  unionpayIndustry?: string;
  alipayIndustry?: string;
  merchantCategory?: string;
  storeScale?: string;
  operatingStatus?: string;
  detailedAddress?: string;
  serviceEmail?: string;

  // 4. 法人信息
  idCardFrontImage?: string;    // 法人身份证人像面
  idCardBackImage?: string;     // 法人身份证国徽面
  legalPerson?: string;         // 法人姓名
  idCardNumber?: string;        // 法人身份证号
  legalPersonPhone?: string;    // 法人手机号
  idCardStartDate?: string;     // 证件有效期开始
  idCardEndDate?: string;       // 证件有效期结束
  idCardIsLongTerm?: boolean;   // 身份证是否长期

  // 5. 结算信息 (对齐截图)
  accountType?: string;         // 账户类型 (对私法人)
  bankPartnerBranch?: string;   // 银行合作分行 (如 平安银行红河分行)
  bankCardImage?: string;       // 银行卡卡号面照片
  accountName?: string;         // 账户名称 (李连珠)
  accountNumber?: string;       // 账号 (6236600055308621)
  bankCity?: string;            // 开户银行省市 (如 河南省郑州市)
  openBranchName?: string;      // 开户支行名称 (如 平安银行股份有限公司郑州花园路支行)
  clearingBankName?: string;    // 清算行全称
  branchBankName?: string;      // 开户支行全称
  bankUnionCode?: string;       // 开户支行联行号

  // 6. 费率信息 (对齐截图)
  settlementPeriod?: string;    // 结算周期 (D1)
  wechatRate?: string;          // 微信费率(%) (0.38)
  alipayRate?: string;          // 支付宝费率(%) (0.38)
  douyinRate?: string;          // 抖音费率(%) (0.38)
  unionpayDebitRate?: string;   // 云闪付借记卡费率(%) (0.38)
  unionpayCreditRate?: string;  // 云闪付贷记卡费率(%) (0.6)
  pinganDebitQrRate?: string;   // 平安借记卡二维码费率(%) (0.38)
  pinganCreditQrRate?: string;  // 平安贷记卡二维码费率(%) (0.6)
  creditRate?: string;
  debitRate?: string;
  creditCapFee?: string;
  debitCapFee?: string;
  wechatRate15?: string;
  alipayRate15?: string;

  // 7. 附件信息 (对齐截图9张)
  doorImage?: string;           // 门头照
  cashierImage?: string;        // 收银台照
  indoorImage1?: string;        // 内部环境照一
  indoorImage2?: string;        // 内部环境照二(非必填)
  indoorImage3?: string;        // 内部环境照三(非必填)
  noticeLetterUploadedImage?: string; // 手持告知书（上送三方）
  noticeLetterKeepImage?: string;     // 手持告知书（多鑫自留）
  leaseImage1?: string;         // 租赁合同一(非必填)
  leaseImage2?: string;         // 租赁合同二(非必填)

  // 兼容别名
  holdIdCardImage?: string;
  holdLicenseImage?: string;
  extraImage1?: string;
  leaseImage?: string;
}

export interface PreCheckFilterState {
  merchantName: string;
  merchantId: string;
  preCheckStatus: PreCheckStatus;
  merchantStatus: MerchantStatus;
  entryType: EntryType;
  deviceType: PreCheckDeviceType;
  channel: PreCheckChannel;
  quickTime: QuickTimeRange;
  startDate: string;
  endDate: string;
}
