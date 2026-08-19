import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, Download, UploadCloud, RefreshCw, ChevronLeft, ChevronRight, ChevronDown, MoreHorizontal, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import DateRangePicker from '../../components/ui/DateRangePicker';
import MultiSelect from '../../components/ui/MultiSelect';
import MerchantDetailModal from '../../components/merchant/MerchantDetailModal';
import SyncThirdPartyModal from '../../components/merchant/SyncThirdPartyModal';
import CsvImportModal from '../../components/merchant/CsvImportModal';
import RuleInfoModal from '../../components/ui/RuleInfoModal';

interface Merchant {
  id: string;
  createTime: string;
  merchantName: string;
  operatingName: string;
  contactPerson: string;
  contactPhone: string;
  aggregatedMerchantId: string;
  merchantNature: string;
  accountType: string;
  duoxinbaoAccount: string;
  channel: string;
  auditStatus: string;
  thirdPartyMerchantId: string;
  merchantStatus: string;
  transactionStatus: string;
  onboardingTime: string;
  wechatPush: string;
  settlementType?: string;
  d0ApplySource?: string;
  d0ChangeStatus?: string;
  legalPerson?: string; 
  merchantAbbr?: string;
  merchantType?: string;
  businessLicense?: string;      // 统一社会信用代码
  wechatMerchantId?: string;     // 微信子商户号
  alipayMerchantId?: string;     // 支付宝子商户号
  unionpayMerchantId?: string;   // 银联商户号
  salesPerson?: string;
  teamName?: string;
  signupActivity?: string; // 报名活动
  deviceInfo?: string; // 设备信息
  coverTime?: string; // 三方信息覆盖时间
  coverOperator?: string; // 三方信息覆盖操作人
}

