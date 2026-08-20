import React, { useState, useMemo, useRef } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import { MerchantSubsidyItem, SubsidyPreviewItem } from '../../types/bankActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import * as XLSX from 'xlsx';
import {
  CircleDollarSign,
  Search,
  RotateCcw,
  Download,
  Upload,
  Eye,
  Edit,
  History,
  CheckCircle,
  AlertCircle,
  X,
  FileSpreadsheet,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export default function MerchantSubsidiesPage() {
  const PAGE_PATH = '/bank-activity/subsidies';
  const { subsidies, updateSubsidyQuota, importSubsidyQuotas } = useBankActivityStore();
  const { hasButton, hasField, formatFieldValue, currentUser } = usePermission();

  // ─── 筛选条件 ───
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [commanderFilter, setCommanderFilter] = useState('');
  const [cycleRange, setCycleRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 弹窗 ───
  const [historyModalItem, setHistoryModalItem] = useState<MerchantSubsidyItem | null>(null);
  const [adjustQuotaItem, setAdjustQuotaItem] = useState<MerchantSubsidyItem | null>(null);
  const [adjustQuotaVal, setAdjustQuotaVal] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  // ─── Excel 导入预览 ───
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [previewList, setPreviewList] = useState<SubsidyPreviewItem[]>([]);
  const [importStats, setImportStats] = useState<{ updated: number; mismatched: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ─── 筛选数据 ───
  const filteredSubsidies = useMemo(() => {
    return subsidies.filter((s) => {
      if (merchantNoFilter && !s.thirdPartyMerchantNo.includes(merchantNoFilter.trim())) {
        return false;
      }
      if (merchantNameFilter && !s.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (channelFilter && s.channel !== channelFilter) {
        return false;
      }
      if (tagFilter && !s.activityTag?.toLowerCase().includes(tagFilter.toLowerCase().trim())) {
        return false;
      }
      if (teamFilter && !s.team?.toLowerCase().includes(teamFilter.toLowerCase().trim())) {
        return false;
      }
      if (
        commanderFilter &&
        !(s.battalionCommander?.includes(commanderFilter.trim()) || s.companyCommander?.includes(commanderFilter.trim()))
      ) {
        return false;
      }
      if (cycleRange[0] && s.subsidyCycleStartTime < cycleRange[0]) {
        return false;
      }
      if (cycleRange[1] && s.subsidyCycleEndTime > cycleRange[1]) {
        return false;
      }
      return true;
    });
  }, [
    subsidies,
    merchantNoFilter,
    merchantNameFilter,
    channelFilter,
    tagFilter,
    teamFilter,
    commanderFilter,
    cycleRange,
  ]);

  const paginatedSubsidies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubsidies.slice(start, start + pageSize);
  }, [filteredSubsidies, currentPage, pageSize]);

  const handleResetFilters = () => {
    setMerchantNoFilter('');
    setMerchantNameFilter('');
    setChannelFilter('');
    setTagFilter('');
    setTeamFilter('');
    setCommanderFilter('');
    setCycleRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 调整额度保存 ───
  const handleSaveAdjustQuota = () => {
    if (!adjustQuotaItem) return;
    if (!adjustQuotaVal || isNaN(Number(adjustQuotaVal))) {
      showToast('请输入有效的额度数值！', 'error');
      return;
    }

    updateSubsidyQuota(adjustQuotaItem.key, adjustQuotaVal, adjustReason || '人工调整额度包', currentUser.name);
    showToast(`商户【${adjustQuotaItem.merchantName}】的当前周期总额度已更新为 ¥${Number(adjustQuotaVal).toFixed(2)}！`, 'success');
    setAdjustQuotaItem(null);
  };

  // ─── 导出 Excel（支持脱敏） ───
  const handleExportExcel = () => {
    if (filteredSubsidies.length === 0) {
      showToast('暂无商户补贴数据可导出！', 'info');
      return;
    }

    const data = filteredSubsidies.map((s, idx) => ({
      '序号': idx + 1,
      '第三方商户号': formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', s.thirdPartyMerchantNo),
      '商户名称': formatFieldValue(PAGE_PATH, 'merchantName', s.merchantName),
      '所属通道': s.channel || '—',
      '活动标签': s.activityTag || '—',
      '所属团队': s.team || '—',
      '所属营长': s.battalionCommander || '—',
      '所属连长': s.companyCommander || '—',
      '补贴周期开始': s.subsidyCycleStartTime,
      '补贴周期结束': s.subsidyCycleEndTime,
      '参与时间': s.merchantParticipationTime,
      '当前周期总额度(元)': s.currentCycleTotalQuota,
      '当前周期剩余额度(元)': s.currentCycleRemainingQuota,
      '业务员姓名': s.salespersonName,
      '业务员账号': s.salespersonAccount,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商户补贴明细');
    XLSX.writeFile(wb, `商户补贴明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条商户补贴记录！`, 'success');
  };

  // ─── Excel 批量导入更新额度 ───
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        if (rows.length === 0) {
          showToast('Excel 文件中未读取到数据！', 'error');
          return;
        }

        const items = rows.map((r) => ({
          thirdPartyMerchantNo: String(r['第三方商户号'] || r['商户号'] || '').trim(),
          channel: String(r['所属通道'] || r['通道'] || '').trim(),
          newTotalQuota: String(r['当前周期总额度'] || r['总额度'] || r['额度'] || '0').trim(),
          reason: String(r['修改原因'] || r['原因'] || 'Excel 批量导入更新总额度'),
        }));

        const result = importSubsidyQuotas(items, currentUser.name);
        setPreviewList(result.previewList);
        setImportStats({ updated: result.updatedCount, mismatched: result.mismatchedCount });
        setIsImportModalOpen(true);
        showToast(`导入完成：成功匹配并更新 ${result.updatedCount} 条，未匹配 ${result.mismatchedCount} 条`, 'info');
      } catch (err) {
        showToast('解析 Excel 文件失败！', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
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
              <CircleDollarSign size={22} />
            </div>
            商户补贴额度监控
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />

          {hasButton('btn:bank-act:subsidy:import') && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Upload size={14} />
              导入更新补贴额度
            </button>
          )}

          {hasButton('btn:bank-act:subsidy:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出补贴明细
            </button>
          )}
        </div>
      </div>

      {/* 筛选面板 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              第三方商户号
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
              商户名称
            </label>
            <input
              type="text"
              value={merchantNameFilter}
              onChange={(e) => setMerchantNameFilter(e.target.value)}
              placeholder="请输入商户名称..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道
            </label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs cursor-pointer"
            >
              <option value="">全部通道</option>
              <option value="国通">国通</option>
              <option value="易生">易生</option>
              <option value="银盛">银盛</option>
              <option value="乐刷">乐刷</option>
              <option value="富友">富友</option>
              <option value="拉卡拉">拉卡拉</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动标签
            </label>
            <input
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="活动标签名称..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属团队
            </label>
            <input
              type="text"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              placeholder="团队名称..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属营长 / 连长
            </label>
            <input
              type="text"
              value={commanderFilter}
              onChange={(e) => setCommanderFilter(e.target.value)}
              placeholder="营长/连长姓名..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              补贴周期范围
            </label>
            <DateRangePicker
              startDate={cycleRange[0]}
              endDate={cycleRange[1]}
              onChange={(s, e) => setCycleRange([s, e])}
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
                {hasField(PAGE_PATH, 'thirdPartyMerchantNo') && <th className="p-3.5 font-mono">第三方商户号</th>}
                {hasField(PAGE_PATH, 'merchantName') && <th className="p-3.5">商户名称</th>}
                {hasField(PAGE_PATH, 'channel') && <th className="p-3.5">所属通道</th>}
                {hasField(PAGE_PATH, 'activityTag') && <th className="p-3.5">活动标签</th>}
                {hasField(PAGE_PATH, 'team') && <th className="p-3.5">所属团队 / 业务员</th>}
                {hasField(PAGE_PATH, 'subsidyCycleStartTime') && <th className="p-3.5 font-mono">补贴周期</th>}
                {hasField(PAGE_PATH, 'currentCycleTotalQuota') && <th className="p-3.5 text-right font-mono">总额度(元)</th>}
                {hasField(PAGE_PATH, 'currentCycleRemainingQuota') && <th className="p-3.5 text-right font-mono">剩余额度(元)</th>}
                <th className="p-3.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedSubsidies.length > 0 ? (
                paginatedSubsidies.map((sub, idx) => (
                  <tr key={sub.key} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                    <td className="p-3.5 text-center text-slate-400 font-mono">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </td>
                    {hasField(PAGE_PATH, 'thirdPartyMerchantNo') && (
                      <td className="p-3.5 font-mono text-slate-700 dark:text-zinc-300 font-semibold">
                        {formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', sub.thirdPartyMerchantNo)}
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'merchantName') && (
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                        {formatFieldValue(PAGE_PATH, 'merchantName', sub.merchantName)}
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'channel') && (
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[11px]">
                          {sub.channel || '—'}
                        </span>
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'activityTag') && (
                      <td className="p-3.5 font-medium text-purple-600 dark:text-purple-400">
                        {sub.activityTag || '—'}
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'team') && (
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800 dark:text-zinc-200">
                          {sub.team || '—'}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {sub.salespersonName} ({sub.salespersonAccount})
                        </div>
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'subsidyCycleStartTime') && (
                      <td className="p-3.5 font-mono text-slate-500 text-[11px]">
                        {sub.subsidyCycleStartTime} ~ {sub.subsidyCycleEndTime}
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'currentCycleTotalQuota') && (
                      <td className="p-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ¥{sub.currentCycleTotalQuota}
                      </td>
                    )}
                    {hasField(PAGE_PATH, 'currentCycleRemainingQuota') && (
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        ¥{sub.currentCycleRemainingQuota}
                      </td>
                    )}
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {hasButton('btn:bank-act:subsidy:history') && (
                          <button
                            type="button"
                            onClick={() => setHistoryModalItem(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-[11px] cursor-pointer"
                          >
                            <History size={12} />
                            历史记录
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustQuotaItem(sub);
                            setAdjustQuotaVal(sub.currentCycleTotalQuota);
                            setAdjustReason('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 hover:bg-primary-100 text-primary-600 rounded-lg font-semibold text-[11px] cursor-pointer"
                        >
                          <Edit size={12} />
                          调额
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                    暂无商户补贴数据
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
            totalItems={filteredSubsidies.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 调整额度包 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {adjustQuotaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit size={18} className="text-primary-500" />
                调整商户补贴总额度
              </h3>
              <button
                type="button"
                onClick={() => setAdjustQuotaItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-1">
                <div className="font-bold text-slate-800 dark:text-zinc-200">
                  {adjustQuotaItem.merchantName}
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  商户号: {adjustQuotaItem.thirdPartyMerchantNo}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  当前周期总额度 (元)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={adjustQuotaVal}
                  onChange={(e) => setAdjustQuotaVal(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold text-base text-primary-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  调整原因说明
                </label>
                <textarea
                  rows={2}
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="请输入额度调整原因（将记录至额度包变更流水）..."
                  className="w-full p-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setAdjustQuotaItem(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveAdjustQuota}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认调额
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 历史补贴周期明细 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <History size={18} className="text-primary-500" />
                【{historyModalItem.merchantName}】历史补贴周期记录
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-2.5">
              {historyModalItem.historySubsidy && historyModalItem.historySubsidy.length > 0 ? (
                historyModalItem.historySubsidy.map((h, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-100 dark:border-zinc-700/50 space-y-1.5"
                  >
                    <div className="flex justify-between font-mono font-bold text-slate-800 dark:text-zinc-200">
                      <span>
                        周期: {h.subsidyCycleStartTime} ~ {h.subsidyCycleEndTime}
                      </span>
                      <span className="text-primary-600">总额度: ¥{h.currentCycleTotalQuota}</span>
                    </div>
                    <div className="flex justify-between text-slate-500 font-mono text-[11px]">
                      <span>生效时间: {h.subsidyEffectiveTime}</span>
                      <span>已使用额度: ¥{h.currentCycleUsedQuota}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400 italic">暂无历史补贴周期记录</div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 导入额度预检 Preview 弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={20} className="text-primary-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Excel 导入补贴额度预检对比
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {importStats && (
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
                <div className="text-emerald-600 font-bold">
                  ✓ 成功匹配并更新: {importStats.updated} 条
                </div>
                <div className="text-rose-600 font-bold">
                  ✕ 未查找到匹配商户: {importStats.mismatched} 条
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3">商户号</th>
                    <th className="p-3">商户名称</th>
                    <th className="p-3">通道</th>
                    <th className="p-3">导入新总额度</th>
                    <th className="p-3">校验结果</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {previewList.map((row) => (
                    <tr
                      key={row.key}
                      className={row.isMismatch ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}
                    >
                      <td className="p-3 font-mono">{row.thirdPartyMerchantNo}</td>
                      <td className="p-3 font-semibold">{row.merchantName}</td>
                      <td className="p-3">{row.channel}</td>
                      <td className="p-3 font-mono font-bold text-primary-600">
                        ¥{row.currentCycleTotalQuota}
                      </td>
                      <td className="p-3">
                        {row.isMismatch ? (
                          <span className="text-rose-500 font-bold flex items-center gap-1">
                            <AlertCircle size={12} />
                            {row.mismatchReason}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-bold flex items-center gap-1">
                            <CheckCircle size={12} />
                            已成功更新
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
