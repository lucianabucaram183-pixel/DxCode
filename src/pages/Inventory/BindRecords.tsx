import React, { useState, useMemo } from 'react';
import { useInventoryStore } from '../../store/useInventoryStore';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
import { QrCode, Search, RotateCcw, Download } from 'lucide-react';
import { DEVICE_CATEGORIES, getDeviceCategory } from '../../constants/deviceCategories';

interface BindRecordsProps {
  category?: '设备' | '硬件';
}

const inputClass =
  'w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white';

export default function BindRecords({ category = '设备' }: BindRecordsProps) {
  const { bindRecords } = useInventoryStore();
  const isDevice = category === '设备';

  // ── 硬件页筛选（保持原有交互） ──
  const [searchQuery, setSearchQuery] = useState('');
  const [hardwareNameFilter, setHardwareNameFilter] = useState('');
  const [deviceCategoryFilter, setDeviceCategoryFilter] = useState('');

  // ── 设备页筛选：商户名称 / 聚合商户号 / 三方商户号 / 操作类型 / 设备分类 / 设备类型 / 设备SN / 码牌ID / 操作时间 ──
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [thirdPartyNoFilter, setThirdPartyNoFilter] = useState('');
  const [actionTypeFilter, setActionTypeFilter] = useState('all');
  const [deviceCategoryFilter2, setDeviceCategoryFilter2] = useState('all');
  const [deviceTypeFilter, setDeviceTypeFilter] = useState('all');
  const [deviceSnFilter, setDeviceSnFilter] = useState('');
  const [codeIdFilter, setCodeIdFilter] = useState('');
  const [actionDateRange, setActionDateRange] = useState({ startDate: '', endDate: '' });

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 当前 category 的记录（设备页=设备记录、硬件页=硬件记录）
  const categoryRecords = useMemo(
    () => bindRecords.filter((r) => r.category === category),
    [bindRecords, category]
  );

  // 硬件名称唯一选项（仅硬件页使用），首项「全部」
  const hardwareNameOptions = useMemo(() => {
    const names = Array.from(new Set(categoryRecords.map((r) => r.hardwareName).filter(Boolean))) as string[];
    return [{ value: '', label: '全部' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [categoryRecords]);

  // 设备类型唯一选项（仅设备页使用），按所选设备分类联动
  const deviceTypeOptions = useMemo(() => {
    const types = Array.from(
      new Set(
        categoryRecords
          .map((r) => r.deviceType || r.hardwareName || '')
          .filter((t) => t && (deviceCategoryFilter2 === 'all' || getDeviceCategory(t) === deviceCategoryFilter2))
      )
    ) as string[];
    return [{ value: 'all', label: '全部设备类型' }, ...types.map((t) => ({ value: t, label: t }))];
  }, [categoryRecords, deviceCategoryFilter2]);

  const filtered = useMemo(() => {
    if (isDevice) {
      return categoryRecords.filter((r) => {
        if (merchantNameFilter && !r.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase())) return false;
        if (merchantNoFilter && !r.merchantNo.toLowerCase().includes(merchantNoFilter.toLowerCase())) return false;
        if (
          thirdPartyNoFilter &&
          !(r.thirdPartyMerchantNo || '').toLowerCase().includes(thirdPartyNoFilter.toLowerCase())
        )
          return false;
        if (actionTypeFilter !== 'all' && r.actionType !== actionTypeFilter) return false;
        const recordType = r.deviceType || r.hardwareName || '';
        if (deviceCategoryFilter2 !== 'all' && getDeviceCategory(recordType) !== deviceCategoryFilter2) return false;
        if (deviceTypeFilter !== 'all' && recordType !== deviceTypeFilter) return false;
        if (deviceSnFilter && !r.deviceSn.toLowerCase().includes(deviceSnFilter.toLowerCase())) return false;
        if (codeIdFilter && !(r.codeId || '').toLowerCase().includes(codeIdFilter.toLowerCase())) return false;

        const actionDate = (r.actionTime || '').slice(0, 10);
        if (actionDateRange.startDate && actionDate < actionDateRange.startDate) return false;
        if (actionDateRange.endDate && actionDate > actionDateRange.endDate) return false;

        return true;
      });
    }

    return categoryRecords.filter((r) => {
      if (deviceCategoryFilter && getDeviceCategory(r.hardwareName) !== deviceCategoryFilter) return false;
      if (hardwareNameFilter && r.hardwareName !== hardwareNameFilter) return false;
      if (
        searchQuery &&
        !r.id.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.merchantName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !r.deviceSn.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !(r.hardwareName || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false;
      return true;
    });
  }, [
    isDevice,
    categoryRecords,
    merchantNameFilter,
    merchantNoFilter,
    thirdPartyNoFilter,
    actionTypeFilter,
    deviceCategoryFilter2,
    deviceTypeFilter,
    deviceSnFilter,
    codeIdFilter,
    actionDateRange,
    deviceCategoryFilter,
    hardwareNameFilter,
    searchQuery,
  ]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const resetFilters = () => {
    setSearchQuery('');
    setHardwareNameFilter('');
    setDeviceCategoryFilter('');
    setMerchantNameFilter('');
    setMerchantNoFilter('');
    setThirdPartyNoFilter('');
    setActionTypeFilter('all');
    setDeviceCategoryFilter2('all');
    setDeviceTypeFilter('all');
    setDeviceSnFilter('');
    setCodeIdFilter('');
    setActionDateRange({ startDate: '', endDate: '' });
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 筛选区域 */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs text-xs space-y-3">
        {isDevice ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">商户名称</label>
                <input
                  type="text"
                  value={merchantNameFilter}
                  onChange={(e) => {
                    setMerchantNameFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="请输入商户名称"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">聚合商户号</label>
                <input
                  type="text"
                  value={merchantNoFilter}
                  onChange={(e) => {
                    setMerchantNoFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="请输入聚合商户号"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">三方商户号</label>
                <input
                  type="text"
                  value={thirdPartyNoFilter}
                  onChange={(e) => {
                    setThirdPartyNoFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="请输入三方商户号"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">操作类型</label>
                <M3Select
                  value={actionTypeFilter}
                  onChange={(val) => {
                    setActionTypeFilter(String(val));
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部操作类型' },
                    { value: '绑定', label: '绑定' },
                    { value: '解绑', label: '解绑' },
                  ]}
                  placeholder="操作类型"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">设备分类</label>
                <M3Select
                  value={deviceCategoryFilter2}
                  onChange={(val) => {
                    setDeviceCategoryFilter2(String(val));
                    setDeviceTypeFilter('all');
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: 'all', label: '全部设备分类' },
                    ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                  placeholder="设备分类"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">设备类型</label>
                <M3Select
                  value={deviceTypeFilter}
                  onChange={(val) => {
                    setDeviceTypeFilter(String(val));
                    setCurrentPage(1);
                  }}
                  options={deviceTypeOptions}
                  placeholder="设备类型"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">设备SN</label>
                <input
                  type="text"
                  value={deviceSnFilter}
                  onChange={(e) => {
                    setDeviceSnFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="请输入设备SN"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">码牌ID</label>
                <input
                  type="text"
                  value={codeIdFilter}
                  onChange={(e) => {
                    setCodeIdFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="请输入码牌ID"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 dark:text-zinc-400 mb-1">操作时间</label>
                <DateRangePicker
                  startDate={actionDateRange.startDate}
                  endDate={actionDateRange.endDate}
                  onChange={(s, e) => {
                    setActionDateRange({ startDate: s, endDate: e });
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={resetFilters}
                className="px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw size={14} /> 重置
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <span className="text-slate-500 dark:text-zinc-400 font-medium whitespace-nowrap shrink-0 sm:pt-0 pt-1">关键词</span>
              <div className="relative sm:max-w-xs w-full sm:w-64">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="搜索流水号、商户名或SN编号"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                />
              </div>
              <span className="text-slate-500 dark:text-zinc-400 font-medium whitespace-nowrap shrink-0 sm:pt-0 pt-1">设备分类</span>
              <div className="w-full sm:w-44">
                <M3Select
                  value={deviceCategoryFilter}
                  onChange={(val) => {
                    setDeviceCategoryFilter(String(val));
                    setHardwareNameFilter('');
                    setCurrentPage(1);
                  }}
                  options={[
                    { value: '', label: '全部设备分类' },
                    ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
                  ]}
                  placeholder="设备分类"
                />
              </div>
              <span className="text-slate-500 dark:text-zinc-400 font-medium whitespace-nowrap shrink-0 sm:pt-0 pt-1">硬件设备</span>
              <div className="w-full sm:w-52">
                <M3Select
                  value={hardwareNameFilter}
                  onChange={(val) => {
                    setHardwareNameFilter(String(val));
                    setCurrentPage(1);
                  }}
                  options={hardwareNameOptions}
                  placeholder="硬件名称"
                  searchable={false}
                />
              </div>
            </div>

            <button
              onClick={resetFilters}
              className="px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw size={14} /> 重置
            </button>
          </div>
        )}
      </div>

      {/* 列表容器与顶部操作栏 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        {/* 列表上方操作栏 */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <QrCode size={18} className="text-emerald-500" />
            {category}绑定与解绑明细流水
          </div>

          <button className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer">
            <Download size={14} />
            导出绑定记录
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              {isDevice ? (
                <tr>
                  <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                  <th className="p-3.5 whitespace-nowrap">商户名称</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">三方商户号</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">入网日期</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">设备SN</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">码牌ID</th>
                  <th className="p-3.5 whitespace-nowrap">设备分类</th>
                  <th className="p-3.5 whitespace-nowrap">设备类型</th>
                  <th className="p-3.5 whitespace-nowrap">操作类型</th>
                  <th className="p-3.5 whitespace-nowrap">关联业务员</th>
                  <th className="p-3.5 whitespace-nowrap">所属团长</th>
                  <th className="p-3.5 whitespace-nowrap">所属营长</th>
                  <th className="p-3.5 whitespace-nowrap">操作人</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">操作时间</th>
                </tr>
              ) : (
                <tr>
                  <th className="p-3.5 whitespace-nowrap text-center">序号</th>
                  <th className="p-3.5 font-mono whitespace-nowrap">记录流水号</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">{category}SN</th>
                  <th className="p-3.5 whitespace-nowrap">设备分类</th>
                  <th className="p-3.5 whitespace-nowrap">{category}名称</th>
                  <th className="p-3.5 whitespace-nowrap">商户名称</th>
                  <th className="p-3.5 whitespace-nowrap font-mono">聚合商户号</th>
                  <th className="p-3.5 whitespace-nowrap">动作类型</th>
                  <th className="p-3.5 whitespace-nowrap">操作人</th>
                  <th className="p-3.5 whitespace-nowrap">操作时间</th>
                  <th className="p-3.5 whitespace-nowrap">备注说明</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginated.length > 0 ? (
                paginated.map((r, idx) => {
                  const seq = (currentPage - 1) * pageSize + idx + 1;
                  const recordType = r.deviceType || r.hardwareName || '';

                  if (isDevice) {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                        <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.merchantName}</td>
                        <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.merchantNo}</td>
                        <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.thirdPartyMerchantNo || '—'}</td>
                        <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.entryDate || '—'}</td>
                        <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">{r.deviceSn}</td>
                        <td className="p-3.5 font-mono text-slate-500 whitespace-nowrap">{r.codeId || '—'}</td>
                        <td className="p-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                          {getDeviceCategory(recordType) || '—'}
                        </td>
                        <td className="p-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap">{recordType || '—'}</td>
                        <td className="p-3.5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                              r.actionType === '绑定'
                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                            }`}
                          >
                            {r.actionType}
                          </span>
                        </td>
                        <td className="p-3.5 font-medium whitespace-nowrap">{r.salesmanName || '—'}</td>
                        <td className="p-3.5 whitespace-nowrap">{r.commanderName || '—'}</td>
                        <td className="p-3.5 whitespace-nowrap">{r.battalionCommander || '—'}</td>
                        <td className="p-3.5 font-medium whitespace-nowrap">{r.operator}</td>
                        <td className="p-3.5 text-slate-400 font-mono whitespace-nowrap">{r.actionTime}</td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="p-3.5 text-center text-slate-400 font-mono">{seq}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{r.id}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">{r.deviceSn}</td>
                      <td className="p-3.5 text-slate-600 dark:text-zinc-400">{getDeviceCategory(r.hardwareName) || '—'}</td>
                      <td className="p-3.5 text-slate-500">{r.hardwareName || '—'}</td>
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white">{r.merchantName}</td>
                      <td className="p-3.5 font-mono text-slate-500">{r.merchantNo}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                            r.actionType === '绑定'
                              ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                          }`}
                        >
                          {r.actionType}
                        </span>
                      </td>
                      <td className="p-3.5 font-medium">{r.operator}</td>
                      <td className="p-3.5 text-slate-400 font-mono">{r.actionTime}</td>
                      <td className="p-3.5 text-slate-500">{r.remark}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={isDevice ? 15 : 11} className="p-8 text-center text-slate-400 italic">
                    暂无符合条件的{category}绑定与解绑记录数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>
    </div>
  );
}
