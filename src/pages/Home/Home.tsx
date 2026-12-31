import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { useAuthStore } from '../../store/useAuthStore';
import { 
  TrendingUp, TrendingDown, Users, CreditCard, 
  MonitorSmartphone, Target, Megaphone, Bell,
  PieChart, BarChart as BarChartIcon, LayoutDashboard,
  ArrowRight, Box, UserPlus, Building2, UserCircle,
  UserCheck, ShieldAlert as ShieldAlertIcon,
  MapPin, ShoppingBag, Landmark, Sparkles, Package,
  FileText, Wallet, Network
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart as RePieChart, Pie, Cell, AreaChart, Area, Treemap
} from 'recharts';

// --- Types ---
interface TrendItemProps {
  label: string;
  value: string;
  type: 'up' | 'down';
}

const TrendItem = ({ label, value, type }: TrendItemProps) => (
  <div className="flex items-center space-x-1 text-xs">
    <span className="text-gray-400">{label}:</span>
    <span className={type === 'up' ? 'text-red-500' : 'text-green-500'}>
      {type === 'up' ? '↑' : '↓'} {value}
    </span>
  </div>
);

const Card = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-5 ${className}`}>
    {children}
  </div>
);

// --- Mock Data ---
const transactionData = [
  { name: '05-01', amount: 4000, count: 240 },
  { name: '05-02', amount: 3000, count: 198 },
  { name: '05-03', amount: 2000, count: 150 },
  { name: '05-04', amount: 2780, count: 210 },
  { name: '05-05', amount: 1890, count: 180 },
  { name: '05-06', amount: 2390, count: 250 },
  { name: '05-07', amount: 3490, count: 320 },
];

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function Home() {
  const user = useAuthStore((state) => state.user);
  const [activeBoard, setActiveBoard] = useState('merchant');
  
  // Task completion filters
  const [taskPeriod, setTaskPeriod] = useState('month');
  const [taskValue, setTaskValue] = useState('5');

  // Dynamic Task Data Calculation based on filters
  const getTaskData = () => {
    const seed = taskPeriod === 'year' ? 12 : taskPeriod === 'quarter' ? Number(taskValue) * 3 : Number(taskValue);
    const multiplier = taskPeriod === 'year' ? 10 : taskPeriod === 'quarter' ? 3 : 1;
    
    return [
      { label: '新增商户数', target: 500 * multiplier, current: Math.floor(400 * multiplier * (0.8 + Math.random() * 0.2)), unit: '户', color: '#3B82F6' },
      { label: '新增交易量', target: 2000 * multiplier, current: Math.floor(1400 * multiplier * (0.7 + Math.random() * 0.3)), unit: 'w', color: '#EF4444' },
      { label: '新增业务人员', target: 20 * multiplier, current: Math.floor(15 * multiplier * (0.6 + Math.random() * 0.4)), unit: '人', color: '#10B981' },
      { label: '新开分公司', target: Math.max(1, Math.floor(multiplier / 2)), current: Math.floor(Math.max(1, multiplier / 2) * 0.4), unit: '家', color: '#F59E0B' },
      { label: '碰激活数', target: 400 * multiplier, current: Math.floor(280 * multiplier * (0.75 + Math.random() * 0.2)), unit: '台', color: '#8B5CF6' },
    ];
  };

  const tasks = getTaskData();

  const months = Array.from({ length: 5 }, (_, i) => i + 1); // 1 to 5 (May)
  const quarters = [1, 2]; // Q1, Q2 (May is in Q2)

  return (
    <div className="space-y-6 pb-10">
      {/* 1. 数据总览 Section */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
          <span className="w-2 h-6 bg-primary-600 rounded mr-2"></span>
          数据总览
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 交易金额 */}
          <Card>
            <div className="flex justify-between items-start mb-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                <CreditCard size={20} />
              </div>
              <div className="space-y-1">
                <TrendItem label="较昨日" value="12.5%" type="up" />
                <TrendItem label="较上周" value="5.2%" type="down" />
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">今日交易金额</p>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-2xl font-bold text-gray-900">¥ 1,280,455.00</span>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">本月交易金额</p>
                <p className="text-sm font-bold text-gray-800">¥ 2,345w</p>
              </div>
              <div className="text-right">
                <TrendItem label="较上月" value="8.3%" type="up" />
                <TrendItem label="较去年" value="15.2%" type="up" />
              </div>
            </div>
          </Card>

          {/* 交易笔数 */}
          <Card>
            <div className="flex justify-between items-start mb-3">
              <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                <TrendingUp size={20} />
              </div>
              <div className="space-y-1">
                <TrendItem label="较昨日" value="8.1%" type="up" />
                <TrendItem label="较上周" value="2.3%" type="up" />
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">今日交易笔数</p>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-2xl font-bold text-gray-900 leading-none">42,560</span>
              <span className="text-xs text-gray-400">笔</span>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">本月交易笔数</p>
                <p className="text-sm font-bold text-gray-800">150.2w</p>
              </div>
              <div className="text-right">
                <TrendItem label="较上月" value="12.3%" type="up" />
                <TrendItem label="较去年" value="20.1%" type="up" />
              </div>
            </div>
          </Card>

          {/* 新增商户 */}
          <Card>
            <div className="flex justify-between items-start mb-3">
              <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                <Users size={20} />
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">HOT</span>
              </div>
            </div>
            <p className="text-sm text-gray-500 font-medium">今日新增商户</p>
            <div className="flex items-baseline space-x-2 mt-2">
              <span className="text-2xl font-bold text-gray-900 leading-none">128</span>
              <span className="text-xs text-gray-400">户</span>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between">
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider">本月新增商户</p>
                <p className="text-sm font-bold text-gray-800">3,450</p>
              </div>
              <div className="flex items-center text-xs text-green-600 font-bold">
                +{Math.round(3450/30)} /日
              </div>
            </div>
          </Card>

          {/* 效率指标 */}
          <Card>
            <div className="flex justify-between items-start mb-3">
              <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                <Target size={20} />
              </div>
              <div className="text-right">
                 <p className="text-[10px] text-gray-400 font-bold uppercase">效率指标</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div>
                  <p className="text-[10px] text-gray-400">本日笔均</p>
                  <p className="text-sm font-bold text-gray-900">¥30.08</p>
                </div>
                <div className="border-l border-gray-50 text-center">
                  <p className="text-[10px] text-gray-400">本月笔均</p>
                  <p className="text-sm font-bold text-gray-900">¥28.45</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-gray-50/50">
                <div>
                  <p className="text-[10px] text-gray-400">本日户均</p>
                  <p className="text-sm font-bold text-gray-900">¥1.0w</p>
                </div>
                <div className="border-l border-gray-50 text-center">
                  <p className="text-[10px] text-gray-400">本月户均</p>
                  <p className="text-sm font-bold text-gray-900">¥25.2w</p>
                </div>
              </div>
              <div className="pt-2 border-t border-gray-50/50">
                <div className="flex justify-between items-center text-[10px] mb-1">
                  <span className="text-gray-500">商户活跃度 (本日/本月)</span>
                  <span className="text-green-600 font-bold">78.5% / 82.1%</span>
                </div>
                <div className="flex gap-1 h-1">
                   <div className="flex-1 bg-gray-100 rounded-full overflow-hidden">
                     <div className="bg-green-400 h-full" style={{ width: '78.5%' }}></div>
                   </div>
                   <div className="flex-1 bg-gray-100 rounded-full overflow-hidden">
                     <div className="bg-green-600 h-full" style={{ width: '82.1%' }}></div>
                   </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* 平台任务完成度 - 全宽模块 */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
          <h2 className="text-lg font-bold text-gray-900 flex items-center">
            <span className="w-2 h-6 bg-orange-600 rounded mr-2"></span>
            平台任务完成度
          </h2>
          <div className="flex gap-2">
            <select 
              value={taskPeriod} 
              onChange={(e) => {
                setTaskPeriod(e.target.value);
                setTaskValue(e.target.value === 'month' ? '5' : e.target.value === 'quarter' ? '2' : '2026');
              }}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="month">月份</option>
              <option value="quarter">季度</option>
              <option value="year">本年</option>
            </select>
            {taskPeriod === 'month' && (
              <select 
                value={taskValue} 
                onChange={(e) => setTaskValue(e.target.value)}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {months.map(m => <option key={m} value={String(m)}>{m}月</option>)}
              </select>
            )}
            {taskPeriod === 'quarter' && (
              <select 
                value={taskValue} 
                onChange={(e) => setTaskValue(e.target.value)}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {quarters.map(q => <option key={q} value={String(q)}>第{q}季度</option>)}
              </select>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {tasks.map((task, idx) => (
            <TaskModule 
              key={idx}
              label={task.label} 
              target={task.target} 
              current={task.current} 
              unit={task.unit} 
              color={task.color} 
            />
          ))}
        </div>
      </div>


      {/* Secondary Data & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 新增绑定终端 */}
        <Card>
          <h3 className="font-bold text-gray-900 mb-4 flex items-center text-sm">
            <MonitorSmartphone size={18} className="mr-2 text-primary-500" />
            新增绑定终端
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-sm text-gray-500">总数</span>
              <span className="text-2xl font-bold text-gray-900">580</span>
            </div>
            <div className="space-y-3 text-sm">
              <TerminalBar name="华智融云音响" value={210} total={580} color="bg-blue-500" />
              <TerminalBar name="碰一下云音箱" value={150} total={580} color="bg-green-500" />
              <TerminalBar name="扫码王" value={120} total={580} color="bg-orange-500" />
              <div className="space-y-1.5">
                <TerminalBar name="纯码牌" value={100} total={580} color="bg-purple-500" />
                <div className="flex gap-4 pl-2 text-[10px] text-gray-400">
                  <span className="flex items-center"><span className="w-1 h-1 bg-purple-400 rounded-full mr-1"></span>普通码牌: 60</span>
                  <span className="flex items-center"><span className="w-1 h-1 bg-purple-300 rounded-full mr-1"></span>微信物料: 40</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Analytical metrics & Org stats */}
        <Card className="flex flex-col">
          <h3 className="text-xs font-bold text-gray-400 uppercase mb-4">组织架构数据</h3>
          <div className="space-y-6">
            <OrgStat label="集团数" total={12} newM={2} icon={LayoutDashboard} color="text-blue-500" bgColor="bg-blue-50" />
            <OrgStat label="分公司数" total={45} newM={5} icon={Building2} color="text-green-500" bgColor="bg-green-50" />
            <OrgStat label="鑫战友数" total={120} newM={8} icon={UserPlus} color="text-orange-500" bgColor="bg-orange-50" />
          </div>
        </Card>
      </div>

      {/* 2. 数据看板 Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50/50">
          <div className="flex overflow-x-auto no-scrollbar">
            {[
              { id: 'merchant', name: '商户数据看板', icon: PieChart },
              { id: 'trans', name: '交易数据看板', icon: BarChartIcon },
              { id: 'value', name: '增值业务看板', icon: Sparkles },
              { id: 'smart', name: '智慧经营看板', icon: ShoppingBag },
              { id: 'market', name: '营销数据看板', icon: Megaphone },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveBoard(tab.id)}
                className={`px-6 py-4 flex items-center whitespace-nowrap text-sm font-medium transition-all ${
                  activeBoard === tab.id 
                    ? 'border-b-2 border-primary-600 text-primary-600 bg-white' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={16} className="mr-2" />
                {tab.name}
              </button>
            ))}
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h4 className="text-sm font-bold text-gray-900 mb-4 flex items-center">
                <span className="w-1 h-4 bg-orange-600 rounded mr-2"></span>
                主趋势图表
              </h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={transactionData}>
                    <defs>
                      <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#999'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#999'}} />
                    <Tooltip />
                    <Area type="monotone" dataKey="amount" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorTrend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <MetricSquare label="MCC划分" top="餐饮美食 (38%)" sub="百货零售 (22%)" />
             <MetricSquare label="商户性质" top="个体工商户 (65%)" sub="企业商户 (35%)" />
             <MetricSquare label="活跃度趋势" top="增长 12%" sub="日活: 8.5w" color="text-green-600" />
             <MetricSquare label="流失预警" top="12 户" sub="较上周 -2" color="text-red-500" />
          </div>
          
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
             <h5 className="text-[10px] font-bold text-gray-400 uppercase mb-3 text-center">六大运营中心布局 (树状预览)</h5>
             <div className="h-64 flex items-center justify-center overflow-hidden">
                <VerticalTreeChart 
                  data={{
                    name: '全平台',
                    children: [
                      { name: '华东', value: 450, color: '#3B82F6' },
                      { name: '华南', value: 380, color: '#10B981' },
                      { name: '华北', value: 220, color: '#F59E0B' },
                      { name: '西南', value: 180, color: '#EF4444' },
                      { name: '东北', value: 120, color: '#8B5CF6' },
                      { name: '西北', value: 80, color: '#EC4899' },
                    ]
                  }}
                />
             </div>
             <div className="grid grid-cols-3 gap-2 mt-2">
                {[
                  { name: '华东', val: 450, color: 'bg-blue-500' },
                  { name: '华南', val: 380, color: 'bg-green-500' },
                  { name: '华北', val: 220, color: 'bg-orange-500' },
                  { name: '西南', val: 180, color: 'bg-red-500' },
                  { name: '东北', val: 120, color: 'bg-purple-500' },
                  { name: '西北', val: 80, color: 'bg-pink-500' },
                ].sort((a, b) => b.val - a.val).map(r => (
                  <div key={r.name} className="flex flex-col items-center">
                    <div className="flex items-center text-[10px] text-gray-500 whitespace-nowrap">
                       <span className={`w-1.5 h-1.5 ${r.color} rounded-full mr-1`}></span>
                       {r.name}
                    </div>
                    <span className="text-[10px] font-bold text-gray-700">{r.val}w</span>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  </div>

      {/* 3. 系统通知 Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 系统公告 */}
        <Card>
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-50">
            <h3 className="font-bold text-gray-900 flex items-center text-sm">
              <Megaphone size={18} className="mr-2 text-primary-500" />
              系统公告
            </h3>
            <button className="text-xs text-primary-600 hover:underline">查看全部</button>
          </div>
          <div className="space-y-4">
            <NotificationItem title="关于5月结算周期调整的正式通知" date="2026-05-07" tag="置顶" />
            <NotificationItem title="2026年度业务人员激励方案发布" date="2026-05-06" tag="热点" />
            <NotificationItem title="系统维护公告：本周六凌晨2-4点" date="2026-05-04" />
          </div>
        </Card>

        {/* 业务通知 */}
        <Card>
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-50">
            <h3 className="font-bold text-gray-900 flex items-center text-sm">
              <Bell size={18} className="mr-2 text-orange-500" />
              业务通知
            </h3>
            <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded text-[10px] font-bold">14条待读</span>
          </div>
          <div className="space-y-4">
            <BusinessNotice user="风险中心" message="您提交的风控材料被驳回，驳回原因交易凭证模糊不清，无法核实交易真实性请沟通服务商重新提交。" time="5分钟前" icon={ShieldAlertIcon} color="bg-red-50 text-red-600" />
            <BusinessNotice user="风险中心" message="尊敬的商家您好，您的交易触发了风控核查，核查原因：交易金额异常，请尽快联系服务商沟通处理。" time="10分钟前" icon={ShieldAlertIcon} color="bg-orange-50 text-orange-600" />
            <BusinessNotice user="初审管理员" message="您有一个新的商户入网申请待审核" time="15分钟前" icon={UserCheck} />
            <BusinessNotice user="风险中心" message="异常大额交易预警：商户号 8812...012" time="1小时前" icon={ShieldAlertIcon} color="bg-red-50 text-red-600" />
            <BusinessNotice user="业绩中心" message="4月份集团分红业绩报表已生成" time="3小时前" icon={BarChartIcon} />
          </div>
        </Card>
      </div>
    </div>
  );
}

// --- Helper Components ---

const ProgressItem = ({ label, percent }: { label: string, percent: number }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-[10px]">
      <span className="font-medium">{label}</span>
      <span className="font-bold">{percent}%</span>
    </div>
    <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
      <div className="bg-white h-full transition-all duration-1000" style={{ width: `${percent}%` }}></div>
    </div>
  </div>
);

const TerminalBar = ({ name, value, total, color }: { name: string, value: number, total: number, color: string }) => (
  <div className="space-y-1.5">
    <div className="flex justify-between text-xs">
      <span className="text-gray-600">{name}</span>
      <span className="font-bold text-gray-900">{value}</span>
    </div>
    <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
      <div className={`${color} h-full transition-all duration-500`} style={{ width: `${(value / total) * 100}%` }}></div>
    </div>
  </div>
);

const OrgStat = ({ label, total, newM, icon: Icon, color, bgColor }: any) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center">
      <div className={`p-2 rounded-lg ${bgColor} ${color} mr-3`}>
        <Icon size={14} />
      </div>
      <span className="text-sm text-gray-600 font-medium">{label}</span>
    </div>
    <div className="flex items-center gap-3">
      <span className="text-sm font-bold text-gray-900">{total}</span>
      <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded font-bold">本月 +{newM}</span>
    </div>
  </div>
);

