import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ChevronDown, Copy, Plus, Trash2 } from 'lucide-react';
import { CHANNEL_FEE_PROFILES } from '../../data/d0SettlementRules';
import { buildRows, type PolicyRow, type PolicyVariant } from './PolicyConfigListPage';

type Mode = 'create' | 'view' | 'audit';
type Variant = 'fixed' | 'promotion';

const PRODUCTS = ['华智融云音箱MDP810', '纯码牌MP001', '扫码王MP0003', '碰一下云音箱Alihzrpyx', '18码牌18MP', '哆鑫宝碰码牌pmp'];
const CHANNELS = ['易生通道', '乐刷通道', '富友通道', '银盛通道', '国通通道', '易生-YCB', '中投通道', '拉卡拉通道', '兴业自收单通道', '平安银行自收单', '华夏自收单-GT'];
const TEAMS = ['测试机构司一', '郑州运营中心', '洛阳分公司', '南阳分公司', '集团总部'];
const CHANNEL_SCOPE = CHANNELS;
const BANKS = ['兴业银行股份有限公司', '华夏银行股份有限公司', '中原银行股份有限公司', '招商银行股份有限公司', '中国民生银行股份有限公司'];
const REGIONS = ['河南省，郑州市', '河南省，开封市', '河南省，洛阳市', '海南省，海口市', '海南省，三亚市'];

/** 通道费率：基础支付方式（single 表示仅 D0 单值） */
const RATE_ITEMS = [
  { key: 'd0', label: '商户开通【D0】结算费率', single: true },
  { key: 'wechat', label: '商户签约【微 信】终端费率', single: false },
  { key: 'alipay', label: '商户签约【支付宝】终端费率', single: false },
  { key: 'upDebitLow', label: '商户签约【云闪付-借记卡】1000元以下终端费率', single: false },
  { key: 'upDebitHigh', label: '商户签约【云闪付-借记卡】1000元以上终端费率', single: false },
  { key: 'upCreditLow', label: '商户签约【云闪付-贷记卡】1000元以下终端费率', single: false },
  { key: 'upCreditHigh', label: '商户签约【云闪付-贷记卡】1000元以上终端费率', single: false },
];

/** 支持抖音支付的通道：仅国通通道在费率设置中于支付宝费率之后追加抖音费率 */
const DOUYIN_CHANNELS = ['国通通道'];
const DOUYIN_RATE_ITEM = { key: 'douyin', label: '商户签约【抖音】终端费率', single: false };

/** 政策通道名 → 测试环境费率档位 key（《各通道结算周期开通对照表》） */
const PROFILE_KEY: Record<string, string> = {
  易生通道: '易生',
  乐刷通道: '乐刷',
  富友通道: '富友',
  银盛通道: '银盛',
  国通通道: '国通',
  '易生-YCB': '易生',
  中投通道: '中投',
  拉卡拉通道: '拉卡拉',
  兴业自收单通道: '兴业自收单',
  平安银行自收单: '兴业自收单',
  '华夏自收单-GT': '华夏自收单-GT',
};

interface RateCell {
  min: string;
  max: string;
  d0: string;
}

const pairRate = (value: string): RateCell => ({ min: value, max: value, d0: '' });

/**
 * 通道费率模拟数据：取值与测试环境《各通道结算周期开通对照表》一致，
 * 最低费率与最高费率相同即固定费率，保证各通道费率不为空。
 */
const buildMockRates = (): Record<string, Record<string, RateCell>> => {
  const result: Record<string, Record<string, RateCell>> = {};
  CHANNELS.forEach((channel) => {
    const profile = CHANNEL_FEE_PROFILES[PROFILE_KEY[channel] ?? channel] ?? CHANNEL_FEE_PROFILES['国通'];
    const f = profile.fields;
    result[channel] = {
      d0: { min: '', max: '', d0: profile.d0Surcharge > 0 ? profile.d0Surcharge.toFixed(2) : '0.00' },
      wechat: pairRate(f.wechatRate),
      alipay: pairRate(f.alipayRate),
      douyin: pairRate(f.douyinRate),
      upDebitLow: pairRate(f.yunshanFlash1000DebitRate),
      upDebitHigh: pairRate(f.yunshanFlashOver1000DebitRate),
      upCreditLow: pairRate(f.yunshanFlash1000CreditRate),
      upCreditHigh: pairRate(f.yunshanFlashOver1000CreditRate),
    };
  });
  return result;
};

