import React, { useState } from 'react';
import { X, Layers, ArrowRight } from 'lucide-react';

export type ImportChannelType = '兴业自收单' | '华夏自收单-GT';

export interface ImportChannelSelectModalProps {
  open: boolean;
  onClose: () => void;
  onSelectChannel: (channel: ImportChannelType) => void;
}

interface ChannelOption {
  id: ImportChannelType;
  name: string;
  badge: string;
  badgeColor: string;
  desc: string;
  features: string[];
}

const CHANNEL_OPTIONS: ChannelOption[] = [
  {
    id: '兴业自收单',
    name: '兴业自收单',
    badge: '总行数据匹配',
    badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/60 dark:border-blue-800/60',
    desc: '支持兴业总行下发的三方商户数据导入，执行商户名称、税号与终审状态三维匹配，支持异常手动候选匹配与系统批量覆盖更新。',
    features: [
      '支持总行标准 CSV 数据文件解析与预览',
      '商户名称 / 统一社会信用代码 / 终审状态自动三维比对',
      '支持异常数据手动候选匹配与字段全量覆盖更新',
    ],
  },
  {
    id: '华夏自收单-GT',
    name: '华夏自收单-GT',
    badge: '国通通道报备',
    badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-800/60',
    desc: '支持华夏自收单-GT 商户进件数据 Excel 导入、法人身份证号单维度精准校验匹配、银联/微信/支付宝商户号覆盖及国通通道批量提交报备与失败导出。',
    features: [
      '支持 20 列标准商户进件数据表格（Excel/CSV）解析',
      '法人身份证号码单维度比对 + 系统商户「终审中」状态校验',
      '商户编号对应银联商户号/三方主号，微信识别码与支付宝号对应覆盖',
      '确认后批量提交国通通道报备，支持失败记录一键导出本地',
    ],
  },
];

export default function ImportChannelSelectModal({
  open,
  onClose,
  onSelectChannel,
}: ImportChannelSelectModalProps) {
  const [selectedChannel, setSelectedChannel] = useState<ImportChannelType>('兴业自收单');

  if (!open) return null;

  const handleConfirm = () => {
    onSelectChannel(selectedChannel);
  };

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200/80 dark:border-zinc-800 w-[620px] max-w-full overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-gradient-to-r from-slate-50/80 to-white dark:from-zinc-900 dark:to-zinc-900/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/50 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-xs border border-primary-100/60 dark:border-primary-800/40">
              <Layers size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-zinc-100">
                选择导入三方数据通道
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                请选择本次需要导入商户数据的通道类型（只能选择一种通道）
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content - Channel Selection List */}
        <div className="p-6 space-y-3.5 bg-slate-50/50 dark:bg-zinc-950/40">
          {CHANNEL_OPTIONS.map((channel) => {
            const isSelected = selectedChannel === channel.id;
            return (
              <div
                key={channel.id}
                onClick={() => setSelectedChannel(channel.id)}
                className={`relative rounded-xl border p-4 cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50/20 dark:bg-primary-950/20 ring-2 ring-primary-500/20 shadow-xs'
                    : 'border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-slate-50/60 dark:hover:bg-zinc-850'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Custom Radio Button */}
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 mt-0.5 ${
                        isSelected
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : 'border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-800'
                      }`}
                    >
                      {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-800 dark:text-zinc-100">
                          {channel.name}
                        </span>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${channel.badgeColor}`}
                        >
                          {channel.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
                        {channel.desc}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Features bullet points */}
                <div className="mt-3 pl-8 grid grid-cols-1 gap-1 text-[11px] text-slate-600 dark:text-zinc-400">
                  {channel.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-primary-500' : 'bg-slate-300 dark:bg-zinc-600'}`} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-white dark:bg-zinc-900">
          <div className="text-xs text-slate-500 dark:text-zinc-400">
            当前选择：<span className="font-semibold text-primary-600 dark:text-primary-400">{selectedChannel}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              className="px-5 py-2 bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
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
