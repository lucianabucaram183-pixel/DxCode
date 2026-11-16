import React, { useRef } from 'react';
import {
  Search,
  RotateCcw,
  Plus,
  Upload,
  Download,
  Trash2,
  Store,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Smartphone,
  Eye,
  FileSpreadsheet,
  X,
  Building2,
  Layers,
  ArrowRight,
  ShieldCheck,
  Check,
  UserCheck,
} from 'lucide-react';
import {
  useTouchMerchantViewModel,
  REGISTRATION_STATUS_OPTIONS,
  TASK_STATUS_OPTIONS,
  BRANCH_OPTIONS,
  OPS_CENTER_OPTIONS,
} from '../../viewmodels/useTouchMerchantViewModel';
import { TouchActivityMerchantItem } from '../../types/touchMerchant';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { usePermission } from '../../hooks/usePermission';

export default function TouchActivityMerchantsPage() {
  const {
    filters,
    currentPage,
    pageSize,
    selectedIds,
    paginatedMerchants,
    total,
    summary,
    singleAddModal,
    batchImportModal,
    detailModal,
    deleteModal,
    setCurrentPage,
    setPageSize,
    handleSearch,
    handleReset,
    handleFilterChange,
    handleRegistrationDateRangeChange,
    handleTaskCompletedDateRangeChange,
    toggleSelectAll,
    toggleSelectOne,
    openSingleAddModal,
    closeSingleAddModal,
    handleCheckDeviceSnInput,
    handleConfirmSingleAdd,
    openBatchImportModal,
    closeBatchImportModal,
    handleDownloadTemplate,
    handleFileSelect,
    handleConfirmBatchImport,
    handleRegisterMerchant,
    openDetail,
    closeDetail,
    openSingleDelete,
    openBatchDelete,
    closeDeleteModal,
    handleConfirmDelete,
    handleExportExcel,
  } = useTouchMerchantViewModel();

  const { hasButton } = usePermission();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 任务完成度徽章与进度
  const renderTaskCompletionBadge = (item: TouchActivityMerchantItem) => {
    const isCompleted = item.taskCompletionCurrent >= item.taskCompletionTarget;
    const isZero = item.taskCompletionCurrent === 0;

    let badgeClass =
      'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800';
    if (isCompleted) {
      badgeClass =
        'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800';
    } else if (isZero) {
      badgeClass =
        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }

    const percentage = Math.min(
      100,
      Math.round((item.taskCompletionCurrent / (item.taskCompletionTarget || 1)) * 100)
    );

    return (
      <div className="flex flex-col gap-1 min-w-[95px]">
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${badgeClass}`}
          >
            {item.taskCompletionText}
          </span>
          <span className="text-[11px] text-slate-400 font-mono">{percentage}%</span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isCompleted ? 'bg-emerald-500' : isZero ? 'bg-slate-300' : 'bg-primary-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* ─── MD3 统计指标卡片 ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              活动商户总数
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {summary.totalMerchants}
              <span className="text-xs font-normal text-slate-400 ml-1">户</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Store size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              已报名商户
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {summary.registeredMerchants}
              <span className="text-xs font-normal text-slate-400 ml-1">户</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              未报名商户
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {summary.unregisteredMerchants}
              <span className="text-xs font-normal text-slate-400 ml-1">户</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              总体达标率
            </div>
            <div className="text-2xl font-bold text-primary-600 dark:text-primary-400 mt-1">
              {summary.completionRate}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              碰一下设备数
            </div>
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {summary.totalDeviceCount}
              <span className="text-xs font-normal text-slate-400 ml-1">台</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Smartphone size={20} />
          </div>
        </div>
      </div>

      {/* ─── MD3 筛选表单 ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 设备SN */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              设备SN
            </label>
            <input
              type="text"
              placeholder="如 SN-POS-880001"
              value={filters.deviceSn}
              onChange={(e) => handleFilterChange('deviceSn', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* 商户名称 / 聚合商户号 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              商户名称 / 聚合商户号
            </label>
            <input
              type="text"
              placeholder="请输入商户名称或聚合商户号"
              value={filters.merchantQuery}
              onChange={(e) => handleFilterChange('merchantQuery', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* 支付宝子商户号 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              支付宝子商户号
            </label>
            <input
              type="text"
              placeholder="如 20888800000001"
              value={filters.alipaySubMerchantId}
              onChange={(e) => handleFilterChange('alipaySubMerchantId', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* 所属业务员 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              所属业务员
            </label>
            <input
              type="text"
              placeholder="如 张明峰"
              value={filters.salesmanName}
              onChange={(e) => handleFilterChange('salesmanName', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* 所属分公司 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              所属分公司
            </label>
            <M3Select
              value={filters.branchCompany || '全部'}
              onChange={(val) => handleFilterChange('branchCompany', String(val))}
              options={BRANCH_OPTIONS}
              placeholder="全部分公司"
            />
          </div>

          {/* 所属运营中心 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              所属运营中心
            </label>
            <M3Select
              value={filters.operationCenter || '全部'}
              onChange={(val) => handleFilterChange('operationCenter', String(val))}
              options={OPS_CENTER_OPTIONS}
              placeholder="全部运营中心"
            />
          </div>

          {/* 报名状态（单选） */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              报名状态
            </label>
            <M3Select
              value={filters.registrationStatus || '全部'}
              onChange={(val) => handleFilterChange('registrationStatus', String(val))}
              options={REGISTRATION_STATUS_OPTIONS}
              placeholder="全部报名状态"
            />
          </div>

          {/* 任务达标状态 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              任务完成状态
            </label>
            <M3Select
              value={filters.taskStatus || '全部'}
              onChange={(val) => handleFilterChange('taskStatus', String(val))}
              options={TASK_STATUS_OPTIONS}
              placeholder="全部达标状态"
            />
          </div>

          {/* 报名起止时间 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              报名起止时间范围
            </label>
            <DateRangePicker
              startDate={filters.registrationStart}
              endDate={filters.registrationEnd}
              onChange={handleRegistrationDateRangeChange}
              placeholder="请选择报名日期"
            />
          </div>

          {/* 任务完成时间（时间控件） */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              任务完成时间
            </label>
            <DateRangePicker
              startDate={filters.taskCompletedStart}
              endDate={filters.taskCompletedEnd}
              onChange={handleTaskCompletedDateRangeChange}
              placeholder="请选择任务完成日期"
            />
          </div>
        </div>

        {/* 查询与重置按钮 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={handleReset}
            className="h-10 inline-flex items-center justify-center gap-1.5 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl text-sm font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          >
            <RotateCcw size={16} />
            重置
          </button>
          <button
            onClick={handleSearch}
            className="h-10 inline-flex items-center justify-center gap-1.5 px-5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 active:scale-[0.98]"
          >
            <Search size={16} />
            查询
          </button>
        </div>
      </div>

      {/* ─── 操作工具条与批量操作 ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 flex-wrap">
          <div className="w-2 h-2 rounded-full bg-primary-500"></div>
          <span>
            共检索到{' '}
            <strong className="text-primary-600 dark:text-primary-400 font-mono">
              {total}
            </strong>{' '}
            位碰一下活动商户
          </span>
          {selectedIds.length > 0 && (
            <>
              <span className="ml-1 px-2.5 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-medium border border-primary-200 dark:border-primary-800">
                已勾选 {selectedIds.length} 项
              </span>
              <button
                onClick={openBatchDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 text-xs font-medium transition-all cursor-pointer"
              >
                <Trash2 size={14} />
                批量移除商户 ({selectedIds.length})
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {hasButton('btn:operation:touch-mch:export') && (
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-xs text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <Download size={14} />
              导出列表
            </button>
          )}

          <button
            onClick={openBatchImportModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-xs text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          >
            <Upload size={14} />
            批量新增 (导入)
          </button>

          <button
            onClick={openSingleAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white shadow-xs hover:shadow-sm text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 active:scale-[0.98]"
          >
            <Plus size={14} />
            单个新增
          </button>
        </div>
      </div>

      {/* ─── MD3 数据表格 ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50/75 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={
                      selectedIds.length === paginatedMerchants.length &&
                      paginatedMerchants.length > 0
                    }
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded-md text-primary-600 focus:ring-primary-500/20 border-slate-300 dark:border-slate-600 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">设备SN</th>
                <th className="py-3.5 px-4 whitespace-nowrap">商户名称</th>
                <th className="py-3.5 px-4 whitespace-nowrap">聚合商户号</th>
                <th className="py-3.5 px-4 whitespace-nowrap">支付宝子商户号</th>
                <th className="py-3.5 px-4 whitespace-nowrap">所属业务员</th>
                <th className="py-3.5 px-4 whitespace-nowrap">所属分公司</th>
                <th className="py-3.5 px-4 whitespace-nowrap">所属运营中心</th>
                <th className="py-3.5 px-4 whitespace-nowrap">所属集团</th>
                <th className="py-3.5 px-4 whitespace-nowrap">报名状态</th>
                <th className="py-3.5 px-4 whitespace-nowrap">报名时间</th>
                <th className="py-3.5 px-4 whitespace-nowrap">任务完成度 (x/Y)</th>
                <th className="py-3.5 px-4 whitespace-nowrap">任务完成时间</th>
                <th className="py-3.5 px-4 whitespace-nowrap">数据更新时间</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedMerchants.length === 0 ? (
                <tr>
                  <td colSpan={15} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Store size={24} />
                      </div>
                      <p className="text-sm">暂无匹配的碰一下支付活动商户数据</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedMerchants.map((item) => {
                  const isSelected = selectedIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                        isSelected ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(item.id)}
                          className="w-4 h-4 rounded-md text-primary-600 focus:ring-primary-500/20 border-slate-300 dark:border-slate-600 cursor-pointer"
                        />
                      </td>

                      {/* 设备SN */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <Smartphone size={14} className="text-primary-500 flex-shrink-0" />
                          <span>{item.deviceSn}</span>
                        </div>
                      </td>

                      {/* 商户名称 */}
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <button
                          onClick={() => openDetail(item)}
                          className="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-1 cursor-pointer"
                          title={item.merchantName}
                        >
                          {item.merchantName}
                        </button>
                      </td>

                      {/* 聚合商户号 */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-400">
                        {item.aggregatedMerchantId}
                      </td>

                      {/* 支付宝子商户号 */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-slate-400">
                        {item.alipaySubMerchantId || '—'}
                      </td>

                      {/* 所属业务员 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                        {item.salesmanName}
                      </td>

                      {/* 所属分公司 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                        {item.branchCompany}
                      </td>

                      {/* 所属运营中心 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                        {item.operationCenter}
                      </td>

                      {/* 所属集团 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400">
                        {item.groupName}
                      </td>

                      {/* 报名状态 */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.registrationStatus === '已报名' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            已报名
                            {item.registrationSource && (
                              <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-normal">
                                ({item.registrationSource})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            未报名
                          </span>
                        )}
                      </td>

                      {/* 报名时间 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-slate-600 dark:text-slate-400">
                        {item.registrationTime}
                      </td>

                      {/* 任务完成度 (x/Y) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderTaskCompletionBadge(item)}
                      </td>

                      {/* 任务完成时间 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-slate-600 dark:text-slate-400">
                        {item.taskCompletedTime !== '—' ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            {item.taskCompletedTime}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* 数据更新时间 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono text-slate-500 dark:text-slate-400">
                        {item.dataUpdateTime}
                      </td>

                      {/* 操作 */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {item.registrationStatus === '未报名' && (
                            <button
                              onClick={() => handleRegisterMerchant(item.id, 'APP')}
                              title="点击完成APP报名"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                            >
                              <UserCheck size={16} />
                            </button>
                          )}

                          <button
                            onClick={() => openDetail(item)}
                            title="查看详情"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            onClick={() => openSingleDelete(item)}
                            title="移除商户"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 size={16} />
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

        {/* ─── 分页器 ─── */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-4">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ─── MD3 单个新增弹窗 (含碰一下云音箱校验逻辑) ─── */}
      {singleAddModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400">
                  <Plus size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    单个新增碰一下活动商户
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    仅需录入设备SN，系统将自动校验设备类型是否为「碰一下云音箱」
                  </p>
                </div>
              </div>
              <button
                onClick={closeSingleAddModal}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {/* 设备SN输入 */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  设备SN <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="请输入碰一下云音箱设备SN，如 SN-TOUCH-668802"
                  value={singleAddModal.deviceSn}
                  onChange={(e) => handleCheckDeviceSnInput(e.target.value)}
                  className="w-full h-11 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                  autoFocus
                />
              </div>

              {/* 快捷测试SN选择提示 */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>快速点选测试设备SN：</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCheckDeviceSnInput('SN-TOUCH-668802')}
                    className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-mono text-[11px] cursor-pointer"
                  >
                    ✓ SN-TOUCH-668802 (碰一下云音箱)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckDeviceSnInput('SN-TOUCH-668803')}
                    className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-mono text-[11px] cursor-pointer"
                  >
                    ✓ SN-TOUCH-668803 (碰一下云音箱)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheckDeviceSnInput('SN-POS-880002')}
                    className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 font-mono text-[11px] cursor-pointer"
                    title="华智融云音响，校验时系统将明确拦截"
                  >
                    ✕ SN-POS-880002 (华智融云音响-拦截测试)
                  </button>
                </div>
              </div>

              {/* 校验错误提示 */}
              {singleAddModal.error && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                  <XCircle size={18} className="flex-shrink-0 mt-0.5" />
                  <div className="flex-1 leading-relaxed">
                    <span className="font-semibold block mb-0.5">设备类型校验不通过：</span>
                    {singleAddModal.error}
                  </div>
                </div>
              )}

              {/* 校验成功信息预览 */}
              {singleAddModal.checkedResult?.isValid && (
                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5 animate-in fade-in">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 size={16} />
                    <span>设备校验通过（类型：碰一下云音箱）</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <div>
                      <span className="text-slate-400">匹配商户：</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">
                        {singleAddModal.checkedResult.merchantInfo?.merchantName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">聚合商户号：</span>
                      <span className="font-mono">
                        {singleAddModal.checkedResult.merchantInfo?.aggregatedMerchantId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">支付宝子商户：</span>
                      <span className="font-mono">
                        {singleAddModal.checkedResult.merchantInfo?.alipaySubMerchantId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">所属业务员：</span>
                      <span>{singleAddModal.checkedResult.merchantInfo?.salesmanName}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={closeSingleAddModal}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-sm font-medium transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleAdd}
                disabled={!singleAddModal.checkedResult?.isValid}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium shadow-sm transition-all cursor-pointer ${
                  singleAddModal.checkedResult?.isValid
                    ? 'bg-primary-600 hover:bg-primary-700 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                确认添加
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MD3 批量新增/导入弹窗 ─── */}
      {batchImportModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400">
                  <Upload size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    批量导入碰一下支付活动商户
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    导入表字段：设备SN、支付宝子商户号；系统将逐行校验设备类型是否为碰一下云音箱
                  </p>
                </div>
              </div>
              <button
                onClick={closeBatchImportModal}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* 操作引导与模板下载 */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  第一步：下载标准模板
                </div>
                <div className="text-xs text-slate-400">
                  请按照标准模板格式填入【设备SN】和【支付宝子商户号】
                </div>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 hover:bg-primary-100 text-xs font-medium transition-all cursor-pointer"
              >
                <Download size={14} />
                下载导入模板.xlsx
              </button>
            </div>

            {/* 上传区域 */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-primary-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30 group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(file);
                }}
              />
              <div className="w-12 h-12 mx-auto rounded-full bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <FileSpreadsheet size={24} />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {batchImportModal.fileName ? (
                  <span className="text-primary-600 font-semibold">{batchImportModal.fileName}</span>
                ) : (
                  '点击或拖拽 Excel 文件至此进行导入解析'
                )}
              </p>
              <p className="text-xs text-slate-400 mt-1">支持扩展名：.xlsx, .xls</p>
            </div>

            {/* 校验统计摘要 */}
            {batchImportModal.previewRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      解析总数：{batchImportModal.summary.total} 行
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <CheckCircle2 size={14} />
                      通过：{batchImportModal.summary.valid} 行
                    </span>
                    {batchImportModal.summary.invalid > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                        <XCircle size={14} />
                        失败：{batchImportModal.summary.invalid} 行
                      </span>
                    )}
                  </div>
                  <span className="text-slate-400 text-[11px]">
                    （系统将仅导入校验通过的碰一下云音箱商户）
                  </span>
                </div>

                {/* 预览明细表格 */}
                <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2 px-3">行号</th>
                        <th className="py-2 px-3">设备SN</th>
                        <th className="py-2 px-3">支付宝子商户号</th>
                        <th className="py-2 px-3">校验状态</th>
                        <th className="py-2 px-3">说明 / 失败原因</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {batchImportModal.previewRows.map((r) => (
                        <tr
                          key={r.rowNum}
                          className={
                            r.status === 'valid'
                              ? 'bg-emerald-50/20 dark:bg-emerald-950/10'
                              : 'bg-rose-50/20 dark:bg-rose-950/10'
                          }
                        >
                          <td className="py-2 px-3 font-mono text-slate-400">{r.rowNum}</td>
                          <td className="py-2 px-3 font-mono font-medium">{r.deviceSn || '—'}</td>
                          <td className="py-2 px-3 font-mono text-slate-500">
                            {r.alipaySubMerchantId || '—'}
                          </td>
                          <td className="py-2 px-3">
                            {r.status === 'valid' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium border border-emerald-200">
                                校验通过
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-medium border border-rose-200">
                                校验失败
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-500">
                            {r.status === 'valid' ? (
                              <span className="text-emerald-600">
                                设备类型为碰一下云音箱，允许导入
                              </span>
                            ) : (
                              <span className="text-rose-600 font-medium">{r.reason}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={closeBatchImportModal}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-sm font-medium transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchImport}
                disabled={batchImportModal.summary.valid === 0}
                className={`px-5 py-2.5 rounded-xl text-sm font-medium shadow-sm transition-all cursor-pointer ${
                  batchImportModal.summary.valid > 0
                    ? 'bg-primary-600 hover:bg-primary-700 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                确认导入已通过商户 ({batchImportModal.summary.valid})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MD3 商户详情查看弹窗 ─── */}
      {detailModal.isOpen && detailModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400">
                  <Store size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    碰一下活动商户详情
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    设备SN: {detailModal.data.deviceSn}
                  </p>
                </div>
              </div>
              <button
                onClick={closeDetail}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              {/* 关键信息卡片 */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs text-slate-400">商户全称</div>
                <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {detailModal.data.merchantName}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-medium border border-indigo-200 dark:border-indigo-800">
                    <Smartphone size={13} />
                    {detailModal.data.deviceType}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-medium border border-emerald-200 dark:border-emerald-800">
                    任务完成度：{detailModal.data.taskCompletionText}
                  </span>
                </div>
              </div>

              {/* 详细信息网格 */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">聚合商户号</span>
                  <div className="font-mono font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.aggregatedMerchantId}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">支付宝子商户号</span>
                  <div className="font-mono font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.alipaySubMerchantId || '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">所属业务员</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.salesmanName}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">所属分公司</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.branchCompany}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">所属运营中心</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.operationCenter}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">所属集团</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                    {detailModal.data.groupName}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400">报名状态</span>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            detailModal.data.registrationStatus === '已报名'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800'
                          }`}
                        >
                          {detailModal.data.registrationStatus}
                        </span>
                        {detailModal.data.registrationSource && (
                          <span className="text-xs text-slate-500">
                            报名渠道：{detailModal.data.registrationSource}
                          </span>
                        )}
                      </div>
                    </div>

                    {detailModal.data.registrationStatus === '未报名' && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">渠道模拟报名：</span>
                        <button
                          onClick={() => {
                            handleRegisterMerchant(detailModal.data!.id, 'APP');
                            closeDetail();
                          }}
                          className="px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-xs cursor-pointer"
                        >
                          APP报名
                        </button>
                        <button
                          onClick={() => {
                            handleRegisterMerchant(detailModal.data!.id, '服务号');
                            closeDetail();
                          }}
                          className="px-2.5 py-1 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs cursor-pointer"
                        >
                          服务号报名
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">报名时间</span>
                  <div className="font-mono text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                    {detailModal.data.registrationTime}
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">任务完成时间</span>
                  <div className="font-mono text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                    {detailModal.data.taskCompletedTime}
                  </div>
                </div>
              </div>

              {/* 数据更新时间与备注 */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs text-slate-500 space-y-1">
                <div>数据最近更新时间：{detailModal.data.dataUpdateTime}</div>
                {detailModal.data.remark && <div>备注信息：{detailModal.data.remark}</div>}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={closeDetail}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium transition-all cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MD3 删除/移除确认弹窗 ─── */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertCircle size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                移除确认
              </h3>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {deleteModal.title}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={closeDeleteModal}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-sm font-medium transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm transition-all cursor-pointer"
              >
                确认移除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
