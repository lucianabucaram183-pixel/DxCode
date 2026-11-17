import React from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { GuyueMerchantItem } from '../../types/guyueMerchant';
import { GuyueMerchantTypeBadge, GuyueRegistrationBadge } from './GuyueStatusBadge';

export interface GuyueApplyModalProps {
  isOpen: boolean;
  merchant: GuyueMerchantItem | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}

export default function GuyueApplyModal({
  isOpen,
  merchant,
  onClose,
  onConfirm,
}: GuyueApplyModalProps) {
  if (!isOpen || !merchant) return null;

  const { eligibility } = merchant;
  const { isEligible, failReasons } = eligibility;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs select-none max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Sprout size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>谷雨计划活动商户报名核验</span>
                <GuyueRegistrationBadge status={merchant.registrationStatus} />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                根据谷雨计划准入标准，提交报名前系统将自动执行三项核心指标资格核验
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

        {/* 滚动主体 */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
          {/* 商户基本信息简要卡片 */}
          <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-3.5 border border-slate-200/80 dark:border-zinc-700/60 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                  {merchant.merchantName}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                  经营名称：{merchant.businessName}
                </p>
              </div>
              <GuyueMerchantTypeBadge type={merchant.merchantType} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200/60 dark:border-zinc-700/60 text-[11px]">
              <div>
                <span className="text-slate-400">聚合商户号：</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300">
                  {merchant.aggregateMerchantNo}
                </span>
              </div>
              <div>
                <span className="text-slate-400">支付宝子商户号：</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300">
                  {merchant.alipaySubMerchantNo}
                </span>
              </div>
              <div>
                <span className="text-slate-400">所属区域：</span>
                <span className="text-slate-700 dark:text-zinc-300">{merchant.region}</span>
              </div>
            </div>
          </div>

          {/* 核心：三项硬性指标核验卡片 */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-slate-700 dark:text-zinc-200 text-xs flex items-center justify-between">
              <span>系统核验准入条件（全部满足方可提交）</span>
              <span className="text-[11px] font-normal text-slate-400">
                实时抓取近30天交易与认证数据
              </span>
            </h4>

            {/* 条件 1：完成支付宝认证 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                eligibility.alipayCertified
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      eligibility.alipayCertified
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                    }`}
                  >
                    <ShieldCheck size={16} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 dark:text-zinc-100">
                      1. 完成支付宝认证
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                      要求商户必须在支付宝商户专区完成企业/个体户实名认证
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {eligibility.alipayCertified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check size={12} strokeWidth={3} />
                      已认证通过
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                      <X size={12} strokeWidth={3} />
                      未完成认证
                    </span>
                  )}
                </div>
              </div>

              {eligibility.alipayCertified && (
                <div className="mt-2.5 pt-2 border-t border-emerald-200/50 dark:border-emerald-800/40 text-[11px] text-emerald-800 dark:text-emerald-300/90 flex flex-wrap gap-4">
                  <span>认证时间：{eligibility.alipayCertifyTime || '—'}</span>
                </div>
              )}
            </div>

            {/* 条件 2：报名前30天内有实际交易 */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                eligibility.recent30DaysHasTransaction
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      eligibility.recent30DaysHasTransaction
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                    }`}
                  >
                    <TrendingUp size={16} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 dark:text-zinc-100">
                      2. 报名前 30 天内有实际交易
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                      要求商户在提报前30个自然日内存在真实收款交易（正常动销）
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {eligibility.recent30DaysHasTransaction ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check size={12} strokeWidth={3} />
                      有实际动销
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                      <X size={12} strokeWidth={3} />
                      近30天无交易
                    </span>
                  )}
                </div>
              </div>

              {eligibility.recent30DaysHasTransaction ? (
                <div className="mt-2.5 pt-2 border-t border-emerald-200/50 dark:border-emerald-800/40 text-[11px] text-emerald-800 dark:text-emerald-300/90 flex flex-wrap gap-4">
                  <span>
                    近30天累计交易：
                    <strong className="font-mono">
                      {eligibility.recent30DaysTxnCount?.toLocaleString() || 0}
                    </strong>{' '}
                    笔
                  </span>
                  <span>
                    累计交易总额：¥
                    <strong className="font-mono">
                      {eligibility.recent30DaysTxnAmount?.toLocaleString() || 0}
                    </strong>{' '}
                    元
                  </span>
                </div>
              ) : (
                <div className="mt-2.5 pt-2 border-t border-rose-200/50 dark:border-rose-800/40 text-[11px] text-rose-600 dark:text-rose-400">
                  当前商户近30天交易额为 0 元，不满足动销准入标准，需引导产生真实交易后再提报。
                </div>
              )}
            </div>

            {/* 条件 3：交易额中贷记卡交易额占比小于 35% */}
            <div
              className={`p-3.5 rounded-xl border transition-all ${
                eligibility.creditCardRatio < 35
                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                  : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      eligibility.creditCardRatio < 35
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                    }`}
                  >
                    <CreditCard size={16} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800 dark:text-zinc-100 flex items-center gap-2">
                      <span>3. 交易额中贷记卡交易额占比 &lt; 35%</span>
                      <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                        当前：{eligibility.creditCardRatio.toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                      防范套现与高风险信贷交易，贷记卡交易额占总交易额比例必须严格小于 35%
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {eligibility.creditCardRatio < 35 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check size={12} strokeWidth={3} />
                      达标 ({eligibility.creditCardRatio.toFixed(1)}% &lt; 35%)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                      <X size={12} strokeWidth={3} />
                      超标不符 ({eligibility.creditCardRatio.toFixed(1)}% ≥ 35%)
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`mt-2.5 pt-2 border-t text-[11px] flex flex-wrap gap-4 ${
                  eligibility.creditCardRatio < 35
                    ? 'border-emerald-200/50 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300/90'
                    : 'border-rose-200/50 dark:border-rose-800/40 text-rose-600 dark:text-rose-400'
                }`}
              >
                <span>
                  近30天贷记卡金额：¥
                  <strong className="font-mono">
                    {eligibility.recent30DaysCreditCardAmount?.toLocaleString() || 0}
                  </strong>{' '}
                  元
                </span>
                <span>
                  近30天总交易金额：¥
                  <strong className="font-mono">
                    {eligibility.recent30DaysTxnAmount?.toLocaleString() || 0}
                  </strong>{' '}
                  元
                </span>
              </div>
            </div>
          </div>

          {/* 综合判定结果栏 */}
          <div
            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
              isEligible
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            {isEligible ? (
              <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold text-xs">
                {isEligible ? '综合核验判定：符合报名条件' : '综合核验判定：暂不符合报名条件'}
              </div>
              <div className="text-[11px] leading-relaxed">
                {isEligible
                  ? '商户已通过支付宝实名认证、近30天有健康动销交易且贷记卡交易占比合规，符合谷雨计划活动提报准入要求，准予提交！'
                  : `未达标项：${failReasons.join('；')}。根据规则，三项条件必须全部满足方可提交，其他情况下不可提交！`}
              </div>
            </div>
          </div>
        </div>

        {/* 底部按钮栏 */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!isEligible}
            onClick={() => onConfirm(merchant.id)}
            className={`px-5 py-2 rounded-xl font-bold shadow-xs transition-all flex items-center gap-1.5 ${
              isEligible
                ? 'bg-primary-500 hover:bg-primary-600 text-white cursor-pointer hover:shadow'
                : 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed border border-slate-300/60 dark:border-zinc-700'
            }`}
          >
            <Sprout size={14} />
            <span>确认提交报名</span>
          </button>
        </div>
      </div>
    </div>
  );
}
