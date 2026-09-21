import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, Download, CheckSquare, X, Inbox } from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import { readSettlementApplications } from '../../utils/merchantStorage';

/** 变更前后单项明细 */
export interface ChangeItem {
  field: string;
  before: string;
  after: string;
}

/** 商户资料变更审核记录 */
export interface InfoChangeReviewRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  merchantNature: string;
  channel: string;
  thirdPartyMerchantId: string;
  submitTime: string;
  /** 提交人（同时作为审核人展示） */
  submitter: string;
  changeType: string;
  activityBefore: string;
  activityAfter: string;
  source: string;
  auditStatus: string;
  auditTime: string;
  /** 三方返回的终审结果：终审通过 / 审核中 / 终审驳回 */
  finalStatus: string;
  thirdPartyUpdateTime: string;
  /** 变更前后的基本信息明细 */
  changes: ChangeItem[];
  /** 终审驳回原因 */
  rejectReason?: string;
}

/** 演示数据 */
const MOCK_RECORDS: InfoChangeReviewRecord[] = [
  {
    id: '1',
    merchantId: '330',
    merchantName: '银盛场景-非首次开通D0',
    operatingName: '银盛非首次开通D0',
    aggregatedMerchantId: '9182736452918330',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000330',
    submitTime: '2026-09-21 18:49:21',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:49:21',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 18:51:00',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '2',
    merchantId: '328',
    merchantName: '国通场景-重开通免人脸',
    operatingName: '国通重开通免人脸',
    aggregatedMerchantId: '9182736453918328',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000328',
    submitTime: '2026-09-21 18:17:05',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:17:05',
    finalStatus: '审核中',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '3',
    merchantId: '329',
    merchantName: '国通场景-重开通需人脸',
    operatingName: '国通重开通需人脸',
    aggregatedMerchantId: '9182736453918329',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000329',
    submitTime: '2026-09-21 18:15:46',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:15:46',
    finalStatus: '终审驳回',
    thirdPartyUpdateTime: '2026-09-21 18:15:47',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    rejectReason: '通道侧审核未通过：该商户在国通通道的风险评级不满足开通 D0 结算周期的准入要求，请完善商户资质后重新提交。',
  },
  {
    id: '4',
    merchantId: '322',
    merchantName: '银盛D1测试商户A',
    operatingName: '银盛D1-A',
    aggregatedMerchantId: '9182736452918322',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000322',
    submitTime: '2026-09-21 18:13:37',
    submitter: '康蕊怡',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '多鑫创联App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:13:37',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 18:15:01',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '5',
    merchantId: '324',
    merchantName: '银盛D0测试商户A',
    operatingName: '银盛D0-A',
    aggregatedMerchantId: '9182736452918324',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000324',
    submitTime: '2026-09-21 18:08:29',
    submitter: '康蕊怡',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:08:29',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 18:10:00',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '6',
    merchantId: '318',
    merchantName: '国通D1测试商户A',
    operatingName: '国通D1-A',
    aggregatedMerchantId: '9182736453918318',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000318',
    submitTime: '2026-09-21 18:08:00',
    submitter: '李审核',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:08:00',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 18:09:01',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
];

const auditStatusOptions = [
  { value: '全部', label: '全部' },
  { value: '审核通过', label: '审核通过' },
  { value: '待审核', label: '待审核' },
];

const finalStatusOptions = [
  { value: '全部', label: '全部' },
  { value: '终审通过', label: '终审通过' },
  { value: '审核中', label: '审核中' },
  { value: '终审驳回', label: '终审驳回' },
];

const sourceOptions = [
  { value: '全部', label: '全部' },
  { value: '管理后台', label: '管理后台' },
  { value: '哆鑫宝App', label: '哆鑫宝App' },
  { value: '多鑫创联App', label: '多鑫创联App' },
];

const channelOptions = [
  { value: '全部', label: '全部' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '易生', label: '易生' },
  { value: '国通', label: '国通' },
  { value: '银盛', label: '银盛' },
];

const changeTypeOptions = [
  { value: '全部', label: '全部' },
  { value: '变更结算周期', label: '变更结算周期' },
  { value: '变更基础信息', label: '变更基础信息' },
  { value: '变更报名活动', label: '变更报名活动' },
];

const activityOptions = [
  { value: '全部', label: '全部' },
  { value: '兴业银行手续费补贴活动', label: '兴业银行手续费补贴活动' },
  { value: '—', label: '无' },
];

/** MD3 风格输入框 */
const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}：</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

