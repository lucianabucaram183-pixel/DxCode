import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import type {
  RiskAuditStatus,
  RiskImportRecord,
  RiskMerchantRow,
  RiskRectifySubmitter,
  RiskSurveyHistoryItem,
} from '../types/riskMerchant';
import {
  RISK_NOTIFY_CONTENT,
  appendRiskMerchantRows,
  readRiskMerchantRows,
  resolveAuditStatusText,
  resolveSurveyTypeText,
  updateRiskMerchantRow,
  updateRiskMerchantRows,
} from '../utils/riskMerchantStorage';
import { formatNow } from '../utils/merchantStorage';
import { usePermission } from '../hooks/usePermission';

export type RiskToastType = 'success' | 'error' | 'info';

export interface RiskFilterState {
  aggregatedMerchantId: string;
  merchantName: string;
  /** 所属通道：全部或具体通道名称 */
  channel: string;
  /** 审核状态：空 = 全部 */
  auditStatus: '' | RiskAuditStatus;
}

export type RiskAuditDecision = 'pass' | 'reject';

export type RiskAuditModalState =
  | { kind: 'batch' }
  | { kind: 'third-party'; rowId: string }
  | null;

const DEFAULT_FILTERS: RiskFilterState = {
  aggregatedMerchantId: '',
  merchantName: '',
  channel: '全部',
  auditStatus: '',
};

/**
 * 业务规则过滤：
 * - 聚合商户号精确匹配（去首尾空格）；商户名称模糊匹配；所属通道精确匹配
 * - 审核状态精确匹配
 */
function applyFilters(list: RiskMerchantRow[], f: RiskFilterState): RiskMerchantRow[] {
  const idKeyword = f.aggregatedMerchantId.trim();
  const nameKeyword = f.merchantName.trim();
  return list.filter((row) => {
    if (idKeyword && row.aggregatedMerchantId !== idKeyword) return false;
    if (nameKeyword && !row.merchantName.includes(nameKeyword)) return false;
    if (f.channel !== '全部' && row.channel !== f.channel) return false;
    if (f.auditStatus && row.auditStatus !== f.auditStatus) return false;
    return true;
  });
}

function pushHistory(target: RiskMerchantRow, items: RiskSurveyHistoryItem[]): RiskSurveyHistoryItem[] {
  return [...(target.history || []), ...items];
}

