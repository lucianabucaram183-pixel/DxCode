import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { useInventoryStore, HardwareListItem, HardwareUsageStatus } from '../../store/useInventoryStore';
import { useProductArchiveStore } from '../../store/useProductArchiveStore';
import { useOrgStore } from '../../store/useOrgStore';
import { HARDWARE_TYPE_CATALOG } from '../../constants/hardwareTypes';
import {
  DEVICE_CATEGORIES,
  DEVICE_CATEGORY_MISMATCH_TIP,
  DEVICE_CATEGORY_OPTIONS,
  getDeviceCategory,
  getDeviceTypesByCategory,
} from '../../constants/deviceCategories';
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
  Zap,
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
  /** 导入时填写的硬件类型编号（技术制定），导入来源展示用 */
  hardwareCode?: string;
  receiver: string;
  startSn: string;
  endSn: string;
  count: number;
  operator: string;
  transferTime: string;
  source: 'manual' | 'import';
}

/** 划拨类型编号映射（编号由技术部门制定，模板中只允许填写编号，不可写文字） */
const TRANSFER_TYPE_CODES: Record<string, '下拨' | '回拨'> = {
  '01': '下拨',
  '02': '回拨',
};

/** 各团队对应集团负责人的账号（接收团队账号 = 集团负责人的多鑫创联完整账号，演示数据） */
const TEAM_LEADER_ACCOUNTS: Record<string, string> = {
  华南先锋团队: 'A13800138001',
  华东雷霆团队: 'G13800138013',
  华中精英团队: 'J13800138019',
  北方战友团队: 'K13800138031',
  西南领航团队: 'K13800138032',
  西北开拓团队: 'K13800138033',
};

/** 给指定名称的 Sheet 注入 wrapText 自动换行样式（SheetJS 社区版自身不写样式，故生成后用 JSZip 后处理） */
const applyGuideWrap = async (uint8: Uint8Array | ArrayBuffer, guideSheetName: string): Promise<Blob> => {
  const zip = await JSZip.loadAsync(uint8);
  // 1) 在 styles.xml 的 cellXfs 中追加一个带 wrapText 的 xf
  const stylesFile = zip.file('xl/styles.xml');
  let wrapXfIndex = 1;
  if (stylesFile) {
    let styles = await stylesFile.async('string');
    const m = styles.match(/<cellXfs count="(\d+)">([\s\S]*?)<\/cellXfs>/);
    if (m) {
      wrapXfIndex = parseInt(m[1], 10);
      const newXf =
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>';
      styles = styles.replace(m[0], `<cellXfs count="${wrapXfIndex + 1}">${m[2]}${newXf}</cellXfs>`);
      zip.file('xl/styles.xml', styles);
    }
  }
  // 2) 找到「划拨说明」Sheet 对应 worksheet，给所有单元格加 s="wrapXfIndex"
  const wbXml = await zip.file('xl/workbook.xml')!.async('string');
  const nameMatch = new RegExp(`<sheet name="${guideSheetName}"[^>]*r:id="([^"]+)"`).exec(wbXml);
  if (nameMatch) {
    const rid = nameMatch[1];
    const relsXml = await zip.file('xl/_rels/workbook.xml.rels')!.async('string');
    const relMatch = new RegExp(`<Relationship[^>]*Id="${rid}"[^>]*Target="([^"]+)"`).exec(relsXml);
    if (relMatch) {
      let target = relMatch[1];
      target = target.startsWith('/') ? target.replace(/^\//, '') : `xl/${target}`;
      const sheetFile = zip.file(target);
      if (sheetFile) {
        let sheetXml = await sheetFile.async('string');
        sheetXml = sheetXml.replace(/<c r="([^"]+)"([^>]*)>/g, (_mm, ref, attrs) =>
          /s="/.test(attrs) ? `<c r="${ref}"${attrs}>` : `<c r="${ref}"${attrs} s="${wrapXfIndex}">`
        );
        zip.file(target, sheetXml);
      }
    }
  }
  return await zip.generateAsync({ type: 'blob' });
};

/** 各团队集团负责人姓名（待提交划拨清单「接收人」列展示） */
const TEAM_LEADER_NAMES: Record<string, string> = {
  华南先锋团队: '张伟',
  华东雷霆团队: '李国强',
  华中精英团队: '陈志远',
  北方战友团队: '王建国',
  西南领航团队: '刘晓峰',
  西北开拓团队: '马永康',
};

/** 估算字符串显示宽度（中文/全角字符按 2 计），用于说明文本按列宽手动换行 */
const calcGuideTextWidth = (s: string) =>
  Array.from(s).reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? 2 : 1), 0);

