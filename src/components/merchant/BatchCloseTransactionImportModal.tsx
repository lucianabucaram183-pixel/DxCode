import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Drawer } from 'antd';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, XCircle, Download, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useCloseApplyStore } from '../../utils/closeTransaction';
import { useClearRecordsStore } from '../../utils/clearRecords';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditDetailRow } from '../../utils/batchAudit';
import { formatNow } from '../../utils/merchantStorage';
import Pagination from '../ui/Pagination';

interface Props {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
  /** 当前操作人（写入审核表提交人） */
  operator: string;
  /** 确认提交后回调：由父级写入关停申请 store 并弹 toast，随后关闭抽屉 */
  onSubmitted: (matched: Merchant[]) => void;
}

/** 步骤定义（与导入清除商户数据一致） */
const STEPS = [
  { key: 'import', label: '导入表格' },
  { key: 'verify', label: '核实信息并勾选' },
  { key: 'confirm', label: '提交关停交易申请' },
] as const;

/** 导入记录字段：必填 = 商户名称 + 申请关停原因 +（聚合商户号 / 三方商户号 二选一） */
type ImportRow = {
  商户名称: string;
  三方商户号: string;
  聚合商户号: string;
  申请关停原因: string;
};

const IMPORT_COLUMNS: (keyof ImportRow)[] = ['商户名称', '三方商户号', '聚合商户号', '申请关停原因'];

/** 下载标准导入模版（表头下方标注必填/选填） */
function downloadTemplate() {
  const headers = ['商户名称', '聚合商户号', '三方商户号', '申请关停原因'];
  const required = ['（必填）', '（必填，与三方商户号二选一）', '（必填，与聚合商户号二选一）', '（必填）'];
  const example = [['示例商户名称', '8392017564839201', '800000009', '商户主动申请关停']];
  const ws = XLSX.utils.aoa_to_sheet([headers, required, ...example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '批量关停交易模版');
  XLSX.writeFile(wb, '批量关停交易导入模版.xlsx');
}

/** 定位表头行索引 */
function findHeaderRowIdx(rawData: any[][]): number {
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (rowStr.includes('商户') || rowStr.includes('三方') || rowStr.includes('聚合')) {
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
    申请关停原因: ['关停原因', '申请原因'],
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
      申请关停原因: getVal(row, '申请关停原因'),
    });
  }
  return rows;
}

/** 单条导入记录的匹配结果：已匹配 / 异常 两类 */
type MatchItem = {
  idx: number;
  row: ImportRow;
  matchedMerchant?: Merchant;
  abnormalReason: string;
  category: 'matched' | 'abnormal';
};

