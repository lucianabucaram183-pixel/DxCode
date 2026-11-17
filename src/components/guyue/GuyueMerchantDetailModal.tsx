import React from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSpreadsheet,
  History,
  Info,
  MapPin,
  ShieldCheck,
  Sprout,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { GuyueMerchantItem } from '../../types/guyueMerchant';
import {
  GuyueMerchantStatusBadge,
  GuyueMerchantTypeBadge,
  GuyueRegistrationBadge,
  GuyueTransactionStatusBadge,
} from './GuyueStatusBadge';

export interface GuyueMerchantDetailModalProps {
  isOpen: boolean;
  merchant: GuyueMerchantItem | null;
  onClose: () => void;
  onOpenHistory?: (merchant: GuyueMerchantItem) => void;
  onOpenApply?: (merchant: GuyueMerchantItem) => void;
}

export default function GuyueMerchantDetailModal({
  isOpen,
  merchant,
  onClose,
  onOpenHistory,
  onOpenApply,
}: GuyueMerchantDetailModalProps) {
  if (!isOpen || !merchant) return null;

  const canApply =
    merchant.registrationStatus === '未报名' ||
    merchant.registrationStatus === '报名失败';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-5 text-xs select-none max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Sprout size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>谷雨计划商户详情</span>
                <GuyueRegistrationBadge status={merchant.registrationStatus} />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                聚合商户号：<span className="font-mono">{merchant.aggregateMerchantNo}</span>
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

        {/* 滚动内容区 */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar">
          {/* 1. 基础商户信息 */}
          <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 text-xs">
              <Building2 size={14} className="text-primary-500" />
              <span>基础商户信息</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">商户名称</span>
                <span className="font-bold text-slate-800 dark:text-zinc-100">
                  {merchant.merchantName}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">经营名称</span>
                <span className="text-slate-700 dark:text-zinc-200">
                  {merchant.businessName}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">商户性质</span>
                <GuyueMerchantTypeBadge type={merchant.merchantType} />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">聚合商户号</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200">
                  {merchant.aggregateMerchantNo}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">三方商户号</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200">
                  {merchant.thirdPartyMerchantNo}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">支付宝子商户号</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200">
                  {merchant.alipaySubMerchantNo}
                </span>
              </div>
              <div className="sm:col-span-3">
                <span className="text-slate-400 block mb-0.5">商户所属区域</span>
                <span className="text-slate-700 dark:text-zinc-200 flex items-center gap-1">
                  <MapPin size={12} className="text-slate-400" />
                  {merchant.region}
                </span>
              </div>
            </div>
          </div>

          {/* 2. 入网与归属信息 */}
          <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 text-xs">
              <Users size={14} className="text-primary-500" />
              <span>入网与组织归属信息</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">入网时间</span>
                <span className="font-mono text-slate-700 dark:text-zinc-200">
                  {merchant.networkEntryTime}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">商户状态</span>
                <GuyueMerchantStatusBadge status={merchant.merchantStatus} />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">交易状态</span>
                <GuyueTransactionStatusBadge status={merchant.transactionStatus} />
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">所属业务员</span>
                <span className="font-semibold text-slate-800 dark:text-zinc-100">
                  {merchant.salespersonName}{' '}
                  <span className="font-mono text-slate-400 font-normal">
                    ({merchant.salespersonAccount})
                  </span>
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">所属分公司</span>
                <span className="text-slate-700 dark:text-zinc-200">
                  {merchant.branchCompany}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">所属运营中心</span>
                <span className="text-slate-700 dark:text-zinc-200">
                  {merchant.operationCenter}
                </span>
              </div>
              <div className="sm:col-span-3">
                <span className="text-slate-400 block mb-0.5">所属集团</span>
                <span className="font-semibold text-slate-800 dark:text-zinc-100">
                  {merchant.groupName}
                </span>
              </div>
            </div>
          </div>

          {/* 3. 谷雨计划报名信息 */}
          <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5">
                <Sprout size={14} className="text-emerald-500" />
                <span>谷雨计划活动报名信息</span>
              </span>
              <GuyueRegistrationBadge status={merchant.registrationStatus} />
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">报名状态</span>
                <span className="font-bold text-slate-800 dark:text-zinc-100">
                  {merchant.registrationStatus}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">报名时间</span>
                <span className="font-mono text-slate-700 dark:text-zinc-200">
                  {merchant.registrationTime}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">提交人</span>
                <span className="text-slate-700 dark:text-zinc-200">
                  {merchant.submitter}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">提交来源</span>
                <span className="text-slate-700 dark:text-zinc-200">
                  {merchant.submissionSource}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 block mb-0.5">报名状态更新时间</span>
                <span className="font-mono text-slate-700 dark:text-zinc-200">
                  {merchant.statusUpdateTime}
                </span>
              </div>
              <div className="sm:col-span-3">
                <span className="text-slate-400 block mb-0.5">报名状态备注说明</span>
                <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 text-xs">
                  {merchant.registrationRemark || '暂无状态备注'}
                </div>
              </div>
            </div>
          </div>

          {/* 4. 资格核验指标详情（三项条件） */}
          <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 space-y-3">
            <h4 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-primary-500" />
                <span>系统资格核验指标（准入三项）</span>
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  merchant.eligibility.isEligible
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                }`}
              >
                {merchant.eligibility.isEligible ? '三项指标全部达标' : '存在未达标指标'}
              </span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* 1. 支付宝认证 */}
              <div
                className={`p-3 rounded-xl border ${
                  merchant.eligibility.alipayCertified
                    ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
                    : 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>1. 支付宝认证</span>
                  {merchant.eligibility.alipayCertified ? (
                    <CheckCircle2 size={14} className="text-emerald-600" />
                  ) : (
                    <XCircle size={14} className="text-rose-500" />
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {merchant.eligibility.alipayCertified ? '已完成支付宝认证' : '未完成认证'}
                </div>
                {merchant.eligibility.alipayAccount && (
                  <div className="text-[10px] text-slate-400 font-mono mt-1 truncate">
                    {merchant.eligibility.alipayAccount}
                  </div>
                )}
              </div>

              {/* 2. 近30天动销 */}
              <div
                className={`p-3 rounded-xl border ${
                  merchant.eligibility.recent30DaysHasTransaction
                    ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
                    : 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>2. 近30天实际交易</span>
                  {merchant.eligibility.recent30DaysHasTransaction ? (
                    <CheckCircle2 size={14} className="text-emerald-600" />
                  ) : (
                    <XCircle size={14} className="text-rose-500" />
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {merchant.eligibility.recent30DaysHasTransaction
                    ? `共 ${merchant.eligibility.recent30DaysTxnCount || 0} 笔交易`
                    : '近30天无交易'}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-1">
                  总额：¥{(merchant.eligibility.recent30DaysTxnAmount || 0).toLocaleString()}
                </div>
              </div>

              {/* 3. 贷记卡占比 */}
              <div
                className={`p-3 rounded-xl border ${
                  merchant.eligibility.creditCardRatio < 35
                    ? 'bg-emerald-50/50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-800'
                    : 'bg-rose-50/50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>3. 贷记卡交易占比</span>
                  {merchant.eligibility.creditCardRatio < 35 ? (
                    <CheckCircle2 size={14} className="text-emerald-600" />
                  ) : (
                    <XCircle size={14} className="text-rose-500" />
                  )}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  占比 {merchant.eligibility.creditCardRatio.toFixed(1)}% (要求&lt;35%)
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-1">
                  贷记卡：¥
                  {(merchant.eligibility.recent30DaysCreditCardAmount || 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底部按钮栏 */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800 shrink-0">
          <div>
            {onOpenHistory && (
              <button
                type="button"
                onClick={() => onOpenHistory(merchant)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 font-semibold cursor-pointer transition-colors"
              >
                <History size={13} />
                <span>查看变更历史记录 ({merchant.changeLogs.length})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
            >
              关闭
            </button>
            {canApply && onOpenApply && (
              <button
                type="button"
                onClick={() => onOpenApply(merchant)}
                className="px-5 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold shadow-xs hover:shadow cursor-pointer transition-all flex items-center gap-1.5"
              >
                <Sprout size={14} />
                <span>去报名</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
