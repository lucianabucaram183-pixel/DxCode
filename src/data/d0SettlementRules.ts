/**
 * D0 / 结算周期变更 规则配置与校验逻辑
 * 仅做效果展示：不真实调用三方接口，提交仅写变更记录 + 模拟成功提示。
 */

export type SettlementType = 'D0' | 'D1' | 'T1';

/** 支持变更 D0 结算的 4 个通道；其余通道不做 / 不支持 */
export const SUPPORTED_D0_CHANNELS = ['拉卡拉', '易生', '国通', '银盛'] as const;

/** 全部结算周期（所有通道统一支持 D0 / D1 / T1） */
export const ALL_SETTLEMENT_TYPES: SettlementType[] = ['D0', 'D1', 'T1'];

/** 仅支持 D1 / T1（不支持 D0）的通道：自收单类通道 */
export const D1_T1_ONLY_CHANNELS = ['平安自收单', '兴业自收单', '华夏自收单-GT'];

/**
 * 不支持 T1 的通道：拉卡拉通道的商户结算周期只有 D1 / D0 两种。
 */
export const NO_T1_CHANNELS = ['拉卡拉'] as const;

/**
 * 系统后台不允许变更为 D0 的通道。
 * 拉卡拉通道的 D0 需由通道侧开通，系统后台不提供 D1 → D0 的变更入口；
 * 该限制仅针对「在系统后台变更为 D0」，不影响商户本身持有 D0 结算周期。
 */
export const BACKEND_D0_CHANGE_BLOCKED_CHANNELS = ['拉卡拉'] as const;

/** 该通道在系统后台是否允许变更为 D0 */
export function isBackendD0ChangeAllowed(channel?: string): boolean {
  if (!channel) return true;
  return !(BACKEND_D0_CHANGE_BLOCKED_CHANNELS as readonly string[]).includes(channel);
}

/** 该通道是否不支持 T1 结算周期 */
export function isNoT1Channel(channel?: string): boolean {
  if (!channel) return false;
  return (NO_T1_CHANNELS as readonly string[]).includes(channel);
}

/**
 * 需要「商户签约」才能完成结算周期变更的通道。
 * 银盛通道：变更结算周期不再推送三方审核，改为「获取签约链接 → 商户签约成功 → 直接变更生效」。
 */
export const SIGN_REQUIRED_CHANNELS = ['银盛'] as const;

/** 该通道的结算周期变更是否需要商户签约（银盛为 true，其余通道仍走三方审核流程） */
export function isSignRequiredChannel(channel?: string): boolean {
  return !!channel && (SIGN_REQUIRED_CHANNELS as readonly string[]).includes(channel);
}

/**
 * 批量变更结算周期：银盛通道「需单户变更」逐户判定。
 * 首次变更为 D0（从未开通过 D0）的银盛商户不可批量操作，只能单户变更并签约；
 * 其余银盛商户（含灵活费率）均可批量。非银盛通道不适用，返回 null（可批量）。
 */
export function getYinShengBatchBlockReason(
  merchant: {
    belongingChannel?: string;
    /** 商户列表使用的通道字段名（与 belongingChannel 二选一，优先 belongingChannel） */
    channel?: string;
    /** 是否曾开通过 D0（未提供视为从未开通，即首次变更为 D0） */
    d0EverOpened?: boolean;
  },
  target?: string,
): string | null {
  const channel = merchant.belongingChannel || merchant.channel || '';
  if (!channel.includes('银盛')) return null;
  if (target === 'D0' && merchant.d0EverOpened !== true) {
    return '首次变更D0需单户变更并签约';
  }
  return null;
}

/**
 * 银盛「需签约」商户判定（单户变更签约提醒用）：
 * 首次变更为 D0（从未开通过 D0）或灵活费率的银盛商户，变更结算周期需商户签约。
 */
export function isYinShengSignRequiredMerchant(
  merchant: {
    belongingChannel?: string;
    channel?: string;
    d0EverOpened?: boolean;
    rateType?: 'fixed' | 'flexible';
  },
  target?: string,
): boolean {
  const channel = merchant.belongingChannel || merchant.channel || '';
  if (!channel.includes('银盛')) return false;
  const isFirstD0 = target === 'D0' && merchant.d0EverOpened !== true;
  return isFirstD0 || merchant.rateType === 'flexible';
}

