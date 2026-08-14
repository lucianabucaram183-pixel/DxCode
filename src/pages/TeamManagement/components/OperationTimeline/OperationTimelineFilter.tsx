import React from 'react';
import { Select, DatePicker, Space, Button, Typography } from 'antd';
import { ReloadOutlined, SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import type { OperationType, FilterValues } from './types';

const { RangePicker } = DatePicker;
const { Text } = Typography;

export interface OperationTimelineFilterProps {
  types: { value: OperationType; label: string }[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onReset: () => void;
  onExport: () => void;
  total: number;
}

const OperationTimelineFilter: React.FC<OperationTimelineFilterProps> = ({
  types,
  values,
  onChange,
  onReset,
  onExport,
  total,
}) => {
  return (
    <div
      style={{
        padding: '12px 16px',
        background: '#fafafa',
        borderRadius: 6,
        marginBottom: 16,
        border: '1px solid #f0f0f0',
      }}
    >
      <Space wrap size={[12, 8]} align="center">
        <Space>
          <Text>操作类型：</Text>
          <Select
            allowClear
            size="small"
            style={{ width: 140 }}
            placeholder="全部"
            value={values.operationType}
            onChange={(v) => onChange({ ...values, operationType: v })}
            options={types.map((t) => ({ value: t.value, label: t.label }))}
          />
        </Space>

        <Space>
          <Text>操作时间：</Text>
          <RangePicker
            size="small"
            style={{ width: 260 }}
            value={values.dateRange as any}
            onChange={(range) => onChange({ ...values, dateRange: range as any })}
          />
        </Space>

        <Button size="small" type="primary" icon={<SearchOutlined />}>
          查询
        </Button>
        <Button size="small" icon={<ReloadOutlined />} onClick={onReset}>
          重置
        </Button>

        <Button size="small" icon={<DownloadOutlined />} onClick={onExport} disabled={total === 0}>
          导出 Excel
        </Button>

        <Text type="secondary" style={{ marginLeft: 'auto' }}>
          共 {total} 条记录
        </Text>
      </Space>
    </div>
  );
};

export default OperationTimelineFilter;