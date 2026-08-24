import React, { useState, useMemo } from 'react';
import { useDeviceDepositStore } from '../../store/useDeviceDepositStore';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../store/useAuthStore';
import {
  DeviceDepositRecordItem,
  DeviceTypeOption,
  PayChannelOption,
  AuditStatusOption,
  RefundMethodOption,
  RefundTypeOption,
} from '../../types/deviceDeposit';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import * as XLSX from 'xlsx';
import {
  CreditCard,
  Search,
  RotateCcw,
  Download,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Receipt,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  HelpCircle,
  Clock,
  UserCheck,
  ShieldAlert,
  Upload,
  Image as ImageIcon,
  Eye,
  Check,
  DollarSign,
  Users,
  CheckCheck,
  XCircle,
  FileCheck,
  Filter,
} from 'lucide-react';

// ─── 枚举选项定义 ─────────────────────────────────────────────────────────────
const DEVICE_TYPE_OPTIONS: { value: DeviceTypeOption; label: DeviceTypeOption }[] = [
  { value: '碰一下云音箱', label: '碰一下云音箱' },
  { value: '哆鑫宝碰码牌', label: '哆鑫宝碰码牌' },
  { value: '华智融云音响', label: '华智融云音响' },
  { value: '扫码王', label: '扫码王' },
  { value: '碰一下', label: '碰一下' },
];

const PAY_CHANNEL_OPTIONS: { value: PayChannelOption; label: PayChannelOption }[] = [
  { value: '畅捷通道', label: '畅捷通道' },
  { value: '易生通道', label: '易生通道' },
  { value: '国通通道', label: '国通通道' },
  { value: '微信通道', label: '微信通道' },
  { value: '国通收银台', label: '国通收银台' },
];

const AUDIT_STATUS_OPTIONS: { value: AuditStatusOption; label: AuditStatusOption }[] = [
  { value: '待审核', label: '待审核' },
  { value: '审核通过', label: '审核通过' },
  { value: '审核驳回', label: '审核驳回' },
];

const REFUND_TYPE_OPTIONS: { value: RefundTypeOption; label: RefundTypeOption }[] = [
  { value: '常规退款', label: '常规退款' },
  { value: '团队垫付', label: '团队垫付' },
];

const REFUND_METHOD_OPTIONS: { value: RefundMethodOption; label: RefundMethodOption }[] = [
  { value: '线上退款', label: '线上退款' },
  { value: '线下退款', label: '线下退款' },
];

