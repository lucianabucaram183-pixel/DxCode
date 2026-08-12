import React, { useState, useMemo } from 'react';
import {
  useSoftwareMarketStore,
  SoftwareMarketItem,
  SoftwareSource,
  StatusType,
} from '../../store/useSoftwareMarketStore';
import Pagination from '../../components/ui/Pagination';
import {
  Search,
  RotateCcw,
  Plus,
  Store,
  Settings2,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
  X,
  Package,
  Layers,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Filter
} from 'lucide-react';

const SOURCE_OPTIONS: SoftwareSource[] = ['慧徕店', '多鑫创联', '象过河'];

export default function SoftwareMarket() {
  const { softwareList, toggleSoftwareStatus, toggleServiceStatus, addSoftware } =
    useSoftwareMarketStore();

  // Toast notification
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ──── Filter state ────
  const [searchName, setSearchName] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedSources, setSelectedSources] = useState<SoftwareSource[]>([
    '慧徕店',
    '多鑫创联',
    '象过河',
  ]);

  // ──── Pagination state ────
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ──── Modals state ────
  // Modal 1: Add Software Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSource, setNewSource] = useState<SoftwareSource | ''>('');
  const [newSoftwareId, setNewSoftwareId] = useState('');
  const [newSoftwareName, setNewSoftwareName] = useState('');
  const [addFormError, setAddFormError] = useState('');

  // Modal 2: Detail / Config Modal (viewMode = 'detail' | 'config')
  const [activeModalItem, setActiveModalItem] = useState<SoftwareMarketItem | null>(null);
  const [viewMode, setViewMode] = useState<'detail' | 'config'>('detail');

  // Toggle Source Filter Multi-Select
  const handleToggleSource = (source: SoftwareSource) => {
    setSelectedSources((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    );
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearchName('');
    setFilterStatus('all');
    setSelectedSources(['慧徕店', '多鑫创联', '象过河']);
    setCurrentPage(1);
  };

  // Filtered List
  const filteredList = useMemo(() => {
    return softwareList.filter((item) => {
      // Filter by Name
      if (searchName && !item.softwareName.toLowerCase().includes(searchName.toLowerCase()) && !item.softwareId.toLowerCase().includes(searchName.toLowerCase())) {
        return false;
      }
      // Filter by Status
      if (filterStatus !== 'all' && item.softwareStatus !== filterStatus) {
        return false;
      }
      // Filter by Multi-Select Source
      if (selectedSources.length > 0 && !selectedSources.includes(item.softwareSource)) {
        return false;
      }
      return true;
    });
  }, [softwareList, searchName, filterStatus, selectedSources]);

  // Paginated List
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  // Handle Submit New Software
  const handleAddSoftwareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddFormError('');

    if (!newSource) {
      setAddFormError('【必填项】请选择软件来源！');
      return;
    }
    if (!newSoftwareId.trim()) {
      setAddFormError('【必填项】请输入软件Id！');
      return;
    }

    addSoftware({
      softwareSource: newSource as SoftwareSource,
      softwareId: newSoftwareId.trim(),
      softwareName: newSoftwareName.trim() || `${newSource}系统-${newSoftwareId.trim()}`,
      softwareStatus: '启用',
    });

    showToast(`软件Id [${newSoftwareId.trim()}] 创建成功！`, 'success');
    setIsAddModalOpen(false);
    setNewSource('');
    setNewSoftwareId('');
    setNewSoftwareName('');
    setAddFormError('');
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
                ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/80 dark:border-amber-800 dark:text-amber-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? <XCircle size={16} /> : toastMsg.type === 'info' ? <AlertCircle size={16} /> : <CheckCircle size={16} />}
            {toastMsg.text}
          </div>
        </div>
      )}

      {/* ──── Filter Section ──── */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Filter 1: 软件名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">软件名称 / 软件Id</label>
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchName}
                onChange={(e) => {
                  setSearchName(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="搜索软件名称或软件Id"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
              />
            </div>
          </div>

          {/* Filter 2: 软件状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">软件状态</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer font-medium"
            >
              <option value="all">全部状态</option>
              <option value="启用">启用</option>
              <option value="禁用">禁用</option>
            </select>
          </div>

          {/* Filter 3: 软件来源 (支持多选) */}
          <div className="lg:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
              <Filter size={13} className="text-primary-500" />
              软件来源 (多选)
            </label>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {SOURCE_OPTIONS.map((src) => {
                const isSelected = selectedSources.includes(src);
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleToggleSource(src)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                        : 'bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-700'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-slate-300 dark:bg-zinc-600'}`} />
                    {src}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            onClick={() => setCurrentPage(1)}
            className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Search size={14} /> 筛选
          </button>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw size={14} /> 重置
          </button>
        </div>
      </div>

      {/* ──── Table Container & Action Bar ──── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        {/* Action Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <Store size={18} className="text-primary-500" />
            软件市场列表
          </div>

          <button
            onClick={() => {
              setIsAddModalOpen(true);
              setAddFormError('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus size={16} />
            新增软件
          </button>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                <th className="p-3.5 whitespace-nowrap">软件来源</th>
                <th className="p-3.5 font-mono whitespace-nowrap">软件Id</th>
                <th className="p-3.5 whitespace-nowrap">软件名称</th>
                <th className="p-3.5 whitespace-nowrap">软件状态</th>
                <th className="p-3.5 text-right whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedList.length > 0 ? (
                paginatedList.map((item, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  const isEnabled = item.softwareStatus === '启用';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold border text-xs ${
                            item.softwareSource === '慧徕店'
                              ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                              : item.softwareSource === '多鑫创联'
                              ? 'bg-primary-500/10 text-primary-600 border-primary-500/20'
                              : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                          }`}
                        >
                          {item.softwareSource}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{item.softwareId}</td>
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white">{item.softwareName}</td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                            isEnabled
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                          }`}
                        >
                          {item.softwareStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex justify-end items-center gap-2">
                          {/* Toggle Status Button */}
                          <button
                            onClick={() => {
                              toggleSoftwareStatus(item.id);
                              showToast(
                                `软件 [${item.softwareName}] 状态已切换为: ${isEnabled ? '禁用' : '启用'}`,
                                isEnabled ? 'info' : 'success'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                              isEnabled
                                ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800'
                            }`}
                          >
                            {isEnabled ? '禁用' : '启用'}
                          </button>

                          {/* 配置 Button */}
                          <button
                            onClick={() => {
                              setActiveModalItem(item);
                              setViewMode('config');
                            }}
                            className="px-2.5 py-1 bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800 hover:bg-primary-100 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Settings2 size={13} />
                            配置
                          </button>

                          {/* 详情 Button */}
                          <button
                            onClick={() => {
                              setActiveModalItem(item);
                              setViewMode('detail');
                            }}
                            className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Eye size={13} />
                            详情
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 italic">
                    暂无符合条件的软件数据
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
      {/* MODAL 1: 新增软件 (必填来源和软件Id) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-md w-full p-6 space-y-4 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus size={18} className="text-primary-500" />
                新增软件档案
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {addFormError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200 rounded-xl flex items-center gap-2 font-semibold">
                <AlertCircle size={16} />
                {addFormError}
              </div>
            )}

            <form onSubmit={handleAddSoftwareSubmit} className="space-y-4">
              {/* 必填 1: 软件来源 */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 font-bold mr-1">*</span>软件来源
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SOURCE_OPTIONS.map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => {
                        setNewSource(src);
                        if (addFormError) setAddFormError('');
                      }}
                      className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer text-center ${
                        newSource === src
                          ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                          : 'bg-slate-50 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                      }`}
                    >
                      {src}
                    </button>
                  ))}
                </div>
              </div>

              {/* 必填 2: 软件Id */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  <span className="text-rose-500 font-bold mr-1">*</span>软件Id
                </label>
                <input
                  type="text"
                  value={newSoftwareId}
                  onChange={(e) => {
                    setNewSoftwareId(e.target.value);
                    if (addFormError) setAddFormError('');
                  }}
                  placeholder="请输入唯一软件Id (例如: HLD-POS-9901)"
                  className="w-full p-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono font-bold"
                />
              </div>

              {/* 选填: 软件名称 */}
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  软件名称
                </label>
                <input
                  type="text"
                  value={newSoftwareName}
                  onChange={(e) => setNewSoftwareName(e.target.value)}
                  placeholder="例如: 慧徕店智能餐饮SaaS管理系统"
                  className="w-full p-2.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  提交新增
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: 详情与配置 Modal (Requirement 2 & 3: 详情页隐藏操作列，配置页显示操作列) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {activeModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl max-w-3xl w-full p-6 space-y-5 text-xs">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {viewMode === 'config' ? (
                  <>
                    <Settings2 size={18} className="text-primary-500" />
                    软件功能配置与增值服务管理
                  </>
                ) : (
                  <>
                    <Eye size={18} className="text-blue-500" />
                    软件详情与增值服务明细
                  </>
                )}
              </h3>

              <div className="flex items-center gap-2">
                {/* Switch between config / detail within modal */}
                <div className="flex bg-slate-100 dark:bg-zinc-800 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    onClick={() => setViewMode('detail')}
                    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'detail' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    详情视图
                  </button>
                  <button
                    onClick={() => setViewMode('config')}
                    className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'config' ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    配置模式
                  </button>
                </div>

                <button
                  onClick={() => setActiveModalItem(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors ml-2"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Section 1: 软件信息 (包含列表所有内容) */}
            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80 space-y-3">
              <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Package size={16} className="text-primary-500" />
                软件基础信息
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">软件来源</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold border text-xs inline-block ${
                      activeModalItem.softwareSource === '慧徕店'
                        ? 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                        : activeModalItem.softwareSource === '多鑫创联'
                        ? 'bg-primary-500/10 text-primary-600 border-primary-500/20'
                        : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                    }`}
                  >
                    {activeModalItem.softwareSource}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5">软件Id</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">{activeModalItem.softwareId}</span>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5">软件名称</span>
                  <span className="font-bold text-slate-900 dark:text-white">{activeModalItem.softwareName}</span>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5">软件状态</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold border inline-block ${
                      activeModalItem.softwareStatus === '启用'
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                    }`}
                  >
                    {activeModalItem.softwareStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Section 2: 增值服务信息 */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-500" />
                  增值服务信息
                </div>

                {viewMode === 'detail' && (
                  <span className="text-xs text-slate-400 italic">
                    (当前为详情模式，增值服务操作列已隐藏)
                  </span>
                )}
                {viewMode === 'config' && (
                  <span className="text-xs text-primary-600 font-semibold">
                    (当前为配置模式，可在右侧操作列控制增值服务启用/禁用)
                  </span>
                )}
              </div>

              {/* 增值服务数据表格 */}
              <div className="border border-slate-200 dark:border-zinc-700 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 font-semibold border-b border-slate-200 dark:border-zinc-700">
                    <tr>
                      <th className="p-3 font-mono">增值服务编号</th>
                      <th className="p-3">增值服务名称</th>
                      <th className="p-3">增值服务描述</th>
                      <th className="p-3">增值服务状态</th>
                      <th className="p-3 font-mono">首次激活时间</th>
                      {/* 详情页隐藏操作列，配置页显示操作列 */}
                      {viewMode === 'config' && <th className="p-3 text-right">操作</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {activeModalItem.services && activeModalItem.services.length > 0 ? (
                      activeModalItem.services.map((svc) => {
                        const isSvcEnabled = svc.serviceStatus === '启用';

                        return (
                          <tr key={svc.serviceNo} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                            <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{svc.serviceNo}</td>
                            <td className="p-3 font-bold text-slate-900 dark:text-white">{svc.serviceName}</td>
                            <td className="p-3 text-slate-500 dark:text-zinc-400 max-w-xs">{svc.serviceDesc}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full font-semibold border ${
                                  isSvcEnabled
                                    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                    : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                                }`}
                              >
                                {svc.serviceStatus}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-400">{svc.firstActivatedTime}</td>
                            
                            {/* 配置页显示操作列 */}
                            {viewMode === 'config' && (
                              <td className="p-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    toggleServiceStatus(activeModalItem.id, svc.serviceNo);
                                    showToast(
                                      `增值服务 [${svc.serviceName}] 状态更改为: ${isSvcEnabled ? '禁用' : '启用'}`,
                                      isSvcEnabled ? 'info' : 'success'
                                    );
                                    // Update local modal item view reference
                                    setActiveModalItem((prev) => {
                                      if (!prev) return null;
                                      return {
                                        ...prev,
                                        services: prev.services.map((s) =>
                                          s.serviceNo === svc.serviceNo
                                            ? {
                                                ...s,
                                                serviceStatus: isSvcEnabled ? '禁用' : '启用',
                                                firstActivatedTime:
                                                  !isSvcEnabled && (s.firstActivatedTime === '未激活' || !s.firstActivatedTime)
                                                    ? new Date().toLocaleString()
                                                    : s.firstActivatedTime,
                                              }
                                            : s
                                        ),
                                      };
                                    });
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer ${
                                    isSvcEnabled
                                      ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800'
                                      : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800'
                                  }`}
                                >
                                  {isSvcEnabled ? '禁用' : '启用'}
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={viewMode === 'config' ? 6 : 5} className="p-6 text-center text-slate-400 italic">
                          该软件暂未配置增值服务项目
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                onClick={() => setActiveModalItem(null)}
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
