import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ChevronDown } from 'lucide-react';
import { getChannelFieldList, getChangeInitValues, IMAGE_MATERIALS, CHANNEL_ATTACHMENTS, type FieldDef, type AttachmentItem, type EnrollModule } from './MerchantBasicInfoChangeModal';
import { GENERIC_ATTACHMENTS } from './ChannelSwitchModal';
import { readStatusUpdateRecords } from '../../utils/merchantStorage';
import { getDeviceCategory } from '../../constants/deviceCategories';
import { getCatalogByProductName } from '../../constants/deviceCatalog';

/** 设备类型 → 操作项（首个操作直接展示为按钮，其余收进「更多」） */
const DEVICE_TYPE_ACTIONS: Record<string, string[]> = {
  碰一下云音箱: ['发起终端绑定', '发起终端解绑', '同步终端状态'],
  碰一下音箱: ['发起终端绑定', '发起终端解绑', '同步终端状态'],
  鑫如意: ['鑫如意终端绑定', '鑫如意终端解绑'],
  扫码王: ['重新报备'],
};

/** 读取设备类型对应的操作项（未配置的类型不展示操作） */
const getDeviceTypeActions = (type?: string): string[] => DEVICE_TYPE_ACTIONS[(type || '').trim()] || [];

export interface Merchant {
  id: string;
  createTime: string;
  merchantName: string;
  merchantAbbr?: string;
  merchantType?: string;
  aggregatedMerchantId: string;
  thirdPartyMerchantId?: string;
  channel?: string;
  operatingName: string;
  contactPerson: string;
  contactPhone: string;
  merchantNature: string;
  accountType: string;
  qrCodeId: string;
  deviceTypes?: string[]; // 设备类型列表（支持多设备）
  deviceInfo?: string;
  duoxinbaoAccount: string;
  auditStatus: string;
  merchantStatus: string;
  transactionStatus?: string;
  onboardingTime: string;
  wechatPush: string;
  legalPerson?: string;
  businessLicense?: string; // 统一社会信用代码
  wechatMerchantId?: string; // 微信子商户号
  alipayMerchantId?: string; // 支付宝子商户号
  unionpayMerchantId?: string; // 银联（云闪付）子商户号
  douyinMerchantId?: string; // 抖音子商户号
  signupActivity?: string; // 当前活动（报名活动）
  devices?: { qrCodeId?: string; sn?: string; type?: string }[];
  salesPersonPhone?: string;
  licenseExpiry?: string;
  idCardExpiry?: string;
  registeredName?: string;
  category1?: string;
  category2?: string;
  merchantRegion?: string;
  registeredAddress?: string;
  actualAddress?: string;
  branchName?: string;
  bankManagerName?: string;
  bankManagerPhone?: string;
  accountNumber?: string;
  /** 结算人姓名（导入驳回校验维度；缺省时回退联系人） */
  accountHolderName?: string;
  companyScale?: string;
  idNumber?: string; // 法人身份证号码
  operatingType?: string; // 经营类型（门店场所、流动经营/便民服务、线上商品/服务交易）
  /** 审核/覆盖操作审计记录（只写不展示，为将来审计留底） */
  auditRecords?: { time: string; content: string; operator: string }[];
  // ===== 支付通道切换扩展字段 =====
  settlementType?: string;
  channelFee?: Record<string, string>;
  teamName?: string;
  salesPerson?: string;
  owner?: string;
  channelChangeStatus?: '无' | '待审核' | '待商户确认';
  targetChannel?: string;
  enrolledChannelCount?: number;
  firstEntryTime?: string;
}

const maskName = (text: string) => {
  if (!text) return '-';
  if (text.length <= 1) return text;
  return text.substring(0, 1) + '*'.repeat(text.length - 1);
};

const maskSensitive = (text: string) => {
  if (!text) return '-';
  if (text.length <= 4) return text.substring(0, 1) + '*'.repeat(Math.max(0, text.length - 1));
  return text.substring(0, 2) + '*'.repeat(text.length - 4) + text.substring(text.length - 2);
};

const maskedPhone = (p?: string) => (p ? p.substring(0, 3) + '****' + p.substring(7) : '139****0004');

export interface WatermarkedImageProps {
  src: string;
  name: string;
  onPreview: (src: string) => void;
}

