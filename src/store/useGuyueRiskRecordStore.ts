import { create } from 'zustand';
import {
  calcRemainingCapacityD,
  DEFAULT_RISK_CONFIG,
  getSalespersonAccount,
  MOCK_MONITOR_MERCHANTS,
} from '../data/gtgyMonitorData';
import { useGtgyMonitorStore } from './useGtgyMonitorStore';
import { GUYUE_DISABLE_CREDIT_CHANNELS } from '../types/guyueRiskMerchant';
import { GuyueRiskRecordItem } from '../types/guyueRiskRecord';

const STORAGE_KEY = 'dxcl_guyue_risk_records_v2';

/** 格式化日期为 YYYY-MM-DD HH:mm:ss */
function formatDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 生成初始风控审计流水记录（覆盖单户留痕 + 大盘关闸与容量预警留痕） */
function generateInitialRecords(): GuyueRiskRecordItem[] {
  const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
  const records: GuyueRiskRecordItem[] = [];
  let recordCounter = 1;

  const now = new Date('2026-11-19T16:00:00');

  // ─── 1. 单户风控自动触发记录（对齐新版 50% 预警 / 65% 日终批量处置） ───
  const riskMerchants = MOCK_MONITOR_MERCHANTS.filter(
    (m) => m.creditRatio >= cfg.merchantWarningRate
  );

  riskMerchants.forEach((m, idx) => {
    const daysAgo = 1 + (idx % 14);
    const triggerDate = new Date(
      now.getTime() - daysAgo * 24 * 3600 * 1000 + ((idx * 317000) % (12 * 3600 * 1000))
    );
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;

    if (m.creditRatio >= cfg.merchantDisposalRate) {
      records.push({
        id: `rec-${recordNo}`,
        recordNo,
        recordScope: 'merchant',
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo,
        merchantNature: m.merchantNature,
        salespersonName: m.salespersonName || '张明远',
        branchCompany: m.branchCompany || '河南分公司',
        operationCenter: m.operationCenter || '华中运营中心',
        groupName: m.groupName || '中原商贸集团',
        category: '系统自动风控',
        subType: '超限自动处置',
        beforeStatus: '预警关注',
        afterStatus: '处置中',
        riskTier: 'disposal',
        totalAmountSnapshot: m.totalAmount,
        creditAmountSnapshot: m.creditAmount,
        creditRatioSnapshot: m.creditRatio,
        triggeredThreshold: cfg.merchantDisposalRate,
        zfbDisablePayChannels: GUYUE_DISABLE_CREDIT_CHANNELS,
        actionTaken: `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，保留借记卡/花呗分期/其他`,
        reason: `近 7 天贷记卡占比达 ${m.creditRatio.toFixed(1)}%，触及 ${cfg.merchantDisposalRate}% 商户处置线；日终批量限制贷记卡收款（占比回落至 <${cfg.merchantReleaseRate}% 自动解除，不按天数）`,
        basisCategory: '系统指标超限',
        operator: '系统日终批量 (Batch)',
        operatorRole: '系统风控引擎',
        createdAt: formatDateTime(triggerDate),
      });
    } else {
      records.push({
        id: `rec-${recordNo}`,
        recordNo,
        recordScope: 'merchant',
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo,
        merchantNature: m.merchantNature,
        salespersonName: m.salespersonName || '张明远',
        branchCompany: m.branchCompany || '河南分公司',
        operationCenter: m.operationCenter || '华中运营中心',
        groupName: m.groupName || '中原商贸集团',
        category: '系统自动风控',
        subType: '预警关注纳管',
        beforeStatus: '正常在保',
        afterStatus: '预警关注',
        riskTier: 'warning',
        totalAmountSnapshot: m.totalAmount,
        creditAmountSnapshot: m.creditAmount,
        creditRatioSnapshot: m.creditRatio,
        triggeredThreshold: cfg.merchantWarningRate,
        actionTaken: '向业务员发送预警提示（仅提示关注与非贷记卡引导，暂不自动限制收款）',
        reason: `近 7 天贷记卡占比 ${m.creditRatio.toFixed(1)}% 进入 ${cfg.merchantWarningRate}%~${cfg.merchantDisposalRate}% 预警关注区间，距处置线余量 ${(cfg.merchantDisposalRate - m.creditRatio).toFixed(1)}%`,
        basisCategory: '系统指标超限',
        operator: '系统日终批量 (Batch)',
        operatorRole: '系统风控引擎',
        createdAt: formatDateTime(triggerDate),
      });
    }
  });

  // ─── 2. 单户系统自动解除记录（近 7 天占比回落至 < merchantReleaseRate 60%，不按天数计算） ───
  const sampleSafeMerchants = MOCK_MONITOR_MERCHANTS.filter(
    (m) => m.creditRatio < cfg.merchantReleaseRate
  ).slice(0, 4);

  sampleSafeMerchants.forEach((m, idx) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;
    const relDate = new Date(now.getTime() - (2 + idx * 2) * 24 * 3600 * 1000 + 14 * 3600 * 1000);

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
      recordScope: 'merchant',
      merchantId: m.id,
      merchantName: m.merchantName,
      operatingName: m.operatingName,
      aggregateMerchantNo: m.aggregateMerchantNo,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo,
      merchantNature: m.merchantNature,
      salespersonName: m.salespersonName || '张明远',
      branchCompany: m.branchCompany || '河南分公司',
      operationCenter: m.operationCenter || '华中运营中心',
      groupName: m.groupName || '中原商贸集团',
      category: '系统自动解除',
      subType: '达标自动解除',
      beforeStatus: '处置中',
      afterStatus: '已解除',
      riskTier: 'released',
      totalAmountSnapshot: m.totalAmount,
      creditAmountSnapshot: m.creditAmount,
      creditRatioSnapshot: m.creditRatio,
      triggeredThreshold: cfg.merchantReleaseRate,
      actionTaken: '日终跑批自动清空贷记卡限制，恢复全渠道正常收款权限',
      reason: `商户近 7 天贷记卡占比已自然稀释回落至 ${m.creditRatio.toFixed(1)}%（低于 ${cfg.merchantReleaseRate}% 商户解除线），系统自动解除限制（按占比不按天数）`,
      basisCategory: '占比回落自动解除',
      operator: '系统自动恢复 (Auto Release)',
      operatorRole: '系统风控引擎',
      createdAt: formatDateTime(relDate),
    });
  });

  // ─── 3. 单户人工手动风控记录 ───
  const manualRiskSamples = [
    {
      name: '深圳市南山大商供应链管理有限公司',
      opName: '大商生鲜连锁超市',
      aggNo: 'DX8820240901991',
      tpNo: 'TP892348991001',
      nature: '企业' as const,
      sales: '周明',
      branch: '广东分公司',
      opCenter: '华南运营中心',
      group: '粤港澳餐饮产业集团',
      total: 210000,
      credit: 145000,
      ratio: 69.05,
      operator: '风控主管_李四',
      reason: '总行风险协查通报夜间高频大额信用卡交易，手工纳管处置并限制贷记卡收款',
      date: new Date(now.getTime() - 4 * 24 * 3600 * 1000),
    },
    {
      name: '郑州市金水区豫味轩餐饮店',
      opName: '豫味轩精品私房菜',
      aggNo: 'DX8820240901992',
      tpNo: 'TP892348991002',
      nature: '个体户' as const,
      sales: '王小波',
      branch: '河南分公司',
      opCenter: '华中运营中心',
      group: '中原商贸集团',
      total: 95000,
      credit: 63650,
      ratio: 67.0,
      operator: '风控专员_张明远',
      reason: '核实存在异地投诉工单，手工纳管并执行贷记卡渠道限制',
      date: new Date(now.getTime() - 6 * 24 * 3600 * 1000),
    },
  ];

  manualRiskSamples.forEach((item) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
      recordScope: 'merchant',
      merchantId: `manual-mer-${item.aggNo}`,
      merchantName: item.name,
      operatingName: item.opName,
      aggregateMerchantNo: item.aggNo,
      thirdPartyMerchantNo: item.tpNo,
      merchantNature: item.nature,
      salespersonName: item.sales,
      branchCompany: item.branch,
      operationCenter: item.opCenter,
      groupName: item.group,
      category: '人工手动风控',
      subType: '手动纳管商户',
      beforeStatus: '正常在保',
      afterStatus: '处置中',
      riskTier: 'disposal',
      totalAmountSnapshot: item.total,
      creditAmountSnapshot: item.credit,
      creditRatioSnapshot: item.ratio,
      triggeredThreshold: cfg.merchantDisposalRate,
      zfbDisablePayChannels: GUYUE_DISABLE_CREDIT_CHANNELS,
      actionTaken: `人工纳管处置：上送禁用贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，非贷记卡不受限`,
      reason: item.reason,
      basisCategory: '外部协查纳管',
      operator: item.operator,
      operatorRole: '风控合规部',
      createdAt: formatDateTime(item.date),
    });
  });

  // ─── 4. 单户人工手动解除记录（单笔与批量） ───
  const manualReleaseSamples = [
    {
      name: '南京市玄武区江南印象私房菜馆',
      opName: '江南印象金陵风味私房菜',
      aggNo: 'DX8820240901011',
      tpNo: 'TP892348901011',
      nature: '个人' as const,
      sales: '刘建国',
      branch: '浙江分公司',
      opCenter: '华东运营中心',
      group: '长三角零售供应链联盟',
      total: 156000,
      credit: 91260,
      ratio: 58.5,
      subType: '单笔人工解除' as const,
      operator: '风控主管_李四',
      reason: '商户补齐真实宴席合同与税控发票，核实为正常餐饮消费，人工审核通过并解除贷记卡限制',
      basis: '真实凭据核验' as const,
      approvalNo: 'APPR-20261118-0091',
      date: new Date(now.getTime() - 1 * 24 * 3600 * 1000 + 2 * 3600 * 1000),
    },
    {
      name: '洛阳市老城区老街牛肉汤馆',
      opName: '洛阳老街老字号清真牛肉汤馆',
      aggNo: 'DX8820240901002',
      tpNo: 'TP892348901002',
      nature: '个体户' as const,
      sales: '李华',
      branch: '河南分公司',
      opCenter: '华中运营中心',
      group: '中原商贸集团',
      total: 198200,
      credit: 114956,
      ratio: 58.0,
      subType: '批量人工解除' as const,
      operator: '合规总监_王建',
      reason: '分公司联合风控岗完成实地走访核验门头与实体堂食流水，批量审批解除处置并留痕',
      basis: '实地走访排查' as const,
      approvalNo: 'BATCH-REL-20261117-04',
      date: new Date(now.getTime() - 2 * 24 * 3600 * 1000 + 5 * 3600 * 1000),
    },
  ];

  manualReleaseSamples.forEach((item) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
      recordScope: 'merchant',
      merchantId: `rel-mer-${item.aggNo}`,
      merchantName: item.name,
      operatingName: item.opName,
      aggregateMerchantNo: item.aggNo,
      thirdPartyMerchantNo: item.tpNo,
      merchantNature: item.nature,
      salespersonName: item.sales,
      branchCompany: item.branch,
      operationCenter: item.opCenter,
      groupName: item.group,
      category: '人工手动解除',
      subType: item.subType,
      beforeStatus: '处置中',
      afterStatus: '已解除',
      riskTier: 'released',
      totalAmountSnapshot: item.total,
      creditAmountSnapshot: item.credit,
      creditRatioSnapshot: item.ratio,
      triggeredThreshold: cfg.merchantReleaseRate,
      actionTaken: '人工审核解除贷记卡限制，恢复全渠道正常收款并留痕归档',
      reason: item.reason,
      basisCategory: item.basis,
      approvalNo: item.approvalNo,
      operator: item.operator,
      operatorRole: '风控合规部',
      createdAt: formatDateTime(item.date),
    });
  });

  // ─── 5. 大盘关闸与容量预警留痕记录（含 T/C/D 快照、停收范围、恢复时间） ───
  const overallSamples: Array<{
    category: GuyueRiskRecordItem['category'];
    subType: GuyueRiskRecordItem['subType'];
    beforeStatus: GuyueRiskRecordItem['beforeStatus'];
    afterStatus: GuyueRiskRecordItem['afterStatus'];
    riskTier: GuyueRiskRecordItem['riskTier'];
    T: number;
    C: number;
    threshold: number;
    singleTxn?: number;
    stopScope: string;
    recoveredAt: string;
    actionTaken: string;
    reason: string;
    basisCategory: GuyueRiskRecordItem['basisCategory'];
    operator: string;
    date: Date;
  }> = [
    {
      category: '容量预警触发',
      subType: '单笔容量预警',
      beforeStatus: '大盘正常',
      afterStatus: '容量预警',
      riskTier: 'warning',
      T: 24850210,
      C: 11850420,
      threshold: cfg.capacityAlertRatio,
      singleTxn: 820000,
      stopScope: '仅实时预警提示（不自动停收）',
      recoveredAt: '已核实为正常大额建材采购',
      actionTaken: `实时弹窗并推送风控钉钉预警：单笔贷记卡 ¥820,000 ≥ D×${cfg.capacityAlertRatio}%`,
      reason: `监控实时测算大盘剩余容量 D=(0.6×T-C)÷0.4 = ¥7,649,265.00，本笔单笔交易消耗容量达 10.72%（≥ ${cfg.capacityAlertRatio}% 触发线），立即触发容量预警（不等日终）`,
      basisCategory: '大盘容量实时预警',
      operator: '系统实时风控 (Realtime)',
      date: new Date('2026-11-18T15:42:18'),
    },
    {
      category: '大盘关闸恢复',
      subType: '大盘回落恢复',
      beforeStatus: '关闸一线',
      afterStatus: '大盘恢复',
      riskTier: 'released',
      T: 23600000,
      C: 14018400,
      threshold: cfg.overallPersonalStopRate,
      stopScope: '恢复个人商户贷记卡收款 + 恢复个人新增报名',
      recoveredAt: '2026-11-16 14:20:00',
      actionTaken: `大盘占比回落至 59.40%（<${cfg.overallPersonalStopRate}%），自动解除关闸一线个人停收`,
      reason: `国通-GY 已报名成功商户近 7 天滚动占比降至 59.40%，低于 ${cfg.overallPersonalStopRate}% 关闸一线，系统自动恢复个人商户贷记卡及三端个人报名通道`,
      basisCategory: '大盘水位关闸',
      operator: '系统自动监控 (Auto Gate)',
      date: new Date('2026-11-16T14:20:00'),
    },
    {
      category: '大盘关闸触发',
      subType: '关闸一线停个人',
      beforeStatus: '大盘预警',
      afterStatus: '关闸一线',
      riskTier: 'disposal',
      T: 22400000,
      C: 13552000,
      threshold: cfg.overallPersonalStopRate,
      stopScope: '停个人商户贷记卡收款 + 三端停个人新增报名',
      recoveredAt: '2026-11-16 14:20:00',
      actionTaken: `触发关闸一线(≥${cfg.overallPersonalStopRate}%)：暂停全部个人商户贷记卡，保留企业/个体户`,
      reason: `国通-GY 近 7 天滚动贷记卡占比达 60.50%，触及 ${cfg.overallPersonalStopRate}% 关闸一线，剩余容量 D 转负 (-¥280,000.00)，系统自动关停个人贷记卡与个人报名`,
      basisCategory: '大盘水位关闸',
      operator: '系统自动监控 (Auto Gate)',
      date: new Date('2026-11-15T19:05:00'),
    },
    {
      category: '容量预警触发',
      subType: '单笔容量预警',
      beforeStatus: '大盘预警',
      afterStatus: '容量预警',
      riskTier: 'warning',
      T: 23100000,
      C: 12936000,
      threshold: cfg.capacityAlertRatio,
      singleTxn: 268000,
      stopScope: '仅实时预警提示（提醒运营暂停个人增量）',
      recoveredAt: '2026-11-15 11:30:00',
      actionTaken: `大盘已处 56.00% 预警区且单笔贷记卡 ¥268,000 ≥ D×${cfg.capacityAlertRatio}%，立即预警`,
      reason: `当时剩余容量 D = ¥2,310,000.00（${cfg.capacityAlertRatio}% 预警线为 ¥231,000.00），单笔成交吃掉 11.60% 余量，立即发出容量压舱预警`,
      basisCategory: '大盘容量实时预警',
      operator: '系统实时风控 (Realtime)',
      date: new Date('2026-11-14T16:18:40'),
    },
    {
      category: '大盘关闸恢复',
      subType: '大盘回落恢复',
      beforeStatus: '关闸二线',
      afterStatus: '关闸一线',
      riskTier: 'warning',
      T: 19800000,
      C: 12988800,
      threshold: cfg.overallAllStopRate,
      stopScope: '先恢复企业与个体户贷记卡收款（个人仍维持停收）',
      recoveredAt: '2026-11-12 22:15:00',
      actionTaken: `占比回落至 65.60%（<${cfg.overallAllStopRate}%），阶梯先恢复企业/个体户贷记卡`,
      reason: `国通-GY 近 7 天占比由二线以上回落至 65.60%，按阶梯策略优先恢复企业与个体户贷记卡；因仍 ≥${cfg.overallPersonalStopRate}%，个人商户保持停收`,
      basisCategory: '大盘水位关闸',
      operator: '系统自动监控 (Auto Gate)',
      date: new Date('2026-11-12T22:15:00'),
    },
    {
      category: '大盘关闸触发',
      subType: '关闸二线全停',
      beforeStatus: '关闸一线',
      afterStatus: '关闸二线',
      riskTier: 'disposal',
      T: 18500000,
      C: 12469000,
      threshold: cfg.overallAllStopRate,
      stopScope: '全部商户（个人/个体户/企业）贷记卡暂停 + 停个人报名',
      recoveredAt: '2026-11-12 22:15:00',
      actionTaken: `触发关闸二线(≥${cfg.overallAllStopRate}%)：全量商户暂停贷记卡收款，非贷记卡正常收款`,
      reason: `国通-GY 近 7 天滚动占比升至 67.40%（触及 ${cfg.overallAllStopRate}% 关闸二线，距 ${cfg.overallRedLineRate}% 外部参考红线余量不足），系统暂停全类型商户贷记卡通道`,
      basisCategory: '大盘水位关闸',
      operator: '系统自动监控 (Auto Gate)',
      date: new Date('2026-11-12T10:30:00'),
    },
  ];

  overallSamples.forEach((item) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;
    const ratio = Number(((item.C / item.T) * 100).toFixed(2));
    const capD = calcRemainingCapacityD(item.T, item.C);

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
      recordScope: 'overall',
      merchantId: 'GTGY-OVERALL',
      merchantName: '国通-GY 通道大盘（已报名成功商户汇总）',
      operatingName: '通道全局水位与容量风控',
      aggregateMerchantNo: 'CHANNEL-GTGY',
      thirdPartyMerchantNo: 'ALIPAY-DE-GTGY',
      merchantNature: '大盘通道',
      salespersonName: '全渠道',
      branchCompany: '全国大盘',
      operationCenter: '平台风控中心',
      groupName: '国通-GY 专班',
      category: item.category,
      subType: item.subType,
      beforeStatus: item.beforeStatus,
      afterStatus: item.afterStatus,
      riskTier: item.riskTier,
      totalAmountSnapshot: item.T,
      creditAmountSnapshot: item.C,
      creditRatioSnapshot: ratio,
      triggeredThreshold: item.threshold,
      channelCode: '国通-GY',
      capacityDSnapshot: capD,
      singleTxnAmountSnapshot: item.singleTxn,
      capacityAlertRatioSnapshot: item.singleTxn ? cfg.capacityAlertRatio : undefined,
      stopScope: item.stopScope,
      recoveredAt: item.recoveredAt,
      zfbDisablePayChannels:
        item.category === '大盘关闸触发' ? GUYUE_DISABLE_CREDIT_CHANNELS : undefined,
      actionTaken: item.actionTaken,
      reason: item.reason,
      basisCategory: item.basisCategory,
      operator: item.operator,
      operatorRole: '大盘风控引擎',
      createdAt: formatDateTime(item.date),
    });
  });

  // 按发生时间倒序排列（最新的在最前）
  return records.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

