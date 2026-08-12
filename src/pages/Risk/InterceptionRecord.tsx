import React, { useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';

interface TransactionInterception {
  id: number;
  merchantId: string;
  merchantName: string;
  address: string;
  consumerId: string;
  consumerIp: string;
  consumerRegion: string;
  paymentMethod: string;
  amount: number;
  reason: string;
  interceptTime: string;
}

const mockData: TransactionInterception[] = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  merchantId: `M${1000 + i}`,
  merchantName: `商户_${i + 1}`,
  address: `街道地址${i}`,
  consumerId: `C${2000 + i}`,
  consumerIp: `192.168.1.${i}`,
  consumerRegion: `地区${i}`,
  paymentMethod: ['微信', '支付宝', '云闪付', '银联小程序'][i % 4],
  amount: Math.floor(Math.random() * 1000) + 10,
  reason: '异常地理位置',
  interceptTime: `2026-06-05 10:00:00`,
}));

export default function InterceptionRecordPage() {
  const [data] = useState<TransactionInterception[]>(mockData);
  const [filteredData, setFilteredData] = useState<TransactionInterception[]>(mockData);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({ 
      merchantId: '', 
      merchantName: '', 
      paymentMethod: [] as string[],
      startDate: '',
      endDate: ''
  });

  const handleSearch = () => {
      const filtered = data.filter(item => {
          const matchId = !filters.merchantId || item.merchantId === filters.merchantId;
          const matchName = !filters.merchantName || item.merchantName.includes(filters.merchantName);
          const matchPayment = filters.paymentMethod.length === 0 || filters.paymentMethod.includes(item.paymentMethod);
          const matchDate = (!filters.startDate || item.interceptTime >= `${filters.startDate} 00:00:00`) && 
                            (!filters.endDate || item.interceptTime <= `${filters.endDate} 23:59:59`);
          return matchId && matchName && matchPayment && matchDate;
      });
      setFilteredData(filtered);
      setCurrentPage(1);
  };

  const handleReset = () => {
      setFilters({ merchantId: '', merchantName: '', paymentMethod: [], startDate: '', endDate: '' });
      setFilteredData(data);
      setCurrentPage(1);
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-600">聚合商户号:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入聚合商户号" value={filters.merchantId} onChange={(e) => setFilters({...filters, merchantId: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">商户名称:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入商户名称" value={filters.merchantName} onChange={(e) => setFilters({...filters, merchantName: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
            <span className="text-gray-600">支付方式:</span>
            <div className="w-48">
              <MultiSelect 
                options={[
                  {value: '微信', label: '微信'},
                  {value: '支付宝', label: '支付宝'},
                  {value: '云闪付', label: '云闪付'},
                  {value: '银联小程序', label: '银联小程序'}
                ]} 
                value={filters.paymentMethod} 
                onChange={(val) => setFilters({...filters, paymentMethod: val})} 
              />
            </div>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-gray-600">拦截时间:</span>
            <DateRangePicker 
                startDate={filters.startDate}
                endDate={filters.endDate}
                onChange={(start, end) => setFilters({...filters, startDate: start, endDate: end})}
            />
        </div>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-700" onClick={handleSearch}>
          <Search size={16} /> 查询
        </button>
        <button className="border border-gray-300 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-gray-100 text-gray-700" onClick={handleReset}>
          <RotateCcw size={16} /> 重置
        </button>
        <button 
            className="border border-blue-600 text-blue-600 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-50"
            onClick={() => {
                const csvContent = "data:text/csv;charset=utf-8," + 
                    ["序号,聚合商户号,商户名称,实际地址,消费者ID,消费者IP,消费者地区,支付方式,支付金额,拦截原因,拦截时间"].concat(
                        filteredData.map(item => `${item.id},${item.merchantId},${item.merchantName},${item.address},${item.consumerId},${item.consumerIp},${item.consumerRegion},${item.paymentMethod},${item.amount},${item.reason},${item.interceptTime}`)
                    ).join("\n");
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", "transaction_interception.csv");
                document.body.appendChild(link);
                link.click();
            }}
        >
          导出
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
            <thead className="bg-[#f8faff] text-gray-600 font-medium whitespace-nowrap">
                <tr>
                    <th className="p-4">序号</th>
                    <th className="p-4">聚合商户号</th>
                    <th className="p-4">商户名称</th>
                    <th className="p-4">实际地址</th>
                    <th className="p-4">消费者ID</th>
                    <th className="p-4">消费者IP</th>
                    <th className="p-4">消费者地区</th>
                    <th className="p-4">支付方式</th>
                    <th className="p-4">支付金额</th>
                    <th className="p-4">拦截原因</th>
                    <th className="p-4">拦截时间</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((item, index) => (
                    <tr key={item.id} className="text-center text-gray-800 hover:bg-gray-50">
                        <td className="p-4">{(currentPage - 1) * pageSize + index + 1}</td>
                        <td className="p-4">{item.merchantId}</td>
                        <td className="p-4">{item.merchantName}</td>
                        <td className="p-4">{item.address}</td>
                        <td className="p-4">{item.consumerId}</td>
                        <td className="p-4">{item.consumerIp}</td>
                        <td className="p-4">{item.consumerRegion}</td>
                        <td className="p-4">{item.paymentMethod}</td>
                        <td className="p-4">{item.amount.toFixed(2)}</td>
                        <td className="p-4 text-red-600">{item.reason}</td>
                        <td className="p-4">{item.interceptTime}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        {/* 分页 */}
        <div className="flex items-center justify-end gap-2 p-4 text-sm text-gray-600 border-t">
          <span>{filteredData.length > 0 ? `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredData.length)}` : '0-0'} 共{filteredData.length}条</span>
          <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} className="px-2 py-1 border rounded disabled:text-gray-400">&lt;</button>
          <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded border border-blue-200">{currentPage}</span>
          <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredData.length / pageSize)))} disabled={currentPage === Math.ceil(filteredData.length / pageSize) || filteredData.length === 0} className="px-2 py-1 border rounded disabled:text-gray-400">&gt;</button>
          <select value={pageSize} onChange={(e) => {setPageSize(Number(e.target.value)); setCurrentPage(1);}} className="border rounded p-1">
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
          </select>
        </div>
      </div>
    </div>
  );
}
