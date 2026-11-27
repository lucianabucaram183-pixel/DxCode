import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  X,
  UploadCloud,
  CheckCircle2,
  ChevronRight,
  Check,
  XCircle,
  ChevronDown,
  ArrowLeft,
  Download,
  FileDown,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useAuthStore } from '../../store/useAuthStore';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';

export interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
  onBackToSelectChannel?: () => void;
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
  douyinMerchantId?: string; // 抖音子商户号
  signupActivity?: string; // 报名银行活动
}

/** 匹配结果分类 */
type MatchResultType = 'matched' | 'abnormal' | 'unmatched';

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
  /** 异常原因：未匹配上的字段中文名列表 */
  unmatchedFields?: string[];
  /** 名称或证件号匹配上的系统商户候选 */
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
  '999800000101': { merchantId999: '999800000101', merchantName: '儋州热带农业公司', businessLicense: 'L101TESTCODE', legalPerson: '人101', onboardingTime: '2026-08-01 10:00:00', aggregatedMerchantId: '1928374659192837', wechatMerchantId: 'wx1010000001', alipayMerchantId: '208800000000101', unionpayMerchantId: '802000000101', signupActivity: '兴业银行海口分行' },
  '999800000102': { merchantId999: '999800000102', merchantName: '商户102名称不符', businessLicense: 'L102TESTCODE', legalPerson: '人102', onboardingTime: '2026-08-02 10:00:00', aggregatedMerchantId: '6574839209657483', wechatMerchantId: 'wx1020000002', alipayMerchantId: '208800000000102', unionpayMerchantId: '802000000102', signupActivity: '兴业银行三亚分行' },
  '999800000103': { merchantId999: '999800000103', merchantName: '五指山生态旅游公司', businessLicense: 'L103TESTCODE', legalPerson: '人103', onboardingTime: '2026-08-03 10:00:00', aggregatedMerchantId: '3849201764384920', wechatMerchantId: 'wx1030000003', alipayMerchantId: '208800000000103', unionpayMerchantId: '802000000103', signupActivity: '兴业银行三亚分行' },
  '999800000104': { merchantId999: '999800000104', merchantName: '文昌航天旅游公司', businessLicense: 'L104TESTCODE', legalPerson: '人104', onboardingTime: '2026-08-04 10:00:00', aggregatedMerchantId: '7260918382726091', wechatMerchantId: 'wx1040000004', alipayMerchantId: '208800000000104', unionpayMerchantId: '802000000104', signupActivity: '兴业银行海口分行' },
  '999800000105': { merchantId999: '999800000105', merchantName: '北海海洋渔业公司', businessLicense: 'L105TESTCODE', legalPerson: '人105', onboardingTime: '2026-08-05 10:00:00', aggregatedMerchantId: '5647382919564738', wechatMerchantId: 'wx1050000005', alipayMerchantId: '208800000000105', unionpayMerchantId: '802000000105', signupActivity: '兴业银行海口分行' },
  '999800000106': { merchantId999: '999800000106', merchantName: '万宁冲浪旅游开发公司', businessLicense: 'L106TESTCODE', legalPerson: '人106', onboardingTime: '2026-08-06 10:00:00', aggregatedMerchantId: '5647382920564738', wechatMerchantId: 'wx1060000006', alipayMerchantId: '208800000000106', unionpayMerchantId: '802000000106', signupActivity: '兴业银行海口分行' },
};

// 演示用：为总行返回数据补充抖音子商户号（真实环境由总行接口下发）
Object.values(mockHeadOfficeData).forEach((rec) => {
  if (!rec.douyinMerchantId) rec.douyinMerchantId = `dy${rec.merchantId999.slice(-6)}0001`;
});

