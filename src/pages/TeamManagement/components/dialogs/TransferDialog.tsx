import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Form, DatePicker, Input, Select, Button, Space, Descriptions, Tag, Divider, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { TeamMember, Merchant, Organization } from '../../../../store/useOrgStore';
import TeamCascader from './TeamCascader';
import MerchantModeSelector, { MerchantMode } from './MerchantModeSelector';
import MerchantSelectTable from './MerchantSelectTable';
import TransferConfirmDialog from './TransferConfirmDialog';

const { Text } = Typography;

export interface TransferResult {
  memberId: string;
  targetOrgId: string;
  targetOrgName: string;
  parentCompany: string;
  parentCenter: string;
  parentGroup: string;
  effectiveDate: string;
  merchantMode: MerchantMode;
  retainMerchantIds: string[];
  followMerchantIds: string[];
  transfereeId?: string;
  transfereeName?: string;
}

export interface TransferDialogProps {
  open: boolean;
  member: TeamMember | null;
  teamMembers: TeamMember[];
  merchants: Merchant[];
  organizations: Organization[];
  onCancel: () => void;
  onSuccess: (result: TransferResult) => void;
}

const TransferDialog: React.FC<TransferDialogProps> = ({
  open,
  member,
  teamMembers,
  merchants,
  organizations,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();

  const [targetOrgId, setTargetOrgId] = useState<string>('');
  const [targetOrgName, setTargetOrgName] = useState<string>('');
  const [targetParent, setTargetParent] = useState({
    parentCompany: '',
    parentCenter: '',
    parentGroup: '',
  });
  const [cascaderValue, setCascaderValue] = useState<string[]>([]);
  const [effectiveDate, setEffectiveDate] = useState<dayjs.Dayjs>(dayjs());
  const [merchantMode, setMerchantMode] = useState<MerchantMode>('follow');
  const [retainMerchantIds, setRetainMerchantIds] = useState<string[]>([]);
  const [transfereeId, setTransfereeId] = useState<string | undefined>(undefined);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  const memberMerchants = useMemo(() => {
    if (!member) return [];
    return merchants.filter((m) => m.salesmanName === member.name);
  }, [member, merchants]);

  const transfereeOptions = useMemo(() => {
    if (!member) return [];
    return teamMembers.filter(
      (m) =>
        m.orgId === member.orgId &&
        m.status === '在职' &&
        m.accountStatus === '正常' &&
        m.id !== member.id
    );
  }, [member, teamMembers]);

  useEffect(() => {
    if (open) {
      setTargetOrgId('');
      setTargetOrgName('');
      setTargetParent({ parentCompany: '', parentCenter: '', parentGroup: '' });
      setCascaderValue([]);
      setEffectiveDate(dayjs());
      setMerchantMode('follow');
      setRetainMerchantIds([]);
      setTransfereeId(undefined);
      setConfirmOpen(false);
      setSubmitLoading(false);
      form.resetFields();
    }
  }, [open, form]);

  const handleTeamChange = (
    teamId: string,
    teamName: string,
    parentCompany: string,
    parentCenter: string,
    parentGroup: string
  ) => {
    setTargetOrgId(teamId);
    setTargetOrgName(teamName);
    setTargetParent({ parentCompany, parentCenter, parentGroup });
    const path: string[] = [];
    const group = organizations.find((o) => o.orgName === parentGroup && o.orgLevel === '集团');
    const center = organizations.find(
      (o) => o.orgName === parentCenter && o.orgLevel === '运营中心'
    );
    const branch = organizations.find(
      (o) => o.orgName === parentCompany && o.orgLevel === '分公司'
    );
    if (group) path.push(group.id);
    if (center) path.push(center.id);
    if (branch) path.push(branch.id);
    path.push(teamId);
    setCascaderValue(path);
  };

  const finalRetainMerchantIds = useMemo(() => {
    if (merchantMode === 'retain') return retainMerchantIds;
    if (merchantMode === 'abandon') return memberMerchants.map((m) => m.id);
    return [];
  }, [merchantMode, memberMerchants, retainMerchantIds]);

  const followMerchantIds = useMemo(() => {
    if (merchantMode === 'follow') return memberMerchants.map((m) => m.id);
    if (merchantMode === 'retain') {
      return memberMerchants.filter((m) => !retainMerchantIds.includes(m.id)).map((m) => m.id);
    }
    return [];
  }, [merchantMode, memberMerchants, retainMerchantIds]);

  const transfereeName = transfereeId
    ? teamMembers.find((m) => m.id === transfereeId)?.name
    : undefined;

  const handleSubmit = () => {
    if (!targetOrgId) {
      message.warning('请选择目标团队');
      return;
    }
    if (targetOrgId === member?.orgId) {
      message.warning('目标团队不可与原归属团队相同');
      return;
    }
    if (!effectiveDate) {
      message.warning('请选择生效日期');
      return;
    }
    if (memberMerchants.length > 0) {
      if (merchantMode === 'retain') {
        if (retainMerchantIds.length === 0) {
          message.warning('留存模式下请至少勾选一家商户');
          return;
        }
        if (!transfereeId) {
          message.warning('请选择留存商户的接管人');
          return;
        }
      } else if (merchantMode === 'abandon') {
        if (!transfereeId) {
          message.warning('请选择商户接管人');
          return;
        }
      }
    }
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!member) return;
    setSubmitLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));

      const result: TransferResult = {
        memberId: member.id,
        targetOrgId,
        targetOrgName,
        parentCompany: targetParent.parentCompany,
        parentCenter: targetParent.parentCenter,
        parentGroup: targetParent.parentGroup,
        effectiveDate: effectiveDate.format('YYYY-MM-DD'),
        merchantMode,
        retainMerchantIds: finalRetainMerchantIds,
        followMerchantIds,
        transfereeId,
        transfereeName,
      };

      onSuccess(result);
      message.success('调岗办理成功');
      setConfirmOpen(false);
      onCancel();
    } catch {
      message.error('调岗操作失败，请稍后重试');
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <>
      <Modal
        title="办理调岗"
        open={open}
        onCancel={onCancel}
        destroyOnHidden
        maskClosable={false}
        width={720}
        footer={
          <Space>
            <Button onClick={onCancel}>取消</Button>
            <Button type="primary" onClick={handleSubmit}>
              提交
            </Button>
          </Space>
        }
      >
        {member && (
          <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
            <Descriptions.Item label="姓名">
              <Text strong>{member.name}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="账号">{member.account}</Descriptions.Item>
            <Descriptions.Item label="岗位">{member.role}</Descriptions.Item>
            <Descriptions.Item label="当前团队">{member.orgName}</Descriptions.Item>
          </Descriptions>
        )}

        <Form form={form} layout="vertical">
          <Form.Item label="目标团队" required>
            <TeamCascader
              organizations={organizations}
              currentOrgId={member?.orgId || ''}
              value={cascaderValue}
              onChange={handleTeamChange}
            />
            {targetOrgId && targetOrgId === member?.orgId && (
              <Text type="error" style={{ fontSize: 12 }}>
                目标团队不可与原归属团队相同
              </Text>
            )}
          </Form.Item>

          <Form.Item label="生效日期" required>
            <DatePicker
              style={{ width: '100%' }}
              value={effectiveDate}
              onChange={(date) => date && setEffectiveDate(date)}
              disabledDate={(current) => {
                if (!current) return false;
                return (
                  current < dayjs().startOf('day') ||
                  current > dayjs().add(30, 'day').endOf('day')
                );
              }}
              placeholder="选择生效日期（当日~往后30天）"
            />
          </Form.Item>

          <Form.Item
            label="原因"
            name="transferReason"
            extra="可选，最多输入200字符"
          >
            <Input.TextArea
              rows={4}
              maxLength={200}
              showCount
              placeholder="请输入调岗原因（可选）"
            />
          </Form.Item>

          <Divider style={{ margin: '12px 0' }} />

          {memberMerchants.length > 0 ? (
            <>
              <Form.Item label={`商户处理方式（名下共 ${memberMerchants.length} 家商户）`}>
                <MerchantModeSelector
                  value={merchantMode}
                  onChange={setMerchantMode}
                  merchantCount={memberMerchants.length}
                />
              </Form.Item>

              {merchantMode === 'retain' && (
                <Form.Item label="留存商户选择">
                  <MerchantSelectTable
                    merchants={memberMerchants}
                    transfereeOptions={transfereeOptions}
                    selectedIds={retainMerchantIds}
                    onSelectChange={setRetainMerchantIds}
                    transfereeId={transfereeId}
                    onTransfereeChange={setTransfereeId}
                  />
                </Form.Item>
              )}

              {merchantMode === 'abandon' && (
                <Form.Item
                  label="商户接管人"
                  required
                  style={{ marginBottom: 12 }}
                >
                  <Select
                    placeholder="请选择接管原团队商户的业务员"
                    value={transfereeId}
                    onChange={(value) => setTransfereeId(value)}
                    options={transfereeOptions.map(m => ({
                      value: m.id,
                      label: `${m.name}（${m.account}）`
                    }))}
                  />
                  <div style={{ color: '#faad14', fontSize: 12, marginTop: 4 }}>
                    调岗后，名下 {memberMerchants.length} 家商户将留在原团队，由上述业务员接手
                  </div>
                </Form.Item>
              )}

              {merchantMode === 'follow' && (
                <Tag color="blue" style={{ marginBottom: 8 }}>
                  {memberMerchants.length} 家商户将跟随调岗至目标团队
                </Tag>
              )}
              {merchantMode === 'abandon' && (
                <Tag color="red" style={{ marginBottom: 8 }}>
                  {memberMerchants.length} 家商户将留在原团队，由接管人接手
                </Tag>
              )}
            </>
          ) : (
            <Text type="secondary">名下无商户，无需选择商户处理方式</Text>
          )}
        </Form>
      </Modal>

      <TransferConfirmDialog
        open={confirmOpen}
        member={member}
        targetTeamName={targetOrgName}
        effectiveDate={effectiveDate.format('YYYY-MM-DD')}
        merchantMode={merchantMode}
        retainCount={finalRetainMerchantIds.length}
        followCount={followMerchantIds.length}
        transfereeName={transfereeName}
        loading={submitLoading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
};

export default TransferDialog;