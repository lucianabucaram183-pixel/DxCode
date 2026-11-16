import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import { MerchantSubsidyItem, HistorySubsidyPeriod } from '../../types/bankActivity';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import * as XLSX from 'xlsx';
import {
  CircleDollarSign,
  Search,
  RotateCcw,
  Download,
  Upload,
  Eye,
  History,
  CheckCircle,
  AlertCircle,
  X,
  Plus,
  ChevronDown,
  Filter,
  Layers,
  Store,
  Calendar,
  Sparkles,
} from 'lucide-react';

// ─── 通道选项 ───
const ALL_CHANNEL_OPTIONS = [
  '国通',
  '国通-GY',
  '银盛',
  '拉卡拉',
  '乐刷',
  '易生',
  '富友',
  '中投',
  '兴业自收单',
  '华夏自收单-GT',
];

const CHANNEL_OPTIONS = ALL_CHANNEL_OPTIONS.map((c) => ({ value: c, label: c }));

// 非 API 7 家通道（导入补贴文件可选）
const NON_API_CHANNEL_OPTIONS = [
  '易生',
  '乐刷',
  '富友',
  '拉卡拉',
  '中投',
  '兴业自收单',
  '银盛',
  '华夏自收单-GT',
  '国通-GY',
];

// 商户状态选项
const MERCHANT_STATUS_OPTIONS = [
  { value: 'normal', label: '正常' },
  { value: 'cleared', label: '已清除' },
];

// ─── MD3 单选下拉组件 ───
interface SingleSelectOption {
  value: string;
  label: string;
  badge?: React.ReactNode;
}

