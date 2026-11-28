import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { getSalespersonAccount } from '../data/gtgyMonitorData';
import { useGtgyMonitorStore } from '../store/useGtgyMonitorStore';
import {
  calcDilutionToRelease,
  useGuyueRiskMerchantStore,
} from '../store/useGuyueRiskMerchantStore';
import {
  AddRiskMerchantPayload,
  GUYUE_DISABLE_CREDIT_CHANNELS,
  GuyueRiskFilterParams,
  GuyueRiskMerchantItem,
  GuyueRiskStatus,
  GuyueRiskTier,
} from '../types/guyueRiskMerchant';

export const INITIAL_RISK_FILTERS: GuyueRiskFilterParams = {
  merchantInfo: '',
  merchantNatures: [],
  riskStatuses: [],
  quickRatioTier: 'all',
  ratioMin: '',
  ratioMax: '',
  branchCompany: '',
  operationCenter: '',
  salespersonName: '',
  groupNames: [],
  triggerDateStart: '',
  triggerDateEnd: '',
};

export const RISK_STATUS_OPTIONS = [
  { value: '处置中', label: '处置中' },
  { value: '预警关注', label: '预警关注' },
  { value: '已解除', label: '已解除' },
  { value: '正常', label: '正常' },
];

export const MERCHANT_NATURE_OPTIONS = [
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

export const BRANCH_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '河南分公司', label: '河南分公司' },
  { value: '广东分公司', label: '广东分公司' },
  { value: '北京分公司', label: '北京分公司' },
  { value: '四川分公司', label: '四川分公司' },
  { value: '上海分公司', label: '上海分公司' },
  { value: '浙江分公司', label: '浙江分公司' },
  { value: '陕西分公司', label: '陕西分公司' },
  { value: '湖北分公司', label: '湖北分公司' },
];

export const OP_CENTER_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '华中运营中心', label: '华中运营中心' },
  { value: '华南运营中心', label: '华南运营中心' },
  { value: '华北运营中心', label: '华北运营中心' },
  { value: '西南运营中心', label: '西南运营中心' },
  { value: '华东运营中心', label: '华东运营中心' },
  { value: '西北运营中心', label: '西北运营中心' },
];

export const GROUP_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '中原商贸集团', label: '中原商贸集团' },
  { value: '粤港澳餐饮产业集团', label: '粤港澳餐饮产业集团' },
  { value: '京华文旅商业集团', label: '京华文旅商业集团' },
  { value: '天府新消费产业联盟', label: '天府新消费产业联盟' },
  { value: '申城商业投资集团', label: '申城商业投资集团' },
  { value: '长三角零售供应链联盟', label: '长三角零售供应链联盟' },
  { value: '三秦餐饮服务集团', label: '三秦餐饮服务集团' },
  { value: '江城数字生活集团', label: '江城数字生活集团' },
];

