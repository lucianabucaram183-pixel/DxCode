import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useBankActivityStore } from '../../store/useBankActivityStore';
import { useBatchAuditStore, nextBatchAuditId, type BatchAuditApplication, type BatchActivityChangeDetail } from '../../utils/batchAudit';
import { formatNow } from '../../utils/merchantStorage';
import { usePermission } from '../../hooks/usePermission';
import { ActivityMerchantItem, ActivityMerchantPreviewItem, ActivityTagChangePreviewItem } from '../../types/bankActivity';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import MultiSelect from '../../components/ui/MultiSelect';
import Cascader, { CascaderOption } from '../../components/ui/Cascader';
import * as XLSX from 'xlsx';
import {
  Users,
  Search,
  RotateCcw,
  Download,
  Upload,
  Eye,
  History,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  X,
  Sparkles,
  Send,
  Building2,
  FileSpreadsheet,
  Layers,
  Info,
  CloudUpload,
  ChevronDown,
} from 'lucide-react';

/** 批量变更活动标签弹窗步骤条 */
const TAG_MODAL_STEPS = ['上传与解析', '匹配校验', '确认与覆盖', '完成'];
/** 批量变更活动标签弹窗：匹配成功 / 匹配失败列表每页条数（超过则分页） */
const TAG_PAGE_SIZE = 5;

// 省市区三级级联数据源
const REGION_OPTIONS: CascaderOption[] = [
  {
    value: '河南省',
    label: '河南省',
    children: [
      {
        value: '郑州市',
        label: '郑州市',
        children: [
          { value: '金水区', label: '金水区' },
          { value: '中原区', label: '中原区' },
          { value: '二七区', label: '二七区' },
          { value: '管城回族区', label: '管城回族区' },
          { value: '惠济区', label: '惠济区' },
          { value: '郑东新区', label: '郑东新区' },
        ],
      },
      {
        value: '洛阳市',
        label: '洛阳市',
        children: [
          { value: '涧西区', label: '涧西区' },
          { value: '西工区', label: '西工区' },
          { value: '老城区', label: '老城区' },
          { value: '洛龙区', label: '洛龙区' },
        ],
      },
      {
        value: '开封市',
        label: '开封市',
        children: [
          { value: '龙亭区', label: '龙亭区' },
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '顺河回族区', label: '顺河回族区' },
          { value: '禹王台区', label: '禹王台区' },
        ],
      },
      {
        value: '新乡市',
        label: '新乡市',
        children: [
          { value: '红旗区', label: '红旗区' },
          { value: '卫滨区', label: '卫滨区' },
          { value: '牧野区', label: '牧野区' },
        ],
      },
    ],
  },
  {
    value: '湖北省',
    label: '湖北省',
    children: [
      {
        value: '武汉市',
        label: '武汉市',
        children: [
          { value: '江汉区', label: '江汉区' },
          { value: '武昌区', label: '武昌区' },
          { value: '江岸区', label: '江岸区' },
          { value: '硚口区', label: '硚口区' },
          { value: '洪山区', label: '洪山区' },
        ],
      },
      {
        value: '宜昌市',
        label: '宜昌市',
        children: [
          { value: '西陵区', label: '西陵区' },
          { value: '伍家岗区', label: '伍家岗区' },
        ],
      },
    ],
  },
  {
    value: '陕西省',
    label: '陕西省',
    children: [
      {
        value: '西安市',
        label: '西安市',
        children: [
          { value: '碑林区', label: '碑林区' },
          { value: '雁塔区', label: '雁塔区' },
          { value: '新城区', label: '新城区' },
          { value: '莲湖区', label: '莲湖区' },
          { value: '未央区', label: '未央区' },
        ],
      },
    ],
  },
  {
    value: '四川省',
    label: '四川省',
    children: [
      {
        value: '成都市',
        label: '成都市',
        children: [
          { value: '锦江区', label: '锦江区' },
          { value: '青羊区', label: '青羊区' },
          { value: '金牛区', label: '金牛区' },
          { value: '武侯区', label: '武侯区' },
          { value: '高新区', label: '高新区' },
        ],
      },
    ],
  },
  {
    value: '广东省',
    label: '广东省',
    children: [
      {
        value: '广州市',
        label: '广州市',
        children: [
          { value: '天河区', label: '天河区' },
          { value: '越秀区', label: '越秀区' },
          { value: '海珠区', label: '海珠区' },
        ],
      },
      {
        value: '深圳市',
        label: '深圳市',
        children: [
          { value: '福田区', label: '福田区' },
          { value: '南山区', label: '南山区' },
          { value: '罗湖区', label: '罗湖区' },
        ],
      },
    ],
  },
];

// 通道多选项
const CHANNEL_OPTIONS = [
  { value: '国通', label: '国通' },
  { value: '国通-GY', label: '国通-GY' },
  { value: '易生', label: '易生' },
  { value: '银盛', label: '银盛' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '中投', label: '中投' },
  { value: '兴业自收单', label: '兴业自收单' },
  { value: '华夏自收单-GT', label: '华夏自收单-GT' },
];

// 报名状态多选项
const STATUS_OPTIONS = [
  { value: '未报名', label: '未报名' },
  { value: '报名中', label: '报名中' },
  { value: '报名成功', label: '报名成功' },
  { value: '报名失败', label: '报名失败' },
  { value: '推送失败', label: '推送失败' },
  { value: '活动已终止', label: '活动已终止' },
];

// 所属团队多选项
const TEAM_OPTIONS = [
  { value: '华中运营一部', label: '华中运营一部' },
  { value: '华中运营二部', label: '华中运营二部' },
  { value: '文旅示范团队', label: '文旅示范团队' },
  { value: '华中长江战队', label: '华中长江战队' },
  { value: '西北拓展一部', label: '西北拓展一部' },
  { value: '西南大区运营部', label: '西南大区运营部' },
];

