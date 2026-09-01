import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends (React.Component as new (props: Props) => any) {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] flex flex-col items-center justify-center p-8 bg-white dark:bg-zinc-900 rounded-2xl border border-red-200 dark:border-red-900/40 m-6 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center text-red-500 mb-4 ring-8 ring-red-50/50 dark:ring-red-950/20">
            <AlertTriangle size={28} />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-zinc-100 mb-2">
            {this.props.fallbackTitle || '页面加载异常'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mb-6 max-w-md text-center">
            {this.props.fallbackMessage || '页面在渲染过程中遇到非预期错误，已自动拦截保护以防止系统崩溃。'}
          </p>
          {this.state.error?.message && (
            <div className="mb-6 p-3 bg-red-50/60 dark:bg-red-950/30 border border-red-100 dark:border-red-900/30 rounded-xl text-xs font-mono text-red-600 dark:text-red-400 max-w-xl break-all">
              {this.state.error.message}
            </div>
          )}
          <div className="flex items-center gap-3">
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
            >
              重新尝试渲染
            </button>
            <button
              onClick={this.handleReset}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} />
              刷新当前页面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
