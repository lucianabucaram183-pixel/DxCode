import { useState, useEffect, useRef, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2, Download } from 'lucide-react';
import type { Merchant } from './MerchantDetailModal';

interface LogEntry {
  time: string;
  level: 'system' | 'info' | 'success' | 'error' | 'warning' | 'api';
  message: string;
}

// 单条任务状态：处理中 / 成功 / 失败
type TaskState = 'pending' | 'running' | 'success' | 'failed';
interface TaskStatus {
  state: TaskState;
  reason?: string; // 失败原因
}

// 单家商户的同步结果
interface SyncResult {
  id: string;
  merchantId: string; // 999开头商户号
  merchantName: string;
  deviceInfo?: string; // 设备类型
  // 数据比对（覆盖）结果
  coverOk: boolean;
  coverReason?: string;
  // 三项自动配置任务
  wechat: TaskStatus; // 微信 AppID 配置
  xingye: TaskStatus; // 兴业报备
  alipay: TaskStatus; // 支付宝终端绑定（仅碰一下云音箱）
  needAlipay: boolean; // 是否需要支付宝终端绑定
  // 勾选（用于批量导出异常）
  selected: boolean;
}

interface SyncThirdPartyModalProps {
  open: boolean;
  onClose: () => void;
  selectedMerchants: Merchant[];
}

// 模拟日志颜色映射
const LOG_COLORS: Record<LogEntry['level'], { text: string; bg: string }> = {
  system: { text: 'text-gray-600', bg: '' },
  info: { text: 'text-blue-600', bg: '' },
  success: { text: 'text-green-600', bg: '' },
  error: { text: 'text-red-600', bg: '' },
  warning: { text: 'text-orange-500', bg: '' },
  api: { text: 'text-green-600', bg: '' },
};

const LOG_PREFIXES: Record<LogEntry['level'], string> = {
  system: '[系统]',
  info: '[准备]',
  success: '',
  error: '[错误]',
  warning: '',
  api: '',
};

// 判断设备类型是否需要向支付宝发起终端绑定
const isAlipayBindDevice = (deviceInfo?: string) =>
  !!deviceInfo && deviceInfo.includes('碰一下云音箱');

