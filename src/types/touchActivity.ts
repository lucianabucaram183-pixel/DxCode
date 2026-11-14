// 运营管理 - 活动管理类型定义

export type ActivityStatus = '未开始' | '进行中' | '已暂停' | '已结束';

export type ActivityType =
  | '碰一下立减'
  | '交易返现激励'
  | '费率补贴'
  | '首刷立奖'
  | '扫码领红包'
  | '其他营销';

export interface ActivityItem {
  id: string;
  activityCode: string;          // 活动编号，如 ACT-202611-001
  activityName: string;          // 活动名称
  activityType: ActivityType;     // 活动类型
  applicableChannel: string;     // 适用通道，如 支付宝碰一下 / 微信支付 / 全部通道
  applicableScope: string;       // 适用范围，如 全国商户 / 餐饮行业商户
  startDate: string;             // 开始时间 (YYYY-MM-DD)
  endDate: string;               // 结束时间 (YYYY-MM-DD)
  budget: number;                // 活动总预算金额 (元)
  usedBudget: number;            // 已消耗预算金额 (元)
  merchantCount: number;         // 已参与商户数
  subsidyRule: string;           // 激励/补贴规则说明
  status: ActivityStatus;        // 活动状态
  creator: string;               // 创建人
  createdAt: string;             // 创建时间
  updatedAt: string;             // 更新时间
  remark?: string;               // 备注
}

export interface TouchActivityFilterParams {
  activityName: string;
  activityCode: string;
  activityType: string;
  status: string;
  channel: string;
  startDate: string;
  endDate: string;
}

export interface ActivityStatSummary {
  totalCount: number;
  runningCount: number;
  totalBudget: number;
  usedBudget: number;
  totalMerchants: number;
}
