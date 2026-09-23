import { create } from 'zustand';

export interface BankAccountInfo {
  bankName: string; // 开户银行
  bankCardNo: string; // 银行卡号
  accountName: string; // 账户名
  contactPhone: string; // 账户联系人/手机号
}

export interface RefundRecord {
  id: string; // 流水号
  type: 'service' | 'app' | 'valueadd'; // 退款类别
  auditStatus: 'pending' | 'approved' | 'rejected'; // 审核状态
  refundStatus: 'pending' | 'refunding' | 'success' | 'failed'; // 退款状态
  refundMethod: 'online' | 'offline'; // 线上退款 | 线下退款
  refundType?: 'full' | 'partial'; // 全额退款 | 部分退款
  source: 'merchant' | 'operations' | 'system'; // 录入源
  applicant: string; // 申请人
  applyTime: string; // 申请时间
  auditor?: string; // 审核人
  auditTime?: string; // 审核时间
  deviceNo: string; // 机具号 / 机构商户号
  deviceType: string; // 机具类型 / 应用名称
  businessType?: string; // 业务类型：机具、应用
  merchantNo: string; // 商户号
  nickname: string; // 昵称
  merchantName: string; // 商户名称
  merchantPhone: string; // 商户手机号

  // 新增/替换组织团队字段
  branchOffice: string; // 所属分公司
  opsCenter: string; // 所属运营中心
  teamName: string; // 所属团队

  partnerAccount: string; // 所属鑫战友账号
  partnerName: string; // 所属鑫战友名称
  policy?: string; // 所属政策
  amount: number; // 申请退款金额
  originalAmount?: number; // 商品售价/原始订单金额
  remark: string; // 备注
  auditOpinion?: string; // 审核意见
  
  // 线下退款银行卡资料
  bankInfo?: BankAccountInfo;

  // 订单与支付参数
  refundTime?: string; // 退款时间
  refundAccount?: string; // 退款账户
  refundReason?: string; // 退款原因
  refundFailReason?: string; // 退款失败原因
  payChannel?: string; // 支付通道
  payTime?: string; // 支付时间
  payAmount?: number; // 支付金额
  payStatus?: string; // 支付状态
  refundOrderNo?: string; // 退款订单号
}

interface RefundState {
  records: RefundRecord[];
  addRefundRecord: (record: Omit<RefundRecord, 'id' | 'auditStatus' | 'refundStatus' | 'applyTime'>) => void;
  approveRefund: (id: string, auditor: string, opinion?: string) => void;
  rejectRefund: (id: string, auditor: string, opinion?: string) => void;
  batchApproveRefund: (ids: string[], auditor: string) => { approvedCount: number; skippedOfflineCount: number };
  batchRejectRefund: (ids: string[], auditor: string) => { rejectedCount: number; skippedOfflineCount: number };
}

