import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '../store/useAuthStore';
import {
  EMPTY_QR_CODE_TYPES,
  useBatchEmptyCodeStore,
} from '../store/useBatchEmptyCodeStore';
import {
  buildBatchExportRows,
  inspectExportPlateRange,
  MAX_BATCH_EXPORT_RANGE,
  useBatchExportQrStore,
} from '../store/useBatchExportQrStore';
import { EmptyQrCodeType } from '../types/batchEmptyCode';
import {
  BatchExportExclusionSummary,
  BatchExportQrTask,
} from '../types/batchExportQr';

export interface PlateRangeValidationResult {
  isValid: boolean;
  expectedCount: number | null;
  errorMessage: string;
}

export function evaluatePlateRange(
  startRaw: string,
  endRaw: string
): PlateRangeValidationResult {
  const start = startRaw.trim();
  const end = endRaw.trim();

  if (!start || !end) {
    return { isValid: false, expectedCount: null, errorMessage: '' };
  }

  if (!/^\d+$/.test(start) || !/^\d+$/.test(end)) {
    return {
      isValid: false,
      expectedCount: null,
      errorMessage: '码牌编号仅支持输入纯数字',
    };
  }

  const startBig = BigInt(start);
  const endBig = BigInt(end);

  if (startBig > endBig) {
    return {
      isValid: false,
      expectedCount: null,
      errorMessage: '起始码牌编号不得大于结束码牌编号',
    };
  }

  const countBig = endBig - startBig + 1n;
  if (countBig > BigInt(MAX_BATCH_EXPORT_RANGE)) {
    return {
      isValid: false,
      expectedCount: null,
      errorMessage: '已超出范围，重新输入编号',
    };
  }

  return {
    isValid: true,
    expectedCount: Number(countBig),
    errorMessage: '',
  };
}

