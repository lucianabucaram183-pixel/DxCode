import React from 'react';
import { X } from 'lucide-react';
import type { RectificationRow } from '../../../types/rectificationMerchant';
import { resolveRemainingDays } from '../../../utils/rectificationMerchantStorage';

export interface RectificationDetailModalProps {
  row: RectificationRow;
  onClose: () => void;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-xs">
      <span className="w-24 shrink-0 text-slate-400 dark:text-zinc-500">{label}</span>
      <span className="min-w-0 flex-1 break-all text-slate-800 dark:text-zinc-100">{value || '—'}</span>
    </div>
  );
}

/**
 * 商户整改详情（只读）
 * 仅展示整改信息，其他内容不展示
 */
export default function RectificationDetailModal({ row, onClose }: RectificationDetailModalProps) {
  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">整改详情</h3>
            <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-zinc-400">
              {row.merchantName}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">整改信息</div>
            <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
              <Field label="商户名称" value={row.merchantName} />
              <Field label="聚合商户号" value={row.aggregatedMerchantId} />
              <Field label="问题类型" value={row.problemType} />
              <Field label="整改状态" value={row.rectifyStatus} />
              <Field label="整改提交渠道" value={row.channel} />
              <Field label="剩余日期" value={resolveRemainingDays(row.expireTime)} />
              <Field label="下发日期" value={row.issueDate} />
              <Field label="到期日期" value={row.expireTime} />
              <Field label="审核通过日期" value={row.approveTime} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-2 text-xs font-bold text-slate-700 dark:text-zinc-200">整改内容</div>
            <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-zinc-200">
              {row.rectifyContent || '—'}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
