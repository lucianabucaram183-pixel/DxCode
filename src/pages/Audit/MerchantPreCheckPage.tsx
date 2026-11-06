import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RotateCcw, AlertCircle, X, ChevronRight, CheckCircle2, Info } from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import MerchantDetailModal, { type Merchant } from '../../components/merchant/MerchantDetailModal';
import { useMerchantPreCheckViewModel } from '../../viewmodels/useMerchantPreCheckViewModel';
import {
  PreCheckStatus,
  MerchantStatus,
  EntryType,
  PreCheckDeviceType,
  PreCheckChannel,
  QuickTimeRange,
  MerchantPreCheckItem,
} from '../../types/merchantPreCheck';

const PRE_CHECK_STATUS_OPTIONS: PreCheckStatus[] = ['全部', '待预检', '预检中', '预检驳回'];
const MERCHANT_STATUS_OPTIONS: MerchantStatus[] = ['全部', '正常', '已清除'];
const ENTRY_TYPE_OPTIONS: EntryType[] = ['全部', '正常入网', '切换通道'];
const QUICK_TIME_OPTIONS: QuickTimeRange[] = ['本日', '本周', '本月', '本年'];

const DEVICE_TYPE_OPTIONS: PreCheckDeviceType[] = [
  '全部',
  '哆鑫宝碰码牌',
  '18码牌',
  '碰一下云音箱',
  '插件',
  '碰一下',
  '扫码王',
  '纯码牌',
  '华智融云音响',
  '无设备',
];

const CHANNEL_OPTIONS: PreCheckChannel[] = [
  '全部',
  '易生',
  '乐刷',
  '富友',
  '银盛',
  '国通',
  '易生-YCB',
  '中投',
  '兴业自收单',
  '拉卡拉',
  '平安自收单',
  '华夏自收单-GT',
  '哆鑫宝特殊费率',
];

