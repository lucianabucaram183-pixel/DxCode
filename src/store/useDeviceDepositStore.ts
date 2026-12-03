import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DeviceDepositRecordItem,
  DeviceDepositStatistics,
  MerchantAuditStatusOption,
  AuditAgentOption,
  RefundMethodOption,
  RefundTypeOption,
  RefundSourceOption,
  AuditStatusOption,
  RefundApprovalNode,
  RefundAuditStage,
} from '../types/deviceDeposit';
import { useDepositRefundSettingsStore } from './useDepositRefundSettingsStore';
import {
  REFUND_AUDIT_NODE_TITLES,
  buildApprovalChain,
  getAuditStage,
  inferStageFromChain,
  isApprovedAuditStage,
  isPendingAuditStage,
  isRejectedAuditStage,
  nextStageOnApprove,
  nextStageOnReject,
  stageNodeIndex,
  stageNodeTitle,
} from '../utils/refundAuditStage';

export interface ApplyRefundPayload {
  refundType: RefundTypeOption;
  refundMethod: RefundMethodOption;
  refundReason: string;
  applicant?: string;
  bankName?: string;
  bankCardNo?: string;
  accountName?: string;
  contactPhone?: string;
  advanceTeamName?: string;
  advanceAmount?: number;
  advanceVoucher?: string;
  advanceReason?: string;
  advancePayeeName?: string;
  advanceBankCard?: string;
  advanceBankName?: string;
  /** 提交主体：本次退款申请由谁发起（团队 / 多鑫平台） */
  source?: RefundSourceOption;
}

/**
 * 统一获取押金记录的退款金额：
 * 1. 如果是团队退款，退款金额 = 团队退款金额 (advanceAmount ?? refundAmount)
 * 2. 如果是已退款：取 refundAmount ?? payAmount
 * 3. 如果在退款审核中且有退款申请记录：取 refundAmount ?? payAmount
 * 4. 其余未退款/未申请状态返回 undefined (前端展示为 '—')
 */
export const getDepositRecordRefundAmount = (r: DeviceDepositRecordItem): number | undefined => {
  if (r.refundType === '团队退款') {
    return r.advanceAmount ?? r.refundAmount;
  }
  if (r.refundStatus === '已退款') {
    return r.refundAmount ?? r.payAmount;
  }
  if ((r.currentAuditStatus ?? r.auditStatus) === '待审核' && r.refundApplyTime) {
    return r.refundAmount ?? r.payAmount;
  }
  return undefined;
};

interface DeviceDepositState {
  records: DeviceDepositRecordItem[];

  // Actions
  applyRefund: (
    id: string,
    payload: ApplyRefundPayload
  ) => { success: boolean; message: string };

  // 审核 Actions（团队客服 → 多鑫客服 → 多鑫财务 三级流转）
  approveRefund: (id: string, auditor: string, opinion?: string) => { success: boolean; message: string };
  rejectRefund: (id: string, auditor: string, opinion: string) => { success: boolean; message: string };
  batchApproveRefund: (
    ids: string[],
    auditor: string,
    opinion?: string
  ) => { approvedCount: number; completedCount: number };
  batchRejectRefund: (ids: string[], auditor: string, opinion: string) => { rejectedCount: number };

  // 由「导入清除商户-一键申请退费」联动写入（每条设备一条，待财务审核）
  addRefundRecords: (items: Omit<DeviceDepositRecordItem, 'id'>[]) => void;

  calculateStatistics: (recordsList: DeviceDepositRecordItem[]) => DeviceDepositStatistics;
}