/** 字段级相等比较（去空格、大小写不敏感） */
function eq(a?: string, b?: string) {
  return (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();
}

/**
 * 计算一条导入记录与系统的匹配结果：
 * - 必填：商户名称；聚合商户号 / 三方商户号 二选一；
 * - 匹配规则：商户名称必须一致，且按上传的商户号类型匹配对应字段
 *   （上传聚合商户号则匹配聚合商户号，上传三方商户号则匹配三方商户号）；
 * - 异常：找不到商户 / 已清除 / 已关停 / 已申请关停 / 已申请清除 / 必填缺失 / 字段不符。
 */
function computeMatch(
  row: ImportRow,
  allMerchants: Merchant[],
  pendingClearIds: Set<string>,
  pendingCloseIds: Set<string>,
  pendingClearKeys?: Set<string>,
  pendingCloseKeys?: Set<string>,
): MatchItem {
  const name = row.商户名称.trim();
  const agg = row.聚合商户号.trim();
  const three = row.三方商户号.trim();

  // 必填校验
  const requiredReasons: string[] = [];
  if (!name) requiredReasons.push('商户名称为空');
  if (!agg && !three) requiredReasons.push('聚合商户号 / 三方商户号均未填写');
  if (!row.申请关停原因.trim()) requiredReasons.push('申请关停原因为空');
  if (requiredReasons.length > 0) {
    return { idx: 0, row, abnormalReason: requiredReasons.join('；'), category: 'abnormal' };
  }

  // 候选：名称一致，或上传商户号与对应字段一致
  const candidates = allMerchants.filter((m) => {
    if (eq(m.merchantName, name)) return true;
    if (agg && eq(m.aggregatedMerchantId, agg)) return true;
    if (three && eq(m.thirdPartyMerchantId, three)) return true;
    return false;
  });

  if (candidates.length === 0) {
    return { idx: 0, row, abnormalReason: '系统内未找到匹配商户', category: 'abnormal' };
  }

  // 优选：名称 + 上传商户号双重一致
  const best =
    candidates.find((m) => eq(m.merchantName, name) && ((agg && eq(m.aggregatedMerchantId, agg)) || (three && eq(m.thirdPartyMerchantId, three)))) ||
    candidates.find((m) => eq(m.merchantName, name)) ||
    candidates[0];

  const reasons: string[] = [];
  if (!eq(best.merchantName, name)) {
    reasons.push('商户名称不符');
  }
  if (agg && !eq(best.aggregatedMerchantId, agg)) {
    reasons.push(best.aggregatedMerchantId ? '聚合商户号不符' : '系统内该商户无聚合商户号');
  }
  if (three && !eq(best.thirdPartyMerchantId, three)) {
    reasons.push(best.thirdPartyMerchantId ? '三方商户号不符' : '系统内该商户无三方商户号');
  }
  if ((best.merchantStatus || '').trim() === '已清除') {
    reasons.push('该商户在系统内状态为「已清除」');
  }
  if (best.transactionStatus === '关停' && (best.merchantStatus || '').trim() !== '已清除') {
    reasons.push('该商户交易状态已为「关停」');
  }
  const keyOf = (v?: string) => (v || '').trim().toLowerCase();
  const hitKeys = (keys?: Set<string>) =>
    !!keys &&
    ((!!best.merchantName && keys.has(keyOf(best.merchantName))) ||
      (!!best.thirdPartyMerchantId && keys.has(keyOf(best.thirdPartyMerchantId))) ||
      (!!best.aggregatedMerchantId && keys.has(keyOf(best.aggregatedMerchantId))));
  if (pendingCloseIds.has(best.id) || hitKeys(pendingCloseKeys)) {
    reasons.push('该商户已申请关停，等待审核中');
  }
  if (pendingClearIds.has(best.id) || hitKeys(pendingClearKeys)) {
    reasons.push('该商户已申请清除，等待审核中');
  }

  if (reasons.length > 0) {
    return { idx: 0, row, matchedMerchant: best, abnormalReason: reasons.join('；'), category: 'abnormal' };
  }
  return { idx: 0, row, matchedMerchant: best, abnormalReason: '', category: 'matched' };
}

export default function BatchCloseTransactionImportModal({ open, onClose, merchants, operator, onSubmitted }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [dragActive, setDragActive] = useState(false);

  /** 已匹配商户的勾选态（是否纳入本次关停申请） */
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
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

  /** 已申请清除 / 已申请关停 的内存数据（用于异常识别） */
  const addedClearRecords = useClearRecordsStore((s) => s.addedRecords);
  const addedCloseRecords = useCloseApplyStore((s) => s.addedRecords);
  /** 批量审核表中待审核申请：提交后再次导入需识别为异常 */
  const addedApps = useBatchAuditStore((s) => s.addedApplications);
  /** 演示数据：强制视为「已申请清除 / 已申请关停、等待审核中」的商户 id */
  const [demoPendingClearIds, setDemoPendingClearIds] = useState<string[]>([]);
  const [demoPendingCloseIds, setDemoPendingCloseIds] = useState<string[]>([]);
  /** 待审核批量申请涉及的商户标识（名称 / 三方商户号 / 聚合商户号），按申请类型区分关停/清除 */
  const { pendingCloseKeys, pendingClearKeys } = useMemo(() => {
    const closeKeys = new Set<string>();
    const clearKeys = new Set<string>();
    const add = (set: Set<string>, v?: string) => {
      const t = (v || '').trim().toLowerCase();
      if (t) set.add(t);
    };
    addedApps
      .filter((a) => a.auditStatus === '待审核')
      .forEach((a) =>
        a.details.forEach((d) => {
          const target = a.type === '批量关停' ? closeKeys : clearKeys;
          add(target, d.merchantName);
          add(target, d.thirdPartyMerchantId);
          add(target, d.aggregatedMerchantId);
        }),
      );
    return { pendingCloseKeys: closeKeys, pendingClearKeys: clearKeys };
  }, [addedApps]);
  const pendingClearIds = useMemo(
    () =>
      new Set<string>([
        ...addedClearRecords.filter((r) => r.auditStatus === '待审核').map((r) => r.merchantId || ''),
        ...demoPendingClearIds,
      ]),
    [addedClearRecords, demoPendingClearIds],
  );
  const pendingCloseIds = useMemo(
    () =>
      new Set<string>([
        ...addedCloseRecords.filter((r) => r.auditStatus === '待审核').map((r) => r.merchantId || ''),
        ...demoPendingCloseIds,
      ]),
    [addedCloseRecords, demoPendingCloseIds],
  );

  function resetState() {
    setCurrentStep(0);
    setFileName('');
    setRowCount(0);
    setImportRows([]);
    setCheckedMap({});
    setDragActive(false);
    setSubmitting(false);
    setDemoPendingClearIds([]);
    setDemoPendingCloseIds([]);
    setConfirmOpen(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 3000);
  }

  /** 加载演示数据：覆盖可关停 + 各类异常（已关闭/已清除/找不到/已申请关停/已申请清除） */
  function loadDemoData() {
    const openOnes = merchants.filter(
      (m) => m.transactionStatus === '开启' && (m.merchantStatus || '').trim() !== '已清除',
    );
    const closed = merchants.find((m) => m.transactionStatus === '关停');
    const cleared = merchants.find((m) => (m.merchantStatus || '').trim() === '已清除');
    const rows: ImportRow[] = [];

    // 可直接关停：两个开启商户（聚合 + 三方各一）
    if (openOnes[0]) {
      rows.push({ 商户名称: openOnes[0].merchantName || '', 聚合商户号: openOnes[0].aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' });
    }
    if (openOnes[1]) {
      rows.push({ 商户名称: openOnes[1].merchantName || '', 聚合商户号: '', 三方商户号: openOnes[1].thirdPartyMerchantId || '', 申请关停原因: '商户主动申请关停' });
    }
    // 再补三条可直接关停的开启商户（交替使用聚合号 / 三方号）
    [4, 5, 6].forEach((i, k) => {
      const m = openOnes[i];
      if (!m) return;
      rows.push(
        k % 2 === 0
          ? { 商户名称: m.merchantName || '', 聚合商户号: m.aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' }
          : { 商户名称: m.merchantName || '', 聚合商户号: '', 三方商户号: m.thirdPartyMerchantId || '', 申请关停原因: '商户主动申请关停' },
      );
    });
    // 已关闭异常
    if (closed) {
      rows.push({ 商户名称: closed.merchantName || '', 聚合商户号: closed.aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' });
    }
    // 已清除异常
    if (cleared) {
      rows.push({ 商户名称: cleared.merchantName || '', 聚合商户号: cleared.aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' });
    }
    // 找不到商户异常
    rows.push({ 商户名称: '不存在科技有限公司', 聚合商户号: '9992017564839999', 三方商户号: '999999999', 申请关停原因: '商户主动申请关停' });

    // 已申请关停 / 已申请清除：以真实开启商户为对象，演示时强制视为「等待审核中」
    const demoPendingClose = openOnes[2];
    const demoPendingClear = openOnes[3] || openOnes[2];
    const newPendingCloseIds: string[] = [];
    const newPendingClearIds: string[] = [];
    if (demoPendingClose) {
      rows.push({ 商户名称: demoPendingClose.merchantName || '', 聚合商户号: demoPendingClose.aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' });
      newPendingCloseIds.push(demoPendingClose.id);
    }
    if (demoPendingClear) {
      rows.push({ 商户名称: demoPendingClear.merchantName || '', 聚合商户号: demoPendingClear.aggregatedMerchantId || '', 三方商户号: '', 申请关停原因: '商户主动申请关停' });
      newPendingClearIds.push(demoPendingClear.id);
    }

    setFileName('演示数据.xlsx');
    setRowCount(rows.length);
    setImportRows(rows);
    setCheckedMap(buildCheckedMap(rows));
    setDemoPendingCloseIds(newPendingCloseIds);
    setDemoPendingClearIds(newPendingClearIds);
    showToast('已选择演示文件，共 ' + rows.length + ' 条数据', 'success');
  }

  /** 用导入行初始化勾选态：已匹配默认勾选 */
  function buildCheckedMap(rows: ImportRow[]): Record<number, boolean> {
    const map: Record<number, boolean> = {};
    rows.forEach((r, i) => {
      const item = computeMatch(r, merchants, pendingClearIds, pendingCloseIds, pendingClearKeys, pendingCloseKeys);
      map[i] = item.category === 'matched';
    });
    return map;
  }

  async function processFile(file: File | null) {
    if (!file) return;
    try {
      let rawData: any[][];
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
      setCheckedMap(buildCheckedMap(parsed));
    } catch (err) {
      console.error('批量关停交易表格解析失败:', err);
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
      const m = computeMatch(row, merchants, pendingClearIds, pendingCloseIds, pendingClearKeys, pendingCloseKeys);
      m.idx = idx;
      return m;
    });
  }, [importRows, merchants, pendingClearIds, pendingCloseIds, pendingClearKeys, pendingCloseKeys]);

  const grouped = useMemo(() => {
    const g: Record<'matched' | 'abnormal', MatchItem[]> = { matched: [], abnormal: [] };
    allMatches.forEach((m) => g[m.category].push(m));
    return g;
  }, [allMatches]);

  function isChecked(idx: number) {
    return checkedMap[idx] ?? false;
  }
  function setChecked(idx: number, checked: boolean) {
    setCheckedMap((prev) => ({ ...prev, [idx]: checked }));
  }

  /** 本次可提交关停的商户：已匹配 + 已勾选 */
  const readyCloseItems = useMemo(() => grouped.matched.filter((m) => isChecked(m.idx)), [grouped, checkedMap]);
  const closeReadyCount = readyCloseItems.length;

  /** 导出异常数据（含异常原因） */
  function handleExportAbnormal() {
    const rows = grouped.abnormal.map((m) => ({
      商户名称: m.row.商户名称 || '',
      三方商户号: m.row.三方商户号 || '',
      聚合商户号: m.row.聚合商户号 || '',
      申请关停原因: m.row.申请关停原因 || '',
      系统匹配商户: m.matchedMerchant ? `${m.matchedMerchant.merchantName}（${m.matchedMerchant.aggregatedMerchantId || '—'}）` : '无',
      系统匹配三方商户号: m.matchedMerchant?.thirdPartyMerchantId || '无',
      系统匹配聚合商户号: m.matchedMerchant?.aggregatedMerchantId || '无',
      异常原因: m.abnormalReason,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 提示: '暂无可导出的异常数据' }]);
    XLSX.utils.book_append_sheet(wb, ws, '批量关停交易异常数据');
    XLSX.writeFile(wb, '批量关停交易异常数据.xlsx');
    showToast('异常数据导出成功', 'success');
  }

  /** 第三步入口：点击「确认提交申请」弹出二次确认弹窗（对应步骤条的第三步） */
  function openSubmitConfirm() {
    if (submitting || closeReadyCount === 0) return;
    setCurrentStep(2);
    setConfirmOpen(true);
  }

  /** 确认提交：生成批量审核申请（提交至「批量审核表」），随后关闭抽屉 */
  function handleConfirmSubmit() {
    if (submitting || closeReadyCount === 0) return;
    setSubmitting(true);
    window.setTimeout(() => {
      const items = readyCloseItems;
      const now = formatNow();
      // 构建批量审核申请明细，提交至「批量审核表」
      const details: BatchAuditDetailRow[] = items.map((m) => {
        const merchant = m.matchedMerchant!;
        return {
          merchantName: merchant.merchantName,
          thirdPartyMerchantId: merchant.thirdPartyMerchantId,
          aggregatedMerchantId: merchant.aggregatedMerchantId,
          reason: m.row.申请关停原因.trim() || '导入批量关停交易申请',
        };
      });
      useBatchAuditStore.getState().appendApplication({
        id: nextBatchAuditId(),
        type: '批量关停',
        count: items.length,
        channel: items[0]?.matchedMerchant?.channel || '—',
        applicant: operator,
        applyTime: now,
        auditStatus: '待审核',
        auditor: '—',
        auditTime: '—',
        details,
      });
      setSubmitting(false);
      setConfirmOpen(false);
      resetState();
      onClose();
      onSubmitted(items.map((m) => m.matchedMerchant!));
    }, 600);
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
          <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">批量关停交易</h3>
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

        {/* 匹配 / 关停逻辑说明（第二步显示） */}
        {currentStep === 1 && (
          <div className="mt-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-100/80 dark:border-sky-900/30">
            <button
              onClick={() => setInfoExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-sky-100/50 dark:hover:bg-sky-900/25 cursor-pointer"
            >
              <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">匹配逻辑与关停说明</span>
              <Download size={16} className={`shrink-0 text-sky-700 transition-transform dark:text-sky-400 ${infoExpanded ? 'rotate-180' : ''}`} />
            </button>
            {infoExpanded && (
              <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 border-t border-sky-100/60 dark:border-sky-900/20 pt-2">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">匹配逻辑：</span>
                  导入表格按「商户名称 + 上传的商户号」与系统商户逐一比对。上传聚合商户号则匹配聚合商户号，上传三方商户号则匹配三方商户号；
                  商户名称与对应商户号均一致为<span className="font-semibold">已匹配数据</span>；任一项不匹配、系统内无匹配商户、商户状态为「已清除」、交易状态已为「关闭」、或已申请关停 / 清除的，列为
                  <span className="font-semibold">异常数据</span>，不可提交，仅可导出（含异常原因）。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">关停说明：</span>
                  已匹配数据默认勾选，可人工取消。提交后将在<span className="font-semibold">「批量审核表」</span>生成「批量关停」申请，状态「待审核」；
                  <span className="font-semibold">审核通过后</span>才将商户交易状态置为关闭。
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
                必填：<span className="font-semibold text-slate-700 dark:text-zinc-300">商户名称 + 申请关停原因 +（聚合商户号 / 三方商户号 二选一）</span>
              </span>
              <button
                onClick={() => {
                  downloadTemplate();
                  showToast('批量关停交易导入模板下载成功', 'success');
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
                dragActive ? 'border-primary-400 bg-primary-50/60 dark:bg-primary-900/20' : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
              }`}
            >
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />
              <UploadCloud size={40} className={`mb-3 transition-colors ${dragActive ? 'text-primary-500' : 'text-slate-300 dark:text-zinc-500'}`} />
              <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">点击选择或直接拖拽 Excel 文件到此处</p>
              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] cursor-pointer"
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
            {/* 已匹配数据：勾选要提交关停申请的商户 */}
            <section>
              <h4 className="mb-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">已匹配数据（{grouped.matched.length}）· 勾选后提交关停申请</h4>
              <MatchedTable items={grouped.matched} checkedMap={checkedMap} onChecked={setChecked} />
            </section>
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-sm font-bold text-amber-700 dark:text-amber-300">异常数据（{grouped.abnormal.length}）· 不可提交</h4>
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
            disabled={submitting || closeReadyCount === 0}
            className="rounded-xl bg-rose-500 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition-all hover:bg-rose-600 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
          >
            {`确认提交申请（${closeReadyCount}）`}
          </button>
        </div>
      )}

      {/* 第三步：提交关停交易申请二次确认弹窗 */}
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
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
                <AlertCircle size={20} />
              </div>
              <div>
                <h4 className="text-base font-semibold text-slate-900 dark:text-zinc-50">提交关停交易申请</h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400">请确认以下关停申请信息</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-rose-50/80 px-4 py-3 text-sm text-rose-600 dark:bg-rose-900/20 dark:text-rose-300">
              <p>
                共 <span className="font-bold text-rose-600 dark:text-rose-300">{closeReadyCount}</span> 个商户的关停交易申请，提交后：
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-rose-500 dark:text-rose-300/80">
                <li>将在「批量审核表」生成「批量关停」申请，状态「待审核」</li>
                <li>审核通过前，商户交易状态保持不变</li>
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
                {submitting ? '提交中…' : countdown > 0 ? `确认提交（${countdown}s）` : '确认提交'}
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
  checkedMap,
  onChecked,
}: {
  items: MatchItem[];
  checkedMap: Record<number, boolean>;
  onChecked: (idx: number, checked: boolean) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  // 一键勾选：对全部已匹配数据生效
  const allChecked = items.length > 0 && items.every((m) => checkedMap[m.idx]);
  const toggleAll = () => items.forEach((m) => onChecked(m.idx, !allChecked));
  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(items.length / pageSize));
    if (page > maxPage) setPage(maxPage);
  }, [items.length, pageSize, page]);
  if (items.length === 0) return <EmptyHint />;
  const pagedItems = items.slice((page - 1) * pageSize, page * pageSize);
  return (
    <>
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-700">
        <table className="w-full table-fixed text-left">
          <colgroup>
            <col className="w-[6%]" />
            <col className="w-[24%]" />
            <col className="w-[16%]" />
            <col className="w-[18%]" />
            <col className="w-[20%]" />
            <col className="w-[16%]" />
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
              <Th>申请关停原因</Th>
              <Th>当前交易状态</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {pagedItems.map((m) => {
              const checked = checkedMap[m.idx] ?? false;
              const merchant = m.matchedMerchant;
              return (
                <tr key={m.idx} className={`text-slate-700 dark:text-zinc-300 ${checked ? 'bg-emerald-50/50 dark:bg-emerald-900/15' : ''}`}>
                  <Td>
                    <button
                      type="button"
                      onClick={() => onChecked(m.idx, !checked)}
                      aria-label={`选择 ${m.row.商户名称}`}
                      className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-300 bg-white hover:border-emerald-400 dark:border-zinc-600 dark:bg-zinc-800'
                      } cursor-pointer`}
                    >
                      {checked && <Check size={11} strokeWidth={3} />}
                    </button>
                  </Td>
                  <Td className="font-medium"><Clamp2 text={m.row.商户名称} /></Td>
                  <Td className="font-mono"><Clamp2 text={m.row.三方商户号} /></Td>
                  <Td className="font-mono"><Clamp2 text={m.row.聚合商户号} /></Td>
                  <Td><Clamp2 text={m.row.申请关停原因} /></Td>
                  <Td><Clamp2 text={merchant?.transactionStatus} /></Td>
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
              <Th>申请关停原因</Th>
              <Th>异常原因</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {pagedItems.map((m) => (
              <tr key={m.idx} className="text-slate-600 dark:text-zinc-300">
                <Td className="font-medium"><Clamp2 text={m.row.商户名称} /></Td>
                <Td className="font-mono"><Clamp2 text={m.row.三方商户号} /></Td>
                <Td className="font-mono"><Clamp2 text={m.row.聚合商户号} /></Td>
                <Td><Clamp2 text={m.row.申请关停原因} /></Td>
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
  return <th className={`${cell} ${className} font-semibold whitespace-nowrap`}>{children}</th>;
}
function Td({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <td className={`${cell} ${className}`}>{children}</td>;
}

function EmptyHint() {
  return <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400 dark:border-zinc-700">暂无该分类的商户</div>;
}
