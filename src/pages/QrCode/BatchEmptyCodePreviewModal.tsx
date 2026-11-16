import React from 'react';
import { Download, FileSpreadsheet, X } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import { BatchEmptyCodeRow, BatchEmptyCodeTask } from '../../types/batchEmptyCode';

interface BatchEmptyCodePreviewModalProps {
  task: BatchEmptyCodeTask | null;
  rows: BatchEmptyCodeRow[];
  totalRows: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onClose: () => void;
  onDownload: (task: BatchEmptyCodeTask) => void;
}

export const BatchEmptyCodePreviewModal: React.FC<BatchEmptyCodePreviewModalProps> = ({
  task,
  rows,
  totalRows,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onClose,
  onDownload,
}) => {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                空码 Excel 明细预览
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5 font-mono">
                {task.fileName}（共 {task.count.toLocaleString()} 条）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="关闭预览"
          >
            <X size={18} />
          </button>
        </div>

        {/* 明细表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/70 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 w-28">编号</th>
                <th className="px-4 py-3 w-40">码类型</th>
                <th className="px-4 py-3 w-40">码牌编号</th>
                <th className="px-4 py-3">码牌URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {rows.map((row) => (
                <tr
                  key={row.seqNo}
                  className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                >
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-600 dark:text-zinc-300">
                    {row.seqNo}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-50 text-primary-700 border border-primary-200/70 dark:bg-primary-950/50 dark:text-primary-300 dark:border-primary-800">
                      {row.codeType}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-800 dark:text-zinc-200">
                    {row.plateNo}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-primary-600 dark:text-primary-400">
                    {row.plateUrl}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 分页与底部操作 */}
        <div className="border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900">
          <Pagination
            totalItems={totalRows}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
          <div className="flex items-center justify-end gap-3 px-6 py-3 border-t border-slate-100 dark:border-zinc-800 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={() => onDownload(task)}
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} />
              下载 Excel 文件
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
