import { create } from 'zustand';
import { DEFAULT_RISK_CONFIG, getSalespersonAccount, MOCK_MONITOR_MERCHANTS } from '../data/gtgyMonitorData';
import { useGtgyMonitorStore } from './useGtgyMonitorStore';
import {
  AddRiskMerchantPayload,
  GUYUE_DISABLE_CREDIT_CHANNELS,
  GuyueRiskMerchantItem,
  GuyueRiskStatus,
  GuyueRiskTier,
} from '../types/guyueRiskMerchant';
import { useGuyueRiskRecordStore } from './useGuyueRiskRecordStore';

const STORAGE_KEY = 'dxcl_guyue_risk_merchants_v2';

/** 计算降至解除线所需的非贷记卡稀释金额 */
export function calcDilutionToRelease(
  totalAmount: number,
  creditAmount: number,
  creditRatio: number,
  releaseRate: number
): number {
  if (creditRatio < releaseRate || releaseRate <= 0) return 0;
  const r = releaseRate / 100;
  return Math.max(0, Math.round((creditAmount - totalAmount * r) / r));
}

/** 计算起盘满天数 */
function buildActiveDays(activeDays: number) {
  return { activeDays };
}

/** 初始提取谷雨数据监控中达预警线及以上的商户 + 少量已解除示范户 */
function createInitialRiskMerchants(): GuyueRiskMerchantItem[] {
  const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
  const eligible = MOCK_MONITOR_MERCHANTS.filter(
    (m) => m.creditRatio >= cfg.merchantWarningRate
  );

  const activeItems: GuyueRiskMerchantItem[] = eligible.map((m, idx) => {
    const ratio = m.creditRatio;
    const isDisposal = ratio >= cfg.merchantDisposalRate;

    const riskTier: GuyueRiskTier = isDisposal ? 'disposal' : 'warning';
    const riskStatus: GuyueRiskStatus = isDisposal ? '处置中' : '预警关注';

    const day = 10 + (idx % 8);
    const hour = 9 + (idx % 9);
    const minute = 15 + (idx % 40);
    const activeDays = m.activeDays ?? 15 + (idx % 30);
    const obs = buildActiveDays(activeDays);

    const actionTaken = isDisposal
      ? `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，非贷记卡永不自动限制`
      : `预警关注（${cfg.merchantWarningRate}%~${cfg.merchantDisposalRate}%），提示业务员引导非贷记卡动销`;

    return {
      id: m.id || `risk_${idx + 1}`,
      merchantName: m.merchantName,
      operatingName: m.operatingName,
      aggregateMerchantNo: m.aggregateMerchantNo,
      thirdPartyMerchantNo: m.thirdPartyMerchantNo || `TP892348${String(20000 + idx)}`,
      merchantNature: m.merchantNature as '企业' | '个体户' | '个人',
      salespersonName: m.salespersonName || '张明远',
      salespersonAccount: getSalespersonAccount(m.salespersonName || '张明远'),
      branchCompany: m.branchCompany || '河南分公司',
      operationCenter: m.operationCenter || '华中运营中心',
      groupName: m.groupName || '中原商贸集团',
      totalAmount: m.totalAmount,
      creditAmount: m.creditAmount,
      creditRatio: m.creditRatio,
      marginToDisposal: Number((cfg.merchantDisposalRate - ratio).toFixed(2)),
      riskTier,
      riskStatus,
      zfbDisablePayChannels: isDisposal ? GUYUE_DISABLE_CREDIT_CHANNELS : undefined,
      actionTaken,
      dilutionNeeded: calcDilutionToRelease(
        m.totalAmount,
        m.creditAmount,
        ratio,
        cfg.merchantReleaseRate
      ),
      activeDays: obs.activeDays,
      disposalTriggerTime: `2026-11-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`,
      source: '系统自动判定',
    };
  });

  // 补充 3 户近 7 天占比回落至 < 60%（或人工审核解除）的已解除示例
  const releasedSamples = MOCK_MONITOR_MERCHANTS.filter(
    (m) => m.creditRatio < cfg.merchantReleaseRate
  )
    .slice(0, 3)
    .map((m, idx) => {
      const activeDays = m.activeDays ?? 24 + idx * 5;
      const obs = buildActiveDays(activeDays);
      return {
        id: `rel_${m.id || idx + 1}`,
        merchantName: m.merchantName,
        operatingName: m.operatingName,
        aggregateMerchantNo: m.aggregateMerchantNo,
        thirdPartyMerchantNo: m.thirdPartyMerchantNo || `TP892348${String(30000 + idx)}`,
        merchantNature: m.merchantNature as '企业' | '个体户' | '个人',
        salespersonName: m.salespersonName || '孙大伟',
        salespersonAccount: getSalespersonAccount(m.salespersonName || '孙大伟'),
        branchCompany: m.branchCompany || '广东分公司',
        operationCenter: m.operationCenter || '华南运营中心',
        groupName: m.groupName || '粤港澳餐饮产业集团',
        totalAmount: m.totalAmount,
        creditAmount: m.creditAmount,
        creditRatio: m.creditRatio,
        marginToDisposal: Number((cfg.merchantDisposalRate - m.creditRatio).toFixed(2)),
        riskTier: 'released' as const,
        riskStatus: '已解除' as const,
        actionTaken:
          idx === 2
            ? '人工审核通过并解除贷记卡限制，留痕归档'
            : `近7天占比回落至 <${cfg.merchantReleaseRate}% 自动解除限制（不按天数）`,
        dilutionNeeded: 0,
        activeDays: obs.activeDays,
        disposalTriggerTime: `2026-11-0${5 + idx} 10:15:00`,
        releaseTime: `2026-11-${15 + idx} 14:30:00`,
        releaseOperator: idx === 2 ? '风控主管_李四' : '系统自动恢复 (Auto Release)',
        releaseReason:
          idx === 2
            ? '核实真实经营发票与凭证，人工审核解除处置'
            : `近 7 天贷记卡占比已回落至 ${m.creditRatio}%（<${cfg.merchantReleaseRate}% 解除线），自动恢复`,
        source: '系统自动判定' as const,
      };
    });

  return [...activeItems, ...releasedSamples];
}