/** 保证回显值出现在候选项中（列表页的团队/区域取值可能超出编辑页候选集） */
const ensureOption = (options: string[], value?: string): string[] => {
  if (!value || options.includes(value)) return options;
  return [value, ...options];
};

const VALID_VARIANTS: PolicyVariant[] = ['fixed', 'fixed-audit', 'promotion', 'promotion-audit'];

interface StageItem {
  id: number;
  month: string;
  count: string;
  amount: string;
  volume: string;
  cap: string;
}

const DEFAULT_STAGES: StageItem[] = [
  { id: 1, month: '1', count: '100', amount: '5', volume: '10', cap: '50' },
  { id: 2, month: '3', count: '300', amount: '5', volume: '30', cap: '80' },
];

const inputCls = 'w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-800 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition';
const sectionCls = 'bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-3';
const sectionTitleCls = 'flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white';
const tipCls = 'text-[11px] text-slate-400 leading-relaxed';

export default function PolicyConfigEditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const { variant: pathVariant } = useParams<{ variant?: string }>();
  const variant = (pathVariant || params.get('variant') || params.get('0') || 'fixed') as Variant;
  const mode = (params.get('mode') || 'create') as Mode;
  const isPromotion = variant === 'promotion';
  const readonly = mode !== 'create';

  /** 详情/审核数据来源：优先取列表页传入的行数据，URL 直达时按 id 回算演示数据 */
  const snapshot = useMemo<PolicyRow | undefined>(() => {
    const stateRow = (location.state as { row?: PolicyRow } | null)?.row;
    if (stateRow) return stateRow;
    const id = params.get('id');
    if (!id || id === 'new') return undefined;
    const sourceVariant = id.slice(0, id.lastIndexOf('-')) as PolicyVariant;
    if (!VALID_VARIANTS.includes(sourceVariant)) return undefined;
    return buildRows(sourceVariant).find((row) => row.id === id);
  }, [location.state, params]);

  /** 促销政策起止日期形如「2026-01-01 ~ 2026-12-31」 */
  const periodRange = (snapshot?.period || '').split('~').map((part) => part.trim());

  const [name, setName] = useState(snapshot?.name ?? (isPromotion ? '促销政策春季冲量01' : '哆鑫宝固定政策0916'));
  const [products, setProducts] = useState<string[]>(snapshot?.products ?? PRODUCTS.slice(0, 4));
  const [productPickerOpen, setProductPickerOpen] = useState(false);

  // 激活奖
  const [activation, setActivation] = useState({ fee: '0.01', tradeCount: '1', tradeAmount: '5', teamCap: '50' });
  const [activationTeamOpen, setActivationTeamOpen] = useState(false);
  const [agreement, setAgreement] = useState(
    '一、商户设备服务费规则\n商户达标要求：我方将设备交予商户，商户需缴纳设备服务费。如商户完成目标交易额，我方向商户退还设备服务费；如商户未完成目标交易额，则商户已支付的设备服务费作为购买设备款，不予退还。\n二、商户设备浮动服务费\n该设备服务费首年免收，次年开始收取 3 元/月，36 元/年，按年收取。',
  );

  // 达标奖阶段
  const [stages, setStages] = useState<StageItem[]>(DEFAULT_STAGES);

  // 通道费率
  const [activeChannel, setActiveChannel] = useState(CHANNELS[0]);
  const [channelRates, setChannelRates] = useState<Record<string, Record<string, RateCell>>>(() => buildMockRates());
  const [d0Enabled, setD0Enabled] = useState<'是' | '否'>('是');

  const currentRate = channelRates[activeChannel] || {};
  const setRate = (key: string, field: 'min' | 'max' | 'd0', value: string) => {
    setChannelRates((prev) => ({
      ...prev,
      [activeChannel]: {
        ...(prev[activeChannel] || {}),
        [key]: {
          min: currentRate[key]?.min ?? '',
          max: currentRate[key]?.max ?? '',
          d0: currentRate[key]?.d0 ?? '',
          [field]: value,
        },
      },
    }));
  };

  // 团队返佣
  const [rebateMode, setRebateMode] = useState<'fixed' | 'floor'>('fixed');
  const [rebateOpen, setRebateOpen] = useState(true);
  const [rebate, setRebate] = useState({ leader: '12', battalion: '6', company: '4', squad: '2' });

  // 服务费返现
  const [cashback, setCashback] = useState({ dailyAmount: '100', monthTotal: '30000', stageMonth: '8' });

  // 适用范围
  const [scope, setScope] = useState({
    teams: [snapshot?.team ?? TEAMS[0]],
    channels: [snapshot?.channel ?? CHANNELS[7]],
    banks: [snapshot?.bank ?? BANKS[0]],
    regions: [snapshot?.region ?? REGIONS[0]],
  });

  const [effectiveDate, setEffectiveDate] = useState(snapshot?.effectiveTime ?? '2026-04-01');
  const [periodStart, setPeriodStart] = useState(periodRange[0] || '2026-08-18');
  const [periodEnd, setPeriodEnd] = useState(periodRange[1] || '2026-12-31');
  const [remark, setRemark] = useState(snapshot?.remark ?? '');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const toggleIn = (key: 'teams' | 'channels' | 'banks' | 'regions', value: string) => {
    setScope((prev) => {
      const list = prev[key];
      return { ...prev, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  };

  const multiPicker = (label: string, key: 'teams' | 'channels' | 'banks' | 'regions', options: string[]) => (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-slate-600 dark:text-zinc-400">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = scope[key].includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => !readonly && toggleIn(key, opt)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                active
                  ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/40 dark:text-primary-300 dark:border-primary-900'
                  : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
              } ${readonly ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:border-primary-300'}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );

  const stageLabel = useMemo(() => ['第一达标阶段', '第二达标阶段', '第三达标阶段'], []);

  /** 国通通道在支付宝费率下方追加抖音费率 */
  const rateItems = useMemo(() => {
    if (!DOUYIN_CHANNELS.includes(activeChannel)) return RATE_ITEMS;
    const alipayIndex = RATE_ITEMS.findIndex((item) => item.key === 'alipay');
    return [...RATE_ITEMS.slice(0, alipayIndex + 1), DOUYIN_RATE_ITEM, ...RATE_ITEMS.slice(alipayIndex + 1)];
  }, [activeChannel]);

  /** 查看/审核模式下的政策状态信息（固定政策与促销政策字段口径不同） */
  const statusFields: Array<[string, string]> = isPromotion
    ? [
      ['审核状态', snapshot?.auditStatus ?? (mode === 'audit' ? '待审核' : '审核通过')],
      ['活动状态', snapshot?.activityStatus ?? '进行中'],
      ['政策有效期', snapshot?.period ?? `${periodStart} ~ ${periodEnd}`],
      ['创建人', snapshot?.creator ?? snapshot?.applicant ?? 'lull'],
      ['创建时间', snapshot?.createTime ?? '—'],
      ['审核人', snapshot?.auditor ?? '—'],
      ['审核时间', snapshot?.auditTime ?? '—'],
    ]
    : [
      ['审核状态', snapshot?.auditStatus ?? (mode === 'audit' ? '待审核' : '审核通过')],
      ['使用状态', snapshot?.usageStatus ?? '未使用'],
      ['生效日期', snapshot?.effectiveTime ?? effectiveDate],
      ['申请人', snapshot?.applicant ?? snapshot?.creator ?? 'lull'],
      ['申请时间', snapshot?.applyTime ?? '—'],
      ['审核人', snapshot?.auditor ?? '—'],
      ['审核时间', snapshot?.auditTime ?? '—'],
    ];

  return (
    <div className="p-5 space-y-4 pb-24">
      {/* 顶部返回 + 标题 */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 dark:text-zinc-400 transition cursor-pointer">
          <ArrowLeft size={14} /> 返回
        </button>
        <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">
          {isPromotion ? '促销政策' : '固定政策'}
          {mode === 'audit' ? '审核' : mode === 'view' ? '详情' : '新增'}
        </span>
      </div>

      {/* 政策状态：查看/审核模式展示 */}
      {readonly && (
        <div className={sectionCls}>
          <div className={sectionTitleCls}>政策状态</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {statusFields.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 dark:bg-zinc-800/60 px-3 py-2">
                <div className="text-[11px] text-slate-400">{label}</div>
                <div className="mt-0.5 text-xs font-medium text-slate-700 dark:text-zinc-200 break-all">{value}</div>
              </div>
            ))}
          </div>
          {snapshot?.rejectReason && (
            <div className="rounded-xl border border-rose-100 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/20 px-3 py-2 text-[11px] text-rose-600 dark:text-rose-300">
              驳回原因：{snapshot.rejectReason}
            </div>
          )}
        </div>
      )}

      {/* 基本信息 */}
      <div className={sectionCls}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">政策名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} readOnly={readonly} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">{isPromotion ? '创建人' : '申请人'}</label>
            <input value={snapshot?.creator || snapshot?.applicant || 'lull'} readOnly className={`${inputCls} opacity-70`} />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-600 dark:text-zinc-400">选择产品</div>
          <div className="flex flex-wrap items-center gap-1.5">
            {products.map((p) => (
              <span key={p} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300 text-[11px] font-medium">
                {p}
                {!readonly && (
                  <button onClick={() => setProducts((prev) => prev.filter((x) => x !== p))} className="text-primary-400 hover:text-primary-600 cursor-pointer">×</button>
                )}
              </span>
            ))}
            {!readonly && (
              <div className="relative">
                <button
                  onClick={() => setProductPickerOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 dark:border-zinc-600 text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:border-primary-400 hover:text-primary-600 transition cursor-pointer"
                >
                  <Plus size={11} /> 添加
                </button>
                {productPickerOpen && (
                  <div className="absolute left-0 top-9 z-20 w-44 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl p-1.5">
                    {PRODUCTS.filter((p) => !products.includes(p)).map((p) => (
                      <button
                        key={p}
                        onClick={() => { setProducts((prev) => [...prev, p]); setProductPickerOpen(false); }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                    {PRODUCTS.every((p) => products.includes(p)) && <div className="px-2.5 py-1.5 text-[11px] text-slate-400">已全部选择</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 激活奖 */}
      <div className={sectionCls}>
        <div className={sectionTitleCls}>激活奖</div>
        <p className={tipCls}>说明：该政策针对奖励对象为【业务员】</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: '商户缴纳服务费', unit: '元', key: 'fee' as const },
            { label: '交易笔数', unit: '笔', key: 'tradeCount' as const },
            { label: '交易大于金额', unit: '元', key: 'tradeAmount' as const },
            { label: '团队奖励上限(团长)', unit: '元', key: 'teamCap' as const },
          ].map((f) => (
            <div key={f.key} className="space-y-1.5">
              <label className="text-[11px] text-slate-500 dark:text-zinc-400">{f.label}</label>
              <div className="flex items-center gap-1.5">
                <input
                  value={activation[f.key]}
                  onChange={(e) => setActivation({ ...activation, [f.key]: e.target.value })}
                  readOnly={readonly}
                  className={inputCls}
                />
                <span className="text-[11px] text-slate-400 whitespace-nowrap">{f.unit}</span>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => setActivationTeamOpen((v) => !v)} className="text-[11px] font-medium text-primary-600 hover:text-primary-700 cursor-pointer">
          {activationTeamOpen ? '收起' : '展开'}设置团队奖励
        </button>
        {activationTeamOpen && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 p-3">
            {['营长奖励(元)', '连长奖励(元)', '班长奖励(元)', '业务员奖励(元)'].map((label) => (
              <div key={label} className="space-y-1.5">
                <label className="text-[11px] text-slate-500 dark:text-zinc-400">{label}</label>
                <input defaultValue="10" readOnly={readonly} className={inputCls} />
              </div>
            ))}
          </div>
        )}
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-600 dark:text-zinc-400">服务费协议详情</div>
          <textarea
            value={agreement}
            onChange={(e) => setAgreement(e.target.value)}
            readOnly={readonly}
            rows={6}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-[11px] leading-relaxed text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition resize-y"
          />
        </div>
      </div>

      {/* 达标奖 */}
      <div className={sectionCls}>
        <div className="flex items-center justify-between">
          <div className={sectionTitleCls}>达标奖</div>
          {!readonly && (
            <button
              onClick={() => setStages((prev) => [...prev, { id: Date.now(), month: String(prev.length + 1), count: '', amount: '', volume: '', cap: '' }])}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <Plus size={11} /> 新增
            </button>
          )}
        </div>
        <p className={tipCls}>
          说明：该政策针对奖励对象为【业务员】，且每个阶段交易笔数去重、交易金额不去重（注：第一达标阶段如设置第一个自然月，第一个自然月计算规则是从当天起至下月月底）
        </p>
        <div className="space-y-3">
          {stages.map((s, i) => (
            <div key={s.id} className="rounded-xl border border-slate-200/80 dark:border-zinc-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">{stageLabel[i] || `第${i + 1}达标阶段`}</span>
                {!readonly && stages.length > 1 && (
                  <button
                    onClick={() => setStages((prev) => prev.filter((x) => x.id !== s.id))}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 size={11} /> 删除
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">第（月）</label>
                  <input value={s.month} onChange={(e) => setStages((prev) => prev.map((x) => (x.id === s.id ? { ...x, month: e.target.value } : x)))} readOnly={readonly} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">大于（笔）</label>
                  <input value={s.count} onChange={(e) => setStages((prev) => prev.map((x) => (x.id === s.id ? { ...x, count: e.target.value } : x)))} readOnly={readonly} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">单笔大于（元）</label>
                  <input value={s.amount} onChange={(e) => setStages((prev) => prev.map((x) => (x.id === s.id ? { ...x, amount: e.target.value } : x)))} readOnly={readonly} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">单月交易量大于（万）</label>
                  <input value={s.volume} onChange={(e) => setStages((prev) => prev.map((x) => (x.id === s.id ? { ...x, volume: e.target.value } : x)))} readOnly={readonly} className={inputCls} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">团队奖励上限(团长)（元）</label>
                  <input value={s.cap} onChange={(e) => setStages((prev) => prev.map((x) => (x.id === s.id ? { ...x, cap: e.target.value } : x)))} readOnly={readonly} className={inputCls} />
                </div>
              </div>
              <button onClick={() => setActivationTeamOpen((v) => !v)} className="text-[11px] font-medium text-primary-600 hover:text-primary-700 cursor-pointer">
                展开设置团队奖励
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 通道费率设置 */}
      <div className={sectionCls}>
        <div className={sectionTitleCls}>通道费率设置</div>
        <div className="flex flex-wrap gap-1.5">
          {CHANNELS.map((c) => (
            <button
              key={c}
              onClick={() => setActiveChannel(c)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                activeChannel === c
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700 hover:border-primary-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <p className={tipCls}>
          说明：该政策针对配置的各通道不同支付方式的费率（费率可输入最高费率与最低费率，最低费率与最高费率一致的情况，为固定费率，业务员进件时不可修改）
        </p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-600 dark:text-zinc-400">是否开通【D0】结算：</span>
          {(['是', '否'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setD0Enabled(v)}
              className={`px-3 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                d0Enabled === v
                  ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/40 dark:text-primary-300 dark:border-primary-900'
                  : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
              }`}
            >
              {v}
            </button>
          ))}
          <button
            onClick={() => notify(`已复制「${activeChannel}」费率配置`)}
            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 text-[11px] font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <Copy size={11} /> 复制当前通道配置
          </button>
        </div>
        <div className="space-y-2.5">
          {rateItems.map((item) => (
            <div key={item.key} className="grid grid-cols-1 md:grid-cols-[minmax(0,340px)_1fr] items-center gap-2">
              <label className="text-[11px] text-slate-600 dark:text-zinc-400">{item.label}：</label>
              {item.single ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={currentRate[item.key]?.d0 ?? ''}
                    onChange={(e) => setRate(item.key, 'd0', e.target.value)}
                    readOnly={readonly}
                    className={`${inputCls} max-w-[120px]`}
                  />
                  <span className="text-[11px] text-slate-400">%</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    value={currentRate[item.key]?.min ?? ''}
                    onChange={(e) => setRate(item.key, 'min', e.target.value)}
                    readOnly={readonly}
                    className={`${inputCls} max-w-[100px]`}
                  />
                  <span className="text-[11px] text-slate-400">% ~</span>
                  <input
                    value={currentRate[item.key]?.max ?? ''}
                    onChange={(e) => setRate(item.key, 'max', e.target.value)}
                    readOnly={readonly}
                    className={`${inputCls} max-w-[100px]`}
                  />
                  <span className="text-[11px] text-slate-400">%</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 团队返佣 */}
      <div className={sectionCls}>
        <div className="flex items-center justify-between">
          <div className={sectionTitleCls}>团队返佣</div>
          <button onClick={() => setRebateOpen((v) => !v)} className="inline-flex items-center gap-1 text-[11px] font-medium text-primary-600 cursor-pointer">
            {rebateOpen ? '收起' : '展开'}团队返佣 <ChevronDown size={12} className={rebateOpen ? 'rotate-180 transition' : 'transition'} />
          </button>
        </div>
        <p className={tipCls}>说明：该政策针对奖励对象为【团长】, 团队返佣（定制）</p>
        {rebateOpen && (
          <>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600 dark:text-zinc-400">团队返佣方式：</span>
              {[
                { key: 'fixed' as const, label: '固定返佣比例模式' },
                { key: 'floor' as const, label: '底价返佣模式' },
              ].map((m) => (
                <button
                  key={m.key}
                  onClick={() => setRebateMode(m.key)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                    rebateMode === m.key
                      ? 'bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/40 dark:text-primary-300 dark:border-primary-900'
                      : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className={tipCls}>
              说明：固定返佣比例模式【交易金额*团队返佣比例=团队结算金额】；底价返佣模式【交易金额*（手续费费率-团队底价费率）=团队结算金额】
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { key: 'leader' as const, label: '团队总返佣万分之（团长）' },
                { key: 'battalion' as const, label: '营长返佣万分之' },
                { key: 'company' as const, label: '连长返佣万分之' },
                { key: 'squad' as const, label: '班长返佣万分之' },
              ].map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <label className="text-[11px] text-slate-500 dark:text-zinc-400">{f.label}</label>
                  <input value={rebate[f.key]} onChange={(e) => setRebate({ ...rebate, [f.key]: e.target.value })} readOnly={readonly} className={inputCls} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 服务费返现 */}
      <div className={sectionCls}>
        <div className={sectionTitleCls}>服务费返现</div>
        <p className={tipCls}>说明：该政策针对返现对象为[商户]，每日交易不去重，每月达标全部完成后算达标。</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-500 dark:text-zinc-400">商户每日单笔交易金额大于（元）</label>
            <input value={cashback.dailyAmount} onChange={(e) => setCashback({ ...cashback, dailyAmount: e.target.value })} readOnly={readonly} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-500 dark:text-zinc-400">当月累计有效交易金额 ≥（元）</label>
            <input value={cashback.monthTotal} onChange={(e) => setCashback({ ...cashback, monthTotal: e.target.value })} readOnly={readonly} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] text-slate-500 dark:text-zinc-400">商户返现达标阶段（月）</label>
            <input value={cashback.stageMonth} onChange={(e) => setCashback({ ...cashback, stageMonth: e.target.value })} readOnly={readonly} className={inputCls} />
          </div>
        </div>
      </div>

      {/* 适用范围 + 生效信息 */}
      <div className={sectionCls}>
        <div className={sectionTitleCls}>适用范围</div>
        {multiPicker('选择团队', 'teams', ensureOption(TEAMS, snapshot?.team))}
        {multiPicker('选择通道', 'channels', ensureOption(CHANNEL_SCOPE, snapshot?.channel))}
        {multiPicker('选择银行', 'banks', ensureOption(BANKS, snapshot?.bank))}
        {multiPicker('选择区域', 'regions', ensureOption(REGIONS, snapshot?.region))}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
          {isPromotion ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">政策有效期（起）</label>
                <input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} readOnly={readonly} className={inputCls} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">政策有效期（止）</label>
                <input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} readOnly={readonly} className={inputCls} />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">生效日期</label>
              <input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} readOnly={readonly} className={inputCls} />
            </div>
          )}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-medium text-slate-600 dark:text-zinc-400">备注</label>
            <textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              readOnly={readonly}
              rows={2}
              placeholder="请输入备注"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-xs text-slate-700 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition resize-none"
            />
          </div>
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur px-6 py-3 flex justify-end gap-2.5">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer"
        >
          {mode === 'create' ? '取 消' : '返 回'}
        </button>
        {mode === 'audit' && (
          <>
            <button
              onClick={() => notify('已驳回，原因将同步至申请人')}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer"
            >
              驳回
            </button>
            <button
              onClick={() => notify('审核已通过，政策将按生效日期生效')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
            >
              <CheckCircle2 size={13} /> 审核通过
            </button>
          </>
        )}
        {mode === 'create' && (
          <>
            <button
              onClick={() => notify('已保存草稿')}
              className="px-4 py-2 rounded-xl border border-primary-200 text-primary-700 dark:border-primary-900 dark:text-primary-300 bg-primary-50/60 dark:bg-primary-950/30 text-xs font-semibold hover:bg-primary-50 transition cursor-pointer"
            >
              保 存
            </button>
            <button
              onClick={() => notify('已提交审核，请等待审核人处理')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-semibold hover:bg-primary-700 transition cursor-pointer"
            >
              提交审核
            </button>
          </>
        )}
      </div>

      {toast && (
        <div className="fixed left-1/2 top-6 z-[140] -translate-x-1/2 rounded-xl bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
