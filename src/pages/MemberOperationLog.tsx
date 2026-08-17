import React, { useState, useMemo } from 'react';
import { Card as AntdCard, Table, Button, Input, Select, DatePicker, Space, Tag, Typography, Avatar, message } from 'antd';
import zhCN from 'antd/es/date-picker/locale/zh_CN';
import { SearchOutlined, ReloadOutlined, ExportOutlined, UserOutlined, HistoryOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useOrgStore, OperationLogEntry } from '../store/useOrgStore';

const Card: any = AntdCard;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

interface MemberLog {
  id: string;
  memberId: string;
  memberName: string;
  memberAccount: string;
  orgName: string;
  operationType: string;
  operationTime: string;
  operator: string;
  reason: string;
  remark?: string;
}

const operationTypeMap: Record<string, { label: string; color: string }> = {
  onboard: { label: '新成员入职', color: 'green' },
  transfer: { label: '调岗', color: 'blue' },
  suspend: { label: '业务关停', color: 'orange' },
  restore: { label: '恢复业务', color: 'purple' },
  resign: { label: '离职', color: 'default' },
  delete: { label: '账号注销', color: 'red' },
  freeze: { label: '关停账户', color: 'red' },
  unfreeze: { label: '恢复账户', color: 'cyan' },
};

const convertToMemberLog = (log: OperationLogEntry): MemberLog => {
  const memberName = log.detail?.find(d => d.label === '机构名称')?.value || '';
  const memberAccount = log.detail?.find(d => d.label === '厅号')?.value || log.memberId || '';
  const orgName = log.detail?.find(d => d.label === '所属组织')?.value ||
                  log.detail?.find(d => d.label === '所属团队')?.value || '';
  const reason = log.detail?.find(d => d.label === '操作')?.value || log.summary;

  return {
    id: log.id,
    memberId: log.memberId || '',
    memberName,
    memberAccount,
    orgName,
    operationType: log.type,
    operationTime: log.time,
    operator: log.operator,
    reason,
    remark: log.summary,
  };
};

const MemberOperationLog: React.FC = () => {
  const operationLogs = useOrgStore((state) => state.operationLogs);
  const organizations = useOrgStore((state) => state.organizations);
  const teamMembers = useOrgStore((state) => state.teamMembers);

  const [memberName, setMemberName] = useState('');
  const [operator, setOperator] = useState<string | undefined>(undefined);
  const [operationType, setOperationType] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);

  const allLogs = useMemo(() => {
    return operationLogs
      .filter(log => log.scene === 'member')
      .map(convertToMemberLog);
  }, [operationLogs]);

  const getMemberInfo = (memberId: string) => {
    const member = teamMembers.find(m => m.id === memberId);
    const org = organizations.find(o => o.id === memberId);
    return {
      name: member?.name || org?.orgName || '',
      account: member?.account || org?.orgCode || '',
      orgName: member?.orgName || '',
    };
  };

  const enhancedLogs = useMemo(() => {
    return allLogs.map(log => {
      const info = getMemberInfo(log.memberId);
      return {
        ...log,
        memberName: log.memberName || info.name,
        memberAccount: log.memberAccount || info.account,
        orgName: log.orgName || info.orgName,
      };
    });
  }, [allLogs, teamMembers, organizations]);

  const [filteredData, setFilteredData] = useState<MemberLog[]>([]);

  React.useEffect(() => {
    setFilteredData(enhancedLogs);
  }, [enhancedLogs]);

  const operatorOptions = useMemo(() => {
    const ops = new Set(enhancedLogs.map(log => log.operator));
    return Array.from(ops).map(op => ({ value: op, label: op }));
  }, [enhancedLogs]);

  const operationTypeOptions = useMemo(() => {
    return Object.entries(operationTypeMap).map(([key, value]) => ({
      value: key,
      label: value.label,
    }));
  }, []);

  const handleSearch = () => {
    let result = enhancedLogs;
    if (memberName) {
      result = result.filter(log => log.memberName.includes(memberName));
    }
    if (operator) {
      result = result.filter(log => log.operator === operator);
    }
    if (operationType) {
      result = result.filter(log => log.operationType === operationType);
    }
    if (dateRange && dateRange[0] && dateRange[1]) {
      const start = dateRange[0].startOf('day');
      const end = dateRange[1].endOf('day');
      result = result.filter(log => {
        const logTime = dayjs(log.operationTime);
        return logTime.isAfter(start) && logTime.isBefore(end);
      });
    }
    setFilteredData(result);
  };

  const handleReset = () => {
    setMemberName('');
    setOperator(undefined);
    setOperationType(undefined);
    setDateRange(null);
    setFilteredData(enhancedLogs);
  };

  const handleExport = () => {
    message.success('导出功能待对接后端接口');
  };

  const columns = [
    {
      title: '成员姓名',
      dataIndex: 'memberName',
      key: 'memberName',
      width: 120,
      render: (text: string, record: MemberLog) => (
        <Space>
          <Avatar style={{ backgroundColor: '#1890ff' }} icon={<UserOutlined />} />
          <div>
            <Text strong>{text || '—'}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>{record.memberAccount || '—'}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: '所属组织',
      dataIndex: 'orgName',
      key: 'orgName',
      width: 150,
      render: (text: string) => text || '—',
    },
    {
      title: '操作类型',
      dataIndex: 'operationType',
      key: 'operationType',
      width: 120,
      render: (type: string) => {
        const config = operationTypeMap[type];
        return <Tag color={config?.color}>{config?.label || type}</Tag>;
      },
    },
    {
      title: '操作时间',
      dataIndex: 'operationTime',
      key: 'operationTime',
      width: 170,
    },
    {
      title: '操作人',
      dataIndex: 'operator',
      key: 'operator',
      width: 100,
    },
    {
      title: '操作原因',
      dataIndex: 'reason',
      key: 'reason',
      width: 200,
      ellipsis: true,
    },
    {
      title: '操作摘要',
      dataIndex: 'remark',
      key: 'remark',
      width: 200,
      ellipsis: true,
      render: (text: string) => text || '—',
    },
  ];

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="large">
          <Space>
            <Text type="secondary">成员姓名：</Text>
            <Input
              placeholder="请输入成员姓名"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              style={{ width: 200 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">操作人：</Text>
            <Select
              placeholder="全部"
              value={operator}
              onChange={setOperator}
              options={operatorOptions}
              style={{ width: 150 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">操作类型：</Text>
            <Select
              placeholder="全部"
              value={operationType}
              onChange={setOperationType}
              options={operationTypeOptions}
              style={{ width: 150 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">时间段：</Text>
            <RangePicker
              locale={zhCN}
              placeholder={['开始日期', '结束日期']}
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [Dayjs | null, Dayjs | null] | null)}
            />
          </Space>
          <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
            查询
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>
        </Space>
      </Card>

      <Card
        title={
          <Space>
            <HistoryOutlined />
            <span>成员操作日志</span>
            <Tag color="blue">共 {filteredData.length} 条</Tag>
          </Space>
        }
        extra={
          <Button icon={<ExportOutlined />} onClick={handleExport}>
            导出数据
          </Button>
        }
      >
        <Table
          dataSource={filteredData}
          columns={columns}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
          }}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
};

export default MemberOperationLog;