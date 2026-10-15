import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, FileDown, UploadCloud, CheckCircle2, Check, Loader2, XCircle, ChevronDown, ChevronUp, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useInventoryStore } from '../../store/useInventoryStore';
import type { BindRecordItem } from '../../store/useInventoryStore';
import {
  getMerchantDevices,
  splitDeviceSns,
  buildUnbindRecords,
  type MerchantDevice,
} from '../../utils/merchantDevices';
import { useClearRecordsStore, nextClearRecordId, nowText, type ClearRecord } from '../../utils/clearRecords';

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

/** 入网审核状态为「预检中」时不可清除 */
const BLOCKED_AUDIT_STATUS = '预检中';

/** 不可清除商户表格列定义 */
const BLOCKED_COLUMNS = [
  '商户名称',
  '聚合商户号',
  '所属通道',
  '码牌ID',
  '设备SN',
  '退费情况',
  '法人姓名',
  '所属业务员',
  '入网审核状态',
  '三方商户号',
  '不可清除原因',
] as const;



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
  const example = [['示例商户名称', 'MP000001', 'SN000001,SN000002,SN000003', '张三', '李四', '8392017564839201']];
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

/**
 * 行种子：仅保留「已申请过清除」的演示种子。
 * 设备与服务费状态一律读取商户真实数据（见 getMerchantDevices / merchant.serviceFeeReturned），
 * 以保证导入清除弹窗与商户列表清除弹窗两个入口口径一致。
 */
