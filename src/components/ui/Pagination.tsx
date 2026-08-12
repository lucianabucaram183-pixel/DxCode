import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const [jumpPageInput, setJumpPageInput] = useState('');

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

  return (
    <div className="px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30 gap-3 text-xs text-slate-600 dark:text-zinc-300">
      <div className="flex items-center space-x-1.5 font-medium">
        <span>
          {totalItems === 0
            ? '显示 0 条记录'
            : `显示 ${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, totalItems)} 条，共 ${totalItems.toLocaleString()} 条记录`}
        </span>
      </div>

      <div className="flex items-center flex-wrap gap-3">
        {/* 页码选择器 */}
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="w-7 h-7 border border-slate-200 dark:border-zinc-700 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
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
                className={`w-7 h-7 border flex items-center justify-center rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  page === currentPage
                    ? 'border-primary-500 bg-primary-500 text-white shadow-xs'
                    : 'border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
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
            className="w-7 h-7 border border-slate-200 dark:border-zinc-700 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* 每页条数选择框 */}
        <div className="flex items-center">
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              setJumpPageInput('');
            }}
            className="border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-xs outline-none bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold cursor-pointer focus:ring-2 focus:ring-primary-500"
          >
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
            <option value={100}>100 条/页</option>
          </select>
        </div>

        {/* 页码跳转 */}
        <div className="flex items-center space-x-1.5 text-slate-500 dark:text-zinc-400">
          <span>跳至</span>
          <input
            className="w-10 h-7 border border-slate-200 dark:border-zinc-700 rounded-lg text-center outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-slate-900 dark:text-white font-mono font-bold"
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
