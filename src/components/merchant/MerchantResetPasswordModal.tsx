import React, { useEffect, useRef, useState } from 'react';
import { X, KeyRound, Zap, Copy, Eye, EyeOff, ShieldCheck, Check } from 'lucide-react';
import { DEFAULT_PASSWORD, generateRandomPassword } from '../../utils/password';

/** 商户密码重置弹窗所需的商户信息 */
export interface MerchantResetPwdTarget {
  /** 商户名称 */
  merchantName?: string;
  /** 聚合商户号 */
  aggregatedMerchantId?: string;
  /** 登录账号（哆鑫宝账号） */
  duoxinbaoAccount?: string;
  /** 法人姓名 */
  legalPerson?: string;
  /** 通道 */
  channel?: string;
}

export type MerchantPasswordType = 'login' | 'refund';

export interface MerchantResetPasswordModalProps {
  open: boolean;
  merchant: MerchantResetPwdTarget | null;
  /** 密码类型：登录密码 / 退款密码 */
  type?: MerchantPasswordType;
  onConfirm: (password: string, mode: 'default' | 'custom' | 'random') => void;
  onCancel: () => void;
}

/** 商户密码重置二次确认弹窗（MD3）：支持自定义密码、随机生成（可复制）、留空使用默认密码 */
const MerchantResetPasswordModal: React.FC<MerchantResetPasswordModalProps> = ({
  open,
  merchant,
  type = 'login',
  onConfirm,
  onCancel,
}) => {
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'default' | 'custom' | 'random'>('default');
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const passwordLabel = type === 'refund' ? '退款密码' : '登录密码';

  useEffect(() => {
    if (open) {
      setPassword('');
      setMode('default');
      setVisible(false);
      setCopied(false);
    }
  }, [open, merchant?.duoxinbaoAccount, type]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  if (!open || !merchant) return null;

  const handleInput = (value: string) => {
    setPassword(value);
    setMode(value.trim() ? 'custom' : 'default');
  };

  const handleGenerate = () => {
    setPassword(generateRandomPassword());
    setVisible(true);
    setMode('random');
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleOk = () => {
    const trimmed = password.trim();
    onConfirm(trimmed || DEFAULT_PASSWORD, trimmed ? mode : 'default');
  };

  const statusText =
    mode === 'random'
      ? `已随机生成新${passwordLabel}（含大小写字母、数字、特殊符号）`
      : `已自定义新${passwordLabel}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 dark:bg-primary-950/60 flex items-center justify-center text-primary-600 dark:text-primary-400 shrink-0">
              <KeyRound size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">重置{passwordLabel}</h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                {[merchant.merchantName, merchant.channel || ''].filter(Boolean).join(' · ')}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                聚合商户号：{merchant.aggregatedMerchantId || '—'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 表单主体 */}
        <div className="p-6 space-y-4 text-xs">
          {/* 操作对象（普通文本，无底框无图标） */}
          <div className="space-y-1.5">
            <p className="text-slate-800 dark:text-zinc-200 font-semibold text-[13px] leading-relaxed">
              法人姓名：{merchant.legalPerson || '—'}
            </p>
            <p className="text-slate-800 dark:text-zinc-200 font-semibold text-[13px] leading-relaxed">
              哆鑫宝账号：{merchant.duoxinbaoAccount || '—'}
            </p>
          </div>

          {/* 新密码输入 */}
          <div>
            <label className="block text-slate-700 dark:text-zinc-300 font-bold mb-1.5">新{passwordLabel}</label>
            <div className="flex items-stretch gap-2">
              <div className="relative flex-1">
                <input
                  type={visible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => handleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleOk();
                  }}
                  placeholder="请输入新密码"
                  maxLength={20}
                  autoFocus
                  className="w-full px-3.5 py-2.5 pr-10 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-zinc-100 shadow-2xs outline-none transition-all placeholder:font-normal placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  title={visible ? '隐藏密码' : '显示密码'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-700 cursor-pointer transition-colors"
                >
                  {visible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                title="随机生成密码"
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <Zap size={14} className="text-amber-500" />
                随机生成
              </button>

              <button
                type="button"
                onClick={handleCopy}
                disabled={!password}
                title={password ? `复制新${passwordLabel}` : '请先生成或输入密码'}
                className={`px-3.5 py-2.5 rounded-xl font-bold shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  password
                    ? 'border border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 ring-2 ring-primary-500/20 cursor-pointer hover:bg-primary-100 dark:hover:bg-primary-950/60'
                    : 'border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                }`}
              >
                {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                {copied ? '已复制' : '复制'}
              </button>
            </div>
          </div>

          {/* 密码来源状态提示（仅在已设置新密码时展示） */}
          {mode !== 'default' && (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60">
              <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{statusText}</span>
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/30">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleOk}
            className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold shadow-sm transition-colors cursor-pointer"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
};

export default MerchantResetPasswordModal;