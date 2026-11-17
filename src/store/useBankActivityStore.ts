import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BANK_ACTIVITY_TAGS_DATA } from '../data/bankActivityTagsData';
import {
  ActivityMerchantItem,
  ActivityMerchantChangeHistory,
  ActivityMerchantPreviewItem,
  ActivityTagChangePreviewItem,
  BankPolicyItem,
  ActivityTagItem,
  MerchantSubsidyItem,
  SubsidyPreviewItem,
  QuotaChangeRecord,
} from '../types/bankActivity';

interface BankActivityState {
  // ─── 1. 活动商户 ───
  merchants: ActivityMerchantItem[];
  histories: ActivityMerchantChangeHistory[];
  addMerchant: (merchant: Partial<ActivityMerchantItem>) => void;
  updateMerchant: (key: string, data: Partial<ActivityMerchantItem>, operator?: string) => void;
  applyMerchantRegistration: (key: string, data?: Partial<ActivityMerchantItem>, operator?: string) => void;
  cancelMerchantRegistration: (key: string, operator?: string) => void;
  batchUpdateMerchantStatus: (keys: string[], status: string, remark?: string, operator?: string) => void;
  importMerchantStatuses: (
    items: Array<{ thirdPartyMerchantNo: string; channel?: string; registrationStatus: string; registrationRemark?: string }>,
    operator?: string
  ) => { updatedCount: number; mismatchedCount: number; previewList: ActivityMerchantPreviewItem[] };
  importActivityTags: (
    items: Array<{ activityName?: string; activityNo?: string; merchantName?: string; thirdPartyMerchantNo: string; channel?: string; activityTag: string }>,
    operator?: string
  ) => { updatedCount: number; mismatchedCount: number; previewList: ActivityTagChangePreviewItem[] };
  // 批量变更活动：对选定商户统一更新报名活动名称/编号
  batchChangeActivity: (keys: string[], activityName: string, activityNo?: string, operator?: string) => number;
  // 批量终止活动：仅对「报名成功」的商户终止其活动参与（状态置为「活动已终止」），返回实际终止条数
  batchTerminateActivity: (keys: string[], operator?: string) => number;
  // 单商户终止活动：将报名状态更新为「活动已终止」并写入变更明细，返回是否成功
  terminateMerchantActivity: (key: string, operator?: string) => boolean;
  // 批量插入报名活动变更明细（供批量审核表「批量变更活动」审核通过后调用，活动商户列表变更明细弹窗展示）
  appendActivityChangeHistories: (
    items: Array<{ merchantKey: string; activityTag: string; operation: string; operator?: string; remark?: string }>
  ) => void;

  // ─── 2. 银行政策 ───
  policies: BankPolicyItem[];
  addPolicy: (policy: Partial<BankPolicyItem>, operator?: string) => void;
  updatePolicy: (id: string, data: Partial<BankPolicyItem>, operator?: string) => void;
  deletePolicy: (id: string) => void;

  // ─── 3. 活动标签 ───
  tags: ActivityTagItem[];
  addTag: (tag: Partial<ActivityTagItem>, operator?: string) => void;
  updateTag: (id: string, data: Partial<ActivityTagItem>, operator?: string) => void;
  toggleTagStatus: (id: string) => void;
  deleteTag: (id: string) => void;

  // ─── 4. 商户补贴 ───
  subsidies: MerchantSubsidyItem[];
  updateSubsidyQuota: (key: string, newTotalQuota: string, reason?: string, operator?: string) => void;
  importSubsidyQuotas: (
    rows: Array<{ thirdPartyMerchantNo: string; channel?: string; newTotalQuota: string; reason?: string }>,
    operator?: string
  ) => { updatedCount: number; mismatchedCount: number; previewList: SubsidyPreviewItem[] };
  batchImportSubsidyFiles: (
    files: Array<{ fileName: string; channel: string; rowCount?: number; customItems?: Partial<MerchantSubsidyItem>[] }>,
    operator?: string
  ) => { successCount: number; failCount: number; totalCount: number; message: string };

  // ─── 5. 额度包变更记录 ───
  quotaRecords: QuotaChangeRecord[];
  addQuotaRecord: (record: Omit<QuotaChangeRecord, 'id' | 'key' | 'changeTime'>) => void;
}

const formatNow = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