const initialRecords: RefundRecord[] = [
  // 1. 押金退款审核 (service)
  {
    id: 'REF-SRV-001',
    type: 'service',
    auditStatus: 'pending',
    refundStatus: 'pending',
    refundMethod: 'online',
    refundType: 'full',
    source: 'merchant',
    applicant: '张明峰',
    applyTime: '2026-07-09 10:24:00',
    deviceNo: 'POS88902112',
    deviceType: '电签POS',
    businessType: '机具',
    merchantNo: 'M0018762',
    nickname: '粤食悦味老板',
    merchantName: '广州市粤食悦味餐饮有限公司',
    merchantPhone: '13800138000',
    branchOffice: '广东分公司',
    opsCenter: '深圳运营中心',
    teamName: '华南先锋团队',
    partnerAccount: 'partner_sz01',
    partnerName: '深圳鑫战友科技',
    amount: 199.00,
    originalAmount: 199.00,
    remark: '商户激活机具后已满交易额，申请退还押金服务费。',
    refundReason: '商户达标自动申请退押金',
    payChannel: '微信支付',
    payTime: '2026-07-08 09:12:30',
    payAmount: 199.00,
    payStatus: '待退款',
    refundOrderNo: 'TXD202607090011'
  },

  // 2. 智慧经营退款 (app)
  {
    id: 'REF-APP-001',
    type: 'app',
    auditStatus: 'pending',
    refundStatus: 'pending',
    refundMethod: 'online',
    refundType: 'full',
    source: 'merchant',
    applicant: '王大壮',
    applyTime: '2026-07-09 09:15:00',
    deviceNo: '8093872190453678',
    deviceType: '餐饮SaaS高级版',
    merchantNo: 'M0015523',
    nickname: '大壮五金',
    merchantName: '大庆市萨尔图区大壮五金建材行',
    merchantPhone: '15045678901',
    branchOffice: '黑龙江分公司',
    opsCenter: '哈尔滨运营中心',
    teamName: '黑龙江鑫战友分销团队',
    partnerAccount: 'partner_hlj02',
    partnerName: '黑龙江分销商',
    amount: 360.00,
    originalAmount: 360.00,
    remark: '购买了智能收银Pro软件年包，商户申请7天无理由退款。',
    refundReason: '7天无理由退款',
    payChannel: '支付宝',
    payTime: '2026-07-08 16:30:00',
    payAmount: 360.00,
    payStatus: '待退款',
    refundOrderNo: 'TXD202607090022'
  },
  {
    id: 'REF-APP-002',
    type: 'app',
    auditStatus: 'approved',
    refundStatus: 'refunding',
    refundMethod: 'offline',
    refundType: 'partial',
    source: 'merchant',
    applicant: '周美玲',
    applyTime: '2026-07-08 17:00:00',
    auditor: '钱财务',
    auditTime: '2026-07-09 08:30:00',
    deviceNo: '8095163908472513',
    deviceType: '会员营销系统',
    merchantNo: 'M0077889',
    nickname: '玲玲美甲店',
    merchantName: '武汉市玲玲美甲沙龙',
    merchantPhone: '13612345678',
    branchOffice: '湖北分公司',
    opsCenter: '武汉运营中心',
    teamName: '华中战友联盟',
    partnerAccount: 'partner_wh01',
    partnerName: '武汉市鑫伙伴联盟',
    amount: 300.00,
    originalAmount: 599.00,
    remark: '商户订单支付超过180天，申请线下退款至法人银行卡账户。',
    auditOpinion: '核对线下卡号无误，同意部分退款。',
    bankInfo: {
      bankName: '招商银行武汉光谷支行',
      bankCardNo: '6214830199882211',
      accountName: '周美玲',
      contactPhone: '13612345678',
    },
    refundTime: '2026-07-09 08:35:00',
    refundAccount: '招商银行 (周美玲)',
    refundReason: '订单超180天线下部分退款',
    payChannel: '微信支付',
    payTime: '2025-12-01 15:45:00',
    payAmount: 599.00,
    payStatus: '退款中',
    refundOrderNo: 'TXD202607080112'
  },
  {
    id: 'REF-APP-003',
    type: 'app',
    auditStatus: 'pending',
    refundStatus: 'pending',
    refundMethod: 'offline',
    refundType: 'partial',
    source: 'operations',
    applicant: '客服张丽',
    applyTime: '2026-07-09 13:05:00',
    deviceNo: '8097632904581724',
    deviceType: '库存管家SaaS',
    merchantNo: 'M0098273',
    nickname: '绿野鲜踪',
    merchantName: '南京绿野鲜踪生鲜超市',
    merchantPhone: '18999008877',
    branchOffice: '江苏分公司',
    opsCenter: '南京运营中心',
    teamName: '金陵战友精英队',
    partnerAccount: 'partner_js02',
    partnerName: '江苏分销总代理',
    amount: 600.00,
    originalAmount: 1200.00,
    remark: '系统升级故障补偿，经协商部分退还600元至指定对公卡账户。',
    bankInfo: {
      bankName: '中国工商银行南京新街口支行',
      bankCardNo: '6222020200119988',
      accountName: '南京绿野鲜踪生鲜超市有限公司',
      contactPhone: '18999008877',
    },
    refundTime: '',
    refundAccount: '',
    refundReason: '系统故障补偿部分线下退款',
    payChannel: '银行汇款',
    payTime: '2025-10-01 10:00:00',
    payAmount: 1200.00,
    payStatus: '待退款',
    refundOrderNo: 'TXD202607090401'
  },
  {
    id: 'REF-APP-004',
    type: 'app',
    auditStatus: 'approved',
    refundStatus: 'failed',
    refundMethod: 'online',
    refundType: 'full',
    source: 'merchant',
    applicant: '王大壮',
    applyTime: '2026-07-09 09:15:00',
    auditor: '钱财务',
    auditTime: '2026-07-09 10:00:00',
    deviceNo: 'ORD-20260709-005',
    deviceType: '餐饮SaaS高级版',
    merchantNo: 'M0015523',
    nickname: '大壮五金',
    merchantName: '大庆市萨尔图区大壮五金建材行',
    merchantPhone: '15045678901',
    branchOffice: '黑龙江分公司',
    opsCenter: '哈尔滨运营中心',
    teamName: '黑龙江鑫战友分销团队',
    partnerAccount: 'partner_hlj02',
    partnerName: '黑龙江分销商',
    amount: 360.00,
    originalAmount: 360.00,
    remark: '商户申请7天无理由退款。',
    auditOpinion: '审核通过，已提交通道原路退款',
    refundTime: '2026-07-09 10:05:00',
    refundAccount: '微信支付 (原路退回)',
    refundReason: '7天无理由退款',
    refundFailReason: '商户原付款银行卡状态异常（挂失/冻结），微信原路退款被发卡行拒绝',
    payChannel: '微信支付',
    payTime: '2026-07-08 16:30:00',
    payAmount: 360.00,
    payStatus: '退款失败',
    refundOrderNo: 'TXD202607090099'
  }
];

