import React, { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { Search, Download, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';

interface DeviceActivation {
  id: string; openTime: string; deviceType: string; codeId: string; deviceSn: string;
  channel: string; aggregatedMerchantId: string; thirdPartyMerchantId: string;
  merchantName: string; operatingName: string; merchantStatus: string;
  salesAccount: string; salesPerson: string; companyCommander: string;
  battalionCommander: string; regimentCommander: string; teamName: string;
  serviceFeePaid: string; scanActivated: string; scanActivationTime: string;
  touchActivated: string; touchActivationTime: string;
}

const MOCK_DATA: DeviceActivation[] = Array.from({ length: 60 }, (_, i) => {
  const scanActivated = i % 3 !== 0;
  const touchActivated = i % 5 === 0;
  const deviceTypes = ['华智融云音响', '碰一下云音箱', '扫码王', '码牌'];
  return {
    id: String(i + 1), openTime: `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 10:00:00`,
    deviceType: deviceTypes[i % 4], codeId: `CODE${String(3000 + i)}`, deviceSn: `SN${String(100000 + i)}`,
    channel: ['易生', '乐刷', '富友', '银盛', '国通', '国通-GY', '中投', '拉卡拉', '华夏自收单-GT'][i % 9],
    aggregatedMerchantId: `AGG${String(3000 + i)}`, thirdPartyMerchantId: `TP${String(800100000 + i)}`,
    merchantName: `激活商户${i + 1}`, operatingName: `经营名称${i + 1}`,
    merchantStatus: i % 5 === 4 ? '已清除' : '正常',
    salesAccount: `sales_${i + 1}`, salesPerson: `业务员${i + 1}`,
    companyCommander: `连长${Math.floor(i / 10) + 1}`, battalionCommander: `营长${Math.floor(i / 15) + 1}`,
    regimentCommander: `团长${Math.floor(i / 20) + 1}`, teamName: `团队${String(Math.floor(i / 6) + 1)}`,
    serviceFeePaid: i % 4 === 0 ? '否' : '是',
    scanActivated: scanActivated ? '是' : '否',
    scanActivationTime: scanActivated ? `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 11:30:00` : '',
    touchActivated: touchActivated ? '是' : '否',
    touchActivationTime: touchActivated ? `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 14:00:00` : '',
  };
});

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '易生', label: '易生' }, { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' }, { value: '银盛', label: '银盛' }, { value: '国通', label: '国通' },
  { value: '中投', label: '中投' }, { value: '拉卡拉', label: '拉卡拉' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
  { value: '国通-GY', label: '国通-GY' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '华智融云音响', label: '华智融云音响' },
  { value: '碰一下云音箱', label: '碰一下云音箱' }, { value: '扫码王', label: '扫码王' },
  { value: '码牌', label: '码牌' },
];

const YES_NO_FILTER = [
  { value: '全部', label: '全部' }, { value: '是', label: '是' }, { value: '否', label: '否' },
];

const STATUS_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '正常', label: '正常' }, { value: '已清除', label: '已清除' },
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function DeviceActivationData() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    channel: ['全部'], merchantStatus: '全部', deviceType: ['全部'],
    codeId: '', deviceSn: '', teamName: ['全部'], salesAccount: '',
    salesPerson: '', companyCommander: '', battalionCommander: '',
    merchantName: '', operatingName: '',
    aggregatedMerchantId: '', thirdPartyMerchantId: '',
    openDateStart: '', openDateEnd: '',
    scanActivated: '全部', touchActivated: '全部',
    scanDateStart: '', scanDateEnd: '',
    touchDateStart: '', touchDateEnd: '',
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
      channel: ['全部'], merchantStatus: '全部', deviceType: ['全部'],
      codeId: '', deviceSn: '', teamName: ['全部'], salesAccount: '',
      salesPerson: '', companyCommander: '', battalionCommander: '',
      merchantName: '', operatingName: '',
      aggregatedMerchantId: '', thirdPartyMerchantId: '',
      openDateStart: '', openDateEnd: '',
      scanActivated: '全部', touchActivated: '全部',
      scanDateStart: '', scanDateEnd: '',
      touchDateStart: '', touchDateEnd: '',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.codeId && !item.codeId.includes(filters.codeId)) return false;
      if (filters.deviceSn && !item.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.salesPerson && !item.salesPerson.includes(filters.salesPerson)) return false;
      if (filters.companyCommander && !item.companyCommander.includes(filters.companyCommander)) return false;
      if (filters.battalionCommander && !item.battalionCommander.includes(filters.battalionCommander)) return false;
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName) && !item.operatingName.includes(filters.merchantName)) return false;
      if (filters.operatingName && !item.operatingName.includes(filters.operatingName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId) && !item.thirdPartyMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.thirdPartyMerchantId && !item.thirdPartyMerchantId.includes(filters.thirdPartyMerchantId)) return false;

      const channelFilter = filters.channel;
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }
      const typeFilter = filters.deviceType;
      if (typeFilter.length > 0 && !typeFilter.includes('全部')) {
        if (!typeFilter.includes(item.deviceType)) return false;
      }
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.scanActivated !== '全部' && item.scanActivated !== filters.scanActivated) return false;
      if (filters.touchActivated !== '全部' && item.touchActivated !== filters.touchActivated) return false;

      if (filters.openDateStart && item.openTime < filters.openDateStart) return false;
      if (filters.openDateEnd && item.openTime > filters.openDateEnd + ' 23:59:59') return false;
      if (filters.scanDateStart && item.scanActivationTime && item.scanActivationTime < filters.scanDateStart) return false;
      if (filters.scanDateEnd && item.scanActivationTime && item.scanActivationTime > filters.scanDateEnd + ' 23:59:59') return false;
      if (filters.touchDateStart && item.touchActivationTime && item.touchActivationTime < filters.touchDateStart) return false;
      if (filters.touchDateEnd && item.touchActivationTime && item.touchActivationTime > filters.touchDateEnd + ' 23:59:59') return false;
      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const handleExport = useCallback(() => {
    const headers = [
      '序号', '设备开通时间', '设备类型', '码牌ID', '设备SN', '所属通道',
      '聚合商户号', '三方商户号', '商户名称', '经营名称', '商户状态',
      '所属业务员账号', '所属业务员姓名', '所属连长姓名', '所属营长姓名', '所属团长姓名',
      '所属团队名称', '是否缴纳服务费', '是否扫激活', '扫激活时间', '是否碰激活', '碰激活时间',
    ];
    const wsData = [
      headers,
      ...filteredData.map((item) => [
        item.id, item.openTime, item.deviceType, item.codeId, item.deviceSn, item.channel,
        item.aggregatedMerchantId, item.thirdPartyMerchantId, item.merchantName, item.operatingName,
        item.merchantStatus, item.salesAccount, item.salesPerson, item.companyCommander,
        item.battalionCommander, item.regimentCommander, item.teamName, item.serviceFeePaid,
        item.scanActivated, item.scanActivationTime || '-', item.touchActivated, item.touchActivationTime || '-',
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '团队设备激活数据');
    XLSX.writeFile(wb, '团队设备激活数据.xlsx');
  }, [filteredData]);

  return (
    <div className="space-y-4">
      {/* 筛选/操作栏 */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备类型:</label>
            <div className="flex-1">
              <MultiSelect options={DEVICE_TYPE_OPTIONS} value={filters.deviceType}
                onChange={(values) => handleMultiFilterChange('deviceType', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称/经营名称:</label>
            <input type="text" placeholder="请输入" value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">聚合商户号/三方商户号:</label>
            <input type="text" placeholder="请输入" value={filters.aggregatedMerchantId}
              onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">码牌ID:</label>
            <input type="text" placeholder="请输入" value={filters.codeId}
              onChange={(e) => handleFilterChange('codeId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备SN:</label>
            <input type="text" placeholder="请输入" value={filters.deviceSn}
              onChange={(e) => handleFilterChange('deviceSn', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">设备开通时间:</label>
            <div className="flex-1">
              <DateRangePicker startDate={filters.openDateStart} endDate={filters.openDateEnd}
                onChange={(start, end) => setFilters(prev => ({ ...prev, openDateStart: start, openDateEnd: end }))} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否扫激活:</label>
            <select value={filters.scanActivated}
              onChange={(e) => handleFilterChange('scanActivated', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_FILTER.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否碰激活:</label>
            <select value={filters.touchActivated}
              onChange={(e) => handleFilterChange('touchActivated', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_FILTER.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">扫激活时间:</label>
            <div className="flex-1">
              <DateRangePicker startDate={filters.scanDateStart} endDate={filters.scanDateEnd}
                onChange={(start, end) => setFilters(prev => ({ ...prev, scanDateStart: start, scanDateEnd: end }))} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">碰激活时间:</label>
            <div className="flex-1">
              <DateRangePicker startDate={filters.touchDateStart} endDate={filters.touchDateEnd}
                onChange={(start, end) => setFilters(prev => ({ ...prev, touchDateStart: start, touchDateEnd: end }))} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属业务员账号:</label>
            <input type="text" placeholder="请输入" value={filters.salesAccount}
              onChange={(e) => handleFilterChange('salesAccount', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect options={TEAM_OPTIONS} value={filters.teamName} searchable
                onChange={(values) => handleMultiFilterChange('teamName', values)} />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属营长:</label>
            <input type="text" placeholder="请输入账号/姓名" value={filters.battalionCommander}
              onChange={(e) => handleFilterChange('battalionCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属连长:</label>
            <input type="text" placeholder="请输入账号/姓名" value={filters.companyCommander}
              onChange={(e) => handleFilterChange('companyCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属业务员:</label>
            <input type="text" placeholder="请输入账号/姓名" value={filters.salesPerson}
              onChange={(e) => handleFilterChange('salesPerson', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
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
              <RuleInfoModal title="团队设备激活数据规则说明" rules={[
                '团队设备激活数据展示团队下所有设备的激活情况，包括设备开通时间、设备类型、激活状态等。',
                '设备开通时间指设备首次开通使用的时间。',
                '扫激活/碰激活表示设备通过扫码或触碰方式完成激活。',
                '可筛选所属通道、设备类型、开通时间范围、是否激活等条件。',
                '数据支持按团队和业务员维度进行筛选查看。',
              ]} />
              <button onClick={handleExport} className="flex items-center gap-1 px-3 py-1.5 text-sm text-white bg-primary-500 rounded-lg hover:bg-primary-600">
                <Download className="w-4 h-4" />
                导出 Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">序号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备开通时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备类型</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">码牌ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属通道</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">三方商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">经营名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属连长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属营长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否缴纳服务费</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否扫激活</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">扫激活时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否碰激活</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">碰激活时间</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.openTime}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.codeId}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{item.deviceSn}</td>
                <td className="px-4 py-2.5">{item.channel}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5">{item.thirdPartyMerchantId}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.operatingName}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.merchantStatus === '正常' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{item.merchantStatus}</span>
                </td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.companyCommander}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.regimentCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5">{item.serviceFeePaid}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.scanActivated === '是' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-500'}`}>{item.scanActivated}</span>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.scanActivationTime || '-'}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.touchActivated === '是' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50 text-gray-500'}`}>{item.touchActivated}</span>
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.touchActivationTime || '-'}</td>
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
