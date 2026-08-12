import React, { useState, useMemo } from 'react';
import { useInventoryStore, InboundAuditItem } from '../../store/useInventoryStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import {
  Search,
  RotateCcw,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  ClipboardCheck,
  FileCheck
} from 'lucide-react';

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
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterAuditor, setFilterAuditor] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [auditModalItem, setAuditModalItem] = useState<InboundAuditItem | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<InboundAuditItem | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [modalError, setModalError] = useState('');

  const handleResetFilters = () => {
    setFilterSubmitter('');
    setFilterProductType('all');
    setFilterStatus('all');
    setFilterAuditor('');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  const filteredAudits = useMemo(() => {
    return inboundAudits.filter((a) => {
      if (filterSubmitter && !a.submitter.toLowerCase().includes(filterSubmitter.toLowerCase())) return false;
      if (filterProductType !== 'all' && a.productType !== filterProductType) return false;
      if (filterStatus !== 'all' && a.status !== filterStatus) return false;
      if (filterAuditor && !(a.auditor || '').toLowerCase().includes(filterAuditor.toLowerCase())) return false;
      if (dateRange.startDate && a.inboundDate < dateRange.startDate) return false;
      if (dateRange.endDate && a.inboundDate > dateRange.endDate) return false;

      return true;
    });
  }, [inboundAudits, filterSubmitter, filterProductType, filterStatus, filterAuditor, dateRange]);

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
                          onClick={() => setDetailModalItem(a)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px]"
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

      {/* Detail Modal */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 text-xs animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">入库审核单据明细 [{detailModalItem.id}]</h3>
              <button onClick={() => setDetailModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-xl">
              <div><span className="text-slate-400">单号：</span><span className="font-mono font-bold">{detailModalItem.id}</span></div>
              <div><span className="text-slate-400">类型：</span><span className="font-bold">{detailModalItem.productType}</span></div>
              <div><span className="text-slate-400">名称：</span><span className="font-bold text-primary-600">{detailModalItem.productName}</span></div>
              <div><span className="text-slate-400">数量：</span><span className="font-mono font-bold text-emerald-600">{detailModalItem.inboundCount}</span></div>
              <div><span className="text-slate-400">入库日期：</span><span className="font-mono">{detailModalItem.inboundDate}</span></div>
              <div><span className="text-slate-400">申请人：</span><span>{detailModalItem.submitter}</span></div>
              <div><span className="text-slate-400">状态：</span><span className="font-bold">{detailModalItem.status}</span></div>
              <div><span className="text-slate-400">审核人：</span><span>{detailModalItem.auditor || '—'}</span></div>
            </div>

            {detailModalItem.rejectReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl space-y-1">
                <div className="font-bold">驳回说明：</div>
                <div>{detailModalItem.rejectReason}</div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button onClick={() => setDetailModalItem(null)} className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-xl font-semibold">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
