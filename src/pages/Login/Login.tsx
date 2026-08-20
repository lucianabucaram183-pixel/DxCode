import React, { useRef, useEffect } from 'react';
import { useLoginViewModel } from './useLoginViewModel';
import { ShieldCheck, RefreshCw, UserCheck } from 'lucide-react';
import { useLayoutStore } from '../../store/useLayoutStore';

export default function Login() {
  const vm = useLoginViewModel();
  const themeMode = useLayoutStore((state) => state.themeMode);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas with base background depending on theme
    ctx.fillStyle = themeMode === 'dark' ? '#1e2030' : '#f3f4f6';
    ctx.fillRect(0, 0, width, height);

    // Distraction lines for realistic graphic captcha style
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = themeMode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.15)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.lineTo(Math.random() * width, Math.random() * height);
      ctx.stroke();
    }

    // Distraction noise dots
    for (let i = 0; i < 35; i++) {
      ctx.fillStyle = themeMode === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, 1, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Render characters with distortion, rotation and contrasting colors
    const captchaText = vm.generatedCaptcha || '';
    ctx.font = 'bold 20px monospace';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < captchaText.length; i++) {
      const char = captchaText[i];
      ctx.save();
      
      const x = 12 + i * 20;
      const y = height / 2 + (Math.random() * 8 - 4);
      ctx.translate(x, y);
      ctx.rotate((Math.random() * 30 - 15) * Math.PI / 180);

      // Distinct bright colors for Dark Mode / dark tones for Light Mode
      const colors = themeMode === 'dark'
        ? ['#60a5fa', '#34d399', '#c084fc', '#fb7185', '#fbbf24', '#22d3ee']
        : ['#1d4ed8', '#047857', '#7e22ce', '#be123c', '#b45309', '#0369a1'];

      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.fillText(char, -6, 0);
      ctx.restore();
    }
  }, [vm.generatedCaptcha, themeMode]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-primary-500">
          <ShieldCheck size={48} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-zinc-100">
          多鑫创联管理系统
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-zinc-400">
          聚合支付系统管理后台 · 统一权限管控平台
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow-xl rounded-3xl sm:px-10 border border-gray-100 dark:border-zinc-800 space-y-6">
          <form className="space-y-5" onSubmit={vm.handleLogin}>
            {vm.error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-2xl text-xs font-semibold dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400">
                {vm.error}
              </div>
            )}
            
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-gray-700 dark:text-zinc-300">
                登录账号
              </label>
              <div className="mt-1">
                <input
                   id="username"
                   name="username"
                   type="text"
                   required
                   value={vm.username}
                   onChange={(e) => vm.setUsername(e.target.value)}
                   className="appearance-none block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-xl shadow-2xs placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                   placeholder="请输入账号 (默认: admin)"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-gray-700 dark:text-zinc-300">
                登录密码
              </label>
              <div className="mt-1">
                <input
                   id="password"
                   name="password"
                   type="password"
                   required
                   value={vm.password}
                   onChange={(e) => vm.setPassword(e.target.value)}
                   className="appearance-none block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-xl shadow-2xs placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                   placeholder="请输入密码 (新建员工默认: 123456)"
                />
              </div>
            </div>

            <div>
              <label htmlFor="captcha" className="block text-xs font-bold text-gray-700 dark:text-zinc-300">
                图形验证码
              </label>
              <div className="mt-1 flex space-x-2">
                <input
                  id="captcha"
                  name="captcha"
                  type="text"
                  required
                  value={vm.captcha}
                  onChange={(e) => vm.setCaptcha(e.target.value)}
                  className="appearance-none block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-xl shadow-2xs placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 text-xs font-mono"
                  placeholder="请输入验证码"
                />
                <div 
                  className="flex-shrink-0 w-24 h-10 bg-gray-100 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-xl flex items-center justify-center cursor-pointer select-none relative overflow-hidden group shadow-2xs"
                  onClick={vm.generateCaptcha}
                  title="点击刷新验证码"
                >
                  <canvas 
                    ref={canvasRef} 
                    width={96} 
                    height={40} 
                    className="w-full h-full block" 
                  />
                  <div className="absolute inset-0 bg-black/5 dark:bg-white/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <RefreshCw size={16} className="text-gray-650 dark:text-zinc-400" />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-xs text-xs font-bold text-white bg-primary-500 hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors cursor-pointer"
              >
                立即登录系统
              </button>
            </div>
          </form>

          {/* 快捷测试账号切换面板 */}
          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-semibold">
                <UserCheck size={13} className="text-primary-500" />
                快捷测试账号填充：
              </span>
              <span>默认密码: 123456</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => vm.quickFillAccount('admin', 'admin123')}
                className="p-2 bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 rounded-xl text-left border border-amber-200/60 dark:border-amber-800/40 transition-colors cursor-pointer"
              >
                <div className="font-bold">admin (超级管理员)</div>
                <div className="text-[10px] text-amber-600 dark:text-amber-400 opacity-80">全量最高管理权限</div>
              </button>

              <button
                type="button"
                onClick={() => vm.quickFillAccount('group_admin', '123456')}
                className="p-2 bg-emerald-50/80 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 rounded-xl text-left border border-emerald-200/60 dark:border-emerald-800/40 transition-colors cursor-pointer"
              >
                <div className="font-bold">group_admin (集团)</div>
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 opacity-80">集团全局经营管控</div>
              </button>

              <button
                type="button"
                onClick={() => vm.quickFillAccount('op_center_admin', '123456')}
                className="p-2 bg-blue-50/80 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 rounded-xl text-left border border-blue-200/60 dark:border-blue-800/40 transition-colors cursor-pointer"
              >
                <div className="font-bold">op_center_admin (运营中心)</div>
                <div className="text-[10px] text-blue-600 dark:text-blue-400 opacity-80">大区运营统筹与调配</div>
              </button>

              <button
                type="button"
                onClick={() => vm.quickFillAccount('branch_admin', '123456')}
                className="p-2 bg-purple-50/80 hover:bg-purple-100 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 rounded-xl text-left border border-purple-200/60 dark:border-purple-800/40 transition-colors cursor-pointer"
              >
                <div className="font-bold">branch_admin (分公司)</div>
                <div className="text-[10px] text-purple-600 dark:text-purple-400 opacity-80">属地业务与商户管理</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
