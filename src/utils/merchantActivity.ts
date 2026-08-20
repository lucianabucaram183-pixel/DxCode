/** 报名银行活动候选值（与商户详情页展示口径保持一致） */
export const BANK_ACTIVITIES = [
  '中原银行活动',
  '民生南京分行活动',
  '招商银行活动',
  '工商银行活动',
  '兴业银行郑州分行',
  '兴业银行西安分行',
] as const;

/**
 * 获取商户「报名银行活动」：
 * 优先取商户自身的 signupActivity；缺失时按商户 id 取模兜底（与详情页展示逻辑一致）。
 */
export function getMerchantSignupActivity(merchant: { id?: string; signupActivity?: string }): string {
  if (merchant.signupActivity) return merchant.signupActivity;
  const idx = parseInt(merchant.id ?? '', 10);
  if (Number.isNaN(idx)) return '';
  return BANK_ACTIVITIES[idx % BANK_ACTIVITIES.length];
}
