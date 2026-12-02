import React, { useState, useMemo, useCallback } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { Card as AntdCard, Table, Button, Tag, Typography, Empty, Modal, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import DateRangePicker from '../../components/ui/DateRangePicker';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import Pagination from '../../components/ui/Pagination';
import { readStatusUpdateRecords, seedStatusUpdateRecords, removeStatusUpdateRecordsByType, StatusUpdateRecord, StatusUpdateChange, SEED_VERSION, SEED_VERSION_KEY, isSeedRecordId, STATUS_RECORDS_KEY } from '../../utils/merchantStorage';
import { useTagsStore } from '../../store/useTagsStore';

const Card: any = AntdCard;
const { Text } = Typography;

/** MD3 风格输入框（与其他页面一致） */
const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器：右侧对齐标签 + 内联控件 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}：</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

/** 操作类型 → 标签映射（仅供查阅展示） */
/** 操作类型 → 标签映射（仅供查阅展示）
 *  注意：旧数据可能存储 operationType 为「更新三方商户号」，需兼容映射到同一展示标签。 */
const operationTypeMap: Record<string, { label: string; color: string }> = {
  基础信息变更: { label: '变更基础信息', color: 'blue' },
  结算周期变更: { label: '结算周期变更', color: 'orange' },
  费率变更: { label: '费率变更', color: 'gold' },
  三方商户信息覆盖: { label: '三方商户信息覆盖', color: 'purple' },
  商户号变更: { label: '商户号变更', color: 'cyan' },
  审核状态变更: { label: '终止入网', color: 'green' },
  终止入网: { label: '终止入网', color: 'green' },
  哆鑫宝账号变更: { label: '哆鑫宝账号变更', color: 'magenta' },
  三方商户资料更新: { label: '三方商户资料更新', color: 'volcano' },
  登录密码重置: { label: '登录密码重置', color: 'gold' },
  退款密码重置: { label: '退款密码重置', color: 'lime' },
  交易状态变更: { label: '交易状态变更', color: 'cyan' },
  刷新经纬度: { label: '刷新经纬度', color: 'geekblue' },
  修改签约手机号: { label: '修改签约手机号', color: 'purple' },
  刷新签约链接: { label: '刷新签约链接', color: 'volcano' },
  商户转移: { label: '商户转移', color: 'blue' },
  // —— 兼容旧数据（展示时统一归一到上面的新标签）——
  业务员分配: { label: '商户转移', color: 'blue' },
  变更基础信息: { label: '变更基础信息', color: 'blue' },
  变更结算周期: { label: '结算周期变更', color: 'orange' },
  审核状态变更记录: { label: '终止入网', color: 'green' },
  更新商户号: { label: '商户号变更', color: 'cyan' },
  更新三方商户号: { label: '商户号变更', color: 'cyan' },
  华夏GT三方信息覆盖与国通报备: { label: '三方商户信息覆盖', color: 'purple' },
};

