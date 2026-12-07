import { create } from 'zustand';
import { HARDWARE_TYPE_CATALOG, BIND_CODE_HARDWARE_TYPES } from '../constants/hardwareTypes';
import { DEVICE_PRODUCT_CATALOG } from '../constants/deviceCatalog';

/** 设备类型（取商户表设备产品目录的「产品名称」） */
export type DeviceType = string;

/** 支付设备的产品名称（设备类型模拟值取值池） */
const PAYMENT_PRODUCT_NAMES: string[] = DEVICE_PRODUCT_CATALOG
  .filter((item) => item.productType === '支付设备')
  .map((item) => item.productName);

export type DeviceStatus = '未使用' | '绑定未缴纳服务费' | '绑定已缴纳服务费';
export type ActivationStatus = '未激活' | '已激活';
export type DeviceTag = '正常' | '损坏' | '丢失';

export interface DeviceItem {
  id: string; // ID / 内部序号
  inboundDate: string; // 入库日期
  outboundDate: string; // 出库日期
  activationDate: string; // 设备开通时间
  deviceSn: string; // 设备SN
  qrCardId: string; // 码牌ID
  operator: string; // 操作人
  teamName: string; // 归属团队
  battalionLeader: string; // 归属营长
  companyLeader: string; // 归属连长
  salesmanName: string; // 归属业务员
  salesmanPhone: string; // 业务员账号
  simCardNo: string; // 流量卡卡号
  remark: string; // 备注
  deviceType: DeviceType; // 设备类型
  deviceStatus: DeviceStatus; // 设备状态
  activationStatus: ActivationStatus; // 激活状态
  merchantName: string; // 商户名称
  merchantNo: string; // 聚合商户号
  deployAddress: string; // 设备布放地址
  deviceTag: DeviceTag; // 设备标记
  opsCenterName: string; // 归属运营中心
  branchName: string; // 归属分公司
}

export type SoftwareUsageStatus = '已开通' | '锁定' | '未使用';

export interface SoftwareListItem {
  id: string; // 内部序号
  inboundDate: string; // 入库日期
  outboundDate: string; // 出库日期
  softwareName: string; // 软件名称 / 产品名称
  productCode: string; // 产品编号
  institutionMerchantNo: string; // 机构商户号
  merchantName: string; // 商户名称
  merchantTradeName: string; // 商户经营名称 (新增)
  merchantNo: string; // 聚合商户号
  usageStatus: SoftwareUsageStatus; // 使用状态 ('已开通' | '锁定' | '未使用')
  activationStatus?: ActivationStatus; // 兼容
  operator: string; // 操作人
  teamName: string; // 归属团队
  battalionLeader: string; // 归属营长
  companyLeader: string; // 归属连长
  salesmanName: string; // 归属业务员
  salesmanPhone: string; // 业务员账号
  remark: string; // 备注
  opsCenterName: string; // 归属运营中心
  branchName: string; // 归属分公司
}

export type HardwareUsageStatus = '未使用' | '已使用';

export interface HardwareListItem {
  id: string; // 内部序号
  inboundDate: string; // 入库日期
  outboundDate: string; // 出库日期
  deviceSn: string; // 设备SN / 硬件SN
  /** 硬件绑定码（6 位数字+小写字母混合，仅「云打印机」有值） */
  bindCode?: string;
  hardwareType: string; // 硬件类型 / 硬件名称
  operator: string; // 操作人
  teamName: string; // 归属团队
  battalionLeader: string; // 归属营长
  companyLeader: string; // 归属连长
  salesmanName: string; // 归属业务员
  salesmanPhone: string; // 业务员账号
  simCardNo: string; // 流量卡卡号
  usageStatus: HardwareUsageStatus; // 使用状态 ('未使用' | '已使用')
  activationStatus?: ActivationStatus; // 兼容
  merchantName: string; // 商户名称
  merchantTradeName: string; // 商户经营名称 (新增)
  merchantNo: string; // 聚合商户号
  deviceTag: DeviceTag; // 设备标记 (正常 | 损坏 | 丢失)
  remark: string; // 备注
  opsCenterName: string; // 归属运营中心
  branchName: string; // 归属分公司
}

