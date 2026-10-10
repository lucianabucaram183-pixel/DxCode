import React, { useState, useRef, useEffect, useMemo } from 'react';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, Unlink, Coins, Tag, AlertCircle, XCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';

interface Props {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
}

/** 步骤定义（共四步，目前先实现前两步，后两步占位） */
const STEPS = [
  { key: 'import', label: '导入表格' },
  { key: 'verify', label: '核实信息' },
  { key: 'step3', label: '第三步' },
  { key: 'step4', label: '第四步' },
] as const;

/** 确认导入后的动画文案（依次展示） */
const IMPORT_PHASES = [
  '正在导入…',
  '正在核验商户入网状态…',
  '正在核验商户设备绑定状态…',
  '正在核验商户服务费返还情况…',
];

/** 清除原因可选项标签 */
const REASON_TAGS = ['商户觉得贵', '商户无法参加银行活动', '商户不接受收取服务费', '其他'];

/** 退款申请自动填充原因 */
const REFUND_REASON = '清除商户需要退费，请尽快处理';

/** 当前操作人（按项目约定署名） */
const OPERATOR = '康蕊怡';

/** 导入记录字段键 */
type ImportRow = {
  商户名称: string;
  码牌ID: string;
  设备SN: string;
  法人姓名: string;
  所属业务员: string;
  聚合商户号: string;
};

const IMPORT_COLUMNS: (keyof ImportRow)[] = ['商户名称', '码牌ID', '设备SN', '法人姓名', '所属业务员', '聚合商户号'];

/** 下载标准导入模版 */
function downloadTemplate() {
  const headers = ['商户名称', '码牌ID', '设备SN', '法人姓名', '所属业务员', '聚合商户号'];
  const example = [['示例商户名称', 'MP000001', 'SN000001', '张三', '李四', '8392017564839201']];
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
    if (
      rowStr.includes('商户') ||
      rowStr.includes('聚合') ||
      rowStr.includes('码牌') ||
      rowStr.includes('设备') ||
      rowStr.includes('法人') ||
      rowStr.includes('业务员')
    ) {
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
  // 定位表头行
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (
      rowStr.includes('商户') ||
      rowStr.includes('聚合') ||
      rowStr.includes('码牌') ||
      rowStr.includes('设备') ||
      rowStr.includes('法人') ||
      rowStr.includes('业务员')
    ) {
      headerRowIdx = r;
      break;
    }
  }
  const headers = (rawData[headerRowIdx] || []).map((h: any) => String(h ?? '').trim());
  const colIndex: Record<string, number> = {};
  const matchCol = (keys: string[]) => {
    for (let i = 0; i < headers.length; i++) {
      const h = headers[i];
      if (keys.some((k) => h.includes(k))) return i;
    }
    return -1;
  };
  IMPORT_COLUMNS.forEach((col) => {
    const map: Record<string, string[]> = {
      商户名称: ['商户名称', '名称'],
      码牌ID: ['码牌'],
      设备SN: ['设备', 'SN'],
      法人姓名: ['法人'],
      所属业务员: ['业务员'],
      聚合商户号: ['聚合'],
    };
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
    // 若表头未匹配到任何列，则按位置顺序填充（前 6 列）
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
      码牌ID: getVal(row, '码牌ID'),
      设备SN: getVal(row, '设备SN'),
      法人姓名: getVal(row, '法人姓名'),
      所属业务员: getVal(row, '所属业务员'),
      聚合商户号: getVal(row, '聚合商户号'),
    });
  }
  return rows;
}

type RowSeed = {
  hasDevice: boolean;
  serviceFeeReturned: boolean;
  alreadyApplied: boolean;
  appliedTime?: string;
  appliedOperator?: string;
};

type RowState = {
  reasons: string[];
  reasonText: string;
  unbindDone: boolean;
  refundDone: boolean;
  refundNote?: string;
};

/** 未填写时的空状态，避免访问 undefined.reasons.length */
const EMPTY_ROW_STATE: RowState = { reasons: [], reasonText: '', unbindDone: false, refundDone: false };

