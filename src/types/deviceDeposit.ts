export type DeviceTypeOption =
  | '碰一下云音箱Alihzrpyx'
  | '哆鑫宝碰码牌pmp'
  | '华智融云音响MDP810'
  | '扫码王MP0003'
  | '碰一下pyp';
export type PayChannelOption = '畅捷通道' | '易生通道' | '国通通道' | '微信通道' | '国通收银台' | '华夏自收单-GT';
export type PayMethodOption = '微信' | '支付宝' | '云闪付';
export type PayStatusOption = '待支付' | '支付成功' | '取消支付' | '已退款';
export type AuditStatusOption = '待审核' | '审核通过' | '审核驳回';
export type RefundStatusOption = '未退款' | '退款失败' | '已退款';
export type RefundMethodOption = '线上原路退回' | '多鑫转账' | '团队转账' | '个人已垫付' | '团队垫付';
export type RefundTypeOption = '多鑫退款' | '团队退款' | '常规退款';
/** 提交主体：本次退款由谁发起（枚举值：展业人员 / 团队客服 / 多鑫客服） */
export type RefundSourceOption = '展业人员' | '团队客服' | '多鑫客服';
/** 审核客服：处理本次退款审核的客服归属（团队客服 / 多鑫客服） */
export type AuditAgentOption = '团队客服' | '多鑫客服';
/**
 * 押金退款审核阶段状态（按审批节点区分）
 * 团队客服待审核 → 多鑫客服待审核 → 多鑫财务待审核 → 多鑫财务已通过
 * 任一节点驳回：团队客服已驳回 / 多鑫客服已驳回 / 多鑫财务已驳回
 */
export type RefundAuditStage =
  | '团队客服待审核'
  | '团队客服已驳回'
  | '多鑫客服待审核'
  | '多鑫客服已驳回'
  | '多鑫财务待审核'
  | '多鑫财务已通过'
  | '多鑫财务已驳回';

/** 商户审核状态（入网审核流程） */
export type MerchantAuditStatusOption = '待预检' | '预检中' | '预检驳回' | '待签约' | '终审中' | '终审驳回' | '审核通过' | '未提交';

/** 审批节点状态 */
export type RefundApprovalStatus = '已提交' | '已通过' | '已驳回' | '待审核' | '进行中';

/** 单条审批节点（用于多级审批时间轴） */
export interface RefundApprovalNode {
  /** 节点名称：申请提交 / 团队负责人初审 / 财务复核 / 财务终审 … */
  title: string;
  /** 操作人 */
  operator: string;
  /** 操作时间（空串表示尚未发生 / 待处理） */
  time: string;
  /** 节点状态 */
  status: RefundApprovalStatus;
  /** 审批意见（可选） */
  opinion?: string;
  /** 上传的附件 / 支付回单名称（如团队客服审核需上传支付回单） */
  attachmentName?: string;
  /** 附件 / 支付回单预览地址 */
  attachmentUrl?: string;
}

export interface DeviceDepositRecordItem {
  id: string; // 内部唯一标识 (如: DDR-20260801-001)
  duoxinbaoAccount: string; // 哆鑫宝账号
  duoxinbaoNickname: string; // 哆鑫宝昵称
  deviceSn: string; // 设备SN
  deviceType: DeviceTypeOption; // 设备类型
  payChannel: PayChannelOption; // 支付通道
  thirdPartyOrderNo: string; // 三方订单号
  merchantOrderNo: string; // 商户订单号
  merchantNo: string; // 聚合商户号
  merchantName: string; // 商户名称
  merchantPhone: string; // 商户手机号
  payMethod: PayMethodOption; // 支付渠道
  payTime: string; // 支付时间 (YYYY-MM-DD HH:mm:ss)
  payAmount: number; // 支付金额 (元)
  payStatus: PayStatusOption; // 支付状态
  salesmanAccount: string; // 所属鑫战友账号
  salesmanName: string; // 所属鑫战友名称
  teamName: string; // 所属团队
  branchOffice: string; // 所属分公司
  opsCenter: string; // 所属运营中心
  policyName: string; // 所属政策
  auditStatus: AuditStatusOption; // 审核状态（上一轮审核结果，历史留档）
  /**
   * 当前审核状态：最新一轮审核状态
   * - 首次申请提交后 = 待审核
   * - 审核驳回后重新提交 = 待审核（auditStatus 仍保留上一次的「审核驳回」）
   * - 审核完成后 = 审核通过 / 审核驳回
   */
  currentAuditStatus?: AuditStatusOption;
  /** 押金退款审核阶段状态（团队客服 / 多鑫客服 / 多鑫财务） */
  auditStageStatus?: RefundAuditStage;
  /** 当前处理人（用户账号） */
  auditorAccount?: string;
  refundStatus: RefundStatusOption; // 退款状态
  refundReason?: string; // 退款原因 (字数需≥5个字)
  refundMethod?: RefundMethodOption; // 退款方式
  isDeviceUnbound: boolean; // 商户是否已解绑设备 (用于退款前置判定)
  payerOpenid?: string; // 付款人 openid
  refundApplyTime?: string; // 退款申请时间
  refundApplicant?: string; // 退款申请人
  auditor?: string; // 审核人
  auditTime?: string; // 审核时间
  refundAmount?: number; // 退款金额
  refundTime?: string; // 退款时间
  auditOpinion?: string; // 财务审核意见/驳回原因

  // ─── 新增：商户结算信息与线下退款关联 ───
  legalPersonName: string; // 商户法人/结算人姓名
  bankName?: string; // 开户银行
  bankCardNo?: string; // 银行卡号
  accountName?: string; // 收款账户名
  contactPhone?: string; // 联系电话

  // ─── 新增：团队垫付与退款类型 ───
  refundType?: RefundTypeOption; // 退款类型 ('常规退款' | '团队退款')
  advanceTeamName?: string; // 垫付团队名称
  advanceAmount?: number; // 垫付金额
  advanceVoucher?: string; // 垫付凭证图片URL/名称
  advanceReason?: string; // 垫付原因
  advancePayeeName?: string; // 团队垫付收款户名
  advanceBankCard?: string; // 团队垫付银行卡号
  advanceBankName?: string; // 团队垫付开户行

  // ─── 多级审批链路（时间轴展示）───
  approvalChain?: RefundApprovalNode[]; // 审批节点：申请提交 → 团队初审 → 财务复核 → 财务终审 ……

  // ─── 新增：退款订单号 / 提交主体 / 更新时间 / 入网信息 ───
  refundOrderNo?: string; // 退款订单号
  refundSource?: RefundSourceOption; // 提交主体（退款）：展业人员 / 团队客服 / 多鑫客服
  auditAgent?: AuditAgentOption; // 审核客服：团队客服 / 多鑫客服
  /** 更新时间：首次申请时=申请时间；审核驳回后再次提交时=最新提交时间 */
  refundUpdateTime?: string;
  submitSubject?: RefundSourceOption; // 提交主体（设备押金记录）：展业人员 / 团队客服 / 多鑫客服
  entryTime?: string; // 入网时间 (YYYY-MM-DD HH:mm:ss)
  merchantAuditStatus?: MerchantAuditStatusOption; // 商户审核状态
}

export interface DepositStatisticsGroup {
  payCount: number;
  payAmount: number;
  refundCount: number;
  refundAmount: number;
}

export interface DeviceDepositStatistics {
  yisheng: DepositStatisticsGroup;
  guotong: DepositStatisticsGroup;
  changjie: DepositStatisticsGroup;
  total: DepositStatisticsGroup;
}
