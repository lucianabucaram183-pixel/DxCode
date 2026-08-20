import React, { useState, useMemo } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import * as XLSX from 'xlsx';
import {
  History,
  Search,
  RotateCcw,
  Download,
  Building2,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Sparkles,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export default function QuotaChangeRecordsPage() {
  const PAGE_PATH = '/bank-activity/quota-changes';
  const { quotaRecords } = useBankActivityStore();
  const { hasButton, hasField, formatFieldValue } = usePermission();

  // ─── 筛选条件 ───
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [activityNameFilter, setActivityNameFilter] = useState('');
  const [timeRange, setTimeRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 筛选数据 ───
  const filteredRecords = useMemo(() => {
    return quotaRecords.filter((r) => {
      if (merchantNoFilter && !r.thirdPartyMerchantId.includes(merchantNoFilter.trim())) {
        return false;
      }
      if (activityNameFilter && !r.bankActivityName.toLowerCase().includes(activityNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (timeRange[0] && r.changeTime < timeRange[0]) {
        return false;
      }
      if (timeRange[1] && r.changeTime > `${timeRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [quotaRecords, merchantNoFilter, activityNameFilter, timeRange]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const handleResetFilters = () => {
    setMerchantNoFilter('');
    setActivityNameFilter('');
    setTimeRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 导出 Excel ───
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      showToast('暂无变更记录可导出！', 'info');
      return;
    }

    const data = filteredRecords.map((r, idx) => ({
      '序号': idx + 1,
      '三方商户号': formatFieldValue(PAGE_PATH, 'thirdPartyMerchantId', r.thirdPartyMerchantId),
      '银行活动名称': r.bankActivityName,
      '补贴周期开始': r.subsidyPeriodStart,
      '补贴周期结束': r.subsidyPeriodEnd,
      '修改前总额度(元)': r.beforeTotalAmount,
      '修改后总额度(元)': r.afterTotalAmount,
      '额度差值(元)': r.afterTotalAmount - r.beforeTotalAmount,
      '修改原因': r.changeReason,
      '修改时间': r.changeTime,
      '操作人': r.operator || '—',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '额度包变更记录');
    XLSX.writeFile(wb, `额度包变更记录_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条变更记录！`, 'success');
  };

  return (
    <div className="p-6 space-y-5">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* 头部标题 & 操作 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 text-primary-500 rounded-xl">
              <History size={22} />
            </div>
            额度包变更流水记录
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {hasButton('btn:bank-act:quota:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出变更记录
            </button>
          )}
        </div>
      </div>

      {/* 筛选面板 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              三方商户号
            </label>
            <input
              type="text"
              value={merchantNoFilter}
              onChange={(e) => setMerchantNoFilter(e.target.value)}
              placeholder="请输入商户号..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              银行活动名称
            </label>
            <input
              type="text"
              value={activityNameFilter}
              onChange={(e) => setActivityNameFilter(e.target.value)}
              placeholder="请输入活动名称关键字..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              变动发生时间
            </label>
            <DateRangePicker
              startDate={timeRange[0]}
              endDate={timeRange[1]}
              onChange={(s, e) => setTimeRange([s, e])}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* 数据表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 text-center w-14 font-mono">序号</th>
                {hasField(PAGE_PATH, 'thirdPartyMerchantId') && <th className="p-3.5 font-mono">三方商户号</th>}
                {hasField(PAGE_PATH, 'bankActivityName') && <th className="p-3.5">银行活动名称</th>}
                {hasField(PAGE_PATH, 'subsidyPeriodStart') && <th className="p-3.5 font-mono">补贴周期</th>}
                {hasField(PAGE_PATH, 'beforeTotalAmount') && <th className="p-3.5 text-right font-mono">变动前额度(元)</th>}
                {hasField(PAGE_PATH, 'afterTotalAmount') && <th className="p-3.5 text-right font-mono">变动后额度(元)</th>}
                <th className="p-3.5 text-center font-mono">额度变动</th>
                {hasField(PAGE_PATH, 'changeReason') && <th className="p-3.5">变动原因说明</th>}
                {hasField(PAGE_PATH, 'changeTime') && <th className="p-3.5 font-mono">变动时间</th>}
                {hasField(PAGE_PATH, 'operator') && <th className="p-3.5">操作人</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((rec, idx) => {
                  const diff = rec.afterTotalAmount - rec.beforeTotalAmount;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                      <td className="p-3.5 text-center text-slate-400 font-mono">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>
                      {hasField(PAGE_PATH, 'thirdPartyMerchantId') && (
                        <td className="p-3.5 font-mono font-semibold text-slate-700 dark:text-zinc-300">
                          {formatFieldValue(PAGE_PATH, 'thirdPartyMerchantId', rec.thirdPartyMerchantId)}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'bankActivityName') && (
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                          {rec.bankActivityName}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'subsidyPeriodStart') && (
                        <td className="p-3.5 font-mono text-slate-500 text-[11px]">
                          {rec.subsidyPeriodStart} ~ {rec.subsidyPeriodEnd}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'beforeTotalAmount') && (
                        <td className="p-3.5 text-right font-mono text-slate-500">
                          ¥{rec.beforeTotalAmount.toFixed(2)}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'afterTotalAmount') && (
                        <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                          ¥{rec.afterTotalAmount.toFixed(2)}
                        </td>
                      )}
                      <td className="p-3.5 text-center font-mono font-bold">
                        {diff >= 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                            <TrendingUp size={13} />
                            +{diff.toFixed(2)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                            <TrendingDown size={13} />
                            {diff.toFixed(2)}
                          </span>
                        )}
                      </td>
                      {hasField(PAGE_PATH, 'changeReason') && (
                        <td className="p-3.5 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={rec.changeReason}>
                          {rec.changeReason}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'changeTime') && (
                        <td className="p-3.5 font-mono text-slate-400 text-[11px]">
                          {rec.changeTime}
                        </td>
                      )}
                      {hasField(PAGE_PATH, 'operator') && (
                        <td className="p-3.5 font-medium">{rec.operator || '系统'}</td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                    暂无额度包变更流水记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRecords.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
