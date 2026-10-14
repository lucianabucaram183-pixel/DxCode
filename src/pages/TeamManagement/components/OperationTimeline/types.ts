export type OperationType =
  | 'suspend'
  | 'restore'
  | 'transfer'
  | 'resign'
  | 'freeze'
  | 'unfreeze'
  | 'resetPwd';

export interface TimelineLogEntry {
  id: string;
  type: OperationType;
  time: string;
  operator: string;
  summary: string;
  detail?: { label: string; value: string }[];
  scene: 'member' | 'merchant';
}

export interface FilterValues {
  operationType?: OperationType;
  dateRange?: [any, any] | null;
}