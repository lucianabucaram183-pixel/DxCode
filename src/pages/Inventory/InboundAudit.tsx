import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { useInventoryStore, InboundAuditItem, generateHardwareBindCode } from '../../store/useInventoryStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORY_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';
import {
  Search,
  RotateCcw,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  ClipboardCheck,
  FileCheck,
  Layers,
  Box,
  HardDrive,
  FileSpreadsheet
} from 'lucide-react';

export interface InboundDetailRow {
  id: string;
  index: number;
  name: string; // 软件名称 / 硬件名称 / 设备名称
  code?: string; // 软件编号
  sn?: string; // 硬件SN / 设备SN
  bindCode?: string; // 硬件绑定码（仅哆鑫宝-大趋云打印机有值）
  codeCardId?: string; // 码牌Id
  simCardNo?: string; // 流量卡号
}

const AUDIT_STATUS_MAP = {
  待审核: { color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  审核通过: { color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  审核驳回: { color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

export default function InboundAudit() {
  const { inboundAudits, approveInboundAudit, rejectInboundAudit } = useInventoryStore();

  // Toast
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Filters
  const [filterSubmitter, setFilterSubmitter] = useState('');
  const [filterProductType, setFilterProductType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('全部');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterAuditor, setFilterAuditor] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Detail Modal State & Search
  const [auditModalItem, setAuditModalItem] = useState<InboundAuditItem | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<InboundAuditItem | null>(null);
  const [detailSearchQuery, setDetailSearchQuery] = useState('');
  const [detailCurrentPage, setDetailCurrentPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(10);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [modalError, setModalError] = useState('');

  const handleOpenDetailModal = (record: InboundAuditItem) => {
    setDetailModalItem(record);
    setDetailSearchQuery('');
    setDetailCurrentPage(1);
  };

  const handleResetFilters = () => {
    setFilterSubmitter('');
    setFilterProductType('all');
    setFilterCategory('全部');
    setFilterStatus('all');
    setFilterAuditor('');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  const filteredAudits = useMemo(() => {
    return inboundAudits.filter((a) => {
      if (filterSubmitter && !a.submitter.toLowerCase().includes(filterSubmitter.toLowerCase())) return false;
      if (filterProductType !== 'all' && a.productType !== filterProductType) return false;
      if (filterCategory !== '全部' && getDeviceCategory(a.productName) !== filterCategory) return false;
      if (filterStatus !== 'all' && a.status !== filterStatus) return false;
      if (filterAuditor && !(a.auditor || '').toLowerCase().includes(filterAuditor.toLowerCase())) return false;
      if (dateRange.startDate && a.inboundDate < dateRange.startDate) return false;
      if (dateRange.endDate && a.inboundDate > dateRange.endDate) return false;

      return true;
    });
  }, [inboundAudits, filterSubmitter, filterProductType, filterCategory, filterStatus, filterAuditor, dateRange]);

  const paginatedAudits = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAudits.slice(start, start + pageSize);
  }, [filteredAudits, currentPage, pageSize]);

  // ──── 需求 2: 导出审核记录 Excel 表格功能 ────
  const handleExportAuditRecords = () => {
    const headers = [
      '序号',
      '入库单号',
      '产品类型',
      '产品子类',
      '入库日期',
      '入库数量',
      '产品名称',
      '产品型号',
      '入库人',
      '审核状态',
      '审核人',
      '审核时间',
      '驳回原因',
    ];
    const rows = filteredAudits.map((a, idx) => [
      idx + 1,
      a.id,
      a.productType,
      getDeviceCategory(a.productName) || '—',
      a.inboundDate,
      a.inboundCount,
      a.productName,
      a.productModel,
      a.submitter,
      a.status,
      a.auditor || '—',
      a.auditTime || '—',
      a.rejectReason || '—',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join(
        '\n'
      );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `入库审核记录表_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast('入库审核记录导出成功！', 'info');
  };

  // Handle Approve
  const handleApprove = () => {
    if (!auditModalItem) return;
    const operator = localStorage.getItem('user_name') || '财务审核员';
    approveInboundAudit(auditModalItem.id, operator);
    showToast(`入库单号 [${auditModalItem.id}] 已成功审核通过，库存已自动增加！`, 'success');
    setAuditModalItem(null);
  };

  // Handle Reject
  const handleReject = () => {
    if (!auditModalItem) return;
    if (!rejectReasonInput.trim()) {
      setModalError('【必须】填写入库审核驳回原因！');
      return;
    }
    const operator = localStorage.getItem('user_name') || '财务审核员';
    rejectInboundAudit(auditModalItem.id, operator, rejectReasonInput.trim());
    showToast(`入库单号 [${auditModalItem.id}] 已执行审核驳回。`, 'info');
    setAuditModalItem(null);
  };

  // 生成入库逐条明细数据列表
  const generatedDetailItems = useMemo<InboundDetailRow[]>(() => {
    if (!detailModalItem) return [];
    const count = detailModalItem.inboundCount || 10;
    const items: InboundDetailRow[] = [];
    const isSoft = detailModalItem.productType === '软件';
    const isHard = detailModalItem.productType === '硬件';

    if (isSoft) {
      // 1. 软件：软件名称、软件编号
      for (let i = 1; i <= count; i++) {
        const pad = i.toString().padStart(3, '0');
        const defaultCode = detailModalItem.productModel || `SW-PROD-${pad}`;
        const code = defaultCode.startsWith('DX-MODEL') ? `SOFT-CODE-88${pad}` : defaultCode;
        items.push({
          id: `INB-SOFT-${detailModalItem.id}-${i}`,
          index: i,
          name: detailModalItem.productName || '智能软件系统',
          code: code,
        });
      }
    } else if (isHard) {
      // 2. 硬件：硬件名称、硬件SN、绑定码、流量卡号（绑定码仅华智融云打印机NOP701有值）
      for (let i = 1; i <= count; i++) {
        const padNum = (77000 + i).toString();
        const hwName = detailModalItem.productName || '智能硬件外设';
        items.push({
          id: `INB-HW-${detailModalItem.id}-${i}`,
          index: i,
          name: hwName,
          sn: `SN-HW-${padNum}`,
          bindCode:
            hwName === '华智融云打印机NOP701'
              ? generateHardwareBindCode(77000 + i)
              : undefined,
          simCardNo: `8986040120268${i.toString().padStart(4, '0')}`,
        });
      }
    } else {
      // 3. 设备：设备名称、设备SN、码牌Id、流量卡号
      for (let i = 1; i <= count; i++) {
        const padNum = (88000 + i).toString();
        items.push({
          id: `INB-DEV-${detailModalItem.id}-${i}`,
          index: i,
          name: detailModalItem.productName || '碰一下云音箱',
          sn: `SN-POS-${padNum}`,
          codeCardId: `QR-CARD-${99000 + i}`,
          simCardNo: `8986040120268${i.toString().padStart(4, '0')}`,
        });
      }
    }
    return items;
  }, [detailModalItem]);

  const filteredDetailItems = useMemo(() => {
    if (!detailSearchQuery.trim()) return generatedDetailItems;
    const q = detailSearchQuery.trim().toLowerCase();
    return generatedDetailItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.code && item.code.toLowerCase().includes(q)) ||
        (item.sn && item.sn.toLowerCase().includes(q)) ||
        (item.bindCode && item.bindCode.toLowerCase().includes(q)) ||
        (item.codeCardId && item.codeCardId.toLowerCase().includes(q)) ||
        (item.simCardNo && item.simCardNo.toLowerCase().includes(q))
    );
  }, [generatedDetailItems, detailSearchQuery]);

  const paginatedDetailItems = useMemo(() => {
    const start = (detailCurrentPage - 1) * detailPageSize;
    return filteredDetailItems.slice(start, start + detailPageSize);
  }, [filteredDetailItems, detailCurrentPage, detailPageSize]);

  // 导出单笔入库单明细表格 (.xlsx)
  const handleExportSingleInboundDetail = () => {
    if (!detailModalItem || generatedDetailItems.length === 0) return;

    let headers: string[] = [];
    let rows: any[][] = [];

    if (detailModalItem.productType === '软件') {
      headers = ['序号', '软件名称', '软件编号'];
      rows = generatedDetailItems.map((item) => [item.index, item.name, item.code || '—']);
    } else if (detailModalItem.productType === '硬件') {
      headers = ['序号', '硬件名称', '硬件SN', '绑定码', '流量卡号'];
      rows = generatedDetailItems.map((item) => [
        item.index,
        item.name,
        item.sn || '—',
        item.bindCode || '—',
        item.simCardNo || '—',
      ]);
    } else {
      headers = ['序号', '设备名称', '设备SN', '码牌Id', '流量卡号'];
      rows = generatedDetailItems.map((item) => [
        item.index,
        item.name,
        item.sn || '—',
        item.codeCardId || '—',
        item.simCardNo || '—',
      ]);
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${detailModalItem.productType}入库明细`);
    XLSX.writeFile(
      wb,
      `${detailModalItem.productType}入库明细表_${detailModalItem.id}_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
    showToast(`已成功导出【${detailModalItem.id}】共 ${generatedDetailItems.length} 条入库明细！`, 'success');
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
                ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/80 dark:border-amber-800 dark:text-amber-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* ──── 需求 1: 筛选区域选择项UI风格使用 M3，纯净 Label 名称 ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库人</label>
            <input
              type="text"
              value={filterSubmitter}
              onChange={(e) => setFilterSubmitter(e.target.value)}
              placeholder="搜索入库申请人"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品类型</label>
            <M3Select
              value={filterProductType}
              onChange={setFilterProductType}
              options={[
                { value: 'all', label: '全部产品类型' },
                { value: '收款设备', label: '收款设备' },
                { value: '软件', label: '软件' },
                { value: '硬件', label: '硬件' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品子类</label>
            <M3Select
              value={filterCategory}
              onChange={setFilterCategory}
              options={DEVICE_CATEGORY_OPTIONS}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核状态</label>
            <M3Select
              value={filterStatus}
              onChange={setFilterStatus}
              options={[
                { value: 'all', label: '全部审核状态' },
                { value: '待审核', label: '待审核' },
                { value: '审核通过', label: '审核通过' },
                { value: '审核驳回', label: '审核驳回' },
              ]}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核人</label>
            <input
              type="text"
              value={filterAuditor}
              onChange={(e) => setFilterAuditor(e.target.value)}
              placeholder="搜索审核人"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库日期范围</label>
            <DateRangePicker
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onChange={(s, e) => setDateRange({ startDate: s, endDate: e })}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button onClick={() => setCurrentPage(1)} className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Search size={14} /> 筛选
          </button>
          <button onClick={handleResetFilters} className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer">
            <RotateCcw size={14} /> 重置
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        {/* Table Action Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <ClipboardCheck size={18} className="text-primary-500" />
            入库审核明细列表
          </div>

          {/* ──── 需求 2: 导出审核记录按钮（可导出 Excel/CSV 表格） ──── */}
          <button
            onClick={handleExportAuditRecords}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Download size={14} />
            导出审核记录
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                <th className="p-3.5 font-mono whitespace-nowrap">入库单号</th>
                <th className="p-3.5 whitespace-nowrap">产品类型</th>
                <th className="p-3.5 whitespace-nowrap">产品子类</th>
                <th className="p-3.5 whitespace-nowrap">入库日期</th>
                <th className="p-3.5 whitespace-nowrap">入库数量</th>
                <th className="p-3.5 whitespace-nowrap">产品名称</th>
                <th className="p-3.5 whitespace-nowrap">产品型号</th>
                <th className="p-3.5 whitespace-nowrap">入库人</th>
                <th className="p-3.5 whitespace-nowrap">审核状态</th>
                <th className="p-3.5 whitespace-nowrap">审核人</th>
                <th className="p-3.5 whitespace-nowrap">审核时间</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedAudits.map((a, index) => {
                const seq = (currentPage - 1) * pageSize + index + 1;
                const isPending = a.status === '待审核';

                return (
                  <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{a.id}</td>
                    <td className="p-3.5 font-semibold text-primary-600">{a.productType}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-500/10 text-primary-600 border border-primary-500/20 font-semibold whitespace-nowrap">
                        {getDeviceCategory(a.productName) || '—'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400 font-mono">{a.inboundDate}</td>
                    <td className="p-3.5 font-mono font-bold text-emerald-600">{a.inboundCount}</td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">{a.productName}</td>
                    <td className="p-3.5 font-mono text-slate-500">{a.productModel}</td>
                    <td className="p-3.5 font-medium">{a.submitter}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold border ${AUDIT_STATUS_MAP[a.status].color}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-slate-800 dark:text-zinc-200">{a.auditor || '—'}</td>
                    <td className="p-3.5 text-slate-400 font-mono">{a.auditTime || '—'}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetailModal(a)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px] cursor-pointer"
                        >
                          查看明细
                        </button>
                        {isPending && (
                          <button
                            onClick={() => {
                              setAuditModalItem(a);
                              setRejectReasonInput('');
                              setModalError('');
                            }}
                            className="px-3 py-1 bg-primary-500 hover:bg-primary-600 text-white rounded-md font-semibold text-[11px] shadow-xs cursor-pointer"
                          >
                            审核
                          </button>
                        )}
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
            totalItems={filteredAudits.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Audit Operational Modal */}
      {auditModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">入库单审核操作 [{auditModalItem.id}]</h3>
              <button onClick={() => setAuditModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-1.5">
              <div><span className="text-slate-400">产品类型：</span><span className="font-bold">{auditModalItem.productType}</span></div>
              <div><span className="text-slate-400">产品子类：</span><span className="font-bold text-primary-600">{getDeviceCategory(auditModalItem.productName) || '—'}</span></div>
              <div><span className="text-slate-400">产品名称：</span><span className="font-bold text-primary-600">{auditModalItem.productName}</span></div>
              <div><span className="text-slate-400">入库套/台数：</span><span className="font-mono font-bold text-emerald-600">{auditModalItem.inboundCount}</span></div>
              <div><span className="text-slate-400">入库申请人：</span><span className="font-medium">{auditModalItem.submitter}</span></div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-slate-700 dark:text-zinc-300">审核驳回原因 (仅在驳回时必填)</label>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => {
                  setRejectReasonInput(e.target.value);
                  setModalError('');
                }}
                placeholder="若选择驳回，请明确说明驳回原因..."
                className="w-full p-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
              {modalError && <div className="text-rose-600 font-bold text-[11px]">{modalError}</div>}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={handleReject}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
              >
                审核驳回
              </button>
              <button
                onClick={handleApprove}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
              >
                审核通过
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL: 入库审核单据明细表格 (Material Design 3 风格) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-5 text-xs max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-primary-500/10 text-primary-600 rounded-xl">
                  {detailModalItem.productType === '软件' ? (
                    <FileSpreadsheet size={18} />
                  ) : detailModalItem.productType === '硬件' ? (
                    <HardDrive size={18} />
                  ) : (
                    <Box size={18} />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {detailModalItem.productType}入库明细清单
                    </h3>
                    <span className="font-mono font-bold text-slate-500 text-xs">
                      #{detailModalItem.id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                        AUDIT_STATUS_MAP[detailModalItem.status].color
                      }`}
                    >
                      {detailModalItem.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    展示当前入库单关联的全部
                    {detailModalItem.productType === '软件'
                      ? '软件名称及软件编号'
                      : detailModalItem.productType === '硬件'
                      ? '硬件名称、硬件SN序列号及流量卡号'
                      : '设备名称、设备SN、码牌Id及流量卡号'}
                    明细表格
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
                <span className="text-slate-400 text-[11px]">入库单号 & 类型</span>
                <div className="font-mono font-bold text-slate-900 dark:text-white text-xs">{detailModalItem.id}</div>
                <div className="text-[11px] font-semibold text-primary-600">
                  类型: {detailModalItem.productType} · 分类: {getDeviceCategory(detailModalItem.productName) || '—'}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">产品名称与型号</span>
                <div className="font-bold text-slate-900 dark:text-white truncate">{detailModalItem.productName}</div>
                <div className="font-mono text-[11px] text-slate-500">{detailModalItem.productModel}</div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">入库数量 & 申请人</span>
                <div className="font-mono font-bold text-emerald-600 text-sm">
                  {detailModalItem.inboundCount} {detailModalItem.productType === '软件' ? '套' : '台'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {detailModalItem.submitter} · <span className="font-mono">{detailModalItem.inboundDate}</span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/70 dark:border-zinc-700/60 space-y-1">
                <span className="text-slate-400 text-[11px]">审核人</span>
                <div className="font-bold text-slate-900 dark:text-white truncate">
                  {detailModalItem.auditor || '待财务审核'}
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  {detailModalItem.auditTime || '尚未完成审核'}
                </div>
              </div>
            </div>

            {/* 驳回说明 Alert (若被驳回) */}
            {detailModalItem.rejectReason && (
              <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 rounded-2xl flex items-start gap-2.5">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">审核驳回原因说明：</div>
                  <div className="text-[11px]">{detailModalItem.rejectReason}</div>
                </div>
              </div>
            )}

            {/* List Toolbar (Title & Search) */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
              <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-2">
                <Layers size={14} className="text-primary-500" />
                <span>入库明细清单表格</span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded-full font-bold text-[10px]">
                  共 {generatedDetailItems.length} 条明细
                </span>
                {detailSearchQuery && (
                  <span className="text-slate-400 text-[10px]">
                    (筛选结果: {filteredDetailItems.length} 条)
                  </span>
                )}
              </div>

              <div className="relative w-full sm:w-72">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={detailSearchQuery}
                  onChange={(e) => {
                    setDetailSearchQuery(e.target.value);
                    setDetailCurrentPage(1);
                  }}
                  placeholder={
                    detailModalItem.productType === '软件'
                      ? '搜索软件名称/软件编号...'
                      : detailModalItem.productType === '硬件'
                      ? '搜索硬件名称/SN/流量卡号...'
                      : '搜索设备名称/SN/码牌Id/流量卡号...'
                  }
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-[11px]"
                />
              </div>
            </div>

            {/* List Table Container */}
            <div className="border border-slate-200 dark:border-zinc-700 rounded-2xl overflow-hidden shadow-2xs max-h-72 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-700 sticky top-0 z-10">
                  {detailModalItem.productType === '软件' ? (
                    /* 1. 软件：软件名称、软件编号 */
                    <tr>
                      <th className="p-2.5 text-center w-12 font-mono whitespace-nowrap">序号</th>
                      <th className="p-2.5 whitespace-nowrap">软件名称</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">软件编号</th>
                    </tr>
                  ) : detailModalItem.productType === '硬件' ? (
                    /* 2. 硬件：硬件名称、硬件SN、绑定码、流量卡号 */
                    <tr>
                      <th className="p-2.5 text-center w-12 font-mono whitespace-nowrap">序号</th>
                      <th className="p-2.5 whitespace-nowrap">硬件名称</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">硬件SN</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">绑定码</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">流量卡号</th>
                    </tr>
                  ) : (
                    /* 3. 设备：设备名称、设备SN、码牌Id、流量卡号 */
                    <tr>
                      <th className="p-2.5 text-center w-12 font-mono whitespace-nowrap">序号</th>
                      <th className="p-2.5 whitespace-nowrap">设备名称</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">设备SN</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">码牌Id</th>
                      <th className="p-2.5 font-mono whitespace-nowrap">流量卡号</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {paginatedDetailItems.length > 0 ? (
                    paginatedDetailItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                        <td className="p-2.5 text-center font-mono text-slate-400 whitespace-nowrap">{item.index}</td>
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{item.name}</td>
                        {detailModalItem.productType === '软件' ? (
                          <td className="p-2.5 font-mono text-primary-600 font-semibold whitespace-nowrap">{item.code}</td>
                        ) : detailModalItem.productType === '硬件' ? (
                          <>
                            <td className="p-2.5 font-mono font-bold text-primary-600 dark:text-primary-400 whitespace-nowrap">
                              {item.sn}
                            </td>
                            <td className="p-2.5 font-mono text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                              {item.bindCode || '—'}
                            </td>
                            <td className="p-2.5 font-mono text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                              {item.simCardNo}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="p-2.5 font-mono font-bold text-primary-600 dark:text-primary-400 whitespace-nowrap">
                              {item.sn}
                            </td>
                            <td className="p-2.5 font-mono text-emerald-600 font-semibold whitespace-nowrap">
                              {item.codeCardId}
                            </td>
                            <td className="p-2.5 font-mono text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                              {item.simCardNo}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 italic">
                        未匹配到相关入库明细条目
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
                当前入库单包含 <strong className="text-slate-800 dark:text-zinc-200">{generatedDetailItems.length}</strong> 条明细条目
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportSingleInboundDetail}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Download size={14} />
                  <span>导出明细清单</span>
                </button>
                {detailModalItem.status === '待审核' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailModalItem;
                      setDetailModalItem(null);
                      setAuditModalItem(target);
                      setRejectReasonInput('');
                      setModalError('');
                    }}
                    className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <ClipboardCheck size={14} />
                    <span>审核</span>
                  </button>
                )}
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
