import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import {
  X,
  PencilLine,
  AlertCircle,
  AlertTriangle,
  Lock,
  Eye,
  ZoomIn,
  Upload,
  Check,
  RefreshCw,
  Search,
  ChevronDown,
  Calendar as CalendarIcon,
} from 'lucide-react';
import type { Merchant } from '../../pages/Merchant/MerchantList';
import { useAuthStore } from '../../store/useAuthStore';
import { appendStatusUpdateRecord, saveMerchantOverride, formatNow, appendInfoChangeReviewRecord, updateInfoChangeReviewRecord } from '../../utils/merchantStorage';
import { getMerchantSignupActivity } from '../../utils/merchantActivity';
import { CascaderOption } from '../ui/Cascader';
import M3Select from '../ui/M3Select';

interface Props {
  merchant: Merchant;
  onClose: () => void;
  onSaved?: (updated: Merchant) => void;
}

type TabKey = 'basic' | 'contract' | 'settlement' | 'subject' | 'rate' | 'attachment';

/** 切换通道弹窗新通道入网信息模块（文档第四章从表分区） */
export type EnrollModule = 'business' | 'basic' | 'legal' | 'settlement' | 'corporate' | 'rate' | 'attach' | 'extra';

/** 字段配置 */
export interface FieldDef {
  key: string;
  label: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  type?: 'text' | 'select' | 'textarea' | 'dateRange' | 'searchSelect' | 'regionCascader' | 'image';
  options?: string[];
  colSpan?: number;
  /** 所属入网信息模块（切换通道弹窗分组用） */
  module?: EnrollModule;
  /** 跨字段条件显隐：传入当前 values，返回 true 时展示（切换通道弹窗按账户类型/是否开卡联动） */
  visibleWhen?: (values: Record<string, string>) => boolean;
}

/** 通用/兴业自收单基本信息核心字段 */
const BASIC_MAIN_FIELDS: FieldDef[] = [
  { key: 'id', label: '商户ID', disabled: true },
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'merchantNature', label: '商户性质', type: 'select', options: ['个体户', '企业', '个人', '其他'], disabled: true },
  { key: 'aggregatedMerchantId', label: '聚合商户号', disabled: true },
  { key: 'thirdPartyMerchantId', label: '三方商户号' },
  { key: 'salesPersonPhone', label: '业务员手机号', disabled: true },
  { key: 'auditStatus', label: '审核状态', disabled: true },
  { key: 'networkTime', label: '入网时间', disabled: true },
  { key: 'wechatMerchantId', label: '微信子商户号', disabled: true },
  { key: 'alipayMerchantId', label: '支付宝子商户号', disabled: true },
  { key: 'channel', label: '所属通道', disabled: true },
];

const BASIC_OTHER_FIELDS: FieldDef[] = [
  { key: 'signupActivity', label: '报名银行活动', disabled: true },
  { key: 'businessHours', label: '营业时间', disabled: true },
  { key: 'category1', label: '一级类目', disabled: true },
  { key: 'category2', label: '二级类目', disabled: true },
  { key: 'expansionMethod', label: '拓展方式', disabled: true },
  { key: 'serviceProviderCode', label: '服务商编号', disabled: true },
];

const CONTRACT_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'registeredName', label: '注册名称', disabled: true },
  { key: 'legalPerson', label: '法人姓名', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
  { key: 'merchantRegion', label: '商户区域', disabled: true },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2, disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', disabled: true },
  { key: 'contactPhone', label: '联系人电话', disabled: true },
];

const SETTLEMENT_FIELDS: FieldDef[] = [
  { key: 'bankName', label: '银行', disabled: true },
  { key: 'unionPayCode', label: '联行号', disabled: true },
  { key: 'branchName', label: '支行名称', disabled: true },
  { key: 'branchRegion', label: '支行所在区域', disabled: true },
  { key: 'accountHolderName', label: '开户人名称', disabled: true },
  { key: 'accountType', label: '账号类型', type: 'select', options: ['对私法人', '对公'], disabled: true },
  { key: 'accountNumber', label: '帐号', disabled: true },
  { key: 'idType', label: '证件类型', type: 'select', options: ['身份证', '护照', '其他'], disabled: true },
  { key: 'idNumber', label: '证件号', disabled: true },
  { key: 'reservedPhone', label: '预留电话', disabled: true },
  { key: 'idAddress', label: '证件地址', colSpan: 2, disabled: true },
];

export const IMAGE_MATERIALS = [
  { key: 'businessLicenseImg', label: '营业执照', icon: '📄', gradient: 'from-sky-100 to-blue-200', iconColor: 'text-blue-600' },
  { key: 'storefrontImg', label: '门头照', icon: '🏪', gradient: 'from-emerald-100 to-teal-200', iconColor: 'text-emerald-600' },
  { key: 'cashierImg', label: '收银台照', icon: '🛒', gradient: 'from-amber-100 to-orange-200', iconColor: 'text-amber-600' },
  { key: 'interiorImg', label: '店内环境照', icon: '🪑', gradient: 'from-violet-100 to-purple-200', iconColor: 'text-violet-600' },
  { key: 'idCardFrontImg', label: '身份证正面照', icon: '🪪', gradient: 'from-red-100 to-pink-200', iconColor: 'text-red-600' },
  { key: 'idCardBackImg', label: '身份证反面照', icon: '🪪', gradient: 'from-gray-100 to-slate-200', iconColor: 'text-slate-600' },
  { key: 'handHeldIdCardImg', label: '手持身份证照片（选填）', icon: '🤳', gradient: 'from-rose-100 to-pink-200', iconColor: 'text-rose-600', optional: true },
  { key: 'policyNoticeImg', label: '手持政策告知书', icon: '📋', gradient: 'from-rose-100 to-pink-200', iconColor: 'text-rose-600', optional: true },
  { key: 'supplementImg', label: '补充资料', icon: '📎', gradient: 'from-slate-100 to-gray-300', iconColor: 'text-slate-600', optional: true },
];

/**
 * 经营信息（文档第四章 4.1 章节）「✓ = 必填并展示，✗ = 不展示」；个人性质无此分区（调用方按 nature 过滤）。
 * 仅用于「切换通道」新入网场景：字段为必填、可由商户补充，与变更页只读展示相区分。
 */
const BUSINESS_INFO_TEMPLATE: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码' },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称' },
  { key: 'category2', label: '主营业务' },
  { key: 'registeredCapital', label: '注册资本' },
  { key: 'registeredRegion', label: '注册区域', type: 'regionCascader' },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2 },
];

// 各渠道「✓」字段（营业执照图片 businessLicenseImg 作为附件，统一必填，见 IMAGE_MATERIALS）
const BUSINESS_INFO_REQUIRED: Record<string, string[]> = {
  易生: ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'category2', 'registeredCapital', 'registeredRegion', 'registeredAddress'],
  国通: ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'category2', 'registeredCapital', 'registeredAddress'],
  '国通-GY': ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'category2', 'registeredCapital', 'registeredAddress'],
  银盛: ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'category2', 'registeredCapital', 'registeredAddress'],
  拉卡拉: ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'category2', 'registeredCapital', 'registeredAddress'],
  平安自收单: ['licenseLegalPerson', 'businessLicense', 'licenseExpiry', 'registeredName', 'registeredCapital', 'registeredAddress'],
  兴业自收单: ['businessLicense', 'licenseExpiry', 'registeredName', 'registeredAddress'],
};

function buildBusinessInfoFields(channel: string): FieldDef[] {
  const requiredKeys = BUSINESS_INFO_REQUIRED[channel] || [];
  return BUSINESS_INFO_TEMPLATE.filter((f) => requiredKeys.includes(f.key)).map((f) => ({ ...f, required: true }));
}

/**
 * 按「渠道 + 商户性质」返回该渠道「从表进件字段」（文档第四章），每项带 module 标记；
 * 供切换通道弹窗按 8 大模块（经营/基础/法人/结算/对公/费率/附件/附加）分组，字段与文档从表一致。
 */
export function getChannelFieldList(channel: string, nature: string): FieldDef[] {
  const isHuaxiaGT = channel === '华夏自收单-GT';
  const isYisheng = channel === '易生';
  const isYinsheng = channel === '银盛';
  const isGuotong = channel === '国通' || channel === '国通-GY';
  const isLakala = channel === '拉卡拉';
  const isXingye = channel === '兴业自收单';
  const isPingAn = channel === '平安自收单';
  const isPersonal = (nature || '').trim() === '个人';
  const isEnterprise = (nature || '').trim() === '企业';
  const dedupe = (list: FieldDef[]): FieldDef[] => {
    const seen = new Set<string>();
    return list.filter((f) => (seen.has(f.key) ? false : (seen.add(f.key), true)));
  };
  const f = (key: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, ...extra });

  // 华夏自收单-GT 不在六通道文档内，沿用既有专属配置（补充 module 标记）
  if (isHuaxiaGT) {
    return dedupe([
      ...HUAXIA_BUSINESS_FIELDS.map((x) => ({ ...x, module: 'business' as EnrollModule })),
      ...HUAXIA_BASIC_FIELDS.map((x) => ({ ...x, module: 'basic' as EnrollModule })),
      ...HUAXIA_LEGAL_FIELDS.map((x) => ({ ...x, module: 'legal' as EnrollModule })),
      ...HUAXIA_SETTLEMENT_FIELDS.map((x) => ({ ...x, module: 'settlement' as EnrollModule })),
      ...HUAXIA_RATE_FIELDS.map((x) => ({ ...x, module: 'rate' as EnrollModule })),
      ...HUAXIA_EXTRA_FIELDS.map((x) => ({ ...x, module: 'extra' as EnrollModule })),
    ]);
  }

  // 4.1 经营信息（个人无此分区）
  const business: FieldDef[] = isPersonal ? [] : buildBusinessInfoFields(channel);

  // 4.2 基础信息
  const basic: FieldDef[] = [
    f('merchantName', '商户名称', { required: true, disabled: isPingAn || isXingye }),
    f('operatingName', '经营名称', { required: true }),
    f('category1', '所属行业', { type: 'searchSelect', required: true }),
    f('merchantRegion', '所属区域', { type: 'regionCascader', required: true }),
    f('actualAddress', '实际经营地址', { colSpan: 2, required: true }),
  ];
  if (isEnterprise && (isYisheng || isGuotong || isYinsheng)) basic.push(f('companyScale', '公司规模', { type: 'select', options: ['0-50人', '50-100人', '100以上'], required: true }));
  if (isGuotong || isYinsheng || isLakala || isPingAn) basic.push(f('contactEmail', '联系邮箱', { required: true }));
  if (isGuotong && isPersonal) basic.push(f('businessType', '经营类型', { type: 'select', options: ['个人'], required: true }));
  if (isXingye && nature === '个体户') basic.push(f('businessType', '经营类型', { disabled: true, required: true }));
  if (isPingAn || isXingye) basic.push(f('category2', '主营业务', { required: true }));
  if (isPingAn) {
    basic.push(f('merchantQualification', '商户资质', { type: 'select', options: ['普通商户', '连锁商户', '小微商户'], required: true }));
    basic.push(f('storeLocation', '门店所在位置', { type: 'select', options: ['门店', '商场专柜', '市场摊位'], required: true }));
    basic.push(f('businessLand', '营业用地', { type: 'select', options: ['自有', '租赁'], required: true }));
  }

  // 4.3 法人信息
  const legal: FieldDef[] = [
    f('legalPerson', '法人姓名', { required: true }),
    f('idNumber', '法人身份证号', { required: true, disabled: isPersonal }),
    f('idCardExpiry', '证件有效期', { type: 'dateRange', required: true }),
    f('contactPhone', '法人手机号', { required: true }),
  ];

  // 4.4 结算信息（按账户类型 / 是否开卡 分支）
  const settlement: FieldDef[] = [];
  const acctOpts = isXingye ? ['对私法人'] : isPingAn ? ['对公', '对私法人'] : isLakala ? ['对公', '对私法人', '对私非法人'] : ['对公', '对私法人', '对私非法人', '个人对私'];
  const privateTypes = acctOpts.filter((o) => o !== '对公');
  const visPrivate = (v: Record<string, string>) => privateTypes.includes(v.accountType);
  const visPublic = (v: Record<string, string>) => v.accountType === '对公';
  const visPrivateIllegal = (v: Record<string, string>) => v.accountType === '对私非法人';
  const visNoOpenCard = (v: Record<string, string>) => v.needOpenCard === '否';

  settlement.push(f('accountType', '账户类型', { type: 'select', options: acctOpts, required: true }));
  // 兴业：是否需开卡 决定 开户行/账户信息 显隐，并固定所属总行
  if (isXingye) {
    settlement.push(f('needOpenCard', '是否需开卡', { type: 'select', options: ['是', '否'], required: true }));
    settlement.push(f('totalLine', '所属总行', { disabled: true }));
    settlement.push(f('branchName', '开户支行名称', { required: true, visibleWhen: visNoOpenCard }));
    settlement.push(f('accountHolderName', '账户名称', { required: true, visibleWhen: visNoOpenCard }));
    settlement.push(f('accountNumber', '账号', { required: true, visibleWhen: visNoOpenCard }));
  } else {
    settlement.push(f('branchName', '开户支行名称', { required: true }));
    settlement.push(f('accountHolderName', '账户名称', { required: true }));
    settlement.push(f('accountNumber', '账号', { required: true }));
  }
  // 证件号（对私）
  if (isYisheng || isGuotong || isYinsheng || isLakala) {
    settlement.push(f('settleIdType', '证件类型', { type: 'select', options: ['身份证', '护照', '其他'], required: true, visibleWhen: visPrivate }));
    settlement.push(f('settleIdNumber', '证件号', { required: true, visibleWhen: visPrivate }));
  }
  // 银行预留手机号
  if (isYisheng || isGuotong || isYinsheng) settlement.push(f('reservedPhone', '银行预留手机号', { required: true, visibleWhen: visPrivate }));
  else if (isLakala) settlement.push(f('reservedPhone', '银行预留手机号', { required: true }));
  else if (isXingye) settlement.push(f('reservedPhone', '银行预留手机号', { required: true, visibleWhen: visNoOpenCard }));
  // 开户许可证（对公）
  if (isYisheng || isGuotong || isYinsheng || isLakala || isPingAn || isXingye) {
    settlement.push(f('openAccountLicense', '开户许可证', { required: true, visibleWhen: visPublic }));
  }
  // 银行卡照片 / 正面 / 反面 / 号面（对私）
  if (isYisheng) settlement.push(f('bankCardPhoto', '银行卡照片', { type: 'image', required: true, visibleWhen: visPrivate }));
  if (isGuotong || isYinsheng) {
    settlement.push(f('bankCardFront', '银行卡正面', { type: 'image', required: true, visibleWhen: visPrivate }));
    settlement.push(f('bankCardBack', '银行卡反面', { type: 'image', required: true, visibleWhen: visPrivate }));
  }
  if (isLakala || isPingAn) settlement.push(f('bankCardNumberFace', '银行卡号面', { required: true, visibleWhen: visPrivate }));
  if (isXingye) settlement.push(f('bankCardNumberFace', '银行卡号面', { type: 'image', required: true, visibleWhen: visNoOpenCard }));
  // 清算授权书（对私非法人）
  if (isYisheng || isGuotong || isYinsheng || isLakala) settlement.push(f('clearingAuth', '清算授权书', { type: 'image', required: true, visibleWhen: visPrivateIllegal }));
  // 手持清算授权书（对私非法人，仅国通/银盛）
  if (isGuotong || isYinsheng) settlement.push(f('handClearingAuth', '手持清算授权书', { type: 'image', required: true, visibleWhen: visPrivateIllegal }));
  // 结算人身份证（对私非法人）
  if (isYisheng || isGuotong || isYinsheng || isLakala) settlement.push(f('settlerIdCard', '结算人身份证', { type: 'image', required: true, visibleWhen: visPrivateIllegal }));
  // 结算人证件有效期（对私非法人，仅国通/银盛/拉卡拉）
  if (isGuotong || isYinsheng || isLakala) settlement.push(f('settlerIdValidity', '结算人证件有效期', { required: true, visibleWhen: visPrivateIllegal }));
  // 开户行所在省市
  if (isYinsheng || isLakala || isPingAn || isXingye) settlement.push(f('bankProvinceCity', '开户行所在省市', { required: true }));

  // 4.5 对公信息（仅企业性质的易生/国通/银盛有）
  const corporate: FieldDef[] = [];
  if (isEnterprise && (isYisheng || isGuotong || isYinsheng)) {
    corporate.push(f('corpBranchName', '开户支行', { required: true }));
    corporate.push(f('corpAccountName', '账户名称', { required: true }));
    corporate.push(f('corpAccountNumber', '账号', { required: true }));
    if (isYinsheng) {
      corporate.push(f('openAccountPermit', '开户许可证', { required: true }));
      corporate.push(f('corpBankRegion', '账户开户行地区', { required: true }));
    }
  }

  // 4.6 费率信息（各通道固定值，只读展示）
  const rate: FieldDef[] = [];
  // 结算周期选项：易生/国通/银盛/拉卡拉 → D0、D1、T1；平安自收单/兴业自收单 → D1、T1
  const cycleOpts = isYisheng || isGuotong || isYinsheng || isLakala ? ['D0', 'D1', 'T1'] : isPingAn || isXingye ? ['D1', 'T1'] : ['D0', 'D1', 'T1'];
  rate.push(f('settlementCycle', '结算周期', { type: 'select', options: cycleOpts, required: true }));
  rate.push(f('wechatRate', '微信费率', { disabled: true }));
  rate.push(f('alipayRate', '支付宝费率', { disabled: true }));
  if (['国通', '国通-GY', '银盛', '易生', '拉卡拉'].includes(channel)) {
    rate.push(f('unionpayDebitUnder1000', '云闪付1000以下借记卡费率', { disabled: true }));
    rate.push(f('unionpayDebitUnderCap', '云闪付1000以下借记卡封顶', { disabled: true }));
    rate.push(f('unionpayCreditUnder1000', '云闪付1000以下信用卡费率', { disabled: true }));
    rate.push(f('unionpayDebitOver1000', '云闪付1000以上借记卡费率', { disabled: true }));
    rate.push(f('unionpayDebitOverCap', '云闪付1000以上借记卡封顶', { disabled: true }));
    rate.push(f('unionpayCreditOver1000', '云闪付1000以上信用卡费率', { disabled: true }));
  } else if (channel === '平安自收单') {
    rate.push(f('pinganDebitQrRate', '平安借记卡二维码费率', { disabled: true }));
    rate.push(f('pinganCreditQrRate', '平安贷记卡二维码费率', { disabled: true }));
    rate.push(f('unionpayDebitQrRate', '云闪付借记卡二维码费率', { disabled: true }));
    rate.push(f('unionpayCreditQrRate', '云闪付贷记卡费率', { disabled: true }));
  } else if (channel !== '兴业自收单') {
    rate.push(f('unionpayRate', '云闪付费率', { disabled: true }));
  }

  // 4.8 附加信息
  const extra: FieldDef[] = [];
  if (isYisheng || isGuotong || isYinsheng || isLakala) {
    extra.push(f('cooperativeBankBranch', '合作银行支行'));
    extra.push(f('bankManagerName', '银行客户经理姓名', { required: true }));
    extra.push(f('bankManagerNo', '银行客户经理工号', { required: true }));
  }
  if (isPingAn) extra.push(f('cooperativeBranch', '合作分行', { required: true, disabled: true }));

  const modules: Record<EnrollModule, FieldDef[]> = { business, basic, legal, settlement, corporate, rate, attach: [], extra };
  const order: EnrollModule[] = ['business', 'basic', 'legal', 'settlement', 'corporate', 'rate', 'attach', 'extra'];
  const list: FieldDef[] = [];
  order.forEach((mk) => (modules[mk] || []).forEach((fl) => list.push({ ...fl, module: mk })));
  return list;
}