export default function SyncThirdPartyModal({ open, onClose, selectedMerchants }: SyncThirdPartyModalProps) {
  const [progress, setProgress] = useState(0);
  const [doneCount, setDoneCount] = useState(0); // 已完成商户数（总进度）
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [results, setResults] = useState<SyncResult[]>([]); // 每家商户的配置结果
  const logsEndRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((level: LogEntry['level'], message: string) => {
    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    setLogs((prev) => [...prev, { time, level, message }]);
  }, []);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollTop = logsEndRef.current.scrollHeight;
    }
  }, [logs]);

  // 更新第 index 家商户结果（按字段名补丁）
  const patchResult = useCallback((index: number, patch: Partial<SyncResult>) => {
    setResults((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...patch } : r))
    );
  }, []);

  // 模拟三方接口结果：随机成功/失败 + 失败原因
  const mockTaskOutcome = useCallback((): { state: 'success' | 'failed'; reason?: string } => {
    // 约 1/4 概率失败，用于演示异常留存
    const fail = Math.random() < 0.25;
    if (!fail) return { state: 'success' };
    const reasons = [
      '网关超时（HTTP 504），下游无响应',
      '参数校验不通过：AppID 与商户号不匹配',
      '下游返回业务错误码：INVALID_MERCHANT_STATUS',
      '网络连接异常：TLS 握手失败',
      '风控拦截：商户存在待处理风险工单',
    ];
    return { state: 'failed', reason: reasons[Math.floor(Math.random() * reasons.length)] };
  }, []);

  // 模拟：微信 AppID 配置更新
  const runWechatAppId = useCallback(async () => {
    await sleep(300);
    return mockTaskOutcome();
  }, [mockTaskOutcome]);

  // 模拟：向兴业报备
  const runXingyeReport = useCallback(async () => {
    await sleep(300);
    return mockTaskOutcome();
  }, [mockTaskOutcome]);

  // 模拟：向支付宝发起终端绑定
  const runAlipayBind = useCallback(async () => {
    await sleep(350);
    return mockTaskOutcome();
  }, [mockTaskOutcome]);

  // 模拟同步流程
  const startSync = useCallback(async () => {
    setIsRunning(true);
    setIsComplete(false);
    setProgress(0);
    setDoneCount(0);
    setLogs([]);

    const total = selectedMerchants.length;

    // 初始化结果列表（全部 pending）
    const initialResults: SyncResult[] = selectedMerchants.map((m) => {
      const needAlipay = isAlipayBindDevice(m.deviceInfo);
      return {
        id: m.id,
        merchantId: `999${m.aggregatedMerchantId.padStart(8, '0')}`,
        merchantName: m.merchantName,
        deviceInfo: m.deviceInfo,
        coverOk: false,
        wechat: { state: 'pending' },
        xingye: { state: 'pending' },
        alipay: { state: 'pending' },
        needAlipay,
        selected: false,
      };
    });
    setResults(initialResults);

    addLog('system', `准备向三方网关轮询检验商户信息，共计 ${total} 家商户...`);
    await sleep(300);
    setProgress(0);

    for (let i = 0; i < total; i++) {
      const merchant = selectedMerchants[i];
      const merchantNo = `999${merchant.aggregatedMerchantId.padStart(8, '0')}`;
      const needAlipay = isAlipayBindDevice(merchant.deviceInfo);

      // 进度条为「总进度」：以已完成商户数 / 总商户数计算
      setDoneCount(i);
      setProgress(Math.floor((i / total) * 100));

      addLog('info', `[${i + 1}/${total}] 初始化比对规则查询接口与工商校验通道（模拟特约商户号检验）...`);
      await sleep(120);

      addLog('info', `[${i + 1}/${total}] 正在轮询第二商户操作资质接口（模拟特约商户号检验）...`);
      await sleep(150);

      // 模拟微信支付/支付宝/支付通 API 调用，确认数据可覆盖
      addLog('api', `【微信支付】API 通路：SUCCESS —— 返回状态已确认（已消冻，实名信息 Merchant Info API）...`);
      await sleep(80);
      addLog('api', `【支付宝】API 通路：SUCCESS —— 返回状态已确认（Alipay Merchant Info API）...`);
      await sleep(80);
      addLog('api', `【支付通】API 通路：SUCCESS —— 以证单一统一（银联网关 Pay1+）确认完成。`);
      await sleep(120);

      // 模拟覆盖结果：每 3 家出现一次对账不匹配，覆盖失败
      const isMismatch = parseInt(merchant.id) % 3 === 0;
      if (isMismatch) {
        patchResult(i, {
          coverOk: false,
          coverReason: '对账信息不匹配（名称/证件号存在差异），覆盖已暂停，需手动确认',
        });
        addLog('warning', `对账信息不匹配告警：商户 ${merchantNo} 名称/证件号存在差异，暂停后续自动配置`);
        // 覆盖失败的商户，三项任务均不执行，标为 skipped（复用 pending + 说明）
        patchResult(i, {
          wechat: { state: 'pending' },
          xingye: { state: 'pending' },
          alipay: { state: 'pending' },
        });
      } else {
        patchResult(i, { coverOk: true });
        addLog('success', `商户 ${merchantNo} 数据比对一致，字段覆盖完成，开始执行后续配置`);

        // ① 微信 AppID 配置更新
        patchResult(i, { wechat: { state: 'running' } });
        addLog('info', `商户 ${merchantNo} 微信 AppID 正在配置中...`);
        const wx = await runWechatAppId();
        patchResult(i, { wechat: wx });
        if (wx.state === 'success') {
          addLog('success', `商户 ${merchantNo} 微信 AppID 配置成功`);
        } else {
          addLog('error', `商户 ${merchantNo} 微信 AppID 配置失败：${wx.reason}`);
        }

        // ② 自动向兴业报备
        patchResult(i, { xingye: { state: 'running' } });
        addLog('info', `商户 ${merchantNo} 正在向兴业报备...`);
        const xy = await runXingyeReport();
        patchResult(i, { xingye: xy });
        if (xy.state === 'success') {
          addLog('success', `商户 ${merchantNo} 兴业报备成功`);
        } else {
          addLog('error', `商户 ${merchantNo} 兴业报备失败：${xy.reason}`);
        }

        // ③ 设备类型为「碰一下云音箱」时，自动向支付宝发起终端绑定
        if (needAlipay) {
          patchResult(i, { alipay: { state: 'running' } });
          addLog('info', `商户 ${merchantNo} 设备类型为碰一下云音箱，正在向支付宝发起终端绑定...`);
          const ali = await runAlipayBind();
          patchResult(i, { alipay: ali });
          if (ali.state === 'success') {
            addLog('success', `商户 ${merchantNo} 支付宝终端绑定成功`);
          } else {
            addLog('error', `商户 ${merchantNo} 支付宝终端绑定失败：${ali.reason}`);
          }
        } else {
          patchResult(i, { alipay: { state: 'pending' }, needAlipay: false });
          addLog('info', `商户 ${merchantNo} 设备类型${merchant.deviceInfo || '无'}不需要终端绑定`);
        }
      }

      // 单家轮询完成，推进总进度
      setDoneCount(i + 1);
      setProgress(Math.floor(((i + 1) / total) * 100));
      await sleep(60);
    }

    addLog('system', `全部 ${total} 家商户同步完成`);
    setDoneCount(total);
    setProgress(100);
    setIsRunning(false);
    setIsComplete(true);
  }, [selectedMerchants, addLog, patchResult, runWechatAppId, runXingyeReport, runAlipayBind]);

  // 弹窗打开时自动开始
  useEffect(() => {
    if (open && selectedMerchants.length > 0) {
      startSync();
    }
  }, [open, selectedMerchants, startSync]);

  // 失败判定：覆盖失败，或任一需要执行的任务失败
  const isResultFailed = (r: SyncResult) => {
    if (!r.coverOk) return true;
    if (r.wechat.state === 'failed') return true;
    if (r.xingye.state === 'failed') return true;
    if (r.needAlipay && r.alipay.state === 'failed') return true;
    return false;
  };

  const failedResults = results.filter(isResultFailed);

  const toggleSelect = (id: string) => {
    setResults((prev) => prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };
  const toggleSelectAllFailed = () => {
    const allSelected = failedResults.length > 0 && failedResults.every((r) => r.selected);
    setResults((prev) =>
      prev.map((r) =>
        isResultFailed(r) ? { ...r, selected: !allSelected } : r
      )
    );
  };

  // 导出失败的异常数据为 CSV（留存单独处理）
  const exportFailedCsv = () => {
    const toExport = results.filter((r) => r.selected && isResultFailed(r));
    if (toExport.length === 0) return;
    const header = [
      '商户ID', '商户名称', '设备类型', '覆盖结果',
      '微信AppID配置', '微信失败原因',
      '兴业报备', '兴业失败原因',
      '支付宝终端绑定', '支付宝失败原因',
    ];
    const escape = (s?: string) => `"${(s || '').replace(/"/g, '""')}"`;
    const rows = toExport.map((r) => [
      r.merchantId,
      r.merchantName,
      r.deviceInfo || '-',
      r.coverOk ? '覆盖成功' : `覆盖失败:${r.coverReason || ''}`,
      r.wechat.state === 'success' ? '成功' : r.wechat.state === 'running' ? '处理中' : '失败',
      r.wechat.reason || '',
      r.xingye.state === 'success' ? '成功' : r.xingye.state === 'running' ? '处理中' : '失败',
      r.xingye.reason || '',
      !r.needAlipay ? '无需绑定' : r.alipay.state === 'success' ? '成功' : r.alipay.state === 'running' ? '处理中' : '失败',
      r.needAlipay ? r.alipay.reason || '' : '',
    ].map(escape).join(','));
    const csv = '﻿' + [header.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `同步异常数据_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 任务状态徽标
  const TaskBadge = ({ task, label, skipText }: { task: TaskStatus; label: string; skipText?: string }) => {
    if (task.state === 'pending') {
      return <span className="text-xs text-gray-400">{skipText || '—'}</span>;
    }
    if (task.state === 'running') {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-blue-600">
          <Loader2 size={12} className="animate-spin" />
          {label}中
        </span>
      );
    }
    if (task.state === 'success') {
      return (
        <span className="inline-flex items-center gap-1 text-xs text-green-600">
          <CheckCircle2 size={12} />
          {label}成功
        </span>
      );
    }
    return (
      <div className="text-xs text-red-600">
        <div className="inline-flex items-center gap-1 font-medium">
          <AlertCircle size={12} />
          {label}失败
        </div>
        {task.reason && <div className="mt-0.5 text-red-500 leading-snug">{task.reason}</div>}
      </div>
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      {/* 遮罩 */}
      <div className="absolute inset-0 bg-black/40" onClick={isComplete ? onClose : undefined} />

      {/* 弹窗主体 */}
      <div className="relative bg-white rounded-xl shadow-2xl w-[860px] max-h-[88vh] flex flex-col">
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800">同步三方商户信息（网关查询轮询）</h3>
          {isComplete && (
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X size={18} />
            </button>
          )}
        </div>

        {/* 进度区（总进度：已完成商户数 / 总商户数） */}
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">
              正在轮询三方支付网关状态（总进度）：已完成 {doneCount} / 共 {selectedMerchants.length} 家
            </span>
            <span className={`text-sm font-medium ${isComplete ? 'text-green-600' : 'text-primary-500'}`}>
              {progress}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isComplete ? 'bg-green-500' : 'bg-primary-500'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {isComplete && (
            <div className="mt-2 flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle2 size={14} /> 完成
              </span>
              <span className="text-gray-500">
                共计 {results.length} 家，异常失败 <span className="text-red-600 font-medium">{failedResults.length}</span> 家
              </span>
            </div>
          )}
        </div>

        {/* 结果表格 */}
        <div className="px-6 py-4 overflow-y-auto">
          {results.length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-8">等待开始...</div>
          ) : (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 text-gray-600">
                  <tr className="border-b border-gray-200">
                    <th className="text-left font-medium px-3 py-2 w-8">#</th>
                    <th className="text-left font-medium px-3 py-2">商户</th>
                    <th className="text-left font-medium px-3 py-2">微信AppID配置</th>
                    <th className="text-left font-medium px-3 py-2">兴业报备</th>
                    <th className="text-left font-medium px-3 py-2">支付宝终端绑定</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, idx) => {
                    const failed = isResultFailed(r);
                    return (
                      <tr
                        key={r.id}
                        className={`border-b border-gray-100 last:border-0 ${
                          failed ? 'bg-red-50/60' : ''
                        }`}
                      >
                        <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-gray-800">{r.merchantName}</div>
                          <div className="text-gray-400">{r.merchantId}</div>
                          <div className="text-gray-400">设备：{r.deviceInfo || '-'}</div>
                          {!r.coverOk && (
                            <div className="mt-0.5 text-red-600 leading-snug">{r.coverReason}</div>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {r.coverOk ? (
                            <TaskBadge task={r.wechat} label="配置" />
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {r.coverOk ? (
                            <TaskBadge task={r.xingye} label="报备" />
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {!r.coverOk ? (
                            <span className="text-xs text-gray-400">—</span>
                          ) : !r.needAlipay ? (
                            <span className="text-xs text-gray-400">该设备类型不需要终端绑定</span>
                          ) : (
                            <TaskBadge task={r.alipay} label="绑定" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 日志区域（折叠在底部，可滚动） */}
        <div className="px-6 pb-3">
          <details className="group">
            <summary className="cursor-pointer text-xs text-gray-500 select-none mb-1">
              查看处理日志 ({logs.length})
            </summary>
            <div
              ref={logsEndRef}
              className="bg-gray-50 rounded-lg p-3 h-[140px] overflow-y-auto font-mono text-xs leading-relaxed"
            >
              {logs.length === 0 && <div className="text-gray-400">等待开始...</div>}
              {logs.map((log, idx) => (
                <div key={idx} className={`${LOG_COLORS[log.level].text}`}>
                  {LOG_PREFIXES[log.level]}{log.message}
                </div>
              ))}
            </div>
          </details>
        </div>

        {/* 底部：异常批量勾选 + 导出 */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={failedResults.length > 0 && failedResults.every((r) => r.selected)}
                onChange={toggleSelectAllFailed}
                disabled={!isComplete || failedResults.length === 0}
                className="w-3.5 h-3.5 accent-primary-500"
              />
              全选失败项
            </label>
            <span className="text-xs text-gray-400">
              已勾选 {results.filter((r) => r.selected).length} / 失败 {failedResults.length} 家
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={exportFailedCsv}
              disabled={!isComplete || results.filter((r) => r.selected && isResultFailed(r)).length === 0}
              className={`px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-1.5 ${
                isComplete && results.filter((r) => r.selected && isResultFailed(r)).length > 0
                  ? 'bg-orange-500 hover:bg-orange-600 text-white'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Download size={14} />
              导出异常数据
            </button>
            <button
              onClick={onClose}
              disabled={!isComplete}
              className={`px-5 py-2 rounded-lg text-sm transition-colors ${
                isComplete
                  ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
