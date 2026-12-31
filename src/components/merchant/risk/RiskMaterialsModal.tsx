import React from 'react';
import { Download, FileText, X } from 'lucide-react';
import type { RiskMerchantRow } from '../../../types/riskMerchant';
import { getRiskAttachments } from '../../../utils/riskMerchantStorage';

export interface RiskMaterialsModalProps {
  row: RiskMerchantRow;
  onClose: () => void;
  onDownload: (label: string, fileUrl: string) => void;
}

/**
 * 风控材料弹窗
 * 先按调查单详情取 fileUrl1~3，按附件一、二、三顺序列出非空项，逐项下载（不展示商户提交材料）
 */
export default function RiskMaterialsModal({ row, onClose, onDownload }: RiskMaterialsModalProps) {
  const attachments = getRiskAttachments(row);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">风控材料</h3>
            <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-zinc-400">
              {row.merchantName} · 调查编号 {row.surveyId || '—'}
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

        <div className="max-h-[60vh] space-y-2 overflow-y-auto px-6 py-5">
          {attachments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-zinc-700 dark:text-zinc-500">
              该调查单暂无风控材料
            </div>
          ) : (
            attachments.map((file) => (
              <div
                key={file.label}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 transition-colors hover:border-primary-300 dark:border-zinc-700 dark:bg-zinc-800/40"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950/40 dark:text-primary-400">
                    <FileText size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-800 dark:text-zinc-100">{file.label}</div>
                    <div className="truncate text-[11px] text-slate-400 dark:text-zinc-500">{file.fileUrl.split('/').pop()}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDownload(file.label, file.fileUrl)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  <Download size={13} />
                  下载
                </button>
              </div>
            ))
          )}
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
