import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useGuyueRiskRecordStore } from '../store/useGuyueRiskRecordStore';
import {
  GuyueRiskBasisCategory,
  GuyueRiskRecordCategory,
  GuyueRiskRecordFilterParams,
  GuyueRiskRecordItem,
} from '../types/guyueRiskRecord';
import {
  BRANCH_OPTIONS,
  GROUP_OPTIONS,
  OP_CENTER_OPTIONS,
} from './useGuyueRiskMerchantViewModel';

export { BRANCH_OPTIONS, GROUP_OPTIONS, OP_CENTER_OPTIONS };

export const RECORD_CATEGORY_OPTIONS = [
  { value: '系统自动风控', label: '系统自动风控' },
  { value: '系统自动解除', label: '系统自动解除' },
  { value: '人工手动风控', label: '人工手动风控' },
  { value: '人工手动解除', label: '人工手动解除' },
];

export const QUICK_RECORD_TABS = [
  { key: 'all', label: '全部操作记录' },
  { key: 'sys_risk', label: '系统自动风控' },
  { key: 'sys_release', label: '系统自动解除' },
  { key: 'manual_risk', label: '人工手动风控' },
  { key: 'manual_release', label: '人工手动解除' },
];

export const OPERATOR_TYPE_OPTIONS = [
  { value: '全部', label: '全部操作源' },
  { value: '系统自动', label: '系统自动引擎' },
  { value: '人工操作人', label: '人工审核操作人' },
];

export const BASIS_CATEGORY_OPTIONS = [
  { value: '全部', label: '全部依据分类' },
  { value: '系统指标超限', label: '系统指标超限' },
  { value: '流水自然稀释', label: '流水自然稀释' },
  { value: '真实凭据核验', label: '真实凭据核验' },
  { value: '实地走访排查', label: '实地走访排查' },
  { value: '机构专项特批', label: '机构专项特批' },
  { value: '外部协查纳管', label: '外部协查纳管' },
];

const INITIAL_FILTERS: GuyueRiskRecordFilterParams = {
  merchantInfo: '',
  categories: [],
  subTypes: [],
  beforeStatuses: [],
  afterStatuses: [],
  operatorType: '全部',
  branchCompany: '全部',
  operationCenter: '全部',
  salespersonName: '',
  groupName: '全部',
  basisCategory: '全部',
  dateStart: '',
  dateEnd: '',
  quickCategory: 'all',
};

