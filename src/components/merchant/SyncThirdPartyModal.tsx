import { useState, useEffect, useRef, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react';
import type { Merchant } from './MerchantDetailModal';

interface LogEntry {
  time: string;
  level: 'system' | 'info' | 'success' | 'error' | 'warning' | 'api';
  message: string;
}

interface MismatchItem {
  id: string;
  merchantId: string; // 999开头商户号
  merchantName: string;
  // 系统本地数据
  localName: string;
  localBusinessLicense: string;
  localLegalPersonId: string;
  // 三方返回数据
  remoteName: string;
  remoteBusinessLicense: string;
  remoteLegalPersonId: string;
  confirmed: boolean;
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

export default function SyncThirdPartyModal({ open, onClose, selectedMerchants }: SyncThirdPartyModalProps) {
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [mismatches, setMismatches] = useState<MismatchItem[]>([]);
  const [showMismatches, setShowMismatches] = useState(false);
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

  // 模拟同步流程
  const startSync = useCallback(async () => {
    setIsRunning(true);
    setIsComplete(false);
    setProgress(0);
    setLogs([]);
    setMismatches([]);
    setShowMismatches(false);

    const total = selectedMerchants.length;

    addLog('system', `准备向三方网关轮询检验商户信息，共计 ${total} 家商户...`);
    await sleep(300);
    setProgress(5);

    for (let i = 0; i < total; i++) {
      const merchant = selectedMerchants[i];
      const merchantNo = `999${merchant.aggregatedMerchantId.padStart(8, '0')}`;

      addLog('info', `初始化比对规则查询接口与工商校验通道（模拟特约商户号检验）...`);
      await sleep(150);
      setProgress(5 + Math.floor((i / total) * 15));

      addLog('info', `正在轮询第二商户操作资质接口（模拟特约商户号检验）...`);
      await sleep(200);
      setProgress(5 + Math.floor((i / total) * 30));

      // 模拟微信支付/支付宝/支付通 API 调用
      addLog('api', `【微信支付】API 通路：SUCCESS —— 返回状态已确认（已消冻，实名信息 Merchant Info API）...`);
      await sleep(100);

      addLog('api', `【支付宝】API 通路：SUCCESS —— 返回状态已确认（Alipay Merchant Info API）...`);
      await sleep(100);

      addLog('api', `【支付通】API 通路：SUCCESS —— 以证单一统一（银联网关 Pay1+）确认完成。`);
      await sleep(150);

      // 模拟匹配逻辑：部分商户产生异常（用 id 奇偶或特定条件模拟）
      const isMismatch = parseInt(merchant.id) % 3 === 0; // 每3个商户有1个异常

      if (isMismatch) {
        const mismatch: MismatchItem = {
          id: merchant.id,
          merchantId: merchantNo,
          merchantName: merchant.merchantName,
          localName: merchant.merchantName,
          localBusinessLicense: `91${Math.random().toString().slice(2, 18)}`,
          localLegalPersonId: `${Math.random().toString().slice(2, 10)}00000000${Math.random().toString().slice(2, 6)}`,
          remoteName: merchant.merchantName + '(变更)',
          remoteBusinessLicense: `91${Math.random().toString().slice(2, 18)}`,
          remoteLegalPersonId: `${Math.random().toString().slice(2, 10)}00000000${Math.random().toString().slice(2, 6)}`,
          confirmed: false,
        };
        setMismatches((prev) => [...prev, mismatch]);
        addLog('warning', `对账信息不匹配告警：商户 ${merchantNo} 名称/证件号存在差异`);
      } else {
        addLog('success', `商户 ${merchantNo} 数据比对一致，字段覆盖完成`);
      }

      setProgress(5 + Math.floor(((i + 1) / total) * 90));
      await sleep(100);
    }

    addLog('system', `全部 ${total} 家商户同步完成`);
    setProgress(100);
    setIsRunning(false);
    setIsComplete(true);

    if (mismatches.length > 0 || (mismatches.length === 0 && Math.random() > 0.5)) {
      setShowMismatches(true);
    }
  }, [selectedMerchants, addLog]);

  // 弹窗打开时自动开始
  useEffect(() => {
    if (open && selectedMerchants.length > 0) {
      startSync();
    }
  }, [open, selectedMerchants, startSync]);

  const handleConfirmMismatch = (id: string) => {
    setMismatches((prev) =>
      prev.map((item) => (item.id === id ? { ...item, confirmed: !item.confirmed } : item))
    );
  };

  const handleConfirmAll = () => {
    setMismatches((prev) => prev.map((item) => ({ ...item, confirmed: true })));
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      {/* 遮罩 */}
      <div className="absolute inset-0 bg-black/40" onClick={isComplete ? onClose : undefined} />

      {/* 弹窗主体 */}
      <div className="relative bg-white rounded-xl shadow-2xl w-[720px] max-h-[85vh] flex flex-col">
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-gray-800">同步三方商户信息（网关查询轮询）</h3>
          {isComplete && (
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X size={18} />
            </button>
          )}
        </div>

        {/* 进度区 */}
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">
              正在轮询三方支付网关状态，进度：{progress}%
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
            <div className="mt-1 flex items-center gap-1 text-green-600">
              <CheckCircle2 size={14} />
              <span className="text-xs">完成</span>
            </div>
          )}
        </div>

        {/* 日志区域 */}
        <div className="px-6 pb-3">
          <div
            ref={logsEndRef}
            className="bg-gray-50 rounded-lg p-3 h-[180px] overflow-y-auto font-mono text-xs leading-relaxed"
          >
            {logs.length === 0 && (
              <div className="text-gray-400">等待开始...</div>
            )}
            {logs.map((log, idx) => (
              <div key={idx} className={`${LOG_COLORS[log.level].text}`}>
                {LOG_PREFIXES[log.level]}{log.message}
              </div>
            ))}
          </div>
        </div>

        {/* 异常数据区域 */}
        {showMismatches && mismatches.length > 0 && (
          <div className="px-6 pb-4">
            {/* 告警提示 */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-3">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="text-orange-500 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-orange-800 mb-1">对账信息不匹配告警</p>
                  <p className="text-xs text-orange-700">
                    以下商户的三方登记信息（商户名称、营业执照号、法人身份证号）与系统本地数据存在差异，
                    已暂停自动更新。请选择将要更新的商户后进行手动核验。
                  </p>
                </div>
              </div>
            </div>

            {/* 异常列表头部 */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mismatches.every((m) => m.confirmed)}
                    onChange={handleConfirmAll}
                    className="w-3.5 h-3.5 accent-primary-500"
                  />
                  全选
                </label>
                <span className="text-xs text-gray-400">
                  已选择 {mismatches.filter((m) => m.confirmed).length}/{mismatches.length}
                </span>
              </div>
              <button
                onClick={() =>
                  setMismatches((prev) => prev.map((m) => ({ ...m, confirmed: false })))
                }
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                取消确认并开票已选
              </button>
            </div>

            {/* 异常列表 */}
            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {mismatches.map((item) => (
                <div key={item.id} className="border border-orange-200 rounded-lg p-3 bg-white">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.confirmed}
                        onChange={() => handleConfirmMismatch(item.id)}
                        className="w-3.5 h-3.5 accent-primary-500 cursor-pointer"
                      />
                      <span className="text-sm font-medium text-gray-800">{item.localName}</span>
                    </div>
                    <button
                      onClick={() => handleConfirmMismatch(item.id)}
                      className={`text-xs px-3 py-1 rounded transition-colors ${
                        item.confirmed
                          ? 'bg-green-50 text-green-700 border border-green-300'
                          : 'bg-blue-50 text-blue-600 border border-blue-300 hover:bg-blue-100'
                      }`}
                    >
                      {item.confirmed ? '已确认更新此单据' : '确认更新此单据'}
                    </button>
                  </div>

                  {/* 对比详情 */}
                  <div className="grid grid-cols-2 gap-3 mt-2 pl-7">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-gray-700">信息比对对照表（系统登记 vs 三方网关返回）</p>
                      <div className="text-xs space-y-0.5">
                        <p><span className="text-gray-500">商户名称：</span><span className="text-red-600 line-through">{item.localName}</span> <span className="text-green-600">{item.remoteName}</span></p>
                        <p><span className="text-gray-500">营业执照号码：</span><span className="text-red-600">{item.localBusinessLicense}</span></p>
                        <p><span className="text-gray-500">法人身份证号码：</span><span className="text-red-600">{item.localLegalPersonId}</span></p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-gray-700 opacity-0">占位</p>
                      <div className="text-xs space-y-0.5">
                        <p><span className="text-gray-500">商户编号：</span><span className="text-gray-900">{item.merchantId}</span></p>
                        <p><span className="text-gray-500">三方营业执照：</span><span className="text-green-600">{item.remoteBusinessLicense}</span></p>
                        <p><span className="text-gray-500">三方法人身份证：</span><span className="text-green-600">{item.remoteLegalPersonId}</span></p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 底部按钮 */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end">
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
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
