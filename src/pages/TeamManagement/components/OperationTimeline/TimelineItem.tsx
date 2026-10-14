import React, { useState } from 'react';
import { Timeline, Descriptions, Tag, Button, Typography } from 'antd';
import {
  StopOutlined,
  CheckCircleOutlined,
  SwapOutlined,
  UserDeleteOutlined,
  LockOutlined,
  UnlockOutlined,
  KeyOutlined,
  UpOutlined,
  DownOutlined,
} from '@ant-design/icons';
import type { OperationType, TimelineLogEntry } from './types';

const { Text } = Typography;

const typeConfig: Record<
  OperationType,
  { label: string; color: string; bg: string; border: string; Icon: any }
> = {
  suspend: {
    label: '关停',
    color: '#d4380d',
    bg: '#fff2e8',
    border: '#ffd591',
    Icon: StopOutlined,
  },
  restore: {
    label: '恢复',
    color: '#389e0d',
    bg: '#f6ffed',
    border: '#b7eb8f',
    Icon: CheckCircleOutlined,
  },
  transfer: {
    label: '调岗',
    color: '#1677ff',
    bg: '#e6f4ff',
    border: '#91caff',
    Icon: SwapOutlined,
  },
  resign: {
    label: '离职',
    color: '#8c8c8c',
    bg: '#f5f5f5',
    border: '#d9d9d9',
    Icon: UserDeleteOutlined,
  },
  freeze: {
    label: '冻结',
    color: '#cf1322',
    bg: '#fff1f0',
    border: '#ffa39e',
    Icon: LockOutlined,
  },
  unfreeze: {
    label: '解冻',
    color: '#006d75',
    bg: '#e6fffb',
    border: '#87e8de',
    Icon: UnlockOutlined,
  },
  resetPwd: {
    label: '重置密码',
    color: '#531dab',
    bg: '#f9f0ff',
    border: '#d3adf7',
    Icon: KeyOutlined,
  },
};

export interface TimelineItemProps {
  entry: TimelineLogEntry;
  index: number;
}

const TimelineItem: React.FC<TimelineItemProps> = ({ entry, index }) => {
  const [expanded, setExpanded] = useState(false);
  const cfg = typeConfig[entry.type];
  const IconComp = cfg.Icon;

  const isLast = index === 0;

  return (
    <Timeline.Item
      key={entry.id}
      dot={
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            background: cfg.bg,
            border: `2px solid ${cfg.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: cfg.color,
          }}
        >
          <IconComp style={{ fontSize: 14 }} />
        </div>
      }
      style={{ paddingBottom: 12 }}
    >
      <div
        style={{
          padding: '8px 12px',
          border: `1px solid ${cfg.border}`,
          borderRadius: 6,
          background: '#fff',
          boxShadow: isLast ? '0 1px 4px rgba(0,0,0,0.04)' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Tag color={cfg.color as any} style={{ marginRight: 4 }}>
            {cfg.label}
          </Tag>
          <Text strong>{entry.summary}</Text>
          <Text type="secondary" style={{ marginLeft: 'auto', fontSize: 12 }}>
            {entry.time}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            操作人：{entry.operator}
          </Text>
          {entry.detail && entry.detail.length > 0 && (
            <Button
              type="link"
              size="small"
              style={{ padding: 0, marginLeft: 8 }}
              onClick={() => setExpanded((e) => !e)}
              icon={expanded ? <UpOutlined /> : <DownOutlined />}
            >
              {expanded ? '收起' : '展开'}
            </Button>
          )}
        </div>

        {expanded && entry.detail && entry.detail.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <Descriptions column={2} size="small" bordered>
              {entry.detail.map((d, i) => (
                <Descriptions.Item key={i} label={d.label}>
                  {d.value}
                </Descriptions.Item>
              ))}
            </Descriptions>
          </div>
        )}
      </div>
    </Timeline.Item>
  );
};

export default TimelineItem;