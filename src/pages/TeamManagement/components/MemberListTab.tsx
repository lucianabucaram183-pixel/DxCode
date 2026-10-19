import React, { useState, useMemo } from 'react';
import { Table, Tag, Typography, Empty, Button } from 'antd';
import { TeamMember } from '../../../store/useOrgStore';
import MemberOperationButtons from './MemberOperationButtons';
import MemberFilterBar, { MemberFilters, EMPTY_MEMBER_FILTERS } from './MemberFilterBar';
import Pagination from '../../../components/ui/Pagination';

const { Text } = Typography;

/** 每页条数可选项 */
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

interface MemberListTabProps {
  members: TeamMember[];
  selectedOrgName: string | null;
  selectedOrgLevel: string | null;
  selectedOrgId: string | null;
  /** 选中「业务员」虚拟分支时为 true：仅展示直属该组织的业务员 */
  salesOnly?: boolean;
  /** 成员筛选条件（由外部筛选栏维护，位于卡片之外） */
  filters?: MemberFilters;
  userRole: string;
  onDetail: (member: TeamMember) => void;
  onToggleBusiness: (member: TeamMember) => void;
  onToggleFreeze: (member: TeamMember) => void;
  onTransfer: (member: TeamMember) => void;
  onResign: (member: TeamMember) => void;
  onResetPassword: (member: TeamMember) => void;
}

const statusColorMap: Record<string, string> = { 在职: 'success', 离职: 'default' };
const accountColorMap: Record<string, string> = { 正常: 'success', 冻结: 'error', 关停: 'error' };

const MemberListTab: React.FC<MemberListTabProps> = ({
  members,
  selectedOrgName,
  selectedOrgLevel,
  selectedOrgId,
  salesOnly = false,
  filters = EMPTY_MEMBER_FILTERS,
  userRole,
  onDetail,
  onToggleBusiness,
  onToggleFreeze,
  onTransfer,
  onResign,
  onResetPassword,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const scopedMembers = useMemo(() => {
    if (!selectedOrgName || !selectedOrgLevel) return [];

    // 业务员虚拟分支：仅直属该组织（orgId 精确匹配）的业务员，不含下级组织成员
    if (salesOnly && selectedOrgId) {
      return members.filter((m) => m.orgId === selectedOrgId && m.role === '业务员');
    }

    if (selectedOrgLevel === '集团') {
      return members.filter((m) => m.parentGroup === selectedOrgName);
    }
    if (selectedOrgLevel === '运营中心') {
      return members.filter((m) => m.parentCenter === selectedOrgName);
    }
    if (selectedOrgLevel === '分公司') {
      return members.filter((m) => m.parentCompany === selectedOrgName);
    }
    if (selectedOrgId) {
      return members.filter((m) => m.orgId === selectedOrgId);
    }
    return [];
  }, [members, selectedOrgName, selectedOrgLevel, selectedOrgId, salesOnly]);

  const filteredMembers = useMemo(() => {
    return scopedMembers.filter((m) => {
      if (filters.account && !m.account.includes(filters.account)) return false;
      if (filters.orgName && !m.orgName.includes(filters.orgName)) return false;
      if (filters.contact && !m.name.includes(filters.contact)) return false;
      if (filters.org && m.orgName !== filters.org) return false;
      if (filters.status && m.status !== filters.status) return false;
      if (filters.accountStatus && m.accountStatus !== filters.accountStatus) return false;
      if (filters.registerRange) {
        const [start, end] = filters.registerRange;
        const join = m.joinTime; // YYYY-MM-DD
        if (start && join < start) return false;
        if (end && join > end) return false;
      }
      return true;
    });
  }, [scopedMembers, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pagedMembers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredMembers.slice(start, start + pageSize);
  }, [filteredMembers, safePage, pageSize]);

  if (!selectedOrgName || !selectedOrgLevel) {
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

  const columns = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100,
      render: (text: string, record: TeamMember) => (
        <Button type="link" size="small" style={{ padding: 0 }} onClick={() => onDetail(record)}>
          <Text strong style={{ color: '#1890ff' }}>
            {text}
          </Text>
        </Button>
      ),
    },
    {
      title: '账号',
      dataIndex: 'account',
      key: 'account',
      width: 130,
      render: (text: string) => <span style={{ fontFamily: 'monospace' }}>{text}</span>,
    },
    { title: '岗位', dataIndex: 'role', key: 'role', width: 110 },
    { title: '手机号', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '所属组织', dataIndex: 'orgName', key: 'orgName', width: 150, ellipsis: true },
    {
      title: '在职状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: string) => <Tag color={statusColorMap[status] || 'default'}>{status}</Tag>,
    },
    {
      title: '账户状态',
      dataIndex: 'accountStatus',
      key: 'accountStatus',
      width: 90,
      render: (status: string) => {
        const displayText = status === '冻结' ? '关停' : status;
        return <Tag color={accountColorMap[status] || 'default'}>{displayText}</Tag>;
      },
    },
    { title: '加入时间', dataIndex: 'joinTime', key: 'joinTime', width: 120 },
    {
      title: '操作',
      key: 'actions',
      fixed: 'right' as const,
      width: 130,
      render: (_: any, record: TeamMember) => (
        <MemberOperationButtons
          member={record}
          userRole={userRole}
          onDetail={onDetail}
          onToggleBusiness={onToggleBusiness}
          onToggleFreeze={onToggleFreeze}
          onTransfer={onTransfer}
          onResign={onResign}
          onResetPassword={onResetPassword}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: '4px 0 12px' }}>
      <Table
        dataSource={pagedMembers}
        columns={columns}
        rowKey="id"
        size="small"
        scroll={{ x: 'max-content' }}
        pagination={false}
        locale={{ emptyText: '暂无团队成员数据' }}
      />

      <div className="mt-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30 shadow-2xs overflow-hidden">
        <Pagination
          totalItems={filteredMembers.length}
          pageSize={pageSize}
          currentPage={safePage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
        />
      </div>
    </div>
  );
};

export default MemberListTab;