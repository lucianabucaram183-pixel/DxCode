import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useTouchMerchantStore } from '../store/useTouchMerchantStore';
import {
  TouchActivityMerchantItem,
  TouchActivityMerchantFilters,
  TouchMerchantImportRow,
  TouchMerchantStatSummary,
  RegistrationStatus,
} from '../types/touchMerchant';

export const INITIAL_TOUCH_MERCHANT_FILTERS: TouchActivityMerchantFilters = {
  deviceSn: '',
  merchantQuery: '',
  alipaySubMerchantId: '',
  salesmanName: '',
  branchCompany: '',
  operationCenter: '',
  groupName: '',
  registrationStatus: '全部',
  taskStatus: '全部',
  registrationStart: '',
  registrationEnd: '',
  taskCompletedStart: '',
  taskCompletedEnd: '',
};

export const REGISTRATION_STATUS_OPTIONS = [
  { value: '全部', label: '全部报名状态' },
  { value: '未报名', label: '未报名' },
  { value: '已报名', label: '已报名' },
];

export const TASK_STATUS_OPTIONS = [
  { value: '全部', label: '全部达标状态' },
  { value: '已达标', label: '已达标 (完成)' },
  { value: '进行中', label: '进行中 (动销中)' },
  { value: '未完成', label: '未完成 (0笔)' },
];

export const BRANCH_OPTIONS = [
  { value: '全部', label: '全部分公司' },
  { value: '广东分公司', label: '广东分公司' },
  { value: '湖北分公司', label: '湖北分公司' },
  { value: '浙江分公司', label: '浙江分公司' },
  { value: '北京分公司', label: '北京分公司' },
  { value: '四川分公司', label: '四川分公司' },
];

export const OPS_CENTER_OPTIONS = [
  { value: '全部', label: '全部运营中心' },
  { value: '深圳运营中心', label: '深圳运营中心' },
  { value: '武汉运营中心', label: '武汉运营中心' },
  { value: '杭州运营中心', label: '杭州运营中心' },
  { value: '北京运营中心', label: '北京运营中心' },
  { value: '成都运营中心', label: '成都运营中心' },
];

