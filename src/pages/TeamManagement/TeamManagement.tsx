import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card as AntdCard,
  Table,
  Tag,
  Form,
  Input,
  Select,
  Button,
  Space,
  Typography,
  Tabs,
  Modal,
  Avatar,
  Descriptions,
  Row,
  Col,
  message,
} from 'antd';
import {
  TeamOutlined,
  ShopOutlined,
  FileTextOutlined,
  HistoryOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  useOrgStore,
  Organization,
  TeamMember,
  Merchant,
  OperationLogEntry,
} from '../../store/useOrgStore';
import { useAuthStore } from '../../store/useAuthStore';
import OrgTree from './components/OrgTree';
import TeamInfoTab from './components/TeamInfoTab';
import MemberListTab from './components/MemberListTab';
import SuspendDialog from './components/dialogs/SuspendDialog';
import RestoreDialog from './components/dialogs/RestoreDialog';
import ResignDialog from './components/dialogs/ResignDialog';
import ResetPasswordDialog, { DEFAULT_PASSWORD } from './components/dialogs/ResetPasswordDialog';
import TransferDialog, { TransferResult } from './components/dialogs/TransferDialog';
import BatchTransferDialog from './components/dialogs/BatchTransferDialog';
import { ensureDemoTransferMembers } from '../../utils/teamTransferImport';
import type { SubmitParams } from '../../viewmodels/useBatchTransferViewModel';
import OperationTimeline, { TimelineLogEntry } from './components/OperationTimeline';
import { TreeNodeData } from './components/OrgTreeNode';

const Card: any = AntdCard;
const { Title, Text } = Typography;

