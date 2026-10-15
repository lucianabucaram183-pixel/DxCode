import React, { useState, useMemo } from 'react';
import { Table, Tag, Input, Select, Space, Typography, Empty, Button } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { Users } from 'lucide-react';
import { TeamMember } from '../../../store/useOrgStore';
import MemberOperationButtons from './MemberOperationButtons';
import Pagination from '../../../components/ui/Pagination';

const { Text } = Typography;

/** 每页条数可选项 */
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];

interface MemberListTabProps {
  members: TeamMember[];
  selectedOrgName: string | null;
  selectedOrgLevel: string | null;
  selectedOrgId: string | null;
  userRole: string;
  onDetail: (member: TeamMember) => void;
  onToggleBusiness: (member: TeamMember) => void;
  onToggleFreeze: (member: TeamMember) => void;
  onTransfer: (member: TeamMember) => void;
  onResign: (member: TeamMember) => void;
  onResetPassword: (member: TeamMember) => void;
  /** 打开批量转移弹窗 */
  onBatchTransfer: () => void;
}

const statusColorMap: Record<string, string> = { 在职: 'success', 离职: 'default' };
const accountColorMap: Record<string, string> = { 正常: 'success', 冻结: 'error', 关停: 'error' };

const MemberListTab: React.FC<MemberListTabProps> = ({
  members,
  selectedOrgName,
  selectedOrgLevel,
  selectedOrgId,
  userRole,
  onDetail,
  onToggleBusiness,
  onToggleFreeze,
  onTransfer,
  onResign,
  onResetPassword,
  onBatchTransfer,
}) => {
  const [filters, setFilters] = useState({
    name: '',
    account: '',
    role: '',
    status: '',
    accountStatus: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const scopedMembers = useMemo(() => {
    if (!selectedOrgName || !selectedOrgLevel) return [];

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
  }, [members, selectedOrgName, selectedOrgLevel, selectedOrgId]);

  const filteredMembers = useMemo(() => {
    return scopedMembers.filter((m) => {
      if (filters.name && !m.name.includes(filters.name)) return false;
      if (filters.account && !m.account.includes(filters.account)) return false;
      if (filters.role && !m.role.includes(filters.role)) return false;
      if (filters.status && m.status !== filters.status) return false;
      if (filters.accountStatus && m.accountStatus !== filters.accountStatus) return false;
      return true;
    });
  }, [scopedMembers, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pagedMembers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredMembers.slice(start, start + pageSize);
  }, [filteredMembers, safePage, pageSize]);

  const updateFilter = (patch: Partial<typeof filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      name: '',
      account: '',
      role: '',
      status: '',
      accountStatus: '',
    });
    setCurrentPage(1);
  };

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

  const statusOptions = [
    { value: '在职', label: '在职' },
    { value: '离职', label: '离职' },
  ];
  const accountStatusOptions = [
    { value: '正常', label: '正常' },
    { value: '关停', label: '关停' },
  ];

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
      width: 260,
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
      <div style={{ marginBottom: 12 }}>
        <Space wrap size={[8, 8]}>
          <Space>
            <Text>姓名：</Text>
            <Input
              placeholder="请输入"
              allowClear
              size="small"
              style={{ width: 120 }}
              value={filters.name}
              onChange={(e) => updateFilter({ name: e.target.value })}
            />
          </Space>
          <Space>
            <Text>账号：</Text>
            <Input
              placeholder="请输入"
              allowClear
              size="small"
              style={{ width: 130 }}
              value={filters.account}
              onChange={(e) => updateFilter({ account: e.target.value })}
            />
          </Space>
          <Space>
            <Text>岗位：</Text>
            <Input
              placeholder="请输入"
              allowClear
              size="small"
              style={{ width: 120 }}
              value={filters.role}
              onChange={(e) => updateFilter({ role: e.target.value })}
            />
          </Space>
          <Space>
            <Text>在职状态：</Text>
            <Select
              placeholder="全部"
              allowClear
              size="small"
              style={{ width: 100 }}
              value={filters.status || undefined}
              options={statusOptions}
              onChange={(value) => updateFilter({ status: value || '' })}
            />
          </Space>
          <Space>
            <Text>账户状态：</Text>
            <Select
              placeholder="全部"
              allowClear
              size="small"
              style={{ width: 100 }}
              value={filters.accountStatus || undefined}
              options={accountStatusOptions}
              onChange={(value) => updateFilter({ accountStatus: value || '' })}
            />
          </Space>
          <Button size="small" type="primary" icon={<SearchOutlined />}>
            查询
          </Button>
          <Button size="small" icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>
        </Space>
      </div>

      <div className="mb-3 flex items-center justify-between gap-3 flex-wrap">
        <Text type="secondary">共 {filteredMembers.length} 名成员</Text>
        <button
          type="button"
          onClick={onBatchTransfer}
          disabled={!selectedOrgName}
          title={selectedOrgName ? '导入表格批量转移成员归属' : '请先在左侧选择组织节点'}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-bold ring-2 ring-primary-500/20 hover:bg-primary-100 dark:hover:bg-primary-950/60 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary-50 dark:disabled:hover:bg-primary-950/40"
        >
          <Users size={14} />
          批量转移
        </button>
      </div>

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