import { useState, useMemo, useEffect } from 'react';

export interface EffectData {
  impressions: number;
  clicks: number;
  conversions: number;
  cost: number;
  lastSyncTime: string;
}

export interface TaobaoFlowCoinItem {
  id: string;
  applyDate: string;
  storeId: string;
  merchantName: string;
  operatingName: string;
  merchantNo: string;
  certType: '企业' | '个人';
  legalPerson: string;
  legalPhone: string;
  idCardNo?: string;
  unifiedSocialCode?: string;
  contactName: string;
  contactPhone: string;
  storeFrontType: '普通实体店' | '国际店' | '虚拟店';

  // 阶段1: 门店数字化
  digitalPoiOrderId?: string;
  digitalPoiStatus: '未创建' | '创建中' | '审核通过' | '审核拒绝';
  digitalPoiFailReason?: string;

  // 阶段2: 服务状态
  serviceStatus: '未生效' | '已生效';
  serviceEffectiveDate?: string;

  // 门店绑定状态
  bindStatus: '未绑定' | '已绑定' | '绑定失败';

  // 阶段3: 流量币报名
  signupStatus: '报名成功' | '报名失败';
  signupRecordId?: string;
  signupFailReason?: string;
  signupDate?: string;

  // 效果数据
  flowCoinBalance?: number;
  effectData?: EffectData;

  // Location
  province: string;
  city: string;
  district: string;
  address: string;

  // 归属
  branchCompany: string;
  salesperson: string;
  salespersonAccount: string;
  salesTeam: string;

  notes?: string;
}

