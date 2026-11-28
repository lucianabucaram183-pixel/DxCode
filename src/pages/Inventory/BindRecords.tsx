import React, { useState, useMemo } from 'react';
import { useInventoryStore } from '../../store/useInventoryStore';
import Pagination from '../../components/ui/Pagination';
import M3Select from '../../components/ui/M3Select';
import { QrCode, Search, RotateCcw, Download } from 'lucide-react';
import { DEVICE_CATEGORIES, getDeviceCategory } from '../../constants/deviceCategories';

interface BindRecordsProps {
  category?: '设备' | '硬件';
}

export default function BindRecords({ category = '设备' }: BindRecordsProps) {
  const { bindRecords } = useInventoryStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [hardwareNameFilter, setHardwareNameFilter] = useState('');
  const [deviceCategoryFilter, setDeviceCategoryFilter] = useState('');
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

  const filtered = useMemo(() => {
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
  }, [categoryRecords, hardwareNameFilter, deviceCategoryFilter, searchQuery]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 筛选区域 */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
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
          {category === '硬件' && (
            <>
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
            </>
          )}
        </div>

        <button
          onClick={() => {
            setSearchQuery('');
            setHardwareNameFilter('');
            setDeviceCategoryFilter('');
            setCurrentPage(1);
          }}
          className="px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw size={14} /> 重置
        </button>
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
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginated.map((r, idx) => {
                const seq = (currentPage - 1) * pageSize + idx + 1;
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
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold border ${
                        r.actionType === '绑定'
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                      }`}>
                        {r.actionType}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium">{r.operator}</td>
                    <td className="p-3.5 text-slate-400 font-mono">{r.actionTime}</td>
                    <td className="p-3.5 text-slate-500">{r.remark}</td>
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