// 初始商户数据
const INITIAL_MERCHANTS: ActivityMerchantItem[] = [
  {
    key: 'MER_001',
    merchantName: '郑州市金水区豫味轩餐饮店',
    channel: '国通',
    thirdPartyMerchantNo: '848100294819001',
    salesperson: '张晓峰',
    salespersonAccount: 'zhangxf01',
    salespersonStatus: 'active',
    team: '华中运营一部',
    activityTag: '新客立减',
    submitTime: '2026-08-10 14:20:00',
    registrationStatus: '报名成功',
    registrationRemark: '资质审核通过，银行额度已核发',
    joinTime: '2026-08-11 09:30:00',
    merchantRegion: ['河南省', '郑州市', '金水区'],
    branch: '中原银行郑州分行',
    subBranch: '金水区花园路支行',
    merchantStatus: 'normal',
    settlementPersonName: '王建国',
    settlementPersonCardNo: '6222021402019283719',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    activityName: '2026春季满减',
    activityNo: 'ACT_2023001',
    settlementAccountName: '王建国',
    settlementAccount: '6222021402019283719',
    openingBranchName: '中原银行郑州花园路支行',
    operator: 'admin',
    updateTime: '2026-08-11 09:30:00',
    bankManagerName: '刘明辉',
    bankManagerId: 'ZYB880192',
    isBankManagerNameLinked: false,
    isBankManagerIdLinked: false,
    businessConfirmation: '已确认',
    isBusinessConfirmationLinked: false,
    bankBusinessConfirmation: '已确认',
    isBankBusinessConfirmationLinked: false,
  },
  {
    key: 'MER_002',
    merchantName: '洛阳市涧西区盛世家电城',
    channel: '易生',
    thirdPartyMerchantNo: '822300192847102',
    salesperson: '赵立强',
    salespersonAccount: 'zhaolq02',
    salespersonStatus: 'active',
    team: '华中运营二部',
    activityTag: '中信银行绿色家电惠民补贴',
    submitTime: '2026-08-12 10:15:00',
    registrationStatus: '报名中',
    registrationRemark: '等待银行支行客户经理现场核验',
    joinTime: '2026-08-12 10:15:00',
    merchantRegion: ['河南省', '洛阳市', '涧西区'],
    branch: '中信银行洛阳分行',
    subBranch: '涧西支行',
    merchantStatus: 'normal',
    settlementPersonName: '李金生',
    settlementPersonCardNo: '6217002819203948571',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '郭海军',
    activityName: '家电下乡与数码消费补息计划',
    activityNo: 'ACT_2023002',
    settlementAccountName: '洛阳市涧西区盛世家电城',
    settlementAccount: '6217002819203948571',
    openingBranchName: '中信银行洛阳涧西支行',
    operator: 'admin',
    updateTime: '2026-08-12 10:15:00',
    bankManagerName: '杨秀琴',
    bankManagerId: 'ZXB990123',
    isBankManagerNameLinked: true,
    bankManagerNameLinkField: '多鑫经理姓名',
    isBankManagerIdLinked: true,
    bankManagerIdLinkField: '多鑫经理工号',
    businessConfirmation: '待确认',
    isBusinessConfirmationLinked: false,
    bankBusinessConfirmation: '待确认',
    isBankBusinessConfirmationLinked: false,
  },
  {
    key: 'MER_003',
    merchantName: '开封市龙亭区古城清真糕点坊',
    channel: '乐刷',
    thirdPartyMerchantNo: '833900182746193',
    salesperson: '孙浩',
    salespersonAccount: 'sunhao03',
    salespersonStatus: 'active',
    team: '文旅示范团队',
    activityTag: '浦发银行文旅商圈专项满减',
    submitTime: '2026-08-08 16:40:00',
    registrationStatus: '报名失败',
    registrationRemark: '营业执照经营范围与文旅补贴主体不符，需补充文化商圈备案证明',
    joinTime: '2026-08-08 16:40:00',
    merchantRegion: ['河南省', '开封市', '龙亭区'],
    branch: '浦发银行开封分行',
    subBranch: '宋城路支行',
    merchantStatus: 'normal',
    settlementPersonName: '马玉兰',
    settlementPersonCardNo: '6225881928374650192',
    isEmployed: true,
    battalionCommander: '王志军',
    companyCommander: '朱宝国',
    activityName: '文旅餐饮商圈消费券满减活动',
    activityNo: 'ACT_2023003',
    settlementAccountName: '马玉兰',
    settlementAccount: '6225881928374650192',
    openingBranchName: '浦发银行开封宋城路支行',
    operator: 'admin',
    updateTime: '2026-08-09 11:20:00',
    bankManagerName: '周小波',
    bankManagerId: 'SPDB10293',
    isBankManagerNameLinked: false,
    isBankManagerIdLinked: false,
    businessConfirmation: '已确认',
    bankBusinessConfirmation: '退回修改',
  },
  {
    key: 'MER_004',
    merchantName: '武汉市江汉区楚风日用百货商行',
    channel: '银盛',
    thirdPartyMerchantNo: '855200192837482',
    salesperson: '吴敏',
    salespersonAccount: 'wumin04',
    salespersonStatus: 'active',
    team: '华中长江战队',
    activityTag: '汉口银行小微商户纾困补贴',
    submitTime: '2026-08-14 09:00:00',
    registrationStatus: '报名成功',
    registrationRemark: '审批完成，首期 2000 元额度包已生效',
    joinTime: '2026-08-14 15:30:00',
    merchantRegion: ['湖北省', '武汉市', '江汉区'],
    branch: '汉口银行武汉分行',
    subBranch: '江汉支行',
    merchantStatus: 'normal',
    settlementPersonName: '吴楚天',
    settlementPersonCardNo: '6230521982736451928',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '高德民',
    activityName: '汉口银行微利百货补贴',
    activityNo: 'ACT_2023004',
    settlementAccountName: '吴楚天',
    settlementAccount: '6230521982736451928',
    openingBranchName: '汉口银行江汉路支行',
    operator: 'admin',
    updateTime: '2026-08-14 15:30:00',
    bankManagerName: '何丽红',
    bankManagerId: 'HKB551029',
    isBankManagerNameLinked: false,
    isBankManagerIdLinked: false,
    businessConfirmation: '已确认',
    bankBusinessConfirmation: '已确认',
  },
  {
    key: 'MER_005',
    merchantName: '西安市碑林区长安一碗香泡馍馆',
    channel: '富友',
    thirdPartyMerchantNo: '866100293847591',
    salesperson: '郑浩宇',
    salespersonAccount: 'zhenghy05',
    salespersonStatus: 'active',
    team: '西北拓展一部',
    activityTag: '秦农银行古城美食惠民季',
    submitTime: '2026-08-15 11:25:00',
    registrationStatus: '未报名',
    registrationRemark: '商户资料已建档，待业务员发起报名',
    joinTime: '2026-08-15 11:25:00',
    merchantRegion: ['陕西省', '西安市', '碑林区'],
    branch: '秦农银行西安总行',
    subBranch: '碑林支行',
    merchantStatus: 'normal',
    settlementPersonName: '张国安',
    settlementPersonCardNo: '6217852938471928374',
    isEmployed: false,
    battalionCommander: '王志军',
    companyCommander: '刘长青',
    activityName: '秦农银行老字号美食立减',
    activityNo: 'ACT_2023005',
    settlementAccountName: '张国安',
    settlementAccount: '6217852938471928374',
    openingBranchName: '秦农银行碑林南门支行',
    operator: 'admin',
    updateTime: '2026-08-15 11:25:00',
  },
  {
    key: 'MER_006',
    merchantName: '成都市锦江区蜀韵川味火锅店',
    channel: '拉卡拉',
    thirdPartyMerchantNo: '877300192837465',
    salesperson: '黄雅婷',
    salespersonAccount: 'huangyt06',
    salespersonStatus: 'active',
    team: '西南大区运营部',
    activityTag: '成都农商行天府美食消费券',
    submitTime: '2026-08-16 13:45:00',
    registrationStatus: '推送失败',
    registrationRemark: '上游通道接口响应超时（Gateway Timeout 504）',
    joinTime: '2026-08-16 17:10:00',
    merchantRegion: ['四川省', '成都市', '锦江区'],
    branch: '成都农商行锦江支行',
    subBranch: '春熙路支行',
    merchantStatus: 'normal',
    settlementPersonName: '罗文博',
    settlementPersonCardNo: '6228481928374651920',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '徐东升',
    activityName: '天府美食节满100减30',
    activityNo: 'ACT_2023006',
    settlementAccountName: '成都市锦江区蜀韵川味火锅店',
    settlementAccount: '6228481928374651920',
    openingBranchName: '成都农商行春熙路支行',
    operator: 'admin',
    updateTime: '2026-08-16 17:10:00',
    bankManagerName: '赵俊杰',
    bankManagerId: 'CDRCB2039',
  },
  {
    key: 'MER_007',
    merchantName: '长沙市岳麓区湘遇味觉餐厅',
    channel: '兴业',
    thirdPartyMerchantNo: '811900293847602',
    salesperson: '林晓',
    salespersonAccount: 'linxiao07',
    salespersonStatus: 'active',
    team: '华中运营三部',
    activityTag: '兴业银行消费立减', // 切换通道时选择的活动
    submitTime: '2026-11-05 15:10:00',
    registrationStatus: '未报名',
    registrationRemark: '通道切换审核通过后由系统按切换时选择活动更新活动标签，活动状态置为未报名',
    joinTime: '2026-11-05 15:10:00',
    merchantRegion: ['湖南省', '长沙市', '岳麓区'],
    branch: '兴业银行长沙分行',
    subBranch: '岳麓支行',
    merchantStatus: 'normal',
    settlementPersonName: '周文斌',
    settlementPersonCardNo: '6214862938471029384',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    activityName: '兴业银行消费立减',
    activityNo: 'ACT_2023015',
    settlementAccountName: '周文斌',
    settlementAccount: '6214862938471029384',
    openingBranchName: '兴业银行岳麓支行',
    operator: 'admin',
    updateTime: '2026-11-05 15:10:00',
  },
  {
    key: 'MER_008',
    merchantName: '郑州市二七区中原购实惠超市',
    channel: '平安',
    thirdPartyMerchantNo: '815500293847703',
    salesperson: '王磊',
    salespersonAccount: 'wanglei08',
    salespersonStatus: 'active',
    team: '华中运营一部',
    activityTag: '平安银行郑州分行活动', // 切换通道时选择的活动
    submitTime: '2026-11-04 10:30:00',
    registrationStatus: '未报名',
    registrationRemark: '通道切换审核通过后由系统按切换时选择活动更新活动标签，活动状态置为未报名',
    joinTime: '2026-11-04 10:30:00',
    merchantRegion: ['河南省', '郑州市', '二七区'],
    branch: '平安银行郑州分行',
    subBranch: '二七广场支行',
    merchantStatus: 'normal',
    settlementPersonName: '赵国强',
    settlementPersonCardNo: '6230582938472019384',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    activityName: '平安银行郑州分行活动',
    activityNo: 'ACT_2023016',
    settlementAccountName: '赵国强',
    settlementAccount: '6230582938472019384',
    openingBranchName: '平安银行二七广场支行',
    operator: 'admin',
    updateTime: '2026-11-04 10:30:00',
  },
  {
    key: 'MER_009',
    merchantName: '金华市义乌小商品商行（国通-GY测试）',
    channel: '国通-GY',
    thirdPartyMerchantNo: '800000909',
    salesperson: '陈志强',
    salespersonAccount: 'chenzq09',
    salespersonStatus: 'active',
    team: '华东运营一部',
    activityTag: '国通-GY消费立减专项',
    submitTime: '2026-11-06 09:30:00',
    registrationStatus: '已报名',
    registrationRemark: '国通-GY渠道直联报名成功',
    joinTime: '2026-11-06 09:30:00',
    merchantRegion: ['浙江省', '金华市', '义乌市'],
    branch: '中国工商银行金华分行',
    subBranch: '义乌支行',
    merchantStatus: 'normal',
    settlementPersonName: '周建华',
    settlementPersonCardNo: '6222021208001234909',
    isEmployed: true,
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    activityName: '国通-GY消费立减专项',
    activityNo: 'ACT_2026099',
    settlementAccountName: '周建华',
    settlementAccount: '6222021208001234909',
    openingBranchName: '中国工商银行义乌支行',
    operator: 'admin',
    updateTime: '2026-11-06 09:30:00',
  },
];

// 初始历史变更记录（匹配截图）
const INITIAL_HISTORIES: ActivityMerchantChangeHistory[] = [
  {
    id: 'HIST_001',
    merchantKey: 'MER_001',
    activityTag: '新客立减',
    changeTime: '2026-04-17 09:00:00',
    operation: '商户报名',
    operator: 'admin',
    remark: '商户首次发起报名',
  },
  {
    id: 'HIST_002',
    merchantKey: 'MER_001',
    activityTag: '新客立减',
    changeTime: '2026-04-17 10:00:00',
    operation: '取消报名',
    operator: 'admin',
    remark: '用户主动取消',
  },
  {
    id: 'HIST_003',
    merchantKey: 'MER_001',
    activityTag: '新客立减',
    changeTime: '2026-04-17 11:00:00',
    operation: '重新提报',
    operator: 'admin',
    remark: '商户补充资质后重新提报',
  },
  {
    id: 'HIST_004',
    merchantKey: 'MER_002',
    activityTag: '中信银行绿色家电惠民补贴',
    changeTime: '2026-08-12 10:15:00',
    operation: '商户报名',
    operator: 'admin',
  },
  {
    id: 'HIST_005',
    merchantKey: 'MER_003',
    activityTag: '浦发银行文旅商圈专项满减',
    changeTime: '2026-08-08 16:40:00',
    operation: '商户报名',
    operator: 'admin',
  },
];

