import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, Inbox, Download, FileCheck, X, Building2, Trash2, MessageSquare, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';

/** 清除商户记录 */
export interface ClearRecord {
  id: string;
  merchantId: string;
  createTime: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  auditStatus: string;
  /** 商户入网审核状态（入网过程，与清除申请的审核结果区分） */
  merchantAuditStatus: string;
  channel: string;
  merchantNature: string;
  settlementType: string;
  thirdPartyMerchantId: string;
  operator: string;
  operatorAccount: string;
  clearType: string;
  clearReason: string;
  source: string;
  auditPerson: string;
  auditTime: string;
  clearTime: string;
  deviceBinding: string;
  serviceFeeRefund: string;
  serviceFeeRefundTime: string;
  orgStructure: string;
  salesmanName: string;
  rejectReason?: string;
  /** 是否为批量申请：一行代表多个商户 */
  isBatch?: boolean;
  /** 批量申请包含的子商户明细（仅 isBatch 行有值） */
  batchItems?: BatchSubItem[];
}

/** 批量申请中的单商户明细 */
export interface BatchSubItem {
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  merchantAuditStatus: string;
  channel: string;
  thirdPartyMerchantId: string;
  legalPersonName: string;
  salesmanName: string;
  clearType: string;
  clearReason: string;
  orgStructure: string;
  deviceBinding: string;
  serviceFeeRefund: string;
  serviceFeeRefundTime: string;
}

