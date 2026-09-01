import React, { useState, useMemo } from 'react';
import { Card as AntdCard, Table, Button, Input, Select, Space, Tag, Typography, Empty, Modal, message } from 'antd';
import { SearchOutlined, ReloadOutlined, HistoryOutlined, DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import { readStatusUpdateRecords, seedStatusUpdateRecords, StatusUpdateRecord, StatusUpdateChange } from '../../utils/merchantStorage';

const Card: any = AntdCard;
const { Text } = Typography;

/** 操作类型 → 标签映射（仅供查阅展示） */
/** 操作类型 → 标签映射（仅供查阅展示）
 *  注意：旧数据可能存储 operationType 为「更新三方商户号」，需兼容映射到同一展示标签。 */
const operationTypeMap: Record<string, { label: string; color: string }> = {
  变更基础信息: { label: '变更基础信息', color: 'blue' },
  三方商户信息覆盖: { label: '三方商户信息覆盖', color: 'purple' },
  商户号变更: { label: '商户号变更', color: 'cyan' },
  更新商户号: { label: '商户号变更', color: 'cyan' }, // 兼容
  更新三方商户号: { label: '商户号变更', color: 'cyan' }, // 兼容旧数据
  审核状态变更记录: { label: '审核状态变更记录', color: 'green' },
  华夏GT三方信息覆盖与国通报备: { label: '三方商户信息覆盖', color: 'purple' }, // 兼容旧类型并统一显示为三方商户信息覆盖
};

/**
 * 演示种子数据：变更明细与操作类型联动——
 * 1. 三方商户信息覆盖：明细固定 7 项（商户名称、统一社会信用代码、审核状态、
 *    三方商户号、微信子商户号、支付宝子商户号、银联商户号），前后一致也展示；
 * 2. 变更基础信息：明细仅展示有变化的字段，禁改字段（商户ID、业务员手机号、
 *    银行客户经理联系方式、所属通道、银行客户经理姓名）不参与变更；
 * 3. 商户号变更：展示微信、支付宝、云闪付子商户号更新明细。
 */
const SEED_VERSION = 'v11';
const SEED_VERSION_KEY = 'dxcl_merchant_seed_version';

function buildSeedRecords(): StatusUpdateRecord[] {
  const mk = (
    id: string,
    merchant: {
      name: string;
      abbr: string;
      channel: string;
      aggId: string;
      thirdPartyId: string;
      codeId?: string;
    },
    operationType: string,
    operator: string,
    operationTime: string,
    auditStatus: string,
    merchantStatus: string,
    changes: StatusUpdateChange[],
  ): StatusUpdateRecord => ({
    id,
    merchantId: merchant.abbr,
    merchantName: merchant.name,
    operatingName: `经营${merchant.abbr.slice(1)}`,
    merchantNature: '个体户',
    contactPerson: '人' + merchant.abbr.slice(1),
    contactPhone: '135000000' + merchant.abbr.slice(1),
    thirdPartyMerchantId: merchant.thirdPartyId,
    aggregatedMerchantId: merchant.aggId,
    channel: merchant.channel,
    codeId: merchant.codeId,
    optType: operationType,
    operationType,
    operator,
    operationTime,
    auditStatus,
    merchantStatus,
    changes,
  });

  return [
    // 华夏自收单-GT：三方商户信息覆盖
    mk('seed-13', { name: '广州市天河区星月便利店（个体工商户）', abbr: 'S301', channel: '华夏自收单-GT', aggId: '8029384756192837', thirdPartyId: 'GT8800000001', codeId: 'HX88000001' }, '三方商户信息覆盖', '系统管理员', '2026-08-28 16:30:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '广州市天河区星月便利店（个体工商户）', newValue: '广州市天河区星月便利店（个体工商户）' },
      { field: '统一社会信用代码', oldValue: '91440101MA5DEMPL01', newValue: '91440101MA5DEMPL01' },
      { field: '审核状态', oldValue: '终审中', newValue: '审核通过' },
      { field: '银联商户号', oldValue: '—', newValue: '802000000301' },
      { field: '终端号', oldValue: '—', newValue: 'T0000301' },
      { field: '微信商户识别码', oldValue: '—', newValue: 'wx_gt_301' },
      { field: '支付宝商户号', oldValue: '—', newValue: '208800000301' },
    ]),
    // 华夏自收单-GT：审核状态变更记录
    mk('seed-14', { name: '成都市锦江区悦来茶楼', abbr: 'S302', channel: '华夏自收单-GT', aggId: '8029384756192838', thirdPartyId: 'GT8800000002', codeId: 'HX88000002' }, '审核状态变更记录', '李审核', '2026-08-29 11:20:00', '终审驳回', '正常', [
      { field: '审核状态', oldValue: '终审中', newValue: '终审驳回' },
    ]),
    // 华夏自收单-GT：商户号变更
    mk('seed-15', { name: '深圳市福田区鲜丰水果店', abbr: 'S307', channel: '华夏自收单-GT', aggId: '8029384756192842', thirdPartyId: 'GT8800000007', codeId: 'HX88000007' }, '商户号变更', '系统管理员', '2026-08-30 15:40:00', '审核通过', '正常', [
      { field: '微信子商户号', oldValue: 'wx_gt_old307', newValue: 'wx_gt_307_new' },
      { field: '支付宝子商户号', oldValue: '208800000307', newValue: '208800000307' },
      { field: '云闪付子商户号', oldValue: '802000000307', newValue: '802000000399' },
    ]),
    // 三方商户信息覆盖（首次覆盖）：必含三方商户号，含微信/支付宝子商户号
    mk('seed-03', { name: '云浮石材加工公司', abbr: 'S61', channel: '兴业自收单', aggId: '3849201762384920', thirdPartyId: 'TP201908003', codeId: 'XY57000003' }, '三方商户信息覆盖', '刘建军', '2026-08-18 17:05:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '云浮石材加工公司', newValue: '云浮云石石材加工有限公司' },
      { field: '统一社会信用代码', oldValue: '—', newValue: '91445300MA5K3H0X2T' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: '—', newValue: 'TP201908003' },
      { field: '微信子商户号', oldValue: '—', newValue: 'wx_sub_201908003' },
      { field: '支付宝子商户号', oldValue: '—', newValue: 'alipay_sub_201908003' },
      { field: '银联商户号', oldValue: '—', newValue: 'unionpay_201908003' },
    ]),
    // 三方商户信息覆盖（二次覆盖）：三方商户号保持不变，微信子商户号更新，支付宝子商户号不变
    mk('seed-07', { name: '潮州陶瓷工艺公司', abbr: 'S65', channel: '兴业自收单', aggId: '8374609758837460', thirdPartyId: 'TP201908007', codeId: 'XY57000007' }, '三方商户信息覆盖', '王丽华', '2026-08-16 09:12:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '潮州陶瓷工艺公司', newValue: '潮州枫溪陶瓷工艺有限公司' },
      { field: '统一社会信用代码', oldValue: '91445103MA5B2Q4W1L', newValue: '91445103MA5C8X7Y3M' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: 'TP201908007', newValue: 'TP201908007' },
      { field: '微信子商户号', oldValue: 'wx_sub_201908007', newValue: 'wx_sub_20260807' },
      { field: '支付宝子商户号', oldValue: 'alipay_sub_201908007', newValue: 'alipay_sub_201908007' },
      { field: '银联商户号', oldValue: 'unionpay_201908007', newValue: 'unionpay_201908007' },
    ]),
    // 三方商户信息覆盖（首次覆盖）：固定 7 项（含支付宝子商户号）
    mk('seed-09', { name: '南宁东盟跨境贸易公司', abbr: 'S67', channel: '兴业自收单', aggId: '6574839208657483', thirdPartyId: 'TP201908009', codeId: 'XY57000009' }, '三方商户信息覆盖', '王运营', '2026-08-15 10:58:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '南宁东盟跨境贸易公司', newValue: '南宁东盟跨境贸易有限公司' },
      { field: '统一社会信用代码', oldValue: '—', newValue: '91450100MA5D1N6Z8Q' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: '—', newValue: 'TP201908009' },
      { field: '微信子商户号', oldValue: '—', newValue: 'wx_sub_201908009' },
      { field: '支付宝子商户号', oldValue: '—', newValue: 'alipay_sub_201908009' },
      { field: '银联商户号', oldValue: '—', newValue: 'unionpay_201908009' },
    ]),
    // 变更基础信息：明细仅展示有变化的可编辑字段（禁改字段不参与变更）
    mk('seed-10', { name: '柳州汽车制造配套公司', abbr: 'S68', channel: '兴业自收单', aggId: '3849201763384920', thirdPartyId: 'TP201908010', codeId: 'XY57000010' }, '变更基础信息', '陈志远', '2026-08-14 13:09:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '柳州汽车制造配套公司', newValue: '柳州汽车制造配套有限公司' },
      { field: '经营名称', oldValue: '经营S68', newValue: '柳州汽车制造配套经营部' },
      { field: '商户性质', oldValue: '个体户', newValue: '企业' },
      { field: '统一社会信用代码', oldValue: '91450200MA5E3H8P2K', newValue: '91450200MA5F6T9Q1R' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '开户人名称', oldValue: '人S68', newValue: '柳州汽车制造配套有限公司' },
      { field: '帐号', oldValue: '6217000012345678901', newValue: '6217000098765432109' },
    ]),
    // 审核状态变更记录：行级「修改审核状态」驳回，明细仅含审核状态变化；驳回原因作为独立字段
    mk('seed-12', { name: '佛山陶瓷家居公司', abbr: 'S72', channel: '兴业自收单', aggId: '9201837465920183', thirdPartyId: 'TP201908012', codeId: 'XY57000012' }, '审核状态变更记录', '李审核', '2026-08-13 15:42:00', '终审驳回', '正常', [
      { field: '审核状态', oldValue: '终审中', newValue: '终审驳回' },
    ]),
  ].map((r) => {
    if (r.id === 'seed-12') return { ...r, rejectReason: '商户营业执照经营范围与申报类目不符，需补充特殊资质' };
    if (r.id === 'seed-14') return { ...r, rejectReason: '商户经营场所门头照片不清晰，需补充提交' };
    return r;
  });
}

