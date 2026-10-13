import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, X, Unlink, Coins } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';

/** 清除原因可选项（与「导入清除商户数据」保持一致） */
const REASON_TAGS = ['商户觉得贵', '商户无法参加银行活动', '商户不接受收取服务费', '其他'];

/** 补充说明最少字数 */
const MIN_TEXT = 5;
/** 补充说明最大字数 */
const MAX_TEXT = 200;

interface Props {
  open: boolean;
  merchant: Merchant | null;
  onClose: () => void;
  onSubmit?: (payload: {
    merchant: Merchant;
    reasons: string[];
    reasonText: string;
    unbindRequested: boolean;
    refundRequested: boolean;
  }) => void;
}

/** 商户是否仍绑定设备 */
function hasDevice(m: Merchant) {
  return !!(m.deviceInfo || (m.deviceTypes && m.deviceTypes.length > 0));
}

/** 服务费是否已退还 */
function serviceFeeReturned(m: Merchant) {
  return m.serviceFeeReturned !== false;
}

/** 清除商户弹窗：展示清除条件 + 申请清除原因 */
export default function ClearMerchantModal({ open, merchant, onClose, onSubmit }: Props) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  /** 已完成解绑（演示：点击解绑后置为 true） */
  const [unbound, setUnbound] = useState(false);
  const [unbindDone, setUnbindDone] = useState(false);
  /** 已申请退费（演示：点击申请退费后置为 true） */
  const [feeRefunded, setFeeRefunded] = useState(false);
  const [refundDone, setRefundDone] = useState(false);

  // 每次打开时重置表单
  useEffect(() => {
    if (open && merchant) {
      setReasons([]);
      setReasonText('');
      setSubmitting(false);
      setUnbound(!hasDevice(merchant));
      setUnbindDone(false);
      setFeeRefunded(serviceFeeReturned(merchant));
      setRefundDone(false);
    }
  }, [open, merchant?.id]);

  if (!open || !merchant) return null;

  const feeAmount = merchant.serviceFeeAmount ?? 99;
  const conditionsMet = unbound && feeRefunded;
  const textLen = reasonText.replace(/\s/g, '').length;
  const textValid = textLen >= MIN_TEXT;
  const canSubmit = conditionsMet && reasons.length >= 1 && textValid;

  const toggleReason = (tag: string) => {
    setReasons((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    // 演示：模拟提交耗时
    window.setTimeout(() => {
      setSubmitting(false);
      onSubmit?.({
        merchant,
        reasons,
        reasonText: reasonText.trim(),
        unbindRequested: unbindDone,
        refundRequested: refundDone,
      });
      onClose();
    }, 800);
  };

  return (
    <div
      className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[26rem] rounded-3xl bg-white p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题 */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-gray-900">清除商户</h3>
            <p className="mt-1 text-sm text-gray-500">
              商户：<span className="font-medium text-gray-700">{merchant.merchantName}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 清除商户条件 */}
        <div className="mt-4 rounded-2xl bg-gray-50 p-4 border border-gray-100">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-gray-800" />
            <h4 className="text-sm font-semibold text-gray-800">清除商户条件</h4>
          </div>
          <div className="space-y-3">
            <ConditionRow
              label="是否绑定设备"
              met={unbound}
              metText="未绑定"
              unmet={{
                value: merchant.qrCodeId || '—',
                actionText: '解绑',
                onAction: () => {
                  setUnbound(true);
                  setUnbindDone(true);
                },
              }}
            />
            <ConditionRow
              label="是否退回服务费"
              met={feeRefunded}
              metText="已退还"
              unmet={{
                value: `¥${feeAmount}`,
                actionText: '申请退费',
                onAction: () => {
                  setFeeRefunded(true);
                  setRefundDone(true);
                },
              }}
            />
          </div>
        </div>

        {/* 申请清除原因 */}
        <div className="mt-4">
          <label className="mb-2 flex items-center gap-1 text-sm font-semibold text-gray-800">
            <span className="text-red-500">*</span>
            申请清除原因
          </label>

          <div className="flex flex-wrap gap-2">
            {REASON_TAGS.map((tag) => {
              const active = reasons.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => toggleReason(tag)}
                  className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="mt-3 rounded-2xl border border-gray-200 bg-gray-50/60 p-3 focus-within:border-primary-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-500/15">
            <textarea
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value.slice(0, MAX_TEXT))}
              placeholder="请选择至少一个合适的标签，并补充说明不少于5个字"
              rows={3}
              className="w-full resize-none border-0 bg-transparent p-0 text-sm leading-relaxed text-gray-800 outline-none placeholder:text-gray-400"
            />
            <div className="mt-1 text-right text-xs text-gray-400">
              {reasonText.length}/{MAX_TEXT}
            </div>
          </div>

          {reasons.length > 0 && !textValid && (
            <p className="mt-1.5 text-xs text-amber-600">补充说明不少于 {MIN_TEXT} 个字</p>
          )}
          {!conditionsMet && (
            <p className="mt-2.5 text-xs leading-relaxed text-orange-500">
              请先完成「解绑设备」与「退服服务费」后，方可填写清除原因
            </p>
          )}
        </div>

        {/* 提交 */}
        <button
          onClick={handleSubmit}
          disabled={!canSubmit || submitting}
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none cursor-pointer"
        >
          {submitting && <Loader2 size={16} className="animate-spin" />}
          提交申请
        </button>
      </div>
    </div>
  );
}

/** 单条条件：满足时显示绿色状态；不满足时展示值 + 快捷处理按钮 */
function ConditionRow({
  label,
  met,
  metText,
  unmet,
}: {
  label: string;
  met: boolean;
  metText: string;
  unmet: { value: string; actionText: string; onAction: () => void };
}) {
  if (met) {
    return (
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500">{label}</span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
          <CheckCircle2 size={15} />
          {metText}
        </span>
      </div>
    );
  }
  const isUnbind = unmet.actionText === '解绑';
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="shrink-0 text-sm text-gray-500">{label}</span>
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-sm font-semibold text-gray-800">{unmet.value}</span>
        <button
          onClick={unmet.onAction}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            isUnbind
              ? 'border-rose-200 bg-white text-rose-500 hover:bg-rose-50'
              : 'border-primary-200 bg-white text-primary-600 hover:bg-primary-50'
          }`}
        >
          {isUnbind ? <Unlink size={12} /> : <Coins size={12} />}
          {unmet.actionText}
        </button>
      </div>
    </div>
  );
}