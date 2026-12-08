import React, { useMemo, useState, useEffect } from 'react';
import { Search, RotateCcw, X, Download, AlertTriangle, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import Pagination from '../../components/ui/Pagination';
import { useBatchAuditStore, type BatchAuditApplication, type BatchActivityChangeDetail } from '../../utils/batchAudit';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { useClearRecordsStore, nextClearRecordId, type ClearRecord } from '../../utils/clearRecords';
import { appendStatusUpdateRecord, applyMerchantOverrides, completeChannelSwitch, saveMerchantOverride } from '../../utils/merchantStorage';
import { getMerchantDevices, buildUnbindRecords } from '../../utils/merchantDevices';
import { useInventoryStore } from '../../store/useInventoryStore';
import { MOCK_MERCHANTS, type Merchant } from '../Merchant/MerchantList';

/** 明细表每页条数 */
const DETAIL_PAGE_SIZE = 10;

interface BatchAuditRow {
  id: string;
  type: string;
  count: number;
  channel: string;
  applicant: string;
  applyTime: string;
  auditStatus: string;
  auditor: string;
  auditTime: string;
  /** 驳回原因（仅「审核驳回」时有值，详情弹窗展示） */
  rejectReason?: string;
}

/** 批量申请中的单个商户明细 */
interface MerchantDetailRow {
  merchantName: string;
  thirdPartyMerchantId?: string;
  aggregatedMerchantId?: string;
  legalPerson?: string;
  salesPerson?: string;
  /** 所属团队 / 运营中心 / 分公司（用于导出明细） */
  teamName?: string;
  opsCenter?: string;
  branchOffice?: string;
  /** 导入信息实际匹配到的通道（手动操作区为历史入网通道） */
  matchedImportChannel?: string;
  /** 商户当前使用通道 */
  currentChannel?: string;
  /** 所属团队（明细表展示列，与 teamName 同源） */
  detailTeamName?: string;
  /** 7天内交易笔数（不含已退款笔数） */
  txnCount7d?: string;
  /** 正在变更的信息，如「正在变更结算卡」 */
  changingInfo?: string;
  /** 绑定设备/硬件/软件数量 */
  deviceCount?: string;
  reason: string;
}

/** 示例数据（页面待后续补充真实接口与交互），申请序号从 000001 起六位递增 */
const SAMPLE_ROWS: BatchAuditRow[] = [
  {
    id: '000001',
    type: '批量清除商户',
    count: 5,
    channel: '易生',
    applicant: '张伟',
    applyTime: '2026-10-26 09:12:33',
    auditStatus: '待审核',
    auditor: '—',
    auditTime: '—',
  },
  {
    id: '000002',
    type: '批量关停',
    count: 3,
    channel: '拉卡拉',
    applicant: '李娜',
    applyTime: '2026-10-26 10:05:48',
    auditStatus: '审核通过',
    auditor: '王芳',
    auditTime: '2026-10-26 11:20:10',
  },
  {
    id: '000003',
    type: '批量清除商户',
    count: 4,
    channel: '随行付',
    applicant: '赵强',
    applyTime: '2026-10-25 16:41:02',
    auditStatus: '审核驳回',
    auditor: '王芳',
    auditTime: '2026-10-25 17:30:55',
    rejectReason: '所附商户资料与工商备案信息不一致，且缺少有效佐证材料，不符合批量清除条件，请补充材料后重新提交。',
  },
  {
    id: '000005',
    type: '批量清除商户',
    count: 2,
    channel: '—',
    applicant: '刘洋',
    applyTime: '2026-10-23 11:47:20',
    auditStatus: '待审核',
    auditor: '—',
    auditTime: '—',
  },
  {
    id: '000006',
    type: '批量关停',
    count: 2,
    channel: '—',
    applicant: '孙丽',
    applyTime: '2026-10-23 09:03:57',
    auditStatus: '审核通过',
    auditor: '陈明',
    auditTime: '2026-10-23 10:18:44',
  },
  {
    id: '000007',
    type: '批量关停',
    count: 2,
    channel: '易生',
    applicant: '周涛',
    applyTime: '2026-10-26 14:36:12',
    auditStatus: '待审核',
    auditor: '—',
    auditTime: '—',
  },
  {
    id: '000004',
    type: '批量变更活动',
    count: 3,
    channel: '—',
    applicant: '王芳',
    applyTime: '2026-10-24 13:20:10',
    auditStatus: '待审核',
    auditor: '—',
    auditTime: '—',
  },
  {
    id: '000008',
    type: '批量变更活动',
    count: 2,
    channel: '易生',
    applicant: '张伟',
    applyTime: '2026-10-27 09:40:55',
    auditStatus: '待审核',
    auditor: '—',
    auditTime: '—',
  },
];

/** 批量变更活动申请的示例商户明细（key 为申请序号） */
const SAMPLE_ACTIVITY_DETAILS: Record<string, BatchActivityChangeDetail[]> = {
  '000004': [
    { merchantName: '郑州市金水区优鲜生活超市', thirdPartyMerchantNo: '850000041', region: '河南省 / 郑州市', oldActivity: '新客立减活动', newActivity: '刷卡返现活动' },
    { merchantName: '洛阳市牡丹花坊', thirdPartyMerchantNo: '850000042', region: '河南省 / 洛阳市', oldActivity: '新客立减活动', newActivity: '消费满减活动' },
    { merchantName: '开封市鼓楼区便民便利店', thirdPartyMerchantNo: '850000043', region: '河南省 / 开封市', oldActivity: '无活动', newActivity: '新客立减活动' },
  ],
  '000008': [
    { merchantName: '易生D1测试商户A', thirdPartyMerchantNo: '800000308', region: '广东省 / 广州市', oldActivity: '消费满减活动', newActivity: '新客立减活动' },
    { merchantName: '易生D1测试商户B', thirdPartyMerchantNo: '800000309', region: '广东省 / 广州市', oldActivity: '消费满减活动', newActivity: '新客立减活动' },
  ],
};

/** 将共享 store 的批量审核申请转换为表格行 */
function appRow(app: BatchAuditApplication): BatchAuditRow {
  return {
    id: app.id,
    type: app.type,
    count: app.count,
    channel: app.channel,
    applicant: app.applicant,
    applyTime: app.applyTime,
    auditStatus: app.auditStatus,
    auditor: app.auditor,
    auditTime: app.auditTime,
    rejectReason: app.rejectReason,
  };
}

/** 各申请单的商户明细（示例数据，字段与对应批量导入模板一致） */
const DETAIL_MAP: Record<string, MerchantDetailRow[]> = {
  '000001': [
    { merchantName: '北京恒通商贸有限公司', thirdPartyMerchantId: '800000001', aggregatedMerchantId: '8392017564830001', legalPerson: '张建国', salesPerson: '王小明', teamName: '华北先锋团队', opsCenter: '华北运营中心', branchOffice: '北京分公司', matchedImportChannel: '易生', currentChannel: '易生', txnCount7d: '128', changingInfo: '正在变更结算卡', deviceCount: '3', reason: '商户觉得费率过高，主动要求退出' },
    { merchantName: '上海晨光餐饮有限公司', thirdPartyMerchantId: '800000002', aggregatedMerchantId: '8392017564830002', legalPerson: '李国强', salesPerson: '赵敏', teamName: '华东雷霆团队', opsCenter: '华东运营中心', branchOffice: '上海分公司', matchedImportChannel: '易生', currentChannel: '拉卡拉', txnCount7d: '0', changingInfo: '无', deviceCount: '0', reason: '长期无交易，自动清退' },
    { merchantName: '广州华丰贸易有限公司', thirdPartyMerchantId: '800000003', aggregatedMerchantId: '8392017564830003', legalPerson: '陈志明', salesPerson: '王小明', teamName: '华南精英团队', opsCenter: '华南运营中心', branchOffice: '广州分公司', matchedImportChannel: '易生', currentChannel: '易生', txnCount7d: '45', changingInfo: '正在变更结算周期', deviceCount: '2', reason: '商户资料过期，无法完成年审' },
    { merchantName: '深圳市蓝天电子商行', thirdPartyMerchantId: '800000004', aggregatedMerchantId: '8392017564830004', legalPerson: '刘志强', salesPerson: '李静', teamName: '华南先锋团队', opsCenter: '华南运营中心', branchOffice: '深圳分公司', matchedImportChannel: '易生', currentChannel: '国通', txnCount7d: '0', changingInfo: '正在变更基础信息', deviceCount: '1', reason: '涉及码牌外放违规，风控要求清除' },
    { merchantName: '杭州锦程服装厂', thirdPartyMerchantId: '800000005', aggregatedMerchantId: '8392017564830005', legalPerson: '周伟东', salesPerson: '张涛', teamName: '华东战狼团队', opsCenter: '华东运营中心', branchOffice: '杭州分公司', matchedImportChannel: '易生', currentChannel: '易生', txnCount7d: '0', changingInfo: '无', deviceCount: '0', reason: '商户已注销营业执照' },
  ],
  '000002': [
    { merchantName: '成都市锦香火锅店', thirdPartyMerchantId: '810000021', aggregatedMerchantId: '8392017564830021', teamName: '华南精英团队', matchedImportChannel: '拉卡拉', currentChannel: '拉卡拉', txnCount7d: '312', changingInfo: '无', deviceCount: '5', reason: '存在异常交易行为，三方要求整改关停' },
    { merchantName: '武汉市江城超市', thirdPartyMerchantId: '', aggregatedMerchantId: '8392017564830022', teamName: '华中飞跃团队', matchedImportChannel: '拉卡拉', currentChannel: '拉卡拉', txnCount7d: '0', changingInfo: '无', deviceCount: '0', reason: '商户涉嫌违规套现，三方要求关停' },
    { merchantName: '西安市秦风面馆', thirdPartyMerchantId: '810000023', aggregatedMerchantId: '', teamName: '西北劲旅团队', matchedImportChannel: '拉卡拉', currentChannel: '国通', txnCount7d: '18', changingInfo: '正在变更报名活动', deviceCount: '2', reason: '长期未交易且存在风险，三方要求关停' },
  ],
  '000003': [
    { merchantName: '南京市金陵茶楼', thirdPartyMerchantId: '820000031', aggregatedMerchantId: '8392017564830031', legalPerson: '孙建国', salesPerson: '吴婷', teamName: '华东战狼团队', opsCenter: '华东运营中心', branchOffice: '南京分公司', matchedImportChannel: '随行付', currentChannel: '随行付', reason: '商户主动申请退出' },
    { merchantName: '苏州市园林工艺品店', thirdPartyMerchantId: '820000032', aggregatedMerchantId: '8392017564830032', legalPerson: '钱丽华', salesPerson: '吴婷', teamName: '华东战狼团队', opsCenter: '华东运营中心', branchOffice: '苏州分公司', matchedImportChannel: '随行付', currentChannel: '随行付', reason: '商户转行，不再经营' },
    { merchantName: '厦门市海风景区民宿', thirdPartyMerchantId: '820000033', aggregatedMerchantId: '8392017564830033', legalPerson: '郑海涛', salesPerson: '冯杰', teamName: '华南精英团队', opsCenter: '华南运营中心', branchOffice: '厦门分公司', matchedImportChannel: '随行付', currentChannel: '银盛', reason: '商户停业整顿，申请清除' },
    { merchantName: '长沙市湘味土菜馆', thirdPartyMerchantId: '820000034', aggregatedMerchantId: '8392017564830034', legalPerson: '何建国', salesPerson: '冯杰', teamName: '华中飞跃团队', opsCenter: '华中运营中心', branchOffice: '长沙分公司', matchedImportChannel: '随行付', currentChannel: '随行付', reason: '商户资料造假，审核不通过清除' },
  ],
  '000005': [
    { merchantName: '济南市泉城书店', thirdPartyMerchantId: '830000051', aggregatedMerchantId: '8392017564830051', legalPerson: '杨文静', salesPerson: '马超', teamName: '团队1', opsCenter: '华东运营中心', branchOffice: '济南分公司', matchedImportChannel: '易生', currentChannel: '易生', reason: '商户升级为连锁品牌，重新进件' },
    { merchantName: '洛阳市牡丹花坊', thirdPartyMerchantId: '830000052', aggregatedMerchantId: '8392017564830052', legalPerson: '高秀兰', salesPerson: '马超', teamName: '团队1', opsCenter: '华中运营中心', branchOffice: '洛阳分公司', matchedImportChannel: '拉卡拉', currentChannel: '拉卡拉', reason: '商户不再使用收款服务' },
  ],
  '000006': [
    { merchantName: '哈尔滨市北国冷饮店', thirdPartyMerchantId: '', aggregatedMerchantId: '8392017564830061', teamName: '东北先锋团队', matchedImportChannel: '拉卡拉', currentChannel: '拉卡拉', reason: '交易异常，三方要求关停整改' },
    { merchantName: '大连市滨海渔家菜馆', thirdPartyMerchantId: '840000062', aggregatedMerchantId: '', teamName: '东北先锋团队', matchedImportChannel: '国通', currentChannel: '国通', reason: '涉嫌违规经营，三方要求关停' },
  ],
  '000007': [
    { merchantName: '易生D1测试商户A', thirdPartyMerchantId: '800000308', aggregatedMerchantId: '8392017564839308', teamName: '华东战狼团队', matchedImportChannel: '易生', currentChannel: '易生', reason: '商户连续 90 日无交易，风险关停' },
    { merchantName: '易生D1测试商户B', thirdPartyMerchantId: '—', aggregatedMerchantId: '8392017564839309', teamName: '华东战狼团队', matchedImportChannel: '—', currentChannel: '易生', reason: '团队要求关停' },
  ],
};

/** 通用明细列定义（key 为明细对象字段名，width 为固定列宽，配合 table-fixed 使全部列在一屏内显示） */
interface ColumnDef { key: string; title: string; mono?: boolean; highlight?: boolean; width?: string; }

/** 批量清除商户 / 批量关停交易 重点关注列：有数据时高亮，无数据展示 0 / 无 */
const RISK_DETAIL_COLUMNS: ColumnDef[] = [
  { key: 'txnCount7d', title: '7天内的交易笔数', highlight: true, width: '7%' },
  { key: 'changingInfo', title: '正在变更的信息', highlight: true, width: '9%' },
  { key: 'deviceCount', title: '绑定设备/硬件/软件', highlight: true, width: '8%' },
];

/** 导入类申请明细的三项附加展示列 */
const CHANNEL_IMPORT_DETAIL_COLUMNS: ColumnDef[] = [
  { key: 'matchedImportChannel', title: '导入信息通道', width: '7%' },
  { key: 'currentChannel', title: '当前使用通道', width: '7%' },
  { key: 'detailTeamName', title: '所属团队', width: '8%' },
];

/** 通用基础列（商户名称 / 三方商户号 / 聚合商户号 / 申请原因） */
const BASE_DETAIL_COLUMNS: ColumnDef[] = [
  { key: 'merchantName', title: '商户名称', width: '11%' },
  { key: 'thirdPartyMerchantId', title: '三方商户号', mono: true, width: '9%' },
  { key: 'aggregatedMerchantId', title: '聚合商户号', mono: true, width: '11%' },
];
const REASON_COLUMN: ColumnDef = { key: 'reason', title: '申请原因', width: '10%' };

/** 按申请类型返回明细表列定义 */
function getDetailColumns(type: string): ColumnDef[] {
  if (type === '批量清除商户') {
    return [
      ...BASE_DETAIL_COLUMNS,
      { key: 'legalPerson', title: '法人姓名', width: '7%' },
      { key: 'salesPerson', title: '所属业务员', width: '6%' },
      ...CHANNEL_IMPORT_DETAIL_COLUMNS,
      ...RISK_DETAIL_COLUMNS,
      REASON_COLUMN,
    ];
  }
  if (type === '批量关停') {
    return [
      ...BASE_DETAIL_COLUMNS,
      ...CHANNEL_IMPORT_DETAIL_COLUMNS,
      ...RISK_DETAIL_COLUMNS,
      REASON_COLUMN,
    ];
  }
  return [...BASE_DETAIL_COLUMNS, REASON_COLUMN];
}

/** 批量变更活动明细列定义（商户名称 / 三方商户号 / 所属区域 / 原活动 / 新活动） */
const ACTIVITY_DETAIL_COLUMNS: ColumnDef[] = [
  { key: 'merchantName', title: '商户名称', width: '20%' },
  { key: 'thirdPartyMerchantNo', title: '三方商户号', mono: true, width: '14%' },
  { key: 'region', title: '所属区域', width: '16%' },
  { key: 'oldActivity', title: '原活动', width: '16%' },
  { key: 'newActivity', title: '新活动', width: '16%' },
];

/** 审核通过后在「新活动」后追加的流转状态列 */
const ACTIVITY_APPROVED_COLUMNS: ColumnDef[] = [
  { key: 'merchantConfirm', title: '商户确认', width: '9%' },
  { key: 'thirdAudit', title: '三方审核', width: '9%' },
];

const STATUS_STYLES: Record<string, string> = {
  待审核: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  审核通过: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  审核驳回: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

/** 审核通过后流转状态徽标样式（商户确认 / 三方审核） */
const FLOW_STATUS_STYLES: Record<string, string> = {
  待确认: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  已确认: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  待审核: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  已通过: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  已驳回: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

const TYPE_STYLES: Record<string, string> = {
  批量清除商户: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
  批量关停: 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300',
  批量变更活动: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300',
};

const TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '批量清除商户', label: '批量清除商户' },
  { value: '批量关停', label: '批量关停' },
  { value: '批量变更活动', label: '批量变更活动' },
];

const AUDIT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待审核', label: '待审核' },
  { value: '审核通过', label: '审核通过' },
  { value: '审核驳回', label: '审核驳回' },
];

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器（与商户资料变更审核筛选区一致） */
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

