import React, { useState, useMemo } from 'react';
import {
  useAggregateWithdrawStore,
  WithdrawRecord
} from '../../store/useAggregateWithdrawStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';
import {
  Search,
  RotateCcw,
  Download,
  CheckSquare,
  Square,
  Info,
  X,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  FileSpreadsheet,
  Check,
  Ban
} from 'lucide-react';

export default function AggregateWithdrawAudit() {
  const { records, auditSingleRecord, batchAuditRecords } = useAggregateWithdrawStore();

  // ──── Filter States ────
  const [filterMerchantName, setFilterMerchantName] = useState('');
  const [filterMerchantNo, setFilterMerchantNo] = useState('');
  const [filterSelectedDeviceCategories, setFilterSelectedDeviceCategories] = useState<string[]>([]);
  const [filterSelectedDeviceTypes, setFilterSelectedDeviceTypes] = useState<string[]>([]);
  const [filterDeviceSn, setFilterDeviceSn] = useState('');
  const [filterApplyDateRange, setFilterApplyDateRange] = useState({ startDate: '', endDate: '' });
  const [filterAuditor, setFilterAuditor] = useState('');
  const [filterAuditDateRange, setFilterAuditDateRange] = useState({ startDate: '', endDate: '' });
  const [filterSalesmanName, setFilterSalesmanName] = useState('');
  const [filterSalesmanPhone, setFilterSalesmanPhone] = useState('');
  const [filterSelectedTeams, setFilterSelectedTeams] = useState<string[]>([]);
  const [filterSelectedStatuses, setFilterSelectedStatuses] = useState<string[]>([]);

  // Temp Filter States
  const [tempMerchantName, setTempMerchantName] = useState('');
  const [tempMerchantNo, setTempMerchantNo] = useState('');
  const [tempSelectedDeviceCategories, setTempSelectedDeviceCategories] = useState<string[]>([]);
  const [tempSelectedDeviceTypes, setTempSelectedDeviceTypes] = useState<string[]>([]);
  const [tempDeviceSn, setTempDeviceSn] = useState('');
  const [tempApplyDateRange, setTempApplyDateRange] = useState({ startDate: '', endDate: '' });
  const [tempAuditor, setTempAuditor] = useState('');
  const [tempAuditDateRange, setTempAuditDateRange] = useState({ startDate: '', endDate: '' });
  const [tempSalesmanName, setTempSalesmanName] = useState('');
  const [tempSalesmanPhone, setTempSalesmanPhone] = useState('');
  const [tempSelectedTeams, setTempSelectedTeams] = useState<string[]>([]);
  const [tempSelectedStatuses, setTempSelectedStatuses] = useState<string[]>([]);

  // ──── Selection & Table States ────
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ──── Modal States ────
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [detailModalItem, setDetailModalItem] = useState<WithdrawRecord | null>(null);
  const [auditModalItem, setAuditModalItem] = useState<WithdrawRecord | null>(null);
  const [auditRemarkInput, setAuditRemarkInput] = useState('');
  const [auditError, setAuditError] = useState('');

  // Batch Audit Modal State
  const [batchAuditModalOpen, setBatchAuditModalOpen] = useState(false);
  const [batchAuditAction, setBatchAuditAction] = useState<'approved' | 'rejected'>('approved');
  const [batchAuditRemarkInput, setBatchAuditRemarkInput] = useState('');
  const [batchAuditError, setBatchAuditError] = useState('');

  // ──── Dropdown Options ────
  const availableDeviceTypes = useMemo(() => {
    const types = Array.from(new Set(records.map((r) => r.deviceType).filter(Boolean)));
    if (tempSelectedDeviceCategories.length === 0) return types;
    return types.filter((t) => tempSelectedDeviceCategories.includes(getDeviceCategory(t)));
  }, [records, tempSelectedDeviceCategories]);

  const availableTeams = useMemo(() => {
    return Array.from(new Set(records.map((r) => r.teamName).filter(Boolean)));
  }, [records]);

  // ──── Search & Reset Handlers ────
  const handleSearch = () => {
    setFilterMerchantName(tempMerchantName);
    setFilterMerchantNo(tempMerchantNo);
    setFilterSelectedDeviceCategories(tempSelectedDeviceCategories);
    setFilterSelectedDeviceTypes(tempSelectedDeviceTypes);
    setFilterDeviceSn(tempDeviceSn);
    setFilterApplyDateRange(tempApplyDateRange);
    setFilterAuditor(tempAuditor);
    setFilterAuditDateRange(tempAuditDateRange);
    setFilterSalesmanName(tempSalesmanName);
    setFilterSalesmanPhone(tempSalesmanPhone);
    setFilterSelectedTeams(tempSelectedTeams);
    setFilterSelectedStatuses(tempSelectedStatuses);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setTempMerchantName('');
    setTempMerchantNo('');
    setTempSelectedDeviceCategories([]);
    setTempSelectedDeviceTypes([]);
    setTempDeviceSn('');
    setTempApplyDateRange({ startDate: '', endDate: '' });
    setTempAuditor('');
    setTempAuditDateRange({ startDate: '', endDate: '' });
    setTempSalesmanName('');
    setTempSalesmanPhone('');
    setTempSelectedTeams([]);
    setTempSelectedStatuses([]);

    setFilterMerchantName('');
    setFilterMerchantNo('');
    setFilterSelectedDeviceTypes([]);
    setFilterDeviceSn('');
    setFilterApplyDateRange({ startDate: '', endDate: '' });
    setFilterAuditor('');
    setFilterAuditDateRange({ startDate: '', endDate: '' });
    setFilterSalesmanName('');
    setFilterSalesmanPhone('');
    setFilterSelectedTeams([]);
    setFilterSelectedStatuses([]);
    setCurrentPage(1);
  };

  // ──── Filter Logic ────
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filterMerchantName && !r.merchantName.toLowerCase().includes(filterMerchantName.toLowerCase())) return false;
      if (filterMerchantNo && !r.merchantNo.toLowerCase().includes(filterMerchantNo.toLowerCase())) return false;
      if (filterSelectedDeviceCategories.length > 0 && !filterSelectedDeviceCategories.includes(getDeviceCategory(r.deviceType))) return false;
      if (filterSelectedDeviceTypes.length > 0 && !filterSelectedDeviceTypes.includes(r.deviceType)) return false;
      if (filterDeviceSn && !r.deviceSn.toLowerCase().includes(filterDeviceSn.toLowerCase())) return false;
      
      if (filterApplyDateRange.startDate && r.applyTime < filterApplyDateRange.startDate) return false;
      if (filterApplyDateRange.endDate && r.applyTime > filterApplyDateRange.endDate + ' 23:59:59') return false;

      if (filterAuditor && !(r.auditor || '').toLowerCase().includes(filterAuditor.toLowerCase())) return false;

      if (filterAuditDateRange.startDate && (r.auditTime || '') < filterAuditDateRange.startDate) return false;
      if (filterAuditDateRange.endDate && (r.auditTime || '') > filterAuditDateRange.endDate + ' 23:59:59') return false;

      if (filterSalesmanName && !r.salesmanName.toLowerCase().includes(filterSalesmanName.toLowerCase())) return false;
      if (filterSalesmanPhone && !r.salesmanPhone.includes(filterSalesmanPhone)) return false;
      if (filterSelectedTeams.length > 0 && !filterSelectedTeams.includes(r.teamName)) return false;
      if (filterSelectedStatuses.length > 0 && !filterSelectedStatuses.includes(r.status)) return false;

      return true;
    });
  }, [
    records,
    filterMerchantName,
    filterMerchantNo,
    filterSelectedDeviceTypes,
    filterDeviceSn,
    filterApplyDateRange,
    filterAuditor,
    filterAuditDateRange,
    filterSalesmanName,
    filterSalesmanPhone,
    filterSelectedTeams,
    filterSelectedStatuses,
  ]);

  // ──── Data Summary 看板 (两行展示) ────
  const summary = useMemo(() => {
    let totalCount = 0;
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;

    let totalAmount = 0;
    let pendingAmount = 0;
    let approvedAmount = 0;
    let rejectedAmount = 0;

    filteredRecords.forEach((r) => {
      totalCount += 1;
      totalAmount += r.withdrawAmount;

      if (r.status === 'pending') {
        pendingCount += 1;
        pendingAmount += r.withdrawAmount;
      } else if (r.status === 'approved') {
        approvedCount += 1;
        approvedAmount += r.withdrawAmount;
      } else if (r.status === 'rejected') {
        rejectedCount += 1;
        rejectedAmount += r.withdrawAmount;
      }
    });

    return {
      totalCount,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalAmount,
      pendingAmount,
      approvedAmount,
      rejectedAmount,
    };
  }, [filteredRecords]);

  // ──── Pagination Slice ────
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // ──── Selection Helpers (全选、反选、清空) ────
  const allFilteredIds = useMemo(() => filteredRecords.map((r) => r.id), [filteredRecords]);

  const handleSelectAll = () => {
    setSelectedIds(allFilteredIds);
  };

  const handleInvertSelect = () => {
    const newSelected = allFilteredIds.filter((id) => !selectedIds.includes(id));
    setSelectedIds(newSelected);
  };

  const handleClearSelect = () => {
    setSelectedIds([]);
  };

  const handleToggleRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // ──── Export Handler ────
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      alert('当前没有可导出的数据');
      return;
    }
    const headers = [
      '提现单号',
      '所属团队',
      '业务员姓名',
      '业务员账号',
      '商户名称',
      '聚合商户号',
      '设备分类',
      '设备类型',
      '设备SN',
      '设备开通时间',
      '提现金额(元)',
      '提现人姓名',
      '提现卡卡号',
      '提现卡银行',
      '申请时间',
      '提现状态',
      '审核人',
      '审核时间',
      '备注',
    ];

    const rows = filteredRecords.map((r) => [
      r.id,
      r.teamName,
      r.salesmanName,
      r.salesmanPhone,
      r.merchantName,
      r.merchantNo,
      getDeviceCategory(r.deviceType) || '—',
      r.deviceType,
      r.deviceSn,
      r.deviceActivationTime,
      r.withdrawAmount.toFixed(2),
      r.withdrawPersonName,
      r.withdrawCardNo,
      r.withdrawCardBank,
      r.applyTime,
      r.status === 'approved' ? '审核通过' : r.status === 'rejected' ? '审核驳回' : '待审核',
      r.auditor || '—',
      r.auditTime || '—',
      r.remark || '—',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.map((field) => `"${field}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `聚合商户提现审核表_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ──── Audit Modal Single Handlers ────
  const handleOpenAuditModal = (item: WithdrawRecord) => {
    setAuditModalItem(item);
    setAuditRemarkInput(item.remark || '');
    setAuditError('');
  };

  const handleConfirmSingleAudit = (status: 'approved' | 'rejected') => {
    if (!auditModalItem) return;
    if (status === 'rejected' && !auditRemarkInput.trim()) {
      setAuditError('审核驳回时，备注字段为必填项，请填写驳回原因');
      return;
    }
    auditSingleRecord(auditModalItem.id, status, auditRemarkInput.trim());
    setAuditModalItem(null);
  };

  // ──── Batch Audit Handlers ────
  const handleOpenBatchAuditModal = () => {
    if (selectedIds.length < 2) return;
    setBatchAuditAction('approved');
    setBatchAuditRemarkInput('');
    setBatchAuditError('');
    setBatchAuditModalOpen(true);
  };

  const handleConfirmBatchAudit = () => {
    if (batchAuditAction === 'rejected' && !batchAuditRemarkInput.trim()) {
      setBatchAuditError('选择批量审核驳回时，备注为必填项，请填写驳回原因');
      return;
    }
    batchAuditRecords(selectedIds, batchAuditAction, batchAuditRemarkInput.trim());
    setBatchAuditModalOpen(false);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6">
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* HEADER & TITLE */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            聚合商户提现审核表
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            审核聚合商户设备提现申请，核对开户卡与经营信息，管控打款审批合规风险
          </p>
        </div>

        <button
          onClick={() => setRuleModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 hover:bg-primary-100 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-primary-200/60 dark:border-primary-800/60 shadow-2xs"
        >
          <Info size={15} />
          功能与规则说明
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 3. 汇总数据看板 (两行展示) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        {/* 第一行：笔数指标 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 flex items-center justify-between">
              <span>申请总笔数</span>
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {summary.totalCount} <span className="text-xs font-normal text-slate-400">笔</span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 flex items-center justify-between">
              <span>待审核笔数</span>
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
              {summary.pendingCount} <span className="text-xs font-normal text-slate-400">笔</span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 flex items-center justify-between">
              <span>审核通过笔数</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {summary.approvedCount} <span className="text-xs font-normal text-slate-400">笔</span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 flex items-center justify-between">
              <span>审核驳回笔数</span>
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            </div>
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono">
              {summary.rejectedCount} <span className="text-xs font-normal text-slate-400">笔</span>
            </div>
          </div>
        </div>

        {/* 第二行：金额指标 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-50/80 dark:bg-zinc-900/60 p-4 rounded-2xl border border-slate-200/60 dark:border-zinc-800/80 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">申请总金额 (元)</div>
            <div className="text-xl font-black text-slate-800 dark:text-zinc-200 font-mono">
              ¥{summary.totalAmount.toFixed(2)}
            </div>
          </div>

          <div className="bg-amber-50/60 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200/60 dark:border-amber-900/40 space-y-1">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">待审核总金额 (元)</div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono">
              ¥{summary.pendingAmount.toFixed(2)}
            </div>
          </div>

          <div className="bg-emerald-50/60 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-200/60 dark:border-emerald-900/40 space-y-1">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">通过结算总金额 (元)</div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              ¥{summary.approvedAmount.toFixed(2)}
            </div>
          </div>

          <div className="bg-rose-50/60 dark:bg-rose-950/20 p-4 rounded-2xl border border-rose-200/60 dark:border-rose-900/40 space-y-1">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">驳回退回总金额 (元)</div>
            <div className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono">
              ¥{summary.rejectedAmount.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 筛选菜单 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
            <input
              type="text"
              value={tempMerchantName}
              onChange={(e) => setTempMerchantName(e.target.value)}
              placeholder="搜索商户名称"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
            <input
              type="text"
              value={tempMerchantNo}
              onChange={(e) => setTempMerchantNo(e.target.value)}
              placeholder="搜索聚合商户号"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类</label>
            <MultiSelect
              options={DEVICE_CATEGORY_MULTI_OPTIONS}
              value={tempSelectedDeviceCategories}
              onChange={(vals) => {
                setTempSelectedDeviceCategories(vals);
                setTempSelectedDeviceTypes((prev) => prev.filter((t) => vals.length === 0 || vals.includes(getDeviceCategory(t))));
              }}
              placeholder="选择设备分类"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备类型</label>
            <MultiSelect
              options={availableDeviceTypes.map((d) => ({ value: d, label: d }))}
              value={tempSelectedDeviceTypes}
              onChange={setTempSelectedDeviceTypes}
              placeholder="选择设备类型"
              searchable={true}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备SN</label>
            <input
              type="text"
              value={tempDeviceSn}
              onChange={(e) => setTempDeviceSn(e.target.value)}
              placeholder="搜索设备SN"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请时间</label>
            <DateRangePicker
              startDate={tempApplyDateRange.startDate}
              endDate={tempApplyDateRange.endDate}
              onChange={(start, end) => setTempApplyDateRange({ startDate: start, endDate: end })}
              alignRight={true}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">提现状态</label>
            <MultiSelect
              options={[
                { value: 'pending', label: '待审核' },
                { value: 'approved', label: '审核通过' },
                { value: 'rejected', label: '审核驳回' },
              ]}
              value={tempSelectedStatuses}
              onChange={setTempSelectedStatuses}
              placeholder="选择提现状态"
              searchable={false}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核人</label>
            <input
              type="text"
              value={tempAuditor}
              onChange={(e) => setTempAuditor(e.target.value)}
              placeholder="搜索审核人"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核时间</label>
            <DateRangePicker
              startDate={tempAuditDateRange.startDate}
              endDate={tempAuditDateRange.endDate}
              onChange={(start, end) => setTempAuditDateRange({ startDate: start, endDate: end })}
              alignRight={true}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属业务员姓名</label>
            <input
              type="text"
              value={tempSalesmanName}
              onChange={(e) => setTempSalesmanName(e.target.value)}
              placeholder="搜索业务员姓名"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属业务员账号</label>
            <input
              type="text"
              value={tempSalesmanPhone}
              onChange={(e) => setTempSalesmanPhone(e.target.value)}
              placeholder="搜索业务员手机号"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属团队</label>
            <MultiSelect
              options={availableTeams.map((t) => ({ value: t, label: t }))}
              value={tempSelectedTeams}
              onChange={setTempSelectedTeams}
              placeholder="选择所属团队"
              searchable={true}
            />
          </div>
        </div>

        {/* ────────────────────────────────────────────────────────────────────────── */}
        {/* 4. 操作按钮 */}
        {/* ────────────────────────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <div className="text-slate-400 font-mono text-xs">
            共查询到 <span className="font-bold text-slate-700 dark:text-zinc-200">{filteredRecords.length}</span> 笔提现申请
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleSearch}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs transition-colors"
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

            {/* 批量审核按钮 (选2个及以上可用) */}
            <button
              disabled={selectedIds.length < 2}
              onClick={handleOpenBatchAuditModal}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold transition-all shadow-xs ${
                selectedIds.length >= 2
                  ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer'
                  : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed border border-slate-200/60 dark:border-zinc-700/60'
              }`}
              title={selectedIds.length < 2 ? '请勾选至少2笔提现数据以进行批量审核' : '批量审核选中项'}
            >
              <ShieldCheck size={14} />
              批量审核 {selectedIds.length >= 2 && `(${selectedIds.length})`}
            </button>

            {/* 导出按钮 */}
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer shadow-xs transition-colors"
            >
              <Download size={14} />
              导出 Excel
            </button>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 4. 列表区域选择控制工具栏 (全选、反选、清空) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="p-3.5 bg-slate-50/80 dark:bg-zinc-800/40 border-b border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={handleSelectAll}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-zinc-800 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              <CheckSquare size={13} className="text-primary-500" />
              全选查询出的全部 ({filteredRecords.length})
            </button>

            <button
              onClick={handleInvertSelect}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-zinc-800 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              <Square size={13} className="text-slate-400" />
              反选
            </button>

            <button
              onClick={handleClearSelect}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-zinc-800 hover:bg-rose-50 text-slate-600 dark:text-zinc-400 hover:text-rose-600 border border-slate-200 dark:border-zinc-700 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              <X size={13} />
              清空已选
            </button>
          </div>

          {selectedIds.length > 0 && (
            <div className="px-3 py-1 bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 rounded-full font-bold text-[11px] border border-primary-200/60 dark:border-primary-800/60">
              已选中 {selectedIds.length} 笔提现申请数据（跨页保持选中）
            </div>
          )}
        </div>

        {/* ────────────────────────────────────────────────────────────────────────── */}
        {/* 1. 列表表格 (16列完整数据) */}
        {/* ────────────────────────────────────────────────────────────────────────── */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-3 py-3.5 text-center">选择</th>
                <th className="px-3 py-3.5">所属团队</th>
                <th className="px-3 py-3.5">所属业务员</th>
                <th className="px-3 py-3.5">商户名称</th>
                <th className="px-3 py-3.5">聚合商户号</th>
                <th className="px-3 py-3.5">设备分类</th>
                <th className="px-3 py-3.5">设备类型</th>
                <th className="px-3 py-3.5">设备SN</th>
                <th className="px-3 py-3.5">设备开通时间</th>
                <th className="px-3 py-3.5">提现金额</th>
                <th className="px-3 py-3.5">提现人姓名</th>
                <th className="px-3 py-3.5">提现卡卡号</th>
                <th className="px-3 py-3.5">提现卡银行</th>
                <th className="px-3 py-3.5">申请时间</th>
                <th className="px-3 py-3.5">提现状态</th>
                <th className="px-3 py-3.5">审核人</th>
                <th className="px-3 py-3.5">审核时间</th>
                <th className="px-3 py-3.5">备注</th>
                <th className="px-3.5 py-3.5 text-right sticky right-0 bg-slate-50 dark:bg-zinc-800 z-20 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.06)] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRecords.map((r) => {
                const isChecked = selectedIds.includes(r.id);

                return (
                  <tr
                    key={r.id}
                    className={`group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors ${
                      isChecked ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleRow(r.id)}
                        className="w-4 h-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-3 font-semibold text-primary-600">{r.teamName}</td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{r.salesmanName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.salesmanPhone}</div>
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-900 dark:text-white">{r.merchantName}</td>
                    <td className="px-3 py-3 font-mono text-slate-500 text-[11px]">{r.merchantNo}</td>
                    <td className="px-3 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/10 text-teal-600 border border-teal-500/20">
                        {getDeviceCategory(r.deviceType) || '—'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                        {r.deviceType}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-600 text-[11px]">{r.deviceSn}</td>
                    <td className="px-3 py-3 font-mono text-slate-500 text-[11px]">{r.deviceActivationTime}</td>
                    <td className="px-3 py-3 font-extrabold text-rose-600 dark:text-rose-400 font-mono text-sm">
                      ¥{r.withdrawAmount.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 font-bold">{r.withdrawPersonName}</td>
                    <td className="px-3 py-3 font-mono text-slate-600 text-[11px]">{r.withdrawCardNo}</td>
                    <td className="px-3 py-3 text-slate-600">{r.withdrawCardBank}</td>
                    <td className="px-3 py-3 font-mono text-slate-500 text-[11px]">{r.applyTime}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          r.status === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            : r.status === 'rejected'
                            ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-600 border-amber-500/20 animate-pulse'
                        }`}
                      >
                        {r.status === 'approved' ? '审核通过' : r.status === 'rejected' ? '审核驳回' : '待审核'}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-700 dark:text-zinc-300">{r.auditor || '—'}</td>
                    <td className="px-3 py-3 font-mono text-slate-500 text-[11px]">{r.auditTime || '—'}</td>
                    <td className="px-3 py-3 max-w-[140px] truncate text-slate-500" title={r.remark}>
                      {r.remark || '—'}
                    </td>
                    <td className="px-3.5 py-3.5 text-right sticky right-0 bg-white dark:bg-zinc-900 group-hover:bg-slate-50 dark:group-hover:bg-zinc-800/80 z-10 shadow-[-4px_0_8px_-2px_rgba(0,0,0,0.06)] whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setDetailModalItem(r)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          详情
                        </button>
                        <button
                          onClick={() => handleOpenAuditModal(r)}
                          className="px-2.5 py-1 bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 dark:text-primary-400 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          审核
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ────────────────────────────────────────────────────────────────────────── */}
        {/* 6. 列表底部分页工具栏 */}
        {/* ────────────────────────────────────────────────────────────────────────── */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRecords.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            pageSizeOptions={[10, 20, 30, 50, 100]}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 5. 规则说明 MODAL */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {ruleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-2xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Info size={18} className="text-primary-500" />
                聚合商户提现审核表 — 规则与操作解释说明
              </h3>
              <button onClick={() => setRuleModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">1. 业务功能概述</h4>
                <p className="text-slate-600 dark:text-zinc-300 leading-relaxed text-[11px]">
                  聚合商户提现审核表用于集中审批管理接入多鑫创联ERP聚合支付设备的商户所发起的设备结算提现申请。财务人员通过核对商户名称、聚合商户号、提现卡号与银行信息，确保合规发货打款。
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">2. 汇总数据看板计算说明</h4>
                <ul className="list-disc list-inside space-y-1.5 text-slate-600 dark:text-zinc-300 text-[11px]">
                  <li><strong className="text-slate-800 dark:text-zinc-100">申请数 / 金额：</strong>当前筛选范围内所有状态的提现申请总笔数与累计总金额。</li>
                  <li><strong className="text-amber-600">待审核数 / 金额：</strong>处于待财务人工复核状态的单据笔数与对应金额。</li>
                  <li><strong className="text-emerald-600">审核通过数 / 金额：</strong>已完成核验且通过提现审批打款的笔数与总结算金额。</li>
                  <li><strong className="text-rose-600">审核驳回数 / 金额：</strong>因信息不符或规则违规被拒绝打款退回的笔数与金额。</li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">3. 操作按钮与快捷选择说明</h4>
                <ul className="list-disc list-inside space-y-1.5 text-slate-600 dark:text-zinc-300 text-[11px]">
                  <li><strong className="text-slate-800 dark:text-zinc-100">全选 / 反选 / 清空：</strong>“全选”按当前筛选出的全量结果进行选中（包含跨页数据）；“反选”对当前选中的数据取反；“清空”取消所有勾选。</li>
                  <li><strong className="text-amber-600">批量审核：</strong>必须勾选 2 笔及以上数据后方可开启。支持批量执行通过或驳回（若选择驳回，原因备注为强制必填项）。</li>
                  <li><strong className="text-emerald-600">导出 Excel：</strong>将当前筛选出的列表全量字段导出为标准 CSV 电子表格。</li>
                  <li><strong className="text-primary-600">审核驳回强校验：</strong>无论是单笔操作还是批量审核，点击“审核驳回”时系统必校验“备注”字段，未填写将予以拦截。</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setRuleModalOpen(false)}
                className="px-5 py-2 bg-primary-500 text-white font-semibold rounded-xl cursor-pointer hover:bg-primary-600"
              >
                已知晓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1. 详情 MODAL (查看该行完整字段) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                提现申请完整详情 ({detailModalItem.id})
              </h3>
              <button onClick={() => setDetailModalItem(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl font-mono text-xs leading-relaxed">
              <div><span className="text-slate-500">提现单号：</span>{detailModalItem.id}</div>
              <div><span className="text-slate-500">所属团队：</span><span className="text-primary-600 font-bold">{detailModalItem.teamName}</span></div>
              <div><span className="text-slate-500">业务员姓名：</span>{detailModalItem.salesmanName}</div>
              <div><span className="text-slate-500">业务员账号：</span>{detailModalItem.salesmanPhone}</div>
              <div><span className="text-slate-500">商户名称：</span>{detailModalItem.merchantName}</div>
              <div><span className="text-slate-500">聚合商户号：</span>{detailModalItem.merchantNo}</div>
              <div><span className="text-slate-500">设备分类：</span>{getDeviceCategory(detailModalItem.deviceType) || '—'}</div>
              <div><span className="text-slate-500">设备类型：</span>{detailModalItem.deviceType}</div>
              <div><span className="text-slate-500">设备SN：</span>{detailModalItem.deviceSn}</div>
              <div><span className="text-slate-500">设备开通时间：</span>{detailModalItem.deviceActivationTime}</div>
              <div><span className="text-slate-500">提现金额：</span><span className="text-rose-600 font-bold">¥{detailModalItem.withdrawAmount.toFixed(2)}</span></div>
              <div><span className="text-slate-500">提现人姓名：</span>{detailModalItem.withdrawPersonName}</div>
              <div><span className="text-slate-500">提现卡卡号：</span>{detailModalItem.withdrawCardNo}</div>
              <div className="col-span-2"><span className="text-slate-500">提现卡银行：</span>{detailModalItem.withdrawCardBank}</div>
              <div><span className="text-slate-500">申请时间：</span>{detailModalItem.applyTime}</div>
              <div>
                <span className="text-slate-500">提现状态：</span>
                <span
                  className={`font-bold ${
                    detailModalItem.status === 'approved'
                      ? 'text-emerald-600'
                      : detailModalItem.status === 'rejected'
                      ? 'text-rose-600'
                      : 'text-amber-600'
                  }`}
                >
                  {detailModalItem.status === 'approved' ? '审核通过' : detailModalItem.status === 'rejected' ? '审核驳回' : '待审核'}
                </span>
              </div>
              <div><span className="text-slate-500">审核人：</span>{detailModalItem.auditor || '—'}</div>
              <div><span className="text-slate-500">审核时间：</span>{detailModalItem.auditTime || '—'}</div>
              <div className="col-span-2"><span className="text-slate-500">备注：</span>{detailModalItem.remark || '—'}</div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold rounded-xl cursor-pointer hover:bg-slate-200"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1. 审核 MODAL (包含详情 + 备注 + 通过/取消/驳回按钮) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {auditModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert size={18} className="text-amber-500" />
                提现申请处理与审核 ({auditModalItem.id})
              </h3>
              <button onClick={() => setAuditModalItem(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* 包含列表所有详情信息 */}
            <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl font-mono text-[11px] leading-relaxed">
              <div><span className="text-slate-500">商户名称：</span><span className="font-bold text-slate-900 dark:text-white">{auditModalItem.merchantName}</span></div>
              <div><span className="text-slate-500">聚合商户号：</span>{auditModalItem.merchantNo}</div>
              <div><span className="text-slate-500">所属团队：</span>{auditModalItem.teamName}</div>
              <div><span className="text-slate-500">业务员：</span>{auditModalItem.salesmanName}</div>
              <div><span className="text-slate-500">提现人：</span>{auditModalItem.withdrawPersonName}</div>
              <div><span className="text-slate-500">提现金额：</span><span className="text-rose-600 font-extrabold">¥{auditModalItem.withdrawAmount.toFixed(2)}</span></div>
              <div className="col-span-2"><span className="text-slate-500">提现银行卡：</span>{auditModalItem.withdrawCardBank} ({auditModalItem.withdrawCardNo})</div>
              <div><span className="text-slate-500">设备SN：</span>{auditModalItem.deviceSn}</div>
              <div><span className="text-slate-500">申请时间：</span>{auditModalItem.applyTime}</div>
            </div>

            {auditError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 text-xs rounded-xl flex items-center gap-2 font-semibold animate-in fade-in">
                <AlertCircle size={16} />
                {auditError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                审核备注说明 <span className="text-slate-400 font-normal">(驳回时此项为必填项)</span>
              </label>
              <textarea
                rows={3}
                value={auditRemarkInput}
                onChange={(e) => {
                  setAuditRemarkInput(e.target.value);
                  if (auditError) setAuditError('');
                }}
                placeholder="请输入审核备注（如打款提示或驳回原因）..."
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* 三按钮: 审核通过、取消、审核驳回 */}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setAuditModalItem(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold rounded-xl hover:bg-slate-200 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => handleConfirmSingleAudit('rejected')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1"
              >
                <Ban size={14} />
                审核驳回
              </button>
              <button
                type="button"
                onClick={() => handleConfirmSingleAudit('approved')}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1"
              >
                <Check size={14} />
                审核通过
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 4. 批量审核 MODAL */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {batchAuditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck size={18} className="text-amber-500" />
                批量提现审核处理 ({selectedIds.length} 笔)
              </h3>
              <button onClick={() => setBatchAuditModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-semibold">
              您当前勾选了 {selectedIds.length} 笔提现申请进行批量处理。
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-2">选择批量审核结果</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBatchAuditAction('approved')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    batchAuditAction === 'approved'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 shadow-xs'
                      : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-400'
                  }`}
                >
                  <Check size={15} />
                  批量审核通过
                </button>
                <button
                  type="button"
                  onClick={() => setBatchAuditAction('rejected')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    batchAuditAction === 'rejected'
                      ? 'border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 shadow-xs'
                      : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-400'
                  }`}
                >
                  <Ban size={15} />
                  批量审核驳回
                </button>
              </div>
            </div>

            {batchAuditError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 text-xs rounded-xl flex items-center gap-2 font-semibold animate-in fade-in">
                <AlertCircle size={16} />
                {batchAuditError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                批量处理备注说明 {batchAuditAction === 'rejected' && <span className="text-rose-500 mr-1">* (驳回必填)</span>}
              </label>
              <textarea
                rows={3}
                value={batchAuditRemarkInput}
                onChange={(e) => {
                  setBatchAuditRemarkInput(e.target.value);
                  if (batchAuditError) setBatchAuditError('');
                }}
                placeholder={batchAuditAction === 'rejected' ? '请填写真实的批量驳回原因...' : '可选填批量审核备注...'}
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setBatchAuditModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold rounded-xl hover:bg-slate-200 cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchAudit}
                className={`px-5 py-2 text-white font-bold rounded-xl shadow-xs cursor-pointer ${
                  batchAuditAction === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                确认批量提交
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
