import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  UploadCloud,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Check,
  XCircle,
  ChevronDown,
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
  /** 未匹配原因标注（非 999 开头 / 总行查无此商户） */
  skipReason?: string;
}

/** 匹配结果分类 */
type MatchResultType = 'matched' | 'abnormal' | 'unmatched';

/** 匹配维度 */
type MatchField = 'merchantName' | 'businessLicense' | 'auditStatus';

/** 异常候选：系统商户 + 该候选对应的异常原因 */
interface CandidateOption {
  merchant: Merchant;
  /** 该候选商户的异常原因，如 ['统一社会信用代码未匹配上', '审核状态未匹配上'] */
  reasons: string[];
}

interface MatchResult {
  id: string;
  record: ThirdPartyRecord;
  type: MatchResultType;
  /** 异常原因：未匹配上的字段中文名列表，如 ['商户名称未匹配上', '审核状态未匹配上'] */
  unmatchedFields?: string[];
  /** 名称或证件号匹配上的系统商户候选（abnormal 时用于手动匹配，每条候选附带各自异常原因） */
  candidates?: CandidateOption[];
  /** 匹配上的系统商户（matched 时有效；异常手动匹配成功后填入） */
  matchedMerchant?: Merchant;
  /** 异常是否已被手动成功匹配 */
  manualMatched?: boolean;
}

