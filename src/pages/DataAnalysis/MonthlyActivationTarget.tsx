import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORY_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_NAMES } from '../../constants/deviceCatalog';

interface MonthlyActivationRecord {
  id: string;
  month: string;
  channel: string;
  onboardingTime: string;
  aggregatedMerchantId: string;
  thirdPartyMerchantId: string;
  merchantName: string;
  operatingName: string;
  merchantStatus: string;
  deviceType: string;
  deviceSn: string;
  salesAccount: string;
  salesPerson: string;
  companyCommander: string;
  battalionCommander: string;
  regimentCommander: string;
  teamName: string;
  activationTime: string;
  activationCount: number;
  serviceFee: number;
  reachedStandard: '已达标' | '未达标';
}

const MONTH_OPTIONS = [
  { value: '全部', label: '全部' },
  ...Array.from({ length: 10 }, (_, i) => {
    const m = `2026-${String(i + 1).padStart(2, '0')}`;
    return { value: m, label: m };
  }),
];

const MOCK_DATA: MonthlyActivationRecord[] = Array.from({ length: 42 }, (_, i) => {
  const reached = i % 3 !== 0;
  return {
    id: String(i + 1),
    month: `2026-${String((i % 10) + 1).padStart(2, '0')}`,
    channel: ['易生', '乐刷', '富友', '银盛', '国通', '中投'][i % 6],
    onboardingTime: `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 10:00:00`,
    aggregatedMerchantId: `AGG${String(2000 + i)}`,
    thirdPartyMerchantId: `TP${String(810000000 + i)}`,
    merchantName: `达标统计商户${i + 1}`,
    operatingName: `门店${i + 1}`,
    merchantStatus: ['正常', '已清除'][i % 7 === 6 ? 1 : 0],
    deviceType: DEVICE_PRODUCT_NAMES[i % DEVICE_PRODUCT_NAMES.length],
    deviceSn: `SN-ACT-${String(70000 + i)}`,
    salesAccount: `sales_${i + 1}`,
    salesPerson: `业务员${i + 1}`,
    companyCommander: `连长${Math.floor(i / 10) + 1}`,
    battalionCommander: `营长${Math.floor(i / 15) + 1}`,
    regimentCommander: `团长${Math.floor(i / 20) + 1}`,
    teamName: `团队${String(Math.floor(i / 5) + 1)}`,
    activationTime: reached ? `2026-${String((i % 10) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')} 14:30:00` : '—',
    activationCount: reached ? 30 + (i % 40) : i % 25,
    serviceFee: reached ? 99 + (i % 5) * 50 : 0,
    reachedStandard: reached ? '已达标' : '未达标',
  };
});

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.channel))].map(c => ({ value: c, label: c })),
];

const STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '正常', label: '正常' },
  { value: '已清除', label: '已清除' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.deviceType))].map(d => ({ value: d, label: d })),
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function MonthlyActivationTarget() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    merchantName: '',
    aggregatedMerchantId: '',
    thirdPartyMerchantId: '',
    channel: ['全部'],
    merchantStatus: '全部',
    deviceCategory: '全部',
    deviceType: '全部',
    teamName: ['全部'],
    salesAccount: '',
    month: '全部',
    onboardingDateStart: '',
    onboardingDateEnd: '',
  });

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleMultiFilterChange = (key: string, values: string[]) => {
    let newValues = values;
    if (newValues.includes('全部') && newValues.length > 1) {
      newValues = newValues.filter(v => v !== '全部');
    }
    setFilters(prev => ({ ...prev, [key]: newValues }));
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      merchantName: '',
      aggregatedMerchantId: '',
      thirdPartyMerchantId: '',
      channel: ['全部'],
      merchantStatus: '全部',
      deviceType: '全部',
      teamName: ['全部'],
      salesAccount: '',
      month: '全部',
      onboardingDateStart: '',
      onboardingDateEnd: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.thirdPartyMerchantId && !item.thirdPartyMerchantId.includes(filters.thirdPartyMerchantId)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;

      if (filters.channel.length > 0 && !filters.channel.includes('全部') && !filters.channel.includes(item.channel)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.deviceType !== '全部' && item.deviceType !== filters.deviceType) return false;
      if (filters.deviceCategory !== '全部' && getDeviceCategory(item.deviceType) !== filters.deviceCategory) return false;
      if (filters.month !== '全部' && item.month !== filters.month) return false;

      if (filters.onboardingDateStart && item.onboardingTime < filters.onboardingDateStart) return false;
      if (filters.onboardingDateEnd && item.onboardingTime > filters.onboardingDateEnd + ' 23:59:59') return false;

      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const stats = [
    { label: '总记录数', value: MOCK_DATA.length, color: 'text-blue-600' },
    { label: '已达标数', value: MOCK_DATA.filter(m => m.reachedStandard === '已达标').length, color: 'text-green-600' },
    { label: '未达标数', value: MOCK_DATA.filter(m => m.reachedStandard === '未达标').length, color: 'text-red-600' },
    { label: '正常商户数', value: MOCK_DATA.filter(m => m.merchantStatus === '正常').length, color: 'text-purple-600' },
  ];

  return (
    <div className="space-y-4">
      {/* 筛选/操作栏 */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input type="text" placeholder="请输入商户名称" value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">聚合商户号:</label>
            <input type="text" placeholder="请输入" value={filters.aggregatedMerchantId}
              onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">三方商户号:</label>
            <input type="text" placeholder="请输入" value={filters.thirdPartyMerchantId}
              onChange={(e) => handleFilterChange('thirdPartyMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1">
              <MultiSelect options={CHANNEL_OPTIONS} value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户状态:</label>
            <select value={filters.merchantStatus}
              onChange={(e) => handleFilterChange('merchantStatus', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">产品大类:</label>
            <div className="flex-1">
              <M3Select value={filters.deviceCategory}
                onChange={(val) => { handleFilterChange('deviceCategory', val as string); handleFilterChange('deviceType', '全部'); }}
                options={DEVICE_CATEGORY_OPTIONS} placeholder="全部" />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <select value={filters.deviceType}
              onChange={(e) => handleFilterChange('deviceType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {DEVICE_TYPE_OPTIONS.filter(o => o.value === '全部' || filters.deviceCategory === '全部' || getDeviceCategory(o.value) === filters.deviceCategory).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect options={TEAM_OPTIONS} value={filters.teamName}
                onChange={(values) => handleMultiFilterChange('teamName', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属业务员账号:</label>
            <input type="text" placeholder="请输入" value={filters.salesAccount}
              onChange={(e) => handleFilterChange('salesAccount', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">达标月份:</label>
            <select value={filters.month}
              onChange={(e) => handleFilterChange('month', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {MONTH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">入网时间:</label>
            <div className="flex-1">
              <DateRangePicker
                startDate={filters.onboardingDateStart}
                endDate={filters.onboardingDateEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, onboardingDateStart: start, onboardingDateEnd: end }));
                }}
              />
            </div>
          </div>
          <div className="flex items-center space-x-3 lg:col-span-2 justify-start pl-6">
            <button className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-1.5 rounded text-sm transition-colors flex items-center shadow-sm"
              onClick={() => setCurrentPage(1)}>
              <Search size={16} className="mr-2" />
              筛选
            </button>
            <button onClick={handleReset}
              className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-6 py-1.5 rounded text-sm transition-colors flex items-center shadow-sm">
              <RefreshCw size={16} className="mr-2" />
              重置
            </button>
          </div>
          <div className="lg:col-span-2 flex items-center justify-end pr-6">
            <div className="flex items-center gap-2">
              <RuleInfoModal title="每月商户激活达标信息表规则说明" rules={[
                '每月商户激活达标信息表按月统计商户的设备激活与达标情况。',
                '【统计规则说明】',
                '激活数量 = 当月该商户名下设备累计激活笔数。',
                '服务费金额 = 当月因激活达标产生的服务费合计。',
                '已达标 = 当月激活数量达到方案要求的激活标准。',
                '未达标 = 当月激活数量未达到激活标准。',
                '支持按达标月份、入网时间范围、所属通道、设备类型、所属团队等条件筛选。',
                '支持导出 Excel 用于线下核对。',
              ]} />
              <button className="flex items-center gap-1 px-3 py-1.5 text-sm text-white bg-primary-500 rounded-lg hover:bg-primary-600">
                <Download className="w-4 h-4" />
                导出 Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 汇总统计 */}
      <div className="bg-gray-50 border-y border-gray-200 px-4 py-2 text-sm flex flex-wrap gap-x-6 gap-y-1">
        {stats.map((stat, idx) => (
          <span key={idx} className="whitespace-nowrap">
            <span className="text-gray-500 mr-1">{stat.label}:</span>
            <span className={`font-semibold ${stat.color}`}>{stat.value}</span>
          </span>
        ))}
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">序号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属通道</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">入网时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">三方商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">经营名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">产品大类</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属连长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属营长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">达标月份</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">激活时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">激活数量</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">服务费金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否达标</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5">{item.channel}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.onboardingTime}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5">{item.thirdPartyMerchantId}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.operatingName}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantStatus === '正常' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {item.merchantStatus}
                  </span>
                </td>
                <td className="px-4 py-2.5">{getDeviceCategory(item.deviceType) || '—'}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.deviceSn}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.companyCommander}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.regimentCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.month}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.activationTime}</td>
                <td className="px-4 py-2.5 font-mono">{item.activationCount}</td>
                <td className="px-4 py-2.5 font-mono">¥ {item.serviceFee.toFixed(2)}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.reachedStandard === '已达标' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                    {item.reachedStandard}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {paginatedData.length === 0 && (
          <div className="text-center py-12 text-gray-400">暂无数据</div>
        )}
        {totalPages > 0 && (
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredData.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          />
        )}
      </div>
    </div>
  );
}