type RowSeed = {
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
  const [submitting, setSubmitting] = useState(false);
  const [reasonRulesExpanded, setReasonRulesExpanded] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 联动：申请清除时自动解绑设备 → 设备绑定与解绑记录；清除申请 → 清除商户记录页
  // 均为纯内存写入，不做持久化：刷新后回归初始状态
  const { addBindRecords } = useInventoryStore();
  const appendClearRecords = useClearRecordsStore((s) => s.appendClearRecords);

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

  /** 发起清除：loading 3 秒后自动解绑设备、写入清除申请，并进入下一步 */
  function handleSubmitClear() {
    if (submitting) return;
    setSubmitting(true);
    window.setTimeout(() => {
      // 自动解绑：一个商户有多台设备就逐台解绑，每台写一条解绑记录
      const unbindRecords = buildAutoUnbindRecords(submittedClearItems);
      if (unbindRecords.length) addBindRecords(unbindRecords);

      // 清除申请写入「清除商户记录」页（纯内存，刷新后回归初始）
      const clearRecords = buildClearRecords(submittedClearItems);
      if (clearRecords.length) appendClearRecords(clearRecords);

      setSubmitting(false);
      showToast(
        unbindRecords.length
          ? `已提交清除申请，并自动解绑 ${unbindRecords.length} 台设备`
          : '已提交申请',
        'success',
      );
      setCurrentStep((s) => s + 1);
    }, 3000);
  }

  /** 加载演示数据：点击“选择文件”时直接模拟已导入 25 条商户数据
   *  其中前 24 条可在系统内匹配到商户，最后 1 条为系统未检测到的商户 */
  function loadDemoData() {
    const sample = merchants.slice(0, 24).map((m) => ({
      商户名称: m.merchantName || '',
      码牌ID: m.qrCodeId || `MP${m.id.padStart(6, '0')}`,
      // 设备SN 支持填写多个（逗号分隔），代表该商户绑定了多台设备
      设备SN: getMerchantDevices(m).map((d) => d.sn).join(',') || `SN${m.id.padStart(6, '0')}`,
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

  /** 为每条导入记录匹配商户，并读取商户真实数据（设备 / 服务费） */
  const matched = useMemo(() => {
    return importRows.map((row, idx) => {
      const merchant =
        merchants.find((m) => m.aggregatedMerchantId && m.aggregatedMerchantId === row.聚合商户号) ||
        merchants.find((m) => m.merchantName && m.merchantName === row.商户名称);

      // 设备与服务费一律取商户真实数据，避免两个清除入口结论不一致
      const devices = getMerchantDevices(merchant);
      const hasDevice = devices.length > 0;
      const serviceFeeReturned = merchant ? merchant.serviceFeeReturned !== false : true;

      // 「已申请过清除」保留确定性演示种子：每 6 条取 1 条，用于演示已清除卡片
      const alreadyApplied = idx % 6 === 5;
      const seed: RowSeed = alreadyApplied
        ? { alreadyApplied: true, appliedTime: '2026-09-01 10:23:45', appliedOperator: OPERATOR }
        : { alreadyApplied: false };

      return { idx, row, merchant, devices, hasDevice, serviceFeeReturned, seed };
    });
  }, [importRows, merchants]);

  /** 计算单条记录的最终分类
   * - 入网审核状态为「预检中」的商户一律不可清除，进入 blocked
   * - 已解绑的商户仍保留在对应分组，便于就地填写清除原因
   * - 未退费则进入refund
   * - 障碍全部清除后仍留在原组，直到用户发起清除
   */
  function computeCategory(item: { seed: RowSeed; serviceFeeReturned: boolean; merchant?: Merchant }) {
    // 入网预检中的商户不可清除（校验放在第二步核实信息环节）
    if ((item.merchant?.auditStatus || '').trim() === BLOCKED_AUDIT_STATUS) return 'blocked' as const;
    // 设备不再是障碍（申请清除时自动解绑），唯一剩余障碍是服务费未返还
    if (item.seed.alreadyApplied) return 'already' as const;
    if (!item.serviceFeeReturned) return 'refund' as const;
    return 'clearable' as const;
  }

  /** 不可清除原因文案 */
  function blockedReasonOf(item: { merchant?: Merchant }) {
    const status = (item.merchant?.auditStatus || '').trim();
    if (status === BLOCKED_AUDIT_STATUS) {
      return `入网审核状态为「${BLOCKED_AUDIT_STATUS}」，需等待预检完成后再申请清除`;
    }
    return '当前状态不可清除';
  }

  const grouped = useMemo(() => {
    const g = {
      clearable: [] as typeof matched,
      refund: [] as typeof matched,
      already: [] as typeof matched,
      blocked: [] as typeof matched,
    };
    matched.forEach((item) => {
      // 未检测到的商户（系统中不存在）不参与清除分类，仅在「未检测到的商户」模块展示
      if (!item.merchant) return;
      g[computeCategory(item)].push(item);
    });
    return g;
  }, [matched]);

  /** 不可清除商户：入网审核状态为「预检中」，暂不支持清除 */
  const blockedItems = useMemo(() => grouped.blocked, [grouped.blocked]);

  /** 未检测到的商户：上传表格中未匹配到系统商户的记录（仅展示上传数据） */
  const unmatchedItems = useMemo(() => {
    return matched.filter((item) => !item.merchant);
  }, [matched]);

  /** 未退费商户：卡住清除的唯一障碍，需自行前往押金退款审核页面申请退费后重新导入 */
  const step3Items = useMemo(() => {
    return grouped.refund;
  }, [grouped.refund]);

  /** 本次提交申请清除的商户：服务费已返还且清除原因填写完整
   *  注意：清除原因校验（≥1 个标签 + 说明 ≥5 字）保持原样不动 */
  const submittedClearItems = useMemo(() => {
    return grouped.clearable.filter((item) => {
      const st = rowStates[item.idx] || EMPTY_ROW_STATE;
      const textValid = (st.reasonText || '').replace(/\s/g, '').length >= 5;
      const obstacleCleared = item.serviceFeeReturned;
      return st.reasons.length >= 1 && textValid && obstacleCleared;
    });
  }, [grouped.clearable, rowStates]);

  /** 所有障碍已清除且已填完整清除原因的商户数量 */
  const clearReadyCount = submittedClearItems.length;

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

  /** 提交清除时为每个商户的每台设备生成一条解绑记录 */
function buildAutoUnbindRecords(items: typeof submittedClearItems) {
    const records: Omit<BindRecordItem, 'id' | 'actionTime'>[] = [];
    items.forEach((item) => {
      // 优先用商户真实设备清单；未匹配到商户时回退上传表格的设备SN 字段
      const devices = item.merchant
        ? getMerchantDevices(item.merchant)
        : splitDeviceSns(item.row.设备SN).map((sn) => ({ qrCodeId: '—', sn, type: '碰一下' }));
      records.push(
        ...buildUnbindRecords({
          merchantName: item.row.商户名称 || '—',
          merchantNo: item.row.聚合商户号 || item.merchant?.aggregatedMerchantId || '—',
          devices,
          operator: OPERATOR,
          remark: '商户清除申请，设备解绑',
        }),
      );
    });
    return records;
  }

  /** 把本次提交的清除申请写入「清除商户记录」页（纯内存，刷新回归初始） */
  function buildClearRecords(items: typeof submittedClearItems) {
    const now = nowText();
    return items.map<ClearRecord>((item) => ({
      id: nextClearRecordId(),
      merchantId: item.merchant?.id || `IMP-${item.idx}`,
      createTime: now,
      merchantName: item.row.商户名称 || item.merchant?.merchantName || '—',
      operatingName: (item.merchant as (Merchant & { operatingName?: string }) | undefined)?.operatingName || '',
      aggregatedMerchantId: item.row.聚合商户号 || item.merchant?.aggregatedMerchantId || '—',
      auditStatus: '待审核',
      merchantAuditStatus: item.merchant?.auditStatus || '—',
      channel: item.merchant?.channel || '—',
      merchantNature: item.merchant?.merchantNature || '—',
      settlementType: item.merchant?.settlementType || '—',
      thirdPartyMerchantId: item.merchant?.thirdPartyMerchantId || '—',
      operator: OPERATOR,
      operatorAccount: item.merchant?.salesPersonAccount || '—',
      clearType: (rowStates[item.idx] || EMPTY_ROW_STATE).reasons.join('、') || '其他',
      clearReason: (rowStates[item.idx] || EMPTY_ROW_STATE).reasonText.trim(),
      source: '管理后台',
      auditPerson: '',
      auditTime: '',
      clearTime: '—',
      deviceBinding: item.hasDevice ? `已绑定（${item.devices.length} 台，申请清除时自动解绑）` : '未绑定',
      serviceFeeRefund: '已退还',
      serviceFeeRefundTime: '—',
      orgStructure: item.merchant?.teamName || '—',
      salesmanName: item.row.所属业务员 || item.merchant?.salesPerson || '—',
    }));
  }

  /** 清除原因文本（标签 + 补充说明） */
  function reasonTextOf(item: ClearTableItem) {
    const st = rowStates[item.idx] || EMPTY_ROW_STATE;
    const tags = st.reasons.join('、');
    return [tags, st.reasonText].filter(Boolean).join(' | ');
  }

  /** 某条记录的全部设备（优先商户真实设备清单，其次上传表格的设备SN 字段） */
  function devicesOf(item: { merchant?: Merchant; row: ImportRow }): MerchantDevice[] {
    if (item.merchant) {
      const list = getMerchantDevices(item.merchant);
      if (list.length) return list;
    }
    return splitDeviceSns(item.row.设备SN).map((sn) => ({ qrCodeId: '—', sn, type: '碰一下' }));
  }

  /** 导出未提交申请清除的商户（四个模块合并为多 Sheet） */
  function handleExportAll() {
    const submittedIdx = new Set(submittedClearItems.map((item) => item.idx));
    const clearableRows = grouped.clearable
      .filter((item) => !submittedIdx.has(item.idx))
      .map((item) => {
        const devices = devicesOf(item);
        return {
          商户名称: item.row.商户名称 || '',
          聚合商户号: item.row.聚合商户号 || '',
          所属通道: item.merchant?.channel || '',
          码牌ID: item.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
          设备SN: devices.map((d) => d.sn).join('、'),
          设备数量: devices.length,
          法人姓名: item.row.法人姓名 || '',
          所属业务员: item.row.所属业务员 || '',
          入网审核状态: item.merchant?.auditStatus || '',
          三方商户号: item.merchant?.thirdPartyMerchantId || '',
          选择清除原因: reasonTextOf(item),
        };
      });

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

    // 未退费商户：不给清除原因输入框，故不导出该列
    const step3Rows = step3Items.map((item) => {
      const devices = devicesOf(item);
      return {
        商户名称: item.row.商户名称 || '',
        聚合商户号: item.row.聚合商户号 || '',
        所属通道: item.merchant?.channel || '',
        码牌ID: item.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
        设备SN: devices.map((d) => d.sn).join('、'),
        设备数量: devices.length,
        退费情况: '待申请退费',
        法人姓名: item.row.法人姓名 || '',
        所属业务员: item.row.所属业务员 || '',
        入网审核状态: item.merchant?.auditStatus || '',
        三方商户号: item.merchant?.thirdPartyMerchantId || '',
      };
    });

    const blockedRows = blockedItems.map((item) => {
      const devices = devicesOf(item);
      return {
        商户名称: item.row.商户名称 || '',
        聚合商户号: item.row.聚合商户号 || '',
        所属通道: item.merchant?.channel || '',
        码牌ID: item.hasDevice ? item.row.码牌ID || item.merchant?.qrCodeId || '' : '',
        设备SN: devices.map((d) => d.sn).join('、'),
        退费情况: item.serviceFeeReturned ? '已退还' : '待申请退费',
        法人姓名: item.row.法人姓名 || '',
        所属业务员: item.row.所属业务员 || '',
        入网审核状态: item.merchant?.auditStatus || '',
        三方商户号: item.merchant?.thirdPartyMerchantId || '',
        不可清除原因: blockedReasonOf(item),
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
      { name: '未退费商户', rows: step3Rows },
      { name: '不可清除商户', rows: blockedRows },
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
                                        设备无需手动解绑，申请清除时会自动解绑该商户名下全部设备；只需服务费已返还即可填写清除原因并申请清除。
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

              {/* 未退费商户 */}
              <CategoryCard
                title="未退费商户"
                desc="设备在申请清除时会自动解绑，无需手动操作；服务费未退还的商户，请自行前往「财务管理 → 押金退款审核」页面申请退费，完成后重新导入表格即可申请清除"
                color="slate"
                count={step3Items.length}
                defaultExpanded={false}
              >
                {step3Items.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <Step3Table items={step3Items} />
                )}
              </CategoryCard>

              {/* 不可清除商户（入网预检中） */}
              <CategoryCard
                title="不可清除商户"
                desc="入网审核状态为「预检中」的商户暂不支持清除，请等待预检完成后再重新导入表格申请"
                color="amber"
                count={blockedItems.length}
                defaultExpanded={false}
              >
                {blockedItems.length === 0 ? (
                  <EmptyHint />
                ) : (
                  <BlockedTable items={blockedItems} reasonOf={blockedReasonOf} />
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
  defaultExpanded = true,
}: {
  title: string;
  desc: string;
  color: 'emerald' | 'amber' | 'sky' | 'slate';
  count: number;
  children: React.ReactNode;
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

/** 分类表格行数据：devices / hasDevice / serviceFeeReturned 取自商户真实数据 */
type ClearTableItem = {
  idx: number;
  row: ImportRow;
  merchant?: Merchant;
  seed?: RowSeed;
  devices?: MerchantDevice[];
  hasDevice?: boolean;
  serviceFeeReturned?: boolean;
};

/** 设备列：多台设备竖向逐条列出，并标注台数 */
function DeviceCell({ devices, emptyText }: { devices?: MerchantDevice[]; emptyText: string }) {
  if (!devices || devices.length === 0) {
    return <span className="text-slate-400">{emptyText}</span>;
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-medium text-slate-500">共 {devices.length} 台</span>
      {devices.map((d, i) => (
        <span key={`${d.sn}-${i}`} className="font-mono text-sm">
          {d.sn}
        </span>
      ))}
    </div>
  );
}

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

/** 未退费商户表格：纯状态清单，不提供清除原因填写（未退费本就不能提交清除申请） */
function Step3Table({ items }: { items: ClearTableItem[] }) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';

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
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { row, merchant, idx } = item;
            return (
              <tr key={idx} className="border-t border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
                <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                <td className={cell}>{merchant?.channel || '-'}</td>
                <td className={cell}>{item.hasDevice ? row.码牌ID || merchant?.qrCodeId || '-' : '-'}</td>
                <td className={cell}>
                  {item.hasDevice ? (
                    <DeviceCell devices={item.devices} emptyText="无设备" />
                  ) : (
                    <span className="text-slate-400">无设备</span>
                  )}
                </td>
                <td className={cell}>
                  <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-300">
                    待申请退费
                  </span>
                </td>
                <td className={cell}>{row.法人姓名 || '-'}</td>
                <td className={cell}>{row.所属业务员 || '-'}</td>
                <td className={cell}>{merchant?.auditStatus || '-'}</td>
                <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** 不可清除商户表格：入网审核状态为「预检中」的商户，仅展示状态与不可清除原因 */
function BlockedTable({
  items,
  reasonOf,
}: {
  items: ClearTableItem[];
  reasonOf: (item: ClearTableItem) => string;
}) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';

  return (
    <div className="overflow-x-auto">
      <table className="w-auto whitespace-nowrap text-left">
        <thead>
          <tr className="text-slate-500">
            {BLOCKED_COLUMNS.map((col) => (
              <th key={col} className={`${cell} font-semibold`}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const { row, merchant, idx, hasDevice, devices, serviceFeeReturned } = item;
            return (
              <tr key={idx} className="border-t border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
                <td className={`${cell} font-medium`}>{row.商户名称 || '-'}</td>
                <td className={`${cell} font-mono`}>{row.聚合商户号 || '-'}</td>
                <td className={cell}>{merchant?.channel || '-'}</td>
                <td className={cell}>{(hasDevice ? row.码牌ID || merchant?.qrCodeId : '') || '-'}</td>
                <td className={cell}>
                  {hasDevice ? (
                    <DeviceCell devices={devices} emptyText="无设备" />
                  ) : (
                    <span className="text-slate-400">无设备</span>
                  )}
                </td>
                <td className={cell}>
                  {serviceFeeReturned ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                      已退还
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700 dark:bg-red-900/20 dark:text-red-300">
                      待申请退费
                    </span>
                  )}
                </td>
                <td className={cell}>{row.法人姓名 || '-'}</td>
                <td className={cell}>{row.所属业务员 || '-'}</td>
                <td className={cell}>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
                    {merchant?.auditStatus || '-'}
                  </span>
                </td>
                <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
                <td className={`${cell} min-w-[22rem] whitespace-normal text-amber-700 dark:text-amber-300`}>
                  {reasonOf(item)}
                </td>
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
  variant: 'clear' | 'already';
  rowStates: Record<number, RowState>;
  emptyState: RowState;
  reasonTags: string[];
  onToggleReason: (idx: number, tag: string) => void;
  onSetReasonText: (idx: number, text: string) => void;
}) {
  const cell = 'px-3 py-2.5 text-sm align-top whitespace-nowrap';
  const showReasonColumn = variant === 'clear';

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
                    <td className={cell}>{(item.hasDevice ? row.码牌ID || merchant?.qrCodeId : '') || '-'}</td>
                    <td className={cell}>
                      <DeviceCell devices={item.devices} emptyText="无设备" />
                    </td>
                    <td className={cell}>{row.法人姓名 || '-'}</td>
                    <td className={cell}>{row.所属业务员 || '-'}</td>
                    <td className={cell}>{merchant?.auditStatus || '-'}</td>
                    <td className={`${cell} font-mono`}>{merchant?.thirdPartyMerchantId || '-'}</td>
                    {showReasonColumn && (
                      <td className="py-2.5 text-sm align-top min-w-[30rem]">
                        {variant === 'clear' && (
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
