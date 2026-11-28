import React from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Clock,
  User,
  Building2,
  FileCheck2,
  SlidersHorizontal,
  Gauge,
} from 'lucide-react';
import { useGtgyMonitorStore } from '../../store/useGtgyMonitorStore';
import { GuyueRiskRecordItem } from '../../types/guyueRiskRecord';
import { resolveStandardAction } from '../../viewmodels/useGuyueRiskRecordViewModel';

interface GuyueRiskRecordDetailModalProps {
  isOpen: boolean;
  record: GuyueRiskRecordItem | null;
  onClose: () => void;
}

export default function GuyueRiskRecordDetailModal({
  isOpen,
  record,
  onClose,
}: GuyueRiskRecordDetailModalProps) {
  const riskConfig = useGtgyMonitorStore((s) => s.riskConfig);

  if (!isOpen || !record) return null;

  const isOverall = record.recordScope === 'overall';
  const isRiskCategory =
    record.category === '系统自动风控' ||
    record.category === '人工手动风控' ||
    record.category === '大盘关闸触发' ||
    record.category === '容量预警触发';

  const disposalThreshold = isOverall
    ? riskConfig.overallPersonalStopRate
    : riskConfig.merchantDisposalRate;
  const warningThreshold = isOverall
    ? riskConfig.overallWarningRate
    : riskConfig.merchantWarningRate;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部标题栏 */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isRiskCategory
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                  : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
              }`}
            >
              {isOverall ? (
                <Gauge size={18} />
              ) : isRiskCategory ? (
                <ShieldAlert size={18} />
              ) : (
                <ShieldCheck size={18} />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  {isOverall ? '大盘关闸与容量预警留痕' : '单户风控操作留痕档案'}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                    record.category === '系统自动风控' || record.category === '大盘关闸触发'
                      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                      : record.category === '系统自动解除' || record.category === '大盘关闸恢复'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : record.category === '人工手动风控' || record.category === '容量预警触发'
                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300'
                  }`}
                >
                  {record.category} · {record.subType}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">
                流水编号: {record.recordNo}
                {isOverall && ` · 通道: ${record.channelCode || '国通-GY'}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 内容滚动区 */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* 1. 状态变更轨迹卡片 */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/80 dark:border-zinc-700/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <span className="text-[11px] text-slate-400 block mb-0.5">流转前状态</span>
                <span className="font-semibold text-slate-700 dark:text-zinc-200 px-2 py-0.5 rounded-lg bg-white dark:bg-zinc-700 border border-slate-200 dark:border-zinc-600">
                  {record.beforeStatus}
                </span>
              </div>
              <ArrowRight size={16} className="text-slate-400 mt-3" />
              <div>
                <span className="text-[11px] text-slate-400 block mb-0.5">流转后状态</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded-lg border ${
                    record.afterStatus === '已解除' || record.afterStatus === '大盘恢复'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : record.afterStatus === '处置中' ||
                        record.afterStatus === '关闸一线' ||
                        record.afterStatus === '关闸二线'
                      ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300'
                      : 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {record.afterStatus}
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-400 block mb-0.5">触发时间</span>
              <span className="font-mono text-slate-700 dark:text-zinc-200 flex items-center justify-end gap-1">
                <Clock size={12} className="text-slate-400" />
                {record.createdAt}
              </span>
            </div>
          </div>

          {/* 2. 主体或大盘管控范围 */}
          {isOverall ? (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2.5">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-xs">
                <Gauge size={14} className="text-primary-500" />
                大盘管控范围与恢复信息
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block">所属通道:</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {record.channelCode || '国通-GY'}（已报名成功商户近 7 天滚动）
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">恢复时间 / 状态:</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {record.recoveredAt || '持续管控中'}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400 block">停收 / 预警范围:</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {record.stopScope || '—'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-3">
              <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-xs">
                <Building2 size={14} className="text-primary-500" />
                商户主体与组织归属
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-400 block">商户全称:</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {record.merchantName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">经营名称:</span>
                  <span className="text-slate-700 dark:text-zinc-300">{record.operatingName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">聚合商户号:</span>
                  <span className="font-mono text-slate-700 dark:text-zinc-300">
                    {record.aggregateMerchantNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">三方商户号:</span>
                  <span className="font-mono text-slate-700 dark:text-zinc-300">
                    {record.thirdPartyMerchantNo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">商户性质:</span>
                  <span className="font-medium text-slate-700 dark:text-zinc-300">
                    {record.merchantNature}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">所属业务员:</span>
                  <span className="text-slate-700 dark:text-zinc-300">{record.salespersonName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">所属分公司:</span>
                  <span className="text-slate-700 dark:text-zinc-300">{record.branchCompany}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">所属运营中心:</span>
                  <span className="text-slate-700 dark:text-zinc-300">{record.operationCenter}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">所属集团:</span>
                  <span className="text-slate-700 dark:text-zinc-300">{record.groupName}</span>
                </div>
              </div>
            </div>
          )}

          {/* 3. 触发当时指标快照 */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-xs">
              <SlidersHorizontal size={14} className="text-primary-500" />
              {isOverall ? '当时大盘 T / C / D 数据快照' : '触发当时业务数据快照'}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-zinc-800/40 p-3 rounded-xl text-center">
              <div>
                <span className="text-slate-400 block text-[11px]">
                  {isOverall ? '大盘近7天总额 T' : '近7天交易总额'}
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-zinc-200 text-sm">
                  ¥{(record.totalAmountSnapshot ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">
                  {isOverall ? '贷记卡金额 C' : '贷记卡金额'}
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-zinc-200 text-sm">
                  ¥{(record.creditAmountSnapshot ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">当时贷记卡占比</span>
                <span
                  className={`font-mono font-bold text-sm ${
                    record.creditRatioSnapshot >= disposalThreshold
                      ? 'text-rose-600 dark:text-rose-400'
                      : record.creditRatioSnapshot >= warningThreshold
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {record.creditRatioSnapshot.toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">
                  {isOverall && record.capacityDSnapshot !== undefined
                    ? '剩余容量 D 快照'
                    : '触发判定阈值'}
                </span>
                <span className="font-mono font-semibold text-slate-700 dark:text-zinc-300 text-sm">
                  {isOverall && record.capacityDSnapshot !== undefined
                    ? `¥${record.capacityDSnapshot.toLocaleString()}`
                    : `${record.triggeredThreshold}%`}
                </span>
              </div>
            </div>

            {isOverall && record.singleTxnAmountSnapshot !== undefined && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-[11px] text-amber-800 dark:text-amber-300">
                <span>
                  单笔贷记卡金额：
                  <strong className="font-mono">
                    ¥{record.singleTxnAmountSnapshot.toLocaleString()}
                  </strong>
                </span>
                <span>
                  容量预警线 (D×{record.capacityAlertRatioSnapshot ?? riskConfig.capacityAlertRatio}%)：
                  <strong className="font-mono">
                    ¥
                    {(
                      ((record.capacityDSnapshot ?? 0) *
                        (record.capacityAlertRatioSnapshot ?? riskConfig.capacityAlertRatio)) /
                      100
                    ).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* 4. 执行动作与说明 */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2.5">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-xs">
              <FileCheck2 size={14} className="text-primary-500" />
              执行动作与依据说明
            </h4>

            <div>
              <span className="text-slate-400 block mb-0.5">执行处置/恢复动作:</span>
              <p className="font-semibold text-slate-800 dark:text-zinc-200 bg-slate-50 dark:bg-zinc-800/60 p-2 rounded-lg">
                {resolveStandardAction(record.subType)}
              </p>
            </div>

            {record.zfbDisablePayChannels && (
              <div>
                <span className="text-slate-400 block mb-0.5">上送禁用渠道参数:</span>
                <code className="inline-block px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-mono text-[11px]">
                  zfbDisablePayChannels = {record.zfbDisablePayChannels}
                </code>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-slate-400 block mb-0.5">依据分类:</span>
                <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-medium">
                  {record.basisCategory}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">审批批次 / 凭证单号:</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300">
                  {record.approvalNo || '无（系统自动）'}
                </span>
              </div>
            </div>

            <div>
              <span className="text-slate-400 block mb-0.5">详细原因与说明:</span>
              <p className="text-slate-700 dark:text-zinc-300 leading-relaxed bg-slate-50 dark:bg-zinc-800/60 p-2.5 rounded-lg border border-slate-100 dark:border-zinc-800">
                {record.reason}
              </p>
            </div>
          </div>

          {/* 5. 操作人审计信息 */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 text-slate-500 dark:text-zinc-400">
            <div className="flex items-center gap-2">
              <User size={14} />
              <span>
                操作人: <strong className="text-slate-800 dark:text-zinc-200">{record.operator}</strong>
              </span>
              {record.operatorRole && (
                <span className="text-[11px] text-slate-400">({record.operatorRole})</span>
              )}
            </div>
            <div className="font-mono text-[11px]">审计归档时间: {record.createdAt}</div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="px-6 py-3 border-t border-slate-100 dark:border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 font-semibold transition-colors cursor-pointer text-xs"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
