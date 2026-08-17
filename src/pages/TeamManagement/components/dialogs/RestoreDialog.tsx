import React, { useState, useEffect } from 'react';
import { Modal, Form, Select, Input, Descriptions, Tag, Empty, Typography, message } from 'antd';
import { TeamMember } from '../../../../store/useOrgStore';

const { TextArea } = Input;
const { Text } = Typography;

const restoreReasonOptions = [
  { value: '问题已整改', label: '问题已整改' },
  { value: '风险已解除', label: '风险已解除' },
  { value: '业务恢复需要', label: '业务恢复需要' },
  { value: '上级审批通过', label: '上级审批通过' },
  { value: '其他', label: '其他' },
];

export interface RestoreDialogProps {
  open: boolean;
  member: TeamMember | null;
  onCancel: () => void;
  onSuccess: (memberId: string) => void;
}

const RestoreDialog: React.FC<RestoreDialogProps> = ({
  open,
  member,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [confirmLoading, setConfirmLoading] = useState(false);

  useEffect(() => {
    if (open) {
      form.resetFields();
    }
  }, [open, form]);

  const handleSubmit = async () => {
    try {
      setConfirmLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 800));

      onSuccess(member!.id);
      message.success('业务恢复成功');
      onCancel();
    } catch {
      message.error('恢复操作失败，请稍后重试');
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <Modal
      title="恢复业务"
      open={open}
      onOk={handleSubmit}
      onCancel={onCancel}
      okText="确认恢复"
      cancelText="取消"
      confirmLoading={confirmLoading}
      destroyOnHidden
      maskClosable={false}
      width={480}
    >
      {member && (
        <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="姓名">
            <Text strong>{member.name}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="账号">{member.account}</Descriptions.Item>
          <Descriptions.Item label="所属组织">{member.orgName}</Descriptions.Item>
          <Descriptions.Item label="当前状态">
            <Tag color="warning">{member.businessStatus}</Tag>
          </Descriptions.Item>
        </Descriptions>
      )}

      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: 13,
            marginBottom: 8,
            color: '#333',
          }}
        >
          历史关停记录
        </div>
        {member?.suspendTime && member?.suspendReason ? (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="关停时间">
              {member.suspendTime}
            </Descriptions.Item>
            <Descriptions.Item label="关停原因">
              <Tag color="orange">{member.suspendReason}</Tag>
            </Descriptions.Item>
            {member.suspendRemark && (
              <Descriptions.Item label="关停备注">
                {member.suspendRemark}
              </Descriptions.Item>
            )}
          </Descriptions>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="暂无历史关停记录"
            style={{ margin: '8px 0' }}
          />
        )}
      </div>

      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item
          label="恢复原因（可选）"
          name="reason"
          extra="最多输入200字符"
        >
          <Select
            placeholder="请选择恢复原因"
            options={restoreReasonOptions}
            allowClear
          />
        </Form.Item>

        <Form.Item label="备注（可选）" name="remark">
          <TextArea
            rows={3}
            maxLength={200}
            showCount
            placeholder="请输入恢复备注信息"
          />
        </Form.Item>

        <div style={{ color: '#52c41a', fontSize: 12 }}>
          提示：恢复后成员可正常进行展业操作。
        </div>
      </Form>
    </Modal>
  );
};

export default RestoreDialog;