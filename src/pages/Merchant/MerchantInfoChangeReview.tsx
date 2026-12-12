import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, X, Inbox, AlertCircle, CheckCircle2, Download, CheckSquare, Link2, AlertTriangle } from 'lucide-react';
import M3Select from '../../components/ui/M3Select';
import MultiSelect from '../../components/ui/MultiSelect';
import DateRangePicker from '../../components/ui/DateRangePicker';
import Pagination from '../../components/ui/Pagination';
import {
  readSettlementApplications,
  updateSettlementApplicationStatus,
  updateSettlementApplicationSign,
  updateStatusUpdateRecordAuditStatus,
  appendStatusUpdateRecord,
  readInfoChangeReviewRecords,
  updateInfoChangeReviewRecord,
  saveMerchantOverride,
  formatNow,
  INFO_CHANGE_REVIEW_EVENT,
} from '../../utils/merchantStorage';
import { buildSignUrl } from '../../data/d0SettlementRules';
import SignLinkModal from '../../components/merchant/SignLinkModal';
import { usePermission } from '../../hooks/usePermission';
import { useTagsStore } from '../../store/useTagsStore';
import { useInventoryStore } from '../../store/useInventoryStore';
import { useClearRecordsStore } from '../../utils/clearRecords';
import { getMerchantDevices, buildUnbindRecords } from '../../utils/merchantDevices';
import { MOCK_MERCHANTS } from './MerchantList';

/** 变更前后单项明细 */
export interface ChangeItem {
  field: string;
  before: string;
  after: string;
}

/** 商户资料变更审核记录 */
export type InfoChangeReviewRecord = import('../../utils/merchantStorage').InfoChangeReviewRecordItem;
export type { InfoChangeReviewRecordItem } from '../../utils/merchantStorage';

/** 自动审核类型：提交后由系统自动通过平台审核，直接进入三方终审阶段 */
const AUTO_AUDIT_TYPES = ['变更结算卡'];

/** 将自动审核类型的记录状态归一化 */
function normalizeAutoAuditRecord(record: InfoChangeReviewRecord): InfoChangeReviewRecord {
  if (!AUTO_AUDIT_TYPES.includes(record.changeType)) return record;
  const patched: InfoChangeReviewRecord = { ...record };
  if (patched.auditStatus === '待审核') {
    patched.auditStatus = '审核通过';
    patched.auditor = '系统自动审核';
    patched.auditTime = patched.submitTime;
  }
  if (!patched.finalStatus || patched.finalStatus === '—') {
    patched.finalStatus = '审核中';
  }
  return patched;
}

/**
 * 列表排序：手动提交、仍需平台人工审核的记录（auditStatus = 待审核）置顶展示，
 * 待审核记录之间按提交时间倒序（最新提交在前）；
 * 其余记录保持原有相对顺序（Array.prototype.sort 为稳定排序）。
 */
function sortReviewRecords(list: InfoChangeReviewRecord[]): InfoChangeReviewRecord[] {
  const weight = (r: InfoChangeReviewRecord) => (r.auditStatus === '待审核' ? 0 : 1);
  return [...list].sort((a, b) => {
    const wa = weight(a);
    const wb = weight(b);
    if (wa !== wb) return wa - wb;
    if (wa === 0) {
      const ta = a.submitTime || '';
      const tb = b.submitTime || '';
      if (ta !== tb) return tb.localeCompare(ta);
    }
    return 0;
  });
}

/**
 * 拉卡拉通道不支持在系统后台变更为 D0：
 * 该通道的 D0 需由通道侧开通，系统后台不受理此类申请，审核时不可通过。
 */
function isLakalaD0Blocked(record: InfoChangeReviewRecord): boolean {
  if (record.changeType !== '变更结算周期') return false;
  if (!(record.channel || '').includes('拉卡拉')) return false;
  const cycle = (record.changes || []).find((c) => c.field === '结算周期');
  return !!cycle && cycle.after === 'D0';
}

/** 演示数据 */
const MOCK_RECORDS: InfoChangeReviewRecord[] = [
  {
    id: '1',
    merchantId: '323',
    merchantName: '银盛D1测试商户B',
    operatingName: '银盛D1-B',
    aggregatedMerchantId: '9182736452918323',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000323',
    submitTime: '2026-09-21 18:49:21',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:49:21',
    auditor: '李审核',
    // 终审通过：三方已完成审核回传
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 18:51:00',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天', '未连续交易超过 30 天'],
    applyReason: '该商户为银盛渠道重点合作商户，业务上急需 D0 实时到账，特申请豁免入网时间与连续交易限制。',
    // 银盛单户提交：需商户签约
    signRequired: true,
  },
  {
    id: '2',
    merchantId: '328',
    merchantName: '国通场景-重开通免人脸',
    operatingName: '国通重开通免人脸',
    aggregatedMerchantId: '9182736453918328',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000328',
    submitTime: '2026-09-21 18:17:05',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '3',
    merchantId: '329',
    merchantName: '国通场景-重开通需人脸',
    operatingName: '国通重开通需人脸',
    aggregatedMerchantId: '9182736453918329',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000329',
    submitTime: '2026-09-21 18:15:46',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:15:46',
    auditor: '李审核',
    finalStatus: '终审驳回',
    thirdPartyUpdateTime: '2026-09-21 18:15:47',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    rejectReason: '通道侧审核未通过：该商户在国通通道的风险评级不满足开通 D0 结算周期的准入要求，请完善商户资质后重新提交。',
  },
  {
    id: '4',
    merchantId: '322',
    merchantName: '银盛D1测试商户A',
    operatingName: '银盛D1-A',
    aggregatedMerchantId: '9182736452918322',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000322',
    submitTime: '2026-09-21 18:13:37',
    submitter: '康蕊怡',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '多鑫创联App',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天'],
    applyReason: '该商户为集团重点客户，业务上急需D0实时到账，特申请豁免入网时间限制。',
    // 银盛单户提交：需商户签约
    signRequired: true,
  },
  {
    id: '7',
    merchantId: '320',
    merchantName: '国通D1测试商户C',
    operatingName: '国通D1-C',
    aggregatedMerchantId: '9182736453918320',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000320',
    submitTime: '2026-09-22 10:05:00',
    submitter: '康蕊怡',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天', '未连续交易超过 30 天'],
    applyReason: '商户为连锁品牌重点门店，需开通D0实时到账提升资金周转效率，特此申请。',
  },
  {
    id: '5',
    merchantId: '324',
    merchantName: '银盛D0测试商户A',
    operatingName: '银盛D0-A',
    aggregatedMerchantId: '9182736452918324',
    merchantNature: '企业',
    channel: '银盛',
    thirdPartyMerchantId: '800000324',
    submitTime: '2026-09-21 18:08:29',
    submitter: '康蕊怡',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核驳回',
    auditTime: '2026-09-21 18:09:00',
    auditor: '王主管',
    auditOpinion: '该商户入网时间未满 90 天，不符合D0开通要求，驳回申请。',
    // 银盛单户提交：需商户签约
    signRequired: true,
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  {
    id: '6',
    merchantId: '318',
    merchantName: '国通D1测试商户A',
    operatingName: '国通D1-A',
    aggregatedMerchantId: '9182736453918318',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000318',
    submitTime: '2026-09-21 18:08:00',
    submitter: '李审核',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 18:08:00',
    auditor: '王主管',
    finalStatus: '审核中',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
  },
  // 2.1 国通通道：平台条件不满足，已申请，平台尚未审核
  {
    id: 'force-01',
    merchantId: 'G303',
    merchantName: '武汉市江岸区四季鲜生超市',
    operatingName: '江岸四季鲜生',
    aggregatedMerchantId: '8830492716593035',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: 'GT8800000303',
    submitTime: '2026-09-26 11:20:00',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天', '未连续交易超过 30 天'],
    applyReason: '该商户为区域连锁生鲜门店，资金周转需求迫切，特申请豁免 90/30 限制开通 D0 结算。',
  },
  // 2.4 国通通道：平台已审核通过，但三方驳回（对应变更记录页 seed-d0-03 已驳回）
  {
    id: 'force-02',
    merchantId: 'G301',
    merchantName: '武汉市江汉区实惠家超市',
    operatingName: '江汉实惠家',
    aggregatedMerchantId: '8830492716593013',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: 'GT8800000301',
    submitTime: '2026-09-20 09:40:00',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-09-20 10:05:00',
    auditor: '王主管',
    auditOpinion: '该商户虽不满足 90/30 条件，但为战略客户，平台同意豁免开通。',
    finalStatus: '终审驳回',
    thirdPartyUpdateTime: '2026-09-20 10:30:00',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天', '未连续交易超过 30 天'],
    applyReason: '国通渠道重点战略商户，申请豁免 90/30 限制开通 D0。',
    rejectReason: '三方通道审核驳回：该商户近 30 日交易波动异常，暂不符合 D0 开通条件',
  },
  // 2.5 国通通道：平台已驳回（对应变更记录页 seed-d0-04 已驳回）
  {
    id: 'force-03',
    merchantId: 'G302',
    merchantName: '长沙市岳麓区悦享生活馆',
    operatingName: '岳麓悦享',
    aggregatedMerchantId: '8840593817693024',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: 'GT8800000302',
    submitTime: '2026-09-18 16:10:00',
    submitter: '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核驳回',
    auditTime: '2026-09-18 16:35:00',
    auditor: '王主管',
    auditOpinion: '该商户不满足 90/30 开通条件，且经营类目风险较高，平台驳回申请。',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '结算周期', before: 'D1', after: 'D0' },
    ],
    applyKind: 'force',
    platformBlocks: ['未达到入网时间大于 90 天', '未连续交易超过 30 天'],
    applyReason: '国通渠道商户，申请豁免限制开通 D0。',
  },
  // 变更结算卡：平台自动审核通过，直接进入三方终审
  {
    id: 'card-01',
    merchantId: '330',
    merchantName: '测试结算卡变更商户',
    operatingName: '结算卡测试',
    aggregatedMerchantId: '9182736452918330',
    merchantNature: '企业',
    channel: '拉卡拉',
    thirdPartyMerchantId: '800000330',
    submitTime: '2026-09-21 17:00:00',
    submitter: '系统管理员',
    changeType: '变更结算卡',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-09-21 17:05:00',
    auditor: '系统自动审核',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-09-21 17:12:00',
    changes: [
      { field: '结算卡号', before: '6222 **** **** 1234', after: '6222 **** **** 5678' },
      { field: '开户行', before: '中国工商银行北京分行', after: '中国建设银行上海分行' },
    ],
    applyKind: 'force',
  },
];

