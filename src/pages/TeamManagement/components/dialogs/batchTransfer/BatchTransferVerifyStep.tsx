import React, { useState } from 'react';
import { CheckCircle2, XCircle, ChevronDown, ChevronRight } from 'lucide-react';
import type { RejectedTransferRow, TransferableRow } from '../../../../../utils/teamTransferImport';

interface BatchTransferVerifyStepProps {
  transferable: TransferableRow[];
  sourceOrgName: string;
}

const REASON_CLASS: Record<string, string> = {
  未匹配到成员: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  格式错误: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  表格内账号重复: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  已离职: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  账户已冻结或业务已关停: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
  仅业务员可转移: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  现所属机构与系统不符: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  非当前操作人直属业务员: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
  已在目标上级: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  与来源上级不一致: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
};

/** 步骤 2：可转移清单（现所属机构统一展示在表头） */
const BatchTransferVerifyStep: React.FC<BatchTransferVerifyStepProps> = ({ transferable, sourceOrgName }) => {
  return (
    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 overflow-hidden shadow-2xs animate-in fade-in duration-150">
      <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-900/60">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 size={14} />
          可转移
          {sourceOrgName && <span className="font-semibold text-slate-700 dark:text-zinc-200">现所属机构：{sourceOrgName}</span>}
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
              className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 last:border-0 hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
            >
              <span className="w-32 shrink-0 text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">{row.member.name}</span>
              <span className="min-w-0 flex-1 font-mono text-[11px] font-medium text-slate-400 truncate">{row.account || row.member.account}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/** 步骤 2：不可转移清单（独立渲染，置于接收机构下方，默认收起） */
export const BatchTransferRejectedList: React.FC<{ rejected: RejectedTransferRow[] }> = ({ rejected }) => {
  const [collapsed, setCollapsed] = useState(true);
  return (
    <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 overflow-hidden shadow-2xs animate-in fade-in duration-150">
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="flex w-full items-center justify-between px-4 py-2.5 bg-rose-50 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-900/60 cursor-pointer transition-colors hover:bg-rose-100/60 dark:hover:bg-rose-950/50"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
          {collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          <XCircle size={14} />
          不可转移
          <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold">{rejected.length} 人</span>
        </span>
        <span className="text-[11px] text-rose-600/80 dark:text-rose-300/80">{collapsed ? '展开' : '收起'}</span>
      </button>
      {!collapsed && (
        <div className="p-3 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto custom-scrollbar">
          {rejected.length === 0 ? (
            <p className="w-full py-4 text-center text-[11px] text-slate-400">全部数据均符合转移条件</p>
          ) : (
            rejected.map((row, idx) => (
              <span
                key={`${row.rowNo}-${idx}`}
                title={`第 ${row.rowNo} 行${row.orgName ? ` · ${row.orgName}` : ''}`}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] leading-none ${REASON_CLASS[row.reason] || REASON_CLASS['格式错误']}`}
              >
                <span className="font-bold">{row.name || '—'}</span>
                <span className="font-mono opacity-70">{row.account || '—'}</span>
                <span className="font-semibold">· {row.reason}</span>
              </span>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default BatchTransferVerifyStep;