// ─── Initial High-fidelity Mock Records (30+ items) ─────────────────────────
const initialRecords: DeviceDepositRecordItem[] = [
  {
    id: 'DDR-20260801-001',
    duoxinbaoAccount: 'DXB13800138001',
    duoxinbaoNickname: '快乐柠檬万达店',
    deviceSn: 'SN-YS-88001',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '易生通道',
    thirdPartyOrderNo: 'YS-PAY-202608010001',
    merchantOrderNo: 'MO-20260801-1001',
    merchantNo: '8093692581470001',
    merchantName: '快乐柠檬（万达店）',
    merchantPhone: '13812340001',
    payMethod: '微信',
    payTime: '2026-08-01 10:15:30', // ≤ 180 天
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '13800138000',
    salesmanName: '张明峰',
    branchOffice: '广东分公司',
    opsCenter: '深圳运营中心',
    teamName: '华南先锋团队',
    policyName: '2026全省微小商户拓客补贴政策',
    auditStatus: '待审核',
    refundStatus: '未退款',
    refundType: '多鑫退款',
    refundMethod: '线上原路退回',
    refundReason: '商户合同期满退还音箱，申请线上原路退回押金',
    refundApplyTime: '2026-08-20 14:30:00',
    refundApplicant: '张明峰',
    isDeviceUnbound: true,
    payerOpenid: 'wx_openid_98765432001',
    legalPersonName: '张建国',
    bankName: '中国工商银行郑州金水支行',
    bankCardNo: '6222021234567890123',
    accountName: '张建国',
    contactPhone: '13812340001',
    approvalChain: [
      { title: '申请提交', operator: '张明峰', time: '2026-08-20 14:30:00', status: '已提交' },
      { title: '多鑫客服审核', operator: '赵审计', time: '', status: '待审核' },
      { title: '多鑫财务审核', operator: '', time: '', status: '待审核' },
    ],
  },
  {
    id: 'DDR-20260115-002', // 超过 180 天测试记录
    duoxinbaoAccount: 'DXB13800138002',
    duoxinbaoNickname: '蜀香阁火锅店',
    deviceSn: 'SN-GT-88002',
    deviceType: '华智融云音响MDP810',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202601150002',
    merchantOrderNo: 'MO-20260115-1002',
    merchantNo: '8093692581470002',
    merchantName: '蜀香阁老火锅（正弘城店）',
    merchantPhone: '13812340002',
    payMethod: '支付宝',
    payTime: '2026-01-15 11:20:15', // > 180 天
    payAmount: 399.00,
    payStatus: '支付成功',
    salesmanAccount: '13612345678',
    salesmanName: '周美玲',
    branchOffice: '河南分公司',
    opsCenter: '郑州运营中心',
    teamName: '华中精英团队',
    policyName: '2026餐饮行业商户优选政策',
    auditStatus: '待审核',
    refundStatus: '未退款',
    refundType: '多鑫退款',
    refundMethod: '多鑫转账',
    refundReason: '缴费超过180天无法线上原路退回，商户申请打款至法人结算银行卡',
    refundApplyTime: '2026-08-21 09:15:20',
    refundApplicant: '周美玲',
    isDeviceUnbound: true,
    payerOpenid: 'alipay_uid_20880002',
    legalPersonName: '李蜀香',
    bankName: '中国建设银行郑州花园路支行',
    bankCardNo: '6217001234567890333',
    accountName: '李蜀香',
    contactPhone: '13812340002',
    approvalChain: [
      { title: '申请提交', operator: '周美玲', time: '2026-08-21 09:15:20', status: '已提交' },
      { title: '多鑫客服审核', operator: '赵审计', time: '', status: '待审核' },
      { title: '多鑫财务审核', operator: '', time: '', status: '待审核' },
    ],
  },
  {
    id: 'DDR-20260801-003',
    duoxinbaoAccount: 'DXB13800138003',
    duoxinbaoNickname: '百果园生鲜超市',
    deviceSn: 'SN-CJ-88003',
    deviceType: '哆鑫宝碰码牌pmp',
    payChannel: '畅捷通道',
    thirdPartyOrderNo: 'CJ-PAY-202608010003',
    merchantOrderNo: 'MO-20260801-1003',
    merchantNo: '8093692581470003',
    merchantName: '百果园生鲜（花园路店）',
    merchantPhone: '13812340003',
    payMethod: '微信',
    payTime: '2026-08-01 14:05:40',
    payAmount: 199.00,
    payStatus: '已退款',
    salesmanAccount: '1763931429',
    salesmanName: '苏晓东',
    branchOffice: '上海分公司',
    opsCenter: '华东运营中心',
    teamName: '华东雷霆团队',
    policyName: '2026连锁便利店扶持政策',
    auditStatus: '审核通过',
    refundStatus: '已退款',
    refundType: '多鑫退款',
    refundReason: '商户门店升级换新设备，押金按流程全额原路退还',
    refundMethod: '线上原路退回',
    isDeviceUnbound: true,
    payerOpenid: 'wx_openid_98765432003',
    refundApplyTime: '2026-08-05 09:30:00',
    refundApplicant: '苏晓东',
    auditor: '刘风管',
    auditTime: '2026-08-05 11:00:00',
    auditOpinion: '设备已核验入库，同意原路退还押金。',
    refundAmount: 199.00,
    refundTime: '2026-08-05 11:05:22',
    legalPersonName: '王百果',
    bankName: '招商银行郑州农业路支行',
    bankCardNo: '6225881234567890444',
    accountName: '王百果',
    contactPhone: '13812340003',
  },
  {
    id: 'DDR-20260802-004',
    duoxinbaoAccount: 'DXB13800138004',
    duoxinbaoNickname: '蜜雪冰城西区店',
    deviceSn: 'SN-YS-88004',
    deviceType: '扫码王MP0003',
    payChannel: '易生通道',
    thirdPartyOrderNo: 'YS-PAY-202608020004',
    merchantOrderNo: 'MO-20260802-1004',
    merchantNo: '8093692581470004',
    merchantName: '蜜雪冰城（西区旗舰店）',
    merchantPhone: '13812340004',
    payMethod: '云闪付',
    payTime: '2026-08-02 09:45:10',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '15045678901',
    salesmanName: '王大壮',
    branchOffice: '黑龙江分公司',
    opsCenter: '哈尔滨运营中心',
    teamName: '北方战友团队',
    policyName: '2026新茶饮专属立减返佣方案',
    auditStatus: '待审核',
    refundStatus: '未退款',
    refundType: '团队退款',
    advanceTeamName: '北方战友团队',
    advanceAmount: 299.00,
    refundAmount: 299.00,
    advanceVoucher: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60',
    advanceReason: '商户合同到期退回机具，团队先行全额垫付服务费，申请财务核销',
    refundReason: '商户合同到期退回机具，团队已先行垫付',
    refundMethod: '个人已垫付',
    refundOrderNo: 'TXD202608220004',
    isDeviceUnbound: true,
    payerOpenid: 'union_uid_620004',
    refundApplyTime: '2026-08-22 16:20:00',
    refundApplicant: '王大壮',
    legalPersonName: '张蜜雪',
    approvalChain: [
      { title: '申请提交', operator: '王大壮', time: '2026-08-22 16:20:00', status: '已提交' },
      { title: '多鑫客服审核', operator: '赵审计', time: '', status: '待审核' },
      { title: '多鑫财务审核', operator: '', time: '', status: '待审核' },
    ],
  },
  {
    id: 'DDR-20260802-005',
    duoxinbaoAccount: 'DXB13800138005',
    duoxinbaoNickname: '老街坊面馆',
    deviceSn: 'SN-GT-88005',
    deviceType: '碰一下pyp',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608020005',
    merchantOrderNo: 'MO-20260802-1005',
    merchantNo: '8093692581470005',
    merchantName: '老街坊传统牛肉面馆',
    merchantPhone: '13812340005',
    payMethod: '微信',
    payTime: '2026-08-02 12:30:00',
    payAmount: 199.00,
    payStatus: '支付成功',
    salesmanAccount: '13988887777',
    salesmanName: '陈志远',
    branchOffice: '四川分公司',
    opsCenter: '成都运营中心',
    teamName: '西南领航团队',
    policyName: '2026全省微小商户拓客补贴政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'wx_openid_98765432005',
    legalPersonName: '赵老街',
    bankName: '中国银行郑州未来路支行',
    bankCardNo: '6216611234567890666',
    accountName: '赵老街',
    contactPhone: '13812340005',
  },
  {
    id: 'DDR-20251210-006', // 超过 180 天测试记录
    duoxinbaoAccount: 'DXB13800138006',
    duoxinbaoNickname: '瑞幸咖啡中原店',
    deviceSn: 'SN-CJ-88006',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '畅捷通道',
    thirdPartyOrderNo: 'CJ-PAY-202512100006',
    merchantOrderNo: 'MO-20251210-1006',
    merchantNo: '8093692581470006',
    merchantName: '瑞幸咖啡（中原科技城店）',
    merchantPhone: '13812340006',
    payMethod: '微信',
    payTime: '2025-12-10 08:30:18', // 超过 180 天
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '13800138000',
    salesmanName: '张明峰',
    branchOffice: '广东分公司',
    opsCenter: '深圳运营中心',
    teamName: '华南先锋团队',
    policyName: '2026餐饮行业商户优选政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'wx_openid_98765432006',
    legalPersonName: '钱瑞幸',
    bankName: '交通银行郑州桐柏路支行',
    bankCardNo: '6222621234567890777',
    accountName: '钱瑞幸',
    contactPhone: '13812340006',
  },
  {
    id: 'DDR-20260803-007',
    duoxinbaoAccount: 'DXB13800138007',
    duoxinbaoNickname: '良品铺子旗舰店',
    deviceSn: 'SN-GT-88007',
    deviceType: '扫码王MP0003',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608030007',
    merchantOrderNo: 'MO-20260803-1007',
    merchantNo: '8093692581470007',
    merchantName: '良品铺子（二七万达店）',
    merchantPhone: '13812340007',
    payMethod: '支付宝',
    payTime: '2026-08-03 15:40:22',
    payAmount: 399.00,
    payStatus: '已退款',
    salesmanAccount: '13612345678',
    salesmanName: '周美玲',
    branchOffice: '河南分公司',
    opsCenter: '郑州运营中心',
    teamName: '华中精英团队',
    policyName: '2026连锁便利店扶持政策',
    auditStatus: '审核通过',
    refundStatus: '已退款',
    refundType: '多鑫退款',
    refundReason: '商户业务转型退还扫码设备，设备完好原路返还押金',
    refundMethod: '线上原路退回',
    isDeviceUnbound: true,
    payerOpenid: 'alipay_uid_20880007',
    refundApplyTime: '2026-08-07 10:15:00',
    refundApplicant: '周美玲',
    auditor: '赵审计',
    auditTime: '2026-08-07 13:45:00',
    auditOpinion: '核对原交易单号一致，准予退款',
    refundAmount: 399.00,
    refundTime: '2026-08-07 13:50:11',
    legalPersonName: '孙良品',
    bankName: '中信银行郑州分行营业部',
    bankCardNo: '6226961234567890888',
    accountName: '孙良品',
    contactPhone: '13812340007',
  },
  {
    id: 'DDR-20260804-008',
    duoxinbaoAccount: 'DXB13800138008',
    duoxinbaoNickname: '绝味鸭脖南阳路店',
    deviceSn: 'SN-WX-88008',
    deviceType: '哆鑫宝碰码牌pmp',
    payChannel: '微信通道',
    thirdPartyOrderNo: 'WX-PAY-202608040008',
    merchantOrderNo: 'MO-20260804-1008',
    merchantNo: '8093692581470008',
    merchantName: '绝味鸭脖（南阳路专卖店）',
    merchantPhone: '13812340008',
    payMethod: '微信',
    payTime: '2026-08-04 16:10:00',
    payAmount: 199.00,
    payStatus: '支付成功',
    salesmanAccount: '1763931429',
    salesmanName: '苏晓东',
    branchOffice: '上海分公司',
    opsCenter: '华东运营中心',
    teamName: '华东雷霆团队',
    policyName: '2026全省微小商户拓客补贴政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'wx_openid_98765432008',
    legalPersonName: '周绝味',
    bankName: '中国民生银行郑州分行',
    bankCardNo: '6226221234567890999',
    accountName: '周绝味',
    contactPhone: '13812340008',
  },
  {
    id: 'DDR-20260804-009',
    duoxinbaoAccount: 'DXB13800138009',
    duoxinbaoNickname: '永辉超市生鲜便利',
    deviceSn: 'SN-GTCAS-88009',
    deviceType: '碰一下pyp',
    payChannel: '国通收银台',
    thirdPartyOrderNo: 'GTCAS-PAY-202608040009',
    merchantOrderNo: 'MO-20260804-1009',
    merchantNo: '8093692581470009',
    merchantName: '永辉超市便利店（郑东新区店）',
    merchantPhone: '13812340009',
    payMethod: '支付宝',
    payTime: '2026-08-04 17:50:33',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '15045678901',
    salesmanName: '王大壮',
    branchOffice: '黑龙江分公司',
    opsCenter: '哈尔滨运营中心',
    teamName: '北方战友团队',
    policyName: '2026商超收银台提效补贴政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'alipay_uid_20880009',
    legalPersonName: '吴永辉',
    bankName: '兴业银行郑州经开区支行',
    bankCardNo: '6229081234567890111',
    accountName: '吴永辉',
    contactPhone: '13812340009',
  },
  {
    id: 'DDR-20260805-010',
    duoxinbaoAccount: 'DXB13800138010',
    duoxinbaoNickname: '老北京炸酱面',
    deviceSn: 'SN-YS-88010',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '易生通道',
    thirdPartyOrderNo: 'YS-PAY-202608050010',
    merchantOrderNo: 'MO-20260805-1010',
    merchantNo: '8093692581470010',
    merchantName: '正宗老北京炸酱面馆',
    merchantPhone: '13812340010',
    payMethod: '微信',
    payTime: '2026-08-05 11:15:20',
    payAmount: 299.00,
    payStatus: '待支付',
    salesmanAccount: '13988887777',
    salesmanName: '陈志远',
    branchOffice: '四川分公司',
    opsCenter: '成都运营中心',
    teamName: '西南领航团队',
    policyName: '2026餐饮行业商户优选政策',
    auditStatus: '待审核',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    legalPersonName: '郑京华',
    bankName: '华夏银行郑州分行',
    bankCardNo: '6226361234567890222',
    accountName: '郑京华',
    contactPhone: '13812340010',
  },
  {
    id: 'DDR-20260805-011',
    duoxinbaoAccount: 'DXB13800138011',
    duoxinbaoNickname: '华莱士汉堡店',
    deviceSn: 'SN-GT-88011',
    deviceType: '华智融云音响MDP810',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608050011',
    merchantOrderNo: 'MO-20260805-1011',
    merchantNo: '8093692581470011',
    merchantName: '华莱士快餐（金水路店）',
    merchantPhone: '13812340011',
    payMethod: '微信',
    payTime: '2026-08-05 12:45:00',
    payAmount: 399.00,
    payStatus: '支付成功',
    salesmanAccount: '13800138000',
    salesmanName: '张明峰',
    branchOffice: '广东分公司',
    opsCenter: '深圳运营中心',
    teamName: '华南先锋团队',
    policyName: '2026全省微小商户拓客补贴政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'wx_openid_98765432011',
    legalPersonName: '冯华莱',
    bankName: '广发银行郑州分行',
    bankCardNo: '6225681234567890333',
    accountName: '冯华莱',
    contactPhone: '13812340011',
  },
  {
    id: 'DDR-20260806-012',
    duoxinbaoAccount: 'DXB13800138012',
    duoxinbaoNickname: '正新鸡排嵩山路店',
    deviceSn: 'SN-CJ-88012',
    deviceType: '哆鑫宝碰码牌pmp',
    payChannel: '畅捷通道',
    thirdPartyOrderNo: 'CJ-PAY-202608060012',
    merchantOrderNo: 'MO-20260806-1012',
    merchantNo: '8093692581470012',
    merchantName: '正新鸡排（嵩山路专卖店）',
    merchantPhone: '13812340012',
    payMethod: '支付宝',
    payTime: '2026-08-06 18:20:10',
    payAmount: 199.00,
    payStatus: '已退款',
    salesmanAccount: '13612345678',
    salesmanName: '周美玲',
    branchOffice: '河南分公司',
    opsCenter: '郑州运营中心',
    teamName: '华中精英团队',
    policyName: '2026新茶饮专属立减返佣方案',
    auditStatus: '审核通过',
    refundStatus: '已退款',
    refundType: '多鑫退款',
    refundReason: '商户搬迁关店，设备完成注销与回库验收',
    refundMethod: '多鑫转账',
    isDeviceUnbound: true,
    payerOpenid: 'alipay_uid_20880012',
    refundApplyTime: '2026-08-08 09:10:00',
    refundApplicant: '周美玲',
    auditor: '刘风管',
    auditTime: '2026-08-08 11:30:00',
    auditOpinion: '线下打款凭据已核销',
    refundAmount: 199.00,
    refundTime: '2026-08-08 14:00:00',
    legalPersonName: '陈正新',
    bankName: '中国光大银行郑州分行',
    bankCardNo: '6226601234567890444',
    accountName: '陈正新',
    contactPhone: '13812340012',
  },
  {
    id: 'DDR-20260806-013',
    duoxinbaoAccount: 'DXB13800138013',
    duoxinbaoNickname: '好想你红枣专卖店',
    deviceSn: 'SN-YS-88013',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '易生通道',
    thirdPartyOrderNo: 'YS-PAY-202608060013',
    merchantOrderNo: 'MO-20260806-1013',
    merchantNo: '8093692581470013',
    merchantName: '好想你高端红枣专营店',
    merchantPhone: '13812340013',
    payMethod: '微信',
    payTime: '2026-08-06 19:10:45',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '1763931429',
    salesmanName: '苏晓东',
    branchOffice: '上海分公司',
    opsCenter: '华东运营中心',
    teamName: '华东雷霆团队',
    policyName: '2026连锁便利店扶持政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'wx_openid_98765432013',
    legalPersonName: '韩枣园',
    bankName: '平安银行郑州分行',
    bankCardNo: '6229381234567890555',
    accountName: '韩枣园',
    contactPhone: '13812340013',
  },
  {
    id: 'DDR-20260807-014',
    duoxinbaoAccount: 'DXB13800138014',
    duoxinbaoNickname: '书亦烧仙草文化路店',
    deviceSn: 'SN-GT-88014',
    deviceType: '扫码王MP0003',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608070014',
    merchantOrderNo: 'MO-20260807-1014',
    merchantNo: '8093692581470014',
    merchantName: '书亦烧仙草（文化路分店）',
    merchantPhone: '13812340014',
    payMethod: '微信',
    payTime: '2026-08-07 14:15:30',
    payAmount: 399.00,
    payStatus: '取消支付',
    salesmanAccount: '15045678901',
    salesmanName: '王大壮',
    branchOffice: '黑龙江分公司',
    opsCenter: '哈尔滨运营中心',
    teamName: '北方战友团队',
    policyName: '2026新茶饮专属立减返佣方案',
    auditStatus: '审核驳回',
    refundStatus: '未退款',
    refundType: '多鑫退款',
    refundMethod: '线上原路退回',
    refundReason: '商户机具遗失申请全额退还押金',
    refundApplyTime: '2026-08-10 11:20:00',
    refundApplicant: '王大壮',
    auditor: '赵审计',
    auditTime: '2026-08-10 14:00:00',
    auditOpinion: '商户机具遗失未回库验收，不符合押金退还政策，予以驳回',
    isDeviceUnbound: false,
    legalPersonName: '杨仙草',
    bankName: '上海浦东发展银行郑州分行',
    bankCardNo: '6222201234567890666',
    accountName: '杨仙草',
    contactPhone: '13812340014',
  },
  {
    id: 'DDR-20260807-015',
    duoxinbaoAccount: 'DXB13800138015',
    duoxinbaoNickname: '巴奴毛肚火锅经三路店',
    deviceSn: 'SN-CJ-88015',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '畅捷通道',
    thirdPartyOrderNo: 'CJ-PAY-202608070015',
    merchantOrderNo: 'MO-20260807-1015',
    merchantNo: '8093692581470015',
    merchantName: '巴奴毛肚火锅（经三路旗舰店）',
    merchantPhone: '13812340015',
    payMethod: '云闪付',
    payTime: '2026-08-07 18:40:00',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '13988887777',
    salesmanName: '陈志远',
    branchOffice: '四川分公司',
    opsCenter: '成都运营中心',
    teamName: '西南领航团队',
    policyName: '2026餐饮行业商户优选政策',
    auditStatus: '审核通过',
    refundStatus: '未退款',
    isDeviceUnbound: false,
    payerOpenid: 'union_uid_620015',
    legalPersonName: '杜毛肚',
    bankName: '招商银行郑州东风路支行',
    bankCardNo: '6225881234567890777',
    accountName: '杜毛肚',
    contactPhone: '13812340015',
  },
  {
    id: 'DDR-20260808-016',
    duoxinbaoAccount: 'DXB13800138016',
    duoxinbaoNickname: '奈雪的茶国贸店',
    deviceSn: 'SN-GT-88016',
    deviceType: '碰一下pyp',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608080016',
    merchantOrderNo: 'MO-20260808-1016',
    merchantNo: '8093692581470016',
    merchantName: '奈雪的茶（国贸360广场店）',
    merchantPhone: '13812340016',
    payMethod: '微信',
    payTime: '2026-08-08 15:20:00',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '13612345678',
    salesmanName: '周美玲',
    branchOffice: '河南分公司',
    opsCenter: '郑州运营中心',
    teamName: '华中精英团队',
    policyName: '2026新茶饮专属立减返佣方案',
    auditStatus: '审核驳回',
    refundStatus: '未退款',
    refundType: '团队退款',
    advanceTeamName: '华中精英团队',
    advanceAmount: 299.00,
    refundAmount: 299.00,
    advancePayeeName: '华中精英团队对公账户',
    advanceBankCard: '6217 0021 8888 6666',
    advanceBankName: '招商银行深圳分行营业部',
    advanceVoucher: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60',
    advanceReason: '团队先行垫付押金，申请财务核销',
    refundReason: '团队退款申请，凭证不全被财务驳回',
    refundMethod: '多鑫转账',
    refundApplyTime: '2026-08-12 10:00:00',
    refundApplicant: '周美玲',
    auditor: '赵审计',
    auditTime: '2026-08-12 14:30:00',
    auditOpinion: '垫付凭证模糊且未见退还机具登记，审核驳回',
    isDeviceUnbound: true,
    legalPersonName: '彭心',
    approvalChain: [
      { title: '申请提交', operator: '周美玲', time: '2026-08-12 10:00:00', status: '已提交' },
      { title: '团队客服审核', operator: '钱多多', time: '2026-08-12 11:30:00', status: '已通过', opinion: '团队退款申请，已上传支付回单', attachmentName: '支付回单_招商银行_20260812.pdf', attachmentUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60' },
      { title: '多鑫客服审核', operator: '赵审计', time: '2026-08-12 14:30:00', status: '已驳回', opinion: '垫付凭证模糊且未见退还机具登记，审核驳回' },
    ],
  },
  {
    id: 'DDR-20260803-009',
    duoxinbaoAccount: 'DXB13800138009',
    duoxinbaoNickname: '团队财务垫付店',
    deviceSn: 'SN-YS-88009',
    deviceType: '碰一下云音箱Alihzrpyx',
    payChannel: '易生通道',
    thirdPartyOrderNo: 'YS-PAY-202608030009',
    merchantOrderNo: 'MO-20260803-1009',
    merchantNo: '8093692581470009',
    merchantName: '团队财务垫付',
    merchantPhone: '13812340009',
    payMethod: '云闪付',
    payTime: '2026-08-03 10:20:10',
    payAmount: 299.00,
    payStatus: '支付成功',
    salesmanAccount: '15045678909',
    salesmanName: '李财务',
    branchOffice: '广东分公司',
    opsCenter: '深圳运营中心',
    teamName: '华南战友团队',
    policyName: '2026新茶饮专属立减返佣方案',
    auditStatus: '待审核',
    refundStatus: '未退款',
    refundType: '团队退款',
    advanceTeamName: '华南战友团队',
    advanceAmount: 299.00,
    refundAmount: 299.00,
    advancePayeeName: '张先生',
    advanceBankCard: '6225 8801 2345 6789',
    advanceBankName: '招商银行深圳分行营业部',
    advanceVoucher: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60',
    advanceReason: '团队财务先行垫付服务费，申请财务核销',
    refundReason: '商户合同到期退回机具，团队已先行垫付',
    refundMethod: '多鑫转账',
    refundOrderNo: 'TXD202608230017',
    isDeviceUnbound: true,
    payerOpenid: 'union_uid_620009',
    refundApplyTime: '2026-08-23 11:10:00',
    refundApplicant: '李财务',
    legalPersonName: '陈华南',
    approvalChain: [
      { title: '申请提交', operator: '李财务', time: '2026-08-23 11:10:00', status: '已提交' },
      { title: '团队客服审核', operator: '钱多多', time: '2026-08-23 15:20:00', status: '已通过', opinion: '团队退款属实，机具已收回，已上传支付回单', attachmentName: '支付回单_招商银行_20260823.pdf', attachmentUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60' },
      { title: '多鑫客服审核', operator: '赵审计', time: '', status: '待审核' },
      { title: '多鑫财务审核', operator: '', time: '', status: '待审核' },
    ],
  },
  // 演示：团队退款且多鑫财务审核驳回（导出备注：已付款，只修改信息走流程）
  {
    id: 'DDR-20260804-030',
    duoxinbaoAccount: 'DXB13800138030',
    duoxinbaoNickname: '团队垫付已付款店',
    deviceSn: 'SN-GT-88030',
    deviceType: '扫码王MP0003',
    payChannel: '国通通道',
    thirdPartyOrderNo: 'GT-PAY-202608040030',
    merchantOrderNo: 'MO-20260804-1030',
    merchantNo: '8093692581470030',
    merchantName: '团队垫付已付款（财务驳回）',
    merchantPhone: '13812340030',
    payMethod: '微信',
    payTime: '2026-07-04 09:10:00',
    payAmount: 399.00,
    payStatus: '支付成功',
    salesmanAccount: '13800138030',
    salesmanName: '孙垫付',
    branchOffice: '浙江分公司',
    opsCenter: '杭州运营中心',
    teamName: '华东雷霆团队',
    policyName: '2026全省微小商户拓客补贴政策',
    auditStatus: '审核驳回',
    currentAuditStatus: '审核驳回',
    refundStatus: '未退款',
    refundType: '团队退款',
    advanceTeamName: '华东雷霆团队',
    advanceAmount: 399.00,
    refundAmount: 399.00,
    advancePayeeName: '华东雷霆团队对公账户',
    advanceBankName: '招商银行杭州分行营业部',
    advanceBankCard: '622588123456780030',
    advanceVoucher: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60',
    advanceReason: '团队已线下垫付完成，补录信息走流程',
    refundReason: '团队已线下垫付完成，仅补录退款信息走流程',
    refundMethod: '团队转账',
    refundApplyTime: '2026-08-25 10:20:00',
    refundApplicant: '孙垫付',
    auditor: '刘风管',
    auditTime: '2026-08-25 16:40:00',
    auditOpinion: '信息不完整，多鑫财务审核驳回',
    isDeviceUnbound: true,
    legalPersonName: '孙垫付',
    contactPhone: '13812340030',
    approvalChain: [
      { title: '申请提交', operator: '孙垫付', time: '2026-08-25 10:20:00', status: '已提交' },
      { title: '多鑫客服审核', operator: '赵审计', time: '2026-08-25 14:10:00', status: '已通过', opinion: '垫付事实清晰，转财务复核' },
      { title: '多鑫财务审核', operator: '刘风管', time: '2026-08-25 16:40:00', status: '已驳回', opinion: '信息不完整，多鑫财务审核驳回' },
    ],
  }
];

/** 演示数据提交主体轮换顺序（展业人员 / 团队客服 / 多鑫客服） */
const REFUND_SOURCE_CYCLE: RefundSourceOption[] = ['展业人员', '团队客服', '多鑫客服'];
/** 演示数据入网时间轮换 */
const ENTRY_TIME_CYCLE: string[] = [
  '2025-03-12 09:20:00', '2025-06-08 14:05:00', '2025-09-21 10:40:00', '2025-11-03 16:15:00',
  '2026-01-18 08:50:00', '2026-02-25 11:30:00', '2026-04-09 15:10:00', '2026-05-22 13:45:00',
];
/** 演示数据商户审核状态轮换 */
const MERCHANT_AUDIT_CYCLE: MerchantAuditStatusOption[] = ['待预检', '预检中', '预检驳回', '待签约', '终审中', '终审驳回', '审核通过', '未提交'];
/** 演示数据提交主体轮换（设备押金记录） */
const SUBMIT_SUBJECT_CYCLE: RefundSourceOption[] = ['展业人员', '团队客服', '多鑫客服'];
/** 演示数据审核客服轮换（团队客服 / 多鑫客服） */
const AUDIT_AGENT_CYCLE: AuditAgentOption[] = ['团队客服', '多鑫客服'];
/** 演示：审核驳回后再次提交的单据（更新时间晚于申请时间） */
const RESUBMIT_DEMO_UPDATE_TIME: Record<string, string> = {
  'DDR-20260802-004': '2026-08-23 09:40:00',
};

/** 演示数据开户行轮换 */
const BANK_CYCLE: string[] = [
  '中国工商银行郑州金水支行', '中国建设银行郑州花园路支行', '招商银行郑州农业路支行',
  '中国银行深圳福田支行', '中国农业银行上海浦东支行', '交通银行北京朝阳支行',
];
/** 演示数据审核人轮换 */
const AUDITOR_CYCLE: string[] = ['刘风管', '赵审计', '陈核单', '孙复核'];
/** 演示数据审核时间轮换 */
const AUDIT_TIME_CYCLE: string[] = [
  '2026-08-05 11:00:00', '2026-08-06 15:20:00', '2026-08-07 13:45:00', '2026-08-08 10:05:00',
];
/** 演示数据垫付凭证（团队退款） */
const ADVANCE_VOUCHER_URL = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60';

/** 为已有演示数据补齐退款订单号 / 提交主体 / 更新时间 / 入网信息，并补全展示字段（仅「待审核」允许审核人/审核时间为空） */
const decoratedInitialRecords: DeviceDepositRecordItem[] = initialRecords.map((r, i) => {
  const isTeamRefund = r.refundType === '团队退款';
  const legalName = r.legalPersonName || r.duoxinbaoNickname;
  const currentStatus: AuditStatusOption = r.currentAuditStatus || r.auditStatus || '待审核';
  const isPending = currentStatus === '待审核';
  const applyTime = r.refundApplyTime || '2026-08-20 10:00:00';
  const auditTime = r.auditTime || AUDIT_TIME_CYCLE[i % AUDIT_TIME_CYCLE.length];
  const auditor = r.auditor || AUDITOR_CYCLE[i % AUDITOR_CYCLE.length];
  const auditOpinion = r.auditOpinion
    || (currentStatus === '审核驳回' ? '资料不符合押金退还条件，已驳回申请。' : '核对无误，同意退还押金。');
  const refundAmount = r.refundAmount ?? (isTeamRefund ? (r.advanceAmount ?? r.payAmount) : r.payAmount);
  // 审核阶段补全（优先已有阶段 → 审批链反推 → 历史状态兜底）
  const auditStageStatus: RefundAuditStage = r.auditStageStatus
    || inferStageFromChain(r.approvalChain)
    || (currentStatus === '审核通过' ? '多鑫财务已通过' : currentStatus === '审核驳回' ? '多鑫财务已驳回' : '团队客服待审核');
  const approvalChain: RefundApprovalNode[] = r.approvalChain && r.approvalChain.length > 0
    ? r.approvalChain
    : buildApprovalChain({
      refundApplicant: r.refundApplicant || r.salesmanName,
      refundApplyTime: applyTime,
      stage: auditStageStatus,
      operator: isPending ? undefined : auditor,
      time: isPending ? undefined : auditTime,
      opinion: isPending ? undefined : auditOpinion,
      fallbackOperator: isPending ? undefined : auditor,
      fallbackTime: isPending ? undefined : auditTime,
      fallbackOpinion: isPending ? undefined : auditOpinion,
    });
  const base: DeviceDepositRecordItem = {
    ...r,
    entryTime: r.entryTime || ENTRY_TIME_CYCLE[i % ENTRY_TIME_CYCLE.length],
    merchantAuditStatus: r.merchantAuditStatus || MERCHANT_AUDIT_CYCLE[i % MERCHANT_AUDIT_CYCLE.length],
    submitSubject: r.submitSubject || SUBMIT_SUBJECT_CYCLE[i % SUBMIT_SUBJECT_CYCLE.length],
    auditAgent: r.auditAgent || AUDIT_AGENT_CYCLE[i % AUDIT_AGENT_CYCLE.length],
    // 结算与联系信息补全
    legalPersonName: legalName,
    contactPhone: r.contactPhone || r.merchantPhone,
    bankName: r.bankName || BANK_CYCLE[i % BANK_CYCLE.length],
    bankCardNo: r.bankCardNo || `6222021234567890${String(100 + i).slice(-3)}`,
    accountName: r.accountName || legalName,
    payerOpenid: r.payerOpenid || `openid_seed_${r.id}`,
    policyName: r.policyName || '2026全省微小商户拓客补贴政策',
    // 退款申请信息补全
    currentAuditStatus: currentStatus,
    auditStageStatus,
    refundStatus: r.refundStatus || (currentStatus === '审核通过' ? '已退款' : '未退款'),
    refundType: r.refundType || '多鑫退款',
    // 团队退款的退款方式统一为「团队转账」（与团队退款业务口径保持一致）
    refundMethod: isTeamRefund ? '团队转账' : (r.refundMethod || '线上原路退回'),
    refundReason: r.refundReason || '商户申请退还设备押金',
    refundApplicant: r.refundApplicant || r.salesmanName,
    refundApplyTime: applyTime,
    refundAmount,
    // 审核信息补全（待审核单据允许审核人/审核时间为空）
    auditor: isPending ? r.auditor : auditor,
    auditTime: isPending ? r.auditTime : auditTime,
    auditOpinion: isPending ? r.auditOpinion : auditOpinion,
    refundTime: r.refundTime || (currentStatus === '审核通过' ? auditTime : undefined),
    approvalChain,
    // 团队垫付信息补全
    advanceTeamName: isTeamRefund ? (r.advanceTeamName || r.teamName) : r.advanceTeamName,
    advanceAmount: isTeamRefund ? (r.advanceAmount ?? r.payAmount) : r.advanceAmount,
    advanceVoucher: isTeamRefund ? (r.advanceVoucher || ADVANCE_VOUCHER_URL) : r.advanceVoucher,
    advanceReason: isTeamRefund ? (r.advanceReason || r.refundReason || '团队先行垫付，申请财务核销') : r.advanceReason,
    advancePayeeName: isTeamRefund ? (r.advancePayeeName || legalName) : r.advancePayeeName,
    advanceBankName: isTeamRefund ? (r.advanceBankName || r.bankName || BANK_CYCLE[i % BANK_CYCLE.length]) : r.advanceBankName,
    advanceBankCard: isTeamRefund ? (r.advanceBankCard || r.bankCardNo || `6222021234567890${String(100 + i).slice(-3)}`) : r.advanceBankCard,
  };
  const timePart = applyTime.replace(/[-: ]/g, '');
  return {
    ...base,
    refundOrderNo: r.refundOrderNo || `TXD${timePart.slice(0, 8)}${String(i + 1).padStart(4, '0')}`,
    refundSource: r.refundSource || REFUND_SOURCE_CYCLE[i % REFUND_SOURCE_CYCLE.length],
    refundUpdateTime: RESUBMIT_DEMO_UPDATE_TIME[r.id] || applyTime,
  };
});

// ─── 押金退款审核演示数据：7 种审核状态各 2 条，列表与详情/审批链严格一致 ────────────────
/** 演示单据的审核状态分配（顺序即列表顺序） */
const REFUND_AUDIT_DEMO_STAGES: RefundAuditStage[] = [
  '团队客服待审核', '团队客服待审核',
  '团队客服已驳回', '团队客服已驳回',
  '多鑫客服待审核', '多鑫客服待审核',
  '多鑫客服已驳回', '多鑫客服已驳回',
  '多鑫财务待审核', '多鑫财务待审核',
  '多鑫财务已通过', '多鑫财务已通过',
  '多鑫财务已驳回', '多鑫财务已驳回',
];

/**
 * 演示审批人（用户账号）：统一取当前登录账号，
 * 保证「用户账号」筛选项默认值下，7 种审核状态的演示单据全部可见。
 */
const DEMO_OPERATOR_ACCOUNT =
  (typeof localStorage !== 'undefined' && localStorage.getItem('user_name')) || 'admin';
const REFUND_DEMO_ACTORS = [DEMO_OPERATOR_ACCOUNT, DEMO_OPERATOR_ACCOUNT, DEMO_OPERATOR_ACCOUNT];

/** 演示审批意见（通过，按节点） */
const REFUND_DEMO_APPROVE_OPINIONS = [
  '团队客服核对设备已回收，同意退款。',
  '多鑫客服复核退款资料齐全，转多鑫财务审核。',
  '多鑫财务审核通过，准予退款。',
];

/** 演示驳回意见（按节点） */
const REFUND_DEMO_REJECT_OPINIONS = [
  '设备未解绑，团队客服驳回。',
  '收款银行卡与法人信息不一致，多鑫客服驳回。',
  '垫付凭证不清晰，多鑫财务驳回。',
];

/** 时间格式化（YYYY-MM-DD HH:mm:ss） */
const formatDemoTime = (date: Date): string => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
};

/** 在指定时间上增加小时数 */
const shiftDemoHours = (time: string, hours: number): string => {
  const date = new Date(time.replace(/-/g, '/'));
  date.setHours(date.getHours() + hours);
  return formatDemoTime(date);
};

/** 单条演示单据的审批链（与审核状态严格一致） */
const buildRefundDemoChain = (params: {
  applicant: string;
  applyTime: string;
  stage: RefundAuditStage;
  nodeTimes: string[];
}): RefundApprovalNode[] => {
  const { applicant, applyTime, stage, nodeTimes } = params;
  const nodeIdx = stageNodeIndex(stage);
  const rejected = isRejectedAuditStage(stage);
  const pending = isPendingAuditStage(stage);
  const actedIdx = rejected ? nodeIdx : pending ? nodeIdx - 1 : 2;

  const prevChain: RefundApprovalNode[] = [
    { title: '申请提交', operator: applicant, time: applyTime, status: '已提交' },
    ...REFUND_AUDIT_NODE_TITLES.slice(0, Math.max(actedIdx, 0)).map((title, idx) => ({
      title,
      operator: REFUND_DEMO_ACTORS[idx],
      time: nodeTimes[idx],
      status: '已通过' as const,
      opinion: REFUND_DEMO_APPROVE_OPINIONS[idx],
    })),
  ];

  return buildApprovalChain({
    refundApplicant: applicant,
    refundApplyTime: applyTime,
    prevChain,
    stage,
    operator: actedIdx >= 0 ? REFUND_DEMO_ACTORS[actedIdx] : undefined,
    time: actedIdx >= 0 ? nodeTimes[actedIdx] : undefined,
    opinion: actedIdx >= 0
      ? rejected
        ? REFUND_DEMO_REJECT_OPINIONS[nodeIdx]
        : REFUND_DEMO_APPROVE_OPINIONS[actedIdx]
      : undefined,
  });
};

/**
 * 押金退款审核演示数据：
 * - 前 14 条单据：7 种审核状态各 2 条（每种状态 1 条团队退款 + 1 条多鑫退款）
 * - 其余单据：未发起退款申请，不出现在押金退款审核列表
 */
const refundAuditDemoRecords: DeviceDepositRecordItem[] = decoratedInitialRecords.map((r, i) => {
  const stage = REFUND_AUDIT_DEMO_STAGES[i];
  if (!stage) {
    return {
      ...r,
      auditStatus: '待审核' as const,
      currentAuditStatus: '待审核' as const,
      auditStageStatus: undefined,
      approvalChain: undefined,
      // 未申请退款的单据：支付状态同步为支付成功，避免与「未退款」矛盾
      payStatus: r.payStatus === '已退款' ? ('支付成功' as const) : r.payStatus,
      refundStatus: '未退款' as const,
      refundType: undefined,
      refundMethod: undefined,
      refundReason: undefined,
      refundApplyTime: undefined,
      refundUpdateTime: undefined,
      refundApplicant: undefined,
      refundOrderNo: undefined,
      refundAmount: undefined,
      refundTime: undefined,
      auditor: undefined,
      auditorAccount: undefined,
      auditTime: undefined,
      auditOpinion: undefined,
      advanceTeamName: undefined,
      advanceAmount: undefined,
      advanceVoucher: undefined,
      advanceReason: undefined,
      advancePayeeName: undefined,
      advanceBankName: undefined,
      advanceBankCard: undefined,
    };
  }

  // 每种状态 2 条：偶数下标为团队退款，奇数下标为多鑫退款
  const isTeam = i % 2 === 0;
  const pending = isPendingAuditStage(stage);
  const rejected = isRejectedAuditStage(stage);
  const finished = isApprovedAuditStage(stage);
  const nodeIdx = stageNodeIndex(stage);
  const actedIdx = rejected ? nodeIdx : pending ? nodeIdx - 1 : 2;

  const applyTime = r.refundApplyTime || '2026-08-20 10:00:00';
  const nodeTimes = [shiftDemoHours(applyTime, 2), shiftDemoHours(applyTime, 6), shiftDemoHours(applyTime, 10)];
  const applicant = r.refundApplicant || r.salesmanName;

  return {
    ...r,
    // 退款申请信息
    refundType: isTeam ? '团队退款' : '多鑫退款',
    refundMethod: isTeam ? '团队转账' : Math.floor(i / 2) % 2 === 1 ? '多鑫转账' : '线上原路退回',
    refundReason: isTeam ? '商户合同到期退机，团队已先行垫付押金' : '商户停止经营，申请退还设备押金',
    refundApplyTime: applyTime,
    refundUpdateTime: applyTime,
    refundApplicant: applicant,
    refundAmount: r.payAmount,
    // 团队退款（团队转账）垫付信息
    advanceTeamName: isTeam ? r.teamName : undefined,
    advanceAmount: isTeam ? r.payAmount : undefined,
    advanceVoucher: isTeam ? ADVANCE_VOUCHER_URL : undefined,
    advanceReason: isTeam ? '团队先行垫付押金，申请多鑫财务核销' : undefined,
    advancePayeeName: isTeam ? r.legalPersonName : undefined,
    advanceBankName: isTeam ? r.bankName : undefined,
    advanceBankCard: isTeam ? r.bankCardNo : undefined,
    // 审核状态（列表 / 详情 / 审批链一致）
    auditStageStatus: stage,
    auditStatus: pending ? ('待审核' as const) : finished ? ('审核通过' as const) : ('审核驳回' as const),
    currentAuditStatus: pending ? ('待审核' as const) : finished ? ('审核通过' as const) : ('审核驳回' as const),
    refundStatus: finished ? ('已退款' as const) : ('未退款' as const),
    payStatus: finished ? ('已退款' as const) : ('支付成功' as const),
    refundTime: finished ? nodeTimes[2] : undefined,
    auditor: actedIdx >= 0 ? REFUND_DEMO_ACTORS[actedIdx] : undefined,
    auditorAccount: actedIdx >= 0 ? REFUND_DEMO_ACTORS[actedIdx] : undefined,
    auditTime: actedIdx >= 0 ? nodeTimes[actedIdx] : undefined,
    auditOpinion: actedIdx >= 0
      ? rejected
        ? REFUND_DEMO_REJECT_OPINIONS[nodeIdx]
        : REFUND_DEMO_APPROVE_OPINIONS[actedIdx]
      : undefined,
    approvalChain: buildRefundDemoChain({ applicant, applyTime, stage, nodeTimes }),
  };
});

/** 生成退款订单号：TXD + 时间戳 + 4 位随机序号 */
const buildRefundOrderNo = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `TXD${stamp}${String(Math.floor(Math.random() * 9000) + 1000)}`;
};

