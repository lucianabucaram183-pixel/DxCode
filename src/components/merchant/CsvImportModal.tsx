import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Check,
  XCircle,
} from 'lucide-react';
import type { Merchant } from './MerchantDetailModal';
import { useAuthStore } from '../../store/useAuthStore';

export interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
  onBatchUpdate: (updated: Merchant[]) => void;
}

/** 总行返回的三方商户数据 */
interface ThirdPartyRecord {
  merchantId999: string; // 999 开头商户号
  merchantName: string; // 商户全称
  businessLicense: string; // 统一社会信用代码
  legalPerson: string; // 法人
  onboardingTime: string; // 入网时间
  aggregatedMerchantId: string; // 聚合商户号
  wechatMerchantId: string; // 微信子商户号
  alipayMerchantId: string; // 支付宝子商户号
  unionpayMerchantId: string; // 银联商户号
}

/** 匹配结果分类 */
type MatchResultType = 'matched' | 'abnormal' | 'unmatched';

interface MatchResult {
  id: string;
  record: ThirdPartyRecord;
  type: MatchResultType;
  reason?: string;
  /** 匹配上的系统商户（matched 时有效） */
  matchedMerchant?: Merchant;
}

/** 模拟总行商户信息同步接口返回数据，键为 999 开头商户号 */
const mockHeadOfficeData: Record<string, ThirdPartyRecord> = {
  '999800000067': {
    merchantId999: '999800000067',
    merchantName: '商户67',
    businessLicense: '91410100MA1ABCD670X',
    legalPerson: '人67',
    onboardingTime: '2026-07-01 09:08:00',
    aggregatedMerchantId: '1067',
    wechatMerchantId: 'wx6700000001',
    alipayMerchantId: '208800000000670',
    unionpayMerchantId: '802000000067',
  },
  '999800000068': {
    merchantId999: '999800000068',
    merchantName: '商户68',
    businessLicense: '91410100MA1ABCD680X',
    legalPerson: '人68',
    onboardingTime: '2026-07-02 09:09:00',
    aggregatedMerchantId: '1068',
    wechatMerchantId: 'wx6800000002',
    alipayMerchantId: '208800000000680',
    unionpayMerchantId: '802000000068',
  },
};

/** 轮询调用总行商户信息同步接口（模拟，随机延迟） */
function fetchHeadOfficeMerchant(merchantId999: string): Promise<ThirdPartyRecord | null> {
  return new Promise((resolve) => {
    const delay = 300 + Math.floor(Math.random() * 500);
    setTimeout(() => {
      resolve(mockHeadOfficeData[merchantId999] ?? null);
    }, delay);
  });
}

/** 步骤定义 */
const STEPS = [
  { key: 'upload', label: '上传与解析' },
  { key: 'match', label: '匹配校验' },
  { key: 'cover', label: '覆盖与三方配置' },
  { key: 'done', label: '完成' },
] as const;

/** 三方配置任务状态 */
type TaskStatus = {
  status: 'pending' | 'running' | 'success' | 'failed';
  reason?: string;
};
interface SyncResult {
  merchant: Merchant;
  coverOk: boolean;
  wechat: TaskStatus;
  xingye: TaskStatus;
  alipay: TaskStatus;
  needAlipay: boolean; // 设备类型是否包含「碰一下云音箱」
  selected: boolean;
}
type SyncResultMap = Record<string, SyncResult>;

