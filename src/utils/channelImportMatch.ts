import type { Merchant } from '../pages/Merchant/MerchantList';

/** 商户在某一通道下的入网资料 */
export interface ChannelEnrollment {
  channel: string;
  thirdPartyMerchantId: string;
  aggregatedMerchantId: string;
}

/** 演示商户池商户 id 前缀（校验时并入系统商户一起比对） */
export const DEMO_MERCHANT_ID_PREFIX = 'CHDEMO-';

function demoMerchant(id: string, merchantName: string, channel: string, thirdPartyMerchantId: string, aggregatedMerchantId: string, extra: Partial<Merchant> = {}): Merchant {
  return {
    id: `${DEMO_MERCHANT_ID_PREFIX}${id}`,
    createTime: '2026-06-01 09:00:00',
    merchantName,
    operatingName: merchantName,
    contactPerson: '联系人',
    contactPhone: '13900000000',
    aggregatedMerchantId,
    merchantNature: '企业',
    accountType: '对公',
    duoxinbaoAccount: '13900000000',
    channel,
    auditStatus: '审核通过',
    thirdPartyMerchantId,
    merchantStatus: '正常',
    transactionStatus: '开启',
    onboardingTime: '2026-06-01 10:00:00',
    wechatPush: '绑定',
    teamName: '华南运营中心',
    salesPerson: '演示业务员',
    legalPerson: '演示法人',
    ...extra,
  };
}

/**
 * 演示商户池：覆盖当前通道匹配、历史通道匹配、各类前提异常。
 * 三方商户号与聚合商户号统一使用 90 / 99 专属号段，避免与系统真实商户撞号导致无法唯一定位。
 */
export const CHANNEL_DEMO_MERCHANTS: Merchant[] = [
  demoMerchant('JIA', '三亚亚热旅游开发公司', '国通', '900000071', '9918273645000071', {
    devices: [{ qrCodeId: 'DJ0001', sn: 'SN20260601001', type: '碰一下云音箱' }],
  }),
  demoMerchant('YI', '敦煌丝路文旅公司', '银盛', '900000032', '9926355774000032'),
  // 切换中：当前通道为 A 通道、只有 A 的三方商户号，正在切换 B 通道流程中
  demoMerchant('SWITCH', '演示切换通道中的商户', 'A通道', '900000090', '9990000000000090', {
    channelChangeStatus: '待审核',
    targetChannel: 'B通道',
    channelChangeStep: '切换中·B通道',
  }),
  demoMerchant('DING', '三亚湾海鲜大排档', '国通', '900000051', '9955221188990051'),
  demoMerchant('GENG', '南宁青秀米粉店', '拉卡拉', '900000055', '9988774411220055'),
  demoMerchant('XIN', '厦门鹭岛海产公司', '兴业自收单', '900000041', '9966442288550041'),
  demoMerchant('WUER', '佛山顺德家电贸易公司', '拉卡拉', '900000029', '9933557788990029'),
  demoMerchant('REN', '海口椰风贸易公司', '易生', '900000045', '9944778855220045', { transactionStatus: '关停' }),
  demoMerchant('GUI1', '长沙星沙餐饮管理有限公司', '国通', '900000061', '9911223344550061'),
  demoMerchant('GUI2', '长沙星沙餐饮管理有限公司', '易生', '900000062', '9922334455660062'),
  demoMerchant('K', '西夏文旅演示已清除商户', '国通', '900000077', '9977889900110077', { merchantStatus: '已清除' }),
];

/**
 * 各商户已入网的历史通道资料（当前通道取商户主记录，不在此重复配置）。
 * 聚合商户号是商户级标识，不随通道变化，同一商户的所有通道资料都使用同一个聚合商户号。
 */
export const CHANNEL_DEMO_ENROLLMENTS: Record<string, ChannelEnrollment[]> = {
  [`${DEMO_MERCHANT_ID_PREFIX}JIA`]: [
    { channel: '易生', thirdPartyMerchantId: '900000001', aggregatedMerchantId: '9918273645000071' },
    { channel: '拉卡拉', thirdPartyMerchantId: '900000027', aggregatedMerchantId: '9918273645000071' },
  ],
  [`${DEMO_MERCHANT_ID_PREFIX}YI`]: [
    { channel: '易生', thirdPartyMerchantId: '900000002', aggregatedMerchantId: '9926355774000032' },
    { channel: '拉卡拉', thirdPartyMerchantId: '900000028', aggregatedMerchantId: '9926355774000032' },
  ],
  [`${DEMO_MERCHANT_ID_PREFIX}GENG`]: [
    { channel: '易生', thirdPartyMerchantId: '900000094', aggregatedMerchantId: '9988774411220055' },
  ],
  [`${DEMO_MERCHANT_ID_PREFIX}WUER`]: [
    { channel: '易生', thirdPartyMerchantId: '900000093', aggregatedMerchantId: '9933557788990029' },
  ],
};

