import type {
  RectificationRow,
  RectifyHistoryItem,
} from '../types/rectificationMerchant';

const OVERRIDES_KEY = 'dxcl_rectify_merchant_overrides_v2';
const IMPORTED_KEY = 'dxcl_rectify_merchant_imported_v2';

/** 消息通知文案：导入批量整改数据后根据聚合商户号向商户和业务人员发送消息通知 */
export const RECTIFY_NOTIFY_CONTENT = '已根据聚合商户号向商户和业务人员发送消息通知。';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function dateTimeOffset(days: number, hour = 10): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return `${formatDate(date)} ${pad(hour)}:00:00`;
}

/** 演示数据：国通接口数据（整改状态由国通接口同步）+ 其他通道导入数据 */
const buildMockRows = (): RectificationRow[] => [
  {
    id: 'rgt-01',
    dataSource: 'api',
    aggregatedMerchantId: '8392017564839108',
    thirdPartyMerchantId: 'GT8800000108',
    merchantName: '郑州市金水区优鲜生活超市',
    channel: '国通',
    problemType: '交易金额与经营规模不符',
    rectifyContent: '请说明近 30 日大额交易资金来源及交易背景，并补充相关经营材料。',
    rectifyStatus: '未整改',
    issueDate: dateOffset(-5),
    expireTime: dateOffset(15),
    approveTime: '',
    history: [],
  },
  {
    id: 'rgt-02',
    dataSource: 'api',
    aggregatedMerchantId: '8392017564839109',
    thirdPartyMerchantId: 'GT8800000109',
    merchantName: '洛阳市涧西区盛世家电城',
    channel: '国通',
    problemType: '短时间内高频大额交易',
    rectifyContent: '已通过基本信息变更提交国通，补充法人身份证、营业执照及交易凭证。',
    rectifyStatus: '已整改',
    issueDate: dateOffset(-8),
    expireTime: dateOffset(8),
    approveTime: dateTimeOffset(-1, 14),
    history: [
      { time: dateTimeOffset(-2, 10), operator: '管理后台', action: '基本信息变更提交国通', content: '已通过基本信息变更提交国通。' },
      { time: dateTimeOffset(-1, 14), operator: '国通接口', action: '整改状态同步', content: '国通更新整改状态为已整改。' },
    ],
  },
  {
    id: 'rgt-03',
    dataSource: 'api',
    aggregatedMerchantId: '8392017564839110',
    thirdPartyMerchantId: 'GT8800000110',
    merchantName: '开封市龙亭区古城清真糕点坊',
    channel: '国通',
    problemType: '交易 IP 归属地异常',
    rectifyContent: '已核实交易为店员异地协助收款，已补充门店经营场景及交易凭证。',
    rectifyStatus: '未整改',
    issueDate: dateOffset(-3),
    expireTime: dateOffset(6),
    approveTime: '',
    history: [],
  },
  {
    id: 'rgt-04',
    dataSource: 'api',
    aggregatedMerchantId: '8392017564839111',
    thirdPartyMerchantId: 'GT8800000111',
    merchantName: '南阳市卧龙区兴盛五金商行',
    channel: '国通',
    problemType: '商户经营类目与实际交易不符',
    rectifyContent: '请说明实际经营商品与登记类目差异，并补充经营场所照片。',
    rectifyStatus: '未整改',
    issueDate: dateOffset(-10),
    expireTime: dateOffset(5),
    approveTime: '',
    history: [],
  },
  {
    id: 'rimp-01',
    dataSource: 'import',
    aggregatedMerchantId: '8374609756097560',
    thirdPartyMerchantId: '800000009',
    merchantName: '西安大唐文化旅游有限公司',
    channel: '乐刷',
    problemType: '风控整改',
    rectifyContent: '请补充经营场所照片及近期交易说明。',
    rectifyStatus: '未整改',
    issueDate: dateOffset(-3),
    expireTime: dateOffset(18),
    approveTime: '',
    history: [],
  },
  {
    id: 'rimp-02',
    dataSource: 'import',
    aggregatedMerchantId: '6574839201657483',
    thirdPartyMerchantId: '800000018',
    merchantName: '沈阳东北重工机械有限公司',
    channel: '富友',
    problemType: '风控整改',
    rectifyContent: '已补充交易合同、收款凭证及经营场所说明。',
    rectifyStatus: '未整改',
    issueDate: dateOffset(-4),
    expireTime: dateOffset(12),
    approveTime: '',
    history: [],
  },
  {
    id: 'rimp-03',
    dataSource: 'import',
    aggregatedMerchantId: '3849201761384920',
    thirdPartyMerchantId: '800000054',
    merchantName: '汕头经济特区贸易公司',
    channel: '拉卡拉',
    problemType: '风控整改',
    rectifyContent: '已补充交易背景说明及经营场所照片。',
    rectifyStatus: '已整改',
    issueDate: dateOffset(-6),
    expireTime: dateOffset(6),
    approveTime: dateTimeOffset(-2, 10),
    history: [
      { time: dateTimeOffset(-2, 10), operator: '系统管理员', action: '标记审核通过', content: '其他渠道线下整改完成，标记审核通过。' },
    ],
  },
];

