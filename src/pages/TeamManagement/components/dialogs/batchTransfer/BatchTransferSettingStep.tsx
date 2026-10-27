import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Organization } from '../../../../../store/useOrgStore';
import TeamCascader from '../TeamCascader';

export interface BatchTransferSettingStepProps {
  /** 同集团下可选的目标机构（已排除来源上级） */
  targetOptions: Organization[];
  sourceOrgId: string;
  targetOrg: Organization | null;
  targetCascaderValue: string[];
  onTargetChange: (org: Organization | null, path: string[]) => void;
  /** 审核人称谓（集团操作无需审核） */
  approverTitle: string;
}

/** 接收机构层级 → 接收人角色称谓 */
const RECEIVER_TITLE: Record<string, string> = {
  集团: '集团责任人',
  运营中心: '运营中心负责人',
  分公司: '分公司负责人',
  团队: '团队负责人',
};

/** 展示框：标题在上、带边框的内容在下 */
const FieldBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0">
    <p className="mb-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300">{label}</p>
    <div className="rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 truncate">
      {value}
    </div>
  </div>
);

/** 转移设置：仅选择接收机构（同集团下） */
const BatchTransferSettingStep: React.FC<BatchTransferSettingStepProps> = (props) => {
  const { targetOptions, sourceOrgId, targetOrg, targetCascaderValue, onTargetChange, approverTitle } = props;
  const receiverTitle = targetOrg ? RECEIVER_TITLE[targetOrg.orgLevel] || `${targetOrg.orgLevel}负责人` : '';

  return (
    <div>
      <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
        <span className="text-rose-500 mr-0.5">*</span>接收机构
      </label>
      <div className="[&_.ant-select-selector]:!rounded-xl [&_.ant-select-selector]:!border-slate-300 [&_.ant-select-selection-item]:!font-semibold [&_.ant-select-selection-item]:!text-xs dark:[&_.ant-select-selector]:!bg-zinc-800 dark:[&_.ant-select-selector]:!border-zinc-700">
        <TeamCascader
          organizations={targetOptions}
          currentOrgId=""
          value={targetCascaderValue}
          onChange={() => undefined}
          onSelectOrg={onTargetChange}
          allowNonTeamLevel
          disabledOrgIds={sourceOrgId ? [sourceOrgId] : []}
          placeholder="请选择接收机构（同一集团下）"
        />
      </div>
      {targetOrg && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <FieldBox label="接收人" value={receiverTitle} />
          <FieldBox label="审核人" value={approverTitle} />
        </div>
      )}
      {targetOptions.length === 0 && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <AlertTriangle size={12} />
          当前集团下暂无其他可接收的机构
        </p>
      )}
    </div>
  );
};

export default BatchTransferSettingStep;