export interface InboundAuditItem {
  id: string; // 入库单号
  productType: '软件' | '硬件' | '收款设备';
  inboundDate: string;
  inboundCount: number;
  productName: string;
  productModel: string;
  submitter: string; // 入库人
  auditor?: string; // 审核人
  auditTime?: string; // 审核时间
  status: '待审核' | '审核通过' | '审核驳回';
  rejectReason?: string;
  detailRows: Partial<DeviceItem>[]; // 表格包含的明细行数据
}

export interface TransferSegmentItem {
  startSn?: string;
  endSn?: string;
  count: number;
}

export interface TransferRecordItem {
  id: string;
  transferType: '下拨' | '回拨';
  category: '设备' | '软件' | '硬件';
  deviceType?: DeviceType;
  productName?: string; // 软件产品名称 / 硬件类型
  productCode?: string; // 软件产品编号 (新增)
  segments?: TransferSegmentItem[]; // 包含的多个号段(支持非连号)
  startSn?: string;
  endSn?: string;
  count: number;
  receiver: string;
  operator: string;
  transferTime: string;
}

export interface BindRecordItem {
  id: string;
  category: '设备' | '硬件';
  deviceSn: string;
  /** 产品名称（设备记录=设备名称，硬件记录=硬件名称） */
  hardwareName?: string;
  /** 设备类型（设备记录专用，与产品子类联动） */
  deviceType?: string;
  /** 码牌ID */
  codeId?: string;
  merchantName: string;
  merchantNo: string;
  /** 三方商户号 */
  thirdPartyMerchantNo?: string;
  /** 入网日期 */
  entryDate?: string;
  /** 关联业务员 */
  salesmanName?: string;
  /** 所属团长 */
  commanderName?: string;
  /** 所属营长 */
  battalionCommander?: string;
  actionType: '绑定' | '解绑';
  operator: string;
  actionTime: string;
  remark: string;
}

interface InventoryState {
  devices: DeviceItem[];
  softwareInventoryList: SoftwareListItem[];
  hardwareInventoryList: HardwareListItem[];
  inboundAudits: InboundAuditItem[];
  transferRecords: TransferRecordItem[];
  bindRecords: BindRecordItem[];

  // Actions
  updateDeviceTag: (id: string, tag: DeviceTag) => void;
  updateDevice: (id: string, updated: Partial<DeviceItem>) => void;
  updateSoftwareItem: (id: string, updated: Partial<SoftwareListItem>) => void;
  updateHardwareItem: (id: string, updated: Partial<HardwareListItem>) => void;
  updateHardwareTag: (id: string, tag: DeviceTag) => void;
  addInboundAudit: (item: Omit<InboundAuditItem, 'id' | 'status'>) => void;
  approveInboundAudit: (id: string, auditor: string) => void;
  rejectInboundAudit: (id: string, auditor: string, reason: string) => void;
  editAndResubmitInboundAudit: (id: string, updated: Partial<InboundAuditItem>) => void;
  addBatchTransfer: (record: (Omit<TransferRecordItem, 'id' | 'transferTime'> & { id?: string; transferTime?: string }) | TransferRecordItem[]) => void;
  addSoftwareItems: (newItems: SoftwareListItem[]) => void;
  addHardwareItems: (newItems: HardwareListItem[]) => void;
  /** 划拨生效：按设备 SN 批量更新归属团队与使用状态（下拨改归属、回拨回收至总库存） */
  applyHardwareTransfer: (updates: { deviceSn: string; teamName: string; usageStatus: HardwareUsageStatus }[]) => void;
  addBindRecords: (items: Omit<BindRecordItem, 'id' | 'actionTime'>[]) => void;
}

