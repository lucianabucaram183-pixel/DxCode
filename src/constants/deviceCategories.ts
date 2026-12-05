/**
 * 设备分类字典与设备类型映射（唯一口径）
 *
 * 层级关系：产品类型（支付设备 / 硬件 / 软件）→ 设备分类 → 设备类型（具体厂家与型号）。
 * 分类与映射以业务提供的「商户表设备产品目录」为准（见 deviceCatalog.ts），
 * 商户绑定校验、各业务页面筛选 / 列表 / 详情 / 导入模板 / 导出表头均按「设备分类」口径。
 */

/** 产品类型 */
export type ProductType = '支付设备' | '硬件' | '软件';

/** 设备分类 */
export type DeviceCategory =
  | '碰一下云音箱'
  | '云音箱'
  | '纯码牌'
  | '扫码王'
  | '碰一下'
  | '插件'
  | '18码牌'
  | '哆鑫宝碰码牌'
  | '华智融云打印机'
  | 'D2单屏收银机'
  | '前厅打印机'
  | '后厨打印机'
  | '抖音买单立牌'
  | '双屏收银机'
  | '抖音点餐桌码'
  | '支付宝点餐码'
  | '慧徕店收银（餐饮）'
  | '待确认';

/** 产品类型 → 设备分类 */
export const DEVICE_CATEGORY_GROUPS: { productType: ProductType; categories: DeviceCategory[] }[] = [
  {
    productType: '支付设备',
    categories: ['碰一下云音箱', '云音箱', '纯码牌', '扫码王', '碰一下', '插件', '18码牌', '哆鑫宝碰码牌'],
  },
  {
    productType: '硬件',
    categories: [
      '华智融云打印机',
      'D2单屏收银机',
      '前厅打印机',
      '后厨打印机',
      '抖音买单立牌',
      '双屏收银机',
      '抖音点餐桌码',
      '支付宝点餐码',
    ],
  },
  { productType: '软件', categories: ['慧徕店收银（餐饮）'] },
];

/** 全部设备分类（扁平，用于下拉筛选） */
export const DEVICE_CATEGORIES: DeviceCategory[] = DEVICE_CATEGORY_GROUPS.flatMap((g) => g.categories);

/** 设备分类下拉选项 */
export const DEVICE_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: '全部', label: '全部' },
  ...DEVICE_CATEGORIES.map((c) => ({ value: c, label: c })),
];

/** 设备分类多选选项（不含“全部”，与 MultiSelect 配合使用） */
export const DEVICE_CATEGORY_MULTI_OPTIONS: { value: string; label: string }[] = DEVICE_CATEGORIES.map((c) => ({
  value: c,
  label: c,
}));

/**
 * 设备类型 / 产品名称 → 设备分类
 * 依据商户表设备产品目录：既收录「设备类型」名称，也收录「产品名称」型号，
 * 并保留历史数据中的旧型号写法，确保历史记录仍能落到正确分类。
 */
