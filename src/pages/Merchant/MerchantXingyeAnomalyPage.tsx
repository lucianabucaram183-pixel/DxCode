import { useEffect, useMemo, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, Download, Info, CheckCircle2, X, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { getMerchantsForVerify } from './MerchantList';
import type { Merchant } from './MerchantList';
import { useOrgStore } from '../../store/useOrgStore';
import { getZhengzhouBankData, getHeadOfficeBankData } from '../../utils/merchantBankData';
import ErrorBoundary from '../../components/common/ErrorBoundary';

interface BankCompare {
  /** 兴业银行郑州分行（简称郑分） */
  zzMerchantName: string;
  zzThirdPartyNo: string;
  /** 兴业银行总行（简称总行） */
  hoMerchantName: string;
  hoThirdPartyNo: string;
}

interface XingyeRow extends Merchant {
  verifyTime?: string;
  /** 郑分与总行的比对快照（用于列表展示与导出） */
  bank?: BankCompare;
}

const str = (v: unknown) => (v == null ? '' : String(v));

/** 统一社会信用代码兜底：缺失时按 id 兜底，确保能派生银行侧数据 */
function resolveLicense(m: XingyeRow): string {
  const lic = m?.businessLicense ? String(m.businessLicense).trim() : '';
  return lic || `91${String(m?.id || '0').padStart(16, '0')}`;
}

/** 依据统一社会信用代码，从郑分与总行两侧调取数据并生成比对快照 */
function buildBankCompare(m: XingyeRow): BankCompare {
  try {
    const code = resolveLicense(m);
    const zz = getZhengzhouBankData(code);
    const ho = getHeadOfficeBankData(code);
    return {
      zzMerchantName: zz?.merchantName || '',
      zzThirdPartyNo: zz?.thirdPartyMerchantNo || '',
      hoMerchantName: ho?.merchantName || '',
      hoThirdPartyNo: ho?.thirdPartyMerchantNo || '',
    };
  } catch (err) {
    console.error('buildBankCompare error for merchant:', m?.id, err);
    return {
      zzMerchantName: String(m?.merchantName || ''),
      zzThirdPartyNo: String(m?.thirdPartyMerchantId || ''),
      hoMerchantName: String(m?.merchantName || ''),
      hoThirdPartyNo: String(m?.thirdPartyMerchantId || ''),
    };
  }
}

/**
 * 异常类型：依据「郑分回传数据」与「总行调取数据」逐项比对得出，
 * 可能出现「商户名称」「三方商户号」单项，或两者同时命中（展示为「全部」）。
 */
export function computeAnomalyTypes(m: XingyeRow): string[] {
  if (!m || !m.bank) return [];
  const types: string[] = [];
  if (m.bank.zzMerchantName !== m.bank.hoMerchantName) types.push('商户名称');
  if (m.bank.zzThirdPartyNo !== m.bank.hoThirdPartyNo) types.push('三方商户号');
  return types;
}

/** 当前时间字符串（yyyy-MM-dd HH:mm:ss） */
function nowStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * 对单行执行校验：再次从总行与郑州分行调取最新数据并比对。
 * - 一致：以银行回传数据覆盖商户信息，并从本表移出；
 * - 不一致：保留在本表并更新对比快照与校验时间。
 * 注：演示中以一定概率模拟「三方是否已修正」，真实环境应调用银行接口重新拉取。
 */
function recompare(m: XingyeRow): { updated: XingyeRow; stillAnomaly: boolean } {
  const code = resolveLicense(m);
  const ho = getHeadOfficeBankData(code);
  const fixed = Math.random() < 0.7; // 模拟三方是否已完成修正
  const zzRaw = getZhengzhouBankData(code);
  const zz = fixed
    ? { ...zzRaw, merchantName: ho.merchantName, thirdPartyMerchantNo: ho.thirdPartyMerchantNo }
    : zzRaw;
  const bank: BankCompare = {
    zzMerchantName: zz.merchantName,
    zzThirdPartyNo: zz.thirdPartyMerchantNo,
    hoMerchantName: ho.merchantName,
    hoThirdPartyNo: ho.thirdPartyMerchantNo,
  };
  const updated: XingyeRow = { ...m, bank, verifyTime: nowStr() };
  const stillAnomaly = computeAnomalyTypes(updated).length > 0;
  if (!stillAnomaly) {
    // 一致：用银行回传（郑分/总行已对齐）数据覆盖
    updated.merchantName = zz.merchantName;
    updated.thirdPartyMerchantId = zz.thirdPartyMerchantNo;
  }
  return { updated, stillAnomaly };
}

/** 不同类型使用不同配色：商户名称=青色，三方商户号=橙色 */
const ANOMALY_TYPE_STYLE: Record<string, string> = {
  商户名称: 'bg-teal-50 text-teal-600 border-teal-200',
  三方商户号: 'bg-orange-50 text-orange-600 border-orange-200',
};

/** 异常类型筛选项 */
const ANOMALY_TYPE_OPTIONS = [
  { value: '商户名称', label: '商户名称' },
  { value: '三方商户号', label: '三方商户号' },
];

function exportRowsCsv(rows: XingyeRow[]) {
  if (rows.length === 0) return;
  // 汇总本次导出涉及的全部异常类型，决定需要输出哪些对比列
  const union = new Set<string>();
  rows.forEach((m) => computeAnomalyTypes(m).forEach((t) => union.add(t)));

  // 动态对比列：异常类型命中才追加「总行」一侧的字段（郑分数据即原商户名称/三方商户号列）
  const compareCols: string[] = [];
  if (union.has('商户名称')) {
    compareCols.push('总行商户名称');
  }
  if (union.has('三方商户号')) {
    compareCols.push('总行三方商户号');
  }

  const header = [
    '商户ID', '创建时间', '郑州分行商户名称', '经营名称', '联系人', '联系电话',
    '聚合商户号', '商户类型', '哆鑫宝账号', '业务员信息', '所属团队',
    '郑州分行三方商户号', '异常类型', '校验时间',
    ...compareCols,
  ];
  const lines = rows.map((m) => {
    const types = computeAnomalyTypes(m);
    // 注：m.merchantName / m.thirdPartyMerchantId 已是郑州分行回传覆盖后的值
    const cells = [
      str(m.id), str(m.createTime), str(m.merchantName), str(m.operatingName),
      str(m.legalPerson), str(m.contactPhone), str(m.aggregatedMerchantId),
      str(m.merchantType), str(m.duoxinbaoAccount), str(m.salesPerson),
      str(m.teamName), str(m.thirdPartyMerchantId), types.join('、'),
      str(m.verifyTime),
    ];
    if (m.bank) {
      if (union.has('商户名称')) {
        cells.push(m.bank.hoMerchantName);
      }
      if (union.has('三方商户号')) {
        cells.push(m.bank.hoThirdPartyNo);
      }
    } else {
      cells.push(...compareCols.map(() => ''));
    }
    return cells;
  });
  const csv = [header, ...lines]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `兴业异常商户表_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const inputCls = 'w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition';
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (<div><label className="block text-xs font-medium text-gray-500 mb-1.5">{label}</label>{children}</div>);
}
function Th({ children }: { children: ReactNode }) {
  return <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">{children}</th>;
}
function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{children}</td>;
}

function MerchantXingyeAnomalyPageContent() {
  const [rows, setRows] = useState<XingyeRow[]>([]);
  // 批量校验反馈状态
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');
  // 批量校验结果弹窗：一致（已移出）/ 不一致的明细
  const [verifyResult, setVerifyResult] = useState<{ consistent: XingyeRow[]; inconsistent: XingyeRow[] } | null>(null);
  // 弹窗内两类数据的分页状态
  const [consPage, setConsPage] = useState(1);
  const [consSize, setConsSize] = useState(10);
  const [incPage, setIncPage] = useState(1);
  const [incSize, setIncSize] = useState(10);

  const [f, setF] = useState({
    merchantName: '', operatingName: '', id: '', aggregatedMerchantId: '',
    legalPerson: '', duoxinbaoAccount: '', salesPersonAccount: '', teamName: '',
    createStart: '', createEnd: '', verifyStart: '', verifyEnd: '', anomalyType: [] as string[],
  });

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPageInput, setJumpPageInput] = useState('');

  useEffect(() => {
    try {
      // 生成对比快照，并仅保留「郑分与总行数据不一致」的商户（一致者不显示在本表）
      const raw = (getMerchantsForVerify() || []) as XingyeRow[];
      const withBank = raw.map((m) => {
        try {
          const bank = buildBankCompare(m);
          return { ...m, bank };
        } catch (err) {
          console.error('buildBankCompare error for merchant:', m?.id, err);
          return m;
        }
      });
      setRows(withBank.filter((m) => computeAnomalyTypes(m).length > 0));
    } catch (e) {
      console.error('Failed to init Xingye anomaly rows:', e);
      setRows([]);
    }
  }, []);

  // 所属团队筛选项来自组织架构中的「集团」层级
  const teamOptions = useMemo(() => {
    try {
      const orgs = useOrgStore.getState()?.organizations;
      const groups = Array.isArray(orgs) ? orgs.filter((o) => o && o.orgLevel === '集团') : [];
      return [
        { value: '', label: '全部团队' },
        ...groups.map((g) => ({ value: String(g.orgName || ''), label: String(g.orgName || '') })),
      ];
    } catch (e) {
      console.error('Failed to load teamOptions:', e);
      return [{ value: '', label: '全部团队' }];
    }
  }, []);

  const filtered = useMemo(() => {
    try {
      return (rows || []).filter((m) => {
        if (!m) return false;
        if (f.merchantName && !str(m.merchantName).toLowerCase().includes(f.merchantName.toLowerCase())) return false;
        if (f.operatingName && !str(m.operatingName).toLowerCase().includes(f.operatingName.toLowerCase())) return false;
        if (f.id && !str(m.id).toLowerCase().includes(f.id.toLowerCase())) return false;
        if (f.aggregatedMerchantId && !str(m.aggregatedMerchantId).toLowerCase().includes(f.aggregatedMerchantId.toLowerCase())) return false;
        if (f.legalPerson && !str(m.legalPerson).toLowerCase().includes(f.legalPerson.toLowerCase())) return false;
        if (f.duoxinbaoAccount && !str(m.duoxinbaoAccount).toLowerCase().includes(f.duoxinbaoAccount.toLowerCase())) return false;
        if (f.salesPersonAccount && !str(m.salesPersonAccount).toLowerCase().includes(f.salesPersonAccount.toLowerCase())) return false;
        if (f.teamName && str(m.teamName) !== f.teamName) return false;
        if (f.createStart && str(m.createTime) < f.createStart) return false;
        if (f.createEnd && str(m.createTime) > f.createEnd + ' 23:59:59') return false;
        if (f.verifyStart && str(m.verifyTime || '') < f.verifyStart) return false;
        if (f.verifyEnd && str(m.verifyTime || '') > f.verifyEnd + ' 23:59:59') return false;
        // 多选异常类型：选中后仅保留命中任一选中类型的行（未选则不过滤）
        if (f.anomalyType && f.anomalyType.length > 0 && !computeAnomalyTypes(m).some((t) => f.anomalyType.includes(t))) return false;
        return true;
      });
    } catch (e) {
      console.error('Error filtering Xingye anomaly rows:', e);
      return [];
    }
  }, [rows, f]);

  // 筛选执行：回到第一页
  const handleSearch = () => setCurrentPage(1);
  const reset = () => {
    setF({
      merchantName: '', operatingName: '', id: '', aggregatedMerchantId: '',
      legalPerson: '', duoxinbaoAccount: '', salesPersonAccount: '', teamName: '',
      createStart: '', createEnd: '', verifyStart: '', verifyEnd: '', anomalyType: [] as string[],
    });
    setCurrentPage(1);
  };
  const set = (k: keyof typeof f, v: string | string[]) => setF((prev) => ({ ...prev, [k]: v }));

  // 批量校验：三阶段反馈（调取出数据 → 比对数据中 → 比对完成），
  // 比对完成后弹出结果弹窗，按一致/不一致分类展示，一致者自动移出本表
  const handleVerifyAll = () => {
    if (verifying || filtered.length === 0) return;
    const targets = filtered; // 本次参与比对的商户
    setVerifying(true);
    setVerifyMsg('正在调取数据中…');
    setTimeout(() => {
      setVerifyMsg('比对数据中…');
      setTimeout(() => {
        const consistent: XingyeRow[] = [];
        const inconsistent: XingyeRow[] = [];
        for (const r of targets) {
          const { updated, stillAnomaly } = recompare(r);
          if (stillAnomaly) inconsistent.push(updated);
          else consistent.push(updated); // 一致：覆盖后移出
        }
        // 更新列表：仅保留不一致的商户
        setRows((prev) => {
          const targetIds = new Set(targets.map((t) => t.id));
          const untouched = prev.filter((r) => !targetIds.has(r.id));
          return [...untouched, ...inconsistent];
        });
        setVerifying(false);
        setVerifyMsg('');
        // 弹出结果弹窗，并重置分页
        setConsPage(1);
        setConsSize(10);
        setIncPage(1);
        setIncSize(10);
        setVerifyResult({ consistent, inconsistent });
      }, 900);
    }, 900);
  };

  // 分页
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getPageNumbers = (): (number | string)[] => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 4) {
      for (let i = 1; i <= 5; i++) pages.push(i);
      pages.push('...');
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1);
      pages.push('...');
      for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('...');
      for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
      pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };
  const handlePageChange = (p: number) => { if (p >= 1 && p <= totalPages) setCurrentPage(p); };
  const handlePageSizeChange = (size: number) => { setPageSize(size); setCurrentPage(1); };
  const handleJumpPage = () => {
    const t = parseInt(jumpPageInput, 10);
    if (!isNaN(t)) handlePageChange(t);
    setJumpPageInput('');
  };
  const handleJumpKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') handleJumpPage(); };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* 筛选区 */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4">
            <Field label="商户名称"><input value={f.merchantName} onChange={(e) => set('merchantName', e.target.value)} placeholder="输入商户名称" className={inputCls} /></Field>
            <Field label="经营名称"><input value={f.operatingName} onChange={(e) => set('operatingName', e.target.value)} placeholder="输入经营名称" className={inputCls} /></Field>
            <Field label="商户ID"><input value={f.id} onChange={(e) => set('id', e.target.value)} placeholder="输入商户ID" className={inputCls} /></Field>
            <Field label="聚合商户号"><input value={f.aggregatedMerchantId} onChange={(e) => set('aggregatedMerchantId', e.target.value)} placeholder="输入聚合商户号" className={inputCls} /></Field>
            <Field label="法人信息"><input value={f.legalPerson} onChange={(e) => set('legalPerson', e.target.value)} placeholder="输入法人信息" className={inputCls} /></Field>
            <Field label="哆鑫宝账号"><input value={f.duoxinbaoAccount} onChange={(e) => set('duoxinbaoAccount', e.target.value)} placeholder="输入哆鑫宝账号" className={inputCls} /></Field>
            <Field label="业务员账号"><input value={f.salesPersonAccount} onChange={(e) => set('salesPersonAccount', e.target.value)} placeholder="输入业务员账号" className={inputCls} /></Field>
            <Field label="所属团队"><M3Select value={f.teamName} onChange={(v) => set('teamName', v)} options={teamOptions} placeholder="选择所属团队" searchable={false} /></Field>
            <Field label="创建时间"><DateRangePicker startDate={f.createStart} endDate={f.createEnd} onChange={(s, e) => { set('createStart', s); set('createEnd', e); }} placeholder="选择创建时间" /></Field>
            <Field label="校验时间"><DateRangePicker startDate={f.verifyStart} endDate={f.verifyEnd} onChange={(s, e) => { set('verifyStart', s); set('verifyEnd', e); }} placeholder="选择校验时间" /></Field>
            <Field label="异常类型"><M3Select multiple value={f.anomalyType} onChange={(v) => set('anomalyType', v)} options={ANOMALY_TYPE_OPTIONS} placeholder="选择异常类型" searchable={false} /></Field>
          </div>
          <div className="flex items-center justify-end gap-3 mt-4">
            <button onClick={handleSearch} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition flex items-center gap-2">
              <Search size={15} /> 筛选
            </button>
            <button onClick={reset} className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition">重置</button>
          </div>
        </div>

        {/* 列表标题行 */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-bold text-gray-800">校验异常商户数据列表</h2>
            <span className="text-sm text-gray-400">共 {filtered.length} 条</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleVerifyAll} disabled={verifying || filtered.length === 0} className="border border-blue-300 hover:bg-blue-50 text-blue-600 px-4 py-1.5 rounded text-sm transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
              <RefreshCw size={14} className={`mr-1.5 ${verifying ? 'animate-spin' : ''}`} />
              {verifying ? '校验中…' : '批量校验'}
            </button>
            <button onClick={() => exportRowsCsv(paginated)} disabled={paginated.length === 0} className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-1.5 rounded text-sm transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
              <Download size={14} className="mr-1.5" />
              导出数据
            </button>
          </div>
        </div>
        <p className="mb-3 flex items-start gap-2 text-sm text-gray-400">
          <Info size={16} className="mt-0.5 shrink-0" />
          <span>
            说明：仅当兴业银行郑州分行与兴业银行总行传回的商户数据不一致时，该商户信息才会显示在本表中；当双方数据校验一致后，商户信息将自动移出本表。
          </span>
        </p>
        {verifyMsg && (
          <div className={`mb-3 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm ${verifying ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {verifying ? <RefreshCw size={15} className="animate-spin shrink-0" /> : <CheckCircle2 size={15} className="shrink-0" />}
            <span>{verifyMsg}</span>
          </div>
        )}

        {/* 动态表 */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <Th>商户ID</Th><Th>创建时间</Th><Th>商户名称</Th><Th>经营名称</Th><Th>联系人</Th><Th>联系电话</Th><Th>聚合商户号</Th><Th>商户类型</Th><Th>哆鑫宝账号</Th><Th>业务员信息</Th><Th>所属团队</Th><Th>三方商户号</Th><Th>异常类型</Th><Th>校验时间</Th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr><td colSpan={14} className="text-center text-sm text-gray-400 py-16">暂无符合条件的商户</td></tr>
                ) : (
                  paginated.map((m) => (
                    <tr key={m.id} className="border-t border-gray-100 hover:bg-orange-50/40">
                      <Td>{m.id}</Td>
                      <Td>{m.createTime}</Td>
                      <Td>{m.merchantName}</Td>
                      <Td>{m.operatingName}</Td>
                      <Td>{m.legalPerson || '—'}</Td>
                      <Td>{m.contactPhone}</Td>
                      <Td>{m.aggregatedMerchantId}</Td>
                      <Td>{m.merchantType || '—'}</Td>
                      <Td>{m.duoxinbaoAccount}</Td>
                      <Td>{m.salesPerson || '—'}</Td>
                      <Td>{m.teamName || '—'}</Td>
                      <Td>{m.thirdPartyMerchantId || '—'}</Td>
                      <td className="px-4 py-3">
                        {(() => {
                          const types = computeAnomalyTypes(m);
                          if (types.length === 0) return <span className="text-gray-400">—</span>;
                          // 命中多个时直接并列展示各标签（商户名称 + 三方商户号）
                          return (
                            <div className="flex flex-wrap items-center gap-1">
                              {types.map((t) => (
                                <span key={t} className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${ANOMALY_TYPE_STYLE[t] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>{t}</span>
                              ))}
                            </div>
                          );
                        })()}
                      </td>
                      <Td>{m.verifyTime || '—'}</Td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* 分页 */}
          <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200 bg-[#fbfcfd]">
            <div className="flex items-center text-xs text-gray-500 space-x-1">
              <span>{filtered.length === 0 ? '0-0' : `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filtered.length)}`} 共 {filtered.length.toLocaleString()}条</span>
              <div className="flex items-center ml-4 space-x-1">
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"><ChevronLeft size={14} /></button>
                {getPageNumbers().map((page, idx) =>
                  typeof page === 'string' ? (
                    <span key={`ellipsis-${idx}`} className="px-1 text-gray-300">...</span>
                  ) : (
                    <button key={page} onClick={() => handlePageChange(page)} className={`w-7 h-7 border border-gray-200 flex items-center justify-center rounded text-xs hover:bg-gray-50 ${page === currentPage ? 'border-primary-600 bg-primary-600 text-white shadow-sm' : 'text-gray-500'}`}>{page}</button>
                  )
                )}
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"><ChevronRight size={14} /></button>
              </div>
              <div className="flex items-center ml-4">
                <select value={pageSize} onChange={(e) => handlePageSizeChange(Number(e.target.value))} className="border border-gray-200 rounded px-2 py-1 text-xs outline-none bg-white font-medium">
                  <option value={10}>10条/页</option>
                  <option value={20}>20条/页</option>
                  <option value={50}>50条/页</option>
                </select>
              </div>
              <div className="flex items-center ml-4 space-x-1">
                <span className="text-gray-400">跳至</span>
                <input className="w-10 h-7 border border-gray-300 rounded text-center outline-none focus:border-primary-500 font-medium" value={jumpPageInput} placeholder={String(currentPage)} onChange={(e) => setJumpPageInput(e.target.value.replace(/\D/g, ''))} onKeyDown={handleJumpKeyDown} onBlur={handleJumpPage} />
                <span className="text-gray-400">页</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 批量校验结果弹窗 */}
      {verifyResult && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4" onClick={() => setVerifyResult(null)}>
          <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-base font-bold text-gray-800">批量校验结果</h3>
              <button
                onClick={() => setVerifyResult(null)}
                className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                aria-label="关闭"
              >
                <X size={18} />
              </button>
            </div>
            <div className="px-6 py-4 overflow-y-auto custom-scrollbar">
              {(() => {
                const { consistent, inconsistent } = verifyResult;
                const consSlice = consistent.slice((consPage - 1) * consSize, consPage * consSize);
                const incSlice = inconsistent.slice((incPage - 1) * incSize, incPage * incSize);
                return (
                  <div className="space-y-5">
                    <section>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-200">一致（已自动移出本表）</span>
                        <span className="text-sm text-gray-400">共 {consistent.length} 条</span>
                      </div>
                      {consistent.length === 0 ? (
                        <p className="text-sm text-gray-400">无</p>
                      ) : (
                        <>
                          <div className="overflow-hidden rounded-xl border border-gray-200">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50 text-gray-500">
                                <tr><th className="text-left font-medium px-4 py-2">商户名称</th><th className="text-left font-medium px-4 py-2">聚合商户号</th></tr>
                              </thead>
                              <tbody>
                                {consSlice.map((r) => (
                                  <tr key={r.id} className="border-t border-gray-100"><td className="px-4 py-2 text-gray-800">{str(r.merchantName)}</td><td className="px-4 py-2 text-gray-600">{str(r.aggregatedMerchantId)}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <Pagination
                            totalItems={consistent.length}
                            pageSize={consSize}
                            currentPage={consPage}
                            onPageChange={setConsPage}
                            onPageSizeChange={setConsSize}
                          />
                        </>
                      )}
                    </section>
                    <section>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-50 text-orange-600 border border-orange-200">不一致（仍保留在本表）</span>
                        <span className="text-sm text-gray-400">共 {inconsistent.length} 条</span>
                      </div>
                      {inconsistent.length === 0 ? (
                        <p className="text-sm text-gray-400">无</p>
                      ) : (
                        <>
                          <div className="overflow-hidden rounded-xl border border-gray-200">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50 text-gray-500">
                                <tr><th className="text-left font-medium px-4 py-2">商户名称</th><th className="text-left font-medium px-4 py-2">聚合商户号</th></tr>
                              </thead>
                              <tbody>
                                {incSlice.map((r) => (
                                  <tr key={r.id} className="border-t border-gray-100"><td className="px-4 py-2 text-gray-800">{str(r.merchantName)}</td><td className="px-4 py-2 text-gray-600">{str(r.aggregatedMerchantId)}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <Pagination
                            totalItems={inconsistent.length}
                            pageSize={incSize}
                            currentPage={incPage}
                            onPageChange={setIncPage}
                            onPageSizeChange={setIncSize}
                          />
                        </>
                      )}
                    </section>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function MerchantXingyeAnomalyPage() {
  return (
    <ErrorBoundary
      fallbackTitle="兴业异常商户表加载异常"
      fallbackMessage="页面在拉取或渲染数据时遇到意外错误，已由系统安全拦截保护。"
    >
      <MerchantXingyeAnomalyPageContent />
    </ErrorBoundary>
  );
}
