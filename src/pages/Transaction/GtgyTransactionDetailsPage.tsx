import React from 'react';
import {
  Search,
  RotateCcw,
  Download,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  HelpCircle,
  Clock,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import { useGtgyTransactionViewModel } from '../../viewmodels/useGtgyTransactionViewModel';
import { GtgyTransactionFilterParams } from '../../types/gtgyTransaction';

// 筛选项配置选项（多选与单选）
const MERCHANT_NATURE_OPTIONS = [
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '纯码牌', label: '纯码牌' },
  { value: '碰一下云音箱', label: '碰一下云音箱' },
  { value: '碰码牌', label: '碰码牌' },
  { value: '华智融云音响', label: '华智融云音响' },
];

const TXN_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '支付成功', label: '支付成功' },
  { value: '支付中', label: '支付中' },
  { value: '支付超时', label: '支付超时' },
  { value: '支付失败', label: '支付失败' },
];

const TXN_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '消费', label: '消费' },
  { value: '退款', label: '退款' },
];

const PAY_METHOD_OPTIONS = [
  { value: '支付宝', label: '支付宝' },
  { value: '微信', label: '微信' },
  { value: '云闪付', label: '云闪付' },
  { value: '抖音', label: '抖音' },
];

const PAY_ROUTE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '主扫', label: '主扫' },
  { value: '被扫', label: '被扫' },
];

const FUND_SOURCE_OPTIONS = [
  { value: '借记卡', label: '借记卡' },
  { value: '贷记卡', label: '贷记卡' },
  { value: '花呗分期', label: '花呗分期' },
  { value: '信用卡分期', label: '信用卡分期' },
  { value: '其他', label: '其他' },
];

const REGISTRATION_STAGE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '报名后', label: '报名后' },
  { value: '报名前', label: '报名前' },
];

