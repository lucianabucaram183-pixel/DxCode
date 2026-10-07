import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, Inbox, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import M3Select from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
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
  bankActivity: string;
  rejectReason?: string;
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
    bankActivity: '民生南京分行活动',
  },
  {
    id: '2',
    merchantId: 'S1002',
    createTime: '2026-09-21 11:20:00',
    merchantName: '上海鑫源科技发展有限公司',
    operatingName: '经营1002',
    aggregatedMerchantId: '5728491036284759',
    auditStatus: '待审核',
    channel: '乐刷',
    merchantNature: '企业',
    settlementType: '对公',
    thirdPartyMerchantId: '800000002',
    operator: '李运营',
    operatorAccount: '13900139000',
    clearType: '商户无法参加银行活动',
    clearReason: '活动门槛要求月交易≥50万，该商户长期不达标',
    source: '多鑫创联App',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-21 15:00:00',
    orgStructure: '华东大区 / 上海分公司 / 渠道二组',
    bankActivity: '浦发上海分行活动',
  },
  {
    id: '3',
    merchantId: 'S1003',
    createTime: '2026-09-18 09:15:00',
    merchantName: '广州百汇电子商务有限公司',
    operatingName: '经营1003',
    aggregatedMerchantId: '1048573291048573',
    auditStatus: '审核驳回',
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
    bankActivity: '招商广州分行活动',
  },
  {
    id: '4',
    merchantId: 'S1004',
    createTime: '2026-09-22 16:45:00',
    merchantName: '深圳鹏程物流有限公司',
    operatingName: '经营1004',
    aggregatedMerchantId: '9876543210987654',
    auditStatus: '审核通过',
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
    bankActivity: '平安深圳分行活动',
  },
  {
    id: '5',
    merchantId: 'S1005',
    createTime: '2026-09-23 13:30:00',
    merchantName: '杭州锦绣文化传播有限公司',
    operatingName: '经营1005',
    aggregatedMerchantId: '3847561928374651',
    auditStatus: '待审核',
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
    bankActivity: '中信杭州分行活动',
  },
  {
    id: '6',
    merchantId: 'S1006',
    createTime: '2026-09-19 08:50:00',
    merchantName: '南京瑞丰进出口贸易有限公司',
    operatingName: '经营1006',
    aggregatedMerchantId: '7263548192736451',
    auditStatus: '审核通过',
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
    bankActivity: '民生南京分行活动',
  },
  {
    id: '7',
    merchantId: 'S1007',
    createTime: '2026-09-24 10:20:00',
    merchantName: '成都锦城餐饮管理有限公司',
    operatingName: '经营1007',
    aggregatedMerchantId: '9182736459182736',
    auditStatus: '审核通过',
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
    bankActivity: '光大成都分行活动',
  },
  {
    id: '8',
    merchantId: 'S1008',
    createTime: '2026-09-25 15:00:00',
    merchantName: '武汉光谷信息技术有限公司',
    operatingName: '经营1008',
    aggregatedMerchantId: '5647382915647382',
    auditStatus: '待审核',
    channel: '乐刷',
    merchantNature: '企业',
    settlementType: '对公',
    thirdPartyMerchantId: '800000008',
    operator: '王主管',
    operatorAccount: '13700137001',
    clearType: '商户无法参加银行活动',
    clearReason: '行业类目不在活动支持范围内，营业执照已注销',
    source: '多鑫创联App',
    auditPerson: '—',
    auditTime: '—',
    clearTime: '—',
    deviceBinding: '无绑定任何设备',
    serviceFeeRefund: '已线下退款',
    serviceFeeRefundTime: '2026-09-25 17:00:00',
    orgStructure: '华中大区 / 武汉分公司 / 渠道二组',
    bankActivity: '兴业武汉分行活动',
  },
  {
    id: '9',
    merchantId: 'S1009',
    createTime: '2026-09-17 09:30:00',
    merchantName: '西安大唐文化旅游有限公司',
    operatingName: '经营1009',
    aggregatedMerchantId: '8374609756097560',
    auditStatus: '审核通过',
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
    bankActivity: '华夏西安分行活动',
  },
  {
    id: '10',
    merchantId: 'S1010',
    createTime: '2026-09-26 11:10:00',
    merchantName: '重庆山城建设工程有限公司',
    operatingName: '经营1010',
    aggregatedMerchantId: '1928374651928374',
    auditStatus: '审核驳回',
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
    bankActivity: '广发重庆分行活动',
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
  { value: '多鑫创联App', label: '多鑫创联App' },
  { value: '管理后台', label: '管理后台' },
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
    未提交: 'bg-blue-50 text-blue-700 border-blue-200',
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

/** 审核弹窗 */
function AuditModal({
  record,
  onClose,
  onAudit,
}: {
  record: ClearRecord | null;
  onClose: () => void;
  onAudit: (id: string, status: string, rejectReason: string) => void;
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
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-800">商户清除审核</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="space-y-4 px-6 py-5 max-h-[60vh] overflow-y-auto">
          {/* 上半部分：商户基础信息（重点显示） */}
          <div className="rounded-xl bg-gradient-to-r from-primary-50 to-blue-50 border border-primary-100 p-4 space-y-3">
            <div className="flex gap-2 items-baseline">
              <span className="w-28 shrink-0 text-right text-sm font-semibold text-slate-600">商户名称：</span>
              <span className="flex-1 text-base font-bold text-slate-900 break-all">{record.merchantName}</span>
            </div>
            <div className="flex gap-2 items-baseline">
              <span className="w-28 shrink-0 text-right text-sm font-semibold text-slate-600">聚合商户号：</span>
              <span className="flex-1 text-base font-bold text-slate-900 font-mono break-all">{record.aggregatedMerchantId}</span>
            </div>
            <div className="flex gap-2 items-center">
              <span className="w-28 shrink-0 text-right text-sm font-semibold text-slate-600">商户入网审核状态：</span>
              <StatusTag value={record.auditStatus} />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-primary-100 text-xs">
              <div>
                <span className="text-slate-500">三方商户号：</span>
                <span className="text-slate-800 font-mono break-all">{record.auditStatus === '审核通过' ? record.thirdPartyMerchantId : '—'}</span>
              </div>
              <div>
                <span className="text-slate-500">所属通道：</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">{record.channel}</span>
              </div>
            </div>
          </div>

          {/* 下半部分：清除所需信息 */}
          <div className="space-y-3">
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">设备绑定情况：</span>
              <span className="flex-1 text-slate-800 break-all">{record.deviceBinding}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">服务费退款情况：</span>
              <span className="flex-1 text-slate-800 break-all">{record.serviceFeeRefund}，{record.serviceFeeRefundTime}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">申请人：</span>
              <span className="flex-1 text-slate-800 break-all">{record.operator}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">申请人账号：</span>
              <span className="flex-1 text-slate-800 break-all">{record.operatorAccount}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">组织架构信息：</span>
              <span className="flex-1 text-slate-800 break-all">{record.orgStructure}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">录入源：</span>
              <span className="flex-1 text-slate-800 break-all">{record.source}</span>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="w-28 shrink-0 text-right font-semibold text-slate-500">申请清除原因：</span>
              <span className="flex-1 text-slate-800 break-all">「{record.clearType}」{record.clearReason}</span>
            </div>
          </div>

          {/* 底部：审核驳回原因 */}
          <div className="flex gap-2 text-xs pt-1">
            <span className="w-28 shrink-0 text-right font-semibold text-slate-500">审核驳回原因：</span>
            <div className="flex-1">
              <textarea
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (error) setError('');
                }}
                rows={3}
                placeholder="请填写驳回原因（至少 5 个字）"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
              />
              {error && <p className="mt-1 text-rose-600">{error}</p>}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={handleReject}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-500 hover:bg-rose-600 transition-colors cursor-pointer"
          >
            审核驳回
          </button>
          <button
            onClick={handlePass}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors cursor-pointer"
          >
            审核通过
          </button>
        </div>
      </div>
    </div>
  );
}

