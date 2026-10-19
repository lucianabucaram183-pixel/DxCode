import React from 'react';
import { Button, Dropdown, Space, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import {
  StopOutlined,
  CheckCircleOutlined,
  UnlockOutlined,
  SwapOutlined,
  ProfileOutlined,
  UserDeleteOutlined,
  KeyOutlined,
  MoreOutlined,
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
      <Button
        type="link"
        size="small"
        icon={<ProfileOutlined />}
        iconPosition="end"
        onClick={() => onDetail(member)}
      >
        详情
      </Button>
    );
  }

  // 「更多」下拉菜单：按权限与账户状态动态生成操作项
  const menuItems: MenuProps['items'] = [];

  if (isAdmin) {
    menuItems.push({
      key: 'resetPwd',
      icon: <KeyOutlined />,
      label: '重置密码',
      onClick: () => onResetPassword(member),
    });
  }

  if (member.accountStatus === '冻结') {
    if (isAdmin) {
      menuItems.push({
        key: 'unfreeze',
        icon: <UnlockOutlined />,
        label: '恢复',
        onClick: () => onToggleFreeze(member),
      });
    }
    menuItems.push({
      key: 'transfer',
      icon: <SwapOutlined />,
      label: '调岗',
      disabled: true,
      title: '请先恢复账户后再办理调岗',
    });
  } else if (canManage) {
    menuItems.push({
      key: 'toggleBusiness',
      icon: member.businessStatus === '活跃' ? <StopOutlined /> : <CheckCircleOutlined />,
      label: member.businessStatus === '活跃' ? '关停' : '恢复',
      danger: member.businessStatus === '活跃',
      onClick: () => onToggleBusiness(member),
    });
    menuItems.push({
      key: 'transfer',
      icon: <SwapOutlined />,
      label: '调岗',
      onClick: () => onTransfer(member),
    });
  }

  if (canManage) {
    menuItems.push({
      key: 'resign',
      icon: <UserDeleteOutlined />,
      label: '离职',
      danger: true,
      onClick: () => onResign(member),
    });
  }

  const hasMore = menuItems.length > 0;

  return (
    <Space size="small">
      <Button
        type="link"
        size="small"
        icon={<ProfileOutlined />}
        iconPosition="end"
        onClick={() => onDetail(member)}
      >
        详情
      </Button>

      {hasMore && (
        <Dropdown
          menu={{ items: menuItems }}
          trigger={['click']}
          placement="bottomRight"
          disabled={!hasMore}
        >
          <Button type="link" size="small" icon={<MoreOutlined />} iconPosition="end">
            更多
          </Button>
        </Dropdown>
      )}
    </Space>
  );
};

export default MemberOperationButtons;