import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Info, CheckCircle2, XCircle, ScanFace, Link2, Copy, Check, Loader2, RefreshCw } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import {
  hasInProgressChange,
  hasPendingSettlementApplication,
  hasPendingSignChange,
  appendSettlementApplication,
  appendStatusUpdateRecord,
  formatNow,
  supersedeYinShengSettlementApplication,
} from '../../utils/merchantStorage';
import M3Select from '../ui/M3Select';
import {
  diagnoseD0Eligibility,
  getSingleChangeTargets,
  getD0RuleChecklist,
  getChannelFeeProfile,
  FEE_FIELDS,
  D0_RULES,
  isSignRequiredChannel,
  isYinShengSignRequiredMerchant,
  isBackendD0ChangeAllowed,
  needOfflineCloseD1,
  getOfflineCloseD1Tip,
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
  /** 轻提示（如重复申请等校验失败时的提示） */
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
  /** 费率变更提交成功后回调，用于持久化商户费率 */
  onFeeSubmitted?: (fee: Record<string, string>) => void;
}

/** 仅做效果展示：模拟向通道发送申请（不真实调用三方） */
function mockApplyToChannel(merchant: Merchant, target: SettlementType): Promise<{ success: boolean }> {
  return new Promise((resolve) => setTimeout(() => resolve({ success: true }), 600));
}

/** 模拟 24 小时倒计时组件：点击三次后立即走完，用于演示超时失效。
 *  onExpire：倒计时归零时通知父组件，使底部按钮切回「获取人脸识别链接」。
 */
