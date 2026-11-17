import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Download,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react';
import { GtgyDistributionTier, GtgyTopMerchantItem } from '../../types/gtgyMonitor';
import { cn } from '../../lib/utils';

export interface TierMerchantsModalProps {
  isOpen: boolean;
  tier: GtgyDistributionTier | null;
  onClose: () => void;
  onExport: (tier: GtgyDistributionTier, exportList?: GtgyTopMerchantItem[]) => void;
}

export default function TierMerchantsModal({
  isOpen,
  tier,
  onClose,
  onExport,
}: TierMerchantsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 过滤匹配
  const filteredList = useMemo(() => {
    if (!tier || !tier.merchants) return [];
    if (!searchQuery.trim()) return tier.merchants;
    const kw = searchQuery.trim().toLowerCase();
    return tier.merchants.filter((item) => {
      return (
        item.merchantName.toLowerCase().includes(kw) ||
        item.operatingName.toLowerCase().includes(kw) ||
        item.aggregateMerchantNo.toLowerCase().includes(kw) ||
        (item.salespersonName && item.salespersonName.toLowerCase().includes(kw)) ||
        (item.branchCompany && item.branchCompany.toLowerCase().includes(kw)) ||
        (item.groupName && item.groupName.toLowerCase().includes(kw))
      );
    });
  }, [tier, searchQuery]);

  // 分页数据
  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage, pageSize]);

  if (!isOpen || !tier) return null;

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleQueryChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-[1360px] w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150 text-xs">
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                'w-3 h-3 rounded-full',
                tier.colorTheme === 'amber' && 'bg-amber-500',
                tier.colorTheme === 'orange' && 'bg-orange-500',
                tier.colorTheme === 'rose' && 'bg-rose-500',
                tier.colorTheme === 'emerald' && 'bg-emerald-500'
              )}
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {tier.name} · 商户明细
                </h3>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold',
                    tier.colorTheme === 'amber' &&
                      'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
                    tier.colorTheme === 'orange' &&
                      'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
                    tier.colorTheme === 'rose' &&
                      'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
                    tier.colorTheme === 'emerald' &&
                      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  )}
                >
                  {tier.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                当前档位共纳管已报名商户 <strong className="font-mono text-slate-700 dark:text-zinc-200">{tier.merchantCount}</strong> 户，
                累计交易额 ¥<strong className="font-mono text-slate-700 dark:text-zinc-200">{tier.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</strong> 元
                （动作规约: {tier.ruleDesc}）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="关闭弹窗"
            title="关闭弹窗"
          >
            <X size={18} />
          </button>
        </div>

        {/* 工具栏：搜索与导出 */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 bg-slate-50/50 dark:bg-zinc-800/20">
          <div className="relative w-full sm:w-80">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="搜索商户名称 / 经营名称 / 聚合商户号 / 业务员..."
              value={searchQuery}
              onChange={(e) => handleQueryChange(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => onExport(tier, filteredList)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold text-xs transition-colors cursor-pointer shadow-xs active:scale-95"
            >
              <Download size={13} />
              <span>导出 Excel {filteredList.length > 0 ? `(${filteredList.length}条)` : ''}</span>
            </button>
          </div>
        </div>

        {/* 表格容器 */}
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50/90 dark:bg-zinc-800/80 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800 sticky top-0 z-10 select-none">
              <tr>
                <th className="px-3 py-3 text-center whitespace-nowrap">序号</th>
                {/* 1. 商户名称 */}
                <th className="px-3.5 py-3 whitespace-nowrap min-w-[160px]">商户名称</th>
                {/* 2. 经营名称 */}
                <th className="px-3.5 py-3 whitespace-nowrap min-w-[150px]">经营名称</th>
                {/* 3. 聚合商户号 */}
                <th className="px-3 py-3 whitespace-nowrap font-mono">聚合商户号</th>
                {/* 4. 商户性质 */}
                <th className="px-2.5 py-3 text-center whitespace-nowrap">商户性质</th>
                {/* 5. 所属业务员 */}
                <th className="px-3 py-3 whitespace-nowrap">所属业务员</th>
                {/* 6. 所属分公司 */}
                <th className="px-3 py-3 whitespace-nowrap">所属分公司</th>
                {/* 7. 所属运营中心 */}
                <th className="px-3 py-3 whitespace-nowrap">所属运营中心</th>
                {/* 8. 所属集团 */}
                <th className="px-3.5 py-3 whitespace-nowrap min-w-[130px]">所属集团</th>
                {/* 9. 累计交易金额 */}
                <th className="px-3.5 py-3 text-right whitespace-nowrap">累计交易金额(元)</th>
                {/* 10. 贷记卡交易金额 */}
                <th className="px-3.5 py-3 text-right whitespace-nowrap">贷记卡交易金额(元)</th>
                {/* 11. 贷记卡占比 */}
                <th className="px-3.5 py-3 text-right whitespace-nowrap">贷记卡占比</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-14 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileSpreadsheet size={32} className="text-slate-300 dark:text-zinc-600 stroke-1" />
                      <span>未找到符合条件的商户明细记录</span>
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => handleQueryChange('')}
                          className="text-xs text-primary-600 hover:underline mt-0.5"
                        >
                          清除搜索关键字
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, index) => {
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      {/* 序号 */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap font-mono text-slate-400">
                        {(currentPage - 1) * pageSize + index + 1}
                      </td>

                      {/* 1. 商户名称 */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-semibold text-slate-900 dark:text-white">
                        {item.merchantName}
                      </td>

                      {/* 2. 经营名称 */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operatingName}
                      </td>

                      {/* 3. 聚合商户号 */}
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono text-slate-700 dark:text-zinc-300">
                        {item.aggregateMerchantNo}
                      </td>

                      {/* 4. 商户性质 */}
                      <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border',
                            item.merchantNature === '企业'
                              ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/50'
                              : item.merchantNature === '个体户'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50'
                          )}
                        >
                          {item.merchantNature}
                        </span>
                      </td>

                      {/* 5. 所属业务员 */}
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-800 dark:text-zinc-200">
                        {item.salespersonName || '—'}
                      </td>

                      {/* 6. 所属分公司 */}
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.branchCompany || '—'}
                      </td>

                      {/* 7. 所属运营中心 */}
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600 dark:text-zinc-300">
                        {item.operationCenter || '—'}
                      </td>

                      {/* 8. 所属集团 */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-medium text-slate-800 dark:text-zinc-200">
                        {item.groupName || '—'}
                      </td>

                      {/* 9. 累计交易金额 */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-mono font-bold text-slate-900 dark:text-white">
                        ¥ {item.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* 10. 贷记卡交易金额 */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-mono text-indigo-600 dark:text-indigo-400">
                        ¥ {item.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* 11. 贷记卡占比 */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap font-mono">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded-full font-bold text-[11px]',
                            item.creditRatio >= 60
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : item.creditRatio >= 55
                              ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300'
                              : item.creditRatio >= 50
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          )}
                        >
                          {item.creditRatio.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部信息与分页 */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 bg-slate-50/50 dark:bg-zinc-800/20">
          <div className="text-slate-500 dark:text-zinc-400 text-xs">
            显示第 {(currentPage - 1) * pageSize + 1} 至{' '}
            {Math.min(currentPage * pageSize, filteredList.length)} 条，共{' '}
            <strong className="font-mono text-slate-800 dark:text-white">
              {filteredList.length}
            </strong>{' '}
            条商户记录
          </div>

          <div className="flex items-center gap-3">
            {/* 每页条数选择 */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span>每页</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-xs text-slate-800 dark:text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value={10}>10 条</option>
                <option value={20}>20 条</option>
                <option value={50}>50 条</option>
              </select>
            </div>

            {/* 翻页按钮 */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                className="p-1 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="上一页"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 font-mono text-xs text-slate-700 dark:text-zinc-300">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
                className="p-1 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                title="下一页"
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer ml-2"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
