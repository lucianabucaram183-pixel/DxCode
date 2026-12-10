import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  useProductArchiveStore,
  ProductAuditRecord,
  AuditOperationType,
  ProductMode,
  ProductType
} from '../../store/useProductArchiveStore';
import { useMenuStore } from '../../store/useMenuStore';
import { getDeviceCategory } from '../../constants/deviceCategories';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  Search,
  RotateCcw,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  ClipboardCheck,
  HelpCircle,
  ZoomIn,
  Eye,
  Building2,
  ChevronDown,
  Check
} from 'lucide-react';

const MODE_LABELS: Record<ProductMode, string> = {
  service_fee: '押金模式',
  sales: '售卖模式',
};

const TYPE_LABELS: Record<ProductType, string> = {
  software: '软件',
  hardware: '硬件',
  payment_device: '收款设备',
};

const OP_TYPE_LABELS: Record<AuditOperationType, { label: string; color: string }> = {
  add: { label: '新增', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  edit: { label: '编辑', color: 'bg-blue-500/10 text-blue-600 border-blue-500/20' },
  online: { label: '上架', color: 'bg-purple-500/10 text-purple-600 border-purple-500/20' },
  offline: { label: '下架', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  delete: { label: '删除', color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

// ──── 需求 2.3: Design 风格下拉选择框组件 ────
interface DesignSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}

const DesignSelect: React.FC<DesignSelectProps> = ({ value, onChange, options, placeholder }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative w-full text-xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 hover:border-primary-500/80 dark:hover:border-primary-500/80 rounded-xl transition-all outline-none focus:ring-2 focus:ring-primary-500/30 font-semibold text-slate-800 dark:text-zinc-200 shadow-2xs cursor-pointer"
      >
        <span className={selectedOption && selectedOption.value !== '' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400 font-normal'}>
          {selectedOption ? selectedOption.label : placeholder || '请选择'}
        </span>
        <ChevronDown size={15} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-primary-500' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 py-1">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex items-center justify-between px-3.5 py-2 cursor-pointer transition-colors hover:bg-primary-50 dark:hover:bg-primary-950/40 ${
                  isSelected ? 'bg-primary-50/80 dark:bg-primary-950/60 font-bold text-primary-600 dark:text-primary-400' : 'text-slate-700 dark:text-zinc-300'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check size={14} className="text-primary-500" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default function ProductAudit() {
  const { auditRecords, processAudit } = useProductArchiveStore();
  const { isVisible } = useMenuStore();

  const canDownload = isVisible('btn:product-audit:download');

  // Filter States
  const [filterName, setFilterName] = useState('');
  const [filterApplicant, setFilterApplicant] = useState('');
  const [filterAuditor, setFilterAuditor] = useState('');
  const [filterAuditStatus, setFilterAuditStatus] = useState<string>('');
  const [applyDateRange, setApplyDateRange] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });
  const [auditDateRange, setAuditDateRange] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Audit / Details Modal State
  const [auditModalItem, setAuditModalItem] = useState<ProductAuditRecord | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<ProductAuditRecord | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  const [auditRemark, setAuditRemark] = useState('');
  const [auditError, setAuditError] = useState('');

  const handleReset = () => {
    setFilterName('');
    setFilterApplicant('');
    setFilterAuditor('');
    setFilterAuditStatus('');
    setApplyDateRange({ startDate: '', endDate: '' });
    setAuditDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  const handleOpenAuditModal = (item: ProductAuditRecord) => {
    setAuditModalItem(item);
    setAuditRemark(item.remark || '');
    setAuditError('');
  };

  const handleApprove = () => {
    if (!auditModalItem) return;
    const auditor = localStorage.getItem('user_name') || '审核员';
    processAudit(auditModalItem.id, true, auditRemark.trim() || '审核通过', auditor);
    showToast(`编号【${auditModalItem.id}】审核已通过！产品状态更新。`, 'success');
    setAuditModalItem(null);
  };

  const handleReject = () => {
    if (!auditModalItem) return;
    if (!auditRemark.trim()) {
      setAuditError('【必须】输入审核驳回原因！');
      return;
    }
    const auditor = localStorage.getItem('user_name') || '审核员';
    processAudit(auditModalItem.id, false, auditRemark.trim(), auditor);
    showToast(`编号【${auditModalItem.id}】审核已驳回，原因已反馈至产品档案。`, 'info');
    setAuditModalItem(null);
  };

  // ──── 需求 2.2: 点击下载按钮生成下载 Excel 表格，表头与列表一致 ────
  const handleDownload = () => {
    if (filteredRecords.length === 0) {
      showToast('当前筛选结果下没有可导出的产品档案审核记录数据！', 'error');
      return;
    }

    const headers = [
      '序号',
      '审核记录编号',
      '申请操作类型',
      '申请人',
      '申请时间',
      '产品名称',
      '产品类型',
      '产品大类',
      '产品模式',
      '厂家',
      '审核状态',
      '审核人',
      '审核时间',
      '备注/驳回原因'
    ];

    const rows = filteredRecords.map((r, index) => {
      const pData = r.productData || {};
      const opLabel = OP_TYPE_LABELS[r.operationType]?.label || r.operationType;
      const typeLabel = pData.type ? TYPE_LABELS[pData.type] : '—';
      const categoryLabel = pData.category || getDeviceCategory(pData.name || r.productName) || '—';
      const modeLabel = pData.mode ? MODE_LABELS[pData.mode] : '—';
      const statusLabel =
        r.auditStatus === 'approved' ? '审核通过' : r.auditStatus === 'rejected' ? '审核驳回' : '待审核';

      return [
        index + 1,
        r.id,
        opLabel,
        r.applicant,
        r.applyTime,
        r.productName,
        typeLabel,
        categoryLabel,
        modeLabel,
        pData.manufacturer || '—',
        statusLabel,
        r.auditor || '—',
        r.auditTime || '—',
        (r.remark || '').replace(/"/g, '""'),
      ];
    });

    // 转化为带有 UTF-8 BOM 的 CSV 格式（直接支持 Excel 打开无乱码）
    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `产品档案审核记录_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`已成功下载 ${filteredRecords.length} 条产品档案审核表格文件！`, 'success');
  };

  // Filtered List
  const filteredRecords = useMemo(() => {
    return auditRecords.filter((r) => {
      if (filterName && !r.productName.toLowerCase().includes(filterName.toLowerCase())) return false;
      if (filterApplicant && !r.applicant.toLowerCase().includes(filterApplicant.toLowerCase())) return false;
      if (filterAuditor && r.auditor && !r.auditor.toLowerCase().includes(filterAuditor.toLowerCase())) return false;
      if (filterAuditStatus && r.auditStatus !== filterAuditStatus) return false;

      if (applyDateRange.startDate && r.applyTime < applyDateRange.startDate) return false;
      if (applyDateRange.endDate && r.applyTime > applyDateRange.endDate + ' 23:59:59') return false;

      if (auditDateRange.startDate && (!r.auditTime || r.auditTime < auditDateRange.startDate)) return false;
      if (auditDateRange.endDate && (!r.auditTime || r.auditTime > auditDateRange.endDate + ' 23:59:59')) return false;

      return true;
    });
  }, [auditRecords, filterName, filterApplicant, filterAuditor, filterAuditStatus, applyDateRange, auditDateRange]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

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

      {/* 需求 2.1: 产品档案审核页面的标题栏去掉，直接渲染 Filter Card */}

      {/* Filter Card */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
            <input
              type="text"
              value={filterName}
              onChange={(e) => setFilterName(e.target.value)}
              placeholder="搜索产品名称"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请人</label>
            <input
              type="text"
              value={filterApplicant}
              onChange={(e) => setFilterApplicant(e.target.value)}
              placeholder="搜索申请人"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请时间段</label>
            <DateRangePicker
              startDate={applyDateRange.startDate}
              endDate={applyDateRange.endDate}
              onChange={(start, end) => setApplyDateRange({ startDate: start, endDate: end })}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核人</label>
            <input
              type="text"
              value={filterAuditor}
              onChange={(e) => setFilterAuditor(e.target.value)}
              placeholder="搜索审核人"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/30"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核时间段</label>
            <DateRangePicker
              startDate={auditDateRange.startDate}
              endDate={auditDateRange.endDate}
              onChange={(start, end) => setAuditDateRange({ startDate: start, endDate: end })}
            />
          </div>

          {/* 需求 2.3: 筛选区域的选择类内容，UI风格改为 Design 风格 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核状态 (Design 风格)</label>
            <DesignSelect
              value={filterAuditStatus}
              onChange={setFilterAuditStatus}
              placeholder="全部审核状态"
              options={[
                { value: '', label: '全部审核状态' },
                { value: 'pending', label: '待审核' },
                { value: 'approved', label: '审核通过' },
                { value: 'rejected', label: '审核驳回' },
              ]}
            />
          </div>
        </div>

        {/* 需求 2.1: 把下载按钮放到重置按钮后边 */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800 text-xs">
          <button
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            筛选
          </button>

          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>

          {canDownload && (
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              下载 Excel
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <ClipboardCheck size={18} className="text-primary-500" />
            产品档案审核流列表
          </div>
          <span className="text-slate-500 font-mono text-xs">共 {filteredRecords.length} 条记录</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 text-center whitespace-nowrap">序号</th>
                <th className="px-4 py-3.5 font-mono whitespace-nowrap">审核记录编号</th>
                <th className="px-4 py-3.5 whitespace-nowrap">申请操作类型</th>
                <th className="px-4 py-3.5 whitespace-nowrap">申请人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">申请时间</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品类型</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品大类</th>
                <th className="px-4 py-3.5 whitespace-nowrap">产品模式</th>
                <th className="px-4 py-3.5 whitespace-nowrap">厂家</th>
                <th className="px-4 py-3.5 whitespace-nowrap">审核状态</th>
                <th className="px-4 py-3.5 whitespace-nowrap">审核人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">审核时间</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r, index) => {
                  const seq = (currentPage - 1) * pageSize + index + 1;
                  const opConfig = OP_TYPE_LABELS[r.operationType] || { label: r.operationType, color: 'bg-slate-100 text-slate-700' };
                  const pData = r.productData || {};
                  const isPending = r.auditStatus === 'pending';

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-4 py-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">{r.id}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${opConfig.color}`}>
                          {opConfig.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium whitespace-nowrap">{r.applicant}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-400 whitespace-nowrap">{r.applyTime}</td>
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{r.productName}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{pData.type ? TYPE_LABELS[pData.type] : '—'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {pData.category || getDeviceCategory(pData.name || r.productName) || '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{pData.mode ? MODE_LABELS[pData.mode] : '—'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{pData.manufacturer || '—'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${
                            r.auditStatus === 'approved'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : r.auditStatus === 'rejected'
                              ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                          }`}
                        >
                          {r.auditStatus === 'approved' ? '审核通过' : r.auditStatus === 'rejected' ? '审核驳回' : '待审核'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 dark:text-zinc-300 font-medium whitespace-nowrap">{r.auditor || '—'}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-400 whitespace-nowrap">{r.auditTime || '—'}</td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setDetailModalItem(r)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-md font-semibold text-[11px] cursor-pointer"
                          >
                            <Eye size={12} className="inline mr-1" />
                            详情
                          </button>

                          {isPending && (
                            <button
                              onClick={() => handleOpenAuditModal(r)}
                              className="px-2.5 py-1 bg-primary-500 hover:bg-primary-600 text-white rounded-md font-semibold text-[11px] cursor-pointer shadow-2xs"
                            >
                              审核
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={13} className="p-8 text-center text-slate-400 italic">
                    暂无符合条件的产品档案审核记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredRecords.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 审核操作 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {auditModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardCheck size={18} className="text-primary-500" />
                产品档案变更审核 (单号: {auditModalItem.id})
              </h3>
              <button onClick={() => setAuditModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-1 font-mono">
              <div className="font-bold text-slate-900 dark:text-white text-sm">
                申请操作: {OP_TYPE_LABELS[auditModalItem.operationType]?.label} - {auditModalItem.productName}
              </div>
              <div className="text-slate-500">申请人: {auditModalItem.applicant} | 提交时间: {auditModalItem.applyTime}</div>
            </div>

            {auditError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200 rounded-xl flex items-center gap-2 font-semibold">
                <AlertCircle size={16} />
                {auditError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                审核备注 / 驳回原因说明
              </label>
              <textarea
                rows={3}
                value={auditRemark}
                onChange={(e) => {
                  setAuditRemark(e.target.value);
                  if (auditError) setAuditError('');
                }}
                placeholder="若要点击【驳回】，则必须在此处输入详细的驳回退回原因..."
                className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setAuditModalItem(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleReject}
                className="px-4 py-2 bg-rose-600 text-white hover:bg-rose-700 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                审核驳回
              </button>
              <button
                type="button"
                onClick={handleApprove}
                className="px-5 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl font-semibold transition-colors cursor-pointer shadow-xs"
              >
                审核通过
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 审核明细详情 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">审核申请流水详情</h3>
              <button onClick={() => setDetailModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 font-mono">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl border border-slate-200 dark:border-zinc-700 space-y-1">
                <div>审核单号: {detailModalItem.id}</div>
                <div>申请类型: {OP_TYPE_LABELS[detailModalItem.operationType]?.label}</div>
                <div>产品名称: {detailModalItem.productName}</div>
                <div>厂家: {detailModalItem.productData?.manufacturer || '—'}</div>
                <div>申请人: {detailModalItem.applicant} ({detailModalItem.applyTime})</div>
                <div>审核人: {detailModalItem.auditor || '—'} ({detailModalItem.auditTime || '—'})</div>
                <div>状态: {detailModalItem.auditStatus}</div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1">备注/意见说明:</label>
                <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300">
                  {detailModalItem.remark || '无特别备注'}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-4 py-2 bg-primary-500 text-white rounded-xl font-semibold"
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
