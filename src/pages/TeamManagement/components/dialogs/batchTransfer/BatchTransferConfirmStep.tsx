import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { Organization } from '../../../../../store/useOrgStore';

interface Props {
  transferableCount: number;
  rejectedCount: number;
  sourceOrgName: string;
  targetOrg: Organization | null;
}

/** 步骤 3：二次确认卡 */
const BatchTransferConfirmStep: React.FC<Props> = ({ transferableCount, rejectedCount, sourceOrgName, targetOrg }) => {
  const stats = [
    { label: '本次转移', value: `${transferableCount} 人`, tone: 'text-primary-600 dark:text-primary-400' },
    { label: '跳过', value: `${rejectedCount} 人`, tone: 'text-slate-500 dark:text-zinc-400' },
  ];

  return (
    <div className="space-y-4">
      {/* 转移路径 */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-4 rounded-2xl bg-primary-50/70 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-900/60">
        <span className="text-[15px] font-bold text-primary-800 dark:text-primary-200">{sourceOrgName || '来源上级'}</span>
        <ArrowRight size={18} className="text-primary-500 shrink-0" />
        <span className="text-[15px] font-bold text-primary-800 dark:text-primary-200">{targetOrg?.orgName || '未选择'}</span>
      </div>

      {/* 关键指标 */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="px-4 py-3 rounded-2xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shadow-2xs">
            <p className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400">{s.label}</p>
            <p className={`mt-1 text-[16px] font-extrabold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BatchTransferConfirmStep;
