import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  Eye,
  History,
  RotateCcw,
  Search,
  Sprout,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import { usePermission } from '../../hooks/usePermission';
import { useGtgyMonitorStore } from '../../store/useGtgyMonitorStore';
import { calcOverallCreditRatio } from '../../store/useGuyueMerchantStore';
import {
  GuyueMerchantItem,
  GuyueMerchantStatus,
  GuyueMerchantType,
  GuyueRegistrationStatus,
  GuyueSubmissionSource,
  GuyueTransactionStatus,
} from '../../types/guyueMerchant';
import {
  INITIAL_GUYUE_FILTERS,
  MERCHANT_STATUS_OPTIONS,
  MERCHANT_TYPE_OPTIONS,
  REGISTRATION_STATUS_OPTIONS,
  SUBMISSION_SOURCE_OPTIONS,
  TRANSACTION_STATUS_OPTIONS,
  useGuyueMerchantViewModel,
} from '../../viewmodels/useGuyueMerchantViewModel';
import GuyueApplyModal from '../../components/guyue/GuyueApplyModal';
import GuyueBatchApplyModal from '../../components/guyue/GuyueBatchApplyModal';
import GuyueHistoryModal from '../../components/guyue/GuyueHistoryModal';
import GuyueMerchantDetailModal from '../../components/guyue/GuyueMerchantDetailModal';
import {
  GuyueMerchantStatusBadge,
  GuyueMerchantTypeBadge,
  GuyueRegistrationBadge,
  GuyueTransactionStatusBadge,
} from '../../components/guyue/GuyueStatusBadge';

