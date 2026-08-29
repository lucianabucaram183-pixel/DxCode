import { useEffect, useMemo, useState, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import { getMerchantsForVerify } from './MerchantList';
import type { Merchant } from './MerchantList';

interface XingyeRow extends Merchant {
  verifyTime?: string;
}

const str = (v: unknown) => (v == null ? '' : String(v));

/**
 * 异常类型（可多选）：依据统一社会信用代码确定性派生，
 * 可能出现「商户名称」「三方商户号」单项，或两者同时命中。
 */
export function computeAnomalyTypes(m: XingyeRow): string[] {
  const code = m.businessLicense || `91${String(m.id).padStart(16, '0')}`;
  const h = [...code].reduce((a, c) => a + c.charCodeAt(0), 0);
  const types: string[] = [];
  if (h % 2 === 0) types.push('商户名称');
  if (h % 3 !== 0) types.push('三方商户号');
  return types;
}

/** 不同类型使用不同配色：商户名称=青色，三方商户号=橙色，全部=紫色 */
const ANOMALY_TYPE_STYLE: Record<string, string> = {
  商户名称: 'bg-teal-50 text-teal-600 border-teal-200',
  三方商户号: 'bg-orange-50 text-orange-600 border-orange-200',
  全部: 'bg-purple-50 text-purple-600 border-purple-200',
};

/** 异常类型筛选项 */
const ANOMALY_TYPE_OPTIONS = [
  { value: '', label: '全部异常类型' },
  { value: '商户名称', label: '商户名称' },
  { value: '三方商户号', label: '三方商户号' },
];

function exportRowsCsv(rows: XingyeRow[]) {
  if (rows.length === 0) return;
  const header = [
    '商户ID', '创建时间', '商户名称', '经营名称', '联系人', '联系电话',
    '聚合商户号', '商户类型', '哆鑫宝账号', '业务员信息', '所属团队',
    '三方商户号', '异常类型', '校验时间',
  ];
  const lines = rows.map((m) => [
    str(m.id), str(m.createTime), str(m.merchantName), str(m.operatingName),
    str(m.legalPerson), str(m.contactPhone), str(m.aggregatedMerchantId),
    str(m.merchantType), str(m.duoxinbaoAccount), str(m.salesPerson),
    str(m.teamName), str(m.thirdPartyMerchantId), computeAnomalyTypes(m).join('、'),
    str(m.verifyTime),
  ]);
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

export default function MerchantXingyeAnomalyPage() {
  const [rows, setRows] = useState<XingyeRow[]>([]);

  const [f, setF] = useState({
    merchantName: '', operatingName: '', id: '', aggregatedMerchantId: '',
    legalPerson: '', duoxinbaoAccount: '', salesPersonAccount: '', teamName: '',
    createStart: '', createEnd: '', verifyStart: '', verifyEnd: '', anomalyType: '',
  });

  // 分页
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPageInput, setJumpPageInput] = useState('');

  useEffect(() => {
    setRows(getMerchantsForVerify() as XingyeRow[]);
  }, []);

  const teamOptions = useMemo(() => {
    const set = new Set(rows.map((r) => str(r.teamName)).filter(Boolean));
    return [{ value: '', label: '全部团队' }, ...Array.from(set).map((t) => ({ value: t, label: t }))];
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter((m) => {
      if (f.merchantName && !str(m.merchantName).includes(f.merchantName)) return false;
      if (f.operatingName && !str(m.operatingName).includes(f.operatingName)) return false;
      if (f.id && !str(m.id).includes(f.id)) return false;
      if (f.aggregatedMerchantId && !str(m.aggregatedMerchantId).includes(f.aggregatedMerchantId)) return false;
      if (f.legalPerson && !str(m.legalPerson).includes(f.legalPerson)) return false;
      if (f.duoxinbaoAccount && !str(m.duoxinbaoAccount).includes(f.duoxinbaoAccount)) return false;
      if (f.salesPersonAccount && !str(m.salesPersonAccount).includes(f.salesPersonAccount)) return false;
      if (f.teamName && str(m.teamName) !== f.teamName) return false;
      if (f.createStart && str(m.createTime) < f.createStart) return false;
      if (f.createEnd && str(m.createTime) > f.createEnd + ' 23:59:59') return false;
      if (f.verifyStart && str(m.verifyTime || '') < f.verifyStart) return false;
      if (f.verifyEnd && str(m.verifyTime || '') > f.verifyEnd + ' 23:59:59') return false;
      if (f.anomalyType && !computeAnomalyTypes(m).includes(f.anomalyType)) return false;
      return true;
    });
  }, [rows, f]);

  // 筛选执行：回到第一页
  const handleSearch = () => setCurrentPage(1);
  const reset = () => {
    setF({
      merchantName: '', operatingName: '', id: '', aggregatedMerchantId: '',
      legalPerson: '', duoxinbaoAccount: '', salesPersonAccount: '', teamName: '',
      createStart: '', createEnd: '', verifyStart: '', verifyEnd: '', anomalyType: '',
    });
    setCurrentPage(1);
  };
  const set = (k: keyof typeof f, v: string) => setF((prev) => ({ ...prev, [k]: v }));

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
            <Field label="所属团队"><M3Select value={f.teamName} onChange={(v) => set('teamName', v)} options={teamOptions} placeholder="选择所属团队" /></Field>
            <Field label="创建时间"><DateRangePicker startDate={f.createStart} endDate={f.createEnd} onChange={(s, e) => { set('createStart', s); set('createEnd', e); }} placeholder="选择创建时间" /></Field>
            <Field label="校验时间"><DateRangePicker startDate={f.verifyStart} endDate={f.verifyEnd} onChange={(s, e) => { set('verifyStart', s); set('verifyEnd', e); }} placeholder="选择校验时间" /></Field>
            <Field label="异常类型"><M3Select value={f.anomalyType} onChange={(v) => set('anomalyType', v)} options={ANOMALY_TYPE_OPTIONS} placeholder="选择异常类型" /></Field>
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
          <button onClick={() => exportRowsCsv(paginated)} disabled={paginated.length === 0} className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-1.5 rounded text-sm transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
            <Download size={14} className="mr-1.5" />
            导出数据
          </button>
        </div>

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
                          // 同时命中「商户名称」与「三方商户号」时统一展示为「全部」
                          const labels = types.length >= 2 ? ['全部'] : types;
                          return (
                            <div className="flex flex-wrap items-center gap-1">
                              {labels.map((t) => (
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

    </div>
  );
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
