import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useNavigate } from 'react-router-dom';

export function useLoginViewModel() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [captcha, setCaptcha] = useState('');
  const [error, setError] = useState('');
  const [generatedCaptcha, setGeneratedCaptcha] = useState('');
  
  const login = useAuthStore((state) => state.login);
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

    if (!username || !password || !captcha) {
      setError('请填写所有必填项');
      return;
    }

    if (captcha.toLowerCase() !== generatedCaptcha.toLowerCase()) {
      setError('验证码错误');
      generateCaptcha();
      setCaptcha('');
      return;
    }

    if (username === 'admin' && password === 'admin123') {
      login({ username: 'admin', role: 'admin' });
      navigate('/');
    } else {
      setError('账号或密码错误');
      generateCaptcha();
      setCaptcha('');
    }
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
  };
}
