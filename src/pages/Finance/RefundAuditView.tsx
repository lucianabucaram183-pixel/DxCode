import React, { useState, useMemo } from 'react';
import { useRefundStore, RefundRecord } from '../../store/useRefundStore';
import { useAppDeviceStore } from '../../store/useAppDeviceStore';
import { useMenuStore } from '../../store/useMenuStore';
import { usePermission } from '../../hooks/usePermission';
import Pagination from '../../components/ui/Pagination';
import DateRangePicker from '../../components/ui/DateRangePicker';
import { getDeviceCategory } from '../../constants/deviceCategories';
import {
  Search,
  RotateCcw,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  Eye,
  Check,
  HelpCircle,
  Receipt,
  AppWindow,
  ChevronDown,
  Building2,
  CreditCard,
  Building,
  FileSpreadsheet,
  FileText,
  ShieldCheck
} from 'lucide-react';

interface RefundAuditViewProps {
  type: 'service' | 'app';
  title: string;
}

const AUDIT_STATUS_MAP = {
  pending: { label: '待审核', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  approved: { label: '审核通过', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  rejected: { label: '审核拒绝', color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

const REFUND_STATUS_MAP = {
  pending: { label: '待退款', color: 'bg-slate-500/10 text-slate-600 border-slate-500/20' },
  refunding: { label: '退款中', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  success: { label: '退款成功', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  failed: { label: '退款失败', color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

const REFUND_METHOD_MAP = {
  online: { label: '线上退款', color: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20' },
  offline: { label: '线下退款', color: 'bg-blue-500/10 text-blue-700 border-blue-500/20' },
};

const REFUND_TYPE_MAP = {
  full: '全额退款',
  partial: '部分退款',
};

function RefundBillDetailSection({ item, type }: { item: RefundRecord; type: 'service' | 'app' }) {
  return (
    <div className="space-y-3 font-mono text-xs">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 leading-relaxed">
        <div>
          <span className="text-slate-400 block text-[11px]">退款流水编号</span>
          <span className="font-bold text-slate-900 dark:text-white font-mono">{item.id}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">申请类型</span>
          <span className="font-semibold text-primary-600 dark:text-primary-400">
            {item.type === 'app' ? '智慧经营商品退款' : (item.type === 'service' ? '押金服务费退款' : '增值业务退款')}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">申请退款金额</span>
          <span className="font-black text-rose-600 dark:text-rose-400 text-sm">¥{item.amount.toFixed(2)}</span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">商户名称</span>
          <span className="font-bold text-slate-800 dark:text-zinc-200 truncate block" title={item.merchantName}>{item.merchantName}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">聚合商户号</span>
          <span className="font-mono text-slate-700 dark:text-zinc-300">{item.merchantNo || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">商户联系手机</span>
          <span className="font-mono text-slate-700 dark:text-zinc-300">{item.merchantPhone || '—'}</span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">{type === 'app' ? '关联商品' : '关联机具/SN'}</span>
          <span className="font-semibold text-slate-800 dark:text-zinc-200">
            {item.deviceType || '—'}
            {item.deviceNo && item.deviceNo !== item.merchantNo && (
              <span className="text-[11px] text-slate-400 font-normal ml-1">({item.deviceNo})</span>
            )}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">原始订单金额</span>
          <span className="font-semibold text-slate-700 dark:text-zinc-300">
            {item.originalAmount ? `¥${item.originalAmount.toFixed(2)}` : `¥${item.amount.toFixed(2)}`}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">退款方式</span>
          <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${REFUND_METHOD_MAP[item.refundMethod].color}`}>
            {REFUND_METHOD_MAP[item.refundMethod].label}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">审核状态</span>
          <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${AUDIT_STATUS_MAP[item.auditStatus]?.color || 'border-slate-300'}`}>
            {AUDIT_STATUS_MAP[item.auditStatus]?.label || item.auditStatus}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">退款状态</span>
          <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${REFUND_STATUS_MAP[item.refundStatus]?.color || 'border-slate-300'}`}>
            {REFUND_STATUS_MAP[item.refundStatus]?.label || item.refundStatus}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">退款订单号</span>
          <span className="font-mono text-slate-700 dark:text-zinc-300">{item.refundOrderNo || '—'}</span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">申请人</span>
          <span className="font-medium text-slate-800 dark:text-zinc-200">{item.applicant}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">申请时间</span>
          <span className="font-mono text-slate-600 dark:text-zinc-400 text-[11px]">{item.applyTime}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">所属团队</span>
          <span className="text-slate-800 dark:text-zinc-200">{item.teamName || '—'}</span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">所属分公司</span>
          <span className="text-slate-800 dark:text-zinc-200">{item.branchOffice || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">所属运营中心</span>
          <span className="text-slate-800 dark:text-zinc-200">{item.opsCenter || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">所属鑫战友/业务员</span>
          <span className="text-slate-800 dark:text-zinc-200">{item.partnerName || item.partnerAccount || '—'}</span>
        </div>

        <div>
          <span className="text-slate-400 block text-[11px]">支付通道</span>
          <span className="text-slate-800 dark:text-zinc-200">{item.payChannel || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">支付时间</span>
          <span className="font-mono text-slate-600 dark:text-zinc-400 text-[11px]">{item.payTime || '—'}</span>
        </div>
        <div>
          <span className="text-slate-400 block text-[11px]">退款完成时间</span>
          <span className="font-mono text-slate-600 dark:text-zinc-400 text-[11px]">{item.refundTime || '—'}</span>
        </div>

        {item.refundMethod === 'offline' && item.bankInfo && (
          <div className="col-span-2 sm:col-span-3 p-3 bg-blue-50/70 dark:bg-blue-950/40 rounded-xl border border-blue-200/70 dark:border-blue-800/60 space-y-1">
            <div className="font-bold text-blue-800 dark:text-blue-300 text-xs flex items-center gap-1.5">
              <CreditCard size={14} />
              <span>线下退款银行账户资料</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-blue-900 dark:text-blue-200 pt-1">
              <div><span className="text-blue-600/80 dark:text-blue-400">开户银行：</span>{item.bankInfo.bankName}</div>
              <div><span className="text-blue-600/80 dark:text-blue-400">银行卡号：</span>{item.bankInfo.bankCardNo}</div>
              <div><span className="text-blue-600/80 dark:text-blue-400">账户名：</span>{item.bankInfo.accountName}</div>
              <div><span className="text-blue-600/80 dark:text-blue-400">联系电话：</span>{item.bankInfo.contactPhone}</div>
            </div>
          </div>
        )}

        <div className="col-span-2 sm:col-span-3">
          <span className="text-slate-400 block text-[11px] mb-1">退款申请原因 / 备注说明</span>
          <div className="text-slate-700 dark:text-zinc-300 font-sans bg-white dark:bg-zinc-900 p-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 leading-relaxed">
            {item.refundReason || item.remark || '无备注信息'}
          </div>
        </div>

        {item.auditStatus !== 'pending' && (
          <div className="col-span-2 sm:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-amber-50/60 dark:bg-amber-950/40 rounded-xl border border-amber-200/60 dark:border-amber-800/60">
            <div>
              <span className="text-amber-700/80 dark:text-amber-400 text-[11px] block">审核人</span>
              <span className="font-medium text-slate-800 dark:text-zinc-200">{item.auditor || '—'}</span>
            </div>
            <div>
              <span className="text-amber-700/80 dark:text-amber-400 text-[11px] block">审核时间</span>
              <span className="font-mono text-slate-800 dark:text-zinc-200">{item.auditTime || '—'}</span>
            </div>
            <div>
              <span className="text-amber-700/80 dark:text-amber-400 text-[11px] block">审核意见</span>
              <span className="text-slate-800 dark:text-zinc-200">{item.auditOpinion || '—'}</span>
            </div>
          </div>
        )}

        {/* 审核状态为审核通过且退款状态为退款失败时，只保留退款状态和退款失败原因 */}
        {item.auditStatus === 'approved' && item.refundStatus === 'failed' && (
          <div className="col-span-2 sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200/60 dark:border-rose-800/60">
            <div>
              <span className="text-rose-700/80 dark:text-rose-400 text-[11px] block">退款状态</span>
              <span className="font-semibold text-rose-600 dark:text-rose-400">退款失败</span>
            </div>
            <div>
              <span className="text-rose-700/80 dark:text-rose-400 text-[11px] block">退款失败原因</span>
              <span className="text-slate-800 dark:text-zinc-200 font-sans">{item.refundFailReason || '渠道原路退回冲退失败'}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RefundAuditView({ type, title }: RefundAuditViewProps) {
  const pageTitle = type === 'app' ? '智慧经营退款审核' : title;
  const { records, approveRefund, rejectRefund, batchApproveRefund, batchRejectRefund } = useRefundStore();
  const { hasButton } = usePermission();

  const canDetail = type === 'app' ? hasButton('btn:finance:app-refund:detail') : hasButton('btn:finance:service-refund:detail');
  const canApprove = type === 'app' ? hasButton('btn:finance:app-refund:approve') : hasButton('btn:finance:service-refund:approve');
  const canReject = type === 'app' ? hasButton('btn:finance:app-refund:reject') : hasButton('btn:finance:service-refund:reject');
  const canExport = type === 'app' ? hasButton('btn:finance:app-refund:download') : hasButton('btn:finance:service-refund:download');

  // 需求 4.2: 拆分为独立的筛选项
  const [merchantNameInput, setMerchantNameInput] = useState('');
  const [merchantNoInput, setMerchantNoInput] = useState('');
  const [deviceNoInput, setDeviceNoInput] = useState('');
  const [applicantInput, setApplicantInput] = useState('');
  const [auditStatus, setAuditStatus] = useState('all');
  const [refundStatus, setRefundStatus] = useState('all');
  /** 申请退款时间范围（YYYY-MM-DD 起 / 止） */
  const [applyDateRange, setApplyDateRange] = useState<[string, string]>(['', '']);
  /** 退款成功时间范围（退款成功时间即审核人操作完成时间） */
  const [refundDateRange, setRefundDateRange] = useState<[string, string]>(['', '']);

  // 所属团队多选 Filter
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);

  // Selected Rows for Batch Action
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Modals State
  const [auditModalItem, setAuditModalItem] = useState<RefundRecord | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<RefundRecord | null>(null);
  const [auditOpinion, setAuditOpinion] = useState('');

  // Category Filtered Records
  const categoryRecords = useMemo(() => {
    return records.filter((r) => r.type === type);
  }, [records, type]);

  // Extract All Available Teams for Multi-select
  const availableTeams = useMemo(() => {
    return Array.from(new Set(categoryRecords.map((r) => r.teamName).filter(Boolean)));
  }, [categoryRecords]);

  // Statistics
  const statistics = useMemo(() => {
    const pendingList = categoryRecords.filter((r) => r.auditStatus === 'pending');
    const approvedList = categoryRecords.filter((r) => r.auditStatus === 'approved');

    const pendingCount = pendingList.length;
    const pendingAmount = pendingList.reduce((sum, r) => sum + r.amount, 0);
    const approvedCount = approvedList.length;
    const approvedAmount = approvedList.reduce((sum, r) => sum + r.amount, 0);

    return { pendingCount, pendingAmount, approvedCount, approvedAmount };
  }, [categoryRecords]);

  // 需求 4.2: 独立拆分筛选过滤
  const filteredRecords = useMemo(() => {
    return categoryRecords.filter((r) => {
      if (merchantNameInput && !r.merchantName.toLowerCase().includes(merchantNameInput.toLowerCase())) return false;
      if (merchantNoInput && !r.merchantNo.toLowerCase().includes(merchantNoInput.toLowerCase())) return false;
      if (deviceNoInput && !r.deviceNo.toLowerCase().includes(deviceNoInput.toLowerCase())) return false;
      if (applicantInput && !r.applicant.toLowerCase().includes(applicantInput.toLowerCase()) && !r.merchantPhone.includes(applicantInput)) return false;
      if (auditStatus !== 'all' && r.auditStatus !== auditStatus) return false;
      if (refundStatus !== 'all' && r.refundStatus !== refundStatus) return false;
      if (selectedTeams.length > 0 && (!r.teamName || !selectedTeams.includes(r.teamName))) return false;

      // 申请退款时间范围（按申请时间日期过滤）
      const applyDate = (r.applyTime || '').slice(0, 10);
      if (applyDateRange[0] && (!applyDate || applyDate < applyDateRange[0])) return false;
      if (applyDateRange[1] && (!applyDate || applyDate > applyDateRange[1])) return false;

      // 退款成功时间范围（退款成功时间即审核人操作完成时间；未退款成功的记录不命中）
      const refundDate = (r.refundTime || '').slice(0, 10);
      if (refundDateRange[0] && (!refundDate || refundDate < refundDateRange[0])) return false;
      if (refundDateRange[1] && (!refundDate || refundDate > refundDateRange[1])) return false;

      return true;
    });
  }, [categoryRecords, merchantNameInput, merchantNoInput, deviceNoInput, applicantInput, auditStatus, refundStatus, selectedTeams, applyDateRange, refundDateRange]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Checkbox Handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const pendingIds = paginatedRecords.filter((r) => r.auditStatus === 'pending').map((r) => r.id);
      setSelectedIds(pendingIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds([...selectedIds, id]);
    } else {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    }
  };

  const handleReset = () => {
    setMerchantNameInput('');
    setMerchantNoInput('');
    setDeviceNoInput('');
    setApplicantInput('');
    setAuditStatus('all');
    setRefundStatus('all');
    setApplyDateRange(['', '']);
    setRefundDateRange(['', '']);
    setSelectedTeams([]);
    setSelectedIds([]);
    setCurrentPage(1);
  };

  const toggleTeamSelect = (team: string) => {
    if (selectedTeams.includes(team)) {
      setSelectedTeams(selectedTeams.filter((t) => t !== team));
    } else {
      setSelectedTeams([...selectedTeams, team]);
    }
  };

  // 需求 4.3: 审核通过联动【智慧经营团队利润表】增加一条扣除记录
  const handleSingleAudit = (isApprove: boolean) => {
    if (!auditModalItem) return;
    const operator = localStorage.getItem('user_name') || '财务专员';
    if (isApprove) {
      approveRefund(auditModalItem.id, operator, auditOpinion);
      if (type === 'app') {
        useAppDeviceStore.getState().addDeductionRecord({
          appName: auditModalItem.deviceType || '智慧经营商品',
          price: auditModalItem.originalAmount || auditModalItem.amount,
          purchaseDate: auditModalItem.applyTime?.slice(0, 10) || new Date().toISOString().slice(0, 10),
          merchantName: auditModalItem.merchantName,
          merchantBizName: auditModalItem.nickname || auditModalItem.merchantName,
          merchantNo: auditModalItem.merchantNo || auditModalItem.deviceNo,
          salesmanName: auditModalItem.partnerName || auditModalItem.applicant || '业务员',
          salesmanAccount: auditModalItem.partnerAccount || auditModalItem.merchantPhone || '13800000000',
          branchName: auditModalItem.branchOffice || '广东分公司',
          opsCenterName: auditModalItem.opsCenter || '深圳运营中心',
          teamName: auditModalItem.teamName || '华南先锋团队',
          amount: auditModalItem.amount,
        });
      }
      showToast(`退款单据 [${auditModalItem.id}] 审核通过！已自动向【智慧经营团队利润表】增加扣除记录。`, 'success');
    } else {
      rejectRefund(auditModalItem.id, operator, auditOpinion);
      showToast(`退款单据 [${auditModalItem.id}] 已拒绝退款。`, 'info');
    }
    setAuditModalItem(null);
  };

  const handleBatchApprove = () => {
    if (selectedIds.length === 0) return;
    const operator = localStorage.getItem('user_name') || '财务专员';
    const { approvedCount, skippedOfflineCount } = batchApproveRefund(selectedIds, operator);

    if (type === 'app') {
      selectedIds.forEach((id) => {
        const item = records.find((r) => r.id === id);
        if (item && item.refundMethod !== 'offline') {
          useAppDeviceStore.getState().addDeductionRecord({
            appName: item.deviceType || '智慧经营商品',
            price: item.originalAmount || item.amount,
            purchaseDate: item.applyTime?.slice(0, 10) || new Date().toISOString().slice(0, 10),
            merchantName: item.merchantName,
            merchantBizName: item.nickname || item.merchantName,
            merchantNo: item.merchantNo || item.deviceNo,
            salesmanName: item.partnerName || item.applicant || '业务员',
            salesmanAccount: item.partnerAccount || item.merchantPhone || '13800000000',
            branchName: item.branchOffice || '广东分公司',
            opsCenterName: item.opsCenter || '深圳运营中心',
            teamName: item.teamName || '华南先锋团队',
            amount: item.amount,
          });
        }
      });
    }

    if (skippedOfflineCount > 0) {
      showToast(
        `批量通过 ${approvedCount} 笔线上退款！并自动扣除对应团队利润（忽略 ${skippedOfflineCount} 笔线下退款）。`,
        'info'
      );
    } else {
      showToast(`批量通过 ${approvedCount} 笔退款成功！已同步向【智慧经营团队利润表】增加扣除记录。`, 'success');
    }
    setSelectedIds([]);
  };

  const handleBatchReject = () => {
    if (selectedIds.length === 0) return;
    const operator = localStorage.getItem('user_name') || '财务专员';
    const { rejectedCount, skippedOfflineCount } = batchRejectRefund(selectedIds, operator);
    showToast(`一键批量拒绝 ${rejectedCount} 笔退款！`, 'info');
    setSelectedIds([]);
  };

  // 需求 4.1: 点击按钮后根据列表内容导出 Excel 表格
  const handleDownload = () => {
    const headers = [
      '退款编号',
      '商户名称',
      '聚合商户号',
      '机具/订单号',
      '退款商品/设备',
      '产品子类',
      '申请退款金额',
      '退款类型',
      '退款方式',
      '申请人',
      '申请时间',
      '所属分公司',
      '所属运营中心',
      '所属团队',
      '审核状态',
      '退款状态',
      '退款失败原因',
      '退款原因'
    ];
    const rows = filteredRecords.map((r) => [
      r.id,
      r.merchantName,
      r.merchantNo,
      r.deviceNo,
      r.deviceType,
      getDeviceCategory(r.deviceType) || '—',
      r.amount.toFixed(2),
      r.refundType === 'full' ? '全额退款' : '部分退款',
      r.refundMethod === 'online' ? '线上退款' : '线下退款',
      r.applicant,
      r.applyTime,
      r.branchOffice || '—',
      r.opsCenter || '—',
      r.teamName || '—',
      AUDIT_STATUS_MAP[r.auditStatus]?.label || r.auditStatus,
      REFUND_STATUS_MAP[r.refundStatus]?.label || r.refundStatus,
      r.refundFailReason || '—',
      r.remark || '—'
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${pageTitle}_导出明细_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast(`${pageTitle}明细数据导出成功！`, 'info');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold max-w-md ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/80 dark:border-amber-800 dark:text-amber-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}



      {/* Top Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">待审核退款笔数</div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            {statistics.pendingCount} <span className="text-xs font-normal text-slate-400">笔</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">待审核退款总金额</div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            ¥{statistics.pendingAmount.toFixed(2)}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">已审核通过笔数</div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            {statistics.approvedCount} <span className="text-xs font-normal text-slate-400">笔</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">已下发退款总金额</div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            ¥{statistics.approvedAmount.toFixed(2)}
          </div>
        </div>
      </div>

      {/* 需求 4.2: 筛选区域，把合并搜索拆分为独立的筛选项 */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
            <input
              type="text"
              value={merchantNameInput}
              onChange={(e) => setMerchantNameInput(e.target.value)}
              placeholder="搜索商户名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
            <input
              type="text"
              value={merchantNoInput}
              onChange={(e) => setMerchantNoInput(e.target.value)}
              placeholder="搜索聚合商户号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              {type === 'app' ? '商品订单号' : '机具SN号'}
            </label>
            <input
              type="text"
              value={deviceNoInput}
              onChange={(e) => setDeviceNoInput(e.target.value)}
              placeholder={type === 'app' ? '搜索商品订单号' : '搜索机具SN号'}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请人姓名/账号</label>
            <input
              type="text"
              value={applicantInput}
              onChange={(e) => setApplicantInput(e.target.value)}
              placeholder="搜索申请人姓名或手机号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* 所属团队多选 Dropdown */}
          <div className="relative">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属团队 (多选)</label>
            <button
              type="button"
              onClick={() => setTeamDropdownOpen(!teamDropdownOpen)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 flex items-center justify-between text-left"
            >
              <span className="truncate">
                {selectedTeams.length === 0 ? '全部团队' : `已选择 (${selectedTeams.length}) 项`}
              </span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {teamDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-30 p-2 max-h-48 overflow-y-auto custom-scrollbar">
                {availableTeams.length > 0 ? (
                  availableTeams.map((team) => (
                    <label
                      key={team}
                      onClick={() => toggleTeamSelect(team)}
                      className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
                    >
                      <input type="checkbox" checked={selectedTeams.includes(team)} onChange={() => {}} className="rounded text-primary-500" />
                      <span className="truncate">{team}</span>
                    </label>
                  ))
                ) : (
                  <div className="text-slate-400 p-2 text-center">暂无团队可选</div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核状态</label>
            <select
              value={auditStatus}
              onChange={(e) => setAuditStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">全部审核状态</option>
              <option value="pending">待审核</option>
              <option value="approved">审核通过</option>
              <option value="rejected">审核拒绝</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">退款状态</label>
            <select
              value={refundStatus}
              onChange={(e) => setRefundStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">全部退款状态</option>
              <option value="pending">待退款</option>
              <option value="refunding">退款中</option>
              <option value="success">退款成功</option>
              <option value="failed">退款失败</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请退款时间</label>
            <DateRangePicker
              startDate={applyDateRange[0]}
              endDate={applyDateRange[1]}
              onChange={(start, end) => setApplyDateRange([start, end])}
              placeholder="请选择申请退款时间范围"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核时间</label>
            <DateRangePicker
              startDate={refundDateRange[0]}
              endDate={refundDateRange[1]}
              onChange={(start, end) => setRefundDateRange([start, end])}
              placeholder="请选择审核时间范围"
            />
          </div>
        </div>

        {/* 需求 4.1: 把导出退款明细按钮放到筛选区域 [重置] 按钮后方 */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 text-xs">
          <div className="text-slate-400 font-mono">共找到 {filteredRecords.length} 笔退款单据记录</div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
            >
              <Search size={14} />
              查询
            </button>
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} />
              重置
            </button>
            {canExport && (
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <Download size={14} />
                导出退款明细
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Batch Operations Bar */}
      {selectedIds.length > 0 && (canApprove || canReject) && (
        <div className="p-3.5 bg-primary-50 dark:bg-primary-950/60 border border-primary-200 dark:border-primary-800/80 rounded-2xl flex items-center justify-between animate-in fade-in duration-200 text-xs">
          <div className="flex items-center gap-2 font-semibold text-primary-700 dark:text-primary-300">
            <Check size={16} />
            <span>已勾选 {selectedIds.length} 项待审核的退款单据</span>
          </div>
          <div className="flex items-center gap-3">
            {canApprove && (
              <button
                onClick={handleBatchApprove}
                className="px-3.5 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                一键批量审核通过
              </button>
            )}
            {canReject && (
              <button
                onClick={handleBatchReject}
                className="px-3.5 py-1.5 bg-rose-600 text-white hover:bg-rose-700 rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                一键批量审核拒绝
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 w-10">
                  <input
                    type="checkbox"
                    checked={
                      paginatedRecords.filter((r) => r.auditStatus === 'pending').length > 0 &&
                      paginatedRecords.filter((r) => r.auditStatus === 'pending').every((r) => selectedIds.includes(r.id))
                    }
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded text-primary-500"
                  />
                </th>
                <th className="px-4 py-3.5">退款流水编号</th>
                <th className="px-4 py-3.5">商户信息</th>
                <th className="px-4 py-3.5">{type === 'app' ? '商品名称' : '退款设备名称'}</th>
                <th className="px-4 py-3.5">产品子类</th>
                <th className="px-4 py-3.5">申请退款金额</th>
                <th className="px-4 py-3.5">退款方式</th>
                <th className="px-4 py-3.5">申请人/时间</th>
                <th className="px-4 py-3.5">所属团队</th>
                <th className="px-4 py-3.5">审核状态</th>
                <th className="px-4 py-3.5">退款状态</th>
                <th className="px-4 py-3.5">审核人/时间</th>
                <th className="px-4 py-3.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRecords.map((r) => {
                const isPending = r.auditStatus === 'pending';
                const isSelected = selectedIds.includes(r.id);

                return (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={!isPending}
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(r.id, e.target.checked)}
                        className="rounded text-primary-500 disabled:opacity-30"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white">{r.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{r.merchantName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.merchantNo}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary-600">{r.deviceType}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-primary-500/10 text-primary-600 border-primary-500/20">
                        {getDeviceCategory(r.deviceType) || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-rose-600 dark:text-rose-400">¥{r.amount.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${REFUND_METHOD_MAP[r.refundMethod].color}`}>
                        {REFUND_METHOD_MAP[r.refundMethod].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.applicant}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.applyTime}</div>
                    </td>
                    <td className="px-4 py-3">{r.teamName || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${AUDIT_STATUS_MAP[r.auditStatus].color}`}>
                        {AUDIT_STATUS_MAP[r.auditStatus].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${REFUND_STATUS_MAP[r.refundStatus].color}`}>
                        {REFUND_STATUS_MAP[r.refundStatus].label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.auditor ? (
                        <>
                          <div className="font-medium">{r.auditor}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{r.auditTime || '—'}</div>
                        </>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canDetail && (
                          <button
                            onClick={() => setDetailModalItem(r)}
                            className="px-2 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                          >
                            详情
                          </button>
                        )}
                        {isPending && (canApprove || canReject) && (
                          <button
                            onClick={() => {
                              setAuditModalItem(r);
                              setAuditOpinion('');
                            }}
                            className="px-2.5 py-1 bg-primary-500 text-white hover:bg-primary-600 rounded-md text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                          >
                            审核
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRecords.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* MODAL 1: 单条审核 Modal (全量显示详情页面的单据数据并支持录入审核意见) */}
      {auditModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-4 text-xs max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-primary-500/10 text-primary-600 rounded-xl">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">退款申请人工审核</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    请核对下方退款单据全量明细后，填写审核意见并确认审核结果
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAuditModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
              <RefundBillDetailSection item={auditModalItem} type={type} />

              <div className="space-y-1.5 p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700">
                <label className="block font-bold text-slate-800 dark:text-zinc-200">
                  审核意见 / 审批备注
                </label>
                <textarea
                  rows={3}
                  value={auditOpinion}
                  onChange={(e) => setAuditOpinion(e.target.value)}
                  placeholder="请输入审核意见（审核驳回建议详细说明原因）..."
                  className="w-full p-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={() => setAuditModalItem(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              {canReject && (
                <button
                  type="button"
                  onClick={() => handleSingleAudit(false)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl font-semibold cursor-pointer transition-colors"
                >
                  拒绝退款
                </button>
              )}
              {canApprove && (
                <button
                  type="button"
                  onClick={() => handleSingleAudit(true)}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
                >
                  审核通过
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: 单条详情 Modal (全量展示退款单据数据) */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-4 text-xs max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-600 rounded-xl">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">退款申请单据详情</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    查看退款单据完整业务流转、商户信息、商品/设备及支付数据
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
              <RefundBillDetailSection item={detailModalItem} type={type} />
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
              <button
                type="button"
                onClick={() => setDetailModalItem(null)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