/** 轮询调用总行商户信息同步接口（模拟，随机延迟） */
function fetchHeadOfficeMerchant(merchantId999: string): Promise<ThirdPartyRecord | null> {
  return new Promise((resolve) => {
    const delay = 200 + Math.floor(Math.random() * 300);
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

/** 下载兴业自收单导入模板（商户名称、经营名称、三方商户号） */
function downloadXingyeTemplate() {
  const headers = ['商户名称', '经营名称', '三方商户号'];
  const example = [['示例商户名称', '示例经营名称', '999800000001']];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '兴业自收单导入模板');
  XLSX.writeFile(wb, '兴业自收单三方商户号导入模板.xlsx');
}

/** 三方配置任务状态 */
type TaskStatus = {
  status: 'pending' | 'running' | 'success' | 'failed';
  reason?: string;
};

type SyncResultMap = Record<
  string,
  {
    wechat: TaskStatus;
    xingye: TaskStatus;
    alipay: TaskStatus;
  }
>;

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** 辅助字符串清洗：去除各种不可见空格，括号全半角归一化 */
function cleanStr(s: string | null | undefined): string {
  return (s || '')
    .toString()
    .trim()
    .replace(/[\s\u3000\uFEFF]/g, '')
    .replace(/（/g, '(')
    .replace(/）/g, ')');
}

/** 统一社会信用代码清洗：去空格，转大写，只保留英文字母与数字 */
function cleanLic(s: string | null | undefined): string {
  return (s || '')
    .toString()
    .trim()
    .replace(/[\s\u3000\uFEFF]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
}

export default function CsvImportModal({
  open,
  onClose,
  onBackToSelectChannel,
  merchants,
  onBatchUpdate,
}: CsvImportModalProps) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';

  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [records, setRecords] = useState<ThirdPartyRecord[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [polling, setPolling] = useState(false);

  // 覆盖与三方配置阶段
  const [syncResults, setSyncResults] = useState<SyncResultMap>({});
  const [doneCount, setDoneCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [coverDone, setCoverDone] = useState(false);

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

  /** 从二维数组解析并映射为 ThirdPartyRecord */
  function parseRecordsFromRows(rawData: any[][]): ThirdPartyRecord[] {
    if (!rawData || rawData.length < 2) return [];

    let headerRowIdx = 0;
    for (let r = 0; r < Math.min(6, rawData.length); r++) {
      const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
      if (
        rowStr.includes('商户') ||
        rowStr.includes('信用代码') ||
        rowStr.includes('法人') ||
        rowStr.includes('证件')
      ) {
        headerRowIdx = r;
        break;
      }
    }

    const headers = (rawData[headerRowIdx] || []).map((h: any) =>
      (h ?? '').toString().trim().replace(/[\s\u3000\uFEFF]/g, '')
    );

    const getCol = (exactKeys: string[], fuzzyKeys: string[] = []) => {
      const norm = (s: string) => s.toLowerCase().replace(/[\s\u3000\uFEFF]/g, '');
      const exact = headers.findIndex((h) => exactKeys.some((k) => norm(h) === norm(k)));
      if (exact !== -1) return exact;
      return headers.findIndex((h) => fuzzyKeys.some((k) => norm(h).includes(norm(k))));
    };

    const idx = {
      merchantId999: getCol(['内部商户号', '商户号', '999商户号', 'merchantid999', '三方商户号', '三方主号'], ['内部商户', '999']),
      merchantName: getCol(['商户证件注册名称', '商户全称', '商户名称', 'merchantname', '商户名', '注册名称'], ['证件注册名称', '全称']),
      businessLicense: getCol(['统一社会信用代码', '营业执照', '营业执照注册号', '证件号码', '证件号', 'businesslicense', '税号', '社会统一信用代码'], ['信用代码', '营业执照']),
      legalPerson: getCol(['法人', '法人代表', '法人姓名', '法定代表人', 'legalperson']),
      onboardingTime: getCol(['入网时间', '入网日期', '进件日期', 'onboardingtime']),
      aggregatedMerchantId: getCol(['聚合商户号', 'aggregatedmerchantid']),
      wechatMerchantId: getCol(['微信子商户号', '微信商户号', '微信识别码', 'wechatmerchantid']),
      alipayMerchantId: getCol(['支付宝子商户号', '支付宝商户号', 'alipaymerchantid']),
      unionpayMerchantId: getCol(['银联商户号', 'unionpaymerchantid']),
      douyinMerchantId: getCol(['抖音子商户号', '抖音商户号', 'douyinmerchantid'], ['抖音']),
    };

    const getVal = (row: any[], i: number) =>
      i >= 0 && i < row.length ? (row[i] ?? '').toString().trim() : '';

    const parsed: ThirdPartyRecord[] = [];
    for (let r = headerRowIdx + 1; r < rawData.length; r++) {
      const row = rawData[r];
      if (
        !row ||
        row.length === 0 ||
        row.every((c: any) => c === undefined || c === null || c.toString().trim() === '')
      ) {
        continue;
      }
      parsed.push({
        merchantId999: getVal(row, idx.merchantId999),
        merchantName: getVal(row, idx.merchantName),
        businessLicense: getVal(row, idx.businessLicense),
        legalPerson: getVal(row, idx.legalPerson),
        onboardingTime: getVal(row, idx.onboardingTime),
        aggregatedMerchantId: getVal(row, idx.aggregatedMerchantId),
        wechatMerchantId: getVal(row, idx.wechatMerchantId),
        alipayMerchantId: getVal(row, idx.alipayMerchantId),
        unionpayMerchantId: getVal(row, idx.unionpayMerchantId),
        douyinMerchantId: getVal(row, idx.douyinMerchantId),
      });
    }
    return parsed;
  }

  /** 步骤1：选择文件 → 支持 .xlsx、.xls、.csv 格式解析 → 轮询总行接口 */
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPolling(true);
    setStep(0);
    try {
      let rawData: any[][] = [];
      if (file.name.toLowerCase().endsWith('.csv')) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));
        rawData = lines.map((l) => l.split(',').map((c) => c.trim().replace(/^["']|["']$/g, '')));
      } else {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        rawData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '' });
      }

      const parsed = parseRecordsFromRows(rawData);

      if (parsed.length === 0) {
        alert('未能解析到有效的商户数据行，请确认文件格式！');
        setPolling(false);
        return;
      }

      const polled: ThirdPartyRecord[] = [];
      for (const rec of parsed) {
        // 直接轮询总行接口查询商户信息；查不到时使用导入数据继续三维度匹配
        const res = rec.merchantId999 ? await fetchHeadOfficeMerchant(rec.merchantId999) : null;
        polled.push(res ?? rec);
      }
      setRecords(polled);
      setPolling(false);
      // 进入匹配校验
      buildMatchResults(polled);
      setStep(1);
    } catch (err) {
      console.error('兴业自收单表格解析失败:', err);
      alert('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！');
      setPolling(false);
    }
  }

  /** 步骤2：根据 商户全称 + 统一社会信用代码 匹配系统商户（且审核状态为终审中） */
  function buildMatchResults(recs: ThirdPartyRecord[]) {
    const results: MatchResult[] = recs.map((rec, i) => {
      const recName = cleanStr(rec.merchantName);
      const recLicense = cleanLic(rec.businessLicense);

      // 对每条系统商户计算三维度匹配情况（仅限兴业自收单通道的商户）
      const merchantMatches = merchants
        .filter((m) => m.channel === '兴业自收单')
        .map((m) => {
          const nameMatch = cleanStr(m.merchantName) === recName || cleanStr(m.operatingName) === recName;
          const licenseMatch = Boolean(recLicense && cleanLic(m.businessLicense) === recLicense);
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

      // 至少匹配1个维度的商户（手动匹配候选排除「未提交」「审核驳回」状态的商户）
      const partialMatches = merchantMatches.filter(
        (mm) =>
          (mm.nameMatch || mm.licenseMatch || mm.statusMatch) &&
          mm.merchant.auditStatus !== '未提交' &&
          mm.merchant.auditStatus !== '审核驳回'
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
            // 仅商户名称一致：证件号不一致，审核状态非终审中 → 异常数据（可手动匹配）
            const reasons: string[] = ['统一社会信用代码未匹配上'];
            reasons.push(`审核状态为「${mm.merchant.auditStatus}」（非终审中）`);
            abnormalCandidates.push({ merchant: mm.merchant, reasons });
            continue;
          }
          // license only：异常
          const reasons: string[] = [];
          if (!mm.nameMatch) reasons.push('商户名称未匹配上');
          if (!mm.licenseMatch) reasons.push('统一社会信用代码未匹配上');
          if (!mm.statusMatch) reasons.push(`审核状态为「${mm.merchant.auditStatus}」（非终审中）`);
          abnormalCandidates.push({ merchant: mm.merchant, reasons });
        } else if (matchCount === 2) {
          // 匹配2个维度：均为异常
          const reasons: string[] = [];
          if (!mm.nameMatch) reasons.push('商户名称未匹配上');
          if (!mm.licenseMatch) reasons.push('统一社会信用代码未匹配上');
          if (!mm.statusMatch) reasons.push(`审核状态为「${mm.merchant.auditStatus}」（非终审中）`);
          abnormalCandidates.push({ merchant: mm.merchant, reasons });
        }
      }

      if (abnormalCandidates.length > 0) {
        // 有异常候选 → 异常记录
        const unmatchedFields = abnormalCandidates.length === 1 ? abnormalCandidates[0].reasons : [];
        return {
          id: `r${i}`,
          record: rec,
          type: 'abnormal',
          unmatchedFields,
          candidates: abnormalCandidates,
        };
      }

      // 无异常候选 → 未匹配（含0匹配、例外1）
      return { id: `r${i}`, record: rec, type: 'unmatched', unmatchedFields: ['系统内查询不到该商户信息'] };
    });
    setMatchResults(results);
  }

  /** 异常数据手动匹配：选择候选商户 */
  function handleManualMatch(id: string, merchantId: string) {
    setMatchResults((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (!merchantId) {
          const defaultFields = r.candidates?.length === 1 ? r.candidates[0].reasons : [];
          return { ...r, matchedMerchant: undefined, manualMatched: false, unmatchedFields: defaultFields };
        }
        const picked = r.candidates?.find((c) => c.merchant.id === merchantId);
        if (!picked) return r;
        return {
          ...r,
          matchedMerchant: picked.merchant,
          manualMatched: true,
          unmatchedFields: picked.reasons,
        };
      })
    );
  }

  function getCoverableList(): MatchResult[] {
    return matchResults.filter((r) => {
      if (r.type === 'matched') return true;
      if (r.type === 'abnormal' && r.manualMatched) return true;
      return false;
    });
  }

  const matchedList = getCoverableList();
  const autoMatchedList = matchResults.filter((r) => r.type === 'matched');
  const abnormalList = matchResults.filter((r) => r.type === 'abnormal');
  const unmatchedList = matchResults.filter((r) => r.type === 'unmatched');

  function removeAbnormalRecord(id: string) {
    setMatchResults((prev) => prev.filter((r) => r.id !== id));
  }

  /** 导出全部未匹配商户数据 */
  function exportUnmatched() {
    if (unmatchedList.length === 0) return;
    const headers = ['商户号', '商户全称', '法人', '入网时间', '聚合商户号', '微信子商户号', '支付宝子商户号', '银联商户号', '抖音子商户号', '原因'];
    const rows = unmatchedList.map((r) => [
      r.record.merchantId999 || '',
      r.record.merchantName || '',
      r.record.legalPerson || '',
      r.record.onboardingTime || '',
      r.record.aggregatedMerchantId || '',
      r.record.wechatMerchantId || '',
      r.record.alipayMerchantId || '',
      r.record.unionpayMerchantId || '',
      r.record.douyinMerchantId || '',
      '系统内查询不到该商户信息',
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '未匹配商户数据');
    XLSX.writeFile(wb, `未匹配商户数据_${nowStr().replace(/[:\s]/g, '-')}.xlsx`);
  }

  /** 步骤2 -> 步骤3：覆盖并异步并发调用三方配置接口 */
  async function handleCoverAndSync() {
    if (matchedList.length === 0) return;
    setStep(2);
    setSyncing(true);
    setDoneCount(0);

    const initMap: SyncResultMap = {};
    matchedList.forEach((r) => {
      initMap[r.id] = {
        wechat: { status: 'pending' },
        xingye: { status: 'pending' },
        alipay: { status: 'pending' },
      };
    });
    setSyncResults(initMap);

    const updatedMerchants: Merchant[] = [];

    for (let i = 0; i < matchedList.length; i++) {
      const { record, matchedMerchant: merchant } = matchedList[i];
      if (!merchant) continue;

      const isNeedCard = merchant.needCard !== false;

      setSyncResults((prev) => ({
        ...prev,
        [matchedList[i].id]: {
          wechat: { status: 'running' },
          xingye: { status: 'running' },
          alipay: isNeedCard ? { status: 'running' } : { status: 'pending' },
        },
      }));

      await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 200));

      const wechatSuccess = Math.random() < 0.9;
      const xingyeSuccess = Math.random() < 0.9;
      const alipaySuccess = !isNeedCard || Math.random() < 0.9;

      const time = nowStr();

      setSyncResults((prev) => ({
        ...prev,
        [matchedList[i].id]: {
          wechat: wechatSuccess
            ? { status: 'success' }
            : { status: 'failed', reason: '微信支付商户识别码校验失败' },
          xingye: xingyeSuccess
            ? { status: 'success' }
            : { status: 'failed', reason: '总行银联通道报备超时' },
          alipay: isNeedCard
            ? alipaySuccess
              ? { status: 'success' }
              : { status: 'failed', reason: '支付宝子商户号绑定异常' }
            : { status: 'pending' },
        },
      }));

      const allSuccess = wechatSuccess && xingyeSuccess && (!isNeedCard || alipaySuccess);

      const updated: Merchant = {
        ...merchant,
        thirdPartyMerchantId: record.merchantId999 || merchant.thirdPartyMerchantId,
        wechatMerchantId: record.wechatMerchantId || merchant.wechatMerchantId,
        alipayMerchantId: record.alipayMerchantId || merchant.alipayMerchantId,
        unionpayMerchantId: record.unionpayMerchantId || merchant.unionpayMerchantId,
        legalPerson: record.legalPerson || merchant.legalPerson,
        onboardingTime: record.onboardingTime || merchant.onboardingTime || time,
        auditStatus: allSuccess ? '审核通过' : merchant.auditStatus,
      };
      updatedMerchants.push(updated);

      setDoneCount((c) => c + 1);
    }

    setSyncing(false);

    if (updatedMerchants.length > 0) {
      onBatchUpdate(updatedMerchants);
    }

    setCoverDone(true);
    setStep(3);
  }

  const allSync = useMemo(
    () =>
      matchedList.map((r) => {
        const sr = syncResults[r.id] ?? {
          wechat: { status: 'pending' },
          xingye: { status: 'pending' },
          alipay: { status: 'pending' },
        };
        const needAlipay = r.matchedMerchant?.needCard !== false;
        const allOk =
          sr.wechat.status === 'success' &&
          sr.xingye.status === 'success' &&
          (!needAlipay || sr.alipay.status === 'success');
        return {
          id: r.id,
          record: r.record,
          merchant: r.matchedMerchant!,
          wechat: sr.wechat,
          xingye: sr.xingye,
          alipay: sr.alipay,
          needAlipay,
          allOk,
        };
      }),
    [matchedList, syncResults]
  );

  const successCount = allSync.filter((r) => r.allOk).length;
  const failedCount = allSync.filter((r) => !r.allOk).length;

  /** 导出覆盖/配置失败的数据 */
  function exportFailed() {
    const failed = allSync.filter(
      (r) => r.wechat.status === 'failed' || r.xingye.status === 'failed' || (r.needAlipay && r.alipay.status === 'failed')
    );
    if (failed.length === 0) return;
    const headers = ['商户名称', '聚合商户号', '微信配置异常', '兴业报备异常', '支付宝绑定异常'];
    const rows = failed.map((r) => [
      r.merchant.merchantName,
      r.merchant.aggregatedMerchantId,
      r.wechat.status === 'failed' ? `微信AppID配置失败：${r.wechat.reason ?? ''}` : '',
      r.xingye.status === 'failed' ? `兴业报备失败：${r.xingye.reason ?? ''}` : '',
      r.needAlipay && r.alipay.status === 'failed' ? `支付宝终端绑定失败：${r.alipay.reason ?? ''}` : '',
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '配置失败数据');
    XLSX.writeFile(wb, `兴业自收单_三方配置异常数据_${nowStr().slice(0, 10)}.xlsx`);
  }

  /** 导出未手动匹配的异常商户数据 */
  function exportExceptions() {
    const selected = abnormalList.filter((r) => !r.manualMatched);
    if (selected.length === 0) return;
    const headers = ['三方商户号', '三方商户名称', '统一社会信用代码', '抖音子商户号', '多鑫商户名称', '聚合商户号', '异常原因', '报名银行活动', '业务员姓名', '业务员账号', '所属团队', '操作账号'];
    const rows: (string | null)[][] = [];
    selected.forEach((r) => {
      const cands = r.candidates ?? [];
      if (cands.length === 0) {
        const signupActivity = r.record.signupActivity ?? '';
        rows.push([
          r.record.merchantId999,
          r.record.merchantName,
          r.record.businessLicense,
          r.record.douyinMerchantId ?? '',
          '',
          '',
          r.unmatchedFields?.join('、') ?? '',
          signupActivity,
          '',
          '',
          '',
          operator,
        ]);
      } else {
        cands.forEach((c) => {
          const signupActivity = getMerchantSignupActivity(c.merchant);
          const salesPersonName = c.merchant.salesPerson ?? '';
          const salesPersonAccount = c.merchant.duoxinbaoAccount ?? '';
          rows.push([
            r.record.merchantId999,
            r.record.merchantName,
            r.record.businessLicense,
            r.record.douyinMerchantId ?? '',
            c.merchant.merchantName,
            c.merchant.aggregatedMerchantId,
            c.reasons.join('、'),
            signupActivity,
            salesPersonName,
            salesPersonAccount,
            c.merchant.teamName ?? '',
            operator,
          ]);
        });
      }
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '异常商户数据');
    XLSX.writeFile(wb, `兴业自收单_异常商户数据_${nowStr().slice(0, 10)}.xlsx`);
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
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/30 active:scale-[0.97] cursor-pointer"
          >
            点击上传
          </button>
          <p className="mt-3 text-xs text-slate-400 dark:text-zinc-500 font-normal">支持上传 .xlsx、.xls、.csv 格式表格文件</p>

          {polling && (
            <div className="mt-5 flex items-center gap-2 text-sm text-blue-600">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3"/><path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg>
              正在解析表格并轮询总行接口…
            </div>
          )}
          {onBackToSelectChannel && !polling && (
            <button
              onClick={() => {
                resetAndClose();
                onBackToSelectChannel();
              }}
              className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary-600 dark:text-zinc-400 dark:hover:text-primary-400 font-medium transition-colors cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>返回重新选择通道</span>
            </button>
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
                  <p className="mt-0.5 text-xs text-slate-500">一键导出未手动匹配的异常商户数据，用于线下核实处理</p>
                </div>
                <button
                  onClick={exportExceptions}
                  disabled={abnormalList.filter((r) => !r.manualMatched).length === 0}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                    abnormalList.filter((r) => !r.manualMatched).length === 0
                      ? 'cursor-not-allowed border border-slate-200 text-slate-400'
                      : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700 cursor-pointer'
                  }`}
                >
                  <Download size={13} />
                  <span>导出异常商户数据</span>
                </button>
              </div>

              {abnormalList.length > 0 && (
                <div className="mb-5">
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">多鑫商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">异常原因</th>
                          <th className="w-14 px-3 py-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {abnormalList.slice((abnormalPage - 1) * PAGE_SIZE, abnormalPage * PAGE_SIZE).map((r) => (
                          <tr
                            key={r.id}
                            className={`border-t transition-colors ${
                              r.manualMatched
                                ? 'border-l-4 border-l-emerald-500 bg-emerald-100/70 dark:bg-emerald-900/30'
                                : 'border-slate-100 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'
                            }`}
                          >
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
                                    className="shrink-0 rounded-full p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 cursor-pointer"
                                    title="取消匹配 / 清除已选商户"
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
                                className="rounded-full px-3 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 cursor-pointer"
                              >
                                移除
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Pagination total={abnormalList.length} page={abnormalPage} setPage={setAbnormalPage} />
                  </div>
                </div>
              )}

              {unmatchedList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-amber-600">未匹配数据</h5>
                      <p className="mt-0.5 text-xs text-slate-500">一键导出全部未匹配商户数据，用于线下核实处理</p>
                    </div>
                    <button
                      onClick={exportUnmatched}
                      disabled={unmatchedList.length === 0}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                        unmatchedList.length === 0
                          ? 'cursor-not-allowed border border-slate-200 text-slate-400'
                          : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700 cursor-pointer'
                      }`}
                    >
                      <Download size={13} />
                      <span>导出未匹配商户数据</span>
                    </button>
                  </div>
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unmatchedList.slice((unmatchedPage - 1) * PAGE_SIZE, unmatchedPage * PAGE_SIZE).map((r) => (
                          <tr key={r.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                            <td className="px-4 py-3 font-medium font-mono">{r.record.merchantId999 || '-'}</td>
                            <td className="px-4 py-3 max-w-[200px] truncate" title={r.record.merchantName}>{r.record.merchantName || '-'}</td>
                            <td className="px-4 py-3 text-amber-600">系统内查询不到该商户信息</td>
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

    if (step === 2) {
      return (
        <div className="space-y-5 py-4">
          <div>
            <div className="mb-2 flex justify-between text-xs font-medium text-slate-500">
              <span>正在批量同步与三方配置（总进度）：已完成 ${doneCount} / 共 ${total} 家</span>
              <span>${progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-700">
              <div className="h-full bg-primary-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="max-h-80 overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-600">商户名称</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">聚合商户号</th>
                  <th className="px-4 py-3 font-semibold text-center">微信配置</th>
                  <th className="px-4 py-3 font-semibold text-center">兴业报备</th>
                  <th className="px-4 py-3 font-semibold text-center">支付宝绑定</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchedList.map((r) => {
                  const sr = syncResults[r.id] ?? {
                    wechat: { status: 'pending' },
                    xingye: { status: 'pending' },
                    alipay: { status: 'pending' },
                  };
                  const needAlipay = r.matchedMerchant?.needCard !== false;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{r.matchedMerchant!.merchantName}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{r.matchedMerchant!.aggregatedMerchantId}</td>
                      <td className="px-4 py-3 text-center">{renderTaskBadge(sr.wechat)}</td>
                      <td className="px-4 py-3 text-center">{renderTaskBadge(sr.xingye)}</td>
                      <td className="px-4 py-3 text-center">{needAlipay ? renderTaskBadge(sr.alipay) : <span className="text-slate-400">无需绑定</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (step === 3) {
      return (
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-700 shadow-sm dark:bg-emerald-900/20 dark:text-emerald-400">
            <CheckCircle2 size={18} />
            覆盖与三方配置完成
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50 p-4 text-center shadow-sm dark:bg-emerald-900/20">
              <div className="text-2xl font-bold text-emerald-600">{successCount}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">配置完全成功商户</div>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4 text-center shadow-sm dark:bg-rose-900/20">
              <div className="text-2xl font-bold text-rose-600">{failedCount}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">配置存在异常商户</div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">商户配置结果清单</h4>
                <p className="mt-0.5 text-xs text-slate-500">三方配置全部成功的商户已自动将审核状态更新为「审核通过」</p>
              </div>
              {failedCount > 0 && (
                <button
                  onClick={exportFailed}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-800 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-slate-700 cursor-pointer"
                >
                  <Download size={13} />
                  <span>导出配置异常数据</span>
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 dark:bg-zinc-800/80 dark:text-zinc-300">
                  <tr>
                    <th className="px-4 py-3 font-semibold">商户名称</th>
                    <th className="px-4 py-3 font-semibold">聚合商户号</th>
                    <th className="px-4 py-3 font-semibold text-center">微信配置</th>
                    <th className="px-4 py-3 font-semibold text-center">兴业报备</th>
                    <th className="px-4 py-3 font-semibold text-center">支付宝绑定</th>
                    <th className="px-4 py-3 font-semibold text-center">最终状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {allSync.slice((syncPage - 1) * PAGE_SIZE, syncPage * PAGE_SIZE).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-200">{r.merchant.merchantName}</td>
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-zinc-400">{r.merchant.aggregatedMerchantId}</td>
                      <td className="px-4 py-3 text-center">{renderTaskBadge(r.wechat)}</td>
                      <td className="px-4 py-3 text-center">{renderTaskBadge(r.xingye)}</td>
                      <td className="px-4 py-3 text-center">{r.needAlipay ? renderTaskBadge(r.alipay) : <span className="text-slate-400">无需绑定</span>}</td>
                      <td className="px-4 py-3 text-center">
                        {r.allOk ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 border border-emerald-200">
                            审核通过
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-600 border border-amber-200">
                            待处理异常
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination total={allSync.length} page={syncPage} setPage={setSyncPage} />
            </div>
          </div>
        </div>
      );
    }

    return null;
  }

  function renderTaskBadge(t: TaskStatus) {
    if (t.status === 'pending') return <span className="text-slate-400">待处理</span>;
    if (t.status === 'running') return <span className="text-blue-600 font-medium">处理中…</span>;
    if (t.status === 'success') {
      return (
        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
          <CheckCircle2 size={13} />
          成功
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-red-600 font-medium" title={t.reason}>
        <XCircle size={13} />
        失败
      </span>
    );
  }

  function Pagination({ total, page, setPage }: { total: number; page: number; setPage: (p: number) => void }) {
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    return (
      <div className="mt-1 flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500 dark:border-zinc-800">
        <span className="font-medium">共 {total} 条</span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg px-2.5 py-1 transition-colors hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800 cursor-pointer"
            >
              上一页
            </button>
            <span className="min-w-[40px] text-center font-medium">{page} / {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded-lg px-2.5 py-1 transition-colors hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-zinc-800 cursor-pointer"
            >
              下一页
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
        {/* 头部 + 步骤条 */}
        <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
                导入三方商户信息
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60">
                兴业自收单
              </span>
            </div>
            <button
              onClick={resetAndClose}
              className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* 规则说明 */}
          <div className="mb-4 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/60">
            <button
              onClick={() => setRulesExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-slate-100/60 dark:hover:bg-zinc-800"
            >
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                使用范围：该功能仅限「兴业自收单通道」的商户，将审核状态从「终审中」更新为「审核通过」时使用。
              </span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-slate-400 transition-transform ${rulesExpanded ? 'rotate-180' : ''}`}
              />
            </button>
            {rulesExpanded && (
              <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-500 dark:text-zinc-400 border-t border-slate-100 dark:border-zinc-700/60 pt-2">
                <p>
                  <span className="font-medium text-slate-700 dark:text-zinc-300">已匹配：</span>
                  三方商户名称、统一社会信用代码与系统商户一致，且系统商户的审核状态为「终审中」，可直接覆盖更新。
                </p>
                <p>
                  <span className="font-medium text-slate-700 dark:text-zinc-300">异常数据：</span>
                  三方商户名称或统一社会信用代码与系统商户存在部分差异，但审核状态为「终审中」，需要人工确认匹配关系后方可覆盖。
                </p>
                <p>
                  <span className="font-medium text-slate-700 dark:text-zinc-300">未匹配商户：</span>
                  系统内找不到对应商户信息（商户名称、统一社会信用代码均不一致），无法自动覆盖，需线下核实。
                </p>
              </div>
            )}
          </div>

          {/* 下载导入模板 */}
          <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-zinc-700 dark:bg-zinc-800/60">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
              1. 下载标准导入 Excel 模板
            </h4>
            <button
              onClick={downloadXingyeTemplate}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-all hover:bg-slate-100 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700 cursor-pointer"
            >
              <FileDown size={16} className="text-slate-500" />
              <span>下载《兴业自收单三方商户号导入模板.xlsx》</span>
            </button>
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
                  <span
                    className={`text-sm font-medium ${
                      i <= step ? 'text-primary-700 dark:text-primary-400 font-semibold' : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px flex-1 min-w-[24px] ${
                      i < step ? 'bg-primary-400' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  />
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
              onClick={handleCoverAndSync}
              disabled={matchedList.length === 0 || syncing}
              className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 hover:shadow-lg hover:shadow-primary-600/30 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none cursor-pointer"
            >
              <span>覆盖并三方配置 ({matchedList.length})</span>
              <ChevronRight size={16} />
            </button>
          )}
          {step === 3 && (
            <button
              onClick={resetAndClose}
              className="rounded-full bg-primary-600 px-8 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 hover:shadow-lg hover:shadow-primary-600/30 active:scale-[0.97] cursor-pointer"
            >
              完成
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** 候选商户下拉组件 */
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
        className="flex w-full min-w-[200px] items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs shadow-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-600 dark:bg-zinc-800 cursor-pointer"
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
        <svg
          className={`ml-2 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div
          className="max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-zinc-600 dark:bg-zinc-800"
          style={menuStyle}
        >
          <div
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="cursor-pointer px-3 py-2 text-xs text-slate-400 hover:bg-slate-50 dark:hover:bg-zinc-700"
          >
            {placeholder ?? '选择系统商户…'}
          </div>
          {candidates.map((c) => (
            <div
              key={c.merchant.id}
              onClick={() => {
                onChange(c.merchant.id);
                setOpen(false);
              }}
              className={`cursor-pointer px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-zinc-700 ${
                value === c.merchant.id ? 'bg-primary-50 dark:bg-primary-950/40' : ''
              }`}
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
