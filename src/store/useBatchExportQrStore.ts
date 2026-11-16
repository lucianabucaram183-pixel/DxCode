import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BatchEmptyCodeRow,
  BatchEmptyCodeTask,
  EmptyQrCodeType,
} from '../types/batchEmptyCode';
import {
  BatchExportExclusionSummary,
  BatchExportQrTask,
  BatchExportTaskStatus,
  PlateRangeSegment,
} from '../types/batchExportQr';
import { CODE_TYPE_CONFIG_MAP } from './useBatchEmptyCodeStore';
import { formatDateTime } from './useProviderAuthQrStore';

export const MAX_BATCH_EXPORT_RANGE = 10000;

function formatFileTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function appendPlateToSegments(
  segments: { startBig: bigint; endBig: bigint; start: string; end: string }[],
  num: bigint,
  formatted: string
) {
  const last = segments[segments.length - 1];
  if (last && last.endBig + 1n === num) {
    last.endBig = num;
    last.end = formatted;
    return;
  }
  segments.push({ startBig: num, endBig: num, start: formatted, end: formatted });
}

function formatSegmentPreview(segments: PlateRangeSegment[], maxItems = 3): string {
  if (segments.length === 0) return '';
  const shown = segments.slice(0, maxItems).map((seg) =>
    seg.start === seg.end ? seg.start : `${seg.start} ~ ${seg.end}`
  );
  return segments.length > maxItems ? `${shown.join('、')} 等` : shown.join('、');
}

/**
 * 校验待导出范围内的码牌编号是否已在空码批次中生成，且码类型是否与所选一致，
 * 自动剔除未生成或类型不一致的编号并生成说明。
 */
export function inspectExportPlateRange(
  codeType: EmptyQrCodeType,
  startPlateNo: string,
  endPlateNo: string,
  generatedTasks: BatchEmptyCodeTask[]
): BatchExportExclusionSummary {
  const startBig = BigInt(startPlateNo);
  const endBig = BigInt(endPlateNo);
  const preservePadding =
    startPlateNo.startsWith('0') && startPlateNo.length === endPlateNo.length;
  const padWidth = startPlateNo.length;
  const formatPlate = (n: bigint) =>
    preservePadding ? String(n).padStart(padWidth, '0') : String(n);

  // 仅保留与当前导出区间存在交集的空码生成批次（同时支持码牌实际号与自增序号）
  const overlappingBatches = generatedTasks
    .map((task) => {
      const batchPlateStart = BigInt(task.startPlateNo);
      const batchPlateEnd = batchPlateStart + BigInt(task.count) - 1n;
      const batchSeqStart = BigInt(task.startSeq);
      const batchSeqEnd = batchSeqStart + BigInt(task.count) - 1n;
      return {
        plateStart: batchPlateStart,
        plateEnd: batchPlateEnd,
        seqStart: batchSeqStart,
        seqEnd: batchSeqEnd,
        codeType: task.codeType,
      };
    })
    .filter(
      (b) =>
        (b.plateEnd >= startBig && b.plateStart <= endBig) ||
        (b.seqEnd >= startBig && b.seqStart <= endBig)
    );

  const exportedRaw: { startBig: bigint; endBig: bigint; start: string; end: string }[] = [];
  const ungeneratedRaw: { startBig: bigint; endBig: bigint; start: string; end: string }[] = [];
  const mismatchRaw: { startBig: bigint; endBig: bigint; start: string; end: string }[] = [];

  let exportedCount = 0;
  let ungeneratedCount = 0;
  let typeMismatchCount = 0;

  for (let cur = startBig; cur <= endBig; cur += 1n) {
    const formatted = formatPlate(cur);
    // 优先匹配码牌号区间，其次兼容自增序号区间（自动对应回实际码牌号）
    const matchedPlate = overlappingBatches.find(
      (b) => cur >= b.plateStart && cur <= b.plateEnd
    );
    const matchedSeq = !matchedPlate
      ? overlappingBatches.find((b) => cur >= b.seqStart && cur <= b.seqEnd)
      : undefined;
    const matched = matchedPlate || matchedSeq;

    if (!matched) {
      ungeneratedCount += 1;
      appendPlateToSegments(ungeneratedRaw, cur, formatted);
    } else if (matched.codeType !== codeType) {
      typeMismatchCount += 1;
      appendPlateToSegments(mismatchRaw, cur, formatted);
    } else {
      exportedCount += 1;
      const realPlate = matchedSeq
        ? formatPlate(matchedSeq.plateStart + (cur - matchedSeq.seqStart))
        : formatted;
      appendPlateToSegments(exportedRaw, cur, realPlate);
    }
  }

  const exportedSegments: PlateRangeSegment[] = exportedRaw.map(({ start, end }) => ({
    start,
    end,
  }));
  const ungeneratedRanges: PlateRangeSegment[] = ungeneratedRaw.map(({ start, end }) => ({
    start,
    end,
  }));
  const typeMismatchRanges: PlateRangeSegment[] = mismatchRaw.map(({ start, end }) => ({
    start,
    end,
  }));

  const issueParts: string[] = [];
  if (ungeneratedCount > 0) {
    issueParts.push(
      `${ungeneratedCount} 个编号未生成（${formatSegmentPreview(ungeneratedRanges)}）`
    );
  }
  if (typeMismatchCount > 0) {
    issueParts.push(
      `${typeMismatchCount} 个编号与所选「${codeType}」类型不一致（${formatSegmentPreview(
        typeMismatchRanges
      )}）`
    );
  }

  let message = '';
  if (issueParts.length > 0) {
    const suffix =
      exportedCount === 0
        ? '已从导出数据中剔除，剔除后暂无可导出数据，请核对码类型或先批量生成空码'
        : `已从导出数据中剔除，本次实际导出 ${exportedCount} 条有效数据`;
    message = `所选范围内存在 ${issueParts.join('、')}，${suffix}`;
  }

  return {
    requestedCount: Number(endBig - startBig + 1n),
    exportedCount,
    ungeneratedCount,
    typeMismatchCount,
    ungeneratedRanges,
    typeMismatchRanges,
    exportedSegments,
    message,
  };
}

