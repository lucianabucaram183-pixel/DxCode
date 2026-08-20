import React, { useState } from 'react';
import { X, Save, PencilLine, AlertCircle, AlertTriangle } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useAuthStore } from '../../store/useAuthStore';
import { appendStatusUpdateRecord, saveMerchantOverride, formatNow } from '../../utils/merchantStorage';

interface MerchantEditModalProps {
  /** 待编辑的商户（操作记录页点击「编辑资料」时传入） */
  merchant: Merchant;
  /** 关闭弹窗 */
  onClose: () => void;
  /** 保存成功后回调（返回编辑后的商户） */
  onSaved?: (updated: Merchant) => void;
  /** 仅允许编辑的字段 key 列表（来自某次覆盖操作涉及的字段）；不传则允许编辑全部字段 */
  editableFields?: (keyof Merchant)[];
  /** 本次覆盖操作来源说明（如「三方商户信息覆盖」「手动匹配」），用于提示文案 */
  sourceLabel?: string;
}

/** 可编辑字段配置 */
const EDIT_FIELDS: { key: keyof Merchant; label: string; required?: boolean; options?: string[]; placeholder?: string }[] = [
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称' },
  { key: 'contactPerson', label: '联系人', required: true },
  { key: 'contactPhone', label: '联系电话', required: true },
  { key: 'merchantNature', label: '商户性质', options: ['个体户', '企业', '个人'] },
  { key: 'accountType', label: '账户类型', options: ['对公', '对私法人', '对私非法人'] },
  { key: 'channel', label: '所属通道', options: ['易生', '乐刷', '富友', '银盛', '国通', '中投', '兴业自收单', '拉卡拉', '平安自收单'] },
  { key: 'auditStatus', label: '审核状态', options: ['未提交', '待预检', '预检中', '预检驳回', '终审中', '终审通过', '终审驳回', '审核通过'] },
  { key: 'merchantStatus', label: '商户状态', options: ['正常', '冻结', '注销'] },
  { key: 'transactionStatus', label: '交易状态', options: ['开启', '关闭'] },
  { key: 'legalPerson', label: '法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码' },
  { key: 'wechatMerchantId', label: '微信子商户号' },
  { key: 'alipayMerchantId', label: '支付宝子商户号' },
  { key: 'unionpayMerchantId', label: '银联商户号' },
  { key: 'salesPerson', label: '业务员信息' },
  { key: 'teamName', label: '所属团队' },
  { key: 'signupActivity', label: '报名银行活动' },
];

/** 字段中文标签 → key 映射（供覆盖记录反查可编辑字段范围） */
export const EDIT_FIELD_LABEL_TO_KEY: Record<string, keyof Merchant> = Object.fromEntries(
  EDIT_FIELDS.map((f) => [f.label, f.key])
) as Record<string, keyof Merchant>;

