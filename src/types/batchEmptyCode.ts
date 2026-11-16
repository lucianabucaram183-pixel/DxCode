export type EmptyQrCodeType = '普通收款码' | '18费率收款码' | '谷雨计划收款码';

export interface EmptyQrCodeTypeConfig {
  value: EmptyQrCodeType;
  label: string;
  urlPrefix: string;
  description: string;
}

export interface BatchEmptyCodeRow {
  /** 自增编号 */
  seqNo: number;
  /** 码类型 */
  codeType: EmptyQrCodeType;
  /** 自增码牌编号 */
  plateNo: string;
  /** 码牌URL */
  plateUrl: string;
}

export interface BatchEmptyCodeTask {
  id: string;
  /** 批次号 */
  batchNo: string;
  /** 码类型 */
  codeType: EmptyQrCodeType;
  /** 链接前缀 */
  urlPrefix: string;
  /** 本次生成数量 */
  count: number;
  /** 起始自增编号 */
  startSeq: number;
  /** 起始码牌编号（数值） */
  startPlateNo: number;
  /** 交付 Excel 文件名 */
  fileName: string;
  /** 操作人 */
  operator: string;
  /** 生成时间 (YYYY-MM-DD HH:mm:ss) */
  createdAt: string;
}