export function useGuyueRiskMerchantViewModel() {
  const riskConfig = useGtgyMonitorStore((s) => s.riskConfig);
  const configVersion = useGtgyMonitorStore((s) => s.version);

  const {
    merchants,
    addMerchantsBatch,
    releaseSingleMerchant,
    releaseBatchMerchants,
    resetToInitial,
  } = useGuyueRiskMerchantStore();

  const [filters, setFilters] = useState<GuyueRiskFilterParams>({ ...INITIAL_RISK_FILTERS });
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [singleReleaseTarget, setSingleReleaseTarget] = useState<GuyueRiskMerchantItem | null>(null);
  const [isBatchReleaseModalOpen, setIsBatchReleaseModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<GuyueRiskMerchantItem | null>(null);

  // 动态结合 useGtgyMonitorStore().riskConfig 重算档位与稀释额度
  const enrichedMerchants = useMemo<GuyueRiskMerchantItem[]>(() => {
    return merchants.map((m) => {
      const activeDays = m.activeDays ?? 18;

      let riskTier: GuyueRiskTier = m.riskTier;
      let riskStatus: GuyueRiskStatus = m.riskStatus;

      if (m.riskStatus === '已解除') {
        riskTier = 'released';
        riskStatus = '已解除';
      } else if (m.creditRatio >= riskConfig.merchantDisposalRate || m.riskStatus === '处置中') {
        riskTier = 'disposal';
        riskStatus = '处置中';
      } else if (m.creditRatio >= riskConfig.merchantWarningRate || m.riskStatus === '预警关注') {
        riskTier = 'warning';
        riskStatus = '预警关注';
      } else {
        riskTier = 'normal';
        riskStatus = '正常';
      }

      const isDisposal = riskTier === 'disposal';
      const dilutionNeeded =
        riskStatus === '已解除'
          ? 0
          : calcDilutionToRelease(
              m.totalAmount,
              m.creditAmount,
              m.creditRatio,
              riskConfig.merchantReleaseRate
            );

      return {
        ...m,
        salespersonAccount: m.salespersonAccount || getSalespersonAccount(m.salespersonName),
        riskTier,
        riskStatus,
        zfbDisablePayChannels: isDisposal
          ? m.zfbDisablePayChannels || GUYUE_DISABLE_CREDIT_CHANNELS
          : undefined,
        marginToDisposal: Number((riskConfig.merchantDisposalRate - m.creditRatio).toFixed(2)),
        dilutionNeeded,
        activeDays,
      };
    });
  }, [merchants, riskConfig]);

  const updateFilter = useCallback(
    <K extends keyof GuyueRiskFilterParams>(field: K, value: GuyueRiskFilterParams[K]) => {
      setFilters((prev) => ({ ...prev, [field]: value }));
      setCurrentPage(1);
    },
    []
  );

  const toggleFilterExpanded = useCallback(() => {
    setIsFilterExpanded((prev) => !prev);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({ ...INITIAL_RISK_FILTERS });
    setCurrentPage(1);
  }, []);

  // 动态统计概览（对齐新版四档：总风控户 / 处置中 ≥65% / 预警关注 50%~65% / 已解除 <60%）
  const overviewStats = useMemo(() => {
    let totalCount = enrichedMerchants.length;
    let disposalCount = 0;
    let warningCount = 0;
    let releasedCount = 0;
    let normalCount = 0;

    enrichedMerchants.forEach((m) => {
      if (m.riskTier === 'released') releasedCount += 1;
      else if (m.riskTier === 'disposal') disposalCount += 1;
      else if (m.riskTier === 'warning') warningCount += 1;
      else normalCount += 1;
    });

    return {
      totalCount,
      disposalCount,
      warningCount,
      releasedCount,
      normalCount,
    };
  }, [enrichedMerchants]);

  // 列表多维过滤
  const filteredMerchants = useMemo(() => {
    return enrichedMerchants.filter((item) => {
      if (filters.merchantInfo.trim()) {
        const query = filters.merchantInfo.trim().toLowerCase();
        const matchName = item.merchantName.toLowerCase().includes(query);
        const matchOperating = item.operatingName.toLowerCase().includes(query);
        const matchNo = item.aggregateMerchantNo.toLowerCase().includes(query);
        if (!matchName && !matchOperating && !matchNo) return false;
      }

      if (filters.quickRatioTier === 'disposal' && item.riskTier !== 'disposal') return false;
      if (filters.quickRatioTier === 'warning' && item.riskTier !== 'warning') return false;
      if (filters.quickRatioTier === 'released' && item.riskTier !== 'released') return false;

      if (filters.ratioMin && !isNaN(Number(filters.ratioMin))) {
        if (item.creditRatio < Number(filters.ratioMin)) return false;
      }
      if (filters.ratioMax && !isNaN(Number(filters.ratioMax))) {
        if (item.creditRatio > Number(filters.ratioMax)) return false;
      }

      if (filters.merchantNatures.length > 0) {
        if (!filters.merchantNatures.includes(item.merchantNature)) return false;
      }

      if (filters.riskStatuses.length > 0) {
        if (!filters.riskStatuses.includes(item.riskStatus)) return false;
      }

      if (filters.branchCompany.trim()) {
        const kw = filters.branchCompany.trim().toLowerCase();
        if (!item.branchCompany.toLowerCase().includes(kw)) return false;
      }
      if (filters.operationCenter.trim()) {
        const kw = filters.operationCenter.trim().toLowerCase();
        if (!item.operationCenter.toLowerCase().includes(kw)) return false;
      }
      if (filters.groupNames.length > 0) {
        if (!filters.groupNames.includes(item.groupName)) return false;
      }
      if (filters.salespersonName.trim()) {
        const kw = filters.salespersonName.trim().toLowerCase();
        const matchName = item.salespersonName.toLowerCase().includes(kw);
        const matchAccount = (item.salespersonAccount || '').toLowerCase().includes(kw);
        if (!matchName && !matchAccount) return false;
      }

      if (filters.triggerDateStart) {
        const start = `${filters.triggerDateStart} 00:00:00`;
        if (item.disposalTriggerTime < start) return false;
      }
      if (filters.triggerDateEnd) {
        const end = `${filters.triggerDateEnd} 23:59:59`;
        if (item.disposalTriggerTime > end) return false;
      }

      return true;
    });
  }, [enrichedMerchants, filters]);

  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMerchants.slice(start, start + pageSize);
  }, [filteredMerchants, currentPage, pageSize]);

  const isAllCurrentPageSelected = useMemo(() => {
    if (paginatedList.length === 0) return false;
    return paginatedList.every((item) => selectedIds.includes(item.id));
  }, [paginatedList, selectedIds]);

  const handleToggleSelectAll = useCallback(() => {
    if (isAllCurrentPageSelected) {
      const pageIds = new Set(paginatedList.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    } else {
      const newIds = new Set(selectedIds);
      paginatedList.forEach((item) => newIds.add(item.id));
      setSelectedIds(Array.from(newIds));
    }
  }, [isAllCurrentPageSelected, paginatedList, selectedIds]);

  const handleToggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const selectedReleasableMerchants = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return enrichedMerchants.filter((m) => selectedSet.has(m.id) && m.riskStatus !== '已解除');
  }, [enrichedMerchants, selectedIds]);

  const openAddModal = useCallback(() => setIsAddModalOpen(true), []);
  const closeAddModal = useCallback(() => setIsAddModalOpen(false), []);

  const openSingleReleaseModal = useCallback((item: GuyueRiskMerchantItem) => {
    setSingleReleaseTarget(item);
  }, []);
  const closeSingleReleaseModal = useCallback(() => setSingleReleaseTarget(null), []);

  const openBatchReleaseModal = useCallback(() => {
    if (selectedReleasableMerchants.length === 0) {
      showToast('所选商户均已处于「已解除」状态，无需重复解除');
      return;
    }
    setIsBatchReleaseModalOpen(true);
  }, [selectedReleasableMerchants.length, showToast]);
  const closeBatchReleaseModal = useCallback(() => setIsBatchReleaseModalOpen(false), []);

  const openDetailModal = useCallback((item: GuyueRiskMerchantItem) => {
    setDetailTarget(item);
  }, []);
  const closeDetailModal = useCallback(() => setDetailTarget(null), []);

  const existingAggregateNos = useMemo(
    () => merchants.map((m) => m.aggregateMerchantNo),
    [merchants]
  );

  const handleAddMerchantsSubmit = useCallback(
    (payloads: AddRiskMerchantPayload[]) => {
      if (payloads.length === 0) return;
      addMerchantsBatch(payloads);
      closeAddModal();
      showToast(
        payloads.length === 1
          ? `风控商户「${payloads[0].merchantName}」添加成功`
          : `已成功添加 ${payloads.length} 家风控商户`
      );
    },
    [addMerchantsBatch, closeAddModal, showToast]
  );

  const handleConfirmSingleRelease = useCallback(
    (reason: string, operator: string = 'admin') => {
      if (!singleReleaseTarget) return;
      releaseSingleMerchant(singleReleaseTarget.id, reason, operator);
      showToast(`商户「${singleReleaseTarget.merchantName}」已审核解除处置并留痕`);
      closeSingleReleaseModal();
    },
    [releaseSingleMerchant, singleReleaseTarget, closeSingleReleaseModal, showToast]
  );

  const handleConfirmBatchRelease = useCallback(
    (reason: string, operator: string = 'admin') => {
      const ids = selectedReleasableMerchants.map((m) => m.id);
      if (ids.length === 0) return;
      releaseBatchMerchants(ids, reason, operator);
      showToast(`已成功为 ${ids.length} 家商户解除处置并写入审计记录`);
      clearSelection();
      closeBatchReleaseModal();
    },
    [releaseBatchMerchants, selectedReleasableMerchants, clearSelection, closeBatchReleaseModal, showToast]
  );

  const handleExportExcel = useCallback(() => {
    if (filteredMerchants.length === 0) {
      showToast('当前筛选无商户数据可导出');
      return;
    }

    const headers = [
      '序号',
      '商户名称',
      '经营名称',
      '聚合商户号',
      '三方商户号',
      '商户性质',
      '所属业务员',
      '所属业务员账号',
      '所属分公司',
      '所属运营中心',
      '所属集团',
      '近7天交易总额(元)',
      '近7天贷记卡金额(元)',
      '贷记卡占比',
      '风控状态',
      '上送禁用渠道',
      '处置执行动作',
      `降至解除线(<${riskConfig.merchantReleaseRate}%)需稀释金额(元)`,
      '处置触发时间',
      '解除时间',
      '解除操作人',
      '解除原因/说明',
      '纳管来源',
    ];

    const rows = filteredMerchants.map((item, idx) => [
      idx + 1,
      item.merchantName,
      item.operatingName,
      item.aggregateMerchantNo,
      item.thirdPartyMerchantNo || '—',
      item.merchantNature,
      item.salespersonName || '—',
      item.salespersonAccount || '—',
      item.branchCompany || '—',
      item.operationCenter || '—',
      item.groupName || '—',
      item.totalAmount.toFixed(2),
      item.creditAmount.toFixed(2),
      `${item.creditRatio}%`,
      item.riskStatus,
      item.zfbDisablePayChannels || '—',
      item.actionTaken || '正常',
      item.dilutionNeeded ? item.dilutionNeeded.toFixed(2) : '0.00',
      item.disposalTriggerTime,
      item.releaseTime || '—',
      item.releaseOperator || '—',
      item.releaseReason || '—',
      item.source,
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '谷雨计划风控商户表');

    const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    XLSX.writeFile(workbook, `谷雨计划风控商户表_${nowStr}.xlsx`);
  }, [filteredMerchants, riskConfig, showToast]);

  return {
    riskConfig,
    configVersion,
    filters,
    updateFilter,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    overviewStats,
    filteredMerchants,
    paginatedList,
    totalItems: filteredMerchants.length,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    selectedIds,
    isAllCurrentPageSelected,
    handleToggleSelectAll,
    handleToggleSelectOne,
    selectedReleasableMerchants,

    isAddModalOpen,
    openAddModal,
    closeAddModal,
    existingAggregateNos,
    handleAddMerchantsSubmit,

    singleReleaseTarget,
    openSingleReleaseModal,
    closeSingleReleaseModal,
    handleConfirmSingleRelease,

    isBatchReleaseModalOpen,
    openBatchReleaseModal,
    closeBatchReleaseModal,
    handleConfirmBatchRelease,

    detailTarget,
    openDetailModal,
    closeDetailModal,

    handleExportExcel,
    resetToInitial,
    toastMessage,
  };
}
