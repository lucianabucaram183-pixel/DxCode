import { create } from 'zustand';

// ─── Interfaces ─────────────────────────────────────────────────────────────
export interface HardwareItem {
  name: string;
  price?: number;
  stock?: number;
  status?: 'included' | 'optional';
  description?: string;
  image?: string;
  quantity?: number;
}

export interface SoftwareItem {
  name: string;
  status: 'included' | 'optional';
}

export interface ServiceItem {
  name: string;
  priceDesc: number;
  stock: number;
  status: 'optional';
  description?: string;
  teamProfitAmount?: number;
  quantity?: number;
}

export interface FeatureItem {
  title: string;
  description: string;
}

export interface PricingItem {
  item: string;
  price: string;
  cycle: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface AppData {
  id: string;
  name: string;
  type: 'all' | 'app' | 'device';
  badge: '热销' | '推荐' | '新品';
  subtitle: string;
  description: string;
  tags: string[];
  rating: number;
  userCount: number;
  price: number;
  originalPrice: number;
  basePrice?: number;
  priceNote?: string;
  status: 'published' | 'draft' | 'offline';
  hasServices: boolean;
  hasHardware?: boolean;
  hardware: HardwareItem[];
  software: SoftwareItem[];
  services: ServiceItem[];
  features: FeatureItem[];
  pricing: PricingItem[];
  faq: FaqItem[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  teamProfitAmount?: number;
}

export interface SalesmanReward {
  id: string; // 变更记录编号 / 序号
  appName: string; // 商品名称
  price: number; // 商品金额
  purchaseDate: string; // 购买日期 (YYYY-MM-DD)
  merchantName: string; // 商户名称
  merchantBizName: string; // 商户经营名称
  merchantNo: string; // 聚合商户号
  merchantRegion?: string; // 商户区域
  merchantContact?: string; // 商户联系方式
  merchantAddress?: string; // 商户地址
  salesmanName: string; // 业务员姓名
  salesmanAccount: string; // 业务员账号 (手机号)
  branchName: string; // 所属分公司
  opsCenterName: string; // 所属运营中心
  teamName: string; // 所属团队
  changeTime: string; // 变更时间 (YYYY-MM-DD HH:mm:ss)
  amount: number; // 金额（元）
  changeType: '发放' | '扣除'; // 变更类型
  settleStatus?: 'settled' | 'pending' | 'allocated' | 'deducted';
  salesmanPhone?: string;
  rewardAmount?: number;
  activationTime?: string;
  orgMerchantNo?: string;
}

export interface OrderRefundItem {
  id: string; // 退款记录编号 / 流水号
  refundAmount: number; // 退款金额
  refundTime: string; // 退款时间
  remainingRefundable: number; // 剩余可退款金额
  refundType: '部分退款' | '全额退款'; // 部分退款 / 全额退款
  refundMethod: '原路退款' | '线下退款'; // 退的方式：原路退款 / 线下退款
  remark?: string; // 退款原因/备注
  auditStatus?: '待审核' | '审核通过' | '审核拒绝'; // 审核状态
  refundStatus?: '待退款' | '退款中' | '退款成功' | '退款失败'; // 退款状态
  refundFailReason?: string; // 退款失败原因
}

export interface ActivationRecord {
  id: string; // 商品订单号
  merchantName: string; // 商户名称
  merchantNo: string; // 聚合商户号
  institutionMerchantNo?: string; // 机构商户号 (新增)
  thirdPartyOrderNo?: string; // 三方订单号
  legalPerson?: string; // 商户法人
  settlePerson?: string; // 商户结算人
  salesmanName: string; // 业务员姓名
  salesmanPhone: string; // 业务员账号
  branchName: string; // 所属分公司
  opsCenterName: string; // 所属运营中心
  teamName: string; // 所属团队
  merchantRegion?: string; // 商户区域
  merchantContact?: string; // 商户联系方式（团队侧查看脱敏，平台侧查看明文）
  payOrderNo: string; // 支付单号
  payChannel: '国通' | '国通-GY' | '易生'; // 支付渠道
  payMethod: '微信' | '支付宝'; // 支付方式
  payStatus: '待支付' | '支付中' | '支付成功' | '支付失败'; // 支付状态
  invoiceStatus: '已开票' | '未开票' | '已红冲'; // 开票状态
  appName: string; // 商品名称
  paidAmount: number; // 商品金额 / 实付金额
  refundedAmount: number; // 已退款金额
  paymentTime?: string; // 支付时间 (新增)
  activationTime: string; // 开通时间 / 购买时间
  expiryTime?: string;
  status: 'normal' | 'expired' | 'cancelled';
  formalServiceOpened?: boolean; // 是否已开通正式服务（true=已开通，false=未开通）
  auditStatus?: '待审核' | '审核通过' | '审核拒绝'; // 订单退款审核状态
  refundStatus?: '待退款' | '退款中' | '退款成功' | '退款失败'; // 订单退款状态
  refundFailReason?: string; // 退款失败原因
  refundReason?: string;
  refundRecords?: OrderRefundItem[]; // 退款记录列表 (多次退款/全额退款明细)
}

// ─── Initial Mock Data ───────────────────────────────────────────────────────
const initialApps: AppData[] = [
  {
    id: 'APP-20260713-001',
    name: '智能收银掌柜 Pro',
    type: 'all',
    badge: '推荐',
    subtitle: '一站式智能门店收银管理系统，支持多端数据同步与自动对账',
    description: '专为零售、餐饮、便利店设计的一站式门店收银系统。深度支持收银对账、多终端数据同步、实时进销存管理、以及数字化会员积分运营。',
    tags: ['多鑫创联', '餐饮', '软硬件组合'],
    rating: 4.9,
    userCount: 100000,
    price: 299,
    basePrice: 299,
    originalPrice: 599,
    status: 'published',
    hasServices: true,
    hasHardware: true,
    hardware: [
      { name: '官方无线蓝牙热敏小票机', price: 159, stock: 99, status: 'optional', description: '蓝牙直连，58mm热敏纸', quantity: 1 },
    ],
    software: [{ name: '收银系统 Pro 版授权', status: 'included' }],
    services: [{ name: '多店连锁管理插件', priceDesc: 99, stock: 128, status: 'optional', description: '多店集中管理', teamProfitAmount: 20, quantity: 1 }],
    features: [],
    pricing: [],
    faq: [],
    createdAt: '2026-07-09 10:00:00',
    updatedAt: '2026-07-09 10:00:00',
    publishedAt: '2026-07-09',
    teamProfitAmount: 50
  },
  {
    id: 'APP-20260713-002',
    name: '智能扫码对账助手',
    type: 'app',
    badge: '热销',
    subtitle: '流水极速对账，资金日结清算，支持异常交易自动预警',
    description: '专为高频交易商户打造的云端智能对账助手。支持多通道流水合并对账，提供每日清算流水差异报表。',
    tags: ['多鑫创联', '软件产品'],
    rating: 4.8,
    userCount: 50000,
    price: 199,
    basePrice: 199,
    originalPrice: 399,
    status: 'published',
    hasServices: true,
    hasHardware: false,
    hardware: [],
    software: [],
    services: [{ name: '数电发票一键自动开票', priceDesc: 199, stock: 200, status: 'optional', teamProfitAmount: 40, quantity: 1 }],
    features: [],
    pricing: [],
    faq: [],
    createdAt: '2026-07-09 11:00:00',
    updatedAt: '2026-07-09 11:00:00',
    publishedAt: '2026-07-09',
    teamProfitAmount: 30
  }
];

const initialRewards: SalesmanReward[] = [
  {
    id: 'TRP-20260625-001',
    appName: '智能收银掌柜 Pro',
    price: 299.00,
    purchaseDate: '2026-06-25',
    merchantName: '快乐柠檬加盟店',
    merchantBizName: '快乐柠檬（深圳南山店）',
    merchantNo: '3732832837238328',
    merchantRegion: '深圳市-南山区',
    merchantContact: '0755-88665512',
    merchantAddress: '广东省深圳市南山区科技园南路 18 号 1 层 102 铺',
    salesmanName: '张伟',
    salesmanAccount: '13812345678',
    branchName: '华东分公司',
    opsCenterName: '上海运营中心',
    teamName: '战狼队',
    changeTime: '2026-06-25 14:20:00',
    amount: 50.00,
    changeType: '发放',
    settleStatus: 'settled',
  },
  {
    id: 'TRP-20260628-002',
    appName: '智能收银掌柜 Pro',
    price: 299.00,
    purchaseDate: '2026-06-28',
    merchantName: '老北京炸酱面馆',
    merchantBizName: '老北京炸酱面（三里屯店）',
    merchantNo: '8092468135790246',
    merchantRegion: '北京市-朝阳区',
    merchantContact: '010-64158899',
    merchantAddress: '北京市朝阳区三里屯路 19 号院 1 号楼 1 层 101',
    salesmanName: '李娜',
    salesmanAccount: '13987654321',
    branchName: '华北分公司',
    opsCenterName: '北京运营中心',
    teamName: '雄鹰队',
    changeTime: '2026-06-28 11:30:00',
    amount: 50.00,
    changeType: '发放',
    settleStatus: 'pending',
  },
  {
    id: 'TRP-20260629-003',
    appName: '智能扫码对账助手',
    price: 199.00,
    purchaseDate: '2026-06-29',
    merchantName: '华联超市便利店',
    merchantBizName: '华联超市（中关村店）',
    merchantNo: '8093692581470369',
    merchantRegion: '北京市-海淀区',
    merchantContact: '010-88881234',
    merchantAddress: '北京市海淀区中关村大街 27 号 1 层 B 座',
    salesmanName: '王强',
    salesmanAccount: '13711112222',
    branchName: '华北分公司',
    opsCenterName: '北京运营中心',
    teamName: '先锋队',
    changeTime: '2026-06-29 09:15:00',
    amount: 30.00,
    changeType: '发放',
    settleStatus: 'allocated',
  },
  {
    id: 'TRP-20260701-004',
    appName: '智能扫码对账助手',
    price: 199.00,
    purchaseDate: '2026-07-01',
    merchantName: '红旗连锁便利店',
    merchantBizName: '红旗连锁（广州天河店）',
    merchantNo: '8091472583690147',
    merchantRegion: '广州市-天河区',
    merchantContact: '020-38771234',
    merchantAddress: '广东省广州市天河区天河路 208 号 1 层 105 铺',
    salesmanName: '李娜',
    salesmanAccount: '13987654321',
    branchName: '华南分公司',
    opsCenterName: '广州运营中心',
    teamName: '雄鹰队',
    changeTime: '2026-07-01 10:10:00',
    amount: 30.00,
    changeType: '扣除',
    settleStatus: 'deducted',
  }
];

const initialRecords: ActivationRecord[] = [
  {
    id: 'ORD-20260625-001',
    merchantName: '快乐柠檬加盟店',
    merchantNo: '3732832837238328',
    institutionMerchantNo: 'INST-MCH-88001',
    thirdPartyOrderNo: 'TP-20260625-9001',
    legalPerson: '张建国',
    settlePerson: '张建国',
    salesmanName: '张伟',
    salesmanPhone: '13812345678',
    branchName: '华东分公司',
    opsCenterName: '上海运营中心',
    teamName: '战狼队',
    merchantRegion: '上海市-闵行区',
    merchantContact: '13912340001',
    payOrderNo: 'PAY-20260625-8801',
    payChannel: '国通',
    payMethod: '微信',
    payStatus: '支付成功',
    invoiceStatus: '已开票',
    appName: '智能收银掌柜 Pro',
    paidAmount: 299.00,
    refundedAmount: 0.00,
    paymentTime: '2026-06-25 14:18:20',
    activationTime: '2026-06-25 14:20:00',
    expiryTime: '2027-06-25 14:20:00',
    status: 'normal',
    formalServiceOpened: true,
  },
  {
    id: 'ORD-20260629-002',
    merchantName: '华联超市便利店',
    merchantNo: '8093692581470369',
    institutionMerchantNo: 'INST-MCH-88002',
    thirdPartyOrderNo: 'TP-20260629-9002',
    legalPerson: '刘秀英',
    settlePerson: '王海滨',
    salesmanName: '王强',
    salesmanPhone: '13711112222',
    branchName: '华北分公司',
    opsCenterName: '北京运营中心',
    teamName: '先锋队',
    merchantRegion: '北京市-朝阳区',
    merchantContact: '13822220002',
    payOrderNo: 'PAY-20260629-8802',
    payChannel: '易生',
    payMethod: '支付宝',
    payStatus: '支付成功',
    invoiceStatus: '未开票',
    appName: '智能扫码对账助手',
    paidAmount: 199.00,
    refundedAmount: 50.00,
    paymentTime: '2026-06-29 09:12:05',
    activationTime: '2026-06-29 09:15:00',
    expiryTime: '2027-06-29 09:15:00',
    status: 'normal',
    formalServiceOpened: false,
    refundRecords: [
      {
        id: 'REF-20260629-001',
        refundAmount: 20.00,
        refundTime: '2026-06-29 11:30:00',
        remainingRefundable: 179.00,
        refundType: '部分退款',
        refundMethod: '原路退款',
        remark: '商户申请部分服务减免',
        auditStatus: '审核通过',
        refundStatus: '退款成功',
      },
      {
        id: 'REF-20260629-002',
        refundAmount: 30.00,
        refundTime: '2026-06-29 16:45:12',
        remainingRefundable: 149.00,
        refundType: '部分退款',
        refundMethod: '线下退款',
        remark: '商户申请二次部分补偿退款',
        auditStatus: '审核通过',
        refundStatus: '退款成功',
      },
    ],
  },
  {
    id: 'ORD-20260115-003',
    merchantName: '蜀香阁火锅店',
    merchantNo: '8092468135790246',
    institutionMerchantNo: 'INST-MCH-88003',
    thirdPartyOrderNo: 'TP-20260115-9003',
    legalPerson: '陈大明',
    settlePerson: '陈大明',
    salesmanName: '张伟',
    salesmanPhone: '13812345678',
    branchName: '华东分公司',
    opsCenterName: '上海运营中心',
    teamName: '战狼队',
    merchantRegion: '上海市-浦东新区',
    merchantContact: '13633330003',
    payOrderNo: 'PAY-20260115-8803',
    payChannel: '国通',
    payMethod: '微信',
    payStatus: '支付成功',
    invoiceStatus: '已红冲',
    appName: '智能收银掌柜 Pro',
    paidAmount: 299.00,
    refundedAmount: 299.00,
    activationTime: '2026-01-15 10:00:00',
    expiryTime: '2026-04-15 10:00:00',
    status: 'cancelled',
    formalServiceOpened: false,
    auditStatus: '审核通过',
    refundStatus: '退款成功',
    refundRecords: [
      {
        id: 'REF-20260116-001',
        refundAmount: 299.00,
        refundTime: '2026-01-16 10:20:30',
        remainingRefundable: 0.00,
        refundType: '全额退款',
        refundMethod: '原路退款',
        remark: '商户停业注销，一次性全额原路退款',
        auditStatus: '审核通过',
        refundStatus: '退款成功',
      },
    ],
  },
  {
    id: 'ORD-20250601-004',
    merchantName: '佳美便利店',
    merchantNo: '8091472583690147',
    institutionMerchantNo: 'INST-MCH-88004',
    thirdPartyOrderNo: 'TP-20250601-9004',
    legalPerson: '赵志刚',
    settlePerson: '赵志刚',
    salesmanName: '李娜',
    salesmanPhone: '13987654321',
    branchName: '华南分公司',
    opsCenterName: '广州运营中心',
    teamName: '雄鹰队',
    merchantRegion: '广州市-天河区',
    merchantContact: '13544440004',
    payOrderNo: 'PAY-20250601-8804',
    payChannel: '易生',
    payMethod: '支付宝',
    payStatus: '支付成功',
    invoiceStatus: '未开票',
    appName: '智能扫码对账助手',
    paidAmount: 199.00,
    refundedAmount: 0.00,
    activationTime: '2025-06-01 09:00:00',
    expiryTime: '2026-06-01 09:00:00',
    status: 'expired',
    formalServiceOpened: false,
  },
  {
    id: 'ORD-20260709-005',
    merchantName: '大庆市萨尔图区大壮五金建材行',
    merchantNo: '8093872190453678',
    institutionMerchantNo: 'INST-MCH-88005',
    thirdPartyOrderNo: 'TP-20260709-9005',
    legalPerson: '王大壮',
    settlePerson: '王大壮',
    salesmanName: '王大壮',
    salesmanPhone: '15045678901',
    branchName: '黑龙江分公司',
    opsCenterName: '哈尔滨运营中心',
    teamName: '黑龙江鑫战友分销团队',
    merchantRegion: '大庆市-萨尔图区',
    merchantContact: '13755550005',
    payOrderNo: 'PAY-20260708-8805',
    payChannel: '国通',
    payMethod: '微信',
    payStatus: '支付成功',
    invoiceStatus: '未开票',
    appName: '餐饮SaaS高级版',
    paidAmount: 360.00,
    refundedAmount: 0.00,
    paymentTime: '2026-07-08 16:30:00',
    activationTime: '2026-07-08 16:32:00',
    expiryTime: '2027-07-08 16:32:00',
    status: 'normal',
    formalServiceOpened: true,
    auditStatus: '审核通过',
    refundStatus: '退款失败',
    refundFailReason: '商户原付款银行卡状态异常（挂失/冻结），微信原路退款被发卡行拒绝',
    refundReason: '商户申请7天无理由退款',
    refundRecords: [
      {
        id: 'REF-20260709-005',
        refundAmount: 360.00,
        refundTime: '2026-07-09 10:05:00',
        remainingRefundable: 360.00,
        refundType: '全额退款',
        refundMethod: '原路退款',
        remark: '商户申请7天无理由退款',
        auditStatus: '审核通过',
        refundStatus: '退款失败',
        refundFailReason: '商户原付款银行卡状态异常（挂失/冻结），微信原路退款被发卡行拒绝',
      },
    ],
  },
  {
    id: 'ORD-20260710-006',
    merchantName: '金华市义乌小商品商行（国通-GY测试）',
    merchantNo: '8093872190450909',
    institutionMerchantNo: 'INST-MCH-88909',
    thirdPartyOrderNo: 'TP-20260710-9909',
    legalPerson: '周建华',
    settlePerson: '周建华',
    salesmanName: '陈志强',
    salesmanPhone: '13900000909',
    branchName: '浙江分公司',
    opsCenterName: '杭州运营中心',
    teamName: '华东运营一部',
    merchantRegion: '金华市-义乌市',
    merchantContact: '13900000909',
    payOrderNo: 'PAY-20260710-8909',
    payChannel: '国通-GY',
    payMethod: '微信',
    payStatus: '支付成功',
    invoiceStatus: '未开票',
    appName: '智能收银掌柜 Pro',
    paidAmount: 299.00,
    refundedAmount: 0.00,
    paymentTime: '2026-07-10 10:15:00',
    activationTime: '2026-07-10 10:20:00',
    expiryTime: '2027-07-10 10:20:00',
    status: 'normal',
    formalServiceOpened: true,
    auditStatus: '审核通过',
  }
];

// ─── Store Definition ────────────────────────────────────────────────────────
interface AppDeviceState {
  apps: AppData[];
  rewards: SalesmanReward[];
  records: ActivationRecord[];
  adminPhone: string;
  smsSignature: string;
  smsTemplate: string;

  // Actions
  addApp: (app: AppData) => void;
  updateApp: (id: string, app: AppData) => void;
  deleteApp: (id: string) => void;
  toggleAppStatus: (id: string, targetStatus?: 'published' | 'draft' | 'offline') => void;
  settleReward: (id: string) => void;
  cancelRecord: (id: string, reason: string) => void;
  updateGlobalConfig: (adminPhone: string, smsSignature: string, smsTemplate: string) => void;
  
  // 新增：退款审核通过时自动往团队利润表增加扣除记录
  addDeductionRecord: (record: {
    appName: string;
    price: number;
    purchaseDate: string;
    merchantName: string;
    merchantBizName: string;
    merchantNo: string;
    salesmanName: string;
    salesmanAccount: string;
    branchName: string;
    opsCenterName: string;
    teamName: string;
    amount: number;
  }) => void;

  // 新增：退款申请时更新订单退款金额及退款明细记录
  updateOrderRefundAmount: (
    orderId: string,
    addRefund: number,
    refundItem?: Partial<OrderRefundItem>
  ) => void;
}

export const useAppDeviceStore = create<AppDeviceState>((set) => ({
  apps: initialApps,
  rewards: initialRewards,
  records: initialRecords,
  adminPhone: localStorage.getItem('global_admin_phone') || '13812345678',
  smsSignature: localStorage.getItem('global_sms_signature') || '多鑫创联',
  smsTemplate: localStorage.getItem('global_sms_template_publish') || '尊敬的管理员，商品“${appName}”已于${time}由操作员${operator}成功上架发布，请知悉。',

  addApp: (app) => set((state) => ({ apps: [app, ...state.apps] })),

  updateApp: (id, updatedApp) =>
    set((state) => ({
      apps: state.apps.map((a) => (a.id === id ? updatedApp : a)),
    })),

  deleteApp: (id) =>
    set((state) => ({
      apps: state.apps.filter((a) => a.id !== id),
    })),

  toggleAppStatus: (id, targetStatus) =>
    set((state) => ({
      apps: state.apps.map((a) => {
        if (a.id === id) {
          const nextStatus = targetStatus || (a.status === 'published' ? 'offline' : 'published');
          return { ...a, status: nextStatus, updatedAt: new Date().toLocaleString() };
        }
        return a;
      }),
    })),

  settleReward: (id) =>
    set((state) => ({
      rewards: state.rewards.map((r) => (r.id === id ? { ...r, settleStatus: 'settled' } : r)),
    })),

  cancelRecord: (id, reason) =>
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id ? { ...r, status: 'cancelled', refundReason: reason } : r
      ),
      rewards: state.rewards.map((r) => {
        const targetRec = state.records.find((rec) => rec.id === id);
        if (targetRec && r.merchantName === targetRec.merchantName && r.appName === targetRec.appName) {
          return { ...r, settleStatus: 'deducted' };
        }
        return r;
      }),
    })),

