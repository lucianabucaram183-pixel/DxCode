import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Drawer } from 'antd';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, XCircle, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import type { BindRecordItem } from '../../store/useInventoryStore';
import {
  getMerchantDevices,
  buildUnbindRecords,
  type MerchantDevice,
} from '../../utils/merchantDevices';
import { useClearRecordsStore, nextClearRecordId, nowText, type ClearRecord } from '../../utils/clearRecords';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditDetailRow } from '../../utils/batchAudit';
import Pagination from '../ui/Pagination';

interface Props {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
  /** 提交清除申请成功后回调（抽屉已关闭，由父级展示 toast） */
  onSubmitted?: (count: number) => void;
}

/** 步骤定义（抽屉内两步：导入表格 → 核实信息并勾选；第三步为提交前的二次确认弹窗） */
const STEPS = [
  { key: 'import', label: '导入表格' },
  { key: 'verify', label: '核实信息并勾选' },
  { key: 'confirm', label: '提交清除申请' },
] as const;

/** 当前操作人（按项目约定署名） */
const OPERATOR = '康蕊怡';

/** 导入记录字段：必填 = 商户名称 / 三方商户号 / 清除原因；选填 = 聚合商户号 / 法人姓名 / 所属业务员姓名 */
type ImportRow = {
  商户名称: string;
  三方商户号: string;
  聚合商户号: string;
  法人姓名: string;
  所属业务员姓名: string;
  清除原因: string;
};

const IMPORT_COLUMNS: (keyof ImportRow)[] = [
  '商户名称',
  '三方商户号',
  '聚合商户号',
  '法人姓名',
  '所属业务员姓名',
  '清除原因',
];

/** 下载标准导入模版（表头下方标注必填/选填） */
function downloadTemplate() {
  const headers = ['商户名称', '三方商户号', '聚合商户号', '法人姓名', '所属业务员姓名', '清除原因'];
  const required = ['（必填）', '（必填）', '（选填）', '（选填）', '（选填）', '（必填）'];
  const example = [
    ['示例商户名称', '800000009', '8392017564839201', '张三', '李四', '长期未交易自动清除'],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, required, ...example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '清除商户数据模版');
  XLSX.writeFile(wb, '清除商户数据导入模版.xlsx');
}

/** 定位表头行索引 */
function findHeaderRowIdx(rawData: any[][]): number {
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (rowStr.includes('商户') || rowStr.includes('三方') || rowStr.includes('法人') || rowStr.includes('业务员') || rowStr.includes('清除')) {
      return r;
    }
  }
  return 0;
}

/** 将原始二维数组解析为导入记录对象数组 */
function parseImportRows(rawData: any[][]): ImportRow[] {
  if (!rawData || rawData.length < 2) return [];
  const headerRowIdx = findHeaderRowIdx(rawData);
  const headers = (rawData[headerRowIdx] || []).map((h: any) => String(h ?? '').trim());
  const colIndex: Record<string, number> = {};
  const matchCol = (keys: string[]) => {
    for (let i = 0; i < headers.length; i++) {
      if (keys.some((k) => headers[i].includes(k))) return i;
    }
    return -1;
  };
  const map: Record<string, string[]> = {
    商户名称: ['商户名称', '名称'],
    三方商户号: ['三方'],
    聚合商户号: ['聚合'],
    法人姓名: ['法人'],
    所属业务员姓名: ['业务员'],
    清除原因: ['清除原因', '原因'],
  };
  IMPORT_COLUMNS.forEach((col) => {
    colIndex[col] = matchCol(map[col]);
  });

  const getVal = (row: any[], col: string) => {
    const i = colIndex[col];
    return i >= 0 && i < row.length ? (row[i] ?? '').toString().trim() : '';
  };

  const rows: ImportRow[] = [];
  for (let r = headerRowIdx + 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === null || c.toString().trim() === '')) {
      continue;
    }
    // 跳过模板中的「（必填）/（选填）」标注行
    const joined = row.map((c: any) => String(c ?? '').trim()).join('');
    if (joined.includes('（必填）') || joined.includes('（选填）')) continue;

    if (IMPORT_COLUMNS.every((c) => colIndex[c] === -1)) {
      const rec = {} as ImportRow;
      IMPORT_COLUMNS.forEach((col, i) => {
        rec[col] = i < row.length ? (row[i] ?? '').toString().trim() : '';
      });
      rows.push(rec);
      continue;
    }
    rows.push({
      商户名称: getVal(row, '商户名称'),
      三方商户号: getVal(row, '三方商户号'),
      聚合商户号: getVal(row, '聚合商户号'),
      法人姓名: getVal(row, '法人姓名'),
      所属业务员姓名: getVal(row, '所属业务员姓名'),
      清除原因: getVal(row, '清除原因'),
    });
  }
  return rows;
}

/** 单条导入记录的匹配结果：已匹配 / 异常 两类 */
type MatchItem = {
  idx: number;
  row: ImportRow;
  /** 匹配到的系统商户 */
  matchedMerchant?: Merchant;
  /** 异常原因（仅异常数据） */
  abnormalReason: string;
  category: 'matched' | 'abnormal';
};