export default function ActivityMerchantsPage() {
  const PAGE_PATH = '/bank-activity/merchants';
  const {
    merchants,
    histories,
    tags,
    applyMerchantRegistration,
    cancelMerchantRegistration,
    importMerchantStatuses,
    importActivityTags,
    batchTerminateActivity,
    terminateMerchantActivity,
  } = useBankActivityStore();

  const { hasButton, hasField, formatFieldValue, currentUser, currentUserAccount } = usePermission();

  // ─── 1.5 筛选区域状态（共 16 项筛选条件） ───
  const [merchantNameFilter, setMerchantNameFilter] = useState(''); // 1. 商户名称
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]); // 2. 所属通道（多选+搜索）
  const [merchantNoFilter, setMerchantNoFilter] = useState(''); // 3. 三方商户号
  const [joinTimeRange, setJoinTimeRange] = useState<[string, string]>(['', '']); // 4. 入网时间
  const [merchantStatusFilter, setMerchantStatusFilter] = useState(''); // 5. 商户状态
  const [selectedRegion, setSelectedRegion] = useState<string>(''); // 6. 商户所属区域（省市区三级级联）
  const [selectedTags, setSelectedTags] = useState<string[]>([]); // 7. 活动标签（多选+搜索，取活动标签页面数据）
  const [settlementAccountFilter, setSettlementAccountFilter] = useState(''); // 8. 结算账号
  const [branchFilter, setBranchFilter] = useState(''); // 9. 所属分行
  const [salespersonAccountFilter, setSalespersonAccountFilter] = useState(''); // 10. 所属业务员账号
  const [isEmployedFilter, setIsEmployedFilter] = useState(''); // 11. 是否在职 (全部/是/否)
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]); // 12. 所属团队（多选+搜索）
  const [commanderFilter, setCommanderFilter] = useState(''); // 13. 所属营长
  const [submitTimeRange, setSubmitTimeRange] = useState<[string, string]>(['', '']); // 14. 提交时间
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]); // 15. 报名状态（多选+搜索）
  const [updateTimeRange, setUpdateTimeRange] = useState<[string, string]>(['', '']); // 16. 报名更新时间

  // ─── 分页 ───
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // ─── Toast 提示 ───
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // ─── 文件上传引用 ───
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ─── 导入预览弹窗状态 ───
  const [isImportPreviewModalOpen, setIsImportPreviewModalOpen] = useState(false);
  const [importPreviewList, setImportPreviewList] = useState<ActivityMerchantPreviewItem[]>([]);
  const [importStats, setImportStats] = useState<{ updated: number; mismatched: number } | null>(null);

  // ─── 列表行选择状态（复选框） ───
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // ─── 批量变更活动弹窗状态 ───
  const [isBatchActivityModalOpen, setBatchActivityModalOpen] = useState(false);
  const [newActivity, setNewActivity] = useState('');

  // ─── 批量终止活动弹窗状态 ───
  const [isBatchTerminateOpen, setBatchTerminateOpen] = useState(false);

  // ─── 批量变更活动标签弹窗状态 ───
  const [isBatchTagModalOpen, setBatchTagModalOpen] = useState(false);
  const [batchTagPreviewList, setBatchTagPreviewList] = useState<ActivityTagChangePreviewItem[]>([]);
  const [batchTagStats, setBatchTagStats] = useState<{ updated: number; mismatched: number } | null>(null);
  // 匹配成功 / 匹配失败两个列表的独立分页页码
  const [tagSuccessPage, setTagSuccessPage] = useState(1);
  const [tagFailPage, setTagFailPage] = useState(1);
  const tagFileInputRef = useRef<HTMLInputElement | null>(null);

  // ─── 弹窗状态 ───
  // 1.8 截图 1: 查看商户详情弹窗
  const [viewDetailModalItem, setViewDetailModalItem] = useState<ActivityMerchantItem | null>(null);

  // 1.8 截图 2: 取消报名二次确认弹窗
  const [cancelModalItem, setCancelModalItem] = useState<ActivityMerchantItem | null>(null);

  // 1.8 截图 3: 报名变更记录弹窗
  const [historyModalItem, setHistoryModalItem] = useState<ActivityMerchantItem | null>(null);

  // 终止活动二次确认弹窗（操作列「更多」内）
  const [terminateModalItem, setTerminateModalItem] = useState<ActivityMerchantItem | null>(null);

  // 操作列「更多」下拉（portal 渲染，避免被表格滚动容器裁切）
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);

  // 1.8 截图 4: 商户报名 / 去报名弹窗
  const [registerModalItem, setRegisterModalItem] = useState<ActivityMerchantItem | null>(null);
  const [registerForm, setRegisterForm] = useState<{
    activityName: string;
    activityNo: string;
    merchantName: string;
    thirdPartyMerchantNo: string;
    channel: string;
    settlementPersonName: string;
    settlementAccount: string;
    openingBranchName: string;
    activityTag: string;
    bankManagerName: string;
    isBankManagerNameLinked: boolean;
    bankManagerNameLinkField: string;
    bankManagerId: string;
    isBankManagerIdLinked: boolean;
    bankManagerIdLinkField: string;
    businessConfirmation: string;
    isBusinessConfirmationLinked: boolean;
    businessConfirmationLinkField: string;
    bankBusinessConfirmation: string;
    isBankBusinessConfirmationLinked: boolean;
    bankBusinessConfirmationLinkField: string;
  }>({
    activityName: '',
    activityNo: '',
    merchantName: '',
    thirdPartyMerchantNo: '',
    channel: '',
    settlementPersonName: '',
    settlementAccount: '',
    openingBranchName: '',
    activityTag: '新客立减',
    bankManagerName: '',
    isBankManagerNameLinked: false,
    bankManagerNameLinkField: '',
    bankManagerId: '',
    isBankManagerIdLinked: false,
    bankManagerIdLinkField: '',
    businessConfirmation: '待确认',
    isBusinessConfirmationLinked: false,
    businessConfirmationLinkField: '',
    bankBusinessConfirmation: '待确认',
    isBankBusinessConfirmationLinked: false,
    bankBusinessConfirmationLinkField: '',
  });

  // ─── 1.3 动态获取活动标签页面的数据作为活动标签可选项 ───
  const activityTagOptions = useMemo(() => {
    return tags.map((t) => ({
      value: t.tagName,
      label: t.tagName,
    }));
  }, [tags]);

  // ─── 多维筛选数据 ───
  const filteredMerchants = useMemo(() => {
    return merchants.filter((m) => {
      // 1. 商户名称
      if (merchantNameFilter && !m.merchantName.toLowerCase().includes(merchantNameFilter.toLowerCase().trim())) {
        return false;
      }
      // 2. 所属通道 (多选)
      if (selectedChannels.length > 0 && !selectedChannels.includes(m.channel)) {
        return false;
      }
      // 3. 三方商户号
      if (merchantNoFilter && !m.thirdPartyMerchantNo.includes(merchantNoFilter.trim())) {
        return false;
      }
      // 4. 入网时间
      if (joinTimeRange[0] && m.joinTime && m.joinTime < joinTimeRange[0]) {
        return false;
      }
      if (joinTimeRange[1] && m.joinTime && m.joinTime > `${joinTimeRange[1]} 23:59:59`) {
        return false;
      }
      // 5. 商户状态
      if (merchantStatusFilter) {
        if (merchantStatusFilter === 'normal' && m.merchantStatus !== 'normal') return false;
        if (merchantStatusFilter === 'migrated' && m.merchantStatus !== 'migrated') return false;
      }
      // 6. 商户所属区域 (省市区三级选择，空则不过滤)
      if (selectedRegion) {
        const fullRegionStr = (m.merchantRegion || []).join('-');
        if (!fullRegionStr.includes(selectedRegion.replace(/-/g, '')) && !fullRegionStr.includes(selectedRegion)) {
          return false;
        }
      }
      // 7. 活动标签 (多选)
      if (selectedTags.length > 0 && !selectedTags.includes(m.activityTag)) {
        return false;
      }
      // 8. 结算账号
      if (
        settlementAccountFilter &&
        !(
          (m.settlementAccount && m.settlementAccount.includes(settlementAccountFilter.trim())) ||
          (m.settlementPersonCardNo && m.settlementPersonCardNo.includes(settlementAccountFilter.trim()))
        )
      ) {
        return false;
      }
      // 9. 所属分行
      if (branchFilter && !m.branch.toLowerCase().includes(branchFilter.toLowerCase().trim())) {
        return false;
      }
      // 10. 所属业务员账号
      if (
        salespersonAccountFilter &&
        !(m.salespersonAccount && m.salespersonAccount.toLowerCase().includes(salespersonAccountFilter.toLowerCase().trim()))
      ) {
        return false;
      }
      // 11. 是否在职
      if (isEmployedFilter === 'true' && !m.isEmployed) return false;
      if (isEmployedFilter === 'false' && m.isEmployed) return false;

      // 12. 所属团队 (多选)
      if (selectedTeams.length > 0 && !selectedTeams.includes(m.team)) {
        return false;
      }
      // 13. 所属营长
      if (
        commanderFilter &&
        !(m.battalionCommander && m.battalionCommander.toLowerCase().includes(commanderFilter.toLowerCase().trim()))
      ) {
        return false;
      }
      // 14. 提交时间
      if (submitTimeRange[0] && m.submitTime < submitTimeRange[0]) {
        return false;
      }
      if (submitTimeRange[1] && m.submitTime > `${submitTimeRange[1]} 23:59:59`) {
        return false;
      }
      // 15. 报名状态 (多选)
      if (selectedStatuses.length > 0) {
        if (!selectedStatuses.includes(m.registrationStatus)) {
          return false;
        }
      }
      // 16. 报名更新时间
      if (updateTimeRange[0] && m.updateTime && m.updateTime < updateTimeRange[0]) {
        return false;
      }
      if (updateTimeRange[1] && m.updateTime && m.updateTime > `${updateTimeRange[1]} 23:59:59`) {
        return false;
      }
      return true;
    });
  }, [
    merchants,
    merchantNameFilter,
    selectedChannels,
    merchantNoFilter,
    joinTimeRange,
    merchantStatusFilter,
    selectedRegion,
    selectedTags,
    settlementAccountFilter,
    branchFilter,
    salespersonAccountFilter,
    isEmployedFilter,
    selectedTeams,
    commanderFilter,
    submitTimeRange,
    selectedStatuses,
    updateTimeRange,
  ]);

  const paginatedMerchants = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMerchants.slice(start, start + pageSize);
  }, [filteredMerchants, currentPage, pageSize]);

  // ─── 批量变更活动：选中商户派生数据与勾选逻辑 ───
  const selectedMerchants = merchants.filter((m) => selectedIds.has(m.key));
  // 本次「批量终止活动」仅针对报名状态为「报名成功」的商户
  const terminateList = selectedMerchants.filter((m) => m.registrationStatus === '报名成功');
  const activityOptions = Array.from(
    new Set<string>([
      '新客立减活动', '刷卡返现活动', '消费满减活动', '无活动',
      ...merchants.map((m) => m.activityName).filter((n): n is string => !!n),
    ]),
  );
  const pageKeys = paginatedMerchants.map((m) => m.key);
  const allPageSelected = pageKeys.length > 0 && pageKeys.every((k) => selectedIds.has(k));
  const toggleOne = (key: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };
  const togglePage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) pageKeys.forEach((k) => next.delete(k));
      else pageKeys.forEach((k) => next.add(k));
      return next;
    });
  };

  // 重置筛选
  const handleResetFilters = () => {
    setMerchantNameFilter('');
    setSelectedChannels([]);
    setMerchantNoFilter('');
    setJoinTimeRange(['', '']);
    setMerchantStatusFilter('');
    setSelectedRegion('');
    setSelectedTags([]);
    setSettlementAccountFilter('');
    setBranchFilter('');
    setSalespersonAccountFilter('');
    setIsEmployedFilter('');
    setSelectedTeams([]);
    setCommanderFilter('');
    setSubmitTimeRange(['', '']);
    setSelectedStatuses([]);
    setUpdateTimeRange(['', '']);
    setCurrentPage(1);
  };

  // ─── 打开商户报名/去报名弹窗 ───
  const openRegisterModal = (merchant: ActivityMerchantItem) => {
    setRegisterModalItem(merchant);
    setRegisterForm({
      activityName: merchant.activityName || '新客立减活动',
      activityNo: merchant.activityNo || 'ACT_2023002',
      merchantName: merchant.merchantName || '',
      thirdPartyMerchantNo: merchant.thirdPartyMerchantNo || '',
      channel: merchant.channel || '国通',
      settlementPersonName: merchant.settlementPersonName || '',
      settlementAccount: merchant.settlementAccount || merchant.settlementPersonCardNo || '',
      openingBranchName: merchant.openingBranchName || merchant.branch || '',
      activityTag: merchant.activityTag || '新客立减',
      bankManagerName: merchant.bankManagerName || '王经理',
      isBankManagerNameLinked: merchant.isBankManagerNameLinked ?? true,
      bankManagerNameLinkField: merchant.bankManagerNameLinkField || '多鑫经理姓名',
      bankManagerId: merchant.bankManagerId || 'B1002',
      isBankManagerIdLinked: merchant.isBankManagerIdLinked ?? true,
      bankManagerIdLinkField: merchant.bankManagerIdLinkField || '多鑫经理工号',
      businessConfirmation: merchant.businessConfirmation || '待确认',
      isBusinessConfirmationLinked: merchant.isBusinessConfirmationLinked ?? false,
      businessConfirmationLinkField: merchant.businessConfirmationLinkField || '',
      bankBusinessConfirmation: merchant.bankBusinessConfirmation || '待确认',
      isBankBusinessConfirmationLinked: merchant.isBankBusinessConfirmationLinked ?? false,
      bankBusinessConfirmationLinkField: merchant.bankBusinessConfirmationLinkField || '',
    });
  };

  // 提交商户报名
  const handleConfirmRegister = () => {
    if (!registerModalItem) return;
    applyMerchantRegistration(registerModalItem.key, registerForm, currentUserAccount);
    showToast(`商户【${registerModalItem.merchantName}】报名已提交，状态更新为报名中！`, 'success');
    setRegisterModalItem(null);
  };

  // 确认取消报名
  const handleConfirmCancel = () => {
    if (!cancelModalItem) return;
    cancelMerchantRegistration(cancelModalItem.key, currentUserAccount);
    showToast(`已成功取消【${cancelModalItem.merchantName}】的报名，状态已更新为未报名！`, 'success');
    setCancelModalItem(null);
  };

  // 确认终止活动：报名状态更新为「活动已终止」
  const handleConfirmTerminate = () => {
    if (!terminateModalItem) return;
    const ok = terminateMerchantActivity(terminateModalItem.key, currentUserAccount);
    if (ok) showToast(`已终止【${terminateModalItem.merchantName}】的活动，报名状态已更新为活动已终止！`, 'success');
    else showToast(`【${terminateModalItem.merchantName}】的活动已终止，无需重复操作`, 'error');
    setTerminateModalItem(null);
  };

  /** 「更多」下拉定位（右对齐，下方空间不足时向上弹出） */
  const getMenuPortalStyle = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const menuWidth = 144;
    const margin = 6;
    const padding = 12;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    let left = rect.right - menuWidth;
    if (left < padding) left = padding;
    if (left + menuWidth > vw - padding) left = vw - menuWidth - padding;
    const spaceBelow = vh - rect.bottom - margin - padding;
    const spaceAbove = rect.top - margin - padding;
    if (spaceBelow < 160 && spaceAbove > spaceBelow) {
      return {
        position: 'fixed' as const,
        bottom: `${vh - rect.top + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(160, spaceAbove)}px`,
      };
    }
    return {
      position: 'fixed' as const,
      top: `${rect.bottom + margin}px`,
      left: `${left}px`,
      maxHeight: `${Math.max(160, spaceBelow)}px`,
    };
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-portal-trigger]') || target.closest('[data-portal-menu]')) return;
      setOpenMenuKey(null);
    };
    const handleScrollOrResize = (event: Event) => {
      const target = event.target as HTMLElement;
      if (target && target.closest && target.closest('[data-portal-menu]')) return;
      setOpenMenuKey(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  // ─── 下载导入模板 ───
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        '第三方商户号': '848100294819001',
        '所属通道': '国通',
        '报名状态': '报名成功',
        '报名状态备注': '银行支行审核通过，额度已下发',
      },
      {
        '第三方商户号': '822300192847102',
        '所属通道': '易生',
        '报名状态': '报名失败',
        '报名状态备注': '经营范围不符，材料缺失',
      },
      {
        '第三方商户号': '833900182746193',
        '所属通道': '乐刷',
        '报名状态': '推送失败',
        '报名状态备注': '通道网关超时',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '导入模板');
    XLSX.writeFile(wb, '活动商户报名结果导入模板.xlsx');
    showToast('已成功下载「活动商户报名结果导入模板.xlsx」！', 'success');
  };

  // ─── 报名结果导入（Excel 上传与校验） ───
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        if (rows.length === 0) {
          showToast('Excel 文件中未读取到数据！', 'error');
          return;
        }

        const items = rows.map((r) => ({
          thirdPartyMerchantNo: String(r['第三方商户号'] || r['商户号'] || '').trim(),
          channel: String(r['所属通道'] || r['通道'] || '').trim(),
          registrationStatus: String(r['报名状态'] || r['状态'] || '报名成功').trim(),
          registrationRemark: String(r['报名状态备注'] || r['备注'] || 'Excel 批量导入更新').trim(),
        }));

        const result = importMerchantStatuses(items, currentUserAccount);
        setImportPreviewList(result.previewList);
        setImportStats({ updated: result.updatedCount, mismatched: result.mismatchedCount });
        setIsImportPreviewModalOpen(true);
        showToast(`导入完成：成功匹配并提交审核 ${result.updatedCount} 条，未匹配 ${result.mismatchedCount} 条`, 'info');
      } catch (err) {
        showToast('解析 Excel 文件失败，请检查文件格式！', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  // ─── 批量变更活动标签：下载报名模板 ───
  const handleDownloadTagTemplate = () => {
    const templateData = [
      {
        '活动名称': '新客立减活动',
        '活动编号': 'ACT2026-001',
        '商户名称': '郑州市金水区优鲜生活超市',
        '三方商户号': '848100294819001',
        '所属通道': '国通',
        '活动标签': '新客立减',
      },
      {
        '活动名称': '刷卡返现活动',
        '活动编号': 'ACT2026-002',
        '商户名称': '洛阳老城区味美餐饮店',
        '三方商户号': '822300192847102',
        '所属通道': '易生',
        '活动标签': '刷卡返现',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '批量报名模板');
    XLSX.writeFile(wb, '批量变更活动标签-报名模板.xlsx');
    showToast('已成功下载「批量变更活动标签-报名模板.xlsx」！', 'success');
  };

  // ─── 批量变更活动标签：上传 Excel 并预检 ───
  const handleTagFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet);

        if (rows.length === 0) {
          showToast('Excel 文件中未读取到数据！', 'error');
          return;
        }

        const items = rows.map((r) => ({
          activityName: String(r['活动名称'] || '').trim(),
          activityNo: String(r['活动编号'] || '').trim(),
          merchantName: String(r['商户名称'] || '').trim(),
          thirdPartyMerchantNo: String(r['三方商户号'] || r['商户号'] || '').trim(),
          channel: String(r['所属通道'] || r['通道'] || '').trim(),
          activityTag: String(r['活动标签'] || r['变更后活动标签'] || '').trim(),
        }));

        const result = importActivityTags(items, currentUserAccount);
        setBatchTagPreviewList(result.previewList);
        setBatchTagStats({ updated: result.updatedCount, mismatched: result.mismatchedCount });
        showToast(`导入完成：成功匹配并提交审核 ${result.updatedCount} 条，未匹配 ${result.mismatchedCount} 条`, 'info');
      } catch (err) {
        showToast('解析 Excel 文件失败，请检查文件格式！', 'error');
      } finally {
        if (tagFileInputRef.current) tagFileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  // ─── 批量变更活动标签：点击上传自动模拟演示数据并预检 ───
  const handleTagSimulateImport = () => {
    // 取活动商户库前 6 户作为演示数据（匹配成功），交替使用两种演示活动标签
    const demo = merchants.slice(0, 6).map((m, i) => ({
      activityName: m.activityName || '新客立减活动',
      activityNo: `ACT2026-00${i + 1}`,
      merchantName: m.merchantName,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo,
      channel: m.channel,
      activityTag: i % 2 === 0 ? '新客立减' : '刷卡返现',
    }));
    // 追加 6 条匹配失败演示行，覆盖三类失败场景：
    // 1) 通道不符（商户号存在但所属通道对不上）×2  2) 未查找到商户号 ×3  3) 商户号缺失 ×1
    const wrongChannel = (base: typeof demo[0]) => (base.channel === '拉卡拉' ? '易生' : '拉卡拉');
    demo.push(
      {
        activityName: '周末满减活动',
        activityNo: 'ACT2026-101',
        merchantName: demo[0].merchantName,
        thirdPartyMerchantNo: demo[0].thirdPartyMerchantNo,
        channel: wrongChannel(demo[0]),
        activityTag: '周末满减',
      },
      {
        activityName: '积分加倍活动',
        activityNo: 'ACT2026-102',
        merchantName: demo[1].merchantName,
        thirdPartyMerchantNo: demo[1].thirdPartyMerchantNo,
        channel: wrongChannel(demo[1]),
        activityTag: '积分加倍',
      },
      {
        activityName: '文旅餐饮商圈消费满减活动',
        activityNo: 'ACT2026-103',
        merchantName: '南阳市卧龙区兴盛五金商行',
        thirdPartyMerchantNo: '899900000000001',
        channel: '易生',
        activityTag: '商圈满减',
      },
      {
        activityName: '新客立减活动',
        activityNo: 'ACT2026-104',
        merchantName: '洛阳市西工区百味鲜餐饮店',
        thirdPartyMerchantNo: '899900000000002',
        channel: '拉卡拉',
        activityTag: '新客立减',
      },
      {
        activityName: '刷卡返现活动',
        activityNo: 'ACT2026-105',
        merchantName: '开封市鼓楼区汴梁特产商行',
        thirdPartyMerchantNo: '899900000000003',
        channel: '银盛',
        activityTag: '刷卡返现',
      },
      {
        activityName: '刷卡返现活动',
        activityNo: 'ACT2026-106',
        merchantName: '武汉市江汉区楚天日用百货商行',
        thirdPartyMerchantNo: '',
        channel: '银盛',
        activityTag: '刷卡返现',
      },
    );
    const result = importActivityTags(demo, currentUserAccount);
    setBatchTagPreviewList(result.previewList);
    setBatchTagStats({ updated: result.updatedCount, mismatched: result.mismatchedCount });
    setTagSuccessPage(1);
    setTagFailPage(1);
    showToast(`模拟导入完成：成功匹配并提交审核 ${result.updatedCount} 条，未匹配 ${result.mismatchedCount} 条`, 'info');
  };

  // ─── 批量变更活动标签：导出预检明细（更新明细 + 校验结果） ───
  const handleExportTagPreview = () => {
    if (batchTagPreviewList.length === 0) {
      showToast('暂无可导出的明细，请先上传 Excel！', 'info');
      return;
    }
    const exportRows = batchTagPreviewList.map((row) => ({
      '三方商户号': row.thirdPartyMerchantNo,
      '所属通道': row.channel,
      '商户名称': row.merchantName,
      '原活动标签': row.oldTag,
      '新活动标签': row.newTag,
      '活动名称': row.activityName,
      '活动编号': row.activityNo,
      '校验结果': row.isMismatch ? '未匹配' : '已成功匹配并提交审核',
      '失败原因': row.mismatchReason || '',
    }));
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '批量变更活动标签明细');
    XLSX.writeFile(wb, '批量变更活动标签-明细导出.xlsx');
    showToast(`已成功导出 ${exportRows.length} 条更新明细！`, 'success');
  };

  // ─── 批量变更活动标签：预检结果单列表渲染（成功 / 失败各一个列表，超 5 条分页） ───
  const renderTagPreviewSection = (
    title: string,
    tone: 'success' | 'fail',
    rows: ActivityTagChangePreviewItem[],
    page: number,
    setPage: React.Dispatch<React.SetStateAction<number>>,
  ) => {
    const isFail = tone === 'fail';
    const totalPages = Math.max(1, Math.ceil(rows.length / TAG_PAGE_SIZE));
    const cur = Math.min(page, totalPages);
    const pageRows = rows.slice((cur - 1) * TAG_PAGE_SIZE, cur * TAG_PAGE_SIZE);
    return (
      <div className="flex flex-col">
        <div className={`flex items-center gap-1.5 px-1 pb-2 text-xs font-bold ${isFail ? 'text-rose-600' : 'text-emerald-600'}`}>
          {isFail ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
          {title}
        </div>
        <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
              <tr>
                <th className="p-3">三方商户号</th>
                <th className="p-3">所属通道</th>
                <th className="p-3">商户名称</th>
                {isFail ? (
                  <th className="p-3 text-center">新活动标签</th>
                ) : (
                  <th className="p-3 text-center">原活动标签 → 新活动标签</th>
                )}
                <th className="p-3">活动名称 / 编号</th>
                <th className="p-3">{isFail ? '失败原因' : '校验结果'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
              {pageRows.map((row) => (
                <tr key={row.key} className={row.isMismatch ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}>
                  <td className="p-3 font-mono">{row.thirdPartyMerchantNo}</td>
                  <td className="p-3">{row.channel}</td>
                  <td className="p-3 font-semibold">{row.merchantName}</td>
                  {isFail ? (
                    <td className="p-3 text-center">
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">{row.newTag}</span>
                    </td>
                  ) : (
                    <td className="p-3 text-center">
                      <span className="text-slate-400 line-through">{row.oldTag}</span>
                      <span className="text-slate-400 mx-1">→</span>
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">{row.newTag}</span>
                    </td>
                  )}
                  <td className="p-3 text-slate-500">{row.activityName} / {row.activityNo}</td>
                  <td className="p-3">
                    {isFail ? (
                      <span className="text-rose-500 font-bold flex items-center gap-1">
                        <AlertCircle size={12} />
                        {row.mismatchReason}
                      </span>
                    ) : (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle size={12} />
                        已成功匹配并提交审核
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > TAG_PAGE_SIZE && (
            <div className="flex items-center justify-end gap-3 px-3 py-2 border-t border-slate-100 dark:border-zinc-800 text-[11px] text-slate-500">
              <button
                type="button"
                disabled={cur <= 1}
                onClick={() => setPage(cur - 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                上一页
              </button>
              <span className="font-mono">{cur} / {totalPages}</span>
              <button
                type="button"
                disabled={cur >= totalPages}
                onClick={() => setPage(cur + 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
              >
                下一页
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ─── 导出 Excel（含字段脱敏支持） ───
  const handleExportExcel = () => {
    if (filteredMerchants.length === 0) {
      showToast('暂无数据可导出！', 'info');
      return;
    }

    const exportRows = filteredMerchants.map((m) => ({
      '商户名称': formatFieldValue(PAGE_PATH, 'merchantName', m.merchantName),
      '所属通道': formatFieldValue(PAGE_PATH, 'channel', m.channel),
      '三方商户号': formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', m.thirdPartyMerchantNo),
      '入网时间': m.joinTime || '—',
      '商户状态': m.merchantStatus === 'normal' ? '正常' : '异常/迁移',
      '商户所属区域': (m.merchantRegion || []).join('-'),
      '活动标签': m.activityTag,
      '结算人姓名': formatFieldValue(PAGE_PATH, 'settlementPersonName', m.settlementPersonName),
      '结算账号': formatFieldValue(PAGE_PATH, 'settlementAccount', m.settlementAccount || m.settlementPersonCardNo),
      '所属分行': formatFieldValue(PAGE_PATH, 'branch', m.branch),
      '开户支行名称': formatFieldValue(PAGE_PATH, 'openingBranchName', m.openingBranchName || m.subBranch),
      '所属业务员姓名': formatFieldValue(PAGE_PATH, 'salesperson', m.salesperson),
      '所属业务员账号': formatFieldValue(PAGE_PATH, 'salespersonAccount', m.salespersonAccount || '—'),
      '是否在职': m.isEmployed ? '是' : '否',
      '所属团队': formatFieldValue(PAGE_PATH, 'team', m.team),
      '所属营长': formatFieldValue(PAGE_PATH, 'battalionCommander', m.battalionCommander || '—'),
      '所属连长': formatFieldValue(PAGE_PATH, 'companyCommander', m.companyCommander || '—'),
      '提交时间': m.submitTime,
      '操作人': m.operator || 'admin',
      '报名状态': m.registrationStatus,
      '报名状态备注': m.registrationRemark || '—',
      '报名更新时间': m.updateTime || '—',
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '活动商户列表');
    XLSX.writeFile(wb, `活动商户列表_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast(`成功导出 ${exportRows.length} 条活动商户数据！`, 'success');
  };

  // 报名状态徽标
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case '报名成功':
      case 'passed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle size={11} />
            报名成功
          </span>
        );
      case '报名中':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            <Clock size={11} />
            报名中
          </span>
        );
      case '报名失败':
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle size={11} />
            报名失败
          </span>
        );
      case '推送失败':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <AlertCircle size={11} />
            推送失败
          </span>
        );
      case '活动已终止':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300 border border-slate-300 dark:border-zinc-600">
            <XCircle size={11} />
            活动已终止
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
            未报名
          </span>
        );
    }
  };

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toastMsg && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border flex items-center gap-2.5 animate-in fade-in slide-in-from-top-3 text-xs font-semibold ${
            toastMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800'
              : toastMsg.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
              : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800'
          }`}
        >
          {toastMsg.type === 'success' && <CheckCircle size={16} className="text-emerald-500" />}
          {toastMsg.type === 'error' && <AlertCircle size={16} className="text-rose-500" />}
          {toastMsg.type === 'info' && <Sparkles size={16} className="text-blue-500" />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.5 筛选面板（MD3 风格，共 16 项筛选维度） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
          {/* 1. 商户名称 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              商户名称
            </label>
            <input
              type="text"
              value={merchantNameFilter}
              onChange={(e) => setMerchantNameFilter(e.target.value)}
              placeholder="请输入商户名称..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          {/* 2. 所属通道（多选 + 搜索） */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属通道 (多选)
            </label>
            <MultiSelect
              options={CHANNEL_OPTIONS}
              value={selectedChannels}
              onChange={setSelectedChannels}
              placeholder="请选择所属通道"
              searchable={true}
            />
          </div>

          {/* 3. 三方商户号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              三方商户号
            </label>
            <input
              type="text"
              value={merchantNoFilter}
              onChange={(e) => setMerchantNoFilter(e.target.value)}
              placeholder="请输入三方商户号..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono text-xs"
            />
          </div>

          {/* 4. 入网时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              入网时间
            </label>
            <DateRangePicker
              startDate={joinTimeRange[0]}
              endDate={joinTimeRange[1]}
              onChange={(s, e) => setJoinTimeRange([s, e])}
            />
          </div>

          {/* 5. 商户状态 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              商户状态
            </label>
            <select
              value={merchantStatusFilter}
              onChange={(e) => setMerchantStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs cursor-pointer"
            >
              <option value="">全部状态</option>
              <option value="normal">正常</option>
              <option value="migrated">异常/迁移</option>
            </select>
          </div>

          {/* 6. 商户所属区域 (省市区三级选择，默认空查询所有) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              商户所属区域 (省市区三级)
            </label>
            <Cascader
              options={REGION_OPTIONS}
              value={selectedRegion}
              onChange={(val) => setSelectedRegion(val || '')}
              placeholder="全部区域 (省-市-区)"
            />
          </div>

          {/* 7. 活动标签 (多选 + 搜索，动态取自活动标签页面) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              活动标签 (多选)
            </label>
            <MultiSelect
              options={activityTagOptions}
              value={selectedTags}
              onChange={setSelectedTags}
              placeholder="请选择活动标签"
              searchable={true}
            />
          </div>

          {/* 8. 结算账号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              结算账号
            </label>
            <input
              type="text"
              value={settlementAccountFilter}
              onChange={(e) => setSettlementAccountFilter(e.target.value)}
              placeholder="请输入银行结算卡号/账号..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono text-xs"
            />
          </div>

          {/* 9. 所属分行 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属分行
            </label>
            <input
              type="text"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              placeholder="如：中原银行郑州分行..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          {/* 10. 所属业务员账号 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属业务员账号
            </label>
            <input
              type="text"
              value={salespersonAccountFilter}
              onChange={(e) => setSalespersonAccountFilter(e.target.value)}
              placeholder="业务员账号..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 font-mono text-xs"
            />
          </div>

          {/* 11. 是否在职 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              是否在职
            </label>
            <select
              value={isEmployedFilter}
              onChange={(e) => setIsEmployedFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs cursor-pointer"
            >
              <option value="">全部</option>
              <option value="true">是</option>
              <option value="false">否</option>
            </select>
          </div>

          {/* 12. 所属团队 (多选 + 搜索) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属团队 (多选)
            </label>
            <MultiSelect
              options={TEAM_OPTIONS}
              value={selectedTeams}
              onChange={setSelectedTeams}
              placeholder="请选择所属团队"
              searchable={true}
            />
          </div>

          {/* 13. 所属营长 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              所属营长
            </label>
            <input
              type="text"
              value={commanderFilter}
              onChange={(e) => setCommanderFilter(e.target.value)}
              placeholder="营长姓名..."
              className="w-full px-3 py-1.5 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-xs"
            />
          </div>

          {/* 14. 提交时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              提交时间
            </label>
            <DateRangePicker
              startDate={submitTimeRange[0]}
              endDate={submitTimeRange[1]}
              onChange={(s, e) => setSubmitTimeRange([s, e])}
            />
          </div>

          {/* 15. 报名状态 (多选 + 搜索) */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              报名状态 (多选)
            </label>
            <MultiSelect
              options={STATUS_OPTIONS}
              value={selectedStatuses}
              onChange={setSelectedStatuses}
              placeholder="请选择报名状态"
              searchable={true}
            />
          </div>

          {/* 16. 报名更新时间 */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              报名更新时间
            </label>
            <DateRangePicker
              startDate={updateTimeRange[0]}
              endDate={updateTimeRange[1]}
              onChange={(s, e) => setUpdateTimeRange([s, e])}
            />
          </div>
        </div>

        {/* 筛选按钮操作栏 */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-zinc-800 text-xs">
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
      {/* 2. 列表上方操作栏（下载导入模板、报名结果导入、导出商户列表） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-slate-200/80 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
          <div className="w-2 h-2 rounded-full bg-primary-500"></div>
          <span>
            共找到{' '}
            <strong className="text-primary-600 dark:text-primary-400 font-mono">
              {filteredMerchants.length}
            </strong>{' '}
            条活动商户数据
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* 隐藏的 Excel 文件选择器 */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />

          {/* 隐藏的批量变更活动标签 Excel 选择器 */}
          <input
            type="file"
            ref={tagFileInputRef}
            onChange={handleTagFileUpload}
            accept=".xlsx,.xls,.csv"
            className="hidden"
          />

          {/* 下载导入模板按钮 */}
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet size={14} className="text-emerald-600" />
            下载导入模板
          </button>

          {/* 报名结果导入按钮 */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Upload size={14} />
            报名结果导入
          </button>

          {/* 批量变更活动标签按钮 */}
          <button
            type="button"
            onClick={() => setBatchTagModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 dark:bg-violet-950 dark:hover:bg-violet-900 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Sparkles size={14} />
            导入变更活动标签
          </button>

          {/* 批量变更活动按钮（选中后可用） */}
          <button
            type="button"
            onClick={() => { setNewActivity(''); setBatchActivityModalOpen(true); }}
            disabled={selectedIds.size === 0}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
              selectedIds.size === 0
                ? 'bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 border-slate-200 dark:border-zinc-700 cursor-not-allowed'
                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
            }`}
          >
            <Layers size={14} />
            批量变更活动{selectedIds.size > 0 ? `（${selectedIds.size}）` : ''}
          </button>

          {/* 导出商户列表 */}
          {hasButton('btn:bank-act:merchant:export') && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Download size={14} />
              导出商户列表
            </button>
          )}
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.4 数据列表（严格按用户指定的 22 列顺序与操作列展示） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 font-semibold border-b border-slate-200/80 dark:border-zinc-800">
              <tr>
                <th className="p-3 text-center w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={togglePage}
                    className="w-4 h-4 accent-primary-600 cursor-pointer"
                  />
                </th>
                <th className="p-3 text-center w-12 font-mono">序号</th>
                {/* 1 */}
                <th className="p-3">商户名称</th>
                {/* 2 */}
                <th className="p-3">所属通道</th>
                {/* 3 */}
                <th className="p-3 font-mono">三方商户号</th>
                {/* 4 */}
                <th className="p-3 font-mono">入网时间</th>
                {/* 5 */}
                <th className="p-3 text-center">商户状态</th>
                {/* 6 */}
                <th className="p-3">商户所属区域</th>
                {/* 7 */}
                <th className="p-3">活动标签</th>
                {/* 8 */}
                <th className="p-3">结算人姓名</th>
                {/* 9 */}
                <th className="p-3 font-mono">结算账号</th>
                {/* 10 */}
                <th className="p-3">所属分行</th>
                {/* 11 */}
                <th className="p-3">开户支行名称</th>
                {/* 12 */}
                <th className="p-3">所属业务员姓名</th>
                {/* 13 */}
                <th className="p-3 font-mono">所属业务员账号</th>
                {/* 14 */}
                <th className="p-3 text-center">是否在职</th>
                {/* 15 */}
                <th className="p-3">所属团队</th>
                {/* 16 */}
                <th className="p-3">所属营长</th>
                {/* 17 */}
                <th className="p-3">所属连长</th>
                {/* 18 */}
                <th className="p-3 font-mono">提交时间</th>
                {/* 19 */}
                <th className="p-3">操作人</th>
                {/* 20 */}
                <th className="p-3 text-center">报名状态</th>
                {/* 21 */}
                <th className="p-3">报名状态备注</th>
                {/* 22 */}
                <th className="p-3 font-mono">报名更新时间</th>
                {/* 操作列 1.7 */}
                <th className="p-3 text-center sticky right-0 bg-slate-50 dark:bg-zinc-800 shadow-l">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {paginatedMerchants.length > 0 ? (
                paginatedMerchants.map((m, idx) => {
                  // 1.7 状态为未报名、报名失败、推送失败时显示「去报名」，其余显示「取消报名」
                  const showApplyBtn =
                    m.registrationStatus === '未报名' ||
                    m.registrationStatus === '报名失败' ||
                    m.registrationStatus === '推送失败';

                  return (
                    <tr key={m.key} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30">
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(m.key)}
                          onChange={() => toggleOne(m.key)}
                          className="w-4 h-4 accent-primary-600 cursor-pointer"
                        />
                      </td>
                      <td className="p-3 text-center text-slate-400 font-mono">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </td>
                      {/* 1. 商户名称 */}
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        {formatFieldValue(PAGE_PATH, 'merchantName', m.merchantName)}
                      </td>
                      {/* 2. 所属通道 */}
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold text-[11px]">
                          {formatFieldValue(PAGE_PATH, 'channel', m.channel)}
                        </span>
                      </td>
                      {/* 3. 三方商户号 */}
                      <td className="p-3 font-mono text-slate-700 dark:text-zinc-300 font-semibold">
                        {formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', m.thirdPartyMerchantNo)}
                      </td>
                      {/* 4. 入网时间 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">{m.joinTime || '—'}</td>
                      {/* 5. 商户状态 */}
                      <td className="p-3 text-center">
                        {m.merchantStatus === 'normal' ? (
                          <span className="text-emerald-600 font-bold">正常</span>
                        ) : (
                          <span className="text-amber-600 font-semibold">异常/迁移</span>
                        )}
                      </td>
                      {/* 6. 商户所属区域 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {(m.merchantRegion || []).join('-')}
                      </td>
                      {/* 7. 活动标签 */}
                      <td className="p-3">
                        <span className="inline-block px-2 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300 border border-sky-200 dark:border-sky-800 font-medium text-[11px]">
                          {m.activityTag}
                        </span>
                      </td>
                      {/* 8. 结算人姓名 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'settlementPersonName', m.settlementPersonName)}
                      </td>
                      {/* 9. 结算账号 */}
                      <td className="p-3 font-mono font-semibold text-slate-700 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'settlementAccount', m.settlementAccount || m.settlementPersonCardNo)}
                      </td>
                      {/* 10. 所属分行 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'branch', m.branch)}
                      </td>
                      {/* 11. 开户支行名称 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'openingBranchName', m.openingBranchName || m.subBranch)}
                      </td>
                      {/* 12. 所属业务员姓名 */}
                      <td className="p-3 font-semibold text-slate-800 dark:text-zinc-200">
                        {formatFieldValue(PAGE_PATH, 'salesperson', m.salesperson)}
                      </td>
                      {/* 13. 所属业务员账号 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">
                        {formatFieldValue(PAGE_PATH, 'salespersonAccount', m.salespersonAccount || '—')}
                      </td>
                      {/* 14. 是否在职 */}
                      <td className="p-3 text-center">
                        {m.isEmployed ? (
                          <span className="text-emerald-600 font-bold">是</span>
                        ) : (
                          <span className="text-slate-400">否</span>
                        )}
                      </td>
                      {/* 15. 所属团队 */}
                      <td className="p-3 text-slate-700 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'team', m.team)}
                      </td>
                      {/* 16. 所属营长 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'battalionCommander', m.battalionCommander || '—')}
                      </td>
                      {/* 17. 所属连长 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">
                        {formatFieldValue(PAGE_PATH, 'companyCommander', m.companyCommander || '—')}
                      </td>
                      {/* 18. 提交时间 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">{m.submitTime}</td>
                      {/* 19. 操作人 */}
                      <td className="p-3 text-slate-600 dark:text-zinc-300">{m.operator || 'admin'}</td>
                      {/* 20. 报名状态 */}
                      <td className="p-3 text-center">{renderStatusBadge(m.registrationStatus)}</td>
                      {/* 21. 报名状态备注 */}
                      <td className="p-3 text-slate-500 text-[11px] max-w-xs truncate" title={m.registrationRemark}>
                        {m.registrationRemark || '—'}
                      </td>
                      {/* 22. 报名更新时间 */}
                      <td className="p-3 font-mono text-slate-500 text-[11px]">{m.updateTime || '—'}</td>

                      {/* 1.7 操作列: 查看、取消报名/去报名、更多（变更记录 / 终止活动） */}
                      <td className="p-3 text-center sticky right-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xs shadow-l">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* 查看 */}
                          <button
                            type="button"
                            onClick={() => setViewDetailModalItem(m)}
                            className="px-2 py-1 text-primary-600 hover:text-primary-700 hover:bg-primary-50 dark:hover:bg-primary-950/60 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            查看
                          </button>

                          {/* 取消报名 / 去报名 */}
                          {showApplyBtn ? (
                            <button
                              type="button"
                              onClick={() => openRegisterModal(m)}
                              className="px-2 py-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              去报名
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setCancelModalItem(m)}
                              className="px-2 py-1 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/60 rounded-md font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              取消报名
                            </button>
                          )}

                          {/* 更多：变更记录 / 终止活动 */}
                          <button
                            type="button"
                            data-portal-trigger="true"
                            onClick={(e) => {
                              setMenuAnchorEl(e.currentTarget);
                              setOpenMenuKey(openMenuKey === m.key ? null : m.key);
                            }}
                            className="px-2 py-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800 rounded-md font-semibold text-[11px] transition-colors cursor-pointer inline-flex items-center"
                          >
                            更多
                            <ChevronDown size={12} className="ml-0.5" />
                          </button>

                          {openMenuKey === m.key && menuAnchorEl && createPortal(
                            <div
                              data-portal-menu="true"
                              style={getMenuPortalStyle(menuAnchorEl)}
                              className="w-36 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl shadow-2xl z-[9999] py-1 text-center overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-zinc-800 animate-in fade-in zoom-in-95 duration-100"
                            >
                              <button
                                type="button"
                                onClick={() => { setOpenMenuKey(null); setHistoryModalItem(m); }}
                                className="w-full px-3 py-2 text-[11px] font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                              >
                                变更记录
                              </button>
                              <button
                                type="button"
                                disabled={m.registrationStatus === '活动已终止'}
                                title={m.registrationStatus === '活动已终止' ? '该商户活动已终止' : '将报名状态更新为活动已终止'}
                                onClick={() => {
                                  setOpenMenuKey(null);
                                  if (m.registrationStatus === '活动已终止') return;
                                  setTerminateModalItem(m);
                                }}
                                className="w-full px-3 py-2 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                              >
                                终止活动
                              </button>
                            </div>,
                            document.body,
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={25} className="p-12 text-center text-slate-400 italic">
                    暂无匹配的活动商户数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页器 */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredMerchants.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 导入预检 Preview 对比弹窗 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isImportPreviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-primary-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Excel 导入报名结果预检对比
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportPreviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            {importStats && (
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
                <div className="text-emerald-600 font-bold">
                  ✓ 成功匹配并提交审核: {importStats.updated} 条
                </div>
                <div className="text-rose-600 font-bold">
                  ✕ 未查找到匹配商户: {importStats.mismatched} 条
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3">三方商户号</th>
                    <th className="p-3">所属通道</th>
                    <th className="p-3">商户名称</th>
                    <th className="p-3 text-center">导入报名状态</th>
                    <th className="p-3">导入备注</th>
                    <th className="p-3">校验结果</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {importPreviewList.map((row) => (
                    <tr
                      key={row.key}
                      className={row.isMismatch ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''}
                    >
                      <td className="p-3 font-mono">{row.thirdPartyMerchantNo}</td>
                      <td className="p-3">{row.channel}</td>
                      <td className="p-3 font-semibold">{row.merchantName}</td>
                      <td className="p-3 text-center">{renderStatusBadge(row.registrationStatus)}</td>
                      <td className="p-3 text-slate-500">{row.registrationRemark}</td>
                      <td className="p-3">
                        {row.isMismatch ? (
                          <span className="text-rose-500 font-bold flex items-center gap-1">
                            <AlertCircle size={12} />
                            {row.mismatchReason}
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-bold flex items-center gap-1">
                            <CheckCircle size={12} />
                            已成功匹配并提交审核
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsImportPreviewModalOpen(false)}
                className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 批量终止活动弹窗（仅对报名成功的选中商户终止活动参与） */}
      {isBatchTerminateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <XCircle size={18} className="text-rose-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">批量终止活动</h3>
              </div>
              <button
                type="button"
                onClick={() => setBatchTerminateOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              已选中 <span className="font-bold text-slate-700 dark:text-zinc-200">{selectedMerchants.length}</span> 条商户记录，其中报名状态为「报名成功」的
              <span className="font-bold text-rose-600"> {terminateList.length} </span>条将终止其活动参与（状态置为「活动已终止」）；其余非报名成功记录不处理。
            </div>

            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3">商户名称</th>
                    <th className="p-3 font-mono">三方商户号</th>
                    <th className="p-3">报名状态</th>
                    <th className="p-3 text-center">本次操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {selectedMerchants.map((m) => {
                    const willTerminate = m.registrationStatus === '报名成功';
                    return (
                      <tr key={m.key}>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-100">{m.merchantName}</td>
                        <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">{m.thirdPartyMerchantNo}</td>
                        <td className="p-3">{renderStatusBadge(m.registrationStatus)}</td>
                        <td className="p-3 text-center">
                          {willTerminate ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-medium">终止活动</span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500 border border-slate-200 dark:border-zinc-700">不处理</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setBatchTerminateOpen(false)}
                className="px-5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={terminateList.length === 0}
                onClick={() => {
                  const count = batchTerminateActivity(Array.from(selectedIds), currentUserAccount);
                  showToast(`已批量终止 ${count} 条报名成功商户的活动`, 'success');
                  setSelectedIds(new Set());
                  setBatchTerminateOpen(false);
                }}
                className="px-5 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认终止{terminateList.length > 0 ? `（${terminateList.length}）` : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 批量变更活动标签弹窗（模板下载 + 上传） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isBatchTagModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-5xl w-full max-h-[92vh] overflow-auto text-xs">
            {/* 头部 */}
            <div className="px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">批量变更活动标签</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-600 text-xs font-medium border border-primary-100">活动标签</span>
              </div>
              <button
                type="button"
                onClick={() => setBatchTagModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1 text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="px-6 pb-2">
              {/* 使用范围（置顶） */}
              <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
                  <Info size={15} /> 使用范围
                </div>
                <p className="mt-1.5 text-slate-600 dark:text-zinc-400 leading-relaxed">
                  1）先下载「批量报名模板」，按列填写 <strong className="text-slate-700 dark:text-zinc-200">活动名称 / 活动编号 / 商户名称 / 三方商户号 / 所属通道 / 活动标签</strong>；
                  2）上传填写好的 Excel，系统将按「三方商户号 + 所属通道」匹配并更新活动标签。
                </p>
              </div>

              {/* 下载模板（无单独标题，紧贴使用范围） */}
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleDownloadTagTemplate}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 text-sm text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 active:bg-slate-100 transition-colors cursor-pointer"
                >
                  <FileSpreadsheet size={16} className="text-primary-600" />
                  下载报名模板
                </button>
              </div>

              {/* 步骤条 */}
              <div className="mt-5 mb-1 flex items-center">
                {(() => {
                  const tagStep = batchTagPreviewList.length > 0 ? 3 : 1;
                  return TAG_MODAL_STEPS.map((label, i) => {
                    const n = i + 1;
                    const active = n === tagStep;
                    const done = n < tagStep;
                    return (
                      <React.Fragment key={label}>
                        {i > 0 && <div className={`flex-1 h-0.5 mx-2 ${done || active ? 'bg-primary-500' : 'bg-slate-200 dark:bg-zinc-700'}`} />}
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${active || done ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'}`}>{n}</span>
                          <span className={`text-sm whitespace-nowrap ${active ? 'text-primary-600 font-semibold' : done ? 'text-slate-700 dark:text-zinc-300' : 'text-slate-400 dark:text-zinc-500'}`}>{label}</span>
                        </div>
                      </React.Fragment>
                    );
                  });
                })()}
              </div>
            </div>

            {/* 步骤内容 */}
            <div className="px-6 py-6 min-h-[280px] flex flex-col">
              {batchTagPreviewList.length === 0 ? (
                <div className="m-auto flex flex-col items-center justify-center py-6">
                  <div className="w-20 h-20 rounded-full bg-primary-50 dark:bg-primary-950/40 flex items-center justify-center mb-5">
                    <CloudUpload size={36} className="text-primary-500" />
                  </div>
                  <button
                    type="button"
                    onClick={handleTagSimulateImport}
                    className="px-8 py-2.5 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white rounded-full text-sm font-semibold shadow-md shadow-primary-600/20 transition-all cursor-pointer"
                  >
                    点击上传
                  </button>
                  <p className="mt-3 text-slate-400">点击后自动模拟演示数据进行导入预检（支持 .xlsx、.xls、.csv 格式表格文件）</p>
                </div>
              ) : (
                <>
                {batchTagStats && (
                  <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
                <div className="text-emerald-600 font-bold">
                  ✓ 成功匹配并提交审核: {batchTagStats.updated} 条
                </div>
                <div className="text-rose-600 font-bold">
                  ✕ 未查找到匹配商户: {batchTagStats.mismatched} 条
                </div>
              </div>
            )}

            {batchTagPreviewList.length > 0 && (() => {
              const successRows = batchTagPreviewList.filter((r) => !r.isMismatch);
              const failRows = batchTagPreviewList.filter((r) => r.isMismatch);
              return (
                <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1">
                  {renderTagPreviewSection('匹配成功', 'success', successRows, tagSuccessPage, setTagSuccessPage)}
                  {renderTagPreviewSection('匹配失败', 'fail', failRows, tagFailPage, setTagFailPage)}
                </div>
              );
            })()}
                </>
              )}
            </div>

            {/* 返回重新上传 */}
            {batchTagPreviewList.length > 0 && (
              <div className="px-6 pb-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => { setBatchTagPreviewList([]); setBatchTagStats(null); setTagSuccessPage(1); setTagFailPage(1); if (tagFileInputRef.current) tagFileInputRef.current.value = ''; }}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors cursor-pointer"
                >
                  ← 返回重新上传
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 px-6 pb-5">
              {batchTagPreviewList.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportTagPreview}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download size={14} className="text-emerald-600" />
                  导出明细
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  // 确认上传完成后：自动生成批量审核表（批量变更活动）
                  const updatedRows = batchTagPreviewList.filter((r) => !r.isMismatch);
                  if (updatedRows.length > 0) {
                    const activityDetails: BatchActivityChangeDetail[] = updatedRows.map((r) => {
                      const matched = merchants.find((m) => m.thirdPartyMerchantNo === r.thirdPartyMerchantNo);
                      return {
                        merchantName: r.merchantName,
                        thirdPartyMerchantNo: r.thirdPartyMerchantNo,
                        region: (matched?.merchantRegion || []).join(' / ') || '—',
                        oldActivity: r.oldTag,
                        newActivity: r.newTag,
                      };
                    });
                    const app: BatchAuditApplication = {
                      id: nextBatchAuditId(),
                      type: '批量变更活动',
                      count: updatedRows.length,
                      channel: updatedRows[0]?.channel || '—',
                      applicant: currentUserAccount || 'admin',
                      applyTime: formatNow(),
                      auditStatus: '待审核',
                      auditor: '—',
                      auditTime: '—',
                      details: [],
                      activityDetails,
                    };
                    useBatchAuditStore.getState().appendApplication(app);
                    showToast(`已自动生成批量审核表（批量变更活动 ${updatedRows.length} 户，待审核）`, 'success');
                  }
                  setBatchTagPreviewList([]);
                  setBatchTagStats(null);
                  setTagSuccessPage(1);
                  setTagFailPage(1);
                  setBatchTagModalOpen(false);
                }}
                className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                确认完成
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 批量变更活动弹窗（选中多条记录 → 统一变更活动） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {isBatchActivityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-4xl w-full p-6 space-y-4 text-xs max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Layers size={18} className="text-emerald-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">批量变更活动</h3>
              </div>
              <button
                type="button"
                onClick={() => setBatchActivityModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-slate-500 dark:text-zinc-400 leading-relaxed">
              已选中 <span className="font-bold text-emerald-600">{selectedMerchants.length}</span> 条商户记录，确认后生成「批量变更活动」审核申请（待审核）；
              <span className="text-amber-600 font-semibold">审核通过后</span>活动才会更新并为商户生成/更新活动记录。
            </div>

            {/* 新活动选择 */}
            <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-slate-100 dark:border-zinc-700/50">
              <span className="text-slate-600 dark:text-zinc-300 font-semibold shrink-0">新活动</span>
              <select
                value={newActivity}
                onChange={(e) => setNewActivity(e.target.value)}
                className="flex-1 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer"
              >
                <option value="">请选择新活动…</option>
                {activityOptions.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            {/* 明细表：商户名称 / 三方商户号 / 原活动 / 新活动 */}
            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 font-semibold border-b border-slate-200 dark:border-zinc-700">
                  <tr>
                    <th className="p-3">商户名称</th>
                    <th className="p-3 font-mono">三方商户号</th>
                    <th className="p-3">原活动</th>
                    <th className="p-3 text-center">新活动</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                  {selectedMerchants.map((m) => (
                    <tr key={m.key}>
                      <td className="p-3 font-semibold text-slate-800 dark:text-zinc-100">{m.merchantName}</td>
                      <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">{m.thirdPartyMerchantNo}</td>
                      <td className="p-3 text-slate-500 dark:text-zinc-400">{m.activityName || '—'}</td>
                      <td className="p-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-medium">
                          {newActivity || '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setBatchActivityModalOpen(false)}
                className="px-5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!newActivity}
                onClick={() => {
                  // 审核通过后生效：提交阶段仅生成批量审核记录，不修改活动商户数据
                  const count = selectedMerchants.length;
                  showToast(`已提交批量变更活动申请（${count} 户，待审核），审核通过后生效`, 'success');
                  // 生成一条「批量审核表」记录，供风控/运营审核
                  const activityDetails: BatchActivityChangeDetail[] = selectedMerchants.map((m) => ({
                    merchantName: m.merchantName,
                    thirdPartyMerchantNo: m.thirdPartyMerchantNo,
                    region: (m.merchantRegion || []).join(' / ') || '—',
                    oldActivity: m.activityName || '—',
                    newActivity,
                  }));
                  const app: BatchAuditApplication = {
                    id: nextBatchAuditId(),
                    type: '批量变更活动',
                    count,
                    channel: '—',
                    applicant: currentUserAccount || 'admin',
                    applyTime: formatNow(),
                    auditStatus: '待审核',
                    auditor: '—',
                    auditTime: '—',
                    details: [],
                    activityDetails,
                  };
                  useBatchAuditStore.getState().appendApplication(app);
                  setSelectedIds(new Set());
                  setBatchActivityModalOpen(false);
                }}
                className="px-5 py-1.5 bg-primary-500 hover:bg-primary-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-semibold shadow-xs cursor-pointer"
              >
                提交审核
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.8 截图 1: 查看商户详情弹窗 (media_1787229304691.png) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {viewDetailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">查看商户详情</h3>
              <button
                type="button"
                onClick={() => setViewDetailModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 pr-1">
              {/* 基础信息 */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-slate-600 dark:text-zinc-300 font-bold text-xs">
                  <span className="w-6 h-[1px] bg-slate-300 dark:bg-zinc-700"></span>
                  <span>基础信息</span>
                  <span className="flex-1 h-[1px] bg-slate-200 dark:bg-zinc-800"></span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      活动名称
                    </label>
                    <input
                      type="text"
                      disabled
                      value={viewDetailModalItem.activityName || '2023春季满减'}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      活动编号
                    </label>
                    <input
                      type="text"
                      disabled
                      value={viewDetailModalItem.activityNo || 'ACT_2023001'}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      商户名称
                    </label>
                    <input
                      type="text"
                      disabled
                      value={formatFieldValue(PAGE_PATH, 'merchantName', viewDetailModalItem.merchantName)}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      三方商户号
                    </label>
                    <input
                      type="text"
                      disabled
                      value={formatFieldValue(PAGE_PATH, 'thirdPartyMerchantNo', viewDetailModalItem.thirdPartyMerchantNo)}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      所属通道
                    </label>
                    <input
                      type="text"
                      disabled
                      value={viewDetailModalItem.channel}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      结算人名称
                    </label>
                    <input
                      type="text"
                      disabled
                      value={formatFieldValue(PAGE_PATH, 'settlementPersonName', viewDetailModalItem.settlementPersonName)}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      结算账号
                    </label>
                    <input
                      type="text"
                      disabled
                      value={formatFieldValue(PAGE_PATH, 'settlementAccount', viewDetailModalItem.settlementAccount || viewDetailModalItem.settlementPersonCardNo)}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      开户支行名称
                    </label>
                    <input
                      type="text"
                      disabled
                      value={viewDetailModalItem.openingBranchName || viewDetailModalItem.subBranch || viewDetailModalItem.branch}
                      className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                    />
                  </div>
                </div>
              </div>

              {/* 附加信息 */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-slate-600 dark:text-zinc-300 font-bold text-xs">
                  <span className="w-6 h-[1px] bg-slate-300 dark:bg-zinc-700"></span>
                  <span>附加信息</span>
                  <span className="flex-1 h-[1px] bg-slate-200 dark:bg-zinc-800"></span>
                </div>

                <div className="space-y-3">
                  {/* 银行客户经理姓名 */}
                  <div className="flex items-center gap-4">
                    <div className="w-1/2">
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行客户经理姓名
                      </label>
                      <input
                        type="text"
                        disabled
                        value={viewDetailModalItem.bankManagerName || '李经理'}
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1.5">
                        <div
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                            viewDetailModalItem.isBankManagerNameLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 银行经理工号 */}
                  <div className="flex items-center gap-4">
                    <div className="w-1/2">
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行经理工号
                      </label>
                      <input
                        type="text"
                        disabled
                        value={viewDetailModalItem.bankManagerId || 'B1001'}
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1.5">
                        <div
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                            viewDetailModalItem.isBankManagerIdLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 业务确认书 */}
                  <div className="flex items-center gap-4">
                    <div className="w-1/2">
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        业务确认书
                      </label>
                      <input
                        type="text"
                        disabled
                        value={viewDetailModalItem.businessConfirmation || '已确认'}
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1.5">
                        <div
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                            viewDetailModalItem.isBusinessConfirmationLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 银行业务确认书 */}
                  <div className="flex items-center gap-4">
                    <div className="w-1/2">
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行业务确认书
                      </label>
                      <input
                        type="text"
                        disabled
                        value={viewDetailModalItem.bankBusinessConfirmation || '已确认'}
                        className="w-full px-3 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 rounded-lg border border-slate-200 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1.5">
                        <div
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                            viewDetailModalItem.isBankBusinessConfirmationLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setViewDetailModalItem(null)}
                className="px-4 py-1.5 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-md font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => setViewDetailModalItem(null)}
                className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium shadow-xs cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.8 截图 2: 取消报名二次确认弹窗 (media_1787229315023.png) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {cancelModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
              <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-black">
                !
              </div>
              <span>提示</span>
            </div>

            <p className="text-slate-600 dark:text-zinc-300 pl-7 leading-relaxed">
              取消后商户报名状态将变成未报名，确定取消吗？
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalItem(null)}
                className="px-4 py-1.5 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-md font-medium cursor-pointer"
              >
                取 消
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium shadow-xs cursor-pointer"
              >
                确 定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 终止活动二次确认弹窗（操作列「更多」内） */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {terminateModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-sm w-full p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
              <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs font-black">
                !
              </div>
              <span>提示</span>
            </div>

            <p className="text-slate-600 dark:text-zinc-300 pl-7 leading-relaxed">
              终止后商户报名状态将更新为「活动已终止」，确定终止吗？
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setTerminateModalItem(null)}
                className="px-4 py-1.5 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-md font-medium cursor-pointer"
              >
                取 消
              </button>
              <button
                type="button"
                onClick={handleConfirmTerminate}
                className="px-5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md font-medium shadow-xs cursor-pointer"
              >
                确 定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.8 截图 3: 报名变更记录弹窗 (media_1787229323649.png) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {historyModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">报名变更记录</h3>
              <button
                type="button"
                onClick={() => setHistoryModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-slate-700 dark:text-zinc-300 font-bold border-b border-slate-100 dark:border-zinc-800">
                  <tr>
                    <th className="p-3 w-40">活动标签</th>
                    <th className="p-3 w-48 font-mono">变更时间</th>
                    <th className="p-3">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {histories.filter((h) => h.merchantKey === historyModalItem.key).length > 0 ? (
                    histories
                      .filter((h) => h.merchantKey === historyModalItem.key)
                      .map((h) => (
                        <tr key={h.id} className="hover:bg-slate-50/50">
                          <td className="p-3">
                            <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-blue-50 text-blue-600 border border-blue-200 dark:bg-blue-950 dark:text-blue-300 font-medium">
                              {h.activityTag || '新客立减'}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-slate-600 dark:text-zinc-300">
                            {h.changeTime}
                          </td>
                          <td className="p-3 text-slate-800 dark:text-zinc-200 font-medium">
                            {h.operation}
                          </td>
                        </tr>
                      ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-slate-400 italic">
                        暂无报名变更记录
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* 1.8 截图 4: 商户报名 / 去报名弹窗 (media_1787229334859.png) */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {registerModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-2xl w-full p-6 space-y-5 text-xs max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">商户报名</h3>
              <button
                type="button"
                onClick={() => setRegisterModalItem(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer p-1"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-5 pr-1">
              {/* 基础信息 */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-slate-600 dark:text-zinc-300 font-bold text-xs">
                  <span className="w-6 h-[1px] bg-slate-300 dark:bg-zinc-700"></span>
                  <span>基础信息</span>
                  <span className="flex-1 h-[1px] bg-slate-200 dark:bg-zinc-800"></span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      活动名称
                    </label>
                    <input
                      type="text"
                      value={registerForm.activityName}
                      onChange={(e) => setRegisterForm({ ...registerForm, activityName: e.target.value })}
                      placeholder="新客立减活动"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      活动编号
                    </label>
                    <input
                      type="text"
                      value={registerForm.activityNo}
                      onChange={(e) => setRegisterForm({ ...registerForm, activityNo: e.target.value })}
                      placeholder="ACT_2023002"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      商户名称
                    </label>
                    <input
                      type="text"
                      value={registerForm.merchantName}
                      onChange={(e) => setRegisterForm({ ...registerForm, merchantName: e.target.value })}
                      placeholder="美味餐厅"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      三方商户号
                    </label>
                    <input
                      type="text"
                      value={registerForm.thirdPartyMerchantNo}
                      onChange={(e) => setRegisterForm({ ...registerForm, thirdPartyMerchantNo: e.target.value })}
                      placeholder="TP_999002"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      所属通道
                    </label>
                    <input
                      type="text"
                      value={registerForm.channel}
                      onChange={(e) => setRegisterForm({ ...registerForm, channel: e.target.value })}
                      placeholder="leshua"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      结算人名称
                    </label>
                    <input
                      type="text"
                      value={registerForm.settlementPersonName}
                      onChange={(e) => setRegisterForm({ ...registerForm, settlementPersonName: e.target.value })}
                      placeholder="美味餐厅结算户"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      结算账号
                    </label>
                    <input
                      type="text"
                      value={registerForm.settlementAccount}
                      onChange={(e) => setRegisterForm({ ...registerForm, settlementAccount: e.target.value })}
                      placeholder="622202******2021"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                      开户支行名称
                    </label>
                    <input
                      type="text"
                      value={registerForm.openingBranchName}
                      onChange={(e) => setRegisterForm({ ...registerForm, openingBranchName: e.target.value })}
                      placeholder="工行杭州西湖支行"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>

              {/* 附加信息 */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-slate-600 dark:text-zinc-300 font-bold text-xs">
                  <span className="w-6 h-[1px] bg-slate-300 dark:bg-zinc-700"></span>
                  <span>附加信息</span>
                  <span className="flex-1 h-[1px] bg-slate-200 dark:bg-zinc-800"></span>
                </div>

                <div className="space-y-3">
                  {/* 银行客户经理姓名 */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行客户经理姓名
                      </label>
                      <input
                        type="text"
                        value={registerForm.bankManagerName}
                        onChange={(e) => setRegisterForm({ ...registerForm, bankManagerName: e.target.value })}
                        placeholder="王经理"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRegisterForm({
                              ...registerForm,
                              isBankManagerNameLinked: !registerForm.isBankManagerNameLinked,
                              bankManagerNameLinkField: !registerForm.isBankManagerNameLinked
                                ? registerForm.bankManagerNameLinkField || '多鑫经理姓名'
                                : '',
                            })
                          }
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                            registerForm.isBankManagerNameLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </button>
                      </div>
                    </div>
                    <div>
                      {registerForm.isBankManagerNameLinked && (
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                            <span className="text-rose-500 mr-0.5">*</span>关联字段名字
                          </label>
                          <input
                            type="text"
                            value={registerForm.bankManagerNameLinkField}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, bankManagerNameLinkField: e.target.value })
                            }
                            placeholder="多鑫经理姓名"
                            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 银行经理工号 */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行经理工号
                      </label>
                      <input
                        type="text"
                        value={registerForm.bankManagerId}
                        onChange={(e) => setRegisterForm({ ...registerForm, bankManagerId: e.target.value })}
                        placeholder="B1002"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRegisterForm({
                              ...registerForm,
                              isBankManagerIdLinked: !registerForm.isBankManagerIdLinked,
                              bankManagerIdLinkField: !registerForm.isBankManagerIdLinked
                                ? registerForm.bankManagerIdLinkField || '多鑫经理工号'
                                : '',
                            })
                          }
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                            registerForm.isBankManagerIdLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </button>
                      </div>
                    </div>
                    <div>
                      {registerForm.isBankManagerIdLinked && (
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                            <span className="text-rose-500 mr-0.5">*</span>关联字段名字
                          </label>
                          <input
                            type="text"
                            value={registerForm.bankManagerIdLinkField}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, bankManagerIdLinkField: e.target.value })
                            }
                            placeholder="多鑫经理工号"
                            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 业务确认书 */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        业务确认书
                      </label>
                      <input
                        type="text"
                        value={registerForm.businessConfirmation}
                        onChange={(e) => setRegisterForm({ ...registerForm, businessConfirmation: e.target.value })}
                        placeholder="待确认"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRegisterForm({
                              ...registerForm,
                              isBusinessConfirmationLinked: !registerForm.isBusinessConfirmationLinked,
                            })
                          }
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                            registerForm.isBusinessConfirmationLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </button>
                      </div>
                    </div>
                    <div>
                      {registerForm.isBusinessConfirmationLinked && (
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                            <span className="text-rose-500 mr-0.5">*</span>关联字段名字
                          </label>
                          <input
                            type="text"
                            value={registerForm.businessConfirmationLinkField}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, businessConfirmationLinkField: e.target.value })
                            }
                            placeholder="如：业务确认书编号"
                            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 银行业务确认书 */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        银行业务确认书
                      </label>
                      <input
                        type="text"
                        value={registerForm.bankBusinessConfirmation}
                        onChange={(e) =>
                          setRegisterForm({ ...registerForm, bankBusinessConfirmation: e.target.value })
                        }
                        placeholder="待确认"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 dark:text-zinc-400 mb-1 font-medium">
                        是否关联多鑫数据
                      </label>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRegisterForm({
                              ...registerForm,
                              isBankBusinessConfirmationLinked: !registerForm.isBankBusinessConfirmationLinked,
                            })
                          }
                          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                            registerForm.isBankBusinessConfirmationLinked
                              ? 'bg-blue-600 justify-end'
                              : 'bg-slate-300 dark:bg-zinc-700 justify-start'
                          }`}
                        >
                          <div className="bg-white w-4 h-4 rounded-full shadow-md transform"></div>
                        </button>
                      </div>
                    </div>
                    <div>
                      {registerForm.isBankBusinessConfirmationLinked && (
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 mb-1 font-medium">
                            <span className="text-rose-500 mr-0.5">*</span>关联字段名字
                          </label>
                          <input
                            type="text"
                            value={registerForm.bankBusinessConfirmationLinkField}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, bankBusinessConfirmationLinkField: e.target.value })
                            }
                            placeholder="如：银行核准备案号"
                            className="w-full px-3 py-2 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-primary-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRegisterModalItem(null)}
                className="px-4 py-1.5 border border-slate-300 dark:border-zinc-700 hover:bg-slate-100 text-slate-700 dark:text-zinc-300 rounded-md font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmRegister}
                className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium shadow-xs cursor-pointer"
              >
                报名
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
