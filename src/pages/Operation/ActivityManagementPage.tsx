import React, { useState, useEffect } from 'react';
import {
  Search,
  RotateCcw,
  Plus,
  Download,
  Trash2,
  Gift,
  Sparkles,
  Wallet,
  Store,
  TrendingUp,
  Eye,
  Edit3,
  Play,
  Pause,
  AlertCircle,
  X,
  CheckCircle2,
  Calendar,
  Layers,
  ChevronRight,
  Percent,
} from 'lucide-react';
import {
  useTouchActivityViewModel,
  ACTIVITY_STATUS_OPTIONS,
  ACTIVITY_TYPE_OPTIONS,
  CHANNEL_OPTIONS,
} from '../../viewmodels/useTouchActivityViewModel';
import { ActivityItem, ActivityStatus, ActivityType } from '../../types/touchActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { usePermission } from '../../hooks/usePermission';

export default function ActivityManagementPage() {
  const {
    filters,
    currentPage,
    pageSize,
    selectedIds,
    paginatedActivities,
    total,
    summary,
    detailModal,
    formModal,
    deleteConfirm,
    setCurrentPage,
    setPageSize,
    handleSearch,
    handleReset,
    handleFilterChange,
    handleDateRangeChange,
    toggleSelectAll,
    toggleSelectOne,
    openDetail,
    closeDetail,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveForm,
    handleToggleStatus,
    openSingleDelete,
    openBatchDelete,
    closeDeleteConfirm,
    handleConfirmDelete,
    handleExportExcel,
  } = useTouchActivityViewModel();

  const { hasButton } = usePermission();

  // 状态与色彩辅助函数
  const getStatusBadge = (status: ActivityStatus) => {
    switch (status) {
      case '进行中':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            进行中
          </span>
        );
      case '未开始':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            未开始
          </span>
        );
      case '已暂停':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            已暂停
          </span>
        );
      case '已结束':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            已结束
          </span>
        );
    }
  };

  const getTypeBadge = (type: ActivityType) => {
    const colorMap: Record<ActivityType, { bg: string; text: string; border: string }> = {
      碰一下立减: {
        bg: 'bg-indigo-50 dark:bg-indigo-950/40',
        text: 'text-indigo-700 dark:text-indigo-400',
        border: 'border-indigo-200 dark:border-indigo-800',
      },
      交易返现激励: {
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        text: 'text-emerald-700 dark:text-emerald-400',
        border: 'border-emerald-200 dark:border-emerald-800',
      },
      费率补贴: {
        bg: 'bg-violet-50 dark:bg-violet-950/40',
        text: 'text-violet-700 dark:text-violet-400',
        border: 'border-violet-200 dark:border-violet-800',
      },
      首刷立奖: {
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        text: 'text-amber-700 dark:text-amber-400',
        border: 'border-amber-200 dark:border-amber-800',
      },
      扫码领红包: {
        bg: 'bg-rose-50 dark:bg-rose-950/40',
        text: 'text-rose-700 dark:text-rose-400',
        border: 'border-rose-200 dark:border-rose-800',
      },
      其他营销: {
        bg: 'bg-slate-50 dark:bg-slate-800',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
      },
    };
    const style = colorMap[type] || colorMap['其他营销'];
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-medium border ${style.bg} ${style.text} ${style.border}`}
      >
        {type}
      </span>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-full">
      {/* ─── MD3 统计指标卡片 ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              总活动数
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              {summary.totalCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Gift size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              进行中活动
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {summary.runningCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Sparkles size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              总预算池 (元)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              ¥{(summary.totalBudget / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <Wallet size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              已消耗预算 (元)
            </div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              ¥{(summary.usedBudget / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              累计参与商户
            </div>
            <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
              {summary.totalMerchants} 家
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Store size={20} />
          </div>
        </div>
      </div>

      {/* ─── MD3 筛选表单栏 ─── */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 活动名称 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动名称
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="请输入活动名称关键词"
                value={filters.activityName}
                onChange={(e) => handleFilterChange('activityName', e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              />
            </div>
          </div>

          {/* 活动编号 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动编号
            </label>
            <input
              type="text"
              placeholder="如 ACT-202611-001"
              value={filters.activityCode}
              onChange={(e) => handleFilterChange('activityCode', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          {/* 活动类型 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动类型
            </label>
            <M3Select
              value={filters.activityType || '全部'}
              onChange={(val) => handleFilterChange('activityType', String(val))}
              options={ACTIVITY_TYPE_OPTIONS}
              placeholder="选择活动类型"
            />
          </div>

          {/* 活动状态 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动状态
            </label>
            <M3Select
              value={filters.status || '全部'}
              onChange={(val) => handleFilterChange('status', String(val))}
              options={ACTIVITY_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
              placeholder="选择活动状态"
            />
          </div>

          {/* 适用通道 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              适用通道
            </label>
            <M3Select
              value={filters.channel || '全部'}
              onChange={(val) => handleFilterChange('channel', String(val))}
              options={CHANNEL_OPTIONS}
              placeholder="选择适用通道"
            />
          </div>

          {/* 活动起止时间 */}
          <div className="space-y-1.5 lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动有效期起止范围
            </label>
            <DateRangePicker
              startDate={filters.startDate}
              endDate={filters.endDate}
              onChange={handleDateRangeChange}
              placeholder="请选择活动有效期范围"
            />
          </div>

          {/* 查询与重置按钮 */}
          <div className="flex items-end gap-2.5">
            <button
              onClick={handleSearch}
              className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 px-4 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-medium shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 active:scale-[0.98]"
            >
              <Search size={16} />
              查询
            </button>
            <button
              onClick={handleReset}
              className="h-10 inline-flex items-center justify-center gap-1.5 px-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 rounded-xl text-sm font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <RotateCcw size={16} />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* ─── 操作工具条与批量操作 ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 flex-wrap">
          <div className="w-2 h-2 rounded-full bg-primary-500"></div>
          <span>
            共找到{' '}
            <strong className="text-primary-600 dark:text-primary-400 font-mono">
              {total}
            </strong>{' '}
            个符合条件的活动
          </span>
          {selectedIds.length > 0 && (
            <>
              <span className="ml-1 px-2.5 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-medium border border-primary-200 dark:border-primary-800">
                已选中 {selectedIds.length} 项
              </span>
              <button
                onClick={openBatchDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 hover:bg-rose-100 text-xs font-medium transition-all cursor-pointer"
              >
                <Trash2 size={14} />
                批量删除 ({selectedIds.length})
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {hasButton('btn:operation:activity:export') && (
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-xs text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <Download size={14} />
              导出数据
            </button>
          )}

          {hasButton('btn:operation:activity:add') && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white shadow-xs hover:shadow-sm text-xs font-medium transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 active:scale-[0.98]"
            >
              <Plus size={14} />
              新增活动
            </button>
          )}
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
                      selectedIds.length === paginatedActivities.length &&
                      paginatedActivities.length > 0
                    }
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded-md text-primary-600 focus:ring-primary-500/20 border-slate-300 dark:border-slate-600 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">活动信息</th>
                <th className="py-3.5 px-4 whitespace-nowrap">活动类型</th>
                <th className="py-3.5 px-4 whitespace-nowrap">适用通道与范围</th>
                <th className="py-3.5 px-4 whitespace-nowrap">活动有效期</th>
                <th className="py-3.5 px-4 whitespace-nowrap">预算进度</th>
                <th className="py-3.5 px-4 whitespace-nowrap">参与商户</th>
                <th className="py-3.5 px-4 whitespace-nowrap">状态</th>
                <th className="py-3.5 px-4 whitespace-nowrap text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedActivities.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Gift size={24} />
                      </div>
                      <p className="text-sm">暂无匹配的活动数据</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedActivities.map((item) => {
                  const percent = Math.min(
                    100,
                    Math.round(((item.usedBudget || 0) / (item.budget || 1)) * 100)
                  );
                  const isSelected = selectedIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
                        isSelected ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(item.id)}
                          className="w-4 h-4 rounded-md text-primary-600 focus:ring-primary-500/20 border-slate-300 dark:border-slate-600 cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <button
                            onClick={() => openDetail(item)}
                            className="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-1 cursor-pointer"
                            title={item.activityName}
                          >
                            {item.activityName}
                          </button>
                          <span className="text-xs font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                            {item.activityCode}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {getTypeBadge(item.activityType)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-col text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {item.applicableChannel}
                          </span>
                          <span className="text-slate-400 dark:text-slate-500 truncate max-w-[180px]" title={item.applicableScope}>
                            {item.applicableScope}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-400 font-mono">
                        <div>起：{item.startDate}</div>
                        <div>止：{item.endDate}</div>
                      </td>

                      <td className="py-3 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-500 dark:text-slate-400">
                            ¥{item.usedBudget.toLocaleString()}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            ¥{item.budget.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              percent >= 90
                                ? 'bg-rose-500'
                                : percent >= 60
                                ? 'bg-amber-500'
                                : 'bg-primary-500'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-right text-slate-400 mt-0.5">
                          已消耗 {percent}%
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs font-medium text-slate-700 dark:text-slate-300">
                        {item.merchantCount} 家
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {getStatusBadge(item.status)}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openDetail(item)}
                            title="查看详情"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            onClick={() => openEditModal(item)}
                            title="编辑活动"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Edit3 size={16} />
                          </button>

                          {item.status !== '已结束' && (
                            <button
                              onClick={() => handleToggleStatus(item)}
                              title={item.status === '进行中' ? '暂停活动' : '恢复/启动活动'}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                item.status === '进行中'
                                  ? 'text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                  : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              }`}
                            >
                              {item.status === '进行中' ? <Pause size={16} /> : <Play size={16} />}
                            </button>
                          )}

                          <button
                            onClick={() => openSingleDelete(item)}
                            title="删除活动"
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

      {/* ─── MD3 活动详情弹窗 ─── */}
      {detailModal.isOpen && detailModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400">
                  <Gift size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    活动详细信息
                  </h3>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {detailModal.data.activityCode}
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

            <div className="space-y-5">
              {/* 基本状态与类型 */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-xs text-slate-400">活动名称</div>
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {detailModal.data.activityName}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getTypeBadge(detailModal.data.activityType)}
                  {getStatusBadge(detailModal.data.status)}
                </div>
              </div>

              {/* 关键信息网格 */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">适用通道</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-1">
                    {detailModal.data.applicableChannel}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">适用范围</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-1">
                    {detailModal.data.applicableScope}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">活动起始时间</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-1 font-mono">
                    {detailModal.data.startDate}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <span className="text-xs text-slate-400">活动结束时间</span>
                  <div className="font-medium text-slate-800 dark:text-slate-200 mt-1 font-mono">
                    {detailModal.data.endDate}
                  </div>
                </div>
              </div>

              {/* 预算消耗面板 */}
              <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-500">预算消耗与参与进展</span>
                  <span className="text-primary-600 dark:text-primary-400">
                    参与商户：{detailModal.data.merchantCount} 家
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">
                    已消耗：¥{detailModal.data.usedBudget.toLocaleString()}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    总预算：¥{detailModal.data.budget.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-primary-500 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (detailModal.data.usedBudget / (detailModal.data.budget || 1)) * 100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* 补贴/激励规则 */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  补贴/激励详细规则
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {detailModal.data.subsidyRule}
                </div>
              </div>

              {/* 备注与审计信息 */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <div>创建人：{detailModal.data.creator}</div>
                <div>创建时间：{detailModal.data.createdAt}</div>
                <div>更新时间：{detailModal.data.updatedAt}</div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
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

      {/* ─── MD3 新增 / 编辑活动弹窗 ─── */}
      {formModal.isOpen && (
        <ActivityFormModal
          mode={formModal.mode}
          initialData={formModal.data}
          onClose={closeFormModal}
          onSave={handleSaveForm}
        />
      )}

      {/* ─── MD3 删除确认弹窗 ─── */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertCircle size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                操作确认
              </h3>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {deleteConfirm.title}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={closeDeleteConfirm}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-sm font-medium transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium shadow-sm transition-all cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MD3 新增/编辑活动弹窗子组件 ───
interface ActivityFormModalProps {
  mode: 'add' | 'edit';
  initialData: ActivityItem | null;
  onClose: () => void;
  onSave: (data: any) => void;
}

function ActivityFormModal({ mode, initialData, onClose, onSave }: ActivityFormModalProps) {
  const [activityName, setActivityName] = useState(initialData?.activityName || '');
  const [activityType, setActivityType] = useState<ActivityType>(
    initialData?.activityType || '碰一下立减'
  );
  const [applicableChannel, setApplicableChannel] = useState(
    initialData?.applicableChannel || '支付宝碰一下'
  );
  const [applicableScope, setApplicableScope] = useState(
    initialData?.applicableScope || '全国已激活碰一下设备商户'
  );
  const [startDate, setStartDate] = useState(initialData?.startDate || '2026-11-15');
  const [endDate, setEndDate] = useState(initialData?.endDate || '2026-12-31');
  const [budget, setBudget] = useState<string>(initialData ? String(initialData.budget) : '50000');
  const [subsidyRule, setSubsidyRule] = useState(
    initialData?.subsidyRule || '使用碰一下设备交易满10元随机立减1~10元，差额由平台全额补贴'
  );
  const [status, setStatus] = useState<ActivityStatus>(initialData?.status || '进行中');
  const [creator, setCreator] = useState(initialData?.creator || '运营中心');
  const [remark, setRemark] = useState(initialData?.remark || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityName.trim()) {
      setError('请输入活动名称');
      return;
    }
    const numBudget = Number(budget);
    if (isNaN(numBudget) || numBudget <= 0) {
      setError('请输入合法的预算金额');
      return;
    }
    if (!startDate || !endDate) {
      setError('请选择完整的活动起止日期');
      return;
    }

    onSave({
      activityName: activityName.trim(),
      activityType,
      applicableChannel,
      applicableScope: applicableScope.trim(),
      startDate,
      endDate,
      budget: numBudget,
      subsidyRule: subsidyRule.trim(),
      status,
      creator: creator.trim() || '运营中心',
      remark: remark.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400">
              <Plus size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {mode === 'add' ? '新增运营活动' : '编辑运营活动'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 活动名称 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动名称 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="如：碰一下随机满减营销激励活动"
              value={activityName}
              onChange={(e) => {
                setActivityName(e.target.value);
                setError('');
              }}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 活动类型 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                活动类型
              </label>
              <M3Select
                value={activityType}
                onChange={(val) => setActivityType(val as ActivityType)}
                options={ACTIVITY_TYPE_OPTIONS.filter((o) => o.value !== '全部')}
              />
            </div>

            {/* 适用通道 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                适用通道
              </label>
              <M3Select
                value={applicableChannel}
                onChange={(val) => setApplicableChannel(String(val))}
                options={CHANNEL_OPTIONS.filter((o) => o.value !== '全部')}
              />
            </div>
          </div>

          {/* 适用范围 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              适用范围/商户群体
            </label>
            <input
              type="text"
              placeholder="如：全国餐饮商户 / 新入网小微商户"
              value={applicableScope}
              onChange={(e) => setApplicableScope(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 活动预算 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                预算总额 (元) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                placeholder="50000"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setError('');
                }}
                className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
              />
            </div>

            {/* 活动状态 */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                活动初始状态
              </label>
              <M3Select
                value={status}
                onChange={(val) => setStatus(val as ActivityStatus)}
                options={ACTIVITY_STATUS_OPTIONS.filter((o) => o.value !== '全部')}
              />
            </div>
          </div>

          {/* 活动有效期 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              活动起止日期 <span className="text-rose-500">*</span>
            </label>
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(s, e) => {
                setStartDate(s);
                setEndDate(e);
                setError('');
              }}
              placeholder="选择起止日期"
            />
          </div>

          {/* 补贴/激励规则说明 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              补贴激励规则说明
            </label>
            <textarea
              rows={3}
              placeholder="详细描述补贴计算方式、门槛要求及到账规则"
              value={subsidyRule}
              onChange={(e) => setSubsidyRule(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all resize-none"
            />
          </div>

          {/* 备注 */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              备注说明
            </label>
            <input
              type="text"
              placeholder="可选备注说明"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-sm font-medium transition-all cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium shadow-sm transition-all cursor-pointer"
            >
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
