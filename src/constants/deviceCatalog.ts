/**
 * 商户表设备产品目录（唯一口径）
 *
 * 来源：业务提供的「产品类型 / 产品大类 / 设备类型编码（产品编号） / 设备类型」映射表。
 * 商户表与各业务页面中的产品大类、设备类型均取自本目录。
 */
export type CatalogProductType = '支付设备' | '硬件' | '物料' | '软件';

export interface DeviceCatalogItem {
  /** 产品类型 */
  productType: CatalogProductType;
  /** 产品大类 */
  category: string;
  /** 设备类型编码（产品编号） */
  code: string;
  /** 设备类型（具体厂家与型号） */
  deviceType: string;
  /** 历史兼容字段：与设备类型一致，保留旧调用方 */
  productName: string;
}

export const DEVICE_PRODUCT_CATALOG: DeviceCatalogItem[] = [
  // ── 支付设备 ──
  { productType: '支付设备', category: '普通云音箱', code: '21', deviceType: '华智融云音箱MDP810', productName: '华智融云音箱MDP810' },
  { productType: '支付设备', category: '扫码王', code: '34', deviceType: '扫码王MP0003', productName: '扫码王MP0003' },
  { productType: '支付设备', category: '碰一下', code: '35', deviceType: '碰一下N7', productName: '碰一下N7' },
  { productType: '支付设备', category: '碰一下云音箱', code: '新增编码', deviceType: '碰音箱CS66', productName: '碰音箱CS66' },
  { productType: '支付设备', category: '碰一下云音箱', code: '新增编码', deviceType: '华智融碰音箱760', productName: '华智融碰音箱760' },
  { productType: '支付设备', category: '碰一下云音箱', code: '37', deviceType: '碰一下云音箱Alihzrpyx', productName: '碰一下云音箱Alihzrpyx' },
  { productType: '支付设备', category: '纯码牌', code: '38', deviceType: '18码牌18MP', productName: '18码牌18MP' },
  { productType: '支付设备', category: '纯码牌', code: '33', deviceType: '纯码牌MP001', productName: '纯码牌MP001' },
  { productType: '支付设备', category: '纯码牌', code: '40', deviceType: '哆鑫宝碰码牌pmp', productName: '哆鑫宝碰码牌pmp' },
  // ── 硬件 ──
  { productType: '硬件', category: '收银机', code: '43', deviceType: 'D2单屏收银机SM-D2', productName: 'D2单屏收银机SM-D2' },
  { productType: '硬件', category: '收银机', code: '47', deviceType: '双屏收银机HLD-SYJ-SP', productName: '双屏收银机HLD-SYJ-SP' },
  { productType: '硬件', category: '云打印机', code: '41', deviceType: '华智融云打印机NOP701', productName: '华智融云打印机NOP701' },
  { productType: '硬件', category: '打印机', code: '44', deviceType: '前厅打印机XY-QT', productName: '前厅打印机XY-QT' },
  { productType: '硬件', category: '打印机', code: '45', deviceType: '后厨打印机XY-HC', productName: '后厨打印机XY-HC' },
  { productType: '硬件', category: '打印机', code: '48', deviceType: '前厅打印机JB-QT', productName: '前厅打印机JB-QT' },
  { productType: '硬件', category: '打印机', code: '49', deviceType: '后厨打印机JB-HC', productName: '后厨打印机JB-HC' },
  // ── 物料 ──
  { productType: '物料', category: '码牌', code: '46', deviceType: '抖音买单立牌DYMD-LP', productName: '抖音买单立牌DYMD-LP' },
  { productType: '物料', category: '码牌', code: '50', deviceType: '抖音点餐桌码DY-DC', productName: '抖音点餐桌码DY-DC' },
  { productType: '物料', category: '码牌', code: '51', deviceType: '支付宝点餐码ZFB-DC', productName: '支付宝点餐码ZFB-DC' },
  // ── 软件 ──
  { productType: '软件', category: '慧徕店收银（餐饮）', code: '42', deviceType: '慧徕店收银（餐饮）HLDCY01', productName: '慧徕店收银（餐饮）HLDCY01' },
  { productType: '软件', category: '插件', code: '36', deviceType: '插件chajian', productName: '插件chajian' },
];

/** 按设备类型取目录项（兼容历史产品名称字段） */
export function getCatalogByProductName(productName?: string | null): DeviceCatalogItem | undefined {
  const key = String(productName ?? '').trim();
  if (!key) return undefined;
  return DEVICE_PRODUCT_CATALOG.find((item) => item.deviceType === key || item.productName === key);
}

/** 按产品编号取目录项（同编号可能存在多个型号时取第一条） */
export function getCatalogByCode(code?: string | null): DeviceCatalogItem | undefined {
  const key = String(code ?? '').trim();
  if (!key) return undefined;
  return DEVICE_PRODUCT_CATALOG.find((item) => item.code === key);
}

/** 目录中的全部设备类型（商户表设备类型模拟值取值池，兼容历史产品名称） */
export const DEVICE_PRODUCT_NAMES: string[] = DEVICE_PRODUCT_CATALOG.map((item) => item.deviceType);
