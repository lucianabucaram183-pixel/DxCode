import { useCallback, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '../store/useAuthStore';
import {
  DEFAULT_NATIONWIDE_REGION,
  useSpeakerBroadcastStore,
} from '../store/useSpeakerBroadcastStore';
import {
  SpeakerBroadcastConfigItem,
  SpeakerBroadcastFilterState,
  SpeakerBroadcastFormValues,
  SpeakerDeviceFilterType,
} from '../types/speakerBroadcast';

export const INITIAL_FILTER_STATE: SpeakerBroadcastFilterState = {
  templateName: '',
  deviceType: '全部',
  activityTags: [],
  region: DEFAULT_NATIONWIDE_REGION,
  operator: '',
  createTimeRange: ['', ''],
  updater: '',
  updateTimeRange: ['', ''],
};

export function useSpeakerBroadcastViewModel() {
  const configs = useSpeakerBroadcastStore((state) => state.configs);
  const addConfig = useSpeakerBroadcastStore((state) => state.addConfig);
  const updateConfig = useSpeakerBroadcastStore((state) => state.updateConfig);
  const deleteConfig = useSpeakerBroadcastStore((state) => state.deleteConfig);

  const authUser = useAuthStore((state) => state.user);
  const currentOperator = authUser?.username || localStorage.getItem('user_name') || 'admin';

  // ─── 1. 筛选条件状态 ───
  const [filters, setFilters] = useState<SpeakerBroadcastFilterState>(INITIAL_FILTER_STATE);

  // ─── 2. 分页状态 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 3. 弹窗状态 ───
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'detail'>('add');
  const [editingItem, setEditingItem] = useState<SpeakerBroadcastConfigItem | null>(null);

  // ─── 4. 删除确认弹窗状态 ───
  const [deleteTarget, setDeleteTarget] = useState<SpeakerBroadcastConfigItem | null>(null);

  // ─── 5. Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToastMsg({ type, message });
      toastTimerRef.current = setTimeout(() => {
        setToastMsg(null);
      }, 3000);
    },
    []
  );

  // ─── 6. 筛选过滤计算 ───
  const filteredConfigs = useMemo(() => {
    return configs.filter((item) => {
      // 2.1 模板名称：模糊搜索
      if (
        filters.templateName.trim() &&
        !item.templateName.toLowerCase().includes(filters.templateName.trim().toLowerCase())
      ) {
        return false;
      }

      // 2.2 设备类型：单选（全部、华智融云音响、碰一下云音箱）
      if (filters.deviceType !== '全部' && item.deviceType !== filters.deviceType) {
        return false;
      }

      // 2.3 活动标签：多选（包含任意所选项）
      if (filters.activityTags.length > 0) {
        const itemTags = item.activityTagNames || [];
        const hasOverlap = filters.activityTags.some((filterTag) =>
          itemTags.some(
            (tag) =>
              tag.toLowerCase().includes(filterTag.toLowerCase()) ||
              filterTag.toLowerCase().includes(tag.toLowerCase())
          )
        );
        if (!hasOverlap) return false;
      }

      // 2.4 生效区域：省市县多选匹配
      if (!filters.region.allProvinces && filters.region.provinces.length > 0) {
        if (!item.region.allProvinces) {
          const provOverlap = filters.region.provinces.some((p) =>
            (item.region.provinces || []).includes(p)
          );
          if (!provOverlap) return false;
        }
      }

      // 2.5 操作人：模糊搜索
      if (
        filters.operator.trim() &&
        !item.operator.toLowerCase().includes(filters.operator.trim().toLowerCase())
      ) {
        return false;
      }

      // 2.6 创建时间范围过滤
      if (filters.createTimeRange[0] && filters.createTimeRange[1]) {
        const itemDate = item.createdAt.slice(0, 10);
        if (itemDate < filters.createTimeRange[0] || itemDate > filters.createTimeRange[1]) {
          return false;
        }
      }

      // 2.7 更新人：模糊搜索
      if (
        filters.updater.trim() &&
        !item.updater.toLowerCase().includes(filters.updater.trim().toLowerCase())
      ) {
        return false;
      }

      // 2.8 更新时间范围过滤
      if (filters.updateTimeRange[0] && filters.updateTimeRange[1]) {
        const itemDate = item.updatedAt.slice(0, 10);
        if (itemDate < filters.updateTimeRange[0] || itemDate > filters.updateTimeRange[1]) {
          return false;
        }
      }

      return true;
    });
  }, [configs, filters]);

  // ─── 7. 分页切片 ───
  const totalItems = filteredConfigs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedConfigs = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredConfigs.slice(start, start + pageSize);
  }, [filteredConfigs, safeCurrentPage, pageSize]);

  // ─── 8. 筛选器更新方法 ───
  const handleFilterChange = useCallback(
    <K extends keyof SpeakerBroadcastFilterState>(
      key: K,
      value: SpeakerBroadcastFilterState[K]
    ) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTER_STATE);
    setCurrentPage(1);
    showToast('已重置筛选项', 'info');
  }, [showToast]);

  // ─── 9. 导出 Excel（与列表字段一致，导出筛选后的所有数据） ───
  const handleExportExcel = useCallback(() => {
    if (filteredConfigs.length === 0) {
      showToast('当前筛选条件下暂无数据可导出', 'info');
      return;
    }

    const exportRows = filteredConfigs.map((item, idx) => ({
      序号: idx + 1,
      模板名称: item.templateName,
      设备类型: item.deviceType,
      关联活动标签: item.activityTagNames.join('、'),
      生效区域: item.region.summary,
      微信支付播报内容: `${item.wechatBroadcast} xx.xx元`,
      支付宝播报内容: `${item.alipayBroadcast} xx.xx元`,
      云闪付播报内容: `${item.unionpayBroadcast} xx.xx元`,
      抖音支付播报内容: `${item.douyinBroadcast} xx.xx元`,
      操作人: item.operator,
      创建时间: item.createdAt,
      更新人: item.updater,
      更新时间: item.updatedAt,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws['!cols'] = [
      { wch: 8 },
      { wch: 30 },
      { wch: 18 },
      { wch: 32 },
      { wch: 28 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 14 },
      { wch: 20 },
      { wch: 14 },
      { wch: 20 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '音箱播报配置列表');
    const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const fileName = `音箱播报配置_${nowStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`已成功导出 ${filteredConfigs.length} 条音箱播报配置`, 'success');
  }, [filteredConfigs, showToast]);

  // ─── 10. 弹窗打开与保存处理 ───
  const openAddModal = useCallback(() => {
    setModalMode('add');
    setEditingItem(null);
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback((item: SpeakerBroadcastConfigItem) => {
    setModalMode('edit');
    setEditingItem(item);
    setIsModalOpen(true);
  }, []);

  const openDetailModal = useCallback((item: SpeakerBroadcastConfigItem) => {
    setModalMode('detail');
    setEditingItem(item);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingItem(null);
  }, []);

  const handleSaveModal = useCallback(
    (values: SpeakerBroadcastFormValues) => {
      if (modalMode === 'add') {
        addConfig(values, currentOperator);
        showToast(`已新增音箱播报配置「${values.templateName}」`, 'success');
      } else if (modalMode === 'edit' && editingItem) {
        updateConfig(editingItem.id, values, currentOperator);
        showToast(`已更新音箱播报配置「${values.templateName}」`, 'success');
      }
      setIsModalOpen(false);
      setEditingItem(null);
    },
    [modalMode, editingItem, addConfig, updateConfig, currentOperator, showToast]
  );

  // ─── 11. 删除操作（系统兜底数据受保护不可删除） ───
  const promptDeleteConfig = useCallback(
    (item: SpeakerBroadcastConfigItem) => {
      if (item.isFallback) {
        showToast('该配置为设备类型的系统默认兜底数据，禁止删除', 'error');
        return;
      }
      setDeleteTarget(item);
    },
    [showToast]
  );

  const confirmDeleteConfig = useCallback(() => {
    if (!deleteTarget) return;
    const res = deleteConfig(deleteTarget.id);
    if (res.success) {
      showToast(`已成功删除配置「${deleteTarget.templateName}」`, 'success');
    } else {
      showToast(res.message || '删除失败', 'error');
    }
    setDeleteTarget(null);
  }, [deleteTarget, deleteConfig, showToast]);

  const cancelDeleteConfig = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  return {
    filters,
    handleFilterChange,
    handleResetFilters,

    filteredConfigs,
    paginatedConfigs,
    totalItems,
    currentPage: safeCurrentPage,
    pageSize,
    handlePageChange: (p: number) => setCurrentPage(Math.max(1, Math.min(p, totalPages))),
    handlePageSizeChange: (s: number) => {
      setPageSize(s);
      setCurrentPage(1);
    },

    handleExportExcel,

    isModalOpen,
    modalMode,
    editingItem,
    openAddModal,
    openEditModal,
    openDetailModal,
    closeModal,
    handleSaveModal,

    deleteTarget,
    promptDeleteConfig,
    confirmDeleteConfig,
    cancelDeleteConfig,

    toastMsg,
  };
}
