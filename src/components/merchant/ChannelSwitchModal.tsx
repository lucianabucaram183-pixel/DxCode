import React, { useRef, useState, useEffect } from 'react';
import { CloudUpload, ArrowLeft, CheckCircle2, ChevronDown, Upload, FileSpreadsheet, Download, Search, PencilLine, X, ZoomIn, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { SectionTitle } from './MerchantDetailModal';
import { isValidIdCard, isValidPhone, isValidEmail, parseValidityRange, ValidityRangeInput, getChannelFieldList, getChangeInitValues, IMAGE_MATERIALS, CHANNEL_ATTACHMENTS, RegionSearchSelect, type FieldDef, type AttachmentItem } from './MerchantBasicInfoChangeModal';
import { CHINA_REGION_OPTIONS } from '../../constants/chinaRegions';
import Cascader from '../../components/ui/Cascader';
import M3Select from '../../components/ui/M3Select';
import { saveMerchantOverride, CHANNEL_SWITCH_CHANGED_EVENT } from '../../utils/merchantStorage';
import { isReOnboardTarget } from '../../utils/reonboardChannels';
import { hasChannelRatePolicy } from '../../data/d0SettlementRules';
import { SWITCH_LIMIT_TIP, isChannelSwitchLimitReached } from '../../utils/channelSwitchLimit';

/** 可选目标通道全集（同时也是可发起切换的当前通道范围：银盛 / 易生 / 国通 / 拉卡拉 / 兴业 / 平安） */
export const CHANNELS = ['易生', '国通', '银盛', '拉卡拉', '兴业自收单', '平安自收单'];

/** 当前通道不在可切换范围时的统一提示 */
export const CHANNEL_RANGE_TIP = '不在可切换通道范围内';

/** 通道名称归一：兼容文件/接口中的银行全称与简称写法 */
export function normalizeChannelName(channel?: string): string {
  const raw = (channel || '').trim();
  const alias: Record<string, string> = {
    兴业银行: '兴业自收单',
    兴业: '兴业自收单',
    平安银行: '平安自收单',
    平安: '平安自收单',
    华夏银行: '华夏自收单-GT',
  };
  return alias[raw] || raw;
}

/** 是否在可切换通道范围内（兼容「兴业 / 平安」简称写法） */
export function isSwitchableChannel(channel?: string): boolean {
  if (!(channel || '').trim()) return false;
  return CHANNELS.includes(normalizeChannelName(channel));
}

export interface SwitchEligibilityCtx {
  /** 是否为管理员/超管（管理员可发起任意归属商户的切换） */
  isAdmin: boolean;
  /** 当前登录人作为归属人的名称（非管理员时用于归属人校验） */
  ownerName: string;
}

/**
 * 通道切换准入校验：返回首个不通过原因。
 * 用于「更多」菜单灰置、发起弹窗与批量任务的不可切判定。
 */
export function checkChannelSwitchEligibility(
  m: Merchant,
  ctx: SwitchEligibilityCtx,
  _recent?: Set<string>,
): { ok: boolean; reason?: string } {
  // 可切换通道范围：仅银盛 / 易生 / 国通 / 拉卡拉 / 兴业 / 平安
  if (!isSwitchableChannel(m.channel)) return { ok: false, reason: CHANNEL_RANGE_TIP };
  if (m.merchantStatus !== '正常') return { ok: false, reason: `商户状态为「${m.merchantStatus}」，不可切换` };
  if ((m.transactionStatus || '关停') !== '开启') return { ok: false, reason: `交易状态为「${m.transactionStatus || '关停'}」，需先开启交易` };
  if (!SWITCH_ALLOWED_AUDIT.includes(m.auditStatus)) return { ok: false, reason: `当前审核状态为「${m.auditStatus}」，不可发起通道切换` };
  if (m.channelChangeStatus && m.channelChangeStatus !== '无') return { ok: false, reason: '该商户通道变更进行中，不可重复发起' };
  // 同一商户 24h 内「发起 + 重提」累计 ≤3 次（持久化统计，刷新不重置）
  if (isChannelSwitchLimitReached(m.id)) return { ok: false, reason: SWITCH_LIMIT_TIP };
  if (!ctx.isAdmin && m.owner && m.owner !== ctx.ownerName) return { ok: false, reason: `仅归属人（${m.owner}）可发起切换` };
  return { ok: true };
}

/** 可发起通道切换的审核状态：审核通过 / 待提交(未提交) / 预检驳回 / 终审驳回 / 待签约 */
export const SWITCH_ALLOWED_AUDIT = ['待提交', '未提交', '预检驳回', '终审驳回', '待签约', '审核通过'];

const OVERLAY = 'fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4';
const CARD = 'w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-auto';
const BTN = 'px-4 py-2 rounded-xl text-sm font-medium transition-all';
const BTN_PRIMARY = 'bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed';
const BTN_GHOST = 'bg-slate-100 text-slate-600 hover:bg-slate-200';

interface SingleProps {
  merchant: Merchant;
  ctx?: SwitchEligibilityCtx;
  recent?: Set<string>;
  onClose: () => void;
  onConfirmSwitch?: (
    id: string,
    target: string,
    extra?: {
      activity?: string;
      supplemented?: Record<string, string>;
      notify?: '展业端' | '商户端';
      /** 重新入网：生成切换通道记录，审核状态按渠道展示待审核 / 待签约 */
      reOnboard?: boolean;
      /** 提交即审核通过：仅目标通道命中「重新入网」判定时为 true */
      fastApprove?: boolean;
    },
  ) => void;
  /** 只读模式：用于切换通道商户列表「详情」（与发起页 UI 完全一致，含附件） */
  readOnly?: boolean;
  /** 进入模式：switch=常规切换（未入网通道）；reOnBoard=重新入网（已入网通道） */
  mode?: 'switch' | 'reOnBoard';
  /** 预填的目标通道（由「选择通道」弹窗带入，可修改） */
  initialTarget?: string;
}

// ─── 入网信息项 schema（与变更页一致：全字段可编辑、必填按通道*标识、有效期/区域/行业/图片/身份证/手机号校验） ───
type FieldType = 'text' | 'select' | 'dateRange' | 'regionCascader' | 'searchSelect' | 'image';
interface EnrollField { key: string; label: string; value: string; type?: FieldType; options?: string[]; full?: boolean; required?: boolean; }
interface EnrollAttach { key: string; label: string; value: string; required?: boolean; }
interface EnrollSection { key: string; title: string; attachments: EnrollAttach[]; fields: EnrollField[]; }

const INDUSTRY_OPTIONS = ['零售', '超市便利店', '餐饮', '服饰鞋包', '美容美发', '教育培训', '医疗健康', '酒店住宿', '电子产品', '家居建材', '汽车服务', '物流快递', '休闲娱乐', '生活服务', '其他'];

// 字段 → 模块归类（文档从表 8 大分区：经营信息 / 基础信息 / 法人信息 / 结算信息 / 对公信息 / 费率信息 / 附件信息 / 附加信息）
type ModuleKey = 'business' | 'basic' | 'legal' | 'settlement' | 'corporate' | 'rate' | 'attach' | 'extra';
const MODULE_ORDER: ModuleKey[] = ['business', 'basic', 'legal', 'settlement', 'corporate', 'rate', 'attach', 'extra'];
const MODULE_TITLE: Record<ModuleKey, string> = {
  business: '经营信息', basic: '基础信息', legal: '法人信息', settlement: '结算信息', corporate: '对公信息', rate: '费率信息', attach: '附件信息', extra: '附加信息',
};
// 附件图片归属模块：营业执照图片→经营信息，身份证图片→法人信息，其余→附件信息
const IMAGE_MODULE: Record<string, ModuleKey> = {
  businessLicenseImg: 'business',
  idCardFrontImg: 'legal',
  idCardBackImg: 'legal',
  handHeldIdCardImg: 'legal',
};
function imageModule(key: string): ModuleKey {
  return IMAGE_MODULE[key] || 'attach';
}

const ACTIVITIES = [
  '兴业银行哈尔滨分行活动',
  '浦发银行太原分行活动',
  '民生银行哈尔滨分行活动',
  '民生银行银川分行活动',
  '民生银行昆明分行活动',
  '民生银行重庆分行活动',
  '兴业银行福州分行活动',
  '民生银行吉林分行活动',
  '民生银行乌鲁木齐分行活动',
];

// 附件缩略图占位图
const ATTACH_IMG = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400';

// 未单独配置附件清单的通道（乐刷 / 富友 / 华夏自收单-GT 等）通用兜底
export const GENERIC_ATTACHMENTS: AttachmentItem[] = [
  { key: 'storefrontImg', label: '门头照' },
  { key: 'cashierImg', label: '收银台照' },
  { key: 'interiorImg', label: '店内环境照' },
  { key: 'policyNoticeImg', label: '手持政策告知书', optional: true },
  { key: 'supplementImg', label: '补充资料', optional: true },
];

// 区域值 字符串 <-> 数组（兼容变更页的“省-市-区”与切换页的“省 / 市 / 区”）
const regionToArr = (s: string): string[] => (s ? s.split(/[\s/｜|,\-]/).map((x) => x.trim()).filter(Boolean) : []);
const regionToStr = (arr: string[]): string => (arr || []).join(' / ');

// 是否为「有值」（图片/文本通用：排除 无需 / 未上传 / 空 / —）
const hasValue = (v: string): boolean => {
  const t = (v ?? '').trim();
  return t !== '' && t !== '无需' && t !== '未上传' && t !== '—';
};

// 可搜索单选（所属行业 MCC，与变更页一致）
function SearchableSelect({ value, options, placeholder, onChange }: { value: string; options: string[]; placeholder?: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const filt = options.filter((o) => o.toLowerCase().includes(q.toLowerCase()));
  return (
    <div ref={ref} className="relative flex-1">
      <div onClick={() => setOpen(!open)} className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white cursor-pointer flex items-center justify-between hover:border-primary-400">
        <span className={value ? 'text-slate-900 truncate' : 'text-slate-400'}>{value || placeholder || '请选择'}</span>
        <ChevronDown size={12} className="text-slate-400 shrink-0 ml-1.5" />
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-2xl max-h-56 overflow-auto">
          <div className="p-2 border-b flex items-center gap-2 bg-slate-50">
            <Search size={13} className="text-slate-400 shrink-0" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索行业" className="w-full text-xs bg-transparent outline-none" />
          </div>
          <div className="divide-y divide-slate-50">
            {filt.length ? filt.map((o) => (
              <div key={o} onClick={() => { onChange(o); setOpen(false); setQ(''); }} className={`px-3 py-1.5 text-xs cursor-pointer hover:bg-slate-50 ${o === value ? 'text-primary-600 font-medium' : 'text-slate-700'}`}>{o}</div>
            )) : <div className="px-3 py-2 text-xs text-slate-400">无匹配</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// 图片卡片（可上传 / 删除 / 预览）；悬浮展示遮罩 + 放大镜预览 / 绿色上传 / 右上角删除
function ImageCard({ label, value, isUpdated, onUpload, onDelete, readOnly }: { label: string; value: string; isUpdated?: boolean; onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void; onDelete: () => void; readOnly?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const src = value && value.startsWith('data:') ? value : (value === '已上传' ? ATTACH_IMG : '');
  const empty = !src;
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex items-start justify-between gap-1">
        <span className="text-xs font-semibold text-slate-600 leading-snug break-words flex-1">{label}</span>
        {isUpdated && <span className="shrink-0 text-[10px] bg-emerald-100 text-emerald-700 px-1 rounded">已更新</span>}
      </div>
      <div className="group relative aspect-[4/3] w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
        {empty ? (
          readOnly ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-1">
              <Upload size={18} /><span className="text-[10px]">未上传</span>
            </div>
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1 hover:bg-slate-50 transition">
              <Upload size={18} /><span className="text-[10px]">点击上传</span>
            </button>
          )
        ) : (
          <>
            <img src={src} alt={label} className="w-full h-full object-cover" />
            {/* 悬浮遮罩：放大镜预览 + 绿色上传（只读模式仅保留预览） */}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition">
              <button
                type="button"
                title="预览"
                onClick={() => setPreview(true)}
                className="w-9 h-9 rounded-full bg-white text-slate-600 flex items-center justify-center shadow-lg hover:bg-slate-100 hover:scale-105 transition"
              >
                <ZoomIn size={17} />
              </button>
              {!readOnly && (
                <button
                  type="button"
                  title="上传"
                  onClick={() => inputRef.current?.click()}
                  className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg hover:bg-emerald-600 hover:scale-105 transition"
                >
                  <Upload size={16} />
                </button>
              )}
            </div>
            {/* 右上角删除（只读模式不展示） */}
            {!readOnly && (
              <button
                type="button"
                title="删除"
                onClick={onDelete}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/90 text-slate-500 flex items-center justify-center shadow opacity-0 group-hover:opacity-100 hover:bg-white hover:text-rose-500 transition"
              >
                <X size={13} />
              </button>
            )}
          </>
        )}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onUpload} />
      </div>
      {/* 预览大图（点击遮罩关闭） */}
      {preview && src && (
        <div className="fixed inset-0 z-[9999] bg-black/70 flex items-center justify-center p-8 cursor-zoom-out" onClick={() => setPreview(false)}>
          <img src={src} alt={label} className="max-w-full max-h-full rounded-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}

/** P02 切换通道发起弹窗（字段/校验/样式与「变更页面」完全一致） */
export function ChannelSwitchModal({ merchant, ctx, recent, onClose, onConfirmSwitch, readOnly, mode = 'switch', initialTarget }: SingleProps) {
  const isRO = !!readOnly;
  const isReOnboardMode = mode === 'reOnBoard';
  const targets = CHANNELS.filter((c) => c !== merchant.channel);
  const initNature = (merchant as Merchant & { merchantNature?: string }).merchantNature || '个体户';
  const [target, setTarget] = useState<string>(isRO ? (merchant.targetChannel || '') : (initialTarget || ''));
  const [activity, setActivity] = useState('');
  const [nature] = useState<string>(initNature);
  const [submitted, setSubmitted] = useState(false);
  // 资料补充提交信息（独立于切换通道记录的提交人/提交时间）
  const [supplement, setSupplement] = useState<{ name?: string; role?: 'merchant' | 'sales'; time?: string; content?: string }>(() => ({
    name: merchant.supplementSubmitter,
    role: merchant.supplementSubmitterRole,
    time: merchant.supplementSubmitTime,
    content: merchant.supplementContent,
  }));
  /** 模拟资料补充：自动填充提交人（商户本人）与提交时间，并持久化 */
  const handleMockSupplement = () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = new Date();
    const time = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    const content = '已补充附件资料（门头照、店内环境照、结算授权书等）';
    const next = { name: merchant.merchantName, role: 'merchant' as const, time, content };
    setSupplement(next);
    saveMerchantOverride({
      id: merchant.id,
      supplementSubmitter: next.name,
      supplementSubmitterRole: next.role,
      supplementSubmitTime: time,
      supplementContent: content,
      auditStatus: '终审中',
    });
    window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
  };
  const eligibility = isRO ? { ok: false, reason: '' } : checkChannelSwitchEligibility(merchant, ctx as SwitchEligibilityCtx, recent as Set<string>);
  // 目标通道校验：范围（6 家）/ 与当前通道不同 / 进件类型 / 费率政策
  const supportErr = isRO ? null : checkTargetChannelBlockReason(target, merchant);
  /** 本次提交是否按「重新入网」处理（目标通道需仍为已入网通道，避免改选通道后口径错乱） */
  const reOnboardSubmit = !isRO && isReOnboardMode && isReOnboardTarget(merchant, target);
  /** 目标通道由「选择通道」上一步带入，不可在本页修改 */
  const targetFromPrevStep = !isRO && !!initialTarget;

  // 复用变更页：目标/原通道字段清单与默认入网信息（渠道+主体类型+结算方式完全一致）
  const fieldList = getChannelFieldList(target, nature);
  const origFieldList = getChannelFieldList(merchant.channel, nature);
  const defaults = getChangeInitValues(merchant);
  const origDefaults = getChangeInitValues(merchant);

  const attachments = CHANNEL_ATTACHMENTS[target] || GENERIC_ATTACHMENTS;

  // 当前主通道已具备的字段 / 附件 key 集合（用于判断某入网项是否「从当前通道带过来」）
  const currentAttachKeys = new Set((CHANNEL_ATTACHMENTS[merchant.channel] || GENERIC_ATTACHMENTS).map((a) => a.key));
  const isCarried = (key: string): boolean =>
    IMAGE_MATERIALS.some((m) => m.key === key) ||
    origFieldList.some((f) => f.key === key) ||
    currentAttachKeys.has(key);

  const fieldMeta: Record<string, FieldDef> = {};
  fieldList.forEach((f) => { fieldMeta[f.key] = f; });
  const imageMeta: Record<string, { label: string; required: boolean }> = {};
  IMAGE_MATERIALS.forEach((m) => { imageMeta[m.key] = { label: m.label, required: !m.optional }; });
  attachments.forEach((a) => { imageMeta[a.key] = { label: a.label, required: !a.optional && !a.enterpriseRequired }; });
  // 结算附件型字段（银行卡照片/正面/反面、清算授权书、结算人身份证、手持清算授权书）按附件卡片渲染，需纳入 imageMeta
  fieldList.forEach((f) => { if (f.type === 'image') imageMeta[f.key] = { label: f.label, required: !!f.required }; });
  // 切换时不可改字段清单：统一社会信用代码、所属行业不可编辑；主营业务可编辑（不置灰）
  // 企业/个体户 → 商户性质、统一社会信用代码、所属行业
  // 所属区域（省-市-区）：省、市锁定不可修改，区/县可修改（见 renderControl 特殊处理）
  // 法人身份证号：仅商户性质为「个人」时不可编辑，企业 / 个体户可编辑
  const IMMUTABLE_BASE = ['merchantNature', 'businessLicense', 'category1'];
  const isImmutable = (key: string) =>
    IMMUTABLE_BASE.includes(key) || (key === 'idNumber' && nature === '个人');

  // 原通道值（对比基准）：文本取默认值；附件视为已上传
  const origMap: Record<string, string> = {};
  origFieldList.forEach((f) => { origMap[f.key] = origDefaults[f.key] ?? ''; });
  IMAGE_MATERIALS.forEach((m) => { origMap[m.key] = '已上传'; });
  attachments.forEach((a) => { origMap[a.key] = isCarried(a.key) ? '已上传' : ''; });

  // 初始值：文本取默认值；不可改字段沿用原值；附件视为已上传
  const buildValues = (): Record<string, string> => {
    const base: Record<string, string> = {};
    fieldList.forEach((f) => {
      if (f.disabled) {
        // 只读字段：带入原值；未带入（需补充）则空
        base[f.key] = isCarried(f.key) ? (origDefaults[f.key] ?? defaults[f.key] ?? '') : '';
      } else if (f.type === 'image') {
        // 需补充（非原通道带入）的附件字段默认空，不展示「已上传」占位；带入的保留原值
        base[f.key] = isCarried(f.key) ? (defaults[f.key] ?? '已上传') : '';
      } else {
        // 需补充字段（字段值后红色叉号标识）默认空，不展示任何默认值
        base[f.key] = isCarried(f.key) ? (defaults[f.key] ?? '') : '';
      }
    });
    IMAGE_MATERIALS.forEach((m) => { base[m.key] = '已上传'; });
    attachments.forEach((a) => { base[a.key] = isCarried(a.key) ? '已上传' : ''; });
    return base;
  };
  const [values, setValues] = useState<Record<string, string>>(buildValues);

  useEffect(() => {
    setValues(buildValues());
    setSubmitted(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // 字段可见性 / 必填判定（复用变更页字段清单；不可改字段只读、不参与必填）
  const rulesFor = (key: string) => {
    const meta = fieldMeta[key] || imageMeta[key];
    const disabled = !!fieldMeta[key]?.disabled;
    const immutable = isImmutable(key);
    const required = !!meta?.required && !immutable && !disabled;
    const origHas = hasValue(origMap[key] ?? '');
    // 目标通道字段清单（fieldMeta）或附件（imageMeta）中的项默认展示；
    // 若带 visibleWhen（按账户类型/是否开卡等跨字段条件），仅条件满足时展示。
    const vw = fieldMeta[key]?.visibleWhen;
    const visible = !vw || vw(values);
    const display = !!(fieldMeta[key] || imageMeta[key]) && visible;
    const type = (fieldMeta[key]?.type) || 'text';
    return { type, required, display, immutable, disabled, origHas };
  };

  const currentHas = (key: string) => hasValue(values[key] ?? '');

  const getError = (key: string): string => {
    const r = rulesFor(key);
    if (!r.display || r.immutable || r.disabled) return '';
    const v = values[key] ?? '';
    if (key === 'idNumber' && submitted && v && !isValidIdCard(v)) return '身份证号格式不正确';
    if (key === 'contactPhone' && v && !isValidPhone(v)) return '手机号格式不正确';
    if (key === 'contactEmail' && v && !isValidEmail(v)) return '邮箱格式不正确';
    if (r.type === 'dateRange') {
      const { startDate, endDate, isLongTerm } = v ? parseValidityRange(v) : { startDate: '', endDate: '', isLongTerm: false };
      // 必填校验仅在提交后提示（与普通必填项一致），避免打开弹窗即显示红色校验
      if (r.required && !startDate) return submitted ? '请选择开始日期' : '';
      if (r.required && !isLongTerm && !endDate) return submitted ? '请选择结束日期' : '';
      if (startDate && endDate && !isLongTerm && startDate > endDate) return '结束日期不能早于开始日期';
    }
    if (submitted && r.required && !currentHas(key)) return '该项为必填项';
    return '';
  };

  // 模块分区（字段已按文档 8 大模块标记 module；图片按 imageModule 归类）
  const sections = MODULE_ORDER.map((mk) => ({
    key: mk,
    // 附件信息整体为选填，标题后补充「（选填）」提示
    title: mk === 'attach' ? `${MODULE_TITLE[mk]}（选填）` : MODULE_TITLE[mk],
    // 附件型字段（type==='image'）归入 atts（分区第一行），与「身份证正面照」等附件卡片一致展示
    fields: fieldList.filter((f) => f.module === mk && f.type !== 'image' && rulesFor(f.key).display),
    atts: mk === 'attach'
      ? attachments.map((a) => ({ key: a.key, label: a.label, badge: a.optional ? '选填' : a.enterpriseRequired ? '企业必填' : '必填' }))
      : [
          ...IMAGE_MATERIALS.filter((m) => imageModule(m.key) === mk && (m.key !== 'handHeldIdCardImg' || ['易生', '国通', '银盛'].includes(target))).map((m) => ({ key: m.key, label: m.label, badge: undefined as string | undefined })),
          ...fieldList.filter((f) => f.module === mk && f.type === 'image' && rulesFor(f.key).display).map((f) => ({ key: f.key, label: f.label, badge: undefined as string | undefined })),
        ],
  })).filter((s) => s.fields.length > 0 || s.atts.length > 0);

  const handleUpload = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setValues((s) => ({ ...s, [key]: String(reader.result) }));
    reader.readAsDataURL(file);
    e.target.value = '';
  };
  const handleDeleteImg = (key: string) => () => setValues((s) => ({ ...s, [key]: '未上传' }));

  const renderControl = (f: FieldDef) => {
    const v = values[f.key] ?? '';
    const err = getError(f.key);
    if (isRO) {
      return <input value={v} readOnly disabled className="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-400 cursor-not-allowed select-none" />;
    }
    // 所属区域（merchantRegion）：省-市-区/县三级联动面板（与截图控件一致），
    // 省、市两级置灰锁定不可修改，仅区/县可改选
    if (f.key === 'merchantRegion') {
      return <RegionSearchSelect value={v} onChange={(val) => setValues((s) => ({ ...s, [f.key]: val }))} lockProvinceCity />;
    }
    if (isImmutable(f.key) || f.disabled) {
      return (
        <input
          value={v}
          readOnly
          disabled
          title="切换时不可修改"
          className="w-full px-2 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-400 cursor-not-allowed select-none"
        />
      );
    }
    const base = `w-full px-2 py-1.5 bg-white border rounded-lg text-xs text-slate-900 outline-none focus:ring-2 focus:ring-primary-500/20 ${err ? 'border-rose-400' : 'border-slate-200'}`;
    if (f.type === 'select') {
      return (
        <M3Select
          value={v}
          placeholder="请选择"
          options={(f.options || []).map((o) => ({ value: o, label: o }))}
          onChange={(val) => setValues((s) => ({ ...s, [f.key]: String(val) }))}
        />
      );
    }
    if (f.type === 'searchSelect') {
      return <SearchableSelect value={v} options={INDUSTRY_OPTIONS} placeholder="请选择所属行业" onChange={(val) => setValues((s) => ({ ...s, [f.key]: val }))} />;
    }
    if (f.type === 'dateRange') {
      return <ValidityRangeInput value={v} onChange={(val) => setValues((s) => ({ ...s, [f.key]: val }))} />;
    }
    if (f.type === 'regionCascader') {
      // 仅「注册区域」使用与变更页一致的区域选择面板（整体联想 + 省/市/区三列 + 已选），
      // 值保持组件原生的「省-市-区」格式（与 getChangeInitValues 初始值一致）；其余级联字段仍用 Cascader
      if (f.key === 'registeredRegion') {
        return <RegionSearchSelect value={v} onChange={(val: string) => setValues((s) => ({ ...s, [f.key]: val }))} />;
      }
      return (
        <Cascader
          options={CHINA_REGION_OPTIONS as any}
          value={regionToArr(v)}
          onChange={(val: any) => setValues((s) => ({ ...s, [f.key]: regionToStr(val) }))}
          placeholder="请选择区域"
        />
      );
    }
    return <input value={v} onChange={(e) => setValues((s) => ({ ...s, [f.key]: e.target.value }))} placeholder={`请输入${f.label}`} className={base} />;
  };

  const handleSubmit = () => {
    setSubmitted(true);
    // 模式由「选择通道」弹窗带入：reOnBoard=重新入网（记录按渠道待审核/待签约），switch=常规切换
    onConfirmSwitch?.(merchant.id, target, { activity, supplemented: values, reOnboard: reOnboardSubmit });
    onClose();
  };

  // 单元格渲染（与变更页表格风格一致：140px 灰底标签 + 下边框）
  const renderFieldCell = (f: FieldDef, full?: boolean) => {
    return (
      <>
        <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center gap-1">
          <span>{f.label}</span>
        </div>
        <div className={`px-4 py-2 ${full ? 'col-span-3' : 'border-r border-gray-200'} flex items-center gap-2`}>
          {renderControl(f)}
          {getError(f.key) && <span className="text-[11px] text-rose-500 shrink-0">{getError(f.key)}</span>}
        </div>
      </>
    );
  };

  const renderFieldRows = (fields: FieldDef[]) => {
    const rows: (FieldDef | FieldDef[])[] = [];
    let i = 0;
    while (i < fields.length) {
      const f = fields[i];
      if (f.colSpan === 2) { rows.push(f); i++; }
      else {
        const next = fields[i + 1];
        if (next && next.colSpan !== 2) { rows.push([f, next]); i += 2; }
        else { rows.push([f]); i++; }
      }
    }
    return (
      <div className="border border-gray-200 rounded-xl shadow-sm bg-white overflow-hidden">
        {rows.map((row, idx) => {
          const isLast = idx === rows.length - 1;
          const borderCls = isLast ? '' : 'border-b border-gray-200';
          if (Array.isArray(row)) {
            const [f1, f2] = row;
            return (
              <div key={f1.key} className={`grid grid-cols-[140px_1fr_140px_1fr] ${borderCls}`}>
                {renderFieldCell(f1)}
                {f2 ? renderFieldCell(f2) : (<><div className="px-4 py-3 bg-gray-50 border-r border-gray-200" /><div className="px-4 py-3" /></>)}
              </div>
            );
          }
          return (
            <div key={(row as FieldDef).key} className={`grid grid-cols-[140px_1fr_140px_1fr] ${borderCls}`}>
              {renderFieldCell(row as FieldDef, true)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm shrink-0"><PencilLine size={22} /></span>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-gray-900">
                  {isRO ? '切换通道详情' : isReOnboardMode ? '重新入网（通道与活动变更）' : '切换通道（通道与活动变更）'}
                </h2>
              </div>
              <div className="text-xs text-gray-500 mt-0.5">商户名称：{merchant.merchantName}　当前主通道：<span className="text-gray-700 font-medium">{merchant.channel}</span></div>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <div className="px-7 py-5 space-y-5 text-sm overflow-auto">
          {/* 目标通道 / 银行活动（当前主通道已移至头部商户名称后，当前活动已移除） */}
          <div className="grid grid-cols-2 gap-3">
            {isRO ? (
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-400">目标通道</div>
                <div className="font-medium text-slate-800">{target}</div>
              </div>
            ) : (
              <div>
                <div className="text-xs text-slate-500 mb-1">目标通道</div>
                {targetFromPrevStep ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <span className="text-sm font-medium text-slate-700">{target || '—'}</span>
                  </div>
                ) : (
                  <M3Select
                    value={target}
                    options={targets.map((c) => {
                      if (isRO) return { value: c, label: c };
                      const reason = checkTargetChannelSupport(c, merchant);
                      return { value: c, label: c, disabled: !!reason, disabledTip: reason ?? undefined };
                    })}
                    placeholder="请选择通道"
                    disabled={!eligibility.ok}
                    onChange={(val) => setTarget(String(val))}
                  />
                )}
              </div>
            )}
            {isRO ? (
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[11px] text-slate-400">银行活动</div>
                <div className="font-medium text-slate-800">{merchant.signupActivity || '无'}</div>
              </div>
            ) : (
              <div>
                <div className="text-xs text-slate-500 mb-1">银行活动</div>
                <M3Select value={activity} options={ACTIVITIES.map((a) => ({ value: a, label: a }))} placeholder="请选择银行活动" onChange={(val) => setActivity(String(val))} />
              </div>
            )}
          </div>

          {/* 准入校验不通过时给出提示（通过则不额外提示；只读详情不展示） */}
          {!isRO && !eligibility.ok && (
            <div className="rounded-xl px-3 py-2 text-xs bg-rose-50 text-rose-600">
              不可切换：{eligibility.reason}
            </div>
          )}

          {/* 新通道入网信息（与原通道对比，校验与变更页一致） */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-slate-700 text-xs">新通道入网信息项</span>
            </div>
            <div className="space-y-5">
              {sections.map((sec) => (
                <div key={sec.key}>
                  <div className="mb-3"><SectionTitle title={sec.title} /></div>
                  {sec.atts.length > 0 && (
                    <div className={`border border-gray-200 rounded-xl shadow-sm bg-white p-4 ${sec.fields.length > 0 ? 'mb-4' : ''}`}>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        {sec.atts.map((m) => (
                          <div key={m.key} className="space-y-1">
                            <ImageCard
                              label={m.badge ? `${m.label}（${m.badge}）` : imageMeta[m.key].required ? `${m.label}（必填）` : m.label}
                              value={values[m.key] ?? ''}
                              isUpdated={(values[m.key] ?? '').startsWith('data:')}
                              onUpload={handleUpload(m.key)}
                              onDelete={handleDeleteImg(m.key)}
                              readOnly={isRO}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {sec.fields.length > 0 && renderFieldRows(sec.fields)}
                </div>
              ))}
            </div>
          </div>

          {supportErr && (
            <div className="rounded-xl bg-rose-50 text-rose-700 px-3 py-2 text-xs leading-relaxed">
              {supportErr}
            </div>
          )}

          {/* 资料补充（只读详情）：标题样式与「附件信息」一致；内容按时间倒序展示
              —— 补件记录（较新）在前，切换通道提交记录（较旧）在后 */}
          {isRO && (
            <div>
              <div className="mb-3"><SectionTitle title="资料补充" /></div>
              <div className="rounded-xl border border-gray-200 shadow-sm bg-white p-4 text-xs space-y-3">
                {/* 补件记录（时间倒序在上） */}
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <span className="text-gray-500">补件人：</span>
                      <span className="text-gray-800">
                        {supplement?.role === 'merchant'
                          ? `商户${supplement.name || merchant.merchantName}`
                          : supplement?.role === 'sales'
                          ? `业务${supplement.name || '—'}`
                          : '—'}
                      </span>
                    </div>
                    <div><span className="text-gray-500">补件提交时间：</span><span className="text-gray-800 font-mono">{supplement?.time || '—'}</span></div>
                  </div>
                  <div>
                    <span className="text-gray-500">补件内容：</span>
                    <span className="text-gray-800">{supplement?.content || '—'}</span>
                  </div>
                </div>
                {/* 切换通道提交记录（时间倒序在下） */}
                <div className="border-t border-gray-100 pt-3 grid grid-cols-3 gap-3">
                  <div><span className="text-gray-500">切换通道提交人：</span><span className="text-gray-800">{merchant.channelChangeSubmitter || '—'}</span></div>
                  <div><span className="text-gray-500">提交时间：</span><span className="text-gray-800 font-mono">{merchant.channelChangeSubmitTime || '—'}</span></div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3 shrink-0">
          {isRO ? (
            <>
              <button
                type="button"
                onClick={handleMockSupplement}
                className="mr-auto text-rose-500 hover:text-rose-600 text-sm font-semibold cursor-pointer transition-colors"
              >
                模拟资料补充
              </button>
              <button className={`${BTN} ${BTN_PRIMARY}`} onClick={onClose}>关 闭</button>
            </>
          ) : (
            <>
              <button className={`${BTN} ${BTN_GHOST}`} onClick={onClose}>取消</button>
              <button
                className={`${BTN} ${BTN_PRIMARY}`}
                disabled={!eligibility.ok || !target || !!supportErr}
                onClick={handleSubmit}
              >
                {reOnboardSubmit ? '提交重新入网' : '提交'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface BatchProps {
  merchants: Merchant[];
  ctx: SwitchEligibilityCtx;
  recent: Set<string>;
  onClose: () => void;
  onConfirmBatch: (ids: string[], target: string, activity?: string, notify?: '展业端' | '商户端') => void;
}

// 批量切换：下列审核/状态的商户不允许切换，列表统一提示文案
const BATCH_BLOCK_AUDIT = ['待预检', '预检中', '终审中', '终审拒绝'];
function getBatchBlockReason(m: Merchant): string {
  if (BATCH_BLOCK_AUDIT.includes(m.auditStatus)) {
    return `商户当前审核状态是${m.auditStatus}，不允许切换通道`;
  }
  if (m.merchantStatus === '已清除') {
    return '商户当前审核状态是已清除商户，不允许切换通道';
  }
  if ((m.transactionStatus || '') === '关停') {
    return '商户当前审核状态是已关停交易，不允许切换通道';
  }
  return '';
}

/**
 * 目标通道对商户进件类型的限制（切换通道拦截）：
 * - 拉卡拉 / 平安自收单 / 兴业自收单 不支持「个人」进件
 * - 平安自收单 / 兴业自收单 仅支持「个体户」（企业也不支持）
 * 返回拦截原因文案；支持则返回 null。
 * 注：系统中这两家通道取值为「平安自收单 / 兴业自收单」，此处同时兼容口语「平安 / 兴业」。
 */
export function checkTargetChannelSupport(
  target: string,
  merchant: { merchantType?: string; merchantNature?: string },
): string | null {
  const BLOCK_PERSONAL = ['拉卡拉', '平安自收单', '平安', '兴业自收单', '兴业'];
  const INDIVIDUAL_ONLY = ['平安自收单', '平安', '兴业自收单', '兴业'];
  const type = (merchant.merchantType || merchant.merchantNature || '').trim();
  const isPersonal = type === '个人';
  const isIndividual = type === '个体户';
  if (BLOCK_PERSONAL.includes(target) && isPersonal) {
    return `${target}不支持个人进件，无法切换至该通道`;
  }
  if (INDIVIDUAL_ONLY.includes(target) && !isIndividual) {
    return `${target}仅支持个体户商户，无法切换至该通道`;
  }
  return null;
}

/** 导入模板「审核状态」列允许的取值（与系统「审核通过」等价） */
const IMPORT_AUDIT_PASS = ['审核通过', '已通过', '通过'];

/**
 * 目标通道校验（发起 / 导入共用）：通道范围（6 家）→ 与当前通道不同 → 进件类型 → 费率政策
 * 返回拦截原因；通过返回 null。
 */
export function checkTargetChannelBlockReason(
  target: string,
  merchant: { merchantType?: string; merchantNature?: string; channel?: string },
): string | null {
  const normalized = normalizeChannelName(target);
  if (!isSwitchableChannel(normalized)) {
    return `目标通道「${target}」不在可切换范围内（仅限银盛、易生、国通、拉卡拉、兴业、平安）`;
  }
  if (merchant.channel && normalized === normalizeChannelName(merchant.channel)) {
    return `目标通道「${target}」与当前通道一致，需重新确认目标通道`;
  }
  const supportErr = checkTargetChannelSupport(normalized, merchant);
  if (supportErr) return supportErr;
  // 目标通道未配置费率政策时阻断发起
  if (!hasChannelRatePolicy(normalized)) return '目标通道未配置费率政策';
  return null;
}

/**
 * 导入通道切换数据：逐行校验（与单户发起口径一致）
 * 顺序：通道范围 → 目标通道 → 审核状态 → 商户状态 → 交易状态 → 通道变更状态 → 24h 次数 → 进件类型 → 费率政策
 */
export function validateChannelSwitchImportRow(
  m: Merchant,
  targetInput: string,
  fileAuditStatus?: string,
  expectedAudits: string[] = ['审核通过'],
): { ok: boolean; target: string; reason?: string } {
  const target = normalizeChannelName(targetInput);
  if (!isSwitchableChannel(m.channel)) {
    return {
      ok: false,
      target,
      reason: `当前通道「${m.channel}」不在可切换范围内（仅限银盛、易生、国通、拉卡拉、兴业、平安）`,
    };
  }
  if (!isSwitchableChannel(target)) {
    return {
      ok: false,
      target,
      reason: `目标通道「${targetInput}」不在可切换范围内（仅限银盛、易生、国通、拉卡拉、兴业、平安）`,
    };
  }
  if (target === normalizeChannelName(m.channel)) {
    return { ok: false, target, reason: `目标通道「${targetInput}」与当前通道一致，需重新确认目标通道` };
  }
  if (!expectedAudits.includes(m.auditStatus)) {
    return {
      ok: false,
      target,
      reason: `商户审核状态为「${m.auditStatus}」，不可切换（须为${expectedAudits.join('、')}）`,
    };
  }
  if (expectedAudits.includes('审核通过') && fileAuditStatus && !IMPORT_AUDIT_PASS.includes(fileAuditStatus)) {
    return { ok: false, target, reason: `文件审核状态为「${fileAuditStatus}」，不可切换（须为审核通过/已通过）` };
  }
  if (m.merchantStatus !== '正常') {
    return { ok: false, target, reason: `商户状态为「${m.merchantStatus}」，不可切换` };
  }
  if ((m.transactionStatus || '关停') !== '开启') {
    return { ok: false, target, reason: `交易状态为「${m.transactionStatus || '关停'}」，需先开启交易` };
  }
  if (m.channelChangeStatus && m.channelChangeStatus !== '无') {
    return { ok: false, target, reason: '该商户通道变更进行中，不可重复发起' };
  }
  if (isChannelSwitchLimitReached(m.id)) {
    return { ok: false, target, reason: SWITCH_LIMIT_TIP };
  }
  const targetErr = checkTargetChannelBlockReason(targetInput, m);
  if (targetErr) return { ok: false, target, reason: targetErr };
  return { ok: true, target };
}

/** P08 批量切换通道任务 */
export function BatchChannelSwitchModal({ merchants, ctx, recent, onClose, onConfirmBatch }: BatchProps) {
  const targets = CHANNELS;
  const [target, setTarget] = useState('');
  const [activity, setActivity] = useState('');
  const rows = merchants.map((m) => {
    const el = checkChannelSwitchEligibility(m, ctx, recent);
    // 未选择目标通道前不做目标通道校验
    const supportErr = target ? checkTargetChannelBlockReason(target, m) : null;
    const blockReason = getBatchBlockReason(m) || (el.ok ? '' : el.reason) || supportErr || '';
    return { m, el, supportErr, blockReason };
  });
  const eligible = rows.filter((r) => !r.blockReason);
  const abnormalRows = rows.filter((r) => r.blockReason);

  const PAGE_SIZE = 5;
  const [successPage, setSuccessPage] = useState(1);
  const [abnormalPage, setAbnormalPage] = useState(1);
  const successPages = Math.max(1, Math.ceil(eligible.length / PAGE_SIZE));
  const abnormalPages = Math.max(1, Math.ceil(abnormalRows.length / PAGE_SIZE));
  const sPage = Math.min(successPage, successPages);
  const aPage = Math.min(abnormalPage, abnormalPages);
  const sList = eligible.slice((sPage - 1) * PAGE_SIZE, sPage * PAGE_SIZE);
  const aList = abnormalRows.slice((aPage - 1) * PAGE_SIZE, aPage * PAGE_SIZE);

  /** 导出异常明细：不可切商户（含原因） */
  const exportBatchAbnormal = () => {
    const header = ['聚合商户号', '商户名称', '报名活动', '所属区域', '团队', '运营中心', '分公司', '匹配结果', '异常原因'];
    const rowsOut = rows.filter((r) => r.blockReason).map(({ m, blockReason }) => [
      m.aggregatedMerchantId || m.id, m.merchantName, m.signupActivity || '—', m.merchantRegion || '—', m.teamName || '—', m.operatingCenter || '—', m.branchCompany || '—', '失败', blockReason,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([header, ...rowsOut]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '异常明细');
    XLSX.writeFile(wb, '异常明细.xlsx');
  };

  return (
    <div className={OVERLAY} onClick={onClose}>
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl max-h-[92vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-800">批量切换通道（共 {merchants.length} 户）</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>
        <div className="px-6 py-4 space-y-3 text-sm">
        {/* 当前信息（只读） */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
            <div className="text-xs text-slate-400 mb-1">当前主通道</div>
            <div className="text-sm font-semibold text-slate-800">{merchants[0]?.channel || '—'}</div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
            <div className="text-xs text-slate-400 mb-1">当前活动</div>
            <div className="text-sm font-semibold text-slate-800">{merchants[0]?.signupActivity || '无'}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-slate-500 mb-1.5">目标通道</div>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="" disabled>请选择通道</option>
              {targets.map((c) => {
                const blocked = merchants.some((m) => !!checkTargetChannelSupport(c, m));
                return (
                  <option key={c} value={c} disabled={blocked}>
                    {c}{blocked ? '（当前商户不支持）' : ''}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <div className="text-slate-500 mb-1.5">银行活动</div>
            <M3Select value={activity} options={ACTIVITIES.map((a) => ({ value: a, label: a }))} placeholder="请选择银行活动" onChange={(val) => setActivity(String(val))} />
          </div>
        </div>
        <div className="text-xs text-slate-500">可切 {eligible.length} 户 / 不可切 {rows.length - eligible.length} 户：</div>
        <div className="space-y-4">
          {/* 匹配成功数据 */}
          <div>
            <div className="text-sm font-bold text-emerald-600 mb-2">匹配成功数据</div>
            <div className="overflow-hidden rounded-2xl border border-slate-100 shadow-sm">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">聚合商户号</th>
                    <th className="px-4 py-2.5 text-left font-medium">商户名称</th>
                    <th className="px-4 py-2.5 text-left font-medium">所属区域</th>
                    <th className="px-4 py-2.5 text-left font-medium">报名活动</th>
                    <th className="px-4 py-2.5 text-left font-medium">团队</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {eligible.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-4 text-center text-xs text-slate-400">暂无</td></tr>
                  ) : sList.map(({ m }) => (
                    <tr key={m.id} className="text-slate-700">
                      <td className="px-4 py-3 font-mono text-xs">{m.aggregatedMerchantId || m.id}</td>
                      <td className="px-4 py-3">{m.merchantName}</td>
                      <td className="px-4 py-3 text-xs">{m.merchantRegion || '—'}</td>
                      <td className="px-4 py-3 text-xs">{m.signupActivity || '—'}</td>
                      <td className="px-4 py-3 text-xs">{m.teamName || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {eligible.length > 0 && (
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                <button disabled={sPage <= 1} onClick={() => setSuccessPage(sPage - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">上一页</button>
                <span>第 {sPage} / {successPages} 页</span>
                <button disabled={sPage >= successPages} onClick={() => setSuccessPage(sPage + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">下一页</button>
              </div>
            )}
          </div>
          {/* 匹配异常数据 */}
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-rose-600">匹配异常数据</div>
                <div className="mt-0.5 text-xs text-slate-500">一键导出异常明细数据，用于线下核实处理</div>
              </div>
              <button onClick={exportBatchAbnormal} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:ring-2 hover:ring-primary-500/20">
                <Download size={14} /> 导出异常明细
              </button>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 shadow-sm">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">聚合商户号</th>
                    <th className="px-4 py-2.5 text-left font-medium">商户名称</th>
                    <th className="px-4 py-2.5 text-left font-medium">所属区域</th>
                    <th className="px-4 py-2.5 text-left font-medium">报名活动</th>
                    <th className="px-4 py-2.5 text-left font-medium">团队</th>
                    <th className="px-4 py-2.5 text-left font-medium">异常原因</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {abnormalRows.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-4 text-center text-xs text-slate-400">暂无</td></tr>
                  ) : aList.map(({ m, blockReason }) => (
                    <tr key={m.id} className="text-slate-700">
                      <td className="px-4 py-3 font-mono text-xs">{m.aggregatedMerchantId || m.id}</td>
                      <td className="px-4 py-3">{m.merchantName}</td>
                      <td className="px-4 py-3 text-xs">{m.merchantRegion || '—'}</td>
                      <td className="px-4 py-3 text-xs">{m.signupActivity || '—'}</td>
                      <td className="px-4 py-3 text-xs">{m.teamName || '—'}</td>
                      <td className="px-4 py-3 text-xs text-rose-500">{blockReason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {abnormalRows.length > 0 && (
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                <button disabled={aPage <= 1} onClick={() => setAbnormalPage(aPage - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">上一页</button>
                <span>第 {aPage} / {abnormalPages} 页</span>
                <button disabled={aPage >= abnormalPages} onClick={() => setAbnormalPage(aPage + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">下一页</button>
              </div>
            )}
          </div>
        </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button className={`${BTN} ${BTN_GHOST}`} onClick={onClose}>取消</button>
          <button
            className={`${BTN} ${BTN_PRIMARY}`}
            disabled={eligible.length === 0 || !target}
            onClick={() => { onConfirmBatch(eligible.map((r) => r.m.id), target, activity); onClose(); }}
          >
            提交（{eligible.length} 户）
          </button>
        </div>
      </div>
    </div>
  );
}

/** 导入配置：不同入口可配置使用范围与目标通道限定 */
export interface CsvImportConfig {
  /** 弹窗标题（不传则默认「导入通道切换数据」） */
  title?: string;
  /** 使用范围说明文案 */
  scopeText: string;
  /** 允许导入的商户审核状态 */
  eligibleAudits: string[];
  /** 限定目标通道：文件目标通道列取值 fileValue（兼容系统通道名），落库为 channel */
  fixedTarget?: { fileValue: string; channel: string };
  /** 导入数据与列表匹配的字段（默认聚合商户号） */
  matchField?: '聚合商户号' | '三方商户号';
  /**
   * 应用方式：
   * - submit（默认）按重新入网链路发起通道切换
   * - update 回写列表数据（目标通道 / 报名活动 / 审核状态）
   */
  applyMode?: 'submit' | 'update';
}

/** 商户列表通用导入：审核通过商户、目标通道不限 */
export const CSV_IMPORT_DEFAULT: CsvImportConfig = {
  scopeText:
    '仅「审核状态=审核通过」「商户状态=正常」「交易状态=开启」「无进行中通道变更」，且 24 小时内发起+重提未超过 3 次的商户可发起切换；目标通道仅限银盛、易生、国通、拉卡拉、兴业、平安，需与当前通道不同并已配置费率政策。',
  eligibleAudits: ['审核通过'],
};

/** 切换通道商户列表专用：导入兴业变更通道数据（按三方商户号匹配，回写目标通道 / 报名活动 / 审核状态） */
export const CSV_IMPORT_XINGYE: CsvImportConfig = {
  title: '导入兴业变更通道数据',
  scopeText: '按「三方商户号 + 商户名称」匹配切换通道商户列表，回写目标通道（兴业银行）、报名活动与审核状态。',
  eligibleAudits: ['终审中'],
  fixedTarget: { fileValue: '兴业银行', channel: '兴业自收单' },
  matchField: '三方商户号',
  applyMode: 'update',
};

/** 导入回写时「审核状态」列允许的取值 */
const IMPORT_WRITEBACK_AUDIT_STATUSES = [
  '未提交', '待签约', '终审中', '终审转人工', '终审驳回', '终审拒绝', '已终止', '审核通过',
];

/** 回写审核状态归一：兼容「已通过 / 通过 / 待审核」等写法 */
const normalizeWriteBackAuditStatus = (v: string): string => {
  const raw = (v || '').trim();
  if (IMPORT_AUDIT_PASS.includes(raw)) return '审核通过';
  if (raw === '待审核') return '终审中';
  return raw;
};

/** 导入匹配成功后逐行回传的数据（含每家目标通道，用于发起通道切换 / 回写列表） */
export interface CsvApplyRow {
  id: string;
  target: string;
  activity?: string;
  /** 回写模式下的审核状态 */
  auditStatus?: string;
}
interface CsvProps {
  allMerchants: Merchant[];
  onClose: () => void;
  onApply: (rows: CsvApplyRow[]) => void;
  /** 导入配置，默认商户列表通用范围 */
  config?: CsvImportConfig;
}

interface MatchedRow { m: Merchant; target: string; activity?: string; auditStatus?: string }
interface AbnormalRow { m: Merchant; target: string; reason: string }
interface UnmatchedRow { key: string; reason: string }
type ParseResult = {
  matched: MatchedRow[];
  abnormal: AbnormalRow[];
  unmatched: UnmatchedRow[];
};


const IMPORT_STEPS = ['上传与解析', '匹配校验', '确认与覆盖', '完成'];

/** 导入通道切换数据：上传与解析 → 匹配校验 → 确认与覆盖 → 完成（范围/目标通道限定由 config 决定） */
export function CsvSelectModal({ allMerchants, onClose, onApply, config = CSV_IMPORT_DEFAULT }: CsvProps) {
  const cfg = config;
  const eligibleAudits = cfg.eligibleAudits;
  const fixedTarget = cfg.fixedTarget;
  /** 匹配字段：聚合商户号（默认）/ 三方商户号 */
  const matchField = cfg.matchField || '聚合商户号';
  /** 回写模式：不发起切换，仅回写目标通道 / 报名活动 / 审核状态 */
  const isWriteBack = cfg.applyMode === 'update';
  const [step, setStep] = useState(1);
  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [matched, setMatched] = useState<MatchedRow[]>([]);
  const [abnormal, setAbnormal] = useState<AbnormalRow[]>([]);
  const [unmatched, setUnmatched] = useState<UnmatchedRow[]>([]);

  const CSV_PAGE_SIZE = 5;
  const [csvSuccessPage, setCsvSuccessPage] = useState(1);
  const [csvAbnormalPage, setCsvAbnormalPage] = useState(1);
  const csvSuccessPages = Math.max(1, Math.ceil(matched.length / CSV_PAGE_SIZE));
  const csvAbnormalPages = Math.max(1, Math.ceil(abnormal.length / CSV_PAGE_SIZE));
  const csvSPage = Math.min(csvSuccessPage, csvSuccessPages);
  const csvAPage = Math.min(csvAbnormalPage, csvAbnormalPages);
  const matchedList = matched.slice((csvSPage - 1) * CSV_PAGE_SIZE, csvSPage * CSV_PAGE_SIZE);
  const abnormalList = abnormal.slice((csvAPage - 1) * CSV_PAGE_SIZE, csvAPage * CSV_PAGE_SIZE);
  const fileRef = useRef<HTMLInputElement>(null);

  const applyIds = matched.map((r) => r.m.id);
  const issueCount = abnormal.length + unmatched.length;
  const hasIssue = issueCount > 0;

  const demoResults = (): ParseResult => {
    // 回写模式（如兴业变更通道）：按三方商户号匹配列表，回写目标通道 / 报名活动 / 审核状态
    if (isWriteBack) {
      const withNo = allMerchants.filter((m) => !!m.thirdPartyMerchantId);
      const pool = withNo.length > 0 ? withNo : allMerchants;
      return {
        matched: pool.slice(0, 8).map((m) => ({
          m,
          target: fixedTarget?.channel || normalizeChannelName(m.channel),
          activity: m.signupActivity || '—',
          auditStatus: '终审中',
        })),
        abnormal: pool.slice(8, 10).map((m) => ({
          m,
          target: fixedTarget?.fileValue || '—',
          reason: `商户名称与系统不一致（系统：${m.merchantName}）`,
        })),
        unmatched: [{ key: '示例商户X（三方商户号不存在）', reason: `未匹配到${matchField}对应的商户` }],
      };
    }
    // 模拟导入同样走真实校验，保证"可导入"的数据与发起条件一致
    const seed = allMerchants.find((m) => isSwitchableChannel(m.channel)) || allMerchants[0];
    const seedChannel = normalizeChannelName(seed?.channel);
    const t0 = fixedTarget?.fileValue || CHANNELS.find((c) => c !== seedChannel) || CHANNELS[0];
    const checked = allMerchants.map((m) => ({
      m,
      res: validateChannelSwitchImportRow(m, t0, m.auditStatus, eligibleAudits),
    }));
    const matched = checked
      .filter((c) => c.res.ok)
      .slice(0, 8)
      .map(({ m, res }) => ({ m, target: res.target, activity: m.signupActivity || '—' }));
    const abnormal = checked
      .filter((c) => !c.res.ok)
      .slice(0, 8)
      .map(({ m, res }) => ({ m, target: res.target || normalizeChannelName(t0), reason: res.reason || '不满足切换条件' }));
    return {
      matched,
      abnormal,
      unmatched: [
        { key: '示例商户A（统一社会信用代码不一致）', reason: '未匹配到聚合商户号对应的商户' },
        { key: '示例商户B（系统内无对应商户）', reason: '未匹配到聚合商户号对应的商户' },
      ],
    };
  };

  const finishParse = (r: ParseResult) => {
    setTimeout(() => {
      setMatched(r.matched);
      setAbnormal(r.abnormal);
      setUnmatched(r.unmatched);
      setParsing(false);
      setStep(2);
    }, 700);
  };

  /** 点击上传：不拉起文件选择，直接模拟一次导入并填充匹配数据 */
  const simulateImport = () => {
    setFileName('通道切换批量导入_模拟数据.xlsx');
    setParsing(true);
    finishParse(demoResults());
  };

  /** 按「聚合商户号 + 目标通道 + 审核状态」校验每一行，归类匹配成功/匹配异常/未匹配 */
  const validateRows = (rawRows: (string | number | null)[][]): ParseResult => {
    const m: MatchedRow[] = [];
    const ab: AbnormalRow[] = [];
    const um: UnmatchedRow[] = [];
    // 表头索引：模板含「原通道 / 原通道报名活动」等列，按表头定位可避免原通道被误判为目标通道
    const headerCells = rawRows
      .map((r) => r.map((c) => (c == null ? '' : String(c).trim())))
      .find((cols) => cols.includes('聚合商户号') || cols.includes('三方商户号'));
    // 表头名归一化：忽略「（选填）/(必填)」等后缀与空白，兼容用户手工调整表头
    const normalizeHeader = (s: string): string =>
      s.replace(/[（(]\s*选填\s*[)）]/g, '').replace(/[（(]\s*必填\s*[)）]/g, '').replace(/\s/g, '');
    const headerIdx = (name: string): number =>
      headerCells ? headerCells.findIndex((h) => normalizeHeader(h) === normalizeHeader(name)) : -1;
    const pickByHeader = (cols: string[], name: string): string | undefined => {
      const i = headerIdx(name);
      if (i < 0) return undefined;
      const v = cols[i] || '';
      return v || undefined;
    };
    rawRows.forEach((r) => {
      const cols = r.map((c) => (c == null ? '' : String(c).trim()));
      if (cols.every((c) => c === '')) return;
      if (cols.includes('聚合商户号') || cols.includes('三方商户号')) return; // 跳过表头行
      const matchToken = pickByHeader(cols, matchField)
        || cols.find((c) => allMerchants.some((x) => x.thirdPartyMerchantId === c || x.aggregatedMerchantId === c || x.id === c));
      const merch = allMerchants.find((x) => matchToken && (
        matchField === '三方商户号'
          ? x.thirdPartyMerchantId === matchToken
          : x.aggregatedMerchantId === matchToken || x.id === matchToken
      ));
      if (!merch) {
        um.push({ key: cols.filter(Boolean).join(' / ') || cols.join(' / '), reason: `未匹配到${matchField}对应的商户` });
        return;
      }
      // 商户名称校验：文件中填写了商户名称但与系统不一致时归入匹配异常
      const nameInFile = pickByHeader(cols, '商户名称');
      if (nameInFile && nameInFile !== merch.merchantName) {
        ab.push({ m: merch, target: pickByHeader(cols, '目标通道') || '—', reason: `商户名称与系统不一致（系统：${merch.merchantName}）` });
        return;
      }
      // 目标通道：优先取「目标通道」列；缺失时按通道名匹配并排除当前通道
      const targetRaw = pickByHeader(cols, '目标通道')
        || cols.find((c) => isSwitchableChannel(c) && normalizeChannelName(c) !== normalizeChannelName(merch.channel));
      if (!targetRaw) {
        ab.push({ m: merch, target: '（未填写目标通道）', reason: fixedTarget ? `目标通道须为「${fixedTarget.fileValue}」` : '未填写目标通道' });
        return;
      }
      // 固定目标通道导入（如兴业变更通道）：文件中的目标通道必须匹配
      if (fixedTarget && normalizeChannelName(targetRaw) !== fixedTarget.channel) {
        ab.push({ m: merch, target: targetRaw, reason: `目标通道须为「${fixedTarget.fileValue}」` });
        return;
      }
      // 报名活动：优先取「报名活动」列；否则取行内除聚合商户号/三方商户号/商户名称/原通道/原通道报名活动/目标通道/审核状态外的首个非空列
      const activity = pickByHeader(cols, '报名活动')
        || cols.find((c) => c && c !== matchToken && c !== targetRaw && c !== merch.merchantName
          && c !== merch.auditStatus && c !== merch.thirdPartyMerchantId
          && c !== merch.channel && c !== merch.signupActivity && c !== '—') || '';
      // 回写模式（如兴业变更通道）：仅校验目标通道与审核状态，不发起切换
      if (isWriteBack) {
        const auditRaw = pickByHeader(cols, '审核状态');
        if (!auditRaw) {
          ab.push({ m: merch, target: targetRaw, reason: '未填写审核状态' });
          return;
        }
        const auditStatus = normalizeWriteBackAuditStatus(auditRaw);
        if (!IMPORT_WRITEBACK_AUDIT_STATUSES.includes(auditStatus)) {
          ab.push({ m: merch, target: targetRaw, reason: `审核状态「${auditRaw}」不在允许范围（${IMPORT_WRITEBACK_AUDIT_STATUSES.join(' / ')}）` });
          return;
        }
        m.push({ m: merch, target: fixedTarget?.channel || normalizeChannelName(targetRaw), activity, auditStatus });
        return;
      }
      // 统一校验：通道范围 / 目标通道（排除当前通道）/ 审核状态 / 商户状态 / 交易状态
      //           / 通道变更状态 / 24h 发起次数 / 进件类型 / 目标通道费率政策
      const res = validateChannelSwitchImportRow(
        merch,
        fixedTarget ? fixedTarget.fileValue : targetRaw,
        pickByHeader(cols, '审核状态'),
        eligibleAudits,
      );
      if (!res.ok) {
        ab.push({ m: merch, target: res.target || targetRaw, reason: res.reason || '不满足切换条件' });
        return;
      }
      m.push({ m: merch, target: res.target, activity });
    });
    return { matched: m, abnormal: ab, unmatched: um };
  };

  const handleFile = (f: File) => {
    setFileName(f.name);
    setParsing(true);
    const finish = (rows: (string | number | null)[][]): void => {
      const r = validateRows(rows);
      const total = r.matched.length + r.abnormal.length + r.unmatched.length;
      finishParse(total > 0 ? r : demoResults());
    };
    // .xlsx / .xls：用 SheetJS 真实解析
    if (/\.(xlsx|xls)$/i.test(f.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const wb = XLSX.read(reader.result as ArrayBuffer, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: '' }) as (string | number | null)[][];
          finish(rows);
        } catch {
          finishParse(demoResults());
        }
      };
      reader.onerror = () => finishParse(demoResults());
      reader.readAsArrayBuffer(f);
      return;
    }
    // .csv：按文本解析
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || '')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const dataLines = lines[0] && /聚合商户号|商户名称|目标通道|报名活动/.test(lines[0]) ? lines.slice(1) : lines;
      const rows = dataLines.map((line) => line.split(/[,，;；\t/]/));
      finish(rows);
    };
    reader.onerror = () => finishParse(demoResults());
    reader.readAsText(f);
  };

  const downloadTemplate = () => {
    // 模板列：{匹配字段}、商户名称、目标通道、报名活动、审核状态
    const header = [matchField, '商户名称', '目标通道', '报名活动', '审核状态'];
    const samples = isWriteBack
      ? allMerchants.filter((m) => !!m.thirdPartyMerchantId)
      : allMerchants.filter((m) => eligibleAudits.includes(m.auditStatus) && isSwitchableChannel(m.channel));
    const rows = (samples.length > 0 ? samples : allMerchants).slice(0, 3).map((m) => {
      const targetChannel =
        fixedTarget?.fileValue ||
        CHANNELS.find((c) => c !== normalizeChannelName(m.channel)) ||
        CHANNELS[0];
      const matchKey = matchField === '三方商户号'
        ? (m.thirdPartyMerchantId || '')
        : (m.aggregatedMerchantId || m.id);
      const activity = m.signupActivity || '—';
      const audit = isWriteBack ? (m.channelSwitchAuditStatus || '终审中') : m.auditStatus;
      return [matchKey, m.merchantName, targetChannel, activity, audit];
    });
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '通道切换模板');
    XLSX.writeFile(wb, fixedTarget ? '兴业变更通道导入模板.xlsx' : '通道切换批量导入模板.xlsx');
  };

  const exportRows = (name: string, header: string[], rows: string[][]) => {
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, name);
    XLSX.writeFile(wb, `${name}.xlsx`);
  };
  /** 导出异常明细：匹配异常 + 未匹配（含异常原因） */
  const exportMatchDetail = () => exportRows(
    '异常明细',
    [matchField, '商户名称', '报名活动', '所属区域', '团队', '运营中心', '分公司', '匹配结果', '异常原因'],
    [
      ...abnormal.map(({ m, reason }) => [
        matchField === '三方商户号' ? (m.thirdPartyMerchantId || '—') : (m.aggregatedMerchantId || m.id),
        m.merchantName, m.signupActivity || '—', m.merchantRegion || '—', m.teamName || '—', m.operatingCenter || '—', m.branchCompany || '—', '失败', reason,
      ]),
      ...unmatched.map((r) => [r.key, '—', '—', '—', '—', '—', '—', '失败', r.reason]),
    ],
  );

  return (
    <div className={OVERLAY} onClick={onClose}>
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-2xl max-h-[92vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        {/* 头部 */}
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-800">{cfg.title || '导入通道切换数据'}</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-600 text-xs font-medium border border-primary-100">通道切换</span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>

        <div className="px-6 pb-2">

          {/* 使用范围（置顶） */}
          <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
              <Info size={15} /> 使用范围
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{cfg.scopeText}</p>
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
              模板列：{matchField}、商户名称、目标通道、报名活动、审核状态（必填）；系统内校验不通过的商户将归入「匹配异常」。
            </p>
          </div>

          {/* 下载模板（无单独标题，紧贴使用范围） */}
          <div className="mt-4">
            <button
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <FileSpreadsheet size={16} className="text-primary-600" />
              下载《{fixedTarget ? '兴业变更通道导入模板' : '通道切换批量导入模板'}.xlsx》
            </button>
          </div>

          {/* 步骤条 */}
          <div className="mt-5 mb-1 flex items-center">
            {IMPORT_STEPS.map((label, i) => {
              const n = i + 1;
              const active = n === step;
              const done = n < step;
              return (
                <React.Fragment key={label}>
                  {i > 0 && <div className={`flex-1 h-0.5 mx-2 ${done || active ? 'bg-primary-500' : 'bg-slate-200'}`} />}
                  <div className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${active || done ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{n}</span>
                    <span className={`text-sm whitespace-nowrap ${active ? 'text-primary-600 font-semibold' : done ? 'text-slate-700' : 'text-slate-400'}`}>{label}</span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* 步骤内容 */}
        <div className="px-6 py-6 min-h-[300px]">
          {step === 1 && (
            <div className="flex flex-col items-center justify-center py-4">
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={parsing}
                className="w-20 h-20 rounded-full bg-primary-50 flex items-center justify-center hover:bg-primary-100 active:scale-95 transition-all disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                aria-label="上传文件"
              >
                <CloudUpload size={36} className="text-primary-600" />
              </button>
              <button
                onClick={simulateImport}
                disabled={parsing}
                className="mt-5 px-8 py-2.5 rounded-full bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                {parsing ? '解析中…' : '点击上传'}
              </button>
              <p className="mt-3 text-xs text-slate-400">支持上传 .xlsx、.xls、.csv 格式表格文件</p>
              {fileName && <p className="mt-1 text-xs text-slate-500">已选择：{fileName}</p>}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              {/* 统计卡：匹配成功 / 匹配异常 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 py-6 text-center">
                  <div className="text-3xl font-bold text-emerald-600">{matched.length}</div>
                  <div className="mt-1.5 text-xs text-slate-500">匹配成功</div>
                </div>
                <div className="rounded-2xl bg-rose-50/70 border border-rose-100 py-6 text-center">
                  <div className="text-3xl font-bold text-rose-500">{abnormal.length}</div>
                  <div className="mt-1.5 text-xs text-slate-500">匹配异常</div>
                </div>
              </div>

              {/* 匹配成功数据 */}
              <div>
                <div className="text-sm font-bold text-emerald-600 mb-2">匹配成功数据</div>
                <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 shadow-sm">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-medium">{matchField}</th>
                        <th className="px-4 py-2.5 text-left font-medium">商户名称</th>
                        {isWriteBack ? (
                          <>
                            <th className="px-4 py-2.5 text-left font-medium">目标通道</th>
                            <th className="px-4 py-2.5 text-left font-medium">报名活动</th>
                            <th className="px-4 py-2.5 text-left font-medium">审核状态</th>
                          </>
                        ) : (
                          <>
                            <th className="px-4 py-2.5 text-left font-medium">所属区域</th>
                            <th className="px-4 py-2.5 text-left font-medium">报名活动</th>
                            <th className="px-4 py-2.5 text-left font-medium">团队</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {matched.length === 0 ? (
                        <tr><td colSpan={5} className="px-4 py-4 text-center text-xs text-slate-400">暂无</td></tr>
                      ) : matchedList.map(({ m, target, activity, auditStatus }) => (
                        <tr key={m.id} className="text-slate-700">
                          <td className="px-4 py-3 font-mono text-xs">
                            {matchField === '三方商户号' ? (m.thirdPartyMerchantId || '—') : (m.aggregatedMerchantId || m.id)}
                          </td>
                          <td className="px-4 py-3">{m.merchantName}</td>
                          {isWriteBack ? (
                            <>
                              <td className="px-4 py-3 text-xs">{fixedTarget?.fileValue || target || '—'}</td>
                              <td className="px-4 py-3 text-xs">{activity || '—'}</td>
                              <td className="px-4 py-3 text-xs font-semibold text-primary-600">{auditStatus || '—'}</td>
                            </>
                          ) : (
                            <>
                              <td className="px-4 py-3 text-xs">{m.merchantRegion || '—'}</td>
                              <td className="px-4 py-3 text-xs">{activity || '—'}</td>
                              <td className="px-4 py-3 text-xs">{m.teamName || '—'}</td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                    </table>
                    </div>
                    {matched.length > CSV_PAGE_SIZE && (
                      <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                        <button disabled={csvSPage <= 1} onClick={() => setCsvSuccessPage(csvSPage - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">上一页</button>
                        <span>第 {csvSPage} / {csvSuccessPages} 页</span>
                        <button disabled={csvSPage >= csvSuccessPages} onClick={() => setCsvSuccessPage(csvSPage + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">下一页</button>
                      </div>
                    )}
                    </div>

                    {/* 匹配异常数据 */}
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-rose-600">匹配异常数据</div>
                    <div className="mt-0.5 text-xs text-slate-500">一键导出异常明细数据，用于线下核实处理</div>
                  </div>
                  <button onClick={exportMatchDetail} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:ring-2 hover:ring-primary-500/20">
                    <Download size={14} /> 导出异常明细
                  </button>
                </div>
                <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 shadow-sm">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-medium">{matchField}</th>
                        <th className="px-4 py-2.5 text-left font-medium">商户名称</th>
                        <th className="px-4 py-2.5 text-left font-medium">所属区域</th>
                        <th className="px-4 py-2.5 text-left font-medium">报名活动</th>
                        <th className="px-4 py-2.5 text-left font-medium">团队</th>
                        <th className="px-4 py-2.5 text-left font-medium">异常原因</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {abnormal.length === 0 ? (
                        <tr><td colSpan={6} className="px-4 py-4 text-center text-xs text-slate-400">暂无</td></tr>
                      ) : abnormalList.map(({ m, reason }) => (
                        <tr key={m.id} className="text-slate-700">
                          <td className="px-4 py-3 font-mono text-xs">
                            {matchField === '三方商户号' ? (m.thirdPartyMerchantId || '—') : (m.aggregatedMerchantId || m.id)}
                          </td>
                          <td className="px-4 py-3">{m.merchantName}</td>
                          <td className="px-4 py-3 text-xs">{m.merchantRegion || '—'}</td>
                          <td className="px-4 py-3 text-xs">{m.signupActivity || '—'}</td>
                          <td className="px-4 py-3 text-xs">{m.teamName || '—'}</td>
                          <td className="px-4 py-3 text-xs text-rose-500">{reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {abnormal.length > CSV_PAGE_SIZE && (
                  <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                    <button disabled={csvAPage <= 1} onClick={() => setCsvAbnormalPage(csvAPage - 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">上一页</button>
                    <span>第 {csvAPage} / {csvAbnormalPages} 页</span>
                    <button disabled={csvAPage >= csvAbnormalPages} onClick={() => setCsvAbnormalPage(csvAPage + 1)} className="px-2.5 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50">下一页</button>
                  </div>
                )}
              </div>

              {matched.length === 0 && abnormal.length === 0 && (
                <div className="py-2 text-center text-sm text-slate-500">没有可导入的匹配商户，请修正数据后重新导入。</div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                <div className="text-sm font-semibold text-slate-800 mb-2">确认导入清单（{applyIds.length} 户）</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isWriteBack
                    ? `匹配成功 ${matched.length} 户，回写目标通道、报名活动与审核状态。`
                    : `匹配成功 ${matched.length} 户，发起“批量切换通道”。`}
                </p>
              </div>
              {issueCount > 0 && (
                <div className="rounded-2xl bg-rose-50/60 border border-rose-100 p-4 text-xs text-rose-600 leading-relaxed">
                  匹配异常 {abnormal.length} 户、不纳入本次导入，需线下核实或重新确认目标通道。
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 size={32} className="text-emerald-500" />
              </div>
              <div className="mt-4 text-base font-semibold text-slate-800">导入完成</div>
              <p className="mt-1 text-xs text-slate-500">
                已并入勾选 {applyIds.length} 户{issueCount > 0 ? `，${issueCount} 户异常未纳入（需线下核实）` : ''}。
              </p>
              <button className={`${BTN} ${BTN_PRIMARY} mt-6`} onClick={onClose}>完成</button>
            </div>
          )}
        </div>

        {/* 底部步骤按钮 */}
        {(step === 2 || step === 3) && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-between">
            <button className={`${BTN} ${BTN_GHOST}`} onClick={() => setStep(step - 1)}>上一步</button>
            {step === 2 ? (
              <button className={`${BTN} ${BTN_PRIMARY}`} disabled={applyIds.length === 0} onClick={() => setStep(3)}>
                下一步（{applyIds.length} 户）
              </button>
            ) : (
              <button className={`${BTN} ${BTN_PRIMARY}`} disabled={applyIds.length === 0} onClick={() => { onApply(matched.map((r) => ({ id: r.m.id, target: r.target, activity: r.activity, auditStatus: r.auditStatus }))); setStep(4); }}>
                确认导入（{applyIds.length} 户）
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
