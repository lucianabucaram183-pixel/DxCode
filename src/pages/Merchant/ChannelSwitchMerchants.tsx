import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, RefreshCw, ArrowRight, Download, Info, X, Maximize2 } from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import {
  CHANNELS,
  ChannelSwitchModal,
  BatchChannelSwitchModal,
  checkChannelSwitchEligibility,
  type SwitchEligibilityCtx,
} from '../../components/merchant/ChannelSwitchModal';
import { buildAllMerchants, buildPreCheckRecord, type Merchant } from './MerchantList';
import { useMerchantPreCheckStore } from '../../utils/merchantPreCheck';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditApplication } from '../../utils/batchAudit';
import { useAuthStore } from '../../store/useAuthStore';

const inputCls =
  'w-full min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal';

/** 筛选字段容器（与商户列表页一致） */
function FilterItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}:</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

const TH_CLS = 'px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap';
const TD_CLS = 'px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center';

/** 通道变更状态徽标 */
const CHG_STATUS_STYLES: Record<string, string> = {
  无: 'bg-slate-100 text-slate-500',
  待审核: 'bg-amber-50 text-amber-700',
  待商户确认: 'bg-blue-50 text-blue-700',
  割接中: 'bg-purple-50 text-purple-700',
};

const AUDIT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待预检', label: '待预检' },
  { value: '预检中', label: '预检中' },
  { value: '预检驳回', label: '预检驳回' },
  { value: '待签约', label: '待签约' },
  { value: '终审中', label: '终审中' },
  { value: '终审驳回', label: '终审驳回' },
  { value: '审核通过', label: '审核通过' },
];

/** 存在驳回原因可查看的审核状态 */
const REJECT_STATUSES = ['预检驳回', '终审驳回', '终审拒绝'];

/** 驳回原因模拟数据（与列表审核状态 / 所属通道保持一致，不前后矛盾） */
const REJECT_REASON_TEXT = '入网资料提交失败：注册地址与经营地址后8位字符不相等时,租赁合同影像不能为空';

const CHG_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '无', label: '无' },
  { value: '待审核', label: '切换中·待审核' },
  { value: '待商户确认', label: '切换中·待商户确认' },
  { value: '割接中', label: '切换中·割接中' },
];