const MerchantOperationLog: React.FC = () => {
  const [records] = useState<StatusUpdateRecord[]>(() => {
    const existing = readStatusUpdateRecords();
    const seedVersion = localStorage.getItem(SEED_VERSION_KEY);
    if (existing.length === 0 || seedVersion !== SEED_VERSION) {
      const seeds = buildSeedRecords();
      seedStatusUpdateRecords(seeds);
      localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
      return seeds;
    }
    return existing;
  });

  const [filteredData, setFilteredData] = useState<StatusUpdateRecord[]>(records);
  const [merchantName, setMerchantName] = useState('');
  const [channel, setChannel] = useState<string | undefined>(undefined);
  const [thirdPartyMerchantId, setThirdPartyMerchantId] = useState('');
  const [aggMerchantId, setAggMerchantId] = useState('');
  const [operationType, setOperationType] = useState<string | undefined>(undefined);
  const [operator, setOperator] = useState('');
  const [dateRange, setDateRange] = useState<[string, string]>(['', '']);
  const [detailRecord, setDetailRecord] = useState<StatusUpdateRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const channelOptions = useMemo(() => {
    const set = new Set<string>(['兴业自收单', '华夏自收单-GT']);
    records.forEach((r) => {
      if (r.channel) set.add(r.channel);
    });
    return Array.from(set).map((c) => ({ value: c, label: c }));
  }, [records]);

  const operationTypeOptions = [
    { value: '变更基础信息', label: '变更基础信息' },
    { value: '三方商户信息覆盖', label: '三方商户信息覆盖' },
    { value: '商户号变更', label: '商户号变更' },
    { value: '审核状态变更记录', label: '审核状态变更记录' },
  ];

  const handleSearch = () => {
    let result = records;
    if (merchantName.trim()) {
      const kw = merchantName.trim();
      result = result.filter((r) => (r.merchantName || '').includes(kw) || (r.operatingName || '').includes(kw));
    }
    if (channel) {
      result = result.filter((r) => r.channel === channel);
    }
    if (thirdPartyMerchantId.trim()) {
      const kw = thirdPartyMerchantId.trim();
      result = result.filter((r) => (r.thirdPartyMerchantId || '').includes(kw));
    }
    if (aggMerchantId.trim()) {
      const kw = aggMerchantId.trim();
      result = result.filter((r) => (r.aggregatedMerchantId || '').includes(kw));
    }
    if (operationType) {
      if (operationType === '三方商户信息覆盖') {
        result = result.filter(
          (r) =>
            r.operationType === '三方商户信息覆盖' ||
            r.operationType === '华夏GT三方信息覆盖与国通报备' ||
            r.operationType === '华夏GT三方信息覆盖与国通通道报备'
        );
      } else if (operationType === '商户号变更') {
        result = result.filter(
          (r) =>
            r.operationType === '商户号变更' ||
            r.operationType === '更新商户号' ||
            r.operationType === '更新三方商户号'
        );
      } else {
        result = result.filter((r) => r.operationType === operationType);
      }
    }
    if (operator.trim()) {
      const kw = operator.trim();
      result = result.filter((r) => (r.operator || '').includes(kw));
    }
    if (dateRange[0] && dateRange[1]) {
      result = result.filter((r) => r.operationTime >= `${dateRange[0]} 00:00:00` && r.operationTime <= `${dateRange[1]} 23:59:59`);
    }
    setFilteredData(result);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setMerchantName('');
    setChannel(undefined);
    setThirdPartyMerchantId('');
    setAggMerchantId('');
    setOperationType(undefined);
    setOperator('');
    setDateRange(['', '']);
    setFilteredData(records);
    setCurrentPage(1);
  };

  /** 导出筛选后的全部记录：表头全部字段 + 变更明细每项占一列 */
  const handleExport = () => {
    if (filteredData.length === 0) {
      message.warning('暂无可导出的记录');
      return;
    }
    const maxChanges = Math.max(0, ...filteredData.map((r) => r.changes?.length || 0));
    const exportRows = filteredData.map((r) => {
      const row: Record<string, string> = {
        商户名称: r.merchantName || '—',
        所属通道: r.channel || '—',
        三方商户号: r.thirdPartyMerchantId || '—',
        聚合商户号: r.aggregatedMerchantId || '—',
        商户状态: r.merchantStatus || '—',
        操作类型:
          (r.operationType === '华夏GT三方信息覆盖与国通报备'
            ? '三方商户信息覆盖'
            : operationTypeMap[r.operationType]?.label) ||
          r.operationType ||
          '—',
        操作人: r.operator || '—',
        操作时间: r.operationTime || '—',
      };
      (r.changes || []).forEach((c, i) => {
        const same = c.oldValue === c.newValue;
        row[`变更明细${i + 1}`] = `${c.field}：${c.oldValue || '空'} → ${c.newValue || '空'}${same ? '（前后一致，未变更）' : ''}`;
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(exportRows);
    // 前 8 列固定宽度 + 变更明细逐列分配宽度
    ws['!cols'] = [
      { wch: 30 }, { wch: 16 }, { wch: 20 }, { wch: 22 }, { wch: 12 },
      { wch: 18 }, { wch: 12 }, { wch: 22 },
      ...Array.from({ length: maxChanges }, () => ({ wch: 46 })),
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '商户资料变更记录');
    XLSX.writeFile(wb, `商户资料变更记录_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`);
    message.success(`已导出 ${exportRows.length} 条记录`);
  };

  /** 当前分页展示的数据 */
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const columns = [
    {
      title: '商户名称',
      dataIndex: 'merchantName',
      key: 'merchantName',
      width: 200,
      render: (text: string) => <Text strong>{text || '—'}</Text>,
    },
    {
      title: '所属通道',
      dataIndex: 'channel',
      key: 'channel',
      width: 140,
      render: (text: string) => {
        if (!text) return '—';
        const isHuaxia = text.includes('华夏');
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
              isHuaxia
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            {text}
          </span>
        );
      },
    },
    {
      title: '三方商户号',
      dataIndex: 'thirdPartyMerchantId',
      key: 'thirdPartyMerchantId',
      width: 130,
      render: (text: string) => text || '—',
    },
    {
      title: '聚合商户号',
      dataIndex: 'aggregatedMerchantId',
      key: 'aggregatedMerchantId',
      width: 160,
      render: (text: string) => text || '—',
    },
    {
      title: '商户状态',
      dataIndex: 'merchantStatus',
      key: 'merchantStatus',
      width: 100,
      render: (text: string) => {
        if (!text) return '—';
        return text === '关闭' ? <Tag color="red">{text}</Tag> : <Tag color="green">{text}</Tag>;
      },
    },
    {
      title: '操作类型',
      dataIndex: 'operationType',
      key: 'operationType',
      width: 160,
      render: (type: string) => {
        const config = operationTypeMap[type];
        return <Tag color={config?.color}>{config?.label || type}</Tag>;
      },
    },
    {
      title: '操作人',
      dataIndex: 'operator',
      key: 'operator',
      width: 110,
      render: (text: string) => text || '—',
    },
    {
      title: '操作时间',
      dataIndex: 'operationTime',
      key: 'operationTime',
      width: 175,
    },
    {
      title: '变更明细',
      key: 'changes',
      width: 200,
      render: (_: unknown, record: StatusUpdateRecord) => {
        if (!record.changes || record.changes.length === 0) {
          return <Text type="secondary">—</Text>;
        }
        return (
          <Button type="link" size="small" onClick={() => setDetailRecord(record)} style={{ padding: 0 }}>
            查看 {record.changes.filter(c => c.field !== '驳回原因').length} 项变更
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
        <Space wrap size="large">
          <Space>
            <Text type="secondary">商户名称：</Text>
            <Input
              placeholder="请输入商户名称"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              style={{ width: 170 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">所属通道：</Text>
            <Select
              placeholder="全部"
              value={channel}
              onChange={setChannel}
              options={channelOptions}
              style={{ width: 150 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">三方商户号：</Text>
            <Input
              placeholder="请输入三方商户号"
              value={thirdPartyMerchantId}
              onChange={(e) => setThirdPartyMerchantId(e.target.value)}
              style={{ width: 170 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">聚合商户号：</Text>
            <Input
              placeholder="请输入聚合商户号"
              value={aggMerchantId}
              onChange={(e) => setAggMerchantId(e.target.value)}
              style={{ width: 170 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">操作类型：</Text>
            <Select
              placeholder="全部"
              value={operationType}
              onChange={setOperationType}
              options={operationTypeOptions}
              style={{ width: 160 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">操作人：</Text>
            <Input
              placeholder="请输入操作人"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              style={{ width: 160 }}
              allowClear
            />
          </Space>
          <Space>
            <Text type="secondary">操作时间：</Text>
            <DateRangePicker
              startDate={dateRange[0] || undefined}
              endDate={dateRange[1] || undefined}
              onChange={(start, end) => {
                setDateRange([start || '', end || '']);
              }}
            />
          </Space>
          <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
            查询
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleReset}>
            重置
          </Button>
        </Space>
      </div>

      <Card
        title={
          <Space align="center">
            <HistoryOutlined />
            <span style={{ fontWeight: 600 }}>商户资料变更记录</span>
            <Tag color="blue">共 {filteredData.length} 条</Tag>
            <span className="text-xs text-gray-500 font-normal ml-2">
              此表仅记录无需审核的操作明细。
            </span>
          </Space>
        }
        extra={
          <Button type="primary" icon={<DownloadOutlined />} onClick={handleExport}>
            导出
          </Button>
        }
      >
        <Table
          dataSource={paginatedData}
          columns={columns}
          rowKey={(record) => `${record.id}-${record.operationTime}-${record.operationType}`}
          locale={{ emptyText: <Empty description="暂无记录" /> }}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredData.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </div>
      </Card>

      <Modal
        title="变更明细"
        open={!!detailRecord}
        onCancel={() => setDetailRecord(null)}
        footer={null}
        width={640}
      >
        {detailRecord && (() => {
          // 变更明细仅含真实变更项，过滤掉「驳回原因」
          const displayChanges = (detailRecord.changes || []).filter(c => c.field !== '驳回原因');
          const isAuditRecord = detailRecord.operationType === '审核状态变更记录';
          const rejectReason =
            detailRecord.rejectReason ||
            (detailRecord.changes || []).find(c => c.field === '驳回原因')?.newValue;
          return (
            <div>
              <div style={{ marginBottom: 16 }}>
                <Text strong>{detailRecord.merchantName || '—'}</Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  所属通道：{detailRecord.channel || '—'} ｜ 三方商户号：{detailRecord.thirdPartyMerchantId || '—'} ｜ 聚合商户号：
                  {detailRecord.aggregatedMerchantId || '—'}
                </Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  操作类型：{operationTypeMap[detailRecord.operationType]?.label || detailRecord.operationType} ｜ 操作人：
                  {detailRecord.operator || '—'} ｜ 操作时间：{detailRecord.operationTime || '—'}
                </Text>
              </div>
              {displayChanges.length === 0 ? (
                <Text type="secondary">暂无变更明细</Text>
              ) : (
                <div style={{ border: '1px solid #f0f0f0', borderRadius: 6, overflow: 'hidden' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '140px 1fr 1fr 100px',
                      gap: 0,
                      background: '#f5f5f5',
                      fontWeight: 600,
                      fontSize: 13,
                      padding: '8px 12px',
                      borderBottom: '1px solid #f0f0f0',
                    }}
                  >
                    <div>字段</div>
                    <div>变更前</div>
                    <div>变更后</div>
                    <div style={{ textAlign: 'center' }}>状态</div>
                  </div>
                  {displayChanges.map((c, i) => {
                    const same = c.oldValue === c.newValue;
                    return (
                      <div
                        key={i}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '140px 1fr 1fr 100px',
                          gap: 0,
                          padding: '8px 12px',
                          borderBottom: '1px solid #f0f0f0',
                          fontSize: 13,
                          background: i % 2 === 0 ? '#fff' : '#fafafa',
                          alignItems: 'center',
                        }}
                      >
                        <Text strong>{c.field}</Text>
                        <Text type="secondary" style={{ overflowWrap: 'break-word' }}>
                          {c.oldValue || '空'}
                        </Text>
                        <Text style={{ overflowWrap: 'break-word' }}>
                          {c.newValue || '空'}
                        </Text>
                        <div style={{ textAlign: 'center' }}>
                          {same ? (
                            <Tag color="default" style={{ margin: 0, fontSize: 12 }}>
                              未变更
                            </Tag>
                          ) : (
                            <Tag color="blue" style={{ margin: 0, fontSize: 12 }}>
                              已变更
                            </Tag>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {/* 驳回原因以引用样式展示，放在变更明细下方，不属于变更项 */}
              {isAuditRecord && rejectReason && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '10px 14px',
                    borderLeft: '4px solid #f59e0b',
                    background: '#fffbeb',
                    borderRadius: 0,
                    fontSize: 13,
                    color: '#92400e',
                    lineHeight: 1.6,
                  }}
                >
                  <span style={{ fontWeight: 600, marginRight: 6 }}>驳回原因：</span>
                  {rejectReason}
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};

export default MerchantOperationLog;
