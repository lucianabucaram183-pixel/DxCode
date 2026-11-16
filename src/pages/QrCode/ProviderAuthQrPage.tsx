import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  Info,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import ErrorBoundary from '../../components/common/ErrorBoundary';
import { ImageLightboxModal } from '../../components/common/ImageLightboxModal';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import { usePermission } from '../../hooks/usePermission';
import { PayChannelFilterType } from '../../types/providerAuthQr';
import {
  PAY_CHANNEL_FILTER_OPTIONS,
  useProviderAuthQrViewModel,
} from '../../viewmodels/useProviderAuthQrViewModel';
import { ChannelBadge, PayChannelBadge } from './PayChannelBadge';
import { ProviderAuthQrDeleteModal } from './ProviderAuthQrDeleteModal';
import { ProviderAuthQrDetailModal } from './ProviderAuthQrDetailModal';
import { ProviderAuthQrFormModal } from './ProviderAuthQrFormModal';

const PAGE_PATH = '/qr-code/provider-auth';

function ProviderAuthQrPageContent() {
  const {
    paginatedData,
    totalItems,
    currentPage,
    pageSize,
    handlePageChange,
    handlePageSizeChange,

    channelOptions,
    filters,
    handleChannelFilterChange,
    handlePayChannelFilterChange,
    handleOperatorFilterChange,
    handleOperatedDateRangeChange,
    handleSearch,
    handleResetFilters,

    isFormOpen,
    editingItem,
    openAddModal,
    openEditModal,
    closeFormModal,
    submitForm,

    detailItem,
    openDetailModal,
    closeDetailModal,

    deleteTarget,
    openDeleteModal,
    closeDeleteModal,
    confirmDelete,

    lightboxItem,
    openLightbox,
    closeLightbox,

    handleExportExcel,
    handleCopyUrl,
    toastMsg,
  } = useProviderAuthQrViewModel();

  const { hasButton, hasField } = usePermission();

  const canAdd = hasButton('btn:qr:auth:add');
  const canExport = hasButton('btn:qr:auth:export');
  const canDetail = hasButton('btn:qr:auth:detail');
  const canEdit = hasButton('btn:qr:auth:edit');
  const canDelete = hasButton('btn:qr:auth:delete');

  const showChannel = hasField(PAGE_PATH, 'channel');
  const showPayChannel = hasField(PAGE_PATH, 'payChannel');
  const showQrImage = hasField(PAGE_PATH, 'qrImage');
  const showOperator = hasField(PAGE_PATH, 'operator');
  const showOperatedAt = hasField(PAGE_PATH, 'operatedAt');

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ─── 顶部 Toast 消息反馈 ─── */}
      {toastMsg && (
        <div
          className={`fixed top-16 right-8 z-[70] px-4 py-2.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-3 ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
              : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950 dark:border-blue-800 dark:text-blue-200'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
          ) : toastMsg.type === 'error' ? (
            <AlertCircle size={16} className="text-rose-500 shrink-0" />
          ) : (
            <Info size={16} className="text-blue-500 shrink-0" />
          )}
          <span>{toastMsg.message}</span>
        </div>
      )}

      {/* ─── 1. 筛选卡片（MD3 风格） ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-end text-xs">
          {/* 所属通道（多选，默认空） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
              所属通道
            </label>
            <MultiSelect
              options={channelOptions}
              value={filters.channels}
              onChange={handleChannelFilterChange}
              placeholder="全部通道（默认空，可多选）"
              searchable={true}
            />
          </div>

          {/* 支付渠道（MD3 单选下拉框：全部、微信、支付宝） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
              支付渠道
            </label>
            <M3Select
              value={filters.payChannel}
              onChange={(val) =>
                handlePayChannelFilterChange(
                  (typeof val === 'string' ? val : val[0] || '全部') as PayChannelFilterType
                )
              }
              options={PAY_CHANNEL_FILTER_OPTIONS}
              placeholder="全部"
              searchable={false}
            />
          </div>

          {/* 操作人 */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
              操作人
            </label>
            <input
              type="text"
              value={filters.operator}
              onChange={(e) => handleOperatorFilterChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="请输入操作人"
              className="w-full px-3 py-1.5 min-h-[34px] rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 outline-none hover:border-primary-400 focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-xs"
            />
          </div>

          {/* 操作时间（统一标准日期范围选择器） */}
          <div>
            <label className="block text-slate-600 dark:text-zinc-400 mb-1.5 font-medium">
              操作时间
            </label>
            <DateRangePicker
              startDate={filters.operatedStartDate}
              endDate={filters.operatedEndDate}
              onChange={handleOperatedDateRangeChange}
              placeholder="选择操作时间范围"
              align="right"
            />
          </div>
        </div>

        {/* 查询与重置按钮 */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={13} />
            重置
          </button>
          <button
            type="button"
            onClick={handleSearch}
            className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Search size={13} />
            查询
          </button>
        </div>
      </div>

      {/* ─── 2. 操作栏（导出 / 新增） ─── */}
      {(canExport || canAdd) && (
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {canExport && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-4 py-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Download size={14} className="text-emerald-600 dark:text-emerald-400" />
              导出
            </button>
          )}
          {canAdd && (
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} />
              新增
            </button>
          )}
        </div>
      )}

      {/* ─── 3. 数据列表与分页卡片 ─── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 w-20 text-center">序号</th>
                {showChannel && <th className="px-4 py-3.5 min-w-[140px]">所属通道</th>}
                {showPayChannel && <th className="px-4 py-3.5 min-w-[120px]">支付渠道</th>}
                {showQrImage && <th className="px-4 py-3.5 min-w-[140px]">认证二维码图片</th>}
                {showOperator && <th className="px-4 py-3.5 min-w-[120px]">操作人</th>}
                {showOperatedAt && <th className="px-4 py-3.5 min-w-[170px]">操作时间</th>}
                <th className="px-4 py-3.5 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800/90 w-44">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedData.length > 0 ? (
                paginatedData.map((item, idx) => {
                  const rowSeq = (currentPage - 1) * pageSize + idx + 1;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      {/* 1. 序号 */}
                      <td className="px-4 py-3 text-center font-mono font-semibold text-slate-500 dark:text-zinc-400">
                        {rowSeq}
                      </td>

                      {/* 2. 所属通道 */}
                      {showChannel && (
                        <td className="px-4 py-3">
                          <ChannelBadge channel={item.channel} />
                        </td>
                      )}

                      {/* 3. 支付渠道 */}
                      {showPayChannel && (
                        <td className="px-4 py-3">
                          <PayChannelBadge payChannel={item.payChannel} />
                        </td>
                      )}

                      {/* 4. 认证二维码图片 */}
                      {showQrImage && (
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openLightbox(item)}
                            className="relative group w-12 h-12 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 p-1 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary-400 transition-colors shadow-2xs"
                            title="点击放大查看二维码"
                          >
                            <img
                              src={item.qrImage}
                              alt={`${item.channel}-${item.payChannel}认证二维码`}
                              className="w-full h-full object-contain rounded-lg"
                            />
                            <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <ZoomIn size={14} />
                            </span>
                          </button>
                        </td>
                      )}

                      {/* 5. 操作人 */}
                      {showOperator && (
                        <td className="px-4 py-3 font-medium text-slate-700 dark:text-zinc-200">
                          {item.operator}
                        </td>
                      )}

                      {/* 6. 操作时间 */}
                      {showOperatedAt && (
                        <td className="px-4 py-3 font-mono text-slate-500 dark:text-zinc-400">
                          {item.operatedAt}
                        </td>
                      )}

                      {/* 7. 操作（详情、编辑、删除） */}
                      <td className="px-4 py-3 sticky right-0 bg-white dark:bg-zinc-900">
                        <div className="flex items-center justify-center gap-1.5">
                          {canDetail && (
                            <button
                              type="button"
                              onClick={() => openDetailModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/50 transition-colors cursor-pointer"
                            >
                              <Eye size={13} />
                              详情
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
                            >
                              <Edit3 size={13} />
                              编辑
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => openDeleteModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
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
                  <td
                    colSpan={7}
                    className="px-6 py-16 text-center text-slate-400 dark:text-zinc-500"
                  >
                    <div className="flex flex-col items-center gap-2.5">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-400">
                        <QrCode size={22} />
                      </div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                        暂无符合条件的服务商认证二维码数据
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 transition-colors cursor-pointer"
                      >
                        重置筛选条件
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页与页码跳转 */}
        <div className="border-t border-slate-100 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900">
          <Pagination
            totalItems={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>

      {/* ─── 4. 新增 / 编辑弹窗 ─── */}
      <ProviderAuthQrFormModal
        isOpen={isFormOpen}
        editingItem={editingItem}
        channelOptions={channelOptions}
        onClose={closeFormModal}
        onSubmit={submitForm}
        onPreviewImage={openLightbox}
      />

      {/* ─── 5. 详情弹窗 ─── */}
      <ProviderAuthQrDetailModal
        item={detailItem}
        canEdit={canEdit}
        onClose={closeDetailModal}
        onEdit={openEditModal}
        onPreviewImage={openLightbox}
        onCopyUrl={handleCopyUrl}
      />

      {/* ─── 6. 删除确认弹窗 ─── */}
      <ProviderAuthQrDeleteModal
        target={deleteTarget}
        onClose={closeDeleteModal}
        onConfirm={confirmDelete}
      />

      {/* ─── 7. 图片灯箱放大预览 ─── */}
      <ImageLightboxModal
        isOpen={Boolean(lightboxItem)}
        groupName={
          lightboxItem ? `${lightboxItem.channel} · ${lightboxItem.payChannel}认证二维码` : '认证二维码预览'
        }
        images={
          lightboxItem
            ? [
                {
                  label: `${lightboxItem.channel}（${lightboxItem.payChannel}）`,
                  src: lightboxItem.qrImage,
                },
              ]
            : []
        }
        currentIndex={0}
        onClose={closeLightbox}
      />
    </div>
  );
}

export default function ProviderAuthQrPage() {
  return (
    <ErrorBoundary>
      <ProviderAuthQrPageContent />
    </ErrorBoundary>
  );
}
