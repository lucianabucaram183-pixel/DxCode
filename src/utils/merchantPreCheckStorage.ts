import { MerchantPreCheckItem } from '../types/merchantPreCheck';
import { completeChannelSwitch, removeMerchantOverride, CHANNEL_SWITCH_CHANGED_EVENT } from './merchantStorage';

const STORAGE_KEY = 'dxcl_merchant_precheck_records_v5';

// 默认进件资料填补器，确保每条商户记录均有完整的高保真预检数据
const createPreCheckItem = (base: Partial<MerchantPreCheckItem> & {
  id: string;
  merchantId: string;
  merchantName: string;
  contactPerson: string;
  contactPhone: string;
  submitTime: string;
  entryType: '正常入网' | '切换通道';
  deviceType: string;
  channel: string;
  preCheckStatus: '待预检' | '预检中' | '预检驳回' | '预检通过';
}): MerchantPreCheckItem => {
  return {
    qrCodeId: base.qrCodeId || '85229',
    bankActivity: base.bankActivity || '测试平安合作分行',
    merchantStatus: base.merchantStatus || '正常',
    salesmanPhone: base.salesmanPhone || '18252224444',
    merchantNature: base.merchantNature || '个体户',
    licenseImage: base.licenseImage || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600',
    legalPersonName: base.legalPersonName || base.contactPerson,
    creditCode: base.creditCode || '92410100MA46EUHB6X',
    licenseStartDate: base.licenseStartDate || '2019-03-19',
    licenseEndDate: base.licenseEndDate || '',
    licenseIsLongTerm: base.licenseIsLongTerm !== undefined ? base.licenseIsLongTerm : true,
    registeredName: base.registeredName || base.merchantName,
    registeredCapital: base.registeredCapital || '0',
    registeredAddress: base.registeredAddress || '郑州市郑东新区金水东路49号绿地原盛国际3号楼C座17层355B',
    operatingName: base.operatingName || base.merchantName,
    industryCategory: base.industryCategory || '快餐店 (5814)',
    mainBusiness: base.mainBusiness || '餐饮',
    merchantQualification: base.merchantQualification || '一般商户',
    storeLocation: base.storeLocation || '商业区',
    businessLandType: base.businessLandType || '租用',
    region: base.region || '河南省郑州市金水区',
    actualAddress: base.actualAddress || '郑州市金水区花园路国基路',
    contactEmail: base.contactEmail || 'cs@163.com',
    idCardFrontImage: base.idCardFrontImage || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600',
    idCardBackImage: base.idCardBackImage || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600',
    legalPerson: base.legalPerson || base.contactPerson,
    idCardNumber: base.idCardNumber || '410221199609198820',
    legalPersonPhone: base.legalPersonPhone || base.contactPhone,
    idCardStartDate: base.idCardStartDate || '2023-08-29',
    idCardEndDate: base.idCardEndDate || '2043-08-29',
    idCardIsLongTerm: base.idCardIsLongTerm || false,
    accountType: base.accountType || '对私法人',
    bankPartnerBranch: base.bankPartnerBranch || '平安银行红河分行',
    bankCardImage: base.bankCardImage || 'https://images.unsplash.com/photo-1556742049-0a67c5574f73?w=600',
    accountName: base.accountName || base.contactPerson,
    accountNumber: base.accountNumber || '6236600055308621',
    bankCity: base.bankCity || '河南省郑州市',
    openBranchName: base.openBranchName || '平安银行股份有限公司郑州花园路支行',
    settlementPeriod: base.settlementPeriod || 'D1',
    wechatRate: base.wechatRate || '0.38',
    alipayRate: base.alipayRate || '0.38',
    unionpayDebitRate: base.unionpayDebitRate || '0.38',
    unionpayCreditRate: base.unionpayCreditRate || '0.6',
    pinganDebitQrRate: base.pinganDebitQrRate || '0.38',
    pinganCreditQrRate: base.pinganCreditQrRate || '0.6',
    doorImage: base.doorImage || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600',
    cashierImage: base.cashierImage || 'https://images.unsplash.com/photo-1556740758-90de374c12ad?w=600',
    indoorImage1: base.indoorImage1 || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600',
    indoorImage2: base.indoorImage2 || '',
    indoorImage3: base.indoorImage3 || '',
    noticeLetterUploadedImage: base.noticeLetterUploadedImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600',
    noticeLetterKeepImage: base.noticeLetterKeepImage || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600',
    leaseImage1: base.leaseImage1 || '',
    leaseImage2: base.leaseImage2 || '',
    rejectHistory: base.rejectHistory || [
      {
        time: '2026.10.19 18:10:05',
        auditor: '赵审核',
        reason: '法人身份证反面照片模糊，且结算银行卡开户行信息与填报支行不匹配，请核实后重新提交预检。',
      },
    ],
    ...base,
  };
};

