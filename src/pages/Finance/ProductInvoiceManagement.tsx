import React, { useState, useMemo, useRef } from 'react';
import {
  useProductInvoiceStore,
  ProductInvoiceRecord,
  InvoiceStatus,
  InvoiceType
} from '../../store/useProductInvoiceStore';
import { useMenuStore } from '../../store/useMenuStore';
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
  Eye,
  HelpCircle,
  FileSpreadsheet,
  FileCheck,
  Building2,
  User,
  ShoppingBag,
  CreditCard,
  UploadCloud,
  Trash2,
  ZoomIn,
  ImagePlus,
  StickyNote
} from 'lucide-react';

const STATUS_MAP: Record<InvoiceStatus, { label: string; color: string }> = {
  pending: { label: '待开票', color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  completed: { label: '已开票', color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  rejected: { label: '申请驳回', color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

const INVOICE_TYPE_MAP: Record<InvoiceType, string> = {
  general: '增值税普通发票(电子)',
  special: '增值税专用发票',
};

// 预置模拟发票真实样张
const INVOICE_MOCK_IMAGES = [
  'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=1200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=1200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=1200&auto=format&fit=crop&q=80',
];

export default function ProductInvoiceManagement() {
  const { records, completeInvoice, rejectInvoice } = useProductInvoiceStore();
  const { isVisible } = useMenuStore();

  const canDownload = isVisible('btn:finance:product-invoice:download');

  // Filter States
  const [filterMerchant, setFilterMerchant] = useState('');
  const [filterProductName, setFilterProductName] = useState('');
  const [filterSalesmanOrTeam, setFilterSalesmanOrTeam] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dateRange, setDateRange] = useState<{ startDate: string; endDate: string }>({ startDate: '', endDate: '' });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Modals State
  const [invoiceModalItem, setInvoiceModalItem] = useState<ProductInvoiceRecord | null>(null);
  const [rejectModalItem, setRejectModalItem] = useState<ProductInvoiceRecord | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<ProductInvoiceRecord | null>(null);

  // Form Fields for Completing Invoice
  const [invoiceNoInput, setInvoiceNoInput] = useState('');
  const [uploadedInvoiceImage, setUploadedInvoiceImage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [invoiceError, setInvoiceError] = useState('');

  // Lightbox Zoom Modal State
  const [zoomImageModalUrl, setZoomImageModalUrl] = useState<string | null>(null);

  // Form Fields for Rejecting Invoice
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Hidden File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleReset = () => {
    setFilterMerchant('');
    setFilterProductName('');
    setFilterSalesmanOrTeam('');
    setFilterStatus('all');
    setDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  // Open Complete Invoice Modal
  const handleOpenCompleteModal = (item: ProductInvoiceRecord) => {
    setInvoiceModalItem(item);
    setInvoiceNoInput(`FP${Date.now().toString().slice(-8)}`);
    // 默认提供或者重置发票图片
    setUploadedInvoiceImage(item.invoiceFileUrl || '');
    setInvoiceError('');
  };

  // Trigger File Input Click
  const handleTriggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Process Selected File or Simulate Upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setIsUploading(true);

    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setTimeout(() => {
          setUploadedInvoiceImage(event.target?.result as string);
          setIsUploading(false);
          setInvoiceError('');
          showToast('发票图片上传成功！', 'success');
        }, 500);
      };
      reader.readAsDataURL(file);
    } else {
      // 模拟挑选随机真实样张
      setTimeout(() => {
        const randomImg = INVOICE_MOCK_IMAGES[Math.floor(Math.random() * INVOICE_MOCK_IMAGES.length)];
        setUploadedInvoiceImage(randomImg);
        setIsUploading(false);
        setInvoiceError('');
        showToast('已模拟上传最新增值税电子发票凭证样张！', 'success');
      }, 500);
    }
  };

  // Direct Simulated Upload Button Handler
  const handleSimulateUpload = () => {
    setIsUploading(true);
    setTimeout(() => {
      const randomImg = INVOICE_MOCK_IMAGES[Math.floor(Math.random() * INVOICE_MOCK_IMAGES.length)];
      setUploadedInvoiceImage(randomImg);
      setIsUploading(false);
      setInvoiceError('');
      showToast('已模拟上传增值税电子发票文件截图！', 'success');
    }, 400);
  };

  // Open Reject Invoice Modal
  const handleOpenRejectModal = (item: ProductInvoiceRecord) => {
    setRejectModalItem(item);
    setRejectReasonInput('');
    setRejectError('');
  };

  // Submit Complete Invoice
  const handleSubmitComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceModalItem) return;
    if (!invoiceNoInput.trim()) {
      setInvoiceError('请输入电子发票号码！');
      return;
    }
    if (!uploadedInvoiceImage) {
      setInvoiceError('请点击上传增值税电子发票图片凭证！');
      return;
    }

    const operator = localStorage.getItem('user_name') || '财务专员';
    completeInvoice(invoiceModalItem.id, invoiceNoInput.trim(), uploadedInvoiceImage, operator);
    showToast(`发票申请 [${invoiceModalItem.id}] 已成功开具，系统已推送通知至商户APP！`, 'success');
    setInvoiceModalItem(null);
  };

  // Submit Reject Invoice
  const handleSubmitReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalItem) return;
    if (!rejectReasonInput.trim()) {
      setRejectError('【必须】输入开票驳回原因！');
      return;
    }

    const operator = localStorage.getItem('user_name') || '财务专员';
    rejectInvoice(rejectModalItem.id, rejectReasonInput.trim(), operator);
    showToast(`已驳回发票申请 [${rejectModalItem.id}]，驳回原因已反馈。`, 'info');
    setRejectModalItem(null);
  };

  const handleDownload = () => {
    showToast('商品发票开票明细列表导出成功！', 'info');
  };

  // Statistics
  const statistics = useMemo(() => {
    const pendingList = records.filter((r) => r.status === 'pending');
    const completedList = records.filter((r) => r.status === 'completed');

    const pendingCount = pendingList.length;
    const pendingAmount = pendingList.reduce((sum, r) => sum + r.invoiceAmount, 0);
    const completedCount = completedList.length;
    const completedAmount = completedList.reduce((sum, r) => sum + r.invoiceAmount, 0);

    return { pendingCount, pendingAmount, completedCount, completedAmount };
  }, [records]);

  // Filtered List
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (
        filterMerchant &&
        !r.merchantNo.toLowerCase().includes(filterMerchant.toLowerCase()) &&
        !r.merchantName.toLowerCase().includes(filterMerchant.toLowerCase())
      )
        return false;
      if (filterProductName && !r.productName.toLowerCase().includes(filterProductName.toLowerCase())) return false;
      if (
        filterSalesmanOrTeam &&
        !r.salesmanName.toLowerCase().includes(filterSalesmanOrTeam.toLowerCase()) &&
        !r.teamName.toLowerCase().includes(filterSalesmanOrTeam.toLowerCase())
      )
        return false;

      if (filterStatus !== 'all' && r.status !== filterStatus) return false;

      if (dateRange.startDate && r.applyTime < dateRange.startDate) return false;
      if (dateRange.endDate && r.applyTime > dateRange.endDate + ' 23:59:59') return false;

      return true;
    });
  }, [records, filterMerchant, filterProductName, filterSalesmanOrTeam, filterStatus, dateRange]);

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

      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Page Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 text-primary-500 rounded-xl">
              <FileSpreadsheet size={22} />
            </div>
            商品发票管理
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 pl-11">
            审核与处理商户在哆鑫宝 APP 端提交的开通记录商品发票开具申请
          </p>
        </div>

        {canDownload && (
          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download size={14} />
            导出发票明细
          </button>
        )}
      </div>

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">待开票申请笔数</div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            {statistics.pendingCount} <span className="text-xs font-normal text-slate-400">笔</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">待开票总金额</div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            ¥{statistics.pendingAmount.toFixed(2)}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">已完成开票笔数</div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            {statistics.completedCount} <span className="text-xs font-normal text-slate-400">笔</span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">已开票总金额</div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            ¥{statistics.completedAmount.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">聚合商户号 / 商户名称</label>
            <input
              type="text"
              value={filterMerchant}
              onChange={(e) => setFilterMerchant(e.target.value)}
              placeholder="搜索聚合商户号或名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商品名称</label>
            <input
              type="text"
              value={filterProductName}
              onChange={(e) => setFilterProductName(e.target.value)}
              placeholder="搜索商品名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">业务员 / 团队信息</label>
            <input
              type="text"
              value={filterSalesmanOrTeam}
              onChange={(e) => setFilterSalesmanOrTeam(e.target.value)}
              placeholder="搜索业务员或团队名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">开票状态</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">全部状态</option>
              <option value="pending">待开票</option>
              <option value="completed">已开票</option>
              <option value="rejected">申请驳回</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">申请时间范围</label>
            <DateRangePicker
              startDate={dateRange.startDate}
              endDate={dateRange.endDate}
              onChange={(start, end) => setDateRange({ startDate: start, endDate: end })}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-4 py-3.5 font-mono">发票申请编号</th>
                <th className="px-4 py-3.5">商品信息</th>
                <th className="px-4 py-3.5">商户信息</th>
                <th className="px-4 py-3.5">业务员信息</th>
                <th className="px-4 py-3.5">团队信息</th>
                <th className="px-4 py-3.5">申请人</th>
                <th className="px-4 py-3.5">申请时间</th>
                <th className="px-4 py-3.5">开票抬头与金额</th>
                <th className="px-4 py-3.5">开票状态</th>
                <th className="px-4 py-3.5">开票时间 / 操作人</th>
                <th className="px-4 py-3.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRecords.map((r, index) => {
                const seq = (currentPage - 1) * pageSize + index + 1;
                const isPending = r.status === 'pending';

                return (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-4 py-3 text-center text-slate-400 font-mono whitespace-nowrap">{seq}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{r.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{r.productName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">¥{r.productAmount.toFixed(2)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold">{r.merchantName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">聚合商户号: {r.merchantNo} | {r.merchantPhone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{r.salesmanName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.salesmanPhone}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 dark:text-zinc-300">{r.teamName}</td>
                    <td className="px-4 py-3 font-medium">{r.applicant}</td>
                    <td className="px-4 py-3 text-slate-400">{r.applyTime}</td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white max-w-xs truncate">{r.invoiceTitle}</div>
                      <div className="text-[11px] text-primary-600 font-mono font-bold">¥{r.invoiceAmount.toFixed(2)} ({INVOICE_TYPE_MAP[r.invoiceType]})</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_MAP[r.status].color}`}>
                        {STATUS_MAP[r.status].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      <div>{r.invoicedTime || '—'}</div>
                      <div className="text-[11px] font-medium">{r.operator || ''}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setDetailModalItem(r)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          详情
                        </button>

                        {isPending && (
                          <>
                            <button
                              onClick={() => handleOpenCompleteModal(r)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-semibold shadow-xs transition-colors cursor-pointer"
                            >
                              开票
                            </button>
                            <button
                              onClick={() => handleOpenRejectModal(r)}
                              className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 rounded-md text-[11px] font-semibold cursor-pointer"
                            >
                              驳回
                            </button>
                          </>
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
      {/* MODAL 1: 开票处理 Modal (含模拟上传、放大查看与按现实发票尺寸比例渲染) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {invoiceModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-lg w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck size={18} className="text-emerald-500" />
                商品发票开具核对与下发
              </h3>
              <button onClick={() => setInvoiceModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {invoiceError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle size={16} />
                {invoiceError}
              </div>
            )}

            <form onSubmit={handleSubmitComplete} className="space-y-4 text-xs">
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-xl space-y-2 border border-slate-200/80">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">{invoiceModalItem.invoiceTitle}</span>
                  <span className="font-mono font-bold text-emerald-600 text-sm">¥{invoiceModalItem.invoiceAmount.toFixed(2)}</span>
                </div>
                <div className="text-slate-500 font-mono">税号: {invoiceModalItem.taxId}</div>
                <div className="text-slate-500">类型: {INVOICE_TYPE_MAP[invoiceModalItem.invoiceType]}</div>
                <div className="text-slate-500">接收邮箱: {invoiceModalItem.receiverEmail} | 电话: {invoiceModalItem.receiverPhone}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  <span className="text-rose-500 mr-1">*</span>电子发票号码
                </label>
                <input
                  type="text"
                  required
                  value={invoiceNoInput}
                  onChange={(e) => setInvoiceNoInput(e.target.value)}
                  placeholder="如：FP202608059901"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>

              {/* 发票图片上传区域 (标准现实发票长宽比例 1.4:1 渲染) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300">
                    <span className="text-rose-500 mr-1">*</span>上传增值税电子发票图片凭证
                  </label>
                  <span className="text-[11px] text-slate-400">标准发票物理比例 1.4:1 (240mm×140mm)</span>
                </div>

                {uploadedInvoiceImage ? (
                  /* 已上传发票预览（严格保持现实发票长宽比例 1.4:1） */
                  <div className="relative w-full aspect-[1.4/1] bg-slate-100 dark:bg-zinc-800 rounded-xl overflow-hidden border border-slate-300 dark:border-zinc-700 shadow-xs group">
                    <img
                      src={uploadedInvoiceImage}
                      alt="电子发票样张"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />

                    {/* 水印 / 悬浮控制蒙层 */}
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 backdrop-blur-xs">
                      <button
                        type="button"
                        onClick={() => setZoomImageModalUrl(uploadedInvoiceImage)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/90 hover:bg-white text-slate-800 font-semibold rounded-lg shadow-sm text-xs cursor-pointer transition-transform hover:scale-105"
                      >
                        <ZoomIn size={14} />
                        放大查看
                      </button>
                      <button
                        type="button"
                        onClick={() => setUploadedInvoiceImage('')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-xs cursor-pointer transition-transform hover:scale-105"
                      >
                        <Trash2 size={14} />
                        删除图片
                      </button>
                    </div>

                    <div className="absolute bottom-2 left-2 bg-slate-900/70 text-white text-[10px] px-2 py-0.5 rounded-md font-mono backdrop-blur-xs">
                      现实发票物理长宽比例 1.4:1
                    </div>
                  </div>
                ) : (
                  /* 未上传时的 Dashed 上传框 */
                  <div className="w-full aspect-[1.4/1] border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-primary-500 dark:hover:border-primary-500 rounded-xl p-4 flex flex-col items-center justify-center gap-2 bg-slate-50/50 dark:bg-zinc-800/30 transition-all">
                    {isUploading ? (
                      <div className="flex flex-col items-center gap-2 text-primary-500">
                        <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-xs font-semibold">正在处理并生成标准发票文件...</span>
                      </div>
                    ) : (
                      <>
                        <div className="p-3 bg-primary-500/10 text-primary-500 rounded-full">
                          <ImagePlus size={24} />
                        </div>
                        <div className="text-center space-y-1">
                          <div className="font-bold text-slate-700 dark:text-zinc-200">
                            点击上传增值税电子发票图片
                          </div>
                          <p className="text-[11px] text-slate-400 max-w-xs">
                            支持 JPG/PNG/PDF截图。系统将自动按国家标准发票 1.4:1 比例高保真展示。
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleTriggerUpload}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-lg text-xs cursor-pointer shadow-xs"
                          >
                            <UploadCloud size={13} />
                            本地文件选择
                          </button>
                          <button
                            type="button"
                            onClick={handleSimulateUpload}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-200 dark:bg-zinc-700 hover:bg-slate-300 dark:hover:bg-zinc-600 text-slate-800 dark:text-zinc-200 font-semibold rounded-lg text-xs cursor-pointer"
                          >
                            模拟上传示例发票
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setInvoiceModalItem(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 rounded-xl font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  确认下发发票
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 驳回发票 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {rejectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle size={18} />
                驳回发票申请
              </h3>
              <button onClick={() => setRejectModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {rejectError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle size={16} />
                {rejectError}
              </div>
            )}

            <form onSubmit={handleSubmitReject} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 rounded-xl">
                <div className="font-bold">{rejectModalItem.merchantName}</div>
                <div className="text-slate-500 font-mono mt-0.5">申请抬头: {rejectModalItem.invoiceTitle}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  <span className="text-rose-500 mr-1">*</span>驳回原因说明
                </label>
                <textarea
                  rows={3}
                  required
                  value={rejectReasonInput}
                  onChange={(e) => {
                    setRejectReasonInput(e.target.value);
                    if (e.target.value.trim()) setRejectError('');
                  }}
                  placeholder="如：开票抬头与税号在税务系统中校验不匹配，请核对后重新提交申请..."
                  className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setRejectModalItem(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 rounded-xl font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold transition-colors cursor-pointer"
                >
                  确认驳回
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: 详情 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">全量商品发票申请详情</h3>
              <button onClick={() => setDetailModalItem(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs max-h-[70vh] overflow-y-auto pr-1 custom-scrollbar">
              {/* 核心状态卡片 */}
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200 dark:border-zinc-700 flex items-center justify-between">
                <div>
                  <div className="font-mono font-bold text-base text-slate-900 dark:text-white">{detailModalItem.id}</div>
                  <div className="text-slate-400 text-[11px] mt-0.5">申请时间: {detailModalItem.applyTime}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-emerald-600 font-mono">¥{detailModalItem.invoiceAmount.toFixed(2)}</div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_MAP[detailModalItem.status].color}`}>
                    {STATUS_MAP[detailModalItem.status].label}
                  </span>
                </div>
              </div>

              {/* 商品信息 */}
              <div className="p-3.5 bg-white dark:bg-zinc-800/60 rounded-xl border border-slate-200 dark:border-zinc-700 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
                  <ShoppingBag size={15} className="text-primary-500" />
                  开通记录关联商品明细
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-slate-700 dark:text-zinc-300">
                  <div>商品名称: <span className="font-bold">{detailModalItem.productName}</span></div>
                  <div>商品金额: <span className="font-mono font-bold text-primary-600">¥{detailModalItem.productAmount.toFixed(2)}</span></div>
                </div>
              </div>

              {/* 商户、业务员与团队档案 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 rounded-xl space-y-1">
                  <span className="font-bold text-slate-900 dark:text-white block flex items-center gap-1">
                    <Building2 size={14} /> 商户信息
                  </span>
                  <div className="text-slate-600 dark:text-zinc-300">名称: {detailModalItem.merchantName}</div>
                  <div className="text-slate-600 dark:text-zinc-300 font-mono">聚合商户号: {detailModalItem.merchantNo}</div>
                  <div className="text-slate-600 dark:text-zinc-300 font-mono">电话: {detailModalItem.merchantPhone}</div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 rounded-xl space-y-1">
                  <span className="font-bold text-slate-900 dark:text-white block flex items-center gap-1">
                    <User size={14} /> 业务员信息
                  </span>
                  <div className="text-slate-600 dark:text-zinc-300">姓名: {detailModalItem.salesmanName}</div>
                  <div className="text-slate-600 dark:text-zinc-300 font-mono">账号: {detailModalItem.salesmanPhone}</div>
                  <div className="text-slate-600 dark:text-zinc-300">申请人: {detailModalItem.applicant}</div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 rounded-xl space-y-1">
                  <span className="font-bold text-slate-900 dark:text-white block flex items-center gap-1">
                    <Building2 size={14} /> 团队信息
                  </span>
                  <div className="text-slate-600 dark:text-zinc-300 font-semibold">{detailModalItem.teamName}</div>
                  <div className="text-slate-400 text-[11px]">通道来源: 哆鑫宝 APP</div>
                </div>
              </div>

              {/* 发票参数卡片 */}
              <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl space-y-2">
                <span className="font-bold block text-blue-900 dark:text-blue-200 flex items-center gap-1">
                  <CreditCard size={15} /> 详细发票抬头发票参数
                </span>
                <div className="grid grid-cols-2 gap-2 text-blue-950 dark:text-blue-200">
                  <div>抬头名称: <span className="font-bold">{detailModalItem.invoiceTitle}</span></div>
                  <div>纳税人识别号: <span className="font-mono font-bold">{detailModalItem.taxId}</span></div>
                  <div>发票类型: <span className="font-semibold">{INVOICE_TYPE_MAP[detailModalItem.invoiceType]}</span></div>
                  <div>接收邮箱: <span className="font-mono">{detailModalItem.receiverEmail}</span></div>
                  <div>接收手机: <span className="font-mono">{detailModalItem.receiverPhone}</span></div>
                  <div>开票金额: <span className="font-bold text-emerald-600 font-mono">¥{detailModalItem.invoiceAmount.toFixed(2)}</span></div>
                </div>
              </div>

              {/* 商户备注 */}
              <div className="p-3.5 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-700 rounded-xl space-y-2">
                <span className="font-bold block text-slate-900 dark:text-white flex items-center gap-1">
                  <StickyNote size={15} className="text-primary-500" />
                  商户备注
                </span>
                <div className="text-slate-700 dark:text-zinc-300 text-[11px] leading-relaxed">
                  {detailModalItem.remark?.trim() ? (
                    detailModalItem.remark
                  ) : (
                    <span className="text-slate-400">无</span>
                  )}
                </div>
              </div>

              {/* 结果与记录 */}
              {detailModalItem.status === 'completed' && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 space-y-2">
                  <span className="font-bold block">开票完成记录：</span>
                  <div>电子发票号码: <span className="font-mono font-bold">{detailModalItem.invoiceNo}</span></div>
                  <div>开票时间: {detailModalItem.invoicedTime} | 操作人: {detailModalItem.operator}</div>
                  
                  {/* 发票图片高保真 1.4:1 展示 */}
                  {detailModalItem.invoiceFileUrl && (
                    <div className="pt-2 space-y-1">
                      <div className="font-semibold text-xs text-emerald-800">已签发增值税电子发票图片凭证（点击放大）：</div>
                      <div
                        onClick={() => setZoomImageModalUrl(detailModalItem.invoiceFileUrl!)}
                        className="relative w-full max-w-md aspect-[1.4/1] rounded-xl overflow-hidden border border-emerald-300 shadow-sm cursor-pointer group"
                      >
                        <img
                          src={detailModalItem.invoiceFileUrl}
                          alt="发票预览"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-semibold text-xs">
                          <ZoomIn size={16} className="mr-1" /> 点击全屏放大查看
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailModalItem.status === 'rejected' && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 space-y-1">
                  <span className="font-bold block flex items-center gap-1">
                    <AlertCircle size={15} /> 开票申请驳回日志：
                  </span>
                  <div>驳回原因: <span className="font-bold">{detailModalItem.rejectReason}</span></div>
                  <div>处理时间: {detailModalItem.invoicedTime} | 操作人: {detailModalItem.operator}</div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 text-right">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-5 py-2 bg-primary-500 text-white rounded-xl font-semibold"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* LIGHTBOX 放大查看 Modal */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {zoomImageModalUrl && (
        <div
          onClick={() => setZoomImageModalUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200 cursor-zoom-out"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center animate-in zoom-in-95 duration-200 cursor-default"
          >
            <div className="absolute -top-12 right-0 flex items-center gap-3">
              <span className="text-white text-xs font-mono">标准发票比例 1.4:1 高清放大</span>
              <button
                onClick={() => setZoomImageModalUrl(null)}
                className="p-1.5 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="w-full aspect-[1.4/1] bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl border border-white/20">
              <img
                src={zoomImageModalUrl}
                alt="放大发票图片"
                className="w-full h-full object-contain bg-slate-900"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
