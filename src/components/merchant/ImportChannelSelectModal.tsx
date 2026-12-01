import React, { useState } from 'react';
import {
  X,
  Layers,
  ArrowRight,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
} from 'lucide-react';

export type ImportChannelType = '兴业自收单' | '华夏自收单-GT';

/** 导入动作：审核通过（覆盖进件 + 报备） / 审核驳回（终审驳回回写） */
export type ImportActionType = 'pass' | 'reject';

export interface ImportChannelSelectModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (channel: ImportChannelType, action: ImportActionType) => void;
}

interface ChannelOption {
  id: ImportChannelType;
  name: string;
  badge: string;
  desc: string;
}

const CHANNEL_OPTIONS: ChannelOption[] = [
  {
    id: '兴业自收单',
    name: '兴业自收单',
    badge: '总行数据下发',
    desc: '导入兴业总行下发的三方商户数据，在「兴业自收单」通道商户内完成匹配与状态回写。',
  },
  {
    id: '华夏自收单-GT',
    name: '华夏自收单-GT',
    badge: '国通通道报备',
    desc: '导入华夏自收单-GT 进件数据，覆盖银联 / 微信 / 支付宝商户号并提交国通通道。',
  },
];

/** 更新方式：两种动作在入口即区分，避免同入口混淆「通过」与「驳回」 */
const ACTION_OPTIONS: {
  id: ImportActionType;
  title: string;
  from: string;
  to: string;
  desc: string;
  icon: typeof CheckCircle2;
  tone: {
    icon: string;
    selected: string;
    chip: string;
    dot: string;
    text: string;
    badge: string;
  };
}[] = [
  {
    id: 'pass',
    title: '更新为审核通过',
    from: '终审中',
    to: '审核通过',
    desc: '导入三方进件数据并与系统商户匹配，成功后将审核状态由「终审中」更新为「审核通过」。',
    icon: CheckCircle2,
    tone: {
      icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      selected: 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20 dark:bg-emerald-950/20',
      chip: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
      dot: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      badge: 'bg-emerald-600',
    },
  },
  {
    id: 'reject',
    title: '更新为审核驳回',
    from: '终审中',
    to: '终审驳回',
    desc: '导入简化版驳回清单，按「聚合商户号」匹配后回写审核状态与驳回原因，不覆盖进件字段。',
    icon: XCircle,
    tone: {
      icon: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
      selected: 'border-rose-500 bg-rose-50/40 ring-2 ring-rose-500/20 dark:bg-rose-950/20',
      chip: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/60',
      dot: 'bg-rose-500',
      text: 'text-rose-600 dark:text-rose-400',
      badge: 'bg-rose-600',
    },
  },
];

/** 各通道 / 动作对应的导入模板名称 */
function getTemplateName(channel: ImportChannelType, action: ImportActionType): string {
  if (action === 'reject') {
    return '终审驳回导入模板（4 列）';
  }
  if (channel === '兴业自收单') {
    return '兴业自收单三方商户导入模板（3 列）';
  }
  return '华夏自收单-GT 进件导入模板（20 列）';
}

export default function ImportChannelSelectModal({
  open,
  onClose,
  onSelect,
}: ImportChannelSelectModalProps) {
  const [selectedChannel, setSelectedChannel] = useState<ImportChannelType>('兴业自收单');
  const [selectedAction, setSelectedAction] = useState<ImportActionType>('pass');

  if (!open) return null;

  const activeAction = ACTION_OPTIONS.find((a) => a.id === selectedAction)!;

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="flex max-h-[92vh] w-[760px] max-w-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl animate-in zoom-in-95 duration-200 dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50/80 to-white px-6 py-4 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-900/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary-100/60 bg-primary-50 text-primary-600 shadow-xs dark:border-primary-800/40 dark:bg-primary-950/50 dark:text-primary-400">
              <Layers size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                导入三方数据
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400">
                同一入口区分「更新为审核通过」与「更新为审核驳回」两种流程
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/60 p-6 dark:bg-zinc-950/40">
          {/* ① 通道 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white">
                1
              </span>
              <h3 className="text-xs font-bold text-slate-700 dark:text-zinc-200">选择数据通道</h3>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">只能选择一种通道</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {CHANNEL_OPTIONS.map((channel) => {
                const isSelected = selectedChannel === channel.id;
                return (
                  <div
                    key={channel.id}
                    onClick={() => setSelectedChannel(channel.id)}
                    className={`relative cursor-pointer rounded-xl border p-4 transition-all duration-200 ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50/20 ring-2 ring-primary-500/20 dark:bg-primary-950/20'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? 'border-primary-600 bg-primary-600 text-white'
                            : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-800'
                        }`}
                      >
                        {isSelected && <div className="h-2 w-2 rounded-full bg-white" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">
                            {channel.name}
                          </span>
                          <span className="rounded-md border border-primary-200/60 bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700 dark:border-primary-800/60 dark:bg-primary-950/50 dark:text-primary-300">
                            {channel.badge}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                          {channel.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ② 更新方式 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-[11px] font-bold text-white">
                2
              </span>
              <h3 className="text-xs font-bold text-slate-700 dark:text-zinc-200">选择更新方式</h3>
              <span className="text-[11px] text-slate-400 dark:text-zinc-500">通过 / 驳回互不混用</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACTION_OPTIONS.map((action) => {
                const Icon = action.icon;
                const isSelected = selectedAction === action.id;
                return (
                  <div
                    key={action.id}
                    onClick={() => setSelectedAction(action.id)}
                    className={`relative cursor-pointer overflow-hidden rounded-xl border p-4 transition-all duration-200 ${
                      isSelected
                        ? action.tone.selected
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700'
                    }`}
                  >
                    {/* 左侧语义色条 */}
                    <span
                      className={`absolute inset-y-0 left-0 w-1 ${isSelected ? action.tone.dot : 'bg-slate-200 dark:bg-zinc-700'}`}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${action.tone.icon}`}>
                          <Icon size={18} />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-zinc-100">
                            <span>{action.from}</span>
                            <ArrowRight size={12} className={action.tone.text} />
                            <span className={action.tone.text}>{action.to}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">{action.title}</p>
                        </div>
                      </div>
                      <div
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? `${action.tone.dot} border-transparent text-white`
                            : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-800'
                        }`}
                      >
                        {isSelected && <CheckCircle2 size={12} />}
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                      {action.desc}
                    </p>
                    <div
                      className={`mt-3 flex items-center gap-1.5 text-[11px] font-medium ${
                        isSelected ? action.tone.text : 'text-slate-500 dark:text-zinc-400'
                      }`}
                    >
                      <FileSpreadsheet size={12} className="shrink-0" />
                      <span>导入模板：{getTemplateName(selectedChannel, action.id)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-zinc-400">
            <span>当前选择：</span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
              {selectedChannel}
            </span>
            <ArrowRight size={12} className="text-slate-400" />
            <span
              className={`rounded-md px-2 py-0.5 font-semibold text-white ${activeAction.tone.badge}`}
            >
              {activeAction.from} → {activeAction.to}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              取消
            </button>
            <button
              onClick={() => onSelect(selectedChannel, selectedAction)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:shadow-md active:scale-[0.98] ${
                selectedAction === 'reject' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-primary-600 hover:bg-primary-700'
              }`}
            >
              <span>下一步</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
