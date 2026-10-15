import { useCallback, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import type { Organization, TeamMember, Merchant } from '../store/useOrgStore';
import {
  parseTransferWorkbook,
  validateTransferRows,
  exportRejectedRows,
  buildDemoTransferRows,
  type RejectedTransferRow,
  type TransferableRow,
} from '../utils/teamTransferImport';

/** 批量转移弹窗步骤 */
export type BatchTransferStep = 'upload' | 'verify' | 'setting' | 'confirm' | 'result';

/** 批量转移商户处理方式（批量语义二选一） */
export type BatchMerchantMode = 'follow' | 'retain';

/** 提交结果 */
export interface BatchTransferSubmitResult {
  /** 成功转移人数 */
  successCount: number;
  /** 跳过人数 */
  skippedCount: number;
  /** 跟随转移的商户数 */
  followMerchantCount: number;
  /** 留存原团队的商户数 */
  retainMerchantCount: number;
  /** 接管家姓名 */
  transfereeName?: string;
  /** 来源上级名称 */
  sourceOrgName: string;
  /** 目标上级名称 */
  targetOrgName: string;
  /** 生效日期 */
  effectiveDate: string;
  /** 转移原因 */
  reason: string;
  /** 操作人 */
  operator: string;
  /** 不可转移明细（结果页可导出） */
  rejected: RejectedTransferRow[];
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
  /** 推导出的来源上级 */
  sourceOrgId: string;
  sourceOrgName: string;
  /** 选中的目标组织 */
  targetOrg: Organization | null;
  targetCascaderValue: string[];
  /** 生效日期 */
  effectiveDate: dayjs.Dayjs;
  /** 转移原因 */
  reason: string;
  /** 商户处理方式 */
  merchantMode: BatchMerchantMode;
  /** 接管人（留在原团队时必填） */
  transfereeId: string;
  /** 接管人可选列表 */
  transfereeOptions: { value: string; label: string }[];
  /** 转移名单成员的商户总数 */
  totalMerchantCount: number;
  /** 读取文件并校验 */
  handleFileChange: (file: File) => void;
  /** 载入演示数据（仅供原型演示，无需上传文件） */
  loadDemoData: () => void;
  /** 导出不可转移明细 */
  handleExportRejected: () => void;
  /** 设置目标组织 */
  handleTargetChange: (org: Organization | null, path: string[]) => void;
  /** 离开当前步骤（返回禁用原因字符串，空串=可进入） */
  getStepBlockReason: (next: BatchTransferStep) => string;
  /** 前往下一步 */
  handleNext: () => void;
  /** 返回上一步 */
  handlePrev: () => void;
  /** 提交（由页面注入落库动作） */
  submit: (apply: (params: SubmitParams) => void) => void;
  /** 提交结果 */
  result: BatchTransferSubmitResult | null;
  /** 重置全部状态 */
  reset: () => void;
  /** 视图层直接绑定的 setter */
  setEffectiveDate: (date: dayjs.Dayjs) => void;
  setReason: (value: string) => void;
  setMerchantMode: (mode: BatchMerchantMode) => void;
  setTransfereeId: (id: string) => void;
  /** 「留在原团队」模式不可用时的原因（空串代表可用） */
  transfereeUnavailableReason: string;
}

/** 落库参数 */
export interface SubmitParams {
  memberIds: string[];
  targetOrgId: string;
  targetOrgName: string;
  parentCompany: string;
  parentCenter: string;
  parentGroup: string;
  merchantMode: BatchMerchantMode;
  followMerchantIds: string[];
  retainMerchantIds: string[];
  transfereeName?: string;
  effectiveDate: string;
  operator: string;
}

const STEP_ORDER: BatchTransferStep[] = ['upload', 'verify', 'setting', 'confirm', 'result'];

/**
 * 批量转移 ViewModel：
 * 负责「上传 → 校验 → 设置 → 确认 → 结果」的状态机、来源上级推导、
 * 表单级校验与提交编排；纯数据逻辑与 React 视图解耦。
 */
export function useBatchTransferViewModel(
  members: TeamMember[],
  merchants: Merchant[],
  organizations: Organization[],
  currentUserName: string,
  /** 注入演示成员（仅演示用）：由页面注入，返回注入后的成员列表 */
  ensureDemoMembers?: (members: TeamMember[], merchants: Merchant[]) => TeamMember[]
): UseBatchTransferViewModel {
  const [step, setStep] = useState<BatchTransferStep>('upload');
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<{ rowNo: number; name: string; account: string }[]>([]);
  const [targetOrg, setTargetOrg] = useState<Organization | null>(null);
  const [targetCascaderValue, setTargetCascaderValue] = useState<string[]>([]);
  const [effectiveDate, setEffectiveDate] = useState<dayjs.Dayjs>(dayjs());
  const [reason, setReason] = useState('');
  const [merchantMode, setMerchantMode] = useState<BatchMerchantMode>('follow');
  const [transfereeId, setTransfereeId] = useState('');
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

  /** 校验结果：目标组织变化时需重新判定「已在目标上级」，故将targetOrgId 作为依赖 */
  const validation = useMemo(
    () => validateTransferRows(rows, members, merchantCountBySalesman, targetOrg?.id),
    [rows, members, merchantCountBySalesman, targetOrg?.id]
  );

  const { transferable, rejected, sourceOrgId, sourceOrgName } = validation;

  /** 转移名单成员占用的成员 ID 集合 */
  const transferringIdSet = useMemo(() => new Set(transferable.map((r) => r.member.id)), [transferable]);

  /** 接管人候选：来源上级内、未参与本次转移、在职且账户正常 */
  const transfereeOptions = useMemo(() => {
    if (!sourceOrgId) return [];
    return members
      .filter(
        (m) =>
          m.orgId === sourceOrgId &&
          !transferringIdSet.has(m.id) &&
          m.status === '在职' &&
          m.accountStatus === '正常'
      )
      .map((m) => ({ value: m.id, label: `${m.name}（${m.account}）` }));
  }, [members, sourceOrgId, transferringIdSet]);

  /** 转移名单成员的商户合计 */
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
        setTransfereeId('');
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
    const scoped = ensureDemoMembers ? ensureDemoMembers(members, merchants) : members;
    const demoRows = buildDemoTransferRows(scoped);
    setRows(demoRows);
    setFileName('演示数据（无需上传文件）');
    setTargetOrg(null);
    setTargetCascaderValue([]);
    setTransfereeId('');
    setStep('verify');
  }, [members, merchants, ensureDemoMembers]);

  const handleTargetChange = useCallback((org: Organization | null, path: string[]) => {
    setTargetOrg(org);
    setTargetCascaderValue(path);
    setTransfereeId('');
  }, []);

  /** 接管人不可选（来源上级会被转空）时的提示 */
  const transfereeUnavailableReason = useMemo(() => {
    if (merchantMode !== 'retain') return '';
    if (transfereeOptions.length > 0) return '';
    return totalMerchantCount === 0 ? '本次转移成员名下无商户，无需指定接管人' : '来源上级内已无可接管的在职成员，无法将商户留在原团队';
  }, [merchantMode, transfereeOptions.length, totalMerchantCount]);

  /** 表单级校验：返回禁用原因（空串代表通过） */
  const getFormBlockReason = useCallback((): string => {
    if (transferable.length === 0) return '没有可转移的成员，请检查上传的表格';
    if (!targetOrg) return '请选择目标上级';
    if (targetOrg.id === sourceOrgId) return '目标上级不可与来源上级相同';
    if (!effectiveDate) return '请选择生效日期';
    if (transfereeUnavailableReason) return transfereeUnavailableReason;
    if (merchantMode === 'retain' && !transfereeId) return '请选择商户接管人';
    return '';
  }, [transferable.length, targetOrg, sourceOrgId, effectiveDate, transfereeUnavailableReason, merchantMode, transfereeId]);

  const getStepBlockReason = useCallback(
    (next: BatchTransferStep): string => {
      if (next === 'setting' || next === 'confirm' || next === 'result') {
        if (transferable.length === 0) return '没有可转移的成员，请重新上传表格';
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
    (apply: (params: SubmitParams) => void) => {
      if (!targetOrg || getFormBlockReason()) return;

      const transferringNames = new Set(transferable.map((r) => r.member.name));
      const scopedMerchants = merchants.filter((mc) => transferringNames.has(mc.salesmanName || ''));
      const transferee = members.find((m) => m.id === transfereeId);

      const params: SubmitParams = {
        memberIds: transferable.map((r) => r.member.id),
        targetOrgId: targetOrg.id,
        targetOrgName: targetOrg.orgName,
        parentCompany: targetOrg.parentCompany,
        parentCenter: targetOrg.parentCenter,
        parentGroup: targetOrg.parentGroup,
        merchantMode,
        followMerchantIds: merchantMode === 'follow' ? scopedMerchants.map((mc) => mc.id) : [],
        retainMerchantIds: merchantMode === 'retain' ? scopedMerchants.map((mc) => mc.id) : [],
        transfereeName: merchantMode === 'retain' ? transferee?.name : undefined,
        effectiveDate: effectiveDate.format('YYYY-MM-DD'),
        operator: currentUserName,
      };

      apply(params);

      setResult({
        successCount: transferable.length,
        skippedCount: rejected.length,
        followMerchantCount: params.followMerchantIds.length,
        retainMerchantCount: params.retainMerchantIds.length,
        transfereeName: params.transfereeName,
        sourceOrgName,
        targetOrgName: targetOrg.orgName,
        effectiveDate: params.effectiveDate,
        reason: reason.trim(),
        operator: currentUserName,
        rejected,
      });
      setStep('result');
    },
    [
      targetOrg,
      getFormBlockReason,
      transferable,
      merchants,
      members,
      transfereeId,
      merchantMode,
      effectiveDate,
      currentUserName,
      rejected,
      sourceOrgName,
      reason,
    ]
  );

  const reset = useCallback(() => {
    setStep('upload');
    setFileName('');
    setRows([]);
    setTargetOrg(null);
    setTargetCascaderValue([]);
    setEffectiveDate(dayjs());
    setReason('');
    setMerchantMode('follow');
    setTransfereeId('');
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
    effectiveDate,
    reason,
    merchantMode,
    transfereeId,
    transfereeOptions,
    totalMerchantCount,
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
    setReason,
    setMerchantMode,
    setTransfereeId,
    transfereeUnavailableReason,
  };
}