// ─── Dynamic Mock Data Generators (35+ items per list to demonstrate pagination) ───
const deviceTypes: DeviceType[] = PAYMENT_PRODUCT_NAMES;
const teams = ['华南先锋团队', '华中精英团队', '华东雷霆团队', '北方战友团队', '西南领航团队', '西北开拓团队'];
const opsCenters = ['深圳运营中心', '武汉运营中心', '杭州运营中心', '北京运营中心', '成都运营中心'];
const branches = ['广东分公司', '湖北分公司', '浙江分公司', '北京分公司', '四川分公司'];
const salesmen = [
  { name: '张明峰', phone: '13800138000' },
  { name: '周美玲', phone: '13612345678' },
  { name: '苏晓东', phone: '1763931429' },
  { name: '王大壮', phone: '15045678901' },
  { name: '陈志远', phone: '13988887777' }
];

const generateMockDevices = (): DeviceItem[] => {
  const list: DeviceItem[] = [];
  for (let i = 1; i <= 35; i++) {
    const pad = i.toString().padStart(4, '0');
    const isBound = i % 2 === 1;
    const isActivated = i % 3 !== 0;
    const status: DeviceStatus = isBound
      ? (i % 4 === 1 ? '绑定已缴纳服务费' : '绑定未缴纳服务费')
      : '未使用';

    list.push({
      id: `DEV-${1000 + i}`,
      inboundDate: `2026-07-${((i % 28) + 1).toString().padStart(2, '0')}`,
      outboundDate: isBound ? `2026-07-${((i % 28) + 2).toString().padStart(2, '0')}` : '—',
      activationDate: isActivated ? `2026-08-${((i % 28) + 1).toString().padStart(2, '0')}` : '—',
      deviceSn: `SN-POS-88${pad}`,
      qrCardId: `QR-${9000 + i}`,
      operator: i % 2 === 0 ? '张管理员' : '李管理员',
      teamName: teams[i % teams.length],
      battalionLeader: `${['王', '赵', '孙', '李'][i % 4]}营长`,
      companyLeader: `${['陈', '钱', '周', '吴'][i % 4]}连长`,
      salesmanName: salesmen[i % salesmen.length].name,
      salesmanPhone: salesmen[i % salesmen.length].phone,
      simCardNo: `898604012026${88000 + i}`,
      remark: i % 5 === 0 ? '外壳完好，快速到货' : '首批标准测试入库设备',
      deviceType: deviceTypes[i % deviceTypes.length],
      deviceStatus: status,
      activationStatus: isActivated ? '已激活' : '未激活',
      merchantName: isBound ? `广州市悦食餐饮第${i}分店` : '—',
      merchantNo: isBound ? `M00${10000 + i}` : '—',
      deployAddress: isBound ? `广东省广州市天河区第${i}号商铺` : '—',
      deviceTag: i % 12 === 0 ? '损坏' : i % 15 === 0 ? '丢失' : '正常',
      opsCenterName: opsCenters[i % opsCenters.length],
      branchName: branches[i % branches.length]
    });
  }
  return list;
};

const generateMockSoftwareItems = (): SoftwareListItem[] => {
  const list: SoftwareListItem[] = [];
  const softwareNames = [
    '慧徕店智能餐饮SaaS系统',
    '多鑫创联商户智能经营ERP',
    '象过河云端财税一体化系统',
    '慧徕店新零售百货管理软件',
    '多鑫创联CRM私域领航版',
    '象过河仓储物流扫码系统',
  ];

  for (let i = 1; i <= 35; i++) {
    const isBound = i % 2 === 1;
    const usageSt: SoftwareUsageStatus = i % 3 === 0 ? '已开通' : i % 3 === 1 ? '锁定' : '未使用';

    list.push({
      id: `SOFT-INV-${1000 + i}`,
      inboundDate: `2026-07-${((i % 28) + 1).toString().padStart(2, '0')}`,
      outboundDate: isBound ? `2026-07-${((i % 28) + 2).toString().padStart(2, '0')}` : '—',
      softwareName: softwareNames[i % softwareNames.length],
      productCode: `SOFT-PROD-${88000 + i}`,
      institutionMerchantNo: `INST-MCH-${99000 + i}`,
      merchantName: isBound ? `广州市悦食餐饮第${i}分店` : '—',
      merchantTradeName: isBound ? `悦食悦味音乐餐吧 (${i}号店)` : '—',
      merchantNo: isBound ? `M00${10000 + i}` : '—',
      usageStatus: usageSt,
      activationStatus: usageSt === '已开通' ? '已激活' : '未激活',
      operator: i % 2 === 0 ? '张管理员' : '李管理员',
      teamName: teams[i % teams.length],
      battalionLeader: `${['王', '赵', '孙', '李'][i % 4]}营长`,
      companyLeader: `${['陈', '钱', '周', '吴'][i % 4]}连长`,
      salesmanName: salesmen[i % salesmen.length].name,
      salesmanPhone: salesmen[i % salesmen.length].phone,
      remark: i % 5 === 0 ? '标准SaaS授权激活套包' : '核心商户绑定软件账号',
      opsCenterName: opsCenters[i % opsCenters.length],
      branchName: branches[i % branches.length],
    });
  }
  return list;
};

