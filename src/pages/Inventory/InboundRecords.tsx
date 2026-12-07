import React, { useState, useMemo } from 'react';
import { useInventoryStore, InboundAuditItem } from '../../store/useInventoryStore';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORY_OPTIONS, DEVICE_CATEGORY_MISMATCH_TIP, getDeviceCategory } from '../../constants/deviceCategories';
import {
  ClipboardList,
  Search,
  RotateCcw,
  Edit3,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  UploadCloud,
  FileCheck,
  FileSpreadsheet,
  Download
} from 'lucide-react';

const AUDIT_STATUS_MAP = {
  待审核: { color: 'bg-amber-500/10 text-amber-600 border-amber-500/20' },
  审核通过: { color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' },
  审核驳回: { color: 'bg-rose-500/10 text-rose-600 border-rose-500/20' },
};

export default function InboundRecords() {
  const { inboundAudits, editAndResubmitInboundAudit } = useInventoryStore();

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ──── 需求 3: 拆分的独立筛选项 + 日期范围 + 审核人输入框 ────
  const [activeProductTab, setActiveProductTab] = useState<string>('all');
  const [searchId, setSearchId] = useState('');
  const [searchProductName, setSearchProductName] = useState('');
  const [filterSubmitter, setFilterSubmitter] = useState('');
  const [filterAuditor, setFilterAuditor] = useState('');
  const [filterProductType, setFilterProductType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('全部');
  const [filterStatus, setFilterStatus] = useState('all');
  const [inboundDateRange, setInboundDateRange] = useState({ startDate: '', endDate: '' });
  const [auditDateRange, setAuditDateRange] = useState({ startDate: '', endDate: '' });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 3-Step Import Modal State for Re-editing Records
  const [importModalRecord, setImportModalRecord] = useState<InboundAuditItem | null>(null);
  const [importStep, setImportStep] = useState<1 | 2 | 3>(1);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [importFailRecords, setImportFailRecords] = useState<any[]>([]);
  const [editingFailIndex, setEditingFailIndex] = useState<number | null>(null);
  const [editFailRowData, setEditFailRowData] = useState<any>({});

  const handleResetFilters = () => {
    setSearchId('');
    setSearchProductName('');
    setFilterSubmitter('');
    setFilterAuditor('');
    setFilterProductType('all');
    setFilterCategory('全部');
    setFilterStatus('all');
    setActiveProductTab('all');
    setInboundDateRange({ startDate: '', endDate: '' });
    setAuditDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  // ──── 需求 3: 全拆分过滤 ────
  const filteredRecords = useMemo(() => {
    return inboundAudits.filter((a) => {
      if (activeProductTab !== 'all' && a.productType !== activeProductTab) return false;
      if (filterProductType !== 'all' && a.productType !== filterProductType) return false;
      if (filterCategory !== '全部' && getDeviceCategory(a.productName) !== filterCategory) return false;
      if (filterStatus !== 'all' && a.status !== filterStatus) return false;
      if (searchId && !a.id.toLowerCase().includes(searchId.toLowerCase())) return false;
      if (searchProductName && !a.productName.toLowerCase().includes(searchProductName.toLowerCase())) return false;
      if (filterSubmitter && !a.submitter.toLowerCase().includes(filterSubmitter.toLowerCase())) return false;
      if (filterAuditor && !(a.auditor || '').toLowerCase().includes(filterAuditor.toLowerCase())) return false;

      // 入库日期范围
      if (inboundDateRange.startDate && a.inboundDate < inboundDateRange.startDate) return false;
      if (inboundDateRange.endDate && a.inboundDate > inboundDateRange.endDate) return false;

      // 审核日期范围
      const aDate = (a.auditTime || '').slice(0, 10);
      if (auditDateRange.startDate && (!aDate || aDate < auditDateRange.startDate)) return false;
      if (auditDateRange.endDate && (!aDate || aDate > auditDateRange.endDate)) return false;

      return true;
    });
  }, [
    inboundAudits,
    activeProductTab,
    filterProductType,
    filterCategory,
    filterStatus,
    searchId,
    searchProductName,
    filterSubmitter,
    filterAuditor,
    inboundDateRange,
    auditDateRange,
  ]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // ──── 需求 4: 导出 Excel 入库记录功能 ────
  const handleExportInboundRecords = () => {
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
      '审核日期',
      '驳回原因',
    ];
    const rows = filteredRecords.map((r, idx) => [
      idx + 1,
      r.id,
      r.productType,
      getDeviceCategory(r.productName) || '—',
      r.inboundDate,
      r.inboundCount,
      r.productName,
      r.productModel,
      r.submitter,
      r.status,
      r.auditor || '—',
      r.auditTime || '—',
      r.rejectReason || '—',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))].join(
        '\n'
      );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `入库记录明细表_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast('入库记录表格导出成功！', 'info');
  };

  // 打开对应产品的 3 步导入库存弹窗
  const handleOpen3StepImportModal = (record: InboundAuditItem) => {
    setImportModalRecord(record);
    setImportStep(1);
    const defaultFileName = `${record.productType}标存模板数据表_20260806.xlsx`;
    setUploadedFileName(defaultFileName);
    setEditingFailIndex(null);
  };

  const handleChooseImportFile = () => {
    if (!importModalRecord) return;
    const name = `${importModalRecord.productType}标存数据修正文件_20260807.xlsx`;
    setUploadedFileName(name);
    showToast(`文件 ${name} 已成功加载！`, 'info');
  };

  const handleGoToImportStep2 = () => {
    if (!uploadedFileName) {
      showToast('请先选择导入的 Excel 格式文件！', 'error');
      return;
    }

    if (importModalRecord?.productType === '软件') {
      setImportFailRecords([
        {
          softwareCode: 'SW-ERR-001',
          softwareName: importModalRecord.productName,
          count: importModalRecord.inboundCount,
          instMchNo: 'MCH-88001',
          failReason: '软件编号格式异常，须补全代码',
        },
        {
          softwareCode: 'SW-CODE-999',
          softwareName: '',
          count: 50,
          instMchNo: 'MCH-88002',
          failReason: '软件名称为空，必须选择对应软件产品',
        },
      ]);
    } else if (importModalRecord?.productType === '硬件') {
      setImportFailRecords([
        {
          startSn: 'SN-HW-ERR01',
          endSn: 'SN-HW-ERR10',
          hardwareType: importModalRecord.productName,
          count: importModalRecord.inboundCount,
          failReason: '硬件 SN 区间重复，请检查格式',
        },
        {
          startSn: '',
          endSn: 'SN-HW-ERR20',
          hardwareType: importModalRecord.productName,
          count: 10,
          failReason: '起始 SN 为空缺，为必填项',
        },
      ]);
    } else {
      setImportFailRecords([
        {
          deviceSn: 'SN-ERR-001',
          simCardNo: '',
          deviceType: importModalRecord?.productName || '碰一下云音箱',
          failReason: '流量卡号为空缺，为必填字段',
        },
        {
          deviceSn: '',
          simCardNo: '89860401202699999',
          deviceType: importModalRecord?.productName || '扫码王',
          failReason: '设备 SN 编号缺失，为必填字段',
        },
        {
          deviceSn: 'SN-ERR-003',
          simCardNo: '89860401202688888',
          deviceType: '扫码王',
          failReason: DEVICE_CATEGORY_MISMATCH_TIP,
        },
      ]);
    }
    setImportStep(2);
  };

  const handleSubmitImportToAudit = () => {
    if (!importModalRecord) return;
    editAndResubmitInboundAudit(importModalRecord.id, {
      productName: importModalRecord.productName,
      inboundCount: importModalRecord.inboundCount + 10,
    });

    showToast(`入库单号 [${importModalRecord.id}] 已通过【${importModalRecord.productType}导入库存弹窗】修正并重新提交入库审核！`, 'success');
    setImportModalRecord(null);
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

      {/* ──── 需求 3: 筛选区域完全拆分，含入库日期、审核日期范围与审核人输入框 ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库单号</label>
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="搜索入库单号"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">产品名称</label>
            <input
              type="text"
              value={searchProductName}
              onChange={(e) => setSearchProductName(e.target.value)}
              placeholder="搜索产品名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库人</label>
            <input
              type="text"
              value={filterSubmitter}
              onChange={(e) => setFilterSubmitter(e.target.value)}
              placeholder="搜索入库申请人"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核人</label>
            <input
              type="text"
              value={filterAuditor}
              onChange={(e) => setFilterAuditor(e.target.value)}
              placeholder="搜索审核人"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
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
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">入库日期范围</label>
            <DateRangePicker
              startDate={inboundDateRange.startDate}
              endDate={inboundDateRange.endDate}
              onChange={(s, e) => setInboundDateRange({ startDate: s, endDate: e })}
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核日期范围</label>
            <DateRangePicker
              startDate={auditDateRange.startDate}
              endDate={auditDateRange.endDate}
              onChange={(s, e) => setAuditDateRange({ startDate: s, endDate: e })}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
          <div className="text-slate-400 font-mono">共找到 {filteredRecords.length} 条入库记录</div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentPage(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs"
            >
              <Search size={14} /> 查询
            </button>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} /> 重置
            </button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        {/* Table Action Bar with Product Tabs & 需求 4: 导出入库记录 */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <ClipboardList size={18} className="text-primary-500" />
            全量产品历史入库记录
          </div>

          <div className="flex items-center gap-3">
            {/* 需求 4: 列表上方增加导出入库记录功能 */}
            <button
              onClick={handleExportInboundRecords}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出入库记录
            </button>

            {/* Product Type Tabs */}
            <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => {
                  setActiveProductTab('all');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${activeProductTab === 'all' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                全部产品
              </button>
              <button
                onClick={() => {
                  setActiveProductTab('收款设备');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${activeProductTab === '收款设备' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                收款设备
              </button>
              <button
                onClick={() => {
                  setActiveProductTab('软件');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${activeProductTab === '软件' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                软件
              </button>
              <button
                onClick={() => {
                  setActiveProductTab('硬件');
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${activeProductTab === '硬件' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'}`}
              >
                硬件
              </button>
            </div>
          </div>
        </div>

        {/* ──── 需求 1 & 2: 审核人与驳回原因拆开，增加审核日期字段 ──── */}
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
                <th className="p-3.5 whitespace-nowrap">审核日期</th>
                <th className="p-3.5 whitespace-nowrap">驳回原因</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedRecords.map((r, index) => {
                const seq = (currentPage - 1) * pageSize + index + 1;
                const isRejected = r.status === '审核驳回';

                return (
                  <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{r.id}</td>
                    <td className="p-3.5 font-semibold text-primary-600">{r.productType}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-500/10 text-primary-600 border border-primary-500/20 font-semibold whitespace-nowrap">
                        {getDeviceCategory(r.productName) || '—'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400 font-mono">{r.inboundDate}</td>
                    <td className="p-3.5 font-mono font-bold text-emerald-600">{r.inboundCount}</td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">{r.productName}</td>
                    <td className="p-3.5 font-mono text-slate-500">{r.productModel}</td>
                    <td className="p-3.5 font-medium">{r.submitter}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold border ${AUDIT_STATUS_MAP[r.status].color}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-slate-800 dark:text-zinc-200">{r.auditor || '—'}</td>
                    <td className="p-3.5 text-slate-400 font-mono">{r.auditTime || '—'}</td>
                    <td className="p-3.5 max-w-xs truncate">
                      {isRejected ? (
                        <span className="text-rose-600 font-semibold">{r.rejectReason}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {isRejected && (
                        <button
                          onClick={() => handleOpen3StepImportModal(r)}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                        >
                          <Edit3 size={13} />
                          再次编辑
                        </button>
                      )}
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

      {/* 3步导入库存弹窗 */}
      {importModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
                  <UploadCloud size={18} />
                </div>
                批量导入【{importModalRecord.productType}】库存 - 3步处理流程 (步骤 {importStep}/3)
              </h3>
              <button onClick={() => setImportModalRecord(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {/* Step Bar */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold border-b pb-3">
              <div className={`p-2 rounded-xl border ${importStep === 1 ? 'bg-primary-50 text-primary-600 border-primary-300' : 'bg-slate-50 text-slate-400'}`}>
                1. 选择与上传文件
              </div>
              <div className={`p-2 rounded-xl border ${importStep === 2 ? 'bg-primary-50 text-primary-600 border-primary-300' : 'bg-slate-50 text-slate-400'}`}>
                2. 解析与现场修正
              </div>
              <div className={`p-2 rounded-xl border ${importStep === 3 ? 'bg-primary-50 text-primary-600 border-primary-300' : 'bg-slate-50 text-slate-400'}`}>
                3. 重新提交审核
              </div>
            </div>

            {/* 审核驳回提示卡片 */}
            {importModalRecord.rejectReason && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-rose-700">
                  <AlertCircle size={15} /> 原入库单 [{importModalRecord.id}] 审核驳回原因：
                </div>
                <p className="text-xs text-rose-600 pl-5">{importModalRecord.rejectReason}</p>
              </div>
            )}

            {/* STEP 1 */}
            {importStep === 1 && (
              <div className="space-y-4">
                <div className="p-6 border-2 border-dashed border-slate-200 dark:border-zinc-700 rounded-2xl text-center space-y-3 bg-slate-50/50 dark:bg-zinc-800/40">
                  <FileSpreadsheet size={36} className="mx-auto text-emerald-600" />
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">选择【{importModalRecord.productType}】库存 Excel 修正数据文件</p>
                    <p className="text-[11px] text-slate-400">提示：支持 .xlsx, .xls 格式Excel文档批量上载。单个文件建议不超过5000条数据。</p>
                  </div>
                  {uploadedFileName ? (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 font-mono font-bold rounded-xl text-xs border border-emerald-200">
                      <FileCheck size={14} />
                      {uploadedFileName}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleChooseImportFile}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer shadow-xs"
                    >
                      点击模拟选择修正文件
                    </button>
                  )}
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => showToast(`${importModalRecord.productType}库存导入模板.xlsx 下载成功！`, 'info')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 font-semibold text-slate-700 dark:text-zinc-300 rounded-xl"
                  >
                    <Download size={14} />
                    下载【{importModalRecord.productType}】库存导入模板.xlsx
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToImportStep2}
                    className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-bold cursor-pointer shadow-xs"
                  >
                    下一步：解析文件
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {importStep === 2 && (
              <div className="space-y-4">
                <div className="p-3 bg-slate-50 dark:bg-zinc-800/60 rounded-xl flex items-center justify-between font-mono">
                  <div>上传修正文件：<span className="font-bold text-slate-900 dark:text-white">{uploadedFileName}</span></div>
                  <div className="space-x-3 font-bold">
                    <span className="text-emerald-600">成功解析 98 条</span>
                    <span className="text-rose-600">校验失败 2 条</span>
                  </div>
                </div>

                <div>
                  <div className="font-bold text-slate-900 dark:text-white mb-2 flex items-center justify-between">
                    <span>失败校验数据预览表（可现场编辑修改修正）：</span>
                  </div>
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-300 font-semibold border-b">
                        <tr>
                          <th className="p-2.5">标识 / 编号</th>
                          <th className="p-2.5">产品子类</th>
                          <th className="p-2.5">名称 / 规格</th>
                          <th className="p-2.5 text-rose-600">失败原因</th>
                          <th className="p-2.5 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-700 dark:text-zinc-300">
                        {importFailRecords.map((row, idx) => (
                          <tr key={idx} className="hover:bg-rose-50/40">
                            <td className="p-2.5 font-mono font-bold">
                              {row.softwareCode || row.deviceSn || row.startSn || <span className="text-rose-500 font-normal">缺失</span>}
                            </td>
                            <td className="p-2.5 text-primary-600 font-semibold whitespace-nowrap">
                              {getDeviceCategory(row.softwareName || row.deviceType || row.hardwareType) || '—'}
                            </td>
                            <td className="p-2.5 font-bold">
                              {row.softwareName || row.deviceType || row.hardwareType || <span className="text-rose-500 font-normal">缺失</span>}
                            </td>
                            <td className="p-2.5 text-rose-600 font-semibold max-w-xs">{row.failReason}</td>
                            <td className="p-2.5 text-right">
                              <button
                                type="button"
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
                  <button type="button" onClick={() => setImportStep(1)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                    上一步
                  </button>
                  <div className="space-x-2">
                    <button type="button" onClick={() => setImportModalRecord(null)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                      退出
                    </button>
                    <button type="button" onClick={handleSubmitImportToAudit} className="px-5 py-2 bg-emerald-600 text-white rounded-xl font-bold">
                      重新提交入库审核
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: 现场编辑修正失败行数据 */}
      {editingFailIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">修改修正失败行数据</h3>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">标识编号 (必填)</label>
                <input
                  type="text"
                  value={editFailRowData.softwareCode || editFailRowData.deviceSn || editFailRowData.startSn || ''}
                  onChange={(e) =>
                    setEditFailRowData({
                      ...editFailRowData,
                      softwareCode: e.target.value,
                      deviceSn: e.target.value,
                      startSn: e.target.value,
                    })
                  }
                  placeholder="请输入编号"
                  className="w-full p-2 bg-slate-50 border rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">产品/设备名称</label>
                <input
                  type="text"
                  value={editFailRowData.softwareName || editFailRowData.deviceType || editFailRowData.hardwareType || ''}
                  onChange={(e) =>
                    setEditFailRowData({
                      ...editFailRowData,
                      softwareName: e.target.value,
                      deviceType: e.target.value,
                      hardwareType: e.target.value,
                    })
                  }
                  placeholder="请输入名称"
                  className="w-full p-2 bg-slate-50 border rounded-lg font-semibold"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setEditingFailIndex(null)} className="px-4 py-2 bg-slate-100 rounded-xl font-semibold">
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  const updated = [...importFailRecords];
                  updated[editingFailIndex] = { ...editFailRowData, failReason: '已现场编辑修正' };
                  setImportFailRecords(updated);
                  setEditingFailIndex(null);
                  showToast('数据修正保存成功！', 'success');
                }}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold"
              >
                保存修正
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