  updateGlobalConfig: (adminPhone, smsSignature, smsTemplate) => {
    localStorage.getItem('global_admin_phone');
    localStorage.setItem('global_admin_phone', adminPhone);
    localStorage.setItem('global_sms_signature', smsSignature);
    localStorage.setItem('global_sms_template_publish', smsTemplate);
  },

  addDeductionRecord: (record) =>
    set((state) => ({
      rewards: [
        {
          id: `TRP-DED-${Date.now()}`,
          appName: record.appName,
          price: record.price,
          purchaseDate: record.purchaseDate || new Date().toISOString().slice(0, 10),
          merchantName: record.merchantName,
          merchantBizName: record.merchantBizName || record.merchantName,
          merchantNo: record.merchantNo,
          salesmanName: record.salesmanName,
          salesmanAccount: record.salesmanAccount,
          branchName: record.branchName,
          opsCenterName: record.opsCenterName,
          teamName: record.teamName,
          changeTime: new Date().toLocaleString(),
          amount: record.amount,
          changeType: '扣除',
          settleStatus: 'deducted',
        },
        ...state.rewards,
      ],
    })),

  updateOrderRefundAmount: (orderId, addRefund, refundItem) =>
    set((state) => ({
      records: state.records.map((rec) => {
        if (rec.id === orderId) {
          const newRefunded = (rec.refundedAmount || 0) + addRefund;
          const isFull = newRefunded >= rec.paidAmount;
          const remaining = Math.max(0, rec.paidAmount - newRefunded);

          const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
          const newRecord: OrderRefundItem = {
            id: refundItem?.id || `REF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
            refundAmount: addRefund,
            refundTime: refundItem?.refundTime || nowStr,
            remainingRefundable: remaining,
            refundType: isFull ? '全额退款' : (refundItem?.refundType || '部分退款'),
            refundMethod: refundItem?.refundMethod || '原路退款',
            remark: refundItem?.remark,
            auditStatus: refundItem?.auditStatus || '待审核',
            refundStatus: refundItem?.refundStatus || '待退款',
            refundFailReason: refundItem?.refundFailReason,
          };

          return {
            ...rec,
            refundedAmount: newRefunded,
            status: isFull ? 'cancelled' : rec.status,
            refundRecords: [...(rec.refundRecords || []), newRecord],
          };
        }
        return rec;
      }),
    })),
}));