export default function ImportClearMerchantDataModal({ open, onClose, merchants }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importPhaseIdx, setImportPhaseIdx] = useState(0);

  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [rowStates, setRowStates] = useState<Record<number, RowState>>({});
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  /** 重置所有状态 */
  function resetState() {
    setCurrentStep(0);
    setImporting(false);
    setImportPhaseIdx(0);
    setFileName('');
    setRowCount(0);
    setImportRows([]);
    setRowStates({});
    setDragActive(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  /** 加载演示数据：点击“选择文件”时直接模拟已导入 24 条商户数据，其中 6 条默认可清除 */
  function loadDemoData() {
    const sample = merchants.slice(0, 24).map((m) => ({
      商户名称: m.merchantName || '',
      码牌ID: m.qrCodeId || '',
      设备SN: m.deviceInfo || '',
      法人姓名: m.legalPerson || '',
      所属业务员: m.salesPerson || '',
      聚合商户号: m.aggregatedMerchantId || '',
    }));
    setFileName('演示数据.xlsx');
    setRowCount(sample.length);
    setImportRows(sample);
    showToast('已选择演示文件，共 ' + sample.length + ' 条数据', 'success');
  }

  /** 解析上传的表格文件 */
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
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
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

  /** 确认导入：隐藏第二、三区域，展示导入动画，动画结束后进入第二步 */
  function handleConfirmImport() {
    if (!fileName) {
      alert('请先导入表格文件');
      return;
    }
    setImporting(true);
  }

  /** 导入动画推进：依次点亮四个阶段，完成后进入核实信息步 */
  useEffect(() => {
    if (!importing) return;
    let idx = 0;
    setImportPhaseIdx(0);
    const timers: number[] = [];
    const tick = () => {
      if (idx >= IMPORT_PHASES.length - 1) {
        const t = window.setTimeout(() => {
          setImporting(false);
          setCurrentStep(1);
        }, 900);
        timers.push(t);
        return;
      }
      const t = window.setTimeout(() => {
        idx += 1;
        setImportPhaseIdx(idx);
        tick();
      }, 900);
      timers.push(t);
    };
    tick();
    return () => timers.forEach((t) => clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [importing]);

  /** 为每条导入记录匹配商户并生成演示用种子状态 */
  const matched = useMemo(() => {
    return importRows.map((row, idx) => {
      const merchant =
        merchants.find((m) => m.aggregatedMerchantId && m.aggregatedMerchantId === row.聚合商户号) ||
        merchants.find((m) => m.merchantName && m.merchantName === row.商户名称);

      // 确定性演示种子：用索引均匀覆盖四类，真实设备信息优先
      const mod = idx % 4;
      const hasRealDevice = !!merchant?.deviceInfo;
      let seed: RowSeed;
      if (mod === 3) {
        seed = {
          hasDevice: hasRealDevice,
          serviceFeeReturned: true,
          alreadyApplied: true,
          appliedTime: '2026-09-01 10:23:45',
          appliedOperator: OPERATOR,
        };
      } else if (mod === 1 || hasRealDevice) {
        seed = { hasDevice: true, serviceFeeReturned: false, alreadyApplied: false };
      } else if (mod === 2) {
        seed = { hasDevice: false, serviceFeeReturned: false, alreadyApplied: false };
      } else {
        seed = { hasDevice: false, serviceFeeReturned: true, alreadyApplied: false };
      }

      return { idx, row, merchant, seed };
    });
  }, [importRows, merchants]);

  /** 计算单条记录的最终分类 */
  function computeCategory(item: { idx: number; seed: RowSeed }, st?: RowState) {
    const s = st || rowStates[item.idx] || EMPTY_ROW_STATE;
    if (item.seed.alreadyApplied) return 'already' as const;
    if (item.seed.hasDevice && !s.unbindDone) return 'unbind' as const;
    if (!item.seed.serviceFeeReturned && !s.refundDone) return 'refund' as const;
    return 'clearable' as const;
  }

  const grouped = useMemo(() => {
    const g = { clearable: [] as typeof matched, unbind: [] as typeof matched, refund: [] as typeof matched, already: [] as typeof matched };
    matched.forEach((item) => {
      const cat = computeCategory(item);
      g[cat].push(item);
    });
    return g;
  }, [matched, rowStates]);

  /** 符合清除条件且已填完整清除原因的数量 */
  const clearReadyCount = useMemo(() => {
    return grouped.clearable.filter((item) => {
      const st = rowStates[item.idx] || EMPTY_ROW_STATE;
      const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
      return st.reasons.length >= 1 && textValid;
    }).length;
  }, [grouped, rowStates]);

  function toggleReason(idx: number, tag: string) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      const reasons = cur.reasons.includes(tag)
        ? cur.reasons.filter((t) => t !== tag)
        : [...cur.reasons, tag];
      return { ...prev, [idx]: { ...cur, reasons } };
    });
  }

  function setReasonText(idx: number, text: string) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      return { ...prev, [idx]: { ...cur, reasonText: text } };
    });
  }

  function handleUnbind(idx: number) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      return { ...prev, [idx]: { ...cur, unbindDone: true } };
    });
  }

  function handleRefund(idx: number) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      return { ...prev, [idx]: { ...cur, refundDone: true, refundNote: REFUND_REASON } };
    });
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
        {/* Toast 提示 */}
        {toast && (
          <div className="absolute right-4 top-4 z-[200] animate-in fade-in slide-in-from-top-4 duration-200">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
                toast.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              {toast.type === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
              {toast.text}
            </div>
          </div>
        )}
        {/* 头部：标题 + 关闭按钮 */}
        <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
              导入清除商户数据
            </h3>
            <button
              onClick={handleClose}
              className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* 第一模块：步骤区域（实时） */}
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
                  <span
                    className={`text-sm font-medium ${
                      i <= currentStep
                        ? 'text-primary-700 dark:text-primary-400 font-semibold'
                        : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px flex-1 min-w-[24px] ${
                      i < currentStep ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto px-8 py-6">
          {importing ? (
            /* 导入动画：第二、三区域消失，页面中间文字动画 */
            <div className="flex flex-col items-center justify-center py-20 space-y-6">
              {IMPORT_PHASES.map((p, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 text-base font-medium transition-all duration-300 ${
                    i < importPhaseIdx
                      ? 'text-emerald-600'
                      : i === importPhaseIdx
                      ? 'text-primary-600 scale-105'
                      : 'text-slate-300'
                  }`}
                >
                  {i < importPhaseIdx ? (
                    <CheckCircle2 size={20} />
                  ) : i === importPhaseIdx ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-slate-200" />
                  )}
                  <span>{p}</span>
                </div>
              ))}
            </div>
          ) : currentStep === 0 ? (
            /* 第一步：第二区域（模版下载）+ 第三区域（导入表格） */
            <div className="space-y-4">
              {/* 第二区域：下载标准导入 Excel 模板 */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-zinc-700 dark:bg-zinc-800/60">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                  1. 下载标准导入 Excel 模板
                </h4>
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

              {/* 第三区域：导入表格（支持拖拽） */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                  dragActive
                    ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-900/20'
                    : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <UploadCloud
                  size={40}
                  className={`mb-3 transition-colors ${
                    dragActive ? 'text-emerald-500' : 'text-slate-300 dark:text-zinc-500'
                  }`}
                />
                <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">
                  点击选择或直接拖拽 Excel 文件到此处
                </p>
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
            /* 第二步：核实信息（分类表格 + 清除原因） */
            <div className="space-y-6">
              {/* 符合清除条件 */}
              <CategoryCard
                title="符合清除条件"
                desc="未绑定设备且已返还服务费，可直接申请清除"
                color="emerald"
                count={grouped.clearable.length}
              >
                {grouped.clearable.length === 0 ? (
                  <EmptyHint />
                ) : (
                  grouped.clearable.map((item) => {
                    const st = rowStates[item.idx] || EMPTY_ROW_STATE;
                    const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
                    return (
                      <div key={item.idx} className="border-t border-slate-100 px-4 py-4 dark:border-zinc-800">
                        <ClearRow item={item} />
                        <div className="mt-3">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-slate-500">清除原因（至少选择 1 个标签，并补充文字不少于 5 个汉字）：</span>
                            {REASON_TAGS.map((tag) => {
                              const active = st.reasons.includes(tag);
                              return (
                                <button
                                  key={tag}
                                  onClick={() => toggleReason(item.idx, tag)}
                                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                    active
                                      ? 'border-primary-500 bg-primary-50 text-primary-700 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-300'
                                      : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                                  }`}
                                >
                                  <Tag size={12} />
                                  {tag}
                                </button>
                              );
                            })}
                          </div>
                          <input
                            type="text"
                            value={st.reasonText || ''}
                            onChange={(e) => setReasonText(item.idx, e.target.value)}
                            placeholder="请补充清除原因描述（不少于 5 个汉字）"
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-600 dark:bg-zinc-800"
                          />
                          {st.reasons.length > 0 && !textValid && (
                            <p className="mt-1 text-xs text-amber-600">已选标签，仍需补充文字不少于 5 个汉字</p>
                          )}
                          {st.reasons.length >= 1 && textValid && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-600">
                              <CheckCircle2 size={12} /> 清除原因已填写完整
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </CategoryCard>

              {/* 有正在绑定的设备，需解绑 */}
              <CategoryCard
                title="检测到正在绑定设备"
                desc="存在设备绑定，需先一键解绑后方可清除"
                color="amber"
                count={grouped.unbind.length}
              >
                {grouped.unbind.length === 0 ? (
                  <EmptyHint />
                ) : (
                  grouped.unbind.map((item) => {
                    const st = rowStates[item.idx] || EMPTY_ROW_STATE;
                    return (
                      <div key={item.idx} className="flex items-center justify-between gap-4 border-t border-slate-100 px-4 py-4 dark:border-zinc-800">
                        <ClearRow item={item} />
                        <button
                          onClick={() => handleUnbind(item.idx)}
                          disabled={st.unbindDone}
                          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            st.unbindDone
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-amber-500 text-white shadow-sm hover:bg-amber-600'
                          }`}
                        >
                          {st.unbindDone ? <CheckCircle2 size={13} /> : <Unlink size={13} />}
                          {st.unbindDone ? '已解绑' : '一键解绑'}
                        </button>
                      </div>
                    );
                  })
                )}
              </CategoryCard>

              {/* 未退费，需申请 */}
              <CategoryCard
                title="检测到未退费"
                desc="服务费尚未返还，需先向财务申请退费"
                color="sky"
                count={grouped.refund.length}
              >
                {grouped.refund.length === 0 ? (
                  <EmptyHint />
                ) : (
                  grouped.refund.map((item) => {
                    const st = rowStates[item.idx] || EMPTY_ROW_STATE;
                    return (
                      <div key={item.idx} className="border-t border-slate-100 px-4 py-4 dark:border-zinc-800">
                        <div className="flex items-center justify-between gap-4">
                          <ClearRow item={item} />
                          <button
                            onClick={() => handleRefund(item.idx)}
                            disabled={st.refundDone}
                            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                              st.refundDone
                                ? 'bg-emerald-50 text-emerald-600'
                                : 'bg-sky-500 text-white shadow-sm hover:bg-sky-600'
                            }`}
                          >
                            {st.refundDone ? <CheckCircle2 size={13} /> : <Coins size={13} />}
                            {st.refundDone ? '已申请退费' : '一键申请'}
                          </button>
                        </div>
                        {st.refundDone && st.refundNote && (
                          <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                            <Coins size={12} /> 已向财务申请退费：{st.refundNote}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </CategoryCard>

              {/* 已申请或已清除 */}
              <CategoryCard
                title="已申请清除 / 已清除"
                desc="系统检测到该商户已申请过清除或已清除，无需重复处理"
                color="slate"
                count={grouped.already.length}
              >
                {grouped.already.length === 0 ? (
                  <EmptyHint />
                ) : (
                  grouped.already.map((item) => (
                    <div key={item.idx} className="border-t border-slate-100 px-4 py-4 dark:border-zinc-800">
                      <ClearRow item={item} />
                      <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                        <AlertCircle size={12} />
                        该商户已申请清除，申请时间：{item.seed.appliedTime} ，操作人：{item.seed.appliedOperator}
                      </p>
                    </div>
                  ))
                )}
              </CategoryCard>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-500">步骤内容待补充</div>
          )}
        </div>

        {/* 底部操作 */}
        {!importing && (
          <div className="flex justify-end gap-3 border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
            {currentStep === 0 && (
              <>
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
              </>
            )}
            {currentStep === 1 && (
              <>
                <button
                  onClick={handleClose}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={() => setCurrentStep(2)}
                  disabled={clearReadyCount === 0}
                  className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                >
                  发起清除 {clearReadyCount} 个商户
                </button>
              </>
            )}
            {currentStep > 1 && (
              <button
                onClick={handleClose}
                className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] cursor-pointer"
              >
                关闭
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** 分类卡片容器 */
function CategoryCard({
  title,
  desc,
  color,
  count,
  children,
}: {
  title: string;
  desc: string;
  color: 'emerald' | 'amber' | 'sky' | 'slate';
  count: number;
  children: React.ReactNode;
}) {
  const colorCls: Record<string, string> = {
    emerald: 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-900/10',
    amber: 'border-amber-200 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-900/10',
    sky: 'border-sky-200 bg-sky-50/40 dark:border-sky-900/40 dark:bg-sky-900/10',
    slate: 'border-slate-200 bg-slate-50/60 dark:border-zinc-700 dark:bg-zinc-800/40',
  };
  return (
    <div className={`overflow-hidden rounded-2xl border ${colorCls[color]}`}>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">{title}</h4>
          <p className="mt-0.5 text-xs text-slate-500">{desc}</p>
        </div>
        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-sm dark:bg-zinc-800 dark:text-zinc-300">
          {count} 户
        </span>
      </div>
      {children}
    </div>
  );
}

function EmptyHint() {
  return <div className="px-4 py-6 text-center text-xs text-slate-400">暂无可匹配的商户</div>;
}

/** 单行：导入字段 + 匹配到的商户信息 */
function ClearRow({ item }: { item: { row: ImportRow; merchant?: Merchant } }) {
  const { row, merchant } = item;
  const cell = 'px-3 py-2.5 text-xs';
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-white/60 dark:bg-zinc-800/40">
          <tr className="text-slate-500">
            <th className={`${cell} font-semibold`}>商户名称</th>
            <th className={`${cell} font-semibold`}>码牌ID</th>
            <th className={`${cell} font-semibold`}>设备SN</th>
            <th className={`${cell} font-semibold`}>法人姓名</th>
            <th className={`${cell} font-semibold`}>所属业务员</th>
            <th className={`${cell} font-semibold`}>聚合商户号</th>
            <th className={`${cell} font-semibold`}>所属通道</th>
            <th className={`${cell} font-semibold`}>入网审核状态</th>
            <th className={`${cell} font-semibold`}>三方商户号</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-slate-100 text-slate-700 dark:border-zinc-800 dark:text-zinc-300">
            <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
            <td className={cell}>{row.码牌ID || '-'}</td>
            <td className={cell}>{row.设备SN || '-'}</td>
            <td className={cell}>{row.法人姓名 || '-'}</td>
            <td className={cell}>{row.所属业务员 || '-'}</td>
            <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
            <td className={cell}>{merchant?.channel || '-'}</td>
            <td className={cell}>{merchant?.auditStatus || '-'}</td>
            <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
