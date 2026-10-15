import * as XLSX from 'xlsx';
import type { TeamMember } from '../store/useOrgStore';

/** 导入模板文件名 */
export const TRANSFER_TEMPLATE_FILE = '批量转移导入模板.xlsx';
/** 不可转移明细导出文件名 */
export const TRANSFER_REJECT_FILE = '批量转移不可转移明细.xlsx';

/** 不可转移原因枚举 */
export type TransferRejectReason =
  | '格式错误'
  | '未匹配到成员'
  | '表格内账号重复'
  | '已离职'
  | '账户已冻结或业务已关停'
  | '已在目标上级'
  | '与来源上级不一致';

/** 表格原始行 */
export interface ParsedTransferRow {
  /** Excel 行号（便于运营定位问题） */
  rowNo: number;
  name: string;
  account: string;
}

/** 可转移行（已匹配到成员） */
export interface TransferableRow extends ParsedTransferRow {
  member: TeamMember;
  /** 名下商户数量 */
  merchantCount: number;
}

/** 不可转移行 */
export interface RejectedTransferRow extends ParsedTransferRow {
  reason: TransferRejectReason;
}

/** 校验结果 */
export interface TransferImportResult {
  /** 有效数据行数（不含表头与空行） */
  totalRows: number;
  /** 可转移行 */
  transferable: TransferableRow[];
  /** 不可转移行 */
  rejected: RejectedTransferRow[];
  /** 推导出的来源上级（取可转移成员中出现次数最多的组织） */
  sourceOrgId: string;
  sourceOrgName: string;
}

/** 表头定位：在前6 行内找到「姓名」「账号」分列的表头行（避免说明文字误判） */
const HEADER_SCAN_ROWS = 8;

/** 单元格取值：统一转成去除首尾空格的字符串 */
const cellText = (value: unknown): string => String(value ?? '').trim();

/** 在一行中定位姓名列与账号列；必须是两个不同的单元格 */
const findHeaderColumns = (row: unknown[]): { nameCol: number; accountCol: number } | null => {
  const texts = (row || []).map(cellText);
  const nameCol = texts.findIndex((t) => t.includes('姓名'));
  const accountCol = texts.findIndex((t) => t.includes('账号'));
  if (nameCol < 0 || accountCol < 0 || nameCol === accountCol) return null;
  return { nameCol, accountCol };
};

/**
 * 解析上传的Excel 文件，返回「姓名 / 账号」数据行
 * 兼容表头不在首行、空行、表头顺序颠倒、说明文字在前等情况
 */
export function parseTransferWorkbook(data: ArrayBuffer): ParsedTransferRow[] {
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    console.error('[批量转移] 上传的工作簿中没有任何工作表');
    return [];
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  let headerIndex = -1;
  let nameCol = 0;
  let accountCol = 1;
  for (let i = 0; i < Math.min(HEADER_SCAN_ROWS, matrix.length); i++) {
    const cols = findHeaderColumns(matrix[i]);
    if (cols) {
      headerIndex = i;
      nameCol = cols.nameCol;
      accountCol = cols.accountCol;
      break;
    }
  }
  if (headerIndex < 0) {
    console.error('[批量转移] 未在前 8 行内定位到「姓名 / 账号」表头');
    return [];
  }

  const rows: ParsedTransferRow[] = [];
  matrix.slice(headerIndex + 1).forEach((raw, offset) => {
    const rowNo = headerIndex + offset + 2;
    const name = cellText(raw?.[nameCol]);
    const account = cellText(raw?.[accountCol]);
    if (!name && !account) return;
    rows.push({ rowNo, name, account });
  });

  return rows;
}

/** 依据「账号优先、姓名兜底」的规则查找成员（返回 0 个=未匹配，多个=歧义） */
const findMembers = (
  row: ParsedTransferRow,
  byAccount: Map<string, TeamMember>,
  byName: Map<string, TeamMember[]>
): TeamMember[] => {
  if (row.account) {
    const byAcc = byAccount.get(row.account);
    if (byAcc) return [byAcc];
  }
  if (row.name) {
    return byName.get(row.name) || [];
  }
  return [];
};

/**
 * 逐行校验并输出「可转移 / 不可转移」双清单。
 * 规则说明：
 * 1. 先做表格式校验（姓名与账号至少有一个；匹配到的成员必须唯一）；
 * 2. 校验成员状态（在职 / 账户正常且业务未关停）；
 * 3. 以「出现次数最多的组织」推导本次转移的来源上级，不属于该上级的成员标为「与来源上级不一致」；
 * 4. 「已在目标上级」在设置目标上级后由 ViewModel 二次过滤（此处保留该原因枚举用于目标校验）。
 */
