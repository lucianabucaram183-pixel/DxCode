import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  MerchantPreCheckItem,
  PreCheckFilterState,
  QuickTimeRange,
  PreCheckStatus,
  MerchantStatus,
  EntryType,
  PreCheckDeviceType,
  PreCheckChannel,
} from '../types/merchantPreCheck';
import { getPreCheckRecords, savePreCheckRecords } from '../utils/merchantPreCheckStorage';

export const calculateQuickDateRange = (range: QuickTimeRange): { start: string; end: string } => {
  const now = new Date();
  const format = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const endStr = format(now);

  if (range === '本日') {
    return { start: endStr, end: endStr };
  } else if (range === '本周') {
    const day = now.getDay() || 7; // 周一为1，周日为7
    const monday = new Date(now);
    monday.setDate(now.getDate() - day + 1);
    return { start: format(monday), end: endStr };
  } else if (range === '本月') {
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: format(firstDay), end: endStr };
  } else if (range === '本年') {
    const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
    return { start: format(firstDayOfYear), end: endStr };
  }
  return { start: '', end: '' };
};

export const INITIAL_FILTERS: PreCheckFilterState = {
  merchantName: '',
  merchantId: '',
  preCheckStatus: '全部',
  merchantStatus: '正常',
  entryType: '全部',
  deviceType: '全部',
  channel: '全部',
  quickTime: '本日',
  startDate: '2026-10-01',
  endDate: '2028-10-26',
};

export function useMerchantPreCheckViewModel() {
  const [records, setRecords] = useState<MerchantPreCheckItem[]>([]);
  const [filters, setFilters] = useState<PreCheckFilterState>(INITIAL_FILTERS);
  const [activeFilters, setActiveFilters] = useState<PreCheckFilterState>(INITIAL_FILTERS);

  // 分页状态
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // 弹窗状态 (驳回原因查看弹窗)
  const [rejectModalItem, setRejectModalItem] = useState<MerchantPreCheckItem | null>(null);

  // 加载数据
  useEffect(() => {
    const data = getPreCheckRecords();
    setRecords(data);
  }, []);

  // 处理快捷时间切换
  const handleQuickTimeChange = useCallback((range: QuickTimeRange) => {
    const dateRange = calculateQuickDateRange(range);
    setFilters(prev => ({
      ...prev,
      quickTime: range,
      startDate: dateRange.start,
      endDate: dateRange.end,
    }));
  }, []);

  // 更新单个筛选字段
  const updateFilter = useCallback(<K extends keyof PreCheckFilterState>(key: K, value: PreCheckFilterState[K]) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  // 执行筛选
  const handleSearch = useCallback(() => {
    setActiveFilters({ ...filters });
    setCurrentPage(1);
  }, [filters]);

  // 重置筛选
  const handleReset = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setActiveFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  }, []);

  // 过滤后的数据列表
  const filteredRecords = useMemo(() => {
    return records.filter(item => {
      // 商户名称模糊匹配
      if (activeFilters.merchantName.trim()) {
        const keyword = activeFilters.merchantName.trim().toLowerCase();
        if (!item.merchantName.toLowerCase().includes(keyword)) {
          return false;
        }
      }

      // 商户ID精确/模糊匹配
      if (activeFilters.merchantId.trim()) {
        const idKeyword = activeFilters.merchantId.trim();
        if (!item.merchantId.includes(idKeyword)) {
          return false;
        }
      }

      // 预检状态
      if (activeFilters.preCheckStatus !== '全部') {
        if (item.preCheckStatus !== activeFilters.preCheckStatus) {
          return false;
        }
      }

      // 商户状态
      if (activeFilters.merchantStatus !== '全部') {
        if (item.merchantStatus !== activeFilters.merchantStatus) {
          return false;
        }
      }

      // 入网类型 (新增)
      if (activeFilters.entryType !== '全部') {
        if (item.entryType !== activeFilters.entryType) {
          return false;
        }
      }

      // 设备类型
      if (activeFilters.deviceType !== '全部') {
        if (item.deviceType !== activeFilters.deviceType) {
          return false;
        }
      }

      // 入网通道 (原所属通道)
      if (activeFilters.channel !== '全部') {
        if (item.channel !== activeFilters.channel) {
          return false;
        }
      }

      // 日期范围过滤 (以 submitTime YYYY.MM.DD 格式进行比较)
      if (activeFilters.startDate && activeFilters.endDate) {
        const itemDateStr = item.submitTime.slice(0, 10).replace(/\./g, '-');
        if (itemDateStr < activeFilters.startDate || itemDateStr > activeFilters.endDate) {
          return false;
        }
      }

      return true;
    });
  }, [records, activeFilters]);

  // 分页计算
  const total = filteredRecords.length;
  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredRecords.slice(startIndex, startIndex + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  return {
    filters,
    updateFilter,
    handleQuickTimeChange,
    handleSearch,
    handleReset,
    records: paginatedRecords,
    total,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    rejectModalItem,
    setRejectModalItem,
  };
}
