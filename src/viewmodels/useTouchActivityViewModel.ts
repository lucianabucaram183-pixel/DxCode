import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useTouchActivityStore } from '../store/useTouchActivityStore';
import {
  ActivityItem,
  ActivityStatus,
  ActivityType,
  TouchActivityFilterParams,
  ActivityStatSummary,
} from '../types/touchActivity';

export const INITIAL_ACTIVITY_FILTERS: TouchActivityFilterParams = {
  activityName: '',
  activityCode: '',
  activityType: '',
  status: '',
  channel: '',
  startDate: '',
  endDate: '',
};

export const ACTIVITY_STATUS_OPTIONS: { value: string; label: string; color: string }[] = [
  { value: '全部', label: '全部状态', color: 'slate' },
  { value: '进行中', label: '进行中', color: 'emerald' },
  { value: '未开始', label: '未开始', color: 'blue' },
  { value: '已暂停', label: '已暂停', color: 'amber' },
  { value: '已结束', label: '已结束', color: 'slate' },
];

export const ACTIVITY_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: '全部', label: '全部类型' },
  { value: '碰一下立减', label: '碰一下立减' },
  { value: '交易返现激励', label: '交易返现激励' },
  { value: '费率补贴', label: '费率补贴' },
  { value: '首刷立奖', label: '首刷立奖' },
  { value: '扫码领红包', label: '扫码领红包' },
  { value: '其他营销', label: '其他营销' },
];

export const CHANNEL_OPTIONS: { value: string; label: string }[] = [
  { value: '全部', label: '全部通道' },
  { value: '支付宝碰一下', label: '支付宝碰一下' },
  { value: '微信支付', label: '微信支付' },
  { value: '华夏自收单', label: '华夏自收单' },
  { value: '兴业银行', label: '兴业银行' },
  { value: '平安银行', label: '平安银行' },
];

