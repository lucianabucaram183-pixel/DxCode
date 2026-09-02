/**
 * 商户操作记录与修改数据持久化工具函数
 */

export interface StatusUpdateChange {
  field: string;
  oldValue: string;
  newValue: string;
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
}

const STATUS_RECORDS_KEY = 'dxcl_merchant_status_update_records';
const MERCHANT_OVERRIDES_KEY = 'dxcl_merchant_edit_overrides';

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
    records.unshift(record);
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(records.slice(0, 500)));
  } catch (e) {
    console.error('Failed to append status update record to localStorage', e);
  }
}

/**
 * 填充演示记录（仅当本地无记录时调用，不影响真实操作记录）
 */
export function seedStatusUpdateRecords(records: StatusUpdateRecord[]): void {
  try {
    localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Failed to seed status update records to localStorage', e);
  }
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
