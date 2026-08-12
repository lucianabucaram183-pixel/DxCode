import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { 
  Globe, 
  Users, 
  CreditCard, 
  Handshake, 
  Activity, 
  Trophy, 
  BarChart3, 
  Map as MapIcon,
  Search,
  Calendar,
  ChevronRight,
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Building2,
  Briefcase,
  MapPin,
  Flame,
  LayoutGrid,
  TrendingDown
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  Treemap
} from 'recharts';

const COLORS = ['#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef'];

// --- Mock Data ---

const MERCHANT_TRENDS = {
  daily: [
    { name: '00:00', val: 400 }, { name: '06:00', val: 320 }, { name: '12:00', val: 890 }, 
    { name: '18:00', val: 650 }, { name: '24:00', val: 920 }
  ],
  monthly: [
    { name: 'W1', val: 2400 }, { name: 'W2', val: 3200 }, { name: 'W3', val: 4800 }, 
    { name: 'W4', val: 5600 }
  ],
  yearly: [
    { name: 'Q1', val: 12000 }, { name: 'Q2', val: 18000 }, { name: 'Q3', val: 24000 }, 
    { name: 'Q4', val: 31000 }
  ]
};

const PARTNERS = {
  banks: ['ICBC', 'CCB', 'ABC', 'BOC', 'PSBC', 'COMM', 'CMB', 'CGB'],
  others: ['Visa', 'Mastercard', 'UnionPay', 'Alipay', 'WeChat Pay', 'Apple Pay']
};

const RANKING_DATA: any = {
  merchants: {
    industry: Array.from({ length: 10 }, (_, i) => ({ name: `行业 ${i + 1}`, value: 1000 - i * 50 })),
    sales: Array.from({ length: 10 }, (_, i) => ({ name: `业务员 ${String.fromCharCode(65 + i)}`, value: 500 - i * 30 })),
    branch: Array.from({ length: 10 }, (_, i) => ({ name: `分公司 ${i + 1}`, value: 300 - i * 20 })),
    region: Array.from({ length: 10 }, (_, i) => ({ name: `地区 ${i + 1}`, value: 200 - i * 15 })),
  },
  volume: {
    industry: Array.from({ length: 10 }, (_, i) => ({ name: `行业 ${i + 1}`, value: (5000 - i * 200).toLocaleString() })),
    sales: Array.from({ length: 10 }, (_, i) => ({ name: `业务员 ${String.fromCharCode(65 + i)}`, value: (2000 - i * 100).toLocaleString() })),
    branch: Array.from({ length: 10 }, (_, i) => ({ name: `分公司 ${i + 1}`, value: (1500 - i * 80).toLocaleString() })),
    region: Array.from({ length: 10 }, (_, i) => ({ name: `地区 ${i + 1}`, value: (1000 - i * 50).toLocaleString() })),
  }
};

const PROVINCE_STATUS: Record<string, 'opened' | 'planned' | 'unopened'> = {
  '北京市': 'opened', '上海市': 'opened', '广东省': 'opened', '江苏省': 'opened', '浙江省': 'opened', '山东省': 'opened', '福建省': 'opened', '湖北省': 'opened', '湖南省': 'opened', '安徽省': 'opened',
  '四川省': 'planned', '重庆市': 'planned', '河南省': 'planned', '河北省': 'planned', '陕西省': 'planned', '天津市': 'planned', '江西省': 'planned', '广西壮族自治区': 'planned', '海南省': 'planned',
};

