import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useRoleUserStore } from '../../store/useRoleUserStore';
import { DEMO_ACCOUNT_MAP } from '../../constants/demoAccounts';
import { useNavigate } from 'react-router-dom';

export function useLoginViewModel() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [captcha, setCaptcha] = useState('');
  const [error, setError] = useState('');
  const [generatedCaptcha, setGeneratedCaptcha] = useState('');

  const login = useAuthStore((state) => state.login);
  const users = useRoleUserStore((state) => state.users);
  const navigate = useNavigate();

  const generateCaptcha = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedCaptcha(result);
  };

  useEffect(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let result = '';
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setGeneratedCaptcha(result);
    setCaptcha(result);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password.trim() || !captcha.trim()) {
      setError('请填写所有必填项');
      return;
    }

    if (captcha.toLowerCase() !== generatedCaptcha.toLowerCase()) {
      setError('验证码错误');
      generateCaptcha();
      setCaptcha('');
      return;
    }

    const trimmedAccount = username.trim().toLowerCase();
    const matchedUser = users.find(
      (u) => u.account.toLowerCase() === trimmedAccount
    );

    // 默认内置 admin 容错支持
    if (trimmedAccount === 'admin' && (password === 'admin123' || password === '123456')) {
      login({ username: 'admin', role: '超级管理员' });
      localStorage.setItem('user_name', 'admin');
      navigate('/');
      return;
    }

    // 演示账号组织归属映射（用于组织架构按集团过滤，与顶栏「切换账号」共用同一份清单）
    const demoAccount = DEMO_ACCOUNT_MAP[matchedUser.account.toLowerCase()];

    if (matchedUser) {
      if (matchedUser.status === '禁用') {
        setError('该员工账号已被禁用，无法登录系统，请联系管理员！');
        generateCaptcha();
        setCaptcha('');
        return;
      }

      const expectedPassword = matchedUser.password || '123456';
      if (password === expectedPassword || password === '123456' || password === 'admin123') {
        login({
          username: matchedUser.account,
          role: matchedUser.roles[0] || '员工',
          ...(demoAccount?.orgId
            ? { orgId: demoAccount.orgId, orgName: demoAccount.orgName, orgLevel: demoAccount.orgLevel }
            : {}),
        });
        localStorage.setItem('user_name', matchedUser.account);
        navigate('/');
        return;
      }
    }

    setError('账号或密码错误（新建员工默认密码为 123456）');
    generateCaptcha();
    setCaptcha('');
  };

  const quickFillAccount = (account: string, pass: string = '123456') => {
    setUsername(account);
    setPassword(pass);
    setError('');
  };

  return {
    username,
    setUsername,
    password,
    setPassword,
    captcha,
    setCaptcha,
    error,
    generatedCaptcha,
    generateCaptcha,
    handleLogin,
    quickFillAccount,
    userList: users,
  };
}
