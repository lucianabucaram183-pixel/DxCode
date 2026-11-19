import { create } from 'zustand';
import { MOCK_MONITOR_MERCHANTS } from '../data/gtgyMonitorData';
import { GuyueRiskRecordItem } from '../types/guyueRiskRecord';

const STORAGE_KEY = 'dxcl_guyue_risk_records';

/** 格式化日期为 YYYY-MM-DD HH:mm:ss */
function formatDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** 生成初始风控审计流水记录（涵盖系统自动与人工操作四大类型） */
function generateInitialRecords(): GuyueRiskRecordItem[] {
  const records: GuyueRiskRecordItem[] = [];
  let recordCounter = 1;

  const now = new Date('2026-11-19T16:00:00');

  // 1. 基于当前 53 户超标商户生成系统自动触发风控记录
  const riskMerchants = MOCK_MONITOR_MERCHANTS.filter((m) => m.creditRatio >= 50.0);

  riskMerchants.forEach((m, idx) => {
    const daysAgo = 1 + (idx % 14);
    const triggerDate = new Date(now.getTime() - daysAgo * 24 * 3600 * 1000 + (idx * 317000) % (12 * 3600 * 1000));
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;

    if (m.creditRatio >= 60.0) {
      records.push({
        id: `rec-${recordNo}`,
        recordNo,
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo,
        merchantNature: m.merchantNature,
        salespersonName: m.salespersonName,
        branchCompany: m.branchCompany,
        operationCenter: m.operationCenter,
        groupName: m.groupName,
        category: '系统自动风控',
        subType: '超限自动处置',
        beforeStatus: '受限',
        afterStatus: '处置中',
        riskTier: 'exceeded',
        totalAmountSnapshot: m.totalAmount,
        creditAmountSnapshot: m.creditAmount,
        creditRatioSnapshot: m.creditRatio,
        triggeredThreshold: 60.0,
        actionTaken: '系统自动限制贷记卡收款，仅保留借记卡与零钱，冻结当期谷雨返佣',
        reason: `系统跑批检测到贷记卡占比达 ${m.creditRatio.toFixed(1)}%，超过 60% 考核红线，系统自动触发处置规则`,
        basisCategory: '系统指标超限',
        operator: '系统自动 (System Batch)',
        operatorRole: '系统风控引擎',
        createdAt: formatDateTime(triggerDate),
      });
    } else if (m.creditRatio >= 55.0) {
      records.push({
        id: `rec-${recordNo}`,
        recordNo,
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo,
        merchantNature: m.merchantNature,
        salespersonName: m.salespersonName,
        branchCompany: m.branchCompany,
        operationCenter: m.operationCenter,
        groupName: m.groupName,
        category: '系统自动风控',
        subType: '高危自动受限',
        beforeStatus: '待恢复',
        afterStatus: '受限',
        riskTier: 'high_risk',
        totalAmountSnapshot: m.totalAmount,
        creditAmountSnapshot: m.creditAmount,
        creditRatioSnapshot: m.creditRatio,
        triggeredThreshold: 55.0,
        actionTaken: '限制贷记卡单笔限额 1,000 元，单日累计限额 5,000 元，转入人工重点监控',
        reason: `贷记卡占比达 ${m.creditRatio.toFixed(1)}%，达到 55% 处置线，前置防范性限额`,
        basisCategory: '系统指标超限',
        operator: '系统自动 (System Realtime)',
        operatorRole: '系统风控引擎',
        createdAt: formatDateTime(triggerDate),
      });
    } else {
      records.push({
        id: `rec-${recordNo}`,
        recordNo,
        merchantId: m.id,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo,
        merchantNature: m.merchantNature,
        salespersonName: m.salespersonName,
        branchCompany: m.branchCompany,
        operationCenter: m.operationCenter,
        groupName: m.groupName,
        category: '系统自动风控',
        subType: '预警关注自动纳管',
        beforeStatus: '正常在保',
        afterStatus: '待恢复',
        riskTier: 'warning',
        totalAmountSnapshot: m.totalAmount,
        creditAmountSnapshot: m.creditAmount,
        creditRatioSnapshot: m.creditRatio,
        triggeredThreshold: 50.0,
        actionTaken: '下发风控预警通知，提示所属分公司与业务员跟进动销稀释',
        reason: `贷记卡占比达 ${m.creditRatio.toFixed(1)}%，触发 50% 预警线，设置 3 天整改观察期`,
        basisCategory: '系统指标超限',
        operator: '系统自动 (System Batch)',
        operatorRole: '系统风控引擎',
        createdAt: formatDateTime(triggerDate),
      });
    }
  });

  // 2. 模拟若干笔系统自动解除（自然稀释达标）记录
  const sampleSafeMerchants = MOCK_MONITOR_MERCHANTS.filter((m) => m.creditRatio < 48.0).slice(0, 5);
  sampleSafeMerchants.forEach((m, idx) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;
    const relDate = new Date(now.getTime() - (2 + idx * 2) * 24 * 3600 * 1000 + 14 * 3600 * 1000);

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
      merchantId: m.id,
      merchantName: m.merchantName,
      operatingName: m.operatingName,
      aggregateMerchantNo: m.aggregateMerchantNo,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo,
      merchantNature: m.merchantNature,
      salespersonName: m.salespersonName,
      branchCompany: m.branchCompany,
      operationCenter: m.operationCenter,
      groupName: m.groupName,
      category: '系统自动解除',
      subType: '自然稀释自动解除',
      beforeStatus: '受限',
      afterStatus: '已解除',
      riskTier: 'safe',
      totalAmountSnapshot: m.totalAmount,
      creditAmountSnapshot: m.creditAmount,
      creditRatioSnapshot: m.creditRatio,
      triggeredThreshold: 50.0,
      actionTaken: '系统跑批自动恢复贷记卡正常收款权限，解除日限额控制',
      reason: `商户近阶段有效补充借记卡流水，贷记卡占比已自然回落至 ${m.creditRatio.toFixed(1)}%（低于50%安全线），连续3日达标自动解封`,
      basisCategory: '流水自然稀释',
      operator: '系统跑批 (Auto Release)',
      operatorRole: '系统风控引擎',
      createdAt: formatDateTime(relDate),
    });
  });

  // 3. 模拟若干笔人工手动风控记录
  const manualRiskSamples = [
    {
      name: '深圳市南山大商供应链管理有限公司',
      opName: '大商生鲜连锁超市',
      aggNo: 'DX8820240901991',
      tpNo: 'TP892348991001',
      nature: '企业' as const,
      sales: '周明',
      branch: '深圳分公司',
      opCenter: '华南运营中心',
      group: '大商集团',
      total: 210000,
      credit: 145000,
      ratio: 69.05,
      operator: '风控主管_李四',
      reason: '总行风控通报该商户涉及夜间高频整额信用卡交易，疑似存在违规套现，手动纳入超限名单并限制收款',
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
      credit: 58000,
      ratio: 61.05,
      operator: '风控专员_张明远',
      reason: '客服收到消费者关于该商户多笔异地大额盗刷投诉，人工核实后紧急纳管限制贷记卡收款',
      date: new Date(now.getTime() - 6 * 24 * 3600 * 1000),
    },
  ];

  manualRiskSamples.forEach((item) => {
    const padNum = String(recordCounter++).padStart(4, '0');
    const recordNo = `RC202611${padNum}`;

    records.push({
      id: `rec-${recordNo}`,
      recordNo,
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
      riskTier: 'exceeded',
      totalAmountSnapshot: item.total,
      creditAmountSnapshot: item.credit,
      creditRatioSnapshot: item.ratio,
      triggeredThreshold: 60.0,
      actionTaken: '人工标记为高危处置，关闭贷记卡收款权限，下发核查工单',
      reason: item.reason,
      basisCategory: '外部协查纳管',
      operator: item.operator,
      operatorRole: '风控合规部',
      createdAt: formatDateTime(item.date),
    });
  });

  // 4. 模拟若干笔人工手动解除记录（单笔与批量）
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
      credit: 95000,
      ratio: 60.9,
      subType: '单笔人工解除' as const,
      operator: '风控主管_李四',
      reason: '商户已补全真实婚宴酒席合同与税控发票，核实为正常婚礼消费，经风控专班审批通过，特此解除限制',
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
      total: 98000,
      credit: 67000,
      ratio: 68.37,
      subType: '批量人工解除' as const,
      operator: '合规总监_王建',
      reason: '分公司联合风控岗完成实地走访，门头真实有实体堂食，签署合规承诺书，批量集中审批解除',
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
      riskTier: 'safe',
      totalAmountSnapshot: item.total,
      creditAmountSnapshot: item.credit,
      creditRatioSnapshot: item.ratio,
      triggeredThreshold: 60.0,
      actionTaken: '人工解除风控处置，恢复全渠道正常收款，进入15天观察期',
      reason: item.reason,
      basisCategory: item.basis,
      approvalNo: item.approvalNo,
      operator: item.operator,
      operatorRole: '风控合规部',
      createdAt: formatDateTime(item.date),
    });
  });

  // 按发生时间倒序排列（最新的在最前）
  return records.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

interface GuyueRiskRecordStoreState {
  records: GuyueRiskRecordItem[];
  addRecord: (
    item: Omit<GuyueRiskRecordItem, 'id' | 'recordNo' | 'createdAt'> & { createdAt?: string }
  ) => void;
  resetToInitial: () => void;
}

export const useGuyueRiskRecordStore = create<GuyueRiskRecordStoreState>((set) => {
  // 从 LocalStorage 读取持久化记录，若无则初始化
  let initialRecords: GuyueRiskRecordItem[];
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      initialRecords = JSON.parse(cached);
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
