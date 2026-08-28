import React, { useState } from 'react';
import { X, Save, PencilLine, AlertCircle, AlertTriangle, Lock, Eye } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useAuthStore } from '../../store/useAuthStore';
import { appendStatusUpdateRecord, saveMerchantOverride, formatNow } from '../../utils/merchantStorage';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onSaved?: (updated: Merchant) => void;
}

type TabKey = 'basic' | 'contract' | 'settlement';

/** 字段配置 */
interface FieldDef {
  key: keyof Merchant;
  label: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  type?: 'text' | 'select' | 'textarea';
  options?: string[];
  colSpan?: number;
}

/** 置灰字段 key */
const DISABLED_KEYS: (keyof Merchant)[] = [
  'id',
  'salesPersonPhone',
  'bankManagerPhone',
  'channel',
  'bankManagerName',
];

/** 基本信息上半部分——核心字段
 *  可编辑：商户名称、经营名称、三方商户号；其余全部置灰不可变更 */
const BASIC_MAIN_FIELDS: FieldDef[] = [
  { key: 'id', label: '商户ID', disabled: true },
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'merchantNature', label: '商户性质', type: 'select', options: ['个体户', '企业', '其他'], disabled: true },
  { key: 'aggregatedMerchantId', label: '聚合商户号', disabled: true },
  { key: 'thirdPartyMerchantId', label: '三方商户号' },
  { key: 'salesPersonPhone', label: '业务员手机号', disabled: true },
  { key: 'auditStatus', label: '审核状态', disabled: true },
  { key: 'networkTime', label: '入网时间', disabled: true },
  { key: 'wechatMerchantId', label: '微信子商户号', disabled: true },
  { key: 'alipayMerchantId', label: '支付宝子商户号', disabled: true },
  { key: 'channel', label: '所属通道', disabled: true },
];

/** 基本信息下半部分——其他
 *  全部置灰不可变更（报名银行活动权限在「商户报名活动变更」按钮中） */
const BASIC_OTHER_FIELDS: FieldDef[] = [
  { key: 'signupActivity', label: '报名银行活动', disabled: true },
  { key: 'businessHours', label: '营业时间', disabled: true },
  { key: 'category1', label: '一级类目', disabled: true },
  { key: 'category2', label: '二级类目', disabled: true },
  { key: 'expansionMethod', label: '拓展方式', disabled: true },
  { key: 'serviceProviderCode', label: '服务商编号', disabled: true },
];

/** 向后兼容：BASIC_FIELDS = 全部基本字段 */
const BASIC_FIELDS: FieldDef[] = [...BASIC_MAIN_FIELDS, ...BASIC_OTHER_FIELDS];

const CONTRACT_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'registeredName', label: '注册名称', disabled: true },
  { key: 'legalPerson', label: '法人姓名', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
  { key: 'merchantRegion', label: '商户区域', disabled: true },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2, disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', disabled: true },
  { key: 'contactPhone', label: '联系人电话', disabled: true },
];

const SETTLEMENT_FIELDS: FieldDef[] = [
  { key: 'bankName', label: '银行', disabled: true },
  { key: 'unionPayCode', label: '联行号', disabled: true },
  { key: 'branchName', label: '支行名称', disabled: true },
  { key: 'branchRegion', label: '支行所在区域', disabled: true },
  { key: 'accountHolderName', label: '开户人名称', disabled: true },
  { key: 'accountType', label: '账号类型', type: 'select', options: ['对私法人', '对公'], disabled: true },
  { key: 'accountNumber', label: '帐号', disabled: true },
  { key: 'idType', label: '证件类型', type: 'select', options: ['身份证', '护照', '其他'], disabled: true },
  { key: 'idNumber', label: '证件号', disabled: true },
  { key: 'reservedPhone', label: '预留电话', disabled: true },
  { key: 'idAddress', label: '证件地址', colSpan: 2, disabled: true },
];

const ALL_FIELDS = [...BASIC_FIELDS, ...CONTRACT_BUSINESS_FIELDS, ...SETTLEMENT_FIELDS];

/** 影像资料配置 */
const IMAGE_MATERIALS = [
  { key: 'businessLicenseImg', label: '营业执照', icon: '📄', gradient: 'from-sky-100 to-blue-200', iconColor: 'text-blue-600' },
  { key: 'storefrontImg', label: '门头照', icon: '🏪', gradient: 'from-emerald-100 to-teal-200', iconColor: 'text-emerald-600' },
  { key: 'cashierImg', label: '收银台照', icon: '🛒', gradient: 'from-amber-100 to-orange-200', iconColor: 'text-amber-600' },
  { key: 'interiorImg', label: '店内环境照', icon: '🪑', gradient: 'from-violet-100 to-purple-200', iconColor: 'text-violet-600' },
  { key: 'idCardFrontImg', label: '身份证正面照', icon: '🪪', gradient: 'from-red-100 to-pink-200', iconColor: 'text-red-600' },
  { key: 'idCardBackImg', label: '身份证反面照', icon: '🪪', gradient: 'from-gray-100 to-slate-200', iconColor: 'text-slate-600' },
  { key: 'policyNoticeImg', label: '手持政策告知书', icon: '📋', gradient: 'from-rose-100 to-pink-200', iconColor: 'text-rose-600', optional: true },
  { key: 'supplementImg', label: '补充资料', icon: '📎', gradient: 'from-slate-100 to-gray-300', iconColor: 'text-slate-600', optional: true },
];

