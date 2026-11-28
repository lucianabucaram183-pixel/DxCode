import React from 'react';
import { X, ShieldAlert, Building2, CreditCard, Clock, CheckCircle2 } from 'lucide-react';
import { useGtgyMonitorStore } from '../../store/useGtgyMonitorStore';
import { GuyueRiskMerchantItem } from '../../types/guyueRiskMerchant';

interface GuyueRiskDetailModalProps {
  isOpen: boolean;
  merchant: GuyueRiskMerchantItem | null;
  onClose: () => void;
  onReleaseClick?: (merchant: GuyueRiskMerchantItem) => void;
}

export default function GuyueRiskDetailModal({
  isOpen,
  merchant,
  onClose,
  onReleaseClick,
}: GuyueRiskDetailModalProps) {
  const riskConfig = useGtgyMonitorStore((s) => s.riskConfig);

  if (!isOpen || !merchant) return null;

  const isDisposal = merchant.riskStatus === '处置中';
  const isReleased = merchant.riskStatus === '已解除';
  const marginToDisposal = Number((riskConfig.merchantDisposalRate - merchant.creditRatio).toFixed(2));
  const diffToRelease = Number((merchant.creditRatio - riskConfig.merchantReleaseRate).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150 text-xs select-none">
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/80 dark:border-primary-800 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <ShieldAlert size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  风控商户详情档案
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isReleased
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : isDisposal
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {merchant.riskStatus}
                </span>
              </div>              <p className="text-[11px] text-slate-400 mt-0.5">
                聚合商户号：<span className="font-mono">{merchant.aggregateMerchantNo}</span> ·{' '}
                {merchant.source}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 滚动内容 */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* 1. 基础与组织信息 */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
              <Building2 size={13} className="text-primary-500" />
              <span>商户身份与组织归属</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400">商户名称：</span>
                <span className="font-semibold text-slate-800 dark:text-zinc-200">
                  {merchant.merchantName}
                </span>
              </div>
              <div>
                <span className="text-slate-400">经营名称：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.operatingName}</span>
              </div>
              <div>
                <span className="text-slate-400">聚合商户号：</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300">
                  {merchant.aggregateMerchantNo}
                </span>
              </div>
              <div>
                <span className="text-slate-400">三方商户号：</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300">
                  {merchant.thirdPartyMerchantNo || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400">商户性质：</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                  {merchant.merchantNature}
                </span>
              </div>
              <div>
                <span className="text-slate-400">所属业务员：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.salespersonName}</span>
              </div>
              <div>
                <span className="text-slate-400">所属分公司：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.branchCompany}</span>
              </div>
              <div>
                <span className="text-slate-400">所属运营中心：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.operationCenter}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">所属集团：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.groupName}</span>
              </div>
            </div>
          </div>

          {/* 2. 近 7 天交易与风控阈值指标 */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
              <CreditCard size={13} className="text-indigo-500" />
              <span>近 7 天交易与风控阈值指标</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">近 7 天交易总额</span>
                <div className="font-mono font-bold text-xs text-slate-900 dark:text-white mt-0.5">
                  ¥{merchant.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">近 7 天贷记卡金额</span>
                <div className="font-mono font-bold text-xs text-indigo-600 dark:text-indigo-400 mt-0.5">
                  ¥{merchant.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">贷记卡占比</span>
                <div
                  className={`font-mono font-bold text-xs mt-0.5 ${
                    isReleased
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isDisposal
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {merchant.creditRatio}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 text-slate-500 dark:text-zinc-400">
              {isDisposal || merchant.creditRatio >= riskConfig.merchantReleaseRate ? (
                <span>
                  距解除线 (&lt;{riskConfig.merchantReleaseRate}%)：
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400 ml-1">
                    {diffToRelease > 0 ? `+${diffToRelease}%` : `${diffToRelease}%`}
                  </span>
                </span>
              ) : (
                <span>
                  距处置线 ({riskConfig.merchantDisposalRate}%) 余量：
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 ml-1">
                    {marginToDisposal > 0 ? `+${marginToDisposal}%` : `${marginToDisposal}%`}
                  </span>
                </span>
              )}

              {merchant.dilutionNeeded > 0 && !isReleased && (
                <span className="text-rose-600 dark:text-rose-400">
                  需补充非贷记卡约 ¥{merchant.dilutionNeeded.toLocaleString()} 回落至 &lt;
                  {riskConfig.merchantReleaseRate}%
                </span>
              )}
            </div>
          </div>

          {/* 3. 处置通道参数与恢复追踪 */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
              <Clock size={13} className="text-amber-500" />
              <span>处置动作与恢复机制</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-zinc-300">
              <div>
                <span className="text-slate-400">处置执行动作：</span>
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {merchant.actionTaken}
                </span>
              </div>
              {merchant.zfbDisablePayChannels && (
                <div>
                  <span className="text-slate-400">禁用渠道参数：</span>
                  <code className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-mono text-[10px]">
                    zfbDisablePayChannels = {merchant.zfbDisablePayChannels}
                  </code>
                </div>
              )}
              <div className="text-slate-500 dark:text-zinc-400">
                <span className="text-slate-400">恢复与限制规则：</span>
                近 7 天占比回落至 &lt;{riskConfig.merchantReleaseRate}% 自动解除（不按天数计算）；非贷记卡永不自动限制。
              </div>
              <div>
                <span className="text-slate-400">处置触发时间：</span>
                <span className="font-mono">{merchant.disposalTriggerTime}</span>
              </div>
              {isReleased && (
                <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-zinc-700 space-y-1 text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 size={13} />
                    <span>该商户已于 {merchant.releaseTime} 解除处置</span>
                  </div>
                  <div>
                    <span className="text-slate-400">审核操作人：</span>
                    <span>{merchant.releaseOperator || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">解除原因说明：</span>
                    <span>{merchant.releaseReason || '—'}</span>
                  </div>
                </div>
              )}
              {merchant.remark && (
                <div>
                  <span className="text-slate-400">业务备注：</span>
                  <span>{merchant.remark}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div>
            {!isReleased && onReleaseClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReleaseClick(merchant);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              >
                人工审核解除
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
