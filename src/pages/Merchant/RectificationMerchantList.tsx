import React from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Download,
  Inbox,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { useRectificationListViewModel } from '../../viewmodels/useRectificationListViewModel';
import {
  RECTIFY_STATUS_OPTIONS,
  type RectificationRow,
  type RectifyStatus,
} from '../../types/rectificationMerchant';
import { resolveRemainingDays } from '../../utils/rectificationMerchantStorage';
import RectificationDetailModal from '../../components/merchant/rectification/RectificationHandleModal';
import RectificationImportModal from '../../components/merchant/rectification/RectificationImportModal';
import RiskApproveTimeModal from '../../components/merchant/risk/RiskApproveTimeModal';

const STATUS_BADGE: Record<RectifyStatus, string> = {
  '未整改': 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
  '已整改': 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
};

function remainingClass(text: string): string {
  if (text.startsWith('已逾期')) return 'font-semibold text-rose-600 dark:text-rose-400';
  if (text.startsWith('今日到期')) return 'font-semibold text-amber-600 dark:text-amber-400';
  const match = text.match(/剩余\s*(\d+)\s*天/);
  if (match && Number(match[1]) <= 3) return 'font-semibold text-amber-600 dark:text-amber-400';
  return 'text-slate-600 dark:text-zinc-300';
}

function channelBadgeClass(channel: string): string {
  if (channel === '国通') return 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400';
  if (channel === '银盛') return 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400';
  return 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400';
}

/**
 * 商户管理 → 整改商户列表
 * 数据来源：国通通过接口同步，其他通道通过数据导入
 */
