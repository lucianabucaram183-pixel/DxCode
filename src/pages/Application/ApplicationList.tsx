import React, { useState, useMemo } from 'react';
import { useApplicationStore, Application } from '../../store/useApplicationStore';
import { Search, Download, Upload, Eye, Edit, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Cascader from '../../components/ui/Cascader';
import MultiSelect from '../../components/ui/MultiSelect';

const TEAM_OPTIONS = [
  {
    value: 'group1',
    label: '集团1',
    children: [
      {
        value: 'op1',
        label: '华北运营中心',
        children: [
          { value: 'bj', label: '北京分公司' },
          { value: 'tj', label: '天津分公司' },
        ],
      },
      {
        value: 'op2',
        label: '华东运营中心',
        children: [
          { value: 'sh', label: '上海分公司' },
          { value: 'hz', label: '杭州分公司' },
        ],
      },
    ],
  },
  {
    value: 'group2',
    label: '集团2',
    children: [
      {
        value: 'op3',
        label: '华南运营中心',
        children: [
          { value: 'gz', label: '广州分公司' },
          { value: 'sz', label: '深圳分公司' },
        ],
      },
    ],
  },
];

const STATUS_OPTIONS = [
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已批款' },
  { value: 'withdrawn', label: '已提款' },
  { value: 'due', label: '到期' },
  { value: 'failed', label: '失败' },
  { value: 'early_repayment', label: '已提前还款' },
];

const PRODUCT_TYPE_OPTIONS = [
  { value: 'loan', label: '贷款' },
  { value: 'credit_card', label: '信用卡' },
];

export default function ApplicationList() {
  const { applications } = useApplicationStore();
  
  // Filters state
  const [filters, setFilters] = useState({
    customerName: '',
    customerPhone: '',
    applyDateStart: '',
    applyDateEnd: '',
    productType: [] as string[],
    productName: '',
    status: [] as string[],
    updateDateStart: '',
    updateDateEnd: '',
    salespersonName: '',
    salespersonAccount: '',
    team: [] as string[]
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [jumpPage, setJumpPage] = useState('');
  const pageSize = 10;

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page on filter change
  };

  const handleDateRangeChange = (type: 'apply' | 'update', start: string, end: string) => {
    if (type === 'apply') {
      setFilters(prev => ({ ...prev, applyDateStart: start, applyDateEnd: end }));
    } else {
      setFilters(prev => ({ ...prev, updateDateStart: start, updateDateEnd: end }));
    }
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      customerName: '',
      customerPhone: '',
      applyDateStart: '',
      applyDateEnd: '',
      productType: [],
      productName: '',
      status: [],
      updateDateStart: '',
      updateDateEnd: '',
      salespersonName: '',
      salespersonAccount: '',
      team: []
    });
    setCurrentPage(1);
  };

  // Filter logic
  const filteredData = useMemo(() => {
    return applications.filter(app => {
      if (filters.customerName && !app.customerName.includes(filters.customerName)) return false;
      if (filters.customerPhone && !app.customerPhone.includes(filters.customerPhone)) return false;
      if (filters.productType.length > 0 && !filters.productType.includes(app.productType)) return false;
      if (filters.productName && !app.productName.includes(filters.productName)) return false;
      if (filters.status.length > 0 && !filters.status.includes(app.status)) return false;
      if (filters.salespersonName && !app.salespersonName.includes(filters.salespersonName)) return false;
      if (filters.salespersonAccount && !app.salespersonAccount.includes(filters.salespersonAccount)) return false;
      
      if (filters.team.length > 0) {
        // Check if app.team matches any of the selected team paths
        const teamMatches = filters.team.some(selectedTeam => app.team.includes(selectedTeam));
        if (!teamMatches) return false;
      }
      
      // Date filtering logic (simplified string comparison for YYYY-MM-DD)
      if (filters.applyDateStart && app.applyDate < filters.applyDateStart) return false;
      if (filters.applyDateEnd && app.applyDate > filters.applyDateEnd) return false;
      if (filters.updateDateStart && app.updateDate < filters.updateDateStart) return false;
      if (filters.updateDateEnd && app.updateDate > filters.updateDateEnd) return false;

      return true;
    });
  }, [applications, filters]);

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / pageSize);
  const currentData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getStatusBadge = (status: string) => {
    const map: Record<string, { label: string, color: string }> = {
      pending: { label: '待审核', color: 'bg-yellow-100 text-yellow-800' },
      approved: { label: '已批款', color: 'bg-green-100 text-green-800' },
      withdrawn: { label: '已提款', color: 'bg-blue-100 text-blue-800' },
      due: { label: '到期', color: 'bg-orange-100 text-orange-800' },
      failed: { label: '失败', color: 'bg-red-100 text-red-800' },
      early_repayment: { label: '已提前还款', color: 'bg-teal-100 text-teal-800' },
    };
    const s = map[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${s.color}`}>{s.label}</span>;
  };

  const getProductTypeLabel = (type: string) => {
    return type === 'loan' ? '贷款' : '信用卡';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">用户申请信息</h1>
          <p className="text-gray-500 mt-1">查看和管理客户的产品申请记录</p>
        </div>
        <div className="flex space-x-3">
          <button className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
            <Upload size={16} className="mr-2" />
            导入更新
          </button>
          <button className="flex items-center px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
            <Download size={16} className="mr-2" />
            导出数据
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">客户姓名</label>
            <input 
              type="text" 
              placeholder="请输入客户姓名" 
              value={filters.customerName}
              onChange={(e) => handleFilterChange('customerName', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none pr-8 min-h-[38px]"
            />
            {filters.customerName && (
              <button 
                onClick={() => handleFilterChange('customerName', '')}
                className="absolute right-2 top-7 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">客户手机号</label>
            <input 
              type="text" 
              placeholder="请输入手机号" 
              value={filters.customerPhone}
              onChange={(e) => handleFilterChange('customerPhone', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none pr-8 min-h-[38px]"
            />
            {filters.customerPhone && (
              <button 
                onClick={() => handleFilterChange('customerPhone', '')}
                className="absolute right-2 top-7 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">产品类型</label>
            <MultiSelect 
              options={PRODUCT_TYPE_OPTIONS}
              value={filters.productType}
              onChange={(val) => handleFilterChange('productType', val)}
              placeholder="全部"
            />
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">产品名称</label>
            <input 
              type="text" 
              placeholder="请输入产品名称" 
              value={filters.productName}
              onChange={(e) => handleFilterChange('productName', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none pr-8 min-h-[38px]"
            />
            {filters.productName && (
              <button 
                onClick={() => handleFilterChange('productName', '')}
                className="absolute right-2 top-7 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">办理状态</label>
            <MultiSelect 
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(val) => handleFilterChange('status', val)}
              placeholder="全部"
            />
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">所属业务员姓名</label>
            <input 
              type="text" 
              placeholder="请输入业务员姓名" 
              value={filters.salespersonName}
              onChange={(e) => handleFilterChange('salespersonName', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none pr-8 min-h-[38px]"
            />
            {filters.salespersonName && (
              <button 
                onClick={() => handleFilterChange('salespersonName', '')}
                className="absolute right-2 top-7 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          <div className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">所属业务员账号</label>
            <input 
              type="text" 
              placeholder="请输入业务员账号" 
              value={filters.salespersonAccount}
              onChange={(e) => handleFilterChange('salespersonAccount', e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-primary-500 focus:border-primary-500 outline-none pr-8 min-h-[38px]"
            />
            {filters.salespersonAccount && (
              <button 
                onClick={() => handleFilterChange('salespersonAccount', '')}
                className="absolute right-2 top-7 text-gray-400 hover:text-gray-600"
              >
                &times;
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">所属团队</label>
            <Cascader 
              options={TEAM_OPTIONS}
              value={filters.team}
              onChange={(val) => handleFilterChange('team', val)}
              placeholder="请选择团队"
              multiple={true}
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">申请日期</label>
            <DateRangePicker 
              startDate={filters.applyDateStart} 
              endDate={filters.applyDateEnd} 
              onChange={(start, end) => handleDateRangeChange('apply', start, end)} 
              placeholder="申请日期范围"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-gray-500 mb-1">更新日期</label>
            <DateRangePicker 
              startDate={filters.updateDateStart} 
              endDate={filters.updateDateEnd} 
              onChange={(start, end) => handleDateRangeChange('update', start, end)} 
              placeholder="更新日期范围"
            />
          </div>
        </div>
        
        <div className="mt-6 flex justify-end space-x-3 border-t border-gray-100 pt-4">
          <button 
            onClick={clearFilters}
            className="flex items-center px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <RefreshCw size={16} className="mr-2" />
            重置
          </button>
          <button 
            className="flex items-center px-6 py-2 text-sm text-white bg-primary-500 hover:bg-primary-600 rounded-lg transition-colors"
          >
            <Search size={16} className="mr-2" />
            查询
          </button>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">客户姓名</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">客户手机号</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">地址</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">产品类型</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">产品名称</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">办理状态</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">申请日期</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">更新日期</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">所属业务员</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">所属团队</th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentData.length > 0 ? (
                currentData.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{app.customerName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.customerPhone}</td>
                    <td className="px-6 py-4 text-sm text-gray-500 truncate max-w-[200px]" title={app.address}>{app.address}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getProductTypeLabel(app.productType)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{app.productName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getStatusBadge(app.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.applyDate}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.updateDate}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{app.salespersonName}</div>
                      <div className="text-xs text-gray-400">{app.salespersonAccount}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{app.team}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button 
                          className="text-primary-600 hover:text-primary-800 transition-colors p-1"
                          title="详情"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                          title="更新"
                        >
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={11} className="px-6 py-10 text-center text-gray-500 text-sm">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 0 && (
          <div className="bg-white px-4 py-3 border-t border-gray-200 flex items-center justify-between sm:px-6">
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  显示第 <span className="font-medium">{(currentPage - 1) * pageSize + 1}</span> 到 <span className="font-medium">{Math.min(currentPage * pageSize, filteredData.length)}</span> 条，
                  共 <span className="font-medium">{filteredData.length}</span> 条记录
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">上一页</span>
                    <ChevronLeft size={16} />
                  </button>
                  
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        currentPage === i + 1
                          ? 'z-10 bg-primary-50 border-primary-500 text-primary-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}

                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">下一页</span>
                    <ChevronRight size={16} />
                  </button>
                </nav>
                
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <span>跳至</span>
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={jumpPage}
                    onChange={(e) => setJumpPage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const page = parseInt(jumpPage);
                        if (!isNaN(page) && page >= 1 && page <= totalPages) {
                          setCurrentPage(page);
                          setJumpPage('');
                        }
                      }
                    }}
                    className="w-12 border border-gray-300 rounded-md px-2 py-1 text-center focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                  <span>页</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
