import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import { nextClearRecordId, nowText } from '../../utils/clearRecords';
import { getMerchantDevices, buildUnbindRecords } from '../../utils/merchantDevices';
import { appendInfoChangeReviewRecord, type InfoChangeReviewRecordItem } from '../../utils/merchantStorage';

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
    reasonText: string;
    /** 本次自动解绑的设备台数 */
    unboundCount: number;
  }) => void;
}

/** 清除商户弹窗：展示商户在绑设备 + 申请清除原因
 *  交互与「导入清除商户数据」一致：设备在提交时自动解绑；
 *  申请提交后写入「商户资料变更审核表」（待审核），审核通过后才同步进「清除商户表」 */
export default function ClearMerchantModal({ open, merchant, onClose, onSubmit }: Props) {
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  /** 提交前二次确认弹窗 */
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** 二次确认弹窗 10 秒倒计时：倒计时结束前禁止提交 */
  const [countdown, setCountdown] = useState(0);

  const { addBindRecords } = useInventoryStore();

  // 每次打开时重置表单
  useEffect(() => {
    if (open && merchant) {
      setReasonText('');
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }, [open, merchant?.id]);

  useEffect(() => {
    if (!confirmOpen) return;
    setCountdown(10);
    const timer = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [confirmOpen]);

  if (!open || !merchant) return null;

  const devices = getMerchantDevices(merchant);
  const bound = devices.length > 0;
  const textLen = reasonText.replace(/\s/g, '').length;
  const textValid = textLen >= MIN_TEXT;
  const canSubmit = textValid;

  /** 点击「提交申请」：打开二次确认弹窗（与批量清除的第三步确认一致） */
  const openSubmitConfirm = () => {
    if (!canSubmit || submitting) return;
    setConfirmOpen(true);
  };

  /** 确认提交：自动解绑设备（提交即解绑，与批量一致） + 写入「商户资料变更审核表」 */
  const handleConfirmSubmit = () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    // 演示：模拟提交耗时
    window.setTimeout(() => {
      // 自动解绑：一个商户有多台设备就逐台解绑，每台写一条解绑记录（纯内存，刷新回归初始）
      const unbindRecords = buildUnbindRecords({
        merchantName: merchant.merchantName || '—',
        merchantNo: merchant.aggregatedMerchantId || merchant.id || '—',
        devices,
        operator: '康蕊怡',
        remark: '商户清除申请，设备解绑',
      });
      if (unbindRecords.length) addBindRecords(unbindRecords);

      // 清除申请写入「商户资料变更审核表」页（localStorage，刷新随演示复位清空）
      const now = nowText();
      const record: InfoChangeReviewRecordItem = {
        id: nextClearRecordId(),
        merchantId: merchant.id,
        merchantName: merchant.merchantName || '—',
        operatingName: (merchant as Merchant & { operatingName?: string }).operatingName || '',
        aggregatedMerchantId: merchant.aggregatedMerchantId || '—',
        merchantNature: merchant.merchantNature || '—',
        channel: merchant.channel || '—',
        thirdPartyMerchantId: merchant.thirdPartyMerchantId || '—',
        submitTime: now,
        submitter: '康蕊怡',
        changeType: '清除商户',
        activityBefore: '—',
        activityAfter: '—',
        source: '管理后台',
        auditStatus: '待审核',
        auditTime: '',
        finalStatus: '—',
        thirdPartyUpdateTime: '—',
        changes: [{ field: '商户状态', before: '正常', after: '已清除' }],
        applyReason: reasonText.trim(),
        clearType: '其他',
        clearReason: reasonText.trim(),
        deviceBinding: bound ? `已绑定（${devices.length} 台，申请清除时自动解绑）` : '未绑定',
        serviceFeeRefund: '已退还',
        serviceFeeRefundTime: '—',
        orgStructure: merchant.teamName || '—',
        salesmanName: merchant.salesPerson || '—',
        operatorAccount: merchant.salesPersonAccount || '—',
        merchantAuditStatus: merchant.auditStatus || '—',
        settlementType: merchant.settlementType || '—',
        createTime: now,
      };
      appendInfoChangeReviewRecord(record);

      setSubmitting(false);
      setConfirmOpen(false);
      onSubmit?.({
        merchant,
        reasonText: reasonText.trim(),
        unboundCount: unbindRecords.length,
      });
      onClose();
    }, 800);
  };

  return (
    <>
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
                商户名称：<span className="font-medium text-gray-700">{merchant.merchantName}</span>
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

          {/* 商户在绑设备：与商户名称同样式的文本展示 */}
          <p className="mt-1 text-sm text-gray-500">
            商户在绑设备：
            <span className="font-medium text-gray-700">{bound ? `${devices.length} 台` : '无'}</span>
          </p>

          {/* 申请清除原因（必填，校验规则不变） */}
          <div className="mt-4">
            <label className="mb-2 flex items-center gap-1 text-sm font-semibold text-gray-800">
              <span className="text-red-500">*</span>
              申请清除原因
            </label>

            <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-3 focus-within:border-primary-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-500/15">
              <textarea
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value.slice(0, MAX_TEXT))}
                placeholder="请填写不少于5个字的清除原因"
                rows={3}
                className="w-full resize-none border-0 bg-transparent p-0 text-sm leading-relaxed text-gray-800 outline-none placeholder:text-gray-400"
              />
              <div className="mt-1 text-right text-xs text-gray-400">
                {reasonText.length}/{MAX_TEXT}
              </div>
            </div>

            {reasonText.length > 0 && !textValid && (
              <p className="mt-1.5 text-xs text-amber-600">清除原因不少于 {MIN_TEXT} 个字</p>
            )}
          </div>

          {/* 提交：打开二次确认弹窗 */}
          <button
            onClick={openSubmitConfirm}
            disabled={!canSubmit || submitting || confirmOpen}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none cursor-pointer"
          >
            {submitting && <Loader2 size={16} className="animate-spin" />}
            提交申请
          </button>
        </div>
      </div>

      {/* 提交清除申请二次确认弹窗（交互与批量清除一致：10 秒倒计时结束前禁止确认） */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[10010] flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => !submitting && setConfirmOpen(false)}
        >
          <div
            className="w-[440px] max-w-[92vw] rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <h4 className="text-base font-semibold text-slate-900">提交清除申请</h4>
                <p className="text-xs text-slate-500">请确认以下清除申请信息</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-rose-50/80 px-4 py-3 text-sm text-rose-600">
              <p>
                共 <span className="font-bold text-rose-600">1</span> 个商户的清除申请，提交后：
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-rose-500">
                <li>将在「商户资料变更审核表」生成「清除商户」申请，等待审核</li>
                <li>名下已绑定的收款设备、硬件、软件将自动解绑，该商户无法交易</li>
                <li>申请提交后不可撤回</li>
              </ul>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={submitting || countdown > 0}
                title={countdown > 0 ? `请阅读确认信息，${countdown} 秒后可提交` : undefined}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition-all hover:bg-rose-600 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="animate-spin" size={15} />}
                {submitting ? '提交中…' : countdown > 0 ? `确认申请（${countdown}s）` : '确认申请'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
