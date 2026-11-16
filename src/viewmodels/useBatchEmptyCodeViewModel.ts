import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '../store/useAuthStore';
import {
  buildBatchEmptyCodeRows,
  CODE_TYPE_CONFIG_MAP,
  EMPTY_QR_CODE_TYPES,
  MAX_BATCH_EMPTY_CODE_COUNT,
  useBatchEmptyCodeStore,
} from '../store/useBatchEmptyCodeStore';
import {
  BatchEmptyCodeTask,
  EmptyQrCodeType,
} from '../types/batchEmptyCode';

export const QUICK_COUNT_PRESETS = [100, 500, 1000, 5000, 10000];

export function useBatchEmptyCodeViewModel() {
  const tasks = useBatchEmptyCodeStore((state) => state.tasks);
  const nextSeq = useBatchEmptyCodeStore((state) => state.nextSeq);
  const nextPlateNo = useBatchEmptyCodeStore((state) => state.nextPlateNo);
  const generateBatch = useBatchEmptyCodeStore((state) => state.generateBatch);
  const authUser = useAuthStore((state) => state.user);

  const currentOperator = authUser?.username || localStorage.getItem('user_name') || 'admin';

  // ─── 表单状态 ───
  const [selectedCodeType, setSelectedCodeType] = useState<EmptyQrCodeType>('普通收款码');
  const [countInput, setCountInput] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // ─── 历史交付列表分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 明细预览弹窗 ───
  const [previewTask, setPreviewTask] = useState<BatchEmptyCodeTask | null>(null);
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(10);

  // ─── Toast 消息提示 ───
  const [toastMsg, setToastMsg] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (generateTimerRef.current) clearTimeout(generateTimerRef.current);
    };
  }, []);

  // ─── 实时链接样例预览 ───
  const selectedTypeConfig = CODE_TYPE_CONFIG_MAP[selectedCodeType];
  const samplePreviewUrl = `${selectedTypeConfig.urlPrefix}${nextPlateNo}`;

  // ─── 输入数量处理与校验 ───
  const validateCount = useCallback((raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setFormError('请输入需要批量生成的空码数量');
      return null;
    }
    if (!/^\d+$/.test(trimmed)) {
      setFormError('生成数量必须为正整数');
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setFormError('生成数量不能小于 1');
      return null;
    }
    if (parsed > MAX_BATCH_EMPTY_CODE_COUNT) {
      setFormError(`单次批量生成最大数量不能超过 ${MAX_BATCH_EMPTY_CODE_COUNT} 个`);
      return null;
    }
    setFormError('');
    return parsed;
  }, []);

  const handleCodeTypeChange = useCallback((codeType: EmptyQrCodeType) => {
    setSelectedCodeType(codeType);
    setFormError('');
  }, []);

  const handleCountInputChange = useCallback((value: string) => {
    // 仅允许数字输入，并及时给出上限提示
    const digitsOnly = value.replace(/\D/g, '');
    setCountInput(digitsOnly);
    if (!digitsOnly) {
      setFormError('');
      return;
    }
    const num = Number(digitsOnly);
    if (num > MAX_BATCH_EMPTY_CODE_COUNT) {
      setFormError(`单次批量生成最大数量不能超过 ${MAX_BATCH_EMPTY_CODE_COUNT} 个`);
    } else if (num < 1) {
      setFormError('生成数量不能小于 1');
    } else {
      setFormError('');
    }
  }, []);

  const handleSelectPresetCount = useCallback((preset: number) => {
    setCountInput(String(preset));
    setFormError('');
  }, []);

  // ─── 执行批量生成空码并交付 Excel 记录 ───
  const handleGenerate = useCallback(() => {
    if (isGenerating) return;
    const validCount = validateCount(countInput);
    if (validCount === null) {
      showToast(
        Number(countInput) > MAX_BATCH_EMPTY_CODE_COUNT
          ? `最大数量不能超过 ${MAX_BATCH_EMPTY_CODE_COUNT}`
          : `请填写有效的生成数量（1~${MAX_BATCH_EMPTY_CODE_COUNT}）`,
        'error'
      );
      return;
    }

    setIsGenerating(true);
    generateTimerRef.current = setTimeout(() => {
      generateBatch(selectedCodeType, validCount, currentOperator);
      setCurrentPage(1);
      setIsGenerating(false);
      showToast(
        `已成功生成 ${validCount} 个「${selectedCodeType}」空码，可在下方交付记录中下载 Excel`,
        'success'
      );
    }, 180);
  }, [
    isGenerating,
    validateCount,
    countInput,
    generateBatch,
    selectedCodeType,
    currentOperator,
    showToast,
  ]);

  // ─── 下载指定批次的 Excel 文件到本地 ───
  const handleDownloadExcel = useCallback(
    (task: BatchEmptyCodeTask) => {
      const rows = buildBatchEmptyCodeRows(task);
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
        { wch: 16 },
        { wch: 46 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '空码明细');
      XLSX.writeFile(wb, task.fileName);
      showToast(`开始下载「${task.fileName}」（共 ${rows.length} 条）`, 'success');
    },
    [showToast]
  );

  // ─── 历史列表分页计算 ───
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

  // ─── 预览某批次生成的空码明细 ───
  const openPreviewModal = useCallback((task: BatchEmptyCodeTask) => {
    setPreviewTask(task);
    setPreviewPage(1);
  }, []);

  const closePreviewModal = useCallback(() => {
    setPreviewTask(null);
  }, []);

  const previewAllRows = useMemo(() => {
    if (!previewTask) return [];
    return buildBatchEmptyCodeRows(previewTask);
  }, [previewTask]);

  const paginatedPreviewRows = useMemo(() => {
    const start = (previewPage - 1) * previewPageSize;
    return previewAllRows.slice(start, start + previewPageSize);
  }, [previewAllRows, previewPage, previewPageSize]);

  const isRequiredFilled =
    Boolean(selectedCodeType) &&
    countInput.trim().length > 0 &&
    !formError &&
    Number(countInput) >= 1 &&
    Number(countInput) <= MAX_BATCH_EMPTY_CODE_COUNT;

  return {
    codeTypeOptions: EMPTY_QR_CODE_TYPES,
    selectedCodeType,
    selectedTypeConfig,
    countInput,
    formError,
    isGenerating,
    isRequiredFilled,
    nextSeq,
    nextPlateNo,
    samplePreviewUrl,

    handleCodeTypeChange,
    handleCountInputChange,
    handleSelectPresetCount,
    handleGenerate,
    handleDownloadExcel,

    // 历史批次列表
    paginatedTasks,
    totalItems,
    currentPage: safeCurrentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    // 预览弹窗
    previewTask,
    previewTotalRows: previewAllRows.length,
    paginatedPreviewRows,
    previewPage,
    previewPageSize,
    setPreviewPage,
    setPreviewPageSize: (size: number) => {
      setPreviewPageSize(size);
      setPreviewPage(1);
    },
    openPreviewModal,
    closePreviewModal,

    toastMsg,
  };
}
