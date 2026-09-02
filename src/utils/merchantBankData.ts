/** 兴业通道入网校验 —— 银行侧数据源（郑州分行 / 总行） */
export interface CompareData {
  merchantName: string;
  operatingName: string;
  thirdPartyMerchantNo: string;
  wechatSubMerchantNo: string;
  alipaySubMerchantNo: string;
  businessLicense: string;
  signupActivity: string;
}

/** 三方数据比对的字段顺序（与详情弹窗表头一致） */
export const VERIFY_FIELDS = [
  { key: 'merchantName', label: '商户名称' },
  { key: 'operatingName', label: '经营名称' },
  { key: 'thirdPartyMerchantNo', label: '三方商户号' },
  { key: 'wechatSubMerchantNo', label: '微信子商户号' },
  { key: 'alipaySubMerchantNo', label: '支付宝子商户号' },
  { key: 'businessLicense', label: '统一社会信用代码' },
  { key: 'signupActivity', label: '报名银行活动' },
] as const;

/**
 * 基于统一社会信用代码确定性派生银行侧数据。
 * 通过 hash 让「商户名称」「三方商户号」两个字段各自独立地有时一致、有时不一致，
 * 从而异常类型可分为：仅商户名称、仅三方商户号、或全部（两项都不一致）。
 */
function derive(code: string, salt: string): CompareData {
  const safeCode = String(code || '9100000000000000').trim() || '9100000000000000';
  const h = [...safeCode].reduce((a, c) => a + c.charCodeAt(0), 0);
  const pick = (arr: string[]) => arr[h % arr.length];
  const baseName = `${pick(['海南', '广西', '广东', '福建'])}${pick(['农副', '旅游', '科技', '贸易'])}公司`;
  const baseNo = `8${String(h).padStart(9, '0')}`;
  // 商户名称：h%2 时郑分与总行一致（不带区分后缀），否则不一致
  const nameDiff = h % 2 !== 0;
  // 三方商户号：h%3===0 时郑分与总行一致，否则不一致
  const noDiff = h % 3 !== 0;
  const nameTag = nameDiff ? (salt === 'ZZ' ? '（郑分）' : '（总行）') : '';
  const noTag = noDiff ? salt : '';
  return {
    merchantName: `${baseName}${nameTag}`,
    operatingName: `经营${salt}`,
    thirdPartyMerchantNo: `${baseNo}${noTag}`,
    wechatSubMerchantNo: `wx${String(h * 7).slice(0, 10)}${salt}`,
    alipaySubMerchantNo: `2088${String(h * 3).slice(0, 12)}${salt}`,
    businessLicense: safeCode,
    signupActivity: pick(['兴业银行郑州分行', '兴业银行西安分行']),
  };
}

/** 兴业银行郑州分行数据（简称 兴业郑分） */
export function getZhengzhouBankData(code: string): CompareData {
  return derive(code, 'ZZ');
}

/** 兴业银行总行数据（简称 兴业总行）
 *
 * 说明：实际业务中约 90% 的商户在总行侧查询不到对应记录（依据三方商户号调取时无匹配），
 * 此处通过 hash 模拟该比例：h % 10 < 9 时返回 null 表示「查不到」。
 * 真实环境应替换为兴业银行总行的实际 API 调用。
 */
export function getHeadOfficeBankData(code: string): CompareData | null {
  const safeCode = String(code || '9100000000000000').trim() || '9100000000000000';
  const h = [...safeCode].reduce((a, c) => a + c.charCodeAt(0), 0);
  // 约 90% 场景下总行查不到该商户
  if (h % 10 < 9) return null;
  return derive(code, 'HO');
}
