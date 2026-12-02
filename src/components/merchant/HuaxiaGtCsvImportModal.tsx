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
  Play,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from './MerchantDetailModal';
import { useAuthStore } from '../../store/useAuthStore';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';

export interface HuaxiaGtCsvImportModalProps {
  open: boolean;
  onClose: () => void;
  onBackToSelectChannel?: () => void;
  merchants: Merchant[];
  onBatchUpdate: (updated: Merchant[]) => void;
}

/** 华夏自收单-GT 导入表格的原始记录结构（20 项标准表头） */
export interface HuaxiaGtImportRecord {
  seq: string; // 序号
  date: string; // 日期
  merchantName: string; // 商户名称
  merchantCode: string; // 商户编号（对应商户列表银联商户号/三方主号）
  terminalNo: string; // 终端号
  actualAddress: string; // 实际经营地址
  businessLicense: string; // 统一社会信用代码
  legalPerson: string; // 法人代表
  idNumber: string; // 法人身份证号码（辅助展示，非匹配维度）
  legalPhone: string; // 法人联系电话
  contactPerson: string; // 联系人
  contactPhone: string; // 联系电话
  branchName: string; // 支行
  bankManagerName: string; // 客户经理
  wechatMerchantId: string; // 微信商户识别码
  alipayMerchantId: string; // 支付宝商户号
  productType: string; // 产品类型
  rate: string; // 扫码费率
  installCompany: string; // 装机公司
  companyPerson: string; // 公司责任人
}

/** 匹配结果分类 */
type MatchResultType = 'matched' | 'abnormal' | 'unmatched';

/** 异常候选：系统商户 + 该候选对应的异常原因 */
interface CandidateOption {
  merchant: Merchant;
  /** 该候选商户的异常原因，如 ['审核状态为「审核驳回」（非终审中）'] */
  reasons: string[];
}

interface MatchResult {
  id: string;
  record: HuaxiaGtImportRecord;
  type: MatchResultType;
  /** 异常原因：未匹配上的字段中文名列表 */
  unmatchedFields?: string[];
  /** 身份证匹配上的系统商户候选 */
  candidates?: CandidateOption[];
  /** 匹配上的系统商户（matched 时有效；异常手动匹配成功后填入） */
  matchedMerchant?: Merchant;
  /** 异常是否已被手动成功匹配 */
  manualMatched?: boolean;
}

/** 国通通道提交结果 */
export interface GuotongSubmitResult {
  id: string;
  record: HuaxiaGtImportRecord;
  merchant: Merchant;
  status: 'pending' | 'running' | 'success' | 'failed';
  networkSeq?: string; // 入网流水号
  failedTime?: string; // 失败时间
  failedReason?: string; // 失败原因
  finishTime?: string; // 完成时间
}

/** 步骤定义 */
const STEPS = [
  { key: 'upload', label: '上传与解析' },
  { key: 'match', label: '匹配校验' },
  { key: 'guotong', label: '国通通道报备' },
  { key: 'done', label: '完成' },
] as const;

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** 辅助字符串清洗：去除各种不可见空格，括号全半角归一化 */
function cleanName(s: string | null | undefined): string {
  return (s || '')
    .toString()
    .trim()
    .replace(/[\s\u3000\uFEFF]/g, '')
    .replace(/（/g, '(')
    .replace(/）/g, ')');
}

