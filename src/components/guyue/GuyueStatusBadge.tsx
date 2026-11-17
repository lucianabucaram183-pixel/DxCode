import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Building2,
  User,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import {
  GuyueMerchantStatus,
  GuyueMerchantType,
  GuyueRegistrationStatus,
  GuyueTransactionStatus,
} from '../../types/guyueMerchant';

/** 报名状态徽标 */
export function GuyueRegistrationBadge({ status }: { status: GuyueRegistrationStatus }) {
  switch (status) {
    case '未报名':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
          <Clock size={11} />
          未报名
        </span>
      );
    case '报名中':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <Clock size={11} className="animate-spin text-amber-600" />
          报名中
        </span>
      );
    case '报名成功':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <CheckCircle2 size={11} />
          报名成功
        </span>
      );
    case '报名失败':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          <XCircle size={11} />
          报名失败
        </span>
      );
    default:
      return <span>{status}</span>;
  }
}

/** 商户状态徽标 */
export function GuyueMerchantStatusBadge({ status }: { status: GuyueMerchantStatus }) {
  if (status === '正常') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        正常
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60">
      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
      已迁移
    </span>
  );
}

/** 交易状态徽标 */
export function GuyueTransactionStatusBadge({ status }: { status: GuyueTransactionStatus }) {
  if (status === '开启') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        开启
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      关停
    </span>
  );
}

/** 商户性质徽标 */
export function GuyueMerchantTypeBadge({ type }: { type: GuyueMerchantType }) {
  switch (type) {
    case '企业':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
          <Building2 size={11} />
          企业
        </span>
      );
    case '个体户':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
          <ShieldCheck size={11} />
          个体户
        </span>
      );
    case '个人':
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
          <User size={11} />
          个人
        </span>
      );
  }
}