/**
 * 需线下申请关闭 D1 才能变更为 T1 的通道：银盛通道。
 * 银盛通道变更为 T1 时，若当前结算周期为 D1，或该商户已开通过 D1 结算周期，
 * 均需先线下申请关闭 D1，系统后台不支持直接发起该变更（通道级硬限制，不可豁免）。
 */
export const OFFLINE_CLOSE_D1_CHANNELS = ['银盛'] as const;

/** 银盛通道「当前 D1 → T1」的提示文案 */
export const YINSHENG_D1_TO_T1_TIP = '银盛通道需要从D1结算周期变更为T1时，需要线下申请关闭D1结算周期。';

/** 银盛通道「商户已开通过 D1 → 变更为 T1」的提示文案 */
export const YINSHENG_OPENED_D1_TO_T1_TIP = '商户已开通D1，变更为T1时，需要线下申请关闭D1结算周期。';

/**
 * 该通道从当前周期变更为目标周期时，是否需线下申请关闭 D1 结算周期。
 * - 银盛通道且目标为 T1 时命中；
 * - 命中条件：当前结算周期为 D1，或该商户已开通过 D1 结算周期。
 */
export function needOfflineCloseD1(
  channel?: string,
  current?: string,
  target?: string,
  /** 该商户是否已开通过 D1 结算周期 */
  d1EverOpened?: boolean,
): boolean {
  if (!channel) return false;
  if (!(OFFLINE_CLOSE_D1_CHANNELS as readonly string[]).includes(channel)) return false;
  if (target !== 'T1') return false;
  return current === 'D1' || d1EverOpened === true;
}

/**
 * 返回需线下申请关闭 D1 时的提示文案：
 * - 当前结算周期为 D1 → 通道级提示；
 * - 商户已开通过 D1（当前非 D1）→ 商户级提示。
 */
export function getOfflineCloseD1Tip(current?: string): string {
  return current === 'D1' ? YINSHENG_D1_TO_T1_TIP : YINSHENG_OPENED_D1_TO_T1_TIP;
}

/**
 * 已关闭 D1 结算周期后不可再次开通 D1 的通道：银盛通道。
 * 该类商户在系统后台不提供 D1 的变更入口（单户隐藏 D1 选项，批量列入不可变更商户）。
 */
export const D1_CLOSED_CHANNELS = ['银盛'] as const;

/** 「已关闭 D1，不可再次开通」的提示文案 */
export const D1_CLOSED_TIP = '商户已关闭D1，不可再次开通。';

/**
 * 该商户是否不可变更为 D1（已关闭 D1 结算周期，不可再次开通）。
 */
export function isD1ReopenBlocked(
  channel?: string,
  target?: string,
  /** 该商户是否已关闭 D1 结算周期 */
  d1Closed?: boolean,
): boolean {
  if (!channel) return false;
  if (!(D1_CLOSED_CHANNELS as readonly string[]).includes(channel)) return false;
  if (target !== 'D1') return false;
  return d1Closed === true;
}

/** 签约链接前缀（mock，仅用于演示「把链接发给商户签约」） */
export const SIGN_LINK_BASE = 'https://sign.example.com/yinsheng';

