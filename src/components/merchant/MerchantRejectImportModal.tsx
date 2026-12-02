import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  UploadCloud,
  Download,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileSpreadsheet,
  Loader2,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from './MerchantDetailModal';

/** 驳回导入支持的通道 */
export type RejectImportChannel = '兴业自收单' | '华夏自收单-GT';

/** 提交项：系统商户 + 该商户的驳回原因 */
export interface RejectImportItem {
  merchant: Merchant;
  rejectReason: string;
}

export interface MerchantRejectImportModalProps {
  open: boolean;
  /** 当前通道（由入口选择） */
  channel: RejectImportChannel;
  onClose: () => void;
  onBackToSelect?: () => void;
  merchants: Merchant[];
  /** 提交：批量将「终审中」更新为「终审驳回」 */
  onSubmit: (items: RejectImportItem[]) => void;
}

/** 导入表格原始记录（4 列精简模板） */
export interface RejectImportRecord {
  seq: string;
  aggregatedMerchantId: string;
  settleName: string;
  mobile: string;
  rejectReason: string;
}

type MatchType = 'matched' | 'abnormal' | 'unmatched';

interface MatchRow {
  id: string;
  record: RejectImportRecord;
  type: MatchType;
  merchant?: Merchant;
  reasons: string[];
}

const STEPS = ['上传与解析', '匹配校验', '提交更新'] as const;

const TEMPLATE_HEADERS = ['聚合商户号', '结算人姓名', '商户手机号', '驳回原因'];

/** 下载终审驳回标准导入模板（含示例数据） */
function downloadRejectTemplate() {
  const example = [
    '9000000000000001',
    '张三',
    '13800000000',
    '三方通道审核未通过：经营场所照片与申报地址不一致，请补充门头照后重新提交',
  ];
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '终审驳回导入模板');
  XLSX.writeFile(wb, `终审驳回导入模板_${nowStr().slice(0, 10)}.xlsx`);
}

const COLUMN_ALIASES: Record<keyof Omit<RejectImportRecord, 'seq'>, string[]> = {
  aggregatedMerchantId: ['聚合商户号', '聚合商户id', '聚合商户编号', '商户号'],
  settleName: ['结算人姓名', '结算人', '开户人姓名', '结算人名称'],
  mobile: ['商户手机号', '商户联系电话', '联系电话', '手机号'],
  rejectReason: ['驳回原因', '驳回说明', '原因'],
};

function normalizeHeader(s: unknown): string {
  return String(s ?? '').trim().toLowerCase().replace(/[\s\u3000\uFEFF]/g, '');
}

/** 聚合商户号清洗：去空格与不可见字符 */
function cleanCode(s: string | null | undefined): string {
  return String(s ?? '').replace(/[\s\u3000\uFEFF]/g, '');
}

/** 姓名清洗：去空格，括号全半角归一 */
function cleanName(s: string | null | undefined): string {
  return String(s ?? '')
    .trim()
    .replace(/[\s\u3000\uFEFF]/g, '')
    .replace(/（/g, '(')
    .replace(/）/g, ')');
}

/** 手机号清洗：去空格、连字符、括号 */
function cleanPhone(s: string | null | undefined): string {
  return String(s ?? '').replace(/[\s\u3000\uFEFF\-()（）]/g, '');
}

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
}