/** 模拟总行商户信息同步接口返回数据，键为 999 开头商户号 */
const mockHeadOfficeData: Record<string, ThirdPartyRecord> = {
  '999800000067': {
    merchantId999: '999800000067',
    merchantName: '南宁东盟跨境贸易公司',
    businessLicense: '91410100MA1ABCD670X',
    legalPerson: '人67',
    onboardingTime: '2026-07-01 09:08:00',
    aggregatedMerchantId: '6574839208657483',
    wechatMerchantId: 'wx6700000001',
    alipayMerchantId: '208800000000670',
    unionpayMerchantId: '802000000067',
  },
  '999800000068': {
    merchantId999: '999800000068',
    merchantName: '柳州汽车制造配套公司',
    businessLicense: '91410100MA1ABCD680X',
    legalPerson: '人68',
    onboardingTime: '2026-07-02 09:09:00',
    aggregatedMerchantId: '3849201763384920',
    wechatMerchantId: 'wx6800000002',
    alipayMerchantId: '208800000000680',
    unionpayMerchantId: '802000000068',
  },
  // [TEST-DATA] 自测导入三方商户信息用，覆盖匹配/异常/未匹配各类分支，详见测试 CSV
  '999800000101': { merchantId999: '999800000101', merchantName: '儋州热带农业公司', businessLicense: 'L101TESTCODE', legalPerson: '人101', onboardingTime: '2026-08-01 10:00:00', aggregatedMerchantId: '1928374659192837', wechatMerchantId: 'wx1010000001', alipayMerchantId: '208800000000101', unionpayMerchantId: '802000000101' },
  '999800000102': { merchantId999: '999800000102', merchantName: '商户102名称不符', businessLicense: 'L102TESTCODE', legalPerson: '人102', onboardingTime: '2026-08-02 10:00:00', aggregatedMerchantId: '6574839209657483', wechatMerchantId: 'wx1020000002', alipayMerchantId: '208800000000102', unionpayMerchantId: '802000000102' },
  '999800000103': { merchantId999: '999800000103', merchantName: '五指山生态旅游公司', businessLicense: 'L103TESTCODE', legalPerson: '人103', onboardingTime: '2026-08-03 10:00:00', aggregatedMerchantId: '3849201764384920', wechatMerchantId: 'wx1030000003', alipayMerchantId: '208800000000103', unionpayMerchantId: '802000000103' },
  '999800000104': { merchantId999: '999800000104', merchantName: '文昌航天旅游公司', businessLicense: 'L104TESTCODE', legalPerson: '人104', onboardingTime: '2026-08-04 10:00:00', aggregatedMerchantId: '7260918382726091', wechatMerchantId: 'wx1040000004', alipayMerchantId: '208800000000104', unionpayMerchantId: '802000000104' },
  '999800000105': { merchantId999: '999800000105', merchantName: '北海海洋渔业公司', businessLicense: 'L105TESTCODE', legalPerson: '人105', onboardingTime: '2026-08-05 10:00:00', aggregatedMerchantId: '5647382919564738', wechatMerchantId: 'wx1050000005', alipayMerchantId: '208800000000105', unionpayMerchantId: '802000000105' },
  '999800000106': { merchantId999: '999800000106', merchantName: '万宁冲浪旅游开发公司', businessLicense: 'L106TESTCODE', legalPerson: '人106', onboardingTime: '2026-08-06 10:00:00', aggregatedMerchantId: '5647382920564738', wechatMerchantId: 'wx1060000006', alipayMerchantId: '208800000000106', unionpayMerchantId: '802000000106' },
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

  // 异常数据勾选（用于导出）
  const [selectedAbnormalIds, setSelectedAbnormalIds] = useState<Set<string>>(new Set());
  // 未匹配数据勾选（用于导出）
  const [selectedUnmatchedIds, setSelectedUnmatchedIds] = useState<Set<string>>(new Set());

  // 规则说明展开/收起
  const [rulesExpanded, setRulesExpanded] = useState(true);

  // 分页状态
  const PAGE_SIZE = 5;
  const [matchedPage, setMatchedPage] = useState(1);
  const [abnormalPage, setAbnormalPage] = useState(1);
  const [unmatchedPage, setUnmatchedPage] = useState(1);
  const [autoMatchedPage, setAutoMatchedPage] = useState(1);
  const [syncPage, setSyncPage] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  /** 解析 CSV 文本，按表头别名映射到 ThirdPartyRecord */
  function parseCsv(text: string): ThirdPartyRecord[] {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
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
      // 非 999 开头商户号不再静默跳过：标注原因，计入未匹配列表（不轮询总行）
      if (!merchantId999.startsWith('999')) {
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
          skipReason: '商户号非 999 开头，无法查询总行数据',
        });
        continue;
      }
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
      // 非 999 开头记录已标注原因，直接计入，无需轮询总行
      if (rec.skipReason) {
        polled.push(rec);
        continue;
      }
      const res = await fetchHeadOfficeMerchant(rec.merchantId999);
      if (res) {
        polled.push(res);
      } else {
        // 总行查无此商户：标注原因，计入未匹配列表
        polled.push({ ...rec, skipReason: '总行查无此商户' });
      }
    }
    setRecords(polled);
    setPolling(false);
    // 进入匹配校验
    buildMatchResults(polled);
    setStep(1);
  }

  /** 步骤2：根据 商户全称 + 统一社会信用代码 匹配系统商户（且审核状态为终审中）
   *
   * 匹配规则：
   * - 完全匹配（名称+证件号+终审中）→ matched
   * - 至少匹配1个维度且不属于两个例外 → abnormal（异常候选）
   * - 例外1：只有审核状态一致（名称和证件号都不一致）→ unmatched
   * - 例外2：只有商户名称一致（证件号不一致，审核状态非终审中）→ unmatched
   * - 其余0个维度匹配 → unmatched
   */
  function buildMatchResults(recs: ThirdPartyRecord[]) {
    const results: MatchResult[] = recs.map((rec, i) => {
      // 无法从总行获取数据的记录（非 999 开头 / 总行查无）直接归为未匹配并标注原因
      if (rec.skipReason) {
        return { id: `r${i}`, record: rec, type: 'unmatched', unmatchedFields: [rec.skipReason] };
      }

      // 对每条系统商户计算三维度匹配情况
      const merchantMatches = merchants.map((m) => {
        const nameMatch = m.merchantName === rec.merchantName;
        const licenseMatch = m.businessLicense === rec.businessLicense;
        const statusMatch = m.auditStatus === '终审中';
        return { merchant: m, nameMatch, licenseMatch, statusMatch };
      });

      // 完全匹配
      const fullHit = merchantMatches.find(
        (mm) => mm.nameMatch && mm.licenseMatch && mm.statusMatch
      );
      if (fullHit) {
        return { id: `r${i}`, record: rec, type: 'matched', matchedMerchant: fullHit.merchant };
      }

      // 至少匹配1个维度的商户
      const partialMatches = merchantMatches.filter(
        (mm) => mm.nameMatch || mm.licenseMatch || mm.statusMatch
      );

      // 分类：异常候选（排除两个例外）
      const abnormalCandidates: CandidateOption[] = [];

      for (const mm of partialMatches) {
        const matchCount = [mm.nameMatch, mm.licenseMatch, mm.statusMatch].filter(Boolean).length;

        if (matchCount === 1) {
          // 只匹配1个维度：判断是否是例外
          if (mm.statusMatch && !mm.nameMatch && !mm.licenseMatch) {
            // 例外1：只有审核状态一致 → 未匹配，跳过
            continue;
          }
          if (mm.nameMatch && !mm.licenseMatch && !mm.statusMatch) {
            // 例外2：只有名称一致，证件号不一致，审核状态非终审中 → 未匹配，跳过
            continue;
          }
          // license only：异常
          const reasons: string[] = [];
          if (!mm.nameMatch) reasons.push('商户名称未匹配上');
          if (!mm.licenseMatch) reasons.push('统一社会信用代码未匹配上');
          if (!mm.statusMatch) reasons.push('审核状态未匹配上');
          abnormalCandidates.push({ merchant: mm.merchant, reasons });
        } else if (matchCount === 2) {
          // 匹配2个维度：均为异常
          const reasons: string[] = [];
          if (!mm.nameMatch) reasons.push('商户名称未匹配上');
          if (!mm.licenseMatch) reasons.push('统一社会信用代码未匹配上');
          if (!mm.statusMatch) reasons.push('审核状态未匹配上');
          abnormalCandidates.push({ merchant: mm.merchant, reasons });
        }
      }

      if (abnormalCandidates.length > 0) {
        // 有异常候选 → 异常记录
        // 多个候选默认空，单个候选直接显示该候选原因
        const unmatchedFields = abnormalCandidates.length === 1 ? abnormalCandidates[0].reasons : [];
        return {
          id: `r${i}`,
          record: rec,
          type: 'abnormal',
          unmatchedFields,
          candidates: abnormalCandidates,
        };
      }

      // 无异常候选 → 未匹配（含0匹配、例外1、例外2）
      return { id: `r${i}`, record: rec, type: 'unmatched', unmatchedFields: ['系统内查询不到该商户信息'] };
    });
    setMatchResults(results);
  }

  /** 异常数据手动匹配：选择候选商户（或手动补填未匹配字段） */
  function handleManualMatch(id: string, merchantId: string) {
    setMatchResults((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        // 空值表示取消匹配
        if (!merchantId) {
          // 恢复默认：多个候选时空，单个候选时显示该候选原因
          const defaultFields = r.candidates?.length === 1 ? r.candidates[0].reasons : [];
          return { ...r, matchedMerchant: undefined, manualMatched: false, unmatchedFields: defaultFields };
        }
        const picked = r.candidates?.find((c) => c.merchant.id === merchantId);
        if (!picked) return r;
        // 绑定候选商户，同时联动更新异常原因列
        return {
          ...r,
          matchedMerchant: picked.merchant,
          manualMatched: true,
          unmatchedFields: picked.reasons,
        };
      })
    );
  }

  /** 获取可覆盖的匹配列表（含自动匹配 + 手动匹配成功） */
  function getCoverableList(): MatchResult[] {
    return matchResults.filter((r) => {
      if (r.type === 'matched') return true;
      if (r.type === 'abnormal' && r.manualMatched) return true;
      return false;
    });
  }

  const matchedList = getCoverableList();
  const autoMatchedList = matchResults.filter((r) => r.type === 'matched'); // 仅自动匹配，用于「匹配成功」展示
  const abnormalList = matchResults.filter((r) => r.type === 'abnormal');
  const unmatchedList = matchResults.filter((r) => r.type === 'unmatched');

  /** 已手动匹配的异常数据数量 */
  const abnormalManualCount = abnormalList.filter((r) => r.manualMatched).length;

  /** 异常数据勾选切换 */
  function toggleAbnormalSelection(id: string) {
    setSelectedAbnormalIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  /** 异常数据全选/取消全选 */
  function toggleSelectAllAbnormal() {
    setSelectedAbnormalIds((prev) => {
      if (prev.size === abnormalList.length) return new Set();
      return new Set(abnormalList.map((r) => r.id));
    });
  }

  /** 从异常数据中移除一条记录 */
  function removeAbnormalRecord(id: string) {
    setMatchResults((prev) => prev.filter((r) => r.id !== id));
    setSelectedAbnormalIds((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }

  /** 导出未匹配商户数据 */
  function exportUnmatched() {
    const selected = unmatchedList.filter((r) => selectedUnmatchedIds.has(r.id));
    if (selected.length === 0) return;
    const rows: string[][] = [['999商户号', '商户全称', '统一社会信用代码', '原因']];
    selected.forEach((r) =>
      rows.push([r.record.merchantId999, r.record.merchantName, r.record.businessLicense, r.unmatchedFields?.join('；') ?? ''])
    );
    downloadCsv(`未匹配商户数据_${nowStr().replace(/[:\s]/g, '-')}.csv`, rows);
  }

  /** 未匹配数据勾选切换 */
  function toggleUnmatchedSelection(id: string) {
    setSelectedUnmatchedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  /** 未匹配数据全选/取消全选 */
  function toggleSelectAllUnmatched() {
    setSelectedUnmatchedIds((prev) => {
      if (prev.size === unmatchedList.length) return new Set();
      return new Set(unmatchedList.map((r) => r.id));
    });
  }

  /** 分页组件（始终渲染，total<=1时仅显示条数） */
  function Pagination({ total, page, setPage }: { total: number; page: number; setPage: (p: number) => void }) {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    return (
      <div className="mt-1 flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500 dark:border-zinc-800">
        <span className="font-medium">共 {total} 条</span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg px-2.5 py-1 transition-colors hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800">上一页</button>
            <span className="min-w-[40px] text-center font-medium">{page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-lg px-2.5 py-1 transition-colors hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800">下一页</button>
          </div>
        )}
      </div>
    );
  }

  /** 步骤3：覆盖 + 三方配置 */
  async function handleCover() {
    if (matchedList.length === 0) return;
    // 构造覆盖后的商户数据（三方字段覆盖系统字段，审核状态置为审核通过）
    const updatedMerchants: Merchant[] = matchedList.map((r) => {
      const target = r.matchedMerchant!;
      // 构造审计记录：固定含审核通过 + 三方商户号变更，名称/信用代码按实际变化追加
      const contentParts: string[] = [
        '审核状态更新为审核通过',
        `更新三方商户号为 ${r.record.merchantId999.replace('999', '')}`,
      ];
      if (r.record.merchantName && r.record.merchantName !== target.merchantName) {
        contentParts.push(`商户名称更新为 ${r.record.merchantName}`);
      }
      if (r.record.businessLicense && r.record.businessLicense !== target.businessLicense) {
        contentParts.push(`统一社会信用代码更新为 ${r.record.businessLicense}`);
      }
      const auditRecord = { time: nowStr(), content: contentParts.join('，'), operator };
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
        auditRecords: [...(target.auditRecords ?? []), auditRecord],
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
        cur.alipay = { status: 'success', reason: '无需终端绑定' };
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
    if (selected.length === 0) return;
    const rows = selected.map((r) => [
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
    const selected = abnormalList.filter((r) => selectedAbnormalIds.has(r.id));
    if (selected.length === 0) return;
    const rows: (string | null)[][] = [];
    selected.forEach((r) => {
      const cands = r.candidates ?? [];
      if (cands.length === 0) {
        rows.push([
          r.record.merchantId999,
          r.record.merchantName,
          r.record.businessLicense,
          '',
          '',
          r.unmatchedFields?.join('、') ?? '',
          operator,
        ]);
      } else {
        // 每个候选商户单独一行
        cands.forEach((c) => {
          rows.push([
            r.record.merchantId999,
            r.record.merchantName,
            r.record.businessLicense,
            c.merchant.merchantName,
            c.merchant.aggregatedMerchantId,
            c.reasons.join('、'),
            operator,
          ]);
        });
      }
    });
    downloadCsv('异常商户数据.csv', [['三方商户号', '三方商户名称', '统一社会信用代码', '多鑫商户名称', '聚合商户号', '异常原因', '操作账号'], ...rows]);
  }

  function resetAndClose() {
    setStep(0);
    setFileName('');
    setRecords([]);
    setMatchResults([]);
    setSyncResults({});
    setDoneCount(0);
    setCoverDone(false);
    onClose();
  }

  const total = matchedList.length;
  const progress = total > 0 ? Math.floor((doneCount / total) * 100) : 0;

  function renderStepContent() {
    if (step === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/30">
            <UploadCloud className="h-10 w-10 text-blue-500" />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.97]"
          >
            点击上传
          </button>
          {polling && (
            <div className="mt-5 flex items-center gap-2 text-sm text-blue-600">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3"/><path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
              正在解析并轮询总行接口…
            </div>
          )}
        </div>
      );
    }

    if (step === 1) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl bg-emerald-50 p-5 text-center shadow-sm dark:bg-emerald-900/20">
              <div className="text-3xl font-bold text-emerald-600">{autoMatchedList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">匹配成功</div>
            </div>
            <div className="rounded-2xl bg-red-50 p-5 text-center shadow-sm dark:bg-red-900/20">
              <div className="text-3xl font-bold text-red-600">{abnormalList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">字段/状态异常</div>
            </div>
            <div className="rounded-2xl bg-amber-50 p-5 text-center shadow-sm dark:bg-amber-900/20">
              <div className="text-3xl font-bold text-amber-600">{unmatchedList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">未匹配商户</div>
            </div>
          </div>

          {autoMatchedList.length > 0 && (
            <div>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <Check size={14} className="text-emerald-600" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">匹配成功（可覆盖）</h4>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                  共 {autoMatchedList.length} 条
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-emerald-100 shadow-sm dark:border-emerald-900/30">
                <table className="w-full text-left text-xs">
                  <thead className="bg-emerald-50/60 dark:bg-emerald-900/15">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">三方商户号</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">三方商户名称</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">多鑫商户名称（聚合商户号）</th>
                    </tr>
                  </thead>
                  <tbody>
                    {autoMatchedList.slice((autoMatchedPage - 1) * PAGE_SIZE, autoMatchedPage * PAGE_SIZE).map((r) => (
                      <tr key={r.id} className="border-t border-emerald-50 transition-colors hover:bg-emerald-50/40 dark:border-emerald-900/15 dark:hover:bg-emerald-900/10">
                        <td className="px-4 py-3 font-mono text-slate-700 dark:text-zinc-300">{r.record.merchantId999}</td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-200">{r.record.merchantName}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-zinc-400">
                          <span className="font-medium text-slate-700 dark:text-zinc-300">{r.matchedMerchant!.merchantName}</span>
                          <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
                            {r.matchedMerchant!.aggregatedMerchantId}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination total={autoMatchedList.length} page={autoMatchedPage} setPage={setAutoMatchedPage} />
              </div>
            </div>
          )}

          {(abnormalList.length > 0 || unmatchedList.length > 0) && (
            <div>
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-red-600">异常数据</h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    勾选需要导出的异常商户数据（仅用于导出，不影响是否覆盖），再点击右上角「导出异常商户数据」
                  </p>
                </div>
                <button
                  onClick={exportExceptions}
                  disabled={selectedAbnormalIds.size === 0}
                  className={`shrink-0 inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium transition-all ${selectedAbnormalIds.size === 0 ? 'cursor-not-allowed border border-slate-200 text-slate-400' : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700'}`}
                >
                  导出异常商户数据
                </button>
              </div>

              {/* 异常数据（至少 1 个字段匹配，可手动匹配） */}
              {abnormalList.length > 0 && (
                <div className="mb-5">
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="w-10 px-3 py-3"><input type="checkbox" checked={selectedAbnormalIds.size === abnormalList.length && abnormalList.length > 0} onChange={toggleSelectAllAbnormal} className="rounded" /></th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">多鑫商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">异常原因</th>
                          <th className="w-14 px-3 py-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {abnormalList.slice((abnormalPage - 1) * PAGE_SIZE, abnormalPage * PAGE_SIZE).map((r) => (
                          <tr key={r.id} className={`border-t transition-colors ${r.manualMatched ? 'border-l-4 border-l-emerald-500 bg-emerald-100/70 dark:bg-emerald-900/30' : 'border-slate-100 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'}`}>
                            <td className="px-3 py-3 text-center"><input type="checkbox" checked={selectedAbnormalIds.has(r.id)} onChange={() => toggleAbnormalSelection(r.id)} className="rounded" /></td>
                            <td className="px-4 py-3 whitespace-nowrap font-medium">{r.record.merchantId999}</td>
                            <td className="px-4 py-3 max-w-[200px] truncate" title={r.record.merchantName}>{r.record.merchantName}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <CandidateSelect
                                  candidates={r.candidates ?? []}
                                  value={r.matchedMerchant?.id ?? ''}
                                  placeholder="选择系统商户…"
                                  onChange={(id) => handleManualMatch(r.id, id)}
                                />
                                {r.manualMatched && (
                                  <button
                                    onClick={() => handleManualMatch(r.id, '')}
                                    className="shrink-0 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                                    title="取消匹配"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                              {r.manualMatched && (
                                <span className="mt-0.5 inline-block text-[11px] text-emerald-600">已手动匹配，将纳入覆盖</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600">{r.unmatchedFields?.join('；')}</td>
                            <td className="px-3 py-3 text-center">
                              <button
                                onClick={() => removeAbnormalRecord(r.id)}
                                className="rounded-full px-3 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20"
                              >移除</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Pagination total={abnormalList.length} page={abnormalPage} setPage={setAbnormalPage} />
                  </div>
                </div>
              )}

              {/* 未匹配数据（完全无匹配） */}
              {unmatchedList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-amber-600">未匹配数据</h5>
                      <p className="mt-0.5 text-xs text-slate-500">
                        勾选需要导出的未匹配商户数据，再点击右上角「导出未匹配商户数据」
                      </p>
                    </div>
                    <button
                      onClick={exportUnmatched}
                      disabled={selectedUnmatchedIds.size === 0}
                      className={`shrink-0 inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium transition-all ${selectedUnmatchedIds.size === 0 ? 'cursor-not-allowed border border-slate-200 text-slate-400' : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700'}`}
                    >
                      导出未匹配商户数据
                    </button>
                  </div>
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="w-10 px-3 py-3"><input type="checkbox" checked={selectedUnmatchedIds.size === unmatchedList.length && unmatchedList.length > 0} onChange={toggleSelectAllUnmatched} className="rounded" /></th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">统一社会信用代码</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unmatchedList.slice((unmatchedPage - 1) * PAGE_SIZE, unmatchedPage * PAGE_SIZE).map((r) => (
                          <tr key={r.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                            <td className="px-3 py-3 text-center"><input type="checkbox" checked={selectedUnmatchedIds.has(r.id)} onChange={() => toggleUnmatchedSelection(r.id)} className="rounded" /></td>
                            <td className="px-4 py-3 font-medium">{r.record.merchantId999}</td>
                            <td className="px-4 py-3 max-w-[200px] truncate" title={r.record.merchantName}>{r.record.merchantName}</td>
                            <td className="px-4 py-3">{r.record.businessLicense}</td>
                            <td className="px-4 py-3 text-amber-600">{r.unmatchedFields?.join('；')}</td>
                          </tr>
                        ))}
                  </tbody>
                </table>
                <Pagination total={unmatchedList.length} page={unmatchedPage} setPage={setUnmatchedPage} />
              </div>
            </div>
          )}
          </div>
          )}

          {matchedList.length === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">没有可覆盖的匹配商户，请修正数据后重新导入。</p>
          )}
        </div>
      );
    }

    if (step === 2 || step === 3) {
      const allSync = Object.values(syncResults) as SyncResult[];
      const list = allSync.slice((syncPage - 1) * PAGE_SIZE, syncPage * PAGE_SIZE);
      const selectedCount = list.filter((r) => r.selected).length;
      const allSelected = list.length > 0 && selectedCount === list.length;
      function toggleSelectAll() {
        const nextSelected = !allSelected;
        setSyncResults((prev) => {
          const next: SyncResultMap = {};
          for (const [k, v] of Object.entries(prev) as [string, SyncResult][]) {
            next[k] = { ...v, selected: nextSelected };
          }
          return next;
        });
      }
      return (
        <div className="space-y-5">
          {step === 2 && (
            <div>
              <div className="mb-2 flex justify-between text-xs font-medium text-slate-500">
                <span>正在轮询三方支付网关状态（总进度）：已完成 {doneCount} / 共 {total} 家</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-700">
                <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-700 shadow-sm dark:bg-emerald-900/20 dark:text-emerald-400">
              <CheckCircle2 size={18} />
              覆盖完成
            </div>
          )}

          <div className="max-h-80 overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                <tr>
                  <th className="px-4 py-3">
                    <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="rounded" />
                  </th>
                  <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">商户</th>
                  <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">微信AppID配置</th>
                  <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">兴业报备</th>
                  <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">支付宝终端绑定</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const failed =
                    r.wechat.status === 'failed' || r.xingye.status === 'failed' || (r.needAlipay && r.alipay.status === 'failed');
                  return (
                    <tr key={r.merchant.id} className={`border-t border-slate-100 transition-colors ${failed ? 'bg-red-50/70' : 'hover:bg-slate-50 dark:hover:bg-zinc-800/50'}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={r.selected} onChange={() => toggleSelect(r.merchant.id)} className="rounded" />
                      </td>
                      <td className="px-4 py-3 max-w-[200px] truncate font-medium" title={r.merchant.merchantName}>{`${r.merchant.merchantName}（${r.merchant.aggregatedMerchantId}）`}</td>
                      <td className="px-4 py-3">
                        <TaskCell s={r.wechat} label="微信AppID配置" />
                      </td>
                      <td className="px-4 py-3">
                        <TaskCell s={r.xingye} label="兴业报备" />
                      </td>
                      <td className="px-4 py-3">
                        <TaskCell s={r.alipay} label="支付宝终端绑定" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination total={allSync.length} page={syncPage} setPage={setSyncPage} />
          </div>

          {step === 3 && (
            <div className="flex items-center justify-end">
              <button
                onClick={exportFailed}
                disabled={selectedCount === 0}
                className={`inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  selectedCount === 0
                    ? 'cursor-not-allowed border border-slate-200 text-slate-400'
                    : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700'
                }`}
              >
                导出异常数据
              </button>
            </div>
          )}
        </div>
      );
    }
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
        {/* 头部 + 步骤条 */}
        <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">导入三方商户信息</h3>
            <button onClick={resetAndClose} className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300">
              <X size={20} />
            </button>
          </div>

          {/* 规则说明 */}
          <div className="mb-4 rounded-xl bg-blue-50/70 dark:bg-blue-900/15">
            <button
              onClick={() => setRulesExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-blue-100/50 dark:hover:bg-blue-900/25"
            >
              <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                使用范围：该功能仅限「兴业自收单通道」的商户，将审核状态从「终审中」更新为「终审通过」时使用。
              </span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-blue-600 transition-transform dark:text-blue-400 ${rulesExpanded ? 'rotate-180' : ''}`}
              />
            </button>
            {rulesExpanded && (
              <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">已匹配：</span>
                  三方商户名称、统一社会信用代码与系统商户完全一致，且系统商户的审核状态为「终审中」，可直接覆盖更新。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">异常数据：</span>
                  三方商户名称或统一社会信用代码与系统商户存在部分差异，但审核状态为「终审中」，需要人工确认匹配关系后方可覆盖。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">未匹配商户：</span>
                  三方商户号异常、总行查无此商户，或系统内找不到对应商户信息（商户名称、统一社会信用代码均不一致），无法自动覆盖，需线下核实。
                </p>
              </div>
            )}
          </div>

          {/* MD3 步骤指示器 */}
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className="flex items-center gap-2">
                  {i <= step ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white shadow-md shadow-blue-600/25">
                      {i < step ? <Check size={16} /> : i + 1}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-400">
                      {i + 1}
                    </div>
                  )}
                  <span className={`text-sm font-medium ${i <= step ? 'text-blue-600' : 'text-slate-400 dark:text-zinc-500'}`}>{s.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`h-px flex-1 min-w-[24px] ${i < step ? 'bg-blue-400' : 'bg-slate-200 dark:bg-zinc-700'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto px-8 py-6">{renderStepContent()}</div>

        {/* 底部操作 */}
        <div className="flex justify-center border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
          {step === 1 && (
            <button
              onClick={handleCover}
              disabled={matchedList.length === 0 || syncing}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none"
            >
              覆盖并更新三方商户信息
              <ChevronRight size={16} />
            </button>
          )}
          {step === 3 && (
            <button onClick={resetAndClose} className="rounded-full bg-blue-600 px-8 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.97]">
              完成
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CandidateSelect({
  candidates,
  value,
  placeholder,
  onChange,
}: {
  candidates: CandidateOption[];
  value: string;
  placeholder?: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleDocClick);
      return () => document.removeEventListener('mousedown', handleDocClick);
    }
  }, [open]);

  // 展开时计算按钮位置，使用 fixed 定位渲染下拉菜单（脱离表格容器限制）
  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setMenuStyle({
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 9999,
      });
    }
  }, [open]);

  // 页面滚动或窗口调整时自动关闭下拉，避免 fixed 菜单与按钮错位
  useEffect(() => {
    function handleScrollOrResize() {
      if (open) setOpen(false);
    }
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const selected = candidates.find((c) => c.merchant.id === value);

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full min-w-[200px] items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-600 dark:bg-zinc-800"
      >
        {selected ? (
          <div>
            <div className="font-medium">{selected.merchant.merchantName}</div>
            <div className="text-slate-500">{selected.merchant.aggregatedMerchantId}</div>
            {selected.merchant.auditStatus !== '终审中' && (
              <div className="text-red-500">{selected.merchant.auditStatus}</div>
            )}
          </div>
        ) : (
          <span className="text-slate-400">{placeholder ?? '选择系统商户…'}</span>
        )}
        <svg className={`ml-2 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
      </button>
      {open && (
        <div
          className="max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-zinc-600 dark:bg-zinc-800"
          style={menuStyle}
        >
          <div
            onClick={() => { onChange(''); setOpen(false); }}
            className="cursor-pointer px-3 py-2 text-xs text-slate-400 hover:bg-slate-50 dark:hover:bg-zinc-700"
          >
            {placeholder ?? '选择系统商户…'}
          </div>
          {candidates.map((c) => (
            <div
              key={c.merchant.id}
              onClick={() => { onChange(c.merchant.id); setOpen(false); }}
              className={`cursor-pointer px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-zinc-700 ${value === c.merchant.id ? 'bg-blue-50 dark:bg-blue-900/30' : ''}`}
            >
              <div className="font-medium">{c.merchant.merchantName}</div>
              <div className="text-slate-500">{c.merchant.aggregatedMerchantId}</div>
              {c.merchant.auditStatus !== '终审中' && (
                <div className="text-red-500">{c.merchant.auditStatus}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskCell({ s, label }: { s: TaskStatus; label: string }) {
  if (s.status === 'pending') return <span className="text-slate-400">待处理</span>;
  if (s.status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-blue-600">
        <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3"/><path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
        处理中…
      </span>
    );
  }
  if (s.status === 'success')
    return (
      <span className="inline-flex items-center text-emerald-600">
        <CheckCircle2 size={14} className="mr-1.5" />
        {s.reason ?? '成功'}
      </span>
    );
  return (
    <span className="inline-flex items-center text-red-600" title={s.reason}>
      <XCircle size={14} className="mr-1.5" />
      失败：{s.reason}
    </span>
  );
}