/** 统一社会信用代码清洗：去空格，转大写，只保留英文字母与数字 */
function cleanLicense(s: string | null | undefined): string {
  return (s || '')
    .toString()
    .trim()
    .replace(/[\s\u3000\uFEFF]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
}

/** 电话号码清洗：去空格及不可见字符 */
function cleanPhone(s: string | null | undefined): string {
  return (s || '').toString().trim().replace(/[\s\u3000\uFEFF\-()（）]/g, '');
}

export default function HuaxiaGtCsvImportModal({
  open,
  onClose,
  onBackToSelectChannel,
  merchants,
  onBatchUpdate,
}: HuaxiaGtCsvImportModalProps) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';

  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState('');
  const [records, setRecords] = useState<HuaxiaGtImportRecord[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [polling, setPolling] = useState(false);

  // 国通通道报备阶段状态
  const [submitResults, setSubmitResults] = useState<GuotongSubmitResult[]>([]);
  const [doneSubmitCount, setDoneSubmitCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // 规则说明展开/收起
  const [rulesExpanded, setRulesExpanded] = useState(true);

  // 分页状态
  const PAGE_SIZE = 5;
  const [autoMatchedPage, setAutoMatchedPage] = useState(1);
  const [abnormalPage, setAbnormalPage] = useState(1);
  const [unmatchedPage, setUnmatchedPage] = useState(1);
  const [successPage, setSuccessPage] = useState(1);
  const [failedPage, setFailedPage] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);

  /** 执行双维度（法人代表 + 法人联系电话）匹配校验 */
  function executeMatching(parsed: HuaxiaGtImportRecord[]) {
    const results: MatchResult[] = parsed.map((record, i) => {
      const importPerson = cleanName(record.legalPerson);
      const importPhone = cleanPhone(record.legalPhone);

      // 若导入记录缺少关键匹配字段
      if (!importPerson || !importPhone) {
        const missing: string[] = [];
        if (!importPerson) missing.push('「法人代表」');
        if (!importPhone) missing.push('「法人联系电话」');
        return {
          id: `unmatch-${i}-${Date.now()}`,
          record,
          type: 'unmatched',
          unmatchedFields: [`导入记录缺少${missing.join('、')}`],
        };
      }

      // 双维度完全命中：法人代表与法人联系电话均一致
      const exactMatches = merchants.filter((m) => {
        const mPerson = cleanName(m.legalPerson);
        const mPhone = cleanPhone(m.contactPhone);
        return mPerson === importPerson && mPhone === importPhone;
      });

      // 单维度命中候选：仅命中法人代表或法人联系电话其中一项
      const partialMatches = merchants.filter((m) => {
        const mPerson = cleanName(m.legalPerson);
        const mPhone = cleanPhone(m.contactPhone);
        const personHit = mPerson === importPerson;
        const phoneHit = mPhone === importPhone;
        return (personHit || phoneHit) && !(personHit && phoneHit);
      });

      // 1. 已匹配：双维度唯一命中 + 系统商户审核状态为「终审中」
      if (exactMatches.length === 1 && exactMatches[0].auditStatus === '终审中') {
        return {
          id: `match-${i}-${Date.now()}`,
          record,
          type: 'matched',
          matchedMerchant: exactMatches[0],
        };
      }

      // 2. 未匹配商户：完全命中与单维度命中均不存在
      if (exactMatches.length === 0 && partialMatches.length === 0) {
        return {
          id: `unmatch-${i}-${Date.now()}`,
          record,
          type: 'unmatched',
          unmatchedFields: ['系统内查询不到「法人代表」与「法人联系电话」同时匹配的商户'],
        };
      }

      // 3. 异常数据：双维度命中但状态非终审中、或存在多条、或仅单维度命中
      const allCandidates = [...exactMatches, ...partialMatches];
      const candidates: CandidateOption[] = allCandidates.map((m) => {
        const reasons: string[] = [];
        const mPerson = cleanName(m.legalPerson);
        const mPhone = cleanPhone(m.contactPhone);
        if (mPerson !== importPerson) reasons.push('法人代表不一致');
        if (mPhone !== importPhone) reasons.push('法人联系电话不一致');
        if (m.auditStatus !== '终审中') reasons.push(`审核状态为「${m.auditStatus}」（非终审中）`);
        return { merchant: m, reasons };
      });

      const unmatchedFields: string[] = [];
      if (partialMatches.length > 0) {
        unmatchedFields.push('「法人代表」或「法人联系电话」仅命中一项');
      } else if (exactMatches.length > 0) {
        if (exactMatches.some((m) => m.auditStatus !== '终审中')) {
          const nonAuditStatuses = Array.from(new Set(exactMatches.map((m) => m.auditStatus))).join(' / ');
          unmatchedFields.push(`审核状态为「${nonAuditStatuses}」（非终审中）`);
        }
        if (exactMatches.length > 1) {
          unmatchedFields.push('存在多条相同「法人代表」与「法人联系电话」的商户记录');
        }
      }

      return {
        id: `abnormal-${i}-${Date.now()}`,
        record,
        type: 'abnormal',
        unmatchedFields,
        candidates,
      };
    });

    setMatchResults(results);
  }

  /** 步骤1：选择文件 → 使用 SheetJS (XLSX) 解析 Excel (.xlsx / .xls) 或 CSV 文件 → 比对 */
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPolling(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rawData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1, defval: '' });

      if (!rawData || rawData.length < 2) {
        alert('上传的表格内容为空或缺少表头，请检查文件内容！');
        setPolling(false);
        return;
      }

      // 自动定位表头行（跳过前置可能的说明/空行）
      let headerRowIdx = 0;
      for (let r = 0; r < Math.min(6, rawData.length); r++) {
        const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
        if (
          rowStr.includes('商户名称') ||
          rowStr.includes('信用代码') ||
          rowStr.includes('商户编号') ||
          rowStr.includes('序号')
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
        seq: getCol(['序号', 'seq', 'id', 'no', '序']),
        date: getCol(['日期', 'date', '录入日期', '进件日期', '时间']),
        merchantName: getCol(['商户名称', 'merchantname', '商户全称', '商户名', '注册名称'], ['商户名称', '商户全称']),
        merchantCode: getCol(['商户编号', 'merchantcode', '商户号', '银联商户号', '三方商户号', '三方主号', '商户编码'], ['商户编号', '商户号']),
        terminalNo: getCol(['终端号', 'terminalno', '终端编号', '终端', '机具号']),
        actualAddress: getCol(['实际经营地址', '经营地址', 'actualaddress', '实际地址', '地址'], ['经营地址', '实际地址']),
        businessLicense: getCol(['统一社会信用代码', '信用代码', 'businesslicense', '税号', '社会统一信用代码', '营业执照', '营业执照注册号'], ['统一社会信用代码', '信用代码', '营业执照']),
        legalPerson: getCol(['法人代表', '法人姓名', 'legalperson', '法定代表人', '法人'], ['法人代表', '法定代表人']),
        idNumber: getCol(
          ['法人身份证号', '法人身份证号码', '身份证号', '身份证号码', '法人证件号', '证件号码', '法人证件号码', 'idnumber', 'idcard', '法人身份证'],
          ['身份证号', '身份证', '证件号', '身份证号码']
        ),
        legalPhone: getCol(['法人联系电话', '法人手机号', 'legalphone', '法人电话', '法人手机'], ['法人联系电话', '法人电话']),
        contactPerson: getCol(['联系人', 'contactperson', '联系人姓名'], ['联系人']),
        contactPhone: getCol(['联系电话', 'contactphone', '联系人电话', '联系人手机', '手机号'], ['联系电话']),
        branchName: getCol(['支行', '开户支行', 'branchname', '支行名称', '开户行', '合作支行'], ['支行']),
        bankManagerName: getCol(['客户经理', '经理', 'bankmanagername', '客户经理姓名'], ['客户经理']),
        wechatMerchantId: getCol(['微信商户识别码', '微信识别码', 'wechatmerchantid', '微信商户号', '微信子商户号', '微信子商户'], ['微信商户识别码', '微信识别码', '微信商户']),
        alipayMerchantId: getCol(['支付宝商户号', 'alipaymerchantid', '支付宝识别码', '支付宝子商户号', '支付宝子商户', '支付宝账号'], ['支付宝商户号', '支付宝识别码', '支付宝商户']),
        productType: getCol(['产品类型', 'producttype', '机具类型', '设备类型'], ['产品类型']),
        rate: getCol(['扫码费率', '费率', 'rate', '交易费率'], ['扫码费率', '费率']),
        installCompany: getCol(['装机公司', '服务商', 'installcompany', '服务机构'], ['装机公司', '服务机构']),
        companyPerson: getCol(['公司责任人', '责任人', 'companyperson', '负责人', '经办人'], ['公司责任人', '责任人']),
      };

      const getVal = (row: any[], i: number) =>
        i >= 0 && i < row.length ? (row[i] ?? '').toString().trim() : '';

      const parsed: HuaxiaGtImportRecord[] = [];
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
          seq: getVal(row, idx.seq) || String(parsed.length + 1),
          date: getVal(row, idx.date) || nowStr().slice(0, 10),
          merchantName: getVal(row, idx.merchantName),
          merchantCode: getVal(row, idx.merchantCode),
          terminalNo: getVal(row, idx.terminalNo),
          actualAddress: getVal(row, idx.actualAddress),
          businessLicense: getVal(row, idx.businessLicense),
          legalPerson: getVal(row, idx.legalPerson),
          idNumber: getVal(row, idx.idNumber),
          legalPhone: getVal(row, idx.legalPhone),
          contactPerson: getVal(row, idx.contactPerson),
          contactPhone: getVal(row, idx.contactPhone),
          branchName: getVal(row, idx.branchName),
          bankManagerName: getVal(row, idx.bankManagerName),
          wechatMerchantId: getVal(row, idx.wechatMerchantId),
          alipayMerchantId: getVal(row, idx.alipayMerchantId),
          productType: getVal(row, idx.productType),
          rate: getVal(row, idx.rate) || '0.38%',
          installCompany: getVal(row, idx.installCompany),
          companyPerson: getVal(row, idx.companyPerson),
        });
      }

      if (parsed.length === 0) {
        alert('未能解析到有效的商户数据行，请检查表格内容！');
        setPolling(false);
        return;
      }

      setRecords(parsed);
      executeMatching(parsed);
      setStep(1);
    } catch (err) {
      console.error('解析表格文件失败:', err);
      alert('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！');
    } finally {
      setPolling(false);
    }
  }

  /** 异常数据手动选择候选商户进行匹配 */
  function handleManualMatch(resultId: string, merchantId: string) {
    setMatchResults((prev) =>
      prev.map((r) => {
        if (r.id !== resultId) return r;
        if (!merchantId) {
          // 清除关联
          return {
            ...r,
            matchedMerchant: undefined,
            manualMatched: false,
            unmatchedFields: r.candidates?.[0]?.reasons,
          };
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

  /** 获取可覆盖的匹配列表（含自动匹配 + 手动匹配成功） */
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

  /** 从异常数据中移除一条记录 */
  function removeAbnormalRecord(id: string) {
    setMatchResults((prev) => prev.filter((r) => r.id !== id));
  }

  /** 演示数据行（已匹配 1 种 / 异常数据 2 种：仅命中法人联系电话、仅命中法人代表 / 未匹配商户 1 种） */
  const DEMO_TEMPLATE_ROWS = [
    [
      '1',
      nowStr().slice(0, 10),
      '陈星月（已匹配演示）',
      'HX88000001',
      'T00000001',
      '广东省广州市天河区天河路123号',
      '',
      '陈星月',
      '440106199001011234',
      '13800000301',
      '陈星月',
      '13800000301',
      '华夏银行广州天河支行',
      '客户经理A',
      'wx_hx_301',
      '20888800000301',
      '碰一下云音箱',
      '0.38%',
      '多鑫创联服务机构',
      '经办人张',
    ],
    [
      '2',
      nowStr().slice(0, 10),
      '孙无双（异常-仅命中法人联系电话）',
      'HX88000002',
      'T00000002',
      '广东省广州市越秀区中山路456号',
      '',
      '孙无双',
      '440106199002022345',
      '13800000303',
      '孙无双',
      '13800000303',
      '华夏银行广州越秀支行',
      '客户经理B',
      'wx_hx_302',
      '20888800000302',
      '碰一下云音箱',
      '0.38%',
      '多鑫创联服务机构',
      '经办人李',
    ],
    [
      '3',
      nowStr().slice(0, 10),
      '张悦来（异常-仅命中法人代表）',
      'HX88000003',
      'T00000003',
      '四川省成都市锦江区春熙路88号',
      '',
      '张悦来',
      '510104198809053456',
      '13988888888',
      '张悦来',
      '13988888888',
      '华夏银行成都锦江支行',
      '客户经理C',
      'wx_hx_303',
      '20888800000303',
      '扫码王',
      '0.38%',
      '多鑫创联服务机构',
      '经办人王',
    ],
    [
      '4',
      nowStr().slice(0, 10),
      '钱未明（未匹配商户演示）',
      'HX88000004',
      'T00000004',
      '北京市朝阳区建国路99号',
      '',
      '钱未明',
      '110101199505051234',
      '13800000999',
      '钱未明',
      '13800000999',
      '华夏银行北京朝阳支行',
      '客户经理D',
      'wx_hx_999',
      '20888800000999',
      '碰一下云音箱',
      '0.38%',
      '多鑫创联服务机构',
      '经办人赵',
    ],
  ];

  /** 将表格行转换为导入记录 */
  function rowToRecord(row: (string | number | undefined)[]): HuaxiaGtImportRecord {
    const cells = row.map((v) => (v == null ? '' : String(v)));
    return {
      seq: cells[0] || '',
      date: cells[1] || '',
      merchantName: cells[2] || '',
      merchantCode: cells[3] || '',
      terminalNo: cells[4] || '',
      actualAddress: cells[5] || '',
      businessLicense: cells[6] || '',
      legalPerson: cells[7] || '',
      idNumber: cells[8] || '',
      legalPhone: cells[9] || '',
      contactPerson: cells[10] || '',
      contactPhone: cells[11] || '',
      branchName: cells[12] || '',
      bankManagerName: cells[13] || '',
      wechatMerchantId: cells[14] || '',
      alipayMerchantId: cells[15] || '',
      productType: cells[16] || '',
      rate: cells[17] || '',
      installCompany: cells[18] || '',
      companyPerson: cells[19] || '',
    };
  }

  /** 下载标准导入模板（含示例数据） */
  function downloadTemplate() {
    const headers = [
      '序号',
      '日期',
      '商户名称',
      '商户编号',
      '终端号',
      '实际经营地址',
      '统一社会信用代码',
      '法人代表',
      '法人身份证号',
      '法人联系电话',
      '联系人',
      '联系电话',
      '支行',
      '客户经理',
      '微信商户识别码',
      '支付宝商户号',
      '产品类型',
      '扫码费率',
      '装机公司',
      '公司责任人',
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...DEMO_TEMPLATE_ROWS]);
    XLSX.utils.book_append_sheet(wb, ws, '华夏自收单-GT导入模板');
    XLSX.writeFile(wb, `华夏自收单GT_商户导入标准模板_${nowStr().slice(0, 10)}.xlsx`);
  }

  /** 模拟导入演示：直接运行演示数据匹配，无需上传文件 */
  function simulateDemoUpload() {
    const demoRecords = DEMO_TEMPLATE_ROWS.map(rowToRecord);
    executeMatching(demoRecords);
    setStep(1);
  }

  /** 导出全部未匹配商户数据（格式与导入数据表格式及表头完全一致，增加未匹配原因） */
  function exportUnmatched() {
    if (unmatchedList.length === 0) return;
    const headers = [
      '序号',
      '日期',
      '商户名称',
      '商户编号',
      '终端号',
      '实际经营地址',
      '统一社会信用代码',
      '法人代表',
      '法人身份证号',
      '法人联系电话',
      '联系人',
      '联系电话',
      '支行',
      '客户经理',
      '微信商户识别码',
      '支付宝商户号',
      '产品类型',
      '扫码费率',
      '装机公司',
      '公司责任人',
      '未匹配原因',
    ];
    const rows = unmatchedList.map((r, idx) => [
      r.record.seq || String(idx + 1),
      r.record.date || nowStr().slice(0, 10),
      r.record.merchantName || '',
      r.record.merchantCode || '',
      r.record.terminalNo || '',
      r.record.actualAddress || '',
      r.record.businessLicense || '',
      r.record.legalPerson || '',
      r.record.idNumber || '',
      r.record.legalPhone || '',
      r.record.contactPerson || '',
      r.record.contactPhone || '',
      r.record.branchName || '',
      r.record.bankManagerName || '',
      r.record.wechatMerchantId || '',
      r.record.alipayMerchantId || '',
      r.record.productType || '',
      r.record.rate || '',
      r.record.installCompany || '',
      r.record.companyPerson || '',
      r.unmatchedFields?.join('；') || '系统内查询不到「法人代表」与「法人联系电话」同时匹配的商户',
    ]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '未匹配商户数据');
    XLSX.writeFile(wb, `未匹配商户数据_${nowStr().replace(/[:\s]/g, '-')}.xlsx`);
  }

  /** 导出未手动匹配的异常商户数据（一键导出） */
  function exportExceptions() {
    const selected = abnormalList.filter((r) => !r.manualMatched);
    if (selected.length === 0) return;
    const headers = [
      '序号',
      '日期',
      '商户名称',
      '商户编号',
      '终端号',
      '实际经营地址',
      '统一社会信用代码',
      '法人代表',
      '法人身份证号',
      '法人联系电话',
      '联系人',
      '联系电话',
      '支行',
      '客户经理',
      '微信商户识别码',
      '支付宝商户号',
      '产品类型',
      '扫码费率',
      '装机公司',
      '公司责任人',
      '异常原因',
    ];
    const rows = selected.map((r, idx) => [
      r.record.seq || String(idx + 1),
      r.record.date || nowStr().slice(0, 10),
      r.record.merchantName || '',
      r.record.merchantCode || '',
      r.record.terminalNo || '',
      r.record.actualAddress || '',
      r.record.businessLicense || '',
      r.record.legalPerson || '',
      r.record.idNumber || '',
      r.record.legalPhone || '',
      r.record.contactPerson || '',
      r.record.contactPhone || '',
      r.record.branchName || '',
      r.record.bankManagerName || '',
      r.record.wechatMerchantId || '',
      r.record.alipayMerchantId || '',
      r.record.productType || '',
      r.record.rate || '',
      r.record.installCompany || '',
      r.record.companyPerson || '',
      r.unmatchedFields?.join('；') || '数据异常',
    ]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '异常商户数据');
    XLSX.writeFile(wb, `异常商户数据_${nowStr().replace(/[:\s]/g, '-')}.xlsx`);
  }

  /** 步骤2 -> 步骤3：覆盖并批量提交国通通道 */
  async function handleCoverAndSubmitGuotong() {
    if (matchedList.length === 0) return;
    setStep(2);
    setSubmitting(true);
    setDoneSubmitCount(0);

    const initialTasks: GuotongSubmitResult[] = matchedList.map((r, idx) => ({
      id: `gt-${idx}-${Date.now()}`,
      record: r.record,
      merchant: r.matchedMerchant!,
      status: 'pending',
    }));
    setSubmitResults(initialTasks);

    const updatedMerchants: Merchant[] = [];

    for (let i = 0; i < matchedList.length; i++) {
      const { record, matchedMerchant: merchant } = matchedList[i];
      if (!merchant) continue;

      setSubmitResults((prev) =>
        prev.map((t, idx) => (idx === i ? { ...t, status: 'running' } : t))
      );

      // 模拟向国通通道接口报备调用
      await new Promise((resolve) => setTimeout(resolve, 350 + Math.random() * 300));

      const isFail = matchedList.length > 1 ? i % 2 === 1 : Math.random() < 0.25;
      const networkSeq = `GT${Date.now().toString().slice(-8)}${String(1000 + i).slice(-3)}`;
      const time = nowStr();

      if (isFail) {
        const failReasons = [
          '国通通道商户实名核验未通过（身份证与法人姓名不符）',
          '商户经营地址与商户门头照定位不一致',
          '结算账户开户支行联行号异常，请核对支行信息',
          '通道侧商户进件风控拦截：行业类目暂未开放',
        ];
        const reason = failReasons[i % failReasons.length];

        setSubmitResults((prev) =>
          prev.map((t, idx) =>
            idx === i
              ? {
                  ...t,
                  status: 'failed',
                  networkSeq,
                  failedTime: time,
                  failedReason: reason,
                }
              : t
          )
        );
      } else {
        setSubmitResults((prev) =>
          prev.map((t, idx) =>
            idx === i
              ? {
                  ...t,
                  status: 'success',
                  networkSeq,
                  finishTime: time,
                }
              : t
          )
        );

        // 覆盖商户字段：商户编号对应银联商户号/三方主号，微信识别码对应微信子商户号，支付宝商户号对应支付宝子商户号
        const updated: Merchant = {
          ...merchant,
          thirdPartyMerchantId: record.merchantCode || merchant.thirdPartyMerchantId,
          unionpayMerchantId: record.merchantCode || merchant.unionpayMerchantId,
          wechatMerchantId: record.wechatMerchantId || merchant.wechatMerchantId,
          alipayMerchantId: record.alipayMerchantId || merchant.alipayMerchantId,
          actualAddress: record.actualAddress || merchant.actualAddress,
          branchName: record.branchName || merchant.branchName,
          bankManagerName: record.bankManagerName || merchant.bankManagerName,
          auditStatus: '审核通过',
          onboardingTime: merchant.onboardingTime || time,
        };
        updatedMerchants.push(updated);
      }

      setDoneSubmitCount((c) => c + 1);
    }

    setSubmitting(false);

    // 写入系统更新
    if (updatedMerchants.length > 0) {
      onBatchUpdate(updatedMerchants);
    }

    setStep(3);
  }

  const successList = useMemo(
    () => submitResults.filter((r) => r.status === 'success'),
    [submitResults]
  );
  const failedList = useMemo(
    () => submitResults.filter((r) => r.status === 'failed'),
    [submitResults]
  );

  /** 导出提交失败的数据（包含商户名称、聚合商户号，法人身份证号，银联商户号，入网流水号，失败时间，失败原因） */
  function exportFailedRecords() {
    if (failedList.length === 0) return;
    const headers = [
      '商户名称',
      '聚合商户号',
      '法人身份证号',
      '银联商户号',
      '入网流水号',
      '失败时间',
      '失败原因',
    ];
    const rows = failedList.map((r) => [
      r.merchant.merchantName,
      r.merchant.aggregatedMerchantId,
      r.merchant.idNumber || r.record.idNumber || '-',
      r.record.merchantCode || r.merchant.unionpayMerchantId || '-',
      r.networkSeq || '-',
      r.failedTime || nowStr(),
      r.failedReason || '未知异常',
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, '失败记录');
    XLSX.writeFile(wb, `华夏自收单GT_国通通道提交失败记录_${nowStr().slice(0, 10)}.xlsx`);
  }

  /** 重置并关闭 */
  function resetAndClose() {
    setStep(0);
    setFileName('');
    setRecords([]);
    setMatchResults([]);
    setSubmitResults([]);
    setSubmitting(false);
    onClose();
  }

  /** 分页组件 */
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
            <span className="min-w-[40px] text-center font-medium">
              {page} / {totalPages}
            </span>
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

  function renderStepContent() {
    if (step === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/30">
            <UploadCloud className="h-10 w-10 text-emerald-500" />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-7 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] cursor-pointer"
            >
              点击上传
            </button>
            <button
              onClick={downloadTemplate}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:border-emerald-500 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 cursor-pointer"
            >
              <Download size={14} />
              <span>下载标准导入模板</span>
            </button>
            <button
              onClick={simulateDemoUpload}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-medium text-emerald-700 shadow-sm transition-all hover:bg-emerald-100 hover:border-emerald-300 active:scale-[0.97] cursor-pointer"
            >
              <Play size={14} />
              <span>模拟导入演示</span>
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400 dark:text-zinc-500 font-normal">支持上传 .xlsx、.xls、.csv 格式表格文件（包含「法人代表」与「法人联系电话」列）</p>

          {polling && (
            <div className="mt-5 flex items-center gap-2 text-sm text-emerald-600">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              正在解析 Excel/CSV 表格并执行法人代表与法人联系电话双维度匹配校验…
            </div>
          )}

          {onBackToSelectChannel && !polling && (
            <button
              onClick={() => {
                resetAndClose();
                onBackToSelectChannel();
              }}
              className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 font-medium transition-colors cursor-pointer"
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
          {/* 指标卡片 */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl bg-emerald-50 p-5 text-center shadow-sm dark:bg-emerald-900/20">
              <div className="text-3xl font-bold text-emerald-600">{autoMatchedList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">匹配成功</div>
            </div>
            <div className="rounded-2xl bg-red-50 p-5 text-center shadow-sm dark:bg-red-900/20">
              <div className="text-3xl font-bold text-red-600">{abnormalList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">状态/候选异常</div>
            </div>
            <div className="rounded-2xl bg-amber-50 p-5 text-center shadow-sm dark:bg-amber-900/20">
              <div className="text-3xl font-bold text-amber-600">{unmatchedList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">未匹配商户</div>
            </div>
          </div>

          {/* 匹配成功列表 */}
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
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">法人代表</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">法人联系电话</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">
                        多鑫商户名称（聚合商户号）
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {autoMatchedList
                      .slice((autoMatchedPage - 1) * PAGE_SIZE, autoMatchedPage * PAGE_SIZE)
                      .map((r) => (
                        <tr
                          key={r.id}
                          className="border-t border-emerald-50 transition-colors hover:bg-emerald-50/40 dark:border-emerald-900/15 dark:hover:bg-emerald-900/10"
                        >
                          <td className="px-4 py-3 font-mono text-slate-700 dark:text-zinc-300">
                            {r.record.merchantCode || '-'}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-200">
                            {r.record.merchantName}
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-zinc-300">
                            {r.record.legalPerson || r.matchedMerchant?.legalPerson || '-'}
                          </td>
                          <td className="px-4 py-3 font-mono text-emerald-700 dark:text-emerald-400 font-medium">
                            {r.record.legalPhone || r.matchedMerchant?.contactPhone || '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-zinc-400">
                            <span className="font-medium text-slate-700 dark:text-zinc-300">
                              {r.matchedMerchant!.merchantName}
                            </span>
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

          {/* 异常数据 + 未匹配数据 模块 */}
          {(abnormalList.length > 0 || unmatchedList.length > 0) && (
            <div>
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-red-600">异常数据</h4>
                  <p className="mt-0.5 text-xs text-slate-500">
                    一键导出未手动匹配的异常商户数据，用于线下核实处理
                  </p>
                </div>
                <button
                  onClick={exportExceptions}
                  disabled={abnormalList.filter((r) => !r.manualMatched).length === 0}
                  className={`shrink-0 inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                    abnormalList.filter((r) => !r.manualMatched).length === 0
                      ? 'cursor-not-allowed border border-slate-200 text-slate-400'
                      : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700 cursor-pointer'
                  }`}
                >
                  导出异常商户数据
                </button>
              </div>

              {/* 异常数据表格 */}
              {abnormalList.length > 0 && (
                <div className="mb-5">
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">法人代表</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">法人联系电话</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">多鑫商户选择</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[220px]">异常原因</th>
                          <th className="w-14 px-3 py-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {abnormalList
                          .slice((abnormalPage - 1) * PAGE_SIZE, abnormalPage * PAGE_SIZE)
                          .map((r) => (
                            <tr
                              key={r.id}
                              className={`border-t transition-colors ${
                                r.manualMatched
                                    ? 'border-l-4 border-l-emerald-500 bg-emerald-100/70 dark:bg-emerald-900/30'
                                  : 'border-slate-100 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50'
                              }`}
                            >
                              <td className="px-4 py-3 whitespace-nowrap font-medium">{r.record.merchantCode || '-'}</td>
                              <td className="px-4 py-3 min-w-[260px] max-w-[360px] whitespace-normal break-words align-top" title={r.record.merchantName}>
                                {r.record.merchantName}
                              </td>
                              <td className="px-4 py-3 text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                                {r.record.legalPerson || '-'}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                                {r.record.legalPhone || '-'}
                              </td>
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
                                  <span className="mt-0.5 inline-block text-[11px] text-emerald-600">
                                    已手动匹配，将纳入覆盖
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 max-w-[280px] whitespace-normal break-words align-top text-red-500 font-medium leading-relaxed">{r.unmatchedFields?.join('；')}</td>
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

              {/* 未匹配数据（格式与导入数据表格式及表头完全一致） */}
              {unmatchedList.length > 0 && (
                <div>
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-amber-600">未匹配数据</h5>
                      <p className="mt-0.5 text-xs text-slate-500">
                        一键导出全部未匹配商户数据，用于线下核实处理
                      </p>
                    </div>
                    <button
                      onClick={exportUnmatched}
                      disabled={unmatchedList.length === 0}
                      className={`shrink-0 inline-flex items-center rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                        unmatchedList.length === 0
                          ? 'cursor-not-allowed border border-slate-200 text-slate-400'
                          : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700 cursor-pointer'
                      }`}
                    >
                      导出未匹配商户数据
                    </button>
                  </div>
                  <div className="overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                        <tr>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户号</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">三方商户名称</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">法人代表</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300">法人联系电话</th>
                          <th className="px-4 py-3 font-semibold text-slate-600 dark:text-zinc-300 min-w-[220px]">原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unmatchedList
                          .slice((unmatchedPage - 1) * PAGE_SIZE, unmatchedPage * PAGE_SIZE)
                          .map((r) => (
                            <tr
                              key={r.id}
                              className="border-t border-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-800/50"
                            >
                              <td className="px-4 py-3 font-medium font-mono">{r.record.merchantCode || '-'}</td>
                              <td className="px-4 py-3 max-w-[200px] truncate" title={r.record.merchantName}>
                                {r.record.merchantName || '-'}
                              </td>
                              <td className="px-4 py-3 text-slate-700 dark:text-zinc-300">{r.record.legalPerson || '-'}</td>
                              <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.record.legalPhone || '-'}</td>
                              <td className="px-4 py-3 max-w-[280px] whitespace-normal break-words align-top text-amber-600 leading-relaxed">{r.unmatchedFields?.join('；') || '系统内查询不到「法人代表」与「法人联系电话」同时匹配的商户'}</td>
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
            <p className="py-6 text-center text-sm text-slate-500">
              没有可覆盖的匹配商户，请修正数据后重新导入。
            </p>
          )}
        </div>
      );
    }

    if (step === 2) {
      const total = matchedList.length;
      const progress = total > 0 ? Math.floor((doneSubmitCount / total) * 100) : 0;
      return (
        <div className="space-y-5 py-4">
          <div>
            <div className="mb-2 flex justify-between text-xs font-medium text-slate-500">
              <span>正在批量提交商户资料到国通通道（总进度）：已完成 {doneSubmitCount} / 共 {total} 家</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-700">
              <div className="h-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="max-h-80 overflow-auto rounded-2xl border border-slate-200 shadow-sm dark:border-zinc-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50/80 backdrop-blur-sm dark:bg-zinc-800/80">
                <tr>
                  <th className="px-4 py-3 font-semibold text-slate-600">商户名称</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">聚合商户号</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">法人身份证号</th>
                  <th className="px-4 py-3 font-semibold text-slate-600">银联商户号</th>
                  <th className="px-4 py-3 font-semibold text-center">报备状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submitResults.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{item.merchant.merchantName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{item.merchant.aggregatedMerchantId}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{item.merchant.idNumber || item.record.idNumber || '-'}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {item.record.merchantCode || item.merchant.unionpayMerchantId || '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {item.status === 'pending' && <span className="text-slate-400">待处理</span>}
                      {item.status === 'running' && (
                        <span className="inline-flex items-center gap-1.5 text-blue-600 font-medium">
                          <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.3" />
                            <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          报备中…
                        </span>
                      )}
                      {item.status === 'success' && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 size={14} />
                          报备成功
                        </span>
                      )}
                      {item.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 text-red-600 font-medium" title={item.failedReason}>
                          <XCircle size={14} />
                          失败：{item.failedReason}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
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
            覆盖与国通通道报备完成
          </div>

          {/* 指标摘要 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-emerald-50 p-4 text-center shadow-sm dark:bg-emerald-900/20">
              <div className="text-2xl font-bold text-emerald-600">{successList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">报备成功商户</div>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4 text-center shadow-sm dark:bg-rose-900/20">
              <div className="text-2xl font-bold text-rose-600">{failedList.length}</div>
              <div className="mt-1 text-xs font-medium text-slate-500">报备失败商户</div>
            </div>
          </div>

          {/* 1. 提交成功商户列表 */}
          {successList.length > 0 && (
            <div>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <Check size={14} className="text-emerald-600" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">提交成功商户</h4>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                  共 {successList.length} 条（数据已覆盖并审核通过）
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-emerald-100 shadow-sm dark:border-emerald-900/30">
                <table className="w-full text-left text-xs">
                  <thead className="bg-emerald-50/60 dark:bg-emerald-900/15">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300 min-w-[220px]">商户名称</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">聚合商户号</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">法人身份证号</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">银联商户号</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">微信识别码</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">支付宝商户号</th>
                      <th className="px-4 py-3 font-semibold text-emerald-800 dark:text-emerald-300">入网流水号</th>
                      <th className="px-4 py-3 font-semibold text-center text-emerald-800 dark:text-emerald-300">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-50 dark:divide-emerald-900/15">
                    {successList
                      .slice((successPage - 1) * PAGE_SIZE, successPage * PAGE_SIZE)
                      .map((r) => (
                        <tr key={r.id} className="hover:bg-emerald-50/20 transition-colors">
                          <td className="px-4 py-3 max-w-[320px] whitespace-normal break-words align-top font-medium text-slate-800 dark:text-zinc-200">{r.merchant.merchantName}</td>
                          <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.merchant.aggregatedMerchantId}</td>
                          <td className="px-4 py-3 font-mono text-emerald-700 dark:text-emerald-400 font-medium">
                            {r.merchant.idNumber || r.record.idNumber || '-'}
                          </td>
                          <td className="px-4 py-3 font-mono font-medium text-emerald-700 dark:text-emerald-400">
                            {r.record.merchantCode || r.merchant.unionpayMerchantId || '-'}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.record.wechatMerchantId || '-'}</td>
                          <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.record.alipayMerchantId || '-'}</td>
                          <td className="px-4 py-3 font-mono text-slate-500 text-[11px]">{r.networkSeq || '-'}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800">
                              提交成功
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                <Pagination total={successList.length} page={successPage} setPage={setSuccessPage} />
              </div>
            </div>
          )}

          {/* 2. 提交失败商户列表（带一键导出失败记录功能） */}
          <div>
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <h4 className="text-sm font-semibold text-red-600 flex items-center gap-1.5">
                  <span>提交失败商户</span>
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-900/20 dark:text-rose-400">
                    共 {failedList.length} 条
                  </span>
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  一键导出提交国通通道失败的商户数据至本地，用于线下核实或重新报备
                </p>
              </div>
              <button
                onClick={exportFailedRecords}
                disabled={failedList.length === 0}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  failedList.length === 0
                    ? 'cursor-not-allowed border border-slate-200 text-slate-400 dark:border-zinc-700'
                    : 'border border-slate-800 bg-slate-800 text-white shadow-sm hover:bg-slate-700 cursor-pointer'
                }`}
              >
                <Download size={13} />
                <span>导出失败商户数据</span>
              </button>
            </div>

            {failedList.length > 0 ? (
              <div className="overflow-hidden rounded-2xl border border-rose-200 shadow-sm dark:border-rose-900/30">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-rose-50/60 text-slate-600 dark:bg-rose-900/15 dark:text-zinc-300">
                      <tr>
                        <th className="px-4 py-3 font-semibold min-w-[220px]">商户名称</th>
                        <th className="px-4 py-3 font-semibold">聚合商户号</th>
                        <th className="px-4 py-3 font-semibold">法人身份证号</th>
                        <th className="px-4 py-3 font-semibold">银联商户号</th>
                        <th className="px-4 py-3 font-semibold">入网流水号</th>
                        <th className="px-4 py-3 font-semibold">失败时间</th>
                        <th className="px-4 py-3 font-semibold min-w-[220px]">失败原因</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {failedList
                        .slice((failedPage - 1) * PAGE_SIZE, failedPage * PAGE_SIZE)
                        .map((r) => (
                          <tr key={r.id} className="hover:bg-rose-50/20 transition-colors">
                            <td className="px-4 py-3 max-w-[320px] whitespace-normal break-words align-top font-medium text-slate-800 dark:text-zinc-200">{r.merchant.merchantName}</td>
                            <td className="px-4 py-3 font-mono text-slate-600 dark:text-zinc-400">{r.merchant.aggregatedMerchantId}</td>
                            <td className="px-4 py-3 font-mono text-rose-700 font-medium dark:text-rose-400">
                              {r.merchant.idNumber || r.record.idNumber || '-'}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700 dark:text-zinc-300">
                              {r.record.merchantCode || r.merchant.unionpayMerchantId || '-'}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-500 text-[11px]">{r.networkSeq || '-'}</td>
                            <td className="px-4 py-3 text-slate-500 text-[11px]">{r.failedTime || '-'}</td>
                            <td className="px-4 py-3 max-w-[300px] whitespace-normal break-words align-top leading-relaxed text-rose-600 font-medium dark:text-rose-400">
                              {r.failedReason || '通道未知异常'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <Pagination total={failedList.length} page={failedPage} setPage={setFailedPage} />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400 dark:border-zinc-700">
                本次批量提交全部成功，无失败记录
              </div>
            )}
          </div>
        </div>
      );
    }

    return null;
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
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                华夏自收单-GT
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                终审中 → 审核通过
              </span>
            </div>
            <button
              onClick={resetAndClose}
              className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* 规则说明（使用华夏自有的说明文案） */}
          <div className="mb-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100/80 dark:border-emerald-900/30">
            <button
              onClick={() => setRulesExpanded((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-emerald-100/50 dark:hover:bg-emerald-900/25"
            >
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                使用范围：该功能仅限「华夏自收单-GT 通道」的商户，按「法人代表」「法人联系电话」双维度匹配后覆盖进件信息，并提交国通通道报备时使用。
              </span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-emerald-700 transition-transform dark:text-emerald-400 ${
                  rulesExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
            {rulesExpanded && (
              <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 border-t border-emerald-100/60 dark:border-emerald-900/20 pt-2">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">已匹配：</span>
                  导入数据中的「法人代表」与「法人联系电话」与系统商户同时一致，可直接覆盖进件信息并提交国通通道报备。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">异常数据：</span>
                  「法人代表」或「法人联系电话」仅命中一项，已匹配到候选系统商户，需要人工确认匹配关系后方可覆盖。
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">未匹配商户：</span>
                  系统内查询不到「法人代表」与「法人联系电话」同时匹配的商户信息（或导入文件缺少这两列），无法自动覆盖，需线下核实。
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
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white shadow-md shadow-emerald-600/25">
                      {i < step ? <Check size={16} /> : i + 1}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-400">
                      {i + 1}
                    </div>
                  )}
                  <span
                    className={`text-sm font-medium ${
                      i <= step ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px flex-1 min-w-[24px] ${
                      i < step ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-zinc-700'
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
              onClick={handleCoverAndSubmitGuotong}
              disabled={matchedList.length === 0 || submitting}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none cursor-pointer"
            >
              <span>覆盖并提交国通通道 ({matchedList.length})</span>
              <ChevronRight size={16} />
            </button>
          )}
          {step === 3 && (
            <button
              onClick={resetAndClose}
              className="rounded-full bg-emerald-600 px-8 py-2.5 text-sm font-semibold text-white shadow-md shadow-emerald-600/25 transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] cursor-pointer"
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
        className="flex w-full min-w-[220px] items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-600 dark:bg-zinc-800 cursor-pointer"
      >
        {selected ? (
          <div>
            <div className="font-medium text-slate-800 dark:text-zinc-200">{selected.merchant.merchantName}</div>
            <div className="text-slate-500 font-mono text-[11px]">聚合号: {selected.merchant.aggregatedMerchantId}</div>
            {selected.merchant.idNumber && (
              <div className="text-slate-500 font-mono text-[11px]">身份证: {selected.merchant.idNumber}</div>
            )}
            {selected.merchant.auditStatus !== '终审中' ? (
              <div className="text-red-500 font-semibold text-[11px]">状态：{selected.merchant.auditStatus}</div>
            ) : (
              <div className="text-emerald-600 font-medium text-[11px]">状态：终审中</div>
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
                value === c.merchant.id ? 'bg-emerald-50 dark:bg-emerald-900/30' : ''
              }`}
            >
              <div className="font-medium text-slate-800 dark:text-zinc-200">{c.merchant.merchantName}</div>
              <div className="text-slate-500 font-mono text-[11px]">聚合号: {c.merchant.aggregatedMerchantId}</div>
              {c.merchant.idNumber && (
                <div className="text-slate-500 font-mono text-[11px]">身份证: {c.merchant.idNumber}</div>
              )}
              {c.merchant.auditStatus !== '终审中' ? (
                <div className="text-red-500 font-medium text-[11px] mt-0.5">审核状态：{c.merchant.auditStatus}</div>
              ) : (
                <div className="text-emerald-600 font-medium text-[11px] mt-0.5">审核状态：终审中</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