export const useRefundStore = create<RefundState>((set) => ({
  records: initialRecords,

  addRefundRecord: (newRec) => {
    const id = `REF-APP-${Date.now().toString().slice(-6)}`;
    const now = new Date().toLocaleString();
    const record: RefundRecord = {
      ...newRec,
      id,
      auditStatus: 'pending',
      refundStatus: 'pending',
      applyTime: now,
    };

    set((state) => ({
      records: [record, ...state.records],
    }));
  },

  approveRefund: (id, auditor, opinion) => set((state) => ({
    records: state.records.map((rec) =>
      rec.id === id
        ? {
            ...rec,
            auditStatus: 'approved',
            refundStatus: rec.refundMethod === 'offline' ? 'success' : 'refunding',
            auditor,
            auditTime: new Date().toLocaleString(),
            refundTime: new Date().toLocaleString(),
            auditOpinion: opinion || '审核通过',
          }
        : rec
    )
  })),

  rejectRefund: (id, auditor, opinion) => set((state) => ({
    records: state.records.map((rec) =>
      rec.id === id
        ? {
            ...rec,
            auditStatus: 'rejected',
            refundStatus: 'failed',
            auditor,
            auditTime: new Date().toLocaleString(),
            auditOpinion: opinion || '审核拒绝',
          }
        : rec
    )
  })),

  // 批量通过：限制仅支持线上退款（即 refundMethod === 'online'）
  batchApproveRefund: (ids, auditor) => {
    let approvedCount = 0;
    let skippedOfflineCount = 0;

    set((state) => {
      const newRecords = state.records.map((rec) => {
        if (ids.includes(rec.id) && rec.auditStatus === 'pending') {
          if (rec.refundMethod === 'offline') {
            skippedOfflineCount++;
            return rec; // 跳过线下退款记录
          } else {
            approvedCount++;
            return {
              ...rec,
              auditStatus: 'approved' as const,
              refundStatus: 'refunding' as const,
              auditor,
              auditTime: new Date().toLocaleString(),
              refundTime: new Date().toLocaleString(),
              auditOpinion: '批量审核通过(线上退款)',
            };
          }
        }
        return rec;
      });

      return { records: newRecords };
    });

    return { approvedCount, skippedOfflineCount };
  },

  // 批量拒绝
  batchRejectRefund: (ids, auditor) => {
    let rejectedCount = 0;
    let skippedOfflineCount = 0;

    set((state) => {
      const newRecords = state.records.map((rec) => {
        if (ids.includes(rec.id) && rec.auditStatus === 'pending') {
          if (rec.refundMethod === 'offline') {
            skippedOfflineCount++;
            return rec;
          } else {
            rejectedCount++;
            return {
              ...rec,
              auditStatus: 'rejected' as const,
              refundStatus: 'failed' as const,
              auditor,
              auditTime: new Date().toLocaleString(),
              auditOpinion: '批量审核拒绝(线上退款)',
            };
          }
        }
        return rec;
      });

      return { records: newRecords };
    });

    return { rejectedCount, skippedOfflineCount };
  },
}));