/** 审核/终审状态标签 */
function StatusTag({ value }: { value: string }) {
  const map: Record<string, string> = {
    审核通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    待审核: 'bg-amber-50 text-amber-700 border-amber-200',
    已通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    已驳回: 'bg-rose-50 text-rose-700 border-rose-200',
    待终审: 'bg-blue-50 text-blue-700 border-blue-200',
    终审通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    审核中: 'bg-blue-50 text-blue-700 border-blue-200',
    终审驳回: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  if (!value || value === '—') return <span className="text-slate-400">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
        map[value] || 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {value}
    </span>
  );
}

/** 将「结算周期变更申请」转换为审核记录 */
function applicationToRecord(app: ReturnType<typeof readSettlementApplications>[number]): InfoChangeReviewRecord {
  const finalStatus = app.status === '已通过' ? '终审通过' : app.status === '已驳回' ? '终审驳回' : '审核中';
  return {
    id: `app-${app.id}`,
    merchantId: app.merchantId || '',
    merchantName: app.merchantName || '',
    operatingName: app.operatingName || '',
    aggregatedMerchantId: app.aggregatedMerchantId || app.merchantId || '',
    merchantNature: app.merchantNature || '',
    channel: app.channel || '',
    thirdPartyMerchantId: app.thirdPartyMerchantId || '',
    submitTime: app.applyTime,
    submitter: app.submitter || '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: app.source || '管理后台',
    auditStatus: '审核通过',
    auditTime: app.applyTime,
    finalStatus,
    thirdPartyUpdateTime: app.thirdPartyUpdateTime || '—',
    changes: [{ field: '结算周期', before: app.fromType, after: app.toType }],
    rejectReason: app.rejectReason,
  };
}

