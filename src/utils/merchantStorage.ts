/**
 * 商户操作记录与修改数据持久化工具函数
 */

import { useBankActivityStore } from '../store/useBankActivityStore';

export interface StatusUpdateChange {
  field: string;
  oldValue: string;
  newValue: string;
  /** 该行变更明细的独立状态；用于易生 D1->D0 两阶段展示等场景 */
  status?: string;
}

export interface StatusUpdateRecord {
  id: string;
  merchantId?: string;
  merchantName?: string;
  operatingName?: string;
  merchantNature?: string;
  contactPerson?: string;
  contactPhone?: string;
  thirdPartyMerchantId?: string;
  aggregatedMerchantId?: string;
  channel?: string;
  /** 录入源：管理后台 / 多鑫创联小程序 / 多鑫创联App / 哆鑫宝公众号 / 哆鑫宝App */
  source?: string;
  deviceType?: string;
  codeId?: string;
  optType?: string;
  operationType: string;
  operator: string;
  operationTime: string;
  auditStatus?: string;
  merchantStatus?: string;
  changes?: StatusUpdateChange[];
  /** 审核状态变更记录的驳回原因（独立于变更明细） */
  rejectReason?: string;
  /** 记录到本表的时间（仅记录已成功修改的记录时写入） */
  recordTime?: string;
  /**
   * 强制申请（变更结算周期）时，商户不满足的平台条件。
   * 仅当 operationType 为「变更结算周期」且为强制申请时存在。
   */
  platformBlocks?: string[];
  /** 强制申请（变更结算周期）时填写的申请原因 */
  applyReason?: string;
  /**
   * 终审状态（变更结算周期）：
   * 终极状态为「终审通过 / 终审驳回」；中间态如「审核中 / 待人脸识别 / 待提交通道」。
   * 用于「变更明细」弹窗联动展示 申请中 / 已驳回 / 已变更。
   */
  finalStatus?: string;
  /** 关联的结算周期变更申请 id（用于平台审核通过后按申请更新记录状态） */
  appId?: string;
  /** 最后一次更新时间（新增或状态流转时刷新），用于列表置顶排序 */
  updatedTime?: string;
  /** 签约状态（银盛通道变更结算周期：待签约 / 已签约 / 签约失败 / 已撤销） */
  signStatus?: string;
  /** 签约链接（发给商户完成签约） */
  signUrl?: string;
}

export const STATUS_RECORDS_KEY = 'dxcl_merchant_status_update_records_v2';
const MERCHANT_OVERRIDES_KEY = 'dxcl_merchant_edit_overrides';
const SETTLEMENT_APPLICATIONS_KEY = 'dxcl_settlement_change_applications';
const INFO_CHANGE_REVIEW_KEY = 'dxcl_merchant_info_change_review_records';

/** 商户资料变更记录种子数据版本号；升级时触发旧记录清空与重新播种 */
export const SEED_VERSION = 'v18-5';
/** localStorage 中保存种子版本的 key */
export const SEED_VERSION_KEY = 'dxcl_merchant_seed_version';

