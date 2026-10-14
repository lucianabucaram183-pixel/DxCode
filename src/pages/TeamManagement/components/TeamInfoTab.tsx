import React from 'react';
import { Card as AntdCard, Descriptions, Tag, Empty, Button, Space } from 'antd';
import { EditOutlined, LockOutlined, UnlockOutlined, KeyOutlined } from '@ant-design/icons';
import { Organization } from '../../../store/useOrgStore';

const Card: any = AntdCard;

/**
 * 角色判断：登录时写入的是系统内置角色的**中文名称**（见 useLoginViewModel /
 * useRoleUserStore），此处按真实角色名匹配，同时兼容历史英文写法。
 */
const isAdminRole = (role: string) => role === '超级管理员' || role === 'admin';
const canManageRole = (role: string) =>
  isAdminRole(role) || role === '运营中心' || role === '运营专员' || role === 'operations';

interface TeamInfoTabProps {
  organization: Organization | null;
  userRole: string;
  onEdit: () => void;
  onFreezeToggle: () => void;
  onResetPassword: () => void;
}

function getBusinessStatus(org: Organization): '活跃' | '关停' {
  if (org.accountStatus === '冻结' || org.status === '离职') return '关停';
  return '活跃';
}

const TeamInfoTab: React.FC<TeamInfoTabProps> = ({
  organization,
  userRole,
  onEdit,
  onFreezeToggle,
  onResetPassword,
}) => {
  if (!organization) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 48,
        }}
      >
        <Empty description="请选择组织节点" />
      </div>
    );
  }

  const businessStatus = getBusinessStatus(organization);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 12 }}>
      <Card size="small" title="基础信息">
        <Descriptions column={2} size="small">
          <Descriptions.Item label="厅号">{organization.orgCode}</Descriptions.Item>
          <Descriptions.Item label="机构名称">{organization.orgName}</Descriptions.Item>
          <Descriptions.Item label="联系人">{organization.contact}</Descriptions.Item>
          <Descriptions.Item label="机构级别">
            <Tag
              color={
                organization.orgLevel === '集团'
                  ? 'red'
                  : organization.orgLevel === '运营中心'
                  ? 'orange'
                  : 'blue'
              }
            >
              {organization.orgLevel}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title="归属信息">
        <Descriptions column={2} size="small">
          <Descriptions.Item label="组织关系">{organization.orgRelation}</Descriptions.Item>
          <Descriptions.Item label="所属集团">{organization.parentGroup}</Descriptions.Item>
          <Descriptions.Item label="所属运营中心">
            {organization.parentCenter || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="所属分公司">
            {organization.parentCompany || '—'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title="状态信息">
        <Descriptions column={3} size="small">
          <Descriptions.Item label="在职状态">
            <Tag color={organization.status === '在职' ? 'success' : 'default'}>
              {organization.status}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="账户状态">
            <Tag color={organization.accountStatus === '正常' ? 'success' : 'error'}>
              {organization.accountStatus}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="业务状态">
            <Tag color={businessStatus === '活跃' ? 'success' : 'warning'}>
              {businessStatus}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title="业务数据">
        <Descriptions column={3} size="small">
          <Descriptions.Item label="团队数量">
            {organization.teamCount ?? '—'}
          </Descriptions.Item>
          <Descriptions.Item label="商户数量">
            {organization.merchantCount ?? '—'}
          </Descriptions.Item>
          <Descriptions.Item label="总监库">
            <Tag
              color={
                organization.directorPool === 'A类'
                  ? 'red'
                  : organization.directorPool === 'B类'
                  ? 'orange'
                  : 'blue'
              }
            >
              {organization.directorPool}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title="审核信息">
        <Descriptions column={2} size="small">
          <Descriptions.Item label="注册时间">{organization.registerTime}</Descriptions.Item>
          <Descriptions.Item label="加入周期">{organization.joinPeriod}</Descriptions.Item>
          <Descriptions.Item label="审核状态">
            <Tag color="success">已审核</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="审核人">系统管理员</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card size="small" title="操作">
        <Space>
          {canManageRole(userRole) && (
            <Button icon={<EditOutlined />} onClick={onEdit}>
              编辑
            </Button>
          )}
          {isAdminRole(userRole) && (
            <Button
              icon={
                organization.accountStatus === '冻结' ? (
                  <UnlockOutlined />
                ) : (
                  <LockOutlined />
                )
              }
              onClick={onFreezeToggle}
            >
              {organization.accountStatus === '冻结' ? '恢复' : '关停'}
            </Button>
          )}
          {isAdminRole(userRole) && (
            <Button icon={<KeyOutlined />} onClick={onResetPassword}>
              重置密码
            </Button>
          )}
        </Space>
      </Card>
    </div>
  );
};

export default TeamInfoTab;