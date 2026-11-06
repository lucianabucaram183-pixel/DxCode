import type { TransferAuditRecord, BatchTransferParams } from '../store/useOrgStore';

/** 目标机构（演示数据用） */
const DEMO_TARGET_SH = { id: 'ORG004', name: '上海分公司', pc: '上海分公司', pctr: '华东运营中心', pg: '多鑫集团' };
const DEMO_TARGET_BJ = { id: 'ORG005', name: '北京分公司', pc: '北京分公司', pctr: '华东运营中心', pg: '多鑫集团' };

/** 组装单条审核记录的转移参数（演示行审批通过时可正常落库） */
function mkDemoParams(memberId: string, target: typeof DEMO_TARGET_SH, operator: string): BatchTransferParams {
  return {
    memberIds: [memberId],
    targetOrgId: target.id,
    targetOrgName: target.name,
    parentCompany: target.pc,
    parentCenter: target.pctr,
    parentGroup: target.pg,
    merchantMode: 'follow',
    followMerchantIds: [],
    retainMerchantIds: [],
    effectiveDate: '2026-11-05',
    operator,
  };
}

interface DemoRowInput {
  batchId: string;
  memberId: string;
  account: string;
  name: string;
  phone: string;
  sourceOrgId: string;
  sourceOrgName: string;
  branchOffice: string;
  opsCenter: string;
  parentGroup: string;
  recommender: string;
  merchantCount: number;
  lockCount: number;
  applicant: string;
  submitTime: string;
  status: '待审核' | '审核通过' | '审核驳回';
  auditor: string;
  auditTime: string;
  remark: string;
  target: typeof DEMO_TARGET_SH;
}

function mkDemoRow(input: DemoRowInput): TransferAuditRecord {
  return {
    id: input.batchId,
    account: input.account,
    memberName: input.name,
    phone: input.phone,
    sourceOrgId: input.sourceOrgId,
    sourceOrgName: input.sourceOrgName,
    sourceOrgLevel: '分公司',
    recommender: input.recommender,
    branchOffice: input.branchOffice,
    opsCenter: input.opsCenter,
    parentGroup: input.parentGroup,
    merchantCount: input.merchantCount,
    lockCount: input.lockCount,
    entrySource: '多鑫管理平台',
    applicant: input.applicant,
    submitTime: input.submitTime,
    status: input.status,
    auditor: input.status === '待审核' ? '—' : input.auditor,
    auditTime: input.status === '待审核' ? '—' : input.auditTime,
    remark: input.remark,
    approverOrgId: 'ORG002',
    targetOrgName: input.target.name,
    applyParams: mkDemoParams(input.memberId, input.target, input.applicant),
  };
}

/**
 * 种子数据：仅包含「已办结」的转移审核记录（单条通过/驳回 + 批量通过/驳回）
 * 说明：待审核记录不由审核页预置，需在分公司账号（branch_admin）的
 *      「组织架构管理 > 团队管理 > 批量转移」中载入演示数据并提交后产生，
 *      由审核人在本页审核，避免出现「未做任何操作却已有待审核数据」的情况。
 */
export function buildDemoTransferAuditRecords(): TransferAuditRecord[] {
  return [
    // ── 单条转移 ──
    mkDemoRow({
      batchId: 'TRF-DEMO-B1', memberId: 'M009', account: '13800138009', name: '李娜', phone: '138****0009',
      sourceOrgId: 'ORG005', sourceOrgName: '北京分公司', branchOffice: '北京分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '多鑫集团', merchantCount: 5, lockCount: 3,
      applicant: 'branch_admin', submitTime: '2026-11-01 14:05:00',
      status: '审核通过', auditor: 'op_center_admin', auditTime: '2026-11-02 10:12:00', remark: '审核通过，转移已生效', target: DEMO_TARGET_SH,
    }),
    mkDemoRow({
      batchId: 'TRF-DEMO-C1', memberId: 'M011', account: '13800138011', name: '赵敏', phone: '138****0011',
      sourceOrgId: 'ORG007', sourceOrgName: '杭州分公司', branchOffice: '杭州分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '华东运营中心', merchantCount: 2, lockCount: 1,
      applicant: 'branch_admin', submitTime: '2026-11-01 16:40:00',
      status: '审核驳回', auditor: 'op_center_admin', auditTime: '2026-11-02 11:05:00', remark: '该成员名下商户存在进件异常，暂不同意转移', target: DEMO_TARGET_SH,
    }),
    // ── 批量转移（同一批次多行，提交时间一致）──
    mkDemoRow({
      batchId: 'TRF-DEMO-E1', memberId: 'DEMO-E1', account: '13800138030', name: '许业务员', phone: '138****0030',
      sourceOrgId: 'ORG005', sourceOrgName: '北京分公司', branchOffice: '北京分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '多鑫集团', merchantCount: 7, lockCount: 4,
      applicant: 'branch_admin', submitTime: '2026-10-30 15:00:00',
      status: '审核通过', auditor: 'op_center_admin', auditTime: '2026-11-01 09:40:00', remark: '批量审核通过，转移已生效', target: DEMO_TARGET_SH,
    }),
    mkDemoRow({
      batchId: 'TRF-DEMO-E2', memberId: 'DEMO-E2', account: '13800138031', name: '沈业务员', phone: '138****0031',
      sourceOrgId: 'ORG005', sourceOrgName: '北京分公司', branchOffice: '北京分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '多鑫集团', merchantCount: 2, lockCount: 0,
      applicant: 'branch_admin', submitTime: '2026-10-30 15:00:00',
      status: '审核通过', auditor: 'op_center_admin', auditTime: '2026-11-01 09:40:00', remark: '批量审核通过，转移已生效', target: DEMO_TARGET_SH,
    }),
    mkDemoRow({
      batchId: 'TRF-DEMO-F1', memberId: 'DEMO-F1', account: '13800138032', name: '何业务员', phone: '138****0032',
      sourceOrgId: 'ORG007', sourceOrgName: '杭州分公司', branchOffice: '杭州分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '华东运营中心', merchantCount: 3, lockCount: 2,
      applicant: 'branch_admin', submitTime: '2026-10-31 11:20:00',
      status: '审核驳回', auditor: 'op_center_admin', auditTime: '2026-11-01 16:45:00', remark: '目标机构编制已满，请重新选择接收机构', target: DEMO_TARGET_SH,
    }),
    mkDemoRow({
      batchId: 'TRF-DEMO-F2', memberId: 'DEMO-F2', account: '13800138033', name: '吕业务员', phone: '138****0033',
      sourceOrgId: 'ORG007', sourceOrgName: '杭州分公司', branchOffice: '杭州分公司', opsCenter: '华东运营中心', parentGroup: '多鑫集团',
      recommender: '华东运营中心', merchantCount: 5, lockCount: 1,
      applicant: 'branch_admin', submitTime: '2026-10-31 11:20:00',
      status: '审核驳回', auditor: 'op_center_admin', auditTime: '2026-11-01 16:45:00', remark: '目标机构编制已满，请重新选择接收机构', target: DEMO_TARGET_SH,
    }),
  ];
}
