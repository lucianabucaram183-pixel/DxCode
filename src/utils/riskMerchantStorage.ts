import {
  RISK_AUDIT_STATUS_LABELS,
  RISK_MEASURE_LABELS,
  type RiskAbnormalOrder,
  type RiskMerchantRow,
  type RiskSurveyHistoryItem,
} from '../types/riskMerchant';

const OVERRIDES_KEY = 'dxcl_risk_merchant_overrides_v3';
const IMPORTED_KEY = 'dxcl_risk_merchant_imported_v3';

/** 整改通知发送文案：导入数据与接口数据均触发向展业端、商户端发送整改通知 */
export const RISK_NOTIFY_CONTENT = '已向展业端（多鑫创联）和商户端（哆鑫宝）发送整改通知。';

/** 演示数据：国通「风险商户调查列表」+ 银盛风险商户信息通知 + 其他通道导入数据 */
const MOCK_ROWS: RiskMerchantRow[] = [
  {
    id: 'gt-01',
    dataSource: 'api',
    custId: 'G8800000101',
    aggregatedMerchantId: '8392017564839101',
    thirdPartyMerchantId: 'GT8800000101',
    merchantName: '郑州市金水区优鲜生活超市',
    channel: '国通',
    surveyId: 'GT-DC20260918-001',
    surveyType: '1',
    surveyReason: '交易金额与经营规模不符',
    auditStatus: '1',
    issueTime: '2026-09-18 09:30:00',
    expireTime: '2026-10-18',
    approveTime: '',
    measures: ['1'],
    surveyDate: '2026-09-18',
    reasonDetail:
      '该商户近 30 日多笔交易单笔金额超过 5 万元，与其门店经营规模及行业特征明显不符，请说明资金来源及交易背景，并补充相关材料。',
    measuresAfterPass: '限制交易',
    needIdCard: '1',
    needScene: '1',
    needLicense: '1',
    needTradeProof: '1',
    fileUrl1: 'risk/2026/09/GT-DC20260918-001/附件一-风险调查函.pdf',
    fileUrl2: 'risk/2026/09/GT-DC20260918-001/附件二-交易明细清单.pdf',
    fileUrl3: 'risk/2026/09/GT-DC20260918-001/附件三-经营场所照片.zip',
    flowNum: 23,
    history: [],
  },
  {
    id: 'gt-02',
    dataSource: 'api',
    custId: 'G8800000102',
    aggregatedMerchantId: '8392017564839102',
    thirdPartyMerchantId: 'GT8800000102',
    merchantName: '洛阳市涧西区盛世家电城',
    channel: '国通',
    surveyId: 'GT-DC20260919-002',
    surveyType: '1',
    surveyReason: '短时间内高频大额交易',
    auditStatus: '2',
    auditStatusDesc: '',
    issueTime: '2026-09-19 14:05:00',
    expireTime: '2026-10-19',
    approveTime: '',
    rectifyTime: '2026-09-20 10:12:00',
    rectifySubmitter: '商户端（哆鑫宝）',
    rectifyContent: '已补充法人身份证、营业执照及交易凭证，交易均来自线下家电团购客户，详见附件说明。',
    measures: ['2'],
    measuresDesc: '冻结资金',
    surveyDate: '2026-09-19',
    reasonDetail: '该商户 7 日内出现多笔整数金额交易，且交易时间集中于非营业时段，请说明实际经营情况。',
    measuresAfterPass: '冻结资金',
    needIdCard: '1',
    needScene: '0',
    needLicense: '1',
    needTradeProof: '1',
    fileUrl1: 'risk/2026/09/GT-DC20260919-002/附件一-风险调查函.pdf',
    flowNum: 5,
    handleRemark: '已补充法人身份证、营业执照及交易凭证，交易均来自线下家电团购客户，详见附件说明。',
    handleMaterials: {
      idCard: ['法人身份证正反面.jpg'],
      license: ['营业执照副本.jpg'],
      tradeProof: ['团购合同及收款凭证.pdf'],
    },
    history: [
      { time: '2026-09-20 10:12:00', operator: '商户端（哆鑫宝）', action: '提交整改', content: '已补充法人身份证、营业执照及交易凭证。' },
      { time: '2026-09-20 10:13:00', operator: '系统管理员', action: '提交审核', content: '提交至通道方审核。' },
    ],
  },
  {
    id: 'gt-03',
    dataSource: 'api',
    custId: 'G8800000103',
    aggregatedMerchantId: '8392017564839103',
    thirdPartyMerchantId: 'GT8800000103',
    merchantName: '开封市龙亭区古城清真糕点坊',
    channel: '国通',
    surveyId: 'GT-DC20260920-003',
    surveyType: '1',
    surveyReason: '交易 IP 归宿地异常',
    auditStatus: '4',
    auditStatusDesc: '',
    issueTime: '2026-09-20 08:40:00',
    expireTime: '2026-10-20',
    approveTime: '',
    measures: ['1', '3'],
    surveyDate: '2026-09-20',
    reasonDetail: '该商户多笔交易的 IP 归宿地与经营地址不一致，请说明原因并补充证件及场景照片。',
    measuresAfterPass: '限制交易、暂停结算',
    needIdCard: '1',
    needScene: '1',
    needLicense: '1',
    needTradeProof: '1',
    fileUrl1: 'risk/2026/09/GT-DC20260920-003/附件一-风险调查函.pdf',
    fileUrl2: 'risk/2026/09/GT-DC20260920-003/附件二-异常订单清单.pdf',
    rejectReasons: [
      '材料不清晰，无法辨认证件信息，请重新上传。',
      '证件照需与入网预留法人证件一致，请核对后重新提交。',
    ],
    flowNum: 3,
    history: [
      { time: '2026-09-21 09:20:00', operator: '商户端（哆鑫宝）', action: '提交整改', content: '已上传证件照、经营场景照及交易凭证。' },
      { time: '2026-09-22 15:02:00', operator: '通道方（国通）', action: '审核驳回', content: '证件照需与入网预留法人证件一致，请核对后重新提交。' },
    ],
  },
  {
    id: 'gt-04',
    dataSource: 'api',
    custId: 'G8800000104',
    aggregatedMerchantId: '8392017564839104',
    thirdPartyMerchantId: 'GT8800000104',
    merchantName: '南阳市卧龙区兴盛五金商行',
    channel: '国通',
    surveyId: 'GT-DC20260910-004',
    surveyType: '1',
    surveyReason: '商户经营类目与实际交易不符',
    auditStatus: '3',
    auditStatusDesc: '',
    issueTime: '2026-09-10 10:00:00',
    expireTime: '2026-10-10',
    approveTime: '2026-09-12 16:20:00',
    rectifyTime: '2026-09-11 11:30:00',
    rectifySubmitter: '展业端（多鑫创联）',
    rectifyContent: '已补充说明及经营场所照片。',
    measures: ['1'],
    measuresDesc: '限制交易',
    disposalMeasures: '清退处理',
    surveyDate: '2026-09-10',
    reasonDetail: '该商户实际交易商品与入网登记经营类目差异较大，存在合规风险。',
    measuresAfterPass: '暂停服务',
    needIdCard: '1',
    needScene: '1',
    needLicense: '0',
    needTradeProof: '0',
    fileUrl1: 'risk/2026/09/GT-DC20260910-004/附件一-风险调查函.pdf',
    fileUrl2: 'risk/2026/09/GT-DC20260910-004/附件二-经营类目核验说明.pdf',
    flowNum: 8,
    handleRemark: '已补充说明及经营场所照片。',
    handleMaterials: { idCard: ['法人身份证.jpg'], scene: ['经营场所照.jpg'] },
    history: [
      { time: '2026-09-11 11:30:00', operator: '展业端（多鑫创联）', action: '提交整改', content: '已补充说明及经营场所照片。' },
      { time: '2026-09-12 16:20:00', operator: '通道方（国通）', action: '三方审核通过', content: '处置措施：清退处理。' },
    ],
  },
  {
    id: 'gt-05',
    dataSource: 'api',
    custId: 'G8800000105',
    aggregatedMerchantId: '8392017564839105',
    thirdPartyMerchantId: 'GT8800000105',
    merchantName: '信阳市浉河区老街茶行',
    channel: '国通',
    surveyId: 'GT-TZ20260915-005',
    surveyType: '2',
    surveyReason: '风险等级提示通知',
    auditStatus: '5',
    auditStatusDesc: '',
    issueTime: '2026-09-15 09:00:00',
    expireTime: '—',
    approveTime: '',
    surveyDate: '2026-09-15',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    notifyContent:
      '近期监测到该商户所在区域出现集中异常交易投诉，请加强风险识别与合规经营，妥善处理消费者投诉。本通知无需提交材料。',
    flowNum: 0,
    history: [{ time: '2026-09-15 09:00:00', operator: '通道方（国通）', action: '下发通知', content: '风险等级提示通知。' }],
  },
  {
    id: 'gt-06',
    dataSource: 'api',
    custId: 'G8800000106',
    aggregatedMerchantId: '8392017564839106',
    thirdPartyMerchantId: 'GT8800000106',
    merchantName: '焦作市解放区康健药房',
    channel: '国通',
    surveyId: 'GT-DC20260828-006',
    surveyType: '1',
    surveyReason: '疑似非本人交易',
    auditStatus: '6',
    auditStatusDesc: '调查删除',
    issueTime: '2026-08-28 11:20:00',
    expireTime: '2026-09-28',
    approveTime: '',
    measures: ['4'],
    surveyDate: '2026-08-28',
    reasonDetail: '商户被投诉存在非本人交易情形，已立案调查。',
    measuresAfterPass: '暂停服务',
    needIdCard: '1',
    needScene: '1',
    needLicense: '1',
    needTradeProof: '1',
    flowNum: 0,
    history: [
      { time: '2026-08-29 10:00:00', operator: '商户端（哆鑫宝）', action: '提交整改', content: '已说明交易为本人消费并补充凭证。' },
      { time: '2026-09-01 09:00:00', operator: '通道方（国通）', action: '调查删除', content: '经核实投诉不成立，调查单已删除。' },
    ],
  },
  {
    id: 'ys-01',
    dataSource: 'api',
    custId: 'Y8800000201',
    aggregatedMerchantId: '9182736452918301',
    thirdPartyMerchantId: 'YS8800000201',
    merchantName: '武汉市江汉区实惠家超市',
    channel: '银盛',
    surveyId: '',
    surveyType: '',
    surveyReason: '微信—短时间内异地多笔收款，请说明原因；支付宝—交易金额与经营规模不符，请补充交易凭证',
    auditStatus: '1',
    issueTime: '2026-09-22 09:15:00',
    expireTime: '',
    approveTime: '',
    surveyDate: '',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    flowNum: 0,
    history: [],
  },
  {
    id: 'ys-02',
    dataSource: 'api',
    custId: 'Y8800000202',
    aggregatedMerchantId: '9182736452918302',
    thirdPartyMerchantId: 'YS8800000202',
    merchantName: '武汉市洪山区鑫源便利店',
    channel: '银盛',
    surveyId: '',
    surveyType: '',
    surveyReason: '微信—经营类目与实际交易不符，请核查；支付宝—存在异常退款行为提示',
    auditStatus: '1',
    issueTime: '2026-09-08 16:40:00',
    expireTime: '',
    approveTime: '',
    surveyDate: '',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    flowNum: 0,
    history: [],
  },
  {
    id: 'imp-01',
    dataSource: 'import',
    custId: '8374609756097560',
    aggregatedMerchantId: '8374609756097560',
    thirdPartyMerchantId: '800000009',
    merchantName: '西安大唐文化旅游有限公司',
    channel: '乐刷',
    surveyId: '',
    surveyType: '1',
    surveyReason: '交易金额与经营规模不符',
    auditStatus: '1',
    issueTime: '2026-09-23 10:00:00',
    expireTime: '2026-10-23',
    approveTime: '',
    surveyDate: '2026-09-23',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    flowNum: 0,
    history: [],
  },
  {
    id: 'imp-02',
    dataSource: 'import',
    custId: '6574839201657483',
    aggregatedMerchantId: '6574839201657483',
    thirdPartyMerchantId: '800000018',
    merchantName: '沈阳东北重工机械有限公司',
    channel: '富友',
    surveyId: '',
    surveyType: '2',
    surveyReason: '风险等级提示通知',
    auditStatus: '1',
    issueTime: '2026-09-24 11:00:00',
    expireTime: '2026-10-24',
    approveTime: '',
    surveyDate: '2026-09-24',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    flowNum: 0,
    history: [],
  },
  {
    id: 'imp-03',
    dataSource: 'import',
    custId: '3849201761384920',
    aggregatedMerchantId: '3849201761384920',
    thirdPartyMerchantId: '800000054',
    merchantName: '汕头经济特区贸易公司',
    channel: '拉卡拉',
    surveyId: '',
    surveyType: '1',
    surveyReason: '交易 IP 归宿地异常',
    auditStatus: '3',
    issueTime: '2026-09-02 09:00:00',
    expireTime: '2026-10-02',
    approveTime: '2026-09-05 15:30:00',
    surveyDate: '2026-09-02',
    reasonDetail: '',
    needIdCard: '0',
    needScene: '0',
    needLicense: '0',
    needTradeProof: '0',
    flowNum: 0,
    history: [],
  },
];

