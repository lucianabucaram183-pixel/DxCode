/** 风控商户列表：数据模型与枚举定义 */

/** 数据来源：api 接口对接 / import 数据导入 */
export type RiskDataSource = 'api' | 'import';

/** 所属通道：国通、银盛为接口对接，其余通道为数据导入 */
export type RiskChannel = string;

/** 审核状态：1 未整改；2 待平台审核；3 三方审核通过；4 审核驳回；5 调查通知；6 调查删除；7 待三方审核 */
export type RiskAuditStatus = '1' | '2' | '3' | '4' | '5' | '6' | '7';

/** 调查类型：1 调查；2 通知 */
export type RiskSurveyType = '1' | '2';

/** 所需材料标记：0 否 / 1 是 */
export type RiskMaterialFlag = '0' | '1';

/** 整改提交方 */
export type RiskRectifySubmitter = '展业端（多鑫创联）' | '商户端（哆鑫宝）' | '管理后台';

/** 处理历史条目（商户端 / 后台提交记录） */
export interface RiskSurveyHistoryItem {
  time: string;
  operator: string;
  action: string;
  content: string;
}

/** 风控商户列表行（合并接口对接数据与导入数据） */
export interface RiskMerchantRow {
  id: string;
  /** 数据来源 */
  dataSource: RiskDataSource;
  /** 商户号（custId，用于调查单处理入参，同时作为聚合商户号展示列） */
  custId: string;
  aggregatedMerchantId: string;
  thirdPartyMerchantId: string;
  merchantName: string;
  channel: RiskChannel;
  /** 调查编号（银盛、导入数据可能为空） */
  surveyId: string;
  /** 调查类型（1 调查 / 2 通知） */
  surveyType: '' | RiskSurveyType;
  /** 调查原因 */
  surveyReason: string;
  /** 审核状态：1~7 */
  auditStatus: '' | RiskAuditStatus;
  /** 审核状态描述（优先展示，为空时按 auditStatus 枚举兜底） */
  auditStatusDesc?: string;
  /** 下发时间 */
  issueTime: string;
  /** 到期时间 */
  expireTime: string;
  /** 审核通过时间 */
  approveTime: string;
  /** 整改提交时间 */
  rectifyTime?: string;
  /** 整改提交方 */
  rectifySubmitter?: RiskRectifySubmitter;
  /** 整改内容说明 */
  rectifyContent?: string;
  /** 限制措施枚举 */
  measures?: string[];
  /** 限制措施描述（优先展示） */
  measuresDesc?: string;
  /** 处置措施（仅审核通过后返回；清退处理 / 无） */
  disposalMeasures?: string;
  // ===== 调查单详情 =====
  /** 调查日期 yyyy-MM-dd */
  surveyDate: string;
  /** 原因具体说明 */
  reasonDetail: string;
  /** 审核通过后到期生效的限制措施 */
  measuresAfterPass?: string;
  /** 所需材料：0 否 / 1 是 */
  needIdCard: RiskMaterialFlag;
  needScene: RiskMaterialFlag;
  needLicense: RiskMaterialFlag;
  needTradeProof: RiskMaterialFlag;
  /** 下发附件（附件一 / 二 / 三） */
  fileUrl1?: string;
  fileUrl2?: string;
  fileUrl3?: string;
  /** 审核驳回原因（多条，取最新展示） */
  rejectReasons?: string[];
  /** 通知内容（调查类型=2 或审核状态=5 时展示） */
  notifyContent?: string;
  /** 异常流水数量（>0 时详情页展示「查看异常流水」入口） */
  flowNum: number;
  /** 处理历史 */
  history?: RiskSurveyHistoryItem[];
  /** 已提交的处理说明（回显） */
  handleRemark?: string;
  /** 已提交的材料文件名（按材料项 key） */
  handleMaterials?: Record<string, string[]>;
}

/** 异常流水 */
export interface RiskAbnormalOrder {
  orderNo: string;
  threeOrderNo?: string;
  dealAccount: string;
  dealTime: string;
  /** 交易金额（分） */
  dealMoney: number;
  ipAdd: string;
  orderType: string;
}

/** 审核状态枚举（1~7） */
export const RISK_AUDIT_STATUS_LABELS: Record<string, string> = {
  '1': '未整改',
  '2': '待平台审核',
  '3': '三方审核通过',
  '4': '审核驳回',
  '5': '调查通知',
  '6': '调查删除',
  '7': '待三方审核',
};

/** 限制措施枚举兜底映射（measuresDesc 为空时按此映射展示） */
export const RISK_MEASURE_LABELS: Record<string, string> = {
  '1': '限制交易',
  '2': '冻结资金',
  '3': '暂停结算',
  '4': '暂停服务',
};

/** 审核状态下拉选项（1 未整改 … 7 待三方审核） */
export const RISK_AUDIT_STATUS_OPTIONS = [
  { value: '1', label: '1 未整改' },
  { value: '2', label: '2 待平台审核' },
  { value: '3', label: '3 三方审核通过' },
  { value: '4', label: '4 审核驳回' },
  { value: '5', label: '5 调查通知' },
  { value: '6', label: '6 调查删除' },
  { value: '7', label: '7 待三方审核' },
];

/** 所需材料项（用于调查单详情 / 处理页） */
export const RISK_MATERIAL_FIELDS: { key: 'needIdCard' | 'needScene' | 'needLicense' | 'needTradeProof'; label: string; uploadKey: string }[] = [
  { key: 'needIdCard', label: '证件照', uploadKey: 'idCard' },
  { key: 'needScene', label: '经营场景照', uploadKey: 'scene' },
  { key: 'needLicense', label: '营业执照', uploadKey: 'license' },
  { key: 'needTradeProof', label: '交易凭证', uploadKey: 'tradeProof' },
];

/** 下发附件项（fileUrl1~3 → 附件一~三） */
export const RISK_ATTACHMENT_FIELDS: { key: 'fileUrl1' | 'fileUrl2' | 'fileUrl3'; label: string }[] = [
  { key: 'fileUrl1', label: '附件一' },
  { key: 'fileUrl2', label: '附件二' },
  { key: 'fileUrl3', label: '附件三' },
];

/** 导入模版输入列（必填/模板字段） */
export const RISK_IMPORT_REQUIRED_COLUMNS = [
  '聚合商户号',
  '调查类型',
  '调查原因',
  '下发时间',
  '到期时间',
] as const;

/** 导入模版展示列：所属通道、商户名称、三方商户号根据聚合商户号匹配展示 */
export const RISK_IMPORT_TEMPLATE_COLUMNS = [
  '聚合商户号',
  '所属通道',
  '商户名称',
  '三方商户号',
  '调查类型',
  '调查原因',
  '下发时间',
  '到期时间',
] as const;

/** 导入数据记录（与模版列对应，匹配字段由聚合商户号自动带出） */
export interface RiskImportRecord {
  aggregatedMerchantId: string;
  channel: string;
  merchantName: string;
  thirdPartyMerchantId: string;
  surveyType: string;
  surveyReason: string;
  issueTime: string;
  expireTime: string;
}
