import React from 'react';
import {
  RotateCcw,
  RefreshCw,
  SlidersHorizontal,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Lock,
  X,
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
    updatedAt,
    version,
    canEditConfig,
    cutoffTime,
    isRefreshing,
    refreshData,
    overviewMetrics,
    overallGateLevel,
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
    // 双侧风控线弹窗
    isConfigModalOpen,
    openConfigModal,
    closeConfigModal,
    draftConfig,
    updateDraftField,
    configError,
    handleSaveRiskConfig,
    handleResetRiskConfig,
  } = useGtgyMonitorViewModel();

  const marginPersonal = overviewMetrics.marginToPersonalStop ?? Number((riskConfig.overallPersonalStopRate - overviewMetrics.creditRatio).toFixed(2));

  const gateStatusBadge =
    overallGateLevel === 'all_stop'
      ? {
          label: `全停（≥${riskConfig.overallAllStopRate}%）`,
          dotCls: 'bg-rose-600',
          pillCls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
        }
      : overallGateLevel === 'personal_stop'
      ? {
          label: `停个人（≥${riskConfig.overallPersonalStopRate}%）`,
          dotCls: 'bg-rose-500',
          pillCls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
        }
      : overallGateLevel === 'warning'
      ? {
          label: `大盘预警（≥${riskConfig.overallWarningRate}%）`,
          dotCls: 'bg-amber-500',
          pillCls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
        }
      : {
          label: '大盘运行正常',
          dotCls: 'bg-emerald-500',
          pillCls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
        };

  return (
    <div className="space-y-4 pb-14 text-slate-800 dark:text-zinc-200">
      {/* ─── 0. 单行紧凑顶部控制栏 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 px-4 py-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl font-semibold border',
              gateStatusBadge.pillCls
            )}
          >
            <span className={cn('w-2 h-2 rounded-full', gateStatusBadge.dotCls)} />
            <span>{gateStatusBadge.label}</span>
          </span>
          <span className="text-slate-500 dark:text-zinc-400">
            国通-GY · 近7日已报名商户 · 更新于{' '}
            <strong className="font-mono font-medium text-slate-700 dark:text-zinc-300">
              {cutoffTime}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0">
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
            title={
              canEditConfig
                ? '配置国通-GY 双侧风控阈值'
                : '当前账号未分配阈值编辑权限（btn:monitor:config），仅可查看'
            }
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold cursor-pointer transition-colors shadow-xs',
              canEditConfig
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-100'
                : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700 hover:bg-slate-200/70 dark:hover:bg-zinc-700/60'
            )}
          >
            {canEditConfig ? <SlidersHorizontal size={13} /> : <Lock size={13} />}
            <span>{canEditConfig ? '阈值配置' : '阈值配置（只读）'}</span>
          </button>
        </div>
      </div>

      {/* ─── 1. 5 张核心指标卡片 ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* 卡 1：近 7 日交易总额 (T) */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
            近 7 日交易总额 (T)
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
            ¥ {overviewMetrics.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400">
            总笔数 <span className="font-mono font-medium text-slate-700 dark:text-zinc-300">{overviewMetrics.totalCount.toLocaleString()}</span> · 已报名{' '}
            <span className="font-mono font-medium text-slate-700 dark:text-zinc-300">{overviewMetrics.businessStatusCounts.signUpSuccess}</span> 户
          </div>
        </div>

        {/* 卡 2：近 7 日贷记卡额 (C) */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
            近 7 日贷记卡额 (C)
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
            ¥ {overviewMetrics.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400">
            贷记卡 + 信用卡分期
          </div>
        </div>

        {/* 卡 3：当前贷记卡占比 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
            当前贷记卡占比
          </span>
          <div className="flex items-baseline gap-2">
            <span
              className={cn(
                'text-2xl font-black font-mono tracking-tight',
                overviewMetrics.creditRatio >= riskConfig.overallPersonalStopRate
                  ? 'text-rose-600'
                  : overviewMetrics.creditRatio >= riskConfig.overallWarningRate
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              )}
            >
              {overviewMetrics.creditRatio}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                overviewMetrics.creditRatio >= riskConfig.overallPersonalStopRate
                  ? 'bg-rose-500'
                  : overviewMetrics.creditRatio >= riskConfig.overallWarningRate
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              )}
              style={{
                width: `${Math.min(100, (overviewMetrics.creditRatio / Math.max(1, riskConfig.overallAllStopRate)) * 100)}%`,
              }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            距停个人线({riskConfig.overallPersonalStopRate}%){' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-zinc-300">
              {marginPersonal >= 0 ? `尚余 +${marginPersonal}%` : `已超 ${Math.abs(marginPersonal)}%`}
            </span>
          </div>
        </div>

        {/* 卡 4：剩余可收贷记卡额度 (D) */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
            剩余可收贷记卡额度 (D)
          </span>
          <div
            className={cn(
              'text-xl font-bold font-mono tracking-tight',
              overviewMetrics.remainingCapacityD > 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600'
            )}
            title={`按停个人线 ${riskConfig.overallPersonalStopRate}% 实时现算 D`}
          >
            {overviewMetrics.remainingCapacityD >= 0
              ? `¥ ${(overviewMetrics.remainingCapacityD / 10000).toFixed(2)}万`
              : `-¥ ${(Math.abs(overviewMetrics.remainingCapacityD) / 10000).toFixed(2)}万`}
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            单笔 ≥ {(overviewMetrics.capacityAlertThreshold / 10000).toFixed(1)}万({riskConfig.capacityAlertRatio}%) 立即预警
          </div>
        </div>

        {/* 卡 5：风控商户概况 */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
          <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium block mb-1">
            风控商户概况
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold font-mono text-slate-900 dark:text-white tracking-tight">
              处置中 {overviewMetrics.disposalMerchantCount}
            </span>
            <span className="text-xs text-slate-500">户</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500 dark:text-zinc-400 truncate">
            正常 {overviewMetrics.riskStatusCounts.normal} · 预警关注 {overviewMetrics.riskStatusCounts.warning} · 已解除 {overviewMetrics.riskStatusCounts.released}
          </div>
        </div>
      </div>

      {/* ─── 2. 板块二与板块三：近 7 日大盘占比走势图 & 商户分档分布 ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 板块二：近 7 日大盘占比趋势图（仅保留 3 条大盘控制线，高对比度克制配色） */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                近 7 日大盘贷记卡占比走势
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[11px] font-medium">
                近 7 日滚动
              </span>
            </div>

            {/* 图表上方清晰图例胶囊条（实际占比 + 3 条控制线） */}
            <div className="flex flex-wrap items-center gap-2 mb-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-medium">
                <span className="w-3.5 h-0.5 bg-[#2563eb] rounded-full" />
                <span>实际占比</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-medium">
                <span className="w-3.5 border-t-2 border-dashed border-[#d97706]" />
                <span>预警 {riskConfig.overallWarningRate}%</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-medium">
                <span className="w-3.5 border-t-2 border-dashed border-[#334155] dark:border-slate-400" />
                <span>停个人 {riskConfig.overallPersonalStopRate}%</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-medium">
                <span className="w-3.5 border-t-2 border-dashed border-[#dc2626]" />
                <span>全停 {riskConfig.overallAllStopRate}%</span>
              </span>
            </div>

            <div className="h-[245px] w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 16, right: 48, left: -12, bottom: 4 }}>
                  <defs>
                    <linearGradient id="creditRatioGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickLine={false}
                    padding={{ left: 16, right: 16 }}
                  />
                  <YAxis
                    domain={[42, 70]}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(val) => `${val}%`}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900/95 text-white p-2.5 rounded-xl text-xs backdrop-blur shadow-lg space-y-1">
                            <div className="font-bold border-b border-white/10 pb-1">{data.date} 走势明细</div>
                            <div>当日贷记卡占比: <strong className="text-blue-400 font-mono">{data.creditRatio}%</strong></div>
                            <div>7日滚动综合占比: <strong className="text-emerald-400 font-mono">{data.cumulativeRatio}%</strong></div>
                            <div>当日交易额: ¥{data.totalAmount.toLocaleString()}</div>
                            <div>贷记卡(含分期): ¥{data.creditAmount.toLocaleString()} ｜ 非贷记卡: ¥{data.nonCreditAmount.toLocaleString()}</div>
                            <div>活跃商户: {data.merchantActiveCount} 户</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* 3 条高对比度大盘控制线：全停 #dc2626 / 停个人 #334155 / 预警 #d97706 */}
                  <ReferenceLine
                    y={riskConfig.overallAllStopRate}
                    stroke="#dc2626"
                    strokeDasharray="10 4"
                    label={{
                      value: `${riskConfig.overallAllStopRate}%`,
                      fill: '#dc2626',
                      fontSize: 10,
                      fontWeight: 600,
                      position: 'right',
                    }}
                  />
                  <ReferenceLine
                    y={riskConfig.overallPersonalStopRate}
                    stroke="#334155"
                    strokeDasharray="6 3"
                    label={{
                      value: `${riskConfig.overallPersonalStopRate}%`,
                      fill: '#334155',
                      fontSize: 10,
                      fontWeight: 600,
                      position: 'right',
                    }}
                  />
                  <ReferenceLine
                    y={riskConfig.overallWarningRate}
                    stroke="#d97706"
                    strokeDasharray="3 3"
                    label={{
                      value: `${riskConfig.overallWarningRate}%`,
                      fill: '#d97706',
                      fontSize: 10,
                      fontWeight: 600,
                      position: 'right',
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="creditRatio"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#creditRatioGrad)"
                    dot={{ r: 3.5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: '#1d4ed8', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-800/60 rounded-xl px-3 py-2 text-xs text-slate-600 dark:text-zinc-300 border border-slate-100 dark:border-zinc-800 flex items-center gap-2">
            <TrendingUp size={14} className="text-primary-600 shrink-0" />
            <span>{trendAnalysis}</span>
          </div>
        </div>

        {/* 板块三：商户近7天占比分档分布（克制白底 + 左侧状态色条） */}
        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                商户近7天占比分档分布
              </span>
              <span className="text-[11px] text-slate-400">
                (单户阈值联动)
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">
              共 {overviewMetrics.businessStatusCounts.signUpSuccess} 户
            </span>
          </div>

          <div className="space-y-2.5">
            {distributionTiers.map((tier) => {
              const isClickable = tier.id !== 'safe';

              return (
                <div
                  key={tier.id}
                  onClick={() => isClickable && openTierModal(tier)}
                  className={cn(
                    'p-3 rounded-xl border border-l-4 bg-white dark:bg-zinc-900/80 border-slate-200/80 dark:border-zinc-800 transition-all text-xs',
                    isClickable ? 'cursor-pointer hover:bg-slate-50/80 dark:hover:bg-zinc-800/50 hover:shadow-xs' : '',
                    tier.colorTheme === 'emerald' && 'border-l-emerald-500',
                    tier.colorTheme === 'amber' && 'border-l-amber-500',
                    tier.colorTheme === 'orange' && 'border-l-rose-300',
                    tier.colorTheme === 'rose' && 'border-l-rose-600'
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 font-bold flex-wrap">
                      <span className="text-slate-900 dark:text-white">{tier.name}</span>
                      <span
                        className={cn(
                          'px-1.5 py-0.2 rounded-md text-[10px] font-semibold',
                          tier.colorTheme === 'emerald' && 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
                          tier.colorTheme === 'amber' && 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
                          (tier.colorTheme === 'orange' || tier.colorTheme === 'rose') && 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        )}
                      >
                        {tier.label}
                      </span>
                    </div>
                    <div className="font-mono text-slate-800 dark:text-zinc-200 shrink-0">
                      <strong>{tier.merchantCount}</strong> 户
                      <span className="text-slate-400 ml-1">({tier.merchantRatio}%)</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mb-1">
                    <span>
                      近7天交易额: <strong className="font-mono text-slate-900 dark:text-zinc-200">¥{(tier.totalAmount / 10000).toFixed(1)}万</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <span>金额占比: <strong className="font-mono text-slate-800 dark:text-zinc-200">{tier.amountRatio}%</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-zinc-800 mt-1.5 text-[11px]">
                    <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                      {tier.ruleDesc}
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

      {/* ─── 3. 板块四：结构汇总 (双维度汇总表，严密平账) ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              交易结构双维度汇总表
            </span>
            {isBalanced ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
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
                          <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                            计入贷记
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">
                        {item.count.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-500">
                        {item.countRatio}%
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        ¥{item.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">
                        {item.amountRatio}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/90 dark:bg-zinc-800/80 font-bold border-t-2 border-slate-200 dark:border-zinc-700">
                    <td className="px-3 py-2 text-slate-900 dark:text-white">合计</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      {txnTypeSummary.reduce((s, it) => s + it.count, 0).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">100.0%</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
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
              <span className="text-[11px] text-slate-400 font-normal">个人商户、个体工商户、企业商户</span>
            </div>
            <div className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">商户性质</th>
                    <th className="px-3 py-2 text-right font-medium">商户数</th>
                    <th className="px-3 py-2 text-right font-medium">近7天交易额(元)</th>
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
                      <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900 dark:text-white">
                        ¥{item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-500">
                        {item.amountRatio}%
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                        ¥{item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {item.creditRatio}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50/90 dark:bg-zinc-800/80 font-bold border-t-2 border-slate-200 dark:border-zinc-700">
                    <td className="px-3 py-2 text-slate-900 dark:text-white">合计</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      {merchantNatureSummary.reduce((s, it) => s + it.merchantCount, 0)} 户
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
                      ¥{merchantNatureSummary.reduce((s, it) => s + it.totalAmount, 0).toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700 dark:text-zinc-300">100.0%</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-900 dark:text-white">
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

      {/* ─── 4. 板块五：明细下钻与商户排行（Top 100） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              重点商户监控榜单 (Top 100)
            </span>
            <span className="text-[11px] text-slate-400">
              点击「查看明细」下钻至国通-GY交易明细
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRankingTab('creditRatio')}
                className={cn(
                  'px-3 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5',
                  rankingTab === 'creditRatio'
                    ? 'bg-white dark:bg-zinc-700 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900'
                )}
              >
                <AlertTriangle size={13} className={rankingTab === 'creditRatio' ? 'text-rose-600' : ''} />
                <span>贷记卡占比最高榜</span>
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
                <span>近7天交易额最高榜</span>
              </button>
            </div>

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
                <th className="px-4 py-3 text-right font-medium min-w-[115px] whitespace-nowrap">近7天交易额(元)</th>
                <th className="px-4 py-3 text-right font-medium min-w-[115px] whitespace-nowrap">近7天贷记卡(元)</th>
                <th className="px-4 py-3 text-right font-medium min-w-[95px] whitespace-nowrap">贷记卡占比</th>
                <th className="px-3.5 py-3 text-center font-medium min-w-[85px] whitespace-nowrap">风控状态</th>
                <th className="px-4 py-3 font-medium min-w-[200px] whitespace-nowrap">风控执行动作 / 稀释建议</th>
                <th className="px-4 py-3 text-right font-medium min-w-[85px] whitespace-nowrap sticky right-0 bg-slate-50/95 dark:bg-zinc-800/95 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.05)]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedRankingList.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <td className="px-3.5 py-3 text-center whitespace-nowrap font-mono font-bold">
                    <span
                      className={cn(
                        'inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px]',
                        item.rank <= 3
                          ? 'bg-slate-800 text-white dark:bg-zinc-200 dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400'
                      )}
                    >
                      {item.rank}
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
                    <span className="px-2 py-0.5 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
                      {item.merchantNature}
                    </span>
                  </td>

                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.salespersonName || '—'}
                  </td>

                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.branchCompany || '—'}
                  </td>

                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.operationCenter || '—'}
                  </td>

                  <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                    {item.groupName || '—'}
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono font-semibold text-slate-900 dark:text-white">
                    ¥{item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap font-mono font-medium text-slate-900 dark:text-white">
                    ¥{item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span
                      className={cn(
                        'font-mono font-bold text-xs px-2 py-0.5 rounded-lg',
                        item.creditRatio >= riskConfig.merchantDisposalRate
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : item.creditRatio >= riskConfig.merchantWarningRate
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      )}
                    >
                      {item.creditRatio}%
                    </span>
                  </td>

                  <td className="px-3.5 py-3 text-center whitespace-nowrap">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-lg text-[11px] font-semibold',
                        item.riskStatus === '处置中'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : item.riskStatus === '预警关注'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : item.riskStatus === '已解除'
                          ? 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      )}
                    >
                      {item.riskStatus}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-300 text-[11px]">
                    <div>{item.actionTaken || '正常'}</div>
                    {item.dilutionNeeded > 0 && (
                      <div className="text-slate-500 dark:text-zinc-400 text-[10px]">
                        需补充非贷记卡约 ¥{item.dilutionNeeded.toLocaleString()} 降至 &lt;{riskConfig.merchantReleaseRate}% 解除线
                      </div>
                    )}
                  </td>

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

      {/* ─── 5. 国通-GY 风控阈值配置弹窗（双栏极简文案 + 无 70% + D 随停个人线联动） ─── */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    国通-GY 风控阈值配置
                  </h3>
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    {version}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                  配置即时生效，仅影响后续统计与触发判定（最近更新：{updatedAt}）
                </p>
              </div>
              <button
                type="button"
                onClick={closeConfigModal}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
              {!canEditConfig && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-medium">
                  <Lock size={14} className="shrink-0" />
                  <span>当前账号未分配阈值编辑权限（btn:monitor:config），仅可查看</span>
                </div>
              )}

              {configError && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-medium">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{configError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 左栏：大盘风控阈值 · 近7日已报名商户合计 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-800/40 border border-slate-200/70 dark:border-zinc-700/70 space-y-3">
                  <div className="border-b border-slate-200/70 dark:border-zinc-700/70 pb-2">
                    <span className="font-bold text-slate-900 dark:text-white block">大盘风控阈值</span>
                    <span className="text-[10px] text-slate-400">近7日已报名商户合计</span>
                  </div>

                  {/* 1. 预警提醒线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">预警提醒线 (%)</label>
                      <span className="font-mono text-slate-500">{draftConfig.overallWarningRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={98}
                      disabled={!canEditConfig}
                      value={draftConfig.overallWarningRate}
                      onChange={(e) => updateDraftField('overallWarningRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      触发大盘预警提醒，建议暂缓个人新报名（默认 55%）
                    </span>
                  </div>

                  {/* 2. 停个人商户线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">停个人商户线 (%)</label>
                      <span className="font-mono text-slate-500">{draftConfig.overallPersonalStopRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={98}
                      disabled={!canEditConfig}
                      value={draftConfig.overallPersonalStopRate}
                      onChange={(e) => updateDraftField('overallPersonalStopRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      暂停个人贷记卡及个人新报名（默认 60%）
                    </span>
                  </div>

                  {/* 3. 停全部商户线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">停全部商户线 (%)</label>
                      <span className="font-mono text-slate-500">{draftConfig.overallAllStopRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      disabled={!canEditConfig}
                      value={draftConfig.overallAllStopRate}
                      onChange={(e) => updateDraftField('overallAllStopRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      全部商户停贷记卡（默认 67%）
                    </span>
                  </div>

                  {/* 4. 单笔大额预警比例 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">单笔大额预警比例 (%)</label>
                      <span className="font-mono text-slate-500">{draftConfig.capacityAlertRatio}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      disabled={!canEditConfig}
                      value={draftConfig.capacityAlertRatio}
                      onChange={(e) => updateDraftField('capacityAlertRatio', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      按当前停个人线({draftConfig.overallPersonalStopRate}%)实时计算剩余可收贷记卡额度 D，单笔达 D×该比例立即预警
                    </span>
                  </div>
                </div>

                {/* 右栏：单户风控阈值 · 按单个商户控制 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-800/40 border border-slate-200/70 dark:border-zinc-700/70 space-y-3">
                  <div className="border-b border-slate-200/70 dark:border-zinc-700/70 pb-2">
                    <span className="font-bold text-slate-900 dark:text-white block">单户风控阈值</span>
                    <span className="text-[10px] text-slate-400">按单个商户控制</span>
                  </div>

                  {/* 1. 报名准入线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">报名准入线 (%)</label>
                      <span className="font-mono text-slate-500">&lt; {draftConfig.merchantEntryRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      disabled={!canEditConfig}
                      value={draftConfig.merchantEntryRate}
                      onChange={(e) => updateDraftField('merchantEntryRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      报名前 30 个自然日内统计（默认 35%）
                    </span>
                  </div>

                  {/* 2. 单户预警线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">单户预警线 (%)</label>
                      <span className="font-mono text-slate-500">{draftConfig.merchantWarningRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      disabled={!canEditConfig}
                      value={draftConfig.merchantWarningRate}
                      onChange={(e) => updateDraftField('merchantWarningRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      达到后提示业务员关注（默认 50%）
                    </span>
                  </div>

                  {/* 3. 单户解除线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">单户解除线 (%)</label>
                      <span className="font-mono text-slate-500">&lt; {draftConfig.merchantReleaseRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      disabled={!canEditConfig}
                      value={draftConfig.merchantReleaseRate}
                      onChange={(e) => updateDraftField('merchantReleaseRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      低于此值自动恢复（默认 60%）
                    </span>
                  </div>

                  {/* 4. 单户处置线 (%) */}
                  <div>
                    <div className="flex justify-between font-semibold mb-1">
                      <label className="text-slate-700 dark:text-zinc-200">单户处置线 (%)</label>
                      <span className="font-mono text-slate-500">≥ {draftConfig.merchantDisposalRate}%</span>
                    </div>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      disabled={!canEditConfig}
                      value={draftConfig.merchantDisposalRate}
                      onChange={(e) => updateDraftField('merchantDisposalRate', Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      达到后自动限制贷记卡（默认 65%）
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-800/60 px-3.5 py-2.5 rounded-xl border border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400">
                校验规则：预警提醒线 &lt; 停个人商户线 &lt; 停全部商户线 &lt; 100%；单户预警线 &lt; 单户解除线 ≤ 单户处置线（非贷记卡永不自动限制）。
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-800/20 shrink-0">
              {canEditConfig ? (
                <button
                  type="button"
                  onClick={handleResetRiskConfig}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer font-medium"
                >
                  <RotateCcw size={12} />
                  <span>恢复默认</span>
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">只读模式</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeConfigModal}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {canEditConfig ? '取消' : '关闭'}
                </button>
                {canEditConfig && (
                  <button
                    type="button"
                    onClick={handleSaveRiskConfig}
                    className="px-4 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    保存配置
                  </button>
                )}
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
          riskConfig={riskConfig}
          onClose={closeTierModal}
          onExport={handleExportTierExcel}
        />
      )}
    </div>
  );
}
