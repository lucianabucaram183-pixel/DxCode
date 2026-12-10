import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, RefreshCw, Info, X, Maximize2, ChevronDown } from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  ChannelSwitchModal,
  CsvSelectModal,
  CSV_IMPORT_XINGYE,
  checkTargetChannelSupport,
  normalizeChannelName,
  type SwitchEligibilityCtx,
  type CsvApplyRow,
} from '../../components/merchant/ChannelSwitchModal';
import ChannelSwitchDetailModal from '../../components/merchant/ChannelSwitchDetailModal';
import { ModifyPhoneModal, buildAllMerchants, type Merchant } from './MerchantList';
import { RegionSearchSelect } from '../../components/merchant/MerchantBasicInfoChangeModal';
import { useAuthStore } from '../../store/useAuthStore';
import { CHANNEL_SWITCH_CHANGED_EVENT, applyMerchantOverrides, saveMerchantOverride } from '../../utils/merchantStorage';
import { routeChannelSwitchSubmit, routeReOnboardSubmit, routeDirectSwitchSubmit, switchStartAudit, switchReOnboardAudit } from '../../utils/channelSwitchSubmit';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';

// 切换通道商户的「审核状态」优先取本次提交的通道审核状态；未提交时回退原 auditStatus（变更前通道状态）
const csAuditStatus = (m: Merchant): string => m.channelSwitchAuditStatus || m.auditStatus || '—';

/** 所属区域统一展示为「省-市-区」（兼容「广东省广州市天河区」「北京市朝阳区」等无分隔格式） */
const formatRegionDisplay = (v?: string): string => {
  const raw = (v || '').trim();
  if (!raw) return '—';
  if (raw.includes('-')) return raw;
  const m = raw.match(/^(.+?(?:省|自治区|特别行政区))(.+?(?:市|自治州|地区))(.+)$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const m2 = raw.match(/^(.+?市)(.+)$/);
  if (m2) return `${m2[1]}-${m2[2]}`;
  return raw;
};

const inputCls =
  'w-full min-w-0 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all font-medium placeholder:text-slate-400 placeholder:font-normal';

/** 提交来源展示文案：商户端 → 哆鑫宝APP，展业端 → 多鑫创联APP（数据仍存原枚举值，仅展示层替换） */
const SUBMIT_SOURCE_LABEL: Record<string, string> = {
  商户端: '哆鑫宝APP',
  展业端: '多鑫创联APP',
  多鑫创联小程序: '多鑫创联小程序',
};
const submitSourceLabel = (v?: string): string => {
  const raw = (v || '').trim();
  if (!raw) return '—';
  return SUBMIT_SOURCE_LABEL[raw] || raw;
};

/** 提交来源筛选项（值为数据原枚举，label 为展示文案） */
const SUBMIT_SOURCE_OPTIONS = [
  { value: '展业端', label: '多鑫创联APP' },
  { value: '商户端', label: '哆鑫宝APP' },
  { value: '多鑫创联小程序', label: '多鑫创联小程序' },
  { value: '管理后台', label: '管理后台' },
];

/** 当前时间格式化（YYYY-MM-DD HH:mm:ss），用于切换通道提交时间 */
const formatNow = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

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

const AUDIT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '未提交', label: '未提交' },
  { value: '待签约', label: '待签约' },
  { value: '终审中', label: '终审中' },
  { value: '终审转人工', label: '终审转人工' },
  { value: '终审驳回', label: '终审驳回' },
  { value: '终审拒绝', label: '终审拒绝' },
  { value: '已终止', label: '已终止' },
  { value: '审核通过', label: '审核通过' },
];

/** 存在驳回原因可查看的审核状态 */
const REJECT_STATUSES = ['预检驳回', '终审驳回', '终审拒绝'];
/** 切换通道商户按提交时间倒序：有提交时间的在前（最新在前），无提交时间的排在末尾 */
const bySubmitTimeDesc = (a: Merchant, b: Merchant): number => {
  const ta = a.channelChangeSubmitTime || '';
  const tb = b.channelChangeSubmitTime || '';
  if (ta === tb) return 0;
  if (!ta) return 1;
  if (!tb) return -1;
  return tb.localeCompare(ta);
};
/** 可切换通道（当前通道 / 目标通道只允许这 6 个，展示名与业务口径一致） */
const SWITCH_CHANNEL_OPTIONS = [
  { value: '银盛', label: '银盛' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '易生', label: '易生' },
  { value: '国通', label: '国通' },
  { value: '兴业自收单', label: '兴业银行' },
  { value: '平安自收单', label: '平安银行' },
];
const SWITCH_CHANNEL_VALUES = SWITCH_CHANNEL_OPTIONS.map((o) => o.value);

/** 通道展示名（导出与导入模板统一按业务口径，如「兴业自收单」导出为「兴业银行」） */
const channelDisplayLabel = (v?: string): string =>
  SWITCH_CHANNEL_OPTIONS.find((o) => o.value === (v || '').trim())?.label || (v || '');

/** 通道归一：不在 6 个可切换通道内的，按序号兜底映射到可切换通道 */
const toSwitchChannel = (channel: string | undefined, seed: number): string => {
  const normalized = normalizeChannelName(channel);
  if (SWITCH_CHANNEL_VALUES.includes(normalized)) return normalized;
  return SWITCH_CHANNEL_VALUES[Math.abs(seed) % SWITCH_CHANNEL_VALUES.length];
};

/** 目标通道归一，并保证与当前通道不同 */
const toSwitchTarget = (current: string, target: string | undefined, seed: number): string => {
  const normalized = toSwitchChannel(target, seed);
  if (normalized !== current) return normalized;
  return SWITCH_CHANNEL_VALUES[(SWITCH_CHANNEL_VALUES.indexOf(current) + 1) % SWITCH_CHANNEL_VALUES.length];
};

