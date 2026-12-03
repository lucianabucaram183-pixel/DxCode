import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useInventoryStore, TransferRecordItem, DeviceType } from '../../store/useInventoryStore';
import { HARDWARE_TYPE_CATALOG } from '../../constants/hardwareTypes';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORIES, getDeviceCategory, getDeviceTypesByCategory } from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_CATALOG } from '../../constants/deviceCatalog';
import {
  ArrowRightLeft,
  Search,
  RotateCcw,
  Download,
  Eye,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  Box,
  Layers,
  FileSpreadsheet,
  Cpu,
  Monitor,
  Key,
  HardDrive,
  FileText,
  CheckCircle2,
} from 'lucide-react';

interface TransferRecordsProps {
  category?: '设备' | '软件' | '硬件';
}

const TEAM_OPTIONS = [
  '华南先锋团队',
  '华中精英团队',
  '华东雷霆团队',
  '北方战友团队',
  '西南领航团队',
  '西北开拓团队',
];

/** 设备类型：取商户表设备产品目录中「支付设备」的产品名称 */
const DEVICE_TYPES: DeviceType[] = DEVICE_PRODUCT_CATALOG
  .filter((item) => item.productType === '支付设备')
  .map((item) => item.productName);

const HARDWARE_TYPES = [...HARDWARE_TYPE_CATALOG];

export interface TransferDetailRow {
  id: string;
  index: number;
  name: string;
  code: string;
  sn?: string;
  transferType: '下拨' | '回拨';
  receiver: string;
  operator: string;
  transferTime: string;
  status: string;
}

