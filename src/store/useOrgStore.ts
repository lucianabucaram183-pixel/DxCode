import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildDemoTransferAuditRecords } from '../utils/transferAuditDemo';

export interface Organization {
  id: string;
  orgCode: string;
  orgName: string;
  contact: string;
  orgLevel: '集团' | '运营中心' | '分公司';
  orgRelation: string;
  parentCompany: string;
  parentCenter: string;
  parentGroup: string;
  registerTime: string;
  joinPeriod: string;
  directorPool: string;
  status: '在职' | '离职';
  accountStatus: '正常' | '冻结';
  merchantCount?: number;
}

export interface TeamMember {
  id: string;
  name: string;
  account: string;
  phone: string;
  role: string;
  orgId: string;
  orgName: string;
  parentCompany: string;
  parentCenter: string;
  parentGroup: string;
  status: '在职' | '离职';
  accountStatus: '正常' | '冻结';
  businessStatus: '活跃' | '关停';
  joinTime: string;
  /** 推荐方名称 */
  referrerName?: string;
  /** 总入网数 */
  networkCount?: number;
  /** 总锁客数 */
  lockCount?: number;
  suspendReason?: string;
  suspendTime?: string;
  suspendRemark?: string;
  resignReason?: string;
  resignTime?: string;
  resignRemark?: string;
}

export interface Merchant {
  id: string;
  name: string;
  shortName: string;
  belongingChannel: string;
  agent: string;
  type: 'personal' | 'individual' | 'enterprise';
  mcc: string;
  contact: string;
  phone: string;
  status: 'normal' | 'frozen' | 'closed' | 'cancelled';
  onboardTime: string;
  province?: string;
  uscc?: string;
  teamName?: string;
  salesmanName?: string;
  lastTransactionTime?: string;
  settlementType?: 'D0' | 'D1' | 'T1';
  d0Status?: '未开通' | '可申请' | '审核中' | '已开通' | '已拒绝';
  operator?: string;
  operationTime?: string;
}

export interface OperationLogEntry {
  id: string;
  type: 'suspend' | 'restore' | 'transfer' | 'resign' | 'freeze' | 'unfreeze' | 'resetPwd';
  time: string;
  operator: string;
  summary: string;
  scene: 'member' | 'merchant';
  memberId?: string;
  merchantId?: string;
  detail?: { label: string; value: string }[];
}

interface OrgState {
  organizations: Organization[];
  teamMembers: TeamMember[];
  merchants: Merchant[];
  operationLogs: OperationLogEntry[];
  addOperationLog: (log: Omit<OperationLogEntry, 'id' | 'time' | 'operator'>) => void;
  /** 批量写入操作日志（单次 setState，避免 N 次渲染） */
  addOperationLogs: (logs: Omit<OperationLogEntry, 'id' | 'time' | 'operator'>[]) => void;
  /** 批量转移成员：单次 setState 内完成成员/商户/组织统计更新 */
  batchTransferMembers: (params: BatchTransferParams) => void;
  /** 转移审核记录列表 */
  transferAudits: TransferAuditRecord[];
  /** 批量新增转移审核记录（申请提交时调用） */
  addTransferAudits: (records: TransferAuditRecord[]) => void;
  /** 审核通过：记录状态并执行转移落库（成员/商户/统计/日志） */
  approveTransferAudit: (id: string, auditor: string) => void;
  /** 审核驳回：仅记录状态与原因，成员留在原机构 */
  rejectTransferAudit: (id: string, auditor: string, remark: string) => void;
}

/** 批量转移参数（字段口径与单人 handleTransferSuccess 保持一致） */
export interface BatchTransferParams {
  memberIds: string[];
  targetOrgId: string;
  targetOrgName: string;
  parentCompany: string;
  parentCenter: string;
  parentGroup: string;
  merchantMode: 'follow' | 'retain';
  followMerchantIds: string[];
  retainMerchantIds: string[];
  transfereeName?: string;
  effectiveDate: string;
  operator: string;
}

/** 单次转移的日志条目（供批量提交时组装） */
export interface BatchTransferLogItem {
  memberId: string;
  memberName: string;
  summary: string;
  detail: { label: string; value: string }[];
}

export type TransferAuditStatus = '待审核' | '审核通过' | '审核驳回';

/** 批量转移审核记录（申请制：提交生成待审核，审核通过后转移才真正生效） */
export interface TransferAuditRecord {
  id: string;
  /** 被转移成员账号 */
  account: string;
  memberName: string;
  /** 联系人（电话） */
  phone: string;
  sourceOrgId: string;
  /** 机构名称（转移前所属机构） */
  sourceOrgName: string;
  sourceOrgLevel: string;
  /** 推荐方名称 */
  recommender: string;
  branchOffice: string;
  opsCenter: string;
  parentGroup: string;
  /** 总入网数 */
  merchantCount: number;
  /** 总销客数 */
  lockCount: number;
  /** 录入源 */
  entrySource: string;
  /** 申请人（提交操作人） */
  applicant: string;
  submitTime: string;
  status: TransferAuditStatus;
  auditor: string;
  /** 审核时间（待审核时为 '—'） */
  auditTime: string;
  /** 备注（驳回原因等） */
  remark: string;
  /** 审核人所属机构 id（用于审核页面按账号过滤） */
  approverOrgId: string;
  /** 目标机构名称（详情展示） */
  targetOrgName: string;
  /** 审核通过后落库使用的转移参数（含单成员 id 与其名下商户） */
  applyParams: BatchTransferParams;
}