interface GuyueRiskMerchantState {
  merchants: GuyueRiskMerchantItem[];
  addMerchant: (payload: AddRiskMerchantPayload) => void;
  addMerchantsBatch: (payloads: AddRiskMerchantPayload[]) => void;
  releaseSingleMerchant: (id: string, reason: string, operator: string) => void;
  releaseBatchMerchants: (ids: string[], reason: string, operator: string) => void;
  resetToInitial: () => void;
}

function loadStoredMerchants(): GuyueRiskMerchantItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item: GuyueRiskMerchantItem) => {
          const rest = { ...item };
          delete (rest as { disposalLevel?: unknown }).disposalLevel;
          delete (rest as { disposalDays?: unknown }).disposalDays;
          if (
            rest.riskStatus === '处置中' &&
            typeof rest.actionTaken === 'string' &&
            /(一档|二档|三档|满\d+天)/.test(rest.actionTaken)
          ) {
            rest.actionTaken = `日终批量限制贷记卡(${GUYUE_DISABLE_CREDIT_CHANNELS})，非贷记卡永不自动限制`;
          }
          return rest;
        });
      }
    }
  } catch (err) {
    console.warn('Failed to load risk merchants from localStorage', err);
  }
  return createInitialRiskMerchants();
}

function saveStoredMerchants(data: GuyueRiskMerchantItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to save risk merchants to localStorage', err);
  }
}