export const WatermarkedImage: React.FC<WatermarkedImageProps> = ({ src, name, onPreview }) => (
    <div className="flex flex-col gap-1 w-full group">
        <div className="text-xs text-gray-400 leading-snug break-words">{name}</div>
        <div className="relative border border-gray-100 rounded-lg overflow-hidden cursor-pointer w-full h-[100px]" onClick={() => onPreview(src)}>
            <img src={src} alt={name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 pointer-events-none opacity-30 select-none overflow-hidden flex flex-wrap gap-2 p-2" style={{ fontSize: '8px', transform: 'rotate(-45deg)' }}>
                {Array.from({length: 10}).map((_,i) => <span key={i} className="text-gray-500 font-mono whitespace-nowrap">管理员@多鑫创联</span>)}
            </div>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                <ZoomIn className="text-white w-6 h-6" />
            </div>
        </div>
    </div>
);

// 区块标题（蓝色竖条 + 标题 + 灰色后缀）
export const SectionTitle: React.FC<{ title: string; suffix?: string }> = ({ title, suffix }) => (
  <div className="flex items-center gap-2">
    <span className="w-1 h-4 bg-primary-600 rounded-full"></span>
    <span className="font-semibold text-gray-900">{title}</span>
    {suffix && <span className="text-xs text-gray-400">{suffix}</span>}
  </div>
);

export const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="border border-gray-100 rounded-2xl bg-white p-5 shadow-sm">{children}</div>
);

// 字段（上灰标签 + 下值，参考图样式）
export const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <div className="text-xs text-gray-400 mb-1">{label}</div>
    <div className="text-sm text-gray-900">{value}</div>
  </div>
);

// 各通道画像（依据文档《主从结构》四、从表字段矩阵）
const CHANNEL_PROFILE: Record<string, { city: string; email: string; fee: string; settle: string; yunshan: string; debitCap: string; bank: string; branch: string }> = {
  '易生': { city: '北京市-朝阳区-望京街道', email: '', fee: '0.38%', settle: 'D1', yunshan: '分 1000 上/下', debitCap: '20 元', bank: '建设银行某支行', branch: '建设银行北京望京支行' },
  '国通': { city: '北京市-朝阳区-望京街道', email: 'test@guotong.com', fee: '0.38%', settle: 'D1', yunshan: '分 1000 上/下', debitCap: '20 元', bank: '工商银行某支行', branch: '工商银行北京望京支行' },
  '银盛': { city: '北京市-朝阳区-望京街道', email: 'test@yinsheng.com', fee: '0.38%', settle: 'T1', yunshan: '分 1000 上/下', debitCap: '20 元', bank: '招商银行某支行', branch: '招商银行北京望京支行' },
  '拉卡拉': { city: '杭州市-西湖区-文三路', email: 'test@lakala.com', fee: '0.38%', settle: 'D1', yunshan: '分 1000 上/下', debitCap: '', bank: '招商银行某支行', branch: '招商银行杭州文三路支行' },
  '平安自收单': { city: '北京市-朝阳区-望京街道', email: 'test@pingan.com', fee: '0.38%', settle: 'D1', yunshan: '不分档', debitCap: '', bank: '平安银行郑州分行', branch: '平安银行郑州分行' },
  '兴业自收单': { city: '北京市-朝阳区-望京街道', email: '', fee: '0.35%', settle: 'D1', yunshan: '', debitCap: '', bank: '兴业银行某分行', branch: '兴业银行（无需开卡）' },
};