export default function TransferRecords({ category = '设备' }: TransferRecordsProps) {
  const { transferRecords } = useInventoryStore();
  const [searchParams] = useSearchParams();

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // 格式化展示 SN 号段摘要
  const formatTransferSegments = (r: TransferRecordItem) => {
    if (r.segments && r.segments.length > 0) {
      if (r.segments.length === 1) {
        const seg = r.segments[0];
        if (!seg.startSn) return '—';
        return seg.startSn === seg.endSn ? seg.startSn : `${seg.startSn} ~ ${seg.endSn}`;
      }
      return r.segments
        .map((s) => (s.startSn === s.endSn ? s.startSn : `${s.startSn}~${s.endSn}`))
        .join(', ');
    }
    if (r.startSn) {
      return r.startSn === r.endSn ? r.startSn : `${r.startSn} ~ ${r.endSn || r.startSn}`;
    }
    return '—';
  };

  // ──── 需求 2: 拆分筛选全域，每一个筛选项只筛选一个字段 ────
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [filterTransferId, setFilterTransferId] = useState('');
  const [filterTransferType, setFilterTransferType] = useState<string>('all');
  const [filterReceiver, setFilterReceiver] = useState<string>('all');
  const [filterOperator, setFilterOperator] = useState('');
  
  // 分类专有单字段筛选项
  const [filterSoftwareName, setFilterSoftwareName] = useState('');
  const [filterProductCode, setFilterProductCode] = useState('');
  const [filterDeviceCategory, setFilterDeviceCategory] = useState<string>('all');
  const [filterDeviceType, setFilterDeviceType] = useState<string>('all');
  const [filterHardwareType, setFilterHardwareType] = useState<string>('all');
  const [filterStartSn, setFilterStartSn] = useState('');
  const [filterEndSn, setFilterEndSn] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  // 自动接收跳转参数
  useEffect(() => {
    const code = searchParams.get('code') || '';
    const name = searchParams.get('name') || '';
    const sn = searchParams.get('sn') || '';
    const type = searchParams.get('type') || '';
    const id = searchParams.get('id') || '';

    if (code) setFilterProductCode(code);
    if (name) setFilterSoftwareName(name);
    if (sn) setFilterStartSn(sn);
    if (type) {
      setFilterDeviceType(type);
      setFilterHardwareType(type);
    }
    if (id) setFilterTransferId(id);
  }, [searchParams]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Detail Modal State & Search
  const [detailModalItem, setDetailModalItem] = useState<TransferRecordItem | null>(null);
  const [detailSearchQuery, setDetailSearchQuery] = useState('');
  const [detailCurrentPage, setDetailCurrentPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(10);

  // Open modal handler
  const handleOpenDetailModal = (record: TransferRecordItem) => {
    setDetailModalItem(record);
    setDetailSearchQuery('');
    setDetailCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilterTransferId('');
    setFilterTransferType('all');
    setFilterReceiver('all');
    setFilterOperator('');
    setFilterSoftwareName('');
    setFilterProductCode('');
    setFilterDeviceCategory('all');
    setFilterDeviceType('all');
    setFilterHardwareType('all');
    setFilterStartSn('');
    setFilterEndSn('');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  // Category specific filter
  const categoryRecords = useMemo(() => {
    return transferRecords.filter((r) => r.category === category);
  }, [transferRecords, category]);

  // 软件页「设备分类」按映射表取：软件类产品统一归属「慧徕店收银（餐饮）」
  const softwareCategoryOptions = useMemo(
    () => Array.from(new Set(categoryRecords.map((r) => getDeviceCategory(r.productName) || '慧徕店收银（餐饮）'))) as string[],
    [categoryRecords]
  );

  // Filtered List (严格每一个筛选项只筛选一个字段)
  const filteredList = useMemo(() => {
    return categoryRecords.filter((r) => {
      // 1. 划拨单号 (单字段)
      if (filterTransferId && !r.id.toLowerCase().includes(filterTransferId.toLowerCase())) {
        return false;
      }

      // 2. 划拨类型 (单字段)
      if (filterTransferType !== 'all' && r.transferType !== filterTransferType) {
        return false;
      }

      // 3. 接收团队 / 接收方 (单字段)
      if (filterReceiver !== 'all' && r.receiver !== filterReceiver) {
        return false;
      }

      // 4. 划拨操作人 (单字段)
      if (filterOperator && !r.operator.toLowerCase().includes(filterOperator.toLowerCase())) {
        return false;
      }

      // 5. 设备分类（设备按设备类型映射、硬件按产品名称映射、软件直接取产品名称）
      if (filterDeviceCategory !== 'all') {
        const itemCategory =
          category === '设备'
            ? getDeviceCategory(r.deviceType)
            : category === '软件'
            ? getDeviceCategory(r.productName) || '慧徕店收银（餐饮）'
            : getDeviceCategory(r.productName);
        if (itemCategory !== filterDeviceCategory) {
          return false;
        }
      }

      // 分类专属单字段筛选
      if (category === '软件') {
        if (filterSoftwareName && (!r.productName || !r.productName.toLowerCase().includes(filterSoftwareName.toLowerCase()))) {
          return false;
        }
        if (filterProductCode && (!r.productCode || !r.productCode.toLowerCase().includes(filterProductCode.toLowerCase()))) {
          return false;
        }
      }

      if (category === '设备') {
        if (filterDeviceType !== 'all' && r.deviceType !== filterDeviceType) {
          return false;
        }
        if (filterStartSn && (!r.startSn || !r.startSn.toLowerCase().includes(filterStartSn.toLowerCase()))) {
          return false;
        }
        if (filterEndSn && (!r.endSn || !r.endSn.toLowerCase().includes(filterEndSn.toLowerCase()))) {
          return false;
        }
      }

      if (category === '硬件') {
        if (filterHardwareType !== 'all' && r.productName !== filterHardwareType) {
          return false;
        }
        if (filterStartSn && (!r.startSn || !r.startSn.toLowerCase().includes(filterStartSn.toLowerCase()))) {
          return false;
        }
        if (filterEndSn && (!r.endSn || !r.endSn.toLowerCase().includes(filterEndSn.toLowerCase()))) {
          return false;
        }
      }

      if (dateRange.startDate && r.transferTime < dateRange.startDate) {
        return false;
      }
      if (dateRange.endDate && r.transferTime > dateRange.endDate + ' 23:59:59') {
        return false;
      }

      return true;
    });
  }, [
    categoryRecords,
    category,
    filterTransferId,
    filterTransferType,
    filterReceiver,
    filterOperator,
    filterSoftwareName,
    filterProductCode,
    filterDeviceCategory,
    filterDeviceType,
    filterHardwareType,
    filterStartSn,
    filterEndSn,
    dateRange
  ]);

  // Paginated List
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  // 生成划拨逐条明细列表 (结合批量划拨非连号号段及套数展开)
  const generatedDetailItems = useMemo<TransferDetailRow[]>(() => {
    if (!detailModalItem) return [];
    const record = detailModalItem;
    const items: TransferDetailRow[] = [];
    const count = record.count || 1;

    if (record.category === '软件') {
      const code = record.productCode || 'SOFT-PROD-8801';
      for (let i = 1; i <= count; i++) {
        items.push({
          id: `DET-SOFT-${record.id}-${i}`,
          index: i,
          name: record.productName || '智能软件系统',
          code: code,
          transferType: record.transferType,
          receiver: record.receiver,
          operator: record.operator,
          transferTime: record.transferTime,
          status: record.transferType === '下拨' ? '已下发团队' : '已回收注销',
        });
      }
    } else {
      // 硬件 / 设备
      if (record.segments && record.segments.length > 0) {
        let globalIdx = 1;
        record.segments.forEach((seg) => {
          const startMatch = seg.startSn?.match(/^(.*?)(\d+)$/);
          const endMatch = seg.endSn?.match(/^(.*?)(\d+)$/);

          if (startMatch && endMatch && startMatch[1] === endMatch[1]) {
            const prefix = startMatch[1];
            const startNum = parseInt(startMatch[2], 10);
            const endNum = parseInt(endMatch[2], 10);
            const numLen = startMatch[2].length;
            const segCount = Math.max(1, endNum - startNum + 1);

            for (let i = 0; i < segCount; i++) {
              const curNum = startNum + i;
              const sn = `${prefix}${curNum.toString().padStart(numLen, '0')}`;
              items.push({
                id: `DET-${record.category === '设备' ? 'DEV' : 'HW'}-${record.id}-${globalIdx}`,
                index: globalIdx++,
                name: record.category === '设备' ? (record.deviceType || '智能设备终端') : (record.productName || '智能硬件外设'),
                code: record.productCode || (record.category === '设备' ? 'DEV-MD3-STD' : 'HW-PROD-BATCH'),
                sn: sn,
                transferType: record.transferType,
                receiver: record.receiver,
                operator: record.operator,
                transferTime: record.transferTime,
                status: record.transferType === '下拨' ? '已划拨出库' : '已回收回库',
              });
            }
          } else {
            const segCount = seg.count || 1;
            for (let i = 1; i <= segCount; i++) {
              items.push({
                id: `DET-${record.category === '设备' ? 'DEV' : 'HW'}-${record.id}-${globalIdx}`,
                index: globalIdx++,
                name: record.category === '设备' ? (record.deviceType || '智能设备终端') : (record.productName || '智能硬件外设'),
                code: record.productCode || (record.category === '设备' ? 'DEV-MD3-STD' : 'HW-PROD-BATCH'),
                sn: seg.startSn ? `${seg.startSn}` : `SN-${globalIdx}`,
                transferType: record.transferType,
                receiver: record.receiver,
                operator: record.operator,
                transferTime: record.transferTime,
                status: record.transferType === '下拨' ? '已划拨出库' : '已回收回库',
              });
            }
          }
        });
      } else {
        // Fallback generator
        const startMatch = record.startSn?.match(/^(.*?)(\d+)$/);
        const endMatch = record.endSn?.match(/^(.*?)(\d+)$/);

        if (startMatch && endMatch && startMatch[1] === endMatch[1]) {
          const prefix = startMatch[1];
          const startNum = parseInt(startMatch[2], 10);
          const endNum = parseInt(endMatch[2], 10);
          const numLen = startMatch[2].length;
          const totalInRange = Math.max(1, endNum - startNum + 1);

          for (let i = 0; i < totalInRange; i++) {
            const curNum = startNum + i;
            const sn = `${prefix}${curNum.toString().padStart(numLen, '0')}`;
            items.push({
              id: `DET-${record.category === '设备' ? 'DEV' : 'HW'}-${record.id}-${i + 1}`,
              index: i + 1,
              name: record.category === '设备' ? (record.deviceType || '智能设备终端') : (record.productName || '智能硬件外设'),
              code: record.productCode || (record.category === '设备' ? 'DEV-MD3-STD' : 'HW-PROD-BATCH'),
              sn: sn,
              transferType: record.transferType,
              receiver: record.receiver,
              operator: record.operator,
              transferTime: record.transferTime,
              status: record.transferType === '下拨' ? '已划拨出库' : '已回收回库',
            });
          }
        } else {
          for (let i = 1; i <= count; i++) {
            const pad = i.toString().padStart(3, '0');
            items.push({
              id: `DET-${record.category === '设备' ? 'DEV' : 'HW'}-${record.id}-${i}`,
              index: i,
              name: record.category === '设备' ? (record.deviceType || '智能设备终端') : (record.productName || '智能硬件外设'),
              code: record.productCode || (record.category === '设备' ? 'DEV-MD3-STD' : 'HW-PROD-BATCH'),
              sn: record.startSn ? `${record.startSn}-${pad}` : `SN-ITEM-${pad}`,
              transferType: record.transferType,
              receiver: record.receiver,
              operator: record.operator,
              transferTime: record.transferTime,
              status: record.transferType === '下拨' ? '已划拨出库' : '已回收回库',
            });
          }
        }
      }
    }
    return items;
  }, [detailModalItem]);

  const filteredDetailItems = useMemo(() => {
    if (!detailSearchQuery.trim()) return generatedDetailItems;
    const q = detailSearchQuery.trim().toLowerCase();
    return generatedDetailItems.filter(
      (item) =>
        (item.sn && item.sn.toLowerCase().includes(q)) ||
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.receiver.toLowerCase().includes(q)
    );
  }, [generatedDetailItems, detailSearchQuery]);

  const paginatedDetailItems = useMemo(() => {
    const start = (detailCurrentPage - 1) * detailPageSize;
    return filteredDetailItems.slice(start, start + detailPageSize);
  }, [filteredDetailItems, detailCurrentPage, detailPageSize]);

  // 导出单笔划拨明细
  const handleExportSingleTransferDetail = () => {
    if (!detailModalItem || generatedDetailItems.length === 0) return;

    let headers: string[] = [];
    let rows: any[][] = [];

    if (detailModalItem.category === '软件') {
      headers = ['序号', '软件产品名称', '软件产品编号', '划拨方向', '设备分类', '接收团队账号', '经办人', '划拨生效时间', '流转状态'];
      rows = generatedDetailItems.map((item) => [
        item.index,
        item.name,
        item.code,
        item.transferType,
        getDeviceCategory(item.name) || '慧徕店收银（餐饮）',
        item.receiver,
        item.operator,
        item.transferTime,
        item.status,
      ]);
    } else if (detailModalItem.category === '设备') {
      // 设备明细：设备分类排在设备类型名称之前
      headers = [
        '序号',
        '设备分类',
        '设备类型名称',
        '产品编号',
        '设备唯一SN序列号',
        '划拨方向',
        '接收团队账号',
        '经办人',
        '划拨生效时间',
        '流转状态',
      ];
      rows = generatedDetailItems.map((item) => [
        item.index,
        getDeviceCategory(item.name) || '—',
        item.name,
        item.code,
        item.sn || '—',
        item.transferType,
        item.receiver,
        item.operator,
        item.transferTime,
        item.status,
      ]);
    } else {
      headers = [
        '序号',
        '硬件产品名称',
        '产品编号',
        '设备唯一SN序列号',
        '划拨方向',
        '设备分类',
        '接收团队账号',
        '经办人',
        '划拨生效时间',
        '流转状态',
      ];
      rows = generatedDetailItems.map((item) => [
        item.index,
        item.name,
        item.code,
        item.sn || '—',
        item.transferType,
        getDeviceCategory(item.name) || '—',
        item.receiver,
        item.operator,
        item.transferTime,
        item.status,
      ]);
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${detailModalItem.category}划拨明细`);
    XLSX.writeFile(wb, `${detailModalItem.category}划拨明细表_${detailModalItem.id}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出【${detailModalItem.id}】共 ${generatedDetailItems.length} 条划拨明细！`, 'success');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
              toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'info' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* ──── 拆分筛选区域 (每一个筛选项只筛选一个字段) ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        {/* 第一行：主要单字段筛选项 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨单号</label>
            <input
              type="text"
              value={filterTransferId}
              onChange={(e) => {
                setFilterTransferId(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="搜索划拨单号 (如 TRF-...)"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          {category === '软件' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类</label>
                <M3Select
                  value={filterDeviceCategory}
                  onChange={(val) => {
                    setFilterDeviceCategory(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备分类' },
                    ...softwareCategoryOptions.map((n) => ({ value: n, label: n })),
                  ]}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">软件名称</label>
                <input
                  type="text"
                  value={filterSoftwareName}
                  onChange={(e) => {
                    setFilterSoftwareName(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索软件产品名称"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品编号</label>
                <input
                  type="text"
                  value={filterProductCode}
                  onChange={(e) => {
                    setFilterProductCode(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索产品编号"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨类型</label>
                <M3Select
                  value={filterTransferType}
                  onChange={(val) => {
                    setFilterTransferType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部划拨类型' },
                    { value: '下拨', label: '下拨' },
                    { value: '回拨', label: '回拨' },
                  ]}
                />
              </div>
            </>
          )}

          {category === '设备' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类</label>
                <M3Select
                  value={filterDeviceCategory}
                  onChange={(val) => {
                    setFilterDeviceCategory(val);
                    setFilterDeviceType('all');
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备分类' },
                    ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备类型</label>
                <M3Select
                  value={filterDeviceType}
                  onChange={(val) => {
                    setFilterDeviceType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备类型' },
                    ...(filterDeviceCategory === 'all'
                      ? DEVICE_TYPES
                      : getDeviceTypesByCategory(DEVICE_TYPES, filterDeviceCategory)
                    ).map((t) => ({ value: t, label: t })),
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">起始 SN 码</label>
                <input
                  type="text"
                  value={filterStartSn}
                  onChange={(e) => {
                    setFilterStartSn(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索起始 SN"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">终止 SN 码</label>
                <input
                  type="text"
                  value={filterEndSn}
                  onChange={(e) => {
                    setFilterEndSn(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索终止 SN"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>
            </>
          )}

          {category === '硬件' && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备分类</label>
                <M3Select
                  value={filterDeviceCategory}
                  onChange={(val) => {
                    setFilterDeviceCategory(val);
                    setFilterHardwareType('all');
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备分类' },
                    ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">硬件类型</label>
                <M3Select
                  value={filterHardwareType}
                  onChange={(val) => {
                    setFilterHardwareType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部硬件类型' },
                    ...(filterDeviceCategory === 'all'
                      ? HARDWARE_TYPES
                      : getDeviceTypesByCategory(HARDWARE_TYPES, filterDeviceCategory)
                    ).map((t) => ({ value: t, label: t })),
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">起始 SN 码</label>
                <input
                  type="text"
                  value={filterStartSn}
                  onChange={(e) => {
                    setFilterStartSn(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索起始 SN"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">终止 SN 码</label>
                <input
                  type="text"
                  value={filterEndSn}
                  onChange={(e) => {
                    setFilterEndSn(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索终止 SN"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>
            </>
          )}
        </div>

        {/* 展开的高级单字段筛选项 */}
        {isFilterExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800 animate-in fade-in duration-150">
            {category !== '软件' && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨类型</label>
                <M3Select
                  value={filterTransferType}
                  onChange={(val) => {
                    setFilterTransferType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部划拨类型' },
                    { value: '下拨', label: '下拨' },
                    { value: '回拨', label: '回拨' },
                  ]}
                />
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">接收方</label>
              <M3Select
                value={filterReceiver}
                onChange={(val) => {
                  setFilterReceiver(val);
                  setCurrentPage(1);
                }}
                options={[
                  { value: 'all', label: '全部接收方' },
                  ...TEAM_OPTIONS.map((t) => ({ value: t, label: t })),
                ]}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨操作人</label>
              <input
                type="text"
                value={filterOperator}
                onChange={(e) => {
                  setFilterOperator(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="搜索操作人姓名"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">划拨时间范围</label>
              <DateRangePicker
                startDate={dateRange.startDate}
                endDate={dateRange.endDate}
                onChange={(start, end) => setDateRange({ startDate: start, endDate: end })}
              />
            </div>
          </div>
        )}

        {/* 筛选按钮与展开/收起 Toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 cursor-pointer"
          >
            {isFilterExpanded ? (
              <>
                收起高级拆分筛选 <ChevronUp size={14} />
              </>
            ) : (
              <>
                展开高级拆分筛选 (接收团队/操作人/划拨时间等) <ChevronDown size={14} />
              </>
            )}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Search size={14} />
              查询
            </button>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* ──── Table Container & Action Bar ──── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        {/* 列表上方操作栏 (移除顶部描述Banner，按钮置于列表正上方) */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <ArrowRightLeft size={18} className="text-primary-500" />
            {category}划拨明细记录列表
          </div>

          <button
            onClick={() => showToast(`已成功导出 ${category}划拨明细记录 Excel 表格！`, 'info')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download size={14} />
            导出划拨记录
          </button>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              {category === '软件' ? (
                /* 软件划拨记录表格列: 基于最新软件列表调整优化 */
                <tr>
                  <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">划拨单号</th>
                  <th className="p-3.5 whitespace-nowrap">划拨类型</th>
                  <th className="p-3.5 whitespace-nowrap">设备分类</th>
                  <th className="p-3.5 whitespace-nowrap">软件名称</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">产品编号</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">划拨数量</th>
                  <th className="p-3.5 whitespace-nowrap">接收方</th>
                  <th className="p-3.5 whitespace-nowrap">操作人</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">划拨时间</th>
                  <th className="p-3.5 text-right whitespace-nowrap">操作</th>
                </tr>
              ) : (
                /* 设备 / 硬件划拨记录表格列 */
                <tr>
                  <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">划拨单号</th>
                  <th className="p-3.5 whitespace-nowrap">划拨类型</th>
                  <th className="p-3.5 whitespace-nowrap">设备分类</th>
                  <th className="p-3.5 whitespace-nowrap">{category === '硬件' ? '硬件类型' : '设备类型'}</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">划拨 SN 号段范围</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">划拨数量</th>
                  <th className="p-3.5 whitespace-nowrap">接收方</th>
                  <th className="p-3.5 whitespace-nowrap">操作人</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">划拨时间</th>
                  <th className="p-3.5 text-right whitespace-nowrap">操作</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedList.length > 0 ? (
                paginatedList.map((r, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  const isDown = r.transferType === '下拨';

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.id}</td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            isDown
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                              : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                          }`}
                        >
                          {r.transferType}
                        </span>
                      </td>

                      {category === '软件' ? (
                        /* 软件划拨专属单元格 */
                        <>
                          <td className="p-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap">{getDeviceCategory(r.productName) || '慧徕店收银（餐饮）'}</td>
                          <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.productName || '—'}</td>
                          <td className="p-3.5 font-mono font-semibold text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                            {r.productCode || 'SOFT-PROD-8801'}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-primary-600 whitespace-nowrap">{r.count} 套</td>
                        </>
                      ) : (
                        /* 设备/硬件单元格 (智能展示多号段摘要) */
                        <>
                          <td className="p-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                            {getDeviceCategory(category === '硬件' ? r.productName : r.deviceType) || '—'}
                          </td>
                          <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                            {category === '硬件' ? r.productName || '—' : r.deviceType || '—'}
                          </td>
                          <td className="p-3.5 font-mono text-slate-600 dark:text-zinc-300 max-w-xs">
                            {r.segments && r.segments.length > 1 ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-slate-800 dark:text-zinc-200">
                                  {r.segments.map((s) => (s.startSn === s.endSn ? s.startSn : `${s.startSn}~${s.endSn}`)).slice(0, 2).join(', ')}
                                  {r.segments.length > 2 ? '...' : ''}
                                </span>
                                <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold rounded-md shrink-0">
                                  共 {r.segments.length} 段
                                </span>
                              </div>
                            ) : (
                              <span className="font-semibold text-slate-700 dark:text-zinc-300">
                                {formatTransferSegments(r)}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.count} 台</td>
                        </>
                      )}

                      <td className="p-3.5 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">{r.receiver}</td>
                      <td className="p-3.5 font-medium whitespace-nowrap">{r.operator}</td>
                      <td className="p-3.5 font-mono text-slate-400 whitespace-nowrap">{r.transferTime}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenDetailModal(r)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye size={12} />
                          详情
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-slate-400 italic">
                    暂无符合条件的{category}划拨记录数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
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

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL: 划拨记录逐条明细列表 Modal (Material Design 3 风格) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-5xl w-full p-6 space-y-5 text-xs max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-primary-500/10 text-primary-600 rounded-xl">
                  {category === '软件' ? <FileSpreadsheet size={18} /> : category === '硬件' ? <HardDrive size={18} /> : <Box size={18} />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {category}划拨单明细清单
                    </h3>
                    <span className="font-mono font-bold text-slate-500 text-xs">
                      #{detailModalItem.id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        detailModalItem.transferType === '下拨'
                          ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                          : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                      }`}
                    >
                      {detailModalItem.transferType}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    展示当前划拨单关联的全部设备 / 硬件逐台 SN 序列号或软件逐套明细列表
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition-colors p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Top Summary Banner Cards (MD3 4-Grid Layout) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">划拨单号 & 类型</span>
                <div className="font-mono font-bold text-slate-900 dark:text-white text-xs">{detailModalItem.id}</div>
                <div className="text-[11px] font-semibold text-primary-600">方向: {detailModalItem.transferType}</div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">
                  {category === '软件' ? '软件产品信息' : category === '硬件' ? '硬件产品信息' : '设备类型信息'}
                </span>
                <div className="font-bold text-slate-900 dark:text-white truncate">
                  {category === '软件'
                    ? detailModalItem.productName || '—'
                    : category === '硬件'
                    ? detailModalItem.productName || '—'
                    : detailModalItem.deviceType || '—'}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  {detailModalItem.productCode || (category === '软件' ? 'SOFT-PROD-8801' : 'HW-PROD-BATCH')}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">划拨数量与号段</span>
                <div className="font-mono font-bold text-emerald-600 text-sm">
                  {detailModalItem.count} {category === '软件' ? '套' : '台'}
                </div>
                <div className="font-mono text-[10px] text-slate-400 truncate" title={formatTransferSegments(detailModalItem)}>
                  {category === '软件'
                    ? `共计 ${generatedDetailItems.length} 套授权`
                    : formatTransferSegments(detailModalItem)}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">接收方 & 经办人</span>
                <div className="font-bold text-slate-900 dark:text-white truncate">{detailModalItem.receiver}</div>
                <div className="text-[11px] text-slate-500">
                  {detailModalItem.operator} · <span className="font-mono">{detailModalItem.transferTime}</span>
                </div>
              </div>
            </div>

            {/* List Toolbar (Title, Search & Export) */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
              <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-2">
                <Layers size={14} className="text-primary-500" />
                <span>划拨明细条目清单</span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-full font-bold text-[10px]">
                  共 {generatedDetailItems.length} 条明细
                </span>
                {detailSearchQuery && (
                  <span className="text-slate-400 text-[10px]">
                    (筛选结果: {filteredDetailItems.length} 条)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={detailSearchQuery}
                    onChange={(e) => {
                      setDetailSearchQuery(e.target.value);
                      setDetailCurrentPage(1);
                    }}
                    placeholder={category === '软件' ? '搜索软件名称/编号...' : '搜索SN序列号/产品名称...'}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-[11px]"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportSingleTransferDetail}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer transition-colors text-[11px] shrink-0"
                >
                  <Download size={13} />
                  <span>导出明细 (.xlsx)</span>
                </button>
              </div>
            </div>

            {/* List Table Container */}
            <div className="border border-slate-200 dark:border-zinc-700 rounded-2xl overflow-hidden shadow-2xs max-h-72 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700 sticky top-0 z-10">
                  {category === '软件' ? (
                    <tr>
                      <th className="p-2.5 text-center w-12 font-mono">序号</th>
                      <th className="p-2.5">软件产品名称</th>
                      <th className="p-2.5 font-mono">软件产品编号</th>
                      <th className="p-2.5 text-center">划拨方向</th>
                      <th className="p-2.5">设备分类</th>
                      <th className="p-2.5">接收团队账号</th>
                      <th className="p-2.5">经办人</th>
                      <th className="p-2.5 font-mono">划拨生效时间</th>
                      <th className="p-2.5 text-center">流转状态</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="p-2.5 text-center w-12 font-mono">序号</th>
                      {category === '设备' && <th className="p-2.5">设备分类</th>}
                      <th className="p-2.5">{category === '设备' ? '设备类型名称' : '硬件产品名称'}</th>
                      <th className="p-2.5 font-mono">产品编号</th>
                      <th className="p-2.5 font-mono">设备唯一SN序列号</th>
                      <th className="p-2.5 text-center">划拨方向</th>
                      {category === '硬件' && <th className="p-2.5">设备分类</th>}
                      <th className="p-2.5">接收团队账号</th>
                      <th className="p-2.5">经办人</th>
                      <th className="p-2.5 font-mono">划拨生效时间</th>
                      <th className="p-2.5 text-center">流转状态</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {paginatedDetailItems.length > 0 ? (
                    paginatedDetailItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                        <td className="p-2.5 text-center font-mono text-slate-400">{item.index}</td>
                        {category === '设备' && (
                          <td className="p-2.5 text-slate-600 dark:text-zinc-400">{getDeviceCategory(item.name) || '—'}</td>
                        )}
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white">{item.name}</td>
                        <td className="p-2.5 font-mono text-slate-600 dark:text-zinc-300">{item.code}</td>
                        {category !== '软件' && (
                          <td className="p-2.5 font-mono font-bold text-primary-600 dark:text-primary-400">
                            {item.sn}
                          </td>
                        )}
                        <td className="p-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                              item.transferType === '下拨'
                                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                            }`}
                          >
                            {item.transferType}
                          </span>
                        </td>
                        {category !== '设备' && (
                          <td className="p-2.5 text-slate-600 dark:text-zinc-400">
                            {category === '软件' ? getDeviceCategory(item.name) || '慧徕店收银（餐饮）' : getDeviceCategory(item.name) || '—'}
                          </td>
                        )}
                        <td className="p-2.5 font-medium text-slate-800 dark:text-zinc-200">{item.receiver}</td>
                        <td className="p-2.5 text-slate-600 dark:text-zinc-400">{item.operator}</td>
                        <td className="p-2.5 font-mono text-[10px] text-slate-400">{item.transferTime}</td>
                        <td className="p-2.5 text-center">
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-semibold rounded-full">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-slate-400 italic">
                        未匹配到相关划拨明细条目
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Detail Pagination Bar */}
            {filteredDetailItems.length > detailPageSize && (
              <div className="pt-2">
                <Pagination
                  currentPage={detailCurrentPage}
                  pageSize={detailPageSize}
                  totalItems={filteredDetailItems.length}
                  onPageChange={setDetailCurrentPage}
                  onPageSizeChange={(size) => {
                    setDetailPageSize(size);
                    setDetailCurrentPage(1);
                  }}
                />
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
              <div className="text-slate-500 text-[11px]">
                当前划拨单包含 <strong className="text-slate-800 dark:text-zinc-200">{generatedDetailItems.length}</strong> 条明细条目，状态已生效归档
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportSingleTransferDetail}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Download size={14} />
                  <span>导出明细清单</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModalItem(null)}
                  className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