/** 切换通道商户页演示数据：覆盖 4 种审核状态（待签约 / 终审中 / 终审驳回 / 审核通过）× 6 个渠道 */
const CS_CHANNELS = SWITCH_CHANNEL_VALUES;
const CS_AUDIT = ['待签约', '终审中', '终审驳回', '终审拒绝', '审核通过'];
const CS_OPERATION_CENTERS = ['华南运营中心', '华东运营中心', '华北运营中心', '西南运营中心'];
const CS_BRANCH_COMPANIES = ['广东分公司', '上海分公司', '北京分公司', '四川分公司'];
const CS_CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安', '重庆', '南京', '苏州', '青岛', '厦门', '天津', '长沙', '郑州', '佛山', '东莞', '宁波', '无锡'];
const CS_INDUSTRIES = ['商贸', '科技', '电子', '餐饮', '物流', '文化传播', '建设工程', '信息技术', '旅游', '服饰', '医药', '食品', '家居', '汽车', '教育'];
/** 城市 -> 完整「省市区/县」路径（与 CHINA_REGION_OPTIONS 级联数据保持一致，直辖市为 市+区 结构） */
const CS_REGION_BY_CITY: Record<string, string> = {
  北京: '北京市朝阳区',
  上海: '上海市黄浦区',
  广州: '广东省广州市天河区',
  深圳: '广东省深圳市南山区',
  杭州: '浙江省杭州市西湖区',
  成都: '四川省成都市武侯区',
  武汉: '湖北省武汉市武昌区',
  西安: '陕西省西安市雁塔区',
  重庆: '重庆市渝中区',
  南京: '江苏省南京市玄武区',
  苏州: '江苏省苏州市姑苏区',
  青岛: '山东省青岛市市南区',
  厦门: '福建省厦门市思明区',
  天津: '天津市和平区',
  长沙: '湖南省长沙市岳麓区',
  郑州: '河南省郑州市金水区',
  佛山: '广东省佛山市禅城区',
  东莞: '广东省东莞市南城街道',
  宁波: '浙江省宁波市海曙区',
  无锡: '江苏省无锡市梁溪区',
};
/** 切换通道商户页数据源：重新模拟的演示数据（不再复用主列表，列表数据独立） */
const buildChannelSwitchMerchants = (): Merchant[] => {
  const list: Merchant[] = [];
  let seq = 0;
  CS_CHANNELS.forEach((channel) => {
    CS_AUDIT.forEach((auditStatus) => {
      // 终审拒绝仅平安渠道出现（其它渠道跳过）
      if (auditStatus === '终审拒绝' && channel !== '平安自收单') return;
      seq += 1;
      const city = CS_CITIES[seq % CS_CITIES.length];
      const industry = CS_INDUSTRIES[seq % CS_INDUSTRIES.length];
      const merchantName = `${city}${industry}有限公司`;
      const phone = String(13900000000 + seq * 7);
      const targetChannel = CS_CHANNELS[(CS_CHANNELS.indexOf(channel) + 1) % CS_CHANNELS.length];
      const channelChangeSubmitTime = `2026-05-${String(10 + (seq % 18)).padStart(2, '0')} 10:30:00`;
      list.push({
        id: `CS${String(seq).padStart(3, '0')}`,
        createTime: '2026-05-20 09:00:00',
        merchantName,
        operatingName: `${city}${industry}经营部`,
        contactPerson: `联系人${seq}`,
        contactPhone: phone,
        aggregatedMerchantId: `AG${String(800000000 + seq * 13).padStart(11, '0')}`,
        merchantNature: seq % 2 === 0 ? '企业' : '个体户',
        accountType: seq % 3 === 0 ? '对私法人' : '对公',
        duoxinbaoAccount: phone,
        channel,
        targetChannel,
        auditStatus,
        thirdPartyMerchantId: auditStatus === '审核通过' ? `8${String(100000000 + seq * 7).padStart(11, '0')}` : '',
        merchantStatus: '正常',
        transactionStatus: '开启',
        onboardingTime: auditStatus === '审核通过' ? '2026-05-21 10:00:00' : '',
        wechatPush: '绑定',
        merchantAbbr: `CS${seq}`,
        merchantType: '企业',
        legalPerson: `法人${seq}`,
        teamName: `团队${seq % 6 + 1}`,
        salesPerson: `业务员${seq % 10 + 1}`,
        salesPersonAccount: `1350000${String(seq % 100).padStart(2, '0')}`,
        signupActivity: '兴业银行',
        merchantRegion: CS_REGION_BY_CITY[city] || '广东省广州市天河区',
        operatingCenter: CS_OPERATION_CENTERS[seq % CS_OPERATION_CENTERS.length],
        branchCompany: CS_BRANCH_COMPANIES[seq % CS_BRANCH_COMPANIES.length],
        firstEntryTime: '2026-05-21 10:00:00',
        channelChangeStatus: '无',
        channelChangeSubmitter: '系统管理员',
        channelChangeSubmitSource: (['展业端', '商户端', '多鑫创联小程序', '管理后台'] as const)[seq % 4],
        channelChangeSubmitTime,
      });
    });
  });
  // ===== [TEST-DATA] 重新入网演示：审核通过的目标通道（与商户列表 8101 / 8102 的主通道共同构成「重新入网通道」）=====
  list.push(
    {
      id: '8101',
      createTime: '2026-04-08 09:30:00',
      merchantName: '重新入网-易生回归国通商户A',
      operatingName: '重新入网易生回归国通A',
      contactPerson: '人8101',
      contactPhone: '13900008101',
      aggregatedMerchantId: '9182736453918101',
      merchantNature: '企业',
      accountType: '对公',
      duoxinbaoAccount: '13900008101',
      channel: '易生',
      targetChannel: '国通',
      auditStatus: '审核通过',
      channelSwitchAuditStatus: '审核通过',
      thirdPartyMerchantId: '83000008101',
      merchantStatus: '正常',
      transactionStatus: '开启',
      onboardingTime: '2026-04-08 10:00:00',
      wechatPush: '绑定',
      merchantAbbr: 'SRN01',
      merchantType: '企业',
      legalPerson: '人8101',
      teamName: '团队1',
      salesPerson: '业务员1',
      salesPersonAccount: '13500000001',
      operatingCenter: '华南运营中心',
      branchCompany: '广东分公司',
      signupActivity: '兴业银行',
      merchantRegion: '广东省广州市天河区',
      channelChangeStatus: '无',
      channelChangeSubmitter: '系统管理员',
      channelChangeSubmitSource: '管理后台',
      channelChangeSubmitTime: '2026-06-18 10:20:00',
      firstEntryTime: '2026-04-08 10:00:00',
    },
    {
      id: '8102',
      createTime: '2026-04-09 09:40:00',
      merchantName: '重新入网-银盛回归拉卡拉商户B',
      operatingName: '重新入网银盛回归拉卡拉B',
      contactPerson: '人8102',
      contactPhone: '13900008102',
      aggregatedMerchantId: '9182736452918102',
      merchantNature: '企业',
      accountType: '对私法人',
      duoxinbaoAccount: '13900008102',
      channel: '银盛',
      targetChannel: '拉卡拉',
      auditStatus: '审核通过',
      channelSwitchAuditStatus: '审核通过',
      thirdPartyMerchantId: '83000008102',
      merchantStatus: '正常',
      transactionStatus: '开启',
      onboardingTime: '2026-04-09 10:00:00',
      wechatPush: '绑定',
      merchantAbbr: 'SRN02',
      merchantType: '企业',
      legalPerson: '人8102',
      teamName: '团队2',
      salesPerson: '业务员2',
      salesPersonAccount: '13900008102',
      operatingCenter: '华东运营中心',
      branchCompany: '上海分公司',
      signupActivity: '兴业银行',
      merchantRegion: '上海市黄浦区',
      channelChangeStatus: '无',
      channelChangeSubmitter: '系统管理员',
      channelChangeSubmitSource: '管理后台',
      channelChangeSubmitTime: '2026-06-20 15:05:00',
      firstEntryTime: '2026-04-09 10:00:00',
    },
    // 演示：审核状态「终审转人工」的数据（目标通道 = 易生）
    {
      id: '8103',
      createTime: '2026-05-12 11:20:00',
      merchantName: '终审转人工-拉卡拉转易生商户C',
      operatingName: '终审转人工易生C',
      contactPerson: '人8103',
      contactPhone: '13900008103',
      aggregatedMerchantId: '9182736452918103',
      merchantNature: '个体户',
      accountType: '对私非法人',
      duoxinbaoAccount: '13900008103',
      channel: '拉卡拉',
      targetChannel: '易生',
      auditStatus: '审核通过',
      channelSwitchAuditStatus: '终审转人工',
      thirdPartyMerchantId: '83000008103',
      merchantStatus: '正常',
      transactionStatus: '开启',
      onboardingTime: '2026-04-10 09:30:00',
      wechatPush: '绑定',
      merchantAbbr: 'SRN03',
      merchantType: '个体户',
      legalPerson: '人8103',
      teamName: '团队3',
      salesPerson: '业务员3',
      salesPersonAccount: '13900008103',
      operatingCenter: '华北运营中心',
      branchCompany: '北京分公司',
      signupActivity: '易生钱包·扫码优惠',
      merchantRegion: '北京市朝阳区建国路88号',
      channelChangeStatus: '切换中',
      channelChangeSubmitter: '业务员3',
      channelChangeSubmitSource: '多鑫创联小程序',
      channelChangeSubmitTime: '2026-05-12 11:25:00',
      firstEntryTime: '2026-04-10 09:30:00',
    },
    // ===== [TEST-DATA] 审核状态「未提交」演示：已入网可切换、但尚未发起通道切换（无提交人 / 提交来源 / 提交时间）=====
    {
      id: '8104',
      createTime: '2026-05-26 10:10:00',
      merchantName: '未提交-易生转国通商户D',
      operatingName: '未提交易生D',
      contactPerson: '人8104',
      contactPhone: '13900008104',
      aggregatedMerchantId: '9182736452918104',
      merchantNature: '企业',
      accountType: '对公',
      duoxinbaoAccount: '13900008104',
      channel: '易生',
      targetChannel: '国通',
      auditStatus: '审核通过',
      channelSwitchAuditStatus: '未提交',
      thirdPartyMerchantId: '83000008104',
      merchantStatus: '正常',
      transactionStatus: '开启',
      onboardingTime: '2026-04-12 09:30:00',
      wechatPush: '绑定',
      merchantAbbr: 'NSB04',
      merchantType: '企业',
      legalPerson: '人8104',
      teamName: '团队4',
      salesPerson: '业务员4',
      salesPersonAccount: '13900008104',
      operatingCenter: '华南运营中心',
      branchCompany: '广东分公司',
      signupActivity: '无活动',
      merchantRegion: '广东省深圳市南山区',
      channelChangeStatus: '无',
      channelChangeSubmitter: '',
      channelChangeSubmitTime: '',
      firstEntryTime: '2026-04-12 09:30:00',
    },
    {
      id: '8105',
      createTime: '2026-05-28 14:40:00',
      merchantName: '未提交-拉卡拉转银盛商户E',
      operatingName: '未提交拉卡拉E',
      contactPerson: '人8105',
      contactPhone: '13900008105',
      aggregatedMerchantId: '9182736452918105',
      merchantNature: '个体户',
      accountType: '对私法人',
      duoxinbaoAccount: '13900008105',
      channel: '拉卡拉',
      targetChannel: '银盛',
      auditStatus: '审核通过',
      channelSwitchAuditStatus: '未提交',
      thirdPartyMerchantId: '83000008105',
      merchantStatus: '正常',
      transactionStatus: '开启',
      onboardingTime: '2026-04-15 15:20:00',
      wechatPush: '绑定',
      merchantAbbr: 'NSB05',
      merchantType: '个体户',
      legalPerson: '人8105',
      teamName: '团队5',
      salesPerson: '业务员5',
      salesPersonAccount: '13900008105',
      operatingCenter: '华东运营中心',
      branchCompany: '上海分公司',
      signupActivity: '兴业银行',
      merchantRegion: '上海市黄浦区',
      channelChangeStatus: '无',
      channelChangeSubmitter: '',
      channelChangeSubmitTime: '',
      firstEntryTime: '2026-04-15 15:20:00',
    },
  );
  return list;
};

