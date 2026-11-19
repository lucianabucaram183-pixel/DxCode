import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useGuyueRiskMerchantStore } from '../store/useGuyueRiskMerchantStore';
import {
  AddRiskMerchantPayload,
  GuyueRiskFilterParams,
  GuyueRiskMerchantItem,
} from '../types/guyueRiskMerchant';

export const INITIAL_RISK_FILTERS: GuyueRiskFilterParams = {
  merchantInfo: '',
  merchantNatures: [],
  riskStatuses: [],
  quickRatioTier: 'all',
  ratioMin: '',
  ratioMax: '',
  branchCompany: '全部',
  operationCenter: '全部',
  salespersonName: '',
  groupName: '全部',
  triggerDateStart: '',
  triggerDateEnd: '',
};

export const QUICK_RATIO_TABS = [
  { key: 'all', label: '全部风控商户' },
  { key: 'gte_60', label: '超限处置区 (≥60%)' },
  { key: '55_60', label: '高危受限区 (55%~60%)' },
  { key: '50_55', label: '预警关注区 (50%~55%)' },
  { key: 'released', label: '已解除处置' },
];

export const RISK_STATUS_OPTIONS = [
  { value: '处置中', label: '处置中' },
  { value: '受限', label: '受限' },
  { value: '待恢复', label: '待恢复' },
  { value: '已解除', label: '已解除' },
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
  const {
    merchants,
    addMerchant,
    releaseSingleMerchant,
    releaseBatchMerchants,
    resetToInitial,
  } = useGuyueRiskMerchantStore();

  const [filters, setFilters] = useState<GuyueRiskFilterParams>({ ...INITIAL_RISK_FILTERS });
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  // 临时消息提示
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  }, []);

  // 分页状态
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 选中商户 ID 集合
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 模态弹窗状态
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [singleReleaseTarget, setSingleReleaseTarget] = useState<GuyueRiskMerchantItem | null>(null);
  const [isBatchReleaseModalOpen, setIsBatchReleaseModalOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<GuyueRiskMerchantItem | null>(null);

  // 更新单个筛选参数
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

  // 统计概览计算（基于全量数据）
  const overviewStats = useMemo(() => {
    let totalCount = merchants.length;
    let exceededCount = 0;
    let highRiskCount = 0;
    let warningCount = 0;
    let releasedCount = 0;

    merchants.forEach((m) => {
      if (m.riskStatus === '已解除') {
        releasedCount += 1;
      } else if (m.creditRatio >= 60.0) {
        exceededCount += 1;
      } else if (m.creditRatio >= 55.0) {
        highRiskCount += 1;
      } else {
        warningCount += 1;
      }
    });

    return {
      totalCount,
      exceededCount,
      highRiskCount,
      warningCount,
      releasedCount,
    };
  }, [merchants]);

  // 列表多维过滤
  const filteredMerchants = useMemo(() => {
    return merchants.filter((item) => {
      // 1. 文本模糊搜索（商户名/经营名/聚合商户号）
      if (filters.merchantInfo.trim()) {
        const query = filters.merchantInfo.trim().toLowerCase();
        const matchName = item.merchantName.toLowerCase().includes(query);
        const matchOperating = item.operatingName.toLowerCase().includes(query);
        const matchNo = item.aggregateMerchantNo.toLowerCase().includes(query);
        if (!matchName && !matchOperating && !matchNo) return false;
      }

      // 2. 贷记卡占比快捷 Tab
      if (filters.quickRatioTier === 'gte_60') {
        if (item.riskStatus === '已解除' || item.creditRatio < 60.0) return false;
      } else if (filters.quickRatioTier === '55_60') {
        if (item.riskStatus === '已解除' || item.creditRatio < 55.0 || item.creditRatio >= 60.0)
          return false;
      } else if (filters.quickRatioTier === '50_55') {
        if (item.riskStatus === '已解除' || item.creditRatio < 50.0 || item.creditRatio >= 55.0)
          return false;
      } else if (filters.quickRatioTier === 'released') {
        if (item.riskStatus !== '已解除') return false;
      }

      // 3. 贷记卡占比区间精确搜索
      if (filters.ratioMin && !isNaN(Number(filters.ratioMin))) {
        if (item.creditRatio < Number(filters.ratioMin)) return false;
      }
      if (filters.ratioMax && !isNaN(Number(filters.ratioMax))) {
        if (item.creditRatio > Number(filters.ratioMax)) return false;
      }

      // 4. 商户性质多选
      if (filters.merchantNatures.length > 0) {
        if (!filters.merchantNatures.includes(item.merchantNature)) return false;
      }

      // 5. 风控状态多选
      if (filters.riskStatuses.length > 0) {
        if (!filters.riskStatuses.includes(item.riskStatus)) return false;
      }

      // 6. 组织归属
      if (filters.branchCompany && filters.branchCompany !== '全部') {
        if (item.branchCompany !== filters.branchCompany) return false;
      }
      if (filters.operationCenter && filters.operationCenter !== '全部') {
        if (item.operationCenter !== filters.operationCenter) return false;
      }
      if (filters.groupName && filters.groupName !== '全部') {
        if (item.groupName !== filters.groupName) return false;
      }
      if (filters.salespersonName.trim()) {
        if (!item.salespersonName.includes(filters.salespersonName.trim())) return false;
      }

      // 7. 处置触发时间区间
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
  }, [merchants, filters]);

  // 分页切片
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMerchants.slice(start, start + pageSize);
  }, [filteredMerchants, currentPage, pageSize]);

  // Checkbox 选择逻辑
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

  // 已选商户中可执行解除处置的有效商户列表（过滤掉已解除的商户）
  const selectedReleasableMerchants = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return merchants.filter((m) => selectedSet.has(m.id) && m.riskStatus !== '已解除');
  }, [merchants, selectedIds]);

  // 模态弹窗控制
  const openAddModal = useCallback(() => setIsAddModalOpen(true), []);
  const closeAddModal = useCallback(() => setIsAddModalOpen(false), []);

  const openSingleReleaseModal = useCallback((item: GuyueRiskMerchantItem) => {
    setSingleReleaseTarget(item);
  }, []);
  const closeSingleReleaseModal = useCallback(() => setSingleReleaseTarget(null), []);

  const openBatchReleaseModal = useCallback(() => {
    if (selectedReleasableMerchants.length === 0) {
      alert('所选商户均已处于「已解除」状态，无需重复解除');
      return;
    }
    setIsBatchReleaseModalOpen(true);
  }, [selectedReleasableMerchants.length]);
  const closeBatchReleaseModal = useCallback(() => setIsBatchReleaseModalOpen(false), []);

  const openDetailModal = useCallback((item: GuyueRiskMerchantItem) => {
    setDetailTarget(item);
  }, []);
  const closeDetailModal = useCallback(() => setDetailTarget(null), []);

  // 执行手动添加
  const handleAddMerchantSubmit = useCallback(
    (payload: AddRiskMerchantPayload) => {
      addMerchant(payload);
      closeAddModal();
      showToast(`风控商户「${payload.merchantName}」添加成功！`);
    },
    [addMerchant, closeAddModal, showToast]
  );

  // 执行单笔解除
  const handleConfirmSingleRelease = useCallback(
    (reason: string, operator: string = 'admin') => {
      if (!singleReleaseTarget) return;
      releaseSingleMerchant(singleReleaseTarget.id, reason, operator);
      showToast(`商户「${singleReleaseTarget.merchantName}」已成功解除处置！`);
      closeSingleReleaseModal();
    },
    [releaseSingleMerchant, singleReleaseTarget, closeSingleReleaseModal, showToast]
  );

  // 执行批量解除
  const handleConfirmBatchRelease = useCallback(
    (reason: string, operator: string = 'admin') => {
      const ids = selectedReleasableMerchants.map((m) => m.id);
      if (ids.length === 0) return;
      releaseBatchMerchants(ids, reason, operator);
      showToast(`已成功为 ${ids.length} 家商户解除处置状态！`);
      clearSelection();
      closeBatchReleaseModal();
    },
    [releaseBatchMerchants, selectedReleasableMerchants, clearSelection, closeBatchReleaseModal, showToast]
  );

  // 导出 Excel
  const handleExportExcel = useCallback(() => {
    if (filteredMerchants.length === 0) {
      alert('当前筛选无商户数据可导出');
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
      '所属分公司',
      '所属运营中心',
      '所属集团',
      '累计交易金额(元)',
      '贷记卡交易金额(元)',
      '贷记卡占比',
      '风控状态',
      '处置执行动作',
      '需稀释金额(元)',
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
      item.branchCompany || '—',
      item.operationCenter || '—',
      item.groupName || '—',
      item.totalAmount.toFixed(2),
      item.creditAmount.toFixed(2),
      `${item.creditRatio}%`,
      item.riskStatus,
      item.actionTaken || '正常',
      item.dilutionNeeded ? item.dilutionNeeded.toFixed(2) : '0.00',
      item.disposalTriggerTime,
      item.releaseTime || '—',
      item.releaseOperator || '—',
      item.releaseReason || '—',
      item.source,
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = [
      { wch: 8 },  // 序号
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
      { wch: 12 }, // 风控状态
      { wch: 28 }, // 处置执行动作
      { wch: 16 }, // 需稀释金额
      { wch: 20 }, // 处置触发时间
      { wch: 20 }, // 解除时间
      { wch: 14 }, // 解除操作人
      { wch: 28 }, // 解除原因
      { wch: 14 }, // 纳管来源
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '谷雨计划风控商户表');

    const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const fileName = `谷雨计划风控商户表_${nowStr}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }, [filteredMerchants]);

  return {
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

    // 模态弹窗
    isAddModalOpen,
    openAddModal,
    closeAddModal,
    handleAddMerchantSubmit,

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