const initialOrganizations: Organization[] = [
  { id: 'ORG001', orgCode: 'G001', orgName: '多鑫集团', contact: '张总', orgLevel: '集团', orgRelation: '总公司', parentCompany: '—', parentCenter: '—', parentGroup: '多鑫集团', registerTime: '2020-01-01 00:00:00', joinPeriod: '永久', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 30 },
  { id: 'ORG002', orgCode: 'OC001', orgName: '华东运营中心', contact: '王总监', orgLevel: '运营中心', orgRelation: '集团直属', parentCompany: '—', parentCenter: '华东运营中心', parentGroup: '多鑫集团', registerTime: '2020-03-15 00:00:00', joinPeriod: '5年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 20 },
  { id: 'ORG003', orgCode: 'OC002', orgName: '华南运营中心', contact: '李总监', orgLevel: '运营中心', orgRelation: '集团直属', parentCompany: '—', parentCenter: '华南运营中心', parentGroup: '多鑫集团', registerTime: '2020-06-01 00:00:00', joinPeriod: '5年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 15 },
  { id: 'ORG004', orgCode: 'BR001', orgName: '上海分公司', contact: '赵经理', orgLevel: '分公司', orgRelation: '隶属华东运营中心', parentCompany: '上海分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', registerTime: '2020-05-10 00:00:00', joinPeriod: '4年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 12 },
  { id: 'ORG005', orgCode: 'BR002', orgName: '北京分公司', contact: '刘经理', orgLevel: '分公司', orgRelation: '隶属华东运营中心', parentCompany: '北京分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', registerTime: '2020-07-20 00:00:00', joinPeriod: '4年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 8 },
  { id: 'ORG006', orgCode: 'BR003', orgName: '深圳分公司', contact: '陈经理', orgLevel: '分公司', orgRelation: '隶属华南运营中心', parentCompany: '深圳分公司', parentCenter: '华南运营中心', parentGroup: '多鑫集团', registerTime: '2020-08-15 00:00:00', joinPeriod: '4年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 7 },
  { id: 'ORG007', orgCode: 'BR004', orgName: '杭州分公司', contact: '周经理', orgLevel: '分公司', orgRelation: '隶属华东运营中心', parentCompany: '杭州分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', registerTime: '2021-01-10 00:00:00', joinPeriod: '3年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 5 },
  { id: 'ORG013', orgCode: 'G002', orgName: '鼎盛集团', contact: '陈总', orgLevel: '集团', orgRelation: '总公司', parentCompany: '—', parentCenter: '—', parentGroup: '鼎盛集团', registerTime: '2020-02-15 00:00:00', joinPeriod: '永久', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 25 },
  { id: 'ORG014', orgCode: 'OC003', orgName: '华北运营中心', contact: '杨总监', orgLevel: '运营中心', orgRelation: '集团直属', parentCompany: '—', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', registerTime: '2020-04-10 00:00:00', joinPeriod: '5年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 15 },
  { id: 'ORG015', orgCode: 'OC004', orgName: '西南运营中心', contact: '何总监', orgLevel: '运营中心', orgRelation: '集团直属', parentCompany: '—', parentCenter: '西南运营中心', parentGroup: '鼎盛集团', registerTime: '2020-05-20 00:00:00', joinPeriod: '5年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 10 },
  { id: 'ORG016', orgCode: 'BR005', orgName: '天津分公司', contact: '马经理', orgLevel: '分公司', orgRelation: '隶属华北运营中心', parentCompany: '天津分公司', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', registerTime: '2020-06-15 00:00:00', joinPeriod: '4年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 8 },
  { id: 'ORG017', orgCode: 'BR006', orgName: '石家庄分公司', contact: '黄经理', orgLevel: '分公司', orgRelation: '隶属华北运营中心', parentCompany: '石家庄分公司', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', registerTime: '2020-07-01 00:00:00', joinPeriod: '4年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 7 },
  { id: 'ORG018', orgCode: 'BR007', orgName: '成都分公司', contact: '赵经理', orgLevel: '分公司', orgRelation: '隶属西南运营中心', parentCompany: '成都分公司', parentCenter: '西南运营中心', parentGroup: '鼎盛集团', registerTime: '2020-08-20 00:00:00', joinPeriod: '4年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 10 },
  { id: 'ORG019', orgCode: 'G003', orgName: '汇通集团', contact: '林总', orgLevel: '集团', orgRelation: '总公司', parentCompany: '—', parentCenter: '—', parentGroup: '汇通集团', registerTime: '2020-03-01 00:00:00', joinPeriod: '永久', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 20 },
  { id: 'ORG020', orgCode: 'OC005', orgName: '华中运营中心', contact: '刘总监', orgLevel: '运营中心', orgRelation: '集团直属', parentCompany: '—', parentCenter: '华中运营中心', parentGroup: '汇通集团', registerTime: '2020-05-10 00:00:00', joinPeriod: '5年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 20 },
  { id: 'ORG021', orgCode: 'BR008', orgName: '武汉分公司', contact: '吴经理', orgLevel: '分公司', orgRelation: '隶属华中运营中心', parentCompany: '武汉分公司', parentCenter: '华中运营中心', parentGroup: '汇通集团', registerTime: '2020-07-15 00:00:00', joinPeriod: '4年', directorPool: 'A类', status: '在职', accountStatus: '正常', merchantCount: 12 },
  { id: 'ORG022', orgCode: 'BR009', orgName: '长沙分公司', contact: '邓经理', orgLevel: '分公司', orgRelation: '隶属华中运营中心', parentCompany: '长沙分公司', parentCenter: '华中运营中心', parentGroup: '汇通集团', registerTime: '2020-09-01 00:00:00', joinPeriod: '3年', directorPool: 'B类', status: '在职', accountStatus: '正常', merchantCount: 8 },
];

const initialTeamMembers: TeamMember[] = [
  { id: 'M001', name: '张总', account: 'A13800138001', phone: '138****0001', role: '集团总裁', orgId: 'ORG001', orgName: '多鑫集团', parentCompany: '—', parentCenter: '—', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-01-01' },
  { id: 'M002', name: '王总监', account: '13800138002', phone: '138****0002', role: '运营总监', orgId: 'ORG002', orgName: '华东运营中心', parentCompany: '—', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-03-15' },
  { id: 'M003', name: '李总监', account: 'B13800138003', phone: '138****0003', role: '运营总监', orgId: 'ORG003', orgName: '华南运营中心', parentCompany: '—', parentCenter: '华南运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '关停', joinTime: '2020-06-01', suspendReason: '风险管控', suspendTime: '2025-07-15 10:30:00', suspendRemark: '该运营中心存在交易异常，暂时关停业务进行排查' },
  { id: 'M004', name: '赵经理', account: '13800138004', phone: '138****0004', role: '分公司经理', orgId: 'ORG004', orgName: '上海分公司', parentCompany: '上海分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-05-10' },
  { id: 'M005', name: '刘经理', account: 'C13800138005', phone: '138****0005', role: '分公司经理', orgId: 'ORG005', orgName: '北京分公司', parentCompany: '北京分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '冻结', businessStatus: '关停', joinTime: '2020-07-20' },
  { id: 'M006', name: '陈经理', account: '13800138006', phone: '138****0006', role: '分公司经理', orgId: 'ORG006', orgName: '深圳分公司', parentCompany: '深圳分公司', parentCenter: '华南运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-08-15' },
  { id: 'M007', name: '周经理', account: 'D13800138007', phone: '138****0007', role: '分公司经理', orgId: 'ORG007', orgName: '杭州分公司', parentCompany: '杭州分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '离职', accountStatus: '冻结', businessStatus: '关停', joinTime: '2021-01-10' },
  { id: 'M008', name: '陈刚', account: '13800138008', phone: '138****0008', role: '业务员', orgId: 'ORG004', orgName: '上海分公司', parentCompany: '上海分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2021-03-01' },
  { id: 'M009', name: '李娜', account: '13800138009', phone: '138****0009', role: '业务员', orgId: 'ORG005', orgName: '北京分公司', parentCompany: '北京分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2021-04-15' },
  { id: 'M010', name: '王强', account: '13800138010', phone: '138****0010', role: '业务员', orgId: 'ORG006', orgName: '深圳分公司', parentCompany: '深圳分公司', parentCenter: '华南运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '关停', joinTime: '2021-05-20', suspendReason: '违规操作', suspendTime: '2025-06-20 14:00:00', suspendRemark: '多次违规操作商户进件流程' },
  { id: 'M011', name: '赵敏', account: '13800138011', phone: '138****0011', role: '业务员', orgId: 'ORG007', orgName: '杭州分公司', parentCompany: '杭州分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2021-06-10' },
  { id: 'M012', name: '孙业务员', account: '13800138012', phone: '138****0012', role: '业务员', orgId: 'ORG004', orgName: '上海分公司', parentCompany: '上海分公司', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '离职', accountStatus: '冻结', businessStatus: '关停', joinTime: '2022-01-05' },
  { id: 'M013', name: '陈总', account: 'G13800138013', phone: '138****0013', role: '集团总裁', orgId: 'ORG013', orgName: '鼎盛集团', parentCompany: '—', parentCenter: '—', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-02-15' },
  { id: 'M014', name: '杨总监', account: '13800138014', phone: '138****0014', role: '运营总监', orgId: 'ORG014', orgName: '华北运营中心', parentCompany: '—', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-04-10' },
  { id: 'M015', name: '何总监', account: 'H13800138015', phone: '138****0015', role: '运营总监', orgId: 'ORG015', orgName: '西南运营中心', parentCompany: '—', parentCenter: '西南运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '冻结', businessStatus: '关停', joinTime: '2020-05-20' },
  { id: 'M016', name: '马经理', account: '13800138016', phone: '138****0016', role: '分公司经理', orgId: 'ORG016', orgName: '天津分公司', parentCompany: '天津分公司', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-06-15' },
  { id: 'M017', name: '黄经理', account: 'I13800138017', phone: '138****0017', role: '分公司经理', orgId: 'ORG017', orgName: '石家庄分公司', parentCompany: '石家庄分公司', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '关停', joinTime: '2020-07-01' },
  { id: 'M018', name: '赵经理', account: '13800138018', phone: '138****0018', role: '分公司经理', orgId: 'ORG018', orgName: '成都分公司', parentCompany: '成都分公司', parentCenter: '西南运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-08-20' },
  { id: 'M019', name: '林总', account: 'J13800138019', phone: '138****0019', role: '集团总裁', orgId: 'ORG019', orgName: '汇通集团', parentCompany: '—', parentCenter: '—', parentGroup: '汇通集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-03-01' },
  { id: 'M020', name: '刘总监', account: '13800138020', phone: '138****0020', role: '运营总监', orgId: 'ORG020', orgName: '华中运营中心', parentCompany: '—', parentCenter: '华中运营中心', parentGroup: '汇通集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-05-10' },
  { id: 'M021', name: '吴经理', account: 'K13800138021', phone: '138****0021', role: '分公司经理', orgId: 'ORG021', orgName: '武汉分公司', parentCompany: '武汉分公司', parentCenter: '华中运营中心', parentGroup: '汇通集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2020-07-15' },
  { id: 'M022', name: '邓经理', account: '13800138022', phone: '138****0022', role: '分公司经理', orgId: 'ORG022', orgName: '长沙分公司', parentCompany: '长沙分公司', parentCenter: '华中运营中心', parentGroup: '汇通集团', status: '离职', accountStatus: '冻结', businessStatus: '关停', joinTime: '2020-09-01' },
  { id: 'M023', name: '钱业务员', account: '13800138023', phone: '138****0023', role: '业务员', orgId: 'ORG001', orgName: '多鑫集团', parentCompany: '—', parentCenter: '—', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2023-02-10' },
  { id: 'M024', name: '刘业务员', account: '13800138024', phone: '138****0024', role: '业务员', orgId: 'ORG002', orgName: '华东运营中心', parentCompany: '—', parentCenter: '华东运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2023-03-15' },
  { id: 'M025', name: '陈业务员', account: '13800138025', phone: '138****0025', role: '业务员', orgId: 'ORG003', orgName: '华南运营中心', parentCompany: '—', parentCenter: '华南运营中心', parentGroup: '多鑫集团', status: '在职', accountStatus: '正常', businessStatus: '关停', joinTime: '2023-05-20', suspendReason: '违规操作', suspendTime: '2025-08-01 10:00:00', suspendRemark: '虚假宣传' },
  { id: 'M026', name: '杨业务员', account: '13800138026', phone: '138****0026', role: '业务员', orgId: 'ORG014', orgName: '华北运营中心', parentCompany: '—', parentCenter: '华北运营中心', parentGroup: '鼎盛集团', status: '在职', accountStatus: '正常', businessStatus: '活跃', joinTime: '2023-06-01' },
];

/** 演示数据补充：推荐方名称、总入网数、总锁客数（按成员索引确定性生成） */
const REFERRER_NAMES = ['多鑫集团', '华东运营中心', '华南运营中心', '华北运营中心', '鼎盛集团', '汇通集团'];
const decoratedTeamMembers: TeamMember[] = initialTeamMembers.map((m, idx) => ({
  ...m,
  referrerName: m.referrerName ?? REFERRER_NAMES[idx % REFERRER_NAMES.length],
  networkCount: m.networkCount ?? 12 + ((idx * 7) % 88),
  lockCount: m.lockCount ?? 3 + ((idx * 5) % 40),
}));

const initialMerchants: Merchant[] = [
  { id: 'M880192301', name: '上海多鑫材料商贸有限公司', shortName: '多鑫材料', belongingChannel: '国通', agent: '华东一级代理', type: 'enterprise', mcc: '5031-五金建材零售', contact: '赵立鑫', phone: '138****9900', status: 'normal', onboardTime: '2025-01-12 10:24:00', province: '兴业银行手续费补贴活动', uscc: '91310000MA1FL4M23Y', teamName: '上海徐汇团队', salesmanName: '陈刚', lastTransactionTime: '2026-07-15 14:32:00', settlementType: 'D0', d0Status: '已开通' },
  { id: 'M880192302', name: '北京鼎盛乾坤餐饮管理公司', shortName: '鼎盛餐饮', belongingChannel: '银盛', agent: '北京朝阳合伙人', type: 'enterprise', mcc: '5812-餐馆', contact: '钱经理', phone: '139****1122', status: 'normal', onboardTime: '2025-02-15 14:32:00', province: '兴业银行手续费补贴活动', uscc: '91110105MA007T8H5B', teamName: '北京朝阳团队', salesmanName: '李娜', lastTransactionTime: '2026-03-01 09:15:00', settlementType: 'T1', d0Status: '可申请' },
  { id: 'M880192303', name: '深圳市南山区极速便利店', shortName: '极速便利', belongingChannel: '拉卡拉', agent: '深圳先锋代理', type: 'individual', mcc: '5411-便利店', contact: '孙老板', phone: '135****8877', status: 'normal', onboardTime: '2025-03-01 09:15:00', province: '兴业银行手续费补贴活动', uscc: '92440300MA5EXY3T96', teamName: '深圳南山团队', salesmanName: '王强', lastTransactionTime: '2025-12-15 16:30:00', settlementType: 'D0', d0Status: '审核中', operator: '李管理员', operationTime: '2026-07-15 10:30:00' },
  { id: 'M880192304', name: '杭州西湖区风味小吃店', shortName: '西湖小吃', belongingChannel: '国通', agent: '浙江大区总代', type: 'individual', mcc: '5814-快餐店', contact: '李四', phone: '136****5544', status: 'closed', onboardTime: '2025-04-18 16:50:00', province: '兴业银行手续费补贴活动', uscc: '92330106MA2H7K0L23', teamName: '杭州西湖团队', salesmanName: '赵敏', lastTransactionTime: '2025-11-12 11:10:00', settlementType: 'T1', d0Status: '未开通', operator: '李管理员', operationTime: '2026-06-20 15:00:00' },
  { id: 'M880192305', name: '个人商户张三五金配件', shortName: '张三五金', belongingChannel: '银盛', agent: '直营运营', type: 'personal', mcc: '5031-五金建材零售', contact: '张三', phone: '150****3322', status: 'normal', onboardTime: '2025-05-20 11:10:00', province: '兴业银行手续费补贴活动', uscc: '310115199208153421', teamName: '上海徐汇团队', salesmanName: '陈刚', lastTransactionTime: '2025-06-01 10:00:00', settlementType: 'D0', d0Status: '已开通' },
  { id: 'M880192306', name: '广州悦途商旅出行服务公司', shortName: '悦途商旅', belongingChannel: '兴业自收单', agent: '华南一级代理', type: 'enterprise', mcc: '4722-旅行社', contact: '吴总', phone: '188****7766', status: 'normal', onboardTime: '2025-06-01 17:35:00', province: '兴业银行手续费补贴活动', uscc: '91440101MA59F8K25D', teamName: '广州天河团队', salesmanName: '刘芳', lastTransactionTime: '', settlementType: 'T1', d0Status: '已拒绝' },
  { id: 'M880192307', name: '成都锦江区美味厨房餐饮', shortName: '美味厨房', belongingChannel: '易生', agent: '四川区域代理', type: 'individual', mcc: '5812-餐馆', contact: '周老板', phone: '137****6655', status: 'cancelled', onboardTime: '2024-12-01 10:00:00', province: '兴业银行手续费补贴活动', uscc: '92510104MA6K9P2L88', teamName: '成都锦江团队', salesmanName: '黄丽', lastTransactionTime: '2025-01-15 14:20:00', settlementType: 'T1', d0Status: '已拒绝', operator: '王管理员', operationTime: '2026-05-01 11:00:00' },
  { id: 'M880192310', name: '苏州工业园区鼎盛贸易有限公司', shortName: '鼎盛贸易', belongingChannel: '国通', agent: '江苏一级代理', type: 'enterprise', mcc: '5031-五金建材零售', contact: '陆经理', phone: '138****2233', status: 'normal', onboardTime: '2025-02-10 09:30:00', province: '兴业银行手续费补贴活动', uscc: '91320505MA1X2Y3K89', teamName: '苏州园区团队', salesmanName: '张伟', lastTransactionTime: '2025-12-20 15:00:00', settlementType: 'D0', d0Status: '已开通' },
  { id: 'M880192311', name: '南京鼓楼区悦心花店', shortName: '悦心花店', belongingChannel: '银盛', agent: '江苏区域代理', type: 'individual', mcc: '5999-其他零售', contact: '陈老板', phone: '139****4455', status: 'normal', onboardTime: '2025-03-05 11:00:00', province: '兴业银行手续费补贴活动', uscc: '92320106MA5N8H2L44', teamName: '南京鼓楼团队', salesmanName: '刘敏', lastTransactionTime: '2025-11-15 10:30:00', settlementType: 'T1', d0Status: '可申请' },
  { id: 'M880192312', name: '武汉武昌区好又多超市', shortName: '好又多超市', belongingChannel: '国通', agent: '湖北区域代理', type: 'individual', mcc: '5411-便利店', contact: '郑老板', phone: '136****7788', status: 'closed', onboardTime: '2025-04-12 14:20:00', province: '兴业银行手续费补贴活动', uscc: '92420106MA3K9M5N77', teamName: '武汉武昌团队', salesmanName: '孙涛', lastTransactionTime: '2025-12-25 16:40:00', settlementType: 'D0', d0Status: '已开通', operator: '李管理员', operationTime: '2026-07-10 14:00:00' },
  { id: 'M880192313', name: '重庆渝中区麻辣鲜香火锅店', shortName: '麻辣鲜香', belongingChannel: '易生', agent: '重庆区域代理', type: 'individual', mcc: '5812-餐馆', contact: '李老板', phone: '137****9900', status: 'closed', onboardTime: '2025-05-08 12:00:00', province: '兴业银行手续费补贴活动', uscc: '92500105MA2P7Q4R66', teamName: '重庆渝中团队', salesmanName: '周杰', lastTransactionTime: '2025-12-18 09:50:00', settlementType: 'T1', d0Status: '未开通', operator: '王管理员', operationTime: '2026-07-05 10:00:00' },
  { id: 'M880192314', name: '天津河西区恒通五金批发', shortName: '恒通五金', belongingChannel: '拉卡拉', agent: '天津区域代理', type: 'enterprise', mcc: '5031-五金建材零售', contact: '马经理', phone: '135****1122', status: 'closed', onboardTime: '2025-01-20 10:00:00', province: '兴业银行手续费补贴活动', uscc: '91120103MA6T8Y9U22', teamName: '天津河西团队', salesmanName: '高峰', lastTransactionTime: '2025-11-30 14:00:00', settlementType: 'D0', d0Status: '已开通', operator: '王管理员', operationTime: '2025-11-30 14:00:00' },
  { id: 'M880192315', name: '西安雁塔区古城客栈', shortName: '古城客栈', belongingChannel: '兴业自收单', agent: '陕西区域代理', type: 'individual', mcc: '4722-旅行社', contact: '郭老板', phone: '138****3344', status: 'normal', onboardTime: '2024-10-15 08:30:00', province: '兴业银行手续费补贴活动', uscc: '92610113MA7V2W5S88', teamName: '西安雁塔团队', salesmanName: '林静', lastTransactionTime: '2025-08-01 12:00:00', settlementType: 'T1', d0Status: '已拒绝', operator: '李管理员', operationTime: '2026-07-20 16:00:00' },
  { id: 'M880192316', name: '佛山禅城区乐刷商贸有限公司', shortName: '乐刷商贸', belongingChannel: '乐刷', agent: '广东区域代理', type: 'enterprise', mcc: '5411-便利店', contact: '吴经理', phone: '139****5566', status: 'closed', onboardTime: '2025-03-10 11:00:00', province: '兴业银行手续费补贴活动', uscc: '91440604MA5K8N2R33', teamName: '佛山禅城团队', salesmanName: '陈刚', lastTransactionTime: '2025-10-15 09:30:00', settlementType: 'D0', d0Status: '已开通', operator: '李管理员', operationTime: '2026-07-08 15:00:00' },
  { id: 'M880192317', name: '郑州金水区中投食品店', shortName: '中投食品', belongingChannel: '中投', agent: '河南区域代理', type: 'individual', mcc: '5814-快餐店', contact: '刘老板', phone: '137****7788', status: 'closed', onboardTime: '2025-04-22 14:00:00', province: '兴业银行手续费补贴活动', uscc: '92410105MA6L9M4S55', teamName: '郑州金水团队', salesmanName: '赵敏', lastTransactionTime: '2025-09-20 16:00:00', settlementType: 'T1', d0Status: '未开通', operator: '王管理员', operationTime: '2026-07-12 11:30:00' },
  { id: 'M880192318', name: '武汉武昌区好又多超市二店', shortName: '好又多超市二店', belongingChannel: '国通', agent: '湖北区域代理', type: 'individual', mcc: '5411-便利店', contact: '郑老板', phone: '136****7799', status: 'normal', onboardTime: '2025-06-15 10:00:00', province: '兴业银行手续费补贴活动', uscc: '92420106MA3K9M5N88', teamName: '武汉武昌团队', salesmanName: '孙涛', lastTransactionTime: '2025-12-28 16:40:00', settlementType: 'D0', d0Status: '已开通' },
  { id: 'M880192319', name: '长沙芙蓉区悦享咖啡馆', shortName: '悦享咖啡', belongingChannel: '银盛', agent: '湖南区域代理', type: 'individual', mcc: '5812-餐馆', contact: '林老板', phone: '139****5577', status: 'normal', onboardTime: '2025-07-20 14:00:00', province: '兴业银行手续费补贴活动', uscc: '92430102MA5N8H2L55', teamName: '长沙芙蓉团队', salesmanName: '吴经理', lastTransactionTime: '2026-01-15 10:30:00', settlementType: 'T1', d0Status: '可申请' },
  { id: 'M880192320', name: '天津和平区兴隆百货商行', shortName: '兴隆百货', belongingChannel: '易生', agent: '天津区域代理', type: 'enterprise', mcc: '5311-百货商场', contact: '张经理', phone: '135****2233', status: 'normal', onboardTime: '2025-08-10 09:00:00', province: '兴业银行手续费补贴活动', uscc: '91120101MA7V2W5S99', teamName: '天津和平团队', salesmanName: '马经理', lastTransactionTime: '2026-02-20 14:20:00', settlementType: 'D0', d0Status: '已开通' },
  { id: 'M880192321', name: '金华市义乌小商品商行（国通-GY测试）', shortName: '义乌小商品', belongingChannel: '国通-GY', agent: '浙江金华代理', type: 'individual', mcc: '5999-其他杂货零售', contact: '周先生', phone: '138****0909', status: 'normal', onboardTime: '2026-02-25 10:00:00', province: '国通-GY消费立减专项', uscc: '92330782MA7X9K1B20', teamName: '华东运营一部', salesmanName: '陈志强', lastTransactionTime: '2026-03-01 11:30:00', settlementType: 'D0', d0Status: '已开通' },
];

const initialOperationLogs: OperationLogEntry[] = [
  {
    id: 'LOG001',
    type: 'transfer',
    time: '2025-08-01 09:15:00',
    operator: '系统管理员',
    summary: '从鼎盛集团调岗至 多鑫集团（集团总裁）',
    scene: 'member',
    memberId: 'M001',
    detail: [
      { label: '原属团队', value: '鼎盛集团' },
      { label: '目标团队', value: '多鑫集团' },
      { label: '新岗位', value: '集团总裁' },
      { label: '生效日期', value: '2025-08-01' },
      { label: '商户处理', value: '跟随调岗 3 家商户至目标团队' },
      { label: '业绩切割', value: '按 2025-08-01 自动切割业绩数据' },
    ],
  },
  {
    id: 'LOG002',
    type: 'freeze',
    time: '2025-05-12 11:30:00',
    operator: '风控专员小李',
    summary: '账户关停：检测到异常登录行为',
    scene: 'member',
    memberId: 'M001',
    detail: [
      { label: '原账户状态', value: '正常' },
      { label: '新账户状态', value: '关停' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '关停原因', value: '检测到异地异常登录，系统自动风控' },
      { label: '恢复方式', value: '需联系管理员核实身份后手动恢复' },
    ],
  },
  {
    id: 'LOG003',
    type: 'unfreeze',
    time: '2025-05-12 14:20:00',
    operator: '系统管理员',
    summary: '账户恢复：身份核实通过',
    scene: 'member',
    memberId: 'M001',
    detail: [
      { label: '原账户状态', value: '关停' },
      { label: '新账户状态', value: '正常' },
      { label: '业务状态联动', value: '业务状态恢复为 活跃' },
      { label: '恢复备注', value: '核实为本人登录，解除关停' },
    ],
  },
  {
    id: 'LOG010',
    type: 'suspend',
    time: '2025-07-15 10:30:00',
    operator: '风控经理老陈',
    summary: '业务关停：交易异常风险管控',
    scene: 'member',
    memberId: 'M003',
    detail: [
      { label: '原业务状态', value: '活跃' },
      { label: '新业务状态', value: '关停' },
      { label: '在职状态', value: '在职（未变动）' },
      { label: '账户状态', value: '正常（未变动）' },
      { label: '关停原因', value: '风险管控' },
      { label: '关停备注', value: '该运营中心存在交易异常，暂时关停业务进行排查' },
      { label: '系统提示', value: '关停后成员仍可登录系统，但无法进行展业操作' },
    ],
  },
  {
    id: 'LOG011',
    type: 'freeze',
    time: '2025-04-08 16:45:00',
    operator: '风控专员小李',
    summary: '账户冻结：风控规则命中 高风险商户',
    scene: 'member',
    memberId: 'M003',
    detail: [
      { label: '原账户状态', value: '正常' },
      { label: '新账户状态', value: '冻结' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '冻结原因', value: '名下商户触发高风险规则 R-203' },
    ],
  },
  {
    id: 'LOG012',
    type: 'unfreeze',
    time: '2025-04-10 09:00:00',
    operator: '风控经理老陈',
    summary: '账户解冻：风控排查完成',
    scene: 'member',
    memberId: 'M003',
    detail: [
      { label: '原账户状态', value: '冻结' },
      { label: '新账户状态', value: '正常' },
      { label: '业务状态联动', value: '业务状态恢复为 活跃' },
      { label: '解冻备注', value: '商户风控排查完成，风险已解除' },
    ],
  },
  {
    id: 'LOG020',
    type: 'freeze',
    time: '2025-07-20 13:20:00',
    operator: '系统管理员',
    summary: '账户冻结：违规为亲属商户办理进件',
    scene: 'member',
    memberId: 'M005',
    detail: [
      { label: '原账户状态', value: '正常' },
      { label: '新账户状态', value: '冻结' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '冻结原因', value: '违规操作：为亲属商户办理进件，违反公司合规规定' },
    ],
  },
  {
    id: 'LOG030',
    type: 'resign',
    time: '2025-03-10 15:00:00',
    operator: 'HR 王主管',
    summary: '办理离职：个人原因主动辞职',
    scene: 'member',
    memberId: 'M007',
    detail: [
      { label: '原在职状态', value: '在职' },
      { label: '新在职状态', value: '离职' },
      { label: '账户状态联动', value: '账户同步变更为 冻结' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '离职日期', value: '2025-03-10' },
      { label: '离职原因', value: '个人原因' },
      { label: '商户转移', value: '名下 5 家商户全部移交至 陈刚（13800138008）' },
    ],
  },
  {
    id: 'LOG031',
    type: 'transfer',
    time: '2024-09-01 08:00:00',
    operator: '系统管理员',
    summary: '从上海徐汇团队调岗至 杭州分公司（分公司经理）',
    scene: 'member',
    memberId: 'M007',
    detail: [
      { label: '原属团队', value: '上海徐汇团队' },
      { label: '目标团队', value: '杭州分公司' },
      { label: '新岗位', value: '分公司经理' },
      { label: '生效日期', value: '2024-09-01' },
      { label: '商户处理', value: '留存 2 家商户给原团队接管人 陈刚，其余 3 家跟随' },
      { label: '业绩切割', value: '按 2024-09-01 自动切割业绩数据' },
    ],
  },
  {
    id: 'LOG040',
    type: 'suspend',
    time: '2025-06-20 14:00:00',
    operator: '风控经理老陈',
    summary: '业务关停：多次违规进件操作',
    scene: 'member',
    memberId: 'M010',
    detail: [
      { label: '原业务状态', value: '活跃' },
      { label: '新业务状态', value: '关停' },
      { label: '关停原因', value: '违规操作' },
      { label: '关停备注', value: '多次违规操作商户进件流程，已约谈3次未见改善' },
      { label: '系统提示', value: '关停后成员仍可登录系统，但无法进行展业操作' },
    ],
  },
  {
    id: 'LOG041',
    type: 'restore',
    time: '2025-05-15 10:00:00',
    operator: '分公司陈经理',
    summary: '业务恢复：违规问题已整改',
    scene: 'member',
    memberId: 'M010',
    detail: [
      { label: '原业务状态', value: '关停' },
      { label: '新业务状态', value: '活跃' },
      { label: '历史关停记录', value: '2025-04-20 违规操作 关停' },
      { label: '恢复原因', value: '问题已整改' },
      { label: '系统提示', value: '恢复后成员可正常进行展业操作' },
    ],
  },
  {
    id: 'LOG042',
    type: 'suspend',
    time: '2025-04-20 09:30:00',
    operator: '分公司陈经理',
    summary: '业务关停：商户资料虚假',
    scene: 'member',
    memberId: 'M010',
    detail: [
      { label: '原业务状态', value: '活跃' },
      { label: '新业务状态', value: '关停' },
      { label: '关停原因', value: '业绩不达标' },
      { label: '关停备注', value: '连续3个月未完成业绩指标' },
    ],
  },
  {
    id: 'LOG050',
    type: 'resign',
    time: '2025-02-28 17:30:00',
    operator: 'HR 王主管',
    summary: '办理离职：合同到期未续签',
    scene: 'member',
    memberId: 'M012',
    detail: [
      { label: '原在职状态', value: '在职' },
      { label: '新在职状态', value: '离职' },
      { label: '账户状态联动', value: '账户同步变更为 冻结' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '离职日期', value: '2025-02-28' },
      { label: '离职原因', value: '合同到期' },
      { label: '商户转移', value: '名下商户全部留在原团队（放弃商户）' },
    ],
  },
  {
    id: 'LOG060',
    type: 'freeze',
    time: '2025-08-05 11:00:00',
    operator: '系统管理员',
    summary: '账户冻结：疑似账户盗用',
    scene: 'member',
    memberId: 'M015',
    detail: [
      { label: '原账户状态', value: '正常' },
      { label: '新账户状态', value: '冻结' },
      { label: '业务状态联动', value: '业务状态同步变更为 关停' },
      { label: '冻结原因', value: '多地同时登录，疑似账户被盗' },
    ],
  },
  {
    id: 'LOG101',
    type: 'transfer',
    time: '2025-03-10 15:00:00',
    operator: 'HR 王主管',
    summary: '业务员移交：周经理（离职） → 陈刚',
    scene: 'merchant',
    merchantId: 'M-001',
    detail: [
      { label: '原业务员', value: '周经理（D13800138007）' },
      { label: '接管业务员', value: '陈刚（13800138008）' },
      { label: '移交原因', value: '周经理办理离职（个人原因主动辞职）' },
      { label: '商户团队归属', value: '杭州分公司 → 上海徐汇团队' },
      { label: '业绩切割', value: '按 2025-03-10 自动切割业绩归属' },
    ],
  },
  {
    id: 'LOG102',
    type: 'transfer',
    time: '2024-09-01 08:00:00',
    operator: '系统管理员',
    summary: '业务员移交：周经理（调岗） → 陈刚',
    scene: 'merchant',
    merchantId: 'M-002',
    detail: [
      { label: '原业务员', value: '周经理（D13800138007）' },
      { label: '接管业务员', value: '陈刚（13800138008）' },
      { label: '移交原因', value: '周经理从上海徐汇团队调岗至杭州分公司（留存商户模式）' },
      { label: '商户团队归属', value: '上海徐汇团队（不变）' },
      { label: '业绩切割', value: '按 2024-09-01 自动切割业绩归属' },
    ],
  },
  {
    id: 'LOG103',
    type: 'suspend',
    time: '2025-07-15 10:30:00',
    operator: '风控经理老陈',
    summary: '关联业务关停：所属业务员 李总监 被关停',
    scene: 'merchant',
    merchantId: 'M-004',
    detail: [
      { label: '商户原业务员', value: '李总监（B13800138003）' },
      { label: '关停原因', value: '所属业务员业务被关停（风险管控）' },
      { label: '商户状态', value: '正常（未冻结）' },
      { label: '商户展业', value: '暂停展业，待业务员分配' },
      { label: '商户后续', value: '待业务员恢复或分配新业务员后恢复' },
    ],
  },
  {
    id: 'LOG104',
    type: 'restore',
    time: '2025-05-15 10:00:00',
    operator: '分公司陈经理',
    summary: '关联业务恢复：所属业务员 王强 被恢复',
    scene: 'merchant',
    merchantId: 'M-004',
    detail: [
      { label: '商户原业务员', value: '王强（13800138010）' },
      { label: '恢复原因', value: '所属业务员业务已恢复（问题已整改）' },
      { label: '商户状态', value: '正常（未变动）' },
      { label: '商户展业', value: '已恢复正常展业' },
    ],
  },
  {
    id: 'LOG105',
    type: 'resign',
    time: '2025-02-28 17:30:00',
    operator: 'HR 王主管',
    summary: '业务员离职放弃：孙业务员（离职）留在原团队',
    scene: 'merchant',
    merchantId: 'M-005',
    detail: [
      { label: '原业务员', value: '孙业务员（13800138012）' },
      { label: '接管业务员', value: '暂未分配（待上级指定）' },
      { label: '移交原因', value: '孙业务员合同到期办理离职（放弃商户模式）' },
      { label: '商户团队归属', value: '上海浦东团队（不变）' },
      { label: '后续处理', value: '待分公司经理分配新的业务员接管' },
    ],
  },
  {
    id: 'LOG106',
    type: 'freeze',
    time: '2025-07-20 13:20:00',
    operator: '系统管理员',
    summary: '关联账户冻结：所属业务员 刘经理 被冻结',
    scene: 'merchant',
    merchantId: 'M-006',
    detail: [
      { label: '商户原业务员', value: '刘经理（C13800138005）' },
      { label: '冻结原因', value: '所属业务员账户被冻结（违规操作）' },
      { label: '商户状态', value: '正常（商户未冻结）' },
      { label: '商户后续', value: '等待业务员解冻或分配新业务员' },
    ],
  },
  {
    id: 'LOG107',
    type: 'transfer',
    time: '2025-08-01 09:15:00',
    operator: '系统管理员',
    summary: '业务员跟随调岗：张总 从鼎盛集团调岗至 多鑫集团',
    scene: 'merchant',
    merchantId: 'M-007',
    detail: [
      { label: '原业务员', value: '张总（A13800138001）' },
      { label: '新业务员（跟随）', value: '张总（A13800138001）' },
      { label: '移交原因', value: '张总调岗（跟随调岗模式）' },
      { label: '商户团队归属', value: '鼎盛集团 → 多鑫集团' },
      { label: '业绩切割', value: '按 2025-08-01 自动切割业绩归属' },
    ],
  },
];

export const useOrgStore = create<OrgState>()(
  persist(
    (set, get) => ({
  organizations: initialOrganizations,
  teamMembers: decoratedTeamMembers,
  merchants: initialMerchants,
  operationLogs: initialOperationLogs,

  addOperationLog: (log) => {
    const newLog: OperationLogEntry = {
      ...log,
      id: `LOG${Date.now().toString().slice(-8)}`,
      time: new Date().toISOString().replace('T', ' ').slice(0, 19),
      operator: '系统管理员',
    };
    set((state) => ({ operationLogs: [newLog, ...state.operationLogs] }));
  },

  addOperationLogs: (logs) => {
    if (logs.length === 0) return;
    const stamp = Date.now().toString().slice(-8);
    const time = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const newLogs: OperationLogEntry[] = logs.map((log, index) => ({
      ...log,
      id: `LOG${stamp}${index}`,
      time,
      operator: '系统管理员',
    }));
    set((state) => ({ operationLogs: [...newLogs, ...state.operationLogs] }));
  },

  batchTransferMembers: (params) => {
    const {
      memberIds,
      targetOrgId,
      targetOrgName,
      parentCompany,
      parentCenter,
      parentGroup,
      merchantMode,
      followMerchantIds,
      retainMerchantIds,
      transfereeName,
      effectiveDate,
      operator,
    } = params;

    set((state) => {
      const memberIdSet = new Set(memberIds);
      const transferring = state.teamMembers.filter((m) => memberIdSet.has(m.id));
      if (transferring.length === 0) return state;

      // 1) 更新成员归属
      const updatedTeamMembers = state.teamMembers.map((m) =>
        memberIdSet.has(m.id)
          ? {
              ...m,
              orgId: targetOrgId,
              orgName: targetOrgName,
              parentCompany,
              parentCenter,
              parentGroup,
            }
          : m
      );

      // 2) 更新商户归属（口径与单人调岗一致）
      const transferringNames = new Set(transferring.map((m) => m.name));
      let updatedMerchants = state.merchants;
      if (merchantMode === 'follow') {
        updatedMerchants = state.merchants.map((m) =>
          transferringNames.has(m.salesmanName || '')
            ? { ...m, teamName: targetOrgName }
            : m
        );
      } else {
        const retainSet = new Set(retainMerchantIds);
        updatedMerchants = state.merchants.map((m) => {
          if (retainSet.has(m.id)) {
            return { ...m, salesmanName: transfereeName || m.salesmanName };
          }
          if (transferringNames.has(m.salesmanName || '')) {
            return { ...m, teamName: targetOrgName };
          }
          return m;
        });
      }

      // 3) 聚合各组织的统计增减（先算 delta 再映射，避免逐成员遍历组织）
      const followSet = new Set(followMerchantIds);
      const followCountBySalesman = new Map<string, number>();
      if (merchantMode === 'follow') {
        state.merchants.forEach((mc) => {
          if (followSet.has(mc.id) && mc.salesmanName) {
            followCountBySalesman.set(mc.salesmanName, (followCountBySalesman.get(mc.salesmanName) || 0) + 1);
          }
        });
      }

      const branchIdByName = new Map<string, string>();
      const centerIdByName = new Map<string, string>();
      const groupIdByName = new Map<string, string>();
      state.organizations.forEach((o) => {
        if (o.orgLevel === '分公司') branchIdByName.set(o.orgName, o.id);
        if (o.orgLevel === '运营中心') centerIdByName.set(o.orgName, o.id);
        if (o.orgLevel === '集团') groupIdByName.set(o.orgName, o.id);
      });

      const deltaByOrg = new Map<string, number>();
      const collectOrgChain = (orgId: string, parentCp: string, parentOc: string, parentGr: string): string[] =>
        [
          orgId,
          branchIdByName.get(parentCp),
          centerIdByName.get(parentOc),
          groupIdByName.get(parentGr),
        ].filter((id): id is string => Boolean(id));

      const followMerchantCount = followSet.size;
      const retainMerchantCount = new Set(retainMerchantIds).size;
      transferring.forEach((m) => {
        if (m.orgId === targetOrgId) return;
        // 跟随模式下商户随成员一起转移；留存模式下商户留在原上级，仅成员数变化
        const movingCount = 1 + (merchantMode === 'follow' ? followCountBySalesman.get(m.name) || 0 : 0);
        collectOrgChain(m.orgId, m.parentCompany, m.parentCenter, m.parentGroup).forEach((id) =>
          deltaByOrg.set(id, (deltaByOrg.get(id) || 0) - movingCount)
        );
        collectOrgChain(targetOrgId, parentCompany, parentCenter, parentGroup).forEach((id) =>
          deltaByOrg.set(id, (deltaByOrg.get(id) || 0) + movingCount)
        );
      });

      const updatedOrganizations = state.organizations.map((o) => {
        const delta = deltaByOrg.get(o.id);
        if (!delta) return o;
        return { ...o, merchantCount: Math.max(0, (o.merchantCount || 0) + delta) };
      });

      console.log(
        `[批量转移] ${transferring.length} 名成员从 ${transferring[0].orgName}转移至 ${targetOrgName}，` +
          `商户处理：${merchantMode === 'follow' ? `跟随 ${followMerchantCount} 家` : `留存 ${retainMerchantCount} 家给 ${transfereeName || '—'}`}，` +
          `生效日期 ${effectiveDate}，操作人 ${operator}`
      );

      return {
        teamMembers: updatedTeamMembers,
        merchants: updatedMerchants,
        organizations: updatedOrganizations,
      };
    });
  },

  transferAudits: buildDemoTransferAuditRecords(),

  addTransferAudits: (records) => {
    if (records.length === 0) return;
    set((state) => ({ transferAudits: [...records, ...state.transferAudits] }));
  },

  approveTransferAudit: (id, auditor) => {
    const record = get().transferAudits.find((r) => r.id === id);
    if (!record || record.status !== '待审核') return;

    // 先基于转移前状态组装操作日志（原属团队信息需在落库前快照）
    const memberMap = new Map<string, TeamMember>(
      get().teamMembers.map((m) => [m.id, m] as [string, TeamMember])
    );
    const memberId = record.applyParams.memberIds[0];
    const member = memberMap.get(memberId);
    const logs: Omit<OperationLogEntry, 'id' | 'time' | 'operator'>[] = [];
    if (member) {
      logs.push({
        type: 'transfer',
        summary: `批量转移（审核通过）：从${member.orgName} 至 ${record.targetOrgName}`,
        scene: 'member',
        memberId: member.id,
        detail: [
          { label: '原属团队', value: member.orgName },
          { label: '目标团队', value: record.targetOrgName },
          { label: '批量转移方式', value: '表格导入批量转移（上级审核通过）' },
          { label: '生效日期', value: record.applyParams.effectiveDate },
          { label: '审核人', value: auditor },
        ],
      });
    }

    // 执行转移落库（成员归属 / 商户跟随 / 组织统计），再写日志与审核状态
    get().batchTransferMembers(record.applyParams);
    if (logs.length > 0) get().addOperationLogs(logs);

    set((state) => ({
      transferAudits: state.transferAudits.map((r) =>
        r.id === id
          ? {
              ...r,
              status: '审核通过' as TransferAuditStatus,
              auditor,
              auditTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
              remark: r.remark || '审核通过，转移已生效',
            }
          : r
      ),
    }));
  },

  rejectTransferAudit: (id, auditor, remark) => {
    set((state) => ({
      transferAudits: state.transferAudits.map((r) =>
        r.id === id && r.status === '待审核'
          ? {
              ...r,
              status: '审核驳回' as TransferAuditStatus,
              auditor,
              auditTime: new Date().toISOString().replace('T', ' ').slice(0, 19),
              remark: remark || '审核驳回，成员留在原机构',
            }
          : r
      ),
    }));
  },
    }),
    {
      // v2：清理旧版演示/残留数据（含历史提交的待审核申请），审核页初始仅保留已办结记录
      name: 'dxcl_org_storage_v2',
      // 仅持久化业务数据（动作函数不入库）
      partialize: (state) => ({
        organizations: state.organizations,
        teamMembers: state.teamMembers,
        merchants: state.merchants,
        operationLogs: state.operationLogs,
        transferAudits: state.transferAudits,
      }),
      /**
       * 合并策略：存量数据优先（保留用户提交申请、审核落库后的结果），
       * 初始种子数据仅用于补齐存量中缺失的项，避免重复。
       */
      merge: (persistedState: any, currentState: any) => {
        const saved = persistedState || {};
        const mergeById = <T extends { id: string }>(seed: T[], savedList: T[] | undefined): T[] => {
          if (!savedList || savedList.length === 0) return seed;
          const savedIds = new Set(savedList.map((x) => x.id));
          const missingSeed = seed.filter((x) => !savedIds.has(x.id));
          return [...savedList, ...missingSeed];
        };
        return {
          ...currentState,
          ...saved,
          organizations: mergeById(currentState.organizations, saved.organizations),
          teamMembers: mergeById(currentState.teamMembers, saved.teamMembers),
          merchants: mergeById(currentState.merchants, saved.merchants),
          operationLogs: mergeById(currentState.operationLogs, saved.operationLogs),
          transferAudits: mergeById(currentState.transferAudits, saved.transferAudits),
        };
      },
    }
  )
);