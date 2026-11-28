import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MOCK_MONITOR_OVERVIEW } from '../data/gtgyMonitorData';
import { GtgyTopMerchantItem } from '../types/gtgyMonitor';
import {
  GuyueChangeLogItem,
  GuyueEligibilityCheck,
  GuyueMerchantItem,
  GuyueSubmissionSource,
} from '../types/guyueMerchant';
import { useGtgyMonitorStore } from './useGtgyMonitorStore';

/** 计算本通道大盘近 7 天贷记卡占比（优先按监控门店已报名成功交易汇总，空集回退大盘基线） */
export function calcOverallCreditRatio(monitorMerchants: GtgyTopMerchantItem[]): number {
  const enrolled = monitorMerchants.filter((m) => m.businessStatus === '报名成功');
  const source = enrolled.length > 0 ? enrolled : monitorMerchants;
  const totalAmount = source.reduce((sum, m) => sum + (m.totalAmount || 0), 0);
  const creditAmount = source.reduce((sum, m) => sum + (m.creditAmount || 0), 0);
  if (totalAmount > 0) {
    return Number(((creditAmount / totalAmount) * 100).toFixed(2));
  }
  return MOCK_MONITOR_OVERVIEW.creditRatio;
}

/** 计算资格核验结果（准入阈值支持动态传入，默认 35%） */
export function computeEligibility(
  check: {
    alipayCertified: boolean;
    recent30DaysHasTransaction: boolean;
    creditCardRatio: number;
    alipayAccount?: string;
    alipayCertifyTime?: string;
    recent30DaysTxnCount?: number;
    recent30DaysTxnAmount?: number;
    recent30DaysCreditCardAmount?: number;
  },
  entryRate: number = 35
): GuyueEligibilityCheck {
  const failReasons: string[] = [];
  if (!check.alipayCertified) {
    failReasons.push('未完成支付宝实名认证');
  }
  if (!check.recent30DaysHasTransaction) {
    failReasons.push('报名前30个自然日内无实际交易');
  }
  if (check.creditCardRatio >= entryRate) {
    failReasons.push(
      `报名前30个自然日贷记卡交易额占比 ${check.creditCardRatio.toFixed(1)}%（要求 < ${entryRate}%）`
    );
  }

  return {
    ...check,
    isEligible: failReasons.length === 0,
    failReasons,
  };
}

/** 按当前动态准入线重新评估既有资格指标 */
export function evaluateMerchantEligibility(
  eligibility: GuyueEligibilityCheck,
  entryRate: number = 35
): GuyueEligibilityCheck {
  return computeEligibility(eligibility, entryRate);
}