/**
 * 演示种子数据：变更明细与操作类型联动——
 * 1. 三方商户信息覆盖：明细固定 7 项（商户名称、统一社会信用代码、审核状态、
 *    三方商户号、微信子商户号、支付宝子商户号、银联商户号），前后一致也展示；
 * 2. 变更基础信息：明细仅展示有变化的字段，禁改字段（商户ID、业务员手机号、
 *    银行客户经理联系方式、当前使用通道、银行客户经理姓名）不参与变更；
 * 3. 商户号变更：展示微信、支付宝、云闪付子商户号更新明细。
 */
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
      /** 录入源：管理后台 / 多鑫创联小程序 / 多鑫创联App / 哆鑫宝公众号 / 哆鑫宝App */
      source?: string;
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
    source: merchant.source || '管理后台',
    optType: operationType,
    operationType,
    operator,
    operationTime,
    // 记录时间：默认与操作时间一致（成功修改后即记录到本表）
    recordTime: operationTime,
    auditStatus,
    merchantStatus,
    changes,
  });

  return [
    // 华夏自收单-GT：三方商户信息覆盖
    mk('seed-13', { name: '广州市天河区星月便利店（个体工商户）', abbr: 'S301', channel: '华夏自收单-GT', aggId: '8029384756192837', thirdPartyId: 'GT8800000001', codeId: 'HX88000001', source: '管理后台' }, '三方商户信息覆盖', '系统管理员', '2026-08-28 16:30:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '广州市天河区星月便利店（个体工商户）', newValue: '广州市天河区星月便利店（个体工商户）' },
      { field: '统一社会信用代码', oldValue: '91440101MA5DEMPL01', newValue: '91440101MA5DEMPL01' },
      { field: '审核状态', oldValue: '终审中', newValue: '审核通过' },
      { field: '三方商户号', oldValue: '—', newValue: 'GT8800000001' },
      { field: '微信子商户号', oldValue: '—', newValue: 'wx_sub_gt301' },
      { field: '支付宝子商户号', oldValue: '—', newValue: 'alipay_sub_gt301' },
      { field: '银联商户号', oldValue: '—', newValue: '802000000301' },
    ]),
    // 华夏自收单-GT：审核状态变更记录
    mk('seed-14', { name: '成都市锦江区悦来茶楼', abbr: 'S302', channel: '华夏自收单-GT', aggId: '8029384756192838', thirdPartyId: 'GT8800000002', codeId: 'HX88000002', source: '多鑫创联小程序' }, '审核状态变更记录', '李审核', '2026-08-29 11:20:00', '终审驳回', '正常', [
      { field: '审核状态', oldValue: '终审中', newValue: '终审驳回' },
    ]),
    // 华夏自收单-GT：商户号变更
    mk('seed-15', { name: '深圳市福田区鲜丰水果店', abbr: 'S307', channel: '华夏自收单-GT', aggId: '8029384756192842', thirdPartyId: 'GT8800000007', codeId: 'HX88000007', source: '多鑫创联App' }, '商户号变更', '系统管理员', '2026-08-30 15:40:00', '审核通过', '正常', [
      { field: '微信子商户号', oldValue: 'wx_gt_old307', newValue: 'wx_gt_307_new' },
      { field: '支付宝子商户号', oldValue: '208800000307', newValue: '208800000307' },
      { field: '云闪付子商户号', oldValue: '802000000307', newValue: '802000000399' },
    ]),
    // 三方商户信息覆盖（首次覆盖）：必含三方商户号，含微信/支付宝子商户号
    mk('seed-03', { name: '云浮石材加工公司', abbr: 'S61', channel: '兴业自收单', aggId: '3849201762384920', thirdPartyId: 'TP201908003', codeId: 'XY57000003', source: '哆鑫宝公众号' }, '三方商户信息覆盖', '刘建军', '2026-08-18 17:05:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '云浮石材加工公司', newValue: '云浮云石石材加工有限公司' },
      { field: '统一社会信用代码', oldValue: '—', newValue: '91445300MA5K3H0X2T' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: '—', newValue: 'TP201908003' },
      { field: '微信子商户号', oldValue: '—', newValue: 'wx_sub_201908003' },
      { field: '支付宝子商户号', oldValue: '—', newValue: 'alipay_sub_201908003' },
      { field: '银联商户号', oldValue: '—', newValue: 'unionpay_201908003' },
    ]),
    // 三方商户信息覆盖（二次覆盖）：三方商户号保持不变，微信子商户号更新，支付宝子商户号不变
    mk('seed-07', { name: '潮州陶瓷工艺公司', abbr: 'S65', channel: '兴业自收单', aggId: '8374609758837460', thirdPartyId: 'TP201908007', codeId: 'XY57000007', source: '哆鑫宝App' }, '三方商户信息覆盖', '王丽华', '2026-08-16 09:12:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '潮州陶瓷工艺公司', newValue: '潮州枫溪陶瓷工艺有限公司' },
      { field: '统一社会信用代码', oldValue: '91445103MA5B2Q4W1L', newValue: '91445103MA5C8X7Y3M' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: 'TP201908007', newValue: 'TP201908007' },
      { field: '微信子商户号', oldValue: 'wx_sub_201908007', newValue: 'wx_sub_20260807' },
      { field: '支付宝子商户号', oldValue: 'alipay_sub_201908007', newValue: 'alipay_sub_201908007' },
      { field: '银联商户号', oldValue: 'unionpay_201908007', newValue: 'unionpay_201908007' },
    ]),
    // 三方商户信息覆盖（首次覆盖）：固定 7 项（含支付宝子商户号）
    mk('seed-09', { name: '南宁东盟跨境贸易公司', abbr: 'S67', channel: '兴业自收单', aggId: '6574839208657483', thirdPartyId: 'TP201908009', codeId: 'XY57000009', source: '多鑫创联小程序' }, '三方商户信息覆盖', '王运营', '2026-08-15 10:58:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '南宁东盟跨境贸易公司', newValue: '南宁东盟跨境贸易有限公司' },
      { field: '统一社会信用代码', oldValue: '—', newValue: '91450100MA5D1N6Z8Q' },
      { field: '审核状态', oldValue: '终审驳回', newValue: '审核通过' },
      { field: '三方商户号', oldValue: '—', newValue: 'TP201908009' },
      { field: '微信子商户号', oldValue: '—', newValue: 'wx_sub_201908009' },
      { field: '支付宝子商户号', oldValue: '—', newValue: 'alipay_sub_201908009' },
      { field: '银联商户号', oldValue: '—', newValue: 'unionpay_201908009' },
    ]),
    // 变更基础信息：联动变更类型仅含 商户名称 / 经营名称 / 三方商户号
    mk('seed-10', { name: '柳州汽车制造配套公司', abbr: 'S68', channel: '兴业自收单', aggId: '3849201763384920', thirdPartyId: 'TP201908010', codeId: 'XY57000010', source: '哆鑫宝App' }, '变更基础信息', '陈志远', '2026-08-14 13:09:00', '审核通过', '正常', [
      { field: '商户名称', oldValue: '柳州汽车制造配套公司', newValue: '柳州汽车制造配套有限公司' },
      { field: '经营名称', oldValue: '经营S68', newValue: '柳州汽车制造配套经营部' },
      { field: '三方商户号', oldValue: 'TP201907010', newValue: 'TP201908010' },
    ]),
    // 变更基础信息：三方终审通过后生成的变更记录（与变更审核页 basic-03 对应）
    mk('seed-10b', { name: '小微商户信息变更', abbr: 'S903', channel: '银盛', aggId: '9182736452918903', thirdPartyId: '800000903' }, '变更基础信息', '系统自动审核', '2026-10-22 14:22:41', '审核通过', '正常', [
      { field: '联系邮箱', oldValue: 'test@test.com', newValue: 'yinsheng_change@example.com' },
      { field: '经营名称', oldValue: '小微商户信息变更经营部', newValue: '银盛变更测试经营部' },
    ]),
    // 审核状态变更记录：行级「修改审核状态」驳回，明细仅含审核状态变化；驳回原因作为独立字段
    mk('seed-12', { name: '佛山陶瓷家居公司', abbr: 'S72', channel: '兴业自收单', aggId: '9201837465920183', thirdPartyId: 'TP201908012', codeId: 'XY57000012', source: '多鑫创联App' }, '审核状态变更记录', '李审核', '2026-08-13 15:42:00', '终审驳回', '正常', [
      { field: '审核状态', oldValue: '终审中', newValue: '终审驳回' },
    ]),

    // —— 结算周期变更示例数据（2026-09-27 新增）——
    // 2.2 拉卡拉通道：条件已全部满足，已确定变更，待三方审核中
    mk('seed-d0-01', { name: '东莞市南城优选便利店', abbr: 'L101', channel: '拉卡拉', aggId: '6610273854192037', thirdPartyId: 'LK8800000101', codeId: 'LK88000101', source: '管理后台' }, '变更结算周期', '系统管理员', '2026-09-25 10:15:00', '待三方审核中', '正常', [
      { field: '结算周期', oldValue: 'D1', newValue: 'D0' },
    ]),
    // 2.2a 易生通道：D1 -> D0 合并为一条记录，变更明细仅一项 D1 -> D0
    mk('seed-d0-01a', { name: '东莞南城优选便利店（易生）', abbr: 'Y101', channel: '易生', aggId: '6610273854192038', thirdPartyId: 'YS8800000101', codeId: 'YS88000101', source: '管理后台' }, '变更结算周期', '系统管理员', '2026-09-25 10:15:00', '待三方审核中', '正常', [
      { field: '结算周期', oldValue: 'D1', newValue: 'D0' },
    ]),
    // 2.3 银盛通道：条件已全部满足，已确定变更，三方已审核通过，状态已变更
    mk('seed-d0-02', { name: '佛山市顺德区鲜果时光水果店', abbr: 'Y201', channel: '银盛', aggId: '7720384956102837', thirdPartyId: 'YS8800000201', codeId: 'YS88000201', source: '管理后台' }, '变更结算周期', '系统管理员', '2026-09-22 14:30:00', '已变更', '正常', [
      { field: '结算周期', oldValue: 'D1', newValue: 'D0' },
    ]),
    // 2.4 国通通道：平台已审核通过，三方驳回 → 已驳回（同时出现在变更审核页，状态为「审核驳回 / 终审驳回」）
    mk('seed-d0-03', { name: '武汉市江汉区实惠家超市', abbr: 'G301', channel: '国通', aggId: '8830492716593013', thirdPartyId: 'GT8800000301', codeId: 'GT88000301', source: '管理后台' }, '变更结算周期', '系统管理员', '2026-09-20 09:40:00', '已驳回', '正常', [
      { field: '结算周期', oldValue: 'D1', newValue: 'D0' },
    ]),
    // 2.5 国通通道：平台已驳回 → 已驳回（同时出现在变更审核页，状态为「审核驳回」）
    mk('seed-d0-04', { name: '长沙市岳麓区悦享生活馆', abbr: 'G302', channel: '国通', aggId: '8840593817693024', thirdPartyId: 'GT8800000302', codeId: 'GT88000302', source: '管理后台' }, '变更结算周期', '系统管理员', '2026-09-18 16:10:00', '已驳回', '正常', [
      { field: '结算周期', oldValue: 'D1', newValue: 'D0' },
    ]),

    // —— 操作-更多 菜单相关示例数据（2026-09-27 新增）——
    // 1. 哆鑫宝账号变更（修改账户）：前后都有数据
    mk('seed-acct-01', { name: '武汉市武昌区晨光文具店', abbr: 'A101', channel: '国通', aggId: '9951002003004001', thirdPartyId: 'GT8800001101', codeId: 'GT88001101', source: '管理后台' }, '哆鑫宝账号变更', '系统管理员', '2026-09-27 10:00:00', '已执行', '正常', [
      { field: '哆鑫宝账号', oldValue: '13800138000', newValue: '13900139000' },
    ]),
    // 2. 三方商户资料更新：前后都有数据；变更明细中先显示「营业执照」（统一社会信用代码）
    mk('seed-third-01', { name: '南京市鼓楼区鲜味源餐厅', abbr: 'T201', channel: '银盛', aggId: '6622003300440055', thirdPartyId: 'YS8800002201', codeId: 'YS88002201', source: '管理后台' }, '三方商户资料更新', '系统管理员', '2026-09-27 11:30:00', '已执行', '正常', [
      { field: '营业执照', oldValue: '91320106MA1Y123456', newValue: '91320106MA1Y654321' },
      { field: '法人姓名', oldValue: '张三', newValue: '张小三' },
    ]),
    // 3. 登录密码重置：变更前没有数据，变更后有数据
    mk('seed-pwd-01', { name: '杭州市西湖区数码先锋店', abbr: 'P301', channel: '拉卡拉', aggId: '7733004400550066', thirdPartyId: 'LK8800003301', codeId: 'LK88003301', source: '管理后台' }, '登录密码重置', '系统管理员', '2026-09-27 13:15:00', '已执行', '正常', [
      { field: '登录密码', oldValue: '—', newValue: '已重置' },
    ]),
    // 4. 退款密码重置：变更前没有数据，变更后有数据
    mk('seed-refund-01', { name: '成都市武侯区果乐多超市', abbr: 'R401', channel: '乐刷', aggId: '8844005500660077', thirdPartyId: 'LS8800004401', codeId: 'LS88004401', source: '管理后台' }, '退款密码重置', '系统管理员', '2026-09-27 14:45:00', '已执行', '正常', [
      { field: '退款密码', oldValue: '—', newValue: '已重置' },
    ]),
  ].map((r) => {
    if (r.id === 'seed-12') return { ...r, rejectReason: '商户营业执照经营范围与申报类目不符，需补充特殊资质' };
    if (r.id === 'seed-14') return { ...r, rejectReason: '商户经营场所门头照片不清晰，需补充提交' };
    if (r.id === 'seed-d0-03') return { ...r, rejectReason: '三方通道审核驳回：该商户近 30 日交易波动异常，暂不符合 D0 开通条件', finalStatus: '终审驳回' };
    if (r.id === 'seed-d0-04') return { ...r, rejectReason: '平台审核驳回：该商户不满足 90/30 开通条件，且经营类目风险较高', finalStatus: '—' };
    return r;
  });
}