/** 变更页字段初始值（与组件内 useState 初始化逻辑一致），供切换通道弹窗复用生成默认入网信息。 */
export function getChangeInitValues(merchant: Merchant): Record<string, string> {
  const init: Record<string, string> = {};
  init.id = merchant.id || '';
  init.merchantName = merchant.merchantName || '';
  init.operatingName = merchant.operatingName || merchant.merchantName || '';
  init.merchantNature = merchant.channel === '华夏自收单-GT' ? '个体户' : (merchant.merchantNature || '个体户');
  init.aggregatedMerchantId = merchant.aggregatedMerchantId || '';
  init.thirdPartyMerchantId = merchant.thirdPartyMerchantId || '';
  init.salesPersonPhone = merchant.salesPersonPhone || merchant.duoxinbaoAccount || '13800000301';
  init.auditStatus = merchant.auditStatus || '审核通过';
  init.networkTime = merchant.onboardingTime || '2026-08-05 09:00:00';
  init.wechatMerchantId = merchant.wechatMerchantId || '';
  init.alipayMerchantId = merchant.alipayMerchantId || '';
  init.channel = merchant.channel || '';
  init.signupActivity = getMerchantSignupActivity(merchant);
  init.businessHours = '09:00 - 22:00';
  init.category1 = merchant.category1 || '5812-餐馆 (餐饮)';
  init.category2 = merchant.category2 || '综合零售';
  init.expansionMethod = '自主拓展';
  init.serviceProviderCode = 'SP2026001';
  init.businessLicense = merchant.businessLicense || '91440101MA5DEMPL01';
  init.registeredName = merchant.registeredName || merchant.operatingName || merchant.merchantName || '';
  init.legalPerson = merchant.legalPerson || merchant.contactPerson || '';
  init.licenseLegalPerson = merchant.legalPerson || merchant.contactPerson || '';
  init.registeredAddress = merchant.registeredAddress || merchant.actualAddress || '广东省广州市天河区天河路123号首层';
  init.merchantRegion = merchant.merchantRegion || '广东省-广州市-天河区';
  init.actualAddress = merchant.actualAddress || '广东省广州市天河区天河路123号';
  init.businessType = merchant.businessType || merchant.merchantNature || '个体户';
  init.merchantPhone = merchant.contactPhone || '';
  init.licenseExpiry = formatValidityDisplay(merchant.licenseExpiry, '2023-01-01 ~ 长期');
  init.idCardExpiry = formatValidityDisplay(merchant.idCardExpiry, '2023-01-01 ~ 2043-01-01');
  init.contactPhone = merchant.contactPhone || '13800000301';
  init.registeredCapital = '100万元';
  init.companyScale = merchant.companyScale || '0-50人';
  init.contactEmail = (merchant as any).contactEmail || 'merchant@dxcl.com';
  init.settlementType = merchant.settlementType || 'T1';
  init.idNumber = merchant.idNumber || '410101199001011234';
  init.bankRemark = '华夏自收单-GT商户进件专审备注信息';
  init.accountType = merchant.accountType || '对私法人';
  init.branchName = merchant.branchName || '华夏银行洛阳分行营业部';
  init.accountHolderName = merchant.accountHolderName || merchant.legalPerson || merchant.contactPerson || '';
  init.accountNumber = merchant.accountNumber || '6217003800001234567';
  init.reservedPhone = merchant.reservedPhone || merchant.contactPhone || '13800000301';
  init.settlementCycle = 'T1';
  init.wechatRate = '0.38%';
  init.alipayRate = '0.38%';
  init.unionpayDebitUnder1000 = '0.38%';
  init.unionpayCreditUnder1000 = '0.38%';
  init.unionpayDebitOver1000 = '0.46%';
  init.unionpayCreditOver1000 = '0.60%';
  init.unionpayDebitUnderCap = '20元';
  init.unionpayDebitOverCap = '20元';
  init.pinganDebitQrRate = '0.46%';
  init.pinganCreditQrRate = '0.6%';
  init.unionpayDebitQrRate = '0.46%';
  init.unionpayCreditQrRate = '0.6%';
  init.bankName = merchant.bankName || '华夏银行';
  init.unionPayCode = merchant.unionPayCode || '304100000001';
  init.branchRegion = merchant.branchRegion || '河南省-洛阳市-洛龙区';
  init.idType = merchant.idType || '身份证';
  init.idAddress = merchant.idAddress || merchant.actualAddress || '';
  init.registeredRegion = (merchant as any).registeredRegion || merchant.merchantRegion || '广东省-广州市-天河区';
  init.cooperativeBankBranch = (merchant as any).cooperativeBankBranch || '中国银行广州天河支行';
  init.bankManagerName = (merchant as any).bankManagerName || '李经理';
  init.bankManagerNo = (merchant as any).bankManagerNo || 'BM2026001';
  // 结算信息（4.4）字段
  init.settleIdType = merchant.idType || '身份证';
  init.settleIdNumber = merchant.idNumber || '410101199001011234';
  init.bankProvinceCity = (merchant as any).bankProvinceCity || '广东省-广州市';
  init.totalLine = '兴业银行';
  init.needOpenCard = '否';
  init.openAccountLicense = 'J1234567890';
  init.bankCardPhoto = '已上传';
  init.bankCardFront = '已上传';
  init.bankCardBack = '已上传';
  init.bankCardNumberFace = '已上传';
  init.clearingAuth = '已上传';
  init.handClearingAuth = '已上传';
  init.settlerIdCard = '已上传';
  init.settlerIdValidity = '2023-01-01 ~ 2043-01-01';
  // 对公信息（4.5）新增字段
  init.corpBranchName = (merchant as any).corpBranchName || '中国银行广州天河支行';
  init.corpAccountName = (merchant as any).corpAccountName || merchant.legalPerson || '某企业';
  init.corpAccountNumber = (merchant as any).corpAccountNumber || '6222021001001234567';
  init.openAccountPermit = (merchant as any).openAccountPermit || '已上传';
  init.corpBankRegion = (merchant as any).corpBankRegion || '广东省-广州市';
  // 费率信息（4.6）新增字段
  init.debitCap = '20 元';
  init.pinganQrRate = '借记 0.38% / 贷记 0.6%';
  init.unionpayRate = '分 1000 上/下';
  // 基础信息（4.2）平安专属
  init.merchantQualification = (merchant as any).merchantQualification || '普通商户';
  init.storeLocation = (merchant as any).storeLocation || '门店';
  init.businessLand = (merchant as any).businessLand || '租赁';
  init.cooperativeBranch = (merchant as any).cooperativeBranch || '平安银行郑州分行';
  return init;
}

// ==================== 华夏自收单-GT 专属模块字段配置 ====================
// 模块一：经营信息（主体信息子模块 - 全部可编辑）
const HUAXIA_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码' },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称' },
  { key: 'category2', label: '主营业务' },
  { key: 'registeredCapital', label: '注册资本(万元)' },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2 },
];

// 模块二：商户基础信息（主体信息子模块 - 全部可编辑）
const HUAXIA_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'category1', label: '所属行业', type: 'searchSelect' },
  { key: 'merchantRegion', label: '所属区域', type: 'regionCascader' },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2 },
  { key: 'companyScale', label: '公司规模', type: 'select', options: ['0-50人', '50-100人', '100以上'] },
  { key: 'contactEmail', label: '联系邮箱' },
];

