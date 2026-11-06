import React, { useEffect } from 'react';
import { message } from 'antd';
import { X, Users, Check, Download } from 'lucide-react';
import type { Organization, TeamMember, Merchant, TransferAuditRecord } from '../../../../store/useOrgStore';
import { useBatchTransferViewModel, type SubmitParams, type OperatorOrgInfo } from '../../../../viewmodels/useBatchTransferViewModel';
import { downloadTransferTemplate } from '../../../../utils/teamTransferImport';
import BatchTransferUploadStep from './batchTransfer/BatchTransferUploadStep';
import BatchTransferVerifyStep, { BatchTransferRejectedList } from './batchTransfer/BatchTransferVerifyStep';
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
  /** 当前登录人机构信息（直属上级权限与同集团限制依据） */
  currentUserOrg: OperatorOrgInfo | null;
  /** 当前选中的组织名称（作为弹窗副标题） */
  currentOrgName?: string;
  /** 落库动作：由页面注入（store.batchTransferMembers + addOperationLogs）；集团角色操作免审时使用 */
  onApply: (params: SubmitParams) => void;
  /** 提交审核动作：由页面注入（store.addTransferAudits）；需上级审核时使用 */
  onSubmitAudit?: (records: TransferAuditRecord[]) => void;
  /** 是否显示「载入演示数据」按钮（仅演示账号显示） */
  showDemo?: boolean;
  /** 注入演示成员（仅演示用），返回注入后的成员列表 */
  ensureDemoMembers?: (members: TeamMember[], merchants: Merchant[]) => TeamMember[];
  onClose: () => void;
}

const STEPS: { key: 'upload' | 'verify' | 'confirm'; label: string }[] = [
  { key: 'upload', label: '上传文件' },
  { key: 'verify', label: '校验结果' },
  { key: 'confirm', label: '确认提交' },
];

/** 批量转移弹窗（MD3）：上传 → 校验与设置 → 确认 → 结果 */
const BatchTransferDialog: React.FC<BatchTransferDialogProps> = (props) => {
  const {
    open,
    members,
    merchants,
    organizations,
    currentUserName,
    currentUserOrg,
    currentOrgName,
    onApply,
    onSubmitAudit,
    showDemo,
    ensureDemoMembers,
    onClose,
  } = props;
  const vm = useBatchTransferViewModel(members, merchants, organizations, currentUserName, currentUserOrg, ensureDemoMembers);

  useEffect(() => {
    if (open) vm.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const stepIndex = STEPS.findIndex((s) => s.key === vm.step);
  const isResult = vm.step === 'result';
  const nextKey = STEPS[Math.min(stepIndex + 1, STEPS.length - 1)].key;
  const blockReason = vm.getStepBlockReason(nextKey);

  /** 确认提交：免审直接落库 / 需审则生成待审核记录，然后收起弹窗并提示 */
  const handleSubmit = () => {
    vm.submit(onApply, onSubmitAudit);
    onClose();
    message.success(
      vm.needsApproval
        ? '已提交批量转移申请，待上级（转移审核）审核通过后归属机构发生变化'
        : '批量转移已生效，成员归属机构发生变化'
    );
  };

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
            <div className="flex items-center">
              {STEPS.map((s, idx) => {
                const done = idx < stepIndex;
                const active = idx === stepIndex;
                return (
                  <React.Fragment key={s.key}>
                    {idx > 0 && <span className="flex-1 h-px bg-slate-300 dark:bg-zinc-700 mx-2" />}
                    <span
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all duration-200 whitespace-nowrap ${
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
              showDemo={showDemo}
            />
          )}
          {vm.step === 'verify' && (
            <div className="space-y-4">
              <BatchTransferVerifyStep transferable={vm.transferable} sourceOrgName={vm.sourceOrgName} />
              <BatchTransferSettingStep
                targetOptions={vm.targetOptions}
                sourceOrgId={vm.sourceOrgId}
                targetOrg={vm.targetOrg}
                targetCascaderValue={vm.targetCascaderValue}
                onTargetChange={vm.handleTargetChange}
                approverTitle={vm.approverTitle}
              />
              {vm.rejected.length > 0 && <BatchTransferRejectedList rejected={vm.rejected} />}
            </div>
          )}
          {vm.step === 'confirm' && (
            <BatchTransferConfirmStep
              transferableCount={vm.transferable.length}
              rejectedCount={vm.rejected.length}
              sourceOrgName={vm.sourceOrgName}
              targetOrg={vm.targetOrg}
            />
          )}
          {vm.step === 'result' && vm.result && <BatchTransferResultView result={vm.result} onExportRejected={vm.handleExportRejected} />}
        </div>

        <div className={`flex items-center gap-3 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/30 ${isResult || (vm.step === 'verify' && vm.rejected.length > 0) ? 'justify-between' : 'justify-end'}`}>
          {isResult && (
            <span className="text-[11px] text-slate-400">转移已完成，成员列表与操作日志已同步更新</span>
          )}
          {vm.step === 'verify' && vm.rejected.length > 0 && (
            <button
              type="button"
              onClick={vm.handleExportRejected}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              导出不可转移明细（{vm.rejected.length} 条）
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
                onClick={vm.step === 'confirm' ? handleSubmit : vm.handleNext}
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