/** 结算周期变更申请（向通道发起，审核通过后才生效） */
export interface SettlementApplication {
  id: string;
  merchantId?: string;
  merchantName?: string;
  /** 经营名称 */
  operatingName?: string;
  channel?: string;
  /** 聚合商户号 */
  aggregatedMerchantId?: string;
  /** 商户性质 */
  merchantNature?: string;
  /** 三方商户号 */
  thirdPartyMerchantId?: string;
  /** 提交人（同时作为审核人展示） */
  submitter?: string;
  /** 录入源：管理后台 / 哆鑫宝App / 多鑫创联App */
  source?: string;
  /** 变更前结算周期 */
  fromType: string;
  /** 变更后结算周期 */
  toType: string;
  /** 申请状态：审核中 / 已通过 / 已驳回 */
  status: string;
  applyTime: string;
  /** 三方审核完成时间 */
  thirdPartyUpdateTime?: string;
  /** 驳回原因（通道返回） */
  rejectReason?: string;
  /**
   * 申请类型：
   * - normal：满足全部开通条件的常规申请
   * - force：不满足平台规则（入网>90天 / 连续交易>30天）时的强制申请，需更高权限审核
   */
  applyKind?: 'normal' | 'force';
  /** 强制申请时，该商户不满足的平台条件（用于审核详情展示） */
  platformBlocks?: string[];
  /** 强制申请时填写的申请原因 */
  applyReason?: string;
  /** 平台审核人（执行审核操作的人） */
  auditor?: string;
  /** 平台审核意见 / 驳回原因 */
  auditOpinion?: string;
  /**
   * 终审状态：如「审核中 / 待人脸识别 / 待提交通道 / 终审通过 / 终审驳回」。
   * 与平台审核 status 一起决定「变更明细」中的展示状态。
   */
  finalStatus?: string;
  /** 银盛通道：需商户签约后直接生效（不走三方审核） */
  signRequired?: boolean;
  /** 签约链接（发给商户完成签约） */
  signUrl?: string;
  /** 签约状态：待签约 / 已签约 / 签约失败 / 已撤销 */
  signStatus?: string;
  /** 签约完成时间 */
  signTime?: string;
}

/** 读取结算周期变更申请列表 */
export function readSettlementApplications(): SettlementApplication[] {
  try {
    const raw = localStorage.getItem(SETTLEMENT_APPLICATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to read settlement applications from localStorage', e);
    return [];
  }
}

/** 追加一条结算周期变更申请 */
export function appendSettlementApplication(app: SettlementApplication): void {
  try {
    const list = readSettlementApplications();
    list.unshift(app);
    localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(list.slice(0, 500)));
  } catch (e) {
    console.error('Failed to append settlement application to localStorage', e);
  }
}

/**
 * 更新某条结算周期变更申请的平台审核状态与终审状态。
 * 供「商户资料变更审核」页在审核/流转时调用，使「商户资料变更记录」页可联动展示。
 */
export function updateSettlementApplicationStatus(
  id: string,
  patch: {
    status?: string;
    finalStatus?: string;
    thirdPartyUpdateTime?: string;
    auditor?: string;
    auditOpinion?: string;
    signRequired?: boolean;
    signUrl?: string;
    signStatus?: string;
    signTime?: string;
  },
): void {
  try {
    const list = readSettlementApplications();
    const next = list.map((a) => (a.id === id ? { ...a, ...patch } : a));
    localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(next));
  } catch (e) {
    console.error('Failed to update settlement application in localStorage', e);
  }
}

/** 结算周期变更申请的终态（已结束，不再占用「无其它变更中」校验） */
const FINAL_SETTLEMENT_APPLICATION_STATUSES = [
  '已通过',
  '已驳回',
  '已撤销',
  '已作废',
  '已变更',
  '未变更',
  '审核通过',
  '审核驳回',
];

/**
 * 判断某商户是否存在「尚未处理完成」的结算周期变更申请。
 * 申请提交后在三方审核完成前（状态为审核中）视为重复申请；
 * 银盛签约失败 / 被撤销的申请同样视为已结束，可重新发起变更。
 */
export function hasPendingSettlementApplication(merchantId?: string): boolean {
  if (!merchantId) return false;
  return readSettlementApplications().some(
    (a) => a.merchantId === merchantId && !FINAL_SETTLEMENT_APPLICATION_STATUSES.includes(a.status),
  );
}

/**
 * 格式化当前时间为 YYYY-MM-DD HH:mm:ss
 */
export function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * 读取商户状态更新/操作记录列表
 */
