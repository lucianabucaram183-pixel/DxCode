import { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { useGtgyTransactionStore } from '../store/useGtgyTransactionStore';
import { MOCK_GTGY_TRANSACTIONS } from '../data/gtgyTransactionData';
import {
  GtgyTransactionItem,
  GtgyTransactionFilterParams,
  GtgySummaryMetrics,
  GtgyRegistrationStage,
} from '../types/gtgyTransaction';

export const INITIAL_FILTERS: GtgyTransactionFilterParams = {
  merchantInfo: '',
  merchantNatures: [],
  thirdPartyMerchantNo: '',
  deviceTypes: [],
  deviceSn: '',
  txnStatus: '全部',
  createDateStart: '',
  createDateEnd: '',
  completeDateStart: '',
  completeDateEnd: '',
  orderNo: '',
  thirdPartyOrderNo: '',
  channelOrderNo: '',
  consumerId: '',
  txnType: '全部',
  payMethods: [],
  payRoute: '全部',
  fundSources: [],
  registrationStatus: '全部',
  registrationStage: '全部',
};

export function useGtgyTransactionViewModel() {
  const [searchParams] = useSearchParams();
  const { transactions, updateOrderStatus } = useGtgyTransactionStore();

  // 兼容旧版持久化缓存：补全报名阶段与报名成功日期
  const normalizedTransactions = useMemo(() => {
    const fallbackSignUpMap = new Map<string, string>();
    MOCK_GTGY_TRANSACTIONS.forEach((m) => {
      if (m.signUpSuccessDate) {
        fallbackSignUpMap.set(m.aggregateMerchantNo, m.signUpSuccessDate);
      }
    });

    return transactions.map((item) => {
      if (item.registrationStage) {
        return item;
      }
      const signUpSuccessDate =
        item.signUpSuccessDate ?? fallbackSignUpMap.get(item.aggregateMerchantNo);
      const txnDate = item.createdAt.slice(0, 10);
      const registrationStage: GtgyRegistrationStage =
        item.registrationStatus === '已报名' &&
        signUpSuccessDate &&
        txnDate >= signUpSuccessDate
          ? '报名后'
          : '报名前';

      return {
        ...item,
        signUpSuccessDate,
        registrationStage,
      };
    });
  }, [transactions]);

  // 筛选状态
  const [filterParams, setFilterParams] = useState<GtgyTransactionFilterParams>(INITIAL_FILTERS);

  // 监听 URL 查询参数（从数据监控页或外部跳转时自动带出商户号，免除重复选择）
  useEffect(() => {
    const queryMerchant = searchParams.get('merchantInfo') || searchParams.get('merchantNo');
    if (queryMerchant) {
      setFilterParams((prev) => ({
        ...prev,
        merchantInfo: queryMerchant,
      }));
      setCurrentPage(1);
    }
  }, [searchParams]);

  // 筛选项展开/收起（默认收起，收起状态下显示前两行，展开显示全部）
  const [isFilterExpanded, setIsFilterExpanded] = useState<boolean>(false);

  // 分页状态（默认 20，可选 10、20、50、100、500）
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // 多选行状态
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 详情弹窗状态
  const [detailItem, setDetailItem] = useState<GtgyTransactionItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);

  // 操作提示消息 (Toast / Alert)
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  }, []);

  // 更新普通筛选项
  const updateFilter = useCallback(
    <K extends keyof GtgyTransactionFilterParams>(
      field: K,
      value: GtgyTransactionFilterParams[K]
    ) => {
      setFilterParams((prev) => ({ ...prev, [field]: value }));
      setCurrentPage(1);
    },
    []
  );

  // 重置筛选项
  const handleReset = useCallback(() => {
    setFilterParams(INITIAL_FILTERS);
    setCurrentPage(1);
    setSelectedIds([]);
  }, []);

  // 查询触发
  const handleSearch = useCallback(() => {
    setCurrentPage(1);
  }, []);

  // 切换展开/收起
  const toggleFilterExpanded = useCallback(() => {
    setIsFilterExpanded((prev) => !prev);
  }, []);

  // 过滤数据计算
  const filteredTransactions = useMemo(() => {
    return normalizedTransactions.filter((item) => {
      // 1. 商户信息（商户名称/经营名称/聚合商户号）
      if (filterParams.merchantInfo.trim()) {
        const kw = filterParams.merchantInfo.trim().toLowerCase();
        const matchName = item.merchantName.toLowerCase().includes(kw);
        const matchOp = item.operatingName.toLowerCase().includes(kw);
        const matchAgg = item.aggregateMerchantNo.toLowerCase().includes(kw);
        if (!matchName && !matchOp && !matchAgg) return false;
      }

      // 1.1 商户性质（多选）
      if (filterParams.merchantNatures && filterParams.merchantNatures.length > 0) {
        if (!filterParams.merchantNatures.includes(item.merchantNature)) return false;
      }

      // 2. 三方商户号
      if (filterParams.thirdPartyMerchantNo.trim()) {
        const kw = filterParams.thirdPartyMerchantNo.trim().toLowerCase();
        if (!item.thirdPartyMerchantNo.toLowerCase().includes(kw)) return false;
      }

      // 3. 设备类型（多选）
      if (filterParams.deviceTypes && filterParams.deviceTypes.length > 0) {
        if (!filterParams.deviceTypes.includes(item.deviceType)) return false;
      }

      // 4. 设备SN
      if (filterParams.deviceSn.trim()) {
        const kw = filterParams.deviceSn.trim().toLowerCase();
        if (!item.deviceSn.toLowerCase().includes(kw)) return false;
      }

      // 5. 交易状态
      if (filterParams.txnStatus !== '全部') {
        if (item.txnStatus !== filterParams.txnStatus) return false;
      }

      // 6. 交易创建时间
      if (filterParams.createDateStart) {
        const d = item.createdAt.slice(0, 10);
        if (d < filterParams.createDateStart) return false;
      }
      if (filterParams.createDateEnd) {
        const d = item.createdAt.slice(0, 10);
        if (d > filterParams.createDateEnd) return false;
      }

      // 7. 交易完成时间
      if (filterParams.completeDateStart && item.completedAt !== '—') {
        const d = item.completedAt.slice(0, 10);
        if (d < filterParams.completeDateStart) return false;
      }
      if (filterParams.completeDateEnd && item.completedAt !== '—') {
        const d = item.completedAt.slice(0, 10);
        if (d > filterParams.completeDateEnd) return false;
      }

      // 8. 订单号
      if (filterParams.orderNo.trim()) {
        const kw = filterParams.orderNo.trim().toLowerCase();
        if (!item.orderNo.toLowerCase().includes(kw)) return false;
      }

      // 9. 三方订单号
      if (filterParams.thirdPartyOrderNo.trim()) {
        const kw = filterParams.thirdPartyOrderNo.trim().toLowerCase();
        if (!item.thirdPartyOrderNo.toLowerCase().includes(kw)) return false;
      }

      // 10. 支付渠道订单号
      if (filterParams.channelOrderNo.trim()) {
        const kw = filterParams.channelOrderNo.trim().toLowerCase();
        if (!item.channelOrderNo.toLowerCase().includes(kw)) return false;
      }

      // 11. 消费者标识
      if (filterParams.consumerId.trim()) {
        const kw = filterParams.consumerId.trim().toLowerCase();
        if (!item.consumerId.toLowerCase().includes(kw)) return false;
      }

      // 12. 交易类型（消费/退款）
      if (filterParams.txnType !== '全部') {
        if (item.txnType !== filterParams.txnType) return false;
      }

      // 13. 交易方式（多选）
      if (filterParams.payMethods.length > 0) {
        if (!filterParams.payMethods.includes(item.payMethod)) return false;
      }

      // 14. 交易途径（主扫/被扫）
      if (filterParams.payRoute !== '全部') {
        if (item.payRoute !== filterParams.payRoute) return false;
      }

      // 15. 资金来源（多选）
      if (filterParams.fundSources.length > 0) {
        if (!filterParams.fundSources.includes(item.fundSource)) return false;
      }

      // 16. 是否报名（单选，默认全部）
      if (filterParams.registrationStatus && filterParams.registrationStatus !== '全部') {
        if (item.registrationStatus !== filterParams.registrationStatus) return false;
      }

      // 17. 报名阶段（单选，默认全部：报名前 / 报名后）
      if (filterParams.registrationStage && filterParams.registrationStage !== '全部') {
        if (item.registrationStage !== filterParams.registrationStage) return false;
      }

      return true;
    });
  }, [normalizedTransactions, filterParams]);

  // 汇总统计计算（与谷雨计划风控口径同源：仅报名后成功交易计入风控分子分母）
  const summaryMetrics: GtgySummaryMetrics = useMemo(() => {
    let totalAmount = 0;
    const totalCount = filteredTransactions.length;
    let successCount = 0;
    let successAmount = 0;
    let querySuccessCreditAmount = 0;
    let riskEligibleCount = 0;
    let riskEligibleAmount = 0;
    let creditAmount = 0;
    let refundCount = 0;
    let refundAmount = 0;

    filteredTransactions.forEach((item) => {
      totalAmount += item.amount;

      const isCreditCard =
        item.fundSource === '贷记卡' || item.fundSource === '信用卡分期';

      // 成功笔数与成功金额
      if (item.txnStatus === '支付成功') {
        successCount++;
        successAmount += item.amount;

        if (isCreditCard) {
          querySuccessCreditAmount += item.amount;
        }

        // 风控计入口径：仅「报名后」成功交易计入大盘与风控占比
        if (item.registrationStage === '报名后') {
          riskEligibleCount++;
          riskEligibleAmount += item.amount;
          if (isCreditCard) {
            creditAmount += item.amount;
          }
        }
      }

      // 退款统计（交易类型为退款）
      if (item.txnType === '退款') {
        refundCount++;
        refundAmount += item.amount;
      }
    });

    totalAmount = Number(totalAmount.toFixed(2));
    successAmount = Number(successAmount.toFixed(2));
    querySuccessCreditAmount = Number(querySuccessCreditAmount.toFixed(2));
    const querySuccessNonCreditAmount = Number(
      (successAmount - querySuccessCreditAmount).toFixed(2)
    );

    riskEligibleAmount = Number(riskEligibleAmount.toFixed(2));
    creditAmount = Number(creditAmount.toFixed(2));
    const nonCreditAmount = Number((riskEligibleAmount - creditAmount).toFixed(2));
    refundAmount = Number(refundAmount.toFixed(2));

    const creditRatio =
      riskEligibleAmount > 0
        ? Number(((creditAmount / riskEligibleAmount) * 100).toFixed(2))
        : 0;
    const nonCreditRatio =
      riskEligibleAmount > 0
        ? Number(((nonCreditAmount / riskEligibleAmount) * 100).toFixed(2))
        : 0;

    const querySuccessCreditRatio =
      successAmount > 0
        ? Number(((querySuccessCreditAmount / successAmount) * 100).toFixed(2))
        : 0;
    const querySuccessNonCreditRatio =
      successAmount > 0
        ? Number(((querySuccessNonCreditAmount / successAmount) * 100).toFixed(2))
        : 0;

    const isPreRegistrationOnly =
      filterParams.registrationStage === '报名前' ||
      (riskEligibleCount === 0 && successCount > 0);

    return {
      totalAmount,
      totalCount,
      successCount,
      successAmount,
      creditAmount,
      creditRatio,
      nonCreditAmount,
      nonCreditRatio,
      riskEligibleCount,
      riskEligibleAmount,
      querySuccessCreditAmount,
      querySuccessNonCreditAmount,
      querySuccessCreditRatio,
      querySuccessNonCreditRatio,
      isPreRegistrationOnly,
      refundCount,
      refundAmount,
    };
  }, [filteredTransactions, filterParams.registrationStage]);

  // 分页数据切片
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTransactions.slice(start, start + pageSize);
  }, [filteredTransactions, currentPage, pageSize]);

  // 全选/反选本页
  const isAllCurrentPageSelected = useMemo(() => {
    if (paginatedList.length === 0) return false;
    return paginatedList.every((item) => selectedIds.includes(item.id));
  }, [paginatedList, selectedIds]);

  const handleToggleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const pageIds = paginatedList.map((i) => i.id);
        setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
      } else {
        const pageIds = new Set(paginatedList.map((i) => i.id));
        setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
      }
    },
    [paginatedList]
  );

  const handleToggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  // 查看详情
  const openDetail = useCallback((item: GtgyTransactionItem) => {
    setDetailItem(item);
    setIsDetailOpen(true);
  }, []);

  const closeDetail = useCallback(() => {
    setIsDetailOpen(false);
    setDetailItem(null);
  }, []);

  // 更新订单状态
  const handleUpdateStatus = useCallback(
    (item: GtgyTransactionItem) => {
      if (item.txnStatus === '支付成功') {
        showToast(`订单 ${item.orderNo} 状态已是最新（支付成功）`);
        return;
      }
      // 模拟向上游渠道更新状态
      updateOrderStatus(item.id, '支付成功');
      showToast(`订单 ${item.orderNo} 渠道状态同步完成，已更新为：支付成功`);
    },
    [updateOrderStatus, showToast]
  );

  // 批量导出 Excel（完全对齐列表全部 22 项业务列）
  const handleExportExcel = useCallback(() => {
    const exportTargets =
      selectedIds.length > 0
        ? filteredTransactions.filter((item) => selectedIds.includes(item.id))
        : filteredTransactions;

    if (exportTargets.length === 0) {
      alert('当前没有可导出的交易明细数据');
      return;
    }

    const headers = [
      '商户名称',
      '经营名称',
      '商户性质',
      '是否报名',
      '报名阶段',
      '聚合商户号',
      '三方商户号',
      '交易来源',
      '设备类型',
      '设备SN',
      '交易状态',
      '交易创建时间',
      '交易完成时间',
      '交易金额(元)',
      '交易费率(%)',
      '手续费(元)',
      '订单号',
      '三方订单号',
      '支付渠道订单号',
      '消费者标识',
      '交易类型',
      '交易方式',
      '交易途径',
      '资金来源',
      '支付通道',
    ];

    const rows = exportTargets.map((item) => [
      item.merchantName,
      item.operatingName,
      item.merchantNature,
      item.registrationStatus,
      item.registrationStage,
      item.aggregateMerchantNo,
      item.thirdPartyMerchantNo,
      item.txnSource,
      item.deviceType,
      item.deviceSn,
      item.txnStatus,
      item.createdAt,
      item.completedAt,
      item.amount.toFixed(2),
      `${item.rate}%`,
      item.fee.toFixed(2),
      item.orderNo,
      item.thirdPartyOrderNo,
      item.channelOrderNo,
      item.consumerId,
      item.txnType,
      item.payMethod,
      item.payRoute,
      item.fundSource,
      item.channel,
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    worksheet['!cols'] = [
      { wch: 28 }, // 商户名称
      { wch: 28 }, // 经营名称
      { wch: 14 }, // 商户性质
      { wch: 12 }, // 是否报名
      { wch: 20 }, // 报名阶段
      { wch: 18 }, // 聚合商户号
      { wch: 18 }, // 三方商户号
      { wch: 14 }, // 交易来源
      { wch: 16 }, // 设备类型
      { wch: 18 }, // 设备SN
      { wch: 12 }, // 交易状态
      { wch: 20 }, // 交易创建时间
      { wch: 20 }, // 交易完成时间
      { wch: 14 }, // 交易金额
      { wch: 12 }, // 交易费率
      { wch: 12 }, // 手续费
      { wch: 24 }, // 订单号
      { wch: 24 }, // 三方订单号
      { wch: 24 }, // 支付渠道订单号
      { wch: 22 }, // 消费者标识
      { wch: 10 }, // 交易类型
      { wch: 12 }, // 交易方式
      { wch: 10 }, // 交易途径
      { wch: 14 }, // 资金来源
      { wch: 12 }, // 支付通道
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '国通-GY交易明细');

    const nowStr = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const fileName =
      selectedIds.length > 0
        ? `国通-GY交易明细_已勾选${exportTargets.length}条_${nowStr}.xlsx`
        : `国通-GY交易明细_${nowStr}.xlsx`;

    XLSX.writeFile(workbook, fileName);
  }, [selectedIds, filteredTransactions]);

  return {
    filterParams,
    updateFilter,
    handleReset,
    handleSearch,
    isFilterExpanded,
    toggleFilterExpanded,
    filteredTransactions,
    summaryMetrics,
    // 分页
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems: filteredTransactions.length,
    paginatedList,
    // 勾选与导出
    selectedIds,
    isAllCurrentPageSelected,
    handleToggleSelectAll,
    handleToggleSelectOne,
    handleExportExcel,
    // 详情与更新
    detailItem,
    isDetailOpen,
    openDetail,
    closeDetail,
    handleUpdateStatus,
    toastMessage,
  };
}
