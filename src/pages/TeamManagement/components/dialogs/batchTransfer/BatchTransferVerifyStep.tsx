import React from 'react';
import { CheckCircle2, XCircle, Download, Users } from 'lucide-react';
import type { RejectedTransferRow, TransferableRow } from '../../../../../utils/teamTransferImport';

interface BatchTransferVerifyStepProps {
  fileName: string;
  totalRows: number;
  sourceOrgName: string;
  transferable: TransferableRow[];
  rejected: RejectedTransferRow[];
  onExportRejected: () => void;
  onReupload: () => void;
}

const REASON_CLASS: Record<string, string> = {
  未匹配到成员: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  格式错误: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  表格内账号重复: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  已离职: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  账户已冻结或业务已关停: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
  已在目标上级: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  与来源上级不一致: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
};

/** 步骤 2：可转移 / 不可转移双清单 */
const BatchTransferVerifyStep: React.FC<BatchTransferVerifyStepProps> = ({ fileName, totalRows, sourceOrgName, transferable, rejected, onExportRejected, onReupload }) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700">
        <span className="text-[11px] text-slate-500 dark:text-zinc-400">文件「{fileName}」共解析 {totalRows} 行有效数据</span>
        <span className="text-slate-300 dark:text-zinc-600">|</span>
        {fileName.startsWith('演示数据') && (
          <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
            演示数据
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-zinc-200">
          <Users size={12} className="text-primary-500" />
          推导来源上级：{sourceOrgName || '—'}
        </span>
        <button
          type="button"
          onClick={onReupload}
          className="ml-auto px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          重新上传
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 overflow-hidden shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-900/60">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={14} />
              可转移
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">{transferable.length} 人</span>
          </div>
          <div className="max-h-64 overflow-y-auto custom-scrollbar">
            {transferable.length === 0 ? (
              <p className="px-4 py-8 text-center text-[11px] text-slate-400">没有符合条件的成员</p>
            ) : (
              transferable.map((row) => (
                <div
                  key={`${row.rowNo}-${row.member.id}`}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 last:border-0 hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">
                      {row.member.name}
                      <span className="ml-1.5 font-mono text-[11px] font-medium text-slate-400">{row.account || row.member.account}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">{row.member.orgName}</p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-[11px] font-semibold text-slate-600 dark:text-zinc-300">商户 {row.merchantCount}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 overflow-hidden shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center justify-between px-4 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900/60">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
              <XCircle size={14} />
              不可转移
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold">{rejected.length} 人</span>
          </div>
          <div className="max-h-64 overflow-y-auto custom-scrollbar">
            {rejected.length === 0 ? (
              <p className="px-4 py-8 text-center text-[11px] text-slate-400">全部数据均符合转移条件</p>
            ) : (
              rejected.map((row, idx) => (
                <div
                  key={`${row.rowNo}-${idx}`}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 last:border-0 hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">
                      {row.name || '—'}
                      <span className="ml-1.5 font-mono text-[11px] font-medium text-slate-400">{row.account || '—'}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500">第 {row.rowNo} 行</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${REASON_CLASS[row.reason] || REASON_CLASS['格式错误']}`}>
                    {row.reason}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {rejected.length > 0 && (
        <button
          type="button"
          onClick={onExportRejected}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-bold shadow-xs transition-colors cursor-pointer"
        >
          <Download size={13} />
          导出不可转移明细（{rejected.length} 条）
        </button>
      )}
    </div>
  );
};

export default BatchTransferVerifyStep;