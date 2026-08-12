import React, { useState, useMemo } from 'react';
import { useAgentApplicationStore, AgentApplication } from '../../store/useAgentApplicationStore';
import { Search, Download, Eye, RefreshCw, ChevronLeft, ChevronRight, X } from 'lucide-react';
import Cascader from '../../components/ui/Cascader';
import MultiSelect from '../../components/ui/MultiSelect';

const platformOptions = [
  { value: '美团', label: '美团' },
  { value: '抖音', label: '抖音' },
  { value: '淘宝闪购', label: '淘宝闪购' },
  { value: '京东', label: '京东' },
  { value: '否', label: '否' },
];

const businessTypeOptions = [
  { value: '代运营', label: '代运营' },
  { value: '代办证', label: '代办证' },
];

const teamData = [
  {
    value: 'group1',
    label: '集团A',
    children: [
      {
        value: 'center1',
        label: '运营中心1',
        children: [
          { value: 'branch1', label: '分公司A' },
          { value: 'branch2', label: '分公司B' },
        ],
      },
    ],
  },
];

const getPlatformStyle = (platform: string) => {
  switch (platform) {
    case '美团':
      return 'bg-[#FFD100] text-white';
    case '抖音':
      return 'bg-[#000000] text-white';
    case '淘宝闪购':
      return 'bg-[#FF5000] text-white';
    case '京东':
      return 'bg-[#E1251B] text-white';
    default:
      return 'bg-gray-400 text-white';
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return '';
  return dateStr.split(' ')[0];
};

export default function AgentApplicationList() {
  const { applications } = useAgentApplicationStore();
  
  const [filters, setFilters] = useState({
    merchantName: '',
    merchantNo: '',
    legalInfo: '',
    deliveryPlatforms: [] as string[],
    salesman: '',
    team: [] as string[],
    businessType: [] as string[],
  });

  const [selectedApp, setSelectedApp] = useState<AgentApplication | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      const matchMerchantName = app.merchantName.toLowerCase().includes(filters.merchantName.toLowerCase());
      const matchMerchantNo = filters.merchantNo ? app.merchantNo === filters.merchantNo : true;
      const matchLegalInfo = app.legalPerson.includes(filters.legalInfo) || app.legalPhone.includes(filters.legalInfo);
      
      const matchPlatforms = filters.deliveryPlatforms.length > 0
        ? filters.deliveryPlatforms.some(p => app.deliveryPlatforms.includes(p))
        : true;
        
      const matchSalesman = app.salesman.includes(filters.salesman) || app.salesmanAccount.includes(filters.salesman);
      
      const matchTeam = filters.team.length > 0
        ? (filters.team[0] === 'all' || app.group === filters.team[0]) &&
          (filters.team[1] === 'all' || !filters.team[1] || app.operationCenter === filters.team[1]) &&
          (filters.team[2] === 'all' || !filters.team[2] || app.branchCompany === filters.team[2])
        : true;
        
      const matchBusinessType = filters.businessType.length > 0
        ? filters.businessType.some(bt => app.businessType.includes(bt))
        : true;

      return matchMerchantName && matchMerchantNo && matchLegalInfo && matchPlatforms && matchSalesman && matchTeam && matchBusinessType;
    });
  }, [applications, filters]);

  const totalPages = Math.ceil(filteredApplications.length / itemsPerPage);
  const paginatedApplications = filteredApplications.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleReset = () => {
    setFilters({
      merchantName: '',
      merchantNo: '',
      legalInfo: '',
      deliveryPlatforms: [],
      salesman: '',
      team: [],
      businessType: [],
    });
    setCurrentPage(1);
  };

  const handleDeliveryPlatformChange = (values: string[]) => {
    const hasNo = values.includes('否');
    const prevHasNo = filters.deliveryPlatforms.includes('否');

    if (hasNo && !prevHasNo) {
      // Just selected "No", clear everything else
      setFilters(prev => ({ ...prev, deliveryPlatforms: ['否'] }));
    } else if (hasNo && values.length > 1) {
      // Had "No" and selected something else, remove "No"
      setFilters(prev => ({ ...prev, deliveryPlatforms: values.filter(v => v !== '否') }));
    } else {
      setFilters(prev => ({ ...prev, deliveryPlatforms: values }));
    }
  };

  const handleExport = () => {
    const header = [
      '编号', '申请日期', '商户名称', '聚合商户号', '法人姓名', '法人电话', 
      '所属区域', '联系地址', '是否开通过外卖平台', '办理业务', 
      '所属业务员', '所属业务员帐号', '所属团队', '线上运营诉求', '备注'
    ];
    
    const rows = filteredApplications.map(app => [
      app.id,
      formatDate(app.applyDate),
      app.merchantName,
      app.merchantNo,
      app.legalPerson,
      app.legalPhone,
      app.region,
      app.address,
      `"${app.deliveryPlatforms.join(',')}"`,
      `"${app.businessType.join(',')}"`,
      app.salesman,
      app.salesmanAccount,
      `${app.group}-${app.operationCenter}-${app.branchCompany}`,
      app.onlineDemand || '',
      app.notes || ''
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [header, ...rows].map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `代运营申请信息_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDetails = (app: AgentApplication) => {
    setSelectedApp(app);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">代运营申请信息</h1>
        <div className="flex space-x-3">
          <button 
            onClick={handleExport}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Download size={18} className="mr-2" />
            导出数据
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">商户名称</label>
            <input 
              type="text"
              value={filters.merchantName}
              onChange={(e) => setFilters({ ...filters, merchantName: e.target.value })}
              placeholder="模糊搜索"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">聚合商户号</label>
            <input 
              type="text"
              value={filters.merchantNo}
              onChange={(e) => setFilters({ ...filters, merchantNo: e.target.value })}
              placeholder="精准搜索"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">法人信息</label>
            <input 
              type="text"
              value={filters.legalInfo}
              onChange={(e) => setFilters({ ...filters, legalInfo: e.target.value })}
              placeholder="姓名 / 电话搜索"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">所属业务员</label>
            <input 
              type="text"
              value={filters.salesman}
              onChange={(e) => setFilters({ ...filters, salesman: e.target.value })}
              placeholder="名称 / 帐号查询"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">外卖平台</label>
            <MultiSelect 
              options={platformOptions}
              value={filters.deliveryPlatforms}
              onChange={handleDeliveryPlatformChange}
              placeholder="支持多选"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">所属团队</label>
            <Cascader 
              options={teamData}
              value={filters.team}
              onChange={(val) => setFilters({ ...filters, team: val })}
              placeholder="集团 / 运营中心 / 分公司"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">办理业务</label>
            <MultiSelect 
              options={businessTypeOptions}
              value={filters.businessType}
              onChange={(val) => setFilters({ ...filters, businessType: val })}
              placeholder="多选项"
            />
          </div>
          <div className="flex items-end space-x-2">
            <button 
              onClick={() => setCurrentPage(1)}
              className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700 transition-colors flex items-center justify-center font-medium"
            >
              <Search size={18} className="mr-2" />
              搜索
            </button>
            <button 
              onClick={handleReset}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors font-medium flex items-center"
            >
              <RefreshCw size={18} className="mr-2" />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">编号</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">申请日期</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商户信息</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">法人信息</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">所属区域</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">外卖平台</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">办理业务</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">业务员</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">所属团队</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedApplications.length > 0 ? (
                paginatedApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{app.id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(app.applyDate)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{app.merchantName}</div>
                      <div className="text-xs text-gray-400">{app.merchantNo}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{app.legalPerson}</div>
                      <div className="text-xs text-gray-400">{app.legalPhone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate max-w-xs" title={app.region + app.address}>
                      {app.region}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex flex-wrap gap-1">
                        {app.deliveryPlatforms.map(p => (
                          <span key={p} className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPlatformStyle(p)}`}>
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex flex-wrap gap-1">
                        {app.businessType.map(bt => (
                          <span key={bt} className="px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full text-xs font-medium">
                            {bt}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{app.salesman}</div>
                      <div className="text-xs text-gray-400">{app.salesmanAccount}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="text-xs">
                        <div>{app.group}</div>
                        <div className="text-gray-400">{app.operationCenter} / {app.branchCompany}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button 
                        onClick={() => openDetails(app)}
                        className="text-primary-600 hover:text-primary-800 transition-colors p-1"
                        title="查看详情"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="px-6 py-10 text-center text-gray-500">
                    未找到相关申请信息
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {filteredApplications.length > 0 && (
          <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200">
            <div className="text-sm text-gray-700">
              显示 {(currentPage - 1) * itemsPerPage + 1} 到 {Math.min(currentPage * itemsPerPage, filteredApplications.length)} 条，共 {filteredApplications.length} 条数据
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="flex space-x-1">
                {[...Array(totalPages)].map((_, i) => (
                  <button 
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`px-3 py-1 rounded-md text-sm font-medium ${currentPage === i + 1 ? 'bg-primary-600 text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {isDetailModalOpen && selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl relative">
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">代运营申请详情</h2>
              <button 
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <DetailItem label="编号" value={selectedApp.id} />
                <DetailItem label="申请日期" value={formatDate(selectedApp.applyDate)} />
                <DetailItem label="商户名称" value={selectedApp.merchantName} />
                <DetailItem label="聚合商户号" value={selectedApp.merchantNo} />
                <DetailItem label="法人姓名" value={selectedApp.legalPerson} />
                <DetailItem label="法人电话" value={selectedApp.legalPhone} />
                <DetailItem label="所属区域" value={selectedApp.region} />
                <DetailItem label="联系地址" value={selectedApp.address} />
              </div>
              <div className="space-y-4">
                <DetailItem label="业务员" value={`${selectedApp.salesman} (${selectedApp.salesmanAccount})`} />
                <DetailItem label="所属团队" value={`${selectedApp.group} / ${selectedApp.operationCenter} / ${selectedApp.branchCompany}`} />
                <div className="flex items-start">
                  <span className="text-sm text-gray-500 shrink-0 w-32">外卖平台:</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedApp.deliveryPlatforms.map(p => (
                      <span key={p} className={`px-2 py-0.5 rounded-full text-xs font-medium ${getPlatformStyle(p)}`}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="text-sm text-gray-500 shrink-0 w-32">办理业务:</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedApp.businessType.map(bt => (
                      <span key={bt} className="px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full text-xs font-medium">
                        {bt}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="col-span-full pt-4 border-t border-gray-50">
                  <DetailItem label="线上运营诉求" value={selectedApp.onlineDemand || '无'} isMultiline />
                </div>
                <div className="col-span-full pt-4">
                  <DetailItem label="备注" value={selectedApp.notes || '无'} isMultiline />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setIsDetailModalOpen(false)}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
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

function DetailItem({ label, value, isTag = false, isMultiline = false }: { label: string, value: string, isTag?: boolean, isMultiline?: boolean }) {
  return (
    <div className={isMultiline ? "" : "flex items-start"}>
      <span className={`text-sm text-gray-500 shrink-0 ${isMultiline ? "block mb-2 font-medium" : "w-32"}`}>{label}:</span>
      {isMultiline ? (
        <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700 whitespace-pre-wrap leading-relaxed min-h-[80px]">
          {value}
        </div>
      ) : (
        <span className={`text-sm text-gray-900 font-medium ${isTag ? "px-2 py-0.5 bg-primary-50 text-primary-700 rounded-full" : ""}`}>
          {value}
        </span>
      )}
    </div>
  );
}
