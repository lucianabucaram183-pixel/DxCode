import { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Info, RefreshCw, RotateCcw, ShieldCheck, Zap } from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { CHANNELS, checkChannelSwitchEligibility, checkTargetChannelSupport, type SwitchEligibilityCtx } from './ChannelSwitchModal';

/**
 * 演示数据：已入网通道及其入网时间、银行活动。
 * 未出现在此表中的通道即为「未入网」，走常规切换资料填写流程。
 */
const ENROLLED_MOCK: Record<string, { enrolledAt: string; activity: string }> = {
  易生: { enrolledAt: '2023-08-16 10:20', activity: '月享免息' },
  国通: { enrolledAt: '2024-03-12 09:45', activity: '新客立减' },
  银盛: { enrolledAt: '2024-06-28 14:05', activity: '满1000减30' },
  兴业自收单: { enrolledAt: '2025-01-15 16:10', activity: '开户礼金' },
  中投: { enrolledAt: '2024-11-08 09:10', activity: '新客立减' },
};

const OVERLAY = 'fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4';
const CARD = 'w-full max-w-lg rounded-2xl bg-white shadow-2xl max-h-[90vh] overflow-auto';
const BTN = 'px-4 py-2 rounded-xl text-sm font-medium transition-all';

interface Props {
  merchant: Merchant;
  ctx: SwitchEligibilityCtx;
  recent: Set<string>;
  onClose: () => void;
  /** 直接切换：已入网通道，复用历史资质立即割接生效，不进入资料填写页 */
  onDirectSwitch: (target: string) => void;
  /** 进入资料填写页：未入网通道走常规切换；已入网通道选择「重新入网」走重新入网 */
  onGoSwitch: (target: string, mode: 'switch' | 'reOnBoard') => void;
}

/**
 * 切换通道第一步：选择目标通道 + 切换方式（两级合并为一层）。
 * - 未入网通道：「下一步」进入切换通道页填写入网信息，按常规规则提交审核
 * - 已入网通道：内联选择「直接切换（推荐）」或「重新入网」
 *   · 直接切换：复用历史入网资质立即割接生效，不进入切换通道页
 *   · 重新入网：进入切换通道页重新采集资料，按渠道进入待审核 / 待签约
 */