const MOCK_RECORDS: ClearRecord[] = [
  {
    id: '1',
    merchantId: 'S1001',
    createTime: '2026-09-20 10:00:00',
    merchantName: '北京恒通商贸有限公司',
    operatingName: '经营1001',
    aggregatedMerchantId: '8392017564839201',
    auditStatus: '审核通过',
    merchantAuditStatus: '审核通过',
    channel: '易生',
    merchantNature: '企业',
    settlementType: '对私法人',
    thirdPartyMerchantId: '800000001',
    operator: '系统管理员',
    operatorAccount: '13800138000',
    clearType: '商户觉得贵',
    clearReason: '商户觉得费率偏高，只能接受0.35%的费率',
    source: '管理后台',
    auditPerson: '审核员-周敏',
    auditTime: '2026-09-21 15:10:00',
    clearTime: '2026-09-21 14:30:00',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线上原路退款',
    serviceFeeRefundTime: '2026-09-20 16:00:00',
    orgStructure: '华北大区 / 北京分公司 / 直销一组',
    salesmanName: '张伟',
  },
  {
    id: '2',
    merchantId: 'S1002',
    createTime: '2026-09-21 11:20:00',
    merchantName: '上海鑫源科技发展有限公司',
    operatingName: '经营1002',
    aggregatedMerchantId: '5728491036284759',
    auditStatus: '待审核',
    merchantAuditStatus: '审核通过',
    channel: '乐刷',
    merchantNature: '企业',
    settlementType: '对公',
    thirdPartyMerchantId: '800000002',
    operator: '李运营',
    operatorAccount: '13900139000',
    clearType: '商户无法参加银行活动',
    clearReason: '活动门槛要求月交易≥50万，该商户长期不达标',
    source: '多鑫创联',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-21 15:00:00',
    orgStructure: '华东大区 / 上海分公司 / 渠道二组',
    salesmanName: '李娜',
  },
  {
    id: '3',
    merchantId: 'S1003',
    createTime: '2026-09-18 09:15:00',
    merchantName: '广州百汇电子商务有限公司',
    operatingName: '经营1003',
    aggregatedMerchantId: '1048573291048573',
    auditStatus: '审核驳回',
    merchantAuditStatus: '审核通过',
    channel: '银盛',
    merchantNature: '企业',
    settlementType: '对私非法人',
    thirdPartyMerchantId: '800000003',
    operator: '王主管',
    operatorAccount: '13700137000',
    clearType: '其他',
    clearReason: '商户自行决定终止合作，无明确业务原因',
    source: '管理后台',
    auditPerson: '审核员-李强',
    auditTime: '2026-09-19 17:20:00',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线上原路退款',
    serviceFeeRefundTime: '2026-09-18 14:00:00',
    orgStructure: '华南大区 / 广州分公司 / 直销三组',
    salesmanName: '王强',
    rejectReason: '未提供有效清算证明，暂不同意清除',
  },
  {
    id: '4',
    merchantId: 'S1004',
    createTime: '2026-09-22 16:45:00',
    merchantName: '深圳鹏程物流有限公司',
    operatingName: '经营1004',
    aggregatedMerchantId: '9876543210987654',
    auditStatus: '审核通过',
    merchantAuditStatus: '审核通过',
    channel: '拉卡拉',
    merchantNature: '企业',
    settlementType: '对私法人',
    thirdPartyMerchantId: '800000004',
    operator: '系统管理员',
    operatorAccount: '13800138001',
    clearType: '商户无法参加银行活动',
    clearReason: '活动仅面向连锁品牌商户，法人变更后原主体停用',
    source: '管理后台',
    auditPerson: '审核员-周敏',
    auditTime: '2026-09-23 10:30:00',
    clearTime: '2026-09-23 09:00:00',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-22 18:00:00',
    orgStructure: '华北大区 / 深圳分公司 / 直销一组',
    salesmanName: '刘洋',
  },
  {
    id: '5',
    merchantId: 'S1005',
    createTime: '2026-09-23 13:30:00',
    merchantName: '杭州锦绣文化传播有限公司',
    operatingName: '经营1005',
    aggregatedMerchantId: '3847561928374651',
    auditStatus: '待审核',
    merchantAuditStatus: '审核通过',
    channel: '国通',
    merchantNature: '个体户',
    settlementType: '对公',
    thirdPartyMerchantId: '800000005',
    operator: '赵经理',
    operatorAccount: '13600136000',
    clearType: '商户不接受收取服务费',
    clearReason: '不认可代扣0.5%的提现服务费，涉嫌违规被风控清退',
    source: '管理后台',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线上原路退款',
    serviceFeeRefundTime: '2026-09-23 16:00:00',
    orgStructure: '华东大区 / 杭州分公司 / 渠道一组',
    salesmanName: '陈静',
  },
  {
    id: '6',
    merchantId: 'S1006',
    createTime: '2026-09-19 08:50:00',
    merchantName: '南京瑞丰进出口贸易有限公司',
    operatingName: '经营1006',
    aggregatedMerchantId: '7263548192736451',
    auditStatus: '审核通过',
    merchantAuditStatus: '审核通过',
    channel: '富友',
    merchantNature: '个体户',
    settlementType: '对私非法人',
    thirdPartyMerchantId: '800000006',
    operator: '系统管理员',
    operatorAccount: '13800138002',
    clearType: '商户觉得贵',
    clearReason: '手续费高于同行，商户主动申请注销账户',
    source: '管理后台',
    auditPerson: '审核员-王芳',
    auditTime: '2026-09-20 11:00:00',
    clearTime: '2026-09-20 10:10:00',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-19 12:00:00',
    orgStructure: '华东大区 / 南京分公司 / 直销二组',
    salesmanName: '赵敏',
  },
  {
    id: '7',
    merchantId: 'S1007',
    createTime: '2026-09-24 10:20:00',
    merchantName: '成都锦城餐饮管理有限公司',
    operatingName: '经营1007',
    aggregatedMerchantId: '9182736459182736',
    auditStatus: '审核通过',
    merchantAuditStatus: '审核通过',
    channel: '易生',
    merchantNature: '个体户',
    settlementType: '对私法人',
    thirdPartyMerchantId: '800000007',
    operator: '李运营',
    operatorAccount: '13900139001',
    clearType: '商户觉得贵',
    clearReason: '综合费率太高，门店关闭后终止合作',
    source: '管理后台',
    auditPerson: '审核员-王芳',
    auditTime: '2026-09-25 14:00:00',
    clearTime: '2026-09-25 11:00:00',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线上原路退款',
    serviceFeeRefundTime: '2026-09-24 14:00:00',
    orgStructure: '西南大区 / 成都分公司 / 直销一组',
    salesmanName: '孙丽',
  },
  {
    id: '8',
    merchantId: 'S1008',
    createTime: '2026-09-25 15:00:00',
    merchantName: '武汉光谷信息技术有限公司',
    operatingName: '经营1008',
    aggregatedMerchantId: '5647382915647382',
    auditStatus: '待审核',
    merchantAuditStatus: '审核通过',
    channel: '乐刷',
    merchantNature: '企业',
    settlementType: '对公',
    thirdPartyMerchantId: '800000008',
    operator: '王主管',
    operatorAccount: '13700137001',
    clearType: '商户无法参加银行活动',
    clearReason: '行业类目不在活动支持范围内，营业执照已注销',
    source: '多鑫创联',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-25 17:00:00',
    orgStructure: '华中大区 / 武汉分公司 / 渠道二组',
    salesmanName: '周杰',
  },
  {
    id: '9',
    merchantId: 'S1009',
    createTime: '2026-09-17 09:30:00',
    merchantName: '西安大唐文化旅游有限公司',
    operatingName: '经营1009',
    aggregatedMerchantId: '8374609756097560',
    auditStatus: '审核通过',
    merchantAuditStatus: '审核通过',
    channel: '国通',
    merchantNature: '企业',
    settlementType: '对私非法人',
    thirdPartyMerchantId: '800000009',
    operator: '系统管理员',
    operatorAccount: '13800138003',
    clearType: '商户不接受收取服务费',
    clearReason: '明确拒绝开通增值服务费项目，主动申请不再使用',
    source: '管理后台',
    auditPerson: '审核员-周敏',
    auditTime: '2026-09-18 17:30:00',
    clearTime: '2026-09-18 16:00:00',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线上原路退款',
    serviceFeeRefundTime: '2026-09-17 12:00:00',
    orgStructure: '西北大区 / 西安分公司 / 直销一组',
    salesmanName: '吴刚',
  },
  {
    id: '10',
    merchantId: 'S1010',
    createTime: '2026-09-26 11:10:00',
    merchantName: '重庆山城建设工程有限公司',
    operatingName: '经营1010',
    aggregatedMerchantId: '1928374651928374',
    auditStatus: '审核驳回',
    merchantAuditStatus: '审核通过',
    channel: '拉卡拉',
    merchantNature: '企业',
    settlementType: '对私法人',
    thirdPartyMerchantId: '800000010',
    operator: '赵经理',
    operatorAccount: '13600136001',
    clearType: '商户觉得贵',
    clearReason: '费率上调后成本激增，存在未结清交易故驳回清除',
    source: '管理后台',
    auditPerson: '审核员-李强',
    auditTime: '2026-09-27 10:00:00',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-26 13:00:00',
    orgStructure: '西南大区 / 重庆分公司 / 直销二组',
    salesmanName: '郑勇',
    rejectReason: '存在未结清交易，需结清后方可申请清除',
  },
  {
    id: 'BATCH001',
    merchantId: '',
    createTime: '2026-09-28 09:00:00',
    merchantName: '',
    operatingName: '',
    aggregatedMerchantId: '',
    auditStatus: '待审核',
    merchantAuditStatus: '审核通过',
    channel: '',
    merchantNature: '',
    settlementType: '',
    thirdPartyMerchantId: '',
    operator: '系统管理员',
    operatorAccount: '13800138000',
    clearType: '批量清除',
    clearReason: '批量导入 5 个商户申请清除',
    source: '管理后台',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '无需退款',
    serviceFeeRefundTime: '—',
    orgStructure: '华南大区 / 深圳分公司 / 直销一组',
    salesmanName: '—',
    isBatch: true,
    batchItems: [
      {
        merchantId: 'S2001',
        merchantName: '深圳前海跨境贸易有限公司',
        operatingName: '经营2001',
        aggregatedMerchantId: '7029384710293847',
        merchantAuditStatus: '待审核',
        channel: '乐刷',
        thirdPartyMerchantId: '800002001',
        legalPersonName: '陈前海',
        salesmanName: '张伟',
        clearType: '商户觉得贵',
        clearReason: '费率高于同业 0.05%，商户要求降至 0.3% 否则退机',
        orgStructure: '华南大区 / 深圳分公司 / 直销一组',
        deviceBinding: '无绑定任何设备',
        serviceFeeRefund: '已线下退款',
        serviceFeeRefundTime: '2026-09-28 10:00:00',
      },
      {
        merchantId: 'S2002',
        merchantName: '广州天河数码产品经营部',
        operatingName: '经营2002',
        aggregatedMerchantId: '7138290465819203',
        merchantAuditStatus: '待审核',
        channel: '易生',
        thirdPartyMerchantId: '800002002',
        legalPersonName: '李天河',
        salesmanName: '王强',
        clearType: '商户无法参加银行活动',
        clearReason: '银行活动要求月交易≥80万，该商户长期不达标',
        orgStructure: '华南大区 / 广州分公司 / 直销三组',
        deviceBinding: '无绑定任何设备',
        serviceFeeRefund: '已线下退款',
        serviceFeeRefundTime: '2026-09-28 10:30:00',
      },
      {
        merchantId: 'S2003',
        merchantName: '东莞松山湖餐饮管理有限公司',
        operatingName: '经营2003',
        aggregatedMerchantId: '7293840657182049',
        merchantAuditStatus: '待审核',
        channel: '拉卡拉',
        thirdPartyMerchantId: '800002003',
        legalPersonName: '黄松山',
        salesmanName: '赵敏',
        clearType: '商户合同到期',
        clearReason: '租赁合同到期门店关闭，主动申请终止合作',
        orgStructure: '华南大区 / 东莞分公司 / 直销一组',
        deviceBinding: '无绑定任何设备',
        serviceFeeRefund: '无需退款',
        serviceFeeRefundTime: '—',
      },
      {
        merchantId: 'S2004',
        merchantName: '佛山南海建材批发商行',
        operatingName: '经营2004',
        aggregatedMerchantId: '7309182746503817',
        merchantAuditStatus: '待审核',
        channel: '银盛',
        thirdPartyMerchantId: '800002004',
        legalPersonName: '周南海',
        salesmanName: '刘洋',
        clearType: '商户认为费率不合理',
        clearReason: '提现手续费高于预期，商户不再使用该通道',
        orgStructure: '华南大区 / 佛山分公司 / 直销二组',
        deviceBinding: '无绑定任何设备',
        serviceFeeRefund: '已线上原路退款',
        serviceFeeRefundTime: '2026-09-28 11:10:00',
      },
      {
        merchantId: 'S2005',
        merchantName: '珠海横琴海鲜酒楼',
        operatingName: '经营2005',
        aggregatedMerchantId: '7482019374651028',
        merchantAuditStatus: '待审核',
        channel: '国通',
        thirdPartyMerchantId: '800002005',
        legalPersonName: '何横琴',
        salesmanName: '孙丽',
        clearType: '综合费率太高',
        clearReason: '综合成本升高，商户转投竞争对手聚合支付',
        orgStructure: '华南大区 / 珠海分公司 / 直销一组',
        deviceBinding: '无绑定任何设备',
        serviceFeeRefund: '无需退款',
        serviceFeeRefundTime: '—',
      },
    ],
  },
];

