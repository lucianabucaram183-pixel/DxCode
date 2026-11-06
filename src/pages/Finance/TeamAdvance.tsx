import React, { useState, useMemo } from 'react';
import { Search, Download, Eye, HandCoins, Landmark, X, RefreshCw } from 'lucide-react';
import Pagination from '../../components/ui/Pagination';

/** 占位垫付凭证图片（原型演示用） */
const VOUCHER_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="100%" height="100%" fill="#f1f5f9"/><rect x="12" y="12" width="296" height="176" rx="10" fill="#fff" stroke="#cbd5e1"/><text x="50%" y="50%" font-family="sans-serif" font-size="16" fill="#94a3b8" text-anchor="middle">垫付凭证图片</text></svg>`,
  );

interface PersonalAdvance {
  id: string;
  merchantName: string;
  merchantNo: string;
  deviceSn: string;
  advancePerson: string; // 垫付人（个人）
  advanceAmount: number;
  advanceTime: string;
  voucher: string; // 垫付凭证
  teamName: string;
  auditStatus: '待审核' | '审核通过' | '审核驳回';
  remark: string;
}

interface TeamTransfer {
  id: string;
  merchantName: string;
  merchantNo: string;
  deviceSn: string;
  advanceTeamName: string; // 垫付团队
  payeeName: string; // 收款户名
  bankCard: string; // 银行卡
  bankName: string; // 开户行
  transferAmount: number;
  transferTime: string;
  teamName: string;
  auditStatus: '待审核' | '审核通过' | '审核驳回';
}

const PERSONAL_MOCK: PersonalAdvance[] = Array.from({ length: 28 }, (_, i) => ({
  id: `PAD-202609${(i + 1).toString().padStart(2, '0')}`,
  merchantName: `个人垫付商户${i + 1}`,
  merchantNo: `AGG${String(5000 + i)}`,
  deviceSn: `SN-PA-${String(20000 + i)}`,
  advancePerson: `垫付人${String(((i % 9) + 1))}`,
  advanceAmount: 99 + (i % 6) * 50,
  advanceTime: `2026-09-${String((i % 27) + 1).padStart(2, '0')} 14:10:00`,
  voucher: VOUCHER_PLACEHOLDER,
  teamName: `团队${String(Math.floor(i / 4) + 1)}`,
  auditStatus: (['待审核', '审核通过', '审核驳回'] as const)[i % 3],
  remark: i % 3 === 0 ? '机具已收回，押金原路退回' : '商户解绑设备，团队先行垫付',
}));

const TEAM_MOCK: TeamTransfer[] = Array.from({ length: 26 }, (_, i) => ({
  id: `TTR-202609${(i + 1).toString().padStart(2, '0')}`,
  merchantName: `团队转账商户${i + 1}`,
  merchantNo: `AGG${String(6000 + i)}`,
  deviceSn: `SN-TT-${String(30000 + i)}`,
  advanceTeamName: `先锋垫付团队${String(Math.floor(i / 5) + 1)}`,
  payeeName: `对公户${String(((i % 7) + 1))}号`,
  bankCard: `6228 4800 ${String(1000 + i)} ${String(2000 + i)}`,
  bankName: ['招商银行深圳分行', '工商银行广州分行', '建设银行北京分行', '民生银行郑州分行'][i % 4],
  transferAmount: 500 + (i % 8) * 200,
  transferTime: `2026-09-${String((i % 27) + 1).padStart(2, '0')} 10:30:00`,
  teamName: `团队${String(Math.floor(i / 4) + 1)}`,
  auditStatus: (['待审核', '审核通过', '审核驳回'] as const)[i % 3],
}));

const TEAM_OPTIONS = ['全部', ...Array.from(new Set([...PERSONAL_MOCK, ...TEAM_MOCK].map((d: any) => d.teamName)))];
const AUDIT_OPTIONS = ['全部', '待审核', '审核通过', '审核驳回'] as const;

export default function TeamAdvance() {
  const [tab, setTab] = useState<'personal' | 'team'>('personal');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [merchantName, setMerchantName] = useState('');
  const [teamName, setTeamName] = useState('全部');
  const [auditStatus, setAuditStatus] = useState<typeof AUDIT_OPTIONS[number]>('全部');
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const reset = () => {
    setMerchantName('');
    setTeamName('全部');
    setAuditStatus('全部');
    setCurrentPage(1);
  };

  const filterFn = (r: { merchantName: string; teamName: string; auditStatus: string }) =>
    (!merchantName || r.merchantName.includes(merchantName)) &&
    (teamName === '全部' || r.teamName === teamName) &&
    (auditStatus === '全部' || r.auditStatus === auditStatus);

  const source = tab === 'personal' ? PERSONAL_MOCK : TEAM_MOCK;
  const filtered = useMemo(() => source.filter(filterFn), [source, merchantName, teamName, auditStatus]);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      待审核: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      审核通过: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      审核驳回: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
    };
    return (
      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${map[s] || 'border-slate-300'}`}>
        {s}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 顶部统计 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">个人垫付笔数</div>
          <div className="text-2xl font-bold text-indigo-500 font-mono">{PERSONAL_MOCK.length} <span className="text-xs font-normal text-slate-400">笔</span></div>
        </div>
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">团队转账笔数</div>
          <div className="text-2xl font-bold text-purple-500 font-mono">{TEAM_MOCK.length} <span className="text-xs font-normal text-slate-400">笔</span></div>
        </div>
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="text-xs text-slate-500 dark:text-zinc-400">垫付/转账总金额</div>
          <div className="text-2xl font-bold text-rose-500 font-mono">
            ¥{(PERSONAL_MOCK.reduce((s, m) => s + m.advanceAmount, 0) + TEAM_MOCK.reduce((s, m) => s + m.transferAmount, 0)).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => { setTab('personal'); setCurrentPage(1); }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
            tab === 'personal' ? 'bg-indigo-500 text-white shadow-xs' : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
          }`}
        >
          <HandCoins size={14} /> 个人垫付
        </button>
        <button
          onClick={() => { setTab('team'); setCurrentPage(1); }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer ${
            tab === 'team' ? 'bg-purple-500 text-white shadow-xs' : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
          }`}
        >
          <Landmark size={14} /> 团队转账
        </button>
      </div>

      {/* 筛选区 */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">商户名称</label>
            <input
              type="text"
              value={merchantName}
              onChange={(e) => { setMerchantName(e.target.value); setCurrentPage(1); }}
              placeholder="搜索商户名称"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">所属团队</label>
            <select
              value={teamName}
              onChange={(e) => { setTeamName(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              {TEAM_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">审核状态</label>
            <select
              value={auditStatus}
              onChange={(e) => { setAuditStatus(e.target.value as typeof AUDIT_OPTIONS[number]); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
            >
              {AUDIT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex items-end gap-3">
            <button onClick={() => setCurrentPage(1)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold cursor-pointer shadow-xs">
              <Search size={14} /> 查询
            </button>
            <button onClick={reset} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold cursor-pointer">
              <RefreshCw size={14} /> 重置
            </button>
            <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold cursor-pointer shadow-xs">
              <Download size={14} /> 导出
            </button>
          </div>
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                {tab === 'personal' ? (
                  <>
                    <th className="px-4 py-3.5">序号</th>
                    <th className="px-4 py-3.5">商户名称</th>
                    <th className="px-4 py-3.5">聚合商户号</th>
                    <th className="px-4 py-3.5">设备SN</th>
                    <th className="px-4 py-3.5">垫付人</th>
                    <th className="px-4 py-3.5">垫付金额</th>
                    <th className="px-4 py-3.5">垫付时间</th>
                    <th className="px-4 py-3.5">垫付凭证</th>
                    <th className="px-4 py-3.5">所属团队</th>
                    <th className="px-4 py-3.5">审核状态</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3.5">序号</th>
                    <th className="px-4 py-3.5">商户名称</th>
                    <th className="px-4 py-3.5">聚合商户号</th>
                    <th className="px-4 py-3.5">设备SN</th>
                    <th className="px-4 py-3.5">垫付团队</th>
                    <th className="px-4 py-3.5">收款户名</th>
                    <th className="px-4 py-3.5">银行卡</th>
                    <th className="px-4 py-3.5">开户行</th>
                    <th className="px-4 py-3.5">转账金额</th>
                    <th className="px-4 py-3.5">转账时间</th>
                    <th className="px-4 py-3.5">所属团队</th>
                    <th className="px-4 py-3.5">审核状态</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
              {paginated.map((r, idx) => (
                <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                  {tab === 'personal' ? (
                    <>
                      <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">{(currentPage - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 font-bold">{r.merchantName}</td>
                      <td className="px-4 py-3 font-mono">{(r as PersonalAdvance).merchantNo}</td>
                      <td className="px-4 py-3 font-mono">{(r as PersonalAdvance).deviceSn}</td>
                      <td className="px-4 py-3">{(r as PersonalAdvance).advancePerson}</td>
                      <td className="px-4 py-3 font-extrabold text-rose-600">¥{(r as PersonalAdvance).advanceAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{(r as PersonalAdvance).advanceTime}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => setPreviewImg((r as PersonalAdvance).voucher)} className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-semibold cursor-pointer underline">
                          <Eye size={13} /> 查看凭证
                        </button>
                      </td>
                      <td className="px-4 py-3">{r.teamName}</td>
                      <td className="px-4 py-3">{statusBadge(r.auditStatus)}</td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">{(currentPage - 1) * pageSize + idx + 1}</td>
                      <td className="px-4 py-3 font-bold">{r.merchantName}</td>
                      <td className="px-4 py-3 font-mono">{(r as TeamTransfer).merchantNo}</td>
                      <td className="px-4 py-3 font-mono">{(r as TeamTransfer).deviceSn}</td>
                      <td className="px-4 py-3">{r.teamName}</td>
                      <td className="px-4 py-3">{(r as TeamTransfer).payeeName}</td>
                      <td className="px-4 py-3 font-mono">{(r as TeamTransfer).bankCard}</td>
                      <td className="px-4 py-3">{(r as TeamTransfer).bankName}</td>
                      <td className="px-4 py-3 font-extrabold text-rose-600">¥{(r as TeamTransfer).transferAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">{(r as TeamTransfer).transferTime}</td>
                      <td className="px-4 py-3">{r.teamName}</td>
                      <td className="px-4 py-3">{statusBadge(r.auditStatus)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {paginated.length === 0 && <div className="text-center py-12 text-slate-400">暂无数据</div>}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => { setPageSize(size); setCurrentPage(1); }}
          />
        </div>
      </div>

      {/* 垫付凭证预览 */}
      {previewImg && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="relative max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl p-4 shadow-2xl border border-slate-800 flex flex-col items-center">
            <button type="button" onClick={() => setPreviewImg(null)} className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 cursor-pointer">
              <X size={18} />
            </button>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3">垫付凭证预览</h4>
            <img src={previewImg} alt="垫付凭证" className="max-h-[70vh] rounded-2xl object-contain border border-slate-200 dark:border-zinc-800" />
          </div>
        </div>
      )}
    </div>
  );
}
