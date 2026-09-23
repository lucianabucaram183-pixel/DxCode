/**
 * D0 / 结算周期变更 规则配置与校验逻辑
 * 仅做效果展示：不真实调用三方接口，提交仅写变更记录 + 模拟成功提示。
 */

export type SettlementType = 'D0' | 'D1' | 'T1';

/** 支持变更 D0 结算的 4 个通道；其余通道不做 / 不支持 */
export const SUPPORTED_D0_CHANNELS = ['拉卡拉', '易生', '国通', '银盛'] as const;

/** 各通道支持的结算方式映射（来源：通道和结算方式对应表） */
export const CHANNEL_SETTLEMENT_TYPE_MAP: Record<string, SettlementType[]> = {
  拉卡拉: ['D1', 'D0'],
  易生: ['D1', 'T1', 'D0'],
  国通: ['D1', 'D0'],
  银盛: ['D1', 'D0'],
  // 不在对应表中但系统已有的通道，保守兜底（均不支持 D0）
  乐刷: ['D1'],
  富友: ['D1'],
  兴业自收单: ['T1'],
  平安自收单: ['D1'],
  易生特殊费率: ['D1', 'T1', 'D0'],
  中投: ['D1'],
  华夏自收单GT: ['D1'],
};

/** 获取某通道支持的全部结算方式；未知通道默认返回 ['D1', 'T1'] */
export function getSupportedSettlementTypes(channel?: string): SettlementType[] {
  if (!channel) return ['D1', 'T1'];
  const normalized = channel.replace(/[-\s]/g, '');
  const types = CHANNEL_SETTLEMENT_TYPE_MAP[channel] || CHANNEL_SETTLEMENT_TYPE_MAP[normalized];
  if (types && types.length > 0) return [...types];
  // 兜底：未知通道给最常用的 D1/T1
  return ['D1', 'T1'];
}

export interface ChannelD0Rule {
  channelName: string;
  canOpenD0: boolean;
  needFaceVerify: boolean; // 仅国通
  oneTimeOnly: boolean; // 仅银盛：仅 1 次变更机会
  autoCloseOnSettlePersonChange: boolean; // 国通：结算人变更自动关闭 D0
  /** 触发结算人变更的变更类型（仅用于说明，UI 暂不涉及） */
}

export const D0_RULES: Record<string, ChannelD0Rule> = {
  拉卡拉: { channelName: '拉卡拉', canOpenD0: true, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
  易生: { channelName: '易生', canOpenD0: true, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
  国通: { channelName: '国通', canOpenD0: true, needFaceVerify: true, oneTimeOnly: false, autoCloseOnSettlePersonChange: true },
  银盛: { channelName: '银盛', canOpenD0: true, needFaceVerify: false, oneTimeOnly: true, autoCloseOnSettlePersonChange: false },
  // 本次不做 / 不支持 D0 的通道
  乐刷: { channelName: '乐刷', canOpenD0: false, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
  富友: { channelName: '富友', canOpenD0: false, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
  兴业自收单: { channelName: '兴业自收单', canOpenD0: false, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
  平安自收单: { channelName: '平安自收单', canOpenD0: false, needFaceVerify: false, oneTimeOnly: false, autoCloseOnSettlePersonChange: false },
};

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
 * 4) 通道特殊规则：银盛仅 1 次机会(已开过则不可)、国通结算人变更自动关闭 D0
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

  // 银盛：仅限 1 次机会开通 D0，已开通过则不可再次申请
  if (rule.oneTimeOnly && merchant.d0Status === '已开通') {
    blocks.push({ source: 'channel', reason: '银盛通道仅限 1 次机会开通 D0 结算，该商户已开通过' });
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

/**
 * 计算单户变更时可选的目标结算方式：
 * 先取该通道支持的全部结算方式，再剔除"当前的结算方式"。
 */
export function getSingleChangeTargets(
  channel?: string,
  current?: string,
): SettlementType[] {
  const supported = getSupportedSettlementTypes(channel);
  return supported.filter((t) => t !== current);
}

/**
 * 计算批量变更时可选的目标结算方式：
 * 取所有选中商户通道支持方式的交集，再剔除"当前的统一结算方式"。
 */
export function getBatchTargetOptions(
  channels: string[],
  current?: string,
): SettlementType[] {
  if (!channels.length) return [];
  const sets = channels.map((c) => new Set(getSupportedSettlementTypes(c)));
  const [first, ...rest] = sets;
  const intersection: SettlementType[] = [];
  first.forEach((t) => {
    if (rest.every((s) => s.has(t))) intersection.push(t);
  });
  // 保持 D0/D1/T1 的展示顺序
  const order: SettlementType[] = ['D0', 'D1', 'T1'];
  const ordered = order.filter((t) => intersection.includes(t));
  return current ? ordered.filter((t) => t !== current) : ordered;
}
