import React, { useState } from 'react';
import { BadgeCheck, Check, X } from 'lucide-react';
import { formatNow } from '../../../utils/merchantStorage';

export interface RiskApproveTimeModalProps {
  rows: { id: string }[];
  description?: string;
  onConfirm: (approveTime: string) => boolean;
  onClose: () => void;
}

/** 把 yyyy-MM-dd HH:mm:ss 转成 datetime-local 需要的 yyyy-MM-ddTHH:mm:ss */
function toInputValue(time: string): string {
  return time.replace(' ', 'T');
}

/** 把输入值规范为 yyyy-MM-dd HH:mm:ss */
function toStoreValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const normalized = trimmed.replace('T', ' ');
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}

/**
 * 标记审核通过弹窗（非国通通道线下整改）
 * - 仅针对未审核通过的非国通通道记录
 * - 填写审核通过时间，确认后同步更新审核状态为「三方审核通过」
 */
export default function RiskApproveTimeModal({ rows, description, onConfirm, onClose }: RiskApproveTimeModalProps) {
  const [approveTime, setApproveTime] = useState(() => toInputValue(formatNow()));
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!approveTime.trim()) {
      setError('请选择审核通过时间');
      return;
    }
    const ok = onConfirm(toStoreValue(approveTime));
    if (!ok) setError('操作失败，请稍后重试');
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <BadgeCheck size={20} className="text-primary-600 dark:text-primary-400" />
              标记审核通过
            </h3>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-zinc-400">
              已选择 {rows.length} 条非国通通道记录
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

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* 审核通过时间 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                审核通过时间 <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setApproveTime(toInputValue(formatNow()));
                  setError('');
                }}
                className="rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-primary-600 transition-colors hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
              >
                使用当前时间
              </button>
            </div>
            <input
              type="datetime-local"
              step={1}
              value={approveTime}
              onChange={(e) => {
                setApproveTime(e.target.value);
                setError('');
              }}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
              <Check size={13} className="mt-0.5 shrink-0 text-emerald-500" />
              {description || '确认后该时间将写入列表「审核通过时间」，审核状态同步更新为「三方审核通过」。'}
            </div>
            {error && <div className="mt-1.5 text-[11px] text-rose-500">{error}</div>}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="h-9 rounded-xl bg-primary-600 px-5 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
          >
            确认标记
          </button>
        </div>
      </div>
    </div>
  );
}
