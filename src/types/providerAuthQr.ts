export type PayChannelType = '微信' | '支付宝';

export type PayChannelFilterType = '全部' | PayChannelType;

export interface ProviderAuthQrItem {
  id: string;
  /** 所属通道 */
  channel: string;
  /** 支付渠道 */
  payChannel: PayChannelType;
  /** 认证二维码图片（用于页面渲染展示的 Data URL 或图片地址） */
  qrImage: string;
  /** 认证二维码URL（用于详情展示与列表导出） */
  qrUrl: string;
  /** 图片文件名称（可选） */
  fileName?: string;
  /** 操作人 */
  operator: string;
  /** 操作时间 (YYYY-MM-DD HH:mm:ss) */
  operatedAt: string;
}

export interface ProviderAuthQrFilterParams {
  /** 所属通道（多选，默认空数组） */
  channels: string[];
  /** 支付渠道（单选：全部 / 微信 / 支付宝） */
  payChannel: PayChannelFilterType;
  /** 操作人 */
  operator: string;
  /** 操作时间起止日期 (YYYY-MM-DD) */
  operatedStartDate: string;
  operatedEndDate: string;
}

export interface ProviderAuthQrFormPayload {
  channel: string;
  payChannel: PayChannelType;
  qrImage: string;
  qrUrl: string;
  fileName?: string;
}
