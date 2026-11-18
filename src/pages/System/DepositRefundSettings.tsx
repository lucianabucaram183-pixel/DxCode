import React, { useEffect, useMemo, useState } from 'react';
import { Wallet, CheckCircle2, Info, RotateCcw, Save, ShieldCheck, Check, Users, Bot, UserCog } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { usePermission } from '../../hooks/usePermission';
import { useRoleUserStore } from '../../store/useRoleUserStore';
import MultiSelect from '../../components/ui/MultiSelect';
import {
  useDepositRefundSettingsStore,
  DEPOSIT_REFUND_METHODS,
  type DepositRefundMethod,
} from '../../store/useDepositRefundSettingsStore';

interface MethodMeta {
  key: DepositRefundMethod;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}

const METHOD_METAS: Record<DepositRefundMethod, MethodMeta> = {
  多鑫退款: {
    key: '多鑫退款',
    desc: '选中可在押金退款申请选择多鑫退款。',
    icon: <Wallet size={16} className="text-blue-600 dark:text-blue-400" />,
    accent: 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/25',
  },
  团队退款: {
    key: '团队退款',
    desc: '选中可在押金退款申请选择团队退款。',
    icon: <Users size={16} className="text-purple-600 dark:text-purple-400" />,
    accent: 'border-purple-200 dark:border-purple-900/60 bg-purple-50/60 dark:bg-purple-950/25',
  },
};