/** 生成交易状态变更记录（开启 ↔ 关停） */
function buildTradeStatusSeedRecords(): StatusUpdateRecord[] {
  const mk = (
    id: string,
    merchant: {
      name: string;
      abbr: string;
      channel: string;
      aggId: string;
      thirdPartyId: string;
      codeId?: string;
      source?: string;
    },
    oldValue: string,
    newValue: string,
    operationTime: string,
    operator: string,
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
    source: merchant.source || '管理后台',
    optType: '交易状态变更',
    operationType: '交易状态变更',
    operator,
    operationTime,
    recordTime: operationTime,
    auditStatus: '已执行',
    merchantStatus: '正常',
    changes: [{ field: '交易状态', oldValue, newValue }],
  });

  return [
    mk('seed-trade-01', { name: '郑州市金水区每日鲜果蔬超市', abbr: 'T101', channel: '易生', aggId: '7710293847561029', thirdPartyId: 'YS8800001001', codeId: 'YS88001001', source: '管理后台' }, '开启', '关停', '2026-09-25 09:30:00', '系统管理员'),
    mk('seed-trade-02', { name: '洛阳市西工区老街面馆', abbr: 'T102', channel: '易生', aggId: '7720394857612039', thirdPartyId: 'YS8800001002', codeId: 'YS88001002', source: '管理后台' }, '关停', '开启', '2026-09-24 16:45:00', '系统管理员'),
    mk('seed-trade-03', { name: '开封市鼓楼区云栖茶舍', abbr: 'T103', channel: '乐刷', aggId: '8830405968723040', thirdPartyId: 'LS8800001003', codeId: 'LS88001003', source: '管理后台' }, '开启', '关停', '2026-09-23 11:20:00', '运营专员'),
  ];
}

