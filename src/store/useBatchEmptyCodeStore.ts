import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BatchEmptyCodeRow,
  BatchEmptyCodeTask,
  EmptyQrCodeType,
  EmptyQrCodeTypeConfig,
} from '../types/batchEmptyCode';
import { formatDateTime } from './useProviderAuthQrStore';

export const MAX_BATCH_EMPTY_CODE_COUNT = 10000;

export const EMPTY_QR_CODE_TYPES: EmptyQrCodeTypeConfig[] = [
  {
    value: '普通收款码',
    label: '普通收款码',
    urlPrefix: 'https://dxb.dxcl.com/normal/',
    description: '适用于标准聚合收款场景',
  },
  {
    value: '18费率收款码',
    label: '18费率收款码',
    urlPrefix: 'https://dxb.dxcl.com/18rate/',
    description: '适用于 18 费率通道专属收款场景',
  },
  {
    value: '谷雨计划收款码',
    label: '谷雨计划收款码',
    urlPrefix: 'https://dxb.dxcl.com/guyu/',
    description: '适用于谷雨计划专项商户收款场景',
  },
];

export const CODE_TYPE_CONFIG_MAP: Record<EmptyQrCodeType, EmptyQrCodeTypeConfig> = {
  普通收款码: EMPTY_QR_CODE_TYPES[0],
  '18费率收款码': EMPTY_QR_CODE_TYPES[1],
  谷雨计划收款码: EMPTY_QR_CODE_TYPES[2],
};

/** 根据批次元数据确定性还原该批次的全部空码明细行 */
export function buildBatchEmptyCodeRows(task: BatchEmptyCodeTask): BatchEmptyCodeRow[] {
  const rows: BatchEmptyCodeRow[] = new Array(task.count);
  for (let i = 0; i < task.count; i++) {
    const seqNo = task.startSeq + i;
    const plateNo = String(task.startPlateNo + i);
    rows[i] = {
      seqNo,
      codeType: task.codeType,
      plateNo,
      plateUrl: `${task.urlPrefix}${plateNo}`,
    };
  }
  return rows;
}

function formatFileTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(
    date.getHours()
  )}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

const INITIAL_TASKS: BatchEmptyCodeTask[] = [
  {
    id: 'bec-seed-003',
    batchNo: 'EC20261112101503',
    codeType: '谷雨计划收款码',
    urlPrefix: CODE_TYPE_CONFIG_MAP['谷雨计划收款码'].urlPrefix,
    count: 50,
    startSeq: 151,
    startPlateNo: 10000151,
    fileName: '批量空码_谷雨计划收款码_50个_20261112101500.xlsx',
    operator: '张伟',
    createdAt: '2026-11-12 10:15:00',
  },
  {
    id: 'bec-seed-002',
    batchNo: 'EC20261111164002',
    codeType: '18费率收款码',
    urlPrefix: CODE_TYPE_CONFIG_MAP['18费率收款码'].urlPrefix,
    count: 100,
    startSeq: 51,
    startPlateNo: 10000051,
    fileName: '批量空码_18费率收款码_100个_20261111164000.xlsx',
    operator: '李敏',
    createdAt: '2026-11-11 16:40:00',
  },
  {
    id: 'bec-seed-001',
    batchNo: 'EC20261110093001',
    codeType: '普通收款码',
    urlPrefix: CODE_TYPE_CONFIG_MAP['普通收款码'].urlPrefix,
    count: 50,
    startSeq: 1,
    startPlateNo: 10000001,
    fileName: '批量空码_普通收款码_50个_20261110093000.xlsx',
    operator: '系统管理员',
    createdAt: '2026-11-10 09:30:00',
  },
];

interface BatchEmptyCodeState {
  tasks: BatchEmptyCodeTask[];
  nextSeq: number;
  nextPlateNo: number;
  generateBatch: (
    codeType: EmptyQrCodeType,
    count: number,
    operator: string
  ) => BatchEmptyCodeTask;
}

export const useBatchEmptyCodeStore = create<BatchEmptyCodeState>()(
  persist(
    (set, get) => ({
      tasks: INITIAL_TASKS,
      nextSeq: 201,
      nextPlateNo: 10000201,
      generateBatch: (codeType, count, operator) => {
        const now = new Date();
        const ts = formatFileTimestamp(now);
        const { nextSeq, nextPlateNo, tasks } = get();
        const cfg = CODE_TYPE_CONFIG_MAP[codeType];
        const batchNo = `EC${ts}${String(tasks.length + 1).padStart(2, '0')}`;
        const fileName = `批量空码_${codeType}_${count}个_${ts}.xlsx`;

        const newTask: BatchEmptyCodeTask = {
          id: `bec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          batchNo,
          codeType,
          urlPrefix: cfg.urlPrefix,
          count,
          startSeq: nextSeq,
          startPlateNo: nextPlateNo,
          fileName,
          operator,
          createdAt: formatDateTime(now),
        };

        set((state) => ({
          tasks: [newTask, ...state.tasks],
          nextSeq: state.nextSeq + count,
          nextPlateNo: state.nextPlateNo + count,
        }));

        return newTask;
      },
    }),
    {
      name: 'dxcl_batch_empty_code_storage_v1',
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        if (!state.tasks || state.tasks.length === 0) {
          state.tasks = INITIAL_TASKS;
        } else {
          // 确保初始预置的各阶段种子批次始终存在，避免因历史缓存导致初始号段丢失
          const existingIds = new Set(state.tasks.map((t) => t.id));
          const missingSeeds = INITIAL_TASKS.filter((t) => !existingIds.has(t.id));
          if (missingSeeds.length > 0) {
            state.tasks = [...state.tasks, ...missingSeeds];
          }
        }
      },
    }
  )
);