/** 并入演示商户池（已存在的 id 不重复加入） */
export function withDemoMerchants(merchants: Merchant[]): Merchant[] {
  const existing = new Set(merchants.map((m) => m.id));
  return [...merchants, ...CHANNEL_DEMO_MERCHANTS.filter((m) => !existing.has(m.id))];
}

/** 商户的所有入网通道资料：当前使用通道 + 历史入网通道 */
export function getEnrollments(m: Merchant): ChannelEnrollment[] {
  const current: ChannelEnrollment = {
    channel: m.channel || '—',
    thirdPartyMerchantId: m.thirdPartyMerchantId || '',
    aggregatedMerchantId: m.aggregatedMerchantId || '',
  };
  const historical = (CHANNEL_DEMO_ENROLLMENTS[m.id] || []).filter((e) => e.channel !== current.channel);
  return [current, ...historical];
}

export type ImportRegion = 'matched' | 'manual' | 'abnormal';

export interface ImportMatchResult {
  region: ImportRegion;
  matchedMerchant?: Merchant;
  /** 异常原因（多条叠加） */
  abnormalReasons: string[];
  /** 「匹配导入信息的通道」列：导入三方商户号命中的唯一通道（各通道三方商户号标准不同，不会命中多个） */
  matchedImportChannels: string[];
  /** 「商户当前使用通道」列：仅在三方商户号或聚合商户号命中、定位到商户时有值 */
  currentChannel: string;
  /** 「所属团队」列 */
  teamName: string;
  /** 匹配到多个商户时，每个商户的展示信息（拆成多行，每行显示该商户的通道与团队） */
  multiMatches?: Array<{
    label: string;
    /** 完整异常原因，标明通过哪个字段匹配到多个商户 */
    reason: string;
    matchedImportChannel: string;
    currentChannel: string;
    teamName: string;
  }>;
}

/** 比对字段开关：清除三方商户号必填、聚合商户号选填；关停按上传的三方商户号 / 聚合商户号类型 */
export interface CompareFields {
  third: boolean;
  agg: boolean;
}

export interface MatchImportContext {
  allMerchants: Merchant[];
  /** 商户前提类异常（已清除 / 切换通道中 / 待审核申请 / 交易已关停 等），由调用方提供 */
  merchantIssues: (m: Merchant) => string[];
}

const norm = (v?: string) => (v || '').trim().toLowerCase();

/**
 * 批量导入通用匹配。核心口径：
 * 1) 三方商户号是通道级标识（各通道标准不同，一个三方商户号只命中一条通道）；
 *    聚合商户号是商户级标识（同一商户的所有通道共用，不随通道变化）；
 * 2) 三方商户号或聚合商户号命中是定位商户的依据；两者都不命中时不显示任何商户信息；
 * 3) 命中多个商户时把每个商户名都列出；命中后才有「商户当前使用通道」。
 */