function nowString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function buildManualRiskMerchantAndAudit(
  payload: AddRiskMerchantPayload,
  cfg: ReturnType<typeof useGtgyMonitorStore.getState>['riskConfig'],
  nowStr: string,
  idx: number
): GuyueRiskMerchantItem {
  const ratio = payload.creditRatio;
  let riskTier: GuyueRiskTier = 'normal';
  if (payload.riskStatus === '已解除') {
    riskTier = 'released';
  } else if (payload.riskStatus === '处置中' || ratio >= cfg.merchantDisposalRate) {
    riskTier = 'disposal';
  } else if (payload.riskStatus === '预警关注' || ratio >= cfg.merchantWarningRate) {
    riskTier = 'warning';
  }

  const isDisposal = riskTier === 'disposal';
  const obs = buildActiveDays(15);

  const newItem: GuyueRiskMerchantItem = {
    id: `manual_risk_${Date.now()}_${idx}`,
    merchantName: payload.merchantName,
    operatingName: payload.operatingName,
    aggregateMerchantNo: payload.aggregateMerchantNo,
    thirdPartyMerchantNo:
      payload.thirdPartyMerchantNo || `TP892348${Math.floor(10000 + Math.random() * 90000)}`,
    merchantNature: payload.merchantNature,
    salespersonName: payload.salespersonName,
    salespersonAccount:
      payload.salespersonAccount || getSalespersonAccount(payload.salespersonName),
    branchCompany: payload.branchCompany,
    operationCenter: payload.operationCenter,
    groupName: payload.groupName,
    totalAmount: payload.totalAmount,
    creditAmount: payload.creditAmount,
    creditRatio: payload.creditRatio,
    marginToDisposal: Number((cfg.merchantDisposalRate - ratio).toFixed(2)),
    riskTier,
    riskStatus: payload.riskStatus,
    zfbDisablePayChannels: isDisposal
      ? payload.zfbDisablePayChannels || GUYUE_DISABLE_CREDIT_CHANNELS
      : undefined,
    actionTaken: payload.actionTaken,
    dilutionNeeded: calcDilutionToRelease(
      payload.totalAmount,
      payload.creditAmount,
      ratio,
      cfg.merchantReleaseRate
    ),
    activeDays: obs.activeDays,
    disposalTriggerTime: nowStr,
    source: '手动添加',
    remark: payload.remark,
  };

  useGuyueRiskRecordStore.getState().addRecord({
    recordScope: 'merchant',
    merchantId: newItem.id,
    merchantName: newItem.merchantName,
    operatingName: newItem.operatingName,
    aggregateMerchantNo: newItem.aggregateMerchantNo,
    thirdPartyMerchantNo: newItem.thirdPartyMerchantNo || '-',
    merchantNature: newItem.merchantNature,
    salespersonName: newItem.salespersonName,
    branchCompany: newItem.branchCompany,
    operationCenter: newItem.operationCenter,
    groupName: newItem.groupName,
    category: '人工手动风控',
    subType: '手动纳管商户',
    beforeStatus: '正常在保',
    afterStatus: newItem.riskStatus,
    riskTier: newItem.riskTier,
    totalAmountSnapshot: newItem.totalAmount,
    creditAmountSnapshot: newItem.creditAmount,
    creditRatioSnapshot: newItem.creditRatio,
    triggeredThreshold: isDisposal ? cfg.merchantDisposalRate : cfg.merchantWarningRate,
    zfbDisablePayChannels: newItem.zfbDisablePayChannels,
    actionTaken: newItem.actionTaken,
    reason: payload.remark || '风控人员手工录入纳管商户并指定风控处置策略',
    basisCategory: '外部协查纳管',
    operator: 'admin',
    operatorRole: '风控合规专员',
    createdAt: nowStr,
  });

  return newItem;
}