/** 初始种子数据 */
const SEED_GUYUE_MERCHANTS: GuyueMerchantItem[] = [
  {
    id: 'gym-001',
    merchantName: '郑州多鑫盛宴餐饮管理有限公司',
    businessName: '多鑫海鲜融合料理·郑东新区店',
    aggregateMerchantNo: 'DX8820240901001',
    thirdPartyMerchantNo: 'TP892348102938',
    alipaySubMerchantNo: '2088710293847561',
    merchantType: '企业',
    networkEntryTime: '2026-03-15 10:20:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '河南省-郑州市-金水区',
    salespersonName: '张伟',
    salespersonAccount: 'zhangwei001',
    branchCompany: '郑州第一分公司',
    operationCenter: '多鑫创联华中运营中心',
    groupName: '多鑫创联华中集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，已完成支付宝认证且动销健康',
    statusUpdateTime: '2026-03-15 10:20:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'dx_shengyan@alipay.com',
      alipayCertifyTime: '2026-03-16 11:30:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 684,
      recent30DaysTxnAmount: 184500,
      recent30DaysCreditCardAmount: 38200,
      creditCardRatio: 20.7, // 20.7% < 35% -> 符合
    }),
    changeLogs: [
      {
        id: 'cl-001-1',
        merchantId: 'gym-001',
        changeTime: '2026-03-15 10:20:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网同步导入活动商户池，初始状态置为未报名',
      },
    ],
  },
  {
    id: 'gym-002',
    merchantName: '郑州市金水区豫香阁老味烩面馆',
    businessName: '豫香阁老味烩面（金水路总店）',
    aggregateMerchantNo: 'DX8820240901002',
    thirdPartyMerchantNo: 'TP892348102939',
    alipaySubMerchantNo: '2088710293847562',
    merchantType: '个体户',
    networkEntryTime: '2026-04-10 14:35:12',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '河南省-郑州市-金水区',
    salespersonName: '李敏',
    salespersonAccount: 'limin002',
    branchCompany: '郑州第二分公司',
    operationCenter: '多鑫创联华中运营中心',
    groupName: '多鑫创联华中集团',
    registrationStatus: '报名中',
    registrationTime: '2026-11-12 09:30:15',
    submitter: '李敏',
    submissionSource: '哆鑫宝APP',
    registrationRemark: 'APP端提交报名，银行与通道初审处理中',
    statusUpdateTime: '2026-11-12 09:30:15',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'yuxiangge@163.com',
      alipayCertifyTime: '2026-04-11 10:00:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 1250,
      recent30DaysTxnAmount: 92400,
      recent30DaysCreditCardAmount: 18200,
      creditCardRatio: 19.7, // 符合
    }),
    changeLogs: [
      {
        id: 'cl-002-1',
        merchantId: 'gym-002',
        changeTime: '2026-04-10 14:35:12',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网初始登记',
      },
      {
        id: 'cl-002-2',
        merchantId: 'gym-002',
        changeTime: '2026-11-12 09:30:15',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '李敏',
        source: '哆鑫宝APP',
        remark: '业务员通过哆鑫宝APP代商户发起谷雨计划报名申请',
      },
    ],
  },
  {
    id: 'gym-003',
    merchantName: '洛阳市西工区牡丹文创生活馆',
    businessName: '洛阳牡丹文创生活馆',
    aggregateMerchantNo: 'DX8820240901003',
    thirdPartyMerchantNo: 'TP892348102940',
    alipaySubMerchantNo: '2088710293847563',
    merchantType: '个体户',
    networkEntryTime: '2026-05-18 16:12:44',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '河南省-洛阳市-西工区',
    salespersonName: '王强',
    salespersonAccount: 'wangqiang003',
    branchCompany: '洛阳分公司',
    operationCenter: '多鑫创联华中运营中心',
    groupName: '多鑫创联华中集团',
    registrationStatus: '报名成功',
    registrationTime: '2026-11-05 11:20:00',
    submitter: '系统管理员',
    submissionSource: '管理平台',
    registrationRemark: '银行复审通过，按国通-GY标准费率 0.6% 不封顶正式生效',
    statusUpdateTime: '2026-11-07 14:00:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'muyan_cultural@alipay.com',
      alipayCertifyTime: '2026-05-19 14:20:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 890,
      recent30DaysTxnAmount: 112000,
      recent30DaysCreditCardAmount: 26800,
      creditCardRatio: 23.9,
    }),
    changeLogs: [
      {
        id: 'cl-003-1',
        merchantId: 'gym-003',
        changeTime: '2026-05-18 16:12:44',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
      {
        id: 'cl-003-2',
        merchantId: 'gym-003',
        changeTime: '2026-11-05 11:20:00',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '系统管理员',
        source: '管理平台',
        remark: '后台批量推荐提报谷雨计划',
      },
      {
        id: 'cl-003-3',
        merchantId: 'gym-003',
        changeTime: '2026-11-07 14:00:00',
        changeType: '审核通过',
        beforeStatus: '报名中',
        afterStatus: '报名成功',
        operator: '银行系统回调',
        source: '管理平台',
        remark: '银行综合审批通过，谷雨计划（国通-GY）正式生效，执行标准费率 0.6% 不封顶',
      },
    ],
  },
  {
    id: 'gym-004',
    merchantName: '广州市天河区潮味鲜海鲜大排档',
    businessName: '潮味鲜砂锅粥·海鲜烤生蚝',
    aggregateMerchantNo: 'DX8820240901004',
    thirdPartyMerchantNo: 'TP892348102941',
    alipaySubMerchantNo: '2088710293847564',
    merchantType: '个体户',
    networkEntryTime: '2026-06-01 09:00:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '广东省-广州市-天河区',
    salespersonName: '陈建国',
    salespersonAccount: 'chenjg004',
    branchCompany: '广州第一分公司',
    operationCenter: '多鑫创联华南运营中心',
    groupName: '多鑫创联华南集团',
    registrationStatus: '报名失败',
    registrationTime: '2026-11-08 15:40:22',
    submitter: '陈建国',
    submissionSource: '多鑫创联APP',
    registrationRemark: '银行风控初审驳回：报名前30个自然日贷记卡交易占比超标 (39.8% >= 35%)',
    statusUpdateTime: '2026-11-10 10:15:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'chaoweixian@qq.com',
      alipayCertifyTime: '2026-06-02 09:30:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 520,
      recent30DaysTxnAmount: 76000,
      recent30DaysCreditCardAmount: 30248,
      creditCardRatio: 39.8, // 不满足条件 3：贷记卡占比 >= 35%
    }),
    changeLogs: [
      {
        id: 'cl-004-1',
        merchantId: 'gym-004',
        changeTime: '2026-06-01 09:00:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
      {
        id: 'cl-004-2',
        merchantId: 'gym-004',
        changeTime: '2026-11-08 15:40:22',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '陈建国',
        source: '多鑫创联APP',
        remark: '业务员提报',
      },
      {
        id: 'cl-004-3',
        merchantId: 'gym-004',
        changeTime: '2026-11-10 10:15:00',
        changeType: '审核驳回',
        beforeStatus: '报名中',
        afterStatus: '报名失败',
        operator: '银行审核员',
        source: '系统自动',
        remark: '系统风控拒绝：报名前30个自然日贷记卡交易占比39.8%，高于谷雨计划35%准入标准',
      },
    ],
  },
  {
    id: 'gym-005',
    merchantName: '深圳市福田区数码先锋数码专营店',
    businessName: '数码先锋手机配件连锁（华强北店）',
    aggregateMerchantNo: 'DX8820240901005',
    thirdPartyMerchantNo: 'TP892348102942',
    alipaySubMerchantNo: '2088710293847565',
    merchantType: '企业',
    networkEntryTime: '2026-06-20 11:15:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '广东省-深圳市-福田区',
    salespersonName: '赵志明',
    salespersonAccount: 'zhaozm005',
    branchCompany: '深圳第一分公司',
    operationCenter: '多鑫创联华南运营中心',
    groupName: '多鑫创联华南集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，已满足支付宝认证、动销及贷记卡占比三项资格指标',
    statusUpdateTime: '2026-06-20 11:15:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'shuma_pioneer@alipay.com',
      alipayCertifyTime: '2026-06-21 16:40:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 1420,
      recent30DaysTxnAmount: 245000,
      recent30DaysCreditCardAmount: 51450,
      creditCardRatio: 21.0, // 满足
    }),
    changeLogs: [
      {
        id: 'cl-005-1',
        merchantId: 'gym-005',
        changeTime: '2026-06-20 11:15:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
    ],
  },
  {
    id: 'gym-006',
    merchantName: '北京朝阳区书香门第咖啡书吧',
    businessName: '书香门第·24小时阅读咖啡馆',
    aggregateMerchantNo: 'DX8820240901006',
    thirdPartyMerchantNo: 'TP892348102943',
    alipaySubMerchantNo: '2088710293847566',
    merchantType: '企业',
    networkEntryTime: '2026-07-01 10:00:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '北京市-市辖区-朝阳区',
    salespersonName: '孙燕',
    salespersonAccount: 'sunyan006',
    branchCompany: '北京分公司',
    operationCenter: '多鑫创联北方运营中心',
    groupName: '多鑫创联北方集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，尚未完成支付宝实名认证，需先补充认证后方可报名',
    statusUpdateTime: '2026-07-01 10:00:00',
    eligibility: computeEligibility({
      alipayCertified: false, // 不满足条件 1：未认证
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 780,
      recent30DaysTxnAmount: 58000,
      recent30DaysCreditCardAmount: 9280,
      creditCardRatio: 16.0,
    }),
    changeLogs: [
      {
        id: 'cl-006-1',
        merchantId: 'gym-006',
        changeTime: '2026-07-01 10:00:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
    ],
  },
  {
    id: 'gym-007',
    merchantName: '上海市浦东新区张江生鲜便利店',
    businessName: '鲜邻优选张江店',
    aggregateMerchantNo: 'DX8820240901007',
    thirdPartyMerchantNo: 'TP892348102944',
    alipaySubMerchantNo: '2088710293847567',
    merchantType: '个体户',
    networkEntryTime: '2026-07-15 15:30:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '上海市-市辖区-浦东新区',
    salespersonName: '杨波',
    salespersonAccount: 'yangbo007',
    branchCompany: '上海第一分公司',
    operationCenter: '多鑫创联华东运营中心',
    groupName: '多鑫创联华东集团',
    registrationStatus: '报名中',
    registrationTime: '2026-11-14 16:45:10',
    submitter: '杨波',
    submissionSource: '多鑫创联小程序',
    registrationRemark: '小程序端商户自助提交，等待银联与支付宝专区对齐',
    statusUpdateTime: '2026-11-14 16:45:10',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'xianlin_zj@alipay.com',
      alipayCertifyTime: '2026-07-16 11:20:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 2150,
      recent30DaysTxnAmount: 135000,
      recent30DaysCreditCardAmount: 22950,
      creditCardRatio: 17.0,
    }),
    changeLogs: [
      {
        id: 'cl-007-1',
        merchantId: 'gym-007',
        changeTime: '2026-07-15 15:30:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
      {
        id: 'cl-007-2',
        merchantId: 'gym-007',
        changeTime: '2026-11-14 16:45:10',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '杨波',
        source: '多鑫创联小程序',
        remark: '商户通过多鑫创联小程序提交谷雨计划资格申请',
      },
    ],
  },
  {
    id: 'gym-008',
    merchantName: '成都市武侯区锦江春茶艺馆',
    businessName: '锦江春·蜀韵盖碗茶馆',
    aggregateMerchantNo: 'DX8820240901008',
    thirdPartyMerchantNo: 'TP892348102945',
    alipaySubMerchantNo: '2088710293847568',
    merchantType: '个人',
    networkEntryTime: '2026-08-01 10:20:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '四川省-成都市-武侯区',
    salespersonName: '刘洋',
    salespersonAccount: 'liuyang008',
    branchCompany: '成都第一分公司',
    operationCenter: '多鑫创联西南运营中心',
    groupName: '多鑫创联西南集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，近30天无实际动销交易，需引导动销后方可报名',
    statusUpdateTime: '2026-08-01 10:20:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'jinjiangchun@126.com',
      alipayCertifyTime: '2026-08-02 14:00:00',
      recent30DaysHasTransaction: false, // 不满足条件 2：无动销
      recent30DaysTxnCount: 0,
      recent30DaysTxnAmount: 0,
      recent30DaysCreditCardAmount: 0,
      creditCardRatio: 0,
    }),
    changeLogs: [
      {
        id: 'cl-008-1',
        merchantId: 'gym-008',
        changeTime: '2026-08-01 10:20:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
    ],
  },
  {
    id: 'gym-009',
    merchantName: '杭州市西湖区龙井清泉茶业行',
    businessName: '龙井清泉名茶旗舰店',
    aggregateMerchantNo: 'DX8820240901009',
    thirdPartyMerchantNo: 'TP892348102946',
    alipaySubMerchantNo: '2088710293847569',
    merchantType: '企业',
    networkEntryTime: '2026-08-15 11:00:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '浙江省-杭州市-西湖区',
    salespersonName: '钱华',
    salespersonAccount: 'qianhua009',
    branchCompany: '杭州分公司',
    operationCenter: '多鑫创联华东运营中心',
    groupName: '多鑫创联华东集团',
    registrationStatus: '报名成功',
    registrationTime: '2026-10-28 14:20:00',
    submitter: '钱华',
    submissionSource: '哆鑫宝APP',
    registrationRemark: '谷雨计划（国通-GY）正常生效中，执行标准费率 0.6% 不封顶',
    statusUpdateTime: '2026-10-30 09:15:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'longjing_tea@alipay.com',
      alipayCertifyTime: '2026-08-16 10:00:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 940,
      recent30DaysTxnAmount: 218000,
      recent30DaysCreditCardAmount: 43600,
      creditCardRatio: 20.0,
    }),
    changeLogs: [
      {
        id: 'cl-009-1',
        merchantId: 'gym-009',
        changeTime: '2026-08-15 11:00:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
      {
        id: 'cl-009-2',
        merchantId: 'gym-009',
        changeTime: '2026-10-28 14:20:00',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '钱华',
        source: '哆鑫宝APP',
        remark: 'APP端提交报名',
      },
      {
        id: 'cl-009-3',
        merchantId: 'gym-009',
        changeTime: '2026-10-30 09:15:00',
        changeType: '审核通过',
        beforeStatus: '报名中',
        afterStatus: '报名成功',
        operator: '银行系统',
        source: '管理平台',
        remark: '审核通过',
      },
    ],
  },
  {
    id: 'gym-010',
    merchantName: '武汉市江汉区汉口码头热干面',
    businessName: '汉口码头老字号热干面馆',
    aggregateMerchantNo: 'DX8820240901010',
    thirdPartyMerchantNo: 'TP892348102947',
    alipaySubMerchantNo: '2088710293847570',
    merchantType: '个体户',
    networkEntryTime: '2026-09-01 08:30:00',
    merchantStatus: '已迁移',
    transactionStatus: '关停',
    region: '湖北省-武汉市-江汉区',
    salespersonName: '周全',
    salespersonAccount: 'zhouquan010',
    branchCompany: '武汉分公司',
    operationCenter: '多鑫创联华中运营中心',
    groupName: '多鑫创联华中集团',
    registrationStatus: '报名失败',
    registrationTime: '2026-10-15 16:00:00',
    submitter: '周全',
    submissionSource: '多鑫创联APP',
    registrationRemark: '商户已办理通道迁移，当前交易状态为关停，审核不予通过',
    statusUpdateTime: '2026-10-16 11:30:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'hankou_matou@163.com',
      alipayCertifyTime: '2026-09-02 09:10:00',
      recent30DaysHasTransaction: false, // 关停无交易
      recent30DaysTxnCount: 0,
      recent30DaysTxnAmount: 0,
      recent30DaysCreditCardAmount: 0,
      creditCardRatio: 0,
    }),
    changeLogs: [
      {
        id: 'cl-010-1',
        merchantId: 'gym-010',
        changeTime: '2026-09-01 08:30:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '初始入网',
      },
      {
        id: 'cl-010-2',
        merchantId: 'gym-010',
        changeTime: '2026-10-15 16:00:00',
        changeType: '提交报名',
        beforeStatus: '未报名',
        afterStatus: '报名中',
        operator: '周全',
        source: '多鑫创联APP',
        remark: '业务员提报',
      },
      {
        id: 'cl-010-3',
        merchantId: 'gym-010',
        changeTime: '2026-10-16 11:30:00',
        changeType: '审核驳回',
        beforeStatus: '报名中',
        afterStatus: '报名失败',
        operator: '审核专员',
        source: '系统自动',
        remark: '商户处于已迁移及交易关停状态，无法参与活动',
      },
    ],
  },
  {
    id: 'gym-011',
    merchantName: '南京市玄武区江南印象私房菜馆',
    businessName: '江南印象·秦淮河畔私房菜',
    aggregateMerchantNo: 'DX8820240901011',
    thirdPartyMerchantNo: 'TP892348102948',
    alipaySubMerchantNo: '2088710293847571',
    merchantType: '企业',
    networkEntryTime: '2026-09-10 12:00:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '江苏省-南京市-玄武区',
    salespersonName: '吴刚',
    salespersonAccount: 'wugang011',
    branchCompany: '南京第一分公司',
    operationCenter: '多鑫创联华东运营中心',
    groupName: '多鑫创联华东集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，各项资质指标健康达标',
    statusUpdateTime: '2026-09-10 12:00:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'jiangnan_yinxiang@alipay.com',
      alipayCertifyTime: '2026-09-11 15:30:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 1100,
      recent30DaysTxnAmount: 168000,
      recent30DaysCreditCardAmount: 36960,
      creditCardRatio: 22.0, // 符合
    }),
    changeLogs: [
      {
        id: 'cl-011-1',
        merchantId: 'gym-011',
        changeTime: '2026-09-10 12:00:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
    ],
  },
  {
    id: 'gym-012',
    merchantName: '西安市碑林区大唐长安烤肉坊',
    businessName: '大唐长安特色炭火烤肉坊',
    aggregateMerchantNo: 'DX8820240901012',
    thirdPartyMerchantNo: 'TP892348102949',
    alipaySubMerchantNo: '2088710293847572',
    merchantType: '个体户',
    networkEntryTime: '2026-09-20 17:15:00',
    merchantStatus: '正常',
    transactionStatus: '开启',
    region: '陕西省-西安市-碑林区',
    salespersonName: '郑峰',
    salespersonAccount: 'zhengfeng012',
    branchCompany: '西安分公司',
    operationCenter: '多鑫创联北方运营中心',
    groupName: '多鑫创联北方集团',
    registrationStatus: '未报名',
    registrationTime: '—',
    submitter: '—',
    submissionSource: '—',
    registrationRemark: '待报名，报名前30个自然日贷记卡交易占比达 42.5%，超出35%准入标准',
    statusUpdateTime: '2026-09-20 17:15:00',
    eligibility: computeEligibility({
      alipayCertified: true,
      alipayAccount: 'changan_bbq@alipay.com',
      alipayCertifyTime: '2026-09-21 10:45:00',
      recent30DaysHasTransaction: true,
      recent30DaysTxnCount: 760,
      recent30DaysTxnAmount: 142000,
      recent30DaysCreditCardAmount: 60350,
      creditCardRatio: 42.5, // 超过 35% -> 不符合
    }),
    changeLogs: [
      {
        id: 'cl-012-1',
        merchantId: 'gym-012',
        changeTime: '2026-09-20 17:15:00',
        changeType: '初始入网',
        beforeStatus: '—',
        afterStatus: '未报名',
        operator: '系统自动',
        source: '管理平台',
        remark: '商户入网',
      },
    ],
  },
];