/** 生成银盛签约链接（mock） */
export function buildSignUrl(merchantId?: string): { serial: string; url: string } {
  const serial = `YS-SIGN-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  return { serial, url: `${SIGN_LINK_BASE}/contract?serial=${serial}&merchant=${merchantId || ''}` };
}

/** 获取某通道支持的全部结算方式；
 * - 自收单类通道（平安自收单 / 兴业自收单 / 华夏自收单-GT）仅支持 D1 / T1；
 * - 拉卡拉通道仅支持 D1 / D0；
 * - 其余通道统一支持 D0 / D1 / T1。 */
export function getSupportedSettlementTypes(channel?: string): SettlementType[] {
  if (channel && D1_T1_ONLY_CHANNELS.includes(channel)) {
    return ['D1', 'T1'];
  }
  if (isNoT1Channel(channel)) {
    return ['D0', 'D1'];
  }
  return [...ALL_SETTLEMENT_TYPES];
}

export interface ChannelD0Rule {
  channelName: string;
  canOpenD0: boolean;
  needFaceVerify: boolean; // 仅国通
  autoCloseOnSettlePersonChange: boolean; // 国通：结算人变更自动关闭 D0
  /** 触发结算人变更的变更类型（仅用于说明，UI 暂不涉及） */
}

export const D0_RULES: Record<string, ChannelD0Rule> = {
  拉卡拉: { channelName: '拉卡拉', canOpenD0: true, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  易生: { channelName: '易生', canOpenD0: true, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  国通: { channelName: '国通', canOpenD0: true, needFaceVerify: true, autoCloseOnSettlePersonChange: true },
  银盛: { channelName: '银盛', canOpenD0: true, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  // 本次不做 / 不支持 D0 的通道
  乐刷: { channelName: '乐刷', canOpenD0: false, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  富友: { channelName: '富友', canOpenD0: false, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  兴业自收单: { channelName: '兴业自收单', canOpenD0: false, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
  平安自收单: { channelName: '平安自收单', canOpenD0: false, needFaceVerify: false, autoCloseOnSettlePersonChange: false },
};

/** 单条规则校验结果（用于弹窗逐条展示 ✓ / ✗） */
export interface D0ChecklistItem {
  /** 规则名称 */
  label: string;
  /** 是否通过 */
  pass: boolean;
  /** 不通过时的说明 */
  reason?: string;
  /**
   * 规则来源：平台 / 通道 / 人脸识别 / 其它变更中
   * - pending：商户存在其它正在进行的变更项目（如变更结算卡、银行活动、基础信息、待签约的结算周期变更）
   */
  source: 'platform' | 'channel' | 'face' | 'pending';
  /** 是否属于 90/30 平台条件（不通过时可强制申请） */
  forceable?: boolean;
  /** 该商户的实际情况（有具体数值时才展示，如「当前 22 天」） */
  actual?: string;
}

/**
 * 生成 D0 开通/变更的完整规则校验清单（含通过与不通过），供弹窗逐条打勾/打叉。
 * 仅当目标为 D0 时才有意义。
 */
export function getD0RuleChecklist(merchant: {
  belongingChannel?: string;
  channel?: string;
  onboardTime?: string;
  onboardingTime?: string;
  lastTransactionTime?: string;
  /** 最长连续交易天数（由交易流水统计得出；缺省时以最近一笔交易距今的天数估算） */
  maxContinuousTxDays?: number;
  d0Status?: string;
  d0EverOpened?: boolean;
  hasPendingChange?: boolean;
  settlePersonChanged?: boolean;
}): D0ChecklistItem[] {
  const channel = merchant.belongingChannel || merchant.channel || '';
  const rule = D0_RULES[channel];
  const items: D0ChecklistItem[] = [];

  // 通道是否支持 D0
  const supportPass = !!rule && rule.canOpenD0;
  items.push({
    label: '通道支持 D0 结算',
    pass: supportPass,
    reason: supportPass ? undefined : `${channel || '该通道'} 不支持D0结算`,
    source: 'channel',
    // 不通过时在该条件后展示实际情况
    actual: supportPass ? undefined : `${channel || '该'}通道暂不支持开通D0结算`,
  });
  if (!supportPass) return items;

  // 入网 > 90 天
  const onboardTime = merchant.onboardTime || merchant.onboardingTime;
  const onboardDays = daysSince(onboardTime);
  const onboardPass = onboardDays > 90;
  items.push({
    label: '入网时间大于 90 天',
    pass: onboardPass,
    reason: onboardPass ? undefined : '未达到入网时间大于 90 天',
    source: 'platform',
    forceable: true,
    actual: onboardTime ? `当前已入网 ${onboardDays} 天` : undefined,
  });

  // 连续交易 > 30 天：以「最长连续交易天数」判定（> 30 天才算通过）
  // 「最长」指该商户历史上去重后的有交易天数累计值，而非「最近一笔交易距今」的天数，
  // 因此不能再按天数差值估算，否则会出现「最长连续交易天数 7 天」这类偏小值。
  // 无显式传入时，按「有交易天数」估算：入网天数与「距今交易天数」取较大值。
  const txDays = daysSinceLastTx(merchant.lastTransactionTime);
  const hasTx = Number.isFinite(txDays);
  const continuousTxDays =
    merchant.maxContinuousTxDays ??
    (hasTx ? Math.max(Math.max(txDays, 0), Math.max(onboardDays, 0)) : 0);
  const txPass = continuousTxDays > 30;
  items.push({
    label: '连续交易超过 30 天',
    pass: txPass,
    reason: txPass ? undefined : '未连续交易超过 30 天',
    source: 'platform',
    forceable: true,
    actual: `最长连续交易天数 ${continuousTxDays} 天`,
  });

  // 无其它正在进行的变更
  const pendingPass = !merchant.hasPendingChange;
  items.push({
    label: '无其它正在进行的变更项目',
    pass: pendingPass,
    reason: pendingPass ? undefined : '该商户有其他的资料正在变更（如变更结算卡、银行活动、基础信息），请待变更完成后再重试',
    source: 'pending',
  });

  // 国通：结算人变更自动关闭 D0（仅当前已开通时阻止）
  if (rule.autoCloseOnSettlePersonChange && merchant.d0Status === '已开通' && merchant.settlePersonChanged) {
    items.push({
      label: '结算人未发生变更',
      pass: false,
      reason: '国通通道：商户结算人已变更（变更账户类型/营业执照法人变更），D0 已自动关闭，需重新核验',
      source: 'channel',
    });
  }

  // 国通：人脸识别（曾开通后关闭且结算人未变时免识别）
  if (rule.needFaceVerify) {
    const reopenWithoutPersonChange =
      (merchant.d0EverOpened === true || merchant.d0Status === '已关闭') &&
      merchant.d0Status === '已关闭' &&
      !merchant.settlePersonChanged;
    items.push({
      label: '完成人脸识别',
      pass: reopenWithoutPersonChange, // 免识别场景视为已通过
      reason: reopenWithoutPersonChange ? undefined : '需完成人脸识别',
      source: 'face',
    });
  }

  return items;
}

export type BlockSource = 'platform' | 'channel';
export interface D0Block {
  source: BlockSource;
  reason: string;
  /** 是否允许「强制申请」（不满足时仍可提交，需更高权限审核）。仅平台规则中的入网时间/连续交易两项为 true */
  forceable?: boolean;
}

export interface EligibilityResult {
  eligible: boolean;
  blocks: D0Block[];
  /**
   * 是否仍需进行人脸识别。
   * 仅国通有效：正常情况下需人脸识别；若商户曾开通 D0 后又关闭且结算人未变更，
   * 则视为此前已完成过人脸识别，本次免重新识别。
   */
  faceVerifyRequired: boolean;
  /** 是否命中「曾开通 D0 后关闭、结算人未变」的免人脸识别场景（用于文案展示） */
  faceAutoPassed: boolean;
}

/** 入网天数（从 onboardTime 至今） */
function daysSince(dateStr?: string): number {
  if (!dateStr) return 0;
  const t = new Date(dateStr.replace(/-/g, '/')).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
}

/** 距最近一笔交易的天数（用于"连续交易>30天"的宽松判定：最近交易距今不超过 30 天视为仍在连续交易） */
function daysSinceLastTx(dateStr?: string): number {
  if (!dateStr) return Infinity;
  const t = new Date(dateStr.replace(/-/g, '/')).getTime();
  if (Number.isNaN(t)) return Infinity;
  return Math.floor((Date.now() - t) / (1000 * 60 * 60 * 24));
}

/**
 * 平台侧开通/变更条件校验：
 * 1) 入网 > 90 天
 * 2) 交易连续超过 30 天（最近一笔交易距今 ≤ 30 天）
 * 3) 当前无别的正在变更的项目（hasPendingChange）
 * 4) 通道特殊规则：国通结算人变更自动关闭 D0
 * 5) 通道本身支持 D0（乐刷/富友/兴业/平安 不支持）
 */
export function diagnoseD0Eligibility(
  merchant: {
    belongingChannel?: string;
    /** 商户列表使用的通道字段名（与 belongingChannel 二选一，优先 belongingChannel） */
    channel?: string;
    onboardTime?: string;
    /** 商户列表使用的入网时间字段名（与 onboardTime 二选一，优先 onboardTime） */
    onboardingTime?: string;
    lastTransactionTime?: string;
    d0Status?: string;
    settlementType?: string;
    /** 是否曾开通过 D0（配合 d0Status='已关闭' 表示「开通后又关闭，现重新开通」） */
    d0EverOpened?: boolean;
    /** 是否有正在变更的项目（由调用方依据变更记录判断，默认 false） */
    hasPendingChange?: boolean;
    /** 结算人是否发生变更（变更账户类型 / 营业执照法人变更） */
    settlePersonChanged?: boolean;
    /** 本次变更的目标结算周期（用于判断通道是否允许后台变更为 D0） */
    target?: string;
  },
): EligibilityResult {
  const blocks: D0Block[] = [];
  const channel = merchant.belongingChannel || merchant.channel || '';
  const rule = D0_RULES[channel];

  // 5) 通道是否支持 D0
  if (!rule || !rule.canOpenD0) {
    blocks.push({
      source: 'channel',
      reason: `${channel || '该通道'} 不支持D0结算`,
    });
    return { eligible: false, blocks, faceVerifyRequired: false, faceAutoPassed: false };
  }

  // 6) 目标为 D0 时，部分通道不支持在系统后台变更为 D0（拉卡拉：D0 需通道侧开通）
  if (merchant.target === 'D0' && !isBackendD0ChangeAllowed(channel)) {
    blocks.push({
      source: 'channel',
      reason: `${channel}通道不支持在系统后台变更为D0结算`,
    });
  }

  // 国通人脸识别判定：曾开通 D0 后又关闭且结算人未变更 → 免重新识别
  const reopenWithoutPersonChange =
    !!rule.needFaceVerify &&
    (merchant.d0EverOpened === true || merchant.d0Status === '已关闭') &&
    merchant.d0Status === '已关闭' &&
    !merchant.settlePersonChanged;
  const faceVerifyRequired = !!rule.needFaceVerify && !reopenWithoutPersonChange;

  // 1) 入网 > 90 天（兼容 onboardTime / onboardingTime 两种字段名）
  const onboardTime = merchant.onboardTime || merchant.onboardingTime;
  if (daysSince(onboardTime) <= 90) {
    blocks.push({ source: 'platform', reason: '未达到入网时间大于 90 天', forceable: true });
  }

  // 2) 交易连续超过 30 天（最近交易距今 ≤ 30 天）
  if (daysSinceLastTx(merchant.lastTransactionTime) > 30) {
    blocks.push({ source: 'platform', reason: '未连续交易超过 30 天', forceable: true });
  }

  // 3) 无别的正在变更的项目（变更结算卡 / 银行活动 / 基础信息等）
  if (merchant.hasPendingChange) {
    blocks.push({ source: 'platform', reason: '该商户有其他的资料正在变更（如变更结算卡、银行活动、基础信息），请待变更完成后再重试' });
  }

  // 国通：当前 D0 处于「已开通」状态下结算人变更 → D0 自动关闭，需先重新核验
  // 若本就处于「已关闭」并重新开通，则不阻止，但需重新人脸识别（由 faceVerifyRequired 控制）
  if (rule.autoCloseOnSettlePersonChange && merchant.settlePersonChanged && merchant.d0Status === '已开通') {
    blocks.push({ source: 'channel', reason: '国通通道：商户结算人已变更（变更账户类型/营业执照法人变更），D0 已自动关闭，需重新核验' });
  }

  return {
    eligible: blocks.length === 0,
    blocks,
    faceVerifyRequired,
    faceAutoPassed: reopenWithoutPersonChange,
  };
}

/* ============================ 费率数据 ============================ */

/** 费率项 key（与 UI 表单字段一一对应） */
export type FeeFieldKey =
  | 'wechatRate'
  | 'alipayRate'
  | 'yunshanFlash1000DebitRate'
  | 'yunshanFlash1000DebitCap'
  | 'yunshanFlash1000CreditRate'
  | 'yunshanFlashOver1000DebitRate'
  | 'yunshanFlashOver1000DebitCap'
  | 'yunshanFlashOver1000CreditRate';

/** 单个通道的费率配置 */
export interface ChannelFeeProfile {
  /** 通道名 */
  channel: string;
  /** 固定费率汇总（如「0.38%（D0 加价 +0.01%）」） */
  fixedRateSummary: string;
  /** 灵活费率区间（如「北 0.24~0.38% / 南 0.25~0.38%」） */
  flexibleRateSummary: string;
  /** D0 加价费率（如 0.01 表示 +0.01%），无则 0 */
  d0Surcharge: number;
  /** 固定费率明细文案（表内「固定费率明细」列原文） */
  fixedRateDetail: string;
  /** 备注（表内备注原文，可为空） */
  remark?: string;
  /** 费率字段值（不含 % / 元 单位；封顶为空表示无封顶） */
  fields: Record<FeeFieldKey, string>;
}

/**
 * 各通道固定费率明细（来源：《各通道结算周期开通对照表》→「固定费率明细」列）。
 *
 * 注意：此处仅为演示用模拟数据。实际业务中，费率取自「商户进件时选择的费率」，
 * 而非按通道写死；接入真实接口后应以商户档案中的费率字段为准。
 */
export const CHANNEL_FEE_PROFILES: Record<string, ChannelFeeProfile> = {
  国通: {
    channel: '国通',
    fixedRateSummary: '0.38%（D0 加价 +0.01%）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0.01,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.46%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.01%',
    remark: '待确认——原终端费率即 0.38%，加 D0 后为 0.39%',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.46',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  银盛: {
    channel: '银盛',
    fixedRateSummary: '0.38%（D0 加价 +0.02%）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.02%）',
    d0Surcharge: 0.02,
    fixedRateDetail:
      '支付宝/微信 0.36%｜云闪付 借记≤1000 0.36% / >1000 0.44%｜贷记≤1000 0.36% / >1000 0.58%｜D0 费率 0.02%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.46',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  易生: {
    channel: '易生',
    fixedRateSummary: '0.38%（D0 加价 +0.01%）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0.01,
    fixedRateDetail:
      '支付宝/微信 0.37%｜云闪付 借记≤1000 0.37% / >1000 0.45%｜贷记≤1000 0.37% / >1000 0.59%｜D0 费率 0.01%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.46',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  乐刷: {
    channel: '乐刷',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  富友: {
    channel: '富友',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  拉卡拉: {
    channel: '拉卡拉',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  中投: {
    channel: '中投',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  '华夏自收单-GT': {
    channel: '华夏自收单-GT',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  兴业自收单: {
    channel: '兴业自收单',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  畅捷: {
    channel: '畅捷',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  易生特殊费率: {
    channel: '易生特殊费率',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
  平安自收单: {
    channel: '平安自收单',
    fixedRateSummary: '0.38%（D0 无加价）',
    flexibleRateSummary: '北 0.24~0.38% / 南 0.25~0.38%（D0 加价 +0.01%）',
    d0Surcharge: 0,
    fixedRateDetail:
      '支付宝/微信 0.38%｜云闪付 借记≤1000 0.38% / >1000 0.38%｜贷记≤1000 0.38% / >1000 0.60%｜D0 费率 0.00%',
    remark: '固定费率下，无论商户是否开通 D0，均按 0.38% 向商户收取',
    fields: {
      wechatRate: '0.38',
      alipayRate: '0.38',
      yunshanFlash1000DebitRate: '0.38',
      yunshanFlash1000DebitCap: '20',
      yunshanFlash1000CreditRate: '0.38',
      yunshanFlashOver1000DebitRate: '0.38',
      yunshanFlashOver1000DebitCap: '20',
      yunshanFlashOver1000CreditRate: '0.60',
    },
  },
};

/** 费率表单字段定义（key / 展示名 / 单位），顺序即 UI 展示顺序 */
export const FEE_FIELDS: { key: FeeFieldKey; label: string; unit: '%' | '元' }[] = [
  { key: 'wechatRate', label: '微信费率', unit: '%' },
  { key: 'alipayRate', label: '支付宝费率', unit: '%' },
  { key: 'yunshanFlash1000DebitRate', label: '云闪付1000以下借记卡费率', unit: '%' },
  { key: 'yunshanFlash1000DebitCap', label: '云闪付1000以下借记卡封顶', unit: '元' },
  { key: 'yunshanFlash1000CreditRate', label: '云闪付1000以下信用卡费率', unit: '%' },
  { key: 'yunshanFlashOver1000DebitRate', label: '云闪付1000以上借记卡费率', unit: '%' },
  { key: 'yunshanFlashOver1000DebitCap', label: '云闪付1000以上借记卡封顶', unit: '元' },
  { key: 'yunshanFlashOver1000CreditRate', label: '云闪付1000以上信用卡费率', unit: '%' },
];

/** 无费率配置通道的兜底（空值，避免误展示其它通道的费率） */
const EMPTY_FEE_FIELDS: Record<FeeFieldKey, string> = {
  wechatRate: '',
  alipayRate: '',
  yunshanFlash1000DebitRate: '',
  yunshanFlash1000DebitCap: '',
  yunshanFlash1000CreditRate: '',
  yunshanFlashOver1000DebitRate: '',
  yunshanFlashOver1000DebitCap: '',
  yunshanFlashOver1000CreditRate: '',
};

/** 按通道取费率配置（无配置时返回空配置，不串用其它通道费率） */
export function getChannelFeeProfile(channel?: string): ChannelFeeProfile {
  const profile = channel ? CHANNEL_FEE_PROFILES[channel] : undefined;
  if (profile) return profile;
  return {
    channel: channel || '',
    fixedRateSummary: '—',
    flexibleRateSummary: '—',
    d0Surcharge: 0,
    fixedRateDetail: '该通道暂无固定费率明细，费率以商户进件时选择的费率为准',
    fields: { ...EMPTY_FEE_FIELDS },
  };
}

/**
 * 该通道是否已配置费率政策（通道切换目标通道校验用）。
 * 未配置时不返回兜底费率，避免误展示其它通道费率，同时阻断切换发起。
 */
export function hasChannelRatePolicy(channel?: string): boolean {
  const key = (channel || '').trim();
  if (!key) return false;
  const profile = CHANNEL_FEE_PROFILES[key];
  if (!profile || !profile.fields) return false;
  return Object.values(profile.fields).some((v) => Boolean(v && String(v).trim() && String(v).trim() !== '—'));
}

/**
 * 计算单户变更时可选的目标结算方式：
 * 1. 先取该通道支持的全部结算方式（拉卡拉仅 D1 / D0，自收单类仅 D1 / T1）；
 * 2. 剔除「当前的结算方式」；
 * 3. 剔除系统后台不允许变更为 D0 的通道上的 D0（拉卡拉：D1 → D0 不可由后台发起）。
 */
export function getSingleChangeTargets(
  channel?: string,
  current?: string,
): SettlementType[] {
  const supported = getSupportedSettlementTypes(channel);
  return supported.filter(
    (t) => t !== current && (t !== 'D0' || isBackendD0ChangeAllowed(channel)),
  );
}

/**
 * 计算批量变更时可选的目标结算方式：
 * - 所选商户全部为同一受限通道时，按该通道收敛：
 *   拉卡拉去掉 T1（该通道无 T1）且去掉 D0（后台不支持变更为 D0）；
 * - 混合通道时保留全部可选周期，具体是否可变更由逐户核验判定（不满足的商户进入不满足清单）。
 */
export function getBatchTargetOptions(
  channels: string[],
  current?: string,
): SettlementType[] {
  const base = current ? ALL_SETTLEMENT_TYPES.filter((t) => t !== current) : [...ALL_SETTLEMENT_TYPES];
  if (channels.length === 0) return base;
  let options = base;
  // 全部商户均为「不支持 T1」的通道时，去掉 T1
  if (channels.every((c) => isNoT1Channel(c))) {
    options = options.filter((t) => t !== 'T1');
  }
  // 全部商户均为「后台不允许变更为 D0」的通道时，去掉 D0
  if (channels.every((c) => !isBackendD0ChangeAllowed(c))) {
    options = options.filter((t) => t !== 'D0');
  }
  return options;
}

/**
 * 批量变更时，目标周期在该商户上是否被系统后台禁止（如拉卡拉变更为 D0）。
 * 返回禁止原因；未被禁止返回 null。
 */
export function getBatchTargetBlockReason(
  channel: string,
  target?: string,
): string | null {
  if (target === 'D0' && !isBackendD0ChangeAllowed(channel)) {
    return `${channel}通道不支持在系统后台变更为D0结算`;
  }
  return null;
}
