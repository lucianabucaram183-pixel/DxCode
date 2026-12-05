import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  useInventoryStore,
  DeviceItem,
  DeviceType,
  DeviceStatus,
  ActivationStatus,
  DeviceTag
} from '../../store/useInventoryStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import {
  DEVICE_CATEGORIES,
  DEVICE_CATEGORY_MULTI_OPTIONS,
  DEVICE_IMPORT_HEADERS,
  DEVICE_CATEGORY_MISMATCH_TIP,
  getDeviceCategory,
  getDeviceTypesByCategory,
} from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_CATALOG, getCatalogByCode } from '../../constants/deviceCatalog';
import {
  Search,
  RotateCcw,
  Download,
  Plus,
  ArrowRightLeft,
  UploadCloud,
  FileCheck,
  HelpCircle,
  X,
  CheckCircle,
  XCircle,
  AlertCircle,
  Edit,
  Tag as TagIcon,
  History,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Trash2,
  FileText,
  Boxes
} from 'lucide-react';

/** 设备类型：取商户表设备产品目录中「支付设备」的产品名称 */
const DEVICE_TYPES: DeviceType[] = DEVICE_PRODUCT_CATALOG
  .filter((item) => item.productType === '支付设备')
  .map((item) => item.productName);

const DEVICE_STATUSES: DeviceStatus[] = ['未使用', '绑定未缴纳服务费', '绑定已缴纳服务费'];
const DEVICE_TAGS: DeviceTag[] = ['正常', '损坏', '丢失'];

