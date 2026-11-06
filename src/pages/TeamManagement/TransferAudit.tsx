import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, Download, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { useOrgStore, type TransferAuditRecord } from '../../store/useOrgStore';
import { useAuthStore } from '../../store/useAuthStore';

const DEFAULT_PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待审核', label: '待审核' },
  { value: '审核通过', label: '审核通过' },
  { value: '审核驳回', label: '审核驳回' },
];

const STATUS_STYLES: Record<string, string> = {
  待审核: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  审核通过: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  审核驳回: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 w-20 shrink-0 text-right">{label}：</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

const Th: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <th className={`px-4 py-3 text-left font-semibold text-slate-500 dark:text-zinc-400 whitespace-nowrap ${className || ''}`}>
    {children}
  </th>
);

const Td: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <td className={`px-4 py-3 text-slate-700 dark:text-zinc-300 whitespace-nowrap ${className || ''}`}>{children}</td>
);

/** 时间（YYYY-MM-DD HH:mm:ss）是否在日期区间内；'—' 视为不匹配 */
const inDateRange = (timeStr: string, range: [string, string] | null): boolean => {
  if (!range || !range[0] || !range[1]) return true;
  if (!timeStr || timeStr === '—') return false;
  const d = timeStr.slice(0, 10);
  return d >= range[0] && d <= range[1];
};

interface FilterState {
  account: string;
  orgName: string;
  orgSelect: string;
  status: string;
  contact: string;
  applicant: string;
  applyRange: [string, string] | null;
  auditRange: [string, string] | null;
}

const EMPTY_FILTERS: FilterState = {
  account: '',
  orgName: '',
  orgSelect: '全部',
  status: '全部',
  contact: '',
  applicant: '',
  applyRange: null,
  auditRange: null,
};

