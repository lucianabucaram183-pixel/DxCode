// 运营管理 - 活动管理 - 碰一下支付活动商户类型定义

export type RegistrationStatus = '未报名' | '已报名';

export interface TouchActivityMerchantItem {
  id: string;                      // 唯一ID
  deviceSn: string;                // 设备SN
  merchantName: string;            // 商户名称
  aggregatedMerchantId: string;    // 聚合商户号
  alipaySubMerchantId: string;     // 支付宝子商户号
  salesmanName: string;            // 所属业务员
  branchCompany: string;           // 所属分公司
  operationCenter: string;         // 所属运营中心
  groupName: string;               // 所属集团
  registrationStatus: RegistrationStatus; // 报名状态（未报名 / 已报名）
  registrationSource?: 'APP' | '服务号' | '—'; // 报名渠道来源
  registrationTime: string;        // 报名时间 (YYYY-MM-DD HH:mm:ss 或 "—")
  taskCompletionCurrent: number;   // 任务完成度分子 (x)
  taskCompletionTarget: number;    // 任务完成度分母 (Y)
  taskCompletionText: string;      // 任务完成度展示，例如 "3/5"
  taskCompletedTime: string;       // 任务完成时间 (YYYY-MM-DD HH:mm:ss 或 "—")
  dataUpdateTime: string;          // 数据更新时间 (YYYY-MM-DD HH:mm:ss)
  deviceType: string;              // 设备类型（必须为碰一下云音箱）
  remark?: string;                 // 备注
}

export interface TouchActivityMerchantFilters {
  deviceSn: string;
  merchantQuery: string;           // 商户名称或聚合商户号
  alipaySubMerchantId: string;
  salesmanName: string;
  branchCompany: string;
  operationCenter: string;
  groupName: string;
  registrationStatus: string;      // '全部' | '未报名' | '已报名'
  taskStatus: string;              // '全部' | '已达标' | '进行中' | '未开始'
  registrationStart: string;
  registrationEnd: string;
  taskCompletedStart: string;      // 任务完成时间开始
  taskCompletedEnd: string;        // 任务完成时间结束
}

export interface TouchMerchantImportRow {
  rowNum: number;
  deviceSn: string;
  alipaySubMerchantId: string;
  deviceType?: string;
  status: 'valid' | 'invalid';
  reason?: string;
  matchedMerchant?: Partial<TouchActivityMerchantItem>;
}

export interface TouchMerchantStatSummary {
  totalMerchants: number;          // 总活动商户数
  registeredMerchants: number;     // 已报名商户数
  unregisteredMerchants: number;   // 未报名商户数
  completedMerchants: number;      // 已完成任务商户数
  inProgressMerchants: number;     // 进行中商户数
  completionRate: string;          // 整体达标率
  totalDeviceCount: number;        // 设备总数
}