export default function MerchantRejectImportModal({
  open,
  channel,
  onClose,
  onBackToSelect,
  merchants,
  onSubmit,
}: MerchantRejectImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [records, setRecords] = useState<RejectImportRecord[]>([]);
  const [results, setResults] = useState<MatchRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const matchedList = useMemo(() => results.filter((r) => r.type === 'matched'), [results]);
  const abnormalList = useMemo(() => results.filter((r) => r.type === 'abnormal'), [results]);
  const unmatchedList = useMemo(() => results.filter((r) => r.type === 'unmatched'), [results]);

  if (!open) return null;

  /** 重置并关闭 */
  function resetAndClose() {
    setStep(0);
    setFileName('');
    setRecords([]);
    setResults([]);
    setParsing(false);
    setSubmitting(false);
    setDoneCount(0);
    setFinished(false);
    onClose();
  }

  /** 取商户结算人姓名（缺省回退联系人） */
  function settleNameOf(m: Merchant): string {
    return m.accountHolderName || m.contactPerson || '';
  }

  /** 构造一位手机号偏差，用于模拟「商户手机号不一致」异常 */
  function perturbPhone(phone: string | undefined): string {
    const raw = String(phone || '');
    return raw.length >= 7 ? `${raw.slice(0, 7)}9999` : '13999999999';
  }

  /** 模拟数据：按当前通道生成「正常 + 各类异常 + 未匹配」记录 */
  function buildSimulatedRecords(): RejectImportRecord[] {
    const pool = merchants.filter((m) => (m.channel || '') === channel);
    const pending = pool.filter((m) => m.auditStatus === '终审中');
    const others = pool.filter((m) => m.auditStatus !== '终审中');
    const at = (i: number) => pending[i] || pending[0];

    const normalReason = '三方通道审核未通过：经营场所照片与申报地址不一致，请补充门头照后重新提交';
    const rows: { no: string; name: string; mobile: string; reason: string }[] = [];

    // ① 正常：四项全部一致（可更新）
    if (at(0)) {
      rows.push({
        no: at(0).aggregatedMerchantId,
        name: settleNameOf(at(0)),
        mobile: at(0).contactPhone,
        reason: normalReason,
      });
    }
    // ② 正常：四项全部一致（可更新）
    if (at(1)) {
      rows.push({
        no: at(1).aggregatedMerchantId,
        name: settleNameOf(at(1)),
        mobile: at(1).contactPhone,
        reason: '三方通道审核未通过：商户经营类目与营业执照经营范围不符',
      });
    }
    // ③ 异常：商户手机号不一致
    if (at(2)) {
      rows.push({
        no: at(2).aggregatedMerchantId,
        name: settleNameOf(at(2)),
        mobile: perturbPhone(at(2).contactPhone),
        reason: '三方通道审核未通过：结算卡开户名与结算人不一致',
      });
    }
    // ④ 异常：结算人姓名不一致
    if (at(3)) {
      rows.push({
        no: at(3).aggregatedMerchantId,
        name: `${settleNameOf(at(3))}(导入)`,
        mobile: at(3).contactPhone,
        reason: '三方通道审核未通过：法人身份证人像面识别不清晰',
      });
    }
    // ⑤ 异常：审核状态非终审中
    if (others[0]) {
      rows.push({
        no: others[0].aggregatedMerchantId,
        name: settleNameOf(others[0]),
        mobile: others[0].contactPhone,
        reason: '三方通道审核未通过：该商户当前审核状态不支持驳回',
      });
    }
    // ⑥ 异常：驳回原因为空
    if (at(4)) {
      rows.push({
        no: at(4).aggregatedMerchantId,
        name: settleNameOf(at(4)),
        mobile: at(4).contactPhone,
        reason: '',
      });
    }
    // ⑦ 未匹配：聚合商户号在系统中不存在
    rows.push({
      no: '9000000000000001',
      name: '张模拟',
      mobile: '13900000001',
      reason: normalReason,
    });
    // ⑧ 未匹配：缺少聚合商户号
    rows.push({
      no: '',
      name: '李模拟',
      mobile: '13900000002',
      reason: normalReason,
    });

    return rows.map((r, i) => ({
      seq: String(i + 1),
      aggregatedMerchantId: r.no,
      settleName: r.name,
      mobile: r.mobile,
      rejectReason: r.reason,
    }));
  }

  /** 点击上传：自动填充模拟数据，覆盖正常与各类异常场景 */
  async function handleSimulatedUpload() {
    setParsing(true);
    setFileName(`模拟数据_${channel}_终审驳回导入.xlsx`);
    await new Promise((resolve) => setTimeout(resolve, 320));
    const simulated = buildSimulatedRecords();
    setRecords(simulated);
    setResults(buildMatchResults(simulated));
    setParsing(false);
    setStep(1);
  }

  /** 解析上传文件并执行匹配 */
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, raw: false, defval: '' });

      const headerIdx = rows.findIndex((r) =>
        r.some((c) => normalizeHeader(c).includes('聚合商户号')),
      );
      const headerRow = headerIdx >= 0 ? rows[headerIdx] : [];
      const bodyRows = headerIdx >= 0 ? rows.slice(headerIdx + 1) : rows;

      const indexMap: Record<string, number> = {};
      (Object.keys(COLUMN_ALIASES) as (keyof typeof COLUMN_ALIASES)[]).forEach((key) => {
        const aliases = COLUMN_ALIASES[key].map(normalizeHeader);
        const found = headerRow.findIndex((cell) => {
          const h = normalizeHeader(cell);
          return h !== '' && aliases.some((a) => h === a || h.includes(a));
        });
        indexMap[key] = found;
      });
      // 无标准表头时按模板顺序兜底：0 聚合商户号 / 1 结算人姓名 / 2 商户手机号 / 3 驳回原因
      (Object.keys(COLUMN_ALIASES) as (keyof typeof COLUMN_ALIASES)[]).forEach((key, i) => {
        if (indexMap[key] === undefined || indexMap[key] < 0) indexMap[key] = i;
      });

      const pick = (row: unknown[], key: keyof typeof COLUMN_ALIASES) => {
        const idx = indexMap[key];
        return idx >= 0 ? String(row[idx] ?? '').trim() : '';
      };

      const parsed: RejectImportRecord[] = [];
      bodyRows.forEach((row) => {
        if (!row || row.every((c) => String(c ?? '').trim() === '')) return;
        parsed.push({
          seq: String(parsed.length + 1),
          aggregatedMerchantId: pick(row, 'aggregatedMerchantId'),
          settleName: pick(row, 'settleName'),
          mobile: pick(row, 'mobile'),
          rejectReason: pick(row, 'rejectReason'),
        });
      });

      if (parsed.length === 0) {
        alert('未能解析到有效数据行，请确认模板为「聚合商户号 / 结算人姓名 / 商户手机号 / 驳回原因」四列。');
        setParsing(false);
        setFileName('');
        return;
      }

      setRecords(parsed);
      setResults(buildMatchResults(parsed));
      setParsing(false);
      setStep(1);
    } catch (err) {
      console.error('终审驳回导入表格解析失败:', err);
      alert('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！');
      setParsing(false);
      setFileName('');
    }
  }

  /** 构建「聚合商户号 → 系统商户」索引 */
  function buildMerchantIndex(): Map<string, Merchant> {
    const pool = merchants.filter((m) => (m.channel || '') === channel);
    const byNo = new Map<string, Merchant>();
    pool.forEach((m) => {
      const key = cleanCode(m.aggregatedMerchantId);
      if (key && !byNo.has(key)) byNo.set(key, m);
    });
    return byNo;
  }

  /** 单条记录校验：批量匹配与行内修改后复校共用同一口径 */
  function evaluateRecord(
    record: RejectImportRecord,
    byNo: Map<string, Merchant>
  ): Pick<MatchRow, 'type' | 'reasons' | 'merchant'> {
    const no = cleanCode(record.aggregatedMerchantId);
    if (!no) {
      return { type: 'unmatched', reasons: ['导入数据缺少「聚合商户号」'] };
    }
    const hit = byNo.get(no);
    if (!hit) {
      return { type: 'unmatched', reasons: [`系统内查询不到「聚合商户号 ${record.aggregatedMerchantId}」`] };
    }

    const reasons: string[] = [];
    const sysSettle = hit.accountHolderName || hit.contactPerson || '';
    const sysMobile = hit.contactPhone || '';

    if (hit.auditStatus !== '终审中') {
      reasons.push(`审核状态为「${hit.auditStatus}」（非终审中）`);
    }
    if (cleanName(sysSettle) !== cleanName(record.settleName)) {
      reasons.push(`结算人姓名不一致（系统：${sysSettle || '—'} / 导入：${record.settleName || '—'}）`);
    }
    if (cleanPhone(sysMobile) !== cleanPhone(record.mobile)) {
      reasons.push(`商户手机号不一致（系统：${sysMobile || '—'} / 导入：${record.mobile || '—'}）`);
    }
    if (!record.rejectReason) {
      reasons.push('缺少「驳回原因」');
    }

    if (reasons.length > 0) {
      return { type: 'abnormal', merchant: hit, reasons };
    }
    return { type: 'matched', merchant: hit, reasons: [] };
  }

  /** 校验：聚合商户号必须存在 + 状态必须终审中 + 聚合商户号/结算人姓名/商户手机号必须与系统一致 */
  function buildMatchResults(recs: RejectImportRecord[]): MatchRow[] {
    const byNo = buildMerchantIndex();
    return recs.map((record, i) => ({
      id: `rej-${i}-${Date.now()}`,
      record,
      ...evaluateRecord(record, byNo),
    }));
  }

  /** 行内修改：先落值，失焦时再复校（改对后自动进入「已匹配」） */
  function updateRecordValue(id: string, field: 'settleName' | 'mobile', value: string) {
    setResults((prev) =>
      prev.map((row) => (row.id === id ? { ...row, record: { ...row.record, [field]: value } } : row))
    );
  }

  /** 复校单行：重新计算匹配结果与异常原因 */
  function revalidateRow(id: string) {
    const byNo = buildMerchantIndex();
    setResults((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...evaluateRecord(row.record, byNo) } : row))
    );
  }

  /** 移除单条导入记录 */
  function removeResult(id: string) {
    setResults((prev) => prev.filter((row) => row.id !== id));
  }

  /** 导出指定分区的数据（含匹配结果与异常原因），用于线下核实后重新导入 */
  function exportRows(list: MatchRow[], fileName: string, sheetName = '异常数据') {
    if (list.length === 0) return;
    const rows = list.map((r) => [
      r.record.aggregatedMerchantId,
      r.record.settleName,
      r.record.mobile,
      r.record.rejectReason,
      r.type === 'unmatched' ? '未匹配商户' : '异常数据',
      r.reasons.join('；'),
    ]);
    const ws = XLSX.utils.aoa_to_sheet([
      [...TEMPLATE_HEADERS, '匹配结果', '异常原因'],
      ...rows,
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${fileName}_${nowStr()}.xlsx`);
  }

  /** 导出全部异常 + 未匹配数据 */
  function exportAnomalies() {
    exportRows([...abnormalList, ...unmatchedList], '终审驳回导入_异常数据');
  }

  /** 提交：逐条回写「终审驳回」+ 驳回原因 */
  async function handleSubmit() {
    if (matchedList.length === 0) return;
    setStep(2);
    setSubmitting(true);
    setDoneCount(0);

    const items: RejectImportItem[] = [];
    for (let i = 0; i < matchedList.length; i++) {
      const row = matchedList[i];
      if (!row.merchant) continue;
      await new Promise((resolve) => setTimeout(resolve, 260));
      items.push({ merchant: row.merchant, rejectReason: row.record.rejectReason });
      setDoneCount(i + 1);
    }

    setSubmitting(false);
    setFinished(true);
    if (items.length > 0) onSubmit(items);
  }

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex max-h-[92vh] w-[1120px] max-w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="border-b border-rose-100 bg-gradient-to-r from-rose-50/80 to-white px-6 py-4 dark:border-rose-950/60 dark:from-rose-950/25 dark:to-zinc-900">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                导入三方商户信息
              </h2>
              <span className="rounded-md border border-rose-200/70 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
                {channel}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                终审中 → 终审驳回
              </span>
            </div>
            <button
              onClick={resetAndClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X size={18} />
            </button>
          </div>

          {/* 规则说明 */}
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <button
              onClick={() => setRulesExpanded((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
            >
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                使用范围：该功能仅限「{channel}」通道的商户，按「聚合商户号」匹配进件信息，并提交更新国通通道审核状态。
              </span>
              <ChevronDown
                size={15}
                className={`shrink-0 text-slate-400 transition-transform ${rulesExpanded ? 'rotate-180' : ''}`}
              />
            </button>
            {rulesExpanded && (
              <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/40">
                {[
                  { label: '已匹配', text: '四项校验全部通过，可直接更新审核状态为终审驳回。' },
                  { label: '未匹配', text: '系统内查不到该聚合商户号' },
                  { label: '异常数据', text: '通过聚合商户号能在系统中查到商户但其他信息不一致，需核实后重新导入。' },
                ].map((item) => (
                  <p key={item.label} className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                    <span className="font-medium text-slate-700 dark:text-zinc-300">{item.label}：</span>
                    {item.text}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-2 border-b border-slate-100 bg-white px-6 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          {STEPS.map((label, idx) => {
            const active = idx === step;
            const done = idx < step;
            return (
              <React.Fragment key={label}>
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      active
                        ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                        : done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500'
                    }`}
                  >
                    {done ? <CheckCircle2 size={16} /> : idx + 1}
                  </span>
                  <span
                    className={`text-sm font-medium ${
                      active ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && <div className="h-px min-w-[24px] flex-1 bg-slate-100 dark:bg-zinc-800" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 p-6 dark:bg-zinc-950/40">
          {/* 步骤 0：上传 */}
          {step === 0 && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-900/30">
                <UploadCloud className="h-10 w-10 text-rose-500" />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={handleSimulatedUpload}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-rose-600 px-7 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/25 transition-all hover:bg-rose-700 hover:shadow-lg hover:shadow-rose-600/30 active:scale-[0.97]"
                >
                  点击上传
                </button>
                <button
                  onClick={downloadRejectTemplate}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-rose-500 hover:bg-slate-50 hover:text-rose-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:border-rose-500 dark:hover:text-rose-400"
                >
                  <Download size={14} />
                  <span>下载标准导入模板</span>
                </button>
              </div>
              <p className="mt-3 text-xs font-normal text-slate-400 dark:text-zinc-500">
                演示环境：点击「点击上传」自动填充模拟数据（正常 / 各类异常 / 未匹配）
              </p>
              {parsing && (
                <div className="mt-5 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  正在解析表格并执行四项校验…
                </div>
              )}
              {onBackToSelect && !parsing && (
                <button
                  onClick={() => {
                    resetAndClose();
                    onBackToSelect();
                  }}
                  className="mt-6 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-primary-600 dark:text-zinc-400 dark:hover:text-primary-400"
                >
                  <ArrowLeft size={13} />
                  <span>返回重新选择通道与更新方式</span>
                </button>
              )}
            </div>
          )}

          {/* 步骤 1：匹配校验（已匹配 / 异常 / 未匹配 三区分拆，样式对齐华夏自收单审核通过场景） */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  <FileSpreadsheet size={13} />
                  <span className="max-w-[380px] truncate font-medium text-slate-700 dark:text-zinc-300">{fileName}</span>
                  <span>· 共 {results.length} 条</span>
                </div>
                <button
                  onClick={() => {
                    setStep(0);
                    setFileName('');
                    setRecords([]);
                    setResults([]);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft size={13} />
                  重新上传
                </button>
              </div>

              {/* 指标卡片 */}
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-2xl bg-emerald-50 p-5 text-center shadow-sm dark:bg-emerald-900/20">
                  <div className="text-3xl font-bold text-emerald-600">{matchedList.length}</div>
                  <div className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">已匹配（可更新）</div>
                </div>
                <div className="rounded-2xl bg-red-50 p-5 text-center shadow-sm dark:bg-red-900/20">
                  <div className="text-3xl font-bold text-red-600">{abnormalList.length}</div>
                  <div className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">异常数据</div>
                </div>
                <div className="rounded-2xl bg-amber-50 p-5 text-center shadow-sm dark:bg-amber-900/20">
                  <div className="text-3xl font-bold text-amber-600">{unmatchedList.length}</div>
                  <div className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">未匹配商户</div>
                </div>
              </div>

              {/* 已匹配（可更新） */}
              {matchedList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">已匹配（可更新为终审驳回）</h4>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                      共 {matchedList.length} 条
                    </span>
                  </div>
                  <div className="overflow-auto rounded-2xl border border-emerald-100 shadow-sm dark:border-emerald-900/30">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-emerald-50/60 dark:bg-emerald-900/15">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">聚合商户号</th>
                          <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">系统商户名称</th>
                          <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">结算人姓名</th>
                          <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">商户手机号</th>
                          <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 whitespace-nowrap">驳回原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {matchedList.map((r) => (
                          <tr
                            key={r.id}
                            className="border-t border-emerald-50 transition-colors hover:bg-emerald-50/40 dark:border-emerald-900/15 dark:hover:bg-emerald-900/10"
                          >
                            <td className="px-4 py-3 font-mono font-medium text-slate-700 dark:text-zinc-300">
                              {r.record.aggregatedMerchantId || '—'}
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-200">
                              {r.merchant?.merchantName || '—'}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-zinc-300">{r.record.settleName || '—'}</td>
                            <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.record.mobile || '—'}</td>
                            <td className="max-w-[240px] px-4 py-3 text-slate-600 dark:text-zinc-400" title={r.record.rejectReason}>
                              <span className="line-clamp-2">{r.record.rejectReason || '—'}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 异常数据 */}
              {abnormalList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h4 className="flex items-center gap-1.5 text-sm font-semibold text-red-600">
                        <AlertTriangle size={15} />
                        异常数据
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                        结算人姓名 / 商户手机号与系统不一致时可直接修改，失焦后自动复校，改对即转入「已匹配」；也可移除后线下核实。
                      </p>
                    </div>
                    <button
                      onClick={() => exportRows(abnormalList, '终审驳回导入_异常数据')}
                      className="shrink-0 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-800 bg-slate-800 px-4 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-700"
                    >
                      <Download size={13} />
                      导出异常商户数据
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/80 dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 whitespace-nowrap">聚合商户号</th>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[140px]">系统商户名称</th>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[130px] whitespace-nowrap">结算人姓名</th>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[130px] whitespace-nowrap">商户手机号</th>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[150px]">驳回原因</th>
                          <th className="px-2.5 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[200px]">异常原因</th>
                          <th className="w-12 px-1 py-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {abnormalList.map((r) => {
                          const sysSettle = r.merchant?.accountHolderName || r.merchant?.contactPerson || '';
                          const sysMobile = r.merchant?.contactPhone || '';
                          const nameDirty = cleanName(sysSettle) !== cleanName(r.record.settleName);
                          const mobileDirty = cleanPhone(sysMobile) !== cleanPhone(r.record.mobile);
                          return (
                            <tr
                              key={r.id}
                              className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                            >
                              <td className="px-2.5 py-3 whitespace-nowrap font-mono font-medium text-slate-700 dark:text-zinc-300">
                                {r.record.aggregatedMerchantId || '—'}
                              </td>
                              <td className="px-2.5 py-3 min-w-[140px] max-w-[180px] truncate align-top font-medium text-slate-700 dark:text-zinc-300" title={r.merchant?.merchantName}>
                                {r.merchant?.merchantName || '—'}
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <input
                                  value={r.record.settleName}
                                  onChange={(e) => updateRecordValue(r.id, 'settleName', e.target.value)}
                                  onBlur={() => revalidateRow(r.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                  }}
                                  placeholder="请输入结算人姓名"
                                  className={`w-full min-w-[130px] rounded-lg border px-2 py-1.5 font-medium outline-none transition-colors focus:ring-2 ${
                                    nameDirty
                                      ? 'border-amber-300 bg-amber-50/70 text-amber-800 focus:ring-amber-400/30 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                                      : 'border-emerald-200 bg-white text-slate-700 focus:ring-emerald-400/30 dark:border-emerald-800 dark:bg-zinc-900 dark:text-zinc-200'
                                  }`}
                                />
                                {nameDirty && (
                                  <div className="mt-0.5 text-[10px] text-amber-600 dark:text-amber-400">系统：{sysSettle || '—'}</div>
                                )}
                              </td>
                              <td className="px-2.5 py-3 align-top">
                                <input
                                  value={r.record.mobile}
                                  onChange={(e) => updateRecordValue(r.id, 'mobile', e.target.value)}
                                  onBlur={() => revalidateRow(r.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                  }}
                                  placeholder="请输入商户手机号"
                                  className={`w-full min-w-[130px] rounded-lg border px-2 py-1.5 font-mono font-medium outline-none transition-colors focus:ring-2 ${
                                    mobileDirty
                                      ? 'border-amber-300 bg-amber-50/70 text-amber-800 focus:ring-amber-400/30 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200'
                                      : 'border-emerald-200 bg-white text-slate-700 focus:ring-emerald-400/30 dark:border-emerald-800 dark:bg-zinc-900 dark:text-zinc-200'
                                  }`}
                                />
                                {mobileDirty && (
                                  <div className="mt-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-400">系统：{sysMobile || '—'}</div>
                                )}
                              </td>
                              <td className="px-2.5 py-3 max-w-[200px] whitespace-normal break-words align-top text-slate-600 dark:text-zinc-400" title={r.record.rejectReason}>
                                {r.record.rejectReason || '—'}
                              </td>
                              <td className="px-2.5 py-3 max-w-[240px] whitespace-normal break-words align-top text-[11px] font-medium leading-relaxed text-red-500">
                                {r.reasons.join('；')}
                              </td>
                              <td className="px-1 py-3 text-center align-top">
                                <button
                                  onClick={() => removeResult(r.id)}
                                  className="cursor-pointer rounded-full px-2 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                                >
                                  移除
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 未匹配数据 */}
              {unmatchedList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h5 className="flex items-center gap-1.5 text-sm font-semibold text-amber-600">
                        <XCircle size={15} />
                        未匹配数据
                      </h5>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                        系统内查不到对应聚合商户号，需线下核实后重新导入。
                      </p>
                    </div>
                    <button
                      onClick={() => exportRows(unmatchedList, '终审驳回导入_未匹配商户', '未匹配商户')}
                      className="shrink-0 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-800 bg-slate-800 px-4 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-700"
                    >
                      <Download size={13} />
                      导出未匹配商户数据
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/80 dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">聚合商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">结算人姓名</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">商户手机号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[200px]">驳回原因</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[220px]">未匹配原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unmatchedList.map((r) => (
                          <tr
                            key={r.id}
                            className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                          >
                            <td className="px-4 py-3 whitespace-nowrap font-mono font-medium text-slate-700 dark:text-zinc-300">
                              {r.record.aggregatedMerchantId || '—'}
                            </td>
                            <td className="px-4 py-3 text-slate-700 dark:text-zinc-300">{r.record.settleName || '—'}</td>
                            <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.record.mobile || '—'}</td>
                            <td className="px-4 py-3 max-w-[220px] whitespace-normal break-words align-top text-slate-600 dark:text-zinc-400" title={r.record.rejectReason}>
                              {r.record.rejectReason || '—'}
                            </td>
                            <td className="px-4 py-3 max-w-[280px] whitespace-normal break-words align-top leading-relaxed text-amber-600 dark:text-amber-400">
                              {r.reasons.join('；')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {matchedList.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-zinc-400">
                  没有可更新的匹配商户，请修正异常数据后重新上传。
                </p>
              )}
            </div>
          )}

          {/* 步骤 2：提交更新 */}
          {step === 2 && (
            <div className="space-y-4">
              {finished ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-100 bg-white py-12 dark:border-emerald-900/40 dark:bg-zinc-900">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/40">
                    <CheckCircle2 className="h-8 w-8 text-rose-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                    批量更新完成
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                    已提交 {matchedList.length} 家商户，审核状态由「终审中」更新为「终审驳回」
                  </p>
                  {abnormalList.length + unmatchedList.length > 0 && (
                    <button
                      onClick={exportAnomalies}
                      className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-800 bg-slate-800 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700"
                    >
                      <Download size={13} />
                      导出异常数据（{abnormalList.length + unmatchedList.length}）
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                      正在提交国通通道审核状态更新…
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                      {doneCount}/{matchedList.length}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all duration-300"
                      style={{ width: `${matchedList.length ? (doneCount / matchedList.length) * 100 : 0}%` }}
                    />
                  </div>
                  <div className="mt-4 max-h-[240px] space-y-1.5 overflow-y-auto">
                    {matchedList.map((r, idx) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-[11px] dark:bg-zinc-800/60"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-slate-500 dark:text-zinc-400">{r.record.aggregatedMerchantId}</span>
                          <span className="truncate text-slate-700 dark:text-zinc-300">{r.merchant?.merchantName}</span>
                        </div>
                        <span className="flex shrink-0 items-center gap-1">
                          {idx < doneCount ? (
                            <>
                              <CheckCircle2 size={12} className="text-emerald-500" />
                              <span className="text-emerald-600 dark:text-emerald-400">已更新</span>
                            </>
                          ) : idx === doneCount ? (
                            <>
                              <Loader2 size={12} className="animate-spin text-rose-500" />
                              <span className="text-rose-600 dark:text-rose-400">提交中</span>
                            </>
                          ) : (
                            <span className="text-slate-400">等待提交</span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-[11px] text-slate-500 dark:text-zinc-400">
            {step === 1 ? (
              <>
                已匹配 <span className="font-semibold text-emerald-600 dark:text-emerald-400">{matchedList.length}</span> 条 ，
                异常 <span className="font-semibold text-amber-600 dark:text-amber-400">{abnormalList.length}</span> 条 ，
                未匹配 <span className="font-semibold text-rose-600 dark:text-rose-400">{unmatchedList.length}</span> 条
              </>
            ) : step === 2 ? (
              finished ? '更新结果已写入商户列表与审核状态变更记录' : '提交中，请勿关闭弹窗'
            ) : (
              '请先上传驳回清单'
            )}
          </div>
          <div className="flex items-center gap-3">
            {step === 0 && (
              <button
                onClick={resetAndClose}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                取消
              </button>
            )}
            {step === 1 && (
              <>
                <button
                  onClick={() => setStep(0)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  上一步
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={matchedList.length === 0}
                  className={`flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold text-white transition-all ${
                    matchedList.length === 0
                      ? 'cursor-not-allowed bg-slate-300 dark:bg-zinc-700'
                      : 'cursor-pointer bg-rose-600 shadow-xs hover:bg-rose-700 active:scale-[0.98]'
                  }`}
                >
                  <span>确认更新审核状态</span>
                  <ArrowRight size={14} />
                </button>
              </>
            )}
            {step === 2 && finished && (
              <button
                onClick={resetAndClose}
                className="cursor-pointer rounded-xl bg-primary-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:bg-primary-700 active:scale-[0.98]"
              >
                完成
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