export function readStatusUpdateRecords(): StatusUpdateRecord[] {
  try {
    const raw = localStorage.getItem(STATUS_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const records: StatusUpdateRecord[] = Array.isArray(parsed) ? parsed : [];
    // 兼容迁移：旧类型统一为「三方商户信息覆盖」或「商户号变更」
    return records.map((r) => {
      if (
        r.operationType === '华夏GT三方信息覆盖与国通报备' ||
        r.operationType === '华夏GT三方信息覆盖与国通通道报备'
      ) {
        return { ...r, operationType: '三方商户信息覆盖', optType: '三方商户信息覆盖' };
      }
      if (r.operationType === '更新商户号' || r.operationType === '更新三方商户号') {
        return { ...r, operationType: '商户号变更', optType: '商户号变更' };
      }
      if (
        r.operationType === '审核状态变更记录' &&
        r.changes &&
        r.changes.length > 0 &&
        r.changes.every((c) => c.field.includes('商户号'))
      ) {
        return { ...r, operationType: '商户号变更', optType: '商户号变更' };
      }
      // 「分配商户」已更名为「商户转移」，历史记录统一归一到新变更类型
      if (r.operationType === '业务员分配') {
        return { ...r, operationType: '商户转移', optType: '商户转移' };
      }
      return r;
    });
  } catch (e) {
    console.error('Failed to read status update records from localStorage', e);
    return [];
  }
}

/**
 * 追加一条商户操作记录
 */
export function appendStatusUpdateRecord(record: StatusUpdateRecord): void {
  try {
    const records = readStatusUpdateRecords();
    // 新增记录：默认以当前时间作为 updatedTime，保证置顶
    const withTime: StatusUpdateRecord = { updatedTime: formatNow(), ...record };
    records.unshift(withTime);
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(records.slice(0, 500)));
  } catch (e) {
    console.error('Failed to append status update record to localStorage', e);
  }
}

/**
 * 按操作类型删除商户资料变更记录表中的记录（用于清理演示 / 测试数据）。
 * 同时清理与之关联（appId）的结算周期变更申请，避免残留。
 */
export function removeStatusUpdateRecordsByType(operationType: string): void {
  try {
    const records = readStatusUpdateRecords();
    const removedAppIds = records
      .filter((r) => r.operationType === operationType && r.appId)
      .map((r) => r.appId as string);
    const next = records.filter((r) => r.operationType !== operationType);
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(next.slice(0, 500)));

    // 清理关联的变更申请
    if (removedAppIds.length > 0) {
      const apps = readSettlementApplications();
      const kept = apps.filter((a) => !removedAppIds.includes(a.id));
      localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(kept));
    }
  } catch (e) {
    console.error('Failed to remove status update records by type', e);
  }
}

/**
 * 更新商户资料变更记录表中某条记录的状态。
 * 用于结算周期变更申请经平台审核 / 三方终审后，联动 auditStatus。
 * 优先按 appId 精确定位；未提供 appId 时按 merchantId + 「待三方审核中」兜底。
 * @param opts.appId 关联的申请 id（推荐）
 * @param opts.merchantId 商户 id（兜底匹配）
 * @param opts.auditStatus 目标状态：'待三方审核中' | '已变更' | '未变更'
 * @param opts.rejectReason 驳回时填写的理由
 */
export function updateStatusUpdateRecordAuditStatus(opts: {
  appId?: string;
  merchantId?: string;
  auditStatus: string;
  rejectReason?: string;
}): void {
  const { appId, merchantId, auditStatus, rejectReason } = opts;
  try {
    const records = readStatusUpdateRecords();
    let matched = false;
    const updatedTime = formatNow();
    const next = records.map((r) => {
      const hit = appId
        ? r.appId === appId
        : r.merchantId === merchantId && r.auditStatus === '待三方审核中';
      if (hit) {
        matched = true;
        // 状态更新后刷新 updatedTime，使该记录在列表中置顶
        return { ...r, auditStatus, rejectReason: rejectReason ?? r.rejectReason, updatedTime };
      }
      return r;
    });
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(next.slice(0, 500)));
    if (!matched && merchantId) {
      // 未匹配到已有记录时（如平台审核通过前尚未写入），无需处理
      console.warn('[updateStatusUpdateRecordAuditStatus] 未匹配到记录', { appId, merchantId, auditStatus });
    }
  } catch (e) {
    console.error('Failed to update status update record audit status', e);
  }
}

