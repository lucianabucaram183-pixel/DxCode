import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import type {
  RectificationRow,
  RectifyImportRecord,
  RectifyStatus,
} from '../types/rectificationMerchant';
import {
  RECTIFY_NOTIFY_CONTENT,
  appendRectificationRows,
  readRectificationRows,
  resolveRemainingDays,
  updateRectificationRows,
} from '../utils/rectificationMerchantStorage';
import { formatNow } from '../utils/merchantStorage';

export type RectifyToastType = 'success' | 'error' | 'info';

export interface RectifyFilterState {
  merchantName: string;
  aggregatedMerchantId: string;
  channel: string;
  rectifyStatus: '全部' | RectifyStatus;
}

const DEFAULT_FILTERS: RectifyFilterState = {
  merchantName: '',
  aggregatedMerchantId: '',
  channel: '全部',
  rectifyStatus: '全部',
};

function applyFilters(list: RectificationRow[], f: RectifyFilterState): RectificationRow[] {
  const nameKeyword = f.merchantName.trim();
  const idKeyword = f.aggregatedMerchantId.trim();
  return list.filter((row) => {
    if (nameKeyword && !row.merchantName.includes(nameKeyword)) return false;
    if (idKeyword && row.aggregatedMerchantId !== idKeyword) return false;
    if (f.channel !== '全部' && row.channel !== f.channel) return false;
    if (f.rectifyStatus !== '全部' && row.rectifyStatus !== f.rectifyStatus) return false;
    return true;
  });
}

