import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, RotateCcw, Eye, History, GitBranch, CheckCircle2, XCircle } from 'lucide-react';

export type PolicyVariant = 'fixed' | 'fixed-audit' | 'promotion' | 'promotion-audit';

/** 政策配置四类页面的元信息（对齐线上「政策配置」菜单） */
const VARIANT_META: Record<PolicyVariant, {
  title: string;
  breadcrumb: string;
  isAudit: boolean;
  isPromotion: boolean;
}> = {
  fixed: { title: '固定政策', breadcrumb: '固定政策', isAudit: false, isPromotion: false },
  'fixed-audit': { title: '固定政策审核', breadcrumb: '固定政策审核', isAudit: true, isPromotion: false },
  promotion: { title: '促销政策', breadcrumb: '促销政策', isAudit: false, isPromotion: true },
  'promotion-audit': { title: '促销政策审核', breadcrumb: '促销政策审核', isAudit: true, isPromotion: true },
};

export interface PolicyRow {
  id: string;
  name: string;
  products: string[];
  creator: string;
  createTime: string;
  applicant: string;
  applyTime: string;
  auditor: string;
  auditTime: string;
  effectiveTime: string;
  period: string;
  team: string;
  channel: string;
  bank: string;
  region: string;
  remark: string;
  activityStatus: string;
  auditStatus: '待审核' | '审核通过' | '审核驳回';
  usageStatus: string;
  rejectReason?: string;
  canAddChild?: boolean;
}

const PRODUCT_POOL = ['华智融云音箱MDP810', '纯码牌MP001', '扫码王MP0003', '碰一下云音箱Alihzrpyx', '18码牌18MP', '哆鑫宝碰码牌pmp'];
const TEAM_POOL = ['测试机构司一', '郑州运营中心', '洛阳分公司', '南阳分公司'];
const CHANNEL_POOL = ['拉卡拉通道', '国通通道', '银盛通道', '易生通道', '华夏自收单-GT'];
const BANK_POOL = ['兴业银行股份有限公司', '华夏银行股份有限公司', '中原银行股份有限公司', '招商银行股份有限公司'];
const REGION_POOL = ['河南省，郑州市，洛阳市', '河南省，开封市，新乡市', '海南省，海口市，三亚市'];

const pick = <T,>(arr: T[], i: number, count: number): T[] => {
  const out: T[] = [];
  for (let k = 0; k < count; k++) out.push(arr[(i + k) % arr.length]);
  return Array.from(new Set(out));
};

/** 生成演示数据：固定政策 8 条 / 促销政策 6 条 */
export const buildRows = (variant: PolicyVariant): PolicyRow[] => {
  const meta = VARIANT_META[variant];
  const total = meta.isPromotion ? 6 : 9;
  const auditStatuses: PolicyRow['auditStatus'][] = meta.isAudit
    ? ['待审核', '待审核', '审核通过', '审核驳回']
    : ['审核通过', '审核通过', '待审核'];
  return Array.from({ length: total }, (_, i) => {
    const name = meta.isPromotion
      ? `促销政策${['春季冲量', '新客拉新', '扫码王专项', '碰一下激励', '团队PK', '鑫如意推广'][i % 6]}${String(i + 1).padStart(2, '0')}`
      : `哆鑫宝固定政策${String(710 + i).padStart(4, '0')}`;
    return {
      id: `${variant}-${i + 1}`,
      name,
      products: pick(PRODUCT_POOL, i, meta.isPromotion ? 2 : 5),
      creator: 'lull',
      createTime: `2026-09-${String((i % 27) + 1).padStart(2, '0')} 10:0${i % 10}:00`,
      applicant: 'lull',
      applyTime: `2026-09-${String((i % 27) + 1).padStart(2, '0')} 10:0${i % 10}:00`,
      auditor: i % 3 === 0 ? '—' : '王审核',
      auditTime: i % 3 === 0 ? '—' : `2026-09-${String((i % 27) + 2).padStart(2, '0')} 15:20:00`,
      effectiveTime: `2026-0${(i % 8) + 1}-01`,
      period: `2026-0${(i % 8) + 1}-01 ~ 2026-12-31`,
      team: TEAM_POOL[i % TEAM_POOL.length],
      channel: CHANNEL_POOL[i % CHANNEL_POOL.length],
      bank: BANK_POOL[i % BANK_POOL.length],
      region: REGION_POOL[i % REGION_POOL.length],
      remark: i % 2 === 0 ? '按季度考核，未达标不返还服务费' : '',
      activityStatus: i % 4 === 0 ? '未开始' : i % 4 === 1 ? '进行中' : i % 4 === 2 ? '已结束' : '进行中',
      auditStatus: auditStatuses[i % auditStatuses.length],
      usageStatus: i === 0 ? '使用中' : i % 3 === 0 ? '禁用' : '未使用',
      rejectReason: i % 4 === 3 ? '费率填写不符合政策要求，请修正后重新提交' : undefined,
      canAddChild: !meta.isAudit && i === 0,
    };
  });
};