/** 是否银盛通道（通道名包含「银盛」） */
function isYinShengChannelText(channel?: string): boolean {
  return !!channel && channel.includes('银盛');
}

/**
 * 更新结算周期变更申请的签约状态（银盛通道）。
 * 签约成功时同步把申请置为「已通过 / 签约成功」，使结算周期直接生效。
 */
export function updateSettlementApplicationSign(
  id: string,
  patch: {
    signUrl?: string;
    signStatus?: string;
    signTime?: string;
    signRequired?: boolean;
    status?: string;
    finalStatus?: string;
    /** 三方更新时间（银盛签约成功时间） */
    thirdPartyUpdateTime?: string;
  },
): void {
  try {
    const list = readSettlementApplications();
    const next = list.map((a) => (a.id === id ? { ...a, ...patch } : a));
    localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(next));
  } catch (e) {
    console.error('Failed to update settlement application sign status', e);
  }
}

/**
 * 更新「商户资料变更记录」中某条记录的签约状态与记录状态。
 * 银盛通道签约成功后 auditStatus 置为「已变更」，记录页按现有映射显示「已变更」。
 */
export function updateStatusUpdateRecordSign(opts: {
  appId?: string;
  merchantId?: string;
  signStatus?: string;
  signUrl?: string;
  auditStatus?: string;
  finalStatus?: string;
  rejectReason?: string;
}): void {
  const { appId, merchantId, signStatus, signUrl, auditStatus, finalStatus, rejectReason } = opts;
  try {
    const records = readStatusUpdateRecords();
    const updatedTime = formatNow();
    const next = records.map((r) => {
      const hit = appId
        ? r.appId === appId
        : r.merchantId === merchantId && r.auditStatus === '待三方审核中';
      if (!hit) return r;
      return {
        ...r,
        signStatus: signStatus ?? r.signStatus,
        signUrl: signUrl ?? r.signUrl,
        auditStatus: auditStatus ?? r.auditStatus,
        finalStatus: finalStatus ?? r.finalStatus,
        rejectReason: rejectReason ?? r.rejectReason,
        updatedTime,
      };
    });
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(next.slice(0, 500)));
  } catch (e) {
    console.error('Failed to update status update record sign status', e);
  }
}

/**
 * 银盛通道结算周期变更：发起新申请前，作废该商户上一条未结束的签约申请及其记录。
 * 旧签约链接同步失效，避免同一商户堆积多条进行中记录、导致无法发起新的变更。
 *
 * 作废范围：
 * 1) 申请仍在平台审核中（status 未进入终态）；
 * 2) 平台已审核通过但商户尚未完成签约（signStatus 为待签约 / 签约失败）——
 *    这类申请虽已是终态，但商户仍处于「变更中」，重新发起时同样需要作废。
 */
export function supersedeYinShengSettlementApplication(merchantId: string): void {
  if (!merchantId) return;
  try {
    const apps = readSettlementApplications();
    const stale = apps.filter(
      (a) =>
        a.merchantId === merchantId &&
        isYinShengChannelText(a.channel) &&
        (!FINAL_SETTLEMENT_APPLICATION_STATUSES.includes(a.status) ||
          (!!a.signRequired && (a.signStatus === '待签约' || a.signStatus === '签约失败'))),
    );
    if (stale.length === 0) return;

    const staleIds = new Set(stale.map((a) => a.id));
    const nextApps = apps.map((a) =>
      staleIds.has(a.id)
        ? { ...a, status: '已撤销', finalStatus: '已撤销', signStatus: '链接已失效' }
        : a,
    );
    localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(nextApps));

    const records = readStatusUpdateRecords();
    const updatedTime = formatNow();
    const nextRecords = records.map((r) =>
      r.appId && staleIds.has(r.appId)
        ? { ...r, auditStatus: '已撤销', signStatus: '链接已失效', updatedTime }
        : r,
    );
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(nextRecords.slice(0, 500)));
  } catch (e) {
    console.error('Failed to supersede yin sheng settlement application', e);
  }
}