export function matchImportRow(
  row: { 商户名称: string; 三方商户号: string; 聚合商户号: string },
  ctx: MatchImportContext,
  compare: CompareFields,
  requiredIssues: string[],
): ImportMatchResult {
  const name = row.商户名称.trim();
  const third = row.三方商户号.trim();
  const agg = row.聚合商户号.trim();

  const empty = (reasons: string[]): ImportMatchResult => ({
    region: 'abnormal',
    abnormalReasons: reasons,
    matchedImportChannels: [],
    currentChannel: '—',
    teamName: '—',
  });
  const labelOf = (m: Merchant) => {
    const name = m.merchantName || m.id;
    const no = m.thirdPartyMerchantId || m.aggregatedMerchantId;
    return no ? `${name}（${no}）` : name;
  };
  /** 拆行后每行展示该商户自身的匹配通道、当前通道与团队 */
  const buildMultiMatch = (m: Merchant, hit: ChannelEnrollment | undefined, source: '商户名称' | '三方商户号' | '聚合商户号') => {
    const current = getEnrollments(m)[0];
    const no = m.thirdPartyMerchantId || m.aggregatedMerchantId;
    const noType = m.thirdPartyMerchantId ? '三方商户号' : '聚合商户号';
    // 名称命中时名称与导入行一致，冒号后只列三方商户号或聚合商户号的具体值即可区分
    const label = source === '商户名称' ? (no ? `${noType} ${no}` : m.id) : labelOf(m);
    return {
      label,
      reason: `通过${source}匹配到多个商户：${label}`,
      matchedImportChannel: (hit || current)?.channel || '—',
      currentChannel: current?.channel || '—',
      teamName: m.teamName || '—',
    };
  };

  // 必填缺失不提前返回：仍尝试用三方商户号或聚合商户号定位商户，命中则带上通道信息，仅异常原因用必填缺失
  const reasonOf = (reasons: string[]): string[] => (requiredIssues.length > 0 ? requiredIssues : reasons);

  // 三方商户号命中：逐通道比对，定位到具体通道
  type ThirdHit = { merchant: Merchant; channel: ChannelEnrollment };
  const thirdHits: ThirdHit[] = [];
  // 聚合商户号命中：按商户级比对（商户主记录的聚合商户号，所有通道共用）
  const aggHits: Merchant[] = [];
  ctx.allMerchants.forEach((m) => {
    getEnrollments(m).forEach((e) => {
      if (third && norm(e.thirdPartyMerchantId) === norm(third)) thirdHits.push({ merchant: m, channel: e });
    });
    if (agg && norm(m.aggregatedMerchantId) === norm(agg)) aggHits.push(m);
  });

  // 合并所有命中的商户（去重）
  const merchants = Array.from(
    new Map([...thirdHits.map((h) => [h.merchant.id, h.merchant]), ...aggHits.map((m) => [m.id, m])] as [string, Merchant][]).values(),
  );
  if (merchants.length === 0) {
    const nameMatched = ctx.allMerchants.filter((m) => norm(m.merchantName) === norm(name));
    if (nameMatched.length > 1) {
      return { ...empty([]), abnormalReasons: reasonOf([]), multiMatches: nameMatched.map((m) => buildMultiMatch(m, undefined, '商户名称')) };
    }
    if (nameMatched.length === 1) return empty(reasonOf(['导入信息与所有入网通道均不匹配']));
    return empty(reasonOf(['系统内未找到匹配商户']));
  }
  if (merchants.length > 1) {
    return {
      ...empty([]),
      abnormalReasons: requiredIssues.length > 0 ? requiredIssues : [],
      multiMatches: merchants.map((m) =>
        buildMultiMatch(
          m,
          thirdHits.find((h) => h.merchant.id === m.id)?.channel,
          thirdHits.some((h) => h.merchant.id === m.id) ? '三方商户号' : '聚合商户号',
        ),
      ),
    };
  }

  const best = merchants[0];
  const current = getEnrollments(best)[0];
  // 匹配通道：三方商户号命中的通道（三方商户号是通道级标识）
  const thirdHit = thirdHits.find((h) => h.merchant.id === best.id);
  const matchedChannel = thirdHit?.channel || current;
  const base: Pick<ImportMatchResult, 'matchedMerchant' | 'currentChannel' | 'teamName' | 'matchedImportChannels'> = {
    matchedMerchant: best,
    currentChannel: current.channel || '—',
    teamName: best.teamName || '—',
    matchedImportChannels: [matchedChannel.channel],
  };

  // 必填缺失但三方商户号或聚合商户号命中：显示通道信息，异常原因为必填缺失
  if (requiredIssues.length > 0) return { ...base, region: 'abnormal', abnormalReasons: requiredIssues };

  // 前提异常 / 名称不符：三方商户号或聚合商户号已命中，通道两列都保留
  const issues = [...ctx.merchantIssues(best)];
  if (norm(best.merchantName) !== norm(name)) issues.push('商户名称不符');
  if (issues.length > 0) return { ...base, region: 'abnormal', abnormalReasons: issues };

  // 未要求填写的三方商户号 / 聚合商户号不参与校验（关停的两者为二选一）
  const thirdMatched = !compare.third || !!thirdHit;
  const aggMatched = !compare.agg || !agg || norm(best.aggregatedMerchantId) === norm(agg);

  if (thirdMatched && aggMatched) {
    if (matchedChannel.channel === current.channel) return { ...base, region: 'matched', abnormalReasons: [] };
    return { ...base, region: 'manual', abnormalReasons: [] };
  }

  // 部分匹配：明确说明是三方商户号还是聚合商户号不符
  const reasons: string[] = [];
  if (!thirdMatched) reasons.push('当前使用通道中未匹配成功，历史使用通道三方商户号不符');
  if (!aggMatched) reasons.push('当前使用通道中未匹配成功，历史使用通道聚合商户号不符');
  return { ...base, region: 'abnormal', abnormalReasons: reasons };
}

/** 导入行去重：整行完全相同的只保留一条，记录重复条数用于各处备注 */
export interface DedupeResult<T> {
  rows: T[];
  duplicateCounts: Record<number, number>;
}

export function dedupeImportRows<T extends Record<string, string>>(rows: T[], keyOf: (row: T) => string): DedupeResult<T> {
  const rowsOut: T[] = [];
  const duplicateCounts: Record<number, number> = {};
  const seen = new Map<string, number>();
  rows.forEach((row) => {
    const key = keyOf(row);
    const existingIdx = seen.get(key);
    if (existingIdx === undefined) {
      seen.set(key, rowsOut.length);
      duplicateCounts[rowsOut.length] = 1;
      rowsOut.push(row);
    } else {
      duplicateCounts[existingIdx] = (duplicateCounts[existingIdx] || 1) + 1;
    }
  });
  return { rows: rowsOut, duplicateCounts };
}