const AUDIT_BADGE: Record<PolicyRow['auditStatus'], string> = {
  待审核: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  审核通过: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  审核驳回: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
};

interface Props {
  variant: PolicyVariant;
}

export default function PolicyConfigListPage({ variant }: Props) {
  const meta = VARIANT_META[variant];
  const navigate = useNavigate();
  const [rows, setRows] = useState<PolicyRow[]>(() => buildRows(variant));
  const [keyword, setKeyword] = useState('');
  const [auditFilter, setAuditFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('全部');
  const [reasonTarget, setReasonTarget] = useState<PolicyRow | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PolicyRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [historyTarget, setHistoryTarget] = useState<PolicyRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const filtered = useMemo(() => rows.filter((r) => {
    if (keyword && !r.name.includes(keyword) && !r.creator.includes(keyword)) return false;
    if (auditFilter !== '全部' && r.auditStatus !== auditFilter) return false;
    if (statusFilter !== '全部' && r.activityStatus !== statusFilter) return false;
    return true;
  }), [rows, keyword, auditFilter, statusFilter]);

  /** 审核通过 */
  const approve = (row: PolicyRow) => {
    setRows((prev) => prev.map((r) => (r.id === row.id
      ? { ...r, auditStatus: '审核通过', auditor: '当前登录人', auditTime: new Date().toLocaleString('zh-CN', { hour12: false }) }
      : r)));
    notify(`「${row.name}」审核已通过`);
  };

  /** 审核驳回 */
  const submitReject = () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      notify('请填写驳回原因');
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === rejectTarget.id
      ? {
        ...r,
        auditStatus: '审核驳回',
        auditor: '当前登录人',
        auditTime: new Date().toLocaleString('zh-CN', { hour12: false }),
        rejectReason: rejectReason.trim(),
      }
      : r)));
    notify(`「${rejectTarget.name}」已驳回`);
    setRejectTarget(null);
    setRejectReason('');
  };

  const openEdit = (row?: PolicyRow) => {
    const v = meta.isPromotion ? 'promotion' : 'fixed';
    const mode = meta.isAudit ? 'audit' : row ? 'view' : 'create';
    navigate(`/policy-config/edit/${v}?id=${row?.id ?? 'new'}&mode=${mode}`);
  };

  /** 查看详情：进入完整只读详情页，并携带当前行数据用于回显 */
  const openDetail = (row: PolicyRow) => {
    const v = meta.isPromotion ? 'promotion' : 'fixed';
    const mode = meta.isAudit ? 'audit' : 'view';
    navigate(`/policy-config/edit/${v}?id=${row.id}&mode=${mode}`, { state: { row } });
  };

  return (
    <div className="p-5 space-y-4">
      {/* 筛选区 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1.5">
              {meta.isPromotion ? '促销政策名称' : '政策名称'}
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="请输入名称"
                className="w-56 pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1.5">审核状态</label>
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="w-36 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition cursor-pointer"
            >
              {['全部', '待审核', '审核通过', '审核驳回'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1.5">活动状态</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-32 px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition cursor-pointer"
            >
              {['全部', '未开始', '进行中', '已结束'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <button
            onClick={() => { setKeyword(''); setAuditFilter('全部'); setStatusFilter('全部'); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <RotateCcw size={13} /> 重置
          </button>
        </div>
      </div>

      {/* 列表 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
            {meta.title}（{filtered.length}）
          </div>
          {!meta.isAudit && (
            <button
              onClick={() => openEdit()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-600 text-white text-xs font-semibold shadow-sm hover:bg-primary-700 transition cursor-pointer"
            >
              <Plus size={14} /> 新增{meta.isPromotion ? '促销政策' : '固定政策'}
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">序号</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">{meta.isPromotion ? '促销政策名称' : '名称'}</th>
                {meta.isPromotion ? (
                  <>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">创建人</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">创建时间</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">团队</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">产品</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">通道</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">银行</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">区域</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">备注</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">{meta.isAudit ? '政策起止日期' : '活动起止日期'}</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">活动状态</th>
                  </>
                ) : (
                  <>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">产品名称</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">申请人</th>
                    <th className="px-4 py-3 text-left font-medium whitespace-nowrap">申请时间</th>
                  </>
                )}
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">审核人</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">审核时间</th>
                {!meta.isPromotion && <th className="px-4 py-3 text-left font-medium whitespace-nowrap">生效时间</th>}
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">审核状态</th>
                {!meta.isPromotion && <th className="px-4 py-3 text-left font-medium whitespace-nowrap">使用状态</th>}
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={16} className="px-4 py-10 text-center text-slate-400">暂无数据</td>
                </tr>
              ) : filtered.map((row, idx) => (
                <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                  <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-100 whitespace-nowrap">{row.name}</td>
                  {meta.isPromotion ? (
                    <>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300">{row.creator}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.createTime}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 whitespace-nowrap">{row.team}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 max-w-[180px]">{row.products.join('、')}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 whitespace-nowrap">{row.channel}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 max-w-[200px] truncate">{row.bank}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 max-w-[200px] truncate">{row.region}</td>
                      <td className="px-4 py-3 text-slate-500 max-w-[160px] truncate">{row.remark || '—'}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.period}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[11px] font-medium">
                          {row.activityStatus}
                        </span>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 max-w-[260px]">{row.products.join('、')}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-zinc-300">{row.applicant}</td>
                      <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.applyTime}</td>
                    </>
                  )}
                  <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 whitespace-nowrap">{row.auditor}</td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.auditTime}</td>
                  {!meta.isPromotion && <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.effectiveTime}</td>}
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${AUDIT_BADGE[row.auditStatus]}`}>
                      {row.auditStatus}
                    </span>
                  </td>
                  {!meta.isPromotion && (
                    <td className="px-4 py-3 text-slate-600 dark:text-zinc-300 whitespace-nowrap">{row.usageStatus}</td>
                  )}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {row.canAddChild && (
                        <button onClick={() => openEdit(row)} className="text-primary-600 hover:text-primary-700 font-medium cursor-pointer">添加</button>
                      )}
                      {meta.isPromotion && (
                        <button onClick={() => openEdit(row)} className="text-primary-600 hover:text-primary-700 font-medium cursor-pointer">
                          修改下级政策
                        </button>
                      )}
                      {meta.isPromotion && (
                        <button onClick={() => setHistoryTarget(row)} className="text-slate-500 hover:text-slate-700 font-medium cursor-pointer">
                          修改记录
                        </button>
                      )}
                      {meta.isAudit && row.auditStatus === '待审核' && (
                        <>
                          <button onClick={() => approve(row)} className="text-emerald-600 hover:text-emerald-700 font-medium cursor-pointer">审核</button>
                          <button onClick={() => { setRejectTarget(row); setRejectReason(''); }} className="text-rose-600 hover:text-rose-700 font-medium cursor-pointer">驳回</button>
                        </>
                      )}
                      {meta.isAudit && row.auditStatus === '审核驳回' && (
                        <button onClick={() => setReasonTarget(row)} className="text-slate-500 hover:text-slate-700 font-medium cursor-pointer">驳回原因</button>
                      )}
                      <button onClick={() => openDetail(row)} className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-800 dark:text-zinc-300 font-medium cursor-pointer">
                        <Eye size={12} /> 详情
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 驳回原因查看 */}
      {reasonTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4" onClick={() => setReasonTarget(null)}>
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">驳回原因 · {reasonTarget.name}</h3>
              <button onClick={() => setReasonTarget(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">关闭</button>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-300 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 px-3 py-2.5">
              {reasonTarget.rejectReason || '—'}
            </p>
            <div className="flex justify-end">
              <button onClick={() => setReasonTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer">关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* 驳回原因填写 */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <XCircle size={18} className="text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">驳回「{rejectTarget.name}」</h3>
            </div>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="请输入驳回原因（必填）"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition resize-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer">
                取消
              </button>
              <button onClick={submitReject} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer">
                确认驳回
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 修改记录 */}
      {historyTarget && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4" onClick={() => setHistoryTarget(null)}>
          <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2">
              <History size={16} className="text-primary-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">修改记录 · {historyTarget.name}</h3>
            </div>
            <ul className="space-y-2 text-xs">
              {[
                ['2026-09-12 10:24', '王审核', '调整「碰一下云音箱」激活奖金额 30 → 50 元'],
                ['2026-09-05 16:40', 'lull', '新增达标奖第二、第三阶段'],
                ['2026-08-28 09:12', 'lull', '创建政策并提交审核'],
              ].map(([time, user, text]) => (
                <li key={time} className="flex gap-3 rounded-xl bg-slate-50 dark:bg-zinc-800/70 px-3 py-2">
                  <span className="text-slate-400 whitespace-nowrap">{time}</span>
                  <span className="text-slate-500 w-14 shrink-0">{user}</span>
                  <span className="text-slate-700 dark:text-zinc-200">{text}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <button onClick={() => setHistoryTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer">关闭</button>
            </div>
          </div>
        </div>
      )}

      {/* 轻提示 */}
      {toast && (
        <div className="fixed left-1/2 top-6 z-[140] -translate-x-1/2 rounded-xl bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl">
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={13} /> {toast}</span>
        </div>
      )}

      {!meta.isAudit && (
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <GitBranch size={12} />
          支持「添加」下级政策、审核状态与使用状态跟踪；进入详情或审核可查看完整政策配置。
        </div>
      )}
    </div>
  );
}
