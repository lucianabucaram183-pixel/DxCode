import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import {
  DEVICE_CATEGORY_MULTI_OPTIONS,
  getDeviceCategory,
} from '../../constants/deviceCategories';
import { DEVICE_PRODUCT_NAMES } from '../../constants/deviceCatalog';

interface NetworkEntry {
  id: string;
  channel: string;
  onboardingTime: string;
  merchantName: string;
  thirdPartyMerchantId: string;
  wechatSubMerchantId: string;
  alipaySubMerchantId: string;
  unionpayMerchantId: string;
  aggregatedMerchantId: string;
  mcc: string;
  mccName: string;
  deviceType: string;
  deviceSn: string;
  qrCardId: string;
  deviceOpenTime: string;
  merchantType: string;
  merchantRegion: string;
  bankActivity: string;
  bankBranch: string;
  merchantStatus: string;
  merchantAddress: string;
  settlementPerson: string;
  settlementPhone: string;
  teamName: string;
  salesPerson: string;
  salesAccount: string;
  companyCommander: string;
  battalionCommander: string;
  regimentCommander: string;
}

const MOCK_DATA: NetworkEntry[] = Array.from({ length: 45 }, (_, i) => ({
  id: String(i + 1),
  channel: ['易生', '乐刷', '富友', '银盛', '国通', '中投', '拉卡拉', '华夏自收单-GT'][i % 8],
  onboardingTime: `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 10:00:00`,
  merchantName: `测试商户${i + 1}`,
  thirdPartyMerchantId: `TP${String(800000000 + i)}`,
  wechatSubMerchantId: `wx_sub_${i + 1}`,
  alipaySubMerchantId: `alipay_sub_${i + 1}`,
  unionpayMerchantId: `up_${i + 1}`,
  aggregatedMerchantId: `AGG${String(1000 + i)}`,
  mcc: ['5812', '5411', '5732', '5999'][i % 4],
  mccName: ['餐饮服务', '食品杂货', '电子产品', '其他零售'][i % 4],
  deviceType: DEVICE_PRODUCT_NAMES[i % DEVICE_PRODUCT_NAMES.length],
  deviceSn: `SN-${String(880000 + i)}`,
  qrCardId: `QR-${String(9000 + i)}`,
  deviceOpenTime: `2026-0${(i % 6) + 1}-${String((i % 28) + 3).padStart(2, '0')} 11:00:00`,
  merchantType: ['企业', '个体户', '个人'][i % 3],
  merchantRegion: ['北京市朝阳区', '上海市浦东新区', '广州市天河区', '深圳市南山区'][i % 4],
  bankActivity: ['中原银行活动', '民生南京分行活动', '招商银行活动', '工商银行活动'][i % 4],
  bankBranch: ['中国银行北京分行', '工商银行上海分行', '建设银行广州分行'][i % 3],
  merchantStatus: ['正常', '已清除'][i % 5 === 4 ? 1 : 0],
  merchantAddress: `北京市朝阳区测试路${i + 1}号`,
  settlementPerson: `结算人${i + 1}`,
  settlementPhone: `138${String(10000000 + i).padStart(8, '0')}`,
  teamName: `团队${String(Math.floor(i / 5) + 1)}`,
  salesPerson: `业务员${i + 1}`,
  salesAccount: `sales_${i + 1}`,
  companyCommander: `分公司${Math.floor(i / 10) + 1}`,
  battalionCommander: `运营中心${Math.floor(i / 15) + 1}`,
  regimentCommander: `团长${Math.floor(i / 20) + 1}`,
}));

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' },
  { value: '国通', label: '国通' },
  { value: '中投', label: '中投' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.deviceType))].map(t => ({ value: t, label: t })),
];

const MERCHANT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

const BANK_ACTIVITY_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '中原银行活动', label: '中原银行活动' },
  { value: '民生南京分行活动', label: '民生南京分行活动' },
  { value: '招商银行活动', label: '招商银行活动' },
  { value: '工商银行活动', label: '工商银行活动' },
];

const STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '正常', label: '正常' },
  { value: '已清除', label: '已清除' },
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function NetworkEntryStatistics() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    merchantName: '',
    aggregatedMerchantId: '',
    thirdPartyMerchantId: '',
    mccCode: '',
    mccName: '',
    deviceCategory: ['全部'],
    deviceType: ['全部'],
    deviceSn: '',
    qrCardId: '',
    deviceOpenTimeStart: '',
    deviceOpenTimeEnd: '',
    channel: ['全部'],
    merchantType: ['全部'],
    merchantStatus: '全部',
    merchantRegion: '',
    bankActivity: '全部',
    teamName: ['全部'],
    salesAccount: '',
    companyCommander: '',
    battalionCommander: '',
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
      merchantType: ['全部'],
      merchantStatus: '全部',
      merchantRegion: '',
      bankActivity: '全部',
      teamName: ['全部'],
      salesAccount: '',
      companyCommander: '',
      battalionCommander: '',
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
      if (filters.mccCode && !item.mcc.includes(filters.mccCode)) return false;
      if (filters.mccName && !item.mccName.includes(filters.mccName)) return false;
      if (filters.deviceType.length > 0 && !filters.deviceType.includes('全部') && !filters.deviceType.includes(item.deviceType)) return false;
      if (filters.deviceCategory.length > 0 && !filters.deviceCategory.includes('全部') && !filters.deviceCategory.includes(getDeviceCategory(item.deviceType))) return false;
      if (filters.deviceSn && !item.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.qrCardId && !item.qrCardId.includes(filters.qrCardId)) return false;
      if (filters.deviceOpenTimeStart && item.deviceOpenTime < filters.deviceOpenTimeStart) return false;
      if (filters.deviceOpenTimeEnd && item.deviceOpenTime > filters.deviceOpenTimeEnd + ' 23:59:59') return false;
      if (filters.merchantRegion && !item.merchantRegion.includes(filters.merchantRegion)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.companyCommander && !item.companyCommander.includes(filters.companyCommander)) return false;
      if (filters.battalionCommander && !item.battalionCommander.includes(filters.battalionCommander)) return false;

      const channelFilter = filters.channel;
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }

      const typeFilter = filters.merchantType;
      if (typeFilter.length > 0 && !typeFilter.includes('全部')) {
        if (!typeFilter.includes(item.merchantType)) return false;
      }

      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.bankActivity !== '全部' && item.bankActivity !== filters.bankActivity) return false;

      if (filters.onboardingDateStart && item.onboardingTime < filters.onboardingDateStart) return false;
      if (filters.onboardingDateEnd && item.onboardingTime > filters.onboardingDateEnd + ' 23:59:59') return false;

      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const merchantStatusStats = [
    { label: '总商户数', value: MOCK_DATA.length, color: 'text-blue-600' },
    { label: '正常商户数', value: MOCK_DATA.filter(m => m.merchantStatus === '正常').length, color: 'text-green-600' },
    { label: '已清除商户数', value: MOCK_DATA.filter(m => m.merchantStatus === '已清除').length, color: 'text-red-600' },
  ];

  const merchantTypeStats = [
    { label: '企业类商户数', value: MOCK_DATA.filter(m => m.merchantType === '企业').length, color: 'text-purple-600' },
    { label: '个体类商户数', value: MOCK_DATA.filter(m => m.merchantType === '个体户').length, color: 'text-orange-600' },
    { label: '个人类商户数', value: MOCK_DATA.filter(m => m.merchantType === '个人').length, color: 'text-teal-600' },
  ];

  const deviceBindingStats = [
    { label: '已绑定设备商户数', value: Math.floor(MOCK_DATA.length * 0.85), color: 'text-indigo-600' },
    { label: '未绑定设备商户数', value: MOCK_DATA.length - Math.floor(MOCK_DATA.length * 0.85), color: 'text-gray-600' },
  ];

  /** 设备类型商户统计数：按数量倒序，隐藏无数据设备类型 */
  const deviceTypeStats = DEVICE_PRODUCT_NAMES
    .map((deviceType) => ({
      label: `${deviceType}商户数`,
      value: MOCK_DATA.filter(m => m.deviceType === deviceType).length,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">三方商户号:</label>
            <input type="text" placeholder="请输入" value={filters.thirdPartyMerchantId}
              onChange={(e) => handleFilterChange('thirdPartyMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">MCC编码:</label>
            <input type="text" placeholder="请输入" value={filters.mccCode}
              onChange={(e) => handleFilterChange('mccCode', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">MCC名称:</label>
            <input type="text" placeholder="请输入" value={filters.mccName}
              onChange={(e) => handleFilterChange('mccName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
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
              <MultiSelect options={DEVICE_TYPE_OPTIONS.filter((o) => o.value === '全部' || filters.deviceCategory.length === 0 || filters.deviceCategory.includes('全部') || filters.deviceCategory.includes(getDeviceCategory(o.value)))} value={filters.deviceType}
                onChange={(values) => handleMultiFilterChange('deviceType', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备SN:</label>
            <input type="text" placeholder="请输入" value={filters.deviceSn}
              onChange={(e) => handleFilterChange('deviceSn', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">码牌ID:</label>
            <input type="text" placeholder="请输入" value={filters.qrCardId}
              onChange={(e) => handleFilterChange('qrCardId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备开通时间:</label>
            <div className="flex-1">
              <DateRangePicker
                startDate={filters.deviceOpenTimeStart}
                endDate={filters.deviceOpenTimeEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, deviceOpenTimeStart: start, deviceOpenTimeEnd: end }));
                }}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1">
              <MultiSelect options={CHANNEL_OPTIONS} value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户类型:</label>
            <div className="flex-1">
              <MultiSelect options={MERCHANT_TYPE_OPTIONS} value={filters.merchantType}
                onChange={(values) => handleMultiFilterChange('merchantType', values)} />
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户区域:</label>
            <input type="text" placeholder="请输入" value={filters.merchantRegion}
              onChange={(e) => handleFilterChange('merchantRegion', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">报名银行活动:</label>
            <select value={filters.bankActivity}
              onChange={(e) => handleFilterChange('bankActivity', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {BANK_ACTIVITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属分公司:</label>
            <input type="text" placeholder="请输入" value={filters.companyCommander}
              onChange={(e) => handleFilterChange('companyCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属运营中心:</label>
            <input type="text" placeholder="请输入" value={filters.battalionCommander}
              onChange={(e) => handleFilterChange('battalionCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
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
              <RuleInfoModal title="入网统计表规则说明" rules={[
                '入网统计表展示所有已入网的商户数据，包含入网时间、商户信息、结算信息等。',
                '【统计规则说明】',
                '总商户数 = 所有入网商户的总数量。',
                '正常商户数 = 商户状态为"正常"的商户数量。',
                '已清除商户数 = 商户状态为"已清除"的商户数量。',
                '企业类/个体类/个人类商户数 = 按商户营业执照类型分类统计。',
                '已绑定 = 已绑定设备的商户数量。',
                '未绑定 = 尚未绑定设备的商户数量。',
                '按入网时间范围筛选时，将统计指定时间内入网的商户。',
                '报名银行活动反映商户参与的银行营销活动类型。',
                '所属团队和业务员信息用于按组织架构筛选查看数据。',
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
      <div className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs">
        {/* 商户状态 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pb-2 border-b border-dashed border-gray-200">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-blue-600">商户状态</span>
          </span>
          {merchantStatusStats.map((stat) => (
            <span key={stat.label} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-gray-500">{stat.label}</span>
              <span className={`font-semibold ${stat.color}`}>{stat.value}</span>
            </span>
          ))}
        </div>

        {/* 商户类型 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2 border-b border-gray-300">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-green-600">商户类型</span>
          </span>
          {merchantTypeStats.map((stat) => (
            <span key={stat.label} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-gray-500">{stat.label}</span>
              <span className={`font-semibold ${stat.color}`}>{stat.value}</span>
            </span>
          ))}
        </div>

        {/* 设备绑定 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 py-2 border-b border-dashed border-gray-200">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-purple-600">设备绑定</span>
          </span>
          {deviceBindingStats.map((stat) => (
            <span key={stat.label} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-gray-500">{stat.label}</span>
              <span className={`font-semibold ${stat.color}`}>{stat.value}</span>
            </span>
          ))}
        </div>

        {/* 设备类型商户统计数 */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-orange-500">设备类型商户统计数</span>
          </span>
          {deviceTypeStats.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-teal-600">{item.label}</span>
              <span className="font-semibold text-blue-600">{item.value}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">序号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属通道</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">入网时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">三方商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">微信子商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">支付宝子商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">银联商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">MCC编码</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">MCC名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">产品大类</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">码牌ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备开通时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户区域</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">报名银行活动</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">开户支行名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户经营地址</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">结算人姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">结算人手机号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属分公司</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属运营中心</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5">{item.channel}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.onboardingTime}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.thirdPartyMerchantId}</td>
                <td className="px-4 py-2.5">{item.wechatSubMerchantId}</td>
                <td className="px-4 py-2.5">{item.alipaySubMerchantId}</td>
                <td className="px-4 py-2.5">{item.unionpayMerchantId}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5">{item.mcc}</td>
                <td className="px-4 py-2.5">{item.mccName}</td>
                <td className="px-4 py-2.5">{getDeviceCategory(item.deviceType) || '—'}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5 font-mono">{item.deviceSn}</td>
                <td className="px-4 py-2.5 font-mono">{item.qrCardId}</td>
                <td className="px-4 py-2.5">{item.deviceOpenTime}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantType === '企业' ? 'bg-purple-50 text-purple-700' : item.merchantType === '个体户' ? 'bg-orange-50 text-orange-700' : 'bg-teal-50 text-teal-700'}`}>
                    {item.merchantType}
                  </span>
                </td>
                <td className="px-4 py-2.5">{item.merchantRegion}</td>
                <td className="px-4 py-2.5">{item.bankActivity}</td>
                <td className="px-4 py-2.5">{item.bankBranch}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantStatus === '正常' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {item.merchantStatus}
                  </span>
                </td>
                <td className="px-4 py-2.5 max-w-[150px] truncate">{item.merchantAddress}</td>
                <td className="px-4 py-2.5">{item.settlementPerson}</td>
                <td className="px-4 py-2.5">{item.settlementPhone}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.companyCommander}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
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
