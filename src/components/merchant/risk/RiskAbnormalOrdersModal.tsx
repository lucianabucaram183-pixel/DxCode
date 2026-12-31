import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { RiskMerchantRow } from '../../../types/riskMerchant';
import { formatRiskMoney, getRiskAbnormalOrders } from '../../../utils/riskMerchantStorage';
import Pagination from '../../ui/Pagination';

export interface RiskAbnormalOrdersModalProps {
  row: RiskMerchantRow;
  onClose: () => void;
}

/**
 * 异常流水弹窗
 * 默认 page=1、limit=10；total=0 时显示「暂无异常流水」
 * 交易金额接口单位为分，展示为 ￥1,234.56（2 位小数 + 千分位）
 */
export default function RiskAbnormalOrdersModal({ row, onClose }: RiskAbnormalOrdersModalProps) {
  const orders = useMemo(() => getRiskAbnormalOrders(row), [row]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const total = orders.length;
  const pageRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return orders.slice(start, start + pageSize);
  }, [orders, page, pageSize]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">异常流水</h3>
            <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-zinc-400">
              {row.merchantName} · 调查编号 {row.surveyId || '—'} · 共 {total} 笔
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-auto px-6 py-5">
          {total === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400 dark:border-zinc-700 dark:text-zinc-500">
              暂无异常流水
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-700">
              <table className="w-full min-w-[860px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 dark:bg-zinc-800/60 dark:text-zinc-300">
                  <tr>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">序号</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">国通平台订单号</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">三方单号</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">交易卡号</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">交易时间</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">交易金额</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">IP 交易归宿地</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-semibold">交易类型</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {pageRows.map((order, index) => (
                    <tr key={order.orderNo} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                      <td className="px-3 py-2.5 tabular-nums text-slate-500 dark:text-zinc-400">{(page - 1) * pageSize + index + 1}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-700 dark:text-zinc-200">{order.orderNo}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-600 dark:text-zinc-300">{order.threeOrderNo || '—'}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-slate-700 dark:text-zinc-200">{order.dealAccount}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-slate-600 dark:text-zinc-300">{order.dealTime}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold tabular-nums text-slate-800 dark:text-zinc-100">{formatRiskMoney(order.dealMoney)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 dark:text-zinc-300">{order.ipAdd}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-slate-600 dark:text-zinc-300">{order.orderType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-3 dark:border-zinc-800">
          {total > 0 ? (
            <Pagination
              totalItems={total}
              pageSize={pageSize}
              currentPage={page}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
              compact
            />
          ) : (
            <span className="text-xs text-slate-400 dark:text-zinc-500">共 0 条</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
