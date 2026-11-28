import React, { useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  ShieldAlert,
  Sprout,
  X,
  XCircle,
} from 'lucide-react';
import { useGtgyMonitorStore } from '../../store/useGtgyMonitorStore';
import {
  calcOverallCreditRatio,
  evaluateMerchantEligibility,
} from '../../store/useGuyueMerchantStore';
import { GuyueEligibilityCheck, GuyueMerchantItem } from '../../types/guyueMerchant';
import { GuyueMerchantTypeBadge } from './GuyueStatusBadge';

export interface GuyueBatchApplyModalProps {
  isOpen: boolean;
  merchants: GuyueMerchantItem[];
  onClose: () => void;
  onConfirm: (ids: string[]) => void;
}

interface EvaluatedBatchMerchant {
  item: GuyueMerchantItem;
  dynamicEligibility: GuyueEligibilityCheck;
  isPersonalBlocked: boolean;
  canSubmit: boolean;
  reasons: string[];
}

export default function GuyueBatchApplyModal({
  isOpen,
  merchants,
  onClose,
  onConfirm,
}: GuyueBatchApplyModalProps) {
  const riskConfig = useGtgyMonitorStore((state) => state.riskConfig);
  const monitorMerchants = useGtgyMonitorStore((state) => state.merchants);

  const merchantEntryRate = riskConfig.merchantEntryRate ?? 35;
  const overallPersonalStopRate = riskConfig.overallPersonalStopRate ?? 60;
  const overallCreditRatio = useMemo(
    () => calcOverallCreditRatio(monitorMerchants),
    [monitorMerchants]
  );
  const isPersonalStopped = overallCreditRatio >= overallPersonalStopRate;

  const evaluatedList = useMemo<EvaluatedBatchMerchant[]>(() => {
    return merchants.map((item) => {
      const dynamicEligibility = evaluateMerchantEligibility(
        item.eligibility,
        merchantEntryRate
      );
      const isPersonalBlocked = isPersonalStopped && item.merchantType === '个人';
      const reasons = isPersonalBlocked
        ? ['大盘占比超限，暂停受理个人商户报名', ...dynamicEligibility.failReasons]
        : dynamicEligibility.failReasons;
      return {
        item,
        dynamicEligibility,
        isPersonalBlocked,
        canSubmit: dynamicEligibility.isEligible && !isPersonalBlocked,
        reasons,
      };
    });
  }, [merchants, merchantEntryRate, isPersonalStopped]);

  const eligibleMerchants = useMemo(
    () => evaluatedList.filter((e) => e.canSubmit),
    [evaluatedList]
  );

  const ineligibleMerchants = useMemo(
    () => evaluatedList.filter((e) => !e.canSubmit),
    [evaluatedList]
  );

  const hasPersonalBlocked = useMemo(
    () => evaluatedList.some((e) => e.isPersonalBlocked),
    [evaluatedList]
  );

  const eligibleIds = useMemo(
    () => eligibleMerchants.map((e) => e.item.id),
    [eligibleMerchants]
  );

  if (!isOpen || merchants.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-4 text-xs select-none max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/80 dark:border-primary-800 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <Sprout size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>批量商户报名资格核验</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-mono">
                  共选 {merchants.length} 位
                </span>
              </h3>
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

        {/* 大盘关闸一线个人阻断提示 */}
        {hasPersonalBlocked && (
          <div className="p-3 rounded-xl border bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2.5 shrink-0">
            <ShieldAlert size={16} className="text-rose-600 dark:text-rose-400 shrink-0" />
            <div className="text-[11px]">
              <strong className="font-bold">大盘占比超限，暂停受理个人商户报名</strong>
              <span className="ml-1.5 text-rose-700 dark:text-rose-300">
                （当前大盘占比 {overallCreditRatio.toFixed(2)}% ≥ {overallPersonalStopRate}%，已自动拦截个人商户，企业/个体户照常可报）
              </span>
            </div>
          </div>
        )}

        {/* 统计横幅 */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-200/80 dark:border-zinc-800">
            <div className="text-slate-500 text-[11px]">已勾选商户</div>
            <div className="text-lg font-bold font-mono text-slate-900 dark:text-white mt-0.5">
              {merchants.length} <span className="text-xs font-normal text-slate-400">家</span>
            </div>
          </div>
          <div className="bg-emerald-50/60 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800">
            <div className="text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold flex items-center gap-1">
              <CheckCircle2 size={12} />
              资格核验通过
            </div>
            <div className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
              {eligibleMerchants.length}{' '}
              <span className="text-xs font-normal text-emerald-600">家 (准予提报)</span>
            </div>
          </div>
          <div className="bg-rose-50/60 dark:bg-rose-950/30 p-3 rounded-xl border border-rose-200 dark:border-rose-800">
            <div className="text-rose-700 dark:text-rose-300 text-[11px] font-semibold flex items-center gap-1">
              <XCircle size={12} />
              未达标不可提报
            </div>
            <div className="text-lg font-bold font-mono text-rose-700 dark:text-rose-300 mt-0.5">
              {ineligibleMerchants.length}{' '}
              <span className="text-xs font-normal text-rose-600">家 (拦截剔除)</span>
            </div>
          </div>
        </div>

        {/* 校验列表表格 */}
        <div className="flex-1 overflow-y-auto border border-slate-200/90 dark:border-zinc-800 rounded-xl overflow-hidden custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/70 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200 dark:border-zinc-800 sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2.5">商户信息</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap">1. 支付宝认证</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap">2. 前30自然日交易</th>
                <th className="px-3 py-2.5 text-center whitespace-nowrap">
                  3. 贷记卡占比 (&lt;{merchantEntryRate}%)
                </th>
                <th className="px-3.5 py-2.5 whitespace-nowrap">综合核验判定</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {evaluatedList.map(({ item, dynamicEligibility, canSubmit, reasons }) => {
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/50 transition-colors ${
                      !canSubmit ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                    }`}
                  >
                    {/* 商户基本信息 */}
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 dark:text-zinc-100">
                          {item.merchantName}
                        </span>
                        <GuyueMerchantTypeBadge type={item.merchantType} />
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {item.aggregateMerchantNo} · {item.region}
                      </div>
                    </td>

                    {/* 1. 支付宝认证 */}
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {dynamicEligibility.alipayCertified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                          <Check size={12} strokeWidth={3} />
                          已认证
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-bold text-[11px]">
                          <X size={12} strokeWidth={3} />
                          未认证
                        </span>
                      )}
                    </td>

                    {/* 2. 前30自然日实际交易 */}
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {dynamicEligibility.recent30DaysHasTransaction ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                          <Check size={12} strokeWidth={3} />
                          有实际交易
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-bold text-[11px]">
                          <X size={12} strokeWidth={3} />
                          无交易
                        </span>
                      )}
                    </td>

                    {/* 3. 贷记卡占比 */}
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {dynamicEligibility.creditCardRatio < merchantEntryRate ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-mono font-bold text-[11px]">
                          <Check size={12} strokeWidth={3} />
                          {dynamicEligibility.creditCardRatio.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-mono font-bold text-[11px]">
                          <X size={12} strokeWidth={3} />
                          {dynamicEligibility.creditCardRatio.toFixed(1)}% (超标)
                        </span>
                      )}
                    </td>

                    {/* 综合结论 */}
                    <td className="px-3.5 py-3">
                      {canSubmit ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 size={12} />
                          符合准入
                        </span>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                            <XCircle size={12} />
                            不可提报
                          </span>
                          <div className="text-[10px] text-rose-500 leading-tight">
                            {reasons.join('；')}
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 底部确认栏 */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
          <div className="text-slate-500 text-xs">
            {eligibleMerchants.length > 0 ? (
              <span>
                系统将为符合条件的{' '}
                <strong className="text-emerald-600 font-bold">{eligibleMerchants.length}</strong>{' '}
                位商户提交谷雨计划报名
              </span>
            ) : (
              <span className="text-rose-500 font-semibold">
                {hasPersonalBlocked
                  ? '大盘占比超限，暂停受理个人商户报名，且无其他可提报商户'
                  : '所选商户均未达到准入条件，无法执行批量提交'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              disabled={eligibleMerchants.length === 0}
              onClick={() => onConfirm(eligibleIds)}
              className={`px-5 py-2 rounded-xl font-bold shadow-xs transition-all ${
                eligibleMerchants.length > 0
                  ? 'bg-primary-500 hover:bg-primary-600 text-white cursor-pointer hover:shadow'
                  : 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed border border-slate-300/60 dark:border-zinc-700'
              }`}
            >
              提交报名
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
