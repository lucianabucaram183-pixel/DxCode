import {
  GtgyTransactionItem,
  GtgyTxnSource,
  GtgyDeviceType,
  GtgyTxnStatus,
  GtgyTxnType,
  GtgyPayMethod,
  GtgyPayRoute,
  GtgyFundSource,
  GtgyMerchantNature,
  GtgyRegistrationStage,
} from '../types/gtgyTransaction';

// 预置商户池（包含商户性质：企业、个体户、个人，以及是否报名、报名成功日期）
const MERCHANTS_POOL: Array<{
  merchantName: string;
  operatingName: string;
  merchantNature: GtgyMerchantNature;
  aggregateMerchantNo: string;
  thirdPartyMerchantNo: string;
  registrationStatus: '已报名' | '未报名';
  signUpSuccessDate?: string;
}> = [
  {
    merchantName: '郑州多鑫盛宴餐饮管理有限公司',
    operatingName: '多鑫海鲜融合料理-郑东新区店',
    merchantNature: '企业',
    aggregateMerchantNo: 'DX8820240901001',
    thirdPartyMerchantNo: 'TP892348102938',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-01',
  },
  {
    merchantName: '深圳市福田区数码先锋数码专营店',
    operatingName: '数码先锋手机配件连锁（华强北店）',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901005',
    thirdPartyMerchantNo: 'TP892348102942',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-08',
  },
  {
    merchantName: '北京朝阳区书香门第咖啡书吧',
    operatingName: '书香门第咖啡吧（三里屯店）',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901006',
    thirdPartyMerchantNo: 'TP892348102943',
    registrationStatus: '未报名',
  },
  {
    merchantName: '洛阳市老城区老街牛肉汤馆',
    operatingName: '洛阳老街老字号清真牛肉汤馆',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901002',
    thirdPartyMerchantNo: 'TP892348102939',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-05',
  },
  {
    merchantName: '开封市鼓楼区汴京特色灌汤包店',
    operatingName: '第一楼传统灌汤包小吃总汇',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901003',
    thirdPartyMerchantNo: 'TP892348102940',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-10',
  },
  {
    merchantName: '武汉市洪山区光谷数码体验馆',
    operatingName: '光谷步行街数码科技潮流馆',
    merchantNature: '企业',
    aggregateMerchantNo: 'DX8820240901004',
    thirdPartyMerchantNo: 'TP892348102941',
    registrationStatus: '未报名',
  },
  {
    merchantName: '广州市天河区悦享咖啡厅',
    operatingName: '悦享精品烘焙咖啡（天河城店）',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901007',
    thirdPartyMerchantNo: 'TP892348102944',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-01',
  },
  {
    merchantName: '成都市武侯区锦江春茶艺馆',
    operatingName: '锦江春功夫茶道品茗会所',
    merchantNature: '个人',
    aggregateMerchantNo: 'DX8820240901008',
    thirdPartyMerchantNo: 'TP892348102945',
    registrationStatus: '未报名',
  },
  {
    merchantName: '杭州市西湖区明月楼私房菜馆',
    operatingName: '明月楼江南私房菜（西湖文化广场店）',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901009',
    thirdPartyMerchantNo: 'TP892348102946',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-12',
  },
  {
    merchantName: '上海市黄浦区新天地摩登买手店',
    operatingName: 'MODERN摩登设计师品牌买手集合店',
    merchantNature: '企业',
    aggregateMerchantNo: 'DX8820240901010',
    thirdPartyMerchantNo: 'TP892348102947',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-06',
  },
  {
    merchantName: '南京市玄武区江南印象私房菜馆',
    operatingName: '江南印象金陵风味私房菜',
    merchantNature: '个人',
    aggregateMerchantNo: 'DX8820240901011',
    thirdPartyMerchantNo: 'TP892348102948',
    registrationStatus: '未报名',
  },
  {
    merchantName: '西安市碑林区大唐长安烤肉坊',
    operatingName: '长安大唐老城根地道烤肉坊',
    merchantNature: '个体户',
    aggregateMerchantNo: 'DX8820240901012',
    thirdPartyMerchantNo: 'TP892348102949',
    registrationStatus: '已报名',
    signUpSuccessDate: '2026-11-14',
  },
];

const SOURCES: GtgyTxnSource[] = ['哆鑫宝聚合', '慧徕店'];
const DEVICES: GtgyDeviceType[] = ['纯码牌', '碰一下云音箱', '碰码牌', '华智融云音响'];
const METHODS: GtgyPayMethod[] = ['支付宝', '微信', '云闪付', '抖音'];
const ROUTES: GtgyPayRoute[] = ['主扫', '被扫'];
const FUND_SOURCES: GtgyFundSource[] = [
  '借记卡',
  '贷记卡',
  '花呗分期',
  '信用卡分期',
  '其他',
];

// 生成伪随机可复现数据
function pseudoRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