export function validateTransferRows(
  rows: ParsedTransferRow[],
  members: TeamMember[],
  merchantCountBySalesman: Map<string, number>,
  targetOrgId?: string
): TransferImportResult {
  const byAccount = new Map<string, TeamMember>();
  const byName = new Map<string, TeamMember[]>();
  members.forEach((m) => {
    if (m.account) byAccount.set(m.account, m);
    const list = byName.get(m.name) || [];
    list.push(m);
    byName.set(m.name, list);
  });

  const seenAccounts = new Set<string>();
  const seenMemberIds = new Set<string>();
  const rejected: RejectedTransferRow[] = [];
  const staged: { row: ParsedTransferRow; member: TeamMember }[] = [];

  rows.forEach((row) => {
    const push = (reason: TransferRejectReason) => rejected.push({ ...row, reason });

    if (!row.name && !row.account) {
      push('格式错误');
      return;
    }

    const matched = findMembers(row, byAccount, byName);
    if (matched.length === 0) {
      push('未匹配到成员');
      return;
    }
    if (matched.length > 1) {
      push('格式错误');
      return;
    }

    const member = matched[0];

    // 表格内同一成员重复出现（账号重复或仅姓名重复）：只处理第一次
    if (row.account) {
      if (seenAccounts.has(row.account)) {
        push('表格内账号重复');
        return;
      }
    }
    if (seenMemberIds.has(member.id)) {
      push('表格内账号重复');
      return;
    }
    if (row.account) seenAccounts.add(row.account);
    seenMemberIds.add(member.id);

    if (member.status !== '在职') {
      push('已离职');
      return;
    }
    if (member.accountStatus !== '正常' || member.businessStatus !== '活跃') {
      push('账户已冻结或业务已关停');
      return;
    }

    staged.push({ row, member });
  });

  // 以出现次数最多的组织作为本次转移的来源上级
  const orgFreq = new Map<string, number>();
  staged.forEach(({ member }) => orgFreq.set(member.orgId, (orgFreq.get(member.orgId) || 0) + 1));
  let sourceOrgId = '';
  let maxFreq = 0;
  orgFreq.forEach((freq, orgId) => {
    if (freq > maxFreq) {
      maxFreq = freq;
      sourceOrgId = orgId;
    }
  });
  const sourceMember = staged.find(({ member }) => member.orgId === sourceOrgId)?.member;
  const sourceOrgName = sourceMember?.orgName || '';

  const transferable: TransferableRow[] = [];
  staged.forEach(({ row, member }) => {
    if (sourceOrgId && member.orgId !== sourceOrgId) {
      rejected.push({ ...row, reason: '与来源上级不一致' });
      return;
    }
    if (targetOrgId && member.orgId === targetOrgId) {
      rejected.push({ ...row, reason: '已在目标上级' });
      return;
    }
    transferable.push({
      ...row,
      member,
      merchantCount: merchantCountBySalesman.get(member.name) || 0,
    });
  });

  return { totalRows: rows.length, transferable, rejected, sourceOrgId, sourceOrgName };
}

/** 演示成员 ID 前缀（便于识别与清理） */
export const DEMO_MEMBER_ID_PREFIX = 'DEMO-BT-';

/**
 * 生成演示成员：注入 2 名演示业务员到「已有成员的团队」中，
 * 使批量转移在演示数据下也能体现「一次转移多人」的效果。
 * 已存在则原样返回，重复点击不会重复注入。
 */
export function ensureDemoTransferMembers(
  members: TeamMember[],
  merchants: { salesmanName?: string }[] = []
): TeamMember[] {
  if (members.some((m) => m.id.startsWith(DEMO_MEMBER_ID_PREFIX))) return members;

  // 选一个团队节点作为演示来源上级：优先选名下有商户的在职成员，便于演示商户处理方式
  const teamMembersPool = members.filter(
    (m) => !m.id.startsWith(DEMO_MEMBER_ID_PREFIX) && m.status === '在职' && m.accountStatus === '正常'
  );
  const salesmanNames = new Set(merchants.map((m) => m.salesmanName).filter(Boolean));
  const anchor =
    teamMembersPool.find((m) => salesmanNames.has(m.name)) || teamMembersPool[0];
  if (!anchor) {
    console.error('[批量转移] 当前没有可用的在职成员，无法生成演示数据');
    return members;
  }

  const demoMembers: TeamMember[] = [
    {
      ...anchor,
      id: `${DEMO_MEMBER_ID_PREFIX}01`,
      name: '演示业务员甲',
      account: 'DEMO10001',
      phone: '139****9001',
      role: '业务员',
    },
    {
      ...anchor,
      id: `${DEMO_MEMBER_ID_PREFIX}02`,
      name: '演示业务员乙',
      account: 'DEMO10002',
      phone: '139****9002',
      role: '业务员',
    },
  ];

  console.log(`[批量转移] 已注入 2 名演示成员到「${anchor.orgName}」用于演示批量转移`);
  return [...members, ...demoMembers];
}

