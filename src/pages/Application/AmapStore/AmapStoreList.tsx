import React from 'react';
import { useAmapStoreViewModel, AmapStoreItem } from './useAmapStoreViewModel';
import { 
  Search, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  MapPin, 
  X, 
  Clock, 
  ArrowLeftRight, 
  Map, 
  Star, 
  TrendingUp, 
  CheckCircle,
  FileText,
  User,
  Phone,
  Layers,
  Terminal,
  Activity,
  Award,
  ThumbsDown,
  MessageSquare,
  Users,
  ShieldCheck
} from 'lucide-react';
import DateRangePicker from '../../../components/ui/DateRangePicker';

const AVAILABLE_TEAMS = [
  '大湾区先锋移动战队',
  '江浙超能先锋营',
  '西南开拓者战队',
  '广州自营突击队',
  '华南核心标杆团',
  '华中特战兵团',
  '京津自尊先锋营',
  '东北大商圈战区',
  '塞外孤勇团',
  '大西北开拓战队',
  '豫鲁先锋集团',
  '湘鄂星火战队',
  '深圳突击团'
];

export default function AmapStoreList() {
  const {
    stores,
    filteredData,
    paginatedData,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    filters,
    handleFilterChange,
    handleDateRangeChange,
    handleResetFilters,
    handleSearch,

    // Modals & UI States
    selectedItem,
    isDetailOpen,
    setIsDetailOpen,
    isAddOpen,
    setIsAddOpen,
    isRatingOpen,
    setIsRatingOpen,
    isQuerying,

    // Query result modal (1.6)
    isQueryResultOpen,
    setIsQueryResultOpen,
    queryResultItem,

    // Create State
    newItem,
    setNewItem,

    // Triggers
    openDetail,
    openRating,
    openAdd,

    // Actions
    handleQueryStatus,
    handleSyncScoreData,
    handleCreateSubmit,
  } = useAmapStoreViewModel();

  const [isTeamDropdownOpen, setIsTeamDropdownOpen] = React.useState(false);

  // 1.2 认证类型 (个人, 企业)
  const getCertTypeBadge = (certType: AmapStoreItem['certType']) => {
    switch (certType) {
      case '企业':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border border-purple-200/50 dark:border-purple-800/30">
            企业法人
          </span>
        );
      case '个人':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border border-teal-200/50 dark:border-teal-800/30">
            个人商户
          </span>
        );
    }
  };

  // 1.3 门店类型 (普通实体店, 国际店, 虚拟店)
  const getStoreFrontTypeBadge = (type: AmapStoreItem['storeFrontType']) => {
    switch (type) {
      case '普通实体店':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border border-blue-200/40 dark:border-blue-900/30">
            普通实体店
          </span>
        );
      case '国际店':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200/40 dark:border-amber-900/30">
            国际店
          </span>
        );
      case '虚拟店':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-50 dark:bg-zinc-800/60 text-indigo-700 dark:text-zinc-300 border border-indigo-200 dark:border-zinc-700/40">
            虚拟店
          </span>
        );
    }
  };

  // 1.4 商户入驻状态 Badge Renderer
  const getMerchantSettleStatusBadge = (status: AmapStoreItem['merchantSettleStatus'], failReason?: string, showTimeoutHint: boolean = false) => {
    switch (status) {
      case '商户入驻成功':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {status}
            </span>
          </div>
        );
      case '商户入驻审核中':
      case '门店审核中':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 whitespace-nowrap">
              {status}
            </span>
          </div>
        );
      case '商户入驻审核超时':
        return (
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 whitespace-nowrap">
              商户入驻审核超时
            </span>
            {showTimeoutHint && (
              <span className="text-[10px] text-amber-600 dark:text-amber-500 font-medium block whitespace-normal max-w-[150px] leading-snug">
                请联系服务商平台提交人工反馈
              </span>
            )}
          </div>
        );
      case '商户入驻失败':
      case '失败':
      default:
        return (
          <div className="flex flex-col items-start gap-1">
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-450 whitespace-nowrap">
              {status || '失败'}
            </span>
            {failReason && (
              <span className="text-[10px] text-rose-500 dark:text-rose-400 font-semibold max-w-[140px] whitespace-normal leading-normal select-text" title={failReason}>
                原因: {failReason}
              </span>
            )}
          </div>
        );
    }
  };

  // 1.5 门店报名状态 Badge Renderer
  const getStoreApplyStatusBadge = (status: AmapStoreItem['storeApplyStatus'], failReason?: string, showTimeoutHint: boolean = false) => {
    switch (status) {
      case '报名成功':
      case '审核通过':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {status}
            </span>
          </div>
        );
      case '已创建过':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
              已创建过
            </span>
          </div>
        );
      case '审核中':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 whitespace-nowrap">
              审核中
            </span>
          </div>
        );
      case '审核超时':
        return (
          <div className="flex flex-col items-start gap-0.5">
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 whitespace-nowrap">
              审核超时
            </span>
            {showTimeoutHint && (
              <span className="text-[10px] text-amber-600 dark:text-amber-500 font-medium block whitespace-normal max-w-[150px] leading-snug">
                请联系服务商平台提交人工反馈
              </span>
            )}
          </div>
        );
      case '创建失败':
      case '报名失败':
      default:
        return (
          <div className="flex flex-col items-start gap-1">
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-450 whitespace-nowrap">
              {status || '创建失败'}
            </span>
            {failReason && (
              <span className="text-[10px] text-rose-500 dark:text-rose-400 font-semibold max-w-[140px] whitespace-normal leading-normal select-text" title={failReason}>
                原因: {failReason}
              </span>
            )}
          </div>
        );
    }
  };

  return (
    <div className="p-6 space-y-6 bg-slate-50/50 dark:bg-zinc-950 min-h-screen font-sans transition-colors duration-200 text-left">
      
      {/* 4. Breadcrumbs Pathway explicitly displaying chosen menu op        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-primary-600 text-white p-3 rounded-[16px] shadow-sm">
            <TrendingUp size={22} className="stroke-[2]" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-gray-900 dark:text-zinc-100 tracking-tight">高德扫街榜报名管理</h1>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">商户通过移动APP端现场定位、拍照OCR提报，大盘提供多维入驻状态监测查询等功能。</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-[12px] shadow-sm hover:shadow-md transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <span>备用手动建档</span>
          </button>
        </div>
      </div>

      {/* Filters (MD3 Styled Surface) */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800/85 shadow-sm transition-all duration-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {/* Merchant Name */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">商户名称</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={filters.merchantName}
                onChange={(e) => handleFilterChange('merchantName', e.target.value)}
                placeholder="请输入商户名称"
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors"
                id="merchantName_filter"
              />
            </div>
          </div>

          {/* Operating Name */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">经营名称</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={filters.operatingName}
                onChange={(e) => handleFilterChange('operatingName', e.target.value)}
                placeholder="请输入经营名称"
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                id="operatingName_filter"
              />
            </div>
          </div>

          {/* Duoxin Merchant No -> Rebranded to Aggregate Merchant No */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">聚合商户号</label>
            <div className="relative">
              <input
                type="text"
                value={filters.merchantNo}
                onChange={(e) => handleFilterChange('merchantNo', e.target.value)}
                placeholder="请输入聚合商户号"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                id="merchantNo_filter"
              />
            </div>
          </div>

          {/* 门店报名状态 Filter */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">门店报名状态</label>
            <select
              value={filters.storeApplyStatus}
              onChange={(e) => handleFilterChange('storeApplyStatus', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300"
              id="storeApply_filter"
            >
              <option value="全部" className="bg-white dark:bg-zinc-800">全部报名状态</option>
              <option value="已创建过" className="bg-white dark:bg-zinc-800">已创建过</option>
              <option value="创建失败" className="bg-white dark:bg-zinc-800">创建失败</option>
              <option value="审核中" className="bg-white dark:bg-zinc-800">审核中</option>
              <option value="审核超时" className="bg-white dark:bg-zinc-800">审核超时</option>
              <option value="审核通过" className="bg-white dark:bg-zinc-800">审核通过</option>
              <option value="报名成功" className="bg-white dark:bg-zinc-800">报名成功</option>
              <option value="报名失败" className="bg-white dark:bg-zinc-800">报名失败</option>
            </select>
          </div>

          {/* 5. 业务员信息 Filter (New) */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">业务员信息</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={filters.salesperson}
                onChange={(e) => handleFilterChange('salesperson', e.target.value)}
                placeholder="请输入业务员信息"
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                id="salesperson_filter"
              />
            </div>
          </div>

          {/* 5. 所属团队 (多选) Filter (New) */}
          <div className="flex flex-col gap-1.5 text-left relative">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">所属团队 (多选)</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsTeamDropdownOpen(!isTeamDropdownOpen)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] bg-white dark:bg-zinc-800 text-left flex justify-between items-center text-gray-700 dark:text-zinc-300 min-h-[38px] cursor-pointer"
                id="salesTeam_filter_trigger"
              >
                <span className="truncate pr-2">
                  {filters.salesTeams.length === 0 
                    ? '全部所属团队' 
                    : `已选 ${filters.salesTeams.length} 个`}
                </span>
                <span className="text-gray-400 select-none">▼</span>
              </button>

              {isTeamDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsTeamDropdownOpen(false)} />
                  <div className="absolute top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-[12px] shadow-lg z-20 p-2 space-y-1">
                    {AVAILABLE_TEAMS.map((team) => {
                      const isChecked = filters.salesTeams.includes(team);
                      return (
                        <label
                          key={team}
                          className="flex items-center gap-2 px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-zinc-700 rounded-lg cursor-pointer text-xs font-medium text-gray-700 dark:text-zinc-300"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              const newTeams = isChecked 
                                ? filters.salesTeams.filter(t => t !== team)
                                : [...filters.salesTeams, team];
                              handleFilterChange('salesTeams', newTeams);
                            }}
                            className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                          />
                          <span className="truncate select-none">{team}</span>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Unified Standardized Date Controls - Match Rule 2 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">申请时间范围</label>
            <DateRangePicker
              startDate={filters.startDate}
              endDate={filters.endDate}
              onChange={handleDateRangeChange}
              placeholder="请输入申请时间范围"
            />
          </div>
        </div>

        {/* Action buttons line with MD3 style */}
        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100 dark:border-zinc-805">
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-2 px-5 py-2 border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300 rounded-[12px] text-xs font-extrabold transition-all focus:outline-none"
            id="resetBtn"
          >
            <RotateCcw size={14} />
            <span>重置</span>
          </button>
          <button
            onClick={handleSearch}
            className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-[12px] text-xs font-extrabold shadow-sm hover:shadow-md transition-all active:scale-95 focus:outline-none"
            id="searchBtn"
          >
            <Search size={14} />
            <span>查询</span>
          </button>
        </div>
      </div>

      {/* Grid List View (Table with Custom MD3 styling) */}
      <div className="bg-white dark:bg-zinc-900 rounded-[24px] border border-gray-100 dark:border-zinc-800/80 shadow-sm overflow-hidden transition-all duration-200">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#f8faff] dark:bg-zinc-800/50 border-b border-gray-100 dark:border-zinc-850">
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">申请ID</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">申请日期</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">商户名称</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap text-primary-750">经营名称</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">聚合商户号</th>
                <th className="px-5 py-4 text-center font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap font-sans">高德门店ID</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">门店报名状态</th>
                
                {/* 1.9 所属业务员和所属团队拆开显示 */}
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">所属业务员</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">所属团队</th>

                {/* 1.8 自助操作栏改为操作 */}
                <th className="px-5 py-4 text-center font-extrabold text-gray-600 dark:text-zinc-400 sticky right-0 bg-[#f8faff] dark:bg-zinc-800 shadow-[-4px_0_10px_rgba(0,0,0,0.03)] whitespace-nowrap z-10 w-72 min-w-[280px]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    {/* 申请Id */}
                    <td className="px-5 py-4 font-mono font-bold text-xs text-gray-900 dark:text-zinc-150 whitespace-nowrap text-left">
                      {item.id}
                    </td>

                    {/* 申请时间 */}
                    <td className="px-5 py-4 text-xs font-medium text-gray-500 whitespace-nowrap text-left font-mono">
                      <div className="flex items-center gap-1">
                        <Clock size={11} className="text-gray-400 dark:text-zinc-500" />
                        <span>{item.applyDate}</span>
                      </div>
                    </td>

                    {/* 商户名称 */}
                    <td className="px-5 py-4 text-left font-semibold text-gray-900 dark:text-zinc-100 max-w-xs truncate" title={item.merchantName}>
                      {item.merchantName}
                    </td>

                    {/* 1.1 经营名称 */}
                    <td className="px-5 py-4 text-left font-extrabold text-primary-700 dark:text-primary-400 max-w-xs truncate" title={item.operatingName}>
                      {item.operatingName}
                    </td>

                    {/* 聚合商户号 */}
                    <td className="px-5 py-4 text-left font-mono text-xs whitespace-nowrap">
                      <span className="bg-slate-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded font-semibold text-gray-700 dark:text-zinc-350 border border-slate-200/55 dark:border-zinc-700/40">
                        {item.merchantNo}
                      </span>
                    </td>

                    {/* 高德门店ID */}
                    <td className="px-5 py-4 text-center font-mono text-xs whitespace-nowrap">
                      {item.amapStoreId ? (
                        <span className="font-extrabold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200/50">
                          {item.amapStoreId}
                        </span>
                      ) : (
                        <span className="text-gray-300 dark:text-zinc-650">未占位</span>
                      )}
                    </td>

                    {/* 门店报名状态 */}
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      {getStoreApplyStatusBadge(item.storeApplyStatus, item.storeApplyFailReason)}
                    </td>

                    {/* 1.9 所属业务员 */}
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">{item.salesperson}</span>
                        <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-gray-500 dark:text-zinc-400 font-mono inline-block w-max">
                          {item.salespersonAccount}
                        </span>
                      </div>
                    </td>

                    {/* 1.9 所属团体/团队 */}
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300 flex items-center gap-0.5">
                          {item.salesTeam}
                        </span>
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500 font-medium">
                          {item.branchCompany}
                        </span>
                      </div>
                    </td>

                    {/* 1.8 自助操作栏：高度全部保持统合，使用 h-8 inline-flex items-center */}
                    <td className="px-5 py-4 sticky right-0 bg-white dark:bg-zinc-900 shadow-[-4px_0_10px_rgba(0,0,0,0.03)] z-10 w-52 min-w-[220px] text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5 h-8 whitespace-nowrap flex-nowrap">
                        {/* 手动查询支付宝报名进展 */}
                        <button
                          onClick={() => handleQueryStatus(item.id)}
                          disabled={isQuerying !== null}
                          className="h-8 px-2.5 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 disabled:bg-slate-200 dark:disabled:bg-zinc-800 rounded-md hover:shadow-xs transition-all active:scale-95 duration-100 inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          {isQuerying === item.id ? (
                            <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin inline-block" />
                          ) : (
                            <ArrowLeftRight size={11} />
                          )}
                          <span>查询结果</span>
                        </button>

                        {/* 在开通成功后，可以同步或查看高德评分卡片级 */}
                        {item.storeApplyStatus === '报名成功' && (
                          <button
                            onClick={() => openRating(item)}
                            className="h-8 px-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded-md border border-emerald-200 dark:border-emerald-900/30 transition-all active:scale-95 duration-100 inline-flex items-center justify-center gap-1 cursor-pointer"
                            title="查看高德地图评分及评论详情"
                          >
                            <Star size={11} className="fill-emerald-600 stroke-none" />
                            <span>查看评分</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <AlertTriangle size={32} className="stroke-[1.5] mb-2" />
                      <p className="text-gray-500 dark:text-zinc-400 text-sm">暂无匹配的高德门店标注开通信息</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 3. Pagination Actions (Enhance layout with Clickable Numbers and Selection Page size) */}
        <div className="bg-slate-50/40 dark:bg-zinc-800/20 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-gray-100 dark:border-zinc-850">
          <div className="text-xs text-gray-500 dark:text-zinc-400">
            当前筛选总数 <span className="font-semibold text-gray-800 dark:text-zinc-200">{filteredData.length}</span> 条 / 
            总记录数 <span className="font-semibold text-gray-800 dark:text-zinc-200">{stores.length}</span> 条
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            {/* Page Size selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-500 dark:text-zinc-400 whitespace-nowrap">每页显示:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1); 
                }}
                className="px-2 py-1 text-xs border border-gray-200 dark:border-zinc-800 rounded bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-primary-500 cursor-pointer"
              >
                <option value={5}>5 条</option>
                <option value={10}>10 条</option>
                <option value={15}>15 条</option>
                <option value={20}>20 条</option>
              </select>
            </div>

            {/* Clickable Page Numbers */}
            {totalPages > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                {[...Array(totalPages)].map((_, i) => {
                  const pNum = i + 1;
                  return (
                    <button
                      key={pNum}
                      onClick={() => setCurrentPage(pNum)}
                      className={`w-7 h-7 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        currentPage === pNum
                          ? 'bg-primary-600 text-white shadow-sm'
                          : 'border border-gray-250 dark:border-zinc-800 text-gray-650 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Prev and Next */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-850 rounded-[8px] text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed text-gray-850 dark:text-zinc-300 cursor-pointer"
              >
                上一页
              </button>
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400 px-1 sm:hidden">
                {currentPage} / {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-850 rounded-[8px] text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed text-gray-850 dark:text-zinc-300 cursor-pointer"
              >
                下一页
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1.6 Modal: Alipay Commerce Verification Query Result (Alipay commerce Gateway Response Viewer) */}
      {isQueryResultOpen && queryResultItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsQueryResultOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-xl w-full border border-gray-100 dark:border-zinc-850 shadow-2xl overflow-hidden block relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            
            {/* Header Dialog */}
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-850 pb-4 mb-4">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
                <ShieldCheck size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100 font-sans">查询结果</h3>
              </div>
              <button onClick={() => setIsQueryResultOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-full">
                <X size={18} />
              </button>
            </div>

            {/* Merchant info Header */}
            <div className="bg-slate-50 dark:bg-zinc-850 p-4 rounded-[16px] border border-gray-100 dark:border-zinc-800 space-y-1 mb-4 text-xs text-gray-600 dark:text-zinc-350">
              <div className="flex justify-between items-center">
                <span>申请单号: <strong className="font-mono text-gray-900 dark:text-zinc-100">{queryResultItem.id}</strong></span>
                {queryResultItem.amapStoreId ? (
                  <span className="flex items-center gap-1.5">高德门店ID: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{queryResultItem.amapStoreId}</strong></span>
                ) : (
                  <span className="flex items-center gap-1.5 text-gray-400 dark:text-zinc-500">高德门店ID: 未下发</span>
                )}
              </div>
              <div className="text-sm font-semibold text-gray-950 dark:text-zinc-200 pt-1">
                <span>店铺经营名: {queryResultItem.operatingName}</span>
              </div>
              <div className="text-xs text-gray-400 pt-0.5 truncate">挂靠主体: {queryResultItem.merchantName}</div>
            </div>

            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {/* 门店报名状态 block */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-[20px] p-4 text-sm">
                <div className="flex justify-between items-center mb-2.5">
                  <span className="font-bold text-gray-800 dark:text-zinc-200 flex items-center gap-1.5">
                    门店报名状态
                  </span>
                  <div>{getStoreApplyStatusBadge(queryResultItem.storeApplyStatus, queryResultItem.storeApplyFailReason, true)}</div>
                </div>

                {/* Overtime or failures warning mechanisms */}
                {queryResultItem.storeApplyStatus === '审核超时' && (
                  <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-[12px] border border-amber-200 dark:border-amber-900/30 text-xs text-amber-700 dark:text-amber-400 font-bold flex gap-2 items-start mt-2">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <div>
                      <p>门店报名审核超时</p>
                      <p className="font-semibold text-xs mt-0.5">提示：请联系服务商平台提交人工反馈</p>
                    </div>
                  </div>
                )}

                {queryResultItem.storeApplyFailReason && (
                  <div className="bg-rose-50 dark:bg-rose-950/25 p-3 rounded-[12px] border border-rose-200 dark:border-rose-900/30 text-xs text-rose-600 dark:text-rose-400 font-bold mt-2">
                    <p className="text-rose-500 uppercase tracking-wide">报名排卡失败原因：</p>
                    <p className="mt-1 font-semibold">{queryResultItem.storeApplyFailReason}</p>
                  </div>
                )}
              </div>

            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800 mt-5">
              <button
                onClick={() => setIsQueryResultOpen(false)}
                className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-[12px] shadow-sm hover:shadow-md transition-all focus:outline-none cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full App Enrollment Dossier Detail Modal (MD3 Material Design 3 layout surface) */}
      {isDetailOpen && selectedItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsDetailOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-3xl w-full border border-gray-100 dark:border-zinc-855 shadow-2xl overflow-hidden block relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            
            {/* Header Dialog */}
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
                <FileText size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">商户APP提报完整案档信息</h3>
              </div>
              <button onClick={() => setIsDetailOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-805 text-gray-400 dark:text-zinc-500 rounded-full">
                <X size={18} />
              </button>
            </div>

            {/* Content Dossier split into logical tabs or sections with proper MD3 layout card templates */}
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
              
              {/* Category 1: 提报状态快照 */}
              <div className="bg-slate-50 dark:bg-zinc-850 p-4 rounded-[16px] border border-gray-100 dark:border-zinc-800">
                <h4 className="text-xs font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-3">报务状态快照</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold">
                  <div>
                    <span className="text-gray-400">申请流水号 / Id</span>
                    <p className="font-mono text-gray-900 dark:text-zinc-200 mt-1">{selectedItem.id}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">报名时间</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1 font-mono">{selectedItem.applyDate}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">商户入驻状态</span>
                    <div className="mt-1">{getMerchantSettleStatusBadge(selectedItem.merchantSettleStatus, selectedItem.merchantSettleFailReason, true)}</div>
                  </div>
                  <div>
                    <span className="text-gray-400">门店报名状态</span>
                    <div className="mt-1">{getStoreApplyStatusBadge(selectedItem.storeApplyStatus, selectedItem.storeApplyFailReason, true)}</div>
                  </div>
                </div>
              </div>

              {/* Category 2: 商家主体认证资质(App OCR与信息收集) */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-[20px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-gray-100 dark:border-zinc-850 pb-2">
                  <User size={16} className="text-primary-500" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-zinc-200">1. 主体与认证资质材料</h4>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400">商户主体名称 (执照法人抬头)</span>
                    <p className="text-gray-900 dark:text-zinc-200 font-bold mt-1 text-sm">{selectedItem.merchantName}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">经营性质 / 认证类型</span>
                    <p className="text-gray-950 dark:text-zinc-200 mt-1">
                      <span className="bg-primary-50 dark:bg-primary-950/40 px-2 py-0.5 rounded text-primary-700 font-bold">{selectedItem.certType}认证</span>
                    </p>
                  </div>
                  
                  {selectedItem.certType === '企业' ? (
                    <div>
                      <span className="text-gray-400">统一社会信用代码</span>
                      <p className="font-mono text-gray-900 dark:text-zinc-200 mt-1 text-xs bg-slate-50 dark:bg-zinc-800 px-2 py-1 rounded inline-block font-bold">
                        {selectedItem.unifiedSocialCode || '91440300MA5GDPTR8A'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-gray-400">身份证号码</span>
                      <p className="font-mono text-gray-900 dark:text-zinc-200 mt-1 text-xs bg-slate-50 dark:bg-zinc-800 px-2 py-1 rounded inline-block font-bold">
                        {selectedItem.idCardNo || '440301199005123348'}
                      </p>
                    </div>
                  )}

                  <div>
                    <span className="text-gray-400">合法代表姓名 / 法人姓名</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1 font-semibold">{selectedItem.legalPerson}</p>
                  </div>

                  <div>
                    <span className="text-gray-400">法人联系电话</span>
                    <p className="font-mono text-gray-900 dark:text-zinc-200 mt-1">{selectedItem.legalPhone}</p>
                  </div>

                  <div>
                    <span className="text-gray-400">绑定起息商户号 (聚合商户号)</span>
                    <p className="font-mono text-primary-700 dark:text-primary-400 mt-0.5 font-bold text-sm">{selectedItem.merchantNo}</p>
                  </div>
                </div>

                {/* Simulated dynamic documents uploaded in App */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3 rounded-[12px] border border-gray-100 dark:border-zinc-800 text-center">
                    <p className="text-[10px] text-gray-400 font-bold mb-2">APP 上传件：资质营业执照/身份证正面</p>
                    <div className="aspect-video w-full rounded-[8px] bg-sky-50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/35 flex flex-col items-center justify-center text-sky-600 dark:text-sky-400 relative overflow-hidden" style={{ contentVisibility: 'auto' }}>
                      {/* Stylized CSS Certificate Document */}
                      <div className="absolute inset-2 border border-dashed border-sky-200 dark:border-sky-800/60 rounded flex flex-col justify-between p-2">
                        <div className="flex justify-between items-start">
                          <span className="text-[8px] border border-sky-400 px-1 rounded transform -rotate-6">营业执照</span>
                          <span className="w-4 h-4 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-[7px] text-rose-500 font-extrabold">印</span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-1 w-1/2 bg-sky-205 dark:bg-sky-800/80 rounded" />
                          <div className="h-1 w-3/4 bg-sky-205 dark:bg-sky-800/80 rounded" />
                        </div>
                        <div className="text-[7px] text-gray-405 font-mono text-right truncate">Unified Code Verify Pass</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-zinc-850 p-3 rounded-[12px] border border-gray-100 dark:border-zinc-800 text-center">
                    <p className="text-[10px] text-gray-400 font-bold mb-2">APP 上传件：门头招牌照 (门头照)</p>
                    <div className="aspect-video w-full rounded-[8px] bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/35 flex flex-col items-center justify-center text-emerald-600 dark:text-emerald-400 relative overflow-hidden" style={{ contentVisibility: 'auto' }}>
                      <div className="absolute inset-0 flex flex-col justify-end p-2 bg-gradient-to-t from-black/60 to-transparent">
                        <span className="text-[9px] text-white font-extrabold text-left">{selectedItem.operatingName}</span>
                        <span className="text-[7px] text-gray-300 text-left truncate flex items-center gap-0.5"><MapPin size={8} /> 经纬度：{selectedItem.geoposition || '精准采集'}</span>
                      </div>
                      <div className="absolute inset-2 border border-dashed border-white/20 rounded-md pointer-events-none" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Category 3: 门店开通字段 */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-[20px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-gray-100 dark:border-zinc-850 pb-2">
                  <MapPin size={16} className="text-primary-500" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-zinc-200">2. 地图标注及地标定位位置</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400">高德标注经营名称</span>
                    <p className="text-primary-700 dark:text-primary-400 font-bold mt-1 text-sm">{selectedItem.operatingName}</p>
                  </div>

                  <div>
                    <span className="text-gray-400">高德专属POI地理编码 (amapStoreId)</span>
                    <p className="mt-1 font-mono">
                      {selectedItem.amapStoreId ? (
                        <span className="font-extrabold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200/40">
                          {selectedItem.amapStoreId}
                        </span>
                      ) : <span className="text-gray-405 font-normal">暂未返回 (审核通过后下发)</span>}
                    </p>
                  </div>

                  <div>
                    <span className="text-gray-400">门店类型</span>
                    <p className="mt-1">{getStoreFrontTypeBadge(selectedItem.storeFrontType)}</p>
                  </div>

                  <div>
                    <span className="text-gray-400">支付宝服务类目</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1 font-semibold">{selectedItem.alipayCategory || '未分类'}</p>
                  </div>

                  <div>
                    <span className="text-gray-400">高德当前位置 GPS 经纬度坐标 </span>
                    <p className="font-mono text-gray-900 dark:text-zinc-250 mt-1 bg-zinc-50 dark:bg-zinc-850 px-2 py-0.5 rounded border border-zinc-150 inline-block font-semibold">
                      {selectedItem.geoposition || '114.057868, 22.543099'}
                    </p>
                  </div>

                  <div>
                    <span className="text-gray-400">区域归属</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1 font-semibold">{selectedItem.province} {selectedItem.city} {selectedItem.district}</p>
                  </div>

                  <div className="md:col-span-2">
                    <span className="text-gray-400">门店详细地址</span>
                    <p className="text-gray-900 dark:text-zinc-100 font-bold mt-1 text-sm">{selectedItem.address}</p>
                  </div>
                </div>
              </div>

              {/* Category 4: 联系人与运营分部 */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-[20px] p-5 space-y-4">
                <div className="flex items-center gap-2 border-b border-gray-100 dark:border-zinc-850 pb-2">
                  <Phone size={16} className="text-primary-500" />
                  <h4 className="text-sm font-bold text-gray-900 dark:text-zinc-200">3. 提报归属及经办联系人</h4>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold font-sans">
                  <div>
                    <span className="text-gray-400 font-bold">经办联系人</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1">{selectedItem.contactName || '刘经理'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-bold">联系电话</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1 font-mono">{selectedItem.contactPhone || '13911223344'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-bold">归属业务专员</span>
                    <p className="text-gray-900 dark:text-zinc-200 mt-1">{selectedItem.salesperson} ({selectedItem.salespersonAccount})</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-bold">所属运营团队</span>
                    <p className="text-primary-700 dark:text-primary-400 mt-1 font-bold">{selectedItem.salesTeam}</p>
                  </div>
                </div>
              </div>

              {selectedItem.notes && (
                <div className="p-4 bg-slate-50 dark:bg-zinc-850 rounded-[16px] border border-gray-100 dark:border-zinc-800 text-xs text-left">
                  <span className="font-bold text-gray-400">备注说明</span>
                  <p className="text-gray-600 dark:text-zinc-400 mt-1 leading-relaxed select-text">{selectedItem.notes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800 mt-4">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-gray-805 dark:text-zinc-200 text-xs font-bold rounded-[12px] transition-all focus:outline-none cursor-pointer"
              >
                关闭案档
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Store Ratings Detailed Dashboard Modal */}
      {isRatingOpen && selectedItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsRatingOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-md w-full border border-gray-100 dark:border-zinc-850 shadow-2xl overflow-hidden block relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            
            {/* Header Dialog */}
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Award size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100 font-sans">高德商户评分及经营榜单</h3>
              </div>
              <button onClick={() => setIsRatingOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-full">
                <X size={18} />
              </button>
            </div>

            {/* Ratings Dashboard Content */}
            {selectedItem.scoreData ? (
              <div className="space-y-5 text-sm">
                <div className="text-center bg-emerald-50/40 dark:bg-emerald-950/20 p-5 rounded-[20px] border border-emerald-100/50 dark:border-emerald-900/30">
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mb-1">AMAP SATISFACTION INDEX</p>
                  <p className="text-base font-extrabold text-gray-850 dark:text-zinc-200 mb-2">{selectedItem.operatingName}</p>
                  
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className="text-4xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                      {selectedItem.scoreData.shopScore}
                    </span>
                    <div className="flex flex-col items-start">
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={15} 
                            className={i < Math.floor(selectedItem.scoreData!.shopScore || 0) ? "fill-amber-400 stroke-none" : "fill-gray-200 dark:fill-zinc-700 stroke-none"} 
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold font-mono mt-0.5">满分 5.0 评分大盘</span>
                    </div>
                  </div>
                </div>

                {/* Data Indices */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-lg">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">高德累计评议数</span>
                      <span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{selectedItem.scoreData.commentCount}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-lg">
                      <ThumbsDown size={14} />
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">日差评反馈</span>
                      <span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{selectedItem.scoreData.badCommentDayCount}</span>
                    </div>
                  </div>
                </div>

                {/* High-street Charts Ranks */}
                {selectedItem.scoreData.topListTitle && (
                  <div className="bg-amber-50/40 dark:bg-amber-950/15 p-4 rounded-[16px] border border-amber-100/50 dark:border-amber-900/30 flex items-center gap-3">
                    <div className="bg-amber-500 text-white p-2.5 rounded-[12px]">
                      <Award size={18} />
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 dark:text-amber-400 font-extrabold uppercase animate-pulse">高德人气榜单推荐</span>
                      <p className="text-xs font-bold text-gray-850 dark:text-zinc-200 mt-0.5">
                        {selectedItem.scoreData.topListTitle} 第 {selectedItem.scoreData.topListRank} 名
                      </p>
                    </div>
                  </div>
                )}

                {/* API Meta logs */}
                <div className="text-[10px] text-gray-400 border-t border-gray-100 dark:border-zinc-800 pt-3 flex items-center justify-between">
                  <span>同步协议: alipay.commerce.shop</span>
                  <span className="font-mono">{selectedItem.scoreData.lastSyncTime}</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 bg-gray-50 dark:bg-zinc-800 rounded-full flex items-center justify-center text-gray-400 mb-3">
                  <Star size={24} />
                </div>
                <p className="text-gray-500 dark:text-zinc-400 text-sm font-semibold">暂无评分数据，请同步</p>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-gray-100 dark:border-zinc-800 mt-4">
              <button
                onClick={() => handleSyncScoreData(selectedItem.id)}
                disabled={isQuerying !== null}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-gray-700 dark:text-zinc-300 rounded-[12px] text-xs font-semibold border border-gray-200 dark:border-zinc-800 transition-all active:scale-95 duration-100 cursor-pointer disabled:opacity-50"
              >
                <span>重新抓取评分</span>
              </button>
              
              <button
                onClick={() => setIsRatingOpen(false)}
                className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-[12px] shadow-sm hover:shadow-md transition-all focus:outline-none cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Backup Registration Modal on PC */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsAddOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-lg w-full border border-gray-100 dark:border-zinc-850 shadow-2xl overflow-hidden block relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2 text-primary-600 dark:text-primary-400">
                <Layers size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100 font-sans">PC 侧补充商户入网标档资料 (备用)</h3>
              </div>
              <button onClick={() => setIsAddOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-full">
                <X size={18} />
              </button>
            </div>

            <div className="bg-blue-50/50 dark:bg-blue-950/20 p-3.5 rounded-[12px] border border-blue-105/50 dark:border-blue-900/40 text-xs text-blue-700 dark:text-blue-400 leading-relaxed font-semibold mb-4">
              提示：高德门店第一开通渠道为商户通过 APP 端拍照定位一站式进单。PC 端备用建档作为业务专员核销及故障调优备用通道。
            </div>

            <div className="space-y-4 text-xs max-h-[50vh] overflow-y-auto pr-1">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">商户主体名称 (资质执照全称)</label>
                <input
                  type="text"
                  value={newItem.merchantName}
                  onChange={(e) => setNewItem(prev => ({ ...prev, merchantName: e.target.value }))}
                  placeholder="例如: 杭州西湖区万家欢建材商铺"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 font-bold"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">经营名称 (高德挂牌显示的店面名称)</label>
                <input
                  type="text"
                  value={newItem.operatingName}
                  onChange={(e) => setNewItem(prev => ({ ...prev, operatingName: e.target.value }))}
                  placeholder="例如: 万家欢五金建材商行"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-900 dark:text-zinc-100 font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">聚合商户号</label>
                  <input
                    type="text"
                    value={newItem.merchantNo}
                    onChange={(e) => setNewItem(prev => ({ ...prev, merchantNo: e.target.value }))}
                    placeholder="请输入88开头的聚合商户号"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">认证分类</label>
                  <select
                    value={newItem.certType}
                    onChange={(e) => setNewItem(prev => ({ ...prev, certType: e.target.value as any }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-750 dark:text-zinc-300"
                  >
                    <option value="企业">企业法人认证</option>
                    <option value="个人">个人摊主认证</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">1.3 门店类型</label>
                  <select
                    value={newItem.storeFrontType}
                    onChange={(e) => setNewItem(prev => ({ ...prev, storeFrontType: e.target.value as any }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-750 dark:text-zinc-300"
                  >
                    <option value="普通实体店">普通实体店</option>
                    <option value="国际店">国际店</option>
                    <option value="虚拟店">虚拟店</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">所属战队团队</label>
                  <input
                    type="text"
                    value={newItem.salesTeam}
                    onChange={(e) => setNewItem(prev => ({ ...prev, salesTeam: e.target.value }))}
                    placeholder="如: 深莞突击一团"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">法人姓名</label>
                  <input
                    type="text"
                    value={newItem.legalPerson}
                    onChange={(e) => setNewItem(prev => ({ ...prev, legalPerson: e.target.value }))}
                    placeholder="请输入真实姓名"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">法人联系电话</label>
                  <input
                    type="text"
                    value={newItem.legalPhone}
                    onChange={(e) => setNewItem(prev => ({ ...prev, legalPhone: e.target.value }))}
                    placeholder="如: 13911223344"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">省份</label>
                  <input
                    type="text"
                    value={newItem.province}
                    onChange={(e) => setNewItem(prev => ({ ...prev, province: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">城市</label>
                  <input
                    type="text"
                    value={newItem.city}
                    onChange={(e) => setNewItem(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">区县</label>
                  <input
                    type="text"
                    value={newItem.district}
                    onChange={(e) => setNewItem(prev => ({ ...prev, district: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">高德地图定位门牌详细地址</label>
                <input
                  type="text"
                  value={newItem.address}
                  onChange={(e) => setNewItem(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="详情门牌/楼层等"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">补充描述 (Notes)</label>
                <textarea
                  rows={2}
                  value={newItem.notes}
                  onChange={(e) => setNewItem(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="可写下该客户的具体提单诉求..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-zinc-850 mt-4">
              <button
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-gray-805 dark:text-zinc-200 text-xs font-bold rounded-[12px] transition-all focus:outline-none cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleCreateSubmit}
                disabled={!newItem.merchantName || !newItem.operatingName || !newItem.merchantNo || !newItem.address}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-[12px] shadow-sm hover:shadow-md transition-all active:scale-95 focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                保存建档并通过网关报备
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
