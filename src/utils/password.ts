/** 密码生成工具：团队成员密码重置、商户登录/退款密码重置共用 */

/** 默认密码（未自定义且未随机生成时使用） */
export const DEFAULT_PASSWORD = '123456';

/** 随机密码长度 */
export const RANDOM_PASSWORD_LENGTH = 12;

/** 特殊符号数量范围：1~2 个 */
const SYMBOL_MIN = 1;
const SYMBOL_MAX = 2;

/** 生成随机密码：必含大写字母、小写字母、数字各至少 1 位，特殊符号 1~2 个，并剔除易混淆字符（I/O/0/1/l） */
export function generateRandomPassword(length: number = RANDOM_PASSWORD_LENGTH): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+';
  const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)];

  // 特殊符号数量随机取 1~2 个，其余位只从字母与数字中补充
  const symbolCount = SYMBOL_MIN + Math.floor(Math.random() * (SYMBOL_MAX - SYMBOL_MIN + 1));
  const chars: string[] = [pick(upper), pick(lower), pick(digits)];
  for (let i = 0; i < symbolCount; i++) chars.push(pick(symbols));

  const alnum = upper + lower + digits;
  const total = Math.max(length, chars.length);
  while (chars.length < total) chars.push(pick(alnum));

  // Fisher-Yates 洗牌，避免字符固定在开头
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}