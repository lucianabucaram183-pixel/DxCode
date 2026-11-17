import React from 'react';
import {
  ArrowRight,
  Clock,
  History,
  Info,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { GuyueMerchantItem } from '../../types/guyueMerchant';
import { GuyueRegistrationBadge } from './GuyueStatusBadge';

export interface GuyueHistoryModalProps {
  isOpen: boolean;
  merchant: GuyueMerchantItem | null;
  onClose: () => void;
}

export default function GuyueHistoryModal({
  isOpen,
  merchant,
  onClose,
}: GuyueHistoryModalProps) {
  if (!isOpen || !merchant) return null;

  const logs = merchant.changeLogs || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs select-none max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/80 dark:border-primary-800 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <History size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>报名状态变更记录</span>
                <span className="text-xs font-normal text-slate-400">
                  （{merchant.merchantName}）
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                记录该商户自入网以来的完整谷雨计划状态流转履历
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 变更记录列表 */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
          {logs.length === 0 ? (
            <div className="py-12 text-center text-slate-400">暂无变更记录</div>
          ) : (
            logs.map((log, index) => (
              <div
                key={log.id}
                className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-3.5 border border-slate-200/80 dark:border-zinc-800 space-y-2 hover:border-primary-300 dark:hover:border-primary-800 transition-colors"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 border border-primary-200/60 dark:border-primary-800">
                      {log.changeType}
                    </span>
                    <span className="font-mono text-slate-400 text-[11px]">
                      {log.changeTime}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                    <span className="text-slate-500">
                      {log.beforeStatus === '—' ? '初始' : log.beforeStatus}
                    </span>
                    <ArrowRight size={12} className="text-slate-400" />
                    <GuyueRegistrationBadge status={log.afterStatus} />
                  </div>
                </div>

                <div className="text-[11px] text-slate-700 dark:text-zinc-300 bg-white dark:bg-zinc-800 p-2.5 rounded-lg border border-slate-200/60 dark:border-zinc-700 leading-relaxed">
                  {log.remark}
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <User size={11} />
                    操作人：<strong className="text-slate-600 dark:text-zinc-300 font-medium">{log.operator}</strong>
                  </span>
                  <span>来源：{log.source}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 底部关闭按钮 */}
        <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold shadow-xs cursor-pointer transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