export default function ServiceRefundAudit() {
  const {
    records,
    approveRefund,
    rejectRefund,
    batchApproveRefund,
    batchRejectRefund,
  } = useDeviceDepositStore();
  const { user } = useAuthStore();
  const { hasButton } = usePermission();

  const canApprove = hasButton('btn:finance:service-refund:approve');
  const canReject = hasButton('btn:finance:service-refund:reject');
  const canExport = hasButton('btn:finance:service-refund:download');
  const canDetail = hasButton('btn:finance:service-refund:detail');

  // ─── 筛选项状态（无标题区域，紧凑 MD3 风格） ────────────────────────────────
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [deviceSnFilter, setDeviceSnFilter] = useState('');
  const [applicantFilter, setApplicantFilter] = useState('');
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedDeviceTypes, setSelectedDeviceTypes] = useState<string[]>([]);
  const [selectedPayChannels, setSelectedPayChannels] = useState<string[]>([]);
  const [selectedRefundTypes, setSelectedRefundTypes] = useState<string[]>([]);
  const [selectedRefundMethods, setSelectedRefundMethods] = useState<string[]>([]);
  const [selectedAuditStatuses, setSelectedAuditStatuses] = useState<string[]>(['待审核']); // 默认聚焦待审核
  const [applyDateRange, setApplyDateRange] = useState<[string, string]>(['', '']);

  // ─── 多选批量操作 ─────────────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── 分页 ──────────────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───────────────────────────────────────────────────────────
  const [toastMsg, setToastMsg] = useState<{ text: React.ReactNode; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: React.ReactNode, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // ─── 弹窗状态 ─────────────────────────────────────────────────────────────
  // 1. 详情弹窗
  const [detailItem, setDetailItem] = useState<DeviceDepositRecordItem | null>(null);

  // 2. 凭证大图预览
  const [previewVoucherUrl, setPreviewVoucherUrl] = useState<string | null>(null);

  // 3. 单笔审核弹窗 (通过/驳回)
  const [auditModalAction, setAuditModalAction] = useState<{
    item: DeviceDepositRecordItem;
    action: 'approve' | 'reject';
  } | null>(null);
  const [auditOpinionInput, setAuditOpinionInput] = useState('');
  const [auditError, setAuditError] = useState('');

  // 4. 批量审核弹窗
  const [batchModalAction, setBatchModalAction] = useState<'approve' | 'reject' | null>(null);
  const [batchOpinionInput, setBatchOpinionInput] = useState('');

  // 提取系统所有团队供多选+搜索
  const teamOptions = useMemo(() => {
    const list = Array.from(new Set(records.map((r) => r.teamName).filter(Boolean)));
    return list.map((t) => ({ value: t, label: t }));
  }, [records]);

  // 筛选出有退款申请记录或待审核/已审核的记录
  const refundCandidates = useMemo(() => {
    return records.filter((r) => r.refundApplyTime || r.auditStatus !== '审核通过' || r.refundStatus === '已退款');
  }, [records]);

  // ─── 统计数据卡片计算 ──────────────────────────────────────────────────────
  const statistics = useMemo(() => {
    const pendingList = refundCandidates.filter((r) => r.auditStatus === '待审核');
    const approvedList = refundCandidates.filter((r) => r.auditStatus === '审核通过');
    const advanceList = refundCandidates.filter((r) => r.refundType === '团队垫付' && r.auditStatus === '待审核');

    const pendingCount = pendingList.length;
    const pendingAmount = pendingList.reduce((sum, r) => sum + (r.advanceAmount || r.payAmount), 0);

    const approvedCount = approvedList.length;
    const approvedAmount = approvedList.reduce((sum, r) => sum + (r.refundAmount || r.payAmount), 0);

    const advancePendingCount = advanceList.length;
    const advancePendingAmount = advanceList.reduce((sum, r) => sum + (r.advanceAmount || r.payAmount), 0);

    const onlineCount = pendingList.filter((r) => r.refundMethod === '线上退款').length;
    const offlineCount = pendingList.filter((r) => r.refundMethod === '线下退款').length;

    return {
      pendingCount,
      pendingAmount,
      approvedCount,
      approvedAmount,
      advancePendingCount,
      advancePendingAmount,
      onlineCount,
      offlineCount,
    };
  }, [refundCandidates]);

  // ─── 多维筛选过滤 ──────────────────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    return refundCandidates.filter((r) => {
      if (merchantNameFilter && !r.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (merchantNoFilter && !r.merchantNo.toLowerCase().includes(merchantNoFilter.toLowerCase().trim())) {
        return false;
      }
      if (deviceSnFilter && !r.deviceSn.toLowerCase().includes(deviceSnFilter.toLowerCase().trim())) {
        return false;
      }
      if (applicantFilter && !r.refundApplicant?.toLowerCase().includes(applicantFilter.toLowerCase().trim()) && !r.salesmanName.includes(applicantFilter.trim())) {
        return false;
      }
      if (selectedTeams.length > 0 && !selectedTeams.includes(r.teamName)) {
        return false;
      }
      if (selectedDeviceTypes.length > 0 && !selectedDeviceTypes.includes(r.deviceType)) {
        return false;
      }
      if (selectedPayChannels.length > 0 && !selectedPayChannels.includes(r.payChannel)) {
        return false;
      }
      if (selectedRefundTypes.length > 0 && (!r.refundType || !selectedRefundTypes.includes(r.refundType))) {
        return false;
      }
      if (selectedRefundMethods.length > 0 && (!r.refundMethod || !selectedRefundMethods.includes(r.refundMethod))) {
        return false;
      }
      if (selectedAuditStatuses.length > 0 && !selectedAuditStatuses.includes(r.auditStatus)) {
        return false;
      }
      if (applyDateRange[0] && (!r.refundApplyTime || r.refundApplyTime < applyDateRange[0])) {
        return false;
      }
      if (applyDateRange[1] && (!r.refundApplyTime || r.refundApplyTime > `${applyDateRange[1]} 23:59:59`)) {
        return false;
      }
      return true;
    });
  }, [
    refundCandidates,
    merchantNameFilter,
    merchantNoFilter,
    deviceSnFilter,
    applicantFilter,
    selectedTeams,
    selectedDeviceTypes,
    selectedPayChannels,
    selectedRefundTypes,
    selectedRefundMethods,
    selectedAuditStatuses,
    applyDateRange,
  ]);

  // 分页数据
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // 重置筛选
  const handleResetFilters = () => {
    setMerchantNameFilter('');
    setMerchantNoFilter('');
    setDeviceSnFilter('');
    setApplicantFilter('');
    setSelectedTeams([]);
    setSelectedDeviceTypes([]);
    setSelectedPayChannels([]);
    setSelectedRefundTypes([]);
    setSelectedRefundMethods([]);
    setSelectedAuditStatuses([]);
    setApplyDateRange(['', '']);
    setSelectedIds([]);
    setCurrentPage(1);
  };

  // ─── 批量选择 ─────────────────────────────────────────────────────────────
  const pendingRows = useMemo(() => {
    return paginatedRecords.filter((r) => r.auditStatus === '待审核');
  }, [paginatedRecords]);

  const isAllPendingSelected = pendingRows.length > 0 && pendingRows.every((r) => selectedIds.includes(r.id));

  const handleToggleSelectAll = () => {
    if (isAllPendingSelected) {
      const pendingIds = new Set(pendingRows.map((r) => r.id));
      setSelectedIds(selectedIds.filter((id) => !pendingIds.has(id)));
    } else {
      const newIds = Array.from(new Set([...selectedIds, ...pendingRows.map((r) => r.id)]));
      setSelectedIds(newIds);
    }
  };

  const handleToggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // ─── 单笔审核处理 ──────────────────────────────────────────────────────────
  const handleOpenAuditModal = (item: DeviceDepositRecordItem, action: 'approve' | 'reject') => {
    setAuditModalAction({ item, action });
    setAuditOpinionInput(action === 'approve' ? '核对无误，同意退还押金。' : '');
    setAuditError('');
  };

  const handleConfirmSingleAudit = () => {
    if (!auditModalAction) return;
    const { item, action } = auditModalAction;
    const auditorName = user?.username || '当前财务专员';

    if (action === 'reject' && !auditOpinionInput.trim()) {
      setAuditError('审核驳回必须填写驳回原因！');
      return;
    }

    if (action === 'approve') {
      const res = approveRefund(item.id, auditorName, auditOpinionInput.trim());
      if (res.success) {
        showToast(res.message, 'success');
        setAuditModalAction(null);
      } else {
        setAuditError(res.message);
      }
    } else {
      const res = rejectRefund(item.id, auditorName, auditOpinionInput.trim());
      if (res.success) {
        showToast(res.message, 'info');
        setAuditModalAction(null);
      } else {
        setAuditError(res.message);
      }
    }
  };

  // ─── 批量审核处理 ──────────────────────────────────────────────────────────
  const handleConfirmBatchAudit = () => {
    if (!batchModalAction || selectedIds.length === 0) return;
    const auditorName = user?.username || '当前财务专员';

    if (batchModalAction === 'approve') {
      const res = batchApproveRefund(selectedIds, auditorName, batchOpinionInput.trim() || '批量审核通过。');
      showToast(`成功批量审核通过 ${res.approvedCount} 笔押金退款单据！`, 'success');
    } else {
      if (!batchOpinionInput.trim()) {
        showToast('批量驳回必须填写驳回原因！', 'error');
        return;
      }
      const res = batchRejectRefund(selectedIds, auditorName, batchOpinionInput.trim());
      showToast(`成功批量驳回 ${res.rejectedCount} 笔押金退款单据！`, 'info');
    }
    setBatchModalAction(null);
    setSelectedIds([]);
  };

  // ─── 导出 Excel ────────────────────────────────────────────────────────────
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      showToast('当前暂无数据可导出！', 'info');
      return;
    }

    const data = filteredRecords.map((r, idx) => ({
      序号: idx + 1,
      流水单号: r.id,
      商户名称: r.merchantName,
      聚合商户号: r.merchantNo,
      '商户法人/结算人': r.legalPersonName || '—',
      设备SN: r.deviceSn,
      设备类型: r.deviceType,
      所属分公司: r.branchOffice || '—',
      所属运营中心: r.opsCenter || '—',
      所属团队: r.teamName,
      所属鑫战友: r.salesmanName,
      支付通道: r.payChannel,
      支付金额: r.payAmount.toFixed(2),
      退款类型: r.refundType || '常规退款',
      退款方式: r.refundMethod || '—',
      申请退款金额: (r.refundType === '团队垫付' && r.advanceAmount ? r.advanceAmount : r.payAmount).toFixed(2),
      垫付团队: r.advanceTeamName || '—',
      退款原因: r.refundReason || '—',
      申请人: r.refundApplicant || '—',
      申请时间: r.refundApplyTime || '—',
      审核状态: r.auditStatus,
      审核人: r.auditor || '—',
      审核时间: r.auditTime || '—',
      审核意见: r.auditOpinion || '—',
      退款状态: r.refundStatus,
      线下开户银行: r.bankName || '—',
      线下银行卡号: r.bankCardNo || '—',
      线下收款人: r.accountName || '—',
      线下联系电话: r.contactPhone || '—',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '押金退款审核明细');
    XLSX.writeFile(wb, `押金退款审核明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条押金退款审核记录！`, 'success');
  };

  return (
    <div className="p-6 space-y-5 text-xs">
      {/* Toast 提示 */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500 shrink-0" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500 shrink-0" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500 shrink-0" />}
          <div className="flex-1">{toastMsg.text}</div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 统计指标卡片（已去除任何页面标题卡片，紧凑排版） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. 待审核退款 */}
        <div className="bg-gradient-to-br from-amber-50/80 to-orange-50/40 dark:from-amber-950/40 dark:to-orange-950/20 rounded-2xl p-4 border border-amber-200/80 dark:border-amber-900/40 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <Clock size={15} className="text-amber-600" />
              待审核退款
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
              待处理
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">待审笔数：</span>
              <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono">
                {statistics.pendingCount}
              </span>
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">笔</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">待审金额：</span>
              <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono">
                ¥{statistics.pendingAmount.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-amber-700/80 dark:text-amber-400/80 pt-0.5 border-t border-amber-200/50 dark:border-amber-900/40 flex justify-between">
            <span>线上退款: {statistics.onlineCount} 笔</span>
            <span>线下退款: {statistics.offlineCount} 笔</span>
          </div>
        </div>

        {/* 2. 团队垫付待审核 */}
        <div className="bg-gradient-to-br from-purple-50/80 to-indigo-50/40 dark:from-purple-950/40 dark:to-indigo-950/20 rounded-2xl p-4 border border-purple-200/80 dark:border-purple-900/40 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
              <Users size={15} className="text-purple-600" />
              团队垫付待审
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400">
              垫付核销
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">垫付笔数：</span>
              <span className="text-lg font-black text-purple-600 dark:text-purple-400 font-mono">
                {statistics.advancePendingCount}
              </span>
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">笔</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">垫付金额：</span>
              <span className="text-lg font-black text-purple-600 dark:text-purple-400 font-mono">
                ¥{statistics.advancePendingAmount.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-purple-700/80 dark:text-purple-400/80 pt-0.5 border-t border-purple-200/50 dark:border-purple-900/40">
            * 团队垫付打款至团队账户并核验凭证
          </div>
        </div>

        {/* 3. 已审核通过 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
              <CheckCircle size={15} className="text-emerald-500" />
              已审核通过
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              准予退款
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">通过笔数：</span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {statistics.approvedCount}
              </span>
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">笔</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">通过金额：</span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                ¥{statistics.approvedAmount.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 dark:text-zinc-500 pt-0.5 border-t border-slate-100 dark:border-zinc-800">
            线上已原路下发 / 线下已完成打款
          </div>
        </div>

        {/* 4. 累计退款汇总 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Receipt size={15} className="text-blue-500" />
              退款总申请
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              全量押金退款
            </span>
          </div>
          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">总申请笔数：</span>
              <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                {refundCandidates.length}
              </span>
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">笔</span>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">当前过滤：</span>
              <span className="text-lg font-black text-primary-600 dark:text-primary-400 font-mono">
                {filteredRecords.length}
              </span>
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">笔</span>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 dark:text-zinc-500 pt-0.5 border-t border-slate-100 dark:border-zinc-800">
            实时联动库存管理支付设备押金记录
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 筛选区域（统一 MD3 风格，无冗余多选后缀提示词） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3.5">
          {/* 1. 商户名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">商户名称</label>
            <div className="relative">
              <input
                type="text"
                value={merchantNameFilter}
                onChange={(e) => setMerchantNameFilter(e.target.value)}
                placeholder="搜索商户名称..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 2. 聚合商户号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">聚合商户号</label>
            <div className="relative">
              <input
                type="text"
                value={merchantNoFilter}
                onChange={(e) => setMerchantNoFilter(e.target.value)}
                placeholder="搜索聚合商户号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 3. 设备SN */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">设备SN</label>
            <div className="relative">
              <input
                type="text"
                value={deviceSnFilter}
                onChange={(e) => setDeviceSnFilter(e.target.value)}
                placeholder="搜索设备SN..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 4. 申请人/业务员 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">申请人 / 鑫战友</label>
            <div className="relative">
              <input
                type="text"
                value={applicantFilter}
                onChange={(e) => setApplicantFilter(e.target.value)}
                placeholder="搜索申请人姓名..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 5. 所属团队 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属团队</label>
            <MultiSelect
              options={teamOptions}
              value={selectedTeams}
              onChange={setSelectedTeams}
              placeholder="全部所属团队"
              searchable={true}
            />
          </div>

          {/* 6. 设备类型 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">设备类型</label>
            <MultiSelect
              options={DEVICE_TYPE_OPTIONS}
              value={selectedDeviceTypes}
              onChange={setSelectedDeviceTypes}
              placeholder="全部设备类型"
              searchable={false}
            />
          </div>

          {/* 7. 支付通道 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">支付通道</label>
            <MultiSelect
              options={PAY_CHANNEL_OPTIONS}
              value={selectedPayChannels}
              onChange={setSelectedPayChannels}
              placeholder="全部支付通道"
              searchable={false}
            />
          </div>

          {/* 8. 退款类型 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款类型</label>
            <MultiSelect
              options={REFUND_TYPE_OPTIONS}
              value={selectedRefundTypes}
              onChange={setSelectedRefundTypes}
              placeholder="全部退款类型"
              searchable={false}
            />
          </div>

          {/* 9. 退款方式 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款方式</label>
            <MultiSelect
              options={REFUND_METHOD_OPTIONS}
              value={selectedRefundMethods}
              onChange={setSelectedRefundMethods}
              placeholder="全部退款方式"
              searchable={false}
            />
          </div>

          {/* 10. 审核状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">审核状态</label>
            <MultiSelect
              options={AUDIT_STATUS_OPTIONS}
              value={selectedAuditStatuses}
              onChange={setSelectedAuditStatuses}
              placeholder="全部审核状态"
              searchable={false}
            />
          </div>

          {/* 11. 申请时间 (DateRangePicker) */}
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">申请退款时间</label>
            <DateRangePicker
              startDate={applyDateRange[0]}
              endDate={applyDateRange[1]}
              onChange={(start, end) => setApplyDateRange([start, end])}
              placeholder="请选择退款申请时间范围"
            />
          </div>
        </div>

        {/* 筛选操作按钮 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 表头批量操作与导出栏 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
          <FileCheck size={17} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">押金退款审核单据明细</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredRecords.length}</strong> 条单据)
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* 批量审核按钮 */}
          {selectedIds.length > 0 && canApprove && (
            <button
              type="button"
              onClick={() => {
                setBatchModalAction('approve');
                setBatchOpinionInput('核对无误，批量审核通过。');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer animate-in fade-in"
            >
              <CheckCheck size={14} />
              批量通过 ({selectedIds.length})
            </button>
          )}

          {selectedIds.length > 0 && canReject && (
            <button
              type="button"
              onClick={() => {
                setBatchModalAction('reject');
                setBatchOpinionInput('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer animate-in fade-in"
            >
              <XCircle size={14} />
              批量驳回 ({selectedIds.length})
            </button>
          )}

          {canExport && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出 Excel
            </button>
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 押金退款审核列表 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllPendingSelected}
                    onChange={handleToggleSelectAll}
                    disabled={pendingRows.length === 0}
                    className="rounded border-slate-300 text-primary-500 focus:ring-primary-500/20 cursor-pointer disabled:cursor-not-allowed"
                    title={pendingRows.length === 0 ? '当前页暂无可审核的单据' : '全选当前页待审核单据'}
                  />
                </th>
                <th className="p-3 w-28 font-mono">流水单号</th>
                <th className="p-3 w-40">商户名称</th>
                <th className="p-3 w-32 font-mono">聚合商户号</th>
                <th className="p-3 w-32">商户法人/结算人</th>
                <th className="p-3 w-32 font-mono">设备SN</th>
                <th className="p-3 w-28">设备类型</th>
                <th className="p-3 w-28">支付通道</th>
                <th className="p-3 text-right w-24 font-mono">原支付金额</th>
                <th className="p-3 text-center w-24">退款类型</th>
                <th className="p-3 text-center w-24">退款方式</th>
                <th className="p-3 text-right w-28 font-mono">申请退款额</th>
                <th className="p-3 w-32">所属团队</th>
                <th className="p-3 w-28">所属鑫战友</th>
                <th className="p-3 w-48 truncate max-w-xs">退款原因</th>
                <th className="p-3 w-24">申请人</th>
                <th className="p-3 w-36 font-mono">申请时间</th>
                <th className="p-3 text-center w-24">审核状态</th>
                <th className="p-3 w-24">审核人</th>
                <th className="p-3 w-48 truncate max-w-xs">审核意见</th>
                <th className="p-3 text-center w-24">退款状态</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-36">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r) => {
                  const isPending = r.auditStatus === '待审核';
                  const isSelected = selectedIds.includes(r.id);
                  const refundDisplayAmount = r.refundType === '团队垫付' && r.advanceAmount ? r.advanceAmount : r.payAmount;

                  return (
                    <tr
                      key={r.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-primary-50/40 dark:bg-primary-950/20'
                          : 'hover:bg-slate-50/60 dark:hover:bg-zinc-800/30'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isPending}
                          onChange={() => handleToggleSelectRow(r.id)}
                          className="rounded border-slate-300 text-primary-500 focus:ring-primary-500/20 cursor-pointer disabled:cursor-not-allowed"
                        />
                      </td>

                      {/* 1. 流水单号 */}
                      <td className="p-3 font-mono font-bold text-slate-800 dark:text-zinc-200 text-[11px]">
                        {r.id}
                      </td>

                      {/* 2. 商户名称 */}
                      <td className="p-3 font-bold text-slate-900 dark:text-white truncate max-w-[160px]" title={r.merchantName}>
                        {r.merchantName}
                      </td>

                      {/* 3. 聚合商户号 */}
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-400 text-[11px]">
                        {r.merchantNo}
                      </td>

                      {/* 4. 商户法人/结算人 */}
                      <td className="p-3 font-semibold text-slate-800 dark:text-zinc-200">
                        {r.legalPersonName || '—'}
                      </td>

                      {/* 5. 设备SN */}
                      <td className="p-3 font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {r.deviceSn}
                      </td>

                      {/* 5. 设备类型 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold text-[11px] border border-indigo-200/60 dark:border-indigo-800/60">
                          {r.deviceType}
                        </span>
                      </td>

                      {/* 6. 支付通道 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold text-[11px] border border-blue-200/60 dark:border-blue-800/60">
                          {r.payChannel}
                        </span>
                      </td>

                      {/* 7. 原支付金额 */}
                      <td className="p-3 text-right font-mono text-slate-700 dark:text-zinc-300">
                        ¥ {r.payAmount.toFixed(2)}
                      </td>

                      {/* 8. 退款类型 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            r.refundType === '团队垫付'
                              ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                              : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800'
                          }`}
                        >
                          {r.refundType || '常规退款'}
                        </span>
                      </td>

                      {/* 9. 退款方式 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            r.refundMethod === '线上退款'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {r.refundMethod || '—'}
                        </span>
                      </td>

                      {/* 10. 申请退款金额 */}
                      <td className="p-3 text-right font-mono font-extrabold text-rose-600 dark:text-rose-400">
                        ¥ {refundDisplayAmount.toFixed(2)}
                      </td>

                      {/* 11. 所属团队 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {r.teamName}
                      </td>

                      {/* 12. 所属鑫战友 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.salesmanName}
                      </td>

                      {/* 13. 退款原因 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={r.refundReason || '—'}>
                        {r.refundReason || '—'}
                      </td>

                      {/* 14. 申请人 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {r.refundApplicant || '—'}
                      </td>

                      {/* 15. 申请时间 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.refundApplyTime || '—'}
                      </td>

                      {/* 16. 审核状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.auditStatus === '审核通过'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : r.auditStatus === '待审核'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {r.auditStatus}
                        </span>
                      </td>

                      {/* 17. 审核人 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {r.auditor || '—'}
                      </td>

                      {/* 18. 审核意见 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={r.auditOpinion || '—'}>
                        {r.auditOpinion || '—'}
                      </td>

                      {/* 19. 退款状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            r.refundStatus === '已退款'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                              : r.refundStatus === '退款失败'
                              ? 'bg-red-100 text-red-800 border-red-300'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {r.refundStatus}
                        </span>
                      </td>

                      {/* 20. 操作列 */}
                      <td className="p-3 text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-2.5">
                          {canDetail && (
                            <button
                              type="button"
                              onClick={() => setDetailItem(r)}
                              className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-xs hover:underline cursor-pointer"
                            >
                              详情
                            </button>
                          )}

                          {isPending && canApprove && (
                            <button
                              type="button"
                              onClick={() => handleOpenAuditModal(r, 'approve')}
                              className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-bold text-xs hover:underline cursor-pointer"
                            >
                              通过
                            </button>
                          )}

                          {isPending && canReject && (
                            <button
                              type="button"
                              onClick={() => handleOpenAuditModal(r, 'reject')}
                              className="text-rose-600 hover:text-rose-700 dark:text-rose-400 font-bold text-xs hover:underline cursor-pointer"
                            >
                              驳回
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={22} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <FileCheck size={28} className="text-slate-300 dark:text-zinc-700" />
                      <p>暂无符合条件的押金退款审核单据</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页组件 */}
        {filteredRecords.length > 0 && (
          <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
            <Pagination
              currentPage={currentPage}
              totalItems={filteredRecords.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 详情弹窗 (5.1 订单内容 + 5.2 退款内容 + 凭证大图查看) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  押金退款单据详情 · {detailItem.merchantName}
                </h3>
                <p className="text-slate-400 font-mono text-xs mt-0.5">
                  流水单号: {detailItem.id} ｜ 设备SN: {detailItem.deviceSn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* 5.1 订单内容 */}
              <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                <h4 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                  <CreditCard size={15} />
                  5.1 原始订单内容
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户名称</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.merchantName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">聚合商户号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantNo}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户手机号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantPhone}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">设备类型</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">{detailItem.deviceType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">设备SN</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">{detailItem.deviceSn}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付通道</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{detailItem.payChannel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.payTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">缴纳押金金额</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">¥ {detailItem.payAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属分公司</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.branchOffice || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属运营中心</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.opsCenter || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属团队</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.teamName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属鑫战友</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.salesmanName}</span>
                  </div>
                </div>
              </div>

              {/* 5.2 退款内容 */}
              <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                <h4 className="font-bold text-rose-600 dark:text-rose-400 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                  <RotateCcw size={15} />
                  5.2 退款申请与审核明细
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款类型</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                      detailItem.refundType === '团队垫付'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {detailItem.refundType || '常规退款'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款方式</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.refundMethod || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">申请退款金额</span>
                    <span className="font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                      ¥ {(detailItem.refundType === '团队垫付' && detailItem.advanceAmount ? detailItem.advanceAmount : detailItem.payAmount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">申请时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.refundApplyTime || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">申请人</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.refundApplicant || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核状态</span>
                    <span className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                      detailItem.auditStatus === '审核通过'
                        ? 'bg-emerald-100 text-emerald-700'
                        : detailItem.auditStatus === '待审核'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}>
                      {detailItem.auditStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核人</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.auditor || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.auditTime || '—'}</span>
                  </div>

                  {/* 线下退款打款结算账户信息 */}
                  {detailItem.refundMethod === '线下退款' && (
                    <div className="sm:col-span-2 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-700 space-y-2 mt-1">
                      <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                        <Building2 size={13} />
                        {detailItem.refundType === '团队垫付' ? '团队打款结算账户信息' : '商户线下打款结算账户信息'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        {detailItem.refundType !== '团队垫付' && (
                          <div>商户法人/结算人：<strong className="text-slate-800 dark:text-zinc-200">{detailItem.legalPersonName}</strong></div>
                        )}
                        <div>收款账户名：<strong className="text-slate-800 dark:text-zinc-200">{detailItem.accountName || detailItem.legalPersonName}</strong></div>
                        <div>开户银行：<span className="text-slate-700 dark:text-zinc-300">{detailItem.bankName || '—'}</span></div>
                        <div>银行卡号：<span className="font-mono text-slate-700 dark:text-zinc-300">{detailItem.bankCardNo || '—'}</span></div>
                        <div className="sm:col-span-2">联系电话：<span className="font-mono text-slate-700 dark:text-zinc-300">{detailItem.contactPhone || '—'}</span></div>
                      </div>
                    </div>
                  )}

                  {/* 团队垫付明细展示 */}
                  {detailItem.refundType === '团队垫付' && (
                    <div className="sm:col-span-2 p-3 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-200/80 dark:border-purple-800/60 space-y-2 mt-1">
                      <div className="font-bold text-purple-700 dark:text-purple-300 text-xs flex items-center gap-1.5">
                        <Users size={13} />
                        团队垫付明细
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div>垫付团队：<strong>{detailItem.advanceTeamName || '—'}</strong></div>
                        <div>垫付金额：<strong className="text-rose-600 font-mono">¥ {detailItem.advanceAmount?.toFixed(2) || '0.00'}</strong></div>
                        <div className="sm:col-span-2">垫付原因：<span>{detailItem.advanceReason || '—'}</span></div>
                        {detailItem.advanceVoucher && (
                          <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                            <span className="text-slate-500">垫付凭证：</span>
                            <button
                              type="button"
                              onClick={() => setPreviewVoucherUrl(detailItem.advanceVoucher || null)}
                              className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-semibold cursor-pointer underline"
                            >
                              <Eye size={13} />
                              查看凭证原图
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="sm:col-span-2 pt-1 border-t border-slate-200/50 dark:border-zinc-700/50">
                    <div className="text-slate-500 dark:text-zinc-400 mb-1">退款原因：</div>
                    <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 leading-relaxed">
                      {detailItem.refundReason || '暂无退款原因说明'}
                    </div>
                  </div>

                  {detailItem.auditOpinion && (
                    <div className="sm:col-span-2 pt-1">
                      <div className="text-slate-500 dark:text-zinc-400 mb-1">财务审核意见：</div>
                      <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/40 rounded-xl border border-amber-200/70 dark:border-amber-900/60 text-slate-800 dark:text-zinc-200 leading-relaxed font-semibold">
                        {detailItem.auditOpinion}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 凭证大图预览弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {previewVoucherUrl && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="relative max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl p-4 shadow-2xl border border-slate-800 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setPreviewVoucherUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3">垫付凭证大图预览</h4>
            <img
              src={previewVoucherUrl}
              alt="垫付凭证"
              className="max-h-[70vh] rounded-2xl object-contain border border-slate-200 dark:border-zinc-800"
            />
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 单笔审核弹窗 (通过 / 驳回) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {auditModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {auditModalAction.action === 'approve' ? (
                  <>
                    <CheckCircle size={18} className="text-emerald-500" />
                    审核通过退款申请
                  </>
                ) : (
                  <>
                    <XCircle size={18} className="text-rose-500" />
                    驳回退款申请
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setAuditModalAction(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {auditError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{auditError}</span>
              </div>
            )}

            <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl space-y-1.5 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
              <div>商户名称：<strong className="text-slate-900 dark:text-white font-sans">{auditModalAction.item.merchantName}</strong></div>
              <div>设备SN号：<strong>{auditModalAction.item.deviceSn}</strong></div>
              <div>退款类型：<strong className="text-purple-600">{auditModalAction.item.refundType || '常规退款'}</strong>（{auditModalAction.item.refundMethod}）</div>
              <div>退款金额：<strong className="text-rose-600 font-bold">¥ {(auditModalAction.item.refundType === '团队垫付' && auditModalAction.item.advanceAmount ? auditModalAction.item.advanceAmount : auditModalAction.item.payAmount).toFixed(2)}</strong></div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                {auditModalAction.action === 'approve' ? '审核意见（可选）' : <><span className="text-rose-500 mr-0.5">*</span>驳回原因（必填）</>}
              </label>
              <textarea
                rows={3}
                value={auditOpinionInput}
                onChange={(e) => {
                  setAuditOpinionInput(e.target.value);
                  if (auditError) setAuditError('');
                }}
                placeholder={auditModalAction.action === 'approve' ? '请输入财务审核意见...' : '请输入驳回的具体原因...'}
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAuditModalAction(null)}
                className="px-4 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleAudit}
                className={`px-5 py-2 rounded-xl font-bold text-white shadow-xs transition-colors cursor-pointer ${
                  auditModalAction.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {auditModalAction.action === 'approve' ? '确认通过退款' : '确认驳回申请'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 批量审核弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {batchModalAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {batchModalAction === 'approve' ? (
                  <>
                    <CheckCheck size={18} className="text-emerald-500" />
                    批量审核通过 ({selectedIds.length} 笔)
                  </>
                ) : (
                  <>
                    <XCircle size={18} className="text-rose-500" />
                    批量驳回退款申请 ({selectedIds.length} 笔)
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setBatchModalAction(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-slate-600 dark:text-zinc-400">
              您已选中 <strong className="text-primary-600 font-mono text-sm">{selectedIds.length}</strong> 笔待审核退款单据，确认要批量执行
              {batchModalAction === 'approve' ? '【通过】' : '【驳回】'}操作吗？
            </p>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                {batchModalAction === 'approve' ? '批量审核意见（可选）' : <><span className="text-rose-500 mr-0.5">*</span>批量驳回原因（必填）</>}
              </label>
              <textarea
                rows={3}
                value={batchOpinionInput}
                onChange={(e) => setBatchOpinionInput(e.target.value)}
                placeholder={batchModalAction === 'approve' ? '请输入批量审核意见...' : '请输入批量驳回的原因...'}
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBatchModalAction(null)}
                className="px-4 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchAudit}
                className={`px-5 py-2 rounded-xl font-bold text-white shadow-xs transition-colors cursor-pointer ${
                  batchModalAction === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                确认批量{batchModalAction === 'approve' ? '通过' : '驳回'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