export const useGuyueRiskMerchantStore = create<GuyueRiskMerchantState>((set) => ({
  merchants: loadStoredMerchants(),

  addMerchant: (payload) =>
    set((state) => {
      const existingNos = new Set(state.merchants.map((m) => m.aggregateMerchantNo));
      if (existingNos.has(payload.aggregateMerchantNo)) {
        return state;
      }
      const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
      const newItem = buildManualRiskMerchantAndAudit(payload, cfg, nowString(), 0);
      const updated = [newItem, ...state.merchants];
      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  addMerchantsBatch: (payloads) =>
    set((state) => {
      const existingNos = new Set(state.merchants.map((m) => m.aggregateMerchantNo));
      const uniquePayloads = payloads.filter((p) => !existingNos.has(p.aggregateMerchantNo));
      if (uniquePayloads.length === 0) return state;

      const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
      const nowStr = nowString();
      const newItems = uniquePayloads.map((p, idx) =>
        buildManualRiskMerchantAndAudit(p, cfg, nowStr, idx)
      );
      const updated = [...newItems, ...state.merchants];
      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  releaseSingleMerchant: (id, reason, operator) =>
    set((state) => {
      const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
      const nowStr = nowString();

      let releasedMerchant: GuyueRiskMerchantItem | null = null;
      const updated = state.merchants.map((m) => {
        if (m.id === id) {
          releasedMerchant = m;
          return {
            ...m,
            riskStatus: '已解除' as const,
            riskTier: 'released' as const,
            zfbDisablePayChannels: undefined,
            actionTaken: '人工审核解除贷记卡限制，恢复全渠道正常收款并留痕',
            releaseTime: nowStr,
            releaseOperator: operator,
            releaseReason: reason,
          };
        }
        return m;
      });

      if (releasedMerchant) {
        const m: GuyueRiskMerchantItem = releasedMerchant;
        useGuyueRiskRecordStore.getState().addRecord({
          recordScope: 'merchant',
          merchantId: m.id,
          merchantName: m.merchantName,
          operatingName: m.operatingName,
          aggregateMerchantNo: m.aggregateMerchantNo,
          thirdPartyMerchantNo: m.thirdPartyMerchantNo || '-',
          merchantNature: m.merchantNature,
          salespersonName: m.salespersonName,
          branchCompany: m.branchCompany,
          operationCenter: m.operationCenter,
          groupName: m.groupName,
          category: '人工手动解除',
          subType: '单笔人工解除',
          beforeStatus: m.riskStatus,
          afterStatus: '已解除',
          riskTier: 'released',
          totalAmountSnapshot: m.totalAmount,
          creditAmountSnapshot: m.creditAmount,
          creditRatioSnapshot: m.creditRatio,
          triggeredThreshold: cfg.merchantReleaseRate,
          actionTaken: '人工审核解除贷记卡限制，恢复全渠道正常收款权限并留痕归档',
          reason,
          basisCategory: reason.includes('凭据') || reason.includes('发票')
            ? '真实凭据核验'
            : reason.includes('走访')
            ? '实地走访排查'
            : reason.includes('稀释') || reason.includes('回落')
            ? '占比回落自动解除'
            : '机构专项特批',
          approvalNo: `APPR-${Date.now().toString().slice(-6)}`,
          operator,
          operatorRole: '风控合规主管',
          createdAt: nowStr,
        });
      }

      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  releaseBatchMerchants: (ids, reason, operator) =>
    set((state) => {
      const cfg = useGtgyMonitorStore.getState()?.riskConfig ?? DEFAULT_RISK_CONFIG;
      const now = new Date();
      const nowStr = nowString();
      const batchNo = `BATCH-REL-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${Math.floor(10 + Math.random() * 90)}`;

      const targetSet = new Set(ids);
      const updated = state.merchants.map((m) => {
        if (targetSet.has(m.id)) {
          useGuyueRiskRecordStore.getState().addRecord({
            recordScope: 'merchant',
            merchantId: m.id,
            merchantName: m.merchantName,
            operatingName: m.operatingName,
            aggregateMerchantNo: m.aggregateMerchantNo,
            thirdPartyMerchantNo: m.thirdPartyMerchantNo || '-',
            merchantNature: m.merchantNature,
            salespersonName: m.salespersonName,
            branchCompany: m.branchCompany,
            operationCenter: m.operationCenter,
            groupName: m.groupName,
            category: '人工手动解除',
            subType: '批量人工解除',
            beforeStatus: m.riskStatus,
            afterStatus: '已解除',
            riskTier: 'released',
            totalAmountSnapshot: m.totalAmount,
            creditAmountSnapshot: m.creditAmount,
            creditRatioSnapshot: m.creditRatio,
            triggeredThreshold: cfg.merchantReleaseRate,
            actionTaken: '批量人工审核解除贷记卡限制，恢复全渠道正常收款权限并留痕',
            reason,
            basisCategory: reason.includes('凭据') || reason.includes('发票')
              ? '真实凭据核验'
              : reason.includes('走访')
              ? '实地走访排查'
              : reason.includes('稀释') || reason.includes('回落')
              ? '占比回落自动解除'
              : '机构专项特批',
            approvalNo: batchNo,
            operator,
            operatorRole: '合规总监/风控专班',
            createdAt: nowStr,
          });

          return {
            ...m,
            riskStatus: '已解除' as const,
            riskTier: 'released' as const,
            zfbDisablePayChannels: undefined,
            actionTaken: '批量人工审核解除贷记卡限制，恢复全渠道正常收款',
            releaseTime: nowStr,
            releaseOperator: operator,
            releaseReason: reason,
          };
        }
        return m;
      });

      saveStoredMerchants(updated);
      return { merchants: updated };
    }),

  resetToInitial: () => {
    const initial = createInitialRiskMerchants();
    saveStoredMerchants(initial);
    set({ merchants: initial });
  },
}));