export default function GuyueMerchantsPage() {
  const { hasButton } = usePermission();

  const canDetail = hasButton('btn:guyue:detail') !== false;
  const canRegister = hasButton('btn:guyue:register') !== false;
  const canHistory = hasButton('btn:guyue:history') !== false;
  const canBatchRegister = hasButton('btn:guyue:batch-register') !== false;
  const canExport = hasButton('btn:guyue:export') !== false;

  const {
    filters,
    handleFilterChange,
    handleResetFilters,

    filteredMerchants,
    paginatedMerchants,
    totalItems,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    selectedIds,
    handleToggleSelectOne,
    handleToggleSelectAll,
    isAllCurrentPageSelected,

    detailModal,
    openDetailModal,
    closeDetailModal,

    applyModal,
    openApplyModal,
    closeApplyModal,
    handleConfirmSingleApply,

    batchApplyModal,
    openBatchApplyModal,
    closeBatchApplyModal,
    handleConfirmBatchApply,

    batchWarningModal,
    closeBatchWarningModal,

    batchSuccessModal,
    closeBatchSuccessModal,

    historyModal,
    openHistoryModal,
    closeHistoryModal,

    handleExportExcel,
    groupOptions,
    toastMsg,
  } = useGuyueMerchantViewModel();

  // 筛选展开折叠（默认展开）
  const [isFilterExpanded, setIsFilterExpanded] = useState(true);

  const riskConfig = useGtgyMonitorStore((state) => state.riskConfig);
  const monitorMerchants = useGtgyMonitorStore((state) => state.merchants);
  const merchantEntryRate = riskConfig.merchantEntryRate ?? 35;
  const overallPersonalStopRate = riskConfig.overallPersonalStopRate ?? 60;
  const overallCreditRatio = calcOverallCreditRatio(monitorMerchants);
  const isPersonalStopped = overallCreditRatio >= overallPersonalStopRate;

  return (
    <div className="space-y-4 animate-in fade-in duration-200 text-xs text-slate-800 dark:text-zinc-200">
      {/* ─── Toast 提示通知 ─── */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border font-semibold text-xs ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? (
              <XCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
            ) : toastMsg.type === 'info' ? (
              <AlertCircle size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span>{toastMsg.message}</span>
          </div>
        </div>
      )}

      {/* ─── 1.2 筛选项面板（前两行常驻保留，支持收起/展开，操作按钮置于右侧） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-2xs space-y-3.5">
        {/* 第 1 行：1.2.1 输入项（商户名称、经营名称、聚合商户号、三方商户号、支付宝子商户号，始终显示） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              商户名称
            </label>
            <input
              type="text"
              value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              placeholder="商户名称模糊搜索"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              经营名称
            </label>
            <input
              type="text"
              value={filters.businessName}
              onChange={(e) => handleFilterChange('businessName', e.target.value)}
              placeholder="经营名称模糊搜索"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              聚合商户号
            </label>
            <input
              type="text"
              value={filters.aggregateMerchantNo}
              onChange={(e) => handleFilterChange('aggregateMerchantNo', e.target.value)}
              placeholder="请输入聚合商户号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-mono text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              三方商户号
            </label>
            <input
              type="text"
              value={filters.thirdPartyMerchantNo}
              onChange={(e) => handleFilterChange('thirdPartyMerchantNo', e.target.value)}
              placeholder="请输入三方商户号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-mono text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              支付宝子商户号
            </label>
            <input
              type="text"
              value={filters.alipaySubMerchantNo}
              onChange={(e) => handleFilterChange('alipaySubMerchantNo', e.target.value)}
              placeholder="请输入支付宝子商户号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-mono text-xs"
            />
          </div>
        </div>

        {/* 第 2 行：1.2.1 归属与人员（所属业务员、所属分公司、所属运营中心、提交人、商户所属区域，始终显示） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              所属业务员
            </label>
            <input
              type="text"
              value={filters.salesperson}
              onChange={(e) => handleFilterChange('salesperson', e.target.value)}
              placeholder="姓名或账号搜索"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              所属分公司
            </label>
            <input
              type="text"
              value={filters.branchCompany}
              onChange={(e) => handleFilterChange('branchCompany', e.target.value)}
              placeholder="所属分公司名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              所属运营中心
            </label>
            <input
              type="text"
              value={filters.operationCenter}
              onChange={(e) => handleFilterChange('operationCenter', e.target.value)}
              placeholder="所属运营中心名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              提交人
            </label>
            <input
              type="text"
              value={filters.submitter}
              onChange={(e) => handleFilterChange('submitter', e.target.value)}
              placeholder="提交人姓名/账号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs font-medium"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              商户所属区域
            </label>
            <input
              type="text"
              value={filters.region}
              onChange={(e) => handleFilterChange('region', e.target.value)}
              placeholder="如：河南省-郑州市"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs font-medium"
            />
          </div>
        </div>

        {/* 展开时显示的扩展筛选内容（第3行单选多选与第4行日期） */}
        {isFilterExpanded && (
          <div className="space-y-3.5 pt-0.5 animate-in fade-in duration-150">
            {/* 第 3 行：1.2.2 单选 (商户状态、交易状态、报名状态) & 1.2.3 多选 (商户性质、所属集团、提交来源) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {/* 1.2.2 单选：商户状态 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  商户状态
                </label>
                <M3Select
                  value={filters.merchantStatus}
                  onChange={(val) => handleFilterChange('merchantStatus', val as any)}
                  options={MERCHANT_STATUS_OPTIONS}
                  searchable={false}
                  placeholder="全部"
                />
              </div>

              {/* 1.2.2 单选：交易状态 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  交易状态
                </label>
                <M3Select
                  value={filters.transactionStatus}
                  onChange={(val) => handleFilterChange('transactionStatus', val as any)}
                  options={TRANSACTION_STATUS_OPTIONS}
                  searchable={false}
                  placeholder="全部"
                />
              </div>

              {/* 1.2.3 多选：报名状态 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  报名状态 (多选)
                </label>
                <MultiSelect
                  options={REGISTRATION_STATUS_OPTIONS}
                  value={filters.registrationStatuses}
                  onChange={(vals) =>
                    handleFilterChange('registrationStatuses', vals as GuyueRegistrationStatus[])
                  }
                  placeholder="全部状态"
                  searchable={false}
                />
              </div>

              {/* 1.2.3 多选：商户性质 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  商户性质 (多选)
                </label>
                <MultiSelect
                  options={MERCHANT_TYPE_OPTIONS}
                  value={filters.merchantTypes}
                  onChange={(vals) => handleFilterChange('merchantTypes', vals as GuyueMerchantType[])}
                  placeholder="全部性质"
                  searchable={false}
                />
              </div>

              {/* 1.2.3 多选：所属集团 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  所属集团 (多选)
                </label>
                <MultiSelect
                  options={groupOptions}
                  value={filters.groupNames}
                  onChange={(vals) => handleFilterChange('groupNames', vals)}
                  placeholder="全部集团"
                  searchable={true}
                />
              </div>

              {/* 1.2.3 多选：提交来源 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  提交来源 (多选)
                </label>
                <MultiSelect
                  options={SUBMISSION_SOURCE_OPTIONS}
                  value={filters.submissionSources}
                  onChange={(vals) => handleFilterChange('submissionSources', vals as GuyueSubmissionSource[])}
                  placeholder="全部来源"
                  searchable={false}
                />
              </div>
            </div>

            {/* 第 4 行：1.2.4 日期区间控件 (入网时间、报名时间、状态更新时间) & 操作按钮 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-0.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  入网时间范围
                </label>
                <DateRangePicker
                  startDate={filters.networkEntryTimeRange[0]}
                  endDate={filters.networkEntryTimeRange[1]}
                  onChange={(start, end) =>
                    handleFilterChange('networkEntryTimeRange', [start, end])
                  }
                  placeholder="选择入网时间范围"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  报名时间范围
                </label>
                <DateRangePicker
                  startDate={filters.registrationTimeRange[0]}
                  endDate={filters.registrationTimeRange[1]}
                  onChange={(start, end) =>
                    handleFilterChange('registrationTimeRange', [start, end])
                  }
                  placeholder="选择报名时间范围"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  状态更新时间范围
                </label>
                <DateRangePicker
                  startDate={filters.statusUpdateTimeRange[0]}
                  endDate={filters.statusUpdateTimeRange[1]}
                  onChange={(start, end) =>
                    handleFilterChange('statusUpdateTimeRange', [start, end])
                  }
                  placeholder="选择状态更新时间"
                />
              </div>

              <div className="flex items-end justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw size={13} />
                  <span>重置</span>
                </button>
                <button
                  type="button"
                  className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold shadow-xs hover:shadow transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Search size={13} />
                  <span>查询</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFilterExpanded(false)}
                  className="px-2 py-2 text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold cursor-pointer text-xs flex items-center gap-0.5 transition-colors"
                >
                  <span>收起</span>
                  <ChevronUp size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 收起状态下的操作按钮栏（保留前两行后，重置、查询、展开置于右侧） */}
        {!isFilterExpanded && (
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw size={13} />
              <span>重置</span>
            </button>
            <button
              type="button"
              className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold shadow-xs hover:shadow transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Search size={13} />
              <span>查询</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFilterExpanded(true)}
              className="px-2 py-2 text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold cursor-pointer text-xs flex items-center gap-0.5 transition-colors"
            >
              <span>展开</span>
              <ChevronDown size={14} />
            </button>
          </div>
        )}
      </div>

      {/* ─── 双侧风控线联动提示条 ─── */}
      {isPersonalStopped ? (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={15} className="text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              大盘占比超限，暂停受理个人商户报名（当前大盘近7天贷记卡占比 {overallCreditRatio.toFixed(2)}% ≥ 关闸一线 {overallPersonalStopRate}%，企业/个体户照常可报）
            </span>
          </div>
          <span className="text-[11px] text-rose-600 dark:text-rose-300 font-mono">
            准入线：报名前 30 自然日 &lt; {merchantEntryRate}%
          </span>
        </div>
      ) : (
        <div className="bg-slate-50/90 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
          <span>
            准入口径：实名认证 + 报名前 30 个自然日内有实际交易 + 贷记卡占比 &lt; <strong className="font-mono text-slate-800 dark:text-zinc-200">{merchantEntryRate}%</strong>
          </span>
          <span className="font-mono">
            大盘个人关闸线：{overallPersonalStopRate}%（当前 {overallCreditRatio.toFixed(2)}%）
          </span>
        </div>
      )}

      {/* ─── 2. 表格与操作栏 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-2xs overflow-hidden">
        {/* 工具栏 */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-slate-900 dark:text-white text-sm">
              谷雨计划报名商户列表
            </span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 font-mono">
              已筛选 {totalItems} 条
            </span>
            {selectedIds.length > 0 && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-semibold border border-primary-200/60 dark:border-primary-800">
                已勾选 {selectedIds.length} 位商户
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* 批量报名（未选择商户时不可点击，无icon） */}
            {canBatchRegister && (
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={openBatchApplyModal}
                className={`inline-flex items-center px-4 py-2 rounded-xl font-bold transition-all shadow-xs ${
                  selectedIds.length > 0
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white hover:shadow cursor-pointer'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 border border-slate-200 dark:border-zinc-700 cursor-not-allowed shadow-none'
                }`}
              >
                <span>批量报名{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}</span>
              </button>
            )}

            {/* 导出数据 */}
            {canExport && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                <Download size={14} />
                <span>导出数据</span>
              </button>
            )}
          </div>
        </div>

        {/* 1.1 数据表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50/90 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                {/* 勾选框 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isAllCurrentPageSelected}
                    aria-label="全选当前页商户"
                    onClick={() => handleToggleSelectAll(!isAllCurrentPageSelected)}
                    className={`w-4 h-4 rounded-md border inline-flex items-center justify-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                      isAllCurrentPageSelected
                        ? 'bg-primary-500 border-primary-500 text-white shadow-2xs'
                        : 'bg-white dark:bg-zinc-800 border-slate-300 dark:border-zinc-600 hover:border-primary-400'
                    }`}
                  >
                    {isAllCurrentPageSelected && <Check size={11} strokeWidth={3} />}
                  </button>
                </th>
                <th className="px-3 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[200px]">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[180px]">经营名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">三方商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">支付宝子商户号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">商户性质</th>
                <th className="px-4 py-3.5 whitespace-nowrap">入网时间</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">商户状态</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[160px]">商户所属区域</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[170px]">所属业务员</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[140px]">所属分公司</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[160px]">所属运营中心</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">所属集团</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">报名状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">报名时间</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">提交人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">提交来源</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[220px]">报名状态备注</th>
                <th className="px-4 py-3.5 whitespace-nowrap">报名状态更新时间</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-right sticky right-0 bg-slate-50 dark:bg-zinc-800/90 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedMerchants.length === 0 ? (
                <tr>
                  <td colSpan={23} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Sprout size={32} className="text-slate-300 dark:text-zinc-600 stroke-1" />
                      <span>未查询到匹配的谷雨计划商户数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedMerchants.map((item, index) => {
                  const isChecked = selectedIds.includes(item.id);
                  const canRowApply =
                    item.registrationStatus === '未报名' ||
                    item.registrationStatus === '报名失败';

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/50 transition-colors ${
                        isChecked ? 'bg-primary-50/20 dark:bg-primary-950/10' : ''
                      }`}
                    >
                      {/* 多选框 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          aria-label={`选择商户 ${item.merchantName}`}
                          onClick={() => handleToggleSelectOne(item.id)}
                          className={`w-4 h-4 rounded-md border inline-flex items-center justify-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                            isChecked
                              ? 'bg-primary-500 border-primary-500 text-white shadow-2xs'
                              : 'bg-white dark:bg-zinc-800 border-slate-300 dark:border-zinc-600 hover:border-primary-400'
                          }`}
                        >
                          {isChecked && <Check size={11} strokeWidth={3} />}
                        </button>
                      </td>

                      {/* 序号 */}
                      <td className="px-3 py-3 text-center whitespace-nowrap font-mono text-slate-400">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>

                      {/* 商户名称 */}
                      <td className="px-4 py-3 whitespace-nowrap font-bold text-slate-900 dark:text-white">
                        {item.merchantName}
                      </td>

                      {/* 经营名称 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.businessName}
                      </td>

                      {/* 聚合商户号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      {/* 三方商户号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.thirdPartyMerchantNo}
                      </td>

                      {/* 支付宝子商户号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.alipaySubMerchantNo}
                      </td>

                      {/* 商户性质 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-center">
                        <GuyueMerchantTypeBadge type={item.merchantType} />
                      </td>

                      {/* 入网时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.networkEntryTime}
                      </td>

                      {/* 商户状态 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-center">
                        <GuyueMerchantStatusBadge status={item.merchantStatus} />
                      </td>

                      {/* 交易状态 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-center">
                        <GuyueTransactionStatusBadge status={item.transactionStatus} />
                      </td>

                      {/* 商户所属区域 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.region}
                      </td>

                      {/* 所属业务员（姓名+账号） */}
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800 dark:text-zinc-200">
                        <span>{item.salespersonName}</span>
                        <span className="font-mono text-slate-400 ml-1">
                          ({item.salespersonAccount})
                        </span>
                      </td>

                      {/* 所属分公司 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.branchCompany}
                      </td>

                      {/* 所属运营中心 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.operationCenter}
                      </td>

                      {/* 所属集团 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.groupName}
                      </td>

                      {/* 报名状态 */}
                      <td className="px-4 py-3 whitespace-nowrap text-center">
                        <GuyueRegistrationBadge status={item.registrationStatus} />
                      </td>

                      {/* 报名时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.registrationTime}
                      </td>

                      {/* 提交人 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.submitter}
                      </td>

                      {/* 提交来源 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.submissionSource}
                      </td>

                      {/* 报名状态备注 */}
                      <td
                        className="px-4 py-3 text-slate-600 dark:text-zinc-400 max-w-xs truncate"
                        title={item.registrationRemark}
                      >
                        {item.registrationRemark || '—'}
                      </td>

                      {/* 报名状态更新时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.statusUpdateTime}
                      </td>

                      {/* 操作列：详情、去报名、变更记录 */}
                      <td className="px-4 py-3 whitespace-nowrap text-right sticky right-0 bg-white dark:bg-zinc-900 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-end gap-2.5">
                          {/* 详情 */}
                          {canDetail && (
                            <button
                              type="button"
                              onClick={() => openDetailModal(item)}
                              className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold cursor-pointer hover:underline"
                            >
                              详情
                            </button>
                          )}

                          {/* 去报名：未报名、报名失败状态下可点击去报名；其他报名状态下不显示去报名入口 */}
                          {canRegister && canRowApply && (
                            <button
                              type="button"
                              onClick={() => openApplyModal(item)}
                              className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-bold cursor-pointer hover:underline"
                            >
                              去报名
                            </button>
                          )}

                          {/* 变更记录 */}
                          {canHistory && (
                            <button
                              type="button"
                              onClick={() => openHistoryModal(item)}
                              className="text-slate-600 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 font-medium cursor-pointer hover:underline"
                            >
                              变更记录
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>

      {/* ─── 3. 弹窗组件挂载 ─── */}
      {/* 商户详情弹窗 */}
      <GuyueMerchantDetailModal
        isOpen={detailModal.isOpen}
        merchant={detailModal.data}
        onClose={closeDetailModal}
        onOpenHistory={openHistoryModal}
        onOpenApply={openApplyModal}
      />

      {/* 单个商户去报名核验弹窗 */}
      <GuyueApplyModal
        isOpen={applyModal.isOpen}
        merchant={applyModal.data}
        onClose={closeApplyModal}
        onConfirm={handleConfirmSingleApply}
      />

      {/* 批量报名核验弹窗 */}
      <GuyueBatchApplyModal
        isOpen={batchApplyModal.isOpen}
        merchants={batchApplyModal.merchants}
        onClose={closeBatchApplyModal}
        onConfirm={handleConfirmBatchApply}
      />

      {/* 状态变更历史记录弹窗 */}
      <GuyueHistoryModal
        isOpen={historyModal.isOpen}
        merchant={historyModal.data}
        onClose={closeHistoryModal}
      />

      {/* ─── 需求6：批量报名已报名商户提示弹框 (居中显示，需手动关闭) ─── */}
      {batchWarningModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 text-center space-y-4 select-none animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 mx-auto flex items-center justify-center text-amber-600 dark:text-amber-400">
              <AlertCircle size={26} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">提示</h3>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                {batchWarningModal.message}
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={closeBatchWarningModal}
                className="w-full py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold shadow-xs hover:shadow transition-all cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 需求7：批量报名提交成功弹框 (居中显示，1s后自动关闭) ─── */}
      {batchSuccessModal.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/80 shadow-2xl p-6 text-center space-y-3 max-w-xs w-full animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 mx-auto flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={28} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                报名提交成功
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {batchSuccessModal.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
