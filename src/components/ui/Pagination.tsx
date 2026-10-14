import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import M3Select from './M3Select';

interface PaginationProps {
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  /** 每页条数可选项，默认 10/20/50/100 */
  pageSizeOptions?: number[];
}

const Pagination: React.FC<PaginationProps> = ({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const [jumpPageInput, setJumpPageInput] = useState('');

  const sizeOptions = useMemo(
    () => (pageSizeOptions.includes(pageSize) ? pageSizeOptions : [pageSize, ...pageSizeOptions]),
    [pageSizeOptions, pageSize]
  );

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= maxVisible; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - maxVisible + 1; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handleJumpPage = () => {
    const target = parseInt(jumpPageInput, 10);
    if (target >= 1 && target <= totalPages) {
      onPageChange(target);
      setJumpPageInput('');
    }
  };

  const handleJumpKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleJumpPage();
  };

  const arrowCls =
    'w-8 h-8 flex items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ' +
    'disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-zinc-300">
      <div className="flex items-center gap-1.5 font-semibold text-slate-500 dark:text-zinc-400">
        <span>
          {totalItems === 0
            ? '显示 0 条记录'
            : `显示 ${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, totalItems)} 条，共 ${totalItems.toLocaleString()} 条记录`}
        </span>
      </div>

      <div className="flex items-center flex-wrap gap-3">
        {/* 页码选择器 */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`${arrowCls} border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 shadow-2xs text-slate-500 dark:text-zinc-400`}
          >
            <ChevronLeft size={14} />
          </button>

          {getPageNumbers().map((page, idx) =>
            typeof page === 'string' ? (
              <span key={`ellipsis-${idx}`} className="px-1 text-slate-400 font-mono">
                ...
              </span>
            ) : (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`w-8 h-8 flex items-center justify-center rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                  page === currentPage
                    ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/25 ring-2 ring-primary-500/20'
                    : 'bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 shadow-2xs hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400'
                }`}
              >
                {page}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`${arrowCls} border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 shadow-2xs text-slate-500 dark:text-zinc-400`}
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* 每页条数选择（MD3 下拉） */}
        <div className="w-[104px]">
          <M3Select
            value={String(pageSize)}
            onChange={(v) => {
              onPageSizeChange(Number(v));
              setJumpPageInput('');
            }}
            options={sizeOptions.map((n) => ({ value: String(n), label: `${n} 条/页` }))}
            searchable={false}
          />
        </div>

        {/* 页码跳转 */}
        <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400 font-medium">
          <span>跳至</span>
          <input
            className="w-11 h-8 px-2 border border-slate-300 dark:border-zinc-700 rounded-xl text-center outline-none transition-all bg-white dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold shadow-2xs hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
            value={jumpPageInput}
            placeholder={String(currentPage)}
            onChange={(e) => setJumpPageInput(e.target.value.replace(/\D/g, ''))}
            onKeyDown={handleJumpKeyDown}
            onBlur={handleJumpPage}
          />
          <span>页</span>
        </div>
      </div>
    </div>
  );
};

export default Pagination;