function readOverrides(): Record<string, Partial<RectificationRow>> {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOverrides(overrides: Record<string, Partial<RectificationRow>>): void {
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // 忽略本地存储异常（演示环境）
  }
}

function readImportedRows(): RectificationRow[] {
  try {
    const raw = localStorage.getItem(IMPORTED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeImportedRows(rows: RectificationRow[]): void {
  try {
    localStorage.setItem(IMPORTED_KEY, JSON.stringify(rows));
  } catch {
    // 忽略本地存储异常（演示环境）
  }
}

function withNotifyHistory(row: RectificationRow): RectificationRow {
  const history = row.history || [];
  if (history.some((item) => item.action === '发送整改通知')) return { ...row, history };
  const notifyItem: RectifyHistoryItem = {
    time: row.issueDate || '',
    operator: '系统',
    action: '发送整改通知',
    content: RECTIFY_NOTIFY_CONTENT,
  };
  return { ...row, history: [notifyItem, ...history] };
}

/** 读取列表（演示数据 + 导入数据 + 本地覆盖） */
export function readRectificationRows(): RectificationRow[] {
  const overrides = readOverrides();
  const imported = readImportedRows();
  return [...buildMockRows(), ...imported].map((row) =>
    withNotifyHistory({ ...row, ...(overrides[row.id] || {}) }),
  );
}

/** 更新单条记录 */
export function updateRectificationRow(id: string, patch: Partial<RectificationRow>): void {
  const overrides = readOverrides();
  overrides[id] = { ...(overrides[id] || {}), ...patch };
  writeOverrides(overrides);
}

/** 批量更新记录 */
export function updateRectificationRows(updates: { id: string; patch: Partial<RectificationRow> }[]): void {
  if (updates.length === 0) return;
  const overrides = readOverrides();
  updates.forEach(({ id, patch }) => {
    overrides[id] = { ...(overrides[id] || {}), ...patch };
  });
  writeOverrides(overrides);
}

/** 追加导入数据 */
export function appendRectificationRows(rows: RectificationRow[]): void {
  if (rows.length === 0) return;
  const imported = readImportedRows();
  writeImportedRows([...imported, ...rows]);
}

/** 计算剩余日期展示文案 */
export function resolveRemainingDays(expireTime: string): string {
  if (!expireTime || expireTime === '—') return '—';
  const raw = expireTime.trim();
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw} 23:59:59` : raw.replace(/-/g, '/');
  const end = new Date(dateOnly);
  if (Number.isNaN(end.getTime())) return '—';
  const diffMs = end.getTime() - Date.now();
  const days = Math.ceil(diffMs / 86400000);
  if (days > 0) return `剩余 ${days} 天`;
  if (days === 0) return '今日到期';
  return `已逾期 ${Math.abs(days)} 天`;
}
