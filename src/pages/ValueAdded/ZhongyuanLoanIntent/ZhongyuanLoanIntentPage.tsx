import React, { useState } from 'react';
import {
  Search,
  RotateCcw,
  Download,
  Upload,
  FileSpreadsheet,
  Building2,
  MapPin,
  Clock,
  User,
  Phone,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  X,
} from 'lucide-react';
import DateRangePicker from '../../../components/ui/DateRangePicker';
import MultiSelect from '../../../components/ui/MultiSelect';
import Pagination from '../../../components/ui/Pagination';
import ErrorBoundary from '../../../components/common/ErrorBoundary';
import { useZhongyuanLoanIntentViewModel } from '../../../viewmodels/useZhongyuanLoanIntentViewModel';
import { ZhongyuanLoanIntentItem, LoanStatus } from '../../../types/zhongyuanLoan';
import ZhongyuanLoanDetailModal from './ZhongyuanLoanDetailModal';
import ZhongyuanLoanStatusModal from './ZhongyuanLoanStatusModal';
import ZhongyuanLoanImportModal from './ZhongyuanLoanImportModal';
import ZhongyuanRegionPickerModal from './ZhongyuanRegionPickerModal';
import ZhongyuanTeamTreeSelect from './ZhongyuanTeamTreeSelect';

