/**
 * 「重新入网」通道判定
 *
 * 判定口径（业务确认）：
 * 1) 商户列表中「审核状态 = 审核通过」的商户，其主通道视为「已入网通道」；
 * 2) 「切换通道商户」列表中该商户「审核状态 = 审核通过」的记录，其目标通道也视为「已入网通道」。
 * 当操作人选择的目标通道命中以上任一「已入网通道」（且不等于当前主通道）时，
 * 视为「回归已入网通道」，可按「重新入网」处理。
 */

export interface ApprovedChannelSwitchRecord {
  /** 商户 id（与商户列表 / 切换通道商户列表保持一致） */
  merchantId: string;
  aggregatedMerchantId?: string;
  merchantName?: string;
  /** 变更前通道（商户列表审核通过的主通道） */
  fromChannel: string;
  /** 审核通过的目标通道 */
  targetChannel: string;
  /** 审核通过时间 */
  auditTime?: string;
}

const STORAGE_KEY = 'dxcl.reonboard.approvedSwitches';

/** 演示数据：2 家可「重新入网」的商户（与商户列表 / 切换通道商户列表 mock 数据一一对应） */
export const REONBOARD_DEMO_RECORDS: ApprovedChannelSwitchRecord[] = [
  {
    merchantId: '8101',
    merchantName: '重新入网-易生回归国通商户A',
    fromChannel: '易生',
    targetChannel: '国通',
    auditTime: '2026-06-18 10:20:00',
  },
  {
    merchantId: '8102',
    merchantName: '重新入网-银盛回归拉卡拉商户B',
    fromChannel: '银盛',
    targetChannel: '拉卡拉',
    auditTime: '2026-06-20 15:05:00',
  },
];

let cache: ApprovedChannelSwitchRecord[] | null = null;

/** 读取「切换通道商户」中审核通过的切换记录（含演示数据） */
export const readApprovedSwitchRecords = (): ApprovedChannelSwitchRecord[] => {
  if (cache) return cache;
  let stored: ApprovedChannelSwitchRecord[] = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as ApprovedChannelSwitchRecord[];
  } catch {
    stored = [];
  }
  const map = new Map<string, ApprovedChannelSwitchRecord>();
  [...REONBOARD_DEMO_RECORDS, ...stored].forEach((r) => {
    map.set(`${r.merchantId}|${r.targetChannel}`, r);
  });
  cache = Array.from(map.values());
  return cache;
};

/** 追加一条「审核通过」的切换记录（提交即审核通过时写入，供后续重新入网判定） */
export const appendApprovedSwitchRecord = (r: ApprovedChannelSwitchRecord): void => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as ApprovedChannelSwitchRecord[]) : [];
    const key = `${r.merchantId}|${r.targetChannel}`;
    const next = [...list.filter((x) => `${x.merchantId}|${x.targetChannel}` !== key), r];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    cache = null;
  } catch (e) {
    console.error('appendApprovedSwitchRecord: failed to persist record', e);
  }
};

export interface ReOnboardMerchantLike {
  id?: string;
  channel?: string;
  auditStatus?: string;
  aggregatedMerchantId?: string;
}

/** 已入网通道集合：主通道（商户列表审核通过）+ 审核通过切换记录的目标通道 */
export const getEnrolledChannels = (m: ReOnboardMerchantLike): string[] => {
  const set = new Set<string>();
  if ((m.auditStatus || '') === '审核通过' && m.channel) set.add(m.channel);
  readApprovedSwitchRecords()
    .filter(
      (r) =>
        (!!m.id && r.merchantId === m.id) ||
        (!!m.aggregatedMerchantId && r.aggregatedMerchantId === m.aggregatedMerchantId),
    )
    .forEach((r) => {
      if (r.fromChannel) set.add(r.fromChannel);
      if (r.targetChannel) set.add(r.targetChannel);
    });
  return Array.from(set);
};

/** 可「重新入网」的通道（已入网通道中排除当前主通道） */
export const getReOnboardChannels = (m: ReOnboardMerchantLike): string[] =>
  getEnrolledChannels(m).filter((c) => !!c && c !== m.channel);

/** 目标通道是否命中「重新入网」判定 */
export const isReOnboardTarget = (m: ReOnboardMerchantLike, target?: string): boolean =>
  !!target && getReOnboardChannels(m).includes(target);

/** 是否存在可重新入网的通道（列表标记用） */
export const hasReOnboardChannel = (m: ReOnboardMerchantLike): boolean =>
  getReOnboardChannels(m).length > 0;