/** 单条记录的用户态：清除原因文本 + 是否勾选申请清除 */
type RowState = {
  reasonText: string;
  checked: boolean;
};

const EMPTY_ROW_STATE: RowState = { reasonText: '', checked: false };

/** 字段级相等比较（去空格、大小写不敏感） */
function eq(a?: string, b?: string) {
  return (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
}

/**
 * 计算一条导入记录与系统的匹配结果：
 * 匹配项 = 商户名称、三方商户号、聚合商户号（聚合商户号导入为空则不参与匹配）；
 * 全部匹配项与系统一致 → 已匹配；任一项不匹配 / 系统内无匹配商户 / 商户状态为已清除 / 已存在待审核清除申请 → 异常。
 */
function computeMatch(row: ImportRow, allMerchants: Merchant[], pendingClearIds?: Set<string>, pendingClearKeys?: Set<string>): MatchItem {
  // 候选：三个匹配项中至少命中一项的系统商户
  const candidates = allMerchants.filter((m) => {
    if (eq(m.merchantName, row.商户名称)) return true;
    if (row.三方商户号 && eq(m.thirdPartyMerchantId, row.三方商户号)) return true;
    if (row.聚合商户号 && eq(m.aggregatedMerchantId, row.聚合商户号)) return true;
    return false;
  });

  if (candidates.length === 0) {
    return { idx: 0, row, abnormalReason: '系统内未找到匹配商户', category: 'abnormal' };
  }

  // 选最佳匹配：优先三方商户号精确一致，其次商户名称一致，再取聚合商户号一致，否则取首个候选
  const best =
    candidates.find((m) => row.三方商户号 && eq(m.thirdPartyMerchantId, row.三方商户号)) ||
    candidates.find((m) => eq(m.merchantName, row.商户名称)) ||
    candidates.find((m) => row.聚合商户号 && eq(m.aggregatedMerchantId, row.聚合商户号)) ||
    candidates[0];

  const reasons: string[] = [];
  if (!eq(best.merchantName, row.商户名称)) {
    reasons.push('商户名称不符');
  }
  if (!eq(best.thirdPartyMerchantId, row.三方商户号)) {
    reasons.push(best.thirdPartyMerchantId ? '三方商户号不符' : '系统内该商户无三方商户号');
  }
  if (row.聚合商户号 && !eq(best.aggregatedMerchantId, row.聚合商户号)) {
    reasons.push('聚合商户号不符');
  }
  if ((best.merchantStatus || '').trim() === '已清除') {
    reasons.push('该商户在系统内状态为「已清除」');
  }
  const keyOf = (v?: string) => (v || '').trim().toLowerCase();
  if (
    (pendingClearIds && pendingClearIds.has(best.id)) ||
    (pendingClearKeys &&
      ((best.merchantName && pendingClearKeys.has(keyOf(best.merchantName))) ||
        (best.thirdPartyMerchantId && pendingClearKeys.has(keyOf(best.thirdPartyMerchantId))) ||
        (best.aggregatedMerchantId && pendingClearKeys.has(keyOf(best.aggregatedMerchantId)))))
  ) {
    reasons.push('该商户已申请清除，等待审核中');
  }

  if (reasons.length > 0) {
    return { idx: 0, row, matchedMerchant: best, abnormalReason: reasons.join('；'), category: 'abnormal' };
  }
  return { idx: 0, row, matchedMerchant: best, abnormalReason: '', category: 'matched' };
}

export default function ImportClearMerchantDataModal({ open, onClose, merchants, onSubmitted }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [rowStates, setRowStates] = useState<Record<number, RowState>>({});
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [infoExpanded, setInfoExpanded] = useState(true);
  /** 第三步：提交前的二次确认弹窗 */
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** 二次确认弹窗 10 秒倒计时：倒计时结束前禁止提交 */
  const [countdown, setCountdown] = useState(0);
  useEffect(() => {
    if (!confirmOpen) return;
    setCountdown(10);
    const timer = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [confirmOpen]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { addBindRecords } = useInventoryStore();
  /** 本次会话已提交、仍处于待审核的清除申请对应的商户 id */
  const addedClearRecords = useClearRecordsStore((s) => s.addedRecords);
  /** 批量审核表中待审核的「批量清除商户」申请：提交后再次导入需识别为异常 */
  const addedApps = useBatchAuditStore((s) => s.addedApplications);
  /** 演示数据：强制视为「已申请清除、等待审核中」的商户 id */
  const [demoPendingClearIds, setDemoPendingClearIds] = useState<string[]>([]);
  /** 待审核清除申请涉及的商户标识（名称 / 三方商户号 / 聚合商户号） */
  const pendingClearKeys = useMemo(() => {
    const keys = new Set<string>();
    const add = (v?: string) => {
      const t = (v || '').trim().toLowerCase();
      if (t) keys.add(t);
    };
    addedApps
      .filter((a) => a.type === '批量清除商户' && a.auditStatus === '待审核')
      .forEach((a) => a.details.forEach((d) => {
        add(d.merchantName);
        add(d.thirdPartyMerchantId);
        add(d.aggregatedMerchantId);
      }));
    return keys;
  }, [addedApps]);
  const pendingClearIds = useMemo(
    () =>
      new Set<string>([
        ...addedClearRecords.filter((r) => r.auditStatus === '待审核').map((r) => r.merchantId || ''),
        ...demoPendingClearIds,
      ]),
    [addedClearRecords, demoPendingClearIds],
  );

  function resetState() {
    setCurrentStep(0);
    setFileName('');
    setRowCount(0);
    setImportRows([]);
    setRowStates({});
    setDragActive(false);
    setSubmitting(false);
    setDemoPendingClearIds([]);
    setConfirmOpen(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  /** 加载演示数据：覆盖各类场景（已匹配无/有绑定机具、各类异常、已清除、找不到） */
  function loadDemoData() {
    const byId = (id: string) => merchants.find((m) => m.id === id);
    const rows: ImportRow[] = [];

    // 1. 已匹配 - 无绑定机具（系统商户有三方商户号且名下无任何设备）
    const noDevice = merchants.find(
      (m) => (m.thirdPartyMerchantId || '').trim() !== '' && getMerchantDevices(m).length === 0,
    );
    if (noDevice) {
      rows.push({
        商户名称: noDevice.merchantName || '',
        三方商户号: noDevice.thirdPartyMerchantId || '',
        聚合商户号: noDevice.aggregatedMerchantId || '',
        法人姓名: noDevice.legalPerson || '',
        所属业务员姓名: noDevice.salesPerson || '',
        清除原因: '长期无交易自动清除',
      });
    }
    // 2. 已匹配 - 有绑定机具（系统商户存在设备信息）
    const withDevice = byId('71');
    if (withDevice) {
      rows.push({
        商户名称: withDevice.merchantName || '',
        三方商户号: withDevice.thirdPartyMerchantId || '',
        聚合商户号: withDevice.aggregatedMerchantId || '',
        法人姓名: withDevice.legalPerson || '',
        所属业务员姓名: withDevice.salesPerson || '',
        清除原因: '商户资料过期，需重新进件',
      });
    }
    // 3. 异常 - 商户名称错误（三方商户号 / 聚合商户号正确）
    const m9 = byId('9');
    if (m9) {
      rows.push({
        商户名称: '名称录入错误演示商户',
        三方商户号: m9.thirdPartyMerchantId || '',
        聚合商户号: m9.aggregatedMerchantId || '',
        法人姓名: m9.legalPerson || '',
        所属业务员姓名: m9.salesPerson || '',
        清除原因: '商户名称填写有误，核实后清除',
      });
      // 4. 异常 - 三方商户号错误（名称 / 聚合商户号正确）
      rows.push({
        商户名称: m9.merchantName || '',
        三方商户号: '800000999',
        聚合商户号: m9.aggregatedMerchantId || '',
        法人姓名: m9.legalPerson || '',
        所属业务员姓名: m9.salesPerson || '',
        清除原因: '三方商户号录入错误，待核实',
      });
      // 5. 异常 - 聚合商户号错误（名称 / 三方商户号正确）
      rows.push({
        商户名称: m9.merchantName || '',
        三方商户号: m9.thirdPartyMerchantId || '',
        聚合商户号: '0000000000000000',
        法人姓名: m9.legalPerson || '',
        所属业务员姓名: m9.salesPerson || '',
        清除原因: '聚合商户号录入错误，待核实',
      });
    }
    // 6. 异常 - 已被清除（系统商户状态为「已清除」）
    const cleared = byId('888');
    if (cleared) {
      rows.push({
        商户名称: cleared.merchantName || '',
        三方商户号: cleared.thirdPartyMerchantId || '',
        聚合商户号: cleared.aggregatedMerchantId || '',
        法人姓名: cleared.legalPerson || '',
        所属业务员姓名: cleared.salesPerson || '',
        清除原因: '账户已清理，重复录入校验',
      });
    }
    // 7. 异常 - 系统内找不到（名称 / 三方商户号均无法对应）
    rows.push({
      商户名称: '查无此商户口径测试',
      三方商户号: '800000777',
      聚合商户号: '',
      法人姓名: '',
      所属业务员姓名: '',
      清除原因: '系统内不存在该商户，需核实来源',
    });
    // 额外补充：已匹配样本，清除原因覆盖资料缺失 / 涉及诈骗 / 涉及码牌外放
    const extraReasons: [string, string][] = [
      ['27', '商户资料缺失，无法完成年审'],
      ['36', '涉及诈骗风险，已风控要求清除'],
      ['45', '涉及码牌外放违规，按规清除'],
    ];
    extraReasons.forEach(([id, reason]) => {
      const m = byId(id);
      if (!m) return;
      rows.push({
        商户名称: m.merchantName || '',
        三方商户号: m.thirdPartyMerchantId || '',
        聚合商户号: m.aggregatedMerchantId || '',
        法人姓名: m.legalPerson || '',
        所属业务员姓名: m.salesPerson || '',
        清除原因: reason,
      });
    });

    // 异常 - 该商户已申请清除，等待审核中（取一个未被其它演示行使用的系统商户）
    const pendingCandidate = merchants.find(
      (m) =>
        (m.merchantStatus || '').trim() !== '已清除' &&
        (m.thirdPartyMerchantId || '').trim() !== '' &&
        !rows.some((r) => r.聚合商户号 && r.聚合商户号 === m.aggregatedMerchantId),
    );
    if (pendingCandidate) {
      rows.push({
        商户名称: pendingCandidate.merchantName || '',
        三方商户号: pendingCandidate.thirdPartyMerchantId || '',
        聚合商户号: pendingCandidate.aggregatedMerchantId || '',
        法人姓名: pendingCandidate.legalPerson || '',
        所属业务员姓名: pendingCandidate.salesPerson || '',
        清除原因: '该商户已提交清除申请',
      });
      setDemoPendingClearIds([pendingCandidate.id]);
    }

    setFileName('演示数据.xlsx');
    setRowCount(rows.length);
    setImportRows(rows);
    setRowStates(buildRowStates(rows));
    showToast('已选择演示文件，共 ' + rows.length + ' 条数据', 'success');
  }

  /** 用导入行里的「清除原因」初始化用户态；已匹配且未绑定机具的默认勾选 */
  function buildRowStates(rows: ImportRow[]): Record<number, RowState> {
    const states: Record<number, RowState> = {};
    rows.forEach((r, i) => {
      const item = computeMatch(r, merchants, pendingClearIds, pendingClearKeys);
      const hasDevices = item.matchedMerchant ? getMerchantDevices(item.matchedMerchant).length > 0 : false;
      states[i] = {
        reasonText: (r.清除原因 || '').trim(),
        checked: item.category === 'matched' && !hasDevices,
      };
    });
    return states;
  }

  async function processFile(file: File | null) {
    if (!file) return;
    try {
      let rawData: any[][] = [];
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
        rawData = lines.map((l) => l.split(',').map((c) => c.trim().replace(/^["']|["']$/g, '')));
      } else {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        rawData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '' });
      }
      const parsed = parseImportRows(rawData);
      if (parsed.length === 0) {
        showToast('未能解析到有效的商户数据行，请确认文件格式！', 'error');
        return;
      }
      setFileName(file.name);
      setRowCount(parsed.length);
      setImportRows(parsed);
      setRowStates(buildRowStates(parsed));
    } catch (err) {
      console.error('清除商户数据表格解析失败:', err);
      showToast('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    processFile(e.target.files?.[0] ?? null);
  }
  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(true);
  }
  function handleDragLeave() {
    setDragActive(false);
  }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    processFile(e.dataTransfer.files?.[0] ?? null);
  }

  /** 确认导入：进入核实信息步 */
  function handleConfirmImport() {
    if (!fileName) {
      showToast('请先导入表格文件', 'error');
      return;
    }
    setCurrentStep(1);
  }

  /** 计算所有导入行的匹配结果 */
  const allMatches = useMemo<MatchItem[]>(() => {
    return importRows.map((row, idx) => {
      const m = computeMatch(row, merchants, pendingClearIds, pendingClearKeys);
      m.idx = idx;
      return m;
    });
  }, [importRows, merchants, pendingClearIds, pendingClearKeys]);

  const grouped = useMemo(() => {
    const g: Record<'matched' | 'abnormal', MatchItem[]> = { matched: [], abnormal: [] };
    allMatches.forEach((m) => g[m.category].push(m));
    return g;
  }, [allMatches]);

  function getRowState(idx: number): RowState {
    return rowStates[idx] || EMPTY_ROW_STATE;
  }

  /** 清除原因是否填写完整（≥5 字） */
  function reasonValid(idx: number) {
    return (getRowState(idx).reasonText || '').replace(/\s/g, '').length >= 5;
  }

  /** 可提交清除的商户：已匹配 + 已勾选 + 原因完整 */
  const readyClearItems = useMemo(() => {
    return grouped.matched.filter((m) => getRowState(m.idx).checked && reasonValid(m.idx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grouped, rowStates]);

  const clearReadyCount = readyClearItems.length;

  function setReasonText(idx: number, text: string) {
    setRowStates((prev) => ({ ...prev, [idx]: { ...(prev[idx] || EMPTY_ROW_STATE), reasonText: text } }));
  }
  function setChecked(idx: number, checked: boolean) {
    setRowStates((prev) => ({ ...prev, [idx]: { ...(prev[idx] || EMPTY_ROW_STATE), checked } }));
  }

  /** 提交时为每个商户的每台设备生成一条解绑记录 */
  function buildAutoUnbindRecords(items: MatchItem[]) {
    const records: Omit<BindRecordItem, 'id' | 'actionTime'>[] = [];
    items.forEach((item) => {
      const merchant = item.matchedMerchant;
      const devices: MerchantDevice[] = merchant ? getMerchantDevices(merchant) : [];
      records.push(
        ...buildUnbindRecords({
          merchantName: item.row.商户名称 || '—',
          merchantNo: item.row.聚合商户号 || merchant?.aggregatedMerchantId || '—',
          devices,
          operator: OPERATOR,
          remark: '商户清除申请，设备解绑',
        }),
      );
    });
    return records;
  }

  function buildClearRecords(items: MatchItem[]) {
    const now = nowText();
    return items.map<ClearRecord>((item) => {
      const merchant = item.matchedMerchant;
      const st = getRowState(item.idx);
      const devices = merchant ? getMerchantDevices(merchant) : [];
      return {
        id: nextClearRecordId(),
        merchantId: merchant?.id || `IMP-${item.idx}`,
        createTime: now,
        merchantName: item.row.商户名称 || merchant?.merchantName || '—',
        operatingName: (merchant as (Merchant & { operatingName?: string }) | undefined)?.operatingName || '',
        aggregatedMerchantId: item.row.聚合商户号 || merchant?.aggregatedMerchantId || '—',
        auditStatus: '待审核',
        merchantAuditStatus: merchant?.auditStatus || '—',
        channel: merchant?.channel || '—',
        merchantNature: merchant?.merchantNature || '—',
        settlementType: merchant?.settlementType || '—',
        thirdPartyMerchantId: item.row.三方商户号 || merchant?.thirdPartyMerchantId || '—',
        operator: OPERATOR,
        operatorAccount: merchant?.salesPersonAccount || '—',
        clearType: '正常清除',
        clearReason: st.reasonText.trim(),
        source: '管理后台',
        auditPerson: '',
        auditTime: '',
        clearTime: '—',
        deviceBinding: devices.length ? `已绑定（${devices.length} 台，申请清除时自动解绑）` : '未绑定',
        serviceFeeRefund: '已退还',
        serviceFeeRefundTime: '—',
        orgStructure: merchant?.teamName || '—',
        salesmanName: item.row.所属业务员姓名 || merchant?.salesPerson || '—',
      };
    });
  }

  /** 第三步入口：点击「确认申请清除」弹出二次确认弹窗（对应步骤条的第三步） */
  function openSubmitConfirm() {
    if (submitting || clearReadyCount === 0) return;
    setCurrentStep(2);
    setConfirmOpen(true);
  }

  /** 确认提交：生成解绑记录 + 批量审核申请（提交至「批量审核表」），随后关闭弹窗 */
  function handleConfirmSubmit() {
    if (submitting || clearReadyCount === 0) return;
    setSubmitting(true);
    window.setTimeout(() => {
      const items = readyClearItems;
      const unbindRecords = buildAutoUnbindRecords(items);
      if (unbindRecords.length) addBindRecords(unbindRecords);
      // 构建批量审核申请明细，提交至「批量审核表」
      const details: BatchAuditDetailRow[] = items.map((item) => ({
        merchantName: item.row.商户名称 || item.matchedMerchant?.merchantName || '—',
        thirdPartyMerchantId: item.row.三方商户号 || item.matchedMerchant?.thirdPartyMerchantId || '',
        aggregatedMerchantId: item.row.聚合商户号 || item.matchedMerchant?.aggregatedMerchantId || '',
        legalPerson: item.row.法人姓名 || '',
        salesPerson: item.row.所属业务员姓名 || '',
        teamName: item.matchedMerchant?.teamName || '',
        reason: getRowState(item.idx).reasonText.trim(),
      }));
      const now = nowText();
      useBatchAuditStore.getState().appendApplication({
        id: nextBatchAuditId(),
        type: '批量清除商户',
        count: items.length,
        channel: items[0]?.matchedMerchant?.channel || '—',
        applicant: OPERATOR,
        applyTime: now,
        auditStatus: '待审核',
        auditor: '—',
        auditTime: '—',
        details,
      });
      setSubmitting(false);
      setConfirmOpen(false);
      const count = items.length;
      resetState();
      onClose();
      onSubmitted?.(count);
    }, 600);
  }

  /** 导出异常数据（含异常原因） */
  function handleExportAbnormal() {
    const rows = grouped.abnormal.map((m) => ({
      商户名称: m.row.商户名称 || '',
      三方商户号: m.row.三方商户号 || '',
      聚合商户号: m.row.聚合商户号 || '',
      法人姓名: m.row.法人姓名 || '',
      所属业务员姓名: m.row.所属业务员姓名 || '',
      清除原因: getRowState(m.idx).reasonText || '',
      系统匹配商户: m.matchedMerchant ? `${m.matchedMerchant.merchantName}（${m.matchedMerchant.aggregatedMerchantId || '—'}）` : '无',
      系统匹配三方商户号: m.matchedMerchant?.thirdPartyMerchantId || '无',
      系统匹配聚合商户号: m.matchedMerchant?.aggregatedMerchantId || '无',
      异常原因: m.abnormalReason,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 提示: '暂无可导出的异常数据' }]);
    XLSX.utils.book_append_sheet(wb, ws, '异常商户数据');
    XLSX.writeFile(wb, '异常清除商户数据.xlsx');
    showToast('异常数据导出成功', 'success');
  }

  if (!open) return null;

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      placement="right"
      width={Math.min(1080, typeof window !== 'undefined' ? window.innerWidth * 0.9 : 1080)}
      closable={false}
      maskClosable={!submitting}
      styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' } }}
      title={null}
    >
      {toast && (
        <div className="absolute right-6 top-20 z-[200] animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {toast.type === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
            {toast.text}
          </div>
        </div>
      )}

      {/* 头部 */}
      <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">导入清除商户数据</h3>
          <button
            onClick={handleClose}
            className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.key}>
              <div className="flex items-center gap-1.5">
                {i < currentStep ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs font-semibold text-white shadow-sm shadow-emerald-500/25">
                    <Check size={12} />
                  </div>
                ) : i === currentStep ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-semibold text-white shadow-sm shadow-primary-600/25">
                    {i + 1}
                  </div>
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-400">
                    {i + 1}
                  </div>
                )}
                <span className={`text-xs font-medium ${i <= currentStep ? 'text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-400 dark:text-zinc-500'}`}>
                  {s.label}
                </span>
              </div>
              {i < STEPS.length - 1 && <div className={`h-px flex-1 min-w-[16px] ${i < currentStep ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-zinc-700'}`} />}
            </React.Fragment>
          ))}
        </div>

        {/* 匹配 / 清除逻辑说明（第二步显示） */}
        {currentStep === 1 && (
          <div className="mt-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-100/80 dark:border-sky-900/30">
            <button
              onClick={() => setInfoExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-sky-100/50 dark:hover:bg-sky-900/25 cursor-pointer"
            >
              <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">匹配逻辑与清除说明</span>
              <Download size={16} className={`shrink-0 text-sky-700 transition-transform dark:text-sky-400 ${infoExpanded ? 'rotate-180' : ''}`} />
            </button>
            {infoExpanded && (
              <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 border-t border-sky-100/60 dark:border-sky-900/20 pt-2">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">匹配逻辑：</span>
                  导入表格按「商户名称、三方商户号、聚合商户号」与系统商户逐一比对（聚合商户号未填写则不参与该项匹配）。
                  全部匹配项与系统一致为<span className="font-semibold">已匹配数据</span>；任一项不匹配、系统内无匹配商户或商户状态为「已清除」的，列为
                  <span className="font-semibold">异常数据</span>，不可申请清除，仅可导出（含异常原因）。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">清除说明：</span>
                  已匹配数据中，未绑定设备/软件/硬件的商户默认勾选；已绑定设备/软件/硬件的仅显示设备数量，默认不勾选，需人工勾选。
                  提交后将在<span className="font-semibold">「批量审核表」</span>生成「批量清除商户」申请，等待审核；
                  <span className="font-semibold">清除商户会自动解绑设备</span>。每条清除原因不少于 5 个字方可提交。
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-auto px-8 py-6">
        {currentStep === 0 ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5 dark:border-zinc-700 dark:bg-zinc-800/60">
              <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200">下载标准导入模板</span>
              <span className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                必填：<span className="font-semibold text-slate-700 dark:text-zinc-300">商户名称、三方商户号、清除原因</span>
                <span className="mx-1.5 text-slate-300 dark:text-zinc-600">｜</span>
                选填：<span className="font-semibold text-slate-700 dark:text-zinc-300">聚合商户号、法人姓名、所属业务员姓名</span>
              </span>
              <button
                onClick={() => {
                  downloadTemplate();
                  showToast('清除商户数据导入模板下载成功', 'success');
                }}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-all hover:bg-slate-100 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700 cursor-pointer"
              >
                <FileDown size={13} className="text-slate-500" />
                <span>下载模板</span>
              </button>
            </div>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                dragActive ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-900/20' : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
              }`}
            >
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />
              <UploadCloud size={40} className={`mb-3 transition-colors ${dragActive ? 'text-emerald-500' : 'text-slate-300 dark:text-zinc-500'}`} />
              <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">点击选择或直接拖拽 Excel 文件到此处</p>
              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition-all hover:bg-emerald-600 active:scale-[0.97] cursor-pointer"
                >
                  选择文件
                </button>
                <button
                  onClick={loadDemoData}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  使用演示数据
                </button>
              </div>
              {fileName && (
                <div className="mt-4 flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <CheckCircle2 size={16} />
                  <span className="font-medium">{fileName}</span>
                  <span className="text-xs opacity-80">（共 {rowCount} 条数据）</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 已匹配数据：上下结构，不采用左右分栏 */}
            <section>
              <h4 className="mb-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">已匹配数据（{grouped.matched.length}）</h4>
              <MatchedTable
                items={grouped.matched}
                rowStates={rowStates}
                onReasonText={setReasonText}
                onChecked={setChecked}
                emptyState={EMPTY_ROW_STATE}
              />
            </section>
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-sm font-bold text-amber-700 dark:text-amber-300">异常数据（{grouped.abnormal.length}）· 不可申请清除</h4>
                {grouped.abnormal.length > 0 && (
                  <button
                    onClick={handleExportAbnormal}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <FileDown size={13} />
                    导出异常数据
                  </button>
                )}
              </div>
              <AbnormalTable items={grouped.abnormal} />
            </section>
          </div>
        )}
      </div>

      {/* 底部操作 */}
      {currentStep === 0 && (
        <div className="flex justify-end gap-3 border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
          <button
            onClick={handleClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
          >
            取消
          </button>
          <button
            onClick={handleConfirmImport}
            disabled={!fileName}
            className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
          >
            确认导入
          </button>
        </div>
      )}
      {(currentStep === 1 || currentStep === 2) && (
        <div className="flex justify-end gap-3 border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
          <button
            onClick={() => setCurrentStep(0)}
            disabled={confirmOpen}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
          >
            上一步
          </button>
          <button
            onClick={openSubmitConfirm}
            disabled={submitting || clearReadyCount === 0}
            className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
          >
            {`确认申请清除（${clearReadyCount}）`}
          </button>
        </div>
      )}

      {/* 第三步：提交清除申请二次确认弹窗（确认后弹窗与抽屉一起关闭） */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] animate-in fade-in duration-150"
          onClick={() => !submitting && setConfirmOpen(false)}
        >
          <div
            className="w-[440px] max-w-[92vw] rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-50">提交清除申请</h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400">请确认以下清除申请信息</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-rose-50/80 px-4 py-3 text-sm text-rose-600 dark:bg-rose-900/20 dark:text-rose-300">
              <p>
                共 <span className="font-bold text-rose-600 dark:text-rose-300">{clearReadyCount}</span> 个商户的清除申请，提交后：
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-rose-500 dark:text-rose-300/80">
                <li>将在「批量审核表」生成「批量清除商户」申请，等待审核</li>
                <li>名下已绑定的收款设备、硬件、软件将自动解绑，该商户无法交易</li>
                <li>申请提交后不可撤回</li>
              </ul>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleConfirmSubmit}
                disabled={submitting || countdown > 0}
                title={countdown > 0 ? `请阅读确认信息，${countdown} 秒后可提交` : undefined}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition-all hover:bg-rose-600 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting && <Loader2 className="animate-spin" size={15} />}
                {submitting ? '提交中…' : countdown > 0 ? `确认申请（${countdown}s）` : '确认申请'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}

const cell = 'px-3 py-1.5 text-sm align-middle';

/** 单元格文本：最多两行，超出显示省略号，悬停展示完整内容（title 提示） */
function Clamp2({ text }: { text?: string }) {
  const v = (text || '').trim();
  if (!v) return <span>—</span>;
  return (
    <span className="line-clamp-2 break-all" title={v}>
      {v}
    </span>
  );
}

function MatchedTable({
  items,
  rowStates,
  onReasonText,
  onChecked,
  emptyState,
}: {
  items: MatchItem[];
  rowStates: Record<number, RowState>;
  onReasonText: (idx: number, text: string) => void;
  onChecked: (idx: number, checked: boolean) => void;
  emptyState: RowState;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // 数据变化（重新导入等）时纠正当前页，避免停留在超范围页码
  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(items.length / pageSize));
    if (page > maxPage) setPage(maxPage);
  }, [items.length, pageSize, page]);
  if (items.length === 0) return <EmptyHint />;
  const pagedItems = items.slice((page - 1) * pageSize, page * pageSize);
  // 一键勾选：仅针对可人工勾选的行（已绑定机具）；未绑定机具的默认清除、不可取消，不参与全选切换
  const toggleable = items.filter((m) => (m.matchedMerchant ? getMerchantDevices(m.matchedMerchant).length > 0 : false));
  const allChecked = toggleable.length > 0 && toggleable.every((m) => (rowStates[m.idx] || emptyState).checked);
  const toggleAll = () => toggleable.forEach((m) => onChecked(m.idx, !allChecked));
  return (
    <>
    <div className="rounded-2xl border border-slate-200 dark:border-zinc-700">
      <table className="w-full table-fixed text-left">
        <colgroup>
          <col className="w-[4%]" />
          <col className="w-[20%]" />
          <col className="w-[12%]" />
          <col className="w-[16%]" />
          <col className="w-[13%]" />
          <col className="w-[35%]" />
        </colgroup>
        <thead className="bg-[#f8faff] dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400">
          <tr>
            <Th>
              <button
                type="button"
                onClick={toggleAll}
                aria-label={allChecked ? '一键取消勾选' : '一键勾选'}
                title={allChecked ? '一键取消勾选' : '一键勾选'}
                className={`flex h-4 w-4 items-center justify-center rounded border transition-colors cursor-pointer ${
                  allChecked
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-slate-300 bg-white hover:border-emerald-400 dark:border-zinc-600 dark:bg-zinc-800'
                }`}
              >
                {allChecked && <Check size={11} strokeWidth={3} />}
              </button>
            </Th>
            <Th>商户名称</Th>
            <Th>三方商户号</Th>
            <Th>聚合商户号</Th>
            <Th>绑定设备/软件/硬件</Th>
            <Th>清除原因</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {pagedItems.map((m) => {
            const st = rowStates[m.idx] || emptyState;
            const merchant = m.matchedMerchant;
            const devices = merchant ? getMerchantDevices(merchant) : [];
            const hasDevices = devices.length > 0;
            const valid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
            return (
              <tr
                key={m.idx}
                className={`text-slate-700 dark:text-zinc-300 ${st.checked ? 'bg-emerald-50/50 dark:bg-emerald-900/15' : ''}`}
              >
                <Td>
                  <button
                    type="button"
                    onClick={() => hasDevices && onChecked(m.idx, !st.checked)}
                    disabled={!hasDevices}
                    aria-label={`选择 ${m.row.商户名称}`}
                    title={hasDevices ? undefined : '未绑定设备/软件/硬件的商户默认清除，不可取消勾选'}
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                      st.checked || !hasDevices
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 bg-white hover:border-emerald-400 dark:border-zinc-600 dark:bg-zinc-800'
                    } ${hasDevices ? 'cursor-pointer' : 'cursor-not-allowed opacity-90'}`}
                  >
                    {(st.checked || !hasDevices) && <Check size={11} strokeWidth={3} />}
                  </button>
                </Td>
                <Td className="font-medium"><Clamp2 text={m.row.商户名称} /></Td>
                <Td className="font-mono"><Clamp2 text={m.row.三方商户号} /></Td>
                <Td className="font-mono"><Clamp2 text={m.row.聚合商户号} /></Td>
                <Td>
                  {hasDevices ? (
                    <span className="inline-block whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      {devices.length} 台
                    </span>
                  ) : (
                    <span className="inline-block whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-300">
                      无
                    </span>
                  )}
                </Td>
                <Td>
                  <div className="flex items-center gap-2 @container">
                    <textarea
                      value={st.reasonText || ''}
                      onChange={(e) => onReasonText(m.idx, e.target.value)}
                      placeholder="请填写不少于5个字的清除原因"
                      title={st.reasonText || undefined}
                      className={`h-13 min-w-0 flex-1 resize-none rounded-lg border px-2.5 py-1.5 text-sm leading-[1.4] outline-none transition-all ${
                        valid
                          ? 'border-emerald-300 bg-emerald-50/40 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:bg-emerald-900/15 dark:border-emerald-800'
                          : 'border-slate-200 bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-800'
                      }`}
                    />
                    {valid && (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-emerald-600">
                        <CheckCircle2 size={11} />
                        <span className="hidden @min-[280px]:inline">已填写完整</span>
                      </span>
                    )}
                  </div>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    <Pagination
      totalItems={items.length}
      pageSize={pageSize}
      currentPage={page}
      onPageChange={setPage}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
      compact
    />
    </>
  );
}

function AbnormalTable({ items }: { items: MatchItem[] }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // 数据变化（重新导入等）时纠正当前页，避免停留在超范围页码
  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(items.length / pageSize));
    if (page > maxPage) setPage(maxPage);
  }, [items.length, pageSize, page]);
  if (items.length === 0) return <EmptyHint />;
  const pagedItems = items.slice((page - 1) * pageSize, page * pageSize);
  return (
    <>
    <div className="rounded-2xl border border-amber-200/70 dark:border-amber-900/40">
      <table className="w-full text-left">
        <thead className="bg-amber-50/70 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300">
          <tr>
            <Th>商户名称</Th>
            <Th>三方商户号</Th>
            <Th>聚合商户号</Th>
            <Th>法人姓名</Th>
            <Th>所属业务员</Th>
            <Th>异常原因</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {pagedItems.map((m) => (
            <tr key={m.idx} className="text-slate-600 dark:text-zinc-300">
              <Td className="font-medium"><Clamp2 text={m.row.商户名称} /></Td>
              <Td className="font-mono"><Clamp2 text={m.row.三方商户号} /></Td>
              <Td className="font-mono"><Clamp2 text={m.row.聚合商户号} /></Td>
              <Td><Clamp2 text={m.row.法人姓名} /></Td>
              <Td><Clamp2 text={m.row.所属业务员姓名} /></Td>
              <Td className="text-xs leading-relaxed text-amber-700 dark:text-amber-300"><Clamp2 text={m.abnormalReason} /></Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <Pagination
      totalItems={items.length}
      pageSize={pageSize}
      currentPage={page}
      onPageChange={setPage}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
      compact
    />
    </>
  );
}

function Th({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <th className={`${cell} ${className} font-semibold whitespace-normal break-words`}>{children}</th>;
}
function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`${cell} ${className}`}>{children}</td>;
}

function EmptyHint() {
  return <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400 dark:border-zinc-700">暂无该分类的商户</div>;
}
