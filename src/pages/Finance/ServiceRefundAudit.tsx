import React, { useState, useMemo } from 'react';
import { useDeviceDepositStore } from '../../store/useDeviceDepositStore';
import { usePermission } from '../../hooks/usePermission';
import { getDeviceCategory } from '../../constants/deviceCategories';
import {
  DeviceDepositRecordItem,
  DeviceTypeOption,
  PayChannelOption,
  RefundMethodOption,
  RefundTypeOption,
  RefundSourceOption,
  RefundApprovalNode,
  RefundApprovalStatus,
  RefundAuditStage,
} from '../../types/deviceDeposit';
import {
  REFUND_AUDIT_STAGES,
  auditStageTodoText,
  getAuditStage,
  isPendingAuditStage,
  isRejectedAuditStage,
  nextStageOnApprove,
} from '../../utils/refundAuditStage';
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
  X,
  Receipt,
  Calendar,
  Layers,
  Sparkles,
  HelpCircle,
  Clock,
  UserCheck,
  ShieldAlert,
  Upload,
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
  { value: '碰一下云音箱Alihzrpyx', label: '碰一下云音箱Alihzrpyx' },
  { value: '哆鑫宝碰码牌pmp', label: '哆鑫宝碰码牌pmp' },
  { value: '华智融云音响MDP810', label: '华智融云音响MDP810' },
  { value: '扫码王MP0003', label: '扫码王MP0003' },
  { value: '碰一下pyp', label: '碰一下pyp' },
];