// 初始政策数据
const INITIAL_POLICIES: BankPolicyItem[] = [
  {
    id: 'BP001',
    key: 'BP001',
    activityName: '2026招商银行信用卡线下扫码满减狂欢立减季',
    bankActivityTag: '新客立减',
    bank: '招商银行',
    institution: '招商银行',
    targetAudience: '餐饮美食、连锁超市等线下收单商户',
    status: '进行中' as any,
    city: '北京、上海、广州、深圳、杭州、成都、重庆、武汉、南京、西安',
    cities: ['北京市', '上海市', '广州市', '深圳市', '杭州市', '成都市', '重庆市', '武汉市', '南京市', '西安市'],
    channel: '国通、易生、银盛',
    channels: ['国通', '易生', '银盛'],
    validityPeriod: '2026-06-01 至 2026-08-31',
    effectiveTimeDesc: '审核通过后 24 小时内实时生效',
    tags: ['新客立减'],
    introduction: '招商银行信用卡主打线下扫码满减优惠，覆盖餐饮连锁与高频零售商户，助力商户客单价提升。',
    subsidyType: '单笔消费满100元随机立减20-50元叠加信用卡刷卡返现，并赠送分期双倍积分优惠券',
    subsidyRateMethod: '单笔交易全额补贴0.38%手续费，平台与银行按6:4自动划转至商户结算卡',
    subsidyCycle: '日结T+1自动划扣打款',
    newCustomerPolicy: '首次绑定招行信用卡并完成首单消费的商户，享新客户开户额外补贴 200 元现金券，次月结算自动冲抵手续费。',
    tieredAssessments: [
      { assessment: '商户月日均交易额 ≥ 1 万元', limit: '1,500 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 5 万元', limit: '6,000 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 20 万元', limit: '30,000 元 / 月' },
    ],
    policyNotes: '1. 仅限真实实体经营商户申请；2. 同一商户号不可与工行立减活动同时享受；3. 严禁虚假刷单行为。',
    registrationNotes: '提交申请前请确认商户营业执照在有效期内，并提供门头照与前台聚合码照。',
    configProcess: '商户进件成功 -> 渠道侧开启招商优惠通道 -> 后台校验商户日均交易量 -> 每日凌晨自动核销补贴',
    remarks: '重点大客户专属政策，由招商银行信用卡中心联合营销资金池支持。',
    operator: 'admin',
    updateTime: '2026-07-27 09:20:15',
  },
  {
    id: 'BP002',
    key: 'BP002',
    activityName: '中国工商银行借记卡聚合支付随机立减营销活动',
    bankActivityTag: '新客立减',
    bank: '中国工商银行',
    institution: '中国工商银行',
    targetAudience: '全行业通用小微零售与餐饮商户',
    status: '进行中' as any,
    city: '北京市、上海市、广州市、深圳市、武汉市、成都市、杭州市、西安市',
    cities: ['北京市', '上海市', '广州市', '深圳市', '武汉市', '成都市', '杭州市', '西安市'],
    channel: '乐刷、富友、拉卡拉',
    channels: ['乐刷', '富友', '拉卡拉'],
    validityPeriod: '2026-05-01 至 2026-10-31',
    effectiveTimeDesc: '实时生效',
    tags: ['新客立减'],
    introduction: '工行借记卡全国扫码立减活动，全面降低商户收单手续费负担。',
    subsidyType: '用户使用工行借记卡扫码支付单笔订单满10元即随机立减，最高立减99元。日限1次',
    subsidyRateMethod: '全额补贴手续费，交易发生后实时扣减',
    subsidyCycle: '实时立减结算',
    newCustomerPolicy: '新入网商户享首月0费率优惠，单月最高补贴1000元。',
    tieredAssessments: [
      { assessment: '商户月日均交易额 ≥ 1 万元', limit: '1,000 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 5 万元', limit: '5,000 元 / 月' },
    ],
    policyNotes: '仅支持工行借记卡支付交易。',
    registrationNotes: '需上传门头照和营业执照。',
    configProcess: '自动核销清算',
    remarks: '工行总行信用卡中心联合开展。',
    operator: '张运营',
    updateTime: '2026-07-26 16:45:30',
  },
  {
    id: 'BP003',
    key: 'BP003',
    activityName: '中原银行2026餐饮惠民补息专项政策',
    bankActivityTag: '新客立减',
    bank: '中原银行',
    institution: '中原银行',
    targetAudience: '具备合法餐饮经营资质的小微商户',
    status: '未开始' as any,
    city: '郑州市、洛阳市、开封市、新乡市、焦作市、许昌市、安阳市',
    cities: ['郑州市', '洛阳市', '开封市', '新乡市', '焦作市', '许昌市', '安阳市'],
    channel: '国通、易生',
    channels: ['国通', '易生'],
    validityPeriod: '2026-09-01 至 2026-12-31',
    effectiveTimeDesc: 'T+1生效',
    tags: ['新客立减'],
    introduction: '中原银行专属餐饮行业费率扶持补贴。',
    subsidyType: '借记卡 0.2% 减免补贴，贷记卡 0.15% 返还，新入网商户首月享受 0 费率封顶补贴',
    subsidyRateMethod: '借记卡 0.2% 减免补贴，按月返还',
    subsidyCycle: '按自然月结算（次月10日前发放）',
    newCustomerPolicy: '新客首月补贴封顶 1000 元，入网满3个月且月日均达标另享专属提额包。',
    tieredAssessments: [
      { assessment: '商户月日均交易额 ≥ 1 万元', limit: '300 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 5 万元', limit: '800 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 20 万元', limit: '2,000 元 / 月' },
    ],
    policyNotes: '需真实餐饮经营场景流水。',
    registrationNotes: '需法人中原银行一类借记卡。',
    configProcess: '业务员提报 -> 分行审核 -> 下发额度',
    remarks: '中原银行重点推进政策。',
    operator: 'admin',
    updateTime: '2026-08-15 10:00:00',
  },
  {
    id: 'BP004',
    key: 'BP004',
    activityName: '中信银行绿色家电与数码换新消费补息',
    bankActivityTag: '中信银行绿色家电惠民补贴',
    bank: '中信银行',
    institution: '中信银行',
    targetAudience: '家电、数码、家居类实体门店',
    status: '已暂停' as any,
    city: '北京市、上海市、广州市、深圳市、成都市、南京市、武汉市',
    cities: ['北京市', '上海市', '广州市', '深圳市', '成都市', '南京市', '武汉市'],
    channel: '中投、兴业自收单',
    channels: ['中投', '兴业自收单'],
    validityPeriod: '2026-03-01 至 2026-09-30',
    effectiveTimeDesc: '审核通过后即时生效',
    tags: ['中信银行绿色家电惠民补贴'],
    introduction: '家电及数码产品以旧换新专项消费补息。',
    subsidyType: '信用卡分期满2000立减100元，立享零利息补贴',
    subsidyRateMethod: '信用卡交易立减 0.3%',
    subsidyCycle: '实时立减',
    newCustomerPolicy: '首次分期商户额外赠送专属礼包与 500 元手续费抵用券。',
    tieredAssessments: [
      { assessment: '商户月日均交易额 ≥ 5 万元', limit: '1,000 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 20 万元', limit: '3,000 元 / 月' },
    ],
    policyNotes: '仅限指定授权经销门店参与。',
    registrationNotes: '上传家电经销授权书。',
    configProcess: '实时核销冲抵',
    remarks: '中信银行绿色低碳消费专项基金。',
    operator: '李经理',
    updateTime: '2026-08-12 14:30:00',
  },
  {
    id: 'BP005',
    key: 'BP005',
    activityName: '2026国通-GY商贸商户消费立减专项政策',
    bankActivityTag: '国通-GY消费立减专项',
    bank: '工商银行',
    institution: '工商银行',
    targetAudience: '线下批发零售与餐饮百货实体商户',
    status: '进行中' as any,
    city: '杭州市、金华市、宁波市、温州市',
    cities: ['杭州市', '金华市', '宁波市', '温州市'],
    channel: '国通-GY',
    channels: ['国通-GY'],
    validityPeriod: '2026-04-01 至 2026-12-31',
    effectiveTimeDesc: '审核通过后即时生效',
    tags: ['国通-GY消费立减专项'],
    introduction: '国通-GY渠道专属线下消费满减及手续费补贴政策，助力实体零售与批发商户降本增效。',
    subsidyType: '单笔扫码消费满50元立减5元并享手续费返还补贴',
    subsidyRateMethod: '手续费补贴 0.25%',
    subsidyCycle: '按月结算',
    newCustomerPolicy: '新入网国通-GY商户首月享额外 300 元补贴额度。',
    tieredAssessments: [
      { assessment: '商户月日均交易额 ≥ 2 万元', limit: '1,000 元 / 月' },
      { assessment: '商户月日均交易额 ≥ 8 万元', limit: '4,000 元 / 月' },
    ],
    policyNotes: '1. 仅限国通-GY渠道合规入网商户参与；2. 严禁套现及虚假交易。',
    registrationNotes: '需上传营业执照、门头照及收银台照片。',
    configProcess: '商户报名 -> 渠道审核 -> 自动配置消费立减权益',
    remarks: '国通-GY专项营销补贴资金池支持。',
    operator: 'admin',
    updateTime: '2026-11-06 10:00:00',
  },
];

