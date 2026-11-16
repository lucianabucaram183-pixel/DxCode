import React from 'react';
import { PayChannelType } from '../../types/providerAuthQr';

interface PayChannelBadgeProps {
  payChannel: PayChannelType;
}

/**
 * 支付渠道 MD3 胶囊徽章（微信 / 支付宝）
 */
export const PayChannelBadge: React.FC<PayChannelBadgeProps> = ({ payChannel }) => {
  const isWechat = payChannel === '微信';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
        isWechat
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isWechat ? 'bg-emerald-500' : 'bg-sky-500'
        }`}
      />
      {payChannel}
    </span>
  );
};

interface ChannelBadgeProps {
  channel: string;
}

/**
 * 所属通道 MD3 胶囊标识
 */
export const ChannelBadge: React.FC<ChannelBadgeProps> = ({ channel }) => {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-200/70 dark:bg-primary-950/50 dark:text-primary-300 dark:border-primary-800/60">
      {channel}
    </span>
  );
};

export interface Md3RadioOption<T extends string> {
  value: T;
  label: string;
}

interface Md3RadioGroupProps<T extends string> {
  options: Md3RadioOption<T>[];
  value: T;
  onChange: (val: T) => void;
  ariaLabel: string;
  compact?: boolean;
}

/**
 * MD3 风格单选按钮组（不使用原生 radio input）
 */
export function Md3RadioGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
}: Md3RadioGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center ${compact ? 'gap-2' : 'gap-2.5 w-full'}`}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={`group inline-flex items-center gap-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/20 ${
              compact ? 'px-3 py-1.5 min-h-[34px]' : 'flex-1 justify-center px-4 py-2.5'
            } ${
              selected
                ? 'bg-primary-50 dark:bg-primary-950/50 border-primary-500 text-primary-700 dark:text-primary-300 shadow-2xs ring-2 ring-primary-500/15'
                : 'bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-primary-400 hover:bg-white dark:hover:bg-zinc-700/70'
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                selected
                  ? 'border-primary-600 dark:border-primary-400 bg-white dark:bg-zinc-900'
                  : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 group-hover:border-primary-400'
              }`}
            >
              {selected && (
                <span className="w-2 h-2 rounded-full bg-primary-600 dark:bg-primary-400" />
              )}
            </span>
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