function FaceCountdown({ onExpire }: { onExpire?: () => void }) {
  const FULL = 24 * 60 * 60; // 24 小时（秒）
  const [remain, setRemain] = useState(FULL);
  const [expired, setExpired] = useState(false);
  const [speedClicks, setSpeedClicks] = useState(0);
  const intervalRef = useRef<number | null>(null);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  useEffect(() => {
    intervalRef.current = window.setInterval(() => {
      setRemain((prev) => {
        if (prev <= 1) {
          setExpired(true);
          if (intervalRef.current) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [onExpire]);

  const handleSpeed = () => {
    setRemain(0);
    setExpired(true);
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    onExpire?.();
  };

  if (expired) {
    return (
      <div className="space-y-1.5">
        <div className="text-xs text-gray-600 leading-relaxed">
          已超过 24 小时未完成 D0 开通，本次人脸识别结果已失效，需重新进行人脸识别。
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3">
        <div className="text-xl font-mono font-semibold text-blue-700">{formatTime(remain)}</div>
        <button
          onClick={handleSpeed}
          className="text-xs px-2.5 py-1 rounded-lg border border-dashed border-blue-300 text-blue-600 bg-blue-50 hover:bg-blue-100 transition opacity-60 hover:opacity-100"
          title="模拟 24 小时内未开通：点击将倒计时归零"
        >
          模拟未开通
        </button>
      </div>
    </div>
  );
}

export default function SettlementCycleChangeModal({ merchant, onClose, onSubmitted, hasPendingChange, settlePersonChanged, onNotify, onFeeSubmitted }: Props) {
  // 通道字段兼容：部分数据源使用 belongingChannel，商户列表使用 channel
  const channel =
    (merchant as Merchant & { belongingChannel?: string }).belongingChannel || merchant.channel || '';
  const rule = D0_RULES[channel];
  const isGuotong = rule?.needFaceVerify;
  /** 银盛通道：变更结算周期需商户签约（不走三方审核） */
  const isSignChannel = isSignRequiredChannel(channel);

  /**
   * 该商户所属通道的固定费率明细（来源：《各通道结算周期开通对照表》）。
   * 说明：实际业务中费率取「商户进件时选择的费率」，此处按通道填充模拟数据。
   */
  const feeProfile = useMemo(() => getChannelFeeProfile(channel), [channel]);

  // 商户费率类型：固定费率 / 灵活费率
  const rateType = (merchant as Merchant & { rateType?: 'fixed' | 'flexible' }).rateType || 'fixed';
  const isFlexible = rateType === 'flexible';

  // 是否存在正在进行的变更项目：优先使用外部传入值，未传入时由变更记录自行判定
  // 银盛通道同样按真实状态判定：签约未完成（待签约 / 签约失败）时仍属于「变更中」，
  // 需先完成签约或在「查询变更状态」中撤销该申请后，才能发起新的变更。
  const pending = useMemo(
    () =>
      hasPendingChange !== undefined
        ? hasPendingChange
        : hasInProgressChange(merchant.id) || hasPendingSignChange(merchant.id),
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
  // 若该商户已提交结算周期变更申请且三方尚未审核（审核中），则本次视为免人脸，
  // 即再次进入弹窗时人脸模块直接展示「免人脸」，确定按钮可点击触发重复校验。
  const needFace = isGuotong && result.faceVerifyRequired && !alreadyApplied;
  // 上次人脸识别是否未通过（演示「识别不通过」场景）
  const [faceFailed, setFaceFailed] = useState(!!merchant.faceVerifyFailed);
  // 人脸识别结果是否已超时失效（24 小时内未开通 D0）
  const [faceExpired, setFaceExpired] = useState(false);

  const currentType: SettlementType = (merchant.settlementType as SettlementType) || 'T1';
  /** 该商户是否已关闭 D1 结算周期（关闭后不可再次开通 D1，D1 选项直接隐藏） */
  const d1Closed = !!(merchant as Merchant & { d1Closed?: boolean }).d1Closed;
  const targetOptions = getSingleChangeTargets(merchant.channel, currentType).filter(
    (t) => !(t === 'D1' && d1Closed),
  );
  /** 无可变更的结算周期（如拉卡拉通道当前已是 D1）：仅剩 D1 可选、D0 不可由后台发起 */
  const noChangeableTarget = targetOptions.length === 0;
  const [target, setTarget] = useState<string>(targetOptions[0] || '');
  const [faceDone, setFaceDone] = useState(false);
  const [faceSerial, setFaceSerial] = useState<string | null>(null);
  const [faceUrl, setFaceUrl] = useState<string | null>(null);

  /**
   * 该商户是否为「需签约」商户（银盛首次变更 D0 / 灵活费率）。
   * 仅这类商户在单户变更时展示签约提醒；其余银盛商户不展示。
   */
  const needSignMerchant = isYinShengSignRequiredMerchant(merchant, target);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pollTimer = useRef<number | null>(null);

  /**
   * 商户当前生效费率：优先取商户已保存的费率（变更后持久化），
   * 若商户尚未保存过，则回退为该通道的默认固定费率。
   */
  const merchantFee = useMemo<Record<string, string>>(() => {
    const saved = (merchant as Merchant & { channelFee?: Record<string, string> }).channelFee;
    return saved ? { ...feeProfile.fields, ...saved } : { ...feeProfile.fields };
  }, [merchant, feeProfile]);

  /** 费用变更表单：默认填商户当前生效费率（取自进件/上次变更后的费率） */
  const [feeForm, setFeeForm] = useState<Record<string, string>>({ ...merchantFee });

  // 切换商户 / 通道时，同步刷新为该商户当前生效费率
  useEffect(() => {
    setFeeForm({ ...merchantFee });
  }, [merchantFee]);

  /**
   * 费率变更是否可编辑：
   * - 固定费率：所有费率字段按通道固定费率展示，不可修改。
   * - 灵活费率：微信/支付宝/借记卡/信用卡费率可修改；借记卡封顶不可修改。
   */
  const feeEditable = isFlexible;

  /** 当前标签页：结算周期变更 / 费率变更 */
  const [activeTab, setActiveTab] = useState<'cycle' | 'fee'>('cycle');
  const updateFee = (key: string, value: string) =>
    setFeeForm((prev) => ({ ...prev, [key]: value }));

  /** 目标结算周期是否为 D0（仅 D0 需逐条规则校验） */
  const isTargetD0 = target === 'D0';

  /**
   * 暂不支持结算周期变更的通道（选择非 D0 周期时）：
   * 乐刷 / 富友 / 中投 / 易生特殊费率 —— 提示并禁用「确定」。
   */
  const UNSUPPORTED_CYCLE_CHANGE_CHANNELS = ['乐刷', '富友', '中投', '易生特殊费率'];
  const cycleChangeBlocked =
    !isTargetD0 && UNSUPPORTED_CYCLE_CHANGE_CHANNELS.includes(channel);

  /**
   * 银盛通道变更为 T1：需线下申请关闭 D1 结算周期后方可办理，
   * 系统后台不支持直接发起该变更（提示并禁用「确定」）。
   * 命中情形：当前结算周期为 D1，或该商户已开通过 D1 结算周期。
   */
  const d1EverOpened = !!(merchant as Merchant & { d1EverOpened?: boolean }).d1EverOpened;
  const offlineCloseD1Blocked = needOfflineCloseD1(channel, currentType, target, d1EverOpened);
  /** 提示文案：当前为 D1 走通道级提示，已开通过 D1 走商户级提示 */
  const offlineCloseD1Tip = getOfflineCloseD1Tip(currentType);

  /** 逐条规则校验清单（仅目标为 D0 时展示） */
  const checklist = useMemo(
    () =>
      getD0RuleChecklist({
        ...merchant,
        hasPendingChange: pending,
        settlePersonChanged: settlePersonChangedFinal,
      }).map((it) =>
        // 银盛通道：签约未完成时仍属于「变更中」，提示语引导完成签约或撤销申请
        isSignChannel && !it.pass && it.source === 'pending'
          ? {
              ...it,
              reason:
                '该商户有一笔变更申请待完成签约（或待平台审核），请先完成签约或在「查询变更状态」中撤销该申请后再操作',
            }
          : it,
      ),
    [merchant, pending, settlePersonChangedFinal, isSignChannel],
  );

  /** 平台规则（90/30）中不通过的项 —— 可强制申请 */
  const forceableFails = useMemo(
    () => checklist.filter((it) => it.forceable && !it.pass),
    [checklist],
  );
  /** 除人脸识别外，其它规则是否全部通过 */
  const nonFaceAllPass = useMemo(
    () => checklist.filter((it) => it.source !== 'face').every((it) => it.pass),
    [checklist],
  );
  /** 是否存在不可强制申请的不通过项（通道规则 / 其它变更中） */
  const hasHardFail = useMemo(
    () => checklist.some((it) => !it.pass && it.source === 'channel'),
    [checklist],
  );
  /** 人脸识别规则项 */
  const faceItem = useMemo(() => checklist.find((it) => it.source === 'face'), [checklist]);
  /** 是否需人脸且尚未完成（含超时失效后视为未完成） */
  const facePending = needFace && !!faceItem && (!faceDone || faceExpired);

  const canForceApply = isTargetD0 && forceableFails.length > 0 && !hasHardFail && !alreadyApplied;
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
    setFaceExpired(false);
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

  /**
   * 底部按钮形态：
   * - 目标非 D0：确定（D1/T1 变更不受 D0 规则限制）
   * - 目标 D0：
   *   - 有 90/30 不通过 → 申请（需先走平台审核）
   *   - 通道规则/其它变更中不通过 → 确定（置灰不可点）
   *   - 其余全部通过且国通人脸未完成 → 获取人脸识别链接
   *   - 全部通过 → 确定
   */
  const hasBlockingFail = forceableFails.length > 0 || hasHardFail || !nonFaceAllPass;
  const buttonMode: 'confirm' | 'apply' | 'face' = !isTargetD0
    ? 'confirm'
    : forceableFails.length > 0
    ? 'apply'
    : !hasBlockingFail && facePending
    ? 'face'
    : 'confirm';

  const canSubmit =
    noChangeableTarget
      ? false
      : offlineCloseD1Blocked
      ? false
      : isTargetD0
      ? forceableFails.length === 0 && !hasHardFail
      : !cycleChangeBlocked;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    // 通道级限制：拉卡拉不支持在系统后台变更为 D0
    if (target === 'D0' && !isBackendD0ChangeAllowed(channel)) {
      onNotify?.(`${channel}通道不支持在系统后台变更为D0结算`, 'error');
      return;
    }
    // 通道级限制：银盛变更为 T1 需线下申请关闭 D1 结算周期
    if (offlineCloseD1Blocked) {
      onNotify?.(offlineCloseD1Tip, 'error');
      return;
    }
    // 其它变更中校验：点击确定时提示，不再前置置灰
    if (!nonFaceAllPass) {
      const pendingItem = checklist.find((it) => !it.pass && it.source === 'pending');
      onNotify?.(pendingItem?.reason || '该商户存在其它正在进行的变更项目，请等待完成后再操作', 'error');
      return;
    }
    // 银盛通道：重新发起变更时，先作废上一条未结束的签约申请（避免商户无法发起新变更）
    if (isSignChannel) {
      supersedeYinShengSettlementApplication(merchant.id);
    }
    // 重复申请校验：选择完结算周期点击确定时再校验一次
    // （打开弹窗到点击确定期间，可能已在其它入口/标签页提交过申请）
    if (hasPendingSettlementApplication(merchant.id)) {
      onNotify?.('该商户已申请过变更结算周期，请勿重复操作', 'error');
      return;
    }
    // 人脸识别未完成校验（需要人脸但尚未识别或已失效）
    if (needFace && (!faceDone || faceExpired)) {
      onNotify?.('请先完成人脸识别，再进行结算周期变更', 'error');
      return;
    }
    setSubmitting(true);
    // 仅做效果展示：模拟向通道发送申请
    await mockApplyToChannel(merchant, target as SettlementType);
    const appId = 'SA-' + Date.now();
    // 登记一条「审核中」的变更申请。此时结算周期尚未生效，
    // 需等待三方审核通过后回传数据才更新，因此不修改商户列表的结算周期。
    appendSettlementApplication({
      id: appId,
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
      // 银盛通道：需商户签约后直接生效（不走三方审核）
      ...(isSignChannel ? { signRequired: true, signStatus: '待签约' } : {}),
    });

    // 易生通道 D1→D0：业务上需先关闭 D1（期间暂用 T1 结算），再开启 D0，
    // 因此写入两条「商户资料变更记录」：① 结算周期 D1→T1（立即生效） ② 结算周期 T1→D0（待三方审核中）。
    const isYiShengD1ToD0 =
      channel.includes('易生') && currentType === 'D1' && target === 'D0';
    const recordNow = Date.now();
    const baseRecord = {
      merchantId: merchant.id,
      merchantName: merchant.merchantName,
      operatingName: (merchant as Merchant & { operatingName?: string }).operatingName,
      merchantNature: (merchant as Merchant & { merchantNature?: string }).merchantNature,
      thirdPartyMerchantId: (merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
      aggregatedMerchantId: merchant.id,
      channel: merchant.channel,
      source: '管理后台',
      operationType: '变更结算周期' as const,
      optType: '变更结算周期',
      operator: (merchant as Merchant & { submitter?: string }).submitter || '系统管理员',
      operationTime: formatNow(),
      recordTime: formatNow(),
    };
    if (isYiShengD1ToD0) {
      // 易生通道 D1→D0：合并为一条记录，变更明细仅一项：结算周期 D1 → D0
      appendStatusUpdateRecord({
        ...baseRecord,
        id: 'SR-' + recordNow,
        appId,
        auditStatus: '待三方审核中',
        changes: [{ field: '结算周期', oldValue: 'D1', newValue: 'D0' }],
      });
    } else {
      // 满足全部开通条件时，提交即视为在本平台操作完成（已提交至三方），
      // 立即写入「商户资料变更记录表」，状态为「待三方审核中」；
      // 后续三方终审结果再更新为「已变更 / 未变更」。
      appendStatusUpdateRecord({
        ...baseRecord,
        id: 'SR-' + recordNow,
        appId,
        auditStatus: '待三方审核中',
        // 银盛通道：签约成功后该记录变更为「已变更」
        ...(isSignChannel ? { signStatus: '待签约' } : {}),
        changes: [{ field: '结算周期', oldValue: currentType, newValue: target }],
      });
    }
    setSubmitting(false);
    // 广播变更申请事件，通知（KeepAlive 缓存的）变更审核页同步最新数据
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    if (isSignChannel) {
      onNotify?.('变更申请已提交，需商户签约后生效；签约链接请在商户列表「查询变更状态」获取', 'success');
    }
    onSubmitted?.(merchant, target as SettlementType, 'normal');
    onClose();
  };

  // 不满足平台规则时的强制申请：填写原因后提交，交由更高权限角色审核
  const handleForceSubmit = () => {
    // 申请原因至少 5 个字
    if (applyReason.trim().length < 5) {
      setReasonError(true);
      return;
    }
    // 通道级限制：拉卡拉不支持在系统后台变更为 D0（含强制申请）
    if (!isBackendD0ChangeAllowed(channel)) {
      onNotify?.(`${channel}通道不支持在系统后台变更为D0结算`, 'error');
      return;
    }
    // 银盛通道：重新发起强制申请时，先作废上一条未结束的签约申请
    if (isSignChannel) {
      supersedeYinShengSettlementApplication(merchant.id);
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
      platformBlocks: forceableFails.map((it) => it.reason as string),
      applyReason: applyReason.trim(),
      // 银盛通道：平台审核通过后需商户签约，签约成功即变更生效
      ...(isSignChannel ? { signRequired: true, signStatus: '待签约' } : {}),
    });
    // 说明：不在提交时写入「商户资料变更记录表」，改由「平台审核通过」后写入。
    setShowReasonModal(false);
    setApplyReason('');
    setReasonError(false);
    // 广播变更申请事件，通知（KeepAlive 缓存的）变更审核页同步最新数据
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    if (isSignChannel) {
      onNotify?.('变更申请已提交，等待平台审核；审核通过后可在「查询变更状态」获取签约链接', 'success');
    }
    onSubmitted?.(merchant, target as SettlementType, 'force');
    onClose();
  };

  /**
   * 费率变更提交：对比各费率项的「变更前（默认费率）」与「变更后（当前表单）」，
   * 写入商户资料变更记录表，状态为「已变更」，操作类型为「结算周期变更」。
   */
  const handleFeeSubmit = () => {
    // 仅收集确有变化的费率项（与本商户当前生效费率对比）
    const feeChanges = FEE_FIELDS.filter((f) => {
      const before = (merchantFee[f.key] ?? '').trim();
      const after = (feeForm[f.key] ?? '').trim();
      return before !== after;
    }).map((f) => ({
      field: f.label,
      oldValue: (merchantFee[f.key] ?? '') || '—',
      newValue: (feeForm[f.key] ?? '') || '—',
    }));
    if (feeChanges.length === 0) {
      onNotify?.('费率未发生变化，无需提交', 'info');
      onClose();
      return;
    }
    appendStatusUpdateRecord({
      id: 'SR-' + Date.now(),
      merchantId: merchant.id,
      merchantName: merchant.merchantName,
      operatingName: (merchant as Merchant & { operatingName?: string }).operatingName,
      merchantNature: (merchant as Merchant & { merchantNature?: string }).merchantNature,
      thirdPartyMerchantId: (merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
      aggregatedMerchantId: merchant.id,
      channel: merchant.channel,
      contactPerson: (merchant as Merchant & { contactPerson?: string }).contactPerson,
      contactPhone: (merchant as Merchant & { contactPhone?: string }).contactPhone,
      source: '管理后台',
      operationType: '变更结算周期',
      optType: '变更结算周期',
      operator: (merchant as Merchant & { submitter?: string }).submitter || '系统管理员',
      operationTime: formatNow(),
      auditStatus: '已变更',
      recordTime: formatNow(),
      changes: feeChanges,
    });
    // 持久化商户变更后的费率，供下次打开弹窗回显
    onFeeSubmitted?.({ ...feeForm });
    onNotify?.('费率变更已记录', 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-[640px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* 标题栏（标签页作为标题） */}
        <div className="flex items-center justify-between px-7 border-b border-gray-100">
          <div className="flex items-center gap-1">
            {([
              { key: 'cycle', label: '结算周期变更' },
              { key: 'fee', label: '费率变更' },
            ] as { key: 'cycle' | 'fee'; label: string }[]).map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`relative px-4 py-3.5 text-base font-bold transition-colors ${
                  activeTab === t.key ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {t.label}
                {activeTab === t.key && (
                  <span className="absolute left-2 right-2 bottom-0 h-0.5 rounded-full bg-primary-500" />
                )}
              </button>
            ))}
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="px-7 py-6 space-y-4 overflow-y-auto">
          {/* 商户信息 */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2"><span className="text-gray-400">商户名称: </span><span className="text-gray-800 font-semibold">{merchant.merchantName}</span></div>
            {activeTab === 'fee' && (
              <div className="flex items-center gap-2">
                <span className="text-gray-400">商户费率类型: </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-sm font-semibold bg-blue-50 text-blue-600">
                  {isFlexible ? '灵活费率' : '固定费率'}
                </span>
              </div>
            )}
            <div><span className="text-gray-400">所属通道: </span><span className="text-gray-800 font-semibold">{channel}</span></div>
            <div><span className="text-gray-400">聚合商户号: </span><span className="text-gray-800 font-semibold">{merchant.aggregatedMerchantId || '—'}</span></div>
            <div><span className="text-gray-400">三方商户号: </span><span className="text-gray-800 font-semibold">{(merchant as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId || '—'}</span></div>
          </div>

          {/* ===== 标签页：结算周期变更 ===== */}
          {activeTab === 'cycle' && (
          <>
          {/* 当前结算周期 + 变更后的结算周期 */}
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
                    value={target}
                    onChange={(v) => setTarget(v as string)}
                    options={targetOptions.map((t) => ({ value: t, label: t }))}
                    placeholder="请选择"
                    searchable={false}
                    disabled={noChangeableTarget}
                  />
                </div>
              </div>
            </div>
            {cycleChangeBlocked && (
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-xs text-gray-700">{channel}通道暂不支持结算周期变更</span>
                  <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                </div>
              </div>
            )}
            {noChangeableTarget && (
              <div className="text-xs text-amber-600 flex items-center gap-1">
                <Info size={14} /> 暂无可变更的结算周期
              </div>
            )}
            {/* 银盛通道变更为 T1：需线下申请关闭 D1 结算周期后方可办理 */}
            {offlineCloseD1Blocked && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-700 flex items-start gap-1.5 leading-relaxed">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>{offlineCloseD1Tip}</span>
              </div>
            )}
            {channel.includes('拉卡拉') && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-700 flex items-start gap-1.5">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>拉卡拉通道不支持在系统后台变更为 D0 结算，变更后的结算周期仅可为 D1。</span>
              </div>
            )}
            {/* 需签约商户（银盛首次变更 D0 / 灵活费率）：变更结算周期需商户签约，签约链接在商户列表「查询变更状态」中获取 */}
            {needSignMerchant && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-700 flex items-start gap-1.5">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>
                  {forceableFails.length > 0
                    ? '变更需要商户签约，请在审核通过后，在「查询变更状态」中获取签约链接'
                    : '变更需要商户签约，确定变更后，在「查询变更状态」中获取签约链接'}
                </span>
              </div>
            )}
          </div>

          {/* 目标为 D0 时的逐条规则校验（人脸识别项不在清单内展示，改由下方人脸识别专区承载） */}
          {isTargetD0 && (
            <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
              {checklist
                .filter((it) => it.source !== 'face')
                .map((it) => (
                  <div key={it.label} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
                    <span className="text-xs text-gray-700">
                      {it.label}
                      {it.actual && (
                        <span className="text-gray-400">（{it.actual}）</span>
                      )}
                    </span>
                    {it.pass ? (
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
                    )}
                  </div>
                ))}
            </div>
          )}

          {/* 易生通道：结算周期不支持直接切换，提示关闭后开通流程 */}
          {channel.includes('易生') && (
            <div className="rounded-xl px-4 py-3 bg-amber-50/70 border border-amber-200 text-xs text-amber-800 leading-relaxed">
              易生通道不支持直接切换结算周期，系统将自动执行「先关闭当前周期、再开通新周期」。处理周期为 1～3 个工作日，审核通过后新周期于次日 0 点生效，生效前交易按 T1 结算。请确认后提交。
            </div>
          )}

          {/* 国通免人脸识别专区（仅国通通道存在人脸识别要求） */}
          {isGuotong && isTargetD0 && needFace === false && (result.faceAutoPassed || alreadyApplied) && (
            <div className="rounded-xl p-4 bg-emerald-50/60 border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="w-5 h-5" /> 本次开通免人脸识别
              </div>
              {alreadyApplied ? (
                <div className="text-xs text-gray-600 leading-relaxed">
                  该商户的结算周期变更申请已提交至三方，目前处于审核中，本次再次进入无需重复进行人脸识别。
                </div>
              ) : (
                <div className="text-xs text-gray-600 leading-relaxed">
                  该商户此前已开通过 D0 后关闭，且结算人信息未发生变更（未发生变更账户类型 / 营业执照法人变更），
                  其历史人脸识别结果仍然有效，本次重新开通 D0 无需再次进行人脸识别。
                </div>
              )}
            </div>
          )}

          {/* 国通人脸识别区（仅国通通道；需识别且目标为 D0 时全程展示） */}
          {isGuotong && isTargetD0 && needFace && (
            <div className="rounded-xl p-4 bg-blue-50/60 border border-blue-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
                <ScanFace className="w-5 h-5" />
                {faceExpired
                  ? '人脸识别结果已失效'
                  : faceDone
                  ? '人脸识别已通过，请在24小时内完成D0开通'
                  : faceFailed
                  ? '人脸识别不通过，请重新发起识别'
                  : '国通通道需完成人脸识别'}
              </div>
              {faceExpired ? (
                <div className="text-xs text-gray-600">
                  已超过 24 小时未完成 D0 开通，本次人脸识别结果已失效，请点击下方「获取人脸识别链接」重新进行人脸识别。
                </div>
              ) : buttonMode === 'apply' ? (
                <div className="text-xs text-gray-600">
                  待审核通过后，再获取人脸识别链接。
                </div>
              ) : !faceSerial || faceFailed ? (
                <div className="text-xs text-gray-600">
                  {faceFailed
                    ? '请点击下方「获取人脸识别链接」，重新发送给商户完成人脸识别。'
                    : '请点击下方「获取人脸识别链接」，将链接发送给商户完成人脸识别。'}
                </div>
              ) : (
                <div className="text-sm space-y-2.5">
                  {/* 识别未通过时保留链接操作区，便于重新获取链接 */}
                  {!faceDone && (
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
                          copied ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'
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
                  )}
                  {!faceDone && !faceFailed && (
                    <div className="text-xs text-gray-500">
                      请将上方链接发送给商户完成人脸识别。
                    </div>
                  )}
                  {faceDone ? (
                    <FaceCountdown onExpire={() => setFaceExpired(true)} />
                  ) : (
                    <div className="text-blue-600 flex items-center gap-1.5">
                      <Loader2 size={14} className="animate-spin" /> {checking ? '等待商户完成人脸识别…' : '正在查询识别状态…'}
                    </div>
                  )}
                  {/* 90/30 不通过时的提示：放在人脸识别模块下方 */}
                  {forceableFails.length > 0 && (
                    <div className="text-xs text-amber-600 pt-1">
                      未达到 90/30 条件时不能直接开通，需要在平台内申请并通过审核，待审核通过后再获取人脸识别链接。
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          </>
          )}

          {/* ===== 标签页：费率变更 ===== */}
          {activeTab === 'fee' && (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {FEE_FIELDS.map((f) => {
                    const isDebitCap = f.key.includes('DebitCap');
                    const fieldEditable = feeEditable && !isDebitCap;
                    return (
                      <div key={f.key} className="flex items-center gap-3">
                        <label className="text-xs text-gray-600 w-52 shrink-0 text-right">{f.label}：</label>
                        <div className="flex-1 min-w-0 relative">
                          <input
                            value={feeForm[f.key] ?? ''}
                            onChange={(e) => updateFee(f.key, e.target.value)}
                            placeholder={f.unit === '元' ? '20元' : ''}
                            disabled={!fieldEditable}
                            readOnly={!fieldEditable}
                            className={`w-full px-3 py-2 border rounded-lg text-xs outline-none transition-all ${
                              fieldEditable
                                ? 'border-gray-300 text-gray-700 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                                : 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                            }`}
                          />
                          {f.unit === '%' && (
                            <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs ${fieldEditable ? 'text-gray-400' : 'text-gray-300'}`}>%</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-3 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all shadow-sm">取消</button>
          {activeTab === 'fee' ? (
            // 费率变更：对比变更前后费率并写入商户资料变更记录表
            <button
              onClick={handleFeeSubmit}
              className="px-6 py-2.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97]"
            >
              确定
            </button>
          ) : buttonMode === 'apply' ? (
            <button
              onClick={() => setShowReasonModal(true)}
              disabled={!canForceApply}
              className="px-6 py-2.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-md shadow-amber-600/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              申请
            </button>
          ) : buttonMode === 'face' ? (
            <button
              onClick={handleGetFaceLink}
              disabled={!!faceSerial && !faceFailed && !faceExpired}
              className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              <Link2 size={16} /> 获取人脸识别链接
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!canSubmit || submitting}
              className="px-6 py-2.5 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? '发送中…' : '确定'}
            </button>
          )}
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
                {forceableFails.map((it) => (
                  <li key={it.label}>{it.reason}</li>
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
                  placeholder="请填写申请变更D0的原因（至少 5 个字）"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none transition-all resize-none ${
                    reasonError
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  }`}
                />
                {reasonError && <div className="mt-1 text-xs text-rose-500">申请原因至少填写 5 个字</div>}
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