// 初始标签数据（以用户导入的226条真实银行活动名称与通道级状态为核心数据源，结合测试示范标签）
const INITIAL_TAGS: ActivityTagItem[] = [
  ...BANK_ACTIVITY_TAGS_DATA,
  {
    id: 'TAG_001',
    key: 'TAG_001',
    tagName: '新客立减',
    tagCode: 'NEW_CUST_DISCOUNT',
    supportedChannel: '国通',
    isZhongyuanBank: true,
    isNeedAdditionalInfo: true,
    isExportConfig: true,
    exportFields: ['商户性质', '经营名称', '社会信用统一代码', '法人姓名', '法人身份证号', '结算人手机号', '结算人身份证号码', '经营地址', '银行客户经理姓名', '银行客户经理工号', '合作银行支行'],
    merchantTypes: ['个体户', '企业', '小微'],
    accountTypes: ['对公', '对私法人'],
    settlementCycles: ['T1', 'D1'],
    isPushNotification: true,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-01-01 00:00:00',
    updateTime: '2026-08-11 09:30:00',
    channelActivityCode: 'GT_ACT_202601',
    headOfficeBankCode: '313491000018',
    headOfficeBankName: '中原银行股份有限公司',
    region: ['郑州市', '洛阳市', '开封市', '南阳市', '商丘市'],
    customFields: [
      { id: 'cf_1', fieldName: '银行客户经理姓名', fieldType: '文本', isRequired: true, isLinkSystemField: true, linkSystemFieldName: '银行客户经理姓名', guotongReturn: 'cust_mgr_name' },
      { id: 'cf_2', fieldName: '银行经理工号', fieldType: '文本', isRequired: true, isLinkSystemField: true, linkSystemFieldName: '银行客户经理工号', guotongReturn: 'cust_mgr_id' },
      { id: 'cf_3', fieldName: '合作银行支行', fieldType: '文本', isRequired: false, isLinkSystemField: true, linkSystemFieldName: '合作银行支行', guotongReturn: 'branch_code' },
    ],
    noticeConfig: {
      bankName: '中原银行股份有限公司',
      branches: ['中原银行股份有限公司南阳分行', '中原银行股份有限公司商丘分行'],
      headNotice: {
        id: 'hn_1',
        name: '中原银行股份有限公司',
        isHeadBank: true,
        isPushNotice: true,
        noticeImageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=60',
      },
      branchNotices: [
        {
          id: 'bn_1',
          name: '中原银行股份有限公司南阳分行',
          isHeadBank: false,
          isPushNotice: true,
          noticeImageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=60',
        },
        {
          id: 'bn_2',
          name: '中原银行股份有限公司商丘分行',
          isHeadBank: false,
          isPushNotice: false,
          noticeImageUrl: '',
        },
      ],
    },
  },
  {
    id: 'TAG_002',
    key: 'TAG_002',
    tagName: '中信银行绿色家电惠民补贴',
    tagCode: 'CITIC_GREEN_2026',
    supportedChannel: '易生',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: true,
    isExportConfig: true,
    exportFields: ['商户性质', '经营名称', '社会信用统一代码', '法人姓名', '经营地址', '银行客户经理姓名'],
    merchantTypes: ['企业'],
    accountTypes: ['对公'],
    settlementCycles: ['T1'],
    isPushNotification: true,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-02-15 11:30:00',
    updateTime: '2026-08-12 14:15:00',
    channelActivityCode: 'YS_CITIC_8802',
    headOfficeBankCode: '302100011000',
    headOfficeBankName: '中信银行股份有限公司',
    region: ['北京市', '上海市', '广州市', '深圳市'],
    customFields: [
      { id: 'cf_11', fieldName: '门店经营面积(平米)', fieldType: '数字', isRequired: false, isLinkSystemField: false, guotongReturn: '' },
    ],
    noticeConfig: {
      bankName: '中信银行股份有限公司',
      branches: ['中信银行股份有限公司北京分行', '中信银行股份有限公司上海分行'],
      headNotice: {
        id: 'hn_2',
        name: '中信银行股份有限公司',
        isHeadBank: true,
        isPushNotice: true,
        noticeImageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=60',
      },
      branchNotices: [
        {
          id: 'bn_21',
          name: '中信银行股份有限公司北京分行',
          isHeadBank: false,
          isPushNotice: true,
          noticeImageUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&auto=format&fit=crop&q=60',
        },
      ],
    },
  },
  {
    id: 'TAG_003',
    key: 'TAG_003',
    tagName: '浦发银行文旅商圈专项满减',
    tagCode: 'SPDB_TOURISM_2026',
    supportedChannel: '乐刷',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['个体户', '小微'],
    accountTypes: ['对私法人', '对私非法人'],
    settlementCycles: ['D0', 'D1'],
    isPushNotification: false,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-03-01 09:00:00',
    updateTime: '2026-08-14 16:20:00',
    channelActivityCode: 'LS_SPDB_9901',
    headOfficeBankCode: '310290000013',
    headOfficeBankName: '上海浦东发展银行股份有限公司',
    region: ['郑州市', '洛阳市', '开封市'],
    customFields: [],
  },
  {
    id: 'TAG_004',
    key: 'TAG_004',
    tagName: '汉口银行小微商户纾困补贴',
    tagCode: 'HKB_RELIEF_2026',
    supportedChannel: '银盛',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['小微'],
    accountTypes: ['对私法人'],
    settlementCycles: ['T1'],
    isPushNotification: true,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-03-10 14:00:00',
    updateTime: '2026-08-15 10:00:00',
    channelActivityCode: 'YS_HKB_3301',
    headOfficeBankCode: '313521000011',
    headOfficeBankName: '汉口银行股份有限公司',
    region: ['武汉市', '黄石市', '襄阳市'],
    customFields: [],
  },
  {
    id: 'TAG_005',
    key: 'TAG_005',
    tagName: '秦农银行古城美食惠民季',
    tagCode: 'QNB_FOOD_2026',
    supportedChannel: '富友',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['个体户', '企业'],
    accountTypes: ['对公', '对私法人'],
    settlementCycles: ['T1', 'D1'],
    isPushNotification: true,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-04-01 10:00:00',
    updateTime: '2026-08-16 11:30:00',
    channelActivityCode: 'FY_QNB_6601',
    headOfficeBankCode: '314791000011',
    headOfficeBankName: '陕西秦农农村商业银行股份有限公司',
    region: ['西安市', '宝鸡市', '咸阳市'],
    customFields: [],
  },
  {
    id: 'TAG_006',
    key: 'TAG_006',
    tagName: '拉卡拉商户开业大吉狂欢季',
    tagCode: 'LKL_GRAND_2026',
    supportedChannel: '拉卡拉',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['个体户', '小微'],
    accountTypes: ['对私法人'],
    settlementCycles: ['D0'],
    isPushNotification: false,
    status: 'inactive',
    creator: 'admin',
    createdAt: '2026-05-20 15:30:00',
    updateTime: '2026-08-18 18:00:00',
    channelActivityCode: 'LKL_ACT_7701',
    headOfficeBankCode: '308584000010',
    headOfficeBankName: '招商银行股份有限公司',
    region: ['成都市', '绵阳市'],
    customFields: [],
  },
  {
    id: 'TAG_007',
    key: 'TAG_007',
    tagName: '国通-GY消费立减专项',
    tagCode: 'GTGY_CONSUME_2026',
    supportedChannel: '国通-GY',
    isZhongyuanBank: false,
    isNeedAdditionalInfo: false,
    isExportConfig: false,
    exportFields: [],
    merchantTypes: ['个体户', '企业'],
    accountTypes: ['对私法人', '对公账户'],
    settlementCycles: ['D0', 'D1'],
    isPushNotification: false,
    status: 'active',
    creator: 'admin',
    createdAt: '2026-11-06 09:00:00',
    updateTime: '2026-11-06 09:00:00',
    channelActivityCode: 'GTGY_ACT_202601',
    headOfficeBankCode: '102100099996',
    headOfficeBankName: '中国工商银行股份有限公司',
    region: ['杭州市', '金华市', '宁波市'],
    customFields: [],
  },
];

