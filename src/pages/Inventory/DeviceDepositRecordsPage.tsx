import React, { useState, useMemo } from 'react';
import { useDeviceDepositStore, getDepositRecordRefundAmount } from '../../store/useDeviceDepositStore';
import { useDepositRefundSettingsStore, DEPOSIT_REFUND_METHODS } from '../../store/useDepositRefundSettingsStore';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../store/useAuthStore';
import {
  DeviceDepositRecordItem,
  DeviceTypeOption,
  MerchantAuditStatusOption,
  PayChannelOption,
  PayMethodOption,
  PayStatusOption,
  AuditStatusOption,
  RefundStatusOption,
  RefundMethodOption,
  RefundSourceOption,
  RefundTypeOption,
} from '../../types/deviceDeposit';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import { DEVICE_CATEGORY_MULTI_OPTIONS, getDeviceCategory } from '../../constants/deviceCategories';
import * as XLSX from 'xlsx';
import {
  CreditCard,
  Search,
  RotateCcw,
  Download,
  Info,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  X,
  Receipt,
  Building2,
  Sparkles,
  HelpCircle,
  Upload,
  Eye,
  Users,
} from 'lucide-react';

// ─── 枚举选项定义 ─────────────────────────────────────────────────────────────
const DEVICE_TYPE_OPTIONS: { value: DeviceTypeOption; label: DeviceTypeOption }[] = [
  { value: '碰一下云音箱Alihzrpyx', label: '碰一下云音箱Alihzrpyx' },
  { value: '哆鑫宝碰码牌pmp', label: '哆鑫宝碰码牌pmp' },
  { value: '华智融云音响MDP810', label: '华智融云音响MDP810' },
  { value: '扫码王MP0003', label: '扫码王MP0003' },
  { value: '碰一下pyp', label: '碰一下pyp' },
];