/**
 * 生成演示数据行（仅供原型演示使用，不读取任何文件）
 * 自动挑选成员最多的组织作为来源上级，并覆盖全部校验分支：
 * 正常 / 表格内重复 / 已离职 / 账户冻结 / 与来源上级不一致 / 未匹配到成员
 */
export function buildDemoTransferRows(members: TeamMember[]): ParsedTransferRow[] {
  const rows: ParsedTransferRow[] = [];
  const push = (name: string, account: string) => {
    rows.push({ rowNo: rows.length + 5, name, account });
  };

  // 取成员最多的组织作为演示来源上级
  const demoOrgId = pickMostMemberOrgId(members);
  const demoOrgMemberCount = members.filter((m) => m.orgId === demoOrgId).length;

  const sameOrg = members.filter((m) => m.orgId === demoOrgId);
  const activeNormal = sameOrg.filter((m) => m.status === '在职' && m.accountStatus === '正常');
  const resigned = sameOrg.find((m) => m.status !== '在职');
  const frozen = sameOrg.find((m) => m.status === '在职' && m.accountStatus !== '正常');
  const otherOrgMember = members.find((m) => m.orgId !== demoOrgId);

  // 1) 正常可转移成员（最多 3 人，保证来源上级可被推导）
  activeNormal.slice(0, 3).forEach((m) => push(m.name, m.account));
  // 2) 同一成员在表格中重复出现
  if (activeNormal[0]) push(activeNormal[0].name, activeNormal[0].account);
  // 3) 已离职 / 4) 账户冻结或业务关停
  if (resigned) push(resigned.name, resigned.account);
  if (frozen) push(frozen.name, frozen.account);
  // 5) 其他组织的成员 6) 系统中不存在的成员
  if (otherOrgMember) push(otherOrgMember.name, otherOrgMember.account);
  push('演示-不存在的成员', 'A00000000000');

  console.log(`[批量转移] 已生成演示数据 ${rows.length} 行（来源上级成员 ${demoOrgMemberCount} 人）`);
  return rows;
}

/** 取出成员数量最多的组织 id（演示数据用） */
function pickMostMemberOrgId(members: TeamMember[]): string {
  const counter = new Map<string, number>();
  members.forEach((m) => counter.set(m.orgId, (counter.get(m.orgId) || 0) + 1));
  let demoOrgId = '';
  let max = 0;
  counter.forEach((count, orgId) => {
    if (count > max) {
      max = count;
      demoOrgId = orgId;
    }
  });
  return demoOrgId;
}

/** 导出不可转移明细 Excel */
export function exportRejectedRows(rejected: RejectedTransferRow[]): void {
  const aoa: (string | number)[][] = [
    ['行号', '姓名', '账号', '不可转移原因'],
    ...rejected.map((r) => [r.rowNo, r.name || '—', r.account || '—', r.reason]),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  sheet['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 20 }, { wch: 24 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, '不可转移明细');
  XLSX.writeFile(workbook, TRANSFER_REJECT_FILE);
}

/** 下载批量转移导入模板（姓名、账号两列 + 示例行 + 填写说明） */
export function downloadTransferTemplate(): void {
  const aoa: (string | number)[][] = [
    ['批量转移导入模板填写说明'],
    ['1. 本模板仅需填写「姓名」「账号」两列，缺失任意一列会导致该行无法匹配成员。'],
    ['2. 一次导入对应「一个来源上级 → 一个目标上级」，成员必须同属一个上级。'],
    ['3. 目标上级在导入后于弹窗内统一选择，无需在表格中填写。'],
    ['4. 请勿修改表头名称与所在行位置，表头需位于前 6 行内。'],
    [],
    ['姓名', '账号'],
    ['陈刚', '13800138008'],
    ['李娜', '13800138009'],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  sheet['!cols'] = [{ wch: 16 }, { wch: 20 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, '批量转移模板');
  XLSX.writeFile(workbook, TRANSFER_TEMPLATE_FILE);
}