export default function DataCockpit() {
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Ranking Dimensions
  const [merchantDim, setMerchantDim] = useState('industry');
  const [volumeDim, setVolumeDim] = useState('industry');

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* HUD Header */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#020617]/80 backdrop-blur-md px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)]">
            <LayoutGrid className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              数据驾驶舱 (可对外)
            </h1>
            <div className="flex items-center text-[10px] text-cyan-500 space-x-2">
              <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
              <span className="tracking-widest uppercase">Intelligent Cockpit System v4.0</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-8">
          <div className="text-right">
            <p className="text-[10px] text-slate-500 uppercase tracking-tighter">System Core Time</p>
            <p className="text-sm font-mono text-cyan-400">{currentTime.toLocaleString('zh-CN')}</p>
          </div>
          <div className="h-8 w-px bg-white/10"></div>
          <div className="flex space-x-2">
             {['Security', 'Network', 'Realtime'].map(item => (
               <div key={item} className="flex flex-col items-center">
                 <ShieldCheck size={14} className="text-cyan-500 mb-0.5 shadow-[0_0_8px_rgba(6,182,212,0.3)]" />
                 <span className="text-[8px] text-slate-500 uppercase">{item}</span>
               </div>
             ))}
          </div>
        </div>
      </header>

      <main className="p-6 space-y-6 max-w-[1920px] mx-auto">
        {/* Row 1: Merchant Metrics & HUD Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <MerchantStatsCard 
            title="平台商户数" 
            stats={[
              { label: '实时汇总数据', value: '124,582', trend: '+1.2w' },
              { label: '当月新增', value: '8,421', trend: '+8.4%' },
              { label: '当日新增', value: '452', trend: '+12%' }
            ]}
            color="cyan"
          />
          <MerchantStatsCard 
            title="交易额" 
            stats={[
              { label: '实时当日汇总数据', value: '¥ 1.28M', trend: 'Live' },
              { label: '实时当月汇总数据', value: '¥ 42.5M', trend: '+15.2%' },
              { label: '实时本年汇总数据', value: '¥ 3.85亿', trend: '+18.4%' }
            ]}
            color="blue"
          />
          <PartnerScrollingCard title="合作伙伴" partners={PARTNERS} />
          
          <div className="bg-gradient-to-br from-indigo-950/30 to-slate-900/50 border border-indigo-500/10 rounded-2xl p-5 flex flex-col justify-center">
             <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-indigo-500/10 rounded-lg"><Trophy className="text-indigo-400" size={20} /></div>
                <h3 className="text-sm font-bold text-white uppercase tracking-tighter">行业地位现状</h3>
             </div>
             <p className="text-xs text-slate-400 leading-relaxed mb-4">
               根据大数据分析显示，我司在支付服务与商户管理领域全国排名前十，主要增长点集中在华东及华南大区。
             </p>
             <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-500">行业排名 (综合)</span>
                <span className="text-xs font-bold text-indigo-400">全国前 10</span>
             </div>
          </div>
        </div>

        {/* Row 2: Map & Core Monitoring Trends */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Map Column */}
          <div className="lg:col-span-8 bg-slate-900/50 border border-white/5 rounded-2xl p-6 relative group">
            <div className="flex justify-between items-center mb-6">
               <h3 className="text-sm font-bold text-slate-300 flex items-center">
                 <MapIcon size={18} className="mr-2 text-cyan-500" />
                 全国业务开通分布
               </h3>
               <div className="flex space-x-4 text-[10px] font-bold">
                  <StatusBadge color="bg-cyan-500" label="已开通地区" count="10" />
                  <StatusBadge color="bg-blue-500" label="计划开通地区" count="9" />
                  <StatusBadge color="bg-slate-700" label="未开通地区" count="15" />
               </div>
            </div>

            <div className="h-[450px] relative rounded-xl bg-slate-950/40 border border-white/5 flex items-center justify-center p-4">
                <ChinaMap />
            </div>
          </div>

          {/* Core Monitoring Column */}
          <div className="lg:col-span-4 flex flex-col space-y-4">
             <Card title="核心数据趋势 (动态监控)" icon={Zap} color="cyan">
                <div className="space-y-6">
                  <MonitoringTrendBar label="商户数监控" data={MERCHANT_TRENDS} unit="户" />
                  <MonitoringTrendBar label="展业人员监控" data={MERCHANT_TRENDS} unit="人" />
                  <MonitoringTrendBar label="交易监控" data={MERCHANT_TRENDS} unit="w" />
                </div>
             </Card>
          </div>
        </div>

        {/* Row 3: Rankings (Four Dimensions) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <MultiDimensionRanking 
            title="新增商户排名 (Top 10)" 
            dims={[
              { id: 'industry', label: '行业', icon: Building2 },
              { id: 'sales', label: '业务员', icon: Briefcase },
              { id: 'branch', label: '分公司', icon: LayoutGrid },
              { id: 'region', label: '地区', icon: MapPin }
            ]}
            active={merchantDim}
            onSelect={setMerchantDim}
            data={RANKING_DATA.merchants[merchantDim]}
          />
          <MultiDimensionRanking 
            title="新增交易量排名 (Top 10)" 
            dims={[
              { id: 'industry', label: '行业', icon: Building2 },
              { id: 'sales', label: '业务员', icon: Briefcase },
              { id: 'branch', label: '分公司', icon: LayoutGrid },
              { id: 'region', label: '地区', icon: MapPin }
            ]}
            active={volumeDim}
            onSelect={setVolumeDim}
            data={RANKING_DATA.volume[volumeDim]}
            unit="w"
            color="blue"
          />
        </div>

        {/* Row 4: Final Analytics HUD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
           <Card title="商户数据分析" icon={BarChart3} color="cyan">
              <div className="h-48 min-h-[192px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={MERCHANT_TRENDS.monthly} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 8, fill: '#64748b'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 8, fill: '#64748b'}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', fontSize: '10px' }}
                      />
                      <Bar dataKey="val" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                   </BarChart>
                 </ResponsiveContainer>
              </div>
           </Card>
           <Card title="交易数据分析" icon={CreditCard} color="blue">
              <div className="h-48 min-h-[192px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={MERCHANT_TRENDS.daily} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 8, fill: '#64748b'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 8, fill: '#64748b'}} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', fontSize: '10px' }}
                      />
                      <Bar dataKey="val" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                   </BarChart>
                 </ResponsiveContainer>
              </div>
           </Card>
           <Card title="市场与洞察" icon={Flame} color="purple">
              <div className="space-y-3">
                 {['消费者数据', '营销数据汇总', '竞品情报', '趋势预测'].map(item => (
                   <div key={item} className="flex justify-between items-center p-3 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer group">
                      <span className="text-xs text-slate-400 group-hover:text-white">{item}分析汇报</span>
                      <ChevronRight size={14} className="text-slate-600" />
                   </div>
                 ))}
              </div>
           </Card>
        </div>
      </main>
    </div>
  );
}

// --- Specialized Components ---

/**
 * Real China Map using d3
 */
function ChinaMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    
    // Clear previous
    d3.select(container).selectAll("*").remove();

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const svg = d3.select(container)
      .append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("preserveAspectRatio", "xMidYMid meet");

    const projection = d3.geoMercator()
      .center([104, 31])
      .scale(Math.min(width, height) * 1.2)
      .translate([width / 2, height / 2]);

    const path = d3.geoPath().projection(projection);

    setLoading(true);
    setError(false);

    // Using Aliyun DataV GeoJSON source for China Map
    d3.json("https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json").then((data: any) => {
      setLoading(false);
      
      const g = svg.append("g");

      g.selectAll("path")
        .data(data.features)
        .enter()
        .append("path")
        .attr("d", path as any)
        .attr("fill", (d: any) => {
          const name = d.properties.name || "";
          const statusEntry = Object.entries(PROVINCE_STATUS).find(([key]) => name.includes(key.substring(0, 2)));
          const status = statusEntry ? statusEntry[1] : 'unopened';
          
          if (status === 'opened') return "#06b6d4";
          if (status === 'planned') return "#3b82f6";
          return "#1e293b";
        })
        .attr("stroke", "#ffffff22")
        .attr("stroke-width", 0.5)
        .on("mouseover", function(event, d: any) {
          const name = d.properties.name || "未知地区";
          const statusEntry = Object.entries(PROVINCE_STATUS).find(([key]) => name.includes(key.substring(0, 2)));
          d3.select(this)
            .transition().duration(200)
            .attr("stroke", "#06b6d4")
            .attr("stroke-width", 1.5)
            .attr("fill-opacity", 0.9);
          
          const [x, y] = d3.pointer(event);
          const status = statusEntry ? statusEntry[1] : 'unopened';
          const statusText = status === 'opened' ? '已上线' : status === 'planned' ? '筹备中' : '未开通';

          const tooltipG = svg.append("g").attr("id", "map-tooltip");
          const text = tooltipG.append("text")
            .attr("fill", "#fff")
            .attr("font-size", "10px")
            .attr("font-weight", "500")
            .text(`${name}: ${statusText}`);

          const bbox = (text.node() as SVGTextContentElement).getBBox();
          
          tooltipG.insert("rect", "text")
            .attr("x", bbox.x - 8)
            .attr("y", bbox.y - 4)
            .attr("width", bbox.width + 16)
            .attr("height", bbox.height + 8)
            .attr("fill", "#0f172a")
            .attr("stroke", "#06b6d455")
            .attr("rx", 4);

          tooltipG.attr("transform", `translate(${x + 15}, ${y - 15})`);
        })
        .on("mouseout", function() {
          d3.select(this)
            .transition().duration(200)
            .attr("stroke", "#ffffff22")
            .attr("stroke-width", 0.5)
            .attr("fill-opacity", 1);
          svg.select("#map-tooltip").remove();
        });

      // Legend
      const legend = svg.append("g").attr("transform", `translate(20, ${height - 70})`);
      const items = [{ l: "已上线", c: "#06b6d4" }, { l: "筹备中", c: "#3b82f6" }, { l: "未拓展", c: "#1e293b" }];
      items.forEach((it, i) => {
        legend.append("rect").attr("y", i * 18).attr("width", 8).attr("height", 8).attr("fill", it.c).attr("rx", 2);
        legend.append("text").attr("x", 15).attr("y", i * 18 + 7).attr("fill", "#64748b").attr("font-size", "8px").text(it.l);
      });

    }).catch(err => {
      console.error("Map Load Error:", err);
      setLoading(false);
      setError(true);
    });

    const handleResize = () => {
      if (containerRef.current) {
        const newWidth = containerRef.current.clientWidth;
        const newHeight = containerRef.current.clientHeight;
        svg.attr("viewBox", `0 0 ${newWidth} ${newHeight}`);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="w-full h-full relative min-h-[400px]">
      <div ref={containerRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20 backdrop-blur-sm rounded-xl">
           <div className="flex flex-col items-center">
             <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
             <p className="mt-2 text-[10px] text-slate-500 uppercase tracking-widest">Loading GeoData...</p>
           </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm rounded-xl">
           <div className="text-center p-4">
             <MapPin className="text-red-500 mx-auto mb-2 opacity-30" size={24} />
             <p className="text-xs text-slate-400 font-bold">地图加载异常 (Network Error)</p>
             <button onClick={() => window.location.reload()} className="mt-4 px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-[10px] text-slate-400">重试</button>
           </div>
        </div>
      )}
    </div>
  );
}

function MerchantStatsCard({ title, stats, color }: any) {
  const c = color === 'cyan' ? 'text-cyan-400' : 'text-blue-400';
  const bg = color === 'cyan' ? 'bg-cyan-500/10' : 'bg-blue-500/10';
  const border = color === 'cyan' ? 'border-cyan-500/20' : 'border-blue-500/20';

  return (
    <div className={`bg-gradient-to-br from-slate-900/50 to-slate-950 border ${border} rounded-2xl p-5 group relative overflow-hidden`}>
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center">
        <Activity size={14} className={`mr-2 ${c}`} />
        {title}
      </h3>
      <div className="space-y-4">
        {stats.map((s: any) => (
          <div key={s.label} className="flex justify-between items-end border-b border-white/5 pb-2 last:border-0 last:pb-0">
             <div>
                <p className="text-[10px] text-slate-500 mb-0.5">{s.label}</p>
                <p className="text-xl font-bold text-white font-mono">{s.value}</p>
             </div>
             <div className={`text-[10px] font-bold px-2 py-0.5 rounded ${bg} ${c}`}>
                {s.trend}
             </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PartnerScrollingCard({ title, partners }: any) {
  return (
    <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-5 flex flex-col justify-between h-full">
      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center">
        <Handshake size={14} className="mr-2 text-indigo-400" />
        {title}
      </h3>
      
      <div className="space-y-4">
        <div>
          <p className="text-[10px] text-slate-500 uppercase mb-2">金融合作机构 (银行)</p>
          <div className="flex overflow-hidden relative h-10 items-center">
            <div className="flex space-x-8 animate-marquee whitespace-nowrap">
              {partners.banks.concat(partners.banks).map((b, i) => (
                <div key={i} className="flex items-center space-x-2 text-white/40 hover:text-cyan-400">
                   <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center"><Building2 size={10} /></div>
                   <span className="text-[10px] font-bold uppercase">{b}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div>
          <p className="text-[10px] text-slate-500 uppercase mb-2">其他平台资源方</p>
          <div className="flex overflow-hidden relative h-10 items-center">
            <div className="flex space-x-8 animate-marquee-reverse whitespace-nowrap">
              {partners.others.concat(partners.others).map((o, i) => (
                <div key={i} className="flex items-center space-x-2 text-white/40 hover:text-blue-400">
                   <div className="w-5 h-5 bg-white/10 rounded flex items-center justify-center"><Briefcase size={10} /></div>
                   <span className="text-[10px] font-bold uppercase">{o}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MonitoringTrendBar({ label, data, unit }: any) {
  const [period, setPeriod] = useState<any>('daily');

  return (
    <div className="p-4 bg-white/5 rounded-xl border border-white/5 relative overflow-hidden">
       <div className="flex justify-between items-center mb-4">
          <span className="text-xs font-bold text-slate-300">{label}</span>
          <div className="flex space-x-1">
             {['daily', 'monthly', 'yearly'].map(p => (
               <button 
                 key={p} 
                 onClick={() => setPeriod(p)}
                 className={`text-[8px] px-2 py-0.5 rounded ${period === p ? 'bg-cyan-500 text-white' : 'text-slate-600'}`}
               >
                 {p === 'daily' ? '日' : p === 'monthly' ? '月' : '年'}
               </button>
             ))}
          </div>
       </div>
       
       <div className="flex items-center">
          <div className="w-1/4 flex flex-col items-center justify-center border-r border-white/5">
             <div className="w-8 h-8 rounded-full bg-cyan-500/10 flex items-center justify-center ring-1 ring-cyan-500/30">
                <BarChart3 size={14} className="text-cyan-400" />
             </div>
             <div className="h-4 w-px bg-cyan-500/30 my-1"></div>
             <div className="text-[10px] font-bold text-cyan-400 uppercase">Bar</div>
          </div>
          <div className="flex-1 min-w-0 pl-4 min-h-[96px]">
             <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data[period]} margin={{ top: 5, right: 0, left: -40, bottom: 0 }}>
                    <Bar dataKey="val" fill="#06b6d4" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
             </div>
             <p className="text-[10px] text-right text-slate-500 mt-1 uppercase tracking-tighter">
               Peak Value: {Math.max(...data[period].map((d: any) => d.val))}{unit}
             </p>
          </div>
       </div>
    </div>
  );
}

function MultiDimensionRanking({ title, dims, active, onSelect, data, unit = '户', color = 'cyan' }: any) {
  const c = color === 'cyan' ? 'text-cyan-400' : 'text-blue-400';
  const barC = color === 'cyan' ? 'bg-cyan-500' : 'bg-blue-500';

  return (
    <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6 flex flex-col">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h3 className="text-sm font-bold text-slate-200 flex items-center uppercase tracking-tighter shrink-0">
             <Trophy size={18} className="mr-2 text-yellow-500" />
             {title}
          </h3>
          <div className="flex bg-white/5 border border-white/5 rounded-xl p-1 overflow-x-auto no-scrollbar">
             {dims.map((dim: any) => (
               <button 
                 key={dim.id}
                 onClick={() => onSelect(dim.id)}
                 className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap ${
                   active === dim.id ? 'bg-white/20 text-white shadow-inner ring-1 ring-white/10' : 'text-slate-500 hover:text-white'
                 }`}
               >
                 <dim.icon size={12} className={active === dim.id ? c : 'text-slate-600'} />
                 <span>{dim.label}</span>
               </button>
             ))}
          </div>
       </div>

       <div className="space-y-3 flex-1 custom-scrollbar overflow-y-auto max-h-[400px] pr-2">
          {data.map((item: any, idx: number) => (
             <div key={idx} className="group relative">
                <div className="flex justify-between items-center mb-1">
                   <div className="flex items-center space-x-3">
                      <span className={`text-[10px] font-mono w-4 ${idx < 3 ? c : 'text-slate-600'}`}>{idx + 1}.</span>
                      <span className="text-xs text-slate-300 group-hover:text-white transition-colors">{item.name}</span>
                   </div>
                   <span className={`text-xs font-mono font-bold ${c}`}>{item.value}{unit}</span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                   <div 
                     className={`h-full ${barC} rounded-full opacity-60 transition-all duration-700`}
                     style={{ width: `${100 - idx * 8}%` }}
                   ></div>
                </div>
             </div>
          ))}
       </div>
    </div>
  );
}

// --- Utils ---

function StatusBadge({ color, label, count }: any) {
  return (
    <div className="flex items-center bg-white/5 border border-white/5 px-2 py-1 rounded-lg">
       <span className={`w-1.5 h-1.5 ${color} rounded-full mr-2`}></span>
       <span className="text-slate-500 mr-2">{label}</span>
       <span className="text-white">{count}</span>
    </div>
  );
}

function Card({ title, children, icon: Icon, color }: any) {
  const c = color === 'cyan' ? 'text-cyan-500' : color === 'blue' ? 'text-blue-500' : 'text-purple-500';
  return (
    <div className="bg-slate-900/50 border border-white/5 rounded-2xl p-6 relative">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-sm font-bold text-slate-300 flex items-center uppercase tracking-tighter">
          {Icon && <Icon size={18} className={`mr-2 ${c}`} />}
          {title}
        </h3>
        <button className="text-slate-600 hover:text-slate-400">
           <Activity size={14} />
        </button>
      </div>
      {children}
    </div>
  );
}
