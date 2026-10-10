import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Eye, Trash2, Upload, Search, AlertTriangle } from 'lucide-react';
import M3Select from '../ui/M3Select';
import { appendStatusUpdateRecord, formatNow, hasPendingChange } from '../../utils/merchantStorage';
import type { Merchant } from '../../pages/Merchant/MerchantList';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const inputCls =
  'w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 bg-white transition-all';

const labelCls = 'text-sm font-medium text-gray-600';

export default function MerchantSettlerChangeModal({ merchant, onClose, onNotify }: Props) {
  const [merchantNature, setMerchantNature] = useState(merchant.merchantNature || '个体户');
  const [accountType, setAccountType] = useState(merchant.accountType || '对私法人');
  const [branchName, setBranchName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [phone, setPhone] = useState('');
  const [bankCardFront, setBankCardFront] = useState<File | null>(null);
  const [bankCardBack, setBankCardBack] = useState<File | null>(null);
  const [frontPreviewOpen, setFrontPreviewOpen] = useState(false);
  const [backPreviewOpen, setBackPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const frontPreview = useMemo(
    () => (bankCardFront ? URL.createObjectURL(bankCardFront) : null),
    [bankCardFront],
  );
  const backPreview = useMemo(
    () => (bankCardBack ? URL.createObjectURL(bankCardBack) : null),
    [bankCardBack],
  );

  useEffect(() => {
    return () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      if (backPreview) URL.revokeObjectURL(backPreview);
    };
  }, [frontPreview, backPreview]);

  const handleFileChange = (side: 'front' | 'back', file: File | null) => {
    if (side === 'front') {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      setBankCardFront(file);
      setFrontPreviewOpen(false);
    } else {
      if (backPreview) URL.revokeObjectURL(backPreview);
      setBankCardBack(file);
      setBackPreviewOpen(false);
    }
  };

  const handleSearchBranch = () => {
    onNotify?.('开户支行搜索功能仅作演示，已自动填充示例支行', 'info');
    setBranchName('浦发银行大庆分行营业部');
  };

  const handleSubmit = () => {
    if (hasPendingChange(merchant.id)) {
      onNotify?.('该商户有其他正在变更中的项目，请等待流程结束后再进行操作', 'error');
      return;
    }
    if (
      !merchantNature ||
      !accountType ||
      !bankCardFront ||
      !bankCardBack ||
      !branchName.trim() ||
      !accountName.trim() ||
      !accountNo.trim() ||
      !phone.trim()
    ) {
      onNotify?.('请填写完整的结算人信息并上传银行卡正反面照片', 'error');
      return;
    }

    setSubmitting(true);
    const recordId = `SR-${Date.now()}`;
    appendStatusUpdateRecord({
      id: recordId,
      merchantId: merchant.id,
      merchantName: merchant.merchantName,
      operatingName: (merchant as Merchant & { operatingName?: string }).operatingName || '—',
      merchantNature,
      thirdPartyMerchantId: merchant.thirdPartyMerchantId || '—',
      aggregatedMerchantId: merchant.aggregatedMerchantId || '—',
      channel: merchant.channel,
      source: '管理后台',
      operationType: '商户结算人变更',
      optType: '商户结算人变更',
      operator: '系统管理员',
      operationTime: formatNow(),
      recordTime: formatNow(),
      auditStatus: '审核中',
      merchantStatus: merchant.merchantStatus,
      changes: [
        { field: '结算账户名称', oldValue: '—', newValue: accountName.trim() },
        { field: '结算账号', oldValue: '—', newValue: accountNo.trim() },
        { field: '开户支行', oldValue: '—', newValue: branchName.trim() },
        { field: '账户类型', oldValue: merchant.accountType || '—', newValue: accountType },
      ],
    });
    setSubmitting(false);
    onNotify?.('商户结算人变更已提交，等待审核', 'success');
    onClose();
  };

  const ImageBox = ({
    label,
    file,
    preview,
    previewOpen,
    setPreviewOpen,
    onRemove,
    inputRef,
    onFileSelect,
  }: {
    label: string;
    file: File | null;
    preview: string | null;
    previewOpen: boolean;
    setPreviewOpen: (v: boolean) => void;
    onRemove: () => void;
    inputRef: React.RefObject<HTMLInputElement>;
    onFileSelect: (f: File | null) => void;
  }) => (
    <div className="flex flex-col gap-2">
      <span className={labelCls}>{label}</span>
      <div className="relative w-32 h-24 rounded-2xl border border-gray-200 bg-gray-50 overflow-hidden shadow-sm">
        {preview ? (
          <>
            <img src={preview} alt={label} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center gap-2 opacity-0 hover:opacity-100">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="w-8 h-8 rounded-full bg-white/90 text-gray-700 flex items-center justify-center shadow hover:bg-white"
              >
                <Eye size={16} />
              </button>
              <button
                type="button"
                onClick={onRemove}
                className="w-8 h-8 rounded-full bg-white/90 text-rose-600 flex items-center justify-center shadow hover:bg-white"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full h-full flex flex-col items-center justify-center text-gray-400 hover:text-primary-600 hover:bg-gray-100 transition"
          >
            <Upload size={20} />
            <span className="text-xs mt-1">点击上传</span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => onFileSelect(e.target.files?.[0] || null)}
        />
      </div>
      {previewOpen && preview && (
        <div
          className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div className="relative max-w-2xl max-h-[80vh]">
            <img src={preview} alt={label} className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl" />
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-gray-700 flex items-center justify-center shadow"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-[28px] shadow-2xl w-[720px] max-w-full border border-gray-100 dark:border-zinc-800 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-7 py-4 border-b border-gray-100 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center text-primary-600 shadow-sm">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">商户结算人变更</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                商户号：{merchant.aggregatedMerchantId || '—'} · 当前操作人：系统管理员
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 flex items-center justify-center text-gray-400 hover:text-gray-600 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* 表单内容 */}
        <div className="flex-1 overflow-y-auto px-7 py-6 space-y-5">
          {/* D0 风险提示 */}
          {merchant.settlementType === 'D0' && (
            <div className="flex items-start gap-3 px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-sm">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <p>法人/结算人变更后 D0 结算将自动关闭，按照入网时提交的结算周期进行结算。</p>
            </div>
          )}

          {/* 结算信息 */}
          <div>
            <h4 className="text-base font-semibold text-gray-900 dark:text-zinc-100 mb-4">结算信息</h4>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>商户性质</label>
                  <M3Select
                    value={merchantNature}
                    onChange={(v) => setMerchantNature(v as string)}
                    options={[
                      { value: '个体户', label: '个体户' },
                      { value: '企业', label: '企业' },
                    ]}
                    placeholder="请选择商户性质"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>结算类型</label>
                  <M3Select
                    value={accountType}
                    onChange={(v) => setAccountType(v as string)}
                    options={[
                      { value: '对私法人', label: '对私法人' },
                      { value: '对私非法人', label: '对私非法人' },
                      { value: '对公', label: '对公' },
                    ]}
                    placeholder="请选择结算类型"
                  />
                </div>
              </div>

              {/* 银行卡照片 */}
              <div className="flex flex-wrap gap-6 pt-1">
                <ImageBox
                  label="银行卡卡号面"
                  file={bankCardFront}
                  preview={frontPreview}
                  previewOpen={frontPreviewOpen}
                  setPreviewOpen={setFrontPreviewOpen}
                  onRemove={() => handleFileChange('front', null)}
                  inputRef={frontInputRef}
                  onFileSelect={(f) => handleFileChange('front', f)}
                />
                <ImageBox
                  label="银行卡反面"
                  file={bankCardBack}
                  preview={backPreview}
                  previewOpen={backPreviewOpen}
                  setPreviewOpen={setBackPreviewOpen}
                  onRemove={() => handleFileChange('back', null)}
                  inputRef={backInputRef}
                  onFileSelect={(f) => handleFileChange('back', f)}
                />
              </div>

              {/* 开户支行 */}
              <div className="space-y-1.5">
                <label className={labelCls}>开户支行名称</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="请输入开户支行名称"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleSearchBranch}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm flex items-center gap-1.5 transition"
                  >
                    <Search size={16} />
                    搜索
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>账户名称</label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="请输入账户名称"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>账号</label>
                  <input
                    type="text"
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    placeholder="请输入银行账号"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>银行预留手机号</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="请输入银行预留手机号"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-4 border-t border-gray-100 dark:border-zinc-800 flex justify-end gap-3 shrink-0 bg-gray-50/50 dark:bg-zinc-900/50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-700 transition"
          >
            关闭
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-sm flex items-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? '提交中...' : '确定'}
          </button>
        </div>
      </div>
    </div>
  );
}