export default function DeviceList() {
  const { devices, updateDeviceTag, updateDevice, addInboundAudit, addBatchTransfer } = useInventoryStore();

  // Toast
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 14 Filters State
  const [filterSn, setFilterSn] = useState('');
  const [filterQrId, setFilterQrId] = useState('');
  const [filterDeviceStatus, setFilterDeviceStatus] = useState<string>('all');
  const [filterDeviceCategories, setFilterDeviceCategories] = useState<string[]>([]);
  const [filterDeviceTypes, setFilterDeviceTypes] = useState<DeviceType[]>([]);
  const [filterActivationStatus, setFilterActivationStatus] = useState<string>('all');
  const [filterTeams, setFilterTeams] = useState<string[]>([]);
  const [filterOpsCenter, setFilterOpsCenter] = useState('');
  const [filterBranch, setFilterBranch] = useState('');
  const [filterDeviceTags, setFilterDeviceTags] = useState<DeviceTag[]>([]);
  const [filterSalesmanPhone, setFilterSalesmanPhone] = useState('');
  const [filterMerchantNo, setFilterMerchantNo] = useState('');
  const [filterMerchantName, setFilterMerchantName] = useState('');
  const [inboundDateRange, setInboundDateRange] = useState({ startDate: '', endDate: '' });
  const [outboundDateRange, setOutboundDateRange] = useState({ startDate: '', endDate: '' });
  const [activationDateRange, setActivationDateRange] = useState({ startDate: '', endDate: '' });

  // Dropdown & Expand Open States
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);
  const [teamDropdownOpen, setTeamDropdownOpen] = useState(false);
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [teamSearchQuery, setTeamSearchQuery] = useState('');

  // Extract All Teams for Multi-select Search
  const availableTeams = useMemo(() => {
    const setOfTeams = new Set(devices.map((d) => d.teamName).filter(Boolean));
    return Array.from(setOfTeams).filter((t) => t.toLowerCase().includes(teamSearchQuery.toLowerCase()));
  }, [devices, teamSearchQuery]);

  // Modals
  const [statsRuleModalVisible, setStatsRuleModalVisible] = useState(false);
  const [operationLogModalItem, setOperationLogModalItem] = useState<DeviceItem | null>(null);
  const [editDeviceModalItem, setEditDeviceModalItem] = useState<DeviceItem | null>(null);
  const [editForm, setEditForm] = useState<Partial<DeviceItem>>({});
  const [tagModalItem, setTagModalItem] = useState<DeviceItem | null>(null);
  const [selectedTagOption, setSelectedTagOption] = useState<DeviceTag>('正常');

  // 3-Step Import Modal State
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [importFailRecords, setImportFailRecords] = useState<any[]>([]);
  const [editingFailIndex, setEditingFailIndex] = useState<number | null>(null);
  const [editFailRowData, setEditFailRowData] = useState<any>({});

  // Batch Transfer Drawer State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferType, setTransferType] = useState<'下拨' | '回拨'>('下拨');
  const [receiverInput, setReceiverInput] = useState('华南先锋团队');
  const [transferDeviceType, setTransferDeviceType] = useState<DeviceType>(DEVICE_TYPES[0]);
  // 划拨：先选设备分类，设备类型仅可选择该分类下映射的类型
  const [transferDeviceCategory, setTransferDeviceCategory] = useState<string>(
    getDeviceCategory(DEVICE_TYPES[0]) || '碰一下云音箱'
  );
  const [startSnInput, setStartSnInput] = useState('');
  const [endSnInput, setEndSnInput] = useState('');
  const [pendingTransfers, setPendingTransfers] = useState<{
    id: string;
    deviceType: DeviceType;
    startSn: string;
    endSn: string;
    count: number;
    receiver: string;
    transferType: '下拨' | '回拨';
  }[]>([]);

  // Reset Filters
  const handleResetFilters = () => {
    setFilterSn('');
    setFilterQrId('');
    setFilterDeviceStatus('all');
    setFilterDeviceCategories([]);
    setFilterDeviceTypes([]);
    setFilterActivationStatus('all');
    setFilterTeams([]);
    setFilterOpsCenter('');
    setFilterBranch('');
    setFilterDeviceTags([]);
    setFilterSalesmanPhone('');
    setFilterMerchantNo('');
    setFilterMerchantName('');
    setInboundDateRange({ startDate: '', endDate: '' });
    setOutboundDateRange({ startDate: '', endDate: '' });
    setActivationDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  // Filtered List
  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      if (filterSn && !d.deviceSn.toLowerCase().includes(filterSn.toLowerCase())) return false;
      if (filterQrId && !d.qrCardId.toLowerCase().includes(filterQrId.toLowerCase())) return false;
      if (filterDeviceStatus !== 'all' && d.deviceStatus !== filterDeviceStatus) return false;
      if (filterDeviceCategories.length > 0 && !filterDeviceCategories.includes(getDeviceCategory(d.deviceType))) return false;
      if (filterDeviceTypes.length > 0 && !filterDeviceTypes.includes(d.deviceType)) return false;
      if (filterActivationStatus !== 'all' && d.activationStatus !== filterActivationStatus) return false;
      if (filterTeams.length > 0 && !filterTeams.includes(d.teamName)) return false;
      if (filterOpsCenter && !d.opsCenterName.toLowerCase().includes(filterOpsCenter.toLowerCase())) return false;
      if (filterBranch && !d.branchName.toLowerCase().includes(filterBranch.toLowerCase())) return false;
      if (filterDeviceTags.length > 0 && !filterDeviceTags.includes(d.deviceTag)) return false;
      if (filterSalesmanPhone && !d.salesmanPhone.includes(filterSalesmanPhone)) return false;
      if (filterMerchantNo && !d.merchantNo.toLowerCase().includes(filterMerchantNo.toLowerCase())) return false;
      if (filterMerchantName && !d.merchantName.toLowerCase().includes(filterMerchantName.toLowerCase())) return false;

      if (inboundDateRange.startDate && d.inboundDate < inboundDateRange.startDate) return false;
      if (inboundDateRange.endDate && d.inboundDate > inboundDateRange.endDate) return false;
      if (outboundDateRange.startDate && d.outboundDate < outboundDateRange.startDate) return false;
      if (outboundDateRange.endDate && d.outboundDate > outboundDateRange.endDate) return false;
      if (activationDateRange.startDate && (d.activationDate === '—' || d.activationDate < activationDateRange.startDate)) return false;
      if (activationDateRange.endDate && (d.activationDate === '—' || d.activationDate > activationDateRange.endDate)) return false;

      return true;
    });
  }, [
    devices,
    filterSn,
    filterQrId,
    filterDeviceStatus,
    filterDeviceCategories,
    filterDeviceTypes,
    filterActivationStatus,
    filterTeams,
    filterOpsCenter,
    filterBranch,
    filterDeviceTags,
    filterSalesmanPhone,
    filterMerchantNo,
    filterMerchantName,
    inboundDateRange,
    outboundDateRange,
    activationDateRange
  ]);

  const paginatedDevices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDevices.slice(start, start + pageSize);
  }, [filteredDevices, currentPage, pageSize]);

  // Hierarchical Summary Data Calculations
  const stats = useMemo(() => {
    const calc = (list: DeviceItem[]) => {
      const total = list.length;
      const outbound = list.filter((d) => d.outboundDate && d.outboundDate !== '—').length;
      const remaining = total - outbound;
      const used = list.filter((d) => d.activationStatus === '已激活').length;
      const unused = total - used;
      return { total, outbound, remaining, used, unused };
    };

    return {
      platform: calc(devices),
      team: calc(devices.filter((d) => d.teamName.includes('华南') || d.teamName.includes('先锋'))),
      opsCenter: calc(devices.filter((d) => d.opsCenterName.includes('深圳'))),
      branch: calc(devices.filter((d) => d.branchName.includes('广东'))),
    };
  }, [devices]);

  // Actions
  const handleSaveEditDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDeviceModalItem) return;
    updateDevice(editDeviceModalItem.id, editForm);
    showToast(`设备 [${editDeviceModalItem.deviceSn}] 信息修改成功！`, 'success');
    setEditDeviceModalItem(null);
  };

  const handleSaveDeviceTag = () => {
    if (!tagModalItem) return;
    updateDeviceTag(tagModalItem.id, selectedTagOption);
    showToast(`设备 [${tagModalItem.deviceSn}] 标记更新为：${selectedTagOption}！`, 'success');
    setTagModalItem(null);
  };

  // Import Steps Logic
  const handleDownloadImportTemplate = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([
      DEVICE_IMPORT_HEADERS,
      ['37', '碰一下云音箱Alihzrpyx', 'SN-YM-0001', '89860401202600001', '产品编码：37'],
      ['40', '哆鑫宝碰码牌pmp', 'SN-PY-0002', '89860401202600002', ''],
      ['33', '纯码牌MP001', 'SN-CM-0003', '', '流量卡非必填'],
    ]);
    ws['!cols'] = [{ wch: 14 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 26 }];
    XLSX.utils.book_append_sheet(wb, ws, '设备入库模板');

    const guide = XLSX.utils.aoa_to_sheet([
      ['字段', '是否必填', '填写说明'],
      ['产品编码', '必填', '填写商户表设备产品目录中的产品编码，如 37 / 40 / 33'],
      ['设备类型', '必填', '填写产品名称，须与产品编码对应分类匹配，如 37 对应「碰一下云音箱」'],
      ['设备SN', '必填', '唯一，不可与已有设备重复'],
      ['流量卡', '非必填', '流量卡卡号'],
      ['备注', '非必填', '补充说明'],
      [],
      ['校验规则', '', DEVICE_CATEGORY_MISMATCH_TIP],
    ]);
    guide['!cols'] = [{ wch: 14 }, { wch: 12 }, { wch: 64 }];
    XLSX.utils.book_append_sheet(wb, guide, '导入说明');

    XLSX.writeFile(wb, '标准设备入库模板.xlsx');
    showToast('标准设备入库模板.xlsx 下载成功！', 'success');
  };

  const handleChooseImportFile = () => {
    setUploadedFileName('设备库标存模板数据表_20260806.xlsx');
  };

  const handleGoToImportStep2 = () => {
    if (!uploadedFileName) {
      showToast('请先选择导入的 Excel 格式文件！', 'error');
      return;
    }
    // Mock parsing step 2 preview fail data
    setImportFailRecords([
      {
        inboundDate: '2026-08-06',
        outboundDate: '—',
        deviceSn: '', // missing mandatory
        qrId: 'QR-9099',
        operator: '张管理',
        teamName: '华南团队',
        battalionLeader: '王营长',
        companyLeader: '李连长',
        salesmanName: '张明峰',
        salesmanPhone: '13800138000',
        simCardNo: '', // missing mandatory
        remark: '数据列缺失',
        productCode: '37',
        deviceType: '碰一下云音箱Alihzrpyx',
        deviceCategory: '碰一下云音箱',
        deviceStatus: '未使用',
        activationStatus: '未激活',
        merchantName: '—',
        merchantNo: '—',
        failReason: '设备SN为必填项，当前空缺',
      },
      {
        inboundDate: '2026-08-06',
        outboundDate: '—',
        deviceSn: 'SN-ERR-999',
        qrId: 'QR-9100',
        operator: '张管理',
        teamName: '华南团队',
        battalionLeader: '王营长',
        companyLeader: '李连长',
        salesmanName: '张明峰',
        salesmanPhone: '13800138000',
        simCardNo: '89860401202699999',
        remark: '类型异常',
        productCode: '34',
        deviceType: '', // missing mandatory
        deviceCategory: '',
        deviceStatus: '未使用',
        activationStatus: '未激活',
        merchantName: '—',
        merchantNo: '—',
        failReason: '设备类型为必选项，格式不匹配',
      },
      {
        inboundDate: '2026-08-06',
        outboundDate: '—',
        deviceSn: 'SN-ERR-1000',
        qrId: 'QR-9101',
        operator: '张管理',
        teamName: '华南团队',
        battalionLeader: '王营长',
        companyLeader: '李连长',
        salesmanName: '张明峰',
        salesmanPhone: '13800138000',
        simCardNo: '89860401202699998',
        remark: '分类与类型不匹配',
        productCode: '34',
        deviceType: '扫码王MP0003',
        deviceCategory: '碰一下云音箱',
        deviceStatus: '未使用',
        activationStatus: '未激活',
        merchantName: '—',
        merchantNo: '—',
        failReason: DEVICE_CATEGORY_MISMATCH_TIP,
      },
    ]);
    setImportStep(2);
  };

  const handleSubmitImportToAudit = () => {
    addInboundAudit({
      productType: '收款设备',
      inboundDate: new Date().toISOString().slice(0, 10),
      inboundCount: 88,
      productName: '碰一下云音箱批量入库批次',
      productModel: 'DX-SPK-2026',
      submitter: localStorage.getItem('user_name') || '张管理',
      detailRows: [],
    });
    showToast('批量库存导入申请已提交！数据已同步至【库存管理 -> 入库审核】。', 'success');
    setImportModalVisible(false);
    setImportStep(1);
    setUploadedFileName('');
  };

  // Add Pending Transfer Item
  const handleAddPendingTransfer = () => {
    if (!startSnInput.trim() || !endSnInput.trim()) {
      showToast('请输入起始 SN 与终止 SN 范围！', 'error');
      return;
    }
    const count = 10; // Simulated calculate difference
    setPendingTransfers([
      ...pendingTransfers,
      {
        id: `PT-${Date.now()}`,
        deviceType: transferDeviceType,
        startSn: startSnInput.trim(),
        endSn: endSnInput.trim(),
        count,
        receiver: receiverInput,
        transferType,
      },
    ]);
    setStartSnInput('');
    setEndSnInput('');
    showToast('划拨区间已添加到待划拨清单！', 'success');
  };

  // 模拟导入划拨明细：按当前设备分类生成多条号段明细，直接落入待划拨清单
  const handleImportTransferDetails = () => {
    const typeOptions = getDeviceTypesByCategory(DEVICE_TYPES, transferDeviceCategory);
    if (typeOptions.length === 0) {
      showToast('当前设备分类下暂无可划拨的设备类型！', 'error');
      return;
    }

    const baseNum = 88000 + (pendingTransfers.length + 1) * 100;
    const simulatedRows = [
      { deviceType: typeOptions[0], startSn: `SN-IMP-${baseNum}`, endSn: `SN-IMP-${baseNum + 9}`, count: 10 },
      {
        deviceType: typeOptions[typeOptions.length > 1 ? 1 : 0],
        startSn: `SN-IMP-${baseNum + 10}`,
        endSn: `SN-IMP-${baseNum + 24}`,
        count: 15,
      },
      { deviceType: typeOptions[0], startSn: `SN-IMP-${baseNum + 30}`, endSn: `SN-IMP-${baseNum + 34}`, count: 5 },
    ];

    const now = Date.now();
    setPendingTransfers([
      ...pendingTransfers,
      ...simulatedRows.map((row, idx) => ({
        id: `PT-IMP-${now}-${idx}`,
        deviceType: row.deviceType,
        startSn: row.startSn,
        endSn: row.endSn,
        count: row.count,
        receiver: receiverInput,
        transferType,
      })),
    ]);

    showToast(
      `已模拟解析 ${simulatedRows.length} 条划拨明细，合计 ${simulatedRows.reduce((sum, row) => sum + row.count, 0)} 台设备，请确认后执行划拨！`,
      'success'
    );
  };

  const handleSubmitBatchTransfer = () => {
    if (pendingTransfers.length === 0) {
      showToast('待划拨设备清单为空，请先确认添加划拨范围区间！', 'error');
      return;
    }

    const batchTransferId = `TRF-${Date.now().toString().slice(-8)}`;
    const now = new Date().toLocaleString();

    // 按 (设备类型 + 划拨类型 + 接收团队) 归并为单条记录
    const groupMap = new Map<string, typeof pendingTransfers>();
    pendingTransfers.forEach((item) => {
      const key = `${item.deviceType}___${item.transferType}___${item.receiver}`;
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
        category: '设备',
        deviceType: first.deviceType,
        productName: first.deviceType,
        productCode: 'DEV-MD3-STD',
        segments: segments,
        startSn: first.startSn,
        endSn: items[items.length - 1].endSn || first.startSn,
        count: totalCount,
        receiver: first.receiver,
        operator: localStorage.getItem('user_name') || '管理员',
        transferTime: now,
      });
    });

    addBatchTransfer(recordsToSubmit);

    const totalDevices = pendingTransfers.reduce((sum, item) => sum + item.count, 0);
    showToast(
      `成功提交划拨单【${batchTransferId}】！生成 ${recordsToSubmit.length} 条类型归并记录（合计划拨 ${totalDevices} 台设备），数据已同步至【设备划拨记录】。`,
      'success'
    );
    setPendingTransfers([]);
    setTransferModalVisible(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast */}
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
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <HelpCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* 2.3 汇总数据卡片 (平台级/团队级/运营中心级/分公司级) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 平台级 */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary-500"></span> 平台级设备统计
            </span>
            <button onClick={() => setStatsRuleModalVisible(true)} className="text-[11px] text-primary-600 hover:underline flex items-center gap-0.5">
              <HelpCircle size={12} /> 说明
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-zinc-800">
            <div>总设备数: <span className="font-bold text-slate-900 dark:text-white font-mono">{stats.platform.total}</span></div>
            <div>已下拨数: <span className="font-bold text-blue-600 font-mono">{stats.platform.outbound}</span></div>
            <div className="col-span-2 text-slate-500">
              剩余库存: <span className="font-bold text-emerald-600 font-mono">{stats.platform.remaining}</span>
              <span className="text-[10px] text-slate-400 ml-1">
                (已用:{stats.platform.used} / 未用:{stats.platform.unused})
              </span>
            </div>
          </div>
        </div>

        {/* 团队级 */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span> 团队级设备统计
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-zinc-800">
            <div>总设备数: <span className="font-bold text-slate-900 dark:text-white font-mono">{stats.team.total}</span></div>
            <div>已下拨数: <span className="font-bold text-blue-600 font-mono">{stats.team.outbound}</span></div>
            <div className="col-span-2 text-slate-500">
              剩余库存: <span className="font-bold text-emerald-600 font-mono">{stats.team.remaining}</span>
              <span className="text-[10px] text-slate-400 ml-1">
                (已用:{stats.team.used} / 未用:{stats.team.unused})
              </span>
            </div>
          </div>
        </div>

        {/* 运营中心级 */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> 运营中心级设备统计
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-zinc-800">
            <div>总设备数: <span className="font-bold text-slate-900 dark:text-white font-mono">{stats.opsCenter.total}</span></div>
            <div>已下拨数: <span className="font-bold text-blue-600 font-mono">{stats.opsCenter.outbound}</span></div>
            <div className="col-span-2 text-slate-500">
              剩余库存: <span className="font-bold text-emerald-600 font-mono">{stats.opsCenter.remaining}</span>
              <span className="text-[10px] text-slate-400 ml-1">
                (已用:{stats.opsCenter.used} / 未用:{stats.opsCenter.unused})
              </span>
            </div>
          </div>
        </div>

        {/* 分公司级 */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-500"></span> 分公司级设备统计
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-zinc-800">
            <div>总设备数: <span className="font-bold text-slate-900 dark:text-white font-mono">{stats.branch.total}</span></div>
            <div>已下拨数: <span className="font-bold text-blue-600 font-mono">{stats.branch.outbound}</span></div>
            <div className="col-span-2 text-slate-500">
              剩余库存: <span className="font-bold text-emerald-600 font-mono">{stats.branch.remaining}</span>
              <span className="text-[10px] text-slate-400 ml-1">
                (已用:{stats.branch.used} / 未用:{stats.branch.unused})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2.2 14 项可折叠筛选区域 Filter Card */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        {/* 默认第一行 4 项筛选项 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备 SN 编号</label>
            <input
              type="text"
              value={filterSn}
              onChange={(e) => setFilterSn(e.target.value)}
              placeholder="搜索设备SN号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">码牌 ID</label>
            <input
              type="text"
              value={filterQrId}
              onChange={(e) => setFilterQrId(e.target.value)}
              placeholder="搜索码牌ID"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备状态 (单选)</label>
            <select
              value={filterDeviceStatus}
              onChange={(e) => setFilterDeviceStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">全部设备状态</option>
              {DEVICE_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {/* 设备分类 (多选) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类 (多选)</label>
            <MultiSelect
              options={DEVICE_CATEGORY_MULTI_OPTIONS}
              value={filterDeviceCategories}
              onChange={(vals) => {
                setFilterDeviceCategories(vals);
                setCurrentPage(1);
              }}
              placeholder="全部设备分类"
            />
          </div>

          {/* 产品名称 (多选) */}
          <div className="relative">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称 (多选)</label>
            <button
              type="button"
              onClick={() => setTypeDropdownOpen(!typeDropdownOpen)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 flex items-center justify-between text-left"
            >
              <span className="truncate">
                {filterDeviceTypes.length === 0 ? '全部产品名称' : `已选 (${filterDeviceTypes.length}) 项`}
              </span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {typeDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-30 p-2 max-h-48 overflow-y-auto custom-scrollbar">
                {DEVICE_TYPES.map((dt) => (
                  <label
                    key={dt}
                    onClick={() => {
                      if (filterDeviceTypes.includes(dt)) {
                        setFilterDeviceTypes(filterDeviceTypes.filter((t) => t !== dt));
                      } else {
                        setFilterDeviceTypes([...filterDeviceTypes, dt]);
                      }
                    }}
                    className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
                  >
                    <input type="checkbox" checked={filterDeviceTypes.includes(dt)} onChange={() => {}} className="rounded text-primary-500" />
                    <span className="truncate">{dt}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 展开显示的额外 10 项筛选项 */}
        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 text-xs pt-3 border-t border-slate-100 dark:border-zinc-800/60 animate-in fade-in duration-150">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">激活状态 (单选)</label>
              <select
                value={filterActivationStatus}
                onChange={(e) => setFilterActivationStatus(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">全部激活状态</option>
                <option value="未激活">未激活</option>
                <option value="已激活">已激活</option>
              </select>
            </div>

            {/* 归属团队 (多选带搜索) */}
            <div className="relative">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属团队 (多选带搜索)</label>
              <button
                type="button"
                onClick={() => setTeamDropdownOpen(!teamDropdownOpen)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 flex items-center justify-between text-left"
              >
                <span className="truncate">
                  {filterTeams.length === 0 ? '全部团队' : `已选 (${filterTeams.length}) 项`}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {teamDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-30 p-2 max-h-56 overflow-y-auto custom-scrollbar space-y-1">
                  <input
                    type="text"
                    value={teamSearchQuery}
                    onChange={(e) => setTeamSearchQuery(e.target.value)}
                    placeholder="关键字搜索团队..."
                    className="w-full px-2 py-1 bg-slate-100 dark:bg-zinc-800 border rounded-lg text-xs outline-none"
                  />
                  {availableTeams.length > 0 ? (
                    availableTeams.map((team) => (
                      <label
                        key={team}
                        onClick={() => {
                          if (filterTeams.includes(team)) {
                            setFilterTeams(filterTeams.filter((t) => t !== team));
                          } else {
                            setFilterTeams([...filterTeams, team]);
                          }
                        }}
                        className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
                      >
                        <input type="checkbox" checked={filterTeams.includes(team)} onChange={() => {}} className="rounded text-primary-500" />
                        <span className="truncate">{team}</span>
                      </label>
                    ))
                  ) : (
                    <div className="text-slate-400 p-2 text-center">未找到团队</div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属运营中心</label>
              <input
                type="text"
                value={filterOpsCenter}
                onChange={(e) => setFilterOpsCenter(e.target.value)}
                placeholder="输入运营中心名称"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">归属分公司</label>
              <input
                type="text"
                value={filterBranch}
                onChange={(e) => setFilterBranch(e.target.value)}
                placeholder="输入分公司名称"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* 设备标记 (多选) */}
            <div className="relative">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备标记 (多选)</label>
              <button
                type="button"
                onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 flex items-center justify-between text-left"
              >
                <span className="truncate">
                  {filterDeviceTags.length === 0 ? '全部标记' : `已选 (${filterDeviceTags.length}) 项`}
                </span>
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {tagDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg z-30 p-2 custom-scrollbar">
                  {DEVICE_TAGS.map((tg) => (
                    <label
                      key={tg}
                      onClick={() => {
                        if (filterDeviceTags.includes(tg)) {
                          setFilterDeviceTags(filterDeviceTags.filter((t) => t !== tg));
                        } else {
                          setFilterDeviceTags([...filterDeviceTags, tg]);
                        }
                      }}
                      className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg cursor-pointer text-xs"
                    >
                      <input type="checkbox" checked={filterDeviceTags.includes(tg)} onChange={() => {}} className="rounded text-primary-500" />
                      <span className="truncate">{tg}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员账号 / 手机号</label>
              <input
                type="text"
                value={filterSalesmanPhone}
                onChange={(e) => setFilterSalesmanPhone(e.target.value)}
                placeholder="搜索业务员手机号"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号</label>
              <input
                type="text"
                value={filterMerchantNo}
                onChange={(e) => setFilterMerchantNo(e.target.value)}
                placeholder="搜索聚合商户号"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
              <input
                type="text"
                value={filterMerchantName}
                onChange={(e) => setFilterMerchantName(e.target.value)}
                placeholder="搜索商户名称"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库日期范围</label>
              <DateRangePicker
                startDate={inboundDateRange.startDate}
                endDate={inboundDateRange.endDate}
                onChange={(s, e) => setInboundDateRange({ startDate: s, endDate: e })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">出库日期范围</label>
              <DateRangePicker
                startDate={outboundDateRange.startDate}
                endDate={outboundDateRange.endDate}
                onChange={(s, e) => setOutboundDateRange({ startDate: s, endDate: e })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备开通时间范围</label>
              <DateRangePicker
                startDate={activationDateRange.startDate}
                endDate={activationDateRange.endDate}
                onChange={(s, e) => setActivationDateRange({ startDate: s, endDate: e })}
              />
            </div>
          </div>
        )}

        {/* 筛选、重置与展开/收起控制栏 */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Search size={14} />
            筛选
          </button>
          <button
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            {isFilterExpanded ? (
              <>收起筛选 <ChevronUp size={14} /></>
            ) : (
              <>展开筛选 <ChevronDown size={14} /></>
            )}
          </button>
        </div>
      </div>

      {/* 列表上方操作按钮栏与明细表格 Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        {/* 列表上方操作栏 (转移原表头按钮) */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Boxes size={18} className="text-primary-500" />
            明细设备列表
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setTransferModalVisible(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <ArrowRightLeft size={14} />
              批量划拨
            </button>
            <button
              onClick={() => {
                setImportModalVisible(true);
                setImportStep(1);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <UploadCloud size={14} />
              导入库存
            </button>
            <button
              onClick={() => showToast('设备列表 Excel 报表导出成功！', 'info')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">入库日期</th>
                <th className="px-4 py-3.5 whitespace-nowrap">出库日期</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备开通时间</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">设备SN</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">码牌ID</th>
                <th className="px-4 py-3.5 whitespace-nowrap">操作人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属团队</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属营长</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属连长</th>
                <th className="px-4 py-3.5 whitespace-nowrap">归属业务员</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">业务员账号</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">流量卡卡号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备分类</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">激活状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备标记</th>
                <th className="px-4 py-3.5 whitespace-nowrap">商户名称</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">聚合商户号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备布放地址</th>
                <th className="px-4 py-3.5 whitespace-nowrap">备注</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedDevices.map((d, index) => {
                const seq = (currentPage - 1) * pageSize + index + 1;

                return (
                  <tr key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 text-center text-slate-400 font-mono whitespace-nowrap">{seq}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">{d.inboundDate}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">{d.outboundDate}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">{d.activationDate}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{d.deviceSn}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">{d.qrCardId}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{d.operator}</td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{d.teamName}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{d.battalionLeader}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{d.companyLeader}</td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{d.salesmanName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{d.salesmanPhone}</td>
                    <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">{d.simCardNo}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-zinc-400">{getDeviceCategory(d.deviceType) || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium">{d.deviceType}</td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        d.deviceStatus === '绑定已缴纳服务费'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : d.deviceStatus === '绑定未缴纳服务费'
                          ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                          : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                      }`}>
                        {d.deviceStatus}
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        d.activationStatus === '已激活'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                      }`}>
                        {d.activationStatus}
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        d.deviceTag === '损坏'
                          ? 'bg-rose-500/10 text-rose-600'
                          : d.deviceTag === '丢失'
                          ? 'bg-purple-500/10 text-purple-600'
                          : 'bg-emerald-500/10 text-emerald-600'
                      }`}>
                        {d.deviceTag}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white max-w-xs truncate">{d.merchantName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{d.merchantNo}</td>
                    <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{d.deployAddress}</td>
                    <td className="px-4 py-3 text-slate-400 max-w-xs truncate">{d.remark}</td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            showToast(`对设备 [${d.deviceSn}] 执行回拨申请操作已提交！`, 'info');
                          }}
                          className="px-2 py-1 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          回拨
                        </button>
                        <button
                          onClick={() => setOperationLogModalItem(d)}
                          className="px-2 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          记录
                        </button>
                        <button
                          onClick={() => {
                            setEditDeviceModalItem(d);
                            setEditForm({ ...d });
                          }}
                          className="px-2 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => {
                            setTagModalItem(d);
                            setSelectedTagOption(d.deviceTag);
                          }}
                          className="px-2 py-1 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          标记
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
            totalItems={filteredDevices.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 统计规则说明 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {statsRuleModalVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HelpCircle size={18} className="text-primary-500" />
                多层级设备库存统计数据规则说明
              </h3>
              <button onClick={() => setStatsRuleModalVisible(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 leading-relaxed text-slate-700 dark:text-zinc-300">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">1. 平台级设备统计：</span>
                <p>包含全国所有分公司、运营中心与终端营连团队录入系统的设备总量；“剩余设备数量”为未绑定商户或未完成出库的中央库存数。</p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">2. 划拨设备数量计算：</span>
                <p>指已执行下拨指令、划拨至下级分公司、运营中心或直营营销团队的名下设备数量。</p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-1">
                <span className="font-bold text-slate-900 dark:text-white block">3. 已使用 vs 未使用设备：</span>
                <p>绑定商户并完成首刷或支付服务费的计入“已使用设备”，尚未布放激活的保留在“未使用设备”。</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 text-right">
              <button
                onClick={() => setStatsRuleModalVisible(false)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold"
              >
                已知晓
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 3-Step 导入库存 Modal (根据要求 3.1 - 3.4 打造) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {importModalVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-3xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud size={18} className="text-emerald-500" />
                设备库存批量导入与校验
              </h3>
              <button onClick={() => setImportModalVisible(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {/* Step 进度条 Indicator */}
            <div className="flex items-center justify-around bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-xl border border-slate-200/80 text-xs">
              <div className={`flex items-center gap-2 font-bold ${importStep === 1 ? 'text-primary-600' : 'text-slate-400'}`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${importStep === 1 ? 'bg-primary-500 text-white' : 'bg-slate-200 text-slate-600'}`}>1</span>
                第一步：选择 Excel 文件
              </div>
              <div className="w-8 h-0.5 bg-slate-200"></div>
              <div className={`flex items-center gap-2 font-bold ${importStep === 2 ? 'text-primary-600' : 'text-slate-400'}`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${importStep === 2 ? 'bg-primary-500 text-white' : 'bg-slate-200 text-slate-600'}`}>2</span>
                第二步：预览校验数据
              </div>
              <div className="w-8 h-0.5 bg-slate-200"></div>
              <div className={`flex items-center gap-2 font-bold ${importStep === 3 ? 'text-primary-600' : 'text-slate-400'}`}>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${importStep === 3 ? 'bg-primary-500 text-white' : 'bg-slate-200 text-slate-600'}`}>3</span>
                第三步：提交入库审核
              </div>
            </div>

            {/* STEP 1: 选择文件 */}
            {importStep === 1 && (
              <div className="space-y-4 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">请下载并参照标准格式填写库存表格：</span>
                  <button
                    onClick={handleDownloadImportTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-500/10 text-primary-600 hover:bg-primary-500/20 font-bold rounded-lg cursor-pointer"
                  >
                    <Download size={13} />
                    库存模板下载
                  </button>
                </div>

                {/* 导入说明规范 */}
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1.5 text-amber-900">
                  <div className="font-bold flex items-center gap-1 text-xs">
                    <AlertCircle size={14} /> 导入格式规范说明要求：
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[11px]">
                    <li>请上传有标准行列的一维数据表格 (有合并单元格的数据请处理后上传，否则可能会出现表头识别错误)</li>
                    <li>日期字段需包含年月日 (如 2026-12-12)，或年月日时分秒 (如 2026-12-12 00:00:00)</li>
                    <li>不能存在合并的单元格</li>
                    <li>文件中数据不能超过 50,000 行，200 列</li>
                    <li>模板字段顺序：{DEVICE_IMPORT_HEADERS.join('、')}（产品编码、设备类型为必填，流量卡、备注非必填）</li>
                    <li>设备类型需与产品编码对应的设备分类匹配，不匹配时提示{DEVICE_CATEGORY_MISMATCH_TIP}，无法导入</li>
                  </ol>
                </div>

                {/* 选择文件按钮 */}
                <div className="p-6 border-2 border-dashed border-slate-300 dark:border-zinc-700 rounded-xl text-center space-y-3 bg-slate-50/40">
                  <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-full w-12 h-12 flex items-center justify-center mx-auto">
                    <UploadCloud size={24} />
                  </div>
                  <div>
                    <button
                      onClick={handleChooseImportFile}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      + 选择导入文件 (Excel)
                    </button>
                    <p className="text-[11px] text-slate-400 mt-2">支持 2MB 以内的 xls、xlsx 格式文件</p>
                  </div>
                  {uploadedFileName && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-mono font-bold text-xs inline-block">
                      已选择: {uploadedFileName}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button onClick={() => setImportModalVisible(false)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                    取消
                  </button>
                  <button onClick={handleGoToImportStep2} className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold">
                    下一步：预览校验
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: 预览校验与修改 */}
            {importStep === 2 && (
              <div className="space-y-4 text-xs max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border">
                  <div>
                    工作表: <span className="font-mono font-bold text-slate-900">{uploadedFileName}</span>
                  </div>
                  <div className="space-x-3 font-bold">
                    <span className="text-emerald-600">成功导入 85 条</span>
                    <span className="text-rose-600">校验失败 3 条</span>
                  </div>
                </div>

                <div>
                  <div className="font-bold text-slate-900 mb-2 flex items-center justify-between">
                    <span>失败校验数据预览表（可现场编辑修改修正）：</span>
                    <span className="text-[11px] text-slate-400 font-normal">默认每页10条</span>
                  </div>

                  <div className="border rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 font-semibold border-b">
                        <tr>
                          <th className="p-2 whitespace-nowrap">设备SN (必填)</th>
                          <th className="p-2 whitespace-nowrap">流量卡卡号 (非必填)</th>
                          <th className="p-2 whitespace-nowrap">产品编码 (必填)</th>
                          <th className="p-2 whitespace-nowrap">设备类型 (必填)</th>
                          <th className="p-2 whitespace-nowrap text-rose-600">失败原因</th>
                          <th className="p-2 whitespace-nowrap text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-slate-700">
                        {importFailRecords.map((row, idx) => (
                          <tr key={idx} className="hover:bg-rose-50/40">
                            <td className="p-2 font-mono font-bold">{row.deviceSn || <span className="text-rose-500 font-normal">缺失</span>}</td>
                            <td className="p-2 font-mono">{row.simCardNo || <span className="text-rose-500 font-normal">缺失</span>}</td>
                            <td className="p-2 font-mono">{row.productCode || <span className="text-rose-500 font-normal">未填</span>}</td>
                            <td className="p-2 font-medium">{row.deviceType || <span className="text-rose-500 font-normal">未选</span>}</td>
                            <td className="p-2 text-rose-600 font-semibold max-w-xs truncate">{row.failReason}</td>
                            <td className="p-2 text-right">
                              <button
                                onClick={() => {
                                  setEditingFailIndex(idx);
                                  setEditFailRowData({ ...row });
                                }}
                                className="px-2.5 py-1 bg-primary-500 text-white font-semibold rounded-md text-[11px]"
                              >
                                编辑修正
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t">
                  <button onClick={() => setImportStep(1)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                    上一步
                  </button>
                  <div className="space-x-2">
                    <button onClick={() => setImportModalVisible(false)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                      退出
                    </button>
                    <button onClick={handleSubmitImportToAudit} className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-semibold">
                      提交入库审核
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 编辑失败行数据 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {editingFailIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">修改修正失败行数据</h3>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">设备 SN 编号 (必填)</label>
                <input
                  type="text"
                  value={editFailRowData.deviceSn || ''}
                  onChange={(e) => setEditFailRowData({ ...editFailRowData, deviceSn: e.target.value })}
                  placeholder="请输入设备SN"
                  className="w-full p-2 bg-slate-50 border rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">流量卡卡号 (非必填)</label>
                <input
                  type="text"
                  value={editFailRowData.simCardNo || ''}
                  onChange={(e) => setEditFailRowData({ ...editFailRowData, simCardNo: e.target.value })}
                  placeholder="请输入流量卡号"
                  className="w-full p-2 bg-slate-50 border rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">产品编码 (必填)</label>
                <input
                  type="text"
                  value={editFailRowData.productCode || ''}
                  onChange={(e) => {
                    const code = e.target.value;
                    const category = getCatalogByCode(code)?.category || '';
                    setEditFailRowData((prev: any) => {
                      const types = getDeviceTypesByCategory(DEVICE_TYPES, category);
                      return {
                        ...prev,
                        productCode: code,
                        deviceCategory: category,
                        deviceType: types.includes(prev.deviceType) ? prev.deviceType : types[0] || '',
                      };
                    });
                  }}
                  placeholder="请输入产品编码，如 37"
                  className="w-full p-2 bg-slate-50 border rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">设备类型 (必填)</label>
                <M3Select
                  value={editFailRowData.deviceType || ''}
                  onChange={(val) => setEditFailRowData({ ...editFailRowData, deviceType: val as string })}
                  options={getDeviceTypesByCategory(DEVICE_TYPES, editFailRowData.deviceCategory).map((t) => ({ value: t, label: t }))}
                  placeholder="请选择设备类型"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button onClick={() => setEditingFailIndex(null)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                取消
              </button>
              <button
                onClick={() => {
                  const updated = [...importFailRecords];
                  updated[editingFailIndex] = { ...editFailRowData, failReason: '已现场编辑修正' };
                  setImportFailRecords(updated);
                  setEditingFailIndex(null);
                  showToast('数据修正保存成功！', 'success');
                }}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold"
              >
                保存修正
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: 批量划拨 Drawer/Modal (Material Design 3 风格) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {transferModalVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-5 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 bg-blue-500/10 text-blue-600 rounded-xl">
                  <ArrowRightLeft size={18} />
                </div>
                设备批量划拨配置
              </h3>
              <button
                onClick={() => setTransferModalVisible(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* 划拨配置参数 MD3 Card Container */}
            <div className="p-5 bg-slate-50/70 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-4 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨类型</label>
                  <M3Select
                    value={transferType}
                    onChange={(val) => setTransferType(val as any)}
                    options={[
                      { value: '下拨', label: '下拨' },
                      { value: '回拨', label: '回拨' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">接收方 (团队/营连)</label>
                  <input
                    type="text"
                    value={receiverInput}
                    onChange={(e) => setReceiverInput(e.target.value)}
                    placeholder="输入接收团队名称"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl font-semibold outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类</label>
                  <M3Select
                    value={transferDeviceCategory}
                    onChange={(val) => {
                      const nextCategory = val as string;
                      setTransferDeviceCategory(nextCategory);
                      const typeOptions = getDeviceTypesByCategory(DEVICE_TYPES, nextCategory);
                      if (!typeOptions.includes(transferDeviceType)) {
                        setTransferDeviceType(typeOptions[0] || DEVICE_TYPES[0]);
                      }
                    }}
                    options={DEVICE_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                </div>
              </div>

              {/* 设备类型与设备 SN 区间：同一行展示 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
                  <M3Select
                    value={transferDeviceType}
                    onChange={(val) => setTransferDeviceType(val as any)}
                    options={getDeviceTypesByCategory(DEVICE_TYPES, transferDeviceCategory).map((t) => ({ value: t, label: t }))}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">起始 SN 编号</label>
                  <input
                    type="text"
                    value={startSnInput}
                    onChange={(e) => setStartSnInput(e.target.value)}
                    placeholder="请输入起始 SN 编号"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">终止 SN 编号</label>
                  <input
                    type="text"
                    value={endSnInput}
                    onChange={(e) => setEndSnInput(e.target.value)}
                    placeholder="请输入终止 SN 编号"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-xl font-mono font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
              </div>

              {/* 划拨工具按钮栏 */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-zinc-700/80">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleImportTransferDetails}
                    className="px-3.5 py-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 font-semibold text-slate-700 dark:text-zinc-200 rounded-xl transition-colors cursor-pointer"
                  >
                    导入划拨明细
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('批量划拨模板.xlsx 下载成功！', 'info')}
                    className="px-3.5 py-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 font-semibold text-slate-700 dark:text-zinc-200 rounded-xl transition-colors cursor-pointer"
                  >
                    下载批量划拨模板
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddPendingTransfer}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Plus size={15} />
                  添加到待划拨清单
                </button>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                批量划拨模板字段：划拨类型、设备分类、产品名称、设备 SN、接收团队；导入时校验产品名称与设备分类的映射关系，不匹配将提示“设备类型”与“设备分类”不匹配，请确认后重新导入。
              </div>
            </div>

            {/* 待划拨设备清单 */}
            <div className="space-y-2">
              <div className="font-bold text-slate-900 dark:text-white flex items-center justify-between">
                <span>待划拨设备区间清单 ({pendingTransfers.length} 项)：</span>
              </div>
              <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden overflow-x-auto max-h-48 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/80 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-800">
                    <tr>
                      <th className="p-3 whitespace-nowrap">序号</th>
                      <th className="p-3 whitespace-nowrap">设备分类</th>
                      <th className="p-3 whitespace-nowrap">产品名称</th>
                      <th className="p-3 whitespace-nowrap font-mono">起始SN</th>
                      <th className="p-3 whitespace-nowrap font-mono">终止SN</th>
                      <th className="p-3 whitespace-nowrap">划拨数量</th>
                      <th className="p-3 whitespace-nowrap">接收方</th>
                      <th className="p-3 whitespace-nowrap">划拨类型</th>
                      <th className="p-3 whitespace-nowrap text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-700 dark:text-zinc-300">
                    {pendingTransfers.length > 0 ? (
                      pendingTransfers.map((pt, idx) => (
                        <tr key={pt.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/50 transition-colors">
                          <td className="p-3 font-mono text-slate-400 whitespace-nowrap">{idx + 1}</td>
                          <td className="p-3 text-slate-600 dark:text-zinc-400 whitespace-nowrap">{getDeviceCategory(pt.deviceType) || '—'}</td>
                          <td className="p-3 font-medium whitespace-nowrap">{pt.deviceType}</td>
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{pt.startSn}</td>
                          <td className="p-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{pt.endSn}</td>
                          <td className="p-3 font-mono text-blue-600 font-extrabold whitespace-nowrap">{pt.count} 台</td>
                          <td className="p-3 font-semibold whitespace-nowrap">{pt.receiver}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                              {pt.transferType}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => setPendingTransfers(pendingTransfers.filter((item) => item.id !== pt.id))}
                              className="px-2.5 py-1 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              删除
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} className="p-4 text-center text-slate-400">
                          暂无添加的待划拨数据，请填写上方参数并添加
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setTransferModalVisible(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmitBatchTransfer}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                确认执行划拨
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: 设备标记 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {tagModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-sm w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">修改设备状态标记</h3>
            <p className="text-slate-500 font-mono">设备 SN: {tagModalItem.deviceSn}</p>
            <div className="space-y-2">
              {DEVICE_TAGS.map((tg) => (
                <label
                  key={tg}
                  onClick={() => setSelectedTagOption(tg)}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer font-bold ${
                    selectedTagOption === tg ? 'border-primary-500 bg-primary-500/10 text-primary-600' : 'border-slate-200'
                  }`}
                >
                  <span>{tg}</span>
                  <input type="radio" checked={selectedTagOption === tg} onChange={() => {}} className="text-primary-500" />
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button onClick={() => setTagModalItem(null)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                取消
              </button>
              <button onClick={handleSaveDeviceTag} className="px-4 py-2 bg-primary-500 text-white rounded-xl font-semibold">
                保存标记
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 6: 操作日志 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {operationLogModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-base font-bold">设备全生命周期流转记录日志</h3>
              <button onClick={() => setOperationLogModalItem(null)}><X size={18} /></button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-emerald-600">[入库日志] {operationLogModalItem.inboundDate}</div>
                <div>由操作员 {operationLogModalItem.operator} 完成设备首刷入库录入。</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="font-bold text-blue-600">[划拨日志] 2026-07-15</div>
                <div>由中央仓库下拨至营销团队【{operationLogModalItem.teamName}】。</div>
              </div>
              {operationLogModalItem.activationStatus === '已激活' && (
                <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl space-y-1">
                  <div className="font-bold">[激活绑定日志] 2026-07-20</div>
                  <div>由业务员 {operationLogModalItem.salesmanName} 完成商户【{operationLogModalItem.merchantName}】装机激活绑定。</div>
                </div>
              )}
            </div>
            <div className="text-right pt-2 border-t">
              <button onClick={() => setOperationLogModalItem(null)} className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
