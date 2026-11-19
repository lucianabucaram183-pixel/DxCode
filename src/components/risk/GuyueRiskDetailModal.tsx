import React from 'react';
import { X, ShieldAlert, Building2, User, CreditCard, Clock, FileText, CheckCircle2 } from 'lucide-react';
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
  if (!isOpen || !merchant) return null;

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
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  风控商户全貌档案
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    merchant.riskStatus === '已解除'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : merchant.riskStatus === '处置中'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : merchant.riskStatus === '受限'
                      ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {merchant.riskStatus}
                </span>
                <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-500 font-medium">
                  {merchant.source}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                谷雨计划合规风控台账 · 聚合商户号：{merchant.aggregateMerchantNo}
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

          {/* 2. 交易指标卡片 */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
              <CreditCard size={13} className="text-indigo-500" />
              <span>交易额与贷记卡占比指标</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">累计交易总额</span>
                <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                  ¥{merchant.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">贷记卡交易金额</span>
                <div className="font-mono font-bold text-sm text-indigo-600 dark:text-indigo-400 mt-0.5">
                  ¥{merchant.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800">
                <span className="text-[10px] text-slate-400">贷记卡占比</span>
                <div className="font-mono font-bold text-sm text-rose-600 dark:text-rose-400 mt-0.5">
                  {merchant.creditRatio}%
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1 text-slate-500 dark:text-zinc-400">
              <span>
                距 60% 考核红线余量：
                <span
                  className={`font-mono font-bold ml-1 ${
                    merchant.marginToRedLine < 0 ? 'text-rose-500' : 'text-emerald-500'
                  }`}
                >
                  {merchant.marginToRedLine > 0 ? `+${merchant.marginToRedLine}%` : `${merchant.marginToRedLine}%`}
                </span>
              </span>
              {merchant.dilutionNeeded > 0 && (
                <span className="text-rose-600 dark:text-rose-400">
                  需补充非贷记卡约 ¥{merchant.dilutionNeeded.toLocaleString()} 稀释至红线
                </span>
              )}
            </div>
          </div>

          {/* 3. 风控处置与解除记录 */}
          <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
              <Clock size={13} className="text-amber-500" />
              <span>处置与解除追踪日志</span>
            </h4>
            <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-zinc-300">
              <div>
                <span className="text-slate-400">处置执行动作：</span>
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {merchant.actionTaken}
                </span>
              </div>
              <div>
                <span className="text-slate-400">处置触发时间：</span>
                <span className="font-mono">{merchant.disposalTriggerTime}</span>
              </div>
              {merchant.riskStatus === '已解除' && (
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
            {merchant.riskStatus !== '已解除' && onReleaseClick && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReleaseClick(merchant);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              >
                直接解除处置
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