/** 按显示宽度在单元格内插入换行符（\n），配合 wrapText 样式在 Excel/WPS 中实现单格内换行 */
const wrapGuideText = (text: string, maxWidth = 60): string => {
  if (calcGuideTextWidth(text) <= maxWidth) return text;
  const lines: string[] = [];
  let cur = '';
  for (const ch of text) {
    const chW = ch.charCodeAt(0) > 255 ? 2 : 1;
    if (calcGuideTextWidth(cur) + chW > maxWidth) {
      lines.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  if (cur) lines.push(cur);
  return lines.join('\n');
};

/** 导入异常数据行（展示该行填写内容 + 异常原因） */
interface TransferImportErrorRow {
  id: string;
  rowNo: number;
  transferType: string;
  hardwareModel: string;
  receiver: string;
  startSn: string;
  endSn: string;
  reason: string;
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
  const { hardwareInventoryList, addBatchTransfer, applyHardwareTransfer, addInboundAudit, transferRecords } =
    useInventoryStore();
  const { products } = useProductArchiveStore();
  const { teamMembers: orgTeamMembers } = useOrgStore();

  /** 硬件名称 → 产品型号（待提交划拨清单按模板口径展示编号字段） */
  const hardwareNameToModel = useMemo(() => {
    const map = new Map(products.filter((p) => p.type === 'hardware').map((p) => [p.name, p.model]));
    // 产品目录中的「华智融云打印机NOP701」对应产品档案中的云打印机（型号口径）
    const cloudPrinter = products.find((p) => p.type === 'hardware' && p.name.includes('云打印机'));
    if (cloudPrinter) map.set('华智融云打印机NOP701', cloudPrinter.model);
    return map;
  }, [products]);

  /** 全量硬件类型目录：与硬件类型清单一致（编号由技术部门制定，演示以 01/02… 代替） */
  const hardwareCatalogNames = useMemo(() => [...HARDWARE_TYPE_CATALOG], []);

  /** 硬件类型编号 → 硬件名称（编号由技术部门制定，演示以 01/02… 代替，与导入模板口径一致） */
  const hardwareCodeToName = useMemo(
    () => new Map(hardwareCatalogNames.map((name, i) => [String(i + 1).padStart(2, '0'), name])),
    [hardwareCatalogNames]
  );

  const hardwareTypeOptions = hardwareCatalogNames;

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

  // 产品大类 (单选，先选分类再限选硬件名称)
  const [filterCategory, setFilterCategory] = useState<string>('全部');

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
  const TRANSFER_MODES = [
    { key: 'manual', label: '手动表单配置划拨' },
    { key: 'import', label: '导入表格批量划拨' },
  ] as const;
  const [transferTab, setTransferTab] = useState<'manual' | 'import'>('manual');
  const [transferRulesExpanded, setTransferRulesExpanded] = useState(false);
  const [transferType, setTransferType] = useState<'下拨' | '回拨'>('下拨');
  const [transferHardwareType, setTransferHardwareType] = useState(hardwareTypeOptions[0]);
  // 划拨：先选产品大类，设备类型仅可选择该分类下映射的类型
  const [transferHardwareCategory, setTransferHardwareCategory] = useState<string>(
    getDeviceCategory(hardwareTypeOptions[0]) || '云打印机'
  );
  const [transferStartSn, setTransferStartSn] = useState('SN-HW-77001');
  const [transferEndSn, setTransferEndSn] = useState('SN-HW-77010');
  const [transferCount, setTransferCount] = useState<number>(10);
  const [transferReceiver, setTransferReceiver] = useState(TEAM_OPTIONS[0]);
  const [transferOperator, setTransferOperator] = useState(localStorage.getItem('user_name') || '系统操作员');
  const [transferCustomTime, setTransferCustomTime] = useState(new Date().toISOString().slice(0, 19).replace('T', ' '));
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransferItem[]>([]);
  const [transferImportErrors, setTransferImportErrors] = useState<TransferImportErrorRow[]>([]);
  const [importDragActive, setImportDragActive] = useState(false);
  const transferFileInputRef = useRef<HTMLInputElement>(null);

  // ──── 划拨弹窗表格分页（每页 10 条） ────
  const TRANSFER_TABLE_PAGE_SIZE = 10;
  const [errorPage, setErrorPage] = useState(1);
  const [pendingPage, setPendingPage] = useState(1);
  const errorTotalPages = Math.max(1, Math.ceil(transferImportErrors.length / TRANSFER_TABLE_PAGE_SIZE));
  const safeErrorPage = Math.min(errorPage, errorTotalPages);
  const errorPageRows = transferImportErrors.slice(
    (safeErrorPage - 1) * TRANSFER_TABLE_PAGE_SIZE,
    safeErrorPage * TRANSFER_TABLE_PAGE_SIZE
  );
  const pendingTotalPages = Math.max(1, Math.ceil(pendingTransfers.length / TRANSFER_TABLE_PAGE_SIZE));
  const safePendingPage = Math.min(pendingPage, pendingTotalPages);
  const pendingPageRows = pendingTransfers.slice(
    (safePendingPage - 1) * TRANSFER_TABLE_PAGE_SIZE,
    safePendingPage * TRANSFER_TABLE_PAGE_SIZE
  );

  // ──── 3步导入硬件库存 Modal ────
  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [importFailRecords, setImportFailRecords] = useState<any[]>([]);

  const handleResetFilters = () => {
    setFilterSn('');
    setFilterCategory('全部');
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
      if (filterCategory !== '全部' && getDeviceCategory(item.hardwareType) !== filterCategory) return false;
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
    filterCategory,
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
      '产品大类',
      '设备类型',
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
      getDeviceCategory(item.hardwareType) || '—',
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
  const handleDownloadTransferTemplate = async () => {
    const headers = ['划拨类型', '产品大类', '设备类型', '接收团队账号', '起始SN', '结束SN'];
    // 硬件类型编号（技术制定，演示中以 01/02… 代替，括号注明由技术部门制定）
    const accA = TEAM_LEADER_ACCOUNTS['华南先锋团队'];
    const accB = TEAM_LEADER_ACCOUNTS['华东雷霆团队'];
    // 模拟数据：下拨号段、回拨号段、单台划拨（起始SN = 结束SN）
    const sampleRows = [
      ['01', '华智融云打印机NOP701', '01', accA, 'SN-HW-77001', 'SN-HW-77010'],
      ['02', 'D2单屏收银机SM-D2', '02', accB, 'SN-HW-99001', 'SN-HW-99005'],
      ['01', '华智融云打印机NOP701', '01', accA, 'SN-HW-77101', 'SN-HW-77101'],
    ];

    // ── Sheet1：划拨数据（仅表头 + 模拟数据，系统仅解析此 Sheet）──
    const wsData = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    wsData['!cols'] = [
      { wch: 12 }, // 划拨类型
      { wch: 14 }, // 产品大类
      { wch: 24 }, // 设备类型
      { wch: 22 }, // 接收团队账号
      { wch: 18 }, // 起始SN
      { wch: 18 }, // 结束SN
    ];

    // ── Sheet2：划拨说明（面向实际划拨操作人，系统解析时不处理该 Sheet）──
    const guideRowsRaw: (string | number)[][] = [
      ['硬件批量划拨导入模板填写说明'],
      [''],
      ['一、划拨类型填写格式'],
      ['下拨时填写：（编号由技术人员制定）'],
      ['回拨时填写：（编号由技术人员制定）'],
      [''],
      ['二、产品大类'],
      ['填写产品大类名称，需与所选设备类型匹配；不匹配时提示“设备类型”与“产品大类”不匹配，请确认后重新导入。'],
      ...Array.from(new Set(hardwareCatalogNames.map((n) => getDeviceCategory(n))))
        .filter(Boolean)
        .map((c) => [`${c}：${HARDWARE_TYPE_CATALOG.filter((n) => getDeviceCategory(n) === c).join('、') || '—'}`]),
      [''],
      ['三、设备类型'],
      ...hardwareCatalogNames.map((n) => [`${n}：（编号由技术人员制定）`]),
      [''],
      ['四、接收团队账号'],
      ['填写接收团队负责人的多鑫创联完整账号。'],
      ['注意：请检查不是填写手机号，复制粘贴时注意检查特殊符号和空格。'],
      [''],
      ['五、起始SN / 结束SN'],
      ['单台划拨：起始SN与结束SN填写相同值，即为单台划拨；起始SN未填写、结束SN未填写、二者均未填写的行均判定为异常数据。'],
      ['号段划拨：划拨数量 = 结束SN序号 - 起始SN序号 + 1；起始与结束SN前缀须一致。'],
      ['注意：复制粘贴时注意检查特殊符号和空格。'],
      [''],
      ['六、最多可划拨数量'],
      ['单行号段一次最多可划拨 5000 台，超出上限的行判定为异常数据，不进入待划拨清单。'],
      [''],
      ['其他注意事项'],
      ['无法识别的字段将作为异常数据列出，不进入待划拨清单；请勿修改「划拨数据」Sheet 的表头名称与位置。'],
      ['库存校验：划拨前请先在「库存管理 - 硬件列表」中核对设备归属与使用状态，仅「未使用」状态的设备可划拨；SN 须在当前归属团队名下（回拨时须在接收团队名下），且 SN 数量不得超过该团队对应硬件的可用库存数量，否则判定为异常数据。'],
    ];
    // 长说明在单个单元格内软换行（用 \n 断开），配合下方注入的 wrapText 样式在 Excel/WPS 中单格内换行显示
    const guideRows: (string | number)[][] = guideRowsRaw.map((r) => [
      r[0] ? wrapGuideText(String(r[0])) : '',
    ]);
    const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
    wsGuide['!cols'] = [{ wch: 92 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsData, '划拨数据');
    XLSX.utils.book_append_sheet(wb, wsGuide, '划拨说明');

    // SheetJS 社区版不写 wrapText 样式，生成后用 JSZip 给「划拨说明」Sheet 注入自动换行
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    const blob = await applyGuideWrap(out, '划拨说明');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `硬件批量划拨导入模板_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('已成功下载【硬件批量划拨标准模板.xlsx】（含「划拨数据」与「划拨说明」两个 Sheet）！', 'success');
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
        // 模板含「划拨数据」与「划拨说明」两个 Sheet，说明 Sheet 仅供阅读，解析时跳过
        const wsName = wb.SheetNames.find((n) => !n.includes('说明')) || wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json<any>(ws, { header: 1 });

        if (!data || data.length < 2) {
          showToast('导入的表格内容为空或缺少表头，请参考下载的模板格式！', 'error');
          return;
        }

        // 表头定位：在前 8 行内找到「划拨类型 + SN」表头行（兼容说明文字在前的情况）
        // 单元格清洗：去除全角/不间断空格与首尾空白（兼容 CSV 与全角字符）
        const cleanCell = (v: any) => (v ?? '').toString().replace(/[ ﻿　\s]/g, '').trim();

        let headerIdx = -1;
        for (let i = 0; i < Math.min(8, data.length); i++) {
          const cells = ((data[i] || []) as any[]).map((c) => cleanCell(c));
          if (cells.some((c) => c.includes('划拨类型')) && cells.some((c) => c.toUpperCase().includes('SN'))) {
            headerIdx = i;
            break;
          }
        }
        if (headerIdx < 0) {
          showToast('未在前 8 行内定位到「划拨类型 / 起始SN」表头，请参考下载的模板格式！', 'error');
          return;
        }

        const headers = (data[headerIdx] as any[]).map((h) => cleanCell(h));
        const headerMap: Record<string, number> = {};
        headers.forEach((h, idx) => {
          if (h.includes('划拨类型')) headerMap['transferType'] = idx;
          if (h.includes('产品大类')) headerMap['deviceCategory'] = idx;
          if (h.includes('产品型号') || h.includes('型号') || h.includes('硬件类型') || h.includes('编号') || h.includes('名称')) headerMap['hardwareType'] = idx;
          if (h.includes('接收团队') || h.includes('团队') || h.includes('账号')) headerMap['receiver'] = idx;
          if (h.includes('起始') || h.includes('开始')) headerMap['startSn'] = idx;
          if (h.includes('结束') || h.includes('终止')) headerMap['endSn'] = idx;
        });

        const rows = data.slice(headerIdx + 1);
        const importedItems: PendingTransferItem[] = [];
        const errorRows: TransferImportErrorRow[] = [];
        let skippedCount = 0;
        const currentLoginUser = localStorage.getItem('user_name') || '系统操作员';
        const currentSystemTime = new Date().toLocaleString();

        // 编号解析辅助：硬件类型编号 → 硬件名称（全量目录，与模板说明口径一致）；
        // 集团负责人多鑫创联账号 → 团队（合并组织成员真实账号）
        const modelCodeToName = hardwareCodeToName;
        const accountToTeam = new Map<string, string>();
        orgTeamMembers.forEach((m) => {
          if (m.account) accountToTeam.set(m.account.trim(), m.orgName);
        });
        Object.entries(TEAM_LEADER_ACCOUNTS).forEach(([team, acc]) => {
          accountToTeam.set(acc.trim(), team);
        });

        // 各团队「未使用」库存快照（SN 集合 + 按硬件名称可用数量），用于归属与数量校验
        const stockByTeam = new Map<string, { owned: Set<string>; available: Map<string, number> }>();
        hardwareInventoryList.forEach((h) => {
          if (h.usageStatus !== '未使用') return;
          let entry = stockByTeam.get(h.teamName);
          if (!entry) {
            entry = { owned: new Set<string>(), available: new Map<string, number>() };
            stockByTeam.set(h.teamName, entry);
          }
          entry.owned.add(h.deviceSn);
          entry.available.set(h.hardwareType, (entry.available.get(h.hardwareType) || 0) + 1);
        });

        // 号段展开：按前缀 + 末位序号补零
        const expandSnRange = (start: string, end: string): string[] => {
          const mS = start.match(/\d+$/);
          const mE = end.match(/\d+$/);
          if (!mS || !mE) return [start];
          const sNum = parseInt(mS[0], 10);
          const eNum = parseInt(mE[0], 10);
          const prefix = start.replace(/\d+$/, '');
          const pad = mS[0].length;
          const len = Math.max(1, eNum - sNum + 1);
          return Array.from({ length: len }, (_, k) =>
            pad ? `${prefix}${String(sNum + k).padStart(pad, '0')}` : `${prefix}${sNum + k}`
          );
        };

        // 已存在待划拨明细的 SN，避免重复划拨（跨导入查重）
        const seenSn = new Set<string>();
        pendingTransfers.forEach((it) => {
          expandSnRange(it.startSn, it.endSn || it.startSn).forEach((sn) => seenSn.add(sn));
        });

        const MAX_BATCH = 5000;
        const ownTeam = localStorage.getItem('user_team') || '华南先锋团队';

        rows.forEach((row: any, rIdx) => {
          if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === '')) {
            return;
          }

          const rawType = cleanCell(row[headerMap['transferType'] ?? 0]);
          // 划拨类型仅支持技术制定编号（01/02…），填写「下拨/回拨」等文字判为无法识别
          const tType = TRANSFER_TYPE_CODES[rawType.toUpperCase()];
          const rawCategory = cleanCell(row[headerMap['deviceCategory'] ?? 1]);
          const rawModel = cleanCell(row[headerMap['hardwareType'] ?? 2]);
          const rawReceiver = cleanCell(row[headerMap['receiver'] ?? 3]);
          const startSn = cleanCell(row[headerMap['startSn'] ?? 4]);
          const endSn = cleanCell(row[headerMap['endSn'] ?? 5]);

          const rowNo = headerIdx + rIdx + 2;
          const errBase = {
            rowNo,
            transferType: rawType,
            hardwareModel: rawModel,
            receiver: rawReceiver,
            startSn,
            endSn,
          };

          // 校验 0：起始SN / 结束SN 缺失（分三种情况提示：起始未填、结束未填、均未填）
          if (!startSn && !endSn) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '起始SN与结束SN均未填写，判定为异常数据，未加入清单',
            });
            return;
          }
          if (!startSn) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '起始SN未填写，判定为异常数据，未加入清单',
            });
            return;
          }
          if (!endSn) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '结束SN未填写，判定为异常数据，未加入清单',
            });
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

          // 校验 0.5：填写内容无法识别（编号 / 账号无法识别）
          const invalidFields: string[] = [];
          if (!TRANSFER_TYPE_CODES[rawType.toUpperCase()]) {
            invalidFields.push('划拨类型');
          }
          if (rawModel && !modelCodeToName.has(rawModel)) {
            invalidFields.push('设备类型');
          }
          if (rawReceiver && !accountToTeam.has(rawReceiver)) {
            invalidFields.push('接收团队账号');
          }
          if (!/^[A-Za-z0-9\-_]+\d$/.test(startSn)) {
            invalidFields.push('起始SN');
          }
          if (endSn !== startSn && !/^[A-Za-z0-9\-_]+\d$/.test(endSn)) {
            invalidFields.push('结束SN');
          }
          if (invalidFields.length > 0) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: `${invalidFields.join('、')}填写不符合规范，识别失败`,
            });
            return;
          }

          // 校验 0.6：设备类型（硬件类型）与产品大类映射关系
          const hwName = modelCodeToName.get(rawModel) || rawModel;
          if (rawCategory && getDeviceCategory(hwName) !== rawCategory) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: DEVICE_CATEGORY_MISMATCH_TIP,
            });
            return;
          }

          // 号段前缀一致性 + 单次数量上限
          const prefix = startSn.replace(/\d+$/, '');
          if (endSn !== startSn && endSn.replace(/\d+$/, '') !== prefix) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '起始SN与结束SN前缀不一致，无法识别号段',
            });
            return;
          }
          if (count > MAX_BATCH) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: `单次划拨数量超出上限（${MAX_BATCH} 台），无法划拨`,
            });
            return;
          }

          const snList = expandSnRange(startSn, endSn);

          // 校验 1：SN 不在归属团队名下（下拨查登录团队，回拨查接收团队）
          const receiverTeam = accountToTeam.get(rawReceiver) || rawReceiver;
          const sourceTeam = tType === '回拨' ? receiverTeam : ownTeam;
          const stock = stockByTeam.get(sourceTeam);
          if (!stock || snList.some((sn) => !stock.owned.has(sn))) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason:
                tType === '回拨'
                  ? 'SN对应的硬件不在该接收团队名下，不可回拨'
                  : 'SN对应的硬件不在该账号名下，不可划拨',
            });
            return;
          }

          // 校验 2：重复 SN（本次文件内 + 已存在待划拨明细）
          if (snList.some((sn) => seenSn.has(sn))) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '出现重复的SN（含与已添加明细重复），请检查后重新导入',
            });
            return;
          }
          snList.forEach((sn) => seenSn.add(sn));

          // 校验 3：数量大于归属团队可用库存
          const available = stock.available.get(hwName) || 0;
          if (count > available) {
            errorRows.push({
              id: `HW-ERR-${Date.now()}-${rIdx}`,
              ...errBase,
              reason: '表中的SN数量大于库存数量，无法划拨',
            });
            return;
          }

          importedItems.push({
            id: `HW-IMP-${Date.now()}-${rIdx}`,
            transferType: tType,
            hardwareType: hwName,
            hardwareCode: rawModel,
            receiver: receiverTeam,
            startSn,
            endSn,
            count: Math.max(1, count),
            operator: currentLoginUser,
            transferTime: currentSystemTime,
            source: 'import',
          });
        });

        setTransferImportErrors(errorRows);
        setErrorPage(1);
        if (importedItems.length > 0) {
          setPendingPage(Math.max(1, Math.ceil((pendingTransfers.length + importedItems.length) / TRANSFER_TABLE_PAGE_SIZE)));
        }

        if (importedItems.length === 0 && errorRows.length === 0) {
          showToast('未能从表格中识别有效划拨数据，请检查起始SN等字段！', 'error');
          return;
        }

        showToast(
          `成功解析 ${importedItems.length} 笔划拨记录至待划拨清单${
            errorRows.length > 0 ? `；${errorRows.length} 笔异常数据请在下方查看原因` : ''
          }${skippedCount > 0 ? ` (跳过 ${skippedCount} 条无效行)` : ''}`,
          importedItems.length > 0 ? 'success' : 'error'
        );
      } catch (err) {
        console.error(err);
        showToast('解析表格文件失败，请确保上传了标准的 .xlsx 或 .csv 文件！', 'error');
      }
    };
    reader.readAsBinaryString(file);
  };

  /** 导出导入异常数据（含该行填写内容与异常原因），便于修正后重新导入 */
  const handleExportTransferErrors = () => {
    if (transferImportErrors.length === 0) return;
    const headers = ['行号', '划拨类型', '设备类型', '接收团队账号', '起始SN', '结束SN', '异常原因'];
    const rows = transferImportErrors.map((e) => [
      e.rowNo,
      e.transferType,
      e.hardwareModel,
      e.receiver,
      e.startSn,
      e.endSn,
      e.reason,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = [{ wch: 6 }, { wch: 10 }, { wch: 18 }, { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 42 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '划拨导入异常数据');
    XLSX.writeFile(wb, `硬件划拨导入异常数据_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('已导出异常数据，修正后可重新导入！', 'success');
  };

  /** 一键载入演示数据：覆盖「正确 / 字段缺失 / 不在名下 / 重复SN / 数量超限」五类情况，便于直接预览导入结果 */
  const handleLoadDemoTransferData = () => {
    const now = new Date();
    const operator = localStorage.getItem('user_name') || '系统操作员';
    const time = now.toLocaleString();

    const importedItems: PendingTransferItem[] = [
      {
        id: `HW-IMP-DEMO-1`,
        transferType: '下拨',
        hardwareType: '华智融云打印机NOP701',
        hardwareCode: '01',
        receiver: '华南先锋团队',
        startSn: 'SN-HW-77001',
        endSn: 'SN-HW-77003',
        count: 3,
        operator,
        transferTime: time,
        source: 'import',
      },
      {
        id: `HW-IMP-DEMO-2`,
        transferType: '回拨',
        hardwareType: 'D2单屏收银机SM-D2',
        hardwareCode: '02',
        receiver: '华东雷霆团队',
        startSn: 'SN-HW-88001',
        endSn: 'SN-HW-88002',
        count: 2,
        operator,
        transferTime: time,
        source: 'import',
      },
    ];

    const baseErr = (rowNo: number, transferType: string, hardwareModel: string, receiver: string, startSn: string, endSn: string, reason: string): TransferImportErrorRow => ({
      id: `HW-ERR-DEMO-${rowNo}`,
      rowNo,
      transferType,
      hardwareModel,
      receiver,
      startSn,
      endSn,
      reason,
    });

    const errorRows: TransferImportErrorRow[] = [
      // 异常0-1：起始SN未填写
      baseErr(4, '01', '01', 'A13800138001', '', 'SN-HW-77105', '起始SN未填写，判定为异常数据，未加入清单'),
      // 异常0-2：结束SN未填写
      baseErr(5, '01', '01', 'A13800138001', 'SN-HW-77106', '', '结束SN未填写，判定为异常数据，未加入清单'),
      // 异常0-3：起始SN与结束SN均未填写
      baseErr(6, '01', '01', 'A13800138001', '', '', '起始SN与结束SN均未填写，判定为异常数据，未加入清单'),
      // 异常1：SN 不在自己名下
      baseErr(7, '01', '01', 'A13800138001', 'SN-HW-99999', 'SN-HW-99999', 'SN对应的硬件不在该账号下，不可划拨'),
      // 异常2：表中出现重复 SN（与第 1 条有效数据的 SN-HW-77001 重复）
      baseErr(8, '01', '01', 'A13800138001', 'SN-HW-77001', 'SN-HW-77001', '表中出现重复的SN，请检查后重新导入'),
      // 异常3：SN 数量大于库存数量（号段 77010~77020 共 11 台）
      baseErr(9, '01', '01', 'A13800138001', 'SN-HW-77010', 'SN-HW-77020', '表中的SN数量大于库存数量，无法划拨'),
      // 异常4：填写错误无法识别（划拨类型编号不存在、型号编号/账号均填了无法识别的值，保持与其他行一致的编码样式）
      baseErr(10, '09', '99', 'X13800000099', 'SN-HW-77101', 'SN-HW-77102', '划拨类型、设备类型、接收团队账号填写不符合规范，识别失败'),
    ];

    setPendingTransfers((prev) => [...prev, ...importedItems]);
    setTransferImportErrors(errorRows);
    setErrorPage(1);
    setPendingPage(1);
    setTransferTab('import');
    showToast(
      `演示数据已载入：2 笔有效划拨记录 + 7 笔异常（起始SN未填/结束SN未填/SN均未填/不在名下/重复SN/数量超限/填写不规范），可直接预览导入结果`,
      'success'
    );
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
    setTransferImportErrors([]);
    setErrorPage(1);
    setPendingPage(1);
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
    setPendingPage(Math.max(1, Math.ceil((pendingTransfers.length + 1) / TRANSFER_TABLE_PAGE_SIZE)));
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

    // 同步更新硬件库存：下拨将设备归属改为接收团队，回拨回收至总库存
    const inventoryUpdates: { deviceSn: string; teamName: string; usageStatus: HardwareUsageStatus }[] = [];
    pendingTransfers.forEach((it) => {
      const targetTeam = it.transferType === '回拨' ? '总库存' : it.receiver;
      const mS = it.startSn.match(/\d+$/);
      const mE = (it.endSn || it.startSn).match(/\d+$/);
      if (mS && mE) {
        const sNum = parseInt(mS[0], 10);
        const eNum = parseInt(mE[0], 10);
        const prefix = it.startSn.replace(/\d+$/, '');
        const pad = mS[0].length;
        const len = Math.max(1, eNum - sNum + 1);
        for (let k = 0; k < len; k++) {
          const sn = pad ? `${prefix}${String(sNum + k).padStart(pad, '0')}` : `${prefix}${sNum + k}`;
          inventoryUpdates.push({ deviceSn: sn, teamName: targetTeam, usageStatus: '未使用' });
        }
      } else {
        inventoryUpdates.push({ deviceSn: it.startSn, teamName: targetTeam, usageStatus: '未使用' });
      }
    });
    applyHardwareTransfer(inventoryUpdates);

    const totalDevices = pendingTransfers.reduce((sum, item) => sum + item.count, 0);
    showToast(
      `成功提交划拨单【${batchTransferId}】！生成 ${recordsToSubmit.length} 条类型归并记录（合计划拨 ${totalDevices} 台设备），划拨记录与硬件库存已同步更新。`,
      'success'
    );
    setPendingTransfers([]);
    setTransferImportErrors([]);
    setErrorPage(1);
    setPendingPage(1);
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
        hardwareType: '华智融云打印机NOP701',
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

          {/* 产品大类 (单选，决定硬件名称可选范围) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品大类</label>
            <M3Select
              value={filterCategory}
              onChange={(val) => {
                const next = String(val);
                setFilterCategory(next);
                if (next !== '全部' && selectedHardwareNames.length > 0) {
                  const allowed = getDeviceTypesByCategory(hardwareTypeOptions, next);
                  setSelectedHardwareNames((prev) => prev.filter((name) => allowed.includes(name)));
                }
                setCurrentPage(1);
              }}
              options={DEVICE_CATEGORY_OPTIONS}
            />
          </div>

          {/* 硬件名称 (多选) */}
          <div className="relative">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              设备类型 <span className="text-[10px] text-primary-500 font-normal">(支持多选)</span>
            </label>
            <button
              type="button"
              onClick={() => setIsNameDropdownOpen(!isNameDropdownOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-left font-semibold cursor-pointer"
            >
              <span className="truncate text-slate-800 dark:text-zinc-200">
                {selectedHardwareNames.length === 0
                  ? '全部设备类型'
                  : `已选 ${selectedHardwareNames.length} 项: ${selectedHardwareNames.join(', ')}`}
              </span>
              <ChevronDown size={14} className="text-slate-400 shrink-0 ml-1" />
            </button>

            {isNameDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl p-3 space-y-2 max-h-56 overflow-y-auto animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b pb-1.5 border-slate-100 dark:border-zinc-800">
                  <span className="text-[11px] font-bold text-slate-500">选择设备类型 (多选)</span>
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
                {getDeviceTypesByCategory(hardwareTypeOptions, filterCategory).map((name) => {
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
                <th className="px-4 py-3.5 whitespace-nowrap">产品大类</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备类型</th>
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
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border bg-primary-500/10 text-primary-600 border-primary-500/20">
                        {getDeviceCategory(item.hardwareType) || '—'}
                      </span>
                    </td>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
            {/* 头部：标题 + 规则说明 + 模式步骤条 */}
            <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">硬件批量划拨配置</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                    下拨 / 回拨
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* 方式切换（两种并列方式，非步骤） */}
              <div className="flex gap-1 rounded-full bg-slate-100 p-1 dark:bg-zinc-800/80">
                {TRANSFER_MODES.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setTransferTab(m.key);
                      if (m.key !== 'import') setTransferImportErrors([]);
                    }}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                      transferTab === m.key
                        ? 'bg-white text-emerald-700 shadow-xs dark:bg-zinc-700 dark:text-emerald-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>{m.label}</span>
                    {m.key === 'import' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60">
                        推荐
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* 使用范围 + 模板下载（合并说明，仅「导入表格批量划拨」方式下显示，可展开） */}
              {transferTab === 'import' && (
              <div className="mt-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100/80 dark:border-emerald-900/30">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => setTransferRulesExpanded((v) => !v)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer group"
                  >
                    <span className="shrink-0 text-xs font-bold text-emerald-800 dark:text-emerald-300">使用范围</span>
                    <span className="truncate text-xs font-semibold text-emerald-800/90 dark:text-emerald-300/90">
                      通过表格模板批量导入硬件「下拨 / 回拨」划拨任务，统一确认生效
                    </span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-emerald-700 transition-transform dark:text-emerald-400 ${
                        transferRulesExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTransferTemplate}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] cursor-pointer"
                  >
                    <FileDown size={15} />
                    <span>下载模板</span>
                  </button>
                </div>
                {transferRulesExpanded && (
                  <div className="space-y-1 px-4 pb-3 pt-1.5 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 border-t border-emerald-100/60 dark:border-emerald-900/20">
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">填写：</span>
                      导入表格需要按照要求填写划拨类型、产品大类、设备类型、接收团队账号、起始SN和结束SN，具体填写规则见下载模版中第二个sheet「划拨说明」。
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">模板结构：</span>
                      下载模板含 2 个 Sheet——第一个sheet为「划拨数据」，为示例数据；第二个sheet为「划拨说明」，为填写说明，请务必阅读并按照规则填写。
                    </p>
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200">异常数据：</span>
                      缺必填、填写不符合规范无法识别、SN 不在自己名下、表中 SN 重复、数量超库存等。
                    </p>
                  </div>
                )}
              </div>
              )}
            </div>

            {/* 内容区 */}
            <div className="flex-1 space-y-5 overflow-auto px-8 py-6 text-xs">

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
                      <span className="text-rose-500 mr-0.5">*</span>产品大类
                    </label>
                    <M3Select
                      value={transferHardwareCategory}
                      onChange={(val) => {
                        const nextCategory = val as string;
                        setTransferHardwareCategory(nextCategory);
                        const options = getDeviceTypesByCategory(hardwareTypeOptions, nextCategory);
                        if (!options.includes(transferHardwareType)) {
                          setTransferHardwareType(options[0] || hardwareTypeOptions[0]);
                        }
                      }}
                      options={(Array.from(new Set(hardwareTypeOptions.map((n) => getDeviceCategory(n)))) as string[])
                        .filter(Boolean)
                        .map((c) => ({ value: c, label: c }))}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>设备类型
                    </label>
                    <M3Select
                      value={transferHardwareType}
                      onChange={setTransferHardwareType}
                      options={getDeviceTypesByCategory(hardwareTypeOptions, transferHardwareCategory).map((h) => ({ value: h, label: h }))}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>接收团队账号（集团负责人）
                    </label>
                    <M3Select
                      value={transferReceiver}
                      onChange={setTransferReceiver}
                      options={TEAM_OPTIONS.map((t) => ({ value: t, label: `${t}（${TEAM_LEADER_ACCOUNTS[t] || '—'}）` }))}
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
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 active:scale-[0.97] cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>添加到待划拨清单</span>
                  </button>
                </div>
              </div>
            )}

            {/* Mode 2: Excel / CSV Template Import */}
            {transferTab === 'import' && (
              <div className="space-y-4">
                {/* 上传区域（虚线拖拽框） */}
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
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-4 transition-all ${
                    importDragActive
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-900/20 scale-[0.99]'
                      : 'border-slate-300 bg-white hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-900/60'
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
                  <UploadCloud size={26} className="mb-1.5 text-slate-400 dark:text-zinc-500" />
                  <div className="text-sm font-semibold text-slate-700 dark:text-zinc-300">
                    点击选择或直接拖拽表格文件到此处
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => transferFileInputRef.current?.click()}
                      className="inline-flex items-center rounded-full bg-emerald-600 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] cursor-pointer"
                    >
                      选择文件
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadDemoTransferData}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                    >
                      <Zap size={13} />
                      <span>使用演示数据</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 dark:text-zinc-500 font-normal">
                    支持上传 .xlsx、.xls、.csv 格式表格文件，导入后自动提取划拨记录并追加到下方清单
                  </p>
                </div>

                {/* 导入异常数据 */}
                {transferImportErrors.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-amber-600">
                        异常数据（{transferImportErrors.length}）· 不可提交
                        <span className="ml-2 text-[10px] font-normal text-slate-400">异常行不会加入待划拨清单，请修正后重新导入</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleExportTransferErrors}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:border-amber-400 hover:text-amber-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                      >
                        <FileDown size={13} />
                        <span>导出异常数据</span>
                      </button>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-amber-50 dark:bg-amber-950/40 text-slate-800 dark:text-zinc-200 font-semibold sticky top-0 z-10">
                          <tr>
                            <th className="px-3 py-2.5">划拨类型</th>
                            <th className="px-3 py-2.5">产品编码</th>
                            <th className="px-3 py-2.5">接收团队账号</th>
                            <th className="px-3 py-2.5 font-mono">起始SN</th>
                            <th className="px-3 py-2.5 font-mono">结束SN</th>
                            <th className="px-3 py-2.5">异常原因</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-amber-100 dark:divide-amber-900/40">
                          {errorPageRows.map((err) => (
                            <tr key={err.id} className="hover:bg-amber-100/50 dark:hover:bg-amber-950/30">
                              <td className="px-3 py-2.5 text-slate-700 dark:text-zinc-300">
                                {(() => {
                                  const recognizedType = TRANSFER_TYPE_CODES[(err.transferType || '').toUpperCase()];
                                  if (!recognizedType) return err.transferType || '—';
                                  return (
                                    <span
                                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                        recognizedType === '下拨'
                                          ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                                          : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                                      }`}
                                    >
                                      {recognizedType}
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-zinc-300">
                                {err.hardwareModel
                                  ? hardwareCodeToName.has(err.hardwareModel)
                                    ? `${err.hardwareModel}（具体编号由技术制定）`
                                    : err.hardwareModel
                                  : '—'}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-slate-700 dark:text-zinc-300">{err.receiver || '—'}</td>
                              <td className="px-3 py-2.5 font-mono text-slate-500 dark:text-zinc-400">{err.startSn || '—'}</td>
                              <td className="px-3 py-2.5 font-mono text-slate-500 dark:text-zinc-400">{err.endSn || '—'}</td>
                              <td className="px-3 py-2.5 font-semibold text-amber-600">{err.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-500 dark:text-zinc-400">
                      <span>
                        共 {transferImportErrors.length} 条 · 第 {safeErrorPage}/{errorTotalPages} 页
                      </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={safeErrorPage <= 1}
                            onClick={() => setErrorPage(safeErrorPage - 1)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:border-amber-400 hover:text-amber-600 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                          >
                            上一页
                          </button>
                          <button
                            type="button"
                            disabled={safeErrorPage >= errorTotalPages}
                            onClick={() => setErrorPage(safeErrorPage + 1)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:border-amber-400 hover:text-amber-600 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                          >
                            下一页
                          </button>
                        </div>
                      </div>
                  </div>
                )}
              </div>
            )}

            {/* Pending Transfers Area */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  待提交划拨清单（{pendingTransfers.length}）· 合计 {pendingTransfers.reduce((sum, item) => sum + item.count, 0)} 台
                </div>
                {pendingTransfers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPendingTransfers([])}
                    className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-600 text-xs font-semibold hover:underline cursor-pointer"
                  >
                    <Trash2 size={12} />
                    清空待划拨清单
                  </button>
                )}
              </div>

              <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 overflow-hidden">
                {pendingTransfers.length > 0 ? (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2.5">划拨类型</th>
                        <th className="px-3 py-2.5">产品大类</th>
                        <th className="px-3 py-2.5">产品编码</th>
                        <th className="px-3 py-2.5">设备类型</th>
                        <th className="px-3 py-2.5">接收团队账号</th>
                        <th className="px-3 py-2.5">团队名称</th>
                        <th className="px-3 py-2.5">接收人</th>
                        <th className="px-3 py-2.5 font-mono">SN范围</th>
                        <th className="px-3 py-2.5 font-mono text-center">数量</th>
                        <th className="px-3 py-2.5">划拨人</th>
                        <th className="px-3 py-2.5 font-mono">划拨时间</th>
                        <th className="px-3 py-2.5 text-center">来源</th>
                        <th className="px-3 py-2.5 text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/40">
                      {pendingPageRows.map((item) => (
                        <tr key={item.id} className="hover:bg-emerald-100/40 dark:hover:bg-emerald-950/30">
                          <td className="p-2.5">
                            <span
                              title={item.transferType === '下拨' ? '01' : '02'}
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                item.transferType === '下拨'
                                  ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                                  : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                              }`}
                            >
                              {item.transferType}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-600 dark:text-zinc-400">
                            {getDeviceCategory(item.hardwareType) || '—'}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-slate-800 dark:text-zinc-200">
                            {item.hardwareCode
                              ? `${item.hardwareCode}（具体编号由技术制定）`
                              : hardwareNameToModel.get(item.hardwareType) || item.hardwareType}
                          </td>
                          <td className="p-2.5 font-medium text-slate-700 dark:text-zinc-300">{item.hardwareType}</td>
                          <td className="p-2.5 font-mono font-medium text-slate-700 dark:text-zinc-300">
                            {TEAM_LEADER_ACCOUNTS[item.receiver] || item.receiver}
                          </td>
                          <td className="p-2.5 font-medium text-slate-700 dark:text-zinc-300">
                            {/* 回拨为回收至总库存，无接收团队，以「—」展示 */}
                            {item.transferType === '回拨' ? '—' : item.receiver}
                          </td>
                          <td className="p-2.5 font-medium text-slate-700 dark:text-zinc-300">
                            {/* 回拨由操作人收回，接收人显示为划拨人 */}
                            {item.transferType === '回拨' ? item.operator : TEAM_LEADER_NAMES[item.receiver] || '—'}
                          </td>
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
                              onClick={() => setPendingTransfers(pendingTransfers.filter((p) => p.id !== item.id))}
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
              <div className="flex items-center justify-between px-3 py-2 text-xs text-slate-500 dark:text-zinc-400">
                <span>
                  共 {pendingTransfers.length} 笔 · 第 {safePendingPage}/{pendingTotalPages} 页
                </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePendingPage <= 1}
                      onClick={() => setPendingPage(safePendingPage - 1)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:border-emerald-400 hover:text-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                    >
                      上一页
                    </button>
                    <button
                      type="button"
                      disabled={safePendingPage >= pendingTotalPages}
                      onClick={() => setPendingPage(safePendingPage + 1)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-600 shadow-sm transition-all hover:bg-slate-50 hover:border-emerald-400 hover:text-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                    >
                      下一页
                    </button>
                  </div>
                </div>
            </div>

            </div>

            {/* 底部操作 */}
            <div className="flex items-center justify-between border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
              <div className="text-xs text-slate-500 dark:text-zinc-400">
                {pendingTransfers.length > 0 ? (
                  <span>
                    已就绪 <strong className="text-slate-800 dark:text-zinc-200">{pendingTransfers.length}</strong> 笔划拨明细，共计{' '}
                    <strong className="text-emerald-600">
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
                  className="inline-flex items-center rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={pendingTransfers.length === 0}
                  onClick={handleSubmitBatchTransfer}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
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
                        <th className="p-2.5">设备类型</th>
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
