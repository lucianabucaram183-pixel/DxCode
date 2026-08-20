import React, { useMemo, useState } from 'react';
import { X, History, PencilLine, AlertTriangle, ShieldAlert } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { readStatusUpdateRecords } from '../../utils/merchantStorage';
import { usePermission } from '../../hooks/usePermission';
import MerchantEditModal from './MerchantEditModal';
import { EDIT_FIELD_LABEL_TO_KEY } from './MerchantEditModal';

interface MerchantOperationLogModalProps {
  /** 查看日志的商户；不传则展示全部商户的操作日志（总入口模式） */
  merchant?: Merchant;
  /** 总入口模式下传入商户列表，供「编辑资料」反查具体商户 */
  allMerchants?: Merchant[];
  onClose: () => void;
  /** 编辑资料保存成功后通知父组件刷新列表数据 */
  onDataChanged?: () => void;
}

/** 操作类型徽标配色 */
const TYPE_BADGE: Record<string, string> = {
  三方商户信息覆盖: 'bg-sky-50 text-sky-700 border-sky-200',
  批量审核状态变更: 'bg-violet-50 text-violet-700 border-violet-200',
  编辑资料: 'bg-amber-50 text-amber-700 border-amber-200',
};

interface LogItemProps {
  record: {
    id?: string;
    merchantId?: string;
    merchantName?: string;
    aggregatedMerchantId?: string;
    operationType?: string;
    operator?: string;
    operationTime?: string;
    changes?: { field: string; oldValue: string; newValue: string }[];
  };
  canEdit: boolean;
  onEdit: () => void;
  /** 总入口模式下展示所属商户信息 */
  showMerchantInfo?: boolean;
}