const INITIAL_DATA: TaobaoFlowCoinItem[] = [
  {
    id: 'TB20260616001',
    applyDate: '2026-06-16 10:01:00',
    storeId: 'STORE001',
    merchantName: '淘宝餐饮管理有限公司1',
    operatingName: '淘宝1店',
    merchantNo: '881001001',
    certType: '个人',
    legalPerson: '张三1',
    legalPhone: '13800000001',
    contactName: '李四1',
    contactPhone: '13800000001',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616001',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618001',
    flowCoinBalance: 150,
    effectData: { impressions: 12500, clicks: 3450, conversions: 280, cost: 85, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路11号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员1',
    salespersonAccount: 'sales01'
  },
  {
    id: 'TB20260616002',
    applyDate: '2026-06-16 10:02:00',
    storeId: 'STORE002',
    merchantName: '星巴克餐饮管理有限公司2',
    operatingName: '星巴克2店',
    merchantNo: '881001002',
    certType: '个人',
    legalPerson: '张三2',
    legalPhone: '13800000002',
    contactName: '李四2',
    contactPhone: '13800000002',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616002',
    digitalPoiStatus: '创建中',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化服务仍在创建中，暂不支持报名本次流量币活动，请稍后重试。',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路12号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员2',
    salespersonAccount: 'sales02'
  },
  {
    id: 'TB20260616003',
    applyDate: '2026-06-16 10:03:00',
    storeId: 'STORE003',
    merchantName: '肯德基餐饮管理有限公司3',
    operatingName: '肯德基3店',
    merchantNo: '881001003',
    certType: '企业',
    legalPerson: '张三3',
    legalPhone: '13800000003',
    contactName: '李四3',
    contactPhone: '13800000003',
    storeFrontType: '国际店',
    digitalPoiStatus: '审核拒绝',
    digitalPoiFailReason: '门店名称与营业执照不一致',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化审核未通过（门店名称与营业执照不一致），请修正门店信息后重新报名。',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路13号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员3',
    salespersonAccount: 'sales03'
  },
  {
    id: 'TB20260616004',
    applyDate: '2026-06-16 10:04:00',
    storeId: 'STORE004',
    merchantName: '麦当劳餐饮管理有限公司4',
    operatingName: '麦当劳4店',
    merchantNo: '881001004',
    certType: '个人',
    legalPerson: '张三4',
    legalPhone: '13800000004',
    contactName: '李四4',
    contactPhone: '13800000004',
    storeFrontType: '虚拟店',
    digitalPoiOrderId: 'DP20260616004',
    digitalPoiStatus: '审核通过',
    serviceStatus: '未生效',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618004',
    flowCoinBalance: 100,
    effectData: { impressions: 5000, clicks: 1200, conversions: 80, cost: 30, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路14号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员4',
    salespersonAccount: 'sales04'
  },
  {
    id: 'TB20260616005',
    applyDate: '2026-06-16 10:05:00',
    storeId: 'STORE005',
    merchantName: '海底捞餐饮管理有限公司5',
    operatingName: '海底捞5店',
    merchantNo: '881001005',
    certType: '企业',
    legalPerson: '张三5',
    legalPhone: '13800000005',
    contactName: '李四5',
    contactPhone: '13800000005',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616005',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618005',
    flowCoinBalance: 320,
    effectData: { impressions: 28000, clicks: 7200, conversions: 560, cost: 180, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路15号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员5',
    salespersonAccount: 'sales05'
  },
  {
    id: 'TB20260616006',
    applyDate: '2026-06-16 10:06:00',
    storeId: 'STORE006',
    merchantName: '瑞幸咖啡餐饮管理有限公司6',
    operatingName: '瑞幸咖啡6店',
    merchantNo: '881001006',
    certType: '企业',
    legalPerson: '张三6',
    legalPhone: '13800000006',
    contactName: '李四6',
    contactPhone: '13800000006',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616006',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店不符合流量币活动准入条件',
    signupRecordId: 'SR20260618006',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路16号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员6',
    salespersonAccount: 'sales06'
  },
  {
    id: 'TB20260616007',
    applyDate: '2026-06-16 10:07:00',
    storeId: 'STORE007',
    merchantName: '喜茶餐饮管理有限公司7',
    operatingName: '喜茶7店',
    merchantNo: '881001007',
    certType: '个人',
    legalPerson: '张三7',
    legalPhone: '13800000007',
    contactName: '李四7',
    contactPhone: '13800000007',
    storeFrontType: '普通实体店',
    digitalPoiStatus: '未创建',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化服务尚未创建生效，不满足流量币活动报名条件，需先完成门店数字化。',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路17号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员7',
    salespersonAccount: 'sales07'
  },
  {
    id: 'TB20260616008',
    storeId: 'STORE008',
    applyDate: '2026-06-16 10:08:00',
    merchantName: '奈雪的茶餐饮管理有限公司8',
    operatingName: '奈雪的茶8店',
    merchantNo: '881001008',
    certType: '个人',
    legalPerson: '张三8',
    legalPhone: '13800000008',
    contactName: '李四8',
    contactPhone: '13800000008',
    storeFrontType: '国际店',
    digitalPoiOrderId: 'DP20260616008',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618008',
    flowCoinBalance: 98,
    effectData: { impressions: 8900, clicks: 2100, conversions: 150, cost: 52, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路18号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员8',
    salespersonAccount: 'sales08'
  },
  {
    id: 'TB20260616009',
    storeId: 'STORE009',
    applyDate: '2026-06-16 10:09:00',
    merchantName: '蜜雪冰城餐饮管理有限公司9',
    operatingName: '蜜雪冰城9店',
    merchantNo: '881001009',
    certType: '企业',
    legalPerson: '张三9',
    legalPhone: '13800000009',
    contactName: '李四9',
    contactPhone: '13800000009',
    storeFrontType: '虚拟店',
    digitalPoiOrderId: 'DP20260616009',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618009',
    flowCoinBalance: 245,
    effectData: { impressions: 21000, clicks: 5800, conversions: 420, cost: 135, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路19号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员9',
    salespersonAccount: 'sales09'
  },
  {
    id: 'TB20260616010',
    storeId: 'STORE010',
    applyDate: '2026-06-16 10:10:00',
    merchantName: '京东餐饮管理有限公司10',
    operatingName: '京东10店',
    merchantNo: '881001010',
    certType: '个人',
    legalPerson: '张三10',
    legalPhone: '13800000010',
    contactName: '李四10',
    contactPhone: '13800000010',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616010',
    digitalPoiStatus: '创建中',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化服务仍在创建中，暂不支持报名本次流量币活动，请稍后重试。',
    province: '广东省',
    city: '深圳市',
    district: '南山区',
    address: '科苑路110号',
    branchCompany: '华南分公司',
    salesTeam: '大湾区先锋移动战队',
    salesperson: '业务员10',
    salespersonAccount: 'sales010'
  },
  {
    id: 'TB20260616011',
    storeId: 'STORE011',
    applyDate: '2026-06-16 10:11:00',
    merchantName: '淘宝餐饮管理有限公司11',
    operatingName: '淘宝11店',
    merchantNo: '881001011',
    certType: '企业',
    legalPerson: '张三11',
    legalPhone: '13800000011',
    contactName: '李四11',
    contactPhone: '13800000011',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616011',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-16',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618011',
    flowCoinBalance: 0,
    effectData: { impressions: 45000, clicks: 12000, conversions: 980, cost: 320, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '广州市',
    district: '天河区',
    address: '体育西路111号',
    branchCompany: '华南分公司',
    salesTeam: '广州雄狮团',
    salesperson: '业务员11',
    salespersonAccount: 'sales011'
  },
  {
    id: 'TB20260616012',
    storeId: 'STORE012',
    applyDate: '2026-06-16 10:12:00',
    merchantName: '星巴克餐饮管理有限公司12',
    operatingName: '星巴克12店',
    merchantNo: '881001012',
    certType: '企业',
    legalPerson: '张三12',
    legalPhone: '13800000012',
    contactName: '李四12',
    contactPhone: '13800000012',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616012',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-18',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618012',
    flowCoinBalance: 175,
    effectData: { impressions: 16000, clicks: 4300, conversions: 320, cost: 98, lastSyncTime: '2026-06-19 08:00' },
    province: '广东省',
    city: '广州市',
    district: '海珠区',
    address: '江南大道112号',
    branchCompany: '华南分公司',
    salesTeam: '广州雄狮团',
    salesperson: '业务员12',
    salespersonAccount: 'sales012'
  },
  {
    id: 'TB20260616013',
    storeId: 'STORE013',
    applyDate: '2026-06-16 10:13:00',
    merchantName: '肯德基餐饮管理有限公司13',
    operatingName: '肯德基13店',
    merchantNo: '881001013',
    certType: '个人',
    legalPerson: '张三13',
    legalPhone: '13800000013',
    contactName: '李四13',
    contactPhone: '13800000013',
    storeFrontType: '国际店',
    digitalPoiOrderId: 'DP20260616013',
    digitalPoiStatus: '创建中',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化服务仍在创建中，暂不支持报名本次流量币活动，请稍后重试。',
    province: '广东省',
    city: '广州市',
    district: '越秀区',
    address: '北京路113号',
    branchCompany: '华南分公司',
    salesTeam: '广州雄狮团',
    salesperson: '业务员13',
    salespersonAccount: 'sales013'
  },
  {
    id: 'TB20260616014',
    storeId: 'STORE014',
    applyDate: '2026-06-16 10:14:00',
    merchantName: '麦当劳餐饮管理有限公司14',
    operatingName: '麦当劳14店',
    merchantNo: '881001014',
    certType: '个人',
    legalPerson: '张三14',
    legalPhone: '13800000014',
    contactName: '李四14',
    contactPhone: '13800000014',
    storeFrontType: '虚拟店',
    digitalPoiOrderId: 'DP20260616014',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '虚拟门店暂不支持流量币活动',
    signupRecordId: 'SR20260618014',
    province: '广东省',
    city: '广州市',
    district: '番禺区',
    address: '大学城114号',
    branchCompany: '华南分公司',
    salesTeam: '广州雄狮团',
    salesperson: '业务员14',
    salespersonAccount: 'sales014'
  },
  {
    id: 'TB20260616015',
    storeId: 'STORE015',
    applyDate: '2026-06-16 10:15:00',
    merchantName: '海底捞餐饮管理有限公司15',
    operatingName: '海底捞15店',
    merchantNo: '881001015',
    certType: '企业',
    legalPerson: '张三15',
    legalPhone: '13800000015',
    contactName: '李四15',
    contactPhone: '13800000015',
    storeFrontType: '普通实体店',
    digitalPoiStatus: '审核拒绝',
    digitalPoiFailReason: '门头照不清晰，无法识别门店招牌',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '门店数字化审核未通过（门头照不清晰），请重新上传清晰门头照后再报名活动。',
    province: '广东省',
    city: '深圳市',
    district: '宝安区',
    address: '西乡街道115号',
    branchCompany: '华南分公司',
    salesTeam: '深圳突击团',
    salesperson: '业务员15',
    salespersonAccount: 'sales015'
  },
  {
    id: 'TB20260616016',
    storeId: 'STORE016',
    applyDate: '2026-06-16 10:16:00',
    merchantName: '瑞幸咖啡餐饮管理有限公司16',
    operatingName: '瑞幸咖啡16店',
    merchantNo: '881001016',
    certType: '个人',
    legalPerson: '张三16',
    legalPhone: '13800000016',
    contactName: '李四16',
    contactPhone: '13800000016',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616016',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-18',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618016',
    flowCoinBalance: 210,
    effectData: { impressions: 19500, clicks: 5100, conversions: 390, cost: 120, lastSyncTime: '2026-06-19 08:00' },
    province: '浙江省',
    city: '杭州市',
    district: '西湖区',
    address: '文三路116号',
    branchCompany: '华东分公司',
    salesTeam: '杭州钱潮战队',
    salesperson: '业务员16',
    salespersonAccount: 'sales016'
  },
  {
    id: 'TB20260616017',
    storeId: 'STORE017',
    applyDate: '2026-06-16 10:17:00',
    merchantName: '喜茶餐饮管理有限公司17',
    operatingName: '喜茶17店',
    merchantNo: '881001017',
    certType: '企业',
    legalPerson: '张三17',
    legalPhone: '13800000017',
    contactName: '李四17',
    contactPhone: '13800000017',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616017',
    digitalPoiStatus: '审核通过',
    serviceStatus: '未生效',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618017',
    province: '浙江省',
    city: '杭州市',
    district: '滨江区',
    address: '江南大道117号',
    branchCompany: '华东分公司',
    salesTeam: '杭州钱潮战队',
    salesperson: '业务员17',
    salespersonAccount: 'sales017'
  },
  {
    id: 'TB20260616018',
    storeId: 'STORE018',
    applyDate: '2026-06-16 10:18:00',
    merchantName: '奈雪的茶餐饮管理有限公司18',
    operatingName: '奈雪的茶18店',
    merchantNo: '881001018',
    certType: '企业',
    legalPerson: '张三18',
    legalPhone: '13800000018',
    contactName: '李四18',
    contactPhone: '13800000018',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616018',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-17',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618018',
    flowCoinBalance: 420,
    effectData: { impressions: 35000, clicks: 9800, conversions: 720, cost: 250, lastSyncTime: '2026-06-19 08:00' },
    province: '浙江省',
    city: '杭州市',
    district: '拱墅区',
    address: '莫干山路118号',
    branchCompany: '华东分公司',
    salesTeam: '杭州钱潮战队',
    salesperson: '业务员18',
    salespersonAccount: 'sales018'
  },
  {
    id: 'TB20260616019',
    storeId: 'STORE019',
    applyDate: '2026-06-16 10:19:00',
    merchantName: '蜜雪冰城餐饮管理有限公司19',
    operatingName: '蜜雪冰城19店',
    merchantNo: '881001019',
    certType: '个人',
    legalPerson: '张三19',
    legalPhone: '13800000019',
    contactName: '李四19',
    contactPhone: '13800000019',
    storeFrontType: '虚拟店',
    digitalPoiStatus: '未创建',
    serviceStatus: '未生效',
    bindStatus: '未绑定',
    signupStatus: '报名失败',
    signupFailReason: '虚拟门店暂不支持流量币活动报名，请先完成实体门店数字化与绑定后再报名。',
    province: '浙江省',
    city: '杭州市',
    district: '余杭区',
    address: '文一西路119号',
    branchCompany: '华东分公司',
    salesTeam: '杭州钱潮战队',
    salesperson: '业务员19',
    salespersonAccount: 'sales019'
  },
  {
    id: 'TB20260616020',
    storeId: 'STORE020',
    applyDate: '2026-06-16 10:20:00',
    merchantName: '京东餐饮管理有限公司20',
    operatingName: '京东20店',
    merchantNo: '881001020',
    certType: '个人',
    legalPerson: '张三20',
    legalPhone: '13800000020',
    contactName: '李四20',
    contactPhone: '13800000020',
    storeFrontType: '普通实体店',
    digitalPoiOrderId: 'DP20260616020',
    digitalPoiStatus: '审核通过',
    serviceStatus: '已生效',
    serviceEffectiveDate: '2026-06-18',
    bindStatus: '已绑定',
    signupStatus: '报名成功',
    signupRecordId: 'SR20260618020',
    flowCoinBalance: 55,
    effectData: { impressions: 6200, clicks: 1400, conversions: 85, cost: 30, lastSyncTime: '2026-06-19 08:00' },
    province: '北京市',
    city: '北京市',
    district: '朝阳区',
    address: '望京街道120号',
    branchCompany: '华北分公司',
    salesTeam: '北京朝阳团',
    salesperson: '业务员20',
    salespersonAccount: 'sales020'
  }
];

const STORAGE_KEY = 'TAOBAO_FLOWCOIN_ACTIVATIONS_V3';

export function useTaobaoFlowCoinViewModel() {
  const [stores, setStores] = useState<TaobaoFlowCoinItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Migrate legacy data: if any item still uses '未报名' or lacks bindStatus, reset to fresh data
        const needsMigration = parsed.some((item: any) =>
          item.signupStatus === '未报名' || item.bindStatus === undefined
        );
        if (needsMigration) {
          localStorage.removeItem(STORAGE_KEY);
          return INITIAL_DATA;
        }
        return parsed.map((item: any) => {
          // 业务规则：报名失败时门店绑定状态只能是未绑定
          if (item.signupStatus === '报名失败' && item.bindStatus !== '未绑定') {
            item.bindStatus = '未绑定';
          }
          return {
            ...item,
            storeId: item.storeId || 'STORE_UNKNOWN',
          };
        });
      }
      return INITIAL_DATA;
    } catch {
      return INITIAL_DATA;
    }
  });

  const [filters, setFilters] = useState({
    merchantName: '',
    operatingName: '',
    merchantNo: '',
    storeId: '',
    signupStatus: '全部',
    bindStatus: [] as string[],
    startDate: '',
    endDate: '',
    salesperson: '',
    salesTeams: [] as string[],
  });

  const [appliedFilters, setAppliedFilters] = useState({ ...filters });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modal state
  const [selectedItem, setSelectedItem] = useState<TaobaoFlowCoinItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEffectOpen, setIsEffectOpen] = useState(false);
  const [isQuerying, setIsQuerying] = useState<string | null>(null);
  const [isQueryResultOpen, setIsQueryResultOpen] = useState(false);
  const [queryResultItem, setQueryResultItem] = useState<TaobaoFlowCoinItem | null>(null);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stores));
  }, [stores]);

  const handleResetFilters = () => {
    const def = {
      merchantName: '',
      operatingName: '',
      merchantNo: '',
      storeId: '',
      signupStatus: '全部',
      bindStatus: [] as string[],
      startDate: '',
      endDate: '',
      salesperson: '',
      salesTeams: [] as string[],
    };
    setFilters(def);
    setAppliedFilters(def);
    setCurrentPage(1);
  };

  const handleSearch = () => {
    setAppliedFilters({ ...filters });
    setCurrentPage(1);
  };

  const handleFilterChange = (key: keyof typeof filters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleDateRangeChange = (start: string, end: string) => {
    setFilters(prev => ({ ...prev, startDate: start, endDate: end }));
  };

  // Compute unique sales teams list
  const salesTeamOptions = useMemo(() => {
    const teams = [...new Set(stores.map(s => s.salesTeam))].filter(Boolean);
    return teams;
  }, [stores]);

  // Filter logic
  const filteredData = useMemo(() => {
    return stores.filter(item => {
      if (appliedFilters.merchantName && !item.merchantName.toLowerCase().includes(appliedFilters.merchantName.toLowerCase())) return false;
      if (appliedFilters.operatingName && !item.operatingName.toLowerCase().includes(appliedFilters.operatingName.toLowerCase())) return false;
      if (appliedFilters.merchantNo && !item.merchantNo.includes(appliedFilters.merchantNo)) return false;
      if (appliedFilters.storeId && !(item.storeId || '').toLowerCase().includes(appliedFilters.storeId.toLowerCase())) return false;
      if (appliedFilters.signupStatus !== '全部' && item.signupStatus !== appliedFilters.signupStatus) return false;
      if (appliedFilters.bindStatus && appliedFilters.bindStatus.length > 0) {
        if (!appliedFilters.bindStatus.includes(item.bindStatus)) return false;
      }
      if (appliedFilters.startDate && item.applyDate < `${appliedFilters.startDate} 00:00:00`) return false;
      if (appliedFilters.endDate && item.applyDate > `${appliedFilters.endDate} 23:59:59`) return false;
      if (appliedFilters.salesperson) {
        const query = appliedFilters.salesperson.toLowerCase();
        const hasSalesperson = item.salesperson?.toLowerCase().includes(query);
        const hasAccount = item.salespersonAccount?.toLowerCase().includes(query);
        if (!hasSalesperson && !hasAccount) return false;
      }
      if (appliedFilters.salesTeams && appliedFilters.salesTeams.length > 0) {
        if (!appliedFilters.salesTeams.includes(item.salesTeam)) return false;
      }
      return true;
    });
  }, [stores, appliedFilters]);

  // Pagination
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize) || 1;

  // Modal triggers
  const openDetail = (item: TaobaoFlowCoinItem) => { setSelectedItem(item); setIsDetailOpen(true); };
  const openEffect = (item: TaobaoFlowCoinItem) => { setSelectedItem(item); setIsEffectOpen(true); };

  // Action: Simulate querying latest status from gateway
  const handleQueryStatus = (id: string) => {
    setIsQuerying(id);
    const target = stores.find(x => x.id === id);
    if (!target) return;
    setTimeout(() => {
      const currentTarget = stores.find(x => x.id === id);
      if (currentTarget) {
        setQueryResultItem(currentTarget);
        setIsQueryResultOpen(true);
      }
      setIsQuerying(null);
    }, 1200);
  };

  // Action: Sync effect data
  const handleSyncEffectData = (id: string) => {
    const target = stores.find(x => x.id === id);
    if (!target || target.signupStatus !== '报名成功') return;
    setIsQuerying(id);
    setTimeout(() => {
      setStores(prev => prev.map(item => {
        if (item.id === id) {
          const deltaImpressions = Math.floor(500 + Math.random() * 3000);
          const deltaClicks = Math.floor(100 + Math.random() * 800);
          const deltaConversions = Math.floor(5 + Math.random() * 60);
          const deltaCost = Math.floor(5 + Math.random() * 30);
          const currentEffect = item.effectData || { impressions: 0, clicks: 0, conversions: 0, cost: 0, lastSyncTime: '' };
          const newBalance = Math.max(0, (item.flowCoinBalance || 0) - deltaCost + Math.floor(Math.random() * 10));

          const newEffectData: EffectData = {
            impressions: currentEffect.impressions + deltaImpressions,
            clicks: currentEffect.clicks + deltaClicks,
            conversions: currentEffect.conversions + deltaConversions,
            cost: currentEffect.cost + deltaCost,
            lastSyncTime: new Date().toISOString().replace('T', ' ').substring(0, 16)
          };

          const updated = { ...item, effectData: newEffectData, flowCoinBalance: newBalance };
          if (selectedItem?.id === id) setSelectedItem(updated);
          return updated;
        }
        return item;
      }));
      setIsQuerying(null);
    }, 1000);
  };

  return {
    stores,
    filteredData,
    paginatedData,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    filters,
    handleFilterChange,
    handleDateRangeChange,
    handleResetFilters,
    handleSearch,
    salesTeamOptions,

    selectedItem,
    isDetailOpen,
    setIsDetailOpen,
    isEffectOpen,
    setIsEffectOpen,
    isQuerying,

    isQueryResultOpen,
    setIsQueryResultOpen,
    queryResultItem,

    openDetail,
    openEffect,

    handleQueryStatus,
    handleSyncEffectData,
  };
}
