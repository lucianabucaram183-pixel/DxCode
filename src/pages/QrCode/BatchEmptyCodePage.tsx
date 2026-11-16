import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Info,
  Loader2,
} from 'lucide-react';
import ErrorBoundary from '../../components/common/ErrorBoundary';
import Pagination from '../../components/ui/Pagination';
import { usePermission } from '../../hooks/usePermission';
import { MAX_BATCH_EMPTY_CODE_COUNT } from '../../store/useBatchEmptyCodeStore';
import {
  QUICK_COUNT_PRESETS,
  useBatchEmptyCodeViewModel,
} from '../../viewmodels/useBatchEmptyCodeViewModel';
import { BatchEmptyCodePreviewModal } from './BatchEmptyCodePreviewModal';
import {
  EmptyCodeTypeSelector,
  getEmptyCodeTypeBadgeClass,
} from './EmptyCodeTypeSelector';

const PAGE_PATH = '/qr-code/batch-empty-code';

function BatchEmptyCodePageContent() {
  const {
    codeTypeOptions,
    selectedCodeType,
    countInput,
    formError,
    isGenerating,
    isRequiredFilled,

    handleCodeTypeChange,
    handleCountInputChange,
    handleSelectPresetCount,
    handleGenerate,
    handleDownloadExcel,

    paginatedTasks,
    totalItems,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    previewTask,
    previewTotalRows,
    paginatedPreviewRows,
    previewPage,
    previewPageSize,
    setPreviewPage,
    setPreviewPageSize,
    openPreviewModal,
    closePreviewModal,

    toastMsg,
  } = useBatchEmptyCodeViewModel();

  const { hasButton, hasField } = usePermission();
  const canGenerate = hasButton('btn:qr:empty:generate');
  const canDownload = hasButton('btn:qr:empty:download');
  const canPreview = hasButton('btn:qr:empty:preview');

  const showBatchNo = hasField(PAGE_PATH, 'batchNo');
  const showCodeType = hasField(PAGE_PATH, 'codeType');
  const showCount = hasField(PAGE_PATH, 'count');
  const showPlateRange = hasField(PAGE_PATH, 'plateRange');
  const showFileName = hasField(PAGE_PATH, 'fileName');
  const showOperator = hasField(PAGE_PATH, 'operator');
  const showCreatedAt = hasField(PAGE_PATH, 'createdAt');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ─── 顶部 Toast 消息反馈 ─── */}
      {toastMsg && (
        <div
          className={`fixed top-16 right-8 z-[70] px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-3 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          ) : toastMsg.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-500 shrink-0" />
          ) : (
            <Info size={16} className="text-blue-500 shrink-0" />
          )}
          <span>{toastMsg.message}</span>
        </div>
      )}

      {/* ─── 1. 批量生成空码配置卡片（MD3 风格） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-6 space-y-6">
        {/* 码类型单选（MD3 单选卡片） */}
        <div className="space-y-2.5 text-xs">
          <label className="block font-semibold text-slate-700 dark:text-zinc-300">
            码类型 <span className="text-rose-500">*</span>
          </label>
          <EmptyCodeTypeSelector
            options={codeTypeOptions}
            value={selectedCodeType}
            onChange={handleCodeTypeChange}
          />
        </div>

        {/* 生成数量输入与快捷预设 */}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <label
              htmlFor="batch-empty-code-count"
              className="font-semibold text-slate-700 dark:text-zinc-300"
            >
              批量生成数量 <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400 dark:text-zinc-500">
              可输入 1 ~ {MAX_BATCH_EMPTY_CODE_COUNT} 之间的整数，Excel 交付字段：编号、码类型、码牌编号、码牌URL
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <input
                id="batch-empty-code-count"
                type="text"
                inputMode="numeric"
                value={countInput}
                onChange={(e) => handleCountInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canGenerate && isRequiredFilled && !isGenerating) {
                    handleGenerate();
                  }
                }}
                placeholder={`请输入生成数量（最大 ${MAX_BATCH_EMPTY_CODE_COUNT}）`}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold text-sm placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-slate-400 outline-none transition-all ${
                  formError
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                    : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                }`}
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 dark:text-zinc-500">
                个
              </span>
            </div>

            {/* 快捷数量标签 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {QUICK_COUNT_PRESETS.map((preset) => {
                const active = countInput === String(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPresetCount(preset)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-primary-600 text-white border-primary-600 shadow-2xs'
                        : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-primary-400 hover:text-primary-600'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {formError && (
            <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium pt-0.5">
              <AlertCircle size={14} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </div>

        {/* 生成按钮 */}
        <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
          {canGenerate && (
            <button
              type="button"
              disabled={!isRequiredFilled || isGenerating}
              onClick={handleGenerate}
              className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
                !isRequiredFilled || isGenerating
                  ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed shadow-none'
                  : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm cursor-pointer'
              }`}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  正在生成空码...
                </>
              ) : (
                '生成空码'
              )}
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. 批量生成交付记录列表（支持下载本地 Excel 与分页跳转） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-primary-600 dark:text-primary-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              空码生成交付记录
            </h3>
          </div>
          <span className="text-xs text-slate-400 dark:text-zinc-500">
            共 {totalItems} 个交付批次
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 w-16 text-center">序号</th>
                {showBatchNo && <th className="px-4 py-3.5 min-w-[160px]">批次号</th>}
                {showCodeType && <th className="px-4 py-3.5 min-w-[140px]">码类型</th>}
                {showCount && <th className="px-4 py-3.5 w-28 text-right">生成数量</th>}
                {showPlateRange && <th className="px-4 py-3.5 min-w-[190px]">码牌编号范围</th>}
                {showFileName && <th className="px-4 py-3.5 min-w-[260px]">交付 Excel 文件</th>}
                {showOperator && <th className="px-4 py-3.5 w-28">操作人</th>}
                {showCreatedAt && <th className="px-4 py-3.5 min-w-[165px]">生成时间</th>}
                <th className="px-4 py-3.5 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800/90 w-40">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedTasks.map((task, idx) => {
                const rowSeq = (currentPage - 1) * pageSize + idx + 1;
                const endPlateNo = task.startPlateNo + task.count - 1;
                return (
                  <tr
                    key={task.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                  >
                    <td className="px-4 py-3 text-center font-mono font-semibold text-slate-500 dark:text-zinc-400">
                      {rowSeq}
                    </td>
                    {showBatchNo && (
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-zinc-200">
                        {task.batchNo}
                      </td>
                    )}
                    {showCodeType && (
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getEmptyCodeTypeBadgeClass(
                            task.codeType
                          )}`}
                        >
                          {task.codeType}
                        </span>
                      </td>
                    )}
                    {showCount && (
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {task.count.toLocaleString()}
                      </td>
                    )}
                    {showPlateRange && (
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-300">
                        {task.startPlateNo} ~ {endPlateNo}
                      </td>
                    )}
                    {showFileName && (
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-zinc-300 max-w-xs truncate" title={task.fileName}>
                        {task.fileName}
                      </td>
                    )}
                    {showOperator && (
                      <td className="px-4 py-3 font-medium text-slate-700 dark:text-zinc-200">
                        {task.operator}
                      </td>
                    )}
                    {showCreatedAt && (
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-zinc-400">
                        {task.createdAt}
                      </td>
                    )}
                    <td className="px-4 py-3 sticky right-0 bg-white dark:bg-zinc-900">
                      <div className="flex items-center justify-center gap-1.5">
                        {canPreview && (
                          <button
                            type="button"
                            onClick={() => openPreviewModal(task)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            查看
                          </button>
                        )}
                        {canDownload && (
                          <button
                            type="button"
                            onClick={() => handleDownloadExcel(task)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer"
                          >
                            <Download size={13} />
                            下载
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

        {/* 分页 */}
        <div className="border-t border-slate-100 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900">
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>

      {/* ─── 4. 明细预览弹窗 ─── */}
      <BatchEmptyCodePreviewModal
        task={previewTask}
        rows={paginatedPreviewRows}
        totalRows={previewTotalRows}
        currentPage={previewPage}
        pageSize={previewPageSize}
        onPageChange={setPreviewPage}
        onPageSizeChange={setPreviewPageSize}
        onClose={closePreviewModal}
        onDownload={handleDownloadExcel}
      />
    </div>
  );
}

export default function BatchEmptyCodePage() {
  return (
    <ErrorBoundary>
      <BatchEmptyCodePageContent />
    </ErrorBoundary>
  );
}