const MOCK_MERCHANTS: Merchant[] = [
  // 易生
  { id: '1', createTime: '2026-05-27 10:00:00', merchantName: '商户1', merchantAbbr: 'S1', merchantType: '企业', operatingName: '经营1', contactPerson: '人1', contactPhone: '13900000001', aggregatedMerchantId: '1001', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13900000001', channel: '易生', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人1' },
  { id: '2', createTime: '2026-05-27 10:01:00', merchantName: '商户2', merchantAbbr: 'S2', merchantType: '企业', operatingName: '经营2', contactPerson: '人2', contactPhone: '13900000002', aggregatedMerchantId: '1002', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13900000002', channel: '易生', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人2' },
  { id: '3', createTime: '2026-05-27 10:02:00', merchantName: '商户3', merchantAbbr: 'S3', merchantType: '企业', operatingName: '经营3', contactPerson: '人3', contactPhone: '13900000003', aggregatedMerchantId: '1003', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13900000003', channel: '易生', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人3' },
  { id: '4', createTime: '2026-05-27 10:03:00', merchantName: '商户4', merchantAbbr: 'S4', merchantType: '个体户', operatingName: '经营4', contactPerson: '人4', contactPhone: '13900000004', aggregatedMerchantId: '1004', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13900000004', channel: '易生', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人4' },
  { id: '5', createTime: '2026-05-27 10:04:00', merchantName: '商户5', merchantAbbr: 'S5', merchantType: '个体户', operatingName: '经营5', contactPerson: '人5', contactPhone: '13900000005', aggregatedMerchantId: '1005', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13900000005', channel: '易生', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人5' },
  { id: '6', createTime: '2026-05-27 10:05:00', merchantName: '商户6', merchantAbbr: 'S6', merchantType: '个体户', operatingName: '经营6', contactPerson: '人6', contactPhone: '13900000006', aggregatedMerchantId: '1006', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13900000006', channel: '易生', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人6' },
  { id: '7', createTime: '2026-05-27 10:06:00', merchantName: '商户7', merchantAbbr: 'S7', merchantType: '个人', operatingName: '经营7', contactPerson: '人7', contactPhone: '13900000007', aggregatedMerchantId: '1007', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13900000007', channel: '易生', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人7' },
  // 乐刷
  { id: '8', createTime: '2026-05-27 10:07:00', merchantName: '商户8', merchantAbbr: 'S8', merchantType: '企业', operatingName: '经营8', contactPerson: '人8', contactPhone: '13800000008', aggregatedMerchantId: '1008', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13800000008', channel: '乐刷', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人8' },
  { id: '9', createTime: '2026-05-27 10:08:00', merchantName: '商户9', merchantAbbr: 'S9', merchantType: '企业', operatingName: '经营9', contactPerson: '人9', contactPhone: '13800000009', aggregatedMerchantId: '1009', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13800000009', channel: '乐刷', auditStatus: '审核通过', thirdPartyMerchantId: '800000009', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-28 10:09:00', wechatPush: '绑定', legalPerson: '人9' },
  { id: '10', createTime: '2026-05-27 10:09:00', merchantName: '商户10', merchantAbbr: 'S10', merchantType: '企业', operatingName: '经营10', contactPerson: '人10', contactPhone: '13800000010', aggregatedMerchantId: '1010', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13800000010', channel: '乐刷', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人10' },
  { id: '11', createTime: '2026-05-27 10:10:00', merchantName: '商户11', merchantAbbr: 'S11', merchantType: '个体户', operatingName: '经营11', contactPerson: '人11', contactPhone: '13800000011', aggregatedMerchantId: '1011', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13800000011', channel: '乐刷', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人11' },
  { id: '12', createTime: '2026-05-27 10:11:00', merchantName: '商户12', merchantAbbr: 'S12', merchantType: '个体户', operatingName: '经营12', contactPerson: '人12', contactPhone: '13800000012', aggregatedMerchantId: '1012', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000012', channel: '乐刷', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人12' },
  { id: '13', createTime: '2026-05-27 10:12:00', merchantName: '商户13', merchantAbbr: 'S13', merchantType: '个体户', operatingName: '经营13', contactPerson: '人13', contactPhone: '13800000013', aggregatedMerchantId: '1013', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13800000013', channel: '乐刷', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人13' },
  { id: '14', createTime: '2026-05-27 10:13:00', merchantName: '商户14', merchantAbbr: 'S14', merchantType: '个人', operatingName: '经营14', contactPerson: '人14', contactPhone: '13800000014', aggregatedMerchantId: '1014', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13800000014', channel: '乐刷', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人14' },
  // 富友
  { id: '15', createTime: '2026-05-28 10:00:00', merchantName: '商户15', merchantAbbr: 'S15', merchantType: '企业', operatingName: '经营15', contactPerson: '人15', contactPhone: '13700000015', aggregatedMerchantId: '1015', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13700000015', channel: '富友', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人15' },
  { id: '16', createTime: '2026-05-28 10:01:00', merchantName: '商户16', merchantAbbr: 'S16', merchantType: '企业', operatingName: '经营16', contactPerson: '人16', contactPhone: '13700000016', aggregatedMerchantId: '1016', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13700000016', channel: '富友', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人16' },
  { id: '17', createTime: '2026-05-28 10:02:00', merchantName: '商户17', merchantAbbr: 'S17', merchantType: '企业', operatingName: '经营17', contactPerson: '人17', contactPhone: '13700000017', aggregatedMerchantId: '1017', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13700000017', channel: '富友', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关闭', onboardingTime: '', wechatPush: '绑定', legalPerson: '人17' },
  { id: '18', createTime: '2026-05-28 10:03:00', merchantName: '商户18', merchantAbbr: 'S18', merchantType: '个体户', operatingName: '经营18', contactPerson: '人18', contactPhone: '13700000018', aggregatedMerchantId: '1018', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13700000018', channel: '富友', auditStatus: '审核通过', thirdPartyMerchantId: '800000018', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-28 10:09:00', wechatPush: '绑定', legalPerson: '人18' },
  { id: '19', createTime: '2026-05-28 10:04:00', merchantName: '商户19', merchantAbbr: 'S19', merchantType: '个体户', operatingName: '经营19', contactPerson: '人19', contactPhone: '13700000019', aggregatedMerchantId: '1019', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000019', channel: '富友', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人19' },
  { id: '20', createTime: '2026-05-28 10:05:00', merchantName: '商户20', merchantAbbr: 'S20', merchantType: '个体户', operatingName: '经营20', contactPerson: '人20', contactPhone: '13700000020', aggregatedMerchantId: '1020', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13700000020', channel: '富友', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人20' },
  { id: '21', createTime: '2026-05-28 10:06:00', merchantName: '商户21', merchantAbbr: 'S21', merchantType: '个人', operatingName: '经营21', contactPerson: '人21', contactPhone: '13700000021', aggregatedMerchantId: '1021', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13700000021', channel: '富友', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人21' },
  // 银盛
  { id: '22', createTime: '2026-05-28 10:07:00', merchantName: '商户22', merchantAbbr: 'S22', merchantType: '企业', operatingName: '经营22', contactPerson: '人22', contactPhone: '13600000022', aggregatedMerchantId: '1022', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13600000022', channel: '银盛', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人22' },
  { id: '23', createTime: '2026-05-28 10:08:00', merchantName: '商户23', merchantAbbr: 'S23', merchantType: '企业', operatingName: '经营23', contactPerson: '人23', contactPhone: '13600000023', aggregatedMerchantId: '1023', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13600000023', channel: '银盛', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人23' },
  { id: '24', createTime: '2026-05-28 10:09:00', merchantName: '商户24', merchantAbbr: 'S24', merchantType: '企业', operatingName: '经营24', contactPerson: '人24', contactPhone: '13600000024', aggregatedMerchantId: '1024', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13600000024', channel: '银盛', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人24' },
  { id: '25', createTime: '2026-05-28 10:10:00', merchantName: '商户25', merchantAbbr: 'S25', merchantType: '个体户', operatingName: '经营25', contactPerson: '人25', contactPhone: '13600000025', aggregatedMerchantId: '1025', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13600000025', channel: '银盛', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人25' },
  { id: '26', createTime: '2026-05-28 10:11:00', merchantName: '商户26', merchantAbbr: 'S26', merchantType: '个体户', operatingName: '经营26', contactPerson: '人26', contactPhone: '13600000026', aggregatedMerchantId: '1026', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13600000026', channel: '银盛', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关闭', onboardingTime: '', wechatPush: '绑定', legalPerson: '人26' },
  { id: '27', createTime: '2026-05-28 10:12:00', merchantName: '商户27', merchantAbbr: 'S27', merchantType: '个体户', operatingName: '经营27', contactPerson: '人27', contactPhone: '13600000027', aggregatedMerchantId: '1027', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13600000027', channel: '银盛', auditStatus: '审核通过', thirdPartyMerchantId: '800000027', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-29 10:09:00', wechatPush: '绑定', legalPerson: '人27' },
  { id: '28', createTime: '2026-05-28 10:13:00', merchantName: '商户28', merchantAbbr: 'S28', merchantType: '个人', operatingName: '经营28', contactPerson: '人28', contactPhone: '13600000028', aggregatedMerchantId: '1028', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13600000028', channel: '银盛', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人28' },
  // 国通
  { id: '29', createTime: '2026-05-29 10:00:00', merchantName: '商户29', merchantAbbr: 'S29', merchantType: '企业', operatingName: '经营29', contactPerson: '人29', contactPhone: '13500000029', aggregatedMerchantId: '1029', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13500000029', channel: '国通', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人29' },
  { id: '30', createTime: '2026-05-29 10:01:00', merchantName: '商户30', merchantAbbr: 'S30', merchantType: '企业', operatingName: '经营30', contactPerson: '人30', contactPhone: '13500000030', aggregatedMerchantId: '1030', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13500000030', channel: '国通', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人30' },
  { id: '31', createTime: '2026-05-29 10:02:00', merchantName: '商户31', merchantAbbr: 'S31', merchantType: '企业', operatingName: '经营31', contactPerson: '人31', contactPhone: '13500000031', aggregatedMerchantId: '1031', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13500000031', channel: '国通', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人31' },
  { id: '32', createTime: '2026-05-29 10:03:00', merchantName: '商户32', merchantAbbr: 'S32', merchantType: '个体户', operatingName: '经营32', contactPerson: '人32', contactPhone: '13500000032', aggregatedMerchantId: '1032', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13500000032', channel: '国通', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人32' },
  { id: '33', createTime: '2026-05-29 10:04:00', merchantName: '商户33', merchantAbbr: 'S33', merchantType: '个体户', operatingName: '经营33', contactPerson: '人33', contactPhone: '13500000033', aggregatedMerchantId: '1033', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000033', channel: '国通', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人33' },
  { id: '34', createTime: '2026-05-29 10:05:00', merchantName: '商户34', merchantAbbr: 'S34', merchantType: '个体户', operatingName: '经营34', contactPerson: '人34', contactPhone: '13500000034', aggregatedMerchantId: '1034', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13500000034', channel: '国通', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人34' },
  { id: '35', createTime: '2026-05-29 10:06:00', merchantName: '商户35', merchantAbbr: 'S35', merchantType: '个人', operatingName: '经营35', contactPerson: '人35', contactPhone: '13500000035', aggregatedMerchantId: '1035', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000035', channel: '国通', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关闭', onboardingTime: '', wechatPush: '绑定', legalPerson: '人35' },
  // 易生特殊费率
  { id: '36', createTime: '2026-05-29 10:07:00', merchantName: '商户36', merchantAbbr: 'S36', merchantType: '企业', operatingName: '经营36', contactPerson: '人36', contactPhone: '13400000036', aggregatedMerchantId: '1036', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13400000036', channel: '易生特殊费率', auditStatus: '审核通过', thirdPartyMerchantId: '800000036', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-30 10:09:00', wechatPush: '绑定', legalPerson: '人36' },
  { id: '37', createTime: '2026-05-29 10:08:00', merchantName: '商户37', merchantAbbr: 'S37', merchantType: '企业', operatingName: '经营37', contactPerson: '人37', contactPhone: '13400000037', aggregatedMerchantId: '1037', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13400000037', channel: '易生特殊费率', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人37' },
  { id: '38', createTime: '2026-05-29 10:09:00', merchantName: '商户38', merchantAbbr: 'S38', merchantType: '企业', operatingName: '经营38', contactPerson: '人38', contactPhone: '13400000038', aggregatedMerchantId: '1038', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13400000038', channel: '易生特殊费率', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人38' },
  { id: '39', createTime: '2026-05-29 10:10:00', merchantName: '商户39', merchantAbbr: 'S39', merchantType: '个体户', operatingName: '经营39', contactPerson: '人39', contactPhone: '13400000039', aggregatedMerchantId: '1039', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13400000039', channel: '易生特殊费率', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人39' },
  { id: '40', createTime: '2026-05-29 10:11:00', merchantName: '商户40', merchantAbbr: 'S40', merchantType: '个体户', operatingName: '经营40', contactPerson: '人40', contactPhone: '13400000040', aggregatedMerchantId: '1040', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13400000040', channel: '易生特殊费率', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人40' },
  { id: '41', createTime: '2026-05-29 10:12:00', merchantName: '商户41', merchantAbbr: 'S41', merchantType: '个体户', operatingName: '经营41', contactPerson: '人41', contactPhone: '13400000041', aggregatedMerchantId: '1041', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13400000041', channel: '易生特殊费率', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人41' },
  { id: '42', createTime: '2026-05-29 10:13:00', merchantName: '商户42', merchantAbbr: 'S42', merchantType: '个人', operatingName: '经营42', contactPerson: '人42', contactPhone: '13400000042', aggregatedMerchantId: '1042', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13400000042', channel: '易生特殊费率', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人42' },
  // 中投
  { id: '43', createTime: '2026-05-30 10:00:00', merchantName: '商户43', merchantAbbr: 'S43', merchantType: '企业', operatingName: '经营43', contactPerson: '人43', contactPhone: '13300000043', aggregatedMerchantId: '1043', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13300000043', channel: '中投', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人43' },
  { id: '44', createTime: '2026-05-30 10:01:00', merchantName: '商户44', merchantAbbr: 'S44', merchantType: '企业', operatingName: '经营44', contactPerson: '人44', contactPhone: '13300000044', aggregatedMerchantId: '1044', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13300000044', channel: '中投', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关闭', onboardingTime: '', wechatPush: '绑定', legalPerson: '人44' },
  { id: '45', createTime: '2026-05-30 10:02:00', merchantName: '商户45', merchantAbbr: 'S45', merchantType: '企业', operatingName: '经营45', contactPerson: '人45', contactPhone: '13300000045', aggregatedMerchantId: '1045', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13300000045', channel: '中投', auditStatus: '审核通过', thirdPartyMerchantId: '800000045', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-30 10:09:00', wechatPush: '绑定', legalPerson: '人45' },
  { id: '46', createTime: '2026-05-30 10:03:00', merchantName: '商户46', merchantAbbr: 'S46', merchantType: '个体户', operatingName: '经营46', contactPerson: '人46', contactPhone: '13300000046', aggregatedMerchantId: '1046', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13300000046', channel: '中投', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人46' },
  { id: '47', createTime: '2026-05-30 10:04:00', merchantName: '商户47', merchantAbbr: 'S47', merchantType: '个体户', operatingName: '经营47', contactPerson: '人47', contactPhone: '13300000047', aggregatedMerchantId: '1047', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13300000047', channel: '中投', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人47' },
  { id: '48', createTime: '2026-05-30 10:05:00', merchantName: '商户48', merchantAbbr: 'S48', merchantType: '个体户', operatingName: '经营48', contactPerson: '人48', contactPhone: '13300000048', aggregatedMerchantId: '1048', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13300000048', channel: '中投', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人48' },
  { id: '49', createTime: '2026-05-30 10:06:00', merchantName: '商户49', merchantAbbr: 'S49', merchantType: '个人', operatingName: '经营49', contactPerson: '人49', contactPhone: '13300000049', aggregatedMerchantId: '1049', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13300000049', channel: '中投', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人49' },
  // 拉卡拉
  { id: '50', createTime: '2026-05-30 10:07:00', merchantName: '商户50', merchantAbbr: 'S50', merchantType: '企业', operatingName: '经营50', contactPerson: '人50', contactPhone: '13200000050', aggregatedMerchantId: '1050', merchantNature: '企业', accountType: '对公', duoxinbaoAccount: '13200000050', channel: '拉卡拉', auditStatus: '待签约', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人50' },
  { id: '51', createTime: '2026-05-30 10:08:00', merchantName: '商户51', merchantAbbr: 'S51', merchantType: '企业', operatingName: '经营51', contactPerson: '人51', contactPhone: '13200000051', aggregatedMerchantId: '1051', merchantNature: '企业', accountType: '对私法人', duoxinbaoAccount: '13200000051', channel: '拉卡拉', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人51' },
  { id: '52', createTime: '2026-05-30 10:09:00', merchantName: '商户52', merchantAbbr: 'S52', merchantType: '企业', operatingName: '经营52', contactPerson: '人52', contactPhone: '13200000052', aggregatedMerchantId: '1052', merchantNature: '企业', accountType: '对私非法人', duoxinbaoAccount: '13200000052', channel: '拉卡拉', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人52' },
  { id: '53', createTime: '2026-05-30 10:10:00', merchantName: '商户53', merchantAbbr: 'S53', merchantType: '个体户', operatingName: '经营53', contactPerson: '人53', contactPhone: '13200000053', aggregatedMerchantId: '1053', merchantNature: '个体户', accountType: '对公', duoxinbaoAccount: '13200000053', channel: '拉卡拉', auditStatus: '终审拒绝', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '关闭', onboardingTime: '', wechatPush: '绑定', legalPerson: '人53' },
  { id: '54', createTime: '2026-05-30 10:11:00', merchantName: '商户54', merchantAbbr: 'S54', merchantType: '个体户', operatingName: '经营54', contactPerson: '人54', contactPhone: '13200000054', aggregatedMerchantId: '1054', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13200000054', channel: '拉卡拉', auditStatus: '审核通过', thirdPartyMerchantId: '800000054', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-05-30 10:12:00', wechatPush: '绑定', legalPerson: '人54' },
  { id: '55', createTime: '2026-05-30 10:13:00', merchantName: '商户55', merchantAbbr: 'S55', merchantType: '个体户', operatingName: '经营55', contactPerson: '人55', contactPhone: '13200000055', aggregatedMerchantId: '1055', merchantNature: '个体户', accountType: '对私非法人', duoxinbaoAccount: '13200000055', channel: '拉卡拉', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人55' },
  { id: '56', createTime: '2026-05-30 10:14:00', merchantName: '商户56', merchantAbbr: 'S56', merchantType: '个人', operatingName: '经营56', contactPerson: '人56', contactPhone: '13200000056', aggregatedMerchantId: '1056', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13200000056', channel: '拉卡拉', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人56' },
  // 兴业自收单（仅个体户+对私法人）
  { id: '57', createTime: '2026-06-01 10:00:00', merchantName: '商户57', merchantAbbr: 'S57', merchantType: '个体户', operatingName: '经营57', contactPerson: '人57', contactPhone: '13100000057', aggregatedMerchantId: '1057', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13100000057', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人57' },
  // 平安自收单（仅个体户+对私法人）
  { id: '58', createTime: '2026-06-01 10:01:00', merchantName: '商户58', merchantAbbr: 'S58', merchantType: '个体户', operatingName: '经营58', contactPerson: '人58', contactPhone: '13000000058', aggregatedMerchantId: '1058', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13000000058', channel: '平安自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000058', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-01 10:02:00', wechatPush: '绑定', legalPerson: '人58' },
  // 兴业自收单（14条：7种审核状态各2条；报名活动郑州/西安各7条；设备信息碰一下云音箱/扫码王各7条）
  { id: '59', createTime: '2026-06-02 09:00:00', merchantName: '商户59', merchantAbbr: 'S59', merchantType: '个体户', operatingName: '经营59', contactPerson: '人59', contactPhone: '13500000059', aggregatedMerchantId: '1059', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000059', channel: '兴业自收单', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人59', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '60', createTime: '2026-06-02 09:01:00', merchantName: '商户60', merchantAbbr: 'S60', merchantType: '个体户', operatingName: '经营60', contactPerson: '人60', contactPhone: '13500000060', aggregatedMerchantId: '1060', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000060', channel: '兴业自收单', auditStatus: '未提交', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人60', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '61', createTime: '2026-06-02 09:02:00', merchantName: '商户61', merchantAbbr: 'S61', merchantType: '个体户', operatingName: '经营61', contactPerson: '人61', contactPhone: '13500000061', aggregatedMerchantId: '1061', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000061', channel: '兴业自收单', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人61', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '62', createTime: '2026-06-02 09:03:00', merchantName: '商户62', merchantAbbr: 'S62', merchantType: '个体户', operatingName: '经营62', contactPerson: '人62', contactPhone: '13500000062', aggregatedMerchantId: '1062', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000062', channel: '兴业自收单', auditStatus: '待预检', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人62', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '63', createTime: '2026-06-02 09:04:00', merchantName: '商户63', merchantAbbr: 'S63', merchantType: '个体户', operatingName: '经营63', contactPerson: '人63', contactPhone: '13500000063', aggregatedMerchantId: '1063', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000063', channel: '兴业自收单', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人63', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '64', createTime: '2026-06-02 09:05:00', merchantName: '商户64', merchantAbbr: 'S64', merchantType: '个体户', operatingName: '经营64', contactPerson: '人64', contactPhone: '13500000064', aggregatedMerchantId: '1064', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000064', channel: '兴业自收单', auditStatus: '预检中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人64', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '65', createTime: '2026-06-02 09:06:00', merchantName: '商户65', merchantAbbr: 'S65', merchantType: '个体户', operatingName: '经营65', contactPerson: '人65', contactPhone: '13500000065', aggregatedMerchantId: '1065', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000065', channel: '兴业自收单', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人65', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '66', createTime: '2026-06-02 09:07:00', merchantName: '商户66', merchantAbbr: 'S66', merchantType: '个体户', operatingName: '经营66', contactPerson: '人66', contactPhone: '13500000066', aggregatedMerchantId: '1066', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000066', channel: '兴业自收单', auditStatus: '预检驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人66', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '67', createTime: '2026-06-02 09:08:00', merchantName: '商户67', merchantAbbr: 'S67', merchantType: '个体户', operatingName: '经营67', contactPerson: '人67', contactPhone: '13500000067', aggregatedMerchantId: '1067', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000067', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人67', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '68', createTime: '2026-06-02 09:09:00', merchantName: '商户68', merchantAbbr: 'S68', merchantType: '个体户', operatingName: '经营68', contactPerson: '人68', contactPhone: '13500000068', aggregatedMerchantId: '1068', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000068', channel: '兴业自收单', auditStatus: '终审中', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人68', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '69', createTime: '2026-06-02 09:10:00', merchantName: '商户69', merchantAbbr: 'S69', merchantType: '个体户', operatingName: '经营69', contactPerson: '人69', contactPhone: '13500000069', aggregatedMerchantId: '1069', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000069', channel: '兴业自收单', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人69', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '70', createTime: '2026-06-02 09:11:00', merchantName: '商户70', merchantAbbr: 'S70', merchantType: '个体户', operatingName: '经营70', contactPerson: '人70', contactPhone: '13500000070', aggregatedMerchantId: '1070', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000070', channel: '兴业自收单', auditStatus: '终审驳回', thirdPartyMerchantId: '', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '', wechatPush: '绑定', legalPerson: '人70', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' },
  { id: '71', createTime: '2026-06-02 09:12:00', merchantName: '商户71', merchantAbbr: 'S71', merchantType: '个体户', operatingName: '经营71', contactPerson: '人71', contactPhone: '13500000071', aggregatedMerchantId: '1071', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000071', channel: '兴业自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000071', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-02 09:13:00', wechatPush: '绑定', legalPerson: '人71', signupActivity: '兴业银行郑州分行', deviceInfo: '碰一下云音箱' },
  { id: '72', createTime: '2026-06-02 09:14:00', merchantName: '商户72', merchantAbbr: 'S72', merchantType: '个体户', operatingName: '经营72', contactPerson: '人72', contactPhone: '13500000072', aggregatedMerchantId: '1072', merchantNature: '个体户', accountType: '对私法人', duoxinbaoAccount: '13500000072', channel: '兴业自收单', auditStatus: '审核通过', thirdPartyMerchantId: '800000072', merchantStatus: '正常', transactionStatus: '开启', onboardingTime: '2026-06-02 09:15:00', wechatPush: '绑定', legalPerson: '人72', signupActivity: '兴业银行西安分行', deviceInfo: '扫码王' }
];

const MOCK_DATA_VERSION = 42;

const MERCHANT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '企业', label: '企业' },
  { value: '个体户', label: '个体户' },
  { value: '个人', label: '个人' },
];

const AUDIT_STATUS_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '待预检', label: '待预检' },
  { value: '预检中', label: '预检中' },
  { value: '预检驳回', label: '预检驳回' },
  { value: '待签约', label: '待签约' },
  { value: '终审中', label: '终审中' },
  { value: '终审驳回', label: '终审驳回' },
  { value: '终审拒绝', label: '终审拒绝' },
  { value: '终审转人工', label: '终审转人工' },
  { value: '审核通过', label: '审核通过' },
  { value: '未提交', label: '未提交' },
];