/** P10 切换通道商户：展示可发起通道切换的商户，支持单户 / 批量发起切换 */
export default function ChannelSwitchMerchants() {
  const role = useAuthStore((s) => s.user?.role);
  const isAdmin = !role || /admin|管理|超级/i.test(role || '');
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';
  const switchCtx: SwitchEligibilityCtx = { isAdmin, ownerName: operator };

  // 商户数据与商户列表同源（含覆盖与切换演示字段），不持久化
  const buildMerchants = buildAllMerchants;
  const [merchants, setMerchants] = useState<Merchant[]>(buildMerchants);
  const [recentSwitchIds, setRecentSwitchIds] = useState<Set<string>>(new Set());
  const [switchModal, setSwitchModal] = useState<Merchant | null>(null);
  const [rejectModal, setRejectModal] = useState<Merchant | null>(null);
  const [batchSwitchOpen, setBatchSwitchOpen] = useState(false);
  const [channelTip, setChannelTip] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // —— 筛选 ——
  const [fName, setFName] = useState('');
  const [fAggId, setFAggId] = useState('');
  const [fDuoxinbao, setFDuoxinbao] = useState('');
  const [fSales, setFSales] = useState('');
  const [fChannel, setFChannel] = useState('全部');
  const [fAuditStatus, setFAuditStatus] = useState('全部');
  const [fChgStatus, setFChgStatus] = useState('全部');
  const [fTeam, setFTeam] = useState('全部');

  // —— 分页 / 提示 ——
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  const teamOptions = useMemo(() => {
    const set = new Set(merchants.map((m) => m.teamName).filter(Boolean) as string[]);
    return [{ value: '全部', label: '全部' }, ...Array.from(set).sort().map((v) => ({ value: v, label: v }))];
  }, [merchants]);

  const filteredData = useMemo(() => merchants.filter((m) => {
    if (fName && !m.merchantName.toLowerCase().includes(fName.trim().toLowerCase())) return false;
    if (fAggId && !(m.aggregatedMerchantId || '').toLowerCase().includes(fAggId.trim().toLowerCase())) return false;
    if (fDuoxinbao && !(m.duoxinbaoAccount || '').toLowerCase().includes(fDuoxinbao.trim().toLowerCase())) return false;
    if (fSales) {
      const kw = fSales.trim().toLowerCase();
      const hit = (m.salesPerson || '').toLowerCase().includes(kw) || (m.salesPersonAccount || '').toLowerCase().includes(kw);
      if (!hit) return false;
    }
    if (fChannel !== '全部' && m.channel !== fChannel) return false;
    if (fAuditStatus !== '全部' && m.auditStatus !== fAuditStatus) return false;
    if (fChgStatus !== '全部' && (m.channelChangeStatus || '无') !== fChgStatus) return false;
    if (fTeam !== '全部' && m.teamName !== fTeam) return false;
    return true;
  }), [merchants, fName, fAggId, fDuoxinbao, fSales, fChannel, fAuditStatus, fChgStatus, fTeam]);

  const paginatedData = filteredData.slice((page - 1) * pageSize, page * pageSize);

  // 筛选结果变化时清空勾选并回到第一页
  useEffect(() => { setSelectedIds(new Set()); }, [filteredData]);
  useEffect(() => { setPage(1); }, [fName, fAggId, fDuoxinbao, fSales, fChannel, fAuditStatus, fChgStatus, fTeam, filteredData]);

  const handleReset = () => {
    setFName(''); setFAggId(''); setFDuoxinbao(''); setFSales('');
    setFChannel('全部'); setFAuditStatus('全部'); setFChgStatus('全部');
    setFTeam('全部');
  };

  const toggleSelect = (id: string) => setSelectedIds((prev) => {
    const n = new Set(prev);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });
  const toggleSelectAll = () => setSelectedIds((prev) => {
    const all = paginatedData.every((m) => prev.has(m.id));
    const n = new Set(prev);
    paginatedData.forEach((m) => (all ? n.delete(m.id) : n.add(m.id)));
    return n;
  });

  // —— 发起切换（单户）——
  const handleConfirmSwitch = (id: string, target: string) => {
    setMerchants((prev) => prev.map((m) => m.id === id ? {
      ...m,
      channelChangeStatus: '待审核',
      targetChannel: target,
      channelChangeStep: `切换中·${target}`,
      enrolledChannelCount: (m.enrolledChannelCount ?? 1) + 1,
    } : m));
    setRecentSwitchIds((prev) => new Set(prev).add(id));
    showToast(`已发起「${target}」通道切换（演示）`);
    // 商户端确认完成后生成预检数据（演示：发起切换即视为商户端确认完成）
    const switchedMerchant = merchants.find((m) => m.id === id);
    if (switchedMerchant) useMerchantPreCheckStore.getState().appendRecords([buildPreCheckRecord(switchedMerchant)]);
  };

  // —— 发起切换（批量）——
  const handleConfirmBatch = (ids: string[], target: string, activity?: string) => {
    setMerchants((prev) => prev.map((m) => ids.includes(m.id) ? {
      ...m,
      channelChangeStatus: '待审核',
      targetChannel: target,
      channelChangeStep: `切换中·${target}`,
      enrolledChannelCount: (m.enrolledChannelCount ?? 1) + 1,
    } : m));
    setRecentSwitchIds((prev) => { const n = new Set(prev); ids.forEach((i) => n.add(i)); return n; });
    showToast(`已批量发起 ${ids.length} 户「${target}」通道切换（活动：${activity || '无'}）（演示）`);

    // 提交成功后，在「审核管理-批量审核表」追加一条批量切换通道申请记录
    const switched = merchants.filter((m) => ids.includes(m.id));
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const app: BatchAuditApplication = {
      id: nextBatchAuditId(),
      type: '批量切换通道',
      count: switched.length,
      channel: target,
      applicant: operator,
      applyTime: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
      auditStatus: '待审核',
      auditor: '—',
      auditTime: '—',
      details: switched.map((m) => ({
        merchantName: m.merchantName,
        thirdPartyMerchantId: m.thirdPartyMerchantId || '',
        aggregatedMerchantId: m.aggregatedMerchantId || '',
        reason: `由${m.channel}切换至${target}`,
      })),
    };
    useBatchAuditStore.getState().appendApplication(app);
    // 商户端确认完成后生成预检数据（演示：批量发起即视为商户端确认完成）
    useMerchantPreCheckStore.getState().appendRecords(switched.map(buildPreCheckRecord));
  };

  // —— 导出当前筛选结果 ——
  const handleExport = () => {
    const header = ['聚合商户号', '商户名称', '商户性质', '商户类型', '哆鑫宝账号', '业务员', '业务员账号', '所属团队', '主通道', '三方商户号', '报名活动', '审核状态', '通道变更状态'];
    const rows = filteredData.map((m) => [
      m.aggregatedMerchantId, m.merchantName, m.merchantNature, m.merchantType || '', m.accountType,
      m.duoxinbaoAccount, m.salesPerson || '', m.salesPersonAccount || '', m.teamName || '',
      m.channel, m.thirdPartyMerchantId || '', m.signupActivity || '', m.channelChangeStatus || '无',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `切换通道商户_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${filteredData.length} 条记录`);
  };

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-x-4 gap-y-3">
          <FilterItem label="商户名称">
            <input className={inputCls} placeholder="请输入商户名称" value={fName} onChange={(e) => setFName(e.target.value)} />
          </FilterItem>
          <FilterItem label="聚合商户号">
            <input className={inputCls} placeholder="请输入聚合商户号" value={fAggId} onChange={(e) => setFAggId(e.target.value)} />
          </FilterItem>
          <FilterItem label="主通道">
            <M3Select value={fChannel} onChange={(v) => setFChannel((v as string) || '全部')} options={[{ value: '全部', label: '全部' }, ...CHANNELS.map((c) => ({ value: c, label: c }))]} placeholder="选择主通道" searchable={false} />
          </FilterItem>
          <FilterItem label="审核状态">
            <M3Select value={fAuditStatus} onChange={(v) => setFAuditStatus((v as string) || '全部')} options={AUDIT_STATUS_OPTIONS} placeholder="选择审核状态" searchable={false} />
          </FilterItem>
          <FilterItem label="哆鑫宝账号">
            <input className={inputCls} placeholder="请输入哆鑫宝主号" value={fDuoxinbao} onChange={(e) => setFDuoxinbao(e.target.value)} />
          </FilterItem>
          <FilterItem label="通道变更状态">
            <M3Select value={fChgStatus} onChange={(v) => setFChgStatus((v as string) || '全部')} options={CHG_STATUS_OPTIONS} placeholder="选择通道变更状态" searchable={false} />
          </FilterItem>
          <FilterItem label="业务员信息">
            <input className={inputCls} placeholder="请输入账号/姓名" value={fSales} onChange={(e) => setFSales(e.target.value)} />
          </FilterItem>
          <FilterItem label="所属团队">
            <M3Select value={fTeam} onChange={(v) => setFTeam((v as string) || '全部')} options={teamOptions} placeholder="选择所属团队" />
          </FilterItem>
        </div>

        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 查询
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RefreshCw size={14} className="mr-1.5" /> 重置
          </button>
        </div>
      </div>

      {/* 表格卡片 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-semibold text-gray-800">切换通道商户列表</span>
            <span className="text-xs text-gray-400">共 {filteredData.length} 条</span>
            <Info size={14} className="text-gray-300" />
          </div>
          <div className="flex items-center space-x-3">
            {/* 导出 */}
            <div className="group relative inline-flex">
              <button
                onClick={handleExport}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer"
                aria-label="导出"
              >
                <Download size={18} />
              </button>
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                导出
              </span>
            </div>
            {/* 批量切换通道：icon + tooltip（同通道校验提示内联展示） */}
            <div className="group relative inline-flex">
              <button
                onClick={() => {
                  const selected = paginatedData.filter((m) => selectedIds.has(m.id));
                  if (selected.length === 0) { showToast('请先勾选要批量切换通道的商户', 'error'); return; }
                  const channels = new Set(selected.map((m) => m.channel));
                  if (channels.size > 1) { setChannelTip('只能同时操作相同通道的商户'); return; }
                  setChannelTip(null);
                  setBatchSwitchOpen(true);
                }}
                disabled={selectedIds.size === 0}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white/0 text-slate-700 transition-all duration-150 hover:bg-slate-500/10 active:bg-slate-500/15 active:scale-[0.96] focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="批量切换通道"
              >
                <ArrowRight size={18} />
                {selectedIds.size > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white shadow-sm">
                    {selectedIds.size > 99 ? '99+' : selectedIds.size}
                  </span>
                )}
              </button>
              {channelTip ? (
                <div className="absolute top-full left-1/2 mt-2 -translate-x-1/2 z-50 px-2.5 py-1 rounded bg-rose-600 text-white text-xs whitespace-nowrap shadow-lg">
                  {channelTip}
                </div>
              ) : (
                <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 px-2 py-1 rounded bg-gray-800 text-white text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                  批量切换通道
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#f8faff] border-b border-gray-100">
              <tr>
                <th className="w-10 px-2 py-3 text-center border-r border-gray-100">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                    checked={paginatedData.length > 0 && paginatedData.every((m) => selectedIds.has(m.id))}
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className={`w-44 ${TH_CLS}`}>聚合商户号</th>
                <th className={`w-56 ${TH_CLS}`}>商户名称</th>
                <th className={`w-20 ${TH_CLS}`}>商户性质</th>
                <th className={`w-20 ${TH_CLS}`}>商户类型</th>
                <th className={`w-32 ${TH_CLS}`}>哆鑫宝账号</th>
                <th className={`w-44 ${TH_CLS}`}>业务员信息</th>
                <th className={`w-24 ${TH_CLS}`}>所属团队</th>
                <th className={`w-24 ${TH_CLS}`}>主通道</th>
                <th className={`w-44 ${TH_CLS}`}>三方商户号</th>
                <th className={`w-28 ${TH_CLS}`}>报名活动</th>
                <th className={`w-24 ${TH_CLS}`}>审核状态</th>
                <th className={`w-32 ${TH_CLS}`}>通道变更状态</th>
                <th className="w-28 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider sticky right-0 bg-[#f8faff] shadow-[-2px_0_4px_rgba(0,0,0,0.02)] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={14} className="px-4 py-12 text-center text-xs text-gray-400">暂无数据</td>
                </tr>
              ) : (
                paginatedData.map((m) => {
                  const el = checkChannelSwitchEligibility(m, switchCtx, recentSwitchIds);
                  const chg = m.channelChangeStatus || '无';
                  return (
                    <tr key={m.id} className="transition-colors hover:bg-blue-50/30">
                      <td className="px-2 py-4 text-center border-r border-gray-50">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-blue-600 cursor-pointer"
                          checked={selectedIds.has(m.id)}
                          onChange={() => toggleSelect(m.id)}
                        />
                      </td>
                      <td className={`${TD_CLS} font-mono`}>{m.aggregatedMerchantId}</td>
                      <td className={TD_CLS}>{m.merchantName}</td>
                      <td className={TD_CLS}>{m.merchantNature}</td>
                      <td className={TD_CLS}>{m.merchantType || '-'}</td>
                      <td className={`${TD_CLS} font-mono`}>{m.duoxinbaoAccount}</td>
                      <td className={TD_CLS}>{m.salesPerson || '-'}（{m.salesPersonAccount || '-'}）</td>
                      <td className={TD_CLS}>{m.teamName || '-'}</td>
                      <td className={TD_CLS}>{m.channel}</td>
                      <td className={`${TD_CLS} font-mono`}>{m.thirdPartyMerchantId || '-'}</td>
                      <td className={TD_CLS}>{m.signupActivity || '无'}</td>
                      <td className={`${TD_CLS} ${REJECT_STATUSES.includes(m.auditStatus) ? 'text-rose-600' : ''}`}>{m.auditStatus}</td>
                      <td className={TD_CLS}>
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${CHG_STATUS_STYLES[chg] || 'bg-slate-100 text-slate-500'}`}>
                          {chg === '无' ? '无' : `切换中·${chg}`}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap sticky right-0 bg-white shadow-[-2px_0_4px_rgba(0,0,0,0.02)]">
                        <div className="flex flex-col items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!el.ok}
                            title={el.ok ? '发起通道切换' : el.reason}
                            onClick={() => setSwitchModal(m)}
                            className="text-primary-600 hover:text-primary-700 text-xs font-semibold transition-colors cursor-pointer disabled:text-slate-300 disabled:cursor-not-allowed"
                          >
                            切换通道
                          </button>
                          {REJECT_STATUSES.includes(m.auditStatus) && (
                            <button
                              type="button"
                              onClick={() => setRejectModal(m)}
                              className="text-primary-600 hover:text-primary-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              驳回原因
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredData.length}
          pageSize={pageSize}
          currentPage={page}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </div>

      {/* 单户 / 批量切换弹窗（与商户列表共用） */}
      {switchModal && (
        <ChannelSwitchModal
          merchant={switchModal}
          ctx={switchCtx}
          recent={recentSwitchIds}
          onClose={() => setSwitchModal(null)}
          onConfirmSwitch={handleConfirmSwitch}
        />
      )}
      {batchSwitchOpen && (
        <BatchChannelSwitchModal
          merchants={merchants.filter((m) => selectedIds.has(m.id))}
          ctx={switchCtx}
          recent={recentSwitchIds}
          onClose={() => setBatchSwitchOpen(false)}
          onConfirmBatch={handleConfirmBatch}
        />
      )}

      {/* 驳回原因弹窗（字段与布局参考截图，数据与列表行保持一致） */}
      {rejectModal && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={() => setRejectModal(null)}>
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl flex flex-col animate-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            {/* 头部 */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <span className="text-sm font-bold text-gray-900">驳回原因</span>
              <div className="flex items-center gap-3 text-gray-400">
                <Maximize2 size={15} className="cursor-pointer hover:text-gray-600 transition-colors" />
                <X size={17} className="cursor-pointer hover:text-gray-600 transition-colors" onClick={() => setRejectModal(null)} />
              </div>
            </div>
            {/* 内容 */}
            <div className="px-5 py-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-gray-500">审核状态</span>
                <span className="text-rose-600 font-semibold">{rejectModal.auditStatus}</span>
              </div>
              <div className="flex items-center gap-6">
                <span className="w-16 shrink-0 text-gray-500">所属通道</span>
                <span className="text-gray-800">{rejectModal.channel}</span>
              </div>
              <div className="flex items-center gap-6">
                <span className="w-16 shrink-0 text-gray-500">驳回类型</span>
                <span className="text-gray-800">—</span>
              </div>
              <div className="flex items-start gap-6">
                <span className="w-16 shrink-0 text-gray-500">驳回原因</span>
                <span className="text-gray-800 leading-relaxed break-all">{REJECT_REASON_TEXT}</span>
              </div>
            </div>
            {/* 底部按钮 */}
            <div className="px-5 py-3.5 border-t border-gray-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-5 py-1.5 rounded-md border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer"
              >
                关 闭
              </button>
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="px-5 py-1.5 rounded-md bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 transition-all cursor-pointer"
              >
                确 定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 轻量 Toast */}
      {toastMsg && createPortal(
        <div className={`fixed top-6 right-6 z-[999] px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold text-white ${toastMsg.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
          {toastMsg.text}
        </div>,
        document.body,
      )}
    </div>
  );
}