// 附件信息矩阵（文档 4.7）
const ATTACH: Record<string, { name: string; optional?: boolean }[]> = {
  '易生': [
    { name: '门头照' }, { name: '内部/店内环境照' }, { name: '收银台照' },
    { name: '门牌号' }, { name: '尽调材料一', optional: true }, { name: '尽调材料二', optional: true },
    { name: '业务确认书' }, { name: '特殊行业许可证', optional: true }, { name: '持清算授权书', optional: true },
  ],
  '国通': [
    { name: '门头照' }, { name: '内部/店内环境照' }, { name: '收银台照' },
    { name: '门牌号', optional: true }, { name: '尽调材料一', optional: true }, { name: '尽调材料二', optional: true },
    { name: '尽调材料三', optional: true }, { name: '业务确认书' }, { name: '手持告知书/政策告知书' },
    { name: '特殊行业许可证', optional: true }, { name: '结算人站照', optional: true },
  ],
  '银盛': [
    { name: '门头照' }, { name: '内部/店内环境照' }, { name: '收银台照' },
    { name: '尽调材料一', optional: true }, { name: '尽调材料二', optional: true },
    { name: '手持告知书/政策告知书' }, { name: '特殊行业许可证', optional: true },
    { name: '租赁合同', optional: true }, { name: '补充资料', optional: true },
  ],
  '拉卡拉': [
    { name: '门头照' }, { name: '内部/店内环境照' }, { name: '收银台照' },
    { name: '尽调材料一', optional: true }, { name: '尽调材料二', optional: true },
    { name: '尽调材料三', optional: true }, { name: '尽调材料四', optional: true }, { name: '手持告知书/政策告知书', optional: true },
  ],
  '平安自收单': [
    { name: '门头照' }, { name: '内部/店内环境照(3张)' }, { name: '收银台照' },
    { name: '手持告知书/政策告知书(上送三方+自留)' }, { name: '商户资质' }, { name: '门店所在位置' }, { name: '营业用地' },
    { name: '租赁合同(2项非必填)', optional: true },
  ],
  '兴业自收单': [
    { name: '门头照' }, { name: '店内环境照' }, { name: '收银台照' },
    { name: '手持告知书/政策告知书', optional: true }, { name: '补充资料', optional: true },
  ],
};

// 图片归属模块（与切换通道弹窗一致）
const IMG_MODULE: Record<string, EnrollModule> = {
  businessLicenseImg: 'business',
  idCardFrontImg: 'legal',
  idCardBackImg: 'legal',
  handHeldIdCardImg: 'legal',
};
const imgModuleOf = (k: string): EnrollModule => IMG_MODULE[k] || 'attach';

const ENROLL_PLACEHOLDER_IMG = 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400';

