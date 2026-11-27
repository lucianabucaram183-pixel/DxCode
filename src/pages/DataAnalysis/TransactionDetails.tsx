import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, Download, X, Receipt, Wallet } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import M3Select from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import { usePermission } from '../../hooks/usePermission';

/** 交易类型（抖音支付 / 抖音月付为本次新增类型） */
const PAY_TYPES = ['微信支付', '支付宝', '云闪付', '银行卡刷卡', '抖音支付', '抖音月付'];
/** 交易方式 */
const PAY_METHODS = ['扫码支付', '被扫支付', '刷脸支付', '聚合码支付', '线上支付'];
/** 所属通道 */
const CHANNELS = ['拉卡拉', '易生', '国通', '银盛', '乐刷', '富友', '中投', '兴业自收单', '平安自收单'];
/** 交易状态 */
const ORDER_STATUSES = ['交易成功', '已退款', '部分退款', '交易关闭', '支付失败'];

/** 按支付类型取手续费率（演示用） */
const FEE_RATE: Record<string, number> = {
  微信支付: 0.0038,
  支付宝: 0.0038,
  云闪付: 0.0038,
  银行卡刷卡: 0.006,
  抖音支付: 0.0038,
  抖音月付: 0.006,
};

interface TransactionRow {
  orderId: string;
  channelOrderNo: string;
  tradeTime: string;
  merchantName: string;
  merchantNo: string;
  thirdPartyMerchantId: string;
  channel: string;
  payType: string;
  payMethod: string;
  amount: number;
  fee: number;
  netAmount: number;
  orderStatus: string;
  refundAmount: number;
  deviceSn: string;
  storeName: string;
  salesPerson: string;
  teamName: string;
  settlementType: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 演示数据：60 条交易流水，覆盖各通道 / 交易类型（含抖音支付、抖音月付）/ 交易状态 */
const MOCK_ORDERS: TransactionRow[] = Array.from({ length: 60 }, (_, i) => {
  const channel = CHANNELS[i % CHANNELS.length];
  const payType = PAY_TYPES[(i * 5 + 3) % PAY_TYPES.length];
  const payMethod = PAY_METHODS[(i * 3 + 1) % PAY_METHODS.length];
  const day = 26 - (i % 22);
  const tradeTime = `2026-11-${pad(day)} ${pad(8 + (i % 12))}:${pad((i * 7) % 60)}:${pad((i * 13) % 60)}`;
  const amount = Math.round((12.5 + ((i * 137) % 4800) / 10) * 100) / 100;
  const fee = Math.round(amount * (FEE_RATE[payType] ?? 0.0038) * 100) / 100;
  const status = ORDER_STATUSES[i % 9 === 4 ? 1 : i % 11 === 6 ? 2 : i % 13 === 9 ? 3 : i % 17 === 12 ? 4 : 0];
  const refundAmount = status === '已退款' ? amount : status === '部分退款' ? Math.round(amount * 0.4 * 100) / 100 : 0;
  return {
    orderId: `ORD20261126${String(100000 + i * 137)}`,
    channelOrderNo: `TP${String(880000000 + i * 271)}`,
    tradeTime,
    merchantName: `示例商户${String((i % 24) + 1).padStart(2, '0')}号店`,
    merchantNo: `AGG${String(3000 + (i % 24))}`,
    thirdPartyMerchantId: `8${String(210000000 + (i % 24) * 17)}`,
    channel,
    payType,
    payMethod,
    amount,
    fee,
    netAmount: Math.round((amount - fee) * 100) / 100,
    orderStatus: status,
    refundAmount,
    deviceSn: `SN202611${String(81000 + (i % 24) * 3)}`,
    storeName: `示例门店${(i % 24) + 1}`,
    salesPerson: `业务员${(i % 8) + 1}`,
    teamName: `团队${(i % 5) + 1}`,
    settlementType: ['D0', 'D1', 'T1'][i % 3],
  };
});

const yuan = (n: number) => `¥ ${n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** 交易类型标签配色：抖音支付 / 抖音月付使用独立配色区分 */
const PAY_TYPE_CLS: Record<string, string> = {
  微信支付: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  支付宝: 'bg-blue-50 text-blue-700 border-blue-200',
  云闪付: 'bg-violet-50 text-violet-700 border-violet-200',
  银行卡刷卡: 'bg-amber-50 text-amber-700 border-amber-200',
  抖音支付: 'bg-zinc-900 text-white border-zinc-900',
  抖音月付: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_CLS: Record<string, string> = {
  交易成功: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  已退款: 'bg-amber-50 text-amber-700 border-amber-200',
  部分退款: 'bg-orange-50 text-orange-700 border-orange-200',
  交易关闭: 'bg-gray-100 text-gray-600 border-gray-200',
  支付失败: 'bg-rose-50 text-rose-700 border-rose-200',
};

const inputCls =
  'w-full px-3 py-2 text-sm border border-gray-300 rounded-xl outline-none transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center gap-2 min-w-0">
    <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">{label}:</label>
    <div className="flex-1 min-w-0">{children}</div>
  </div>
);

export default function TransactionDetails() {
  const { hasButton, filterFields } = usePermission();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dateRange, setDateRange] = useState<[string, string]>(['', '']);
  const [filters, setFilters] = useState({
    merchantName: '',
    merchantNo: '',
    orderId: '',
    channel: '全部',
    payTypes: ['全部'],
    payMethod: '全部',
    orderStatus: '全部',
    salesPerson: '',
    deviceSn: '',
  });
  const [detailRow, setDetailRow] = useState<TransactionRow | null>(null);

  const setFilter = (key: string, value: unknown) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handlePayTypesChange = (values: string[]) => {
    let next = values;
    if (next.includes('全部') && next.length > 1) next = next.filter((v) => v !== '全部');
    if (next.length === 0) next = ['全部'];
    setFilter('payTypes', next);
  };

  const handleReset = () => {
    setDateRange(['', '']);
    setFilters({
      merchantName: '',
      merchantNo: '',
      orderId: '',
      channel: '全部',
      payTypes: ['全部'],
      payMethod: '全部',
      orderStatus: '全部',
      salesPerson: '',
      deviceSn: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_ORDERS.filter((row) => {
      if (filters.merchantName && !row.merchantName.includes(filters.merchantName)) return false;
      if (filters.merchantNo && !row.merchantNo.includes(filters.merchantNo)) return false;
      if (filters.orderId && !row.orderId.includes(filters.orderId)) return false;
      if (filters.deviceSn && !row.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.salesPerson && !row.salesPerson.includes(filters.salesPerson)) return false;
      if (filters.channel !== '全部' && row.channel !== filters.channel) return false;
      if (filters.payMethod !== '全部' && row.payMethod !== filters.payMethod) return false;
      if (filters.orderStatus !== '全部' && row.orderStatus !== filters.orderStatus) return false;
      if (!filters.payTypes.includes('全部') && !filters.payTypes.includes(row.payType)) return false;
      const day = row.tradeTime.slice(0, 10);
      if (dateRange[0] && day < dateRange[0]) return false;
      if (dateRange[1] && day > dateRange[1]) return false;
      return true;
    });
  }, [filters, dateRange]);

  const stats = useMemo(() => {
    const success = filteredData.filter((r) => r.orderStatus === '交易成功' || r.orderStatus === '部分退款');
    const amount = success.reduce((s, r) => s + r.amount, 0);
    const fee = success.reduce((s, r) => s + r.fee, 0);
    return {
      count: filteredData.length,
      amount: Math.round(amount * 100) / 100,
      fee: Math.round(fee * 100) / 100,
      netAmount: Math.round((amount - fee) * 100) / 100,
      refundCount: filteredData.filter((r) => r.orderStatus === '已退款' || r.orderStatus === '部分退款').length,
      refundAmount: Math.round(filteredData.reduce((s, r) => s + r.refundAmount, 0) * 100) / 100,
    };
  }, [filteredData]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleExport = () => {
    const headers = [
      '交易时间',
      '交易订单号',
      '通道订单号',
      '商户名称',
      '商户号',
      '三方商户号',
      '所属通道',
      '交易类型',
      '交易方式',
      '交易金额',
      '手续费',
      '净额',
      '交易状态',
      '退款金额',
      '设备SN',
      '业务员',
      '所属团队',
      '结算周期',
    ];
    const rows = filteredData.map((r) => [
      r.tradeTime,
      r.orderId,
      r.channelOrderNo,
      r.merchantName,
      r.merchantNo,
      r.thirdPartyMerchantId,
      r.channel,
      r.payType,
      r.payMethod,
      r.amount.toFixed(2),
      r.fee.toFixed(2),
      r.netAmount.toFixed(2),
      r.orderStatus,
      r.refundAmount.toFixed(2),
      r.deviceSn,
      r.salesPerson,
      r.teamName,
      r.settlementType,
    ]);
    const csv = [headers, ...rows].map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `交易明细_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: { key: string; title: string; width?: string; align?: string; render: (row: TransactionRow) => React.ReactNode }[] = [
    {
      key: 'tradeTime',
      title: '交易时间',
      width: 'w-[148px]',
      render: (r) => <span className="whitespace-nowrap text-gray-700">{r.tradeTime}</span>,
    },
    {
      key: 'orderId',
      title: '交易订单号',
      width: 'w-[170px]',
      render: (r) => <span className="font-mono text-xs text-gray-700">{r.orderId}</span>,
    },
    {
      key: 'merchantNo',
      title: '商户号',
      width: 'w-[110px]',
      render: (r) => <span className="font-mono text-xs text-gray-600">{r.merchantNo}</span>,
    },
    {
      key: 'merchantName',
      title: '商户名称',
      width: 'w-[160px]',
      render: (r) => <span className="text-gray-800 font-medium">{r.merchantName}</span>,
    },
    {
      key: 'channel',
      title: '所属通道',
      width: 'w-[110px]',
      render: (r) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
          {r.channel}
        </span>
      ),
    },
    {
      key: 'payType',
      title: '交易类型',
      width: 'w-[110px]',
      render: (r) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${PAY_TYPE_CLS[r.payType] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
          {r.payType}
        </span>
      ),
    },
    {
      key: 'payMethod',
      title: '交易方式',
      width: 'w-[100px]',
      render: (r) => <span className="whitespace-nowrap text-gray-600">{r.payMethod}</span>,
    },
    {
      key: 'amount',
      title: '交易金额',
      width: 'w-[120px]',
      align: 'text-right',
      render: (r) => <span className="font-mono font-semibold text-gray-900 whitespace-nowrap">{yuan(r.amount)}</span>,
    },
    {
      key: 'fee',
      title: '手续费',
      width: 'w-[100px]',
      align: 'text-right',
      render: (r) => <span className="font-mono text-gray-600 whitespace-nowrap">{yuan(r.fee)}</span>,
    },
    {
      key: 'netAmount',
      title: '净额',
      width: 'w-[110px]',
      align: 'text-right',
      render: (r) => <span className="font-mono text-gray-700 whitespace-nowrap">{yuan(r.netAmount)}</span>,
    },
    {
      key: 'orderStatus',
      title: '交易状态',
      width: 'w-[100px]',
      render: (r) => (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap ${STATUS_CLS[r.orderStatus] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
          {r.orderStatus}
        </span>
      ),
    },
    {
      key: 'deviceSn',
      title: '设备SN',
      width: 'w-[130px]',
      render: (r) => <span className="font-mono text-xs text-gray-500">{r.deviceSn}</span>,
    },
    {
      key: 'salesPerson',
      title: '业务员',
      width: 'w-[90px]',
      render: (r) => (
        <div className="text-xs">
          <div className="text-gray-700">{r.salesPerson}</div>
          <div className="text-gray-400">{r.teamName}</div>
        </div>
      ),
    },
    ...(hasButton('btn:order:detail')
      ? [
          {
            key: 'action',
            title: '操作',
            width: 'w-[80px]',
            render: (r: TransactionRow) => (
              <button
                onClick={() => setDetailRow(r)}
                className="px-3 py-1 rounded-full text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 border border-primary-100 transition-colors"
              >
                详情
              </button>
            ),
          },
        ]
      : []),
  ];

