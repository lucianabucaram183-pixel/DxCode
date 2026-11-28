import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import M3Select from '../ui/M3Select';
import { MOCK_MONITOR_MERCHANTS } from '../../data/gtgyMonitorData';
import { useGtgyMonitorStore } from '../../store/useGtgyMonitorStore';
import { GtgyTopMerchantItem } from '../../types/gtgyMonitor';
import {
  AddRiskMerchantPayload,
  GUYUE_DISABLE_CREDIT_CHANNELS,
  GuyueRiskStatus,
} from '../../types/guyueRiskMerchant';

interface AddRiskMerchantModalProps {
  isOpen: boolean;
  existingAggregateNos: string[];
  onClose: () => void;
  onSubmit: (payloads: AddRiskMerchantPayload[]) => void;
}

export default function AddRiskMerchantModal({
  isOpen,
  existingAggregateNos,
  onClose,
  onSubmit,
}: AddRiskMerchantModalProps) {
  const riskConfig = useGtgyMonitorStore((s) => s.riskConfig);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [submittedKeyword, setSubmittedKeyword] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [riskStatus, setRiskStatus] = useState<GuyueRiskStatus>('处置中');
  const [remark, setRemark] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const existingSet = useMemo(() => new Set(existingAggregateNos), [existingAggregateNos]);

  const statusSelectOptions = useMemo(
    () => [
      { value: '处置中', label: `处置中（限制贷记卡收款）` },
      { value: '预警关注', label: `预警关注（提示业务员引导非贷记卡动销）` },
      { value: '正常', label: `正常（正常收款）` },
      { value: '已解除', label: `已解除（恢复全渠道正常收款）` },
    ],
    []
  );

  const matchedMerchants = useMemo(() => {
    if (!hasSearched || !submittedKeyword) return [];
    const kw = submittedKeyword.toLowerCase();
    return MOCK_MONITOR_MERCHANTS.filter(
      (m) =>
        m.merchantName.toLowerCase().includes(kw) ||
        m.operatingName.toLowerCase().includes(kw) ||
        m.aggregateMerchantNo.toLowerCase().includes(kw) ||
        m.thirdPartyMerchantNo.toLowerCase().includes(kw) ||
        (m.salespersonName || '').toLowerCase().includes(kw)
    ).slice(0, 40);
  }, [hasSearched, submittedKeyword]);

  const selectedMerchants = useMemo<GtgyTopMerchantItem[]>(() => {
    const idSet = new Set(selectedIds);
    return MOCK_MONITOR_MERCHANTS.filter(
      (m) => idSet.has(m.id) && !existingSet.has(m.aggregateMerchantNo)
    );
  }, [selectedIds, existingSet]);

  if (!isOpen) return null;

  const toggleSelect = (merchant: GtgyTopMerchantItem) => {
    if (existingSet.has(merchant.aggregateMerchantNo)) return;
    setFormError(null);
    setSelectedIds((prev) =>
      prev.includes(merchant.id)
        ? prev.filter((id) => id !== merchant.id)
        : [...prev, merchant.id]
    );
  };

  const getDefaultActionTaken = (status: GuyueRiskStatus): string => {
    if (status === '处置中') {
      return `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，非贷记卡永不自动限制`;
    }
    if (status === '预警关注') {
      return `预警关注（${riskConfig.merchantWarningRate}%~${riskConfig.merchantDisposalRate}%），提示业务员引导非贷记卡动销`;
    }
    if (status === '已解除') {
      return '人工审核解除贷记卡限制，恢复全渠道正常收款';
    }
    return '正常收款';
  };

  const handleSearch = () => {
    const kw = searchKeyword.trim();
    if (!kw) {
      setSearchError('请输入要查询的商户信息');
      setHasSearched(false);
      setSubmittedKeyword('');
      return;
    }
    if (/[\s,，、;；]+/.test(kw)) {
      setSearchError('仅支持单个查询，不支持多个查询');
      return;
    }
    setSearchError(null);
    setSubmittedKeyword(kw);
    setHasSearched(true);
  };

  const handleClose = () => {
    setFormError(null);
    setSearchError(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMerchants.length === 0) {
      setFormError('请至少选择 1 个未在风控表中的商户');
      return;
    }
    if (!remark.trim()) {
      setFormError('请填写原因说明');
      return;
    }

    const actionTaken = getDefaultActionTaken(riskStatus);
    const payloads: AddRiskMerchantPayload[] = selectedMerchants.map((m) => ({
      merchantName: m.merchantName,
      operatingName: m.operatingName,
      aggregateMerchantNo: m.aggregateMerchantNo,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo,
      merchantNature: m.merchantNature,
      salespersonName: m.salespersonName || '张明远',
      branchCompany: m.branchCompany || '河南分公司',
      operationCenter: m.operationCenter || '华中运营中心',
      groupName: m.groupName || '中原商贸集团',
      totalAmount: m.totalAmount,
      creditAmount: m.creditAmount,
      creditRatio: m.creditRatio,
      riskStatus,
      zfbDisablePayChannels:
        riskStatus === '处置中' ? GUYUE_DISABLE_CREDIT_CHANNELS : undefined,
      actionTaken,
      remark: remark.trim(),
    }));

    setSearchKeyword('');
    setSubmittedKeyword('');
    setHasSearched(false);
    setSearchError(null);
    setSelectedIds([]);
    setRemark('');
    setFormError(null);
    onSubmit(payloads);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150 text-xs select-none">
        {/* 顶部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <ShieldAlert size={17} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                手动添加风控商户
              </h3>
              <p className="text-[11px] text-slate-400">
                搜索并勾选商户自动带出近 7 天交易数据，统一设置风控状态与原因说明
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {formError && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300">
              <AlertTriangle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* ─── 区域一：搜索与多选商户 ─── */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-zinc-200">
                1. 搜索并选择商户（可多选）
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-500">
                  已选 <strong className="font-mono text-primary-600 dark:text-primary-400">{selectedMerchants.length}</strong> 户
                </span>
                {selectedMerchants.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 underline underline-offset-2 cursor-pointer"
                  >
                    清空
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="输入单个商户名称 / 经营名称 / 聚合商户号 / 三方商户号 / 业务员..."
                  value={searchKeyword}
                  onChange={(e) => {
                    setSearchKeyword(e.target.value);
                    if (searchError) setSearchError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearch();
                    }
                  }}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchKeyword('');
                      setSubmittedKeyword('');
                      setHasSearched(false);
                      setSearchError(null);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleSearch}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-xs transition-colors cursor-pointer text-xs shrink-0"
              >
                <Search size={13} />
                <span>查询</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={searchError ? 'text-rose-600 dark:text-rose-400 font-medium' : 'text-slate-400'}>
                {searchError || '提示：仅支持单个查询，不支持多个查询；点击「查询」后显示对应商户信息'}
              </span>
            </div>

            {hasSearched && (
              <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/80">
                {matchedMerchants.length === 0 ? (
                  <div className="py-6 text-center text-slate-400">未找到匹配的商户</div>
                ) : (
                  matchedMerchants.map((m) => {
                    const isExisting = existingSet.has(m.aggregateMerchantNo);
                    const isSelected = !isExisting && selectedIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        onClick={() => toggleSelect(m)}
                        className={`px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                          isExisting
                            ? 'bg-slate-50/60 dark:bg-zinc-800/30 opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'bg-primary-50/60 dark:bg-primary-950/30 cursor-pointer'
                            : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-[5px] inline-flex items-center justify-center border shrink-0 transition-colors ${
                              isExisting
                                ? 'bg-slate-100 border-slate-200 dark:bg-zinc-800 dark:border-zinc-700'
                                : isSelected
                                ? 'bg-primary-500 border-primary-500 text-white'
                                : 'bg-white dark:bg-zinc-900 border-slate-300 dark:border-zinc-600'
                            }`}
                          >
                            {isSelected && <Check size={11} strokeWidth={3} />}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-slate-900 dark:text-zinc-100 truncate">
                                {m.merchantName}
                              </span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-500 shrink-0">
                                {m.merchantNature}
                              </span>
                              {isExisting && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 shrink-0">
                                  已在风控表
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              {m.aggregateMerchantNo} · {m.salespersonName || '—'} · {m.branchCompany || '—'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 font-mono">
                          <div
                            className={`font-semibold ${
                              m.creditRatio >= riskConfig.merchantDisposalRate
                                ? 'text-rose-600 dark:text-rose-400'
                                : m.creditRatio >= riskConfig.merchantWarningRate
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-600 dark:text-zinc-300'
                            }`}
                          >
                            {m.creditRatio.toFixed(2)}%
                          </div>
                          <div className="text-[10px] text-slate-400">
                            ¥{m.totalAmount.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* ─── 区域二：自动带出选中商户的交易信息 ─── */}
          <div className="space-y-2">
            <span className="block font-semibold text-slate-800 dark:text-zinc-200">
              2. 已选商户近 7 天交易信息（自动带出）
            </span>
            {selectedMerchants.length === 0 ? (
              <div className="px-4 py-5 rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 text-center text-slate-400">
                请在上方勾选商户，系统将自动带出对应近 7 天交易总额、贷记卡金额与占比
              </div>
            ) : (
              <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50/80 dark:bg-zinc-800/60 text-slate-500 dark:text-zinc-400 border-b border-slate-200/80 dark:border-zinc-800">
                    <tr>
                      <th className="px-3 py-2 font-medium">商户名称 / 聚合号</th>
                      <th className="px-3 py-2 font-medium text-right">近7天交易总额(元)</th>
                      <th className="px-3 py-2 font-medium text-right">贷记卡额(元)</th>
                      <th className="px-3 py-2 font-medium text-right">贷记卡占比</th>
                      <th className="px-3 py-2 font-medium">业务员 / 分公司</th>
                      <th className="px-2 py-2 w-8 text-center" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                    {selectedMerchants.map((m) => (
                      <tr key={m.id} className="bg-white dark:bg-zinc-900">
                        <td className="px-3 py-2">
                          <div className="font-medium text-slate-800 dark:text-zinc-200">
                            {m.merchantName}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {m.aggregateMerchantNo}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                          {m.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600 dark:text-zinc-400">
                          {m.creditAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono font-semibold ${
                            m.creditRatio >= riskConfig.merchantDisposalRate
                              ? 'text-rose-600 dark:text-rose-400'
                              : m.creditRatio >= riskConfig.merchantWarningRate
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-600 dark:text-zinc-300'
                          }`}
                        >
                          {m.creditRatio.toFixed(2)}%
                        </td>
                        <td className="px-3 py-2 text-slate-600 dark:text-zinc-400">
                          {m.salespersonName || '—'} · {m.branchCompany || '—'}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSelect(m)}
                            title="移除"
                            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ─── 区域三：设置风控状态与原因说明 ─── */}
          <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-zinc-800">
            <span className="block font-semibold text-slate-800 dark:text-zinc-200">
              3. 设置风控状态与原因说明
            </span>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                风控状态 <span className="text-rose-500">*</span>
              </label>
              <M3Select
                options={statusSelectOptions}
                value={riskStatus}
                onChange={(val) => setRiskStatus(val as GuyueRiskStatus)}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                执行动作：{getDefaultActionTaken(riskStatus)}
              </p>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">
                原因说明 <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                placeholder="请输入手动纳管风控原因或处理说明（必填）..."
                value={remark}
                onChange={(e) => {
                  setRemark(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="w-full px-3 py-2 bg-slate-50/70 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-semibold shadow-sm transition-colors cursor-pointer text-xs"
            >
              确认添加{selectedMerchants.length > 0 ? ` (${selectedMerchants.length} 户)` : ''}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
