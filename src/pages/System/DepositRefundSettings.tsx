import React, { useEffect, useMemo, useState } from 'react';
import { Wallet, CheckCircle2, Info, RotateCcw, Save, ShieldCheck, Users } from 'lucide-react';
import MultiSelect from '../../components/ui/MultiSelect';
import { useRoleUserStore } from '../../store/useRoleUserStore';
import { useAuthStore } from '../../store/useAuthStore';
import { usePermission } from '../../hooks/usePermission';
import {
  useDepositRefundSettingsStore,
  type RefundSettingKey,
} from '../../store/useDepositRefundSettingsStore';

interface CardMeta {
  key: RefundSettingKey;
  title: string;
  desc: string;
  accent: string;
  iconColor: string;
}

const CARDS: CardMeta[] = [
  {
    key: 'duoxin',
    title: '多鑫退款',
    desc: '平台发起退款（线上原路退回 / 线下对私转账），适用于商户押金退还场景。',
    accent: 'border-blue-200/70 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    key: 'team',
    title: '团队退款',
    desc: '团队垫付退款（线下团队转账），适用于团队先行垫付押金后向平台申请回款场景。',
    accent: 'border-purple-200/70 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20',
    iconColor: 'text-purple-600 dark:text-purple-400',
  },
];

export default function DepositRefundSettings() {
  const { settings, saveSetting, resetSettings } = useDepositRefundSettingsStore();
  const { roles } = useRoleUserStore();
  const { user } = useAuthStore();
  const { hasButton } = usePermission();
  const canSave = hasButton('btn:system:deposit-refund-setting:save');
  const canReset = hasButton('btn:system:deposit-refund-setting:reset');

  const [draft, setDraft] = useState<Record<RefundSettingKey, { manualAudit: boolean; auditRoles: string[] }>>({
    duoxin: { manualAudit: settings.duoxin.manualAudit, auditRoles: settings.duoxin.auditRoles },
    team: { manualAudit: settings.team.manualAudit, auditRoles: settings.team.auditRoles },
  });
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setDraft({
      duoxin: { manualAudit: settings.duoxin.manualAudit, auditRoles: settings.duoxin.auditRoles },
      team: { manualAudit: settings.team.manualAudit, auditRoles: settings.team.auditRoles },
    });
  }, [settings]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const roleOptions = useMemo(
    () => roles.map((r) => ({ value: r.name, label: r.name })),
    [roles],
  );

  const hasChanged = useMemo(
    () =>
      (['duoxin', 'team'] as RefundSettingKey[]).some(
        (key) =>
          draft[key].manualAudit !== settings[key].manualAudit ||
          draft[key].auditRoles.join(',') !== settings[key].auditRoles.join(','),
      ),
    [draft, settings],
  );

  const handleToggle = (key: RefundSettingKey) => {
    setDraft((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        manualAudit: !prev[key].manualAudit,
        // 关闭人工审核时清空角色；开启时若无角色则默认带出财务主管
        auditRoles: prev[key].manualAudit
          ? []
          : prev[key].auditRoles.length > 0
          ? prev[key].auditRoles
          : ['财务主管'],
      },
    }));
  };

  const handleSave = () => {
    for (const card of CARDS) {
      const res = saveSetting(card.key, draft[card.key], user?.username);
      if (!res.success) {
        setToast({ text: res.message, type: 'error' });
        return;
      }
    }
    setToast({ text: '押金退款设置已保存并生效！', type: 'success' });
  };

  const handleReset = () => {
    resetSettings(user?.username);
    setToast({ text: '已恢复默认设置（人工审核 + 财务主管）', type: 'success' });
  };

  return (
    <div className="space-y-5">
      {/* 页面标题 */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center shrink-0">
            <Wallet size={18} className="text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800 dark:text-zinc-100">押金退款设置</h1>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              分别配置多鑫退款与团队退款是否需要人工审核，以及可执行审核的角色范围。
            </p>
          </div>
        </div>
      </div>

      {/* 说明条 */}
      <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-[12px] text-amber-800 dark:text-amber-300">
        <Info size={14} className="mt-0.5 shrink-0" />
        <span>
          关闭「人工审核」后，该类型退款申请提交即自动审核通过并置为已退款，押金退款审核列表不再产生待办；开启时，仅所选审核角色（超级管理员除外）可通过或驳回该类型单据。
        </span>
      </div>

      {/* 两类退款设置卡片 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {CARDS.map((card) => {
          const item = draft[card.key];
          const saved = settings[card.key];
          return (
            <div
              key={card.key}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden"
            >
              <div className={`px-5 py-4 border-b border-slate-100 dark:border-zinc-800 ${card.accent}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={16} className={card.iconColor} />
                    <h2 className="text-sm font-bold text-slate-800 dark:text-zinc-100">{card.title}</h2>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      saved.manualAudit
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                    }`}
                  >
                    {saved.manualAudit ? '需人工审核' : '免审核·自动通过'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed">{card.desc}</p>
              </div>

              <div className="p-5 space-y-5">
                {/* 是否人工审核 */}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-slate-700 dark:text-zinc-200">人工审核</div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                      关闭后提交即自动通过，不再进入财务审核待办
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.manualAudit}
                    aria-label={`${card.title}是否人工审核`}
                    onClick={() => handleToggle(card.key)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500/30 ${
                      item.manualAudit ? 'bg-primary-500' : 'bg-slate-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        item.manualAudit ? 'translate-x-[22px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>

                {/* 审核角色 */}
                <div>
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Users size={13} className="text-slate-400" />
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-200">审核角色</label>
                    <span className="text-[11px] text-slate-400">
                      {item.manualAudit ? '（可多选，至少一个）' : '（免审核时无需配置）'}
                    </span>
                  </div>
                  <MultiSelect
                    options={roleOptions}
                    value={item.auditRoles}
                    onChange={(value) =>
                      setDraft((prev) => ({ ...prev, [card.key]: { ...prev[card.key], auditRoles: value } }))
                    }
                    placeholder={item.manualAudit ? '请选择可审核该类型退款的角色' : '已关闭人工审核'}
                    searchable
                    disabled={!item.manualAudit}
                  />
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1.5">
                    超级管理员不受角色限制；未配置角色时视为全部角色可审核。
                  </p>
                </div>

                {/* 保存信息 */}
                <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-slate-400 dark:text-zinc-500">
                  <span>最近保存：{saved.updatedAt || '—'}</span>
                  <span>操作人：{saved.operator || '—'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 底部操作 */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-[11px] text-slate-400 dark:text-zinc-500">
          设置保存后立即生效，影响范围：库存管理 · 退款申请、财务管理 · 押金退款审核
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