  const visibleColumns = filterFields('/order', columns);

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          <Field label="交易时间">
            <DateRangePicker
              startDate={dateRange[0]}
              endDate={dateRange[1]}
              onChange={(start, end) => {
                setDateRange([start || '', end || '']);
                setCurrentPage(1);
              }}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <Field label="商户名称">
            <input
              className={inputCls}
              placeholder="请输入商户名称"
              value={filters.merchantName}
              onChange={(e) => setFilter('merchantName', e.target.value)}
            />
          </Field>
          <Field label="商户号">
            <input
              className={inputCls}
              placeholder="请输入商户号"
              value={filters.merchantNo}
              onChange={(e) => setFilter('merchantNo', e.target.value)}
            />
          </Field>
          <Field label="交易订单号">
            <input
              className={inputCls}
              placeholder="请输入交易订单号"
              value={filters.orderId}
              onChange={(e) => setFilter('orderId', e.target.value)}
            />
          </Field>
          <Field label="所属通道">
            <M3Select
              value={filters.channel}
              onChange={(v) => setFilter('channel', (v as string) || '全部')}
              options={[{ value: '全部', label: '全部' }, ...CHANNELS.map((c) => ({ value: c, label: c }))]}
              placeholder="请选择通道"
              searchable={false}
            />
          </Field>
          <Field label="交易类型">
            <MultiSelect
              options={[{ value: '全部', label: '全部' }, ...PAY_TYPES.map((t) => ({ value: t, label: t }))]}
              value={filters.payTypes}
              onChange={handlePayTypesChange}
            />
          </Field>
          <Field label="交易方式">
            <M3Select
              value={filters.payMethod}
              onChange={(v) => setFilter('payMethod', (v as string) || '全部')}
              options={[{ value: '全部', label: '全部' }, ...PAY_METHODS.map((m) => ({ value: m, label: m }))]}
              placeholder="请选择交易方式"
              searchable={false}
            />
          </Field>
          <Field label="交易状态">
            <M3Select
              value={filters.orderStatus}
              onChange={(v) => setFilter('orderStatus', (v as string) || '全部')}
              options={[{ value: '全部', label: '全部' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s }))]}
              placeholder="请选择交易状态"
              searchable={false}
            />
          </Field>
          <Field label="业务员账号">
            <input
              className={inputCls}
              placeholder="请输入业务员姓名"
              value={filters.salesPerson}
              onChange={(e) => setFilter('salesPerson', e.target.value)}
            />
          </Field>
          <Field label="设备SN">
            <input
              className={inputCls}
              placeholder="请输入设备SN"
              value={filters.deviceSn}
              onChange={(e) => setFilter('deviceSn', e.target.value)}
            />
          </Field>
          <div className="flex items-center gap-3 lg:col-span-4 flex-wrap">
            <button
              onClick={() => setCurrentPage(1)}
              className="px-6 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm shadow-primary-600/25 transition-all active:scale-[0.98] inline-flex items-center gap-1.5"
            >
              <Search size={16} /> 查询
            </button>
            <button
              onClick={handleReset}
              className="px-6 py-2 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all inline-flex items-center gap-1.5"
            >
              <RotateCcw size={16} /> 重置
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <RuleInfoModal
                title="交易明细规则说明"
                rules={[
                  '交易明细按交易时间倒序展示平台内全部交易流水，支持按时间、通道、交易类型、交易状态等条件筛选。',
                  '交易类型包含：微信支付、支付宝、云闪付、银行卡刷卡、抖音支付、抖音月付。',
                  '抖音支付：商户通过抖音渠道完成的支付交易；抖音月付：用户使用抖音月付（信用支付）完成的交易，费率与普通交易可能存在差异。',
                  '交易金额 = 用户实际支付金额；手续费按商户费率计算；净额 = 交易金额 - 手续费。',
                  '已退款 / 部分退款交易保留原始交易金额，退款金额单独统计，不计入净额汇总。',
                  '支持导出当前筛选结果为 Excel（CSV）文件用于线下分析。',
                ]}
              />
              {hasButton('btn:order:export') && (
                <button
                  onClick={handleExport}
                  className="px-4 py-2 rounded-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Download size={16} /> 导出交易流水
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 汇总统计 */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-3 flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
        <span className="inline-flex items-center gap-1.5 text-gray-500">
          <Receipt size={15} className="text-primary-500" /> 交易笔数：
          <span className="font-semibold text-gray-900">{stats.count}</span>
        </span>
        <span className="text-gray-500">交易金额：<span className="font-semibold text-gray-900">{yuan(stats.amount)}</span></span>
        <span className="text-gray-500">手续费：<span className="font-semibold text-gray-900">{yuan(stats.fee)}</span></span>
        <span className="text-gray-500">净额：<span className="font-semibold text-emerald-600">{yuan(stats.netAmount)}</span></span>
        <span className="inline-flex items-center gap-1.5 text-gray-500">
          <Wallet size={15} className="text-amber-500" /> 退款笔数：
          <span className="font-semibold text-gray-900">{stats.refundCount}</span>
        </span>
        <span className="text-gray-500">退款金额：<span className="font-semibold text-amber-600">{yuan(stats.refundAmount)}</span></span>
      </div>

      {/* 明细表 */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100">
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    className={`text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap ${col.align || ''} ${col.width || ''}`}
                  >
                    {col.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {paginatedData.map((row) => (
                <tr key={row.orderId} className="border-b border-gray-50 hover:bg-primary-50/30 transition-colors">
                  {visibleColumns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 ${col.align || ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {paginatedData.length === 0 && <div className="text-center py-12 text-gray-400">暂无交易数据</div>}
        {filteredData.length > 0 && (
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredData.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* 订单详情 */}
      {detailRow && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[720px] max-w-full border border-gray-100 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-7 py-5 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">交易详情</h3>
                <div className="text-xs text-gray-400 mt-0.5 font-mono">{detailRow.orderId}</div>
              </div>
              <button
                onClick={() => setDetailRow(null)}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-6 overflow-y-auto">
              <section>
                <div className="text-sm font-bold text-gray-900 mb-3">交易信息</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  <DetailItem label="交易订单号" value={<span className="font-mono text-xs">{detailRow.orderId}</span>} />
                  <DetailItem label="通道订单号" value={<span className="font-mono text-xs">{detailRow.channelOrderNo}</span>} />
                  <DetailItem label="交易时间" value={detailRow.tradeTime} />
                  <DetailItem label="交易类型" value={detailRow.payType} />
                  <DetailItem label="交易方式" value={detailRow.payMethod} />
                  <DetailItem
                    label="交易状态"
                    value={
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${STATUS_CLS[detailRow.orderStatus] || ''}`}>
                        {detailRow.orderStatus}
                      </span>
                    }
                  />
                  <DetailItem label="交易金额" value={<span className="font-mono font-semibold">{yuan(detailRow.amount)}</span>} />
                  <DetailItem label="手续费" value={<span className="font-mono">{yuan(detailRow.fee)}</span>} />
                  <DetailItem label="净额" value={<span className="font-mono font-semibold text-emerald-600">{yuan(detailRow.netAmount)}</span>} />
                  <DetailItem label="退款金额" value={<span className="font-mono">{yuan(detailRow.refundAmount)}</span>} />
                  <DetailItem label="结算周期" value={detailRow.settlementType} />
                </div>
              </section>
              <section>
                <div className="text-sm font-bold text-gray-900 mb-3">商户信息</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-sm">
                  <DetailItem label="商户名称" value={detailRow.merchantName} />
                  <DetailItem label="商户号" value={<span className="font-mono text-xs">{detailRow.merchantNo}</span>} />
                  <DetailItem label="三方商户号" value={<span className="font-mono text-xs">{detailRow.thirdPartyMerchantId}</span>} />
                  <DetailItem label="所属通道" value={detailRow.channel} />
                  <DetailItem label="所属门店" value={detailRow.storeName} />
                  <DetailItem label="设备SN" value={<span className="font-mono text-xs">{detailRow.deviceSn}</span>} />
                  <DetailItem label="业务员" value={detailRow.salesPerson} />
                  <DetailItem label="所属团队" value={detailRow.teamName} />
                </div>
              </section>
            </div>
            <div className="px-7 py-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setDetailRow(null)}
                className="px-6 py-2 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98]"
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

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="min-w-0">
    <div className="text-xs text-gray-400 mb-0.5">{label}</div>
    <div className="text-gray-800 break-all">{value}</div>
  </div>
);
