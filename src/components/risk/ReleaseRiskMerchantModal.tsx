import React, { useState } from 'react';
import { X, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { GuyueRiskMerchantItem } from '../../types/guyueRiskMerchant';

interface ReleaseRiskMerchantModalProps {
  isOpen: boolean;
  merchant: GuyueRiskMerchantItem | null;
  onClose: () => void;
  onConfirm: (reason: string, operator: string) => void;
}

const PRESET_REASONS = [
  '商户已补充足额非贷记卡交易，实际占比已稀释达标',
  '经人工专班排查核实，确认为正常真实经营收款，排除套现风险',
  '风控合规主管特批解除处置，恢复正常借贷记收款权限',
  '商户经营模式发生合理调整，经业务线负责人审批通过',
];

export default function ReleaseRiskMerchantModal({
  isOpen,
  merchant,
  onClose,
  onConfirm,
}: ReleaseRiskMerchantModalProps) {
  const [reason, setReason] = useState(PRESET_REASONS[0]);
  const [operator, setOperator] = useState('admin');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !merchant) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('请输入解除处置的原因说明');
      return;
    }
    onConfirm(reason.trim(), operator.trim() || 'admin');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-lg w-full p-6 text-xs select-none space-y-4 animate-in zoom-in-95 duration-150">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                解除商户风控处置
              </h3>
              <p className="text-[11px] text-slate-400">
                解除后商户风控状态将变更为「已解除」，恢复相关支付权限并全流程留痕
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 商户基本信息卡片 */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-700/60 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 dark:text-white text-xs">
              {merchant.merchantName}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              当前状态：{merchant.riskStatus}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
            <div>
              <span className="text-slate-400">经营名称：</span>
              {merchant.operatingName}
            </div>
            <div>
              <span className="text-slate-400">聚合商户号：</span>
              <span className="font-mono">{merchant.aggregateMerchantNo}</span>
            </div>
            <div>
              <span className="text-slate-400">贷记卡占比：</span>
              <span className="font-bold font-mono text-rose-600 dark:text-rose-400">
                {merchant.creditRatio}%
              </span>
            </div>
            <div>
              <span className="text-slate-400">原执行动作：</span>
              <span className="truncate">{merchant.actionTaken}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5">
              <AlertCircle size={14} />
              <span>{error}</span>
            </div>
          )}

          {/* 快捷原因标签 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1.5">
              常用审批原因快捷选择
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setReason(preset);
                    setError(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer text-left ${
                    reason === preset
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-medium'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  {preset.slice(0, 24)}...
                </button>
              ))}
            </div>
          </div>

          {/* 解除原因文本框 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              解除原因与审核说明 <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder="请输入解除风控处置的详细原因、复核结论或审批编号..."
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              审核操作人
            </label>
            <input
              type="text"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              取消
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 size={13} />
              <span>确认解除处置</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