interface MD3SingleSelectProps {
  options: (SingleSelectOption | string)[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  emptyText?: string;
}

function MD3SingleSelect({
  options,
  value,
  onChange,
  placeholder = '请选择',
  searchable = false,
  disabled = false,
  emptyText = '暂无选项',
}: MD3SingleSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedOptions: SingleSelectOption[] = useMemo(() => {
    return options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt));
  }, [options]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen, searchable]);

  const filteredOptions = useMemo(() => {
    if (!searchQuery) return normalizedOptions;
    const q = searchQuery.toLowerCase();
    return normalizedOptions.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [normalizedOptions, searchQuery]);

  const selectedLabel = useMemo(() => {
    const found = normalizedOptions.find((opt) => opt.value === value);
    return found ? found.label : '';
  }, [normalizedOptions, value]);

  return (
    <div ref={containerRef} className="relative w-full text-xs">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border rounded-xl flex items-center justify-between text-left transition-all ${
          disabled
            ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-zinc-800'
            : isOpen
            ? 'border-primary-500 ring-2 ring-primary-500/20 bg-white dark:bg-zinc-900'
            : 'border-slate-200 dark:border-zinc-700 hover:border-slate-300 dark:hover:border-zinc-600'
        }`}
      >
        <span
          className={`truncate block ${
            selectedLabel ? 'text-slate-900 dark:text-zinc-100 font-medium' : 'text-slate-400 dark:text-zinc-500'
          }`}
          title={selectedLabel || placeholder}
        >
          {selectedLabel || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-1.5 text-slate-400">
          {value && !disabled && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="hover:text-slate-600 dark:hover:text-zinc-200 p-0.5 rounded-full hover:bg-slate-200 dark:hover:bg-zinc-700"
              title="清除选择"
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-primary-500' : ''}`}
          />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-150">
          {searchable && (
            <div className="p-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="relative">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索选项..."
                  className="w-full pl-7 pr-3 py-1.5 bg-slate-100 dark:bg-zinc-800 rounded-lg text-xs outline-none focus:ring-1 focus:ring-primary-500"
                />
                <Search size={12} className="absolute left-2.5 top-2 text-slate-400" />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 font-semibold'
                        : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <CheckCircle size={13} className="text-primary-500 shrink-0 ml-1.5" />}
                  </button>
                );
              })
            ) : (
              <div className="py-4 text-center text-xs text-slate-400">{emptyText}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// 格式化金额展示
const formatAmount = (val?: string) => {
  if (!val || val === '-') return '-';
  const num = parseFloat(val);
  if (isNaN(num)) return val;
  return `¥ ${num.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

interface ImportFileRow {
  id: string;
  file: File | null;
  fileName: string;
  channel: string;
}

export default function MerchantSubsidiesPage() {
  const PAGE_PATH = '/bank-activity/subsidies';
  const { subsidies, batchImportSubsidyFiles } = useBankActivityStore();
  const { hasButton, hasField, formatFieldValue } = usePermission();

  // ─── 3. 7 大筛选项状态 ───
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]); // 所属通道（多选 + 搜索）
  const [statusFilter, setStatusFilter] = useState(''); // 商户状态（单选）
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]); // 所属团队（多选 + 搜索）
  const [salespersonFilter, setSalespersonFilter] = useState(''); // 所属业务员（文本框）
  const [selectedTags, setSelectedTags] = useState<string[]>([]); // 活动标签（多选 + 搜索）

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: React.ReactNode; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: React.ReactNode, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // ─── 2. 弹窗状态 ───
  // 查看详情弹窗 (截图 2)
  const [detailItem, setDetailItem] = useState<MerchantSubsidyItem | null>(null);

  // 查看历史补贴数据弹窗 (截图 3)
  const [historyModalItem, setHistoryModalItem] = useState<MerchantSubsidyItem | null>(null);

  // 4. 导入补贴文件弹窗 (截图 1)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFileRows, setImportFileRows] = useState<ImportFileRow[]>([
    { id: 'ifr_1', file: null, fileName: '', channel: '易生' },
    { id: 'ifr_2', file: null, fileName: '', channel: '乐刷' },
    { id: 'ifr_3', file: null, fileName: '', channel: '' },
  ]);
  const rowFileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // 提取系统所有已有的团队、活动标签列表供多选筛选
  const teamOptions = useMemo(() => {
    const list = Array.from(new Set(subsidies.map((s) => s.team).filter(Boolean)));
    return list.map((t) => ({ value: t, label: t }));
  }, [subsidies]);

  const tagOptions = useMemo(() => {
    const list = Array.from(new Set(subsidies.map((s) => s.activityTag).filter(Boolean)));
    return list.map((tag) => ({ value: tag, label: tag }));
  }, [subsidies]);

  // ─── 多维筛选数据 ───
  const filteredSubsidies = useMemo(() => {
    return subsidies.filter((s) => {
      // 1. 商户名称 (文本模糊检索)
      if (merchantNameFilter && !s.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      // 2. 三方商户号 (文本模糊检索)
      if (merchantNoFilter && !s.thirdPartyMerchantNo.toLowerCase().includes(merchantNoFilter.toLowerCase().trim())) {
        return false;
      }
      // 3. 所属通道 (多选)
      if (selectedChannels.length > 0 && !selectedChannels.includes(s.channel)) {
        return false;
      }
      // 4. 商户状态 (normal / cleared)
      if (statusFilter) {
        if (statusFilter === 'normal' && s.merchantStatus !== 'normal') return false;
        if (statusFilter === 'cleared' && s.merchantStatus !== 'cleared') return false;
      }
      // 5. 所属团队 (多选)
      if (selectedTeams.length > 0 && !selectedTeams.includes(s.team)) {
        return false;
      }
      // 6. 所属业务员 (文本框模糊检索)
      if (salespersonFilter && !s.salespersonName.toLowerCase().includes(salespersonFilter.toLowerCase().trim())) {
        return false;
      }
      // 7. 活动标签 (多选)
      if (selectedTags.length > 0 && !selectedTags.includes(s.activityTag)) {
        return false;
      }
      return true;
    });
  }, [
    subsidies,
    merchantNameFilter,
    merchantNoFilter,
    selectedChannels,
    statusFilter,
    selectedTeams,
    salespersonFilter,
    selectedTags,
  ]);

  const paginatedSubsidies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredSubsidies.slice(start, start + pageSize);
  }, [filteredSubsidies, currentPage, pageSize]);

  // 重置筛选
  const handleResetFilters = () => {
    setMerchantNameFilter('');
    setMerchantNoFilter('');
    setSelectedChannels([]);
    setStatusFilter('');
    setSelectedTeams([]);
    setSalespersonFilter('');
    setSelectedTags([]);
    setCurrentPage(1);
  };

  // ─── 4. 导出 Excel（默认全量，若有筛选则导出筛选后数据） ───
  const handleExportExcel = () => {
    if (filteredSubsidies.length === 0) {
      showToast('当前暂无商户补贴数据可导出！', 'info');
      return;
    }

    const data = filteredSubsidies.map((s, idx) => ({
      序号: idx + 1,
      三方商户号: formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', s.thirdPartyMerchantNo),
      商户名称: formatFieldValue(PAGE_PATH, 'merchantName', s.merchantName),
      所属通道: s.channel || '—',
      补贴周期起始: s.subsidyCycleStartTime || '—',
      补贴周期结束: s.subsidyCycleEndTime || '—',
      商户补贴生效: s.subsidyEffectiveTime || '—',
      周期总额度: s.currentCycleTotalQuota === '-' ? '-' : s.currentCycleTotalQuota,
      周期剩余额度: s.currentCycleRemainingQuota === '-' ? '-' : s.currentCycleRemainingQuota,
      活动标签: s.activityTag || '—',
      商户状态: s.merchantStatus === 'cleared' ? '已清除' : '正常',
      商户补贴状态: s.subsidyStatus === 'active' ? '生效中' : s.subsidyStatus === 'inactive' ? '失效' : '未生效',
      团队: s.team || '—',
      所属业务员: s.salespersonName || '—',
      更新方式: s.updateMethod || '文件导入',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商户补贴列表');
    XLSX.writeFile(wb, `商户补贴明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条商户补贴记录！`, 'success');
  };

  // ─── 4. 多文件导入交互（截图 1） ───
  const handleAddImportRow = () => {
    setImportFileRows((prev) => [
      ...prev,
      { id: `ifr_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, file: null, fileName: '', channel: '' },
    ]);
  };

  const handleRemoveLastImportRow = () => {
    if (importFileRows.length > 1) {
      setImportFileRows((prev) => prev.slice(0, -1));
    }
  };

  const handleRowFileChange = (rowId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFileRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, file, fileName: file.name } : r))
      );
    }
  };

  const handleRowChannelChange = (rowId: string, channel: string) => {
    setImportFileRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, channel } : r))
    );
  };

  const handleConfirmImport = () => {
    const validRows = importFileRows.filter((r) => r.fileName || r.channel);
    if (validRows.length === 0) {
      showToast('请至少选择一个补贴文件并匹配对应通道！', 'error');
      return;
    }

    const unconfigured = validRows.find((r) => !r.channel);
    if (unconfigured) {
      showToast('请为已上传的文件选择对应的支付通道！', 'error');
      return;
    }

    const result = batchImportSubsidyFiles(
      validRows.map((r) => ({
        fileName: r.fileName || `${r.channel}_补贴数据.xlsx`,
        channel: r.channel,
      }))
    );

    setIsImportModalOpen(false);
    // 重置导入行
    setImportFileRows([
      { id: 'ifr_1', file: null, fileName: '', channel: '易生' },
      { id: 'ifr_2', file: null, fileName: '', channel: '乐刷' },
      { id: 'ifr_3', file: null, fileName: '', channel: '' },
    ]);

    // 交互说明：点击提交后，要展示文件导入成功的明细条数，失败的条数。失败条数用红色加粗显示
    showToast(
      <span>
        导入完成：成功 <strong>{result.successCount}</strong> 条，失败{' '}
        <strong className="text-rose-600 dark:text-rose-400 font-bold">{result.failCount}</strong> 条
      </span>,
      'success'
    );
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Toast 提示 */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500 shrink-0" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500 shrink-0" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500 shrink-0" />}
          <div className="flex-1">{toastMsg.text}</div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 3. 筛选区域（7 个筛选项：商户名称、三方商户号、所属通道[多选]、商户状态、所属团队[多选]、所属业务员[文本框]、活动标签[多选]） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {/* 1. 商户名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              商户名称
            </label>
            <div className="relative">
              <input
                type="text"
                value={merchantNameFilter}
                onChange={(e) => setMerchantNameFilter(e.target.value)}
                placeholder="请输入商户名称..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 2. 三方商户号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              三方商户号
            </label>
            <div className="relative">
              <input
                type="text"
                value={merchantNoFilter}
                onChange={(e) => setMerchantNoFilter(e.target.value)}
                placeholder="请输入三方商户号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs font-mono transition-all placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 3. 所属通道（多选 + 搜索） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道 (多选)
            </label>
            <MultiSelect
              options={CHANNEL_OPTIONS}
              value={selectedChannels}
              onChange={setSelectedChannels}
              placeholder="请选择所属通道"
              searchable={true}
            />
          </div>

          {/* 4. 商户状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              商户状态
            </label>
            <MD3SingleSelect
              options={MERCHANT_STATUS_OPTIONS}
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="全部状态"
            />
          </div>

          {/* 5. 所属团队（多选 + 搜索） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属团队 (多选)
            </label>
            <MultiSelect
              options={teamOptions}
              value={selectedTeams}
              onChange={setSelectedTeams}
              placeholder="请选择所属团队"
              searchable={true}
            />
          </div>

          {/* 6. 所属业务员（文本框） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属业务员
            </label>
            <div className="relative">
              <input
                type="text"
                value={salespersonFilter}
                onChange={(e) => setSalespersonFilter(e.target.value)}
                placeholder="请输入业务员姓名..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-xs transition-all placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 7. 活动标签（多选 + 搜索） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动标签 (多选)
            </label>
            <MultiSelect
              options={tagOptions}
              value={selectedTags}
              onChange={setSelectedTags}
              placeholder="请选择活动标签"
              searchable={true}
            />
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 4. 列表操作栏（导入补贴文件、导出） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
          <CircleDollarSign size={17} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">商户补贴明细列表</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredSubsidies.length}</strong> 条记录)
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* 导入补贴文件按钮 */}
          {hasButton('btn:bank-act:subsidy:import') && (
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Upload size={14} />
              导入补贴文件
            </button>
          )}

          {/* 导出按钮 */}
          {hasButton('btn:bank-act:subsidy:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出
            </button>
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1. 商户列表内容（15 列，严格对齐顺序） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-36 font-mono">三方商户号</th>
                <th className="p-3 w-48">商户名称</th>
                <th className="p-3 w-28">所属通道</th>
                <th className="p-3 w-32 font-mono">补贴周期起始</th>
                <th className="p-3 w-32 font-mono">补贴周期结束</th>
                <th className="p-3 w-36 font-mono">商户补贴生效</th>
                <th className="p-3 text-right w-32 font-mono">周期总额度</th>
                <th className="p-3 text-right w-32 font-mono">周期剩余额度</th>
                <th className="p-3 w-36">活动标签</th>
                <th className="p-3 text-center w-24">商户状态</th>
                <th className="p-3 text-center w-28">商户补贴状态</th>
                <th className="p-3 w-32">团队</th>
                <th className="p-3 w-28">所属业务员</th>
                <th className="p-3 text-center w-28">更新方式</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-40">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedSubsidies.length > 0 ? (
                paginatedSubsidies.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                    {/* 1. 三方商户号 */}
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', s.thirdPartyMerchantNo)}
                    </td>

                    {/* 2. 商户名称 */}
                    <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                      {formatFieldValue(PAGE_PATH, 'merchantName', s.merchantName)}
                    </td>

                    {/* 3. 所属通道 */}
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[11px] border border-blue-200/60 dark:border-blue-800/60">
                        {s.channel}
                      </span>
                    </td>

                    {/* 4. 补贴周期起始 */}
                    <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                      {s.subsidyCycleStartTime || '—'}
                    </td>

                    {/* 5. 补贴周期结束 */}
                    <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                      {s.subsidyCycleEndTime || '—'}
                    </td>

                    {/* 6. 商户补贴生效 */}
                    <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                      {s.subsidyEffectiveTime || '—'}
                    </td>

                    {/* 7. 周期总额度 */}
                    <td className="p-3 text-right font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {formatAmount(s.currentCycleTotalQuota)}
                    </td>

                    {/* 8. 周期剩余额度 */}
                    <td className="p-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatAmount(s.currentCycleRemainingQuota)}
                    </td>

                    {/* 9. 活动标签 */}
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 font-medium text-[11px] border border-purple-200/80 dark:border-purple-800/80">
                        {s.activityTag || '—'}
                      </span>
                    </td>

                    {/* 10. 商户状态 (正常 / 已清除) */}
                    <td className="p-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          s.merchantStatus === 'cleared'
                            ? 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        {s.merchantStatus === 'cleared' ? '已清除' : '正常'}
                      </span>
                    </td>

                    {/* 11. 商户补贴状态 (生效中 / 失效 / 未生效) */}
                    <td className="p-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          s.subsidyStatus === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            s.subsidyStatus === 'active' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {s.subsidyStatus === 'active' ? '生效中' : '失效'}
                      </span>
                    </td>

                    {/* 12. 团队 */}
                    <td className="p-3 text-slate-600 dark:text-zinc-300">
                      {s.team || '—'}
                    </td>

                    {/* 13. 所属业务员 */}
                    <td className="p-3 text-slate-600 dark:text-zinc-300">
                      {s.salespersonName || '—'}
                    </td>

                    {/* 14. 更新方式 */}
                    <td className="p-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                          s.updateMethod === 'API接口获取'
                            ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                            : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border-slate-200 dark:border-zinc-700'
                        }`}
                      >
                        {s.updateMethod || '文件导入'}
                      </span>
                    </td>

                    {/* 15. 操作 (查看历史补贴、详情) */}
                    <td className="p-3 text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                      <div className="flex items-center justify-center gap-3">
                        {/* 查看历史补贴 */}
                        <button
                          type="button"
                          onClick={() => setHistoryModalItem(s)}
                          className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-xs hover:underline cursor-pointer"
                        >
                          查看历史补贴
                        </button>

                        {/* 详情 */}
                        <button
                          type="button"
                          onClick={() => setDetailItem(s)}
                          className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-xs hover:underline cursor-pointer"
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={15} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <Store size={28} className="text-slate-300 dark:text-zinc-700" />
                      <p>暂无符合条件的商户补贴数据</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页组件 */}
        {filteredSubsidies.length > 0 && (
          <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
            <Pagination
              currentPage={currentPage}
              totalItems={filteredSubsidies.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 查看详情弹窗（严格对齐截图 2 media_1787297895344.png） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  商户详情 · {detailItem.merchantName}
                </h3>
                <p className="text-slate-400 font-mono text-xs mt-0.5">
                  商户号: {detailItem.thirdPartyMerchantNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗主体内容（两列网格排版，严格对齐截图 2） */}
            <div className="flex-1 overflow-y-auto pr-1">
              <div className="bg-slate-50/50 dark:bg-zinc-800/30 rounded-2xl border border-slate-100 dark:border-zinc-800/80 p-5 divide-y divide-slate-200/60 dark:divide-zinc-800">
                {/* 第 1 行: 三方商户号 | 商户名称 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 first:pt-0">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">三方商户号</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {detailItem.thirdPartyMerchantNo}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户名称</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.merchantName}</span>
                  </div>
                </div>

                {/* 第 2 行: 所属通道 | 补贴周期起始 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属通道</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.channel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">补贴周期起始</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {detailItem.subsidyCycleStartTime || '—'}
                    </span>
                  </div>
                </div>

                {/* 第 3 行: 补贴周期结束 | 商户补贴生效 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">补贴周期结束</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {detailItem.subsidyCycleEndTime || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户补贴生效</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {detailItem.subsidyEffectiveTime || '—'}
                    </span>
                  </div>
                </div>

                {/* 第 4 行: 当前周期总额度 | 当前周期剩余额度 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">当前周期总额度</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {formatAmount(detailItem.currentCycleTotalQuota)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">当前周期剩余额度</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatAmount(detailItem.currentCycleRemainingQuota)}
                    </span>
                  </div>
                </div>

                {/* 第 5 行: 活动标签 | 商户状态 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">活动标签</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.activityTag || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户状态</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.merchantStatus === 'cleared' ? '已清除' : '正常'}
                    </span>
                  </div>
                </div>

                {/* 第 6 行: 商户补贴状态 | 团队 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户补贴状态</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.subsidyStatus === 'active' ? '生效中' : '失效'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">团队</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.team || '—'}</span>
                  </div>
                </div>

                {/* 第 7 行: 营长 | 连长 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">营长</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.battalionCommander || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">连长</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.companyCommander || '—'}
                    </span>
                  </div>
                </div>

                {/* 第 8 行: 业务员姓名 | 业务员手机号 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">业务员姓名</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.salespersonName || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">业务员手机号</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {detailItem.salespersonPhone || detailItem.salespersonAccount || '—'}
                    </span>
                  </div>
                </div>

                {/* 第 9 行: 更新方式/时间 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">更新方式/时间</span>
                    <span className="text-slate-800 dark:text-zinc-200">
                      {detailItem.updateMethod || '文件导入'} {detailItem.updateTime ? `(${detailItem.updateTime})` : ''}
                    </span>
                  </div>
                  <div />
                </div>
              </div>
            </div>

            {/* 弹窗底部操作 */}
            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 2. 历史补贴数据弹窗（严格对齐截图 3 media_1787297957738.png） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">历史补贴数据</h3>
                <p className="text-slate-400 text-xs mt-0.5">
                  商户：{historyModalItem.merchantName}（{historyModalItem.thirdPartyMerchantNo}）
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗表格内容（严格对齐截图 3） */}
            <div className="flex-1 overflow-y-auto">
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs overflow-hidden">
                <table className="w-full text-left whitespace-nowrap">
                  <thead className="bg-slate-50 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 font-bold border-b border-slate-200/80 dark:border-zinc-800">
                    <tr>
                      <th className="p-3.5 font-bold">补贴周期起始时间</th>
                      <th className="p-3.5 font-bold">商户补贴生效时间</th>
                      <th className="p-3.5 font-bold">补贴周期结束时间</th>
                      <th className="p-3.5 font-bold text-right">当期总额度</th>
                      <th className="p-3.5 font-bold text-right">当期使用额度</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                    {(historyModalItem.historySubsidy || []).length > 0 ? (
                      historyModalItem.historySubsidy!.map((hp, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 font-mono">
                          <td className="p-3.5 text-slate-800 dark:text-zinc-200">{hp.subsidyCycleStartTime}</td>
                          <td className="p-3.5 text-slate-800 dark:text-zinc-200">{hp.subsidyEffectiveTime}</td>
                          <td className="p-3.5 text-slate-800 dark:text-zinc-200">{hp.subsidyCycleEndTime}</td>
                          <td className="p-3.5 text-right font-bold text-slate-900 dark:text-zinc-100">
                            {parseFloat(hp.currentCycleTotalQuota || '0').toFixed(2)}
                          </td>
                          <td className="p-3.5 text-right font-bold text-slate-900 dark:text-zinc-100">
                            {parseFloat(hp.currentCycleUsedQuota || '0').toFixed(2)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-400 dark:text-zinc-500">
                          <div className="flex flex-col items-center gap-1.5">
                            <History size={24} className="text-slate-300 dark:text-zinc-700" />
                            <p>该商户暂无往期历史补贴记录</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 弹窗底部操作 */}
            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 4. 导入补贴文件弹窗（严格对齐截图 1 media_1787297688538.png） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">导入补贴文件</h3>
                <p className="text-slate-500 dark:text-zinc-400 text-xs mt-1">
                  支持同时上传多个文件，并为每个文件匹配对应的支付通道（仅限非API的7家）。
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* 弹窗主体内容（文件匹配行列表，对齐截图 1） */}
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              {importFileRows.map((row, idx) => (
                <div
                  key={row.id}
                  className="p-3.5 bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200 dark:border-zinc-700/80 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs"
                >
                  {/* 左侧：选择文件按钮与文件名 */}
                  <div className="flex items-center gap-3 flex-1 min-w-0 w-full">
                    <input
                      type="file"
                      ref={(el) => (rowFileInputRefs.current[row.id] = el)}
                      onChange={(e) => handleRowFileChange(row.id, e)}
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => rowFileInputRefs.current[row.id]?.click()}
                      className="px-3.5 py-2 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 rounded-xl font-medium text-xs shadow-2xs transition-colors cursor-pointer shrink-0"
                    >
                      选择文件
                    </button>
                    <span
                      className={`truncate text-xs ${
                        row.fileName
                          ? 'text-slate-800 dark:text-zinc-200 font-semibold'
                          : 'text-slate-400 dark:text-zinc-500'
                      }`}
                      title={row.fileName || '未选择任何文件'}
                    >
                      {row.fileName || '未选择任何文件'}
                    </span>
                  </div>

                  {/* 右侧：通道选择下拉框 */}
                  <div className="w-full sm:w-44 shrink-0">
                    <MD3SingleSelect
                      options={NON_API_CHANNEL_OPTIONS}
                      value={row.channel}
                      onChange={(val) => handleRowChannelChange(row.id, val)}
                      placeholder="选择通道"
                      searchable={true}
                    />
                  </div>
                </div>
              ))}

              {/* 增减按钮（+ 添加文件、× 移除最后一行） */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleAddImportRow}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 border border-slate-300 dark:border-zinc-700 rounded-xl font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer text-xs"
                >
                  <Plus size={13} />
                  添加文件
                </button>

                {importFileRows.length > 1 && (
                  <button
                    type="button"
                    onClick={handleRemoveLastImportRow}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 border border-rose-200 dark:border-rose-900/60 rounded-xl font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-xs"
                  >
                    <X size={13} />
                    移除最后一行
                  </button>
                )}
              </div>
            </div>

            {/* 弹窗底部操作与异步解析提示（对齐截图 1） */}
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors cursor-pointer"
                >
                  确认导入
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-5 py-2 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium transition-colors cursor-pointer"
                >
                  取消
                </button>
              </div>

              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                导入后系统将异步解析，列表自动刷新。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
