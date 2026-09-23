import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Info, CheckCircle2, AlertCircle, ScanFace, Link2, Copy, Check, Loader2, RefreshCw } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { hasInProgressChange, hasPendingSettlementApplication, appendSettlementApplication, formatNow } from '../../utils/merchantStorage';
import M3Select from '../ui/M3Select';
import {
  diagnoseD0Eligibility,
  getSingleChangeTargets,
  D0_RULES,
  type SettlementType,
} from '../../data/d0SettlementRules';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onSubmitted?: (updated: Merchant, target: SettlementType, applyKind: 'normal' | 'force') => void;
  /** 是否有正在进行中的变更项目（由列表依据变更记录计算后传入） */
  hasPendingChange?: boolean;
  /** 结算人是否发生变更（变更账户类型 / 营业执照法人变更） */
  settlePersonChanged?: boolean;
}

/** 仅做效果展示：模拟向通道发送申请（不真实调用三方） */
function mockApplyToChannel(merchant: Merchant, target: SettlementType): Promise<{ success: boolean }> {
  return new Promise((resolve) => setTimeout(() => resolve({ success: true }), 600));
}

export default function SettlementCycleChangeModal({ merchant, onClose, onSubmitted, hasPendingChange, settlePersonChanged }: Props) {
  const channel = merchant.channel || '';
  const rule = D0_RULES[channel];
  const isGuotong = rule?.needFaceVerify;

  // 是否存在正在进行的变更项目：优先使用外部传入值，未传入时由变更记录自行判定
  const pending = useMemo(
    () => (hasPendingChange !== undefined ? hasPendingChange : hasInProgressChange(merchant.id)),
    [hasPendingChange, merchant.id],
  );
  // 是否已存在尚未处理完成的结算周期变更申请（重复申请校验）
  const alreadyApplied = useMemo(() => hasPendingSettlementApplication(merchant.id), [merchant.id]);
  // 结算人是否变更：优先使用外部传入值，未传入时取商户自带标记
  const settlePersonChangedFinal = useMemo(
    () => (settlePersonChanged !== undefined ? settlePersonChanged : !!merchant.settlePersonChanged),
    [settlePersonChanged, merchant.settlePersonChanged],
  );

  const result = useMemo(
    () => diagnoseD0Eligibility({ ...merchant, hasPendingChange: pending, settlePersonChanged: settlePersonChangedFinal }),
    [merchant, pending, settlePersonChangedFinal],
  );

  // 是否需要人脸识别（国通：曾开通后关闭且结算人未变时免识别）
  const needFace = isGuotong && result.faceVerifyRequired;
  // 上次人脸识别是否未通过（演示「识别不通过」场景）
  const [faceFailed, setFaceFailed] = useState(!!merchant.faceVerifyFailed);

  const currentType: SettlementType = (merchant.settlementType as SettlementType) || 'T1';
  const targetOptions = getSingleChangeTargets(merchant.channel, currentType);
  const [target, setTarget] = useState<string>(targetOptions[0] || 'D0');
  const [faceDone, setFaceDone] = useState(false);
  const [faceSerial, setFaceSerial] = useState<string | null>(null);
  const [faceUrl, setFaceUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pollTimer = useRef<number | null>(null);

  // 不满足平台规则（入网>90天 / 连续交易>30天）时的强制申请
  const forceableBlocks = useMemo(() => result.blocks.filter((b) => b.forceable), [result.blocks]);
  const canForceApply = !result.eligible && forceableBlocks.length > 0 && !alreadyApplied;
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [applyReason, setApplyReason] = useState('');
  const [reasonError, setReasonError] = useState(false);

  // 国通人脸：获取/刷新链接（mock）。生成可发给商户的完整链接。
  const handleGetFaceLink = () => {
    const serial = 'GT-FACE-' + Math.random().toString(36).slice(2, 10).toUpperCase();
    const url = `https://face.example.com/verify?serial=${serial}&merchant=${merchant.id}`;
    setFaceSerial(serial);
    setFaceUrl(url);
    setCopied(false);
    // 重新获取链接时重置上次的识别结果，重新开始等待/轮询
    setFaceDone(false);
    setFaceFailed(false);
  };

  // 刷新人脸识别链接：作废旧链接，重新生成并重置识别结果
  const handleRefreshFaceLink = () => {
    setChecking(false);
    handleGetFaceLink();
  };

  // 一键复制人脸识别链接
  const handleCopyFaceLink = async () => {
    if (!faceUrl) return;
    try {
      await navigator.clipboard.writeText(faceUrl);
    } catch {
      // 兼容剪贴板 API 不可用（如非 HTTPS 环境）：退化为临时输入框复制
      const ta = document.createElement('textarea');
      ta.value = faceUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  // 生成链接后自动轮询人脸识别结果（mock：约 6 秒后返回结果）
  // 若该商户预设为「识别不通过」，则轮询结果为不通过，需重新获取链接。
  useEffect(() => {
    if (!faceSerial || faceDone || faceFailed) return;
    setChecking(true);
    const startAt = Date.now();
    pollTimer.current = window.setInterval(() => {
      if (Date.now() - startAt >= 6000) {
        if (merchant.faceVerifyFailed) {
          setFaceFailed(true);
        } else {
          setFaceDone(true);
        }
        setChecking(false);
        if (pollTimer.current) {
          window.clearInterval(pollTimer.current);
          pollTimer.current = null;
        }
      }
    }, 1500);
    return () => {
      if (pollTimer.current) {
        window.clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };
  }, [faceSerial, faceDone, faceFailed, merchant.faceVerifyFailed]);

  // 需要人脸识别时，必须识别通过（faceDone）且未处于失败态才可提交
  const canSubmit = result.eligible && targetOptions.length > 0 && !alreadyApplied && (!needFace || (faceDone && !faceFailed));

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    // 仅做效果展示：模拟向通道发送申请
    await mockApplyToChannel(merchant, target as SettlementType);
    // 登记一条「审核中」的变更申请。此时结算周期尚未生效，
    // 需等待三方审核通过后回传数据才更新，因此不修改商户列表的结算周期。
    appendSettlementApplication({
      id: 'SA-' + Date.now(),
      merchantId: merchant.id,
      merchantName: merchant.merchantName,
      operatingName: (merchant as Merchant & { operatingName?: string }).operatingName,
      channel: merchant.channel,
      aggregatedMerchantId: merchant.id,
      merchantNature: (merchant as Merchant & { merchantNature?: string }).merchantNature,
      thirdPartyMerchantId: (merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
      submitter: (merchant as Merchant & { submitter?: string }).submitter || '系统管理员',
      source: '管理后台',
      fromType: currentType,
      toType: target,
      status: '审核中',
      applyTime: formatNow(),
    });
    setSubmitting(false);
    onSubmitted?.(merchant, target as SettlementType, 'normal');
    onClose();
  };

  // 不满足平台规则时的强制申请：填写原因后提交，交由更高权限角色审核
  const handleForceSubmit = () => {
    if (!applyReason.trim()) {
      setReasonError(true);
      return;
    }
    appendSettlementApplication({
      id: 'SA-' + Date.now(),
      merchantId: merchant.id,
      merchantName: merchant.merchantName,
      operatingName: (merchant as Merchant & { operatingName?: string }).operatingName,
      channel: merchant.channel,
      aggregatedMerchantId: merchant.id,
      merchantNature: (merchant as Merchant & { merchantNature?: string }).merchantNature,
      thirdPartyMerchantId: (merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
      submitter: (merchant as Merchant & { submitter?: string }).submitter || '系统管理员',
      source: '管理后台',
      fromType: currentType,
      toType: target,
      status: '审核中',
      applyTime: formatNow(),
      applyKind: 'force',
      platformBlocks: forceableBlocks.map((b) => b.reason),
      applyReason: applyReason.trim(),
    });
    setShowReasonModal(false);
    setApplyReason('');
    setReasonError(false);
    onSubmitted?.(merchant, target as SettlementType, 'force');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-[560px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden">
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-7 py-3.5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">商户结算周期变更</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="px-7 py-6 space-y-4">
          {/* 商户信息 */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-400">商户名称: </span><span className="text-gray-800 font-semibold">{merchant.merchantName}</span></div>
            <div><span className="text-gray-400">所属通道: </span><span className="text-gray-800 font-semibold">{channel}</span></div>
            <div><span className="text-gray-400">聚合商户号: </span><span className="text-gray-800 font-semibold">{merchant.aggregatedMerchantId || '—'}</span></div>
            <div><span className="text-gray-400">三方商户号: </span><span className="text-gray-800 font-semibold">{(merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId || '—'}</span></div>
          </div>

          {/* 核验结果 */}
          {!result.eligible ? (
            <>
              <div className="rounded-lg px-3 py-2 bg-amber-50 border border-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs flex-1 min-w-0">
                    <span className="font-semibold text-amber-700">不满足D0结算条件</span>
                    <ul className="mt-1 space-y-0.5 list-disc list-inside text-gray-600">
                      {result.blocks.map((b) => (
                        <li key={b.reason}>{b.reason}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
              {canForceApply && (
                <div className="flex items-center justify-between gap-3">
                  <div className="text-xs text-gray-500">
                    未达到 90/30 条件时不能直接开通，需要在平台内申请并通过审核。
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReasonModal(true)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-all active:scale-[0.97]"
                  >
                    申请
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-xl p-3 bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="w-5 h-5" /> 已通过开通条件核验，可申请变更D0结算
            </div>
          )}

          {/* 国通：人脸识别环节 */}
          {result.eligible && isGuotong && (
            <>
              {/* 曾开通 D0 后关闭、结算人未变更 → 免人脸识别，直接通过 */}
              {result.faceAutoPassed ? (
                <div className="rounded-xl p-4 bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <ScanFace className="w-5 h-5" /> 人脸识别已通过
                  </div>
                  <div className="text-xs text-gray-600 leading-relaxed">
                    该商户曾开通 D0 后关闭，且结算人未发生变更，无需再次人脸识别。
                  </div>
                </div>
              ) : (
                <div className="rounded-xl p-4 bg-blue-50/60 border border-blue-200 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
                    <ScanFace className="w-5 h-5" /> 国通通道需完成人脸识别
                  </div>
                  {!faceSerial ? (
                    <button
                      onClick={handleGetFaceLink}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-all"
                    >
                      <Link2 size={16} /> 获取人脸识别链接
                    </button>
                  ) : (
                    <div className="text-sm space-y-2.5">
                      <div className="flex items-center gap-3">
                        <input
                          readOnly
                          value={faceUrl || ''}
                          onFocus={(e) => e.currentTarget.select()}
                          className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-700 bg-white outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition"
                        />
                        <button
                          onClick={handleCopyFaceLink}
                          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                            copied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {copied ? <Check size={14} /> : <Copy size={14} />}
                          {copied ? '已复制' : '一键复制'}
                        </button>
                        <button
                          onClick={handleRefreshFaceLink}
                          title="重新生成人脸识别链接"
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 transition-all"
                        >
                          <RefreshCw size={14} /> 刷新链接
                        </button>
                      </div>
                      <div className="text-xs text-gray-500">
                        流水号：<span className="font-mono text-gray-700">{faceSerial}</span>，请将上方链接发送给商户完成人脸识别。
                      </div>
                      {faceFailed ? (
                        <div className="space-y-1">
                          <div className="text-rose-600 flex items-center gap-1.5 font-medium">
                            <AlertCircle className="w-4 h-4" /> 人脸识别不通过
                          </div>
                          <div className="text-xs text-gray-600">请点击「刷新链接」后重新让商户进行人脸识别。</div>
                        </div>
                      ) : faceDone ? (
                        <div className="text-emerald-700 flex items-start gap-1.5 font-medium">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>人脸识别已通过，请在 24 小时内开通 D0，否则需要重新进行人脸识别</span>
                        </div>
                      ) : (
                        <div className="text-blue-600 flex items-center gap-1.5">
                          <Loader2 size={14} className="animate-spin" /> {checking ? '等待商户完成人脸识别…' : '正在查询识别状态…'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* 变更选择（核验不通过时仍展示，但无可选项、无法选择） */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm shrink-0">
                <span className="text-gray-500">当前结算周期</span>
                <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-800 font-semibold">{currentType}</span>
              </div>
              <div className="flex items-center gap-2 text-sm flex-1 min-w-0 justify-end">
                <span className="text-gray-500 shrink-0">变更后的结算周期</span>
                <div className="w-40 shrink-0">
                  <M3Select
                    // 核验不通过时输入框留空，但下拉仍保留选项（置灰不可选）
                    value={result.eligible ? target : ''}
                    onChange={(v) => setTarget(v as string)}
                    options={targetOptions.map((t) => ({
                      value: t,
                      label: t,
                      disabled: !result.eligible,
                      disabledTip: !result.eligible ? '该商户不满足D0结算条件，暂不可选择' : undefined,
                    }))}
                    placeholder="请选择"
                    searchable={false}
                  />
                </div>
              </div>
            </div>
            {result.eligible && targetOptions.length === 0 && (
              <div className="text-xs text-amber-600 flex items-center gap-1">
                <Info size={14} /> 除当前结算周期外暂无可选项（默认 D0/D1，已去重）
              </div>
            )}
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-3 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm">取消</button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
            className="px-6 py-2.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? '发送中…' : '确定'}
          </button>
        </div>
      </div>

      {/* 申请变更D0：填写申请原因 */}
      {showReasonModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-[28px] shadow-2xl w-[520px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">申请变更D0</h3>
              <button
                onClick={() => { setShowReasonModal(false); setReasonError(false); }}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-3">
              <div className="text-sm text-gray-600">
                该商户不满足以下平台条件，填写申请原因后将提交至更高权限角色审核：
              </div>
              <ul className="list-disc list-inside text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 space-y-1">
                {forceableBlocks.map((b) => (
                  <li key={b.reason}>{b.reason}</li>
                ))}
              </ul>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  申请原因 <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={applyReason}
                  onChange={(e) => { setApplyReason(e.target.value); if (e.target.value.trim()) setReasonError(false); }}
                  rows={4}
                  placeholder="请填写申请变更D0的原因"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none transition-all resize-none ${
                    reasonError
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  }`}
                />
                {reasonError && <div className="mt-1 text-xs text-rose-500">请填写申请原因</div>}
              </div>
            </div>
            <div className="px-7 py-5 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => { setShowReasonModal(false); setReasonError(false); }}
                className="px-6 py-2.5 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
              >
                取消
              </button>
              <button
                onClick={handleForceSubmit}
                className="px-6 py-2.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97]"
              >
                提交申请
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