// 绑定码字符集：数字 + 小写字母（6 位混合结构，如 9xzxbx）
const BIND_CODE_CHARS = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * 生成硬件绑定码（确定性：同一种子生成相同绑定码）
 * 建议种子使用硬件 SN 的数字部分，保证同一硬件跨页面绑定码一致
 */
export function generateHardwareBindCode(seed: number): string {
  let code = '';
  let s = seed * 7919 + 17; // 基于序号的确定性伪随机种子
  for (let k = 0; k < 6; k++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    code += BIND_CODE_CHARS[s % BIND_CODE_CHARS.length];
  }
  // 确保同时包含数字与小写字母
  if (!/[0-9]/.test(code)) code = code.slice(0, 5) + String(seed % 10);
  if (!/[a-z]/.test(code)) code = code.slice(0, 5) + BIND_CODE_CHARS[10 + (seed % 26)];
  return code;
}

const generateMockHardwareItems = (): HardwareListItem[] => {
  const list: HardwareListItem[] = [];
  const hardwareTypes = [...HARDWARE_TYPE_CATALOG];

  for (let i = 1; i <= 35; i++) {
    const pad = i.toString().padStart(4, '0');
    const isBound = i % 2 === 1;
    const usageSt: HardwareUsageStatus = isBound ? '已使用' : '未使用';
    const hwType = hardwareTypes[i % hardwareTypes.length];

    list.push({
      id: `HARD-${1000 + i}`,
      inboundDate: `2026-07-${((i % 28) + 1).toString().padStart(2, '0')}`,
      outboundDate: isBound ? `2026-07-${((i % 28) + 2).toString().padStart(2, '0')}` : '—',
      deviceSn: `SN-HW-${77000 + i}`,
      bindCode: BIND_CODE_HARDWARE_TYPES.includes(hwType) ? generateHardwareBindCode(77000 + i) : undefined,
      hardwareType: hwType,
      operator: i % 2 === 0 ? '张管理员' : '李管理员',
      teamName: teams[i % teams.length],
      battalionLeader: `${['王', '赵', '孙', '李'][i % 4]}营长`,
      companyLeader: `${['陈', '钱', '周', '吴'][i % 4]}连长`,
      salesmanName: salesmen[i % salesmen.length].name,
      salesmanPhone: salesmen[i % salesmen.length].phone,
      simCardNo: `898604012026${77000 + i}`,
      usageStatus: usageSt,
      activationStatus: usageSt === '已使用' ? '已激活' : '未激活',
      merchantName: isBound ? `广州市悦食餐饮第${i}分店` : '—',
      merchantTradeName: isBound ? `悦食悦味音乐餐吧 (${i}号店)` : '—',
      merchantNo: isBound ? `M00${10000 + i}` : '—',
      deviceTag: i % 12 === 0 ? '损坏' : i % 15 === 0 ? '丢失' : '正常',
      remark: i % 5 === 0 ? '原厂高品质硬件包' : '核心门店外设连接组',
      opsCenterName: opsCenters[i % opsCenters.length],
      branchName: branches[i % branches.length],
    });
  }
  return list;
};

