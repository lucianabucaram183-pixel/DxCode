import React from 'react';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import { Store, Users2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Organization } from '../../../../../store/useOrgStore';
import M3Select from '../../../../../components/ui/M3Select';
import TeamCascader from '../TeamCascader';
import type { BatchMerchantMode } from '../../../../../viewmodels/useBatchTransferViewModel';

export interface BatchTransferSettingStepProps {
  organizations: Organization[];
  sourceOrgId: string;
  sourceOrgName: string;
  targetOrg: Organization | null;
  targetCascaderValue: string[];
  onTargetChange: (org: Organization | null, path: string[]) => void;
  effectiveDate: dayjs.Dayjs;
  onEffectiveDateChange: (date: dayjs.Dayjs) => void;
  reason: string;
  onReasonChange: (value: string) => void;
  merchantMode: BatchMerchantMode;
  onMerchantModeChange: (mode: BatchMerchantMode) => void;
  totalMerchantCount: number;
  transfereeOptions: { value: string; label: string }[];
  transfereeId: string;
  onTransfereeChange: (id: string) => void;
  transfereeUnavailableReason: string;
  blockReason: string;
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-zinc-100 shadow-2xs outline-none transition-all placeholder:font-normal placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** 步骤 3：转移设置（目标上级 / 生效日期 / 原因 / 商户处理方式） */
const BatchTransferSettingStep: React.FC<BatchTransferSettingStepProps> = (props) => {
  const {
    organizations,
    sourceOrgId,
    sourceOrgName,
    targetOrg,
    targetCascaderValue,
    onTargetChange,
    effectiveDate,
    onEffectiveDateChange,
    reason,
    onReasonChange,
    merchantMode,
    onMerchantModeChange,
    totalMerchantCount,
    transfereeOptions,
    transfereeId,
    onTransfereeChange,
    transfereeUnavailableReason,
    blockReason,
  } = props;

  const modeCards = [
    {
      mode: 'follow' as BatchMerchantMode,
      title: '商户跟随转移',
      desc: `转移成员的 ${totalMerchantCount} 家名下商户，团队归属同步变更为目标上级`,
      badge: '推荐',
      disabled: false,
    },
    {
      mode: 'retain' as BatchMerchantMode,
      title: '商户留在原团队',
      desc: `商户留在「${sourceOrgName || '来源上级'}」，需指定一名原团队成员接管`,
      badge: '需接管人',
      disabled: Boolean(transfereeUnavailableReason),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
          <span className="text-rose-500 mr-0.5">*</span>目标上级
          <span className="ml-2 font-normal text-slate-400">来源上级：{sourceOrgName || '—'}（不可选择）</span>
        </label>
        <div className="[&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-300 [&_.ant-select-selection-item]:!font-semibold [&_.ant-select-selection-item]:!text-xs dark:[&_.ant-select-selector]:!bg-zinc-800 dark:[&_.ant-select-selector]:!border-zinc-700">
          <TeamCascader
            organizations={organizations}
            currentOrgId=""
            value={targetCascaderValue}
            onChange={() => undefined}
            onSelectOrg={onTargetChange}
            allowNonTeamLevel
            disabledOrgIds={sourceOrgId ? [sourceOrgId] : []}
            placeholder="请选择目标上级（集团 / 运营中心 / 分公司 / 团队）"
          />
        </div>
        {targetOrg && (
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            已选择：{targetOrg.orgName}（{targetOrg.orgLevel}）
            {targetOrg.parentCompany !== '—' ? ` · ${targetOrg.orgRelation}` : ''}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            <span className="text-rose-500 mr-0.5">*</span>生效日期
          </label>
          <DatePicker
            className="w-full"
            value={effectiveDate}
            onChange={(d) => d && onEffectiveDateChange(d)}
            disabledDate={(current) => {
              if (!current) return false;
              return current < dayjs().startOf('day') || current > dayjs().add(30, 'day').endOf('day');
            }}
            placeholder="选择生效日期（当日~往后30天）"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">转移原因</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            maxLength={200}
            placeholder="选填，如：组织架构调整"
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
          商户处理方式
          <span className="ml-2 font-normal text-slate-400">共涉及 {totalMerchantCount} 家商户</span>
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {modeCards.map((card) => {
            const selected = merchantMode === card.mode;
            return (
              <button
                key={card.mode}
                type="button"
                disabled={card.disabled}
                onClick={() => onMerchantModeChange(card.mode)}
                className={`text-left p-4 rounded-2xl border transition-all duration-200 ${
                  card.disabled
                    ? 'border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/40 opacity-60 cursor-not-allowed'
                    : selected
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40 ring-2 ring-primary-500/20 shadow-xs cursor-pointer'
                    : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-primary-400 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-100">
                    {selected ? (
                      <CheckCircle2 size={14} className="text-primary-500" />
                    ) : (
                      <Store size={14} className="text-slate-400" />
                    )}
                    {card.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                      selected
                        ? 'bg-primary-600 text-white'
                        : 'bg-slate-100 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {card.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {merchantMode === 'retain' && (
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 animate-in fade-in duration-150">
          <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
            <span className="text-rose-500 mr-0.5">*</span>商户接管人
            <span className="ml-2 font-normal text-slate-400">仅可选择「{sourceOrgName || '来源上级'}」内未参与本次转移的在职成员</span>
          </label>
          <M3Select
            value={transfereeId}
            onChange={(v) => onTransfereeChange(String(v))}
            options={transfereeOptions}
            placeholder={transfereeOptions.length > 0 ? '请选择接管人' : '暂无可选接管人'}
            disabled={transfereeOptions.length === 0}
          />
          {transfereeUnavailableReason && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <AlertTriangle size={12} />
              {transfereeUnavailableReason}
            </p>
          )}
          {!transfereeUnavailableReason && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
              <Users2 size={12} />
              留存模式下商户不会被转移，仅成员归属变更，接管人将承接全部商户
            </p>
          )}
        </div>
      )}

      {blockReason && (
        <p className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          <AlertTriangle size={12} />
          {blockReason}
        </p>
      )}
    </div>
  );
};

export default BatchTransferSettingStep;