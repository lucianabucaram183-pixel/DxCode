import React from 'react';
import { Copy, Edit3, Link2, X, ZoomIn } from 'lucide-react';
import { ProviderAuthQrItem } from '../../types/providerAuthQr';
import { ChannelBadge, PayChannelBadge } from './PayChannelBadge';

interface ProviderAuthQrDetailModalProps {
  item: ProviderAuthQrItem | null;
  canEdit: boolean;
  onClose: () => void;
  onEdit: (item: ProviderAuthQrItem) => void;
  onPreviewImage: (item: ProviderAuthQrItem) => void;
  onCopyUrl: (url: string) => void;
}

export const ProviderAuthQrDetailModal: React.FC<ProviderAuthQrDetailModalProps> = ({
  item,
  canEdit,
  onClose,
  onEdit,
  onPreviewImage,
  onCopyUrl,
}) => {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              服务商认证二维码详情
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              查看当前通道认证二维码信息与图片地址
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="关闭详情"
          >
            <X size={18} />
          </button>
        </div>

        {/* 内容区 */}
        <div className="p-6 space-y-5 text-xs">
          {/* 二维码大图展示卡片 */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/40 p-5 flex flex-col items-center">
            <div
              onClick={() => onPreviewImage(item)}
              className="relative group w-44 h-44 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 p-2.5 shadow-xs cursor-pointer flex items-center justify-center overflow-hidden"
              title="点击放大查看"
            >
              <img
                src={item.qrImage}
                alt={`${item.channel}-${item.payChannel}认证二维码`}
                className="w-full h-full object-contain rounded-xl"
              />
              <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-white font-semibold">
                <ZoomIn size={20} />
                <span>查看大图</span>
              </div>
            </div>
            <span className="mt-2.5 text-[11px] text-slate-500 dark:text-zinc-400">
              {item.fileName || `${item.channel}-${item.payChannel}服务商认证码`}（点击图片可放大预览）
            </span>
          </div>

          {/* 基础字段信息 */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 p-3.5">
              <div className="text-slate-400 dark:text-zinc-500 mb-1.5">所属通道</div>
              <ChannelBadge channel={item.channel} />
            </div>

            <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 p-3.5">
              <div className="text-slate-400 dark:text-zinc-500 mb-1.5">支付渠道</div>
              <PayChannelBadge payChannel={item.payChannel} />
            </div>

            <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 p-3.5">
              <div className="text-slate-400 dark:text-zinc-500 mb-1">操作人</div>
              <div className="font-semibold text-slate-800 dark:text-zinc-200">{item.operator}</div>
            </div>

            <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 p-3.5">
              <div className="text-slate-400 dark:text-zinc-500 mb-1">操作时间</div>
              <div className="font-mono font-semibold text-slate-800 dark:text-zinc-200">
                {item.operatedAt}
              </div>
            </div>
          </div>

          {/* 认证二维码 URL */}
          <div className="rounded-2xl bg-slate-50/70 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-800 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 dark:text-zinc-500 inline-flex items-center gap-1">
                <Link2 size={13} />
                认证二维码 URL
              </span>
              <button
                type="button"
                onClick={() => onCopyUrl(item.qrUrl)}
                className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline font-semibold cursor-pointer"
              >
                <Copy size={12} />
                复制链接
              </button>
            </div>
            <div className="font-mono text-[11px] text-slate-700 dark:text-zinc-300 break-all bg-white dark:bg-zinc-900 rounded-xl px-3 py-2 border border-slate-200/80 dark:border-zinc-700">
              {item.qrUrl}
            </div>
          </div>
        </div>

        {/* 底部操作 */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/20">
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(item);
              }}
              className="px-4 py-2 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300 hover:bg-primary-100 dark:hover:bg-primary-900/50 font-semibold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 size={13} />
              编辑
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