export const INITIAL_PRECHECK_RECORDS: MerchantPreCheckItem[] = [
  // 1. 平安自收单 (原型截图对应真实商户)
  createPreCheckItem({
    id: 'MPC-1230451',
    merchantId: '1230451',
    merchantName: '郑州市郑东新区鑫尔达电子商行',
    contactPerson: '李连珠',
    contactPhone: '18267778888',
    submitTime: '2026.10.15 16:54:20',
    entryType: '正常入网',
    deviceType: '纯码牌',
    qrCodeId: '85229',
    bankActivity: '测试平安合作分行',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '平安自收单',
    branchBankName: '平安银行郑州分行',
    bankUnionCode: '307491000780(平安银行郑州分行)',
  }),
  createPreCheckItem({
    id: 'MPC-1230448',
    merchantId: '1230448',
    merchantName: '郑州市郑东新区鑫尔达电子商行',
    contactPerson: '李连珠',
    contactPhone: '18267778888',
    submitTime: '2026.10.16 11:59:19',
    entryType: '正常入网',
    deviceType: '纯码牌',
    qrCodeId: '51042',
    bankActivity: '测试平安合作分行',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '平安自收单',
  }),
  createPreCheckItem({
    id: 'MPC-1230620',
    merchantId: '1230620',
    merchantName: '郑州市中原区平安乐享生活馆',
    contactPerson: '方振强',
    contactPhone: '18638117766',
    submitTime: '2026.10.25 15:10:18',
    entryType: '切换通道',
    deviceType: '碰一下云音箱',
    qrCodeId: '610002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '平安自收单',
  }),

  // 2. 中投 (原型保留数据 + 切换通道)
  createPreCheckItem({
    id: 'MPC-1230131',
    merchantId: '1230131',
    merchantName: '南京基格信息服务有限公司',
    contactPerson: '陈燕',
    contactPhone: '15515673871',
    submitTime: '2026.10.15 17:01:06',
    entryType: '正常入网',
    deviceType: '碰一下云音箱',
    qrCodeId: '275110',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '中投',
    clearingBankName: '中投银行南京分行',
    branchBankName: '中投银行南京鼓楼支行',
    bankUnionCode: '313301000125(中投银行南京鼓楼支行)',
  }),
  createPreCheckItem({
    id: 'MPC-1230614',
    merchantId: '1230614',
    merchantName: '郑州市金水区中投科技体验馆',
    contactPerson: '梁宇航',
    contactPhone: '18538229988',
    submitTime: '2026.10.24 10:11:35',
    entryType: '切换通道',
    deviceType: '纯码牌',
    qrCodeId: '607002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '中投',
  }),

  // 3. 华夏自收单-GT (原型保留数据 + 正常入网)
  createPreCheckItem({
    id: 'MPC-1230621',
    merchantId: '1230621',
    merchantName: '郑州市惠济区华夏通达建材商行',
    contactPerson: '魏东升',
    contactPhone: '13838223344',
    submitTime: '2026.10.26 09:40:12',
    entryType: '正常入网',
    deviceType: '华智融云音响',
    qrCodeId: '611001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '华夏自收单-GT',
  }),
  createPreCheckItem({
    id: 'MPC-1230513',
    merchantId: '1230513',
    merchantName: '郑州鑫尔达电子商务管理华夏测试',
    contactPerson: '李连珠',
    contactPhone: '18530926525',
    submitTime: '2026.10.16 11:01:47',
    entryType: '切换通道',
    deviceType: '纯码牌',
    qrCodeId: '20260829',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '华夏自收单-GT',
  }),

  // 4. 哆鑫宝特殊费率 (原型截图驳回数据 + 正常入网)
  createPreCheckItem({
    id: 'MPC-1230623',
    merchantId: '1230623',
    merchantName: '郑州市高新区哆鑫互联体验店',
    contactPerson: '邓玉峰',
    contactPhone: '13523554433',
    submitTime: '2026.10.26 14:15:28',
    entryType: '正常入网',
    deviceType: '哆鑫宝碰码牌',
    qrCodeId: '612001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '哆鑫宝特殊费率',
  }),
  createPreCheckItem({
    id: 'MPC-1230519',
    merchantId: '1230519',
    merchantName: '测试鲁财宝行业数据进件',
    contactPerson: '李连珠',
    contactPhone: '18639525505',
    submitTime: '2026.10.19 17:37:58',
    entryType: '切换通道',
    deviceType: '18码牌',
    qrCodeId: '3793222',
    bankActivity: '国通中原18',
    merchantStatus: '正常',
    preCheckStatus: '预检驳回',
    channel: '哆鑫宝特殊费率',
    rejectReason: '法人身份证反面照片模糊，且结算银行卡开户行信息与填报支行不匹配，请核实后重新提交预检。',
    auditor: '赵审核',
    auditTime: '2026.10.19 18:10:05',
    rejectHistory: [
      {
        time: '2026.10.19 18:10:05',
        auditor: '赵审核',
        reason: '法人身份证反面照片模糊，且结算银行卡开户行信息与填报支行不匹配，请核实后重新提交预检。',
      },
    ],
  }),

  // 5. 易生
  createPreCheckItem({
    id: 'MPC-1230601',
    merchantId: '1230601',
    merchantName: '郑州高新区益禾堂奶茶店',
    contactPerson: '王振华',
    contactPhone: '13838112233',
    submitTime: '2026.10.20 09:15:30',
    entryType: '正常入网',
    deviceType: '哆鑫宝碰码牌',
    qrCodeId: '601001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '易生',
  }),
  createPreCheckItem({
    id: 'MPC-1230602',
    merchantId: '1230602',
    merchantName: '开封市龙亭区老城香辣蟹餐馆',
    contactPerson: '刘建平',
    contactPhone: '13937885566',
    submitTime: '2026.10.20 10:42:15',
    entryType: '切换通道',
    deviceType: '扫码王',
    qrCodeId: '601002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '易生',
  }),

  // 6. 乐刷
  createPreCheckItem({
    id: 'MPC-1230603',
    merchantId: '1230603',
    merchantName: '洛阳市涧西区盛泰便利超市',
    contactPerson: '张国强',
    contactPhone: '13783776655',
    submitTime: '2026.10.20 14:20:08',
    entryType: '正常入网',
    deviceType: '纯码牌',
    qrCodeId: '602001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '乐刷',
  }),
  createPreCheckItem({
    id: 'MPC-1230604',
    merchantId: '1230604',
    merchantName: '新乡市红旗区大碗面馆',
    contactPerson: '赵丽娟',
    contactPhone: '13653889900',
    submitTime: '2026.10.21 08:30:19',
    entryType: '切换通道',
    deviceType: '碰一下云音箱',
    qrCodeId: '602002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检驳回',
    channel: '乐刷',
    rejectReason: '营业执照经营范围与实际主营业务不符，请补齐门头照及收银台清晰近照。',
    auditor: '孙审查',
    auditTime: '2026.10.21 09:45:10',
    rejectHistory: [
      {
        time: '2026.10.21 09:45:10',
        auditor: '孙审查',
        reason: '营业执照经营范围与实际主营业务不符，请补齐门头照及收银台清晰近照。',
      },
    ],
  }),

  // 7. 富友
  createPreCheckItem({
    id: 'MPC-1230605',
    merchantId: '1230605',
    merchantName: '许昌市魏都区鲜果时光水果连锁',
    contactPerson: '陈明远',
    contactPhone: '15837441122',
    submitTime: '2026.10.21 11:12:45',
    entryType: '正常入网',
    deviceType: '碰一下',
    qrCodeId: '603001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '富友',
  }),
  createPreCheckItem({
    id: 'MPC-1230606',
    merchantId: '1230606',
    merchantName: '安阳市文峰区金桥文具专营店',
    contactPerson: '杨秀云',
    contactPhone: '15937223344',
    submitTime: '2026.10.21 15:40:22',
    entryType: '切换通道',
    deviceType: '18码牌',
    qrCodeId: '603002',
    bankActivity: '国通中原18',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '富友',
  }),

  // 8. 银盛
  createPreCheckItem({
    id: 'MPC-1230607',
    merchantId: '1230607',
    merchantName: '焦作市山阳区百味鲜熟食坊',
    contactPerson: '郭海波',
    contactPhone: '13598556677',
    submitTime: '2026.10.22 09:05:11',
    entryType: '正常入网',
    deviceType: '华智融云音响',
    qrCodeId: '604001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '银盛',
  }),
  createPreCheckItem({
    id: 'MPC-1230608',
    merchantId: '1230608',
    merchantName: '南阳市卧龙区佳惠母婴用品店',
    contactPerson: '朱红梅',
    contactPhone: '13837778899',
    submitTime: '2026.10.22 13:50:33',
    entryType: '切换通道',
    deviceType: '纯码牌',
    qrCodeId: '604002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '银盛',
  }),

  // 9. 国通
  createPreCheckItem({
    id: 'MPC-1230609',
    merchantId: '1230609',
    merchantName: '商丘市梁园区聚贤阁茶庄',
    contactPerson: '马文杰',
    contactPhone: '15237001122',
    submitTime: '2026.10.22 16:20:00',
    entryType: '正常入网',
    deviceType: '碰一下云音箱',
    qrCodeId: '605001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '国通',
  }),
  createPreCheckItem({
    id: 'MPC-1230610',
    merchantId: '1230610',
    merchantName: '信阳市浉河区大自然五金工具行',
    contactPerson: '周洪涛',
    contactPhone: '13633766688',
    submitTime: '2026.10.23 09:33:18',
    entryType: '切换通道',
    deviceType: '18码牌',
    qrCodeId: '605002',
    bankActivity: '国通中原18',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '国通',
  }),

  // 10. 易生-YCB
  createPreCheckItem({
    id: 'MPC-1230611',
    merchantId: '1230611',
    merchantName: '驻马店市驿城区顺达汽车养护中心',
    contactPerson: '宋志伟',
    contactPhone: '13939665544',
    submitTime: '2026.10.23 11:05:40',
    entryType: '正常入网',
    deviceType: '插件',
    qrCodeId: '606001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '易生-YCB',
  }),
  createPreCheckItem({
    id: 'MPC-1230612',
    merchantId: '1230612',
    merchantName: '平顶山市新华区朝阳电脑数码港',
    contactPerson: '韩雷',
    contactPhone: '13783221199',
    submitTime: '2026.10.23 14:18:27',
    entryType: '切换通道',
    deviceType: '扫码王',
    qrCodeId: '606002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检驳回',
    channel: '易生-YCB',
    rejectReason: '商户提供的入网银行卡非法人一类卡，预检核验不通过，请更换后重新提交。',
    auditor: '李风控',
    auditTime: '2026.10.23 15:30:22',
    rejectHistory: [
      {
        time: '2026.10.23 15:30:22',
        auditor: '李风控',
        reason: '商户提供的入网银行卡非法人一类卡，预检核验不通过，请更换后重新提交。',
      },
    ],
  }),

  // 11. 兴业自收单
  createPreCheckItem({
    id: 'MPC-1230615',
    merchantId: '1230615',
    merchantName: '郑州市二七区兴业精品烘焙坊',
    contactPerson: '许敏',
    contactPhone: '15038116677',
    submitTime: '2026.10.24 13:45:10',
    entryType: '正常入网',
    deviceType: '碰一下',
    qrCodeId: '608001',
    bankActivity: '兴业特惠季',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '兴业自收单',
  }),
  createPreCheckItem({
    id: 'MPC-1230616',
    merchantId: '1230616',
    merchantName: '洛阳市洛龙区兴业数码影像工作室',
    contactPerson: '郑凯',
    contactPhone: '13613798877',
    submitTime: '2026.10.24 16:08:44',
    entryType: '切换通道',
    deviceType: '无设备',
    qrCodeId: '—',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '兴业自收单',
  }),

  // 12. 拉卡拉
  createPreCheckItem({
    id: 'MPC-1230617',
    merchantId: '1230617',
    merchantName: '郑州市管城区拉卡拉特约烟酒商行',
    contactPerson: '崔广林',
    contactPhone: '13937110022',
    submitTime: '2026.10.25 09:25:36',
    entryType: '正常入网',
    deviceType: '哆鑫宝碰码牌',
    qrCodeId: '609001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '拉卡拉',
  }),
  createPreCheckItem({
    id: 'MPC-1230618',
    merchantId: '1230618',
    merchantName: '新乡市牧野区全家福生鲜超市',
    contactPerson: '丁素珍',
    contactPhone: '15537332211',
    submitTime: '2026.10.25 11:40:50',
    entryType: '切换通道',
    deviceType: '扫码王',
    qrCodeId: '609002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '拉卡拉',
  }),

  // 13. 国通-GY（仅支持正常入网，不支持切换通道）
  createPreCheckItem({
    id: 'MPC-1230619',
    merchantId: '1230619',
    merchantName: '郑州市高新区国通GY智能零售店',
    contactPerson: '周文涛',
    contactPhone: '13837186619',
    submitTime: '2026.10.26 10:15:20',
    entryType: '正常入网',
    deviceType: '碰一下云音箱',
    qrCodeId: '610001',
    bankActivity: '不报名',
    merchantStatus: '正常',
    preCheckStatus: '待预检',
    channel: '国通-GY',
  }),
  createPreCheckItem({
    id: 'MPC-1230620',
    merchantId: '1230620',
    merchantName: '开封市龙亭区宋韵文旅文创馆',
    contactPerson: '梁雪梅',
    contactPhone: '15037896620',
    submitTime: '2026.10.26 14:40:10',
    entryType: '正常入网',
    deviceType: '哆鑫宝碰码牌',
    qrCodeId: '610002',
    bankActivity: '—',
    merchantStatus: '正常',
    preCheckStatus: '预检中',
    channel: '国通-GY',
  }),
];

