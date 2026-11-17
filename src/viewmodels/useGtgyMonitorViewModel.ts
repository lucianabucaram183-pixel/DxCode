import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useGtgyMonitorStore } from '../store/useGtgyMonitorStore';
import {
  GtgyDistributionTier,
  GtgyTrendDataPoint,
  GtgyTopMerchantItem,
} from '../types/gtgyMonitor';
import {
  MOCK_MONITOR_OVERVIEW,
  MOCK_TREND_DATA_30D,
  MOCK_TXN_TYPE_SUMMARY,
  MOCK_MERCHANT_NATURE_SUMMARY,
} from '../data/gtgyMonitorData';

export function useGtgyMonitorViewModel() {
  const navigate = useNavigate();
  const {
    riskConfig,
    cutoffTime,
    isRefreshing,
    merchants,
    updateRiskConfig,
    resetRiskConfig,
    refreshData,
  } = useGtgyMonitorStore();

  // 走势图天数切换：15 天 或 30 天
  const [trendDays, setTrendDays] = useState<15 | 30>(15);

  // 下钻榜单切换或视图：占比最高榜 vs 交易额最高榜
  const [rankingTab, setRankingTab] = useState<'creditRatio' | 'volume'>('creditRatio');

  // 重点商户榜单分页状态（默认每页 10 条，支持 10/20/50）
  const [rankingPage, setRankingPage] = useState<number>(1);
  const [rankingPageSize, setRankingPageSize] = useState<number>(10);

  // 阈值配置模拟弹窗状态
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [tempWarningRate, setTempWarningRate] = useState<number>(riskConfig.warningRate);
  const [tempDisposalRate, setTempDisposalRate] = useState<number>(riskConfig.disposalRate);
  const [tempRedLineRate, setTempRedLineRate] = useState<number>(riskConfig.redLineRate);

  // 打开阈值配置弹窗
  const openConfigModal = useCallback(() => {
    setTempWarningRate(riskConfig.warningRate);
    setTempDisposalRate(riskConfig.disposalRate);
    setTempRedLineRate(riskConfig.redLineRate);
    setIsConfigModalOpen(true);
  }, [riskConfig]);

  // 关闭阈值配置弹窗
  const closeConfigModal = useCallback(() => {
    setIsConfigModalOpen(false);
  }, []);

  // 保存新阈值
  const handleSaveRiskConfig = useCallback(() => {
    updateRiskConfig({
      warningRate: Number(tempWarningRate),
      disposalRate: Number(tempDisposalRate),
      redLineRate: Number(tempRedLineRate),
    });
    setIsConfigModalOpen(false);
  }, [tempWarningRate, tempDisposalRate, tempRedLineRate, updateRiskConfig]);

  // 1. 大盘核心指标（与配置红线联动）
  const overviewMetrics = useMemo(() => {
    const totalAmount = MOCK_MONITOR_OVERVIEW.totalAmount;
    const creditAmount = MOCK_MONITOR_OVERVIEW.creditAmount;
    const creditRatio = Number(((creditAmount / totalAmount) * 100).toFixed(2));
    const redLine = riskConfig.redLineRate;
    const marginToRedLine = Number((redLine - creditRatio).toFixed(2));

    // 安全承载容量：在总金额不变时，触及红线前还能容纳多少贷记卡金额
    const maxCreditAtRedLine = (totalAmount * redLine) / 100;
    const safeCreditCapacity = Math.max(0, maxCreditAtRedLine - creditAmount);

    // 需稀释金额：若超过红线，需额外补充多少非贷记卡交易才能将贷记卡占比拉回到红线
    // 公式: creditAmount / (totalAmount + dilution) = redLine / 100
    // dilution = (creditAmount * 100 / redLine) - totalAmount
    const dilutionAmountNeeded =
      creditRatio > redLine
        ? Math.round((creditAmount * 100) / redLine - totalAmount)
        : 0;

    return {
      ...MOCK_MONITOR_OVERVIEW,
      creditRatio,
      marginToRedLine,
      safeCreditCapacity,
      dilutionAmountNeeded,
    };
  }, [riskConfig.redLineRate]);

  // 2. 趋势数据切片与智能研判
  const trendData: GtgyTrendDataPoint[] = useMemo(() => {
    return MOCK_TREND_DATA_30D.slice(-trendDays);
  }, [trendDays]);

  const trendAnalysis = useMemo(() => {
    if (trendData.length < 2) return '';
    const latest = trendData[trendData.length - 1];
    const first = trendData[0];
    const diff = Number((latest.creditRatio - first.creditRatio).toFixed(2));

    if (diff > 1.5) {
      return `走势研判：近 ${trendDays} 日贷记卡占比呈温和上升态势 (+${diff}%)，当前 ${latest.creditRatio}%，建议引导商户侧增加借记卡与余额收款以充实安全垫。`;
    } else if (diff < -1.5) {
      return `走势研判：近 ${trendDays} 日贷记卡占比呈明显下降趋势 (${diff}%)，当前 ${latest.creditRatio}%，非贷记卡稀释效果良好。`;
    } else {
      return `走势研判：近 ${trendDays} 日占比在 47.1% ~ 48.7% 安全区间内稳步震荡，距 60% 考核红线余量达 +${(60 - latest.creditRatio).toFixed(1)}%，大盘基本盘稳固。`;
    }
  }, [trendData, trendDays]);

  // 3. 商户分档动态统计（阈值改动，分档自动跟着变）
  const distributionTiers: GtgyDistributionTier[] = useMemo(() => {
    const totalMerchantCount = merchants.length;
    const totalAmount = merchants.reduce((sum, m) => sum + m.totalAmount, 0);

    const safeGroup: GtgyTopMerchantItem[] = [];
    const warningGroup: GtgyTopMerchantItem[] = [];
    const highRiskGroup: GtgyTopMerchantItem[] = [];
    const exceededGroup: GtgyTopMerchantItem[] = [];

    merchants.forEach((m) => {
      if (m.creditRatio < riskConfig.warningRate) {
        safeGroup.push(m);
      } else if (m.creditRatio < riskConfig.disposalRate) {
        warningGroup.push(m);
      } else if (m.creditRatio < riskConfig.redLineRate) {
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
        `低于预警线 (<${riskConfig.warningRate}%)`,
        '正常安全区',
        '系统不动作，持续监控交易健康度',
        safeGroup,
        'emerald'
      ),
      calcTier(
        'warning',
        `预警线至处置线 (${riskConfig.warningRate}%~${riskConfig.disposalRate}%)`,
        '预警关注区',
        '后台与展业端提示业务员关注，防范超限',
        warningGroup,
        'amber'
      ),
      calcTier(
        'high_risk',
        `处置线至红线 (${riskConfig.disposalRate}%~${riskConfig.redLineRate}%)`,
        '高危防范区',
        '临近红线，重点补充非贷记卡交易稀释',
        highRiskGroup,
        'orange'
      ),
      calcTier(
        'exceeded',
        `红线以上 (≥${riskConfig.redLineRate}%)`,
        '超限处置区',
        '系统自动执行限制贷记卡收款，保留借记卡与余额',
        exceededGroup,
        'rose'
      ),
    ];
  }, [merchants, riskConfig]);

  // 4. 结构汇总计算与双维度严格平账校验（全量已报名大盘口径）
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

  // 5. 重点商户监控榜单（扩充至 Top 100）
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

  // 当前激活的榜单列表（共 100 名）
  const currentRankingList = useMemo(() => {
    return rankingTab === 'creditRatio' ? topCreditRatioMerchants : topVolumeMerchants;
  }, [rankingTab, topCreditRatioMerchants, topVolumeMerchants]);

  // 分页数据切片（根据当前页码与每页条数 10/20/50）
  const paginatedRankingList = useMemo(() => {
    const start = (rankingPage - 1) * rankingPageSize;
    return currentRankingList.slice(start, start + rankingPageSize);
  }, [currentRankingList, rankingPage, rankingPageSize]);

  // 切换榜单 Tab（重置页码至第 1 页）
  const handleRankingTabChange = useCallback((tab: 'creditRatio' | 'volume') => {
    setRankingTab(tab);
    setRankingPage(1);
  }, []);

  // 导出重点商户榜单数据（支持两个维度导出）
  const handleExportRankingExcel = useCallback(
    (type?: 'creditRatio' | 'volume') => {
      const targetTab = type || rankingTab;
      const list = targetTab === 'creditRatio' ? topCreditRatioMerchants : topVolumeMerchants;
      const tabName =
        targetTab === 'creditRatio'
          ? '贷记卡占比最高榜_Top100'
          : '累计交易额最高榜_Top100';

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
        '累计交易金额(元)',
        '贷记卡交易金额(元)',
        '贷记卡占比',
        '业务状态',
        '风控状态',
        '风控执行动作',
        '需稀释金额(元)',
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
        { wch: 8 }, // 排名
        { wch: 28 }, // 商户名称
        { wch: 28 }, // 经营名称
        { wch: 18 }, // 聚合商户号
        { wch: 18 }, // 三方商户号
        { wch: 12 }, // 商户性质
        { wch: 14 }, // 所属业务员
        { wch: 16 }, // 所属分公司
        { wch: 16 }, // 所属运营中心
        { wch: 24 }, // 所属集团
        { wch: 18 }, // 累计交易金额
        { wch: 18 }, // 贷记卡交易金额
        { wch: 14 }, // 贷记卡占比
        { wch: 12 }, // 业务状态
        { wch: 12 }, // 风控状态
        { wch: 26 }, // 风控执行动作
        { wch: 16 }, // 需稀释金额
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
    // 低于预警线不动作，其他档位均支持点击查看明细
    if (tier.id !== 'safe') {
      setSelectedTierForModal(tier);
    }
  }, []);

  const closeTierModal = useCallback(() => {
    setSelectedTierForModal(null);
  }, []);

  const handleExportTierExcel = useCallback((tier: GtgyDistributionTier, exportList?: GtgyTopMerchantItem[]) => {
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
      '累计交易金额(元)',
      '贷记卡交易金额(元)',
      '贷记卡占比',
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
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = [
      { wch: 28 }, // 商户名称
      { wch: 28 }, // 经营名称
      { wch: 18 }, // 聚合商户号
      { wch: 12 }, // 商户性质
      { wch: 14 }, // 所属业务员
      { wch: 16 }, // 所属分公司
      { wch: 16 }, // 所属运营中心
      { wch: 24 }, // 所属集团
      { wch: 18 }, // 累计交易金额
      { wch: 18 }, // 贷记卡交易金额
      { wch: 14 }, // 贷记卡占比
    ];

    const workbook = XLSX.utils.book_new();
    const cleanSheetName = tier.label.replace(/[\\/*?:]/g, '_');
    XLSX.utils.book_append_sheet(workbook, worksheet, cleanSheetName);

    const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const fileName = `谷雨计划商户分档明细_${tier.label}_${nowStr}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }, []);

  return {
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
  };
}
