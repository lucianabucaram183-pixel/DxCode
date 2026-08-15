import React from 'react';
import { Form, DatePicker, Input, Descriptions, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import type { FormInstance } from 'antd';
import { TeamMember } from '../../../../store/useOrgStore';

const { TextArea } = Input;
const { Text } = Typography;

export interface ResignInfoPanelProps {
  form: FormInstance;
  member: TeamMember | null;
}

const ResignInfoPanel: React.FC<ResignInfoPanelProps> = ({ form, member }) => {
  return (
    <div>
      {member && (
        <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="姓名">
            <Text strong>{member.name}</Text>
          </Descriptions.Item>
          <Descriptions.Item label="账号">{member.account}</Descriptions.Item>
          <Descriptions.Item label="所属组织">{member.orgName}</Descriptions.Item>
          <Descriptions.Item label="当前状态">
            <Tag color={member.status === '在职' ? 'success' : 'default'}>
              {member.status}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      )}

      <Form form={form} layout="vertical" preserve={false} initialValues={{ resignDate: dayjs() }}>
        <Form.Item
          label="离职日期"
          name="resignDate"
          rules={[{ required: true, message: '请选择离职日期' }]}
        >
          <DatePicker
            style={{ width: '100%' }}
            placeholder="请选择离职日期"
            disabledDate={(current) => current && current > dayjs().endOf('day')}
          />
        </Form.Item>

        <Form.Item
          label="原因"
          name="resignReason"
          extra="可选，最多输入200字符"
        >
          <TextArea
            rows={4}
            maxLength={200}
            showCount
            placeholder="请输入离职原因（可选）"
          />
        </Form.Item>

        <div style={{ color: '#faad14', fontSize: 12 }}>
          提示：离职后成员账号将关停、业务终止，不可再登录系统进行操作。
        </div>
      </Form>
    </div>
  );
};

export default ResignInfoPanel;