export function useRectificationListViewModel() {
  const [rows, setRows] = useState<RectificationRow[]>(() => readRectificationRows());
  const [filters, setFilters] = useState<RectifyFilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<RectifyFilterState>(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [toast, setToast] = useState<{ text: string; type: RectifyToastType } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const showToast = useCallback((text: string, type: RectifyToastType = 'success') => {
    setToast({ text, type });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  const [detailRow, setDetailRow] = useState<RectificationRow | null>(null);
  const [approveModal, setApproveModal] = useState<{ rowIds: string[] } | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const filtered = useMemo(() => applyFilters(rows, appliedFilters), [rows, appliedFilters]);
  const total = filtered.length;
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const channelOptions = useMemo(() => {
    const channels = Array.from(new Set(rows.map((row) => row.channel).filter(Boolean)));
    return [{ value: '全部', label: '全部' }, ...channels.map((ch) => ({ value: ch, label: ch }))];
  }, [rows]);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedIds.has(row.id)),
    [rows, selectedIds],
  );

  const toggleSelectRow = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectPage = useCallback(() => {
    const pageIds = pageRows.map((row) => row.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = pageIds.length > 0 && pageIds.every((id) => next.has(id));
      pageIds.forEach((id) => {
        if (allSelected) next.delete(id);
        else next.add(id);
      });
      return next;
    });
  }, [pageRows]);

  const applyUpdates = useCallback((updates: { id: string; patch: Partial<RectificationRow> }[]) => {
    if (updates.length === 0) return;
    updateRectificationRows(updates);
    const map = new Map(updates.map((item) => [item.id, item.patch]));
    setRows((prev) => prev.map((row) => (map.has(row.id) ? { ...row, ...map.get(row.id) } : row)));
  }, []);

  const handleSearch = useCallback(() => {
    const normalized: RectifyFilterState = {
      ...filters,
      merchantName: filters.merchantName.trim(),
      aggregatedMerchantId: filters.aggregatedMerchantId.trim(),
    };
    setFilters(normalized);
    setAppliedFilters(normalized);
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, []);

  const openDetail = useCallback((row: RectificationRow) => setDetailRow(row), []);

  // ===== 标记审核通过（仅非国通通道） =====
  const openMarkApproved = useCallback(() => {
    if (selectedRows.length === 0) {
      showToast('请先勾选需要标记审核通过的记录', 'error');
      return;
    }
    const nonGt = selectedRows.filter((row) => row.channel !== '国通');
    if (nonGt.length === 0) {
      showToast('国通整改商户通过接口同步整改状态，不支持标记审核通过', 'info');
      return;
    }
    const eligible = nonGt.filter((row) => row.rectifyStatus === '未整改');
    if (eligible.length === 0) {
      showToast('所选非国通通道记录均为已整改，无需重复标记', 'info');
      return;
    }
    setApproveModal({ rowIds: eligible.map((row) => row.id) });
  }, [selectedRows, showToast]);

  const confirmMarkApproved = useCallback(
    (approveTime: string) => {
      if (!approveModal) return false;
      const time = approveTime.trim();
      if (!time) {
        showToast('请选择审核通过时间', 'error');
        return false;
      }
      const targets = rows.filter(
        (row) =>
          approveModal.rowIds.includes(row.id) &&
          row.channel !== '国通' &&
          row.rectifyStatus === '未整改',
      );
      if (targets.length === 0) {
        setApproveModal(null);
        showToast('所选记录均为已整改，无需重复标记', 'info');
        return false;
      }
      const now = formatNow();
      const updates = targets.map((target) => ({
        id: target.id,
        patch: {
          rectifyStatus: '已整改' as RectifyStatus,
          approveTime: time,
          history: [
            ...(target.history || []),
            {
              time: now,
              operator: '系统管理员',
              action: '标记审核通过',
              content: `其他渠道线下整改完成，标记审核通过，审核通过时间：${time}，整改状态更新为已整改。`,
            },
          ],
        },
      }));
      applyUpdates(updates);
      setApproveModal(null);
      setSelectedIds(new Set());
      showToast(`已标记 ${targets.length} 条记录审核通过，整改状态已更新为「已整改」`, 'success');
      return true;
    },
    [applyUpdates, approveModal, rows, showToast],
  );

  // ===== 导入整改数据 =====
  const openImport = useCallback(() => setImportOpen(true), []);

  const importRecords = useCallback(
    (records: RectifyImportRecord[]) => {
      if (records.length === 0) {
        showToast('没有可导入的数据', 'error');
        return;
      }
      if (records.some((rec) => !rec.aggregatedMerchantId.trim())) {
        showToast('聚合商户号不能为空', 'error');
        return;
      }
      if (records.some((rec) => !rec.channel || rec.channel === '—' || !rec.merchantName || rec.merchantName === '—')) {
        showToast('存在未匹配到商户信息的记录，请核对聚合商户号', 'error');
        return;
      }
      if (records.some((rec) => rec.channel === '国通')) {
        showToast('国通通道通过接口对接，无需数据导入', 'error');
        return;
      }
      const now = formatNow();
      const batchSeed = Date.now().toString(36);
      const newRows: RectificationRow[] = records.map((rec, index) => ({
        id: `rimp-${batchSeed}-${index + 1}`,
        dataSource: 'import',
        aggregatedMerchantId: rec.aggregatedMerchantId.trim(),
        thirdPartyMerchantId: rec.thirdPartyMerchantId.trim() || '—',
        merchantName: rec.merchantName.trim() || '—',
        channel: rec.channel,
        problemType: '风控整改',
        rectifyContent: rec.rectifyContent.trim(),
        rectifyStatus: '未整改',
        issueDate: rec.issueDate.trim(),
        expireTime: rec.expireTime.trim() || '—',
        approveTime: '',
        history: [
          {
            time: now,
            operator: '系统',
            action: '发送整改通知',
            content: RECTIFY_NOTIFY_CONTENT,
          },
        ],
      }));
      appendRectificationRows(newRows);
      setRows((prev) => [...prev, ...newRows]);
      setImportOpen(false);
      setCurrentPage(1);
      showToast(
        `成功导入 ${newRows.length} 条整改数据，已根据聚合商户号向商户和业务人员发送消息通知`,
        'success',
      );
    },
    [showToast],
  );

  // ===== 导出数据 =====
  const exportData = useCallback(() => {
    const targets = selectedRows.length > 0 ? selectedRows : filtered;
    if (targets.length === 0) {
      showToast('暂无数据可导出', 'info');
      return;
    }
    const data = targets.map((row) => ({
      '商户名称': row.merchantName,
      '聚合商户号': row.aggregatedMerchantId,
      '整改提交渠道': row.channel,
      '问题类型': row.problemType,
      '整改状态': row.rectifyStatus,
      '下发日期': row.issueDate,
      '到期日期': row.expireTime,
      '剩余日期': resolveRemainingDays(row.expireTime),
      '整改内容': row.rectifyContent || '',
      '审核通过日期': row.approveTime || '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '商户整改数据');
    XLSX.writeFile(workbook, `商户整改数据_${formatNow().slice(0, 10)}.xlsx`);
    showToast(`已导出 ${targets.length} 条整改数据`, 'success');
  }, [filtered, selectedRows, showToast]);

  return {
    rows,
    pageRows,
    filtered,
    total,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,
    channelOptions,
    selectedIds,
    selectedRows,
    toggleSelectRow,
    toggleSelectPage,
    clearSelection: () => setSelectedIds(new Set()),
    filters,
    setFilters,
    handleSearch,
    handleReset,
    detailRow, setDetailRow,
    approveModal, setApproveModal,
    importOpen, setImportOpen,
    openDetail,
    openMarkApproved,
    confirmMarkApproved,
    openImport,
    importRecords,
    exportData,
    toast,
    showToast,
  };
}
