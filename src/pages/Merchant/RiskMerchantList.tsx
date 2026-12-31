import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Download,
  Inbox,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { useRiskMerchantListViewModel } from '../../viewmodels/useRiskMerchantListViewModel';
import {
  RISK_AUDIT_STATUS_OPTIONS,
  type RiskMerchantRow,
} from '../../types/riskMerchant';
import {
  getSurveyReasonItems,
  resolveAuditStatusText,
  resolveDisposalText,
  resolveMeasuresText,
  resolveSurveyTypeText,
} from '../../utils/riskMerchantStorage';
import RiskSurveyDetailModal from '../../components/merchant/risk/RiskSurveyDetailModal';
import RiskMaterialsModal from '../../components/merchant/risk/RiskMaterialsModal';
import RiskAbnormalOrdersModal from '../../components/merchant/risk/RiskAbnormalOrdersModal';
import RiskSurveyHandleModal from '../../components/merchant/risk/RiskSurveyHandleModal';
import RiskAuditModal from '../../components/merchant/risk/RiskAuditModal';
import RiskImportModal from '../../components/merchant/risk/RiskImportModal';
import RiskApproveTimeModal from '../../components/merchant/risk/RiskApproveTimeModal';

const AUDIT_STATUS_OPTIONS = [
  { value: '', label: '全部' },
  ...RISK_AUDIT_STATUS_OPTIONS,
];

/** 根据当前行生成「更多」菜单项 */
function getMoreActions(row: RiskMerchantRow): string[] {
  const items = ['风控材料', '异常流水'];
  if (row.surveyType === '2') return items;
  if (row.channel !== '国通') {
    const approved = Boolean(row.approveTime) || row.auditStatus === '3';
    items.push(approved ? '取消标记审核通过' : '标记审核通过');
  }
  if (row.channel === '国通' && row.auditStatus === '7') {
    items.push('三方审核');
  }
  return items;
}

/**
 * 商户管理 → 风控商户列表
 * 数据来源：接口对接（银盛、国通）+ 数据导入（其他通道）
 */
