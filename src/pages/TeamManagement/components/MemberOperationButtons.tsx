import React from 'react';
import { Button, Space, Tooltip } from 'antd';
import {
  StopOutlined,
  CheckCircleOutlined,
  UnlockOutlined,
  SwapOutlined,
  ProfileOutlined,
  UserDeleteOutlined,
  KeyOutlined,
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
  /** 重置密码：点击后弹出二次确认弹窗（可自定义 / 随机生成） */
  onResetPassword: (member: TeamMember) => void;
}

const MemberOperationButtons: React.FC<MemberOperationButtonsProps> = ({
  member,
  userRole,
  onDetail,
  onToggleBusiness,
  onToggleFreeze,
  onTransfer,
  onResign,
  onResetPassword,
}) => {
  /**
   * 角色判断：登录时写入的是系统内置角色的**中文名称**（见 useLoginViewModel /
   * useRoleUserStore），此处按真实角色名匹配，同时兼容历史英文写法。
   * - 超级管理员：全部管理操作
   * - 运营中心 / 运营专员：可管理成员
   */
  const isAdmin = userRole === '超级管理员' || userRole === 'admin';
  const canManage =
    isAdmin || userRole === '运营中心' || userRole === '运营专员' || userRole === 'operations';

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

      {isAdmin && (
        <Button
          type="link"
          size="small"
          icon={<KeyOutlined />}
          onClick={() => onResetPassword(member)}
        >
          重置密码
        </Button>
      )}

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