function generateMockTransactions(): GtgyTransactionItem[] {
  const list: GtgyTransactionItem[] = [];
  let seed = 20261117;

  // 生成 120 笔真实的明细数据
  for (let i = 1; i <= 120; i++) {
    seed++;
    const rand1 = pseudoRandom(seed);
    const rand2 = pseudoRandom(seed + 100);
    const rand3 = pseudoRandom(seed + 200);
    const rand4 = pseudoRandom(seed + 300);

    const merchant = MERCHANTS_POOL[i % MERCHANTS_POOL.length];
    const txnSource = SOURCES[i % SOURCES.length];
    const deviceType = DEVICES[i % DEVICES.length];
    const deviceSn =
      deviceType === '纯码牌'
        ? `QR-${merchant.aggregateMerchantNo.slice(-6)}-${String(100 + (i % 20))}`
        : `SN8890-${String(20000 + i).padStart(6, '0')}`;

    // 交易状态分布：86%支付成功，6%支付失败，4%支付超时，4%支付中
    let txnStatus: GtgyTxnStatus = '支付成功';
    if (rand1 < 0.04) {
      txnStatus = '支付中';
    } else if (rand1 < 0.08) {
      txnStatus = '支付超时';
    } else if (rand1 < 0.14) {
      txnStatus = '支付失败';
    }

    // 交易类型：94%消费，6%退款
    const txnType: GtgyTxnType = rand2 < 0.06 ? '退款' : '消费';

    // 支付方式
    const payMethod = METHODS[Math.floor(rand3 * METHODS.length)];

    // 交易途径
    const payRoute: GtgyPayRoute = rand4 > 0.4 ? '主扫' : '被扫';

    // 资金来源分布：借记卡 40%，贷记卡 28%，花呗分期 15%，信用卡分期 10%，其他 7%
    let fundSource: GtgyFundSource = '借记卡';
    if (rand4 < 0.28) {
      fundSource = '贷记卡';
    } else if (rand4 < 0.38) {
      fundSource = '信用卡分期';
    } else if (rand4 < 0.53) {
      fundSource = '花呗分期';
    } else if (rand4 < 0.60) {
      fundSource = '其他';
    } else {
      fundSource = '借记卡';
    }

    // 金额与时间
    const baseAmount =
      txnType === '退款'
        ? Math.round((20 + rand2 * 120) * 100) / 100
        : Math.round((15 + rand3 * 380) * 100) / 100;
    const amount = Number(baseAmount.toFixed(2));

    // 费率
    const rate = fundSource === '贷记卡' || fundSource === '信用卡分期' ? 0.6 : 0.38;
    const fee = Number(Math.max(0.01, (amount * rate) / 100).toFixed(2));

    // 日期分布在 2026-11-01 至 2026-11-17
    const dayOffset = Math.floor(rand1 * 17);
    const d = new Date(2026, 10, 17, 15, 30, 0); // 2026-11-17
    d.setDate(d.getDate() - dayOffset);
    const hour = 8 + Math.floor(rand2 * 14);
    const minute = Math.floor(rand3 * 60);
    const second = Math.floor(rand4 * 60);
    d.setHours(hour, minute, second);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hStr = String(hour).padStart(2, '0');
    const mStr = String(minute).padStart(2, '0');
    const sStr = String(second).padStart(2, '0');
    const txnDate = `${year}-${month}-${day}`;
    const createdAt = `${txnDate} ${hStr}:${mStr}:${sStr}`;

    // 报名阶段口径：未报名/报名中/报名成功前为「报名前」；报名成功当天起算不回溯为「报名后」
    const registrationStage: GtgyRegistrationStage =
      merchant.registrationStatus === '已报名' &&
      merchant.signUpSuccessDate &&
      txnDate >= merchant.signUpSuccessDate
        ? '报名后'
        : '报名前';

    // 完成时间
    const compSec = (second + 2 + Math.floor(rand1 * 15)) % 60;
    const compMin = minute + (second + 2 + Math.floor(rand1 * 15) >= 60 ? 1 : 0);
    const completedAt =
      txnStatus === '支付中'
        ? '—'
        : `${year}-${month}-${day} ${hStr}:${String(compMin).padStart(2, '0')}:${String(compSec).padStart(2, '0')}`;

    // 订单号
    const dateCode = `${year}${month}${day}`;
    const orderNo = `TX${dateCode}${String(800000 + i).padStart(7, '0')}`;
    const thirdPartyOrderNo = `TP${dateCode}${String(900000 + i).padStart(7, '0')}`;
    const channelOrderNo = `GT${dateCode}${String(100000 + i).padStart(7, '0')}`;

    // 消费者标识
    let consumerId = `usr_2088${String(10000000 + i * 37).slice(-8)}`;
    if (payMethod === '微信') {
      consumerId = `wx_ox7${String(30000000 + i * 43).slice(-8)}`;
    } else if (payMethod === '云闪付') {
      consumerId = `up_62${String(50000000 + i * 19).slice(-8)}`;
    } else if (payMethod === '抖音') {
      consumerId = `dy_uid_${String(70000000 + i * 29).slice(-8)}`;
    }

    list.push({
      id: `gtgy_rec_${i}`,
      merchantName: merchant.merchantName,
      operatingName: merchant.operatingName,
      merchantNature: merchant.merchantNature,
      registrationStatus: merchant.registrationStatus,
      registrationStage,
      signUpSuccessDate: merchant.signUpSuccessDate,
      aggregateMerchantNo: merchant.aggregateMerchantNo,
      thirdPartyMerchantNo: merchant.thirdPartyMerchantNo,
      txnSource,
      deviceType,
      deviceSn,
      txnStatus,
      createdAt,
      completedAt,
      amount,
      rate,
      fee,
      orderNo,
      thirdPartyOrderNo,
      channelOrderNo,
      consumerId,
      txnType,
      payMethod,
      payRoute,
      fundSource,
      channel: '国通-GY',
    });
  }

  // 按创建时间倒序排序
  return list.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export const MOCK_GTGY_TRANSACTIONS: GtgyTransactionItem[] = generateMockTransactions();