/** 详情页 section：按「切换通道」同款字段集（商户性质 + 通道 + 账户类型）只读渲染 */
function EnrollModuleView({ moduleKey, channel, nature, values, onPreview }: {
  moduleKey: EnrollModule;
  channel: string;
  nature: string;
  values: Record<string, string>;
  onPreview: (s: string) => void;
}) {
  const fieldList = getChannelFieldList(channel, nature);
  const visible = (f: FieldDef) => !f.visibleWhen || f.visibleWhen(values);
  const fields = fieldList.filter((f) => f.module === moduleKey && f.type !== 'image' && visible(f));
  let atts: { key: string; label: string; badge?: string }[] = [];
  if (moduleKey === 'attach') {
    atts = (CHANNEL_ATTACHMENTS[channel] || GENERIC_ATTACHMENTS).map((a: AttachmentItem) => ({
      key: a.key,
      label: a.label,
      badge: a.optional ? '选填' : a.enterpriseRequired ? '企业必填' : '必填',
    }));
  } else {
    const imgs = IMAGE_MATERIALS
      .filter((m) => imgModuleOf(m.key) === moduleKey && (m.key !== 'handHeldIdCardImg' || ['易生', '国通', '银盛'].includes(channel)))
      .map((m) => ({ key: m.key, label: m.label }));
    const fldImgs = fieldList
      .filter((f) => f.module === moduleKey && f.type === 'image' && visible(f))
      .map((f) => ({ key: f.key, label: f.label }));
    atts = [...imgs, ...fldImgs];
  }
  if (fields.length === 0 && atts.length === 0) return null;
  return (
    <>
      {atts.length > 0 && (
        <div className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 ${fields.length > 0 ? 'mb-4' : ''}`}>
          {atts.map((a) => (
            <WatermarkedImage key={a.key} name={a.label + (a.badge ? `（${a.badge}）` : '')} src={ENROLL_PLACEHOLDER_IMG} onPreview={onPreview} />
          ))}
        </div>
      )}
      {fields.length > 0 && (
        <div className="grid grid-cols-4 gap-x-8 gap-y-4">
          {fields.map((f) => (
            <Field key={f.key} label={f.label} value={values[f.key] || '—'} />
          ))}
        </div>
      )}
    </>
  );
}

const TABS = ['主体信息', '结算信息', '费率信息', '附件信息', '附加信息'];

// 商户资料变更记录（依据清单 P35-P38：操作类型/变更前后通道/变更状态6态/发起入口/审核人/失败原因/逐字段diff；P30 审核对象说明）
type ChangeRec = {
  no: string;
  type: string; // 通道切换 / 切换失败 / 活动标签变更 / 入网通道(历史) / 业务员分配等
  from: string;
  to: string;
  status: string; // 待补资料/预检中/待商户签约/待认证子商户号/已完成/已失败
  entry: string; // 单户/批量
  operator: string;
  time: string;
  auditor: string;
  fail?: string;
  diff?: { field: string; old: string; now: string }[];
  /** 非通道类变更的摘要行（如「业务员：张三 → 李四」），存在时替代「变更前/后通道」行展示 */
  summary?: string;
};

const ChangeRecordsModal: React.FC<{ merchant: Merchant; onClose: () => void }> = ({ merchant, onClose }) => {
  const [expanded, setExpanded] = useState<string | null>(null);
  const ch = merchant.channel || '易生';
  const idTail = merchant.aggregatedMerchantId?.slice(-6) || '000';
  const demoRecs: ChangeRec[] = [
    {
      no: `CHG${idTail}002`, type: '通道切换', from: '随行付', to: ch,
      status: merchant.channelChangeStatus && merchant.channelChangeStatus !== '无' ? merchant.channelChangeStatus : '已完成',
      entry: '单户', operator: '张三', time: '2026-11-03 10:24', auditor: '李四',
      diff: [
        { field: '主通道', old: '随行付', now: ch },
        { field: '微信费率', old: '0.38%', now: '0.36%' },
        { field: '结算周期', old: 'T1', now: 'D1' },
        { field: '账户类型', old: '对私法人', now: '对公' },
      ],
    },
    {
      no: `CHG${idTail}001`, type: '切换失败', from: '易生', to: '平安自收单',
      status: '已失败', entry: '单户', operator: '王五', time: '2024-03-12 09:10', auditor: '赵六',
      fail: '报备失败（微信渠道）',
    },
    {
      no: `CHG${idTail}003`, type: '活动标签变更', from: ch, to: ch,
      status: '已完成', entry: '单户', operator: '张三', time: '2025-08-20 14:02', auditor: '李四',
      diff: [{ field: '报名银行活动', old: '无', now: '平安银行郑州分行活动' }],
    },
    {
      no: `ENROLL${idTail}001`, type: '入网通道(历史)', from: '-', to: '易生',
      status: '已完成', entry: '单户', operator: '系统', time: '2023-05-01 11:00', auditor: '系统',
    },
  ];

  // 合并「商户资料变更记录」中该商户的真实操作留痕（业务员分配、结算人变更、商户号变更等），置顶展示
  const realRecs: ChangeRec[] = readStatusUpdateRecords()
    .filter((r) => {
      const mid = r.merchantId || '';
      const agg = (r as { aggregatedMerchantId?: string }).aggregatedMerchantId || '';
      return (
        (mid !== '' && (mid === merchant.id || mid === merchant.aggregatedMerchantId)) ||
        (agg !== '' && agg === merchant.aggregatedMerchantId)
      );
    })
    .map((r) => {
      const changes = r.changes || [];
      const first = changes[0];
      return {
        no: r.id,
        type: r.operationType || '商户信息变更',
        from: first ? first.oldValue : '—',
        to: first ? first.newValue : '—',
        status: r.auditStatus || '已完成',
        entry: r.source || '管理后台',
        operator: r.operator || '—',
        time: r.operationTime || '—',
        // 后台直接变更（业务员分配等）无审核环节，不展示审核人
        auditor: '',
        diff: changes.length > 0 ? changes.map((c) => ({ field: c.field, old: c.oldValue, now: c.newValue })) : undefined,
        summary: first ? `${first.field}：${first.oldValue} → ${first.newValue}` : undefined,
      };
    });
  const recs: ChangeRec[] = [...realRecs, ...demoRecs];

  const typeCls = (t: string) => t === '切换失败' ? 'bg-rose-100 text-rose-600'
    : t === '活动标签变更' ? 'bg-violet-100 text-violet-600'
    : t === '入网通道(历史)' ? 'bg-gray-100 text-gray-500'
    : 'bg-blue-100 text-blue-600';
  const statusCls = (s: string) => s === '已失败' ? 'bg-rose-100 text-rose-600'
    : s === '已完成' ? 'bg-emerald-100 text-emerald-600'
    : 'bg-amber-100 text-amber-600';

  return (
    <div className="fixed inset-0 z-[200] bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">商户资料变更记录</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        <div className="p-4 overflow-auto space-y-3">
          <div className="text-xs text-gray-500">审核对象说明：以下为「再次进件补充的新通道资料」变更留痕，而非切换申请本身；切换记录不进 biz_operation、不产生业绩/奖励，旧「入网通道」记录保留不删。</div>
          {recs.map((r) => (
            <div key={r.no} className="border border-gray-100 rounded-xl p-3 text-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] ${typeCls(r.type)}`}>{r.type}</span>
                  <span className="font-mono text-xs text-gray-500">{r.no}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] ${statusCls(r.status)}`}>{r.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-700">
                {r.summary ? (
                  <div className="col-span-2">变更内容：<span className="text-gray-900">{r.summary}</span></div>
                ) : (
                  <div className="col-span-2">变更前通道：<span className="text-gray-900">{r.from}</span> → 变更后通道：<span className="text-gray-900">{r.to}</span></div>
                )}
                <div>发起入口：{r.entry}</div>
                <div>操作人：{r.operator}</div>
                <div>操作时间：{r.time}</div>
                {r.auditor && <div>审核人：{r.auditor}</div>}
                {r.fail && <div className="col-span-2 text-rose-600">失败原因：{r.fail}</div>}
              </div>
              {r.diff && r.type !== '通道切换' && (
                <>
                  <button onClick={() => setExpanded(expanded === r.no ? null : r.no)} className="mt-2 text-xs text-primary-600 hover:underline">
                    {expanded === r.no ? '收起字段差异' : '展开字段差异'}
                  </button>
                  {expanded === r.no && (
                    <div className="mt-2 border-t border-gray-100 pt-2 space-y-1">
                      {r.diff.map((d, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <span className="text-gray-500 w-24 shrink-0">{d.field}</span>
                          <span className="text-gray-400 line-through">{d.old}</span>
                          <span className="text-gray-400">→</span>
                          <span className="text-gray-900">{d.now}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function MerchantDetailModal({ merchant, onClose, fromPrecheck = false }: { merchant: Merchant; onClose: () => void; onSwitchChannel?: (m: Merchant) => void; /** 由商户预检入口打开：切换入网通道后隐藏该通道侧材料 */ fromPrecheck?: boolean }) {
  const nature = merchant.merchantNature || merchant.merchantType || '个体户';
  const isPersonal = nature === '个人';

  // 入网通道（主从结构）：按商户模拟 1~6 个通道（文档六通道宇宙）
  const ALL_CHANNELS = ['易生', '国通', '银盛', '拉卡拉', '平安自收单', '兴业自收单'];
  const hashStr = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const ENROLL_TABS = (() => {
    const seed = hashStr(merchant.id || merchant.aggregatedMerchantId || 'x');
    const count = (seed % 6) + 1; // 1~6
    const start = seed % 6;
    const list = Array.from({ length: count }, (_, i) => ALL_CHANNELS[(start + i) % 6]);
    const main = merchant.channel;
    if (main && !list.includes(main)) {
      list.unshift(main);
      if (list.length > 6) list.length = 6;
    }
    return list;
  })();
  // 下拉排序：主通道 → 已入网的其他通道 → 未入网通道
  const ORDERED_CHANNELS = [
    ...(merchant.channel && ALL_CHANNELS.includes(merchant.channel) ? [merchant.channel as string] : []),
    ...ENROLL_TABS.filter((c) => c !== merchant.channel),
    ...ALL_CHANNELS.filter((c) => !ENROLL_TABS.includes(c)),
  ];

  const [activeChannel, setActiveChannel] = useState<string>(
    merchant.channel && ENROLL_TABS.includes(merchant.channel) ? (merchant.channel as string) : ENROLL_TABS[0],
  );
  const [activeTab, setActiveTab] = useState<string>('主体信息');
  const [chOpen, setChOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [showChangeRecords, setShowChangeRecords] = useState(false);

  // 设备操作：演示 Toast + 「更多」下拉菜单（portal 定位，避免被表格容器裁切）
  const [deviceToast, setDeviceToast] = useState<string | null>(null);
  const [deviceMenu, setDeviceMenu] = useState<{
    x: number; y: number; deviceType: string; sn: string; items: string[];
  } | null>(null);
  const deviceToastTimer = useRef<number | null>(null);

  /** 执行设备操作（演示：仅提示，不改变数据） */
  const runDeviceAction = (deviceType: string, sn: string, action: string) => {
    setDeviceMenu(null);
    setDeviceToast(`${action}：${deviceType}（${sn}）已提交（演示）`);
    if (deviceToastTimer.current) window.clearTimeout(deviceToastTimer.current);
    deviceToastTimer.current = window.setTimeout(() => setDeviceToast(null), 2500);
  };

  /** 打开「更多」菜单（按按钮位置固定定位） */
  const openDeviceMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    deviceType: string,
    sn: string,
    items: string[],
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setDeviceMenu({ x: Math.max(12, rect.right - 152), y: rect.bottom + 6, deviceType, sn, items });
  };

  // 商户主数据（以参考图为准 · 随通道切换不变）
  const auditCls = merchant.auditStatus.includes('通过')
    ? 'bg-emerald-50 text-emerald-600'
    : merchant.auditStatus.includes('拒绝') || merchant.auditStatus.includes('驳回')
      ? 'bg-rose-50 text-rose-600'
      : 'bg-blue-50 text-blue-600';

  // 设备信息（以参考图为准）
  const devices = (merchant.deviceTypes && merchant.deviceTypes.length ? merchant.deviceTypes : [merchant.deviceInfo || '纯码牌']).map((t, i) => ({
    type: t,
    category: getCatalogByProductName(t)?.category,
    deviceTypeName: getCatalogByProductName(t)?.deviceType,
    sn: `DX33PT2026${String((hashStr(merchant.id || '0') % 900000) + 100000 + i).slice(0, 6)}`,
    qrCodeId:
      merchant.devices?.[i]?.qrCodeId ||
      (i === 0 ? merchant.qrCodeId : '') ||
      String(100000 + ((hashStr(merchant.id || '0') + i * 137) % 900000)),
    deposit: '否',
    time: '—',
  }));

  // 通道信息（模拟值）：优先取真实字段，缺失时按商户 ID 生成稳定值，避免展示为「-」
  const chHash = hashStr(merchant.id || '0');
  const mockActivities = ['兴业银行西安分行活动', '民生银行哈尔滨分行活动', '浦发银行太原分行活动', '民生银行昆明分行活动'];
  const channelInfo = {
    onboardingTime:
      merchant.onboardingTime ||
      merchant.firstEntryTime ||
      `2026-0${(chHash % 5) + 1}-${String((chHash % 27) + 1).padStart(2, '0')} 10:${String(chHash % 60).padStart(2, '0')}:00`,
    activity: merchant.signupActivity || mockActivities[chHash % mockActivities.length],
    wechat: merchant.wechatMerchantId || `91${String(1000000 + (chHash % 8000000))}`,
    alipay: merchant.alipayMerchantId || `2088${String(10000000 + (chHash % 80000000))}`,
    unionpay: merchant.unionpayMerchantId || `62${String(1000000 + (chHash % 8000000))}`,
    douyin:
      merchant.channel === '国通'
        ? merchant.douyinMerchantId || `71${String(1000000 + (chHash % 8000000))}`
        : '',
  };

  const renderTab = (channel: string, tab: string) => {
    // 详情弹窗的商户对象与入网资料模块的商户类型字段口径一致，此处仅做类型对齐
    const values = getChangeInitValues(merchant as unknown as Parameters<typeof getChangeInitValues>[0]);

    if (tab === '主体信息') {
      return (
        <div className="space-y-6">
          <div>
            <div className="mb-3"><SectionTitle title="通道信息" /></div>
            <Card>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-5">
                <Field label="入网时间" value={channelInfo.onboardingTime} />
                <Field label="当前活动" value={channelInfo.activity} />
                <Field label="微信子商户号" value={<span className="font-mono">{channelInfo.wechat}</span>} />
                <Field label="支付宝子商户号" value={<span className="font-mono">{channelInfo.alipay}</span>} />
                {/* 抖音子商户号为国通通道特有，切换至其它通道时不展示 */}
                {channel === '国通' && (
                  <Field label="抖音子商户号" value={<span className="font-mono">{channelInfo.douyin}</span>} />
                )}
                <Field label="银联商户号" value={<span className="font-mono">{channelInfo.unionpay}</span>} />
              </div>
            </Card>
          </div>
          {!isPersonal && (
            <div>
              <div className="mb-3"><SectionTitle title="经营信息" /></div>
              <Card>
                <EnrollModuleView moduleKey="business" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
              </Card>
            </div>
          )}
          <div>
            <div className="mb-3"><SectionTitle title="商户基础信息" /></div>
            <Card>
              <EnrollModuleView moduleKey="basic" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
            </Card>
          </div>
          <div>
            <div className="mb-3"><SectionTitle title="法人信息" /></div>
            <Card>
              <EnrollModuleView moduleKey="legal" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
            </Card>
          </div>
        </div>
      );
    }

    if (tab === '结算信息') {
      return (
        <div className="space-y-6">
          <div>
            <div className="mb-3"><SectionTitle title="结算信息" /></div>
            <Card>
              <EnrollModuleView moduleKey="settlement" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
            </Card>
          </div>
          <div>
            <div className="mb-3"><SectionTitle title="对公信息" /></div>
            <Card>
              <EnrollModuleView moduleKey="corporate" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
            </Card>
          </div>
        </div>
      );
    }

    if (tab === '费率信息') {
      return (
        <div>
          <div className="mb-3"><SectionTitle title="费率信息" /></div>
          <Card>
            <EnrollModuleView moduleKey="rate" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
          </Card>
        </div>
      );
    }

    if (tab === '附件信息') {
      return (
        <div>
          <div className="mb-3"><SectionTitle title="附件信息" /></div>
          <EnrollModuleView moduleKey="attach" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
        </div>
      );
    }

    // 附加信息
    return (
      <div>
        <div className="mb-3"><SectionTitle title="附加信息" /></div>
        <Card>
          <EnrollModuleView moduleKey="extra" channel={channel} nature={nature} values={values} onPreview={setPreviewSrc} />
        </Card>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* 头部：商户名称；右上角 变更记录 / 关闭 */}
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <div className="text-lg font-semibold text-gray-900">商户详情</div>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowChangeRecords(true)} className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">查看变更记录</button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-full"><X size={20} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar">
          {/* 商户主数据 */}
          <div className="px-6 pt-5 pb-3"><SectionTitle title="商户主数据" suffix="随通道切换不变" /></div>
          <div className="mx-6 border border-gray-100 rounded-2xl bg-white p-5 shadow-sm grid grid-cols-4 gap-x-8 gap-y-4">
            <Field label="商户名称" value={merchant.merchantName} />
            <Field label="商户简称" value={merchant.merchantAbbr || merchant.merchantName} />
            <Field label="商户性质" value={nature} />
            <Field label="聚合商户号" value={merchant.aggregatedMerchantId} />
            <Field label="三方商户号" value={merchant.thirdPartyMerchantId || '-'} />
            <Field label="业务员账号" value={merchant.salesPersonPhone || merchant.salesPerson || '-'} />
            <Field label="审核状态" value={<span className={`px-2 py-0.5 rounded-full text-xs ${auditCls}`}>{merchant.auditStatus}</span>} />
            <Field label="首次入网时间" value={merchant.firstEntryTime || merchant.onboardingTime || '-'} />
            <Field label="主通道" value={merchant.channel || '-'} />
            <Field label="银行合作分行" value={merchant.branchName || '平安银行郑州分行'} />
          </div>

          {/* 设备信息 */}
          <div className="px-6 pt-6 pb-3"><SectionTitle title="设备信息" suffix={`共 ${devices.length} 台终端`} /></div>
          <div className="mx-6 border border-gray-100 rounded-2xl bg-white overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/60 text-left text-xs text-gray-400">
                  <th className="px-5 py-3 font-normal">设备分类</th>
                  <th className="px-5 py-3 font-normal">产品名称</th>
                  <th className="px-5 py-3 font-normal">设备SN</th>
                  <th className="px-5 py-3 font-normal">码牌ID</th>
                  <th className="px-5 py-3 font-normal">是否缴纳押金</th>
                  <th className="px-5 py-3 font-normal">押金缴纳时间</th>
                  <th className="px-5 py-3 font-normal">操作</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d, i) => {
                  const actions =
                    getDeviceTypeActions(d.deviceTypeName || d.type) ||
                    (d.category ? getDeviceTypeActions(d.category) : []);
                  const [primaryAction, ...moreActions] = actions;
                  return (
                    <tr key={i} className="border-t border-gray-50">
                      <td className="px-5 py-3.5 text-gray-900">{d.category || getDeviceCategory(d.type) || '—'}</td>
                      <td className="px-5 py-3.5 text-gray-900">{d.type}</td>
                      <td className="px-5 py-3.5 text-gray-900 font-mono text-xs">{d.sn}</td>
                      <td className="px-5 py-3.5 text-gray-900 font-mono text-xs">{d.qrCodeId || '-'}</td>
                      <td className="px-5 py-3.5 text-gray-900">{d.deposit}</td>
                      <td className="px-5 py-3.5 text-gray-400">{d.time}</td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        {!primaryAction ? (
                          <span className="text-gray-300">—</span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => runDeviceAction(d.type, d.sn, primaryAction)}
                              className="text-xs font-medium text-primary-600 hover:text-primary-700 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 rounded"
                            >
                              {primaryAction}
                            </button>
                            {moreActions.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => openDeviceMenu(e, d.type, d.sn, moreActions)}
                                className="flex items-center gap-0.5 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 rounded"
                              >
                                更多
                                <ChevronDown size={12} />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tab 栏：左侧五 Tab + 右侧 入网通道 下拉 */}
          <div className="px-6 mt-6 border-b border-gray-100 flex items-end justify-between">
            <div className="flex overflow-x-auto no-scrollbar">
              {TABS.map((t) => (
                <button key={t} onClick={() => setActiveTab(t)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-all ${activeTab === t ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}>
                  {t}
                </button>
              ))}
            </div>
            {/* 入网通道切换 + 通道侧资料提示：商户预检入口不展示（其他入口保持原样） */}
            {!fromPrecheck && (
              <div className="flex items-center gap-2 pb-2 shrink-0">
                <span className="text-sm text-gray-500">入网通道</span>
                <div className="relative">
                  <button onClick={() => setChOpen(!chOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-primary-200 bg-primary-50/50 text-sm text-primary-700 font-medium hover:bg-primary-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/20">
                    {activeChannel}
                    <ChevronDown size={14} className={`transition-transform ${chOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {chOpen && (
                    <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-10 max-h-72 overflow-y-auto">
                      {ORDERED_CHANNELS.map((ch) => {
                        const enrolledCh = ENROLL_TABS.includes(ch);
                        return (
                          <button key={ch} disabled={!enrolledCh}
                            onClick={() => { if (enrolledCh) { setActiveChannel(ch); setChOpen(false); } }}
                            className={`w-full text-left px-3 py-2 text-sm transition-colors flex items-center justify-between ${enrolledCh ? (ch === activeChannel ? 'text-primary-600 font-medium bg-primary-50/40' : 'text-gray-700 hover:bg-gray-50') : 'text-gray-300 cursor-not-allowed'}`}>
                            <span>{ch}</span>
                            {!enrolledCh && <span className="text-[10px] text-gray-300">未入网</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-400">通道侧资料 · 随通道切换</span>
              </div>
            )}
          </div>

          {/* Tab 内容 */}
          <div className="p-6">
            {renderTab(activeChannel, activeTab)}
          </div>
        </div>
      </div>

      {previewSrc && (
          <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4" onClick={() => setPreviewSrc(null)}>
              <img src={previewSrc} alt="preview" className="max-w-full max-h-full" />
              <div className="absolute inset-0 pointer-events-none opacity-20 select-none overflow-hidden flex flex-wrap gap-4 p-10 rotate-[-45deg]">
                 {Array.from({length: 50}).map((_,i) => <span key={i} className="text-xl text-gray-200 font-mono">管理员@多鑫创联</span>)}
              </div>
          </div>
      )}
      {showChangeRecords && <ChangeRecordsModal merchant={merchant} onClose={() => setShowChangeRecords(false)} />}

      {/* 设备操作「更多」菜单（portal 固定定位，避免被表格滚动容器裁切） */}
      {deviceMenu && createPortal(
        <>
          <div className="fixed inset-0 z-[240]" onClick={() => setDeviceMenu(null)} />
          <div
            className="fixed z-[241] min-w-[9.5rem] rounded-2xl border border-gray-100 bg-white py-1 shadow-2xl animate-in fade-in zoom-in-95 duration-100"
            style={{ left: deviceMenu.x, top: deviceMenu.y }}
          >
            {deviceMenu.items.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => runDeviceAction(deviceMenu.deviceType, deviceMenu.sn, item)}
                className="w-full px-3 py-2 text-left text-xs text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}

      {/* 设备操作演示提示 */}
      {deviceToast && createPortal(
        <div className="fixed left-1/2 top-6 z-[250] -translate-x-1/2 rounded-xl bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl animate-in fade-in slide-in-from-top-3">
          {deviceToast}
        </div>,
        document.body,
      )}
    </div>
  );
}
