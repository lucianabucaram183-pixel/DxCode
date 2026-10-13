import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, Unlink, Coins, XCircle, ChevronDown, ChevronUp, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import { useDeviceDepositStore } from '../../store/useDeviceDepositStore';
import type { BindRecordItem } from '../../store/useInventoryStore';
import type { DeviceDepositRecordItem, DeviceTypeOption } from '../../types/deviceDeposit';

interface Props {
  open: boolean;
  onClose: () => void;
  merchants: Merchant[];
}

/** 步骤定义（共三步） */
const STEPS = [
  { key: 'import', label: '导入表格' },
  { key: 'verify', label: '核实信息并填写清除原因' },
  { key: 'done', label: '完成' },
] as const;

/** 确认导入后的动画文案（依次展示） */
const IMPORT_PHASES = [
  '正在导入…',
  '正在核验商户入网状态…',
  '正在核验商户设备绑定状态…',
  '正在核验商户服务费返还情况…',
];

/** 清除原因可选项标签 */
const REASON_TAGS = ['商户觉得贵', '商户无法参加银行活动', '商户不接受收取服务费', '其他'];

/** 退款申请自动填充原因 */
const REFUND_REASON = '清除商户需要退费，请尽快处理';

/** 将单条设备 SN 字段拆分为多个设备（支持逗号/分号/空格分隔，每个设备一条记录） */
function splitDeviceSns(raw?: string): string[] {
  const parts = (raw || '').split(/[，,;；、\s]+/).map((s) => s.trim()).filter(Boolean);
  return parts;
}



/** 当前操作人（按项目约定署名） */
const OPERATOR = '康蕊怡';

/** 导入记录字段键 */
type ImportRow = {
  商户名称: string;
  码牌ID: string;
  设备SN: string;
  法人姓名: string;
  所属业务员: string;
  聚合商户号: string;
};

const IMPORT_COLUMNS: (keyof ImportRow)[] = ['商户名称', '码牌ID', '设备SN', '法人姓名', '所属业务员', '聚合商户号'];

/** 下载标准导入模版 */
function downloadTemplate() {
  const headers = ['商户名称', '码牌ID', '设备SN', '法人姓名', '所属业务员', '聚合商户号'];
  const example = [['示例商户名称', 'MP000001', 'SN000001', '张三', '李四', '8392017564839201']];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...example]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '清除商户数据模版');
  XLSX.writeFile(wb, '清除商户数据导入模版.xlsx');
}

/** 解析表格行数（仅用于展示已导入的数据规模） */
function countDataRows(rawData: any[][]): number {
  if (!rawData || rawData.length < 2) return 0;
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (
      rowStr.includes('商户') ||
      rowStr.includes('聚合') ||
      rowStr.includes('码牌') ||
      rowStr.includes('设备') ||
      rowStr.includes('法人') ||
      rowStr.includes('业务员')
    ) {
      headerRowIdx = r;
      break;
    }
  }
  let count = 0;
  for (let r = headerRowIdx + 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === null || c.toString().trim() === '')) {
      continue;
    }
    count += 1;
  }
  return count;
}

/** 将原始二维数组解析为导入记录对象数组 */
function parseImportRows(rawData: any[][]): ImportRow[] {
  if (!rawData || rawData.length < 2) return [];
  // 定位表头行
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(6, rawData.length); r++) {
    const rowStr = (rawData[r] || []).map((c) => String(c ?? '').trim()).join('');
    if (
      rowStr.includes('商户') ||
      rowStr.includes('聚合') ||
      rowStr.includes('码牌') ||
      rowStr.includes('设备') ||
      rowStr.includes('法人') ||
      rowStr.includes('业务员')
    ) {
      headerRowIdx = r;
      break;
    }
  }
  const headers = (rawData[headerRowIdx] || []).map((h: any) => String(h ?? '').trim());
  const colIndex: Record<string, number> = {};
  const matchCol = (keys: string[]) => {
    for (let i = 0; i < headers.length; i++) {
      const h = headers[i];
      if (keys.some((k) => h.includes(k))) return i;
    }
    return -1;
  };
  IMPORT_COLUMNS.forEach((col) => {
    const map: Record<string, string[]> = {
      商户名称: ['商户名称', '名称'],
      码牌ID: ['码牌'],
      设备SN: ['设备', 'SN'],
      法人姓名: ['法人'],
      所属业务员: ['业务员'],
      聚合商户号: ['聚合'],
    };
    colIndex[col] = matchCol(map[col]);
  });

  const getVal = (row: any[], col: string) => {
    const i = colIndex[col];
    return i >= 0 && i < row.length ? (row[i] ?? '').toString().trim() : '';
  };

  const rows: ImportRow[] = [];
  for (let r = headerRowIdx + 1; r < rawData.length; r++) {
    const row = rawData[r];
    if (!row || row.length === 0 || row.every((c: any) => c === undefined || c === null || c.toString().trim() === '')) {
      continue;
    }
    // 若表头未匹配到任何列，则按位置顺序填充（前 6 列）
    if (IMPORT_COLUMNS.every((c) => colIndex[c] === -1)) {
      const rec = {} as ImportRow;
      IMPORT_COLUMNS.forEach((col, i) => {
        rec[col] = i < row.length ? (row[i] ?? '').toString().trim() : '';
      });
      rows.push(rec);
      continue;
    }
    rows.push({
      商户名称: getVal(row, '商户名称'),
      码牌ID: getVal(row, '码牌ID'),
      设备SN: getVal(row, '设备SN'),
      法人姓名: getVal(row, '法人姓名'),
      所属业务员: getVal(row, '所属业务员'),
      聚合商户号: getVal(row, '聚合商户号'),
    });
  }
  return rows;
}

type RowSeed = {
  hasDevice: boolean;
  serviceFeeReturned: boolean;
  alreadyApplied: boolean;
  appliedTime?: string;
  appliedOperator?: string;
};

type RowState = {
  reasons: string[];
  reasonText: string;
  unbindDone: boolean;
  refundDone: boolean;
  refundNote?: string;
};

/** 未填写时的空状态，避免访问 undefined.reasons.length */
const EMPTY_ROW_STATE: RowState = { reasons: [], reasonText: '', unbindDone: false, refundDone: false };