const CHANNEL_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: '易生', label: '易生' },
  { value: '乐刷', label: '乐刷' },
  { value: '富友', label: '富友' },
  { value: '银盛', label: '银盛' },
  { value: '国通', label: '国通' },
  { value: '易生特殊费率', label: '易生特殊费率' },
  { value: '中投', label: '中投' },
  { value: '兴业自收单', label: '兴业自收单' },
  { value: '拉卡拉', label: '拉卡拉' },
  { value: '平安自收单', label: '平安自收单' },
];


const TEAM_OPTIONS = [
  { value: '全部', label: '全部' },
  ...[...new Set(MOCK_MERCHANTS.map((_, i) => `团队${Math.floor(i / 6) + 1}`))].map(t => ({ value: t, label: t })),
];

const SETTLEMENT_TYPE_OPTIONS = [
  { value: '全部', label: '全部' },
  { value: 'T1', label: 'T1' },
  { value: 'D1', label: 'D1' },
  { value: 'D0', label: 'D0' },
];

const SETTLEMENT_TYPES = ['T1', 'D1', 'D0'] as const;

const D0_APPLY_SOURCES = ['--', '业务协助', '商户申请', '平台直开'] as const;

const D0_CHANGE_STATUS = ['--', '申请中', '已审核'] as const;

