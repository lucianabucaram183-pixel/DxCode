import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { CHANNELS } from '../data/channels';
import { useAuthStore } from '../store/useAuthStore';
import {
  buildProviderQrUrl,
  useProviderAuthQrStore,
} from '../store/useProviderAuthQrStore';
import {
  PayChannelFilterType,
  PayChannelType,
  ProviderAuthQrFilterParams,
  ProviderAuthQrFormPayload,
  ProviderAuthQrItem,
} from '../types/providerAuthQr';

export const INITIAL_PROVIDER_AUTH_QR_FILTERS: ProviderAuthQrFilterParams = {
  channels: [],
  payChannel: '全部',
  operator: '',
  operatedStartDate: '',
  operatedEndDate: '',
};

export const PAY_CHANNEL_FILTER_OPTIONS: { value: PayChannelFilterType; label: string }[] = [
  { value: '全部', label: '全部' },
  { value: '微信', label: '微信' },
  { value: '支付宝', label: '支付宝' },
];

export const PAY_CHANNEL_FORM_OPTIONS: { value: PayChannelType; label: string }[] = [
  { value: '微信', label: '微信' },
  { value: '支付宝', label: '支付宝' },
];

export function useProviderAuthQrViewModel() {
  const items = useProviderAuthQrStore((state) => state.items);
  const addItem = useProviderAuthQrStore((state) => state.addItem);
  const updateItem = useProviderAuthQrStore((state) => state.updateItem);
  const deleteItem = useProviderAuthQrStore((state) => state.deleteItem);
  const authUser = useAuthStore((state) => state.user);

  const currentOperator = authUser?.username || localStorage.getItem('user_name') || 'admin';

  // ─── 通道选项列表 ───
  const channelOptions = useMemo(
    () => CHANNELS.map((c) => ({ value: c.name, label: c.name })),
    []
  );

  // ─── 筛选条件（编辑态与已提交查询态） ───
  const [filters, setFilters] = useState<ProviderAuthQrFilterParams>({
    ...INITIAL_PROVIDER_AUTH_QR_FILTERS,
  });
  const [appliedFilters, setAppliedFilters] = useState<ProviderAuthQrFilterParams>({
    ...INITIAL_PROVIDER_AUTH_QR_FILTERS,
  });

  // ─── 分页状态 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 弹窗与预览状态 ───
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProviderAuthQrItem | null>(null);

  const [detailItem, setDetailItem] = useState<ProviderAuthQrItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProviderAuthQrItem | null>(null);
  const [lightboxItem, setLightboxItem] = useState<ProviderAuthQrItem | null>(null);

  // ─── Toast 消息提示 ───
  const [toastMsg, setToastMsg] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastMsg({ type, message });
      toastTimerRef.current = setTimeout(() => {
        setToastMsg(null);
      }, 3000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // ─── 查询过滤后的数据列表（供列表分页展示及全量导出使用） ───
  const filteredData = useMemo(() => {
    const operatorQuery = appliedFilters.operator.trim().toLowerCase();
    return items.filter((item) => {
      if (
        appliedFilters.channels.length > 0 &&
        !appliedFilters.channels.includes(item.channel)
      ) {
        return false;
      }
      if (
        appliedFilters.payChannel !== '全部' &&
        item.payChannel !== appliedFilters.payChannel
      ) {
        return false;
      }
      if (operatorQuery && !item.operator.toLowerCase().includes(operatorQuery)) {
        return false;
      }
      const operatedDate = item.operatedAt.slice(0, 10);
      if (
        appliedFilters.operatedStartDate &&
        operatedDate < appliedFilters.operatedStartDate
      ) {
        return false;
      }
      if (
        appliedFilters.operatedEndDate &&
        operatedDate > appliedFilters.operatedEndDate
      ) {
        return false;
      }
      return true;
    });
  }, [items, appliedFilters]);

  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, safeCurrentPage, pageSize]);

  // ─── 筛选交互 ───
  const handleChannelFilterChange = useCallback((channels: string[]) => {
    setFilters((prev) => ({ ...prev, channels }));
  }, []);

  const handlePayChannelFilterChange = useCallback((payChannel: PayChannelFilterType) => {
    setFilters((prev) => ({ ...prev, payChannel }));
  }, []);

  const handleOperatorFilterChange = useCallback((operator: string) => {
    setFilters((prev) => ({ ...prev, operator }));
  }, []);

  const handleOperatedDateRangeChange = useCallback(
    (operatedStartDate: string, operatedEndDate: string) => {
      setFilters((prev) => ({ ...prev, operatedStartDate, operatedEndDate }));
    },
    []
  );

  const handleSearch = useCallback(() => {
    setAppliedFilters({
      ...filters,
      channels: [...filters.channels],
    });
    setCurrentPage(1);
  }, [filters]);

  const handleResetFilters = useCallback(() => {
    const reset: ProviderAuthQrFilterParams = {
      ...INITIAL_PROVIDER_AUTH_QR_FILTERS,
      channels: [],
    };
    setFilters(reset);
    setAppliedFilters(reset);
    setCurrentPage(1);
  }, []);

  // ─── 分页切换 ───
  const handlePageChange = useCallback(
    (page: number) => {
      const clamped = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(clamped);
    },
    [totalPages]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  // ─── 新增 / 编辑弹窗操作 ───
  const openAddModal = useCallback(() => {
    setEditingItem(null);
    setIsFormOpen(true);
  }, []);

  const openEditModal = useCallback((item: ProviderAuthQrItem) => {
    setEditingItem(item);
    setIsFormOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setIsFormOpen(false);
    setEditingItem(null);
  }, []);

  const submitForm = useCallback(
    (payload: ProviderAuthQrFormPayload) => {
      const resolvedUrl =
        payload.qrUrl ||
        buildProviderQrUrl(
          payload.channel,
          payload.payChannel,
          Date.now().toString().slice(-6)
        );

      const finalPayload: ProviderAuthQrFormPayload = {
        ...payload,
        qrUrl: resolvedUrl,
      };

      if (editingItem) {
        updateItem(editingItem.id, finalPayload, currentOperator);
        showToast(`已更新「${payload.channel} - ${payload.payChannel}」认证二维码`, 'success');
      } else {
        addItem(finalPayload, currentOperator);
        setCurrentPage(1);
        showToast(`已新增「${payload.channel} - ${payload.payChannel}」认证二维码`, 'success');
      }
      setIsFormOpen(false);
      setEditingItem(null);
    },
    [editingItem, updateItem, addItem, currentOperator, showToast]
  );

  // ─── 详情弹窗 ───
  const openDetailModal = useCallback((item: ProviderAuthQrItem) => {
    setDetailItem(item);
  }, []);

  const closeDetailModal = useCallback(() => {
    setDetailItem(null);
  }, []);

  // ─── 删除确认弹窗 ───
  const openDeleteModal = useCallback((item: ProviderAuthQrItem) => {
    setDeleteTarget(item);
  }, []);

  const closeDeleteModal = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    deleteItem(deleteTarget.id);
    if (detailItem?.id === deleteTarget.id) {
      setDetailItem(null);
    }
    showToast(
      `已删除「${deleteTarget.channel} - ${deleteTarget.payChannel}」认证二维码`,
      'success'
    );
    setDeleteTarget(null);
  }, [deleteTarget, deleteItem, detailItem, showToast]);

  // ─── 图片灯箱预览 ───
  const openLightbox = useCallback((item: ProviderAuthQrItem) => {
    setLightboxItem(item);
  }, []);

  const closeLightbox = useCallback(() => {
    setLightboxItem(null);
  }, []);

  // ─── 导出查询后的全部数据 ───
  const handleExportExcel = useCallback(() => {
    if (filteredData.length === 0) {
      showToast('当前查询结果为空，暂无可导出数据', 'info');
      return;
    }

    const exportRows = filteredData.map((item, index) => ({
      序号: index + 1,
      所属通道: item.channel,
      支付渠道: item.payChannel,
      认证二维码URL: item.qrUrl,
      操作人: item.operator,
      操作时间: item.operatedAt,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws['!cols'] = [
      { wch: 8 },
      { wch: 18 },
      { wch: 12 },
      { wch: 64 },
      { wch: 14 },
      { wch: 22 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '服务商认证二维码');
    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `服务商认证二维码_${dateStr}.xlsx`);
    showToast(`已成功导出 ${exportRows.length} 条服务商认证二维码数据`, 'success');
  }, [filteredData, showToast]);

  const handleCopyUrl = useCallback(
    async (url: string) => {
      try {
        await navigator.clipboard.writeText(url);
        showToast('认证二维码 URL 已复制', 'success');
      } catch {
        showToast('复制失败，请手动选中复制', 'error');
      }
    },
    [showToast]
  );

  return {
    // 列表与分页
    paginatedData,
    filteredData,
    totalItems,
    currentPage: safeCurrentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    // 选项与筛选
    channelOptions,
    filters,
    handleChannelFilterChange,
    handlePayChannelFilterChange,
    handleOperatorFilterChange,
    handleOperatedDateRangeChange,
    handleSearch,
    handleResetFilters,

    // 弹窗与操作
    isFormOpen,
    editingItem,
    openAddModal,
    openEditModal,
    closeFormModal,
    submitForm,

    detailItem,
    openDetailModal,
    closeDetailModal,

    deleteTarget,
    openDeleteModal,
    closeDeleteModal,
    confirmDelete,

    lightboxItem,
    openLightbox,
    closeLightbox,

    // 导出与辅助反馈
    handleExportExcel,
    handleCopyUrl,
    toastMsg,
    showToast,
  };
}