/** 按变更类型构造的演示数据：报名活动 / 变更交易状态 / 清除商户 */
const MOCK_DEMO_RECORDS: InfoChangeReviewRecord[] = [
  // 变更报名活动：同一商户连续变更两次，均已审核通过
  {
    id: 'activity-01',
    merchantId: '931',
    merchantName: '杭州余杭区鲜果优选便利店',
    operatingName: '鲜果优选',
    aggregatedMerchantId: '8392017564839931',
    merchantNature: '个人',
    channel: '易生',
    thirdPartyMerchantId: '800000931',
    submitTime: '2026-11-18 09:35:12',
    submitter: '商户',
    changeType: '变更报名活动',
    activityBefore: '—',
    activityAfter: '兴业银行北京分行',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-11-18 10:12:30',
    auditor: '李审核',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-11-18 10:15:00',
    changes: [{ field: '报名活动', before: '—', after: '兴业银行北京分行' }],
  },
  {
    id: 'activity-02',
    merchantId: '931',
    merchantName: '杭州余杭区鲜果优选便利店',
    operatingName: '鲜果优选',
    aggregatedMerchantId: '8392017564839931',
    merchantNature: '个人',
    channel: '易生',
    thirdPartyMerchantId: '800000931',
    submitTime: '2026-12-02 15:20:41',
    submitter: '商户',
    changeType: '变更报名活动',
    activityBefore: '兴业银行北京分行',
    activityAfter: '工商银行上海分行',
    source: '哆鑫宝App',
    auditStatus: '审核通过',
    auditTime: '2026-12-02 16:05:18',
    auditor: '王主管',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-12-02 16:08:00',
    changes: [{ field: '报名活动', before: '兴业银行北京分行', after: '工商银行上海分行' }],
  },
  // 变更交易状态：开启→关停 两条（一条审核通过、一条待审核）
  {
    id: 'trade-01',
    merchantId: '932',
    merchantName: '成都市武侯区老地方串串香',
    operatingName: '老地方串串香',
    aggregatedMerchantId: '8392017564839932',
    merchantNature: '企业',
    channel: '拉卡拉',
    thirdPartyMerchantId: '800000932',
    submitTime: '2026-11-25 11:20:00',
    submitter: '商户',
    changeType: '关停交易',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-11-25 14:30:00',
    auditor: '李审核',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '—',
    applyReason: '门店装修暂停营业，申请关停交易。',
    changes: [{ field: '交易状态', before: '开启', after: '关停' }],
  },
  {
    id: 'trade-02',
    merchantId: '933',
    merchantName: '武汉市江汉区实惠家超市',
    operatingName: '江汉实惠家',
    aggregatedMerchantId: '8392017564839933',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000933',
    submitTime: '2026-12-03 09:15:00',
    submitter: '商户',
    changeType: '关停交易',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    applyReason: '配合监管部门检查，申请暂停交易。',
    changes: [{ field: '交易状态', before: '开启', after: '关停' }],
  },
  // 变更交易状态：关停→开启 两条（一条审核通过、一条待审核）
  {
    id: 'trade-03',
    merchantId: '934',
    merchantName: '广州市天河区酷爽茶饮店',
    operatingName: '酷爽茶饮',
    aggregatedMerchantId: '8392017564839934',
    merchantNature: '个人',
    channel: '银盛',
    thirdPartyMerchantId: '800000934',
    submitTime: '2026-11-28 16:40:00',
    submitter: '商户',
    changeType: '关停交易',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-11-28 17:10:00',
    auditor: '王主管',
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '—',
    applyReason: '商户已完成整改，申请恢复交易。',
    changes: [{ field: '交易状态', before: '关停', after: '开启' }],
  },
  {
    id: 'trade-04',
    merchantId: '935',
    merchantName: '上海市静安区魔都精酿啤酒行',
    operatingName: '魔都精酿',
    aggregatedMerchantId: '8392017564839935',
    merchantNature: '个人',
    channel: '18费率通道',
    thirdPartyMerchantId: '800000935',
    submitTime: '2026-12-04 10:25:00',
    submitter: '商户',
    changeType: '关停交易',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    applyReason: '资料补充完成，申请恢复交易。',
    changes: [{ field: '交易状态', before: '关停', after: '开启' }],
  },
  // 清除商户：审核驳回
  {
    id: 'clear-01',
    merchantId: '936',
    merchantName: '深圳市南山区多鑫便民服务站',
    operatingName: '多鑫便民服务',
    aggregatedMerchantId: '8392017564839936',
    merchantNature: '企业',
    channel: '拉卡拉',
    thirdPartyMerchantId: '800000936',
    submitTime: '2026-12-01 13:45:00',
    submitter: '系统管理员',
    changeType: '清除商户',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核驳回',
    auditTime: '2026-12-01 15:20:00',
    auditor: '王主管',
    auditOpinion: '该商户尚有未结清交易款项，暂驳回清除申请，请结清后重新提交。',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    clearType: '商户主动申请',
    clearReason: '商户停止经营，申请清除商户资料。',
    deviceBinding: '已绑定（2 台，审核通过后自动解绑）',
    changes: [],
  },
];

/** 「变更基础信息」演示数据：模拟商户基本信息变更提交成功后生成的审核记录 */
const MOCK_BASIC_INFO_CHANGE_RECORDS: InfoChangeReviewRecord[] = [
  {
    id: 'basic-01',
    merchantId: '901',
    merchantName: '商户信息变更易生',
    operatingName: '商户信息变更易生经营部',
    aggregatedMerchantId: '8392017564839901',
    merchantNature: '个人',
    channel: '易生',
    thirdPartyMerchantId: '800000901',
    submitTime: '2026-10-22 15:12:30',
    submitter: '系统管理员',
    changeType: '变更基础信息',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-10-22 15:12:30',
    auditor: '系统自动审核',
    // 三方终审驳回：驳回原因展示三方审核结果
    finalStatus: '终审驳回',
    thirdPartyUpdateTime: '2026-10-22 15:13:02',
    changes: [
      { field: '经营名称', before: '商户信息变更易生经营部', after: '易生变更测试经营部' },
      { field: '法人手机号', before: '13900000901', after: '13800000901' },
    ],
    rejectReason: '三方通道审核驳回：法人身份证人像面识别不清晰，无法完成身份核验，请重新上传清晰的证件照片后再次提交变更。',
  },
  {
    id: 'basic-02',
    merchantId: '318',
    merchantName: '国通D1测试商户A',
    operatingName: '国通D1-A',
    aggregatedMerchantId: '9182736453918318',
    merchantNature: '企业',
    channel: '国通',
    thirdPartyMerchantId: '800000318',
    submitTime: '2026-10-22 16:05:11',
    submitter: '系统管理员',
    changeType: '变更基础信息',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-10-22 16:05:11',
    auditor: '系统自动审核',
    // 三方审核中：可通过「查看审核状态」拉取最新结果
    finalStatus: '审核中',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '经营类型', before: '个体户', after: '企业' },
      { field: '实际经营地址', before: '北京市朝阳区望京街道某大厦101室', after: '北京市朝阳区望京街道某大厦2201室' },
    ],
  },
  {
    id: 'basic-03',
    merchantId: '903',
    merchantName: '小微商户信息变更',
    operatingName: '小微商户信息变更经营部',
    aggregatedMerchantId: '9182736452918903',
    merchantNature: '个人',
    channel: '银盛',
    thirdPartyMerchantId: '800000903',
    submitTime: '2026-10-22 14:20:08',
    submitter: '系统管理员',
    changeType: '变更基础信息',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    auditStatus: '审核通过',
    auditTime: '2026-10-22 14:20:08',
    auditor: '系统自动审核',
    // 三方终审通过：变更已生效
    finalStatus: '终审通过',
    thirdPartyUpdateTime: '2026-10-22 14:22:41',
    changes: [
      { field: '联系邮箱', before: 'test@test.com', after: 'yinsheng_change@example.com' },
      { field: '经营名称', before: '小微商户信息变更经营部', after: '银盛变更测试经营部' },
    ],
  },
  {
    id: 'basic-04',
    merchantId: '905',
    merchantName: '小微商户信息变更',
    operatingName: '小微商户信息变更经营部',
    aggregatedMerchantId: '9182736451918905',
    merchantNature: '个人',
    channel: '拉卡拉',
    thirdPartyMerchantId: '800000905',
    submitTime: '2026-10-23 09:30:26',
    submitter: '系统管理员',
    changeType: '变更基础信息',
    activityBefore: '—',
    activityAfter: '—',
    source: '管理后台',
    // 平台待审核：审核通过后再流转三方终审
    auditStatus: '待审核',
    auditTime: '—',
    finalStatus: '—',
    thirdPartyUpdateTime: '—',
    changes: [
      { field: '法人手机号', before: '13700000905', after: '13600000905' },
      { field: '法人身份证人像面照片', before: '原图片', after: '已更换新图片' },
    ],
  },
];

const auditStatusOptions = [
  { value: '全部', label: '全部' },
  { value: '待审核', label: '待审核' },
  { value: '审核通过', label: '审核通过' },
  { value: '审核驳回', label: '审核驳回' },
];

const finalStatusOptions = [
  { value: '全部', label: '全部' },
  { value: '待签约', label: '待签约' },
  { value: '终审通过', label: '终审通过' },
  { value: '审核中', label: '审核中' },
  { value: '终审驳回', label: '终审驳回' },
];

const sourceOptions = [
  { value: '全部', label: '全部' },
  { value: '管理后台', label: '管理后台' },
  { value: '哆鑫宝App', label: '哆鑫宝App' },
  { value: '多鑫创联App', label: '多鑫创联App' },
];

const channelOptions = [
  { value: '全部', label: '全部' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '易生', label: '易生' },
  { value: '国通', label: '国通' },
  { value: '银盛', label: '银盛' },
  { value: '18费率通道', label: '18费率通道' },
];

const changeTypeOptions = [
  { value: '全部', label: '全部' },
  { value: '变更结算周期', label: '变更结算周期' },
  { value: '变更报名活动', label: '变更报名活动' },
  { value: '变更结算卡', label: '变更结算卡' },
  { value: '变更基础信息', label: '变更基础信息' },
  { value: '关停交易', label: '变更交易状态' },
  { value: '清除商户', label: '清除商户' },
];

