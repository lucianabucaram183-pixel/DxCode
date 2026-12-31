/** 商户整改列表：数据模型与枚举定义 */

/** 数据来源：api 国通接口 / import 其他通道数据导入 */
export type RectifyDataSource = 'api' | 'import';

/** 所属通道 */
export type RectifyChannel = string;

/** 整改状态：未整改 / 已整改 */
export type RectifyStatus = '未整改' | '已整改';

export interface RectifyHistoryItem {
  time: string;
  operator: string;
  action: string;
  content: string;
}

/** 商户整改列表行 */
export interface RectificationRow {
  id: string;
  dataSource: RectifyDataSource;
  aggregatedMerchantId: string;
  thirdPartyMerchantId: string;
  merchantName: string;
  channel: RectifyChannel;
  /** 问题类型 */
  problemType: string;
  /** 整改内容（下发整改内容 / 最新提交的整改内容） */
  rectifyContent: string;
  /** 整改状态 */
  rectifyStatus: RectifyStatus;
  /** 下发日期 */
  issueDate: string;
  /** 到期日期 */
  expireTime: string;
  /** 审核通过日期（国通接口同步或非国通线下标记） */
  approveTime: string;
  /** 处理历史 */
  history?: RectifyHistoryItem[];
}

/** 整改状态选项 */
export const RECTIFY_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '未整改', label: '未整改' },
  { value: '已整改', label: '已整改' },
];

/** 导入模版列定义 */
export const RECTIFY_IMPORT_TEMPLATE_COLUMNS = [
  '聚合商户号',
  '下发时间',
  '到期时间',
  '整改内容',
] as const;

/** 导入整改数据记录（通道/商户名称/三方商户号根据聚合商户号匹配） */
export interface RectifyImportRecord {
  aggregatedMerchantId: string;
  channel: string;
  merchantName: string;
  thirdPartyMerchantId: string;
  issueDate: string;
  expireTime: string;
  rectifyContent: string;
}