export default function MerchantEditModal({ merchant, onClose, onSaved, editableFields, sourceLabel }: MerchantEditModalProps) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';

  /** 本次允许编辑的字段（未传 editableFields 则编辑全部） */
  const scopeFields = editableFields?.length
    ? EDIT_FIELDS.filter((f) => editableFields.includes(f.key))
    : EDIT_FIELDS;

  const [form, setForm] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    scopeFields.forEach((f) => {
      init[f.key] = String(merchant[f.key] ?? '');
    });
    return init;
  });
  const [error, setError] = useState('');
  /** 二次确认阶段 */
  const [confirming, setConfirming] = useState(false);

  const updateField = (key: keyof Merchant, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  /** 对比编辑前后，生成变更明细 */
  const buildChanges = () => {
    const changes: { field: string; oldValue: string; newValue: string }[] = [];
    scopeFields.forEach((f) => {
      const oldValue = String(merchant[f.key] ?? '');
      const newValue = String(form[f.key] ?? '').trim();
      if (oldValue !== newValue) {
        changes.push({ field: f.label, oldValue: oldValue || '—', newValue: newValue || '—' });
      }
    });
    return changes;
  };

  const handleSave = () => {
    // 必填校验
    const required = scopeFields.filter((f) => f.required);
    const missing = required.find((f) => !String(form[f.key] ?? '').trim());
    if (missing) {
      setError(`请填写「${missing.label}」`);
      return;
    }

    const changes = buildChanges();
    if (changes.length === 0) {
      setError('未检测到任何字段修改，请修改后再保存');
      return;
    }

    // 二次确认
    setConfirming(true);
  };

  const confirmSave = () => {
    const changes = buildChanges();
    const updated: Merchant = { ...merchant };
    scopeFields.forEach((f) => {
      updated[f.key] = String(form[f.key] ?? '').trim() as never;
    });

    // 1. 持久化编辑后的商户数据（供列表页重新加载时合并）
    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);
    // 2. 追加一条「编辑资料」操作记录
    appendStatusUpdateRecord({
      id: `${Date.now()}-${merchant.id}`,
      merchantId: merchant.id,
      merchantName: updated.merchantName,
      operatingName: updated.operatingName,
      merchantNature: updated.merchantNature,
      contactPerson: updated.contactPerson,
      contactPhone: updated.contactPhone,
      aggregatedMerchantId: updated.aggregatedMerchantId,
      channel: updated.channel,
      operationType: '编辑资料',
      operator,
      operationTime: formatNow(),
      changes,
    });

    setConfirming(false);
    onSaved?.(updated);
    onClose();
  };

  const inputCls =
    'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition';

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* 头部 */}
        <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm">
              <PencilLine size={20} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-gray-900">编辑商户资料</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                商户号：{merchant.aggregatedMerchantId || '—'} · 当前操作人：{operator}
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

        {/* 小心操作提示 */}
        <div className="px-7 pt-4 shrink-0">
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">请谨慎操作！</p>
              <p>
                本次仅允许修改「{sourceLabel ? `${sourceLabel}产生的` : '本次覆盖'}字段」，修改保存后将覆盖商户资料并永久留痕，请务必与三方系统数据核对一致后再保存。
              </p>
            </div>
          </div>
        </div>

        {/* 表单 */}
        <div className="flex-1 overflow-y-auto px-7 py-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            {scopeFields.map((f) => (
              <div key={f.key} className={f.key === 'merchantName' || f.key === 'businessLicense' ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {f.label}
                  {f.required && <span className="text-rose-500 ml-0.5">*</span>}
                </label>
                {f.options ? (
                  <select
                    value={form[f.key] || ''}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    className={inputCls}
                  >
                    <option value="">请选择</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form[f.key] || ''}
                    placeholder={`请输入${f.label}`}
                    onChange={(e) => updateField(f.key, e.target.value)}
                    className={inputCls}
                  />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <p className="mt-4 text-xs text-gray-400">
            保存后将记录本次「编辑资料」操作，可在商户列表的「操作日志」中查看变更明细；修改后的商户数据会在商户列表中同步生效。
          </p>
        </div>

        {/* 底部按钮 */}
        <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-sm flex items-center gap-2 transition"
          >
            <Save size={16} />
            保存修改
          </button>
        </div>
      </div>

      {/* 二次确认弹窗 */}
      {confirming && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[110] p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                <AlertTriangle size={20} />
              </span>
              <h3 className="text-base font-bold text-gray-900">确认保存修改？</h3>
            </div>
            <div className="mt-4 space-y-2">
              <p className="text-sm text-gray-600 leading-relaxed">
                您正在修改「{merchant.merchantName}」的商户资料，本次修改涉及 {buildChanges().length} 个字段，保存后立即生效且无法撤销。
              </p>
              <div className="px-3 py-2.5 rounded-lg bg-gray-50 border border-gray-100 max-h-32 overflow-y-auto">
                {buildChanges().map((c) => (
                  <p key={c.field} className="text-xs text-gray-600 py-0.5">
                    <span className="text-gray-400 line-through">{c.oldValue}</span>
                    <span className="text-gray-400 mx-1">→</span>
                    <span className="text-primary-600 font-semibold">{c.newValue}</span>
                    <span className="text-gray-400">（{c.field}）</span>
                  </p>
                ))}
              </div>
              <p className="text-xs text-amber-600 font-medium">此操作涉及商户核心数据，请再次核对后确认！</p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setConfirming(false)}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition"
              >
                返回修改
              </button>
              <button
                onClick={confirmSave}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm flex items-center gap-2 transition"
              >
                <Save size={16} />
                确认保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
