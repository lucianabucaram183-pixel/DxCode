import { completeChannelSwitch, saveMerchantOverride } from './merchantStorage';
import { appendChannelSwitchPreCheck } from './merchantPreCheckStorage';
import { appendApprovedSwitchRecord } from './reonboardChannels';
import { recordChannelSwitchSubmit } from './channelSwitchLimit';

/** 提交时间字符串（YYYY-MM-DD HH:mm:ss）→ 毫秒时间戳 */
const toTimestamp = (time?: string): number => {
  if (!time) return Date.now();
  const t = new Date(time.replace(/-/g, '/')).getTime();
  return Number.isFinite(t) ? t : Date.now();
};

/** 切换通道商户提交时目标通道起始审核状态：国通/银盛/兴业从终审中开始，其余从待签约开始 */
export const switchStartAudit = (target: string): string =>
  ['国通', '银盛', '兴业'].includes(target) ? '终审中' : '待签约';

/**
 * 「重新入网」提交后，切换通道记录按渠道展示的审核状态：
 * 国通 / 银盛 / 兴业（含自收单口径）→ 待审核，其余渠道 → 待签约。
 * 如需调整渠道映射，只需修改此处。
 */
export const REONBOARD_AUDIT_BY_CHANNEL: Record<string, string> = {
  国通: '待审核',
  银盛: '待审核',
  兴业: '待审核',
  兴业自收单: '待审核',
};

/** 重新入网提交后的审核状态（按渠道取值） */
export const switchReOnboardAudit = (target: string): string =>
  REONBOARD_AUDIT_BY_CHANNEL[target] || '待签约';

/** 「直接切换」完成后写入的切换通道记录状态（与常规审核通过一致，统一展示为「审核通过」） */
export const DIRECT_SWITCH_STATUS = '审核通过';

export type ChannelSwitchSubmitMerchant = {
  id: string;
  auditStatus: string;
  aggregatedMerchantId?: string;
  merchantName: string;
  contactPerson?: string;
  contactPhone?: string;
  signupActivity?: string;
  thirdPartyMerchantNo?: string;
};

/**
 * 提交切换通道：统一落库，进入两条链路
 * - 写入「切换通道商户」页 override（channelChangeStatus='待审核'），数据进入切换通道商户列表
 * - 生成「商户预检」记录（entryType='切换通道'），进入商户预检审核流
 * 审核通过 / 驳回后再由 approvePreCheck / rejectPreCheck 联动落地或撤销。
 */
export const routeChannelSwitchSubmit = (
  m: ChannelSwitchSubmitMerchant,
  target: string,
  operator: string,
  submitTime: string,
  activity?: string,
  submitSource?: string,
): void => {
  saveMerchantOverride({
    id: m.id,
    channelChangeStatus: '待审核',
    targetChannel: target,
    channelChangeStep: `切换中·${target}`,
    channelChangeSubmitter: operator,
    channelChangeSubmitTime: submitTime,
    channelChangeSubmitSource: submitSource || '管理后台',
    // 通道切换审核状态：切到国通/银盛/兴业从终审中开始，其余从待签约开始。
    // 写入独立字段 channelSwitchAuditStatus，专供「切换通道商户」列表展示，
    // 不覆盖 auditStatus，以免污染商户列表的「变更前通道状态」。
    channelSwitchAuditStatus: switchStartAudit(target),
  });
  appendChannelSwitchPreCheck(m, target, activity);
  // 计入 24h 发起次数（发起 + 重提累计 ≤3 次）
  recordChannelSwitchSubmit(m.id, toTimestamp(submitTime));
};

/**
 * 点击「重新入网」：生成切换通道商户记录，审核状态按渠道展示「待审核 / 待签约」，
 * 并进入常规审核流（生成商户预检记录）。
 * 返回本次写入的审核状态。
 */
export const routeReOnboardSubmit = (
  m: ChannelSwitchSubmitMerchant,
  target: string,
  operator: string,
  submitTime: string,
  activity?: string,
  submitSource?: string,
): string => {
  const auditStatus = switchReOnboardAudit(target);
  saveMerchantOverride({
    id: m.id,
    channelChangeStatus: '待审核',
    targetChannel: target,
    channelChangeStep: `切换中·${target}`,
    channelChangeSubmitter: operator,
    channelChangeSubmitTime: submitTime,
    channelChangeSubmitSource: submitSource || '管理后台',
    channelSwitchAuditStatus: auditStatus,
  });
  appendChannelSwitchPreCheck(m, target, activity);
  // 计入 24h 发起次数（发起 + 重提累计 ≤3 次）
  recordChannelSwitchSubmit(m.id, toTimestamp(submitTime));
  return auditStatus;
};

/**
 * 「直接切换」：目标通道为该商户历史已入网通道时，复用历史入网资质与子商户号，
 * 跳过资料填写 / 终审 / 待签约，立即割接生效。
 * - 生成一条状态为「审核通过」的切换通道记录（不进入审核流）
 * - 商户所属通道即刻变更为目标通道（channel 落地、通道变更状态置为「无」）
 * - 追加一条审核通过记录，供后续重新入网判定复用
 * 返回本次写入的记录状态。
 */
export const routeDirectSwitchSubmit = (
  m: ChannelSwitchSubmitMerchant,
  target: string,
  fromChannel: string,
  operator: string,
  submitTime: string,
  activity?: string,
  submitSource?: string,
): string => {
  saveMerchantOverride({
    id: m.id,
    channelChangeStatus: '待审核',
    targetChannel: target,
    channelChangeStep: `切换中·${target}`,
    channelChangeSubmitter: operator,
    channelChangeSubmitTime: submitTime,
    channelChangeSubmitSource: submitSource || '管理后台',
    channelSwitchAuditStatus: DIRECT_SWITCH_STATUS,
  });
  // 复用历史入网资质：直接落地目标通道（含活动商户联动、广播刷新）
  completeChannelSwitch(m.id, target, {
    thirdPartyMerchantNo: m.thirdPartyMerchantNo,
    activity,
    auditor: operator,
  });
  saveMerchantOverride({
    id: m.id,
    channelSwitchAuditStatus: DIRECT_SWITCH_STATUS,
    channelChangeStep: `已切换·${target}`,
  });
  appendApprovedSwitchRecord({
    merchantId: m.id,
    aggregatedMerchantId: m.aggregatedMerchantId,
    merchantName: m.merchantName,
    fromChannel,
    targetChannel: target,
    auditTime: submitTime,
  });
  // 直接切换同样属于「发起切换」，计入 24h 次数
  recordChannelSwitchSubmit(m.id, toTimestamp(submitTime));
  return DIRECT_SWITCH_STATUS;
};
