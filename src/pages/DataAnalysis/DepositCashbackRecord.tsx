import React, { useState, useMemo, useCallback } from 'react';
import { Search, Download, RefreshCw } from 'lucide-react';
import * as XLSX from 'xlsx';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import RuleInfoModal from '../../components/ui/RuleInfoModal';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';

interface DepositCashback {
  id: string; openTime: string; deviceType: string; codeId: string; deviceSn: string;
  channel: string; aggregatedMerchantId: string; thirdPartyMerchantId: string;
  merchantName: string; operatingName: string; merchantAbbr: string; legalPhone: string;
  depositAmount: number; salesAccount: string; salesPerson: string;
  companyCommander: string; battalionCommander: string; regimentCommander: string;
  teamName: string; monthlyAmounts: string; monthlyPassed: string;
  reachedStandard: string; appliedWithdrawal: string; withdrawn: string; taskStatus: string;
}

const MOCK_DATA: DepositCashback[] = Array.from({ length: 40 }, (_, i) => {
  const allPassed = i % 5 === 0; const someFailed = i % 7 === 0;
  const amounts = Array.from({ length: 8 }, (_, m) => {
    if (allPassed) return 12000 + Math.floor(Math.random() * 8000);
    if (someFailed && m >= 3) return 5000 + Math.floor(Math.random() * 4000);
    return 12000 + Math.floor(Math.random() * 8000);
  });
  const passedFlags = amounts.map((a) => (a >= 10000 ? '是' : '否'));
  const deviceTypes = ['华智融云音箱MDP810', '碰一下云音箱Alihzrpyx', '扫码王MP0003', '纯码牌MP001'];
  const getStatus = (): string => { if (i % 5 === 4) return '未开始'; if (allPassed) return '已完成'; if (someFailed) return '已终止'; return '进行中'; };
  return {
    id: String(i + 1), openTime: `2026-0${(i % 6) + 1}-${String((i % 28) + 1).padStart(2, '0')} 10:00:00`,
    deviceType: deviceTypes[i % 4], codeId: `CODE${String(5000 + i)}`, deviceSn: `SN${String(300000 + i)}`,
    channel: ['易生', '乐刷', '富友', '银盛', '国通', '中投', '拉卡拉', '华夏自收单-GT'][i % 8],
    aggregatedMerchantId: `AGG${String(5000 + i)}`, thirdPartyMerchantId: `TP${String(800200000 + i)}`,
    merchantName: `返现商户${i + 1}`, operatingName: `经营名称${i + 1}`, merchantAbbr: `M${i + 1}`,
    legalPhone: `139${String(30000000 + i).padStart(8, '0')}`, depositAmount: [299, 399, 499, 0][i % 4],
    salesAccount: `sales_${i + 1}`, salesPerson: `业务员${i + 1}`,
    companyCommander: `分公司${Math.floor(i / 10) + 1}`, battalionCommander: `运营中心${Math.floor(i / 15) + 1}`,
    regimentCommander: `团长${Math.floor(i / 20) + 1}`, teamName: `团队${String(Math.floor(i / 5) + 1)}`,
    monthlyAmounts: amounts.join(','), monthlyPassed: passedFlags.join(','),
    reachedStandard: passedFlags.every((f) => f === '是') ? '是' : '否',
    appliedWithdrawal: allPassed && i % 2 === 0 ? '是' : '否',
    withdrawn: allPassed && i % 2 === 0 && i % 10 === 0 ? '是' : '否', taskStatus: getStatus(),
  };
});

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '易生', label: '易生' }, { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' }, { value: '银盛', label: '银盛' }, { value: '国通', label: '国通' },
  { value: '中投', label: '中投' }, { value: '拉卡拉', label: '拉卡拉' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

const DEVICE_TYPE_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '华智融云音箱MDP810', label: '华智融云音箱MDP810' },
  { value: '碰一下云音箱', label: '碰一下云音箱' }, { value: '扫码王', label: '扫码王' }, { value: '码牌', label: '码牌' },
];

const TASK_STATUS_OPTIONS = [
  { value: '全部', label: '全部' }, { value: '未开始', label: '未开始' },
  { value: '进行中', label: '进行中' },
  { value: '已完成', label: '已完成' }, { value: '已终止', label: '已终止' },
];

const YES_NO_FILTER = [
  { value: '全部', label: '全部' }, { value: '是', label: '是' }, { value: '否', label: '否' },
];

const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_DATA.map(d => d.teamName))].map(t => ({ value: t, label: t })),
];

