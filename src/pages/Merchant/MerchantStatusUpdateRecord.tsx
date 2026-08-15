import React, { useState, useMemo } from 'react';
import { Search, Download, RefreshCw, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';

// =============== 1. MODEL DEFINITIONS ===============
export interface StatusUpdateRecord {
  id: string;
  merchantName: string;
  operatingName: string;
  merchantNature: string; // 商户性质
  contactPerson: string;
  contactPhone: string;
  aggregatedMerchantId: string; // 聚合商户号
  deviceType: string;
  qrCodeId: string; // 码牌Id
  channel: string; // 所属通道
  operationType: string; // 操作类型
  operator: string; // 操作人
  operationTime: string; // 操作时间
}

const MOCK_RECORDS: StatusUpdateRecord[] = [
  {
    id: '1',
    merchantName: '美味佳快餐店',
    operatingName: '美味佳中式简餐',
    merchantNature: '个体户',
    contactPerson: '张建国',
    contactPhone: '13912345678',
    aggregatedMerchantId: '900100201',
    deviceType: '碰一下云音箱',
    qrCodeId: 'QR778891',
    channel: '平安自收单',
    operationType: '关闭商户交易',
    operator: 'admin',
    operationTime: '2026-06-12 10:15:22'
  },
  {
    id: '2',
    merchantName: '世纪华联超市(中山店)',
    operatingName: '世纪华联便利超市',
    merchantNature: '企业',
    contactPerson: '李梅',
    contactPhone: '15800001234',
    aggregatedMerchantId: '900100202',
    deviceType: '扫码王',
    qrCodeId: 'QR223344',
    channel: '易生',
    operationType: '恢复商户交易',
    operator: '张经理',
    operationTime: '2026-06-11 14:32:00'
  },
  {
    id: '3',
    merchantName: '天天鲜果园',
    operatingName: '天天鲜果切',
    merchantNature: '个体户',
    contactPerson: '王小二',
    contactPhone: '18677890123',
    aggregatedMerchantId: '900100203',
    deviceType: '华智融音响',
    qrCodeId: 'QR990011',
    channel: '富友',
    operationType: '关闭商户交易',
    operator: 'system_cron',
    operationTime: '2026-06-10 09:12:11'
  },
  {
    id: '4',
    merchantName: '星光时尚服饰有限公司',
    operatingName: '星光精品男装',
    merchantNature: '企业',
    contactPerson: '陈星宇',
    contactPhone: '13388889999',
    aggregatedMerchantId: '900100204',
    deviceType: '纯码牌',
    qrCodeId: 'QR554433',
    channel: '银盛',
    operationType: '恢复商户交易',
    operator: 'admin',
    operationTime: '2026-06-09 17:45:30'
  },
  {
    id: '5',
    merchantName: '康复大药房',
    operatingName: '康复连锁大药房',
    merchantNature: '企业',
    contactPerson: '赵一平',
    contactPhone: '13566778899',
    aggregatedMerchantId: '900100205',
    deviceType: '碰一下云音箱',
    qrCodeId: 'QR121234',
    channel: '乐刷',
    operationType: '关闭商户交易',
    operator: '李审核员',
    operationTime: '2026-06-08 11:30:15'
  },
  {
    id: '6',
    merchantName: '香格里拉咖啡厅',
    operatingName: '香格里拉下午茶',
    merchantNature: '个体户',
    contactPerson: '孙静',
    contactPhone: '15011223344',
    aggregatedMerchantId: '900100206',
    deviceType: '碰一下云音箱',
    qrCodeId: 'QR112299',
    channel: '平安自收单',
    operationType: '恢复商户交易',
    operator: 'admin',
    operationTime: '2026-06-07 16:55:00'
  },
  {
    id: '7',
    merchantName: '金利源五金店',
    operatingName: '金利源装饰材料',
    merchantNature: '个体户',
    contactPerson: '刘金山',
    contactPhone: '13144556677',
    aggregatedMerchantId: '900100207',
    deviceType: '非标终端',
    qrCodeId: 'QR881144',
    channel: '国通',
    operationType: '关闭商户交易',
    operator: '张经理',
    operationTime: '2026-06-06 10:05:12'
  },
  {
    id: '8',
    merchantName: '鲜味火锅城',
    operatingName: '鲜味潮汕牛肉火锅',
    merchantNature: '企业',
    contactPerson: '陈大海',
    contactPhone: '13912340001',
    aggregatedMerchantId: '900100301',
    deviceType: '碰一下云音箱',
    qrCodeId: 'QR667788',
    channel: '平安自收单',
    operationType: 'D0开通申请',
    operator: '业务员-小王',
    operationTime: '2026-08-10 09:15:00'
  },
  {
    id: '9',
    merchantName: '潮流服饰广场',
    operatingName: '潮流时尚男装馆',
    merchantNature: '企业',
    contactPerson: '林美丽',
    contactPhone: '13600112233',
    aggregatedMerchantId: '900100302',
    deviceType: '扫码王',
    qrCodeId: 'QR998877',
    channel: '银盛',
    operationType: 'D0开通审核通过',
    operator: '审核员-李主管',
    operationTime: '2026-08-09 14:20:30'
  },
  {
    id: '11',
    merchantName: '老街面馆',
    operatingName: '老街坊手工牛肉面',
    merchantNature: '个体户',
    contactPerson: '老马',
    contactPhone: '13800009999',
    aggregatedMerchantId: '900100304',
    deviceType: '纯码牌',
    qrCodeId: 'QR445566',
    channel: '乐刷',
    operationType: 'D0开通驳回',
    operator: '审核员-张经理',
    operationTime: '2026-08-07 11:30:00'
  },
  {
    id: '12',
    merchantName: '阳光药店(朝阳分店)',
    operatingName: '阳光连锁药房',
    merchantNature: '企业',
    contactPerson: '吴药师',
    contactPhone: '13566778899',
    aggregatedMerchantId: '900100305',
    deviceType: '碰一下云音箱',
    qrCodeId: 'QR778899',
    channel: '富友',
    operationType: 'D0开通申请',
    operator: '业务员-小赵',
    operationTime: '2026-08-06 10:00:00'
  },
  {
    id: '13',
    merchantName: '咖啡厅时光',
    operatingName: '慢时光咖啡馆',
    merchantNature: '个体户',
    contactPerson: '刘经理',
    contactPhone: '13122334455',
    aggregatedMerchantId: '900100306',
    deviceType: '非标终端',
    qrCodeId: 'QR119900',
    channel: '兴业自收单',
    operationType: 'D0开通审核通过',
    operator: '审核员-陈总监',
    operationTime: '2026-08-05 15:20:00'
  },
  {
    id: '15',
    merchantName: '美食一条街',
    operatingName: '美食街特色小吃',
    merchantNature: '企业',
    contactPerson: '黄总',
    contactPhone: '13388990011',
    aggregatedMerchantId: '900100308',
    deviceType: '华智融音响',
    qrCodeId: 'QR556677',
    channel: '拉卡拉',
    operationType: 'D0开通驳回',
    operator: '审核员-王主管',
    operationTime: '2026-08-03 14:10:00'
  },
  {
    id: '16',
    merchantName: '老北京炸酱面',
    operatingName: '老北京炸酱面(王府井店)',
    merchantNature: '个体户',
    contactPerson: '李师傅',
    contactPhone: '13612345678',
    aggregatedMerchantId: '900100309',
    deviceType: '纯码牌',
    qrCodeId: 'QR110022',
    channel: '易生',
    operationType: '清除商户',
    operator: '管理员-张总',
    operationTime: '2026-08-02 10:30:00'
  },
  {
    id: '17',
    merchantName: '潮流前线服装店',
    operatingName: '潮流前线时尚女装',
    merchantNature: '个体户',
    contactPerson: '陈老板',
    contactPhone: '13788990011',
    aggregatedMerchantId: '900100310',
    deviceType: '非标终端',
    qrCodeId: 'QR334455',
    channel: '乐刷',
    operationType: '清除商户',
    operator: '管理员-李总监',
    operationTime: '2026-08-01 15:45:20'
  }
];

const NATURE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '个体户', label: '个体户' },
  { value: '企业', label: '企业' }
];

