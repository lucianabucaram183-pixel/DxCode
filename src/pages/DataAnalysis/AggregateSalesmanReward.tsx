import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import RuleInfoModal from '../../components/ui/RuleInfoModal';

interface AggregateSalesmanReward {
  id: string;
  merchantName: string;
  aggregatedMerchantId: string;
  onboardingTime: string;
  deviceNo: string;
  salesAccount: string;
  salesPerson: string;
  salesType: string;
  groupLeader: string;
  battalionCommander: string;
  teamName: string;
  opsCenter: string;
  rewardDate: string;
  deviceType: string;
  bizType: string;
  activationMethod: string;
  activationCount: number;
  totalRewardAmount: number;
}

const MONTH_OPTIONS = [
  { value: '全部', label: '全部' },
  ...Array.from({ length: 12 }, (_, i) => {
    const m = `2025-${String(i + 1).padStart(2, '0')}`;
    return { value: m, label: m };
  }),
];

const MOCK_DATA: AggregateSalesmanReward[] = Array.from({ length: 36 }, (_, i) => {
  const deviceType = ['碰一碰云音箱', '云音箱', '纯刷', '日切王'][i % 4];
  return {
    id: String(i + 1),
    merchantName: `奖励统计商户${i + 1}`,
    aggregatedMerchantId: `AGG${String(4000 + i)}`,
    onboardingTime: `2025-0${(i % 9) + 1}-${String((i % 28) + 1).padStart(2, '0')} 11:00:00`,
    deviceNo: `JU${String(9900000 + i)}`,
    salesAccount: `sales_${(i % 12) + 1}`,
    salesPerson: `业务员${(i % 12) + 1}`,
    salesType: ['在职', '离职'][i % 8 === 7 ? 1 : 0],
    groupLeader: `组长${Math.floor(i / 9) + 1}`,
    battalionCommander: `营长${Math.floor(i / 18) + 1}`,
    teamName: `团队${String(Math.floor(i / 6) + 1)}`,
    opsCenter: ['郑州运营中心', '深圳运营中心', '广东运营中心'][i % 3],
    rewardDate: `2025-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    deviceType,
    bizType: ['聚合激活', '纯刷激活', '云音箱激活'][i % 3],
    activationMethod: ['碰一碰', '扫码', '刷卡'][i % 3],
    activationCount: 3 + (i % 20),
    totalRewardAmount: 60 + (i % 15) * 45,
  };
});

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' },
  { value: '国通', label: '国通' },
  { value: '国通-GY', label: '国通-GY' },
];

const SALES_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '在职', label: '在职' },
  { value: '离职', label: '离职' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.deviceType))].map(d => ({ value: d, label: d })),
];

const BIZ_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.bizType))].map(d => ({ value: d, label: d })),
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

const fmt = (n: number) => n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });

export default function AggregateSalesmanReward() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    merchantName: '',
    aggregatedMerchantId: '',
    channel: ['全部'],
    teamName: ['全部'],
    salesAccount: '',
    salesPerson: '',
    salesType: '全部',
    deviceType: '全部',
    bizType: '全部',
    deviceNo: '',
    onboardingMonth: '全部',
    rewardMonth: '全部',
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
      channel: ['全部'],
      teamName: ['全部'],
      salesAccount: '',
      salesPerson: '',
      salesType: '全部',
      deviceType: '全部',
      bizType: '全部',
      deviceNo: '',
      onboardingMonth: '全部',
      rewardMonth: '全部',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.salesPerson && !item.salesPerson.includes(filters.salesPerson)) return false;
      if (filters.deviceNo && !item.deviceNo.includes(filters.deviceNo)) return false;

      if (filters.channel.length > 0 && !filters.channel.includes('全部')) {
        // 演示数据无通道字段，仅保留筛选交互
      }
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.salesType !== '全部' && item.salesType !== filters.salesType) return false;
      if (filters.deviceType !== '全部' && item.deviceType !== filters.deviceType) return false;
      if (filters.bizType !== '全部' && item.bizType !== filters.bizType) return false;
      if (filters.rewardMonth !== '全部' && !item.rewardDate.startsWith(filters.rewardMonth)) return false;
      if (filters.onboardingMonth !== '全部' && !item.onboardingTime.startsWith(filters.onboardingMonth)) return false;

      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  // 奖励汇总指标
  const sumCount = (fn: (m: AggregateSalesmanReward) => boolean) =>
    filteredData.filter(fn).reduce((s, m) => s + m.activationCount, 0);
  const sumAmount = (fn: (m: AggregateSalesmanReward) => boolean) =>
    filteredData.filter(fn).reduce((s, m) => s + m.totalRewardAmount, 0);

  const rewardSummary = [
    { label: '激活奖励总金额', value: `¥ ${fmt(sumAmount(() => true))}` },
    { label: '激活奖励总数量', value: fmt(sumCount(() => true)) },
    { label: '碰一下云音箱激活金额', value: `¥ ${fmt(sumAmount(m => m.deviceType === '碰一碰云音箱'))}` },
    { label: '碰一下云音箱激活数量', value: fmt(sumCount(m => m.deviceType === '碰一碰云音箱')) },
    { label: '纯刷激活总金额', value: `¥ ${fmt(sumAmount(m => m.deviceType === '纯刷'))}` },
    { label: '纯刷激活总数量', value: fmt(sumCount(m => m.deviceType === '纯刷')) },
    { label: '日切王激活总数量', value: fmt(sumCount(m => m.deviceType === '日切王')) },
    { label: '一阶段达标金额', value: `¥ ${fmt(sumAmount(m => m.activationCount >= 10))}` },
    { label: '一阶段达标数量', value: fmt(sumCount(m => m.activationCount >= 10)) },
    { label: '二阶段达标金额', value: `¥ ${fmt(sumAmount(m => m.activationCount >= 15))}` },
    { label: '二阶段达标数量', value: fmt(sumCount(m => m.activationCount >= 15)) },
    { label: '三阶段达标金额', value: `¥ ${fmt(sumAmount(m => m.activationCount >= 20))}` },
    { label: '三阶段达标数量', value: fmt(sumCount(m => m.activationCount >= 20)) },
    { label: '团长分润总金额', value: `¥ ${fmt(sumAmount(m => m.activationCount >= 10) * 0.1)}` },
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1">
              <MultiSelect options={CHANNEL_OPTIONS} value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)} />
            </div>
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属业务员姓名:</label>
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <select value={filters.deviceType}
              onChange={(e) => handleFilterChange('deviceType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {DEVICE_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务类型:</label>
            <select value={filters.bizType}
              onChange={(e) => handleFilterChange('bizType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {BIZ_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">机具号:</label>
            <input type="text" placeholder="请输入机具号" value={filters.deviceNo}
              onChange={(e) => handleFilterChange('deviceNo', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">入网时间:</label>
            <select value={filters.onboardingMonth}
              onChange={(e) => handleFilterChange('onboardingMonth', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {MONTH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">奖励时间:</label>
            <select value={filters.rewardMonth}
              onChange={(e) => handleFilterChange('rewardMonth', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {MONTH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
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
            <RuleInfoModal title="聚合业务员奖励统计规则说明" rules={[
              '聚合业务员奖励统计展示业务员名下商户因激活/达标产生的奖励明细。',
              '【统计规则说明】',
              '激活奖励总金额/总数量 = 当前筛选范围内所有奖励记录合计。',
              '碰一下云音箱激活金额/数量 = 设备类型为碰一下云音箱的奖励合计。',
              '纯刷激活总金额/总数量 = 设备类型为纯刷的奖励合计。',
              '日切王激活总数量 = 设备类型为日切王的激活数量合计。',
              '一/二/三阶段达标金额与数量 = 按激活数量分阶段统计的达标奖励。',
              '团长分润总金额 = 团长按比例分得的奖励合计。',
              '支持按入网时间、奖励时间、设备类型、业务类型等条件筛选，并支持导出。',
            ]} />
          </div>
        </div>
      </div>

      {/* 奖励汇总指标 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-y-3 gap-x-4 text-sm">
          {rewardSummary.map((item, idx) => (
            <div key={idx} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-gray-500">{item.label}:</span>
              <span className="font-semibold text-primary-600">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">序号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">入网时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">机具号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">业务员类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属组长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属营长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属运营中心</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">播报奖励日期</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">业务类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">激活方式</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">激活总数量</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">总奖励金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.onboardingTime}</td>
                <td className="px-4 py-2.5">{item.deviceNo}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.salesType === '在职' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                    {item.salesType}
                  </span>
                </td>
                <td className="px-4 py-2.5">{item.groupLeader}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5">{item.opsCenter}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.rewardDate}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.bizType}</td>
                <td className="px-4 py-2.5">{item.activationMethod}</td>
                <td className="px-4 py-2.5 font-mono">{item.activationCount}</td>
                <td className="px-4 py-2.5 font-mono font-semibold text-primary-600">¥ {item.totalRewardAmount.toFixed(2)}</td>
                <td className="px-4 py-2.5">
                  <button className="text-primary-600 hover:text-primary-700 text-xs font-medium">查看明细</button>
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