function ModifyPhoneModal({ merchant, onClose }: { merchant: Merchant, onClose: () => void }) {
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'changing' | 'changed' | 'refreshing' | 'refreshed'>('idle');
  const [copied, setCopied] = useState(false);

  const handleChangePhone = async () => {
    if (!/^\d{11}$/.test(newPhone)) return;
    setLoading(true);
    setStatus('changing');
    await new Promise(resolve => setTimeout(resolve, 1500));
    setLoading(false);
    setStatus('changed');
    
    // Simulate refreshing link
    setStatus('refreshing');
    await new Promise(resolve => setTimeout(resolve, 3000));
    setStatus('refreshed');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText('https://www.duoxinchuanglian.com/');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg p-6 w-[400px]">
        <h3 className="text-lg font-medium mb-4">修改签约手机号</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-500 mb-1">原手机号</label>
            <input type="text" value={merchant.contactPhone} readOnly className="w-full border border-gray-300 rounded px-3 py-2 bg-gray-50" />
          </div>
          <div>
            <label className="block text-sm text-gray-500 mb-1">需变更手机号</label>
            <input 
              type="text" 
              maxLength={11}
              value={newPhone} 
              onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ''))}
              className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-primary-500" 
              placeholder="请输入11位数字"
            />
          </div>
        </div>

        {status === 'changed' && <div className="text-sm text-green-600 mt-4">已变更</div>}
        {status === 'refreshing' && <div className="text-sm text-gray-600 mt-4">正在刷新签约链接...</div>}
        {status === 'refreshed' && (
          <div className="mt-4 relative">
            {copied && <div className="absolute -top-10 left-0 right-0 bg-gray-700 text-white text-xs rounded px-2 py-1 text-center">已复制签约链接</div>}
            <div className="text-sm text-green-600">已刷新签约链接</div>
            <div className="flex items-center justify-between border border-gray-200 p-2 mt-2 bg-gray-50 rounded">
              <span className="text-sm text-gray-600 truncate">https://www.duoxinchuanglian.com/</span>
              <button 
                onClick={handleCopy}
                className="text-xs text-primary-600 hover:text-primary-800"
              >复制</button>
            </div>
          </div>
        )}

        <div className="flex justify-end space-x-2 mt-6">
          <button onClick={onClose} className="px-4 py-2 border rounded hover:bg-gray-50 text-sm">取消</button>
          <button 
            onClick={handleChangePhone}
            disabled={loading || !/^\d{11}$/.test(newPhone)}
            className="px-4 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 text-sm disabled:bg-gray-400"
          >
            {loading ? '变更中...' : '变更'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MerchantList() {
  const [merchants, setMerchants] = useState<Merchant[]>(() => {
    const savedVersion = localStorage.getItem('MOCK_DATA_VERSION');
    let data: Merchant[];
    if (savedVersion && Number(savedVersion) === MOCK_DATA_VERSION) {
      const saved = localStorage.getItem('MOCK_MERCHANTS');
      if (saved) data = JSON.parse(saved);
      else { localStorage.setItem('MOCK_DATA_VERSION', String(MOCK_DATA_VERSION)); data = MOCK_MERCHANTS; }
    } else {
      localStorage.setItem('MOCK_DATA_VERSION', String(MOCK_DATA_VERSION));
      data = MOCK_MERCHANTS;
    }
    // Enrich with salesPerson, teamName, settlementType, d0ApplySource, and d0ChangeStatus if missing
    return data.map((m, i) => ({
      ...m,
      salesPerson: m.salesPerson || `业务员${(i % 10) + 1}`,
      teamName: m.teamName || `团队${Math.floor(i / 6) + 1}`,
      settlementType: m.settlementType || SETTLEMENT_TYPES[i % 3],
      d0ApplySource: m.d0ApplySource || D0_APPLY_SOURCES[i % D0_APPLY_SOURCES.length],
      d0ChangeStatus: m.d0ChangeStatus || D0_CHANGE_STATUS[i % D0_CHANGE_STATUS.length],
    }));
  });
  const [filters, setFilters] = useState({
    merchantName: '',
    operatingName: '',
    merchantId: '',
    aggregatedMerchantId: '',
    thirdPartyMerchantId: '',
    auditStatus: ['全部'],
    merchantStatus: '全部',
    transactionStatus: '全部',
    legalInfo: '',
    createDateStart: '',
    createDateEnd: '',
    onboardingDateStart: '',
    onboardingDateEnd: '',
    duoxinbaoAccount: '',
    channel: ['全部'],
    merchantType: ['全部'],
    salesPerson: '',
    teamName: ['全部'],
    settlementType: '全部',
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [modifyPhoneMerchant, setModifyPhoneMerchant] = useState<Merchant | null>(null);
  const [detailMerchant, setDetailMerchant] = useState<Merchant | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    id: string;
    merchantName: string;
    action: 'open' | 'close';
  } | null>(null);
  const [d0OpenModal, setD0OpenModal] = useState<{ merchant: Merchant; meets9030: boolean } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [csvText, setCsvText] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [d0AuditModal, setD0AuditModal] = useState<{ merchant: Merchant; meets3090: boolean; reason?: string } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('MOCK_MERCHANTS', JSON.stringify(merchants));
    localStorage.setItem('MOCK_DATA_VERSION', String(MOCK_DATA_VERSION));
  }, [merchants]);

  const handleStatusChange = (id: string, newMerchantStatus: string, newTransactionStatus: string) => {
    setMerchants(prev => {
      const updated = prev.map(m => m.id === id ? { ...m, merchantStatus: newMerchantStatus, transactionStatus: newTransactionStatus } : m);
      
      const target = prev.find(m => m.id === id);
      if (target) {
        const savedRecords = localStorage.getItem('STATUS_UPDATE_RECORDS');
        const records = savedRecords ? JSON.parse(savedRecords) : [];
        const newRecord = {
          id: Date.now().toString(),
          merchantName: target.merchantName,
          operatingName: target.operatingName,
          merchantNature: target.merchantNature,
          contactPerson: target.contactPerson,
          contactPhone: target.contactPhone,
          aggregatedMerchantId: target.aggregatedMerchantId,
          channel: target.channel,
          operationType: newTransactionStatus === '关闭' ? '关闭商户交易' : '恢复商户交易',
          operator: 'admin',
          operationTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
        };
        localStorage.setItem('STATUS_UPDATE_RECORDS', JSON.stringify([newRecord, ...records]));
      }
      return updated;
    });
    setOpenMenuId(null);
  };

  const getMenuPortalStyle = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const menuWidth = 192;
    const margin = 6;
    const padding = 12;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    let left = rect.right - menuWidth;
    if (left < padding) left = padding;
    if (left + menuWidth > vw - padding) left = vw - menuWidth - padding;

    const spaceBelow = vh - rect.bottom - margin - padding;
    const spaceAbove = rect.top - margin - padding;

    // Position above if space below is tight (less than 300px) and above has more space
    const showAbove = spaceBelow < 300 && spaceAbove > spaceBelow;

    if (showAbove) {
      return {
        position: 'fixed' as const,
        bottom: `${vh - rect.top + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceAbove)}px`,
      };
    } else {
      return {
        position: 'fixed' as const,
        top: `${rect.bottom + margin}px`,
        left: `${left}px`,
        maxHeight: `${Math.max(180, spaceBelow)}px`,
      };
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('[data-portal-trigger]') || target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    const handleScrollOrResize = (event: Event) => {
      const target = event.target as HTMLElement;
      if (target && target.closest && target.closest('[data-portal-menu]')) {
        return;
      }
      setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleMultiFilterChange = (key: string, values: string[]) => {
    let newValues = values;
    const lastValue = values[values.length - 1];
    
    if (lastValue === '全部') {
      newValues = ['全部'];
    } else if (values.includes('全部') && values.length > 1) {
      newValues = values.filter(v => v !== '全部');
    }
    
    setFilters(prev => ({ ...prev, [key]: newValues }));
    setCurrentPage(1);
  };

  const handleReset = () => {
    setFilters({
      merchantName: '',
      operatingName: '',
      merchantId: '',
      aggregatedMerchantId: '',
      thirdPartyMerchantId: '',
      auditStatus: ['全部'],
      merchantStatus: '全部',
      transactionStatus: '全部',
      legalInfo: '',
      createDateStart: '',
      createDateEnd: '',
      onboardingDateStart: '',
      onboardingDateEnd: '',
      duoxinbaoAccount: '',
      channel: ['全部'],
      merchantType: ['全部'],
      salesPerson: '',
      teamName: ['全部'],
      settlementType: '全部',
    });
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return merchants.filter(item => {
      if (filters.merchantName && !item.merchantName.includes(filters.merchantName)) return false;
      if (filters.operatingName && !item.operatingName.includes(filters.operatingName)) return false;
      if (filters.merchantId && !item.id.includes(filters.merchantId)) return false;
      if (filters.aggregatedMerchantId && !item.aggregatedMerchantId.includes(filters.aggregatedMerchantId)) return false;
      if (filters.thirdPartyMerchantId && !item.thirdPartyMerchantId.includes(filters.thirdPartyMerchantId)) return false;
      
      const auditStatusFilter = Array.isArray(filters.auditStatus) ? filters.auditStatus : [filters.auditStatus];
      if (auditStatusFilter.length > 0 && !auditStatusFilter.includes('全部')) {
        if (!auditStatusFilter.includes(item.auditStatus)) return false;
      }
      
      if (filters.merchantStatus !== '全部' && item.merchantStatus !== filters.merchantStatus) return false;
      if (filters.transactionStatus !== '全部' && (item.transactionStatus || '关闭') !== filters.transactionStatus) return false;
      if (filters.legalInfo && !item.legalPerson?.includes(filters.legalInfo)) return false;
      if (filters.duoxinbaoAccount && !item.duoxinbaoAccount.includes(filters.duoxinbaoAccount)) return false;
      
      if (filters.salesPerson && !item.salesPerson?.includes(filters.salesPerson) && !item.duoxinbaoAccount.includes(filters.salesPerson)) return false;
      if (filters.teamName.length > 0 && !filters.teamName.includes('全部') && !filters.teamName.includes(item.teamName || '')) return false;
      
      const channelFilter = Array.isArray(filters.channel) ? filters.channel : [filters.channel];
      if (channelFilter.length > 0 && !channelFilter.includes('全部')) {
        if (!channelFilter.includes(item.channel)) return false;
      }

      const merchantTypeFilter = Array.isArray(filters.merchantType) ? filters.merchantType : [filters.merchantType];
      if (merchantTypeFilter.length > 0 && !merchantTypeFilter.includes('全部')) {
        if (!merchantTypeFilter.includes(item.merchantType || '')) return false;
      }
      
      if (filters.createDateStart && item.createTime < filters.createDateStart) return false;
      if (filters.createDateEnd && item.createTime > filters.createDateEnd) return false;
      if (filters.onboardingDateStart && item.onboardingTime < filters.onboardingDateStart) return false;
      if (filters.onboardingDateEnd && item.onboardingTime > filters.onboardingDateEnd) return false;

      if (filters.settlementType !== '全部' && item.settlementType !== filters.settlementType) return false;

      return true;
    });
  }, [merchants, filters]);

  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredData.length / pageSize);

  // 分页导航 - 生成显示页码
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= maxVisible; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - maxVisible + 1; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handleJumpPage = () => {
    const target = parseInt(jumpPageInput, 10);
    if (target >= 1 && target <= totalPages) {
      setCurrentPage(target);
      setJumpPageInput('');
    }
  };

  const handleJumpKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleJumpPage();
  };

  return (
    <div className="p-4 space-y-4 bg-gray-50 min-h-screen">
      {/* 隐藏的 CSV 文件选择器 */}
      <input
        ref={csvInputRef}
        type="file"
        accept=".csv,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (ev) => {
            const text = ev.target?.result as string;
            setCsvText(text);
            setCsvImportOpen(true);
          };
          reader.readAsText(file);
          e.target.value = '';
        }}
      />

      {/* Filters Card */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户名称:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.merchantName}
              onChange={(e) => handleFilterChange('merchantName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">经营名称:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.operatingName}
              onChange={(e) => handleFilterChange('operatingName', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户ID:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.merchantId}
              onChange={(e) => handleFilterChange('merchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">聚合商户号:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.aggregatedMerchantId}
              onChange={(e) => handleFilterChange('aggregatedMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">三方商户号:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.thirdPartyMerchantId}
              onChange={(e) => handleFilterChange('thirdPartyMerchantId', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">审核状态:</label>
            <div className="flex-1">
              <MultiSelect 
                options={AUDIT_STATUS_OPTIONS}
                value={filters.auditStatus}
                onChange={(values) => handleMultiFilterChange('auditStatus', values)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户状态:</label>
            <select 
              value={filters.merchantStatus}
              onChange={(e) => handleFilterChange('merchantStatus', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white"
            >
              <option value="全部">全部</option>
              <option value="正常">正常</option>
              <option value="已迁移">已迁移</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">交易状态:</label>
            <select 
              value={filters.transactionStatus}
              onChange={(e) => handleFilterChange('transactionStatus', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white shadow-sm"
              id="transaction_status_select"
            >
              <option value="全部">全部</option>
              <option value="开启">开启</option>
              <option value="关闭">关闭</option>
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">法人信息:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.legalInfo}
              onChange={(e) => handleFilterChange('legalInfo', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>

          <div className="flex items-center space-x-2 lg:col-span-1">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">创建时间:</label>
            <div className="flex-1">
              <DateRangePicker 
                startDate={filters.createDateStart}
                endDate={filters.createDateEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, createDateStart: start, createDateEnd: end }));
                }}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2 lg:col-span-1">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">入网时间:</label>
            <div className="flex-1">
              <DateRangePicker 
                startDate={filters.onboardingDateStart}
                endDate={filters.onboardingDateEnd}
                onChange={(start, end) => {
                  setFilters(prev => ({ ...prev, onboardingDateStart: start, onboardingDateEnd: end }));
                }}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">哆鑫宝账号:</label>
            <input 
              type="text" 
              placeholder="请输入" 
              value={filters.duoxinbaoAccount}
              onChange={(e) => handleFilterChange('duoxinbaoAccount', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属通道:</label>
            <div className="flex-1">
              <MultiSelect 
                options={CHANNEL_OPTIONS}
                value={filters.channel}
                onChange={(values) => handleMultiFilterChange('channel', values)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">商户类型:</label>
            <div className="flex-1">
              <MultiSelect 
                options={MERCHANT_TYPE_OPTIONS}
                value={filters.merchantType}
                onChange={(values) => handleMultiFilterChange('merchantType', values)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">业务员信息:</label>
            <input 
              type="text" 
              placeholder="请输入账号/姓名" 
              value={filters.salesPerson}
              onChange={(e) => handleFilterChange('salesPerson', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">所属团队:</label>
            <div className="flex-1">
              <MultiSelect
                options={TEAM_OPTIONS}
                value={filters.teamName}
                onChange={(values) => handleMultiFilterChange('teamName', values)}
              />
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700 w-24 shrink-0 text-right">结算类型:</label>
            <select 
              value={filters.settlementType}
              onChange={(e) => handleFilterChange('settlementType', e.target.value)}
              className="flex-1 border border-gray-300 rounded px-3 py-1.5 text-sm outline-none focus:border-primary-500 bg-white"
            >
              <option value="全部">全部</option>
              <option value="T1">T1</option>
              <option value="D1">D1</option>
              <option value="D0">D0</option>
            </select>
          </div>
          <div className="flex items-center space-x-3 lg:col-span-2 justify-start pl-6">
            <button 
              className="bg-primary-500 hover:bg-primary-600 text-white px-6 py-1.5 rounded text-sm transition-colors flex items-center shadow-sm"
            >
              <Search size={16} className="mr-2" />
              筛选
            </button>
            <button 
              onClick={handleReset}
              className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-6 py-1.5 rounded text-sm transition-colors flex items-center shadow-sm"
            >
              <RefreshCw size={16} className="mr-2" />
              重置
            </button>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100">
        {/* 表格标题栏 + 操作按钮 */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-semibold text-gray-800">商户信息列表</span>
            <span className="text-xs text-gray-400">共 {filteredData.length} 条</span>
            <RuleInfoModal title="商户列表规则说明" sections={[
              {
                title: '基础规则',
                items: [
                  '商户列表展示所有已创建的商户信息，支持按多种条件筛选和查看详情。',
                  '商户状态分为：正常、已迁移；交易状态分为：开启、关停。',
                  '业务员信息显示业务员账号和姓名，支持按账号或姓名模糊搜索。',
                  '所属团队为多选项筛选，支持搜索团队名称快速定位。',
                  '点击"详情"按钮可查看商户完整信息，包括主体信息、结算信息、费率信息、附件信息和设备信息。',
                  '审核通过的商户可进行关停/开启交易、清除商户、密码重置等操作。',
                ]
              },
              {
                title: '无交易提醒规则',
                items: [
                  '1个月无交易：通过站内信提醒业务员和商户；提醒两次，提醒时间为第15天和第25天。',
                  '3个月无交易：通过站内信提醒业务员和商户；提醒三次，提醒时间分别为满30天一次、第二个月第一天一次、第三个月第一天一次。',
                  '6个月无交易：通过站内信提醒业务员和商户；提醒时间分别为第四个月第一天一次、第五个月第一天一次，第六个月内每10天提醒一次（共三次）。',
                  '9个月无交易：通过站内信提醒业务员和商户；第七个月和第八个月每月各提醒一次，第九个月内提醒三次，分别在第250天、260天、270天各一次。',
                ]
              },
              {
                title: '恢复商户操作说明',
                items: [
                  '恢复商户时需先查询各通道商户状态：若为沉默商户，需通过接口先完成通道侧商户激活，再恢复平台侧商户。',
                  '通道沉睡商户激活策略：国通（星驿付）、易生、银盛、富友等可通过接口激活；拉卡拉、中投、乐刷需走人工通道激活后才能操作恢复，否则恢复的商户仍无法正常交易。',
                ]
              },
            ]} iconOnly />
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => csvInputRef.current?.click()}
              className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-1.5 rounded text-sm transition-colors flex items-center"
            >
              <UploadCloud size={14} className="mr-1.5" />
              导入三方商户信息
            </button>
            <button
              disabled={selectedIds.length === 0}
              onClick={() => selectedIds.length > 0 && setSyncModalOpen(true)}
              className={selectedIds.length === 0
                ? "bg-primary-500 text-white px-4 py-1.5 rounded text-sm flex items-center shadow-sm opacity-50 cursor-not-allowed"
                : "bg-primary-500 hover:bg-primary-600 text-white px-4 py-1.5 rounded text-sm flex items-center shadow-sm cursor-pointer"}
            >
              <RefreshCw size={14} className="mr-1.5" />
              更新三方商户信息
            </button>
            <button
              onClick={() => {}}
              className="border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-1.5 rounded text-sm transition-colors flex items-center"
            >
              <Download size={14} className="mr-1.5" />
              导出数据
            </button>
          </div>
        </div>
        <div className="overflow-x-auto min-h-[400px]">
          <table className="min-w-full divide-y divide-gray-200 table-fixed">
            <thead className="bg-[#f8faff]">
              <tr>
                <th className="w-12 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">
                  <input
                    type="checkbox"
                    className="w-4 h-4 cursor-pointer accent-primary-500"
                    checked={paginatedData.length > 0 && paginatedData.every((m) => selectedIds.includes(m.id))}
                    onChange={(e) => {
                      const ids = paginatedData.map((m) => m.id);
                      if (e.target.checked) {
                        setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])));
                      } else {
                        setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
                      }
                    }}
                  />
                </th>
                <th className="w-12 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">ID</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">创建时间</th>
                <th className="w-64 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户名称</th>
                <th className="w-64 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">经营名称</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">联系人</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">联系电话</th>
                <th className="w-48 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">聚合商户号</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户性质</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户类型</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">账户类型</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">哆鑫宝账号</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">业务员信息</th>
                <th className="w-28 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属团队</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">所属通道</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">结算类型</th>
                <th className="w-28 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">D0结算申请来源</th>
                <th className="w-28 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">D0结算变更状态</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">审核状态</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">三方商户号</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">交易状态</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">商户状态</th>
                <th className="w-40 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">入网时间</th>
                <th className="w-24 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider border-r border-gray-100 whitespace-nowrap">微信推送</th>
                <th className="w-32 px-2 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider sticky right-0 bg-[#f8faff] shadow-[-2px_0_4px_rgba(0,0,0,0.02)] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <tr key={item.id} className={`transition-colors ${selectedIds.includes(item.id) ? 'bg-blue-100 hover:bg-blue-100' : 'hover:bg-blue-50/30'}`}>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-900 border-r border-gray-50 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 cursor-pointer accent-primary-500"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => {
                          setSelectedIds((prev) =>
                            prev.includes(item.id)
                              ? prev.filter((id) => id !== item.id)
                              : [...prev, item.id]
                          );
                        }}
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-900 border-r border-gray-50 text-center">{item.id}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-500 border-r border-gray-50 text-center">{item.createTime}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.merchantName}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.operatingName}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.contactPerson}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.contactPhone}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.aggregatedMerchantId}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.merchantNature}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.merchantType || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.accountType}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.duoxinbaoAccount}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.salesPerson || '-'}（{item.duoxinbaoAccount}）</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.teamName || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-600 border-r border-gray-50 text-center">{item.channel}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-center border-r border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.settlementType === 'D0' 
                          ? 'bg-blue-50 text-blue-600' 
                          : item.settlementType === 'D1'
                          ? 'bg-purple-50 text-purple-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}>
                        {item.settlementType || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-center border-r border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.d0ApplySource === '业务协助'
                          ? 'bg-green-50 text-green-600'
                          : item.d0ApplySource === '商户申请'
                          ? 'bg-indigo-50 text-indigo-600'
                          : item.d0ApplySource === '平台直开'
                          ? 'bg-orange-50 text-orange-600'
                          : 'bg-gray-50 text-gray-500'
                      }`}>
                        {item.d0ApplySource || '--'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-center border-r border-gray-50">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.d0ChangeStatus === '申请中'
                          ? 'bg-amber-50 text-amber-600'
                          : item.d0ChangeStatus === '已审核'
                          ? 'bg-green-50 text-green-600'
                          : 'bg-gray-50 text-gray-500'
                      }`}>
                        {item.d0ChangeStatus || '--'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-gray-600 text-center">{item.auditStatus}</td>
                    <td className="px-4 py-4 text-xs text-gray-500 border-r border-gray-50 leading-relaxed break-words text-center">
                      {item.thirdPartyMerchantId ? (
                        item.thirdPartyMerchantId.split('\n').map((line, idx) => (
                          <div key={idx} className="whitespace-pre-wrap">{line}</div>
                        ))
                      ) : '-'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.transactionStatus === '开启' 
                          ? 'bg-emerald-50 text-emerald-600' 
                          : 'bg-rose-50 text-rose-600'
                      }`}>
                        {item.transactionStatus || '关闭'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-gray-600 text-center">{item.merchantStatus}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-gray-500 border-r border-gray-50 text-center">{item.onboardingTime || '-'}</td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs border-r border-gray-50 text-center">
                      <button className="text-primary-600 hover:text-primary-800 font-medium">绑定</button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-center text-xs font-medium sticky right-0 bg-white shadow-[-2px_0_4px_rgba(0,0,0,0.02)] border-l border-gray-50">
                      <div className="flex justify-center space-x-2 text-primary-600">
                        {item.auditStatus.trim() === '审核通过' && <button className="hover:text-primary-900">变更</button>}
                        {item.auditStatus.trim() === '终审拒绝' && <button className="hover:text-primary-900">重新进件</button>}
                        <button onClick={() => setDetailMerchant(item)} className="hover:text-primary-900">详情</button>
                        <div className="relative">
                          <button 
                            data-portal-trigger="true"
                            onClick={(e) => {
                              console.log('Item:', item);
                              setAnchorEl(e.currentTarget);
                              setOpenMenuId(openMenuId === item.id ? null : item.id);
                            }}
                            className="flex items-center hover:text-primary-900"
                          >
                            更多 <ChevronDown size={14} className="ml-0.5" />
                          </button>
                          
                          {openMenuId === item.id && anchorEl && createPortal(
                            <div 
                              data-portal-menu="true"
                              style={getMenuPortalStyle(anchorEl)}
                              className="w-48 bg-white border border-gray-200 rounded-xl shadow-2xl z-[9999] py-1 text-center overflow-y-auto overscroll-contain divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100"
                            >
                              <div className="flex flex-col">
                                {item.merchantStatus !== '热区已关停' && item.merchantStatus !== '已迁移' && (
                                  item.transactionStatus === '开启' ? (
                                    <button 
                                      onClick={() => {
                                        setConfirmModal({
                                          id: item.id,
                                          merchantName: item.merchantName,
                                          action: 'close'
                                        });
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-red-600 font-semibold text-sm text-left border-b border-gray-100"
                                    >
                                      关停交易
                                    </button>
                                  ) : (
                                    <button 
                                      onClick={() => {
                                        setConfirmModal({
                                          id: item.id,
                                          merchantName: item.merchantName,
                                          action: 'open'
                                        });
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-green-600 font-semibold text-sm text-left border-b border-gray-100"
                                    >
                                      开启交易
                                    </button>
                                  )
                                )}
                                
                                {item.auditStatus.trim() === '未提交' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '待预检' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '预检中' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '预检驳回' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看驳回原因</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审中' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">审核状态更新</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审驳回' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看驳回原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">补充驳回原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '终审拒绝' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查看拒绝原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">补充拒绝原因</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '待签约' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查询签约链接</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">签约状态查询</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left" onClick={() => { setModifyPhoneMerchant(item); setOpenMenuId(null); }}>修改签约手机号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">查询修改状态</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">退款密码重置</button>
                                  </>
                                )}
                                {item.auditStatus.trim() === '审核通过' && (
                                  <>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-red-500 text-sm text-left border-b border-gray-100">清除商户</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100">修改账号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100">登录密码重置</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left border-b border-gray-100">退款密码重置</button>
                                    <button 
                                      onClick={() => {
                                        const meets9030 = item.channel === '易生' || item.channel === '乐刷';
                                        setD0OpenModal({ merchant: item, meets9030 });
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-blue-600 text-sm text-left border-b border-gray-100 font-medium"
                                    >
                                      开启D0交易
                                    </button>
                                    <button 
                                      onClick={() => {
                                        const meets3090 = item.d0ApplySource === '商户申请' || item.d0ApplySource === '业务协助';
                                        const reason = !meets3090 ? '该商户未发起D0申请，不满足3090审核条件' : undefined;
                                        setD0AuditModal({ merchant: item, meets3090, reason });
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full px-4 py-2 hover:bg-gray-50 text-purple-600 text-sm text-left border-b border-gray-100 font-medium"
                                    >
                                      审核D0交易
                                    </button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">更新三方资料</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">发起终端绑定</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">同步终端状态</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">发起终端解绑</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">更新三方子商户号</button>
                                    <button className="w-full px-4 py-2 hover:bg-gray-50 text-gray-700 text-sm text-left">刷新经纬度</button>
                                  </>
                                )}
                              </div>
                            </div>,
                            document.body
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={24} className="px-4 py-10 text-center text-gray-400 text-sm">暂无数据</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Wrapper */}
        <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200 bg-[#fbfcfd]">
          <div className="flex items-center text-xs text-gray-500 space-x-1">
            <span>{filteredData.length === 0 ? '0-0' : `${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, filteredData.length)}`} 共 {filteredData.length.toLocaleString()}条</span>
            <div className="flex items-center ml-4 space-x-1">
              <button 
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
              ><ChevronLeft size={14}/></button>
              {getPageNumbers().map((page, idx) =>
                typeof page === 'string' ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-gray-300">...</span>
                ) : (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`w-7 h-7 border border-gray-200 flex items-center justify-center rounded text-xs hover:bg-gray-50 ${
                      page === currentPage ? 'border-primary-600 bg-primary-600 text-white shadow-sm' : 'text-gray-500'
                    }`}
                  >{page}</button>
                )
              )}
              <button 
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="w-7 h-7 border border-gray-200 flex items-center justify-center rounded hover:bg-gray-50 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
              ><ChevronRight size={14}/></button>
            </div>
            
            <div className="flex items-center ml-4">
              <select 
                value={pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="border border-gray-200 rounded px-2 py-1 text-xs outline-none bg-white font-medium"
              >
                <option value={10}>10条/页</option>
                <option value={20}>20条/页</option>
                <option value={50}>50条/页</option>
              </select>
            </div>

            <div className="flex items-center ml-4 space-x-1">
              <span className="text-gray-400">跳至</span>
              <input 
                className="w-10 h-7 border border-gray-300 rounded text-center outline-none focus:border-primary-500 font-medium" 
                value={jumpPageInput}
                placeholder={String(currentPage)}
                onChange={(e) => setJumpPageInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={handleJumpKeyDown}
                onBlur={handleJumpPage}
              />
              <span className="text-gray-400">页</span>
            </div>
          </div>
        </div>
        {modifyPhoneMerchant && (
          <ModifyPhoneModal 
            merchant={modifyPhoneMerchant} 
            onClose={() => setModifyPhoneMerchant(null)} 
          />
        )}
        {detailMerchant && (
          <MerchantDetailModal
            merchant={detailMerchant}
            onClose={() => setDetailMerchant(null)}
          />
        )}
        <SyncThirdPartyModal
          open={syncModalOpen}
          onClose={() => {
            setSyncModalOpen(false);
          }}
          selectedMerchants={merchants.filter((m) => selectedIds.includes(m.id))}
        />
        <CsvImportModal
          open={csvImportOpen}
          onClose={() => setCsvImportOpen(false)}
          merchants={merchants}
          onBatchUpdate={(updated) => {
            // 批量覆盖更新系统商户数据（覆盖数据已含 coverTime/coverOperator/审核通过 等字段）
            setMerchants((prev) =>
              prev.map((m) => {
                const found = updated.find((u) => u.id === m.id);
                return found || m;
              })
            );
            if (updated.length > 0) {
              // 跳转至第一个被覆盖商户所在页，便于用户立即看到更新结果
              const firstIdx = filteredData.findIndex((m) => m.id === updated[0].id);
              if (firstIdx >= 0) {
                setCurrentPage(Math.floor(firstIdx / pageSize) + 1);
              }
            }
          }}
        />
        {confirmModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[10002] p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-[28px] shadow-2xl p-6 w-[440px] max-w-full text-center md:text-left border border-gray-100 animate-in zoom-in-95 duration-200">
              <h3 className="text-xl font-bold text-gray-900 mb-3 flex items-center justify-center md:justify-start gap-2">
                {confirmModal.action === 'close' ? (
                  <>
                    <span className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 shadow-sm">
                      <AlertCircle size={22} />
                    </span>
                    <span>确认关停交易？</span>
                  </>
                ) : (
                  <>
                    <span className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-sm">
                      <CheckCircle2 size={22} />
                    </span>
                    <span>确认开启交易？</span>
                  </>
                )}
              </h3>
              
              <div className="bg-slate-50 rounded-2xl p-4 mb-5 text-sm text-left text-gray-600 space-y-1.5 border border-slate-100">
                <div>
                  <span className="text-gray-400 font-medium text-xs">商户名: </span>
                  <span className="text-gray-800 font-semibold text-sm">{confirmModal.merchantName}</span>
                </div>
                <div>
                  <span className="text-gray-400 font-medium text-xs">确认提示: </span>
                  <span className="text-gray-700 text-sm">
                    {confirmModal.action === 'close' 
                      ? '关停后该商户将无法进行交易业务，请确认是否操作。' 
                      : '开启后将恢复该商户的交易业务，请确认是否操作。'}
                  </span>
                </div>
              </div>
              
              <div className="flex justify-end gap-3 font-medium">
                <button 
                  onClick={() => setConfirmModal(null)} 
                  className="px-5 py-2.5 rounded-full border border-gray-300 hover:bg-slate-50 text-gray-700 text-sm font-semibold transition-all shadow-sm"
                >
                  取消
                </button>
                <button 
                  onClick={() => {
                    const { id, action } = confirmModal;
                    if (action === 'close') {
                      handleStatusChange(id, '已关停', '关闭');
                    } else {
                      handleStatusChange(id, '正常', '开启');
                    }
                    setConfirmModal(null);
                  }}
                  className={`px-5 py-2.5 rounded-full text-white text-sm font-semibold shadow-sm transition-all ${
                    confirmModal.action === 'close' 
                      ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-200' 
                      : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200'
                  }`}
                >
                  确认
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 开启D0交易弹窗 */}
        {d0OpenModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-[480px] max-w-full border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                  <Info size={18} />
                </span>
                开启D0交易确认
              </h3>
              
              <div className="bg-slate-50 rounded-xl p-4 mb-4 space-y-2 border border-slate-100">
                <div className="text-sm">
                  <span className="text-gray-400 font-medium">商户名称: </span>
                  <span className="text-gray-800 font-semibold">{d0OpenModal.merchant.merchantName}</span>
                </div>
                <div className="text-sm">
                  <span className="text-gray-400 font-medium">所属通道: </span>
                  <span className="text-gray-800 font-semibold">{d0OpenModal.merchant.channel}</span>
                </div>
              </div>

              <div className={`rounded-xl p-4 mb-5 border ${d0OpenModal.meets9030 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className="flex items-start gap-2">
                  {d0OpenModal.meets9030 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <span className={`font-semibold ${d0OpenModal.meets9030 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {d0OpenModal.meets9030 ? '符合9030政策' : '不符合9030政策'}
                    </span>
                    <p className="text-gray-600 mt-1 leading-relaxed">
                      {d0OpenModal.meets9030 
                        ? '该商户满足9030的政策要求，可以直接开通D0交易。'
                        : '该商户可能不满足9030的政策要求，请谨慎操作，建议核实后再进行开通。'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setD0OpenModal(null)} 
                  className="px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
                >
                  取消
                </button>
                <button 
                  onClick={() => {
                    setD0OpenModal(null);
                    alert('D0交易开通成功！');
                  }}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
                >
                  确认开通
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 审核D0交易弹窗 */}
        {d0AuditModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-[480px] max-w-full border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                  <Info size={18} />
                </span>
                审核D0交易
              </h3>
              
              <div className="bg-slate-50 rounded-xl p-4 mb-4 space-y-2 border border-slate-100">
                <div className="text-sm">
                  <span className="text-gray-400 font-medium">商户名称: </span>
                  <span className="text-gray-800 font-semibold">{d0AuditModal.merchant.merchantName}</span>
                </div>
                <div className="text-sm">
                  <span className="text-gray-400 font-medium">D0申请来源: </span>
                  <span className="text-gray-800 font-semibold">{d0AuditModal.merchant.d0ApplySource || '--'}</span>
                </div>
              </div>

              {d0AuditModal.meets3090 ? (
                <div className="rounded-xl p-4 mb-5 border bg-emerald-50 border-emerald-200">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <span className="font-semibold text-emerald-700">满足3090审核条件</span>
                      <p className="text-gray-600 mt-1 leading-relaxed">
                        该商户已通过「商户申请」或「业务员协助」发起D0开通申请，符合3090审核条件，可以继续审核。
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl p-4 mb-5 border bg-rose-50 border-rose-200">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <span className="font-semibold text-rose-700">不满足3090审核条件</span>
                      <p className="text-gray-600 mt-1 leading-relaxed">
                        {d0AuditModal.reason || '该商户未发起D0申请，无法进行审核操作。'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setD0AuditModal(null)} 
                  className="px-5 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
                >
                  取消
                </button>
                {d0AuditModal.meets3090 ? (
                  <button 
                    onClick={() => {
                      setD0AuditModal(null);
                      alert('D0交易审核通过！');
                    }}
                    className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium transition-colors"
                  >
                    确认审核
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setD0AuditModal(null);
                      alert('审核已拦截：该商户不满足3090条件，请先发起D0申请。');
                    }}
                    className="px-5 py-2 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium transition-colors"
                  >
                    拦截审核
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