export default function ImportClearMerchantDataModal({ open, onClose, merchants }: Props) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importPhaseIdx, setImportPhaseIdx] = useState(0);

  const [fileName, setFileName] = useState('');
  const [rowCount, setRowCount] = useState(0);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const [rowStates, setRowStates] = useState<Record<number, RowState>>({});
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [unbinding, setUnbinding] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reasonRulesExpanded, setReasonRulesExpanded] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 联动：一键解绑设备 → 设备绑定与解绑记录；一键申请退费 → 押金退费审核
  const { addBindRecords } = useInventoryStore();
  const { addRefundRecords } = useDeviceDepositStore();

  /** 重置所有状态 */
  function resetState() {
    setCurrentStep(0);
    setImporting(false);
    setImportPhaseIdx(0);
    setFileName('');
    setRowCount(0);
    setImportRows([]);
    setRowStates({});
    setDragActive(false);
    setRefunding(false);
    setSubmitting(false);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function showToast(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  /** 发起清除：loading 3 秒后进入下一步并提示已提交 */
  function handleSubmitClear() {
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      showToast('已提交申请', 'success');
      setCurrentStep((s) => s + 1);
    }, 3000);
  }

  /** 加载演示数据：点击“选择文件”时直接模拟已导入 25 条商户数据
   *  其中前 24 条可在系统内匹配到商户，最后 1 条为系统未检测到的商户 */
  function loadDemoData() {
    const sample = merchants.slice(0, 24).map((m) => ({
      商户名称: m.merchantName || '',
      码牌ID: m.qrCodeId || `MP${m.id.padStart(6, '0')}`,
      设备SN: m.deviceInfo || `SN${m.id.padStart(6, '0')}`,
      法人姓名: m.legalPerson || '',
      所属业务员: m.salesPerson || '',
      聚合商户号: m.aggregatedMerchantId || '',
    }));
    // 未检测到的商户：系统内不存在该商户，仅作为上传表格原始数据展示
    sample.push({
      商户名称: '未匹配商户（演示数据）',
      码牌ID: 'MP999999',
      设备SN: 'SN999999',
      法人姓名: '张三',
      所属业务员: '李四',
      聚合商户号: '8392017564839999',
    });
    setFileName('演示数据.xlsx');
    setRowCount(sample.length);
    setImportRows(sample);
    showToast('已选择演示文件，共 ' + sample.length + ' 条数据', 'success');
  }

  /** 解析上传的表格文件 */
  async function processFile(file: File | null) {
    if (!file) return;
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
      const parsed = parseImportRows(rawData);
      if (parsed.length === 0) {
        alert('未能解析到有效的商户数据行，请确认文件格式！');
        return;
      }
      setFileName(file.name);
      setRowCount(parsed.length);
      setImportRows(parsed);
    } catch (err) {
      console.error('清除商户数据表格解析失败:', err);
      alert('解析表格文件失败，请确保上传了标准的 .xlsx、.xls 或 .csv 文件！');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    processFile(e.target.files?.[0] ?? null);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(true);
  }

  function handleDragLeave() {
    setDragActive(false);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    processFile(e.dataTransfer.files?.[0] ?? null);
  }

  /** 确认导入：隐藏第二、三区域，展示导入动画，动画结束后进入第二步 */
  function handleConfirmImport() {
    if (!fileName) {
      alert('请先导入表格文件');
      return;
    }
    setImporting(true);
  }

  /** 导入动画推进：依次点亮四个阶段，完成后进入核实信息步 */
  useEffect(() => {
    if (!importing) return;
    let idx = 0;
    setImportPhaseIdx(0);
    const timers: number[] = [];
    const tick = () => {
      if (idx >= IMPORT_PHASES.length - 1) {
        const t = window.setTimeout(() => {
          setImporting(false);
          setCurrentStep(1);
        }, 450);
        timers.push(t);
        return;
      }
      const t = window.setTimeout(() => {
        idx += 1;
        setImportPhaseIdx(idx);
        tick();
      }, 450);
      timers.push(t);
    };
    tick();
    return () => timers.forEach((t) => clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [importing]);

  /** 为每条导入记录匹配商户并生成演示用种子状态 */
  const matched = useMemo(() => {
    return importRows.map((row, idx) => {
      const merchant =
        merchants.find((m) => m.aggregatedMerchantId && m.aggregatedMerchantId === row.聚合商户号) ||
        merchants.find((m) => m.merchantName && m.merchantName === row.商户名称);

      // 确定性演示种子：用索引均匀覆盖五类场景
      const mod = idx % 6;
      let seed: RowSeed;
      if (mod === 5) {
        seed = {
          hasDevice: false,
          serviceFeeReturned: true,
          alreadyApplied: true,
          appliedTime: '2026-09-01 10:23:45',
          appliedOperator: OPERATOR,
        };
      } else if (mod === 1) {
        seed = { hasDevice: true, serviceFeeReturned: false, alreadyApplied: false };
      } else if (mod === 2) {
        seed = { hasDevice: true, serviceFeeReturned: true, alreadyApplied: false };
      } else if (mod === 3) {
        seed = { hasDevice: false, serviceFeeReturned: false, alreadyApplied: false };
      } else {
        seed = { hasDevice: false, serviceFeeReturned: true, alreadyApplied: false };
      }

      return { idx, row, merchant, seed };
    });
  }, [importRows, merchants]);

  /** 计算单条记录的最终分类
   * - 已解绑的商户仍保留在对应分组，便于就地填写清除原因
   * - 未解绑/未退费则分别进入 unbind/refund
   * - 障碍全部清除后仍留在原组，直到用户发起清除
   */
  function computeCategory(item: { idx: number; seed: RowSeed }, st?: RowState) {
    const s = st || rowStates[item.idx] || EMPTY_ROW_STATE;
    if (item.seed.alreadyApplied) return 'already' as const;
    if (item.seed.hasDevice && !s.unbindDone) return 'unbind' as const;
    if (item.seed.hasDevice && s.unbindDone && !item.seed.serviceFeeReturned && !s.refundDone) return 'refund' as const;
    if (item.seed.hasDevice && s.unbindDone) return 'unbind' as const;
    if (!item.seed.serviceFeeReturned && !s.refundDone) return 'refund' as const;
    if (!item.seed.serviceFeeReturned && s.refundDone && !item.seed.hasDevice) return 'refund' as const;
    return 'clearable' as const;
  }

  const grouped = useMemo(() => {
    const g = { clearable: [] as typeof matched, unbind: [] as typeof matched, refund: [] as typeof matched, already: [] as typeof matched };
    matched.forEach((item) => {
      // 未检测到的商户（系统中不存在）不参与清除分类，仅在「未检测到的商户」模块展示
      if (!item.merchant) return;
      const cat = computeCategory(item);
      g[cat].push(item);
    });
    return g;
  }, [matched, rowStates]);

  /** 未检测到的商户：上传表格中未匹配到系统商户的记录（仅展示上传数据） */
  const unmatchedItems = useMemo(() => {
    return matched.filter((item) => !item.merchant);
  }, [matched]);

  /** 第三步（处理不符合条件商户）需要展示的商户：未解绑设备或未退费
   *  排序按初始状态确定：仅未解绑 → 设备未解绑且未退费 → 仅未退费，后续操作不改变顺序 */
  const step3Items = useMemo(() => {
    const items = matched.filter((item) => item.merchant && (item.seed.hasDevice || !item.seed.serviceFeeReturned));
    return items.sort((a, b) => {
      const aNeedsUnbind = a.seed.hasDevice;
      const aNeedsRefund = !a.seed.serviceFeeReturned;
      const bNeedsUnbind = b.seed.hasDevice;
      const bNeedsRefund = !b.seed.serviceFeeReturned;
      const order = (u: boolean, r: boolean) => {
        if (u && !r) return 0;      // 仅未解绑
        if (u && r) return 1;       // 设备未解绑且未退费
        if (!u && r) return 2;      // 仅未退费
        return 3;
      };
      return order(aNeedsUnbind, aNeedsRefund) - order(bNeedsUnbind, bNeedsRefund);
    });
  }, [matched]);

  /** 本次提交申请清除的商户：障碍已清除且清除原因填写完整 */
  const submittedClearItems = useMemo(() => {
    const all = [...grouped.clearable, ...grouped.unbind, ...grouped.refund];
    return all.filter((item) => {
      const st = rowStates[item.idx] || EMPTY_ROW_STATE;
      const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
      const obstacleCleared =
        (!item.seed.hasDevice || st.unbindDone) && (item.seed.serviceFeeReturned || st.refundDone);
      return st.reasons.length >= 1 && textValid && obstacleCleared;
    });
  }, [grouped, rowStates]);

  /** 所有障碍已清除且已填完整清除原因的商户数量 */
  const clearReadyCount = submittedClearItems.length;

  /** 第二步：尚未解绑的商户数量 */
  const unbindPendingCount = useMemo(() => {
    return grouped.unbind.filter((item) => !(rowStates[item.idx]?.unbindDone)).length;
  }, [grouped.unbind, rowStates]);

  /** 第二步：尚未申请退费的商户数量 */
  const refundPendingCount = useMemo(() => {
    return grouped.refund.filter((item) => !(rowStates[item.idx]?.refundDone)).length;
  }, [grouped.refund, rowStates]);

  /** 第三步：尚未解绑 / 未退费的商户数量 */
  const step3UnbindPendingCount = useMemo(() => {
    return step3Items.filter((item) => item.seed.hasDevice && !rowStates[item.idx]?.unbindDone).length;
  }, [step3Items, rowStates]);
  const step3RefundPendingCount = useMemo(() => {
    return step3Items.filter((item) => !item.seed.serviceFeeReturned && !rowStates[item.idx]?.refundDone).length;
  }, [step3Items, rowStates]);

  /** 第四步：完成页统计 */
  const importedCount = matched.length;
  const clearAppliedCount = grouped.clearable.length;
  const refundAppliedCount = grouped.refund.filter((item) => rowStates[item.idx]?.refundDone).length;

  function toggleReason(idx: number, tag: string) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      const reasons = cur.reasons.includes(tag)
        ? cur.reasons.filter((t) => t !== tag)
        : [...cur.reasons, tag];
      return { ...prev, [idx]: { ...cur, reasons } };
    });
  }

  function setReasonText(idx: number, text: string) {
    setRowStates((prev) => {
      const cur = prev[idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
      return { ...prev, [idx]: { ...cur, reasonText: text } };
    });
  }

  function handleUnbindAll(items: ClearTableItem[]) {
    if (unbinding) return;
    setUnbinding(true);
    setTimeout(() => {
      // 仅对本次尚未解绑的商户写入解绑记录（每个设备一条）
      const newBinds: Omit<BindRecordItem, 'id' | 'actionTime'>[] = [];
      items.forEach((item) => {
        if (rowStates[item.idx]?.unbindDone) return;
        const sns = splitDeviceSns(item.row.设备SN || item.merchant?.deviceInfo);
        const list = sns.length ? sns : ['—'];
        list.forEach((sn) => {
          newBinds.push({
            category: '设备',
            deviceSn: sn,
            hardwareName: item.merchant?.deviceTypes?.[0] || '碰一下',
            merchantName: item.row.商户名称 || '—',
            merchantNo: item.row.聚合商户号 || '—',
            actionType: '解绑',
            operator: OPERATOR,
            remark: '商户清除申请，设备解绑',
          });
        });
      });
      if (newBinds.length) addBindRecords(newBinds);

      setRowStates((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          const cur = next[item.idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
          if (!cur.unbindDone) {
            next[item.idx] = { ...cur, unbindDone: true };
          }
        });
        return next;
      });
      setUnbinding(false);
      showToast('已解绑成功', 'success');
    }, 3000);
  }

  function handleRefundAll(items: ClearTableItem[]) {
    if (refunding) return;
    setRefunding(true);
    setTimeout(() => {
      const now = new Date().toLocaleString();
      // 仅对本次尚未申请退费的商户写入退费审核记录（每个设备一条，退费原因统一为需要清除商户）
      const newRefunds: Omit<DeviceDepositRecordItem, 'id'>[] = [];
      items.forEach((item) => {
        if (rowStates[item.idx]?.refundDone) return;
        const sns = splitDeviceSns(item.row.设备SN || item.merchant?.deviceInfo);
        const list = sns.length ? sns : ['—'];
        list.forEach((sn) => {
          newRefunds.push({
            duoxinbaoAccount: `DXB-${item.row.聚合商户号 || item.idx}`,
            duoxinbaoNickname: item.row.商户名称 || '—',
            deviceSn: sn,
            deviceType: (item.merchant?.deviceTypes?.[0] as DeviceTypeOption) || '碰一下',
            payChannel: '易生通道',
            thirdPartyOrderNo: `YS-CLEAR-${Date.now()}-${item.idx}`,
            merchantOrderNo: `MO-CLEAR-${item.idx}`,
            merchantNo: item.row.聚合商户号 || '—',
            merchantName: item.row.商户名称 || '—',
            merchantPhone: '',
            payMethod: '微信',
            payTime: now,
            payAmount: 199,
            payStatus: '支付成功',
            salesmanAccount: '—',
            salesmanName: item.row.所属业务员 || '—',
            teamName: '—',
            branchOffice: '—',
            opsCenter: '—',
            policyName: '—',
            auditStatus: '待审核',
            refundStatus: '未退款',
            refundReason: '需要清除商户',
            refundMethod: '线上原路退款',
            refundType: '平台退款',
            isDeviceUnbound: true,
            refundApplyTime: now,
            refundApplicant: OPERATOR,
            legalPersonName: item.row.法人姓名 || '—',
          });
        });
      });
      if (newRefunds.length) addRefundRecords(newRefunds);

      setRowStates((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          const cur = next[item.idx] || { reasons: [], reasonText: '', unbindDone: false, refundDone: false };
          if (!cur.refundDone) {
            next[item.idx] = { ...cur, refundDone: true, refundNote: REFUND_REASON };
          }
        });
        return next;
      });
      setRefunding(false);
      showToast('已申请，等待财务审核', 'success');
    }, 3000);
  }

  /** 导出未能正常申请清除的商户（第 3 步）：未解绑/未退费/未填写清除原因 */
  function handleExportFailed() {
    const failed = step3Items.filter((item) => {
      const st = rowStates[item.idx] || EMPTY_ROW_STATE;
      const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
      return !(item.seed.serviceFeeReturned && (!item.seed.hasDevice || st.unbindDone) && st.reasons.length >= 1 && textValid);
    });
    const rows = failed.map((item) => ({
      商户名称: item.row.商户名称 || '',
      聚合商户号: item.row.聚合商户号 || '',
      所属通道: item.merchant?.channel || '',
      码牌ID: item.seed.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
      设备SN: item.seed.hasDevice ? item.row.设备SN || item.merchant?.deviceInfo || '' : '',
      退费情况: item.seed.serviceFeeReturned ? '是' : rowStates[item.idx]?.refundDone ? '已申请' : '否',
      法人姓名: item.row.法人姓名 || '',
      所属业务员: item.row.所属业务员 || '',
      入网审核状态: item.merchant?.auditStatus || '',
      三方商户号: item.merchant?.thirdPartyMerchantId || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '未能正常申请清除的商户');
    XLSX.writeFile(wb, '未能正常申请清除的商户.xlsx');
  }

  /** 清除原因文本（标签 + 补充说明） */
  function reasonTextOf(item: ClearTableItem) {
    const st = rowStates[item.idx] || EMPTY_ROW_STATE;
    const tags = st.reasons.join('、');
    return [tags, st.reasonText].filter(Boolean).join(' | ');
  }

  /** 导出未提交申请清除的商户（四个模块合并为多 Sheet） */
  function handleExportAll() {
    const submittedIdx = new Set(submittedClearItems.map((item) => item.idx));
    const clearableRows = grouped.clearable
      .filter((item) => !submittedIdx.has(item.idx))
      .map((item) => ({
        商户名称: item.row.商户名称 || '',
        聚合商户号: item.row.聚合商户号 || '',
        所属通道: item.merchant?.channel || '',
        码牌ID: item.seed?.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
        设备SN: item.seed?.hasDevice ? item.row.设备SN || item.merchant?.deviceInfo || '' : '',
        法人姓名: item.row.法人姓名 || '',
        所属业务员: item.row.所属业务员 || '',
        入网审核状态: item.merchant?.auditStatus || '',
        三方商户号: item.merchant?.thirdPartyMerchantId || '',
        选择清除原因: reasonTextOf(item),
      }));

    const alreadyRows = grouped.already.map((item) => ({
      商户名称: item.row.商户名称 || '',
      聚合商户号: item.row.聚合商户号 || '',
      所属通道: item.merchant?.channel || '',
      法人姓名: item.row.法人姓名 || '',
      所属业务员: item.row.所属业务员 || '',
      入网审核状态: item.merchant?.auditStatus || '',
      三方商户号: item.merchant?.thirdPartyMerchantId || '',
      申请清除时间: item.seed?.appliedTime || '',
      申请人: item.seed?.appliedOperator || '',
    }));

    // 与 Step3Table 一致：存在「障碍已清除」的行时才导出清除原因列
    const showReasonColumn = step3Items.some((item) => {
      const st = rowStates[item.idx] || EMPTY_ROW_STATE;
      return item.seed.serviceFeeReturned && (!item.seed.hasDevice || st.unbindDone);
    });
    const step3Rows = step3Items.map((item) => {
      const st = rowStates[item.idx];
      return {
        商户名称: item.row.商户名称 || '',
        聚合商户号: item.row.聚合商户号 || '',
        所属通道: item.merchant?.channel || '',
        码牌ID: item.seed.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
        设备SN: item.seed.hasDevice ? item.row.设备SN || item.merchant?.deviceInfo || '' : '',
        退费情况: item.seed.serviceFeeReturned ? '是' : st?.refundDone ? '已申请' : '否',
        法人姓名: item.row.法人姓名 || '',
        所属业务员: item.row.所属业务员 || '',
        入网审核状态: item.merchant?.auditStatus || '',
        三方商户号: item.merchant?.thirdPartyMerchantId || '',
        ...(showReasonColumn ? { 选择清除原因: reasonTextOf(item) } : {}),
      };
    });

    const unmatchedRows = unmatchedItems.map((item) => ({
      商户名称: item.row.商户名称 || '',
      聚合商户号: item.row.聚合商户号 || '',
      码牌ID: item.row.码牌ID || '',
      设备SN: item.row.设备SN || '',
      法人姓名: item.row.法人姓名 || '',
      所属业务员: item.row.所属业务员 || '',
    }));

    const sheets: { name: string; rows: Record<string, string>[] }[] = [
      { name: '符合清除条件', rows: clearableRows },
      { name: '已申请清除或已清除', rows: alreadyRows },
      { name: '设备绑定中或未退费商户', rows: step3Rows },
      { name: '未检测到的商户', rows: unmatchedRows },
    ];

    const wb = XLSX.utils.book_new();
    sheets.forEach(({ name, rows }) => {
      const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 提示: '暂无可导出的数据' }]);
      XLSX.utils.book_append_sheet(wb, ws, name);
    });
    XLSX.writeFile(wb, '未提交申请清除的商户.xlsx');
    showToast('导出成功', 'success');
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] bg-white shadow-2xl dark:bg-zinc-900">
        {/* Toast 提示 */}
        {toast && (
          <div className="absolute right-4 top-4 z-[200] animate-in fade-in slide-in-from-top-4 duration-200">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold ${
                toast.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              {toast.type === 'error' ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
              {toast.text}
            </div>
          </div>
        )}
        {/* 头部：标题 + 关闭按钮 */}
        <div className="border-b border-slate-100 px-8 py-5 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-zinc-50">
              导入清除商户数据
            </h3>
            <button
              onClick={handleClose}
              className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* 第一模块：步骤区域（实时） */}
          <div className="mt-5 flex items-center gap-2">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.key}>
                <div className="flex items-center gap-2">
                  {i < currentStep ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white shadow-md shadow-emerald-500/25">
                      <Check size={16} />
                    </div>
                  ) : i === currentStep ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white shadow-md shadow-primary-600/25">
                      {i + 1}
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-500 dark:bg-zinc-700 dark:text-zinc-400">
                      {i + 1}
                    </div>
                  )}
                  <span
                    className={`text-sm font-medium ${
                      i <= currentStep
                        ? 'text-primary-700 dark:text-primary-400 font-semibold'
                        : 'text-slate-400 dark:text-zinc-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`h-px flex-1 min-w-[24px] ${
                      i < currentStep ? 'bg-emerald-400' : 'bg-slate-200 dark:bg-zinc-700'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* 第二步：清除原因填写说明 */}
          {currentStep === 1 && (
            <div className="mt-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100/80 dark:border-emerald-900/30">
              <button
                onClick={() => setReasonRulesExpanded((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-emerald-100/50 dark:hover:bg-emerald-900/25 cursor-pointer"
              >
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  清除商户需要按要求填写清除原因
                </span>
                <ChevronDown
                  size={16}
                  className={`shrink-0 text-emerald-700 transition-transform dark:text-emerald-400 ${
                    reasonRulesExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {reasonRulesExpanded && (
                <div className="space-y-1.5 px-4 pb-3 text-xs leading-relaxed text-slate-700 dark:text-zinc-300 border-t border-emerald-100/60 dark:border-emerald-900/20 pt-2">
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">填写要求：</span>
                    每一条商户均需从清除原因标签中选择至少 1 项，并补充填写不少于 5 个字的说明，方可提交清除申请。
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">原因标签：</span>
                    {REASON_TAGS.join(' / ')}，如无匹配项请选择「其他」并在补充说明中详细描述。
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">前置条件：</span>
                    设备需完成解绑、服务费需完成返还，两者均满足后才可填写清除原因并申请清除。
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto px-8 py-6">
          {importing ? (
            /* 导入过场：中间为 MD3 风格圆形进度动画，底部固定位置逐条播放文案 */
            <div className="flex h-full min-h-[22rem] flex-col">
              <style>{`@keyframes phase-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
              <div className="flex flex-1 items-center justify-center">
                {/* 跳动圆点 loading */}
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 animate-bounce rounded-full bg-primary-500 [animation-delay:-0.3s]" />
                  <div className="h-3 w-3 animate-bounce rounded-full bg-primary-500 [animation-delay:-0.15s]" />
                  <div className="h-3 w-3 animate-bounce rounded-full bg-primary-500" />
                </div>
              </div>
              <div className="flex h-14 shrink-0 items-center justify-center">
                <p
                  key={importPhaseIdx}
                  className="animate-[phase-in_0.35s_ease-out] text-base font-medium text-slate-600 dark:text-zinc-300"
                >
                  {IMPORT_PHASES[importPhaseIdx]}
                </p>
              </div>
            </div>
          ) : currentStep === 0 ? (
            /* 第一步：第二区域（模版下载）+ 第三区域（导入表格） */
            <div className="space-y-4">
              {/* 第二区域：下载标准导入 Excel 模板 */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-zinc-700 dark:bg-zinc-800/60">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">
                  1. 下载标准导入 Excel 模板
                </h4>
                <button
                  onClick={() => {
                    downloadTemplate();
                    showToast('清除商户数据导入模板下载成功', 'success');
                  }}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition-all hover:bg-slate-100 hover:text-slate-900 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-700 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  <FileDown size={16} className="text-slate-500" />
                  <span>下载《清除商户数据导入模板.xlsx》</span>
                </button>
              </div>

              {/* 第三区域：导入表格（支持拖拽） */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
                  dragActive
                    ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-900/20'
                    : 'border-slate-300 bg-white dark:border-zinc-600 dark:bg-zinc-900'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <UploadCloud
                  size={40}
                  className={`mb-3 transition-colors ${
                    dragActive ? 'text-emerald-500' : 'text-slate-300 dark:text-zinc-500'
                  }`}
                />
                <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">
                  点击选择或直接拖拽 Excel 文件到此处
                </p>
                <button
                  onClick={loadDemoData}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-500/25 transition-all hover:bg-emerald-600 active:scale-[0.97] cursor-pointer"
                >
                  选择文件
                </button>
                {fileName && (
                  <div className="mt-4 flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-1.5 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                    <CheckCircle2 size={16} />
                    <span className="font-medium">{fileName}</span>
                    <span className="text-xs opacity-80">（共 {rowCount} 条数据）</span>
                  </div>
                )}
              </div>
            </div>
          ) : currentStep === 1 ? (
            /* 第二步：核实信息并填写清除原因 */
            <div className="space-y-6">
              {/* 符合清除条件 */}
              <CategoryCard
                title="符合清除条件"
                desc="未绑定设备且已返还服务费，可直接申请清除"
                color="emerald"
                count={grouped.clearable.length}
                defaultExpanded={false}
              >
                {grouped.clearable.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <ClearTable
                    items={grouped.clearable}
                    variant="clear"
                    rowStates={rowStates}
                    emptyState={EMPTY_ROW_STATE}
                    reasonTags={REASON_TAGS}
                    onToggleReason={toggleReason}
                    onSetReasonText={setReasonText}
                  />
                )}
              </CategoryCard>

              {/* 已申请或已清除 */}
              <CategoryCard
                title="已申请清除 / 已清除"
                desc="系统检测到该商户已申请过清除或已清除，无需重复处理"
                color="slate"
                count={grouped.already.length}
                defaultExpanded={false}
              >
                {grouped.already.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <ClearTable
                    items={grouped.already}
                    variant="already"
                    rowStates={rowStates}
                    emptyState={EMPTY_ROW_STATE}
                    reasonTags={REASON_TAGS}
                    onToggleReason={toggleReason}
                    onSetReasonText={setReasonText}
                  />
                )}
              </CategoryCard>

              {/* 设备绑定中或未退费商户 */}
              <CategoryCard
                title="设备绑定中或未退费商户"
                desc="需先完成设备解绑或退费申请，并填写清除原因后方可申请清除"
                color="slate"
                count={step3Items.length}
                defaultExpanded={false}
                action={
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleUnbindAll(step3Items)}
                      disabled={step3UnbindPendingCount === 0 || unbinding}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 shadow-sm transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300 dark:hover:bg-red-900/30"
                    >
                      {unbinding ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Unlink size={13} />
                      )}
                      {unbinding
                        ? '解绑中…'
                        : `一键解绑设备 ${step3UnbindPendingCount > 0 ? `(${step3UnbindPendingCount} 户)` : ''}`}
                    </button>
                    <button
                      onClick={() => handleRefundAll(step3Items)}
                      disabled={step3RefundPendingCount === 0 || refunding}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 shadow-sm transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-sky-900/40 dark:bg-sky-900/20 dark:text-sky-300 dark:hover:bg-sky-900/30"
                    >
                      {refunding ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Coins size={13} />
                      )}
                      {refunding
                        ? '申请中…'
                        : `一键申请退费 ${step3RefundPendingCount > 0 ? `(${step3RefundPendingCount} 户)` : ''}`}
                    </button>
                  </div>
                }
              >
                {step3Items.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <Step3Table
                    items={step3Items}
                    rowStates={rowStates}
                    emptyState={EMPTY_ROW_STATE}
                    reasonTags={REASON_TAGS}
                    onToggleReason={toggleReason}
                    onSetReasonText={setReasonText}
                  />
                )}
              </CategoryCard>

              {/* 未检测到的商户 */}
              <CategoryCard
                title="未检测到的商户"
                desc="系统未检测到该商户，请核对上传表格中的商户信息"
                color="slate"
                count={unmatchedItems.length}
                defaultExpanded={false}
              >
                {unmatchedItems.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <UnmatchedTable items={unmatchedItems} />
                )}
              </CategoryCard>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              <div className="flex flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <CheckCircle2 size={32} />
                </div>
                <h4 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">操作已提交</h4>
                <p className="inline-flex flex-wrap items-center justify-center gap-1 text-xs text-slate-900 dark:text-zinc-100">
                  可前往
                  <button
                    onClick={() => {
                      onClose();
                      navigate('/merchant/clear-records');
                    }}
                    className="font-semibold hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    清除商户记录
                  </button>
                  页面查看审核进度
                </p>
              </div>

              <ResultSection title="已申请清除" items={submittedClearItems} />
              <ResultSection
                title="申请退费"
                items={grouped.refund.filter((item) => rowStates[item.idx]?.refundDone)}
              />
            </div>
          )}
        </div>

        {/* 底部操作 */}
        {!importing && (
          <div className="flex justify-end gap-3 border-t border-slate-100 px-8 py-4 dark:border-zinc-800">
            {currentStep === 0 && (
              <>
                <button
                  onClick={handleClose}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  取消
                </button>
                <button
                  onClick={handleConfirmImport}
                  disabled={!fileName}
                  className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                >
                  确认导入
                </button>
              </>
            )}
            {currentStep === 1 && (
              <>
                <span className="inline-flex items-center text-xs text-slate-500 dark:text-zinc-400">
                  仅导出未提交申请清除的商户
                </span>
                <button
                  onClick={handleExportAll}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  导出
                </button>
                <button
                  onClick={handleSubmitClear}
                  disabled={submitting}
                  className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="animate-spin" size={16} />
                      提交中…
                    </span>
                  )                   : (
                    `申请清除（${clearReadyCount}）`
                  )}
                </button>
              </>
            )}
            {currentStep > 1 && (
              <button
                onClick={handleClose}
                className="rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-primary-600/25 transition-all hover:bg-primary-700 active:scale-[0.97] cursor-pointer"
              >
                完成
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** 分类卡片容器 */
function CategoryCard({
  title,
  desc,
  color,
  count,
  children,
  action,
  defaultExpanded = true,
}: {
  title: string;
  desc: string;
  color: 'emerald' | 'amber' | 'sky' | 'slate';
  count: number;
  children: React.ReactNode;
  action?: React.ReactNode;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const colorCls: Record<string, string> = {
    emerald: 'border-slate-200 dark:border-zinc-700',
    amber: 'border-slate-200 dark:border-zinc-700',
    sky: 'border-slate-200 dark:border-zinc-700',
    slate: 'border-slate-200 dark:border-zinc-700',
  };
  const titleColorCls: Record<string, string> = {
    emerald: 'text-emerald-600 dark:text-emerald-400',
    amber: 'text-amber-600 dark:text-amber-400',
    sky: 'text-sky-600 dark:text-sky-400',
    slate: 'text-slate-700 dark:text-zinc-300',
  };
  return (
    <div className="space-y-2">
      <div className="px-1">
        <div className="flex items-center gap-2">
          <h4 className={`text-[15px] font-semibold ${titleColorCls[color]}`}>{title}</h4>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-sm text-slate-500 shadow-sm transition-colors hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
            aria-label={expanded ? '收起' : '展开'}
          >
            <span>（{count} 户）</span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className="text-sm text-slate-500">{desc}</p>
          {expanded && action}
        </div>
      </div>
      {expanded && (
        <div className={`overflow-hidden rounded-2xl border ${colorCls[color]}`}>
          {children}
        </div>
      )}
    </div>
  );
}

function EmptyHint() {
  return <div className="px-4 py-6 text-center text-xs text-slate-400">暂无可匹配的商户</div>;
}

/** 分类表格：同一情况下的商户共用一个表头；清除原因在「选择清除原因」列内填写 */
type ClearTableItem = { idx: number; row: ImportRow; merchant?: Merchant; seed?: RowSeed };

/** 完成页结果区块：仅展示商户名称和聚合商户号 */
function ResultSection({ title, items }: { title: string; items: ClearTableItem[] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
      <h5 className="mb-3 text-sm font-semibold text-slate-800 dark:text-zinc-200">
        {title}
        <span className="ml-2 text-xs font-normal text-slate-500 dark:text-zinc-400">（{items.length} 户）</span>
      </h5>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-zinc-500">无</p>
      ) : (
        <div className="max-h-48 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 dark:bg-zinc-800 dark:text-zinc-400">
              <tr>
                <th className="px-3 py-2">商户名称</th>
                <th className="px-3 py-2">聚合商户号</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-700">
              {items.map((item) => (
                <tr key={item.idx}>
                  <td className="px-3 py-2 text-slate-700 dark:text-zinc-300">{item.row.商户名称 || '—'}</td>
                  <td className="px-3 py-2 font-mono text-slate-600 dark:text-zinc-400">{item.row.聚合商户号 || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** 清除原因编辑器：提取为模块级组件，保持函数引用稳定，避免受控 textarea 在每次输入时被重建导致中文输入法（IME）中断 */
function ReasonEditor({
  rowIdx,
  rowState,
  reasonTags,
  onToggleReason,
  onSetReasonText,
}: {
  rowIdx: number;
  rowState: RowState;
  reasonTags: string[];
  onToggleReason: (idx: number, tag: string) => void;
  onSetReasonText: (idx: number, text: string) => void;
}) {
  return (
    <div className="rounded-lg border border-slate-200 px-2.5 py-2 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-800">
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        {reasonTags.map((tag) => {
          const active = rowState.reasons.includes(tag);
          return (
            <button
              key={tag}
              onClick={() => onToggleReason(rowIdx, tag)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-primary-500 bg-primary-50 text-primary-700 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <textarea
        value={rowState.reasonText || ''}
        onChange={(e) => onSetReasonText(rowIdx, e.target.value)}
        placeholder="请选择至少一个合适的标签，并补充说明不少于5个字"
        className="h-[2rem] w-full resize-none border-0 bg-transparent p-0 text-sm outline-none placeholder:text-slate-400"
      />
    </div>
  );
}

/** 第三步统一表格：设备绑定中或未退费商户 */
function Step3Table({
  items,
  rowStates,
  emptyState,
  reasonTags,
  onToggleReason,
  onSetReasonText,
}: {
  items: ClearTableItem[];
  rowStates: Record<number, RowState>;
  emptyState: RowState;
  reasonTags: string[];
  onToggleReason: (idx: number, tag: string) => void;
  onSetReasonText: (idx: number, text: string) => void;
}) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';

  function obstacleCleared(item: ClearTableItem) {
    const st = rowStates[item.idx] || emptyState;
    // 仅当服务费已返还（退费情况显示“是”）且设备已解绑时，才允许填写清除原因
    return item.seed.serviceFeeReturned && (!item.seed.hasDevice || st.unbindDone);
  }

  const showReasonColumn = items.some(obstacleCleared);

  return (
    <div className="overflow-x-auto">
      <table className="w-auto whitespace-nowrap text-left">
        <thead>
          <tr className="text-slate-500">
            <th className={`${cell} font-semibold`}>商户名称</th>
            <th className={`${cell} font-semibold`}>聚合商户号</th>
            <th className={`${cell} font-semibold`}>所属通道</th>
            <th className={`${cell} font-semibold`}>码牌ID</th>
            <th className={`${cell} font-semibold`}>设备SN</th>
            <th className={`${cell} font-semibold`}>退费情况</th>
            <th className={`${cell} font-semibold`}>法人姓名</th>
            <th className={`${cell} font-semibold`}>所属业务员</th>
            <th className={`${cell} font-semibold`}>入网审核状态</th>
            <th className={`${cell} font-semibold`}>三方商户号</th>
            {showReasonColumn && (
              <th className={`${cell} font-semibold min-w-[28rem]`}>选择清除原因</th>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { row, merchant, idx } = item;
            const st = rowStates[idx] || emptyState;
            const cleared = obstacleCleared(item);
            const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
            return (
              <tr key={idx} className="border-t border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
                <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                <td className={cell}>{merchant?.channel || '-'}</td>
                <td className={cell}>{item.seed.hasDevice ? row.码牌ID || merchant?.qrCodeId || '-' : '-'}</td>
                <td className={cell}>
                  {item.seed.hasDevice ? (
                    <div className="flex flex-col gap-0.5">
                      <span>{row.设备SN || merchant?.deviceInfo || '-'}</span>
                      {st.unbindDone && <span className="text-emerald-600">已解绑</span>}
                    </div>
                  ) : (
                    '-'
                  )}
                </td>
                <td className={cell}>
                  {item.seed.serviceFeeReturned ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">是</span>
                  ) : st.refundDone ? (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700 dark:bg-sky-900/20 dark:text-sky-300">已申请</span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-300">否</span>
                  )}
                </td>
                <td className={cell}>{row.法人姓名 || '-'}</td>
                <td className={cell}>{row.所属业务员 || '-'}</td>
                <td className={cell}>{merchant?.auditStatus || '-'}</td>
                <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
                {showReasonColumn && (
                  <td className="py-2.5 text-sm align-top min-w-[28rem]">
                    {cleared ? (
                      <>
                        <ReasonEditor
                          rowIdx={idx}
                          rowState={st}
                          reasonTags={reasonTags}
                          onToggleReason={onToggleReason}
                          onSetReasonText={onSetReasonText}
                        />
                        {st.reasons.length >= 1 && textValid && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-emerald-600">
                            <CheckCircle2 size={11} /> 清除原因已填写完整
                          </p>
                        )}
                      </>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

    </div>
  );
}

/** 未检测到的商户表格：仅展示上传表格中的原始数据 */
function UnmatchedTable({ items }: { items: { idx: number; row: ImportRow }[] }) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';
  return (
    <div className="overflow-x-auto">
      <table className="w-auto whitespace-nowrap text-left">
        <thead>
          <tr className="text-slate-500">
            <th className={`${cell} font-semibold`}>商户名称</th>
            <th className={`${cell} font-semibold`}>聚合商户号</th>
            <th className={`${cell} font-semibold`}>码牌ID</th>
            <th className={`${cell} font-semibold`}>设备SN</th>
            <th className={`${cell} font-semibold`}>法人姓名</th>
            <th className={`${cell} font-semibold`}>所属业务员</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { row, idx } = item;
            return (
              <tr key={idx} className="border-t border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
                <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                <td className={cell}>{row.码牌ID || '-'}</td>
                <td className={`${cell} font-mono`}>{row.设备SN || '-'}</td>
                <td className={cell}>{row.法人姓名 || '-'}</td>
                <td className={cell}>{row.所属业务员 || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ClearTable({
  items,
  variant,
  rowStates,
  emptyState,
  reasonTags,
  onToggleReason,
  onSetReasonText,
}: {
  items: ClearTableItem[];
  variant: 'clear' | 'unbind' | 'refund' | 'already';
  rowStates: Record<number, RowState>;
  emptyState: RowState;
  reasonTags: string[];
  onToggleReason: (idx: number, tag: string) => void;
  onSetReasonText: (idx: number, text: string) => void;
}) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';
  const showReasonColumn =
    variant === 'clear' || (variant === 'unbind' && items.every((item) => (rowStates[item.idx] || emptyState).unbindDone));

  return (
    <div className="overflow-x-auto">
      <table className="w-auto whitespace-nowrap text-left">
        <thead>
          <tr className="text-slate-500">
            {variant === 'already' ? (
              <>
                <th className={`${cell} font-semibold`}>商户名称</th>
                <th className={`${cell} font-semibold`}>聚合商户号</th>
                <th className={`${cell} font-semibold`}>所属通道</th>
                <th className={`${cell} font-semibold`}>法人</th>
                <th className={`${cell} font-semibold`}>所属业务员</th>
                <th className={`${cell} font-semibold`}>入网审核状态</th>
                <th className={`${cell} font-semibold`}>三方商户号</th>
                <th className={`${cell} font-semibold`}>申请清除时间</th>
                <th className={`${cell} font-semibold`}>申请人</th>
              </>
            ) : (
              <>
                <th className={`${cell} font-semibold`}>商户名称</th>
                <th className={`${cell} font-semibold`}>聚合商户号</th>
                <th className={`${cell} font-semibold`}>所属通道</th>
                <th className={`${cell} font-semibold`}>码牌ID</th>
                <th className={`${cell} font-semibold`}>设备SN</th>
                <th className={`${cell} font-semibold`}>法人姓名</th>
                <th className={`${cell} font-semibold`}>所属业务员</th>
                <th className={`${cell} font-semibold`}>入网审核状态</th>
                <th className={`${cell} font-semibold`}>三方商户号</th>
                {showReasonColumn && (
                  <th className={`${cell} font-semibold min-w-[30rem]`}>选择清除原因</th>
                )}
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { row, merchant, idx, seed } = item;
            const st = rowStates[idx] || emptyState;
            const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
            return (
              <tr key={idx} className="border-t border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
                {variant === 'already' ? (
                  <>
                    <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                    <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                    <td className={cell}>{merchant?.channel || '-'}</td>
                    <td className={cell}>{row.法人姓名 || '-'}</td>
                    <td className={cell}>{row.所属业务员 || '-'}</td>
                    <td className={cell}>{merchant?.auditStatus || '-'}</td>
                    <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
                    <td className={cell}>{seed?.appliedTime || '-'}</td>
                    <td className={cell}>{seed?.appliedOperator || '-'}</td>
                  </>
                ) : (
                  <>
                    <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                    <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                    <td className={cell}>{merchant?.channel || '-'}</td>
                    <td className={cell}>{(item.seed?.hasDevice ? row.码牌ID || merchant?.qrCodeId : '') || '-'}</td>
                    <td className={cell}>{(item.seed?.hasDevice ? row.设备SN || merchant?.deviceInfo : '') || '-'}</td>
                    <td className={cell}>{row.法人姓名 || '-'}</td>
                    <td className={cell}>{row.所属业务员 || '-'}</td>
                    <td className={cell}>{merchant?.auditStatus || '-'}</td>
                    <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
                    {showReasonColumn && (
                      <td className="py-2.5 text-sm align-top min-w-[30rem]">
                        {(variant === 'clear' ||
                          (variant === 'unbind' && st.unbindDone)) && (
                          <ReasonEditor
                            rowIdx={idx}
                            rowState={st}
                            reasonTags={reasonTags}
                            onToggleReason={onToggleReason}
                            onSetReasonText={onSetReasonText}
                          />
                        )}
                        {st.reasons.length >= 1 && textValid && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-emerald-600">
                            <CheckCircle2 size={11} /> 清除原因已填写完整
                          </p>
                        )}
                        {variant === 'unbind' && st.unbindDone && !item.seed.serviceFeeReturned && !st.refundDone && (
                          <div className="inline-flex max-w-[16rem] items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-700 dark:border-amber-900/40 dark:bg-amber-900/20 dark:text-amber-300">
                            <Coins size={12} />
                            已解绑，但存在未退费，请前往下方「检测到未退费」模块申请退费
                          </div>
                        )}

                    </td>
                  )}
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