interface GuyueRiskRecordStoreState {
  records: GuyueRiskRecordItem[];
  addRecord: (
    item: Omit<GuyueRiskRecordItem, 'id' | 'recordNo' | 'createdAt' | 'recordScope'> & {
      createdAt?: string;
      recordScope?: GuyueRiskRecordItem['recordScope'];
    }
  ) => void;
  resetToInitial: () => void;
}

export const useGuyueRiskRecordStore = create<GuyueRiskRecordStoreState>((set) => {
  let initialRecords: GuyueRiskRecordItem[];
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialRecords = parsed.map((item: GuyueRiskRecordItem) => {
          const rest = { ...item };
          delete (rest as { disposalLevel?: unknown }).disposalLevel;
          if (
            (rest.subType as string) === '满30天二档催办' ||
            (rest.subType as string) === '三档人工复核'
          ) {
            rest.subType = '超限自动处置';
            rest.actionTaken = `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，保留借记卡/花呗分期/其他`;
          } else if (
            typeof rest.actionTaken === 'string' &&
            rest.actionTaken.startsWith('一档日终批量')
          ) {
            rest.actionTaken = `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，保留借记卡/花呗分期/其他`;
          }
          return rest;
        });
      } else {
        initialRecords = generateInitialRecords();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialRecords));
      }
    } else {
      initialRecords = generateInitialRecords();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialRecords));
    }
  } catch {
    initialRecords = generateInitialRecords();
  }

  return {
    records: initialRecords,

    addRecord: (item) => {
      set((state) => {
        const now = new Date();
        const dateStr = formatDateTime(now);
        const rand = Math.floor(1000 + Math.random() * 9000);
        const recordNo = `RC${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${rand}`;

        const newRecord: GuyueRiskRecordItem = {
          ...item,
          recordScope: item.recordScope ?? 'merchant',
          salespersonAccount:
            item.salespersonAccount || getSalespersonAccount(item.salespersonName),
          id: `rec-${recordNo}`,
          recordNo,
          createdAt: item.createdAt || dateStr,
        };

        const updated = [newRecord, ...state.records];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore storage error
        }
        return { records: updated };
      });
    },

    resetToInitial: () => {
      const fresh = generateInitialRecords();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // ignore
      }
      set({ records: fresh });
    },
  };
});
