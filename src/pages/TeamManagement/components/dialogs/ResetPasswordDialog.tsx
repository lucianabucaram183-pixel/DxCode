import React, { useEffect, useRef, useState } from 'react';
import { X, KeyRound, Zap, Copy, Eye, EyeOff, ShieldCheck, Check } from 'lucide-react';
import { TeamMember } from '../../../../store/useOrgStore';
import { DEFAULT_PASSWORD, generateRandomPassword } from '../../../../utils/password';

/** 默认密码（未自定义且未随机生成时使用） */
export { DEFAULT_PASSWORD };
export { generateRandomPassword };

export interface ResetPasswordDialogProps {
  open: boolean;
  member: TeamMember | null;
  onConfirm: (member: TeamMember, password: string, mode: 'default' | 'custom' | 'random') => void;
  onCancel: () => void;
}

/** 重置密码二次确认弹窗（MD3）：支持自定义密码、随机生成（可复制）、留空使用默认密码 */
const ResetPasswordDialog: React.FC<ResetPasswordDialogProps> = ({ open, member, onConfirm, onCancel }) => {
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'default' | 'custom' | 'random'>('default');
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) {
      setPassword('');
      setMode('default');
      setVisible(false);
      setCopied(false);
    }
  }, [open, member?.id]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  if (!open || !member) return null;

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
    onConfirm(member, trimmed || DEFAULT_PASSWORD, trimmed ? mode : 'default');
  };

  const statusText =
    mode === 'random' ? '已随机生成新密码（含大小写字母、数字、特殊符号）' : '已自定义新密码';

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
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">重置密码</h3>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                {member.name} · {member.role} · {member.orgName}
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
          <p className="text-slate-800 dark:text-zinc-200 font-semibold text-[13px] leading-relaxed">
            账号：{member.account}
          </p>

          {/* 新密码输入 */}
          <div>
            <label className="block text-slate-700 dark:text-zinc-300 font-bold mb-1.5">新密码</label>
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
                title={password ? '复制新密码' : '请先生成或输入密码'}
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

export default ResetPasswordDialog;
