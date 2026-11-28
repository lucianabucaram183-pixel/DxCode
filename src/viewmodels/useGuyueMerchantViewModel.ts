import { useCallback, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '../store/useAuthStore';
import { useGtgyMonitorStore } from '../store/useGtgyMonitorStore';
import {
  calcOverallCreditRatio,
  useGuyueMerchantStore,
} from '../store/useGuyueMerchantStore';
import {
  GuyueMerchantFilters,
  GuyueMerchantItem,
  GuyueMerchantStatus,
  GuyueMerchantType,
  GuyueRegistrationStatus,
  GuyueSubmissionSource,
  GuyueTransactionStatus,
} from '../types/guyueMerchant';

export const INITIAL_GUYUE_FILTERS: GuyueMerchantFilters = {
  merchantName: '',
  businessName: '',
  aggregateMerchantNo: '',
  thirdPartyMerchantNo: '',
  alipaySubMerchantNo: '',
  salesperson: '',
  branchCompany: '',
  operationCenter: '',
  submitter: '',
  region: '',
  merchantStatus: '全部',
  transactionStatus: '全部',
  registrationStatuses: [],
  merchantTypes: [],
  groupNames: [],
  submissionSources: [],
  networkEntryTimeRange: ['', ''],
  registrationTimeRange: ['', ''],
  statusUpdateTimeRange: ['', ''],
};

export const MERCHANT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '正常', label: '正常' },
  { value: '已迁移', label: '已迁移' },
];

export const TRANSACTION_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '开启', label: '开启' },
  { value: '关停', label: '关停' },
];

export const REGISTRATION_STATUS_OPTIONS = [
  { value: '未报名', label: '未报名' },
  { value: '报名中', label: '报名中' },
  { value: '报名成功', label: '报名成功' },
  { value: '报名失败', label: '报名失败' },
];