interface GuyueMerchantState {
  merchants: GuyueMerchantItem[];
  /** 单个商户报名 */
  applyMerchant: (
    id: string,
    operator: string,
    source?: GuyueSubmissionSource
  ) => { success: boolean; message: string };
  /** 批量商户报名 */
  batchApplyMerchants: (
    ids: string[],
    operator: string,
    source?: GuyueSubmissionSource
  ) => {
    success: boolean;
    appliedCount: number;
    failedCount: number;
    details: { id: string; name: string; success: boolean; reason?: string }[];
    message: string;
  };
  /** 重置商户数据为默认初始状态 */
  resetToDefault: () => void;
}

export const useGuyueMerchantStore = create<GuyueMerchantState>()(
  persist(
    (set, get) => ({
      merchants: SEED_GUYUE_MERCHANTS,

      applyMerchant: (id, operator, source = '管理平台') => {
        const { merchants } = get();
        const target = merchants.find((m) => m.id === id);
        if (!target) {
          return { success: false, message: '商户不存在' };
        }

        // 校验状态：只能从未报名或报名失败状态去报名
        if (
          target.registrationStatus !== '未报名' &&
          target.registrationStatus !== '报名失败'
        ) {
          return {
            success: false,
            message: `商户当前状态为「${target.registrationStatus}」，不可重复提交报名！`,
          };
        }

        const { riskConfig, merchants: monitorMerchants } = useGtgyMonitorStore.getState();
        const entryRate = riskConfig.merchantEntryRate ?? 35;
        const personalStopRate = riskConfig.overallPersonalStopRate ?? 60;
        const overallCreditRatio = calcOverallCreditRatio(monitorMerchants);

        // 大盘关闸一线联动：近 7 天贷记卡占比 >= overallPersonalStopRate 时暂停受理个人商户报名
        if (target.merchantType === '个人' && overallCreditRatio >= personalStopRate) {
          return {
            success: false,
            message: '大盘占比超限，暂停受理个人商户报名',
          };
        }

        // 动态按当前准入线校验 3 项资格条件（前30个自然日固定窗口，不设交易金额门槛）
        const dynamicEligibility = evaluateMerchantEligibility(target.eligibility, entryRate);
        if (!dynamicEligibility.isEligible) {
          return {
            success: false,
            message: `不满足报名条件：${dynamicEligibility.failReasons.join('；')}`,
          };
        }

        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const beforeStatus = target.registrationStatus;
        const newLog: GuyueChangeLogItem = {
          id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          merchantId: target.id,
          changeTime: now,
          changeType: '提交报名',
          beforeStatus,
          afterStatus: '报名中',
          operator,
          source,
          remark: `通过${source}提交谷雨计划活动报名，准入核验通过（准入线 <${entryRate}%）`,
        };

        const updated = merchants.map((m) => {
          if (m.id === id) {
            return {
              ...m,
              eligibility: dynamicEligibility,
              registrationStatus: '报名中' as const,
              registrationTime: now,
              submitter: operator,
              submissionSource: source,
              registrationRemark: '报名申请已提交，等待银行专区与银联资格复审',
              statusUpdateTime: now,
              changeLogs: [newLog, ...m.changeLogs],
            };
          }
          return m;
        });

        set({ merchants: updated });
        return {
          success: true,
          message: `商户「${target.merchantName}」谷雨计划活动报名提交成功！`,
        };
      },

      batchApplyMerchants: (ids, operator, source = '管理平台') => {
        const { merchants } = get();
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

        // 1. 状态预校验：非未报名和报名失败的商户，立即报错
        const invalidStatusMerchants = merchants.filter(
          (m) =>
            ids.includes(m.id) &&
            m.registrationStatus !== '未报名' &&
            m.registrationStatus !== '报名失败'
        );

        if (invalidStatusMerchants.length > 0) {
          const names = invalidStatusMerchants
            .map((m) => `「${m.merchantName}」(${m.registrationStatus})`)
            .join('、');
          return {
            success: false,
            appliedCount: 0,
            failedCount: invalidStatusMerchants.length,
            details: invalidStatusMerchants.map((m) => ({
              id: m.id,
              name: m.merchantName,
              success: false,
              reason: `当前状态为「${m.registrationStatus}」，只支持未报名或报名失败状态提报`,
            })),
            message: `批量报名校验失败：包含 ${invalidStatusMerchants.length} 位非待报名状态商户（${names}），请调整勾选项后再提交！`,
          };
        }

        const { riskConfig, merchants: monitorMerchants } = useGtgyMonitorStore.getState();
        const entryRate = riskConfig.merchantEntryRate ?? 35;
        const personalStopRate = riskConfig.overallPersonalStopRate ?? 60;
        const overallCreditRatio = calcOverallCreditRatio(monitorMerchants);
        const isPersonalStopped = overallCreditRatio >= personalStopRate;

        // 2. 逐一进行大盘关闸与 3 项动态准入核验与提报
        let appliedCount = 0;
        let failedCount = 0;
        let personalBlockedCount = 0;
        const details: { id: string; name: string; success: boolean; reason?: string }[] = [];

        const updated = merchants.map((m) => {
          if (!ids.includes(m.id)) return m;

          if (isPersonalStopped && m.merchantType === '个人') {
            failedCount++;
            personalBlockedCount++;
            details.push({
              id: m.id,
              name: m.merchantName,
              success: false,
              reason: '大盘占比超限，暂停受理个人商户报名',
            });
            return m;
          }

          const dynamicEligibility = evaluateMerchantEligibility(m.eligibility, entryRate);
          if (!dynamicEligibility.isEligible) {
            failedCount++;
            details.push({
              id: m.id,
              name: m.merchantName,
              success: false,
              reason: dynamicEligibility.failReasons.join('；'),
            });
            return m;
          }

          appliedCount++;
          details.push({
            id: m.id,
            name: m.merchantName,
            success: true,
          });

          const newLog: GuyueChangeLogItem = {
            id: `cl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            merchantId: m.id,
            changeTime: now,
            changeType: '提交报名',
            beforeStatus: m.registrationStatus,
            afterStatus: '报名中',
            operator,
            source,
            remark: `通过${source}批量提交谷雨计划活动报名，准入核验通过（准入线 <${entryRate}%）`,
          };

          return {
            ...m,
            eligibility: dynamicEligibility,
            registrationStatus: '报名中' as const,
            registrationTime: now,
            submitter: operator,
            submissionSource: source,
            registrationRemark: '批量报名申请已提交，等待银行与通道初审处理中',
            statusUpdateTime: now,
            changeLogs: [newLog, ...m.changeLogs],
          };
        });

        set({ merchants: updated });

        if (appliedCount > 0 && failedCount === 0) {
          return {
            success: true,
            appliedCount,
            failedCount,
            details,
            message: `批量报名成功！已为 ${appliedCount} 位商户提交谷雨计划活动申请。`,
          };
        } else if (appliedCount > 0 && failedCount > 0) {
          return {
            success: true,
            appliedCount,
            failedCount,
            details,
            message: `批量报名部分成功：已提交 ${appliedCount} 位，${failedCount} 位未提交${
              personalBlockedCount > 0 ? '（含个人商户受大盘关闸拦截）' : '（条件不符）'
            }。`,
          };
        } else {
          return {
            success: false,
            appliedCount,
            failedCount,
            details,
            message:
              personalBlockedCount > 0 && personalBlockedCount === failedCount
                ? '大盘占比超限，暂停受理个人商户报名'
                : `批量报名未提交：所选 ${failedCount} 位商户均未满足报名条件。`,
          };
        }
      },

      resetToDefault: () => {
        set({ merchants: SEED_GUYUE_MERCHANTS });
      },
    }),
    {
      name: 'dxcl_guyue_merchant_storage_v1',
    }
  )
);
