import React from 'react';
import { Button, DatePicker, Input, Select, Space, Typography } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Organization } from '../../../store/useOrgStore';

const { Text } = Typography;
const { RangePicker } = DatePicker;

export interface MemberFilters {
  account: string;
  orgName: string;
  contact: string;
  /** 所属机构（精确匹配组织名称） */
  org: string;
  status: string;
  accountStatus: string;
  /** 注册时间范围 [开始, 结束]，格式 YYYY-MM-DD */
  registerRange: [string, string] | null;
}

export const EMPTY_MEMBER_FILTERS: MemberFilters = {
  account: '',
  orgName: '',
  contact: '',
  org: '',
  status: '',
  accountStatus: '',
  registerRange: null,
};

interface MemberFilterBarProps {
  filters: MemberFilters;
  onChange: (patch: Partial<MemberFilters>) => void;
  onReset: () => void;
  onSearch: () => void;
  /** 全部组织（用于「所属机构」下拉选项） */
  organizations: Organization[];
  onBatchTransfer: () => void;
}

/** 字段容器：标签 + 控件 */
const FilterField: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <Space size={8}>
    <Text style={{ whiteSpace: 'nowrap' }}>{label}：</Text>
    {children}
  </Space>
);

/** 成员筛选栏：位于组织架构卡片之外，样式对齐参考稿（灰底面板 + 两行字段 + 操作按钮行） */
const MemberFilterBar: React.FC<MemberFilterBarProps> = ({
  filters,
  onChange,
  onReset,
  onSearch,
  organizations,
  onBatchTransfer,
}) => {
  const statusOptions = [
    { value: '在职', label: '在职' },
    { value: '离职', label: '离职' },
  ];
  const accountStatusOptions = [
    { value: '正常', label: '正常' },
    { value: '冻结', label: '关停' },
  ];
  const orgOptions = organizations.map((o) => ({ value: o.orgName, label: o.orgName }));

  const fieldStyle = { width: 220 };
  const selectStyle = { width: 160 };

  return (
    <div
      style={{
        background: '#f5f7fa',
        border: '1px solid #e8eaf0',
        borderRadius: 4,
        padding: '16px 16px 12px',
        marginBottom: 12,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 32px' }}>
        <FilterField label="账号">
          <Input
            placeholder="请输入"
            allowClear
            size="small"
            style={fieldStyle}
            value={filters.account}
            onChange={(e) => onChange({ account: e.target.value })}
          />
        </FilterField>
        <FilterField label="机构名称">
          <Input
            placeholder="请输入"
            allowClear
            size="small"
            style={fieldStyle}
            value={filters.orgName}
            onChange={(e) => onChange({ orgName: e.target.value })}
          />
        </FilterField>
        <FilterField label="联系人">
          <Input
            placeholder="请输入"
            allowClear
            size="small"
            style={fieldStyle}
            value={filters.contact}
            onChange={(e) => onChange({ contact: e.target.value })}
          />
        </FilterField>
        <FilterField label="所属机构">
          <Select
            placeholder="请选择"
            allowClear
            showSearch
            optionFilterProp="label"
            size="small"
            style={selectStyle}
            value={filters.org || undefined}
            options={orgOptions}
            onChange={(value) => onChange({ org: value || '' })}
          />
        </FilterField>

        <FilterField label="在职状态">
          <Select
            placeholder="全部"
            allowClear
            size="small"
            style={selectStyle}
            value={filters.status || undefined}
            options={statusOptions}
            onChange={(value) => onChange({ status: value || '' })}
          />
        </FilterField>
        <FilterField label="账户状态">
          <Select
            placeholder="全部"
            allowClear
            size="small"
            style={selectStyle}
            value={filters.accountStatus || undefined}
            options={accountStatusOptions}
            onChange={(value) => onChange({ accountStatus: value || '' })}
          />
        </FilterField>
        <FilterField label="注册时间">
          <RangePicker
            size="small"
            style={{ width: 240 }}
            value={
              filters.registerRange
                ? [dayjs(filters.registerRange[0]), dayjs(filters.registerRange[1])]
                : null
            }
            onChange={(_, dateStrings) =>
              onChange({
                registerRange:
                  dateStrings && dateStrings[0] ? (dateStrings as [string, string]) : null,
              })
            }
          />
        </FilterField>
        <Space size={8}>
          <Button size="small" type="primary" icon={<SearchOutlined />} onClick={onSearch}>
            查询
          </Button>
          <Button size="small" onClick={onReset}>
            重置
          </Button>
        </Space>
      </div>

      <Space size={8} style={{ marginTop: 12 }}>
        <Button size="small" type="primary">
          新增机构
        </Button>
        <Button size="small" type="primary" onClick={onBatchTransfer}>
          批量转移
        </Button>
        <Button size="small" type="primary">
          导出
        </Button>
      </Space>
    </div>
  );
};

export default MemberFilterBar;