export const getPreCheckRecords = (): MerchantPreCheckItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length >= INITIAL_PRECHECK_RECORDS.length) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load merchant precheck records from storage', e);
  }
  savePreCheckRecords(INITIAL_PRECHECK_RECORDS);
  return INITIAL_PRECHECK_RECORDS;
};

export const savePreCheckRecords = (records: MerchantPreCheckItem[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (e) {
    console.error('Failed to save merchant precheck records to storage', e);
  }
};

/**
 * 通道切换提交后，生成一条「切换通道」类型的商户预检记录，进入审核管理—商户预检。
 * 演示环境：发起通道切换即视为商户端确认完成，预检状态置为「待预检」。
 */
export const appendChannelSwitchPreCheck = (
  m: { id: string; aggregatedMerchantId?: string; merchantName: string; contactPerson?: string; contactPhone?: string; signupActivity?: string; thirdPartyMerchantNo?: string },
  target: string,
  activity?: string,
): void => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const submitTime = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  const item = createPreCheckItem({
    id: `MPC-${m.id}`,
    merchantId: m.aggregatedMerchantId || m.id,
    merchantName: m.merchantName,
    contactPerson: m.contactPerson || '—',
    contactPhone: m.contactPhone || '—',
    submitTime,
    entryType: '切换通道',
    deviceType: '扫码盒子',
    channel: target,
    preCheckStatus: '待预检',
    bankActivity: activity || m.signupActivity || '—',
    systemMerchantId: m.id,
    thirdPartyMerchantNo: m.thirdPartyMerchantNo,
  });
  savePreCheckRecords([item, ...getPreCheckRecords()]);
};

