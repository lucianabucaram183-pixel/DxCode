import { menuItems, MenuItem } from './menu';

export interface PermissionNode {
  key: string;              // 唯一权限标识，如 'menu:/merchant/list', 'btn:merchant:export', 'field:/merchant/list:merchantNo'
  name: string;             // 权限中文名称
  type: 'menu' | 'button' | 'field';
  children?: PermissionNode[];
}

export interface ButtonPermission {
  key: string;
  name: string;
}

export interface FieldPermission {
  key: string;
  name: string;
}

export interface PagePermissionConfig {
  path: string;
  name: string;
  module: string;
  buttons: ButtonPermission[];
  fields: FieldPermission[];
}

/**
 * 全系统页面级功能按钮与数据列字段权限声明注册表
 * （数据列字段与各页面表格列表 100% 精准对齐梳理，已严格排除【查询】和【重置】按钮）
 */
export const PAGE_PERMISSION_CONFIGS: PagePermissionConfig[] = [
  // ─── 1. 组织架构管理 ───
  {
    path: '/team',
    name: '团队管理',
    module: '组织架构管理',
    buttons: [
      { key: 'btn:team:add', name: '新增团队' },
      { key: 'btn:team:edit', name: '编辑团队' },
      { key: 'btn:team:member-adjust', name: '成员调配' },
      { key: 'btn:team:export', name: '导出团队数据' },
      { key: 'btn:team:delete', name: '删除团队' },
    ],
    fields: [
      { key: 'name', name: '姓名' },
      { key: 'account', name: '账号' },
      { key: 'post', name: '岗位' },
      { key: 'phone', name: '手机号' },
      { key: 'org', name: '所属组织' },
      { key: 'jobStatus', name: '在职状态' },
      { key: 'accountStatus', name: '账户状态' },
      { key: 'joinTime', name: '加入时间' },
    ],
  },
  {
    path: '/team/member-log',
    name: '成员操作日志',
    module: '组织架构管理',
    buttons: [
      { key: 'btn:team:log:export', name: '导出日志' },
    ],
    fields: [
      { key: 'memberName', name: '成员姓名' },
      { key: 'org', name: '所属组织' },
      { key: 'optType', name: '操作类型' },
      { key: 'optTime', name: '操作时间' },
      { key: 'operator', name: '操作人' },
      { key: 'reason', name: '操作原因' },
      { key: 'summary', name: '操作摘要' },
    ],
  },
  {
    path: '/team/transfer-audit',
    name: '转移审核',
    module: '组织架构管理',
    buttons: [
      { key: 'btn:transfer-audit:approve', name: '审核通过' },
      { key: 'btn:transfer-audit:reject', name: '审核驳回' },
      { key: 'btn:transfer-audit:detail', name: '查看详情' },
      { key: 'btn:transfer-audit:export', name: '导出' },
    ],
    fields: [
      { key: 'memberName', name: '成员姓名' },
      { key: 'sourceOrg', name: '转出机构' },
      { key: 'targetOrg', name: '转入机构' },
      { key: 'transferType', name: '转移类型' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
    ],
  },

  // ─── 2. 银行活动管理 ───
  {
    path: '/bank-activity/merchants',
    name: '活动商户',
    module: '银行活动管理',
    buttons: [
      { key: 'btn:bank-act:merchant:detail', name: '查看商户详情' },
      { key: 'btn:bank-act:merchant:edit', name: '编辑/去报名' },
      { key: 'btn:bank-act:merchant:import', name: '导入报名状态' },
      { key: 'btn:bank-act:merchant:export', name: '导出活动商户' },
      { key: 'btn:bank-act:merchant:batch-approve', name: '批量审核通过' },
      { key: 'btn:bank-act:merchant:batch-reject', name: '批量审核拒绝' },
      { key: 'btn:bank-act:merchant:history', name: '查看变更历史' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'thirdPartyMerchantNo', name: '第三方商户号' },
      { key: 'salesperson', name: '所属业务员' },
      { key: 'salespersonAccount', name: '所属业务员账号' },
      { key: 'salespersonStatus', name: '业务员状态' },
      { key: 'team', name: '所属团队' },
      { key: 'activityTag', name: '报名活动标签' },
      { key: 'submitTime', name: '报名提交时间' },
      { key: 'registrationStatus', name: '报名状态' },
      { key: 'registrationRemark', name: '报名状态备注' },
      { key: 'joinTime', name: '入网时间' },
      { key: 'merchantRegion', name: '商户所在地区' },
      { key: 'branch', name: '所属分行' },
      { key: 'subBranch', name: '所属支行' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'settlementPersonName', name: '结算人姓名' },
      { key: 'settlementPersonCardNo', name: '结算人卡号' },
      { key: 'isEmployed', name: '是否在职' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'activityName', name: '报名活动名称' },
      { key: 'activityNo', name: '报名活动编号' },
      { key: 'settlementAccountName', name: '结算户名' },
      { key: 'settlementAccount', name: '结算账号' },
      { key: 'openingBranchName', name: '开户支行名称' },
      { key: 'bankManagerName', name: '客户经理姓名' },
      { key: 'bankManagerId', name: '客户经理工号' },
      { key: 'businessConfirmation', name: '业务确认书' },
      { key: 'bankBusinessConfirmation', name: '银行准入确认书' },
      { key: 'operator', name: '操作人' },
      { key: 'updateTime', name: '报名更新时间' },
    ],
  },
  {
    path: '/bank-activity/policies',
    name: '银行政策',
    module: '银行活动管理',
    buttons: [
      { key: 'btn:bank-act:policy:detail', name: '查看政策详情' },
      { key: 'btn:bank-act:policy:edit', name: '编辑政策' },
      { key: 'btn:bank-act:policy:export', name: '导出政策列表' },
    ],
    fields: [
      { key: 'activityName', name: '活动名称' },
      { key: 'bankActivityTag', name: '银行活动标签' },
      { key: 'institution', name: '合作银行机构' },
      { key: 'targetAudience', name: '适用对象' },
      { key: 'subsidyMode', name: '补贴模式' },
      { key: 'scope', name: '适用范围' },
      { key: 'validityPeriod', name: '活动有效期' },
      { key: 'type', name: '政策类型' },
      { key: 'status', name: '政策状态' },
      { key: 'region', name: '所属区域' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'bank', name: '合作银行' },
      { key: 'subsidyCycle', name: '补贴周期' },
      { key: 'subsidyRateMethod', name: '补贴费率及方式' },
      { key: 'subsidyType', name: '补贴类型' },
      { key: 'newCustomerPolicy', name: '新客活动政策' },
      { key: 'updateTime', name: '更新时间' },
    ],
  },
  {
    path: '/bank-activity/tags',
    name: '活动标签',
    module: '银行活动管理',
    buttons: [
      { key: 'btn:bank-act:tag:add', name: '新建活动标签' },
      { key: 'btn:bank-act:tag:edit', name: '编辑活动标签' },
      { key: 'btn:bank-act:tag:toggle-status', name: '启用/停用标签' },
      { key: 'btn:bank-act:tag:delete', name: '删除活动标签' },
      { key: 'btn:bank-act:tag:export', name: '导出标签列表' },
    ],
    fields: [
      { key: 'tagName', name: '标签名称' },
      { key: 'tagCode', name: '标签编码' },
      { key: 'supportedChannel', name: '所属通道' },
      { key: 'isZhongyuanBank', name: '是否中原银行' },
      { key: 'is18ActivityTag', name: '是否18活动标签' },
      { key: 'isPushNotification', name: '是否推送告知书' },
      { key: 'status', name: '标签状态' },
      { key: 'creator', name: '创建人' },
      { key: 'createdAt', name: '创建时间' },
      { key: 'region', name: '适用地区' },
      { key: 'channelActivityCode', name: '通道活动编号' },
      { key: 'headOfficeBankName', name: '适配总行' },
    ],
  },
  {
    path: '/bank-activity/subsidies',
    name: '商户补贴',
    module: '银行活动管理',
    buttons: [
      { key: 'btn:bank-act:subsidy:history', name: '查看历史补贴' },
      { key: 'btn:bank-act:subsidy:import', name: '导入更新补贴额度' },
      { key: 'btn:bank-act:subsidy:export', name: '导出补贴明细' },
    ],
    fields: [
      { key: 'thirdPartyMerchantNo', name: '第三方商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'activityTag', name: '活动标签' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'team', name: '所属团队' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'subsidyCycleStartTime', name: '补贴周期开始时间' },
      { key: 'subsidyCycleEndTime', name: '补贴周期结束时间' },
      { key: 'merchantParticipationTime', name: '商户参与补贴时间' },
      { key: 'currentCycleTotalQuota', name: '当前周期总额度' },
      { key: 'currentCycleRemainingQuota', name: '当前周期剩余额度' },
      { key: 'salespersonName', name: '业务员姓名' },
      { key: 'salespersonAccount', name: '业务员账号' },
    ],
  },
  {
    path: '/bank-activity/quota-changes',
    name: '额度包变更记录',
    module: '银行活动管理',
    buttons: [
      { key: 'btn:bank-act:quota:export', name: '导出变更记录' },
    ],
    fields: [
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'bankActivityName', name: '银行活动名称' },
      { key: 'subsidyPeriodStart', name: '补贴周期起始时间' },
      { key: 'subsidyPeriodEnd', name: '补贴周期结束时间' },
      { key: 'beforeTotalAmount', name: '修改前总额度' },
      { key: 'afterTotalAmount', name: '修改后总额度' },
      { key: 'changeReason', name: '修改原因' },
      { key: 'changeTime', name: '修改时间' },
      { key: 'operator', name: '操作人' },
    ],
  },

  // ─── 2.1 政策配置 ───
  {
    path: '/policy-config/fixed',
    name: '固定政策',
    module: '政策配置',
    buttons: [
      { key: 'btn:policy:fixed:add', name: '新增固定政策' },
      { key: 'btn:policy:fixed:add-child', name: '添加下级政策' },
      { key: 'btn:policy:fixed:view', name: '查看政策详情' },
      { key: 'btn:policy:fixed:export', name: '导出政策列表' },
    ],
    fields: [
      { key: 'name', name: '名称' },
      { key: 'products', name: '产品名称' },
      { key: 'applicant', name: '申请人' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
      { key: 'effectiveTime', name: '生效时间' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'usageStatus', name: '使用状态' },
    ],
  },
  {
    path: '/policy-config/fixed-audit',
    name: '固定政策审核',
    module: '政策配置',
    buttons: [
      { key: 'btn:policy:fixed:audit:approve', name: '审核通过' },
      { key: 'btn:policy:fixed:audit:reject', name: '审核驳回' },
      { key: 'btn:policy:fixed:audit:detail', name: '查看政策详情' },
      { key: 'btn:policy:fixed:audit:export', name: '导出待审列表' },
    ],
    fields: [
      { key: 'name', name: '名称' },
      { key: 'products', name: '产品名称' },
      { key: 'applicant', name: '申请人' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
      { key: 'effectiveTime', name: '生效时间' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'usageStatus', name: '使用状态' },
    ],
  },
  {
    path: '/policy-config/promotion',
    name: '促销政策',
    module: '政策配置',
    buttons: [
      { key: 'btn:policy:promotion:add', name: '新增促销政策' },
      { key: 'btn:policy:promotion:edit-child', name: '修改下级政策' },
      { key: 'btn:policy:promotion:history', name: '查看修改记录' },
      { key: 'btn:policy:promotion:export', name: '导出政策列表' },
    ],
    fields: [
      { key: 'name', name: '促销政策名称' },
      { key: 'creator', name: '创建人' },
      { key: 'createTime', name: '创建时间' },
      { key: 'team', name: '团队' },
      { key: 'products', name: '产品' },
      { key: 'channel', name: '通道' },
      { key: 'bank', name: '银行' },
      { key: 'region', name: '区域' },
      { key: 'remark', name: '备注' },
      { key: 'period', name: '活动起止日期' },
      { key: 'activityStatus', name: '活动状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
      { key: 'auditStatus', name: '审核状态' },
    ],
  },
  {
    path: '/policy-config/promotion-audit',
    name: '促销政策审核',
    module: '政策配置',
    buttons: [
      { key: 'btn:policy:promotion:audit:approve', name: '审核通过' },
      { key: 'btn:policy:promotion:audit:reject', name: '审核驳回' },
      { key: 'btn:policy:promotion:audit:detail', name: '查看政策详情' },
      { key: 'btn:policy:promotion:audit:export', name: '导出待审列表' },
    ],
    fields: [
      { key: 'name', name: '促销政策名称' },
      { key: 'creator', name: '创建人' },
      { key: 'createTime', name: '创建时间' },
      { key: 'team', name: '团队' },
      { key: 'products', name: '产品' },
      { key: 'channel', name: '通道' },
      { key: 'bank', name: '银行' },
      { key: 'region', name: '区域' },
      { key: 'remark', name: '备注' },
      { key: 'period', name: '政策起止日期' },
      { key: 'activityStatus', name: '活动状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
      { key: 'auditStatus', name: '审核状态' },
    ],
  },

  // ─── 3. 审核管理 ───
  {
    path: '/merchant/initial-review',
    name: '商户预检',
    module: '审核管理',
    buttons: [
      { key: 'btn:audit:initial:approve', name: '审核通过' },
      { key: 'btn:audit:initial:reject', name: '审核驳回' },
      { key: 'btn:audit:initial:detail', name: '查看初审详情' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'legalPerson', name: '法人姓名' },
      { key: 'phone', name: '联系电话' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'submitTime', name: '提交时间' },
      { key: 'auditStatus', name: '初审状态' },
    ],
  },
  {
    path: '/merchant/review-records',
    name: '审核记录',
    module: '审核管理',
    buttons: [
      { key: 'btn:audit:record:export', name: '导出审核记录' },
      { key: 'btn:audit:record:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'auditNo', name: '审核单号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'auditStage', name: '审核环节' },
      { key: 'auditResult', name: '审核结果' },
      { key: 'auditOpinion', name: '审核意见' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
    ],
  },
  {
    path: '/merchant/info-change-review',
    name: '商户资料变更审核',
    module: '审核管理',
    buttons: [
      // 仅「审核」按钮单独配置权限；查看审核状态 / 详情 / 查看人脸识别链接 随页面权限
      { key: 'btn:audit:change:audit', name: '审核' },
    ],
    fields: [
      { key: 'changeId', name: '变更申请单号' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'changeItems', name: '变更项目' },
      { key: 'submitter', name: '提交业务员' },
      { key: 'submitTime', name: '提交时间' },
      { key: 'status', name: '处理状态' },
    ],
  },
  {
    path: '/audit/batch-review-records',
    name: '批量审核表',
    module: '审核管理',
    buttons: [],
    fields: [],
  },

  // ─── 4. 商户管理 ───
  {
    path: '/merchant/list',
    name: '商户列表',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:import', name: '导入三方商户信息' },
      { key: 'btn:merchant:sync-third-party', name: '同步三方信息' },
      { key: 'btn:merchant:export', name: '导出商户数据' },
      { key: 'btn:merchant:batch-audit-status', name: '批量修改审核状态' },
      { key: 'btn:merchant:batch-settlement-cycle', name: '批量变更结算周期' },
      { key: 'btn:merchant:clear-import', name: '导入清除商户数据' },
      { key: 'btn:merchant:detail', name: '查看商户详情' },
      { key: 'btn:merchant:change', name: '商户信息变更' },
      { key: 'btn:merchant:re-apply', name: '重新进件' },
      { key: 'btn:merchant:bind-wechat', name: '微信推送绑定' },
      { key: 'btn:merchant:toggle-transaction', name: '关停/开启交易' },
      { key: 'btn:merchant:batch-close-transaction', name: '批量关停交易' },
      { key: 'btn:merchant:edit-audit-status', name: '修改审核状态' },
      { key: 'btn:merchant:clear', name: '清除商户' },
      { key: 'btn:merchant:edit-account', name: '修改账号' },
      { key: 'btn:merchant:reset-login-pwd', name: '登录密码重置' },
      { key: 'btn:merchant:reset-refund-pwd', name: '退款密码重置' },
      { key: 'btn:merchant:view-reject-reason', name: '查看驳回原因' },
      { key: 'btn:merchant:add-reject-reason', name: '补充驳回原因' },
      { key: 'btn:merchant:view-refuse-reason', name: '查看拒绝原因' },
      { key: 'btn:merchant:add-refuse-reason', name: '补充拒绝原因' },
      { key: 'btn:merchant:query-sign-link', name: '查询签约链接' },
      { key: 'btn:merchant:query-sign-status', name: '签约状态查询' },
      { key: 'btn:merchant:modify-sign-phone', name: '修改签约手机号' },
      { key: 'btn:merchant:query-modify-status', name: '查询修改状态' },
      { key: 'btn:merchant:open-d0', name: '开启D0交易' },
      { key: 'btn:merchant:update-audit-status', name: '审核状态更新' },
      { key: 'btn:merchant:update-third-party-info', name: '更新三方资料' },
      { key: 'btn:merchant:bind-terminal', name: '发起终端绑定' },
      { key: 'btn:merchant:sync-terminal-status', name: '同步终端状态' },
      { key: 'btn:merchant:unbind-terminal', name: '发起终端解绑' },
      { key: 'btn:merchant:update-third-party-sub-mchid', name: '更新三方子商户号' },
      { key: 'btn:merchant:refresh-location', name: '刷新经纬度' },
      { key: 'btn:merchant:edit-info', name: '编辑商户资料' },
    ],
    fields: [
      { key: 'id', name: 'ID' },
      { key: 'createTime', name: '创建时间' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'contactPerson', name: '联系人' },
      { key: 'contactPhone', name: '联系电话' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantNature', name: '商户性质' },
      { key: 'merchantType', name: '商户类型' },
      { key: 'accountType', name: '账户类型' },
      { key: 'duoxinbaoAccount', name: '哆鑫宝账号' },
      { key: 'salesPerson', name: '业务员信息' },
      { key: 'teamName', name: '所属团队' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'settlementType', name: '结算类型' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'transactionStatus', name: '交易状态' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'wechatPush', name: '微信推送' },
    ],
  },
  {
    path: '/merchant/xingye-anomaly',
    name: '兴业异常商户表',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:xingye:verify-all', name: '批量校验' },
      { key: 'btn:merchant:xingye:export', name: '导出数据' },
      { key: 'btn:merchant:xingye:search', name: '筛选' },
      { key: 'btn:merchant:xingye:reset', name: '重置' },
    ],
    fields: [
      { key: 'id', name: '商户ID' },
      { key: 'createTime', name: '创建时间' },
      { key: 'merchantName', name: '郑州分行商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'legalPerson', name: '法人信息' },
      { key: 'contactPhone', name: '联系电话' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantType', name: '商户类型' },
      { key: 'duoxinbaoAccount', name: '哆鑫宝账号' },
      { key: 'salesPersonAccount', name: '业务员账号' },
      { key: 'teamName', name: '所属团队' },
      { key: 'thirdPartyMerchantId', name: '郑州分行三方商户号' },
      { key: 'anomalyType', name: '异常类型' },
      { key: 'verifyTime', name: '校验时间' },
    ],
  },
  {
    path: '/merchant/operation-log',
    name: '商户资料变更记录',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:operation-log:view-detail', name: '查看变更明细' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'operationType', name: '操作类型' },
      { key: 'operator', name: '操作人' },
      { key: 'operationTime', name: '操作时间' },
      { key: 'changes', name: '变更明细' },
    ],
  },
  {
    path: '/merchant/clear-records',
    name: '清除商户表',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:clear:export', name: '导出清除记录' },
    ],
    fields: [
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'clearReason', name: '清除原因' },
      { key: 'operator', name: '清除操作人' },
      { key: 'clearTime', name: '清除时间' },
    ],
  },

  // ─── 5. 数据分析 ───
  {
    path: '/order',
    name: '交易明细',
    module: '数据分析',
    buttons: [
      { key: 'btn:order:export', name: '导出交易流水' },
      { key: 'btn:order:detail', name: '查看订单详情' },
    ],
    fields: [
      { key: 'orderId', name: '交易订单号' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'amount', name: '交易金额' },
      { key: 'fee', name: '手续费' },
      { key: 'netAmount', name: '净额' },
      { key: 'payType', name: '支付方式' },
      { key: 'orderStatus', name: '交易状态' },
      { key: 'tradeTime', name: '交易时间' },
    ],
  },
  {
    path: '/data-analysis/network-entry',
    name: '入网统计表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:entry:export', name: '导出入网统计' },
      { key: 'btn:analysis:entry:refresh', name: '刷新数据' },
    ],
    fields: [
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'wechatSubMerchantId', name: '微信子商户号' },
      { key: 'alipaySubMerchantId', name: '支付宝子商户号' },
      { key: 'unionpayMerchantId', name: '银联商户号' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'mcc', name: 'MCC码' },
      { key: 'merchantType', name: '商户类型' },
      { key: 'merchantRegion', name: '商户区域' },
      { key: 'bankActivity', name: '银行活动' },
      { key: 'bankBranch', name: '合作银行网点' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'merchantAddress', name: '商户地址' },
      { key: 'settlementPerson', name: '结算人姓名' },
      { key: 'settlementPhone', name: '结算人手机号' },
      { key: 'teamName', name: '所属团队' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'regimentCommander', name: '所属团长' },
    ],
  },
  {
    path: '/data-analysis/locked-customer',
    name: '锁客数据统计表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:locked:export', name: '导出锁客统计' },
      { key: 'btn:analysis:locked:refresh', name: '刷新数据' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'createTime', name: '创建时间' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'merchantType', name: '商户类型' },
      { key: 'region', name: '商户区域' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'bankActivity', name: '银行活动' },
      { key: 'legalPerson', name: '法人姓名' },
      { key: 'legalPhone', name: '法人手机号' },
      { key: 'teamName', name: '所属团队' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'battalionCommander', name: '所属营长' },
    ],
  },
  {
    path: '/data-analysis/device-activation',
    name: '团队设备激活数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:dev-act:export', name: '导出激活数据' },
      { key: 'btn:analysis:dev-act:refresh', name: '刷新数据' },
    ],
    fields: [
      { key: 'openTime', name: '设备开通时间' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'codeId', name: '码牌ID' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '商户经营名称' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'regimentCommander', name: '所属团长' },
      { key: 'teamName', name: '所属团队' },
      { key: 'serviceFeePaid', name: '服务费缴纳状态' } ,
      { key: 'scanActivated', name: '扫码激活状态' },
      { key: 'scanActivationTime', name: '扫码激活时间' },
      { key: 'touchActivated', name: '碰一下激活状态' },
      { key: 'touchActivationTime', name: '碰一下激活时间' },
    ],
  },
  {
    path: '/data-analysis/device-achievement',
    name: '团队设备达标数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:dev-achieve:export', name: '导出达标报表' },
      { key: 'btn:analysis:dev-achieve:refresh', name: '刷新数据' },
    ],
    fields: [
      { key: 'openTime', name: '设备开通时间' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'codeId', name: '码牌ID' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '商户经营名称' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'regimentCommander', name: '所属团长' },
      { key: 'teamName', name: '所属团队' },
      { key: 'stage1Count', name: '阶段1交易笔数' },
      { key: 'stage1Amount', name: '阶段1交易金额' },
      { key: 'stage1Passed', name: '阶段1是否达标' },
      { key: 'stage1Time', name: '阶段1达标时间' },
      { key: 'stage2Count', name: '阶段2交易笔数' },
      { key: 'stage2Amount', name: '阶段2交易金额' },
      { key: 'stage2Passed', name: '阶段2是否达标' },
      { key: 'stage2Time', name: '阶段2达标时间' },
      { key: 'stage3Count', name: '阶段3交易笔数' },
      { key: 'stage3Amount', name: '阶段3交易金额' },
      { key: 'stage3Passed', name: '阶段3是否达标' },
      { key: 'stage3Time', name: '阶段3达标时间' },
      { key: 'taskStatus', name: '达标任务状态' },
    ],
  },
  {
    path: '/data-analysis/deposit-cashback',
    name: '商户设备押金返现数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:cashback:export', name: '导出返现报表' },
      { key: 'btn:analysis:cashback:refresh', name: '刷新数据' },
    ],
    fields: [
      { key: 'openTime', name: '设备开通时间' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'codeId', name: '码牌ID' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'channel', name: '入网通道' },
      { key: 'entryType', name: '入网类型' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'merchantAbbr', name: '商户简称' },
      { key: 'legalPhone', name: '法人手机号' },
      { key: 'depositAmount', name: '押金金额' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'companyCommander', name: '所属连长' },
      { key: 'battalionCommander', name: '所属营长' },
      { key: 'regimentCommander', name: '所属团长' },
      { key: 'teamName', name: '所属团队' },
      { key: 'reachedStandard', name: '是否达标' },
      { key: 'appliedWithdrawal', name: '是否申请退款' },
      { key: 'taskStatus', name: '达标任务状态' },
    ],
  },
  {
    path: '/data-analysis/monthly-activation',
    name: '每月商户激活达标信息表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:monthly-act:export', name: '导出激活达标报表' },
    ],
    fields: [
      { key: 'month', name: '达标月份' },
      { key: 'channel', name: '所属通道' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'salesAccount', name: '所属业务员账号' },
      { key: 'salesPerson', name: '所属业务员姓名' },
      { key: 'companyCommander', name: '所属连长姓名' },
      { key: 'battalionCommander', name: '所属营长姓名' },
      { key: 'regimentCommander', name: '所属团长姓名' },
      { key: 'teamName', name: '所属团队名称' },
      { key: 'activationTime', name: '激活时间' },
      { key: 'activationCount', name: '激活数量' },
      { key: 'serviceFee', name: '服务费金额' },
      { key: 'reachedStandard', name: '是否达标' },
    ],
  },
  {
    path: '/data-analysis/merchant-transaction-stats',
    name: '商户交易统计表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:tx-stats:export', name: '导出交易统计' },
      { key: 'btn:analysis:tx-stats:zero', name: '筛选交易为0的商户' },
    ],
    fields: [
      { key: 'channel', name: '所属通道' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'unionpayMerchantId', name: '银联商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'merchantType', name: '商户类型' },
      { key: 'industryCategory', name: '行业大类' },
      { key: 'mcc', name: 'MCC' },
      { key: 'merchantId', name: '商户ID' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'entryPerson', name: '录入人姓名' },
      { key: 'legalPhone', name: '法人手机号' },
      { key: 'salesAccount', name: '所属业务员账号' },
      { key: 'salesPerson', name: '所属业务员姓名' },
      { key: 'groupLeader', name: '所属组长姓名' },
      { key: 'battalionCommander', name: '所属营长姓名' },
      { key: 'teamName', name: '所属团队名称' },
      { key: 'transactionMonth', name: '交易月份' },
      { key: 'transactionCount', name: '交易总笔数' },
      { key: 'transactionAmount', name: '交易总金额' },
    ],
  },
  {
    path: '/data-analysis/aggregate-salesman-reward',
    name: '聚合业务员奖励统计',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:reward-stats:export', name: '导出奖励统计' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'deviceNo', name: '机具号' },
      { key: 'salesAccount', name: '所属业务员账号' },
      { key: 'salesPerson', name: '所属业务员姓名' },
      { key: 'salesType', name: '业务员类型' },
      { key: 'groupLeader', name: '所属组长姓名' },
      { key: 'battalionCommander', name: '所属营长姓名' },
      { key: 'teamName', name: '所属团队名称' },
      { key: 'opsCenter', name: '所属运营中心' },
      { key: 'rewardDate', name: '播报奖励日期' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'bizType', name: '业务类型' },
      { key: 'activationMethod', name: '激活方式' },
      { key: 'activationCount', name: '激活总数量' },
      { key: 'totalRewardAmount', name: '总奖励金额' },
    ],
  },
  {
    path: '/data-analysis/cashback-stats',
    name: '商户达标返现统计表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:cashback-stats:export', name: '导出达标返现统计' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'merchantAbbr', name: '商户简称' },
      { key: 'legalPhone', name: '法人手机号' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceNo', name: '机具号' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'salesAccount', name: '所属业务员账号' },
      { key: 'salesPerson', name: '所属业务员姓名' },
      { key: 'groupLeader', name: '所属组长姓名' },
      { key: 'battalionCommander', name: '所属营长姓名' },
      { key: 'regimentCommander', name: '所属团长姓名' },
      { key: 'teamName', name: '所属团队名称' },
      { key: 'monthlyTransactionAmount', name: '每月交易金额' },
      { key: 'monthlyReached', name: '每月是否达标' },
      { key: 'reachedCashbackStandard', name: '是否达到返现标准' },
      { key: 'appliedWithdrawal', name: '是否申请提现' },
    ],
  },

  // ─── 6. 运维管理 ───
  {
    path: '/ops/deposit/mode',
    name: '全局模式设置',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:mode:save', name: '保存全局模式配置' },
    ],
    fields: [
      { key: 'modeName', name: '模式名称' },
      { key: 'channel', name: '适用通道' },
      { key: 'depositAmount', name: '押金金额' },
      { key: 'profitRule', name: '分润规则' },
      { key: 'isEnabled', name: '启用状态' },
      { key: 'updatedAt', name: '最后更新时间' },
    ],
  },
  {
    path: '/ops/deposit/channel',
    name: '押金通道配置',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:channel:add', name: '新增通道' },
      { key: 'btn:ops:channel:edit', name: '编辑通道' },
      { key: 'btn:ops:channel:delete', name: '删除通道' },
    ],
    fields: [
      { key: 'inboundChannel', name: '入网通道' },
      { key: 'channelNo', name: '通道编号' },
      { key: 'channelName', name: '押金通道名称' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'wechatMerchantId', name: '微信商户号' },
      { key: 'updatedAt', name: '最后修改时间' },
      { key: 'operator', name: '操作人名称' },
    ],
  },
  {
    path: '/ops/deposit/merchant',
    name: '间连商户管理',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:merchant:add', name: '新增间连商户' },
      { key: 'btn:ops:merchant:export', name: '导出间连列表' },
      { key: 'btn:ops:merchant:edit', name: '编辑商户' },
      { key: 'btn:ops:merchant:delete', name: '删除商户' },
      { key: 'btn:ops:merchant:toggle-status', name: '启用/禁用商户' },
    ],
    fields: [
      { key: 'channel', name: '押金通道' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggId', name: '聚合商户号' },
      { key: 'thirdPartyId', name: '三方商户号' },
      { key: 'wxSubId', name: '微信子商户号' },
      { key: 'aliSubId', name: '支付宝子商户号' },
      { key: 'operator', name: '操作人' },
      { key: 'updatedAt', name: '更新时间' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/ops/deposit/unified',
    name: '统一商户配置',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:unified:save', name: '保存统一配置' },
      { key: 'btn:ops:unified:edit', name: '编辑配置' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'wechatMerchantId', name: '微信商户号' },
      { key: 'apiCertSerial', name: '证书序列号' },
      { key: 'wxPayPublicKeyId', name: '公钥ID' },
      { key: 'apiv3Key', name: 'APIv3密钥' },
    ],
  },
  {
    path: '/ops/deposit/order',
    name: '押金订单管理',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:deposit-order:refund', name: '押金订单退款' },
      { key: 'btn:ops:deposit-order:export', name: '导出押金订单' },
    ],
    fields: [
      { key: 'orderId', name: '押金订单号' },
      { key: 'merchantInfo', name: '真商信息' },
      { key: 'depositAmount', name: '押金金额' },
      { key: 'payStatus', name: '支付状态' },
    ],
  },
  {
    path: '/ops/product-archive',
    name: '产品档案',
    module: '运维管理',
    buttons: [
      { key: 'btn:product-archive:add', name: '新增产品档案' },
      { key: 'btn:product-archive:edit', name: '编辑产品档案' },
      { key: 'btn:product-archive:delete', name: '删除档案' },
      { key: 'btn:product-archive:download', name: '导出产品档案' },
    ],
    fields: [
      { key: 'productImage', name: '产品主图' },
      { key: 'productName', name: '产品名称' },
      { key: 'productCode', name: '产品编号' },
      { key: 'productModel', name: '产品型号' },
      { key: 'productBrand', name: '产品品牌' },
      { key: 'manufacturer', name: '厂家' },
      { key: 'productMode', name: '产品模式' },
      { key: 'productType', name: '产品类型' },
      { key: 'productStatus', name: '产品状态' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'operator', name: '操作人' },
      { key: 'operateTime', name: '操作时间' },
    ],
  },
  {
    path: '/ops/product-audit',
    name: '产品档案审核',
    module: '运维管理',
    buttons: [
      { key: 'btn:product-audit:approve', name: '审核通过' },
      { key: 'btn:product-audit:reject', name: '审核驳回' },
      { key: 'btn:product-audit:detail', name: '查看审核详情' },
    ],
    fields: [
      { key: 'auditNo', name: '审核记录编号' },
      { key: 'applyType', name: '申请操作类型' },
      { key: 'applicant', name: '申请人' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'productName', name: '产品名称' },
      { key: 'productType', name: '产品类型' },
      { key: 'productMode', name: '产品模式' },
      { key: 'manufacturer', name: '厂家' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
    ],
  },
  {
    path: '/qr-code/provider-auth',
    name: '服务商认证二维码',
    module: '运维管理',
    buttons: [
      { key: 'btn:qr:auth:generate', name: '生成二维码' },
      { key: 'btn:qr:auth:download', name: '下载二维码' },
    ],
    fields: [
      { key: 'providerName', name: '服务商名称' },
      { key: 'authType', name: '认证类型' },
      { key: 'qrStatus', name: '二维码有效状态' },
      { key: 'expireTime', name: '过期时间' },
    ],
  },
  {
    path: '/school',
    name: '商学院',
    module: '运维管理',
    buttons: [
      { key: 'btn:school:article:add', name: '发布课件' },
      { key: 'btn:school:article:edit', name: '编辑课件' },
      { key: 'btn:school:article:delete', name: '删除课件' },
    ],
    fields: [
      { key: 'courseTitle', name: '课件标题' },
      { key: 'category', name: '分类' },
      { key: 'author', name: '发布人' },
      { key: 'viewCount', name: '学习浏览量' },
      { key: 'createdAt', name: '发布时间' },
    ],
  },
  {
    path: '/credit-school',
    name: '信用学院',
    module: '运维管理',
    buttons: [
      { key: 'btn:credit:article:add', name: '发布信用资料' },
      { key: 'btn:credit:article:edit', name: '编辑资料' },
      { key: 'btn:credit:article:delete', name: '删除资料' },
    ],
    fields: [
      { key: 'courseTitle', name: '资料标题' },
      { key: 'category', name: '分类' },
      { key: 'author', name: '发布人' },
      { key: 'viewCount', name: '学习浏览量' },
      { key: 'createdAt', name: '发布时间' },
    ],
  },

  // ─── 7. 智慧经营管理 ───
  {
    path: '/app-device/list',
    name: '商品列表',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:commodity:add', name: '新增商品' },
      { key: 'btn:app-device:commodity:edit', name: '编辑商品' },
      { key: 'btn:app-device:commodity:toggle-status', name: '上架/下架商品' },
    ],
    fields: [
      { key: 'commodityImage', name: '商品主图' },
      { key: 'commodityName', name: '商品名称' },
      { key: 'commodityCode', name: '商品编号' },
      { key: 'commodityType', name: '商品类型' },
      { key: 'commodityStatus', name: '商品状态' },
      { key: 'guidePrice', name: '官方指导价' },
      { key: 'servicePeriod', name: '服务期限' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'createdAt', name: '创建时间' },
      { key: 'operator', name: '操作人' },
    ],
  },
  {
    path: '/app-device/software-market',
    name: '软件市场',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:market:detail', name: '查看详情' },
      { key: 'btn:app-device:market:subscribe', name: '订阅开通' },
    ],
    fields: [
      { key: 'softwareIcon', name: '软件图标' },
      { key: 'softwareName', name: '软件名称' },
      { key: 'softwareCategory', name: '软件分类' },
      { key: 'provider', name: '开发者/提供方' },
      { key: 'version', name: '版本号' },
      { key: 'status', name: '上架状态' },
      { key: 'subCount', name: '累计订阅数' },
      { key: 'updatedAt', name: '更新时间' },
    ],
  },
  {
    path: '/app-device/rewards',
    name: '智慧经营团队收益表',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:reward:export', name: '导出收益报表' },
    ],
    fields: [
      { key: 'rewardNo', name: '收益流水号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'salesPerson', name: '业务员姓名' },
      { key: 'teamName', name: '所属团队' },
      { key: 'commodityName', name: '商品名称' },
      { key: 'amount', name: '交易金额' },
      { key: 'rewardAmount', name: '团队收益金额' },
      { key: 'settleStatus', name: '结算状态' },
      { key: 'settleTime', name: '到账时间' },
    ],
  },
  {
    path: '/app-device/records',
    name: '智慧经营商品订单',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:order:detail', name: '查看订单详情' },
      { key: 'btn:app-device:order:export', name: '导出订单' },
      { key: 'btn:app-device:order:refund', name: '发起退款' },
    ],
    fields: [
      { key: 'orderNo', name: '订单编号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'commodityName', name: '商品名称' },
      { key: 'payAmount', name: '支付金额' },
      { key: 'payType', name: '支付方式' },
      { key: 'orderStatus', name: '订单状态' },
      { key: 'refundStatus', name: '退款状态' },
      { key: 'orderTime', name: '下单时间' },
    ],
  },

  // ─── 8. 库存管理 ───
  {
    path: '/inventory/software',
    name: '软件列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-soft:transfer', name: '批量划拨' },
      { key: 'btn:inv-soft:export', name: '导出数据' },
      { key: 'btn:inv-soft:import', name: '批量导入' },
      { key: 'btn:inv-soft:template', name: '下载模板' },
      { key: 'btn:inv-soft:single-transfer', name: '划拨' },
    ],
    fields: [
      { key: 'productCode', name: '产品编号' },
      { key: 'productName', name: '产品名称' },
      { key: 'useStatus', name: '使用状态' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '商户经营名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'orgMerchantNo', name: '机构商户号' },
      { key: 'salesPerson', name: '业务员信息' },
      { key: 'branchCompany', name: '归属分公司' },
      { key: 'operationCenter', name: '归属运营中心' },
      { key: 'teamName', name: '归属团队' },
    ],
  },
  {
    path: '/inventory/hardware',
    name: '硬件列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-hard:transfer', name: '批量划拨' },
      { key: 'btn:inv-hard:export', name: '导出数据' },
      { key: 'btn:inv-hard:import', name: '批量导入' },
      { key: 'btn:inv-hard:template', name: '下载模板' },
      { key: 'btn:inv-hard:single-transfer', name: '划拨' },
    ],
    fields: [
      { key: 'hardwareSn', name: '硬件SN' },
      { key: 'hardwareName', name: '硬件名称' },
      { key: 'useStatus', name: '使用状态' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '商户经营名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'salesPerson', name: '业务员信息' },
      { key: 'branchCompany', name: '归属分公司' },
      { key: 'operationCenter', name: '归属运营中心' },
      { key: 'teamName', name: '归属团队' },
    ],
  },
  {
    path: '/inventory/devices',
    name: '设备列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-dev:transfer', name: '批量划拨' },
      { key: 'btn:inv-dev:export', name: '导出设备数据' },
      { key: 'btn:inv-dev:import', name: '批量导入' },
      { key: 'btn:inv-dev:template', name: '下载模板' },
      { key: 'btn:inv-dev:single-transfer', name: '划拨' },
    ],
    fields: [
      { key: 'inboundDate', name: '入库日期' },
      { key: 'outboundDate', name: '出库日期' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'codeId', name: '码牌ID' },
      { key: 'operator', name: '操作人' },
      { key: 'teamName', name: '归属团队' },
      { key: 'battalionCommander', name: '归属营长' },
      { key: 'companyCommander', name: '归属连长' },
      { key: 'salesPerson', name: '归属业务员' },
      { key: 'salesAccount', name: '业务员账号' },
      { key: 'simCardNo', name: '流量卡卡号' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceStatus', name: '设备状态' },
      { key: 'activationStatus', name: '激活状态' },
      { key: 'deviceTag', name: '设备标记' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'deployAddress', name: '设备布放地址' },
      { key: 'remark', name: '备注' },
    ],
  },
  {
    path: '/inventory/device-transfer-records',
    name: '设备划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-rec:dev:export', name: '导出划拨记录' },
    ],
    fields: [
      { key: 'transferNo', name: '划拨单号' },
      { key: 'transferType', name: '划拨类型' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'snRange', name: '划拨 SN 号段范围' },
      { key: 'quantity', name: '划拨数量' },
      { key: 'receiver', name: '接收方' },
      { key: 'operator', name: '操作人' },
      { key: 'transferTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/software-transfer-records',
    name: '软件划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-rec:soft:export', name: '导出划拨记录' },
    ],
    fields: [
      { key: 'transferNo', name: '划拨单号' },
      { key: 'transferType', name: '划拨类型' },
      { key: 'softwareName', name: '软件名称' },
      { key: 'productCode', name: '产品编号' },
      { key: 'quantity', name: '划拨数量' },
      { key: 'receiver', name: '接收方' },
      { key: 'operator', name: '操作人' },
      { key: 'transferTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/hardware-transfer-records',
    name: '硬件划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-rec:hard:export', name: '导出划拨记录' },
    ],
    fields: [
      { key: 'transferNo', name: '划拨单号' },
      { key: 'transferType', name: '划拨类型' },
      { key: 'hardwareType', name: '硬件类型' },
      { key: 'snRange', name: '划拨 SN 号段范围' },
      { key: 'quantity', name: '划拨数量' },
      { key: 'receiver', name: '接收方' },
      { key: 'operator', name: '操作人' },
      { key: 'transferTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/device-bind-records',
    name: '设备绑定与解绑记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-bind:dev:export', name: '导出记录' },
    ],
    fields: [
      { key: 'recordNo', name: '记录流水号' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'actionType', name: '动作类型' },
      { key: 'operator', name: '操作人' },
      { key: 'operateTime', name: '操作时间' },
      { key: 'remark', name: '备注说明' },
    ],
  },
  {
    path: '/inventory/hardware-bind-records',
    name: '硬件绑定与解绑记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-bind:hard:export', name: '导出记录' },
    ],
    fields: [
      { key: 'recordNo', name: '记录流水号' },
      { key: 'hardwareSn', name: '硬件SN' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'actionType', name: '动作类型' },
      { key: 'operator', name: '操作人' },
      { key: 'operateTime', name: '操作时间' },
      { key: 'remark', name: '备注说明' },
    ],
  },
  {
    path: '/inventory/inbound-audit',
    name: '入库审核',
    module: '库存管理',
    buttons: [
      { key: 'btn:inbound:audit:approve', name: '审核通过' },
      { key: 'btn:inbound:audit:reject', name: '审核驳回' },
      { key: 'btn:inbound:audit:detail', name: '查看明细' },
      { key: 'btn:inbound:audit:export', name: '导出数据' },
    ],
    fields: [
      { key: 'inboundNo', name: '入库单号' },
      { key: 'productType', name: '产品类型' },
      { key: 'inboundDate', name: '入库日期' },
      { key: 'inboundQuantity', name: '入库数量' },
      { key: 'productName', name: '产品名称' },
      { key: 'productModel', name: '产品型号' },
      { key: 'inboundPerson', name: '入库人' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
    ],
  },
  {
    path: '/inventory/device-deposit-records',
    name: '支付设备押金记录表',
    module: '库存管理',
    buttons: [
      { key: 'btn:device-deposit:export', name: '导出押金记录' },
      { key: 'btn:device-deposit:refund', name: '退款申请' },
      { key: 'btn:device-deposit:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'duoxinbaoAccount', name: '哆鑫宝账号' },
      { key: 'duoxinbaoNickname', name: '哆鑫宝昵称' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'payChannel', name: '支付通道' },
      { key: 'thirdPartyOrderNo', name: '三方订单号' },
      { key: 'merchantOrderNo', name: '商户订单号' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'merchantPhone', name: '商户手机号' },
      { key: 'payMethod', name: '支付渠道' },
      { key: 'payTime', name: '支付时间' },
      { key: 'payAmount', name: '支付金额' },
      { key: 'payStatus', name: '支付状态' },
      { key: 'salesmanAccount', name: '所属鑫战友账号' },
      { key: 'salesmanName', name: '所属鑫战友名称' },
      { key: 'teamName', name: '所属团队' },
      { key: 'policyName', name: '所属政策' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'refundStatus', name: '退款状态' },
      { key: 'refundReason', name: '退款原因' },
      { key: 'refundMethod', name: '退款方式' },
    ],
  },

  // ─── 9. 经营服务 ───
  {
    path: '/business-service/amap-store',
    name: '高德扫街榜报名管理',
    module: '经营服务',
    buttons: [
      { key: 'btn:va:amap:export', name: '导出高德数据' },
      { key: 'btn:va:amap:detail', name: '查看详情' },
      { key: 'btn:va:amap:retry', name: '重新提报' },
      { key: 'btn:va:amap:bind', name: '绑定门店' },
    ],
    fields: [
      { key: 'id', name: '申请ID' },
      { key: 'applyDate', name: '申请日期' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'storeId', name: '高德门店ID' },
      { key: 'storeApplyStatus', name: '门店报名状态' },
      { key: 'salesperson', name: '所属业务员' },
      { key: 'salesTeam', name: '所属团队' },
    ],
  },
  {
    path: '/business-service/taobao-flowcoin',
    name: '淘宝闪购流量币报名管理',
    module: '经营服务',
    buttons: [
      { key: 'btn:va:tb:export', name: '导出淘宝闪购数据' },
      { key: 'btn:va:tb:detail', name: '查看详情' },
      { key: 'btn:va:tb:bind', name: '绑定门店' },
      { key: 'btn:va:tb:refresh', name: '刷新状态' },
    ],
    fields: [
      { key: 'id', name: '申请ID' },
      { key: 'applyDate', name: '申请日期' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'operatingName', name: '经营名称' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'storeId', name: '门店Id' },
      { key: 'address', name: '地区及详细地址' },
      { key: 'signupStatus', name: '报名状态' },
      { key: 'bindStatus', name: '门店绑定状态' },
      { key: 'salesperson', name: '所属业务员' },
      { key: 'salesTeam', name: '所属团队' },
    ],
  },

  // ─── 10. 增值服务 ───
  {
    path: '/value-added/products',
    name: '产品配置',
    module: '增值服务',
    buttons: [
      { key: 'btn:va:product:add', name: '添加产品' },
      { key: 'btn:va:product:edit', name: '编辑产品' },
      { key: 'btn:va:product:delete', name: '删除产品' },
    ],
    fields: [
      { key: 'productName', name: '产品名称' },
      { key: 'productType', name: '产品类型' },
      { key: 'description', name: '产品优势与说明' },
      { key: 'status', name: '配置状态' },
    ],
  },
  {
    path: '/value-added/applications',
    name: '用户申请信息',
    module: '增值服务',
    buttons: [
      { key: 'btn:va:app:export', name: '导出申请数据' },
      { key: 'btn:va:app:detail', name: '查看申请详情' },
      { key: 'btn:va:app:edit', name: '编辑状态' },
    ],
    fields: [
      { key: 'customerName', name: '客户姓名' },
      { key: 'customerPhone', name: '客户手机号' },
      { key: 'address', name: '地址' },
      { key: 'productType', name: '产品类型' },
      { key: 'productName', name: '产品名称' },
      { key: 'status', name: '办理状态' },
      { key: 'applyDate', name: '申请日期' },
      { key: 'updateDate', name: '更新日期' },
      { key: 'salesperson', name: '所属业务员' },
      { key: 'team', name: '所属团队' },
    ],
  },
  {
    path: '/value-added/agent-applications',
    name: '代运营申请信息',
    module: '增值服务',
    buttons: [
      { key: 'btn:va:agent:export', name: '导出代运营申请' },
      { key: 'btn:va:agent:detail', name: '查看详情' },
      { key: 'btn:va:agent:edit', name: '处理申请' },
    ],
    fields: [
      { key: 'id', name: '编号' },
      { key: 'applyDate', name: '申请日期' },
      { key: 'merchantInfo', name: '商户信息' },
      { key: 'legalInfo', name: '法人信息' },
      { key: 'region', name: '所属区域' },
      { key: 'deliveryPlatform', name: '外卖平台' },
      { key: 'businessType', name: '办理业务' },
      { key: 'salesperson', name: '业务员' },
      { key: 'team', name: '所属团队' },
    ],
  },
  {
    path: '/value-added/ads',
    name: '广告管理',
    module: '增值服务',
    buttons: [
      { key: 'btn:va:ads:add', name: '新增广告位' },
      { key: 'btn:va:ads:edit', name: '编辑广告' },
      { key: 'btn:va:ads:delete', name: '删除广告' },
    ],
    fields: [
      { key: 'adName', name: '广告名称' },
      { key: 'position', name: '广告展示位' },
      { key: 'status', name: '投放状态' },
      { key: 'updatedAt', name: '更新时间' },
    ],
  },
  {
    path: '/value-added/zy-loan-intent',
    name: '中原收单贷客户意向表',
    module: '增值服务',
    buttons: [
      { key: 'btn:zy-loan:detail', name: '查看详情' },
      { key: 'btn:zy-loan:status', name: '更新状态' },
      { key: 'btn:zy-loan:import', name: '批量导入' },
      { key: 'btn:zy-loan:export', name: '导出数据' },
      { key: 'btn:zy-loan:template', name: '下载模板' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'region', name: '所属区域' },
      { key: 'businessAddress', name: '经营地址' },
      { key: 'legalPersonName', name: '法人姓名' },
      { key: 'legalPersonPhone', name: '法人联系方式' },
      { key: 'settlementPersonName', name: '结算人姓名' },
      { key: 'settlementPersonPhone', name: '结算人联系方式' },
      { key: 'applyDate', name: '申请日期' },
      { key: 'salespersonName', name: '所属业务员' },
      { key: 'branchCompany', name: '所属分公司' },
      { key: 'operationCenter', name: '所属运营中心' },
      { key: 'groupName', name: '所属集团' },
      { key: 'status', name: '办理状态' },
      { key: 'remark', name: '备注' },
      { key: 'actions', name: '操作' },
    ],
  },

  // ─── 10. 财务管理 ───
  {
    path: '/finance/refund-service',
    name: '押金退款审核',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:service-refund:approve', name: '审核通过' },
      { key: 'btn:finance:service-refund:reject', name: '审核驳回' },
      { key: 'btn:finance:service-refund:download', name: '导出记录' },
      { key: 'btn:finance:service-refund:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'refundNo', name: '退款流水编号' },
      { key: 'merchantInfo', name: '商户信息' },
      { key: 'deviceName', name: '退款设备名称' },
      { key: 'amount', name: '申请退款金额' },
      { key: 'refundType', name: '退款方式' },
      { key: 'applicant', name: '申请人/时间' },
      { key: 'teamName', name: '所属团队' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'refundStatus', name: '退款状态' },
    ],
  },
  {
    path: '/finance/refund-app',
    name: '智慧经营退款',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:app-refund:approve', name: '审核通过' },
      { key: 'btn:finance:app-refund:reject', name: '审核驳回' },
      { key: 'btn:finance:app-refund:download', name: '导出记录' },
      { key: 'btn:finance:app-refund:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'refundNo', name: '退款流水编号' },
      { key: 'merchantInfo', name: '商户信息' },
      { key: 'commodityName', name: '商品名称' },
      { key: 'amount', name: '申请退款金额' },
      { key: 'refundType', name: '退款方式' },
      { key: 'applicant', name: '申请人/时间' },
      { key: 'teamName', name: '所属团队' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'refundStatus', name: '退款状态' },
    ],
  },
  {
    path: '/finance/product-invoice',
    name: '商品发票管理',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:invoice:issue', name: '开具发票' },
      { key: 'btn:finance:invoice:download', name: '下载发票' },
      { key: 'btn:finance:invoice:export', name: '导出开票记录' },
      { key: 'btn:finance:invoice:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'invoiceNo', name: '发票申请编号' },
      { key: 'commodityInfo', name: '商品信息' },
      { key: 'merchantInfo', name: '商户信息' },
      { key: 'salesPerson', name: '业务员信息' },
      { key: 'teamInfo', name: '团队信息' },
      { key: 'applicant', name: '申请人' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'invoiceTitleAmount', name: '开票抬头与金额' },
      { key: 'invoiceStatus', name: '开票状态' },
      { key: 'issuedInfo', name: '开票时间 / 操作人' },
    ],
  },
  {
    path: '/finance/aggregate-reward',
    name: '聚合业务奖励发放',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:reward:grant', name: '发放奖励' },
      { key: 'btn:finance:reward:export', name: '导出奖励明细' },
      { key: 'btn:finance:reward:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'openTime', name: '设备开通时间' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'salesAccount', name: '所属业务员账号' },
      { key: 'salesPerson', name: '所属业务员姓名' },
      { key: 'salesLevel', name: '业务员级别' },
      { key: 'companyCommander', name: '所属连长姓名' },
      { key: 'battalionCommander', name: '所属营长姓名' },
      { key: 'regimentCommander', name: '所属团长姓名' },
      { key: 'teamName', name: '所属团队名称' },
      { key: 'policy', name: '所属政策' },
      { key: 'latestRewardDate', name: '最新奖励日期' },
      { key: 'latestRewardTime', name: '最新奖励时间' },
      { key: 'bizType', name: '业务类型' },
      { key: 'isTouchActive', name: '是否碰激活' },
      { key: 'touchActiveTime', name: '碰激活时间' },
      { key: 'totalRewardAmount', name: '总奖励金额' },
    ],
  },
  {
    path: '/finance/aggregate-withdraw-audit',
    name: '聚合商户提现审核表',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:withdraw:approve', name: '审核通过' },
      { key: 'btn:finance:withdraw:reject', name: '审核拒绝' },
      { key: 'btn:finance:withdraw:batch-approve', name: '批量通过' },
      { key: 'btn:finance:withdraw:export', name: '导出提现报表' },
      { key: 'btn:finance:withdraw:detail', name: '查看明细' },
    ],
    fields: [
      { key: 'teamName', name: '所属团队' },
      { key: 'salesPerson', name: '所属业务员' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'openTime', name: '设备开通时间' },
      { key: 'withdrawAmount', name: '提现金额' },
      { key: 'withdrawPerson', name: '提现人姓名' },
      { key: 'cardNo', name: '提现卡卡号' },
      { key: 'bankName', name: '提现卡银行' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'status', name: '提现状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
      { key: 'remark', name: '备注' },
    ],
  },
  {
    path: '/finance/team-advance',
    name: '团队垫付',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:team-advance:export', name: '导出团队垫付报表' },
      { key: 'btn:finance:team-advance:detail', name: '查看垫付凭证' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'advancePerson', name: '垫付人' },
      { key: 'advanceTeamName', name: '垫付团队' },
      { key: 'payeeName', name: '收款户名' },
      { key: 'bankCard', name: '银行卡' },
      { key: 'bankName', name: '开户行' },
      { key: 'advanceAmount', name: '垫付金额' },
      { key: 'transferAmount', name: '转账金额' },
      { key: 'advanceTime', name: '垫付时间' },
      { key: 'transferTime', name: '转账时间' },
      { key: 'voucher', name: '垫付凭证' },
      { key: 'teamName', name: '所属团队' },
      { key: 'auditStatus', name: '审核状态' },
    ],
  },

  // ─── 11. 通道管理 ───
  {
    path: '/channel',
    name: '通道管理',
    module: '通道管理',
    buttons: [
      { key: 'btn:channel:add', name: '新增通道' },
      { key: 'btn:channel:edit', name: '编辑通道' },
      { key: 'btn:channel:delete', name: '删除通道' },
    ],
    fields: [
      { key: 'channelName', name: '通道名称' },
      { key: 'channelCode', name: '通道编码' },
      { key: 'status', name: '通道状态' },
      { key: 'updatedAt', name: '更新时间' },
    ],
  },

  // ─── 12. 风控管理 ───
  {
    path: '/risk/fence',
    name: '电子围栏配置',
    module: '风控管理',
    buttons: [
      { key: 'btn:risk:fence:add', name: '新增围栏规则' },
      { key: 'btn:risk:fence:edit', name: '编辑规则' },
      { key: 'btn:risk:fence:delete', name: '删除规则' },
      { key: 'btn:risk:fence:toggle', name: '启用/禁用' },
    ],
    fields: [
      { key: 'fenceType', name: '类型' },
      { key: 'radius', name: '围栏距离(KM)' },
      { key: 'updatedAt', name: '更新时间' },
      { key: 'operatorAccount', name: '操作账号' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/risk/interception',
    name: '交易拦截记录',
    module: '风控管理',
    buttons: [
      { key: 'btn:risk:intercept:release', name: '解除拦截' },
      { key: 'btn:risk:intercept:export', name: '导出拦截记录' },
    ],
    fields: [
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'actualAddress', name: '实际地址' },
      { key: 'consumerId', name: '消费者ID' },
      { key: 'consumerIp', name: '消费者IP' },
      { key: 'consumerRegion', name: '消费者地区' },
      { key: 'payType', name: '支付方式' },
      { key: 'payAmount', name: '支付金额' },
      { key: 'interceptReason', name: '拦截原因' },
      { key: 'interceptTime', name: '拦截时间' },
    ],
  },
  {
    path: '/risk/anomaly',
    name: '地址异常记录',
    module: '风控管理',
    buttons: [
      { key: 'btn:risk:anomaly:export', name: '导出异常记录' },
      { key: 'btn:risk:anomaly:handle', name: '处理告警' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'region', name: '商户所属区域' },
      { key: 'address', name: '商户地址' },
      { key: 'anomalyReason', name: '异常原因' },
      { key: 'recordTime', name: '记录时间' },
    ],
  },
  {
    path: '/risk/device',
    name: '设备拦截记录',
    module: '风控管理',
    buttons: [
      { key: 'btn:risk:device:export', name: '导出设备拦截' },
    ],
    fields: [
      { key: 'aggregatedMerchantId', name: '聚合商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'geoAddress', name: '经纬度地址' },
      { key: 'region', name: '所属区域' },
      { key: 'actualAddress', name: '实际地址' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'deviceSn', name: '设备SN' },
      { key: 'deviceGeo', name: '设备经纬度' },
      { key: 'deviceAddress', name: '设备地址' },
      { key: 'interceptType', name: '拦截类型' },
      { key: 'interceptReason', name: '拦截原因' },
      { key: 'interceptTime', name: '拦截时间' },
    ],
  },

  // ─── 13. 内容投放管理 ───
  {
    path: '/content-delivery/banner',
    name: 'banner管理',
    module: '内容投放管理',
    buttons: [
      { key: 'btn:banner:add', name: '新增Banner' },
      { key: 'btn:banner:edit', name: '编辑Banner' },
      { key: 'btn:banner:delete', name: '删除Banner' },
      { key: 'btn:banner:toggle', name: '上下线' },
    ],
    fields: [
      { key: 'title', name: 'Banner标题' },
      { key: 'position', name: '展示位置' },
      { key: 'linkUrl', name: '跳转链接' },
      { key: 'sortOrder', name: '权重排序' },
      { key: 'status', name: '展示状态' },
      { key: 'expireTime', name: '有效截至时间' },
    ],
  },

  // ─── 14. 系统管理 ───
  {
    path: '/system/menu',
    name: '菜单管理',
    module: '系统管理',
    buttons: [
      { key: 'btn:system:menu:toggle-vis', name: '切换菜单显隐' },
      { key: 'btn:system:menu:order-move', name: '调整菜单同级顺序' },
      { key: 'btn:system:menu:reset-order', name: '重置默认菜单排序' },
    ],
    fields: [
      { key: 'name', name: '菜单 / 按钮名称' },
      { key: 'path', name: '路由 / 权限标识' },
      { key: 'type', name: '类型' },
      { key: 'order', name: '同级顺序调整（限同上级域内）' },
      { key: 'status', name: '显示/开启状态' },
    ],
  },
  {
    path: '/system/role',
    name: '角色配置',
    module: '系统管理',
    buttons: [
      { key: 'btn:system:role:add', name: '新增角色' },
      { key: 'btn:system:role:edit', name: '编辑角色' },
      { key: 'btn:system:role:permission-config', name: '配置权限' },
      { key: 'btn:system:role:bind-users', name: '关联用户' },
      { key: 'btn:system:role:delete', name: '删除角色' },
    ],
    fields: [
      { key: 'roleName', name: '角色名称' },
      { key: 'userCount', name: '关联用户数' },
      { key: 'createdAt', name: '创建时间' },
      { key: 'updatedAt', name: '操作时间' },
      { key: 'operator', name: '操作人' },
      { key: 'remark', name: '备注' },
    ],
  },
  {
    path: '/system/user',
    name: '用户管理',
    module: '系统管理',
    buttons: [
      { key: 'btn:system:user:batch-add', name: '批量新增' },
      { key: 'btn:system:user:add', name: '新增员工' },
      { key: 'btn:system:user:export', name: '导出用户数据' },
      { key: 'btn:system:user:edit', name: '编辑员工' },
      { key: 'btn:system:user:toggle-status', name: '禁用/启用员工' },
      { key: 'btn:system:user:view-perm', name: '权限查看' },
      { key: 'btn:system:user:delete', name: '删除员工' },
    ],
    fields: [
      { key: 'account', name: '登录账号' },
      { key: 'name', name: '姓名' },
      { key: 'phone', name: '手机号' },
      { key: 'roles', name: '绑定角色' },
      { key: 'status', name: '状态' },
      { key: 'createdAt', name: '创建时间' },
      { key: 'updatedAt', name: '操作时间' },
      { key: 'operator', name: '操作人' },
    ],
  },
  {
    path: '/system/deposit-refund-setting',
    name: '押金退款设置',
    module: '系统管理',
    buttons: [
      { key: 'btn:system:deposit-refund-setting:save', name: '保存设置' },
      { key: 'btn:system:deposit-refund-setting:reset', name: '恢复默认设置' },
    ],
    fields: [
      { key: 'refundType', name: '退款类型' },
      { key: 'manualAudit', name: '是否人工审核' },
      { key: 'auditRoles', name: '审核角色' },
      { key: 'updatedAt', name: '最近保存时间' },
      { key: 'operator', name: '操作人' },
    ],
  },
];

/**
 * 提取全系统所有菜单路径列表（包含所有层级）
 */
export function getAllSystemMenuPaths(): string[] {
  const paths: string[] = [];
  function traverse(items: MenuItem[]) {
    for (const item of items) {
      paths.push(item.path);
      if (item.children && item.children.length > 0) {
        traverse(item.children);
      }
    }
  }
  traverse(menuItems);
  return paths;
}

/**
 * 提取全系统所有功能按钮 key 列表
 */
export function getAllSystemButtonKeys(): string[] {
  const keys: string[] = [];
  for (const page of PAGE_PERMISSION_CONFIGS) {
    for (const btn of page.buttons) {
      keys.push(btn.key);
    }
  }
  return keys;
}

/**
 * 提取全系统所有页面字段列表映射
 */
export function getAllSystemFieldsMap(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const page of PAGE_PERMISSION_CONFIGS) {
    map[page.path] = page.fields.map((f) => f.key);
  }
  return map;
}

export interface UnifiedMenuPermissionItem {
  path: string;
  name: string;
  icon?: any;
  buttons: ButtonPermission[];
  fields: FieldPermission[];
  children?: UnifiedMenuPermissionItem[];
}

export interface UnifiedModulePermission {
  moduleName: string;
  modulePath: string;
  icon?: any;
  items: UnifiedMenuPermissionItem[];
}

/**
 * 获取全系统一体化三合一权限模块结构（按一级业务模块 -> 页面菜单 -> 操作按钮与数据字段聚合）
 */
export function getUnifiedPermissionModules(): UnifiedModulePermission[] {
  const configMap = new Map<string, PagePermissionConfig>();
  PAGE_PERMISSION_CONFIGS.forEach((cfg) => {
    configMap.set(cfg.path, cfg);
  });

  const modules: UnifiedModulePermission[] = [];

  menuItems.forEach((mod) => {
    if (mod.path === '/') {
      const pageCfg = configMap.get('/');
      modules.push({
        moduleName: '首页工作台',
        modulePath: '/',
        icon: mod.icon,
        items: [
          {
            path: '/',
            name: '首页工作台',
            icon: mod.icon,
            buttons: pageCfg ? pageCfg.buttons : [],
            fields: pageCfg ? pageCfg.fields : [],
          },
        ],
      });
      return;
    }

    const items: UnifiedMenuPermissionItem[] = [];

    if (mod.children && mod.children.length > 0) {
      mod.children.forEach((child) => {
        if (child.children && child.children.length > 0) {
          child.children.forEach((grandChild) => {
            const pageCfg = configMap.get(grandChild.path);
            items.push({
              path: grandChild.path,
              name: `${child.name} - ${grandChild.name}`,
              icon: grandChild.icon || child.icon || mod.icon,
              buttons: pageCfg ? pageCfg.buttons : [],
              fields: pageCfg ? pageCfg.fields : [],
            });
          });
        } else {
          const pageCfg = configMap.get(child.path);
          items.push({
            path: child.path,
            name: child.name,
            icon: child.icon || mod.icon,
            buttons: pageCfg ? pageCfg.buttons : [],
            fields: pageCfg ? pageCfg.fields : [],
          });
        }
      });
    } else {
      const pageCfg = configMap.get(mod.path);
      items.push({
        path: mod.path,
        name: mod.name,
        icon: mod.icon,
        buttons: pageCfg ? pageCfg.buttons : [],
        fields: pageCfg ? pageCfg.fields : [],
      });
    }

    modules.push({
      moduleName: mod.name,
      modulePath: mod.path,
      icon: mod.icon,
      items,
    });
  });

  return modules;
}
