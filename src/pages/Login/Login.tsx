import React, { useRef, useEffect } from 'react';
import { useLoginViewModel } from './useLoginViewModel';
import { ShieldCheck, RefreshCw } from 'lucide-react';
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
          聚合支付系统管理后台
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white dark:bg-zinc-900 py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-gray-100 dark:border-zinc-800">
          <form className="space-y-6" onSubmit={vm.handleLogin}>
            {vm.error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400">
                {vm.error}
              </div>
            )}
            
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-zinc-300">
                账号
              </label>
              <div className="mt-1">
                <input
                   id="username"
                   name="username"
                   type="text"
                   required
                   value={vm.username}
                   onChange={(e) => vm.setUsername(e.target.value)}
                   className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                   placeholder="请输入账号 (默认: admin)"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-zinc-300">
                密码
              </label>
              <div className="mt-1">
                <input
                   id="password"
                   name="password"
                   type="password"
                   required
                   value={vm.password}
                   onChange={(e) => vm.setPassword(e.target.value)}
                   className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                   placeholder="请输入密码 (默认: admin123)"
                />
              </div>
            </div>

            <div>
              <label htmlFor="captcha" className="block text-sm font-medium text-gray-700 dark:text-zinc-300">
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
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  placeholder="请输入验证码"
                />
                <div 
                  className="flex-shrink-0 w-24 h-10 bg-gray-100 dark:bg-zinc-800 border border-gray-300 dark:border-zinc-700 rounded-md flex items-center justify-center cursor-pointer select-none relative overflow-hidden group"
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
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
              >
                登录
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