/**
 * 撤销结算周期变更申请时的固定驳回原因。
 */
export const REVOKE_SETTLEMENT_REASON = '平台已操作终止此次变更';

/**
 * 手动撤销结算周期变更申请（银盛签约未完成时的兜底出口）。
 * 撤销后申请与记录进入终态，商户可重新发起结算周期变更。
 */
export function revokeSettlementApplication(id: string): void {
  try {
    const apps = readSettlementApplications();
    const target = apps.find((a) => a.id === id);
    const now = formatNow();
    // 撤销 → 终审驳回（驳回原因固定文案），申请进入终态
    const nextApps = apps.map((a) =>
      a.id === id
        ? {
            ...a,
            status: '已驳回',
            finalStatus: '终审驳回',
            rejectReason: REVOKE_SETTLEMENT_REASON,
            signStatus: '已撤销',
            thirdPartyUpdateTime: now,
          }
        : a,
    );
    localStorage.setItem(SETTLEMENT_APPLICATIONS_KEY, JSON.stringify(nextApps));

    if (!target) return;
    // 变更记录表：已有记录则更新为「已驳回」，否则补写一条
    const records = readStatusUpdateRecords();
    const existed = records.some((r) => r.appId === id);
    if (existed) {
      updateStatusUpdateRecordSign({
        appId: id,
        merchantId: target.merchantId,
        signStatus: '已撤销',
        auditStatus: '已驳回',
        finalStatus: '终审驳回',
        rejectReason: REVOKE_SETTLEMENT_REASON,
      });
    } else {
      appendStatusUpdateRecord({
        id: 'SR-' + Date.now() + '-' + id,
        appId: id,
        merchantId: target.merchantId,
        merchantName: target.merchantName,
        operatingName: target.operatingName,
        merchantNature: target.merchantNature,
        thirdPartyMerchantId: target.thirdPartyMerchantId,
        aggregatedMerchantId: target.aggregatedMerchantId,
        channel: target.channel,
        source: target.source || '管理后台',
        operationType: '变更结算周期',
        optType: '变更结算周期',
        operator: target.submitter || '系统管理员',
        operationTime: now,
        recordTime: now,
        auditStatus: '已驳回',
        finalStatus: '终审驳回',
        signStatus: '已撤销',
        rejectReason: REVOKE_SETTLEMENT_REASON,
        changes: [{ field: '结算周期', oldValue: target.fromType, newValue: target.toType }],
      });
    }
  } catch (e) {
    console.error('Failed to revoke settlement application', e);
  }
}

/**
 * 判断记录 id 是否为演示种子记录
 */
export function isSeedRecordId(id?: string): boolean {
  return !!id && (id.startsWith('seed-') || id.startsWith('trade-status-seed-'));
}

/**
 * 填充演示记录（合并写入，不覆盖已有记录）。
 * 已存在同 id 的记录以本地为准，仅补充缺失的种子记录，避免刷新种子版本时冲掉真实操作记录。
 */
export function seedStatusUpdateRecords(records: StatusUpdateRecord[]): void {
  try {
    const existing = readStatusUpdateRecords();
    const existingIds = new Set(existing.map((r) => r.id));
    const missing = records.filter((r) => !existingIds.has(r.id));
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify([...existing, ...missing].slice(0, 500)));
  } catch (e) {
    console.error('Failed to seed status update records to localStorage', e);
  }
}

/** 清空所有商户资料变更记录（用于种子版本升级时彻底重建演示数据） */
export function clearStatusUpdateRecords(): void {
  try {
    localStorage.removeItem(STATUS_RECORDS_KEY);
  } catch (e) {
    console.error('Failed to clear status update records from localStorage', e);
  }
}