const OPERATION_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '关闭商户交易', label: '关闭商户交易' },
  { value: '恢复商户交易', label: '恢复商户交易' },
  { value: 'D0开通申请', label: 'D0开通申请' },
  { value: 'D0开通审核通过', label: 'D0开通审核通过' },
  { value: 'D0开通驳回', label: 'D0开通驳回' },
  { value: 'D0开通完成', label: 'D0开通完成' },
  { value: '清除商户', label: '清除商户' }
];

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' },
  { value: '国通', label: '国通' },
  { value: '中投', label: '中投' },
  { value: '兴业自收单', label: '兴业自收单' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '平安自收单', label: '平安自收单' },
];

// =============== 2. VIEWMODEL LAYER ===============
// Encapsulates the UI states and query filtering logic (MVVM architecture)
function useStatusUpdateRecordViewModel() {
  const [filters, setFilters] = useState({
    merchantName: '',
    operatingName: '',
    aggregatedMerchantId: '',
    merchantNature: '全部',
    channel: ['全部'],
    operationType: '全部',
    operationDateStart: '',
    operationDateEnd: ''
  });

  const [appliedFilters, setAppliedFilters] = useState({ ...filters });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset filters
  const handleReset = () => {
    const defaultFilters = {
      merchantName: '',
      operatingName: '',
      aggregatedMerchantId: '',
      merchantNature: '全部',
      channel: ['全部'],
      operationType: '全部',
      operationDateStart: '',
      operationDateEnd: ''
    };
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setCurrentPage(1);
  };

  // Perform search / Filter
  const handleSearch = () => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
  };

  // Channel selections handling
  const handleChannelChange = (values: string[]) => {
    let newValues = values;
    const lastValue = values[values.length - 1];
    
    if (lastValue === '全部') {
      newValues = ['全部'];
    } else if (values.includes('全部') && values.length > 1) {
      newValues = values.filter(v => v !== '全部');
    }
    
    setFilters(prev => ({ ...prev, channel: newValues }));
  };

  // Filtered dataset
  const records = useMemo(() => {
    const saved = localStorage.getItem('STATUS_UPDATE_RECORDS');
    const localRecords = saved ? JSON.parse(saved) : [];
    return [...localRecords, ...MOCK_RECORDS];
  }, []);

  // Filtered dataset
  const filteredData = useMemo(() => {
    return records.filter(item => {
      if (appliedFilters.merchantName && !item.merchantName.includes(appliedFilters.merchantName)) {
        return false;
      }
      if (appliedFilters.operatingName && !item.operatingName.includes(appliedFilters.operatingName)) {
        return false;
      }
      if (appliedFilters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(appliedFilters.aggregatedMerchantId)) {
        return false;
      }
      if (appliedFilters.merchantNature !== '全部' && item.merchantNature !== appliedFilters.merchantNature) {
        return false;
      }
      if (appliedFilters.operationType !== '全部' && item.operationType !== appliedFilters.operationType) {
        return false;
      }
      
      const channelFilter = appliedFilters.channel;
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }

      if (appliedFilters.operationDateStart && item.operationTime < `${appliedFilters.operationDateStart} 00:00:00`) {
        return false;
      }
      if (appliedFilters.operationDateEnd && item.operationTime > `${appliedFilters.operationDateEnd} 23:59:59`) {
        return false;
      }

      return true;
    });
  }, [appliedFilters]);

  // Export to CSV
  const handleExport = () => {
    const headers = [
      '商户名称', 
      '经营名称', 
      '商户性质', 
      '联系人', 
      '联系电话', 
      '聚合商户号', 
      '设备类型', 
      '码牌Id', 
      '所属通道', 
      '操作类型',
      '操作人', 
      '操作时间'
    ];
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + 
      [headers.join(',')].concat(
        filteredData.map(item => `"${item.merchantName}","${item.operatingName}","${item.merchantNature}","${item.contactPerson}","${item.contactPhone}","${item.aggregatedMerchantId}","${item.deviceType}","${item.qrCodeId}","${item.channel}","${item.operationType}","${item.operator}","${item.operationTime}"`)
      ).join('\n');
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Merchant_TransactionStatus_Records_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Pagination bounds
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));

  return {
    filters,
    setFilters,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedData,
    filteredDataLength: filteredData.length,
    totalPages,
    handleReset,
    handleSearch,
    handleChannelChange,
    handleExport
  };
}