function ZhongyuanLoanIntentPageContent() {
  const {
    // 列表与分页
    paginatedData,
    filteredData,
    totalItems,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,

    // 勾选状态
    selectedIds,
    handleSelectAll,
    handleSelectItem,

    // 筛选状态与操作
    filters,
    handleFilterChange,
    handleSearch,
    handleResetFilters,

    // 选项源
    teamTreeData,
    statusOptions,

    // 弹窗状态与操作
    isDetailOpen,
    detailItem,
    openDetail,
    closeDetail,

    isStatusOpen,
    statusItem,
    openStatusModal,
    closeStatusModal,
    submitStatusChange,

    isBatchStatusOpen,
    openBatchStatusModal,
    closeBatchStatusModal,
    submitBatchStatusChange,

    isImportOpen,
    openImportModal,
    closeImportModal,
    parseImportFile,
    confirmImport,

    // 导出与模板
    handleExportExcel,
    handleDownloadTemplate,

    // 消息反馈
    toastMsg,
  } = useZhongyuanLoanIntentViewModel();

  // 区域三级选择弹窗状态
  const [isRegionPickerOpen, setIsRegionPickerOpen] = useState(false);

  // 状态颜色徽章映射（5 态：未申请、已申请、拒绝、已通过、已提款）
  const getStatusBadge = (status: LoanStatus) => {
    switch (status) {
      case '未申请':
        return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700';
      case '已申请':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case '拒绝':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
      case '已通过':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800';
      case '已提款':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700';
    }
  };

  const isAllSelected =
    paginatedData.length > 0 && paginatedData.every((item) => selectedIds.includes(item.id));

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ─── 顶部提示/Toast ─── */}
      {toastMsg && (
        <div
          className={`fixed top-16 right-8 z-50 px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-3 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500" />
          ) : (
            <AlertCircle size={16} className="text-rose-500" />
          )}
          <span>{toastMsg.message}</span>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1. 多维复合筛选卡片（严格 MD3 风格规范） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-3.5">
        {/* 筛选输入栅格 */}
        <div className="space-y-3.5 text-xs">
          {/* 第 1 排：商户名称、聚合商户号、法人信息、结算人信息 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                商户名称
              </label>
              <input
                type="text"
                value={filters.merchantName}
                onChange={(e) => handleFilterChange('merchantName', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="请输入商户名称"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                聚合商户号
              </label>
              <input
                type="text"
                value={filters.aggregatedMerchantId}
                onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="请输入聚合商户号"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-mono placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                法人信息
              </label>
              <input
                type="text"
                value={filters.legalPersonQuery}
                onChange={(e) => handleFilterChange('legalPersonQuery', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="输入法人姓名或手机号"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                结算人信息
              </label>
              <input
                type="text"
                value={filters.settlementPersonQuery}
                onChange={(e) => handleFilterChange('settlementPersonQuery', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="输入结算人姓名或手机号"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
              />
            </div>
          </div>

          {/* 第 2 排：所属业务员、所属区域、所属团队、办理状态 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                所属业务员
              </label>
              <input
                type="text"
                value={filters.salespersonQuery}
                onChange={(e) => handleFilterChange('salespersonQuery', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="输入业务员姓名或手机号"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
              />
            </div>

            {/* 所属区域（三级省市区选择弹窗，参考银行政策城市交互） */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                所属区域
              </label>
              <button
                type="button"
                onClick={() => setIsRegionPickerOpen(true)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-left flex items-center justify-between hover:border-primary-500 transition-colors cursor-pointer outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <span className="truncate text-slate-700 dark:text-zinc-300">
                  {filters.regions.length === 0
                    ? '全部区域 (默认查询所有)'
                    : `已选择 ${filters.regions.length} 个区域 (${filters.regions.slice(0, 2).join('、')}${
                        filters.regions.length > 2 ? '等' : ''
                      })`}
                </span>
                <MapPin size={14} className="text-primary-500 shrink-0 ml-1" />
              </button>
            </div>

            {/* 所属团队（树形结构选择器，支持搜索与多选） */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                所属团队
              </label>
              <ZhongyuanTeamTreeSelect
                treeData={teamTreeData}
                value={filters.teams}
                onChange={(vals) => handleFilterChange('teams', vals)}
                placeholder="全部团队 (默认查询所有)"
              />
            </div>

            {/* 办理状态（5 态多选） */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                办理状态
              </label>
              <MultiSelect
                options={statusOptions.map((s) => ({ value: s.value, label: s.label }))}
                value={filters.statuses}
                onChange={(vals) => handleFilterChange('statuses', vals as LoanStatus[])}
                placeholder="请选择办理状态（可多选）"
                searchable={true}
              />
            </div>
          </div>

          {/* 第 3 排：提交日期、更新日期、操作按钮 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                提交日期
              </label>
              <DateRangePicker
                startDate={filters.applyStartDate}
                endDate={filters.applyEndDate}
                onChange={(start, end) => {
                  handleFilterChange('applyStartDate', start);
                  handleFilterChange('applyEndDate', end);
                }}
                placeholder="选择提交起止日期"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
                更新日期
              </label>
              <DateRangePicker
                startDate={filters.updateStartDate}
                endDate={filters.updateEndDate}
                onChange={(start, end) => {
                  handleFilterChange('updateStartDate', start);
                  handleFilterChange('updateEndDate', end);
                }}
                placeholder="选择更新起止日期"
              />
            </div>

            {/* 占位列（在大屏下保持网格均衡） */}
            <div className="hidden lg:block" />

            {/* 筛选与重置按钮 */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                重置
              </button>
              <button
                type="button"
                onClick={handleSearch}
                className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Search size={13} />
                筛选
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 列表工具栏与批量操作 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">中原收单贷客户意向数据列表</h2>
          <span className="text-xs text-slate-400 dark:text-zinc-500">
            共 {totalItems} 条意向客户
            {selectedIds.length > 0 && (
              <span className="text-primary-600 dark:text-primary-400 ml-1.5 font-bold">
                （已勾选 {selectedIds.length} 项）
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 下载模板 */}
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3.5 py-1.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            模板下载
          </button>

          {/* 批量导入 */}
          <button
            type="button"
            onClick={openImportModal}
            className="px-3.5 py-1.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Upload size={14} className="text-blue-600" />
            批量导入
          </button>

          {/* 批量更新状态 (未多选情况下禁用) */}
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={openBatchStatusModal}
            className={`px-3.5 py-1.5 rounded-xl font-semibold text-xs transition-all flex items-center gap-1.5 shadow-2xs ${
              selectedIds.length === 0
                ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 border border-slate-200 dark:border-zinc-700'
                : 'bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-blue-600 dark:text-blue-400 hover:border-blue-300 cursor-pointer'
            }`}
            title={selectedIds.length === 0 ? '请先勾选列表中的商户' : `批量更新选中的 ${selectedIds.length} 项商户办理状态`}
          >
            <RefreshCw size={14} className={selectedIds.length > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'} />
            批量更新状态
          </button>

          {/* 导出数据 (支持全量与勾选导出) */}
          <button
            type="button"
            onClick={() => handleExportExcel(selectedIds.length > 0)}
            className="px-4 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            {selectedIds.length > 0 ? `导出选中项 (${selectedIds.length})` : '导出全部数据'}
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 3. 16 列客户意向数据表格（严格对齐字段规范） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                {/* 勾选框 */}
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded text-primary-600 focus:ring-primary-500 cursor-pointer"
                    aria-label="全选"
                  />
                </th>
                <th className="p-3 w-48">商户名称</th>
                <th className="p-3 w-36 font-mono">聚合商户号</th>
                <th className="p-3 w-44">所属区域</th>
                <th className="p-3 w-56">经营地址</th>
                <th className="p-3 w-24">法人姓名</th>
                <th className="p-3 w-32 font-mono">法人联系方式</th>
                <th className="p-3 w-24">结算人姓名</th>
                <th className="p-3 w-32 font-mono">结算人联系方式</th>
                <th className="p-3 w-28 font-mono">提交日期</th>
                <th className="p-3 w-28">所属业务员</th>
                <th className="p-3 w-28">所属分公司</th>
                <th className="p-3 w-32">所属运营中心</th>
                <th className="p-3 w-28">所属集团</th>
                <th className="p-3 w-24 text-center">办理状态</th>
                <th className="p-3 w-24">更新人</th>
                <th className="p-3 w-28 font-mono">更新日期</th>
                <th className="p-3 w-48">备注</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-36">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => {
                  const isChecked = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors ${
                        isChecked ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                      }`}
                    >
                      {/* 勾选框 */}
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => handleSelectItem(item.id, e.target.checked)}
                          className="rounded text-primary-600 focus:ring-primary-500 cursor-pointer"
                          aria-label={`选择${item.merchantName}`}
                        />
                      </td>

                      {/* 1. 商户名称 */}
                      <td className="p-3 font-bold text-slate-900 dark:text-white max-w-xs truncate" title={item.merchantName}>
                        <span className="truncate">{item.merchantName}</span>
                      </td>

                      {/* 2. 聚合商户号 */}
                      <td className="p-3 font-mono text-purple-600 dark:text-purple-400 font-semibold">
                        {item.aggregatedMerchantId}
                      </td>

                      {/* 3. 所属区域 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={item.regionText}>
                        <span className="truncate">{item.regionText}</span>
                      </td>

                      {/* 4. 经营地址 */}
                      <td className="p-3 text-slate-500 max-w-xs truncate" title={item.businessAddress}>
                        {item.businessAddress}
                      </td>

                      {/* 5. 法人姓名 */}
                      <td className="p-3 font-medium text-slate-700 dark:text-zinc-200">
                        {item.legalPersonName}
                      </td>

                      {/* 6. 法人联系方式 */}
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                        {item.legalPersonPhone}
                      </td>

                      {/* 7. 结算人姓名 */}
                      <td className="p-3 font-medium text-slate-700 dark:text-zinc-200">
                        {item.settlementPersonName}
                      </td>

                      {/* 8. 结算人联系方式 */}
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                        {item.settlementPersonPhone}
                      </td>

                      {/* 9. 提交日期 */}
                      <td className="p-3 font-mono text-slate-500">
                        {item.applyDate}
                      </td>

                      {/* 10. 所属业务员 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-200">
                        {item.salespersonName}
                      </td>

                      {/* 11. 所属分公司 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {item.branchCompany}
                      </td>

                      {/* 12. 所属运营中心 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {item.operationCenter}
                      </td>

                      {/* 13. 所属集团 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {item.groupName}
                      </td>

                      {/* 14. 办理状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadge(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      {/* 15. 更新人 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-200">
                        {item.operator || '—'}
                      </td>

                      {/* 16. 更新日期 */}
                      <td className="p-3 font-mono text-slate-500">
                        {item.updateDate || (item.updateTime ? item.updateTime.slice(0, 10) : '—')}
                      </td>

                      {/* 17. 备注 */}
                      <td className="p-3 text-slate-400 max-w-xs truncate" title={item.remark}>
                        {item.remark || '—'}
                      </td>

                      {/* 18. 操作 (固定右侧) */}
                      <td className="p-3 text-center sticky right-0 bg-white dark:bg-zinc-900 shadow-l">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDetail(item)}
                            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-bold hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <Eye size={12} />
                            详情
                          </button>
                          <span className="text-slate-200 dark:text-zinc-700">|</span>
                          <button
                            type="button"
                            onClick={() => openStatusModal(item)}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-bold hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <RefreshCw size={12} />
                            更新状态
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={19} className="p-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Building2 size={32} className="text-slate-300 dark:text-zinc-600 stroke-[1.5]" />
                      <p className="font-medium text-xs">暂无符合条件的意向客户数据</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页控制栏 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30">
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 4. 模态框组装 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 意向详情弹窗 */}
      <ZhongyuanLoanDetailModal
        isOpen={isDetailOpen}
        onClose={closeDetail}
        item={detailItem}
      />

      {/* 办理状态更新弹窗 (单条) */}
      <ZhongyuanLoanStatusModal
        isOpen={isStatusOpen}
        onClose={closeStatusModal}
        item={statusItem}
        onSubmit={submitStatusChange}
      />

      {/* 批量更新办理状态弹窗 */}
      <ZhongyuanLoanStatusModal
        isOpen={isBatchStatusOpen}
        onClose={closeBatchStatusModal}
        item={null}
        batchCount={selectedIds.length}
        onSubmit={submitBatchStatusChange}
      />

      {/* 批量导入弹窗 */}
      <ZhongyuanLoanImportModal
        isOpen={isImportOpen}
        onClose={closeImportModal}
        onDownloadTemplate={handleDownloadTemplate}
        onParseFile={parseImportFile}
        onConfirmImport={confirmImport}
      />

      {/* 区域三级选择弹窗 */}
      <ZhongyuanRegionPickerModal
        isOpen={isRegionPickerOpen}
        onClose={() => setIsRegionPickerOpen(false)}
        selectedRegions={filters.regions}
        onChange={(regs) => handleFilterChange('regions', regs)}
      />
    </div>
  );
}

export default function ZhongyuanLoanIntentPage() {
  return (
    <ErrorBoundary
      fallbackTitle="中原收单贷客户意向表加载异常"
      fallbackMessage="页面在渲染时遇到意外错误，已由系统安全拦截以避免整站崩溃。"
    >
      <ZhongyuanLoanIntentPageContent />
    </ErrorBoundary>
  );
}
