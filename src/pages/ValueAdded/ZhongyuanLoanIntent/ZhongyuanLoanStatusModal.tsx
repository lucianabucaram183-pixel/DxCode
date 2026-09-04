import React, { useState, useEffect } from 'react';
import { X, RefreshCw, CheckCircle2 } from 'lucide-react';
import { ZhongyuanLoanIntentItem, LoanStatus } from '../../../types/zhongyuanLoan';
import { LOAN_STATUS_OPTIONS } from '../../../viewmodels/useZhongyuanLoanIntentViewModel';

interface ZhongyuanLoanStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: ZhongyuanLoanIntentItem | null;
  batchCount?: number;
  onSubmit: (newStatus: LoanStatus, remark: string) => void;
}

export default function ZhongyuanLoanStatusModal({
  isOpen,
  onClose,
  item,
  batchCount,
  onSubmit,
}: ZhongyuanLoanStatusModalProps) {
  const isBatch = Boolean(batchCount && batchCount > 0);
  const [selectedStatus, setSelectedStatus] = useState<LoanStatus>('已申请');
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (item) {
        setSelectedStatus(item.status);
      } else {
        setSelectedStatus('对接中');
      }
      setRemark('');
    }
  }, [item, batchCount, isOpen]);

  if (!isOpen || (!item && !isBatch)) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(selectedStatus, remark.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400">
              <RefreshCw size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isBatch ? '批量更新办理状态' : '更新办理状态'}
              </h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                {isBatch ? `已选定 ${batchCount} 项商户` : `商户：${item?.merchantName}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 表单主体 */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* 当前状态简报 */}
          <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/60 dark:border-zinc-700/60 flex items-center justify-between">
            <span className="text-slate-500 dark:text-zinc-400 font-medium">
              {isBatch ? '操作范围' : '当前办理状态'}
            </span>
            <span className="font-bold text-slate-800 dark:text-zinc-100 px-2.5 py-0.5 rounded-lg bg-white dark:bg-zinc-700 border border-slate-200/80 dark:border-zinc-600">
              {isBatch ? `已勾选 ${batchCount} 项商户进行批量变更` : item?.status}
            </span>
          </div>

          {/* 目标状态选择 (MD3 胶囊卡片单选) */}
          <div>
            <label className="block text-slate-700 dark:text-zinc-300 font-bold mb-2">
              <span className="text-rose-500 mr-0.5">*</span>选择新状态
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LOAN_STATUS_OPTIONS.map((opt) => {
                const isSelected = selectedStatus === opt.value;
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => setSelectedStatus(opt.value)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 ring-2 ring-primary-500/20 shadow-xs'
                        : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-300'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <CheckCircle2 size={13} className="text-primary-500 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 办理备注 */}
          <div>
            <label className="block text-slate-700 dark:text-zinc-300 font-bold mb-1.5">
              流转说明 / 备注
            </label>
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="请输入办理状态变更的具体原因或推进说明..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
            />
          </div>

          {/* 底部按钮 */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-sm transition-colors cursor-pointer"
            >
              确认更新
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
