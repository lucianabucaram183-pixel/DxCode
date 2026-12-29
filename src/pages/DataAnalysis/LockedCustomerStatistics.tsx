import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';

interface LockedCustomer {
  id: string;
  merchantName: string;
  aggregatedMerchantId: string;
  createTime: string;
  merchantStatus: string;
  auditStatus: string;
  merchantType: string;
  region: string;
  channel: string;
  deviceType: string;
  qrCardId: string;
  deviceSn: string;
  depositPaid: string;
  bankActivity: string;
  legalPerson: string;
  legalPhone: string;
  teamName: string;
  salesPerson: string;
  salesAccount: string;
  companyCommander: string;
  battalionCommander: string;
}

const AUDIT_STATUSES = ['未提交', '待签约', '终审驳回', '待预检', '预检中', '预检驳回'];
const MERCHANT_TYPES = ['企业', '个体', '个人'];

const MOCK_DATA: LockedCustomer[] = Array.from({ length: 45 }, (_, i) => ({
  id: String(i + 1),
  merchantName: `锁客商户${i + 1}`,
  aggregatedMerchantId: `AGG${String(2000 + i)}`,
  createTime: `2026-0${(i % 5) + 1}-${String((i % 25) + 1).padStart(2, '0')} 09:00:00`,
  merchantStatus: ['正常', '已清除'][i % 2],
  auditStatus: AUDIT_STATUSES[i % AUDIT_STATUSES.length],
  merchantType: MERCHANT_TYPES[i % MERCHANT_TYPES.length],
  region: ['北京市朝阳区', '上海市浦东新区', '广州市天河区'][i % 3],
  channel: ['易生', '乐刷', '富友', '银盛', '国通', '华夏自收单-GT'][i % 6],
  deviceType: ['智能POS', '传统POS', '码牌', '云音箱'][i % 4],
  qrCardId: `QR-${String(9000 + i)}`,
  deviceSn: `SN-${String(880000 + i)}`,
  depositPaid: ['是', '否'][i % 2],
  bankActivity: ['是', '否'][i % 2],
  legalPerson: `法人${i + 1}`,
  legalPhone: `139${String(20000000 + i).padStart(8, '0')}`,
  teamName: `团队${String(Math.floor(i / 4) + 1)}`,
  salesPerson: `业务员${i + 1}`,
  salesAccount: `sales_${i + 1}`,
  companyCommander: `连长${Math.floor(i / 8) + 1}`,
  battalionCommander: `营长${Math.floor(i / 12) + 1}`,
}));

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' }, { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' }, { value: '国通', label: '国通' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.deviceType))].map(t => ({ value: t, label: t })),
];

const STATUS_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '正常', label: '正常' }, { value: '已清除', label: '已清除' },
];