const generateMockInboundAudits = (): InboundAuditItem[] => {
  const list: InboundAuditItem[] = [];
  const types: ('软件' | '硬件' | '收款设备')[] = ['收款设备', '软件', '硬件'];
  const statuses: ('待审核' | '审核通过' | '审核驳回')[] = ['待审核', '审核通过', '审核驳回'];

  for (let i = 1; i <= 35; i++) {
    const pad = i.toString().padStart(3, '0');
    const st = statuses[i % 3];
    const type = types[i % 3];

    list.push({
      id: `RK-20260805-${pad}`,
      productType: type,
      inboundDate: `2026-08-${((i % 5) + 1).toString().padStart(2, '0')}`,
      inboundCount: ((i * 10) % 200) + 10,
      productName: type === '收款设备' ? `碰一下云音箱 Pro ${i}期` : type === '软件' ? `餐饮SaaS高级版 V${i}` : `无线热敏云打印机 #${i}`,
      productModel: `DX-MODEL-${100 + i}`,
      submitter: i % 2 === 0 ? '王采购' : '李技术',
      auditor: st !== '待审核' ? (i % 2 === 0 ? '赵财务' : '钱主管') : undefined,
      auditTime: st !== '待审核' ? `2026-08-05 14:${(i % 50).toString().padStart(2, '0')}:00` : undefined,
      status: st,
      rejectReason: st === '审核驳回' ? '提交的设备SN号段与实际进货出库单据不符，请核对修正。' : undefined,
      detailRows: [
        { deviceSn: `SN-POS-88${i}0`, simCardNo: `8986040120268${i}0`, deviceType: '碰一下云音箱Alihzrpyx' },
        { deviceSn: `SN-POS-88${i}1`, simCardNo: `8986040120268${i}1`, deviceType: '碰一下云音箱Alihzrpyx' }
      ]
    });
  }
  return list;
};

const generateMockTransferRecords = (): TransferRecordItem[] => {
  const list: TransferRecordItem[] = [];
  const softwarePresets = [
    { name: '慧徕店智能餐饮SaaS系统', code: 'SOFT-PROD-88101' },
    { name: '多鑫创联商户智能经营ERP', code: 'SOFT-PROD-88205' },
    { name: '象过河云端财税一体化系统', code: 'SOFT-PROD-88310' },
    { name: '慧徕店新零售百货管理软件', code: 'SOFT-PROD-88402' },
    { name: '多鑫创联CRM私域领航版', code: 'SOFT-PROD-88509' },
    { name: '象过河仓储物流扫码系统', code: 'SOFT-PROD-88612' },
  ];
  const hardwarePresets = [...HARDWARE_TYPE_CATALOG];

  for (let i = 1; i <= 35; i++) {
    const pad = i.toString().padStart(3, '0');
    const cat: '设备' | '软件' | '硬件' = i % 3 === 0 ? '软件' : i % 3 === 1 ? '设备' : '硬件';
    const soft = softwarePresets[i % softwarePresets.length];
    const hard = hardwarePresets[i % hardwarePresets.length];

    // 为部分记录模拟多段非连号数据
    let segments: TransferSegmentItem[] | undefined = undefined;
    let startSn: string | undefined = undefined;
    let endSn: string | undefined = undefined;
    let count = 10;

    if (cat !== '软件') {
      if (i % 4 === 0) {
        // 多号段非连号示例
        const baseNum = 77000 + i * 20;
        segments = [
          { startSn: `SN-HW-${baseNum}`, endSn: `SN-HW-${baseNum + 4}`, count: 5 },
          { startSn: `SN-HW-${baseNum + 8}`, endSn: `SN-HW-${baseNum + 8}`, count: 1 },
          { startSn: `SN-HW-${baseNum + 15}`, endSn: `SN-HW-${baseNum + 20}`, count: 6 },
        ];
        count = 12;
        startSn = `SN-HW-${baseNum}`;
        endSn = `SN-HW-${baseNum + 20}`;
      } else {
        // 单号段示例
        const baseNum = 77000 + i * 10;
        segments = [
          { startSn: `SN-HW-${baseNum}`, endSn: `SN-HW-${baseNum + 9}`, count: 10 }
        ];
        startSn = `SN-HW-${baseNum}`;
        endSn = `SN-HW-${baseNum + 9}`;
        count = 10;
      }
    } else {
      count = (i % 4 + 1) * 10;
    }

    list.push({
      id: `TRF-20260805-${pad}`,
      transferType: i % 2 === 1 ? '下拨' : '回拨',
      category: cat,
      deviceType: cat === '设备' ? deviceTypes[i % deviceTypes.length] : undefined,
      productName: cat === '软件' ? soft.name : cat === '硬件' ? hard : `划拨测试包 #${i}`,
      productCode: cat === '软件' ? soft.code : undefined,
      segments,
      startSn,
      endSn,
      count,
      receiver: teams[i % teams.length],
      operator: i % 2 === 0 ? '张管理员' : '李管理员',
      transferTime: `2026-08-05 ${((i % 12) + 8).toString().padStart(2, '0')}:${((i * 7) % 60).toString().padStart(2, '0')}:00`
    });
  }
  return list;
};

