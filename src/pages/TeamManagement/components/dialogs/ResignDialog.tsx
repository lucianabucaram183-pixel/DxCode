import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Steps, Button, Space, Form, message } from 'antd';
import dayjs from 'dayjs';
import { TeamMember, Merchant } from '../../../../store/useOrgStore';
import MerchantTransferPanel from './MerchantTransferPanel';
import ResignInfoPanel from './ResignInfoPanel';
import ResignConfirmDialog from './ResignConfirmDialog';

export interface ResignFormValues {
  resignDate: dayjs.Dayjs;
  resignReason: string;
  remark?: string;
}

export interface ResignDialogProps {
  open: boolean;
  member: TeamMember | null;
  teamMembers: TeamMember[];
  merchants: Merchant[];
  onCancel: () => void;
  onSuccess: (
    memberId: string,
    values: ResignFormValues,
    transfereeName: string | undefined,
    merchantIds: string[]
  ) => void;
}

const ResignDialog: React.FC<ResignDialogProps> = ({
  open,
  member,
  teamMembers,
  merchants,
  onCancel,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedMerchantIds, setSelectedMerchantIds] = useState<string[]>([]);
  const [transfereeId, setTransfereeId] = useState<string | undefined>(undefined);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [formValues, setFormValues] = useState<ResignFormValues | null>(null);

  const [formInstance] = Form.useForm();

  const memberMerchants = useMemo(() => {
    if (!member) return [];
    return merchants.filter((m) => m.salesmanName === member.name);
  }, [member, merchants]);

  const hasMerchants = memberMerchants.length > 0;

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
      setSelectedMerchantIds([]);
      setTransfereeId(undefined);
      setFormValues(null);
      formInstance.resetFields();
      formInstance.setFieldValue('resignDate', dayjs());
      const skip = memberMerchants.length === 0;
      setCurrentStep(skip ? 1 : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleNext = () => {
    if (selectedMerchantIds.length !== memberMerchants.length) {
      message.warning('请全选名下商户');
      return;
    }
    if (!transfereeId) {
      message.warning('请选择接管人');
      return;
    }
    setCurrentStep(1);
  };

  const handleSubmit = async () => {
    try {
      const values = (await formInstance.validateFields()) as ResignFormValues;
      setFormValues(values);
      setConfirmOpen(true);
    } catch {
    }
  };

  const handleConfirm = async () => {
    if (!member || !formValues) return;
    setSubmitLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));

      const transferee = teamMembers.find((m) => m.id === transfereeId);
      const transfereeName = transferee?.name;

      onSuccess(member.id, formValues, transfereeName, selectedMerchantIds);
      message.success('离职办理成功');
      setConfirmOpen(false);
      onCancel();
    } catch {
      message.error('离职操作失败，请稍后重试');
    } finally {
      setSubmitLoading(false);
    }
  };

  const transfereeName = transfereeId
    ? teamMembers.find((m) => m.id === transfereeId)?.name
    : undefined;

  const resignDateStr = formValues?.resignDate
    ? formValues.resignDate.format('YYYY-MM-DD')
    : '';

  const renderFooter = () => {
    if (currentStep === 0) {
      return (
        <Space>
          <Button onClick={onCancel}>取消</Button>
          <Button type="primary" onClick={handleNext}>
            下一步
          </Button>
        </Space>
      );
    }
    return (
      <Space>
        {hasMerchants && <Button onClick={() => setCurrentStep(0)}>上一步</Button>}
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" danger onClick={handleSubmit}>
          提交
        </Button>
      </Space>
    );
  };

  return (
    <>
      <Modal
        title="办理离职"
        open={open}
        onCancel={onCancel}
        footer={renderFooter()}
        destroyOnHidden
        maskClosable={false}
        width={680}
      >
        <Steps
          current={currentStep}
          size="small"
          style={{ marginBottom: 24 }}
          items={[
            { title: '商户转移' },
            { title: '离职信息' },
          ]}
        />

        {currentStep === 0 && (
          <MerchantTransferPanel
            merchants={memberMerchants}
            transfereeOptions={transfereeOptions}
            selectedMerchantIds={selectedMerchantIds}
            onSelectChange={setSelectedMerchantIds}
            transfereeId={transfereeId}
            onTransfereeChange={setTransfereeId}
          />
        )}

        {currentStep === 1 && <ResignInfoPanel form={formInstance} member={member} />}
      </Modal>

      <ResignConfirmDialog
        open={confirmOpen}
        member={member}
        transfereeName={transfereeName}
        merchantCount={selectedMerchantIds.length}
        resignDate={resignDateStr}
        resignReason={formValues?.resignReason || ''}
        loading={submitLoading}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
};

export default ResignDialog;