const MerchantOperationLog: React.FC = () => {
  /** 读取全部记录（种子合并 + 结算周期变更申请），按操作时间倒序 */
  const loadRecords = React.useCallback((): StatusUpdateRecord[] => {
    const seedVersion = localStorage.getItem(SEED_VERSION_KEY);
    if (seedVersion !== SEED_VERSION) {
      // 版本升级：只清理旧种子记录，保留用户真实操作记录，避免变更记录被误删
      const existing = readStatusUpdateRecords();
      const userRecords = existing.filter((r) => !isSeedRecordId(r.id));
      localStorage.setItem(STATUS_RECORDS_KEY, JSON.stringify(userRecords.slice(0, 500)));
      seedStatusUpdateRecords([
        ...buildSeedRecords(),
        ...buildTradeStatusSeedRecords(),
      ]);
      localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
    } else {
      // 同版本下仍幂等合并种子记录，确保新增/调整的种子数据能立即生效
      seedStatusUpdateRecords([
        ...buildSeedRecords(),
        ...buildTradeStatusSeedRecords(),
      ]);
    }
    const base = readStatusUpdateRecords();
    // 结算周期变更记录由「变更审核」页在平台审核通过时写入本表并随流程更新状态，
    // 此处无需再从申请数据二次生成，避免同一笔变更出现重复记录。
    // 排序：以「最后更新时间」优先（新增或状态流转都会刷新），确保最新数据始终置顶。
    return base.sort((a, b) =>
      (b.updatedTime || b.operationTime || '').localeCompare(a.updatedTime || a.operationTime || ''),
    );
  }, []);

  const [records, setRecords] = useState<StatusUpdateRecord[]>(loadRecords);

  // 页面被 KeepAlive 缓存时不会重新挂载，需主动同步外部写入的最新记录。
  // 通过「标签页切换 + 窗口聚焦 + 页面可见性 + 自定义事件 + 定时兜底」多路触发刷新。
  const visitedViews = useTagsStore((s) => s.visitedViews);
  /** 上次同步的数据指纹：记录 id + 关键状态字段，用于检测新增与状态流转 */
  const buildFingerprint = (list: StatusUpdateRecord[]) =>
    JSON.stringify(list.map((r) => `${r.id}|${r.auditStatus}|${r.finalStatus}|${r.rejectReason || ''}`));
  const knownFingerprintRef = React.useRef<string>(buildFingerprint(records));

  React.useEffect(() => {
    const sync = () => {
      const latest = loadRecords();
      const fingerprint = buildFingerprint(latest);
      // 数据无变化（含状态流转）则跳过，避免无谓刷新与干扰筛选
      if (fingerprint === knownFingerprintRef.current) return;
      knownFingerprintRef.current = fingerprint;
      setRecords(latest);
      setFilteredData(latest);
    };
    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('settlement-application-changed', sync);
    const timer = window.setInterval(sync, 1500);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('settlement-application-changed', sync);
      window.clearInterval(timer);
    };
  }, [loadRecords, visitedViews]);

  const [filteredData, setFilteredData] = useState<StatusUpdateRecord[]>(records);
  /** 当前查看详情的记录 id（存 id 而非快照，确保状态流转后弹窗同步更新） */
  const [detailRecordId, setDetailRecordId] = useState<string | null>(null);
  /** 详情弹窗始终取「最新」的同 id 记录，避免展示打开时的旧状态快照 */
  const detailRecord = React.useMemo(
    () => (detailRecordId ? records.find((r) => r.id === detailRecordId) || null : null),
    [detailRecordId, records],
  );
  const [merchantName, setMerchantName] = useState('');
  const [channels, setChannels] = useState<string[]>(['全部']);

  /** 多选筛选联动：勾选「全部」则清空其它项；勾选具体项则移除「全部」；全部取消时回退到「全部」 */
  const handleMultiFilterChange = (current: string[], setter: (v: string[]) => void) => (next: string[]) => {
    const addedAll = next.includes('全部') && !current.includes('全部');
    if (addedAll) {
      setter(['全部']);
      return;
    }
    const picked = next.filter((v) => v !== '全部');
    setter(picked.length > 0 ? picked : ['全部']);
  };
  const [thirdPartyMerchantId, setThirdPartyMerchantId] = useState('');
  const [aggMerchantId, setAggMerchantId] = useState('');
  const [operationType, setOperationType] = useState('全部');
  const [operator, setOperator] = useState('');
  const [dateRange, setDateRange] = useState<[string, string]>(['', '']);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const channelOptions = useMemo(() => {
    const set = new Set<string>(['兴业自收单', '华夏自收单-GT']);
    records.forEach((r) => {
      if (r.channel) set.add(r.channel);
    });
    return [{ value: '全部', label: '全部' }, ...Array.from(set).map((c) => ({ value: c, label: c }))];
  }, [records]);

  const operationTypeOptions = [
    { value: '全部', label: '全部' },
    { value: '变更基础信息', label: '变更基础信息' },
    { value: '结算周期变更', label: '结算周期变更' },
    { value: '费率变更', label: '费率变更' },
    { value: '三方商户信息覆盖', label: '三方商户信息覆盖' },
    { value: '商户号变更', label: '商户号变更' },
    { value: '终止入网', label: '终止入网' },
    { value: '哆鑫宝账号变更', label: '哆鑫宝账号变更' },
    { value: '三方商户资料更新', label: '三方商户资料更新' },
    { value: '登录密码重置', label: '登录密码重置' },
    { value: '退款密码重置', label: '退款密码重置' },
    { value: '交易状态变更', label: '交易状态变更' },
    { value: '刷新经纬度', label: '刷新经纬度' },
    { value: '修改签约手机号', label: '修改签约手机号' },
    { value: '刷新签约链接', label: '刷新签约链接' },
    { value: '商户转移', label: '商户转移' },
    ];

  const handleSearch = () => {
    let result = records;
    if (merchantName.trim()) {
      const kw = merchantName.trim();
      result = result.filter((r) => (r.merchantName || '').includes(kw) || (r.operatingName || '').includes(kw));
    }
    if (!channels.includes('全部')) {
      result = result.filter((r) => channels.includes(r.channel));
    }
    if (thirdPartyMerchantId.trim()) {
      const kw = thirdPartyMerchantId.trim();
      result = result.filter((r) => (r.thirdPartyMerchantId || '').includes(kw));
    }
    if (aggMerchantId.trim()) {
      const kw = aggMerchantId.trim();
      result = result.filter((r) => (r.aggregatedMerchantId || '').includes(kw));
    }
    if (operationType !== '全部') {
      // 按「归一化后的展示标签」匹配，自动兼容旧 operationType 值
      result = result.filter((r) => {
        const display = operationTypeMap[r.operationType]?.label || r.operationType;
        return display === operationType || r.operationType === operationType;
      });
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
    setChannels(['全部']);
    setThirdPartyMerchantId('');
    setAggMerchantId('');
    setOperationType('全部');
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
        当前使用通道: r.channel || '—',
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
    // 前 7 列固定宽度 + 变更明细逐列分配宽度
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
      title: '当前使用通道',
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
      title: '录入源',
      dataIndex: 'source',
      key: 'source',
      width: 150,
      render: (text: string) => {
        if (!text) return '—';
        const isConsole = text === '管理后台';
        return (
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
              isConsole
                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                : 'bg-cyan-50 text-cyan-700 border border-cyan-200'
            }`}
          >
            {text}
          </span>
        );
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
      title: '记录时间',
      dataIndex: 'recordTime',
      key: 'recordTime',
      width: 175,
      render: (text: string) => text || '—',
    },
    {
      title: '变更明细',
      key: 'changes',
      width: 200,
      render: (_: unknown, record: StatusUpdateRecord) => {
        if (!record.changes || record.changes.length === 0) {
          return <Text type="secondary">—</Text>;
        }
        const isMerchantNoChangeRecord = record.operationType === '商户号变更' || record.operationType === '更新商户号';
        const displayCount = isMerchantNoChangeRecord
          ? record.changes.filter(c => c.field !== '驳回原因').length + 1
          : record.changes.filter(c => c.field !== '驳回原因').length;
        return (
          <Button type="link" size="small" onClick={() => setDetailRecordId(record.id)} style={{ padding: 0 }}>
            查看 {displayCount} 项变更
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      {/* 筛选区（MD3 风格，与其他页面一致） */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5">
          <Field label="商户名称">
            <input
              className={inputCls}
              placeholder="请输入"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
            />
          </Field>
          <Field label="当前使用通道">
            <MultiSelect options={channelOptions} value={channels} onChange={handleMultiFilterChange(channels, setChannels)} placeholder="选择当前使用通道（可多选）" />
          </Field>
          <Field label="三方商户号">
            <input
              className={inputCls}
              placeholder="请输入"
              value={thirdPartyMerchantId}
              onChange={(e) => setThirdPartyMerchantId(e.target.value)}
            />
          </Field>
          <Field label="聚合商户号">
            <input
              className={inputCls}
              placeholder="请输入"
              value={aggMerchantId}
              onChange={(e) => setAggMerchantId(e.target.value)}
            />
          </Field>
          <Field label="操作类型">
            <M3Select value={operationType} onChange={(v) => setOperationType((v as string) || '全部')} options={operationTypeOptions} searchable={false} />
          </Field>
          <Field label="操作人">
            <input
              className={inputCls}
              placeholder="请输入"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
            />
          </Field>
          <Field label="操作时间">
            <DateRangePicker
              startDate={dateRange[0] || undefined}
              endDate={dateRange[1] || undefined}
              onChange={(start, end) => setDateRange([start || '', end || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={handleSearch}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 查询
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="ml-auto px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <DownloadOutlined className="mr-1.5" style={{ fontSize: 14 }} /> 导出数据
          </button>
        </div>
      </div>

      <Card>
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
        onCancel={() => setDetailRecordId(null)}
        footer={null}
        width={640}
      >
        {detailRecord && (() => {
          // 变更明细仅含真实变更项，过滤掉「驳回原因」
          const rawChanges = (detailRecord.changes || []).filter(c => c.field !== '驳回原因');
          // 商户号变更时，明细列表头部插入「三方商户号」字段
          const isMerchantNoChange = detailRecord.operationType === '商户号变更' || detailRecord.operationType === '更新商户号';
          const displayChanges = isMerchantNoChange
            ? [
                { field: '三方商户号', oldValue: detailRecord.thirdPartyMerchantId || '—', newValue: detailRecord.thirdPartyMerchantId || '—' },
                ...rawChanges,
              ]
            : rawChanges;
          const isAuditRecord = detailRecord.operationType === '审核状态变更记录';
          const rejectReason =
            detailRecord.rejectReason ||
            (detailRecord.changes || []).find(c => c.field === '驳回原因')?.newValue;

          // 变更结算周期状态：auditStatus 已是业务态（待三方审核中 / 已变更 / 已驳回 / 未变更）
          const isSettlementRecord = detailRecord.operationType === '变更结算周期';
          const auditStatus = detailRecord.auditStatus || '';
          const finalStatus = detailRecord.finalStatus || '';
          const hasRejectReason = !!(
            detailRecord.rejectReason ||
            (detailRecord.changes || []).some((c) => c.field === '驳回原因')
          );
          type SettlementState = '待三方审核中' | '申请中' | '已变更' | '已驳回' | '未变更';
          let settlementState: SettlementState = '申请中';
          if (isSettlementRecord) {
            if (auditStatus === '待三方审核中') {
              settlementState = '待三方审核中';
            } else if (auditStatus === '已变更' || (auditStatus.includes('通过') && finalStatus === '终审通过')) {
              settlementState = '已变更';
            } else if (
              auditStatus === '已驳回' ||
              auditStatus.includes('驳回') ||
              finalStatus.includes('驳回') ||
              // 申请已作废 / 已撤销（重新发起时旧单自动作废）→ 视为「已驳回」
              auditStatus === '已撤销' ||
              auditStatus === '已作废' ||
              // 历史数据兼容：旧记录「未变更」但带驳回原因 → 视为「已驳回」
              (auditStatus === '未变更' && hasRejectReason)
            ) {
              settlementState = '已驳回';
            } else if (auditStatus === '未变更') {
              settlementState = '未变更';
            } else {
              settlementState = '申请中';
            }
          }
          const settlementTag: { color: string; label: SettlementState } =
            settlementState === '待三方审核中'
              ? { color: 'blue', label: '待三方审核中' }
              : settlementState === '已驳回'
              ? { color: 'red', label: '已驳回' }
              : settlementState === '未变更'
              ? { color: 'red', label: '未变更' }
              : settlementState === '已变更'
              ? { color: 'green', label: '已变更' }
              : { color: 'orange', label: '申请中' };
          return (
            <div>
              <div style={{ marginBottom: 16 }}>
                <Text strong>{detailRecord.merchantName || '—'}</Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  当前使用通道：{detailRecord.channel || '—'} ｜ 三方商户号：{detailRecord.thirdPartyMerchantId || '—'} ｜ 聚合商户号：
                  {detailRecord.aggregatedMerchantId || '—'}
                </Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  操作类型：{operationTypeMap[detailRecord.operationType]?.label || detailRecord.operationType} ｜ 操作人：
                  {detailRecord.operator || '—'} ｜ 操作时间：{detailRecord.operationTime || '—'}
                </Text>
                <br />
                {isSettlementRecord && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    审核状态：
                    <Tag color={settlementTag.color} style={{ margin: 0, fontSize: 12 }}>
                      {settlementTag.label}
                    </Tag>
                  </Text>
                )}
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
                        <div style={{ overflowWrap: 'break-word', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Text style={{ wordBreak: 'break-all' }}>{c.newValue || '空'}</Text>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          {isSettlementRecord ? (
                            // 变更结算周期：联动审核状态与终审状态展示 申请中 / 已驳回 / 已变更
                            // 若单行声明了独立状态（如易生 D1->D0 两阶段），优先按行状态展示
                            (() => {
                              const rowStatus = (c as any).status;
                              if (rowStatus === '—' || rowStatus === '无') {
                                return <span style={{ color: '#8c8c8c' }}>—</span>;
                              }
                              if (rowStatus === '已变更') {
                                return (
                                  <Tag color="green" style={{ margin: 0, fontSize: 12 }}>
                                    已变更
                                  </Tag>
                                );
                              }
                              return (
                                <Tag color={settlementTag.color} style={{ margin: 0, fontSize: 12 }}>
                                  {settlementTag.label}
                                </Tag>
                              );
                            })()
                          ) : same ? (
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
              {(isAuditRecord || settlementState === '未变更' || settlementState === '已驳回') && rejectReason && (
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

              {/* 强制申请（变更结算周期）：展示不满足的平台条件与申请原因 */}
              {detailRecord.operationType === '变更结算周期' &&
                ((detailRecord.platformBlocks && detailRecord.platformBlocks.length > 0) ||
                  detailRecord.applyReason) && (
                  <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {detailRecord.platformBlocks && detailRecord.platformBlocks.length > 0 && (
                      <div>
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>
                          不满足的平台条件：
                        </div>
                        <div
                          style={{
                            padding: '10px 14px',
                            background: '#fffbeb',
                            border: '1px solid #fde68a',
                            borderRadius: 8,
                            fontSize: 13,
                            color: '#92400e',
                            lineHeight: 1.8,
                          }}
                        >
                          <ul style={{ margin: 0, paddingLeft: 18 }}>
                            {detailRecord.platformBlocks.map((b) => (
                              <li key={b}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                    {detailRecord.applyReason && (
                      <div>
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>
                          申请原因：
                        </div>
                        <div
                          style={{
                            padding: '10px 14px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            borderRadius: 8,
                            fontSize: 13,
                            color: '#334155',
                            lineHeight: 1.6,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {detailRecord.applyReason}
                        </div>
                      </div>
                    )}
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
