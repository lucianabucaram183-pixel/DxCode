import { useEffect, useMemo, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, Download, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';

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

/** 以郑分回传的三方商户号作为检索键（缺失时按 id 兜底） */
function resolveThirdPartyNo(m: XingyeRow): string {
  const no = m?.thirdPartyMerchantId ? String(m.thirdPartyMerchantId).trim() : '';
  return no || `88${String(m?.id || '0').padStart(16, '0')}`;
}

/** 依据郑分回传的三方商户号，从郑分与总行两侧调取数据并生成比对快照
 *
 * 业务链路：商户在总行入网后生成正确的三方商户号，郑州分行手动填写并传回系统；
 * 系统拿郑分填写的三方商户号去总行调取数据，与郑分侧回传数据比对。
 * 郑分手动填写有填错几率：填错的三方商户号大几率在总行查不到（找不到商户），
 * 小几率恰好是另一个商户的三方商户号（显示错误的商户名称）。
 */
function buildBankCompare(m: XingyeRow): BankCompare {
  try {
    const no = resolveThirdPartyNo(m);
    const zz = getZhengzhouBankData(no);
    const ho = getHeadOfficeBankData(no);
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
 * 校验结果：本表仅收录「郑分与总行比对不一致」的商户，故列表中的商户均为不一致者。
 * - 表头「商户名称」为郑分侧回传覆盖后的值；校验结果展示与表头对比出「错误的商户名称」，即总行侧商户名称；
 * - 若郑分/总行任意一侧数据缺失（查不到该商户），则显示「找不到商户」（实际数据占比约 90%）。
 */
export function computeVerifyResult(m: XingyeRow): string {
  if (!m.bank) return '找不到商户';
  const types = computeAnomalyTypes(m);
  if (types.length === 0) return '找不到商户';
  const name = str(m.bank.hoMerchantName);
  return name || '找不到商户';
}

function exportRowsCsv(rows: XingyeRow[]) {
  if (rows.length === 0) return;
  // 导出字段与列表展示完全一致
  const header = [
    '商户ID', '创建时间', '商户名称', '经营名称', '联系人', '联系电话',
    '聚合商户号', '业务员信息', '所属团队', '三方商户号', '校验时间', '校验结果',
  ];
  const lines = rows.map((m) => {
    const cells = [
      str(m.id), str(m.createTime), str(m.merchantName), str(m.operatingName),
      str(m.legalPerson), str(m.contactPhone), str(m.aggregatedMerchantId),
      str(m.salesPerson), str(m.teamName), str(m.thirdPartyMerchantId),
      str(m.verifyTime), computeVerifyResult(m),
    ];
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

const inputCls = 'w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition';
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (<div><label className="block text-xs font-medium text-gray-500 dark:text-zinc-400 mb-1.5">{label}</label>{children}</div>);
}
function Th({ children }: { children: ReactNode }) {
  return <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-zinc-300 whitespace-nowrap">{children}</th>;
}
function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3 text-gray-700 dark:text-zinc-300 whitespace-nowrap">{children}</td>;
}

function MerchantXingyeAnomalyPageContent() {
  const [rows, setRows] = useState<XingyeRow[]>([]);

  const [f, setF] = useState({
    merchantName: '', operatingName: '', id: '', aggregatedMerchantId: '',
    legalPerson: '', salesPersonAccount: '', teamName: '',
    createStart: '', createEnd: '', verifyStart: '', verifyEnd: '',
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
        if (f.salesPersonAccount && !str(m.salesPersonAccount).toLowerCase().includes(f.salesPersonAccount.toLowerCase())) return false;
        if (f.teamName && str(m.teamName) !== f.teamName) return false;
        if (f.createStart && str(m.createTime) < f.createStart) return false;
        if (f.createEnd && str(m.createTime) > f.createEnd + ' 23:59:59') return false;
        if (f.verifyStart && str(m.verifyTime || '') < f.verifyStart) return false;
        if (f.verifyEnd && str(m.verifyTime || '') > f.verifyEnd + ' 23:59:59') return false;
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
      legalPerson: '', salesPersonAccount: '', teamName: '',
      createStart: '', createEnd: '', verifyStart: '', verifyEnd: '',
    });
    setCurrentPage(1);
  };
  const set = (k: keyof typeof f, v: string | string[]) => setF((prev) => ({ ...prev, [k]: v }));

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
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* 筛选区 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200/80 dark:border-zinc-800 p-5 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4">
          <Field label="商户名称"><input value={f.merchantName} onChange={(e) => set('merchantName', e.target.value)} placeholder="输入商户名称" className={inputCls} /></Field>
          <Field label="经营名称"><input value={f.operatingName} onChange={(e) => set('operatingName', e.target.value)} placeholder="输入经营名称" className={inputCls} /></Field>
          <Field label="商户ID"><input value={f.id} onChange={(e) => set('id', e.target.value)} placeholder="输入商户ID" className={inputCls} /></Field>
          <Field label="聚合商户号"><input value={f.aggregatedMerchantId} onChange={(e) => set('aggregatedMerchantId', e.target.value)} placeholder="输入聚合商户号" className={inputCls} /></Field>
          <Field label="法人信息"><input value={f.legalPerson} onChange={(e) => set('legalPerson', e.target.value)} placeholder="输入法人信息" className={inputCls} /></Field>
          <Field label="业务员账号"><input value={f.salesPersonAccount} onChange={(e) => set('salesPersonAccount', e.target.value)} placeholder="输入业务员账号" className={inputCls} /></Field>
          <Field label="所属团队"><M3Select value={f.teamName} onChange={(v) => set('teamName', v)} options={teamOptions} placeholder="选择所属团队" searchable={false} /></Field>
          <Field label="创建时间"><DateRangePicker startDate={f.createStart} endDate={f.createEnd} onChange={(s, e) => { set('createStart', s); set('createEnd', e); }} placeholder="选择创建时间" /></Field>
          <Field label="校验时间"><DateRangePicker startDate={f.verifyStart} endDate={f.verifyEnd} onChange={(s, e) => { set('verifyStart', s); set('verifyEnd', e); }} placeholder="选择校验时间" /></Field>
        </div>
        <div className="flex items-center justify-end gap-3 mt-4">
          <button onClick={handleSearch} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition flex items-center gap-2 cursor-pointer shadow-xs">
            <Search size={15} /> 筛选
          </button>
          <button onClick={reset} className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 dark:text-zinc-300 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 transition cursor-pointer">重置</button>
        </div>
      </div>

      {/* 列表标题行 */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h2 className="text-base font-bold text-gray-800 dark:text-zinc-100">校验异常商户数据列表</h2>
          <span className="text-sm text-gray-400 dark:text-zinc-500">共 {filtered.length} 条</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => exportRowsCsv(paginated)} disabled={paginated.length === 0} className="border border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-200 px-4 py-1.5 rounded-xl text-sm font-semibold transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-2xs">
            <Download size={14} className="mr-1.5" />
            导出数据
          </button>
        </div>
      </div>
      <p className="flex items-start gap-2 text-sm text-gray-500 dark:text-zinc-400">
        <Info size={16} className="mt-0.5 shrink-0 text-blue-500" />
        <span>
          说明：系统依据三方商户号自动比对兴业银行郑州分行与总行的商户数据，两侧数据不一致时，记录本表中，比对一致时将移出该表。
        </span>
      </p>

      {/* 动态表 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200/80 dark:border-zinc-800">
              <tr>
                <Th>商户ID</Th><Th>创建时间</Th><Th>商户名称</Th><Th>经营名称</Th><Th>联系人</Th><Th>联系电话</Th><Th>聚合商户号</Th><Th>业务员信息</Th><Th>所属团队</Th><Th>三方商户号</Th><Th>校验时间</Th><Th>校验结果</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800/80">
              {paginated.length === 0 ? (
                <tr><td colSpan={12} className="text-center text-sm text-gray-400 dark:text-zinc-500 py-16">暂无符合条件的商户</td></tr>
              ) : (
                paginated.map((m) => (
                  <tr key={m.id} className="hover:bg-orange-50/40 dark:hover:bg-orange-950/20 transition-colors">
                    <Td>{m.id}</Td>
                    <Td>{m.createTime}</Td>
                    <Td>{m.merchantName}</Td>
                    <Td>{m.operatingName}</Td>
                    <Td>{m.legalPerson || '—'}</Td>
                    <Td>{m.contactPhone}</Td>
                    <Td>{m.aggregatedMerchantId}</Td>
                    <Td>{m.salesPerson || '—'}</Td>
                    <Td>{m.teamName || '—'}</Td>
                    <Td>{m.thirdPartyMerchantId || '—'}</Td>
                    <Td>{m.verifyTime || '—'}</Td>
                    <Td>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800">
                        {computeVerifyResult(m)}
                      </span>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 分页 */}
        <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200/80 dark:border-zinc-800 bg-[#fbfcfd] dark:bg-zinc-800/40">
          <div className="flex items-center text-xs text-gray-500 dark:text-zinc-400 space-x-1">
            <span>{filtered.length === 0 ? '0-0' : `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filtered.length)}`} 共 {filtered.length.toLocaleString()}条</span>
            <div className="flex items-center ml-4 space-x-1">
              <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="w-7 h-7 border border-gray-200 dark:border-zinc-700 flex items-center justify-center rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"><ChevronLeft size={14} /></button>
              {getPageNumbers().map((page, idx) =>
                typeof page === 'string' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-gray-300 dark:text-zinc-600">...</span>
                ) : (
                  <button key={page} onClick={() => handlePageChange(page)} className={`w-7 h-7 border border-gray-200 dark:border-zinc-700 flex items-center justify-center rounded-lg text-xs hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors ${page === currentPage ? 'border-primary-600 bg-primary-600 text-white shadow-xs' : 'text-gray-600 dark:text-zinc-300'}`}>{page}</button>
                )
              )}
              <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="w-7 h-7 border border-gray-200 dark:border-zinc-700 flex items-center justify-center rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"><ChevronRight size={14} /></button>
            </div>
            <div className="flex items-center ml-4">
              <select value={pageSize} onChange={(e) => handlePageSizeChange(Number(e.target.value))} className="border border-gray-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs outline-none bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 font-medium">
                <option value={10}>10条/页</option>
                <option value={20}>20条/页</option>
                <option value={50}>50条/页</option>
              </select>
            </div>
            <div className="flex items-center ml-4 space-x-1">
              <span className="text-gray-400 dark:text-zinc-500">跳至</span>
              <input className="w-10 h-7 border border-gray-300 dark:border-zinc-700 rounded-lg text-center outline-none focus:border-primary-500 bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 font-medium" value={jumpPageInput} placeholder={String(currentPage)} onChange={(e) => setJumpPageInput(e.target.value.replace(/\D/g, ''))} onKeyDown={handleJumpKeyDown} onBlur={handleJumpPage} />
              <span className="text-gray-400 dark:text-zinc-500">页</span>
            </div>
          </div>
        </div>
      </div>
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
