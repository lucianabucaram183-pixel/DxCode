/** 哆鑫宝（dxb）协议可选类型 */
export const DXB_AGREEMENT_TYPES = ['开通D0协议', '隐私政策', '用户协议'] as const;

export type DxbAgreementType = (typeof DXB_AGREEMENT_TYPES)[number];

/** 哆鑫宝（dxb）协议记录 */
export interface DxbAgreement {
  id: string;
  /** 协议类型 */
  agreementType: DxbAgreementType;
  /** 协议名称 */
  agreementName: string;
  /** 最近上传操作人 */
  operator?: string;
  /** 最近更新时间 */
  updatedAt?: string;
  /** 附件文件名 */
  fileName?: string;
  /** 附件地址（PDF DataURL） */
  fileUrl?: string;
}

/** 协议附件上传载荷 */
export interface DxbAgreementUploadPayload {
  fileName: string;
  fileUrl: string;
  operator: string;
}
