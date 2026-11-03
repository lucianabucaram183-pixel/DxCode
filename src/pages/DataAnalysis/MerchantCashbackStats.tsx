import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';

interface MerchantCashbackStat {
  id: string;
  merchantName: string;
  merchantAbbr: string;
  legalPhone: string;
  deviceType: string;
  deviceNo: string;
  onboardingTime: string;
  salesAccount: string;
  salesPerson: string;
  groupLeader: string;
  battalionCommander: string;
  regimentCommander: string;
  teamName: string;
  monthlyTransactionAmount: number;
  monthlyReached: '达标' | '未达标';
  reachedCashbackStandard: '是' | '否';
  appliedWithdrawal: '是' | '否';
}

const YES_NO_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '是', label: '是' },
  { value: '否', label: '否' },
];

const MOCK_DATA: MerchantCashbackStat[] = Array.from({ length: 40 }, (_, i) => {
  const reached = i % 3 !== 0;
  return {
    id: String(i + 1),
    merchantName: `达标返现商户${i + 1}`,
    merchantAbbr: `返现门店${i + 1}`,
    legalPhone: `137${String(30000000 + i).padStart(8, '0')}`,
    deviceType: ['碰一碰云音箱', '云音箱', '码牌', '传统POS'][i % 4],
    deviceNo: `JU${String(7700000 + i)}`,
    onboardingTime: `2026-0${(i % 9) + 1}-${String((i % 28) + 1).padStart(2, '0')} 10:30:00`,
    salesAccount: `sales_${(i % 10) + 1}`,
    salesPerson: `业务员${(i % 10) + 1}`,
    groupLeader: `组长${Math.floor(i / 10) + 1}`,
    battalionCommander: `营长${Math.floor(i / 20) + 1}`,
    regimentCommander: `团长${Math.floor(i / 30) + 1}`,
    teamName: `团队${String(Math.floor(i / 8) + 1)}`,
    monthlyTransactionAmount: reached ? 15000 + (i % 12) * 3500 : (i % 8) * 800,
    monthlyReached: reached ? '达标' : '未达标',
    reachedCashbackStandard: reached ? '是' : '否',
    appliedWithdrawal: reached ? (i % 2 === 0 ? '是' : '否') : '否',
  };
});

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.deviceType))].map(d => ({ value: d, label: d })),
];

const SALES_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '在职', label: '在职' },
  { value: '离职', label: '离职' },
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function MerchantCashbackStats() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    teamName: ['全部'],
    merchantName: '',
    deviceType: '全部',
    reachedCashbackStandard: '全部',
    appliedWithdrawal: '全部',
    salesAccount: '',
    salesPerson: '',
    salesType: '全部',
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
      teamName: ['全部'],
      merchantName: '',
      deviceType: '全部',
      reachedCashbackStandard: '全部',
      appliedWithdrawal: '全部',
      salesAccount: '',
      salesPerson: '',
      salesType: '全部',
      onboardingDateStart: '',
      onboardingDateEnd: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.salesPerson && !item.salesPerson.includes(filters.salesPerson)) return false;

      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.deviceType !== '全部' && item.deviceType !== filters.deviceType) return false;
      if (filters.reachedCashbackStandard !== '全部' && item.reachedCashbackStandard !== filters.reachedCashbackStandard) return false;
      if (filters.appliedWithdrawal !== '全部' && item.appliedWithdrawal !== filters.appliedWithdrawal) return false;
      if (filters.salesType !== '全部') {
        // 演示数据按账号序号模拟在职/离职
        const isOnJob = Number(item.salesAccount.split('_')[1]) % 8 !== 0;
        if ((filters.salesType === '在职') !== isOnJob) return false;
      }

      if (filters.onboardingDateStart && item.onboardingTime < filters.onboardingDateStart) return false;
      if (filters.onboardingDateEnd && item.onboardingTime > filters.onboardingDateEnd + ' 23:59:59') return false;

      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const stats = [
    { label: '商户总数', value: MOCK_DATA.length, color: 'text-blue-600' },
    { label: '达到返现标准', value: MOCK_DATA.filter(m => m.reachedCashbackStandard === '是').length, color: 'text-green-600' },
    { label: '已申请提现', value: MOCK_DATA.filter(m => m.appliedWithdrawal === '是').length, color: 'text-purple-600' },
    { label: '未申请提现(已达标)', value: MOCK_DATA.filter(m => m.reachedCashbackStandard === '是' && m.appliedWithdrawal === '否').length, color: 'text-orange-600' },
  ];

  return (
    <div className="space-y-4">
      {/* 筛选/操作栏 */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect options={TEAM_OPTIONS} value={filters.teamName}
                onChange={(values) => handleMultiFilterChange('teamName', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input type="text" placeholder="请输入" value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <select value={filters.deviceType}
              onChange={(e) => handleFilterChange('deviceType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {DEVICE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-32 shrink-0 text-right">是否达到返现标准:</label>
            <select value={filters.reachedCashbackStandard}
              onChange={(e) => handleFilterChange('reachedCashbackStandard', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否申请提现:</label>
            <select value={filters.appliedWithdrawal}
              onChange={(e) => handleFilterChange('appliedWithdrawal', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务员账号:</label>
            <input type="text" placeholder="请输入" value={filters.salesAccount}
              onChange={(e) => handleFilterChange('salesAccount', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务员姓名:</label>
            <input type="text" placeholder="请输入" value={filters.salesPerson}
              onChange={(e) => handleFilterChange('salesPerson', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务员类型:</label>
            <select value={filters.salesType}
              onChange={(e) => handleFilterChange('salesType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {SALES_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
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
            <button className="flex items-center gap-1 px-3 py-1.5 text-sm text-white bg-primary-500 rounded-lg hover:bg-primary-600">
              <Download className="w-4 h-4" />
              导出
            </button>
            <RuleInfoModal title="商户达标返现统计表规则说明" rules={[
              '商户达标返现统计表展示商户每月交易达标与返现提现情况。',
              '【统计规则说明】',
              '每月交易金额 = 该商户当月成功交易总金额。',
              '每月是否达标 = 当月交易金额是否达到返现方案要求的标准。',
              '是否达到返现标准 = 是否满足押金返现的条件。',
              '是否申请提现 = 商户是否已发起返现提现申请。',
              '支持按所属团队、设备类型、返现标准、提现状态、业务员信息、入网时间等条件筛选。',
              '支持导出 Excel 用于线下核对。',
            ]} />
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
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户简称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">法人手机号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">机具号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">入网时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属组长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属营长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">每月交易金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">每月是否达标</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否达到返现标准</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否申请提现</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.merchantAbbr}</td>
                <td className="px-4 py-2.5">{item.legalPhone}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.deviceNo}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.onboardingTime}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.groupLeader}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.regimentCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5 font-mono">¥ {item.monthlyTransactionAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.monthlyReached === '达标' ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}`}>
                    {item.monthlyReached}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.reachedCashbackStandard === '是' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {item.reachedCashbackStandard}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.appliedWithdrawal === '是' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                    {item.appliedWithdrawal}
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
