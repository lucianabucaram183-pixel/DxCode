import React, { useState } from 'react';
import { Search, RotateCcw, Download, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface AnomalyRecord {
  id: number;
  merchantName: string;
  merchantId: string;
  region: string;
  address: string;
  reason: string;
  recordTime: string;
}

const mockData: AnomalyRecord[] = Array.from({ length: 50 }, (_, i) => ({
  id: i + 1,
  merchantName: i % 2 === 0 ? "信阳市羊山区马郎按摩店" : "赛罕区爱文花甲小吃店",
  merchantId: i % 2 === 0 ? "627263797267376926" : "993922629986322296",
  region: '',
  address: "内蒙古自治区附中东巷",
  reason: '地址解析经纬度失败：参数错误',
  recordTime: `2026-06-06 ${10 + Math.floor(i / 5)}:${Math.floor(Math.random() * 60)}:00`,
}));

export default function AnomalyRecordPage() {
  const [data] = useState<AnomalyRecord[]>(mockData);
  const [filteredData, setFilteredData] = useState<AnomalyRecord[]>(mockData);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({ merchantName: '', merchantId: '' });

  const handleSearch = () => {
    const filtered = data.filter(item => {
      const matchName = !filters.merchantName || item.merchantName.includes(filters.merchantName);
      const matchId = !filters.merchantId || item.merchantId.includes(filters.merchantId);
      return matchName && matchId;
    });
    setFilteredData(filtered);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({ merchantName: '', merchantId: '' });
    setFilteredData(data);
    setCurrentPage(1);
  };

  const exportToExcel = () => {
    const headers = ["序号", "商户名称", "商户号", "商户所属区域", "商户地址", "异常原因", "记录时间"];
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + 
      [headers.join(",")].concat(
        filteredData.map(item => `${item.id},${item.merchantName},${item.merchantId},${item.region},${item.address},${item.reason},${item.recordTime}`)
      ).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "address_anomaly_records.csv");
    document.body.appendChild(link);
    link.click();
  };

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-600">商户名称:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入商户名称" value={filters.merchantName} onChange={(e) => setFilters({...filters, merchantName: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">商户号:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600" placeholder="请输入商户号" value={filters.merchantId} onChange={(e) => setFilters({...filters, merchantId: e.target.value})} />
        </div>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-700 shadow-sm" onClick={handleSearch}>
          <Search size={16} /> 查询
        </button>
        <button className="border border-gray-300 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-gray-100 text-gray-700" onClick={handleReset}>
          <RotateCcw size={16} /> 重置
        </button>
        <button className="border border-blue-600 text-blue-600 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-50" onClick={exportToExcel}>
          <Download size={16} /> 导出
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm text-center">
            <thead className="bg-[#f8faff] text-gray-600 font-medium whitespace-nowrap">
                <tr>
                    <th className="p-4">序号</th>
                    <th className="p-4 cursor-pointer hover:text-blue-600">商户名称 ↕</th>
                    <th className="p-4 cursor-pointer hover:text-blue-600">商户号 ↕</th>
                    <th className="p-4">商户所属区域</th>
                    <th className="p-4">商户地址</th>
                    <th className="p-4">异常原因</th>
                    <th className="p-4 cursor-pointer hover:text-blue-600">记录时间 ↕</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {paginatedData.map((item, index) => (
                    <tr key={item.id} className="text-gray-800 hover:bg-gray-50">
                        <td className="p-4">{(currentPage - 1) * pageSize + index + 1}</td>
                        <td className="p-4">{item.merchantName}</td>
                        <td className="p-4">{item.merchantId}</td>
                        <td className="p-4">{item.region}</td>
                        <td className="p-4">{item.address}</td>
                        <td className="p-4 text-gray-500">{item.reason}</td>
                        <td className="p-4 text-gray-500">{item.recordTime}</td>
                    </tr>
                ))}
            </tbody>
        </table>
        {/* 分页 */}
        <div className="flex items-center justify-end gap-2 p-4 text-sm text-gray-600 border-t">
          <span>{filteredData.length > 0 ? `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredData.length)}` : '0-0'} 共{filteredData.length}条</span>
          <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1} className="p-1 border rounded disabled:text-gray-300"><ChevronsLeft size={16} /></button>
          <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} className="p-1 border rounded disabled:text-gray-300"><ChevronLeft size={16} /></button>
          <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded border border-blue-200">{currentPage}</span>
          <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages || filteredData.length === 0} className="p-1 border rounded disabled:text-gray-300"><ChevronRight size={16} /></button>
          <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || filteredData.length === 0} className="p-1 border rounded disabled:text-gray-300"><ChevronsRight size={16} /></button>
          <select value={pageSize} onChange={(e) => {setPageSize(Number(e.target.value)); setCurrentPage(1);}} className="border rounded p-1">
            <option value={10}>10 条/页</option>
            <option value={20}>20 条/页</option>
            <option value={50}>50 条/页</option>
          </select>
          <div className="flex items-center gap-1">
              <span>跳至</span>
              <input type="number" min={1} max={totalPages} className="w-12 border rounded px-1 text-center" onKeyDown={(e) => {
                  if(e.key === 'Enter') {
                      const page = Math.min(Math.max(1, Number(e.currentTarget.value)), totalPages);
                      setCurrentPage(page);
                  }
              }} />
              <span>页</span>
          </div>
        </div>
      </div>
    </div>
  );
}
