import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ProviderAuthQrItem } from '../../types/providerAuthQr';
import { ChannelBadge, PayChannelBadge } from './PayChannelBadge';

interface ProviderAuthQrDeleteModalProps {
  target: ProviderAuthQrItem | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const ProviderAuthQrDeleteModal: React.FC<ProviderAuthQrDeleteModalProps> = ({
  target,
  onClose,
  onConfirm,
}) => {
  if (!target) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle size={17} />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">确认删除</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
            确定要删除以下服务商认证二维码记录吗？删除后将无法恢复。
          </p>

          <div className="rounded-2xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/40 p-3.5 flex items-center gap-3.5">
            <img
              src={target.qrImage}
              alt={`${target.channel}-${target.payChannel}`}
              className="w-14 h-14 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 p-1 object-contain shrink-0"
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <ChannelBadge channel={target.channel} />
                <PayChannelBadge payChannel={target.payChannel} />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">
                操作时间：{target.operatedAt}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/20 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-xs transition-colors cursor-pointer"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
};