// 模块三：法人信息（主体信息子模块 - 全部可编辑）
const HUAXIA_LEGAL_FIELDS: FieldDef[] = [
  { key: 'legalPerson', label: '法人姓名' },
  { key: 'idNumber', label: '法人身份证号' },
  { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange' },
  { key: 'contactPhone', label: '法人手机号' },
];

// 模块七：附加信息（主体信息子模块 - 全部可编辑）
const HUAXIA_EXTRA_FIELDS: FieldDef[] = [
  { key: 'bankRemark', label: '银行备注', colSpan: 2 },
];

// 结算信息：对私法人结算（全部可编辑）
const HUAXIA_SETTLEMENT_FIELDS: FieldDef[] = [
  { key: 'accountType', label: '账户类型' },
  { key: 'branchName', label: '开户支行名称', type: 'searchSelect' },
  { key: 'accountHolderName', label: '账户名称' },
  { key: 'accountNumber', label: '帐号' },
  { key: 'reservedPhone', label: '银行预留手机号' },
];

// 费率信息（不可编辑，保持只读置灰）
const HUAXIA_RATE_FIELDS: FieldDef[] = [
  { key: 'settlementCycle', label: '结算周期', disabled: true },
  { key: 'wechatRate', label: '微信费率', disabled: true },
  { key: 'alipayRate', label: '支付宝费率', disabled: true },
  { key: 'unionpayDebitUnder1000', label: '云闪付1000以下借记卡费率', disabled: true },
  { key: 'unionpayCreditUnder1000', label: '云闪付1000以下贷记卡费率', disabled: true },
  { key: 'unionpayDebitOver1000', label: '云闪付1000以上借记卡费率', disabled: true },
  { key: 'unionpayCreditOver1000', label: '云闪付1000以上贷记卡费率', disabled: true },
];

// 华夏GT 8类附件图文卡片（不可编辑，仅供查看与放大）
const HUAXIA_ATTACHMENTS = [
  { name: '收银台', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
  { name: '内部环境照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
  { name: '门头照', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
  { name: '尽调材料一', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
  { name: '尽调材料二', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
  { name: '尽调材料三', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
  { name: '手持告知书', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: false },
  { name: '特殊行业许可证', src: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400', optional: true },
];

const DEFAULT_IMAGE_MAP: Record<string, string> = {
  businessLicenseImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  idCardFrontImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  idCardBackImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  settlementCardImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  // 易生渠道：法人/附件类资料占位图
  handHeldIdCardImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  cashierImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  interiorImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  storefrontImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  doorPlateImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  surveyMaterial1Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  surveyMaterial2Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  clearingAuthImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  specialLicenseImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  // 银盛渠道：附件类资料占位图
  rentalContractImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  policyNoticeImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  supplement1Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  supplement2Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  supplement3Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  // 国通渠道：附件类资料占位图
  settlerCashierImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  settlerStorefrontImg: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  surveyMaterial3Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
  surveyMaterial4Img: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400',
};

// ==================== 易生渠道 专属字段配置 ====================
// 模块一：经营信息（仅非个人性质商户展示；营业执照照片单独展示）
const YISHENG_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名', disabled: true },
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称', disabled: true },
  { key: 'category2', label: '主营业务' },
  { key: 'registeredCapital', label: '注册资本' },
  { key: 'registeredRegion', label: '注册区域', type: 'regionCascader', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
];

// 模块二：商户基本信息
const YISHENG_MERCHANT_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称', disabled: true },
  { key: 'operatingName', label: '经营名称', disabled: true },
  { key: 'category1', label: '所属行业', type: 'searchSelect', disabled: true },
  { key: 'merchantRegion', label: '商户区域', type: 'regionCascader', disabled: true },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2, disabled: true },
  { key: 'companyScale', label: '公司规模', type: 'select', options: ['0-50人', '50-100人', '100以上'] },
];

// 模块五：附加信息（可编辑）
const YISHENG_EXTRA_FIELDS: FieldDef[] = [
  { key: 'cooperativeBankBranch', label: '合作银行支行', type: 'searchSelect', colSpan: 2 },
  { key: 'bankManagerName', label: '银行客户经理姓名' },
  { key: 'bankManagerNo', label: '银行客户经理工号' },
];

/** 易生-法人证件照片（可更换） */
const YISHENG_LEGAL_PHOTOS = [
  { key: 'idCardFrontImg', label: '身份证人像面' },
  { key: 'idCardBackImg', label: '身份证国徽面' },
  { key: 'handHeldIdCardImg', label: '手持身份证照片（选填）' },
];

/**
 * 易生-附件信息（8 类，可更换）
 * enterpriseRequired：企业性质商户必填
 */
const YISHENG_ATTACHMENTS = [
  { key: 'cashierImg', label: '收银台' },
  { key: 'interiorImg', label: '内部环境照' },
  { key: 'storefrontImg', label: '营业场所门头照' },
  { key: 'doorPlateImg', label: '请上传门牌号', enterpriseRequired: true },
  { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
  { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
  { key: 'clearingAuthImg', label: '持清算授权书', optional: true },
  { key: 'specialLicenseImg', label: '特殊行业许可证', optional: true },
];

/** 合作银行支行常用数据（支持搜索） */
const COOPERATIVE_BANK_BRANCH_OPTIONS = [
  '中国银行广州天河支行',
  '中国农业银行郑州金水支行',
  '中国工商银行洛阳洛龙支行',
  '中国建设银行武汉江汉支行',
  '交通银行深圳福田支行',
  '招商银行杭州西湖支行',
  '中信银行成都锦江支行',
  '中国邮政储蓄银行西安雁塔支行',
  '兴业银行长沙芙蓉支行',
  '平安银行深圳南山支行',
];

// ==================== 银盛渠道 专属字段配置 ====================
// 模块一：经营信息（仅非个人性质商户展示；营业执照照片可更换）
const YINSHENG_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称' },
  { key: 'category2', label: '主营业务' },
  { key: 'registeredCapital', label: '注册资本' },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2 },
];

// 模块二：商户基本信息
const YINSHENG_MERCHANT_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称' },
  { key: 'operatingName', label: '经营名称' },
  { key: 'category1', label: '所属行业', type: 'searchSelect' },
  { key: 'merchantRegion', label: '商户区域', type: 'regionCascader' },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2 },
  { key: 'contactEmail', label: '邮箱' },
];

// 模块五：附加信息（可编辑）
const YINSHENG_EXTRA_FIELDS: FieldDef[] = [
  { key: 'cooperativeBankBranch', label: '合作银行支行', type: 'searchSelect', colSpan: 2 },
  { key: 'bankManagerName', label: '银行客户经理姓名' },
  { key: 'bankManagerNo', label: '银行客户经理工号' },
];

/** 银盛-法人证件照片（可更换） */
const YINSHENG_LEGAL_PHOTOS = [
  { key: 'idCardFrontImg', label: '身份证人像面' },
  { key: 'idCardBackImg', label: '身份证国徽面' },
  { key: 'handHeldIdCardImg', label: '手持身份证照片（选填）' },
];

/** 银盛-附件信息（11 类，纯展示） */
const YINSHENG_ATTACHMENTS = [
  { key: 'cashierImg', label: '收银台' },
  { key: 'interiorImg', label: '内部环境照' },
  { key: 'storefrontImg', label: '门头照' },
  { key: 'rentalContractImg', label: '租赁合同', optional: true },
  { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
  { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
  { key: 'policyNoticeImg', label: '法人手持告知书' },
  { key: 'specialLicenseImg', label: '特殊行业许可证' },
  { key: 'supplement1Img', label: '补充材料一', optional: true },
  { key: 'supplement2Img', label: '补充材料二', optional: true },
  { key: 'supplement3Img', label: '补充材料三', optional: true },
];

// ==================== 国通渠道 专属字段配置 ====================
// 模块一：经营信息（仅非个人性质商户展示；营业执照照片可更换）
const GUOTONG_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称', disabled: true },
  { key: 'category2', label: '主营业务', disabled: true },
  { key: 'registeredCapital', label: '注册资本', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
];

// 模块二：商户基本信息（公司规模仅非个人性质展示，由组件内动态追加）
const GUOTONG_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'category1', label: '所属行业', type: 'searchSelect', disabled: true },
  { key: 'businessType', label: '经营类型' },
  { key: 'merchantRegion', label: '商户区域', type: 'regionCascader' },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2 },
];

// 模块五：附加信息（可编辑）
const GUOTONG_EXTRA_FIELDS: FieldDef[] = [
  { key: 'cooperativeBankBranch', label: '合作银行支行', type: 'searchSelect', colSpan: 2 },
  { key: 'bankManagerName', label: '银行客户经理姓名' },
  { key: 'bankManagerNo', label: '银行客户经理工号' },
];

/** 国通-法人证件照片（可更换） */
const GUOTONG_LEGAL_PHOTOS = [
  { key: 'idCardFrontImg', label: '身份证人像面' },
  { key: 'idCardBackImg', label: '身份证国徽面' },
  { key: 'handHeldIdCardImg', label: '手持身份证照片（选填）' },
];

/** 国通-附件信息（12 类，均可更换；名称与选填标记对齐需求文档） */
const GUOTONG_ATTACHMENTS = [
  { key: 'cashierImg', label: '收银台' },
  { key: 'interiorImg', label: '内部环境照' },
  { key: 'storefrontImg', label: '门头照' },
  { key: 'settlerCashierImg', label: '结算人站收银台照' },
  { key: 'settlerStorefrontImg', label: '结算人站门头照' },
  { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
  { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
  { key: 'surveyMaterial3Img', label: '尽调材料三', optional: true },
  { key: 'surveyMaterial4Img', label: '尽调材料四', optional: true },
  { key: 'doorPlateImg', label: '门牌号' },
  { key: 'policyNoticeImg', label: '法人手持告知书' },
  { key: 'specialLicenseImg', label: '特殊行业经营许可证' },
];

// ==================== 拉卡拉渠道 专属字段配置 ====================
// 模块一：经营信息（仅非个人性质商户展示；营业执照照片可更换）
const LAKALA_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'licenseLegalPerson', label: '营业执照法人姓名' },
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange' },
  { key: 'registeredName', label: '注册名称' },
  { key: 'category2', label: '主营业务', disabled: true },
  { key: 'registeredCapital', label: '注册资本', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
];

// 模块二：商户基本信息
const LAKALA_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称', required: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'category1', label: '所属行业', type: 'searchSelect', disabled: true },
  { key: 'merchantRegion', label: '商户区域', type: 'regionCascader' },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2 },
  { key: 'contactEmail', label: '邮箱' },
];

// 模块五：附加信息（同国通）
const LAKALA_EXTRA_FIELDS: FieldDef[] = GUOTONG_EXTRA_FIELDS;

/** 拉卡拉-法人证件照片（可更换：人像面 / 国徽面 / 手持身份证照片（选填）） */
const LAKALA_LEGAL_PHOTOS = [
  { key: 'idCardFrontImg', label: '身份证人像面' },
  { key: 'idCardBackImg', label: '身份证国徽面' },
  { key: 'handHeldIdCardImg', label: '手持身份证照片（选填）' },
];

/** 拉卡拉-附件信息（8 类，均可更换） */
const LAKALA_ATTACHMENTS = [
  { key: 'cashierImg', label: '收银台' },
  { key: 'interiorImg', label: '内部环境照' },
  { key: 'storefrontImg', label: '门头照' },
  { key: 'policyNoticeImg', label: '法人手持告知书', optional: true },
  { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
  { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
  { key: 'surveyMaterial3Img', label: '尽调材料三', optional: true },
  { key: 'surveyMaterial4Img', label: '尽调材料四', optional: true },
];

// ==================== 兴业自收单渠道 专属字段配置 ====================
// 模块一：经营信息（仅非个人性质商户展示；营业执照照片不可编辑，仅供放大查看）
const XINGYE_BUSINESS_FIELDS: FieldDef[] = [
  { key: 'businessLicense', label: '统一社会信用代码', disabled: true },
  { key: 'licenseExpiry', label: '营业执照有效期', type: 'dateRange', disabled: true },
  { key: 'registeredName', label: '注册名称', disabled: true },
  { key: 'registeredAddress', label: '注册地址', colSpan: 2, disabled: true },
];

// 模块二：商户基本信息（仅「经营名称」可编辑，其余均不可编辑）
const XINGYE_BASIC_FIELDS: FieldDef[] = [
  { key: 'merchantName', label: '商户名称', disabled: true },
  { key: 'operatingName', label: '经营名称', required: true },
  { key: 'category1', label: '所属行业', disabled: true },
  { key: 'businessType', label: '经营类型', disabled: true },
  { key: 'merchantRegion', label: '商户区域', disabled: true },
  { key: 'actualAddress', label: '实际经营地址', colSpan: 2, disabled: true },
  { key: 'merchantPhone', label: '手机号', disabled: true },
];

// 模块三：法人信息（全部不可编辑）
const XINGYE_LEGAL_FIELDS: FieldDef[] = [
  { key: 'legalPerson', label: '法人姓名', disabled: true },
  { key: 'idNumber', label: '法人身份证号', disabled: true },
  { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange', disabled: true },
  { key: 'contactPhone', label: '法人手机号', disabled: true },
];

/** 兴业-法人证件照片（不可编辑，仅放大查看） */
const XINGYE_LEGAL_PHOTOS = [
  { key: 'idCardFrontImg', label: '身份证人像面' },
  { key: 'idCardBackImg', label: '身份证国徽面' },
];

/** 兴业-附件信息（5 类，均可更换） */
const XINGYE_ATTACHMENTS = [
  { key: 'cashierImg', label: '收银台' },
  { key: 'interiorImg', label: '内部环境照' },
  { key: 'storefrontImg', label: '门头照' },
  { key: 'policyNoticeImg', label: '手持政策告知书', optional: true },
  { key: 'supplement1Img', label: '补充材料', optional: true },
];

/** 切换通道弹窗「附件信息」按通道展示的附件清单（名称 / 必填 对齐需求文档） */
export interface AttachmentItem {
  key: string;
  label: string;
  optional?: boolean;
  enterpriseRequired?: boolean;
}

export const CHANNEL_ATTACHMENTS: Record<string, AttachmentItem[]> = {
  '银盛': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'businessConfirmImg', label: '业务确认书' },
    { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
    { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书' },
    { key: 'specialLicenseImg', label: '特殊行业许可证', optional: true },
    { key: 'rentalContractImg', label: '租赁合同', optional: true },
    { key: 'clearingAuthImg', label: '持清算授权书', optional: true },
    { key: 'supplement1Img', label: '补充资料一', optional: true },
    { key: 'supplement2Img', label: '补充资料二', optional: true },
    { key: 'supplement3Img', label: '补充资料三', optional: true },
  ],
  '易生': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'doorPlateImg', label: '门牌号', enterpriseRequired: true },
    { key: 'businessConfirmImg', label: '业务确认书' },
    { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
    { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
    { key: 'specialLicenseImg', label: '特殊行业许可证', optional: true },
    { key: 'clearingAuthImg', label: '持清算授权书', optional: true },
  ],
  '拉卡拉': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'businessConfirmImg', label: '业务确认书' },
    { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
    { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
    { key: 'surveyMaterial3Img', label: '尽调材料三', optional: true },
    { key: 'surveyMaterial4Img', label: '尽调材料四', optional: true },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书', optional: true },
  ],
  '国通': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'doorPlateImg', label: '门牌号', optional: true },
    { key: 'businessConfirmImg', label: '业务确认书' },
    { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
    { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
    { key: 'surveyMaterial3Img', label: '尽调材料三', optional: true },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书' },
    { key: 'specialLicenseImg', label: '特殊行业许可证', optional: true },
    { key: 'clearingAuthImg', label: '持清算授权书', optional: true },
    { key: 'settlerCashierImg', label: '结算人站收银台照', optional: true },
    { key: 'settlerStorefrontImg', label: '结算人站门头照', optional: true },
  ],
  '国通-GY': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'doorPlateImg', label: '门牌号', optional: true },
    { key: 'businessConfirmImg', label: '业务确认书' },
    { key: 'surveyMaterial1Img', label: '尽调材料一', optional: true },
    { key: 'surveyMaterial2Img', label: '尽调材料二', optional: true },
    { key: 'surveyMaterial3Img', label: '尽调材料三', optional: true },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书' },
    { key: 'specialLicenseImg', label: '特殊行业许可证', optional: true },
    { key: 'clearingAuthImg', label: '持清算授权书', optional: true },
    { key: 'settlerCashierImg', label: '结算人站收银台照', optional: true },
    { key: 'settlerStorefrontImg', label: '结算人站门头照', optional: true },
  ],
  '平安自收单': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg1', label: '店内环境照一' },
    { key: 'interiorImg2', label: '店内环境照二', optional: true },
    { key: 'interiorImg3', label: '店内环境照三', optional: true },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书' },
    { key: 'rentalContract1Img', label: '租赁合同一', optional: true },
    { key: 'rentalContract2Img', label: '租赁合同二', optional: true },
  ],
  '兴业自收单': [
    { key: 'storefrontImg', label: '门头照' },
    { key: 'interiorImg', label: '店内环境照' },
    { key: 'cashierImg', label: '收银台照' },
    { key: 'policyNoticeImg', label: '手持告知书/政策告知书', optional: true },
    { key: 'supplement1Img', label: '补充材料', optional: true },
  ],
};

// ==================== 选项常量数据 ====================
// MCC 行业数据（对应MCC，支持搜索）
const MCC_INDUSTRY_OPTIONS = [
  { value: '5812-餐馆 (餐饮)', label: '5812-餐馆 (中式正餐/西餐/火锅海鲜)', code: '5812' },
  { value: '5814-快餐店 (餐饮)', label: '5814-快餐店 (风味小吃/快餐简餐/外卖)', code: '5814' },
  { value: '5813-酒吧茶馆休闲饮品 (餐饮)', label: '5813-酒吧茶馆休闲饮品 (咖啡厅/奶茶果汁/茶楼)', code: '5813' },
  { value: '5411-便利店/超级市场 (零售)', label: '5411-便利店/超市 (连锁便利/社区生鲜/综合超市)', code: '5411' },
  { value: '5311-百货商场 (零售)', label: '5311-百货商场 (综合百货/购物中心/商厦)', code: '5311' },
  { value: '5462-烘焙糕点面包房 (零售)', label: '5462-烘焙糕点面包房 (蛋糕烘焙/西点糕点)', code: '5462' },
  { value: '5651-服装服饰及鞋帽 (零售)', label: '5651-服装服饰 (男女时装/鞋帽箱包专卖)', code: '5651' },
  { value: '5732-家用电器电子数码 (零售)', label: '5732-家用电器电子 (数码3C/手机专营/电脑耗材)', code: '5732' },
  { value: '5912-药品及医疗器械 (医药)', label: '5912-药品及医疗器械 (大药房/中西成药/器械专卖)', code: '5912' },
  { value: '5031-五金建材零售 (百货)', label: '5031-五金建材零售 (五金交电/装潢建材/灯饰水暖)', code: '5031' },
  { value: '5999-其他零售商户 (综合零售)', label: '5999-其他零售商户 (日用百货/花卉礼品/烟酒专卖)', code: '5999' },
  { value: '7011-酒店旅馆与住宿 (生活服务)', label: '7011-酒店住宿 (商务酒店/经济型旅馆/度假民宿)', code: '7011' },
  { value: '7230-美容美发美甲养生 (生活服务)', label: '7230-美容美发美甲 (美发沙龙/养生SPA/美甲美睫)', code: '7230' },
  { value: '7538-汽车维修与保养 (汽车服务)', label: '7538-汽车维修保养 (汽车美容/机修保养/快修钣喷)', code: '7538' },
  { value: '7997-健身娱乐休闲俱乐部 (文体娱乐)', label: '7997-健身娱乐休闲 (健身房/台球桌游/运动场馆)', code: '7997' },
  { value: '4722-旅行社与旅游票务 (文旅出行)', label: '4722-旅行社与旅游 (观光旅游/票务代理/研学出行)', code: '4722' },
  { value: '8299-其他培训与教育机构 (教育培训)', label: '8299-其他教育培训 (兴趣才艺/职业培训/课外辅导)', code: '8299' },
  { value: '5199-文教文体用品批发 (综合批发)', label: '5199-文教文体批发 (办公耗材/文体用品批发)', code: '5199' },
];

// 开户支行常用数据（支持搜索）
const BRANCH_NAME_OPTIONS = [
  '华夏银行洛阳分行营业部',
  '华夏银行洛阳涧西支行',
  '华夏银行洛阳西工支行',
  '华夏银行洛阳洛龙支行',
  '华夏银行郑州分行营业部',
  '华夏银行郑州金水支行',
  '华夏银行郑州二七支行',
  '华夏银行郑州经开支行',
  '华夏银行广州分行营业部',
  '华夏银行广州天河支行',
  '华夏银行广州越秀支行',
  '华夏银行深圳分行营业部',
  '华夏银行深圳南山支行',
  '华夏银行深圳福田支行',
  '华夏银行成都分行营业部',
  '华夏银行成都锦江支行',
  '华夏银行杭州分行营业部',
  '华夏银行杭州西湖支行',
  '华夏银行武汉分行营业部',
  '华夏银行武汉江汉支行',
  '华夏银行长沙分行营业部',
  '华夏银行西安分行营业部',
  '中国工商银行洛阳开元支行',
  '中国建设银行郑州金水支行',
  '招商银行广州天河支行',
  '交通银行深圳福田支行',
  '中国农业银行成都锦江支行',
];

// 省市区三级联动选项
const CHINA_REGION_OPTIONS: CascaderOption[] = [
  {
    value: '河南省',
    label: '河南省',
    children: [
      {
        value: '郑州市',
        label: '郑州市',
        children: [
          { value: '金水区', label: '金水区' },
          { value: '中原区', label: '中原区' },
          { value: '二七区', label: '二七区' },
          { value: '管城回族区', label: '管城回族区' },
          { value: '惠济区', label: '惠济区' },
          { value: '郑东新区', label: '郑东新区' },
        ],
      },
      {
        value: '洛阳市',
        label: '洛阳市',
        children: [
          { value: '洛龙区', label: '洛龙区' },
          { value: '涧西区', label: '涧西区' },
          { value: '西工区', label: '西工区' },
          { value: '老城区', label: '老城区' },
        ],
      },
      {
        value: '开封市',
        label: '开封市',
        children: [
          { value: '龙亭区', label: '龙亭区' },
          { value: '鼓楼区', label: '鼓楼区' },
          { value: '顺河回族区', label: '顺河回族区' },
        ],
      },
      {
        value: '新乡市',
        label: '新乡市',
        children: [
          { value: '红旗区', label: '红旗区' },
          { value: '卫滨区', label: '卫滨区' },
        ],
      },
    ],
  },
  {
    value: '广东省',
    label: '广东省',
    children: [
      {
        value: '广州市',
        label: '广州市',
        children: [
          { value: '天河区', label: '天河区' },
          { value: '越秀区', label: '越秀区' },
          { value: '海珠区', label: '海珠区' },
          { value: '白云区', label: '白云区' },
          { value: '番禺区', label: '番禺区' },
        ],
      },
      {
        value: '深圳市',
        label: '深圳市',
        children: [
          { value: '南山区', label: '南山区' },
          { value: '福田区', label: '福田区' },
          { value: '罗湖区', label: '罗湖区' },
          { value: '宝安区', label: '宝安区' },
        ],
      },
      {
        value: '佛山市',
        label: '佛山市',
        children: [
          { value: '禅城区', label: '禅城区' },
          { value: '南海区', label: '南海区' },
          { value: '顺德区', label: '顺德区' },
        ],
      },
      {
        value: '东莞市',
        label: '东莞市',
        children: [
          { value: '莞城街道', label: '莞城街道' },
          { value: '南城街道', label: '南城街道' },
          { value: '东城街道', label: '东城街道' },
        ],
      },
      {
        value: '汕头市',
        label: '汕头市',
        children: [
          { value: '龙湖区', label: '龙湖区' },
          { value: '金平区', label: '金平区' },
          { value: '濠江区', label: '濠江区' },
        ],
      },
      {
        value: '惠州市',
        label: '惠州市',
        children: [
          { value: '惠城区', label: '惠城区' },
          { value: '惠阳区', label: '惠阳区' },
          { value: '博罗县', label: '博罗县' },
        ],
      },
      {
        value: '江门市',
        label: '江门市',
        children: [
          { value: '蓬江区', label: '蓬江区' },
          { value: '江海区', label: '江海区' },
          { value: '新会区', label: '新会区' },
        ],
      },
      {
        value: '湛江市',
        label: '湛江市',
        children: [
          { value: '赤坎区', label: '赤坎区' },
          { value: '霞山区', label: '霞山区' },
          { value: '坡头区', label: '坡头区' },
        ],
      },
      {
        value: '茂名市',
        label: '茂名市',
        children: [
          { value: '茂南区', label: '茂南区' },
          { value: '电白区', label: '电白区' },
          { value: '高州市', label: '高州市' },
        ],
      },
    ],
  },
  {
    value: '四川省',
    label: '四川省',
    children: [
      {
        value: '成都市',
        label: '成都市',
        children: [
          { value: '锦江区', label: '锦江区' },
          { value: '青羊区', label: '青羊区' },
          { value: '金牛区', label: '金牛区' },
          { value: '武侯区', label: '武侯区' },
          { value: '高新区', label: '高新区' },
        ],
      },
    ],
  },
  {
    value: '湖北省',
    label: '湖北省',
    children: [
      {
        value: '武汉市',
        label: '武汉市',
        children: [
          { value: '江汉区', label: '江汉区' },
          { value: '武昌区', label: '武昌区' },
          { value: '江岸区', label: '江岸区' },
          { value: '洪山区', label: '洪山区' },
        ],
      },
    ],
  },
  {
    value: '浙江省',
    label: '浙江省',
    children: [
      {
        value: '杭州市',
        label: '杭州市',
        children: [
          { value: '西湖区', label: '西湖区' },
          { value: '上城区', label: '上城区' },
          { value: '拱墅区', label: '拱墅区' },
          { value: '滨江区', label: '滨江区' },
        ],
      },
      {
        value: '宁波市',
        label: '宁波市',
        children: [
          { value: '海曙区', label: '海曙区' },
          { value: '江北区', label: '江北区' },
          { value: '鄞州区', label: '鄞州区' },
        ],
      },
    ],
  },
  {
    value: '江苏省',
    label: '江苏省',
    children: [
      {
        value: '南京市',
        label: '南京市',
        children: [
          { value: '玄武区', label: '玄武区' },
          { value: '秦淮区', label: '秦淮区' },
          { value: '鼓楼区', label: '鼓楼区' },
        ],
      },
      {
        value: '苏州市',
        label: '苏州市',
        children: [
          { value: '姑苏区', label: '姑苏区' },
          { value: '虎丘区', label: '虎丘区' },
          { value: '吴中区', label: '吴中区' },
        ],
      },
      {
        value: '无锡市',
        label: '无锡市',
        children: [
          { value: '梁溪区', label: '梁溪区' },
          { value: '滨湖区', label: '滨湖区' },
          { value: '锡山区', label: '锡山区' },
        ],
      },
    ],
  },
  {
    value: '北京市',
    label: '北京市',
    children: [
      {
        value: '北京市',
        label: '北京市',
        children: [
          { value: '东城区', label: '东城区' },
          { value: '西城区', label: '西城区' },
          { value: '朝阳区', label: '朝阳区' },
          { value: '海淀区', label: '海淀区' },
        ],
      },
    ],
  },
  {
    value: '上海市',
    label: '上海市',
    children: [
      {
        value: '上海市',
        label: '上海市',
        children: [
          { value: '黄浦区', label: '黄浦区' },
          { value: '徐汇区', label: '徐汇区' },
          { value: '长宁区', label: '长宁区' },
          { value: '浦东新区', label: '浦东新区' },
        ],
      },
    ],
  },
  {
    value: '陕西省',
    label: '陕西省',
    children: [
      {
        value: '西安市',
        label: '西安市',
        children: [
          { value: '雁塔区', label: '雁塔区' },
          { value: '碑林区', label: '碑林区' },
          { value: '莲湖区', label: '莲湖区' },
        ],
      },
    ],
  },
  {
    value: '重庆市',
    label: '重庆市',
    children: [
      {
        value: '重庆市',
        label: '重庆市',
        children: [
          { value: '渝中区', label: '渝中区' },
          { value: '江北区', label: '江北区' },
          { value: '南岸区', label: '南岸区' },
        ],
      },
    ],
  },
  {
    value: '山东省',
    label: '山东省',
    children: [
      {
        value: '青岛市',
        label: '青岛市',
        children: [
          { value: '市南区', label: '市南区' },
          { value: '市北区', label: '市北区' },
          { value: '崂山区', label: '崂山区' },
        ],
      },
    ],
  },
  {
    value: '福建省',
    label: '福建省',
    children: [
      {
        value: '厦门市',
        label: '厦门市',
        children: [
          { value: '思明区', label: '思明区' },
          { value: '湖里区', label: '湖里区' },
          { value: '集美区', label: '集美区' },
        ],
      },
    ],
  },
  {
    value: '天津市',
    label: '天津市',
    children: [
      {
        value: '天津市',
        label: '天津市',
        children: [
          { value: '和平区', label: '和平区' },
          { value: '河西区', label: '河西区' },
          { value: '南开区', label: '南开区' },
        ],
      },
    ],
  },
  {
    value: '湖南省',
    label: '湖南省',
    children: [
      {
        value: '长沙市',
        label: '长沙市',
        children: [
          { value: '岳麓区', label: '岳麓区' },
          { value: '芙蓉区', label: '芙蓉区' },
          { value: '雨花区', label: '雨花区' },
        ],
      },
    ],
  },
];

/**
 * 区域联想输入候选：将省/市/区三级完整路径铺平为「河南省-郑州市-金水区」，
 * 输入任意一级关键字（如「金水区」）均可联想出完整三级路径。
 */
const REGION_FULL_PATH_OPTIONS: string[] = (() => {
  const list: string[] = [];
  CHINA_REGION_OPTIONS.forEach((province) => {
    const cities = province.children || [];
    if (cities.length === 0) {
      list.push(province.label);
      return;
    }
    cities.forEach((city) => {
      const districts = city.children || [];
      if (districts.length === 0) {
        list.push(`${province.label}-${city.label}`);
        return;
      }
      districts.forEach((district) => {
        list.push(`${province.label}-${city.label}-${district.label}`);
      });
    });
  });
  return list;
})();

/** 身份证合法性：18 位（GB11643，含校验位，末位支持 X/x） */
export const isValidIdCard = (val: string): boolean => {
  const v = (val || '').trim().toUpperCase();
  if (!/^\d{17}[\dX]$/.test(v)) return false;
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(v[i]) * weights[i];
  return checkCodes[sum % 11] === v[17];
};

/** 手机号合法性：11 位，1 开头，第二位 3-9 */
export const isValidPhone = (val: string): boolean => /^1[3-9]\d{9}$/.test((val || '').trim());

/** 邮箱合法性 */
export const isValidEmail = (val: string): boolean =>
  /^[\w.!#$%&'*+/=?^`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/.test(
    (val || '').trim()
  );

/**
 * 国通：地址类信息不允许出现特殊符号
 * 允许：中文、字母、数字、空格及 - ( ) （ ） · # / 、 ， 。
 */
const ADDRESS_SPECIAL_CHAR_RE = /[^一-龥a-zA-Z0-9\s\-()（）·#/、，。]/;
export const hasSpecialChar = (val: string): boolean => ADDRESS_SPECIAL_CHAR_RE.test(val || '');

/** 确保单个日期格式为规范的 YYYY-MM-DD，或者是 "长期" */
export function normalizeDateStr(str: string, fallback = '2023-01-01'): string {
  if (!str) return fallback;
  const s = str.trim();
  if (s.includes('长期') || s === '永久') return '长期';
  const m = s.match(/(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
  if (m) {
    const y = m[1];
    const mon = m[2].padStart(2, '0');
    const d = m[3].padStart(2, '0');
    return `${y}-${mon}-${d}`;
  }
  return fallback;
}

/** 格式化有效期显示为 yyyy-mm-dd ~ yyyy-mm-dd (或 yyyy-mm-dd ~ 长期) */
export const formatValidityDisplay = (val?: string, fallback = '2023-01-01 ~ 长期') => {
  if (!val || !val.trim()) return fallback;
  const trimmed = val.trim();

  let startRaw = '';
  let endRaw = '';

  // 严禁按单个减号 - split，因为 YYYY-MM-DD 内部自带减号连接符！
  if (trimmed.includes('~')) {
    const arr = trimmed.split('~');
    startRaw = arr[0];
    endRaw = arr[1];
  } else if (trimmed.includes('至')) {
    const arr = trimmed.split('至');
    startRaw = arr[0];
    endRaw = arr[1];
  } else if (trimmed.includes('--')) {
    const arr = trimmed.split('--');
    startRaw = arr[0];
    endRaw = arr[1];
  } else if (trimmed.includes('——') || trimmed.includes('—')) {
    const arr = trimmed.split(/——|—/);
    startRaw = arr[0];
    endRaw = arr[1];
  } else if (/\s+-\s+/.test(trimmed)) {
    const arr = trimmed.split(/\s+-\s+/);
    startRaw = arr[0];
    endRaw = arr[1];
  } else {
    const matches = trimmed.match(/(\d{4}[./-]\d{1,2}[./-]\d{1,2}|长期)/g);
    if (matches && matches.length >= 2) {
      startRaw = matches[0];
      endRaw = matches[1];
    } else if (matches && matches.length === 1) {
      startRaw = matches[0];
      endRaw = '长期';
    } else {
      startRaw = trimmed;
      endRaw = '长期';
    }
  }

  const startDate = normalizeDateStr(startRaw, '2023-01-01');
  const endDate = normalizeDateStr(endRaw, '长期');

  return `${startDate} ~ ${endDate}`;
};

/** 解析有效期开始时间、结束时间及长期有效标识 */
export const parseValidityRange = (val?: string) => {
  const display = formatValidityDisplay(val);
  const [startRaw, endRaw] = display.split(' ~ ');
  const start = normalizeDateStr(startRaw, '2023-01-01');
  const end = normalizeDateStr(endRaw, '长期');
  const isLongTerm = end === '长期' || !end;
  return {
    startDate: start,
    endDate: isLongTerm ? '' : end,
    isLongTerm,
  };
};

interface EditableImageCardProps {
  key?: React.Key;
  photoKey: string;
  title: string;
  src: string;
  isUpdated?: boolean;
  onPreview: (src: string) => void;
  onUpload: (key: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  onDelete: (key: string) => void;
}

/** 独立照片卡片组件（拥有独立 Hook 实例，防止 Tab 切换时 Hook 数量变动崩溃） */
function EditableImageCard({
  photoKey,
  title,
  src,
  isUpdated,
  onPreview,
  onUpload,
  onDelete,
}: EditableImageCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = !src;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpload(photoKey, e);
  };

  return (
    <div className="flex flex-col gap-1.5 w-[150px]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-700 truncate">{title}</span>
        {isUpdated && (
          <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.2 rounded font-medium flex items-center gap-0.5">
            <Check size={10} /> 已更新
          </span>
        )}
      </div>

      <div className="group relative aspect-[4/3] w-full rounded-xl border border-gray-200 overflow-hidden bg-slate-100 shadow-sm transition hover:shadow-md">
        {isEmpty ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-1">
            <Upload size={18} />
            <span className="text-[11px]">已删除，请重新上传</span>
          </div>
        ) : (
          <img src={src} alt={title} className="w-full h-full object-cover" />
        )}

        {/* Hover 浮层按钮 */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center justify-center gap-2 p-2">
          {!isEmpty && (
            <button
              type="button"
              onClick={() => onPreview(src)}
              title="放大查看"
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow transition active:scale-95"
            >
              <ZoomIn size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            title="更换新图片"
            className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow transition active:scale-95"
          >
            <Upload size={15} />
          </button>
        </div>

        {/* 右上角删除按钮（hover 显示） */}
        {!isEmpty && (
          <button
            type="button"
            onClick={() => onDelete(photoKey)}
            title="删除图片"
            className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-white/90 hover:bg-rose-600 text-gray-500 hover:text-white flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition active:scale-95"
          >
            <X size={13} />
          </button>
        )}

        <input
          type="file"
          ref={inputRef}
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* 更换操作文字按钮 */}
      <div className="flex justify-center mt-0.5">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="text-xs text-primary-600 hover:text-primary-800 font-medium flex items-center gap-1 transition"
        >
          <Upload size={12} />
          更换图片
        </button>
      </div>
    </div>
  );
}

/** 从当前值解析省/市（兼容「广东省-汕头市-龙湖区」「广东省汕头」「广东省汕头市」等格式），用于锁定省市列时回显 */
function resolveRegionParts(value: string): { province: string; city: string } {
  const raw = (value || '').replace(/-/g, '').trim();
  if (!raw) return { province: '', city: '' };
  const stripProv = (s: string) => s.replace(/(省|市|自治区|特别行政区)$/g, '');
  const prov =
    CHINA_REGION_OPTIONS.find((p) => raw.startsWith(p.label)) ||
    CHINA_REGION_OPTIONS.find((p) => raw.startsWith(stripProv(p.label)));
  if (!prov) return { province: '', city: '' };
  const rest = raw.startsWith(prov.label) ? raw.slice(prov.label.length) : raw.slice(stripProv(prov.label).length);
  const stripCity = (s: string) => s.replace(/(市|地区|盟|自治州|新区)/g, '');
  const city = (prov.children || []).find((c) => c.label.startsWith(rest) || (rest && rest.startsWith(stripCity(c.label))));
  return { province: prov.label, city: city?.label || '' };
}

/**
 * 商户区域选择控件：
 * - 上方：单个联想输入框，输入省/市/区任意一级关键字（如「金水区」）即可联想出完整三级路径
 * - 下方（点击编辑框展开）：整体联想输入框 + 省 / 市 / 区 三列逐级选择面板
 */
export function RegionSearchSelect({ value, onChange, lockProvinceCity, allowAllLevels }: { value: string; onChange: (val: string) => void; /** 锁定省/市两级（置灰不可选、不可联想改选），仅区/县可修改 */ lockProvinceCity?: boolean; /** 允许市/区两级选择「全部」，从而可只按省 / 省+市 筛选（仅筛选用途） */ allowAllLevels?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(value || '');
  /** 面板内「整体联想」输入关键字 */
  const [panelKeyword, setPanelKeyword] = useState('');
  const [activeProvince, setActiveProvince] = useState('');
  const [activeCity, setActiveCity] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const panelInputRef = useRef<HTMLInputElement>(null);
  const [popupPos, setPopupPos] = useState<{ top?: number; bottom?: number; left?: number; width?: number }>({});

  // 选中值变化时：同步输入框文案与逐级面板的高亮项（兼容「广东省-湛江市-霞山区」与「广东省湛江市霞山区」）
  useEffect(() => {
    setDraft(value || '');
    const parts = resolveRegionParts(value || '');
    setActiveProvince(parts.province || '');
    setActiveCity(parts.city || '');
  }, [value]);

  const updatePosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = Math.max(rect.width, 420);
    const left = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));
    const isUp = window.innerHeight - rect.bottom < 300 && rect.top > 300;
    setPopupPos({
      ...(isUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      left,
      width,
    });
  };

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition();
      // 展开时聚焦面板内的整体联想输入框
      setTimeout(() => panelInputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handle = () => updatePosition();
    window.addEventListener('scroll', handle, true);
    window.addEventListener('resize', handle);
    return () => {
      window.removeEventListener('scroll', handle, true);
      window.removeEventListener('resize', handle);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleOut = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node) &&
        popupRef.current &&
        !popupRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setDraft(value || '');
        setPanelKeyword('');
      }
    };
    document.addEventListener('mousedown', handleOut);
    return () => document.removeEventListener('mousedown', handleOut);
  }, [value]);

  const commit = (val: string) => {
    onChange(val);
    setDraft(val);
    setPanelKeyword('');
    setIsOpen(false);
  };

  // 整体联想关键字：优先取面板输入框，其次取编辑框中用户改写的内容
  const query = (panelKeyword.trim() || (draft !== (value || '') ? draft.trim() : '')).toLowerCase();
  // 锁定省市时：从当前值解析省/市（兼容「广东省汕头」等无分隔符格式），省市列固定回显、不可改选
  const lockedRegion = useMemo(
    () => (lockProvinceCity ? resolveRegionParts(value) : { province: '', city: '' }),
    [lockProvinceCity, value]
  );
  const lockedPrefix = lockProvinceCity ? [lockedRegion.province, lockedRegion.city].filter(Boolean).join('-') : '';
  const matched = query ? REGION_FULL_PATH_OPTIONS.filter((p) => p.toLowerCase().includes(query) && (!lockProvinceCity || p.startsWith(lockedPrefix))).slice(0, 60) : [];

  // 逐级选择：省 → 市 → 区
  const provinceOptions = CHINA_REGION_OPTIONS;
  const effProvinceLabel = lockedRegion.province || activeProvince;
  const effCityLabel = lockedRegion.city || activeCity;
  const currentProvince = provinceOptions.find((p) => p.label === effProvinceLabel) || provinceOptions[0];
  const cityOptions = currentProvince?.children || [];
  const currentCity = cityOptions.find((c) => c.label === effCityLabel) || cityOptions[0];
  const districtOptions = currentCity?.children || [];
  const valueDistrict = (value || '').split('-').filter(Boolean)[2] || '';

  const pickCity = (city: CascaderOption) => {
    setActiveCity(city.label);
    // 无下级的城市（如部分直辖市）直接选中
    if (!city.children || city.children.length === 0) {
      commit(`${currentProvince.label}-${city.label}`);
    }
  };

  const renderLevelColumn = (
    title: string,
    options: CascaderOption[],
    activeLabel: string,
    onPick: (opt: CascaderOption) => void,
    disabled?: boolean,
    onPickAll?: () => void
  ) => (
    <div className="border-r border-gray-100 last:border-r-0">
      <div className="px-3 py-1.5 text-[11px] text-gray-400 bg-gray-50/60 border-b border-gray-100">{title}</div>
      <div className="max-h-56 overflow-y-auto custom-scrollbar py-1">
        {onPickAll && (
          <div
            onClick={() => { if (!disabled) onPickAll(); }}
            className={`px-3 py-1.5 text-xs truncate transition ${
              disabled
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-700 hover:bg-gray-50 cursor-pointer'
            }`}
          >
            全部
          </div>
        )}
        {options.length === 0 ? (
          <div className="px-3 py-3 text-[11px] text-gray-300 text-center">—</div>
        ) : (
          options.map((o) => (
            <div
              key={o.label}
              onClick={() => { if (!disabled) onPick(o); }}
              className={`px-3 py-1.5 text-xs truncate transition ${
                disabled
                  ? o.label === activeLabel
                    ? 'bg-gray-100 text-gray-400 font-medium cursor-not-allowed'
                    : 'text-gray-300 cursor-not-allowed'
                  : o.label === activeLabel
                  ? 'bg-primary-50 text-primary-700 font-medium cursor-pointer'
                  : 'text-gray-700 hover:bg-gray-50 cursor-pointer'
              }`}
            >
              {o.label}
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          type="text"
          value={draft}
          placeholder="请输入所属区域，如：金水区"
          onChange={(e) => {
            setDraft(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="w-full border border-gray-300 rounded-lg pl-3 pr-7 py-1.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition bg-white"
        />
        {draft && !lockProvinceCity ? (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onChange('');
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
          >
            <X size={13} />
          </button>
        ) : (
          <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300" />
        )}
      </div>

      {isOpen && (
        <div
          ref={popupRef}
          style={{ position: 'fixed', top: popupPos.top, bottom: popupPos.bottom, left: popupPos.left, width: popupPos.width }}
          className="z-[1000] bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
        >
          {/* 整体联想输入 */}
          <div className="p-2 bg-gray-50/70 border-b border-gray-100">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                ref={panelInputRef}
                type="text"
                value={panelKeyword}
                onChange={(e) => setPanelKeyword(e.target.value)}
                placeholder="整体联想：输入省 / 市 / 区任意关键字，如：金水区"
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-gray-200 rounded-lg outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20"
              />
              {panelKeyword && (
                <button
                  type="button"
                  onClick={() => setPanelKeyword('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {query ? (
            /* 联想结果：完整三级路径 */
            <div className="max-h-60 overflow-y-auto custom-scrollbar py-1">
              {matched.length === 0 ? (
                <div className="px-4 py-3 text-xs text-gray-400 text-center">无匹配区域</div>
              ) : (
                matched.map((item) => (
                  <div
                    key={item}
                    onClick={() => commit(item)}
                    className={`px-4 py-2 text-sm cursor-pointer transition ${
                      item === value ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {item}
                  </div>
                ))
              )}
            </div>
          ) : (
            /* 逐级选择：省 / 市 / 区 三列 */
            <div className="grid grid-cols-3">
              {renderLevelColumn('省 / 自治区 / 直辖市', provinceOptions, currentProvince?.label || '', (o) => {
                setActiveProvince(o.label);
                setActiveCity('');
              }, lockProvinceCity)}
              {renderLevelColumn(
                '市',
                cityOptions,
                currentCity?.label || '',
                pickCity,
                lockProvinceCity,
                allowAllLevels ? () => commit(`${currentProvince.label}`) : undefined,
              )}
              {renderLevelColumn(
                '区 / 县',
                districtOptions,
                valueDistrict,
                (o) => commit(`${currentProvince.label}-${currentCity.label}-${o.label}`),
                undefined,
                allowAllLevels ? () => commit(`${currentProvince.label}-${currentCity.label}`) : undefined,
              )}
            </div>
          )}

          <div className="px-3 py-1.5 border-t border-gray-100 bg-gray-50/60 text-[11px] text-gray-400 truncate">
            已选：{value || '—'}
          </div>
        </div>
      )}
    </div>
  );
}

/** 年/月/日滚轮列：滚动/点击选择，选中项居中加粗高亮 */
function WheelColumn({
  items,
  value,
  suffix,
  pad,
  onChange,
}: {
  items: number[];
  value: number;
  suffix: string;
  pad?: boolean;
  onChange: (v: number) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // 选中项变化时滚动到列表中央
  useEffect(() => {
    const el = itemRefs.current[value];
    const container = listRef.current;
    if (el && container) {
      container.scrollTop = el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    }
  }, [value, items.length]);

  return (
    <div ref={listRef} className="h-[220px] overflow-y-auto custom-scrollbar py-[88px]">
      {items.map((item) => {
        const isActive = item === value;
        return (
          <div
            key={item}
            ref={(el) => {
              itemRefs.current[item] = el;
            }}
            onClick={() => onChange(item)}
            className={`w-full h-11 flex items-center justify-center text-lg cursor-pointer select-none transition-colors ${
              isActive
                ? 'text-black font-bold'
                : 'text-gray-300 hover:bg-gray-100 hover:text-black'
            }`}
          >
            {pad ? String(item).padStart(2, '0') : item}
            {suffix}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 有效期选择弹窗（参考移动端样式）：
 * 标题「请选择有效期」+ 右上角「长期」，起止日期胶囊，年/月/日三列滚轮，底部取消/确定。
 */
function ValidityPickerModal({
  title,
  value,
  onConfirm,
  onClose,
}: {
  title: string;
  value: string;
  onConfirm: (val: string) => void;
  onClose: () => void;
}) {
  const parsed = parseValidityRange(value);
  const fmt = (y: number, m: number, d: number) =>
    `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const [isLongTerm, setIsLongTerm] = useState(parsed.isLongTerm);
  const [editing, setEditing] = useState<'start' | 'end'>('start');
  const [start, setStart] = useState(() => {
    const d = parsed.startDate ? new Date(parsed.startDate) : new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  });
  const [end, setEnd] = useState<{ y: number; m: number; d: number } | null>(() => {
    if (!parsed.endDate) return null;
    const d = new Date(parsed.endDate);
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  });

  // 勾选「长期」后结束日期固定为长期，滚轮只能编辑开始日期
  useEffect(() => {
    if (isLongTerm) setEditing('start');
  }, [isLongTerm]);

  // 当前滚轮正在编辑的日期
  const active = editing === 'start' ? start : end ?? start;

  const years = Array.from({ length: 61 }, (_, i) => 2000 + i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  const daysCount = new Date(active.y, active.m, 0).getDate();
  const days = Array.from({ length: daysCount }, (_, i) => i + 1);

  /** 修改年/月/日，跨月时自动收敛日期（如 1月31日 切到 2月 → 2月28日） */
  const setPart = (part: 'y' | 'm' | 'd', v: number) => {
    const base = editing === 'start' ? start : end ?? start;
    const next = { ...base, [part]: v };
    const maxDay = new Date(next.y, next.m, 0).getDate();
    if (next.d > maxDay) next.d = maxDay;
    if (editing === 'start') setStart(next);
    else setEnd(next);
  };

  const handleConfirm = () => {
    const startStr = fmt(start.y, start.m, start.d);
    if (isLongTerm) {
      onConfirm(`${startStr} ~ 长期`);
      return;
    }
    const endBase = end ?? start;
    let endStr = fmt(endBase.y, endBase.m, endBase.d);
    if (endStr < startStr) endStr = startStr;
    onConfirm(`${startStr} ~ ${endStr}`);
  };

  return (
    <div
      className="fixed inset-0 z-[1100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-[480px] max-w-full overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏：标题居中，「长期」右上角 */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center px-6 py-4">
          <span />
          <h3 className="text-base font-bold text-gray-900">{title}</h3>
          <label className="flex items-center gap-1.5 cursor-pointer select-none justify-self-end">
            <span
              onClick={() => setIsLongTerm(!isLongTerm)}
              className={`w-[18px] h-[18px] rounded-full border-2 flex items-center justify-center transition ${
                isLongTerm ? 'border-primary-600' : 'border-gray-300'
              }`}
            >
              {isLongTerm && <span className="w-2.5 h-2.5 rounded-full bg-primary-600" />}
            </span>
            <span className="text-sm text-gray-700 font-medium" onClick={() => setIsLongTerm(!isLongTerm)}>
              长期
            </span>
          </label>
        </div>

        {/* 起止日期胶囊（勾选长期后：开始日期可编辑，结束日期固定为「长期」不可编辑） */}
        <div className="px-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditing('start')}
            className={`flex-1 min-w-0 rounded-lg px-3 py-2.5 text-sm font-semibold font-mono transition ${
              editing === 'start'
                ? 'bg-primary-600 text-white shadow-md shadow-primary-600/25'
                : 'bg-primary-50 text-gray-500 hover:bg-primary-100'
            }`}
          >
            {fmt(start.y, start.m, start.d)}
          </button>
          <span className="text-gray-500 text-sm shrink-0">至</span>
          {isLongTerm ? (
            <div className="flex-1 min-w-0 rounded-lg px-3 py-2.5 text-sm font-semibold font-mono bg-gray-100 text-gray-400 text-center cursor-not-allowed select-none">
              长期
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditing('end')}
              className={`flex-1 min-w-0 rounded-lg px-3 py-2.5 text-sm font-semibold font-mono transition ${
                editing === 'end'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-600/25'
                  : 'bg-primary-50 text-gray-400 hover:bg-primary-100'
              }`}
            >
              {end ? fmt(end.y, end.m, end.d) : '请选择结束日期'}
            </button>
          )}
        </div>

        {/* 年/月/日三列滚轮（始终可编辑；勾选长期时用于编辑开始日期） */}
        <div className="px-4 py-2">
          <div className="relative">
            {/* 中部选中行：整行浅灰高亮带 + 上下细分割线 */}
            <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-11 bg-gray-100 border-y border-gray-200 pointer-events-none rounded-sm" />
            {/* 上下渐隐遮罩 */}
            <div className="absolute left-0 right-0 top-0 h-12 bg-gradient-to-b from-white via-white/80 to-transparent pointer-events-none z-10" />
            <div className="absolute left-0 right-0 bottom-0 h-12 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none z-10" />
            <div className="relative grid grid-cols-3">
              <WheelColumn items={years} value={active.y} suffix="年" onChange={(v) => setPart('y', v)} />
              <WheelColumn items={months} value={active.m} suffix="月" pad onChange={(v) => setPart('m', v)} />
              <WheelColumn items={days} value={active.d} suffix="日" pad onChange={(v) => setPart('d', v)} />
            </div>
          </div>
        </div>

        {/* 底部操作 */}
        <div className="px-6 pb-6 pt-1 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-semibold hover:bg-gray-50 transition active:scale-[0.98]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-md shadow-primary-600/25 transition active:scale-[0.98]"
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * 有效期单输入框：一个输入框展示「yyyy-mm-dd ~ yyyy-mm-dd」或「yyyy-mm-dd ~ 长期」，
 * 「长期」仅在弹出框中提供，点击输入框/日历图标弹出有效期选择弹窗。
 */
export function ValidityRangeInput({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const parsed = parseValidityRange(value);
  const [open, setOpen] = useState(false);

  const display = parsed.isLongTerm
    ? `${parsed.startDate} ~ 长期`
    : `${parsed.startDate} ~ ${parsed.endDate || ''}`.trim();

  return (
    <div className="w-full">
      <div className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white flex items-center gap-2 transition focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex-1 min-w-0 text-left truncate font-mono text-xs sm:text-sm text-gray-800"
        >
          {display}
        </button>
        <CalendarIcon size={14} className="text-gray-400 shrink-0 cursor-pointer" onClick={() => setOpen(true)} />
      </div>

      {open && (
        <ValidityPickerModal
          title="请选择有效期"
          value={value}
          onConfirm={(newVal) => {
            onChange(newVal);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

/** 单选可搜索下拉组件（用于所属行业MCC、开户支行名称） */
interface SearchableSelectProps {
  value: string;
  options: (string | { value: string; label: string; code?: string })[];
  placeholder?: string;
  onChange: (val: string) => void;
}

function SearchableSelect({ value, options, placeholder = '请选择', onChange }: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [popupPos, setPopupPos] = useState<{ top?: number; bottom?: number; left?: number; width?: number }>({});

  const updatePosition = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const isUp = spaceBelow < 260 && rect.top > 260;
    setPopupPos({
      ...(isUp ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      left: rect.left,
      width: rect.width,
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleScrollOrResize = () => {
      updatePosition();
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleOut = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node) &&
        popupRef.current &&
        !popupRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOut);
    return () => document.removeEventListener('mousedown', handleOut);
  }, []);

  const normalizedOptions = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  const filtered = normalizedOptions.filter((opt) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      opt.label.toLowerCase().includes(q) ||
      opt.value.toLowerCase().includes(q) ||
      (opt.code && opt.code.toLowerCase().includes(q))
    );
  });

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white cursor-pointer flex items-center justify-between hover:border-primary-400 transition"
      >
        <span className={value ? 'text-gray-900 truncate' : 'text-gray-400 truncate'}>
          {value || placeholder}
        </span>
        <ChevronDown size={14} className="text-gray-400 shrink-0 ml-1.5" />
      </div>

      {isOpen && (
        <div
          ref={popupRef}
          style={{ top: popupPos.top, bottom: popupPos.bottom, left: popupPos.left, width: popupPos.width }}
          className="fixed bg-white border border-gray-200 rounded-xl shadow-2xl z-[9999] overflow-hidden animate-in fade-in-50 zoom-in-95 duration-100 flex flex-col max-h-64"
        >
          <div className="p-2 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="输入关键字搜索..."
              autoFocus
              className="w-full text-xs bg-transparent outline-none text-gray-800 placeholder-gray-400"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-gray-400 hover:text-gray-600">
                <X size={12} />
              </button>
            )}
          </div>

          <div className="overflow-y-auto divide-y divide-gray-50">
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`px-3 py-2 text-xs cursor-pointer flex items-center justify-between transition hover:bg-primary-50 ${
                    value === opt.value ? 'bg-primary-50/70 text-primary-700 font-semibold' : 'text-gray-700'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {value === opt.value && <Check size={13} className="text-primary-600 shrink-0 ml-2" />}
                </div>
              ))
            ) : (
              <div className="p-4 text-xs text-gray-400 text-center">未搜索到匹配项</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MerchantBasicInfoChangeModal({ merchant, onClose, onSaved }: Props) {
  const operator = useAuthStore((s) => s.user?.username) ?? '系统管理员';
  const isHuaxiaGT = merchant.channel === '华夏自收单-GT';
  const isYisheng = merchant.channel === '易生';
  const isYinsheng = merchant.channel === '银盛';
  const isGuotong = merchant.channel === '国通' || merchant.channel === '国通-GY';
  const isLakala = merchant.channel === '拉卡拉';
  const isXingye = merchant.channel === '兴业自收单';
  const [activeTab, setActiveTab] = useState<TabKey>(isHuaxiaGT ? 'subject' : 'basic');
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  // 可编辑照片状态维护
  const initialImages: Record<string, string> = {
    businessLicenseImg: merchant.businessLicense || DEFAULT_IMAGE_MAP.businessLicenseImg,
    idCardFrontImg: DEFAULT_IMAGE_MAP.idCardFrontImg,
    idCardBackImg: DEFAULT_IMAGE_MAP.idCardBackImg,
    settlementCardImg: merchant.settlementCardImg || DEFAULT_IMAGE_MAP.settlementCardImg,
    // 易生渠道资料照片
    handHeldIdCardImg: DEFAULT_IMAGE_MAP.handHeldIdCardImg,
    cashierImg: DEFAULT_IMAGE_MAP.cashierImg,
    interiorImg: DEFAULT_IMAGE_MAP.interiorImg,
    storefrontImg: DEFAULT_IMAGE_MAP.storefrontImg,
    doorPlateImg: DEFAULT_IMAGE_MAP.doorPlateImg,
    surveyMaterial1Img: DEFAULT_IMAGE_MAP.surveyMaterial1Img,
    surveyMaterial2Img: DEFAULT_IMAGE_MAP.surveyMaterial2Img,
    clearingAuthImg: DEFAULT_IMAGE_MAP.clearingAuthImg,
    specialLicenseImg: DEFAULT_IMAGE_MAP.specialLicenseImg,
    // 银盛渠道资料照片
    rentalContractImg: DEFAULT_IMAGE_MAP.rentalContractImg,
    policyNoticeImg: DEFAULT_IMAGE_MAP.policyNoticeImg,
    supplement1Img: DEFAULT_IMAGE_MAP.supplement1Img,
    supplement2Img: DEFAULT_IMAGE_MAP.supplement2Img,
    supplement3Img: DEFAULT_IMAGE_MAP.supplement3Img,
    // 国通渠道资料照片
    settlerCashierImg: DEFAULT_IMAGE_MAP.settlerCashierImg,
    settlerStorefrontImg: DEFAULT_IMAGE_MAP.settlerStorefrontImg,
    surveyMaterial3Img: DEFAULT_IMAGE_MAP.surveyMaterial3Img,
    surveyMaterial4Img: DEFAULT_IMAGE_MAP.surveyMaterial4Img,
  };
  const [photos, setPhotos] = useState<Record<string, string>>(initialImages);
  const [changedPhotos, setChangedPhotos] = useState<Record<string, boolean>>({});

  const [form, setForm] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    init.id = merchant.id || '';
    init.merchantName = merchant.merchantName || '';
    init.operatingName = merchant.operatingName || merchant.merchantName || '';
    init.merchantNature = isHuaxiaGT ? '个体户' : (merchant.merchantNature || '个体户');
    init.aggregatedMerchantId = merchant.aggregatedMerchantId || '';
    init.thirdPartyMerchantId = merchant.thirdPartyMerchantId || '';
    init.salesPersonPhone = merchant.salesPersonPhone || merchant.duoxinbaoAccount || '13800000301';
    init.auditStatus = merchant.auditStatus || '审核通过';
    init.networkTime = merchant.onboardingTime || '2026-08-05 09:00:00';
    init.wechatMerchantId = merchant.wechatMerchantId || '';
    init.alipayMerchantId = merchant.alipayMerchantId || '';
    init.channel = merchant.channel || '';
    init.signupActivity = getMerchantSignupActivity(merchant);
    init.businessHours = '09:00 - 22:00';
    init.category1 = merchant.category1 || '5812-餐馆 (餐饮)';
    init.category2 = merchant.category2 || '综合零售';
    init.expansionMethod = '自主拓展';
    init.serviceProviderCode = 'SP2026001';
    init.businessLicense = merchant.businessLicense || '91440101MA5DEMPL01';
    init.registeredName = merchant.registeredName || merchant.operatingName || merchant.merchantName || '';
    init.legalPerson = merchant.legalPerson || merchant.contactPerson || '';
    // 营业执照法人姓名（与「法人姓名」分开维护，用于一致性校验）
    init.licenseLegalPerson = merchant.legalPerson || merchant.contactPerson || '';
    init.registeredAddress = merchant.registeredAddress || merchant.actualAddress || '广东省广州市天河区天河路123号首层';
    init.merchantRegion = merchant.merchantRegion || '广东省-广州市-天河区';
    init.actualAddress = merchant.actualAddress || '广东省广州市天河区天河路123号';
    // 兴业自收单：经营类型、商户基本信息「手机号」
    init.businessType = merchant.businessType || merchant.merchantNature || '个体户';
    init.merchantPhone = merchant.contactPhone || '';
    init.licenseExpiry = formatValidityDisplay(merchant.licenseExpiry, '2023-01-01 ~ 长期');
    init.idCardExpiry = formatValidityDisplay(merchant.idCardExpiry, '2023-01-01 ~ 2043-01-01');
    init.contactPhone = merchant.contactPhone || '13800000301';
    init.registeredCapital = '100万元';
    init.companyScale = merchant.companyScale || '0-50人';
    init.contactEmail = (merchant as any).contactEmail || 'merchant@dxcl.com';
    init.settlementType = merchant.settlementType || 'T1';
    init.idNumber = merchant.idNumber || '410101199001011234';
    init.bankRemark = '华夏自收单-GT商户进件专审备注信息';
    init.accountType = merchant.accountType || '对私法人';
    init.branchName = merchant.branchName || '华夏银行洛阳分行营业部';
    init.accountHolderName = merchant.accountHolderName || merchant.legalPerson || merchant.contactPerson || '';
    init.accountNumber = merchant.accountNumber || '6217003800001234567';
    init.reservedPhone = merchant.reservedPhone || merchant.contactPhone || '13800000301';
    init.settlementCycle = 'T1';
    init.wechatRate = '0.38%';
    init.alipayRate = '0.38%';
    init.unionpayDebitUnder1000 = '0.38%';
    init.unionpayCreditUnder1000 = '0.38%';
    init.unionpayDebitOver1000 = '0.46%';
    init.unionpayCreditOver1000 = '0.60%';
    init.bankName = merchant.bankName || '华夏银行';
    init.unionPayCode = merchant.unionPayCode || '304100000001';
    init.branchRegion = merchant.branchRegion || '河南省-洛阳市-洛龙区';
    init.idType = merchant.idType || '身份证';
    init.idAddress = merchant.idAddress || merchant.actualAddress || '';
    init.registeredRegion = (merchant as any).registeredRegion || merchant.merchantRegion || '广东省-广州市-天河区';
    // 易生渠道：附加信息
    init.cooperativeBankBranch = (merchant as any).cooperativeBankBranch || '中国银行广州天河支行';
    init.bankManagerName = (merchant as any).bankManagerName || '李经理';
    init.bankManagerNo = (merchant as any).bankManagerNo || 'BM2026001';
    return init;
  });

  const [error, setError] = useState('');
  /** 字段级校验错误（key → 提示文案），展示在对应输入框下方 */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);

  // 易生渠道：个人性质商户无营业执照类工商字段，不展示「经营信息」模块
  // 优先取 form.merchantNature（可能已被用户修改），为空时回退到 merchant.merchantType / merchant.merchantNature
  const isPersonalNature = ((form.merchantNature || merchant.merchantNature || merchant.merchantType || '') as string).trim() === '个人';
  const showYishengBusiness = isYisheng && !isPersonalNature;
  // 银盛渠道：同易生规则，个人性质不展示「经营信息」模块
  const showYinshengBusiness = isYinsheng && !isPersonalNature;
  // 银盛-法人信息（法人身份证号仅个人性质不可编辑）
  const yinshengLegalFields: FieldDef[] = [
    { key: 'legalPerson', label: '法人姓名' },
    { key: 'idNumber', label: '法人身份证号', disabled: isPersonalNature },
    { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange' },
    { key: 'contactPhone', label: '法人手机号' },
  ];

  // 易生-法人信息（统一最新规则：个人身份证号不可编辑，非个人可编辑）
  const yishengLegalFields: FieldDef[] = [
    { key: 'legalPerson', label: '法人姓名' },
    { key: 'idNumber', label: '法人身份证号', disabled: isPersonalNature },
    { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange' },
    { key: 'contactPhone', label: '法人手机号' },
  ];

  // 国通渠道：同易生规则，个人性质不展示「经营信息」模块
  const showGuotongBusiness = isGuotong && !isPersonalNature;
  // 国通-商户基本信息（公司规模仅非个人性质展示）
  const guotongBasicFields: FieldDef[] = [
    ...GUOTONG_BASIC_FIELDS,
    ...(isPersonalNature
      ? []
      : [{ key: 'companyScale', label: '公司规模', type: 'select' as const, options: ['0-50人', '50-100人', '100以上'] }]),
    { key: 'contactEmail', label: '邮箱' },
  ];
  // 国通-法人信息（法人身份证号仅个人性质不可编辑）
  const guotongLegalFields: FieldDef[] = [
    { key: 'legalPerson', label: '法人姓名' },
    { key: 'idNumber', label: '法人身份证号', disabled: isPersonalNature },
    { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange' },
    { key: 'contactPhone', label: '法人手机号' },
  ];

  // 兴业自收单渠道：同易生规则，个人性质不展示「经营信息」模块
  const showXingyeBusiness = isXingye && !isPersonalNature;

  // 拉卡拉渠道：同国通规则，个人性质不展示「经营信息」模块
  const showLakalaBusiness = isLakala && !isPersonalNature;
  // 拉卡拉-法人信息（法人身份证号仅个人性质不可编辑）
  const lakalaLegalFields: FieldDef[] = [
    { key: 'legalPerson', label: '法人姓名' },
    { key: 'idNumber', label: '法人身份证号', disabled: isPersonalNature },
    { key: 'idCardExpiry', label: '证件有效期', type: 'dateRange' },
    { key: 'contactPhone', label: '法人手机号' },
  ];

  const updateField = (key: string, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // 国通：「注册名称」不可编辑，修改「商户名称」时同步注册名称，
      // 既满足「商户名称与注册名称需保持一致」，也让新的商户名称支持变更。
      if (isGuotong && key === 'merchantName') {
        next.registeredName = value;
      }
      return next;
    });
    if (error) setError('');
    // 字段修改后清除该字段下方的校验提示
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  /** 上传更换本地图片 */
  const handlePhotoUpload = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotos((prev) => ({ ...prev, [key]: reader.result as string }));
        setChangedPhotos((prev) => ({ ...prev, [key]: true }));
        if (error) setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  /** 删除（清空）某张资料照片，并计入变更记录 */
  const handlePhotoDelete = (key: string) => {
    setPhotos((prev) => ({ ...prev, [key]: '' }));
    setChangedPhotos((prev) => ({ ...prev, [key]: true }));
    if (error) setError('');
  };

  /** 按 key 去重（例如「营业执照法人姓名」与「法人姓名」共用 legalPerson） */
  const dedupeFields = (list: FieldDef[]): FieldDef[] => {
    const seen = new Set<string>();
    return list.filter((f) => (seen.has(f.key) ? false : (seen.add(f.key), true)));
  };

  const getActiveFieldList = (): FieldDef[] => {
    if (isXingye) {
      return dedupeFields([
        ...(showXingyeBusiness ? XINGYE_BUSINESS_FIELDS : []),
        ...XINGYE_BASIC_FIELDS,
        ...XINGYE_LEGAL_FIELDS,
      ]);
    }
    if (isLakala) {
      return dedupeFields([
        ...(showLakalaBusiness ? LAKALA_BUSINESS_FIELDS : []),
        ...LAKALA_BASIC_FIELDS,
        ...lakalaLegalFields,
        ...LAKALA_EXTRA_FIELDS,
      ]);
    }
    if (isGuotong) {
      return dedupeFields([
        ...(showGuotongBusiness ? GUOTONG_BUSINESS_FIELDS : []),
        ...guotongBasicFields,
        ...guotongLegalFields,
        ...GUOTONG_EXTRA_FIELDS,
      ]);
    }
    if (isYisheng) {
      return dedupeFields([
        ...(showYishengBusiness ? YISHENG_BUSINESS_FIELDS : []),
        ...YISHENG_MERCHANT_BASIC_FIELDS,
        ...yishengLegalFields,
        ...YISHENG_EXTRA_FIELDS,
      ]);
    }
    if (isYinsheng) {
      return dedupeFields([
        ...(showYinshengBusiness ? YINSHENG_BUSINESS_FIELDS : []),
        ...YINSHENG_MERCHANT_BASIC_FIELDS,
        ...yinshengLegalFields,
        ...YINSHENG_EXTRA_FIELDS,
      ]);
    }
    if (isHuaxiaGT) {
      return [
        ...HUAXIA_BUSINESS_FIELDS,
        ...HUAXIA_BASIC_FIELDS,
        ...HUAXIA_LEGAL_FIELDS,
        ...HUAXIA_EXTRA_FIELDS,
        ...HUAXIA_SETTLEMENT_FIELDS,
        ...HUAXIA_RATE_FIELDS,
      ];
    }
    return [...BASIC_MAIN_FIELDS, ...BASIC_OTHER_FIELDS, ...CONTRACT_BUSINESS_FIELDS, ...SETTLEMENT_FIELDS];
  };

  const buildChanges = () => {
    const fields = getActiveFieldList();
    const changes: { field: string; oldValue: string; newValue: string }[] = [];
    
    // 文本字段对比
    fields.forEach((f) => {
      if (f.disabled) return;
      let oldValue = String((merchant as any)[f.key] ?? '');
      let newValue = String(form[f.key] ?? '').trim();

      // 「营业执照法人姓名」原始数据取自 merchant.legalPerson
      if (f.key === 'licenseLegalPerson') {
        oldValue = String(merchant.legalPerson ?? merchant.contactPerson ?? '');
      }

      // 有效期显示归一化后再比对
      if (f.key === 'licenseExpiry' || f.key === 'idCardExpiry') {
        oldValue = formatValidityDisplay(oldValue, f.key === 'licenseExpiry' ? '2023-01-01 ~ 长期' : '2023-01-01 ~ 2043-01-01');
        newValue = formatValidityDisplay(newValue);
      }

      if (oldValue !== newValue) {
        changes.push({ field: f.label, oldValue: oldValue || '—', newValue: newValue || '—' });
      }
    });

    // 图片更换对比
    const photoLabelMap: Record<string, string> = {
      businessLicenseImg: '营业执照照片',
      idCardFrontImg: '法人身份证人像面照片',
      idCardBackImg: '法人身份证国徽面照片',
      settlementCardImg: '结算银行卡照片',
      handHeldIdCardImg: '手持身份证照片（选填）',
      cashierImg: '收银台照片',
      interiorImg: '内部环境照',
      storefrontImg: '营业场所门头照',
      doorPlateImg: '门牌号照片',
      surveyMaterial1Img: '尽调材料一',
      surveyMaterial2Img: '尽调材料二',
      clearingAuthImg: '持清算授权书',
      specialLicenseImg: '特殊行业许可证',
      // 银盛/国通渠道
      rentalContractImg: '租赁合同',
      policyNoticeImg: '法人手持政策告知书',
      supplement1Img: '补充材料一',
      supplement2Img: '补充材料二',
      supplement3Img: '补充材料三',
      settlerCashierImg: '结算人站收银台照',
      settlerStorefrontImg: '结算人站门头照',
      surveyMaterial3Img: '尽调材料三',
      surveyMaterial4Img: '尽调材料四',
    };
    Object.keys(changedPhotos).forEach((k) => {
      if (changedPhotos[k]) {
        changes.push({
          field: photoLabelMap[k] || '资料照片',
          oldValue: '原图片',
          newValue: photos[k] ? '已更换新图片' : '已删除图片',
        });
      }
    });

    return changes;
  };

  /**
   * 保存前统一校验（返回 字段key → 提示文案，空对象表示通过）：
   * 1. 身份证 / 手机号 / 邮箱 合法性
   * 2. 法人姓名与营业执照法人姓名一致性
   * 3. 国通：地址类信息不允许特殊符号
   * 4. 执照类商户：商户名称需与注册名称保持一致
   */
  const validateForm = (): Record<string, string> => {
    const fields = getActiveFieldList();
    const enabled = fields.filter((f) => !f.disabled);
    const hasField = (key: string) => fields.some((f) => f.key === key);
    const valueOf = (key: string) => String(form[key] ?? '').trim();
    const errors: Record<string, string> = {};

    // 1) 身份证 / 手机号 / 邮箱 合法性
    for (const f of enabled) {
      const v = valueOf(f.key);
      if (!v) continue;
      if (f.key === 'idNumber' && !isValidIdCard(v)) {
        errors[f.key] = '请输入正确的身份证号码';
        continue;
      }
      if ((f.key === 'contactPhone' || f.key === 'merchantPhone' || f.key === 'reservedPhone') && !isValidPhone(v)) {
        errors[f.key] = `请输入正确的${f.label}`;
        continue;
      }
      if ((f.key === 'contactEmail' || f.key === 'email') && !isValidEmail(v)) {
        errors[f.key] = `请输入正确的${f.label}`;
      }
    }

    // 2) 法人姓名与营业执照法人姓名一致性（两个字段下方同时提示）
    const legalName = valueOf('legalPerson');
    const licenseLegalName = valueOf('licenseLegalPerson');
    if (hasField('licenseLegalPerson') && legalName && licenseLegalName && legalName !== licenseLegalName) {
      errors.legalPerson = '法人姓名与营业执照法人姓名需保持一致';
      errors.licenseLegalPerson = '法人姓名与营业执照法人姓名需保持一致';
    }

    // 3) 国通：地址类信息不允许特殊符号
    if (isGuotong) {
      enabled.forEach((f) => {
        const isAddress =
          f.key === 'registeredAddress' || f.key === 'actualAddress' || f.key === 'idAddress' || f.label.includes('地址');
        if (!isAddress) return;
        const v = String(form[f.key] ?? '');
        if (v && hasSpecialChar(v)) errors[f.key] = '请删除特殊符号';
      });
    }

    // 4) 执照类商户：商户名称需与注册名称保持一致（国通 / 拉卡拉 同样校验）
    const merchantNameEditable = enabled.some((f) => f.key === 'merchantName');
    if (hasField('registeredName') && merchantNameEditable) {
      const merchantNameVal = valueOf('merchantName');
      const registeredNameVal = valueOf('registeredName');
      if (merchantNameVal && registeredNameVal && merchantNameVal !== registeredNameVal) {
        errors.merchantName = '商户名称与注册名称需保持一致';
      }
    }

    return errors;
  };

  const handleSave = () => {
    const fields = getActiveFieldList();
    const required = fields.filter((f) => f.required && !f.disabled);
    const missing = required.find((f) => !String(form[f.key] ?? '').trim());
    if (missing) {
      // 必填项提示展示在对应输入框下方
      setError('');
      setFieldErrors({ [missing.key]: `请填写「${missing.label}」` });
      return;
    }

    const validateErrors = validateForm();
    if (Object.keys(validateErrors).length > 0) {
      setError('');
      setFieldErrors(validateErrors);
      return;
    }
    setFieldErrors({});

    const changes = buildChanges();
    if (changes.length === 0) {
      setError('未检测到任何字段或照片修改，请修改后再保存');
      return;
    }

    setConfirming(true);
  };

  const confirmSave = () => {
    const changes = buildChanges();
    const updated: Merchant = { ...merchant };
    const fields = getActiveFieldList();
    fields.forEach((f) => {
      if (!f.disabled) {
        (updated as any)[f.key] = String(form[f.key] ?? '').trim();
      }
    });

    // 确保证件有效期与营业执照有效期保存为 yyyy-mm-dd ~ yyyy-mm-dd 标准格式
    if (updated.licenseExpiry) {
      updated.licenseExpiry = formatValidityDisplay(updated.licenseExpiry, '2023-01-01 ~ 长期');
    }
    if (updated.idCardExpiry) {
      updated.idCardExpiry = formatValidityDisplay(updated.idCardExpiry, '2023-01-01 ~ 2043-01-01');
    }

    // 国通：注册名称不可编辑，商户名称变更时随新商户名称一并写回
    if (isGuotong && updated.merchantName) {
      updated.registeredName = updated.merchantName;
    }

    // 附带更新后的照片
    if (photos.settlementCardImg) {
      updated.settlementCardImg = photos.settlementCardImg;
    }
    if (photos.businessLicenseImg) {
      updated.businessLicense = photos.businessLicenseImg;
    }

    saveMerchantOverride(updated as unknown as { id: string } & Record<string, unknown>);
    appendStatusUpdateRecord({
      id: `${Date.now()}-${merchant.id}`,
      merchantId: merchant.id,
      merchantName: updated.merchantName,
      operatingName: updated.operatingName,
      merchantNature: updated.merchantNature,
      contactPerson: updated.contactPerson,
      contactPhone: updated.contactPhone,
      thirdPartyMerchantId: updated.thirdPartyMerchantId,
      aggregatedMerchantId: updated.aggregatedMerchantId,
      channel: updated.channel,
      auditStatus: updated.auditStatus,
      merchantStatus: updated.merchantStatus,
      operationType: '变更基础信息',
      operator,
      operationTime: formatNow(),
      changes,
    });

    // 提交成功后同步在「商户资料变更审核」生成变更类型为「变更基础信息」的记录
    const reviewRecordId = `bic-${Date.now()}-${merchant.id}`;
    const submitTime = formatNow();
    appendInfoChangeReviewRecord({
      id: reviewRecordId,
      merchantId: merchant.id,
      merchantName: updated.merchantName,
      operatingName: updated.operatingName,
      aggregatedMerchantId: updated.aggregatedMerchantId,
      merchantNature: updated.merchantNature || updated.merchantType || '',
      channel: updated.channel,
      thirdPartyMerchantId: updated.thirdPartyMerchantId || '',
      submitTime,
      submitter: operator,
      changeType: '变更基础信息',
      activityBefore: '—',
      activityAfter: '—',
      source: '管理后台',
      // 基本信息变更由系统自动完成平台审核，随后流转三方终审
      auditStatus: '审核通过',
      auditTime: submitTime,
      auditor: '系统自动审核',
      finalStatus: '审核中',
      thirdPartyUpdateTime: '—',
      changes: changes.map((c) => ({ field: c.field, before: c.oldValue, after: c.newValue })),
    });

    // 模拟三方审核结果回执：终审通过 / 终审驳回（驳回时在「查看驳回原因」中展示三方审核结果）
    const merchantIdNum = Number(merchant.id) || 0;
    const isRejected = merchantIdNum % 2 === 1;
    const thirdPartyRejectReasons = [
      '三方通道审核驳回：法人身份证人像面识别不清晰，无法完成身份核验，请重新上传清晰的证件照片后再次提交变更。',
      '三方通道审核驳回：营业执照登记的经营地址与实际经营地址不一致，请补充经营场所证明材料后再次提交。',
      '三方通道审核驳回：上传的门头照无法辨认商户名称，请重新上传清晰的门头照片后再次提交。',
    ];
    window.setTimeout(() => {
      updateInfoChangeReviewRecord(reviewRecordId, {
        finalStatus: isRejected ? '终审驳回' : '终审通过',
        thirdPartyUpdateTime: formatNow(),
        rejectReason: isRejected
          ? thirdPartyRejectReasons[merchantIdNum % thirdPartyRejectReasons.length]
          : undefined,
      });
    }, 1200);

    setConfirming(false);
    onSaved?.(updated);
    onClose();
  };

  const inputCls =
    'w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition bg-white';
  const disabledCls =
    'w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-gray-50 text-gray-400 cursor-not-allowed outline-none';

  const renderFieldInput = (f: FieldDef) => {
    const val = form[f.key] ?? '';
    const isDisabled = f.disabled || false;

    if (isDisabled) {
      return (
        <div className="relative w-full">
          <input type="text" value={val} disabled className={disabledCls} />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-300">
            <Lock size={12} />
          </span>
        </div>
      );
    }

    // 1. 日期区间（营业执照有效期、法人证件有效期）：单个输入框 + 日历弹窗 + 长期复选框
    if (f.type === 'dateRange') {
      return <ValidityRangeInput value={val} onChange={(newVal) => updateField(f.key, newVal)} />;
    }

    // 2. 所属行业（对应MCC选择，支持搜索）
    if (f.key === 'category1' || (f.type === 'searchSelect' && f.key === 'category1')) {
      return (
        <SearchableSelect
          value={val}
          options={MCC_INDUSTRY_OPTIONS}
          placeholder="请选择所属行业 (支持搜索MCC)"
          onChange={(newVal) => updateField(f.key, newVal)}
        />
      );
    }

    // 3. 开户支行名称 / 合作银行支行（支持搜索）
    if (f.key === 'branchName' || f.key === 'cooperativeBankBranch') {
      const isCooperative = f.key === 'cooperativeBankBranch';
      return (
        <SearchableSelect
          value={val}
          options={isCooperative ? COOPERATIVE_BANK_BRANCH_OPTIONS : BRANCH_NAME_OPTIONS}
          placeholder={isCooperative ? '请选择或搜索合作银行支行' : '请选择或搜索开户支行名称'}
          onChange={(newVal) => updateField(f.key, newVal)}
        />
      );
    }

    // 4. 所属区域（单个联想输入框，输入省/市/区任意一级关键字即可联想完整路径）
    if (f.type === 'regionCascader' || f.key === 'merchantRegion' || f.key === 'registeredRegion') {
      return <RegionSearchSelect value={val} onChange={(newVal) => updateField(f.key, newVal)} />;
    }

    // 5. 单选项（公司规模、商户性质等）—— 统一使用 MD3 风格下拉
    if (f.type === 'select') {
      return (
        <M3Select
          value={val}
          options={(f.options || []).map((opt) => ({ value: opt, label: opt }))}
          placeholder={`请选择${f.label}`}
          searchable={false}
          onChange={(newVal) => updateField(f.key, Array.isArray(newVal) ? String(newVal[0] ?? '') : String(newVal))}
        />
      );
    }

    if (f.type === 'textarea') {
      return (
        <textarea
          value={val}
          placeholder={f.placeholder || `请输入${f.label}`}
          onChange={(e) => updateField(f.key, e.target.value)}
          rows={2}
          className={`${inputCls} resize-none`}
        />
      );
    }

    return (
      <input
        type="text"
        value={val}
        placeholder={f.placeholder || `请输入${f.label}`}
        onChange={(e) => updateField(f.key, e.target.value)}
        className={inputCls}
      />
    );
  };

  /** 渲染字段网格 */
  /** 字段单元格：输入控件 + 下方校验提示 */
  const renderFieldCell = (f: FieldDef) => (
    <div className="w-full">
      {renderFieldInput(f)}
      {fieldErrors[f.key] && (
        <p className="text-[11px] text-rose-500 mt-1 leading-4 flex items-center gap-0.5">
          <AlertCircle size={11} className="shrink-0" />
          {fieldErrors[f.key]}
        </p>
      )}
    </div>
  );

  const renderFieldRows = (fieldList: FieldDef[]) => {
    const rows: (FieldDef[] | FieldDef)[] = [];
    let i = 0;
    while (i < fieldList.length) {
      const f = fieldList[i];
      if (f.colSpan === 2) {
        rows.push(f);
        i++;
      } else {
        const next = fieldList[i + 1];
        if (next && next.colSpan !== 2) {
          rows.push([f, next]);
          i += 2;
        } else {
          rows.push([f]);
          i++;
        }
      }
    }

    return (
      <div className="border border-gray-200 rounded-xl shadow-sm bg-white">
        {rows.map((row, idx) => {
          const isLast = idx === rows.length - 1;
          if (Array.isArray(row)) {
            const [f1, f2] = row;
            return (
              <div
                key={idx}
                className={`grid grid-cols-[140px_1fr_140px_1fr] ${isLast ? '' : 'border-b border-gray-200'}`}
              >
                {/* 字段1 */}
                <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                  {f1.label}
                  {f1.required && !f1.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                </div>
                <div className="px-4 py-2 border-r border-gray-200 flex items-center">{renderFieldCell(f1)}</div>
                {/* 字段2 */}
                {f2 ? (
                  <>
                    <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                      {f2.label}
                      {f2.required && !f2.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                    </div>
                    <div className="px-4 py-2 flex items-center">{renderFieldCell(f2)}</div>
                  </>
                ) : (
                  <>
                    <div className="px-4 py-3 bg-gray-50 border-r border-gray-200 border-l border-gray-200" />
                    <div className="px-4 py-2" />
                  </>
                )}
              </div>
            );
          } else {
            // 跨列字段独占一行
            return (
              <div
                key={idx}
                className={`grid grid-cols-[140px_1fr_140px_1fr] ${isLast ? '' : 'border-b border-gray-200'}`}
              >
                <div className="px-4 py-3 bg-gray-50 text-sm text-gray-600 font-medium border-r border-gray-200 flex items-center">
                  {row.label}
                  {row.required && !row.disabled && <span className="text-rose-500 ml-0.5">*</span>}
                </div>
                <div className="px-4 py-2 col-span-3 flex items-center">{renderFieldCell(row)}</div>
              </div>
            );
          }
        })}
      </div>
    );
  };

  /** 渲染支持编辑/更换的照片卡片组件 */
  const renderEditableImageCard = (photoKey: string, title: string) => {
    const rawSrc = photos[photoKey];
    return (
      <EditableImageCard
        key={photoKey}
        photoKey={photoKey}
        title={title}
        src={rawSrc === '' ? '' : rawSrc || DEFAULT_IMAGE_MAP[photoKey]}
        isUpdated={changedPhotos[photoKey]}
        onPreview={setPreviewSrc}
        onUpload={handlePhotoUpload}
        onDelete={handlePhotoDelete}
      />
    );
  };

  /** 渲染纯展示照片卡片（无放大/更换按钮，用于易生附件信息） */
  const renderStaticImageCard = (title: string, src: string) => (
    <div className="flex flex-col gap-1.5 w-[150px]">
      <span className="text-xs font-semibold text-gray-700 truncate">{title}</span>
      <div className="relative aspect-[4/3] w-full rounded-xl border border-gray-200 overflow-hidden bg-slate-100 shadow-sm">
        <img src={src} alt={title} className="w-full h-full object-cover" />
        <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[11px] px-2 py-0.5 text-center truncate">
          {title}
        </div>
      </div>
    </div>
  );

  /** 渲染只读照片卡片（附件等） */
  const renderReadOnlyImageCard = (title: string, src: string) => (
    <div
      onClick={() => setPreviewSrc(src)}
      className="group relative aspect-[4/3] w-[140px] rounded-xl border border-gray-200 overflow-hidden cursor-pointer bg-slate-100 hover:shadow-md transition"
    >
      <img src={src} alt={title} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex flex-col items-center justify-center text-white text-xs gap-1">
        <ZoomIn size={18} />
        <span>点击放大</span>
      </div>
      <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[11px] px-2 py-0.5 text-center truncate">
        {title}
      </div>
    </div>
  );

  // 易生渠道：企业性质商户门牌号为必填附件
  const isEnterpriseNature = (form.merchantNature || '') === '企业';

  // 易生/银盛/国通/拉卡拉/兴业自收单渠道：无页签；华夏自收单-GT tabs；其余为基本/签约/结算
  const tabs: { key: TabKey; label: string }[] =
    isYisheng || isYinsheng || isGuotong || isLakala || isXingye
    ? []
    : isHuaxiaGT
    ? [
        { key: 'subject', label: '主体信息' },
        { key: 'settlement', label: '结算信息' },
        { key: 'rate', label: '费率信息' },
        { key: 'attachment', label: '附件信息' },
      ]
    : [
        { key: 'basic', label: '基本信息' },
        { key: 'contract', label: '签约信息' },
        { key: 'settlement', label: '结算信息' },
      ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-[28px] shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* 头部固定信息区（增强展示商户审核状态、业务员账号） */}
        <div className="px-7 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-primary-50 flex items-center justify-center text-primary-600 shadow-sm shrink-0">
              <PencilLine size={22} />
            </span>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-gray-900">商户基本信息变更</h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                    isHuaxiaGT
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {merchant.channel || '自收单'}
                </span>
                {/* 商户审核状态 */}
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                    merchant.auditStatus?.trim() === '审核通过'
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : merchant.auditStatus?.trim() === '终审中' || merchant.auditStatus?.trim() === '预检中'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {merchant.auditStatus || '审核状态未知'}
                </span>
              </div>
              
              {/* 关键身份信息固定展示 */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-500 mt-1.5">
                {isXingye ? (
                  <>
                    <span>
                      业务员手机号：<span className="font-mono text-gray-700">{form.salesPersonPhone || '—'}</span>
                    </span>
                    <span>
                      商户性质：<span className="text-gray-700">{form.merchantNature || '—'}</span>
                    </span>
                    <span>
                      报名银行活动：<span className="text-gray-700">{form.signupActivity || '—'}</span>
                    </span>
                  </>
                ) : isGuotong || isLakala ? (
                  <>
                    <span>
                      业务员手机号：<span className="font-mono text-gray-700">{form.salesPersonPhone || '—'}</span>
                    </span>
                    <span>
                      商户性质：<span className="text-gray-700">{form.merchantNature || '—'}</span>
                    </span>
                  </>
                ) : isYisheng || isYinsheng ? (
                  <>
                    <span>
                      业务员手机号：<span className="font-mono text-gray-700">{form.salesPersonPhone || '—'}</span>
                    </span>
                    <span>
                      商户性质：<span className="text-gray-700">{form.merchantNature || '—'}</span>
                    </span>
                    {isYisheng && (
                      <span>
                        账户类型：<span className="text-gray-700">{form.accountType || '—'}</span>
                      </span>
                    )}
                    {isYinsheng && (
                      <>
                        <span>
                          结算类型：<span className="text-gray-700">{form.settlementType || '—'}</span>
                        </span>
                        <span>
                          报名银行活动：<span className="text-gray-700">{form.signupActivity || '—'}</span>
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <span>
                      商户名称：<strong className="text-gray-900">{merchant.merchantName}</strong>
                    </span>
                    <span>
                      聚合商户号：<span className="font-mono text-gray-700">{merchant.aggregatedMerchantId || '—'}</span>
                    </span>
                    <span>
                      业务员账号：<span className="font-mono text-gray-700">{merchant.duoxinbaoAccount || merchant.salesPersonPhone || '—'}</span>
                    </span>
                    <span>
                      操作人：<span className="text-gray-700">{operator}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* 小心操作提示 */}
        <div className="px-7 pt-4 shrink-0">
          <div className="flex items-start gap-2.5 text-amber-800 bg-amber-50/80 p-3 rounded-2xl border border-amber-200/60">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold">请谨慎操作！</p>
              <p>
                该功能用于纠正商户信息错误，保存后永久留痕，可在「商户资料变更记录」中查看变更明细。
              </p>
            </div>
          </div>
        </div>

        {/* Tab 导航（易生渠道无页签） */}
        {tabs.length > 0 && (
          <div className="px-7 pt-3 shrink-0">
            <div className="flex border-b border-gray-200">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-5 py-3 text-sm font-semibold transition border-b-2 -mb-px ${
                    activeTab === t.key
                      ? 'text-primary-600 border-primary-600'
                      : 'text-gray-500 border-transparent hover:text-gray-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 表单内容区 */}
        <div className="flex-1 overflow-y-auto px-7 py-5">
          {/* ===================== 兴业自收单渠道 模式（无页签，四模块） ===================== */}
          {isXingye ? (
            <div className="space-y-6">
              {/* 模块一：经营信息（仅非个人性质商户展示；营业执照不可编辑） */}
              {showXingyeBusiness && (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                    经营信息
                  </h4>
                  <div className="mb-4">
                    <div className="flex gap-4">
                      {renderReadOnlyImageCard('营业执照', photos.businessLicenseImg || DEFAULT_IMAGE_MAP.businessLicenseImg)}
                    </div>
                  </div>
                  {renderFieldRows(XINGYE_BUSINESS_FIELDS)}
                </div>
              )}

              {/* 模块二：商户基本信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  商户基本信息
                </h4>
                {renderFieldRows(XINGYE_BASIC_FIELDS)}
              </div>

              {/* 模块三：法人信息（照片与字段均不可编辑） */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  法人信息
                </h4>
                <div className="flex gap-5 mb-4">
                  {XINGYE_LEGAL_PHOTOS.map((p) =>
                    renderReadOnlyImageCard(p.label, photos[p.key] || DEFAULT_IMAGE_MAP[p.key])
                  )}
                </div>
                {renderFieldRows(XINGYE_LEGAL_FIELDS)}
              </div>

              {/* 模块四：附件信息（4 列网格，均可更换） */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附件信息
                </h4>
                <div className="grid grid-cols-4 gap-5">
                  {XINGYE_ATTACHMENTS.map((item) => (
                    <div key={item.key} className="flex flex-col items-center">
                      {renderEditableImageCard(
                        item.key,
                        item.optional ? `${item.label}（选填）` : item.label
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : /* ===================== 拉卡拉渠道 模式（无页签，五模块） ===================== */ isLakala ? (
            <div className="space-y-6">
              {/* 模块一：经营信息（仅非个人性质商户展示） */}
              {showLakalaBusiness && (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                    经营信息
                  </h4>
                  <div className="mb-4">
                    <div className="flex gap-4">
                      {renderEditableImageCard('businessLicenseImg', '营业执照')}
                    </div>
                  </div>
                  {renderFieldRows(LAKALA_BUSINESS_FIELDS)}
                </div>
              )}

              {/* 模块二：商户基本信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  商户基本信息
                </h4>
                {renderFieldRows(LAKALA_BASIC_FIELDS)}
              </div>

              {/* 模块三：法人信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  法人信息
                </h4>
                <div className="flex gap-5 mb-4">
                  {LAKALA_LEGAL_PHOTOS.map((p) => renderEditableImageCard(p.key, p.label))}
                </div>
                {renderFieldRows(lakalaLegalFields)}
              </div>

              {/* 模块四：附件信息（可更换） */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附件信息
                </h4>
                <div className="grid grid-cols-4 gap-5">
                  {LAKALA_ATTACHMENTS.map((item) => (
                    <div key={item.key} className="flex flex-col items-center">
                      {renderEditableImageCard(
                        item.key,
                        item.optional ? `${item.label}（选填）` : item.label
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 模块五：附加信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附加信息
                </h4>
                {renderFieldRows(LAKALA_EXTRA_FIELDS)}
              </div>
            </div>
          ) : /* ===================== 国通渠道 模式（无页签，五模块） ===================== */ isGuotong ? (
            <div className="space-y-6">
              {/* 模块一：经营信息（仅非个人性质商户展示） */}
              {showGuotongBusiness && (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                    经营信息
                  </h4>
                  <div className="mb-4">
                    <div className="flex gap-4">
                      {renderEditableImageCard('businessLicenseImg', '营业执照')}
                    </div>
                  </div>
                  {renderFieldRows(GUOTONG_BUSINESS_FIELDS)}
                </div>
              )}

              {/* 模块二：商户基本信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  商户基本信息
                </h4>
                {renderFieldRows(guotongBasicFields)}
              </div>

              {/* 模块三：法人信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  法人信息
                </h4>
                <div className="flex gap-5 mb-4">
                  {GUOTONG_LEGAL_PHOTOS.map((p) => renderEditableImageCard(p.key, p.label))}
                </div>
                {renderFieldRows(guotongLegalFields)}
              </div>

              {/* 模块四：附件信息（可更换） */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附件信息
                </h4>
                <div className="grid grid-cols-4 gap-5">
                  {GUOTONG_ATTACHMENTS.map((item) => (
                    <div key={item.key} className="flex flex-col items-center">
                      {renderEditableImageCard(
                        item.key,
                        item.optional ? `${item.label}（选填）` : item.label
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 模块五：附加信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附加信息
                </h4>
                {renderFieldRows(GUOTONG_EXTRA_FIELDS)}
              </div>
            </div>
          ) : /* ===================== 银盛渠道 模式（无页签，五模块） ===================== */ isYinsheng ? (
            <div className="space-y-6">
              {/* 模块一：经营信息（仅非个人性质商户展示） */}
              {showYinshengBusiness && (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                    经营信息
                  </h4>
                  <div className="mb-4">
                    <div className="flex gap-4">
                      {renderEditableImageCard('businessLicenseImg', '营业执照')}
                    </div>
                  </div>
                  {renderFieldRows(YINSHENG_BUSINESS_FIELDS)}
                </div>
              )}

              {/* 模块二：商户基本信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  商户基本信息
                </h4>
                {renderFieldRows(YINSHENG_MERCHANT_BASIC_FIELDS)}
              </div>

              {/* 模块三：法人信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  法人信息
                </h4>
                <div className="flex gap-5 mb-4">
                  {YINSHENG_LEGAL_PHOTOS.map((p) => renderEditableImageCard(p.key, p.label))}
                </div>
                {renderFieldRows(yinshengLegalFields)}
              </div>

              {/* 模块四：附件信息（纯展示） */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附件信息
                </h4>
                <div className="grid grid-cols-4 gap-5">
                  {YINSHENG_ATTACHMENTS.map((item) => (
                    <div key={item.key} className="flex flex-col items-center">
                      {renderEditableImageCard(
                        item.key,
                        item.optional ? `${item.label}（选填）` : item.label
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 模块五：附加信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附加信息
                </h4>
                {renderFieldRows(YINSHENG_EXTRA_FIELDS)}
              </div>
            </div>
          ) : /* ===================== 易生渠道 模式（无页签，四模块） ===================== */ isYisheng ? (
            <div className="space-y-6">
              {/* 模块一：经营信息（仅非个人性质商户展示） */}
              {showYishengBusiness && (
                <div>
                  <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                    经营信息
                  </h4>
                  <div className="mb-4">
                    <div className="flex gap-4">
                      {renderEditableImageCard('businessLicenseImg', '营业执照')}
                    </div>
                  </div>
                  {renderFieldRows(YISHENG_BUSINESS_FIELDS)}
                </div>
              )}

              {/* 模块二：商户基本信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  商户基本信息
                </h4>
                {renderFieldRows(YISHENG_MERCHANT_BASIC_FIELDS)}
              </div>

              {/* 模块三：法人信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  法人信息
                </h4>
                <div className="flex gap-5 mb-4">
                  {YISHENG_LEGAL_PHOTOS.map((p) => renderEditableImageCard(p.key, p.label))}
                </div>
                {renderFieldRows(yishengLegalFields)}
              </div>

              {/* 模块四：附件信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附件信息
                </h4>
                <div className="grid grid-cols-4 gap-5">
                  {YISHENG_ATTACHMENTS.map((item) => (
                    <div key={item.key} className="flex flex-col items-center">
                      {renderEditableImageCard(
                        item.key,
                        `${item.label}${item.optional ? '（选填）' : ''}${
                          item.enterpriseRequired && isEnterpriseNature ? '（必填）' : ''
                        }`
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 模块五：附加信息 */}
              <div>
                <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-primary-600 rounded-full"></span>
                  附加信息
                </h4>
                {renderFieldRows(YISHENG_EXTRA_FIELDS)}
              </div>
            </div>
          ) : /* ===================== 华夏自收单-GT 模式 ===================== */ isHuaxiaGT ? (
            <div>
              {/* Tab 1: 主体信息（全部可编辑） */}
              {activeTab === 'subject' && (
                <div className="space-y-6">
                  {/* 模块一：经营信息 */}
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      经营信息
                    </h4>
                    {renderFieldRows(HUAXIA_BUSINESS_FIELDS)}
                    <div className="mt-4">
                      <span className="text-xs font-semibold text-gray-600 mb-2 block">营业执照照片:</span>
                      <div className="flex gap-4">
                        {renderEditableImageCard('businessLicenseImg', '营业执照')}
                      </div>
                    </div>
                  </div>

                  {/* 模块二：商户基础信息 */}
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      商户基础信息
                    </h4>
                    {renderFieldRows(HUAXIA_BASIC_FIELDS)}
                  </div>

                  {/* 模块三：法人信息 */}
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      法人信息
                    </h4>
                    {renderFieldRows(HUAXIA_LEGAL_FIELDS)}
                    <div className="mt-4">
                      <span className="text-xs font-semibold text-gray-600 mb-2 block">法人身份证照片:</span>
                      <div className="flex gap-5">
                        {renderEditableImageCard('idCardFrontImg', '法人身份证人像面')}
                        {renderEditableImageCard('idCardBackImg', '法人身份证国徽面')}
                      </div>
                    </div>
                  </div>

                  {/* 模块七：附加信息 */}
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      附加信息
                    </h4>
                    {renderFieldRows(HUAXIA_EXTRA_FIELDS)}
                  </div>
                </div>
              )}

              {/* Tab 2: 结算信息（全部可编辑） */}
              {activeTab === 'settlement' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      对私法人结算
                    </h4>
                    {renderFieldRows(HUAXIA_SETTLEMENT_FIELDS)}
                    <div className="mt-4">
                      <span className="text-xs font-semibold text-gray-600 mb-2 block">银行卡照片:</span>
                      <div className="flex gap-4">
                        {renderEditableImageCard('settlementCardImg', '银行卡卡号面')}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: 费率信息（只读锁定） */}
              {activeTab === 'rate' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      费率信息
                      <span className="text-xs text-gray-400 font-normal">（此模块内容不可编辑）</span>
                    </h4>
                    {renderFieldRows(HUAXIA_RATE_FIELDS)}
                  </div>
                </div>
              )}

              {/* Tab 4: 附件信息（只读锁定） */}
              {activeTab === 'attachment' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-4 bg-emerald-600 rounded-full"></span>
                      附件材料明细（8类）
                      <span className="text-xs text-gray-400 font-normal">（此模块内容不可编辑，仅供查看）</span>
                    </h4>
                    <div className="grid grid-cols-4 gap-5">
                      {HUAXIA_ATTACHMENTS.map((item, i) => (
                        <div key={i} className="flex flex-col items-center">
                          {renderReadOnlyImageCard(item.name, item.src)}
                          <span className="text-xs text-gray-500 mt-2 font-medium">
                            {item.name}
                            {item.optional && <span className="text-gray-400">（选填）</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ===================== 通用/兴业自收单 模式 ===================== */
            <div>
              {activeTab === 'basic' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">基本信息</h4>
                    {renderFieldRows(BASIC_MAIN_FIELDS)}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">其他基本信息</h4>
                    {renderFieldRows(BASIC_OTHER_FIELDS)}
                  </div>
                </div>
              )}

              {activeTab === 'contract' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">签约主体信息</h4>
                    {renderFieldRows(CONTRACT_BUSINESS_FIELDS)}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">签约材料图片</h4>
                    <div className="grid grid-cols-4 gap-4">
                      {IMAGE_MATERIALS.map((img) => (
                        <div
                          key={img.key}
                          onClick={() => setPreviewSrc(DEFAULT_IMAGE_MAP.businessLicenseImg)}
                          className="group relative aspect-[4/3] rounded-xl border border-gray-200 overflow-hidden cursor-pointer bg-gray-50 hover:shadow-md transition"
                        >
                          <div className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br ${img.gradient}`}>
                            <span className="text-3xl mb-1">{img.icon}</span>
                            <span className={`text-xs font-semibold ${img.iconColor}`}>{img.label}</span>
                          </div>
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs gap-1">
                            <ZoomIn size={16} />
                            <span>放大查看</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'settlement' && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">结算账户信息</h4>
                    {renderFieldRows(SETTLEMENT_FIELDS)}
                  </div>
                  <div className="mt-4">
                    <span className="text-xs font-semibold text-gray-600 mb-2 block">结算卡照片:</span>
                    <div className="flex gap-4">
                      {merchant.settlementCardImg ? (
                        <div
                          onClick={() => setPreviewSrc(merchant.settlementCardImg!)}
                          className="group relative aspect-[4/3] w-[140px] rounded-xl border border-gray-200 overflow-hidden cursor-pointer bg-slate-100 hover:shadow-md transition"
                        >
                          <img
                            src={merchant.settlementCardImg}
                            alt="结算卡照片"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs gap-1">
                            <ZoomIn size={16} />
                            <span>放大查看</span>
                          </div>
                        </div>
                      ) : (
                        <div className="aspect-[4/3] w-[140px] rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-gray-400 text-xs">
                          暂无照片
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部操作栏 */}
        <div className="px-7 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
          <div className="text-xs text-gray-500">
            {error ? (
              <span className="text-rose-600 font-medium flex items-center gap-1.5">
                <AlertCircle size={14} />
                {error}
              </span>
            ) : buildChanges().length > 0 ? (
              <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                <Check size={14} />
                已检测到 <strong>{buildChanges().length}</strong> 项字段/材料修改
              </span>
            ) : (
              <span>未修改任何内容</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 transition text-sm font-medium"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition text-sm font-medium flex items-center gap-2 shadow-sm active:scale-95"
            >
              保存修改
            </button>
          </div>
        </div>
      </div>


      {/* 二次确认修改弹框 */}
      {confirming && (
        <div className="fixed inset-0 bg-black/60 z-[120] flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 border border-gray-100 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-amber-600">
              <span className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
                <AlertTriangle size={22} />
              </span>
              <div>
                <h3 className="font-bold text-gray-900 text-base">确认保存基础资料修改？</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  本次修改将更变 <strong>{buildChanges().length}</strong> 项数据并存入「商户资料变更记录」
                </p>
              </div>
            </div>

            {/* 变更对比列表清单 */}
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 max-h-56 overflow-y-auto space-y-2 text-xs">
              {buildChanges().map((c, idx) => (
                <div key={idx} className="flex items-start gap-2 bg-white p-2 rounded-lg border border-slate-100 shadow-2xs">
                  <span className="font-semibold text-gray-700 min-w-[100px] shrink-0">【{c.field}】</span>
                  <div className="flex-1 flex items-center gap-1.5 flex-wrap">
                    <span className="text-gray-400 line-through truncate max-w-[130px]">{c.oldValue}</span>
                    <span className="text-gray-400">→</span>
                    <span className="text-emerald-600 font-medium truncate max-w-[150px]">{c.newValue}</span>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg leading-relaxed">
              ⚠️ 此操作涉及商户关键核心信息，保存后立即生效并永久留痕。请再次仔细核对！
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-xl transition"
              >
                返回修改
              </button>
              <button
                type="button"
                onClick={confirmSave}
                className="px-5 py-2 text-sm text-white bg-primary-600 hover:bg-primary-700 rounded-xl font-medium shadow-sm transition"
              >
                确认保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 照片放大预览 Modal */}
      {previewSrc && (
        <div
          className="fixed inset-0 bg-black/80 z-[150] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          onClick={() => setPreviewSrc(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-black/50 p-2 shadow-2xl">
            <button
              onClick={() => setPreviewSrc(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center transition"
            >
              <X size={20} />
            </button>
            <img
              src={previewSrc}
              alt="大图预览"
              className="w-auto h-auto max-h-[85vh] max-w-full object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