/** 弹窗明细表专用单元格：紧凑间距、允许换行，配合 table-fixed 在一屏内显示全部列 */
const DetailTh: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <th className={`px-2 py-2.5 text-left font-semibold text-slate-500 dark:text-zinc-400 whitespace-normal break-words align-top leading-tight ${className || ''}`}>
    {children}
  </th>
);

const DetailTd: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <td className={`px-2 py-2 text-slate-700 dark:text-zinc-300 whitespace-normal break-words align-top leading-relaxed ${className || ''}`}>
    {children}
  </td>
);

/** 时间（YYYY-MM-DD HH:mm:ss）是否在日期区间内；无时间返回 false（仅待/通过/驳回可匹配） */
const inDateRange = (timeStr: string, range: [string, string] | null): boolean => {
  if (!range || !range[0] || !range[1]) return true;
  if (timeStr === '—') return false;
  const d = timeStr.slice(0, 10);
  return d >= range[0] && d <= range[1];
};

const nowStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/** 按聚合商户号 → 三方商户号 → 商户名称 依次在系统商户库中匹配 */
function matchSystemMerchant(aggId?: string, thirdId?: string, name?: string): Merchant | undefined {
  const norm = (v?: string) => (v || '').trim();
  const pool = applyMerchantOverrides(MOCK_MERCHANTS);
  return (
    (norm(aggId) && pool.find((m) => (m.aggregatedMerchantId || '').trim() === norm(aggId))) ||
    (norm(thirdId) && pool.find((m) => (m.thirdPartyMerchantId || '').trim() === norm(thirdId))) ||
    (norm(name) && pool.find((m) => m.merchantName === norm(name))) ||
    undefined
  );
}