export const DEVICE_TYPE_CATEGORY_MAP: Record<string, DeviceCategory> = {
  // ── 碰一下云音箱 ──
  '新增碰一下云音箱': '碰一下云音箱',
  '新增碰一下云音箱New': '碰一下云音箱',
  '碰一下云音箱': '碰一下云音箱',
  '碰一下云音箱Alihzrpyx': '碰一下云音箱',
  '华智融碰一下云音箱': '碰一下云音箱',
  '碰一下音箱': '碰一下云音箱',
  '云码碰一下音箱': '碰一下云音箱',
  // ── 云音箱 ──
  '华智融云音箱': '云音箱',
  '华智融云音响': '云音箱',
  '华智融云音响MDP810': '云音箱',
  '云音箱': '云音箱',
  // ── 纯码牌 ──
  '纯码牌': '纯码牌',
  '纯码牌MP001': '纯码牌',
  // ── 扫码王 ──
  '扫码王': '扫码王',
  '扫码王MP0003': '扫码王',
  // ── 碰一下 ──
  '碰一下': '碰一下',
  '碰一下pyp': '碰一下',
  '碰一下N7': '碰一下',
  // ── 插件 ──
  '插件': '插件',
  '插件chajian': '插件',
  // ── 18码牌 ──
  '18码牌': '18码牌',
  '18码牌18MP': '18码牌',
  // ── 哆鑫宝碰码牌 ──
  '哆鑫宝碰码牌': '哆鑫宝碰码牌',
  '哆鑫宝碰码牌pmp': '哆鑫宝碰码牌',
  '碰码牌': '哆鑫宝碰码牌',

  // ── 华智融云打印机 ──
  '华智融云打印机': '华智融云打印机',
  '华智融云打印机NOP701': '华智融云打印机',
  '云打印机': '华智融云打印机',
  '哆鑫宝-大趋打印机': '华智融云打印机',
  // ── D2单屏收银机 ──
  'D2单屏收银机': 'D2单屏收银机',
  'D2单屏收银机SM-D2': 'D2单屏收银机',
  // ── 前厅打印机 ──
  '前厅打印机': '前厅打印机',
  '前厅打印机XY-QT': '前厅打印机',
  '前厅打印机JB-QT': '前厅打印机',
  '前厅打印机（佳博）': '前厅打印机',
  '前厅打印机（芯烨）': '前厅打印机',
  // ── 后厨打印机 ──
  '后厨打印机': '后厨打印机',
  '后厨打印机XY-HC': '后厨打印机',
  '后厨打印机JB-HC': '后厨打印机',
  '后厨打印机（佳博）': '后厨打印机',
  '后厨打印机（芯烨）': '后厨打印机',
  // ── 抖音买单立牌 ──
  '抖音买单立牌': '抖音买单立牌',
  '抖音买单立牌DYMD-LP': '抖音买单立牌',
  // ── 双屏收银机 ──
  '双屏收银机': '双屏收银机',
  '双屏收银机HLD-SYJ-SP': '双屏收银机',
  // ── 抖音点餐桌码 ──
  '抖音点餐桌码': '抖音点餐桌码',
  '抖音点餐桌码DY-DC': '抖音点餐桌码',
  // ── 支付宝点餐码 ──
  '支付宝点餐码': '支付宝点餐码',
  '支付宝点餐码ZFB-DC': '支付宝点餐码',
  '支付宝点餐桌码': '支付宝点餐码',
  // ── 慧徕店收银（餐饮） ──
  '慧徕店收银（餐饮）': '慧徕店收银（餐饮）',
  '慧徕店收银（餐饮）HLDCY01': '慧徕店收银（餐饮）',
  '智慧经营': '慧徕店收银（餐饮）',
};

/** 未匹配到映射时的兜底分类（需业务确认后补齐映射） */
export const DEFAULT_DEVICE_CATEGORY: DeviceCategory = '待确认';

/** 模糊匹配用关键字（按长度倒序，避免「碰一下」抢先匹配「碰一下云音箱」） */
const DEVICE_TYPE_CATEGORY_FUZZY_KEYS = Object.keys(DEVICE_TYPE_CATEGORY_MAP)
  .filter((k) => k.length >= 2)
  .sort((a, b) => b.length - a.length);

/** 按设备类型取设备分类（先精确匹配，再按名称包含的关键字匹配，兼容型号后缀/版本号） */
export function getDeviceCategory(deviceType?: string | null): DeviceCategory | '' {
  if (!deviceType) return '';
  const key = String(deviceType).trim();
  if (!key || key === '—') return '';
  const mapped = DEVICE_TYPE_CATEGORY_MAP[key];
  if (mapped) return mapped;
  // 名称中包含已知设备类型关键字（按长度倒序，优先匹配更具体的类型）
  const fuzzy = DEVICE_TYPE_CATEGORY_FUZZY_KEYS.find((k) => key.includes(k));
  if (fuzzy) return DEVICE_TYPE_CATEGORY_MAP[fuzzy];
  // 软件清单中的产品名多为「XX SaaS 系统 / ERP / 管理软件」等，统一归入慧徕店收银（餐饮）
  if (/(SaaS|ERP|管理软件|收银|进销存|财税|CRM|仓储|物流|新零售|私域|一体化系统|扫码系统)/i.test(key)) {
    return '慧徕店收银（餐饮）';
  }
  return DEFAULT_DEVICE_CATEGORY;
}

/** 设备分类 → 该分类下的设备类型（用于「先选分类，再限选类型」的级联场景） */
export function getDeviceTypesByCategory<T extends string>(deviceTypes: readonly T[], category?: string): T[] {
  if (!category || category === '全部') return [...deviceTypes];
  return deviceTypes.filter((t) => getDeviceCategory(t) === category);
}

/** 校验设备类型与设备分类是否匹配 */
export function isDeviceTypeCategoryMatched(deviceType: string, category: string): boolean {
  if (!deviceType || !category) return true;
  return getDeviceCategory(deviceType) === category;
}

/** 导入模板列名（设备分类 → 设备类型 → SN → 流量卡 → 备注） */
export const DEVICE_IMPORT_HEADERS = ['设备分类', '设备类型', '设备SN', '流量卡', '备注'];

/** 导入映射不匹配提示文案 */
export const DEVICE_CATEGORY_MISMATCH_TIP = '“硬件类型”与“设备分类”不匹配，请确认后重新导入';
