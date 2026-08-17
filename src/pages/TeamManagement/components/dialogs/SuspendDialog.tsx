import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Descriptions, Tag, Typography, message } from 'antd';
import { TeamMember } from '../../../../store/useOrgStore';

const { TextArea } = Input;
const { Text } = Typography;

export interface SuspendDialogProps {
  open: boolean;
  member: TeamMember | null;
  onCancel: () => void;
  onSuccess: (memberId: string, reason: string, remark: string) => void;
}

const SuspendDialog: React.FC<SuspendDialogProps> = ({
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
      const values = await form.validateFields();
      setConfirmLoading(true);

      await new Promise((resolve) => setTimeout(resolve, 800));

      onSuccess(member!.id, values.reason, values.remark || '');
      message.success('业务关停成功');
      onCancel();
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error('关停操作失败，请稍后重试');
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleConfirm = () => {
    form.validateFields().then((values) => {
      Modal.confirm({
        title: '二次确认',
        content: (
          <div>
            <p style={{ marginBottom: 4 }}>
              确认要关停「{member?.name}」的业务吗？
            </p>
            <p style={{ marginBottom: 0, color: '#999', fontSize: 12 }}>
              关停后该成员仍可登录系统，但无法进行展业操作。
            </p>
          </div>
        ),
        okText: '确认关停',
        okType: 'danger',
        cancelText: '取消',
        onOk: handleSubmit,
      });
    });
  };

  return (
    <Modal
      title="关停业务"
      open={open}
      onOk={handleConfirm}
      onCancel={onCancel}
      okText="确认关停"
      cancelText="取消"
      confirmLoading={confirmLoading}
      okButtonProps={{ danger: true }}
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
            <Tag color={member.businessStatus === '活跃' ? 'success' : 'warning'}>
              {member.businessStatus}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      )}

      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item
          label="原因"
          name="reason"
          extra="可选，最多输入200字符"
        >
          <TextArea
            rows={4}
            maxLength={200}
            showCount
            placeholder="请输入关停原因（可选）"
          />
        </Form.Item>

        <div style={{ color: '#faad14', fontSize: 12 }}>
          提示：关停后成员仍可登录系统，但无法进行展业操作。
        </div>
      </Form>
    </Modal>
  );
};

export default SuspendDialog;