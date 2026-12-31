import React from 'react';
import { Download, X } from 'lucide-react';
import {
  RISK_MATERIAL_FIELDS,
  type RiskMerchantRow,
} from '../../../types/riskMerchant';
import {
  getRiskAttachments,
  resolveAuditStatusText,
  resolveDisposalText,
  resolveMeasuresText,
} from '../../../utils/riskMerchantStorage';

export interface RiskSurveyDetailModalProps {
  row: RiskMerchantRow;
  onClose: () => void;
  onDownload: (label: string, fileUrl: string) => void;
  onViewAbnormal: () => void;
}

/** 区块标题 */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
      <div className="mb-2.5 text-xs font-bold text-slate-700 dark:text-zinc-200">{title}</div>
      {children}
    </div>
  );
}

/** 只读字段行 */
function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1 text-xs">
      <span className="w-32 shrink-0 text-slate-400 dark:text-zinc-500">{label}</span>
      <span className="min-w-0 flex-1 break-all text-slate-800 dark:text-zinc-100">{value || '—'}</span>
    </div>
  );
}

/**
 * 风控详情（只读）
 * 区块：基本资料 / 调查要求 / 期限与措施 / 所需材料 / 下发附件 / 审核信息 / 处置结果 / 通知内容
 */
export default function RiskSurveyDetailModal({ row, onClose, onDownload, onViewAbnormal }: RiskSurveyDetailModalProps) {
  const attachments = getRiskAttachments(row);
  const rejectReason = row.rejectReasons && row.rejectReasons.length > 0 ? row.rejectReasons[row.rejectReasons.length - 1] : '';
  const showNotify = row.surveyType === '2' || row.auditStatus === '5';
  const passed = row.auditStatus === '3';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-slate-100 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-zinc-800">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">风控详情</h3>
            <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-zinc-400">
              {row.merchantName}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
          <Section title="基本资料">
            <Field label="商户号" value={row.custId} />
            <Field label="商户名称" value={row.merchantName} />
            <Field label="数据来源" value={row.dataSource === 'import' ? '数据导入' : '接口对接'} />
          </Section>

          <Section title="调查要求">
            <Field label="调查原因" value={row.surveyReason} />
            <Field label="原因具体说明" value={row.reasonDetail} />
          </Section>

          <Section title="期限与措施">
            <Field label="下发日期" value={row.issueTime || '—'} />
            <Field label="到期日期" value={row.expireTime || '—'} />
            <Field label="审核状态" value={resolveAuditStatusText(row)} />
            <Field label="审核通过日期" value={row.approveTime || '—'} />
            <Field label="当前限制措施" value={resolveMeasuresText(row)} />
            <Field label="到期生效限制措施" value={passed ? row.measuresAfterPass || '—' : '—'} />
          </Section>

          <Section title="所需材料">
            <div className="grid grid-cols-2 gap-x-4">
              {RISK_MATERIAL_FIELDS.map((item) => (
                <React.Fragment key={item.key}>
                  <Field
                    label={item.label}
                    value={row[item.key] === '1' ? '需提交' : '无需提交'}
                  />
                </React.Fragment>
              ))}
            </div>
          </Section>

          <Section title="下发附件">
            {attachments.length === 0 ? (
              <div className="text-xs text-slate-400 dark:text-zinc-500">—</div>
            ) : (
              <div className="space-y-1.5">
                {attachments.map((file) => (
                  <div
                    key={file.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <span className="min-w-0 truncate text-xs text-slate-700 dark:text-zinc-200">
                      <span className="mr-2 font-semibold">{file.label}</span>
                      {file.fileUrl.split('/').pop()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDownload(file.label, file.fileUrl)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      <Download size={12} />
                      下载
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="审核信息">
            <Field label="审核状态" value={resolveAuditStatusText(row)} />
            {row.auditStatus === '4' && (
              <Field
                label="驳回原因"
                value={<span className="text-rose-600 dark:text-rose-400">{rejectReason || '—'}</span>}
              />
            )}
          </Section>

          {passed && (
            <Section title="处置结果">
              <Field label="处置措施" value={resolveDisposalText(row)} />
              {row.flowNum > 0 && (
                <button
                  type="button"
                  onClick={onViewAbnormal}
                  className="mt-1 text-xs font-semibold text-primary-600 transition-colors hover:text-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500/20 rounded-lg cursor-pointer"
                >
                  查看异常流水（{row.flowNum} 笔）
                </button>
              )}
            </Section>
          )}

          {showNotify && (
            <Section title="通知内容">
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-zinc-200">
                {row.notifyContent || '—'}
              </div>
            </Section>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-slate-300 px-5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