// =============== 3. VIEW LAYER (MD3 STYLE) ===============
export default function MerchantStatusUpdateRecord() {
  const {
    filters,
    setFilters,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedData,
    filteredDataLength,
    totalPages,
    handleReset,
    handleSearch,
    handleChannelChange,
    handleExport
  } = useStatusUpdateRecordViewModel();

  return (
    <div className="p-6 space-y-6 bg-slate-50/50 min-h-screen font-sans">
      {/* Query Filter Card - Resembling MD3 styled surfaces */}
      <div className="bg-white p-6 rounded-[24px] border border-gray-100 shadow-sm transition-all">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input 
              type="text" 
              placeholder="请输入商户名称" 
              value={filters.merchantName}
              onChange={(e) => setFilters(prev => ({ ...prev, merchantName: e.target.value }))}
              className="flex-1 bg-slate-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">经营名称:</label>
            <input 
              type="text" 
              placeholder="请输入经营名称" 
              value={filters.operatingName}
              onChange={(e) => setFilters(prev => ({ ...prev, operatingName: e.target.value }))}
              className="flex-1 bg-slate-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white"
            />
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">聚合商户号:</label>
            <input 
              type="text" 
              placeholder="请输入聚合商户号" 
              value={filters.aggregatedMerchantId}
              onChange={(e) => setFilters(prev => ({ ...prev, aggregatedMerchantId: e.target.value }))}
              className="flex-1 bg-slate-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white font-mono"
            />
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">商户性质:</label>
            <select 
              value={filters.merchantNature}
              onChange={(e) => setFilters(prev => ({ ...prev, merchantNature: e.target.value }))}
              className="flex-1 bg-slate-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
            >
              {NATURE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1 min-w-0">
              <MultiSelect 
                options={CHANNEL_OPTIONS}
                value={filters.channel}
                onChange={handleChannelChange}
              />
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">操作类型:</label>
            <select 
              value={filters.operationType}
              onChange={(e) => setFilters(prev => ({ ...prev, operationType: e.target.value }))}
              className="flex-1 bg-slate-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary-500 focus:bg-white cursor-pointer"
            >
              {OPERATION_TYPE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-gray-700 w-24 shrink-0 text-right">操作时间:</label>
            <div className="flex-1 min-w-0">
              <DateRangePicker 
                startDate={filters.operationDateStart}
                endDate={filters.operationDateEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, operationDateStart: start, operationDateEnd: end }));
                }}
              />
            </div>
          </div>
        </div>

        {/* Query Controls Action Bar */}
        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-gray-100">
          <button 
            onClick={handleSearch}
            className="bg-primary-600 text-white font-semibold text-sm px-6 py-2.5 rounded-full flex items-center gap-2 hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Search size={16} /> 筛选
          </button>
          
          <button 
            onClick={handleReset}
            className="border border-gray-300 text-gray-700 bg-white font-semibold text-sm px-6 py-2.5 rounded-full flex items-center gap-2 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw size={14} /> 重置
          </button>

          <button 
            onClick={handleExport}
            className="md:ml-auto bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm px-6 py-2.5 rounded-full flex items-center gap-2 transition-colors shadow-sm"
          >
            <Download size={15} /> 导出
          </button>
        </div>
      </div>

      {/* Main Table Card (MD3 surface structure) */}
      <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="bg-[#f8faff] text-gray-600 font-semibold text-xs border-b border-gray-100">
              <tr>
                <th className="p-4 w-48 font-bold whitespace-nowrap">商户名称</th>
                <th className="p-4 w-48 font-bold whitespace-nowrap border-l border-gray-50">经营名称</th>
                <th className="p-4 w-28 font-bold whitespace-nowrap border-l border-gray-50 text-center">商户性质</th>
                <th className="p-4 w-28 font-bold whitespace-nowrap border-l border-gray-50 text-center">联系人</th>
                <th className="p-4 w-36 font-bold whitespace-nowrap border-l border-gray-50 text-center">联系电话</th>
                <th className="p-4 w-36 font-bold whitespace-nowrap border-l border-gray-50 text-center">聚合商户号</th>
                <th className="p-4 w-36 font-bold whitespace-nowrap border-l border-gray-50 text-center">设备类型</th>
                <th className="p-4 w-32 font-bold whitespace-nowrap border-l border-gray-50 text-center">码牌Id</th>
                <th className="p-4 w-32 font-bold whitespace-nowrap border-l border-gray-50 text-center">所属通道</th>
                <th className="p-4 w-36 font-bold whitespace-nowrap border-l border-gray-50 text-center">操作类型</th>
                <th className="p-4 w-32 font-bold whitespace-nowrap border-l border-gray-50 text-center">操作人</th>
                <th className="p-4 w-44 font-bold whitespace-nowrap border-l border-gray-50 text-center">操作时间</th>
              </tr>
            </thead>
            <tbody className="text-gray-700 text-sm divide-y divide-gray-50 font-normal">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-16 text-center text-gray-400">
                    <p className="text-base font-semibold text-gray-600 mb-1">未查询到相关变动记录</p>
                    <p className="text-xs text-gray-400">试试调整筛选条件进行搜索</p>
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-semibold text-gray-900 truncate" title={item.merchantName}>{item.merchantName}</td>
                    <td className="p-4 text-gray-600 border-l border-gray-50 truncate" title={item.operatingName}>{item.operatingName}</td>
                    <td className="p-4 text-center border-l border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.merchantNature === '个体户' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {item.merchantNature}
                      </span>
                    </td>
                    <td className="p-4 text-center text-gray-700 border-l border-gray-50">{item.contactPerson}</td>
                    <td className="p-4 text-center font-mono text-gray-600 border-l border-gray-50">{item.contactPhone}</td>
                    <td className="p-4 text-center font-mono text-gray-600 border-l border-gray-50">{item.aggregatedMerchantId}</td>
                    <td className="p-4 text-center text-gray-600 border-l border-gray-50">{item.deviceType || '-'}</td>
                    <td className="p-4 text-center font-mono text-gray-600 border-l border-gray-50">{item.qrCodeId || '-'}</td>
                    <td className="p-4 text-center border-l border-gray-50">
                      <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-full font-medium">
                        {item.channel}
                      </span>
                    </td>
                    <td className="p-4 text-center border-l border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.operationType === '关闭商户交易' ? 'bg-rose-50 text-rose-600' :
                        item.operationType === '恢复商户交易' ? 'bg-emerald-50 text-emerald-600' :
                        item.operationType === 'D0开通申请' ? 'bg-blue-50 text-blue-600' :
                        item.operationType === 'D0开通审核通过' ? 'bg-purple-50 text-purple-600' :
                        item.operationType === 'D0开通驳回' ? 'bg-orange-50 text-orange-600' :
                        item.operationType === 'D0开通完成' ? 'bg-green-50 text-green-600' :
                        item.operationType === '清除商户' ? 'bg-gray-100 text-gray-700' :
                        'bg-slate-50 text-slate-600'
                      }`}>
                        {item.operationType}
                      </span>
                    </td>
                    <td className="p-4 text-center text-gray-600 border-l border-gray-50 font-medium">{item.operator}</td>
                    <td className="p-4 text-center font-mono text-xs text-gray-400 border-l border-gray-50">{item.operationTime}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination element matching MD3 visual design */}
        <div className="bg-slate-50/50 p-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span>{`显示第 ${filteredDataLength > 0 ? (currentPage - 1) * pageSize + 1 : 0} 至 ${Math.min(currentPage * pageSize, filteredDataLength)} 条记录，共 ${filteredDataLength} 条`}</span>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1 || filteredDataLength === 0}
              className="border border-gray-200 bg-white px-2.5 py-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="bg-primary-600 text-white font-bold px-3 py-1.5 rounded-lg shadow-sm">{currentPage}</span>
            <button 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages || filteredDataLength === 0}
              className="border border-gray-200 bg-white px-2.5 py-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition-colors"
            >
              <ChevronRight size={14} />
            </button>
            <span className="text-gray-400 ml-1">共 {totalPages} 页</span>
            <select 
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="border border-gray-200 bg-white px-2 py-1.5 rounded-lg ml-2 cursor-pointer outline-none focus:border-primary-500 font-medium"
            >
              <option value={5}>5 条/页</option>
              <option value={10}>10 条/页</option>
              <option value={20}>20 条/页</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
