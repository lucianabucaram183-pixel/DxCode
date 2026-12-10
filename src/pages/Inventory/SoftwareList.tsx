import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { useNavigate } from 'react-router-dom';
import { useInventoryStore, SoftwareListItem, SoftwareUsageStatus } from '../../store/useInventoryStore';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORIES, SOFTWARE_CATEGORY_MISMATCH_TIP, getDeviceCategory } from '../../constants/deviceCategories';
import { getCatalogByCode } from '../../constants/deviceCatalog';
import {
  Search,
  RotateCcw,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Box,
  Edit3,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  UploadCloud,
  FileDown,
  HelpCircle
} from 'lucide-react';

const TEAM_OPTIONS = [
  '华南先锋团队',
  '华中精英团队',
  '华东雷霆团队',
  '北方战友团队',
  '西南领航团队',
  '西北开拓团队',
];

const BRANCH_OPTIONS = [
  '广东分公司',
  '浙江分公司',
  '江苏分公司',
  '北京分公司',
  '四川分公司',
  '陕西分公司',
];

const OPS_CENTER_OPTIONS = [
  '深圳运营中心',
  '杭州运营中心',
  '南京运营中心',
  '北京运营中心',
  '成都运营中心',
  '西安运营中心',
];

const SOFTWARE_PRODUCT_PRESETS = [
  '慧徕店智能餐饮SaaS系统',
  '多鑫创联商户智能经营ERP',
  '象过河云端财税一体化系统',
  '慧徕店新零售百货管理软件',
  '多鑫创联CRM私域领航版',
  '象过河仓储物流扫码系统',
];