export function useRiskMerchantListViewModel() {
  const { hasButton } = usePermission();
  /** 是否具备「调查单处理」提交权限 */
  const canHandle = hasButton('btn:merchant:risk-list:handle');

  const [rows, setRows] = useState<RiskMerchantRow[]>(() => readRiskMerchantRows());
  const [filters, setFilters] = useState<RiskFilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<RiskFilterState>(DEFAULT_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [toast, setToast] = useState<{ text: string; type: RiskToastType } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const showToast = useCallback((text: string, type: RiskToastType = 'success') => {
    setToast({ text, type });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);
  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  // 弹窗目标
  const [detailRow, setDetailRow] = useState<RiskMerchantRow | null>(null);
  const [materialsRow, setMaterialsRow] = useState<RiskMerchantRow | null>(null);
  const [abnormalRow, setAbnormalRow] = useState<RiskMerchantRow | null>(null);
  const [handleRow, setHandleRow] = useState<RiskMerchantRow | null>(null);
  const [auditModal, setAuditModal] = useState<RiskAuditModalState>(null);
  const [approveModal, setApproveModal] = useState<{ rowIds: string[] } | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const filtered = useMemo(() => applyFilters(rows, appliedFilters), [rows, appliedFilters]);
  const total = filtered.length;
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  /** 所属通道下拉项：根据当前数据动态生成（接口通道 + 导入通道） */
  const channelOptions = useMemo(() => {
    const channels = Array.from(new Set(rows.map((row) => row.channel).filter(Boolean)));
    return [{ value: '全部', label: '全部' }, ...channels.map((ch) => ({ value: ch, label: ch }))];
  }, [rows]);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedIds.has(row.id)),
    [rows, selectedIds],
  );

  // ===== 勾选 =====
  const toggleSelectRow = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectPage = useCallback(() => {
    const pageIds = pageRows.map((row) => row.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = pageIds.length > 0 && pageIds.every((id) => next.has(id));
      pageIds.forEach((id) => {
        if (allSelected) next.delete(id);
        else next.add(id);
      });
      return next;
    });
  }, [pageRows]);

  const clearSelection = useCallback(() => setSelectedIds(new Set()), []);

  const applyUpdates = useCallback((updates: { id: string; patch: Partial<RiskMerchantRow> }[]) => {
    if (updates.length === 0) return;
    updateRiskMerchantRows(updates);
    const map = new Map(updates.map((item) => [item.id, item.patch]));
    setRows((prev) => prev.map((row) => (map.has(row.id) ? { ...row, ...map.get(row.id) } : row)));
  }, []);

  // ===== 筛选 =====
  const handleSearch = useCallback(() => {
    const normalized: RiskFilterState = {
      ...filters,
      aggregatedMerchantId: filters.aggregatedMerchantId.trim(),
      merchantName: filters.merchantName.trim(),
    };
    setFilters(normalized);
    setAppliedFilters(normalized);
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [filters]);

  const handleReset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, []);

  // ===== 操作列 =====
  const openDetail = useCallback((row: RiskMerchantRow) => setDetailRow(row), []);
  const openAbnormal = useCallback((row: RiskMerchantRow) => setAbnormalRow(row), []);
  const openHandle = useCallback((row: RiskMerchantRow) => setHandleRow(row), []);

  /** 风控材料：fileUrl 全为空时直接提示且不打开弹窗 */
  const openMaterials = useCallback(
    (row: RiskMerchantRow) => {
      const hasFile = Boolean(row.fileUrl1 || row.fileUrl2 || row.fileUrl3);
      if (!hasFile) {
        showToast('该调查单暂无风控材料', 'info');
        return;
      }
      setMaterialsRow(row);
    },
    [showToast],
  );

  /** 提交整改：按提交方/通道流转审核状态 */
  const submitHandle = useCallback(
    (
      rowId: string,
      payload: { remark: string; materials: Record<string, string[]>; source: RiskRectifySubmitter },
    ) => {
      const target = rows.find((r) => r.id === rowId);
      if (!target) return false;
      if (target.surveyType === '2') {
        showToast('调查类型为通知的记录不可修改', 'error');
        return false;
      }
      if (target.auditStatus === '3' || target.auditStatus === '6') {
        showToast('该记录已完成审核，无法再次提交整改', 'error');
        return false;
      }
      if (!payload.remark.trim()) {
        showToast('请填写整改说明', 'error');
        return false;
      }
      const missing = ['needIdCard', 'needScene', 'needLicense', 'needTradeProof'].some((key) => {
        const flag = target[key as keyof RiskMerchantRow];
        const uploadKey = { needIdCard: 'idCard', needScene: 'scene', needLicense: 'license', needTradeProof: 'tradeProof' }[key] as string;
        return flag === '1' && (payload.materials[uploadKey] || []).length === 0;
      });
      if (missing) {
        showToast('请上传所有需提交的材料', 'error');
        return false;
      }
      const now = formatNow();
      const history: RiskSurveyHistoryItem[] = [
        ...(target.history || []),
        { time: now, operator: payload.source, action: '提交整改', content: payload.remark.trim() },
      ];

      let nextAudit: RiskAuditStatus = '7';
      if (payload.source === '管理后台') {
        // 管理后台提交的整改无需平台客服审核
        history.push({
          time: now,
          operator: '系统',
          action: '提交审核',
          content: '管理后台提交整改，无需平台客服审核，直接进入三方审核环节。',
        });
        nextAudit = '7';
      } else if (target.channel === '国通') {
        history.push({
          time: now,
          operator: '系统',
          action: '提交审核',
          content: '展业端/商户端已提交整改，等待平台客服审核。',
        });
        nextAudit = '2';
      } else {
        history.push({
          time: now,
          operator: '系统',
          action: '提交审核',
          content: '整改已提交，由客户经理导出整改内容线下提交三方审核。',
        });
        nextAudit = '7';
      }

      const patch: Partial<RiskMerchantRow> = {
        auditStatus: nextAudit,
        auditStatusDesc: '',
        approveTime: '',
        rectifyTime: now,
        rectifySubmitter: payload.source,
        rectifyContent: payload.remark.trim(),
        handleRemark: payload.remark.trim(),
        handleMaterials: payload.materials,
        history,
      };
      updateRiskMerchantRow(rowId, patch);
      setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, ...patch } : r)));
      showToast(
        payload.source === '管理后台'
          ? '提交成功，已直接进入待三方审核'
          : target.channel === '国通'
            ? '提交成功，等待平台客服审核'
            : '提交成功，请导出整改数据线下提交三方',
        'success',
      );
      return true;
    },
    [rows, showToast],
  );

  // ===== 批量审核 / 三方审核 =====
  const openBatchAudit = useCallback(() => {
    if (selectedRows.length === 0) {
      showToast('请先勾选需要审核的记录', 'error');
      return;
    }
    if (selectedRows.some((row) => row.channel !== '国通')) {
      showToast('非国通通道由客户经理导出整改内容线下提交三方，不支持平台审核', 'info');
      return;
    }
    const eligible = selectedRows.filter(
      (row) => row.surveyType !== '2' && row.auditStatus === '2',
    );
    if (eligible.length === 0) {
      showToast('所选记录中没有「已整改且待平台审核」的记录', 'error');
      return;
    }
    setAuditModal({ kind: 'batch' });
  }, [selectedRows, showToast]);

  const openThirdPartyAudit = useCallback(
    (row: RiskMerchantRow) => {
      if (row.surveyType === '2') {
        showToast('调查类型为通知的记录不可修改', 'error');
        return;
      }
      if (row.channel !== '国通') {
        showToast('非国通通道不支持三方线上审核，请线下提交后标记审核通过', 'info');
        return;
      }
      if (row.auditStatus !== '7') {
        showToast('仅「待三方审核」的国通记录可进行三方审核', 'info');
        return;
      }
      setAuditModal({ kind: 'third-party', rowId: row.id });
    },
    [showToast],
  );

  const submitAudit = useCallback(
    (decision: RiskAuditDecision, remark: string) => {
      if (!auditModal) return false;
      const trimmed = remark.trim();
      if (decision === 'reject' && !trimmed) {
        showToast('请填写驳回原因', 'error');
        return false;
      }
      const now = formatNow();

      if (auditModal.kind === 'batch') {
        const targets = rows.filter(
          (row) =>
            selectedIds.has(row.id) &&
            row.channel === '国通' &&
            row.surveyType !== '2' &&
            row.auditStatus === '2',
        );
        if (targets.length === 0) {
          showToast('所选记录中没有「已整改且待平台审核」的记录', 'error');
          return false;
        }
        const updates = targets.map((target) => {
          if (decision === 'pass') {
            const history = pushHistory(target, [
              {
                time: now,
                operator: '平台客服',
                action: '平台审核通过',
                content: `平台客服审核通过，已提交至国通侧。${trimmed ? `审核意见：${trimmed}` : ''}`,
              },
            ]);
            return {
              id: target.id,
              patch: {
                auditStatus: '7' as RiskAuditStatus,
                auditStatusDesc: '',
                history,
              },
            };
          }
          const history = pushHistory(target, [
            {
              time: now,
              operator: '平台客服',
              action: '平台审核驳回',
              content: trimmed,
            },
          ]);
          return {
            id: target.id,
            patch: {
              auditStatus: '4' as RiskAuditStatus,
              auditStatusDesc: '审核驳回',
              rejectReasons: [...(target.rejectReasons || []), trimmed],
              history,
            },
          };
        });
        applyUpdates(updates);
        setAuditModal(null);
        setSelectedIds(new Set());
        showToast(
          decision === 'pass'
            ? `批量审核通过 ${targets.length} 条，已提交至国通侧`
            : `批量审核驳回 ${targets.length} 条，已进入再次整改环节`,
          decision === 'pass' ? 'success' : 'info',
        );
        return true;
      }

      const target = rows.find((row) => row.id === auditModal.rowId);
      if (!target) return false;
      if (decision === 'pass') {
        const history = pushHistory(target, [
          {
            time: now,
            operator: '通道方（国通）',
            action: '三方审核通过',
            content: trimmed || '国通审核通过。',
          },
        ]);
        applyUpdates([
          {
            id: target.id,
            patch: {
              auditStatus: '3',
              auditStatusDesc: '',
              approveTime: now,
              history,
            },
          },
        ]);
        showToast('国通三方审核通过，已更新审核通过时间', 'success');
      } else {
        const history = pushHistory(target, [
          {
            time: now,
            operator: '通道方（国通）',
            action: '三方审核驳回',
            content: trimmed,
          },
        ]);
        applyUpdates([
          {
            id: target.id,
            patch: {
              auditStatus: '4',
              auditStatusDesc: '审核驳回',
              rejectReasons: [...(target.rejectReasons || []), trimmed],
              history,
            },
          },
        ]);
        showToast('国通三方审核驳回，已进入再次整改环节', 'info');
      }
      setAuditModal(null);
      return true;
    },
    [applyUpdates, auditModal, rows, selectedIds, showToast],
  );

  // ===== 标记审核通过（仅未审核通过且非国通通道） =====
  const openMarkApproved = useCallback(() => {
    if (selectedRows.length === 0) {
      showToast('请先勾选需要标记审核通过的记录', 'error');
      return;
    }
    const nonGt = selectedRows.filter((row) => row.channel !== '国通');
    if (nonGt.length === 0) {
      showToast('仅非国通通道的记录支持标记审核通过', 'error');
      return;
    }
    const eligible = nonGt.filter(
      (row) => row.surveyType !== '2' && !row.approveTime && row.auditStatus !== '3',
    );
    if (eligible.length === 0) {
      const allNotify = nonGt.every((row) => row.surveyType === '2');
      showToast(
        allNotify
          ? '调查类型为通知的记录不可修改'
          : '所选非国通通道记录均已审核通过，无需重复标记',
        allNotify ? 'error' : 'info',
      );
      return;
    }
    setApproveModal({ rowIds: eligible.map((row) => row.id) });
  }, [selectedRows, showToast]);

  const confirmMarkApproved = useCallback(
    (approveTime: string) => {
      if (!approveModal) return false;
      const time = approveTime.trim();
      if (!time) {
        showToast('请选择审核通过时间', 'error');
        return false;
      }
      const targets = rows.filter(
        (row) =>
          approveModal.rowIds.includes(row.id) &&
          row.channel !== '国通' &&
          row.surveyType !== '2' &&
          !row.approveTime &&
          row.auditStatus !== '3',
      );
      if (targets.length === 0) {
        setApproveModal(null);
        showToast('所选记录均已审核通过，无需重复标记', 'info');
        return false;
      }
      const now = formatNow();
      const updates = targets.map((target) => ({
        id: target.id,
        patch: {
          approveTime: time,
          auditStatus: '3' as RiskAuditStatus,
          auditStatusDesc: '',
          history: pushHistory(target, [
            {
              time: now,
              operator: '系统管理员',
              action: '标记审核通过',
              content: `线下整改材料已提交三方，审核通过时间：${time}`,
            },
          ]),
        },
      }));
      applyUpdates(updates);
      setApproveModal(null);
      setSelectedIds(new Set());
      showToast(
        `已标记 ${targets.length} 条记录审核通过，审核状态已更新为「三方审核通过」`,
        'success',
      );
      return true;
    },
    [applyUpdates, approveModal, rows, showToast],
  );

  /** 行内「更多」：标记 / 取消标记审核通过 */
  const toggleRowApproveMark = useCallback(
    (row: RiskMerchantRow) => {
      if (row.channel === '国通') {
        showToast('仅非国通通道的记录支持标记审核通过', 'info');
        return;
      }
      if (row.surveyType === '2') {
        showToast('调查类型为通知的记录不可修改', 'error');
        return;
      }
      if (row.approveTime || row.auditStatus === '3') {
        const now = formatNow();
        applyUpdates([
          {
            id: row.id,
            patch: {
              approveTime: '',
              auditStatus: '1' as RiskAuditStatus,
              auditStatusDesc: '',
              history: pushHistory(row, [
                {
                  time: now,
                  operator: '系统管理员',
                  action: '取消标记审核通过',
                  content: '已取消审核通过时间标记。',
                },
              ]),
            },
          },
        ]);
        showToast('已取消审核通过标记', 'success');
        return;
      }
      setApproveModal({ rowIds: [row.id] });
    },
    [applyUpdates, showToast],
  );

  // ===== 导入风控数据 =====
  const openImport = useCallback(() => setImportOpen(true), []);

  const importRecords = useCallback(
    (records: RiskImportRecord[]) => {
      if (records.length === 0) {
        showToast('没有可导入的数据', 'error');
        return;
      }
      if (records.some((rec) => !rec.aggregatedMerchantId.trim())) {
        showToast('聚合商户号不能为空', 'error');
        return;
      }
      if (records.some((rec) => !rec.channel || rec.channel === '—' || !rec.merchantName || rec.merchantName === '—')) {
        showToast('存在未匹配到商户信息的记录，请核对聚合商户号', 'error');
        return;
      }
      if (records.some((rec) => rec.channel === '国通' || rec.channel === '银盛')) {
        showToast('国通、银盛通道为接口对接数据，无需数据导入', 'error');
        return;
      }
      const now = formatNow();
      const batchSeed = Date.now().toString(36);
      const newRows: RiskMerchantRow[] = records.map((rec, index) => {
        const typeText = rec.surveyType.trim();
        const surveyType = typeText === '通知' || typeText === '2' ? '2' : '1';
        const issueTime = rec.issueTime.trim();
        return {
          id: `imp-${batchSeed}-${index + 1}`,
          dataSource: 'import',
          custId: rec.aggregatedMerchantId.trim(),
          aggregatedMerchantId: rec.aggregatedMerchantId.trim(),
          thirdPartyMerchantId: rec.thirdPartyMerchantId.trim() || '—',
          merchantName: rec.merchantName.trim() || '—',
          channel: rec.channel,
          surveyId: '',
          surveyType,
          surveyReason: rec.surveyReason.trim(),
          auditStatus: '1',
          auditStatusDesc: '',
          issueTime,
          expireTime: rec.expireTime.trim() || '—',
          approveTime: '',
          surveyDate: issueTime ? issueTime.slice(0, 10) : '',
          reasonDetail: '',
          needIdCard: '0',
          needScene: '0',
          needLicense: '0',
          needTradeProof: '0',
          flowNum: 0,
          history: [
            {
              time: now,
              operator: '系统',
              action: '发送整改通知',
              content: RISK_NOTIFY_CONTENT,
            },
          ],
        };
      });
      appendRiskMerchantRows(newRows);
      setRows((prev) => [...prev, ...newRows]);
      setImportOpen(false);
      setCurrentPage(1);
      showToast(
        `成功导入 ${newRows.length} 条风控数据，已向展业端（多鑫创联）和商户端（哆鑫宝）发送整改通知`,
        'success',
      );
    },
    [showToast],
  );

  // ===== 导出整改数据 =====
  const exportRectificationData = useCallback(() => {
    const targets = selectedRows.length > 0 ? selectedRows : filtered;
    if (targets.length === 0) {
      showToast('暂无数据可导出', 'info');
      return;
    }
    const data = targets.map((row) => ({
      '聚合商户号': row.aggregatedMerchantId,
      '所属通道': row.channel,
      '数据来源': row.dataSource === 'import' ? '数据导入' : '接口对接',
      '调查类型': resolveSurveyTypeText(row),
      '调查原因': row.surveyReason,
      '整改说明': row.rectifyContent || row.handleRemark || '',
      '整改提交方': row.rectifySubmitter || '',
      '整改提交时间': row.rectifyTime || '',
      '审核状态': resolveAuditStatusText(row),
      '下发时间': row.issueTime,
      '到期时间': row.expireTime,
      '审核通过时间': row.approveTime || '',
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '风控整改数据');
    XLSX.writeFile(workbook, `风控整改数据_${formatNow().slice(0, 10)}.xlsx`);
    showToast(`已导出 ${targets.length} 条整改数据`, 'success');
  }, [filtered, selectedRows, showToast]);

  return {
    // 权限
    canHandle,
    // 列表
    rows,
    pageRows,
    filtered,
    total,
    currentPage,
    pageSize,
    setCurrentPage,
    setPageSize,
    channelOptions,
    // 勾选
    selectedIds,
    selectedRows,
    toggleSelectRow,
    toggleSelectPage,
    clearSelection,
    // 筛选
    filters,
    setFilters,
    handleSearch,
    handleReset,
    // 弹窗
    detailRow, setDetailRow,
    materialsRow, setMaterialsRow,
    abnormalRow, setAbnormalRow,
    handleRow, setHandleRow,
    auditModal, setAuditModal,
    approveModal, setApproveModal,
    importOpen, setImportOpen,
    // 操作
    openDetail,
    openMaterials,
    openAbnormal,
    openHandle,
    submitHandle,
    openBatchAudit,
    openThirdPartyAudit,
    submitAudit,
    openMarkApproved,
    confirmMarkApproved,
    toggleRowApproveMark,
    openImport,
    importRecords,
    exportRectificationData,
    // 提示
    toast,
    showToast,
  };
}