const activityOptions = [
  { value: '全部', label: '全部' },
  { value: '兴业银行手续费补贴活动', label: '兴业银行手续费补贴活动' },
  { value: '—', label: '无' },
];

const changeTypeColorMap: Record<string, { bg: string; text: string; border: string }> = {
  变更结算周期: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  变更报名活动: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  变更结算卡: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  变更基础信息: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  关停交易: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  清除商户: { bg: 'bg-fuchsia-50', text: 'text-fuchsia-700', border: 'border-fuchsia-200' },
};

/** 变更类型展示文案：与筛选选项保持一致 */
const changeTypeLabel = (type: string) => (type === '关停交易' ? '变更交易状态' : type);

/** MD3 风格输入框 */
const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 outline-none shadow-2xs transition-all placeholder:text-slate-400 hover:border-primary-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20';

/** MD3 风格字段容器 */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">{label}：</label>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

/** 变更明细表格：变更详情弹窗与变更审核弹窗共用 */
function ChangeDetailTable({ record }: { record: InfoChangeReviewRecord }) {
  const changes = record.changes || [];
  if (changes.length === 0) {
    return <div className="text-slate-400 text-xs">暂无变更明细</div>;
  }
  const statusLabel =
    record.auditStatus === '审核通过'
      ? '已变更'
      : record.auditStatus === '审核驳回'
        ? '已驳回'
        : '申请中';
  const statusCls =
    record.auditStatus === '审核通过'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : record.auditStatus === '审核驳回'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-blue-50 text-blue-700 border-blue-200';
  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden">
      <div className="grid grid-cols-[140px_1fr_1fr_88px] bg-slate-50 text-xs font-semibold text-slate-500">
        <div className="px-3 py-2.5">字段</div>
        <div className="px-3 py-2.5">变更前</div>
        <div className="px-3 py-2.5">变更后</div>
        <div className="px-3 py-2.5 text-center">状态</div>
      </div>
      {changes.map((c, i) => (
        <div
          key={i}
          className={`grid grid-cols-[140px_1fr_1fr_88px] text-xs border-t border-slate-100 ${i % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}`}
        >
          <div className="px-3 py-2.5 font-semibold text-slate-800">{c.field}</div>
          <div className="px-3 py-2.5 text-slate-500 break-words">{c.before || '空'}</div>
          <div className="px-3 py-2.5 text-slate-800 break-words">{c.after || '空'}</div>
          <div className="px-3 py-2.5 flex justify-center">
            <span className={`inline-flex px-2 py-0.5 rounded-md border text-xs font-semibold ${statusCls}`}>
              {statusLabel}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** 审核/终审状态标签 */
function StatusTag({ value }: { value: string }) {
  const map: Record<string, string> = {
    审核通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    待审核: 'bg-amber-50 text-amber-700 border-amber-200',
    审核驳回: 'bg-rose-50 text-rose-700 border-rose-200',
    已通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    已驳回: 'bg-rose-50 text-rose-700 border-rose-200',
    待终审: 'bg-blue-50 text-blue-700 border-blue-200',
    终审通过: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    审核中: 'bg-blue-50 text-blue-700 border-blue-200',
    终审驳回: 'bg-rose-50 text-rose-700 border-rose-200',
    待人脸识别: 'bg-amber-50 text-amber-700 border-amber-200',
    人脸识别通过: 'bg-teal-50 text-teal-700 border-teal-200',
    待提交通道: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    待签约: 'bg-amber-50 text-amber-700 border-amber-200',
    签约成功: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  if (!value || value === '—') return <span className="text-slate-400">—</span>;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
        map[value] || 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      {value}
    </span>
  );
}

/** 将「结算周期变更申请」转换为审核记录 */
function applicationToRecord(app: ReturnType<typeof readSettlementApplications>[number]): InfoChangeReviewRecord {
  // 申请提交后进入平台待审核；平台审核通过后才流转到三方终审
  // 说明：银盛通道「平台已审核通过 → 手动撤销」的场景，终审状态为「终审驳回」，
  //但平台审核本身是通过的，因此审核状态仍展示「审核通过」。
  const auditStatus =
    app.status === '已通过' || app.signStatus === '已撤销'
      ? '审核通过'
      : app.status === '已驳回'
        ? '审核驳回'
        : '待审核';
  return {
    id: `app-${app.id}`,
    merchantId: app.merchantId || '',
    merchantName: app.merchantName || '',
    operatingName: app.operatingName || '',
    aggregatedMerchantId: app.aggregatedMerchantId || app.merchantId || '',
    merchantNature: app.merchantNature || '',
    channel: app.channel || '',
    thirdPartyMerchantId: app.thirdPartyMerchantId || '',
    submitTime: app.applyTime,
    submitter: app.submitter || '系统管理员',
    changeType: '变更结算周期',
    activityBefore: '—',
    activityAfter: '—',
    source: app.source || '管理后台',
    auditStatus,
    // 仅「审核通过 / 审核驳回」才展示审核时间；待审核为 —
    auditTime: auditStatus === '待审核' ? '—' : app.applyTime,
    // 平台审核人 / 审核意见
    auditor: app.auditor,
    auditOpinion: app.auditOpinion,
    // 终审状态来自申请存储（审核通过后才流转至三方）
    finalStatus: app.finalStatus || '—',
    thirdPartyUpdateTime: app.thirdPartyUpdateTime || '—',
    changes: [{ field: '结算周期', before: app.fromType, after: app.toType }],
    rejectReason: app.rejectReason,
    applyKind: app.applyKind,
    platformBlocks: app.platformBlocks,
    applyReason: app.applyReason,
    // 是否需商户签约后生效（银盛通道单户提交；批量提交不带该标记）
    signRequired: app.signRequired,
    // 银盛通道：签约链接与签约状态
    signUrl: app.signUrl,
    signStatus: app.signStatus,
  };
}

/**
 * 读取「需平台人工审核」的结算周期变更申请（强制申请）。
 * 已作废的旧单（重新发起时被自动作废）不再展示，避免出现无效的待审核记录。
 */
function readForceApplicationRecords(): InfoChangeReviewRecord[] {
  return readSettlementApplications()
    .filter((a) => a.applyKind === 'force' && a.status !== '已撤销' && a.status !== '已作废')
    .map(applicationToRecord)
    .map(normalizeAutoAuditRecord);
}

export default function MerchantInfoChangeReview() {
  // 「审核」按钮单独配置权限（btn:audit:change:audit）
  const { hasButton } = usePermission();
  const canAudit = hasButton('btn:audit:change:audit');

  // 本表仅展示「不满足 90/30 条件但仍在平台内申请开通」的强制申请记录
  const [records, setRecords] = useState<InfoChangeReviewRecord[]>(() =>
    sortReviewRecords([
      // 商户基本信息变更提交成功后写入的「变更基础信息」记录
      ...readInfoChangeReviewRecords(),
      ...MOCK_BASIC_INFO_CHANGE_RECORDS,
      ...readForceApplicationRecords(),
      ...MOCK_RECORDS.filter((r) => r.applyKind === 'force').map(normalizeAutoAuditRecord),
      ...MOCK_DEMO_RECORDS,
    ]),
  );

  // 筛选条件
  const [merchantName, setMerchantName] = useState('');
  const [operatingName, setOperatingName] = useState('');
  const [aggregatedMerchantId, setAggregatedMerchantId] = useState('');
  const [thirdPartyMerchantId, setThirdPartyMerchantId] = useState('');
  const [auditStatus, setAuditStatus] = useState('全部');
  const [finalStatus, setFinalStatus] = useState('全部');
  const [source, setSource] = useState('全部');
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
  const [changeType, setChangeType] = useState('全部');
  const [activityAfter, setActivityAfter] = useState('全部');
  const [updateRange, setUpdateRange] = useState<[string, string]>(['', '']);
  const [submitRange, setSubmitRange] = useState<[string, string]>(['', '']);

  const [filteredData, setFilteredData] = useState<InfoChangeReviewRecord[]>(records);

  /** 已生效的筛选条件（点击「查询」后生效），供外部数据同步时判断新记录是否需要展示 */
  const appliedFiltersRef = React.useRef({
    merchantName: '',
    operatingName: '',
    aggregatedMerchantId: '',
    thirdPartyMerchantId: '',
    auditStatus: '全部',
    finalStatus: '全部',
    source: '全部',
    channel: ['全部'] as string[],
    changeType: '全部',
    activityAfter: '全部',
    updateRange: ['', ''] as [string, string],
    submitRange: ['', ''] as [string, string],
  });

  /** 按指定筛选条件过滤记录（供「查询」按钮与外部数据同步复用） */
  const filterRecords = (
    list: InfoChangeReviewRecord[],
    f: typeof appliedFiltersRef.current,
  ): InfoChangeReviewRecord[] => {
    let result = list;
    if (f.merchantName.trim()) result = result.filter((r) => r.merchantName.includes(f.merchantName.trim()));
    if (f.operatingName.trim()) result = result.filter((r) => r.operatingName.includes(f.operatingName.trim()));
    if (f.aggregatedMerchantId.trim()) result = result.filter((r) => r.aggregatedMerchantId.includes(f.aggregatedMerchantId.trim()));
    if (f.thirdPartyMerchantId.trim()) result = result.filter((r) => r.thirdPartyMerchantId.includes(f.thirdPartyMerchantId.trim()));
    if (f.auditStatus !== '全部') result = result.filter((r) => r.auditStatus === f.auditStatus);
    if (f.finalStatus !== '全部') result = result.filter((r) => r.finalStatus === f.finalStatus);
    if (f.source !== '全部') result = result.filter((r) => r.source === f.source);
    if (!f.channel.includes('全部')) result = result.filter((r) => f.channel.includes(r.channel));
    if (f.changeType !== '全部') result = result.filter((r) => r.changeType === f.changeType);
    if (f.activityAfter !== '全部') result = result.filter((r) => r.activityAfter === f.activityAfter);
    if (f.updateRange[0] && f.updateRange[1]) {
      result = result.filter((r) => r.thirdPartyUpdateTime >= `${f.updateRange[0]} 00:00:00` && r.thirdPartyUpdateTime <= `${f.updateRange[1]} 23:59:59`);
    }
    if (f.submitRange[0] && f.submitRange[1]) {
      result = result.filter((r) => r.submitTime >= `${f.submitRange[0]} 00:00:00` && r.submitTime <= `${f.submitRange[1]} 23:59:59`);
    }
    return result;
  };

  // 页面被 KeepAlive 缓存时不会重新挂载，因此需要主动同步外部写入的新申请。
  // 通过「标签页切换（zustand visitedViews）+ 窗口聚焦 + 页面可见性 + 自定义事件 + 定时兜底」
  // 多路触发，确保无论从哪个入口提交后回到本页都能看到最新数据。
  const visitedViews = useTagsStore((s) => s.visitedViews);
  /** 记录已合并过的申请 id，避免重复合并 / 覆盖用户筛选 */
  const syncedAppIdsRef = React.useRef<Set<string>>(new Set());

  useEffect(() => {
    /**
     * 合并外部写入的记录：
     * - 新增记录置顶，并按当前筛选条件决定是否展示
     * - 已有记录合并最新字段（如撤销后的终审状态、驳回原因、签约状态等）
     */
    const mergeExternal = (externals: InfoChangeReviewRecord[]) => {
      if (externals.length === 0) return;
      const map = new Map(externals.map((r) => [r.id, r]));
      externals.forEach((r) => syncedAppIdsRef.current.add(r.id));
      /** 已有记录：合并外部最新字段（保留页面内已生成的签约链接 / 人脸链接） */
      const patchExisting = (prev: InfoChangeReviewRecord[]) =>
        prev.map((r) => {
          const ext = map.get(r.id);
          if (!ext) return r;
          return {
            ...r,
            ...ext,
            signUrl: ext.signUrl ?? r.signUrl,
            faceLink: ext.faceLink ?? r.faceLink,
          };
        });
      /** 外部新增的记录 */
      const newOnes = (prev: InfoChangeReviewRecord[]) => {
        const existIds = new Set(prev.map((r) => r.id));
        return externals.filter((r) => !existIds.has(r.id));
      };
      /** 判断列表是否发生变化（避免无谓渲染） */
      const isChanged = (prev: InfoChangeReviewRecord[], next: InfoChangeReviewRecord[]) =>
        prev.length !== next.length ||
        prev.some((r, i) => {
          const n = next[i];
          return (
            !n ||
            r.id !== n.id ||
            r.auditStatus !== n.auditStatus ||
            r.finalStatus !== n.finalStatus ||
            r.signStatus !== n.signStatus ||
            r.signUrl !== n.signUrl ||
            r.auditTime !== n.auditTime ||
            r.thirdPartyUpdateTime !== n.thirdPartyUpdateTime ||
            r.rejectReason !== n.rejectReason
          );
        });
      setRecords((prev) => {
        // 待审核（需人工审核）的记录置顶
        const next = sortReviewRecords([...newOnes(prev), ...patchExisting(prev)]);
        return isChanged(prev, next) ? next : prev;
      });
      // 同步展示列表：新记录需命中当前筛选条件才展示，已有记录更新最新状态
      setFilteredData((prev) => {
        const visibleNew = filterRecords(newOnes(prev), appliedFiltersRef.current);
        const next = sortReviewRecords([...visibleNew, ...patchExisting(prev)]);
        return isChanged(prev, next) ? next : prev;
      });
    };
    const sync = () => {
      // 商户基本信息变更提交成功后写入的「变更基础信息」记录
      mergeExternal(readInfoChangeReviewRecords());
      mergeExternal(readForceApplicationRecords());
    };
    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('settlement-application-changed', sync);
    window.addEventListener(INFO_CHANGE_REVIEW_EVENT, sync);
    // 定时兜底（每 1.5s），覆盖 KeepAlive 缓存下其它触发均未命中的极端情况
    const timer = window.setInterval(sync, 1500);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('settlement-application-changed', sync);
      window.removeEventListener(INFO_CHANGE_REVIEW_EVENT, sync);
      window.clearInterval(timer);
    };
    // visitedViews 变化（切换标签页）时重新同步
  }, [visitedViews]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 弹窗
  const [detailRecord, setDetailRecord] = useState<InfoChangeReviewRecord | null>(null);
  const [statusRecord, setStatusRecord] = useState<InfoChangeReviewRecord | null>(null);
  const [rejectRecord, setRejectRecord] = useState<InfoChangeReviewRecord | null>(null);
  /** 查看审核状态：模拟从三方拉取到的最新状态结果 */
  const [fetchedStatus, setFetchedStatus] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  /** 「查看审核状态」模拟查询的累计次数（用于按次数推进结果） */
  const [statusQueryCount, setStatusQueryCount] = useState(0);

  // 平台审核弹窗
  const [auditRecord, setAuditRecord] = useState<InfoChangeReviewRecord | null>(null);
  /** 审核意见（驳回时必填） */
  const [auditOpinion, setAuditOpinion] = useState('');
  const [opinionError, setOpinionError] = useState(false);

  // 国通人脸识别链接弹窗
  const [faceRecord, setFaceRecord] = useState<InfoChangeReviewRecord | null>(null);
  const [faceCopied, setFaceCopied] = useState(false);
  /**
   * 人脸识别查询状态：
   * - idle：尚未查询
   * - notfound：查询不到商户人脸识别信息
   * - failed：人脸识别不通过
   * - passed：人脸识别通过
   */
  const [faceQuery, setFaceQuery] = useState<'idle' | 'notfound' | 'failed' | 'passed'>('idle');
  /** 模拟查询推进次数 */
  const [faceQueryStep, setFaceQueryStep] = useState(0);

  const handleSearch = () => {
    const filters = {
      merchantName,
      operatingName,
      aggregatedMerchantId,
      thirdPartyMerchantId,
      auditStatus,
      finalStatus,
      source,
      channel: channels,
      changeType,
      activityAfter,
      updateRange,
      submitRange,
    };
    appliedFiltersRef.current = filters;
    setFilteredData(sortReviewRecords(filterRecords(records, filters)));
    setCurrentPage(1);
  };

  const handleReset = () => {
    setMerchantName('');
    setOperatingName('');
    setAggregatedMerchantId('');
    setThirdPartyMerchantId('');
    setAuditStatus('全部');
    setFinalStatus('全部');
    setSource('全部');
    setChannels(['全部']);
    setChangeType('全部');
    setActivityAfter('全部');
    setUpdateRange(['', '']);
    setSubmitRange(['', '']);
    appliedFiltersRef.current = {
      merchantName: '',
      operatingName: '',
      aggregatedMerchantId: '',
      thirdPartyMerchantId: '',
      auditStatus: '全部',
      finalStatus: '全部',
      source: '全部',
      channel: ['全部'] as string[],
      changeType: '全部',
      activityAfter: '全部',
      updateRange: ['', ''],
      submitRange: ['', ''],
    };
    setFilteredData(sortReviewRecords(filterRecords(records, appliedFiltersRef.current)));
    setSelectedIds(new Set());
    setCurrentPage(1);
  };

  // 分页（勾选仅当前页有效）
  const pagedData = useMemo(
    () => filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredData, currentPage, pageSize],
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const allCurrentSelected = pagedData.length > 0 && pagedData.every((r) => selectedIds.has(r.id));
  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleSelectAllCurrent = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCurrentSelected) pagedData.forEach((r) => next.delete(r.id));
      else pagedData.forEach((r) => next.add(r.id));
      return next;
    });

  /** 打开「查看审核状态」弹窗，并模拟从三方拉取最新终审状态 */
  /**
   * 打开「审核状态」弹窗时自动向通道查询一次：
   * 第 1、2 次查询返回「审核中」，第 3 次返回「终审通过」（按打开弹窗的累计次数推进）。
   */
  const handleOpenStatus = (record: InfoChangeReviewRecord) => {
    setStatusRecord(record);
    setFetchedStatus(null);
    setCheckingStatus(true);
    window.setTimeout(() => {
      const next = statusQueryCount + 1;
      setStatusQueryCount(next);
      setFetchedStatus(next >= 3 ? '终审通过' : '审核中');
      setCheckingStatus(false);
    }, 1000);
  };

  /** 将拉取到的最新终审状态更新到列表 */
  const handleApplyStatus = () => {
    if (!statusRecord || !fetchedStatus) return;
    setRecords((prev) =>
      prev.map((r) =>
        r.id === statusRecord.id
          ? {
              ...r,
              finalStatus: fetchedStatus,
              thirdPartyUpdateTime: fetchedStatus === '终审通过' || fetchedStatus === '终审驳回' ? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') : '—',
            }
          : r,
      ),
    );
    setFilteredData((prev) =>
      prev.map((r) =>
        r.id === statusRecord.id
          ? {
              ...r,
              finalStatus: fetchedStatus,
              thirdPartyUpdateTime: fetchedStatus === '终审通过' || fetchedStatus === '终审驳回' ? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') : '—',
            }
          : r,
      ),
    );
    // 同步写回申请存储（终审状态），使「商户资料变更记录」页可联动展示
    if (statusRecord.id.startsWith('app-')) {
      updateSettlementApplicationStatus(statusRecord.id.slice(4), {
        finalStatus: fetchedStatus,
        status: fetchedStatus === '终审驳回' ? '已驳回' : '已通过',
      });
    }
    // 终审结果联动「商户资料变更记录」表：终审通过→已变更；终审驳回→已驳回+驳回理由
    if (statusRecord.id.startsWith('app-')) {
      const appId = statusRecord.id.slice(4);
      if (fetchedStatus === '终审通过') {
        updateStatusUpdateRecordAuditStatus({ appId, merchantId: statusRecord.merchantId, auditStatus: '已变更' });
      } else if (fetchedStatus === '终审驳回') {
        updateStatusUpdateRecordAuditStatus({
          appId,
          merchantId: statusRecord.merchantId,
          auditStatus: '已驳回',
          rejectReason: statusRecord.auditOpinion || '三方审核驳回',
        });
      }
    }
    // 广播事件，通知「商户资料变更记录」表刷新
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
    setStatusRecord(null);
    setFetchedStatus(null);
  };

  /** 记录 id → 申请 id（申请记录的 id 形如 `app-<appId>`） */
  const toAppId = (recordId: string) => (recordId.startsWith('app-') ? recordId.slice(4) : '');

  /** 打开审核弹窗 */
  const handleOpenAudit = (record: InfoChangeReviewRecord) => {
    setAuditRecord(record);
    setAuditOpinion('');
    setOpinionError(false);
  };

  /** 对单条记录执行平台审核结果（含申请存储 / 变更记录表联动），单笔与批量审核共用 */
  const applyAuditRecord = (record: InfoChangeReviewRecord, pass: boolean, opinion: string, now: string) => {
    // 关停交易：平台审核通过后即时生效（无三方终审），实际关停商户交易并写入变更记录表
    if (record.changeType === '关停交易') {
      const patch = (r: InfoChangeReviewRecord): InfoChangeReviewRecord =>
        r.id === record.id
          ? {
              ...r,
              auditStatus: pass ? '审核通过' : '审核驳回',
              auditTime: now,
              auditor: '当前审核人',
              auditOpinion: pass ? undefined : opinion,
              finalStatus: pass ? '终审通过' : '—',
              thirdPartyUpdateTime: '—',
            }
          : r;
      setRecords((prev) => sortReviewRecords(prev.map(patch)));
      setFilteredData((prev) => sortReviewRecords(prev.map(patch)));
      // 审核结果写回审核记录存储，避免定时同步把页面内状态覆盖回「待审核」
      updateInfoChangeReviewRecord(record.id, {
        auditStatus: pass ? '审核通过' : '审核驳回',
        auditTime: now,
        auditor: '当前审核人',
        auditOpinion: pass ? undefined : opinion,
        finalStatus: pass ? '终审通过' : '—',
      });
      if (pass) {
        // 实际完成关停交易：持久化商户状态 + 通知商户列表即时更新
        saveMerchantOverride({ id: record.merchantId, transactionStatus: '关停' });
        window.dispatchEvent(new CustomEvent('close-transaction-approved', { detail: [record.merchantId] }));
        // 同步写入「商户资料变更记录表」
        appendStatusUpdateRecord({
          id: 'SR-' + Date.now() + '-' + record.id,
          merchantId: record.merchantId,
          merchantName: record.merchantName,
          operatingName: record.operatingName,
          merchantNature: record.merchantNature,
          thirdPartyMerchantId: record.thirdPartyMerchantId,
          aggregatedMerchantId: record.aggregatedMerchantId,
          channel: record.channel,
          source: record.source || '管理后台',
          operationType: '交易状态变更' as const,
          optType: '交易状态变更',
          operator: '当前审核人',
          operationTime: now,
          recordTime: now,
          auditStatus: '已执行',
          changes: [{ field: '交易状态', oldValue: '开启', newValue: '关停' }],
        });
      }
      // 广播事件，通知「商户资料变更记录」页同步最新数据
      window.dispatchEvent(new CustomEvent('settlement-application-changed'));
      return;
    }

    // 清除商户：平台审核通过后即时生效（无三方终审），商户状态置为已清除并同步进「清除商户表」
    if (record.changeType === '清除商户') {
      const patch = (r: InfoChangeReviewRecord): InfoChangeReviewRecord =>
        r.id === record.id
          ? {
              ...r,
              auditStatus: pass ? '审核通过' : '审核驳回',
              auditTime: now,
              auditor: '当前审核人',
              auditOpinion: pass ? undefined : opinion,
              finalStatus: pass ? '终审通过' : '—',
              thirdPartyUpdateTime: '—',
            }
          : r;
      setRecords((prev) => sortReviewRecords(prev.map(patch)));
      setFilteredData((prev) => sortReviewRecords(prev.map(patch)));
      // 审核结果写回审核记录存储，避免定时同步把页面内状态覆盖回「待审核」
      updateInfoChangeReviewRecord(record.id, {
        auditStatus: pass ? '审核通过' : '审核驳回',
        auditTime: now,
        auditor: '当前审核人',
        auditOpinion: pass ? undefined : opinion,
        finalStatus: pass ? '终审通过' : '—',
      });
      if (pass) {
        // 审核通过后自动解绑设备：每台设备逐台写一条解绑记录
        const merchant = MOCK_MERCHANTS.find((m) => m.id === record.merchantId) || null;
        const devices = getMerchantDevices(merchant);
        const unbindRecords = buildUnbindRecords({
          merchantName: record.merchantName || merchant?.merchantName || '—',
          merchantNo: record.aggregatedMerchantId || merchant?.aggregatedMerchantId || '—',
          devices,
          operator: '当前审核人',
          remark: '商户清除审核通过，设备解绑',
        });
        if (unbindRecords.length) useInventoryStore.getState().addBindRecords(unbindRecords);
        // 实际完成清除：商户状态置为已清除（仅商户状态，不动交易状态与微信推送）+ 通知商户列表即时更新
        saveMerchantOverride({ id: record.merchantId, merchantStatus: '已清除' });
        window.dispatchEvent(new CustomEvent('clear-merchant-approved', { detail: [record.merchantId] }));
        // 同步进「清除商户表」：以审核记录 id 关联生成固定记录 id，防止重复写入
        const store = useClearRecordsStore.getState();
        const clearId = 'CLR-' + record.id;
        if (!store.addedRecords.some((r) => r.id === clearId)) {
          store.appendClearRecords([
            {
              id: clearId,
              merchantId: record.merchantId,
              createTime: record.createTime || record.submitTime,
              merchantName: record.merchantName,
              operatingName: record.operatingName,
              aggregatedMerchantId: record.aggregatedMerchantId,
              auditStatus: '审核通过',
              merchantAuditStatus: record.merchantAuditStatus || '—',
              channel: record.channel,
              merchantNature: record.merchantNature,
              settlementType: record.settlementType || '—',
              thirdPartyMerchantId: record.thirdPartyMerchantId || '—',
              operator: record.submitter || '—',
              operatorAccount: record.operatorAccount || '—',
              clearType: record.clearType || '其他',
              clearReason: record.clearReason || record.applyReason || '—',
              source: record.source || '管理后台',
              auditPerson: '当前审核人',
              auditTime: now,
              clearTime: now,
              deviceBinding: record.deviceBinding || '未绑定',
              serviceFeeRefund: record.serviceFeeRefund || '已退还',
              serviceFeeRefundTime: record.serviceFeeRefundTime || '—',
              orgStructure: record.orgStructure || '—',
              salesmanName: record.salesmanName || '—',
            },
          ]);
        }
        // 同步写入「商户资料变更记录表」
        appendStatusUpdateRecord({
          id: 'SR-' + Date.now() + '-' + record.id,
          merchantId: record.merchantId,
          merchantName: record.merchantName,
          operatingName: record.operatingName,
          merchantNature: record.merchantNature,
          thirdPartyMerchantId: record.thirdPartyMerchantId,
          aggregatedMerchantId: record.aggregatedMerchantId,
          channel: record.channel,
          source: record.source || '管理后台',
          operationType: '清除商户',
          optType: '清除商户',
          operator: '当前审核人',
          operationTime: now,
          recordTime: now,
          auditStatus: '已执行',
          changes: [{ field: '商户状态', oldValue: '正常', newValue: '已清除' }],
        });
      }
      // 广播事件，通知「商户资料变更记录」页同步最新数据
      window.dispatchEvent(new CustomEvent('settlement-application-changed'));
      return;
    }

    // 国通通道：审核通过后先生成人脸识别链接，待商户识别通过后再由提交人再次申请提交通道
    const isGuotong = record.channel === '国通';
    // 是否需商户签约：按申请上的签约标记判定（银盛单户提交带标记 → 待签约；
    // 银盛批量提交不带标记 → 与其他通道一致，流转三方终审）
    const needSign = record.signRequired === true;
    const faceLink = isGuotong
      ? `https://face.example.com/verify?serial=GT-FACE-${Math.random().toString(36).slice(2, 10).toUpperCase()}&merchant=${record.merchantId}`
      : undefined;
    const patch = (r: InfoChangeReviewRecord): InfoChangeReviewRecord =>
      r.id === record.id
        ? {
            ...r,
            auditStatus: pass ? '审核通过' : '审核驳回',
            auditTime: now,
            auditor: '当前审核人',
            auditOpinion: pass ? undefined : opinion,
            // 国通：通过后进入「待人脸识别」；需签约（银盛单户）：通过后进入「待签约」；其他：通过后直接流转至三方终审
            finalStatus: pass ? (isGuotong ? '待人脸识别' : needSign ? '待签约' : '审核中') : '—',
            faceLink,
            faceVerified: false,
            thirdPartyUpdateTime: '—',
          }
        : r;
    setRecords((prev) => sortReviewRecords(prev.map(patch)));
    setFilteredData((prev) => sortReviewRecords(prev.map(patch)));
    // 同步写回申请存储，使「商户资料变更记录」页可联动展示
    const appId = toAppId(record.id);
    updateSettlementApplicationStatus(appId, {
      status: pass ? '已通过' : '已驳回',
      finalStatus: pass ? (isGuotong ? '待人脸识别' : needSign ? '待签约' : '审核中') : '—',
      auditor: '当前审核人',
      auditOpinion: pass ? undefined : opinion,
      // 需签约的申请（银盛单户）：待商户签约
      ...(needSign ? { signRequired: true, signStatus: '待签约' } : {}),
    });
    // 平台审核通过 → 写入「商户资料变更记录表」，状态「待三方审核中」；
    // 平台审核驳回 → 写入记录表，状态「已驳回」并附驳回理由。
    // 后续三方终审结果（终审通过/驳回）再更新该条记录状态。
    const settlementChange = record.changes.find((c) => c.field === '结算周期');
    const isYiShengD1ToD0 =
      pass &&
      !!settlementChange &&
      (record.channel || '').includes('易生') &&
      settlementChange.before === 'D1' &&
      settlementChange.after === 'D0';

    const baseStatusRecord = {
      merchantId: record.merchantId,
      merchantName: record.merchantName,
      operatingName: record.operatingName,
      merchantNature: record.merchantNature,
      thirdPartyMerchantId: record.thirdPartyMerchantId,
      aggregatedMerchantId: record.aggregatedMerchantId,
      channel: record.channel,
      source: record.source || '管理后台',
      operationType: '变更结算周期' as const,
      optType: '变更结算周期',
      operator: record.submitter || '系统管理员',
      operationTime: now,
      recordTime: now,
    };

    if (needSign && pass) {
      // 需签约的申请（银盛单户）：平台审核通过后先进入「待签约」，
      // 待商户签约成功时再写入「商户资料变更记录表」（状态「已变更」）。
    } else if (isYiShengD1ToD0) {
      // 易生通道 D1→D0：合并为一条记录，变更明细仅一项：结算周期 D1 → D0
      appendStatusUpdateRecord({
        ...baseStatusRecord,
        id: 'SR-' + Date.now() + '-' + record.id,
        appId,
        auditStatus: '待三方审核中',
        changes: [{ field: '结算周期', oldValue: 'D1', newValue: 'D0' }],
      });
    } else {
      appendStatusUpdateRecord({
        ...baseStatusRecord,
        id: 'SR-' + Date.now() + '-' + record.id,
        appId,
        auditStatus: pass ? '待三方审核中' : '已驳回',
        rejectReason: pass ? undefined : opinion,
        changes: record.changes.map((c) => ({
          field: c.field,
          oldValue: (c.before as string) || '—',
          newValue: (c.after as string) || '—',
        })),
      });
    }
    // 广播事件，通知（KeepAlive 缓存的）商户资料变更记录页同步最新数据
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
  };

  /** 提交审核结果：通过后流转至三方终审；驳回则申请直接终止 */
  const handleSubmitAudit = (pass: boolean) => {
    if (!auditRecord) return;
    // 审核驳回时，审核意见至少 5 个字
    if (!pass && auditOpinion.trim().length < 5) {
      setOpinionError(true);
      return;
    }
    // 拉卡拉通道不支持在系统后台变更为 D0：该类申请不可通过审核（按钮已置灰，此处兜底拦截）
    if (pass && isLakalaD0Blocked(auditRecord)) {
      return;
    }
    const now = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    applyAuditRecord(auditRecord, pass, auditOpinion.trim(), now);
    setAuditRecord(null);
    setAuditOpinion('');
    setOpinionError(false);
  };

  /** 国通：商户人脸识别通过 */
  const handleFaceVerified = (record: InfoChangeReviewRecord) => {
    const patch = (r: InfoChangeReviewRecord): InfoChangeReviewRecord =>
      r.id === record.id ? { ...r, faceVerified: true, finalStatus: '待提交通道' } : r;
    setRecords((prev) => prev.map(patch));
    setFilteredData((prev) => prev.map(patch));
    updateSettlementApplicationStatus(toAppId(record.id), { finalStatus: '待提交通道' });
  };

  /** 国通：打开人脸识别链接弹窗（重置查询态） */
  /** 银盛：当前打开签约链接弹窗的记录 */
  const [signRecord, setSignRecord] = useState<InfoChangeReviewRecord | null>(null);
  /** 银盛：当前签约链接 */
  const [signUrl, setSignUrl] = useState('');

  /** 银盛：打开签约链接弹窗（无链接时自动生成） */
  const handleOpenSign = (record: InfoChangeReviewRecord) => {
    setSignRecord(record);
    if (record.signUrl) {
      setSignUrl(record.signUrl);
      return;
    }
    const { url } = buildSignUrl(record.merchantId);
    updateSettlementApplicationSign(toAppId(record.id), { signUrl: url, signStatus: '待签约' });
    setSignUrl(url);
  };

  /** 银盛：重新获取签约链接 */
  const handleRefreshSign = () => {
    if (!signRecord) return;
    const { url } = buildSignUrl(signRecord.merchantId);
    updateSettlementApplicationSign(toAppId(signRecord.id), { signUrl: url, signStatus: '待签约' });
    setSignUrl(url);
    const patchSign = (r: InfoChangeReviewRecord) =>
      r.id === signRecord.id ? { ...r, signUrl: url, signStatus: '待签约' } : r;
    setRecords((prev) => prev.map(patchSign));
    setFilteredData((prev) => prev.map(patchSign));
  };

  /** 银盛：商户签约成功 → 终审状态「审核通过」，并写入商户资料变更记录（状态「已变更」） */
  const handleSignSuccess = () => {
    if (!signRecord) return;
    const appId = toAppId(signRecord.id);
    const now = formatNow();
    updateSettlementApplicationSign(appId, {
      status: '已通过',
      // 商户签约成功后，终审状态置为「审核通过」
      finalStatus: '审核通过',
      signStatus: '已签约',
      signTime: now,
      // 三方更新时间：银盛签约成功时间
      thirdPartyUpdateTime: now,
    });
    const patchSign = (r: InfoChangeReviewRecord) =>
      r.id === signRecord.id
        ? {
            ...r,
            auditStatus: '审核通过',
            finalStatus: '审核通过',
            signStatus: '已签约',
            signUrl: signUrl || r.signUrl,
            // 三方更新时间：银盛签约成功时间
            thirdPartyUpdateTime: now,
          }
        : r;
    setRecords((prev) => sortReviewRecords(prev.map(patchSign)));
    setFilteredData((prev) => sortReviewRecords(prev.map(patchSign)));
    // 写入「商户资料变更记录表」：状态「已变更」（记录页按现有映射显示「已变更」）
    appendStatusUpdateRecord({
      id: 'SR-' + Date.now() + '-' + signRecord.id,
      appId,
      merchantId: signRecord.merchantId,
      merchantName: signRecord.merchantName,
      operatingName: signRecord.operatingName,
      merchantNature: signRecord.merchantNature,
      thirdPartyMerchantId: signRecord.thirdPartyMerchantId,
      aggregatedMerchantId: signRecord.aggregatedMerchantId,
      channel: signRecord.channel,
      source: signRecord.source || '管理后台',
      operationType: '变更结算周期',
      optType: '变更结算周期',
      operator: signRecord.submitter || '系统管理员',
      operationTime: now,
      recordTime: now,
      auditStatus: '已变更',
      finalStatus: '终审通过',
      signStatus: '已签约',
      signUrl: signUrl || signRecord.signUrl,
      changes: signRecord.changes.map((c) => ({
        field: c.field,
        oldValue: (c.before as string) || '—',
        newValue: (c.after as string) || '—',
      })),
    });
    setSignRecord(null);
    // 广播事件，通知（KeepAlive 缓存的）商户资料变更记录页同步最新数据
    window.dispatchEvent(new CustomEvent('settlement-application-changed'));
  };

  /** 银盛：商户签约失败（终审状态保持不变，可重新获取链接重签） */
  const handleSignFail = () => {
    if (!signRecord) return;
    updateSettlementApplicationSign(toAppId(signRecord.id), { signStatus: '签约失败' });
    const patchSign = (r: InfoChangeReviewRecord) =>
      r.id === signRecord.id ? { ...r, signStatus: '签约失败' } : r;
    setRecords((prev) => sortReviewRecords(prev.map(patchSign)));
    setFilteredData((prev) => sortReviewRecords(prev.map(patchSign)));
  };

  const handleOpenFace = (record: InfoChangeReviewRecord) => {
    setFaceRecord(record);
    setFaceCopied(false);
    // 已通过识别的记录直接展示通过态
    setFaceQuery(record.faceVerified ? 'passed' : 'idle');
    setFaceQueryStep(record.faceVerified ? 3 : 0);
  };

  /**
   * 国通：查询人脸识别结果（模拟）
   * 依次推进：查询不到 → 识别不通过 → （刷新链接后）识别通过
   */
  const handleQueryFace = () => {
    if (!faceRecord) return;
    const next = faceQueryStep + 1;
    setFaceQueryStep(next);
    if (next === 1) {
      setFaceQuery('notfound');
    } else if (next === 2) {
      setFaceQuery('failed');
    } else {
      setFaceQuery('passed');
      handleFaceVerified(faceRecord);
      setFaceRecord((prev) => (prev ? { ...prev, faceVerified: true, finalStatus: '待提交通道' } : prev));
    }
  };

  /** 国通：刷新人脸识别链接（重置识别结果与查询进度） */
  const handleRefreshFace = () => {
    if (!faceRecord) return;
    const serial = `GT-FACE-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    const link = `https://face.example.com/verify?serial=${serial}&merchant=${faceRecord.merchantId}`;
    setFaceRecord({ ...faceRecord, faceLink: link, faceVerified: false });
    setFaceQuery('idle');
    setFaceQueryStep(0);
    setFaceCopied(false);
  };

  /** 国通：人脸识别通过后，再次点击申请 → 提交通道方审核 */
  const handleSubmitToChannel = (record: InfoChangeReviewRecord) => {
    const patch = (r: InfoChangeReviewRecord): InfoChangeReviewRecord =>
      r.id === record.id ? { ...r, finalStatus: '审核中' } : r;
    setRecords((prev) => prev.map(patch));
    setFilteredData((prev) => prev.map(patch));
    updateSettlementApplicationStatus(toAppId(record.id), { finalStatus: '审核中' });
  };

  /** 根据变更类型取「变更前 / 变更后」两列的展示值 */
  const getBeforeAfter = (r: InfoChangeReviewRecord): [string, string] => {
    const dash: [string, string] = ['—', '—'];
    const findChange = (field: string) => r.changes?.find((c) => c.field === field);
    if (r.changeType === '变更结算周期') {
      const c = findChange('结算周期');
      return c ? [c.before, c.after] : dash;
    }
    if (r.changeType === '变更结算卡') {
      const c = findChange('开户行');
      return c ? [c.before, c.after] : dash;
    }
    if (r.changeType === '清除商户') {
      return ['正常', '已清除'];
    }
    if (r.changeType === '关停交易') {
      const c = findChange('交易状态');
      return c ? [c.before, c.after] : ['开启', '关停'];
    }
    if (r.changeType === '变更报名活动') {
      const c = findChange('报名活动');
      return c ? [c.before, c.after] : [r.activityBefore || '—', r.activityAfter || '—'];
    }
    return dash;
  };

  const columns: { key: string; title: string; width?: number; align?: string }[] = [
    { key: 'merchantId', title: '商户ID', width: 80 },
    { key: 'merchantName', title: '商户名称', width: 200 },
    { key: 'operatingName', title: '经营名称', width: 160 },
    { key: 'aggregatedMerchantId', title: '聚合商户号', width: 170 },
    { key: 'merchantNature', title: '商户性质', width: 90 },
    { key: 'channel', title: '当前使用通道', width: 100 },
    { key: 'thirdPartyMerchantId', title: '三方商户号', width: 130 },
    { key: 'submitTime', title: '提交时间', width: 160 },
    { key: 'changeType', title: '变更类型', width: 150 },
    { key: 'activityBefore', title: '变更前', width: 160 },
    { key: 'activityAfter', title: '变更后', width: 160 },
    { key: 'source', title: '操作源', width: 100 },
    { key: 'submitter', title: '提交人', width: 110 },
    { key: 'auditStatus', title: '审核状态', width: 110 },
    { key: 'auditTime', title: '审核时间', width: 160 },
    { key: 'auditor', title: '审核人', width: 100 },
    { key: 'finalStatus', title: '终审状态', width: 110 },
    { key: 'thirdPartyUpdateTime', title: '三方更新时间', width: 160 },
  ];

  return (
    <div className="space-y-4">
      {/* 筛选区 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-2.5">
          <Field label="商户名称">
            <input className={inputCls} placeholder="请输入" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} />
          </Field>
          <Field label="经营名称">
            <input className={inputCls} placeholder="请输入" value={operatingName} onChange={(e) => setOperatingName(e.target.value)} />
          </Field>
          <Field label="聚合商户号">
            <input className={inputCls} placeholder="请输入" value={aggregatedMerchantId} onChange={(e) => setAggregatedMerchantId(e.target.value)} />
          </Field>
          <Field label="三方商户号">
            <input className={inputCls} placeholder="请输入" value={thirdPartyMerchantId} onChange={(e) => setThirdPartyMerchantId(e.target.value)} />
          </Field>

          <Field label="审核状态">
            <M3Select value={auditStatus} onChange={(v) => setAuditStatus(v as string)} options={auditStatusOptions} searchable={false} />
          </Field>
          <Field label="终审状态">
            <M3Select value={finalStatus} onChange={(v) => setFinalStatus(v as string)} options={finalStatusOptions} searchable={false} />
          </Field>
          <Field label="操作源">
            <M3Select value={source} onChange={(v) => setSource(v as string)} options={sourceOptions} searchable={false} />
          </Field>
          <Field label="当前使用通道">
            <MultiSelect options={channelOptions} value={channels} onChange={handleMultiFilterChange(channels, setChannels)} placeholder="选择当前使用通道（可多选）" />
          </Field>

          <Field label="变更类型">
            <M3Select value={changeType} onChange={(v) => setChangeType(v as string)} options={changeTypeOptions} searchable={false} />
          </Field>
          <Field label="变更后银行活动">
            <M3Select value={activityAfter} onChange={(v) => setActivityAfter(v as string)} options={activityOptions} searchable={false} />
          </Field>
          <Field label="更新时间">
            <DateRangePicker
              startDate={updateRange[0] || undefined}
              endDate={updateRange[1] || undefined}
              onChange={(s, e) => setUpdateRange([s || '', e || ''])}
              placeholder="请选择开始日期 - 请选择结束日期"
            />
          </Field>
          <div className="flex items-center gap-1.5 min-w-0">
            <label className="text-xs font-semibold text-slate-700 w-20 shrink-0 text-right">提交时间：</label>
            <div className="flex-1 min-w-0">
              <DateRangePicker
                startDate={submitRange[0] || undefined}
                endDate={submitRange[1] || undefined}
                onChange={(s, e) => setSubmitRange([s || '', e || ''])}
                placeholder="请选择开始日期 - 请选择结束日期"
              />
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={handleSearch}
            className="px-6 py-2.5 bg-primary-500 hover:bg-primary-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold flex items-center shadow-xs transition-all cursor-pointer"
          >
            <Search size={14} className="mr-1.5" /> 查询
          </button>
          <button
            onClick={handleReset}
            className="px-5 py-2.5 border border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-700 rounded-xl text-xs font-semibold flex items-center transition-all cursor-pointer"
          >
            <RotateCcw size={14} className="mr-1.5" /> 重置
          </button>
        </div>
      </div>

      {/* 表格 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
        {/* 工具栏：导出 / 批量审核 */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center shadow-xs cursor-pointer">
            <Download size={14} className="mr-1.5" /> 导出
          </button>
          <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-primary-500 hover:bg-primary-600 active:scale-[0.98] transition-all flex items-center shadow-xs cursor-pointer">
            <CheckSquare size={14} className="mr-1.5" /> 批量审核
          </button>
        </div>

        {/* 已选提示 */}
        <div className="flex items-center gap-3 mx-4 my-3 px-4 py-2.5 bg-primary-50/70 border border-primary-100 rounded-xl">
          <span className="text-xs font-semibold text-primary-700">已选择 {selectedIds.size} 项</span>
          {selectedIds.size > 0 && (
            <button
              onClick={() => setSelectedIds(new Set())}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 flex items-center transition-colors cursor-pointer"
            >
              <X size={12} className="mr-0.5" /> 清空
            </button>
          )}
        </div>

        <div className="overflow-auto mx-4 mb-4 rounded-xl border border-slate-200">
          <table className="w-full text-xs">
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="w-12 px-3 py-3 text-center font-semibold border-b border-slate-200">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-primary-500 cursor-pointer"
                    checked={allCurrentSelected}
                    onChange={toggleSelectAllCurrent}
                  />
                </th>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    style={c.width ? { minWidth: c.width } : undefined}
                    className="px-3 py-3 text-left font-semibold whitespace-nowrap border-b border-slate-200"
                  >
                    {c.title}
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold whitespace-nowrap border-b border-slate-200">操作</th>
              </tr>
            </thead>
            <tbody>
              {pagedData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="py-16">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Inbox size={40} className="mb-2 opacity-60" />
                      <span className="text-xs font-medium">暂无数据</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedData.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0 hover:bg-primary-50/30 transition-colors">
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-primary-500 cursor-pointer"
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                      />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.merchantId}</td>
                    <td className="px-3 py-3 text-slate-800 font-medium whitespace-nowrap" title={r.merchantName}>
                      <div className="max-w-[200px] truncate">{r.merchantName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap" title={r.operatingName}>
                      <div className="max-w-[160px] truncate">{r.operatingName}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">{r.aggregatedMerchantId}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.merchantNature}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                        {r.channel}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-600 font-mono whitespace-nowrap tabular-nums">{r.thirdPartyMerchantId}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.submitTime}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {(() => {
                        const style = changeTypeColorMap[r.changeType] || {
                          bg: 'bg-slate-50',
                          text: 'text-slate-700',
                          border: 'border-slate-200',
                        };
                        return (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md ${style.bg} ${style.text} border ${style.border} text-xs font-semibold`}>
                            {changeTypeLabel(r.changeType)}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{getBeforeAfter(r)[0]}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{getBeforeAfter(r)[1]}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.source}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.submitter}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusTag value={r.auditStatus} />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.auditTime}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{r.auditor || '—'}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusTag value={r.finalStatus} />
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap tabular-nums">{r.thirdPartyUpdateTime}</td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-3">
                        {/* 详情：始终展示 */}
                        <button
                          onClick={() => setDetailRecord(r)}
                          className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                        >
                          详情
                        </button>
                        {/* 平台待审核：显示审核按钮（需具备「审核」按钮权限） */}
                        {r.auditStatus === '待审核' && canAudit && (
                          <button
                            onClick={() => handleOpenAudit(r)}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            审核
                          </button>
                        )}
                        {/* 国通：审核通过后生成人脸链接 → 商户识别 → 提交通道 */}
                        {/* 「查看人脸识别链接」需重点提醒：高亮+脉冲动效 */}
                        {r.finalStatus === '待人脸识别' && (
                          <button
                            onClick={() => handleOpenFace(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-700 border border-amber-300 font-semibold hover:bg-amber-200 animate-pulse transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <AlertCircle size={13} /> 查看人脸识别链接
                          </button>
                        )}
                        {/* 银盛：平台审核通过后进入「待签约」→ 获取签约链接 */}
                        {r.finalStatus === '待签约' && (
                          <button
                            onClick={() => handleOpenSign(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-700 border border-amber-300 font-semibold hover:bg-amber-200 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Link2 size={13} /> 获取签约链接
                          </button>
                        )}
                        {r.finalStatus === '待提交通道' && (
                          <>
                            <button
                              onClick={() => handleOpenFace(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 border border-emerald-300 font-semibold hover:bg-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 size={13} /> 查看人脸识别链接
                            </button>
                            <button
                              onClick={() => handleSubmitToChannel(r)}
                              className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                            >
                              申请
                            </button>
                          </>
                        )}
                        {/* 平台审核通过 + 三方审核中：查看审核状态 */}
                        {r.auditStatus === '审核通过' && r.finalStatus === '审核中' && (
                          <button
                            onClick={() => handleOpenStatus(r)}
                            className="text-primary-600 hover:text-primary-800 font-semibold transition-colors cursor-pointer"
                          >
                            查看审核状态
                          </button>
                        )}
                        {/* 终审驳回：查看驳回原因 */}
                        {r.finalStatus === '终审驳回' && (
                          <button
                            onClick={() => setRejectRecord(r)}
                            className="text-rose-600 hover:text-rose-800 font-semibold transition-colors cursor-pointer"
                          >
                            查看驳回原因
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={filteredData.length}
          pageSize={pageSize}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      {/* 银盛：签约链接弹窗 */}
      <SignLinkModal
        open={!!signRecord}
        onClose={() => setSignRecord(null)}
        merchantName={signRecord?.merchantName}
        signUrl={signUrl || signRecord?.signUrl}
        signStatus={signRecord?.signStatus}
        detailText={
          signRecord && signRecord.changes.length > 0
            ? `${signRecord.changes[0].field}：${signRecord.changes[0].before || '—'} → ${signRecord.changes[0].after || '—'}`
            : undefined
        }
        onRefresh={handleRefreshSign}
        onSignSuccess={handleSignSuccess}
        onSignFail={handleSignFail}
      />

      {/* 详情弹窗：变更前 / 变更后信息 */}
      {detailRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[720px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">变更详情</h3>
              <button
                onClick={() => setDetailRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{detailRecord.merchantName}</span></div>
                <div><span className="text-slate-400">当前使用通道：</span><span className="text-slate-800 font-semibold">{detailRecord.channel}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{detailRecord.changeType}</span></div>
              </div>

              {/* 变更明细：表格形式，与商户资料变更记录页一致 */}
              <ChangeDetailTable record={detailRecord} />

              {/* 拉卡拉通道不支持在系统后台变更为 D0：说明该申请的通道限制 */}
              {isLakalaD0Blocked(detailRecord) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 leading-relaxed flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>拉卡拉通道不支持在系统后台变更为 D0 结算，该申请不可审核通过，请引导商户通过通道侧开通 D0。</span>
                </div>
              )}

              {/* 强制申请：展示不满足的平台条件与申请原因 */}
              {detailRecord.applyKind === 'force' && (
                <div className="space-y-3">
                  <div className="text-xs">
                    <div className="text-slate-400 mb-1.5">不满足的平台条件：</div>
                    <ul className="list-disc list-inside text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 space-y-1">
                      {(detailRecord.platformBlocks || []).length === 0 ? (
                        <li>—</li>
                      ) : (
                        detailRecord.platformBlocks!.map((b) => <li key={b}>{b}</li>)
                      )}
                    </ul>
                  </div>
                  <div className="text-xs">
                    <div className="text-slate-400 mb-1.5">申请原因：</div>
                    <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                      {detailRecord.applyReason || '—'}
                    </div>
                  </div>
                </div>
              )}

              {/* 关停交易：展示申请关停原因 */}
              {detailRecord.changeType === '关停交易' && (
                <div className="text-xs">
                  <div className="text-slate-400 mb-1.5">申请关停原因：</div>
                  <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                    {detailRecord.applyReason || '—'}
                  </div>
                </div>
              )}

              {/* 清除商户：展示申请清除原因 */}
              {detailRecord.changeType === '清除商户' && (
                <div className="text-xs">
                  <div className="text-slate-400 mb-1.5">申请清除原因：</div>
                  <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                    {detailRecord.clearReason || detailRecord.applyReason || '—'}
                  </div>
                </div>
              )}

              {/* 平台审核驳回：展示驳回原因 */}
              {detailRecord.auditStatus === '审核驳回' && (
                <div className="text-xs">
                  <div className="text-slate-400 mb-1.5">审核驳回原因：</div>
                  <div className="text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                    {detailRecord.auditOpinion || '—'}
                  </div>
                </div>
              )}
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setDetailRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 查看审核状态弹窗 */}
      {statusRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[520px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">审核状态</h3>
              <button
                onClick={() => { setStatusRecord(null); setFetchedStatus(null); }}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4 text-left">
              <div className="text-xs space-y-2">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{statusRecord.merchantName}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{statusRecord.changeType}</span></div>
                {(() => {
                  const cycle = statusRecord.changes.find((c) => c.field === '结算周期');
                  if (!cycle) return null;
                  return (
                    <div>
                      <span className="text-slate-400">结算周期变更：</span>
                      <span className="text-slate-800 font-semibold">
                        {cycle.before} <span className="text-slate-400 font-normal mx-0.5">→</span> {cycle.after}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {checkingStatus ? (
                <div className="text-sm text-blue-600 flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  正在向通道查询最新审核状态…
                </div>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-xs">最新审核状态：</span>
                    {fetchedStatus && <StatusTag value={fetchedStatus} />}
                  </div>
                  <div className="text-xs text-slate-400">查询时间：{new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')}</div>
                </div>
              )}
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={handleApplyStatus}
                disabled={checkingStatus || !fetchedStatus}
                className="px-6 py-2.5 rounded-full bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold shadow-md shadow-primary-500/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 查看驳回原因弹窗 */}
      {rejectRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[520px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">驳回原因</h3>
              <button
                onClick={() => setRejectRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4">
              <div className="text-xs space-y-2">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{rejectRecord.merchantName}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{rejectRecord.changeType}</span></div>
                <div><span className="text-slate-400">三方更新时间：</span><span className="text-slate-800 font-semibold tabular-nums">{rejectRecord.thirdPartyUpdateTime}</span></div>
                <div><span className="text-slate-400">三方审核结果：</span><span className="text-rose-600 font-semibold">{rejectRecord.finalStatus || '终审驳回'}</span></div>
              </div>
              <div className="text-xs text-slate-400">三方审核结果说明：</div>
              <div className="rounded-xl p-4 bg-rose-50 border border-rose-200 text-sm text-rose-700 leading-relaxed">
                {rejectRecord.rejectReason || '暂无驳回原因'}
              </div>
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setRejectRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 平台审核弹窗 */}
      {auditRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[640px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">变更审核</h3>
              <button
                onClick={() => setAuditRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{auditRecord.merchantName}</span></div>
                <div><span className="text-slate-400">当前使用通道：</span><span className="text-slate-800 font-semibold">{auditRecord.channel}</span></div>
                <div><span className="text-slate-400">变更类型：</span><span className="text-slate-800 font-semibold">{changeTypeLabel(auditRecord.changeType)}</span></div>
                <div><span className="text-slate-400">提交人：</span><span className="text-slate-800 font-semibold">{auditRecord.submitter}</span></div>
                <div><span className="text-slate-400">提交时间：</span><span className="text-slate-800 font-semibold tabular-nums">{auditRecord.submitTime}</span></div>
                <div><span className="text-slate-400">操作源：</span><span className="text-slate-800 font-semibold">{auditRecord.source}</span></div>
              </div>

              {/* 变更前后对照：表格形式，与变更详情弹窗一致 */}
              <ChangeDetailTable record={auditRecord} />

              {/* 拉卡拉通道不支持在系统后台变更为 D0：该类申请不可通过审核 */}
              {isLakalaD0Blocked(auditRecord) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 leading-relaxed flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>拉卡拉通道不支持在系统后台变更为 D0 结算，该申请不可审核通过，请引导商户通过通道侧开通 D0。</span>
                </div>
              )}

              {/* 强制申请信息 */}
              {auditRecord.applyKind === 'force' && (
                <div className="space-y-3">
                  <div className="text-xs">
                    <div className="text-slate-400 mb-1.5">不满足的平台条件：</div>
                    <ul className="list-disc list-inside text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 space-y-1">
                      {(auditRecord.platformBlocks || []).length === 0 ? (
                        <li>—</li>
                      ) : (
                        auditRecord.platformBlocks!.map((b) => <li key={b}>{b}</li>)
                      )}
                    </ul>
                  </div>
                  <div className="text-xs">
                    <div className="text-slate-400 mb-1.5">申请原因：</div>
                    <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                      {auditRecord.applyReason || '—'}
                    </div>
                  </div>
                </div>
              )}

              {/* 关停交易：审核弹窗展示申请关停原因 */}
              {auditRecord.changeType === '关停交易' && (
                <div className="text-xs">
                  <div className="text-slate-400 mb-1.5">申请关停原因：</div>
                  <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                    {auditRecord.applyReason || '—'}
                  </div>
                </div>
              )}

              {/* 清除商户：审核弹窗展示申请清除原因 */}
              {auditRecord.changeType === '清除商户' && (
                <div className="text-xs">
                  <div className="text-slate-400 mb-1.5">申请清除原因：</div>
                  <div className="text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed whitespace-pre-wrap">
                    {auditRecord.clearReason || auditRecord.applyReason || '—'}
                  </div>
                </div>
              )}

              {/* 审核意见 */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  审核意见 <span className="text-slate-400 font-normal text-xs">（审核驳回时必填，至少 5 个字）</span>
                </label>
                <textarea
                  value={auditOpinion}
                  onChange={(e) => { setAuditOpinion(e.target.value); if (e.target.value.trim().length >= 5) setOpinionError(false); }}
                  rows={3}
                  placeholder="请填写审核意见（至少 5 个字）"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm outline-none transition-all resize-none ${
                    opinionError
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                      : 'border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
                  }`}
                />
                {opinionError && <div className="mt-1 text-xs text-rose-500">审核驳回时，审核意见至少填写 5 个字</div>}
              </div>
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => setAuditRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => handleSubmitAudit(false)}
                className="px-6 py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold shadow-md shadow-rose-500/25 transition-all active:scale-[0.97] cursor-pointer"
              >
                审核驳回
              </button>
              <button
                onClick={() => handleSubmitAudit(true)}
                disabled={isLakalaD0Blocked(auditRecord)}
                className="px-6 py-2.5 rounded-full bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold shadow-md shadow-primary-500/25 transition-all active:scale-[0.97] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-primary-500"
              >
                审核通过
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 国通人脸识别链接弹窗 */}
      {faceRecord && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[28px] shadow-2xl w-[560px] max-w-full border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">人脸识别链接</h3>
              <button
                onClick={() => setFaceRecord(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="px-7 py-6 space-y-4">
              <div className="text-xs space-y-2">
                <div><span className="text-slate-400">商户名称：</span><span className="text-slate-800 font-semibold">{faceRecord.merchantName}</span></div>
                <div><span className="text-slate-400">当前使用通道：</span><span className="text-slate-800 font-semibold">{faceRecord.channel}</span></div>
              </div>

              <div className="text-xs text-slate-500">
                平台审核已通过。请将下方链接发送给商户完成人脸识别；识别通过后，再次点击「申请」即可向通道方提交。
              </div>

              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={faceRecord.faceLink || ''}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-700 bg-white outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition"
                />
                <button
                  onClick={async () => {
                    if (!faceRecord.faceLink) return;
                    try {
                      await navigator.clipboard.writeText(faceRecord.faceLink);
                    } catch {
                      const ta = document.createElement('textarea');
                      ta.value = faceRecord.faceLink;
                      ta.style.position = 'fixed';
                      ta.style.opacity = '0';
                      document.body.appendChild(ta);
                      ta.select();
                      document.execCommand('copy');
                      document.body.removeChild(ta);
                    }
                    setFaceCopied(true);
                    setTimeout(() => setFaceCopied(false), 2000);
                  }}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    faceCopied ? 'bg-emerald-600 text-white' : 'bg-primary-500 hover:bg-primary-600 text-white'
                  }`}
                >
                  {faceCopied ? '已复制' : '复制链接'}
                </button>
                <button
                  onClick={handleRefreshFace}
                  className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                >
                  刷新链接
                </button>
              </div>

              {/* 识别结果查询 */}
              {faceQuery !== 'passed' && (
                <div className="space-y-2">
                  <button
                    onClick={handleQueryFace}
                    className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-700 hover:bg-slate-800 text-white transition-all active:scale-[0.98] cursor-pointer"
                  >
                    查询人脸识别结果
                  </button>
                  {faceQuery === 'notfound' && (
                    <div className="text-xs text-amber-600">
                      查询不到商户人脸识别信息，请确认商户已进行操作。
                    </div>
                  )}
                  {faceQuery === 'failed' && (
                    <div className="text-xs text-rose-600">
                      人脸识别不通过，请刷新链接后重新人脸识别。
                    </div>
                  )}
                </div>
              )}
              {faceQuery === 'passed' && (
                <div className="rounded-xl px-4 py-3 bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
                  人脸识别通过，请在 24 小时内申请。
                </div>
              )}
            </div>
            <div className="px-7 py-5 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => setFaceRecord(null)}
                className="px-6 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-all cursor-pointer"
              >
                关闭
              </button>
              <button
                onClick={() => {
                  handleSubmitToChannel(faceRecord);
                  setFaceRecord(null);
                }}
                disabled={faceQuery !== 'passed'}
                className="px-6 py-2.5 rounded-full bg-primary-500 hover:bg-primary-600 text-white text-sm font-semibold shadow-md shadow-primary-500/25 transition-all active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                申请
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