const auditStatusOptions = [
  { value: '全部', label: '全部' },
  { value: '未提交', label: '未提交' },
  { value: '预检驳回', label: '预检驳回' },
  { value: '待签约', label: '待签约' },
  { value: '签约失败', label: '签约失败' },
  { value: '终审通过', label: '终审通过' },
  { value: '终审驳回', label: '终审驳回' },
];

const batchFilterOptions = [
  { value: '仅非批量申请', label: '单商户' },
  { value: '全部', label: '全部' },
  { value: '仅批量申请', label: '批量商户' },
];

const channelOptions = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '银盛', label: '银盛' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '国通', label: '国通' },
  { value: '富友', label: '富友' },
  { value: '兴业自收单', label: '兴业自收单' },
  { value: '平安自收单', label: '平安自收单' },
  { value: '华夏自收单', label: '华夏自收单' },
];

const sourceOptions = [
  { value: '全部', label: '全部' },
  { value: '管理后台', label: '管理后台' },
  { value: '多鑫创联', label: '多鑫创联' },
];

/** MD3 风格输入框 */
const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}：</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

/** 审核状态标签 */
function StatusTag({ value }: { value: string }) {
  const map: Record<string, string> = {
    审核通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    待审核: 'bg-amber-50 text-amber-700 border-amber-200',
    审核驳回: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  if (!value || value === '—') return <span className="text-slate-400">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
        map[value] || 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {value}
    </span>
  );
}

/** 清除原因标签 */
function ClearReasonTag({ type }: { type: string }) {
  const map: Record<string, string> = {
    '商户觉得贵': 'border-amber-200 bg-amber-50 text-amber-700',
    '商户无法参加银行活动': 'border-blue-200 bg-blue-50 text-blue-700',
    '其他': 'border-slate-200 bg-slate-50 text-slate-700',
    '商户不接受收取服务费': 'border-rose-200 bg-rose-50 text-rose-700',
    '商户合同到期': 'border-emerald-200 bg-emerald-50 text-emerald-700',
    '商户认为费率不合理': 'border-indigo-200 bg-indigo-50 text-indigo-700',
    '综合费率太高': 'border-orange-200 bg-orange-50 text-orange-700',
    '批量清除': 'border-purple-200 bg-purple-50 text-purple-700',
  };
  return (
    <span className={`shrink-0 inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${map[type] || map['其他']}`}>
      {type}
    </span>
  );
}

