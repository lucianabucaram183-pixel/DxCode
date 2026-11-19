import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileSpreadsheet,
  History,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import AddRiskMerchantModal from '../../components/risk/AddRiskMerchantModal';
import BatchReleaseRiskModal from '../../components/risk/BatchReleaseRiskModal';
import GuyueRiskDetailModal from '../../components/risk/GuyueRiskDetailModal';
import ReleaseRiskMerchantModal from '../../components/risk/ReleaseRiskMerchantModal';
import {
  BRANCH_OPTIONS,
  GROUP_OPTIONS,
  MERCHANT_NATURE_OPTIONS,
  OP_CENTER_OPTIONS,
  QUICK_RATIO_TABS,
  RISK_STATUS_OPTIONS,
  useGuyueRiskMerchantViewModel,
} from '../../viewmodels/useGuyueRiskMerchantViewModel';

export default function GuyueRiskMerchantsPage() {
  const navigate = useNavigate();
  const {
    filters,
    updateFilter,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    overviewStats,
    filteredMerchants,
    paginatedList,
    totalItems,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    selectedIds,
    isAllCurrentPageSelected,
    handleToggleSelectAll,
    handleToggleSelectOne,
    selectedReleasableMerchants,

    // 模态弹窗
    isAddModalOpen,
    openAddModal,
    closeAddModal,
    handleAddMerchantSubmit,

    singleReleaseTarget,
    openSingleReleaseModal,
    closeSingleReleaseModal,
    handleConfirmSingleRelease,

    isBatchReleaseModalOpen,
    openBatchReleaseModal,
    closeBatchReleaseModal,
    handleConfirmBatchRelease,

    detailTarget,
    openDetailModal,
    closeDetailModal,

    handleExportExcel,
    resetToInitial,
    toastMessage,
  } = useGuyueRiskMerchantViewModel();

  return (
    <div className="space-y-4 pb-14 text-slate-800 dark:text-zinc-200">
      {/* 消息提示 Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-sm backdrop-blur transition-all duration-300">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── 1. 大盘统计概览卡片（4+1 分档监控） ─── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
        {/* 全部受控商户 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-3.5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-slate-400 font-medium text-[11px]">风控商户总数</span>
            <div className="font-mono font-bold text-xl text-slate-900 dark:text-white mt-0.5">
              {overviewStats.totalCount} <span className="text-xs font-normal text-slate-400">户</span>
            </div>
            <span className="text-[10px] text-slate-400">贷记卡占比 ≥50% 纳管</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-400">
            <Shield size={18} />
          </div>
        </div>

        {/* 超限处置中 (≥60%) */}
        <div
          onClick={() => updateFilter('quickRatioTier', 'gte_60')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-rose-200/80 dark:border-rose-900/50 p-3.5 shadow-xs flex items-center justify-between cursor-pointer hover:border-rose-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-rose-600 dark:text-rose-400 font-medium text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              超限处置中 (≥60%)
            </span>
            <div className="font-mono font-bold text-xl text-rose-600 dark:text-rose-400 mt-0.5">
              {overviewStats.exceededCount} <span className="text-xs font-normal text-slate-400">户</span>
            </div>
            <span className="text-[10px] text-slate-400">系统自动限制贷记卡收款</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <ShieldAlert size={18} />
          </div>
        </div>

        {/* 高危受限 (55%~60%) */}
        <div
          onClick={() => updateFilter('quickRatioTier', '55_60')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-orange-200/80 dark:border-orange-900/50 p-3.5 shadow-xs flex items-center justify-between cursor-pointer hover:border-orange-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-orange-600 dark:text-orange-400 font-medium text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              高危受限区 (55%~60%)
            </span>
            <div className="font-mono font-bold text-xl text-orange-600 dark:text-orange-400 mt-0.5">
              {overviewStats.highRiskCount} <span className="text-xs font-normal text-slate-400">户</span>
            </div>
            <span className="text-[10px] text-slate-400">转人工复核，防范超限</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400">
            <AlertTriangle size={18} />
          </div>
        </div>

        {/* 预警关注 (50%~55%) */}
        <div
          onClick={() => updateFilter('quickRatioTier', '50_55')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-amber-200/80 dark:border-amber-900/50 p-3.5 shadow-xs flex items-center justify-between cursor-pointer hover:border-amber-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-amber-600 dark:text-amber-400 font-medium text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              预警关注区 (50%~55%)
            </span>
            <div className="font-mono font-bold text-xl text-amber-600 dark:text-amber-400 mt-0.5">
              {overviewStats.warningCount} <span className="text-xs font-normal text-slate-400">户</span>
            </div>
            <span className="text-[10px] text-slate-400">提示业务员关注展业</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Shield size={18} />
          </div>
        </div>

        {/* 已解除处置 */}
        <div
          onClick={() => updateFilter('quickRatioTier', 'released')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 p-3.5 shadow-xs flex items-center justify-between cursor-pointer hover:border-emerald-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              已解除处置
            </span>
            <div className="font-mono font-bold text-xl text-emerald-600 dark:text-emerald-400 mt-0.5">
              {overviewStats.releasedCount} <span className="text-xs font-normal text-slate-400">户</span>
            </div>
            <span className="text-[10px] text-slate-400">人工审核通过或稀释恢复</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <ShieldCheck size={18} />
          </div>
        </div>
      </div>

      {/* ─── 2. 多维检索区域（一行五项，支持展开收起，按钮置底） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3.5">
        {/* 第 1 行（5 项） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. 商户信息 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户信息
            </label>
            <input
              type="text"
              placeholder="商户名称 / 经营名称 / 聚合商户号"
              value={filters.merchantInfo}
              onChange={(e) => updateFilter('merchantInfo', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          {/* 2. 商户性质 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户性质
            </label>
            <MultiSelect
              options={MERCHANT_NATURE_OPTIONS}
              value={filters.merchantNatures}
              onChange={(vals) => updateFilter('merchantNatures', vals)}
              placeholder="全部"
            />
          </div>

          {/* 3. 风控状态 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              风控状态
            </label>
            <MultiSelect
              options={RISK_STATUS_OPTIONS}
              value={filters.riskStatuses}
              onChange={(vals) => updateFilter('riskStatuses', vals)}
              placeholder="全部"
            />
          </div>

          {/* 4. 所属分公司 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属分公司
            </label>
            <M3Select
              options={BRANCH_OPTIONS}
              value={filters.branchCompany}
              onChange={(val) => updateFilter('branchCompany', val)}
            />
          </div>

          {/* 5. 所属运营中心 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属运营中心
            </label>
            <M3Select
              options={OP_CENTER_OPTIONS}
              value={filters.operationCenter}
              onChange={(val) => updateFilter('operationCenter', val)}
            />
          </div>
        </div>

        {/* 展开显示的第 2 行（5 项） */}
        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs animate-in fade-in duration-150">
            {/* 6. 所属业务员 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属业务员
              </label>
              <input
                type="text"
                placeholder="请输入业务员姓名"
                value={filters.salespersonName}
                onChange={(e) => updateFilter('salespersonName', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>

            {/* 7. 所属集团 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属集团
              </label>
              <M3Select
                options={GROUP_OPTIONS}
                value={filters.groupName}
                onChange={(val) => updateFilter('groupName', val)}
              />
            </div>

            {/* 8. 贷记卡占比区间输入 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                贷记卡占比区间 (%)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  placeholder="最小 %"
                  value={filters.ratioMin}
                  onChange={(e) => updateFilter('ratioMin', e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                <span className="text-slate-400">~</span>
                <input
                  type="number"
                  placeholder="最大 %"
                  value={filters.ratioMax}
                  onChange={(e) => updateFilter('ratioMax', e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>

            {/* 9. 处置触发时间区间 */}
            <div className="col-span-1 sm:col-span-2">
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                处置触发时间
              </label>
              <DateRangePicker
                startDate={filters.triggerDateStart}
                endDate={filters.triggerDateEnd}
                onChange={(s, e) => {
                  updateFilter('triggerDateStart', s);
                  updateFilter('triggerDateEnd', e);
                }}
                placeholder="选择处置触发时间范围"
              />
            </div>
          </div>
        )}

        {/* 筛选底部行：左侧贷记卡占比快捷标签 + 右侧操作按钮 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-zinc-800">
          {/* 左侧：贷记卡占比快捷筛选胶囊 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-medium mr-1">占比快捷筛选：</span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold">
              {QUICK_RATIO_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => updateFilter('quickRatioTier', tab.key)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer text-xs ${
                    filters.quickRatioTier === tab.key
                      ? 'bg-white dark:bg-zinc-700 text-primary-600 dark:text-primary-300 shadow-2xs font-bold'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 右侧：重置、查询、展开/收起 */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              <RotateCcw size={13} />
              <span>重置</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs hover:shadow transition-colors cursor-pointer text-xs"
            >
              <Search size={13} />
              <span>查询</span>
            </button>
            <button
              type="button"
              onClick={toggleFilterExpanded}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 cursor-pointer rounded-xl hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-colors"
            >
              <span>{isFilterExpanded ? '收起' : '展开'}</span>
              {isFilterExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>
      </div>

      {/* ─── 3. 表格工具栏 ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            风控商户清单
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 font-mono">
            已筛选 {totalItems} 户
          </span>

          {/* 批量解除处置按钮 */}
          <button
            type="button"
            disabled={selectedReleasableMerchants.length === 0}
            onClick={openBatchReleaseModal}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
              selectedReleasableMerchants.length > 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs active:scale-95'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 border border-slate-200/60 dark:border-zinc-800 cursor-not-allowed shadow-none'
            }`}
          >
            <ShieldCheck size={13} />
            <span>
              批量解除处置
              {selectedReleasableMerchants.length > 0 ? ` (${selectedReleasableMerchants.length})` : ''}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 justify-end">
          {/* 手动添加商户 */}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs shadow-xs hover:shadow transition-colors cursor-pointer active:scale-95"
          >
            <Plus size={13} />
            <span>手动添加商户</span>
          </button>

          {/* 批量导出 Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download size={13} />
            <span>批量导出</span>
          </button>

          {/* 查看风控处置记录 */}
          <button
            type="button"
            onClick={() => navigate('/risk/guyue-records')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            <History size={13} />
            <span>风控操作流水记录</span>
          </button>

          {/* 重置演示数据小按钮 */}
          <button
            type="button"
            title="恢复初始53户演示风控商户数据"
            onClick={() => {
              if (window.confirm('确认重置风控商户数据为系统初始状态（53户）吗？手动添加与解除记录将被重置。')) {
                resetToInitial();
              }
            }}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* ─── 4. 数据表格 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50/90 dark:bg-zinc-800/80 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800 select-none">
              <tr>
                {/* 1. 复选框 */}
                <th className="px-3.5 py-3 text-center w-10">
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500/20 cursor-pointer"
                  />
                </th>
                <th className="px-3.5 py-3 text-center w-12 whitespace-nowrap">序号</th>
                <th className="px-4 py-3 min-w-[170px] whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3 min-w-[170px] whitespace-nowrap">经营名称</th>
                <th className="px-3.5 py-3 font-mono min-w-[130px] whitespace-nowrap">聚合商户号</th>
                <th className="px-3 py-3 text-center min-w-[80px] whitespace-nowrap">商户性质</th>
                <th className="px-3.5 py-3 min-w-[90px] whitespace-nowrap">所属业务员</th>
                <th className="px-3.5 py-3 min-w-[100px] whitespace-nowrap">所属分公司</th>
                <th className="px-3.5 py-3 min-w-[100px] whitespace-nowrap">所属运营中心</th>
                <th className="px-3.5 py-3 min-w-[130px] whitespace-nowrap">所属集团</th>
                <th className="px-4 py-3 text-right min-w-[115px] whitespace-nowrap">累计交易额(元)</th>
                <th className="px-4 py-3 text-right min-w-[115px] whitespace-nowrap">贷记卡金额(元)</th>
                <th className="px-4 py-3 text-right min-w-[100px] whitespace-nowrap">贷记卡占比</th>
                <th className="px-3.5 py-3 text-center min-w-[85px] whitespace-nowrap">风控状态</th>
                <th className="px-4 py-3 min-w-[180px] whitespace-nowrap">处置执行动作 / 建议</th>
                <th className="px-4 py-3 min-w-[150px] whitespace-nowrap font-mono">处置触发时间</th>
                <th className="px-4 py-3 min-w-[150px] whitespace-nowrap">解除时间 / 操作人</th>
                <th className="px-4 py-3 text-right min-w-[110px] whitespace-nowrap sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={18} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileSpreadsheet size={32} className="text-slate-300 dark:text-zinc-600 stroke-1" />
                      <span>未找到符合条件的风控商户记录</span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, idx) => {
                  const isChecked = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors ${
                        isChecked ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                      }`}
                    >
                      {/* 复选框 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelectOne(item.id)}
                          className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500/20 cursor-pointer"
                        />
                      </td>

                      {/* 序号 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap font-mono text-slate-400">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>

                      {/* 商户名称 */}
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5">
                          <span>{item.merchantName}</span>
                          {item.source === '手动添加' && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-500 font-normal">
                              手动
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 经营名称 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operatingName}
                      </td>

                      {/* 聚合商户号 */}
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      {/* 商户性质 */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.merchantNature === '企业'
                              ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                              : item.merchantNature === '个体户'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                          }`}
                        >
                          {item.merchantNature}
                        </span>
                      </td>

                      {/* 所属业务员 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.salespersonName}
                      </td>

                      {/* 所属分公司 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.branchCompany}
                      </td>

                      {/* 所属运营中心 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.operationCenter}
                      </td>

                      {/* 所属集团 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.groupName}
                      </td>

                      {/* 累计交易额 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                        ¥{item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>

                      {/* 贷记卡金额 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap font-mono text-indigo-600 dark:text-indigo-400">
                        ¥{item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>

                      {/* 贷记卡占比 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span
                          className={`font-mono font-bold text-xs px-2 py-0.5 rounded-full ${
                            item.riskStatus === '已解除'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : item.creditRatio >= 60.0
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : item.creditRatio >= 55.0
                              ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {item.creditRatio}%
                        </span>
                      </td>

                      {/* 风控状态 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.riskStatus === '已解除'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : item.riskStatus === '处置中'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : item.riskStatus === '受限'
                              ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {item.riskStatus}
                        </span>
                      </td>

                      {/* 处置执行动作 / 建议 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300 text-[11px]">
                        <div>{item.actionTaken}</div>
                        {item.dilutionNeeded > 0 && item.riskStatus !== '已解除' && (
                          <div className="text-rose-600 text-[10px]">
                            需补充非贷记卡约 ¥{item.dilutionNeeded.toLocaleString()} 稀释至红线
                          </div>
                        )}
                      </td>

                      {/* 处置触发时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                        {item.disposalTriggerTime}
                      </td>

                      {/* 解除时间 / 操作人 */}
                      <td className="px-4 py-3 whitespace-nowrap text-[11px]">
                        {item.riskStatus === '已解除' ? (
                          <div>
                            <span className="font-mono text-emerald-600 dark:text-emerald-400">
                              {item.releaseTime}
                            </span>
                            <div className="text-[10px] text-slate-400">
                              经办：{item.releaseOperator || 'admin'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300 dark:text-zinc-600">—</span>
                        )}
                      </td>

                      {/* 操作列 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-zinc-900 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* 解除处置操作按钮 */}
                          {item.riskStatus !== '已解除' ? (
                            <button
                              type="button"
                              onClick={() => openSingleReleaseModal(item)}
                              className="px-2 py-1 rounded-lg text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                            >
                              解除处置
                            </button>
                          ) : (
                            <span className="px-2 py-1 text-slate-400 text-xs">已解除</span>
                          )}

                          {/* 详情 */}
                          <button
                            type="button"
                            onClick={() => openDetailModal(item)}
                            className="inline-flex items-center gap-0.5 px-2 py-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <span>详情</span>
                            <ArrowRight size={11} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页与单页条数切换 */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-zinc-400">
            显示第 {(currentPage - 1) * pageSize + 1} 至{' '}
            {Math.min(currentPage * pageSize, totalItems)} 条，共{' '}
            <span className="font-semibold text-slate-900 dark:text-white font-mono">
              {totalItems}
            </span>{' '}
            户风控商户
          </div>
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </div>
      </div>

      {/* ─── 5. 模态弹窗挂载 ─── */}
      <AddRiskMerchantModal
        isOpen={isAddModalOpen}
        onClose={closeAddModal}
        onSubmit={handleAddMerchantSubmit}
      />

      <ReleaseRiskMerchantModal
        isOpen={!!singleReleaseTarget}
        merchant={singleReleaseTarget}
        onClose={closeSingleReleaseModal}
        onConfirm={handleConfirmSingleRelease}
      />

      <BatchReleaseRiskModal
        isOpen={isBatchReleaseModalOpen}
        merchants={selectedReleasableMerchants}
        onClose={closeBatchReleaseModal}
        onConfirm={handleConfirmBatchRelease}
      />

      <GuyueRiskDetailModal
        isOpen={!!detailTarget}
        merchant={detailTarget}
        onClose={closeDetailModal}
        onReleaseClick={openSingleReleaseModal}
      />
    </div>
  );
}
