import React from 'react';
import { EmptyQrCodeType, EmptyQrCodeTypeConfig } from '../../types/batchEmptyCode';

export function getEmptyCodeTypeBadgeClass(codeType: EmptyQrCodeType): string {
  switch (codeType) {
    case '普通收款码':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
    case '18费率收款码':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800';
    case '谷雨计划收款码':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
  }
}

interface EmptyCodeTypeSelectorProps {
  options: EmptyQrCodeTypeConfig[];
  value: EmptyQrCodeType | '';
  onChange: (value: EmptyQrCodeType) => void;
  ariaLabel?: string;
}

/**
 * MD3 风格码类型单选卡片组（复用于批量生成空码与批量导出二维码页面）
 */
export const EmptyCodeTypeSelector: React.FC<EmptyCodeTypeSelectorProps> = ({
  options,
  value,
  onChange,
  ariaLabel = '码类型选择',
}) => {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid grid-cols-1 md:grid-cols-3 gap-3.5"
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
            className={`group text-left p-4 rounded-2xl border transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/20 ${
              selected
                ? 'bg-primary-50/70 dark:bg-primary-950/40 border-primary-500 ring-2 ring-primary-500/15 shadow-xs'
                : 'bg-slate-50/70 dark:bg-zinc-800/50 border-slate-200 dark:border-zinc-700 hover:border-primary-400 hover:bg-white dark:hover:bg-zinc-800'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div
                  className={`text-sm font-bold ${
                    selected
                      ? 'text-primary-700 dark:text-primary-300'
                      : 'text-slate-800 dark:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {opt.description}
                </p>
              </div>
              <span
                className={`w-4 h-4 mt-0.5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                  selected
                    ? 'border-primary-600 dark:border-primary-400 bg-white dark:bg-zinc-900'
                    : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 group-hover:border-primary-400'
                }`}
              >
                {selected && (
                  <span className="w-2 h-2 rounded-full bg-primary-600 dark:bg-primary-400" />
                )}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
