import React from 'react';
import {
  Volume2,
  Search,
  RotateCcw,
  Plus,
  Download,
  Eye,
  Edit3,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Tag,
  MapPin,
} from 'lucide-react';
import { useMenuStore } from '../../store/useMenuStore';
import { useSpeakerBroadcastViewModel } from '../../viewmodels/useSpeakerBroadcastViewModel';
import M3Select, { M3SelectOption } from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import TripleLevelRegionSelect from '../../components/speaker/TripleLevelRegionSelect';
import ActivityTagMultiSelect from '../../components/speaker/ActivityTagMultiSelect';
import SpeakerBroadcastModal from '../../components/speaker/SpeakerBroadcastModal';
import { SpeakerDeviceFilterType } from '../../types/speakerBroadcast';

const DEVICE_FILTER_OPTIONS: M3SelectOption[] = [
  { value: '全部', label: '全部' },
  { value: '华智融云音响', label: '华智融云音响' },
  { value: '碰一下云音箱', label: '碰一下云音箱' },
];

export default function SpeakerBroadcastConfigPage() {
  const { isVisible } = useMenuStore();

  const canAdd = isVisible('btn:ops:speaker:add');
  const canExport = isVisible('btn:ops:speaker:export');
  const canDetail = isVisible('btn:ops:speaker:detail');
  const canEdit = isVisible('btn:ops:speaker:edit');
  const canDelete = isVisible('btn:ops:speaker:delete');

  const {
    filters,
    handleFilterChange,
    handleResetFilters,

    filteredConfigs,
    paginatedConfigs,
    totalItems,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    handleExportExcel,

    isModalOpen,
    modalMode,
    editingItem,
    openAddModal,
    openEditModal,
    openDetailModal,
    closeModal,
    handleSaveModal,

    deleteTarget,
    promptDeleteConfig,
    confirmDeleteConfig,
    cancelDeleteConfig,

    toastMsg,
  } = useSpeakerBroadcastViewModel();

  return (
    <div className="space-y-5 animate-in fade-in duration-200 text-xs text-slate-800 dark:text-zinc-200">
      {/* ─── Toast 提示通知 ─── */}
      {toastMsg && (
        <div className="fixed top-20 right-8 z-50 animate-in fade-in slide-in-from-top-4 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border font-semibold text-xs ${
              toastMsg.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-200'
                : toastMsg.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/80 dark:border-blue-800 dark:text-blue-200'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/80 dark:border-emerald-800 dark:text-emerald-200'
            }`}
          >
            {toastMsg.type === 'error' ? (
              <XCircle size={16} />
            ) : toastMsg.type === 'info' ? (
              <HelpCircle size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
            <span>{toastMsg.message}</span>
          </div>
        </div>
      )}

      {/* ─── 2. 筛选项区域（Material Design 3 风格） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800/80">
          <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
            <Search size={14} className="text-primary-500" />
            筛选查询条件
          </span>
          <span className="text-slate-400 text-[11px]">共检索到 {totalItems} 条音箱配置</span>
        </div>

        {/* 第 1 行：2.1 模板名称、2.2 设备类型、2.3 活动标签、2.4 生效区域 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 2.1 模板名称：输入框，支持模糊搜索 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              模板名称
            </label>
            <input
              type="text"
              value={filters.templateName}
              onChange={(e) => handleFilterChange('templateName', e.target.value)}
              placeholder="请输入模板名称模糊搜索"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 font-semibold transition-all"
            />
          </div>

          {/* 2.2 设备类型：单选，可选项：全部、华智融云音响、碰一下云音箱 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              设备类型
            </label>
            <M3Select
              value={filters.deviceType}
              onChange={(val) => handleFilterChange('deviceType', val as SpeakerDeviceFilterType)}
              options={DEVICE_FILTER_OPTIONS}
              searchable={false}
              placeholder="选择设备类型"
            />
          </div>

          {/* 2.3 活动标签：多选，显示内容：活动标签名称、所属通道，支持搜索活动名称查询 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              关联活动标签
            </label>
            <ActivityTagMultiSelect
              value={filters.activityTags}
              onChange={(tags) => handleFilterChange('activityTags', tags)}
              placeholder="搜索或多选活动标签"
            />
          </div>

          {/* 2.4 生效区域：省市县三级选择，每一级都支持多选且都支持全部选项 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              生效区域
            </label>
            <TripleLevelRegionSelect
              value={filters.region}
              onChange={(reg) => handleFilterChange('region', reg)}
              placeholder="选择省市县生效区域"
            />
          </div>
        </div>

        {/* 第 2 行：2.5 操作人、2.6 创建时间、2.7 更新人、2.8 更新时间 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 2.5 操作人：输入框，支持模糊搜索 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              操作人
            </label>
            <input
              type="text"
              value={filters.operator}
              onChange={(e) => handleFilterChange('operator', e.target.value)}
              placeholder="请输入操作人模糊搜索"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 font-semibold transition-all"
            />
          </div>

          {/* 2.6 创建时间：日期选择控件 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              创建时间
            </label>
            <DateRangePicker
              startDate={filters.createTimeRange[0]}
              endDate={filters.createTimeRange[1]}
              onChange={(start, end) => handleFilterChange('createTimeRange', [start, end])}
              placeholder="请选择创建日期范围"
            />
          </div>

          {/* 2.7 更新人：输入框，支持模糊搜索 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              更新人
            </label>
            <input
              type="text"
              value={filters.updater}
              onChange={(e) => handleFilterChange('updater', e.target.value)}
              placeholder="请输入更新人模糊搜索"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/90 dark:border-zinc-700/80 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 font-semibold transition-all"
            />
          </div>

          {/* 2.8 更新时间：日期选择控件 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              更新时间
            </label>
            <DateRangePicker
              startDate={filters.updateTimeRange[0]}
              endDate={filters.updateTimeRange[1]}
              onChange={(start, end) => handleFilterChange('updateTimeRange', [start, end])}
              placeholder="请选择更新日期范围"
            />
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => handlePageChange(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* ─── 3. 表格与操作栏 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-2xs overflow-hidden">
        {/* 表格顶部操作按钮栏 */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 dark:text-white text-sm">
              播报配置列表
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 font-mono">
              已筛选 {totalItems} 条
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* 导出按钮：导出Excel表格字段内容与列表内容一致，导出数据为筛选后所有数据 */}
            {canExport && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                <Download size={14} />
                导出 Excel
              </button>
            )}

            {/* 新增按钮 */}
            {canAdd && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
              >
                <Plus size={14} />
                新增配置
              </button>
            )}
          </div>
        </div>

        {/* 1. 列表内容表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap text-center">序号</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[180px]">模板名称</th>
                <th className="px-4 py-3.5 whitespace-nowrap">设备类型</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[200px]">关联活动标签</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[160px]">生效区域</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">微信支付播报内容</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">支付宝播报内容</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">云闪付播报内容</th>
                <th className="px-4 py-3.5 whitespace-nowrap min-w-[150px]">抖音支付播报内容</th>
                <th className="px-4 py-3.5 whitespace-nowrap">操作人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">创建时间</th>
                <th className="px-4 py-3.5 whitespace-nowrap">更新人</th>
                <th className="px-4 py-3.5 whitespace-nowrap">更新时间</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-right sticky right-0 bg-slate-50 dark:bg-zinc-800/90 shadow-l">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginatedConfigs.length > 0 ? (
                paginatedConfigs.map((item, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      {/* 序号 */}
                      <td className="px-4 py-3 text-center text-slate-400 font-mono whitespace-nowrap">
                        {seq}
                      </td>

                      {/* 模板名称 */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {item.templateName}
                          </span>
                          {item.isFallback && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60">
                              <ShieldCheck size={11} />
                              兜底配置
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 设备类型 */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.deviceType === '华智融云音响'
                              ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                              : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                          }`}
                        >
                          {item.deviceType}
                        </span>
                      </td>

                      {/* 关联活动标签 */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.activityTagNames && item.activityTagNames.length > 0 ? (
                            item.activityTagNames.map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[11px] border border-slate-200 dark:border-zinc-700 font-medium"
                              >
                                <Tag size={10} className="text-primary-500 shrink-0" />
                                <span className="truncate max-w-[140px]">{tag}</span>
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400">无</span>
                          )}
                        </div>
                      </td>

                      {/* 生效区域 */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 text-slate-700 dark:text-zinc-300">
                          <MapPin size={13} className="text-primary-500 shrink-0" />
                          <span className="truncate max-w-[160px]" title={item.region?.summary}>
                            {item.region?.summary || '全国通用'}
                          </span>
                        </div>
                      </td>

                      {/* 微信支付播报内容 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.wechatBroadcast} xx.xx元
                      </td>

                      {/* 支付宝播报内容 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.alipayBroadcast} xx.xx元
                      </td>

                      {/* 云闪付播报内容 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.unionpayBroadcast} xx.xx元
                      </td>

                      {/* 抖音支付播报内容 */}
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-zinc-300">
                        {item.douyinBroadcast} xx.xx元
                      </td>

                      {/* 操作人 */}
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                        {item.operator}
                      </td>

                      {/* 创建时间 */}
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {item.createdAt}
                      </td>

                      {/* 更新人 */}
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                        {item.updater}
                      </td>

                      {/* 更新时间 */}
                      <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                        {item.updatedAt}
                      </td>

                      {/* 操作列 (详情、编辑、删除) */}
                      {/* 备注：一种设备类型留一条兜底数据，只有详情、编辑，没有删除功能 */}
                      <td className="px-4 py-3 text-right whitespace-nowrap sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs">
                        <div className="flex items-center justify-end gap-1.5">
                          {canDetail && (
                            <button
                              type="button"
                              onClick={() => openDetailModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-600 dark:text-zinc-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg font-semibold transition-colors cursor-pointer"
                              title="查看详情"
                            >
                              <Eye size={13} />
                              详情
                            </button>
                          )}

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 rounded-lg font-semibold transition-colors cursor-pointer"
                              title="编辑配置"
                            >
                              <Edit3 size={13} />
                              编辑
                            </button>
                          )}

                          {/* 只有非兜底数据才显示删除按钮 */}
                          {!item.isFallback && canDelete && (
                            <button
                              type="button"
                              onClick={() => promptDeleteConfig(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg font-semibold transition-colors cursor-pointer"
                              title="删除配置"
                            >
                              <Trash2 size={13} />
                              删除
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={14} className="px-4 py-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Volume2 size={32} className="text-slate-300 dark:text-zinc-700" />
                      <p>未找到符合筛选条件的音箱播报配置数据</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页组件 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(totalItems / pageSize))}
            onPageChange={handlePageChange}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
            totalItems={totalItems}
          />
        </div>
      </div>

      {/* ─── 4. 新增 / 编辑 / 详情弹窗 ─── */}
      <SpeakerBroadcastModal
        isOpen={isModalOpen}
        mode={modalMode}
        initialData={editingItem}
        onClose={closeModal}
        onSave={handleSaveModal}
      />

      {/* ─── 删除二次确认弹窗（Material Design 3 风格） ─── */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  确认删除配置
                </h3>
                <p className="text-slate-500 dark:text-zinc-400 text-xs mt-0.5">
                  此操作不可撤销，请谨慎操作
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 rounded-2xl text-xs text-rose-800 dark:text-rose-200 space-y-1">
              <p>
                即将删除模板：<strong className="font-bold">{deleteTarget.templateName}</strong>
              </p>
              <p className="text-rose-600 dark:text-rose-400 text-[11px]">
                设备类型：{deleteTarget.deviceType} ｜ 生效区域：{deleteTarget.region?.summary}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={cancelDeleteConfig}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDeleteConfig}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-md shadow-rose-600/20 transition-all cursor-pointer"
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
