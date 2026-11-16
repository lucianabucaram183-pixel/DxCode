import React, { useEffect, useMemo, useState } from 'react';
import { X, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { hasInProgressChange, hasPendingSettlementApplication, appendSettlementApplication, appendStatusUpdateRecord, formatNow } from '../../utils/merchantStorage';
import M3Select from '../ui/M3Select';
import Pagination from '../ui/Pagination';
import { diagnoseD0Eligibility, getBatchTargetOptions, type SettlementType } from '../../data/d0SettlementRules';
import * as XLSX from 'xlsx';

interface Props {
  merchants: Merchant[];
  onClose: () => void;
  onSubmitted?: (updatedList: Merchant[]) => void;
}



interface BlockedRow {
  merchantName: string;
  aggregatedMerchantId: string;
  channel: string;
  currentType: string;
  reason: string;
  /** 原始商户对象（用于强制申请提交） */
  merchant: Merchant;
  /** 不满足的条件中是否含 90/30 平台条件（含则可发起强制申请） */
  forceable: boolean;
  /** 强制申请时记录的不满足平台条件 */
  platformBlocks: string[];
}

function exportBlocked(rows: BlockedRow[], targetType: string) {
  const headers = ['商户名称', '聚合商户号', '通道', '现结算周期', '变更后的结算周期', '不满足理由'];
  const data = rows.map((r) => [r.merchantName, r.aggregatedMerchantId, r.channel, r.currentType, targetType, r.reason]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...data]);
  ws['!cols'] = [{ wch: 24 }, { wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 48 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '不满足变更条件商户');
  XLSX.writeFile(wb, `不满足D0变更条件商户_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export default function BatchSettlementCycleModal({ merchants, onClose, onSubmitted }: Props) {
  const [target, setTarget] = useState<string>('D0');
  const [submitting, setSubmitting] = useState(false);

  /**
   * 已填写过申请理由的商户（key = merchantId）。
   * 即使取消申请也会保留，再次点击「申请」时可恢复显示。
   */
  const [forceApply, setForceApply] = useState<Record<string, string>>({});
  /**
   * 当前处于「申请中」状态的商户（key = merchantId）。
   * 取消申请后设为 false，但不删除已填写的理由。
   */
  const [forceApplyActive, setForceApplyActive] = useState<Record<string, boolean>>({});

  /** 「申请理由一键同步」的输入内容 */
  const [bulkReason, setBulkReason] = useState('');

  /** 一键申请：将全部「可发起强制申请」的商户批量置为申请中 */
  const handleApplyAll = () => {
    const ids = blocked.filter((r) => r.forceable).map((r) => r.merchant.id);
    if (ids.length === 0) return;
    setForceApplyActive((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { next[id] = true; });
      return next;
    });
    setForceApply((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { if (next[id] === undefined) next[id] = ''; });
      return next;
    });
  };

  /** 一键取消：将全部可申请商户批量取消申请（保留已填写的理由） */
  const handleCancelAll = () => {
    const ids = blocked.filter((r) => r.forceable).map((r) => r.merchant.id);
    if (ids.length === 0) return;
    setForceApplyActive((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { next[id] = false; });
      return next;
    });
  };

  /** 申请理由一键同步：激活全部可申请商户并填充同一理由 */
  const handleSyncReason = () => {
    const t = bulkReason.trim();
    if (t.length < 5) return;
    const ids = blocked.filter((r) => r.forceable).map((r) => r.merchant.id);
    if (ids.length === 0) return;
    setForceApplyActive((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { next[id] = true; });
      return next;
    });
    setForceApply((prev) => {
      const next = { ...prev };
      ids.forEach((id) => { next[id] = t; });
      return next;
    });
  };

  const channels = useMemo(() => [...new Set(merchants.map((m) => m.channel))], [merchants]);

  // 所选商户的「当前结算方式」（应保持一致，由调用方保证）
  const currentTypes = useMemo(
    () => [...new Set(merchants.map((m) => (m.settlementType as string) || 'T1'))],
    [merchants],
  );
  const currentTypeDisplay = currentTypes.length === 1 ? currentTypes[0] : currentTypes.join(' / ');

  // 可选目标周期：剔除「当前结算周期」（当前周期无需再变更），从选项中直接不展示
  const batchTargetOptions = useMemo(
    () => getBatchTargetOptions(channels, currentTypes.length === 1 ? currentTypes[0] : undefined),
    [channels, currentTypes],
  );

  // 国通通道开通 D0 需逐户人脸识别，不支持批量申请
  const isGuotongD0 = channels.includes('国通') && target === 'D0';
  /** 银盛通道变更结算周期需逐户商户签约，暂不支持批量操作（整批禁止） */
  const hasYinSheng = channels.includes('银盛');
  /** 所选商户中的银盛商户数量（用于提示文案） */
  const yinShengCount = merchants.filter((m) => m.channel === '银盛').length;
  /** 仅 D0 需要资格核验；非 D0 周期无需校验，直接变更（不展示不满足清单） */
  const isD0 = target === 'D0';

  // 不满足清单分页
  const [blockedPage, setBlockedPage] = useState(1);
  const [blockedPageSize, setBlockedPageSize] = useState(10);

  useEffect(() => {
    if (batchTargetOptions.length > 0 && !batchTargetOptions.includes(target as SettlementType)) {
      setTarget(batchTargetOptions[0]);
    }
  }, [batchTargetOptions, target]);

  // 逐个核验（含「是否存在正在进行的变更项目」与「是否重复申请」）
  // 非 D0 目标周期不做资格校验，所有商户均可直接变更
  const { eligible, blocked } = useMemo(() => {
    if (!isD0) {
      return { eligible: merchants, blocked: [] as BlockedRow[] };
    }
    const eligibleList: Merchant[] = [];
    const blockedList: BlockedRow[] = [];
    for (const m of merchants) {
      // 重复申请校验：已有未处理完成的结算周期变更申请时不可再次申请
      if (hasPendingSettlementApplication(m.id)) {
        blockedList.push({
          merchantName: m.merchantName,
          aggregatedMerchantId: m.id,
          channel: m.channel,
          currentType: (m.settlementType as string) || 'T1',
          reason: '该商户已申请过变更结算周期，请勿重复操作',
          merchant: m,
          forceable: false,
          platformBlocks: [],
        });
        continue;
      }
      const res = diagnoseD0Eligibility({ ...m, hasPendingChange: hasInProgressChange(m.id) });
      if (res.eligible) {
        eligibleList.push(m);
      } else {
        // 不满足的条件中含 90/30 平台条件时，可发起强制申请
        const forceableBlocks = res.blocks.filter((b) => b.forceable);
        blockedList.push({
          merchantName: m.merchantName,
          aggregatedMerchantId: m.id,
          channel: m.channel,
          currentType: (m.settlementType as string) || 'T1',
          reason: res.blocks.map((b) => b.reason).join('；'),
          merchant: m,
          forceable: forceableBlocks.length > 0,
          platformBlocks: forceableBlocks.map((b) => b.reason),
        });
      }
    }
    return { eligible: eligibleList, blocked: blockedList };
  }, [merchants, isD0]);

  // blocked 变化（或每页条数变化）时纠正当前页，避免停留在超范围页码
  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(blocked.length / blockedPageSize));
    if (blockedPage > maxPage) setBlockedPage(maxPage);
  }, [blocked.length, blockedPageSize, blockedPage]);

  const pagedBlocked = useMemo(
    () => blocked.slice((blockedPage - 1) * blockedPageSize, blockedPage * blockedPageSize),
    [blocked, blockedPage, blockedPageSize],
  );

  /** 已激活且填写有效申请原因（≥5 字）的强制申请商户（未激活的不提交变更） */
  const forceApplyReady = useMemo(
    () =>
      blocked.filter(
        (r) =>
          r.forceable &&
          forceApplyActive[r.merchant.id] &&
          (forceApply[r.merchant.id] || '').trim().length >= 5,
      ),
    [blocked, forceApply, forceApplyActive],
  );

  /** 底部按钮计数：满足条件的商户 + 已激活且填写理由的强制申请商户 */
  const submitCount = eligible.length + forceApplyReady.length;

  /** 全部可申请商户是否均处于「申请中」状态（决定表头按钮显示一键申请还是一键取消） */
  const allForceableActive = useMemo(() => {
    const ids = blocked.filter((r) => r.forceable).map((r) => r.merchant.id);
    return ids.length > 0 && ids.every((id) => forceApplyActive[id]);
  }, [blocked, forceApplyActive]);

  /** 是否存在处于「申请中」的可申请商户（决定表头「申请理由」输入框是否显示） */
  const anyForceActive = useMemo(
    () => blocked.some((r) => r.forceable && forceApplyActive[r.merchant.id]),
    [blocked, forceApplyActive],
  );

  const handleSubmitEligible = () => {
    // 国通开通 D0 需逐户人脸识别，禁止批量提交
    // 银盛变更结算周期需逐户商户签约，禁止批量提交
    if (isGuotongD0 || hasYinSheng) return;
    setSubmitting(true);
    const now = formatNow();
    const updated: Merchant[] = [];
    /**
     * 每个商户独立生成一条申请 + 一条变更记录（不合并展示）：
     * - 满足条件的「直接变更」商户：申请直接发送通道，同时在「商户资料变更记录表」生成一条「待三方审核中」记录；
     * - 强制申请商户：申请进入「商户资料变更审核表」等待平台审核，审核通过后再写入变更记录表。
     */
    const writeApplication = (m: Merchant, extra?: { applyKind: 'force'; platformBlocks: string[]; applyReason: string }) => {
      const appId = 'SA-' + Date.now() + '-' + m.id;
      appendSettlementApplication({
        id: appId,
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: (m as Merchant & { operatingName?: string }).operatingName,
        channel: m.channel,
        aggregatedMerchantId: m.id,
        merchantNature: (m as Merchant & { merchantNature?: string }).merchantNature,
        thirdPartyMerchantId: (m as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
        submitter: '系统管理员',
        source: '管理后台',
        fromType: (m.settlementType as string) || 'T1',
        toType: target,
        status: '审核中',
        applyTime: now,
        ...(extra || {}),
      });
      return appId;
    };
    // 直接变更：每户各写一条「商户资料变更记录」，状态「待三方审核中」
    for (const m of eligible) {
      const appId = writeApplication(m);
      appendStatusUpdateRecord({
        id: 'SR-' + Date.now() + '-' + m.id,
        appId,
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: (m as Merchant & { operatingName?: string }).operatingName,
        merchantNature: (m as Merchant & { merchantNature?: string }).merchantNature,
        thirdPartyMerchantId: (m as Merchant & { thirdPartyMerchantId?: string }).thirdPartyMerchantId,
        aggregatedMerchantId: m.id,
        channel: m.channel,
        source: '管理后台',
        operationType: '变更结算周期',
        optType: '变更结算周期',
        operator: '系统管理员',
        operationTime: now,
        recordTime: now,
        auditStatus: '待三方审核中',
        changes: [{ field: '结算周期', oldValue: (m.settlementType as string) || 'T1', newValue: target }],
      });
      updated.push(m);
    }
    // 强制申请：每户各写一条「平台审核」申请，进入商户资料变更审核表，不直接写变更记录表
    for (const row of forceApplyReady) {
      const m = row.merchant;
      writeApplication(m, {
        applyKind: 'force',
        platformBlocks: row.platformBlocks,
        applyReason: forceApply[m.id].trim(),
      });
      updated.push(m);
    }
    setSubmitting(false);
    // 广播事件，通知（KeepAlive 缓存的）商户资料变更审核 / 变更记录页同步最新数据
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    onSubmitted?.(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-[1120px] max-w-full border border-gray-100 animate-in zoom-in-95 duration-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-7 py-3.5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">批量变更结算周期</h3>
          <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="px-7 py-5 space-y-4 overflow-y-auto">
          {/* 上块：变更选择（紧凑两行） */}
          <div className="rounded-2xl px-5 py-4 bg-gray-50/70 border border-gray-100">
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">当前结算周期</span>
                <span className="px-3 py-1 rounded-lg bg-white border border-gray-200 text-gray-800 text-sm font-semibold tabular-nums">{currentTypeDisplay}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500 shrink-0">变更后的结算周期</span>
                <div className="w-36">
                  <M3Select
                    value={target}
                    onChange={(v) => setTarget(v as string)}
                    options={batchTargetOptions.map((t) => ({ value: t, label: t }))}
                    placeholder="请选择"
                    searchable={false}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 国通批量开通 D0 需逐户人脸识别：页面中间展示提示，不展示清单与统计 */}
          {isGuotongD0 && (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <AlertCircle className="w-6 h-6 text-amber-500" />
              <p className="text-sm font-medium text-amber-600">
                国通通道的商户开通D0时需要进行人脸识别，无法批量申请，请使用单户变更结算周期功能
              </p>
            </div>
          )}

          {/* 银盛通道变更结算周期需逐户商户签约：整批禁止批量提交 */}
          {hasYinSheng && (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-10 text-center">
              <AlertCircle className="w-6 h-6 text-amber-500" />
              <p className="text-sm font-medium text-amber-600">
                银盛通道变更结算周期需商户签约，暂不支持批量操作
              </p>
              <p className="text-xs text-gray-500">
                所选商户中有 {yinShengCount} 个银盛通道商户，请使用单户变更结算周期功能
              </p>
            </div>
          )}

          {/* 下块：不满足清单（仅 D0 变更且存在不满足商户时展示；国通 D0、银盛除外） */}
          {isD0 && !isGuotongD0 && !hasYinSheng && blocked.length > 0 && (
          <div className="rounded-2xl p-5 border border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-amber-700 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" /> 不满足变更条件的商户 ({blocked.length})
              </div>
              <button
                onClick={() => exportBlocked(blocked, target)}
                disabled={blocked.length === 0}
                className="inline-flex items-center px-4 py-2 rounded-full border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-all disabled:opacity-40"
              >
                导出
              </button>
            </div>
            {blocked.length === 0 ? (
              <div className="text-sm text-emerald-600 flex items-center gap-1 py-2">
                <CheckCircle2 className="w-4 h-4" /> 全部所选商户均满足变更条件
              </div>
            ) : (
              <div className="rounded-xl border border-gray-100 overflow-hidden">
                <div className="overflow-auto max-h-[320px]">
                  <table className="w-full text-sm table-fixed">
                    <colgroup>
                      <col className="w-[130px]" />
                      <col className="w-[100px]" />
                      <col className="w-[60px]" />
                      <col className="w-[80px]" />
                      <col className="w-[200px]" />
                      <col className="w-[80px]" />
                      <col className="w-[280px]" />
                    </colgroup>
                    <thead className="bg-gray-50 text-gray-500 sticky top-0 z-10">
                      <tr>
                        <th className="text-left px-4 py-2.5 font-medium whitespace-nowrap">商户名称</th>
                        <th className="text-left px-4 py-2.5 font-medium whitespace-nowrap">聚合商户号</th>
                        <th className="text-left px-4 py-2.5 font-medium whitespace-nowrap">通道</th>
                        <th className="text-center px-4 py-2.5 font-medium whitespace-nowrap">现结算周期</th>
                        <th className="text-left px-4 py-2.5 font-medium whitespace-nowrap">不满足的理由</th>
                        <th className="text-center px-4 py-2.5 font-medium">
                          {allForceableActive ? (
                            <button
                              onClick={handleCancelAll}
                              title="一键取消全部申请（已填写的理由会保留）"
                              className="inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-lg bg-gray-500 hover:bg-gray-600 text-white text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer"
                            >
                              一键取消
                            </button>
                          ) : (
                            <button
                              onClick={handleApplyAll}
                              disabled={blocked.length === 0}
                              title="一键为全部可申请商户发起申请"
                              className="inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97] cursor-pointer"
                            >
                              一键申请
                            </button>
                          )}
                        </th>
                        <th className="text-left px-4 py-2.5 font-medium">
                          {anyForceActive ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                value={bulkReason}
                                onChange={(e) => setBulkReason(e.target.value)}
                                placeholder="申请理由（至少 5 字）"
                                className="min-w-0 flex-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 bg-white outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition"
                              />
                              <button
                                onClick={handleSyncReason}
                                disabled={bulkReason.trim().length < 5 || blocked.length === 0}
                                title="将该理由同步到全部可申请商户"
                                className="inline-flex items-center shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97] cursor-pointer"
                              >
                                同步到全部
                              </button>
                            </div>
                          ) : (
                            <span className="font-normal text-gray-300">—</span>
                          )}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedBlocked.map((r, i) => {
                        const id = r.merchant.id;
                        const active = !!forceApplyActive[id];
                        // 仅当申请激活且申请原因填写有效（≥5 字）时，该行底色才填充绿色
                        const reasonFilled = active && (forceApply[id] || '').trim().length >= 5;
                        return (
                          <tr
                            key={i}
                            className={`border-t border-gray-100 align-top ${reasonFilled ? 'bg-emerald-50' : ''}`}
                          >
                            <td className="px-4 py-3 text-gray-800" title={r.merchantName}>
                              <div className="line-clamp-1">{r.merchantName}</div>
                            </td>
                            <td className="px-4 py-3 text-gray-600 font-mono text-xs whitespace-nowrap tabular-nums">{r.aggregatedMerchantId}</td>
                            <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{r.channel}</td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-block px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-semibold tabular-nums">{r.currentType}</span>
                            </td>
                            <td className="px-4 py-3 text-amber-700 leading-relaxed">
                              <div>{r.reason}</div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {r.forceable ? (
                                <button
                                  onClick={() => {
                                    if (active) {
                                      setForceApplyActive((prev) => ({ ...prev, [id]: false }));
                                    } else {
                                      setForceApplyActive((prev) => ({ ...prev, [id]: true }));
                                      setForceApply((prev) => ({ ...prev, [id]: prev[id] ?? '' }));
                                    }
                                  }}
                                  className={`inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition-all active:scale-[0.97] cursor-pointer ${
                                    active
                                      ? 'bg-gray-500 hover:bg-gray-600'
                                      : 'bg-amber-600 hover:bg-amber-700'
                                  }`}
                                >
                                  {active ? '取消申请' : '申请'}
                                </button>
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {active ? (
                                <input
                                  value={forceApply[id] || ''}
                                  onChange={(e) =>
                                    setForceApply((prev) => ({ ...prev, [id]: e.target.value }))
                                  }
                                  placeholder="请填写申请原因（至少 5 字）"
                                  className="w-full px-2.5 py-1.5 border border-emerald-300 rounded-lg text-xs text-gray-700 bg-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition"
                                />
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  totalItems={blocked.length}
                  pageSize={blockedPageSize}
                  currentPage={blockedPage}
                  onPageChange={setBlockedPage}
                  onPageSizeChange={(size) => {
                    setBlockedPageSize(size);
                    setBlockedPage(1);
                  }}
                />
              </div>
            )}
          </div>
          )}
        </div>

        {/* 底部提交区 */}
        <div className="px-7 py-4 border-t border-gray-100 flex items-center justify-end gap-4 bg-white">
          {!isGuotongD0 && !hasYinSheng && (
            <p className="text-xs text-gray-500">
              包含了
              <span className="mx-1 font-semibold text-gray-700">{eligible.length}</span>
              个可以直接变更的商户，包含了
              <span className="mx-1 font-semibold text-gray-700">{forceApplyReady.length}</span>
              个需要申请通过审核的商户。
            </p>
          )}
          <button
            onClick={handleSubmitEligible}
            disabled={submitting || submitCount === 0 || isGuotongD0 || hasYinSheng}
            className="px-6 py-2 rounded-full bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {submitting ? '发送中…' : isGuotongD0 || hasYinSheng ? '确定' : `确定 (${submitCount})`}
          </button>
        </div>
      </div>
    </div>
  );
}