/**
 * 确定性构建批量导出 Excel 行数据（仅包含已生成且类型一致的有效编号，编号从 1 自增）
 */
export function buildBatchExportRows(task: BatchExportQrTask): BatchEmptyCodeRow[] {
  const segments: PlateRangeSegment[] =
    task.exportedSegments && task.exportedSegments.length > 0
      ? task.exportedSegments
      : [{ start: task.startPlateNo, end: task.endPlateNo }];

  const preservePadding =
    task.startPlateNo.startsWith('0') && task.startPlateNo.length === task.endPlateNo.length;
  const padWidth = task.startPlateNo.length;

  const rows: BatchEmptyCodeRow[] = [];
  let seqNo = 1;

  for (const seg of segments) {
    const segStart = BigInt(seg.start);
    const segEnd = BigInt(seg.end);
    for (let cur = segStart; cur <= segEnd; cur += 1n) {
      const rawPlate = String(cur);
      const plateNo = preservePadding ? rawPlate.padStart(padWidth, '0') : rawPlate;
      rows.push({
        seqNo,
        codeType: task.codeType,
        plateNo,
        plateUrl: `${task.urlPrefix}${plateNo}`,
      });
      seqNo += 1;
    }
  }

  return rows;
}

const INITIAL_EXPORT_TASKS: BatchExportQrTask[] = [
  {
    id: 'beq-seed-002',
    batchNo: 'EX20261112142002',
    codeType: '18费率收款码',
    urlPrefix: CODE_TYPE_CONFIG_MAP['18费率收款码'].urlPrefix,
    startPlateNo: '10000051',
    endPlateNo: '10000150',
    count: 100,
    fileName: '批量导出二维码_18费率收款码_10000051-10000150_20261112142000.xlsx',
    status: '已完成',
    operator: '张伟',
    createdAt: '2026-11-12 14:20:00',
  },
  {
    id: 'beq-seed-001',
    batchNo: 'EX20261111110501',
    codeType: '普通收款码',
    urlPrefix: CODE_TYPE_CONFIG_MAP['普通收款码'].urlPrefix,
    startPlateNo: '10000001',
    endPlateNo: '10000050',
    count: 50,
    fileName: '批量导出二维码_普通收款码_10000001-10000050_20261111110500.xlsx',
    status: '已完成',
    operator: '系统管理员',
    createdAt: '2026-11-11 11:05:00',
  },
];

interface BatchExportQrState {
  tasks: BatchExportQrTask[];
  createExportTask: (params: {
    codeType: EmptyQrCodeType;
    startPlateNo: string;
    endPlateNo: string;
    exportedSegments?: PlateRangeSegment[];
    excludedCount?: number;
    count: number;
    operator: string;
  }) => BatchExportQrTask;
  markTaskStatus: (id: string, status: BatchExportTaskStatus) => void;
}

export const useBatchExportQrStore = create<BatchExportQrState>()(
  persist(
    (set, get) => ({
      tasks: INITIAL_EXPORT_TASKS,
      createExportTask: ({
        codeType,
        startPlateNo,
        endPlateNo,
        exportedSegments,
        excludedCount,
        count,
        operator,
      }) => {
        const now = new Date();
        const ts = formatFileTimestamp(now);
        const cfg = CODE_TYPE_CONFIG_MAP[codeType];
        const batchNo = `EX${ts}${String(get().tasks.length + 1).padStart(2, '0')}`;
        const fileName = `批量导出二维码_${codeType}_${startPlateNo}-${endPlateNo}_${ts}.xlsx`;

        const newTask: BatchExportQrTask = {
          id: `beq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          batchNo,
          codeType,
          urlPrefix: cfg.urlPrefix,
          startPlateNo,
          endPlateNo,
          exportedSegments,
          excludedCount,
          count,
          fileName,
          status: '生成中',
          operator,
          createdAt: formatDateTime(now),
        };

        set((state) => ({
          tasks: [newTask, ...state.tasks],
        }));
        return newTask;
      },
      markTaskStatus: (id, status) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, status } : task
          ),
        }));
      },
    }),
    {
      name: 'dxcl_batch_export_qr_storage_v1',
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // 页面刷新后，将历史未完成状态兜底恢复为已完成以便下载
        state.tasks = state.tasks.map((t) =>
          t.status === '生成中' ? { ...t, status: '已完成' } : t
        );
      },
    }
  )
);
