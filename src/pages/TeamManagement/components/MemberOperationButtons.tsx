import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import {
  StopOutlined,
  CheckCircleOutlined,
  UnlockOutlined,
  SwapOutlined,
  ProfileOutlined,
  UserDeleteOutlined,
} from '@ant-design/icons';
import { TeamMember } from '../../../store/useOrgStore';

interface MemberOperationButtonsProps {
  member: TeamMember;
  userRole: string;
  onDetail: (member: TeamMember) => void;
  onToggleBusiness: (member: TeamMember) => void;
  onToggleFreeze: (member: TeamMember) => void;
  onTransfer: (member: TeamMember) => void;
  onResign: (member: TeamMember) => void;
}

const MemberOperationButtons: React.FC<MemberOperationButtonsProps> = ({
  member,
  userRole,
  onDetail,
  onToggleBusiness,
  onToggleFreeze,
  onTransfer,
  onResign,
}) => {
  const isAdmin = userRole === 'admin';
  const canManage = isAdmin || userRole === 'operations';

  if (member.status === '离职') {
    return (
      <Button type="link" size="small" icon={<ProfileOutlined />} onClick={() => onDetail(member)}>
        详情
      </Button>
    );
  }

  return (
    <Space size="small">
      <Button type="link" size="small" icon={<ProfileOutlined />} onClick={() => onDetail(member)}>
        详情
      </Button>

      {member.accountStatus === '冻结' ? (
        <>
          {isAdmin && (
            <Button
              type="link"
              size="small"
              icon={<UnlockOutlined />}
              onClick={() => onToggleFreeze(member)}
            >
              恢复
            </Button>
          )}
          {canManage && (
            <Button
              type="link"
              size="small"
              danger
              icon={<UserDeleteOutlined />}
              onClick={() => onResign(member)}
            >
              离职
            </Button>
          )}
          {canManage && (
            <Tooltip title="请先恢复账户后再办理调岗">
              <Button type="link" size="small" icon={<SwapOutlined />} disabled>
                调岗
              </Button>
            </Tooltip>
          )}
        </>
      ) : (
        <>
          {canManage &&
            (member.businessStatus === '活跃' ? (
              <Button
                type="link"
                size="small"
                danger
                icon={<StopOutlined />}
                onClick={() => onToggleBusiness(member)}
              >
                关停
              </Button>
            ) : (
              <Button
                type="link"
                size="small"
                icon={<CheckCircleOutlined />}
                onClick={() => onToggleBusiness(member)}
              >
                恢复
              </Button>
            ))}
          {canManage && (
            <Button
              type="link"
              size="small"
              icon={<SwapOutlined />}
              onClick={() => onTransfer(member)}
            >
              调岗
            </Button>
          )}
          {canManage && (
            <Button
              type="link"
              size="small"
              danger
              icon={<UserDeleteOutlined />}
              onClick={() => onResign(member)}
            >
              离职
            </Button>
          )}
        </>
      )}
    </Space>
  );
};

export default MemberOperationButtons;