const generateMockBindRecords = (): BindRecordItem[] => {
  const list: BindRecordItem[] = [];
  const bindHardwareTypes = [...HARDWARE_TYPE_CATALOG];
  const bindDeviceTypes: DeviceType[] = PAYMENT_PRODUCT_NAMES;
  for (let i = 1; i <= 35; i++) {
    const pad = i.toString().padStart(3, '0');
    const category = i % 2 === 1 ? '设备' : '硬件';
    const bindSalesmen = ['陈晓峰', '刘思远', '周雅琴', '赵启明'];
    const bindCommanders = ['王建国', '赵铁军', '孙立群', '李长海'];
    const deviceTypeOfRecord =
      category === '设备' ? bindDeviceTypes[Math.floor(i / 2) % bindDeviceTypes.length] : undefined;
    list.push({
      id: `BND-20260805-${pad}`,
      category,
      deviceSn: category === '设备' ? `SN-POS-88${pad}` : `SN-HW-${77000 + i}`,
      hardwareName:
        category === '硬件'
          ? bindHardwareTypes[(i / 2 - 1) % bindHardwareTypes.length]
          : bindDeviceTypes[Math.floor(i / 2) % bindDeviceTypes.length],
      deviceType: deviceTypeOfRecord,
      codeId: category === '设备' ? `QR-DEV-${880000 + i}` : `QR-HW-${660000 + i}`,
      merchantName: `广州市粤食悦味餐饮第${i}门店`,
      merchantNo: `MCH-${(90000000 + i * 123).toString()}`,
      thirdPartyMerchantNo: `THD-${(6200000000000 + i * 37).toString()}`,
      entryDate: `2026-07-${((i % 28) + 1).toString().padStart(2, '0')}`,
      salesmanName: bindSalesmen[i % bindSalesmen.length],
      commanderName: bindCommanders[i % bindCommanders.length],
      battalionCommander: bindCommanders[(i + 1) % bindCommanders.length],
      actionType: i % 3 === 0 ? '解绑' : '绑定',
      operator: '王操作员',
      actionTime: `2026-08-05 ${((i % 10) + 9).toString().padStart(2, '0')}:30:00`,
      remark: i % 3 === 0 ? '商户解约设备回收' : '商户入网初次绑定'
    });
  }
  return list;
};

