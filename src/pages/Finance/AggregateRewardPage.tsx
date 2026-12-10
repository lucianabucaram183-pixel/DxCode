import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw, Eye, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import M3Select from '../../components/ui/M3Select';
import { DEVICE_CATEGORY_GROUPS, getDeviceCategory } from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_CATALOG } from '../../constants/deviceCatalog';

interface AggregateReward {
  id: string;
  merchantName: string;
  aggregatedMerchantId: string;
  onboardingTime: string;
  openTime: string;
  deviceType: string;
  deviceSn: string;
  salesAccount: string;
  salesPerson: string;
  salesLevel: string;
  companyCommander: string;
  battalionCommander: string;
  regimentCommander: string;
  teamName: string;
  policy: string;
  latestRewardDate: string;
  latestRewardTime: string;
  bizType: string;
  touchActivated: string;
  touchActivationTime: string;
  totalRewardAmount: number;
}

/** 聚合业务奖励统计只统计支付类设备（按商户表设备产品目录口径） */
const PAYMENT_DEVICE_TYPES = DEVICE_PRODUCT_CATALOG
  .filter((item) => item.productType === '支付设备')
  .map((item) => item.deviceType);

/** 支付类产品大类（用于金额 / 数量统计卡片，只展示支付类设备） */
const PAYMENT_DEVICE_CATEGORIES =
  DEVICE_CATEGORY_GROUPS.find((g) => g.productType === '支付设备')?.categories ?? [];

const DEVICE_TYPES = PAYMENT_DEVICE_TYPES;
const BIZ_TYPES = ['聚合激活', '聚合达标', '聚合分润'];
const POLICIES = ['标准政策A', '标准政策B', '特批政策C', '激励政策D'];
const SALES_LEVELS = ['鑫战友', '分公司', '运营中心', '集团'];

const MOCK_DATA: AggregateReward[] = Array.from({ length: 50 }, (_, i) => {
  const deviceType = DEVICE_TYPES[Math.floor(i / 3) % DEVICE_TYPES.length];
  const bizType = BIZ_TYPES[i % 3];
  const touchAct = i % 3 === 0;
  const baseAmount = bizType === '聚合激活' ? 500 + Math.floor(Math.random() * 1500) :
    bizType === '聚合达标' ? 2000 + Math.floor(Math.random() * 3000) :
    800 + Math.floor(Math.random() * 1200);
  return {
    id: String(i + 1),
    merchantName: `奖励商户${i + 1}`,
    aggregatedMerchantId: `AGG${String(6000 + i)}`,
    onboardingTime: `2026-0${(i % 6) + 1}-${String((i % 25) + 1).padStart(2, '0')} 10:00:00`,
    openTime: `2026-0${(i % 6) + 1}-${String((i % 25) + 5).padStart(2, '0')} 10:30:00`,
    deviceType,
    deviceSn: `SN${String(400000 + i)}`,
    salesAccount: `sales_${i + 1}`,
    salesPerson: `业务员${i + 1}`,
    salesLevel: SALES_LEVELS[i % 4],
    companyCommander: `分公司${Math.floor(i / 10) + 1}`,
    battalionCommander: `运营中心${Math.floor(i / 15) + 1}`,
    regimentCommander: `团长${Math.floor(i / 20) + 1}`,
    teamName: `团队${String(Math.floor(i / 5) + 1)}`,
    policy: POLICIES[i % 4],
    latestRewardDate: `2026-0${(i % 6) + 1}-${String((i % 25) + 1).padStart(2, '0')}`,
    latestRewardTime: `${String(8 + (i % 10)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00`,
    bizType,
    touchActivated: touchAct ? '是' : '否',
    touchActivationTime: touchAct ? `2026-0${(i % 6) + 1}-${String((i % 25) + 1).padStart(2, '0')} 14:00:00` : '',
    totalRewardAmount: baseAmount,
  };
});

