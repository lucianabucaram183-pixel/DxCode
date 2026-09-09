import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useZhongyuanLoanStore } from '../store/useZhongyuanLoanStore';
import { useOrgStore } from '../store/useOrgStore';
import {
  ZhongyuanLoanIntentItem,
  ZhongyuanLoanFilterParams,
  LoanStatus,
  ImportPreviewResult,
} from '../types/zhongyuanLoan';
import { CHINA_REGION_OPTIONS } from '../constants/chinaRegions';

import { TeamTreeNode } from '../pages/ValueAdded/ZhongyuanLoanIntent/ZhongyuanTeamTreeSelect';

export const INITIAL_FILTERS: ZhongyuanLoanFilterParams = {
  merchantName: '',
  aggregatedMerchantId: '',
  legalPersonQuery: '',
  settlementPersonQuery: '',
  salespersonQuery: '',
  applyStartDate: '',
  applyEndDate: '',
  updateStartDate: '',
  updateEndDate: '',
  teams: [],
  statuses: [],
  regions: [],
};

export const LOAN_STATUS_OPTIONS: { value: LoanStatus; label: string; color: string }[] = [
  { value: '未申请', label: '未申请', color: 'slate' },
  { value: '已申请', label: '已申请', color: 'amber' },
  { value: '拒绝', label: '拒绝', color: 'rose' },
  { value: '已通过', label: '已通过', color: 'blue' },
  { value: '已提款', label: '已提款', color: 'emerald' },
];

