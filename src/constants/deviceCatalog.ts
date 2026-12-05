/**
 * 商户表设备产品目录（唯一口径）
 *
 * 来源：业务提供的「产品类型 / 设备分类 / 设备类型编码（产品编码） / 设备类型 / 产品名称」映射表。
 * 商户表与商户详情「设备信息」中的设备分类、设备类型（产品名称）均取自本目录。
 */
export type CatalogProductType = '支付设备' | '硬件' | '软件';

export interface DeviceCatalogItem {
  /** 产品类型 */
  productType: CatalogProductType;
  /** 设备分类 */
  category: string;
  /** 设备类型编码（产品编码） */
  code: string;
  /** 设备类型 */
  deviceType: string;
  /** 产品名称（商户表中的设备类型模拟值） */
  productName: string;
}

export const DEVICE_PRODUCT_CATALOG: DeviceCatalogItem[] = [
  // ── 支付设备 ──
  { productType: '支付设备', category: '碰一下云音箱', code: '新增编码', deviceType: '新增碰一下云音箱', productName: '新增碰一下云音箱New' },
  { productType: '支付设备', category: '云音箱', code: '21', deviceType: '华智融云音箱', productName: '华智融云音响MDP810' },
  { productType: '支付设备', category: '纯码牌', code: '33', deviceType: '纯码牌', productName: '纯码牌MP001' },
  { productType: '支付设备', category: '扫码王', code: '34', deviceType: '扫码王', productName: '扫码王MP0003' },
  { productType: '支付设备', category: '碰一下', code: '35', deviceType: '碰一下', productName: '碰一下pyp' },
  { productType: '支付设备', category: '插件', code: '36', deviceType: '插件', productName: '插件chajian' },
  { productType: '支付设备', category: '碰一下云音箱', code: '37', deviceType: '碰一下云音箱', productName: '碰一下云音箱Alihzrpyx' },
  { productType: '支付设备', category: '18码牌', code: '38', deviceType: '18码牌', productName: '18码牌18MP' },
  { productType: '支付设备', category: '哆鑫宝碰码牌', code: '40', deviceType: '哆鑫宝碰码牌', productName: '哆鑫宝碰码牌pmp' },
  // ── 硬件 ──
  { productType: '硬件', category: '华智融云打印机', code: '41', deviceType: '华智融云打印机', productName: '华智融云打印机NOP701' },
  { productType: '硬件', category: 'D2单屏收银机', code: '43', deviceType: 'D2单屏收银机', productName: 'D2单屏收银机SM-D2' },
  { productType: '硬件', category: '前厅打印机', code: '44', deviceType: '前厅打印机', productName: '前厅打印机XY-QT' },
  { productType: '硬件', category: '后厨打印机', code: '45', deviceType: '后厨打印机', productName: '后厨打印机XY-HC' },
  { productType: '硬件', category: '抖音买单立牌', code: '46', deviceType: '抖音买单立牌', productName: '抖音买单立牌DYMD-LP' },
  { productType: '硬件', category: '双屏收银机', code: '47', deviceType: '双屏收银机', productName: '双屏收银机HLD-SYJ-SP' },
  { productType: '硬件', category: '前厅打印机', code: '48', deviceType: '前厅打印机', productName: '前厅打印机JB-QT' },
  { productType: '硬件', category: '后厨打印机', code: '49', deviceType: '后厨打印机', productName: '后厨打印机JB-HC' },
  { productType: '硬件', category: '抖音点餐桌码', code: '50', deviceType: '抖音点餐桌码', productName: '抖音点餐桌码DY-DC' },
  { productType: '硬件', category: '支付宝点餐码', code: '51', deviceType: '支付宝点餐码', productName: '支付宝点餐码ZFB-DC' },
  // ── 软件 ──
  { productType: '软件', category: '慧徕店收银（餐饮）', code: '42', deviceType: '慧徕店收银（餐饮）', productName: '慧徕店收银（餐饮）HLDCY01' },
];

/** 按产品名称取目录项 */
export function getCatalogByProductName(productName?: string | null): DeviceCatalogItem | undefined {
  const key = String(productName ?? '').trim();
  if (!key) return undefined;
  return DEVICE_PRODUCT_CATALOG.find((item) => item.productName === key);
}

/** 按产品编码取目录项 */
export function getCatalogByCode(code?: string | null): DeviceCatalogItem | undefined {
  const key = String(code ?? '').trim();
  if (!key) return undefined;
  return DEVICE_PRODUCT_CATALOG.find((item) => item.code === key);
}

/** 目录中的全部产品名称（商户表设备类型模拟值取值池） */
export const DEVICE_PRODUCT_NAMES: string[] = DEVICE_PRODUCT_CATALOG.map((item) => item.productName);