export default function RectificationMerchantList() {
  const vm = useRectificationListViewModel();
  const { filters, setFilters, selectedIds, pageRows } = vm;

  const pageIds = pageRows.map((row) => row.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = pageIds.some((id) => selectedIds.has(id));
  const approveRows = vm.approveModal
    ? vm.rows.filter((row) => vm.approveModal?.rowIds.includes(row.id))
    : [];

  const renderRowActions = (row: RectificationRow) => (
    <div className="flex items-center justify-center whitespace-nowrap">
      <button
        type="button"
        onClick={() => vm.openDetail(row)}
        className="rounded-lg px-1 py-0.5 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
      >
        查看详情
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="flex items-center gap-2">
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">商户名称</label>
            <input
              value={filters.merchantName}
              onChange={(e) => setFilters((prev) => ({ ...prev, merchantName: e.target.value }))}
              placeholder="请输入商户名称（模糊查询）"
              className="h-9 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">聚合商户号</label>
            <input
              value={filters.aggregatedMerchantId}
              onChange={(e) => setFilters((prev) => ({ ...prev, aggregatedMerchantId: e.target.value }))}
              placeholder="请输入聚合商户号（精确查询）"
              className="h-9 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 text-xs text-slate-800 outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">所属通道</label>
            <div className="min-w-0 flex-1">
              <M3Select
                value={filters.channel}
                onChange={(val) => setFilters((prev) => ({ ...prev, channel: String(val) }))}
                options={vm.channelOptions}
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">整改状态</label>
            <div className="min-w-0 flex-1">
              <M3Select
                value={filters.rectifyStatus}
                onChange={(val) => setFilters((prev) => ({ ...prev, rectifyStatus: val as typeof prev.rectifyStatus }))}
                options={RECTIFY_STATUS_OPTIONS}
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={vm.handleSearch}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-600 px-5 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
            >
              <Search size={14} />
              查询
            </button>
            <button
              type="button"
              onClick={vm.handleReset}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RotateCcw size={14} />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* 列表 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="text-sm font-bold text-slate-800 dark:text-zinc-100">
            商户整改列表
            <span className="ml-2 text-xs font-normal text-slate-500 dark:text-zinc-400">共 {vm.total} 条</span>
            {selectedIds.size > 0 && (
              <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-600 dark:bg-primary-950/40 dark:text-primary-300">
                已选 {selectedIds.size} 条
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={vm.openImport}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Upload size={14} />
              导入整改数据
            </button>
            <button
              type="button"
              onClick={vm.exportData}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Download size={14} />
              导出数据
            </button>
            <button
              type="button"
              onClick={vm.openMarkApproved}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-600 px-3.5 text-xs font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer"
            >
              <BadgeCheck size={14} />
              标记审核通过
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1320px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 dark:bg-zinc-800/60 dark:text-zinc-300">
              <tr className="whitespace-nowrap">
                <th className="w-10 px-3 py-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={allPageSelected ? true : somePageSelected ? 'mixed' : false}
                    aria-label="全选当前页"
                    onClick={vm.toggleSelectPage}
                    className={`flex h-4 w-4 items-center justify-center rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer ${
                      allPageSelected || somePageSelected
                        ? 'border-primary-600 bg-primary-600 text-white'
                        : 'border-slate-300 bg-white hover:border-primary-400 dark:border-zinc-600 dark:bg-zinc-800'
                    }`}
                  >
                    {allPageSelected ? (
                      <Check size={11} strokeWidth={3} />
                    ) : somePageSelected ? (
                      <span className="h-0.5 w-2 rounded bg-white" />
                    ) : null}
                  </button>
                </th>
                <th className="px-3 py-3 font-semibold">商户名称</th>
                <th className="px-3 py-3 font-semibold">剩余日期</th>
                <th className="px-3 py-3 font-semibold">聚合商户号</th>
                <th className="px-3 py-3 font-semibold">问题类型</th>
                <th className="px-3 py-3 font-semibold">整改状态</th>
                <th className="px-3 py-3 font-semibold">整改提交渠道</th>
                <th className="px-3 py-3 font-semibold">下发日期</th>
                <th className="px-3 py-3 font-semibold">审核通过日期</th>
                <th className="px-3 py-3 text-center font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-14 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <Inbox size={28} className="opacity-40" />
                      <span>暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const selected = selectedIds.has(row.id);
                  const remain = resolveRemainingDays(row.expireTime);
                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        selected
                          ? 'bg-primary-50/50 dark:bg-primary-950/20'
                          : 'hover:bg-slate-50/70 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={selected}
                          aria-label={`选择 ${row.aggregatedMerchantId}`}
                          onClick={() => vm.toggleSelectRow(row.id)}
                          className={`flex h-4 w-4 items-center justify-center rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer ${
                            selected
                              ? 'border-primary-600 bg-primary-600 text-white'
                              : 'border-slate-300 bg-white hover:border-primary-400 dark:border-zinc-600 dark:bg-zinc-800'
                          }`}
                        >
                          {selected && <Check size={11} strokeWidth={3} />}
                        </button>
                      </td>
                      <td className="max-w-[240px] px-3 py-3">
                        <div className="truncate font-semibold text-slate-800 dark:text-zinc-100" title={row.merchantName}>
                          {row.merchantName}
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-3 py-3 tabular-nums ${remainingClass(remain)}`}>{remain}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-slate-700 dark:text-zinc-200">{row.aggregatedMerchantId}</td>
                      <td className="max-w-[240px] px-3 py-3">
                        <div className="truncate text-slate-600 dark:text-zinc-300" title={row.problemType}>{row.problemType || '—'}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[row.rectifyStatus]}`}>
                          {row.rectifyStatus}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${channelBadgeClass(row.channel)}`}>
                          {row.channel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-600 dark:text-zinc-300">{row.issueDate || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-600 dark:text-zinc-300">{row.approveTime || '—'}</td>
                      <td className="px-3 py-3">{renderRowActions(row)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-4 dark:border-zinc-800">
          <Pagination
            totalItems={vm.total}
            pageSize={vm.pageSize}
            currentPage={vm.currentPage}
            onPageChange={vm.setCurrentPage}
            onPageSizeChange={(size) => { vm.setPageSize(size); vm.setCurrentPage(1); }}
          />
        </div>
      </div>

      {/* 查看详情 */}
      {vm.detailRow && (
        <RectificationDetailModal
          row={vm.detailRow}
          onClose={() => vm.setDetailRow(null)}
        />
      )}

      {/* 标记审核通过 */}
      {vm.approveModal && (
        <RiskApproveTimeModal
          rows={approveRows}
          description="确认后该时间将写入列表「审核通过日期」，整改状态同步更新为「已整改」。"
          onConfirm={(approveTime) => vm.confirmMarkApproved(approveTime)}
          onClose={() => vm.setApproveModal(null)}
        />
      )}

      {/* 导入整改数据 */}
      {vm.importOpen && (
        <RectificationImportModal
          onImport={(records) => vm.importRecords(records)}
          onClose={() => vm.setImportOpen(false)}
        />
      )}

      {/* 全局提示 */}
      {vm.toast && (
        <div className="pointer-events-none fixed inset-x-0 top-6 z-[200] flex justify-center">
          <div
            className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold shadow-xl animate-in fade-in zoom-in-95 duration-150 ${
              vm.toast.type === 'error'
                ? 'bg-rose-600 text-white'
                : vm.toast.type === 'info'
                  ? 'bg-slate-800 text-white dark:bg-zinc-700'
                  : 'bg-emerald-600 text-white'
            }`}
          >
            {vm.toast.type === 'error' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
            {vm.toast.text}
          </div>
        </div>
      )}
    </div>
  );
}