/** 审核结果标签（列表用，与清除原因标签样式区分） */
function AuditStatusTag({ value }: { value: string }) {
  const map: Record<string, string> = {
    '审核通过': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    '待审核': 'bg-amber-50 text-amber-700 border-amber-200',
    '审核驳回': 'bg-rose-50 text-rose-700 border-rose-200',
  };
  if (!value || value === '—') return <span className="text-slate-400">—</span>;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${map[value] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>
      {value}
    </span>
  );
}

/** 审核弹窗（readOnly 为 true 时作为详情弹窗使用） */
function AuditModal({
  record,
  onClose,
  onAudit,
  readOnly = false,
}: {
  record: ClearRecord | null;
  onClose: () => void;
  onAudit: (id: string, status: string, rejectReason: string) => void;
  readOnly?: boolean;
}) {
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');

  if (!record) return null;

  const handlePass = () => onAudit(record.id, '审核通过', '');
  const handleReject = () => {
    if (rejectReason.trim().length < 5) {
      setError('审核驳回原因至少需填写 5 个字');
      return;
    }
    setError('');
    onAudit(record.id, '审核驳回', rejectReason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-[24px] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-start justify-between px-8 pt-6 pb-2">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{readOnly ? '商户清除详情' : '商户清除审核'}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>申请人：{record.operator}</span>
              <span className="text-slate-300">|</span>
              <span>申请人账号：{record.operatorAccount}</span>
              <span className="text-slate-300">|</span>
              <span>申请时间：{record.createTime}</span>
              <span className="text-slate-300">|</span>
              <span>录入源：{record.source}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[68vh] space-y-6 overflow-y-auto px-8 py-6">
          {/* 商户基础信息 */}
          <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                <Building2 size={14} />
              </div>
              <h4 className="text-sm font-semibold text-primary-700">商户基础信息</h4>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <ReadOnlyField label="商户名称" value={record.merchantName} />
              <ReadOnlyField label="聚合商户号" value={record.aggregatedMerchantId} mono />
              <ReadOnlyField label="商户入网审核状态" value={<StatusTag value={record.merchantAuditStatus} />} />
              <ReadOnlyField label="所属通道" value={<span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{record.channel}</span>} />
              <ReadOnlyField
                label="三方商户号"
                value={record.auditStatus === '审核通过' ? record.thirdPartyMerchantId : '—'}
                mono
              />
              <ReadOnlyField label="所属业务员" value={record.salesmanName} />
              <div className="col-span-2">
                <ReadOnlyField label="组织架构信息" value={record.orgStructure} />
              </div>
            </div>
          </section>

          {/* 清除申请信息 */}
          <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <Trash2 size={14} />
              </div>
              <h4 className="text-sm font-semibold text-rose-700">清除申请信息</h4>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-4">
              <ReadOnlyField label="设备绑定情况" value={record.deviceBinding} />
              <ReadOnlyField label="服务费退款情况" value={`${record.serviceFeeRefund}，${record.serviceFeeRefundTime}`} />
              <ReadOnlyField label="录入源" value={record.source} />
            </div>
            <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4">
              <div className="text-xs font-medium text-slate-500 mb-2">申请清除原因</div>
              <div className="flex items-start gap-2 text-sm text-slate-800 leading-relaxed">
                <ClearReasonTag type={record.clearType} />
                <span>{record.clearReason}</span>
              </div>
            </div>
          </section>

          {readOnly && (
            <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={14} />
                </div>
                <h4 className="text-sm font-semibold text-emerald-700">审核状态</h4>
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                <ReadOnlyField label="审核结果" value={<AuditStatusTag value={record.auditStatus} />} />
                {record.auditStatus === '审核驳回' && (
                  <ReadOnlyField label="驳回原因" value={record.rejectReason || '—'} />
                )}
              </div>
            </section>
          )}

          {!readOnly && (
            <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                  <MessageSquare size={14} />
                </div>
                <h4 className="text-sm font-semibold text-amber-700">审核意见</h4>
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-xs font-medium text-slate-700">
                  <span className="text-rose-500">*</span>
                  审核驳回原因
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    if (error) setError('');
                  }}
                  rows={3}
                  placeholder="请填写驳回原因（至少 5 个字）"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 placeholder:text-slate-400"
                />
                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
              </div>
            </section>
          )}
        </div>

        {!readOnly && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-8 py-5">
            <button
              onClick={handlePass}
              className="rounded-full bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 hover:shadow-lg cursor-pointer"
            >
              审核通过
            </button>
            <button
              onClick={handleReject}
              className="rounded-full bg-rose-50 px-6 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
            >
              审核驳回
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** MD3 风格只读字段 */
function ReadOnlyField({
  label,
  value,
  bold,
  mono,
  block,
  className = '',
}: {
  label: string;
  value: React.ReactNode;
  bold?: boolean;
  mono?: boolean;
  block?: boolean;
  className?: string;
}) {
  const valueCls = `text-sm break-all ${bold ? 'font-semibold text-slate-900' : 'font-medium text-slate-800'} ${mono ? 'font-mono' : ''}`;
  if (block) {
    return (
      <div className={`rounded-xl bg-slate-50 px-4 py-3 space-y-1 ${className}`}>
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className={valueCls}>{value}</div>
      </div>
    );
  }
  return (
    <div className={`space-y-1.5 min-w-0 ${className}`}>
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={valueCls}>{value}</div>
    </div>
  );
}

/** 批量审核通过二次确认 */
function BatchPassConfirmModal({
  count,
  onCancel,
  onConfirm,
}: {
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-2 text-base font-semibold text-slate-800">确认批量审核通过</h3>
        <p className="mb-6 text-sm text-slate-600">已选择 {count} 条待审核记录，确认全部审核通过吗？</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-700 cursor-pointer"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}

/** 批量审核驳回原因填写 */
function BatchRejectReasonModal({
  count,
  onCancel,
  onConfirm,
}: {
  count: number;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-2 text-base font-semibold text-slate-800">批量审核驳回</h3>
        <p className="mb-4 text-sm text-slate-600">已选择 {count} 条待审核记录，请填写驳回原因。</p>
        <textarea
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (error) setError('');
          }}
          rows={4}
          placeholder="请填写驳回原因（至少 5 个字）"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 placeholder:text-slate-400"
        />
        {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={() => {
              const trimmed = reason.trim();
              if (trimmed.length < 5) {
                setError('驳回原因至少 5 个字');
                return;
              }
              onConfirm(trimmed);
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 cursor-pointer"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}

/** 批量审核弹窗：左栏商户清单 + 右栏当前商户详情（逐条清除原因与驳回原因） */
function BatchAuditModal({
  items,
  mode,
  onClose,
  onAudit,
  readOnly = false,
}: {
  items: ClearRecord[];
  mode: 'pass' | 'reject' | null;
  onClose: () => void;
  onAudit: (id: string, status: string, rejectReason: string) => void;
  readOnly?: boolean;
}) {
  const [localItems, setLocalItems] = useState<ClearRecord[]>(items);
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '');
  const [rejectMap, setRejectMap] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const activeItem = localItems.find((i) => i.id === activeId) ?? localItems[0];

  useEffect(() => {
    if (localItems.length === 0) onClose();
  }, [localItems, onClose]);

  const advanceAfter = (id: string) => {
    const idx = localItems.findIndex((i) => i.id === id);
    const next = localItems.filter((i) => i.id !== id);
    setLocalItems(next);
    if (activeId === id) {
      setActiveId(next[Math.min(idx, next.length - 1)]?.id ?? '');
    }
  };

  const handleItemPass = (id: string) => {
    onAudit(id, '审核通过', '');
    advanceAfter(id);
  };
  const handleItemReject = (id: string) => {
    const reason = (rejectMap[id] || '').trim();
    if (reason.length < 5) {
      setError('驳回原因至少需填写 5 个字');
      return;
    }
    setError('');
    onAudit(id, '审核驳回', reason);
    advanceAfter(id);
  };
  const handleAllPass = () => {
    localItems.forEach((i) => onAudit(i.id, '审核通过', ''));
    onClose();
  };
  const handleAllReject = () => {
    const missing = localItems.filter((i) => (rejectMap[i.id] || '').trim().length < 5);
    if (missing.length) {
      setError('需要填写至少5个字的驳回原因');
      return;
    }
    setError('');
    localItems.forEach((i) => onAudit(i.id, '审核驳回', (rejectMap[i.id] || '').trim()));
    onClose();
  };

  if (!activeItem) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div className="flex items-start justify-between px-8 pt-6 pb-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              {readOnly ? '批量清除详情' : '批量清除审核'}
              <span className="ml-2 text-sm font-normal text-slate-500">（共{activeItem.batchItems?.length ?? 0}户）</span>
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>申请人：{activeItem.operator}</span>
              <span className="text-slate-300">|</span>
              <span>申请账号：{activeItem.operatorAccount}</span>
              <span className="text-slate-300">|</span>
              <span>申请时间：{activeItem.createTime}</span>
              <span className="text-slate-300">|</span>
              <span>录入源：{activeItem.source}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* 左栏：商户清单（仅多项时显示） */}
          {localItems.length > 1 && (
            <div className="w-72 shrink-0 space-y-2 overflow-y-auto border-r border-slate-100 bg-slate-50/40 p-4">
              {localItems.map((i) => (
                <div
                  key={i.id}
                  onClick={() => setActiveId(i.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 transition-colors ${
                    activeId === i.id ? 'border-primary-300 bg-primary-50' : 'border-transparent hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-800">
                      {i.isBatch ? '-（多个商户）' : i.merchantName}
                    </span>
                    <StatusTag value={i.auditStatus} />
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-500">
                    {i.isBatch ? `批量申请 · ${i.batchItems?.length ?? 0} 个子商户` : `商户ID ${i.merchantId}`}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 右栏：当前商户详情 */}
          <div className="min-w-0 flex-1 space-y-6 overflow-y-auto px-8 py-6">
            {activeItem.isBatch ? (
              <div className="space-y-3">
                {activeItem.batchItems?.map((sub, idx) => (
                    <div key={sub.merchantId + idx} className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50/50">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-3 p-4">
                        <ReadOnlyField label="商户名称" value={sub.merchantName} />
                        <ReadOnlyField label="聚合商户号" value={sub.aggregatedMerchantId} mono />
                        <ReadOnlyField label="所属通道" value={<span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{sub.channel}</span>} />
                        <ReadOnlyField label="入网审核状态" value={sub.merchantAuditStatus} />
                        <ReadOnlyField label="法人姓名" value={sub.legalPersonName} />
                        <ReadOnlyField label="所属业务员" value={sub.salesmanName} />
                        <div className="col-span-2">
                          <ReadOnlyField label="组织架构信息" value={sub.orgStructure} />
                        </div>
                        <ReadOnlyField label="设备绑定情况" value={sub.deviceBinding} />
                        <ReadOnlyField label="服务费退款情况" value={`${sub.serviceFeeRefund}，${sub.serviceFeeRefundTime}`} />
                      </div>
                      <div className="m-4 rounded-xl border border-slate-100 bg-white p-4">
                        <div className="text-xs font-medium text-slate-500 mb-2">申请清除原因</div>
                        <div className="flex items-start gap-2 text-sm text-slate-800 leading-relaxed">
                          <ClearReasonTag type={sub.clearType} />
                          <span>{sub.clearReason}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
            ) : (
              <>
                <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                      <Building2 size={14} />
                    </div>
                    <h4 className="text-sm font-semibold text-primary-700">商户基础信息</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                    <ReadOnlyField label="商户名称" value={activeItem.merchantName} />
                    <ReadOnlyField label="聚合商户号" value={activeItem.aggregatedMerchantId} mono />
                    <ReadOnlyField label="商户入网审核状态" value={<StatusTag value={activeItem.merchantAuditStatus} />} />
                    <ReadOnlyField label="所属通道" value={<span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{activeItem.channel}</span>} />
                    <ReadOnlyField label="三方商户号" value={activeItem.auditStatus === '审核通过' ? activeItem.thirdPartyMerchantId : '—'} mono />
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                      <Trash2 size={14} />
                    </div>
                    <h4 className="text-sm font-semibold text-rose-700">清除申请信息</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                    <ReadOnlyField label="设备绑定情况" value={activeItem.deviceBinding} />
                    <ReadOnlyField label="服务费退款情况" value={`${activeItem.serviceFeeRefund}，${activeItem.serviceFeeRefundTime}`} />
                    <ReadOnlyField label="申请人" value={activeItem.operator} />
                    <ReadOnlyField label="申请人账号" value={activeItem.operatorAccount} />
                    <ReadOnlyField label="组织架构信息" value={activeItem.orgStructure} />
                    <ReadOnlyField label="录入源" value={activeItem.source} />
                    <div className="col-span-2">
                      <ReadOnlyField label="申请清除原因" value={`「${activeItem.clearType}」${activeItem.clearReason}`} />
                    </div>
                  </div>
                </section>
              </>
            )}

            {readOnly && (
              <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={14} />
                  </div>
                  <h4 className="text-sm font-semibold text-emerald-700">审核状态</h4>
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                  <ReadOnlyField label="审核结果" value={<AuditStatusTag value={activeItem.auditStatus} />} />
                  {activeItem.auditStatus === '审核驳回' && (
                    <ReadOnlyField label="驳回原因" value={activeItem.rejectReason || '—'} />
                  )}
                  <ReadOnlyField label="审核人" value={activeItem.auditPerson} />
                  <ReadOnlyField label="审核时间" value={activeItem.auditTime} />
                </div>
              </section>
            )}

            {!readOnly && (
              <section className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                    <MessageSquare size={14} />
                  </div>
                  <h4 className="text-sm font-semibold text-amber-700">审核意见</h4>
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1 text-xs font-medium text-slate-700">
                    <span className="text-rose-500">*</span>
                    驳回原因（{activeItem.isBatch ? '该批量申请' : activeItem.merchantName}）
                  </label>
                  <textarea
                    value={rejectMap[activeItem.id] || ''}
                    onChange={(e) => {
                      setRejectMap((prev) => ({ ...prev, [activeItem.id]: e.target.value }));
                      if (error) setError('');
                    }}
                    rows={3}
                    placeholder="请填写驳回原因（至少 5 个字）"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 placeholder:text-slate-400"
                  />
                </div>
              </section>
            )}
          </div>
        </div>

        {!readOnly && (
          <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-8 py-5">
            {localItems.length > 1 && (
              <div className="mr-auto flex items-center gap-2">
                <button
                  onClick={() => handleItemPass(activeItem.id)}
                  className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-700 cursor-pointer"
                >
                  本项通过
                </button>
                <button
                  onClick={() => handleItemReject(activeItem.id)}
                  className="rounded-full bg-rose-50 px-5 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
                >
                  本项驳回
                </button>
              </div>
            )}
            {error && <span className="text-xs font-medium text-rose-600">{error}</span>}
            <button
              onClick={handleAllPass}
              className="rounded-full bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 hover:shadow-lg cursor-pointer"
            >
              审核通过
            </button>
            <button
              onClick={handleAllReject}
              className="rounded-full bg-rose-50 px-6 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
            >
              审核驳回
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MerchantClearRecords() {
  const [records, setRecords] = useState<ClearRecord[]>(MOCK_RECORDS);
  const [auditTarget, setAuditTarget] = useState<ClearRecord | null>(null);
  const [detailTarget, setDetailTarget] = useState<ClearRecord | null>(null);

  // 筛选条件
  const [merchantName, setMerchantName] = useState('');
  const [operatingName, setOperatingName] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [aggregatedMerchantId, setAggregatedMerchantId] = useState('');
  const [auditStatus, setAuditStatus] = useState('全部');
  const [channel, setChannel] = useState('全部');
  const [operator, setOperator] = useState('');
  const [operatorAccount, setOperatorAccount] = useState('');
  const [source, setSource] = useState('全部');
  const [batchFilter, setBatchFilter] = useState('仅非批量申请');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchAuditItems, setBatchAuditItems] = useState<ClearRecord[] | null>(null);
  const [batchMode, setBatchMode] = useState<'pass' | 'reject' | null>(null);
  const [batchReadOnly, setBatchReadOnly] = useState(false);
  const [batchPassConfirmOpen, setBatchPassConfirmOpen] = useState(false);
  const [batchRejectOpen, setBatchRejectOpen] = useState(false);

  const [filteredData, setFilteredData] = useState<ClearRecord[]>(records);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleSearch = () => {
    let result = records;
    if (batchFilter === '仅非批量申请') result = result.filter((r) => !r.isBatch);
    else if (batchFilter === '仅批量申请') result = result.filter((r) => !!r.isBatch);
    if (merchantName.trim()) result = result.filter((r) => r.merchantName.includes(merchantName.trim()));
    if (operatingName.trim()) result = result.filter((r) => r.operatingName.includes(operatingName.trim()));
    if (merchantId.trim()) result = result.filter((r) => r.merchantId.includes(merchantId.trim()));
    if (aggregatedMerchantId.trim()) result = result.filter((r) => r.aggregatedMerchantId.includes(aggregatedMerchantId.trim()));
    if (auditStatus !== '全部') result = result.filter((r) => r.auditStatus === auditStatus);
    if (channel !== '全部') result = result.filter((r) => r.channel === channel);
    if (operator.trim()) result = result.filter((r) => r.operator.includes(operator.trim()));
    if (operatorAccount.trim()) result = result.filter((r) => r.operatorAccount.includes(operatorAccount.trim()));
    if (source !== '全部') result = result.filter((r) => r.source === source);
    setFilteredData(result);
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const handleReset = () => {
    setMerchantName('');
    setOperatingName('');
    setMerchantId('');
    setAggregatedMerchantId('');
    setAuditStatus('全部');
    setChannel('全部');
    setOperator('');
    setOperatorAccount('');
    setSource('全部');
    setBatchFilter('仅非批量申请');
    setFilteredData(records.filter((r) => !r.isBatch));
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const handleExport = () => {
    const headers = [
      '商户ID', '商户名称', '经营名称', '聚合商户号', '入网审核状态',
      '所属通道', '三方商户号', '申请人', '申请人账号',
      '清除类型', '录入源', '申请清除原因', '审核人', '审核时间',
    ];
    const rows = filteredData.map((r) => [
      r.merchantId, r.merchantName, r.operatingName, r.aggregatedMerchantId,
      r.auditStatus, r.channel, r.auditStatus === '审核通过' ? r.thirdPartyMerchantId : '—',
      r.operator, r.operatorAccount, r.clearType, r.source, r.clearReason, r.auditPerson, r.auditTime,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '清除商户记录');
    XLSX.writeFile(wb, `清除商户记录_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const pagedData = useMemo(
    () => filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredData, currentPage, pageSize],
  );

  const handleAudit = (id: string, status: string, rejectReason: string) => {
    const person = '审核员-本人';
    const time = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const clearTime = status === '审核通过' ? time : '—';
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, auditStatus: status, auditPerson: person, auditTime: time, clearTime, rejectReason } : r,
      ),
    );
    setFilteredData((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, auditStatus: status, auditPerson: person, auditTime: time, clearTime, rejectReason } : r,
      ),
    );
    setAuditTarget(null);
  };

  // 批量多选相关
  const selectableIds = useMemo(
    () => filteredData.filter((r) => r.auditStatus === '待审核' && !r.isBatch).map((r) => r.id),
    [filteredData],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedSet.has(id));
  const someSelected = selectableIds.some((id) => selectedSet.has(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...selectableIds])));
    }
  };
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const openBatchAudit = (mode: 'pass' | 'reject') => {
    if (selectedIds.length === 0) return;
    if (mode === 'pass') {
      setBatchPassConfirmOpen(true);
    } else {
      setBatchRejectOpen(true);
    }
  };

  function nowStr() {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  const handleBatchPass = () => {
    const now = nowStr();
    setRecords((prev) =>
      prev.map((r) =>
        selectedIds.includes(r.id) ? { ...r, auditStatus: '审核通过', auditPerson: '当前审核员', auditTime: now } : r,
      ),
    );
    setFilteredData((prev) =>
      prev.map((r) =>
        selectedIds.includes(r.id) ? { ...r, auditStatus: '审核通过', auditPerson: '当前审核员', auditTime: now } : r,
      ),
    );
    setSelectedIds([]);
    setBatchPassConfirmOpen(false);
    alert('清除成功');
  };

  const handleBatchReject = (reason: string) => {
    const now = nowStr();
    setRecords((prev) =>
      prev.map((r) =>
        selectedIds.includes(r.id)
          ? { ...r, auditStatus: '审核驳回', rejectReason: reason, auditPerson: '当前审核员', auditTime: now }
          : r,
      ),
    );
    setFilteredData((prev) =>
      prev.map((r) =>
        selectedIds.includes(r.id)
          ? { ...r, auditStatus: '审核驳回', rejectReason: reason, auditPerson: '当前审核员', auditTime: now }
          : r,
      ),
    );
    setSelectedIds([]);
    setBatchRejectOpen(false);
    alert('审核驳回成功');
  };

  const openSingleBatchAudit = (record: ClearRecord, readOnly = false) => {
    setBatchAuditItems([record]);
    setBatchMode(null);
    setBatchReadOnly(readOnly);
  };

  const columns = [
    { key: 'merchantId', title: '商户ID', width: 90 },
    { key: 'merchantName', title: '商户名称', width: 200 },
    { key: 'operatingName', title: '经营名称', width: 150 },
    { key: 'aggregatedMerchantId', title: '聚合商户号', width: 170 },
    { key: 'auditStatus', title: '入网审核状态', width: 110 },
    { key: 'channel', title: '所属通道', width: 100 },
    { key: 'thirdPartyMerchantId', title: '三方商户号', width: 130 },
    { key: 'operator', title: '申请人', width: 110 },
    { key: 'operatorAccount', title: '申请人账号', width: 120 },
    { key: 'createTime', title: '申请时间', width: 160 },
    { key: 'source', title: '录入源', width: 110 },
    { key: 'clearReason', title: '申请清除原因', width: 200 },
    { key: 'auditPerson', title: '审核人', width: 110 },
    { key: 'auditResult', title: '审核结果', width: 110 },
    { key: 'auditTime', title: '审核时间', width: 160 },
  ];

  return (
    <div className="space-y-4">
      {/* 标题 + 导出 */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">清除商户记录</h2>
        <button
          onClick={handleExport}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center shadow-xs cursor-pointer"
        >
          <Download size={14} className="mr-1.5" /> 导出
        </button>
      </div>

      {/* 筛选区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-3">
          <Field label="商户名称">
            <input className={inputCls} placeholder="请输入" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} />
          </Field>
          <Field label="经营名称">
            <input className={inputCls} placeholder="请输入" value={operatingName} onChange={(e) => setOperatingName(e.target.value)} />
          </Field>
          <Field label="商户ID">
            <input className={inputCls} placeholder="请输入" value={merchantId} onChange={(e) => setMerchantId(e.target.value)} />
          </Field>
          <Field label="聚合商户号">
            <input className={inputCls} placeholder="请输入" value={aggregatedMerchantId} onChange={(e) => setAggregatedMerchantId(e.target.value)} />
          </Field>

          <Field label="入网审核状态">
            <M3Select value={auditStatus} onChange={(v) => setAuditStatus(v as string)} options={auditStatusOptions} searchable={false} />
          </Field>
          <Field label="所属通道">
            <M3Select value={channel} onChange={(v) => setChannel(v as string)} options={channelOptions} searchable={false} />
          </Field>
          <Field label="申请人">
            <input className={inputCls} placeholder="请输入" value={operator} onChange={(e) => setOperator(e.target.value)} />
          </Field>
          <Field label="申请人账号">
            <input className={inputCls} placeholder="请输入" value={operatorAccount} onChange={(e) => setOperatorAccount(e.target.value)} />
          </Field>

          <Field label="录入源">
            <M3Select value={source} onChange={(v) => setSource(v as string)} options={sourceOptions} searchable={false} />
          </Field>
          <Field label="是否批量申请">
            <M3Select value={batchFilter} onChange={(v) => setBatchFilter(v as string)} options={batchFilterOptions} searchable={false} />
          </Field>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={handleSearch}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 筛选
          </button>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
        </div>
      </div>

      {/* 列表区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4">
          {selectedIds.length > 0 && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-primary-200 bg-primary-50 px-4 py-3">
              <span className="text-sm font-medium text-primary-700">已选 {selectedIds.length} 条待审核记录</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openBatchAudit('pass')}
                  className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-primary-700 active:scale-[0.98] cursor-pointer"
                >
                  批量审核通过
                </button>
                <button
                  onClick={() => openBatchAudit('reject')}
                  className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 active:scale-[0.98] cursor-pointer"
                >
                  批量审核驳回
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
                >
                  清空选择
                </button>
              </div>
            </div>
          )}
          <div className="overflow-auto">
            <table className="w-full text-xs">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="w-10 px-3 py-3 text-center border-b border-slate-200">
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-primary-600"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected && !allSelected;
                    }}
                    onChange={toggleSelectAll}
                    aria-label="全选"
                  />
                </th>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    style={c.width ? { minWidth: c.width } : undefined}
                    className="px-3 py-3 text-left font-semibold whitespace-nowrap border-b border-slate-200"
                  >
                    {c.title}
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold whitespace-nowrap border-b border-slate-200 border-l border-slate-200 sticky right-0 z-20 bg-slate-50 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.05)]">操作</th>
              </tr>
            </thead>
            <tbody>
              {pagedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="py-16">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Inbox size={40} className="mb-2 opacity-60" />
                      <span className="text-xs font-medium">暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedData.map((r) => (
                  <tr
                    key={r.id}
                    className={`border-b border-slate-100 last:border-0 transition-colors group ${
                      selectedSet.has(r.id) ? 'bg-primary-50' : 'hover:bg-primary-50'
                    }`}
                  >
                    <td className="w-10 px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer accent-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                        checked={selectedSet.has(r.id)}
                        disabled={r.auditStatus !== '待审核' || !!r.isBatch}
                        onChange={() => toggleSelect(r.id)}
                        aria-label="选择"
                      />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">
                      {r.isBatch ? '—' : r.merchantId}
                    </td>
                    <td className="px-3 py-3 text-slate-800 font-medium whitespace-nowrap" title={r.isBatch ? '-（多个商户）' : r.merchantName}>
                      <div className="max-w-[200px] truncate">{r.isBatch ? '-（多个商户）' : r.merchantName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={r.operatingName}>
                      <div className="max-w-[150px] truncate">{r.isBatch ? '—' : r.operatingName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">
                      {r.isBatch ? '—' : r.aggregatedMerchantId}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {r.isBatch ? '—' : r.merchantAuditStatus}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      {r.isBatch ? '—' : r.channel}
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">
                      {r.isBatch ? '—' : r.auditStatus === '审核通过' ? r.thirdPartyMerchantId : '—'}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.operator}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.operatorAccount}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.createTime}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.source}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={r.isBatch ? '—' : `${r.clearType} ${r.clearReason}`}>
                      <div className="max-w-[300px] truncate flex items-center gap-2">
                        {r.isBatch ? (
                          '—'
                        ) : (
                          <>
                            <ClearReasonTag type={r.clearType} />
                            <span className="truncate">{r.clearReason}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.auditPerson}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                      <AuditStatusTag value={r.auditStatus} />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.auditTime}</td>
                    <td className="px-3 py-3 text-center whitespace-nowrap sticky right-0 z-10 bg-white group-hover:bg-primary-50 border-l border-slate-200 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.05)]">
                      {r.auditStatus === '待审核' && (
                        <>
                          <button
                            onClick={() => (r.isBatch ? openSingleBatchAudit(r) : setAuditTarget(r))}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            审核
                          </button>
                          <span className="text-slate-300 mx-2">|</span>
                        </>
                      )}
                      <button
                        onClick={() => (r.isBatch ? openSingleBatchAudit(r, true) : setDetailTarget(r))}
                        className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                      >
                        详情
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredData.length}
          pageSize={pageSize}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      <AuditModal
        record={auditTarget}
        onClose={() => setAuditTarget(null)}
        onAudit={handleAudit}
      />
      <AuditModal
        record={detailTarget}
        onClose={() => setDetailTarget(null)}
        onAudit={handleAudit}
        readOnly
      />
      {batchPassConfirmOpen && (
        <BatchPassConfirmModal
          count={selectedIds.length}
          onCancel={() => setBatchPassConfirmOpen(false)}
          onConfirm={handleBatchPass}
        />
      )}
      {batchRejectOpen && (
        <BatchRejectReasonModal
          count={selectedIds.length}
          onCancel={() => setBatchRejectOpen(false)}
          onConfirm={handleBatchReject}
        />
      )}
      {batchAuditItems && (
        <BatchAuditModal
          items={batchAuditItems}
          mode={batchMode}
          onClose={() => {
            setBatchAuditItems(null);
            setBatchMode(null);
            setBatchReadOnly(false);
            setSelectedIds([]);
          }}
          onAudit={handleAudit}
          readOnly={batchReadOnly}
        />
      )}
      </div>
    </div>
  );
}