/** 查看审核驳回原因弹窗 */
function RejectReasonModal({ record, onClose }: { record: ClearRecord | null; onClose: () => void }) {
  if (!record) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-slate-800 mb-4">审核驳回原因</h3>
        <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl min-h-[80px] break-all">
          {record.rejectReason || '—'}
        </p>
        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

/** 商户详情弹窗（图片样式：label 在上、value 在下，5 列网格） */
function DetailModal({ record, onClose }: { record: ClearRecord | null; onClose: () => void }) {
  if (!record) return null;
  const fields = [
    { label: '商户名称', value: record.merchantName },
    { label: '经营名称', value: record.operatingName },
    { label: '商户性质', value: record.merchantNature },
    { label: '聚合商户号', value: record.aggregatedMerchantId },
    { label: '三方商户号', value: record.auditStatus === '审核通过' ? record.thirdPartyMerchantId : '—' },
    { label: '业务员账号', value: record.operatorAccount },
    { label: '审核状态', value: <StatusTag value={record.auditStatus} /> },
    { label: '入网时间', value: record.createTime },
    { label: '所属通道', value: record.channel },
    { label: '报名银行活动', value: record.bankActivity },
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-semibold text-slate-800">商户详情</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="px-6 py-6">
          <div className="grid grid-cols-5 gap-x-6 gap-y-6">
            {fields.map((it) => (
              <div key={it.label} className="min-w-0">
                <div className="text-xs text-slate-500 mb-1.5">{it.label}</div>
                <div className="text-sm font-semibold text-slate-900 break-all">{it.value}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end border-t border-slate-100 px-6 py-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MerchantClearRecords() {
  const [records, setRecords] = useState<ClearRecord[]>(MOCK_RECORDS);
  const [auditTarget, setAuditTarget] = useState<ClearRecord | null>(null);
  const [rejectViewTarget, setRejectViewTarget] = useState<ClearRecord | null>(null);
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
  const [createRange, setCreateRange] = useState<[string, string]>(['', '']);
  const [clearRange, setClearRange] = useState<[string, string]>(['', '']);

  const [filteredData, setFilteredData] = useState<ClearRecord[]>(records);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const handleSearch = () => {
    let result = records;
    if (merchantName.trim()) result = result.filter((r) => r.merchantName.includes(merchantName.trim()));
    if (operatingName.trim()) result = result.filter((r) => r.operatingName.includes(operatingName.trim()));
    if (merchantId.trim()) result = result.filter((r) => r.merchantId.includes(merchantId.trim()));
    if (aggregatedMerchantId.trim()) result = result.filter((r) => r.aggregatedMerchantId.includes(aggregatedMerchantId.trim()));
    if (auditStatus !== '全部') result = result.filter((r) => r.auditStatus === auditStatus);
    if (channel !== '全部') result = result.filter((r) => r.channel === channel);
    if (operator.trim()) result = result.filter((r) => r.operator.includes(operator.trim()));
    if (operatorAccount.trim()) result = result.filter((r) => r.operatorAccount.includes(operatorAccount.trim()));
    if (source !== '全部') result = result.filter((r) => r.source === source);
    if (createRange[0] && createRange[1]) {
      result = result.filter(
        (r) => r.createTime >= `${createRange[0]} 00:00:00` && r.createTime <= `${createRange[1]} 23:59:59`,
      );
    }
    if (clearRange[0] && clearRange[1]) {
      result = result.filter(
        (r) => r.clearTime !== '—' && r.clearTime >= `${clearRange[0]} 00:00:00` && r.clearTime <= `${clearRange[1]} 23:59:59`,
      );
    }
    setFilteredData(result);
    setCurrentPage(1);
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
    setCreateRange(['', '']);
    setClearRange(['', '']);
    setFilteredData(records);
    setCurrentPage(1);
  };

  const handleExport = () => {
    const headers = [
      '商户ID', '创建时间', '商户名称', '经营名称', '聚合商户号', '审核状态',
      '所属通道', '商户性质', '结算类型', '三方商户号', '申请人', '申请人账号',
      '清除类型', '录入源', '申请清除原因', '审核人', '审核时间', '清除时间',
    ];
    const rows = filteredData.map((r) => [
      r.merchantId, r.createTime, r.merchantName, r.operatingName, r.aggregatedMerchantId,
      r.auditStatus, r.channel, r.merchantNature, r.settlementType, r.auditStatus === '审核通过' ? r.thirdPartyMerchantId : '—',
      r.operator, r.operatorAccount, r.clearType, r.source, r.clearReason, r.auditPerson, r.auditTime, r.clearTime,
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

  const columns = [
    { key: 'merchantId', title: '商户ID', width: 90 },
    { key: 'createTime', title: '创建时间', width: 160 },
    { key: 'merchantName', title: '商户名称', width: 200 },
    { key: 'operatingName', title: '经营名称', width: 150 },
    { key: 'aggregatedMerchantId', title: '聚合商户号', width: 170 },
    { key: 'auditStatus', title: '审核状态', width: 110 },
    { key: 'channel', title: '所属通道', width: 100 },
    { key: 'merchantNature', title: '商户性质', width: 100 },
    { key: 'settlementType', title: '结算类型', width: 100 },
    { key: 'thirdPartyMerchantId', title: '三方商户号', width: 130 },
    { key: 'operator', title: '申请人', width: 110 },
    { key: 'operatorAccount', title: '申请人账号', width: 120 },
    { key: 'source', title: '录入源', width: 110 },
    { key: 'clearReason', title: '申请清除原因', width: 200 },
    { key: 'auditPerson', title: '审核人', width: 110 },
    { key: 'auditTime', title: '审核时间', width: 160 },
    { key: 'clearTime', title: '清除时间', width: 160 },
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

          <Field label="审核状态">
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
          <Field label="创建时间">
            <DateRangePicker
              startDate={createRange[0] || undefined}
              endDate={createRange[1] || undefined}
              onChange={(s, e) => setCreateRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <div className="flex items-center gap-2 min-w-0">
            <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">清除时间：</label>
            <div className="flex-1 min-w-0">
              <DateRangePicker
                startDate={clearRange[0] || undefined}
                endDate={clearRange[1] || undefined}
                onChange={(s, e) => setClearRange([s || '', e || ''])}
                placeholder="请选择开始日期 - 请选择结束日期"
              />
            </div>
          </div>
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
          <div className="overflow-auto">
            <table className="w-full text-xs">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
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
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-primary-50 transition-colors group">
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.merchantId}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.createTime}</td>
                    <td className="px-3 py-3 text-slate-800 font-medium whitespace-nowrap" title={r.merchantName}>
                      <div className="max-w-[200px] truncate">{r.merchantName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={r.operatingName}>
                      <div className="max-w-[150px] truncate">{r.operatingName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">{r.aggregatedMerchantId}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusTag value={r.auditStatus} />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        {r.channel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.merchantNature}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.settlementType}</td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">
                      {r.auditStatus === '审核通过' ? r.thirdPartyMerchantId : '—'}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.operator}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.operatorAccount}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.source}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={`「${r.clearType}」${r.clearReason}`}>
                      <div className="max-w-[300px] truncate">「{r.clearType}」{r.clearReason}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.auditPerson}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.auditTime}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.clearTime}</td>
                    <td className="px-3 py-3 text-center whitespace-nowrap sticky right-0 z-10 bg-white group-hover:bg-primary-50 border-l border-slate-200 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.05)]">
                      {r.auditStatus === '待审核' && (
                        <>
                          <button
                            onClick={() => setAuditTarget(r)}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            审核
                          </button>
                          <span className="text-slate-300 mx-2">|</span>
                        </>
                      )}
                      {r.auditStatus === '审核驳回' && (
                        <>
                          <button
                            onClick={() => setRejectViewTarget(r)}
                            className="text-rose-600 hover:text-rose-700 font-semibold transition-colors cursor-pointer"
                          >
                            查看审核驳回原因
                          </button>
                          <span className="text-slate-300 mx-2">|</span>
                        </>
                      )}
                      <button
                        onClick={() => setDetailTarget(r)}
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
      <RejectReasonModal
        record={rejectViewTarget}
        onClose={() => setRejectViewTarget(null)}
      />
      <DetailModal
        record={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
      </div>
    </div>
  );
}