export function useTouchActivityViewModel() {
  const activities = useTouchActivityStore((state) => state.activities);
  const addActivity = useTouchActivityStore((state) => state.addActivity);
  const updateActivity = useTouchActivityStore((state) => state.updateActivity);
  const deleteActivity = useTouchActivityStore((state) => state.deleteActivity);
  const batchDeleteActivities = useTouchActivityStore((state) => state.batchDeleteActivities);
  const toggleActivityStatus = useTouchActivityStore((state) => state.toggleActivityStatus);

  // ─── 筛选条件 ───
  const [filters, setFilters] = useState<TouchActivityFilterParams>({ ...INITIAL_ACTIVITY_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState<TouchActivityFilterParams>({ ...INITIAL_ACTIVITY_FILTERS });

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // ─── 多选 ───
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── 弹窗控制 ───
  const [detailModal, setDetailModal] = useState<{ isOpen: boolean; data: ActivityItem | null }>({
    isOpen: false,
    data: null,
  });

  const [formModal, setFormModal] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    data: ActivityItem | null;
  }>({
    isOpen: false,
    mode: 'add',
    data: null,
  });

  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    ids: string[];
    title: string;
  }>({
    isOpen: false,
    ids: [],
    title: '',
  });

  // ─── 过滤后数据 ───
  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      if (appliedFilters.activityName) {
        const query = appliedFilters.activityName.trim().toLowerCase();
        if (!item.activityName.toLowerCase().includes(query)) return false;
      }
      if (appliedFilters.activityCode) {
        const query = appliedFilters.activityCode.trim().toLowerCase();
        if (!item.activityCode.toLowerCase().includes(query)) return false;
      }
      if (appliedFilters.activityType && appliedFilters.activityType !== '全部') {
        if (item.activityType !== appliedFilters.activityType) return false;
      }
      if (appliedFilters.status && appliedFilters.status !== '全部') {
        if (item.status !== appliedFilters.status) return false;
      }
      if (appliedFilters.channel && appliedFilters.channel !== '全部') {
        if (item.applicableChannel !== appliedFilters.channel && item.applicableChannel !== '全部通道') {
          return false;
        }
      }
      if (appliedFilters.startDate) {
        if (item.startDate < appliedFilters.startDate) return false;
      }
      if (appliedFilters.endDate) {
        if (item.endDate > appliedFilters.endDate) return false;
      }
      return true;
    });
  }, [activities, appliedFilters]);

  // ─── 分页切片 ───
  const paginatedActivities = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredActivities.slice(start, start + pageSize);
  }, [filteredActivities, currentPage, pageSize]);

  // ─── 统计指标 ───
  const summary: ActivityStatSummary = useMemo(() => {
    const totalCount = activities.length;
    const runningCount = activities.filter((a) => a.status === '进行中').length;
    const totalBudget = activities.reduce((acc, curr) => acc + (curr.budget || 0), 0);
    const usedBudget = activities.reduce((acc, curr) => acc + (curr.usedBudget || 0), 0);
    const totalMerchants = activities.reduce((acc, curr) => acc + (curr.merchantCount || 0), 0);

    return {
      totalCount,
      runningCount,
      totalBudget,
      usedBudget,
      totalMerchants,
    };
  }, [activities]);

  // ─── 查询 / 重置 ───
  const handleSearch = useCallback(() => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
    setSelectedIds([]);
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilters({ ...INITIAL_ACTIVITY_FILTERS });
    setAppliedFilters({ ...INITIAL_ACTIVITY_FILTERS });
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleFilterChange = useCallback((field: keyof TouchActivityFilterParams, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleDateRangeChange = useCallback((start: string, end: string) => {
    setFilters((prev) => ({
      ...prev,
      startDate: start,
      endDate: end,
    }));
  }, []);

  // ─── 多选交互 ───
  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === paginatedActivities.length && paginatedActivities.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedActivities.map((a) => a.id));
    }
  }, [selectedIds, paginatedActivities]);

  const toggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  // ─── 查看详情 ───
  const openDetail = useCallback((item: ActivityItem) => {
    setDetailModal({ isOpen: true, data: item });
  }, []);

  const closeDetail = useCallback(() => {
    setDetailModal({ isOpen: false, data: null });
  }, []);

  // ─── 表单弹窗 ───
  const openCreateModal = useCallback(() => {
    setFormModal({ isOpen: true, mode: 'add', data: null });
  }, []);

  const openEditModal = useCallback((item: ActivityItem) => {
    setFormModal({ isOpen: true, mode: 'edit', data: item });
  }, []);

  const closeFormModal = useCallback(() => {
    setFormModal({ isOpen: false, mode: 'add', data: null });
  }, []);

  const handleSaveForm = useCallback(
    (formData: {
      activityName: string;
      activityType: ActivityType;
      applicableChannel: string;
      applicableScope: string;
      startDate: string;
      endDate: string;
      budget: number;
      subsidyRule: string;
      status: ActivityStatus;
      creator: string;
      remark?: string;
    }) => {
      if (formModal.mode === 'add') {
        addActivity(formData);
      } else if (formModal.data) {
        updateActivity(formModal.data.id, formData);
      }
      closeFormModal();
    },
    [formModal, addActivity, updateActivity, closeFormModal]
  );

  // ─── 状态切换 ───
  const handleToggleStatus = useCallback(
    (item: ActivityItem) => {
      let nextStatus: ActivityStatus = '进行中';
      if (item.status === '进行中') {
        nextStatus = '已暂停';
      } else if (item.status === '已暂停' || item.status === '未开始') {
        nextStatus = '进行中';
      } else {
        // 已结束不可切换或恢复为未开始
        return;
      }
      toggleActivityStatus(item.id, nextStatus);
    },
    [toggleActivityStatus]
  );

  // ─── 删除确认 ───
  const openSingleDelete = useCallback((item: ActivityItem) => {
    setDeleteConfirm({
      isOpen: true,
      ids: [item.id],
      title: `确认删除活动「${item.activityName}」吗？删除后不可恢复。`,
    });
  }, []);

  const openBatchDelete = useCallback(() => {
    if (selectedIds.length === 0) return;
    setDeleteConfirm({
      isOpen: true,
      ids: selectedIds,
      title: `确认批量删除已选中的 ${selectedIds.length} 个活动吗？删除后不可恢复。`,
    });
  }, [selectedIds]);

  const closeDeleteConfirm = useCallback(() => {
    setDeleteConfirm({ isOpen: false, ids: [], title: '' });
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deleteConfirm.ids.length === 1) {
      deleteActivity(deleteConfirm.ids[0]);
    } else {
      batchDeleteActivities(deleteConfirm.ids);
    }
    setSelectedIds((prev) => prev.filter((id) => !deleteConfirm.ids.includes(id)));
    closeDeleteConfirm();
  }, [deleteConfirm, deleteActivity, batchDeleteActivities, closeDeleteConfirm]);

  // ─── 导出 Excel ───
  const handleExportExcel = useCallback(() => {
    const exportData = filteredActivities.map((item, index) => ({
      序号: index + 1,
      活动编号: item.activityCode,
      活动名称: item.activityName,
      活动类型: item.activityType,
      适用通道: item.applicableChannel,
      适用范围: item.applicableScope,
      活动开始时间: item.startDate,
      活动结束时间: item.endDate,
      '总预算(元)': item.budget,
      '已消耗预算(元)': item.usedBudget,
      预算消耗率: `${((item.usedBudget / (item.budget || 1)) * 100).toFixed(1)}%`,
      参与商户数: item.merchantCount,
      活动状态: item.status,
      创建人: item.creator,
      创建时间: item.createdAt,
      激励规则: item.subsidyRule,
      备注说明: item.remark || '—',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '运营活动管理列表');

    // 自动列宽
    const maxCols = Object.keys(exportData[0] || {}).length;
    const colWidths = Array.from({ length: maxCols }, () => ({ wch: 18 }));
    worksheet['!cols'] = colWidths;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(workbook, `运营活动管理列表_${dateStr}.xlsx`);
  }, [filteredActivities]);

  return {
    filters,
    currentPage,
    pageSize,
    selectedIds,
    filteredActivities,
    paginatedActivities,
    total: filteredActivities.length,
    summary,
    detailModal,
    formModal,
    deleteConfirm,
    setCurrentPage,
    setPageSize,
    handleSearch,
    handleReset,
    handleFilterChange,
    handleDateRangeChange,
    toggleSelectAll,
    toggleSelectOne,
    openDetail,
    closeDetail,
    openCreateModal,
    openEditModal,
    closeFormModal,
    handleSaveForm,
    handleToggleStatus,
    openSingleDelete,
    openBatchDelete,
    closeDeleteConfirm,
    handleConfirmDelete,
    handleExportExcel,
  };
}
