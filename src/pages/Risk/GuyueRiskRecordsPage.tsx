import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Download,
  User,
  History,
  ArrowRight,
  Bot,
  SlidersHorizontal,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import GuyueRiskRecordDetailModal from '../../components/risk/GuyueRiskRecordDetailModal';
import {
  EVENT_STATE_OPTIONS,
  EVENT_STATE_STYLES,
  GROUP_OPTIONS,
  OPERATOR_TYPE_OPTIONS,
  resolveEventState,
  resolveStandardAction,
  useGuyueRiskRecordViewModel,
} from '../../viewmodels/useGuyueRiskRecordViewModel';

export default function GuyueRiskRecordsPage() {
  const navigate = useNavigate();

  const {
    riskConfig,
    filters,
    updateFilter,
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

  const inputCls =
    'w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500';

  return (
    <div className="space-y-4 pb-14 text-slate-800 dark:text-zinc-200">
      {/* ─── 1. 复合检索区域（单户 + 大盘统一检索，无范围切换、无快捷分类） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户信息 / 记录流水号
            </label>
            <input
              type="text"
              placeholder="商户名称 / 经营名 / 聚合号 / RC单号"
              value={filters.merchantInfo}
              onChange={(e) => updateFilter('merchantInfo', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属业务员
            </label>
            <input
              type="text"
              placeholder="请输入业务员账号 / 姓名"
              value={filters.salespersonName}
              onChange={(e) => updateFilter('salespersonName', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属分公司
            </label>
            <input
              type="text"
              placeholder="请输入所属分公司"
              value={filters.branchCompany}
              onChange={(e) => updateFilter('branchCompany', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属运营中心
            </label>
            <input
              type="text"
              placeholder="请输入所属运营中心"
              value={filters.operationCenter}
              onChange={(e) => updateFilter('operationCenter', e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              所属集团
            </label>
            <MultiSelect
              options={GROUP_OPTIONS.filter((g) => g.value !== '全部')}
              value={filters.groupNames}
              onChange={(vals) => updateFilter('groupNames', vals)}
              placeholder="全部"
              searchable
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              操作人类型
            </label>
            <M3Select
              options={OPERATOR_TYPE_OPTIONS}
              value={filters.operatorType}
              onChange={(val) => updateFilter('operatorType', val)}
            />
          </div>

          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              事件状态
            </label>
            <M3Select
              options={EVENT_STATE_OPTIONS}
              value={filters.eventState}
              onChange={(val) => updateFilter('eventState', val)}
            />
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              自定义时间范围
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

        {/* 筛选底部行：右侧操作按钮 */}
        <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-zinc-800">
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
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs transition-colors cursor-pointer text-xs"
          >
            <Search size={13} />
            <span>查询</span>
          </button>
        </div>
      </div>

      {/* ─── 2. 操作工具栏 ─── */}
      <div className="flex items-center justify-end gap-2 flex-nowrap overflow-x-auto px-1">
        <button
          type="button"
          onClick={() => navigate('/transaction/data-monitor')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal size={13} />
          <span>数据监控页</span>
        </button>

        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download size={13} />
          <span>导出流水</span>
        </button>
      </div>

      {/* ─── 3. 统一数据宽表（单户 + 大盘留痕混排） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/60 border-b border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 font-medium">
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">记录流水号</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">发生时间</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap min-w-[130px]">事件状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[180px]">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">经营名称</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">聚合商户号</th>
                <th className="px-3 py-3.5 text-center whitespace-nowrap">商户性质</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap min-w-[125px]">所属业务员</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属分公司</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">所属运营中心</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap min-w-[130px]">所属集团</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">状态流转</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">当时贷记卡占比</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[190px]">
                  T / C / D 快照 (近7天)
                </th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[210px]">执行处置动作</th>
                <th className="px-3.5 py-3.5 whitespace-nowrap">操作人</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-center sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                  操作
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={18} className="py-16 text-center text-slate-400 dark:text-zinc-500">
                    <History size={32} className="mx-auto mb-2 stroke-[1.2] opacity-40" />
                    未找到符合条件的风控操作留痕
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, index) => {
                  const globalIndex = (currentPage - 1) * pageSize + index + 1;
                  const eventState = resolveEventState(item.subType);
                  const stateStyle = EVENT_STATE_STYLES[eventState];
                  const isOverall = item.recordScope === 'overall';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="px-3.5 py-3 text-center whitespace-nowrap font-mono text-slate-400">
                        {globalIndex}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap font-mono font-medium text-slate-800 dark:text-zinc-200">
                        {item.recordNo}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.createdAt}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${stateStyle.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${stateStyle.dot}`} />
                          {eventState}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        {item.merchantName}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operatingName}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            isOverall
                              ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                              : item.merchantNature === '企业'
                              ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                              : item.merchantNature === '个体户'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                          }`}
                        >
                          {isOverall ? '大盘通道' : item.merchantNature}
                        </span>
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        <div className="font-medium">{item.salespersonName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {item.salespersonAccount || '—'}
                        </div>
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.branchCompany || '—'}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operationCenter || '—'}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.groupName || '—'}
                      </td>

                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 text-[11px]">
                          <span className="text-slate-500 dark:text-zinc-400">
                            {item.beforeStatus}
                          </span>
                          <ArrowRight size={11} className="text-slate-400" />
                          <span
                            className={`font-semibold ${
                              item.afterStatus === '已解除' || item.afterStatus === '大盘恢复'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.afterStatus === '处置中' ||
                                  item.afterStatus === '关闸一线' ||
                                  item.afterStatus === '关闸二线'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {item.afterStatus}
                          </span>
                        </div>
                      </td>

                      <td className="px-3.5 py-3 text-right whitespace-nowrap font-mono">
                        <span
                          className={`font-bold ${
                            item.creditRatioSnapshot >= riskConfig.merchantDisposalRate
                              ? 'text-rose-600 dark:text-rose-400'
                              : item.creditRatioSnapshot >= riskConfig.merchantWarningRate
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {item.creditRatioSnapshot.toFixed(2)}%
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px]">
                        <div className="text-slate-700 dark:text-zinc-200">
                          T: ¥{(item.totalAmountSnapshot / 10000).toFixed(1)}万 / C: ¥
                          {(item.creditAmountSnapshot / 10000).toFixed(1)}万
                        </div>
                        <div
                          className={`text-[10px] ${
                            (item.capacityDSnapshot ?? 0) < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          D: ¥{(item.capacityDSnapshot ?? 0).toLocaleString()}
                        </div>
                        {item.singleTxnAmountSnapshot !== undefined && (
                          <div className="text-[10px] text-amber-600 dark:text-amber-400">
                            单笔 ¥{item.singleTxnAmountSnapshot.toLocaleString()}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300 text-[11px]">
                        <div
                          className="max-w-[220px] truncate"
                          title={resolveStandardAction(item.subType)}
                        >
                          {resolveStandardAction(item.subType)}
                        </div>
                      </td>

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

                      <td className="px-4 py-3 whitespace-nowrap text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-[-6px_0_12px_rgba(0,0,0,0.04)]">
                        <button
                          type="button"
                          onClick={() => openDetailModal(item)}
                          className="text-primary-600 dark:text-primary-400 hover:underline font-semibold cursor-pointer text-xs"
                        >
                          详情
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── 4. 底部分页与弱化恢复入口 ─── */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-zinc-400">
            <span>
              显示第 {totalItems > 0 ? (currentPage - 1) * pageSize + 1 : 0} 至{' '}
              {Math.min(currentPage * pageSize, totalItems)} 条，共{' '}
              <span className="font-mono font-bold text-slate-700 dark:text-zinc-200">
                {totalItems}
              </span>{' '}
              条记录
            </span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('确认恢复风控操作记录为系统初始演示数据吗？')) {
                  resetToInitial();
                }
              }}
              className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 underline-offset-2 hover:underline cursor-pointer"
            >
              恢复演示数据
            </button>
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

      {/* ─── 5. 详情审计弹窗 ─── */}
      <GuyueRiskRecordDetailModal
        isOpen={Boolean(detailTarget)}
        record={detailTarget}
        onClose={closeDetailModal}
      />
    </div>
  );
}
