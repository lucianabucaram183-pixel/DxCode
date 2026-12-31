import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { BellRing, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import {
  RISK_IMPORT_REQUIRED_COLUMNS,
  RISK_IMPORT_TEMPLATE_COLUMNS,
  type RiskImportRecord,
} from '../../../types/riskMerchant';
import { buildRiskMerchantMatchMap } from '../../../utils/riskMerchantMatch';

export interface RiskImportModalProps {
  onImport: (records: RiskImportRecord[]) => void;
  onClose: () => void;
}

/** 接口对接通道，不走数据导入 */
const API_CHANNELS = ['国通', '银盛'];

function formatCellDate(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
  }
  return String(value).trim();
}

/**
 * 导入风控数据弹窗
 * - 加载并展示导入模版列：聚合商户号、所属通道、商户名称、三方商户号、调查类型、调查原因、下发时间、到期时间
 * - 所属通道、商户名称、三方商户号根据聚合商户号自动匹配展示
 * - 支持下载导入模版、上传 xlsx/xls/csv 文件并校验数据
 * - 导入成功后触发向展业端（多鑫创联）与商户端（哆鑫宝）发送整改通知
 */
export default function RiskImportModal({ onImport, onClose }: RiskImportModalProps) {
  const [records, setRecords] = useState<RiskImportRecord[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    const example = [
      {
        '聚合商户号': '6574839201657483',
        '所属通道': '富友',
        '商户名称': '沈阳东北重工机械有限公司',
        '三方商户号': '800000018',
        '调查类型': '调查',
        '调查原因': '交易金额与经营规模不符',
        '下发时间': '2026-09-23 10:00:00',
        '到期时间': '2026-10-23',
      },
    ];
    const sheet = XLSX.utils.json_to_sheet(example, { header: [...RISK_IMPORT_TEMPLATE_COLUMNS] });
    sheet['!cols'] = [
      { wch: 22 },
      { wch: 12 },
      { wch: 28 },
      { wch: 16 },
      { wch: 10 },
      { wch: 36 },
      { wch: 20 },
      { wch: 14 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, '风控数据导入模版');
    XLSX.writeFile(workbook, '风控数据导入模版.xlsx');
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setRecords([]);
    setFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) {
        setError('文件内容为空，请检查后重新上传');
        return;
      }
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      const headers = (XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' })[0] || []).map((h) => String(h).trim());
      const missingHeaders = RISK_IMPORT_REQUIRED_COLUMNS.filter((col) => !headers.includes(col));
      if (missingHeaders.length > 0) {
        setError(`导入模版缺少列：${missingHeaders.join('、')}，请下载最新导入模版`);
        return;
      }
      if (rawRows.length === 0) {
        setError('未读取到有效数据，请检查导入文件');
        return;
      }

      const merchantMap = buildRiskMerchantMatchMap();
      const parsed: RiskImportRecord[] = [];
      const errors: string[] = [];
      rawRows.forEach((row, index) => {
        const rowNo = index + 2;
        const aggregatedMerchantId = formatCellDate(row['聚合商户号']);
        const typeRaw = formatCellDate(row['调查类型']);
        const surveyReason = formatCellDate(row['调查原因']);
        const issueTime = formatCellDate(row['下发时间']);
        const expireTime = formatCellDate(row['到期时间']);
        if (!aggregatedMerchantId && !typeRaw && !surveyReason && !issueTime && !expireTime) return;
        if (!aggregatedMerchantId) {
          errors.push(`第 ${rowNo} 行：聚合商户号不能为空`);
          return;
        }
        const matched = merchantMap.get(aggregatedMerchantId);
        if (!matched) {
          errors.push(`第 ${rowNo} 行：未匹配到聚合商户号 ${aggregatedMerchantId} 对应的商户信息`);
          return;
        }
        if (API_CHANNELS.includes(matched.channel)) {
          errors.push(`第 ${rowNo} 行：聚合商户号所属通道为「${matched.channel}」，接口对接通道无需数据导入`);
          return;
        }
        let surveyType = '';
        if (typeRaw === '调查' || typeRaw === '1') surveyType = '调查';
        else if (typeRaw === '通知' || typeRaw === '2') surveyType = '通知';
        else {
          errors.push(`第 ${rowNo} 行：调查类型仅支持「调查」或「通知」`);
          return;
        }
        if (!surveyReason) {
          errors.push(`第 ${rowNo} 行：调查原因不能为空`);
          return;
        }
        parsed.push({
          aggregatedMerchantId,
          channel: matched.channel,
          merchantName: matched.merchantName,
          thirdPartyMerchantId: matched.thirdPartyMerchantId,
          surveyType,
          surveyReason,
          issueTime,
          expireTime,
        });
      });
      if (errors.length > 0) {
        setError(errors.slice(0, 5).join('；') + (errors.length > 5 ? `（另有 ${errors.length - 5} 条错误）` : ''));
        return;
      }
      if (parsed.length === 0) {
        setError('未读取到有效数据，请检查导入文件');
        return;
      }
      setRecords(parsed);
    } catch {
      setError('文件解析失败，请确认为 xlsx / xls / csv 格式');
    }
  };

  const handleConfirm = () => {
    if (records.length === 0) {
      setError('请先上传并解析导入文件');
      return;
    }
    onImport(records);
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <FileSpreadsheet size={20} className="text-primary-600 dark:text-primary-400" />
              导入风控数据
            </h3>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-zinc-400">
              数据导入适用于银盛、国通外的其他通道风控通知
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* 导入模版 */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-700 dark:text-zinc-200">导入模版</div>
                <div className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-500">
                  所属通道、商户名称、三方商户号根据聚合商户号自动匹配展示，无需填写
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-primary-200 bg-white px-3 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-primary-800 dark:bg-zinc-900 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
              >
                <Download size={14} />
                下载导入模版
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 dark:bg-zinc-800/60 dark:text-zinc-300">
                  <tr className="whitespace-nowrap">
                    {RISK_IMPORT_TEMPLATE_COLUMNS.map((col, idx) => (
                      <th key={col} className="px-3 py-2.5 font-semibold">
                        <span className="mr-1 text-slate-400">{idx + 1}.</span>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-100 text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                    <td className="px-3 py-2 font-mono">6574839201657483</td>
                    <td className="px-3 py-2">富友</td>
                    <td className="px-3 py-2">沈阳东北重工机械有限公司</td>
                    <td className="px-3 py-2 font-mono">800000018</td>
                    <td className="px-3 py-2">调查 / 通知</td>
                    <td className="px-3 py-2">交易金额与经营规模不符</td>
                    <td className="px-3 py-2 tabular-nums">2026-09-23 10:00:00</td>
                    <td className="px-3 py-2 tabular-nums">2026-10-23</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 文件 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
              导入文件 <span className="text-rose-500">*</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-400 hover:bg-primary-50/40 hover:text-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-primary-600 dark:hover:bg-primary-950/30 cursor-pointer"
            >
              <Upload size={14} />
              {fileName ? `已选择：${fileName}` : '选择导入文件'}
            </button>
          </div>

          {records.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                已解析 <span className="font-bold">{records.length}</span> 条数据，匹配结果如下
              </div>
              <div className="max-h-56 overflow-auto rounded-xl border border-emerald-200/80 bg-white dark:border-emerald-900/60 dark:bg-zinc-900">
                <table className="w-full text-left text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-zinc-800/70 dark:text-zinc-300">
                    <tr className="whitespace-nowrap">
                      <th className="px-2.5 py-2 font-semibold">聚合商户号</th>
                      <th className="px-2.5 py-2 font-semibold">所属通道</th>
                      <th className="px-2.5 py-2 font-semibold">商户名称</th>
                      <th className="px-2.5 py-2 font-semibold">三方商户号</th>
                      <th className="px-2.5 py-2 font-semibold">调查类型</th>
                      <th className="px-2.5 py-2 font-semibold">调查原因</th>
                      <th className="px-2.5 py-2 font-semibold">下发时间</th>
                      <th className="px-2.5 py-2 font-semibold">到期时间</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {records.slice(0, 20).map((rec, index) => (
                      <tr key={`${rec.aggregatedMerchantId}-${index}`} className="whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        <td className="px-2.5 py-1.5 font-mono">{rec.aggregatedMerchantId}</td>
                        <td className="px-2.5 py-1.5">{rec.channel}</td>
                        <td className="max-w-[180px] truncate px-2.5 py-1.5" title={rec.merchantName}>{rec.merchantName}</td>
                        <td className="px-2.5 py-1.5 font-mono">{rec.thirdPartyMerchantId}</td>
                        <td className="px-2.5 py-1.5">{rec.surveyType}</td>
                        <td className="max-w-[180px] truncate px-2.5 py-1.5" title={rec.surveyReason}>{rec.surveyReason}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">{rec.issueTime || '—'}</td>
                        <td className="px-2.5 py-1.5 tabular-nums">{rec.expireTime || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {records.length > 20 && (
                <div className="text-[11px] text-slate-400 dark:text-zinc-500">仅展示前 20 条，确认后将全部导入</div>
              )}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* 通知提示 */}
          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
            <BellRing size={14} className="mt-0.5 shrink-0" />
            <span>
              导入的数据与接口数据均会触发向展业端（多鑫创联）和商户端（哆鑫宝）发送整改通知；展业端/商户端提交整改后进入审核流程。
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={records.length === 0}
            className="h-9 rounded-xl bg-primary-600 px-5 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            确认导入
          </button>
        </div>
      </div>
    </div>
  );
}
