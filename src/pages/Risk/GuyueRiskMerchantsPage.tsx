import React from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import AddRiskMerchantModal from '../../components/risk/AddRiskMerchantModal';
import BatchReleaseRiskModal from '../../components/risk/BatchReleaseRiskModal';
import GuyueRiskDetailModal from '../../components/risk/GuyueRiskDetailModal';
import ReleaseRiskMerchantModal from '../../components/risk/ReleaseRiskMerchantModal';
import {
  GROUP_OPTIONS,
  MERCHANT_NATURE_OPTIONS,
  useGuyueRiskMerchantViewModel,
} from '../../viewmodels/useGuyueRiskMerchantViewModel';

function M3Checkbox({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`w-4 h-4 rounded-[5px] inline-flex items-center justify-center border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/30 ${
        checked
          ? 'bg-primary-500 border-primary-500 text-white'
          : 'bg-white dark:bg-zinc-900 border-slate-300 dark:border-zinc-600 hover:border-primary-400'
      }`}
    >
      {checked && <Check size={11} strokeWidth={3} />}
    </button>
  );
}

const INPUT_CLS =
  'w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500';

/** 状态仅保留一个小圆点语义色，文字统一中性色 */
const STATUS_META: Record<string, { dot: string; text: string }> = {
  处置中: { dot: 'bg-rose-500', text: 'text-slate-800 dark:text-zinc-100' },
  预警关注: { dot: 'bg-amber-500', text: 'text-slate-800 dark:text-zinc-100' },
  已解除: { dot: 'bg-emerald-500', text: 'text-slate-500 dark:text-zinc-400' },
  正常: { dot: 'bg-slate-300', text: 'text-slate-500 dark:text-zinc-400' },
};

