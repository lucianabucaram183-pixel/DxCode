import { EmptyQrCodeType } from './batchEmptyCode';

export type MerchantQrBackground = 'none' | 'dxb';

export interface MerchantQrBackgroundOption {
  value: MerchantQrBackground;
  label: string;
  description: string;
}

export interface GeneratedMerchantQr {
  /** 生成的图片 Base64 / Data URL */
  imageUrl: string;
  /** 背景类型：'none' (无背景) | 'dxb' (哆鑫宝背景) */
  background: MerchantQrBackground;
  /** 码牌编号 */
  plateNo: string;
  /** 码牌类型 */
  codeType: EmptyQrCodeType;
  /** 扫码目标 URL */
  qrUrl: string;
  /** 生成时间 */
  createdAt: string;
}
