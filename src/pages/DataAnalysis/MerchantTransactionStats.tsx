import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import M3Select from '../../components/ui/M3Select';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_NAMES } from '../../constants/deviceCatalog';

interface MerchantTransactionStat {
  id: string;
  channel: string;
  onboardingTime: string;
  aggregatedMerchantId: string;
  thirdPartyMerchantId: string;
  unionpayMerchantId: string;
  douyinSubMerchantId: string;
  merchantName: string;
  operatingName: string;
  merchantStatus: string;
  merchantType: string;
  industryCategory: string;
  mcc: string;
  merchantId: string;
  deviceType: string;
  deviceSn: string;
  entryPerson: string;
  legalPhone: string;
  salesAccount: string;
  salesPerson: string;
  groupLeader: string;
  battalionCommander: string;
  regimentCommander: string;
  teamName: string;
  transactionMonth: string;
  transactionCount: number;
  transactionAmount: number;
}

const MONTH_OPTIONS = [
  { value: '全部', label: '全部' },
  ...Array.from({ length: 12 }, (_, i) => {
    const m = `2025-${String(i + 1).padStart(2, '0')}`;
    return { value: m, label: m };
  }),
];

const INDUSTRY_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '餐饮', label: '餐饮' },
  { value: '零售', label: '零售' },
  { value: '服装饰品', label: '服装饰品' },
  { value: '数码家电', label: '数码家电' },
  { value: '生活服务', label: '生活服务' },
];

const MOCK_DATA: MerchantTransactionStat[] = Array.from({ length: 48 }, (_, i) => {
  const hasTx = i % 4 !== 0;
  return {
    id: String(i + 1),
    channel: ['易生', '乐刷', '富友', '银盛', '国通', '中投', '拉卡拉'][i % 7],
    onboardingTime: `2025-0${(i % 8) + 1}-${String((i % 28) + 1).padStart(2, '0')} 09:30:00`,
    aggregatedMerchantId: `AGG${String(3000 + i)}`,
    thirdPartyMerchantId: `TP${String(820000000 + i)}`,
    unionpayMerchantId: `UP${String(510000 + i)}`,
    douyinSubMerchantId: `DY${String(410000 + i)}`,
    merchantName: `交易统计商户${i + 1}`,
    operatingName: `经营门店${i + 1}`,
    merchantStatus: ['正常', '已清除'][i % 6 === 5 ? 1 : 0],
    merchantType: ['企业', '个体户', '个人'][i % 3],
    industryCategory: ['餐饮', '零售', '服装饰品', '数码家电', '生活服务'][i % 5],
    mcc: ['5812', '5411', '5732', '5999', '4722'][i % 5],
    merchantId: `MID${String(660000 + i)}`,
    deviceType: DEVICE_PRODUCT_NAMES[i % DEVICE_PRODUCT_NAMES.length],
    deviceSn: `SN-TX-${String(81000 + i)}`,
    entryPerson: `录入人${(i % 6) + 1}`,
    legalPhone: `139${String(20000000 + i).padStart(8, '0')}`,
    salesAccount: `sales_${i + 1}`,
    salesPerson: `业务员${i + 1}`,
    groupLeader: `组长${Math.floor(i / 8) + 1}`,
    battalionCommander: `营长${Math.floor(i / 16) + 1}`,
    regimentCommander: `团长${Math.floor(i / 24) + 1}`,
    teamName: `团队${String(Math.floor(i / 6) + 1)}`,
    transactionMonth: `2025-${String((i % 12) + 1).padStart(2, '0')}`,
    transactionCount: hasTx ? 120 + (i % 30) * 15 : 0,
    transactionAmount: hasTx ? 8000 + (i % 30) * 2300 : 0,
  };
});

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.channel))].map(c => ({ value: c, label: c })),
];

const MERCHANT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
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

