import React from 'react';
import {
  RotateCcw,
  RefreshCw,
  SlidersHorizontal,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  X,
  Building2,
  User,
  Store,
  ChevronRight,
  Download,
} from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import TierMerchantsModal from '../../components/transaction/TierMerchantsModal';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { useGtgyMonitorViewModel } from '../../viewmodels/useGtgyMonitorViewModel';
import { cn } from '../../lib/utils';

export default function TransactionDataMonitorPage() {
  const {
    riskConfig,
    cutoffTime,
    isRefreshing,
    refreshData,
    overviewMetrics,
    trendDays,
    setTrendDays,
    trendData,
    trendAnalysis,
    distributionTiers,
    txnTypeSummary,
    merchantNatureSummary,
    isBalanced,
    // 重点商户榜单与分页、导出
    rankingTab,
    setRankingTab,
    currentRankingList,
    paginatedRankingList,
    rankingPage,
    setRankingPage,
    rankingPageSize,
    setRankingPageSize,
    handleExportRankingExcel,
    handleJumpToMerchantDetail,
    // 分档商户明细弹窗与导出
    selectedTierForModal,
    openTierModal,
    closeTierModal,
    handleExportTierExcel,
    // 阈值弹窗
    isConfigModalOpen,
    openConfigModal,
    closeConfigModal,
    tempWarningRate,
    setTempWarningRate,
    tempDisposalRate,
    setTempDisposalRate,
    tempRedLineRate,
    setTempRedLineRate,
    handleSaveRiskConfig,
    resetRiskConfig,
  } = useGtgyMonitorViewModel();

  return (
    <div className="space-y-4 pb-14 text-slate-800 dark:text-zinc-200">
      {/* ─── 0. 顶部紧凑状态条（无页面大标题，节约纵向空间） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 px-4 py-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* 左侧：通道与更新口径胶囊 */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-900/50">
            通道: 国通-GY
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 font-medium text-[11px]">
            大盘概览/分布: 每小时更新
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 font-medium text-[11px]">
            商户榜单: 每日归档更新
          </span>
        </div>

        {/* 右侧：截止时间、立即刷新与阈值设置 */}
        <div className="flex items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-800/60 px-3 py-1 rounded-xl border border-slate-200/60 dark:border-zinc-700/60">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>数据截止: <strong className="font-mono text-slate-800 dark:text-zinc-200">{cutoffTime}</strong></span>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 font-semibold cursor-pointer transition-colors active:scale-95 disabled:opacity-60"
            title="刷新数据"
          >
            <RefreshCw size={13} className={cn(isRefreshing && 'animate-spin text-primary-500')} />
            <span>刷新</span>
          </button>

          <button
            type="button"
            onClick={openConfigModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-100 font-semibold cursor-pointer transition-colors shadow-xs"
          >
            <SlidersHorizontal size={13} />
            <span>阈值配置</span>
          </button>
        </div>
      </div>

      {/* ─── 1. 板块一：大盘概览 (6 项核心 KPI 卡片 + 业务状态胶囊) ─── */}
      <div className="space-y-3">
        {/* 层级说明条 */}
        <div className="flex items-center justify-between text-xs px-1 text-slate-500 dark:text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-zinc-200">谷雨计划大盘核心指标</span>
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">
              * 数据监控看板基于商户已报名成功谷雨计划后交易汇总和计算。
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            统计口径：仅统计已报名成功商户生效交易，全量累加不滚动
          </div>
        </div>

        {/* 6 项核心指标网格 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* 卡片 1：累计交易总额 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              累计交易总额
            </span>
            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
              ¥ {overviewMetrics.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
              <span>总交易笔数</span>
              <span className="font-mono font-semibold text-slate-700 dark:text-zinc-300">
                {overviewMetrics.totalCount.toLocaleString()} 笔
              </span>
            </div>
          </div>

          {/* 卡片 2：累计贷记卡金额 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              累计贷记卡金额
            </span>
            <div className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 tracking-tight">
              ¥ {overviewMetrics.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
            </div>
            <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between">
              <span>判据口径</span>
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                仅限绑定银行贷记卡
              </span>
            </div>
          </div>

          {/* 卡片 3：当前贷记卡占比 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              当前贷记卡占比
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className={cn(
                  'text-2xl font-black font-mono tracking-tight',
                  overviewMetrics.creditRatio >= riskConfig.redLineRate
                    ? 'text-rose-600'
                    : overviewMetrics.creditRatio >= riskConfig.disposalRate
                    ? 'text-orange-600'
                    : overviewMetrics.creditRatio >= riskConfig.warningRate
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                )}
              >
                {overviewMetrics.creditRatio}%
              </span>
              <span className="text-[11px] text-slate-400">
                红线: {riskConfig.redLineRate}%
              </span>
            </div>
            {/* 迷你进度条 */}
            <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all duration-500',
                  overviewMetrics.creditRatio >= riskConfig.redLineRate
                    ? 'bg-rose-500'
                    : overviewMetrics.creditRatio >= riskConfig.disposalRate
                    ? 'bg-orange-500'
                    : overviewMetrics.creditRatio >= riskConfig.warningRate
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                )}
                style={{ width: `${Math.min(100, (overviewMetrics.creditRatio / riskConfig.redLineRate) * 100)}%` }}
              />
            </div>
          </div>

          {/* 卡片 4：距红线余量 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              距红线余量
            </span>
            <div className="flex items-baseline gap-1.5">
              <span
                className={cn(
                  'text-xl font-bold font-mono tracking-tight',
                  overviewMetrics.marginToRedLine > 0 ? 'text-emerald-600' : 'text-rose-600'
                )}
              >
                {overviewMetrics.marginToRedLine > 0 ? `+${overviewMetrics.marginToRedLine}%` : `${overviewMetrics.marginToRedLine}%`}
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded">
                安全
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 truncate" title={`还可容纳贷记卡交易约 ¥${overviewMetrics.safeCreditCapacity.toLocaleString()}`}>
              容纳量: <span className="font-mono text-slate-700 dark:text-zinc-300">¥{(overviewMetrics.safeCreditCapacity / 10000).toFixed(1)}万</span>
            </div>
          </div>

          {/* 卡片 5：处于处置中商户数 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              处于处置中商户
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-rose-600 tracking-tight">
                {overviewMetrics.disposalMerchantCount}
              </span>
              <span className="text-xs text-slate-500">户</span>
              <span className="text-[10px] text-rose-600 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.2 rounded font-medium">
                占比≥{riskConfig.disposalRate}%
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 truncate">
              限制贷记卡 / 待审核
            </div>
          </div>

          {/* 卡片 6：近 7 天新增受限商户数 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
              近 7 天新增受限
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold font-mono text-orange-600 tracking-tight">
                {overviewMetrics.recent7DaysRestrictedCount}
              </span>
              <span className="text-xs text-slate-500">户</span>
            </div>
            <div className="mt-2 text-[11px] text-slate-400 truncate" title={overviewMetrics.recent7DaysChangeText}>
              {overviewMetrics.recent7DaysChangeText}
            </div>
          </div>
        </div>

        {/* 商户业务状态与风控状态胶囊条 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* 业务状态 */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-zinc-400">商户准入监控状态:</span>
            <div className="flex items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium border border-emerald-200/80 dark:border-emerald-800/60">
                已报名成功 <strong className="font-mono">{overviewMetrics.businessStatusCounts.signUpSuccess}</strong> 户
              </span>
              <span className="text-[11px] text-slate-400">
                （仅纳管并监控已报名成功商户）
              </span>
            </div>
          </div>

          {/* 风控状态 */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-zinc-400">商户风控状态:</span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                正常 <strong className="font-mono">{overviewMetrics.riskStatusCounts.normal}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                受限 <strong className="font-mono">{overviewMetrics.riskStatusCounts.restricted}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold">
                处置中 <strong className="font-mono">{overviewMetrics.riskStatusCounts.inDisposal}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                待恢复 <strong className="font-mono">{overviewMetrics.riskStatusCounts.pendingRecovery}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 2. 板块二与板块三：占比趋势折线图 & 四档位商户分布（并排栅格） ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 板块二：占比趋势图（占 7 列） */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  贷记卡占比按日走势
                </span>
                <span className="text-[11px] text-slate-400">
                  (标出预警线、处置线、红线)
                </span>
              </div>

              {/* 天数切换 */}
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setTrendDays(15)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-colors cursor-pointer',
                    trendDays === 15
                      ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                  )}
                >
                  近15天
                </button>
                <button
                  type="button"
                  onClick={() => setTrendDays(30)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-colors cursor-pointer',
                    trendDays === 30
                      ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                  )}
                >
                  近30天
                </button>
              </div>
            </div>

            {/* 图表容器 */}
            <div className="h-[240px] w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="creditRatioGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickLine={false} />
                  <YAxis
                    domain={[35, 65]}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(val) => `${val}%`}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900/90 text-white p-2.5 rounded-xl text-xs backdrop-blur shadow-lg space-y-1">
                            <div className="font-bold border-b border-white/10 pb-1">{data.date} 走势明细</div>
                            <div>当日贷记卡占比: <strong className="text-blue-400 font-mono">{data.creditRatio}%</strong></div>
                            <div>累计综合占比: <strong className="text-emerald-400 font-mono">{data.cumulativeRatio}%</strong></div>
                            <div>当日交易额: ¥{data.totalAmount.toLocaleString()}</div>
                            <div>贷记卡: ¥{data.creditAmount.toLocaleString()} ｜ 非贷记卡: ¥{data.nonCreditAmount.toLocaleString()}</div>
                            <div>活跃商户: {data.merchantActiveCount} 户</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* 3 条基准参考线 */}
                  <ReferenceLine
                    y={riskConfig.redLineRate}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                    label={{
                      value: `考核红线 ${riskConfig.redLineRate}%`,
                      fill: '#ef4444',
                      fontSize: 10,
                      position: 'top',
                    }}
                  />
                  <ReferenceLine
                    y={riskConfig.disposalRate}
                    stroke="#f97316"
                    strokeDasharray="3 3"
                    label={{
                      value: `处置线 ${riskConfig.disposalRate}%`,
                      fill: '#f97316',
                      fontSize: 10,
                      position: 'top',
                    }}
                  />
                  <ReferenceLine
                    y={riskConfig.warningRate}
                    stroke="#eab308"
                    strokeDasharray="2 2"
                    label={{
                      value: `预警线 ${riskConfig.warningRate}%`,
                      fill: '#eab308',
                      fontSize: 10,
                      position: 'top',
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="creditRatio"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#creditRatioGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 走势研判结论条 */}
          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl px-3 py-2 text-xs text-slate-600 dark:text-zinc-300 border border-slate-100 dark:border-zinc-800 flex items-center gap-2">
            <TrendingUp size={14} className="text-primary-500 shrink-0" />
            <span>{trendAnalysis}</span>
          </div>
        </div>

        {/* 板块三：商户分布（占 5 列，4 档位动态计算） */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-white">
                商户按占比分档分布
              </span>
              <span className="text-[11px] text-slate-400">
                (阈值联动自适应)
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              共 162 户
            </span>
          </div>

          {/* 4 档位列表 */}
          <div className="space-y-2.5">
            {distributionTiers.map((tier) => {
              const isClickable = tier.id !== 'safe';

              return (
                <div
                  key={tier.id}
                  onClick={() => isClickable && openTierModal(tier)}
                  className={cn(
                    'p-3 rounded-xl border transition-all text-xs',
                    isClickable
                      ? 'cursor-pointer hover:shadow-md hover:scale-[1.008]'
                      : '',
                    tier.colorTheme === 'emerald' &&
                      'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/70 dark:border-emerald-800/40',
                    tier.colorTheme === 'amber' &&
                      'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/40 hover:border-amber-400 dark:hover:border-amber-600',
                    tier.colorTheme === 'orange' &&
                      'bg-orange-50/40 dark:bg-orange-950/20 border-orange-200/70 dark:border-orange-800/40 hover:border-orange-400 dark:hover:border-orange-600',
                    tier.colorTheme === 'rose' &&
                      'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200/70 dark:border-rose-800/40 hover:border-rose-400 dark:hover:border-rose-600'
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full',
                          tier.colorTheme === 'emerald' && 'bg-emerald-500',
                          tier.colorTheme === 'amber' && 'bg-amber-500',
                          tier.colorTheme === 'orange' && 'bg-orange-500',
                          tier.colorTheme === 'rose' && 'bg-rose-500'
                        )}
                      />
                      <span className="text-slate-800 dark:text-white">{tier.name}</span>
                      <span
                        className={cn(
                          'px-1.5 py-0.2 rounded text-[10px] font-semibold',
                          tier.colorTheme === 'emerald' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
                          tier.colorTheme === 'amber' && 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
                          tier.colorTheme === 'orange' && 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
                          tier.colorTheme === 'rose' && 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                        )}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <div className="font-mono text-slate-700 dark:text-zinc-200">
                      <strong>{tier.merchantCount}</strong> 户
                      <span className="text-slate-400 ml-1">({tier.merchantRatio}%)</span>
                    </div>
                  </div>

                  {/* 交易金额与占比 */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1">
                    <span>
                      交易额: <strong className="font-mono text-slate-800 dark:text-zinc-200">¥{(tier.totalAmount / 10000).toFixed(1)}万</strong>
                    </span>
                    <span>金额占比: <strong className="font-mono">{tier.amountRatio}%</strong></span>
                  </div>

                  {/* 规则动作与查看明细按钮 */}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/40 dark:border-zinc-700/40 mt-1.5 text-[11px]">
                    <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                      动作: {tier.ruleDesc}
                    </div>
                    {isClickable && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openTierModal(tier);
                        }}
                        className="inline-flex items-center gap-0.5 font-semibold text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 cursor-pointer hover:underline shrink-0 text-[11px]"
                      >
                        <span>查看商户明细</span>
                        <ChevronRight size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ─── 3. 板块四：结构汇总 (双维度汇总表，同屏并列，严密平账) ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-white">
              交易结构双维度汇总表
            </span>
            {isBalanced ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 size={12} />
                <span>双维度合计 100% 平账对齐</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700">
                <AlertTriangle size={12} />
                <span>数据校验未对平</span>
              </span>
            )}
          </div>
        </div>

        {/* 双维度左右平铺 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 维度一：按交易类型 */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
              <span>维度一：按交易类型汇总</span>
              <span className="text-[11px] text-slate-400 font-normal">借记卡、贷记卡、花呗分期、信用卡分期、其他</span>
            </div>
            <div className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">交易类型</th>
                    <th className="px-3 py-2 text-right font-medium">笔数</th>
                    <th className="px-3 py-2 text-right font-medium">笔数占比</th>
                    <th className="px-3 py-2 text-right font-medium">交易金额(元)</th>
                    <th className="px-3 py-2 text-right font-medium">金额占比</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {txnTypeSummary.map((item) => (
                    <tr key={item.type} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-zinc-200">
                        {item.type}
                        {item.isCredit && (
                          <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            贷记
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">
                        {item.count.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-500">
                        {item.countRatio}%
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ¥{item.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">
                        {item.amountRatio}%
                      </td>
                    </tr>
                  ))}
                  {/* 合计行 */}
                  <tr className="bg-slate-50/90 dark:bg-zinc-800/80 font-bold border-t-2 border-slate-200 dark:border-zinc-700">
                    <td className="px-3 py-2 text-slate-900 dark:text-white">合计</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      {txnTypeSummary.reduce((s, it) => s + it.count, 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">100.0%</td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      ¥{txnTypeSummary.reduce((s, it) => s + it.amount, 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">100.0%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 维度二：按商户性质 */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
              <span>维度二：按商户性质汇总</span>
              <span className="text-[11px] text-slate-400 font-normal">个人商户、个体工商户、执照企业类商户</span>
            </div>
            <div className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">商户性质</th>
                    <th className="px-3 py-2 text-right font-medium">商户数</th>
                    <th className="px-3 py-2 text-right font-medium">累计交易额(元)</th>
                    <th className="px-3 py-2 text-right font-medium">交易额占比</th>
                    <th className="px-3 py-2 text-right font-medium">贷记卡金额(元)</th>
                    <th className="px-3 py-2 text-right font-medium">贷记卡占比</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {merchantNatureSummary.map((item) => (
                    <tr key={item.nature} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-zinc-200">
                        {item.nature}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">
                        {item.merchantCount} 户
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                        ¥{item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-500">
                        {item.amountRatio}%
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">
                        ¥{item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {item.creditRatio}%
                      </td>
                    </tr>
                  ))}
                  {/* 合计行 */}
                  <tr className="bg-slate-50/90 dark:bg-zinc-800/80 font-bold border-t-2 border-slate-200 dark:border-zinc-700">
                    <td className="px-3 py-2 text-slate-900 dark:text-white">合计</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      {merchantNatureSummary.reduce((s, it) => s + it.merchantCount, 0)} 户
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      ¥{merchantNatureSummary.reduce((s, it) => s + it.totalAmount, 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">100.0%</td>
                    <td className="px-3 py-2 text-right font-mono text-indigo-600 dark:text-indigo-400">
                      ¥{merchantNatureSummary.reduce((s, it) => s + it.creditAmount, 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      {(
                        (merchantNatureSummary.reduce((s, it) => s + it.creditAmount, 0) /
                          merchantNatureSummary.reduce((s, it) => s + it.totalAmount, 0)) *
                        100
                      ).toFixed(2)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 4. 板块五：明细下钻与商户排行（占比最高榜 Top 100 vs 交易额最高榜 Top 100） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-white">
              重点商户监控榜单 (Top 100)
            </span>
            <span className="text-[11px] text-slate-400">
              仅统计报名成功后交易，点击「查看明细」可下钻至国通-GY交易明细
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* 榜单切换 */}
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRankingTab('creditRatio')}
                className={cn(
                  'px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5',
                  rankingTab === 'creditRatio'
                    ? 'bg-white dark:bg-zinc-700 text-rose-600 dark:text-rose-400 shadow-2xs'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                )}
              >
                <AlertTriangle size={13} />
                <span>贷记卡占比最高榜 (高危预警)</span>
              </button>
              <button
                type="button"
                onClick={() => setRankingTab('volume')}
                className={cn(
                  'px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5',
                  rankingTab === 'volume'
                    ? 'bg-white dark:bg-zinc-700 text-primary-600 dark:text-primary-400 shadow-2xs'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                )}
              >
                <TrendingUp size={13} />
                <span>累计交易额最高榜 (大盘主力)</span>
              </button>
            </div>

            {/* 导出榜单数据按钮 */}
            <button
              type="button"
              onClick={() => handleExportRankingExcel()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs transition-colors cursor-pointer shadow-xs active:scale-95"
            >
              <Download size={13} />
              <span>导出{rankingTab === 'creditRatio' ? '占比' : '交易额'}榜单 (100条)</span>
            </button>
          </div>
        </div>

        {/* 榜单表格（商户名称、经营名称、聚合商户号拆分，增加业务员、分公司、运营中心、集团） */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 select-none">
              <tr>
                <th className="px-3.5 py-3 text-center w-12 font-medium whitespace-nowrap">排名</th>
                <th className="px-4 py-3 font-medium min-w-[170px] whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3 font-medium min-w-[170px] whitespace-nowrap">经营名称</th>
                <th className="px-3.5 py-3 font-medium min-w-[130px] whitespace-nowrap font-mono">聚合商户号</th>
                <th className="px-3 py-3 text-center font-medium min-w-[80px] whitespace-nowrap">商户性质</th>
                <th className="px-3.5 py-3 font-medium min-w-[90px] whitespace-nowrap">所属业务员</th>
                <th className="px-3.5 py-3 font-medium min-w-[100px] whitespace-nowrap">所属分公司</th>
                <th className="px-3.5 py-3 font-medium min-w-[100px] whitespace-nowrap">所属运营中心</th>
                <th className="px-3.5 py-3 font-medium min-w-[130px] whitespace-nowrap">所属集团</th>
                <th className="px-4 py-3 text-right font-medium min-w-[115px] whitespace-nowrap">累计交易额(元)</th>
                <th className="px-4 py-3 text-right font-medium min-w-[115px] whitespace-nowrap">贷记卡金额(元)</th>
                <th className="px-4 py-3 text-right font-medium min-w-[95px] whitespace-nowrap">贷记卡占比</th>
                <th className="px-3.5 py-3 text-center font-medium min-w-[90px] whitespace-nowrap">业务状态</th>
                <th className="px-3.5 py-3 text-center font-medium min-w-[85px] whitespace-nowrap">风控状态</th>
                <th className="px-4 py-3 font-medium min-w-[180px] whitespace-nowrap">风控执行动作 / 稀释建议</th>
                <th className="px-4 py-3 text-right font-medium min-w-[85px] whitespace-nowrap sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedRankingList.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  {/* 1. 排名 */}
                  <td className="px-3.5 py-3 text-center whitespace-nowrap font-mono font-bold">
                    <span
                      className={cn(
                        'inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px]',
                        item.rank === 1
                          ? 'bg-rose-500 text-white'
                          : item.rank === 2
                          ? 'bg-orange-500 text-white'
                          : item.rank === 3
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                      )}
                    >
                      {item.rank}
                    </span>
                  </td>

                  {/* 2. 商户名称 */}
                  <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                    {item.merchantName}
                  </td>

                  {/* 3. 经营名称 */}
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                    {item.operatingName}
                  </td>

                  {/* 4. 聚合商户号 */}
                  <td className="px-3.5 py-3 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                    {item.aggregateMerchantNo}
                  </td>

                  {/* 5. 商户性质 */}
                  <td className="px-3 py-3 text-center whitespace-nowrap">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[11px] font-semibold border',
                        item.merchantNature === '企业'
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/50'
                          : item.merchantNature === '个体户'
                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50'
                      )}
                    >
                      {item.merchantNature}
                    </span>
                  </td>

                  {/* 6. 所属业务员 */}
                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.salespersonName || '—'}
                  </td>

                  {/* 7. 所属分公司 */}
                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.branchCompany || '—'}
                  </td>

                  {/* 8. 所属运营中心 */}
                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.operationCenter || '—'}
                  </td>

                  {/* 9. 所属集团 */}
                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.groupName || '—'}
                  </td>

                  {/* 10. 累计交易额 */}
                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                    ¥{item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </td>

                  {/* 11. 贷记卡金额 */}
                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono text-indigo-600 dark:text-indigo-400">
                    ¥{item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </td>

                  {/* 12. 贷记卡占比 */}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span
                      className={cn(
                        'font-mono font-bold text-xs px-2 py-0.5 rounded-full',
                        item.creditRatio >= riskConfig.redLineRate
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : item.creditRatio >= riskConfig.disposalRate
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                          : item.creditRatio >= riskConfig.warningRate
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      )}
                    >
                      {item.creditRatio}%
                    </span>
                  </td>

                  {/* 13. 业务状态 */}
                  <td className="px-3.5 py-3 text-center whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {item.businessStatus}
                    </span>
                  </td>

                  {/* 14. 风控状态 */}
                  <td className="px-3.5 py-3 text-center whitespace-nowrap">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded text-[11px] font-semibold',
                        item.riskStatus === '处置中'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : item.riskStatus === '受限'
                          ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                          : item.riskStatus === '待恢复'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      )}
                    >
                      {item.riskStatus}
                    </span>
                  </td>

                  {/* 15. 风控执行动作 / 稀释建议 */}
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300 text-[11px]">
                    <div>{item.actionTaken || '正常'}</div>
                    {item.dilutionNeeded > 0 && (
                      <div className="text-rose-600 text-[10px]">
                        需补充非贷记卡约 ¥{item.dilutionNeeded.toLocaleString()} 稀释至红线
                      </div>
                    )}
                  </td>

                  {/* 16. 操作：下钻跳转明细表 */}
                  <td className="px-4 py-3 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-zinc-900 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">
                    <button
                      type="button"
                      onClick={() => handleJumpToMerchantDetail(item.aggregateMerchantNo)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <span>查看明细</span>
                      <ArrowRight size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 底部分页与单页条数切换（支持 10/20/50 条） */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-zinc-400">
            显示第 {(rankingPage - 1) * rankingPageSize + 1} 至{' '}
            {Math.min(rankingPage * rankingPageSize, currentRankingList.length)} 条，共{' '}
            <span className="font-semibold text-slate-900 dark:text-white font-mono">
              {currentRankingList.length}
            </span>{' '}
            名重点商户
          </div>
          <Pagination
            totalItems={currentRankingList.length}
            pageSize={rankingPageSize}
            currentPage={rankingPage}
            onPageChange={setRankingPage}
            onPageSizeChange={(newSize) => {
              setRankingPageSize(newSize);
              setRankingPage(1);
            }}
            pageSizeOptions={[10, 20, 50]}
          />
        </div>
      </div>

      {/* ─── 5. 7.10 阈值配置与动态模拟弹窗 ─── */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  7.10 通道风控阈值配置
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  国通-GY 通道动态判定参数（修改后分档自动联动）
                </p>
              </div>
              <button
                type="button"
                onClick={closeConfigModal}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* 预警线 */}
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <label className="text-amber-700 dark:text-amber-400">商户预警线 (%)</label>
                  <span className="font-mono">{tempWarningRate}%</span>
                </div>
                <input
                  type="number"
                  min={30}
                  max={55}
                  value={tempWarningRate}
                  onChange={(e) => setTempWarningRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  达到预警线但未到处置线，后台和展业端提示业务员关注。
                </span>
              </div>

              {/* 处置线 */}
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <label className="text-orange-700 dark:text-orange-400">商户处置线 (%)</label>
                  <span className="font-mono">{tempDisposalRate}%</span>
                </div>
                <input
                  type="number"
                  min={40}
                  max={60}
                  value={tempDisposalRate}
                  onChange={(e) => setTempDisposalRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  达到处置线，系统转入重点防范或转人工复核。
                </span>
              </div>

              {/* 红线 */}
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <label className="text-rose-700 dark:text-rose-400">服务商考核红线 (%)</label>
                  <span className="font-mono">{tempRedLineRate}%</span>
                </div>
                <input
                  type="number"
                  min={50}
                  max={70}
                  value={tempRedLineRate}
                  onChange={(e) => setTempRedLineRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  服务商大盘硬红线。商户达到或超过此线，系统自动执行处置（限制贷记卡收款，保留借记卡）。
                </span>
              </div>

              {/* 7.10 规则重点提示 */}
              <div className="bg-slate-50 dark:bg-zinc-800/60 p-3 rounded-xl border border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500 space-y-1">
                <div className="font-semibold text-slate-700 dark:text-zinc-300">
                  7.10 核心准则：
                </div>
                <div>1. 统计口径按金额，分子仅限绑定在支付宝下的银行贷记卡；</div>
                <div>2. 非贷记卡交易永不自动限制，为稀释占比的唯一合法通道；</div>
                <div>3. 每次触发留痕记录，恢复必须走审核流程。</div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-800/20">
              <button
                type="button"
                onClick={resetRiskConfig}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer font-medium"
              >
                <RotateCcw size={12} />
                <span>恢复默认 (50/55/60)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeConfigModal}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSaveRiskConfig}
                  className="px-4 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  应用新阈值
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ─── 6. 分档商户明细弹窗 ─── */}
      {selectedTierForModal && (
        <TierMerchantsModal
          isOpen={!!selectedTierForModal}
          tier={selectedTierForModal}
          onClose={closeTierModal}
          onExport={handleExportTierExcel}
        />
      )}
    </div>
  );
}