export const MERCHANT_TYPE_OPTIONS = [
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

export const SUBMISSION_SOURCE_OPTIONS = [
  { value: '管理平台', label: '管理平台' },
  { value: '哆鑫宝APP', label: '哆鑫宝APP' },
  { value: '多鑫创联APP', label: '多鑫创联APP' },
  { value: '多鑫创联小程序', label: '多鑫创联小程序' },
];

export function useGuyueMerchantViewModel() {
  const merchants = useGuyueMerchantStore((state) => state.merchants);
  const applyMerchant = useGuyueMerchantStore((state) => state.applyMerchant);
  const batchApplyMerchants = useGuyueMerchantStore((state) => state.batchApplyMerchants);

  const riskConfig = useGtgyMonitorStore((state) => state.riskConfig);
  const monitorMerchants = useGtgyMonitorStore((state) => state.merchants);

  const merchantEntryRate = riskConfig.merchantEntryRate ?? 35;
  const overallPersonalStopRate = riskConfig.overallPersonalStopRate ?? 60;
  const overallCreditRatio = useMemo(
    () => calcOverallCreditRatio(monitorMerchants),
    [monitorMerchants]
  );
  const isPersonalStopped = overallCreditRatio >= overallPersonalStopRate;

  const authUser = useAuthStore((state) => state.user);
  const currentOperator = authUser?.username || localStorage.getItem('user_name') || 'admin';

  // ─── 1. 筛选条件状态 ───
  const [filters, setFilters] = useState<GuyueMerchantFilters>(INITIAL_GUYUE_FILTERS);

  // ─── 2. 分页状态 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 3. 勾选多选状态（批量报名） ───
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── 4. 弹窗状态 ───
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    data: GuyueMerchantItem | null;
  }>({ isOpen: false, data: null });

  const [applyModal, setApplyModal] = useState<{
    isOpen: boolean;
    data: GuyueMerchantItem | null;
  }>({ isOpen: false, data: null });

  const [batchApplyModal, setBatchApplyModal] = useState<{
    isOpen: boolean;
    merchants: GuyueMerchantItem[];
  }>({ isOpen: false, merchants: [] });

  const [historyModal, setHistoryModal] = useState<{
    isOpen: boolean;
    data: GuyueMerchantItem | null;
  }>({ isOpen: false, data: null });

  // ─── 批量报名提示弹框 (需手动关闭) ───
  const [batchWarningModal, setBatchWarningModal] = useState<{
    isOpen: boolean;
    message: string;
  }>({ isOpen: false, message: '' });

  const closeBatchWarningModal = useCallback(() => {
    setBatchWarningModal({ isOpen: false, message: '' });
  }, []);

  // ─── 批量报名成功居中弹框 (1s后自动关闭) ───
  const [batchSuccessModal, setBatchSuccessModal] = useState<{
    isOpen: boolean;
    message: string;
  }>({ isOpen: false, message: '' });
  const batchSuccessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeBatchSuccessModal = useCallback(() => {
    if (batchSuccessTimerRef.current) clearTimeout(batchSuccessTimerRef.current);
    setBatchSuccessModal({ isOpen: false, message: '' });
  }, []);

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
      }, 3500);
    },
    []
  );

  // ─── 集团多选选项库 ───
  const groupOptions = useMemo(() => {
    const defaultGroups = [
      '多鑫创联华中集团',
      '多鑫创联华南集团',
      '多鑫创联华东集团',
      '多鑫创联北方集团',
      '多鑫创联西南集团',
    ];
    const itemGroups = merchants.map((m) => m.groupName).filter(Boolean);
    const set = Array.from(new Set([...defaultGroups, ...itemGroups]));
    return set.map((g) => ({ value: g, label: g }));
  }, [merchants]);

  // ─── 6. 筛选过滤计算 ───
  const filteredMerchants = useMemo(() => {
    return merchants.filter((item) => {
      // 1.2.1 文本输入项
      if (
        filters.merchantName.trim() &&
        !item.merchantName.toLowerCase().includes(filters.merchantName.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.businessName.trim() &&
        !item.businessName.toLowerCase().includes(filters.businessName.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.aggregateMerchantNo.trim() &&
        !item.aggregateMerchantNo
          .toLowerCase()
          .includes(filters.aggregateMerchantNo.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.thirdPartyMerchantNo.trim() &&
        !item.thirdPartyMerchantNo
          .toLowerCase()
          .includes(filters.thirdPartyMerchantNo.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.alipaySubMerchantNo.trim() &&
        !item.alipaySubMerchantNo
          .toLowerCase()
          .includes(filters.alipaySubMerchantNo.trim().toLowerCase())
      ) {
        return false;
      }
      if (filters.salesperson.trim()) {
        const query = filters.salesperson.trim().toLowerCase();
        const matchName = item.salespersonName.toLowerCase().includes(query);
        const matchAcc = item.salespersonAccount.toLowerCase().includes(query);
        if (!matchName && !matchAcc) return false;
      }
      if (
        filters.branchCompany.trim() &&
        !item.branchCompany.toLowerCase().includes(filters.branchCompany.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.operationCenter.trim() &&
        !item.operationCenter
          .toLowerCase()
          .includes(filters.operationCenter.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.submitter.trim() &&
        !item.submitter.toLowerCase().includes(filters.submitter.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        filters.region.trim() &&
        !item.region.toLowerCase().includes(filters.region.trim().toLowerCase())
      ) {
        return false;
      }

      // 1.2.2 单选项
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) {
        return false;
      }
      if (
        filters.transactionStatus !== '全部' &&
        item.transactionStatus !== filters.transactionStatus
      ) {
        return false;
      }

      // 1.2.3 多选项
      if (
        filters.registrationStatuses.length > 0 &&
        !filters.registrationStatuses.includes(item.registrationStatus)
      ) {
        return false;
      }
      if (filters.merchantTypes.length > 0 && !filters.merchantTypes.includes(item.merchantType)) {
        return false;
      }
      if (filters.groupNames.length > 0 && !filters.groupNames.includes(item.groupName)) {
        return false;
      }
      if (
        filters.submissionSources.length > 0 &&
        !filters.submissionSources.includes(item.submissionSource as any)
      ) {
        return false;
      }

      // 1.2.4 日期控件
      if (filters.networkEntryTimeRange[0] && filters.networkEntryTimeRange[1]) {
        const date = item.networkEntryTime.slice(0, 10);
        if (
          date < filters.networkEntryTimeRange[0] ||
          date > filters.networkEntryTimeRange[1]
        ) {
          return false;
        }
      }
      if (filters.registrationTimeRange[0] && filters.registrationTimeRange[1]) {
        if (!item.registrationTime || item.registrationTime === '—') return false;
        const date = item.registrationTime.slice(0, 10);
        if (
          date < filters.registrationTimeRange[0] ||
          date > filters.registrationTimeRange[1]
        ) {
          return false;
        }
      }
      if (filters.statusUpdateTimeRange[0] && filters.statusUpdateTimeRange[1]) {
        if (!item.statusUpdateTime || item.statusUpdateTime === '—') return false;
        const date = item.statusUpdateTime.slice(0, 10);
        if (
          date < filters.statusUpdateTimeRange[0] ||
          date > filters.statusUpdateTimeRange[1]
        ) {
          return false;
        }
      }

      return true;
    });
  }, [merchants, filters]);

  // ─── 7. 分页切片 ───
  const totalItems = filteredMerchants.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const paginatedMerchants = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMerchants.slice(start, start + pageSize);
  }, [filteredMerchants, currentPage, pageSize]);

  // ─── 8. 筛选动作 ───
  const handleFilterChange = useCallback(
    (field: keyof GuyueMerchantFilters, value: any) => {
      setFilters((prev) => ({ ...prev, [field]: value }));
      setCurrentPage(1);
    },
    []
  );

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_GUYUE_FILTERS);
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  // ─── 9. 多选动作 ───
  const handleToggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleToggleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const pageIds = paginatedMerchants.map((m) => m.id);
        setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
      } else {
        const pageIdSet = new Set(paginatedMerchants.map((m) => m.id));
        setSelectedIds((prev) => prev.filter((id) => !pageIdSet.has(id)));
      }
    },
    [paginatedMerchants]
  );

  const isAllCurrentPageSelected = useMemo(() => {
    if (paginatedMerchants.length === 0) return false;
    return paginatedMerchants.every((m) => selectedIds.includes(m.id));
  }, [paginatedMerchants, selectedIds]);

  // ─── 10. 弹窗打开/关闭 ───
  const openDetailModal = useCallback((item: GuyueMerchantItem) => {
    setDetailModal({ isOpen: true, data: item });
  }, []);

  const closeDetailModal = useCallback(() => {
    setDetailModal({ isOpen: false, data: null });
  }, []);

  const openApplyModal = useCallback(
    (item: GuyueMerchantItem) => {
      if (item.registrationStatus !== '未报名' && item.registrationStatus !== '报名失败') {
        showToast(
          `商户「${item.merchantName}」当前为「${item.registrationStatus}」状态，不可重复提交报名！`,
          'error'
        );
        return;
      }
      setApplyModal({ isOpen: true, data: item });
    },
    [showToast]
  );

  const closeApplyModal = useCallback(() => {
    setApplyModal({ isOpen: false, data: null });
  }, []);

  const handleConfirmSingleApply = useCallback(
    (id: string) => {
      const res = applyMerchant(id, currentOperator, '管理平台');
      if (res.success) {
        showToast(res.message, 'success');
        closeApplyModal();
      } else {
        showToast(res.message, 'error');
      }
    },
    [applyMerchant, currentOperator, showToast, closeApplyModal]
  );

  // ─── 批量报名入口 ───
  const openBatchApplyModal = useCallback(() => {
    if (selectedIds.length === 0) {
      return;
    }

    const selectedMerchants = merchants.filter((m) => selectedIds.includes(m.id));

    // 严格状态校验：包含「报名成功」或「报名中」的商户（或非未报名/报名失败），弹出居中提示框
    const invalidList = selectedMerchants.filter(
      (m) =>
        m.registrationStatus === '报名成功' ||
        m.registrationStatus === '报名中' ||
        (m.registrationStatus !== '未报名' && m.registrationStatus !== '报名失败')
    );

    if (invalidList.length > 0) {
      setBatchWarningModal({
        isOpen: true,
        message: '您选择的商户有已报名商户，请重新选择。',
      });
      return;
    }

    setBatchApplyModal({ isOpen: true, merchants: selectedMerchants });
  }, [selectedIds, merchants]);

  const closeBatchApplyModal = useCallback(() => {
    setBatchApplyModal({ isOpen: false, merchants: [] });
  }, []);

  const handleConfirmBatchApply = useCallback(
    (idsToApply: string[]) => {
      const res = batchApplyMerchants(idsToApply, currentOperator, '管理平台');
      if (res.success) {
        closeBatchApplyModal();
        setSelectedIds([]);
        // 居中弹窗提示提交成功，1秒后自动关闭
        if (batchSuccessTimerRef.current) clearTimeout(batchSuccessTimerRef.current);
        setBatchSuccessModal({
          isOpen: true,
          message: res.message || '报名提交成功',
        });
        batchSuccessTimerRef.current = setTimeout(() => {
          setBatchSuccessModal({ isOpen: false, message: '' });
        }, 1000);
      } else {
        showToast(res.message, 'error');
      }
    },
    [batchApplyMerchants, currentOperator, showToast, closeBatchApplyModal]
  );

  const openHistoryModal = useCallback((item: GuyueMerchantItem) => {
    setHistoryModal({ isOpen: true, data: item });
  }, []);

  const closeHistoryModal = useCallback(() => {
    setHistoryModal({ isOpen: false, data: null });
  }, []);

  // ─── 11. 导出 Excel 数据 ───
  const handleExportExcel = useCallback(() => {
    if (filteredMerchants.length === 0) {
      showToast('当前筛选条件下没有数据可导出！', 'info');
      return;
    }

    const exportRows = filteredMerchants.map((item, index) => ({
      序号: index + 1,
      商户名称: item.merchantName,
      经营名称: item.businessName,
      聚合商户号: item.aggregateMerchantNo,
      三方商户号: item.thirdPartyMerchantNo,
      支付宝子商户号: item.alipaySubMerchantNo,
      商户性质: item.merchantType,
      入网时间: item.networkEntryTime,
      商户状态: item.merchantStatus,
      交易状态: item.transactionStatus,
      商户所属区域: item.region,
      所属业务员: `${item.salespersonName} (${item.salespersonAccount})`,
      所属分公司: item.branchCompany,
      所属运营中心: item.operationCenter,
      所属集团: item.groupName,
      报名状态: item.registrationStatus,
      报名时间: item.registrationTime,
      提交人: item.submitter,
      提交来源: item.submissionSource,
      报名状态备注: item.registrationRemark,
      报名状态更新时间: item.statusUpdateTime,
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '谷雨计划活动报名商户');

    // 自动列宽
    const colWidths = Object.keys(exportRows[0] || {}).map((key) => {
      const maxLen = Math.max(
        key.length * 2,
        ...exportRows.map((row) => String((row as any)[key] || '').length * 1.5)
      );
      return { wch: Math.min(40, Math.max(12, maxLen)) };
    });
    worksheet['!cols'] = colWidths;

    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `谷雨计划活动报名商户列表_${dateStr}.xlsx`);
    showToast(`已成功导出 ${filteredMerchants.length} 条商户数据！`, 'success');
  }, [filteredMerchants, showToast]);

  return {
    filters,
    handleFilterChange,
    handleResetFilters,

    filteredMerchants,
    paginatedMerchants,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    selectedIds,
    handleToggleSelectOne,
    handleToggleSelectAll,
    isAllCurrentPageSelected,

    detailModal,
    openDetailModal,
    closeDetailModal,

    applyModal,
    openApplyModal,
    closeApplyModal,
    handleConfirmSingleApply,

    batchApplyModal,
    openBatchApplyModal,
    closeBatchApplyModal,
    handleConfirmBatchApply,

    batchWarningModal,
    closeBatchWarningModal,

    batchSuccessModal,
    closeBatchSuccessModal,

    historyModal,
    openHistoryModal,
    closeHistoryModal,

    handleExportExcel,

    groupOptions,
    toastMsg,

    merchantEntryRate,
    overallPersonalStopRate,
    overallCreditRatio,
    isPersonalStopped,
  };
}