// 多选下拉组件 (支持搜索与多选)
const MultiSelectDropdown = ({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = '请选择'
}: {
  label: string;
  options: string[];
  selectedValues: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    return options.filter((o) => o.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [options, searchQuery]);

  const toggleOption = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  return (
    <div className="relative">
      <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
        {label} <span className="text-[10px] text-primary-500 font-normal">(支持多选)</span>
      </label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-left font-semibold cursor-pointer"
      >
        <span className="truncate text-slate-800 dark:text-zinc-200">
          {selectedValues.length === 0
            ? `全部${label}`
            : `已选 ${selectedValues.length} 项: ${selectedValues.join(', ')}`}
        </span>
        <ChevronDown size={14} className="text-slate-400 shrink-0 ml-1" />
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-3 space-y-2 max-h-60 overflow-y-auto animate-in fade-in duration-150">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索选项..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div className="flex items-center justify-between border-b pb-1 border-slate-100 dark:border-zinc-800">
            <span className="text-[10px] font-bold text-slate-400">点击多选</span>
            {selectedValues.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[10px] text-rose-600 hover:underline cursor-pointer"
              >
                清空已选
              </button>
            )}
          </div>
          {filteredOptions.map((opt) => {
            const checked = selectedValues.includes(opt);
            return (
              <label
                key={opt}
                onClick={() => toggleOption(opt)}
                className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {}}
                  className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span className={checked ? 'font-bold text-primary-600' : 'text-slate-700 dark:text-zinc-300'}>
                  {opt}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function SoftwareList() {
  const navigate = useNavigate();
  const { softwareInventoryList, updateSoftwareItem, addBatchTransfer, addInboundAudit, transferRecords } = useInventoryStore();

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ──── 规则说明 Modal State ────
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  // ──── 需求 1: 归属团队、归属运营中心、归属分公司 顺序放一起且支持多选 ────
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [filterProductCodeInput, setFilterProductCodeInput] = useState('');
  const [filterSoftwareNameInput, setFilterSoftwareNameInput] = useState('');
  const [filterUsageStatus, setFilterUsageStatus] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('全部');
  
  // 按照顺序: 归属团队、归属运营中心、归属分公司 多选
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedOpsCenters, setSelectedOpsCenters] = useState<string[]>([]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);

  // 其它高级拆分筛选项
  const [filterInstMchNoInput, setFilterInstMchNoInput] = useState('');
  const [filterMerchantNoInput, setFilterMerchantNoInput] = useState('');
  const [filterMerchantNameInput, setFilterMerchantNameInput] = useState('');
  const [filterMerchantTradeNameInput, setFilterMerchantTradeNameInput] = useState('');
  const [filterSalesmanNameInput, setFilterSalesmanNameInput] = useState('');
  const [filterSalesmanPhoneInput, setFilterSalesmanPhoneInput] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editItemModal, setEditItemModal] = useState<SoftwareListItem | null>(null);

  // ──── 批量划拨 Modal ────
  const [transferType, setTransferType] = useState<'下拨' | '回拨'>('下拨');
  const [transferSoftwareName, setTransferSoftwareName] = useState(SOFTWARE_PRODUCT_PRESETS[0]);
  const [transferCount, setTransferCount] = useState<number>(10);
  const [transferReceiver, setTransferReceiver] = useState(TEAM_OPTIONS[0]);
  const [transferRemark, setTransferRemark] = useState('');

  const [pendingTransfers, setPendingTransfers] = useState<{
    id: string;
    softwareName: string;
    count: number;
    receiver: string;
    transferType: '下拨' | '回拨';
    remark: string;
  }[]>([]);

  // ──── 3步导入库存软件 Modal ────
  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [importFailRecords, setImportFailRecords] = useState<any[]>([]);

  const handleDownloadImportTemplate = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      ['产品大类', '软件类型（软件名称）', '产品编号', '入库数量'],
      ['慧徕店收银（餐饮）', '云进销存SaaS系统', 'SW-SAAS-001', 10],
      ['慧徕店收银（餐饮）', '慧掌柜', 'SW-HZG-002', 5],
    ]);
    ws['!cols'] = [{ wch: 14 }, { wch: 26 }, { wch: 20 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, '软件库存导入模板');

    const guide = XLSX.utils.aoa_to_sheet([
      ['字段', '是否必填', '填写说明'],
      ['产品大类', '必填', DEVICE_CATEGORIES.join('、')],
      ['软件类型（软件名称）', '必填', '须与产品大类匹配，软件类产品统一归属「智慧经营」'],
      ['产品编号', '必填', '唯一，不可重复'],
      ['入库数量', '必填', '正整数'],
      [],
      ['校验规则', '', SOFTWARE_CATEGORY_MISMATCH_TIP],
    ]);
    guide['!cols'] = [{ wch: 20 }, { wch: 12 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, guide, '导入说明');

    XLSX.writeFile(wb, '软件库存标准导入模板.xlsx');
    showToast('软件库存标准导入模板.xlsx 下载成功！', 'info');
  };

  const handleChooseImportFile = () => {
    setUploadedFileName('软件库存标准导入模板数据表_20260811.xlsx');
  };

  const handleGoToImportStep2 = () => {
    if (!uploadedFileName) {
      showToast('请先选择导入的 Excel 格式文件！', 'error');
      return;
    }
    setImportFailRecords([
      {
        softwareCode: 'SW-ERR-001',
        softwareName: '',
        deviceCategory: '慧徕店收银（餐饮）',
        count: 0,
        instMchNo: 'MCH-88001',
        failReason: '软件名称与入库数量为空缺无效值',
      },
      {
        softwareCode: 'SW-ERR-002',
        softwareName: '慧徕店智能餐饮SaaS系统',
        deviceCategory: '云打印机',
        count: 5,
        instMchNo: 'MCH-88002',
        failReason: SOFTWARE_CATEGORY_MISMATCH_TIP,
      },
    ]);
    setImportStep(2);
  };

  const handleSubmitImportToAudit = () => {
    addInboundAudit({
      productType: '软件',
      inboundDate: new Date().toISOString().slice(0, 10),
      inboundCount: 100,
      productName: '智能经营ERP/SaaS批量软件库',
      productModel: 'SW-BATCH-2026',
      submitter: localStorage.getItem('user_name') || '张管理',
      detailRows: [],
    });

    showToast('批量库存导入申请已提交！数据已同步至【库存管理 → 入库审核】。', 'success');
    setIsImportModalOpen(false);
    setImportStep(1);
    setUploadedFileName(null);
  };

  // ──── Edit Modal State ────
  const [editSoftwareName, setEditSoftwareName] = useState('');
  const [editProductCode, setEditProductCode] = useState('');
  const [editInstMchNo, setEditInstMchNo] = useState('');
  const [editMerchantName, setEditMerchantName] = useState('');
  const [editMerchantTradeName, setEditMerchantTradeName] = useState('');
  const [editMerchantNo, setEditMerchantNo] = useState('');
  const [editUsageStatus, setEditUsageStatus] = useState<SoftwareUsageStatus>('未使用');
  const [editRemark, setEditRemark] = useState('');

  const handleResetFilters = () => {
    setFilterProductCodeInput('');
    setFilterSoftwareNameInput('');
    setFilterUsageStatus('all');
    setFilterCategory('全部');
    setSelectedTeams([]);
    setSelectedOpsCenters([]);
    setSelectedBranches([]);
    setFilterInstMchNoInput('');
    setFilterMerchantNoInput('');
    setFilterMerchantNameInput('');
    setFilterMerchantTradeNameInput('');
    setFilterSalesmanNameInput('');
    setFilterSalesmanPhoneInput('');
    setCurrentPage(1);
  };

  // 产品大类按映射表取值：软件类产品统一归属「慧徕店收银（餐饮）」
  const softwareCategoryOptions = useMemo(
    () => Array.from(new Set(softwareInventoryList.map((item) => getCatalogByCode(item.productCode)?.category || getDeviceCategory(item.softwareName) || '慧徕店收银（餐饮）'))) as string[],
    [softwareInventoryList]
  );

  // Filtered List
  const filteredList = useMemo(() => {
    return softwareInventoryList.filter((item) => {
      if (filterProductCodeInput && !item.productCode.toLowerCase().includes(filterProductCodeInput.toLowerCase())) return false;
      if (filterSoftwareNameInput && !item.softwareName.toLowerCase().includes(filterSoftwareNameInput.toLowerCase())) return false;
      if (filterCategory !== '全部' && (getCatalogByCode(item.productCode)?.category || getDeviceCategory(item.softwareName) || '慧徕店收银（餐饮）') !== filterCategory) return false;
      if (filterUsageStatus !== 'all' && (item.usageStatus || (item.activationStatus === '已激活' ? '已开通' : '未使用')) !== filterUsageStatus) return false;
      
      // 归属团队、归属运营中心、归属分公司 多选过滤
      if (selectedTeams.length > 0 && !selectedTeams.includes(item.teamName)) return false;
      if (selectedOpsCenters.length > 0 && (!item.opsCenterName || !selectedOpsCenters.includes(item.opsCenterName))) return false;
      if (selectedBranches.length > 0 && (!item.branchName || !selectedBranches.includes(item.branchName))) return false;

      if (filterInstMchNoInput && !item.institutionMerchantNo.toLowerCase().includes(filterInstMchNoInput.toLowerCase())) return false;
      if (filterMerchantNoInput && !item.merchantNo.toLowerCase().includes(filterMerchantNoInput.toLowerCase())) return false;
      if (filterMerchantNameInput && !item.merchantName.toLowerCase().includes(filterMerchantNameInput.toLowerCase())) return false;
      if (filterMerchantTradeNameInput && (!item.merchantTradeName || !item.merchantTradeName.toLowerCase().includes(filterMerchantTradeNameInput.toLowerCase()))) return false;
      if (filterSalesmanNameInput && !item.salesmanName.toLowerCase().includes(filterSalesmanNameInput.toLowerCase())) return false;
      if (filterSalesmanPhoneInput && !item.salesmanPhone.includes(filterSalesmanPhoneInput)) return false;

      return true;
    });
  }, [
    softwareInventoryList,
    filterProductCodeInput,
    filterSoftwareNameInput,
    filterCategory,
    filterUsageStatus,
    selectedTeams,
    selectedOpsCenters,
    selectedBranches,
    filterInstMchNoInput,
    filterMerchantNoInput,
    filterMerchantNameInput,
    filterMerchantTradeNameInput,
    filterSalesmanNameInput,
    filterSalesmanPhoneInput
  ]);

  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  // 5项数据汇总
  const summaryStats = useMemo(() => {
    const total = softwareInventoryList.length;
    const opened = softwareInventoryList.filter((i) => (i.usageStatus || (i.activationStatus === '已激活' ? '已开通' : '未使用')) === '已开通').length;
    const locked = softwareInventoryList.filter((i) => i.usageStatus === '锁定').length;
    const unused = Math.max(0, total - opened - locked);
    
    const transferred = transferRecords
      .filter((r) => r.category === '软件' && r.transferType === '下拨')
      .reduce((sum, r) => sum + r.count, 0);
    const transferable = Math.max(0, total - (transferred % (total || 1)));

    return { total, opened, locked, unused, transferable };
  }, [softwareInventoryList, transferRecords]);

  // 导出列表
  const handleExportList = () => {
    if (filteredList.length === 0) {
      showToast('当前筛选列表中暂无数据可导出！', 'error');
      return;
    }
    const headers = [
      '产品编号',
      '产品大类',
      '产品名称',
      '使用状态',
      '商户名称',
      '商户经营名称',
      '聚合商户号',
      '机构商户号',
      '业务员姓名',
      '业务员账号',
      '归属分公司',
      '归属运营中心',
      '归属团队'
    ];
    const rows = filteredList.map((item) => [
      item.productCode,
      getCatalogByCode(item.productCode)?.category || getDeviceCategory(item.softwareName) || '慧徕店收银（餐饮）',
      item.softwareName,
      item.usageStatus || (item.activationStatus === '已激活' ? '已开通' : '未使用'),
      item.merchantName || '—',
      item.merchantTradeName || '—',
      item.merchantNo || '—',
      item.institutionMerchantNo || '—',
      item.salesmanName,
      item.salesmanPhone,
      item.branchName || '—',
      item.opsCenterName || '—',
      item.teamName
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `软件库存列表_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`已成功将 ${filteredList.length} 条软件库存数据导出为表格！`, 'success');
  };

  // 划拨逻辑
  const handleAddPendingTransfer = () => {
    if (!transferSoftwareName) {
      showToast('请选择划拨软件产品！', 'error');
      return;
    }
    if (transferCount <= 0) {
      showToast('划拨数量必须大于 0！', 'error');
      return;
    }
    setPendingTransfers([
      ...pendingTransfers,
      {
        id: `SW-PT-${Date.now()}`,
        softwareName: transferSoftwareName,
        count: transferCount,
        receiver: transferReceiver,
        transferType: transferType,
        remark: transferRemark || '无',
      },
    ]);
    setTransferRemark('');
    showToast('已添加到待划拨软件清单！', 'success');
  };

  const handleSubmitBatchTransfer = () => {
    if (pendingTransfers.length === 0) {
      showToast('待划拨软件清单为空，请先添加划拨明细！', 'error');
      return;
    }

    const batchTransferId = `TRF-${Date.now().toString().slice(-8)}`;
    const now = new Date().toLocaleString();

    // 按 (软件名称 + 划拨类型 + 接收团队) 归并为单条记录
    const groupMap = new Map<string, typeof pendingTransfers>();
    pendingTransfers.forEach((item) => {
      const key = `${item.softwareName}___${item.transferType}___${item.receiver}`;
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
      }
      groupMap.get(key)!.push(item);
    });

    const recordsToSubmit: any[] = [];
    groupMap.forEach((items) => {
      const first = items[0];
      const totalCount = items.reduce((sum, it) => sum + it.count, 0);

      recordsToSubmit.push({
        id: batchTransferId,
        transferType: first.transferType,
        category: '软件',
        deviceType: first.softwareName as any,
        productName: first.softwareName,
        productCode: 'SOFT-PROD-8801',
        count: totalCount,
        receiver: first.receiver,
        operator: localStorage.getItem('user_name') || '管理员',
        transferTime: now,
      });
    });

    addBatchTransfer(recordsToSubmit);

    const totalCount = pendingTransfers.reduce((sum, item) => sum + item.count, 0);
    showToast(`成功提交软件划拨单【${batchTransferId}】（共划拨 ${totalCount} 套软件）！数据已同步至【划拨记录】。`, 'success');
    setPendingTransfers([]);
    setIsTransferModalOpen(false);
  };

  // Edit Single Item
  const handleOpenEdit = (item: SoftwareListItem) => {
    setEditItemModal(item);
    setEditSoftwareName(item.softwareName);
    setEditProductCode(item.productCode);
    setEditInstMchNo(item.institutionMerchantNo);
    setEditMerchantName(item.merchantName);
    setEditMerchantTradeName(item.merchantTradeName || '');
    setEditMerchantNo(item.merchantNo);
    setEditUsageStatus(item.usageStatus || (item.activationStatus === '已激活' ? '已开通' : '未使用'));
    setEditRemark(item.remark);
  };

  const handleSaveEdit = () => {
    if (!editItemModal) return;
    updateSoftwareItem(editItemModal.id, {
      softwareName: editSoftwareName,
      productCode: editProductCode,
      institutionMerchantNo: editInstMchNo,
      merchantName: editMerchantName,
      merchantTradeName: editMerchantTradeName,
      merchantNo: editMerchantNo,
      usageStatus: editUsageStatus,
      remark: editRemark,
    });
    showToast(`产品编号 [${editProductCode}] 信息更新成功！`);
    setEditItemModal(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* 5项数据汇总 */}
      <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-zinc-800">
          <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
            <Box size={16} className="text-primary-500" />
            软件库存数据汇总统计
          </span>
          <button
            type="button"
            onClick={() => setRulesModalOpen(true)}
            className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle size={14} />
            规则说明
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
          <div className="bg-slate-50 dark:bg-zinc-800/60 p-3.5 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
            <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-semibold">库存总数</div>
            <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
              {summaryStats.total} <span className="text-xs font-normal text-slate-400">套</span>
            </div>
          </div>

          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">已开通数</div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {summaryStats.opened} <span className="text-xs font-normal text-emerald-500/70">套</span>
            </div>
          </div>

          <div className="bg-amber-50/50 dark:bg-amber-950/20 p-3.5 rounded-xl border border-amber-200/60 dark:border-amber-800/60 space-y-1">
            <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">锁定数</div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono">
              {summaryStats.locked} <span className="text-xs font-normal text-amber-500/70">套</span>
            </div>
          </div>

          <div className="bg-blue-50/50 dark:bg-blue-950/20 p-3.5 rounded-xl border border-blue-200/60 dark:border-blue-800/60 space-y-1">
            <div className="text-[11px] text-blue-700 dark:text-blue-400 font-semibold">未使用数</div>
            <div className="text-xl font-black text-blue-600 dark:text-blue-400 font-mono">
              {summaryStats.unused} <span className="text-xs font-normal text-blue-500/70">套</span>
            </div>
          </div>

          <div className="bg-purple-50/50 dark:bg-purple-950/20 p-3.5 rounded-xl border border-purple-200/60 dark:border-purple-800/60 space-y-1">
            <div className="text-[11px] text-purple-700 dark:text-purple-400 font-semibold">可划拨数</div>
            <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono">
              {summaryStats.transferable} <span className="text-xs font-normal text-purple-500/70">套</span>
            </div>
          </div>
        </div>
      </div>

      {/* ──── 需求 1: 归属团队、归属运营中心、归属分公司 顺序放一起且支持多选 ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品编号</label>
            <input
              type="text"
              value={filterProductCodeInput}
              onChange={(e) => setFilterProductCodeInput(e.target.value)}
              placeholder="搜索产品编号"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品大类</label>
            <M3Select
              value={filterCategory}
              onChange={(val) => setFilterCategory(String(val))}
              options={[{ value: '全部', label: '全部产品大类' }, ...softwareCategoryOptions.map((n) => ({ value: n, label: n }))]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
            <input
              type="text"
              value={filterSoftwareNameInput}
              onChange={(e) => setFilterSoftwareNameInput(e.target.value)}
              placeholder="搜索产品名称"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">使用状态</label>
            <M3Select
              value={filterUsageStatus}
              onChange={setFilterUsageStatus}
              options={[
                { value: 'all', label: '全部使用状态' },
                { value: '已开通', label: '已开通' },
                { value: '锁定', label: '锁定' },
                { value: '未使用', label: '未使用' },
              ]}
            />
          </div>

          {/* 1. 归属团队 (多选) */}
          <MultiSelectDropdown
            label="归属团队"
            options={TEAM_OPTIONS}
            selectedValues={selectedTeams}
            onChange={setSelectedTeams}
          />
        </div>

        {/* 按照顺序: 2. 归属运营中心 (多选) -> 3. 归属分公司 (多选) 放在一起 */}
        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800 animate-in fade-in duration-150">
            {/* 2. 归属运营中心 (多选) */}
            <MultiSelectDropdown
              label="归属运营中心"
              options={OPS_CENTER_OPTIONS}
              selectedValues={selectedOpsCenters}
              onChange={setSelectedOpsCenters}
            />

            {/* 3. 归属分公司 (多选) */}
            <MultiSelectDropdown
              label="归属分公司"
              options={BRANCH_OPTIONS}
              selectedValues={selectedBranches}
              onChange={setSelectedBranches}
            />

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户经营名称</label>
              <input
                type="text"
                value={filterMerchantTradeNameInput}
                onChange={(e) => setFilterMerchantTradeNameInput(e.target.value)}
                placeholder="搜索商户经营名称"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
              <input
                type="text"
                value={filterMerchantNameInput}
                onChange={(e) => setFilterMerchantNameInput(e.target.value)}
                placeholder="搜索商户名称"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
              <input
                type="text"
                value={filterMerchantNoInput}
                onChange={(e) => setFilterMerchantNoInput(e.target.value)}
                placeholder="搜索聚合商户号"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">机构商户号</label>
              <input
                type="text"
                value={filterInstMchNoInput}
                onChange={(e) => setFilterInstMchNoInput(e.target.value)}
                placeholder="搜索机构商户号"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员姓名</label>
              <input
                type="text"
                value={filterSalesmanNameInput}
                onChange={(e) => setFilterSalesmanNameInput(e.target.value)}
                placeholder="搜索业务员姓名"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员账号</label>
              <input
                type="text"
                value={filterSalesmanPhoneInput}
                onChange={(e) => setFilterSalesmanPhoneInput(e.target.value)}
                placeholder="搜索业务员账号/手机"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>
          </div>
        )}

        {/* 筛选按钮与工具栏 */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            className="text-primary-600 dark:text-primary-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
          >
            {isFilterExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {isFilterExpanded ? '收起高级拆分筛选' : '展开高级拆分筛选 (归属运营中心/归属分公司/经营名称/业务员等)'}
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Search size={14} />
              查询
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} />
              重置
            </button>

            <button
              type="button"
              onClick={handleExportList}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <FileDown size={14} />
              导出列表
            </button>

            <button
              type="button"
              onClick={() => setIsTransferModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <ArrowRightLeft size={14} />
              批量划拨
            </button>
            <button
              type="button"
              onClick={() => {
                setImportStep(1);
                setUploadedFileName(null);
                setIsImportModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <UploadCloud size={14} />
              导入库存软件
            </button>
          </div>
        </div>
      </div>

      {/* 软件列表表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">产品编号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品大类</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">使用状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户经营名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">机构商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">业务员信息</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属分公司</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属运营中心</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属团队</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedList.map((item) => {
                const st = item.usageStatus || (item.activationStatus === '已激活' ? '已开通' : '未使用');
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{item.productCode}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-primary-500/10 text-primary-600 border-primary-500/20">
                        {getCatalogByCode(item.productCode)?.category || getDeviceCategory(item.softwareName) || '慧徕店收银（餐饮）'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-primary-600 whitespace-nowrap">{item.softwareName}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          st === '已开通'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            : st === '锁定'
                            ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                            : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                        }`}
                      >
                        {st}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">{item.merchantName || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-primary-700 dark:text-primary-300 whitespace-nowrap">{item.merchantTradeName || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{item.merchantNo || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{item.institutionMerchantNo || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-white">{item.salesmanName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{item.salesmanPhone}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-600 dark:text-zinc-300 whitespace-nowrap">{item.branchName || '—'}</td>
                    <td className="px-4 py-3 font-medium text-slate-600 dark:text-zinc-300 whitespace-nowrap">{item.opsCenterName || '—'}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{item.teamName}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="px-2.5 py-1 bg-primary-500/10 hover:bg-primary-500/20 text-primary-600 rounded-md font-semibold text-[11px] cursor-pointer"
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(`/inventory/software-transfer-records?code=${encodeURIComponent(item.productCode)}&name=${encodeURIComponent(item.softwareName)}`);
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300 rounded-md font-semibold text-[11px] cursor-pointer"
                        >
                          划拨记录
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredList.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* 规则说明 Modal */}
      {rulesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle size={18} className="text-primary-500" />
                软件库存数据汇总与计算规则说明
              </h3>
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 text-slate-700 dark:text-zinc-300 leading-relaxed">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
                <div className="font-bold text-slate-900 dark:text-white">1. 库存总数</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">当前软件库存数据的记录总量。</div>
              </div>

              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
                <div className="font-bold text-emerald-800 dark:text-emerald-300">2. 已开通数</div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  指已付费且已开通正式服务的数量。超过试用期系统将自动更新为已开通。
                </div>
              </div>

              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-800/60 space-y-1">
                <div className="font-bold text-amber-800 dark:text-amber-300">3. 锁定数</div>
                <div className="text-[11px] text-amber-700 dark:text-amber-400">
                  指已购买但未开通正式服务的数量。如果商户试用期退款则更新为未使用，如果开通正式服务则改为已开通。
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-800/60 space-y-1">
                <div className="font-bold text-blue-800 dark:text-blue-300">4. 未使用数</div>
                <div className="text-[11px] text-blue-700 dark:text-blue-400">
                  指属于库存数。计算规则：<span className="font-mono font-bold">未使用 = 库存总数 - 已开通 - 锁定数</span>。
                </div>
              </div>

              <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200/60 dark:border-purple-800/60 space-y-1">
                <div className="font-bold text-purple-800 dark:text-purple-300">5. 可划拨数</div>
                <div className="text-[11px] text-purple-700 dark:text-purple-400">
                  指当前可分配下拨给团队的配额套数。计算规则：<span className="font-mono font-bold">可划拨数 = 库存总数 - 下拨数量</span>。
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 transition-colors cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 软件批量划拨 Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-600 rounded-xl">
                  <ArrowRightLeft size={18} />
                </div>
                软件批量划拨配置
              </h3>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨方向类型</label>
                  <M3Select
                    value={transferType}
                    onChange={(val) => setTransferType(val as any)}
                    options={[
                      { value: '下拨', label: '下拨 (下发给团队)' },
                      { value: '回拨', label: '回拨 (回收至库存)' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨软件产品</label>
                  <M3Select
                    value={transferSoftwareName}
                    onChange={setTransferSoftwareName}
                    options={SOFTWARE_PRODUCT_PRESETS.map((p) => ({ value: p, label: p }))}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨数量(套)</label>
                  <input
                    type="number"
                    min="1"
                    value={transferCount}
                    onChange={(e) => setTransferCount(parseInt(e.target.value) || 1)}
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold text-center"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">接收团队</label>
                  <M3Select
                    value={transferReceiver}
                    onChange={setTransferReceiver}
                    options={TEAM_OPTIONS.map((t) => ({ value: t, label: t }))}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨备注说明</label>
                <input
                  type="text"
                  value={transferRemark}
                  onChange={(e) => setTransferRemark(e.target.value)}
                  placeholder="如：华南战队7月份SaaS授权紧急调配"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddPendingTransfer}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer"
                >
                  + 添加到待划拨软件清单
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs">
                待提交划拨清单 ({pendingTransfers.length} 笔)
              </div>
              <div className="border border-slate-200 dark:border-zinc-700 rounded-2xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">类型</th>
                      <th className="p-2.5">产品大类</th>
                      <th className="p-2.5">软件产品</th>
                      <th className="p-2.5 font-mono text-center">数量</th>
                      <th className="p-2.5">接收团队</th>
                      <th className="p-2.5 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {pendingTransfers.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="p-2.5 font-semibold text-blue-600">{item.transferType}</td>
                        <td className="p-2.5 text-slate-600 dark:text-zinc-400">{getCatalogByCode(item.productCode)?.category || getDeviceCategory(item.softwareName) || '慧徕店收银（餐饮）'}</td>
                        <td className="p-2.5 font-bold">{item.softwareName}</td>
                        <td className="p-2.5 font-mono font-bold text-center">{item.count} 套</td>
                        <td className="p-2.5 font-medium">{item.receiver}</td>
                        <td className="p-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setPendingTransfers(pendingTransfers.filter((_, i) => i !== idx))}
                            className="text-rose-600 hover:underline cursor-pointer"
                          >
                            移除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitBatchTransfer}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 transition-colors cursor-pointer"
              >
                确认提交划拨
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3步导入库存软件 Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <UploadCloud size={18} className="text-emerald-600" />
                批量导入软件库存 (步骤 {importStep} / 3)
              </h3>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {importStep === 1 && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-3">
                  <div className="font-bold text-slate-800 dark:text-zinc-200">1. 下载标准导入 Excel 模板</div>
                  <button
                    type="button"
                    onClick={handleDownloadImportTemplate}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
                  >
                    <FileDown size={15} /> 下载《软件库存导入模板.xlsx》
                  </button>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                    模板字段顺序：产品大类、软件类型（软件名称）、产品编号、入库数量；产品大类需与软件类型匹配，不匹配时提示{SOFTWARE_CATEGORY_MISMATCH_TIP}，无法导入。
                  </div>
                </div>

                <div className="p-6 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-2xl text-center space-y-2">
                  <UploadCloud size={32} className="mx-auto text-slate-400" />
                  <div className="font-semibold text-slate-700 dark:text-zinc-300">
                    {uploadedFileName ? `已选择文件：${uploadedFileName}` : '点击选择或直接拖拽 Excel 文件到此处'}
                  </div>
                  <button
                    type="button"
                    onClick={handleChooseImportFile}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold cursor-pointer"
                  >
                    选择文件
                  </button>
                </div>
              </div>
            )}

            {importStep === 2 && (
              <div className="space-y-3">
                <div className="text-amber-600 font-semibold">校验发现 {importFailRecords.length} 条异常错误记录，请修正：</div>
                <div className="border border-slate-200 dark:border-zinc-700 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500">
                      <tr>
                        <th className="p-2.5">产品编号</th>
                        <th className="p-2.5">产品大类</th>
                        <th className="p-2.5">软件名称</th>
                        <th className="p-2.5 text-rose-600">错误原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importFailRecords.map((r, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          <td className="p-2.5 font-mono">{r.softwareCode || '未填写'}</td>
                          <td className="p-2.5">{r.deviceCategory || '未填写'}</td>
                          <td className="p-2.5">{r.softwareName || '未填写'}</td>
                          <td className="p-2.5 text-rose-600 font-semibold">{r.failReason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {importStep === 3 && (
              <div className="p-6 text-center space-y-3">
                <CheckCircle size={40} className="mx-auto text-emerald-500" />
                <div className="text-base font-bold text-slate-900 dark:text-white">Excel 校验通过！共包含 100 套软件库存数据</div>
                <div className="text-xs text-slate-500">提交后数据将自动生成单据同步至【库存管理】入库审核。</div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              {importStep === 1 && (
                <button
                  type="button"
                  onClick={handleGoToImportStep2}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-semibold shadow-xs hover:bg-emerald-700 cursor-pointer"
                >
                  下一步：校验解析文件
                </button>
              )}
              {importStep === 2 && (
                <button
                  type="button"
                  onClick={() => setImportStep(3)}
                  className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-semibold shadow-xs hover:bg-emerald-700 cursor-pointer"
                >
                  修正完成，进行最后确认
                </button>
              )}
              {importStep === 3 && (
                <button
                  type="button"
                  onClick={handleSubmitImportToAudit}
                  className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 cursor-pointer"
                >
                  确认提交入库申请
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Single Item Modal */}
      {editItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 size={18} className="text-primary-500" />
                编辑软件产品信息
              </h3>
              <button
                type="button"
                onClick={() => setEditItemModal(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品编号</label>
                <input
                  type="text"
                  value={editProductCode}
                  onChange={(e) => setEditProductCode(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
                <input
                  type="text"
                  value={editSoftwareName}
                  onChange={(e) => setEditSoftwareName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">使用状态</label>
                <M3Select
                  value={editUsageStatus}
                  onChange={(val) => setEditUsageStatus(val as any)}
                  options={[
                    { value: '已开通', label: '已开通' },
                    { value: '锁定', label: '锁定' },
                    { value: '未使用', label: '未使用' },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
                <input
                  type="text"
                  value={editMerchantName}
                  onChange={(e) => setEditMerchantName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户经营名称</label>
                <input
                  type="text"
                  value={editMerchantTradeName}
                  onChange={(e) => setEditMerchantTradeName(e.target.value)}
                  placeholder="如：悦食悦味音乐餐吧 (天河店)"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
                <input
                  type="text"
                  value={editMerchantNo}
                  onChange={(e) => setEditMerchantNo(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">机构商户号</label>
                <input
                  type="text"
                  value={editInstMchNo}
                  onChange={(e) => setEditInstMchNo(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">备注说明</label>
                <input
                  type="text"
                  value={editRemark}
                  onChange={(e) => setEditRemark(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setEditItemModal(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 transition-colors cursor-pointer"
              >
                保存修改
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