export default function GtgyTransactionDetailsPage() {
  const {
    filterParams,
    updateFilter,
    handleReset,
    handleSearch,
    isFilterExpanded,
    toggleFilterExpanded,
    summaryMetrics,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    paginatedList,
    selectedIds,
    isAllCurrentPageSelected,
    handleToggleSelectAll,
    handleToggleSelectOne,
    handleExportExcel,
    detailItem,
    isDetailOpen,
    openDetail,
    closeDetail,
    handleUpdateStatus,
    toastMessage,
  } = useGtgyTransactionViewModel();

  // 渲染操作按钮组件（重置、查询、展开/收起）
  const renderActionButtons = (isExpanded: boolean) => (
    <div className="flex items-center justify-end gap-2">
      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
      >
        <RotateCcw size={13} />
        <span>重置</span>
      </button>
      <button
        type="button"
        onClick={handleSearch}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs hover:shadow transition-colors cursor-pointer text-xs"
      >
        <Search size={13} />
        <span>查询</span>
      </button>
      <button
        type="button"
        onClick={toggleFilterExpanded}
        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 cursor-pointer rounded-xl hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-colors"
      >
        <span>{isExpanded ? '收起' : '展开'}</span>
        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
    </div>
  );

  return (
    <div className="space-y-4 pb-12">
      {/* 消息提示 Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-sm backdrop-blur transition-all duration-300">
          <CheckCircle2 size={16} className="text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. 筛选项区域（一行五个，支持展开和收起，按钮始终在最下方） */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        {/* 第一行（5 项：商户信息、商户性质、三方商户号、设备类型、设备SN） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. 商户信息 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户信息
            </label>
            <input
              type="text"
              placeholder="商户名称 / 经营名称 / 聚合商户号"
              value={filterParams.merchantInfo}
              onChange={(e) => updateFilter('merchantInfo', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          {/* 2. 商户性质（多选） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              商户性质
            </label>
            <MultiSelect
              options={MERCHANT_NATURE_OPTIONS}
              value={filterParams.merchantNatures}
              onChange={(vals) => updateFilter('merchantNatures', vals)}
              placeholder="全部"
            />
          </div>

          {/* 3. 三方商户号 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              三方商户号
            </label>
            <input
              type="text"
              placeholder="请输入三方商户号"
              value={filterParams.thirdPartyMerchantNo}
              onChange={(e) => updateFilter('thirdPartyMerchantNo', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          {/* 4. 设备类型（多选） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              设备类型
            </label>
            <MultiSelect
              options={DEVICE_TYPE_OPTIONS}
              value={filterParams.deviceTypes}
              onChange={(vals) => updateFilter('deviceTypes', vals)}
              placeholder="全部"
            />
          </div>

          {/* 5. 设备SN */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              设备SN
            </label>
            <input
              type="text"
              placeholder="请输入设备SN号"
              value={filterParams.deviceSn}
              onChange={(e) => updateFilter('deviceSn', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
        </div>

        {/* 第二行（5 项：交易状态、报名阶段、交易创建时间、交易完成时间、订单号） */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 6. 交易状态 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              交易状态
            </label>
            <M3Select
              value={filterParams.txnStatus}
              onChange={(val) => updateFilter('txnStatus', String(val))}
              options={TXN_STATUS_OPTIONS}
            />
          </div>

          {/* 7. 报名阶段（谷雨计划风控口径） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              报名阶段
            </label>
            <M3Select
              value={filterParams.registrationStage}
              onChange={(val) =>
                updateFilter(
                  'registrationStage',
                  val as GtgyTransactionFilterParams['registrationStage']
                )
              }
              options={REGISTRATION_STAGE_OPTIONS}
              searchable={false}
            />
          </div>

          {/* 8. 交易创建时间 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              交易创建时间
            </label>
            <DateRangePicker
              startDate={filterParams.createDateStart}
              endDate={filterParams.createDateEnd}
              onChange={(start, end) => {
                updateFilter('createDateStart', start);
                updateFilter('createDateEnd', end);
              }}
              placeholder="创建时间范围"
            />
          </div>

          {/* 9. 交易完成时间 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              交易完成时间
            </label>
            <DateRangePicker
              startDate={filterParams.completeDateStart}
              endDate={filterParams.completeDateEnd}
              onChange={(start, end) => {
                updateFilter('completeDateStart', start);
                updateFilter('completeDateEnd', end);
              }}
              placeholder="完成时间范围"
            />
          </div>

          {/* 10. 订单号 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
              订单号
            </label>
            <input
              type="text"
              placeholder="请输入完整或部分订单号"
              value={filterParams.orderNo}
              onChange={(e) => updateFilter('orderNo', e.target.value)}
              className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>
        </div>

        {/* 展开状态下显示第三行与第四行 */}
        {isFilterExpanded && (
          <>
            {/* 第三行（5 项：三方订单号、支付渠道订单号、消费者标识、交易类型、交易方式） */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              {/* 11. 三方订单号 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  三方订单号
                </label>
                <input
                  type="text"
                  placeholder="请输入三方订单号"
                  value={filterParams.thirdPartyOrderNo}
                  onChange={(e) => updateFilter('thirdPartyOrderNo', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              {/* 12. 支付渠道订单号 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  支付渠道订单号
                </label>
                <input
                  type="text"
                  placeholder="请输入渠道订单号"
                  value={filterParams.channelOrderNo}
                  onChange={(e) => updateFilter('channelOrderNo', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              {/* 13. 消费者标识 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  消费者标识
                </label>
                <input
                  type="text"
                  placeholder="消费者标识/openid/userid"
                  value={filterParams.consumerId}
                  onChange={(e) => updateFilter('consumerId', e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
              </div>

              {/* 14. 交易类型 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  交易类型
                </label>
                <M3Select
                  value={filterParams.txnType}
                  onChange={(val) => updateFilter('txnType', String(val))}
                  options={TXN_TYPE_OPTIONS}
                />
              </div>

              {/* 15. 交易方式 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  交易方式
                </label>
                <MultiSelect
                  options={PAY_METHOD_OPTIONS}
                  value={filterParams.payMethods}
                  onChange={(vals) => updateFilter('payMethods', vals)}
                  placeholder="全部"
                />
              </div>
            </div>

            {/* 第四行（2 项：交易途径、资金来源，及右侧对齐的操作按钮组） */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs items-end">
              {/* 16. 交易途径 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  交易途径
                </label>
                <M3Select
                  value={filterParams.payRoute}
                  onChange={(val) => updateFilter('payRoute', String(val))}
                  options={PAY_ROUTE_OPTIONS}
                />
              </div>

              {/* 17. 资金来源 */}
              <div>
                <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                  资金来源
                </label>
                <MultiSelect
                  options={FUND_SOURCE_OPTIONS}
                  value={filterParams.fundSources}
                  onChange={(vals) => updateFilter('fundSources', vals)}
                  placeholder="全部"
                />
              </div>

              {/* 展开状态下的按钮栏，占据后 3 列靠右对齐 */}
              <div className="lg:col-span-3 flex items-center justify-end gap-2 pt-1">
                {renderActionButtons(true)}
              </div>
            </div>
          </>
        )}

        {/* 收起状态下的操作按钮栏：始终固定在筛选区域的最下方右侧 */}
        {!isFilterExpanded && (
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100/80 dark:border-zinc-800/80">
            {renderActionButtons(false)}
          </div>
        )}
      </div>

      {/* 2. 汇总区域（三张独立 MD3 卡片 12 栅格非均分结构：3 + 6 + 3，保留全部指标与口径） */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* 左卡：交易总体情况（3 栅格） */}
        <div className="lg:col-span-3 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
            交易总体情况
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-xs text-slate-400 block mb-0.5">交易金额</span>
              <span className="text-xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
                ¥ {summaryMetrics.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs text-slate-400 block mb-0.5">交易笔数</span>
              <span className="text-lg font-bold font-mono text-slate-800 dark:text-zinc-200">
                {summaryMetrics.totalCount} <span className="text-xs font-normal text-slate-500">笔</span>
              </span>
            </div>
          </div>
        </div>

        {/* 中卡：成功交易及资金构成（6 栅格，拓宽至一半宽度，风控计入口径：仅报名后成功交易） */}
        <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <span>成功交易及资金构成</span>
            <span className="text-xs font-normal text-slate-400">
              成功笔数：<strong className="text-slate-700 dark:text-zinc-200 font-mono">{summaryMetrics.successCount}</strong> 笔
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="shrink-0">
              <span className="text-xs text-slate-400 block mb-0.5">成功金额</span>
              <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tracking-tight">
                ¥ {summaryMetrics.successAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                {summaryMetrics.isPreRegistrationOnly ? (
                  <span className="text-slate-500 dark:text-zinc-400">
                    风控计入（报名后）：0 笔（不计入大盘）
                  </span>
                ) : (
                  <span>
                    风控计入（报名后）：
                    <strong className="font-mono text-slate-700 dark:text-zinc-200">
                      {summaryMetrics.riskEligibleCount}
                    </strong>{' '}
                    笔 / ¥
                    <strong className="font-mono text-slate-700 dark:text-zinc-200">
                      {summaryMetrics.riskEligibleAmount.toLocaleString('zh-CN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {/* 右侧两栏：贷记卡 vs 非贷记卡，独立浅色圆角框舒展展示 */}
            {summaryMetrics.isPreRegistrationOnly ? (
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="bg-slate-50/80 dark:bg-zinc-800/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium whitespace-nowrap">
                    贷记卡(参考)
                  </span>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-slate-800 dark:text-zinc-100">
                      ¥{summaryMetrics.querySuccessCreditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200/70 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300">
                      不计入大盘 · {summaryMetrics.querySuccessCreditRatio}%
                    </span>
                  </div>
                </div>
                <div className="bg-slate-50/80 dark:bg-zinc-800/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-zinc-400 font-medium whitespace-nowrap">
                    非贷记卡(参考)
                  </span>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-slate-800 dark:text-zinc-100">
                      ¥{summaryMetrics.querySuccessNonCreditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200/70 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300">
                      不计入大盘 · {summaryMetrics.querySuccessNonCreditRatio}%
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="bg-slate-50/80 dark:bg-zinc-800/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-indigo-600 dark:text-indigo-400 font-medium whitespace-nowrap">
                    贷记卡
                  </span>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-slate-800 dark:text-zinc-100">
                      ¥{summaryMetrics.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {summaryMetrics.creditRatio}%
                    </span>
                  </div>
                </div>
                <div className="bg-slate-50/80 dark:bg-zinc-800/60 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-zinc-400 font-medium whitespace-nowrap">
                    非贷记卡
                  </span>
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="font-mono font-bold text-slate-800 dark:text-zinc-100">
                      ¥{summaryMetrics.nonCreditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-slate-200/70 text-slate-700 dark:bg-zinc-700 dark:text-zinc-300">
                      {summaryMetrics.nonCreditRatio}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="text-[10px] text-slate-400 pt-2.5 border-t border-slate-100 dark:border-zinc-800">
            * 风控计入口径（仅报名后成功交易）：贷记卡 = 贷记卡 + 信用卡分期；非贷记卡 = 借记卡 + 花呗分期 + 其他
          </div>
        </div>

        {/* 右卡：退款统计（3 栅格） */}
        <div className="lg:col-span-3 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold text-rose-700 dark:text-rose-400">
            退款统计
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-xs text-slate-400 block mb-0.5">退款金额</span>
              <span className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 tracking-tight">
                ¥ {summaryMetrics.refundAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xs text-slate-400 block mb-0.5">退款笔数</span>
              <span className="text-lg font-bold font-mono text-rose-700 dark:text-rose-300">
                {summaryMetrics.refundCount} <span className="text-xs font-normal text-slate-500">笔</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. 国通-GY交易明细列表（22 个业务字段严格对齐，批量导出移至表格顶栏右侧） */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        {/* 表格顶栏信息与批量导出按钮 */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-white">
              交易明细记录
            </span>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
              共 {totalItems} 条
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              通道：<strong className="text-slate-700 dark:text-zinc-200">国通-GY</strong>
            </span>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer active:scale-95"
            >
              <Download size={13} />
              <span>
                批量导出
                {selectedIds.length > 0 ? ` (已选 ${selectedIds.length} 条)` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* 1.1 数据表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50/90 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800 select-none">
              <tr>
                {/* 勾选框 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={(e) => handleToggleSelectAll(e.target.checked)}
                    className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-zinc-600 cursor-pointer"
                  />
                </th>
                <th className="px-3 py-3.5 whitespace-nowrap text-center">序号</th>
                {/* 1. 商户名称 */}
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[200px]">商户名称</th>
                {/* 2. 经营名称 */}
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[190px]">经营名称</th>
                {/* 3. 商户性质 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">商户性质</th>
                {/* 是否报名 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">是否报名</th>
                {/* 报名阶段 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">报名阶段</th>
                {/* 4. 聚合商户号 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                {/* 4. 三方商户号 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">三方商户号</th>
                {/* 5. 交易来源 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易来源</th>
                {/* 6. 设备类型 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">设备类型</th>
                {/* 7. 设备SN */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">设备SN</th>
                {/* 8. 交易状态 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易状态</th>
                {/* 9. 交易创建时间 */}
                <th className="px-4 py-3.5 whitespace-nowrap">交易创建时间</th>
                {/* 10. 交易完成时间 */}
                <th className="px-4 py-3.5 whitespace-nowrap">交易完成时间</th>
                {/* 11. 交易金额 */}
                <th className="px-4 py-3.5 whitespace-nowrap text-right">交易金额(元)</th>
                {/* 12. 交易费率 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">费率(%)</th>
                {/* 13. 手续费 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-right">手续费(元)</th>
                {/* 14. 订单号 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">订单号</th>
                {/* 15. 三方订单号 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">三方订单号</th>
                {/* 16. 支付渠道订单号 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">支付渠道订单号</th>
                {/* 17. 消费者标识 */}
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">消费者标识</th>
                {/* 18. 交易类型 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易类型</th>
                {/* 19. 交易方式 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易方式</th>
                {/* 20. 交易途径 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">交易途径</th>
                {/* 21. 资金来源 */}
                <th className="px-4 py-3.5 whitespace-nowrap text-center">资金来源</th>
                {/* 22. 支付通道 */}
                <th className="px-3.5 py-3.5 whitespace-nowrap text-center">支付通道</th>
                {/* 23. 操作列 */}
                <th className="px-4 py-3.5 whitespace-nowrap text-right sticky right-0 bg-slate-50 dark:bg-zinc-800/90 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={28} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileSpreadsheet size={32} className="text-slate-300 dark:text-zinc-600 stroke-1" />
                      <span>未查询到匹配的国通-GY交易明细记录</span>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="text-xs text-primary-600 hover:underline mt-1"
                      >
                        清空筛选条件重试
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, index) => {
                  const isChecked = selectedIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/50 transition-colors ${
                        isChecked ? 'bg-primary-50/20 dark:bg-primary-950/10' : ''
                      }`}
                    >
                      {/* 多选勾选 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelectOne(item.id)}
                          className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-zinc-600 cursor-pointer"
                        />
                      </td>

                      {/* 序号 */}
                      <td className="px-3 py-3 text-center whitespace-nowrap font-mono text-slate-400">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>

                      {/* 1. 商户名称 */}
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        {item.merchantName}
                      </td>

                      {/* 2. 经营名称 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operatingName}
                      </td>

                      {/* 3. 商户性质 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.merchantNature === '企业'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : item.merchantNature === '个体户'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          {item.merchantNature}
                        </span>
                      </td>

                      {/* 是否报名 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.registrationStatus === '已报名'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-50 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.registrationStatus === '已报名'
                                ? 'bg-emerald-500'
                                : 'bg-slate-400 dark:bg-zinc-500'
                            }`}
                          />
                          {item.registrationStatus}
                        </span>
                      </td>

                      {/* 报名阶段（仅显示：报名后 / 报名前） */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.registrationStage === '报名后'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                          }`}
                        >
                          {item.registrationStage}
                        </span>
                      </td>

                      {/* 4. 聚合商户号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      {/* 4. 三方商户号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.thirdPartyMerchantNo}
                      </td>

                      {/* 5. 交易来源 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {item.txnSource}
                        </span>
                      </td>

                      {/* 6. 设备类型 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.deviceType}
                      </td>

                      {/* 7. 设备SN */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.deviceSn}
                      </td>

                      {/* 8. 交易状态 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                            item.txnStatus === '支付成功'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : item.txnStatus === '支付中'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                              : item.txnStatus === '支付超时'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {item.txnStatus}
                        </span>
                      </td>

                      {/* 9. 交易创建时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.createdAt}
                      </td>

                      {/* 10. 交易完成时间 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.completedAt}
                      </td>

                      {/* 11. 交易金额 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                        ¥ {item.amount.toFixed(2)}
                      </td>

                      {/* 12. 交易费率 */}
                      <td className="px-3.5 py-3 text-right whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.rate.toFixed(2)}%
                      </td>

                      {/* 13. 手续费 */}
                      <td className="px-3.5 py-3 text-right whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        ¥ {item.fee.toFixed(2)}
                      </td>

                      {/* 14. 订单号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.orderNo}
                      </td>

                      {/* 15. 三方订单号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.thirdPartyOrderNo}
                      </td>

                      {/* 16. 支付渠道订单号 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.channelOrderNo}
                      </td>

                      {/* 17. 消费者标识 */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-600 dark:text-zinc-400">
                        {item.consumerId}
                      </td>

                      {/* 18. 交易类型 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.txnType === '退款'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {item.txnType}
                        </span>
                      </td>

                      {/* 19. 交易方式 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.payMethod}
                      </td>

                      {/* 20. 交易途径 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.payRoute}
                      </td>

                      {/* 21. 资金来源 */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.fundSource === '贷记卡' || item.fundSource === '信用卡分期'
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                              : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {item.fundSource}
                        </span>
                      </td>

                      {/* 22. 支付通道 */}
                      <td className="px-3.5 py-3 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {item.channel}
                        </span>
                      </td>

                      {/* 23. 操作列（详情、更新订单状态） */}
                      <td className="px-4 py-3 whitespace-nowrap text-right sticky right-0 bg-white dark:bg-zinc-900 z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => openDetail(item)}
                            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-semibold cursor-pointer hover:underline"
                          >
                            详情
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(item)}
                            className="text-slate-600 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 font-semibold cursor-pointer hover:underline"
                          >
                            更新订单状态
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

        {/* 分页组件（支持 10、20、50、100、500 可选，支持跳页） */}
        {totalItems > 0 && (
          <div className="p-3.5 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              显示第 {(currentPage - 1) * pageSize + 1} 至 {Math.min(currentPage * pageSize, totalItems)} 条，共 {totalItems} 条记录
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(totalItems / pageSize)}
              onPageChange={(page) => setCurrentPage(page)}
              pageSize={pageSize}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
              totalItems={totalItems}
              pageSizeOptions={[10, 20, 50, 100, 500]}
            />
          </div>
        )}
      </div>

      {/* 订单详情弹窗 (MD3 弹窗) */}
      {isDetailOpen && detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* 弹窗头部 */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  交易订单详细信息
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  订单号：{detailItem.orderNo}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetail}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗主体内容 */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* 分组 1：商户与设备信息 */}
              <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-3.5 space-y-2 border border-slate-100 dark:border-zinc-800">
                <span className="font-bold text-slate-800 dark:text-white block">
                  商户与设备属性
                </span>
                <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-zinc-300">
                  <div>商户名称：<strong className="text-slate-900 dark:text-white">{detailItem.merchantName}</strong></div>
                  <div>经营名称：<strong className="text-slate-900 dark:text-white">{detailItem.operatingName}</strong></div>
                  <div>商户性质：<span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.merchantNature}</span></div>
                  <div>是否报名：<span className={`font-semibold ${detailItem.registrationStatus === '已报名' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{detailItem.registrationStatus}</span></div>
                  <div>
                    报名阶段：
                    <span
                      className={`font-semibold ${
                        detailItem.registrationStage === '报名后'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      {detailItem.registrationStage}
                    </span>
                  </div>
                  <div>报名成功日：<span className="font-mono">{detailItem.signUpSuccessDate || '—'}</span></div>
                  <div>聚合商户号：<span className="font-mono">{detailItem.aggregateMerchantNo}</span></div>
                  <div>三方商户号：<span className="font-mono">{detailItem.thirdPartyMerchantNo}</span></div>
                  <div>交易来源：<span>{detailItem.txnSource}</span></div>
                  <div>设备类型：<span>{detailItem.deviceType}</span></div>
                  <div>设备SN：<span className="font-mono">{detailItem.deviceSn}</span></div>
                  <div>支付通道：<span className="font-semibold text-blue-600">{detailItem.channel}</span></div>
                </div>
              </div>

              {/* 分组 2：交易金额与费率 */}
              <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-3.5 space-y-2 border border-slate-100 dark:border-zinc-800">
                <span className="font-bold text-slate-800 dark:text-white block">
                  金额与费率
                </span>
                <div className="grid grid-cols-3 gap-2 text-slate-600 dark:text-zinc-300">
                  <div>
                    交易金额：
                    <span className="text-base font-bold font-mono text-emerald-600 block mt-0.5">
                      ¥ {detailItem.amount.toFixed(2)}
                    </span>
                  </div>
                  <div>
                    交易费率：
                    <span className="text-sm font-semibold font-mono text-slate-900 dark:text-white block mt-0.5">
                      {detailItem.rate.toFixed(2)}%
                    </span>
                  </div>
                  <div>
                    手续费：
                    <span className="text-sm font-semibold font-mono text-slate-900 dark:text-white block mt-0.5">
                      ¥ {detailItem.fee.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 分组 3：交易状态与通道标识 */}
              <div className="bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl p-3.5 space-y-2 border border-slate-100 dark:border-zinc-800">
                <span className="font-bold text-slate-800 dark:text-white block">
                  交易状态与通道标识
                </span>
                <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-zinc-300">
                  <div>交易状态：<span className="font-semibold">{detailItem.txnStatus}</span></div>
                  <div>交易类型：<span>{detailItem.txnType}</span></div>
                  <div>交易方式：<span>{detailItem.payMethod}</span></div>
                  <div>交易途径：<span>{detailItem.payRoute}</span></div>
                  <div>资金来源：<strong className="text-indigo-600">{detailItem.fundSource}</strong></div>
                  <div>消费者标识：<span className="font-mono">{detailItem.consumerId}</span></div>
                  <div>创建时间：<span className="font-mono">{detailItem.createdAt}</span></div>
                  <div>完成时间：<span className="font-mono">{detailItem.completedAt}</span></div>
                  <div className="col-span-2">三方订单号：<span className="font-mono">{detailItem.thirdPartyOrderNo}</span></div>
                  <div className="col-span-2">渠道订单号：<span className="font-mono">{detailItem.channelOrderNo}</span></div>
                </div>
              </div>
            </div>

            {/* 弹窗底部 */}
            <div className="px-6 py-3 border-t border-slate-100 dark:border-zinc-800 flex justify-end gap-2 bg-slate-50/50 dark:bg-zinc-800/20">
              <button
                type="button"
                onClick={closeDetail}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
