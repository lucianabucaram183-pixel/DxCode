import { useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { getSalespersonAccount } from '../data/gtgyMonitorData';
import { useGtgyMonitorStore } from '../store/useGtgyMonitorStore';
import { useGuyueRiskRecordStore } from '../store/useGuyueRiskRecordStore';
import {
  GuyueRiskEventState,
  GuyueRiskRecordFilterParams,
  GuyueRiskRecordItem,
  GuyueRiskTimeType,
} from '../types/guyueRiskRecord';

export { GROUP_OPTIONS } from './useGuyueRiskMerchantViewModel';

/** 时间类型：与系统现有快捷时间类型保持一致（并排单选样式，支持多选） */
export const TIME_TYPE_OPTIONS: GuyueRiskTimeType[] = ['本日', '本周', '本月', '本年'];

export const OPERATOR_TYPE_OPTIONS = [
  { value: '全部', label: '全部操作源' },
  { value: '系统自动', label: '系统自动引擎' },
  { value: '人工操作人', label: '人工审核操作人' },
];

export const EVENT_STATE_OPTIONS = [
  { value: '全部', label: '全部事件状态' },
  { value: '风险预警', label: '风险预警' },
  { value: '风控触发', label: '风控触发' },
  { value: '升级处置', label: '升级处置' },
  { value: '风控解除', label: '风控解除' },
];

/** 标准事件状态归并规则：所有留痕统一收敛为四态 */
const EVENT_STATE_MAP: Record<string, GuyueRiskEventState> = {
  预警关注纳管: '风险预警',
  单笔容量预警: '风险预警',
  关闸二线全停: '升级处置',
  达标自动解除: '风控解除',
  单笔人工解除: '风控解除',
  批量人工解除: '风控解除',
  大盘回落恢复: '风控解除',
  超限自动处置: '风控触发',
  手动纳管商户: '风控触发',
  关闸一线停个人: '风控触发',
};

/** 标准事件状态样式（浅底徽标 + 圆点） */
export const EVENT_STATE_STYLES: Record<
  GuyueRiskEventState,
  { badge: string; dot: string }
> = {
  风险预警: {
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
    dot: 'bg-amber-500',
  },
  风控触发: {
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
    dot: 'bg-rose-500',
  },
  升级处置: {
    badge:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900/60',
    dot: 'bg-orange-500',
  },
  风控解除: {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
    dot: 'bg-emerald-500',
  },
};

/** 事件细项 → 标准事件状态 */
export function resolveEventState(subType: string): GuyueRiskEventState {
  return EVENT_STATE_MAP[subType] ?? '风控触发';
}

/** 标准化执行处置动作（与事件状态一一对应） */
export const STANDARD_ACTION_BY_STATE: Record<GuyueRiskEventState, string> = {
  风险预警: '预警提示业务员引导非贷记卡动销',
  风控触发: '限制贷记卡收款，保留非贷记卡',
  升级处置: '关停全部商户贷记卡收款',
  风控解除: '解除贷记卡限制，恢复全渠道正常收款',
};

export function resolveStandardAction(subType: string): string {
  return STANDARD_ACTION_BY_STATE[resolveEventState(subType)];
}

function formatDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 时间类型的起止日期（本日 / 本周 / 本月 / 本年） */
export function getTimeTypeRange(type: GuyueRiskTimeType): { start: string; end: string } {
  const today = new Date();
  const year = today.getFullYear();

  if (type === '本日') {
    const d = formatDate(today);
    return { start: d, end: d };
  }
  if (type === '本周') {
    const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - dayOfWeek + 1);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return { start: formatDate(monday), end: formatDate(sunday) };
  }
  if (type === '本月') {
    const first = new Date(year, today.getMonth(), 1);
    const last = new Date(year, today.getMonth() + 1, 0);
    return { start: formatDate(first), end: formatDate(last) };
  }
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

function createInitialFilters(): GuyueRiskRecordFilterParams {
  return {
    merchantInfo: '',
    timeTypes: [],
    operatorType: '全部',
    branchCompany: '',
    operationCenter: '',
    salespersonName: '',
    groupNames: [],
    eventState: '全部',
    dateStart: '',
    dateEnd: '',
  };
}

export function useGuyueRiskRecordViewModel() {
  const riskConfig = useGtgyMonitorStore((s) => s.riskConfig);
  const configVersion = useGtgyMonitorStore((s) => s.version);
  const { records, resetToInitial } = useGuyueRiskRecordStore();

  const [filters, setFilters] = useState<GuyueRiskRecordFilterParams>(createInitialFilters);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailTarget, setDetailTarget] = useState<GuyueRiskRecordItem | null>(null);

  const toggleFilterExpanded = useCallback(() => {
    setIsFilterExpanded((prev) => !prev);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof GuyueRiskRecordFilterParams>(key: K, value: GuyueRiskRecordFilterParams[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setCurrentPage(1);
    },
    []
  );

  /** 时间类型多选切换 */
  const toggleTimeType = useCallback((type: GuyueRiskTimeType) => {
    setFilters((prev) => ({
      ...prev,
      timeTypes: prev.timeTypes.includes(type)
        ? prev.timeTypes.filter((t) => t !== type)
        : [...prev.timeTypes, type],
    }));
    setCurrentPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(createInitialFilters());
    setCurrentPage(1);
  }, []);

  /** 补全业务员账号并计算标准事件状态 */
  const enrichedRecords = useMemo<GuyueRiskRecordItem[]>(() => {
    return records.map((r) => ({
      ...r,
      salespersonAccount: r.salespersonAccount || getSalespersonAccount(r.salespersonName),
    }));
  }, [records]);

  /** 合并汇总统计（顶部信息统一收敛到一行） */
  const summaryStats = useMemo(() => {
    let systemCount = 0;
    let manualCount = 0;
    let gateCount = 0;
    let capacityCount = 0;

    enrichedRecords.forEach((r) => {
      if (r.category === '容量预警触发') capacityCount += 1;
      if (r.category === '大盘关闸触发' || r.category === '大盘关闸恢复') gateCount += 1;
      if (r.operator.includes('系统')) systemCount += 1;
      else manualCount += 1;
    });

    return {
      totalCount: enrichedRecords.length,
      systemCount,
      manualCount,
      gateCount,
      capacityCount,
    };
  }, [enrichedRecords]);

  // 复合过滤结果（单户 + 大盘统一检索）
  const filteredRecords = useMemo(() => {
    const timeRanges = filters.timeTypes.map(getTimeTypeRange);

    return enrichedRecords.filter((item) => {
      // 关键字搜索
      if (filters.merchantInfo.trim()) {
        const kw = filters.merchantInfo.trim().toLowerCase();
        const match =
          item.merchantName.toLowerCase().includes(kw) ||
          item.operatingName.toLowerCase().includes(kw) ||
          item.aggregateMerchantNo.toLowerCase().includes(kw) ||
          item.thirdPartyMerchantNo.toLowerCase().includes(kw) ||
          item.recordNo.toLowerCase().includes(kw) ||
          (item.stopScope && item.stopScope.toLowerCase().includes(kw));
        if (!match) return false;
      }

      const itemDate = item.createdAt.slice(0, 10);

      // 时间类型（多选并集）
      if (timeRanges.length > 0) {
        const hitAny = timeRanges.some(
          (range) => itemDate >= range.start && itemDate <= range.end
        );
        if (!hitAny) return false;
      }

      // 自定义时间范围
      if (filters.dateStart && itemDate < filters.dateStart) return false;
      if (filters.dateEnd && itemDate > filters.dateEnd) return false;

      if (filters.operatorType === '系统自动') {
        if (!item.operator.includes('系统')) return false;
      } else if (filters.operatorType === '人工操作人') {
        if (item.operator.includes('系统')) return false;
      }

      if (filters.branchCompany.trim()) {
        const kw = filters.branchCompany.trim().toLowerCase();
        if (!item.branchCompany.toLowerCase().includes(kw)) return false;
      }
      if (filters.operationCenter.trim()) {
        const kw = filters.operationCenter.trim().toLowerCase();
        if (!item.operationCenter.toLowerCase().includes(kw)) return false;
      }
      if (filters.groupNames.length > 0) {
        if (!filters.groupNames.includes(item.groupName)) return false;
      }
      if (filters.salespersonName.trim()) {
        const kw = filters.salespersonName.trim().toLowerCase();
        const matchName = item.salespersonName.toLowerCase().includes(kw);
        const matchAccount = (item.salespersonAccount || '').toLowerCase().includes(kw);
        if (!matchName && !matchAccount) return false;
      }

      if (filters.eventState !== '全部' && resolveEventState(item.subType) !== filters.eventState) {
        return false;
      }

      return true;
    });
  }, [enrichedRecords, filters]);

  const totalItems = filteredRecords.length;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Excel 导出审计日志（统一宽表）
  const handleExportExcel = useCallback(() => {
    const rows = filteredRecords.map((item, idx) => ({
      序号: idx + 1,
      记录流水号: item.recordNo,
      发生时间: item.createdAt,
      记录范围: item.recordScope === 'overall' ? '大盘关闸与容量预警' : '单户风控与解除',
      事件状态: resolveEventState(item.subType),
      事件细项: item.subType,
      商户名称: item.merchantName,
      经营名称: item.operatingName,
      聚合商户号: item.aggregateMerchantNo,
      三方商户号: item.thirdPartyMerchantNo,
      商户性质: item.merchantNature,
      所属业务员: item.salespersonName,
      所属业务员账号: item.salespersonAccount || '-',
      所属分公司: item.branchCompany,
      所属运营中心: item.operationCenter,
      所属集团: item.groupName,
      流转前状态: item.beforeStatus,
      流转后状态: item.afterStatus,
      当时总额T_元: item.totalAmountSnapshot,
      当时贷记卡额C_元: item.creditAmountSnapshot,
      当时贷记卡占比: `${item.creditRatioSnapshot.toFixed(2)}%`,
      剩余容量D_元: item.capacityDSnapshot ?? '-',
      单笔触发额_元: item.singleTxnAmountSnapshot ?? '-',
      触发阈值线: `${item.triggeredThreshold}%`,
      执行动作: resolveStandardAction(item.subType),
      审批单号: item.approvalNo || '-',
      说明与原因: item.reason,
      操作人: item.operator,
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '风控操作留痕');

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    XLSX.writeFile(workbook, `谷雨计划_风控操作留痕_${dateStr}.xlsx`);
  }, [filteredRecords]);

  return {
    riskConfig,
    configVersion,
    records,
    summaryStats,
    filters,
    updateFilter,
    toggleTimeType,
    isFilterExpanded,
    toggleFilterExpanded,
    handleResetFilters,

    filteredRecords,
    paginatedRecords,
    totalItems,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,

    detailTarget,
    openDetailModal: (item: GuyueRiskRecordItem) => setDetailTarget(item),
    closeDetailModal: () => setDetailTarget(null),

    handleExportExcel,
    resetToInitial,
  };
}
