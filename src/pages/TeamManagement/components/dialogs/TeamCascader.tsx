import React, { useMemo } from 'react';
import { Cascader } from 'antd';
import { Organization } from '../../../../store/useOrgStore';

interface CascaderOption {
  value: string;
  label: string;
  disabled?: boolean;
  children?: CascaderOption[];
}

export interface TeamCascaderProps {
  organizations: Organization[];
  currentOrgId: string;
  value?: string[];
  onChange: (
    teamId: string,
    teamName: string,
    parentCompany: string,
    parentCenter: string,
    parentGroup: string
  ) => void;
  /** 是否允许选中集团 / 运营中心 / 分公司层级（默认 false，仅允许选中团队） */
  allowNonTeamLevel?: boolean;
  /** 选中任意层级组织时的回调（批量转移等需要完整 Organization 的场景使用） */
  onSelectOrg?: (org: Organization | null, path: string[]) => void;
  /** 额外禁止选中的组织（例如来源上级本身） */
  disabledOrgIds?: string[];
  /** 占位文案 */
  placeholder?: string;
}

const TeamCascader: React.FC<TeamCascaderProps> = ({
  organizations,
  currentOrgId,
  value,
  onChange,
  allowNonTeamLevel = false,
  onSelectOrg,
  disabledOrgIds = [],
  placeholder,
}) => {
  const disabledSet = useMemo(() => new Set([currentOrgId, ...disabledOrgIds].filter(Boolean)), [
    currentOrgId,
    disabledOrgIds,
  ]);

  const options = useMemo<CascaderOption[]>(() => {
    const groups = organizations.filter((o) => o.orgLevel === '集团');
    const centers = organizations.filter((o) => o.orgLevel === '运营中心');
    const branches = organizations.filter((o) => o.orgLevel === '分公司');
    const teams = organizations.filter((o) => o.orgLevel === '团队');

    return groups.map((g) => ({
      value: g.id,
      label: g.orgName,
      disabled: disabledSet.has(g.id),
      children: centers
        .filter((c) => c.parentGroup === g.orgName)
        .map((c) => ({
          value: c.id,
          label: c.orgName,
          disabled: disabledSet.has(c.id),
          children: branches
            .filter((b) => b.parentCenter === c.orgName)
            .map((b) => ({
              value: b.id,
              label: b.orgName,
              disabled: disabledSet.has(b.id),
              children: teams
                .filter((t) => t.parentCompany === b.orgName)
                .map((t) => ({
                  value: t.id,
                  label: t.orgName,
                  disabled: disabledSet.has(t.id),
                })),
            })),
        })),
    }));
  }, [organizations, disabledSet]);

  const handleChange = (selectedValue: (string | number)[]) => {
    if (!selectedValue || selectedValue.length === 0) return;
    const path = selectedValue.map((v) => String(v));
    const orgId = path[path.length - 1];
    const org = organizations.find((o) => o.id === orgId);
    if (!org) return;

    // 无论是否开启多层级选择，都回调完整 Organization，便于上层统一处理
    onSelectOrg?.(org, path);

    // 仅选中到团队层级（4 级）时才触发现有单人调岗回调，保持原行为不变
    if (path.length < 4) return;
    onChange(org.id, org.orgName, org.parentCompany, org.parentCenter, org.parentGroup);
  };

  return (
    <Cascader
      options={options}
      value={value}
      onChange={handleChange}
      placeholder={placeholder || '请选择目标团队（集团 / 运营中心 / 分公司 / 团队）'}
      changeOnSelect={allowNonTeamLevel}
      style={{ width: '100%' }}
    />
  );
};

export default TeamCascader;