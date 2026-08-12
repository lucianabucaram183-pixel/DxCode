import React from 'react';
import { useTaobaoFlowCoinViewModel, TaobaoFlowCoinItem } from './useTaobaoFlowCoinViewModel';
import {
  Search, RotateCcw, AlertTriangle, X, Clock,
  Activity, BarChart3, User,
  EyeIcon, MousePointerClick, ShoppingCart, Zap,
} from 'lucide-react';
import DateRangePicker from '../../../components/ui/DateRangePicker';

// Compute available teams dynamically from initial data
const DEFAULT_TEAMS = [
  '大湾区先锋移动战队', '广州雄狮团', '深圳突击团', '杭州钱潮战队', '北京朝阳团'
];

export default function TaobaoFlowCoinList() {
  const {
    stores, filteredData, paginatedData,
    currentPage, setCurrentPage, pageSize, setPageSize, totalPages,
    filters, handleFilterChange, handleDateRangeChange, handleResetFilters, handleSearch,
    salesTeamOptions,
    selectedItem, isDetailOpen, setIsDetailOpen,
    isEffectOpen, setIsEffectOpen, isQuerying,
    isQueryResultOpen, setIsQueryResultOpen, queryResultItem,
    openDetail, openEffect,
    handleSyncEffectData,
  } = useTaobaoFlowCoinViewModel();

  const [isTeamDropdownOpen, setIsTeamDropdownOpen] = React.useState(false);
  const [isBindStatusDropdownOpen, setIsBindStatusDropdownOpen] = React.useState(false);
  const allTeamOptions = salesTeamOptions.length > 0 ? salesTeamOptions : DEFAULT_TEAMS;

  // Fail reason modal state
  const [isFailReasonOpen, setIsFailReasonOpen] = React.useState(false);
  const [failReasonItem, setFailReasonItem] = React.useState<TaobaoFlowCoinItem | null>(null);

  // Signup status badge (digitalPoiStatus no longer displayed in table)
  const getSignupStatusBadge = (status: TaobaoFlowCoinItem['signupStatus'], failReason?: string) => {
    switch (status) {
      case '报名成功':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">报名成功</span>
          </div>
        );
      case '报名失败':
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 whitespace-nowrap">报名失败</span>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-start">
            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400 whitespace-nowrap">报名失败</span>
          </div>
        );
    }
  };

  return (
    <div className="p-6 space-y-6 bg-slate-50/50 dark:bg-zinc-950 min-h-screen font-sans transition-colors duration-200 text-left">
      
      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800/85 shadow-sm transition-all duration-200">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {/* 商户名称 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">商户名称</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><Search size={14} /></span>
              <input type="text" value={filters.merchantName} onChange={(e) => handleFilterChange('merchantName', e.target.value)} placeholder="请输入商户名称" className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors" />
            </div>
          </div>
          {/* 经营名称 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">经营名称</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><Search size={14} /></span>
              <input type="text" value={filters.operatingName} onChange={(e) => handleFilterChange('operatingName', e.target.value)} placeholder="请输入经营名称" className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors" />
            </div>
          </div>
          {/* 聚合商户号 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">聚合商户号</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><Search size={14} /></span>
              <input type="text" value={filters.merchantNo} onChange={(e) => handleFilterChange('merchantNo', e.target.value)} placeholder="请输入聚合商户号" className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors" />
            </div>
          </div>
          {/* 门店Id */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">门店Id</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><Search size={14} /></span>
              <input type="text" value={filters.storeId} onChange={(e) => handleFilterChange('storeId', e.target.value)} placeholder="请输入门店Id，支持模糊搜索" className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors" />
            </div>
          </div>
          {/* 报名状态 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">报名状态</label>
            <select value={filters.signupStatus} onChange={(e) => handleFilterChange('signupStatus', e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300">
              <option value="全部">全部</option>
              <option value="报名成功">报名成功</option>
              <option value="报名失败">报名失败</option>
            </select>
          </div>
          {/* 门店绑定状态 */}
          <div className="flex flex-col gap-1.5 text-left relative">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">门店绑定状态</label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsBindStatusDropdownOpen(!isBindStatusDropdownOpen)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-left flex items-center justify-between transition-colors"
              >
                <span className={filters.bindStatus.length > 0 ? 'text-gray-900 dark:text-zinc-100 font-medium' : 'text-gray-400 dark:text-zinc-500'}>
                  {filters.bindStatus.length > 0 ? `已选 ${filters.bindStatus.length} 个` : '全部状态'}
                </span>
                <span className="text-gray-400">▼</span>
              </button>
              {isBindStatusDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-[12px] shadow-lg z-20 max-h-48 overflow-y-auto">
                  {['未绑定', '已绑定', '绑定失败'].map(status => (
                    <label key={status} className="flex items-center gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-300">
                      <input type="checkbox" checked={filters.bindStatus.includes(status)} onChange={() => {
                        const newStatuses = filters.bindStatus.includes(status)
                          ? filters.bindStatus.filter(s => s !== status)
                          : [...filters.bindStatus, status];
                        handleFilterChange('bindStatus', newStatuses);
                      }} className="rounded" />
                      {status}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* 业务员信息 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">业务员信息</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><User size={14} /></span>
              <input type="text" value={filters.salesperson} onChange={(e) => handleFilterChange('salesperson', e.target.value)} placeholder="姓名或账号" className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 transition-colors" />
            </div>
          </div>
          {/* 所属团队 */}
          <div className="flex flex-col gap-1.5 text-left relative">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">所属团队</label>
            <div className="relative">
              <button 
                type="button"
                onClick={() => setIsTeamDropdownOpen(!isTeamDropdownOpen)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-zinc-800 text-left flex items-center justify-between transition-colors"
              >
                <span className={filters.salesTeams.length > 0 ? 'text-gray-900 dark:text-zinc-100 font-medium' : 'text-gray-400 dark:text-zinc-500'}>
                  {filters.salesTeams.length > 0 ? `已选 ${filters.salesTeams.length} 个团队` : '全部团队'}
                </span>
                <span className="text-gray-400">▼</span>
              </button>
              {isTeamDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-[12px] shadow-lg z-20 max-h-48 overflow-y-auto">
                  {allTeamOptions.map(team => (
                    <label key={team} className="flex items-center gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-300">
                      <input type="checkbox" checked={filters.salesTeams.includes(team)} onChange={() => {
                        const newTeams = filters.salesTeams.includes(team)
                          ? filters.salesTeams.filter(t => t !== team)
                          : [...filters.salesTeams, team];
                        handleFilterChange('salesTeams', newTeams);
                      }} className="rounded" />
                      {team}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* 时间范围 */}
          <div className="flex flex-col gap-1.5 text-left">
            <label className="text-xs font-bold text-gray-500 dark:text-zinc-400">报名时间范围</label>
            <DateRangePicker startDate={filters.startDate} endDate={filters.endDate} onChange={handleDateRangeChange} />
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex justify-end items-center gap-3 mt-5 pt-4 border-t border-gray-100 dark:border-zinc-800">
          <button onClick={handleResetFilters} className="flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-[12px] transition-colors">
            <RotateCcw size={14} /> 重置
          </button>
          <button onClick={handleSearch} className="flex items-center gap-1.5 px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white text-sm font-bold rounded-[12px] shadow-sm transition-all active:scale-95">
            <Search size={14} /> 查询
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#f8faff] dark:bg-zinc-800/50 border-b border-gray-100 dark:border-zinc-850">
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">申请ID</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">申请日期</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">商户名称</th>
                <th className="px-5 py-4 text-left font-extrabold text-primary-600 dark:text-primary-400 whitespace-nowrap">经营名称</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">聚合商户号</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">门店Id</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">地区及详细地址</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">报名状态</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">门店绑定状态</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">所属业务员</th>
                <th className="px-5 py-4 text-left font-extrabold text-gray-600 dark:text-zinc-400 whitespace-nowrap">所属团队</th>
                <th className="px-5 py-4 text-center font-extrabold text-gray-600 dark:text-zinc-400 sticky right-0 bg-[#f8faff] dark:bg-zinc-800 shadow-[-4px_0_10px_rgba(0,0,0,0.03)] whitespace-nowrap z-10 w-80 min-w-[300px]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-850">
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-xs text-gray-900 dark:text-zinc-150 whitespace-nowrap text-left">{item.id}</td>
                    <td className="px-5 py-4 text-xs font-medium text-gray-500 whitespace-nowrap text-left font-mono">
                      <div className="flex items-center gap-1"><Clock size={11} className="text-gray-400 dark:text-zinc-500" /><span>{item.applyDate}</span></div>
                    </td>
                    <td className="px-5 py-4 text-left font-semibold text-gray-900 dark:text-zinc-100 max-w-xs truncate" title={item.merchantName}>{item.merchantName}</td>
                    <td className="px-5 py-4 text-left font-extrabold text-primary-600 dark:text-primary-400 max-w-xs truncate" title={item.operatingName}>{item.operatingName}</td>
                    <td className="px-5 py-4 text-left font-mono text-xs whitespace-nowrap">
                      <span className="bg-slate-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded font-semibold text-gray-700 dark:text-zinc-350 border border-slate-200/55 dark:border-zinc-700/40">{item.merchantNo}</span>
                    </td>
                    <td className="px-5 py-4 text-left font-mono text-xs whitespace-nowrap">
                      <span className="bg-slate-100 dark:bg-zinc-800/80 px-2 py-0.5 rounded font-semibold text-gray-700 dark:text-zinc-350 border border-slate-200/55 dark:border-zinc-700/40">{item.storeId}</span>
                    </td>
                    <td className="px-5 py-4 text-left max-w-xs">
                      <p className="text-xs font-semibold text-gray-700 dark:text-zinc-350">{item.province}{item.city}{item.district}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5 truncate" title={item.address}>{item.address}</p>
                    </td>
                    <td className="px-5 py-4 text-left whitespace-nowrap">{getSignupStatusBadge(item.signupStatus, item.signupFailReason)}</td>
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      {item.bindStatus === '已绑定' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/30">已绑定</span>
                      ) : item.bindStatus === '绑定失败' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-extrabold bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200/50 dark:border-rose-800/30">绑定失败</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-extrabold bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 border border-gray-200/50 dark:border-zinc-700/40">未绑定</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">{item.salesperson}</span>
                        <span className="text-[10px] bg-slate-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-gray-500 dark:text-zinc-400 font-mono inline-block w-max">{item.salespersonAccount}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-left whitespace-nowrap">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300 flex items-center gap-0.5">{item.salesTeam}</span>
                        <span className="text-[10px] text-gray-400 dark:text-zinc-500 font-medium">{item.branchCompany}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 sticky right-0 bg-white dark:bg-zinc-900 shadow-[-4px_0_10px_rgba(0,0,0,0.03)] z-10 w-80 min-w-[300px] text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5 h-8 whitespace-nowrap flex-nowrap">
                        {item.signupStatus === '报名成功' && (
                          <button onClick={() => openEffect(item)} className="h-8 px-2 text-xs font-bold text-primary-700 hover:bg-primary-100 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 rounded-md border border-primary-200 dark:border-primary-900/30 transition-all active:scale-95 duration-100 inline-flex items-center justify-center gap-1 cursor-pointer" title="查看效果数据">
                            <BarChart3 size={11} /><span>查看效果</span>
                          </button>
                        )}
                        {(item.digitalPoiStatus === '审核拒绝' || item.signupStatus === '报名失败') && (
                          <button onClick={() => { setFailReasonItem(item); setIsFailReasonOpen(true); }} className="h-8 px-2 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 rounded-md border border-rose-200 dark:border-rose-900/30 transition-all active:scale-95 duration-100 inline-flex items-center justify-center gap-1 cursor-pointer">
                            <AlertTriangle size={11} /><span>查看原因</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="px-5 py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <AlertTriangle size={32} className="stroke-[1.5] mb-2" />
                      <p className="text-gray-500 dark:text-zinc-400 text-sm">暂无匹配的淘宝闪购流量币报名记录</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="bg-slate-50/40 dark:bg-zinc-800/20 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-gray-100 dark:border-zinc-850">
          <div className="text-xs text-gray-500 dark:text-zinc-400">
            当前筛选总数 <span className="font-semibold text-gray-800 dark:text-zinc-200">{filteredData.length}</span> 条 / 
            总记录数 <span className="font-semibold text-gray-800 dark:text-zinc-200">{stores.length}</span> 条
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-500 dark:text-zinc-400 whitespace-nowrap">每页显示:</span>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }} className="px-2 py-1 text-xs border border-gray-200 dark:border-zinc-800 rounded bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-primary-500 cursor-pointer">
                <option value={5}>5 条</option><option value={10}>10 条</option><option value={15}>15 条</option><option value={20}>20 条</option>
              </select>
            </div>
            {totalPages > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                {[...Array(totalPages)].map((_, i) => (
                  <button key={i+1} onClick={() => setCurrentPage(i+1)} className={`w-7 h-7 text-xs font-bold rounded-lg transition-all cursor-pointer ${currentPage === i+1 ? 'bg-primary-500 text-white shadow-sm' : 'border border-gray-250 dark:border-zinc-800 text-gray-650 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}>{i+1}</button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1">
              <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} className="px-3 py-1.5 border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-850 rounded-[8px] text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed text-gray-850 dark:text-zinc-300 cursor-pointer">上一页</button>
              <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400 px-1 sm:hidden">{currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} className="px-3 py-1.5 border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-850 rounded-[8px] text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed text-gray-850 dark:text-zinc-300 cursor-pointer">下一页</button>
            </div>
          </div>
        </div>
      </div>

      {/* ========== MODAL 1: 查询结果弹窗 ========== */}
      {isQueryResultOpen && queryResultItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsQueryResultOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-xl w-full border border-gray-100 dark:border-zinc-850 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-850 pb-4 mb-4">
              <div className="flex items-center gap-2 text-primary-500">
                <Activity size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">支付宝网关查询结果</h3>
              </div>
              <button onClick={() => setIsQueryResultOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 rounded-full"><X size={18} /></button>
            </div>

            {/* Summary header */}
            <div className="bg-slate-50 dark:bg-zinc-850 p-4 rounded-[16px] border border-gray-100 dark:border-zinc-800 space-y-1 mb-4 text-xs text-gray-600 dark:text-zinc-350">
              <div className="flex justify-between items-center">
                <span>申请单号: <strong className="font-mono text-gray-900 dark:text-zinc-100">{queryResultItem.id}</strong></span>
                <span className="font-mono text-gray-700 dark:text-zinc-300">门店Id: <strong className="text-gray-900 dark:text-zinc-100">{queryResultItem.storeId}</strong></span>
              </div>
              <div className="text-sm font-semibold text-gray-950 dark:text-zinc-200 flex justify-between pt-1">
                <span>店铺经营名: {queryResultItem.operatingName}</span>
              </div>
              <div className="text-xs text-gray-400 pt-0.5 truncate">挂靠主体: {queryResultItem.merchantName}</div>
            </div>

            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {/* Phase 3: 流量币报名状态 */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-[20px] p-4 text-sm">
                <div className="flex justify-between items-center mb-2.5">
                  <span className="font-bold text-gray-800 dark:text-zinc-200 flex items-center gap-1.5">报名结果</span>
                  <div>{getSignupStatusBadge(queryResultItem.signupStatus, queryResultItem.signupFailReason)}</div>
                </div>
                {queryResultItem.signupRecordId && (
                  <div className="text-xs text-gray-500 mt-1">报名记录ID: <span className="font-mono text-gray-700 dark:text-zinc-300">{queryResultItem.signupRecordId}</span></div>
                )}
                {queryResultItem.signupStatus === '报名失败' && queryResultItem.signupFailReason && (
                  <div className="bg-rose-50 dark:bg-rose-950/25 p-3 rounded-[12px] border border-rose-200 dark:border-rose-900/30 text-xs text-rose-600 dark:text-rose-400 font-bold mt-2">
                    <p className="text-rose-500 uppercase tracking-wide">报名失败原因：</p>
                    <p className="mt-1 font-semibold">{queryResultItem.signupFailReason}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800 mt-5">
              <button onClick={() => setIsQueryResultOpen(false)} className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold rounded-[12px] shadow-sm transition-all">
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL 2: 效果数据弹窗 ========== */}
      {isEffectOpen && selectedItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsEffectOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-md w-full border border-gray-100 dark:border-zinc-850 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2 text-primary-500">
                <BarChart3 size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">流量币效果数据</h3>
              </div>
              <button onClick={() => setIsEffectOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 rounded-full"><X size={18} /></button>
            </div>

            {selectedItem.effectData ? (
              <div className="space-y-4 text-sm">
                {/* FlowCoin Balance */}
                <div className="text-center bg-amber-50/40 dark:bg-amber-950/20 p-5 rounded-[20px] border border-amber-100/50 dark:border-amber-900/30">
                  <p className="text-xs text-amber-600 dark:text-amber-400 font-bold mb-1">流量币余量</p>
                  <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">{selectedItem.flowCoinBalance ?? 0}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{selectedItem.operatingName}</p>
                </div>

                {/* Effect Metrics */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-500 rounded-lg"><EyeIcon size={16} /></div>
                    <div><span className="text-[10px] text-gray-400 block">曝光量</span><span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{(selectedItem.effectData.impressions / 1000).toFixed(1)}k</span></div>
                  </div>
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 rounded-lg"><MousePointerClick size={16} /></div>
                    <div><span className="text-[10px] text-gray-400 block">点击量</span><span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{(selectedItem.effectData.clicks / 1000).toFixed(1)}k</span></div>
                  </div>
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-purple-50 dark:bg-purple-950/40 text-purple-500 rounded-lg"><ShoppingCart size={16} /></div>
                    <div><span className="text-[10px] text-gray-400 block">核销量</span><span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{selectedItem.effectData.conversions}</span></div>
                  </div>
                  <div className="bg-slate-50 dark:bg-zinc-850 p-3.5 rounded-[16px] border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                    <div className="p-2 bg-rose-50 dark:bg-rose-950/40 text-rose-500 rounded-lg"><Zap size={16} /></div>
                    <div><span className="text-[10px] text-gray-400 block">消耗流量币</span><span className="font-extrabold text-gray-700 dark:text-zinc-350 font-mono text-base">{selectedItem.effectData.cost}</span></div>
                  </div>
                </div>

                {/* Last sync time */}
                <div className="text-[10px] text-gray-400 border-t border-gray-100 dark:border-zinc-800 pt-3 flex items-center justify-between">
                  <span>数据来源: alipay.commerce.flowcoin</span>
                  <span className="font-mono">{selectedItem.effectData.lastSyncTime}</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 bg-gray-50 dark:bg-zinc-800 rounded-full flex items-center justify-center text-gray-400 mb-3"><BarChart3 size={24} /></div>
                <p className="text-gray-500 dark:text-zinc-400 text-sm font-semibold">暂无效果数据</p>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-gray-100 dark:border-zinc-800 mt-4">
              <button
                onClick={() => handleSyncEffectData(selectedItem.id)}
                disabled={isQuerying !== null}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-gray-700 dark:text-zinc-300 rounded-[12px] text-xs font-semibold border border-gray-200 dark:border-zinc-800 transition-all disabled:opacity-50 cursor-pointer"
              >
                <span>重新同步效果数据</span>
              </button>
              <button onClick={() => setIsEffectOpen(false)} className="px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold rounded-[12px] shadow-sm transition-all">
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== 查看原因弹窗 ========== */}
      {isFailReasonOpen && failReasonItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" onClick={() => setIsFailReasonOpen(false)} />
          <div className="bg-white dark:bg-zinc-900 rounded-[28px] max-w-xl w-full border border-gray-100 dark:border-zinc-850 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200 p-6 text-left">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2 text-rose-500">
                <AlertTriangle size={20} />
                <h3 className="text-lg font-bold text-gray-900 dark:text-zinc-100">驳回原因详情</h3>
              </div>
              <button onClick={() => setIsFailReasonOpen(false)} className="p-1 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-400 rounded-full"><X size={18} /></button>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-50 dark:bg-zinc-850 p-4 rounded-[16px] border border-gray-100 dark:border-zinc-800 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span>申请单号: <strong className="font-mono text-gray-900 dark:text-zinc-100">{failReasonItem.id}</strong></span>
                  <span className="text-gray-500">经营名称: <strong>{failReasonItem.operatingName}</strong></span>
                </div>
                <div className="flex justify-between items-center text-xs mt-2">
                  {failReasonItem.digitalPoiStatus === '审核拒绝' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200/50 dark:border-rose-800/30">
                      驳回环节: 门店数字化审核
                    </span>
                  )}
                  {failReasonItem.signupStatus === '报名失败' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200/50 dark:border-rose-800/30">
                      驳回环节: 流量币报名
                    </span>
                  )}
                </div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-950/25 p-4 rounded-[16px] border border-rose-200 dark:border-rose-900/30">
                <p className="text-rose-500 dark:text-rose-400 text-xs font-bold uppercase tracking-wide mb-2">驳回原因</p>
                <p className="text-sm text-rose-700 dark:text-rose-300 font-semibold leading-relaxed">
                  {failReasonItem.digitalPoiStatus === '审核拒绝' && failReasonItem.digitalPoiFailReason && (
                    <span>{failReasonItem.digitalPoiFailReason}</span>
                  )}
                  {failReasonItem.signupStatus === '报名失败' && failReasonItem.signupFailReason && (
                    <span>{failReasonItem.signupFailReason}</span>
                  )}
                  {!failReasonItem.digitalPoiFailReason && !failReasonItem.signupFailReason && (
                    <span className="text-gray-400">暂无驳回原因说明</span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800 mt-5">
              <button onClick={() => setIsFailReasonOpen(false)} className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold rounded-[12px] shadow-sm transition-all">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