export default function DepositRefundSettings() {
  const { refundMethods, manualAuditByCs, auditRoles, updatedAt, operator, saveSettings, resetSettings } =
    useDepositRefundSettingsStore();
  const { user } = useAuthStore();
  const { hasButton } = usePermission();
  const canSave = hasButton('btn:system:deposit-refund-setting:save');
  const canReset = hasButton('btn:system:deposit-refund-setting:reset');

  const roles = useRoleUserStore((state) => state.roles);
  /** 审核角色可选项（来源：角色管理中的全部角色） */
  const roleOptions = useMemo(() => roles.map((r) => ({ value: r.name, label: r.name })), [roles]);

  const [draftMethods, setDraftMethods] = useState<DepositRefundMethod[]>(refundMethods);
  const [draftManualAudit, setDraftManualAudit] = useState(manualAuditByCs);
  // 多鑫客服审核节点的审核角色（可多选）
  const [draftAuditRoles, setDraftAuditRoles] = useState<string[]>(auditRoles || []);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setDraftMethods(refundMethods);
    setDraftManualAudit(manualAuditByCs);
    setDraftAuditRoles(auditRoles || []);
  }, [refundMethods, manualAuditByCs, auditRoles]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  /** 切换退款方式：多选，但至少保留一项 */
  const handleToggleMethod = (method: DepositRefundMethod) => {
    setDraftMethods((prev) => {
      if (prev.includes(method)) {
        if (prev.length === 1) {
          setToast({ text: '押金退款方式至少需要勾选一个！', type: 'error' });
          return prev;
        }
        return prev.filter((m) => m !== method);
      }
      return DEPOSIT_REFUND_METHODS.filter((m) => m === method || prev.includes(m));
    });
  };

  const hasChanged = useMemo(() => {
    const sameMethods =
      draftMethods.length === refundMethods.length && draftMethods.every((m) => refundMethods.includes(m));
    // 系统自动审核时不比较审核角色（保存时会被清空）
    const effectiveRoles = draftManualAudit ? draftAuditRoles : [];
    const savedRoles = auditRoles || [];
    const sameRoles =
      effectiveRoles.length === savedRoles.length && effectiveRoles.every((r) => savedRoles.includes(r));
    return !sameMethods || draftManualAudit !== manualAuditByCs || !sameRoles;
  }, [draftMethods, refundMethods, draftManualAudit, manualAuditByCs, draftAuditRoles, auditRoles]);

  const handleSave = () => {
    const res = saveSettings(
      { refundMethods: draftMethods, manualAuditByCs: draftManualAudit, auditRoles: draftAuditRoles },
      user?.username
    );
    setToast({ text: res.message, type: res.success ? 'success' : 'error' });
  };

  const handleReset = () => {
    resetSettings(user?.username);
    setToast({ text: '已恢复默认设置（多鑫退款 + 团队退款，多鑫客服人工审核，未指定审核角色）', type: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* 页面标题 */}
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center shrink-0">
          <Wallet size={18} className="text-primary-600 dark:text-primary-400" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-800 dark:text-zinc-100">押金退款设置</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            配置押金退款方式，以及多鑫客服审核环节是否需要人工审核。
          </p>
        </div>
      </div>

      {/* 说明条 */}
      <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-[12px] text-amber-800 dark:text-amber-300">
        <Info size={14} className="mt-0.5 shrink-0" />
        <span>
          押金退款方式可多选，但至少勾选一个；关闭「多鑫客服人工审核」后，申请提交时系统自动完成多鑫客服审核环节，押金退款审核列表不再产生待办。
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* 配置一：押金退款方式（多选，至少一个） */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-primary-600 dark:text-primary-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-zinc-100">押金退款方式</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-slate-50 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
                可多选 · 至少 1 项
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed">
              选中的退款方式可在发起退款申请时选择，未选中的退款方式不可选择。
            </p>
          </div>

          <div className="p-5 space-y-2.5">
            {DEPOSIT_REFUND_METHODS.map((method) => {
              const meta = METHOD_METAS[method];
              const checked = draftMethods.includes(method);
              return (
                <button
                  key={method}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleToggleMethod(method)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-500/20 ${
                    checked
                      ? `${meta.accent} shadow-xs`
                      : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 w-4 h-4 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                        checked
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : 'bg-white dark:bg-zinc-900 border-slate-300 dark:border-zinc-600'
                      }`}
                    >
                      {checked && <Check size={11} strokeWidth={3} />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-100">
                        {meta.icon}
                        {meta.key}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {meta.desc}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 pt-1">
              系统内已产生在途退款单据的退款方式不可关闭。
            </p>
          </div>
        </section>

        {/* 配置二：多鑫客服人工审核（不使用 overflow-hidden，避免裁剪「审核角色」下拉面板） */}
        <section className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bot size={16} className="text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-zinc-100">多鑫客服人工审核</h2>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  draftManualAudit
                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                }`}
              >
                {draftManualAudit ? '人工审核' : '系统自动审核'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed">
              选中后，押金退款申请需由多鑫客服人工审核；未选中时，系统在申请提交时自动完成「多鑫客服审核」环节。
            </p>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-700 dark:text-zinc-200">走人工审核</div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  {draftManualAudit
                    ? '退款申请审批节点到多鑫客服，由多鑫客服审核通过 / 驳回。'
                    : '申请提交后系统自动通过多鑫客服审核环节'}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draftManualAudit}
                aria-label="多鑫客服人工审核"
                onClick={() => setDraftManualAudit((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/30 cursor-pointer ${
                  draftManualAudit ? 'bg-primary-500' : 'bg-slate-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    draftManualAudit ? 'translate-x-[22px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>

            {/* 审核角色：可多选，所选角色均可参与「多鑫客服审核」节点 */}
            <div
              className={`rounded-xl border p-3 space-y-2 transition-colors ${
                draftManualAudit
                  ? 'border-slate-200 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-800/40'
                  : 'border-dashed border-slate-200 dark:border-zinc-700 bg-slate-50/40 dark:bg-zinc-800/20'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200">
                    <UserCog size={13} className="text-primary-600 dark:text-primary-400" />
                    审核角色
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                    {draftManualAudit
                      ? '可多选，所选角色的用户均可参与该节点审核。'
                      : '系统自动审核，无需配置审核角色。'}
                  </div>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-950/60 dark:text-primary-300 dark:border-primary-800">
                  可多选
                </span>
              </div>

              <MultiSelect
                options={roleOptions}
                value={draftAuditRoles}
                onChange={setDraftAuditRoles}
                placeholder={draftManualAudit ? '请选择参与该节点审核的角色' : '系统自动审核，未配置角色'}
                searchable
                disabled={!draftManualAudit}
              />

              {draftManualAudit && draftAuditRoles.length === 0 && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed">
                  未选择角色时，该审核节点不做角色限制。
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-zinc-500">
              <span>最近保存：{updatedAt || '—'}</span>
              <span>操作人：{operator || '—'}</span>
            </div>
          </div>
        </section>
      </div>

      {/* 底部操作 */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-slate-400 dark:text-zinc-500">
          设置保存后立即生效，影响范围：库存管理 · 支付设备押金记录/退款申请、财务管理 · 押金退款审核
        </span>
        <div className="flex items-center gap-2.5">
          {canReset && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw size={14} />
              恢复默认
            </button>
          )}
          {canSave && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanged}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors ${
                hasChanged
                  ? 'bg-primary-500 hover:bg-primary-600 text-white cursor-pointer'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
              }`}
            >
              <Save size={14} />
              保存设置
            </button>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[80] px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 border ${
            toast.type === 'success'
              ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : 'bg-white dark:bg-zinc-900 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
          }`}
        >
          <CheckCircle2 size={14} />
          {toast.text}
        </div>
      )}
    </div>
  );
}
