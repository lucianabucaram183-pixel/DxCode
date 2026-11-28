import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useGtgyMonitorStore } from '../store/useGtgyMonitorStore';
import { usePermission } from '../hooks/usePermission';
import {
  GtgyDistributionTier,
  GtgyOverallGateLevel,
  GtgyRiskConfig,
  GtgyTrendDataPoint,
  GtgyTopMerchantItem,
} from '../types/gtgyMonitor';
import {
  calcRemainingCapacityD,
  MOCK_MONITOR_OVERVIEW,
  MOCK_TREND_DATA_30D,
  MOCK_TXN_TYPE_SUMMARY,
  MOCK_MERCHANT_NATURE_SUMMARY,
} from '../data/gtgyMonitorData';

export function useGtgyMonitorViewModel() {
  const navigate = useNavigate();
  const { hasButton } = usePermission();
  const canEditConfig = hasButton('btn:monitor:config');

  const {
    riskConfig,
    updatedAt,
    version,
    cutoffTime,
    isRefreshing,
    merchants,
    updateRiskConfig,
    resetRiskConfig,
    refreshData,
  } = useGtgyMonitorStore();

  // 下钻榜单切换：占比最高榜 vs 交易额最高榜
  const [rankingTab, setRankingTab] = useState<'creditRatio' | 'volume'>('creditRatio');

  // 重点商户榜单分页状态（默认每页 10 条，支持 10/20/50）
  const [rankingPage, setRankingPage] = useState<number>(1);
  const [rankingPageSize, setRankingPageSize] = useState<number>(10);

  // 双侧风控阈值配置弹窗状态
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [draftConfig, setDraftConfig] = useState<GtgyRiskConfig>({ ...riskConfig });
  const [configError, setConfigError] = useState<string | null>(null);

  // 打开阈值配置弹窗（无编辑权限时仅进入只读预览模式）
  const openConfigModal = useCallback(() => {
    setDraftConfig({ ...riskConfig });
    setConfigError(null);
    setIsConfigModalOpen(true);
  }, [riskConfig]);

  // 关闭阈值配置弹窗
  const closeConfigModal = useCallback(() => {
    setIsConfigModalOpen(false);
    setConfigError(null);
  }, []);

  // 更新弹窗表单草稿字段
  const updateDraftField = useCallback(
    (field: keyof GtgyRiskConfig, value: number) => {
      if (!canEditConfig) return;
      setConfigError(null);
      setDraftConfig((prev) => {
        const next: GtgyRiskConfig = { ...prev, [field]: value };
        if (field === 'merchantWarningRate') next.warningRate = value;
        if (field === 'merchantDisposalRate') next.disposalRate = value;
        if (field === 'overallRedLineRate') next.redLineRate = value;
        return next;
      });
    },
    [canEditConfig]
  );

  // 保存新阈值（带权限拦截与顺序校验）
  const handleSaveRiskConfig = useCallback(() => {
    if (!canEditConfig) {
      setConfigError('当前账号未分配阈值编辑权限（btn:monitor:config），仅可查看');
      return;
    }
    const result = updateRiskConfig(draftConfig);
    if (!result.success) {
      setConfigError(result.message);
      return;
    }
    setConfigError(null);
    setIsConfigModalOpen(false);
  }, [canEditConfig, draftConfig, updateRiskConfig]);

  // 恢复风控方案第八版默认配置
  const handleResetRiskConfig = useCallback(() => {
    if (!canEditConfig) {
      setConfigError('当前账号未分配阈值编辑权限（btn:monitor:config），仅可查看');
      return;
    }
    resetRiskConfig();
    const latest = useGtgyMonitorStore.getState().riskConfig;
    setDraftConfig({ ...latest });
    setConfigError(null);
  }, [canEditConfig, resetRiskConfig]);

  // 1. 大盘核心指标（近 7 天滚动窗口，D 随停个人线动态现算不落库）
  const overviewMetrics = useMemo(() => {
    const totalAmount = MOCK_MONITOR_OVERVIEW.totalAmount;
    const creditAmount = MOCK_MONITOR_OVERVIEW.creditAmount;
    const creditRatio = Number(((creditAmount / totalAmount) * 100).toFixed(2));
    const personalStopRate = riskConfig.overallPersonalStopRate;
    const marginToPersonalStop = Number((personalStopRate - creditRatio).toFixed(2));
    const marginToRedLine = Number((riskConfig.overallRedLineRate - creditRatio).toFixed(2));

    // D = (p × T - C) ÷ (1 - p)，p = 停个人商户线 / 100（现算不落库）
    const remainingCapacityD = calcRemainingCapacityD(totalAmount, creditAmount, personalStopRate);
    const capacityAlertThreshold =
      remainingCapacityD > 0
        ? Number(((remainingCapacityD * riskConfig.capacityAlertRatio) / 100).toFixed(2))
        : 0;

    // 需稀释金额：若超过停个人商户线，需补充非贷记卡交易额拉回至停个人线以下
    const dilutionAmountNeeded =
      creditRatio > personalStopRate
        ? Math.round((creditAmount * 100) / personalStopRate - totalAmount)
        : 0;

    let normalCount = 0;
    let warningCount = 0;
    let disposalMerchantCount = 0;
    let releasedCount = 0;

    merchants.forEach((m) => {
      if (m.riskStatus === '已解除') {
        releasedCount += 1;
      } else if (m.creditRatio >= riskConfig.merchantDisposalRate) {
        disposalMerchantCount += 1;
      } else if (m.creditRatio >= riskConfig.merchantWarningRate) {
        warningCount += 1;
      } else {
        normalCount += 1;
      }
    });

    return {
      ...MOCK_MONITOR_OVERVIEW,
      creditRatio,
      marginToPersonalStop,
      marginToRedLine,
      remainingCapacityD,
      capacityAlertThreshold,
      safeCreditCapacity: Math.max(0, remainingCapacityD),
      dilutionAmountNeeded,
      disposalMerchantCount,
      riskStatusCounts: {
        normal: normalCount,
        warning: warningCount,
        inDisposal: disposalMerchantCount,
        released: releasedCount,
      },
    };
  }, [riskConfig, merchants]);

  // 大盘关闸动态水位状态
  const overallGateLevel: GtgyOverallGateLevel = useMemo(() => {
    const ratio = overviewMetrics.creditRatio;
    if (ratio >= riskConfig.overallAllStopRate) return 'all_stop';
    if (ratio >= riskConfig.overallPersonalStopRate) return 'personal_stop';
    if (ratio >= riskConfig.overallWarningRate) return 'warning';
    return 'normal';
  }, [
    overviewMetrics.creditRatio,
    riskConfig.overallWarningRate,
    riskConfig.overallPersonalStopRate,
    riskConfig.overallAllStopRate,
  ]);

  // 2. 趋势数据切片（固定近 7 日滚动窗口）与动态研判
  const trendData: GtgyTrendDataPoint[] = useMemo(() => {
    return MOCK_TREND_DATA_30D.slice(-7);
  }, []);

  const trendAnalysis = useMemo(() => {
    if (trendData.length < 2) return '';
    const latest = trendData[trendData.length - 1];
    const first = trendData[0];
    const diff = Number((latest.creditRatio - first.creditRatio).toFixed(2));
    const ratios = trendData.map((d) => d.creditRatio);
    const minRatio = Math.min(...ratios).toFixed(1);
    const maxRatio = Math.max(...ratios).toFixed(1);
    const marginToPersonalStop = Number((riskConfig.overallPersonalStopRate - latest.creditRatio).toFixed(1));
    const marginToAllStop = Number((riskConfig.overallAllStopRate - latest.creditRatio).toFixed(1));

    if (latest.creditRatio >= riskConfig.overallAllStopRate) {
      return `走势研判：当前占比 ${latest.creditRatio}% 已触及停全部商户线（${riskConfig.overallAllStopRate}%），全部商户已暂停贷记卡收款，需立即补充非贷记卡稀释。`;
    }
    if (latest.creditRatio >= riskConfig.overallPersonalStopRate) {
      return `走势研判：当前占比 ${latest.creditRatio}% 已触及停个人商户线（${riskConfig.overallPersonalStopRate}%），距全停线（${riskConfig.overallAllStopRate}%）余量 +${marginToAllStop}%，回落至 <${riskConfig.overallPersonalStopRate}% 后自动恢复。`;
    }
    if (latest.creditRatio >= riskConfig.overallWarningRate) {
      return `走势研判：当前占比 ${latest.creditRatio}% 已进入预警提醒区（≥${riskConfig.overallWarningRate}%），距停个人线（${riskConfig.overallPersonalStopRate}%）余量 ${marginToPersonalStop > 0 ? `+${marginToPersonalStop}%` : `${marginToPersonalStop}%`}，建议暂缓新增个人商户报名。`;
    }
    if (diff > 1.5) {
      return `走势研判：近 7 日占比呈温和上升态势 (+${diff}%)，区间 ${minRatio}%~${maxRatio}%，当前 ${latest.creditRatio}%，距停个人线 (${riskConfig.overallPersonalStopRate}%) 余量 +${marginToPersonalStop}%。`;
    }
    if (diff < -1.5) {
      return `走势研判：近 7 日占比呈下降收敛态势 (${diff}%)，区间 ${minRatio}%~${maxRatio}%，当前 ${latest.creditRatio}%，距停个人线 (${riskConfig.overallPersonalStopRate}%) 余量 +${marginToPersonalStop}%。`;
    }
    return `走势研判：近 7 日占比在 ${minRatio}% ~ ${maxRatio}% 安全区间内稳步运行，当前 ${latest.creditRatio}%（距停个人线 ${riskConfig.overallPersonalStopRate}% 余量 +${marginToPersonalStop}% / 距全停线 ${riskConfig.overallAllStopRate}% 余量 +${marginToAllStop}%）。`;
  }, [trendData, riskConfig]);

  // 3. 商户侧四档动态分档（绑定新商户侧阈值：预警线 50% / 解除线 60% / 处置线 65%）
  const distributionTiers: GtgyDistributionTier[] = useMemo(() => {
    const totalMerchantCount = Math.max(1, merchants.length);
    const totalAmount = Math.max(
      1,
      merchants.reduce((sum, m) => sum + m.totalAmount, 0)
    );

    const safeGroup: GtgyTopMerchantItem[] = [];
    const warningGroup: GtgyTopMerchantItem[] = [];
    const highRiskGroup: GtgyTopMerchantItem[] = [];
    const exceededGroup: GtgyTopMerchantItem[] = [];

    merchants.forEach((m) => {
      if (m.creditRatio < riskConfig.merchantWarningRate) {
        safeGroup.push(m);
      } else if (m.creditRatio < riskConfig.merchantReleaseRate) {
        warningGroup.push(m);
      } else if (m.creditRatio < riskConfig.merchantDisposalRate) {
        highRiskGroup.push(m);
      } else {
        exceededGroup.push(m);
      }
    });

    const calcTier = (
      id: 'safe' | 'warning' | 'high_risk' | 'exceeded',
      name: string,
      label: string,
      ruleDesc: string,
      items: GtgyTopMerchantItem[],
      colorTheme: 'emerald' | 'amber' | 'orange' | 'rose'
    ): GtgyDistributionTier => {
      const amt = items.reduce((s, it) => s + it.totalAmount, 0);
      return {
        id,
        name,
        label,
        ruleDesc,
        merchantCount: items.length,
        merchantRatio: Number(((items.length / totalMerchantCount) * 100).toFixed(1)),
        totalAmount: amt,
        amountRatio: Number(((amt / totalAmount) * 100).toFixed(1)),
        colorTheme,
        merchants: items,
      };
    };

    return [
      calcTier(
        'safe',
        `低于预警线 (<${riskConfig.merchantWarningRate}%)`,
        '正常',
        '系统不动作，持续监控近7天滚动占比',
        safeGroup,
        'emerald'
      ),
      calcTier(
        'warning',
        `预警至解除线 (${riskConfig.merchantWarningRate}%~${riskConfig.merchantReleaseRate}%)`,
        '预警关注',
        '提示业务员关注近7天走势，暂不自动处置',
        warningGroup,
        'amber'
      ),
      calcTier(
        'high_risk',
        `解除至处置线 (${riskConfig.merchantReleaseRate}%~${riskConfig.merchantDisposalRate}%)`,
        '预警关注（近处置）',
        `重点引导非贷记卡稀释；处置中回落至 <${riskConfig.merchantReleaseRate}% 为已解除`,
        highRiskGroup,
        'orange'
      ),
      calcTier(
        'exceeded',
        `处置线以上 (≥${riskConfig.merchantDisposalRate}%)`,
        '处置中',
        '日终批量限制贷记卡收款，非贷记卡永不自动限制',
        exceededGroup,
        'rose'
      ),
    ];
  }, [merchants, riskConfig]);

  // 4. 结构汇总计算与双维度严格平账校验
  const { txnTypeSummary, merchantNatureSummary, isBalanced } = useMemo(() => {
    const tList = MOCK_TXN_TYPE_SUMMARY;
    const nList = MOCK_MERCHANT_NATURE_SUMMARY;

    const tTotalAmount = tList.reduce((s, it) => s + it.amount, 0);
    const nTotalAmount = nList.reduce((s, it) => s + it.totalAmount, 0);

    const balanced = Math.abs(tTotalAmount - nTotalAmount) < 1.0;

    return {
      txnTypeSummary: tList,
      merchantNatureSummary: nList,
      isBalanced: balanced,
    };
  }, []);

  // 5. 重点商户监控榜单（Top 100）
  const topCreditRatioMerchants = useMemo(() => {
    return [...merchants]
      .sort((a, b) => b.creditRatio - a.creditRatio)
      .slice(0, 100)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [merchants]);

  const topVolumeMerchants = useMemo(() => {
    return [...merchants]
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 100)
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [merchants]);

  const currentRankingList = useMemo(() => {
    return rankingTab === 'creditRatio' ? topCreditRatioMerchants : topVolumeMerchants;
  }, [rankingTab, topCreditRatioMerchants, topVolumeMerchants]);

  const paginatedRankingList = useMemo(() => {
    const start = (rankingPage - 1) * rankingPageSize;
    return currentRankingList.slice(start, start + rankingPageSize);
  }, [currentRankingList, rankingPage, rankingPageSize]);

  const handleRankingTabChange = useCallback((tab: 'creditRatio' | 'volume') => {
    setRankingTab(tab);
    setRankingPage(1);
  }, []);

  // 导出重点商户榜单数据
  const handleExportRankingExcel = useCallback(
    (type?: 'creditRatio' | 'volume') => {
      const targetTab = type || rankingTab;
      const list = targetTab === 'creditRatio' ? topCreditRatioMerchants : topVolumeMerchants;
      const tabName =
        targetTab === 'creditRatio'
          ? '贷记卡占比最高榜_Top100'
          : '近7天交易额最高榜_Top100';

      if (!list || list.length === 0) {
        alert('暂无榜单数据可导出');
        return;
      }

      const headers = [
        '排名',
        '商户名称',
        '经营名称',
        '聚合商户号',
        '三方商户号',
        '商户性质',
        '所属业务员',
        '所属分公司',
        '所属运营中心',
        '所属集团',
        '近7天交易额(元)',
        '近7天贷记卡金额(元)',
        '贷记卡占比',
        '业务状态',
        '风控状态',
        '风控执行动作',
        '降至解除线需稀释金额(元)',
      ];

      const rows = list.map((item) => [
        item.rank,
        item.merchantName,
        item.operatingName,
        item.aggregateMerchantNo,
        item.thirdPartyMerchantNo || '—',
        item.merchantNature,
        item.salespersonName || '—',
        item.branchCompany || '—',
        item.operationCenter || '—',
        item.groupName || '—',
        item.totalAmount.toFixed(2),
        item.creditAmount.toFixed(2),
        `${item.creditRatio}%`,
        item.businessStatus,
        item.riskStatus,
        item.actionTaken || '正常',
        item.dilutionNeeded ? item.dilutionNeeded.toFixed(2) : '0.00',
      ]);

      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      worksheet['!cols'] = [
        { wch: 8 },
        { wch: 28 },
        { wch: 28 },
        { wch: 18 },
        { wch: 18 },
        { wch: 12 },
        { wch: 14 },
        { wch: 16 },
        { wch: 16 },
        { wch: 24 },
        { wch: 18 },
        { wch: 18 },
        { wch: 14 },
        { wch: 10 },
        { wch: 20 },
        { wch: 12 },
        { wch: 12 },
        { wch: 30 },
        { wch: 18 },
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, tabName.slice(0, 31));

      const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
      const fileName = `谷雨计划_${tabName}_${nowStr}.xlsx`;
      XLSX.writeFile(workbook, fileName);
    },
    [rankingTab, topCreditRatioMerchants, topVolumeMerchants]
  );

  // 6. 点击跳转至交易明细并带出商户号
  const handleJumpToMerchantDetail = useCallback(
    (aggregateMerchantNo: string) => {
      navigate(
        `/transaction/gtgy-details?merchantInfo=${encodeURIComponent(aggregateMerchantNo)}`
      );
    },
    [navigate]
  );

  // 7. 分档商户明细弹窗状态与导出
  const [selectedTierForModal, setSelectedTierForModal] = useState<GtgyDistributionTier | null>(null);

  const openTierModal = useCallback((tier: GtgyDistributionTier) => {
    if (tier.id !== 'safe') {
      setSelectedTierForModal(tier);
    }
  }, []);

  const closeTierModal = useCallback(() => {
    setSelectedTierForModal(null);
  }, []);

  const handleExportTierExcel = useCallback(
    (tier: GtgyDistributionTier, exportList?: GtgyTopMerchantItem[]) => {
      const targets = exportList && exportList.length > 0 ? exportList : tier.merchants;
      if (!targets || targets.length === 0) {
        alert('当前档位暂无商户明细数据可导出');
        return;
      }

      const headers = [
        '商户名称',
        '经营名称',
        '聚合商户号',
        '商户性质',
        '所属业务员',
        '所属分公司',
        '所属运营中心',
        '所属集团',
        '近7天交易金额(元)',
        '近7天贷记卡金额(元)',
        '贷记卡占比',
        '风控状态',
      ];

      const rows = targets.map((item) => [
        item.merchantName,
        item.operatingName,
        item.aggregateMerchantNo,
        item.merchantNature,
        item.salespersonName || '—',
        item.branchCompany || '—',
        item.operationCenter || '—',
        item.groupName || '—',
        item.totalAmount.toFixed(2),
        item.creditAmount.toFixed(2),
        `${item.creditRatio}%`,
        item.riskStatus,
      ]);

      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      worksheet['!cols'] = [
        { wch: 28 },
        { wch: 28 },
        { wch: 18 },
        { wch: 12 },
        { wch: 14 },
        { wch: 16 },
        { wch: 16 },
        { wch: 24 },
        { wch: 18 },
        { wch: 18 },
        { wch: 14 },
        { wch: 10 },
        { wch: 20 },
        { wch: 12 },
      ];

      const workbook = XLSX.utils.book_new();
      const cleanSheetName = tier.label.replace(/[\\/*?:]/g, '_');
      XLSX.utils.book_append_sheet(workbook, worksheet, cleanSheetName);

      const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
      const fileName = `谷雨计划商户分档明细_${cleanSheetName}_${nowStr}.xlsx`;
      XLSX.writeFile(workbook, fileName);
    },
    []
  );

  return {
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
    setRankingTab: handleRankingTabChange,
    topCreditRatioMerchants,
    topVolumeMerchants,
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
  };
}