/**
 * 审核通过后，将批量申请的商户明细逐条落地：
 * - 批量清除商户 → 逐条写入「清除商户表」（清除商户记录）
 * - 批量关停 → 逐条写入「商户资料变更记录」，类型为「交易状态变更」（开启 → 关停）
 * 明细中缺失的字段（经营名称、入网审核状态、所属通道等）从系统商户库按商户号匹配补全。
 */
function applyApprovedApplication(app: BatchAuditApplication) {
  const now = nowStr();
  if (app.type === '批量清除商户') {
    const records: ClearRecord[] = app.details.map((d, idx) => {
      const merchant = matchSystemMerchant(d.aggregatedMerchantId, d.thirdPartyMerchantId, d.merchantName);
      const devices = getMerchantDevices(merchant);
      return {
        id: `${nextClearRecordId()}-${idx + 1}`,
        merchantId: merchant?.id || `BA-${app.id}-${idx + 1}`,
        createTime: now,
        merchantName: merchant?.merchantName || d.merchantName || '—',
        operatingName: merchant?.operatingName || '',
        aggregatedMerchantId: d.aggregatedMerchantId || merchant?.aggregatedMerchantId || '—',
        auditStatus: '审核通过',
        merchantAuditStatus: merchant?.auditStatus || '—',
        channel: merchant?.channel || app.channel || '—',
        merchantNature: merchant?.merchantNature || '—',
        settlementType: merchant?.settlementType || '—',
        thirdPartyMerchantId: d.thirdPartyMerchantId || merchant?.thirdPartyMerchantId || '—',
        operator: app.applicant,
        operatorAccount: merchant?.salesPersonAccount || '—',
        clearType: '正常清除',
        clearReason: d.reason || '批量清除商户申请',
        source: '管理后台',
        auditPerson: 'admin',
        auditTime: now,
        clearTime: now,
        deviceBinding: devices.length ? `已绑定（${devices.length} 台）` : '未绑定',
        serviceFeeRefund: '已退还',
        serviceFeeRefundTime: '—',
        orgStructure: merchant?.teamName || '—',
        salesmanName: merchant?.salesPerson || d.salesPerson || '—',
      };
    });
    useClearRecordsStore.getState().appendClearRecords(records);
    // 审核通过后自动解绑设备：每个商户的每台设备各写一条解绑记录
    const unbindRecords = app.details.flatMap((d) => {
      const merchant = matchSystemMerchant(d.aggregatedMerchantId, d.thirdPartyMerchantId, d.merchantName);
      return buildUnbindRecords({
        merchantName: merchant?.merchantName || d.merchantName || '—',
        merchantNo: d.aggregatedMerchantId || merchant?.aggregatedMerchantId || '—',
        devices: getMerchantDevices(merchant),
        operator: app.auditor && app.auditor !== '—' ? app.auditor : 'admin',
        remark: '批量清除审核通过，设备解绑',
      });
    });
    if (unbindRecords.length) useInventoryStore.getState().addBindRecords(unbindRecords);
  } else if (app.type === '批量关停') {
    app.details.forEach((d, idx) => {
      const merchant = matchSystemMerchant(d.aggregatedMerchantId, d.thirdPartyMerchantId, d.merchantName);
      appendStatusUpdateRecord({
        id: `TRA-${app.id}-${idx + 1}`,
        merchantId: merchant?.id || `BA-${app.id}-${idx + 1}`,
        merchantName: merchant?.merchantName || d.merchantName,
        operatingName: merchant?.operatingName,
        merchantNature: merchant?.merchantNature,
        contactPerson: merchant?.contactPerson,
        contactPhone: merchant?.contactPhone,
        thirdPartyMerchantId: d.thirdPartyMerchantId || merchant?.thirdPartyMerchantId,
        aggregatedMerchantId: d.aggregatedMerchantId || merchant?.aggregatedMerchantId,
        channel: merchant?.channel || (app.channel === '—' ? undefined : app.channel),
        source: '管理后台',
        optType: '交易状态变更',
        operationType: '交易状态变更',
        operator: 'admin',
        operationTime: now,
        recordTime: now,
        auditStatus: '已执行',
        merchantStatus: merchant?.merchantStatus || '正常',
        changes: [{ field: '交易状态', oldValue: '开启', newValue: '关停' }],
      });
    });
  } else if (app.type === '批量变更活动' && app.activityDetails) {
    // 批量变更活动：审核通过后按三方商户号匹配活动商户库，落地新活动。
    // 统一活动口径：①更新活动库 activityTag / activityName（与活动商户列表展示字段一致，列表可见变化）；
    // ②报名状态置「报名中」、备注「批量变更活动」；③回写主列表商户 signupActivity，使两套活动体系一致；
    // ④插入报名活动变更明细（历史以活动库实际原 activityTag 为准）。
    const ba = useBankActivityStore.getState();
    const operator = app.auditor && app.auditor !== '—' ? app.auditor : 'admin';
    const historyItems: Array<{ merchantKey: string; activityTag: string; operation: string; operator?: string; remark?: string }> = [];
    const mainMerchants = applyMerchantOverrides(MOCK_MERCHANTS);
    app.activityDetails.forEach((d) => {
      const target = ba.merchants.find((m) => m.thirdPartyMerchantNo === d.thirdPartyMerchantNo);
      if (target) {
        const oldTag = target.activityTag;
        ba.updateMerchant(target.key, {
          activityTag: d.newActivity,
          activityName: d.newActivity,
          registrationStatus: '报名中',
          registrationRemark: '批量变更活动',
        }, operator);
        historyItems.push({
          merchantKey: target.key,
          activityTag: d.newActivity,
          operation: '批量变更活动',
          operator,
          remark: `批量审核表 ${app.id} 审核通过：原活动「${oldTag}」→ 新活动「${d.newActivity}」`,
        });
        // 回写主列表商户「报名银行活动」，保持主列表与活动商户库活动口径一致
        const mainM = mainMerchants.find((mm) => mm.thirdPartyMerchantId === d.thirdPartyMerchantNo);
        if (mainM) {
          saveMerchantOverride({ id: mainM.id, signupActivity: d.newActivity });
        }
      }
    });
    ba.appendActivityChangeHistories(historyItems);
  } else if (app.type === '批量切换通道') {
    // 批量切换通道：审核通过后逐条落地（切换通道 + 联动活动商户）
    app.details.forEach((d) => {
      const merchant = matchSystemMerchant(d.aggregatedMerchantId, d.thirdPartyMerchantId, d.merchantName);
      if (merchant) {
        completeChannelSwitch(merchant.id, app.channel, {
          thirdPartyMerchantNo: merchant.thirdPartyMerchantId,
          activity: app.activity,
          auditor: app.auditor,
        });
      }
    });
  }
}