export function useGuyueRiskRecordViewModel() {
  const { records, resetToInitial } = useGuyueRiskRecordStore();

  const [filters, setFilters] = useState<GuyueRiskRecordFilterParams>(INITIAL_FILTERS);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTarget, setDetailTarget] = useState<GuyueRiskRecordItem | null>(null);

  const toggleFilterExpanded = useCallback(() => {
    setIsFilterExpanded((prev) => !prev);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof GuyueRiskRecordFilterParams>(key: K, value: GuyueRiskRecordFilterParams[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  }, []);

  // 1. 大盘 KPI 统计概况
  const overviewStats = useMemo(() => {
    const totalCount = records.length;
    let systemCount = 0;
    let manualCount = 0;
    let recent7DaysCount = 0;

    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;

    records.forEach((r) => {
      if (r.category === '系统自动风控' || r.category === '系统自动解除') {
        systemCount++;
      } else {
        manualCount++;
      }

      const recTime = new Date(r.createdAt.replace(/-/g, '/')).getTime();
      if (!isNaN(recTime) && recTime >= sevenDaysAgo) {
        recent7DaysCount++;
      }
    });

    return {
      totalCount,
      systemCount,
      manualCount,
      recent7DaysCount,
    };
  }, [records]);

  // 2. 复合过滤结果
  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      // 快捷 Tab 过滤
      if (filters.quickCategory === 'sys_risk' && item.category !== '系统自动风控') return false;
      if (filters.quickCategory === 'sys_release' && item.category !== '系统自动解除') return false;
      if (filters.quickCategory === 'manual_risk' && item.category !== '人工手动风控') return false;
      if (filters.quickCategory === 'manual_release' && item.category !== '人工手动解除') return false;

      // 关键字搜索 (商户名称 / 经营名称 / 聚合商户号 / 记录单号 / 三方商户号)
      if (filters.merchantInfo.trim()) {
        const kw = filters.merchantInfo.trim().toLowerCase();
        const match =
          item.merchantName.toLowerCase().includes(kw) ||
          item.operatingName.toLowerCase().includes(kw) ||
          item.aggregateMerchantNo.toLowerCase().includes(kw) ||
          item.thirdPartyMerchantNo.toLowerCase().includes(kw) ||
          item.recordNo.toLowerCase().includes(kw);
        if (!match) return false;
      }

      // 大类多选过滤
      if (filters.categories.length > 0 && !filters.categories.includes(item.category)) {
        return false;
      }

      // 操作人类型过滤
      if (filters.operatorType === '系统自动') {
        if (!item.operator.includes('系统')) return false;
      } else if (filters.operatorType === '人工操作人') {
        if (item.operator.includes('系统')) return false;
      }

      // 组织归属
      if (filters.branchCompany !== '全部' && item.branchCompany !== filters.branchCompany) {
        return false;
      }
      if (filters.operationCenter !== '全部' && item.operationCenter !== filters.operationCenter) {
        return false;
      }
      if (filters.groupName !== '全部' && item.groupName !== filters.groupName) {
        return false;
      }
      if (filters.salespersonName.trim()) {
        const kw = filters.salespersonName.trim().toLowerCase();
        if (!item.salespersonName.toLowerCase().includes(kw)) return false;
      }

      // 依据分类
      if (filters.basisCategory !== '全部' && item.basisCategory !== filters.basisCategory) {
        return false;
      }

      // 时间范围
      if (filters.dateStart) {
        const itemDate = item.createdAt.slice(0, 10);
        if (itemDate < filters.dateStart) return false;
      }
      if (filters.dateEnd) {
        const itemDate = item.createdAt.slice(0, 10);
        if (itemDate > filters.dateEnd) return false;
      }

      return true;
    });
  }, [records, filters]);

  // 3. 分页切片
  const totalItems = filteredRecords.length;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // 4. Excel 导出审计日志
  const handleExportExcel = useCallback(() => {
    const rows = filteredRecords.map((item, idx) => ({
      序号: idx + 1,
      记录流水号: item.recordNo,
      发生时间: item.createdAt,
      事件大类: item.category,
      事件细项: item.subType,
      商户名称: item.merchantName,
      经营名称: item.operatingName,
      聚合商户号: item.aggregateMerchantNo,
      三方商户号: item.thirdPartyMerchantNo,
      商户性质: item.merchantNature,
      所属分公司: item.branchCompany,
      所属运营中心: item.operationCenter,
      所属业务员: item.salespersonName,
      所属集团: item.groupName,
      流转前状态: item.beforeStatus,
      流转后状态: item.afterStatus,
      当时总交易额_元: item.totalAmountSnapshot,
      当时贷记卡额_元: item.creditAmountSnapshot,
      当时贷记卡占比: `${item.creditRatioSnapshot.toFixed(2)}%`,
      触发阈值线: `${item.triggeredThreshold.toFixed(0)}%`,
      执行动作: item.actionTaken,
      依据分类: item.basisCategory,
      审批单号: item.approvalNo || '-',
      说明与原因: item.reason,
      操作人: item.operator,
      操作人角色: item.operatorRole || '-',
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '谷雨计划风控操作记录');

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    XLSX.writeFile(workbook, `谷雨计划风控操作记录_${dateStr}.xlsx`);
  }, [filteredRecords]);

  return {
    records,
    overviewStats,
    filters,
    updateFilter,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    filteredRecords,
    paginatedRecords,
    totalItems,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    detailTarget,
    openDetailModal: (item: GuyueRiskRecordItem) => setDetailTarget(item),
    closeDetailModal: () => setDetailTarget(null),

    handleExportExcel,
    resetToInitial,
  };
}