export default function GuyueRiskMerchantsPage() {
  const {
    riskConfig,
    filters,
    updateFilter,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    overviewStats,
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

    isAddModalOpen,
    openAddModal,
    closeAddModal,
    existingAggregateNos,
    handleAddMerchantsSubmit,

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

  const statusFilterOptions = [
    { value: '处置中', label: `处置中 (${overviewStats.disposalCount})` },
    { value: '预警关注', label: `预警关注 (${overviewStats.warningCount})` },
    { value: '已解除', label: `已解除 (${overviewStats.releasedCount})` },
    { value: '正常', label: `正常 (${overviewStats.normalCount})` },
  ];

  return (
    <div className="space-y-4 pb-14 text-slate-800 dark:text-zinc-200">
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-sm backdrop-blur">
          <CheckCircle2 size={16} className="text-white/70" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── 1. 检索区域（风格对齐风控记录表） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户信息
            </label>
            <input
              type="text"
              placeholder="名称 / 经营名 / 聚合号"
              value={filters.merchantInfo}
              onChange={(e) => updateFilter('merchantInfo', e.target.value)}
              className={INPUT_CLS}
            />
          </div>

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

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              风控状态
            </label>
            <MultiSelect
              options={statusFilterOptions}
              value={filters.riskStatuses}
              onChange={(vals) => updateFilter('riskStatuses', vals)}
              placeholder="全部"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属分公司
            </label>
            <input
              type="text"
              placeholder="请输入所属分公司"
              value={filters.branchCompany}
              onChange={(e) => updateFilter('branchCompany', e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属运营中心
            </label>
            <input
              type="text"
              placeholder="请输入所属运营中心"
              value={filters.operationCenter}
              onChange={(e) => updateFilter('operationCenter', e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs pt-1 border-t border-dashed border-slate-200/70 dark:border-zinc-800 animate-in fade-in duration-150">
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属业务员
              </label>
              <input
                type="text"
                placeholder="账号 / 姓名"
                value={filters.salespersonName}
                onChange={(e) => updateFilter('salespersonName', e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属集团
              </label>
              <MultiSelect
                options={GROUP_OPTIONS.filter((g) => g.value !== '全部')}
                value={filters.groupNames}
                onChange={(vals) => updateFilter('groupNames', vals)}
                placeholder="全部"
                searchable
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                贷记卡占比 (%)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  placeholder="最小"
                  value={filters.ratioMin}
                  onChange={(e) => updateFilter('ratioMin', e.target.value)}
                  className={`${INPUT_CLS} font-mono`}
                />
                <span className="text-slate-300">—</span>
                <input
                  type="number"
                  placeholder="最大"
                  value={filters.ratioMax}
                  onChange={(e) => updateFilter('ratioMax', e.target.value)}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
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
                placeholder="选择日期范围"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-zinc-800">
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs transition-colors cursor-pointer text-xs"
          >
            <Search size={13} />
            <span>查询</span>
          </button>
          <button
            type="button"
            onClick={toggleFilterExpanded}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 cursor-pointer rounded-xl hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-colors"
          >
            <span>{isFilterExpanded ? '收起' : '展开'}</span>
            {isFilterExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* ─── 2. 操作工具栏 ─── */}
      <div className="flex items-center justify-end gap-2 flex-nowrap overflow-x-auto px-1">
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus size={13} />
          <span>手动添加商户</span>
        </button>

        <button
          type="button"
          disabled={selectedReleasableMerchants.length === 0}
          onClick={openBatchReleaseModal}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            selectedReleasableMerchants.length > 0
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer'
              : 'border-slate-200 dark:border-zinc-700 text-slate-300 dark:text-zinc-600 cursor-not-allowed'
          }`}
        >
          <ShieldCheck size={13} />
          <span>
            批量解除处置
            {selectedReleasableMerchants.length > 0 ? ` (${selectedReleasableMerchants.length})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download size={13} />
          <span>导出</span>
        </button>
      </div>

      {/* ─── 3. 数据表格 + 分页 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/60 border-b border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-medium">
                <th className="px-3.5 py-3.5 w-9 text-center align-middle">
                  <M3Checkbox
                    checked={isAllCurrentPageSelected}
                    onChange={handleToggleSelectAll}
                    ariaLabel="全选当前页"
                  />
                </th>
                <th className="px-3 py-3.5 w-12 text-center whitespace-nowrap">序号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">经营名称</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">聚合商户号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">商户性质</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属业务员</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属分公司</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属运营中心</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属集团</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">交易总额(元)</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">贷记卡额(元)</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">贷记卡占比</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">风控状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">处置动作</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">触发时间</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                  操作
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={17} className="py-16 text-center text-slate-400">
                    <FileSpreadsheet size={28} className="mx-auto mb-2 stroke-1 text-slate-300" />
                    未找到符合条件的风控商户记录
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, idx) => {
                  const isChecked = selectedIds.includes(item.id);
                  const isReleased = item.riskStatus === '已解除';
                  const statusMeta = STATUS_META[item.riskStatus] ?? STATUS_META['正常'];

                  const ratioCls = isReleased
                    ? 'text-slate-400 dark:text-zinc-500'
                    : item.creditRatio >= riskConfig.merchantDisposalRate
                    ? 'text-rose-600 dark:text-rose-400'
                    : item.creditRatio >= riskConfig.merchantWarningRate
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-600 dark:text-zinc-300';

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 ${
                        isChecked ? 'bg-slate-50 dark:bg-zinc-800/60' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 text-center">
                        <M3Checkbox
                          checked={isChecked}
                          onChange={() => handleToggleSelectOne(item.id)}
                          ariaLabel={`选择 ${item.merchantName}`}
                        />
                      </td>

                      <td className="px-2 py-2.5 text-center font-mono text-slate-400">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-900 dark:text-zinc-100">
                            {item.merchantName}
                          </span>
                          {item.source === '手动添加' && (
                            <span className="text-[10px] text-slate-400 border border-slate-200 dark:border-zinc-700 rounded px-1 leading-4">
                              手动
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        {item.operatingName}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.aggregateMerchantNo}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        {item.merchantNature}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="text-slate-700 dark:text-zinc-300">
                          {item.salespersonName}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {item.salespersonAccount || '—'}
                        </div>
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        {item.branchCompany || '—'}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        {item.operationCenter || '—'}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        {item.groupName || '—'}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                        {item.totalAmount.toLocaleString('zh-CN', {
                          minimumFractionDigits: 2,
                        })}
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                        {item.creditAmount.toLocaleString('zh-CN', {
                          minimumFractionDigits: 2,
                        })}
                      </td>

                      <td
                        className={`px-4 py-2.5 whitespace-nowrap text-right font-mono tabular-nums font-medium ${ratioCls}`}
                      >
                        {item.creditRatio}%
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                          <span className={`font-medium ${statusMeta.text}`}>{item.riskStatus}</span>
                        </div>
                      </td>

                      <td className="px-4 py-2.5 text-slate-600 dark:text-zinc-400 max-w-[240px]">
                        <div className="truncate" title={item.actionTaken}>
                          {isReleased ? '解除限制，恢复全渠道收款' : item.actionTaken}
                        </div>
                      </td>

                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                        {item.disposalTriggerTime}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => openDetailModal(item)}
                            className="text-primary-600 dark:text-primary-400 hover:underline font-semibold cursor-pointer text-xs"
                          >
                            详情
                          </button>
                          {!isReleased ? (
                            <button
                              type="button"
                              onClick={() => openSingleReleaseModal(item)}
                              className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer text-xs"
                            >
                              解除
                            </button>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-zinc-600">—</span>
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

        {/* ── 分页 ── */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>
              第 {totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0}-
              {Math.min(currentPage * pageSize, totalItems)} 条 / 共{' '}
              <span className="font-mono text-slate-600 dark:text-zinc-300">{totalItems}</span> 户
            </span>
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    '确认恢复风控商户台账为系统默认演示数据吗？手动添加与解除操作将被重置。'
                  )
                ) {
                  resetToInitial();
                }
              }}
              className="hover:text-slate-600 dark:hover:text-zinc-300 underline-offset-2 hover:underline cursor-pointer"
            >
              恢复演示数据
            </button>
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

      <AddRiskMerchantModal
        isOpen={isAddModalOpen}
        existingAggregateNos={existingAggregateNos}
        onClose={closeAddModal}
        onSubmit={handleAddMerchantsSubmit}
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