/**
 * 复位商户演示数据：清空手动操作产生的
 * 1) 商户资料变更记录
 * 2) 结算周期变更申请
 * 3) 商户编辑覆盖（基础信息修改等）
 * 4) 商户资料变更审核记录（变更基础信息 / 关停交易等申请与审核结果）
 * 使页面在手动刷新后回到「未做任何操作」的初始状态。
 * 保留当前种子版本标记，避免会话内后续首次进入记录页时把新写入的手动记录误清空。
 */
export function resetMerchantDemoData(): void {
  try {
    clearStatusUpdateRecords();
    localStorage.removeItem(SETTLEMENT_APPLICATIONS_KEY);
    localStorage.removeItem(MERCHANT_OVERRIDES_KEY);
    localStorage.removeItem(INFO_CHANGE_REVIEW_KEY);
    // 关键：设置版本号，让「商户资料变更记录」页在复位后首次加载时走「幂等合并种子」分支，
    // 而不是走「版本不匹配→清空全部记录」分支，否则刚审批通过写入的手动记录会被清掉。
    localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
  } catch (e) {
    console.error('Failed to reset merchant demo data', e);
  }
}

/** 变更记录中属于「已完成/已终结」的状态（其余视为进行中） */
const FINAL_AUDIT_STATUSES = [
  '已通过',
  '已拒绝',
  '已驳回',
  '审批通过',
  '审批拒绝',
  '审核通过',
  '审核驳回',
  '已撤销',
  '已取消',
  '已作废',
  '已变更',
  '未变更',
];

/**
 * 判断某商户是否存在「正在进行的变更项目」。
 * 依据「商户资料变更记录」中该商户所有操作类型（不限结算方式）的审批状态判定：
 * 只要存在一条未处于终态的记录，即视为有进行中的变更。
 */
export function hasInProgressChange(merchantId?: string): boolean {
  if (!merchantId) return false;
  return readStatusUpdateRecords().some(
    (r) => r.merchantId === merchantId && !FINAL_AUDIT_STATUSES.includes((r.auditStatus || '').trim()),
  );
}

/**
 * 判断该商户是否存在「平台已审核通过、但商户尚未完成签约」的结算周期变更（银盛通道）。
 *
 * 背景：银盛通道的平台审核通过后，申请状态即为「已通过」（终态），且此时尚未写入
 * 「商户资料变更记录」；但只要签约未完成（待签约 / 签约失败），该商户在业务上仍处于
 * 「变更中」，因此「无其它正在进行的变更项目」必须识别出该状态，
 * 提示商户先完成签约，或在「查询变更状态」中撤销该申请后再操作。
 */
export function hasPendingSignChange(merchantId?: string): boolean {
  if (!merchantId) return false;
  return readSettlementApplications().some(
    (a) =>
      a.merchantId === merchantId &&
      !!a.signRequired &&
      (a.signStatus === '待签约' || a.signStatus === '签约失败'),
  );
}

/**
 * 综合判断商户是否还有进行中的变更（资料变更记录 + 结算周期变更申请 + 待签约的结算周期变更）
 * 用于结算周期变更弹窗的「无其它正在进行的变更项目」校验。
 */
export function hasPendingChange(merchantId: string): boolean {
  return (
    hasInProgressChange(merchantId) ||
    hasPendingSettlementApplication(merchantId) ||
    hasPendingSignChange(merchantId)
  );
}

/**
 * 判断是否存在「其它正在进行的变更项目」，忽略该商户自身的银盛签约流程记录与申请。
 * 银盛商户签约失败（或链接失效）后可重新发起变更：
 * 旧的签约申请会在提交新申请时自动作废，因此不占用「变更中」名额。
 */
