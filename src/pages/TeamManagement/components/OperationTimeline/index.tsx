import React, { useMemo, useState } from 'react';
import { Timeline, Empty, Pagination, Tag, Typography, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import OperationTimelineFilter from './OperationTimelineFilter';
import TimelineItem from './TimelineItem';
import type { OperationType, FilterValues, TimelineLogEntry } from './types';

const { Text, Title } = Typography;

const operationTypeOptions: { value: OperationType; label: string }[] = [
  { value: 'suspend', label: '关停' },
  { value: 'restore', label: '恢复' },
  { value: 'transfer', label: '调岗' },
  { value: 'resign', label: '离职' },
  { value: 'freeze', label: '冻结' },
  { value: 'unfreeze', label: '解冻' },
  { value: 'resetPwd', label: '重置密码' },
];

export { TimelineLogEntry };

export interface OperationTimelineProps {
  logs: TimelineLogEntry[];
  sceneTitle: string;
  pageSize?: number;
}

const OperationTimeline: React.FC<OperationTimelineProps> = ({
  logs,
  sceneTitle,
  pageSize = 8,
}) => {
  const [filters, setFilters] = useState<FilterValues>({
    operationType: undefined,
    dateRange: null,
  });
  const [currentPage, setCurrentPage] = useState(1);

  const filteredLogs = useMemo(() => {
    return logs
      .filter((log) => {
        if (filters.operationType && log.type !== filters.operationType) return false;
        if (filters.dateRange && filters.dateRange[0] && filters.dateRange[1]) {
          const logTime = dayjs(log.time);
          const start = dayjs(filters.dateRange[0]);
          const end = dayjs(filters.dateRange[1]).endOf('day');
          if (logTime.isBefore(start) || logTime.isAfter(end)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.time < b.time ? 1 : -1));
  }, [logs, filters]);

  const total = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return filteredLogs.slice(startIdx, startIdx + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const handleReset = () => {
    setFilters({ operationType: undefined, dateRange: null });
    setCurrentPage(1);
  };

  const handleExport = () => {
    if (filteredLogs.length === 0) return;
    message.loading({ content: '正在导出 Excel...', key: 'export' });
    setTimeout(() => {
      const typeLabels: Record<OperationType, string> = {
        suspend: '关停',
        restore: '恢复',
        transfer: '调岗',
        resign: '离职',
        freeze: '冻结',
        unfreeze: '解冻',
        resetPwd: '重置密码',
      };
      const headers = ['操作时间', '操作类型', '操作人', '操作摘要'];
      const rows = filteredLogs.map((l) => [
        l.time,
        typeLabels[l.type],
        l.operator,
        l.summary,
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sceneTitle}_操作日志_${dayjs().format('YYYYMMDD_HHmmss')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      message.success({
        content: `成功导出 ${filteredLogs.length} 条记录`,
        key: 'export',
      });
    }, 600);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
        <Title level={5} style={{ margin: 0 }}>
          {sceneTitle}操作日志
        </Title>
        <Tag color="blue" style={{ marginLeft: 8 }}>
          时间倒序
        </Tag>
      </div>

      <OperationTimelineFilter
        types={operationTypeOptions}
        values={filters}
        onChange={(vals) => {
          setFilters(vals);
          setCurrentPage(1);
        }}
        onReset={handleReset}
        onExport={handleExport}
        total={total}
      />

      {total === 0 ? (
        <Empty
          image={<InboxOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />}
          description={
            <span style={{ color: '#999' }}>
              暂无{sceneTitle}操作记录
            </span>
          }
          style={{ padding: '48px 0' }}
        />
      ) : (
        <>
          <Timeline mode="left" style={{ marginLeft: 8 }}>
            {paginatedLogs.map((entry, idx) => (
              <TimelineItem key={entry.id} entry={entry} index={idx} />
            ))}
          </Timeline>

          {total > pageSize && (
            <div style={{ textAlign: 'right', marginTop: 12 }}>
              <Pagination
                size="small"
                current={safePage}
                pageSize={pageSize}
                total={total}
                showSizeChanger={false}
                showQuickJumper
                showTotal={(t) => `共 ${t} 条`}
                onChange={(page) => setCurrentPage(page)}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OperationTimeline;