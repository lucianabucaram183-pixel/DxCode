import React from 'react';
import { Download, ArrowRight, Store, CalendarDays, UserCircle2, FileText, ListX, ShieldCheck, BadgeCheck } from 'lucide-react';
import type { BatchTransferSubmitResult } from '../../../../../viewmodels/useBatchTransferViewModel';

interface Props {
  result: BatchTransferSubmitResult;
  onExportRejected: () => void;
}

/** 结果页汇总行 */
const SummaryRow: React.FC<{ icon: React.ReactNode; label: string; value: string; tone?: string }> = ({ icon, label, value, tone }) => (
  <div className="flex items-start justify-between gap-4 px-4 py-3 border-b border-slate-100 dark:border-zinc-800 last:border-0">
    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-500 dark:text-zinc-400 shrink-0">
      {icon}
      {label}
    </span>
    <span className={`text-[13px] font-bold text-right leading-relaxed ${tone || 'text-slate-800 dark:text-zinc-100'}`}>{value}</span>
  </div>
);

/** 步骤 5：结果页 */
const BatchTransferResultView: React.FC<Props> = ({ result, onExportRejected }) => {
  const merchantText = `${result.followMerchantCount} 家商户及名下库存、业绩等资源已同步转移至 ${result.targetOrgName}`;

  return (
    <div className="space-y-4">
      {/* 结果数字卡 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="px-5 py-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-center">
          <p className="text-[13px] font-bold text-emerald-700/90 dark:text-emerald-300/90">成功转移</p>
          <p className="mt-1 text-[32px] leading-none font-extrabold text-emerald-600 dark:text-emerald-400">{result.successCount}</p>
          <p className="mt-1.5 text-[12px] font-medium text-emerald-700/70 dark:text-emerald-300/70">人</p>
        </div>
        <div className="px-5 py-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 text-center">
          <p className="text-[13px] font-bold text-slate-600 dark:text-zinc-300">跳过</p>
          <p className="mt-1 text-[32px] leading-none font-extrabold text-slate-500 dark:text-zinc-300">{result.skippedCount}</p>
          <p className="mt-1.5 text-[12px] font-medium text-slate-500 dark:text-zinc-400">人</p>
        </div>
      </div>

      {/* 转移概览 */}
      <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-700 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900/60 border-b border-slate-200 dark:border-zinc-700">
          <FileText size={14} className="text-primary-500" />
          <span className="text-[13px] font-bold text-slate-800 dark:text-zinc-100">转移概览</span>
        </div>
        <SummaryRow
          icon={<ArrowRight size={13} />}
          label="转移路径"
          value={`${result.sourceOrgName} → ${result.targetOrgName}`}
          tone="text-primary-700 dark:text-primary-300"
        />
        <SummaryRow icon={<Store size={13} />} label="资源同步" value={merchantText} />
        <SummaryRow icon={<CalendarDays size={13} />} label="生效日期" value={result.effectiveDate} />
        <SummaryRow
          icon={result.needsApproval ? <ShieldCheck size={13} /> : <BadgeCheck size={13} />}
          label="审核状态"
          value={result.approvalText}
          tone={result.needsApproval ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'}
        />
        <SummaryRow icon={<UserCircle2 size={13} />} label="操作人" value={result.operator} />
      </div>

      {/* 跳过明细 */}
      {result.skippedCount > 0 && (
        <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900/60 border-b border-rose-200 dark:border-rose-900/60">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-rose-700 dark:text-rose-300">
              <ListX size={14} />
              跳过明细
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[12px] font-bold">{result.skippedCount} 条</span>
          </div>
          <div className="max-h-48 overflow-y-auto custom-scrollbar divide-y divide-rose-100 dark:divide-rose-900/40">
            {result.rejected.map((row, idx) => (
              <div key={`${row.rowNo}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[12px] font-bold text-slate-500 dark:text-zinc-400">
                    第 {row.rowNo} 行
                  </span>
                  <span className="text-[13px] font-bold text-slate-800 dark:text-zinc-100 truncate">
                    {row.name || '—'}
                    {row.account && <span className="ml-1.5 font-mono text-[12px] font-medium text-slate-400">{row.account}</span>}
                  </span>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-900/50 border border-rose-200 dark:border-rose-800 text-[12px] font-bold text-rose-700 dark:text-rose-300">
                  {row.reason}
                </span>
              </div>
            ))}
          </div>
          <div className="px-4 py-3 bg-white dark:bg-zinc-900/60 border-t border-rose-200 dark:border-rose-900/60">
            <button
              type="button"
              onClick={onExportRejected}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-zinc-800 text-rose-700 dark:text-rose-300 text-[13px] font-bold hover:bg-rose-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              <Download size={13} />
              导出异常明细
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchTransferResultView;
