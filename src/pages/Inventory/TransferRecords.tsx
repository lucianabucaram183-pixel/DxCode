import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInventoryStore, TransferRecordItem, DeviceType } from '../../store/useInventoryStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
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
  Layers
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

const DEVICE_TYPES: DeviceType[] = [
  '碰一下云音箱',
  '华智融云音响',
  '纯码牌',
  '扫码王',
  '碰一下',
  '插件',
  '18码牌',
  '碰码牌'
];

const HARDWARE_TYPES = [
  '无线热敏云打印机',
  'AI 智能蓝牙枪型扫码器',
  'AI 智能云开电子钱箱',
  '商用双向高清客显副屏',
  '全自动条码重力电子秤',
];

export default function TransferRecords({ category = '设备' }: TransferRecordsProps) {
  const { transferRecords } = useInventoryStore();
  const [searchParams] = useSearchParams();

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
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

  // Detail Modal State
  const [detailModalItem, setDetailModalItem] = useState<TransferRecordItem | null>(null);

  const handleResetFilters = () => {
    setFilterTransferId('');
    setFilterTransferType('all');
    setFilterReceiver('all');
    setFilterOperator('');
    setFilterSoftwareName('');
    setFilterProductCode('');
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

      // 分类专属单字段筛选
      if (category === '软件') {
        // 软件名称 (单字段)
        if (filterSoftwareName && (!r.productName || !r.productName.toLowerCase().includes(filterSoftwareName.toLowerCase()))) {
          return false;
        }
        // 软件产品编号 (单字段)
        if (filterProductCode && (!r.productCode || !r.productCode.toLowerCase().includes(filterProductCode.toLowerCase()))) {
          return false;
        }
      }

      if (category === '设备') {
        // 设备类型 (单字段)
        if (filterDeviceType !== 'all' && r.deviceType !== filterDeviceType) {
          return false;
        }
        // 起始 SN (单字段)
        if (filterStartSn && (!r.startSn || !r.startSn.toLowerCase().includes(filterStartSn.toLowerCase()))) {
          return false;
        }
        // 终止 SN (单字段)
        if (filterEndSn && (!r.endSn || !r.endSn.toLowerCase().includes(filterEndSn.toLowerCase()))) {
          return false;
        }
      }

      if (category === '硬件') {
        // 硬件类型 (单字段)
        if (filterHardwareType !== 'all' && r.productName !== filterHardwareType) {
          return false;
        }
        // 起始 SN (单字段)
        if (filterStartSn && (!r.startSn || !r.startSn.toLowerCase().includes(filterStartSn.toLowerCase()))) {
          return false;
        }
        // 终止 SN (单字段)
        if (filterEndSn && (!r.endSn || !r.endSn.toLowerCase().includes(filterEndSn.toLowerCase()))) {
          return false;
        }
      }

      // 划拨时间范围 (单字段)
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
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">设备类型</label>
                <M3Select
                  value={filterDeviceType}
                  onChange={(val) => {
                    setFilterDeviceType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备类型' },
                    ...DEVICE_TYPES.map((t) => ({ value: t, label: t })),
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
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">硬件类型</label>
                <M3Select
                  value={filterHardwareType}
                  onChange={(val) => {
                    setFilterHardwareType(val);
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部硬件类型' },
                    ...HARDWARE_TYPES.map((t) => ({ value: t, label: t })),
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
                  <th className="p-3.5 whitespace-nowrap">设备类型</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">起始SN</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">终止SN</th>
                  <th className="p-3.5 whitespace-nowrap">划拨数量</th>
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
                          <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.productName || '—'}</td>
                          <td className="p-3.5 font-mono font-semibold text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                            {r.productCode || 'SOFT-PROD-8801'}
                          </td>
                          <td className="p-3.5 font-mono font-bold text-primary-600 whitespace-nowrap">{r.count} 套</td>
                        </>
                      ) : (
                        /* 设备/硬件单元格 */
                        <>
                          <td className="p-3.5 font-medium whitespace-nowrap">{r.deviceType || '—'}</td>
                          <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.startSn || '—'}</td>
                          <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.endSn || '—'}</td>
                          <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.count} 台</td>
                        </>
                      )}

                      <td className="p-3.5 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">{r.receiver}</td>
                      <td className="p-3.5 font-medium whitespace-nowrap">{r.operator}</td>
                      <td className="p-3.5 font-mono text-slate-400 whitespace-nowrap">{r.transferTime}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setDetailModalItem(r)}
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
                  <td colSpan={10} className="p-8 text-center text-slate-400 italic">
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
      {/* MODAL: 划拨记录详情 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ArrowRightLeft size={18} className="text-primary-500" />
                {category}划拨明细详情
              </h3>
              <button
                onClick={() => setDetailModalItem(null)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200 dark:border-zinc-700 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">{detailModalItem.id}</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold border text-xs ${
                    detailModalItem.transferType === '下拨'
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                      : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                  }`}
                >
                  {detailModalItem.transferType}
                </span>
              </div>

              {category === '软件' ? (
                <div className="space-y-1.5 pt-1 border-t border-slate-200/60 dark:border-zinc-700/60">
                  <div>软件名称: <span className="font-bold text-slate-900 dark:text-white">{detailModalItem.productName || '—'}</span></div>
                  <div>产品编号: <span className="font-mono font-bold text-primary-600">{detailModalItem.productCode || 'SOFT-PROD-8801'}</span></div>
                  <div>划拨数量: <span className="font-mono font-bold text-emerald-600">{detailModalItem.count} 套</span></div>
                </div>
              ) : (
                <div className="space-y-1.5 pt-1 border-t border-slate-200/60 dark:border-zinc-700/60">
                  <div>设备类型: <span className="font-bold text-slate-900 dark:text-white">{detailModalItem.deviceType || '—'}</span></div>
                  <div>起始SN: <span className="font-mono text-slate-600">{detailModalItem.startSn || '—'}</span></div>
                  <div>终止SN: <span className="font-mono text-slate-600">{detailModalItem.endSn || '—'}</span></div>
                  <div>划拨数量: <span className="font-mono font-bold text-emerald-600">{detailModalItem.count} 台</span></div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/60 dark:border-zinc-700/60 space-y-1 text-slate-600 dark:text-zinc-300">
                <div>接收团队 / 接收方: <span className="font-semibold text-slate-900 dark:text-white">{detailModalItem.receiver}</span></div>
                <div>操作人: <span className="font-semibold">{detailModalItem.operator}</span></div>
                <div>划拨时间: <span className="font-mono">{detailModalItem.transferTime}</span></div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold shadow-xs hover:bg-primary-600 transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
