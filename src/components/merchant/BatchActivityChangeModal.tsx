import { useState } from 'react';
import { Layers, X, CheckCircle, AlertCircle, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

/** 每个列表每页最多展示条数（超过则分页） */
const PAGE_SIZE = 5;

/** 批量变更活动弹窗中的单条商户明细 */
export interface BatchActivityChangeRow {
  merchantName: string; // 商户名称
  thirdPartyMerchantNo: string; // 三方商户号（匹配活动商户库用）
  oldActivity: string; // 原活动
  region?: string; // 区域
  aggregatedMerchantId?: string; // 聚合商户号
  teamName?: string; // 团队
  salesPersonInfo?: string; // 业务员信息（姓名 / 电话）
  /** 是否具备变更条件（由调用方判定：入网审核通过 且 三方商户号非空） */
  eligible: boolean;
  /** 不具备条件原因 */
  ineligibleReason?: string;
}

interface Props {
  /** 已选中的商户明细（含具备 / 不具备变更条件两类） */
  rows: BatchActivityChangeRow[];
  /** 新活动候选列表 */
  activityOptions: readonly string[];
  onClose: () => void;
  /** 确认变更：回传选中的新活动（仅对具备条件的商户生效，由调用方落地） */
  onConfirm: (newActivity: string) => void;
}

/** 列表底部翻页条（每页 PAGE_SIZE 条，超过一页才显示） */
function Pagination({ total, page, onPageChange }: { total: number; page: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 px-3 py-2 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
      >
        上一页
      </button>
      <span className="font-mono">{page} / {totalPages}</span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
      >
        下一页
      </button>
    </div>
  );
}

/**
 * 批量变更活动弹窗（商户列表入口）。
 * 选中多条商户记录 → 区分「具备变更条件」与「不具备变更条件」两类展示（每页最多 5 条，超出分页），
 * 不具备条件的支持导出；确认后仅对具备条件的商户生成批量审核表（批量变更活动）记录，
 * 审核通过后由批量审核表落地至活动商户列表。
 */
export default function BatchActivityChangeModal({ rows, activityOptions, onClose, onConfirm }: Props) {
  const [newActivity, setNewActivity] = useState('');
  const [eligiblePage, setEligiblePage] = useState(1);
  const [ineligiblePage, setIneligiblePage] = useState(1);
  const eligibleRows = rows.filter((r) => r.eligible);
  const ineligibleRows = rows.filter((r) => !r.eligible);
  const eligibleTotalPages = Math.max(1, Math.ceil(eligibleRows.length / PAGE_SIZE));
  const ineligibleTotalPages = Math.max(1, Math.ceil(ineligibleRows.length / PAGE_SIZE));
  const curEligiblePage = Math.min(eligiblePage, eligibleTotalPages);
  const curIneligiblePage = Math.min(ineligiblePage, ineligibleTotalPages);
  const eligiblePageRows = eligibleRows.slice((curEligiblePage - 1) * PAGE_SIZE, curEligiblePage * PAGE_SIZE);
  const ineligiblePageRows = ineligibleRows.slice((curIneligiblePage - 1) * PAGE_SIZE, curIneligiblePage * PAGE_SIZE);

  /** 导出不具备变更条件的商户（聚合商户号 / 商户名称 / 区域 / 团队 / 业务员信息 / 原因） */
  const handleExportIneligible = () => {
    if (ineligibleRows.length === 0) return;
    const wsData = [
      ['聚合商户号', '商户名称', '区域', '团队', '业务员信息', '不具备原因'],
      ...ineligibleRows.map((r) => [
        r.aggregatedMerchantId || '—',
        r.merchantName,
        r.region || '—',
        r.teamName || '—',
        r.salesPersonInfo || '—',
        r.ineligibleReason || '—',
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [{ wch: 20 }, { wch: 30 }, { wch: 18 }, { wch: 16 }, { wch: 20 }, { wch: 32 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '不具备变更条件商户');
    XLSX.writeFile(wb, '批量变更活动-不具备变更条件商户.xlsx');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">批量变更活动</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="text-slate-500 dark:text-zinc-400 leading-relaxed">
          已选中 <span className="font-bold text-emerald-600">{rows.length}</span> 条商户记录，统一将「新活动」应用到具备变更条件的商户。
        </div>

        {/* 新活动选择 */}
        <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
          <span className="text-slate-600 dark:text-zinc-300 font-semibold shrink-0">新活动</span>
          <select
            value={newActivity}
            onChange={(e) => setNewActivity(e.target.value)}
            className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
          >
            <option value="">请选择新活动…</option>
            {activityOptions.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1">
          {/* 具备变更条件：聚合商户号 / 商户名称 / 区域 / 业务员信息 / 新活动 */}
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 px-1 pb-2 text-xs font-bold text-emerald-600">
              <CheckCircle size={14} />
              可变更商户（{eligibleRows.length} 条）
            </div>
            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3 font-mono">聚合商户号</th>
                    <th className="p-3">商户名称</th>
                    <th className="p-3">区域</th>
                    <th className="p-3">业务员信息</th>
                    <th className="p-3 text-center">新活动</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {eligiblePageRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400">暂无具备变更条件的商户</td>
                    </tr>
                  ) : (
                    eligiblePageRows.map((m) => (
                      <tr key={m.thirdPartyMerchantNo || m.merchantName}>
                        <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">{m.aggregatedMerchantId || '—'}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-100">{m.merchantName}</td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400">{m.region || '—'}</td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400">{m.salesPersonInfo || '—'}</td>
                        <td className="p-3 text-center">
                          <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium">
                            {newActivity || '—'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <Pagination total={eligibleRows.length} page={curEligiblePage} onPageChange={setEligiblePage} />
            </div>
          </div>

          {/* 不具备变更条件：聚合商户号 / 商户名称 / 区域 / 团队 / 业务员信息（支持导出） */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between px-1 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600">
                <AlertCircle size={14} />
                不可变更商户（{ineligibleRows.length} 条）
              </div>
              {ineligibleRows.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportIneligible}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download size={13} className="text-emerald-600" />
                  导出
                </button>
              )}
            </div>
            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3 font-mono">聚合商户号</th>
                    <th className="p-3">商户名称</th>
                    <th className="p-3">区域</th>
                    <th className="p-3">团队</th>
                    <th className="p-3">业务员信息</th>
                    <th className="p-3">不具备原因</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {ineligiblePageRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">所选商户均为可变更商户</td>
                    </tr>
                  ) : (
                    ineligiblePageRows.map((m) => (
                      <tr key={m.aggregatedMerchantId || m.merchantName} className="bg-rose-50/40 dark:bg-rose-950/20">
                        <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">{m.aggregatedMerchantId || '—'}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-100">{m.merchantName}</td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400">{m.region || '—'}</td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400">{m.teamName || '—'}</td>
                        <td className="p-3 text-slate-500 dark:text-zinc-400">{m.salesPersonInfo || '—'}</td>
                        <td className="p-3">
                          <span className="text-rose-500 font-bold flex items-center gap-1">
                            <AlertCircle size={12} />
                            {m.ineligibleReason || '—'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <Pagination total={ineligibleRows.length} page={curIneligiblePage} onPageChange={setIneligiblePage} />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={!newActivity || eligibleRows.length === 0}
            onClick={() => onConfirm(newActivity)}
            className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-semibold shadow-xs cursor-pointer"
          >
            确认变更{eligibleRows.length > 0 ? `（${eligibleRows.length}）` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
