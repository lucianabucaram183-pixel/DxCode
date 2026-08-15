import React from 'react';
import { Table, Select, Tag, Typography, Empty, Alert } from 'antd';
import { TeamMember, Merchant } from '../../../../store/useOrgStore';

const { Text } = Typography;

export interface MerchantSelectTableProps {
  merchants: Merchant[];
  transfereeOptions: TeamMember[];
  selectedIds: string[];
  onSelectChange: (ids: string[]) => void;
  transfereeId: string | undefined;
  onTransfereeChange: (id: string | undefined) => void;
}

const MerchantSelectTable: React.FC<MerchantSelectTableProps> = ({
  merchants,
  transfereeOptions,
  selectedIds,
  onSelectChange,
  transfereeId,
  onTransfereeChange,
}) => {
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
        message="勾选需要留存至原团队的商户，未勾选的商户将跟随调岗至目标团队"
        style={{ marginBottom: 12 }}
      />

      <div style={{ marginBottom: 12 }}>
        <Text strong style={{ marginRight: 8 }}>
          留存商户（已选 {selectedIds.length} / {merchants.length} 家）
        </Text>
      </div>

      <Table
        dataSource={merchants}
        columns={columns}
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ y: 200 }}
        rowSelection={{
          selectedRowKeys: selectedIds,
          onChange: (keys) => onSelectChange(keys as string[]),
        }}
        locale={{
          emptyText: (
            <Empty description="名下无商户" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ),
        }}
        style={{ marginBottom: 16 }}
      />

      <div>
        <Text strong style={{ marginRight: 8 }}>
          接管人（原团队在职正常成员）
        </Text>
        <Select
          placeholder="请选择原团队接管人"
          style={{ width: 280 }}
          value={transfereeId}
          onChange={onTransfereeChange}
          disabled={selectedIds.length === 0}
          options={transfereeOptions.map((m) => ({
            value: m.id,
            label: `${m.name}（${m.account}）- ${m.role}`,
          }))}
          allowClear
        />
        {selectedIds.length > 0 && !transfereeId && (
          <Text type="error" style={{ marginLeft: 8, fontSize: 12 }}>
            请选择接管人
          </Text>
        )}
        {selectedIds.length === 0 && (
          <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
            请先勾选留存商户
          </Text>
        )}
      </div>
    </div>
  );
};

export default MerchantSelectTable;