export default function DepositCashbackRecord() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [filters, setFilters] = useState({
    channel: ['全部'], deviceCategory: ['全部'], deviceType: ['全部'], codeId: '', deviceSn: '',
    teamName: ['全部'], merchantName: '', aggregatedMerchantId: '', salesAccount: '',
    salesPerson: '', companyCommander: '', battalionCommander: '',
    openDateStart: '', openDateEnd: '',
    reachedStandard: '全部', appliedWithdrawal: '全部', withdrawn: '全部', taskStatus: ['全部'],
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
      channel: ['全部'], deviceCategory: ['全部'], deviceType: ['全部'], codeId: '', deviceSn: '',
      teamName: ['全部'], merchantName: '', aggregatedMerchantId: '', salesAccount: '',
      salesPerson: '', companyCommander: '', battalionCommander: '',
      openDateStart: '', openDateEnd: '',
      reachedStandard: '全部', appliedWithdrawal: '全部', withdrawn: '全部', taskStatus: ['全部'],
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return MOCK_DATA.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.codeId && !item.codeId.includes(filters.codeId)) return false;
      if (filters.deviceSn && !item.deviceSn.includes(filters.deviceSn)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName)) return false;
      if (filters.salesAccount && !item.salesAccount.includes(filters.salesAccount)) return false;
      if (filters.salesPerson && !item.salesPerson.includes(filters.salesPerson)) return false;
      if (filters.companyCommander && !item.companyCommander.includes(filters.companyCommander)) return false;
      if (filters.battalionCommander && !item.battalionCommander.includes(filters.battalionCommander)) return false;

      const channelFilter = filters.channel;
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }
      const typeFilter = filters.deviceType;
      if (typeFilter.length > 0 && !typeFilter.includes('全部')) {
        if (!typeFilter.includes(item.deviceType)) return false;
      }
      const categoryFilter = filters.deviceCategory;
      if (categoryFilter.length > 0 && !categoryFilter.includes('全部')) {
        if (!categoryFilter.includes(getDeviceCategory(item.deviceType))) return false;
      }
      const taskFilter = filters.taskStatus;
      if (taskFilter.length > 0 && !taskFilter.includes('全部')) {
        if (!taskFilter.includes(item.taskStatus)) return false;
      }

      if (filters.reachedStandard !== '全部' && item.reachedStandard !== filters.reachedStandard) return false;
      if (filters.appliedWithdrawal !== '全部' && item.appliedWithdrawal !== filters.appliedWithdrawal) return false;
      if (filters.withdrawn !== '全部' && item.withdrawn !== filters.withdrawn) return false;

      if (filters.openDateStart && item.openTime < filters.openDateStart) return false;
      if (filters.openDateEnd && item.openTime > filters.openDateEnd + ' 23:59:59') return false;
      return true;
    });
  }, [filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  const statusColors: Record<string, string> = {
    '未开始': 'bg-gray-100 text-gray-500', '进行中': 'bg-blue-50 text-blue-700', '已完成': 'bg-green-50 text-green-700', '已终止': 'bg-red-50 text-red-700',
  };

  const getTaskDescription = (status: string): string => {
    switch (status) {
      case '已完成': return '商户已完成考核';
      case '已终止': return '商户解绑设备';
      default: return '-';
    }
  };

  const handleExport = useCallback(() => {
    const headers = ['序号', '设备开通时间', '产品子类', '产品名称', '码牌ID', '设备SN', '所属通道',
      '聚合商户号', '三方商户号', '商户名称', '经营名称', '商户简称', '法人手机号',
      '押金金额', '所属业务员账号', '所属业务员姓名',
      '所属分公司', '所属运营中心', '所属团长姓名', '所属团队名称',
      '每月交易金额', '每月是否达标', '是否达到返现标准', '是否申请提现', '是否已提现',
      '任务状态', '任务说明'];
    const wsData = [headers];
    filteredData.forEach(item => {
      wsData.push([
        item.id, item.openTime, getDeviceCategory(item.deviceType), item.deviceType, item.codeId, item.deviceSn, item.channel,
        item.aggregatedMerchantId, item.thirdPartyMerchantId, item.merchantName, item.operatingName,
        item.merchantAbbr, item.legalPhone, item.depositAmount,
        item.salesAccount, item.salesPerson, item.companyCommander, item.battalionCommander,
        item.regimentCommander, item.teamName,
        item.monthlyAmounts, item.monthlyPassed, item.reachedStandard, item.appliedWithdrawal, item.withdrawn,
        item.taskStatus, getTaskDescription(item.taskStatus),
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商户达标返现统计');
    XLSX.writeFile(wb, '商户达标返现统计.xlsx');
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">产品子类:</label>
            <div className="flex-1">
              <MultiSelect options={DEVICE_CATEGORY_MULTI_OPTIONS} value={filters.deviceCategory}
                onChange={(values) => { handleMultiFilterChange('deviceCategory', values); handleMultiFilterChange('deviceType', ['全部']); }} placeholder="全部" />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">产品名称:</label>
            <div className="flex-1">
              <MultiSelect options={DEVICE_TYPE_OPTIONS.filter((o) => o.value === '全部' || filters.deviceCategory.length === 0 || filters.deviceCategory.includes('全部') || filters.deviceCategory.includes(getDeviceCategory(o.value)))} value={filters.deviceType}
                onChange={(values) => handleMultiFilterChange('deviceType', values)} />
            </div>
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input type="text" placeholder="请输入" value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否达到返现标准:</label>
            <select value={filters.reachedStandard}
              onChange={(e) => handleFilterChange('reachedStandard', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_FILTER.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">聚合商户号:</label>
            <input type="text" placeholder="请输入" value={filters.aggregatedMerchantId}
              onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否申请提现:</label>
            <select value={filters.appliedWithdrawal}
              onChange={(e) => handleFilterChange('appliedWithdrawal', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_FILTER.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">是否已提现:</label>
            <select value={filters.withdrawn}
              onChange={(e) => handleFilterChange('withdrawn', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white">
              {YES_NO_FILTER.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">任务状态:</label>
            <div className="flex-1">
              <MultiSelect options={TASK_STATUS_OPTIONS} value={filters.taskStatus}
                onChange={(values) => handleMultiFilterChange('taskStatus', values)} />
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
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属运营中心:</label>
            <input type="text" placeholder="请输入账号/姓名" value={filters.battalionCommander}
              onChange={(e) => handleFilterChange('battalionCommander', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500" />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属分公司:</label>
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
          <div className="lg:col-span-4 flex items-center justify-end">
            <div className="flex items-center gap-2">
              <RuleInfoModal title="商户达标返现统计规则说明" rules={[
                '商户达标返现统计展示商户缴纳押金后，设备在8个月内的交易达标情况。',
                '任务状态分为：未开始、进行中、已完成、已终止。',
                '每月交易金额需达到1万元才算当月达标，连续达标8个月可获得押金返现。',
                '设备开通时间指设备首次开通使用的时间，用于确定考核起始月。',
                '达到返现标准的商户可申请提现，提现状态包含已提现、已申请、未申请。',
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
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">产品子类</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">产品名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">码牌ID</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">设备SN</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属通道</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">聚合商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">三方商户号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">经营名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">商户简称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">法人手机号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">押金金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员账号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属业务员姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属分公司</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属运营中心</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团长姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">所属团队名称</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">每月交易金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">每月是否达标</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否达到返现标准</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否申请提现</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">是否已提现</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">任务状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">任务说明</th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.map((item) => (
              <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                <td className="px-4 py-2.5 text-gray-500">{item.id}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{item.openTime}</td>
                <td className="px-4 py-2.5">{getDeviceCategory(item.deviceType) || '—'}</td>
                <td className="px-4 py-2.5">{item.deviceType}</td>
                <td className="px-4 py-2.5">{item.codeId}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{item.deviceSn}</td>
                <td className="px-4 py-2.5">{item.channel}</td>
                <td className="px-4 py-2.5">{item.aggregatedMerchantId}</td>
                <td className="px-4 py-2.5">{item.thirdPartyMerchantId}</td>
                <td className="px-4 py-2.5 font-medium">{item.merchantName}</td>
                <td className="px-4 py-2.5">{item.operatingName}</td>
                <td className="px-4 py-2.5">{item.merchantAbbr}</td>
                <td className="px-4 py-2.5">{item.legalPhone}</td>
                <td className="px-4 py-2.5">¥{item.depositAmount}</td>
                <td className="px-4 py-2.5">{item.salesAccount}</td>
                <td className="px-4 py-2.5">{item.salesPerson}</td>
                <td className="px-4 py-2.5">{item.companyCommander}</td>
                <td className="px-4 py-2.5">{item.battalionCommander}</td>
                <td className="px-4 py-2.5">{item.regimentCommander}</td>
                <td className="px-4 py-2.5">{item.teamName}</td>
                <td className="px-4 py-2.5 text-xs text-gray-600">
                  <div className="w-[170px] break-all leading-5">{item.monthlyAmounts.replace(/,/g, ', ')}</div>
                </td>
                <td className="px-4 py-2.5 text-xs text-gray-600">
                  <div className="w-[90px] break-all leading-5">{item.monthlyPassed.replace(/,/g, ', ')}</div>
                </td>
                <td className="px-4 py-2.5"><span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.reachedStandard === '是' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>{item.reachedStandard}</span></td>
                <td className="px-4 py-2.5">{item.appliedWithdrawal}</td>
                <td className="px-4 py-2.5"><span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${item.withdrawn === '是' ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-600'}`}>{item.withdrawn}</span></td>
                <td className="px-4 py-2.5"><span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${statusColors[item.taskStatus] || 'bg-gray-50 text-gray-600'}`}>{item.taskStatus}</span></td>
                <td className="px-4 py-2.5 text-gray-500">{getTaskDescription(item.taskStatus)}</td>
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