export function useBatchExportQrViewModel() {
  const tasks = useBatchExportQrStore((state) => state.tasks);
  const createExportTask = useBatchExportQrStore((state) => state.createExportTask);
  const markTaskStatus = useBatchExportQrStore((state) => state.markTaskStatus);
  const generatedEmptyCodeTasks = useBatchEmptyCodeStore((state) => state.tasks);
  const authUser = useAuthStore((state) => state.user);

  const currentOperator = authUser?.username || localStorage.getItem('user_name') || 'admin';

  // ─── 表单状态（均默认置空） ───
  const [selectedCodeType, setSelectedCodeType] = useState<EmptyQrCodeType | ''>('');
  const [startPlateNo, setStartPlateNo] = useState<string>('');
  const [endPlateNo, setEndPlateNo] = useState<string>('');
  const [exclusionNotice, setExclusionNotice] =
    useState<BatchExportExclusionSummary | null>(null);

  // ─── 分页状态 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 消息提示 ───
  const [toastMsg, setToastMsg] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exclusionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bgTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearExclusionNotice = useCallback(() => {
    if (exclusionTimerRef.current) {
      clearTimeout(exclusionTimerRef.current);
      exclusionTimerRef.current = null;
    }
    setExclusionNotice(null);
  }, []);

  const showExclusionNotice = useCallback((summary: BatchExportExclusionSummary) => {
    if (exclusionTimerRef.current) {
      clearTimeout(exclusionTimerRef.current);
    }
    setExclusionNotice(summary);
    exclusionTimerRef.current = setTimeout(() => {
      setExclusionNotice(null);
      exclusionTimerRef.current = null;
    }, 10000);
  }, []);

  const showToast = useCallback(
    (
      message: string,
      type: 'success' | 'error' | 'warning' | 'info' = 'success'
    ) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastMsg({ type, message });
      toastTimerRef.current = setTimeout(() => {
        setToastMsg(null);
      }, 4500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (exclusionTimerRef.current) clearTimeout(exclusionTimerRef.current);
      bgTimersRef.current.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  // ─── 码牌号段实时校验与预计导出条数计算 ───
  const rangeValidation = useMemo(
    () => evaluatePlateRange(startPlateNo, endPlateNo),
    [startPlateNo, endPlateNo]
  );

  const isSubmitEnabled =
    Boolean(selectedCodeType) &&
    startPlateNo.trim().length > 0 &&
    endPlateNo.trim().length > 0 &&
    rangeValidation.isValid &&
    rangeValidation.expectedCount !== null;

  const handleCodeTypeChange = useCallback(
    (codeType: EmptyQrCodeType) => {
      setSelectedCodeType(codeType);
      clearExclusionNotice();
    },
    [clearExclusionNotice]
  );

  const handleStartPlateChange = useCallback(
    (val: string) => {
      setStartPlateNo(val.replace(/\D/g, ''));
      clearExclusionNotice();
    },
    [clearExclusionNotice]
  );

  const handleEndPlateChange = useCallback(
    (val: string) => {
      setEndPlateNo(val.replace(/\D/g, ''));
      clearExclusionNotice();
    },
    [clearExclusionNotice]
  );

  const handleQuickFillRange = useCallback(
    (start: string, end: string) => {
      setStartPlateNo(start);
      setEndPlateNo(end);
      clearExclusionNotice();
    },
    [clearExclusionNotice]
  );

  // ─── 当前选中码类型下系统中已生成的可用号段列表（用于界面直观参考与一键填入） ───
  const availableRangesForSelectedType = useMemo(() => {
    if (!selectedCodeType) return [];
    return generatedEmptyCodeTasks
      .filter((task) => task.codeType === selectedCodeType)
      .map((task) => {
        const start = task.startPlateNo;
        const end = task.startPlateNo + task.count - 1;
        return {
          id: task.id,
          batchNo: task.batchNo,
          start: String(start),
          end: String(end),
          count: task.count,
          label: `${start} ~ ${end}`,
        };
      });
  }, [selectedCodeType, generatedEmptyCodeTasks]);

  const dismissExclusionNotice = useCallback(() => {
    clearExclusionNotice();
  }, [clearExclusionNotice]);

  // ─── 提交后台导出任务（执行前校验码类型一致与是否已生成，自动剔除无效编号） ───
  const handleStartBatchExport = useCallback(() => {
    if (!isSubmitEnabled || !selectedCodeType || rangeValidation.expectedCount === null) {
      return;
    }

    const startTrim = startPlateNo.trim();
    const endTrim = endPlateNo.trim();
    const inspection = inspectExportPlateRange(
      selectedCodeType,
      startTrim,
      endTrim,
      generatedEmptyCodeTasks
    );

    const excludedTotal = inspection.ungeneratedCount + inspection.typeMismatchCount;
    if (excludedTotal > 0) {
      showExclusionNotice(inspection);
    } else {
      clearExclusionNotice();
    }

    // 全部无效（未生成或类型不一致）时，阻止创建空 Excel 任务（由按钮前方提示展示 10s）
    if (inspection.exportedCount === 0) {
      return;
    }

    const task = createExportTask({
      codeType: selectedCodeType,
      startPlateNo: startTrim,
      endPlateNo: endTrim,
      exportedSegments: inspection.exportedSegments,
      excludedCount: excludedTotal,
      count: inspection.exportedCount,
      operator: currentOperator,
    });
    setCurrentPage(1);

    if (excludedTotal === 0) {
      showToast('已提交后台导出任务，正在生成 Excel 文件...', 'info');
    }

    const timer = setTimeout(() => {
      markTaskStatus(task.id, '已完成');
      if (excludedTotal === 0) {
        showToast(`「${task.fileName}」已生成完成，可在下方列表下载`, 'success');
      }
    }, 650);
    bgTimersRef.current.push(timer);
  }, [
    isSubmitEnabled,
    selectedCodeType,
    rangeValidation.expectedCount,
    startPlateNo,
    endPlateNo,
    generatedEmptyCodeTasks,
    showExclusionNotice,
    clearExclusionNotice,
    createExportTask,
    currentOperator,
    markTaskStatus,
    showToast,
  ]);

  // ─── 下载 Excel 到本地 ───
  const handleDownloadTaskExcel = useCallback(
    (task: BatchExportQrTask) => {
      if (task.status !== '已完成') return;
      const rows = buildBatchExportRows(task);
      const sheetData = rows.map((row) => ({
        编号: row.seqNo,
        码类型: row.codeType,
        码牌编号: row.plateNo,
        码牌URL: row.plateUrl,
      }));

      const ws = XLSX.utils.json_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 12 },
        { wch: 18 },
        { wch: 18 },
        { wch: 46 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '二维码导出明细');
      XLSX.writeFile(wb, task.fileName);
      showToast(`已下载「${task.fileName}」（共 ${rows.length} 条）`, 'success');
    },
    [showToast]
  );

  // ─── 分页计算 ───
  const totalItems = tasks.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedTasks = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return tasks.slice(start, start + pageSize);
  }, [tasks, safeCurrentPage, pageSize]);

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    },
    [totalPages]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  return {
    codeTypeOptions: EMPTY_QR_CODE_TYPES,
    selectedCodeType,
    startPlateNo,
    endPlateNo,
    rangeValidation,
    isSubmitEnabled,
    exclusionNotice,
    dismissExclusionNotice,

    handleCodeTypeChange,
    handleStartPlateChange,
    handleEndPlateChange,
    handleQuickFillRange,
    availableRangesForSelectedType,
    handleStartBatchExport,
    handleDownloadTaskExcel,

    paginatedTasks,
    totalItems,
    currentPage: safeCurrentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    toastMsg,
  };
}
