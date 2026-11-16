import { EmptyQrCodeType } from './batchEmptyCode';

export type BatchExportTaskStatus = '生成中' | '已完成';

export interface PlateRangeSegment {
  start: string;
  end: string;
}

export interface BatchExportExclusionSummary {
  requestedCount: number;
  exportedCount: number;
  ungeneratedCount: number;
  typeMismatchCount: number;
  ungeneratedRanges: PlateRangeSegment[];
  typeMismatchRanges: PlateRangeSegment[];
  exportedSegments: PlateRangeSegment[];
  message: string;
}

export interface BatchExportQrTask {
  id: string;
  /** 导出批次号 */
  batchNo: string;
  /** 码类型 */
  codeType: EmptyQrCodeType;
  /** 链接前缀 */
  urlPrefix: string;
  /** 起始码牌编号 */
  startPlateNo: string;
  /** 结束码牌编号 */
  endPlateNo: string;
  /** 有效可导出号段（剔除未生成及类型不一致编号后） */
  exportedSegments?: PlateRangeSegment[];
  /** 剔除的无效编号数量 */
  excludedCount?: number;
  /** 导出条数 */
  count: number;
  /** Excel 文件名 */
  fileName: string;
  /** 任务状态 */
  status: BatchExportTaskStatus;
  /** 操作人 */
  operator: string;
  /** 创建时间 (YYYY-MM-DD HH:mm:ss) */
  createdAt: string;
}
