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
  ShieldCheck,
  Info,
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

  /** 校验：聚合商户号必须存在 + 状态必须终审中 + 聚合商户号/结算人姓名/商户手机号必须与系统一致 */
  function buildMatchResults(recs: RejectImportRecord[]): MatchRow[] {
    const pool = merchants.filter((m) => (m.channel || '') === channel);
    const byNo = new Map<string, Merchant>();
    pool.forEach((m) => {
      const key = cleanCode(m.aggregatedMerchantId);
      if (key && !byNo.has(key)) byNo.set(key, m);
    });

    return recs.map((record, i) => {
      const id = `rej-${i}-${Date.now()}`;
      const no = cleanCode(record.aggregatedMerchantId);
      if (!no) {
        return { id, record, type: 'unmatched', reasons: ['导入数据缺少「聚合商户号」'] };
      }
      const hit = byNo.get(no);
      if (!hit) {
        return { id, record, type: 'unmatched', reasons: [`系统内查询不到「聚合商户号 ${record.aggregatedMerchantId}」`] };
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
        return { id, record, type: 'abnormal', merchant: hit, reasons };
      }
      return { id, record, type: 'matched', merchant: hit, reasons: [] };
    });
  }

  /** 导出异常数据（含未匹配），用于线下核实后重新导入 */
  function exportAnomalies() {
    const rows = [...abnormalList, ...unmatchedList].map((r) => [
      r.record.aggregatedMerchantId,
      r.record.settleName,
      r.record.mobile,
      r.record.rejectReason,
      r.type === 'abnormal' ? '异常数据' : '未匹配商户',
      r.reasons.join('；'),
    ]);
    if (rows.length === 0) return;
    const ws = XLSX.utils.aoa_to_sheet([
      [...TEMPLATE_HEADERS, '匹配结果', '异常原因'],
      ...rows,
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '异常数据');
    XLSX.writeFile(wb, `终审驳回导入_异常数据_${nowStr()}.xlsx`);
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

  const typeMeta: Record<MatchType, { label: string; chip: string; icon: typeof CheckCircle2 }> = {
    matched: {
      label: '已匹配',
      chip: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
      icon: CheckCircle2,
    },
    abnormal: {
      label: '异常数据',
      chip: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
      icon: AlertTriangle,
    },
    unmatched: {
      label: '未匹配商户',
      chip: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
      icon: XCircle,
    },
  };

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex max-h-[92vh] w-[920px] max-w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-rose-100 bg-gradient-to-r from-rose-50/80 to-white px-6 py-4 dark:border-rose-950/60 dark:from-rose-950/25 dark:to-zinc-900">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200/70 bg-rose-50 text-rose-600 shadow-xs dark:border-rose-800/50 dark:bg-rose-950/50 dark:text-rose-400">
              <XCircle size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                  导入三方数据 · 更新为审核驳回
                </h2>
                <span className="rounded-md border border-rose-200/70 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
                  {channel}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                  终审中 → 终审驳回
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                按「聚合商户号」匹配，四项校验通过后批量回写审核状态与驳回原因
              </p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={18} />
          </button>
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
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                      active
                        ? 'bg-rose-600 text-white'
                        : done
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500'
                    }`}
                  >
                    {done ? <CheckCircle2 size={12} /> : idx + 1}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      active ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && <div className="h-px flex-1 bg-slate-100 dark:bg-zinc-800" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/60 p-6 dark:bg-zinc-950/40">
          {/* 规则说明 */}
          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <button
              onClick={() => setRulesExpanded((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left"
            >
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                <ShieldCheck size={14} className="shrink-0 text-rose-500" />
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
                  '「聚合商户号」必须存在：系统内查不到该聚合商户号 → 未匹配商户。',
                  '审核状态必须为「终审中」：其余状态 → 异常数据。',
                  '「聚合商户号」「结算人姓名」「商户手机号」必须与系统信息完全一致。',
                  '四项校验全部通过 → 已匹配，可直接更新审核状态为「终审驳回」。',
                  '任一项不一致 → 异常数据，需核实后重新导入；异常与未匹配数据统一导出处理。',
                ].map((text) => (
                  <div key={text} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
                    <Info size={12} className="mt-0.5 shrink-0 text-slate-400" />
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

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
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-sm font-medium text-rose-700 shadow-sm transition-all hover:border-rose-300 hover:bg-rose-100 active:scale-[0.97] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
                >
                  <FileSpreadsheet size={14} />
                  <span>上传本地文件</span>
                </button>
              </div>
              <p className="mt-3 text-xs font-normal text-slate-400 dark:text-zinc-500">
                支持上传 .xlsx、.xls、.csv 格式表格文件（演示环境点击「点击上传」自动填充模拟数据）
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

          {/* 步骤 1：匹配校验 */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                  <FileSpreadsheet size={13} />
                  <span className="max-w-[380px] truncate font-medium text-slate-700 dark:text-zinc-300">{fileName}</span>
                  <span>· 共 {records.length} 条</span>
                </div>
                <div className="flex items-center gap-2">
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
                  <button
                    onClick={exportAnomalies}
                    disabled={abnormalList.length + unmatchedList.length === 0}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                      abnormalList.length + unmatchedList.length === 0
                        ? 'cursor-not-allowed border border-slate-200 text-slate-400 dark:border-zinc-700 dark:text-zinc-600'
                        : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700'
                    }`}
                  >
                    <Download size={13} />
                    导出异常数据（{abnormalList.length + unmatchedList.length}）
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {(['matched', 'abnormal', 'unmatched'] as MatchType[]).map((t) => {
                  const meta = typeMeta[t];
                  const count =
                    t === 'matched' ? matchedList.length : t === 'abnormal' ? abnormalList.length : unmatchedList.length;
                  const Icon = meta.icon;
                  return (
                    <div
                      key={t}
                      className={`rounded-xl border p-4 ${meta.chip}`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Icon size={13} />
                        <span className="text-[11px] font-semibold">{meta.label}</span>
                      </div>
                      <div className="mt-1 text-2xl font-bold">{count}</div>
                    </div>
                  );
                })}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 dark:bg-zinc-800/60">
                    <tr className="text-slate-600 dark:text-zinc-300">
                      <th className="px-3 py-2.5 font-semibold">聚合商户号</th>
                      <th className="px-3 py-2.5 font-semibold">结算人姓名</th>
                      <th className="px-3 py-2.5 font-semibold">商户手机号</th>
                      <th className="px-3 py-2.5 font-semibold">驳回原因</th>
                      <th className="px-3 py-2.5 font-semibold">匹配结果</th>
                      <th className="px-3 py-2.5 font-semibold">系统商户 / 异常原因</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => {
                      const meta = typeMeta[r.type];
                      return (
                        <tr
                          key={r.id}
                          className="border-t border-slate-100 transition-colors hover:bg-slate-50/60 dark:border-zinc-800 dark:hover:bg-zinc-800/40"
                        >
                          <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-zinc-300">
                            {r.record.aggregatedMerchantId || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700 dark:text-zinc-300">{r.record.settleName || '—'}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-zinc-400">{r.record.mobile || '—'}</td>
                          <td className="max-w-[220px] truncate px-3 py-2.5 text-slate-600 dark:text-zinc-400" title={r.record.rejectReason}>
                            {r.record.rejectReason || '—'}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${meta.chip}`}>
                              <meta.icon size={10} />
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            {r.merchant ? (
                              <div>
                                <div className="font-medium text-slate-700 dark:text-zinc-300">{r.merchant.merchantName}</div>
                                {r.reasons.length > 0 && (
                                  <div className="mt-0.5 text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
                                    {r.reasons.join('；')}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-[11px] leading-relaxed text-rose-600 dark:text-rose-400">
                                {r.reasons.join('；')}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
