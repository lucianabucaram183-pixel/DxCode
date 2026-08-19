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
 * 全系统页面级功能按钮与数据字段权限声明注册表
 * （注意：已严格排除【查询】和【重置】按钮）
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
      { key: 'btn:team:delete', name: '删除团队' },
      { key: 'btn:team:export', name: '导出团队数据' },
      { key: 'btn:team:member-adjust', name: '成员调配' },
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'leaderName', name: '负责人姓名' },
      { key: 'leaderPhone', name: '负责人手机号' },
      { key: 'company', name: '归属分公司' },
      { key: 'operationCenter', name: '归属运营中心' },
      { key: 'memberCount', name: '团队成员数' },
      { key: 'createdAt', name: '创建时间' },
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
      { key: 'operator', name: '操作人' },
      { key: 'targetMember', name: '目标成员' },
      { key: 'actionType', name: '操作类型' },
      { key: 'content', name: '变更详情' },
      { key: 'ipAddress', name: '操作IP' },
      { key: 'operateTime', name: '操作时间' },
    ],
  },

  // ─── 2. 政策管理 ───
  {
    path: '/bank-activity',
    name: '银行活动管理',
    module: '政策管理',
    buttons: [
      { key: 'btn:bank:add', name: '新增活动' },
      { key: 'btn:bank:edit', name: '编辑活动' },
      { key: 'btn:bank:toggle-status', name: '上架/下线活动' },
      { key: 'btn:bank:export', name: '导出活动列表' },
    ],
    fields: [
      { key: 'activityName', name: '活动名称' },
      { key: 'bankName', name: '合作银行' },
      { key: 'rateSubsidy', name: '补贴费率' },
      { key: 'period', name: '活动周期' },
      { key: 'status', name: '活动状态' },
      { key: 'createdAt', name: '创建时间' },
    ],
  },

  // ─── 3. 审核管理 ───
  {
    path: '/merchant/initial-review',
    name: '商户初审',
    module: '审核管理',
    buttons: [
      { key: 'btn:audit:initial:approve', name: '审核通过' },
      { key: 'btn:audit:initial:reject', name: '审核驳回' },
      { key: 'btn:audit:initial:detail', name: '查看初审详情' },
      { key: 'btn:audit:initial:export', name: '导出初审列表' },
    ],
    fields: [
      { key: 'applyId', name: '申请单号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'legalPerson', name: '法人姓名' },
      { key: 'idCard', name: '法人身份证' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
    ],
  },
  {
    path: '/merchant/review-records',
    name: '审核记录',
    module: '审核管理',
    buttons: [
      { key: 'btn:audit:record:detail', name: '查看记录详情' },
      { key: 'btn:audit:record:export', name: '导出审核记录' },
    ],
    fields: [
      { key: 'recordId', name: '审核流水号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'reviewType', name: '审核类型' },
      { key: 'result', name: '审核结论' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核完成时间' },
      { key: 'rejectReason', name: '驳回说明' },
    ],
  },
  {
    path: '/merchant/info-change-review',
    name: '商户资料变更审核',
    module: '审核管理',
    buttons: [
      { key: 'btn:audit:change:approve', name: '通过变更' },
      { key: 'btn:audit:change:reject', name: '驳回变更' },
      { key: 'btn:audit:change:detail', name: '查看变更对比' },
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

  // ─── 4. 商户管理 ───
  {
    path: '/merchant/list',
    name: '商户列表',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:import', name: '导入三方商户信息' },
      { key: 'btn:merchant:export', name: '导出商户数据' },
      { key: 'btn:merchant:batch-audit-status', name: '批量修改审核状态' },
      { key: 'btn:merchant:detail', name: '查看商户详情' },
      { key: 'btn:merchant:change', name: '商户信息变更' },
      { key: 'btn:merchant:re-apply', name: '重新进件' },
      { key: 'btn:merchant:bind-wechat', name: '微信推送绑定' },
      { key: 'btn:merchant:toggle-transaction', name: '关停/开启交易' },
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
      { key: 'btn:merchant:audit-d0', name: '审核D0交易' },
      { key: 'btn:merchant:update-third-party-info', name: '更新三方资料' },
      { key: 'btn:merchant:bind-terminal', name: '发起终端绑定' },
      { key: 'btn:merchant:sync-terminal-status', name: '同步终端状态' },
      { key: 'btn:merchant:unbind-terminal', name: '发起终端解绑' },
      { key: 'btn:merchant:update-third-party-sub-mchid', name: '更新三方子商户号' },
      { key: 'btn:merchant:refresh-location', name: '刷新经纬度' },
    ],
    fields: [
      { key: 'id', name: '商户ID' },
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
      { key: 'channel', name: '所属通道' },
      { key: 'settlementType', name: '结算类型' },
      { key: 'd0ApplySource', name: 'D0结算申请来源' },
      { key: 'd0ChangeStatus', name: 'D0结算变更状态' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'thirdPartyMerchantId', name: '三方商户号' },
      { key: 'transactionStatus', name: '交易状态' },
      { key: 'merchantStatus', name: '商户状态' },
      { key: 'onboardingTime', name: '入网时间' },
      { key: 'wechatPush', name: '微信推送' },
    ],
  },
  {
    path: '/merchant/status-update-records',
    name: '商户操作记录',
    module: '商户管理',
    buttons: [
      { key: 'btn:merchant:log:export', name: '导出操作记录' },
    ],
    fields: [
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'optType', name: '变更操作' },
      { key: 'beforeVal', name: '变更前状态' },
      { key: 'afterVal', name: '变更后状态' },
      { key: 'operator', name: '经办人' },
      { key: 'operateTime', name: '操作时间' },
    ],
  },
  {
    path: '/merchant/clear-records',
    name: '清除商户记录',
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
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'salesman', name: '业务员' },
      { key: 'todayCount', name: '今日入网数' },
      { key: 'monthCount', name: '当月入网数' },
      { key: 'totalCount', name: '累计入网总数' },
    ],
  },
  {
    path: '/data-analysis/locked-customer',
    name: '锁客数据统计表',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:locked:export', name: '导出锁客报表' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'customerCount', name: '锁客总人数' },
      { key: 'activeCustomerCount', name: '活跃锁客数' },
      { key: 'conversionRate', name: '复购转化率' },
      { key: 'totalReward', name: '锁客累计收益' },
    ],
  },
  {
    path: '/data-analysis/device-activation',
    name: '团队设备激活数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:dev-act:export', name: '导出激活报表' },
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'deviceModel', name: '设备型号' },
      { key: 'allocatedCount', name: '已划拨台数' },
      { key: 'activatedCount', name: '已激活台数' },
      { key: 'activationRate', name: '激活率' },
    ],
  },
  {
    path: '/data-analysis/device-achievement',
    name: '团队设备达标数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:dev-achieve:export', name: '导出达标报表' },
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'targetCount', name: '考核指标(台)' },
      { key: 'achievedCount', name: '实际达标(台)' },
      { key: 'achievementRate', name: '达标完成率' },
      { key: 'bonusAmount', name: '达标奖励金额' },
    ],
  },
  {
    path: '/data-analysis/deposit-cashback',
    name: '商户设备押金返现数据',
    module: '数据分析',
    buttons: [
      { key: 'btn:analysis:cashback:export', name: '导出返现报表' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'depositAmount', name: '押金总额' },
      { key: 'cashbackAmount', name: '已返还金额' },
      { key: 'remainingDeposit', name: '待返还押金' },
      { key: 'status', name: '返现状态' },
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
      { key: 'isEnabled', name: '启用状态' },
      { key: 'ruleConfig', name: '规则配置' },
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
      { key: 'channelName', name: '通道名称' },
      { key: 'channelCode', name: '通道编码' },
      { key: 'rate', name: '手续费率' },
      { key: 'status', name: '运行状态' },
    ],
  },
  {
    path: '/ops/deposit/merchant',
    name: '间连商户管理',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:merchant:add', name: '新增间连商户' },
      { key: 'btn:ops:merchant:export', name: '导出间连列表' },
    ],
    fields: [
      { key: 'merchantNo', name: '间连商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'channelName', name: '绑定通道' },
      { key: 'status', name: '商户状态' },
    ],
  },
  {
    path: '/ops/deposit/unified',
    name: '统一商户配置',
    module: '运维管理',
    buttons: [
      { key: 'btn:ops:unified:save', name: '保存统一配置' },
    ],
    fields: [
      { key: 'configKey', name: '配置键' },
      { key: 'configValue', name: '配置值' },
      { key: 'remark', name: '备注说明' },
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
      { key: 'productCode', name: '产品编码' },
      { key: 'productName', name: '产品名称' },
      { key: 'productType', name: '产品分类' },
      { key: 'productModel', name: '产品型号' },
      { key: 'guidePrice', name: '官方指导价' },
      { key: 'auditStatus', name: '审核状态' },
      { key: 'operator', name: '操作人' },
    ],
  },
  {
    path: '/ops/product-audit',
    name: '产品档案审核',
    module: '运维管理',
    buttons: [
      { key: 'btn:product-audit:approve', name: '审核通过' },
      { key: 'btn:product-audit:reject', name: '审核驳回' },
      { key: 'btn:product-audit:download', name: '导出档案审核记录' },
    ],
    fields: [
      { key: 'applyNo', name: '申请单号' },
      { key: 'productName', name: '产品名称' },
      { key: 'submitter', name: '申请人' },
      { key: 'submitTime', name: '提交时间' },
      { key: 'status', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
    ],
  },
  {
    path: '/equipment',
    name: '设备管理',
    module: '运维管理',
    buttons: [
      { key: 'btn:equipment:add', name: '新增设备' },
      { key: 'btn:equipment:import', name: '批量导入设备' },
      { key: 'btn:equipment:export', name: '导出设备清单' },
    ],
    fields: [
      { key: 'sn', name: '设备SN' },
      { key: 'type', name: '设备类型' },
      { key: 'model', name: '型号' },
      { key: 'simCard', name: '流量卡号' },
      { key: 'merchantName', name: '绑定商户' },
      { key: 'status', name: '使用状态' },
    ],
  },
  {
    path: '/qr-code/provider-auth',
    name: '服务商认证二维码',
    module: '运维管理',
    buttons: [
      { key: 'btn:qrcode:generate', name: '生成新认证码' },
      { key: 'btn:qrcode:export', name: '批量下载二维码' },
    ],
    fields: [
      { key: 'codeId', name: '二维码编号' },
      { key: 'providerName', name: '服务商名称' },
      { key: 'validDate', name: '有效期' },
      { key: 'scanCount', name: '扫码次数' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/school',
    name: '商学院',
    module: '运维管理',
    buttons: [
      { key: 'btn:school:add', name: '发布新课程' },
      { key: 'btn:school:edit', name: '编辑课程' },
      { key: 'btn:school:delete', name: '删除课程' },
    ],
    fields: [
      { key: 'courseTitle', name: '课程标题' },
      { key: 'instructor', name: '讲师姓名' },
      { key: 'courseCategory', name: '分类' },
      { key: 'viewCount', name: '学习人数' },
      { key: 'publishTime', name: '发布时间' },
    ],
  },
  {
    path: '/credit-school',
    name: '信用学院',
    module: '运维管理',
    buttons: [
      { key: 'btn:credit-school:add', name: '发布信用资料' },
      { key: 'btn:credit-school:delete', name: '删除资料' },
    ],
    fields: [
      { key: 'docTitle', name: '文档标题' },
      { key: 'category', name: '资料类型' },
      { key: 'downloadCount', name: '下载量' },
      { key: 'createdAt', name: '上传时间' },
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
      { key: 'btn:app-device:commodity:delete', name: '删除商品' },
    ],
    fields: [
      { key: 'commodityNo', name: '商品编码' },
      { key: 'commodityName', name: '商品名称' },
      { key: 'price', name: '售价(元)' },
      { key: 'stock', name: '库存余量' },
      { key: 'sales', name: '总销量' },
      { key: 'status', name: '状态' },
      { key: 'createTime', name: '创建时间' },
    ],
  },
  {
    path: '/app-device/software-market',
    name: '软件市场',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:software:add', name: '上架新应用' },
      { key: 'btn:software:edit', name: '编辑应用' },
      { key: 'btn:software:toggle', name: '下架应用' },
    ],
    fields: [
      { key: 'appName', name: '应用名称' },
      { key: 'appCategory', name: '应用分类' },
      { key: 'version', name: '当前版本' },
      { key: 'developer', name: '开发主体' },
      { key: 'installCount', name: '已安装量' },
    ],
  },
  {
    path: '/app-device/rewards',
    name: '智慧经营团队收益表',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:rewards:export', name: '导出收益统计' },
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'salesman', name: '业务员' },
      { key: 'orderCount', name: '出单总量' },
      { key: 'totalSalesAmount', name: '销售总额' },
      { key: 'commissionAmount', name: '累计分润收益' },
      { key: 'settleStatus', name: '结算状态' },
    ],
  },
  {
    path: '/app-device/records',
    name: '智慧经营商品订单',
    module: '智慧经营管理',
    buttons: [
      { key: 'btn:app-device:order:detail', name: '查看订单详情' },
      { key: 'btn:app-device:order:refund-apply', name: '退款申请' },
      { key: 'btn:app-device:order:refund-retry', name: '再次退款' },
      { key: 'btn:app-device:order:export', name: '导出商品订单' },
    ],
    fields: [
      { key: 'orderId', name: '商品订单号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'salesmanAccount', name: '业务员账号' },
      { key: 'amount', name: '支付金额' },
      { key: 'refundedAmount', name: '退款金额' },
      { key: 'refundableAmount', name: '可退金额' },
      { key: 'payTime', name: '支付时间' },
      { key: 'invoiceStatus', name: '开票状态' },
    ],
  },

  // ─── 8. 库存管理 ───
  {
    path: '/inventory/software',
    name: '软件列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-soft:transfer', name: '批量划拨' },
      { key: 'btn:inv-soft:import', name: '导入软件库存' },
      { key: 'btn:inv-soft:export', name: '导出软件列表' },
      { key: 'btn:inv-soft:detail', name: '查看详情' },
    ],
    fields: [
      { key: 'softCode', name: '软件编号' },
      { key: 'softName', name: '软件名称' },
      { key: 'version', name: '版本' },
      { key: 'authTeam', name: '归属团队' },
      { key: 'useStatus', name: '使用状态' },
      { key: 'inboundTime', name: '入库时间' },
    ],
  },
  {
    path: '/inventory/hardware',
    name: '硬件列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-hard:transfer', name: '批量划拨' },
      { key: 'btn:inv-hard:import', name: '导入硬件库存' },
      { key: 'btn:inv-hard:export', name: '导出硬件列表' },
      { key: 'btn:inv-hard:detail', name: '查看硬件详情' },
    ],
    fields: [
      { key: 'hardwareSn', name: '硬件SN' },
      { key: 'hardwareName', name: '硬件名称' },
      { key: 'usageStatus', name: '使用状态' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'bizName', name: '商户经营名称' },
      { key: 'merchantNo', name: '聚合商户号' },
      { key: 'salesman', name: '业务员信息' },
      { key: 'company', name: '归属分公司' },
      { key: 'operationCenter', name: '归属运营中心' },
      { key: 'team', name: '归属团队' },
    ],
  },
  {
    path: '/inventory/devices',
    name: '设备列表',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv-dev:transfer', name: '批量划拨' },
      { key: 'btn:inv-dev:import', name: '导入设备库存' },
      { key: 'btn:inv-dev:export', name: '导出设备列表' },
      { key: 'btn:inv-dev:bind', name: '设备绑定' },
      { key: 'btn:inv-dev:unbind', name: '设备解绑' },
    ],
    fields: [
      { key: 'deviceSn', name: '设备SN' },
      { key: 'deviceName', name: '设备名称' },
      { key: 'deviceType', name: '设备类型' },
      { key: 'simCardNo', name: '流量卡号' },
      { key: 'codeCardId', name: '码牌Id' },
      { key: 'usageStatus', name: '使用状态' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'salesman', name: '业务员' },
      { key: 'team', name: '归属团队' },
    ],
  },
  {
    path: '/inventory/device-transfer-records',
    name: '设备划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv:dev-trf:export', name: '导出划拨记录' },
      { key: 'btn:inv:dev-trf:detail', name: '查看明细' },
    ],
    fields: [
      { key: 'batchNo', name: '划拨批次号' },
      { key: 'deviceType', name: '设备品类' },
      { key: 'count', name: '划拨数量' },
      { key: 'receiver', name: '接收团队' },
      { key: 'trfType', name: '划拨类型' },
      { key: 'operator', name: '经办人' },
      { key: 'trfTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/software-transfer-records',
    name: '软件划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv:soft-trf:export', name: '导出划拨记录' },
      { key: 'btn:inv:soft-trf:detail', name: '查看明细' },
    ],
    fields: [
      { key: 'batchNo', name: '划拨单号' },
      { key: 'softName', name: '软件名称' },
      { key: 'count', name: '划拨套数' },
      { key: 'receiver', name: '接收团队' },
      { key: 'operator', name: '经办人' },
      { key: 'trfTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/hardware-transfer-records',
    name: '硬件划拨记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv:hard-trf:export', name: '导出划拨记录' },
      { key: 'btn:inv:hard-trf:detail', name: '查看明细' },
    ],
    fields: [
      { key: 'batchNo', name: '划拨单号' },
      { key: 'hardName', name: '硬件名称' },
      { key: 'count', name: '划拨台数' },
      { key: 'receiver', name: '接收团队' },
      { key: 'operator', name: '经办人' },
      { key: 'trfTime', name: '划拨时间' },
    ],
  },
  {
    path: '/inventory/device-bind-records',
    name: '设备绑定与解绑记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv:dev-bind:export', name: '导出绑定记录' },
    ],
    fields: [
      { key: 'deviceSn', name: '设备SN' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'actionType', name: '操作类型' },
      { key: 'operator', name: '操作人' },
      { key: 'operateTime', name: '操作时间' },
    ],
  },
  {
    path: '/inventory/hardware-bind-records',
    name: '硬件绑定与解绑记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inv:hard-bind:export', name: '导出绑定记录' },
    ],
    fields: [
      { key: 'hardwareSn', name: '硬件SN' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'actionType', name: '操作类型' },
      { key: 'operator', name: '操作人' },
      { key: 'operateTime', name: '操作时间' },
    ],
  },
  {
    path: '/inventory/inbound-audit',
    name: '入库审核',
    module: '库存管理',
    buttons: [
      { key: 'btn:inbound:audit:approve', name: '审核通过' },
      { key: 'btn:inbound:audit:reject', name: '审核驳回' },
      { key: 'btn:inbound:audit:detail', name: '查看入库明细' },
      { key: 'btn:inbound:audit:export', name: '导出入库审核表' },
    ],
    fields: [
      { key: 'inboundId', name: '入库单号' },
      { key: 'productType', name: '产品类型' },
      { key: 'productName', name: '产品名称' },
      { key: 'productModel', name: '产品型号' },
      { key: 'inboundCount', name: '入库数量' },
      { key: 'submitter', name: '申请人' },
      { key: 'inboundDate', name: '申请时间' },
      { key: 'status', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
      { key: 'auditTime', name: '审核时间' },
    ],
  },
  {
    path: '/inventory/inbound-records',
    name: '入库记录',
    module: '库存管理',
    buttons: [
      { key: 'btn:inbound:record:export', name: '导出入库记录' },
      { key: 'btn:inbound:record:detail', name: '查看明细清单' },
    ],
    fields: [
      { key: 'inboundId', name: '入库单号' },
      { key: 'productType', name: '产品类型' },
      { key: 'productName', name: '产品名称' },
      { key: 'inboundCount', name: '入库总数' },
      { key: 'operator', name: '入库经办人' },
      { key: 'inboundTime', name: '入库完成时间' },
    ],
  },

  // ─── 9. 市场产品 ───
  {
    path: '/product',
    name: '产品管理',
    module: '市场产品',
    buttons: [
      { key: 'btn:market:product:add', name: '新增产品' },
      { key: 'btn:market:product:edit', name: '编辑产品' },
      { key: 'btn:market:product:delete', name: '删除产品' },
      { key: 'btn:market:product:export', name: '导出产品' },
    ],
    fields: [
      { key: 'productCode', name: '产品编码' },
      { key: 'productName', name: '产品名称' },
      { key: 'category', name: '所属分类' },
      { key: 'price', name: '价格(元)' },
      { key: 'status', name: '状态' },
      { key: 'createdAt', name: '创建时间' },
    ],
  },
  {
    path: '/value-added/products',
    name: '产品配置',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:prod:add', name: '新增增值服务配置' },
      { key: 'btn:value-added:prod:edit', name: '编辑配置' },
      { key: 'btn:value-added:prod:toggle', name: '上架/下架' },
    ],
    fields: [
      { key: 'serviceCode', name: '服务编码' },
      { key: 'serviceName', name: '服务名称' },
      { key: 'annualFee', name: '年费金额' },
      { key: 'status', name: '服务状态' },
    ],
  },
  {
    path: '/value-added/applications',
    name: '用户申请信息',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:app:audit', name: '审核申请' },
      { key: 'btn:value-added:app:export', name: '导出申请列表' },
    ],
    fields: [
      { key: 'appNo', name: '申请单号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'serviceName', name: '申请服务' },
      { key: 'fee', name: '缴费金额' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'status', name: '审核状态' },
    ],
  },
  {
    path: '/value-added/agent-applications',
    name: '代运营申请信息',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:agent:audit', name: '审核代运营申请' },
      { key: 'btn:value-added:agent:export', name: '导出代运营列表' },
    ],
    fields: [
      { key: 'agentAppNo', name: '申请流水号' },
      { key: 'merchantName', name: '申请商户' },
      { key: 'contactPhone', name: '联系电话' },
      { key: 'contractPeriod', name: '代运营周期' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/value-added/ads',
    name: '广告管理',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:ad:add', name: '投放新广告' },
      { key: 'btn:value-added:ad:edit', name: '编辑广告' },
      { key: 'btn:value-added:ad:delete', name: '下线/删除' },
    ],
    fields: [
      { key: 'adTitle', name: '广告标题' },
      { key: 'position', name: '广告位' },
      { key: 'viewCount', name: '曝光量' },
      { key: 'clickCount', name: '点击量' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/value-added/amap-store',
    name: '高德扫街榜报名管理',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:amap:audit', name: '审核高德报名' },
      { key: 'btn:value-added:amap:export', name: '导出高德报名表' },
    ],
    fields: [
      { key: 'storeName', name: '报名门店' },
      { key: 'address', name: '门店地址' },
      { key: 'contact', name: '联系方式' },
      { key: 'auditStatus', name: '高德核验状态' },
    ],
  },
  {
    path: '/value-added/taobao-flowcoin',
    name: '淘宝闪购流量币报名管理',
    module: '市场产品',
    buttons: [
      { key: 'btn:value-added:taobao:audit', name: '审核流量币报名' },
      { key: 'btn:value-added:taobao:export', name: '导出报名清单' },
    ],
    fields: [
      { key: 'merchantName', name: '商户名称' },
      { key: 'flowCoinCount', name: '流量币数量' },
      { key: 'amount', name: '报名金额' },
      { key: 'status', name: '状态' },
    ],
  },
  {
    path: '/market',
    name: '智慧经营',
    module: '市场产品',
    buttons: [
      { key: 'btn:market:smart:config', name: '配置智慧经营参数' },
    ],
    fields: [
      { key: 'paramKey', name: '参数项' },
      { key: 'paramValue', name: '参数值' },
      { key: 'updatedAt', name: '更新时间' },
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
      { key: 'btn:finance:service-refund:download', name: '导出流水明细' },
      { key: 'btn:finance:service-refund:detail', name: '查看退款明细' },
    ],
    fields: [
      { key: 'refundId', name: '退款单号' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'refundAmount', name: '申请退款金额' },
      { key: 'applyUser', name: '申请人' },
      { key: 'applyTime', name: '申请时间' },
      { key: 'status', name: '审核状态' },
      { key: 'auditor', name: '财务审核人' },
    ],
  },
  {
    path: '/finance/refund-app',
    name: '智慧经营退款',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:app-refund:approve', name: '退款审核通过' },
      { key: 'btn:finance:app-refund:reject', name: '退款驳回' },
      { key: 'btn:finance:app-refund:download', name: '导出流水明细' },
      { key: 'btn:finance:app-refund:detail', name: '查看订单详情' },
    ],
    fields: [
      { key: 'orderNo', name: '商品订单号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'paidAmount', name: '实付金额' },
      { key: 'refundAmount', name: '退款金额' },
      { key: 'refundStatus', name: '退款状态' },
      { key: 'auditor', name: '审核人' },
    ],
  },
  {
    path: '/finance/product-invoice',
    name: '商品发票管理',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:invoice:issue', name: '开具发票' },
      { key: 'btn:finance:invoice:download', name: '下载电子发票' },
      { key: 'btn:finance:invoice:export', name: '导出发票记录' },
    ],
    fields: [
      { key: 'invoiceNo', name: '发票编号' },
      { key: 'buyerTitle', name: '发票抬头' },
      { key: 'taxNo', name: '纳税人识别号' },
      { key: 'amount', name: '开票金额' },
      { key: 'status', name: '开票状态' },
      { key: 'issueTime', name: '开票时间' },
    ],
  },
  {
    path: '/finance/aggregate-reward',
    name: '聚合业务奖励发放',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:reward:grant', name: '批量发放奖励' },
      { key: 'btn:finance:reward:export', name: '导出奖励发放表' },
    ],
    fields: [
      { key: 'teamName', name: '团队名称' },
      { key: 'salesman', name: '业务员' },
      { key: 'rewardAmount', name: '奖励金额' },
      { key: 'grantStatus', name: '发放状态' },
      { key: 'grantTime', name: '发放时间' },
    ],
  },
  {
    path: '/finance/aggregate-withdraw-audit',
    name: '聚合商户提现审核表',
    module: '财务管理',
    buttons: [
      { key: 'btn:finance:withdraw:approve', name: '提现通过打款' },
      { key: 'btn:finance:withdraw:reject', name: '提现驳回' },
      { key: 'btn:finance:withdraw:export', name: '导出提现审核表' },
      { key: 'btn:finance:withdraw:detail', name: '查看提现明细' },
    ],
    fields: [
      { key: 'withdrawNo', name: '提现流水号' },
      { key: 'merchantNo', name: '商户号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'withdrawAmount', name: '提现金额' },
      { key: 'bankName', name: '开户银行' },
      { key: 'bankCardNo', name: '银行卡号' },
      { key: 'bankAccountName', name: '持卡人姓名' },
      { key: 'status', name: '审核状态' },
      { key: 'auditor', name: '审核人' },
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
      { key: 'btn:channel:toggle', name: '启停用通道' },
    ],
    fields: [
      { key: 'channelName', name: '通道名称' },
      { key: 'channelCode', name: '通道代码' },
      { key: 'payTypes', name: '支持支付方式' },
      { key: 'rate', name: '通道成本费率' },
      { key: 'status', name: '状态' },
    ],
  },

  // ─── 12. 风控管理 ───
  {
    path: '/risk/fence',
    name: '电子围栏配置',
    module: '风控管理',
    buttons: [
      { key: 'btn:risk:fence:add', name: '新增电子围栏' },
      { key: 'btn:risk:fence:edit', name: '编辑围栏' },
      { key: 'btn:risk:fence:delete', name: '删除围栏' },
    ],
    fields: [
      { key: 'fenceName', name: '围栏名称' },
      { key: 'area', name: '限定区域' },
      { key: 'radius', name: '半径范围(米)' },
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
      { key: 'interceptNo', name: '拦截流水号' },
      { key: 'merchantName', name: '商户名称' },
      { key: 'amount', name: '交易金额' },
      { key: 'ruleTriggered', name: '触发风控规则' },
      { key: 'riskLevel', name: '风险等级' },
      { key: 'time', name: '拦截时间' },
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
      { key: 'normalAddress', name: '登记经营地址' },
      { key: 'actualAddress', name: '实际交易定位' },
      { key: 'distance', name: '偏差距离' },
      { key: 'status', name: '处理状态' },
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
      { key: 'deviceSn', name: '设备SN' },
      { key: 'merchantName', name: '所属商户' },
      { key: 'reason', name: '拦截原因' },
      { key: 'time', name: '拦截时间' },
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
      { key: 'menuName', name: '菜单名称' },
      { key: 'menuPath', name: '路由标识' },
      { key: 'menuType', name: '类型' },
      { key: 'isVisible', name: '显示状态' },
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