const PAY_CHANNEL_OPTIONS: { value: PayChannelOption; label: PayChannelOption }[] = [
  { value: '畅捷通道', label: '畅捷通道' },
  { value: '易生通道', label: '易生通道' },
  { value: '国通通道', label: '国通通道' },
  { value: '微信通道', label: '微信通道' },
  { value: '国通收银台', label: '国通收银台' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

const REFUND_TYPE_OPTIONS: { value: RefundTypeOption; label: string }[] = [
  { value: '多鑫退款', label: '多鑫退款' },
  { value: '团队退款', label: '团队退款' },
];

const REFUND_SOURCE_OPTIONS: { value: RefundSourceOption; label: RefundSourceOption }[] = [
  { value: '展业人员', label: '展业人员' },
  { value: '团队客服', label: '团队客服' },
  { value: '多鑫客服', label: '多鑫客服' },
];

/** 审核状态筛选项（即三级审批的 7 个阶段值） */
const AUDIT_STAGE_OPTIONS: { value: RefundAuditStage; label: string }[] = REFUND_AUDIT_STAGES.map((stage) => ({
  value: stage,
  label: stage,
}));

/** 审核阶段徽标配色 */
const auditStageBadgeClass = (stage: RefundAuditStage): string => {
  if (isPendingAuditStage(stage)) {
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
  }
  if (isRejectedAuditStage(stage)) {
    return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
  }
  return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
};

const REFUND_METHOD_OPTIONS: { value: RefundMethodOption; label: string }[] = [
  { value: '线上原路退回', label: '线上原路退回' },
  { value: '多鑫转账', label: '多鑫转账' },
  { value: '个人已垫付', label: '个人已垫付' },
  { value: '团队转账', label: '团队转账' },
];

/** 审批节点状态徽标配色 */
const APPROVAL_STATUS_STYLE: Record<RefundApprovalStatus, string> = {
  已提交: 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 border-slate-200 dark:border-zinc-700',
  已通过: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 border',
  已驳回: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 border',
  待审核: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 border',
  进行中: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 border',
};

/** 多级审批时间轴（按传入顺序展示，调用方已按时间倒序排列） */
const ApprovalTimeline = ({
  nodes,
  onPreviewAttachment,
}: {
  nodes: RefundApprovalNode[];
  onPreviewAttachment?: (url?: string) => void;
}) => (
  <ol className="relative border-l-2 border-slate-200 dark:border-zinc-700 ml-2 space-y-3.5 mt-1">
    {nodes.map((n, i) => (
      <li key={i} className="ml-4">
        <span
          className={`absolute -left-[9px] w-4 h-4 rounded-full border-2 border-white dark:border-zinc-900 ${
            n.status === '已通过'
              ? 'bg-emerald-500'
              : n.status === '已驳回'
              ? 'bg-rose-500'
              : n.status === '待审核'
              ? 'bg-amber-400'
              : n.status === '进行中'
              ? 'bg-blue-500'
              : 'bg-slate-400'
          }`}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-zinc-100 text-xs">{n.title}</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${APPROVAL_STATUS_STYLE[n.status]}`}>
            {n.status}
          </span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
          {n.operator}
          {n.time ? ` · ${n.time}` : ' · 待处理'}
        </div>
        {n.opinion && (
          <div
            className={`mt-1 text-[11px] rounded-lg p-1.5 leading-relaxed ${
              n.status === '已驳回'
                ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/60 font-semibold'
                : 'text-slate-600 dark:text-zinc-300 bg-slate-50 dark:bg-zinc-800'
            }`}
          >
            {n.status === '已驳回' ? `驳回原因：${n.opinion}` : n.opinion}
          </div>
        )}
        {n.attachmentName && (
          <button
            type="button"
            onClick={() => onPreviewAttachment?.(n.attachmentUrl)}
            className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary-600 hover:text-primary-700 font-semibold cursor-pointer"
          >
            <Eye size={12} />
            支付回单：{n.attachmentName}
          </button>
        )}
      </li>
    ))}
  </ol>
);

/**
 * 审核详情时间轴节点裁剪：
 * - 审批完成节点（已通过 / 已驳回）全部展示
 * - 待审批节点（待审核 / 进行中）只展示一个（多个待审批节点压缩为一条）
 * - 已提交节点始终展示
 */
const compactApprovalNodes = (nodes: RefundApprovalNode[]): RefundApprovalNode[] => {
  let pendingShown = false;
  return nodes.filter((n) => {
    const isPending = n.status === '待审核' || n.status === '进行中';
    if (isPending) {
      if (pendingShown) return false;
      pendingShown = true;
    }
    return true;
  });
};

export default function ServiceRefundAudit() {
  const {
    records,
    approveRefund,
    rejectRefund,
    batchApproveRefund,
    batchRejectRefund,
  } = useDeviceDepositStore();
  const { hasButton, currentUserAccount } = usePermission();

  const canApprove = hasButton('btn:finance:service-refund:approve');
  const canReject = hasButton('btn:finance:service-refund:reject');
  const canExport = hasButton('btn:finance:service-refund:download');
  const canDetail = hasButton('btn:finance:service-refund:detail');

  // 押金退款设置：多鑫客服人工审核关闭时不会产生待审核单据，审核操作仅受按钮权限控制
  const auditRoleAllowed = (_refundType?: RefundTypeOption) => true;

  // ─── 筛选项状态（无标题区域，紧凑 MD3 风格） ────────────────────────────────
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [deviceSnFilter, setDeviceSnFilter] = useState('');
  const [applicantFilter, setApplicantFilter] = useState('');
  const [legalPersonFilter, setLegalPersonFilter] = useState('');
  const [selectedDeviceTypes, setSelectedDeviceTypes] = useState<string[]>([]);
  const [selectedPayChannels, setSelectedPayChannels] = useState<string[]>([]);
  const [selectedRefundTypes, setSelectedRefundTypes] = useState<string[]>([]);
  const [selectedRefundMethods, setSelectedRefundMethods] = useState<string[]>([]);
  // 审核状态 = 三级审批阶段（团队客服待审核 / 团队客服已驳回 / 多鑫客服待审核 / …）
  const [selectedAuditStatuses, setSelectedAuditStatuses] = useState<string[]>([]);
  // 审核人：缺省为空（不默认按当前登录账号过滤），支持按审核人的用户名称/账号搜索
  const [auditorAccountFilter, setAuditorAccountFilter] = useState('');
  const [selectedRefundSources, setSelectedRefundSources] = useState<string[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [branchOfficeFilter, setBranchOfficeFilter] = useState('');
  const [opsCenterFilter, setOpsCenterFilter] = useState('');
  const [applyDateRange, setApplyDateRange] = useState<[string, string]>(['', '']);
  const [auditDateRange, setAuditDateRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ──────────────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 批量选择 ─────────────────────────────────────────────────────────────
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── Toast 提示 ───────────────────────────────────────────────────────────
  const [toastMsg, setToastMsg] = useState<{ text: React.ReactNode; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: React.ReactNode, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // ─── 弹窗状态 ─────────────────────────────────────────────────────────────
  // 1. 凭证大图查看
  const [previewVoucherUrl, setPreviewVoucherUrl] = useState<string | null>(null);

  // 2. 详情弹窗 (5.1 + 5.2)
  const [detailItem, setDetailItem] = useState<DeviceDepositRecordItem | null>(null);

  // 3. 审核页面（详情 / 审核操作 / 审核记录）
  const [auditTargetItem, setAuditTargetItem] = useState<DeviceDepositRecordItem | null>(null);
  // 当前审核目标所处阶段（团队客服 → 多鑫客服 → 多鑫财务）
  const auditTargetStage: RefundAuditStage = auditTargetItem ? getAuditStage(auditTargetItem) : '团队客服待审核';
  const [auditActionType, setAuditActionType] = useState<'approve' | 'reject'>('approve');
  const [auditOpinionInput, setAuditOpinionInput] = useState('');
  const [auditError, setAuditError] = useState('');
  // 团队退款审核通过时必传的支付回单（图片，≤5MB）
  const [auditReceipt, setAuditReceipt] = useState('');

  // 4. 批量审核弹窗
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchActionType, setBatchActionType] = useState<'approve' | 'reject'>('approve');
  const [batchOpinionInput, setBatchOpinionInput] = useState('');
  const [batchError, setBatchError] = useState('');

  // 提取系统所有团队供多选+搜索
  const teamOptions = useMemo(() => {
    const list = Array.from(new Set(records.map((r) => r.teamName).filter(Boolean)));
    return list.map((t) => ({ value: t, label: t }));
  }, [records]);

  // ─── 押金退款单据数据过滤（仅展示已发起退款申请的单据） ─────────────────────
  const refundRecords = useMemo(() => {
    return records.filter((r) => Boolean(r.refundApplyTime));
  }, [records]);

  const filteredRecords = useMemo(() => {
    return refundRecords.filter((r) => {
      if (merchantNameFilter && !r.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (merchantNoFilter && !r.merchantNo.toLowerCase().includes(merchantNoFilter.toLowerCase().trim())) {
        return false;
      }
      if (legalPersonFilter && !r.legalPersonName?.toLowerCase().includes(legalPersonFilter.toLowerCase().trim())) {
        return false;
      }
      if (deviceSnFilter && !r.deviceSn.toLowerCase().includes(deviceSnFilter.toLowerCase().trim())) {
        return false;
      }
      if (applicantFilter && !r.refundApplicant?.toLowerCase().includes(applicantFilter.toLowerCase().trim())) {
        return false;
      }
      if (branchOfficeFilter && !r.branchOffice?.toLowerCase().includes(branchOfficeFilter.toLowerCase().trim())) {
        return false;
      }
      if (opsCenterFilter && !r.opsCenter?.toLowerCase().includes(opsCenterFilter.toLowerCase().trim())) {
        return false;
      }
      if (selectedDeviceTypes.length > 0 && !selectedDeviceTypes.includes(r.deviceType)) {
        return false;
      }
      if (selectedPayChannels.length > 0 && !selectedPayChannels.includes(r.payChannel)) {
        return false;
      }
      if (selectedRefundTypes.length > 0) {
        const matchesType = selectedRefundTypes.some((t) => {
          if (t === '多鑫退款') return r.refundType === '多鑫退款' || r.refundType === '常规退款' || !r.refundType;
          return r.refundType === t;
        });
        if (!matchesType) return false;
      }
      if (selectedRefundMethods.length > 0) {
        const matchesMethod = selectedRefundMethods.some((m) => {
          if (m === '线上原路退回') return r.refundMethod === '线上原路退回' || r.refundMethod === '线上原路退回';
          if (m === '多鑫转账') return r.refundMethod === '多鑫转账' || r.refundMethod === '多鑫转账';
          return r.refundMethod === m;
        });
        if (!matchesMethod) return false;
      }
      if (selectedAuditStatuses.length > 0 && !selectedAuditStatuses.includes(getAuditStage(r))) {
        return false;
      }
      // 审核人：按审核人姓名 / 用户账号 / 审批链审批人模糊匹配；仍在待审核的单据始终展示（尚未归属审批人）
      if (auditorAccountFilter.trim()) {
        const keyword = auditorAccountFilter.trim().toLowerCase();
        const chainOperators = (r.approvalChain || []).map((n) => n.operator || '');
        const matched =
          (r.auditor || '').toLowerCase().includes(keyword) ||
          (r.auditorAccount || '').toLowerCase().includes(keyword) ||
          chainOperators.some((op) => op.toLowerCase().includes(keyword));
        if (!matched && !isPendingAuditStage(getAuditStage(r))) return false;
      }
      if (selectedRefundSources.length > 0 && !selectedRefundSources.includes(r.refundSource || '—')) {
        return false;
      }
      if (selectedTeams.length > 0 && !selectedTeams.includes(r.teamName)) {
        return false;
      }
      if (applyDateRange[0]) {
        const latestApply = r.refundUpdateTime || r.refundApplyTime;
        if (latestApply && latestApply < applyDateRange[0]) return false;
      }
      if (applyDateRange[1]) {
        const latestApply = r.refundUpdateTime || r.refundApplyTime;
        if (latestApply && latestApply > `${applyDateRange[1]} 23:59:59`) return false;
      }
      if (auditDateRange[0] && r.auditTime && r.auditTime < auditDateRange[0]) {
        return false;
      }
      if (auditDateRange[1] && r.auditTime && r.auditTime > `${auditDateRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [
    refundRecords,
    merchantNameFilter,
    merchantNoFilter,
    legalPersonFilter,
    deviceSnFilter,
    applicantFilter,
    branchOfficeFilter,
    opsCenterFilter,
    selectedDeviceTypes,
    selectedPayChannels,
    selectedRefundTypes,
    selectedRefundMethods,
    selectedAuditStatuses,
    auditorAccountFilter,
    selectedRefundSources,
    selectedTeams,
    applyDateRange,
    auditDateRange,
  ]);

  // 分页数据
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // 统计指标计算：按审核状态分别汇总（三级待审核阶段 + 待审核退款类型分布 + 退款总申请）
  const auditStats = useMemo(() => {
    const refundAmountOf = (r: DeviceDepositRecordItem) =>
      r.refundType === '团队退款' && r.advanceAmount ? r.advanceAmount : r.refundAmount || r.payAmount;
    const summarize = (items: DeviceDepositRecordItem[]) => ({
      count: items.length,
      amount: items.reduce((sum, r) => sum + refundAmountOf(r), 0),
    });
    const byStage = (stage: RefundAuditStage) => (r: DeviceDepositRecordItem) => getAuditStage(r) === stage;
    const isPending = (r: DeviceDepositRecordItem) => isPendingAuditStage(getAuditStage(r));

    return {
      teamCsPending: summarize(filteredRecords.filter(byStage('团队客服待审核'))),
      dxCsPending: summarize(filteredRecords.filter(byStage('多鑫客服待审核'))),
      dxFinancePending: summarize(filteredRecords.filter(byStage('多鑫财务待审核'))),
      teamRefundPending: summarize(filteredRecords.filter((r) => r.refundType === '团队退款' && isPending(r))),
      dxRefundPending: summarize(filteredRecords.filter((r) => r.refundType !== '团队退款' && isPending(r))),
      total: summarize(filteredRecords),
    };
  }, [filteredRecords]);

  // 批量审核：所选单据是否全部可审核（存在已匹配单据）
  const batchRoleAllowed = useMemo(() => {
    if (selectedIds.length === 0) return false;
    return selectedIds.every((id) => {
      const rec = records.find((x) => x.id === id);
      return rec ? auditRoleAllowed(rec.refundType) : false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds, records]);

  // 重置筛选
  const handleResetFilters = () => {
    setMerchantNameFilter('');
    setMerchantNoFilter('');
    setLegalPersonFilter('');
    setDeviceSnFilter('');
    setApplicantFilter('');
    setBranchOfficeFilter('');
    setOpsCenterFilter('');
    setSelectedDeviceTypes([]);
    setSelectedPayChannels([]);
    setSelectedRefundTypes([]);
    setSelectedRefundMethods([]);
    setSelectedAuditStatuses([]);
    setAuditorAccountFilter('');
    setSelectedRefundSources([]);
    setSelectedTeams([]);
    setApplyDateRange(['', '']);
    setAuditDateRange(['', '']);
    setCurrentPage(1);
  };

  // 全选/取消全选
  const handleToggleSelectAll = () => {
    const pendingIds = paginatedRecords
      .filter((r) => isPendingAuditStage(getAuditStage(r)))
      .map((r) => r.id);
    if (pendingIds.every((id) => selectedIds.includes(id))) {
      setSelectedIds((prev) => prev.filter((id) => !pendingIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pendingIds])));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  // 打开「审核」页面（原始订单内容 / 退款申请 / 审核操作 / 审批详情）
  const handleOpenAuditPage = (item: DeviceDepositRecordItem) => {
    setAuditTargetItem(item);
    const action: 'approve' | 'reject' = canApprove ? 'approve' : 'reject';
    setAuditActionType(action);
    setAuditOpinionInput(action === 'approve' ? '核对无误，同意退还押金。' : '');
    setAuditReceipt('');
    setAuditError('');
  };

  // 提交单笔审核
  const handleSubmitSingleAudit = () => {
    if (!auditTargetItem) return;

    if (auditActionType === 'reject' && !auditOpinionInput.trim()) {
      setAuditError('审核驳回必须填写驳回原因！');
      return;
    }

    // 团队退款·团队转账审核通过前必须上传支付回单（图片 ≤5MB）；个人已垫付无需回单
    if (
      auditActionType === 'approve' &&
      auditTargetItem.refundMethod === '团队转账' &&
      !auditReceipt
    ) {
      setAuditError('团队转账审核通过前必须上传支付回单！');
      return;
    }

    const auditor = currentUserAccount || '当前用户';

    if (auditActionType === 'approve') {
      const res = approveRefund(auditTargetItem.id, auditor, auditOpinionInput.trim());
      if (res.success) {
        showToast(res.message, 'success');
        setAuditTargetItem(null);
        setSelectedIds((prev) => prev.filter((id) => id !== auditTargetItem.id));
      } else {
        setAuditError(res.message);
      }
    } else {
      const res = rejectRefund(auditTargetItem.id, auditor, auditOpinionInput.trim());
      if (res.success) {
        showToast(res.message, 'info');
        setAuditTargetItem(null);
        setSelectedIds((prev) => prev.filter((id) => id !== auditTargetItem.id));
      } else {
        setAuditError(res.message);
      }
    }
  };

  // 批量审核提交
  const handleSubmitBatchAudit = () => {
    if (selectedIds.length === 0) return;

    if (batchActionType === 'reject' && !batchOpinionInput.trim()) {
      setBatchError('批量驳回必须填写驳回原因！');
      return;
    }

    const auditor = currentUserAccount || '当前用户';

    if (batchActionType === 'approve') {
      const res = batchApproveRefund(selectedIds, auditor, batchOpinionInput.trim() || '批量审核通过');
      showToast(
        `成功批量审核通过 ${res.approvedCount} 笔押金退款单据，其中 ${res.completedCount} 笔已完成退款！`,
        'success'
      );
    } else {
      const res = batchRejectRefund(selectedIds, auditor, batchOpinionInput.trim());
      showToast(`已批量驳回 ${res.rejectedCount} 笔押金退款单据！`, 'info');
    }

    setBatchModalOpen(false);
    setSelectedIds([]);
    setBatchOpinionInput('');
    setBatchError('');
  };

  // ─── 导出 Excel ──────────────────────────────────────────────────────────
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      showToast('当前暂无数据可导出！', 'info');
      return;
    }

    const data = filteredRecords.map((r, idx) => {
      const displayMethod =
        r.refundMethod === '线上原路退回' ? '线上原路退回' :
        r.refundMethod === '多鑫转账' ? '多鑫转账' :
        r.refundMethod || '—';

      const displayType =
        r.refundType === '常规退款' ? '多鑫退款' :
        r.refundType || '—';

      const refundAmt = r.refundType === '团队退款' && r.advanceAmount ? r.advanceAmount : r.payAmount;
      // 备注：团队退款且由多鑫客服审核 / 多鑫财务审核驳回时，说明属「已付款，仅补录信息流程」
      const buildRemark = (): string => {
        if (r.refundType !== '团队退款') return '';
        const rejectedNodes = (r.approvalChain || []).filter((n) => n.status === '已驳回');
        const rejectedByDuoxin = rejectedNodes.length > 0
          ? rejectedNodes.some((n) => n.title.includes('多鑫'))
          : isRejectedAuditStage(getAuditStage(r));
        return rejectedByDuoxin ? '已付款，只修改信息走流程' : '';
      };
      return {
        序号: idx + 1,
        审核状态: getAuditStage(r),
        退款状态: r.refundStatus,
        提交主体: r.refundSource || '—',
        申请人: r.refundApplicant || '—',
        申请时间: r.refundUpdateTime || r.refundApplyTime || '—',
        审核人: r.auditor || '—',
        审核时间: r.auditTime || '—',
        商户名称: r.merchantName,
        聚合商户号: r.merchantNo,
        '商户法人/结算人': r.legalPersonName || '—',
        设备SN: r.deviceSn,
        设备分类: getDeviceCategory(r.deviceType) || '—',
        设备类型: r.deviceType,
        支付通道: r.payChannel,
        原支付金额: r.payAmount.toFixed(2),
        退款类型: displayType,
        退款方式: displayMethod,
        申请退款额: refundAmt.toFixed(2),
        退款订单号: r.refundOrderNo || '—',
        所属分公司: r.branchOffice || '—',
        所属运营中心: r.opsCenter || '—',
        所属团队: r.teamName,
        所属鑫战友: r.salesmanName,
        退款原因: r.refundReason || '—',
        垫付团队: r.advanceTeamName || '—',
        审核意见: r.auditOpinion || '—',
        线下开户银行: r.bankName || '—',
        线下银行卡号: r.bankCardNo || '—',
        线下收款人: r.accountName || '—',
        线下联系电话: r.contactPhone || '—',
        备注: buildRemark(),
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '押金退款审核单据');
    XLSX.writeFile(wb, `押金退款审核明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条审核记录！`, 'success');
  };

  return (
    <div className="space-y-5 text-xs">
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
      {/* 1. 统计指标卡片 (首屏直出，去顶层标题，极简 MD3 风格) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* 卡片 1: 团队客服待审核 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3.5 border border-amber-200/80 dark:border-amber-900/40 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Users size={14} />
            </span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 text-[11px] leading-tight">团队客服待审核</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.teamCsPending.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 truncate">¥{auditStats.teamCsPending.amount.toFixed(2)}</span>
          </div>
        </div>

        {/* 卡片 2: 多鑫客服待审核 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3.5 border border-sky-200/80 dark:border-sky-900/40 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <UserCheck size={14} />
            </span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 text-[11px] leading-tight">多鑫客服待审核</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.dxCsPending.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 truncate">¥{auditStats.dxCsPending.amount.toFixed(2)}</span>
          </div>
        </div>

        {/* 卡片 3: 多鑫财务待审核 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3.5 border border-violet-200/80 dark:border-violet-900/40 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <FileCheck size={14} />
            </span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 text-[11px] leading-tight">多鑫财务待审核</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.dxFinancePending.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400 truncate">¥{auditStats.dxFinancePending.amount.toFixed(2)}</span>
          </div>
        </div>

        {/* 卡片 4: 团队退款待审核 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3.5 border border-teal-200/80 dark:border-teal-900/40 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Layers size={14} />
            </span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 text-[11px] leading-tight">团队退款待审核</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.teamRefundPending.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 truncate">¥{auditStats.teamRefundPending.amount.toFixed(2)}</span>
          </div>
        </div>

        {/* 卡片 5: 多鑫退款待审核 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-3.5 border border-indigo-200/80 dark:border-indigo-900/40 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <CreditCard size={14} />
            </span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 text-[11px] leading-tight">多鑫退款待审核</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.dxRefundPending.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 truncate">¥{auditStats.dxRefundPending.amount.toFixed(2)}</span>
          </div>
        </div>

        {/* 卡片 6: 退款总申请 */}
        <div className="bg-gradient-to-br from-slate-50 to-white dark:from-zinc-900 dark:to-zinc-950 rounded-2xl p-3.5 border border-slate-300/80 dark:border-zinc-700 shadow-xs space-y-2 transition-all hover:shadow-md hover:-translate-y-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-slate-900/5 dark:bg-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
              <Receipt size={14} />
            </span>
            <span className="font-bold text-slate-900 dark:text-white text-[11px] leading-tight">退款总申请</span>
          </div>
          <div className="flex items-baseline justify-between gap-1 font-mono">
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {auditStats.total.count}
              <span className="text-[10px] font-normal text-slate-400 ml-0.5">笔</span>
            </span>
            <span className="text-[11px] font-bold text-slate-600 dark:text-zinc-300 truncate">¥{auditStats.total.amount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 多维筛选区域 (MD3 现代卡片) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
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

          {/* 3. 商户法人/结算人 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">商户法人/结算人</label>
            <div className="relative">
              <input
                type="text"
                value={legalPersonFilter}
                onChange={(e) => setLegalPersonFilter(e.target.value)}
                placeholder="搜索法人/结算人姓名..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 4. 设备SN */}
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

          {/* 5. 退款类型 (多鑫退款 / 团队退款) */}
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

          {/* 6. 退款方式 (线上原路退回 / 多鑫转账) */}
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

          {/* 7. 审核状态（团队客服待审核 / 团队客服已驳回 / 多鑫客服待审核 / 多鑫客服已驳回 / 多鑫财务待审核 / 多鑫财务已通过 / 多鑫财务已驳回） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">审核状态</label>
            <MultiSelect
              options={AUDIT_STAGE_OPTIONS}
              value={selectedAuditStatuses}
              onChange={setSelectedAuditStatuses}
              placeholder="全部审核状态"
              searchable={false}
            />
          </div>

          {/* 8. 所属团队 */}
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

          {/* 9. 所属分公司 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属分公司</label>
            <div className="relative">
              <input
                type="text"
                value={branchOfficeFilter}
                onChange={(e) => setBranchOfficeFilter(e.target.value)}
                placeholder="搜索分公司名称..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 10. 所属运营中心 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属运营中心</label>
            <div className="relative">
              <input
                type="text"
                value={opsCenterFilter}
                onChange={(e) => setOpsCenterFilter(e.target.value)}
                placeholder="搜索运营中心..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 11. 提交主体 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">提交主体</label>
            <MultiSelect
              options={REFUND_SOURCE_OPTIONS}
              value={selectedRefundSources}
              onChange={setSelectedRefundSources}
              placeholder="全部提交主体"
              searchable={false}
            />
          </div>

          {/* 12. 申请人 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款申请人</label>
            <div className="relative">
              <input
                type="text"
                value={applicantFilter}
                onChange={(e) => setApplicantFilter(e.target.value)}
                placeholder="搜索申请人..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 12. 申请时间范围 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">申请时间</label>
            <DateRangePicker
              startDate={applyDateRange[0]}
              endDate={applyDateRange[1]}
              onChange={(start, end) => setApplyDateRange([start, end])}
              placeholder="选择退款申请时间范围"
            />
          </div>

          {/* 13. 审核人（缺省为空，按审核人的用户名称搜索） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">审核人</label>
            <div className="relative">
              <input
                type="text"
                value={auditorAccountFilter}
                onChange={(e) => setAuditorAccountFilter(e.target.value)}
                placeholder="搜索审核人的用户名称"
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 14. 审核时间范围 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">审核时间</label>
            <DateRangePicker
              startDate={auditDateRange[0]}
              endDate={auditDateRange[1]}
              onChange={(start, end) => setAuditDateRange([start, end])}
              placeholder="选择审核时间范围"
            />
          </div>
        </div>

        {/* 筛选操作栏 */}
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
      {/* 3. 审核操作与批量工具栏 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
          <FileCheck size={17} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">押金退款审核单据明细</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredRecords.length}</strong> 笔单据)
          </span>
          {selectedIds.length > 0 && (
            <span className="ml-2 px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-mono text-[11px] font-bold border border-primary-200 dark:border-primary-800">
              已选中 {selectedIds.length} 笔待审单据
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {canApprove && (
            <button
              type="button"
              disabled={selectedIds.length === 0 || !batchRoleAllowed}
              onClick={() => {
                setBatchActionType('approve');
                setBatchOpinionInput('批量审核通过，准予退还押金。');
                setBatchError('');
                setBatchModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-xs transition-all ${
                selectedIds.length > 0 && batchRoleAllowed
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                  : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
              }`}
            >
              <CheckCheck size={14} />
              批量通过 ({selectedIds.length})
            </button>
          )}

          {canReject && (
            <button
              type="button"
              disabled={selectedIds.length === 0 || !batchRoleAllowed}
              onClick={() => {
                setBatchActionType('reject');
                setBatchOpinionInput('');
                setBatchError('');
                setBatchModalOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedIds.length > 0 && batchRoleAllowed
                  ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer'
                  : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
              }`}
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
      {/* 4. 23 列审核单据表格 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={
                      paginatedRecords.filter((r) => isPendingAuditStage(getAuditStage(r))).length > 0 &&
                      paginatedRecords
                        .filter((r) => isPendingAuditStage(getAuditStage(r)))
                        .every((r) => selectedIds.includes(r.id))
                    }
                    onChange={handleToggleSelectAll}
                    className="rounded text-primary-600 focus:ring-primary-500 cursor-pointer"
                  />
                </th>
                <th className="p-3 text-center w-32">审核状态</th>
                <th className="p-3 text-center w-24">退款状态</th>
                <th className="p-3 text-center w-28">退款类型</th>
                <th className="p-3 text-center w-28">退款方式</th>
                <th className="p-3 text-center w-24">提交主体</th>
                <th className="p-3 w-24">申请人</th>
                <th className="p-3 w-36 font-mono">申请时间</th>
                <th className="p-3 w-24">审核人</th>
                <th className="p-3 w-36 font-mono">审核时间</th>
                <th className="p-3 w-40">商户名称</th>
                <th className="p-3 w-36 font-mono">聚合商户号</th>
                <th className="p-3 w-32 font-semibold text-blue-600 dark:text-blue-400">商户法人/结算人</th>
                <th className="p-3 w-32 font-mono">设备SN</th>
                <th className="p-3 w-28">设备分类</th>
                <th className="p-3 w-28">设备类型</th>
                <th className="p-3 w-28">支付通道</th>
                <th className="p-3 text-right w-28 font-mono">原支付金额</th>
                <th className="p-3 text-right w-28 font-mono">申请退款额</th>
                <th className="p-3 w-32">所属分公司</th>
                <th className="p-3 w-32">所属运营中心</th>
                <th className="p-3 w-32">所属团队</th>
                <th className="p-3 w-28">所属鑫战友</th>
                <th className="p-3 w-48 truncate max-w-xs">退款原因</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-36">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r) => {
                  const auditStage = getAuditStage(r);
                  const isPending = isPendingAuditStage(auditStage);
                  const isSelected = selectedIds.includes(r.id);
                  const refundAmt = r.refundType === '团队退款' && r.advanceAmount ? r.advanceAmount : r.payAmount;

                  const displayRefundMethod =
                    r.refundMethod === '线上原路退回' ? '线上原路退回' :
                    r.refundMethod === '多鑫转账' ? '多鑫转账' :
                    r.refundMethod || '—';

                  const displayRefundType =
                    r.refundType === '常规退款' ? '多鑫退款' :
                    r.refundType || '多鑫退款';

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
                          disabled={!isPending}
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(r.id)}
                          className={`rounded text-primary-600 focus:ring-primary-500 ${
                            isPending ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'
                          }`}
                        />
                      </td>

                      {/* 1. 审核状态（三级审批阶段值） */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${auditStageBadgeClass(auditStage)}`}
                          title={auditStageTodoText(auditStage)}
                        >
                          {auditStage}
                        </span>
                      </td>

                      {/* 2. 退款状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.refundStatus === '已退款'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : r.refundStatus === '退款失败'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {r.refundStatus}
                        </span>
                      </td>

                      {/* 3. 退款类型 (多鑫退款 / 团队退款) */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            r.refundType === '团队退款'
                              ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                              : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                          }`}
                        >
                          {displayRefundType}
                        </span>
                      </td>

                      {/* 4. 退款方式 */}
                      <td className="p-3 text-center">
                        <span className="font-semibold text-slate-700 dark:text-zinc-300">
                          {displayRefundMethod}
                        </span>
                      </td>

                      {/* 5. 提交主体 */}
                      <td className="p-3 text-center text-slate-600 dark:text-zinc-300">
                        {r.refundSource || '—'}
                      </td>

                      {/* 6. 申请人 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {r.refundApplicant || '—'}
                      </td>

                      {/* 7. 申请时间 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.refundApplyTime || '—'}
                      </td>

                      {/* 8. 审核人 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-400">
                        {r.auditor || '—'}
                      </td>

                      {/* 9. 审核时间 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.auditTime || '—'}
                      </td>

                      {/* 10. 商户名称 */}
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {r.merchantName}
                      </td>

                      {/* 11. 聚合商户号 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.merchantNo}
                      </td>

                      {/* 12. 商户法人/结算人 */}
                      <td className="p-3 font-semibold text-slate-800 dark:text-zinc-200">
                        {r.legalPersonName || '—'}
                      </td>

                      {/* 13. 设备SN */}
                      <td className="p-3 font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {r.deviceSn}
                      </td>

                      {/* 14. 设备分类 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 font-semibold text-[11px] border border-teal-200/60 dark:border-teal-800/60">
                          {getDeviceCategory(r.deviceType) || '—'}
                        </span>
                      </td>

                      {/* 15. 设备类型 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold text-[11px] border border-indigo-200/60 dark:border-indigo-800/60">
                          {r.deviceType}
                        </span>
                      </td>

                      {/* 15. 支付通道 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold text-[11px] border border-blue-200/60 dark:border-blue-800/60">
                          {r.payChannel}
                        </span>
                      </td>

                      {/* 16. 原支付金额 */}
                      <td className="p-3 text-right font-mono text-slate-600 dark:text-zinc-400">
                        ¥ {r.payAmount.toFixed(2)}
                      </td>

                      {/* 17. 申请退款额 */}
                      <td className="p-3 text-right font-mono font-extrabold text-rose-600 dark:text-rose-400">
                        ¥ {refundAmt.toFixed(2)}
                      </td>

                      {/* 18. 所属分公司 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.branchOffice || '—'}
                      </td>

                      {/* 19. 所属运营中心 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.opsCenter || '—'}
                      </td>

                      {/* 20. 所属团队 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {r.teamName}
                      </td>

                      {/* 21. 所属鑫战友 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.salesmanName}
                      </td>

                      {/* 22. 退款原因 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={r.refundReason || '—'}>
                        {r.refundReason || '—'}
                      </td>

                      {/* 23. 操作列 */}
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

                          {isPending && (canApprove || canReject) && auditRoleAllowed(r.refundType) && (
                            <button
                              type="button"
                              onClick={() => handleOpenAuditPage(r)}
                              className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold text-xs hover:underline cursor-pointer"
                            >
                              审核
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={24} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <Receipt size={28} className="text-slate-300 dark:text-zinc-700" />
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
      {/* 详情弹窗 (5.1 + 5.2 兼容多鑫退款、团队退款、线上原路退回、多鑫转账) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  押金退款审核详情 · {detailItem.merchantName}
                </h3>
                <p className="text-slate-400 font-mono text-xs mt-0.5">
                  单据号: {detailItem.id} ｜ 设备SN: {detailItem.deviceSn}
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
                  原始订单内容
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
                    <span className="text-slate-500 dark:text-zinc-400">商户法人/结算人</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{detailItem.legalPersonName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户手机号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantPhone}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付通道</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{detailItem.payChannel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付渠道</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.payMethod}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.payTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">原缴纳押金</span>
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
                    <span className="text-slate-500 dark:text-zinc-400">所属业务员</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.salesmanName} ({detailItem.salesmanAccount})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">设备分类</span>
                    <span className="font-semibold text-teal-600 dark:text-teal-400">{getDeviceCategory(detailItem.deviceType) || '—'}</span>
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
                    <span className="text-slate-500 dark:text-zinc-400">设备解绑状态</span>
                    <span className={`font-semibold ${detailItem.isDeviceUnbound ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {detailItem.isDeviceUnbound ? '已解绑' : '未解绑'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5.2 退款申请与审核明细 */}
              <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                <h4 className="font-bold text-rose-600 dark:text-rose-400 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                  <RotateCcw size={15} />
                  退款申请
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                  {/* 当前审核阶段（团队客服 → 多鑫客服 → 多鑫财务） */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">当前审核阶段</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${auditStageBadgeClass(getAuditStage(detailItem))}`}>
                      {getAuditStage(detailItem)}
                    </span>
                  </div>

                  {/* 退款类型（所有场景） */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款类型</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                      detailItem.refundType === '团队退款'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {detailItem.refundType === '团队退款' ? '团队退款' : '多鑫退款'}
                    </span>
                  </div>

                  {/* 退款方式（所有场景） */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款方式</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">
                      {detailItem.refundMethod === '线上原路退回' ? '线上原路退回' : detailItem.refundMethod === '多鑫转账' ? '多鑫转账' : detailItem.refundMethod || '—'}
                    </span>
                  </div>

                  {/* 多鑫退款展示「退款金额」，团队退款（团队垫付）展示「垫付金额」 */}
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">
                      {detailItem.refundType === '团队退款' ? '垫付金额' : '退款金额'}
                    </span>
                    <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">
                      ¥ {(detailItem.refundType === '团队退款'
                        ? detailItem.advanceAmount ?? detailItem.refundAmount ?? detailItem.payAmount
                        : detailItem.refundAmount ?? detailItem.payAmount
                      ).toFixed(2)}
                    </span>
                  </div>

                  {/* 多鑫转账 / 团队退款：收款账户名、银行卡号、开户银行 */}
                  {detailItem.refundMethod === '多鑫转账' && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-zinc-400">收款账户名</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.advancePayeeName || detailItem.accountName || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-zinc-400">银行卡号</span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{detailItem.advanceBankCard || detailItem.bankCardNo || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-zinc-400">开户银行</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.advanceBankName || detailItem.bankName || '—'}</span>
                      </div>
                    </>
                  )}

                  {/* 团队退款：垫付团队（团队退款的垫付金额已在上方「垫付金额」展示，避免重复） */}
                  {(detailItem.refundType === '团队退款' || detailItem.refundMethod === '个人已垫付') && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-zinc-400">垫付团队</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.advanceTeamName || '—'}</span>
                      </div>
                      {detailItem.refundType !== '团队退款' && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500 dark:text-zinc-400">垫付金额</span>
                          <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">¥ {detailItem.advanceAmount?.toFixed(2) || '0.00'}</span>
                        </div>
                      )}
                    </>
                  )}

                  {/* 团队退款：垫付凭证（仅占左半部分） */}
                  {(detailItem.refundType === '团队退款' || detailItem.refundMethod === '个人已垫付') && detailItem.advanceVoucher && (
                    <div className="col-span-1 flex items-center gap-2">
                      <span className="text-slate-500 dark:text-zinc-400">垫付凭证</span>
                      <button
                        type="button"
                        onClick={() => setPreviewVoucherUrl(detailItem.advanceVoucher || null)}
                        className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 font-semibold cursor-pointer"
                      >
                        <Eye size={13} />
                        查看凭证大图
                      </button>
                    </div>
                  )}

                  {/* 退款原因（所有场景） */}
                  <div className="sm:col-span-2">
                    <div className="text-slate-500 dark:text-zinc-400 mb-1">退款原因：</div>
                    <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 leading-relaxed">
                      {detailItem.refundReason || '暂无退款原因说明'}
                    </div>
                  </div>

                  {detailItem.auditOpinion && !detailItem.approvalChain && (
                    <div className="sm:col-span-2">
                      <div className="text-slate-500 dark:text-zinc-400 mb-1">
                        {isRejectedAuditStage(getAuditStage(detailItem)) ? '驳回原因：' : '财务审核意见：'}
                      </div>
                      <div
                        className={`p-2.5 rounded-xl leading-relaxed ${
                          isRejectedAuditStage(getAuditStage(detailItem))
                            ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 font-semibold'
                            : 'bg-amber-50/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        {detailItem.auditOpinion}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 审批详情（独立区块，不嵌在退款申请中） */}
              {detailItem.approvalChain && detailItem.approvalChain.length > 0 && (
                <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                  <h4 className="font-bold text-slate-700 dark:text-zinc-300 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                    <Clock size={15} />
                    审批详情
                  </h4>
                  <ApprovalTimeline nodes={compactApprovalNodes([...detailItem.approvalChain].reverse())} onPreviewAttachment={(url) => setPreviewVoucherUrl(url || null)} />
                </div>
              )}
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
            <h4 className="font-bold text-slate-900 dark:text-white mb-3">垫付凭证高清预览</h4>
            <img
              src={previewVoucherUrl}
              alt="垫付凭证"
              className="max-h-[70vh] rounded-2xl object-contain border border-slate-200 dark:border-zinc-800"
            />
          </div>
        </div>
      )}

      {/* 押金退款审核页：原始订单内容 / 退款申请 / 审核操作 / 审批详情 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {auditTargetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full text-xs max-h-[90vh] flex flex-col overflow-hidden">
            {/* 头部 */}
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                  押金退款审核详情 · {auditTargetItem.merchantName}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 font-mono truncate">
                  单据号: {auditTargetItem.id} ｜ 设备SN: {auditTargetItem.deviceSn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditTargetItem(null)}
                className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 内容 */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-slate-50/40 dark:bg-zinc-950/20">
              {/* 1. 原始订单内容 */}
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 pb-2 mb-3 border-b border-slate-100 dark:border-zinc-800">
                  <CreditCard size={14} className="text-blue-500" />
                  原始订单内容
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-8">
                  {(() => {
                    const it = auditTargetItem;
                    const rows: Array<[string, React.ReactNode]> = [
                      ['商户名称', it.merchantName],
                      ['聚合商户号', <span className="font-mono">{it.merchantNo || '—'}</span>],
                      ['商户法人/结算人', <span className="font-semibold text-blue-600 dark:text-blue-400">{it.legalPersonName || '—'}</span>],
                      ['商户手机号', <span className="font-mono">{it.merchantPhone || '—'}</span>],
                      ['支付通道', <span className="font-semibold text-blue-600 dark:text-blue-400">{it.payChannel || '—'}</span>],
                      ['支付渠道', it.payMethod || '—'],
                      ['支付时间', <span className="font-mono">{it.payTime || '—'}</span>],
                      ['原缴纳的押金', <span className="font-mono font-bold">¥ {it.payAmount.toFixed(2)}</span>],
                      ['所属分公司', it.branchOffice || '—'],
                      ['所属运营中心', it.opsCenter || '—'],
                      ['所属团队', it.teamName || '—'],
                      ['所属业务员', `${it.salesmanName || '—'}${it.salesmanAccount ? `(${it.salesmanAccount})` : ''}`],
                      ['设备分类', <span className="font-semibold text-teal-600 dark:text-teal-400">{getDeviceCategory(it.deviceType) || '—'}</span>],
                      ['设备类型', <span className="font-semibold text-purple-600 dark:text-purple-400">{it.deviceType || '—'}</span>],
                      ['设备SN', <span className="font-mono">{it.deviceSn || '—'}</span>],
                      ['设备解绑状态', (
                        <span className={`font-semibold ${it.isDeviceUnbound ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {it.isDeviceUnbound ? '已解绑' : '未解绑'}
                        </span>
                      )],
                    ];
                    return rows.map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between gap-3">
                        <span className="text-slate-500 dark:text-zinc-400 shrink-0">{label}</span>
                        <span className="text-slate-800 dark:text-zinc-200 font-medium text-right break-all">{value}</span>
                      </div>
                    ));
                  })()}
                </div>
              </section>

              {/* 2. 退款申请 */}
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 pb-2 mb-3 border-b border-slate-100 dark:border-zinc-800">
                  <Receipt size={14} className="text-rose-500" />
                  退款申请
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-8">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-zinc-400">退款类型</span>
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${auditTargetItem.refundType === '团队退款'
                      ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-900'
                      : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900'}`}>
                      {auditTargetItem.refundType === '团队退款' ? '团队退款' : '多鑫退款'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-zinc-400">退款方式</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{auditTargetItem.refundMethod || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-zinc-400">{auditTargetItem.refundType === '团队退款' ? '垫付金额' : '退款金额'}</span>
                    <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                      ¥ {(auditTargetItem.refundType === '团队退款'
                        ? (auditTargetItem.advanceAmount ?? auditTargetItem.refundAmount ?? auditTargetItem.payAmount)
                        : (auditTargetItem.refundAmount ?? auditTargetItem.payAmount)).toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-slate-500 dark:text-zinc-400 mb-1">退款原因</div>
                  <div className="p-2.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 leading-relaxed">
                    {auditTargetItem.refundReason || '暂无退款原因说明'}
                  </div>
                </div>
                {auditTargetItem.refundType === '团队退款' && auditTargetItem.advanceVoucher && (
                  <div className="mt-3">
                    <div className="text-slate-500 dark:text-zinc-400 mb-1">垫付凭证</div>
                    <button
                      type="button"
                      onClick={() => setPreviewVoucherUrl(auditTargetItem.advanceVoucher || null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 transition-colors cursor-pointer"
                    >
                      <Eye size={13} />
                      查看凭证大图
                    </button>
                  </div>
                )}
              </section>

              {/* 3. 审核操作 */}
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 space-y-3.5">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 pb-2 border-b border-slate-100 dark:border-zinc-800">
                  <UserCheck size={14} className="text-slate-500" />
                  审核操作
                </h4>

                {/* 当前审核阶段：团队客服 → 多鑫客服 → 多鑫财务 */}
                <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700">
                  <span className="text-slate-500 dark:text-zinc-400">当前审核阶段</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${auditStageBadgeClass(auditTargetStage)}`}>
                    {auditTargetStage}
                  </span>
                </div>

                {/* 审核操作：通过 / 驳回 单选 */}
                <div className="flex items-center gap-8">
                  <span className="text-slate-500 dark:text-zinc-400 shrink-0">审核操作</span>
                  {([
                    { key: 'approve' as const, label: '通过', dot: 'bg-emerald-600', ring: 'border-emerald-600', disabled: !canApprove },
                    { key: 'reject' as const, label: '驳回', dot: 'bg-rose-600', ring: 'border-rose-600', disabled: !canReject },
                  ]).map((opt) => {
                    const checked = auditActionType === opt.key;
                    return (
                      <label
                        key={opt.key}
                        className={`inline-flex items-center gap-2 ${opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <input
                          type="radio"
                          name="refund-audit-action"
                          className="sr-only"
                          checked={checked}
                          disabled={opt.disabled}
                          onChange={() => {
                            setAuditActionType(opt.key);
                            setAuditOpinionInput(opt.key === 'approve' ? '核对无误，同意退还押金。' : '');
                            setAuditError('');
                          }}
                        />
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                            checked ? opt.ring : 'border-slate-300 dark:border-zinc-600'
                          }`}
                        >
                          {checked && <span className={`w-1.5 h-1.5 rounded-full ${opt.dot}`} />}
                        </span>
                        <span className={`text-xs font-semibold ${checked ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-zinc-300'}`}>
                          {opt.label}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {/* 审核意见 */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                    审核意见{auditActionType === 'reject' && <span className="text-rose-500 ml-0.5">*</span>}
                  </label>
                  <textarea
                    rows={3}
                    value={auditOpinionInput}
                    onChange={(e) => {
                      setAuditOpinionInput(e.target.value);
                      if (auditActionType === 'approve' || e.target.value.trim()) setAuditError('');
                    }}
                    placeholder={auditActionType === 'approve' ? '请输入审核意见说明...' : '请输入具体的驳回原因...'}
                    className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs resize-none"
                  />
                </div>

                {/* 团队退款·团队转账：审核通过需上传支付回单 */}
                {auditActionType === 'approve' && auditTargetItem.refundMethod === '团队转账' && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                      <span className="text-rose-500 mr-0.5">*</span>支付回单（必填，图片 ≤5MB）
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-zinc-600 text-xs text-slate-600 dark:text-zinc-300 cursor-pointer hover:border-primary-500 hover:text-primary-600 transition-colors">
                        <Upload size={14} />
                        {auditReceipt ? '重新上传' : '上传支付回单'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (!file.type.startsWith('image/')) {
                              setAuditError('支付回单仅支持图片格式！');
                              return;
                            }
                            if (file.size > 5 * 1024 * 1024) {
                              setAuditError('支付回单大小不能超过 5MB！');
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = () => {
                              setAuditReceipt(reader.result as string);
                              setAuditError('');
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {auditReceipt && (
                        <img
                          src={auditReceipt}
                          alt="支付回单"
                          className="h-14 w-14 object-cover rounded-lg border border-slate-200 dark:border-zinc-700"
                        />
                      )}
                    </div>
                  </div>
                )}

                {auditError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{auditError}</span>
                  </div>
                )}
              </section>

              {/* 4. 审批详情 */}
              <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 pb-2 mb-3 border-b border-slate-100 dark:border-zinc-800">
                  <Clock size={14} className="text-slate-500" />
                  审批详情
                </h4>
                {auditTargetItem.approvalChain && auditTargetItem.approvalChain.length > 0 ? (
                  <ApprovalTimeline
                    nodes={compactApprovalNodes([...auditTargetItem.approvalChain].reverse())}
                    onPreviewAttachment={(url) => setPreviewVoucherUrl(url || null)}
                  />
                ) : auditTargetItem.auditOpinion || auditTargetItem.auditor ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-zinc-400">审核状态</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">{getAuditStage(auditTargetItem)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-zinc-400">审核人</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">{auditTargetItem.auditor || '—'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-zinc-400">审核时间</span>
                      <span className="font-mono text-slate-800 dark:text-zinc-200">{auditTargetItem.auditTime || '—'}</span>
                    </div>
                    <div>
                      <div className="text-slate-500 dark:text-zinc-400 mb-1">
                        {isRejectedAuditStage(getAuditStage(auditTargetItem)) ? '驳回原因' : '审核意见'}
                      </div>
                      <div
                        className={`p-2.5 rounded-xl leading-relaxed ${
                          isRejectedAuditStage(getAuditStage(auditTargetItem))
                            ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 font-semibold'
                            : 'bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200'
                        }`}
                      >
                        {auditTargetItem.auditOpinion || '—'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center text-slate-400 dark:text-zinc-500">暂无审批记录</div>
                )}
              </section>
            </div>

            {/* 底部操作 */}
            <div className="flex items-center justify-end gap-2.5 px-6 py-3 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setAuditTargetItem(null)}
                className="px-5 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitSingleAudit}
                disabled={auditActionType === 'approve' ? !canApprove : !canReject}
                className={`px-6 py-2 rounded-xl font-bold transition-all shadow-xs text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  auditActionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {auditActionType === 'approve'
                  ? nextStageOnApprove(auditTargetStage) === '多鑫财务已通过'
                    ? '确认通过并退款'
                    : '确认通过'
                  : '确认驳回'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 批量审核弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <CheckCheck size={18} className={batchActionType === 'approve' ? 'text-emerald-500' : 'text-rose-500'} />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {batchActionType === 'approve' ? `批量审核通过 (${selectedIds.length}笔)` : `批量审核驳回 (${selectedIds.length}笔)`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {batchError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{batchError}</span>
              </div>
            )}

            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-amber-800 dark:text-amber-300">
              您已选中 <strong>{selectedIds.length}</strong> 笔待审核的押金退款单据，确认后将统一执行
              <strong>{batchActionType === 'approve' ? '【批量通过】' : '【批量驳回】'}</strong> 操作！
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                {batchActionType === 'approve' ? '批量审核意见 (选填)' : <><span className="text-rose-500 mr-0.5">*</span>批量驳回原因 (必填)</>}
              </label>
              <textarea
                rows={3}
                value={batchOpinionInput}
                onChange={(e) => {
                  setBatchOpinionInput(e.target.value);
                  if (batchActionType === 'approve' || e.target.value.trim()) setBatchError('');
                }}
                placeholder={batchActionType === 'approve' ? '请输入批量审核通过意见...' : '请输入批量驳回的具体原因...'}
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitBatchAudit}
                className={`px-6 py-2 rounded-xl font-bold transition-all shadow-xs text-white cursor-pointer ${
                  batchActionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {batchActionType === 'approve' ? '确认批量通过' : '确认批量驳回'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