export default function BatchAuditTable() {
  const [rows, setRows] = useState<BatchAuditRow[]>(SAMPLE_ROWS);
  // 导入弹窗（批量清除商户 / 批量关停）提交的申请，合并进本表
  const addedApplications = useBatchAuditStore((s) => s.addedApplications);
  const syncedAppIdsRef = React.useRef<Set<string>>(new Set());
  /** 已落地过明细的申请 id，防止重复审核通过时重复写入下游表 */
  const approvedRowIdsRef = React.useRef<Set<string>>(new Set());
  useEffect(() => {
    if (addedApplications.length === 0) return;
    const hasNew = addedApplications.some((a) => !syncedAppIdsRef.current.has(a.id));
    if (!hasNew) return;
    addedApplications.forEach((a) => syncedAppIdsRef.current.add(a.id));
    // 仅追加表中不存在的新申请，避免覆盖已在本页审核过的行
    setRows((prev) => {
      const existIds = new Set(prev.map((r) => r.id));
      const appended = addedApplications
        .filter((a) => !existIds.has(a.id))
        .map(appRow);
      return appended.length ? [...appended, ...prev] : prev;
    });
  }, [addedApplications]);
  const [mainPage, setMainPage] = useState(1);
  const [mainPageSize, setMainPageSize] = useState(10);
  const [applyId, setApplyId] = useState('');
  const [applicant, setApplicant] = useState('');
  const [applyRange, setApplyRange] = useState<[string, string] | null>(null);
  const [type, setType] = useState('全部');
  const [auditStatus, setAuditStatus] = useState('全部');
  const [auditor, setAuditor] = useState('');
  const [auditRange, setAuditRange] = useState<[string, string] | null>(null);

  /** 当前打开的审核 / 详情弹窗对应的申请单 */
  const [modalRow, setModalRow] = useState<BatchAuditRow | null>(null);
  /** 弹窗模式：audit = 审核操作，detail = 查看详情（只读） */
  const [modalMode, setModalMode] = useState<'audit' | 'detail'>('audit');
  const [rejectReason, setRejectReason] = useState('');
  /** 各申请单的整单驳回原因（审核驳回时记录，详情页展示） */
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  const [detailPage, setDetailPage] = useState(1);
  /** 「7天内的交易笔数」计算标准说明浮层 */
  const [txnHelpOpen, setTxnHelpOpen] = useState(false);

  const rejectValid = rejectReason.replace(/\s/g, '').length >= 5;

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (applyId && !row.id.toLowerCase().includes(applyId.trim().toLowerCase())) return false;
      if (applicant && !row.applicant.includes(applicant.trim())) return false;
      if (type !== '全部' && row.type !== type) return false;
      if (auditStatus !== '全部' && row.auditStatus !== auditStatus) return false;
      if (auditor && !row.auditor.includes(auditor.trim())) return false;
      if (!inDateRange(row.applyTime, applyRange)) return false;
      if (!inDateRange(row.auditTime, auditRange)) return false;
      return true;
    });
  }, [rows, applyId, applicant, applyRange, type, auditStatus, auditor, auditRange]);

  const pagedRows = filteredRows.slice((mainPage - 1) * mainPageSize, mainPage * mainPageSize);

  const handleReset = () => {
    setMainPage(1);
    setApplyId('');
    setApplicant('');
    setApplyRange(null);
    setType('全部');
    setAuditStatus('全部');
    setAuditor('');
    setAuditRange(null);
  };

  const closeModal = () => {
    setModalRow(null);
    setRejectReason('');
  };

  /** 导出当前申请的全部商户明细（不受分页限制） */
  const handleExportDetails = () => {
    if (!modalRow) return;
    let exportCols = detailColumns;
    // 非活动变更类：在「所属业务员姓名」列后插入组织架构三列
    if (!isActivity) {
      const orgCols: ColumnDef[] = [
        { key: 'branchOffice', title: '所属分公司' },
        { key: 'opsCenter', title: '所属运营中心' },
        { key: 'teamName', title: '所属团队' },
      ];
      const salesIdx = detailColumns.findIndex((c) => c.key === 'salesPerson');
      const reasonIdx = detailColumns.findIndex((c) => c.key === 'reason');
      const insertAt = salesIdx >= 0 ? salesIdx + 1 : reasonIdx >= 0 ? reasonIdx : detailColumns.length;
      exportCols = [...detailColumns.slice(0, insertAt), ...orgCols, ...detailColumns.slice(insertAt)];
    }
    // 明细列（商户级）+ 申请单级字段（每行相同）
    const headers = [
      ...exportCols.map((c) => c.title),
      '申请人',
      '申请时间',
      '审核状态',
      '审核人',
      '审核时间',
      '驳回原因',
    ];
    const rows = allDetailRows.map((m) => [
      ...exportCols.map((c) => (m[c.key] as string) || '—'),
      modalRow.applicant,
      modalRow.applyTime,
      modalRow.auditStatus,
      modalRow.auditor,
      modalRow.auditTime,
      modalRow.rejectReason || '—',
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商户明细');
    XLSX.writeFile(wb, `批量审核明细_${modalRow.id}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  /** 审核通过 / 驳回：对同一批商户整体生效；通过后按类型落地明细数据 */
  const handleAudit = (result: '审核通过' | '审核驳回') => {
    if (!modalRow) return;
    if (result === '审核通过' && !approvedRowIdsRef.current.has(modalRow.id)) {
      approvedRowIdsRef.current.add(modalRow.id);
      // 导入弹窗提交的申请：直接落地；示例数据行：用示例明细构造申请落地
      const app = useBatchAuditStore.getState().addedApplications.find((a) => a.id === modalRow.id);
      if (app) {
        applyApprovedApplication(app);
      } else {
        const details = DETAIL_MAP[modalRow.id] || [];
        if (details.length) {
          applyApprovedApplication({
            id: modalRow.id,
            type: modalRow.type,
            count: modalRow.count,
            channel: modalRow.channel,
            applicant: modalRow.applicant,
            applyTime: modalRow.applyTime,
            auditStatus: '审核通过',
            auditor: 'admin',
            auditTime: nowStr(),
            details,
          });
        }
      }
    }
    if (result === '审核驳回') {
      // 记录整单驳回原因，供详情页展示
      setRejectReasonMap((prev) => ({ ...prev, [modalRow.id]: rejectReason.trim() }));
    }
    setRows((prev) =>
      prev.map((r) =>
        r.id === modalRow.id
          ? {
              ...r,
              auditStatus: result,
              auditor: 'admin',
              auditTime: nowStr(),
              // 驳回原因仅在「审核驳回」时留存，审核通过时清空
              rejectReason: result === '审核驳回' ? rejectReason.trim() : undefined,
            }
          : r,
      ),
    );
    // 同步回写会话内存中的申请（导入弹窗提交的申请），保证列表与详情口径一致
    useBatchAuditStore.getState().updateAudit(modalRow.id, {
      auditStatus: result,
      auditor: 'admin',
      auditTime: nowStr(),
      rejectReason: result === '审核驳回' ? rejectReason.trim() : undefined,
    });
    closeModal();
  };

  /** 明细表数据：示例明细 + 导入弹窗提交的申请明细 */
  const detailMap = useMemo(
    () => ({
      ...DETAIL_MAP,
      ...Object.fromEntries(addedApplications.map((a) => [a.id, a.details])),
    }),
    [addedApplications],
  );

  /** 批量变更活动的商户明细（示例 + 提交申请） */
  const activityDetailMap = useMemo(
    () => ({
      ...SAMPLE_ACTIVITY_DETAILS,
      ...Object.fromEntries(addedApplications.map((a) => [a.id, a.activityDetails || []])),
    }),
    [addedApplications],
  );

  const isActivity = !!modalRow && modalRow.type === '批量变更活动';
  /** 活动类详情：驳回时追加驳回原因列，通过后追加商户确认 / 三方审核列 */
  const isRejected = !!modalRow && modalRow.auditStatus === '审核驳回';
  const isApproved = !!modalRow && modalRow.auditStatus === '审核通过';
  const orderRejectReason = (modalRow && rejectReasonMap[modalRow.id]) || '';
  const activityRows = modalRow ? (activityDetailMap[modalRow.id] || []) : [];

  /**
   * 驳回原因：优先取行内记录（审核时写入），
   * 回退到种子数据中的驳回原因，避免旧状态/旧数据下展示为空。
   */
  const modalRejectReason = modalRow
    ? modalRow.rejectReason ?? SAMPLE_ROWS.find((r) => r.id === modalRow.id)?.rejectReason
    : undefined;
  const detailRows = modalRow ? detailMap[modalRow.id] || [] : [];
  const detailColumns = modalRow
    ? isActivity
      ? [
          ...ACTIVITY_DETAIL_COLUMNS,
          ...(isApproved ? ACTIVITY_APPROVED_COLUMNS : []),
        ]
      : getDetailColumns(modalRow.type)
    : [];
  /** 统一后的明细行（按当前申请类型取商户明细或活动变更明细，并补充状态字段） */
  const allDetailRows: Array<Record<string, string>> = (
    (isActivity ? activityRows : detailRows) as Array<Record<string, string>>
  ).map((r) => {
    if (!isActivity) {
      return {
        detailTeamName: r.teamName || '—',
        matchedImportChannel: r.matchedImportChannel || '—',
        currentChannel: r.currentChannel || '—',
        ...r,
        txnCount7d: r.txnCount7d || '0',
        changingInfo: r.changingInfo || '无',
        deviceCount: r.deviceCount || '0',
      };
    }
    const row = { ...r };
    if (isApproved) {
      row.merchantConfirm = row.merchantConfirm || '待确认';
      row.thirdAudit = row.thirdAudit || '待审核';
    }
    return row;
  });
  const pagedDetailRows = allDetailRows.slice((detailPage - 1) * DETAIL_PAGE_SIZE, detailPage * DETAIL_PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* 筛选区（样式与商户资料变更审核一致） */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
          <Field label="申请序号">
            <input
              className={inputCls}
              placeholder="请输入"
              value={applyId}
              onChange={(e) => setApplyId(e.target.value)}
            />
          </Field>
          <Field label="申请人">
            <input
              className={inputCls}
              placeholder="请输入"
              value={applicant}
              onChange={(e) => setApplicant(e.target.value)}
            />
          </Field>
          <Field label="申请时间">
            <DateRangePicker
              startDate={applyRange?.[0] || undefined}
              endDate={applyRange?.[1] || undefined}
              onChange={(s, e) => setApplyRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <Field label="类型">
            <M3Select value={type} onChange={(v) => setType((v as string) || '全部')} options={TYPE_OPTIONS} searchable={false} />
          </Field>
          <Field label="审核状态">
            <M3Select
              value={auditStatus}
              onChange={(v) => setAuditStatus((v as string) || '全部')}
              options={AUDIT_STATUS_OPTIONS}
              searchable={false}
            />
          </Field>
          <Field label="审核人">
            <input
              className={inputCls}
              placeholder="请输入"
              value={auditor}
              onChange={(e) => setAuditor(e.target.value)}
            />
          </Field>
          <Field label="审核时间">
            <DateRangePicker
              startDate={auditRange?.[0] || undefined}
              endDate={auditRange?.[1] || undefined}
              onChange={(s, e) => setAuditRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={() => undefined}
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
                <Th>申请序号</Th>
                <Th>类型</Th>
                <Th>数量</Th>
                <Th>申请人</Th>
                <Th>申请时间</Th>
                <Th>审核状态</Th>
                <Th>审核人</Th>
                <Th>审核时间</Th>
                <Th className="sticky right-0 !text-right bg-[#f8faff] dark:bg-zinc-800 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">操作</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-400 dark:text-zinc-500">
                    暂无符合条件的审核记录
                  </td>
                </tr>
              ) : (
                pagedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <Td className="font-mono">{row.id}</Td>
                    <Td>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${TYPE_STYLES[row.type] || 'bg-slate-100 text-slate-500'}`}
                      >
                        {row.type}
                      </span>
                    </Td>
                    <Td>{row.count}个商户</Td>
                    <Td>{row.applicant}</Td>
                    <Td className="font-mono">{row.applyTime}</Td>
                    <Td>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_STYLES[row.auditStatus] || 'bg-slate-100 text-slate-500'}`}
                      >
                        {row.auditStatus}
                      </span>
                    </Td>
                    <Td>{row.auditor}</Td>
                    <Td className="font-mono">{row.auditTime}</Td>
                    <Td className="sticky right-0 text-right bg-white dark:bg-zinc-900 shadow-[-2px_0_4px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-end gap-3">
                        {row.auditStatus === '待审核' && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalRow(row);
                              setModalMode('audit');
                              setRejectReason('');
                              setDetailPage(1);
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
                            setDetailPage(1);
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
        {/* 分页（完整样式：记录统计 + 页码 + 条/页 + 跳页） */}
        <Pagination
          totalItems={filteredRows.length}
          pageSize={mainPageSize}
          currentPage={mainPage}
          onPageChange={setMainPage}
          onPageSizeChange={(size) => {
            setMainPageSize(size);
            setMainPage(1);
          }}
        />
      </div>

      {/* 审核 / 详情弹窗 */}
      {modalRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={closeModal}>
          <div
            className="flex max-h-[88vh] w-[min(1080px,94vw)] flex-col overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 头部 */}
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                  {modalMode === 'audit' ? '批量审核' : '申请详情'}
                  <span className="ml-3 text-xs font-normal text-slate-400">
                    申请人：{modalRow.applicant}　申请时间：{modalRow.applyTime}
                  </span>
                </h3>
                <div className="mt-1.5">
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-sm font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                    类型：{modalRow.type}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* 商户明细表：表格区域纵向滚动，分页固定显示在下方 */}
            <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-7 py-4 custom-scrollbar">
              <table className="w-full table-fixed text-xs">
                <colgroup>
                  {detailColumns.map((c) => (
                    <col key={c.key} style={c.width ? { width: c.width } : undefined} />
                  ))}
                </colgroup>
                <thead className="bg-[#f8faff] dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400">
                  <tr>
                    {detailColumns.map((c) => (
                      <DetailTh key={c.key}>
                        {c.title}
                        {c.key === 'txnCount7d' && (
                          <span className="relative ml-0.5 inline-flex align-middle">
                            <button
                              type="button"
                              onClick={() => setTxnHelpOpen((v) => !v)}
                              className="p-0.5 rounded-full text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition-colors"
                              aria-label="查看计算标准"
                              title="查看计算标准"
                            >
                              <Info size={12} />
                            </button>
                            {txnHelpOpen && (
                              <span className="absolute left-0 top-full z-20 mt-1 block w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-normal leading-relaxed text-slate-600 shadow-lg">
                                统计该商户近 7 天内的成功交易笔数，不包含已退款的交易笔数；无交易数据显示 0。
                              </span>
                            )}
                          </span>
                        )}
                      </DetailTh>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {pagedDetailRows.map((m, i) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                      {detailColumns.map((c) => (
                        <DetailTd key={c.key} className={c.mono ? 'font-mono break-all' : ''}>
                          {c.key === 'merchantConfirm' || c.key === 'thirdAudit' ? (
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${FLOW_STATUS_STYLES[m[c.key] as string] || 'bg-slate-100 text-slate-500'}`}>
                              {(m[c.key] as string) || '—'}
                            </span>
                          ) : c.highlight ? (
                            (() => {
                              const raw = (m[c.key] as string) || '';
                              const empty = !raw || raw === '0' || raw === '无' || raw === '—';
                              const unit = c.key === 'txnCount7d' ? '笔' : c.key === 'deviceCount' ? '台' : '';
                              const text = (empty ? (c.key === 'changingInfo' ? '无' : '0') : raw) + unit;
                              return empty ? (
                                <span className="text-slate-400">{text}</span>
                              ) : (
                                <span className="font-bold text-rose-600 dark:text-rose-400">{text}</span>
                              );
                            })()
                          ) : (
                            (m[c.key] as string) || '—'
                          )}
                        </DetailTd>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              <div className="shrink-0 px-7 pb-1">
                <Pagination
                  totalItems={allDetailRows.length}
                  pageSize={DETAIL_PAGE_SIZE}
                  currentPage={detailPage}
                  onPageChange={setDetailPage}
                  onPageSizeChange={() => undefined}
                  compact
                />
              </div>
            </div>

            {/* 整单驳回原因（批量变更活动详情 + 审核驳回时展示） */}
            {modalMode === 'detail' && isActivity && isRejected && (
              <div className="mx-7 mb-3 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/50 dark:bg-rose-950/30 px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                  <AlertTriangle size={14} className="shrink-0" />
                  整单驳回原因
                </div>
                <p className="mt-1.5 pl-5 text-xs leading-relaxed text-rose-600/90 dark:text-rose-400/90">
                  {orderRejectReason || '—'}
                </p>
              </div>
            )}

            {/* 详情模式：底部展示审核状态 / 审核人 / 审核时间，右侧提供明细导出 */}
            {modalMode === 'detail' && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-7 py-4 border-t border-slate-100 dark:border-zinc-800 text-xs">
                <div><span className="text-slate-400">审核状态：</span><span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_STYLES[modalRow.auditStatus] || 'bg-slate-100 text-slate-500'}`}>{modalRow.auditStatus}</span></div>
                <div><span className="text-slate-400">审核人：</span><span className="text-slate-800 dark:text-zinc-200 font-semibold">{modalRow.auditor}</span></div>
                <div><span className="text-slate-400">审核时间：</span><span className="text-slate-800 dark:text-zinc-200 font-semibold tabular-nums">{modalRow.auditTime}</span></div>
                {/* 驳回时展示驳回原因 */}
                {modalRow.auditStatus === '审核驳回' && (
                  <div className="w-full flex items-start gap-1 pt-1">
                    <span className="text-slate-400 shrink-0">驳回原因：</span>
                    <span className="text-rose-600 dark:text-rose-300 font-medium leading-relaxed break-words">
                      {modalRejectReason || '—'}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleExportDetails}
                  className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all border border-slate-200 text-slate-600 hover:border-primary-400 hover:text-primary-600 active:scale-[0.98] cursor-pointer dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-primary-400"
                >
                  <Download size={13} />
                  导出明细
                </button>
              </div>
            )}

            {/* 审核模式：底部操作（不展示审核状态 / 审核人 / 审核时间） */}
            {modalMode === 'audit' && (
              <div className="px-7 py-4 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                <div>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={2}
                    placeholder="驳回原因（仅审核驳回时需填写，不少于 5 个字）"
                    className="w-full px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl text-xs text-slate-800 dark:text-zinc-200 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 resize-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    {rejectReason.length > 0 && !rejectValid && <span className="text-rose-500">驳回原因不足 5 个字</span>}
                  </p>
                </div>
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
            )}
          </div>
        </div>
      )}
    </div>
  );
}