/** 读取本地覆盖数据（提交流程产生的状态变化） */
function readOverrides(): Record<string, Partial<RiskMerchantRow>> {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOverrides(overrides: Record<string, Partial<RiskMerchantRow>>): void {
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // 忽略本地存储异常（演示环境）
  }
}

/** 读取导入的风险商户数据 */
function readImportedRows(): RiskMerchantRow[] {
  try {
    const raw = localStorage.getItem(IMPORTED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeImportedRows(rows: RiskMerchantRow[]): void {
  try {
    localStorage.setItem(IMPORTED_KEY, JSON.stringify(rows));
  } catch {
    // 忽略本地存储异常（演示环境）
  }
}

/** 确保每条数据都带有「发送整改通知」记录（接口数据与导入数据均触发通知） */
function withNotifyHistory(row: RiskMerchantRow): RiskMerchantRow {
  const history = row.history || [];
  if (history.some((item) => item.action === '发送整改通知')) return { ...row, history };
  const notifyItem: RiskSurveyHistoryItem = {
    time: row.issueTime || '',
    operator: '系统',
    action: '发送整改通知',
    content: RISK_NOTIFY_CONTENT,
  };
  return { ...row, history: [notifyItem, ...history] };
}

/** 读取列表（演示数据 + 导入数据 + 本地覆盖） */
export function readRiskMerchantRows(): RiskMerchantRow[] {
  const overrides = readOverrides();
  const imported = readImportedRows();
  return [...MOCK_ROWS, ...imported].map((row) =>
    withNotifyHistory({ ...row, ...(overrides[row.id] || {}) }),
  );
}

/** 更新单条记录（持久化到本地） */
export function updateRiskMerchantRow(id: string, patch: Partial<RiskMerchantRow>): void {
  const overrides = readOverrides();
  overrides[id] = { ...(overrides[id] || {}), ...patch };
  writeOverrides(overrides);
}

/** 批量更新记录（持久化到本地） */
export function updateRiskMerchantRows(updates: { id: string; patch: Partial<RiskMerchantRow> }[]): void {
  if (updates.length === 0) return;
  const overrides = readOverrides();
  updates.forEach(({ id, patch }) => {
    overrides[id] = { ...(overrides[id] || {}), ...patch };
  });
  writeOverrides(overrides);
}

/** 追加导入数据 */
export function appendRiskMerchantRows(rows: RiskMerchantRow[]): void {
  if (rows.length === 0) return;
  const imported = readImportedRows();
  writeImportedRows([...imported, ...rows]);
}

/** 审核状态展示文案：优先 auditStatusDesc，为空时按枚举兜底 */
export function resolveAuditStatusText(row: RiskMerchantRow): string {
  if (!row.auditStatus) return '—';
  if (row.auditStatusDesc && row.auditStatusDesc.trim()) return row.auditStatusDesc.trim();
  return RISK_AUDIT_STATUS_LABELS[row.auditStatus] || '—';
}

/** 调查类型展示文案：1 调查 / 2 通知 */
export function resolveSurveyTypeText(row: RiskMerchantRow): string {
  if (!row.surveyType) return '—';
  return row.surveyType === '1' ? '调查' : row.surveyType === '2' ? '通知' : '—';
}

/** 限制措施展示文案：优先 measuresDesc，为空按 measures 枚举兜底；调查类型=2 不返回，显示「—」 */
export function resolveMeasuresText(row: RiskMerchantRow): string {
  if (row.surveyType === '2') return '—';
  if (row.measuresDesc && row.measuresDesc.trim()) return row.measuresDesc.trim();
  const list = (row.measures || []).map((m) => RISK_MEASURE_LABELS[m] || '').filter(Boolean);
  return list.length > 0 ? list.join('、') : '—';
}

/** 处置措施展示文案：仅审核通过后返回，其他状态显示「—」 */
export function resolveDisposalText(row: RiskMerchantRow): string {
  if (row.auditStatus !== '3') return '—';
  return row.disposalMeasures && row.disposalMeasures.trim() ? row.disposalMeasures.trim() : '—';
}

/** 调查原因拆分展示：银盛按微信 / 支付宝等场景分开，其他原值单条 */
export function getSurveyReasonItems(row: RiskMerchantRow): string[] {
  if (row.channel !== '银盛') {
    return row.surveyReason ? [row.surveyReason] : [];
  }
  return row.surveyReason
    .split(/[；;]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 调查单下发附件（fileUrl 非空项） */
export function getRiskAttachments(row: RiskMerchantRow): { label: string; fileUrl: string }[] {
  const list: { label: string; fileUrl: string }[] = [];
  if (row.fileUrl1) list.push({ label: '附件一', fileUrl: row.fileUrl1 });
  if (row.fileUrl2) list.push({ label: '附件二', fileUrl: row.fileUrl2 });
  if (row.fileUrl3) list.push({ label: '附件三', fileUrl: row.fileUrl3 });
  return list;
}

/** 金额格式化：接口单位为分 → ￥1,234.56 */
export function formatRiskMoney(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  return `￥${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** 异常流水（按 flowNum 生成演示数据；flowNum<=0 返回空数组） */
export function getRiskAbnormalOrders(row: RiskMerchantRow): RiskAbnormalOrder[] {
  if (!row.flowNum || row.flowNum <= 0) return [];
  let seed = row.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + row.flowNum * 17;
  const next = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  const orderTypes = ['消费', '消费', '退款', '消费'];
  const orders: RiskAbnormalOrder[] = [];
  for (let i = 0; i < row.flowNum; i += 1) {
    const day = 1 + Math.floor(next() * 27);
    const hour = Math.floor(next() * 24);
    const minute = Math.floor(next() * 60);
    const second = Math.floor(next() * 60);
    const money = Math.floor(100 + next() * 4_999_900);
    const account = `6222${Math.floor(next() * 90 + 10)}${Math.floor(next() * 90 + 10)}${pad(Math.floor(next() * 10000), 4)}${pad(Math.floor(next() * 10000), 4)}`;
    orders.push({
      orderNo: `GT${row.surveyId.replace(/[^0-9]/g, '').slice(-8) || '20260918'}${pad(i + 1, 6)}`,
      threeOrderNo: i % 4 === 3 ? '' : `3RD${pad(Math.floor(next() * 100000), 5)}${pad(i + 1, 4)}`,
      dealAccount: account,
      dealTime: `2026-09-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`,
      dealMoney: money,
      ipAdd: `${Math.floor(next() * 120) + 1}.${Math.floor(next() * 255)}.${Math.floor(next() * 255)}.${Math.floor(next() * 254) + 1} 广东省深圳市`,
      orderType: orderTypes[Math.floor(next() * orderTypes.length)],
    });
  }
  return orders;
}
