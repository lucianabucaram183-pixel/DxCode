// 中原收单贷客户意向表类型定义

export type LoanStatus = '未申请' | '已申请' | '拒绝' | '已通过' | '已提款';

export interface StatusHistoryItem {
  id: string;
  fromStatus: LoanStatus;
  toStatus: LoanStatus;
  operator: string;
  operateTime: string;
  remark?: string;
}

export interface ZhongyuanLoanIntentItem {
  id: string;
  key: string;
  merchantName: string; // 商户名称
  aggregatedMerchantId: string; // 聚合商户号
  region: string[]; // 所属区域 [省, 市, 区]
  regionText: string; // 所属区域拼接文本，如 "河南省/郑州市/金水区"
  businessAddress: string; // 经营地址
  legalPersonName: string; // 法人姓名
  legalPersonPhone: string; // 法人联系方式
  settlementPersonName: string; // 结算人姓名
  settlementPersonPhone: string; // 结算人联系方式
  applyDate: string; // 提交日期 (YYYY-MM-DD)
  salespersonName: string; // 所属业务员
  salespersonPhone?: string; // 业务员联系方式
  branchCompany: string; // 所属分公司
  operationCenter: string; // 所属运营中心
  groupName: string; // 所属集团
  status: LoanStatus; // 办理状态
  remark?: string; // 备注
  updateTime: string; // 更新时间 (YYYY-MM-DD HH:mm:ss 或 YYYY-MM-DD)
  updateDate: string; // 更新日期 (YYYY-MM-DD)
  operator?: string; // 最近操作人
  statusHistory?: StatusHistoryItem[]; // 状态变更记录
}

export interface ZhongyuanLoanFilterParams {
  merchantName: string; // 商户名称
  aggregatedMerchantId: string; // 聚合商户号
  legalPersonQuery: string; // 法人信息 (姓名/手机号)
  settlementPersonQuery: string; // 结算人信息 (姓名/手机号)
  salespersonQuery: string; // 所属业务员 (姓名/手机号)
  applyStartDate: string; // 提交开始日期
  applyEndDate: string; // 提交结束日期
  updateStartDate: string; // 更新开始日期
  updateEndDate: string; // 更新结束日期
  teams: string[]; // 所属团队多选 (支持集团、运营中心、分公司各级名称)
  statuses: LoanStatus[]; // 办理状态多选
  regions: string[]; // 所属区域多选 (省/市/区匹配)
}

export interface ImportPreviewResult {
  total: number;
  successCount: number;
  failCount: number;
  validList: Partial<ZhongyuanLoanIntentItem>[];
  errorList: { rowNumber: number; reason: string; rawData: Record<string, any> }[];
}
