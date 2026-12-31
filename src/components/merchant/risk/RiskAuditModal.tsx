import React, { useState } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';

export interface RiskAuditModalProps {
  title: string;
  subtitle: string;
  defaultDecision?: 'pass' | 'reject';
  passDescription?: string;
  rejectDescription?: string;
  onConfirm: (decision: 'pass' | 'reject', remark: string) => boolean;
  onClose: () => void;
}

/**
 * 风控审核弹窗（批量平台审核 / 国通三方审核共用）
 * - 可通过、驳回
 * - 驳回时须填写驳回原因
 */
export default function RiskAuditModal({
  title,
  subtitle,
  defaultDecision = 'pass',
  passDescription,
  rejectDescription,
  onConfirm,
  onClose,
}: RiskAuditModalProps) {
  const [decision, setDecision] = useState<'pass' | 'reject'>(defaultDecision);
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (decision === 'reject' && !remark.trim()) {
      setError('请填写驳回原因');
      return;
    }
    const ok = onConfirm(decision, remark);
    if (!ok) {
      setError('操作失败，请稍后重试');
    }
  };

  const options = [
    {
      value: 'pass' as const,
      label: defaultDecision === 'reject' ? '通过' : '通过',
      desc: passDescription || (title.includes('三方') ? '三方审核通过并记录审核通过时间' : '提交至国通侧等待三方审核'),
      icon: CheckCircle2,
      activeCls: 'border-emerald-500 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/60 dark:bg-emerald-950/30 dark:text-emerald-300',
      iconCls: 'text-emerald-500',
    },
    {
      value: 'reject' as const,
      label: '驳回',
      desc: rejectDescription || '驳回后进入再次整改环节',
      icon: XCircle,
      activeCls: 'border-rose-500 bg-rose-50/80 text-rose-700 dark:border-rose-500/60 dark:bg-rose-950/30 dark:text-rose-300',
      iconCls: 'text-rose-500',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-zinc-400">{subtitle}</p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {options.map((option) => {
              const Icon = option.icon;
              const active = decision === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setDecision(option.value);
                    setError('');
                  }}
                  className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer ${
                    active
                      ? option.activeCls
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Icon size={18} className={`mt-0.5 shrink-0 ${active ? option.iconCls : 'text-slate-400'}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{option.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed opacity-80">{option.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {decision === 'reject' ? '驳回原因' : '审核意见'}
              {decision === 'reject' && <span className="ml-0.5 text-rose-500">*</span>}
            </label>
            <textarea
              value={remark}
              onChange={(e) => {
                setRemark(e.target.value);
                setError('');
              }}
              rows={4}
              placeholder={decision === 'reject' ? '请输入驳回原因（将反馈至展业端/商户端再次整改）' : '请输入审核意见（选填）'}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {error && <div className="mt-1.5 text-[11px] text-rose-500">{error}</div>}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className={`h-9 rounded-xl px-5 text-xs font-semibold text-white shadow-md transition-all active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer ${
              decision === 'reject'
                ? 'bg-rose-600 shadow-rose-600/25 hover:bg-rose-700'
                : 'bg-primary-600 shadow-primary-600/25 hover:bg-primary-700'
            }`}
          >
            确认{decision === 'reject' ? '驳回' : '通过'}
          </button>
        </div>
      </div>
    </div>
  );
}