export default function ChannelPickModal({ merchant, ctx, recent, onClose, onDirectSwitch, onGoSwitch }: Props) {
  const eligibility = checkChannelSwitchEligibility(merchant, ctx, recent);
  // 已入网通道排在前面（推荐直接切换）
  const options = CHANNELS
    .filter((c) => c !== merchant.channel)
    .map((c) => {
      const mock = ENROLLED_MOCK[c];
      return {
        channel: c,
        blockReason: checkTargetChannelSupport(c, merchant),
        // 演示数据：ENROLLED_MOCK 内的通道为已入网（带出入网时间与银行活动），其余为未入网
        enrolled: !!mock,
        enrolledAt: mock?.enrolledAt,
        activity: mock?.activity,
      };
    })
    .sort((a, b) => Number(b.enrolled) - Number(a.enrolled));
  // 默认选中第一个可用的已入网通道
  const [target, setTarget] = useState(() => options.find((o) => o.enrolled && !o.blockReason)?.channel || '');
  /** 已入网通道的切换方式：direct=直接切换（默认推荐）；reOnBoard=重新入网 */
  const [method, setMethod] = useState<'direct' | 'reOnBoard'>('direct');
  const selected = options.find((o) => o.channel === target);
  const canAct = eligibility.ok && !!selected && !selected.blockReason;
  const enrolledSelected = !!selected?.enrolled;

  const handlePrimary = () => {
    if (!canAct || !selected) return;
    if (!selected.enrolled) {
      onGoSwitch(selected.channel, 'switch');
      return;
    }
    if (method === 'direct') onDirectSwitch(selected.channel);
    else onGoSwitch(selected.channel, 'reOnBoard');
  };

  const primaryLabel = !enrolledSelected ? '下一步' : method === 'direct' ? '直接切换' : '下一步';

  const methodCardCls = (active: boolean) =>
    `w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
      active ? 'border-primary-400 bg-white ring-2 ring-primary-500/20' : 'border-slate-200 bg-white hover:border-primary-200'
    }`;

  return (
    <div className={OVERLAY}>
      <div className={CARD}>
        <div className="px-7 pt-6 pb-4 flex items-start justify-between gap-3 border-b border-gray-100">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm shrink-0">
              <ShieldCheck size={22} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-gray-900">选择切换通道</h2>
              <div className="text-xs text-gray-500 mt-0.5">
                商户名称：{merchant.merchantName}　当前主通道：
                <span className="text-gray-700 font-medium">{merchant.channel}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <div className="px-7 py-5 space-y-4 text-sm">
          {!eligibility.ok && (
            <div className="rounded-xl bg-rose-50 text-rose-600 px-3 py-2 text-xs">
              不可切换：{eligibility.reason}
            </div>
          )}

          <div className="space-y-2">
            {options.map((o) => {
              const active = o.channel === target;
              const disabled = !eligibility.ok || !!o.blockReason;
              return (
                <button
                  key={o.channel}
                  type="button"
                  disabled={disabled}
                  onClick={() => setTarget(o.channel)}
                  title={o.blockReason || undefined}
                  className={`w-full text-left rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-all ${
                    active
                      ? 'border-primary-400 bg-primary-50/60 ring-2 ring-primary-500/20'
                      : 'border-slate-200 bg-white hover:border-primary-200 hover:bg-slate-50/60'
                  } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        o.enrolled ? 'bg-sky-50 text-sky-600' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {o.enrolled ? <CheckCircle2 size={18} /> : <RotateCcw size={18} />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                        {o.channel}
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                            o.enrolled
                              ? 'bg-sky-50 text-sky-600 border-sky-100'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {o.enrolled ? '已入网' : '未入网'}
                        </span>
                      </div>
                      {o.enrolled && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-normal text-slate-400 whitespace-nowrap">
                            入网时间 {o.enrolledAt}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-600 border border-amber-100 whitespace-nowrap">
                            {o.activity}
                          </span>
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                        {o.blockReason || (o.enrolled
                          ? '该通道此前已入网，可复用历史资质直接割接'
                          : '需填写该通道入网信息，按常规规则提交审核')}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                      active ? 'border-primary-600 bg-primary-600' : 'border-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* 已入网通道：内联选择切换方式（直接切换 / 重新入网） */}
          {enrolledSelected && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                切换方式
                <Info size={12} className="text-slate-400" />
              </div>

              <button type="button" className={methodCardCls(method === 'direct')} onClick={() => setMethod('direct')}>
                <div className="flex items-start gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${method === 'direct' ? 'bg-primary-600 text-white' : 'bg-primary-50 text-primary-600'}`}>
                    <Zap size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-800">直接切换通道</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 text-[10px] font-semibold">
                        推荐
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      复用历史入网商户号与已生效费率，无需重复终审与签约，立即割接生效
                    </div>
                  </div>
                  <span className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 ${method === 'direct' ? 'border-primary-600 bg-primary-600' : 'border-slate-300'}`} />
                </div>
              </button>

              <button
                type="button"
                className={methodCardCls(method === 'reOnBoard')}
                onClick={() => setMethod('reOnBoard')}
                title="需重新采集店铺门头、收银台等经营资料并提交通道终审，终审通过并完成签约后生成全新商户号。"
              >
                <div className="flex items-start gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${method === 'reOnBoard' ? 'bg-violet-600 text-white' : 'bg-violet-50 text-violet-600'}`}>
                    <RefreshCw size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800">重新入网通道</div>
                    <div className="flex items-start gap-1 text-[11px] text-rose-500 font-medium mt-0.5 leading-relaxed">
                      <AlertTriangle size={12} className="mt-[2px] shrink-0" />
                      建议仅在通道方被风控关停且无法恢复交易时选择
                    </div>
                  </div>
                  <span className={`w-4 h-4 rounded-full border-2 shrink-0 mt-1 ${method === 'reOnBoard' ? 'border-primary-600 bg-primary-600' : 'border-slate-300'}`} />
                </div>
              </button>
            </div>
          )}
        </div>

        <div className="px-7 py-4 border-t border-gray-100 flex justify-end gap-3">
          <button className={`${BTN} bg-slate-100 text-slate-600 hover:bg-slate-200`} onClick={onClose}>取消</button>
          <button
            className={`${BTN} bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5`}
            disabled={!canAct}
            onClick={handlePrimary}
          >
            {primaryLabel}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