const PAY_CHANNEL_OPTIONS: { value: PayChannelOption; label: PayChannelOption }[] = [
  { value: '畅捷通道', label: '畅捷通道' },
  { value: '易生通道', label: '易生通道' },
  { value: '国通通道', label: '国通通道' },
  { value: '微信通道', label: '微信通道' },
  { value: '国通收银台', label: '国通收银台' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

const PAY_METHOD_OPTIONS: { value: PayMethodOption; label: PayMethodOption }[] = [
  { value: '微信', label: '微信' },
  { value: '支付宝', label: '支付宝' },
  { value: '云闪付', label: '云闪付' },
];

const PAY_STATUS_OPTIONS: { value: PayStatusOption; label: PayStatusOption }[] = [
  { value: '待支付', label: '待支付' },
  { value: '支付成功', label: '支付成功' },
  { value: '取消支付', label: '取消支付' },
  { value: '已退款', label: '已退款' },
];

const AUDIT_STATUS_OPTIONS: { value: AuditStatusOption; label: AuditStatusOption }[] = [
  { value: '待审核', label: '待审核' },
  { value: '审核通过', label: '审核通过' },
  { value: '审核驳回', label: '审核驳回' },
];

const REFUND_STATUS_OPTIONS: { value: RefundStatusOption; label: RefundStatusOption }[] = [
  { value: '未退款', label: '未退款' },
  { value: '退款失败', label: '退款失败' },
  { value: '已退款', label: '已退款' },
];

// 退款方式选项：线上原路退回、多鑫转账
const REFUND_METHOD_OPTIONS: { value: RefundMethodOption; label: string }[] = [
  { value: '线上原路退回', label: '线上原路退回' },
  { value: '多鑫转账', label: '多鑫转账' },
  { value: '个人已垫付', label: '个人已垫付' },
  { value: '团队转账', label: '团队转账' },
];
/** 商户审核状态筛选项 */
const MERCHANT_AUDIT_STATUS_OPTIONS: { value: MerchantAuditStatusOption; label: string }[] = [
  { value: '待预检', label: '待预检' },
  { value: '预检中', label: '预检中' },
  { value: '预检驳回', label: '预检驳回' },
  { value: '待签约', label: '待签约' },
  { value: '终审中', label: '终审中' },
  { value: '终审驳回', label: '终审驳回' },
  { value: '审核通过', label: '审核通过' },
  { value: '未提交', label: '未提交' },
];
/** 提交主体筛选项（展业人员 / 团队客服 / 多鑫客服） */
const SUBMIT_SUBJECT_OPTIONS: { value: RefundSourceOption; label: string }[] = [
  { value: '展业人员', label: '展业人员' },
  { value: '团队客服', label: '团队客服' },
  { value: '多鑫客服', label: '多鑫客服' },
];

export default function DeviceDepositRecordsPage() {
  const { records, applyRefund, calculateStatistics } = useDeviceDepositStore();
  const { user } = useAuthStore();
  const { hasButton } = usePermission();
  // 押金退款设置：仅启用的退款方式可用于发起退款申请
  const refundMethods = useDepositRefundSettingsStore((s) => s.refundMethods);
  const enabledRefundTypes = useMemo<RefundTypeOption[]>(
    () => DEPOSIT_REFUND_METHODS.filter((m) => refundMethods.includes(m)) as RefundTypeOption[],
    [refundMethods],
  );

  // ─── 18 大筛选项状态（团队顺序：所属团队、所属运营中心，所属分公司、所属鑫战友账号） ─────
  const [merchantNameFilter, setMerchantNameFilter] = useState('');
  const [merchantPhoneFilter, setMerchantPhoneFilter] = useState('');
  const [merchantNoFilter, setMerchantNoFilter] = useState('');
  const [selectedDeviceCategories, setSelectedDeviceCategories] = useState<string[]>([]);
  const [selectedDeviceTypes, setSelectedDeviceTypes] = useState<string[]>([]);
  const [entryTimeRange, setEntryTimeRange] = useState<[string, string]>(['', '']);
  const [selectedSubmitSubjects, setSelectedSubmitSubjects] = useState<string[]>([]);
  const [selectedMerchantAuditStatuses, setSelectedMerchantAuditStatuses] = useState<string[]>([]);
  const [deviceSnFilter, setDeviceSnFilter] = useState('');
  
  // 团队序列
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [opsCenterFilter, setOpsCenterFilter] = useState(''); // 所属运营中心 (文本输入框)
  const [branchOfficeFilter, setBranchOfficeFilter] = useState(''); // 所属分公司 (文本输入框)
  const [salesmanAccountFilter, setSalesmanAccountFilter] = useState(''); // 所属鑫战友账号 (文本输入框)
  
  const [selectedPayChannels, setSelectedPayChannels] = useState<string[]>([]);
  const [selectedPayMethods, setSelectedPayMethods] = useState<string[]>([]);
  const [payDateRange, setPayDateRange] = useState<[string, string]>(['', '']);
  const [selectedPayStatuses, setSelectedPayStatuses] = useState<string[]>([]);
  const [selectedRefundStatuses, setSelectedRefundStatuses] = useState<string[]>([]);
  const [selectedRefundMethods, setSelectedRefundMethods] = useState<string[]>([]);
  const [selectedAuditStatuses, setSelectedAuditStatuses] = useState<string[]>([]);
  const [thirdPartyOrderNoFilter, setThirdPartyOrderNoFilter] = useState('');
  const [merchantOrderNoFilter, setMerchantOrderNoFilter] = useState('');

  // ─── 分页 ──────────────────────────────────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───────────────────────────────────────────────────────────
  const [toastMsg, setToastMsg] = useState<{ text: React.ReactNode; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: React.ReactNode, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // ─── 弹窗状态 ─────────────────────────────────────────────────────────────
  // 1. 统计规则说明弹窗
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  // 2. 详情弹窗
  const [detailItem, setDetailItem] = useState<DeviceDepositRecordItem | null>(null);

  // 3. 凭证大图预览弹窗
  const [previewVoucherUrl, setPreviewVoucherUrl] = useState<string | null>(null);

  // 4. 退款申请流程弹窗
  const [refundTargetItem, setRefundTargetItem] = useState<DeviceDepositRecordItem | null>(null);
  const [refundStep, setRefundStep] = useState<1 | 2>(1); // 1: 解绑确认, 2: 填写退款申请信息
  
  // 表单状态
  const [refundType, setRefundType] = useState<RefundTypeOption>('多鑫退款');
  const [refundMethod, setRefundMethod] = useState<RefundMethodOption>('线上原路退回');
  const [refundReasonInput, setRefundReasonInput] = useState('');
  const [isWithin180Days, setIsWithin180Days] = useState(true);
  const [diffDaysCount, setDiffDaysCount] = useState(0);

  // 商户多鑫转账打款结算账户 (仅多鑫退款模式且选择多鑫转账时使用)
  const [offlineBankName, setOfflineBankName] = useState('');
  const [offlineBankCardNo, setOfflineBankCardNo] = useState('');
  const [offlineAccountName, setOfflineAccountName] = useState('');
  const [offlineContactPhone, setOfflineContactPhone] = useState('');

  // 团队退款专属字段 (无结算账户区域，仅垫付信息)
  const [advanceTeamName, setAdvanceTeamName] = useState('');
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [advanceVoucher, setAdvanceVoucher] = useState<string>('');
  const [advanceReason, setAdvanceReason] = useState('');

  const [refundError, setRefundError] = useState('');

  // 提取系统所有团队供多选+搜索
  const teamOptions = useMemo(() => {
    const list = Array.from(new Set(records.map((r) => r.teamName).filter(Boolean)));
    return list.map((t) => ({ value: t, label: t }));
  }, [records]);

  // ─── 多维筛选逻辑 ──────────────────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (merchantNameFilter && !r.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      if (merchantPhoneFilter && !r.merchantPhone.includes(merchantPhoneFilter.trim())) {
        return false;
      }
      if (merchantNoFilter && !r.merchantNo.toLowerCase().includes(merchantNoFilter.toLowerCase().trim())) {
        return false;
      }
      if (selectedDeviceCategories.length > 0 && !selectedDeviceCategories.includes(getDeviceCategory(r.deviceType))) {
        return false;
      }
      if (selectedDeviceTypes.length > 0 && !selectedDeviceTypes.includes(r.deviceType)) {
        return false;
      }
      if (deviceSnFilter && !r.deviceSn.toLowerCase().includes(deviceSnFilter.toLowerCase().trim())) {
        return false;
      }
      // 团队序列过滤
      if (selectedTeams.length > 0 && !selectedTeams.includes(r.teamName)) {
        return false;
      }
      if (opsCenterFilter && !r.opsCenter?.toLowerCase().includes(opsCenterFilter.toLowerCase().trim())) {
        return false;
      }
      if (branchOfficeFilter && !r.branchOffice?.toLowerCase().includes(branchOfficeFilter.toLowerCase().trim())) {
        return false;
      }
      if (salesmanAccountFilter && !r.salesmanAccount.includes(salesmanAccountFilter.trim())) {
        return false;
      }
      // 通道与支付
      if (selectedPayChannels.length > 0 && !selectedPayChannels.includes(r.payChannel)) {
        return false;
      }
      if (selectedPayMethods.length > 0 && !selectedPayMethods.includes(r.payMethod)) {
        return false;
      }
      if (payDateRange[0] && r.payTime < payDateRange[0]) {
        return false;
      }
      if (payDateRange[1] && r.payTime > `${payDateRange[1]} 23:59:59`) {
        return false;
      }
      if (entryTimeRange[0] && r.entryTime && r.entryTime < entryTimeRange[0]) return false;
      if (entryTimeRange[1] && r.entryTime && r.entryTime > `${entryTimeRange[1]} 23:59:59`) return false;
      if (selectedSubmitSubjects.length > 0 && !selectedSubmitSubjects.includes(r.submitSubject || '')) return false;
      if (selectedMerchantAuditStatuses.length > 0 && !selectedMerchantAuditStatuses.includes(r.merchantAuditStatus || '')) return false;
      if (selectedPayStatuses.length > 0 && !selectedPayStatuses.includes(r.payStatus)) {
        return false;
      }
      if (selectedRefundStatuses.length > 0 && !selectedRefundStatuses.includes(r.refundStatus)) {
        return false;
      }
      if (selectedRefundMethods.length > 0) {
        const matchesMethod = selectedRefundMethods.some((m) => {
          if (m === '线上原路退回') return r.refundMethod === '线上原路退回';
          if (m === '多鑫转账') return r.refundMethod === '多鑫转账';
          if (m === '团队转账') return r.refundMethod === '团队转账';
          return r.refundMethod === m;
        });
        if (!matchesMethod) return false;
      }
      if (selectedAuditStatuses.length > 0 && !selectedAuditStatuses.includes(r.auditStatus)) {
        return false;
      }
      if (thirdPartyOrderNoFilter && !r.thirdPartyOrderNo.toLowerCase().includes(thirdPartyOrderNoFilter.toLowerCase().trim())) {
        return false;
      }
      if (merchantOrderNoFilter && !r.merchantOrderNo.toLowerCase().includes(merchantOrderNoFilter.toLowerCase().trim())) {
        return false;
      }
      return true;
    });
  }, [
    records,
    merchantNameFilter,
    merchantPhoneFilter,
    merchantNoFilter,
    selectedDeviceCategories,
    selectedDeviceTypes,
    deviceSnFilter,
    selectedTeams,
    opsCenterFilter,
    branchOfficeFilter,
    salesmanAccountFilter,
    selectedPayChannels,
    selectedPayMethods,
    payDateRange,
    selectedPayStatuses,
    selectedRefundStatuses,
    selectedRefundMethods,
    selectedAuditStatuses,
    thirdPartyOrderNoFilter,
    merchantOrderNoFilter,
    entryTimeRange,
    selectedSubmitSubjects,
    selectedMerchantAuditStatuses,
  ]);

  // 分页数据
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // 统计数据计算
  const statistics = useMemo(() => {
    return calculateStatistics(filteredRecords);
  }, [filteredRecords, calculateStatistics]);

  // 重置筛选
  const handleResetFilters = () => {
    setMerchantNameFilter('');
    setMerchantPhoneFilter('');
    setMerchantNoFilter('');
    setSelectedDeviceCategories([]);
    setSelectedDeviceTypes([]);
    setDeviceSnFilter('');
    setSelectedTeams([]);
    setOpsCenterFilter('');
    setBranchOfficeFilter('');
    setSalesmanAccountFilter('');
    setSelectedPayChannels([]);
    setSelectedPayMethods([]);
    setPayDateRange(['', '']);
    setSelectedPayStatuses([]);
    setSelectedRefundStatuses([]);
    setSelectedRefundMethods([]);
    setSelectedAuditStatuses([]);
    setThirdPartyOrderNoFilter('');
    setMerchantOrderNoFilter('');
    setCurrentPage(1);
  };

  // ─── 导出 Excel ──────────────────────────────────────────────────────────
  const handleExportExcel = () => {
    if (filteredRecords.length === 0) {
      showToast('当前暂无数据可导出！', 'info');
      return;
    }

    const data = filteredRecords.map((r, idx) => {
      const displayMethod =
        r.refundMethod === '线上原路退回' ? '线上原路退回' :
        r.refundMethod === '多鑫转账' ? '多鑫转账' :
        r.refundMethod || '—';

      const displayType =
        r.refundType === '常规退款' ? '多鑫退款' :
        r.refundType || '—';

      return {
        序号: idx + 1,
        哆鑫宝账号: r.duoxinbaoAccount,
        哆鑫宝昵称: r.duoxinbaoNickname,
        设备SN: r.deviceSn,
        设备分类: getDeviceCategory(r.deviceType) || '—',
        产品名称: r.deviceType,
        支付通道: r.payChannel,
        三方订单号: r.thirdPartyOrderNo,
        商户订单号: r.merchantOrderNo,
        聚合商户号: r.merchantNo,
        商户名称: r.merchantName,
        商户手机号: r.merchantPhone,
        支付渠道: r.payMethod,
        支付时间: r.payTime,
        支付金额: r.payAmount.toFixed(2),
        支付状态: r.payStatus,
        所属分公司: r.branchOffice || '—',
        所属运营中心: r.opsCenter || '—',
        所属团队: r.teamName,
        所属鑫战友账号: r.salesmanAccount,
        所属鑫战友名称: r.salesmanName,
        所属政策: r.policyName,
        退款审核状态: r.auditStatus,
        退款状态: r.refundStatus,
        退款金额: (() => {
          const amt = getDepositRecordRefundAmount(r);
          return amt !== undefined ? amt.toFixed(2) : '—';
        })(),
        退款类型: displayType,
        退款方式: displayMethod,
        退款原因: r.refundReason || '—',
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '支付设备押金记录');
    XLSX.writeFile(wb, `支付设备押金记录明细_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`已成功导出 ${data.length} 条押金记录！`, 'success');
  };

  // ─── 切换退款类型处理 ───────────────────────────────────────────────────────
  const handleChangeRefundType = (type: RefundTypeOption) => {
    setRefundType(type);
    setRefundError('');

    if (type === '团队退款') {
      setRefundMethod('团队转账');
    } else {
      if (isWithin180Days) {
        setRefundMethod('线上原路退回');
      } else {
        setRefundMethod('多鑫转账');
      }
      if (refundTargetItem) {
        setOfflineBankName(refundTargetItem.bankName || '中国工商银行郑州金水支行');
        setOfflineBankCardNo(refundTargetItem.bankCardNo || '6222021234567890123');
        setOfflineAccountName(refundTargetItem.accountName || refundTargetItem.legalPersonName || '张建国');
        setOfflineContactPhone(refundTargetItem.contactPhone || refundTargetItem.merchantPhone || '13812340001');
      }
    }
  };

  // ─── 打开退款申请弹窗 ───────────────────────────────────────────────────────
  const handleOpenRefundModal = (item: DeviceDepositRecordItem) => {
    if (item.refundStatus === '已退款') {
      showToast('该笔记录已完成退款，无需重复申请！', 'info');
      return;
    }

    if ((item.currentAuditStatus ?? item.auditStatus) === '待审核') {
      showToast('该笔记录当前正处于退款审核中，不可重复申请！', 'info');
      return;
    }

    const payDate = new Date(item.payTime.replace(/-/g, '/'));
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - payDate.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const within180 = diffDays <= 180;

    setIsWithin180Days(within180);
    setDiffDaysCount(diffDays);

    setRefundTargetItem(item);
    // 默认选中第一个已启用的退款方式（押金退款设置）
    const defaultType: RefundTypeOption = enabledRefundTypes[0] || '多鑫退款';
    setRefundType(defaultType);

    if (defaultType === '团队退款') {
      setRefundMethod('团队转账');
    } else if (!within180) {
      setRefundMethod('多鑫转账');
    } else {
      setRefundMethod('线上原路退回');
    }

    setRefundReasonInput(item.refundReason || '');
    setRefundError('');

    setOfflineBankName(item.bankName || '中国工商银行郑州金水支行');
    setOfflineBankCardNo(item.bankCardNo || '6222021234567890123');
    setOfflineAccountName(item.accountName || item.legalPersonName || '张建国');
    setOfflineContactPhone(item.contactPhone || item.merchantPhone || '13812340001');

    setAdvanceTeamName(item.advanceTeamName || item.teamName || '华南先锋团队');
    setAdvanceAmount(item.advanceAmount || item.payAmount);
    setAdvanceVoucher(item.advanceVoucher || '');
    setAdvanceReason(item.advanceReason || '');

    if (!item.isDeviceUnbound) {
      setRefundStep(1);
    } else {
      setRefundStep(2);
    }
  };

  const handleStep1Confirm = () => {
    setRefundStep(2);
  };

  // 模拟上传垫付凭证
  const handleSimulateUploadVoucher = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('上传图片大小不能超过 5MB！', 'error');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setAdvanceVoucher(event.target?.result as string);
        showToast('垫付凭证图片已上传！', 'success');
      };
      reader.readAsDataURL(file);
    } else {
      setAdvanceVoucher('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60');
      showToast('已加载测试垫付凭证！', 'info');
    }
  };

  // 提交退款申请
  const handleSubmitRefund = () => {
    if (!refundTargetItem) return;

    if (refundReasonInput.trim().length < 5) {
      setRefundError('退款原因字数必须不少于5个字！');
      return;
    }

    if (refundType === '团队退款') {
      if (!advanceTeamName.trim()) {
        setRefundError('请指定垫付团队名称！');
        return;
      }
      if (!advanceAmount || advanceAmount <= 0) {
        setRefundError('垫付金额必须大于0元！');
        return;
      }
      if (advanceAmount > refundTargetItem.payAmount) {
        setRefundError(`垫付金额（¥${advanceAmount.toFixed(2)}）不可大于押金缴纳金额（¥${refundTargetItem.payAmount.toFixed(2)}）！`);
        return;
      }
      if (!advanceVoucher) {
        setRefundError('团队退款必须上传垫付凭证！');
        return;
      }
    } else {
      if (refundMethod === '多鑫转账') {
        if (!offlineBankName.trim()) {
          setRefundError('请填写开户银行！');
          return;
        }
        if (!offlineBankCardNo.trim()) {
          setRefundError('请填写银行卡号！');
          return;
        }
        if (!offlineAccountName.trim()) {
          setRefundError('请填写收款账户名！');
          return;
        }
        if (offlineAccountName.trim() !== refundTargetItem.legalPersonName.trim()) {
          setRefundError(
            `收款账户名【${offlineAccountName.trim()}】与商户法人/结算人名称【${refundTargetItem.legalPersonName}】不一致，无法提交！`
          );
          return;
        }
        if (!offlineContactPhone.trim()) {
          setRefundError('请填写联系电话！');
          return;
        }
      }
    }

    const res = applyRefund(refundTargetItem.id, {
      refundType,
      refundMethod: refundType === '团队退款' ? '团队转账' : refundMethod,
      refundReason: refundReasonInput,
      applicant: user?.username || '当前用户',
      bankName: refundType === '多鑫退款' && refundMethod === '多鑫转账' ? offlineBankName : undefined,
      bankCardNo: refundType === '多鑫退款' && refundMethod === '多鑫转账' ? offlineBankCardNo : undefined,
      accountName: refundType === '多鑫退款' && refundMethod === '多鑫转账' ? offlineAccountName : undefined,
      contactPhone: refundType === '多鑫退款' && refundMethod === '多鑫转账' ? offlineContactPhone : undefined,
      advanceTeamName: refundType === '团队退款' ? advanceTeamName : undefined,
      advanceAmount: refundType === '团队退款' ? advanceAmount : undefined,
      advanceVoucher: refundType === '团队退款' ? advanceVoucher : undefined,
      advanceReason: refundType === '团队退款' ? advanceReason || refundReasonInput : undefined,
    });

    if (res.success) {
      showToast(res.message, 'success');
      setRefundTargetItem(null);
      setRefundReasonInput('');
      setRefundError('');
    } else {
      setRefundError(res.message);
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Toast 提示 */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-[100] px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500 shrink-0" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500 shrink-0" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500 shrink-0" />}
          <div className="flex-1">{toastMsg.text}</div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 统计数据卡片与规则说明入口 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
            <CreditCard size={17} className="text-primary-500" />
            <span>支付设备押金汇总统计</span>
          </div>
          <button
            type="button"
            onClick={() => setRulesModalOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 hover:underline cursor-pointer"
          >
            <HelpCircle size={14} />
            统计规则说明
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. 总计支付卡片 */}
          <div className="bg-gradient-to-br from-blue-50/80 to-indigo-50/40 dark:from-blue-950/40 dark:to-indigo-950/20 rounded-2xl p-4 border border-blue-100 dark:border-blue-900/40 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-900 dark:text-blue-300">总计支付</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                全通道汇总
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">总计支付笔数</div>
                <div className="text-base font-extrabold text-blue-700 dark:text-blue-300">
                  {statistics.total.payCount} <span className="text-[11px] font-normal">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">总计支付金额</div>
                <div className="text-base font-extrabold text-blue-700 dark:text-blue-300 truncate" title={`¥ ${statistics.total.payAmount.toFixed(2)}`}>
                  ¥ {statistics.total.payAmount.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">总计退款笔数</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {statistics.total.refundCount} <span className="text-[11px] font-normal">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">总计退款金额</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400 truncate" title={`¥ ${statistics.total.refundAmount.toFixed(2)}`}>
                  ¥ {statistics.total.refundAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* 2. 易生通道卡片 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-zinc-200">易生通道</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                服务费通道
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">易生支付笔数</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {statistics.yisheng.payCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">易生支付金额</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white truncate" title={`¥ ${statistics.yisheng.payAmount.toFixed(2)}`}>
                  ¥ {statistics.yisheng.payAmount.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">易生退款笔数</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {statistics.yisheng.refundCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">易生退款金额</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400 truncate" title={`¥ ${statistics.yisheng.refundAmount.toFixed(2)}`}>
                  ¥ {statistics.yisheng.refundAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* 3. 国通通道卡片 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-zinc-200">国通通道</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                服务费通道
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">国通支付笔数</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {statistics.guotong.payCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">国通支付金额</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white truncate" title={`¥ ${statistics.guotong.payAmount.toFixed(2)}`}>
                  ¥ {statistics.guotong.payAmount.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">国通退款笔数</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {statistics.guotong.refundCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">国通退款金额</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400 truncate" title={`¥ ${statistics.guotong.refundAmount.toFixed(2)}`}>
                  ¥ {statistics.guotong.refundAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* 4. 畅捷通道卡片 */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 dark:text-zinc-200">畅捷通道</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                服务费通道
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">畅捷支付笔数</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {statistics.changjie.payCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">畅捷支付金额</div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white truncate" title={`¥ ${statistics.changjie.payAmount.toFixed(2)}`}>
                  ¥ {statistics.changjie.payAmount.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">畅捷退款笔数</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {statistics.changjie.refundCount} <span className="text-[11px] font-normal text-slate-400">笔</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">畅捷退款金额</div>
                <div className="text-base font-extrabold text-rose-600 dark:text-rose-400 truncate" title={`¥ ${statistics.changjie.refundAmount.toFixed(2)}`}>
                  ¥ {statistics.changjie.refundAmount.toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 18 大多维筛选项（团队顺序：所属团队、所属运营中心，所属分公司、所属鑫战友账号） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3.5">
          {/* 1. 商户名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">商户名称</label>
            <div className="relative">
              <input
                type="text"
                value={merchantNameFilter}
                onChange={(e) => setMerchantNameFilter(e.target.value)}
                placeholder="搜索商户名称..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 2. 商户手机号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">商户手机号</label>
            <div className="relative">
              <input
                type="text"
                value={merchantPhoneFilter}
                onChange={(e) => setMerchantPhoneFilter(e.target.value)}
                placeholder="搜索商户手机号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 3. 聚合商户号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">聚合商户号</label>
            <div className="relative">
              <input
                type="text"
                value={merchantNoFilter}
                onChange={(e) => setMerchantNoFilter(e.target.value)}
                placeholder="搜索聚合商户号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 4. 设备分类 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">设备分类</label>
            <MultiSelect
              options={DEVICE_CATEGORY_MULTI_OPTIONS}
              value={selectedDeviceCategories}
              onChange={(vals) => {
                setSelectedDeviceCategories(vals);
                setSelectedDeviceTypes((prev) => prev.filter((t) => vals.length === 0 || vals.includes(getDeviceCategory(t))));
              }}
              placeholder="全部设备分类"
              searchable={false}
            />
          </div>

          {/* 4. 设备类型 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">产品名称</label>
            <MultiSelect
              options={DEVICE_TYPE_OPTIONS.filter((o) => selectedDeviceCategories.length === 0 || selectedDeviceCategories.includes(getDeviceCategory(o.value)))}
              value={selectedDeviceTypes}
              onChange={setSelectedDeviceTypes}
              placeholder="全部产品名称"
              searchable={false}
            />
          </div>

          {/* 5. 设备SN */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">设备SN</label>
            <div className="relative">
              <input
                type="text"
                value={deviceSnFilter}
                onChange={(e) => setDeviceSnFilter(e.target.value)}
                placeholder="搜索设备SN..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 6. 所属团队 (顺序1) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属团队</label>
            <MultiSelect
              options={teamOptions}
              value={selectedTeams}
              onChange={setSelectedTeams}
              placeholder="全部所属团队"
              searchable={true}
            />
          </div>

          {/* 7. 所属运营中心 (顺序2: 文本输入框) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属运营中心</label>
            <div className="relative">
              <input
                type="text"
                value={opsCenterFilter}
                onChange={(e) => setOpsCenterFilter(e.target.value)}
                placeholder="搜索所属运营中心..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 8. 所属分公司 (顺序3: 文本输入框) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属分公司</label>
            <div className="relative">
              <input
                type="text"
                value={branchOfficeFilter}
                onChange={(e) => setBranchOfficeFilter(e.target.value)}
                placeholder="搜索所属分公司..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 9. 所属鑫战友账号 (顺序4: 文本输入框) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">所属鑫战友账号</label>
            <div className="relative">
              <input
                type="text"
                value={salesmanAccountFilter}
                onChange={(e) => setSalesmanAccountFilter(e.target.value)}
                placeholder="搜索鑫战友手机号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 10. 支付通道 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">支付通道</label>
            <MultiSelect
              options={PAY_CHANNEL_OPTIONS}
              value={selectedPayChannels}
              onChange={setSelectedPayChannels}
              placeholder="全部支付通道"
              searchable={false}
            />
          </div>

          {/* 11. 支付渠道 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">支付渠道</label>
            <MultiSelect
              options={PAY_METHOD_OPTIONS}
              value={selectedPayMethods}
              onChange={setSelectedPayMethods}
              placeholder="全部支付渠道"
              searchable={false}
            />
          </div>

          {/* 12. 支付时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">支付时间</label>
            <DateRangePicker
              startDate={payDateRange[0]}
              endDate={payDateRange[1]}
              onChange={(start, end) => setPayDateRange([start, end])}
              placeholder="请选择支付日期范围"
            />
          </div>

          {/* 13. 支付状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">支付状态</label>
            <MultiSelect
              options={PAY_STATUS_OPTIONS}
              value={selectedPayStatuses}
              onChange={setSelectedPayStatuses}
              placeholder="全部支付状态"
              searchable={false}
            />
          </div>

          {/* 14. 退款状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款状态</label>
            <MultiSelect
              options={REFUND_STATUS_OPTIONS}
              value={selectedRefundStatuses}
              onChange={setSelectedRefundStatuses}
              placeholder="全部退款状态"
              searchable={false}
            />
          </div>

          {/* 15. 退款方式 (改为：线上原路退回、多鑫转账) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款方式</label>
            <MultiSelect
              options={REFUND_METHOD_OPTIONS}
              value={selectedRefundMethods}
              onChange={setSelectedRefundMethods}
              placeholder="全部退款方式"
              searchable={false}
            />
          </div>

          {/* 16. 退款审核状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">退款审核状态</label>
            <MultiSelect
              options={AUDIT_STATUS_OPTIONS}
              value={selectedAuditStatuses}
              onChange={setSelectedAuditStatuses}
              placeholder="全部退款审核状态"
              searchable={false}
            />
          </div>

          {/* 17. 三方订单号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">三方订单号</label>
            <div className="relative">
              <input
                type="text"
                value={thirdPartyOrderNoFilter}
                onChange={(e) => setThirdPartyOrderNoFilter(e.target.value)}
                placeholder="搜索三方订单号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 18. 商户订单号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">商户订单号</label>
            <div className="relative">
              <input
                type="text"
                value={merchantOrderNoFilter}
                onChange={(e) => setMerchantOrderNoFilter(e.target.value)}
                placeholder="搜索商户订单号..."
                className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono placeholder:text-slate-400"
              />
              <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
            </div>
          </div>

          {/* 19. 首次入网时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">首次入网时间</label>
            <DateRangePicker
              startDate={entryTimeRange[0]}
              endDate={entryTimeRange[1]}
              onChange={(start, end) => setEntryTimeRange([start, end])}
            />
          </div>

          {/* 20. 提交主体 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">提交主体</label>
            <MultiSelect
              options={SUBMIT_SUBJECT_OPTIONS}
              value={selectedSubmitSubjects}
              onChange={setSelectedSubmitSubjects}
              placeholder="全部提交主体"
            />
          </div>

          {/* 21. 商户审核状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">首次入网审核状态</label>
            <MultiSelect
              options={MERCHANT_AUDIT_STATUS_OPTIONS}
              value={selectedMerchantAuditStatuses}
              onChange={setSelectedMerchantAuditStatuses}
              placeholder="全部状态"
            />
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 rounded-xl font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            重置
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage(1)}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Search size={14} />
            查询
          </button>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 列表头部操作区 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300">
          <Receipt size={17} className="text-primary-500" />
          <span className="font-bold text-sm text-slate-900 dark:text-white">支付设备押金记录明细</span>
          <span className="text-slate-400 dark:text-zinc-500 font-normal">
            (共 <strong className="text-primary-600 dark:text-primary-400 font-mono font-bold">{filteredRecords.length}</strong> 笔记录)
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {hasButton('btn:device-deposit:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出 Excel
            </button>
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 25 列标准列表 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 w-32 font-mono">哆鑫宝账号</th>
                <th className="p-3 w-32">哆鑫宝昵称</th>
                <th className="p-3 w-32 font-mono">设备SN</th>
                <th className="p-3 w-28">设备分类</th>
                <th className="p-3 w-28">产品名称</th>
                <th className="p-3 w-28">支付通道</th>
                <th className="p-3 w-36 font-mono">三方订单号</th>
                <th className="p-3 w-36 font-mono">商户订单号</th>
                <th className="p-3 w-36 font-mono">聚合商户号</th>
                <th className="p-3 w-44">商户名称</th>
                <th className="p-3 w-32 font-mono">商户手机号</th>
                <th className="p-3 w-24">支付渠道</th>
                <th className="p-3 w-36 font-mono">支付时间</th>
                <th className="p-3 text-right w-28 font-mono">支付金额</th>
                <th className="p-3 text-center w-24">支付状态</th>
                <th className="p-3 w-32">所属分公司</th>
                <th className="p-3 w-32">所属运营中心</th>
                <th className="p-3 w-32 font-mono">所属鑫战友账号</th>
                <th className="p-3 w-28">所属鑫战友名称</th>
                <th className="p-3 w-32">所属团队</th>
                <th className="p-3 w-40">所属政策</th>
                <th className="p-3 text-center w-32">退款审核状态</th>
                <th className="p-3 text-center">首次入网时间</th>
                <th className="p-3 text-center">提交主体</th>
                <th className="p-3 text-center">商户审核状态</th>
                <th className="p-3 text-center w-24">退款状态</th>
                <th className="p-3 text-right w-28 font-mono">退款金额</th>
                <th className="p-3 w-48 truncate max-w-xs">退款原因</th>
                <th className="p-3 text-center w-28">退款方式</th>
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l w-36">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map((r) => {
                  const isRefunded = r.refundStatus === '已退款';
                  const isUnderAudit = (r.currentAuditStatus ?? r.auditStatus) === '待审核';
                  const refundAmtVal = getDepositRecordRefundAmount(r);
                  const displayRefundMethod =
                    r.refundMethod === '线上原路退回' ? '线上原路退回' :
                    r.refundMethod === '多鑫转账' ? '多鑫转账' :
                    r.refundMethod || '—';

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                      {/* 1. 哆鑫宝账号 */}
                      <td className="p-3 font-mono font-bold text-slate-900 dark:text-zinc-100">
                        {r.duoxinbaoAccount}
                      </td>

                      {/* 2. 哆鑫宝昵称 */}
                      <td className="p-3 text-slate-800 dark:text-zinc-200">
                        {r.duoxinbaoNickname}
                      </td>

                      {/* 3. 设备SN */}
                      <td className="p-3 font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {r.deviceSn}
                      </td>

                      {/* 4. 设备分类 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 font-semibold text-[11px] border border-teal-200/60 dark:border-teal-800/60">
                          {getDeviceCategory(r.deviceType) || '—'}
                        </span>
                      </td>

                      {/* 4. 设备类型 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold text-[11px] border border-indigo-200/60 dark:border-indigo-800/60">
                          {r.deviceType}
                        </span>
                      </td>

                      {/* 5. 支付通道 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold text-[11px] border border-blue-200/60 dark:border-blue-800/60">
                          {r.payChannel}
                        </span>
                      </td>

                      {/* 6. 三方订单号 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.thirdPartyOrderNo}
                      </td>

                      {/* 7. 商户订单号 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.merchantOrderNo}
                      </td>

                      {/* 8. 聚合商户号 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.merchantNo}
                      </td>

                      {/* 9. 商户名称 */}
                      <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                        {r.merchantName}
                      </td>

                      {/* 10. 商户手机号 */}
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                        {r.merchantPhone}
                      </td>

                      {/* 11. 支付渠道 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {r.payMethod}
                      </td>

                      {/* 12. 支付时间 */}
                      <td className="p-3 font-mono text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.payTime}
                      </td>

                      {/* 13. 支付金额 */}
                      <td className="p-3 text-right font-mono font-extrabold text-slate-900 dark:text-white">
                        ¥ {r.payAmount.toFixed(2)}
                      </td>

                      {/* 14. 支付状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.payStatus === '支付成功'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : r.payStatus === '已退款'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                              : r.payStatus === '待支付'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                          }`}
                        >
                          {r.payStatus}
                        </span>
                      </td>

                      {/* 15. 所属分公司 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.branchOffice || '—'}
                      </td>

                      {/* 16. 所属运营中心 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.opsCenter || '—'}
                      </td>

                      {/* 17. 所属鑫战友账号 */}
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                        {r.salesmanAccount}
                      </td>

                      {/* 18. 所属鑫战友名称 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300 font-medium">
                        {r.salesmanName}
                      </td>

                      {/* 19. 所属团队 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {r.teamName}
                      </td>

                      {/* 20. 所属政策 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {r.policyName}
                      </td>

                      {/* 21. 审核状态 */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.auditStatus === '审核通过'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : r.auditStatus === '待审核'
                              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {r.auditStatus}
                        </span>
                      </td>
                      <td className="p-3 text-center text-slate-500 dark:text-zinc-400 text-[11px]">
                        {r.entryTime || '—'}
                      </td>
                      <td className="p-3 text-center text-slate-600 dark:text-zinc-300">
                        {r.submitSubject || '—'}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            r.merchantAuditStatus === '审核通过'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : r.merchantAuditStatus === '未提交'
                              ? 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {r.merchantAuditStatus}
                        </span>
                      </td>

                      {/* 22. 退款状态 (只显示已退款、未退款、退款失败，不显示团队退款) */}
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                            r.refundStatus === '已退款'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                              : r.refundStatus === '退款失败'
                              ? 'bg-red-100 text-red-800 border-red-300'
                              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {r.refundStatus}
                        </span>
                      </td>

                      {/* 23. 退款金额 (如果是团队退款，则退款金额=团队退款金额) */}
                      <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-zinc-200">
                        {refundAmtVal !== undefined ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            ¥ {refundAmtVal.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-500 font-normal">—</span>
                        )}
                      </td>

                      {/* 24. 退款原因 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300 max-w-xs truncate" title={r.refundReason || '—'}>
                        {r.refundReason || '—'}
                      </td>

                      {/* 25. 退款方式 */}
                      <td className="p-3 text-center text-slate-600 dark:text-zinc-300 font-medium">
                        {displayRefundMethod}
                      </td>

                      {/* 26. 操作 (退款申请、详情) */}
                      <td className="p-3 text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => setDetailItem(r)}
                            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 font-semibold text-xs hover:underline cursor-pointer"
                          >
                            详情
                          </button>

                          {hasButton('btn:device-deposit:refund') && (
                            <button
                              type="button"
                              disabled={isRefunded || isUnderAudit}
                              onClick={() => handleOpenRefundModal(r)}
                              title={
                                isRefunded
                                  ? '已退款成功，不支持再次退款'
                                  : isUnderAudit
                                  ? '当前处于退款审核中'
                                  : '申请退款'
                              }
                              className={`font-semibold text-xs transition-colors ${
                                isRefunded
                                  ? 'text-slate-300 dark:text-zinc-600 cursor-not-allowed'
                                  : isUnderAudit
                                  ? 'text-amber-500 dark:text-amber-400 cursor-not-allowed'
                                  : 'text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline cursor-pointer'
                              }`}
                            >
                              {isRefunded
                                ? '已退款'
                                : isUnderAudit
                                ? '审核中'
                                : '退款申请'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={29} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                    <div className="flex flex-col items-center gap-2">
                      <CreditCard size={28} className="text-slate-300 dark:text-zinc-700" />
                      <p>暂无符合条件的支付设备押金记录</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页组件 */}
        {filteredRecords.length > 0 && (
          <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
            <Pagination
              currentPage={currentPage}
              totalItems={filteredRecords.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 统计规则说明弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {rulesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-4 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Info size={18} className="text-primary-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">统计规则说明</h3>
              </div>
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 leading-relaxed text-slate-700 dark:text-zinc-300">
              <div className="p-4 bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-1.5">
                <h4 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  易生通道
                </h4>
                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-zinc-400 pl-1">
                  <li><strong>易生通道支付笔数</strong>：使用易生通道支付服务费并未退款的服务费笔数</li>
                  <li><strong>易生通道支付金额</strong>：使用易生通道支付服务费并未退款的服务费总金额</li>
                  <li><strong>易生通道退款笔数</strong>：使用易生通道支付服务费并已退款成功的服务费笔数</li>
                  <li><strong>易生通道退款金额</strong>：使用易生通道支付服务费并已退款成功的服务费总金额</li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-1.5">
                <h4 className="font-bold text-indigo-600 dark:text-indigo-400 text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  国通通道
                </h4>
                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-zinc-400 pl-1">
                  <li><strong>国通通道支付笔数</strong>：使用国通通道支付服务费并未退款的服务费笔数</li>
                  <li><strong>国通通道支付金额</strong>：使用国通通道支付服务费并未退款的服务费总金额</li>
                  <li><strong>国通通道退款笔数</strong>：使用国通通道支付服务费并已退款成功的服务费笔数</li>
                  <li><strong>国通通道退款金额</strong>：使用国通通道支付服务费并已退款成功的服务费总金额</li>
                </ul>
              </div>

              <div className="p-4 bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 space-y-1.5">
                <h4 className="font-bold text-purple-600 dark:text-purple-400 text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  畅捷通道
                </h4>
                <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-zinc-400 pl-1">
                  <li><strong>畅捷通道支付笔数</strong>：使用畅捷通道支付服务费并未退款的服务费笔数</li>
                  <li><strong>畅捷通道支付金额</strong>：使用畅捷通道支付服务费并未退款的服务费总金额</li>
                  <li><strong>畅捷通道退款笔数</strong>：使用畅捷通道支付服务费并已退款成功的服务费笔数</li>
                  <li><strong>畅捷通道退款金额</strong>：使用畅捷通道支付服务费并已退款成功的服务费总金额</li>
                </ul>
              </div>

              <div className="p-4 bg-blue-50/50 dark:bg-blue-950/30 rounded-2xl border border-blue-200/80 dark:border-blue-800/60 space-y-2">
                <h4 className="font-bold text-blue-700 dark:text-blue-300 text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  总计支付计算公式
                </h4>
                <div className="space-y-1 font-mono text-[11px] text-blue-900 dark:text-blue-200 bg-white/70 dark:bg-zinc-900/70 p-3 rounded-xl border border-blue-100 dark:border-blue-900/50">
                  <div>• 总计支付笔数 = 易生通道支付笔数 + 易生通道退款笔数 + 国通通道支付笔数 + 国通通道退款笔数 + 畅捷通道支付笔数 + 畅捷通道退款笔数</div>
                  <div>• 总计支付金额 = 易生通道支付金额 + 易生通道退款金额 + 国通通道支付金额 + 国通通道退款金额 + 畅捷通道支付金额 + 畅捷通道退款金额</div>
                  <div>• 总计退款笔数 = 易生通道退款笔数 + 国通通道退款笔数 + 畅捷通道退款笔数</div>
                  <div>• 总计退款金额 = 易生通道退款金额 + 国通通道退款金额 + 畅捷通道退款金额</div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRulesModalOpen(false)}
                className="px-5 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold transition-colors cursor-pointer"
              >
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 详情弹窗 (兼容多鑫退款、团队退款、线上原路退回、多鑫转账，团队退款不展示打款账户) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {detailItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-3xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  支付设备押金记录详情 · {detailItem.merchantName}
                </h3>
                <p className="text-slate-400 font-mono text-xs mt-0.5">
                  设备SN: {detailItem.deviceSn} ｜ 内部ID: {detailItem.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* 5.1 订单内容 */}
              <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                <h4 className="font-bold text-blue-600 dark:text-blue-400 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                  <CreditCard size={15} />
                  5.1 订单内容
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户名称</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.merchantName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">聚合商户号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantNo}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">商户手机号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantPhone}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付通道</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">{detailItem.payChannel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付渠道</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.payMethod}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.payTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付金额</span>
                    <span className="font-mono font-extrabold text-slate-900 dark:text-white">¥ {detailItem.payAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">支付状态</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{detailItem.payStatus}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属分公司</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.branchOffice || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属运营中心</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.opsCenter || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属鑫战友账号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.salesmanAccount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属鑫战友姓名</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{detailItem.salesmanName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">所属团队</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.teamName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">设备分类</span>
                    <span className="font-semibold text-teal-600 dark:text-teal-400">{getDeviceCategory(detailItem.deviceType) || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">产品名称</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">{detailItem.deviceType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">设备SN</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">{detailItem.deviceSn}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">哆鑫宝账号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.duoxinbaoAccount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">哆鑫宝名称</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.duoxinbaoNickname}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">付款人openid</span>
                    <span className="font-mono text-slate-500 dark:text-zinc-400 text-[11px] truncate max-w-[160px]" title={detailItem.payerOpenid || '—'}>
                      {detailItem.payerOpenid || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <span className="text-slate-500 dark:text-zinc-400">商户订单号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.merchantOrderNo}</span>
                  </div>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <span className="text-slate-500 dark:text-zinc-400">三方订单号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.thirdPartyOrderNo}</span>
                  </div>
                </div>
              </div>

              {/* 5.2 退款内容 */}
              <div className="bg-slate-50/60 dark:bg-zinc-800/40 rounded-2xl border border-slate-200/80 dark:border-zinc-700/60 p-4 space-y-3">
                <h4 className="font-bold text-rose-600 dark:text-rose-400 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60 dark:border-zinc-700/60">
                  <RotateCcw size={15} />
                  5.2 退款内容
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款类型</span>
                    <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                      detailItem.refundType === '团队退款'
                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {detailItem.refundType === '团队退款' ? '团队退款' : '多鑫退款'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款方式</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">
                      {detailItem.refundMethod === '线上原路退回' ? '线上原路退回' : detailItem.refundMethod === '多鑫转账' ? '多鑫转账' : detailItem.refundMethod || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">申请时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.refundApplyTime || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">申请人</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.refundApplicant || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核状态</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{detailItem.auditStatus}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核人</span>
                    <span className="text-slate-800 dark:text-zinc-200">{detailItem.auditor || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">审核时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.auditTime || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款状态</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">{detailItem.refundStatus}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款金额</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {(() => {
                        const amt = getDepositRecordRefundAmount(detailItem);
                        return amt !== undefined ? `¥ ${amt.toFixed(2)}` : '—';
                      })()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款时间</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.refundTime || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-zinc-400">退款订单号</span>
                    <span className="font-mono text-slate-800 dark:text-zinc-200">{detailItem.refundOrderNo || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between sm:col-span-2">
                    <span className="text-slate-500 dark:text-zinc-400">设备解绑状态</span>
                    <span className={`font-semibold px-2 py-0.5 rounded-md text-[11px] ${
                      detailItem.isDeviceUnbound
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300'
                    }`}>
                      {detailItem.isDeviceUnbound ? '已解绑' : '未解绑 (未解绑设备退款需前置确认)'}
                    </span>
                  </div>

                  {/* 仅在多鑫退款且为多鑫转账时展示商户结算账户，团队退款不展示 */}
                  {detailItem.refundType !== '团队退款' && (detailItem.refundMethod === '多鑫转账' || detailItem.refundMethod === '多鑫转账') && (
                    <div className="sm:col-span-2 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-700 space-y-2 mt-1">
                      <div className="font-bold text-slate-800 dark:text-zinc-200 text-xs flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                        <Building2 size={13} />
                        商户线下打款结算账户信息
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div>商户法人/结算人：<strong className="text-slate-800 dark:text-zinc-200">{detailItem.legalPersonName}</strong></div>
                        <div>收款账户名：<strong className="text-slate-800 dark:text-zinc-200">{detailItem.accountName || detailItem.legalPersonName}</strong></div>
                        <div>开户银行：<span className="text-slate-700 dark:text-zinc-300">{detailItem.bankName || '—'}</span></div>
                        <div>银行卡号：<span className="font-mono text-slate-700 dark:text-zinc-300">{detailItem.bankCardNo || '—'}</span></div>
                        <div className="sm:col-span-2">联系电话：<span className="font-mono text-slate-700 dark:text-zinc-300">{detailItem.contactPhone || '—'}</span></div>
                      </div>
                    </div>
                  )}

                  {/* 团队退款明细展示 (无银行卡信息，仅展示团队退款明细) */}
                  {detailItem.refundType === '团队退款' && (
                    <div className="sm:col-span-2 p-3 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-200/80 dark:border-purple-800/60 space-y-2 mt-1">
                      <div className="font-bold text-purple-700 dark:text-purple-300 text-xs flex items-center gap-1.5">
                        <Users size={13} />
                        团队退款明细
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div>垫付团队：<strong>{detailItem.advanceTeamName || '—'}</strong></div>
                        <div>垫付金额：<strong className="text-rose-600 font-mono">¥ {detailItem.advanceAmount?.toFixed(2) || '0.00'}</strong></div>
                        <div className="sm:col-span-2">垫付原因：<span>{detailItem.advanceReason || '—'}</span></div>
                        {detailItem.advanceVoucher && (
                          <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                            <span className="text-slate-500">垫付凭证：</span>
                            <button
                              type="button"
                              onClick={() => setPreviewVoucherUrl(detailItem.advanceVoucher || null)}
                              className="inline-flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-semibold cursor-pointer underline"
                            >
                              <Eye size={13} />
                              查看凭证原图
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="sm:col-span-2 pt-1 border-t border-slate-200/50 dark:border-zinc-700/50">
                    <div className="text-slate-500 dark:text-zinc-400 mb-1">退款原因：</div>
                    <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 leading-relaxed">
                      {detailItem.refundReason || '暂无退款原因说明'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 凭证大图预览弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {previewVoucherUrl && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="relative max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl p-4 shadow-2xl border border-slate-800 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setPreviewVoucherUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
            <h4 className="font-bold text-slate-900 dark:text-white mb-3">垫付凭证大图预览</h4>
            <img
              src={previewVoucherUrl}
              alt="垫付凭证"
              className="max-h-[70vh] rounded-2xl object-contain border border-slate-200 dark:border-zinc-800"
            />
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 两步退款申请弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {refundTargetItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-2xl max-w-lg w-full p-6 space-y-4 text-xs max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <RotateCcw size={18} className="text-rose-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {refundStep === 1 ? '退服务费前置确认' : '填写退款申请信息'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRefundTargetItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X size={18} />
              </button>
            </div>

            {refundStep === 1 && (
              <div className="space-y-4 py-2">
                <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl flex items-start gap-3">
                  <AlertTriangle size={22} className="text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-amber-900 dark:text-amber-300 text-xs">设备未解绑提醒</h4>
                    <p className="text-amber-800 dark:text-amber-400 text-xs font-semibold leading-relaxed">
                      该商户还未解绑设备，请确认是否申请退服务费！
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl space-y-1.5 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                  <div>商户名称：<strong className="text-slate-900 dark:text-white font-sans">{refundTargetItem.merchantName}</strong></div>
                  <div>设备SN号：<strong>{refundTargetItem.deviceSn}</strong>（{refundTargetItem.deviceType}）</div>
                  <div>商户法人/结算人：<strong className="text-blue-600 dark:text-blue-400 font-sans">{refundTargetItem.legalPersonName}</strong></div>
                  <div>支付时间：<strong>{refundTargetItem.payTime}</strong>（距今 {diffDaysCount} 天）</div>
                  <div>支付金额：<strong className="text-emerald-600 dark:text-emerald-400">¥ {refundTargetItem.payAmount.toFixed(2)}</strong></div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setRefundTargetItem(null)}
                    className="px-4 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
                  >
                    暂不申请
                  </button>
                  <button
                    type="button"
                    onClick={handleStep1Confirm}
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    确认继续申请
                  </button>
                </div>
              </div>
            )}

            {refundStep === 2 && (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 py-1">
                {refundError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-in fade-in">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{refundError}</span>
                  </div>
                )}

                <div className="p-3 bg-slate-50 dark:bg-zinc-800/80 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80 space-y-1 text-slate-600 dark:text-zinc-400 text-xs">
                  <div className="flex justify-between items-center">
                    <span>商户名称：<strong className="text-slate-900 dark:text-white">{refundTargetItem.merchantName}</strong></span>
                    <span className="font-mono text-slate-500">SN: {refundTargetItem.deviceSn}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>商户法人/结算人：<strong className="text-blue-600 dark:text-blue-400">{refundTargetItem.legalPersonName}</strong></span>
                    <span className="font-mono font-bold text-rose-600">原押金：¥ {refundTargetItem.payAmount.toFixed(2)}</span>
                  </div>
                </div>

                {/* 1. 退款类型（标准商户退款 改为 多鑫退款） */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                    退款类型
                  </label>
                  <div className={`grid gap-2 ${enabledRefundTypes.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {(enabledRefundTypes.length > 0 ? enabledRefundTypes : (['多鑫退款'] as RefundTypeOption[])).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleChangeRefundType(type)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          refundType === type
                            ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-500 text-purple-700 dark:text-purple-300 ring-2 ring-purple-500/20'
                            : 'bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${refundType === type ? 'bg-purple-600' : 'bg-slate-300'}`} />
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. 退款方式（改为：线上原路退回 和 多鑫转账） */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-semibold text-slate-700 dark:text-zinc-300">
                      退款方式
                    </label>
                    <span className={`text-[11px] font-medium ${
                      refundType === '团队退款'
                        ? 'text-purple-600'
                        : isWithin180Days
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}>
                      {refundType === '团队退款'
                        ? '团队退款仅支持团队转账'
                        : `缴纳时间距今 ${diffDaysCount} 天 · ${isWithin180Days ? '支持线上原路退回' : '超180天仅支持多鑫转账'}`}
                    </span>
                  </div>

                  {refundType === '团队退款' ? (
                    <div className="p-3 bg-purple-50/60 dark:bg-purple-950/30 rounded-xl border border-purple-200/80 dark:border-purple-800/60 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200 font-semibold">
                        <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                        <span>团队转账</span>
                      </div>
                      <span className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                        不支持线上原路退回
                      </span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!isWithin180Days}
                        onClick={() => {
                          if (isWithin180Days) setRefundMethod('线上原路退回');
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                          !isWithin180Days
                            ? 'bg-slate-100 dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700/40 text-slate-400 dark:text-zinc-600 cursor-not-allowed'
                            : refundMethod === '线上原路退回'
                            ? 'bg-primary-50 dark:bg-primary-950/60 border-primary-500 text-primary-600 dark:text-primary-400 ring-2 ring-primary-500/20 cursor-pointer'
                            : 'bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 cursor-pointer'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${
                          !isWithin180Days ? 'bg-slate-300' : refundMethod === '线上原路退回' ? 'bg-primary-500' : 'bg-slate-300'
                        }`} />
                        线上原路退回
                      </button>

                      <button
                        type="button"
                        onClick={() => setRefundMethod('多鑫转账')}
                        className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          refundMethod === '多鑫转账'
                            ? 'bg-primary-50 dark:bg-primary-950/60 border-primary-500 text-primary-600 dark:text-primary-400 ring-2 ring-primary-500/20'
                            : 'bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${refundMethod === '多鑫转账' ? 'bg-primary-500' : 'bg-slate-300'}`} />
                        多鑫转账
                      </button>
                    </div>
                  )}

                  {refundType !== '团队退款' && !isWithin180Days && (
                    <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertCircle size={12} className="shrink-0" />
                      当前缴纳押金时间已超 180 天，三方通道限制无法线上原路退回，已自动锁定为多鑫转账。
                    </p>
                  )}
                </div>

                {/* 3. 团队退款配置区域 (已删除打款结算账户区域，仅保留垫付信息) */}
                {refundType === '团队退款' && (
                  <div className="p-4 bg-purple-50/70 dark:bg-purple-950/40 rounded-2xl border border-purple-200 dark:border-purple-900 space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between pb-1.5 border-b border-purple-200/60 dark:border-purple-800">
                      <span className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5 text-xs">
                        <Users size={14} className="text-purple-600" />
                        团队退款信息
                      </span>
                      <span className="text-[11px] text-purple-600 dark:text-purple-300">提交后由财务审核</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-purple-900 dark:text-purple-300 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>垫付团队名称
                        </label>
                        <select
                          value={advanceTeamName}
                          onChange={(e) => setAdvanceTeamName(e.target.value)}
                          className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-purple-200 dark:border-purple-800 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 text-xs"
                        >
                          {teamOptions.map((t) => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-purple-900 dark:text-purple-300">
                            <span className="text-rose-500 mr-0.5">*</span>垫付金额 (元)
                          </label>
                          <span className="text-[10px] text-purple-700/90 dark:text-purple-300/90 font-mono font-medium">
                            最高限额: ¥{refundTargetItem.payAmount.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={refundTargetItem.payAmount}
                          value={advanceAmount || ''}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            setAdvanceAmount(val);
                            if (val > refundTargetItem.payAmount) {
                              setRefundError(`垫付金额（¥${val.toFixed(2)}）不可大于押金缴纳金额（¥${refundTargetItem.payAmount.toFixed(2)}）！`);
                            } else {
                              if (refundError.includes('垫付金额')) {
                                setRefundError('');
                              }
                            }
                          }}
                          placeholder="请输入垫付金额..."
                          className={`w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border rounded-xl outline-none text-xs font-mono font-bold ${
                            advanceAmount > refundTargetItem.payAmount
                              ? 'border-rose-400 text-rose-600 focus:ring-2 focus:ring-rose-500/20'
                              : 'border-purple-200 dark:border-purple-800 focus:ring-2 focus:ring-purple-500 text-purple-950 dark:text-purple-100'
                          }`}
                        />
                        {advanceAmount > refundTargetItem.payAmount && (
                          <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-semibold">
                            <AlertCircle size={11} className="shrink-0" />
                            垫付金额不可大于押金缴纳金额 ¥{refundTargetItem.payAmount.toFixed(2)}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-purple-900 dark:text-purple-300 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>垫付凭证
                        </label>
                        <div className="flex items-center gap-3">
                          {advanceVoucher ? (
                            <div className="flex items-center gap-3">
                              <div
                                onClick={() => setPreviewVoucherUrl(advanceVoucher)}
                                className="relative group cursor-pointer"
                                title="点击查看大图"
                              >
                                <img
                                  src={advanceVoucher}
                                  alt="垫付凭证"
                                  className="w-20 h-20 object-cover rounded-xl border border-purple-300 dark:border-purple-700 shadow-xs group-hover:opacity-85 transition-opacity"
                                />
                                <div className="absolute inset-0 bg-slate-900/40 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                  <Eye size={16} />
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAdvanceVoucher('');
                                  }}
                                  className="absolute -top-1.5 -right-1.5 p-1 bg-rose-500 text-white rounded-full hover:bg-rose-600 shadow-xs cursor-pointer"
                                  title="删除凭证"
                                >
                                  <X size={10} />
                                </button>
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewVoucherUrl(advanceVoucher)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 dark:bg-purple-900/60 dark:text-purple-200 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                                >
                                  <Eye size={12} />
                                  查看大图
                                </button>
                                <label className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer">
                                  <Upload size={12} />
                                  重新上传
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleSimulateUploadVoucher}
                                  />
                                </label>
                              </div>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full h-22 border-2 border-dashed border-purple-300 dark:border-purple-700 rounded-xl cursor-pointer bg-white/70 dark:bg-zinc-900/70 hover:bg-white transition-colors">
                              <div className="flex flex-col items-center justify-center pt-2 pb-2">
                                <Upload size={18} className="text-purple-500 mb-1" />
                                <p className="text-[11px] text-purple-700 dark:text-purple-300 font-semibold">
                                  点击上传打款/转账凭证
                                </p>
                                <p className="text-[10px] text-purple-500/80 dark:text-purple-400/80 mt-0.5">
                                  最大支持 5MB 图片（JPG / PNG）
                                </p>
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleSimulateUploadVoucher}
                              />
                            </label>
                          )}
                          {!advanceVoucher && (
                            <button
                              type="button"
                              onClick={() => {
                                setAdvanceVoucher('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=60');
                                showToast('已自动载入垫付凭证示例！', 'info');
                              }}
                              className="px-3 py-1.5 bg-purple-100 hover:bg-purple-200 text-purple-700 dark:bg-purple-900 dark:text-purple-200 rounded-xl text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                            >
                              使用示例凭证
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. 多鑫退款且为多鑫转账打款结算账户区域 (收款账户名后无提示语) */}
                {refundType === '多鑫退款' && refundMethod === '多鑫转账' && (
                  <div className="p-4 bg-slate-50/80 dark:bg-zinc-800/60 rounded-2xl border border-slate-200 dark:border-zinc-700 space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60 dark:border-zinc-700">
                      <span className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                        <Building2 size={14} />
                        商户线下打款结算账户信息
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                        商户法人/结算人：<strong className="text-slate-900 dark:text-white">{refundTargetItem.legalPersonName}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>开户银行
                        </label>
                        <input
                          type="text"
                          value={offlineBankName}
                          onChange={(e) => setOfflineBankName(e.target.value)}
                          placeholder="请输入商户开户银行..."
                          className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>银行卡号
                        </label>
                        <input
                          type="text"
                          value={offlineBankCardNo}
                          onChange={(e) => setOfflineBankCardNo(e.target.value)}
                          placeholder="请输入商户银行卡号..."
                          className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                        />
                      </div>

                      {/* 收款账户名（已删除“(须与法人一致)”提示语） */}
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>收款账户名
                        </label>
                        <input
                          type="text"
                          value={offlineAccountName}
                          onChange={(e) => {
                            setOfflineAccountName(e.target.value);
                            if (e.target.value.trim() === refundTargetItem.legalPersonName.trim()) {
                              setRefundError('');
                            }
                          }}
                          placeholder="请输入商户收款账户名..."
                          className={`w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border rounded-xl outline-none text-xs font-bold ${
                            offlineAccountName.trim() === refundTargetItem.legalPersonName.trim()
                              ? 'border-slate-200 dark:border-zinc-700 focus:ring-2 focus:ring-primary-500 text-slate-900 dark:text-white'
                              : 'border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 focus:ring-2 focus:ring-rose-500/20'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                          <span className="text-rose-500 mr-0.5">*</span>联系电话
                        </label>
                        <input
                          type="text"
                          value={offlineContactPhone}
                          onChange={(e) => setOfflineContactPhone(e.target.value)}
                          placeholder="请输入商户联系手机号..."
                          className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                        />
                      </div>
                    </div>

                    {offlineAccountName.trim() !== refundTargetItem.legalPersonName.trim() && (
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <AlertCircle size={12} className="shrink-0" />
                        系统判定：当前收款账户名【{offlineAccountName || '空'}】与商户法人【{refundTargetItem.legalPersonName}】不一致，提交时将拦截。
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-semibold text-slate-700 dark:text-zinc-300">
                      <span className="text-rose-500 mr-0.5">*</span>退款原因 (字数需≥5个字)
                    </label>
                    <span className={`text-[11px] font-mono ${
                      refundReasonInput.trim().length >= 5 ? 'text-emerald-600' : 'text-slate-400'
                    }`}>
                      {refundReasonInput.trim().length} / 5+ 字
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={refundReasonInput}
                    onChange={(e) => {
                      setRefundReasonInput(e.target.value);
                      if (e.target.value.trim().length >= 5) setRefundError('');
                    }}
                    placeholder="请输入申请退服务费的具体原因（不少于5个字）..."
                    className="w-full p-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setRefundTargetItem(null)}
                    className="px-4 py-2 border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl font-medium cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitRefund}
                    disabled={refundReasonInput.trim().length < 5}
                    className={`px-6 py-2 rounded-xl font-bold transition-all shadow-xs ${
                      refundReasonInput.trim().length >= 5
                        ? 'bg-rose-600 hover:bg-rose-700 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                    }`}
                  >
                    提交退款申请（待财务审核）
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