/** 切换通道商户页数据源：在 24 条演示 mock 之上，并入「主商户列表」中已发起通道切换（有进行中变更）的商户，
 *  以同步从商户列表提交的切换申请（override 经 applyMerchantOverrides 落位到对应商户）。 */
const buildSwitchPageMerchants = (): Merchant[] => {
  const mockList = buildChannelSwitchMerchants();
  // 含「进行中」的切换，以及已产生切换记录（含「审核通过」）的商户，便于在列表中查看历史切换记录
  const mainChanged = applyMerchantOverrides(buildAllMerchants()).filter(
    (m) => (!!m.channelChangeStatus && m.channelChangeStatus !== '无') || !!m.channelSwitchAuditStatus
  );
  // 对「主列表变更 + 演示 mock」整体应用 override，使 mock 商户的切换在刷新后也能保留
  // 同一商户以主列表中最新发起的切换为准（避免 id 相同的演示记录重复出现）
  const seen = new Set<string>();
  const merged = [...mainChanged, ...mockList].filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
  // 演示数据兜底补齐展示字段，保证列表不出现「-」占位
  const TEAMS = ['团队1', '团队2', '团队3', '团队4', '团队5', '团队6'];
  const OPS_CENTERS = ['华南运营中心', '华东运营中心', '华北运营中心', '华中运营中心'];
  const BRANCHES = ['广东分公司', '上海分公司', '北京分公司', '湖北分公司', '浙江分公司', '四川分公司'];
  const filled = applyMerchantOverrides(merged).map((m, i) => {
    // 当前通道 / 目标通道统一限定为 6 个可切换通道，且二者不能相同
    const channel = toSwitchChannel(m.channel, i);
    const targetChannel = m.targetChannel ? toSwitchTarget(channel, m.targetChannel, i + 1) : undefined;
    // 「未提交」：尚未发起通道切换，提交人 / 提交来源 / 提交时间保持为空，不做兜底填充
    const notSubmitted = m.channelSwitchAuditStatus === '未提交';
    return {
      ...m,
      channel,
      targetChannel,
      teamName: m.teamName || TEAMS[i % TEAMS.length],
      operatingCenter: m.operatingCenter || OPS_CENTERS[i % OPS_CENTERS.length],
      branchCompany: m.branchCompany || BRANCHES[i % BRANCHES.length],
      salesPerson: m.salesPerson || `业务员${(i % 10) + 1}`,
      salesPersonAccount: m.salesPersonAccount || `1350000${String((i % 90) + 10).padStart(4, '0')}`,
      channelChangeSubmitter: notSubmitted ? '' : m.channelChangeSubmitter || '系统管理员',
      channelChangeSubmitTime: notSubmitted ? '' : m.channelChangeSubmitTime || '2026-05-20 10:00:00',
      channelChangeSubmitSource: notSubmitted ? undefined : m.channelChangeSubmitSource || '管理后台',
      signupActivity: m.signupActivity || '兴业银行',
    };
  });
  return filled;
};