// 初始商户补贴
const INITIAL_SUBSIDIES: MerchantSubsidyItem[] = [
  {
    id: 'SUB_000',
    key: 'SUB_000',
    thirdPartyMerchantNo: 'LS882019004',
    merchantName: '永辉超市（望京店）',
    channel: '乐刷',
    subsidyCycleStartTime: '2026-03-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-03-01 00:00',
    currentCycleTotalQuota: '60000.00',
    currentCycleRemainingQuota: '23000.00',
    activityTag: '品牌联名',
    merchantStatus: 'cleared',
    subsidyStatus: 'active',
    team: '华东二区',
    battalionCommander: '赵营长',
    companyCommander: '孙连长',
    salespersonName: '李小红',
    salespersonPhone: '13800002222',
    salespersonAccount: '13800002222',
    updateMethod: '文件导入',
    updateTime: '2026-08-20 14:00:00',
    historySubsidy: [
      {
        id: 'HP_001',
        subsidyCycleStartTime: '2022-01-01',
        subsidyEffectiveTime: '2022-01-15',
        subsidyCycleEndTime: '2022-12-31',
        currentCycleTotalQuota: '4000.00',
        currentCycleUsedQuota: '4000.00',
      },
    ],
  },
  {
    id: 'SUB_001',
    key: 'SUB_001',
    thirdPartyMerchantNo: 'GT662019001',
    merchantName: '郑州市金水区豫味轩餐饮店',
    channel: '国通',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-08-01 09:30',
    currentCycleTotalQuota: '2000.00',
    currentCycleRemainingQuota: '1430.50',
    activityTag: '新客立减',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华中运营一部',
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    salespersonName: '张晓峰',
    salespersonPhone: '13911112233',
    salespersonAccount: 'zhangxf01',
    updateMethod: 'API接口获取',
    updateTime: '2026-08-21 08:30:00',
    historySubsidy: [
      {
        id: 'HP_002',
        subsidyCycleStartTime: '2026-07-01',
        subsidyEffectiveTime: '2026-07-01 00:00:00',
        subsidyCycleEndTime: '2026-07-31',
        currentCycleTotalQuota: '2000.00',
        currentCycleUsedQuota: '1890.20',
      },
      {
        id: 'HP_003',
        subsidyCycleStartTime: '2026-06-01',
        subsidyEffectiveTime: '2026-06-01 00:00:00',
        subsidyCycleEndTime: '2026-06-30',
        currentCycleTotalQuota: '1500.00',
        currentCycleUsedQuota: '1500.00',
      },
    ],
  },
  {
    id: 'SUB_002',
    key: 'SUB_002',
    thirdPartyMerchantNo: 'YS822300192',
    merchantName: '洛阳市盛世家电城',
    channel: '易生',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-08-01 00:00',
    currentCycleTotalQuota: '5000.00',
    currentCycleRemainingQuota: '3850.00',
    activityTag: '中信银行绿色家电惠民补贴',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华中运营二部',
    battalionCommander: '李振华',
    companyCommander: '郭海军',
    salespersonName: '赵立强',
    salespersonPhone: '13500007788',
    salespersonAccount: 'zhaolq02',
    updateMethod: '文件导入',
    updateTime: '2026-08-20 16:30:00',
    historySubsidy: [
      {
        id: 'HP_004',
        subsidyCycleStartTime: '2026-01-01',
        subsidyEffectiveTime: '2026-01-10',
        subsidyCycleEndTime: '2026-06-30',
        currentCycleTotalQuota: '3000.00',
        currentCycleUsedQuota: '2800.00',
      },
    ],
  },
  {
    id: 'SUB_003',
    key: 'SUB_003',
    thirdPartyMerchantNo: 'YS8552001928',
    merchantName: '武汉市江汉区楚风日用百货商行',
    channel: '银盛',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-08-01 10:00',
    currentCycleTotalQuota: '800.00',
    currentCycleRemainingQuota: '520.00',
    activityTag: '汉口银行小微商户纾困补贴',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华中长江战队',
    battalionCommander: '李振华',
    companyCommander: '高德民',
    salespersonName: '吴敏',
    salespersonPhone: '13700003344',
    salespersonAccount: 'wumin04',
    updateMethod: 'API接口获取',
    updateTime: '2026-08-21 09:00:00',
    historySubsidy: [
      {
        id: 'HP_005',
        subsidyCycleStartTime: '2026-07-01',
        subsidyEffectiveTime: '2026-07-01 00:00:00',
        subsidyCycleEndTime: '2026-07-31',
        currentCycleTotalQuota: '800.00',
        currentCycleUsedQuota: '785.40',
      },
    ],
  },
  {
    id: 'SUB_004',
    key: 'SUB_004',
    thirdPartyMerchantNo: 'LKL877300192',
    merchantName: '成都市锦江区蜀韵川味火锅店',
    channel: '拉卡拉',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-08-01 12:00',
    currentCycleTotalQuota: '-',
    currentCycleRemainingQuota: '-',
    activityTag: '成都农商行天府美食消费券',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '西南大区运营部',
    battalionCommander: '李振华',
    companyCommander: '徐东升',
    salespersonName: '黄雅婷',
    salespersonPhone: '13600005566',
    salespersonAccount: 'huangyt06',
    updateMethod: 'API接口获取',
    updateTime: '2026-08-21 10:00:00',
    historySubsidy: [],
  },
  {
    id: 'SUB_005',
    key: 'SUB_005',
    thirdPartyMerchantNo: 'FY992100341',
    merchantName: '西安市大雁塔古韵茶庄',
    channel: '富友',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-08-31',
    subsidyEffectiveTime: '2026-08-01 00:00',
    currentCycleTotalQuota: '3500.00',
    currentCycleRemainingQuota: '1200.00',
    activityTag: '秦农银行古城美食惠民季',
    merchantStatus: 'cleared',
    subsidyStatus: 'inactive',
    team: '西北大区运营部',
    battalionCommander: '周建国',
    companyCommander: '王少平',
    salespersonName: '周倩',
    salespersonPhone: '13400008899',
    salespersonAccount: 'zhouqian08',
    updateMethod: '文件导入',
    updateTime: '2026-08-19 11:00:00',
    historySubsidy: [],
  },
  {
    id: 'SUB_006',
    key: 'SUB_006',
    thirdPartyMerchantNo: 'ZT771029481',
    merchantName: '广州市天河区悦享咖啡厅',
    channel: '中投',
    subsidyCycleStartTime: '2026-07-15',
    subsidyCycleEndTime: '2026-10-15',
    subsidyEffectiveTime: '2026-07-15 00:00',
    currentCycleTotalQuota: '12000.00',
    currentCycleRemainingQuota: '8600.00',
    activityTag: '品牌联名',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华南大区运营部',
    battalionCommander: '张建军',
    companyCommander: '刘伟',
    salespersonName: '陈丽',
    salespersonPhone: '13811223344',
    salespersonAccount: 'chenli09',
    updateMethod: '文件导入',
    updateTime: '2026-08-18 15:20:00',
    historySubsidy: [],
  },
  {
    id: 'SUB_007',
    key: 'SUB_007',
    thirdPartyMerchantNo: 'CIB662019482',
    merchantName: '福州市鼓楼区闽味海鲜大排档',
    channel: '兴业自收单',
    subsidyCycleStartTime: '2026-06-01',
    subsidyCycleEndTime: '2026-12-31',
    subsidyEffectiveTime: '2026-06-01 00:00',
    currentCycleTotalQuota: '25000.00',
    currentCycleRemainingQuota: '14200.00',
    activityTag: '浦发银行文旅商圈专项满减',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华东二区',
    battalionCommander: '赵营长',
    companyCommander: '孙连长',
    salespersonName: '李小红',
    salespersonPhone: '13800002222',
    salespersonAccount: '13800002222',
    updateMethod: '文件导入',
    updateTime: '2026-08-15 14:00:00',
    historySubsidy: [],
  },
  {
    id: 'SUB_008',
    key: 'SUB_008',
    thirdPartyMerchantNo: '800000909',
    merchantName: '金华市义乌小商品商行（国通-GY测试）',
    channel: '国通-GY',
    subsidyCycleStartTime: '2026-08-01',
    subsidyCycleEndTime: '2026-12-31',
    subsidyEffectiveTime: '2026-08-01 00:00',
    currentCycleTotalQuota: '15000.00',
    currentCycleRemainingQuota: '11800.00',
    activityTag: '国通-GY消费立减专项',
    merchantStatus: 'normal',
    subsidyStatus: 'active',
    team: '华东运营一部',
    battalionCommander: '李振华',
    companyCommander: '陈大勇',
    salespersonName: '陈志强',
    salespersonPhone: '13900000909',
    salespersonAccount: 'chenzq09',
    updateMethod: '文件导入',
    updateTime: '2026-11-06 10:30:00',
    historySubsidy: [],
  },
];