const MetricSquare = ({ label, top, sub, color = "text-gray-900" }: any) => (
  <div className="p-4 bg-gray-50 transition-all hover:bg-gray-100 rounded-xl hover:shadow-inner border border-transparent hover:border-gray-200">
    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight mb-2">{label}</p>
    <p className={`text-sm font-bold ${color} truncate`}>{top}</p>
    <p className="text-[10px] text-gray-400 mt-1">{sub}</p>
  </div>
);

const NotificationItem = ({ title, date, tag }: any) => (
  <div className="flex items-center justify-between group cursor-pointer border-b border-gray-50 pb-2 last:border-0 last:pb-0">
    <div className="flex items-center space-x-3 truncate">
       {tag && <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${tag === '置顶' ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>{tag}</span>}
       <p className="text-sm text-gray-600 group-hover:text-primary-600 truncate transition-colors font-medium">{title}</p>
    </div>
    <span className="text-xs text-gray-400 font-mono ml-4 shrink-0">{date}</span>
  </div>
);

const BusinessNotice = ({ user, message, time, icon: Icon, color }: any) => (
  <div className="flex items-start p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer border border-transparent hover:border-gray-100">
    <div className={`p-2.5 rounded-full mr-3 shrink-0 ${color || 'bg-gray-100 text-gray-500'}`}>
      <Icon size={14} />
    </div>
    <div className="flex-1 truncate">
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-xs font-bold text-gray-900">{user}</span>
        <span className="text-[10px] text-gray-400">{time}</span>
      </div>
      <p className="text-xs text-gray-600 font-medium line-clamp-2 break-all" title={message}>{message}</p>
    </div>
  </div>
);

const TaskModule = ({ label, target, current, unit, color }: any) => {
  const percent = Math.min(100, Math.round((current / target) * 100));
  
  return (
    <Card className="flex flex-col items-center">
      <p className="text-sm font-bold text-gray-700 mb-4">{label}</p>
      <div className="relative w-32 h-32 mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <RePieChart>
            <Pie
              data={[
                { value: percent },
                { value: 100 - percent }
              ]}
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={55}
              startAngle={90}
              endAngle={-270}
              paddingAngle={0}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={color} />
              <Cell fill="#f3f4f6" />
            </Pie>
          </RePieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold text-gray-900">{percent}%</span>
          <span className="text-[10px] text-gray-400 uppercase">进度</span>
        </div>
      </div>
      <div className="w-full grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
        <div className="text-center">
          <p className="text-[10px] text-gray-400 uppercase mb-1">目标值</p>
          <p className="text-sm font-bold text-gray-800">{target}{unit}</p>
        </div>
        <div className="text-center border-l border-gray-50">
          <p className="text-[10px] text-gray-400 uppercase mb-1">完成值</p>
          <p className="text-sm font-bold text-primary-600">{current}{unit}</p>
        </div>
      </div>
    </Card>
  );
};

const VerticalTreeChart = ({ data }: { data: any }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 280;
    const height = 240;
    
    const root = d3.hierarchy(data);
    const treeLayout = d3.tree().size([width - 40, height - 60]);
    treeLayout(root);

    const g = svg.append('g').attr('transform', 'translate(20, 20)');

    // Links
    g.selectAll('.link')
      .data(root.links())
      .enter()
      .append('path')
      .attr('class', 'link')
      .attr('d', d3.linkVertical().x((d: any) => d.x).y((d: any) => d.y) as any)
      .attr('fill', 'none')
      .attr('stroke', '#e5e7eb')
      .attr('stroke-width', 1);

    // Nodes
    const node = g.selectAll('.node')
      .data(root.descendants())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', (d: any) => `translate(${d.x},${d.y})`);

    node.append('circle')
      .attr('r', 4)
      .attr('fill', (d: any) => d.data.color || '#3B82F6')
      .attr('stroke', '#fff')
      .attr('stroke-width', 1);

    node.append('text')
      .attr('dy', (d: any) => d.children ? -10 : 20)
      .attr('text-anchor', 'middle')
      .attr('font-size', '8px')
      .attr('font-weight', 'bold')
      .attr('fill', '#4b5563')
      .text((d: any) => d.data.name);

    if (root.children) {
      node.append('text')
        .attr('dy', 30)
        .attr('text-anchor', 'middle')
        .attr('font-size', '8px')
        .attr('fill', '#9ca3af')
        .text((d: any) => d.data.value ? `${d.data.value}w` : '');
    }

  }, [data]);

  return <svg ref={svgRef} width="280" height="240" className="mx-auto" />;
};

const CustomTreemapContent = (props: any) => {
  const { x, y, width, height, index, colors, name } = props;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: colors[index % colors.length],
          stroke: '#fff',
          strokeWidth: 2,
          strokeOpacity: 1,
        }}
      />
      {width > 30 && height > 20 && (
        <text
          x={x + width / 2}
          y={y + height / 2}
          textAnchor="middle"
          fill="#fff"
          fontSize={10}
          fontWeight="bold"
        >
          {name}
        </text>
      )}
    </g>
  );
};
