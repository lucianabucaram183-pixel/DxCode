import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, X, Inbox } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { useMerchantPreCheckStore, type MerchantPreCheckRecord } from '../../utils/merchantPreCheck';

const PAGE_SIZE = 10;

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器（与批量审核表筛选区一致） */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}：</label>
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

const PRE_CHECK_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待预检', label: '待预检' },
  { value: '预检中', label: '预检中' },
  { value: '预检通过', label: '预检通过' },
  { value: '预检驳回', label: '预检驳回' },
];

const PRE_CHECK_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '申请入网', label: '申请入网' },
  { value: '通道变更', label: '通道变更' },
];

const MERCHANT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '正常', label: '正常' },
  { value: '已清除', label: '已清除' },
  { value: '关停', label: '关停' },
];

const TIME_QUICK_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '本日', label: '本日' },
  { value: '昨日', label: '昨日' },
  { value: '近7日', label: '近7日' },
  { value: '近30日', label: '近30日' },
];

/** 预检状态徽标样式 */
const PRE_CHECK_STYLES: Record<string, string> = {
  待预检: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  预检中: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
  预检通过: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  预检驳回: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

/** 商户状态徽标样式 */
const MERCHANT_STATUS_STYLES: Record<string, string> = {
  正常: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  已清除: 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400',
  关停: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

const fmtDate = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** 快捷时间范围 → 起始日期（YYYY-MM-DD）；「全部」返回 null */
const timeQuickStart = (quick: string): string | null => {
  const today = new Date();
  switch (quick) {
    case '本日': return fmtDate(today);
    case '昨日': { const d = new Date(today); d.setDate(today.getDate() - 1); return fmtDate(d); }
    case '近7日': { const d = new Date(today); d.setDate(today.getDate() - 6); return fmtDate(d); }
    case '近30日': { const d = new Date(today); d.setDate(today.getDate() - 29); return fmtDate(d); }
    default: return null;
  }
};

const inRange = (timeStr: string, start: string): boolean => {
  if (!start) return true;
  const d = timeStr.slice(0, 10);
  return d >= start;
};

/** P09 商户预检：商户端确认完成后生成数据 */
export default function MerchantPreCheck() {
  const records = useMerchantPreCheckStore((s) => s.records);

  // —— 筛选状态 ——
  const [fName, setFName] = useState('');
  const [fId, setFId] = useState('');
  const [fPreCheckStatus, setFPreCheckStatus] = useState('全部');
  const [fMerchantStatus, setFMerchantStatus] = useState('全部');
  const [fDeviceType, setFDeviceType] = useState('全部');
  const [fChannel, setFChannel] = useState('全部');
  const [fPreCheckType, setFPreCheckType] = useState('全部');
  const [fTimeQuick, setFTimeQuick] = useState('全部');
  const [fTimeRange, setFTimeRange] = useState<[string, string] | null>(null);

  // —— 分页 ——
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);

  // —— 详情弹窗 ——
  const [detailRow, setDetailRow] = useState<MerchantPreCheckRecord | null>(null);
  // —— 预检审核弹窗（待预检 → 通过/驳回）——
  const [reviewRow, setReviewRow] = useState<MerchantPreCheckRecord | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const updateRecord = useMerchantPreCheckStore((s) => s.updateRecord);

  // 设备类型 / 所属通道选项从现有数据归纳
  const deviceTypeOptions = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => r.deviceType.split('、').forEach((t) => t && t !== '—' && set.add(t)));
    return [{ value: '全部', label: '全部' }, ...Array.from(set).map((v) => ({ value: v, label: v }))];
  }, [records]);

  const channelOptions = useMemo(() => {
    const set = new Set(records.map((r) => r.channel));
    return [{ value: '全部', label: '全部' }, ...Array.from(set).map((v) => ({ value: v, label: v }))];
  }, [records]);

  /** 过滤：自选日期区间优先，其次快捷时间范围 */
  const filteredRecords = useMemo(() => {
    const custom = fTimeRange && (fTimeRange[0] || fTimeRange[1]) ? fTimeRange : null;
    const start = custom ? (custom[0] || '0000-00-00') : (timeQuickStart(fTimeQuick) || '');
    const end = custom ? (custom[1] || '9999-99-99') : '';
    return records.filter((r) => {
      if (fName && !r.merchantName.toLowerCase().includes(fName.trim().toLowerCase())) return false;
      if (fId && !r.id.toLowerCase().includes(fId.trim().toLowerCase())) return false;
      if (fPreCheckStatus !== '全部' && r.preCheckStatus !== fPreCheckStatus) return false;
      if (fMerchantStatus !== '全部' && r.merchantStatus !== fMerchantStatus) return false;
      if (fDeviceType !== '全部' && !r.deviceType.split('、').includes(fDeviceType)) return false;
      if (fChannel !== '全部' && r.channel !== fChannel) return false;
      if (fPreCheckType !== '全部' && r.preCheckType !== fPreCheckType) return false;
      const day = r.submitTime.slice(0, 10);
      if (start && day < start) return false;
      if (end && day > end) return false;
      return true;
    });
  }, [records, fName, fId, fPreCheckStatus, fMerchantStatus, fDeviceType, fChannel, fTimeQuick, fTimeRange]);

  // 筛选条件或数据变化时回到第一页
  useEffect(() => { setPage(1); }, [fName, fId, fPreCheckStatus, fMerchantStatus, fDeviceType, fChannel, fTimeQuick, fTimeRange, records]);

  const pagedRecords = filteredRecords.slice((page - 1) * pageSize, page * pageSize);

  const handleReset = () => {
    setFName('');
    setFId('');
    setFPreCheckStatus('全部');
    setFMerchantStatus('全部');
    setFDeviceType('全部');
    setFChannel('全部');
    setFPreCheckType('全部');
    setFTimeQuick('全部');
    setFTimeRange(null);
  };

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xs p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
          <Field label="商户名称">
            <input className={inputCls} placeholder="请输入" value={fName} onChange={(e) => setFName(e.target.value)} />
          </Field>
          <Field label="商户ID">
            <input className={inputCls} placeholder="请输入" value={fId} onChange={(e) => setFId(e.target.value)} />
          </Field>
          <Field label="预检状态">
            <M3Select value={fPreCheckStatus} onChange={(v) => setFPreCheckStatus((v as string) || '全部')} options={PRE_CHECK_STATUS_OPTIONS} searchable={false} />
          </Field>
          <Field label="商户状态">
            <M3Select value={fMerchantStatus} onChange={(v) => setFMerchantStatus((v as string) || '全部')} options={MERCHANT_STATUS_OPTIONS} searchable={false} />
          </Field>
          <Field label="设备类型">
            <M3Select value={fDeviceType} onChange={(v) => setFDeviceType((v as string) || '全部')} options={deviceTypeOptions} searchable={false} />
          </Field>
          <Field label="所属通道">
            <M3Select value={fChannel} onChange={(v) => setFChannel((v as string) || '全部')} options={channelOptions} searchable={false} />
          </Field>
          <Field label="预检类型">
            <M3Select value={fPreCheckType} onChange={(v) => setFPreCheckType((v as string) || '全部')} options={PRE_CHECK_TYPE_OPTIONS} searchable={false} />
          </Field>
          <Field label="提交时间">
            <M3Select value={fTimeQuick} onChange={(v) => { setFTimeQuick((v as string) || '全部'); setFTimeRange(null); }} options={TIME_QUICK_OPTIONS} searchable={false} />
          </Field>
          <Field label="提交日期">
            <DateRangePicker
              startDate={fTimeRange?.[0] || undefined}
              endDate={fTimeRange?.[1] || undefined}
              onChange={(s, e) => setFTimeRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
        </div>

        {/* 操作按钮 */}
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
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#f8faff] dark:bg-zinc-800/50 border-b border-slate-200 dark:border-zinc-800">
              <tr>
                <Th>商户ID</Th>
                <Th>商户名称</Th>
                <Th>联系人</Th>
                <Th>联系电话</Th>
                <Th>提交时间</Th>
                <Th>设备类型</Th>
                <Th>商编ID</Th>
                <Th>报名银行活动</Th>
                <Th>商户状态</Th>
                <Th>预检状态</Th>
                <Th>所属通道</Th>
                <Th>预检类型</Th>
                <Th className="sticky right-0 !text-right bg-[#f8faff] dark:bg-zinc-800 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">操作</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pagedRecords.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-300 dark:text-zinc-600">
                      <Inbox size={44} strokeWidth={1.5} />
                      <span className="text-xs text-slate-400 dark:text-zinc-500">暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <Td className="font-mono">{r.id}</Td>
                    <Td>{r.merchantName}</Td>
                    <Td>{r.contactPerson}</Td>
                    <Td className="font-mono">{r.contactPhone}</Td>
                    <Td className="font-mono">{r.submitTime}</Td>
                    <Td>{r.deviceType}</Td>
                    <Td className="font-mono">{r.thirdPartyMerchantId}</Td>
                    <Td>{r.signupActivity}</Td>
                    <Td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${MERCHANT_STATUS_STYLES[r.merchantStatus] || 'bg-slate-100 text-slate-500'}`}>
                        {r.merchantStatus}
                      </span>
                    </Td>
                    <Td>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${PRE_CHECK_STYLES[r.preCheckStatus] || 'bg-slate-100 text-slate-500'}`}>
                        {r.preCheckStatus}
                      </span>
                    </Td>
                    <Td>{r.channel}</Td>
                    <Td>{r.preCheckType}</Td>
                    <Td className="sticky right-0 text-right bg-white dark:bg-zinc-900 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setDetailRow(r)}
                          className="text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors cursor-pointer"
                        >
                          详情
                        </button>
                        {r.preCheckStatus === '预检驳回' && (
                          <button
                            type="button"
                            onClick={() => setDetailRow(r)}
                            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors cursor-pointer"
                          >
                            驳回原因
                          </button>
                        )}
                        {r.preCheckStatus === '待预检' && (
                          <button
                            type="button"
                            onClick={() => { setReviewReason(''); setReviewRow(r); }}
                            className="text-primary-600 dark:text-primary-400 hover:text-primary-700 transition-colors cursor-pointer"
                          >
                            预检审核
                          </button>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* 分页 */}
        <Pagination
          totalItems={filteredRecords.length}
          pageSize={pageSize}
          currentPage={page}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </div>

      {/* 详情弹窗 */}
      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDetailRow(null)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-3 min-w-0">
                <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-100">预检详情</h3>
                <span className="text-xs text-slate-400 truncate">{detailRow.merchantName}</span>
              </div>
              <button
                type="button"
                onClick={() => setDetailRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                aria-label="关闭"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-6 py-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              {([
                ['商户ID', detailRow.id, true],
                ['商户名称', detailRow.merchantName],
                ['联系人', detailRow.contactPerson],
                ['联系电话', detailRow.contactPhone, true],
                ['提交时间', detailRow.submitTime, true],
                ['设备类型', detailRow.deviceType],
                ['商编ID', detailRow.thirdPartyMerchantId, true],
                ['报名银行活动', detailRow.signupActivity],
                ['所属通道', detailRow.channel],
                ['预检类型', detailRow.preCheckType],
              ] as [string, string, boolean?][]).map(([label, value, mono]) => (
                <div key={label} className="min-w-0">
                  <div className="text-slate-400 mb-0.5">{label}</div>
                  <div className={`text-slate-800 dark:text-zinc-200 break-all ${mono ? 'font-mono' : ''}`}>{value}</div>
                </div>
              ))}
              <div className="min-w-0">
                <div className="text-slate-400 mb-1">商户状态</div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${MERCHANT_STATUS_STYLES[detailRow.merchantStatus] || 'bg-slate-100 text-slate-500'}`}>
                  {detailRow.merchantStatus}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-slate-400 mb-1">预检状态</div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${PRE_CHECK_STYLES[detailRow.preCheckStatus] || 'bg-slate-100 text-slate-500'}`}>
                  {detailRow.preCheckStatus}
                </span>
              </div>
              {detailRow.rejectReason && (
                <div className="col-span-2 min-w-0">
                  <div className="text-slate-400 mb-1">驳回原因</div>
                  <div className="text-rose-600 dark:text-rose-400 leading-relaxed break-all">{detailRow.rejectReason}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 预检审核弹窗（待预检 → 通过 / 驳回） */}
      {reviewRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setReviewRow(null)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-3 min-w-0">
                <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-100">预检审核</h3>
                <span className="text-xs text-slate-400 truncate">{reviewRow.merchantName}</span>
              </div>
              <button type="button" onClick={() => setReviewRow(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer" aria-label="关闭">
                <X size={16} />
              </button>
            </div>
            <div className="px-6 py-4 space-y-3 text-xs">
              <div className="flex justify-between"><span className="text-slate-400">商户ID</span><span className="font-mono text-slate-700">{reviewRow.id}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">所属通道</span><span className="text-slate-700">{reviewRow.channel}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">预检类型</span><span className="text-slate-700">{reviewRow.preCheckType}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">当前状态</span><span className="text-slate-700">{reviewRow.preCheckStatus}</span></div>
              <div>
                <div className="text-slate-400 mb-1">驳回原因（驳回时填写）</div>
                <textarea
                  value={reviewReason}
                  onChange={(e) => setReviewReason(e.target.value)}
                  rows={3}
                  placeholder="请输入驳回原因"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800 flex justify-end gap-3">
              <button type="button" onClick={() => setReviewRow(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer">取消</button>
              <button
                type="button"
                onClick={() => { updateRecord(reviewRow.id, { preCheckStatus: '预检驳回', rejectReason: reviewReason || '入网资料不完整，预检未通过' }); setReviewRow(null); }}
                className="px-4 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600 transition-all cursor-pointer"
              >驳回</button>
              <button
                type="button"
                onClick={() => { updateRecord(reviewRow.id, { preCheckStatus: '预检通过', rejectReason: undefined }); setReviewRow(null); }}
                className="px-4 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 transition-all cursor-pointer"
              >通过</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