export default function MerchantInfoChangeReview() {
  // 初始数据 = 变更结算周期申请 + 演示数据
  const [records, setRecords] = useState<InfoChangeReviewRecord[]>(() => [
    ...readSettlementApplications().map(applicationToRecord),
    ...MOCK_RECORDS,
  ]);

  // 筛选条件
  const [merchantName, setMerchantName] = useState('');
  const [operatingName, setOperatingName] = useState('');
  const [aggregatedMerchantId, setAggregatedMerchantId] = useState('');
  const [thirdPartyMerchantId, setThirdPartyMerchantId] = useState('');
  const [auditStatus, setAuditStatus] = useState('全部');
  const [finalStatus, setFinalStatus] = useState('全部');
  const [source, setSource] = useState('全部');
  const [channel, setChannel] = useState('全部');
  const [changeType, setChangeType] = useState('全部');
  const [activityAfter, setActivityAfter] = useState('全部');
  const [updateRange, setUpdateRange] = useState<[string, string]>(['', '']);
  const [submitRange, setSubmitRange] = useState<[string, string]>(['', '']);

  const [filteredData, setFilteredData] = useState<InfoChangeReviewRecord[]>(records);

  // 挂载时同步「结算周期变更申请」数据（合并去重后写入列表）
  useEffect(() => {
    const appRecords = readSettlementApplications().map(applicationToRecord);
    if (appRecords.length === 0) return;
    setRecords((prev) => {
      const existIds = new Set(prev.map((r) => r.id));
      const merged = [...appRecords.filter((r) => !existIds.has(r.id)), ...prev];
      return merged;
    });
    setFilteredData((prev) => {
      const existIds = new Set(prev.map((r) => r.id));
      return [...appRecords.filter((r) => !existIds.has(r.id)), ...prev];
    });
  }, []);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗
  const [detailRecord, setDetailRecord] = useState<InfoChangeReviewRecord | null>(null);
  const [statusRecord, setStatusRecord] = useState<InfoChangeReviewRecord | null>(null);
  const [rejectRecord, setRejectRecord] = useState<InfoChangeReviewRecord | null>(null);
  /** 查看审核状态：模拟从三方拉取到的最新状态结果 */
  const [fetchedStatus, setFetchedStatus] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const handleSearch = () => {
    let result = records;
    if (merchantName.trim()) result = result.filter((r) => r.merchantName.includes(merchantName.trim()));
    if (operatingName.trim()) result = result.filter((r) => r.operatingName.includes(operatingName.trim()));
    if (aggregatedMerchantId.trim()) result = result.filter((r) => r.aggregatedMerchantId.includes(aggregatedMerchantId.trim()));
    if (thirdPartyMerchantId.trim()) result = result.filter((r) => r.thirdPartyMerchantId.includes(thirdPartyMerchantId.trim()));
    if (auditStatus !== '全部') result = result.filter((r) => r.auditStatus === auditStatus);
    if (finalStatus !== '全部') result = result.filter((r) => r.finalStatus === finalStatus);
    if (source !== '全部') result = result.filter((r) => r.source === source);
    if (channel !== '全部') result = result.filter((r) => r.channel === channel);
    if (changeType !== '全部') result = result.filter((r) => r.changeType === changeType);
    if (activityAfter !== '全部') result = result.filter((r) => r.activityAfter === activityAfter);
    if (updateRange[0] && updateRange[1]) {
      result = result.filter((r) => r.thirdPartyUpdateTime >= `${updateRange[0]} 00:00:00` && r.thirdPartyUpdateTime <= `${updateRange[1]} 23:59:59`);
    }
    if (submitRange[0] && submitRange[1]) {
      result = result.filter((r) => r.submitTime >= `${submitRange[0]} 00:00:00` && r.submitTime <= `${submitRange[1]} 23:59:59`);
    }
    setFilteredData(result);
    setSelectedIds(new Set());
    setCurrentPage(1);
  };

  const handleReset = () => {
    setMerchantName('');
    setOperatingName('');
    setAggregatedMerchantId('');
    setThirdPartyMerchantId('');
    setAuditStatus('全部');
    setFinalStatus('全部');
    setSource('全部');
    setChannel('全部');
    setChangeType('全部');
    setActivityAfter('全部');
    setUpdateRange(['', '']);
    setSubmitRange(['', '']);
    setFilteredData(records);
    setSelectedIds(new Set());
    setCurrentPage(1);
  };

  // 分页（勾选仅当前页有效）
  const pagedData = useMemo(
    () => filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredData, currentPage, pageSize],
  );
  const allCurrentSelected = pagedData.length > 0 && pagedData.every((r) => selectedIds.has(r.id));
  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleSelectAllCurrent = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCurrentSelected) pagedData.forEach((r) => next.delete(r.id));
      else pagedData.forEach((r) => next.add(r.id));
      return next;
    });

  /** 打开「查看审核状态」弹窗，并模拟从三方拉取最新终审状态 */
  const handleOpenStatus = (record: InfoChangeReviewRecord) => {
    setStatusRecord(record);
    setFetchedStatus(null);
    setCheckingStatus(true);
    window.setTimeout(() => {
      // 仅做效果展示：实际场景中三方有更新后才会自动回传，
      // 因此大多数情况下查询结果仍为「审核中」，仅小概率返回终审结果。
      const roll = Math.random();
      let latest: string;
      if (roll < 0.8) {
        latest = '审核中';
      } else if (roll < 0.9) {
        latest = '终审通过';
      } else {
        latest = '终审驳回';
      }
      setFetchedStatus(latest);
      setCheckingStatus(false);
    }, 1200);
  };

  /** 将拉取到的最新终审状态更新到列表 */
  const handleApplyStatus = () => {
    if (!statusRecord || !fetchedStatus) return;
    setRecords((prev) =>
      prev.map((r) =>
        r.id === statusRecord.id
          ? {
              ...r,
              finalStatus: fetchedStatus,
              thirdPartyUpdateTime: fetchedStatus === '终审通过' || fetchedStatus === '终审驳回' ? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') : '—',
            }
          : r,
      ),
    );
    setFilteredData((prev) =>
      prev.map((r) =>
        r.id === statusRecord.id
          ? {
              ...r,
              finalStatus: fetchedStatus,
              thirdPartyUpdateTime: fetchedStatus === '终审通过' || fetchedStatus === '终审驳回' ? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') : '—',
            }
          : r,
      ),
    );
    setStatusRecord(null);
    setFetchedStatus(null);
  };

  const columns: { key: string; title: string; width?: number; align?: string }[] = [
    { key: 'merchantId', title: '商户ID', width: 80 },
    { key: 'merchantName', title: '商户名称', width: 200 },
    { key: 'operatingName', title: '经营名称', width: 160 },
    { key: 'aggregatedMerchantId', title: '聚合商户号', width: 170 },
    { key: 'merchantNature', title: '商户性质', width: 90 },
    { key: 'channel', title: '所属通道', width: 100 },
    { key: 'thirdPartyMerchantId', title: '三方商户号', width: 130 },
    { key: 'submitTime', title: '提交时间', width: 160 },
    { key: 'changeType', title: '变更类型', width: 150 },
    { key: 'activityBefore', title: '变更前报名活动', width: 160 },
    { key: 'activityAfter', title: '变更后报名活动', width: 160 },
    { key: 'source', title: '录入源', width: 100 },
    { key: 'auditStatus', title: '审核状态', width: 110 },
    { key: 'auditTime', title: '审核时间', width: 160 },
    { key: 'auditor', title: '审核人', width: 100 },
    { key: 'finalStatus', title: '终审状态', width: 110 },
    { key: 'thirdPartyUpdateTime', title: '三方更新时间', width: 160 },
  ];

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-3">
          <Field label="商户名称">
            <input className={inputCls} placeholder="请输入" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} />
          </Field>
          <Field label="经营名称">
            <input className={inputCls} placeholder="请输入" value={operatingName} onChange={(e) => setOperatingName(e.target.value)} />
          </Field>
          <Field label="聚合商户号">
            <input className={inputCls} placeholder="请输入" value={aggregatedMerchantId} onChange={(e) => setAggregatedMerchantId(e.target.value)} />
          </Field>
          <Field label="三方商户号">
            <input className={inputCls} placeholder="请输入" value={thirdPartyMerchantId} onChange={(e) => setThirdPartyMerchantId(e.target.value)} />
          </Field>

          <Field label="审核状态">
            <M3Select value={auditStatus} onChange={(v) => setAuditStatus(v as string)} options={auditStatusOptions} searchable={false} />
          </Field>
          <Field label="终审状态">
            <M3Select value={finalStatus} onChange={(v) => setFinalStatus(v as string)} options={finalStatusOptions} searchable={false} />
          </Field>
          <Field label="录入源">
            <M3Select value={source} onChange={(v) => setSource(v as string)} options={sourceOptions} searchable={false} />
          </Field>
          <Field label="所属通道">
            <M3Select value={channel} onChange={(v) => setChannel(v as string)} options={channelOptions} searchable={false} />
          </Field>

          <Field label="变更类型">
            <M3Select value={changeType} onChange={(v) => setChangeType(v as string)} options={changeTypeOptions} searchable={false} />
          </Field>
          <Field label="变更后银行活动">
            <M3Select value={activityAfter} onChange={(v) => setActivityAfter(v as string)} options={activityOptions} searchable={false} />
          </Field>
          <Field label="更新时间">
            <DateRangePicker
              startDate={updateRange[0] || undefined}
              endDate={updateRange[1] || undefined}
              onChange={(s, e) => setUpdateRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <div className="flex items-center gap-2 min-w-0">
            <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">提交时间：</label>
            <div className="flex-1 min-w-0">
              <DateRangePicker
                startDate={submitRange[0] || undefined}
                endDate={submitRange[1] || undefined}
                onChange={(s, e) => setSubmitRange([s || '', e || ''])}
                placeholder="请选择开始日期 - 请选择结束日期"
              />
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={handleSearch}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 查询
          </button>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
        </div>
      </div>

      {/* 已选提示条 + 操作栏 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center shadow-xs cursor-pointer">
            <Download size={14} className="mr-1.5" /> 导出
          </button>
          <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center shadow-xs cursor-pointer">
            <CheckSquare size={14} className="mr-1.5" /> 批量审核
          </button>
        </div>

        {/* 已选提示 */}
        <div className="flex items-center gap-3 mx-4 my-3 px-4 py-2.5 bg-primary-50/70 border border-primary-100 rounded-xl">
          <span className="text-xs font-semibold text-primary-700">已选择 {selectedIds.size} 项</span>
          {selectedIds.size > 0 && (
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 flex items-center transition-colors cursor-pointer"
            >
              <X size={12} className="mr-0.5" /> 清空
            </button>
          )}
        </div>

        {/* 表格 */}
        <div className="overflow-auto mx-4 mb-4 rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="w-12 px-3 py-3 text-center font-semibold border-b border-slate-200">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-primary-500 cursor-pointer"
                    checked={allCurrentSelected}
                    onChange={toggleSelectAllCurrent}
                  />
                </th>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    style={c.width ? { minWidth: c.width } : undefined}
                    className="px-3 py-3 text-left font-semibold whitespace-nowrap border-b border-slate-200"
                  >
                    {c.title}
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold whitespace-nowrap border-b border-slate-200">操作</th>
              </tr>
            </thead>
            <tbody>
              {pagedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2} className="py-16">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Inbox size={40} className="mb-2 opacity-60" />
                      <span className="text-xs font-medium">暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedData.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-primary-50/30 transition-colors">
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-primary-500 cursor-pointer"
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                      />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.merchantId}</td>
                    <td className="px-3 py-3 text-slate-800 font-medium whitespace-nowrap" title={r.merchantName}>
                      <div className="max-w-[200px] truncate">{r.merchantName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={r.operatingName}>
                      <div className="max-w-[160px] truncate">{r.operatingName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">{r.aggregatedMerchantId}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.merchantNature}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        {r.channel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">{r.thirdPartyMerchantId}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.submitTime}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold">
                        {r.changeType}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.activityBefore}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.activityAfter}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.source}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusTag value={r.auditStatus} />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.auditTime}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.submitter}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusTag value={r.finalStatus} />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.thirdPartyUpdateTime}</td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-3">
                        {(r.finalStatus === '终审通过' || r.finalStatus === '终审驳回') && (
                          <button
                            onClick={() => setDetailRecord(r)}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            详情
                          </button>
                        )}
                        {r.finalStatus === '审核中' && (
                          <button
                            onClick={() => handleOpenStatus(r)}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            查看审核状态
                          </button>
                        )}
                        {r.finalStatus === '终审驳回' && (
                          <button
                            onClick={() => setRejectRecord(r)}
                            className="text-rose-600 hover:text-rose-800 font-semibold transition-colors cursor-pointer"
                          >
                            查看驳回原因
                          </button>
                        )}
                        {r.finalStatus === '待审核' && (
                          <button className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer">审核</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredData.length}
          pageSize={pageSize}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* 详情弹窗：变更前 / 变更后信息 */}
      {detailRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[720px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">变更详情</h3>
              <button
                onClick={() => setDetailRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{detailRecord.merchantName}</span></div>
                <div><span className="text-slate-400">所属通道：</span><span className="text-slate-800 font-semibold">{detailRecord.channel}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{detailRecord.changeType}</span></div>
              </div>

              <div className="text-sm font-bold text-slate-800">
                {detailRecord.changes.length === 0 ? (
                  <span className="text-slate-400 font-normal text-xs">暂无变更明细</span>
                ) : (
                  detailRecord.changes.map((c, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="shrink-0">{c.field}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-slate-500 font-semibold">{c.before || '空'}</span>
                        <span className="text-slate-300 font-normal">→</span>
                        <span className="text-emerald-600">{c.after || '空'}</span>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setDetailRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 查看审核状态弹窗 */}
      {statusRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[520px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">审核状态</h3>
              <button
                onClick={() => { setStatusRecord(null); setFetchedStatus(null); }}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4 text-left">
              <div className="text-xs space-y-2">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{statusRecord.merchantName}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{statusRecord.changeType}</span></div>
                {(() => {
                  const cycle = statusRecord.changes.find((c) => c.field === '结算周期');
                  if (!cycle) return null;
                  return (
                    <div>
                      <span className="text-slate-400">结算周期变更：</span>
                      <span className="text-slate-800 font-semibold">
                        {cycle.before} <span className="text-slate-400 font-normal mx-0.5">→</span> {cycle.after}
                      </span>
                    </div>
                  );
                })()}
              </div>
              {checkingStatus ? (
                <div className="text-sm text-blue-600 flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  正在向通道查询最新审核状态…
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-xs">最新审核状态：</span>
                    {fetchedStatus && <StatusTag value={fetchedStatus} />}
                  </div>
                  <div className="text-xs text-slate-400">查询时间：{new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')}</div>
                </div>
              )}
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={handleApplyStatus}
                disabled={checkingStatus || !fetchedStatus}
                className="px-6 py-2.5 rounded-full bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold shadow-md shadow-primary-500/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 查看驳回原因弹窗 */}
      {rejectRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[520px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">驳回原因</h3>
              <button
                onClick={() => setRejectRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4">
              <div className="text-xs space-y-2">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{rejectRecord.merchantName}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{rejectRecord.changeType}</span></div>
                <div><span className="text-slate-400">三方更新时间：</span><span className="text-slate-800 font-semibold tabular-nums">{rejectRecord.thirdPartyUpdateTime}</span></div>
              </div>
              <div className="rounded-xl p-4 bg-rose-50 border border-rose-200 text-sm text-rose-700 leading-relaxed">
                {rejectRecord.rejectReason || '暂无驳回原因'}
              </div>
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setRejectRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