export default function MerchantPreCheckPage() {
  const {
    filters,
    updateFilter,
    handleQuickTimeChange,
    handleSearch,
    handleReset,
    records,
    total,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    rejectModalItem,
    setRejectModalItem,
  } = useMerchantPreCheckViewModel();

  const navigate = useNavigate();

  // 查看商户详情弹窗对象
  const [detailMerchant, setDetailMerchant] = useState<Merchant | null>(null);

  // 将预检项目转换为商户详情弹窗数据格式
  const mapPreCheckItemToMerchant = (item: MerchantPreCheckItem): Merchant => {
    return {
      id: item.merchantId,
      createTime: item.submitTime,
      merchantName: item.merchantName,
      merchantAbbr: item.operatingName || item.merchantName,
      merchantType: item.merchantNature || '个体户',
      aggregatedMerchantId: item.merchantId,
      thirdPartyMerchantId: `TP-${item.merchantId}`,
      channel: item.channel,
      operatingName: item.operatingName || item.merchantName,
      contactPerson: item.contactPerson,
      contactPhone: item.contactPhone,
      merchantNature: item.merchantNature || '个体户',
      accountType: item.accountType || '对私(法人)',
      qrCodeId: item.qrCodeId || '—',
      deviceTypes: item.deviceType ? [item.deviceType] : ['纯码牌'],
      duoxinbaoAccount: item.salesmanPhone || item.contactPhone,
      auditStatus: item.preCheckStatus,
      merchantStatus: item.merchantStatus,
      onboardingTime: item.submitTime,
      wechatPush: '开启',
      legalPerson: item.legalPerson || item.contactPerson,
      businessLicense: item.creditCode || `92410100MA${item.merchantId.slice(-4)}LNH3Q`,
      salesPersonPhone: item.salesmanPhone || item.contactPhone,
      licenseExpiry: item.licenseIsLongTerm ? '长期' : item.licenseEndDate || '长期',
      idCardExpiry: item.idCardIsLongTerm ? '长期' : item.idCardEndDate || '2034-06-28',
      registeredName: item.registeredName || item.merchantName,
      merchantRegion: item.region || '河南省郑州市金水区',
      registeredAddress: item.registeredAddress || '郑州市郑东新区生龙外滩4号楼4层1401号',
      actualAddress: item.detailedAddress || '郑州市金水区未来路街道88号',
      branchName: item.branchBankName || '平安银行郑州分行',
      accountNumber: item.accountNumber || `623058000${item.merchantId}821`,
      idNumber: item.idCardNumber || '410221198603180026',
    };
  };

  // Toast 提示状态
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'info' | 'success' | 'warn' }>({
    show: false,
    message: '',
    type: 'info',
  });

  const showToast = (message: string, type: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 2800);
  };

  // 获取通道彩色胶囊样式 (严格对齐截图高饱和度实色徽章)
  const getChannelBadgeClass = (channel: string) => {
    switch (channel) {
      case '平安自收单':
        return 'bg-[#f95700] text-white';
      case '中投':
        return 'bg-[#00a854] text-white';
      case '华夏自收单-GT':
        return 'bg-[#b91c1c] text-white';
      case '哆鑫宝特殊费率':
        return 'bg-[#1d4ed8] text-white';
      case '兴业自收单':
        return 'bg-[#0284c7] text-white';
      case '国通':
        return 'bg-[#4f46e5] text-white';
      case '拉卡拉':
        return 'bg-[#0891b2] text-white';
      case '易生':
      case '易生-YCB':
        return 'bg-[#059669] text-white';
      case '乐刷':
        return 'bg-[#d97706] text-white';
      case '富友':
        return 'bg-[#7c3aed] text-white';
      case '银盛':
        return 'bg-[#c026d3] text-white';
      default:
        return 'bg-slate-700 text-white';
    }
  };

  // 预检状态文本色彩
  const getPreCheckStatusClass = (status: string) => {
    switch (status) {
      case '预检驳回':
        return 'text-amber-500 font-medium';
      case '预检中':
        return 'text-slate-700 dark:text-slate-300 font-medium';
      case '待预检':
        return 'text-slate-600 dark:text-slate-400 font-medium';
      case '预检通过':
        return 'text-emerald-600 font-medium';
      default:
        return 'text-slate-600 font-medium';
    }
  };

  // 入网类型样式 (正常入网 / 切换通道)
  const getEntryTypeBadgeClass = (type: string) => {
    if (type === '正常入网') {
      return 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
    }
    return 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800';
  };

  return (
    <div className="space-y-4">
      {/* 顶部筛选表单卡片 (遵循 MD3 规范，统一 rounded-2xl 阴影与聚焦环) */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-sm space-y-4">
        {/* 第一行筛选 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
          {/* 商户名称 */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              商户名称:
            </label>
            <input
              type="text"
              value={filters.merchantName}
              onChange={e => updateFilter('merchantName', e.target.value)}
              placeholder="请输入"
              className="w-full text-xs h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all shadow-sm"
            />
          </div>

          {/* 商户ID */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              商户ID:
            </label>
            <input
              type="text"
              value={filters.merchantId}
              onChange={e => updateFilter('merchantId', e.target.value)}
              placeholder="请输入"
              className="w-full text-xs h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all shadow-sm"
            />
          </div>

          {/* 预检状态 */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              预检状态:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.preCheckStatus}
                onChange={val => updateFilter('preCheckStatus', val as PreCheckStatus)}
                options={PRE_CHECK_STATUS_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>

          {/* 商户状态 */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              商户状态:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.merchantStatus}
                onChange={val => updateFilter('merchantStatus', val as MerchantStatus)}
                options={MERCHANT_STATUS_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>

          {/* 入网类型 (新增字段) */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              入网类型:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.entryType}
                onChange={val => updateFilter('entryType', val as EntryType)}
                options={ENTRY_TYPE_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>
        </div>

        {/* 第二行筛选 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 items-center">
          {/* 设备类型 */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              设备类型:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.deviceType}
                onChange={val => updateFilter('deviceType', val as PreCheckDeviceType)}
                options={DEVICE_TYPE_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>

          {/* 入网通道 (原所属通道更名) */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              入网通道:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.channel}
                onChange={val => updateFilter('channel', val as PreCheckChannel)}
                options={CHANNEL_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>

          {/* 快捷时间范围 */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-16 text-right">
              快捷时间:
            </label>
            <div className="w-full">
              <M3Select
                value={filters.quickTime}
                onChange={val => handleQuickTimeChange(val as QuickTimeRange)}
                options={QUICK_TIME_OPTIONS.map(opt => ({ label: opt, value: opt }))}
              />
            </div>
          </div>

          {/* 进件提交时间 (占据 2 列空间) */}
          <div className="flex items-center gap-2 lg:col-span-2">
            <label className="text-xs font-medium text-slate-700 dark:text-zinc-300 shrink-0 w-24 text-right">
              进件提交时间:
            </label>
            <div className="w-full">
              <DateRangePicker
                startDate={filters.startDate}
                endDate={filters.endDate}
                onChange={(s, e) => {
                  updateFilter('startDate', s);
                  updateFilter('endDate', e);
                }}
                placeholder="选择提交起止时间"
              />
            </div>
          </div>
        </div>

        {/* 操作按钮栏 */}
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={handleSearch}
            className="flex items-center gap-1.5 px-4 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-medium shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <Search className="w-3.5 h-3.5" />
            <span>筛选</span>
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 h-9 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-750 text-slate-700 dark:text-zinc-200 text-xs font-medium shadow-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-slate-400/20"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重置</span>
          </button>
        </div>
      </div>

      {/* 数据列表表格区域 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/80 text-slate-600 dark:text-zinc-300 border-b border-slate-200/80 dark:border-zinc-800 text-[12px]">
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">商户ID</th>
                <th className="px-2 py-3 font-semibold text-left whitespace-nowrap">商户名称</th>
                <th className="px-1.5 py-3 font-semibold text-center whitespace-nowrap">联系人</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">联系电话</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">提交时间</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">设备类型</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">码牌ID</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">报名银行活动</th>
                <th className="px-1.5 py-3 font-semibold text-center whitespace-nowrap">商户状态</th>
                <th className="px-1.5 py-3 font-semibold text-center whitespace-nowrap">预检状态</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">入网类型</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">入网通道</th>
                <th className="px-2 py-3 font-semibold text-center whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-800 dark:text-zinc-200">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center py-14 text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertCircle className="w-6 h-6 text-slate-300 dark:text-zinc-600" />
                      <span>暂未匹配到符合条件的商户预检记录</span>
                    </div>
                  </td>
                </tr>
              ) : (
                records.map(row => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    {/* 1. 商户ID */}
                    <td className="px-2 py-2.5 text-center font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                      {row.merchantId}
                    </td>

                    {/* 2. 商户名称 */}
                    <td className="px-2 py-2.5 font-medium text-slate-800 dark:text-zinc-100 whitespace-nowrap">
                      {row.merchantName}
                    </td>

                    {/* 3. 联系人 */}
                    <td className="px-1.5 py-2.5 text-center text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                      {row.contactPerson}
                    </td>

                    {/* 4. 联系电话 */}
                    <td className="px-2 py-2.5 text-center font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                      {row.contactPhone}
                    </td>

                    {/* 5. 提交时间 */}
                    <td className="px-2 py-2.5 text-center font-mono text-[11px] text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                      {row.submitTime}
                    </td>

                    {/* 6. 设备类型 */}
                    <td className="px-2 py-2.5 text-center text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                      {row.deviceType}
                    </td>

                    {/* 7. 码牌ID */}
                    <td className="px-2 py-2.5 text-center font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                      {row.qrCodeId || '—'}
                    </td>

                    {/* 8. 报名银行活动 */}
                    <td className="px-2 py-2.5 text-center text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                      {row.bankActivity || '—'}
                    </td>

                    {/* 9. 商户状态 */}
                    <td className="px-1.5 py-2.5 text-center text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                      {row.merchantStatus}
                    </td>

                    {/* 10. 预检状态 */}
                    <td className={`px-1.5 py-2.5 text-center whitespace-nowrap font-medium ${getPreCheckStatusClass(row.preCheckStatus)}`}>
                      {row.preCheckStatus}
                    </td>

                    {/* 11. 入网类型 (移至入网通道前边) */}
                    <td className="px-2 py-2.5 text-center whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${getEntryTypeBadgeClass(row.entryType)}`}>
                        {row.entryType}
                      </span>
                    </td>

                    {/* 12. 入网通道 (原所属通道) */}
                    <td className="px-2 py-2.5 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide shadow-xs ${getChannelBadgeClass(
                          row.channel
                        )}`}
                      >
                        {row.channel}
                      </span>
                    </td>

                    {/* 13. 操作 */}
                    <td className="px-2 py-2.5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {row.preCheckStatus === '预检驳回' ? (
                          <button
                            onClick={() => setRejectModalItem(row)}
                            className="text-amber-500 hover:text-amber-600 active:text-amber-700 font-medium transition-colors"
                          >
                            驳回原因
                          </button>
                        ) : (
                          <button
                            onClick={() => navigate(`/audit/merchant-precheck/review/${row.id}`)}
                            className="text-blue-600 hover:text-blue-700 active:text-blue-800 font-medium transition-colors"
                          >
                            预检
                          </button>
                        )}
                        <button
                          onClick={() => setDetailMerchant(mapPreCheckItemToMerchant(row))}
                          className="text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页组件 (对齐截图 1-5 共5条) */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            totalItems={total}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 20, 50, 100]}
          />
        </div>
      </div>

      {/* 驳回原因查看弹窗 (遵循 MD3 风格) */}
      {rejectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
                  预检驳回原因
                </h3>
              </div>
              <button
                onClick={() => setRejectModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500">商户名称:</span>
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {rejectModalItem.merchantName}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500">商户ID:</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200">
                  {rejectModalItem.merchantId}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500">入网通道:</span>
                <span className="font-medium text-slate-800 dark:text-zinc-200">
                  {rejectModalItem.channel}
                </span>
              </div>
              {rejectModalItem.auditor && (
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500">审核人:</span>
                  <span className="text-slate-800 dark:text-zinc-200">{rejectModalItem.auditor}</span>
                </div>
              )}
              {rejectModalItem.auditTime && (
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-zinc-800">
                  <span className="text-slate-500">驳回时间:</span>
                  <span className="font-mono text-slate-800 dark:text-zinc-200">
                    {rejectModalItem.auditTime}
                  </span>
                </div>
              )}

              <div className="pt-2">
                <span className="block text-slate-500 mb-1.5 font-medium">驳回具体原因:</span>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 leading-relaxed">
                  {rejectModalItem.rejectReason || '未提供具体驳回说明'}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setRejectModalItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-medium transition-colors"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 商户详情全功能弹窗 (复用系统标准 MerchantDetailModal，对齐商户列表) */}
      {detailMerchant && (
        <MerchantDetailModal
          merchant={detailMerchant}
          onClose={() => setDetailMerchant(null)}
        />
      )}

      {/* 轻量 Toast 浮层 */}
      {toast.show && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/90 text-white text-xs shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-150">
          <Info className="w-4 h-4 text-blue-400" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