/** 通道彩色胶囊样式（与审核管理-商户预检列表「入网通道」列保持一致） */
const getChannelBadgeClass = (channel: string): string => {
  switch (channel) {
    case '平安自收单': return 'bg-[#f95700] text-white';
    case '中投': return 'bg-[#00a854] text-white';
    case '华夏自收单-GT': return 'bg-[#b91c1c] text-white';
    case '哆鑫宝特殊费率': return 'bg-[#1d4ed8] text-white';
    case '兴业自收单': return 'bg-[#0284c7] text-white';
    case '国通': return 'bg-[#4f46e5] text-white';
    case '拉卡拉': return 'bg-[#0891b2] text-white';
    case '易生':
    case '易生-YCB': return 'bg-[#059669] text-white';
    case '乐刷': return 'bg-[#d97706] text-white';
    case '富友': return 'bg-[#7c3aed] text-white';
    case '银盛': return 'bg-[#c026d3] text-white';
    default: return 'bg-slate-700 text-white';
  }
};
/** 是否展示「驳回原因」按钮：驳回类状态，或终审中经补件重提进入 */
const showRejectReason = (m: Merchant): boolean =>
  REJECT_STATUSES.includes(csAuditStatus(m)) || (csAuditStatus(m) === '终审中' && !!m.channelSwitchResubmitted);

/** 驳回原因模拟数据（与列表审核状态 / 所属通道保持一致，不前后矛盾） */
const REJECT_REASON_TEXT = '入网资料提交失败：注册地址与经营地址后8位字符不相等时,租赁合同影像不能为空';

