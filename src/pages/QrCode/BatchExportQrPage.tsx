import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  X,
} from 'lucide-react';
import ErrorBoundary from '../../components/common/ErrorBoundary';
import Pagination from '../../components/ui/Pagination';
import { usePermission } from '../../hooks/usePermission';
import { MAX_BATCH_EXPORT_RANGE } from '../../store/useBatchExportQrStore';
import { useBatchExportQrViewModel } from '../../viewmodels/useBatchExportQrViewModel';
import {
  EmptyCodeTypeSelector,
  getEmptyCodeTypeBadgeClass,
} from './EmptyCodeTypeSelector';

const PAGE_PATH = '/qr-code/batch-export';

function BatchExportQrPageContent() {
  const {
    codeTypeOptions,
    selectedCodeType,
    startPlateNo,
    endPlateNo,
    rangeValidation,
    isSubmitEnabled,
    exclusionNotice,
    dismissExclusionNotice,

    handleCodeTypeChange,
    handleStartPlateChange,
    handleEndPlateChange,
    handleQuickFillRange,
    availableRangesForSelectedType,
    handleStartBatchExport,
    handleDownloadTaskExcel,

    paginatedTasks,
    totalItems,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    toastMsg,
  } = useBatchExportQrViewModel();

  const { hasButton, hasField } = usePermission();
  const canExport = hasButton('btn:qr:batch-export:submit');
  const canDownload = hasButton('btn:qr:batch-export:download');

  const showBatchNo = hasField(PAGE_PATH, 'batchNo');
  const showCodeType = hasField(PAGE_PATH, 'codeType');
  const showPlateRange = hasField(PAGE_PATH, 'plateRange');
  const showCount = hasField(PAGE_PATH, 'count');
  const showFileName = hasField(PAGE_PATH, 'fileName');
  const showStatus = hasField(PAGE_PATH, 'status');
  const showOperator = hasField(PAGE_PATH, 'operator');
  const showCreatedAt = hasField(PAGE_PATH, 'createdAt');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ─── 顶部 Toast 消息反馈 ─── */}
      {toastMsg && (
        <div
          className={`fixed top-16 right-8 z-[70] max-w-lg px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-3 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
              : toastMsg.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-200'
              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          ) : toastMsg.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-500 shrink-0" />
          ) : toastMsg.type === 'warning' ? (
            <AlertTriangle size={16} className="text-amber-500 shrink-0" />
          ) : (
            <Info size={16} className="text-blue-500 shrink-0" />
          )}
          <span>{toastMsg.message}</span>
        </div>
      )}

      {/* ─── 1. 批量导出二维码条件配置卡片（MD3 风格） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-6 space-y-6">
        {/* 1. 选择码类型（单选，必填） */}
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

        {/* 2 & 3. 起始码牌编号 & 结束码牌编号（默认置空） */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start text-xs">
          <div className="space-y-2">
            <label
              htmlFor="batch-export-start-plate"
              className="block font-semibold text-slate-700 dark:text-zinc-300"
            >
              起始码牌编号 <span className="text-rose-500">*</span>
            </label>
            <input
              id="batch-export-start-plate"
              type="text"
              inputMode="numeric"
              value={startPlateNo}
              onChange={(e) => handleStartPlateChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canExport && isSubmitEnabled) {
                  handleStartBatchExport();
                }
              }}
              placeholder="请输入起始码牌编号"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold text-sm placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-slate-400 outline-none transition-all ${
                rangeValidation.errorMessage
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
              }`}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="batch-export-end-plate"
                className="font-semibold text-slate-700 dark:text-zinc-300"
              >
                结束码牌编号 <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                起止编号间隔最大不超过 {MAX_BATCH_EXPORT_RANGE} 条
              </span>
            </div>
            <input
              id="batch-export-end-plate"
              type="text"
              inputMode="numeric"
              value={endPlateNo}
              onChange={(e) => handleEndPlateChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canExport && isSubmitEnabled) {
                  handleStartBatchExport();
                }
              }}
              placeholder="请输入结束码牌编号"
              className={`w-full px-3.5 py-2.5 rounded-xl border bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold text-sm placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-slate-400 outline-none transition-all ${
                rangeValidation.errorMessage
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                  : 'border-slate-200 dark:border-zinc-700 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
              }`}
            />

            {/* 结束码牌编号下方：预计导出条数或校验提示 */}
            {rangeValidation.errorMessage ? (
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-medium pt-0.5">
                <AlertCircle size={14} className="shrink-0" />
                <span>{rangeValidation.errorMessage}</span>
              </div>
            ) : rangeValidation.expectedCount !== null ? (
              <div className="text-xs font-medium text-slate-600 dark:text-zinc-300 pt-0.5">
                预计导出数据{' '}
                <span className="font-mono font-bold text-primary-600 dark:text-primary-400">
                  {rangeValidation.expectedCount}
                </span>{' '}
                条
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 dark:text-zinc-500 pt-0.5">
                预计导出数据 — 条
              </div>
            )}
          </div>
        </div>

        {/* 2.5 快捷号段参考与一键填入 */}
        {selectedCodeType && availableRangesForSelectedType.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-zinc-400">
            <span className="font-medium text-slate-600 dark:text-zinc-300">
              当前【{selectedCodeType}】已生成可用号段：
            </span>
            {availableRangesForSelectedType.map((r) => {
              const isSelected = startPlateNo === r.start && endPlateNo === r.end;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleQuickFillRange(r.start, r.end)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold transition-all border ${
                    isSelected
                      ? 'bg-primary-50 text-primary-700 border-primary-300 dark:bg-primary-950/40 dark:text-primary-300 dark:border-primary-800 ring-1 ring-primary-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-primary-400 hover:text-primary-600 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                  }`}
                  title={`点击快速填入 ${r.label}`}
                >
                  {r.label} ({r.count}条)
                </button>
              );
            })}
          </div>
        )}

        {/* 4. 批量导出二维码操作栏（未生成/类型不一致提示展示在按钮前方空位，10s 后自动消失） */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <div className="flex-1 min-w-0">
            {exclusionNotice && (
              <div
                role="alert"
                className={`rounded-xl border px-3.5 py-2 text-xs flex items-center justify-between gap-2.5 animate-in fade-in duration-200 ${
                  exclusionNotice.exportedCount === 0
                    ? 'bg-rose-50/80 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200'
                    : 'bg-amber-50/80 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200'
                }`}
              >
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  {exclusionNotice.exportedCount === 0 ? (
                    <AlertCircle size={15} className="text-rose-500 shrink-0 mt-0.5 sm:mt-0" />
                  ) : (
                    <AlertTriangle size={15} className="text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
                  )}
                  <span className="font-medium leading-relaxed break-words">
                    {exclusionNotice.message}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={dismissExclusionNotice}
                  aria-label="关闭提示"
                  className="p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-opacity shrink-0"
                >
                  <X size={13} />
                </button>
              </div>
            )}
          </div>

          {canExport && (
            <button
              type="button"
              disabled={!isSubmitEnabled}
              onClick={handleStartBatchExport}
              className={`shrink-0 px-6 py-2.5 rounded-xl font-bold text-xs transition-all ${
                !isSubmitEnabled
                  ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed shadow-none'
                  : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm cursor-pointer'
              }`}
            >
              批量导出二维码
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. 导出记录列表（后台生成完成后可直接下载 Excel） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-primary-600 dark:text-primary-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              二维码导出记录
            </h3>
          </div>
          <span className="text-xs text-slate-400 dark:text-zinc-500">
            共 {totalItems} 条导出任务
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 w-16 text-center">序号</th>
                {showBatchNo && <th className="px-4 py-3.5 min-w-[160px]">批次号</th>}
                {showCodeType && <th className="px-4 py-3.5 min-w-[140px]">码类型</th>}
                {showPlateRange && <th className="px-4 py-3.5 min-w-[190px]">码牌编号范围</th>}
                {showCount && <th className="px-4 py-3.5 w-28 text-right">导出数量</th>}
                {showFileName && <th className="px-4 py-3.5 min-w-[260px]">交付 Excel 文件</th>}
                {showStatus && <th className="px-4 py-3.5 w-28 text-center">任务状态</th>}
                {showOperator && <th className="px-4 py-3.5 w-28">操作人</th>}
                {showCreatedAt && <th className="px-4 py-3.5 min-w-[165px]">创建时间</th>}
                <th className="px-4 py-3.5 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800/90 w-28">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedTasks.map((task, idx) => {
                const rowSeq = (currentPage - 1) * pageSize + idx + 1;
                const isReady = task.status === '已完成';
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
                    {showPlateRange && (
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-300">
                        {task.startPlateNo} ~ {task.endPlateNo}
                      </td>
                    )}
                    {showCount && (
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                        <span>{task.count.toLocaleString()}</span>
                        {task.excludedCount && task.excludedCount > 0 ? (
                          <span className="ml-1.5 text-[11px] font-sans font-medium text-amber-600 dark:text-amber-400">
                            (已剔除 {task.excludedCount.toLocaleString()})
                          </span>
                        ) : null}
                      </td>
                    )}
                    {showFileName && (
                      <td
                        className="px-4 py-3 font-mono text-slate-700 dark:text-zinc-300 max-w-xs truncate"
                        title={task.fileName}
                      >
                        {task.fileName}
                      </td>
                    )}
                    {showStatus && (
                      <td className="px-4 py-3 text-center">
                        {isReady ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                            已完成
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                            <Loader2 size={11} className="animate-spin" />
                            生成中
                          </span>
                        )}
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
                    <td className="px-4 py-3 sticky right-0 bg-white dark:bg-zinc-900 text-center">
                      {canDownload && (
                        <button
                          type="button"
                          disabled={!isReady}
                          onClick={() => handleDownloadTaskExcel(task)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            isReady
                              ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 cursor-pointer'
                              : 'text-slate-300 dark:text-zinc-600 cursor-not-allowed'
                          }`}
                        >
                          <Download size={13} />
                          下载
                        </button>
                      )}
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
    </div>
  );
}

export default function BatchExportQrPage() {
  return (
    <ErrorBoundary>
      <BatchExportQrPageContent />
    </ErrorBoundary>
  );
}