function runWechatAppId(m: Merchant): Promise<TaskStatus> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (Math.random() < 0.25) {
        resolve({ status: 'failed', reason: '微信网关超时，配置未生效' });
      } else {
        resolve({ status: 'success' });
      }
    }, 300 + Math.random() * 400);
  });
}
function runXingyeReport(m: Merchant): Promise<TaskStatus> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (Math.random() < 0.25) {
        resolve({ status: 'failed', reason: '兴业报备接口返回失败：商户资料不完整' });
      } else {
        resolve({ status: 'success' });
      }
    }, 300 + Math.random() * 400);
  });
}
function runAlipayBind(m: Merchant): Promise<TaskStatus> {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (Math.random() < 0.25) {
        resolve({ status: 'failed', reason: '支付宝终端绑定失败：设备未激活' });
      } else {
        resolve({ status: 'success' });
      }
    }, 300 + Math.random() * 400);
  });
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export default function CsvImportModal({ open, onClose, merchants, onBatchUpdate }: CsvImportModalProps) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';

  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [records, setRecords] = useState<ThirdPartyRecord[]>([]); // 总行返回的数据
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [polling, setPolling] = useState(false);

  // 覆盖与三方配置阶段
  const [syncResults, setSyncResults] = useState<SyncResultMap>({});
  const [doneCount, setDoneCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [coverDone, setCoverDone] = useState(false);
  const [coverTime, setCoverTime] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  /** 解析 CSV 文本，按表头别名映射到 ThirdPartyRecord */
  function parseCsv(text: string): ThirdPartyRecord[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim());
    const colIndex = (aliases: string[]) =>
      headers.findIndex((h) => aliases.some((a) => h === a || h.includes(a)));
    const idx = {
      merchantId999: colIndex(['商户号', 'merchantId999', '999商户号']),
      merchantName: colIndex(['商户全称', 'merchantName', '商户名称']),
      businessLicense: colIndex(['统一社会信用代码', 'businessLicense', '证件号码', '证件号']),
      legalPerson: colIndex(['法人', 'legalPerson']),
      onboardingTime: colIndex(['入网时间', 'onboardingTime']),
      aggregatedMerchantId: colIndex(['聚合商户号', 'aggregatedMerchantId']),
      wechatMerchantId: colIndex(['微信子商户号', 'wechatMerchantId']),
      alipayMerchantId: colIndex(['支付宝子商户号', 'alipayMerchantId']),
      unionpayMerchantId: colIndex(['银联商户号', 'unionpayMerchantId']),
    };
    const get = (arr: string[], i: number) => (i >= 0 ? (arr[i] ?? '').trim() : '');
    const out: ThirdPartyRecord[] = [];
    for (let r = 1; r < lines.length; r++) {
      const arr = lines[r].split(',');
      const merchantId999 = get(arr, idx.merchantId999);
      if (!merchantId999.startsWith('999')) continue; // 仅处理 999 开头商户号
      out.push({
        merchantId999,
        merchantName: get(arr, idx.merchantName),
        businessLicense: get(arr, idx.businessLicense),
        legalPerson: get(arr, idx.legalPerson),
        onboardingTime: get(arr, idx.onboardingTime),
        aggregatedMerchantId: get(arr, idx.aggregatedMerchantId),
        wechatMerchantId: get(arr, idx.wechatMerchantId),
        alipayMerchantId: get(arr, idx.alipayMerchantId),
        unionpayMerchantId: get(arr, idx.unionpayMerchantId),
      });
    }
    return out;
  }

  /** 步骤1：选择文件 → 解析 → 轮询总行接口 */
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPolling(true);
    setStep(0);
    const text = await file.text();
    const parsed = parseCsv(text);
    const polled: ThirdPartyRecord[] = [];
    for (const rec of parsed) {
      const res = await fetchHeadOfficeMerchant(rec.merchantId999);
      if (res) polled.push(res);
    }
    setRecords(polled);
    setPolling(false);
    // 进入匹配校验
    buildMatchResults(polled);
    setStep(1);
  }

  /** 步骤2：根据 商户全称 + 统一社会信用代码 匹配系统商户（且审核状态为终审中） */
  function buildMatchResults(recs: ThirdPartyRecord[]) {
    const results: MatchResult[] = recs.map((rec, i) => {
      const nameHit = merchants.filter((m) => m.merchantName === rec.merchantName);
      const licenseHit = merchants.filter((m) => m.businessLicense === rec.businessLicense);
      // 完全匹配：名称 + 证件号 + 终审中
      const fullHit = merchants.find(
        (m) => m.merchantName === rec.merchantName && m.businessLicense === rec.businessLicense && m.auditStatus === '终审中'
      );
      if (fullHit) {
        return { id: `r${i}`, record: rec, type: 'matched', matchedMerchant: fullHit };
      }
      // 名称或证件号任一匹配上 → 异常（字段不匹配）
      if (nameHit.length > 0 || licenseHit.length > 0) {
        let reason = '字段不匹配：';
        if (nameHit.length > 0) reason += '系统内存在相同商户名称但统一社会信用代码不一致；';
        if (licenseHit.length > 0) reason += '系统内存在相同统一社会信用代码但商户名称不一致；';
        const nonFinal = (nameHit.concat(licenseHit)).find((m) => m.auditStatus !== '终审中');
        if (nonFinal) reason += `（匹配到的系统商户审核状态为「${nonFinal.auditStatus}」，非「终审中」）`;
        return { id: `r${i}`, record: rec, type: 'abnormal', reason: reason.replace(/；$/, '。') };
      }
      // 都没有匹配上 → 未匹配商户
      return { id: `r${i}`, record: rec, type: 'unmatched', reason: '系统内未找到名称与统一社会信用代码均匹配的商户' };
    });
    setMatchResults(results);
  }

  const matchedList = matchResults.filter((r) => r.type === 'matched');
  const abnormalList = matchResults.filter((r) => r.type === 'abnormal');
  const unmatchedList = matchResults.filter((r) => r.type === 'unmatched');

  /** 步骤3：覆盖 + 三方配置 */
  async function handleCover() {
    if (matchedList.length === 0) return;
    const time = nowStr();
    setCoverTime(time);
    // 构造覆盖后的商户数据（三方字段覆盖系统字段，审核状态置为审核通过）
    const updatedMerchants: Merchant[] = matchedList.map((r) => {
      const target = r.matchedMerchant!;
      return {
        ...target,
        aggregatedMerchantId: r.record.aggregatedMerchantId || target.aggregatedMerchantId,
        thirdPartyMerchantId: r.record.merchantId999.replace('999', ''),
        legalPerson: r.record.legalPerson,
        onboardingTime: r.record.onboardingTime,
        businessLicense: r.record.businessLicense,
        wechatMerchantId: r.record.wechatMerchantId,
        alipayMerchantId: r.record.alipayMerchantId,
        unionpayMerchantId: r.record.unionpayMerchantId,
        auditStatus: '审核通过',
        coverTime: time,
        coverOperator: operator,
      } as Merchant;
    });

    // 先回调，将覆盖数据写入系统
    onBatchUpdate(updatedMerchants);

    // 初始化三方配置结果
    const init: SyncResultMap = {};
    updatedMerchants.forEach((m) => {
      init[m.id] = {
        merchant: m,
        coverOk: true,
        wechat: { status: 'pending' },
        xingye: { status: 'pending' },
        alipay: { status: 'pending' },
        needAlipay: (m.deviceInfo ?? '').includes('碰一下云音箱'),
        selected: false,
      };
    });
    setSyncResults(init);
    setDoneCount(0);
    setSyncing(true);
    setStep(2);

    // 逐个商户执行三步配置
    for (const m of updatedMerchants) {
      const cur = { ...init[m.id] };
      // 1. 微信 AppID 配置
      cur.wechat = { status: 'running' };
      setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], wechat: cur.wechat } }));
      cur.wechat = await runWechatAppId(m);
      setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], wechat: cur.wechat } }));
      // 2. 兴业报备
      cur.xingye = { status: 'running' };
      setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], xingye: cur.xingye } }));
      cur.xingye = await runXingyeReport(m);
      setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], xingye: cur.xingye } }));
      // 3. 支付宝终端绑定（仅碰一下云音箱）
      if (cur.needAlipay) {
        cur.alipay = { status: 'running' };
        setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], alipay: cur.alipay } }));
        cur.alipay = await runAlipayBind(m);
      } else {
        cur.alipay = { status: 'success', reason: '该设备类型不符合要求，无需终端绑定' };
      }
      setSyncResults((prev) => ({ ...prev, [m.id]: { ...prev[m.id], alipay: cur.alipay, coverOk: cur.coverOk } }));
      setDoneCount((c) => c + 1);
    }
    setSyncing(false);
    setCoverDone(true);
    setStep(3);
  }

  function toggleSelect(id: string) {
    setSyncResults((prev) => ({ ...prev, [id]: { ...prev[id], selected: !prev[id].selected } }));
  }
  function toggleSelectFailed() {
    setSyncResults((prev) => {
      const allFailedSelected = (Object.values(prev) as SyncResult[]).every(
        (r) => (r.wechat.status === 'failed' || r.xingye.status === 'failed' || (r.needAlipay && r.alipay.status === 'failed')) ? r.selected : true
      );
      const next: SyncResultMap = {};
      for (const [k, v] of Object.entries(prev) as [string, SyncResult][]) {
        const failed = v.wechat.status === 'failed' || v.xingye.status === 'failed' || (v.needAlipay && v.alipay.status === 'failed');
        next[k] = { ...v, selected: failed ? !allFailedSelected : v.selected };
      }
      return next;
    });
  }
  function exportFailed() {
    const failed = (Object.values(syncResults) as SyncResult[]).filter(
      (r) => r.wechat.status === 'failed' || r.xingye.status === 'failed' || (r.needAlipay && r.alipay.status === 'failed')
    );
    const selected = failed.filter((r) => r.selected);
    const rows = (selected.length > 0 ? selected : failed).map((r) => [
      r.merchant.id,
      r.merchant.merchantName,
      r.merchant.aggregatedMerchantId,
      r.wechat.status === 'failed' ? `微信AppID配置失败：${r.wechat.reason ?? ''}` : '',
      r.xingye.status === 'failed' ? `兴业报备失败：${r.xingye.reason ?? ''}` : '',
      r.needAlipay && r.alipay.status === 'failed' ? `支付宝终端绑定失败：${r.alipay.reason ?? ''}` : '',
    ]);
    downloadCsv('三方配置异常数据.csv', [['商户ID', '商户名称', '聚合商户号', '微信配置异常', '兴业报备异常', '支付宝绑定异常'], ...rows]);
  }

  /** 异常/未匹配数据导出（步骤2） */
  function exportExceptions() {
    const rows = [...abnormalList, ...unmatchedList].map((r) => [
      r.record.merchantId999,
      r.record.merchantName,
      r.record.businessLicense,
      r.type === 'abnormal' ? '字段/状态异常' : '未匹配',
      r.reason ?? '',
    ]);
    downloadCsv('导入异常数据.csv', [['999商户号', '商户全称', '统一社会信用代码', '类型', '原因'], ...rows]);
  }

  function resetAndClose() {
    setStep(0);
    setFileName('');
    setRecords([]);
    setMatchResults([]);
    setSyncResults({});
    setDoneCount(0);
    setCoverDone(false);
    setCoverTime('');
    onClose();
  }

  const total = matchedList.length;
  const progress = total > 0 ? Math.floor((doneCount / total) * 100) : 0;

  function renderStepContent() {
    if (step === 0) {
      return (
        <div className="py-10 text-center">
          <UploadCloud className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="mb-1 text-sm text-slate-600 dark:text-zinc-400">请选择 CSV 文件（仅支持 .csv）</p>
          <p className="mb-4 text-xs text-slate-400">系统将解析 999 开头商户号并轮询总行商户信息同步接口</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <UploadCloud size={14} className="mr-1.5" />
            选择 CSV 文件
          </button>
          {polling && <p className="mt-4 text-sm text-blue-600">正在解析并轮询总行接口…</p>}
        </div>
      );
    }

    if (step === 1) {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-900/20">
              <div className="text-2xl font-bold text-emerald-600">{matchedList.length}</div>
              <div className="text-xs text-slate-500">匹配成功</div>
            </div>
            <div className="rounded-lg bg-red-50 p-3 dark:bg-red-900/20">
              <div className="text-2xl font-bold text-red-600">{abnormalList.length}</div>
              <div className="text-xs text-slate-500">字段/状态异常</div>
            </div>
            <div className="rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
              <div className="text-2xl font-bold text-amber-600">{unmatchedList.length}</div>
              <div className="text-xs text-slate-500">未匹配商户</div>
            </div>
          </div>

          {matchedList.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-semibold text-slate-700 dark:text-zinc-300">匹配成功（可覆盖）</h4>
              <div className="max-h-40 overflow-auto rounded border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-800">
                    <tr>
                      <th className="px-3 py-2">999商户号</th>
                      <th className="px-3 py-2">商户全称</th>
                      <th className="px-3 py-2">系统商户（名称 + 聚合商户号）</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matchedList.map((r) => (
                      <tr key={r.id} className="border-t">
                        <td className="px-3 py-2">{r.record.merchantId999}</td>
                        <td className="px-3 py-2">{r.record.merchantName}</td>
                        <td className="px-3 py-2">{`${r.matchedMerchant!.merchantName}（${r.matchedMerchant!.aggregatedMerchantId}）`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(abnormalList.length > 0 || unmatchedList.length > 0) && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-red-600">异常 / 未匹配数据</h4>
                <button onClick={exportExceptions} className="inline-flex items-center rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50">
                  <AlertTriangle size={12} className="mr-1" />导出异常
                </button>
              </div>
              <div className="max-h-40 overflow-auto rounded border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-800">
                    <tr>
                      <th className="px-3 py-2">999商户号</th>
                      <th className="px-3 py-2">商户全称</th>
                      <th className="px-3 py-2">统一社会信用代码</th>
                      <th className="px-3 py-2">类型</th>
                      <th className="px-3 py-2">原因</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...abnormalList, ...unmatchedList].map((r) => (
                      <tr key={r.id} className="border-t">
                        <td className="px-3 py-2">{r.record.merchantId999}</td>
                        <td className="px-3 py-2">{r.record.merchantName}</td>
                        <td className="px-3 py-2">{r.record.businessLicense}</td>
                        <td className="px-3 py-2 text-red-600">{r.type === 'abnormal' ? '字段/状态异常' : '未匹配'}</td>
                        <td className="px-3 py-2 text-red-500">{r.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {matchedList.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">没有可覆盖的匹配商户，请修正数据后重新导入。</p>
          )}
        </div>
      );
    }

    if (step === 2 || step === 3) {
      const list = Object.values(syncResults) as SyncResult[];
      return (
        <div className="space-y-3">
          {step === 2 && (
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>正在轮询三方支付网关状态（总进度）：已完成 {doneCount} / 共 {total} 家</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded bg-slate-200 dark:bg-zinc-700">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-900/20">
              <CheckCircle2 size={16} className="mr-1 inline" />
              覆盖完成。覆盖时间：{coverTime}，操作人：{operator}
            </div>
          )}

          <div className="max-h-72 overflow-auto rounded border">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 dark:bg-zinc-800">
                <tr>
                  <th className="px-2 py-2">商户</th>
                  <th className="px-2 py-2">微信AppID配置</th>
                  <th className="px-2 py-2">兴业报备</th>
                  <th className="px-2 py-2">支付宝终端绑定</th>
                  <th className="px-2 py-2">勾选</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const failed =
                    r.wechat.status === 'failed' || r.xingye.status === 'failed' || (r.needAlipay && r.alipay.status === 'failed');
                  return (
                    <tr key={r.merchant.id} className={`border-t ${failed ? 'bg-red-50' : ''}`}>
                      <td className="px-2 py-2">{`${r.merchant.merchantName}（${r.merchant.aggregatedMerchantId}）`}</td>
                      <td className="px-2 py-2">
                        <TaskCell s={r.wechat} label="微信AppID配置" />
                      </td>
                      <td className="px-2 py-2">
                        <TaskCell s={r.xingye} label="兴业报备" />
                      </td>
                      <td className="px-2 py-2">
                        <TaskCell s={r.alipay} label="支付宝终端绑定" />
                      </td>
                      <td className="px-2 py-2">
                        <input type="checkbox" checked={r.selected} onChange={() => toggleSelect(r.merchant.id)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {step === 3 && (
            <div className="flex items-center justify-between">
              <button onClick={toggleSelectFailed} className="text-xs text-slate-500 underline">
                全选失败项
              </button>
              <button onClick={exportFailed} className="inline-flex items-center rounded border border-red-300 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50">
                <AlertTriangle size={12} className="mr-1" />导出异常数据
              </button>
            </div>
          )}
        </div>
      );
    }
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-zinc-900">
        {/* 头部 + 步骤条 */}
        <div className="border-b px-6 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-800 dark:text-zinc-100">导入三方商户信息</h3>
            <button onClick={resetAndClose} className="text-slate-400 hover:text-slate-600">
              <X size={18} />
            </button>
          </div>
          <div className="flex items-center">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className="flex items-center">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      i <= step ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500 dark:bg-zinc-700'
                    }`}
                  >
                    {i < step ? <Check size={14} /> : i + 1}
                  </div>
                  <span className={`ml-2 text-xs ${i <= step ? 'text-blue-600' : 'text-slate-400'}`}>{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`mx-3 h-px flex-1 ${i < step ? 'bg-blue-600' : 'bg-slate-200 dark:bg-zinc-700'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto px-6 py-4">{renderStepContent()}</div>

        {/* 底部操作 */}
        <div className="flex justify-between border-t px-6 py-3">
          <button
            onClick={resetAndClose}
            className="rounded-md border px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            关闭
          </button>
          {step === 1 && (
            <button
              onClick={handleCover}
              disabled={matchedList.length === 0 || syncing}
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              覆盖并更新三方商户信息
              <ChevronRight size={14} className="ml-1" />
            </button>
          )}
          {step === 3 && (
            <button onClick={resetAndClose} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              完成
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function TaskCell({ s, label }: { s: TaskStatus; label: string }) {
  if (s.status === 'pending') return <span className="text-slate-400">待处理</span>;
  if (s.status === 'running') return <span className="text-blue-500">处理中…</span>;
  if (s.status === 'success')
    return (
      <span className="inline-flex items-center text-emerald-600">
        <CheckCircle2 size={12} className="mr-1" />
        {s.reason ?? '成功'}
      </span>
    );
  return (
    <span className="inline-flex items-center text-red-600" title={s.reason}>
      <XCircle size={12} className="mr-1" />
      失败：{s.reason}
    </span>
  );
}
