import React from 'react';
import { Modal, Descriptions, Tag, Typography, Alert } from 'antd';
import { TeamMember } from '../../../../store/useOrgStore';

const { Text } = Typography;

export interface TransferConfirmDialogProps {
  open: boolean;
  member: TeamMember | null;
  targetTeamName: string;
  effectiveDate: string;
  merchantMode: 'follow' | 'retain' | 'abandon';
  retainCount: number;
  followCount: number;
  transfereeName: string | undefined;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const modeLabelMap: Record<string, string> = {
  follow: '跟随调岗',
  retain: '留存原团队',
  abandon: '放弃商户',
};

const modeColorMap: Record<string, string> = {
  follow: 'blue',
  retain: 'orange',
  abandon: 'red',
};

const TransferConfirmDialog: React.FC<TransferConfirmDialogProps> = ({
  open,
  member,
  targetTeamName,
  effectiveDate,
  merchantMode,
  retainCount,
  followCount,
  transfereeName,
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
      okText="确认调岗"
      cancelText="取消"
      confirmLoading={loading}
      destroyOnHidden
      maskClosable={false}
      width={500}
    >
      <Alert
        type="warning"
        showIcon
        message="调岗操作不可撤销，请仔细确认以下信息"
        style={{ marginBottom: 16 }}
      />

      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="调岗人员">
          <Text strong>{member?.name}</Text>（{member?.account}）
        </Descriptions.Item>
        <Descriptions.Item label="原属团队">{member?.orgName}</Descriptions.Item>
        <Descriptions.Item label="目标团队">
          <Text strong style={{ color: '#1890ff' }}>
            {targetTeamName}
          </Text>
        </Descriptions.Item>
        <Descriptions.Item label="生效日期">{effectiveDate}</Descriptions.Item>
        <Descriptions.Item label="商户处理">
          <Tag color={modeColorMap[merchantMode]}>{modeLabelMap[merchantMode]}</Tag>
        </Descriptions.Item>
        {merchantMode === 'follow' && (
          <Descriptions.Item label="跟随商户">{followCount} 家</Descriptions.Item>
        )}
        {merchantMode === 'retain' && (
          <>
            <Descriptions.Item label="留存商户">
              {retainCount} 家 → <Text strong>{transfereeName || '未指定'}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="跟随商户">{followCount} 家</Descriptions.Item>
          </>
        )}
        {merchantMode === 'abandon' && (
          <>
            <Descriptions.Item label="放弃商户">
              {retainCount + followCount} 家留在原团队
            </Descriptions.Item>
            <Descriptions.Item label="接管人">
              <Text strong>{transfereeName || '未指定'}</Text>
            </Descriptions.Item>
          </>
        )}
        <Descriptions.Item label="业绩切割">
          <Text type="secondary">业绩数据按生效日期 {effectiveDate} 自动切割</Text>
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
};

export default TransferConfirmDialog;