const DEPOSIT_PAID_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '是', label: '是' }, { value: '否', label: '否' },
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function LockedCustomerStatistics() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    merchantName: '',
    aggregatedMerchantId: '',
    channel: ['全部'],
    merchantStatus: '全部',
    region: '',
    teamName: ['全部'],
    deviceType: ['全部'],
    qrCardId: '',
    deviceSn: '',
    depositPaid: ['全部'],
    salesAccount: '',
    companyCommander: '',
    battalionCommander: '',
    createDateStart: '',
    createDateEnd: '',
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
      merchantName: '', aggregatedMerchantId: '', channel: ['全部'],
      merchantStatus: '全部', region: '', teamName: ['全部'],
      deviceType: ['全部'], qrCardId: '', deviceSn: '', depositPaid: ['全部'], salesAccount: '',
      companyCommander: '', battalionCommander: '', createDateStart: '', createDateEnd: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.region && !item.region.includes(filters.region)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.deviceType.length > 0 && !filters.deviceType.includes('全部') && !filters.deviceType.includes(item.deviceType)) return false;
      if (filters.qrCardId && !item.qrCardId.includes(filters.qrCardId)) return false;
      if (filters.deviceSn && !item.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.depositPaid.length > 0 && !filters.depositPaid.includes('全部') && !filters.depositPaid.includes(item.depositPaid)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.companyCommander && !item.companyCommander.includes(filters.companyCommander)) return false;
      if (filters.battalionCommander && !item.battalionCommander.includes(filters.battalionCommander)) return false;

      const channelFilter = filters.channel;
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.createDateStart && item.createTime < filters.createDateStart) return false;
      if (filters.createDateEnd && item.createTime > filters.createDateEnd + ' 23:59:59') return false;
      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const stats = [
    { label: '锁客商户总数', value: MOCK_DATA.length, color: 'text-blue-600' },
    { label: '正常商户', value: MOCK_DATA.filter(m => m.merchantStatus === '正常').length, color: 'text-green-600' },
    { label: '已清除商户', value: MOCK_DATA.filter(m => m.merchantStatus === '已清除').length, color: 'text-red-600' },
    { label: '企业类商户数', value: MOCK_DATA.filter(m => m.merchantType === '企业').length, color: 'text-purple-600' },
    { label: '个体类商户', value: MOCK_DATA.filter(m => m.merchantType === '个体').length, color: 'text-orange-600' },
    { label: '个人类商户', value: MOCK_DATA.filter(m => m.merchantType === '个人').length, color: 'text-teal-600' },
    { label: '未提交商户', value: MOCK_DATA.filter(m => m.auditStatus === '未提交').length, color: 'text-gray-500' },
    { label: '待签约商户', value: MOCK_DATA.filter(m => m.auditStatus === '待签约').length, color: 'text-yellow-600' },
    { label: '预检驳回商户', value: MOCK_DATA.filter(m => m.auditStatus === '预检驳回').length, color: 'text-pink-600' },
    { label: '终审驳回商户', value: MOCK_DATA.filter(m => m.auditStatus === '终审驳回').length, color: 'text-rose-700' },
  ];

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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1">
              <MultiSelect options={CHANNEL_OPTIONS} value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <div className="flex-1">
              <MultiSelect options={DEVICE_TYPE_OPTIONS} value={filters.deviceType}
                onChange={(values) => handleMultiFilterChange('deviceType', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">码牌ID:</label>
            <input type="text" placeholder="请输入" value={filters.qrCardId}
              onChange={(e) => handleFilterChange('qrCardId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备SN:</label>
            <input type="text" placeholder="请输入" value={filters.deviceSn}
              onChange={(e) => handleFilterChange('deviceSn', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">押金是否缴纳:</label>
            <div className="flex-1">
              <MultiSelect options={DEPOSIT_PAID_OPTIONS} value={filters.depositPaid}
                onChange={(values) => handleMultiFilterChange('depositPaid', values)} />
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属区域:</label>
            <input type="text" placeholder="请输入" value={filters.region}
              onChange={(e) => handleFilterChange('region', e.target.value)}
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">创建时间:</label>
            <div className="flex-1">
              <DateRangePicker
                startDate={filters.createDateStart}
                endDate={filters.createDateEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, createDateStart: start, createDateEnd: end }));
                }}
              />
            </div>
          </div>
          <div className="lg:col-span-4 flex items-center justify-between px-6">
            <div className="flex items-center space-x-3">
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
            <div className="flex items-center gap-2">
              <RuleInfoModal title="锁客数据统计表规则说明" rules={[
                '锁客数据统计表展示已报名的商户信息，重点追踪商户审核状态。',
                '【统计规则说明】',
                '锁客商户总数 = 所有已报名锁客的商户总数量。',
                '正常商户 = 商户状态为"正常"的商户数量。',
                '已清除商户 = 商户状态为"已清除"的商户数量。',
                '企业类/个体类/个人类商户数 = 按商户营业执照类型分类统计。',
                '未提交商户 = 报名后尚未提交审核资料的商户数量。',
                '待签约商户 = 审核通过后待完成签约的商户数量。',
                '预检驳回商户 = 初审预检未通过被驳回的商户数量。',
                '终审驳回商户 = 最终审核未通过被驳回的商户数量。',
                '可按商户名称、聚合商户号、所属通道、所属团队等条件精确筛选。',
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
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">创建时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户审核状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户所属区域</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属通道</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">码牌ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">押金是否缴纳</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">报名银行活动名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">法人姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">法人手机号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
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
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.createTime}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantStatus === '正常' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{item.merchantStatus}</span>
                </td>
                <td className="px-4 py-2.5">{item.merchantType}</td>
                <td className="px-4 py-2.5">{item.auditStatus}</td>
                <td className="px-4 py-2.5">{item.region}</td>
                <td className="px-4 py-2.5">{item.channel}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.qrCardId}</td>
                <td className="px-4 py-2.5">{item.deviceSn}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.depositPaid === '是' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {item.depositPaid}
                  </span>
                </td>
                <td className="px-4 py-2.5">{item.bankActivity}</td>
                <td className="px-4 py-2.5">{item.legalPerson}</td>
                <td className="px-4 py-2.5">{item.legalPhone}</td>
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