export const useInventoryStore = create<InventoryState>((set) => ({
  devices: generateMockDevices(),
  softwareInventoryList: generateMockSoftwareItems(),
  hardwareInventoryList: generateMockHardwareItems(),
  inboundAudits: generateMockInboundAudits(),
  transferRecords: generateMockTransferRecords(),
  bindRecords: generateMockBindRecords(),

  updateDeviceTag: (id, tag) => {
    set((state) => ({
      devices: state.devices.map((d) => (d.id === id ? { ...d, deviceTag: tag } : d)),
    }));
  },

  updateDevice: (id, updated) => {
    set((state) => ({
      devices: state.devices.map((d) => (d.id === id ? { ...d, ...updated } : d)),
    }));
  },

  updateSoftwareItem: (id, updated) => {
    set((state) => ({
      softwareInventoryList: state.softwareInventoryList.map((s) => (s.id === id ? { ...s, ...updated } : s)),
    }));
  },

  updateHardwareItem: (id, updated) => {
    set((state) => ({
      hardwareInventoryList: state.hardwareInventoryList.map((h) => (h.id === id ? { ...h, ...updated } : h)),
    }));
  },

  updateHardwareTag: (id, tag) => {
    set((state) => ({
      hardwareInventoryList: state.hardwareInventoryList.map((h) => (h.id === id ? { ...h, deviceTag: tag } : h)),
    }));
  },

  addInboundAudit: (newAudit) => {
    const id = `RK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-3)}`;
    const record: InboundAuditItem = {
      ...newAudit,
      id,
      status: '待审核',
    };
    set((state) => ({
      inboundAudits: [record, ...state.inboundAudits],
    }));
  },

  approveInboundAudit: (id, auditor) => {
    const now = new Date().toLocaleString();
    set((state) => ({
      inboundAudits: state.inboundAudits.map((a) =>
        a.id === id ? { ...a, status: '审核通过', auditor, auditTime: now } : a
      ),
    }));
  },

  rejectInboundAudit: (id, auditor, reason) => {
    const now = new Date().toLocaleString();
    set((state) => ({
      inboundAudits: state.inboundAudits.map((a) =>
        a.id === id ? { ...a, status: '审核驳回', auditor, auditTime: now, rejectReason: reason } : a
      ),
    }));
  },

  editAndResubmitInboundAudit: (id, updated) => {
    set((state) => ({
      inboundAudits: state.inboundAudits.map((a) =>
        a.id === id ? { ...a, ...updated, status: '待审核', rejectReason: undefined } : a
      ),
    }));
  },

  addBatchTransfer: (rec) => {
    const now = new Date().toLocaleString();
    if (Array.isArray(rec)) {
      const defaultId = `TRF-${Date.now().toString().slice(-8)}`;
      const formatted: TransferRecordItem[] = rec.map((r) => ({
        ...r,
        id: r.id || defaultId,
        transferTime: r.transferTime || now,
      }));
      set((state) => ({
        transferRecords: [...formatted, ...state.transferRecords],
      }));
    } else {
      const id = rec.id || `TRF-${Date.now().toString().slice(-8)}`;
      set((state) => ({
        transferRecords: [{ ...rec, id, transferTime: rec.transferTime || now }, ...state.transferRecords],
      }));
    }
  },

  addSoftwareItems: (newItems) => {
    set((state) => ({
      softwareInventoryList: [...newItems, ...state.softwareInventoryList],
    }));
  },

  addHardwareItems: (newItems) => {
    set((state) => ({
      hardwareInventoryList: [...newItems, ...state.hardwareInventoryList],
    }));
  },

  applyHardwareTransfer: (updates) => {
    if (!updates.length) return;
    const bySn = new Map(updates.map((u) => [u.deviceSn, u]));
    set((state) => ({
      hardwareInventoryList: state.hardwareInventoryList.map((h) => {
        const u = bySn.get(h.deviceSn);
        return u ? { ...h, teamName: u.teamName, usageStatus: u.usageStatus } : h;
      }),
    }));
  },

  addBindRecords: (items) => {
    if (!items.length) return;
    const now = new Date().toLocaleString();
    const records = items.map((it, i) => ({
      ...it,
      id: `BR-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}${i}`,
      actionTime: now,
    }));
    set((state) => ({ bindRecords: [...records, ...state.bindRecords] }));
  },
}));
