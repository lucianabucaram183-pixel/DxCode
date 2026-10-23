import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import { useClearRecordsStore, nextClearRecordId, nowText, type ClearRecord } from '../../utils/clearRecords';
import { getMerchantDevices, buildUnbindRecords } from '../../utils/merchantDevices';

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
 *  规则与「导入清除商户数据」一致：设备在提交时自动解绑 */
export default function ClearMerchantModal({ open, merchant, onClose, onSubmit }: Props) {
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { addBindRecords } = useInventoryStore();
  const appendClearRecords = useClearRecordsStore((s) => s.appendClearRecords);

  // 每次打开时重置表单
  useEffect(() => {
    if (open && merchant) {
      setReasonText('');
      setSubmitting(false);
    }
  }, [open, merchant?.id]);

  if (!open || !merchant) return null;

  const devices = getMerchantDevices(merchant);
  const bound = devices.length > 0;
  const textLen = reasonText.replace(/\s/g, '').length;
  const textValid = textLen >= MIN_TEXT;
  const canSubmit = textValid;

  const handleSubmit = () => {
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

      // 清除申请写入「清除商户记录」页（纯内存，刷新回归初始）
      const now = nowText();
      const record: ClearRecord = {
        id: nextClearRecordId(),
        merchantId: merchant.id,
        createTime: now,
        merchantName: merchant.merchantName || '—',
        operatingName: (merchant as Merchant & { operatingName?: string }).operatingName || '',
        aggregatedMerchantId: merchant.aggregatedMerchantId || '—',
        auditStatus: '待审核',
        merchantAuditStatus: merchant.auditStatus || '—',
        channel: merchant.channel || '—',
        merchantNature: merchant.merchantNature || '—',
        settlementType: merchant.settlementType || '—',
        thirdPartyMerchantId: merchant.thirdPartyMerchantId || '—',
        operator: '康蕊怡',
        operatorAccount: merchant.salesPersonAccount || '—',
        clearType: '其他',
        clearReason: reasonText.trim(),
        source: '管理后台',
        auditPerson: '',
        auditTime: '',
        clearTime: '—',
        deviceBinding: bound ? `已绑定（${devices.length} 台，申请清除时自动解绑）` : '未绑定',
        serviceFeeRefund: '已退还',
        serviceFeeRefundTime: '—',
        orgStructure: merchant.teamName || '—',
        salesmanName: merchant.salesPerson || '—',
      };
      appendClearRecords([record]);

      setSubmitting(false);
      onSubmit?.({
        merchant,
        reasonText: reasonText.trim(),
        unboundCount: unbindRecords.length,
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