/** 转移审核：批量转移申请（分公司/运营中心级提交）由操作人的上级在此审核生效 */
const TransferAudit: React.FC = () => {
  const transferAudits = useOrgStore((state) => state.transferAudits);
  const organizations = useOrgStore((state) => state.organizations);
  const approveTransferAudit = useOrgStore((state) => state.approveTransferAudit);
  const rejectTransferAudit = useOrgStore((state) => state.rejectTransferAudit);
  const user = useAuthStore((state) => state.user);
  const currentUserName = user?.username || '系统管理员';

  // 权限：有机构归属的账号只看「本机构为审核上级」的申请；无归属/集团级账号可见全部
  const visibleAudits = useMemo(() => {
    if (!user?.orgId || user.orgLevel === '集团') return transferAudits;
    return transferAudits.filter((r) => r.approverOrgId === user.orgId);
  }, [transferAudits, user]);

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<FilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [modalRow, setModalRow] = useState<TransferAuditRecord | null>(null);
  const [modalMode, setModalMode] = useState<'audit' | 'detail'>('audit');
  const [rejectReason, setRejectReason] = useState('');
  const rejectValid = rejectReason.trim().length >= 5;

  const orgOptions = useMemo(
    () => [
      { value: '全部', label: '全部' },
      ...organizations.map((o) => ({ value: o.orgName, label: o.orgName })),
    ],
    [organizations]
  );

  /** 点「查询」后才真正过滤 */
  const filteredRows = useMemo(() => {
    return visibleAudits.filter((r) => {
      if (applied.account && !r.account.toLowerCase().includes(applied.account.trim().toLowerCase())) return false;
      if (applied.orgName && !r.sourceOrgName.includes(applied.orgName.trim())) return false;
      if (applied.orgSelect !== '全部' && r.sourceOrgName !== applied.orgSelect) return false;
      if (applied.status !== '全部' && r.status !== applied.status) return false;
      if (applied.contact && !(r.memberName.includes(applied.contact.trim()) || r.phone.includes(applied.contact.trim()))) return false;
      if (applied.applicant && !r.applicant.includes(applied.applicant.trim())) return false;
      if (!inDateRange(r.submitTime, applied.applyRange)) return false;
      if (!inDateRange(r.auditTime, applied.auditRange)) return false;
      return true;
    });
  }, [visibleAudits, applied]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  /** 待审核数量（用于提示「待审核记录需由分公司账号提交产生」） */
  const pendingAuditCount = useMemo(
    () => visibleAudits.filter((r) => r.status === '待审核').length,
    [visibleAudits]
  );

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  };

  /** 导出当前筛选结果（不受分页限制） */
  const handleExport = () => {
    const header = [
      '序号', '审核状态', '账号', '机构名称', '联系人', '机构等级', '推荐方名称', '所属分公司',
      '所属运营中心', '所属集团', '总入网数', '总销客数', '录入源', '申请人', '提交时间', '审核人', '审核时间', '备注',
    ];
    const rows = filteredRows.map((r, idx) => [
      idx + 1, r.status, r.account, r.sourceOrgName, r.memberName, r.phone, r.sourceOrgLevel, r.recommender,
      r.branchOffice, r.opsCenter, r.parentGroup, r.merchantCount, r.lockCount, r.entrySource,
      r.applicant, r.submitTime, r.auditor, r.auditTime, r.remark,
    ]);
    const sheet = XLSX.utils.aoa_to_sheet([header, ...rows]);
    sheet['!cols'] = [
      { wch: 6 }, { wch: 10 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 12 },
      { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 20 }, { wch: 20 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, '转移审核');
    XLSX.writeFile(workbook, `转移审核明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  /** 审核提交：通过→执行转移落库；驳回→成员留在原机构 */
  const handleAudit = (result: '审核通过' | '审核驳回') => {
    if (!modalRow) return;
    if (result === '审核通过') {
      approveTransferAudit(modalRow.id, currentUserName);
    } else {
      if (!rejectValid) return;
      rejectTransferAudit(modalRow.id, currentUserName, rejectReason.trim());
    }
    setModalRow(null);
  };

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white rounded-2xl border border-slate-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
          <Field label="账号">
            <input className={inputCls} placeholder="请输入手机" value={filters.account} onChange={(e) => setFilters({ ...filters, account: e.target.value })} />
          </Field>
          <Field label="机构名称">
            <input className={inputCls} placeholder="请输入" value={filters.orgName} onChange={(e) => setFilters({ ...filters, orgName: e.target.value })} />
          </Field>
          <Field label="所属机构">
            <M3Select value={filters.orgSelect} onChange={(v) => setFilters({ ...filters, orgSelect: (v as string) || '全部' })} options={orgOptions} />
          </Field>
          <Field label="审核状态">
            <M3Select value={filters.status} onChange={(v) => setFilters({ ...filters, status: (v as string) || '全部' })} options={STATUS_OPTIONS} searchable={false} />
          </Field>
          <Field label="联系人">
            <input className={inputCls} placeholder="请输入" value={filters.contact} onChange={(e) => setFilters({ ...filters, contact: e.target.value })} />
          </Field>
          <Field label="申请人">
            <input className={inputCls} placeholder="请输入" value={filters.applicant} onChange={(e) => setFilters({ ...filters, applicant: e.target.value })} />
          </Field>
          <Field label="申请时间">
            <DateRangePicker
              startDate={filters.applyRange?.[0] || undefined}
              endDate={filters.applyRange?.[1] || undefined}
              onChange={(s, e) => setFilters({ ...filters, applyRange: [s || '', e || ''] })}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <Field label="审核时间">
            <DateRangePicker
              startDate={filters.auditRange?.[0] || undefined}
              endDate={filters.auditRange?.[1] || undefined}
              onChange={(s, e) => setFilters({ ...filters, auditRange: [s || '', e || ''] })}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
        </div>
        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={() => {
              setApplied(filters);
              setPage(1);
            }}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 查询
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Download size={14} className="mr-1.5" /> 导出
          </button>
        </div>

        {/* 无待审核记录时的操作指引（待审核记录由分公司账号提交批量转移后产生） */}
        {pendingAuditCount === 0 && (
          <div className="mt-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100/80 dark:border-amber-900/30 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
            当前没有待审核的转移申请。转移申请需由分公司账号发起：切换到分公司账号（branch_admin）→「组织架构管理 &gt; 团队管理」→ 点击「批量转移」→ 点击「载入演示数据」并选择接收机构后提交，此处即出现待审核记录，可直接审核。
          </div>
        )}
      </div>

      {/* 表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#f8faff] dark:bg-zinc-800/50 border-b border-slate-200 dark:border-zinc-800">
              <tr>
                <Th>序号</Th>
                <Th>审核状态</Th>
                <Th>账号</Th>
                <Th>机构名称</Th>
                <Th>联系人</Th>
                <Th>手机号</Th>
                <Th>机构等级</Th>
                <Th>推荐方名称</Th>
                <Th>所属分公司</Th>
                <Th>所属运营中心</Th>
                <Th>所属集团</Th>
                <Th>总入网数</Th>
                <Th>总销客数</Th>
                <Th>录入源</Th>
                <Th>申请人</Th>
                <Th>提交时间</Th>
                <Th>审核人</Th>
                <Th>审核时间</Th>
                <Th>备注</Th>
                <Th className="sticky right-0 !text-right bg-[#f8faff] dark:bg-zinc-800 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">操作</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={20} className="px-4 py-10 text-center text-slate-400 dark:text-zinc-500">
                    暂无符合条件的转移审核记录
                  </td>
                </tr>
              ) : (
                pagedRows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <Td className="font-mono">{(safePage - 1) * pageSize + idx + 1}</Td>
                    <Td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_STYLES[row.status] || 'bg-slate-100 text-slate-500'}`}>
                        {row.status}
                      </span>
                    </Td>
                    <Td className="font-mono">{row.account}</Td>
                    <Td>{row.sourceOrgName}</Td>
                    <Td>{row.memberName}</Td>
                    <Td>{row.phone}</Td>
                    <Td>{row.sourceOrgLevel || '—'}</Td>
                    <Td>{row.recommender || '—'}</Td>
                    <Td>{row.branchOffice || '—'}</Td>
                    <Td>{row.opsCenter || '—'}</Td>
                    <Td>{row.parentGroup || '—'}</Td>
                    <Td className="text-center">{row.merchantCount}</Td>
                    <Td className="text-center">{row.lockCount}</Td>
                    <Td>{row.entrySource}</Td>
                    <Td>{row.applicant}</Td>
                    <Td className="font-mono">{row.submitTime}</Td>
                    <Td>{row.status === '待审核' ? '—' : row.auditor}</Td>
                    <Td className="font-mono">{row.status === '待审核' ? '—' : row.auditTime}</Td>
                    <Td className="max-w-40 truncate" >{row.remark || '—'}</Td>
                    <Td className="sticky right-0 text-right bg-white dark:bg-zinc-900 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-end gap-3">
                        {row.status === '待审核' && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalRow(row);
                              setModalMode('audit');
                              setRejectReason('');
                            }}
                            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors cursor-pointer"
                          >
                            审核
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setModalRow(row);
                            setModalMode('detail');
                            setRejectReason('');
                          }}
                          className="text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors cursor-pointer"
                        >
                          详情
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          totalItems={filteredRows.length}
          pageSize={pageSize}
          currentPage={safePage}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </div>

      {/* 审核 / 详情弹窗 */}
      {modalRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setModalRow(null)}>
          <div
            className="flex max-h-[88vh] w-[min(760px,94vw)] flex-col overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                {modalMode === 'audit' ? '转移审核' : '申请详情'}
                <span className="ml-3 text-xs font-normal text-slate-400">申请编号：{modalRow.id}</span>
              </h3>
              <button type="button" onClick={() => setModalRow(null)} className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="px-7 py-5 overflow-y-auto custom-scrollbar space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                <div><span className="text-slate-400">账号：</span><span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{modalRow.account}</span></div>
                <div><span className="text-slate-400">姓名：</span><span className="font-semibold text-slate-800 dark:text-zinc-200">{modalRow.memberName}</span></div>
                <div><span className="text-slate-400">转移方向：</span><span className="font-semibold text-slate-800 dark:text-zinc-200">{modalRow.sourceOrgName} → {modalRow.targetOrgName}</span></div>
                <div><span className="text-slate-400">随转商户：</span><span className="font-semibold text-slate-800 dark:text-zinc-200">{modalRow.merchantCount} 家</span></div>
                <div><span className="text-slate-400">所属分公司：</span><span className="text-slate-800 dark:text-zinc-200">{modalRow.branchOffice || '—'}</span></div>
                <div><span className="text-slate-400">所属运营中心：</span><span className="text-slate-800 dark:text-zinc-200">{modalRow.opsCenter || '—'}</span></div>
                <div><span className="text-slate-400">所属集团：</span><span className="text-slate-800 dark:text-zinc-200">{modalRow.parentGroup || '—'}</span></div>
                <div><span className="text-slate-400">申请人：</span><span className="text-slate-800 dark:text-zinc-200">{modalRow.applicant}</span></div>
                <div><span className="text-slate-400">提交时间：</span><span className="font-mono text-slate-800 dark:text-zinc-200">{modalRow.submitTime}</span></div>
                <div><span className="text-slate-400">审核状态：</span><span className={`inline-block px-2.5 py-0.5 rounded-full font-semibold ${STATUS_STYLES[modalRow.status]}`}>{modalRow.status}</span></div>
              </div>
            </div>
            {modalMode === 'audit' ? (
              <div className="px-7 py-4 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={2}
                  placeholder="驳回原因（仅审核驳回时需填写，不少于 5 个字）"
                  className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl text-xs text-slate-800 dark:text-zinc-200 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 resize-none"
                />
                <p className="text-[11px] text-slate-400 h-4">
                  {rejectReason.length > 0 && !rejectValid && <span className="text-rose-500">驳回原因不足 5 个字</span>}
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => handleAudit('审核驳回')}
                    disabled={!rejectValid}
                    className={`px-6 py-2.5 rounded-xl text-xs font-semibold transition-all border ${
                      rejectValid
                        ? 'border-rose-300 text-rose-600 hover:bg-rose-50 active:scale-[0.98] cursor-pointer'
                        : 'border-slate-200 text-slate-300 cursor-not-allowed'
                    }`}
                  >
                    审核驳回
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAudit('审核通过')}
                    className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
                  >
                    审核通过
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-7 py-4 border-t border-slate-100 dark:border-zinc-800 text-xs">
                <div><span className="text-slate-400">审核人：</span><span className="font-semibold text-slate-800 dark:text-zinc-200">{modalRow.status === '待审核' ? '—' : modalRow.auditor}</span></div>
                <div><span className="text-slate-400">审核时间：</span><span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{modalRow.status === '待审核' ? '—' : modalRow.auditTime}</span></div>
                <div><span className="text-slate-400">备注：</span><span className="text-slate-800 dark:text-zinc-200">{modalRow.remark || '—'}</span></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TransferAudit;

