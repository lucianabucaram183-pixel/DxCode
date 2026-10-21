import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, XCircle, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import type { BindRecordItem } from '../../store/useInventoryStore';
import {
  getMerchantDevices,
  splitDeviceSns,
  buildUnbindRecords,
  type MerchantDevice,
} from '../../utils/merchantDevices';
import { useClearRecordsStore, nextClearRecordId, nowText, type ClearRecord } from '../../utils/clearRecords';

interface Props {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
}

/** 步骤定义（共三步：导入表格 → 核实信息并填写清除原因 → 提交清除申请） */
const STEPS = [
  { key: 'import', label: '导入表格' },
  { key: 'verify', label: '核实信息并填写清除原因' },
  { key: 'done', label: '提交清除申请' },
] as const;

/** 当前操作人（按项目约定署名） */
const OPERATOR = '康蕊怡';

/** 导入记录字段（删除码牌ID / 设备SN，新增清除原因） */
type ImportRow = {
  商户名称: string;
  聚合商户号: string;
  法人姓名: string;
  所属业务员: string;
  清除原因: string;
};

const IMPORT_COLUMNS: (keyof ImportRow)[] = ['商户名称', '聚合商户号', '法人姓名', '所属业务员', '清除原因'];

/** 下载标准导入模版 */
function downloadTemplate() {
  const headers = ['商户名称', '聚合商户号', '法人姓名', '所属业务员', '清除原因'];
  const example = [
    ['示例商户名称', '8392017564839201', '张三', '李四', '长期未交易自动清除'],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '清除商户数据模版');
  XLSX.writeFile(wb, '清除商户数据导入模版.xlsx');
}

/** 解析表格行数（仅用于展示已导入的数据规模） */
function countDataRows(rawData: any[][]): number {
  if (!rawData || rawData.length < 2) return 0;
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (rowStr.includes('商户') || rowStr.includes('聚合') || rowStr.includes('法人') || rowStr.includes('业务员')) {
      headerRowIdx = r;
      break;
    }
  }
  let count = 0;
  for (let r = headerRowIdx + 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === null || c.toString().trim() === '')) {
      continue;
    }
    count += 1;
  }
  return count;
}

/** 将原始二维数组解析为导入记录对象数组 */
function parseImportRows(rawData: any[][]): ImportRow[] {
  if (!rawData || rawData.length < 2) return [];
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (rowStr.includes('商户') || rowStr.includes('聚合') || rowStr.includes('法人') || rowStr.includes('业务员')) {
      headerRowIdx = r;
      break;
    }
  }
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
    聚合商户号: ['聚合'],
    法人姓名: ['法人'],
    所属业务员: ['业务员'],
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
      聚合商户号: getVal(row, '聚合商户号'),
      法人姓名: getVal(row, '法人姓名'),
      所属业务员: getVal(row, '所属业务员'),
      清除原因: getVal(row, '清除原因'),
    });
  }
  return rows;
}

type CategoryKey = 'matched' | 'abnormal' | 'unmatched';

/** 单条导入记录匹配结果 */
type MatchItem = {
  idx: number;
  row: ImportRow;
  /** 最佳匹配到的系统商户（匹配分最高） */
  matchedMerchant?: Merchant;
  /** 匹配分（0~4） */
  score: number;
  category: CategoryKey;
  /** 异常商户：系统中匹配到（至少命中 1 个字段）的商户列表，供「系统中的匹配商户」下拉选择 */
  candidateMatches: Merchant[];
};

/** 单条记录的用户态：清除原因文本 + 异常商户选中的系统商户 */
type RowState = {
  reasonText: string;
  selectedMatchId?: string;
};

const EMPTY_ROW_STATE: RowState = { reasonText: '' };

