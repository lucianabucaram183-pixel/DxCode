import React, { useState, useMemo } from 'react';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { usePermission } from '../../hooks/usePermission';
import { ActivityTagItem, CustomFieldConfig, BranchNoticeConfig } from '../../types/bankActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import * as XLSX from 'xlsx';
import {
  Tag,
  Search,
  RotateCcw,
  Download,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  AlertCircle,
  Sparkles,
  ChevronRight,
  Sliders,
  FileText,
  Building2,
  Layers,
  FileUp,
} from 'lucide-react';

export default function ActivityTagsPage() {
  const PAGE_PATH = '/bank-activity/tags';
  const { tags, addTag, updateTag, toggleTagStatus, deleteTag } = useBankActivityStore();
  const { hasButton, hasField, currentUser } = usePermission();

  // ─── 筛选条件 ───
  const [nameFilter, setNameFilter] = useState('');
  const [codeFilter, setCodeFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [timeRange, setTimeRange] = useState<[string, string]>(['', '']);

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 弹窗状态 ───
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<ActivityTagItem | null>(null);
  const [tagForm, setTagForm] = useState<Partial<ActivityTagItem>>({});
  const [activeTab, setActiveTab] = useState<'basic' | 'customFields' | 'notices'>('basic');
  const [deleteTarget, setDeleteTarget] = useState<ActivityTagItem | null>(null);

  // ─── 筛选数据 ───
  const filteredTags = useMemo(() => {
    return tags.filter((t) => {
      if (nameFilter && !t.tagName.toLowerCase().includes(nameFilter.toLowerCase().trim())) {
        return false;
      }
      if (codeFilter && !t.tagCode.toLowerCase().includes(codeFilter.toLowerCase().trim())) {
        return false;
      }
      if (channelFilter && t.supportedChannel !== channelFilter) {
        return false;
      }
      if (statusFilter && t.status !== statusFilter) {
        return false;
      }
      if (timeRange[0] && t.createdAt < timeRange[0]) {
        return false;
      }
      if (timeRange[1] && t.createdAt > `${timeRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [tags, nameFilter, codeFilter, channelFilter, statusFilter, timeRange]);

  const paginatedTags = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTags.slice(start, start + pageSize);
  }, [filteredTags, currentPage, pageSize]);

  const handleResetFilters = () => {
    setNameFilter('');
    setCodeFilter('');
    setChannelFilter('');
    setStatusFilter('');
    setTimeRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 打开新增 / 编辑弹窗 ───
  const openAddModal = () => {
    setEditingTag(null);
    setTagForm({
      tagName: '',
      tagCode: `TAG_${Date.now().toString(36).toUpperCase()}`,
      supportedChannel: '国通',
      isZhongyuanBank: false,
      is18ActivityTag: false,
      isPushNotification: true,
      status: 'active',
      region: ['全国'],
      channelActivityCode: '',
      headOfficeBankCode: '',
      headOfficeBankName: '中原银行总行',
      customFields: [
        { id: `cf_${Date.now()}_1`, fieldName: '客户经理姓名', fieldType: 'text', isRequired: true },
        { id: `cf_${Date.now()}_2`, fieldName: '客户经理工号', fieldType: 'text', isRequired: true },
      ],
      branchNotices: [
        { branchKey: 'ALL', branchName: '总行机构', isHeadBank: true, isPushNotice: true, noticeFileName: '' },
      ],
    });
    setActiveTab('basic');
    setIsModalOpen(true);
  };

  const openEditModal = (item: ActivityTagItem) => {
    setEditingTag(item);
    setTagForm({
      ...item,
      customFields: item.customFields ? [...item.customFields] : [],
      branchNotices: item.branchNotices ? [...item.branchNotices] : [],
    });
    setActiveTab('basic');
    setIsModalOpen(true);
  };

  // ─── 自定义字段增删 ───
  const handleAddCustomField = () => {
    const newField: CustomFieldConfig = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fieldName: '',
      fieldType: 'text',
      isRequired: false,
    };
    setTagForm({
      ...tagForm,
      customFields: [...(tagForm.customFields || []), newField],
    });
  };

  const handleRemoveCustomField = (id: string) => {
    setTagForm({
      ...tagForm,
      customFields: (tagForm.customFields || []).filter((f) => f.id !== id),
    });
  };

  const handleCustomFieldChange = (id: string, key: keyof CustomFieldConfig, val: any) => {
    setTagForm({
      ...tagForm,
      customFields: (tagForm.customFields || []).map((f) => (f.id === id ? { ...f, [key]: val } : f)),
    });
  };

  // ─── 告知书机构增删 ───
  const handleAddBranchNotice = () => {
    const newBranch: BranchNoticeConfig = {
      branchKey: `BR_${Date.now().toString(36).toUpperCase()}`,
      branchName: '新分行/支行',
      isHeadBank: false,
      isPushNotice: true,
      noticeFileName: '',
    };
    setTagForm({
      ...tagForm,
      branchNotices: [...(tagForm.branchNotices || []), newBranch],
    });
  };

  const handleRemoveBranchNotice = (branchKey: string) => {
    setTagForm({
      ...tagForm,
      branchNotices: (tagForm.branchNotices || []).filter((b) => b.branchKey !== branchKey),
    });
  };

  const handleBranchNoticeChange = (branchKey: string, key: keyof BranchNoticeConfig, val: any) => {
    setTagForm({
      ...tagForm,
      branchNotices: (tagForm.branchNotices || []).map((b) => (b.branchKey === branchKey ? { ...b, [key]: val } : b)),
    });
  };

  // ─── 保存标签 ───
  const handleSaveTag = () => {
    if (!tagForm.tagName?.trim()) {
      showToast('标签名称为必填项！', 'error');
      return;
    }

    if (editingTag) {
      updateTag(editingTag.id, tagForm, currentUser.name);
      showToast(`活动标签【${tagForm.tagName}】已成功修改！`, 'success');
    } else {
      addTag(tagForm, currentUser.name);
      showToast(`已成功创建新活动标签【${tagForm.tagName}】！`, 'success');
    }

    setIsModalOpen(false);
  };

  // ─── 导出 Excel ───
  const handleExportExcel = () => {
    if (filteredTags.length === 0) {
      showToast('暂无标签数据可导出！', 'info');
      return;
    }

    const data = filteredTags.map((t, idx) => ({
      '序号': idx + 1,
      '标签名称': t.tagName,
      '标签编码': t.tagCode,
      '所属通道': t.supportedChannel,
      '适配总行': t.headOfficeBankName || '—',
      '通道活动编码': t.channelActivityCode || '—',
      '是否中原银行': t.isZhongyuanBank ? '是' : '否',
      '是否18活动标签': t.is18ActivityTag ? '是' : '否',
      '状态': t.status === 'active' ? '启用' : '禁用',
      '创建人': t.creator,
      '创建时间': t.createdAt,
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '活动标签列表');
    XLSX.writeFile(wb, `活动标签列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条标签数据！`, 'success');
  };

  return (
    <div className="p-6 space-y-5">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* 头部标题 & 操作 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 bg-primary-500/10 text-primary-500 rounded-xl">
              <Tag size={22} />
            </div>
            活动标签配置
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {hasButton('btn:bank-act:tag:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出标签列表
            </button>
          )}

          {hasButton('btn:bank-act:tag:add') && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Plus size={15} />
              新建活动标签
            </button>
          )}
        </div>
      </div>

      {/* 筛选面板 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              标签名称
            </label>
            <input
              type="text"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              placeholder="请输入标签名称关键字..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              标签编码
            </label>
            <input
              type="text"
              value={codeFilter}
              onChange={(e) => setCodeFilter(e.target.value)}
              placeholder="请输入标签编码..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道
            </label>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs cursor-pointer"
            >
              <option value="">全部通道</option>
              <option value="国通">国通</option>
              <option value="易生">易生</option>
              <option value="银盛">银盛</option>
              <option value="乐刷">乐刷</option>
              <option value="富友">富友</option>
              <option value="拉卡拉">拉卡拉</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              标签状态
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs cursor-pointer"
            >
              <option value="">全部状态</option>
              <option value="active">启用</option>
              <option value="inactive">禁用</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              创建时间
            </label>
            <DateRangePicker
              startDate={timeRange[0]}
              endDate={timeRange[1]}
              onChange={(s, e) => setTimeRange([s, e])}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-1 border-t border-slate-100 dark:border-zinc-800 text-xs">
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

      {/* 数据列表 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3.5 text-center w-14 font-mono">序号</th>
                <th className="p-3.5">标签名称</th>
                <th className="p-3.5 font-mono">标签编码</th>
                <th className="p-3.5">所属通道</th>
                <th className="p-3.5">适配总行</th>
                <th className="p-3.5 text-center">中原银行</th>
                <th className="p-3.5 text-center">18活动标签</th>
                <th className="p-3.5 text-center">状态</th>
                <th className="p-3.5 font-mono">创建时间</th>
                <th className="p-3.5 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedTags.length > 0 ? (
                paginatedTags.map((tag, idx) => (
                  <tr key={tag.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                    <td className="p-3.5 text-center text-slate-400 font-mono">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Tag size={13} className="text-purple-500" />
                        <span>{tag.tagName}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        通道编号: {tag.channelActivityCode || '—'}
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-purple-600 dark:text-purple-400 font-semibold">
                      {tag.tagCode}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[11px]">
                        {tag.supportedChannel}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-700 dark:text-zinc-300">
                      {tag.headOfficeBankName || '—'}
                    </td>
                    <td className="p-3.5 text-center">
                      {tag.isZhongyuanBank ? (
                        <span className="text-emerald-600 font-bold">是</span>
                      ) : (
                        <span className="text-slate-400">否</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      {tag.is18ActivityTag ? (
                        <span className="text-emerald-600 font-bold">是</span>
                      ) : (
                        <span className="text-slate-400">否</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      {hasButton('btn:bank-act:tag:toggle-status') ? (
                        <button
                          type="button"
                          onClick={() => toggleTagStatus(tag.id)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors border ${
                            tag.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800'
                          }`}
                        >
                          {tag.status === 'active' ? '启用中' : '已停用'}
                        </button>
                      ) : (
                        <span className="text-slate-500 font-semibold">
                          {tag.status === 'active' ? '启用中' : '已停用'}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono text-slate-400 text-[11px]">
                      {tag.createdAt}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {hasButton('btn:bank-act:tag:edit') && (
                          <button
                            type="button"
                            onClick={() => openEditModal(tag)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 hover:bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-400 rounded-lg font-semibold text-[11px] cursor-pointer"
                          >
                            <Edit size={12} />
                            编辑
                          </button>
                        )}
                        {hasButton('btn:bank-act:tag:delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tag)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400 rounded-lg font-semibold text-[11px] cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的活动标签
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页器 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredTags.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: 新建 / 编辑活动标签 (含基础信息、自定义字段、告知书解耦配置) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Tag size={18} className="text-primary-500" />
                {editingTag ? '编辑活动标签配置' : '新建活动标签'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs 切换 */}
            <div className="flex items-center gap-2 bg-slate-100 dark:bg-zinc-800 p-1 rounded-2xl w-fit">
              <button
                type="button"
                onClick={() => setActiveTab('basic')}
                className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  activeTab === 'basic'
                    ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                1. 基础信息配置
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('customFields')}
                className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'customFields'
                    ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Sliders size={13} />
                2. 附加信息自定义字段 ({tagForm.customFields?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notices')}
                className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'notices'
                    ? 'bg-white dark:bg-zinc-900 text-primary-600 dark:text-primary-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText size={13} />
                3. 各机构政策告知书 ({tagForm.branchNotices?.length || 0})
              </button>
            </div>

            {/* Tab 1: 基础属性 */}
            {activeTab === 'basic' && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      <span className="text-rose-500 mr-0.5">*</span>活动标签名称
                    </label>
                    <input
                      type="text"
                      value={tagForm.tagName || ''}
                      onChange={(e) => setTagForm({ ...tagForm, tagName: e.target.value })}
                      placeholder="例如：中原银行2026餐饮惠民补息..."
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      标签编码
                    </label>
                    <input
                      type="text"
                      value={tagForm.tagCode || ''}
                      onChange={(e) => setTagForm({ ...tagForm, tagCode: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      所属通道
                    </label>
                    <select
                      value={tagForm.supportedChannel || '国通'}
                      onChange={(e) => setTagForm({ ...tagForm, supportedChannel: e.target.value })}
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                    >
                      <option value="国通">国通</option>
                      <option value="易生">易生</option>
                      <option value="银盛">银盛</option>
                      <option value="乐刷">乐刷</option>
                      <option value="富友">富友</option>
                      <option value="拉卡拉">拉卡拉</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      适配总行
                    </label>
                    <input
                      type="text"
                      value={tagForm.headOfficeBankName || ''}
                      onChange={(e) => setTagForm({ ...tagForm, headOfficeBankName: e.target.value })}
                      placeholder="中原银行总行..."
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      通道活动编号
                    </label>
                    <input
                      type="text"
                      value={tagForm.channelActivityCode || ''}
                      onChange={(e) => setTagForm({ ...tagForm, channelActivityCode: e.target.value })}
                      placeholder="通道侧分配的活动编码..."
                      className="w-full px-3.5 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-2xl border border-slate-100 dark:border-zinc-700/60 grid grid-cols-3 gap-4">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(tagForm.isZhongyuanBank)}
                      onChange={(e) => setTagForm({ ...tagForm, isZhongyuanBank: e.target.checked })}
                      className="accent-primary-500 rounded"
                    />
                    <span className="font-semibold">是否中原银行</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(tagForm.is18ActivityTag)}
                      onChange={(e) => setTagForm({ ...tagForm, is18ActivityTag: e.target.checked })}
                      className="accent-primary-500 rounded"
                    />
                    <span className="font-semibold">是否18活动标签</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(tagForm.isPushNotification)}
                      onChange={(e) => setTagForm({ ...tagForm, isPushNotification: e.target.checked })}
                      className="accent-primary-500 rounded"
                    />
                    <span className="font-semibold">是否推送通知</span>
                  </label>
                </div>
              </div>
            )}

            {/* Tab 2: 附加信息自定义字段 */}
            {activeTab === 'customFields' && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
                    报名时需采集的个性化动态表单字段（支持文本、数字、下拉选择、影像上传等）
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomField}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-300 rounded-xl font-bold cursor-pointer"
                  >
                    <Plus size={13} />
                    添加采集字段
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(tagForm.customFields || []).map((f, idx) => (
                    <div
                      key={f.id}
                      className="p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-700/60 flex items-center gap-3"
                    >
                      <span className="font-mono text-slate-400 w-6 text-center">{idx + 1}</span>
                      <input
                        type="text"
                        value={f.fieldName}
                        onChange={(e) => handleCustomFieldChange(f.id, 'fieldName', e.target.value)}
                        placeholder="字段名称（如客户经理工号）..."
                        className="flex-1 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <select
                        value={f.fieldType}
                        onChange={(e) => handleCustomFieldChange(f.id, 'fieldType', e.target.value)}
                        className="w-28 px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
                      >
                        <option value="text">单行文本</option>
                        <option value="number">数字金额</option>
                        <option value="select">下拉单选</option>
                        <option value="image">影像/照片</option>
                        <option value="date">日期时间</option>
                      </select>
                      <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-zinc-300 shrink-0">
                        <input
                          type="checkbox"
                          checked={f.isRequired}
                          onChange={(e) => handleCustomFieldChange(f.id, 'isRequired', e.target.checked)}
                          className="accent-primary-500 rounded"
                        />
                        <span>必填</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomField(f.id)}
                        className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 3: 各机构政策告知书 */}
            {activeTab === 'notices' && (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-zinc-400 text-[11px]">
                    各分行机构政策告知书解耦配置与独立推送管理
                  </span>
                  <button
                    type="button"
                    onClick={handleAddBranchNotice}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-50 hover:bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-300 rounded-xl font-bold cursor-pointer"
                  >
                    <Plus size={13} />
                    添加分行告知书
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(tagForm.branchNotices || []).map((b) => (
                    <div
                      key={b.branchKey}
                      className="p-3.5 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-700/60 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 flex-1">
                        <Building2 size={16} className="text-primary-500 shrink-0" />
                        <input
                          type="text"
                          value={b.branchName}
                          onChange={(e) => handleBranchNoticeChange(b.branchKey, 'branchName', e.target.value)}
                          placeholder="机构名称..."
                          className="w-48 px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                        />
                        <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
                          <FileUp size={13} />
                          <span>{b.noticeFileName || '未上传告知书PDF'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            checked={b.isPushNotice}
                            onChange={(e) => handleBranchNoticeChange(b.branchKey, 'isPushNotice', e.target.checked)}
                            className="accent-primary-500 rounded"
                          />
                          <span>开启推送</span>
                        </label>
                        {!b.isHeadBank && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBranchNotice(b.branchKey)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold cursor-pointer transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveTag}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer transition-colors"
              >
                保存标签配置
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-6 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl shrink-0">
                <AlertCircle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">确认删除标签？</h3>
                <p className="text-slate-500 dark:text-zinc-400 mt-0.5">
                  您确定要删除活动标签【<strong>{deleteTarget.tagName}</strong>】吗？
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteTag(deleteTarget.id);
                  showToast(`标签【${deleteTarget.tagName}】已删除！`, 'success');
                  setDeleteTarget(null);
                }}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
