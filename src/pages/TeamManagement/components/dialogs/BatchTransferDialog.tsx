import React, { useEffect } from 'react';
import { X, Users, Check } from 'lucide-react';
import type { Organization, TeamMember, Merchant } from '../../../../store/useOrgStore';
import { useBatchTransferViewModel, type SubmitParams } from '../../../../viewmodels/useBatchTransferViewModel';
import { downloadTransferTemplate } from '../../../../utils/teamTransferImport';
import BatchTransferUploadStep from './batchTransfer/BatchTransferUploadStep';
import BatchTransferVerifyStep from './batchTransfer/BatchTransferVerifyStep';
import BatchTransferSettingStep from './batchTransfer/BatchTransferSettingStep';
import BatchTransferConfirmStep from './batchTransfer/BatchTransferConfirmStep';
import BatchTransferResultView from './batchTransfer/BatchTransferResultView';

export interface BatchTransferDialogProps {
  open: boolean;
  members: TeamMember[];
  merchants: Merchant[];
  organizations: Organization[];
  /** 当前登录人姓名，用于日志留痕 */
  currentUserName: string;
  /** 当前选中的组织名称（作为弹窗副标题） */
  currentOrgName?: string;
  /** 落库动作：由页面注入（store.batchTransferMembers + addOperationLogs） */
  onApply: (params: SubmitParams) => void;
  /** 注入演示成员（仅演示用），返回注入后的成员列表 */
  ensureDemoMembers?: (members: TeamMember[], merchants: Merchant[]) => TeamMember[];
  onClose: () => void;
}

const STEPS: { key: 'upload' | 'verify' | 'setting' | 'confirm'; label: string }[] = [
  { key: 'upload', label: '上传文件' },
  { key: 'verify', label: '校验结果' },
  { key: 'setting', label: '转移设置' },
  { key: 'confirm', label: '确认提交' },
];

/** 批量转移弹窗（MD3）：上传 → 校验 → 设置 → 确认 → 结果 */
const BatchTransferDialog: React.FC<BatchTransferDialogProps> = (props) => {
  const { open, members, merchants, organizations, currentUserName, currentOrgName, onApply, ensureDemoMembers, onClose } = props;
  const vm = useBatchTransferViewModel(members, merchants, organizations, currentUserName, ensureDemoMembers);

  useEffect(() => {
    if (open) vm.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const stepIndex = STEPS.findIndex((s) => s.key === vm.step);
  const isResult = vm.step === 'result';
  const nextKey = STEPS[Math.min(stepIndex + 1, STEPS.length - 1)].key;
  const blockReason = vm.getStepBlockReason(nextKey);
  const transfereeLabel = vm.transfereeOptions.find((o) => o.value === vm.transfereeId)?.label;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
              <Users size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">批量转移</h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                {currentOrgName ? `当前组织：${currentOrgName}` : '导入表格批量转移成员归属'}
                {vm.sourceOrgName ? ` · 来源上级：${vm.sourceOrgName}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        {!isResult && (
          <div className="px-6 py-3 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-800/20">
            <div className="flex flex-wrap items-center gap-2">
              {STEPS.map((s, idx) => {
                const done = idx < stepIndex;
                const active = idx === stepIndex;
                return (
                  <React.Fragment key={s.key}>
                    {idx > 0 && <span className="w-4 h-px bg-slate-300 dark:bg-zinc-700" />}
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 ${
                        active
                          ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/25'
                          : done
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60'
                          : 'bg-white dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 border border-slate-200 dark:border-zinc-700'
                      }`}
                    >
                      {done ? <Check size={12} /> : <span className="font-mono">{idx + 1}</span>}
                      {s.label}
                    </span>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        <div className="px-6 py-5 overflow-y-auto custom-scrollbar flex-1">
          {vm.step === 'upload' && (
            <BatchTransferUploadStep
              fileName={vm.fileName}
              onFile={vm.handleFileChange}
              onDownloadTemplate={downloadTransferTemplate}
              onLoadDemo={vm.loadDemoData}
            />
          )}
          {vm.step === 'verify' && (
            <BatchTransferVerifyStep
              fileName={vm.fileName}
              totalRows={vm.totalRows}
              sourceOrgName={vm.sourceOrgName}
              transferable={vm.transferable}
              rejected={vm.rejected}
              onExportRejected={vm.handleExportRejected}
              onReupload={vm.reset}
            />
          )}
          {vm.step === 'setting' && (
            <BatchTransferSettingStep
              organizations={organizations}
              sourceOrgId={vm.sourceOrgId}
              sourceOrgName={vm.sourceOrgName}
              targetOrg={vm.targetOrg}
              targetCascaderValue={vm.targetCascaderValue}
              onTargetChange={vm.handleTargetChange}
              effectiveDate={vm.effectiveDate}
              onEffectiveDateChange={vm.setEffectiveDate}
              reason={vm.reason}
              onReasonChange={vm.setReason}
              merchantMode={vm.merchantMode}
              onMerchantModeChange={vm.setMerchantMode}
              totalMerchantCount={vm.totalMerchantCount}
              transfereeOptions={vm.transfereeOptions}
              transfereeId={vm.transfereeId}
              onTransfereeChange={vm.setTransfereeId}
              transfereeUnavailableReason={vm.transfereeUnavailableReason}
              blockReason={vm.getStepBlockReason('confirm')}
            />
          )}
          {vm.step === 'confirm' && (
            <BatchTransferConfirmStep
              transferableCount={vm.transferable.length}
              rejectedCount={vm.rejected.length}
              totalMerchantCount={vm.totalMerchantCount}
              sourceOrgName={vm.sourceOrgName}
              targetOrg={vm.targetOrg}
              effectiveDate={vm.effectiveDate.format('YYYY-MM-DD')}
              reason={vm.reason}
              merchantMode={vm.merchantMode}
              transfereeName={transfereeLabel}
            />
          )}
          {vm.step === 'result' && vm.result && <BatchTransferResultView result={vm.result} onExportRejected={vm.handleExportRejected} />}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/30">
          {isResult ? (
            <span className="text-[11px] text-slate-400">转移已完成，成员列表与操作日志已同步更新</span>
          ) : (
            <button
              type="button"
              onClick={vm.handlePrev}
              disabled={vm.step === 'upload'}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              上一步
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
            >
              {isResult ? '关闭' : '取消'}
            </button>
            {isResult ? (
              <button
                type="button"
                onClick={vm.reset}
                className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-sm transition-colors cursor-pointer"
              >
                再转移一批
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(blockReason)}
                title={blockReason || undefined}
                onClick={vm.step === 'confirm' ? () => vm.submit(onApply) : vm.handleNext}
                className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {vm.step === 'confirm' ? '确认提交' : '下一步'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BatchTransferDialog;
