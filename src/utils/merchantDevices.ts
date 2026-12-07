import type { BindRecordItem } from '../store/useInventoryStore';
import { getDeviceCategory } from '../constants/deviceCategories';

/**
 * 商户绑定的单台设备
 * 说明：`Merchant` 上原有的 deviceInfo / qrCodeId / deviceTypes 被全项目 13 个文件依赖，
 * 语义不可改动；本接口是增量扩展，用于承载「该商户绑定的全部设备」。
 */
export interface MerchantDevice {
  /** 码牌ID（六位） */
  qrCodeId: string;
  /** 设备 SN */
  sn: string;
  /** 设备类型（取商户表设备产品目录的「产品名称」） */
  type: string;
  /** 产品子类（取商户表设备产品目录的分类列） */
  category?: string;
  /** 目录中的设备类型名称，用于匹配设备操作项 */
  deviceTypeName?: string;
}

/** 兼容读取所需的最小商户形状（避免与页面类型产生运行时依赖） */
type MerchantLike = {
  devices?: MerchantDevice[];
  qrCodeId?: string;
  deviceInfo?: string;
  deviceTypes?: string[];
};

/**
 * 读取商户绑定的全部设备。
 * 优先使用 devices 字段；没有时用旧字段（qrCodeId / deviceInfo / deviceTypes）合成一台，
 * 完全没有设备信息时返回空数组。这样既支持多设备，又保证 13 个旧依赖方行为完全不变。
 */
export function getMerchantDevices(m: MerchantLike | null | undefined): MerchantDevice[] {
  if (!m) return [];
  if (m.devices && m.devices.length > 0) return m.devices;

  const hasLegacy =
    !!m.qrCodeId || !!m.deviceInfo || !!(m.deviceTypes && m.deviceTypes.length > 0);
  if (!hasLegacy) return [];

  const legacyType = (m.deviceTypes && m.deviceTypes[0]) || '碰一下';
  return [
    {
      qrCodeId: m.qrCodeId || '—',
      sn: m.deviceInfo || '—',
      type: legacyType,
      category: getDeviceCategory(legacyType) || undefined,
      deviceTypeName: legacyType,
    },
  ];
}

/** 把设备编号字段拆分为多个设备（支持逗号/分号/空格分隔） */
export function splitDeviceSns(raw?: string): string[] {
  const parts = (raw || '').split(/[，,;；、\s]+/).map((s) => s.trim()).filter(Boolean);
  return parts;
}

export interface BuildUnbindRecordsOptions {
  merchantName: string;
  /** 聚合商户号 */
  merchantNo: string;
  /** 该商户名下的全部设备；为空数组则不生成任何解绑记录 */
  devices: MerchantDevice[];
  /** 操作人 */
  operator: string;
  /** 备注，默认「商户清除申请，设备解绑」 */
  remark?: string;
}

/**
 * 构建设备解绑记录：**每台设备一条**。
 * 供「导入清除商户数据」与「单个商户清除弹窗」共用，保证两个入口行为一致。
 */
export function buildUnbindRecords(opts: BuildUnbindRecordsOptions): Omit<BindRecordItem, 'id' | 'actionTime'>[] {
  const { merchantName, merchantNo, devices, operator, remark = '商户清除申请，设备解绑' } = opts;
  if (!devices || devices.length === 0) return [];

  return devices.map((d) => ({
    category: '设备' as const,
    deviceSn: d.sn || '—',
    hardwareName: d.type || '碰一下',
    merchantName: merchantName || '—',
    merchantNo: merchantNo || '—',
    actionType: '解绑' as const,
    operator,
    remark,
  }));
}