export const resetPreCheckRecords = (): MerchantPreCheckItem[] => {
  savePreCheckRecords(INITIAL_PRECHECK_RECORDS);
  return INITIAL_PRECHECK_RECORDS;
};

/** 按 ID 获取单个商户预检记录 */
export const getPreCheckItemById = (id: string): MerchantPreCheckItem | undefined => {
  const records = getPreCheckRecords();
  return records.find(item => item.id === id || item.merchantId === id);
};

/** 审核通过：更新状态为预检通过并持久化 */
export const approvePreCheck = (id: string, auditor = '平台管理员'): MerchantPreCheckItem | null => {
  const records = getPreCheckRecords();
  const index = records.findIndex(item => item.id === id || item.merchantId === id);
  if (index === -1) return null;

  const now = new Date();
  const timeStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  const updated: MerchantPreCheckItem = {
    ...records[index],
    preCheckStatus: '预检通过',
    auditor,
    auditTime: timeStr,
  };

  records[index] = updated;
  savePreCheckRecords(records);
  if (updated.entryType === '切换通道' && updated.systemMerchantId) {
    completeChannelSwitch(updated.systemMerchantId, updated.channel, {
      thirdPartyMerchantNo: updated.thirdPartyMerchantNo,
      activity: updated.bankActivity,
      auditor: updated.auditor || auditor,
    });
  }
  return updated;
};

/** 审核驳回：更新状态为预检驳回，写入驳回原因及历史记录 */
export const rejectPreCheck = (id: string, reason: string, auditor = '平台管理员'): MerchantPreCheckItem | null => {
  const records = getPreCheckRecords();
  const index = records.findIndex(item => item.id === id || item.merchantId === id);
  if (index === -1) return null;

  const now = new Date();
  const timeStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  const oldHistory = records[index].rejectHistory || [];
  const updated: MerchantPreCheckItem = {
    ...records[index],
    preCheckStatus: '预检驳回',
    rejectReason: reason,
    auditor,
    auditTime: timeStr,
    rejectHistory: [
      {
        time: timeStr,
        auditor,
        reason,
      },
      ...oldHistory,
    ],
  };

  records[index] = updated;
  savePreCheckRecords(records);
  if (updated.entryType === '切换通道' && updated.systemMerchantId) {
    removeMerchantOverride(updated.systemMerchantId);
    window.dispatchEvent(new CustomEvent(CHANNEL_SWITCH_CHANGED_EVENT));
  }
  return updated;
};