function LogItem({ record, canEdit, onEdit, showMerchantInfo }: LogItemProps) {
  const badge = TYPE_BADGE[record.operationType ?? ''] ?? 'bg-gray-100 text-gray-600 border-gray-200';
  const changes = record.changes ?? [];
  const isEdit = record.operationType === '编辑资料';

  return (
    <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm hover:shadow-md transition">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${badge}`}>
            {record.operationType ?? '操作记录'}
          </span>
          {showMerchantInfo && (
            <span className="text-xs font-medium text-gray-600">
              {record.merchantName ?? '—'}
              {record.aggregatedMerchantId ? `（${record.aggregatedMerchantId}）` : ''}
            </span>
          )}
          <span className="text-xs text-gray-400">{record.operator ?? '—'} · {record.operationTime ?? '—'}</span>
        </div>
        {canEdit && !isEdit && (
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-primary-600 bg-primary-50 border border-primary-100 hover:bg-primary-100 transition"
          >
            <PencilLine size={14} />
            编辑资料
          </button>
        )}
      </div>

      {isEdit && (
        <div className="mt-3 flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
          <ShieldAlert size={14} className="mt-0.5 shrink-0" />
          <span>高级角色通过「编辑资料」修正的覆盖数据，修改字段有限（仅本次覆盖涉及的字段）。</span>
        </div>
      )}

      {changes.length > 0 && (
        <div className="mt-3">
          <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary-400" />
            {isEdit ? '本次修正明细' : '本次覆盖明细（覆盖前 → 覆盖后）'}
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {changes.map((c, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-lg bg-gray-50 border border-gray-100 text-xs">
                <span className="text-gray-500 font-medium shrink-0 w-28">{c.field}</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-gray-400 line-through truncate">{c.oldValue}</span>
                  <span className="text-gray-400 shrink-0">→</span>
                  <span className="text-rose-600 font-semibold truncate">{c.newValue}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-gray-400">
            {isEdit
              ? '以上字段为上次覆盖时不一致、被操作人员手动匹配修改的字段。'
              : '手动匹配时至少存在一条数据不一致，以上字段即为本次覆盖中被修改的数据。'}
          </p>
        </div>
      )}
    </div>
  );
}

export default function MerchantOperationLogModal({ merchant, allMerchants, onClose, onDataChanged }: MerchantOperationLogModalProps) {
  const { hasButton } = usePermission();
  const hasEditPermission = hasButton('btn:merchant:record:edit');
  /** 总入口模式：不绑定单个商户，展示全部操作日志 */
  const isGlobal = !merchant;

  const records = useMemo(() => {
    const all = readStatusUpdateRecords() ?? [];
    const scoped = merchant
      ? all.filter((r) => r.merchantId === merchant.id || (!r.merchantId && r.merchantName === merchant.merchantName))
      : all;
    return scoped.sort((a, b) => String(b.operationTime ?? '').localeCompare(String(a.operationTime ?? '')));
  }, [merchant?.id, merchant?.merchantName]);

  const [editingRecord, setEditingRecord] = useState<{
    merchantId?: string;
    changes?: { field: string; oldValue: string; newValue: string }[];
    operationType?: string;
  } | null>(null);

  /** 从覆盖记录中反查本次覆盖涉及的字段 key，作为编辑资料的可编辑范围 */
  const editableFields = useMemo(() => {
    if (!editingRecord?.changes) return undefined;
    const keys = editingRecord.changes
      .map((c) => EDIT_FIELD_LABEL_TO_KEY[c.field])
      .filter((k): k is keyof Merchant => Boolean(k));
    return keys.length ? keys : undefined;
  }, [editingRecord]);

  /** 编辑资料所针对的商户：单商户模式直接用 merchant；总入口模式按 merchantId 从列表中反查 */
  const editingMerchant = useMemo(() => {
    if (!editingRecord) return undefined;
    if (merchant) return merchant;
    return allMerchants?.find((m) => m.id === editingRecord.merchantId);
  }, [editingRecord, merchant, allMerchants]);

  const handleEditRecord = (record: typeof editingRecord) => {
    setEditingRecord(record);
  };

  /** 单条记录是否可编辑：总入口模式下需能反查到对应商户 */
  const canEditRecord = (r: { merchantId?: string }) => {
    if (!hasEditPermission) return false;
    if (merchant) return true;
    return Boolean(allMerchants?.find((m) => m.id === r.merchantId));
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
          {/* 头部 */}
          <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm">
                <History size={20} />
              </span>
              <div>
                <h2 className="text-lg font-bold text-gray-900">操作日志</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {merchant
                    ? `${merchant.merchantName}（${merchant.aggregatedMerchantId || merchant.id}）· 共 ${records.length} 条记录`
                    : `全部商户 · 共 ${records.length} 条记录`}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
            >
              <X size={18} />
            </button>
          </div>

          {/* 日志列表 */}
          <div className="flex-1 overflow-y-auto px-7 py-5 space-y-3 bg-gray-50/50">
            {records.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-gray-300 mb-3">
                  <History size={26} />
                </span>
                <p className="text-sm font-medium text-gray-400">暂无操作记录</p>
                <p className="text-xs text-gray-300 mt-1">
                  {merchant ? '该商户尚未产生三方导入覆盖、审核状态变更等操作' : '尚未产生三方导入覆盖、审核状态变更等操作'}
                </p>
              </div>
            ) : (
              records.map((r) => (
                <React.Fragment key={r.id ?? `${r.operationTime}-${r.operationType}`}>
                  <LogItem
                    record={r}
                    canEdit={canEditRecord(r)}
                    showMerchantInfo={isGlobal}
                    onEdit={() => handleEditRecord(r)}
                  />
                </React.Fragment>
              ))
            )}
          </div>

          {/* 底部提示 */}
          <div className="px-7 py-3.5 border-t border-gray-100 bg-white shrink-0">
            <p className="text-[11px] text-gray-400 flex items-start gap-1.5">
              <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-400" />
              日志仅记录「三方商户信息覆盖」「批量审核状态变更」「编辑资料」三类操作，修改后请留意数据一致性。
            </p>
          </div>
        </div>
      </div>

      {/* 编辑资料（仅本次覆盖涉及的字段） */}
      {editingRecord && editingMerchant && (
        <MerchantEditModal
          merchant={editingMerchant}
          editableFields={editableFields}
          sourceLabel={editingRecord.operationType}
          onClose={() => setEditingRecord(null)}
          onSaved={(updated) => {
            setEditingRecord(null);
            // 编辑后刷新列表数据（父组件通过 merchants 重新应用覆盖数据）
            onDataChanged?.();
            onClose();
          }}
        />
      )}
    </>
  );
}
