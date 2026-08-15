import React from 'react';
import { Modal, Descriptions, Tag, Typography, Alert } from 'antd';
import { TeamMember } from '../../../../store/useOrgStore';

const { Text } = Typography;

export interface ResignConfirmDialogProps {
  open: boolean;
  member: TeamMember | null;
  transfereeName: string | undefined;
  merchantCount: number;
  resignDate: string;
  resignReason: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ResignConfirmDialog: React.FC<ResignConfirmDialogProps> = ({
  open,
  member,
  transfereeName,
  merchantCount,
  resignDate,
  resignReason,
  loading,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      title="二次确认"
      open={open}
      onOk={onConfirm}
      onCancel={onCancel}
      okText="确认离职"
      okType="danger"
      cancelText="取消"
      confirmLoading={loading}
      destroyOnHidden
      maskClosable={false}
      width={480}
    >
      <Alert
        type="warning"
        showIcon
        message="离职操作不可撤销，请仔细确认以下信息"
        style={{ marginBottom: 16 }}
      />

      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="离职人员">
          <Text strong>{member?.name}</Text>（{member?.account}）
        </Descriptions.Item>
        <Descriptions.Item label="所属组织">{member?.orgName}</Descriptions.Item>
        <Descriptions.Item label="离职日期">{resignDate}</Descriptions.Item>
        <Descriptions.Item label="离职原因">
          <Tag color="orange">{resignReason}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="商户转移">
          {merchantCount > 0 ? (
            <Text>
              {merchantCount} 家商户 → <Text strong>{transfereeName}</Text>
            </Text>
          ) : (
            <Text type="secondary">无商户转移</Text>
          )}
        </Descriptions.Item>
        <Descriptions.Item label="离职后状态">
          <Tag color="default">离职</Tag>
          <Tag color="error">关停</Tag>
          <Tag color="warning">业务终止</Tag>
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};

export default ResignConfirmDialog;