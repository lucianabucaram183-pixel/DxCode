import React, { useState } from 'react';
import { Search, RotateCcw, Download, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Cascader, { CascaderOption } from '../../components/ui/Cascader';
import MultiSelect from '../../components/ui/MultiSelect';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';

const regionOptions: CascaderOption[] = [
  {
    value: 'beijing',
    label: '北京市',
    children: [
      {
        value: 'chaoyang',
        label: '朝阳区',
        children: [{ value: 'chaoyang_sub', label: '朝阳街道' }]
      },
      { value: 'haidian', label: '海淀区' }
    ]
  },
  {
    value: 'zhejiang',
    label: '浙江省',
    children: [
      { value: 'hangzhou', label: '杭州市' },
      { value: 'ningbo', label: '宁波市' }
    ]
  }
];

interface DeviceRecord {
  id: number;
  merchantId: string;
  merchantName: string;
  latLonAddress: string;
  region: string;
  actualAddress: string;
  deviceType: string;
  deviceSn: string;
  latLong: string;
  deviceAddress: string;
  interceptType: string;
  interceptReason: string;
  interceptTime: string;
  tradingStatus: '正常' | '关闭';
}

const mockData: DeviceRecord[] = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  merchantId: `${10000 + i}`,
  merchantName: `商户_${i + 1}`,
  latLonAddress: `39.90, 116.40`,
  region: '北京市朝阳区',
  actualAddress: `实际地址_${i}`,
  deviceType: ['华智融云音箱MDP810', '碰一下云音箱Alihzrpyx', '扫码王MP0003'][i % 3],
  deviceSn: `SN${50000 + i}`,
  latLong: `39.90, 116.40`,
  deviceAddress: `设备地址_${i}`,
  interceptType: '超出经营范围',
  interceptReason: `设备和商户地址范围 ${41 + i}km`,
  interceptTime: `2026-06-05 ${10 + Math.floor(i / 5)}:${Math.floor(Math.random() * 60)}:00`,
  tradingStatus: i % 2 === 0 ? '正常' : '关闭',
}));