/** 字段级相等比较（去空格、大小写不敏感） */
function eq(a?: string, b?: string) {
  return (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
}

/** 计算一条导入记录与系统的匹配结果 */
function computeMatch(row: ImportRow, allMerchants: Merchant[]): MatchItem {
  let best: Merchant | undefined;
  let bestScore = 0;
  const candidateMatches: Merchant[] = [];
  for (const m of allMerchants) {
    const score =
      (eq(m.merchantName, row.商户名称) ? 1 : 0) +
      (eq(m.aggregatedMerchantId, row.聚合商户号) ? 1 : 0) +
      (eq(m.legalPerson, row.法人姓名) ? 1 : 0) +
      (eq(m.salesPerson, row.所属业务员) ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
    if (score >= 1) candidateMatches.push(m);
  }
  // 分类：命中 4 个字段=已匹配；命中 2~3 个字段=异常（命中1~2，即未命中2~3）；
  // 命中 0~1 个字段=未匹配（未命中 3~4 个字段）
  const category: CategoryKey = bestScore === 4 ? 'matched' : bestScore <= 1 ? 'unmatched' : 'abnormal';
  return { idx: 0, row, matchedMerchant: best, score: bestScore, category, candidateMatches };
}

/** 根据选中的系统商户，生成异常原因（列出不符字段） */
function buildAbnormalReason(row: ImportRow, merchant: Merchant): string {
  const mismatches: string[] = [];
  if (!eq(merchant.merchantName, row.商户名称)) {
    mismatches.push(`商户名称不符（导入「${row.商户名称 || '空'}」，系统「${merchant.merchantName}」）`);
  }
  if (!eq(merchant.aggregatedMerchantId, row.聚合商户号)) {
    mismatches.push(`聚合商户号不符（导入「${row.聚合商户号 || '空'}」，系统「${merchant.aggregatedMerchantId}」）`);
  }
  if (!eq(merchant.legalPerson, row.法人姓名)) {
    mismatches.push(`法人姓名不符（导入「${row.法人姓名 || '空'}」，系统「${merchant.legalPerson || '空'}」）`);
  }
  if (!eq(merchant.salesPerson, row.所属业务员)) {
    mismatches.push(`所属业务员不符（导入「${row.所属业务员 || '空'}」，系统「${merchant.salesPerson || '空'}」）`);
  }
  return mismatches.length ? `异常原因：${mismatches.join('；')}` : '异常原因：信息基本一致，请确认';
}

/** 入网审核状态标签配色：预检中/终审中=红，审核通过=蓝，其余=绿 */
function AuditStatusTag({ status }: { status?: string }) {
  const s = (status || '').trim();
  const cls =
    s === '预检中' || s === '终审中'
      ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/25 dark:text-rose-300'
      : s === '审核通过'
        ? 'bg-sky-50 text-sky-600 dark:bg-sky-900/25 dark:text-sky-300'
        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/25 dark:text-emerald-300';
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {s || '—'}
    </span>
  );
}

export default function ImportClearMerchantDataModal({ open, onClose, merchants }: Props) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [rowStates, setRowStates] = useState<Record<number, RowState>>({});
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('matched');
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [infoExpanded, setInfoExpanded] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { addBindRecords } = useInventoryStore();
  const appendClearRecords = useClearRecordsStore((s) => s.appendClearRecords);

  function resetState() {
    setCurrentStep(0);
    setFileName('');
    setRowCount(0);
    setImportRows([]);
    setRowStates({});
    setSelectedCategory('matched');
    setDragActive(false);
    setSubmitting(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  /** 发起清除：loading 3 秒后自动解绑设备、写入清除申请，并进入完成态 */
  function handleSubmitClear() {
    if (submitting) return;
    setSubmitting(true);
    window.setTimeout(() => {
      const items = readyClearItems;
      const unbindRecords = buildAutoUnbindRecords(items);
      if (unbindRecords.length) addBindRecords(unbindRecords);
      const clearRecords = buildClearRecords(items);
      if (clearRecords.length) appendClearRecords(clearRecords);
      setSubmitting(false);
      showToast(
        unbindRecords.length ? `已提交清除申请，并自动解绑 ${unbindRecords.length} 台设备` : '已提交申请',
        'success',
      );
      setCurrentStep(2);
    }, 3000);
  }

  /** 用导入行里的「清除原因」初始化用户态，保证导入即可见并可继续修改 */
  function buildRowStates(rows: ImportRow[]): Record<number, RowState> {
    const states: Record<number, RowState> = {};
    rows.forEach((r, i) => {
      states[i] = { ...EMPTY_ROW_STATE, reasonText: (r.清除原因 || '').trim() };
    });
    return states;
  }

  /** 加载演示数据：覆盖已匹配 / 异常 / 未匹配三类，并预填部分清除原因 */
  function loadDemoData() {
    const rows: ImportRow[] = [];
    // 已匹配：字段与系统商户完全一致（前 18 条）
    const matchedSrc = merchants.slice(0, 18);
    matchedSrc.forEach((m, i) => {
      rows.push({
        商户名称: m.merchantName || '',
        聚合商户号: m.aggregatedMerchantId || '',
        法人姓名: m.legalPerson || '',
        所属业务员: m.salesPerson || '',
        清除原因: i < 6 ? '系统长期无交易记录，按规则自动清除' : '',
      });
    });
    // 异常：命中 2 个字段（仅商户名称、聚合商户号一致，法人与业务员不符），提供系统匹配候选
    const abSrc = merchants.slice(18, 22);
    abSrc.forEach((m, i) => {
      rows.push({
        商户名称: m.merchantName || '',
        聚合商户号: m.aggregatedMerchantId || '',
        法人姓名: '错填法人',
        所属业务员: '错填业务员',
        清除原因: i < 2 ? '该商户信息存在出入，核实后清除' : '',
      });
    });
    // 未匹配：四个字段均与系统不符（命中 0 个字段）
    ['未匹配商户一', '未匹配商户二', '未匹配商户三'].forEach((name, i) => {
      rows.push({
        商户名称: name,
        聚合商户号: `999900000000${i}`,
        法人姓名: '未知',
        所属业务员: '未知',
        清除原因: '',
      });
    });
    setFileName('演示数据.xlsx');
    setRowCount(rows.length);
    setImportRows(rows);
    setRowStates(buildRowStates(rows));
    setSelectedCategory('matched');
    showToast('已选择演示文件，共 ' + rows.length + ' 条数据', 'success');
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
        alert('未能解析到有效的商户数据行，请确认文件格式！');
        return;
      }
      setFileName(file.name);
      setRowCount(parsed.length);
      setImportRows(parsed);
      setRowStates(buildRowStates(parsed));
      setSelectedCategory('matched');
    } catch (err) {
      console.error('清除商户数据表格解析失败:', err);
      alert('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！');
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

  /** 确认导入：直接进入核实信息步（无过场动画） */
  function handleConfirmImport() {
    if (!fileName) {
      alert('请先导入表格文件');
      return;
    }
    setCurrentStep(1);
  }

  /** 计算所有导入行的匹配结果，并按三类分组 */
  const allMatches = useMemo<MatchItem[]>(() => {
    return importRows.map((row, idx) => {
      const m = computeMatch(row, merchants);
      m.idx = idx;
      return m;
    });
  }, [importRows, merchants]);

  const grouped = useMemo(() => {
    const g: Record<CategoryKey, MatchItem[]> = { matched: [], abnormal: [], unmatched: [] };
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

  /** 可提交清除的商户：已匹配（原因完整） + 异常（已选系统匹配商户且原因完整） */
  const readyClearItems = useMemo(() => {
    const list: MatchItem[] = [];
    grouped.matched.forEach((m) => {
      if (reasonValid(m.idx)) list.push(m);
    });
    grouped.abnormal.forEach((m) => {
      const st = getRowState(m.idx);
      if (st.selectedMatchId && reasonValid(m.idx)) list.push(m);
    });
    return list;
  }, [grouped, rowStates]);

  const clearReadyCount = readyClearItems.length;

  function setReasonText(idx: number, text: string) {
    setRowStates((prev) => ({ ...prev, [idx]: { ...(prev[idx] || EMPTY_ROW_STATE), reasonText: text } }));
  }
  function setSelectedMatch(idx: number, merchantId: string) {
    setRowStates((prev) => ({ ...prev, [idx]: { ...(prev[idx] || EMPTY_ROW_STATE), selectedMatchId: merchantId } }));
  }

  /** 提交时为每个商户的每台设备生成一条解绑记录 */
  function buildAutoUnbindRecords(items: MatchItem[]) {
    const records: Omit<BindRecordItem, 'id' | 'actionTime'>[] = [];
    items.forEach((item) => {
      const merchant = item.matchedMerchant ?? merchants.find((m) => m.id === getRowState(item.idx).selectedMatchId);
      const devices = merchant ? getMerchantDevices(merchant) : [];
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
      const merchant = item.matchedMerchant ?? merchants.find((m) => m.id === getRowState(item.idx).selectedMatchId);
      const st = getRowState(item.idx);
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
        thirdPartyMerchantId: merchant?.thirdPartyMerchantId || '—',
        operator: OPERATOR,
        operatorAccount: merchant?.salesPersonAccount || '—',
        clearType: item.category === 'abnormal' ? '异常匹配清除' : '正常清除',
        clearReason: st.reasonText.trim(),
        source: '管理后台',
        auditPerson: '',
        auditTime: '',
        clearTime: '—',
        deviceBinding: merchant && getMerchantDevices(merchant).length ? `已绑定（${getMerchantDevices(merchant).length} 台，申请清除时自动解绑）` : '未绑定',
        serviceFeeRefund: '已退还',
        serviceFeeRefundTime: '—',
        orgStructure: merchant?.teamName || '—',
        salesmanName: item.row.所属业务员 || merchant?.salesPerson || '—',
      };
    });
  }

  /** 分类导出当前选中的分类 */
  function handleExportCategory() {
    const rows: Record<string, string>[] = [];
    if (selectedCategory === 'matched') {
      grouped.matched.forEach((m) => {
        rows.push({
          商户名称: m.row.商户名称 || '',
          聚合商户号: m.row.聚合商户号 || '',
          所属通道: m.matchedMerchant?.channel || '',
          法人姓名: m.row.法人姓名 || '',
          所属业务员: m.row.所属业务员 || '',
          入网审核状态: m.matchedMerchant?.auditStatus || '',
          三方商户号: m.matchedMerchant?.thirdPartyMerchantId || '',
          清除原因: getRowState(m.idx).reasonText || '',
        });
      });
    } else if (selectedCategory === 'abnormal') {
      grouped.abnormal.forEach((m) => {
        const st = getRowState(m.idx);
        const sel = merchants.find((x) => x.id === st.selectedMatchId);
        rows.push({
          商户名称: m.row.商户名称 || '',
          聚合商户号: m.row.聚合商户号 || '',
          法人姓名: m.row.法人姓名 || '',
          所属业务员: m.row.所属业务员 || '',
          系统中的匹配商户: sel ? `${sel.merchantName}（${sel.aggregatedMerchantId}）` : '未选择',
          异常原因: sel ? buildAbnormalReason(m.row, sel) : '',
          清除原因: st.reasonText || '',
        });
      });
    } else {
      grouped.unmatched.forEach((m) => {
        rows.push({
          商户名称: m.row.商户名称 || '',
          聚合商户号: m.row.聚合商户号 || '',
          法人姓名: m.row.法人姓名 || '',
          所属业务员: m.row.所属业务员 || '',
        });
      });
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 提示: '暂无可导出的数据' }]);
    XLSX.utils.book_append_sheet(wb, ws, '清除商户数据');
    const name = selectedCategory === 'matched' ? '已匹配商户' : selectedCategory === 'abnormal' ? '异常商户' : '未匹配商户';
    XLSX.writeFile(wb, `${name}.xlsx`);
    showToast('导出成功', 'success');
  }

  const exportLabel =
    selectedCategory === 'matched' ? '导出已匹配商户' : selectedCategory === 'abnormal' ? '导出异常商户' : '导出未匹配商户';

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
        {toast && (
          <div className="absolute right-4 top-4 z-[200] animate-in fade-in slide-in-from-top-4 duration-200">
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
          <div className="mt-5 flex items-center gap-2">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className="flex items-center gap-2">
                  {i < currentStep ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white shadow-md shadow-emerald-500/25">
                      <Check size={16} />
                    </div>
                  ) : i === currentStep ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white shadow-md shadow-primary-600/25">
                      {i + 1}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-400">
                      {i + 1}
                    </div>
                  )}
                  <span className={`text-sm font-medium ${i <= currentStep ? 'text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-400 dark:text-zinc-500'}`}>
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && <div className={`h-px flex-1 min-w-[24px] ${i < currentStep ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-zinc-700'}`} />}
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
                    导入表格按「商户名称、聚合商户号、法人姓名、所属业务员」四个字段与系统商户逐一比对。四个字段全部命中为
                    <span className="font-semibold">已匹配商户</span>；命中 1~2 个字段（即未命中 2~3 个字段）为<span className="font-semibold">异常商户</span>；未命中 3~4 个字段（即仅命中 0~1 个字段）为
                    <span className="font-semibold">未匹配商户</span>。
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">清除说明：</span>
                    异常商户需在「系统中的匹配商户」中选择唯一对应的系统商户，系统将据此自动核对差异并生成异常原因；每一条商户均需填写不少于
                    <span className="font-semibold">5 个字</span>的清除原因后方可提交清除申请，设备将在提交时自动解绑。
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
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-zinc-700 dark:bg-zinc-800/60">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">1. 下载标准导入 Excel 模板</h4>
                <button
                  onClick={() => {
                    downloadTemplate();
                    showToast('清除商户数据导入模板下载成功', 'success');
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-all hover:bg-slate-100 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  <FileDown size={16} className="text-slate-500" />
                  <span>下载《清除商户数据导入模板.xlsx》</span>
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
                <button
                  onClick={loadDemoData}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition-all hover:bg-emerald-600 active:scale-[0.97] cursor-pointer"
                >
                  选择文件
                </button>
                {fileName && (
                  <div className="mt-4 flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                    <CheckCircle2 size={16} />
                    <span className="font-medium">{fileName}</span>
                    <span className="text-xs opacity-80">（共 {rowCount} 条数据）</span>
                  </div>
                )}
              </div>
            </div>
          ) : currentStep === 1 ? (
            <div className="flex items-start gap-4">
              {/* 左侧：三类分类 + 数量（sticky 固定，右侧滚动时保持不动） */}
              <div className="w-24 shrink-0 space-y-2 sticky top-0">
                {(
                  [
                    { key: 'matched', label: '已匹配商户', color: 'emerald' },
                    { key: 'abnormal', label: '异常商户', color: 'amber' },
                    { key: 'unmatched', label: '未匹配商户', color: 'slate' },
                  ] as { key: CategoryKey; label: string; color: string }[]
                ).map((cat) => {
                  const active = selectedCategory === cat.key;
                  const count = grouped[cat.key].length;
                  return (
                    <button
                      key={cat.key}
                      onClick={() => setSelectedCategory(cat.key)}
                      className={`flex w-full flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-primary-500 bg-primary-50 dark:border-primary-400 dark:bg-primary-950/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800/60 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`text-xs font-semibold leading-tight ${active ? 'text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-zinc-300'}`}>
                        {cat.label}
                      </span>
                      <span
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                          cat.color === 'emerald'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : cat.color === 'amber'
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 右侧：选中分类的商户列表（随页面上下滚动） */}
              <div className="flex-1 min-w-0">
                {selectedCategory === 'matched' && (
                  <MatchedTable items={grouped.matched} rowStates={rowStates} onReasonText={setReasonText} emptyState={EMPTY_ROW_STATE} />
                )}
                {selectedCategory === 'abnormal' && (
                  <AbnormalTable items={grouped.abnormal} merchants={merchants} rowStates={rowStates} onReasonText={setReasonText} onSelectMatch={setSelectedMatch} emptyState={EMPTY_ROW_STATE} />
                )}
                {selectedCategory === 'unmatched' && <UnmatchedTable items={grouped.unmatched} emptyState={EMPTY_ROW_STATE} />}
              </div>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <CheckCircle2 size={32} />
                </div>
                <h4 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">操作已提交</h4>
                <p className="inline-flex flex-wrap items-center justify-center gap-1 text-xs text-slate-900 dark:text-zinc-100">
                  可前往
                  <button
                    onClick={() => {
                      onClose();
                      navigate('/merchant/clear-records');
                    }}
                    className="font-semibold hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    清除商户记录
                  </button>
                  页面查看审核进度
                </p>
              </div>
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
        {currentStep === 1 && (
          <div className="flex justify-end gap-3 border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
            <span className="inline-flex items-center text-xs text-slate-500 dark:text-zinc-400">导出当前分类</span>
            <button
              onClick={handleExportCategory}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
            >
              {exportLabel}
            </button>
            <button
              onClick={handleSubmitClear}
              disabled={submitting || clearReadyCount === 0}
              className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="animate-spin" size={16} />
                  提交中…
                </span>
              ) : (
                `申请清除（${clearReadyCount}）`
              )}
            </button>
          </div>
        )}
        {currentStep === 2 && (
          <div className="flex justify-end border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
            <button
              onClick={handleClose}
              className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] cursor-pointer"
            >
              完成
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const cell = 'px-3 py-2.5 text-sm align-top';

function MatchedTable({
  items,
  rowStates,
  onReasonText,
  emptyState,
}: {
  items: MatchItem[];
  rowStates: Record<number, RowState>;
  onReasonText: (idx: number, text: string) => void;
  emptyState: RowState;
}) {
  if (items.length === 0) return <EmptyHint />;
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-zinc-700">
      <table className="w-full table-fixed text-left">
        <colgroup>
          <col className="w-[13%]" />
          <col className="w-[14%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[11%]" />
          <col className="w-[14%]" />
          <col className="w-[18%]" />
        </colgroup>
        <thead className="bg-[#f8faff] dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400">
          <tr>
            <Th>商户名称</Th>
            <Th>聚合商户号</Th>
            <Th>所属通道</Th>
            <Th>法人姓名</Th>
            <Th>所属业务员</Th>
            <Th>入网审核状态</Th>
            <Th>三方商户号</Th>
            <Th>清除原因</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {items.map((m) => {
            const st = rowStates[m.idx] || emptyState;
            const valid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
            return (
              <tr key={m.idx} className="text-slate-700 dark:text-zinc-300">
                <Td className="font-medium break-words">{m.row.商户名称 || '—'}</Td>
                <Td className="font-mono break-all">{m.row.聚合商户号 || '—'}</Td>
                <Td className="break-words">{m.matchedMerchant?.channel || '—'}</Td>
                <Td className="break-words">{m.row.法人姓名 || '—'}</Td>
                <Td className="break-words">{m.row.所属业务员 || '—'}</Td>
                <Td>
                  <AuditStatusTag status={m.matchedMerchant?.auditStatus} />
                </Td>
                <Td className="font-mono break-all">{m.matchedMerchant?.thirdPartyMerchantId || '—'}</Td>
                <Td>
                  <textarea
                    value={st.reasonText || ''}
                    onChange={(e) => onReasonText(m.idx, e.target.value)}
                    placeholder="请填写不少于5个字的清除原因"
                    className={`h-16 w-full resize-none rounded-lg border px-2.5 py-2 text-sm outline-none transition-all ${
                      valid
                        ? 'border-emerald-300 bg-emerald-50/40 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:bg-emerald-900/15 dark:border-emerald-800'
                        : 'border-slate-200 bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-800'
                    }`}
                  />
                  {valid && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-emerald-600">
                      <CheckCircle2 size={11} /> 已填写完整
                    </p>
                  )}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AbnormalTable({
  items,
  merchants,
  rowStates,
  onReasonText,
  onSelectMatch,
  emptyState,
}: {
  items: MatchItem[];
  merchants: Merchant[];
  rowStates: Record<number, RowState>;
  onReasonText: (idx: number, text: string) => void;
  onSelectMatch: (idx: number, merchantId: string) => void;
  emptyState: RowState;
}) {
  if (items.length === 0) return <EmptyHint />;
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-zinc-700">
      <table className="w-full table-fixed text-left">
        <colgroup>
          <col className="w-[12%]" />
          <col className="w-[13%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[19%]" />
          <col className="w-[18%]" />
          <col className="w-[18%]" />
        </colgroup>
        <thead className="bg-[#f8faff] dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400">
          <tr>
            <Th>商户名称</Th>
            <Th>聚合商户号</Th>
            <Th>法人姓名</Th>
            <Th>所属业务员</Th>
            <Th>系统中的匹配商户</Th>
            <Th>异常原因</Th>
            <Th>清除原因</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {items.map((m) => {
            const st = rowStates[m.idx] || emptyState;
            const selected = merchants.find((x) => x.id === st.selectedMatchId);
            const reason = selected ? buildAbnormalReason(m.row, selected) : '';
            const valid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
            return (
              <tr
                key={m.idx}
                className={`text-slate-700 dark:text-zinc-300 ${selected && valid ? 'bg-emerald-50/60 dark:bg-emerald-900/20' : ''}`}
              >
                <Td className="font-medium break-words">{m.row.商户名称 || '—'}</Td>
                <Td className="font-mono break-all">{m.row.聚合商户号 || '—'}</Td>
                <Td className="break-words">{m.row.法人姓名 || '—'}</Td>
                <Td className="break-words">{m.row.所属业务员 || '—'}</Td>
                <Td>
                  <select
                    value={st.selectedMatchId || ''}
                    onChange={(e) => onSelectMatch(m.idx, e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <option value="">请选择匹配商户</option>
                    {m.candidateMatches.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.merchantName}（{c.aggregatedMerchantId} / {c.legalPerson || '—'} / {c.salesPerson || '—'}）
                      </option>
                    ))}
                  </select>
                </Td>
                <Td className="text-xs leading-relaxed text-amber-700 dark:text-amber-300 break-words">{reason || '请先选择系统中的匹配商户'}</Td>
                <Td>
                  <textarea
                    value={st.reasonText || ''}
                    onChange={(e) => onReasonText(m.idx, e.target.value)}
                    placeholder="请填写不少于5个字的清除原因"
                    className={`h-16 w-full resize-none rounded-lg border px-2.5 py-2 text-sm outline-none transition-all ${
                      valid
                        ? 'border-emerald-300 bg-emerald-50/40 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:bg-emerald-900/15 dark:border-emerald-800'
                        : 'border-slate-200 bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-800'
                    }`}
                  />
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function UnmatchedTable({ items, emptyState: _ }: { items: MatchItem[]; emptyState: RowState }) {
  if (items.length === 0) return <EmptyHint />;
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-zinc-700">
      <table className="w-full table-fixed text-left">
        <colgroup>
          <col className="w-[25%]" />
          <col className="w-[25%]" />
          <col className="w-[25%]" />
          <col className="w-[25%]" />
        </colgroup>
        <thead className="bg-[#f8faff] dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400">
          <tr>
            <Th>商户名称</Th>
            <Th>聚合商户号</Th>
            <Th>法人姓名</Th>
            <Th>所属业务员</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {items.map((m) => (
            <tr key={m.idx} className="text-slate-700 dark:text-zinc-300">
              <Td className="font-medium break-words">{m.row.商户名称 || '—'}</Td>
              <Td className="font-mono break-all">{m.row.聚合商户号 || '—'}</Td>
              <Td className="break-words">{m.row.法人姓名 || '—'}</Td>
              <Td className="break-words">{m.row.所属业务员 || '—'}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className={`${cell} font-semibold whitespace-nowrap`}>{children}</th>;
}
function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`${cell} ${className}`}>{children}</td>;
}

function EmptyHint() {
  return <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-xs text-slate-400 dark:border-zinc-700">暂无该分类的商户</div>;
}