export function useTouchMerchantViewModel() {
  const merchants = useTouchMerchantStore((state) => state.merchants);
  const addMerchant = useTouchMerchantStore((state) => state.addMerchant);
  const batchAddMerchants = useTouchMerchantStore((state) => state.batchAddMerchants);
  const registerMerchant = useTouchMerchantStore((state) => state.registerMerchant);
  const removeMerchant = useTouchMerchantStore((state) => state.removeMerchant);
  const batchRemoveMerchants = useTouchMerchantStore((state) => state.batchRemoveMerchants);
  const checkDeviceSn = useTouchMerchantStore((state) => state.checkDeviceSn);

  // ─── 筛选条件 ───
  const [filters, setFilters] = useState<TouchActivityMerchantFilters>({
    ...INITIAL_TOUCH_MERCHANT_FILTERS,
  });
  const [appliedFilters, setAppliedFilters] = useState<TouchActivityMerchantFilters>({
    ...INITIAL_TOUCH_MERCHANT_FILTERS,
  });

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // ─── 多选行 ───
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── 单个新增弹窗 ───
  const [singleAddModal, setSingleAddModal] = useState<{
    isOpen: boolean;
    deviceSn: string;
    checkedResult: ReturnType<typeof checkDeviceSn> | null;
    error: string;
  }>({
    isOpen: false,
    deviceSn: '',
    checkedResult: null,
    error: '',
  });

  // ─── 批量新增/导入弹窗 ───
  const [batchImportModal, setBatchImportModal] = useState<{
    isOpen: boolean;
    fileName: string;
    previewRows: TouchMerchantImportRow[];
    isParsing: boolean;
    summary: { total: number; valid: number; invalid: number };
  }>({
    isOpen: false,
    fileName: '',
    previewRows: [],
    isParsing: false,
    summary: { total: 0, valid: 0, invalid: 0 },
  });

  // ─── 详情弹窗 ───
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    data: TouchActivityMerchantItem | null;
  }>({
    isOpen: false,
    data: null,
  });

  // ─── 删除确认弹窗 ───
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    ids: string[];
    title: string;
  }>({
    isOpen: false,
    ids: [],
    title: '',
  });

  // ─── 过滤后列表 ───
  const filteredMerchants = useMemo(() => {
    return merchants.filter((item) => {
      if (appliedFilters.deviceSn) {
        if (!item.deviceSn.toLowerCase().includes(appliedFilters.deviceSn.trim().toLowerCase())) {
          return false;
        }
      }
      if (appliedFilters.merchantQuery) {
        const query = appliedFilters.merchantQuery.trim().toLowerCase();
        const mName = item.merchantName.toLowerCase();
        const mId = item.aggregatedMerchantId.toLowerCase();
        if (!mName.includes(query) && !mId.includes(query)) return false;
      }
      if (appliedFilters.alipaySubMerchantId) {
        if (
          !item.alipaySubMerchantId
            .toLowerCase()
            .includes(appliedFilters.alipaySubMerchantId.trim().toLowerCase())
        ) {
          return false;
        }
      }
      if (appliedFilters.salesmanName) {
        if (
          !item.salesmanName
            .toLowerCase()
            .includes(appliedFilters.salesmanName.trim().toLowerCase())
        ) {
          return false;
        }
      }
      if (appliedFilters.branchCompany && appliedFilters.branchCompany !== '全部') {
        if (item.branchCompany !== appliedFilters.branchCompany) return false;
      }
      if (appliedFilters.operationCenter && appliedFilters.operationCenter !== '全部') {
        if (item.operationCenter !== appliedFilters.operationCenter) return false;
      }
      if (appliedFilters.groupName) {
        if (!item.groupName.toLowerCase().includes(appliedFilters.groupName.trim().toLowerCase())) {
          return false;
        }
      }
      // 报名状态筛选（单选：全部、未报名、已报名）
      if (appliedFilters.registrationStatus && appliedFilters.registrationStatus !== '全部') {
        if (item.registrationStatus !== appliedFilters.registrationStatus) {
          return false;
        }
      }
      // 任务达标状态筛选
      if (appliedFilters.taskStatus && appliedFilters.taskStatus !== '全部') {
        if (appliedFilters.taskStatus === '已达标') {
          if (item.taskCompletionCurrent < item.taskCompletionTarget) return false;
        } else if (appliedFilters.taskStatus === '进行中') {
          if (
            item.taskCompletionCurrent === 0 ||
            item.taskCompletionCurrent >= item.taskCompletionTarget
          ) {
            return false;
          }
        } else if (appliedFilters.taskStatus === '未完成') {
          if (item.taskCompletionCurrent > 0) return false;
        }
      }
      // 报名时间范围
      if (appliedFilters.registrationStart) {
        if (!item.registrationTime || item.registrationTime === '—') return false;
        const regDate = item.registrationTime.slice(0, 10);
        if (regDate < appliedFilters.registrationStart) return false;
      }
      if (appliedFilters.registrationEnd) {
        if (!item.registrationTime || item.registrationTime === '—') return false;
        const regDate = item.registrationTime.slice(0, 10);
        if (regDate > appliedFilters.registrationEnd) return false;
      }
      // 任务完成时间范围
      if (appliedFilters.taskCompletedStart) {
        if (!item.taskCompletedTime || item.taskCompletedTime === '—') return false;
        const compDate = item.taskCompletedTime.slice(0, 10);
        if (compDate < appliedFilters.taskCompletedStart) return false;
      }
      if (appliedFilters.taskCompletedEnd) {
        if (!item.taskCompletedTime || item.taskCompletedTime === '—') return false;
        const compDate = item.taskCompletedTime.slice(0, 10);
        if (compDate > appliedFilters.taskCompletedEnd) return false;
      }
      return true;
    });
  }, [merchants, appliedFilters]);

  // ─── 分页切片 ───
  const paginatedMerchants = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMerchants.slice(start, start + pageSize);
  }, [filteredMerchants, currentPage, pageSize]);

  // ─── 统计摘要 ───
  const summary: TouchMerchantStatSummary = useMemo(() => {
    const totalMerchants = merchants.length;
    const registeredMerchants = merchants.filter(
      (m) => m.registrationStatus === '已报名'
    ).length;
    const unregisteredMerchants = merchants.filter(
      (m) => m.registrationStatus === '未报名'
    ).length;
    const completedMerchants = merchants.filter(
      (m) => m.taskCompletionCurrent >= m.taskCompletionTarget
    ).length;
    const inProgressMerchants = merchants.filter(
      (m) => m.taskCompletionCurrent > 0 && m.taskCompletionCurrent < m.taskCompletionTarget
    ).length;
    const rate = totalMerchants > 0 ? ((completedMerchants / totalMerchants) * 100).toFixed(1) : '0.0';

    return {
      totalMerchants,
      registeredMerchants,
      unregisteredMerchants,
      completedMerchants,
      inProgressMerchants,
      completionRate: `${rate}%`,
      totalDeviceCount: totalMerchants,
    };
  }, [merchants]);

  // ─── 筛选操作 ───
  const handleSearch = useCallback(() => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
    setSelectedIds([]);
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilters({ ...INITIAL_TOUCH_MERCHANT_FILTERS });
    setAppliedFilters({ ...INITIAL_TOUCH_MERCHANT_FILTERS });
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  const handleFilterChange = useCallback(
    (field: keyof TouchActivityMerchantFilters, value: string) => {
      setFilters((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleRegistrationDateRangeChange = useCallback((start: string, end: string) => {
    setFilters((prev) => ({
      ...prev,
      registrationStart: start,
      registrationEnd: end,
    }));
  }, []);

  const handleTaskCompletedDateRangeChange = useCallback((start: string, end: string) => {
    setFilters((prev) => ({
      ...prev,
      taskCompletedStart: start,
      taskCompletedEnd: end,
    }));
  }, []);

  // ─── 多选互动 ───
  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === paginatedMerchants.length && paginatedMerchants.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedMerchants.map((m) => m.id));
    }
  }, [selectedIds, paginatedMerchants]);

  const toggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // ─── 单个新增弹窗控制 ───
  const openSingleAddModal = useCallback(() => {
    setSingleAddModal({
      isOpen: true,
      deviceSn: '',
      checkedResult: null,
      error: '',
    });
  }, []);

  const closeSingleAddModal = useCallback(() => {
    setSingleAddModal({
      isOpen: false,
      deviceSn: '',
      checkedResult: null,
      error: '',
    });
  }, []);

  const handleCheckDeviceSnInput = useCallback(
    (sn: string) => {
      const cleanSn = sn.trim();
      if (!cleanSn) {
        setSingleAddModal((prev) => ({
          ...prev,
          deviceSn: sn,
          checkedResult: null,
          error: '',
        }));
        return;
      }

      const result = checkDeviceSn(cleanSn);
      setSingleAddModal((prev) => ({
        ...prev,
        deviceSn: sn,
        checkedResult: result,
        error: result.isValid ? '' : result.error || '设备校验未通过',
      }));
    },
    [checkDeviceSn]
  );

  const handleConfirmSingleAdd = useCallback(() => {
    const { deviceSn, checkedResult } = singleAddModal;
    const cleanSn = deviceSn.trim();
    if (!cleanSn) {
      setSingleAddModal((prev) => ({ ...prev, error: '请填写设备SN' }));
      return;
    }

    const check = checkedResult || checkDeviceSn(cleanSn);
    if (!check.isValid) {
      setSingleAddModal((prev) => ({
        ...prev,
        checkedResult: check,
        error: check.error || '该设备不是碰一下云音箱类型，系统不允许添加！',
      }));
      return;
    }

    const mInfo = check.merchantInfo || {};

    // 新增加的信息默认未报名，报名时间为 —
    addMerchant({
      deviceSn: cleanSn,
      merchantName: mInfo.merchantName || `碰一下云音箱商户(${cleanSn.slice(-4)})`,
      aggregatedMerchantId: mInfo.aggregatedMerchantId || `918273645091${cleanSn.slice(-4)}`,
      alipaySubMerchantId: mInfo.alipaySubMerchantId || `2088880000${cleanSn.slice(-4)}`,
      salesmanName: mInfo.salesmanName || '张明峰',
      branchCompany: mInfo.branchCompany || '广东分公司',
      operationCenter: mInfo.operationCenter || '深圳运营中心',
      groupName: mInfo.groupName || '多鑫创联华南集团',
      registrationStatus: '未报名',
      registrationSource: '—',
      registrationTime: '—',
      taskCompletionCurrent: 0,
      taskCompletionTarget: 5,
      taskCompletionText: '0/5',
      taskCompletedTime: '—',
      deviceType: '碰一下云音箱',
      remark: '单个录入碰一下支付活动商户（待商户在APP或服务号完成报名）',
    });

    closeSingleAddModal();
  }, [singleAddModal, checkDeviceSn, addMerchant, closeSingleAddModal]);

  // ─── 批量新增/导入控制 ───
  const openBatchImportModal = useCallback(() => {
    setBatchImportModal({
      isOpen: true,
      fileName: '',
      previewRows: [],
      isParsing: false,
      summary: { total: 0, valid: 0, invalid: 0 },
    });
  }, []);

  const closeBatchImportModal = useCallback(() => {
    setBatchImportModal({
      isOpen: false,
      fileName: '',
      previewRows: [],
      isParsing: false,
      summary: { total: 0, valid: 0, invalid: 0 },
    });
  }, []);

  const handleDownloadTemplate = useCallback(() => {
    const templateData = [
      {
        '设备SN': 'SN-TOUCH-668802',
        '支付宝子商户号': '20888800000090',
        '说明（导入时可忽略）': '【示例有效数据】必须为碰一下云音箱设备SN，导入后默认未报名',
      },
      {
        '设备SN': 'SN-TOUCH-668803',
        '支付宝子商户号': '20888800000091',
        '说明（导入时可忽略）': '【示例有效数据】设备类型为碰一下云音箱，导入后默认未报名',
      },
      {
        '设备SN': 'SN-POS-880002',
        '支付宝子商户号': '20888800000002',
        '说明（导入时可忽略）': '【示例异常数据】该设备类型为华智融云音响，校验时将被系统拦截',
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    worksheet['!cols'] = [{ wch: 22 }, { wch: 24 }, { wch: 45 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '碰一下支付活动商户导入模板');
    XLSX.writeFile(workbook, '碰一下支付活动商户导入模板.xlsx');
  }, []);

  const handleFileSelect = useCallback(
    async (file: File) => {
      setBatchImportModal((prev) => ({
        ...prev,
        fileName: file.name,
        isParsing: true,
      }));

      try {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet);

        const parsedRows: TouchMerchantImportRow[] = rawJson.map((row, index) => {
          const deviceSn = String(row['设备SN'] || row['设备sn'] || row['SN'] || '').trim();
          const alipaySubId = String(
            row['支付宝子商户号'] || row['支付宝商户号'] || row['子商户号'] || ''
          ).trim();

          if (!deviceSn) {
            return {
              rowNum: index + 2,
              deviceSn: '',
              alipaySubMerchantId: alipaySubId,
              status: 'invalid',
              reason: '设备SN为空',
            };
          }

          const check = checkDeviceSn(deviceSn);
          if (!check.isValid) {
            return {
              rowNum: index + 2,
              deviceSn,
              alipaySubMerchantId: alipaySubId,
              deviceType: check.deviceType || '非碰一下设备',
              status: 'invalid',
              reason: check.error || '不是碰一下云音箱类型，禁止添加',
            };
          }

          return {
            rowNum: index + 2,
            deviceSn,
            alipaySubMerchantId: alipaySubId || check.merchantInfo?.alipaySubMerchantId || '—',
            deviceType: check.deviceType || '碰一下云音箱',
            status: 'valid',
            matchedMerchant: {
              ...check.merchantInfo,
              alipaySubMerchantId: alipaySubId || check.merchantInfo?.alipaySubMerchantId,
            },
          };
        });

        const validCount = parsedRows.filter((r) => r.status === 'valid').length;
        const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;

        setBatchImportModal((prev) => ({
          ...prev,
          previewRows: parsedRows,
          isParsing: false,
          summary: {
            total: parsedRows.length,
            valid: validCount,
            invalid: invalidCount,
          },
        }));
      } catch (err: any) {
        setBatchImportModal((prev) => ({
          ...prev,
          isParsing: false,
          summary: { total: 0, valid: 0, invalid: 0 },
        }));
      }
    },
    [checkDeviceSn]
  );

  const handleConfirmBatchImport = useCallback(() => {
    const validRows = batchImportModal.previewRows.filter((r) => r.status === 'valid');
    if (validRows.length === 0) return;

    // 批量导入的数据同样默认未报名，报名时间为 —
    const newItems = validRows.map((r) => {
      const info = r.matchedMerchant || {};
      const snSuffix = r.deviceSn.slice(-4);
      return {
        deviceSn: r.deviceSn,
        merchantName: info.merchantName || `碰一下批量商户(${snSuffix})`,
        aggregatedMerchantId: info.aggregatedMerchantId || `918273645091${snSuffix}`,
        alipaySubMerchantId:
          r.alipaySubMerchantId && r.alipaySubMerchantId !== '—'
            ? r.alipaySubMerchantId
            : info.alipaySubMerchantId || `2088880000${snSuffix}`,
        salesmanName: info.salesmanName || '张明峰',
        branchCompany: info.branchCompany || '广东分公司',
        operationCenter: info.operationCenter || '深圳运营中心',
        groupName: info.groupName || '多鑫创联华南集团',
        registrationStatus: '未报名' as RegistrationStatus,
        registrationSource: '—' as const,
        registrationTime: '—',
        taskCompletionCurrent: 0,
        taskCompletionTarget: 5,
        taskCompletionText: '0/5',
        taskCompletedTime: '—',
        deviceType: '碰一下云音箱',
        remark: '批量表格导入碰一下支付活动商户（待商户在APP或服务号完成报名）',
      };
    });

    batchAddMerchants(newItems);
    closeBatchImportModal();
  }, [batchImportModal, batchAddMerchants, closeBatchImportModal]);

  // ─── 模拟APP/服务号报名 ───
  const handleRegisterMerchant = useCallback(
    (id: string, source: 'APP' | '服务号' = 'APP') => {
      registerMerchant(id, source);
      if (detailModal.data?.id === id) {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
        setDetailModal((prev) =>
          prev.data
            ? {
                ...prev,
                data: {
                  ...prev.data,
                  registrationStatus: '已报名',
                  registrationSource: source,
                  registrationTime: now,
                  dataUpdateTime: now,
                },
              }
            : prev
        );
      }
    },
    [registerMerchant, detailModal]
  );

  // ─── 查看详情 ───
  const openDetail = useCallback((item: TouchActivityMerchantItem) => {
    setDetailModal({ isOpen: true, data: item });
  }, []);

  const closeDetail = useCallback(() => {
    setDetailModal({ isOpen: false, data: null });
  }, []);

  // ─── 删除操作 ───
  const openSingleDelete = useCallback((item: TouchActivityMerchantItem) => {
    setDeleteModal({
      isOpen: true,
      ids: [item.id],
      title: `确认移除商户「${item.merchantName}」（设备SN: ${item.deviceSn}）吗？`,
    });
  }, []);

  const openBatchDelete = useCallback(() => {
    if (selectedIds.length === 0) return;
    setDeleteModal({
      isOpen: true,
      ids: selectedIds,
      title: `确认批量移除已选中的 ${selectedIds.length} 位活动商户吗？`,
    });
  }, [selectedIds]);

  const closeDeleteModal = useCallback(() => {
    setDeleteModal({ isOpen: false, ids: [], title: '' });
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deleteModal.ids.length === 1) {
      removeMerchant(deleteModal.ids[0]);
    } else {
      batchRemoveMerchants(deleteModal.ids);
    }
    setSelectedIds((prev) => prev.filter((id) => !deleteModal.ids.includes(id)));
    closeDeleteModal();
  }, [deleteModal, removeMerchant, batchRemoveMerchants, closeDeleteModal]);

  // ─── 导出 Excel ───
  const handleExportExcel = useCallback(() => {
    const exportData = filteredMerchants.map((item, idx) => ({
      序号: idx + 1,
      设备SN: item.deviceSn,
      商户名称: item.merchantName,
      聚合商户号: item.aggregatedMerchantId,
      支付宝子商户号: item.alipaySubMerchantId,
      所属业务员: item.salesmanName,
      所属分公司: item.branchCompany,
      所属运营中心: item.operationCenter,
      所属集团: item.groupName,
      报名状态: item.registrationStatus,
      报名渠道: item.registrationSource || '—',
      报名时间: item.registrationTime,
      '任务完成度(x/Y)': item.taskCompletionText,
      任务完成时间: item.taskCompletedTime,
      数据更新时间: item.dataUpdateTime,
      设备类型: item.deviceType,
      备注说明: item.remark || '—',
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet['!cols'] = [
      { wch: 6 },
      { wch: 20 },
      { wch: 30 },
      { wch: 22 },
      { wch: 22 },
      { wch: 12 },
      { wch: 16 },
      { wch: 16 },
      { wch: 20 },
      { wch: 14 },
      { wch: 14 },
      { wch: 22 },
      { wch: 16 },
      { wch: 22 },
      { wch: 22 },
      { wch: 16 },
      { wch: 30 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '碰一下支付活动商户');

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    XLSX.writeFile(workbook, `碰一下支付活动商户列表_${dateStr}.xlsx`);
  }, [filteredMerchants]);

  return {
    filters,
    currentPage,
    pageSize,
    selectedIds,
    paginatedMerchants,
    total: filteredMerchants.length,
    summary,
    singleAddModal,
    batchImportModal,
    detailModal,
    deleteModal,
    setCurrentPage,
    setPageSize,
    handleSearch,
    handleReset,
    handleFilterChange,
    handleRegistrationDateRangeChange,
    handleTaskCompletedDateRangeChange,
    toggleSelectAll,
    toggleSelectOne,
    openSingleAddModal,
    closeSingleAddModal,
    handleCheckDeviceSnInput,
    handleConfirmSingleAdd,
    openBatchImportModal,
    closeBatchImportModal,
    handleDownloadTemplate,
    handleFileSelect,
    handleConfirmBatchImport,
    handleRegisterMerchant,
    openDetail,
    closeDetail,
    openSingleDelete,
    openBatchDelete,
    closeDeleteModal,
    handleConfirmDelete,
    handleExportExcel,
  };
}