const PAYMENT_CATEGORY_OPTIONS = [
  { value: '全部', label: '全部' },
  ...PAYMENT_DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' }, ...DEVICE_TYPES.map(d => ({ value: d, label: d })),
];
const BIZ_TYPE_OPTIONS = [
  { value: '全部', label: '全部' }, ...BIZ_TYPES.map(b => ({ value: b, label: b })),
];
const POLICY_OPTIONS = [
  { value: '全部', label: '全部' }, ...POLICIES.map(p => ({ value: p, label: p })),
];
const SALES_LEVEL_OPTIONS = [
  { value: '全部', label: '全部' }, ...SALES_LEVELS.map(s => ({ value: s, label: s })),
];
const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function AggregateRewardPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    merchantName: '', aggregatedMerchantId: '', policy: '全部',
    teamName: ['全部'], salesAccount: '', salesPerson: '', salesLevel: '全部',
    bizType: '全部', deviceCategory: '全部', deviceType: '全部', deviceSn: '',
    openDateStart: '', openDateEnd: '',
    rewardDateStart: '', rewardDateEnd: '',
  });
  const [detailItem, setDetailItem] = useState<AggregateReward | null>(null);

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
      merchantName: '', aggregatedMerchantId: '', policy: '全部',
      teamName: ['全部'], salesAccount: '', salesPerson: '', salesLevel: '全部',
      bizType: '全部', deviceCategory: '全部', deviceType: '全部', deviceSn: '',
      openDateStart: '', openDateEnd: '',
      rewardDateStart: '', rewardDateEnd: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.deviceSn && !item.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.salesPerson && !item.salesPerson.includes(filters.salesPerson)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;

      if (filters.policy !== '全部' && item.policy !== filters.policy) return false;
      if (filters.salesLevel !== '全部' && item.salesLevel !== filters.salesLevel) return false;
      if (filters.bizType !== '全部' && item.bizType !== filters.bizType) return false;
      if (filters.deviceType !== '全部' && item.deviceType !== filters.deviceType) return false;
      if (filters.deviceCategory !== '全部' && getDeviceCategory(item.deviceType) !== filters.deviceCategory) return false;

      if (filters.openDateStart && item.openTime < filters.openDateStart) return false;
      if (filters.openDateEnd && item.openTime > filters.openDateEnd + ' 23:59:59') return false;
      if (filters.rewardDateStart && item.latestRewardDate < filters.rewardDateStart) return false;
      if (filters.rewardDateEnd && item.latestRewardDate > filters.rewardDateEnd) return false;

      return true;
    });
  }, [filters]);

  // Summary data
  const rewardStats = useMemo(() => {
    // 统计口径：仅支付类设备
    const paymentData = MOCK_DATA.filter((d) => PAYMENT_DEVICE_TYPES.includes(d.deviceType));
    const activationData = paymentData.filter(d => d.bizType === '聚合激活');
    const achievementData = paymentData.filter(d => d.bizType === '聚合达标');
    const profitData = paymentData.filter(d => d.bizType === '聚合分润');

    const byCategory = (category: string) => activationData.filter(d => getDeviceCategory(d.deviceType) === category);

    const categoryAmounts: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    PAYMENT_DEVICE_CATEGORIES.forEach((category) => {
      categoryAmounts[category] = byCategory(category).reduce((s, d) => s + d.totalRewardAmount, 0);
      categoryCounts[category] = byCategory(category).length;
    });

    const touchActivationTotal = paymentData.filter(d => d.touchActivated === '是')
      .reduce((sum, d) => sum + d.totalRewardAmount, 0);

    return {
      activationTotal: activationData.reduce((s, d) => s + d.totalRewardAmount, 0),
      activationCount: activationData.length,
      categoryAmounts,
      categoryCounts,
      stage1Amount: achievementData.reduce((s, d) => s + d.totalRewardAmount, 0) * 0.5,
      stage2Amount: achievementData.reduce((s, d) => s + d.totalRewardAmount, 0) * 0.3,
      stage3Amount: achievementData.reduce((s, d) => s + d.totalRewardAmount, 0) * 0.2,
      stage1Count: Math.floor(achievementData.length * 0.5),
      stage2Count: Math.floor(achievementData.length * 0.3),
      stage3Count: Math.floor(achievementData.length * 0.2),
      teamProfitTotal: profitData.reduce((s, d) => s + d.totalRewardAmount, 0),
      touchActivationTotal,
    };
  }, []);

  /** 支付类设备的分类统计：按金额倒序，隐藏无数据分类 */
  const paymentCategoryStats = PAYMENT_DEVICE_CATEGORIES
    .map((category) => ({
      label: category,
      amount: rewardStats.categoryAmounts[category] || 0,
      count: rewardStats.categoryCounts[category] || 0,
    }))
    .filter((item) => item.amount > 0 || item.count > 0)
    .sort((a, b) => b.amount - a.amount);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const exportToExcel = () => {
    const headers = [
      '序号', '商户名称', '聚合商户号', '入网时间', '设备开通时间', '产品大类', '设备类型', '设备SN',
      '所属业务员账号', '所属业务员姓名', '业务员级别', '所属分公司', '所属运营中心',
      '所属团长姓名', '所属团队名称', '所属政策', '最新奖励日期', '最新奖励时间',
      '业务类型', '是否碰激活', '碰激活时间', '总奖励金额',
    ];
    const wsData = [headers];
    filteredData.forEach(item => {
      wsData.push([
        item.id, item.merchantName, item.aggregatedMerchantId, item.onboardingTime,
        item.openTime, getDeviceCategory(item.deviceType) || '—', item.deviceType, item.deviceSn, item.salesAccount, item.salesPerson,
        item.salesLevel, item.companyCommander, item.battalionCommander, item.regimentCommander,
        item.teamName, item.policy, item.latestRewardDate, item.latestRewardTime,
        item.bizType, item.touchActivated, item.touchActivationTime || '-', item.totalRewardAmount,
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '聚合业务奖励统计');
    XLSX.writeFile(wb, '聚合业务奖励统计.xlsx');
  };

  return (
    <div className="space-y-4">
      {/* 筛选/操作栏 */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input type="text" placeholder="请输入" value={filters.merchantName}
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属政策:</label>
            <select value={filters.policy}
              onChange={(e) => handleFilterChange('policy', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {POLICY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">产品大类:</label>
            <div className="flex-1">
              <M3Select value={filters.deviceCategory}
                onChange={(val) => { handleFilterChange('deviceCategory', val as string); handleFilterChange('deviceType', '全部'); }}
                options={PAYMENT_CATEGORY_OPTIONS} placeholder="全部" />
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备SN:</label>
            <input type="text" placeholder="请输入" value={filters.deviceSn}
              onChange={(e) => handleFilterChange('deviceSn', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务员级别:</label>
            <select value={filters.salesLevel}
              onChange={(e) => handleFilterChange('salesLevel', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {SALES_LEVEL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect options={TEAM_OPTIONS} value={filters.teamName} searchable
                onChange={(values) => handleMultiFilterChange('teamName', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备开通时间:</label>
            <div className="flex-1">
              <DateRangePicker startDate={filters.openDateStart} endDate={filters.openDateEnd}
                onChange={(start, end) => setFilters(prev => ({ ...prev, openDateStart: start, openDateEnd: end }))} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">奖励发放时间:</label>
            <div className="flex-1">
              <DateRangePicker startDate={filters.rewardDateStart} endDate={filters.rewardDateEnd}
                onChange={(start, end) => setFilters(prev => ({ ...prev, rewardDateStart: start, rewardDateEnd: end }))} />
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
              <RuleInfoModal title="聚合业务奖励统计规则说明" rules={[
                '聚合业务奖励统计模块管理聚合支付业务相关的各类奖励发放记录。',
                '【统计规则说明】',
                '激活奖励总金额/总数量 = 所有"聚合激活"类型奖励的合计。',
                '各产品大类激活金额/数量 = 按产品大类（碰一下云音箱/普通云音箱/纯码牌/扫码王等）分类统计的激活奖励。',
                '一/二/三阶段达标金额/数量 = 聚合达标奖励按阶段分配的统计。',
                '团队分润总金额 = 所有"聚合分润"类型奖励的合计。',
                '碰激活奖励 = 通过碰一下方式激活的设备所获奖励合计。',
                '可筛选商户名称、聚合商户号、所属政策、所属团队、业务员信息等条件。',
                '数据支持按时间范围（设备开通时间、奖励发放时间）进行筛选。',
              ]} />
              <button onClick={exportToExcel}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-white bg-primary-500 rounded-lg hover:bg-primary-600">
                <Download className="w-4 h-4" />
                导出 Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 汇总统计 */}
      <div className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-xs">
        {/* 激活奖励金额 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pb-2 border-b border-dashed border-gray-200">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-blue-600">激活奖励金额</span>
            <span className="font-bold text-blue-600">¥{rewardStats.activationTotal.toLocaleString()}</span>
          </span>
          {paymentCategoryStats.map((item) => (
            <span key={`amt-${item.label}`} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-teal-600">{item.label}</span>
              <span className="font-semibold text-blue-600">¥{item.amount.toLocaleString()}</span>
            </span>
          ))}
        </div>

        {/* 激活奖励数量 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2 border-b border-gray-300">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-green-600">激活奖励数量</span>
            <span className="font-bold text-green-600">{rewardStats.activationCount} 台</span>
          </span>
          {paymentCategoryStats.map((item) => (
            <span key={`qty-${item.label}`} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-teal-600">{item.label}</span>
              <span className="font-semibold text-green-600">{item.count} 台</span>
            </span>
          ))}
        </div>

        {/* 阶段达标 + 团队分润 */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-5 border-r border-gray-200">
            <span className="font-semibold text-purple-600">阶段达标金额</span>
            <span className="text-purple-600">
              一阶 <span className="font-semibold">¥{rewardStats.stage1Amount.toLocaleString()}</span>
            </span>
            <span className="text-gray-300">·</span>
            <span className="text-purple-600">
              二阶 <span className="font-semibold">¥{rewardStats.stage2Amount.toLocaleString()}</span>
            </span>
            <span className="text-gray-300">·</span>
            <span className="text-purple-600">
              三阶 <span className="font-semibold">¥{rewardStats.stage3Amount.toLocaleString()}</span>
            </span>
          </span>

          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-5 border-r border-gray-200">
            <span className="font-semibold text-teal-600">阶段达标数量</span>
            <span className="text-blue-600">
              一阶 <span className="font-semibold">{rewardStats.stage1Count} 笔</span>
            </span>
            <span className="text-gray-300">·</span>
            <span className="text-blue-600">
              二阶 <span className="font-semibold">{rewardStats.stage2Count} 笔</span>
            </span>
            <span className="text-gray-300">·</span>
            <span className="text-blue-600">
              三阶 <span className="font-semibold">{rewardStats.stage3Count} 笔</span>
            </span>
          </span>

          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-orange-500">团队分润总额</span>
            <span className="font-bold text-orange-500">¥{rewardStats.teamProfitTotal.toLocaleString()}</span>
          </span>
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">序号</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">入网时间</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">设备开通时间</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">产品大类</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">业务员级别</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属分公司</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属运营中心</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属团长姓名</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">所属政策</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">最新奖励日期</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">最新奖励时间</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">业务类型</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">是否碰激活</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">碰激活时间</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">总奖励金额</th>
              <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">操作</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-3 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-3 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-3 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{item.onboardingTime}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{item.openTime}</td>
                <td className="px-3 py-2.5">{getDeviceCategory(item.deviceType) || '—'}</td>
                <td className="px-3 py-2.5">{item.deviceType}</td>
                <td className="px-3 py-2.5 font-mono text-xs">{item.deviceSn}</td>
                <td className="px-3 py-2.5">{item.salesAccount}</td>
                <td className="px-3 py-2.5">{item.salesPerson}</td>
                <td className="px-3 py-2.5">{item.salesLevel}</td>
                <td className="px-3 py-2.5">{item.companyCommander}</td>
                <td className="px-3 py-2.5">{item.battalionCommander}</td>
                <td className="px-3 py-2.5">{item.regimentCommander}</td>
                <td className="px-3 py-2.5">{item.teamName}</td>
                <td className="px-3 py-2.5">{item.policy}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{item.latestRewardDate}</td>
                <td className="px-3 py-2.5 whitespace-nowrap">{item.latestRewardTime}</td>
                <td className="px-3 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                    item.bizType === '聚合激活' ? 'bg-green-50 text-green-700' :
                    item.bizType === '聚合达标' ? 'bg-blue-50 text-blue-700' :
                    'bg-purple-50 text-purple-700'
                  }`}>{item.bizType}</span>
                </td>
                <td className="px-3 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.touchActivated === '是' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50 text-gray-500'}`}>{item.touchActivated}</span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">{item.touchActivationTime || '-'}</td>
                <td className="px-3 py-2.5 font-medium text-green-700">¥{item.totalRewardAmount.toLocaleString()}</td>
                <td className="px-3 py-2.5">
                  <button onClick={() => setDetailItem(item)}
                    className="flex items-center gap-1 text-primary-600 hover:text-primary-800 text-xs font-medium">
                    <Eye size={14} />
                    查看明细
                  </button>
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

      {/* 查看明细弹框 */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setDetailItem(null)}>
          <div className="bg-white rounded-xl shadow-xl w-[520px] max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-800">奖励明细 - {detailItem.merchantName}</h3>
              <button onClick={() => setDetailItem(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              {[
                { label: '商户名称', value: detailItem.merchantName },
                { label: '聚合商户号', value: detailItem.aggregatedMerchantId },
                { label: '入网时间', value: detailItem.onboardingTime },
                { label: '设备开通时间', value: detailItem.openTime },
                { label: '产品大类', value: getDeviceCategory(detailItem.deviceType) || '—' },
                { label: '设备类型', value: detailItem.deviceType },
                { label: '设备SN', value: detailItem.deviceSn },
                { label: '所属业务员账号', value: detailItem.salesAccount },
                { label: '所属业务员姓名', value: detailItem.salesPerson },
                { label: '业务员级别', value: detailItem.salesLevel },
                { label: '所属分公司', value: detailItem.companyCommander },
                { label: '所属运营中心', value: detailItem.battalionCommander },
                { label: '所属团长', value: detailItem.regimentCommander },
                { label: '所属团队', value: detailItem.teamName },
                { label: '所属政策', value: detailItem.policy },
                { label: '最新奖励日期', value: detailItem.latestRewardDate },
                { label: '最新奖励时间', value: detailItem.latestRewardTime },
                { label: '业务类型', value: detailItem.bizType },
                { label: '是否碰激活', value: detailItem.touchActivated },
                { label: '碰激活时间', value: detailItem.touchActivationTime || '-' },
                { label: '总奖励金额', value: `¥${detailItem.totalRewardAmount.toLocaleString()}` },
              ].map((row, idx) => (
                <div key={idx} className="flex border-b border-gray-50 pb-2">
                  <span className="text-gray-500 w-32 shrink-0">{row.label}:</span>
                  <span className="text-gray-800 font-medium">{row.value}</span>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end">
              <button onClick={() => setDetailItem(null)}
                className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