const TeamManagement: React.FC = () => {
  const navigate = useNavigate();
  const organizations = useOrgStore((state) => state.organizations);
  const teamMembers = useOrgStore((state) => state.teamMembers);
  const merchants = useOrgStore((state) => state.merchants);
  const operationLogs = useOrgStore((state) => state.operationLogs);
  const addOperationLog = useOrgStore((state) => state.addOperationLog);
  const addOperationLogs = useOrgStore((state) => state.addOperationLogs);
  const batchTransferMembers = useOrgStore((state) => state.batchTransferMembers);
  const currentUserRole = useAuthStore((state) => state.user?.role) || '';
  const currentUserName = useAuthStore((state) => state.user?.username) || '系统管理员';

  const [selectedNode, setSelectedNode] = useState<TreeNodeData | null>(null);
  const [selectedPath, setSelectedPath] = useState<TreeNodeData[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());

  const selectedOrg = useMemo(() => {
    if (!selectedNode) return null;
    return organizations.find((o) => o.id === selectedNode.id) || null;
  }, [selectedNode, organizations]);

  const [rightTab, setRightTab] = useState('members');

  const [selectedRecord, setSelectedRecord] = useState<Organization | null>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [editForm] = Form.useForm();

  const [memberDetailVisible, setMemberDetailVisible] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [suspendMember, setSuspendMember] = useState<TeamMember | null>(null);
  const [restoreMember, setRestoreMember] = useState<TeamMember | null>(null);

  const [resignDialogOpen, setResignDialogOpen] = useState(false);
  const [resignMember, setResignMember] = useState<TeamMember | null>(null);

  const [transferDialogOpen, setTransferDialogOpen] = useState(false);
  const [transferMember, setTransferMember] = useState<TeamMember | null>(null);

  const [resetPwdOpen, setResetPwdOpen] = useState(false);
  const [resetPwdMember, setResetPwdMember] = useState<TeamMember | null>(null);

  const [batchTransferOpen, setBatchTransferOpen] = useState(false);

  const [merchantDetailVisible, setMerchantDetailVisible] = useState(false);
  const [selectedMerchant, setSelectedMerchant] = useState<Merchant | null>(null);

  const tabItems = [
    { key: 'members', label: '团队成员' },
    { key: 'info', label: '组织信息' },
  ];

  const handleEditSubmit = () => {
    editForm.validateFields().then(() => {
      message.success('保存成功');
      setEditVisible(false);
      setSelectedRecord(null);
    });
  };

  const orgLevelOptions = [
    { value: '集团', label: '集团' },
    { value: '运营中心', label: '运营中心' },
    { value: '分公司', label: '分公司' },
    { value: '团队', label: '团队' },
  ];
  const statusOptions = [
    { value: '在职', label: '在职' },
    { value: '离职', label: '离职' },
  ];
  const accountStatusOptions = [
    { value: '正常', label: '正常' },
    { value: '关停', label: '关停' },
  ];

  const handleEditFromInfo = () => {
    if (!selectedOrg) return;
    setSelectedRecord(selectedOrg);
    editForm.setFieldsValue(selectedOrg);
    setEditVisible(true);
  };

  const handleFreezeToggle = () => {
    if (!selectedOrg) return;
    const isFrozen = selectedOrg.accountStatus === '正常';
    const newStatus = isFrozen ? '冻结' : '正常';
    useOrgStore.setState((state) => ({
      organizations: state.organizations.map((o) =>
        o.id === selectedOrg.id ? { ...o, accountStatus: newStatus } : o
      ),
    }));
    message.success(`账户已${isFrozen ? '关停' : '恢复'}`);

    addOperationLog({
      type: isFrozen ? 'freeze' : 'unfreeze',
      summary: `${isFrozen ? '关停' : '恢复'}机构「${selectedOrg.orgName}」（${selectedOrg.orgCode}）`,
      scene: 'member',
      memberId: selectedOrg.id,
      detail: [
        { label: '机构名称', value: selectedOrg.orgName },
        { label: '机构级别', value: selectedOrg.orgLevel },
        { label: '操作', value: isFrozen ? '关停账户' : '恢复账户' },
      ],
    });
  };

  const handleResetPassword = () => {
    if (!selectedOrg) return;
    Modal.confirm({
      title: '确认重置密码',
      content: `确定要重置「${selectedOrg.orgName}」的登录密码吗？`,
      okText: '确认重置',
      okType: 'danger',
      cancelText: '取消',
      onOk() {
        message.success('密码已重置，新密码已发送至联系人');
      },
    });
  };

  /** 打开重置密码二次确认弹窗 */
  const handleOpenResetPassword = (member: TeamMember) => {
    setResetPwdMember(member);
    setResetPwdOpen(true);
  };

  /** 确认重置密码：写入成员操作日志并提示成功（演示环境不落真实密码） */
  const handleResetPasswordSuccess = (
    member: TeamMember,
    password: string,
    mode: 'default' | 'custom' | 'random',
  ) => {
    const modeText =
      mode === 'default'
        ? `重置为默认密码（${DEFAULT_PASSWORD}）`
        : mode === 'random'
          ? '随机生成新密码'
          : '自定义新密码';

    addOperationLog({
      type: 'resetPwd',
      summary: `重置成员「${member.name}」（${member.account}）的登录密码`,
      scene: 'member',
      memberId: member.id,
      detail: [
        { label: '成员姓名', value: member.name },
        { label: '账号', value: member.account },
        { label: '所属组织', value: member.orgName },
        { label: '重置方式', value: modeText },
      ],
    });

    message.success(
      mode === 'default'
        ? `密码重置成功，新密码为默认密码 ${DEFAULT_PASSWORD}`
        : '密码重置成功，请及时通知成员使用新密码登录',
    );
    setResetPwdOpen(false);
    setResetPwdMember(null);
  };

  /** 打开批量转移弹窗 */
  const handleOpenBatchTransfer = () => {
    setBatchTransferOpen(true);
  };

  /**
   * 批量转移落库：一次 setState 更新成员/商户/组织统计，
   * 并为每名被转移成员写入一条调岗操作日志（单次 setState，避免 N 次渲染）
   */
  const handleBatchTransferApply = (params: SubmitParams) => {
    batchTransferMembers(params);

    const memberIdSet = new Set(params.memberIds);
    const logs: Omit<OperationLogEntry, 'id' | 'time' | 'operator'>[] = teamMembers
      .filter((m) => memberIdSet.has(m.id))
      .map((m) => ({
        type: 'transfer' as const,
        summary: `批量转移：从${m.orgName} 至 ${params.targetOrgName}`,
        scene: 'member' as const,
        memberId: m.id,
        detail: [
          { label: '原属团队', value: m.orgName },
          { label: '目标团队', value: params.targetOrgName },
          { label: '批量转移方式', value: '表格导入批量转移' },
          { label: '生效日期', value: params.effectiveDate },
          {
            label: '商户处理',
            value:
              params.merchantMode === 'follow'
                ? `${params.followMerchantIds.length} 家商户跟随转移至目标团队`
                : `${params.retainMerchantIds.length} 家商户留在原团队，由 ${params.transfereeName || '—'} 接管`,
          },
          { label: '业绩切割', value: `按 ${params.effectiveDate} 自动切割业绩数据` },
        ],
      }));

    addOperationLogs(logs);
    message.success(`批量转移成功：${params.memberIds.length} 名成员已从原团队转移至 ${params.targetOrgName}`);
  };

  /** 演示用：向成员列表注入 2 名演示业务员，使批量转移可一次演示多人 */
  const handleEnsureDemoMembers = (current: TeamMember[], merchantList: Merchant[]): TeamMember[] => {
    const next = ensureDemoTransferMembers(current, merchantList);
    if (next !== current) {
      useOrgStore.setState({ teamMembers: next });
    }
    return next;
  };

  const handleMemberDetail = (member: TeamMember) => {
    setSelectedMember(member);
    setMemberDetailVisible(true);
  };

  const handleToggleBusiness = (member: TeamMember) => {
    if (member.businessStatus === '活跃') {
      setSuspendMember(member);
      setSuspendDialogOpen(true);
    } else {
      setRestoreMember(member);
      setRestoreDialogOpen(true);
    }
  };

  const handleSuspendSuccess = (memberId: string, reason: string, remark: string) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const suspendTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    useOrgStore.setState((state) => ({
      teamMembers: state.teamMembers.map((m) =>
        m.id === memberId
          ? { ...m, businessStatus: '关停' as const, suspendReason: reason, suspendTime, suspendRemark: remark }
          : m
      ),
    }));
  };

  const handleRestoreSuccess = (memberId: string) => {
    useOrgStore.setState((state) => ({
      teamMembers: state.teamMembers.map((m) =>
        m.id === memberId
          ? { ...m, businessStatus: '活跃' as const, suspendReason: undefined, suspendTime: undefined, suspendRemark: undefined }
          : m
      ),
    }));
  };

  const handleToggleFreeze = (member: TeamMember) => {
    const newStatus = member.accountStatus === '正常' ? '冻结' : '正常';
    useOrgStore.setState((state) => ({
      teamMembers: state.teamMembers.map((m) =>
        m.id === member.id
          ? {
              ...m,
              accountStatus: newStatus,
              businessStatus: newStatus === '冻结' ? '关停' : m.businessStatus,
            }
          : m
      ),
    }));
    message.success(`账户已${newStatus === '正常' ? '恢复' : '关停'}`);
  };

  const handleTransfer = (member: TeamMember) => {
    setTransferMember(member);
    setTransferDialogOpen(true);
  };

  const handleTransferSuccess = (result: TransferResult) => {
    useOrgStore.setState((state) => {
      const currentMember = state.teamMembers.find((m) => m.id === result.memberId);
      if (!currentMember) return state;

      const memberName = currentMember.name;
      const oldOrgId = currentMember.orgId;
      const followCount = result.followMerchantIds.length;

      const updatedTeamMembers = state.teamMembers.map((m) =>
        m.id === result.memberId
          ? {
              ...m,
              orgId: result.targetOrgId,
              orgName: result.targetOrgName,
              parentCompany: result.parentCompany,
              parentCenter: result.parentCenter,
              parentGroup: result.parentGroup,
            }
          : m
      );

      let updatedMerchants = state.merchants;
      if (result.merchantMode === 'follow') {
        updatedMerchants = state.merchants.map((m) =>
          m.salesmanName === memberName
            ? { ...m, teamName: result.targetOrgName }
            : m
        );
      } else if (result.merchantMode === 'retain') {
        updatedMerchants = state.merchants.map((m) => {
          if (result.retainMerchantIds.includes(m.id)) {
            return { ...m, salesmanName: result.transfereeName || m.salesmanName };
          }
          if (result.followMerchantIds.includes(m.id)) {
            return { ...m, teamName: result.targetOrgName };
          }
          return m;
        });
      }

      const updatedOrganizations = state.organizations.map((o) => {
        let delta = 0;

        if (
          o.id === oldOrgId ||
          (o.orgLevel === '分公司' && o.orgName === currentMember.parentCompany) ||
          (o.orgLevel === '运营中心' && o.orgName === currentMember.parentCenter) ||
          (o.orgLevel === '集团' && o.orgName === currentMember.parentGroup)
        ) {
          delta -= 1 + followCount;
        }

        if (
          o.id === result.targetOrgId ||
          (o.orgLevel === '分公司' && o.orgName === result.parentCompany) ||
          (o.orgLevel === '运营中心' && o.orgName === result.parentCenter) ||
          (o.orgLevel === '集团' && o.orgName === result.parentGroup)
        ) {
          delta += 1 + followCount;
        }

        if (delta !== 0) {
          return { ...o, merchantCount: Math.max(0, (o.merchantCount || 0) + delta) };
        }
        return o;
      });

      console.log(`[调岗] 成员 ${memberName} 从 ${currentMember.orgName} 调至 ${result.targetOrgName}，生效日期 ${result.effectiveDate}，业绩数据按此日期切割`);

      return {
        teamMembers: updatedTeamMembers,
        merchants: updatedMerchants,
        organizations: updatedOrganizations,
      };
    });
  };

  const handleResign = (member: TeamMember) => {
    if (member.accountStatus === '冻结') {
      Modal.confirm({
        title: '提示',
        content: `成员「${member.name}」当前账户处于冻结状态，确定要办理离职吗？`,
        okText: '继续办理',
        okType: 'danger',
        cancelText: '取消',
        onOk: () => {
          setResignMember(member);
          setResignDialogOpen(true);
        },
      });
    } else {
      setResignMember(member);
      setResignDialogOpen(true);
    }
  };

  const handleResignSuccess = (
    memberId: string,
    values: { resignReason: string; remark?: string },
    transfereeName: string | undefined,
    merchantIds: string[]
  ) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const resignTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    useOrgStore.setState((state) => ({
      teamMembers: state.teamMembers.map((m) =>
        m.id === memberId
          ? {
              ...m,
              status: '离职' as const,
              accountStatus: '冻结' as const,
              businessStatus: '关停' as const,
              resignReason: values.resignReason,
              resignTime,
              resignRemark: values.remark,
            }
          : m
      ),
      merchants: state.merchants.map((m) =>
        merchantIds.includes(m.id) && transfereeName
          ? { ...m, salesmanName: transfereeName }
          : m
      ),
    }));
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Title level={4} style={{ margin: 0 }}>组织架构管理</Title>
        <Button
          icon={<HistoryOutlined />}
          onClick={() => navigate('/team/member-log')}
        >
          成员操作日志
        </Button>
      </div>

      <Card
        size="small"
        style={{ marginBottom: 16, overflow: 'hidden' }}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ display: 'flex', minHeight: 480 }}>
          <div
            style={{
              width: 220,
              flexShrink: 0,
              borderRight: '1px solid #f0f0f0',
              height: 480,
              overflow: 'hidden',
            }}
          >
            <OrgTree
              organizations={organizations}
              controlledKey={selectedKey}
              controlledExpandedKeys={expandedKeys}
              onExpandedChange={setExpandedKeys}
              onSelect={(node, path) => {
                setSelectedNode(node);
                setSelectedPath(path);
                setSelectedKey(node.id);
                setRightTab('members');
              }}
            />
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '0 16px' }}>
              <Tabs
                activeKey={rightTab}
                onChange={setRightTab}
                size="small"
                items={tabItems}
              />
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px' }}>
              {rightTab === 'members' && (
                <MemberListTab
                  members={teamMembers}
                  selectedOrgName={selectedOrg?.orgName || null}
                  selectedOrgLevel={selectedOrg?.orgLevel || null}
                  selectedOrgId={selectedOrg?.id || null}
                  userRole={currentUserRole}
                  onDetail={handleMemberDetail}
                  onToggleBusiness={handleToggleBusiness}
                  onToggleFreeze={handleToggleFreeze}
                  onTransfer={handleTransfer}
                  onResign={handleResign}
                  onResetPassword={handleOpenResetPassword}
                  onBatchTransfer={handleOpenBatchTransfer}
                />
              )}
              {rightTab === 'info' && (
                <TeamInfoTab
                  organization={selectedOrg}
                  userRole={currentUserRole}
                  onEdit={handleEditFromInfo}
                  onFreezeToggle={handleFreezeToggle}
                  onResetPassword={handleResetPassword}
                />
              )}
            </div>
          </div>
        </div>
      </Card>

      <Modal
        title="编辑机构"
        open={editVisible}
        onCancel={() => {
          setEditVisible(false);
          setSelectedRecord(null);
          editForm.resetFields();
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setEditVisible(false);
              setSelectedRecord(null);
              editForm.resetFields();
            }}
          >
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleEditSubmit}>
            保存
          </Button>,
        ]}
        width={620}
        destroyOnHidden
      >
        {selectedRecord && (
          <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="厅号"
                  name="orgCode"
                  rules={[{ required: true, message: '请输入厅号' }]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="机构名称"
                  name="orgName"
                  rules={[{ required: true, message: '请输入机构名称' }]}
                >
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="联系人"
                  name="contact"
                  rules={[{ required: true, message: '请输入联系人' }]}
                >
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="机构级别"
                  name="orgLevel"
                  rules={[{ required: true, message: '请选择机构级别' }]}
                >
                  <Select options={orgLevelOptions} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="所属集团" name="parentGroup">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="所属运营中心" name="parentCenter">
                  <Input />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="所属分公司" name="parentCompany">
                  <Input />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="总监库" name="directorPool">
                  <Select
                    options={[
                      { value: 'A类', label: 'A类' },
                      { value: 'B类', label: 'B类' },
                      { value: 'C类', label: 'C类' },
                    ]}
                  />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="在职状态"
                  name="status"
                  rules={[{ required: true, message: '请选择在职状态' }]}
                >
                  <Select options={statusOptions} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="账户状态"
                  name="accountStatus"
                  rules={[{ required: true, message: '请选择账户状态' }]}
                >
                  <Select options={accountStatusOptions} />
                </Form.Item>
              </Col>
            </Row>
          </Form>
        )}
      </Modal>

      <Modal
        title={
          <Space size={12}>
            <Avatar
              style={{ backgroundColor: '#1890ff', width: 32, height: 32 }}
              icon={<UserOutlined style={{ fontSize: 16 }} />}
            />
            <span style={{ fontSize: 18, fontWeight: 600, color: '#1F1F1F' }}>成员详情</span>
          </Space>
        }
        open={memberDetailVisible}
        onCancel={() => {
          setMemberDetailVisible(false);
          setSelectedMember(null);
        }}
        footer={[
          <Button
            key="log"
            icon={<HistoryOutlined />}
            style={{
              backgroundColor: '#FFFFFF',
              borderColor: '#D9D9D9',
              color: '#666666',
            }}
            onClick={() => {
              setMemberDetailVisible(false);
              setSelectedMember(null);
              navigate('/team/member-log');
            }}
          >
            查看操作日志
          </Button>,
          <Button
            key="close"
            type="primary"
            style={{ backgroundColor: '#F5222D', borderColor: '#F5222D' }}
            onClick={() => {
              setMemberDetailVisible(false);
              setSelectedMember(null);
            }}
          >
            关闭
          </Button>,
        ]}
        width={640}
        destroyOnHidden
      >
        {selectedMember && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {/* 基础信息卡片 */}
            <div
              style={{
                background: '#F5F5F5',
                borderRadius: 8,
                padding: '14px 18px',
              }}
            >
              <div style={{ marginBottom: 12, color: '#1F1F1F', fontWeight: 600, fontSize: 14 }}>
                基础信息
              </div>
              <Row gutter={[24, 12]}>
                <Col span={12}>
                  <Text type="secondary">姓名：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.name}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">账号：</Text>
                  <Text code>{selectedMember.account}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">岗位：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.role}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">手机号：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.phone}</Text>
                </Col>
                <Col span={24}>
                  <Text type="secondary">所属组织：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.orgName}</Text>
                </Col>
              </Row>
            </div>

            {/* 状态信息卡片 */}
            <div
              style={{
                background: '#F5F5F5',
                borderRadius: 8,
                padding: '14px 18px',
              }}
            >
              <div style={{ marginBottom: 12, color: '#1F1F1F', fontWeight: 600, fontSize: 14 }}>
                状态信息
              </div>
              <Row gutter={[24, 12]}>
                <Col span={8}>
                  <Text type="secondary">在职状态：</Text>
                  <Tag color={selectedMember.status === '在职' ? 'success' : 'default'}>
                    {selectedMember.status}
                  </Tag>
                </Col>
                <Col span={12}>
                  <Text type="secondary">账户状态：</Text>
                  <Tag color={selectedMember.accountStatus === '正常' ? 'success' : 'error'}>
                    {selectedMember.accountStatus === '冻结' ? '关停' : selectedMember.accountStatus}
                  </Tag>
                </Col>
              </Row>
            </div>

            {/* 归属信息卡片 */}
            <div
              style={{
                background: '#F5F5F5',
                borderRadius: 8,
                padding: '14px 18px',
              }}
            >
              <div style={{ marginBottom: 12, color: '#1F1F1F', fontWeight: 600, fontSize: 14 }}>
                归属信息
              </div>
              <Row gutter={[24, 12]}>
                <Col span={12}>
                  <Text type="secondary">加入时间：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.joinTime}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">所属集团：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.parentGroup}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">所属运营中心：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.parentCenter || '—'}</Text>
                </Col>
                <Col span={12}>
                  <Text type="secondary">所属分公司：</Text>
                  <Text style={{ color: '#1F1F1F' }}>{selectedMember.parentCompany || '—'}</Text>
                </Col>
              </Row>
            </div>
          </Space>
        )}
      </Modal>

      <SuspendDialog
        open={suspendDialogOpen}
        member={suspendMember}
        onCancel={() => {
          setSuspendDialogOpen(false);
          setSuspendMember(null);
        }}
        onSuccess={handleSuspendSuccess}
      />

      <RestoreDialog
        open={restoreDialogOpen}
        member={restoreMember}
        onCancel={() => {
          setRestoreDialogOpen(false);
          setRestoreMember(null);
        }}
        onSuccess={handleRestoreSuccess}
      />

      <ResignDialog
        open={resignDialogOpen}
        member={resignMember}
        teamMembers={teamMembers}
        merchants={merchants}
        onCancel={() => {
          setResignDialogOpen(false);
          setResignMember(null);
        }}
        onSuccess={handleResignSuccess}
      />

      {/* 重置密码（二次确认：支持自定义 / 随机生成） */}
      <ResetPasswordDialog
        open={resetPwdOpen}
        member={resetPwdMember}
        onConfirm={handleResetPasswordSuccess}
        onCancel={() => {
          setResetPwdOpen(false);
          setResetPwdMember(null);
        }}
      />

      {/* 批量转移（导入表格：单来源上级 → 单目标上级） */}
      <BatchTransferDialog
        open={batchTransferOpen}
        members={teamMembers}
        merchants={merchants}
        organizations={organizations}
        currentUserName={currentUserName}
        currentOrgName={selectedOrg?.orgName}
        onApply={handleBatchTransferApply}
        ensureDemoMembers={handleEnsureDemoMembers}
        onClose={() => setBatchTransferOpen(false)}
      />

      <TransferDialog
        open={transferDialogOpen}
        member={transferMember}
        teamMembers={teamMembers}
        merchants={merchants}
        organizations={organizations}
        onCancel={() => {
          setTransferDialogOpen(false);
          setTransferMember(null);
        }}
        onSuccess={handleTransferSuccess}
      />

      <Modal
        title="商户详情"
        open={merchantDetailVisible}
        onCancel={() => {
          setMerchantDetailVisible(false);
          setSelectedMerchant(null);
        }}
        footer={[
          <Button
            key="close"
            type="primary"
            onClick={() => {
              setMerchantDetailVisible(false);
              setSelectedMerchant(null);
            }}
          >
            关闭
          </Button>,
        ]}
        width={760}
        destroyOnHidden
      >
        {selectedMerchant && (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions title="基本信息" column={2} bordered size="small">
              <Descriptions.Item label="商户名称" span={2}>
                <Text strong>{selectedMerchant.name}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="商户号">
                <span style={{ fontFamily: 'monospace' }}>{selectedMerchant.id}</span>
              </Descriptions.Item>
              <Descriptions.Item label="简称">{selectedMerchant.shortName}</Descriptions.Item>
              <Descriptions.Item label="商户类型">
                {{ personal: '个体', individual: '工商户', enterprise: '企业' }[
                  selectedMerchant.type
                ] || selectedMerchant.type}
              </Descriptions.Item>
              <Descriptions.Item label="商户状态">
                <Tag
                  color={
                    {
                      normal: 'success',
                      frozen: 'error',
                      cancelled: 'default',
                    }[selectedMerchant.status] || 'default'
                  }
                >
                  {{ normal: '正常', frozen: '冻结', cancelled: '注销' }[
                    selectedMerchant.status
                  ] || selectedMerchant.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="联系人">{selectedMerchant.contact}</Descriptions.Item>
              <Descriptions.Item label="手机号">{selectedMerchant.phone}</Descriptions.Item>
              <Descriptions.Item label="所属团队">
                {selectedMerchant.teamName || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="业务员">
                {selectedMerchant.salesmanName || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="归属渠道" span={2}>
                {selectedMerchant.belongingChannel}
              </Descriptions.Item>
            </Descriptions>

            <Descriptions title="账户与进件" column={2} bordered size="small">
              <Descriptions.Item label="MCC">{selectedMerchant.mcc}</Descriptions.Item>
              <Descriptions.Item label="进件时间">{selectedMerchant.onboardTime}</Descriptions.Item>
              {selectedMerchant.uscc && (
                <Descriptions.Item label="统一社会信用代码" span={2}>
                  {selectedMerchant.uscc}
                </Descriptions.Item>
              )}
              {selectedMerchant.thirdPartyMerchantNo && (
                <Descriptions.Item label="三方商户号">
                  {selectedMerchant.thirdPartyMerchantNo}
                </Descriptions.Item>
              )}
              {selectedMerchant.alipaySubMchId && (
                <Descriptions.Item label="支付宝子商户">
                  {selectedMerchant.alipaySubMchId}
                </Descriptions.Item>
              )}
              {selectedMerchant.wechatSubMchId && (
                <Descriptions.Item label="微信子商户">
                  {selectedMerchant.wechatSubMchId}
                </Descriptions.Item>
              )}
              {selectedMerchant.unionpayMchId && (
                <Descriptions.Item label="银联商户号">
                  {selectedMerchant.unionpayMchId}
                </Descriptions.Item>
              )}
              {selectedMerchant.settlementType && (
                <Descriptions.Item label="结算方式">
                  <Tag color="blue">{selectedMerchant.settlementType}</Tag>
                </Descriptions.Item>
              )}
              {selectedMerchant.d0Status && (
                <Descriptions.Item label="D0 状态">
                  {{ 未开通: 'default', 可申请: 'blue', 审核中: 'warning', 已开通: 'success', 已拒绝: 'error' }[
                    selectedMerchant.d0Status
                  ] ? (
                    <Tag
                      color={
                        ({
                          未开通: 'default',
                          可申请: 'blue',
                          审核中: 'warning',
                          已开通: 'success',
                          已拒绝: 'error',
                        } as Record<string, string>)[selectedMerchant.d0Status]
                      }
                    >
                      {selectedMerchant.d0Status}
                    </Tag>
                  ) : (
                    selectedMerchant.d0Status
                  )}
                </Descriptions.Item>
              )}
            </Descriptions>

            <OperationTimeline
              sceneTitle="商户"
              pageSize={6}
              logs={operationLogs
                .filter((l) => l.scene === 'merchant' && l.merchantId === selectedMerchant.id)
                .map((l) => ({
                  ...l,
                  detail: l.detail,
                })) as TimelineLogEntry[]}
            />
          </Space>
        )}
      </Modal>
    </div>
  );
};

export default TeamManagement;