/** P10 切换通道商户：展示可发起通道切换的商户，支持单户 / 批量发起切换 */
export default function ChannelSwitchMerchants() {
  const role = useAuthStore((s) => s.user?.role);
  const isAdmin = !role || /admin|管理|超级/i.test(role || '');
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';
  const switchCtx: SwitchEligibilityCtx = { isAdmin, ownerName: operator };

  // 商户数据与商户列表同源（含覆盖与切换演示字段），不持久化。
  // 本页聚焦「已入网可切换」商户，剔除「未提交 / 待预检 / 预检中 / 预检驳回」阶段（这些阶段不可发起切换，仅在商户列表保留用于其他演示）。
  const [merchants, setMerchants] = useState<Merchant[]>(buildSwitchPageMerchants);
  const [recentSwitchIds, setRecentSwitchIds] = useState<Set<string>>(new Set());

  // 自动重新读取：页面重新聚焦 / 标签页可见 / 路由返回 / 商户列表提交切换后，均重新构建列表，
  // 以同步「商户列表」写入 localStorage 的 override（applyMerchantOverrides 读取同一份）
  useEffect(() => {
    const refresh = () => setMerchants(buildSwitchPageMerchants());
    const onVisibility = () => { if (document.visibilityState === 'visible') refresh(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(CHANNEL_SWITCH_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(CHANNEL_SWITCH_CHANGED_EVENT, refresh);
    };
  }, []);
  const [switchModal, setSwitchModal] = useState<Merchant | null>(null);
  const [rejectModal, setRejectModal] = useState<Merchant | null>(null);
  // 终审驳回：补充驳回原因弹窗
  const [supplementTarget, setSupplementTarget] = useState<Merchant | null>(null);
  const [supplementText, setSupplementText] = useState('');
  const [supplementError, setSupplementError] = useState('');
  const [detailSwitchMerchant, setDetailSwitchMerchant] = useState<Merchant | null>(null);
  const [modifyPhoneMerchant, setModifyPhoneMerchant] = useState<Merchant | null>(null);
  const [signLinkModal, setSignLinkModal] = useState<Merchant | null>(null);
  const [terminateTarget, setTerminateTarget] = useState<Merchant | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const moreMenuItems = (m: Merchant): { label: string; onClick: () => void }[] => {
    const items: { label: string; onClick: () => void }[] = [];
    // 「未提交」：尚未发起通道切换，无签约 / 审核状态更新 / 终止等操作
    if (csAuditStatus(m) === '未提交') return items;
    if (csAuditStatus(m) === '待签约') {
      items.push(
        { label: '更新签约链接', onClick: () => setSignLinkModal(m) },
        { label: '签约状态更新', onClick: () => showToast('签约状态已更新（演示）') },
        { label: '修改签约手机号', onClick: () => setModifyPhoneMerchant(m) },
      );
    }
    // 「审核状态更新」收进「更多」：审核状态非审核通过 / 审核拒绝 / 已终止时展示
    if (!['审核通过', '审核拒绝', '已终止'].includes(csAuditStatus(m))) {
      items.push({
        label: '审核状态更新',
        onClick: () => showToast(`已发起审核状态更新【${m.merchantName}】：当前审核状态「${csAuditStatus(m)}」（演示）`, 'success'),
      });
    }
    // 「终审驳回」可补充驳回原因（补充结果回写至「驳回原因」查看弹窗）
    if (csAuditStatus(m) === '终审驳回') {
      items.push({ label: '补充驳回原因', onClick: () => openSupplementReject(m) });
    }
    // 审核状态非「审核通过」时，可终止切换通道
    if (csAuditStatus(m) !== '审核通过') {
      items.push({ label: '终止切换通道', onClick: () => setTerminateTarget(m) });
    }
    return items;
  };

  /** 打开「补充驳回原因」弹窗：默认带出当前驳回原因，便于在此基础上补充 */
  const openSupplementReject = (m: Merchant) => {
    setSupplementTarget(m);
    setSupplementText(m.channelSwitchRejectReason || REJECT_REASON_TEXT);
    setSupplementError('');
  };

  /** 提交补充的驳回原因：写入商户 override 后刷新列表，供「驳回原因」弹窗读取 */
  const submitSupplementReject = () => {
    if (!supplementTarget) return;
    const text = supplementText.trim();
    if (!text) {
      setSupplementError('请填写驳回原因');
      return;
    }
    saveMerchantOverride({ id: supplementTarget.id, channelSwitchRejectReason: text });
    setMerchants(buildSwitchPageMerchants());
    setSupplementTarget(null);
    setSupplementText('');
    setSupplementError('');
    showToast(`已补充【${supplementTarget.merchantName}】的驳回原因`);
  };
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [importXingyeOpen, setImportXingyeOpen] = useState(false);

  // —— 筛选 ——
  const [fName, setFName] = useState('');
  const [fAggId, setFAggId] = useState('');
  const [fDuoxinbao, setFDuoxinbao] = useState('');
  const [fSales, setFSales] = useState('');
  const [fChannel, setFChannel] = useState('全部');
  const [fCurChannel, setFCurChannel] = useState('全部');
  const [fSubmitStart, setFSubmitStart] = useState('');
  const [fSubmitEnd, setFSubmitEnd] = useState('');
  const [fAuditStatus, setFAuditStatus] = useState('全部');
  // 多选筛选：默认「全部」，选中具体项时自动移除「全部」
  const [fTeam, setFTeam] = useState<string[]>(['全部']);
  const [fOperatingCenter, setFOperatingCenter] = useState<string[]>(['全部']);
  const [fBranchCompany, setFBranchCompany] = useState<string[]>(['全部']);
  const [fSubmitSource, setFSubmitSource] = useState<string[]>(['全部']);
  const [fRegion, setFRegion] = useState('全部');

  // —— 分页 / 提示 ——
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  /** 「更多」下拉菜单定位（与商户列表一致：右对齐，下方空间不足时向上弹出） */
  const getMenuPortalStyle = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const menuWidth = 192;
    const margin = 6;
    const padding = 12;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    let left = rect.right - menuWidth;
    if (left < padding) left = padding;
    if (left + menuWidth > vw - padding) left = vw - menuWidth - padding;

    const spaceBelow = vh - rect.bottom - margin - padding;
    const spaceAbove = rect.top - margin - padding;

    // Position above if space below is tight (less than 300px) and above has more space
    const showAbove = spaceBelow < 300 && spaceAbove > spaceBelow;

    if (showAbove) {
      return {
        position: 'fixed' as const,
        bottom: `${vh - rect.top + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceAbove)}px`,
      };
    } else {
      return {
        position: 'fixed' as const,
        top: `${rect.bottom + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceBelow)}px`,
      };
    }
  };

  /** 点击菜单外部 / 滚动 / 缩放时关闭「更多」菜单 */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-portal-trigger]') || target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    const handleScrollOrResize = (event: Event) => {
      const target = event.target as HTMLElement;
      if (target && target.closest && target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const teamOptions = useMemo(() => {
    const set = new Set(merchants.map((m) => m.teamName).filter(Boolean) as string[]);
    return [{ value: '全部', label: '全部' }, ...Array.from(set).sort().map((v) => ({ value: v, label: v }))];
  }, [merchants]);
  const operatingCenterOptions = useMemo(() => {
    const set = new Set(merchants.map((m) => m.operatingCenter).filter(Boolean) as string[]);
    return [{ value: '全部', label: '全部' }, ...Array.from(set).sort().map((v) => ({ value: v, label: v }))];
  }, [merchants]);
  const branchCompanyOptions = useMemo(() => {
    const set = new Set(merchants.map((m) => m.branchCompany).filter(Boolean) as string[]);
    return [{ value: '全部', label: '全部' }, ...Array.from(set).sort().map((v) => ({ value: v, label: v }))];
  }, [merchants]);
  const submitSourceOptions = useMemo(
    () => [{ value: '全部', label: '全部' }, ...SUBMIT_SOURCE_OPTIONS],
    [],
  );
  /** 当前通道筛选项：固定为 6 个可切换通道（银盛 / 拉卡拉 / 易生 / 国通 / 兴业银行 / 平安银行） */
  const currentChannelOptions = useMemo(
    () => [{ value: '全部', label: '全部' }, ...SWITCH_CHANNEL_OPTIONS],
    [],
  );

  /** 多选筛选联动：勾选「全部」则清空其它项；勾选具体项则移除「全部」；全部取消时回退到「全部」 */
  const handleMultiFilterChange = (current: string[], setter: (v: string[]) => void) => (next: string[]) => {
    const addedAll = next.includes('全部') && !current.includes('全部');
    if (addedAll) {
      setter(['全部']);
      return;
    }
    const picked = next.filter((v) => v !== '全部');
    setter(picked.length > 0 ? picked : ['全部']);
  };

  /** 多选筛选匹配：包含「全部」或命中任一选中值 */
  const matchMulti = (selected: string[], value?: string): boolean =>
    selected.includes('全部') || selected.includes((value || '').trim());

  const filteredData = useMemo(() => merchants.filter((m) => {
    if (fName && !m.merchantName.toLowerCase().includes(fName.trim().toLowerCase())) return false;
    if (fAggId && !(m.aggregatedMerchantId || '').toLowerCase().includes(fAggId.trim().toLowerCase())) return false;
    if (fDuoxinbao && !(m.duoxinbaoAccount || '').toLowerCase().includes(fDuoxinbao.trim().toLowerCase())) return false;
    if (fSales) {
      const kw = fSales.trim().toLowerCase();
      const hit = (m.salesPerson || '').toLowerCase().includes(kw) || (m.salesPersonAccount || '').toLowerCase().includes(kw);
      if (!hit) return false;
    }
    if (fChannel !== '全部' && (m.targetChannel || m.channel) !== fChannel) return false;
    if (fCurChannel !== '全部' && m.channel !== fCurChannel) return false;
    if (fSubmitStart || fSubmitEnd) {
      const submitDate = (m.channelChangeSubmitTime || '').slice(0, 10);
      if (!submitDate) return false;
      if (fSubmitStart && submitDate < fSubmitStart) return false;
      if (fSubmitEnd && submitDate > fSubmitEnd) return false;
    }
    if (fAuditStatus !== '全部' && csAuditStatus(m) !== fAuditStatus) return false;
    if (!matchMulti(fTeam, m.teamName)) return false;
    if (!matchMulti(fOperatingCenter, m.operatingCenter)) return false;
    if (!matchMulti(fBranchCompany, m.branchCompany)) return false;
    if (!matchMulti(fSubmitSource, m.channelChangeSubmitSource)) return false;
    if (fRegion !== '全部') {
      // 三级区域前缀匹配（兼容带/不带分隔符）
      const norm = (v?: string) => (v || '').replace(/[-\s]/g, '');
      if (!norm(m.merchantRegion).startsWith(norm(fRegion))) return false;
    }
    return true;
  }).sort(bySubmitTimeDesc), [merchants, fName, fAggId, fDuoxinbao, fSales, fChannel, fCurChannel, fSubmitStart, fSubmitEnd, fAuditStatus, fTeam, fOperatingCenter, fBranchCompany, fSubmitSource, fRegion]);

  const paginatedData = filteredData.slice((page - 1) * pageSize, page * pageSize);

  // 筛选结果变化时清空勾选并回到第一页
  useEffect(() => { setSelectedIds(new Set()); }, [filteredData]);
  useEffect(() => { setPage(1); }, [fName, fAggId, fDuoxinbao, fSales, fChannel, fCurChannel, fSubmitStart, fSubmitEnd, fAuditStatus, fTeam, fOperatingCenter, fBranchCompany, fSubmitSource, fRegion, filteredData]);

  const handleReset = () => {
    setFName(''); setFAggId(''); setFDuoxinbao(''); setFSales('');
    setFChannel('全部'); setFCurChannel('全部'); setFSubmitStart(''); setFSubmitEnd('');
    setFAuditStatus('全部');
    setFTeam(['全部']); setFOperatingCenter(['全部']); setFBranchCompany(['全部']); setFSubmitSource(['全部']); setFRegion('全部');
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
  const handleConfirmSwitch = (
    id: string,
    target: string,
    opts?: { activity?: string; notify?: '展业端' | '商户端'; reOnboard?: boolean; fastApprove?: boolean },
  ) => {
    const m = merchants.find((x) => x.id === id);
    const err = m ? checkTargetChannelSupport(target, m) : null;
    if (err) { showToast(err, 'error'); return; }
    const submitTime = formatNow();
    // 重新入网：生成切换通道商户记录，审核状态按渠道展示「待审核 / 待签约」
    if (m && opts?.reOnboard) {
      const auditStatus = routeReOnboardSubmit({ ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId }, target, operator, submitTime, opts?.activity, opts?.notify ?? '管理后台');
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channelChangeStatus: '待审核',
        targetChannel: target,
        channelChangeStep: `切换中·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
        channelSwitchAuditStatus: auditStatus,
      } : x));
      setRecentSwitchIds((prev) => new Set(prev).add(id));
      showToast(`已重新入网至「${target}」，切换通道记录审核状态：${auditStatus}`, 'success');
      return;
    }
    // 直接切换：目标通道为历史已入网通道，复用历史资质立即割接生效
    if (m && opts?.fastApprove) {
      const recordStatus = routeDirectSwitchSubmit(
        { ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId },
        target,
        m.channel,
        operator,
        submitTime,
        opts?.activity,
        opts?.notify ?? '管理后台',
      );
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channel: target,
        channelChangeStatus: '无',
        targetChannel: target,
        channelChangeStep: `已切换·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
        channelSwitchAuditStatus: recordStatus,
      } : x));
      setRecentSwitchIds((prev) => new Set(prev).add(id));
      showToast(`已成功直接切换至【${target}】，收单与结算已即刻割接生效！`, 'success');
      return;
    }
    if (m) {
      // 本地即时反映「待审核」状态（不提前改通道，等待审核通过后由 override 落地）
      setMerchants((prev) => prev.map((x) => x.id === id ? {
        ...x,
        channelChangeStatus: '待审核',
        targetChannel: target,
        channelChangeStep: `切换中·${target}`,
        channelChangeSubmitter: operator,
        channelChangeSubmitTime: submitTime,
        channelChangeSubmitSource: opts?.notify ?? '管理后台',
        notifyTarget: opts?.notify,
        // 通道切换审核状态：仅「切换通道商户」列表展示，商户列表保持变更前通道状态
        channelSwitchAuditStatus: switchStartAudit(target),
      } : x));
      // 统一落库：写入切换通道商户 override + 生成商户预检记录（含所选活动）
      routeChannelSwitchSubmit({ ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId }, target, operator, submitTime, opts?.activity, opts?.notify ?? '管理后台');
    }
    setRecentSwitchIds((prev) => new Set(prev).add(id));
    showToast(`已发起「${target}」通道切换（演示）`);
  };

  // —— 发起切换（批量）——
  const handleConfirmBatch = (ids: string[], target: string, activity?: string, notify?: '展业端' | '商户端') => {
    // 信任批量弹窗「匹配成功」已校验过的 id（口径与 checkChannelSwitchEligibility 一致，不再二次限制为「审核通过」）
    const eligible = merchants.filter((m) => ids.includes(m.id));
    if (eligible.length === 0) {
      showToast('所选商户均不符合通道切换条件，请检查审核状态', 'error');
      return;
    }
    const blocked = eligible.filter((m) => !!checkTargetChannelSupport(target, m));
    if (blocked.length > 0) {
      showToast(`以下商户目标通道不支持其进件类型，已拦截：${blocked.map((m) => m.merchantName).join('、')}`, 'error');
      return;
    }
    const submitTime = formatNow();
    const switched = eligible;
    // 批量切换不判断目标通道是否已入网，统一按「重新入网」流程走（审核状态按渠道取值）
    const batchAuditStatus = switchReOnboardAudit(target);
    // 本地即时反映「待审核」状态（不提前改通道，等待审核通过后由 override 落地）
    setMerchants((prev) => prev.map((m) => (ids.includes(m.id)) ? {
      ...m,
      channelChangeStatus: '待审核',
      targetChannel: target,
      channelChangeStep: `切换中·${target}`,
      channelChangeSubmitter: operator,
      channelChangeSubmitTime: submitTime,
      channelChangeSubmitSource: notify ?? '管理后台',
      notifyTarget: notify,
      // 通道切换审核状态：仅「切换通道商户」列表展示，商户列表保持变更前通道状态
      channelSwitchAuditStatus: batchAuditStatus,
    } : m));
    // 统一按重新入网链路落库（生成切换记录 + 商户预检，按渠道进入待审核/待签约）
    switched.forEach((m) => {
      const payload = { ...m, thirdPartyMerchantNo: m.thirdPartyMerchantId };
      routeReOnboardSubmit(payload, target, operator, submitTime, activity, notify ?? '管理后台');
    });
    setRecentSwitchIds((prev) => { const n = new Set(prev); eligible.forEach((m) => n.add(m.id)); return n; });
    // 批量切换不进入批量审核：提交后直接生成切换通道商户记录（待审核），走通道变更审核流
    showToast(`已提交 ${switched.length} 户通道切换申请，已生成切换通道记录并通知商户配合后续事宜。`);
  };

  /** 终止切换通道：将审核状态更新为「已终止」并持久化 */
  const handleConfirmTerminate = () => {
    if (!terminateTarget) return;
    const id = terminateTarget.id;
    setMerchants((prev) => prev.map((x) => (x.id === id ? { ...x, channelSwitchAuditStatus: '已终止' } : x)));
    saveMerchantOverride({ id, channelSwitchAuditStatus: '已终止' });
    setTerminateTarget(null);
    showToast('已终止切换通道', 'success');
  };

  // —— 导出当前筛选结果（字段与「导入兴业变更通道数据」模板一致，便于回传后重新导入） ——
  const handleExport = () => {
    const header = ['三方商户号', '商户名称', '目标通道', '报名活动', '审核状态'];
    const rows = filteredData.map((m) => [
      m.thirdPartyMerchantId || '',
      m.merchantName,
      channelDisplayLabel(m.targetChannel || m.channel),
      m.signupActivity || '',
      csAuditStatus(m),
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

  // —— 导入兴业变更通道数据：按「三方商户号 + 商户名称」匹配列表，回写目标通道 / 报名活动 / 审核状态 ——
  const handleXingyeImportApply = (rows: CsvApplyRow[]) => {
    if (rows.length === 0) return;
    const byId = new Map<string, Merchant>(merchants.map((m) => [m.id, m] as [string, Merchant]));
    const patches = new Map<string, Partial<Merchant>>();
    rows.forEach((row) => {
      const m = byId.get(row.id);
      if (!m) return;
      const patch: Partial<Merchant> = {
        targetChannel: row.target || m.targetChannel || m.channel,
        signupActivity: row.activity || m.signupActivity,
        channelSwitchAuditStatus: row.auditStatus || m.channelSwitchAuditStatus,
      };
      patches.set(row.id, patch);
      // 落库：写入商户 override，页面刷新 / 重新构建列表后仍保留回写结果
      saveMerchantOverride({ id: row.id, ...patch });
    });
    if (patches.size === 0) return;
    setMerchants((prev) => prev.map((m) => (patches.has(m.id) ? { ...m, ...patches.get(m.id) } : m)));
    setImportXingyeOpen(false);
    showToast(`已导入兴业变更通道数据 ${patches.size} 户，目标通道 / 报名活动 / 审核状态已更新。`, 'success');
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
          <FilterItem label="当前通道">
            <M3Select value={fCurChannel} onChange={(v) => setFCurChannel((v as string) || '全部')} options={currentChannelOptions} placeholder="选择当前通道" searchable={false} />
          </FilterItem>
          <FilterItem label="目标通道">
            <M3Select value={fChannel} onChange={(v) => setFChannel((v as string) || '全部')} options={[{ value: '全部', label: '全部' }, ...SWITCH_CHANNEL_OPTIONS]} placeholder="选择目标通道" searchable={false} />
          </FilterItem>
          <FilterItem label="提交时间">
            <DateRangePicker
              startDate={fSubmitStart}
              endDate={fSubmitEnd}
              onChange={(start, end) => { setFSubmitStart(start); setFSubmitEnd(end); }}
            />
          </FilterItem>
          <FilterItem label="审核状态">
            <M3Select value={fAuditStatus} onChange={(v) => setFAuditStatus((v as string) || '全部')} options={AUDIT_STATUS_OPTIONS} placeholder="选择审核状态" searchable={false} />
          </FilterItem>
          <FilterItem label="哆鑫宝账号">
            <input className={inputCls} placeholder="请输入哆鑫宝主号" value={fDuoxinbao} onChange={(e) => setFDuoxinbao(e.target.value)} />
          </FilterItem>
          <FilterItem label="业务员信息">
            <input className={inputCls} placeholder="请输入账号/姓名" value={fSales} onChange={(e) => setFSales(e.target.value)} />
          </FilterItem>
          <FilterItem label="所属区域">
            <RegionSearchSelect
              value={fRegion === '全部' ? '' : fRegion}
              onChange={(val) => setFRegion(val || '全部')}
              allowAllLevels
            />
          </FilterItem>
          <FilterItem label="所属团队">
            <MultiSelect options={teamOptions} value={fTeam} onChange={handleMultiFilterChange(fTeam, setFTeam)} placeholder="选择所属团队（可多选）" />
          </FilterItem>
          <FilterItem label="所属运营中心">
            <MultiSelect options={operatingCenterOptions} value={fOperatingCenter} onChange={handleMultiFilterChange(fOperatingCenter, setFOperatingCenter)} placeholder="选择运营中心（可多选）" />
          </FilterItem>
          <FilterItem label="所属分公司">
            <MultiSelect options={branchCompanyOptions} value={fBranchCompany} onChange={handleMultiFilterChange(fBranchCompany, setFBranchCompany)} placeholder="选择分公司（可多选）" />
          </FilterItem>
          <FilterItem label="提交来源">
            <MultiSelect options={submitSourceOptions} value={fSubmitSource} onChange={handleMultiFilterChange(fSubmitSource, setFSubmitSource)} placeholder="选择提交来源（可多选）" />
          </FilterItem>
        </div>

        <div className="flex items-center justify-end gap-3 mt-4 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={() => setMerchants(buildSwitchPageMerchants())}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 筛选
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
            {/* 导出（文字按钮） */}
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              导出
            </button>
            {/* 导入兴业变更通道数据 */}
            <button
              type="button"
              onClick={() => setImportXingyeOpen(true)}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              导入兴业变更通道数据
            </button>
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
                <th className={`w-32 ${TH_CLS}`}>哆鑫宝账号</th>
                <th className={`w-40 ${TH_CLS}`}>所属区域</th>
                <th className={`w-24 ${TH_CLS}`}>当前通道</th>
                <th className={`w-32 ${TH_CLS}`}>当前通道银行活动</th>
                <th className={`w-24 ${TH_CLS}`}>目标通道</th>
                <th className={`w-28 ${TH_CLS}`}>目标活动</th>
                <th className={`w-44 ${TH_CLS}`}>业务员信息</th>
                <th className={`w-32 ${TH_CLS}`}>所属团队</th>
                <th className={`w-24 ${TH_CLS}`}>审核状态</th>
                <th className={`w-24 ${TH_CLS}`}>提交来源</th>
                <th className={`w-24 ${TH_CLS}`}>提交人</th>
                <th className={`w-36 ${TH_CLS}`}>提交时间</th>
                <th className="w-56 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider sticky right-0 bg-[#f8faff] shadow-[-2px_0_4px_rgba(0,0,0,0.02)] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={17} className="px-4 py-12 text-center text-xs text-gray-400">暂无数据</td>
                </tr>
              ) : (
                paginatedData.map((m) => {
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
                      <td className={`${TD_CLS} font-mono`}>{m.duoxinbaoAccount}</td>
                      <td className={TD_CLS}>{formatRegionDisplay(m.merchantRegion)}</td>
                      <td className={TD_CLS}>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide shadow-xs ${getChannelBadgeClass(m.channel)}`}>
                          {m.channel}
                        </span>
                      </td>
                      <td className={TD_CLS}>{getMerchantSignupActivity(m) || '无活动'}</td>
                      <td className={TD_CLS}>
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide shadow-xs ${getChannelBadgeClass(m.targetChannel || m.channel)}`}>
                          {m.targetChannel || m.channel}
                        </span>
                      </td>
                      <td className={TD_CLS}>{m.signupActivity || '无'}</td>
                      <td className={TD_CLS}>{m.salesPerson}（{m.salesPersonAccount}）</td>
                      <td className={TD_CLS}>
                        <div className="font-medium text-gray-700">{m.teamName}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          {m.operatingCenter} / {m.branchCompany}
                        </div>
                      </td>
                      <td className={`${TD_CLS} ${REJECT_STATUSES.includes(csAuditStatus(m)) ? 'text-rose-600' : ''}`}>{csAuditStatus(m)}</td>
                      <td className={TD_CLS}>{submitSourceLabel(m.channelChangeSubmitSource)}</td>
                      <td className={TD_CLS}>{m.channelChangeSubmitter || '—'}</td>
                      <td className={`${TD_CLS} font-mono`}>{m.channelChangeSubmitTime || '—'}</td>
                      <td className="w-56 min-w-[13rem] px-3 py-3 text-center whitespace-nowrap sticky right-0 bg-white shadow-[-2px_0_4px_rgba(0,0,0,0.02)] border-l border-gray-50">
                        <div className="flex flex-nowrap items-center justify-center gap-x-2 text-primary-600 text-xs font-semibold">
                          {csAuditStatus(m) !== '审核通过' && (
                            <button type="button" onClick={() => setDetailSwitchMerchant(m)} className="hover:text-primary-900 transition-colors cursor-pointer">详情</button>
                          )}
                          {showRejectReason(m) && (
                            <button type="button" onClick={() => setRejectModal(m)} className="hover:text-primary-900 transition-colors cursor-pointer">驳回原因</button>
                          )}
                          {moreMenuItems(m).length > 0 && (
                            <div className="relative">
                              <button
                                type="button"
                                data-portal-trigger="true"
                                onClick={(e) => {
                                  setAnchorEl(e.currentTarget);
                                  setOpenMenuId(openMenuId === m.id ? null : m.id);
                                }}
                                className="flex items-center hover:text-primary-900 transition-colors cursor-pointer"
                              >
                                更多 <ChevronDown size={14} className="ml-0.5" />
                              </button>

                              {openMenuId === m.id && anchorEl && createPortal(
                                <div
                                  data-portal-menu="true"
                                  style={getMenuPortalStyle(anchorEl)}
                                  className="w-48 bg-white border border-gray-200 rounded-xl shadow-2xl z-[9999] py-1 text-center overflow-y-auto overscroll-contain divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100"
                                >
                                  <div className="flex flex-col">
                                    {moreMenuItems(m).map((it) => (
                                      <button
                                        key={it.label}
                                        type="button"
                                        onClick={() => { it.onClick(); setOpenMenuId(null); }}
                                        className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left cursor-pointer"
                                      >
                                        {it.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>,
                                document.body
                              )}
                            </div>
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
                <span className="text-gray-800 leading-relaxed break-all">{rejectModal.channelSwitchRejectReason || REJECT_REASON_TEXT}</span>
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

      {/* 补充驳回原因弹窗（仅「终审驳回」由「更多」进入） */}
      {supplementTarget && (
        <div className="fixed inset-0 z-[100] bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-150" onClick={() => setSupplementTarget(null)}>
          <div
            className="w-full max-w-[640px] rounded-2xl bg-white dark:bg-slate-800 shadow-2xl border border-gray-100 dark:border-slate-700 overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 头部 */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-slate-700">
              <span className="text-sm font-bold text-gray-900 dark:text-slate-100">驳回原因</span>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setSupplementTarget(null)}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            {/* 内容：驳回原因文本域 */}
            <div className="px-5 py-5">
              <div className="rounded-2xl border border-gray-200 dark:border-slate-600 bg-gray-50/60 dark:bg-slate-900/40 p-3 transition-all focus-within:border-primary-500 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-primary-500/15">
                <textarea
                  value={supplementText}
                  onChange={(e) => { setSupplementText(e.target.value.slice(0, 500)); setSupplementError(''); }}
                  rows={6}
                  placeholder="请输入驳回原因"
                  className="w-full resize-none border-0 bg-transparent p-0 text-sm leading-relaxed text-gray-800 dark:text-slate-100 outline-none placeholder:text-gray-400 dark:placeholder:text-slate-500"
                />
                <div className="mt-1 text-right text-xs text-gray-400 dark:text-slate-500">{supplementText.length}/500</div>
              </div>
              {supplementError && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{supplementError}</p>}
            </div>
            {/* 底部按钮 */}
            <div className="px-5 py-3.5 border-t border-gray-100 dark:border-slate-700 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setSupplementTarget(null)}
                className="h-9 px-5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all active:scale-[0.98] cursor-pointer"
              >
                取 消
              </button>
              <button
                type="button"
                onClick={submitSupplementReject}
                className="h-9 px-5 rounded-xl bg-primary-600 text-white text-xs font-semibold shadow-md shadow-primary-600/25 hover:bg-primary-700 transition-all active:scale-[0.98] cursor-pointer"
              >
                提 交
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 终止切换通道确认弹窗 */}
      {terminateTarget && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={() => setTerminateTarget(null)}>
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-sm flex flex-col animate-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <span className="text-sm font-bold text-gray-900">终止切换通道</span>
              <X size={17} className="cursor-pointer hover:text-gray-600 transition-colors" onClick={() => setTerminateTarget(null)} />
            </div>
            <div className="px-5 py-6 text-sm text-gray-700">确定终止切换通道？</div>
            <div className="px-5 py-3.5 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" onClick={() => setTerminateTarget(null)} className="px-5 py-1.5 rounded-md border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer">取 消</button>
              <button type="button" onClick={handleConfirmTerminate} className="px-5 py-1.5 rounded-md bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 transition-all cursor-pointer">确 认</button>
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

      {/* 切换通道商户详情（只读） */}
      {detailSwitchMerchant && (
        <ChannelSwitchDetailModal merchant={detailSwitchMerchant} onClose={() => setDetailSwitchMerchant(null)} />
      )}

      {/* 修改签约手机号（复用主列表弹窗） */}
      {modifyPhoneMerchant && (
        <ModifyPhoneModal merchant={modifyPhoneMerchant} onClose={() => setModifyPhoneMerchant(null)} />
      )}

      {/* 查询签约链接 */}
      {signLinkModal && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" onClick={() => setSignLinkModal(null)}>
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-md flex flex-col animate-in zoom-in-95 duration-150" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
              <span className="text-sm font-bold text-gray-900">更新签约链接</span>
              <X size={17} className="cursor-pointer hover:text-gray-600 transition-colors" onClick={() => setSignLinkModal(null)} />
            </div>
            <div className="px-5 py-5 space-y-4 text-xs">
              <div className="flex items-center gap-6">
                <span className="w-16 shrink-0 text-gray-500">商户名称</span>
                <span className="text-gray-800">{signLinkModal.merchantName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-gray-500">签约链接</span>
                <span className="text-gray-800 break-all flex-1">https://www.duoxinchuanglian.com/sign/{signLinkModal.aggregatedMerchantId}</span>
              </div>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(`https://www.duoxinchuanglian.com/sign/${signLinkModal.aggregatedMerchantId}`); showToast('已复制签约链接'); }}
                className="px-3 py-1.5 rounded-md border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer"
              >
                复制链接
              </button>
            </div>
            <div className="px-5 py-3.5 border-t border-gray-100 flex justify-end gap-3">
              <button type="button" onClick={() => setSignLinkModal(null)} className="px-5 py-1.5 rounded-md border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all cursor-pointer">关 闭</button>
            </div>
          </div>
        </div>
      )}

      {/* 导入兴业变更通道数据（与商户列表共用导入弹窗，使用兴业专用配置） */}
      {importXingyeOpen && createPortal(
        <CsvSelectModal
          allMerchants={merchants}
          config={CSV_IMPORT_XINGYE}
          onClose={() => setImportXingyeOpen(false)}
          onApply={handleXingyeImportApply}
        />,
        document.body,
      )}

    </div>
  );
}