export default function DeviceRecordPage() {
  const [data, setData] = useState<DeviceRecord[]>(mockData);
  const [filteredData, setFilteredData] = useState<DeviceRecord[]>(mockData);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({ 
    merchantId: '', merchantName: '', region: '', deviceCategory: [] as string[], deviceType: [] as string[], deviceSn: '', startDate: '', endDate: '' 
  });

  const handleSearch = () => {
    const filtered = data.filter(item => {
      const matchId = !filters.merchantId || item.merchantId === filters.merchantId;
      const matchName = !filters.merchantName || item.merchantName.includes(filters.merchantName);
      // Cascader returns string with '-', e.g., '北京市-朝阳区'. Item region is '北京市朝阳区'.
      // Simple approximation: check if item.region contains the selected labels
      const matchRegion = !filters.region || filters.region.split('-').every(part => item.region.includes(part));
      
      const matchDeviceType = filters.deviceType.length === 0 || filters.deviceType.includes(item.deviceType);
      const matchDeviceCategory = filters.deviceCategory.length === 0 || filters.deviceCategory.includes(getDeviceCategory(item.deviceType));
      const matchSn = !filters.deviceSn || item.deviceSn === filters.deviceSn;
      const matchDate = (!filters.startDate || item.interceptTime >= `${filters.startDate} 00:00:00`) && 
                        (!filters.endDate || item.interceptTime <= `${filters.endDate} 23:59:59`);
      return matchId && matchName && matchRegion && matchDeviceType && matchDeviceCategory && matchSn && matchDate;
    });
    setFilteredData(filtered);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({ merchantId: '', merchantName: '', region: '', deviceCategory: [], deviceType: [], deviceSn: '', startDate: '', endDate: '' });
    setFilteredData(data);
    setCurrentPage(1);
  };

  const exportToExcel = () => {
    const headers = ["序号", "聚合商户号", "商户名称", "经纬度地址", "所属区域", "实际地址", "产品子类", "产品名称", "设备SN", "设备经纬度", "设备地址", "拦截类型", "拦截原因", "拦截时间"];
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + 
      [headers.join(",")].concat(
        filteredData.map(item => `${item.id},${item.merchantId},${item.merchantName},${item.latLonAddress},${item.region},${item.actualAddress},${getDeviceCategory(item.deviceType)},${item.deviceType},${item.deviceSn},${item.latLong},${item.deviceAddress},${item.interceptType},${item.interceptReason},${item.interceptTime}`)
      ).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "device_interception_records.csv");
    document.body.appendChild(link);
    link.click();
  };

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-600">聚合商户号:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600 font-sans" placeholder="精确搜索" value={filters.merchantId} onChange={(e) => setFilters({...filters, merchantId: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">商户名称:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600 font-sans" placeholder="模糊搜索" value={filters.merchantName} onChange={(e) => setFilters({...filters, merchantName: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">所属区域:</span>
          <div className="w-48">
            <Cascader 
              options={regionOptions}
              value={filters.region}
              onChange={(val) => setFilters({...filters, region: val})}
              placeholder="省/市/县"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">产品子类:</span>
          <div className="w-32">
            <MultiSelect 
              options={DEVICE_CATEGORY_MULTI_OPTIONS} 
              value={filters.deviceCategory} 
              onChange={(val) => setFilters({...filters, deviceCategory: val, deviceType: []})} 
              placeholder="全部"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">产品名称:</span>
          <div className="w-32">
            <MultiSelect 
              options={[{value: '华智融云音箱MDP810', label: '华智融云音箱MDP810'}, {value: '碰一下云音箱Alihzrpyx', label: '碰一下云音箱Alihzrpyx'}, {value: '扫码王MP0003', label: '扫码王MP0003'}, {value: '纯码牌MP001', label: '纯码牌MP001'}].filter(o => filters.deviceCategory.length === 0 || filters.deviceCategory.includes(getDeviceCategory(o.value)))} 
              value={filters.deviceType} 
              onChange={(val) => setFilters({...filters, deviceType: val})} 
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-600">设备SN:</span>
          <input className="border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-blue-600 font-sans" placeholder="精确搜索" value={filters.deviceSn} onChange={(e) => setFilters({...filters, deviceSn: e.target.value})} />
        </div>
        <div className="flex items-center gap-2">
            <span className="text-gray-600">拦截时间:</span>
            <DateRangePicker startDate={filters.startDate} endDate={filters.endDate} onChange={(start, end) => setFilters({...filters, startDate: start, endDate: end})} />
        </div>
        <button className="bg-blue-600 text-white px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-700 shadow-sm" onClick={handleSearch}>
          <Search size={16} /> 查询
        </button>
        <button className="border border-gray-300 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-gray-100 text-gray-700 font-medium" onClick={handleReset}>
          <RotateCcw size={16} /> 重置
        </button>
        <button className="border border-blue-600 text-blue-600 px-5 py-2 rounded-full flex items-center gap-1 hover:bg-blue-50 font-medium" onClick={exportToExcel}>
          <Download size={16} /> 导出
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm text-center">
            <thead className="bg-[#f8faff] text-gray-600 font-semibold whitespace-nowrap">
                <tr>
                    <th className="p-4">序号</th>
                    <th className="p-4">聚合商户号</th>
                    <th className="p-4">商户名称</th>
                    <th className="p-4">经纬度地址</th>
                    <th className="p-4">所属区域</th>
                    <th className="p-4">实际地址</th>
                    <th className="p-4">产品子类</th>
                    <th className="p-4">产品名称</th>
                    <th className="p-4">设备SN</th>
                    <th className="p-4">设备经纬度</th>
                    <th className="p-4">设备地址</th>
                    <th className="p-4">拦截类型</th>
                    <th className="p-4">拦截原因</th>
                    <th className="p-4">拦截时间</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {paginatedData.map((item, index) => (
                    <tr key={item.id} className="text-gray-800 hover:bg-gray-50">
                        <td className="p-4">{(currentPage - 1) * pageSize + index + 1}</td>
                        <td className="p-4 font-mono">{item.merchantId}</td>
                        <td className="p-4 font-medium">{item.merchantName}</td>
                        <td className="p-4 font-mono">{item.latLonAddress}</td>
                        <td className="p-4">{item.region}</td>
                        <td className="p-4">{item.actualAddress}</td>
                        <td className="p-4">{getDeviceCategory(item.deviceType) || '—'}</td>
                        <td className="p-4">{item.deviceType}</td>
                        <td className="p-4 font-mono">{item.deviceSn}</td>
                        <td className="p-4 font-mono">{item.latLong}</td>
                        <td className="p-4">{item.deviceAddress}</td>
                        <td className="p-4 text-gray-500">{item.interceptType}</td>
                        <td className="p-4 text-gray-500">{item.interceptReason}</td>
                        <td className="p-4 text-gray-500 font-mono">{item.interceptTime}</td>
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
