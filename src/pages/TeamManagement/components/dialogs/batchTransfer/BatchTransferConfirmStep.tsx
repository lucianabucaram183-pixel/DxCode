import React from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import type { Organization } from '../../../../../store/useOrgStore';
import type { BatchMerchantMode } from '../../../../../viewmodels/useBatchTransferViewModel';

interface Props {
  transferableCount: number;
  rejectedCount: number;
  totalMerchantCount: number;
  sourceOrgName: string;
  targetOrg: Organization | null;
  effectiveDate: string;
  reason: string;
  merchantMode: BatchMerchantMode;
  transfereeName?: string;
}

const DetailRow: React.FC<{ label: string; value: string; tone?: string }> = ({ label, value, tone }) => (
  <div className="flex items-start justify-between gap-4 px-4 py-3 border-b border-slate-100 dark:border-zinc-800 last:border-0">
    <span className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400 shrink-0">{label}</span>
    <span className={`text-[13px] font-bold text-right leading-relaxed ${tone || 'text-slate-800 dark:text-zinc-100'}`}>{value}</span>
  </div>
);

/** 步骤 4：二次确认卡 */
const BatchTransferConfirmStep: React.FC<Props> = (props) => {
  const { transferableCount, rejectedCount, totalMerchantCount, sourceOrgName, targetOrg, effectiveDate, reason, merchantMode, transfereeName } = props;

  const stats = [
    { label: '本次转移', value: `${transferableCount} 人`, tone: 'text-primary-600 dark:text-primary-400' },
    { label: '跳过', value: `${rejectedCount} 人`, tone: 'text-slate-500 dark:text-zinc-400' },
    { label: '涉及商户', value: `${totalMerchantCount} 家`, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: '生效日期', value: effectiveDate, tone: 'text-slate-700 dark:text-zinc-200' },
  ];

  return (
    <div className="space-y-4">
      {/* 转移路径 */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-4 rounded-2xl bg-primary-50/70 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-900/60">
        <span className="text-[15px] font-bold text-primary-800 dark:text-primary-200">{sourceOrgName || '来源上级'}</span>
        <ArrowRight size={18} className="text-primary-500 shrink-0" />
        <span className="text-[15px] font-bold text-primary-800 dark:text-primary-200">{targetOrg?.orgName || '未选择'}</span>
        <span className="ml-auto px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 border border-primary-200 dark:border-primary-800 text-[12px] font-bold text-primary-700 dark:text-primary-300">
          {targetOrg?.orgLevel}
        </span>
      </div>

      {/* 关键指标 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="px-4 py-3 rounded-2xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shadow-2xs">
            <p className="text-[12px] font-semibold text-slate-500 dark:text-zinc-400">{s.label}</p>
            <p className={`mt-1 text-[16px] font-extrabold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* 明细确认 */}
      <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-800/40 border border-slate-200 dark:border-zinc-700 overflow-hidden">
        <DetailRow
          label="商户处理"
          value={
            merchantMode === 'follow'
              ? `${totalMerchantCount} 家商户跟随转移至 ${targetOrg?.orgName || '目标上级'}`
              : `${totalMerchantCount} 家商户留在 ${sourceOrgName || '来源上级'}${transfereeName ? `，由 ${transfereeName} 接管` : ''}`
          }
        />
        {reason && <DetailRow label="转移原因" value={reason} />}
        <DetailRow label="业绩切割" value={`按 ${effectiveDate} 自动切割业绩数据`} />
      </div>

      <p className="inline-flex items-start gap-2 px-4 py-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:amber-900/60 text-[13px] leading-relaxed font-medium text-amber-800 dark:text-amber-200">
        <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
        提交后将写入成员操作日志，每名被转移成员均生成一条调岗记录，可在「成员操作日志」中查看。
      </p>
    </div>
  );
};

export default BatchTransferConfirmStep;
