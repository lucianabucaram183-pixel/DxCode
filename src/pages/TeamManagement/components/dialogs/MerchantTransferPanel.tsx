import React from 'react';
import { Table, Select, Tag, Alert, Typography, Empty } from 'antd';
import { TeamMember, Merchant } from '../../../../store/useOrgStore';

const { Text } = Typography;

export interface MerchantTransferPanelProps {
  merchants: Merchant[];
  transfereeOptions: TeamMember[];
  selectedMerchantIds: string[];
  onSelectChange: (ids: string[]) => void;
  transfereeId: string | undefined;
  onTransfereeChange: (id: string | undefined) => void;
}

const MerchantTransferPanel: React.FC<MerchantTransferPanelProps> = ({
  merchants,
  transfereeOptions,
  selectedMerchantIds,
  onSelectChange,
  transfereeId,
  onTransfereeChange,
}) => {
  const allSelected = merchants.length > 0 && selectedMerchantIds.length === merchants.length;

  const columns = [
    {
      title: '商户号',
      dataIndex: 'id',
      key: 'id',
      width: 140,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>,
    },
    { title: '商户名称', dataIndex: 'name', key: 'name', ellipsis: true },
    { title: '简称', dataIndex: 'shortName', key: 'shortName', width: 120, ellipsis: true },
    {
      title: '商户状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: string) => {
        const colorMap: Record<string, string> = {
          normal: 'success',
          frozen: 'error',
          closed: 'default',
          cancelled: 'default',
        };
        const labelMap: Record<string, string> = {
          normal: '正常',
          frozen: '冻结',
          closed: '已关闭',
          cancelled: '注销',
        };
        return <Tag color={colorMap[status] || 'default'}>{labelMap[status] || status}</Tag>;
      },
    },
    { title: '所属团队', dataIndex: 'teamName', key: 'teamName', width: 130, ellipsis: true },
  ];

  return (
    <div>
      <Alert
        type="info"
        showIcon
        message="离职前需将名下商户全部转移给本团队其他在职正常成员"
        style={{ marginBottom: 12 }}
      />

      <div style={{ marginBottom: 12 }}>
        <Text strong style={{ marginRight: 8 }}>
          名下商户（共 {merchants.length} 家，需全选）
        </Text>
        {merchants.length > 0 && !allSelected && (
          <Text type="warning" style={{ fontSize: 12 }}>
            请勾选全部商户后再选择接管人
          </Text>
        )}
      </div>

      <Table
        dataSource={merchants}
        columns={columns}
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ y: 200 }}
        rowSelection={{
          selectedRowKeys: selectedMerchantIds,
          onChange: (keys) => onSelectChange(keys as string[]),
        }}
        locale={{ emptyText: <Empty description="该成员名下无商户" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
        style={{ marginBottom: 16 }}
      />

      {merchants.length > 0 && (
        <div>
          <Text strong style={{ marginRight: 8 }}>
            接管人
          </Text>
          <Select
            placeholder="请选择本团队在职正常成员作为接管人"
            style={{ width: 280 }}
            value={transfereeId}
            onChange={onTransfereeChange}
            disabled={!allSelected}
            options={transfereeOptions.map((m) => ({
              value: m.id,
              label: `${m.name}（${m.account}）- ${m.role}`,
            }))}
            allowClear
          />
          {!allSelected && (
            <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
              请先全选商户
            </Text>
          )}
          {allSelected && transfereeOptions.length === 0 && (
            <Text type="error" style={{ marginLeft: 8, fontSize: 12 }}>
              本团队无其他在职正常成员可接管
            </Text>
          )}
        </div>
      )}
    </div>
  );
};

export default MerchantTransferPanel;