export function hasOtherPendingChange(merchantId: string): boolean {
  if (!merchantId) return false;
  const recordPending = readStatusUpdateRecords().some(
    (r) =>
      r.merchantId === merchantId &&
      !FINAL_AUDIT_STATUSES.includes((r.auditStatus || '').trim()) &&
      // 银盛签约流程中的记录（待签约 / 签约失败）不占用「变更中」名额
      !(r.signStatus && r.signStatus !== '已签约' && r.signStatus !== '已撤销'),
  );
  const appPending = readSettlementApplications().some(
    (a) =>
      a.merchantId === merchantId &&
      !FINAL_SETTLEMENT_APPLICATION_STATUSES.includes(a.status) &&
      // 银盛签约申请不占用「变更中」名额（提交新申请时会自动作废旧申请）
      !(a.signRequired && isYinShengChannelText(a.channel)),
  );
  return recordPending || appPending;
}

/**
 * 保存单个商户的编辑覆盖数据
 */
export function saveMerchantOverride(override: { id: string } & Record<string, unknown>): void {
  try {
    const raw = localStorage.getItem(MERCHANT_OVERRIDES_KEY);
    const overrides: Record<string, Record<string, unknown>> = raw ? JSON.parse(raw) : {};
    overrides[override.id] = {
      ...(overrides[override.id] || {}),
      ...override,
    };
    localStorage.setItem(MERCHANT_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch (e) {
    console.error('Failed to save merchant override to localStorage', e);
  }
}

/**
 * 应用商户编辑覆盖数据到商户列表
 */
export function applyMerchantOverrides<T extends { id: string }>(merchants: T[]): T[] {
  try {
    const raw = localStorage.getItem(MERCHANT_OVERRIDES_KEY);
    if (!raw) return merchants;
    const overrides: Record<string, Record<string, unknown>> = JSON.parse(raw);
    return merchants.map((m) => {
      if (overrides[m.id]) {
        return {
          ...m,
          ...overrides[m.id],
        };
      }
      return m;
    });
  } catch (e) {
    console.error('Failed to apply merchant overrides from localStorage', e);
    return merchants;
  }
}

/** 通道切换提交后广播的事件名，用于通知「切换通道商户」页重新读取 override */
export const CHANNEL_SWITCH_CHANGED_EVENT = 'merchant-channel-switch-changed';

/** 撤销某商户的切换通道 override（驳回时调用） */
export const removeMerchantOverride = (id: string): void => {
  try {
    const raw = localStorage.getItem(MERCHANT_OVERRIDES_KEY);
    if (!raw) return;
    const overrides: Record<string, Record<string, unknown>> = JSON.parse(raw);
    if (!overrides[id]) return;
    delete overrides[id];
    localStorage.setItem(MERCHANT_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch (e) {
    console.error('Failed to remove merchant override from localStorage', e);
  }
};

/**
 * 通道切换审核通过后真正落地：
 * - 写回商户 override（通道改为目标通道，切换状态置为「无/完成」）
 * - 联动更新活动商户（活动标签=切换时选择活动，报名状态=未报名）
 * - 广播事件通知「切换通道商户」页刷新
 */
export const completeChannelSwitch = (
  merchantId: string,
  target: string,
  opts: { thirdPartyMerchantNo?: string; activity?: string; auditor?: string },
): void => {
  const now = formatNow();
  saveMerchantOverride({
    id: merchantId,
    channel: target,
    channelChangeStatus: '无',
    targetChannel: target,
    channelChangeSubmitter: opts.auditor,
    channelChangeSubmitTime: now,
  });
  if (opts.thirdPartyMerchantNo && opts.activity) {
    try {
      const ba = useBankActivityStore.getState();
      const am = ba.merchants.find((x) => x.thirdPartyMerchantNo === opts.thirdPartyMerchantNo);
      if (am) {
        ba.updateMerchant(am.key, {
          activityTag: opts.activity,
          activityName: opts.activity,
          registrationStatus: '未报名',
        }, opts.auditor);
      }
    } catch (e) {
      console.error('completeChannelSwitch: failed to update activity merchant', e);
    }
  }
  window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
};

// ===== 商户资料变更审核：变更基础信息记录 =====

/** 变更前后单项明细（变更基础信息） */
export interface InfoChangeReviewChange {
  field: string;
  before: string;
  after: string;
}

/** 商户资料变更审核记录（变更类型：变更基础信息） */
export interface InfoChangeReviewRecordItem {
  id: string;
  merchantId: string;
  merchantName: string;
  operatingName: string;
  aggregatedMerchantId: string;
  merchantNature: string;
  channel: string;
  thirdPartyMerchantId: string;
  submitTime: string;
  submitter: string;
  changeType: string;
  activityBefore: string;
  activityAfter: string;
  source: string;
  /** 平台审核状态：待审核 / 审核通过 / 审核驳回 */
  auditStatus: string;
  auditTime: string;
  auditor?: string;
  auditOpinion?: string;
  /** 三方终审结果：终审通过 / 审核中 / 终审驳回 / — */
  finalStatus: string;
  thirdPartyUpdateTime: string;
  changes: InfoChangeReviewChange[];
  /** 三方终审驳回原因（三方审核结果） */
  rejectReason?: string;
  applyKind?: 'normal' | 'force';
  platformBlocks?: string[];
  applyReason?: string;
  faceLink?: string;
  faceVerified?: boolean;
  /** 是否需商户签约后生效（银盛通道单户提交时为 true，批量提交不带该标记） */
  signRequired?: boolean;
  /** 签约链接（银盛通道变更结算周期） */
  signUrl?: string;
  /** 签约状态：待签约 / 已签约 / 签约失败 */
  signStatus?: string;
  // ===== 清除商户申请扩展字段（changeType 为「清除商户」时存在，供审核通过后完整还原清除记录） =====
  /** 清除类型 */
  clearType?: string;
  /** 申请清除原因 */
  clearReason?: string;
  /** 设备绑定情况 */
  deviceBinding?: string;
  /** 服务费退款情况 */
  serviceFeeRefund?: string;
  /** 服务费退款时间 */
  serviceFeeRefundTime?: string;
  /** 组织架构 */
  orgStructure?: string;
  /** 所属业务员 */
  salesmanName?: string;
  /** 申请人账号 */
  operatorAccount?: string;
  /** 商户入网审核状态 */
  merchantAuditStatus?: string;
  /** 结算方式 */
  settlementType?: string;
  /** 申请创建时间 */
  createTime?: string;
}

/** 变更基础信息记录写入后的广播事件名 */
export const INFO_CHANGE_REVIEW_EVENT = 'info-change-review-changed';

/** 读取「变更基础信息」审核记录 */
export function readInfoChangeReviewRecords(): InfoChangeReviewRecordItem[] {
  try {
    const raw = localStorage.getItem(INFO_CHANGE_REVIEW_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to read info change review records from localStorage', e);
    return [];
  }
}

/** 新增一条「变更基础信息」审核记录（置顶） */
export function appendInfoChangeReviewRecord(record: InfoChangeReviewRecordItem): void {
  try {
    const list = readInfoChangeReviewRecords();
    list.unshift(record);
    localStorage.setItem(INFO_CHANGE_REVIEW_KEY, JSON.stringify(list.slice(0, 500)));
    window.dispatchEvent(new CustomEvent(INFO_CHANGE_REVIEW_EVENT));
  } catch (e) {
    console.error('Failed to append info change review record to localStorage', e);
  }
}

/** 更新「变更基础信息」审核记录（如三方终审结果回执） */
export function updateInfoChangeReviewRecord(
  id: string,
  patch: Partial<InfoChangeReviewRecordItem>,
): void {
  try {
    const list = readInfoChangeReviewRecords();
    const next = list.map((r) => (r.id === id ? { ...r, ...patch } : r));
    localStorage.setItem(INFO_CHANGE_REVIEW_KEY, JSON.stringify(next.slice(0, 500)));
    window.dispatchEvent(new CustomEvent(INFO_CHANGE_REVIEW_EVENT));
  } catch (e) {
    console.error('Failed to update info change review record in localStorage', e);
  }
}