export default function MerchantBasicInfoChangeModal({ merchant, onClose, onSaved }: Props) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';
  const [activeTab, setActiveTab] = useState<TabKey>('basic');

  const [form, setForm] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    ALL_FIELDS.forEach((f) => {
      init[f.key] = String(merchant[f.key] ?? '');
    });
    return init;
  });

  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const updateField = (key: keyof Merchant, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const buildChanges = () => {
    const changes: { field: string; oldValue: string; newValue: string }[] = [];
    ALL_FIELDS.forEach((f) => {
      if (f.disabled) return;
      const oldValue = String(merchant[f.key] ?? '');
      const newValue = String(form[f.key] ?? '').trim();
      if (oldValue !== newValue) {
        changes.push({ field: f.label, oldValue: oldValue || '—', newValue: newValue || '—' });
      }
    });
    return changes;
  };

  const handleSave = () => {
    const required = ALL_FIELDS.filter((f) => f.required && !f.disabled);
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

    setConfirming(true);
  };

  const confirmSave = () => {
    const changes = buildChanges();
    const updated: Merchant = { ...merchant };
    ALL_FIELDS.forEach((f) => {
      if (!f.disabled) {
        updated[f.key] = String(form[f.key] ?? '').trim() as never;
      }
    });

    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);
    appendStatusUpdateRecord({
      id: `${Date.now()}-${merchant.id}`,
      merchantId: merchant.id,
      merchantName: updated.merchantName,
      operatingName: updated.operatingName,
      merchantNature: updated.merchantNature,
      contactPerson: updated.contactPerson,
      contactPhone: updated.contactPhone,
      thirdPartyMerchantId: updated.thirdPartyMerchantId,
      aggregatedMerchantId: updated.aggregatedMerchantId,
      channel: updated.channel,
      auditStatus: updated.auditStatus,
      merchantStatus: updated.merchantStatus,
      operationType: '变更基础信息',
      operator,
      operationTime: formatNow(),
      changes,
    });

    setConfirming(false);
    onSaved?.(updated);
    onClose();
  };

  const inputCls =
    'w-full border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-100 transition bg-white';
  const disabledCls =
    'w-full border border-gray-200 rounded px-3 py-1.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed outline-none';

  const renderFieldInput = (f: FieldDef) => {
    const val = form[f.key] ?? '';
    const isDisabled = f.disabled || false;

    if (isDisabled) {
      return (
        <div className="relative">
          <input type="text" value={val} disabled className={disabledCls} />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300">
            <Lock size={12} />
          </span>
        </div>
      );
    }

    if (f.type === 'select') {
      return (
        <select value={val} onChange={(e) => updateField(f.key, e.target.value)} className={inputCls}>
          <option value="">请选择</option>
          {f.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (f.type === 'textarea') {
      return (
        <textarea
          value={val}
          placeholder={f.placeholder || `请输入${f.label}`}
          onChange={(e) => updateField(f.key, e.target.value)}
          rows={2}
          className={`${inputCls} resize-none`}
        />
      );
    }

    return (
      <input
        type="text"
        value={val}
        placeholder={f.placeholder || `请输入${f.label}`}
        onChange={(e) => updateField(f.key, e.target.value)}
        className={inputCls}
      />
    );
  };

  /** 渲染表格行 */
  const renderFieldRows = (fields: FieldDef[]) => {
    const rows: (FieldDef | [FieldDef, FieldDef?])[] = [];
    let i = 0;
    while (i < fields.length) {
      const f = fields[i];
      if (f.colSpan === 2) {
        rows.push(f);
        i++;
      } else {
        const next = fields[i + 1];
        if (next && next.colSpan !== 2) {
          rows.push([f, next]);
          i += 2;
        } else {
          rows.push([f]);
          i++;
        }
      }
    }

    return (
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        {rows.map((row, idx) => {
          const isLast = idx === rows.length - 1;
          if (Array.isArray(row)) {
            const [f1, f2] = row;
            return (
              <div
                key={idx}
                className={`grid grid-cols-[140px_1fr_140px_1fr] ${isLast ? '' : 'border-b border-gray-200'}`}
              >
                {/* 字段1 */}
                <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                  {f1.label}
                  {f1.required && !f1.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                </div>
                <div className="px-4 py-2 border-r border-gray-200 flex items-center">{renderFieldInput(f1)}</div>
                {/* 字段2 */}
                {f2 ? (
                  <>
                    <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                      {f2.label}
                      {f2.required && !f2.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                    </div>
                    <div className="px-4 py-2 flex items-center">{renderFieldInput(f2)}</div>
                  </>
                ) : (
                  <>
                    <div className="px-4 py-3 bg-gray-50 border-r border-gray-200 border-l border-gray-200" />
                    <div className="px-4 py-2" />
                  </>
                )}
              </div>
            );
          } else {
            // 跨列字段独占一行
            return (
              <div
                key={idx}
                className={`grid grid-cols-[140px_1fr_140px_1fr] ${isLast ? '' : 'border-b border-gray-200'}`}
              >
                <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                  {row.label}
                  {row.required && !row.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                </div>
                <div className="px-4 py-2 col-span-3 flex items-center">{renderFieldInput(row)}</div>
              </div>
            );
          }
        })}
      </div>
    );
  };

  /** 渲染影像资料 */
  const renderImageMaterials = () => {
    return (
      <div className="mt-6">
        <h4 className="text-base font-bold text-gray-900 mb-4">影像资料</h4>
        <div className="grid grid-cols-6 gap-4">
          {IMAGE_MATERIALS.map((img) => (
            <div key={img.key} className="text-center">
              <div
                className={`aspect-[4/3] rounded-lg border border-gray-200 bg-gradient-to-br ${img.gradient} flex items-center justify-center relative group cursor-pointer hover:shadow-md hover:border-gray-300 transition`}
              >
                <span className={`text-3xl ${img.iconColor} drop-shadow-sm`}>{img.icon}</span>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-lg">
                  <Eye size={20} className="text-white drop-shadow" />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1.5">
                {img.label}
                {img.optional && <span className="text-gray-400">(非必填)</span>}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'basic', label: '基本信息' },
    { key: 'contract', label: '签约信息' },
    { key: 'settlement', label: '结算信息' },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* 头部 */}
        <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm">
              <PencilLine size={20} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-gray-900">商户基本信息变更</h2>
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
          <div className="flex items-start gap-2.5 text-amber-800">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">请谨慎操作！</p>
              <p>
                该功能用于纠正商户信息错误，保存后永久留痕，可在「兴业通道审核状态修改记录」中查看变更明细。
              </p>
            </div>
          </div>
        </div>

        {/* Tab 导航 */}
        <div className="px-7 pt-4 shrink-0">
          <div className="flex border-b border-gray-200">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-5 py-3 text-sm font-semibold transition border-b-2 -mb-px ${
                  activeTab === t.key
                    ? 'text-primary-600 border-primary-600'
                    : 'text-gray-500 border-transparent hover:text-gray-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 表单内容 */}
        <div className="flex-1 overflow-y-auto px-7 py-5">
          {activeTab === 'basic' && (
            <div className="space-y-6">
              <div>{renderFieldRows(BASIC_MAIN_FIELDS)}</div>
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3">其他</h4>
                {renderFieldRows(BASIC_OTHER_FIELDS)}
              </div>
            </div>
          )}

          {activeTab === 'contract' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3">经营信息</h4>
                {renderFieldRows(CONTRACT_BUSINESS_FIELDS)}
              </div>
              {renderImageMaterials()}
            </div>
          )}

          {activeTab === 'settlement' && (
            <div className="space-y-6">
              {merchant.needCard === false ? (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3">结算信息</h4>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                    <div className="flex items-center">
                      <span className="w-[140px] shrink-0 text-sm font-medium text-gray-700">是否需要开卡</span>
                      <span className="text-sm text-gray-900">是</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3">结算信息</h4>
                  {renderFieldRows(SETTLEMENT_FIELDS)}
                  {/* 结算卡照片 */}
                  <div className="mt-5">
                    <label className="block text-sm font-medium text-gray-700 mb-2">结算卡照片</label>
                    <div className={`aspect-[4/3] rounded-lg border border-gray-200 bg-gradient-to-br from-cyan-100 to-blue-200 flex items-center justify-center relative w-[160px]`}>
                      {merchant.settlementCardImg ? (
                        <img src={merchant.settlementCardImg} alt="结算卡照片" className="w-full h-full object-cover rounded-lg" />
                      ) : (
                        <>
                          <span className="text-3xl text-blue-600 drop-shadow-sm">💳</span>
                          <p className="absolute bottom-2 text-xs text-gray-500">暂无图片</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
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
                您正在修改「{merchant.merchantName}」的商户资料，本次修改涉及 {buildChanges().length}{' '}
                个字段，保存后立即生效且无法撤销。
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