// 初始额度包变更记录
const INITIAL_QUOTA_RECORDS: QuotaChangeRecord[] = [
  {
    id: 'QCR_001',
    key: 'QCR_001',
    thirdPartyMerchantId: '848100294819001',
    bankActivityName: '中原银行2026餐饮惠民补息专项政策',
    subsidyPeriodStart: '2026-08-01',
    subsidyPeriodEnd: '2026-08-31',
    beforeTotalAmount: 1500,
    afterTotalAmount: 2000,
    changeReason: '商户月日均流水突破20万，根据阶梯考核政策自动上调补贴额度上限',
    changeTime: '2026-08-15 09:30:00',
    operator: 'admin',
  },
  {
    id: 'QCR_002',
    key: 'QCR_002',
    thirdPartyMerchantId: '822300192847102',
    bankActivityName: '中信银行绿色家电惠民补贴政策',
    subsidyPeriodStart: '2026-08-01',
    subsidyPeriodEnd: '2026-08-31',
    beforeTotalAmount: 3000,
    afterTotalAmount: 5000,
    changeReason: '家电消费节专项加码活动，经分行审核同意人工调增额度包',
    changeTime: '2026-08-16 10:15:00',
    operator: 'admin',
  },
  {
    id: 'QCR_003',
    key: 'QCR_003',
    thirdPartyMerchantId: '855200192837482',
    bankActivityName: '汉口银行小微百货商户纾困降费政策',
    subsidyPeriodStart: '2026-08-01',
    subsidyPeriodEnd: '2026-08-31',
    beforeTotalAmount: 500,
    afterTotalAmount: 800,
    changeReason: '存款达标奖励额度核发',
    changeTime: '2026-08-17 11:20:00',
    operator: 'admin',
  },
];

