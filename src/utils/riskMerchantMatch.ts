import { getMerchantsForVerify } from '../pages/Merchant/MerchantList';

export interface RiskMerchantMatchInfo {
  channel: string;
  merchantName: string;
  thirdPartyMerchantId: string;
}

/** 构建「聚合商户号 -> 所属通道/商户名称/三方商户号」匹配表（与商户列表数据保持一致） */
export function buildRiskMerchantMatchMap(): Map<string, RiskMerchantMatchInfo> {
  const map = new Map<string, RiskMerchantMatchInfo>();
  getMerchantsForVerify().forEach((merchant) => {
    const id = merchant.aggregatedMerchantId?.trim();
    if (!id) return;
    map.set(id, {
      channel: merchant.channel || '—',
      merchantName: merchant.merchantName || '—',
      thirdPartyMerchantId: merchant.thirdPartyMerchantId || '—',
    });
  });
  return map;
}

/** 根据聚合商户号匹配商户信息 */
export function findRiskMerchantMatch(
  aggregatedMerchantId: string,
  map?: Map<string, RiskMerchantMatchInfo>,
): RiskMerchantMatchInfo | undefined {
  const id = aggregatedMerchantId.trim();
  if (!id) return undefined;
  return (map || buildRiskMerchantMatchMap()).get(id);
}
