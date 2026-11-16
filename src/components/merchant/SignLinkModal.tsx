import React, { useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  /** 商户名称 */
  merchantName?: string;
  /** 签约链接（为空表示尚未生成） */
  signUrl?: string;
  /** 签约状态：待签约 / 已签约 / 签约失败 */
  signStatus?: string;
  /** 未查询到变更记录 */
  notFound?: boolean;
  /** 变更明细（成功态展示，如「结算周期：D1 → D0」） */
  detailText?: string;
  /** 签约完成时间 */
  finishedTime?: string;
  /** 重新获取签约链接 */
  onRefresh?: () => void;
  /** 模拟商户签约成功 */
  onSignSuccess?: () => void;
  /** 模拟商户签约失败 */
  onSignFail?: () => void;
  /** 撤销该变更申请（未签约 / 签约失败时可用） */
  onRevoke?: () => void;
}

/**
 * 签约链接弹窗（银盛通道「变更结算周期」）。
 * MD3 风格：圆角卡片、状态层、聚焦光环、统一过渡。
 * 三种内容状态：
 * ① 待签约：展示银盛渠道签约地址，供复制后发给商户签约
 * ② 未查询到变更记录：无记录 / 平台尚未审核 / 平台已驳回
 * ③ 变更成功：商户签约成功，结算周期已变更
 */
export default function SignLinkModal({
  open,
  onClose,
  merchantName,
  signUrl,
  signStatus,
  notFound,
  detailText,
  finishedTime,
  onRefresh,
  onSignSuccess,
  onSignFail,
  onRevoke,
}: Props) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    if (!signUrl) return;
    try {
      await navigator.clipboard.writeText(signUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('复制签约链接失败', e);
    }
  };

  const signed = signStatus === '已签约';

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-[28px] shadow-2xl w-full max-w-lg max-h-[92vh] overflow-hidden flex flex-col border border-slate-100 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
        {/* 标题栏 */}
        <div className="px-7 py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">查询变更状态</h3>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            aria-label="关闭"
          >
            <X size={20} />
          </button>
        </div>

        {/* 内容区 */}
        <div className="px-7 py-6 space-y-3 overflow-y-auto">
          {signed ? (
            /* ③ 变更成功 */
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> 变更成功
              </div>
              {merchantName && (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  商户名称：<span className="text-slate-800 dark:text-zinc-200 font-semibold">{merchantName}</span>
                </div>
              )}
              {detailText && (
                <div className="text-xs text-slate-500 dark:text-slate-400">{detailText}</div>
              )}
              {finishedTime && (
                <div className="text-xs text-slate-400 dark:text-slate-500">签约完成时间：{finishedTime}</div>
              )}
            </div>
          ) : notFound ? (
            /* ② 未查询到变更记录 */
            <div className="py-6 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">未查询到变更记录</p>
            </div>
          ) : (
            /* ① 待签约：展示签约地址 */
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800 dark:text-zinc-200">银盛渠道签约地址</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                <Info size={13} className="shrink-0 mt-0.5" />
                <span>注：复制该地址，在浏览器中打开并进行签约</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 w-12">签约地址</span>
                <input
                  readOnly
                  value={signUrl || '尚未生成签约链接，请点击「重新获取」'}
                  className="h-9 flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 text-xs text-slate-700 dark:text-zinc-200 transition-all focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 outline-none"
                />
                <button
                  onClick={() => {
                    setCopied(false);
                    onRefresh?.();
                  }}
                  className="h-9 shrink-0 px-4 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold shadow-md shadow-blue-500/25 transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap"
                >
                  重新获取
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  disabled={!signUrl}
                  className="h-8 px-4 rounded-full border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-zinc-800 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {copied ? '已复制' : '复制链接'}
                </button>
              </div>
              {signStatus === '签约失败' && (
                <div className="text-xs text-rose-600 dark:text-rose-400">商户签约失败，可重新获取签约链接后再签约</div>
              )}
              {/* 演示：模拟商户签约结果 / 撤销申请 */}
              <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <span className="text-xs text-slate-400 dark:text-slate-500">模拟商户签约：</span>
                <button
                  type="button"
                  onClick={onSignSuccess}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-semibold transition-colors cursor-pointer"
                >
                  签约成功
                </button>
                <button
                  type="button"
                  onClick={onSignFail}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 font-semibold transition-colors cursor-pointer"
                >
                  签约失败
                </button>
                {onRevoke && (
                  <button
                    type="button"
                    onClick={onRevoke}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-zinc-200 font-semibold transition-colors cursor-pointer ml-auto"
                  >
                    撤销变更申请
                  </button>
                )}
              </div>
              {merchantName && (
                <div className="text-xs text-slate-400 dark:text-slate-500">
                  商户：<span className="text-slate-600 dark:text-zinc-300">{merchantName}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-3 border-t border-slate-100 dark:border-zinc-800 flex justify-end gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-full border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-sm font-semibold transition-all shadow-sm cursor-pointer"
          >
            关闭
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-500/25 transition-all active:scale-[0.97] cursor-pointer"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