export default function RiskMerchantList() {
  const vm = useRiskMerchantListViewModel();
  const { filters, setFilters, selectedIds, pageRows } = vm;

  // 操作列「更多」浮层
  const [moreMenu, setMoreMenu] = useState<{ row: RiskMerchantRow; top: number; left: number } | null>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const MORE_MENU_WIDTH = 172;

  const toggleMoreMenu = (e: React.MouseEvent<HTMLButtonElement>, row: RiskMerchantRow) => {
    e.stopPropagation();
    if (moreMenu?.row.id === row.id) {
      setMoreMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = getMoreActions(row).length * 40 + 14;
    const left = Math.max(12, Math.min(rect.right - MORE_MENU_WIDTH, window.innerWidth - MORE_MENU_WIDTH - 12));
    const top =
      window.innerHeight - rect.bottom < menuHeight + 12
        ? rect.top - menuHeight - 6
        : rect.bottom + 6;
    moreTriggerRef.current = e.currentTarget;
    setMoreMenu({ row, top: Math.max(12, top), left });
  };

  useEffect(() => {
    if (!moreMenu) return;
    const handleMouseDown = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (moreMenuRef.current?.contains(target)) return;
      if (moreTriggerRef.current?.contains(target)) return;
      setMoreMenu(null);
    };
    const handleClose = () => setMoreMenu(null);
    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [moreMenu]);

  /** 下载附件：演示环境生成本地文件；失败提示「材料下载失败，请重试」 */
  const handleDownload = (row: RiskMerchantRow, label: string, fileUrl: string) => {
    try {
      const fileName = `${row.surveyId || row.thirdPartyMerchantId || row.aggregatedMerchantId}_${label}.txt`;
      const content = [
        '【演示文件】风控材料下载',
        `调查编号：${row.surveyId || '—'}`,
        `商户名称：${row.merchantName}`,
        `附件：${label}`,
        `附件路径：${fileUrl}`,
      ].join('\n');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
      vm.showToast(`已开始下载：${fileName}`, 'success');
    } catch {
      vm.showToast('材料下载失败，请重试', 'error');
    }
  };

  const pageIds = pageRows.map((row) => row.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = pageIds.some((id) => selectedIds.has(id));

  const batchAuditTargets = vm.rows.filter(
    (row) =>
      selectedIds.has(row.id) &&
      row.channel === '国通' &&
      row.surveyType !== '2' &&
      row.auditStatus === '2',
  );
  const auditModalRow =
    vm.auditModal?.kind === 'third-party'
      ? vm.rows.find((row) => row.id === vm.auditModal?.rowId) || null
      : null;
  const approveModalRows = vm.approveModal
    ? vm.rows.filter((row) => vm.approveModal?.rowIds.includes(row.id))
    : [];

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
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
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">商户名称</label>
            <input
              value={filters.merchantName}
              onChange={(e) => setFilters((prev) => ({ ...prev, merchantName: e.target.value }))}
              placeholder="请输入商户名称（模糊查询）"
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
            <label className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-zinc-300">审核状态</label>
            <div className="min-w-0 flex-1">
              <M3Select
                value={filters.auditStatus}
                onChange={(val) => setFilters((prev) => ({ ...prev, auditStatus: val as typeof prev.auditStatus }))}
                options={AUDIT_STATUS_OPTIONS}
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
            风控商户列表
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
              onClick={vm.openBatchAudit}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <ClipboardCheck size={14} />
              批量审核
            </button>
            <button
              type="button"
              onClick={vm.openImport}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Upload size={14} />
              导入风控数据
            </button>
            <button
              type="button"
              onClick={vm.exportRectificationData}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Download size={14} />
              导出整改数据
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
          <table className="w-full min-w-[1640px] text-left text-xs">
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
                <th className="px-3 py-3 font-semibold">聚合商户号</th>
                <th className="px-3 py-3 font-semibold">三方商户号</th>
                <th className="px-3 py-3 font-semibold">商户名称</th>
                <th className="px-3 py-3 font-semibold">所属通道</th>
                <th className="px-3 py-3 font-semibold">调查编号</th>
                <th className="px-3 py-3 font-semibold">调查类型</th>
                <th className="px-3 py-3 font-semibold">调查原因</th>
                <th className="px-3 py-3 font-semibold">审核状态</th>
                <th className="px-3 py-3 font-semibold">下发日期</th>
                <th className="px-3 py-3 font-semibold">到期日期</th>
                <th className="px-3 py-3 font-semibold">审核通过日期</th>
                <th className="px-3 py-3 font-semibold">限制措施</th>
                <th className="px-3 py-3 font-semibold">处置措施</th>
                <th className="px-3 py-3 text-center font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={15} className="px-4 py-14 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <Inbox size={28} className="opacity-40" />
                      <span>暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const selected = selectedIds.has(row.id);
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
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-slate-700 dark:text-zinc-200">{row.aggregatedMerchantId}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-slate-600 dark:text-zinc-300">{row.thirdPartyMerchantId || '—'}</td>
                      <td className="max-w-[200px] px-3 py-3">
                        <div className="truncate font-semibold text-slate-800 dark:text-zinc-100" title={row.merchantName}>{row.merchantName}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            row.channel === '国通'
                              ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400'
                              : row.channel === '银盛'
                                ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400'
                                : 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400'
                          }`}
                          title={row.dataSource === 'import' ? '数据导入' : '接口对接'}
                        >
                          {row.channel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-slate-600 dark:text-zinc-300">{row.surveyId || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-zinc-300">{resolveSurveyTypeText(row)}</td>
                      <td className="max-w-[280px] px-3 py-3">
                        {(() => {
                          const items = getSurveyReasonItems(row);
                          if (items.length === 0) {
                            return <span className="text-slate-600 dark:text-zinc-300">—</span>;
                          }
                          return (
                            <div className="space-y-1">
                              {items.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="truncate text-slate-600 dark:text-zinc-300"
                                  title={item}
                                >
                                  {item}
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-zinc-300">{resolveAuditStatusText(row)}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-600 dark:text-zinc-300">{row.issueTime || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-600 dark:text-zinc-300">{row.expireTime || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-slate-600 dark:text-zinc-300">{row.approveTime || '—'}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-zinc-300">{resolveMeasuresText(row)}</td>
                      <td className="px-3 py-3 text-slate-600 dark:text-zinc-300">{resolveDisposalText(row)}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => vm.openDetail(row)}
                            className="rounded-lg px-1 py-0.5 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
                          >
                            风控详情
                          </button>
                          <button
                            type="button"
                            onClick={() => vm.openHandle(row)}
                            className="rounded-lg px-1 py-0.5 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
                          >
                            整改处理
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleMoreMenu(e, row)}
                            aria-expanded={moreMenu?.row.id === row.id}
                            className="inline-flex items-center gap-0.5 rounded-lg px-1 py-0.5 text-xs font-semibold text-primary-600 transition-colors hover:bg-primary-50 hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-primary-400 dark:hover:bg-primary-950/40 cursor-pointer"
                          >
                            更多
                            <ChevronDown
                              size={12}
                              className={`transition-transform duration-200 ${moreMenu?.row.id === row.id ? 'rotate-180' : ''}`}
                            />
                          </button>
                        </div>
                      </td>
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

      {/* 风控详情 */}
      {vm.detailRow && (
        <RiskSurveyDetailModal
          row={vm.detailRow}
          onClose={() => vm.setDetailRow(null)}
          onDownload={(label, fileUrl) => handleDownload(vm.detailRow!, label, fileUrl)}
          onViewAbnormal={() => vm.openAbnormal(vm.detailRow!)}
        />
      )}

      {/* 风控材料 */}
      {vm.materialsRow && (
        <RiskMaterialsModal
          row={vm.materialsRow}
          onClose={() => vm.setMaterialsRow(null)}
          onDownload={(label, fileUrl) => handleDownload(vm.materialsRow!, label, fileUrl)}
        />
      )}

      {/* 异常流水 */}
      {vm.abnormalRow && (
        <RiskAbnormalOrdersModal row={vm.abnormalRow} onClose={() => vm.setAbnormalRow(null)} />
      )}

      {/* 风险单整改处理 */}
      {vm.handleRow && (
        <RiskSurveyHandleModal
          row={vm.handleRow}
          canHandle={vm.canHandle}
          onSubmit={(remark, materials, source) => {
            const ok = vm.submitHandle(vm.handleRow!.id, { remark, materials, source });
            if (ok) {
              vm.setHandleRow(null);
            }
            return ok;
          }}
          onClose={() => vm.setHandleRow(null)}
        />
      )}

      {/* 批量审核 / 国通三方审核 */}
      {vm.auditModal && (
        <RiskAuditModal
          title={vm.auditModal.kind === 'batch' ? '批量审核' : '国通三方审核'}
          subtitle={
            vm.auditModal.kind === 'batch'
              ? `已选择 ${selectedIds.size} 条记录，其中 ${batchAuditTargets.length} 条满足「待平台审核」条件`
              : auditModalRow
                ? `${auditModalRow.merchantName} · 调查编号 ${auditModalRow.surveyId || '—'}`
                : '待三方审核记录'
          }
          onConfirm={(decision, remark) => vm.submitAudit(decision, remark)}
          onClose={() => vm.setAuditModal(null)}
        />
      )}

      {/* 标记审核通过（非国通通道） */}
      {vm.approveModal && (
        <RiskApproveTimeModal
          rows={approveModalRows}
          onConfirm={(approveTime) => vm.confirmMarkApproved(approveTime)}
          onClose={() => vm.setApproveModal(null)}
        />
      )}

      {/* 导入风控数据 */}
      {vm.importOpen && (
        <RiskImportModal
          onImport={(records) => vm.importRecords(records)}
          onClose={() => vm.setImportOpen(false)}
        />
      )}

      {/* 操作列「更多」浮层 */}
      {moreMenu && createPortal(
        <div
          ref={moreMenuRef}
          style={{ position: 'fixed', top: moreMenu.top, left: moreMenu.left, width: MORE_MENU_WIDTH }}
          className="z-[1000] rounded-2xl border border-slate-200/80 bg-white p-1.5 text-xs shadow-2xl animate-in fade-in zoom-in-95 duration-100 dark:border-zinc-700 dark:bg-zinc-800"
        >
          {getMoreActions(moreMenu.row).map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                const targetRow = moreMenu.row;
                setMoreMenu(null);
                if (label === '风控材料') vm.openMaterials(targetRow);
                else if (label === '异常流水') vm.openAbnormal(targetRow);
                else if (label === '标记审核通过' || label === '取消标记审核通过') vm.toggleRowApproveMark(targetRow);
                else if (label === '三方审核') vm.openThirdPartyAudit(targetRow);
              }}
              className="flex w-full items-center rounded-xl px-3 py-2.5 text-left font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:text-zinc-200 dark:hover:bg-zinc-700/80 dark:hover:text-primary-400 cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>,
        document.body,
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
