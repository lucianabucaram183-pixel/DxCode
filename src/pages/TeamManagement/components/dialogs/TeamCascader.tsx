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
}

const TeamCascader: React.FC<TeamCascaderProps> = ({
  organizations,
  currentOrgId,
  value,
  onChange,
}) => {
  const options = useMemo<CascaderOption[]>(() => {
    const groups = organizations.filter((o) => o.orgLevel === '集团');
    const centers = organizations.filter((o) => o.orgLevel === '运营中心');
    const branches = organizations.filter((o) => o.orgLevel === '分公司');
    const teams = organizations.filter((o) => o.orgLevel === '团队');

    return groups.map((g) => ({
      value: g.id,
      label: g.orgName,
      children: centers
        .filter((c) => c.parentGroup === g.orgName)
        .map((c) => ({
          value: c.id,
          label: c.orgName,
          children: branches
            .filter((b) => b.parentCenter === c.orgName)
            .map((b) => ({
              value: b.id,
              label: b.orgName,
              children: teams
                .filter((t) => t.parentCompany === b.orgName)
                .map((t) => ({
                  value: t.id,
                  label: t.orgName,
                  disabled: t.id === currentOrgId,
                })),
            })),
        })),
    }));
  }, [organizations, currentOrgId]);

  const handleChange = (selectedValue: (string | number)[]) => {
    if (!selectedValue || selectedValue.length < 4) return;
    const teamId = selectedValue[3] as string;
    const team = organizations.find((o) => o.id === teamId);
    if (team) {
      onChange(team.id, team.orgName, team.parentCompany, team.parentCenter, team.parentGroup);
    }
  };

  return (
    <Cascader
      options={options}
      value={value}
      onChange={handleChange}
      placeholder="请选择目标团队（集团 / 运营中心 / 分公司 / 团队）"
      changeOnSelect={false}
      style={{ width: '100%' }}
    />
  );
};

export default TeamCascader;