export default function MerchantTransactionStats() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [onlyZeroTx, setOnlyZeroTx] = useState(false);
  const [filters, setFilters] = useState({
    merchantName: '',
    aggregatedMerchantId: '',
    channel: ['全部'],
    merchantStatus: '全部',
    industryCategory: '全部',
    mcc: '',
    merchantType: ['全部'],
    deviceCategory: ['全部'],
    deviceType: ['全部'],
    salesAccount: '',
    battalionCommander: '',
    regimentCommander: '',
    teamName: ['全部'],
    transactionMonth: '全部',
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
      merchantStatus: '全部',
      industryCategory: '全部',
      mcc: '',
      merchantType: ['全部'],
      deviceType: ['全部'],
      salesAccount: '',
      battalionCommander: '',
      regimentCommander: '',
      teamName: ['全部'],
      transactionMonth: '全部',
    });
    setOnlyZeroTx(false);
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.mcc && !item.mcc.includes(filters.mcc)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.battalionCommander && !item.battalionCommander.includes(filters.battalionCommander)) return false;
      if (filters.regimentCommander && !item.regimentCommander.includes(filters.regimentCommander)) return false;

      if (filters.channel.length > 0 && !filters.channel.includes('全部') && !filters.channel.includes(item.channel)) return false;
      if (filters.merchantType.length > 0 && !filters.merchantType.includes('全部') && !filters.merchantType.includes(item.merchantType)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.industryCategory !== '全部' && item.industryCategory !== filters.industryCategory) return false;
      if (filters.deviceType.length > 0 && !filters.deviceType.includes('全部') && !filters.deviceType.includes(item.deviceType)) return false;
      if (filters.deviceCategory.length > 0 && !filters.deviceCategory.includes('全部') && !filters.deviceCategory.includes(getDeviceCategory(item.deviceType))) return false;
      if (filters.transactionMonth !== '全部' && item.transactionMonth !== filters.transactionMonth) return false;

      if (onlyZeroTx && item.transactionCount > 0) return false;

      return true;
    });
  }, [filters, onlyZeroTx]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const stats = [
    { label: '商户总数', value: MOCK_DATA.length, color: 'text-blue-600' },
    { label: '有交易商户数', value: MOCK_DATA.filter(m => m.transactionCount > 0).length, color: 'text-green-600' },
    { label: '交易为0商户数', value: MOCK_DATA.filter(m => m.transactionCount === 0).length, color: 'text-red-600' },
    { label: '交易总笔数', value: MOCK_DATA.reduce((s, m) => s + m.transactionCount, 0), color: 'text-purple-600' },
    { label: '交易总金额(元)', value: MOCK_DATA.reduce((s, m) => s + m.transactionAmount, 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 }), color: 'text-orange-600' },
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户状态:</label>
            <div className="flex-1">
              <M3Select
                value={filters.merchantStatus}
                onChange={(v) => handleFilterChange('merchantStatus', (v as string) || '全部')}
                options={STATUS_OPTIONS}
                placeholder="请选择商户状态"
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">行业大类:</label>
            <div className="flex-1">
              <M3Select
                value={filters.industryCategory}
                onChange={(v) => handleFilterChange('industryCategory', (v as string) || '全部')}
                options={INDUSTRY_OPTIONS}
                placeholder="请选择行业大类"
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">MCC:</label>
            <input type="text" placeholder="请选择/输入" value={filters.mcc}
              onChange={(e) => handleFilterChange('mcc', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户类型:</label>
            <div className="flex-1">
              <MultiSelect options={MERCHANT_TYPE_OPTIONS} value={filters.merchantType}
                onChange={(values) => handleMultiFilterChange('merchantType', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">产品大类:</label>
            <div className="flex-1">
              <MultiSelect options={DEVICE_CATEGORY_MULTI_OPTIONS} value={filters.deviceCategory}
                onChange={(values) => { handleMultiFilterChange('deviceCategory', values); handleMultiFilterChange('deviceType', ['全部']); }} placeholder="全部" />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <div className="flex-1">
              <MultiSelect
                options={DEVICE_TYPE_OPTIONS.filter((o) => o.value === '全部' || filters.deviceCategory.length === 0 || filters.deviceCategory.includes('全部') || filters.deviceCategory.includes(getDeviceCategory(o.value)))}
                value={filters.deviceType}
                onChange={(values) => handleMultiFilterChange('deviceType', values)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-28 shrink-0 text-right">所属业务员账号:</label>
            <input type="text" placeholder="请输入" value={filters.salesAccount}
              onChange={(e) => handleFilterChange('salesAccount', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属营长姓名:</label>
            <input type="text" placeholder="请输入" value={filters.battalionCommander}
              onChange={(e) => handleFilterChange('battalionCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团长姓名:</label>
            <input type="text" placeholder="请输入" value={filters.regimentCommander}
              onChange={(e) => handleFilterChange('regimentCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect options={TEAM_OPTIONS} value={filters.teamName}
                onChange={(values) => handleMultiFilterChange('teamName', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">交易月份:</label>
            <div className="flex-1">
              <M3Select
                value={filters.transactionMonth}
                onChange={(v) => handleFilterChange('transactionMonth', (v as string) || '全部')}
                options={MONTH_OPTIONS}
                placeholder="请选择交易月份"
                searchable={false}
              />
            </div>
          </div>
          <div className="flex items-center space-x-3 lg:col-span-3 justify-start pl-6 flex-wrap">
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
            <button
              onClick={() => { setOnlyZeroTx(v => !v); setCurrentPage(1); }}
              className={`px-6 py-1.5 rounded text-sm transition-colors flex items-center shadow-sm border ${
                onlyZeroTx
                  ? 'bg-orange-500 border-orange-500 text-white hover:bg-orange-600'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
              }`}>
              交易为0的商户
            </button>
            <div className="flex items-center gap-2 ml-auto">
              <RuleInfoModal title="商户交易统计表规则说明" rules={[
                '商户交易统计表按月统计每个商户的交易笔数与交易金额。',
                '【统计规则说明】',
                '交易总笔数 = 该商户当月成功交易的总笔数。',
                '交易总金额 = 该商户当月成功交易的总金额。',
                '点击「交易为0的商户」可快速筛选统计周期内无交易的商户。',
                '支持按交易月份、所属通道、行业大类、MCC、设备类型、所属团队等条件筛选。',
                '支持导出 Excel 用于线下分析。',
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
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">银联商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">抖音子商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">经营名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">行业大类</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">MCC</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">产品大类</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">录入人姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">法人手机号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属组长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属营长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">交易月份</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">交易总笔数</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">交易总金额</th>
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
                <td className="px-4 py-2.5">{item.unionpayMerchantId}</td>
                <td className="px-4 py-2.5">{item.channel === '国通' ? item.douyinSubMerchantId || '—' : '—'}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.operatingName}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantStatus === '正常' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {item.merchantStatus}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantType === '企业' ? 'bg-purple-50 text-purple-700' : item.merchantType === '个体户' ? 'bg-orange-50 text-orange-700' : 'bg-teal-50 text-teal-700'}`}>
                    {item.merchantType}
                  </span>
                </td>
                <td className="px-4 py-2.5">{item.industryCategory}</td>
                <td className="px-4 py-2.5">{item.mcc}</td>
                <td className="px-4 py-2.5">{item.merchantId}</td>
                <td className="px-4 py-2.5">{getDeviceCategory(item.deviceType) || '—'}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.deviceSn}</td>
                <td className="px-4 py-2.5">{item.entryPerson}</td>
                <td className="px-4 py-2.5">{item.legalPhone}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.groupLeader}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.transactionMonth}</td>
                <td className={`px-4 py-2.5 font-mono ${item.transactionCount === 0 ? 'text-red-500 font-semibold' : ''}`}>{item.transactionCount}</td>
                <td className={`px-4 py-2.5 font-mono ${item.transactionAmount === 0 ? 'text-red-500 font-semibold' : ''}`}>¥ {item.transactionAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}</td>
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
