import { saveMerchantOverride } from './merchantStorage';
import { appendChannelSwitchPreCheck } from './merchantPreCheckStorage';

/** 切换通道商户提交时目标通道起始审核状态：国通/银盛/兴业从终审中开始，其余从待签约开始 */
export const switchStartAudit = (target: string): string =>
  ['国通', '银盛', '兴业'].includes(target) ? '终审中' : '待签约';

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
};
