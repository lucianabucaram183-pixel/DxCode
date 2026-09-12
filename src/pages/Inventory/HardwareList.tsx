import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useInventoryStore, HardwareListItem, HardwareUsageStatus } from '../../store/useInventoryStore';
import { useProductArchiveStore } from '../../store/useProductArchiveStore';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import {
  Search,
  RotateCcw,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Box,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  UploadCloud,
  FileDown,
  HelpCircle,
  FileSpreadsheet,
  Trash2,
  Plus,
  CheckCircle2,
  FileUp,
  Layers,
  Sparkles,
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

export interface PendingTransferItem {
  id: string;
  transferType: '下拨' | '回拨';
  hardwareType: string;
  receiver: string;
  startSn: string;
  endSn: string;
  count: number;
  operator: string;
  transferTime: string;
  source: 'manual' | 'import';
}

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

export default function HardwareList() {
  const navigate = useNavigate();
  const { hardwareInventoryList, addBatchTransfer, addInboundAudit, transferRecords } = useInventoryStore();
  const { products } = useProductArchiveStore();

  const hardwareTypeOptions = useMemo(() => {
    const archiveHardwares = products.filter((p) => p.type === 'hardware').map((p) => p.name);
    const presets = [
      '无线热敏云打印机',
      'AI 智能蓝牙枪型扫码器',
      'AI 智能云开电子钱箱',
      '商用双向高清客显副屏',
      '全自动条码重力电子秤',
    ];
    return Array.from(new Set([...archiveHardwares, ...presets]));
  }, [products]);

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ──── 规则说明 Modal State ────
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  // ──── 需求 1: 硬件列表筛选区域，把归属团队、归属运营中心、归属分公司 按照以上顺序放一起且支持多选 ────
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [filterSn, setFilterSn] = useState('');
  
  // 硬件名称 (支持多选)
  const [selectedHardwareNames, setSelectedHardwareNames] = useState<string[]>([]);
  const [isNameDropdownOpen, setIsNameDropdownOpen] = useState(false);

  // 使用状态 (单选，全部、已使用、未使用)
  const [filterUsageStatus, setFilterUsageStatus] = useState<string>('all');

  // 顺序: 1. 归属团队 -> 2. 归属运营中心 -> 3. 归属分公司 (全支持多选)
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [selectedOpsCenters, setSelectedOpsCenters] = useState<string[]>([]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);

  // 其它高级拆分筛选项
  const [filterMerchantNameInput, setFilterMerchantNameInput] = useState('');
  const [filterMerchantTradeNameInput, setFilterMerchantTradeNameInput] = useState('');
  const [filterMerchantNoInput, setFilterMerchantNoInput] = useState('');
  const [filterSalesmanNameInput, setFilterSalesmanNameInput] = useState('');
  const [filterSalesmanPhoneInput, setFilterSalesmanPhoneInput] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // ──── 批量划拨 Modal ────
  const [transferTab, setTransferTab] = useState<'manual' | 'import'>('manual');
  const [transferType, setTransferType] = useState<'下拨' | '回拨'>('下拨');
  const [transferHardwareType, setTransferHardwareType] = useState(hardwareTypeOptions[0]);
  const [transferStartSn, setTransferStartSn] = useState('SN-HW-77001');
  const [transferEndSn, setTransferEndSn] = useState('SN-HW-77010');
  const [transferCount, setTransferCount] = useState<number>(10);
  const [transferReceiver, setTransferReceiver] = useState(TEAM_OPTIONS[0]);
  const [transferOperator, setTransferOperator] = useState(localStorage.getItem('user_name') || '系统操作员');
  const [transferCustomTime, setTransferCustomTime] = useState(new Date().toISOString().slice(0, 19).replace('T', ' '));
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransferItem[]>([]);
  const [importDragActive, setImportDragActive] = useState(false);
  const transferFileInputRef = useRef<HTMLInputElement>(null);

  // ──── 3步导入硬件库存 Modal ────
  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [importFailRecords, setImportFailRecords] = useState<any[]>([]);

  const handleResetFilters = () => {
    setFilterSn('');
    setSelectedHardwareNames([]);
    setFilterUsageStatus('all');
    setSelectedTeams([]);
    setSelectedOpsCenters([]);
    setSelectedBranches([]);
    setFilterMerchantNameInput('');
    setFilterMerchantTradeNameInput('');
    setFilterMerchantNoInput('');
    setFilterSalesmanNameInput('');
    setFilterSalesmanPhoneInput('');
    setCurrentPage(1);
  };

  const toggleHardwareNameSelect = (name: string) => {
    if (selectedHardwareNames.includes(name)) {
      setSelectedHardwareNames(selectedHardwareNames.filter((n) => n !== name));
    } else {
      setSelectedHardwareNames([...selectedHardwareNames, name]);
    }
  };

  // Filtered List
  const filteredList = useMemo(() => {
    return hardwareInventoryList.filter((item) => {
      if (filterSn && !item.deviceSn.toLowerCase().includes(filterSn.toLowerCase())) return false;
      if (selectedHardwareNames.length > 0 && !selectedHardwareNames.includes(item.hardwareType)) return false;

      const currentStatus = item.usageStatus || (item.activationStatus === '已激活' ? '已使用' : '未使用');
      if (filterUsageStatus !== 'all' && currentStatus !== filterUsageStatus) return false;

      // 归属团队、归属运营中心、归属分公司 多选过滤
      if (selectedTeams.length > 0 && !selectedTeams.includes(item.teamName)) return false;
      if (selectedOpsCenters.length > 0 && (!item.opsCenterName || !selectedOpsCenters.includes(item.opsCenterName))) return false;
      if (selectedBranches.length > 0 && (!item.branchName || !selectedBranches.includes(item.branchName))) return false;

      if (filterMerchantNameInput && !item.merchantName.toLowerCase().includes(filterMerchantNameInput.toLowerCase())) return false;
      if (filterMerchantTradeNameInput && (!item.merchantTradeName || !item.merchantTradeName.toLowerCase().includes(filterMerchantTradeNameInput.toLowerCase()))) return false;
      if (filterMerchantNoInput && !item.merchantNo.toLowerCase().includes(filterMerchantNoInput.toLowerCase())) return false;
      if (filterSalesmanNameInput && !item.salesmanName.toLowerCase().includes(filterSalesmanNameInput.toLowerCase())) return false;
      if (filterSalesmanPhoneInput && !item.salesmanPhone.includes(filterSalesmanPhoneInput)) return false;

      return true;
    });
  }, [
    hardwareInventoryList,
    filterSn,
    selectedHardwareNames,
    filterUsageStatus,
    selectedTeams,
    selectedOpsCenters,
    selectedBranches,
    filterMerchantNameInput,
    filterMerchantTradeNameInput,
    filterMerchantNoInput,
    filterSalesmanNameInput,
    filterSalesmanPhoneInput
  ]);

  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  // 汇总数据
  const summaryStats = useMemo(() => {
    const total = hardwareInventoryList.length;
    const used = hardwareInventoryList.filter((i) => (i.usageStatus || (i.activationStatus === '已激活' ? '已使用' : '未使用')) === '已使用').length;
    const unused = Math.max(0, total - used);
    
    const transferred = transferRecords
      .filter((r) => r.category === '硬件' && r.transferType === '下拨')
      .reduce((sum, r) => sum + r.count, 0);
    const availableTransfer = Math.max(0, total - (transferred % (total || 1)));

    return { total, used, unused, availableTransfer };
  }, [hardwareInventoryList, transferRecords]);

  // 导出列表
  const handleExportList = () => {
    if (filteredList.length === 0) {
      showToast('当前筛选列表中暂无数据可导出！', 'error');
      return;
    }
    const headers = [
      '硬件SN',
      '绑定码',
      '硬件名称',
      '使用状态',
      '商户名称',
      '商户经营名称',
      '聚合商户号',
      '业务员姓名',
      '业务员账号',
      '归属分公司',
      '归属运营中心',
      '归属团队'
    ];
    const rows = filteredList.map((item) => [
      item.deviceSn,
      item.bindCode || '—',
      item.hardwareType,
      item.usageStatus || (item.activationStatus === '已激活' ? '已使用' : '未使用'),
      item.merchantName || '—',
      item.merchantTradeName || '—',
      item.merchantNo || '—',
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
    link.setAttribute('download', `硬件库存列表_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`已成功将 ${filteredList.length} 条硬件库存数据导出为表格！`, 'success');
  };

  // ──── 划拨模板下载与表格解析导入 ────
  const handleDownloadTransferTemplate = () => {
    const headers = [
      '划拨类型',
      '硬件类型编号',
      '接收团队账号',
      '起始SN',
      '结束SN',
    ];
    const sampleRows = [
      ['下拨', 'AI 智能蓝牙枪型扫码器', '华南先锋团队', 'SN-HW-77001', 'SN-HW-77010'],
      ['下拨', '智能人脸识别支付台式终端', '华东雷霆团队', 'SN-HW-88001', 'SN-HW-88005'],
      ['回拨', '4G 无线云音响播报盒', '华中精英团队', 'SN-HW-99001', 'SN-HW-99020'],
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    ws['!cols'] = [
      { wch: 12 }, // 划拨类型
      { wch: 28 }, // 硬件类型编号
      { wch: 20 }, // 接收团队账号
      { wch: 18 }, // 起始SN
      { wch: 18 }, // 结束SN
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '批量划拨导入模板');
    XLSX.writeFile(wb, `硬件批量划拨导入模板_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('已成功下载【硬件批量划拨标准模板.xlsx】！', 'success');
  };

  const handleImportTransferFile = (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      showToast('仅支持上传 .xlsx、.xls 或 .csv 格式的表格文件！', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        if (!data || data.length < 2) {
          showToast('导入的表格内容为空或缺少表头，请参考下载的模板格式！', 'error');
          return;
        }

        const headers = (data[0] as string[]).map((h) => (h || '').toString().trim());
        const headerMap: Record<string, number> = {};
        headers.forEach((h, idx) => {
          if (h.includes('划拨类型') || h.includes('类型')) headerMap['transferType'] = idx;
          if (h.includes('硬件类型') || h.includes('编号') || h.includes('名称') || h.includes('型号')) headerMap['hardwareType'] = idx;
          if (h.includes('接收团队') || h.includes('团队') || h.includes('账号')) headerMap['receiver'] = idx;
          if (h.includes('起始') || h.includes('开始')) headerMap['startSn'] = idx;
          if (h.includes('结束') || h.includes('终止')) headerMap['endSn'] = idx;
        });

        const rows = data.slice(1);
        const importedItems: PendingTransferItem[] = [];
        let skippedCount = 0;
        const currentLoginUser = localStorage.getItem('user_name') || '系统操作员';
        const currentSystemTime = new Date().toLocaleString();

        rows.forEach((row: any, rIdx) => {
          if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === '')) {
            return;
          }

          const rawType = (row[headerMap['transferType'] ?? 0] || '下拨').toString().trim();
          const tType: '下拨' | '回拨' = rawType.includes('回') ? '回拨' : '下拨';
          const hwType = (row[headerMap['hardwareType'] ?? 1] || '智能终端外设').toString().trim();
          const receiver = (row[headerMap['receiver'] ?? 2] || '华南先锋团队').toString().trim();
          const startSn = (row[headerMap['startSn'] ?? 3] || '').toString().trim();
          const endSn = (row[headerMap['endSn'] ?? 4] || startSn).toString().trim();
          
          // 划拨人和划拨时间由系统自动读取当前登录人员名称和导入系统时间
          const op = currentLoginUser;
          const tTime = currentSystemTime;

          if (!startSn) {
            skippedCount++;
            return;
          }

          // 计算 SN 数量
          let count = 1;
          const matchStart = startSn.match(/\d+$/);
          const matchEnd = endSn.match(/\d+$/);
          if (matchStart && matchEnd) {
            const startNum = parseInt(matchStart[0], 10);
            const endNum = parseInt(matchEnd[0], 10);
            if (endNum >= startNum) {
              count = endNum - startNum + 1;
            }
          }

          importedItems.push({
            id: `HW-IMP-${Date.now()}-${rIdx}`,
            transferType: tType,
            hardwareType: hwType,
            receiver,
            startSn,
            endSn,
            count: Math.max(1, count),
            operator: op,
            transferTime: tTime,
            source: 'import',
          });
        });

        if (importedItems.length === 0) {
          showToast('未能从表格中识别有效划拨数据，请检查起始SN等字段！', 'error');
          return;
        }

        setPendingTransfers((prev) => [...prev, ...importedItems]);
        showToast(
          `成功解析并导入 ${importedItems.length} 笔划拨记录至待划拨清单！${skippedCount > 0 ? ` (跳过 ${skippedCount} 条无效行)` : ''}`,
          'success'
        );
      } catch (err) {
        console.error(err);
        showToast('解析表格文件失败，请确保上传了标准的 .xlsx 或 .csv 文件！', 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  // 辅助计算单个号段内的数量
  const calcSegmentCount = (startSn: string, endSn: string): number => {
    if (!startSn) return 1;
    if (!endSn || startSn === endSn) return 1;
    const matchStart = startSn.match(/\d+$/);
    const matchEnd = endSn.match(/\d+$/);
    if (matchStart && matchEnd) {
      const startNum = parseInt(matchStart[0], 10);
      const endNum = parseInt(matchEnd[0], 10);
      if (endNum >= startNum) {
        return endNum - startNum + 1;
      }
    }
    return 1;
  };

  // 打开批量划拨弹窗并刷新默认经办人与系统时间
  const handleOpenTransferModal = () => {
    setTransferOperator(localStorage.getItem('user_name') || '系统操作员');
    setTransferCustomTime(new Date().toISOString().slice(0, 19).replace('T', ' '));
    setIsTransferModalOpen(true);
  };

  // 手动添加待划拨记录
  const handleAddPendingTransfer = () => {
    if (!transferStartSn.trim()) {
      showToast('请输入起始 SN 码！', 'error');
      return;
    }
    const startSn = transferStartSn.trim();
    const endSn = transferEndSn.trim() || startSn;
    const count = calcSegmentCount(startSn, endSn);
    const currentOp = transferOperator || localStorage.getItem('user_name') || '系统操作员';
    const currentTime = transferCustomTime || new Date().toLocaleString();

    setPendingTransfers([
      ...pendingTransfers,
      {
        id: `HW-PT-${Date.now()}`,
        hardwareType: transferHardwareType,
        startSn: startSn,
        endSn: endSn,
        count: Math.max(1, count),
        receiver: transferReceiver,
        transferType: transferType,
        operator: currentOp,
        transferTime: currentTime,
        source: 'manual',
      },
    ]);
    setTransferStartSn('');
    setTransferEndSn('');
    showToast(`已添加 ${count} 台硬件至待划拨清单！`, 'success');
  };

  // 确认提交所有待划拨记录 (同一批次共享单号，同类型自动归并号段)
  const handleSubmitBatchTransfer = () => {
    if (pendingTransfers.length === 0) {
      showToast('待划拨硬件清单为空，请先添加划拨明细！', 'error');
      return;
    }

    const batchTransferId = `TRF-${Date.now().toString().slice(-8)}`;
    const now = new Date().toLocaleString();

    // 按 (硬件类型 + 划拨类型 + 接收团队) 归并为单条记录
    const groupMap = new Map<string, typeof pendingTransfers>();
    pendingTransfers.forEach((item) => {
      const key = `${item.hardwareType}___${item.transferType}___${item.receiver}`;
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
      }
      groupMap.get(key)!.push(item);
    });

    const recordsToSubmit: any[] = [];
    groupMap.forEach((items) => {
      const first = items[0];
      const totalCount = items.reduce((sum, it) => sum + it.count, 0);
      const segments = items.map((it) => ({
        startSn: it.startSn,
        endSn: it.endSn,
        count: it.count,
      }));

      recordsToSubmit.push({
        id: batchTransferId,
        transferType: first.transferType,
        category: '硬件',
        deviceType: first.hardwareType as any,
        productName: first.hardwareType,
        productCode: 'HW-PROD-BATCH',
        segments: segments,
        startSn: first.startSn,
        endSn: items[items.length - 1].endSn || first.startSn,
        count: totalCount,
        receiver: first.receiver,
        operator: first.operator || localStorage.getItem('user_name') || '系统操作员',
        transferTime: first.transferTime || now,
      });
    });

    addBatchTransfer(recordsToSubmit);

    const totalDevices = pendingTransfers.reduce((sum, item) => sum + item.count, 0);
    showToast(
      `成功提交划拨单【${batchTransferId}】！生成 ${recordsToSubmit.length} 条类型归并记录（合计划拨 ${totalDevices} 台设备），数据已同步至【划拨记录】。`,
      'success'
    );
    setPendingTransfers([]);
    setIsTransferModalOpen(false);
  };

  const handleChooseImportFile = () => {
    setUploadedFileName('硬件库存标准导入模板数据表_20260811.xlsx');
  };

  const handleGoToImportStep2 = () => {
    if (!uploadedFileName) {
      showToast('请先选择导入的 Excel 格式文件！', 'error');
      return;
    }
    setImportFailRecords([
      {
        hardwareSn: 'SN-HW-ERR01',
        hardwareType: 'AI 智能蓝牙枪型扫码器',
        failReason: '硬件 SN 格式非法或重复存在',
      },
    ]);
    setImportStep(2);
  };

  const handleSubmitImportToAudit = () => {
    addInboundAudit({
      productType: '硬件',
      inboundDate: new Date().toISOString().slice(0, 10),
      inboundCount: 100,
      productName: '智能终端及配件外设硬件库',
      productModel: 'HW-BATCH-2026',
      submitter: localStorage.getItem('user_name') || '张管理',
      detailRows: [],
    });

    showToast('批量硬件库存导入申请已提交！数据已同步至【库存管理 → 入库审核】。', 'success');
    setIsImportModalOpen(false);
    setImportStep(1);
    setUploadedFileName(null);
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

      {/* 4项数据汇总 */}
      <div className="bg-white dark:bg-zinc-900 p-4.5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-zinc-800">
          <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5">
            <Box size={16} className="text-primary-500" />
            硬件库存数据汇总统计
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

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-slate-50 dark:bg-zinc-800/60 p-4 rounded-xl border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">库存总数</div>
            <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">
              {summaryStats.total} <span className="text-xs font-normal text-slate-400">台</span>
            </div>
          </div>

          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
            <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">已使用</div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {summaryStats.used} <span className="text-xs font-normal text-emerald-500/70">台</span>
            </div>
          </div>

          <div className="bg-blue-50/50 dark:bg-blue-950/20 p-4 rounded-xl border border-blue-200/60 dark:border-blue-800/60 space-y-1">
            <div className="text-xs text-blue-700 dark:text-blue-400 font-semibold">未使用</div>
            <div className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
              {summaryStats.unused} <span className="text-xs font-normal text-blue-500/70">台</span>
            </div>
          </div>

          <div className="bg-purple-50/50 dark:bg-purple-950/20 p-4 rounded-xl border border-purple-200/60 dark:border-purple-800/60 space-y-1">
            <div className="text-xs text-purple-700 dark:text-purple-400 font-semibold">可划拨数</div>
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
              {summaryStats.availableTransfer} <span className="text-xs font-normal text-purple-500/70">台</span>
            </div>
          </div>
        </div>
      </div>

      {/* ──── 需求 1: 归属团队、归属运营中心、归属分公司 顺序放一起且支持多选 ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">硬件 SN</label>
            <input
              type="text"
              value={filterSn}
              onChange={(e) => setFilterSn(e.target.value)}
              placeholder="搜索硬件 SN"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          {/* 硬件名称 (多选) */}
          <div className="relative">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              硬件名称 <span className="text-[10px] text-primary-500 font-normal">(支持多选)</span>
            </label>
            <button
              type="button"
              onClick={() => setIsNameDropdownOpen(!isNameDropdownOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-left font-semibold cursor-pointer"
            >
              <span className="truncate text-slate-800 dark:text-zinc-200">
                {selectedHardwareNames.length === 0
                  ? '全部硬件名称'
                  : `已选 ${selectedHardwareNames.length} 项: ${selectedHardwareNames.join(', ')}`}
              </span>
              <ChevronDown size={14} className="text-slate-400 shrink-0 ml-1" />
            </button>

            {isNameDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-3 space-y-2 max-h-56 overflow-y-auto animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b pb-1.5 border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-500">选择硬件名称 (多选)</span>
                  {selectedHardwareNames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedHardwareNames([])}
                      className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                    >
                      清空已选
                    </button>
                  )}
                </div>
                {hardwareTypeOptions.map((name) => {
                  const checked = selectedHardwareNames.includes(name);
                  return (
                    <label
                      key={name}
                      onClick={() => toggleHardwareNameSelect(name)}
                      className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {}}
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className={checked ? 'font-bold text-primary-600' : 'text-slate-700 dark:text-zinc-300'}>
                        {name}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* 使用状态 (单选) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">使用状态</label>
            <M3Select
              value={filterUsageStatus}
              onChange={setFilterUsageStatus}
              options={[
                { value: 'all', label: '全部使用状态' },
                { value: '已使用', label: '已使用' },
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
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
              <input
                type="text"
                value={filterMerchantNameInput}
                onChange={(e) => setFilterMerchantNameInput(e.target.value)}
                placeholder="搜索商户名称"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
              />
            </div>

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
            {isFilterExpanded ? '收起高级拆分筛选' : '展开高级拆分筛选 (归属运营中心/归属分公司/商户名称/业务员等)'}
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
              onClick={handleOpenTransferModal}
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
              导入硬件库存
            </button>
          </div>
        </div>
      </div>

      {/* 硬件列表表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">硬件SN</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">绑定码</th>
                <th className="px-4 py-3.5 whitespace-nowrap">硬件名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">使用状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户经营名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">业务员信息</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属分公司</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属运营中心</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属团队</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedList.map((item) => {
                const st = item.usageStatus || (item.activationStatus === '已激活' ? '已使用' : '未使用');
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{item.deviceSn}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 dark:text-zinc-400 whitespace-nowrap">{item.bindCode || '—'}</td>
                    <td className="px-4 py-3 font-bold text-blue-600 whitespace-nowrap">{item.hardwareType}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          st === '已使用'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                        }`}
                      >
                        {st}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">{item.merchantName || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-primary-700 dark:text-primary-300 whitespace-nowrap">{item.merchantTradeName || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{item.merchantNo || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-white">{item.salesmanName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{item.salesmanPhone}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-600 dark:text-zinc-300 whitespace-nowrap">{item.branchName || '—'}</td>
                    <td className="px-4 py-3 font-medium text-slate-600 dark:text-zinc-300 whitespace-nowrap">{item.opsCenterName || '—'}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{item.teamName}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            navigate(`/inventory/hardware-transfer-records?sn=${encodeURIComponent(item.deviceSn)}&type=${encodeURIComponent(item.hardwareType)}`);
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
                硬件库存数据汇总与计算规则说明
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
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">当前硬件库存数据的记录总量。</div>
              </div>

              <div className="p-3 bg-emerald-50/60 dark:bg-emerald-950/30 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
                <div className="font-bold text-emerald-800 dark:text-emerald-300">2. 已使用</div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  指已绑定商户并正式投入运营使用的硬件台数。
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-800/60 space-y-1">
                <div className="font-bold text-blue-800 dark:text-blue-300">3. 未使用</div>
                <div className="text-[11px] text-blue-700 dark:text-blue-400">
                  指处于闲置可配置状态的硬件库存台数。计算规则：<span className="font-mono font-bold">未使用 = 总库存 - 已使用</span>。
                </div>
              </div>

              <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200/60 dark:border-purple-800/60 space-y-1">
                <div className="font-bold text-purple-800 dark:text-purple-300">4. 可划拨数</div>
                <div className="text-[11px] text-purple-700 dark:text-purple-400">
                  指当前可分配下拨给团队或渠道流转的硬件配额台数。计算规则：<span className="font-mono font-bold">可划拨数 = 库存总数 - 已下拨数量</span>。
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

      {/* 硬件批量划拨 Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-5 text-xs max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-600 rounded-xl">
                  <ArrowRightLeft size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">硬件批量划拨配置</h3>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    支持通过表格模板批量导入或手动配置硬件【下拨 / 回拨】任务，添加至待划拨清单后统一确认生效
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center justify-between bg-slate-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setTransferTab('manual')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    transferTab === 'manual'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900'
                  }`}
                >
                  <Plus size={14} />
                  <span>方式一：手动表单配置划拨</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransferTab('import')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    transferTab === 'import'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900'
                  }`}
                >
                  <FileSpreadsheet size={14} />
                  <span>方式二：导入表格批量划拨</span>
                  <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-200 text-[10px] font-bold rounded-full">
                    推荐
                  </span>
                </button>
              </div>

              {transferTab === 'import' && (
                <button
                  type="button"
                  onClick={handleDownloadTransferTemplate}
                  className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-600 dark:text-blue-400 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileDown size={14} />
                  <span>下载标准导入模板 (.xlsx)</span>
                </button>
              )}
            </div>

            {/* Mode 1: Manual Form Configuration */}
            {transferTab === 'manual' && (
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>划拨类型
                    </label>
                    <M3Select
                      value={transferType}
                      onChange={(val) => setTransferType(val as any)}
                      options={[
                        { value: '下拨', label: '下拨 (下发给团队)' },
                        { value: '回拨', label: '回拨 (回收至总库存)' },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>硬件类型编号/名称
                    </label>
                    <M3Select
                      value={transferHardwareType}
                      onChange={setTransferHardwareType}
                      options={hardwareTypeOptions.map((h) => ({ value: h, label: h }))}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>接收团队账号/名称
                    </label>
                    <M3Select
                      value={transferReceiver}
                      onChange={setTransferReceiver}
                      options={TEAM_OPTIONS.map((t) => ({ value: t, label: t }))}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      划拨数量(台)
                      <span className="text-slate-400 font-normal text-[10px] ml-1">(由待划拨列表自动汇总)</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={pendingTransfers.reduce((sum, item) => sum + item.count, 0)}
                      placeholder="0"
                      className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/70 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none font-mono font-black text-sm cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>起始 SN 码
                    </label>
                    <input
                      type="text"
                      value={transferStartSn}
                      onChange={(e) => setTransferStartSn(e.target.value)}
                      placeholder="SN-HW-77001"
                      className="w-full px-3.5 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>结束 SN 码
                    </label>
                    <input
                      type="text"
                      value={transferEndSn}
                      onChange={(e) => setTransferEndSn(e.target.value)}
                      placeholder="SN-HW-77010"
                      className="w-full px-3.5 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      划拨人
                      <span className="text-slate-400 font-normal text-[10px] ml-1">(系统默认当前登录人)</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={transferOperator || localStorage.getItem('user_name') || '系统操作员'}
                      className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/70 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none cursor-not-allowed font-medium"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      划拨时间
                      <span className="text-slate-400 font-normal text-[10px] ml-1">(系统默认当前时间)</span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={transferCustomTime}
                      className="w-full px-3.5 py-2 bg-slate-100 dark:bg-zinc-800/70 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none font-mono text-[11px] cursor-not-allowed font-medium"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddPendingTransfer}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <Plus size={14} />
                    <span>添加到待划拨清单</span>
                  </button>
                </div>
              </div>
            )}

            {/* Mode 2: Excel / CSV Template Import */}
            {transferTab === 'import' && (
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-4">
                {/* Upload Dropzone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setImportDragActive(true);
                  }}
                  onDragLeave={() => setImportDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setImportDragActive(false);
                    if (e.dataTransfer.files?.[0]) {
                      handleImportTransferFile(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => transferFileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                    importDragActive
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 scale-[0.99]'
                      : 'border-slate-300 dark:border-zinc-700 hover:border-blue-400 bg-white dark:bg-zinc-900/60'
                  }`}
                >
                  <input
                    ref={transferFileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleImportTransferFile(e.target.files[0]);
                      }
                      e.target.value = '';
                    }}
                  />
                  <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs">
                    <UploadCloud size={24} />
                  </div>
                  <div className="font-bold text-slate-800 dark:text-zinc-200 text-sm">
                    点击选择表格文件，或将文件拖拽至此处
                  </div>
                  <div className="text-slate-400 dark:text-zinc-500 text-[11px] mt-1">
                    支持 <span className="font-semibold text-blue-600">.xlsx</span>、<span className="font-semibold text-blue-600">.xls</span>、<span className="font-semibold text-blue-600">.csv</span> 格式表格文件，导入后将自动提取划拨记录并追加到下方清单
                  </div>
                </div>
              </div>
            )}

            {/* Pending Transfers Area */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-2">
                  <Layers size={14} className="text-primary-500" />
                  <span>待提交划拨清单</span>
                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-full font-bold">
                    {pendingTransfers.length} 笔
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 rounded-full font-bold">
                    合计 {pendingTransfers.reduce((sum, item) => sum + item.count, 0)} 台
                  </span>
                </div>
                {pendingTransfers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPendingTransfers([])}
                    className="text-rose-600 hover:text-rose-700 text-xs font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    清空待划拨清单
                  </button>
                )}
              </div>

              <div className="border border-slate-200 dark:border-zinc-700 rounded-2xl overflow-hidden max-h-56 overflow-y-auto shadow-2xs">
                {pendingTransfers.length > 0 ? (
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700 sticky top-0 z-10">
                      <tr>
                        <th className="p-2.5">划拨类型</th>
                        <th className="p-2.5">硬件类型编号/名称</th>
                        <th className="p-2.5">接收团队账号/名称</th>
                        <th className="p-2.5 font-mono">SN范围</th>
                        <th className="p-2.5 font-mono text-center">数量</th>
                        <th className="p-2.5">划拨人</th>
                        <th className="p-2.5 font-mono">划拨时间</th>
                        <th className="p-2.5 text-center">来源</th>
                        <th className="p-2.5 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {pendingTransfers.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                          <td className="p-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                item.transferType === '下拨'
                                  ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                                  : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                              }`}
                            >
                              {item.transferType}
                            </span>
                          </td>
                          <td className="p-2.5 font-bold text-slate-800 dark:text-zinc-200">{item.hardwareType}</td>
                          <td className="p-2.5 font-medium text-slate-700 dark:text-zinc-300">{item.receiver}</td>
                          <td className="p-2.5 font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                            {item.startSn} ~ {item.endSn}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-center text-blue-600 dark:text-blue-400">
                            {item.count} 台
                          </td>
                          <td className="p-2.5 text-slate-600 dark:text-zinc-400">{item.operator}</td>
                          <td className="p-2.5 font-mono text-[10px] text-slate-400">{item.transferTime}</td>
                          <td className="p-2.5 text-center">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                                item.source === 'import'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                              }`}
                            >
                              {item.source === 'import' ? '表格导入' : '手动配置'}
                            </span>
                          </td>
                          <td className="p-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setPendingTransfers(pendingTransfers.filter((_, i) => i !== idx))}
                              className="text-rose-600 hover:text-rose-700 font-semibold hover:underline cursor-pointer"
                            >
                              移除
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-slate-400 italic space-y-1">
                    <FileSpreadsheet size={28} className="mx-auto text-slate-300 dark:text-zinc-600 mb-1" />
                    <div>暂无待划拨硬件数据</div>
                    <div className="text-[11px] text-slate-400 font-normal">
                      请通过上方【手动表单配置】或【导入表格批量划拨】添加数据至此区域
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-slate-500 text-[11px]">
                {pendingTransfers.length > 0 ? (
                  <span>
                    已就绪 <strong className="text-slate-800 dark:text-zinc-200">{pendingTransfers.length}</strong> 笔划拨明细，共计{' '}
                    <strong className="text-blue-600">
                      {pendingTransfers.reduce((sum, item) => sum + item.count, 0)}
                    </strong>{' '}
                    台设备
                  </span>
                ) : (
                  <span>请先添加待划拨明细</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={pendingTransfers.length === 0}
                  onClick={handleSubmitBatchTransfer}
                  className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 size={15} />
                  <span>
                    确认划拨 ({pendingTransfers.length} 笔 · 共 {pendingTransfers.reduce((sum, item) => sum + item.count, 0)} 台)
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3步导入硬件库存 Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <UploadCloud size={18} className="text-emerald-600" />
                批量导入硬件库存 (步骤 {importStep} / 3)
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
                    onClick={() => showToast('已成功开始下载硬件库存标准导入模板！', 'info')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer"
                  >
                    <FileDown size={15} /> 下载《硬件库存导入模板.xlsx》
                  </button>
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
                <div className="text-amber-600 font-semibold">校验发现 1 条异常错误记录，请修正：</div>
                <div className="border border-slate-200 dark:border-zinc-700 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500">
                      <tr>
                        <th className="p-2.5">硬件 SN</th>
                        <th className="p-2.5">硬件名称</th>
                        <th className="p-2.5 text-rose-600">错误原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importFailRecords.map((r, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          <td className="p-2.5 font-mono">{r.hardwareSn || '未填写'}</td>
                          <td className="p-2.5">{r.hardwareType || '未填写'}</td>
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
                <div className="text-base font-bold text-slate-900 dark:text-white">Excel 校验通过！共包含 100 台硬件库存数据</div>
                <div className="text-xs text-slate-500">提交后数据将自动生成单据同步至【库存管理 → 入库审核】。</div>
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
    </div>
  );
}