export function useZhongyuanLoanIntentViewModel() {
  const items = useZhongyuanLoanStore((state) => state.items);
  const updateItemStatus = useZhongyuanLoanStore((state) => state.updateItemStatus);
  const batchUpdateItemStatus = useZhongyuanLoanStore((state) => state.batchUpdateItemStatus);
  const batchImportItems = useZhongyuanLoanStore((state) => state.batchImportItems);
  const organizations = useOrgStore((state) => state.organizations);

  // ─── 筛选条件与暂存 ───
  const [filters, setFilters] = useState<ZhongyuanLoanFilterParams>({ ...INITIAL_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState<ZhongyuanLoanFilterParams>({ ...INITIAL_FILTERS });

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── 多选行勾选 ───
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // ─── 弹窗状态 ───
  const [detailItem, setDetailItem] = useState<ZhongyuanLoanIntentItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [statusItem, setStatusItem] = useState<ZhongyuanLoanIntentItem | null>(null);
  const [isStatusOpen, setIsStatusOpen] = useState(false);

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ type, message });
    setTimeout(() => setToastMsg(null), 3000);
  }, []);

  // ─── 所属团队三级选项树（集团 -> 运营中心 -> 分公司） ───
  const teamTreeData = useMemo<TeamTreeNode[]>(() => {
    const orgs = Array.isArray(organizations) ? organizations : [];
    const groups = orgs.filter((o) => o.orgLevel === '集团');
    const centers = orgs.filter((o) => o.orgLevel === '运营中心');
    const branches = orgs.filter((o) => o.orgLevel === '分公司');

    return groups.map((g) => {
      const childCenters = centers
        .filter((c) => c.parentGroup === g.orgName)
        .map((c) => {
          const childBranches = branches
            .filter((b) => b.parentCenter === c.orgName)
            .map((b) => ({
              id: b.id,
              name: b.orgName,
              level: '分公司' as const,
            }));

          return {
            id: c.id,
            name: c.orgName,
            level: '运营中心' as const,
            children: childBranches.length > 0 ? childBranches : undefined,
          };
        });

      return {
        id: g.id,
        name: g.orgName,
        level: '集团' as const,
        children: childCenters.length > 0 ? childCenters : undefined,
      };
    });
  }, [organizations]);

  // ─── 所属区域省市区扁平与树状选项 ───
  const regionOptions = useMemo(() => {
    const flatRegions: { value: string; label: string; fullPath: string }[] = [];

    CHINA_REGION_OPTIONS.forEach((prov) => {
      flatRegions.push({ value: prov.value, label: prov.label, fullPath: prov.label });
      prov.children?.forEach((city) => {
        flatRegions.push({ value: city.value, label: `${prov.label}/${city.label}`, fullPath: `${prov.label}/${city.label}` });
        city.children?.forEach((dist) => {
          flatRegions.push({
            value: dist.value,
            label: `${prov.label}/${city.label}/${dist.label}`,
            fullPath: `${prov.label}/${city.label}/${dist.label}`,
          });
        });
      });
    });

    return { tree: CHINA_REGION_OPTIONS, flat: flatRegions };
  }, []);

  // ─── 数据过滤计算 ───
  const filteredData = useMemo(() => {
    return items.filter((item) => {
      // 1. 商户名称 (模糊)
      if (appliedFilters.merchantName.trim()) {
        const q = appliedFilters.merchantName.trim().toLowerCase();
        if (!item.merchantName.toLowerCase().includes(q)) return false;
      }

      // 2. 聚合商户号 (模糊)
      if (appliedFilters.aggregatedMerchantId.trim()) {
        const q = appliedFilters.aggregatedMerchantId.trim().toLowerCase();
        if (!item.aggregatedMerchantId.toLowerCase().includes(q)) return false;
      }

      // 3. 法人信息 (姓名/手机号复合模糊)
      if (appliedFilters.legalPersonQuery.trim()) {
        const q = appliedFilters.legalPersonQuery.trim().toLowerCase();
        const matchesName = item.legalPersonName?.toLowerCase().includes(q);
        const matchesPhone = item.legalPersonPhone?.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone) return false;
      }

      // 4. 结算人信息 (姓名/手机号复合模糊)
      if (appliedFilters.settlementPersonQuery.trim()) {
        const q = appliedFilters.settlementPersonQuery.trim().toLowerCase();
        const matchesName = item.settlementPersonName?.toLowerCase().includes(q);
        const matchesPhone = item.settlementPersonPhone?.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone) return false;
      }

      // 5. 所属业务员 (姓名/手机号复合模糊)
      if (appliedFilters.salespersonQuery.trim()) {
        const q = appliedFilters.salespersonQuery.trim().toLowerCase();
        const matchesName = item.salespersonName?.toLowerCase().includes(q);
        const matchesPhone = item.salespersonPhone?.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone) return false;
      }

      // 6. 申请日期范围
      if (appliedFilters.applyStartDate && item.applyDate < appliedFilters.applyStartDate) {
        return false;
      }
      if (appliedFilters.applyEndDate && item.applyDate > appliedFilters.applyEndDate) {
        return false;
      }

      // 7. 更新日期范围
      if (appliedFilters.updateStartDate && item.updateDate < appliedFilters.updateStartDate) {
        return false;
      }
      if (appliedFilters.updateEndDate && item.updateDate > appliedFilters.updateEndDate) {
        return false;
      }

      // 8. 所属团队 (多选，命中集团/运营中心/分公司任一级)
      if (appliedFilters.teams.length > 0) {
        const matchesTeam = appliedFilters.teams.some(
          (t) =>
            item.groupName === t ||
            item.operationCenter === t ||
            item.branchCompany === t ||
            (item.regionText && item.regionText.includes(t))
        );
        if (!matchesTeam) return false;
      }

      // 9. 办理状态 (多选)
      if (appliedFilters.statuses.length > 0) {
        if (!appliedFilters.statuses.includes(item.status)) return false;
      }

      // 10. 所属区域 (多选，省/市/区任意一级命中)
      if (appliedFilters.regions.length > 0) {
        const itemRegionStr = Array.isArray(item.region) ? item.region.join('/') : item.regionText || '';
        const matchesRegion = appliedFilters.regions.some(
          (r) =>
            item.region?.includes(r) ||
            itemRegionStr.includes(r) ||
            (item.businessAddress && item.businessAddress.includes(r))
        );
        if (!matchesRegion) return false;
      }

      return true;
    });
  }, [items, appliedFilters]);

  // ─── 分页切片 ───
  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // ─── 筛选操作 ───
  const handleFilterChange = (key: keyof ZhongyuanLoanFilterParams, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = () => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const handleResetFilters = () => {
    setFilters({ ...INITIAL_FILTERS });
    setAppliedFilters({ ...INITIAL_FILTERS });
    setCurrentPage(1);
    setSelectedIds([]);
  };

  // ─── 勾选操作 ───
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(paginatedData.map((item) => item.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  // ─── 弹窗触发 ───
  const openDetail = (item: ZhongyuanLoanIntentItem) => {
    setDetailItem(item);
    setIsDetailOpen(true);
  };

  const closeDetail = () => {
    setDetailItem(null);
    setIsDetailOpen(false);
  };

  const openStatusModal = (item: ZhongyuanLoanIntentItem) => {
    setStatusItem(item);
    setIsStatusOpen(true);
  };

  const closeStatusModal = () => {
    setStatusItem(null);
    setIsStatusOpen(false);
  };

  const submitStatusChange = (newStatus: LoanStatus, remark: string) => {
    if (!statusItem) return;
    updateItemStatus(statusItem.id, newStatus, remark, '当前操作人');
    showToast(`商户【${statusItem.merchantName}】办理状态已更新为【${newStatus}】！`, 'success');
    closeStatusModal();
  };

  // ─── 批量更新状态弹窗 ───
  const [isBatchStatusOpen, setIsBatchStatusOpen] = useState(false);

  const openBatchStatusModal = () => {
    if (selectedIds.length === 0) {
      showToast('请先勾选需要批量更新办理状态的商户！', 'error');
      return;
    }
    setIsBatchStatusOpen(true);
  };

  const closeBatchStatusModal = () => {
    setIsBatchStatusOpen(false);
  };

  const submitBatchStatusChange = (newStatus: LoanStatus, remark: string) => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    batchUpdateItemStatus(selectedIds, newStatus, remark, '当前操作人');
    showToast(`已成功批量将 ${count} 家商户办理状态更新为【${newStatus}】！`, 'success');
    setSelectedIds([]);
    closeBatchStatusModal();
  };

  const openImportModal = () => setIsImportOpen(true);
  const closeImportModal = () => setIsImportOpen(false);

  // ─── 导出 Excel ───
  const handleExportExcel = (onlySelected = false) => {
    const sourceData = onlySelected
      ? items.filter((item) => selectedIds.includes(item.id))
      : filteredData;

    if (sourceData.length === 0) {
      showToast('暂无符合条件的数据可供导出！', 'error');
      return;
    }

    const exportRows = sourceData.map((item) => ({
      商户名称: item.merchantName,
      聚合商户号: item.aggregatedMerchantId,
      所属区域: item.regionText || (Array.isArray(item.region) ? item.region.join('/') : ''),
      经营地址: item.businessAddress,
      法人姓名: item.legalPersonName,
      法人联系方式: item.legalPersonPhone,
      结算人姓名: item.settlementPersonName,
      结算人联系方式: item.settlementPersonPhone,
      提交日期: item.applyDate,
      所属业务员: item.salespersonName,
      所属分公司: item.branchCompany,
      所属运营中心: item.operationCenter,
      所属集团: item.groupName,
      办理状态: item.status,
      更新人: item.operator || '—',
      更新日期: item.updateDate || item.updateTime?.slice(0, 10) || '—',
      备注: item.remark || '',
      更新时间: item.updateTime,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);

    // 列宽自适应
    const colWidths = [
      { wch: 26 }, // 商户名称
      { wch: 18 }, // 聚合商户号
      { wch: 22 }, // 所属区域
      { wch: 32 }, // 经营地址
      { wch: 12 }, // 法人姓名
      { wch: 15 }, // 法人联系方式
      { wch: 12 }, // 结算人姓名
      { wch: 15 }, // 结算人联系方式
      { wch: 14 }, // 提交日期
      { wch: 14 }, // 所属业务员
      { wch: 16 }, // 所属分公司
      { wch: 16 }, // 所属运营中心
      { wch: 16 }, // 所属集团
      { wch: 12 }, // 办理状态
      { wch: 14 }, // 更新人
      { wch: 16 }, // 更新日期
      { wch: 30 }, // 备注
      { wch: 20 }, // 更新时间
    ];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '中原收单贷客户意向');
    const filename = `中原收单贷客户意向表_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);

    showToast(`成功导出 ${sourceData.length} 条中原收单贷客户意向数据！`, 'success');
  };

  // ─── 模板下载 ───
  const handleDownloadTemplate = () => {
    const sampleRows = [
      {
        '商户名称*': '示例：郑州市金水区美味中餐厅',
        '聚合商户号*': '982001928371888',
        '所属区域*': '河南省/郑州市/金水区',
        '经营地址*': '金水区农业路东段88号正弘城6楼',
        '法人姓名*': '张三',
        '法人联系方式*': '13800138000',
        '结算人姓名*': '张三',
        '结算人联系方式*': '13800138000',
        提交日期: '2026-09-01',
        所属业务员: '李业务',
        业务员联系方式: '13900139000',
        所属分公司: '郑州分公司',
        所属运营中心: '华中运营中心',
        所属集团: '汇通集团',
        办理状态: '已申请',
        备注: '商户意向借款30万元备货，可随借随还',
      },
      {
        '商户名称*': '示例：武汉市江汉区百佳精品超市',
        '聚合商户号*': '982001928371999',
        '所属区域*': '湖北省/武汉市/江汉区',
        '经营地址*': '江汉区建设大道568号新世界百货',
        '法人姓名*': '李四',
        '法人联系方式*': '13911122233',
        '结算人姓名*': '王五',
        '结算人联系方式*': '13922233344',
        提交日期: '2026-09-02',
        所属业务员: '张专员',
        业务员联系方式: '13811122233',
        所属分公司: '武汉分公司',
        所属运营中心: '华中运营中心',
        所属集团: '汇通集团',
        办理状态: '已通过',
        备注: '门店开业满两年，日均交易流水超1万元',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    ws['!cols'] = [
      { wch: 28 },
      { wch: 20 },
      { wch: 22 },
      { wch: 30 },
      { wch: 12 },
      { wch: 15 },
      { wch: 12 },
      { wch: 15 },
      { wch: 14 },
      { wch: 14 },
      { wch: 15 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 12 },
      { wch: 30 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '导入模板');
    XLSX.writeFile(wb, '中原收单贷客户意向表_导入模板.xlsx');
    showToast('已成功下载导入模板！', 'info');
  };

  // ─── 导入解析 ───
  const parseImportFile = async (file: File): Promise<ImportPreviewResult> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          if (rawRows.length === 0) {
            resolve({
              total: 0,
              successCount: 0,
              failCount: 0,
              validList: [],
              errorList: [{ rowNumber: 1, reason: '文件内容为空，请检查数据后重试', rawData: {} }],
            });
            return;
          }

          const validList: Partial<ZhongyuanLoanIntentItem>[] = [];
          const errorList: { rowNumber: number; reason: string; rawData: Record<string, any> }[] = [];

          rawRows.forEach((row, idx) => {
            const rowNumber = idx + 2; // Excel 数据行号 (包含表头)
            const mName = String(row['商户名称*'] || row['商户名称'] || '').trim();
            const aggId = String(row['聚合商户号*'] || row['聚合商户号'] || '').trim();
            const regionStr = String(row['所属区域*'] || row['所属区域'] || '').trim();
            const addr = String(row['经营地址*'] || row['经营地址'] || '').trim();
            const legalName = String(row['法人姓名*'] || row['法人姓名'] || '').trim();
            const legalPhone = String(row['法人联系方式*'] || row['法人联系方式'] || '').trim();
            const settleName = String(row['结算人姓名*'] || row['结算人姓名'] || legalName).trim();
            const settlePhone = String(row['结算人联系方式*'] || row['结算人联系方式'] || legalPhone).trim();
            const applyD = String(row['提交日期'] || row['申请日期'] || row['申请时间'] || new Date().toISOString().slice(0, 10)).trim();
            const salesName = String(row['所属业务员'] || '导入业务员').trim();
            const branch = String(row['所属分公司'] || '郑州分公司').trim();
            const center = String(row['所属运营中心'] || '华中运营中心').trim();
            const group = String(row['所属集团'] || '汇通集团').trim();
            const statusRaw = String(row['办理状态'] || '已申请').trim() as LoanStatus;
            const remark = String(row['备注'] || '批量导入').trim();

            if (!mName) {
              errorList.push({ rowNumber, reason: '商户名称为必填项', rawData: row });
              return;
            }
            if (!aggId) {
              errorList.push({ rowNumber, reason: '聚合商户号为必填项', rawData: row });
              return;
            }

            const regionArr = regionStr ? regionStr.split(/[/-]/).map((s) => s.trim()).filter(Boolean) : ['河南省', '郑州市', '金水区'];

            const validStatuses: LoanStatus[] = ['未申请', '已申请', '拒绝', '已通过', '已提款'];

            validList.push({
              merchantName: mName,
              aggregatedMerchantId: aggId,
              region: regionArr,
              regionText: regionArr.join('/'),
              businessAddress: addr || '—',
              legalPersonName: legalName || '—',
              legalPersonPhone: legalPhone || '—',
              settlementPersonName: settleName || legalName || '—',
              settlementPersonPhone: settlePhone || legalPhone || '—',
              applyDate: applyD,
              salespersonName: salesName,
              branchCompany: branch,
              operationCenter: center,
              groupName: group,
              status: validStatuses.includes(statusRaw) ? statusRaw : '已申请',
              remark,
            });
          });

          resolve({
            total: rawRows.length,
            successCount: validList.length,
            failCount: errorList.length,
            validList,
            errorList,
          });
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsArrayBuffer(file);
    });
  };

  const confirmImport = (validList: Partial<ZhongyuanLoanIntentItem>[]) => {
    if (validList.length === 0) return;
    const count = batchImportItems(validList, '当前操作人');
    showToast(`成功导入 ${count} 条客户意向数据！`, 'success');
    closeImportModal();
    setCurrentPage(1);
  };

  return {
    // 列表与分页
    items,
    filteredData,
    paginatedData,
    totalItems,
    totalPages,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,

    // 勾选状态
    selectedIds,
    handleSelectAll,
    handleSelectItem,

    // 筛选状态与操作
    filters,
    handleFilterChange,
    handleSearch,
    handleResetFilters,

    // 选项源
    teamTreeData,
    regionOptions,
    statusOptions: LOAN_STATUS_OPTIONS,

    // 弹窗状态与操作
    isDetailOpen,
    detailItem,
    openDetail,
    closeDetail,

    isStatusOpen,
    statusItem,
    openStatusModal,
    closeStatusModal,
    submitStatusChange,

    isBatchStatusOpen,
    openBatchStatusModal,
    closeBatchStatusModal,
    submitBatchStatusChange,

    isImportOpen,
    openImportModal,
    closeImportModal,
    parseImportFile,
    confirmImport,

    // 导出与模板
    handleExportExcel,
    handleDownloadTemplate,

    // 消息反馈
    toastMsg,
    showToast,
  };
}