export const useBankActivityStore = create<BankActivityState>()(
  persist(
    (set, get) => ({
      merchants: INITIAL_MERCHANTS,
      histories: INITIAL_HISTORIES,
      policies: INITIAL_POLICIES,
      tags: INITIAL_TAGS,
      subsidies: INITIAL_SUBSIDIES,
      quotaRecords: INITIAL_QUOTA_RECORDS,

      // ─── 1. 商户方法 ───
      addMerchant: (merchantData) => {
        const now = formatNow();
        const newMerchant: ActivityMerchantItem = {
          key: `MER_${Date.now()}`,
          merchantName: merchantData.merchantName || '新注册商户',
          channel: merchantData.channel || '国通',
          thirdPartyMerchantNo: merchantData.thirdPartyMerchantNo || String(Date.now()),
          salesperson: merchantData.salesperson || '系统业务员',
          salespersonAccount: merchantData.salespersonAccount || 'sales_auto',
          salespersonStatus: 'active',
          team: merchantData.team || '默认团队',
          activityTag: merchantData.activityTag || '新客立减',
          submitTime: now,
          registrationStatus: merchantData.registrationStatus || '未报名',
          registrationRemark: merchantData.registrationRemark || '新商户建档',
          joinTime: now,
          merchantRegion: merchantData.merchantRegion || ['河南省', '郑州市', '金水区'],
          branch: merchantData.branch || '中原银行郑州分行',
          subBranch: merchantData.subBranch || '综合支行',
          merchantStatus: 'normal',
          settlementPersonName: merchantData.settlementPersonName || '—',
          settlementPersonCardNo: merchantData.settlementPersonCardNo || '—',
          isEmployed: true,
          operator: 'admin',
          updateTime: now,
          ...merchantData,
        };

        set((state) => ({
          merchants: [newMerchant, ...state.merchants],
        }));
      },

      updateMerchant: (key, data, operator = 'admin') => {
        const now = formatNow();
        set((state) => ({
          merchants: state.merchants.map((m) =>
            m.key === key ? { ...m, ...data, updateTime: now, operator } : m
          ),
        }));
      },

      applyMerchantRegistration: (key, data, operator = 'admin') => {
        const now = formatNow();
        const currentMerchants = get().merchants;
        const target = currentMerchants.find((m) => m.key === key);
        if (!target) return;

        const isReapply = target.registrationStatus === '报名失败' || target.registrationStatus === '推送失败';
        const operationText = isReapply ? '重新提报' : '商户报名';

        const historyItem: ActivityMerchantChangeHistory = {
          id: `HIST_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          merchantKey: key,
          activityTag: data?.activityTag || target.activityTag || '新客立减',
          changeTime: now,
          operation: operationText,
          operator,
          remark: '商户报名提交成功，状态更新为报名中',
        };

        set((state) => ({
          merchants: state.merchants.map((m) =>
            m.key === key
              ? {
                  ...m,
                  ...(data || {}),
                  registrationStatus: '报名中',
                  registrationRemark: '报名已提交，等待银行支行核验',
                  submitTime: now,
                  updateTime: now,
                  operator,
                }
              : m
          ),
          histories: [historyItem, ...state.histories],
        }));
      },

      cancelMerchantRegistration: (key, operator = 'admin') => {
        const now = formatNow();
        const currentMerchants = get().merchants;
        const target = currentMerchants.find((m) => m.key === key);
        if (!target) return;

        const historyItem: ActivityMerchantChangeHistory = {
          id: `HIST_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          merchantKey: key,
          activityTag: target.activityTag || '新客立减',
          changeTime: now,
          operation: '取消报名',
          operator,
          remark: '用户主动取消商户报名',
        };

        set((state) => ({
          merchants: state.merchants.map((m) =>
            m.key === key
              ? {
                  ...m,
                  registrationStatus: '未报名',
                  registrationRemark: '已取消报名',
                  updateTime: now,
                  operator,
                }
              : m
          ),
          histories: [historyItem, ...state.histories],
        }));
      },

      batchUpdateMerchantStatus: (keys, status, remark = '', operator = 'admin') => {
        const now = formatNow();
        const keySet = new Set(keys);
        const newHistories: ActivityMerchantChangeHistory[] = [];

        const nextMerchants = get().merchants.map((m) => {
          if (keySet.has(m.key)) {
            newHistories.push({
              id: `HIST_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              merchantKey: m.key,
              activityTag: m.activityTag || '新客立减',
              changeTime: now,
              operation: status === '报名成功' ? '审核通过' : status === '报名失败' ? '审核拒绝' : '状态变更',
              operator,
              remark,
            });
            return {
              ...m,
              registrationStatus: status,
              registrationRemark: remark || (status === '报名成功' ? '审核通过' : '审核拒绝'),
              updateTime: now,
              operator,
            };
          }
          return m;
        });

        set((state) => ({
          merchants: nextMerchants,
          histories: [...newHistories, ...state.histories],
        }));
      },

      importMerchantStatuses: (items, operator = 'admin') => {
        const now = formatNow();
        const currentMerchants = get().merchants;
        let updatedCount = 0;
        let mismatchedCount = 0;
        const previewList: ActivityMerchantPreviewItem[] = [];

        const updatedMerchants = [...currentMerchants];

        items.forEach((item, index) => {
          // 旧功能：以「三方商户号」为唯一标识匹配商户（所属通道仅作展示参考，不参与匹配）
          const thirdPartyNo = item.thirdPartyMerchantNo?.trim();
          const matchedIndex = thirdPartyNo
            ? updatedMerchants.findIndex((m) => m.thirdPartyMerchantNo.trim() === thirdPartyNo)
            : -1;

          if (matchedIndex >= 0) {
            const target = updatedMerchants[matchedIndex];
            updatedMerchants[matchedIndex] = {
              ...target,
              registrationStatus: item.registrationStatus || target.registrationStatus,
              registrationRemark: item.registrationRemark || target.registrationRemark,
              updateTime: now,
              operator,
            };
            updatedCount++;
            previewList.push({
              key: `prev_${index}`,
              merchantName: target.merchantName,
              channel: target.channel,
              thirdPartyMerchantNo: target.thirdPartyMerchantNo,
              registrationStatus: item.registrationStatus,
              registrationRemark: item.registrationRemark || '导入匹配成功',
              isMismatch: false,
            });
          } else {
            mismatchedCount++;
            previewList.push({
              key: `prev_${index}`,
              merchantName: '—',
              channel: item.channel || '未知通道',
              thirdPartyMerchantNo: item.thirdPartyMerchantNo,
              registrationStatus: item.registrationStatus,
              registrationRemark: item.registrationRemark || '—',
              isMismatch: true,
              mismatchReason: '系统中未查找到匹配的第三方商户号',
            });
          }
        });

        set({ merchants: updatedMerchants });
        return { updatedCount, mismatchedCount, previewList };
      },

      // 批量变更活动标签：按 三方商户号(+所属通道) 匹配，仅生成匹配预检结果
      // 注意：新功能要求「批量审核通过后生效」，因此此处不修改活动数据，由批量审核记录审核通过后落地
      importActivityTags: (items, operator = 'admin') => {
        const currentMerchants = get().merchants;
        let updatedCount = 0;
        let mismatchedCount = 0;
        const previewList: ActivityTagChangePreviewItem[] = [];

        const updatedMerchants = [...currentMerchants];

        items.forEach((item, index) => {
          const no = item.thirdPartyMerchantNo?.trim();
          if (!no) {
            mismatchedCount++;
            previewList.push({
              key: `tagprev_${index}`,
              merchantName: item.merchantName || '—',
              channel: item.channel || '未知通道',
              thirdPartyMerchantNo: no || '—',
              oldTag: '—',
              newTag: item.activityTag || '—',
              activityName: item.activityName || '—',
              activityNo: item.activityNo || '—',
              isMismatch: true,
              mismatchReason: '三方商户号缺失',
            });
            return;
          }

          const matchedIndex = updatedMerchants.findIndex(
            (m) =>
              m.thirdPartyMerchantNo.trim() === no &&
              (!item.channel || m.channel === item.channel)
          );

          if (matchedIndex >= 0) {
            const target = updatedMerchants[matchedIndex];
            const oldTag = target.activityTag;
            updatedCount++;
            previewList.push({
              key: `tagprev_${index}`,
              merchantName: target.merchantName,
              channel: target.channel,
              thirdPartyMerchantNo: target.thirdPartyMerchantNo,
              oldTag,
              newTag: item.activityTag || target.activityTag,
              activityName: item.activityName || target.activityName || '—',
              activityNo: item.activityNo || target.activityNo || '—',
              isMismatch: false,
            });
          } else {
            mismatchedCount++;
            previewList.push({
              key: `tagprev_${index}`,
              merchantName: item.merchantName || '—',
              channel: item.channel || '未知通道',
              thirdPartyMerchantNo: no,
              oldTag: '—',
              newTag: item.activityTag || '—',
              activityName: item.activityName || '—',
              activityNo: item.activityNo || '—',
              isMismatch: true,
              mismatchReason: '系统中未查找到匹配的第三方商户号及所属通道',
            });
          }
        });

        return { updatedCount, mismatchedCount, previewList };
      },

      // 批量变更活动：对选定商户统一更新报名活动名称/编号
      batchChangeActivity: (keys, activityName, activityNo, operator = 'admin') => {
        const now = formatNow();
        const keySet = new Set(keys);
        let updatedCount = 0;
        const updatedMerchants = get().merchants.map((m) => {
          if (!keySet.has(m.key)) return m;
          updatedCount++;
          return {
            ...m,
            activityName: activityName || m.activityName,
            activityNo: activityNo || m.activityNo || '',
            updateTime: now,
            operator,
          };
        });
        set({ merchants: updatedMerchants });
        return updatedCount;
      },

      // 批量终止活动：仅对「报名成功」的商户终止活动参与，状态置为「活动已终止」
      batchTerminateActivity: (keys, operator = 'admin') => {
        const now = formatNow();
        const keySet = new Set(keys);
        let updatedCount = 0;
        const newHistories: ActivityMerchantChangeHistory[] = [];
        const nextMerchants = get().merchants.map((m) => {
          if (keySet.has(m.key) && m.registrationStatus === '报名成功') {
            updatedCount++;
            newHistories.push({
              id: `HIST_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              merchantKey: m.key,
              activityTag: m.activityTag || '新客立减',
              changeTime: now,
              operation: '活动终止',
              operator,
              remark: '批量终止活动',
            });
            return {
              ...m,
              registrationStatus: '活动已终止',
              registrationRemark: '活动已终止',
              updateTime: now,
              operator,
            };
          }
          return m;
        });
        set((state) => ({
          merchants: nextMerchants,
          histories: [...newHistories, ...state.histories],
        }));
        return updatedCount;
      },

      // 单商户终止活动：报名状态更新为「活动已终止」，并写入一条变更明细
      terminateMerchantActivity: (key, operator = 'admin') => {
        const target = get().merchants.find((m) => m.key === key);
        if (!target || target.registrationStatus === '活动已终止') return false;
        const now = formatNow();
        const history: ActivityMerchantChangeHistory = {
          id: `HIST_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          merchantKey: target.key,
          activityTag: target.activityTag || '新客立减',
          changeTime: now,
          operation: '活动终止',
          operator,
          remark: '终止活动',
        };
        set((state) => ({
          merchants: state.merchants.map((m) =>
            m.key === key
              ? { ...m, registrationStatus: '活动已终止', registrationRemark: '活动已终止', updateTime: now, operator }
              : m,
          ),
          histories: [history, ...state.histories],
        }));
        return true;
      },

      // 批量插入报名活动变更明细（供批量审核表「批量变更活动」审核通过后调用）
      appendActivityChangeHistories: (items) => {
        if (items.length === 0) return;
        const now = formatNow();
        const newHistories: ActivityMerchantChangeHistory[] = items.map((it, idx) => ({
          id: `HIST_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          merchantKey: it.merchantKey,
          activityTag: it.activityTag,
          changeTime: now,
          operation: it.operation,
          operator: it.operator,
          remark: it.remark,
        }));
        set((state) => ({ histories: [...newHistories, ...state.histories] }));
      },

      // ─── 2. 银行政策方法 ───
      addPolicy: (policyData, operator = 'admin') => {
        const now = formatNow();
        const newPolicy: BankPolicyItem = {
          id: `POL_${Date.now()}`,
          key: `POL_${Date.now()}`,
          activityName: policyData.activityName || '新建银行政策',
          institution: policyData.institution || '合作银行',
          targetAudience: policyData.targetAudience || '全部商户',
          subsidyMode: policyData.subsidyMode || '立减',
          scope: policyData.scope || '全国',
          validityPeriod: policyData.validityPeriod || '2026-01-01 至 2026-12-31',
          type: '常规政策',
          status: 'registering',
          region: policyData.region || '全国',
          channel: policyData.channel || '国通',
          bank: policyData.bank || '合作银行',
          updateTime: now,
          operator,
          ...policyData,
        };

        set((state) => ({
          policies: [newPolicy, ...state.policies],
        }));
      },

      updatePolicy: (id, data, operator = 'admin') => {
        const now = formatNow();
        set((state) => ({
          policies: state.policies.map((p) =>
            p.id === id ? { ...p, ...data, updateTime: now, operator } : p
          ),
        }));
      },

      deletePolicy: (id) => {
        set((state) => ({
          policies: state.policies.filter((p) => p.id !== id),
        }));
      },

      // ─── 3. 活动标签方法 ───
      addTag: (tagData, operator = 'admin') => {
        const now = formatNow();
        const newTag: ActivityTagItem = {
          id: `TAG_${Date.now()}`,
          key: `TAG_${Date.now()}`,
          tagName: tagData.tagName || '新活动标签',
          tagCode: tagData.tagCode || `TAG_${Date.now().toString(36).toUpperCase()}`,
          supportedChannel: tagData.supportedChannel || '国通',
          isZhongyuanBank: Boolean(tagData.isZhongyuanBank),
          is18ActivityTag: Boolean(tagData.is18ActivityTag),
          isPushNotification: tagData.isPushNotification ?? false,
          status: 'active',
          creator: operator,
          createdAt: now,
          updateTime: now,
          updatedAt: now,
          region: tagData.region || ['全国'],
          customFields: tagData.customFields || [],
          branchNotices: tagData.branchNotices || [],
          ...tagData,
        };

        set((state) => ({
          tags: [newTag, ...state.tags],
        }));
      },

      updateTag: (id, data, operator = 'admin') => {
        const now = formatNow();
        set((state) => ({
          tags: state.tags.map((t) =>
            t.id === id ? { ...t, ...data, creator: operator, updateTime: now, updatedAt: now } : t
          ),
        }));
      },

      toggleTagStatus: (id) => {
        const now = formatNow();
        set((state) => ({
          tags: state.tags.map((t) =>
            t.id === id
              ? { ...t, status: t.status === 'active' ? 'inactive' : 'active', updateTime: now, updatedAt: now }
              : t
          ),
        }));
      },

      deleteTag: (id) => {
        set((state) => ({
          tags: state.tags.filter((t) => t.id !== id),
        }));
      },

      // ─── 4. 商户补贴方法 ───
      updateSubsidyQuota: (key, newTotalQuota, reason = '人工调整额度', operator = 'admin') => {
        const now = formatNow();
        const currentSubsidies = get().subsidies;
        const target = currentSubsidies.find((s) => s.key === key);
        if (!target) return;

        const beforeTotal = Number(target.currentCycleTotalQuota || 0);
        const afterTotal = Number(newTotalQuota || 0);
        const usedQuota = beforeTotal - Number(target.currentCycleRemainingQuota || 0);
        const afterRemaining = Math.max(0, afterTotal - usedQuota);

        const newRecord: QuotaChangeRecord = {
          id: `QCR_${Date.now()}`,
          key: `QCR_${Date.now()}`,
          thirdPartyMerchantId: target.thirdPartyMerchantNo,
          bankActivityName: target.activityTag || '商户补贴专项',
          subsidyPeriodStart: target.subsidyCycleStartTime,
          subsidyPeriodEnd: target.subsidyCycleEndTime,
          beforeTotalAmount: beforeTotal,
          afterTotalAmount: afterTotal,
          changeReason: reason,
          changeTime: now,
          operator,
        };

        set((state) => ({
          subsidies: state.subsidies.map((s) =>
            s.key === key
              ? {
                  ...s,
                  currentCycleTotalQuota: afterTotal.toFixed(2),
                  currentCycleRemainingQuota: afterRemaining.toFixed(2),
                }
              : s
          ),
          quotaRecords: [newRecord, ...state.quotaRecords],
        }));
      },

      importSubsidyQuotas: (rows, operator = 'admin') => {
        const now = formatNow();
        const currentSubsidies = get().subsidies;
        let updatedCount = 0;
        let mismatchedCount = 0;
        const previewList: SubsidyPreviewItem[] = [];

        const updatedSubsidies = [...currentSubsidies];

        rows.forEach((row, index) => {
          const matchedIndex = updatedSubsidies.findIndex(
            (s) =>
              s.thirdPartyMerchantNo.trim() === row.thirdPartyMerchantNo?.trim() ||
              (row.channel && s.channel === row.channel && s.thirdPartyMerchantNo.trim() === row.thirdPartyMerchantNo?.trim())
          );

          if (matchedIndex >= 0) {
            const target = updatedSubsidies[matchedIndex];
            const beforeTotal = Number(target.currentCycleTotalQuota || 0);
            const afterTotal = Number(row.newTotalQuota || 0);
            const usedQuota = beforeTotal - Number(target.currentCycleRemainingQuota || 0);
            const afterRemaining = Math.max(0, afterTotal - usedQuota);

            updatedSubsidies[matchedIndex] = {
              ...target,
              currentCycleTotalQuota: afterTotal.toFixed(2),
              currentCycleRemainingQuota: afterRemaining.toFixed(2),
            };

            const newRecord: QuotaChangeRecord = {
              id: `QCR_${Date.now()}_${index}`,
              key: `QCR_${Date.now()}_${index}`,
              thirdPartyMerchantId: target.thirdPartyMerchantNo,
              bankActivityName: target.activityTag || '商户补贴专项',
              subsidyPeriodStart: target.subsidyCycleStartTime,
              subsidyPeriodEnd: target.subsidyCycleEndTime,
              beforeTotalAmount: beforeTotal,
              afterTotalAmount: afterTotal,
              changeReason: row.reason || 'Excel 批量导入更新总额度',
              changeTime: now,
              operator,
            };
            get().addQuotaRecord(newRecord);

            updatedCount++;
            previewList.push({
              key: `prev_sub_${index}`,
              thirdPartyMerchantNo: target.thirdPartyMerchantNo,
              merchantName: target.merchantName,
              channel: target.channel || '—',
              subsidyCycleStartTime: target.subsidyCycleStartTime,
              merchantParticipationTime: target.merchantParticipationTime,
              subsidyCycleEndTime: target.subsidyCycleEndTime,
              currentCycleTotalQuota: afterTotal.toFixed(2),
              isMismatch: false,
            });
          } else {
            mismatchedCount++;
            previewList.push({
              key: `prev_sub_${index}`,
              thirdPartyMerchantNo: row.thirdPartyMerchantNo,
              merchantName: '—',
              channel: row.channel || '—',
              subsidyCycleStartTime: '—',
              merchantParticipationTime: '—',
              subsidyCycleEndTime: '—',
              currentCycleTotalQuota: row.newTotalQuota,
              isMismatch: true,
              mismatchReason: '系统中未匹配到该三方商户号',
            });
          }
        });

        set({ subsidies: updatedSubsidies });
        return { updatedCount, mismatchedCount, previewList };
      },

      batchImportSubsidyFiles: (files, operator = 'admin') => {
        const now = formatNow();
        let totalSuccess = 0;
        let totalFail = 0;
        const currentSubsidies = [...get().subsidies];

        files.forEach((fileConfig) => {
          if (!fileConfig.fileName || !fileConfig.channel) return;
          if (fileConfig.customItems && fileConfig.customItems.length > 0) {
            fileConfig.customItems.forEach((item) => {
              if (item.thirdPartyMerchantNo) {
                const idx = currentSubsidies.findIndex((s) => s.thirdPartyMerchantNo === item.thirdPartyMerchantNo);
                if (idx >= 0) {
                  currentSubsidies[idx] = {
                    ...currentSubsidies[idx],
                    ...item,
                    channel: fileConfig.channel,
                    updateMethod: '文件导入',
                    updateTime: now,
                  };
                  totalSuccess++;
                } else {
                  currentSubsidies.push({
                    id: `SUB_IMP_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    key: `SUB_IMP_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    thirdPartyMerchantNo: item.thirdPartyMerchantNo,
                    merchantName: item.merchantName || '导入商户',
                    channel: fileConfig.channel,
                    subsidyCycleStartTime: item.subsidyCycleStartTime || '2026-08-01',
                    subsidyCycleEndTime: item.subsidyCycleEndTime || '2026-08-31',
                    subsidyEffectiveTime: item.subsidyEffectiveTime || '2026-08-01 00:00',
                    currentCycleTotalQuota: item.currentCycleTotalQuota || '5000.00',
                    currentCycleRemainingQuota: item.currentCycleRemainingQuota || '3500.00',
                    activityTag: item.activityTag || '品牌联名',
                    merchantStatus: item.merchantStatus || 'normal',
                    subsidyStatus: item.subsidyStatus || 'active',
                    team: item.team || '华东二区',
                    battalionCommander: item.battalionCommander || '赵营长',
                    companyCommander: item.companyCommander || '孙连长',
                    salespersonName: item.salespersonName || '李小红',
                    salespersonPhone: item.salespersonPhone || '13800002222',
                    salespersonAccount: item.salespersonAccount || '13800002222',
                    updateMethod: '文件导入',
                    updateTime: now,
                    historySubsidy: item.historySubsidy || [],
                  });
                  totalSuccess++;
                }
              } else {
                totalFail++;
              }
            });
          } else {
            const simulatedSuccess = Math.floor(Math.random() * 30) + 45;
            const simulatedFail = Math.floor(Math.random() * 3) + 1;
            totalSuccess += simulatedSuccess;
            totalFail += simulatedFail;

            for (let i = 0; i < Math.min(simulatedSuccess, 2); i++) {
              const randNo = `${fileConfig.channel.toUpperCase().slice(0, 2)}${Math.floor(10000000 + Math.random() * 90000000)}`;
              currentSubsidies.unshift({
                id: `SUB_IMP_${Date.now()}_${i}`,
                key: `SUB_IMP_${Date.now()}_${i}`,
                thirdPartyMerchantNo: randNo,
                merchantName: `${fileConfig.channel}直联合作优质商户${i + 1}店`,
                channel: fileConfig.channel,
                subsidyCycleStartTime: '2026-08-01',
                subsidyCycleEndTime: '2026-08-31',
                subsidyEffectiveTime: '2026-08-01 00:00',
                currentCycleTotalQuota: `${(Math.floor(Math.random() * 50) + 10) * 1000}.00`,
                currentCycleRemainingQuota: `${(Math.floor(Math.random() * 20) + 5) * 1000}.00`,
                activityTag: '品牌联名',
                merchantStatus: 'normal',
                subsidyStatus: 'active',
                team: '华东二区',
                battalionCommander: '赵营长',
                companyCommander: '孙连长',
                salespersonName: '李小红',
                salespersonPhone: '13800002222',
                salespersonAccount: '13800002222',
                updateMethod: '文件导入',
                updateTime: now,
                historySubsidy: [],
              });
            }
          }
        });

        set({ subsidies: currentSubsidies });
        return {
          successCount: totalSuccess,
          failCount: totalFail,
          totalCount: totalSuccess + totalFail,
          message: `导入完成：成功 ${totalSuccess} 条，失败 ${totalFail} 条`,
        };
      },

      // ─── 5. 额度包流水记录 ───
      addQuotaRecord: (record) => {
        const now = formatNow();
        const newRecord: QuotaChangeRecord = {
          id: `QCR_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          key: `QCR_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          changeTime: now,
          ...record,
        };

        set((state) => ({
          quotaRecords: [newRecord, ...state.quotaRecords],
        }));
      },
    }),
    {
      name: 'dxcl_bank_activity_storage_v10',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<BankActivityState>) || {};
        const mergeByKey = <T extends { key: string }>(saved: T[] | undefined, seed: T[]): T[] => {
          if (!saved || saved.length === 0) return seed;
          const existingKeys = new Set(saved.map((item) => item.key));
          const missing = seed.filter((item) => !existingKeys.has(item.key));
          return missing.length > 0 ? [...saved, ...missing] : saved;
        };
        return {
          ...currentState,
          ...persisted,
          merchants: mergeByKey(persisted.merchants, currentState.merchants),
          policies: mergeByKey(persisted.policies, currentState.policies),
          tags: mergeByKey(persisted.tags, currentState.tags),
          subsidies: mergeByKey(persisted.subsidies, currentState.subsidies),
        };
      },
    }
  )
);
