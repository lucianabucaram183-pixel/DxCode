import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Download,
  Clock,
  User,
  History,
  FileSpreadsheet,
  ArrowRight,
  ExternalLink,
  Bot,
  UserCheck,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import GuyueRiskRecordDetailModal from '../../components/risk/GuyueRiskRecordDetailModal';
import {
  BASIS_CATEGORY_OPTIONS,
  BRANCH_OPTIONS,
  GROUP_OPTIONS,
  OPERATOR_TYPE_OPTIONS,
  OP_CENTER_OPTIONS,
  QUICK_RECORD_TABS,
  RECORD_CATEGORY_OPTIONS,
  useGuyueRiskRecordViewModel,
} from '../../viewmodels/useGuyueRiskRecordViewModel';
import { GuyueRiskRecordCategory } from '../../types/guyueRiskRecord';

export default function GuyueRiskRecordsPage() {
  const navigate = useNavigate();

  const {
    overviewStats,
    filters,
    updateFilter,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    paginatedRecords,
    totalItems,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    detailTarget,
    openDetailModal,
    closeDetailModal,

    handleExportExcel,
    resetToInitial,
  } = useGuyueRiskRecordViewModel();

  return (
    <div className="space-y-4">
      {/* ─── 1. 大盘 KPI 概况卡片 (4 项核心审计指标) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 全量记录总数 */}
        <div
          onClick={() => updateFilter('quickCategory', 'all')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex items-center justify-between cursor-pointer hover:border-primary-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-slate-500 dark:text-zinc-400 font-medium text-xs flex items-center gap-1.5">
              <History size={14} className="text-primary-500" />
              全量风控审计记录
            </span>
            <div className="font-mono font-bold text-2xl text-slate-900 dark:text-white mt-1">
              {overviewStats.totalCount}{' '}
              <span className="text-xs font-normal text-slate-400">条</span>
            </div>
            <span className="text-[11px] text-slate-400">系统自动与人工操作流水总库</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300">
            <FileSpreadsheet size={20} />
          </div>
        </div>

        {/* 系统自动记录 */}
        <div
          onClick={() => updateFilter('quickCategory', 'sys_risk')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-rose-200/80 dark:border-rose-900/50 p-4 shadow-xs flex items-center justify-between cursor-pointer hover:border-rose-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-rose-600 dark:text-rose-400 font-medium text-xs flex items-center gap-1.5">
              <Bot size={14} />
              系统自动记录
            </span>
            <div className="font-mono font-bold text-2xl text-rose-600 dark:text-rose-400 mt-1">
              {overviewStats.systemCount}{' '}
              <span className="text-xs font-normal text-slate-400">条</span>
            </div>
            <span className="text-[11px] text-slate-400">自动触发超限处置与自然稀释</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <ShieldAlert size={20} />
          </div>
        </div>

        {/* 人工操作记录 */}
        <div
          onClick={() => updateFilter('quickCategory', 'manual_release')}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 p-4 shadow-xs flex items-center justify-between cursor-pointer hover:border-blue-400 transition-all hover:shadow-sm"
        >
          <div>
            <span className="text-blue-600 dark:text-blue-400 font-medium text-xs flex items-center gap-1.5">
              <UserCheck size={14} />
              人工操作记录
            </span>
            <div className="font-mono font-bold text-2xl text-blue-600 dark:text-blue-400 mt-1">
              {overviewStats.manualCount}{' '}
              <span className="text-xs font-normal text-slate-400">条</span>
            </div>
            <span className="text-[11px] text-slate-400">手动纳管商户与单笔/批量解除</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <ShieldCheck size={20} />
          </div>
        </div>

        {/* 近 7 日新增记录 */}
        <div
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-amber-200/80 dark:border-amber-900/50 p-4 shadow-xs flex items-center justify-between"
        >
          <div>
            <span className="text-amber-600 dark:text-amber-400 font-medium text-xs flex items-center gap-1.5">
              <Clock size={14} />
              近 7 日活跃流水
            </span>
            <div className="font-mono font-bold text-2xl text-amber-600 dark:text-amber-400 mt-1">
              {overviewStats.recent7DaysCount}{' '}
              <span className="text-xs font-normal text-slate-400">条</span>
            </div>
            <span className="text-[11px] text-slate-400">最近一周产生的新增审计记录</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Clock size={20} />
          </div>
        </div>
      </div>

      {/* ─── 2. 复合检索区域（一行五项，支持展开收起，操作按钮置底） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3.5">
        {/* 第 1 行（5 项） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. 商户信息 / 记录单号 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户信息 / 记录流水号
            </label>
            <input
              type="text"
              placeholder="商户名称 / 经营名 / 聚合号 / RC单号"
              value={filters.merchantInfo}
              onChange={(e) => updateFilter('merchantInfo', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          {/* 2. 记录类型 (多选) */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              事件大类
            </label>
            <MultiSelect
              options={RECORD_CATEGORY_OPTIONS}
              value={filters.categories}
              onChange={(vals) => updateFilter('categories', vals as GuyueRiskRecordCategory[])}
              placeholder="全部"
            />
          </div>

          {/* 3. 操作源类型 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              操作人类型
            </label>
            <M3Select
              options={OPERATOR_TYPE_OPTIONS}
              value={filters.operatorType}
              onChange={(val) => updateFilter('operatorType', val as string)}
            />
          </div>

          {/* 4. 所属分公司 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属分公司
            </label>
            <M3Select
              options={BRANCH_OPTIONS}
              value={filters.branchCompany}
              onChange={(val) => updateFilter('branchCompany', val as string)}
            />
          </div>

          {/* 5. 所属运营中心 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属运营中心
            </label>
            <M3Select
              options={OP_CENTER_OPTIONS}
              value={filters.operationCenter}
              onChange={(val) => updateFilter('operationCenter', val as string)}
            />
          </div>
        </div>

        {/* 展开显示的第 2 行（4 项） */}
        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs animate-in fade-in duration-150">
            {/* 6. 所属业务员 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属业务员
              </label>
              <input
                type="text"
                placeholder="请输入业务员姓名"
                value={filters.salespersonName}
                onChange={(e) => updateFilter('salespersonName', e.target.value)}
                className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>

            {/* 7. 所属集团 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                所属集团
              </label>
              <M3Select
                options={GROUP_OPTIONS}
                value={filters.groupName}
                onChange={(val) => updateFilter('groupName', val as string)}
              />
            </div>

            {/* 8. 依据分类 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                依据分类
              </label>
              <M3Select
                options={BASIS_CATEGORY_OPTIONS}
                value={filters.basisCategory}
                onChange={(val) => updateFilter('basisCategory', val as string)}
              />
            </div>

            {/* 9. 记录发生时间区间 */}
            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                记录发生时间
              </label>
              <DateRangePicker
                startDate={filters.dateStart}
                endDate={filters.dateEnd}
                onChange={(s, e) => {
                  updateFilter('dateStart', s);
                  updateFilter('dateEnd', e);
                }}
                placeholder="选择记录时间范围"
              />
            </div>
          </div>
        )}

        {/* 筛选底部行：左侧快捷分类胶囊 + 右侧操作按钮置底 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-zinc-800">
          {/* 左侧：快捷分类标签 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-medium mr-1">快捷分类：</span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold">
              {QUICK_RECORD_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => updateFilter('quickCategory', tab.key)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer text-xs ${
                    filters.quickCategory === tab.key
                      ? 'bg-white dark:bg-zinc-700 text-primary-600 dark:text-primary-300 shadow-2xs font-bold'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 右侧：查询、重置与展开/收起按钮 */}
          <div className="flex items-center gap-2 justify-end self-end sm:self-auto">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              <RotateCcw size={13} />
              <span>重置</span>
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs transition-colors cursor-pointer text-xs"
            >
              <Search size={13} />
              <span>查询</span>
            </button>

            <button
              type="button"
              onClick={toggleFilterExpanded}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-xs font-semibold cursor-pointer transition-colors"
            >
              <span>{isFilterExpanded ? '收起' : '展开'}</span>
              {isFilterExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* ─── 3. 操作工具栏 ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-slate-800 dark:text-zinc-200 text-sm">
            风控操作流水清单
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 font-mono">
            已筛选 {totalItems} 条
          </span>
        </div>

        <div className="flex items-center gap-2 justify-end flex-wrap">
          {/* 跳转谷雨风控商户表 */}
          <button
            type="button"
            onClick={() => navigate('/risk/guyue-merchants')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            <ExternalLink size={13} />
            <span>前往风控商户名单</span>
          </button>

          {/* 导出审计日志 Excel */}
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download size={13} />
            <span>导出审计流水</span>
          </button>

          {/* 重置演示数据 */}
          <button
            type="button"
            onClick={() => {
              if (window.confirm('确认重置风控操作记录为系统初始演示数据吗？')) {
                resetToInitial();
              }
            }}
            title="重置为初始演示记录"
            className="w-8 h-8 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* ─── 4. 数据宽表 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/60 border-b border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-medium">
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">记录流水号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">发生时间</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">事件类型</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[180px]">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">经营名称</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">聚合商户号</th>
                <th className="px-3 py-3.5 text-center whitespace-nowrap">商户性质</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属组织</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">状态流转</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">当时贷记卡占比</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[200px]">执行处置动作</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">操作人</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                  操作
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-16 text-center text-slate-400 dark:text-zinc-500">
                    <History size={32} className="mx-auto mb-2 stroke-[1.2] opacity-40" />
                    未找到符合条件的风控操作审计流水
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, index) => {
                  const globalIndex = (currentPage - 1) * pageSize + index + 1;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      {/* 序号 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap font-mono text-slate-400">
                        {globalIndex}
                      </td>

                      {/* 记录编号 */}
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono font-medium text-slate-800 dark:text-zinc-200">
                        {item.recordNo}
                      </td>

                      {/* 发生时间 */}
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.createdAt}
                      </td>

                      {/* 事件类型 */}
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.category === '系统自动风控'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                              : item.category === '系统自动解除'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : item.category === '人工手动风控'
                              ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300'
                              : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {item.subType}
                        </span>
                      </td>

                      {/* 商户名称 */}
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        {item.merchantName}
                      </td>

                      {/* 经营名称 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operatingName}
                      </td>

                      {/* 聚合商户号 */}
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      {/* 商户性质 */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.merchantNature === '企业'
                              ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                              : item.merchantNature === '个体户'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                          }`}
                        >
                          {item.merchantNature}
                        </span>
                      </td>

                      {/* 所属组织 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-400">
                        <div>
                          <span>{item.branchCompany}</span>
                          <span className="text-slate-400 mx-1">/</span>
                          <span className="text-slate-700 dark:text-zinc-300 font-medium">{item.salespersonName}</span>
                        </div>
                      </td>

                      {/* 状态流转 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 text-[11px]">
                          <span className="text-slate-500 dark:text-zinc-400">{item.beforeStatus}</span>
                          <ArrowRight size={11} className="text-slate-400" />
                          <span
                            className={`font-semibold ${
                              item.afterStatus === '已解除'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.afterStatus === '处置中'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {item.afterStatus}
                          </span>
                        </div>
                      </td>

                      {/* 当时贷记卡占比 */}
                      <td className="px-3.5 py-3 text-right whitespace-nowrap font-mono font-bold">
                        <span
                          className={
                            item.creditRatioSnapshot >= 60.0
                              ? 'text-rose-600 dark:text-rose-400'
                              : item.creditRatioSnapshot >= 55.0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          {item.creditRatioSnapshot.toFixed(2)}%
                        </span>
                      </td>

                      {/* 执行动作 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300 max-w-[240px] truncate" title={item.actionTaken}>
                        {item.actionTaken}
                      </td>

                      {/* 操作人 */}
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        <div className="flex items-center gap-1">
                          {item.operator.includes('系统') ? (
                            <Bot size={13} className="text-slate-400" />
                          ) : (
                            <User size={13} className="text-primary-500" />
                          )}
                          <span className="font-medium">{item.operator}</span>
                        </div>
                      </td>

                      {/* 操作列 */}
                      <td className="px-4 py-3 whitespace-nowrap text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                        <button
                          type="button"
                          onClick={() => openDetailModal(item)}
                          className="text-primary-600 dark:text-primary-400 hover:underline font-semibold cursor-pointer text-xs"
                        >
                          详情 →
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── 5. 底部分页控件 ─── */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-zinc-400">
            显示第 {totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0} 至{' '}
            {Math.min(currentPage * pageSize, totalItems)} 条，共{' '}
            <span className="font-mono font-bold text-slate-700 dark:text-zinc-200">
              {totalItems}
            </span>{' '}
            条风控操作流水记录
          </div>

          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={(p) => setCurrentPage(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ─── 6. 详情审计弹窗 ─── */}
      <GuyueRiskRecordDetailModal
        isOpen={Boolean(detailTarget)}
        record={detailTarget}
        onClose={closeDetailModal}
      />
    </div>
  );
}
