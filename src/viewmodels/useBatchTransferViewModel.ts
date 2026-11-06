import { useCallback, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import type { Organization, TeamMember, Merchant, TransferAuditRecord } from '../store/useOrgStore';
import {
  parseTransferWorkbook,
  validateTransferRows,
  exportRejectedRows,
  buildDemoTransferRows,
  type RejectedTransferRow,
  type TransferableRow,
} from '../utils/teamTransferImport';

/** 批量转移弹窗步骤（校验结果与转移设置合并为同一步） */
export type BatchTransferStep = 'upload' | 'verify' | 'confirm' | 'result';

/** 提交结果 */
export interface BatchTransferSubmitResult {
  /** 成功转移人数 */
  successCount: number;
  /** 跳过人数 */
  skippedCount: number;
  /** 同步转移的商户数（商户/库存/业绩等资源全部跟随） */
  followMerchantCount: number;
  /** 接收机构名称 */
  targetOrgName: string;
  /** 来源上级名称 */
  sourceOrgName: string;
  /** 生效日期 */
  effectiveDate: string;
  /** 操作人 */
  operator: string;
  /** 是否需要上级审核（集团角色操作无需审核） */
  needsApproval: boolean;
  /** 审核说明文案 */
  approvalText: string;
  /** 不可转移明细（结果页可导出） */
  rejected: RejectedTransferRow[];
}

/** 当前操作人机构信息（用于直属上级权限校验与同集团限制） */
export interface OperatorOrgInfo {
  orgId?: string;
  orgName?: string;
  orgLevel?: string;
}

export interface UseBatchTransferViewModel {
  /** 当前所处步骤 */
  step: BatchTransferStep;
  /** 上传的文件名 */
  fileName: string;
  /** 可转移清单 */
  transferable: TransferableRow[];
  /** 不可转移清单 */
  rejected: RejectedTransferRow[];
  /** 表格有效数据行数 */
  totalRows: number;
  /** 来源上级（=当前操作人所属机构） */
  sourceOrgId: string;
  sourceOrgName: string;
  /** 选中的目标机构 */
  targetOrg: Organization | null;
  targetCascaderValue: string[];
  /** 同集团下可选的目标机构（排除来源上级） */
  targetOptions: Organization[];
  /** 所属集团名称 */
  allowedGroup: string;
  /** 生效日期 */
  effectiveDate: dayjs.Dayjs;
  /** 转移名单成员的商户总数（资源同步转移） */
  totalMerchantCount: number;
  /** 是否需要上级审核（集团角色操作无需审核） */
  needsApproval: boolean;
  /** 审核说明文案 */
  approvalText: string;
  /** 审核人称谓（集团操作无需审核） */
  approverTitle: string;
  /** 读取文件并校验 */
  handleFileChange: (file: File) => void;
  /** 载入演示数据（仅供原型演示，无需上传文件） */
  loadDemoData: () => void;
  /** 导出不可转移明细 */
  handleExportRejected: () => void;
  /** 设置目标机构 */
  handleTargetChange: (org: Organization | null, path: string[]) => void;
  /** 离开当前步骤（返回禁用原因字符串，空串=可进入） */
  getStepBlockReason: (next: BatchTransferStep) => string;
  /** 前往下一步 */
  handleNext: () => void;
  /** 返回上一步 */
  handlePrev: () => void;
  /** 提交（由页面注入落库动作；需上级审核时另注入审核记录提交动作） */
  submit: (apply: (params: SubmitParams) => void, submitForAudit?: (records: TransferAuditRecord[]) => void) => void;
  /** 提交结果 */
  result: BatchTransferSubmitResult | null;
  /** 重置全部状态 */
  reset: () => void;
  /** 视图层直接绑定的 setter */
  setEffectiveDate: (date: dayjs.Dayjs) => void;
}

/** 落库参数 */
export interface SubmitParams {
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

const STEP_ORDER: BatchTransferStep[] = ['upload', 'verify', 'confirm', 'result'];

/**
 * 批量转移 ViewModel：
 * 负责「上传 → 校验与设置 → 确认 → 结果」的状态机、直属上级权限校验、
 * 同集团目标过滤、审核标识与提交编排；纯数据逻辑与 React 视图解耦。
 *
 * 业务规则：
 * 1. 只有业务员的直属上级（当前操作人所辖机构）可操作转移其业务员；
 * 2. 目标机构必须与操作人同属一个集团；
 * 3. 转移为申请制：需操作人的上级审核，集团角色操作无需审核；
 * 4. 转移后业务员名下全部资源（商户、库存、业绩等）同步转移；
 * 5. 无需填写转移原因。
 */
export function useBatchTransferViewModel(
  members: TeamMember[],
  merchants: Merchant[],
  organizations: Organization[],
  currentUserName: string,
  /** 当前操作人机构信息（直属上级权限与同集团限制依据） */
  operatorOrg: OperatorOrgInfo | null,
  /** 注入演示成员（仅演示用）：由页面注入，返回注入后的成员列表 */
  ensureDemoMembers?: (members: TeamMember[], merchants: Merchant[], operatorOrgId?: string) => TeamMember[]
): UseBatchTransferViewModel {
  const [step, setStep] = useState<BatchTransferStep>('upload');
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<{ rowNo: number; name: string; account: string; orgName: string }[]>([]);
  const [targetOrg, setTargetOrg] = useState<Organization | null>(null);
  const [targetCascaderValue, setTargetCascaderValue] = useState<string[]>([]);
  const [effectiveDate, setEffectiveDate] = useState<dayjs.Dayjs>(dayjs());
  const [result, setResult] = useState<BatchTransferSubmitResult | null>(null);

  /** 成员名下商户数量索引 */
  const merchantCountBySalesman = useMemo(() => {
    const map = new Map<string, number>();
    merchants.forEach((mc) => {
      if (!mc.salesmanName) return;
      map.set(mc.salesmanName, (map.get(mc.salesmanName) || 0) + 1);
    });
    return map;
  }, [merchants]);

  /** 校验结果：目标机构变化时需重新判定「已在目标上级」，故将 targetOrgId 作为依赖 */
  const validation = useMemo(
    () =>
      validateTransferRows(rows, members, merchantCountBySalesman, {
        operatorOrgId: operatorOrg?.orgId,
        operatorOrgName: operatorOrg?.orgName,
        targetOrgId: targetOrg?.id,
      }),
    [rows, members, merchantCountBySalesman, operatorOrg?.orgId, operatorOrg?.orgName, targetOrg?.id]
  );

  const { transferable, rejected, sourceOrgId, sourceOrgName } = validation;

  /** 操作人在组织表中的完整信息（用于取所属集团） */
  const operatorOrgFull = useMemo(
    () => organizations.find((o) => o.id === operatorOrg?.orgId) || null,
    [organizations, operatorOrg?.orgId]
  );

  /** 所属集团：优先取操作人机构的集团；无则取可转移成员的集团 */
  const allowedGroup = useMemo(() => {
    if (operatorOrgFull?.parentGroup && operatorOrgFull.parentGroup !== '—') return operatorOrgFull.parentGroup;
    return transferable[0]?.member.parentGroup || '';
  }, [operatorOrgFull, transferable]);

  /** 目标机构可选项：仅同一集团下的机构，并排除来源上级 */
  const targetOptions = useMemo(() => {
    const pool = allowedGroup ? organizations.filter((o) => o.parentGroup === allowedGroup) : organizations;
    return pool.filter((o) => o.id !== sourceOrgId);
  }, [organizations, allowedGroup, sourceOrgId]);

  /** 是否需要上级审核：集团角色操作无需审核 */
  const needsApproval = (operatorOrg?.orgLevel || '') !== '集团';
  const approvalText = needsApproval
    ? '本次转移为申请，需操作人的上级审核通过后生效'
    : '集团角色操作，无需审核，转移立即生效';

  /** 审核人称谓：集团操作无需审核；否则取操作人的上级机构负责人称谓 */
  const approverTitle = useMemo(() => {
    if (!needsApproval) return '无需审核';
    const parentName = operatorOrgFull?.parentCompany && operatorOrgFull.parentCompany !== '—' ? operatorOrgFull.parentCompany : '';
    if (!parentName) return '上级审核人';
    const parentOrg = organizations.find((o) => o.orgName === parentName);
    const level = parentOrg?.orgLevel || operatorOrgFull?.orgLevel || '';
    const map: Record<string, string> = {
      集团: '集团责任人',
      运营中心: '运营中心负责人',
      分公司: '分公司负责人',
      团队: '团队负责人',
    };
    return map[level] || '上级审核人';
  }, [needsApproval, operatorOrgFull, organizations]);

  /** 审核人所属机构 id：取操作人机构的直属上级（团队→分公司、分公司→运营中心、运营中心→集团） */
  const approverOrgId = useMemo(() => {
    if (!needsApproval || !operatorOrgFull) return '';
    const level = operatorOrgFull.orgLevel;
    const parentName =
      level === '团队'
        ? operatorOrgFull.parentCompany
        : level === '分公司'
        ? operatorOrgFull.parentCenter
        : level === '运营中心'
        ? operatorOrgFull.parentGroup
        : '';
    if (!parentName || parentName === '—') return '';
    return organizations.find((o) => o.orgName === parentName)?.id || '';
  }, [needsApproval, operatorOrgFull, organizations]);

  /** 转移名单成员的商户合计（资源同步转移） */
  const totalMerchantCount = useMemo(
    () => transferable.reduce((sum, r) => sum + r.merchantCount, 0),
    [transferable]
  );

  const handleFileChange = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result;
        if (!(data instanceof ArrayBuffer)) {
          console.error('[批量转移] 文件读取失败：无法获取二进制内容');
          return;
        }
        const parsed = parseTransferWorkbook(data);
        console.log(`[批量转移] 解析文件 ${file.name}，有效数据行 ${parsed.length} 行`);
        setFileName(file.name);
        setRows(parsed);
        setTargetOrg(null);
        setTargetCascaderValue([]);
        setStep('verify');
      };
      reader.onerror = () => console.error('[批量转移] 文件读取失败', reader.error);
      reader.readAsArrayBuffer(file);
    },
    []
  );

  const handleExportRejected = useCallback(() => {
    exportRejectedRows(rejected);
  }, [rejected]);

  /** 载入演示数据：注入演示成员后直接跳过上传环节，便于原型演示校验清单 */
  const loadDemoData = useCallback(() => {
    const scoped = ensureDemoMembers ? ensureDemoMembers(members, merchants, operatorOrg?.orgId) : members;
    const demoRows = buildDemoTransferRows(scoped, operatorOrg?.orgId);
    setRows(demoRows);
    setFileName('演示数据（无需上传文件）');
    setTargetOrg(null);
    setTargetCascaderValue([]);
    setStep('verify');
  }, [members, merchants, ensureDemoMembers, operatorOrg?.orgId]);

  const handleTargetChange = useCallback((org: Organization | null, path: string[]) => {
    setTargetOrg(org);
    setTargetCascaderValue(path);
  }, []);

  /** 表单级校验：返回禁用原因（空串代表通过） */
  const getFormBlockReason = useCallback((): string => {
    if (transferable.length === 0) return '没有可转移的业务员，请检查上传的表格';
    if (!targetOrg) return '请选择接收机构';
    if (allowedGroup && targetOrg.parentGroup !== allowedGroup) {
      return `只能转移给同一集团（${allowedGroup}）下的机构`;
    }
    return '';
  }, [transferable.length, targetOrg, allowedGroup]);

  const getStepBlockReason = useCallback(
    (next: BatchTransferStep): string => {
      if (next === 'verify' || next === 'confirm' || next === 'result') {
        if (transferable.length === 0) return '没有可转移的业务员，请重新上传表格';
      }
      if (next === 'confirm' || next === 'result') {
        return getFormBlockReason();
      }
      return '';
    },
    [transferable.length, getFormBlockReason]
  );

  const handleNext = useCallback(() => {
    const idx = STEP_ORDER.indexOf(step);
    const next = STEP_ORDER[idx + 1];
    if (!next || next === 'result') return;
    if (getStepBlockReason(next)) return;
    setStep(next);
  }, [step, getStepBlockReason]);

  const handlePrev = useCallback(() => {
    const idx = STEP_ORDER.indexOf(step);
    if (idx <= 0) return;
    setStep(STEP_ORDER[idx - 1]);
  }, [step]);

  const submit = useCallback(
    (apply: (params: SubmitParams) => void, submitForAudit?: (records: TransferAuditRecord[]) => void) => {
      if (!targetOrg || getFormBlockReason()) return;

      const transferringNames = new Set(transferable.map((r) => r.member.name));
      const scopedMerchants = merchants.filter((mc) => transferringNames.has(mc.salesmanName || ''));

      // 转移后业务员名下全部资源（商户、库存、业绩等）同步转移，无需选择处理方式
      const params: SubmitParams = {
        memberIds: transferable.map((r) => r.member.id),
        targetOrgId: targetOrg.id,
        targetOrgName: targetOrg.orgName,
        parentCompany: targetOrg.parentCompany,
        parentCenter: targetOrg.parentCenter,
        parentGroup: targetOrg.parentGroup,
        merchantMode: 'follow',
        followMerchantIds: scopedMerchants.map((mc) => mc.id),
        retainMerchantIds: [],
        effectiveDate: effectiveDate.format('YYYY-MM-DD'),
        operator: currentUserName,
      };

      if (needsApproval && submitForAudit) {
        // 申请制：逐成员生成待审核记录，审核通过后才由审核人执行转移落库
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
        const stamp = Date.now().toString().slice(-8);
        const records: TransferAuditRecord[] = transferable.map((row, idx) => {
          const member = row.member;
          const memberMerchants = scopedMerchants.filter((mc) => mc.salesmanName === member.name);
          return {
            id: `TRF${stamp}${String(idx).padStart(2, '0')}`,
            account: member.account || row.account,
            memberName: member.name,
            phone: member.phone || '—',
            sourceOrgId: member.orgId,
            sourceOrgName: member.orgName,
            sourceOrgLevel: operatorOrgFull?.orgLevel || '',
            recommender: '—',
            branchOffice: member.parentCompany,
            opsCenter: member.parentCenter,
            parentGroup: member.parentGroup,
            merchantCount: memberMerchants.length,
            lockCount: member.lockCount || 0,
            entrySource: '多鑫管理平台',
            applicant: currentUserName,
            submitTime: now,
            status: '待审核',
            auditor: '—',
            auditTime: '—',
            remark: '',
            approverOrgId,
            targetOrgName: targetOrg.orgName,
            applyParams: {
              ...params,
              memberIds: [member.id],
              followMerchantIds: memberMerchants.map((mc) => mc.id),
            },
          };
        });
        submitForAudit(records);
      } else {
        apply(params);
      }

      setResult({
        successCount: transferable.length,
        skippedCount: rejected.length,
        followMerchantCount: params.followMerchantIds.length,
        targetOrgName: targetOrg.orgName,
        sourceOrgName,
        effectiveDate: params.effectiveDate,
        operator: currentUserName,
        needsApproval,
        approvalText,
        rejected,
      });
      setStep('result');
    },
    [
      targetOrg,
      getFormBlockReason,
      transferable,
      merchants,
      effectiveDate,
      currentUserName,
      rejected,
      sourceOrgName,
      needsApproval,
      approvalText,
      approverOrgId,
      operatorOrgFull,
    ]
  );

  const reset = useCallback(() => {
    setStep('upload');
    setFileName('');
    setRows([]);
    setTargetOrg(null);
    setTargetCascaderValue([]);
    setEffectiveDate(dayjs());
    setResult(null);
  }, []);

  return {
    step,
    fileName,
    transferable,
    rejected,
    totalRows: validation.totalRows,
    sourceOrgId,
    sourceOrgName,
    targetOrg,
    targetCascaderValue,
    targetOptions,
    allowedGroup,
    effectiveDate,
    totalMerchantCount,
    needsApproval,
    approvalText,
    approverTitle,
    result,
    handleFileChange,
    loadDemoData,
    handleExportRejected,
    handleTargetChange,
    getStepBlockReason,
    handleNext,
    handlePrev,
    submit,
    reset,
    setEffectiveDate,
  };
}
