import React from 'react';
import { Radio, Space, Typography, Tag } from 'antd';

const { Text } = Typography;

export type MerchantMode = 'follow' | 'retain' | 'abandon';

export interface MerchantModeSelectorProps {
  value: MerchantMode;
  onChange: (mode: MerchantMode) => void;
  merchantCount: number;
}

const MerchantModeSelector: React.FC<MerchantModeSelectorProps> = ({
  value,
  onChange,
  merchantCount,
}) => {
  return (
    <div>
      <Radio.Group value={value} onChange={(e) => onChange(e.target.value)}>
        <Space direction="vertical">
          <Radio value="follow">
            <Space>
              <Text strong>跟随调岗</Text>
              <Tag color="blue">{merchantCount} 家商户</Tag>
            </Space>
            <div style={{ marginLeft: 24, color: '#999', fontSize: 12 }}>
              名下全部商户跟随调岗至目标团队
            </div>
          </Radio>

          <Radio value="retain">
            <Space>
              <Text strong>留存原团队</Text>
              <Tag color="orange">需指定接管人</Tag>
            </Space>
            <div style={{ marginLeft: 24, color: '#999', fontSize: 12 }}>
              选择部分商户留存至原团队并指定接管人，未选中的商户跟随调岗
            </div>
          </Radio>

          <Radio value="abandon">
            <Space>
              <Text strong>放弃商户</Text>
              <Tag color="red">不带走</Tag>
            </Space>
            <div style={{ marginLeft: 24, color: '#999', fontSize: 12 }}>
              名下全部商户留在原团队，需指定原团队成员接手
            </div>
          </Radio>
        </Space>
      </Radio.Group>
    </div>
  );
};

export default MerchantModeSelector;