export const useDeviceDepositStore = create<DeviceDepositState>()(
  persist(
    (set, get) => ({
      records: refundAuditDemoRecords,

      applyRefund: (id, payload) => {
        const { records } = get();
        const target = records.find((r) => r.id === id);
        if (!target) {
          return { success: false, message: '未找到该笔押金记录！' };
        }
        if (target.refundStatus === '已退款') {
          return { success: false, message: '该记录已完成退款，不可重复申请！' };
        }
        if ((target.currentAuditStatus ?? target.auditStatus) === '待审核') {
          return { success: false, message: '该记录当前处于退款待审核状态，不可重复申请！' };
        }

        const reason = payload.refundReason.trim();
        if (reason.length < 5) {
          return { success: false, message: '退款原因字数必须不少于5个字！' };
        }

        const isTeamAdvance = payload.refundType === '团队退款';
        const isOffline = payload.refundMethod === '多鑫转账' || payload.refundMethod === '团队转账';

        // 多鑫退款且为多鑫转账校验
        if (!isTeamAdvance && isOffline) {
          if (!payload.accountName || !payload.accountName.trim()) {
            return { success: false, message: '线下转账请填写收款账户名！' };
          }
          if (payload.accountName.trim() !== target.legalPersonName.trim()) {
            return {
              success: false,
              message: `收款账户名【${payload.accountName.trim()}】与商户法人/结算人名称【${target.legalPersonName}】不一致，无法提交！`,
            };
          }
          if (!payload.bankName || !payload.bankName.trim()) {
            return { success: false, message: '线下转账请填写开户银行！' };
          }
          if (!payload.bankCardNo || !payload.bankCardNo.trim()) {
            return { success: false, message: '线下转账请填写银行卡号！' };
          }
          if (!payload.contactPhone || !payload.contactPhone.trim()) {
            return { success: false, message: '线下转账请填写联系电话！' };
          }
        }

        // 团队退款校验 (团队退款打款结算账户已删除，仅校验垫付信息)
        if (isTeamAdvance) {
          if (!payload.advanceTeamName || !payload.advanceTeamName.trim()) {
            return { success: false, message: '团队退款请指定垫付团队名称！' };
          }
          if (!payload.advanceAmount || payload.advanceAmount <= 0) {
            return { success: false, message: '团队退款金额必须大于0元！' };
          }
          if (payload.advanceAmount > target.payAmount) {
            return { success: false, message: `垫付金额不可大于押金缴纳金额（¥${target.payAmount.toFixed(2)}）！` };
          }
          if (!payload.advanceVoucher) {
            return { success: false, message: '团队退款必须上传垫付凭证！' };
          }
        }

        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const resolvedMethod: RefundMethodOption = isTeamAdvance
          ? '团队转账'
          : payload.refundMethod;

        const resolvedType: RefundTypeOption = isTeamAdvance
          ? '团队退款'
          : payload.refundType === '常规退款'
          ? '多鑫退款'
          : payload.refundType;

        // 押金退款设置：关闭「多鑫客服人工审核」时，系统自动完成客服审核环节（提交即审核通过）
        const manualAudit = useDepositRefundSettingsStore.getState().isManualAuditByCs();
        // 人工审核：自「团队客服待审核」逐级流转；关闭人工审核：系统自动走完三级审批
        const startStage: RefundAuditStage = manualAudit ? '团队客服待审核' : '多鑫财务已通过';
        const applicantName = payload.applicant || '当前操作人';
        const autoAuditOpinion = '已关闭多鑫客服人工审核，系统自动完成审核环节。';

        const updatedRecords = records.map((r) => {
          if (r.id === id) {
            const applyTime = r.refundApplyTime || now;
            return {
              ...r,
              refundType: resolvedType,
              refundMethod: resolvedMethod,
              refundReason: reason,
              // 首次申请：申请时间=当前时间；驳回后再次提交：保留首次申请时间
              refundApplyTime: applyTime,
              // 更新时间：每次提交都刷新（首次=申请时间，再次提交=最新提交时间）
              refundUpdateTime: now,
              refundApplicant: applicantName,
              refundOrderNo: r.refundOrderNo || buildRefundOrderNo(),
              refundSource: payload.source || r.refundSource || '多鑫客服',
              // 当前审核状态 = 最新一轮；auditStatus 保留上一轮审核结果作为历史留档
              currentAuditStatus: manualAudit ? ('待审核' as const) : ('审核通过' as const),
              // 重新提交：审核阶段回退到起点，审批链按新阶段重建（不保留上一轮驳回记录）
              auditStageStatus: startStage,
              approvalChain: buildApprovalChain({
                refundApplicant: applicantName,
                refundApplyTime: applyTime,
                stage: startStage,
                operator: manualAudit ? undefined : '系统自动',
                time: manualAudit ? undefined : now,
                opinion: manualAudit ? undefined : autoAuditOpinion,
                fallbackOperator: manualAudit ? undefined : '系统自动',
                fallbackTime: manualAudit ? undefined : now,
                fallbackOpinion: manualAudit ? undefined : autoAuditOpinion,
              }),
              ...(manualAudit
                ? {}
                : {
                    auditStatus: '审核通过' as const,
                    refundStatus: '已退款' as const,
                    auditor: '系统自动',
                    auditTime: now,
                    auditOpinion: autoAuditOpinion,
                    refundTime: now,
                  }),
              // 多鑫转账信息 (常规多鑫退款有效，团队退款不填)
              bankName: isTeamAdvance ? undefined : payload.bankName,
              bankCardNo: isTeamAdvance ? undefined : payload.bankCardNo,
              accountName: isTeamAdvance ? undefined : payload.accountName,
              contactPhone: isTeamAdvance ? undefined : payload.contactPhone,
              // 团队退款信息
              advanceTeamName: isTeamAdvance ? payload.advanceTeamName : undefined,
              advanceAmount: isTeamAdvance ? payload.advanceAmount : undefined,
              advanceVoucher: isTeamAdvance ? payload.advanceVoucher : undefined,
              advanceReason: isTeamAdvance ? (payload.advanceReason || reason) : undefined,
              // 关键需求：如果是团队退款，则退款金额=团队退款金额
              refundAmount: isTeamAdvance ? payload.advanceAmount : target.payAmount,
            };
          }
          return r;
        });

        set({ records: updatedRecords });
        return {
          success: true,
          message: manualAudit
            ? `${isTeamAdvance ? '团队退款' : '多鑫退款'}申请已提交，待团队客服审核！`
            : `${isTeamAdvance ? '团队退款' : '多鑫退款'}申请已提交，该类型已关闭人工审核，系统已自动通过！`,
        };
      },

      // 审核通过（按当前审核阶段逐级流转：团队客服 → 多鑫客服 → 多鑫财务）
      approveRefund: (id, auditor, opinion) => {
        const { records } = get();
        const target = records.find((r) => r.id === id);
        if (!target) {
          return { success: false, message: '未找到该笔退款单据！' };
        }

        const currentStage = getAuditStage(target);
        if (!isPendingAuditStage(currentStage)) {
          return { success: false, message: '该单据当前不在待审核环节，不可重复操作！' };
        }

        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const nextStage = nextStageOnApprove(currentStage);
        const isFinal = isApprovedAuditStage(nextStage);
        const stageTitle = stageNodeTitle(currentStage);
        const refundAmt = target.refundType === '团队退款' && target.advanceAmount ? target.advanceAmount : target.payAmount;
        const auditOpinionText =
          (opinion || '').trim() || (isFinal ? '审核通过，准予退款。' : `${stageTitle}通过，同意流转下一环节。`);

        const updated = records.map((r) => {
          if (r.id === id) {
            return {
              ...r,
              // 财务终审通过前，当前审核状态仍为「待审核」
              currentAuditStatus: isFinal ? ('审核通过' as const) : ('待审核' as const),
              auditStageStatus: nextStage,
              approvalChain: buildApprovalChain({
                refundApplicant: r.refundApplicant,
                refundApplyTime: r.refundApplyTime,
                prevChain: r.approvalChain,
                stage: nextStage,
                operator: auditor,
                time: now,
                opinion: auditOpinionText,
              }),
              ...(isFinal
                ? {
                    auditStatus: '审核通过' as const,
                    refundStatus: '已退款' as const,
                    refundAmount: refundAmt,
                    refundTime: now,
                  }
                : {}),
              auditor,
              auditorAccount: auditor,
              auditTime: now,
              auditOpinion: auditOpinionText,
            };
          }
          return r;
        });

        set({ records: updated });
        return {
          success: true,
          message: isFinal
            ? `退款单据 [${id}] 财务审核通过，已完成退款处理！`
            : `退款单据 [${id}] ${stageTitle}已通过，已流转至【${nextStage}】！`,
        };
      },

      // 审核驳回（停留在当前节点对应的「已驳回」阶段）
      rejectRefund: (id, auditor, opinion) => {
        const { records } = get();
        const target = records.find((r) => r.id === id);
        if (!target) {
          return { success: false, message: '未找到该笔退款单据！' };
        }

        const currentStage = getAuditStage(target);
        if (!isPendingAuditStage(currentStage)) {
          return { success: false, message: '该单据当前不在待审核环节，不可重复操作！' };
        }
        if (!opinion || !opinion.trim()) {
          return { success: false, message: '审核驳回必须填写驳回原因！' };
        }

        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const nextStage = nextStageOnReject(currentStage);
        const stageTitle = stageNodeTitle(currentStage);
        const rejectOpinion = opinion.trim();

        const updated = records.map((r) => {
          if (r.id === id) {
            return {
              ...r,
              auditStatus: '审核驳回' as const,
              currentAuditStatus: '审核驳回' as const,
              refundStatus: '未退款' as const,
              auditStageStatus: nextStage,
              approvalChain: buildApprovalChain({
                refundApplicant: r.refundApplicant,
                refundApplyTime: r.refundApplyTime,
                prevChain: r.approvalChain,
                stage: nextStage,
                operator: auditor,
                time: now,
                opinion: rejectOpinion,
              }),
              auditor,
              auditorAccount: auditor,
              auditTime: now,
              auditOpinion: rejectOpinion,
            };
          }
          return r;
        });

        set({ records: updated });
        return { success: true, message: `退款单据 [${id}] 已被【${stageTitle}】驳回！` };
      },

      // 批量审核通过（逐单按自身阶段流转）
      batchApproveRefund: (ids, auditor, opinion) => {
        const { records } = get();
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        let approvedCount = 0;
        let completedCount = 0;

        const updated = records.map((r) => {
          if (!ids.includes(r.id)) return r;
          const currentStage = getAuditStage(r);
          if (!isPendingAuditStage(currentStage)) return r;

          approvedCount++;
          const nextStage = nextStageOnApprove(currentStage);
          const isFinal = isApprovedAuditStage(nextStage);
          if (isFinal) completedCount++;

          const stageTitle = stageNodeTitle(currentStage);
          const auditOpinionText =
            (opinion || '').trim() || (isFinal ? '批量审核通过，准予退款。' : `${stageTitle}批量通过，同意流转下一环节。`);
          const refundAmt = r.refundType === '团队退款' && r.advanceAmount ? r.advanceAmount : r.payAmount;

          return {
            ...r,
            currentAuditStatus: isFinal ? ('审核通过' as const) : ('待审核' as const),
            auditStageStatus: nextStage,
            approvalChain: buildApprovalChain({
              refundApplicant: r.refundApplicant,
              refundApplyTime: r.refundApplyTime,
              prevChain: r.approvalChain,
              stage: nextStage,
              operator: auditor,
              time: now,
              opinion: auditOpinionText,
            }),
            ...(isFinal
              ? {
                  auditStatus: '审核通过' as const,
                  refundStatus: '已退款' as const,
                  refundAmount: refundAmt,
                  refundTime: now,
                }
              : {}),
            auditor,
            auditorAccount: auditor,
            auditTime: now,
            auditOpinion: auditOpinionText,
          };
        });

        set({ records: updated });
        return { approvedCount, completedCount };
      },

      // 批量审核驳回（逐单按自身阶段驳回）
      batchRejectRefund: (ids, auditor, opinion) => {
        const { records } = get();
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const rejectOpinion = (opinion || '').trim() || '批量审核驳回。';
        let rejectedCount = 0;

        const updated = records.map((r) => {
          if (!ids.includes(r.id)) return r;
          const currentStage = getAuditStage(r);
          if (!isPendingAuditStage(currentStage)) return r;

          rejectedCount++;
          const nextStage = nextStageOnReject(currentStage);

          return {
            ...r,
            auditStatus: '审核驳回' as const,
            currentAuditStatus: '审核驳回' as const,
            refundStatus: '未退款' as const,
            auditStageStatus: nextStage,
            approvalChain: buildApprovalChain({
              refundApplicant: r.refundApplicant,
              refundApplyTime: r.refundApplyTime,
              prevChain: r.approvalChain,
              stage: nextStage,
              operator: auditor,
              time: now,
              opinion: rejectOpinion,
            }),
            auditor,
            auditorAccount: auditor,
            auditTime: now,
            auditOpinion: rejectOpinion,
          };
        });

        set({ records: updated });
        return { rejectedCount };
      },

      // 由「导入清除商户-一键申请退费」联动写入
      addRefundRecords: (items) => {
        if (!items.length) return;
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const startStage: RefundAuditStage = '团队客服待审核';
        const records = items.map((it, i) => {
          const applyTime = it.refundApplyTime || now;
          return {
            ...it,
            currentAuditStatus: '待审核' as const,
            auditStageStatus: startStage,
            refundApplyTime: applyTime,
            approvalChain: buildApprovalChain({
              refundApplicant: it.refundApplicant,
              refundApplyTime: applyTime,
              stage: startStage,
            }),
            id: `DDR-CLEAR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}${i}`,
          };
        });
        set((state) => ({ records: [...records, ...state.records] }));
      },

      // 统计计算规则
      calculateStatistics: (recordsList: DeviceDepositRecordItem[]) => {
        const statsHelper = (channel: string) => {
          const paySuccessNonRefunded = recordsList.filter(
            (r) => r.payChannel === channel && r.payStatus === '支付成功' && r.refundStatus !== '已退款'
          );
          const payCount = paySuccessNonRefunded.length;
          const payAmount = paySuccessNonRefunded.reduce((sum, r) => sum + r.payAmount, 0);

          const refundSuccess = recordsList.filter(
            (r) => r.payChannel === channel && r.refundStatus === '已退款'
          );
          const refundCount = refundSuccess.length;
          const refundAmount = refundSuccess.reduce((sum, r) => sum + (r.refundAmount || r.payAmount), 0);

          return { payCount, payAmount, refundCount, refundAmount };
        };

        const yisheng = statsHelper('易生通道');
        const guotong = statsHelper('国通通道');
        const changjie = statsHelper('畅捷通道');

        const totalPayCount =
          yisheng.payCount + yisheng.refundCount +
          guotong.payCount + guotong.refundCount +
          changjie.payCount + changjie.refundCount;

        const totalPayAmount =
          yisheng.payAmount + yisheng.refundAmount +
          guotong.payAmount + guotong.refundAmount +
          changjie.payAmount + changjie.refundAmount;

        const totalRefundCount = yisheng.refundCount + guotong.refundCount + changjie.refundCount;
        const totalRefundAmount = yisheng.refundAmount + guotong.refundAmount + changjie.refundAmount;

        return {
          yisheng,
          guotong,
          changjie,
          total: {
            payCount: totalPayCount,
            payAmount: totalPayAmount,
            refundCount: totalRefundCount,
            refundAmount: totalRefundAmount,
          },
        };
      },
    }),
    {
      // v18：押金退款审核改为「团队客服 → 多鑫客服 → 多鑫财务」三级流转，7 种审核状态各 2 条演示数据
      name: 'dxcl_device_deposit_records_storage_v18',
    }
  )
);
